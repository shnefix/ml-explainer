/* ml-explainer engine: PLAYER. Timeline state, chapter map, transport + keys, pause-and-predict, captions, code panel.
   Needs from the topic: BEATS, CHAPTERS, CODE. Optional (function declaration): rerunUser() for the tweak beat.
   Edit here, then run scripts/sync-engine.mjs. */
let t = 0, playing = false, speed = 1, lastBeat = -1, S_now = null;
const answered = new Map();      // beat index → the learner's answer (option index, number, or 'said')
let userAnimStart = performance.now();   // the tweak beat's own clock (the viewer's run animates while paused)

// chapter map: one segment per chapter sized by duration, a tick per beat; click or drag to scrub
const segs = $('segs'); const chDur = CHAPTERS.map(() => 0), chStart = CHAPTERS.map(() => Infinity);
BEATS.forEach((b, i) => { chDur[b.ch] += b.dur; chStart[b.ch] = Math.min(chStart[b.ch], starts[i]); });
const segEls = CHAPTERS.map((name, c) => {
  const s = document.createElement('div'); s.className = 'seg'; s.style.flex = chDur[c];
  s.innerHTML = `<i></i><span>${name}</span>`;
  BEATS.forEach((b, i) => { if (b.ch === c && starts[i] > chStart[c]) { const tk = document.createElement('div'); tk.className = 'tick'; tk.style.left = ((starts[i] - chStart[c]) / chDur[c] * 100) + '%'; s.appendChild(tk); } });
  segs.appendChild(s); return s;
});
function timeFromX(clientX) {
  for (let c = 0; c < segEls.length; c++) {
    const r = segEls[c].getBoundingClientRect();
    if (clientX <= r.right + 2 || c === segEls.length - 1) return clamp(chStart[c] + clamp((clientX - r.left) / r.width, 0, 1) * chDur[c], 0, TOTAL - 0.01);
  }
}
let scrubbing = false;
$('track').addEventListener('pointerdown', e => { scrubbing = true; $('track').setPointerCapture(e.pointerId); seek(timeFromX(e.clientX)); });
$('track').addEventListener('pointermove', e => { if (scrubbing) seek(timeFromX(e.clientX)); });
$('track').addEventListener('pointerup', () => scrubbing = false);
$('track').addEventListener('keydown', e => { if (e.key === 'Home') seek(0); else if (e.key === 'End') seek(TOTAL); });

function seek(nt) { t = clamp(nt, 0, TOTAL - 0.01); holdVoice = false; if (typeof audio !== 'undefined') { audio.pause(); audioBeat = -1; } }   // the voice restarts from the new spot
function setPlaying(p) {
  playing = p; if (p) { holdVoice = false; const vs = $('voicestart'); if (vs) vs.classList.remove('show'); }
  $('playicon').innerHTML = p ? '<path d="M3 2h4v12H3zM9 2h4v12H9z"/>' : '<path d="M4 2l10 6-10 6z"/>';
  $('play').setAttribute('aria-label', p ? 'Pause' : 'Play');
}
function gotoBeat(i) { i = clamp(i, 0, BEATS.length - 1); seek(starts[i] + 0.001); }
// waiting at an unanswered checkpoint: play / space goes to the question instead of running past it (→ still skips it)
function atOpenQuestion() { const i = beatAt(t), b = BEATS[i]; return !!b.predict && !answered.has(i) && t >= starts[i] + b.T - 0.05; }
$('play').onclick = () => {
  if (!playing && atOpenQuestion()) { const f = $('predict').querySelector('.opt:not([disabled]), input:not([disabled]), textarea, button'); if (f) f.focus(); return; }
  if (t >= TOTAL - 0.05) seek(0); setPlaying(!playing); };
$('next').onclick = () => gotoBeat(beatAt(t) + 1);
$('prev').onclick = () => { const i = beatAt(t); gotoBeat(t - starts[i] > 1.5 ? i : i - 1); };
$('speed').onchange = e => speed = +e.target.value;
// the code panel never covers the scene: on wide screens the stage narrows to the space beside it (phones: it overlays)
function setCode(o) { $('code').classList.toggle('open', o); $('codebtn').classList.toggle('on', o); document.body.classList.toggle('codeopen', o); stageResize(); }
let codeByViewer = false;   // once the viewer toggles the panel, beats stop opening/closing it
$('codebtn').onclick = () => { codeByViewer = true; setCode(!$('code').classList.contains('open')); };
$('viewbtn').onclick = () => resetView();
// transcript on/off: remembered per viewer (storage can be blocked: then it just resets on reload)
const store = { get(k) { try { return localStorage.getItem('mlx.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('mlx.' + k, v); } catch {} } };
function setCaptions(on) {
  document.body.classList.toggle('nocap', !on); const b = $('capbtn');
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.title = on ? 'Hide transcript (T)' : 'Show transcript (T)';
  store.set('captions', on ? '1' : '0');
}
$('capbtn').onclick = () => setCaptions(document.body.classList.contains('nocap'));
setCaptions(store.get('captions') !== '0');

// narration: one <audio> follows the timeline (seek, pause, speed). At a predict/tweak pause the sentence is allowed to finish.
let holdVoice = false, voiceOn = !!VOICE && store.get('voice') !== '0', voiceStarting = false, voiceTried = false;
const audio = new Audio(); audio.preload = 'auto';
let audioBeat = -1;
$('voicebtn').style.display = VOICE ? '' : 'none';
function setVoice(on) {
  voiceOn = on && !!VOICE; const b = $('voicebtn');
  b.classList.toggle('on', voiceOn); b.setAttribute('aria-pressed', voiceOn); b.title = voiceOn ? 'Mute narration (V)' : 'Turn on narration (V)';
  $('voiceicon').innerHTML = voiceOn ? '<path d="M2 6h3l4-3v10l-4-3H2zM11 5.2a4 4 0 0 1 0 5.6l-.9-.9a2.7 2.7 0 0 0 0-3.8zM12.8 3.4a6.5 6.5 0 0 1 0 9.2l-.9-.9a5.2 5.2 0 0 0 0-7.4z"/>'
                                    : '<path d="M2 6h3l4-3v10l-4-3H2zM10.6 6.1l.9-.9L13 6.7l1.5-1.5.9.9L13.9 7.6l1.5 1.5-.9.9L13 8.5 11.5 10l-.9-.9 1.5-1.5z"/>';
  if (VOICE) store.set('voice', voiceOn ? '1' : '0');
  if (!voiceOn) audio.pause();
}
$('voicebtn').onclick = () => setVoice(!voiceOn);
setVoice(voiceOn);
$('voicestart').onclick = () => setPlaying(true);
// test once at load whether this browser lets sound start before a click; if not, wait at the start with a big play button
if (VOICE && voiceOn && !REDUCED) {
  const probe = new Audio(VOICE.clips.find(Boolean).src); probe.volume = 0;
  probe.play().then(() => { probe.pause(); voiceTried = true; }).catch(e => {
    if (e.name !== 'NotAllowedError') return; voiceTried = true; seek(0); setPlaying(false); $('voicestart').classList.add('show'); });
}
// the narration's position on the timeline, when a clip of beat i is audibly playing (else null)
function voiceClock(i) {
  if (!voiceOn || voiceStarting || audioBeat !== i || !(audio.currentTime > 0) || (audio.paused && !audio.ended)) return null;
  return starts[i] + audio.currentTime;
}
function voiceTick(S) {
  const clip = VOICE && VOICE.clips[S.beat];
  if (!voiceOn || !clip) { if (!audio.paused) audio.pause(); return; }
  if (audioBeat !== S.beat) { audio.pause(); audio.src = clip.src; audioBeat = S.beat; voiceStarting = false; }
  if (playing) {
    audio.playbackRate = speed;
    if (S.local >= clip.dur - 0.05 || audio.ended) return;   // a finished clip is never replayed
    if (audio.paused) {
      if (voiceStarting) return; voiceStarting = true;
      const go = () => { try { audio.currentTime = S_now ? S_now.local : S.local; } catch {}
        audio.play().then(() => { voiceStarting = false; voiceTried = true; }).catch(e => {
          voiceStarting = false;
          // the browser blocks sound until the viewer interacts: the first time, wait at the start with a big play button
          if (e.name === 'NotAllowedError' && !voiceTried) { voiceTried = true; setPlaying(false); $('voicestart').classList.add('show'); }
        }); };
      audio.readyState >= 1 ? go() : audio.addEventListener('loadedmetadata', go, { once: true });
    } else if (Math.abs(audio.currentTime - S.local) > 0.35 * Math.max(1, speed)) audio.currentTime = S.local;
  } else if (!holdVoice && !audio.paused) audio.pause();
}
addEventListener('keydown', e => {
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;                               // leave browser shortcuts alone
  if (e.code === 'Space' && e.target.closest && e.target.closest('button, a')) return;   // a focused button or answer option is pressed, not the video
  if (e.code === 'Space') { e.preventDefault(); $('play').click(); }
  else if (e.code === 'ArrowRight') $('next').click();
  else if (e.code === 'ArrowLeft') $('prev').click();
  else if (e.key === 'c' || e.key === 'C') $('codebtn').click();
  else if (e.key === 'r' || e.key === 'R') resetView();
  else if (e.key === 't' || e.key === 'T') $('capbtn').click();
  else if (e.key === 'v' || e.key === 'V') $('voicebtn').click();
  else if (e.key === 'h' || e.key === 'H') toggleBar();
  else if (e.key === 'p' || e.key === 'P') toggleResults();
  else if (e.key === 'Escape') toggleResults(false);
});
// a mouse click on the bar doesn't keep the focus, so space afterwards still means play / pause
$('bar').addEventListener('click', e => { if (e.detail && document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur(); });
// hide / show the control bar (H): the caption drops into the freed space; remembered per viewer
function toggleBar(hide = !document.body.classList.contains('nobar')) {
  const inBar = document.activeElement && document.activeElement.closest && document.activeElement.closest('#bar, #barshow');
  document.body.classList.toggle('nobar', hide);
  try { localStorage.setItem('mlx-nobar', hide ? '1' : '0'); } catch (_) {}
  if (inBar) (hide ? $('barshow') : $('barbtn')).focus({ preventScroll: true });   // keyboard focus follows the button; the H key leaves it alone
}
$('barbtn').onclick = () => toggleBar(true);
$('barshow').onclick = () => toggleBar(false);
try { if (localStorage.getItem('mlx-nobar') === '1') document.body.classList.add('nobar'); } catch (_) {}
if ($('tnext')) $('tnext').onclick = () => { gotoBeat(beatAt(t) + 1); setPlaying(true); };

// checkpoints (pause-and-predict): the beat with `predict` asks and the video waits; the next beat answers on the stage.
// predict = { kind?, q, explain, … }. kind picks the question type (instructional-design.md § 8):
//   'predict' (default) | 'concept' | 'apply' | 'error'   multiple choice: { options, correct, whys: [why per option], retry?: true }
//       whys: each option's own reason (a wrong option names the misconception it holds); shown for the picked option, all on reveal
//       retry: a first wrong pick shows its why and lets the learner think again before the answer is revealed
//   'numeric'   the learner computes a value: { answer, tol?, unit?, hint?, show? }. One retry (with the hint), then the answer
//       options are shown in a random order (the answer's place in the source gives nothing away); order: 'fixed' keeps a natural scale in order
//   'explain'   the learner says it in their own words: { points: [what a good answer contains] }, then rates it. The text itself is never stored
// tests: [1, 3] on the beat names the TEACH.objectives (1-based) the question tests; the saved results use it to find weak spots
const tried = new Map();         // beat index → wrong answers already given (retry)
const val = x => typeof x === 'function' ? x() : x;
const KIND_LABEL = { predict: 'Predict', concept: 'Check the idea', apply: 'Apply it', error: 'Find the mistake', numeric: 'Work it out', explain: 'In your own words' };
const orders = new Map();        // beat index → the order its options are shown in (stable until the page reloads)
function optionOrder(i) {
  if (orders.has(i)) return orders.get(i);
  const p = BEATS[i].predict, o = p.options.map((_, j) => j);
  if (p.order !== 'fixed') {
    const last = o.length - 1, pin = /^(both|neither|none of|all (of|two|three|four))\b/i.test(plain(p.options[last]));   // "Both" reads right only at the end
    for (let k = pin ? last - 1 : last; k > 0; k--) { const r = Math.floor(Math.random() * (k + 1)); [o[k], o[r]] = [o[r], o[k]]; }
  }
  orders.set(i, o); return o;
}
function renderPredict(i) {
  const b = BEATS[i], p = b.predict, el = $('predict'), ans = answered.get(i), wrong = tried.get(i) || [], done = ans !== undefined;
  const kind = p.kind || 'predict', head = `<div class="kind">${KIND_LABEL[kind] || kind}</div><div class="q">${val(p.q)}</div>`;
  const cont = '<div style="margin-top:10px"><button class="btn primary" id="pcont">Show me ▸</button></div>';
  if (kind === 'numeric') {
    const target = +val(p.answer), tol = p.tol ?? 0.01, good = v => Math.abs(v - target) <= tol + 1e-9;
    el.innerHTML = `${head}<div class="num"><input id="pnum" type="text" inputmode="decimal" autocomplete="off" aria-label="Your answer" ${done ? 'disabled' : ''} value="${done ? ans : wrong.length ? wrong[wrong.length - 1] : ''}">
      ${p.unit ? `<span>${val(p.unit)}</span>` : ''}${done ? '' : '<button class="btn" id="pchk">Check</button>'}</div>
      <div class="fb">${done ? (good(+ans) ? '✓ ' : `The answer is <b>${p.show ? val(p.show) : target}</b>. `) + val(p.explain)
        : wrong.length ? 'Not quite. ' + (p.hint ? val(p.hint) : 'Go through it once more, then check again.') : 'Work it out, type it, press Enter. The video waits for you.'}</div>${done ? cont : ''}`;
    const inp = $('pnum'), check = () => {
      const v = parseFloat(inp.value.replace(',', '.').replace(/[−–]/g, '-')); if (!isFinite(v)) return;
      if (good(v) || wrong.length >= 1) { answered.set(i, v); logAnswer(i, good(v) ? (wrong.length ? 1 : 2) : 0, String(v)); } else tried.set(i, [v]);
      renderPredict(i); };
    if (!done) { $('pchk').onclick = check; inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); }); }
  } else if (kind === 'explain') {
    el.innerHTML = head + (done
      ? `<div class="fb">Compare with what you said. A good answer has:</div><ul class="pts">${(p.points || []).map(x => `<li>${val(x)}</li>`).join('')}</ul>${p.explain ? `<div class="fb">${val(p.explain)}</div>` : ''}
         <div class="fb">How close were you?</div><div class="rate"><button class="btn" data-r="2">I had it</button><button class="btn" data-r="1">Partly</button><button class="btn" data-r="0">I missed it</button></div>${cont}`
      : `<textarea id="ptxt" rows="3" aria-label="Your explanation" placeholder="Say it out loud, or type it here. Your text is not saved."></textarea>
         <div class="fb">Answer before you look. The video waits for you.</div><div style="margin-top:10px"><button class="btn primary" id="pshow">I've answered. Compare ▸</button></div>`);
    if (!done) $('pshow').onclick = () => { answered.set(i, 'said'); renderPredict(i); };
    else el.querySelectorAll('.rate .btn').forEach(btn => { btn.classList.toggle('primary', rated.get(i) === +btn.dataset.r);
      btn.onclick = () => { rated.set(i, +btn.dataset.r); logAnswer(i, +btn.dataset.r, 'self-rated'); renderPredict(i); }; });
  } else {
    const whys = p.whys ? p.whys.map(val) : null;
    el.innerHTML = `${head}<div class="opts">${optionOrder(i).map(j => { const o = p.options[j];
        const cls = done ? (j === p.correct ? 'right' : (j === ans || wrong.includes(j) ? 'wrong' : '')) : (wrong.includes(j) ? 'wrong' : '');
        const why = whys && (done || wrong.includes(j)) ? `<span class="why">${whys[j]}</span>` : '';
        return `<button class="opt ${cls}" data-j="${j}" ${done || wrong.includes(j) ? 'disabled' : ''}>${val(o)}${why}</button>`; }).join('')}</div>
      <div class="fb">${done ? (ans === p.correct ? '✓ ' : 'The answer: ') + val(p.explain)
        : wrong.length ? 'Not quite. Read why, then pick again.' : 'Pick one. The video waits for you.'}</div>${done ? cont : ''}`;
    el.querySelectorAll('.opt:not([disabled])').forEach(btn => btn.onclick = () => {
      const j = +btn.dataset.j;
      if (j !== p.correct && p.retry && wrong.length === 0 && p.options.length > 2) { tried.set(i, [j]); renderPredict(i); return; }
      answered.set(i, j); logAnswer(i, j === p.correct ? (wrong.length ? 1 : 2) : 0, plain(p.options[j])); renderPredict(i); });
  }
  const pc = $('pcont'); if (pc) pc.onclick = () => { gotoBeat(i + 1); setPlaying(true); };
}

// results: every answer is kept in this browser (localStorage), so weak spots survive a reload. "Save results file" downloads
// <slug>.mlx-results.json, which scripts/review.mjs imports. Score: 2 = right first time, 1 = after a retry / partly, 0 = missed.
const rated = new Map();
const SLUG = decodeURIComponent(location.pathname.split('/').pop() || 'explainer').replace(/(\.offline)?\.html?$/, '');
const objectives = () => (typeof TEACH !== 'undefined' && TEACH && TEACH.objectives) || [];
function readLog() { try { const L = JSON.parse(store.get('log.' + SLUG)); if (L && Array.isArray(L.log)) return L; } catch {} return { v: 1, slug: SLUG, title: document.title, log: [] }; }
let sessionLog = readLog();      // also works when storage is blocked: then it lasts until the page closes
const sitting = new Date().toISOString();
function logAnswer(i, score, picked) {
  const b = BEATS[i], entry = { at: new Date().toISOString(), sitting, beat: i, kind: b.predict.kind || 'predict', q: plain(b.predict.q), picked, score, tests: [].concat(b.tests || []) };
  sessionLog.log = sessionLog.log.filter(e => !(e.sitting === sitting && e.beat === i)).concat(entry).slice(-300);
  store.set('log.' + SLUG, JSON.stringify(sessionLog)); renderResults();
}
function renderResults() {
  const el = $('results'); if (!el) return;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const latest = new Map(); for (const e of sessionLog.log) latest.set(e.q, e);
  const rows = [...latest.values()].sort((a, b) => a.beat - b.beat), O = objectives(), nq = BEATS.filter(b => b.predict).length;
  const weak = O.filter((_, k) => rows.some(e => e.tests.includes(k + 1) && e.score < 2));
  const mark = ['✗ missed', '~ on the second try, or partly', '✓ right'];
  el.innerHTML = `<h4>Your answers</h4>${rows.length
    ? `<div>${rows.filter(e => e.score === 2).length} of ${nq} right first time.</div><ul>${rows.map(e => `<li class="s${e.score}"><span>${mark[e.score]}</span> ${esc(e.q)}</li>`).join('')}</ul>`
      + (weak.length ? `<div class="fb">Worth another look: ${weak.map(esc).join('; ')}.</div>` : '')
    : '<div class="fb">Nothing yet. Answer a checkpoint and it shows up here.</div>'}
    <div class="fb">Kept in this browser only. Save the file to let your next explainer and your review sessions use it.</div>
    <div class="rate"><button class="btn primary" id="ressave" ${rows.length ? '' : 'disabled'}>Save results file</button><button class="btn" id="resclear" ${rows.length ? '' : 'disabled'}>Clear</button><button class="btn" id="resclose">Close</button></div>`;
  $('resclose').onclick = () => toggleResults(false);
  $('resclear').onclick = () => { sessionLog = { ...sessionLog, log: [] }; store.set('log.' + SLUG, JSON.stringify(sessionLog)); renderResults(); };
  $('ressave').onclick = () => { const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(resultsFile(), null, 1)], { type: 'application/json' })); a.download = SLUG + '.mlx-results.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
}
function resultsFile() { return { ...sessionLog, title: document.title, objectives: objectives(), checkpoints: BEATS.filter(b => b.predict).length }; }
function toggleResults(show) {
  const el = $('results'); if (!el) return; const open = show ?? el.classList.contains('hidden');
  if (open) { setPlaying(false); renderResults(); } setOp(el, open ? 1 : 0); $('resbtn').classList.toggle('on', open);
}
if ($('results')) { setOp($('results'), 0); $('resbtn').onclick = () => toggleResults(); $('resend').onclick = () => toggleResults(true); }

// captions, chapter label and code follow the beat
const capEl = $('captext'), chapEl = $('chapname');
function onBeatChange(i) {
  const b = BEATS[i];
  const put = () => { capEl.innerHTML = typeof b.cap === 'function' ? b.cap() : b.cap; capEl.classList.remove('fade'); };
  if (lastBeat === -1 || REDUCED) put(); else { capEl.classList.add('fade'); setTimeout(put, 220); }
  chapEl.textContent = i === 0 ? '' : `${b.ch + 1} · ${CHAPTERS[b.ch]}`;
  // code walkthrough: CODE[key] = [title, source, { kind: 'library' | 'educational' | 'pseudo', note }?]
  // a beat can highlight lines (lines: 4 or [4, 6], 1-based), show variables (vars: () => ({ name: value })) and open/close the panel (codeOpen)
  const code = CODE[b.code || codeFor(i)];
  if (code) {
    const meta = code[2] || {}, KIND = { library: 'real library', educational: 'educational implementation', pseudo: 'pseudocode' };
    $('codenote').innerHTML = (meta.kind ? `<span class="kind">${KIND[meta.kind] || meta.kind}</span>` : '') + code[0] + (meta.note ? `<br><span style="font-size:12px">${meta.note}</span>` : '');
    const hot = b.lines == null ? [] : Array.isArray(b.lines) ? b.lines : [b.lines], lo = hot[0], hi = hot.length > 1 ? hot[1] : hot[0];
    $('codepre').innerHTML = hl(code[1]).split('\n').map((l, n) => `<span class="ln${lo && n + 1 >= lo && n + 1 <= hi ? ' hot' : ''}">${l || ' '}</span>`).join('');
    const v = b.vars ? b.vars() : null;
    $('codevars').innerHTML = v ? Object.entries(v).map(([k, x]) => `<div><b>${k}</b> = ${String(x).replace(/</g, '&lt;')}</div>`).join('') : '';
  }
  if (b.codeOpen !== undefined && !codeByViewer && innerWidth >= 900) setCode(!!b.codeOpen);
  if (b.predict) renderPredict(i);
  if (b.tweak) { userAnimStart = performance.now(); if (typeof rerunUser === 'function') rerunUser(); }
  segEls.forEach((s, c) => s.classList.toggle('cur', c === b.ch));
  const tr = $('track'); tr.setAttribute('aria-valuemin', 0); tr.setAttribute('aria-valuemax', BEATS.length - 1); tr.setAttribute('aria-valuenow', i); tr.setAttribute('aria-valuetext', `${CHAPTERS[b.ch]}, step ${i + 1} of ${BEATS.length}`);
}
function codeFor(i) { for (let j = i; j >= 0; j--) if (BEATS[j].code) return BEATS[j].code; return Object.keys(CODE)[0]; }
function hl(src) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return src.split('\n').map(line => {
    const ci = line.indexOf('#'); let code = ci >= 0 ? line.slice(0, ci) : line, cm = ci >= 0 ? line.slice(ci) : '';
    code = esc(code).replace(/\b(import|from|as|def|return|for|in|if|else|print|range|lambda|class|while|not|and|or)\b/g, '<span class="kw">$1</span>')
                    .replace(/(?<![\w.])(-?\d+\.?\d*(?:e-?\d+)?)/g, '<span class="nu">$1</span>');
    return code + (cm ? `<span class="cm">${esc(cm)}</span>` : '');
  }).join('\n');
}

// concept map (role: 'connect'): drawn from TEACH.connects = { needs: [...], next: [...] }, items 'name' or { name, why }.
// The topic shows it with state mapOp 0→1 (add mapOp: 0 to DEFAULTS). Centre label: TEACH.name, else the page title.
const TEACH_ = typeof TEACH !== 'undefined' ? TEACH : null;
if (TEACH_ && TEACH_.connects && $('cmap')) {
  const item = x => typeof x === 'string' ? `<div class="cn">${x}</div>` : `<div class="cn">${x.name}${x.why ? `<small>${x.why}</small>` : ''}</div>`;
  const K = TEACH_.connects;
  $('cmap').innerHTML = `<h4>How it connects</h4><div class="cgrid"><div class="ccol"><span class="cl">builds on</span>${(K.needs || []).map(item).join('')}</div>
    <div class="carrow">→</div><div class="ccol"><div class="cn ccenter">${TEACH_.name || document.title}</div></div><div class="carrow">→</div>
    <div class="ccol"><span class="cl">leads to</span>${(K.next || []).map(item).join('')}</div></div>`;
}

// series: <link rel="next" href="02-....html" title="..."> in <head> shows a "Next episode" button on the last beat
const nextLink = document.querySelector('link[rel=next]');
if (nextLink) { $('nextep').href = nextLink.getAttribute('href'); $('nextep').textContent = `Next: ${nextLink.title || 'next episode'} ▸`; }

// everything the engine draws itself: predict/tweak cards, chapter progress, clock, next-episode button
const fmtClock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function applyChrome(S) {
  const beat = BEATS[S.beat];
  setOp($('predict'), beat.predict && S.local >= beat.T - 0.2 ? 1 : 0);
  if ($('cmap')) setOp($('cmap'), TEACH_ && TEACH_.connects ? clamp(S.mapOp ?? 0, 0, 1) : 0);
  if ($('tweak')) setOp($('tweak'), beat.tweak && S.local >= beat.T * 0.6 ? 1 : 0);
  segEls.forEach((s, c) => { s.firstChild.style.width = (clamp((t - chStart[c]) / chDur[c], 0, 1) * 100) + '%'; });
  $('time').textContent = `${fmtClock(t)} / ${fmtClock(TOTAL)}`;
  if ($('resend')) $('resend').classList.toggle('show', S.beat === BEATS.length - 1 && S.local > beat.T && sessionLog.log.length > 0);
  if (nextLink) $('nextep').classList.toggle('show', S.beat === BEATS.length - 1 && S.local > beat.T);
}
