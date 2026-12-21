#!/usr/bin/env node
/*
  review.mjs: what the learner got right and wrong, kept between explainers, and spaced review sessions built on it.

    node review.mjs import [files…] [--from ~/Downloads]   read the "Save results file" downloads (<slug>.mlx-results.json)
    node review.mjs profile [--json]                       weak objectives and question kinds: read it before planning an explainer
    node review.mjs due [--on YYYY-MM-DD]                  which explainers are due today (days 1, 7 and 14)
    node review.mjs quiz <slug> [--n 5]                    the recall questions to ask now, weakest first, WITH answers (for the teacher)
    node review.mjs record <slug> 1:2,4:0,…  [--on DATE]   save scores (question number : 0 missed / 1 partly / 2 right)

  Data: <library>/.progress/<slug>.json, one file per explainer. The library is $ML_VIZ_LIBRARY or ~/Documents/ml-viz.
  It stays there on purpose: the project repository is pushed automatically, and these are personal results.
  A session passes at an average of 1.5 or more. A failed one comes back the next day.
*/
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { homedir } from 'node:os';

const LIB = process.env.ML_VIZ_LIBRARY || join(homedir(), 'Documents', 'ml-viz'), DIR = join(LIB, '.progress');
const [cmd, ...rest] = process.argv.slice(2), opt = (n, d) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : d; };
const pos = rest.filter((a, i) => !a.startsWith('--') && !['--from', '--on', '--n'].includes(rest[i - 1]));
const die = m => { console.error(m); process.exit(2); };
const okSlug = s => /^[\w][\w.-]*$/.test(s || '');
const fileOf = s => okSlug(s) ? join(DIR, s + '.json') : die(`bad slug: ${s}`);
const load = s => existsSync(fileOf(s)) ? JSON.parse(readFileSync(fileOf(s), 'utf8')) : null;
const save = d => { mkdirSync(DIR, { recursive: true }); writeFileSync(fileOf(d.slug), JSON.stringify(d, null, 1)); };
const all = () => existsSync(DIR) ? readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(join(DIR, f), 'utf8'))) : [];
const localDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plus = (day, n) => { const [y, m, d] = day.split('-').map(Number); return localDay(new Date(y, m - 1, d + n, 12)); };
const today = opt('--on', localDay(new Date())); if (!/^\d{4}-\d\d-\d\d$/.test(today)) die('--on needs YYYY-MM-DD');
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const latestBy = (log, key) => { const m = new Map(); for (const e of [...log].sort((a, b) => a.at < b.at ? -1 : 1)) m.set(e[key], e); return [...m.values()]; };

const GAPS = [1, 6, 7], DAYS = [1, 7, 14];       // days after the previous step → days 1, 7 and 14 after the first viewing
function schedule(d) {
  let step = 0, from = d.first;
  for (const r of d.reviews || []) { from = r.on; if (r.pass) step++; }
  const last = (d.reviews || []).at(-1);
  if (step >= GAPS.length) return { done: true };
  return { due: plus(from, last && !last.pass ? 1 : GAPS[step]), day: DAYS[step], step };
}
function weakSpots(d) {
  const L = latestBy(d.log || [], 'q');
  return (d.objectives || []).map((o, k) => { const e = L.filter(x => (x.tests || []).includes(k + 1)); return { objective: o, asked: e.length, score: e.length ? mean(e.map(x => x.score)) : null, missed: e.filter(x => x.score < 2).map(x => x.q) }; });
}
function questions(slug) {
  const reg = join(LIB, '.library.json'), folder = existsSync(reg) ? (JSON.parse(readFileSync(reg, 'utf8'))[slug] || {}).folder || slug : slug;
  const f = join(LIB, folder, slug + '.study.md'); if (!existsSync(f)) return null;
  const sec = (readFileSync(f, 'utf8').match(/^## Active recall\s*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m) || [, ''])[1];
  return sec.split(/^(?=\d+\.\s)/m).filter(x => /^\d+\.\s/.test(x)).map(x => ({ n: +x.match(/^\d+/)[0],
    q: x.replace(/^\d+\.\s+/, '').split('<details>')[0].replace(/\s+/g, ' ').trim(),
    a: ((x.match(/<\/summary>([\s\S]*?)<\/details>/) || [, ''])[1]).trim() }));
}

if (cmd === 'import') {
  const from = opt('--from', join(homedir(), 'Downloads'));
  const files = pos.length ? pos : existsSync(from) ? readdirSync(from).filter(f => /\.mlx-results.*\.json$/.test(f)).map(f => join(from, f)) : [];
  if (!files.length) console.log(`no *.mlx-results.json in ${from}: in the player, press P and "Save results file"`);
  for (const f of files) {
    let r; try { r = JSON.parse(readFileSync(f, 'utf8')); } catch { console.log(`skipped ${basename(f)}: not valid JSON`); continue; }
    if (!okSlug(r.slug) || !Array.isArray(r.log)) { console.log(`skipped ${basename(f)}: not a results file`); continue; }
    const good = r.log.filter(e => e && typeof e.q === 'string' && [0, 1, 2].includes(e.score) && !isNaN(Date.parse(e.at)));
    if (!good.length) { console.log(`skipped ${basename(f)}: no answers in it`); continue; }
    const d = load(r.slug) || { slug: r.slug, log: [], reviews: [] }, key = e => e.sitting + '|' + e.beat, m = new Map(d.log.map(e => [key(e), e]));
    let added = 0; for (const e of good) { const o = m.get(key(e)); if (!o) added++; if (!o || o.at < e.at) m.set(key(e), e); }
    d.log = [...m.values()].sort((a, b) => a.at < b.at ? -1 : 1); d.title = r.title || r.slug; d.objectives = r.objectives || d.objectives || [];
    d.first = localDay(new Date(d.log[0].at)); save(d); console.log(`${r.slug}: ${added} new answer(s), ${d.log.length} in total`);
  }
} else if (cmd === 'profile') {
  const D = all(), out = D.map(d => ({ slug: d.slug, title: d.title, weak: weakSpots(d).filter(w => w.asked && w.score < 2), untested: weakSpots(d).filter(w => !w.asked).map(w => w.objective),
    recallMissed: latestBy((d.reviews || []).flatMap(r => r.scores.map(s => ({ ...s, at: r.on }))), 'q').filter(s => s.score < 2).map(s => s.q) }));
  const kinds = {}; for (const d of D) for (const e of latestBy(d.log, 'q')) (kinds[e.kind] ??= []).push(e.score);
  const K = Object.entries(kinds).map(([kind, s]) => ({ kind, answers: s.length, average: +mean(s).toFixed(2) })).sort((a, b) => a.average - b.average);
  if (rest.includes('--json')) console.log(JSON.stringify({ topics: out, kinds: K }, null, 1));
  else if (!D.length) console.log('no results yet: plan from references/learner-profile.md alone');
  else { console.log('Question kinds, weakest first (0–2): ' + K.map(k => `${k.kind} ${k.average} (${k.answers})`).join(' · '));
    for (const t of out) { console.log(`\n${t.title} [${t.slug}]${t.weak.length || t.recallMissed.length ? '' : ': nothing weak'}`);
      for (const w of t.weak) console.log(`  weak ${w.score.toFixed(1)}  ${w.objective}\n             missed: ${w.missed.join(' | ')}`);
      for (const q of t.recallMissed) console.log(`  recall     ${q}`); } }
} else if (cmd === 'due') {
  const rows = all().map(d => ({ d, s: schedule(d) })).filter(x => !x.s.done).sort((a, b) => a.s.due < b.s.due ? -1 : 1);
  const now = rows.filter(x => x.s.due <= today);
  console.log(now.length ? `due on ${today}:` : `nothing due on ${today}`); for (const { d, s } of now) console.log(`  ${d.slug}  day-${s.day} review (since ${s.due})  ${d.title}`);
  for (const { d, s } of rows.filter(x => x.s.due > today)) console.log(`  later: ${d.slug} on ${s.due}`);
} else if (cmd === 'quiz') {
  const Q = questions(pos[0]); fileOf(pos[0]); if (!Q || !Q.length) die(`no recall questions for "${pos[0]}" in ${LIB} (needs ${pos[0]}.study.md)`);
  const d = load(pos[0]) || { reviews: [] }, past = latestBy((d.reviews || []).flatMap(r => r.scores.map(s => ({ ...s, at: r.on }))), 'q'), score = q => { const p = past.find(x => x.q === q.q); return p ? p.score : 0.5; };
  const when = q => (past.find(x => x.q === q.q) || { at: '' }).at;    // missed first, then never asked, then the ones asked longest ago
  const pick = Q.sort((a, b) => score(a) - score(b) || (when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : a.n - b.n)).slice(0, +opt('--n', 5));
  const weak = d.objectives ? weakSpots(d).filter(w => w.asked && w.score < 2) : [];
  if (weak.length) console.log('Weak in the player (probe these too):\n' + weak.map(w => '  - ' + w.objective).join('\n') + '\n');
  for (const q of pick) console.log(`Q${q.n}. ${q.q}\n   ANSWER (don't show before the learner tries): ${q.a}\n`);
  console.log(`then: node review.mjs record ${pos[0]} ${pick.map(q => q.n + ':<0-2>').join(',')}`);
} else if (cmd === 'record') {
  const [slug, spec] = pos, Q = questions(slug) || []; fileOf(slug);
  const scores = (spec || '').split(',').filter(Boolean).map(x => { const m = x.match(/^(\d+):([012])$/); if (!m) die(`bad score "${x}": use question:score, score 0–2`); const q = Q.find(k => k.n === +m[1]); if (!q) die(`no recall question ${m[1]} in ${slug}`); return { n: q.n, q: q.q, score: +m[2] }; });
  if (!scores.length) die('usage: review.mjs record <slug> 1:2,4:0');
  const d = load(slug) || { slug, title: slug, log: [], first: today, reviews: [] }; (d.reviews ??= []).push({ on: today, scores, pass: mean(scores.map(s => s.score)) >= 1.5 });
  save(d); const s = schedule(d); console.log(`${slug}: average ${mean(scores.map(x => x.score)).toFixed(1)} of 2. ${s.done ? 'All three reviews passed.' : `Next review: ${s.due}.`}`);
} else die('usage: node review.mjs import | profile | due | quiz <slug> | record <slug> 1:2,…   (see the top of the file)');
