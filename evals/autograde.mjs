#!/usr/bin/env node
/*
  autograde.mjs: check the objective ("AUTO: …") expectations of evals/evals.json against one output file.

    node evals/autograde.mjs <output.html> <eval-id-or-name> [--out grading.json]

  Prints { expectations: [{ text, passed, evidence }] } for the AUTO lines; the other lines are left for a human or
  model grader (marked passed: null). Works on files made with or without the skill, so it can score a baseline too.
*/
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), SCRIPTS = join(HERE, '..', 'scripts');
const [file, which] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const outIdx = process.argv.indexOf('--out'), outFile = outIdx > 0 ? process.argv[outIdx + 1] : null;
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
    predicts: g.BEATS.filter(b => b.predict).length, tweaks: g.BEATS.filter(b => b.tweak).length, verdicts,
    decimalCaps: g.BEATS.map(b => ({ fn: typeof b.cap === 'function', d: /\\d\\.\\d/.test(capText(b)) })).filter(x => x.d),
    morph: !!(g.DEFAULTS && 'morph' in g.DEFAULTS) && !!document.querySelector('[id^="eq-"]'),
    code: g.CODE ? Object.keys(g.CODE).length : 0, codeHidden: !!document.getElementById('code') && !document.getElementById('code').classList.contains('open'),
    scroll: document.documentElement.scrollHeight > innerHeight + 2,
    filler: [...document.querySelectorAll('h1,h2,h3,h4')].map(h => h.innerText.trim()).filter(t => /^(quiz|applications?|overview|summary|further reading)\\b/i.test(t)) };`);
const I = info.result;

const CHECKS = {
  player: () => I && I.beats >= 10 && I.chapters >= 2 ? [true, `${I.beats} beats, ${I.chapters} chapters`] : [false, 'no window.__gd timeline (or fewer than 10 beats)'],
  lint: () => { let r; try { r = JSON.parse(execFileSync('node', [join(SCRIPTS, 'lint.mjs'), file, '--json', '--no-layout'], { encoding: 'utf8' })); } catch (e) { try { r = JSON.parse(e.stdout); } catch { return [false, 'lint did not run']; } }
    return [r.errors.length === 0, r.errors.length ? r.errors.slice(0, 4).join(' | ') : `0 errors, ${r.warnings.length} warnings`]; },
  predict: () => I ? [I.predicts >= 2 && I.predicts <= 3, `${I.predicts} predict beats`] : [false, 'no player'],
  tweak: () => !I ? [false, 'no player'] : I.tweaks !== 1 ? [false, `${I.tweaks} tweak beats`]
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
  engine: () => { if (!/@engine:/.test(src)) return [false, 'no engine regions'];
    try { execFileSync('node', [join(SCRIPTS, 'sync-engine.mjs'), '--check', file], { stdio: 'pipe' }); return [true, 'engine regions up to date']; } catch { return [false, 'engine regions out of date']; } },
};

const expectations = ev.expectations.map(text => {
  const m = text.match(/^AUTO:\s*(\w+)/);
  if (!m) return { text, passed: null, evidence: 'needs a grader' };
  const fn = CHECKS[m[1]]; if (!fn) return { text, passed: false, evidence: 'unknown check ' + m[1] };
  const [passed, evidence] = fn(); return { text, passed, evidence };
});
if (info.errors && info.errors.length) expectations.unshift({ text: 'page loads with no errors', passed: false, evidence: info.errors.join(' | ') });
const res = { eval: ev.name, file, expectations };
if (outFile) writeFileSync(outFile, JSON.stringify(res, null, 2));
console.log(JSON.stringify(res, null, 2));
