#!/usr/bin/env node
/*
  series-index.mjs: link the explainers of a series and write an index page for a folder of explainers.

    node series-index.mjs <dir>            write <dir>/index.html listing every explainer in the folder
    node series-index.mjs <dir> --link     also rewrite <link rel="prev|next"> in each series member, in episode order

  An explainer joins a series with two tags in its <head>:
    <meta name="series" content="Transformers">
    <meta name="episode" content="2">
  The player shows a "Next: <title> ▸" button on the last beat when the file has <link rel="next" href="…" title="…">,
  which --link writes for you. Files without a series are listed as standalone explainers.
  A page that is not a player (a playground, a lab) is listed too if it has a series tag; its card text is its
  <meta name="description">. Players in version folders (<dir>/v2/…) are listed, newest version of each file only,
  and a file directly in <dir> beats any version. To keep a page off the index: <meta name="gallery" content="hide">.
  When a player has companion files next to it (<stem>.study.md, .lab.py, .anki.txt), its card links them.
*/
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, posix } from 'node:path';

const args = process.argv.slice(2), dir = args.find(a => !a.startsWith('--')), LINK = args.includes('--link');
if (!dir) { console.error('usage: node series-index.mjs <dir> [--link]'); process.exit(2); }
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const meta = (src, n) => (src.match(new RegExp(`<meta name="${n}" content="([^"]*)"`)) || [])[1];

const pages = d => readdirSync(join(dir, d)).filter(f => /\.html$/.test(f) && f !== 'index.html' && !/\.offline\.html$/.test(f));
const versions = readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory() && /^v\d+$/.test(e.name))
  .map(e => e.name).sort((a, b) => b.slice(1) - a.slice(1));
const files = new Map(pages('.').map(f => [f, f]));                  // file name -> path from <dir>, newest first
for (const v of versions) for (const f of pages(v)) if (!files.has(f)) files.set(f, `${v}/${f}`);

const items = [];
for (const [, f] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) {
  const src = readFileSync(join(dir, f), 'utf8');
  const player = /window\.__gd\s*=/.test(src);
  if (!player && !meta(src, 'series')) continue;                     // neither a player nor a series page
  if (meta(src, 'gallery') === 'hide') continue;
  const h1 = (src.match(/<div id="title"><h1>([^<]*)<\/h1>(?:<p>([^<]*)<\/p>)?/) || []);
  items.push({ f, src, player, title: unesc(h1[1] || (src.match(/<title>([^<]*)/) || [])[1] || f),
    sub: unesc(h1[2] || (!player && meta(src, 'description')) || ''), series: unesc(meta(src, 'series') || ''), ep: +(meta(src, 'episode') || 0), three: /three@/.test(src) });
}

const groups = new Map();
for (const it of items) { const k = it.series; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(it); }
for (const g of groups.values()) g.sort((a, b) => a.ep - b.ep || posix.basename(a.f).localeCompare(posix.basename(b.f)));

const rel = (from, to) => posix.relative(posix.dirname(from), to);
if (LINK) for (const [name, g] of groups) {
  if (!name) continue;
  g.forEach((it, i) => {
    let src = it.src.replace(/\s*<link rel="(?:prev|next)"[^>]*>/g, '');
    const tags = [i > 0 && `<link rel="prev" href="${esc(rel(it.f, g[i - 1].f))}" title="${esc(g[i - 1].title)}">`,
                  i < g.length - 1 && `<link rel="next" href="${esc(rel(it.f, g[i + 1].f))}" title="${esc(g[i + 1].title)}">`].filter(Boolean);
    if (tags.length) src = src.replace(/<\/title>/, m => m + '\n' + tags.join('\n'));
    if (src !== it.src) { writeFileSync(join(dir, it.f), src); console.log(`linked ${it.f}`); }
  });
}

const extras = it => { const stem = it.f.replace(/\.html$/, ''), l = [['study.md', 'Study notes'], ['lab.py', 'Lab'], ['anki.txt', 'Anki cards']]
  .filter(([x]) => existsSync(join(dir, `${stem}.${x}`))).map(([x, n]) => `<a href="${esc(stem + '.' + x)}">${n}</a>`);
  return l.length ? `<p class="extra">${l.join(' · ')}</p>` : ''; };
const card = it => `<div class="card"><a class="main" href="${esc(it.f)}"><span class="ep">${!it.player ? 'Lab' : it.series ? 'Episode ' + (it.ep || '?') : it.three ? '3D' : '2D'}</span>
  <h3>${esc(it.title)}</h3><p>${esc(it.sub)}</p></a>${extras(it)}</div>`;
const sections = [...groups.entries()].sort(([a], [b]) => (a === '') - (b === '') || a.localeCompare(b))
  .map(([name, g]) => `<section><h2>${name ? esc(name) : 'Standalone'}</h2><div class="grid">${g.map(card).join('\n')}</div></section>`).join('\n');

writeFileSync(join(dir, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Explainers</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<style>
:root{--bg:#0b0d10;--fg:#e6e8eb;--dim:#8b95a3;--line:rgba(255,255,255,.09);--grad:#F4D345}
*{box-sizing:border-box} body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 Inter,system-ui,sans-serif;padding:48px 16px}
main{max-width:980px;margin:0 auto} h1{font-size:clamp(28px,4vw,40px);margin:0 0 4px;letter-spacing:-.02em} .sub{color:var(--dim);margin:0 0 36px}
h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--dim);margin:32px 0 12px;font-weight:600}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
.card{display:block;padding:16px 18px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.03)}
.card:hover{border-color:var(--grad)} .card a{color:inherit;text-decoration:none} .main{display:block} .card h3{margin:4px 0;font-size:18px} .card p{margin:0;color:var(--dim);font-size:14px}
.extra{margin-top:10px!important;font-size:13px!important} .extra a{color:var(--grad)} .extra a:hover{text-decoration:underline}
.ep{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--grad)}
</style></head><body><main>
<h1>Explainers</h1><p class="sub">${items.length} interactive explainer${items.length === 1 ? '' : 's'}. Open one in a browser with WebGL for the 3D ones.</p>
${sections}
</main></body></html>
`);
console.log(`${join(dir, 'index.html')}: ${items.length} explainers in ${groups.size} group(s)`);
