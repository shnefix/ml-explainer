#!/usr/bin/env node
/*
  lint.mjs: catch the mistakes from references/lessons.md automatically, before you look at screenshots.

    node lint.mjs <explainer.html> [--json] [--no-layout]

  Static checks (source text):
    title is 2–4 words · every CDN URL pinned to an exact version · saturated colours outside the palette ·
    engine regions present and up to date (sync-engine --check)
  Script checks (the page's window.__gd in headless Chrome):
    every key a beat sets exists in DEFAULTS · every code key exists in CODE · chapter indices valid, no empty chapter ·
    3–6 checkpoints of valid kinds, exactly 1 tweak beat · each checkpoint well-formed for its kind · beat roles valid, ≤ 3 bridges · captions ≤ 230 characters ·
    dur ≥ reading time and ≥ T + 2 · fixed-text captions with decimal numbers (should be computed functions) ·
    no page errors · title beat first, recap/empty-stage last ·
    Math Formula lab, when FORMULA is declared: entered with the whole formula, every term focused, one justified step per beat, exited before the end
  Layout checks (each beat, at 1440×900 and 390×844, at start + T + 0.4 s):
    visible labels overlapping each other · labels clipped by the screen edge · labels under a card/panel ·
    faint leftovers (labels at 0.05–0.3 opacity) · caption overlapping a card · horizontal overflow

  Prints errors (must fix) and warnings (look at the screenshot). Exit 1 if any error.
*/
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--'));
if (!file) { console.error('usage: node lint.mjs <explainer.html> [--json] [--no-layout]'); process.exit(2); }
const JSON_OUT = args.includes('--json'), LAYOUT = !args.includes('--no-layout');
const src = readFileSync(file, 'utf8');
const errors = [], warnings = [];
const E = (m) => errors.push(m), W = (m) => warnings.push(m);
{ const nv = (src.match(/<script id="mlx-voice"/g) || []).length;
  if (nv > 1) errors.push(`${nv} narration blocks (mlx-voice): the player plays the first, which may be stale. Re-run voice.mjs to replace them all`); }

/* ---------- static ---------- */
const title = (src.match(/<title>([^<]*)<\/title>/) || [])[1];
if (!title) E('no <title>');
else { const n = title.trim().split(/\s+/).length; if (n < 1 || n > 4) W(`<title> "${title}" has ${n} words (aim for 2–4)`); }
for (const m of src.matchAll(/https:\/\/(?:cdn\.jsdelivr\.net\/npm|unpkg\.com)\/([^"'\s)]+)/g)) {
  const spec = m[1].split('/')[0].startsWith('@') ? m[1].split('/').slice(0, 2).join('/') : m[1].split('/')[0];
  if (!/@\d+\.\d+\.\d+/.test(spec)) E(`CDN URL not pinned to an exact version: ${m[0]}`);
}
// palette: style-guide colours + the loss colormap; neutrals (low saturation) are always fine
const PALETTE = ['#58C4DD', '#83C167', '#FC6255', '#F4D345', '#FF9F43', '#9A72AC', '#E07A5F', '#5CD0B3',
  '#0f3a48', '#256f86', '#7d5aa6', '#88aaff', '#c792ea', '#f78c6c'].map(c => c.toLowerCase());
const sat = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx; };
const offPalette = new Set();
for (const m of src.matchAll(/#([0-9a-fA-F]{6})\b/g)) { const h = '#' + m[1].toLowerCase(); if (!PALETTE.includes(h) && sat(h) > 0.35) offPalette.add(h); }
if (offPalette.size) W(`saturated colours outside the style-guide palette (one meaning per colour): ${[...offPalette].join(' ')}`);
if (!/@engine:/.test(src)) W('no engine regions: this file predates the shared engine (sync-engine can\'t upgrade it)');
else {
  try { execFileSync('node', [join(HERE, 'sync-engine.mjs'), '--check', file], { stdio: 'pipe' }); }
  catch { W('engine regions are out of date: run node scripts/sync-engine.mjs ' + file); }
}

/* ---------- script + layout, in headless Chrome ---------- */
const SCRIPT = `
  await wait(500); const g = window.__gd; if (!g) return { noHook: true };
  g.setPlaying(false);
  const plain = c => String(typeof c === 'function' ? c() : c).replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ');
  const beats = g.BEATS.map((b, i) => ({ i, ch: b.ch, dur: b.dur, T: b.T, code: b.code, tweak: !!b.tweak,
    predict: b.predict ? { kind: b.predict.kind || 'predict', n: (b.predict.options || []).length, len: (b.predict.options || []).map(o => plain(o).length), fixed: b.predict.order === 'fixed', correct: b.predict.correct, whys: b.predict.whys ? b.predict.whys.length : -1, retry: !!b.predict.retry,
      answer: b.predict.answer === undefined ? null : +(typeof b.predict.answer === 'function' ? b.predict.answer() : b.predict.answer), tol: +(b.predict.tol || 0), points: (b.predict.points || []).length, explain: !!b.predict.explain } : null,
    lines: b.lines ?? null, vars: typeof b.vars === 'function',
    role: b.role || null,
    capFn: typeof b.cap === 'function', cap: plain(b.cap), setKeys: Object.keys(b.set || {}) }));
  const info = { beats, chapters: g.CHAPTERS, defaults: Object.keys(g.DEFAULTS || {}), code: Object.keys(g.CODE || {}),
    codeMeta: Object.fromEntries(Object.entries(g.CODE || {}).map(([k, v]) => [k, { n: String(v[1] || '').split(String.fromCharCode(10)).length, kind: (v[2] || {}).kind || null }])) };
  info.quick = !!(g.TEACH && g.TEACH.mode === 'quick');
  if (g.FORMULA) { const F = g.FORMULA, end = i => g.stateAt(g.starts[i] + g.BEATS[i].T + 0.01);
    info.formula = { hasEl: !!document.getElementById('mlab'), terms: Object.fromEntries(Object.entries(F.terms || {}).map(([k, v]) => [k, { what: !!v.what, color: !!v.color }])),
      steps: (F.steps || []).map(st => ({ why: !!(st.why && String(st.why).trim()), op: !!st.op, tex: String(typeof st.tex === 'function' ? st.tex() : st.tex || '') })),
      mistakes: (F.mistakes || []).map(m => ({ tex: !!m.tex, why: !!m.why })),
      seq: g.BEATS.map((b, i) => { const e = end(i); return { fl: e.fl ?? 0, focus: e.flFocus || '', step: e.flStep ?? 0, mistake: Math.round(e.flMistake ?? 0) }; }) }; }
  // giveaway: a numeric checkpoint whose answer is already on screen while it is asked (KaTeX is read from its TeX source)
  info.giveaway = [];
  const shownAt = e => { let o = 1, n = e; while (n && n !== document.body) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity; n = n.parentElement; } return o; };
  const numsOf = t => (t.replace(/[−–]/g, '-').replace(/([0-9]),(?=[0-9]{3}(?![0-9]))/g, '$1').match(/-?[0-9]+(?:[.][0-9]+)?/g) || []).map(Number);
  for (const b of beats) { const p = b.predict;
    if (!p || p.kind !== 'numeric' || !Number.isFinite(p.answer)) continue;
    const tAsk = (b.i + 1 < g.starts.length ? g.starts[b.i + 1] : g.starts[b.i] + (b.dur || b.T || 1)) - 0.15;
    g.seek(tAsk); await wait(450);
    const tol = Math.max(p.tol, 1e-9), hits = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walker.nextNode());) { const el = n.parentElement, t = n.textContent;
      if (!el || !/[0-9]/.test(t) || el.closest('#predict, #bar, script, style, .katex-html')) continue;
      const host = el.closest('annotation') ? el.closest('.katex') : el;
      if (!host || shownAt(host) < 0.15) continue;   // faint still reads: a dimmed future row can give the answer away
      const r = host.getBoundingClientRect(); if (!r.width || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) continue;
      // a single-digit answer turns up everywhere (step numbers, labels, data): count it only where it is shown as a result, after '='
      const small = Number.isInteger(p.answer) && Math.abs(p.answer) < 10;
      const cands = small ? (t.match(/=[ ]*[-−]?[0-9]+(?:[.][0-9]+)?/g) || []).flatMap(m => numsOf(m.slice(1))) : numsOf(t);
      if (cands.some(x => Math.abs(x - p.answer) <= tol)) hits.push(t.replace(/[ ]+/g, ' ').trim().slice(0, 50)); }
    if (hits.length) info.giveaway.push({ beat: b.i, answer: p.answer, where: hits.slice(0, 3) }); }
  if (!${LAYOUT}) return info;
  const vis = e => { if (!e || e.classList.contains('hidden')) return false; let o = 1, n = e;
    while (n && n !== document.body) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return false; o *= +cs.opacity; n = n.parentElement; } return o; };
  const R = e => e.getBoundingClientRect();
  const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const name = e => (e.id ? '#' + e.id : '') || ((e.querySelector('annotation') || {}).textContent || e.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 28) || e.className;
  const issues = [];
  for (const b of beats) {
    g.seek(g.starts[b.i] + b.T + 0.4); await wait(450);   // captions swap 220 ms after a beat change
    const out = [];
    const labs = [...document.querySelectorAll('#labels .lab')].map(e => ({ e, o: vis(e), r: R(e) })).filter(l => l.o > 0.05 && l.r.width > 0);
    const shown = labs.filter(l => l.o >= 0.3);
    for (const l of labs) if (l.o < 0.3) out.push('faint label (opacity < 0.3, reads as clutter): ' + name(l.e));
    for (const l of shown) { const r = l.r, inside = r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;   // fully off-screen is fine
      if (inside && (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight)) out.push('label cut off by the screen edge: ' + name(l.e)); }
    for (let a = 0; a < shown.length; a++) for (let c = a + 1; c < shown.length; c++) {
      const ov = inter(shown[a].r, shown[c].r), small = Math.min(shown[a].r.width * shown[a].r.height, shown[c].r.width * shown[c].r.height);
      if (small > 0 && ov / small > 0.25) out.push('labels overlap: ' + name(shown[a].e) + ' / ' + name(shown[c].e));
    }
    const boxes = [...document.querySelectorAll('.card, .panel, #code.open, #bar')].filter(e => vis(e) > 0.3).map(e => ({ e, r: R(e) }));
    for (const l of shown) for (const bx of boxes) if (!bx.e.contains(l.e) && inter(l.r, bx.r) > 0.3 * l.r.width * l.r.height) out.push('label under ' + name(bx.e) + ': ' + name(l.e));
    const cap = document.getElementById('captext');
    if (cap && vis(cap) && cap.innerText.trim()) for (const bx of boxes.filter(x => x.e.id !== 'bar')) if (inter(R(cap), bx.r) > 40) out.push('caption overlaps ' + name(bx.e));
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push('horizontal overflow');
    if (out.length) issues.push({ beat: b.i, out: [...new Set(out)] });
  }
  info.layout = issues; return info;`;

function runProbe(size) {
  let raw;
  try { raw = execFileSync('node', [join(HERE, 'probe.mjs'), file, '--size', size, '--timeout', '300000', '--eval', SCRIPT], { encoding: 'utf8', maxBuffer: 64 << 20 }); }
  catch (e) { raw = e.stdout || '{}'; }
  try { return JSON.parse(raw); } catch { return { errors: ['probe output unreadable'] }; }
}

const desk = runProbe('1440x900');
for (const e of desk.errors || []) E('page error: ' + e);
const g = desk.result;
if (!g || g.noHook) E('window.__gd test hook missing: keep the engine loop block');
else if (!Array.isArray(g.chapters)) E('window.__gd has no CHAPTERS: this player was built before the shared engine, so the beat checks cannot run (engine.md § 14, upgrading)');
else {
  const D = new Set(g.defaults), C = new Set(g.code);
  const predicts = g.beats.filter(b => b.predict), tweaks = g.beats.filter(b => b.tweak);
  // giveaways across questions: the engine shuffles the options, so only a fixed order can leak the place; length always can
  const mc = predicts.filter(b => b.predict.n > 1), place = {}; for (const b of mc.filter(b => b.predict.fixed)) place[b.predict.correct] = (place[b.predict.correct] || 0) + 1;
  for (const [k, c] of Object.entries(place)) if (c >= 3 && c / mc.filter(b => b.predict.fixed).length > 0.6) W(`${c} fixed-order questions have their answer in place ${+k + 1}: move some, or drop order: 'fixed'`);
  const longest = mc.filter(b => b.predict.len.every((l, j) => j === b.predict.correct || l * 1.15 < b.predict.len[b.predict.correct]));
  if (mc.length >= 3 && longest.length / mc.length >= 0.75) W(`the right answer is clearly the longest option in ${longest.length} of ${mc.length} questions (beats ${longest.map(b => b.i).join(', ')}): even the lengths out, or the learner can guess`);
  if (!g.quick && (predicts.length < 2 || predicts.length > 8)) W(`${predicts.length} checkpoints (aim for 3–6, spread through the explainer, including the mastery check; teach.mjs checks kinds and spacing)`);
  if (!g.quick && !g.beats.some(b => b.role === 'transfer' || b.role === 'check')) W('no transfer or check beat: the ending should run a new example and ask a reasoning question (instructional-design.md § 10)');
  for (const h of g.giveaway || []) W(`beat ${h.beat}: the numeric checkpoint's answer ${h.answer} is already on screen while it is asked (${h.where.map(x => JSON.stringify(x)).join(', ')}): hide it until the next beat answers`);
  for (const [k, m] of Object.entries(g.codeMeta || {})) if (m.kind && !['library', 'educational', 'pseudo'].includes(m.kind)) E(`CODE.${k}: kind "${m.kind}" is not library / educational / pseudo`);
  if (g.quick ? tweaks.length > 1 : tweaks.length !== 1) E(`${tweaks.length} tweak beats (need ${g.quick ? 'at most' : 'exactly'} 1)`);
  const ROLES = ['bridge', 'derive', 'transfer', 'limit', 'check', 'analogy', 'apply', 'misconception', 'connect'];
  const KINDS = ['predict', 'concept', 'apply', 'error', 'numeric', 'explain'];
  const bridges = g.beats.filter(b => b.role === 'bridge').length;
  if (bridges > 3) W(`${bridges} bridge beats (max 3: a prerequisite that needs more deserves its own episode, prerequisites.md § 3)`);
  const usedCh = new Set(); let curCode = null;
  for (const b of g.beats) {
    usedCh.add(b.ch);
    for (const k of b.setKeys) if (!D.has(k)) E(`beat ${b.i}: sets "${k}", which is not in DEFAULTS (it will jump instead of animating, and scrubbing breaks)`);
    if (b.code && !C.has(b.code)) E(`beat ${b.i}: code key "${b.code}" is not in CODE`);
    if (!(b.ch >= 0 && b.ch < g.chapters.length)) E(`beat ${b.i}: chapter ${b.ch} out of range`);
    if (b.predict) { const p = b.predict;
      if (!KINDS.includes(p.kind)) E(`beat ${b.i}: predict.kind "${p.kind}" is not one of ${KINDS.join(' / ')} (engine.md § 6)`);
      else if (p.kind === 'numeric') { if (!Number.isFinite(p.answer)) E(`beat ${b.i}: a numeric checkpoint needs a finite answer (computed from the simulation)`); }
      else if (p.kind === 'explain') { if (p.points < 2) E(`beat ${b.i}: an explain checkpoint needs points: at least 2 things a good answer contains`); }
      else {
        if (p.n < 2) E(`beat ${b.i}: predict needs at least 2 options`);
        else if (!(p.correct >= 0 && p.correct < p.n)) E(`beat ${b.i}: predict.correct = ${p.correct} is not one of its ${p.n} options`);
        if (p.whys >= 0 && p.whys !== p.n) E(`beat ${b.i}: predict.whys has ${p.whys} entries for ${p.n} options`);
        if (p.retry && p.whys < 0) E(`beat ${b.i}: predict.retry needs whys (the first wrong pick shows its why)`);
      }
      if (p.kind !== 'explain' && !p.explain) W(`beat ${b.i}: checkpoint has no explain (the reasoning behind the answer)`);
      if (b.i === g.beats.length - 1) E(`beat ${b.i}: a checkpoint can't be the last beat (the next beat answers it on the stage)`); }
    if (b.code) curCode = b.code;
    if (b.lines != null) { const L = [].concat(b.lines), key = curCode || g.code[0], m = g.codeMeta[key];
      if (m && L.some(x => !(x >= 1 && x <= m.n))) E(`beat ${b.i}: lines ${JSON.stringify(b.lines)} outside CODE.${key} (1–${m.n})`); }
    if (b.role && !ROLES.includes(b.role)) E(`beat ${b.i}: role "${b.role}" is not one of ${ROLES.join(' / ')} (instructional-design.md § 13)`);
    if (b.i === 0) continue;   // title card
    const n = b.cap.length;
    if (n > 230) W(`beat ${b.i}: caption is ${n} characters (max ~230; split the beat)`);
    const need = Math.max(b.T + 2, n / 16 + 1.5);
    if (b.dur + 0.5 < need) W(`beat ${b.i}: dur ${b.dur}s is shorter than the reading time (~${need.toFixed(1)}s for ${n} characters)`);
    if (!b.capFn && /\d\.\d/.test(b.cap)) W(`beat ${b.i}: fixed-text caption contains a decimal number ("${(b.cap.match(/[−-]?\d+\.\d+/) || [''])[0]}"); make cap a function that formats the simulated value`);
    if (!n && b.i !== g.beats.length - 1) W(`beat ${b.i}: empty caption`);
  }
  if (g.formula) lintFormula(g.formula);
  g.chapters.forEach((name, c) => { if (!usedCh.has(c)) E(`chapter ${c} "${name}" has no beats`); });
  const lay = [];
  for (const it of g.layout || []) for (const o of it.out) lay.push(['desktop', it.beat, o]);
  if (LAYOUT) {
    const phone = runProbe('390x844');
    for (const it of (phone.result && phone.result.layout) || []) for (const o of it.out) lay.push(['phone', it.beat, o]);
  }
  groupLayout(lay).forEach(W);
}

// the Math Formula lab (references/math-formula-lab.md): a clear entry, a component-by-component explanation, a justified worked example, an exit
function lintFormula(F) {
  if (!F.hasEl) { E('FORMULA is declared but the page has no #mlab: add the formula, formula-css and formula-html engine regions (engine.md § 16)'); return; }
  const seq = F.seq, open = seq.map(s => s.fl > 0.99), ids = new Set(Object.keys(F.terms));
  const visits = []; open.forEach((o, i) => { if (o && !open[i - 1]) visits.push([i, i]); if (o) visits[visits.length - 1][1] = i; });
  if (!visits.length) { W('FORMULA is declared but no beat opens the lab (fl: 1); delete it or enter it'); return; }
  if (visits.length > 2) W(`the lab is entered ${visits.length} times: one visit per central equation, at most 2 per explainer (math-formula-lab.md § 1)`);
  if (open[seq.length - 1]) E('the lab is still open on the last beat: exit (fl: 0) and show the formula working in the main scene (phase F)');
  for (const [a, b] of visits) {
    if (b + 1 >= seq.length || seq[b + 1].fl > 0.01) E(`lab visit at beats ${a}–${b} has no exit beat back to the stage (phase F)`);
    if (seq[a].focus || seq[a].step > 0) W(`beat ${a}: entering the lab should show the whole formula first, with no focus and no worked step (phase A)`);
    if (b - a + 1 < 4) W(`lab visit at beats ${a}–${b} is ${b - a + 1} beats: too short for components + intuition + a worked example; explain this equation inline instead (math-formula-lab.md § 1)`);
    const focused = new Set(); for (let i = a; i <= b; i++) seq[i].focus.split(',').map(x => x.trim()).filter(Boolean).forEach(x => focused.add(x));
    const missing = [...ids].filter(x => !focused.has(x)); if (missing.length) W(`lab visit at beats ${a}–${b} never focuses term(s) ${missing.join(', ')} (phase B)`);
  }
  seq.forEach((s, i) => {
    for (const id of s.focus.split(',').map(x => x.trim()).filter(Boolean)) if (!ids.has(id)) E(`beat ${i}: flFocus "${id}" is not a key of FORMULA.terms`);
    if (i > 0 && s.step > seq[i - 1].step && !open[i]) E(`beat ${i}: a worked step appears while the lab is closed`);
    if (i > 0 && s.step - seq[i - 1].step > 1.001) W(`beat ${i}: ${Math.round(s.step - seq[i - 1].step)} worked steps in one beat: one transformation per beat (phase D)`);
  });
  for (const [k, t] of Object.entries(F.terms)) { if (!t.what) E(`FORMULA.terms.${k} has no "what": say what the symbol represents`); if (!t.color) W(`FORMULA.terms.${k} has no colour: use its colour from the stage`); }
  if (F.steps.length < 2) W(`the worked example has ${F.steps.length} step(s): solve a real case step by step (phase D)`);
  F.steps.forEach((st, k) => { if (!st.why) E(`FORMULA.steps[${k}] has no "why": every transformation names the rule that allows it`);
    if (k > 0 && !/\\(ev|res)\{/.test(st.tex)) W(`FORMULA.steps[${k}] marks neither \\ev{} (what is evaluated) nor \\res{} (what it produced)`); });
  (F.mistakes || []).forEach((m, k) => { if (!m.tex || !m.why) E(`FORMULA.mistakes[${k}] needs tex (the wrong line) and why (why it is wrong)`); });
  seq.forEach((s, i) => { if (s.mistake > (F.mistakes || []).length) E(`beat ${i}: flMistake ${s.mistake} but FORMULA.mistakes has ${(F.mistakes || []).length}`);
    if (s.mistake > 0 && !open[i]) E(`beat ${i}: a common mistake is shown while the lab is closed`); });
  const maxStep = Math.max(...seq.map(s => s.step)); if (maxStep + 0.01 < F.steps.length) W(`only ${Math.floor(maxStep)} of ${F.steps.length} worked steps are ever shown`);
}

// one line per (view, problem kind, set of beats), listing the elements: 500 lines of repeats become a handful
function groupLayout(items) {
  const runs = a => { const r = []; for (const x of a) { const l = r[r.length - 1]; if (l && x === l[1] + 1) l[1] = x; else r.push([x, x]); }
    return r.map(([a, b]) => a === b ? a : `${a}–${b}`).join(', '); };
  const byMsg = new Map();
  for (const [view, beat, msg] of items) { const k = view + '\u0000' + msg; if (!byMsg.has(k)) byMsg.set(k, new Set()); byMsg.get(k).add(beat); }
  const byKind = new Map();
  for (const [k, beats] of byMsg) {
    const [view, msg] = k.split('\u0000'), i = msg.indexOf(': '), kind = i >= 0 ? msg.slice(0, i) : msg, what = i >= 0 ? msg.slice(i + 2) : '';
    const bl = [...beats].sort((a, b) => a - b), key = [view, kind, bl.join(',')].join('\u0000');
    if (!byKind.has(key)) byKind.set(key, { view, kind, bl, what: [] }); if (what) byKind.get(key).what.push(what);
  }
  return [...byKind.values()].map(g => `${g.view} beat${g.bl.length > 1 ? 's' : ''} ${runs(g.bl)}: ${g.kind}${g.what.length ? ': ' + (g.what.length > 6 ? g.what.slice(0, 6).join(', ') + ` … (+${g.what.length - 6})` : g.what.join(', ')) : ''}`);
}

if (JSON_OUT) console.log(JSON.stringify({ file, errors, warnings, beats: g && g.beats ? g.beats.length : 0 }, null, 2));
else {
  console.log(`lint ${file}: ${errors.length} error(s), ${warnings.length} warning(s)`);
  for (const e of errors) console.log('  ERROR   ' + e);
  for (const w of warnings) console.log('  warn    ' + w);
}
process.exit(errors.length ? 1 : 0);
