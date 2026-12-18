/* ml-explainer engine: 2D STAGE (SVG). viewBox camera with scroll/pinch zoom and drag pan, hand-off back to the
   script on reset, hover tooltips on any SVG element, label projection, portrait detection.
   Needs: <svg id="stage"> containing <g id="world">. Cameras are { cx, cy, z } (centre + zoom; z = 1 shows the whole stage).
   Optional topic config, declared before this block: STAGE = { w, h, portraitW, portraitTop, zoom: [min, max] }.
   Optional topic hook (function declaration): onStageClick(target, event) for clicks that were not drags.
   Edit here, then run scripts/sync-engine.mjs. */
const STAGE_CFG = { w: 1600, h: 900, portraitW: 910, portraitTop: 410, zoom: [0.45, 5], ...(typeof STAGE !== 'undefined' ? STAGE : {}) };
const stage = $('stage'), world = $('world');
const SPACES = { w: world };            // label/pick coordinate spaces; the topic can add more (e.g. SPACES.p = panelGroup)
let portrait = false;
let userCam = null, camBlend = null, curCam = { cx: STAGE_CFG.w / 2, cy: STAGE_CFG.h / 2, z: 1 };

/* hover: tipOn(el, () => html) makes any SVG element show exact values */
const tips = new WeakMap();
const tipOn = (el, fn) => { tips.set(el, fn); el.style.cursor = 'help'; return el; };

/* an arrow = line + head, set in stage coordinates */
function mkArrow(parent, color, width = 3.2, head = 14) {
  const g = svgEl('g', {}, parent);
  const line = svgEl('line', { stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, g);
  const hd = svgEl('polygon', { fill: color }, g);
  return { g, line, hd,
    set(x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
      if (L < 0.5) { g.style.display = 'none'; return; } g.style.display = '';
      const ux = dx / L, uy = dy / L, h = Math.min(head, L * 0.45), bx = x2 - ux * h, by = y2 - uy * h;
      attr(line, { x1, y1, x2: bx + ux * 1, y2: by + uy * 1 });
      attr(hd, { points: `${x2},${y2} ${bx - uy * h * 0.5},${by + ux * h * 0.5} ${bx + uy * h * 0.5},${by - ux * h * 0.5}` });
    },
    color(c) { line.setAttribute('stroke', c); hd.setAttribute('fill', c); },
    op(v) { setOp(g, v); } };
}

/* camera */
function viewBoxFor(c) {
  if (portrait) { const w = STAGE_CFG.portraitW / c.z, h = w * innerHeight / innerWidth; return [c.cx - w / 2, c.cy - STAGE_CFG.portraitTop / c.z, w, h]; }
  const w = STAGE_CFG.w / c.z, h = STAGE_CFG.h / c.z; return [c.cx - w / 2, c.cy - h / 2, w, h];
}
function grabCam() { if (!userCam) { userCam = { ...curCam }; camBlend = null; $('viewbtn').classList.add('on'); const h = $('hint'); if (h) h.style.opacity = 0; } }
function resetView() { if (!userCam) return; camBlend = REDUCED ? null : { from: { ...userCam }, t0: performance.now() }; userCam = null; $('viewbtn').classList.remove('on'); }
function stageXY(e) { const p = stage.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(world.getScreenCTM().inverse()); }
function applyCam(scripted) {
  let c = userCam || scripted || curCam;
  if (!userCam && camBlend) {
    const k = ease(clamp((performance.now() - camBlend.t0) / 900, 0, 1)), f = camBlend.from;
    c = { cx: lerp(f.cx, c.cx, k), cy: lerp(f.cy, c.cy, k), z: Math.exp(lerp(Math.log(f.z), Math.log(c.z), k)) };
    if (k >= 1) camBlend = null;
  }
  curCam = { ...c };
  stage.setAttribute('viewBox', viewBoxFor(c).map(v => v.toFixed(2)).join(' '));
}
stage.addEventListener('wheel', e => {
  e.preventDefault(); grabCam();
  const before = stageXY(e);
  userCam.z = clamp(userCam.z * Math.exp(-e.deltaY * 0.0015), STAGE_CFG.zoom[0], STAGE_CFG.zoom[1]);
  applyCam(); const after = stageXY(e);
  userCam.cx += before.x - after.x; userCam.cy += before.y - after.y;
}, { passive: false });
let drag = null;
const pointers = new Map();
stage.addEventListener('pointerdown', e => { pointers.set(e.pointerId, e); drag = { x: e.clientX, y: e.clientY, moved: false, d0: null }; stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => {
  if (drag && e.buttons) {
    const prev = pointers.get(e.pointerId); pointers.set(e.pointerId, e);
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true;
    if (!drag.moved || !prev) return;
    grabCam(); hideTip(); stage.classList.add('drag');
    if (pointers.size === 2) {   // pinch
      const [a, b] = [...pointers.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (drag.d0) userCam.z = clamp(userCam.z * d / drag.d0, STAGE_CFG.zoom[0], STAGE_CFG.zoom[1]); drag.d0 = d; return;
    }
    const m = world.getScreenCTM(); userCam.cx -= (e.clientX - prev.clientX) / m.a; userCam.cy -= (e.clientY - prev.clientY) / m.d;
    return;
  }
  const fn = tips.get(e.target) || tips.get(e.target.parentNode);
  if (fn && +getComputedStyle(e.target).opacity > 0 && !e.target.closest('.hidden')) showTip(fn(), e.clientX, e.clientY); else hideTip();
});
stage.addEventListener('pointerup', e => {
  pointers.delete(e.pointerId); stage.classList.remove('drag');
  if (drag && !drag.moved && typeof onStageClick === 'function') onStageClick(e.target, e);
  drag = null;
});
stage.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); drag = null; stage.classList.remove('drag'); });
stage.addEventListener('pointerleave', hideTip);

/* labels: posFn returns [x, y, space] in stage coordinates of SPACES[space] (default 'w' = world) */
const ptS = stage.createSVGPoint();
function labelScreen(p) {
  ptS.x = p[0]; ptS.y = p[1]; const m = (SPACES[p[2] || 'w'] || world).getScreenCTM();
  return m ? ptS.matrixTransform(m) : null;
}

function stageResize() { portrait = innerWidth / innerHeight < 1.05; }
function stageRender() {}
