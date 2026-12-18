#!/usr/bin/env node
/*
  bundle-offline.mjs: make an explainer work with no internet by inlining every CDN dependency.

    node bundle-offline.mjs <explainer.html> [out.html]      default out: <name>.offline.html next to the input

  Inlines: Google Fonts (woff2 as data: URIs), KaTeX CSS + its woff2 fonts + JS, and the Three.js modules named in the
  import map plus any three/addons/* the page imports (as data: URLs in the import map). Only pinned URLs from
  cdn.jsdelivr.net and fonts.googleapis.com/gstatic.com are fetched. Downloads are cached in ~/.cache/ml-explainer-offline.
  The output is larger (about 1.5–2 MB with Three.js, ~0.5 MB without) but opens anywhere, including file:// with no network.
*/
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, basename } from 'node:path';
import { createHash } from 'node:crypto';

const [inp, outArg] = process.argv.slice(2);
if (!inp) { console.error('usage: node bundle-offline.mjs <explainer.html> [out.html]'); process.exit(2); }
const out = outArg || inp.replace(/\.html?$/i, '') + '.offline.html';
const CACHE = join(homedir(), '.cache', 'ml-explainer-offline'); mkdirSync(CACHE, { recursive: true });
const ALLOWED = /^https:\/\/(cdn\.jsdelivr\.net\/npm\/[^/]+@\d+\.\d+\.\d+\/|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/)/;
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';   // makes Google Fonts serve woff2

async function get(url) {
  if (!ALLOWED.test(url)) throw new Error('refusing to fetch an unpinned or unknown URL: ' + url);
  const f = join(CACHE, createHash('sha1').update(url).digest('hex'));
  if (existsSync(f)) return readFileSync(f);
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const buf = Buffer.from(await r.arrayBuffer()); writeFileSync(f, buf); return buf;
}
const dataUri = (buf, type) => `data:${type};base64,${buf.toString('base64')}`;
async function inlineCssUrls(css, base) {
  // keep only woff2 sources (every browser that runs the player supports them), inline them
  css = css.replace(/src:\s*([^;]+);/g, (m, list) => {
    const w2 = list.split(',').map(s => s.trim()).filter(s => /woff2/.test(s));
    return w2.length ? `src:${w2.join(',')};` : m;
  });
  const urls = [...new Set([...css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)].map(m => m[2]).filter(u => !u.startsWith('data:')))];
  for (const u of urls) {
    const abs = new URL(u, base).href;
    const type = /woff2/.test(abs) ? 'font/woff2' : /woff/.test(abs) ? 'font/woff' : 'application/octet-stream';
    css = css.split(u).join(dataUri(await get(abs), type));
  }
  return css;
}

// Google serves the same variable-font file once per weight: emit one @font-face per file with a weight range
function mergeWeights(blocks) {
  const g = new Map();
  for (const b of blocks) {
    const f = k => (b.match(new RegExp(k + ':\\s*([^;]+);')) || [])[1];
    const key = [f('font-family'), f('font-style'), f('src'), f('unicode-range')].join('|');
    if (!g.has(key)) g.set(key, { fam: f('font-family'), style: f('font-style'), src: f('src'), range: f('unicode-range'), w: [] });
    g.get(key).w.push(+f('font-weight'));
  }
  return [...g.values()].map(x => `@font-face{font-family:${x.fam};font-style:${x.style};font-weight:${Math.min(...x.w)} ${Math.max(...x.w)};font-display:swap;src:${x.src};unicode-range:${x.range};}`).join('\n');
}
let html = readFileSync(inp, 'utf8');
const before = html.length;
html = html.replace(/\s*<link rel="preconnect"[^>]*>/g, '');

// stylesheets (Google Fonts, KaTeX CSS)
for (const m of [...html.matchAll(/<link\b[^>]*>/g)].filter(m => /rel="stylesheet"/.test(m[0])).map(m => [m[0], m[0].match(/href="([^"]+)"/)[1]])) {
  let css = (await get(m[1].replace(/&amp;/g, '&'))).toString('utf8');
  // Google Fonts serves one @font-face per script subset; the captions are English, so keep latin + latin-ext only
  if (/fonts\.googleapis/.test(m[1])) css = mergeWeights(css.split(/(?=\/\* [\w-]+ \*\/)/).filter(b => /^\/\* latin(-ext)? \*\//.test(b)));
  css = await inlineCssUrls(css, m[1]);
  html = html.replace(m[0], () => `<style>/* inlined: ${m[1]} */\n${css}\n</style>`);
}
// classic scripts (KaTeX JS)
for (const m of [...html.matchAll(/<script src="([^"]+)"><\/script>/g)]) {
  const js = (await get(m[1])).toString('utf8').replace(/<\/script/gi, '<\\/script');
  html = html.replace(m[0], () => `<script>/* inlined: ${m[1]} */\n${js}\n</script>`);
}
// ES modules via the import map: rewrite each specifier the page uses to a data: URL
const im = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
if (im) {
  const map = JSON.parse(im[1]).imports, newMap = {};
  const specs = new Set([...html.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(m => m[1]));
  for (const spec of specs) {
    let url = map[spec];
    if (!url) { const prefix = Object.keys(map).find(k => k.endsWith('/') && spec.startsWith(k)); if (prefix) url = map[prefix] + spec.slice(prefix.length); }
    if (!url) continue;
    newMap[spec] = dataUri(await get(url), 'text/javascript');
  }
  html = html.replace(im[0], () => `<script type="importmap">\n${JSON.stringify({ imports: newMap })}\n</script>`);
}
const left = [...html.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)].map(m => m[1]);
writeFileSync(out, html);
console.log(`${basename(inp)} → ${out}  (${(before / 1024).toFixed(0)} KB → ${(html.length / 1024).toFixed(0)} KB)`);
if (left.length) console.log('still external:', left.join(' '));
