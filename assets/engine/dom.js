/* ml-explainer engine: DOM + SVG helpers, tooltip, KaTeX, hero transform.
   Edit here, then run scripts/sync-engine.mjs. */
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
const attr = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); return e; };
function setOp(el, v) { el.style.opacity = v; el.classList.toggle('hidden', v < 0.01); }
const tex = (src, opt = {}) => window.katex ? katex.renderToString(src, { throwOnError: false, ...opt }) : src;
const REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

const tooltip = $('tooltip');
function showTip(html, x, y) {
  tooltip.innerHTML = html; tooltip.style.opacity = 1;
  tooltip.style.left = Math.max(8, Math.min(x + 14, innerWidth - tooltip.offsetWidth - 8)) + 'px';
  tooltip.style.top = Math.min(y + 14, innerHeight - tooltip.offsetHeight - 8) + 'px';
}
function hideTip() { tooltip.style.opacity = 0; }

/* a panel can fly to the centre of the screen and back (h: 0 → 1) */
function heroTransform(el, h) {
  if (h < 0.001) { el.style.transform = ''; return; }
  const W = innerWidth, Hh = innerHeight, w = el.offsetWidth, hh = el.offsetHeight, r = el.getBoundingClientRect();
  const cur = new DOMMatrixReadOnly(getComputedStyle(el).transform === 'none' ? undefined : getComputedStyle(el).transform);
  const left = r.left - cur.e, top = r.top - cur.f;   // untransformed position
  const s = Math.min(2.3, (W * 0.72) / w, (Hh * 0.52) / hh);
  const dx = W / 2 - s * w / 2 - left, dy = Hh * 0.40 - s * hh / 2 - top;
  const e = ease(h); el.style.transform = `translate(${dx * e}px, ${dy * e}px) scale(${1 + (s - 1) * e})`;
}
