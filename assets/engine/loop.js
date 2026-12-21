/* ml-explainer engine: FRAME LOOP + test hook. Must be the last block of the main script.
   Needs from the topic: apply(S). Optional: scriptedCam(S) → camera to use instead of S.cam (e.g. a portrait layout),
   TEST = { ... } extra data exposed on window.__gd for probe checks,
   TEACH = { ... } the teaching map (instructional-design.md § 1), read by scripts/teach.mjs; the player itself ignores it. applyFormula(S) comes from the optional formula region.
   Edit here, then run scripts/sync-engine.mjs. */
addEventListener('resize', stageResize); stageResize();
let prevNow = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - prevNow) / 1000); prevNow = now;
  if (playing) {
    const i = beatAt(t), b = BEATS[i], pauseAt = starts[i] + b.T;
    // while a narration clip is playing it is the clock: slow frames then drop pictures instead of stalling the voice
    const vc = typeof voiceClock === 'function' ? voiceClock(i) : null;
    const nt = vc !== null && vc > t && vc - t < 5 ? vc : t + dt * speed;
    // the video waits at pause-and-predict and tweak beats
    if (((b.predict && !answered.has(i)) || b.tweak) && t < pauseAt && nt >= pauseAt) { t = pauseAt; setPlaying(false); holdVoice = true; }
    else t = nt;
    if (t >= TOTAL - 0.01) { t = TOTAL - 0.01; setPlaying(false); }
  }
  const S = stateAt(t); S_now = S;
  if (S.beat !== lastBeat) { onBeatChange(S.beat); lastBeat = S.beat; }
  apply(S);
  applyCam(typeof scriptedCam === 'function' ? scriptedCam(S) : { ...S.cam });
  updateLabels(S);
  if (typeof applyFormula === 'function') applyFormula(S);   // the Math Formula lab, when the file has it
  applyChrome(S);
  voiceTick(S);
  stageRender();
  requestAnimationFrame(frame);
}
window.__gd = { stateAt, BEATS, CHAPTERS, DEFAULTS, CODE, starts, TOTAL, answered, seek: v => seek(v), gotoBeat,
  get t() { return t; }, setPlaying, VOICE, get voice() { return { on: voiceOn, paused: audio.paused, time: audio.currentTime, beat: audioBeat, hold: holdVoice }; }, setVoice,
  FORMULA: typeof FORMULA !== 'undefined' ? FORMULA : null, TEACH: typeof TEACH !== 'undefined' ? TEACH : null, ...(typeof TEST !== 'undefined' ? TEST : {}) };
requestAnimationFrame(frame);
if (!REDUCED) setPlaying(true);   // with reduced motion the viewer starts it
