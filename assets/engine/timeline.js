/* ml-explainer engine: TIMELINE MATHS. The scene is a pure function of time.
   Needs from the topic (declared earlier): BEATS, DEFAULTS. Optional: LINEAR (Set of keys that advance linearly).
   Edit here, then run scripts/sync-engine.mjs. */
const plain = c => String(typeof c === 'function' ? c() : c).replace(/<[^>]+>/g, '');
// narration: per-beat audio baked in by scripts/voice.mjs (a JSON script element with id mlx-voice). Optional.
const VOICE = (() => { try { const v = document.getElementById('mlx-voice'); return v ? JSON.parse(v.textContent) : null; } catch { return null; } })();
const starts = []; let TOTAL = 0;
// dur defaults to reading time: max(T + 2.5, characters / 16 + 1.5). With narration, a beat also lasts its clip + 0.9 s.
BEATS.forEach((b, i) => {
  b.T = b.T ?? 1.5; b.dur = b.dur ?? Math.round(Math.max(b.T + 2.5, plain(b.cap).length / 16 + 1.5));
  const vd = VOICE && VOICE.clips[i] && VOICE.clips[i].dur; if (vd) b.dur = Math.max(b.dur, Math.ceil((vd + 0.9) * 2) / 2);
  starts.push(TOTAL); TOTAL += b.dur;
});
const ends = []; {
  let prev = { ...DEFAULTS };
  BEATS.forEach((b, i) => { const e = { ...prev, ...b.set }; ends.push(e); prev = e; });
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const LINEAR_KEYS = typeof LINEAR !== 'undefined' ? LINEAR : new Set();
function beatAt(t) { let i = 0; while (i < BEATS.length - 1 && t >= starts[i + 1]) i++; return i; }

// cameras are objects of numbers; 'z' (2D zoom) and 'dist' (3D distance) interpolate in log space so zooms feel even
function lerpCam(a, b, q) {
  const c = {};
  for (const k in b) c[k] = (k === 'z' || k === 'dist') && a[k] > 0 && b[k] > 0 ? Math.exp(lerp(Math.log(a[k]), Math.log(b[k]), q)) : lerp(a[k] ?? b[k], b[k], q);
  return c;
}
function stateAt(t) {
  const i = beatAt(t), beat = BEATS[i], local = t - starts[i];
  const from = i === 0 ? DEFAULTS : ends[i - 1], to = ends[i];
  const ql = clamp(local / beat.T, 0, 1), q = ease(ql);
  const S = { beat: i, local };
  for (const k in to) {
    const a = from[k], b = to[k];
    if (k === 'cam') S.cam = lerpCam(a, b, q);
    else if (typeof b === 'string' || typeof b === 'boolean') S[k] = b;
    else if (k === 'pathN') S.pathN = lerp(from.pathKey === to.pathKey ? a : 0, b, ql);   // steps advance at a steady rate; a new path starts at 0
    else if (LINEAR_KEYS.has(k)) S[k] = lerp(a, b, ql);
    else S[k] = lerp(a, b, q);
  }
  return S;
}
