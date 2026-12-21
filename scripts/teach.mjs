#!/usr/bin/env node
/*
  teach.mjs: the teaching audit. lint checks that the player works; this checks that it is built to TEACH
  (references/instructional-design.md). It reads the player's TEACH map and its beats, and fails when the teaching
  design is missing or out of order: a formula before its problem, a stage dropped without a reason, checkpoints of
  one kind only, an analogy without its limit, a formula never interpreted or stress-tested.

    node teach.mjs <explainer.html> [--json] [--review]

  The player declares (before the engine's loop block; the engine ignores it):
    const TEACH = {
      mode: 'quick',                         // only for a quick explainer (6–12 beats); leave it out for a full one
      subject: 'algorithms',                 // a playbook key (references/subject-playbooks.md)
      objectives: ['…', '…', '…'],            // 3–5 things the learner can DO at the end
      why: '…', what: '…', how: '…',          // one sentence each: the problem it solves, what it is, how it works
      testedIn: { 4: 'study notes, recall 6' },   // an objective no checkpoint tests (beat.tests: [1]): where it is tested instead
      stages: ['hook', 'problem', ['intuition', 'build'], 'example', 'formal', 'limits', 'consolidate'],   // one entry per chapter
      skip: { apply: 'why this stage or level is left out' },     // any of the ten stages, or maths / practice / critical
      examples: { worked: '…', contrast: '…', edge: '…', transfer: '…' },     // the ladder (worked is required)
      misconceptions: [{ belief: '…', fix: '…' }],                             // ≥ 2: the wrong belief, and what on screen breaks it
      analogy: null | { is: '…', maps: '…', breaks: '…' },                      // null = no analogy used
      simplified: ['what this picture simplifies compared with a real implementation'],
      connects: { needs: ['…'], next: ['…'] },
    };

  Errors (exit 1) are design faults; warnings name a beat or a field to look at. --review also prints the questions no
  script can answer (evaluation-guide.md § 3, the teaching checklist), with the captions they are about, to be answered in writing.
*/
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), file = args.find(a => !a.startsWith('--'));
if (!file) { console.error('usage: node teach.mjs <explainer.html> [--json] [--review]'); process.exit(2); }
const JSON_OUT = args.includes('--json'), REVIEW = args.includes('--review');
const errors = [], warnings = [], E = m => errors.push(m), W = m => warnings.push(m);

const STAGES = ['hook', 'problem', 'intuition', 'build', 'example', 'formal', 'mechanism', 'apply', 'limits', 'consolidate'];
const LEVELS = ['maths', 'practice', 'critical'];
const SUBJECTS = ['ml', 'deep-learning', 'llm', 'maths', 'statistics', 'algorithms', 'programming', 'systems', 'physics', 'economics', 'other'];
const KINDS = ['predict', 'concept', 'apply', 'error', 'numeric', 'explain'];

const BODY = `await wait(500); const g = window.__gd; if (!g || !g.BEATS) return null; g.setPlaying(false);
  const plain = c => String(typeof c === 'function' ? c() : (c ?? '')).replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ');
  const end = i => g.stateAt(g.starts[i] + g.BEATS[i].T + 0.01), F = g.FORMULA;
  return { teach: g.TEACH ? JSON.parse(JSON.stringify(g.TEACH)) : null, chapters: g.CHAPTERS,
    beats: g.BEATS.map((b, i) => { const e = end(i); return { i, ch: b.ch, role: b.role || null, cap: plain(b.cap), tests: [].concat(b.tests || []), say: b.say != null, tweak: !!b.tweak, lines: b.lines != null,
      fl: e.fl ?? 0, flStep: e.flStep ?? 0, flSet: e.flSet || '', flMistake: Math.round(e.flMistake ?? 0), eq: (e.eqOp ?? 0) > 0.5 || (e.morph ?? 0) > 0.5,
      predict: b.predict ? { kind: b.predict.kind || 'predict', n: (b.predict.options || []).length, whys: (b.predict.whys || []).length, explain: !!b.predict.explain } : null }; }),
    formula: F ? { terms: Object.fromEntries(Object.entries(F.terms || {}).map(([k, v]) => [k, { why: !!v.why, unit: !!v.unit, effect: !!v.effect }])),
      steps: (F.steps || []).length, sets: Object.keys(F.sets || {}), mistakes: (F.mistakes || []).length } : null };`;
let raw; try { raw = execFileSync('node', [join(HERE, 'probe.mjs'), file, '--eval', BODY], { encoding: 'utf8', maxBuffer: 64 << 20 }); } catch (e) { raw = e.stdout || '{}'; }
let P; try { P = JSON.parse(raw).result; } catch { P = null; }

let stagesFlat = [];
const beatsOf = st => P.beats.filter(b => chStages[b.ch] && chStages[b.ch].includes(st));
let chStages = [];
const str = (x, n = 12) => typeof x === 'string' && x.trim().length >= n;

if (!P) E('the page has no window.__gd timeline: not an explainer player');
else if (!P.teach) E('no TEACH map: declare const TEACH = { … } before the engine loop block (instructional-design.md § 1). The teaching design is part of the build, not a note on the side');
else {
  const T = P.teach, B = P.beats, n = B.length, skip = T.skip || {}, QUICK = T.mode === 'quick';
  if (T.mode !== undefined && !QUICK) E(`TEACH.mode "${T.mode}": only 'quick' exists; leave it out for a full explainer`);
  if (QUICK && n > 13) E(`a quick explainer has 6–12 beats after the title card, this one has ${n - 1}: cut it, or drop mode: 'quick' and teach the whole path`);
  const has = role => B.some(b => b.role === role), first = pred => { const b = B.find(pred); return b ? b.i : -1; };

  /* ---- the map itself ---- */
  if (!SUBJECTS.includes(T.subject)) E(`TEACH.subject "${T.subject}" is not a playbook (${SUBJECTS.join(' / ')}; subject-playbooks.md)`);
  if (!Array.isArray(T.objectives) || T.objectives.length < (QUICK ? 1 : 3) || T.objectives.length > (QUICK ? 2 : 5)) E(`TEACH.objectives: ${QUICK ? '1–2' : '3–5'} things the learner can DO at the end, each checkable`);
  else for (const o of T.objectives) if (/^\s*(understand|know|learn|be familiar|appreciate)\b/i.test(o)) W(`objective "${o.slice(0, 50)}…" names a feeling, not an action: say what the learner can do (compute, predict, trace, explain why…)`);
  // every objective is tested by a checkpoint or the tweak (beat.tests), or says where else (testedIn)
  if (Array.isArray(T.objectives)) {
    const tested = new Set(B.filter(b => b.predict || b.tweak).flatMap(b => b.tests));
    T.objectives.forEach((o, k) => { if (!tested.has(k + 1) && !str((T.testedIn || {})[k + 1])) E(`objective ${k + 1} ("${o.slice(0, 50)}…") is never tested: add tests: [${k + 1}] to the checkpoint that tests it, or say where it is tested in TEACH.testedIn`); });
    for (const b of B) { if (b.tests.some(x => !(x >= 1 && x <= T.objectives.length))) E(`beat ${b.i}: tests ${JSON.stringify(b.tests)} is not a list of objective numbers (1–${T.objectives.length})`);
      if (b.tests.length && !b.predict && !b.tweak) E(`beat ${b.i}: tests is set, but the beat asks nothing (only a checkpoint or the tweak can test)`); }
  }
  for (const k of ['why', 'what', 'how']) if (!str(T[k], 20)) E(`TEACH.${k}: one sentence on ${{ why: 'the problem this concept exists to solve', what: 'what it is and what it is made of', how: 'how it works inside, step by step' }[k]}`);

  /* ---- stages: present, in a teachable order, or skipped for a stated reason ---- */
  if (!Array.isArray(T.stages) || T.stages.length !== P.chapters.length) E(`TEACH.stages needs one entry per chapter (${P.chapters.length} chapters, ${Array.isArray(T.stages) ? T.stages.length : 0} entries)`);
  else {
    chStages = T.stages.map(s => [].concat(s)); stagesFlat = [...new Set(chStages.flat())];
    for (const s of stagesFlat) if (!STAGES.includes(s)) E(`TEACH.stages: "${s}" is not a stage (${STAGES.join(' / ')})`);
    const at = s => chStages.findIndex(c => c.includes(s));
    const need = (s, why) => { if (at(s) < 0) E(`no "${s}" stage: ${why}`); };
    need('hook', 'open on a question, a surprise or a concrete problem, never on a definition');
    need('problem', 'the learner must see what goes wrong without this concept before meeting it');
    need('example', 'a concrete case is worked through step by step, nothing skipped');
    need('consolidate', 'end with the whole picture, a new case and a question that needs reasoning');
    if (at('intuition') < 0 && at('build') < 0) E('no "intuition" or "build" stage: the idea has to be constructed before it is formalised');
    if (!QUICK) for (const s of STAGES) if (at(s) < 0 && !['hook', 'problem', 'example', 'consolidate', 'intuition', 'build'].includes(s) && !str(skip[s])) E(`stage "${s}" is neither in TEACH.stages nor in TEACH.skip with a reason (skipping is fine when the subject doesn't need it; say why)`);
    if (at('hook') > 0) E('the hook is not the first chapter');
    if (at('problem') >= 0 && at('formal') >= 0 && at('problem') > at('formal')) E('"formal" comes before "problem": the definition or formula arrives before the learner knows what it is for');
    const idea = Math.min(...['intuition', 'build'].map(at).filter(x => x >= 0));
    if (at('formal') >= 0 && idea > at('formal')) E('"formal" comes before any intuition or build stage: intuition first, notation after');
    if (at('consolidate') >= 0 && at('consolidate') !== chStages.length - 1) W('"consolidate" is not the last chapter');
    // the first formal object on screen (a lab visit, an equation card, a derive beat) must come after the problem is established
    const firstFormal = first(b => b.fl > 0.5 || b.eq || b.role === 'derive'), probCh = at('problem');
    if (firstFormal >= 0 && probCh >= 0 && B[firstFormal].ch < probCh) E(`beat ${firstFormal} shows a formula or derivation before the problem chapter ("${P.chapters[probCh]}")`);
    if (firstFormal >= 0 && B[firstFormal].ch === 0 && chStages.length > 1) E(`beat ${firstFormal}: a formula in the opening chapter. Start from the situation; the notation comes once it is shorthand for something seen`);
    const ex = beatsOf('example').length; if (at('example') >= 0 && ex < (QUICK ? 2 : 4)) W(`the worked-example stage has ${ex} beat(s): solve it step by step, one operation per beat, every intermediate result on screen`);
  }
  const opening = B.slice(1, 4).find(b => /\b(is|are) (the process of|defined as|a (technique|method|procedure|process|way|type|kind|class) (of|for|to|that|which))\b/i.test(b.cap));
  if (opening) E(`beat ${opening.i} opens with a definition ("${opening.cap.slice(0, 70)}…"). Open with the situation and the problem; define the term once the learner has seen what it names`);

  /* ---- levels of understanding: evidence for each, or a reason ---- */
  const levels = {
    intuition: stagesFlat.includes('hook') && stagesFlat.includes('problem'),
    concept: stagesFlat.includes('build') || stagesFlat.includes('intuition'),
    operation: beatsOf('example').length + beatsOf('mechanism').length >= 4,
    maths: !!P.formula || has('derive') || B.some(b => b.eq),
    practice: has('apply') || B.some(b => b.lines) || B.some(b => b.tweak),
    critical: has('limit') || has('misconception') || B.some(b => b.predict && b.predict.kind === 'error'),
  };
  if (!QUICK) for (const l of LEVELS) if (!levels[l] && !str(skip[l])) E(`level "${l}" has no evidence in the player (${{ maths: 'a derive beat, an equation card or a Math Formula visit', practice: "a role: 'apply' beat, a code walkthrough or a tweak", critical: "a role: 'limit' or 'misconception' beat, or a find-the-mistake checkpoint" }[l]}) and no reason in TEACH.skip.${l}`);
  if (!QUICK && !levels.operation) W('operational level is thin: fewer than 4 beats in the example and mechanism stages. Can the learner say what happens inside, step by step?');
  if (!has('apply') && !str(skip.apply) && stagesFlat.includes('apply')) W("the apply stage has no beat tagged role: 'apply' (one real use, shown working on the stage, not a list)");

  /* ---- examples ---- */
  const X = T.examples || {};
  if (!str(X.worked)) E('TEACH.examples.worked: name the running example that is solved step by step');
  if (QUICK) { /* a quick explainer may end on its one checkpoint */ }
  else if (!str(X.transfer) && !has('transfer')) E("no transfer example: a new case run through the whole mechanism (TEACH.examples.transfer and a role: 'transfer' beat)");
  else if (str(X.transfer) && !has('transfer') && !has('check')) W("TEACH.examples.transfer is planned but no beat is tagged role: 'transfer'");
  if (!QUICK && !str(X.contrast) && !str(X.edge) && !has('limit')) W('no contrast or edge example: one case where the intuitive assumption is wrong teaches more than three where it is right');

  /* ---- misconceptions and analogies ---- */
  const M = T.misconceptions || [];
  if (M.length < (QUICK ? 1 : 2)) E('TEACH.misconceptions: at least 2 (quick: 1) wrong beliefs learners really hold, each with what on screen breaks it');
  for (const m of M) if (!str(m.belief) || !str(m.fix)) E(`misconception ${JSON.stringify(m).slice(0, 60)}… needs belief and fix`);
  if (T.analogy === undefined) E('TEACH.analogy: null if no analogy is used, or { is, maps, breaks }');
  else if (T.analogy) {
    for (const k of ['is', 'maps', 'breaks']) if (!str(T.analogy[k])) E(`TEACH.analogy.${k} is missing: an analogy states what it stands for, which parts map onto the real thing, and where it stops being accurate`);
    if (!has('analogy')) E("TEACH.analogy is set but no beat is tagged role: 'analogy'");
    else { const a = first(b => b.role === 'analogy'); if (!B.slice(a, a + 6).some(b => /\b(but|unlike|differs?|breaks?|stops?|not really|only an? (analogy|picture)|in reality|really|actually|real)\b/i.test(b.cap))) W(`the analogy at beat ${a} is never limited on screen in the next few beats: one caption says where it breaks and what really happens`); }
  } else if (has('analogy')) E("a beat is tagged role: 'analogy' but TEACH.analogy is null");

  /* ---- checkpoints: enough, varied, spread out, each wrong option explained ---- */
  const C = B.filter(b => b.predict), kinds = [...new Set(C.map(b => b.predict.kind))];
  const lo = QUICK ? 1 : n < 18 ? 2 : 3, hi = Math.max(4, Math.floor(n / 5));
  if (C.length < lo) E(`${C.length} checkpoint(s) in ${n} beats: at least ${lo}. Watching is not understanding`);
  if (C.length > hi) W(`${C.length} checkpoints in ${n} beats (more than about one in five): a quiz interrupts the story`);
  if (kinds.length < Math.min(3, C.length)) W(`checkpoints use ${kinds.length} kind(s) (${kinds.join(', ')}): vary them (${KINDS.join(' / ')}); a numeric or explain question tests what multiple choice can't`);
  for (const b of C) {
    if (!['numeric', 'explain'].includes(b.predict.kind) && b.predict.whys !== b.predict.n) E(`beat ${b.i}: every option needs its own why (${b.predict.whys} of ${b.predict.n}); a wrong option names the misconception it holds`);
    if (B[b.i + 1] && B[b.i + 1].predict) W(`beats ${b.i} and ${b.i + 1}: two checkpoints in a row; the answer to the first should be shown on the stage first`);
  }
  let run = 0, runStart = 1; const gaps = [];
  for (let i = 1; i < n; i++) { if (B[i].predict || B[i].tweak) { if (run > 14) gaps.push(`${runStart}–${i - 1}`); run = 0; runStart = i + 1; } else run++; }
  if (run > 14) gaps.push(`${runStart}–${n - 1}`);
  if (gaps.length) W(`no checkpoint for more than 14 beats (${gaps.join(', ')}): ask the learner to think before the next reveal`);
  const chk = B.filter(b => b.role === 'check');
  if (!QUICK && (!chk.length || !chk.some(b => b.predict))) W("no mastery check: one checkpoint near the end tagged role: 'check' that needs reasoning on a new case");

  /* ---- mathematics: the formula protocol ---- */
  if (P.formula) {
    const Fm = P.formula, noWhy = Object.entries(Fm.terms).filter(([, v]) => !v.why).map(([k]) => k);
    if (noWhy.length) W(`FORMULA terms without a why (what breaks without it / why it is combined this way): ${noWhy.join(', ')}`);
    if (!Object.values(Fm.terms).some(v => v.effect)) W('no FORMULA term says what changing it does (terms[id].effect): explain the relationship, not only the symbols');
    if (!Fm.mistakes) W('FORMULA.mistakes is empty: show one common wrong reading or calculation and why it is wrong (math-formula-lab.md, step 9)');
    else if (!B.some(b => b.flMistake > 0)) W('FORMULA.mistakes is declared but no beat shows one (flMistake: 1)');
    if (!Fm.sets.length || !B.some(b => b.flSet)) W('the formula is solved once only: change one input and solve again (FORMULA.sets + flSet), so the learner sees how the result moves');
    const vis = B.filter(b => b.fl > 0.99); if (vis.length && B[vis[0].i].ch === 0) E('the Math Formula lab opens in the first chapter');
  }

  /* ---- narration ---- */
  for (const b of B) { const nums = (b.cap.match(/[−-]?\d+[.,]\d+/g) || []).length; if (nums >= 5 && !b.say) W(`beat ${b.i}: the caption recites ${nums} decimals. Narrate what they mean; leave the values on screen (style guide § 6)`); }

  /* ---- honesty and connections ---- */
  if (!Array.isArray(T.simplified)) E('TEACH.simplified: list what the picture simplifies compared with a real implementation ([] only if nothing is)');
  else if (T.simplified.length && !B.some(b => /simplif|toy|\breal\b|in practice|production|actual|by hand|tiny|scaled.down|full.size/i.test(b.cap))) W('TEACH.simplified lists simplifications but no caption tells the learner (one caption: what is simplified, and what the real thing does)');
  const K = T.connects || {};
  if (!Array.isArray(K.needs) || !Array.isArray(K.next) || !K.next.length) E('TEACH.connects: { needs: [prerequisite ideas], next: [what this leads to] }');
  if (!QUICK && !has('connect')) W("no beat tagged role: 'connect': close with the map of how this idea ties to what came before and what comes next (built from the stage's own objects)");
  if (!QUICK && !has('limit') && !has('misconception') && !str(skip.limits)) W("no role: 'limit' or 'misconception' beat: show where the concept fails or what people get wrong about it");

  P.levels = levels; P.kinds = kinds; P.checkpoints = C.length;
}

if (JSON_OUT) console.log(JSON.stringify({ file, errors, warnings, stages: stagesFlat, levels: P && P.levels || null, checkpoints: P && P.checkpoints || 0, kinds: P && P.kinds || [] }, null, 2));
else {
  console.log(`teach ${file}: ${errors.length} error(s), ${warnings.length} warning(s)`);
  for (const e of errors) console.log('  ERROR   ' + e);
  for (const w of warnings) console.log('  warn    ' + w);
  if (P && P.levels) {
    console.log('  stages  ' + chStages.map((s, c) => `${P.chapters[c]} [${s.join('+')}]`).join(' → '));
    console.log('  levels  ' + Object.entries(P.levels).map(([k, v]) => `${k} ${v ? '✓' : (P.teach.skip || {})[k] ? 'skipped' : '✗'}`).join(' · '));
    console.log(`  checks  ${P.checkpoints} checkpoint(s): ${P.beats.filter(b => b.predict).map(b => `${b.i}:${b.predict.kind}`).join(' ')}`);
  }
  if (REVIEW && P && P.teach) {
    const T = P.teach, B = P.beats, cap = b => `      beat ${String(b.i).padStart(2)}  ${b.cap.slice(0, 150)}`;
    console.log('\nREVIEW: answer each in writing (yes + the beat that shows it, or no + the fix). A script cannot judge these.\n');
    console.log('  1. Transitions. Does each chapter open by saying why we move on (what the last step left unanswered)?');
    P.chapters.forEach((c, k) => { const b = B.find(x => x.ch === k && x.i > 0); if (b && k > 0) console.log(cap(b)); });
    console.log('  2. Why, not what. Does every mechanism caption say why it happens, what to notice or what it means, not just what moved?');
    console.log('  3. One new idea per beat, and every term defined before its first use?');
    console.log('  4. The worked example: is every intermediate result on screen, and is the reason for each operation said?');
    (T.objectives || []).forEach((o, k) => console.log(`  5. Objective "${o}": does ${B.filter(b => b.tests.includes(k + 1)).map(b => 'beat ' + b.i).join(', ') || (T.testedIn || {})[k + 1]} really test it, or only recall?`));
    for (const m of T.misconceptions || []) console.log(`  6. Misconception "${m.belief}": is it really broken on screen by "${m.fix}"?`);
    if (T.analogy) console.log(`  7. Analogy "${T.analogy.is}": are its mapping and its breaking point both said on screen?`);
    console.log('  8. Does each animation show the real mechanism (what moves, splits or adds on screen is what the algorithm moves, splits or adds)?');
    console.log('  9. Are the definitions accurate, and is every simplification labelled where the learner meets it?');
    console.log(' 10. Could a first-time learner now run a new case alone and explain the idea to a friend?');
  }
}
process.exit(errors.length ? 1 : 0);
