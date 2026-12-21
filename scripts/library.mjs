#!/usr/bin/env node
/*
  library.mjs: publish a finished explainer to the user's library: one folder per concept, with a concept folder icon.

    node library.mjs ml-viz/<slug>.html [--folder <name>]     copy player + companions, set the icon, rebuild the index
    node library.mjs --index                                  only rebuild the library index (and series links)

  Runs automatically at the end of companion.mjs (when it reports 0 errors) and voice.mjs, so every finished or
  re-narrated explainer lands in the library without a manual step. Set ML_VIZ_NO_LIBRARY=1 to skip that.

  Library:  $ML_VIZ_LIBRARY, default ~/Documents/ml-viz
    <folder>/<slug>.html (+ .study.md, .lab.py, .practice.py, .anki.txt)   the explainer and its companion; the player is
                                                              bundled to work with no internet (--online keeps the CDN links)
    <folder>/.folder-icon.svg                                 the concept icon, set as the folder's icon with gio
    .library.json                                             { slug: { folder, src } }: remembers each slug's folder
    index.html                                                cards for every explainer, grouped by series, with icons

  The icon comes from ml-viz/<slug>.icon.svg next to the player (designed during the build: SKILL.md § 6). Without one,
  a plain fallback icon is used and a WARNING asks for the real one.
  Folder name: --folder, else the one remembered in .library.json, else the slug.
*/
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname, basename, resolve, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const LIB = process.env.ML_VIZ_LIBRARY || join(homedir(), 'Documents', 'ml-viz');
const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const player = args.find(a => /\.html$/.test(a));
if (!player && !args.includes('--index')) { console.error('usage: node library.mjs ml-viz/<slug>.html [--folder <name>] | --index'); process.exit(2); }

mkdirSync(LIB, { recursive: true });
const REG = join(LIB, '.library.json');
const reg = existsSync(REG) ? JSON.parse(readFileSync(REG, 'utf8')) : {};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const meta = (src, n) => (src.match(new RegExp(`<meta name="${n}" content="([^"]*)"`)) || [])[1];
const COMP = ['study.md', 'practice.py', 'lab.py', 'anki.txt'];

function fallbackIcon(title, accent = '#94a3b8') {
  const initials = title.split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f2937"/><stop offset="1" stop-color="#0b1020"/></linearGradient></defs>
<path d="M56 120a28 28 0 0 1 28-28h118l36 40h190a28 28 0 0 1 28 28v8H56z" fill="${accent}"/>
<rect x="40" y="140" width="432" height="290" rx="32" fill="url(#b)"/>
<text x="256" y="320" text-anchor="middle" font-family="Inter,DejaVu Sans,sans-serif" font-size="120" font-weight="700" fill="${accent}">${esc(initials)}</text></svg>`;
}

if (player) {
  const src = resolve(player), slug = basename(src, '.html'), stem = src.replace(/\.html$/, '');
  if (!existsSync(src)) { console.error(`no such file: ${player}`); process.exit(2); }
  const html = readFileSync(src, 'utf8');
  const title = (html.match(/<div id="title"><h1>([^<]*)<\/h1>/) || html.match(/<title>([^<]*)/) || [, slug])[1];
  const folder = opt('--folder') || (reg[slug] && reg[slug].folder) || slug;
  const dir = join(LIB, folder); mkdirSync(dir, { recursive: true });
  const dest = join(dir, slug + '.html');
  const b = args.includes('--online') ? null : spawnSync('node', [join(dirname(fileURLToPath(import.meta.url)), 'bundle-offline.mjs'), src, dest], { encoding: 'utf8', timeout: 90000 });
  if (!b || b.status !== 0) { copyFileSync(src, dest); if (b) console.log(`  WARNING  ${slug}: could not bundle the libraries, so this copy needs the internet. Re-run library.mjs when online. (${(b.stderr || '').trim().split('\n').find(l => /Error/.test(l)) || 'timed out'})`); }
  else if (/still external/.test(b.stdout)) console.log('  note     ' + b.stdout.trim().split('\n').pop());
  const copied = [slug + '.html'];
  for (const x of COMP) if (existsSync(`${stem}.${x}`)) { copyFileSync(`${stem}.${x}`, join(dir, `${slug}.${x}`)); copied.push(`${slug}.${x}`); }
  const iconSrc = `${stem}.icon.svg`, icon = join(dir, '.folder-icon.svg');
  if (existsSync(iconSrc)) copyFileSync(iconSrc, icon);
  else { writeFileSync(icon, fallbackIcon(title)); console.log(`  WARNING  no ${relative(process.cwd(), iconSrc)}: used a plain fallback icon. Design the concept icon (SKILL.md § 6) and re-run.`); }
  const g = spawnSync('gio', ['set', dir, 'metadata::custom-icon', 'file://' + icon], { encoding: 'utf8' });
  if (g.status !== 0) console.log(`  note     could not set the folder icon with gio (${(g.stderr || g.error || '').toString().trim().slice(0, 120)})`);
  reg[slug] = { folder, src: relative(LIB, src) };
  writeFileSync(REG, JSON.stringify(reg, null, 1));
  console.log(`library: ${dir}/  ← ${copied.join(', ')} + icon${existsSync(iconSrc) ? '' : ' (fallback)'}`);
}

/* ---------- series links + index, from every explainer in the library ---------- */
const items = [];
for (const [slug, { folder }] of Object.entries(reg)) {
  const f = join(LIB, folder, slug + '.html'); if (!existsSync(f)) continue;
  const src = readFileSync(f, 'utf8');
  const h1 = src.match(/<div id="title"><h1>([^<]*)<\/h1>(?:<p>([^<]*)<\/p>)?/) || [];
  items.push({ slug, folder, f, src, title: h1[1] || slug, sub: h1[2] || '', series: meta(src, 'series') || '', ep: +(meta(src, 'episode') || 0), three: /three@|<canvas id="gl"/.test(src) });
}
const groups = new Map();
for (const it of items) { if (!groups.has(it.series)) groups.set(it.series, []); groups.get(it.series).push(it); }
for (const g of groups.values()) g.sort((a, b) => a.ep - b.ep || a.title.localeCompare(b.title));
for (const [name, g] of groups) {
  if (!name) continue;
  g.forEach((it, i) => {
    const href = o => `../${o.folder}/${o.slug}.html`;
    let s = it.src.replace(/\s*<link rel="(?:prev|next)"[^>]*>/g, '');
    const tags = [i > 0 && `<link rel="prev" href="${esc(href(g[i - 1]))}" title="${esc(g[i - 1].title)}">`,
                  i < g.length - 1 && `<link rel="next" href="${esc(href(g[i + 1]))}" title="${esc(g[i + 1].title)}">`].filter(Boolean);
    if (tags.length) s = s.replace(/<\/title>/, m => m + '\n' + tags.join('\n'));
    if (s !== it.src) writeFileSync(it.f, s);
  });
}
const card = it => {
  const ex = COMP.map((x, k) => [x, ['Study notes', 'Practice', 'Lab', 'Anki cards'][k]]).filter(([x]) => existsSync(join(LIB, it.folder, `${it.slug}.${x}`)))
    .map(([x, n]) => `<a href="${esc(`${it.folder}/${it.slug}.${x}`)}">${n}</a>`);
  return `<div class="card"><a class="main" href="${esc(`${it.folder}/${it.slug}.html`)}"><img src="${esc(it.folder)}/.folder-icon.svg" alt="">
  <span class="ep">${it.series ? 'Episode ' + (it.ep || '?') : it.three ? '3D' : '2D'}</span><h3>${esc(it.title)}</h3><p>${esc(it.sub)}</p></a>${ex.length ? `<p class="extra">${ex.join(' · ')}</p>` : ''}</div>`;
};
const sections = [...groups.entries()].sort(([a], [b]) => (a === '') - (b === '') || a.localeCompare(b))
  .map(([name, g]) => `<section><h2>${name ? esc(name) : 'Standalone'}</h2><div class="grid">${g.map(card).join('\n')}</div></section>`).join('\n');
writeFileSync(join(LIB, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Explainers</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<style>
:root{--bg:#0b0d10;--fg:#e6e8eb;--dim:#8b95a3;--line:rgba(255,255,255,.09);--grad:#F4D345}
*{box-sizing:border-box} body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 Inter,system-ui,sans-serif;padding:48px 16px}
main{max-width:1040px;margin:0 auto} h1{font-size:clamp(28px,4vw,40px);margin:0 0 4px;letter-spacing:-.02em} .sub{color:var(--dim);margin:0 0 36px}
h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--dim);margin:32px 0 12px;font-weight:600}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
.card{display:block;padding:16px 18px;border:1px solid var(--line);border-radius:14px;background:rgba(255,255,255,.03);transition:border-color .2s,transform .2s}
.card:hover{border-color:var(--grad);transform:translateY(-2px)} .card a{color:inherit;text-decoration:none} .main{display:block}
.card img{display:block;width:96px;height:96px;margin:-4px 0 6px -6px}
.card h3{margin:4px 0;font-size:18px} .card p{margin:0;color:var(--dim);font-size:14px}
.extra{margin-top:10px!important;font-size:13px!important} .extra a{color:var(--grad)} .extra a:hover{text-decoration:underline}
.ep{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--grad)}
</style></head><body><main>
<h1>Explainers</h1><p class="sub">${items.length} animated explainer${items.length === 1 ? '' : 's'}, one folder each. Open one in a browser with WebGL for the 3D ones.</p>
${sections}
</main></body></html>
`);
console.log(`library: ${join(LIB, 'index.html')}: ${items.length} explainers in ${groups.size} group(s)`);
