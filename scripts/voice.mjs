#!/usr/bin/env node
/*
  voice.mjs: bake a spoken narration into an explainer (one clip per beat, read from its caption).
  Needs Kokoro in a Python ≤ 3.12 environment (one-time):
    uv venv -p 3.12 ~/.venvs/kokoro && VIRTUAL_ENV=~/.venvs/kokoro uv pip install "kokoro>=0.9.4" soundfile torch
  (the first render also downloads the ~330 MB model from Hugging Face)

    node voice.mjs ml-viz/<slug>.html [--voice am_michael] [--speed 1.0] [--dry]   render + embed
    node voice.mjs ml-viz/<slug>.html --remove                                      take the narration out

  What is spoken: each beat's `say` (string or function) if it has one, else its caption turned into speech
  (HTML stripped, × ÷ √ · ≈ → ° % − ∞ and subscripts spelled out, 1.30 read as 1.3). --dry prints the spoken text only.
  Write a `say` for beats whose maths reads badly aloud. Captions keep their numbers; `say` can use the same computed values.
  The clips are MP3 data URIs inside <script id="mlx-voice" type="application/json">, so the file stays single and offline.
  The engine lengthens a beat to fit its clip, and shows a speaker button (V) only when narration is present.
  Env: KOKORO_PY (default ~/.venvs/kokoro/bin/python), VOICE_CACHE (default ~/.cache/ml-explainer-voice).
*/
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, basename } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const file = args.find(a => /\.html?$/.test(a));
if (!file) { console.error('usage: node voice.mjs <explainer.html> [--voice am_michael] [--speed 1] [--dry] [--remove]'); process.exit(2); }
const RE = /\n<script id="mlx-voice" type="application\/json">[^<]*<\/script>/g;   // every narration block, wherever it sits (the JSON never contains "<", escaped below)
let html = readFileSync(file, 'utf8');
if (args.includes('--remove')) { writeFileSync(file, html.replace(RE, '')); console.log(`${file}: narration removed`); process.exit(0); }
const voice = opt('--voice', 'am_michael'), speed = +opt('--speed', '1');

// 1. the spoken text of every beat, evaluated in the page (captions are functions of the simulation)
html = html.replace(RE, '');                       // render from the captions, never from stale narration
const tmp = file.replace(/\.html?$/, '.voice-tmp.html'); writeFileSync(tmp, html);
const probe = spawnSync('node', [join(HERE, 'probe.mjs'), tmp, '--eval',
  `for (let k = 0; k < 200 && !window.__gd; k++) await wait(100); const v = x => typeof x === 'function' ? x() : (x ?? ''); return window.__gd.BEATS.map(b => ({ say: b.say !== undefined ? String(v(b.say)) : null, cap: String(v(b.cap)) }))`],
  { encoding: 'utf8', maxBuffer: 1 << 26 });
spawnSync('rm', ['-f', tmp]);
const pr = JSON.parse(probe.stdout || '{}');
if (!pr.result) { console.error('could not read the captions:', pr.errors || probe.stderr); process.exit(1); }

const speak = s => s
  .replace(/<sup>\s*T\s*<\/sup>/g, ' transpose ').replace(/<sup>\s*2\s*<\/sup>|²/g, ' squared ')
  .replace(/<sub>(.*?)<\/sub>/g, ' $1 ').replace(/<[^>]+>/g, '')
  .replace(/&lt;(bos|eos|pad|unk|sep|cls|mask)&gt;|<(bos|eos|pad|unk|sep|cls|mask)>/gi, (_, a, b) => ' ' + ((a || b).toLowerCase() === 'pad' ? 'pad' : (a || b).toUpperCase().split('').join(' ')) + ' ')
  .replace(/√\s*\(/g, ' the square root of (').replace(/(\w)\s*\+\s*(\w)/g, '$1 plus $2').replace(/\/\s*2\b/g, ' over 2')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, ' and ').replace(/&lt;/g, ' less than ').replace(/&gt;/g, ' greater than ')
  .replace(/(\d)\.0+(?!\d)/g, '$1').replace(/(\d\.\d*?[1-9])0+(?!\d)/g, '$1')        // 45.0 → 45, 1.30 → 1.3
  .replace(/␣/g, ' space ').replace(/\[UNK\]/g, ' U N K ')
  .replace(/−∞/g, ' minus infinity ').replace(/∞/g, ' infinity ')
  .replace(/(\d)\s*×\s*(\d)/g, '$1 by $2').replace(/×/g, ' times ')
  .replace(/÷\s*/g, ' divided by ').replace(/√\s*(\w+)/g, ' root $1 ')
  .replace(/≈/g, ' about ').replace(/→/g, ' to ').replace(/ · /g, ' dot ').replace(/·/g, ' times ')
  .replace(/(\d+)⁻([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, b, e) => `${b} to the minus ${[...e].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('')}`)
  .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, c => ' ' + '₀₁₂₃₄₅₆₇₈₉'.indexOf(c) + ' ').replace(/ᵀ/g, ' transpose ').replace(/′/g, ' prime ')
  .replace(/≤/g, ' at most ').replace(/≥/g, ' at least ').replace(/≠/g, ' not equal to ').replace(/⊙/g, ' times elementwise ')
  .replace(/\s\+\s/g, ' plus ').replace(/_/g, ' ')
  .replace(/α/g, 'alpha').replace(/β/g, 'beta').replace(/γ/g, 'gamma').replace(/ε/g, 'epsilon').replace(/σ/g, 'sigma').replace(/Σ(?=[a-z])/g, 'Sigma ').replace(/Σ/g, 'Sigma').replace(/\|([a-z])\|/g, 'the length of $1')
  .replace(/Φ/g, 'Phi').replace(/θ/g, 'theta').replace(/μ/g, 'mu').replace(/λ/g, 'lambda').replace(/η/g, 'eta')
  .replace(/−(?=\d)/g, 'minus ').replace(/−/g, ' minus ').replace(/°/g, ' degrees').replace(/%/g, ' percent')
  .replace(/¼/g, 'a quarter').replace(/½/g, 'a half').replace(/\s=\s/g, ' equals ').replace(/…/g, '...')
  .replace(/[()]/g, ', ').replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/([,;:])(\s*[,;])+/g, '$1')
  .replace(/([.!?])\s*,/g, '$1').replace(/,\s*([.!?:;])/g, '$1').replace(/^[\s,]+|[\s,]+$/g, '').trim();
const texts = pr.result.map(b => speak(b.say ?? b.cap));
if (args.includes('--dry')) { texts.forEach((s, i) => console.log(`${String(i).padStart(2)}  ${s}`)); process.exit(0); }

// 2. render (cached) with Kokoro
const py = process.env.KOKORO_PY || join(homedir(), '.venvs/kokoro/bin/python');
if (!existsSync(py)) { console.error(`no Kokoro Python at ${py}: see the setup line at the top of this script`); process.exit(1); }
const cache = process.env.VOICE_CACHE || join(homedir(), '.cache/ml-explainer-voice');
const clips = texts.map((text, i) => ({ i, text })).filter(c => c.text);
console.log(`${file}: ${clips.length} clips, voice ${voice}, speed ${speed}`);
const r = spawnSync(py, [join(HERE, 'voice_render.py')], { input: JSON.stringify({ voice, speed, cache, clips }), encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'], maxBuffer: 1 << 26 });
if (r.status !== 0) { console.error('render failed'); process.exit(1); }
const done = JSON.parse(r.stdout.trim().split('\n').pop()).clips;

// 3. embed
const out = { voice, speed, clips: texts.map(() => null) };
let bytes = 0;
for (const c of done) { const b = readFileSync(c.file); bytes += b.length; out.clips[c.i] = { dur: c.dur, text: texts[c.i], src: 'data:audio/mpeg;base64,' + b.toString('base64') }; }
const tag = `<script id="mlx-voice" type="application/json">${JSON.stringify(out).replace(/</g, '\\u003c')}</script>`;
// before the main script: the 3D template's <script type="module">, or the 2D template's first inline <script>
const at = /\n<script type="module">/.test(html) ? /\n<script type="module">/ : /\n<script>/;
if (!at.test(html)) { console.error(`${file}: no main <script> to put the narration before`); process.exit(1); }
html = html.replace(at, m => '\n' + tag + m);
writeFileSync(file, html);
const total = done.reduce((s, c) => s + c.dur, 0);
console.log(`${file}: narration embedded, ${(total / 60).toFixed(1)} min of speech, ${(bytes / 1048576).toFixed(1)} MB audio`);
// re-publish to the user's library if this explainer is already there (a narrated version replaces the silent one)
if (!args.includes('--dry') && !process.env.ML_VIZ_NO_LIBRARY) {
  const reg = join(process.env.ML_VIZ_LIBRARY || join(homedir(), 'Documents', 'ml-viz'), '.library.json'), slug = basename(file, '.html');
  if (existsSync(reg) && JSON.parse(readFileSync(reg, 'utf8'))[slug]) {
    const lib = spawnSync('node', [join(HERE, 'library.mjs'), file], { encoding: 'utf8' }); process.stdout.write(lib.stdout || '');
  }
}
