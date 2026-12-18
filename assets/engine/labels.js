/* ml-explainer engine: LABELS anchored to stage points, and the morph into the equation.
   Needs from the stage block: labelScreen(pos) → { x, y } in screen px, or null when off-screen/behind the camera.
   addLabel(html, cls, posFn(S), opFn(S), { target: 'eq-id' }) — a label with a target flies into that DOM element as S.morph goes 0 → 1.
   Edit here, then run scripts/sync-engine.mjs. */
const labelsEl = $('labels');
const labels = [];
function addLabel(html, cls, pos, op, extra = {}) {
  const el = document.createElement('div'); el.className = 'lab ' + (cls || ''); el.innerHTML = html; labelsEl.appendChild(el);
  const L = { el, pos, op, ...extra }; labels.push(L); return L;
}
// a label that takes part in the morph: KaTeX symbol in its colour, optional value underneath (fades during flight)
const morphLab = (src, color, val, pos, target, op) =>
  addLabel(`<span style="color:${color}">${tex(src)}</span>${val ? `<small style="color:${color}">${val}</small>` : ''}`, 'big', pos, op, { target });
let morphTerms = [];   // set by the topic: the equation elements (\htmlId) that appear when the morph lands
function updateLabels(S) {
  const m = ease(clamp(S.morph ?? 0, 0, 1));
  for (const L of labels) {
    let op = clamp(L.op(S), 0, 1);
    if (L.target && m >= 0.995) op = 0;                       // the equation term has taken over
    if (op < 0.01) { L.el.style.opacity = 0; continue; }
    const p = labelScreen(L.pos(S));
    if (!p) { L.el.style.opacity = 0; continue; }
    let sx = p.x, sy = p.y;
    if (L.target && m > 0) {
      const el = document.getElementById(L.target);
      if (el) { const r = el.getBoundingClientRect(); sx = lerp(sx, r.left + r.width / 2, m); sy = lerp(sy, r.top + r.height / 2, m); }
      const sm = L.el.querySelector('small'); if (sm) sm.style.opacity = 1 - m;
    }
    L.el.style.opacity = op;
    L.el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%,-50%)`;
  }
  morphTerms.forEach(e => e.style.opacity = m >= 0.995 ? 1 : 0);
}
