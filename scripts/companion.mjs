#!/usr/bin/env node
/*
  companion.mjs: check an explainer's companion files (references/knowledge-retention.md, implementation-bridge.md).

    node companion.mjs <stem | player.html> [--player other.html] [--no-player] [--json]

  <stem> is the shared path without extension: ml-viz/backprop → backprop.html, .study.md, .lab.py, .anki.txt.
  --player points at a player with a different name (the skill's example companion uses assets/player-template.html).
  With no player file (or --no-player), the player cross-checks are skipped and reported as skipped.

  Checks:
    lab      <stem>.lab.py runs (python3, 180 s), exits 0, prints ≥ 3 "CHECK name value" lines and one "TORCH ok|skipped|n/a" line
    numbers  every CHECK value (except names starting x_) appears among the numbers the player can show: captions, predict
             cards, card text, KaTeX source and the code panel. Every decimal number in study.md equals a CHECK value or a
             player number (Sources section, inline code and URLs excluded): nothing in the notes is typed by hand
    study    <stem>.study.md has every required section, 600–2600 words, 5–12 active-recall questions with hidden answers,
             non-empty Transfer and Sources sections
    anki     <stem>.anki.txt: Anki header lines (#separator:Tab, #html:true, #columns), the right field count on each card,
             6–15 cards, no empty or duplicate fronts, MathJax delimiters \( \) / \[ \] balanced and no $…$, no raw < outside tags
    roles    beat roles are valid (bridge / derive / transfer / limit / check / analogy / apply / misconception / connect), at most 3 bridge beats

    practice the lab's "#? hint" lines become <stem>.practice.py (3–8 blanks); it must run, and stop at blank 1

  Prints errors (must fix) and warnings. Exit 1 if any error.
*/
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makePractice, checksIn, runPy } from './practice.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const target = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--player');
if (!target) { console.error('usage: node companion.mjs <stem | player.html> [--player file] [--no-player] [--json]'); process.exit(2); }
const JSON_OUT = args.includes('--json');
const stem = target.replace(/\.(html|study\.md|lab\.py|anki\.txt)$/, '');
const F = { study: stem + '.study.md', lab: stem + '.lab.py', anki: stem + '.anki.txt',
  player: args.includes('--no-player') ? null : (opt('--player') || stem + '.html') };
if (F.player && !existsSync(F.player)) F.player = null;

const errors = [], warnings = [], report = { stem, files: {}, areas: {} };
const area = name => (report.areas[name] ??= { errors: [], warnings: [], info: {} });
const E = (a, m) => { area(a).errors.push(m); errors.push(`[${a}] ${m}`); };
const W = (a, m) => { area(a).warnings.push(m); warnings.push(`[${a}] ${m}`); };
for (const [k, f] of Object.entries(F)) report.files[k] = f && existsSync(f) ? f : null;

const norm = s => String(s).replace(/[−‒–—]/g, '-').replace(/ /g, ' ');
// "40,320" is one number: drop thousands separators first (a comma followed by exactly three digits), but keep "4, 6" lists apart
const numbersIn = s => (norm(s).replace(/(\d),(?=\d{3}(?!\d))/g, '$1').match(/-?\d+(?:\.\d+)?/g) || []);
const strip = v => v.replace(/^\+/, '');
const abs = v => strip(v).replace(/^-/, '');

/* ---------- lab ---------- */
const CHECKS = [];
area('lab');
if (!report.files.lab) E('lab', `missing ${F.lab}`);
else {
  const r = spawnSync('python3', [basename(F.lab)], { cwd: dirname(resolve(F.lab)), encoding: 'utf8', timeout: 180000, maxBuffer: 16 << 20 });
  const out = r.stdout || '';
  area('lab').info.exit = r.status;
  if (r.error) E('lab', 'could not run python3: ' + r.error.message);
  else if (r.status !== 0) E('lab', `exited ${r.status}: ${(r.stderr || '').trim().split('\n').slice(-3).join(' | ').slice(0, 400)}`);
  for (const m of out.matchAll(/^CHECK\s+(\S+)\s+(\S+)\s*$/gm)) CHECKS.push({ name: m[1], value: norm(m[2]) });
  const torch = (out.match(/^TORCH\s+(ok|skipped|n\/a)\b.*$/m) || [])[0];
  area('lab').info.checks = CHECKS.length; area('lab').info.torch = torch || null;
  if (CHECKS.length < 3) E('lab', `${CHECKS.length} CHECK lines (need ≥ 3: every number the player states)`);
  if (!torch) E('lab', 'no "TORCH ok | skipped (…) | n/a (…)" line (implementation-bridge.md § 3)');
  const dup = CHECKS.map(c => c.name).filter((n, i, a) => a.indexOf(n) !== i);
  if (r.status === 0) {
    const p = makePractice(readFileSync(F.lab, 'utf8'), checksIn(out), basename(F.lab)), file = stem + '.practice.py';
    area('practice').info.blanks = p.blanks;
    for (const e of p.errors) E('practice', e);
    if (!p.errors.length && !p.blanks) W('practice', 'no "#? hint" lines in the lab, so there is no practice version: mark 3–8 key lines (implementation-bridge.md § 7)');
    else if (!p.errors.length) {
      if (p.blanks < 3 || p.blanks > 8) W('practice', `${p.blanks} blanks (aim for 3–8: the steps that carry the mechanism)`);
      writeFileSync(file, p.text); const t = runPy(basename(file), dirname(resolve(file)));
      if (t.status === 0 || !/Blank \d+:/.test(t.stderr)) E('practice', 'the practice file should stop at its first blank, but ' + (t.status === 0 ? 'it ran to the end (is a blank inside code that never runs?)' : 'it failed: ' + t.stderr.trim().split('\n').pop()));
    }
  }
  if (dup.length) W('lab', 'duplicate CHECK names: ' + [...new Set(dup)].join(', '));
}

/* ---------- player ---------- */
let P = null;
if (F.player) {
  const body = `await wait(500); const g = window.__gd; if (!g) return null; g.setPlaying(false);
    const t = []; const add = x => { if (x != null) t.push(String(typeof x === 'function' ? x() : x)); };
    for (const b of g.BEATS) { add(b.cap); add(b.say); if (b.predict) { add(b.predict.q); (b.predict.options || []).forEach(add); (b.predict.whys || []).forEach(add); (b.predict.points || []).forEach(add); add(b.predict.explain); add(b.predict.hint); add(b.predict.answer); add(b.predict.show); } }
    for (const k in (g.CODE || {})) add(g.CODE[k][1]);
    const vis = document.body.cloneNode(true); vis.querySelectorAll('script, style').forEach(e => e.remove()); add(vis.textContent);   // not the embedded narration audio
    return { text: t.join('\\n'), roles: g.BEATS.map(b => b.role || null) };`;
  let raw; try { raw = execFileSync('node', [join(HERE, 'probe.mjs'), F.player, '--eval', body], { encoding: 'utf8', maxBuffer: 64 << 20 }); }
  catch (e) { raw = e.stdout || '{}'; }
  try { const j = JSON.parse(raw); P = j.result; if (j.errors && j.errors.length) E('numbers', 'player page errors: ' + j.errors.join(' | ')); } catch { P = null; }
  if (!P) E('numbers', `could not read the player ${F.player} (no window.__gd)`);
}
const playerNums = new Set(P ? numbersIn(P.text).map(strip) : []);
const playerAbs = new Set([...playerNums].map(abs));

/* ---------- numbers ---------- */
area('numbers');
if (!P) area('numbers').info.player = 'skipped (no player file)';
else {
  const missing = CHECKS.filter(c => !c.name.startsWith('x_')).filter(c => {
    const v = strip(c.value); return v.startsWith('-') ? !playerNums.has(v) : !playerAbs.has(v); });
  area('numbers').info.inPlayer = `${CHECKS.filter(c => !c.name.startsWith('x_')).length - missing.length}/${CHECKS.filter(c => !c.name.startsWith('x_')).length}`;
  for (const c of missing) E('numbers', `CHECK ${c.name} = ${c.value} is not shown anywhere in the player (wrong value, different rounding, or name it x_${c.name} if it's companion-only)`);
}

/* ---------- study ---------- */
const REQUIRED = ['Core idea', 'Before you start', 'The central equation', 'Symbols', 'Shapes', 'Worked numbers', 'Mental model',
  'Misconceptions', 'Transfer and limits', 'What the picture simplifies', 'In real systems', 'Code', 'Active recall', 'Revision schedule', 'Sources'];
area('study');
if (!report.files.study) E('study', `missing ${F.study}`);
else {
  const md = readFileSync(F.study, 'utf8');
  const sections = {}; let cur = '_top';
  for (const line of md.split('\n')) { const m = line.match(/^##\s+(.+?)\s*$/); if (m) { cur = m[1]; sections[cur] = ''; } else sections[cur] = (sections[cur] || '') + line + '\n'; }
  for (const s of REQUIRED) if (!(s in sections)) E('study', `missing section "## ${s}"`);
  const prose = md.replace(/```[\s\S]*?```/g, ' ');
  const words = prose.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length;
  area('study').info.words = words;
  if (words > 2600) E('study', `${words} words: too long to be re-read (limit 2600; aim 900–2200)`);
  else if (words < 600) W('study', `${words} words: probably too thin to rebuild the topic from (aim 900–2200)`);
  const recall = sections['Active recall'] || '';
  const qs = (recall.match(/^\d+\.\s/gm) || []).length, det = (recall.match(/<details>/g) || []).length;
  area('study').info.recall = qs;
  if (qs < 5 || qs > 12) E('study', `${qs} active-recall questions (need 5–12; aim 6–10)`);
  if (det < qs) E('study', `${qs} recall questions but ${det} hidden answers (<details>): answers must be hidden`);
  for (const s of ['Transfer and limits', 'Sources', 'The central equation', 'Mental model'])
    if (s in sections && sections[s].replace(/\s+/g, '').length < 40) E('study', `section "## ${s}" is empty`);
  const srcs = sections['Sources'] || '';
  if (/\bn\.d\.|\bet al\.,? \(\)|\bpp?\. ?\?\?/.test(srcs)) W('study', 'Sources has a placeholder-looking citation; cite only what you are sure exists');
  // every decimal number in the notes (except Sources, inline code, URLs) must be computed somewhere
  const checked = new Set(CHECKS.map(c => abs(c.value)));
  const scan = Object.entries(sections).filter(([k]) => k !== 'Sources').map(([, v]) => v).join('\n')
    .replace(/```[\s\S]*?```/g, ' ').replace(/`[^`]*`/g, ' ').replace(/https?:\/\/\S+/g, ' ');
  const typed = [...new Set((norm(scan).match(/\d+\.\d+/g) || []).filter(v => !checked.has(v) && !playerAbs.has(v)))];
  area('numbers').info.studyDecimals = (norm(scan).match(/\d+\.\d+/g) || []).length;
  for (const v of typed) E('numbers', `study.md has ${v}, which no CHECK line computes${P ? ' and the player never shows' : ''}`);
}

if (F.player && !existsSync(F.player.replace(/\.html$/, '.icon.svg'))) W('study', `no ${basename(F.player, '.html')}.icon.svg: design the concept folder icon for the library (SKILL.md § 6)`);

/* ---------- anki ---------- */
area('anki');
if (!report.files.anki) E('anki', `missing ${F.anki}`);
else {
  const lines = readFileSync(F.anki, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const head = {}; let i = 0;
  for (; i < lines.length && lines[i].startsWith('#'); i++) { const m = lines[i].match(/^#([^:]+):(.*)$/); if (m) head[m[1].trim()] = m[2]; }
  if (head.separator !== 'Tab') E('anki', `header must say #separator:Tab (got ${head.separator ?? 'nothing'})`);
  if (head.html !== 'true') E('anki', 'header must say #html:true (cards use <br> and MathJax)');
  if (!head.columns) E('anki', 'no #columns header (Front<Tab>Back)');
  const ncol = head.columns ? head.columns.split('\t').length : 2;
  if (!head.deck) W('anki', 'no #deck header: cards land in the default deck');
  const cards = lines.slice(i).filter(l => l.trim());
  area('anki').info.cards = cards.length;
  if (cards.length < 6 || cards.length > 15) E('anki', `${cards.length} cards (need 6–15: few, high-value cards)`);
  const fronts = new Set(); const TAGS = /^<\/?(b|i|u|em|strong|br|code|sub|sup|span|div|ul|ol|li|p|small)\b[^>]*>/i;
  cards.forEach((c, k) => {
    const f = c.split('\t'), n = `card ${k + 1}`;
    if (f.length !== ncol) { E('anki', `${n}: ${f.length} fields, expected ${ncol} (a stray tab, or a missing one)`); return; }
    if (f.some(x => !x.trim())) E('anki', `${n}: empty field`);
    if (fronts.has(f[0])) E('anki', `${n}: duplicate front`); fronts.add(f[0]);
    for (const x of f) {
      if (/(^|[^\\])\$[^$]+\$/.test(x)) E('anki', `${n}: uses $…$; Anki's MathJax needs \\( … \\) or \\[ … \\]`);
      const open = (x.match(/\\\(/g) || []).length, close = (x.match(/\\\)/g) || []).length;
      const dopen = (x.match(/\\\[/g) || []).length, dclose = (x.match(/\\\]/g) || []).length;
      if (open !== close || dopen !== dclose) E('anki', `${n}: unbalanced MathJax delimiters`);
      for (let p = x.indexOf('<'); p >= 0; p = x.indexOf('<', p + 1)) if (!TAGS.test(x.slice(p))) { E('anki', `${n}: raw "<" (write &lt; in text, \\lt in maths)`); break; }
    }
    if (f[1] && f[1].replace(/<[^>]+>/g, '').length > 400) W('anki', `${n}: answer is ${f[1].length} characters; split it (one idea per card)`);
  });
}

/* ---------- roles ---------- */
area('roles');
if (P) {
  const ROLES = ['bridge', 'derive', 'transfer', 'limit', 'check', 'analogy', 'apply', 'misconception', 'connect'];
  const counts = Object.fromEntries(ROLES.map(r => [r, P.roles.filter(x => x === r).length]));
  area('roles').info = counts;
  P.roles.forEach((r, k) => { if (r && !ROLES.includes(r)) E('roles', `beat ${k}: unknown role "${r}" (use ${ROLES.join(' / ')})`); });
  if (counts.bridge > 3) W('roles', `${counts.bridge} bridge beats: more than 3 means a prerequisite deserves its own episode (prerequisites.md § 3)`);
}

for (const a of Object.values(report.areas)) a.pass = a.errors.length === 0;
report.errors = errors; report.warnings = warnings;
if (JSON_OUT) console.log(JSON.stringify(report, null, 2));
else {
  console.log(`companion ${stem}: ${errors.length} error(s), ${warnings.length} warning(s)`);
  for (const [k, a] of Object.entries(report.areas)) console.log(`  ${a.errors.length ? 'FAIL' : 'ok  '}  ${k.padEnd(8)} ${JSON.stringify(a.info)}`);
  for (const e of errors) console.log('  ERROR   ' + e);
  for (const w of warnings) console.log('  warn    ' + w);
}
// all checks pass: publish to the user's library (its own folder + concept icon + index). library.mjs explains; ML_VIZ_NO_LIBRARY=1 skips.
if (!errors.length && F.player && !JSON_OUT && !process.env.ML_VIZ_NO_LIBRARY) {
  const lib = spawnSync('node', [join(HERE, 'library.mjs'), F.player], { encoding: 'utf8' });
  process.stdout.write((lib.stdout || '') + (lib.status ? (lib.stderr || '') : ''));
}
process.exit(errors.length ? 1 : 0);
