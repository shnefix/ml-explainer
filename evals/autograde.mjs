#!/usr/bin/env node
/*
  autograde.mjs: check the objective ("AUTO: …") expectations of evals/evals.json against one output file.

    node evals/autograde.mjs <output.html> <eval-id-or-name> [--out grading.json]

    node evals/autograde.mjs <output.html> <eval> --companion <stem>    companion files under another name (default: same stem)

  Prints { expectations: [{ text, layer, passed, evidence }], summary } for the AUTO lines; the other lines are left for a
  human or model grader (marked passed: null). Works on files made with or without the skill, so it can score a baseline too.

  Three layers, kept apart on purpose (references/evaluation-guide.md):
    technical          does the player work? (player, lint, predict, tweak, computed, morph, nofiller, code, stage2d/3d, frame, engine)
    educational-auto   do the learning artifacts exist and agree? (lab, torch, numbers, study, anki, transfer, roles: scripts/companion.mjs;
                       teach: scripts/teach.mjs, the teaching audit)
    educational-review "REVIEW <dimension>: …" lines: the rubric a grader scores 0–2 (evaluation-guide.md § 3)
    review             other free-text lines: topic-specific content checks for a grader
  None of them measures whether a learner learned anything: that needs a learner (evaluation-guide.md § 4).
*/
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), SCRIPTS = join(HERE, '..', 'scripts');
const argv = process.argv.slice(2), [file, which] = argv.filter((a, i) => !a.startsWith('--') && !['--out', '--companion'].includes(argv[i - 1]));
const outIdx = process.argv.indexOf('--out'), outFile = outIdx > 0 ? process.argv[outIdx + 1] : null;
const compIdx = process.argv.indexOf('--companion'), compStem = compIdx > 0 ? process.argv[compIdx + 1] : file.replace(/\.html?$/, '');
if (!file || !which) { console.error('usage: node autograde.mjs <output.html> <eval-id-or-name> [--out grading.json]'); process.exit(2); }
const ev = JSON.parse(readFileSync(join(HERE, 'evals.json'), 'utf8')).evals.find(e => String(e.id) === which || e.name === which);
if (!ev) { console.error('no eval ' + which); process.exit(2); }
const src = readFileSync(file, 'utf8');

const probe = (body, extra = []) => {
  let raw; try { raw = execFileSync('node', [join(SCRIPTS, 'probe.mjs'), file, ...extra, '--eval', body], { encoding: 'utf8', maxBuffer: 32 << 20 }); }
  catch (e) { raw = e.stdout || '{}'; }
  try { return JSON.parse(raw); } catch { return { errors: ['unreadable probe output'] }; }
};
const info = probe(`await wait(600); const g = window.__gd; if (!g || !g.BEATS) return null; g.setPlaying(false);
  const capText = b => String(typeof b.cap === 'function' ? b.cap() : b.cap).replace(/<[^>]+>/g, '');
  const ti = g.BEATS.findIndex(b => b.tweak); let verdicts = null;
  if (ti >= 0) { g.seek(g.starts[ti] + g.BEATS[ti].T + 0.3); await wait(500);
    const r = document.querySelector('#tweak input[type=range]'), out = document.querySelector('#tweak .res, #tres');
    if (r && out) { verdicts = [];
      for (const v of [r.min, r.max]) { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); await wait(250); verdicts.push(out.innerText.trim()); }
      r.value = r.defaultValue; r.dispatchEvent(new Event('input', { bubbles: true })); } }
  return { beats: g.BEATS.length, chapters: (g.CHAPTERS || []).length,
    roles: g.BEATS.map(b => b.role || null),
    quick: !!(g.TEACH && g.TEACH.mode === 'quick'), predicts: g.BEATS.filter(b => b.predict).length, tweaks: g.BEATS.filter(b => b.tweak).length, verdicts,
    decimalCaps: g.BEATS.map(b => ({ fn: typeof b.cap === 'function', d: /\\d\\.\\d/.test(capText(b)) })).filter(x => x.d),
    morph: !!(g.DEFAULTS && 'morph' in g.DEFAULTS) && !!document.querySelector('[id^="eq-"]'),
    code: g.CODE ? Object.keys(g.CODE).length : 0, codeHidden: !!document.getElementById('code') && !document.getElementById('code').classList.contains('open'),
    scroll: document.documentElement.scrollHeight > innerHeight + 2,
    filler: [...document.querySelectorAll('h1,h2,h3,h4')].map(h => h.innerText.trim()).filter(t => /^(quiz|applications?|overview|summary|further reading)\\b/i.test(t)) };`);
const I = info.result;

const CHECKS = {
  player: () => I && I.beats >= (I.quick ? 6 : 10) && I.chapters >= (I.quick ? 1 : 2) ? [true, `${I.beats} beats, ${I.chapters} chapters`] : [false, 'no window.__gd timeline (or fewer than 10 beats)'],
  lint: () => { let r; try { r = JSON.parse(execFileSync('node', [join(SCRIPTS, 'lint.mjs'), file, '--json', '--no-layout'], { encoding: 'utf8' })); } catch (e) { try { r = JSON.parse(e.stdout); } catch { return [false, 'lint did not run']; } }
    return [r.errors.length === 0, r.errors.length ? r.errors.slice(0, 4).join(' | ') : `0 errors, ${r.warnings.length} warnings`]; },
  predict: () => I ? [I.predicts >= (I.quick ? 1 : 3) && I.predicts <= 8, `${I.predicts} checkpoints (need ${I.quick ? '1–2' : '3–8'})`] : [false, 'no player'],
  tweak: () => !I ? [false, 'no player'] : I.quick && !I.tweaks ? [true, 'quick explainer, no tweak'] : I.tweaks !== 1 ? [false, `${I.tweaks} tweak beats`]
    : !I.verdicts ? [false, 'tweak beat has no range input + result line'] : [I.verdicts[0] !== I.verdicts[1], `min: "${I.verdicts[0].slice(0, 80)}" · max: "${I.verdicts[1].slice(0, 80)}"`],
  computed: () => { if (!I) return [false, 'no player']; const n = I.decimalCaps.length, f = I.decimalCaps.filter(x => x.fn).length;
    return [n === 0 || f / n >= 0.8, `${f}/${n} captions with decimals are computed functions`]; },
  morph: () => I ? [I.morph, I.morph ? 'eq-* terms and a morph field' : 'no \\htmlId equation targets or no morph field'] : [false, 'no player'],
  nofiller: () => I ? [!I.scroll && !I.filler.length, I.filler.length ? 'filler headings: ' + I.filler.join(', ') : I.scroll ? 'page scrolls' : 'no filler sections, no scroll'] : [false, 'no player'],
  code: () => I ? [I.code >= 3 && I.codeHidden, `${I.code} code entries, ${I.codeHidden ? 'hidden' : 'shown'} by default`] : [false, 'no player'],
  stage2d: () => [/id="stage"/.test(src) && !/three@/.test(src), /three@/.test(src) ? 'imports three.js' : 'SVG stage'],
  stage3d: () => [/three@/.test(src) && /OrbitControls/.test(src), /three@/.test(src) ? 'three.js + OrbitControls' : 'no three.js'],
  frame: () => {   // screenshot every beat, then score the frames against the quality bar (takes about a minute)
    const shots = mkdtempSync(join(tmpdir(), 'mlviz-frame-'));
    try { execFileSync('bash', [join(SCRIPTS, 'beats.sh'), file, shots], { stdio: 'pipe' }); } catch {}
    let r; try { r = JSON.parse(execFileSync('node', [join(SCRIPTS, 'frame.mjs'), shots, '--json'], { encoding: 'utf8' })); }
    catch (e) { try { r = JSON.parse(e.stdout); } catch { return [false, 'no beat screenshots to score']; } }
    finally { rmSync(shots, { recursive: true, force: true }); }
    return [r.pass, `fill ${(r.fill * 100).toFixed(0)}%, colour ${(r.colour * 100).toFixed(0)}%, change ${r.change.toFixed(1)} (bar: 20% / 12% / 8)`]; },
  // ---- educational-auto: the companion files (scripts/companion.mjs), run once and shared by these checks
  lab: () => { const a = comp().areas.lab; return [!!a && a.pass, a ? (a.errors[0] || `${a.info.checks} CHECK lines, ${a.info.torch}`) : 'companion check did not run']; },
  torch: () => { const a = comp().areas.lab, t = a && a.info.torch; return [!!t && /^TORCH ok/.test(t), t || 'no TORCH line (no lab, or the lab failed)']; },
  numbers: () => { const c = comp(), a = c.areas.numbers, lab = c.areas.lab;
    if (!c.files.lab || !c.files.study) return [false, 'nothing to compare: needs both <stem>.lab.py and <stem>.study.md'];
    if (!lab || !lab.info.checks) return [false, 'the lab printed no CHECK lines'];
    return [!!a && a.pass && !!c.files.player, !a ? 'companion check did not run' : a.errors[0] || `player shows ${a.info.inPlayer} CHECK values; ${a.info.studyDecimals} decimals in the notes all computed`]; },
  study: () => { const a = comp().areas.study; return [!!a && a.pass, a ? (a.errors[0] || `${a.info.words} words, ${a.info.recall} recall questions, all sections`) : 'companion check did not run']; },
  anki: () => { const a = comp().areas.anki; return [!!a && a.pass, a ? (a.errors[0] || `${a.info.cards} cards, importable`) : 'companion check did not run']; },
  transfer: () => { const inPlayer = I ? I.roles.filter(r => r === 'transfer' || r === 'limit' || r === 'check').length : 0, st = comp().areas.study;
    const inNotes = !!st && !!comp().files.study && !st.errors.some(e => /Transfer and limits/.test(e));
    return [inPlayer > 0 || inNotes, `${inPlayer} transfer/limit beats in the player; ${inNotes ? 'a' : 'no'} Transfer and limits section in the notes`]; },
  notorch: () => { const a = comp().areas.lab, t = a && a.info.torch; return [!!t && /^TORCH n\/a/.test(t), t ? `${t} (PyTorch adds nothing to this topic, so the lab should say n/a)` : 'no TORCH line']; },
  bridge: () => { if (!I) return [false, 'no player']; const n = I.roles.filter(r => r === 'bridge').length; return [n >= 1 && n <= 3, `${n} bridge beats (need 1–3 when the learner says a prerequisite is shaky)`]; },
  roles: () => { if (!I) return [false, 'no player']; const R = ['bridge', 'derive', 'transfer', 'limit', 'check', 'analogy', 'apply', 'misconception', 'connect'], bad = I.roles.filter(r => r && !R.includes(r));
    const c = Object.fromEntries(R.map(r => [r, I.roles.filter(x => x === r).length]));
    return [!bad.length && c.bridge <= 3 && c.derive >= 1, `${JSON.stringify(c)}${bad.length ? ' unknown: ' + bad.join(',') : ''} (need ≥ 1 derive, ≤ 3 bridge)`]; },
  // the teaching audit (scripts/teach.mjs): the TEACH map, the stage order, checkpoints, the formula protocol, misconceptions, connections
  teach: () => { let r; try { r = JSON.parse(execFileSync('node', [join(SCRIPTS, 'teach.mjs'), file, '--json'], { encoding: 'utf8' })); } catch (e) { try { r = JSON.parse(e.stdout); } catch { return [false, 'teach.mjs did not run']; } }
    return [r.errors.length === 0, r.errors.length ? r.errors.slice(0, 4).join(' | ') : `0 errors, ${r.warnings.length} warnings; stages ${r.stages.join(' → ')}`]; },
  engine: () => { if (!/@engine:/.test(src)) return [false, 'no engine regions'];
    try { execFileSync('node', [join(SCRIPTS, 'sync-engine.mjs'), '--check', file], { stdio: 'pipe' }); return [true, 'engine regions up to date']; } catch { return [false, 'engine regions out of date']; } },
};

let COMP = null;
function comp() {
  if (COMP) return COMP;
  let raw; try { raw = execFileSync('node', [join(SCRIPTS, 'companion.mjs'), compStem, '--player', file, '--json'], { encoding: 'utf8', maxBuffer: 32 << 20 }); }
  catch (e) { raw = e.stdout || '{}'; }
  try { COMP = JSON.parse(raw); } catch { COMP = {}; }
  COMP.areas = COMP.areas || {}; COMP.files = COMP.files || {}; return COMP;
}
const EDU_AUTO = new Set(['lab', 'torch', 'notorch', 'numbers', 'study', 'anki', 'transfer', 'roles', 'bridge', 'teach']);
const expectations = ev.expectations.map(text => {
  const m = text.match(/^AUTO:\s*(\w+)/), r = text.match(/^REVIEW\s+(\w+)/);
  if (r) return { text, layer: 'educational-review', dimension: r[1], passed: null, evidence: 'score 0–2 with evaluation-guide.md § 3' };
  if (!m) return { text, layer: 'review', passed: null, evidence: 'needs a grader' };
  const layer = EDU_AUTO.has(m[1]) ? 'educational-auto' : 'technical';
  const fn = CHECKS[m[1]]; if (!fn) return { text, layer, passed: false, evidence: 'unknown check ' + m[1] };
  const [passed, evidence] = fn(); return { text, layer, passed, evidence };
});
if (info.errors && info.errors.length) expectations.unshift({ text: 'page loads with no errors', layer: 'technical', passed: false, evidence: info.errors.join(' | ') });
const summary = {};
for (const x of expectations) { const s = (summary[x.layer] ??= { passed: 0, failed: 0, pending: 0 }); s[x.passed === null ? 'pending' : x.passed ? 'passed' : 'failed']++; }
const res = { eval: ev.name, file, summary, expectations };
if (outFile) writeFileSync(outFile, JSON.stringify(res, null, 2));
console.log(JSON.stringify(res, null, 2));
