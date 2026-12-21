/* ml-explainer engine: MATH FORMULA, the dedicated lab a central equation is taken apart in (references/math-formula-lab.md).
   Optional. Inert unless the topic declares FORMULA (before this block) and its DEFAULTS hold fl, flFocus, flStep, flPad.
   FORMULA = { sub, tex, terms: { id: { color, what, why? } }, steps: [ { tex, op, why } ], pad?(S, svg, f) }
     tex/steps[].tex may use  \term{id}{…}  (a symbol linked to terms[id]),  \ev{…}  (the part being evaluated, yellow)
     and  \res{…}  (the result just produced, orange). Every step needs `why`: the rule that makes the step valid.
   Optional: sets: { name: steps } for variations (phase F: change the input, solve again); state flSet picks one ('' = steps).
             terms[id].unit (units, dimensions or shape) and .effect (what changing it does), shown in the term's note.
             mistakes: [ { tex, why, fix? } ] common wrong readings or calculations; state flMistake = k (1-based) shows the k-th:
             the wrong line struck through, why it is wrong, and the corrected line.
   State:  flEq 0→1 the formula itself (default 1; 0 lets phase A open on intuition, before any notation) ·
           fl 0→1 enter, 1→0 exit (a wipe; the stage is hidden while fl = 1) · flFocus 'q' or 'q,k' (others dim) ·
           flStep 0…steps.length (rows of the worked example; fractional = the row arriving) · flPad 0→1 the intuition pad.
   Edit here, then run scripts/sync-engine.mjs. */
const FL = typeof FORMULA !== 'undefined' && document.getElementById('mlab') ? FORMULA : null;
const flTex = s => s.replace(/\\term\{(\w+)\}\{/g, '\\htmlClass{ft ft-$1}{').replace(/\\ev\{/g, '\\htmlClass{fev}{').replace(/\\res\{/g, '\\htmlClass{fres}{');
const flRender = s => window.katex ? katex.renderToString(flTex(s), { throwOnError: false, trust: true, strict: 'ignore', displayMode: true }) : s;
let flFocusNow = null, flRowsNow = -1, flSetNow = null, flMistakeNow = -1;
if (FL) {
  $('mlabsub').textContent = FL.sub || '';
  $('mlabeq').innerHTML = flRender(FL.tex);
  for (const id in FL.terms) document.querySelectorAll(`#mlab .ft-${id}`).forEach(e => e.style.setProperty('--tc', FL.terms[id].color || 'var(--grad)'));
  renderFlSteps('');
}
function renderFlSteps(name) {
  flSetNow = name; flRowsNow = -1;
  const steps = (name && FL.sets && FL.sets[name]) || FL.steps || [];
  $('mlabsteps').innerHTML = steps.map((s, k) =>
    `<li data-k="${k}"><span class="n">${k + 1}</span><div class="ex">${flRender(typeof s.tex === 'function' ? s.tex() : s.tex)}</div><div class="op">${s.op || ''}</div><div class="why">${s.why || ''}</div></li>`).join('');
  // the steps' own \term{} symbols keep their colours too
  for (const id in FL.terms) document.querySelectorAll(`#mlabsteps .ft-${id}`).forEach(e => e.style.setProperty('--tc', FL.terms[id].color || 'var(--grad)'));
}
function applyFormula(S) {
  if (!FL) return;
  const el = $('mlab'), f = clamp(S.fl ?? 0, 0, 1), e = ease(f);
  setOp(el, f > 0.001 ? 1 : 0);
  // entering is a door: the lab wipes open from the centre line, then its contents settle
  el.style.clipPath = `inset(${(1 - e) * 50}% 0 ${(1 - e) * 50}% 0)`;
  el.style.setProperty('--in', clamp((f - 0.5) * 2, 0, 1));
  if ((S.flSet || '') !== flSetNow) renderFlSteps(S.flSet || '');
  $('mlabeq').style.visibility = (S.flEq ?? 1) > 0.01 ? '' : 'hidden'; $('mlabeq').style.opacity = clamp(S.flEq ?? 1, 0, 1) * clamp((f - 0.5) * 2, 0, 1);
  const focus = S.flFocus || '';
  if (focus !== flFocusNow) {
    flFocusNow = focus; const on = new Set(focus.split(',').map(s => s.trim()).filter(Boolean));
    el.classList.toggle('focusing', on.size > 0);
    el.querySelectorAll('#mlabeq .ft').forEach(t => t.classList.toggle('on', [...on].some(id => t.classList.contains('ft-' + id))));
    const notes = [...on].map(id => FL.terms[id]).filter(Boolean);
    $('mlabnote').innerHTML = notes.map(n => `<div style="--tc:${n.color || 'var(--grad)'}"><b>${n.name ? flRender(n.name).replace('katex-display', 'katex-inline') : ''}</b>${n.what || ''}${n.unit ? ` <u>${n.unit}</u>` : ''}${n.why ? `<i>${n.why}</i>` : ''}${n.effect ? `<i><em>Change it:</em> ${n.effect}</i>` : ''}</div>`).join('');
    setOp($('mlabnote'), notes.length ? 1 : 0);
  }
  // a common mistake: the wrong line, struck through, with the reason and the fix (it takes the notes' place under the formula)
  const wr = $('mlabwrong'), mk = Math.round(S.flMistake ?? 0), M = wr && FL.mistakes && FL.mistakes[mk - 1];
  if (wr) {
    if (mk !== flMistakeNow) { flMistakeNow = mk;
      wr.innerHTML = M ? `<h4>Common mistake</h4><div class="bad">${flRender(val(M.tex))}</div><p>${val(M.why)}</p>${M.fix ? `<div class="good">${flRender(val(M.fix))}</div>` : ''}` : ''; }
    setOp(wr, M ? clamp((f - 0.5) * 2, 0, 1) : 0); if (M) setOp($('mlabnote'), 0);
  }
  // worked example: earlier rows stay up (dimmed) so every intermediate value is still visible; the newest row is lit
  const st = clamp(S.flStep ?? 0, 0, $('mlabsteps').children.length), rows = $('mlabsteps').children, cur = Math.ceil(st - 0.001) - 1;
  for (let k = 0; k < rows.length; k++) {
    const o = clamp(st - k, 0, 1), r = rows[k];
    r.style.opacity = o < 0.01 ? 0 : (k === cur ? o : 0.5);
    r.style.transform = `translateY(${(1 - ease(o)) * 14}px)`;
    if (rows.length !== flRowsNow || r.classList.contains('cur') !== (k === cur)) r.classList.toggle('cur', k === cur);
  }
  flRowsNow = rows.length;
  $('mlabboard').classList.toggle('empty', st < 0.01);
  const pad = $('mlabpad'), po = clamp(S.flPad ?? 0, 0, 1);
  pad.style.opacity = po;
  if (po > 0.001 && typeof FL.pad === 'function') FL.pad(S, pad, f);
}
