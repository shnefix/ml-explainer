# Engine reference: the player in `assets/player-template.html` and `assets/player-template-2d.html`

Both templates are complete, verified explainers: gradient descent on a 3D stage, attention on a 2D SVG stage. Copy the one that fits and replace the parts marked **[TOPIC]**. The engine sits between `@engine:NAME` markers and comes from `assets/engine/`. Never edit it inside an explainer: fix it in `assets/engine/*`, then run `scripts/sync-engine.mjs` on the templates (and on old explainers you want to upgrade). See § 14.

## Contents
1. The core idea: the scene is a pure function of time
2. Beats: the format
3. State fields: DEFAULTS
4. Cameras
5. Labels and the morph into the equation
6. Pause-and-predict beats
7. Tweak ("Your turn") beats
8. Hover and click picking
9. Overlays: side panels, hero transform, cards
10. Code panel
11. 2D stage (topics without depth)
12. Test hook (`window.__gd`)
13. Adapting checklist
14. Engine regions, sync, and the hooks a topic provides
15. Narration and the transcript toggle
16. The Math Formula lab (optional region)

---

## 1. The core idea

`stateAt(t)` returns the full scene state for any time `t`. Each beat declares only the **end** values it changes (`set`). The engine builds `ends[i]` cumulatively, and inside beat `i` it interpolates from `ends[i-1]` to `ends[i]` over `beat.T` seconds:

- numbers use ease-in-out cubic,
- `cam` interpolates every field it has (3D: az, el, dist, tx, ty, tz; 2D: cx, cy, z). `dist` and `z` interpolate in log space so zooms feel even,
- `pathN` interpolates **linearly**, so steps advance at a steady rate. If `pathKey` changes in this beat, `pathN` starts from 0,
- keys in an optional `LINEAR` set (e.g. `new Set(['chainN'])`) also interpolate linearly,
- strings and booleans switch immediately.

`apply(S)` maps state to pixels every frame. Because nothing depends on history, scrubbing, jumping to a chapter and going back all land exactly. **Never** mutate scene state from event handlers. Write beats and let `apply` read state. The two exceptions are the user-driven tweak path (§7) and the camera after the user grabs it (§4).

## 2. Beats

```js
{ ch: 2,                 // chapter index into CHAPTERS
  dur: 11,               // seconds the beat lasts (reading time + animation)
  T: 2.5,                // transition length; default 1.5. Use T ≈ dur−3 for slow progressions (pathN 1→12)
  set: { sliceWOp: 1, surfOp: 0.18, cam: V.sliceW },   // END values only
  code: 'grad',          // key into CODE; inherited by later beats until changed
  cap: () => `... ${fmt(P0.gw)} ...`,                    // string or function (function = computed numbers)
  say: () => `...`,      // optional: what the narrator says instead of the caption (§15)
  predict: { q, options: [...], correct: 1, explain },   // optional, §6
  tweak: true,           // optional, §7
  tests: [1],            // on a predict or tweak beat: the TEACH.objectives it tests, counted from 1 (saved with the answer)
  role: 'derive',        // optional: 'bridge' | 'derive' | 'transfer' | 'limit' | 'check' | 'analogy' | 'apply' |
                         // 'misconception' | 'connect'. The engine ignores it; lint validates it, and teach.mjs,
                         // companion.mjs and autograde read it (instructional-design.md § 13)
}
```

**Timing:** leave `dur` out and the engine uses `max(T + 2.5, characters / 16 + 1.5)`, rounded. Set it only to hold a beat longer (a long animation, a recap). A caption of 200 characters needs about 14 s. Beat 0 is a title card (`titleOp: 1`, empty caption, `dur: 4.5`). Caption functions may be called at load (to compute `dur`), so everything they read must be declared in section 1, before `BEATS`.

## 3. State fields

Every field a beat can set must be in `DEFAULTS` (usually 0). Convention: `xxxOp` for opacity (0..1), plus topic fields like `rise`, `pathN`, `pathKey`, `morph`, `insetHero`, `lossHero`. Add your own freely. Each one is read once in `apply(S)`.

In `apply`, opacity drives visibility: `setMatOp(mat, op, base)` for Three.js materials and `setOp(el, op)` for HTML (it also hides the element below 0.01 so it doesn't catch clicks).

## 4. Cameras

`V` holds named poses in spherical form: `{ az, el, dist, tx, ty, tz }`. az = 0 puts the camera on +z looking toward −z; az = π/2 puts it on +x. el is the elevation in radians (keep it ≤ 1.42; looking exactly straight down breaks `lookAt`).

- The scripted camera is applied every frame until the viewer drags, scrolls or pinches (OrbitControls `start` → `userCam = true`). Then OrbitControls owns the camera, and the ⟲ button lights up.
- Reset (button or the R key) blends from the viewer's pose back to the script over 0.9 s.
- To aim perpendicular to something moving along direction (dx, dz), use az = atan2(dz, −dx) or that plus π. Pick the side where the high rim of a surface doesn't hide the action, and raise el (0.7–0.8) if it does.
- Keep `controls.minDistance` and `maxDistance` loose (2.5–60) so zooming in and out always works.

## 5. Labels and the morph

`addLabel(html, cls, posFn, opFn, extra)` creates an HTML label anchored to the stage: `posFn(S)` returns a `THREE.Vector3` (3D) or `[x, y, space]` in stage coordinates (2D; `space` is a key of `SPACES`, default `'w'`), and `opFn(S) → 0..1`. Below 0.3 opacity a label is clutter, so threshold fades (`clamp((op - 0.3) / 0.7, 0, 1)`). Classes: `''` (small, dim), `'tag'` (boxed), `'big'` (19px, for KaTeX symbols).

HTML labels are **always drawn on top of the 3D scene**, so they show through surfaces. Fade floor labels when an opaque surface is up (`floorLabOp = S => S.floorOp * (1 - 0.85 * S.surfOp)`).

**The morph (3b1b move).** A label with `extra.target = 'eq-dw'` flies from its 3D anchor to the centre of the DOM element with that id while `S.morph` goes 0 → 1. At morph ≥ 0.995 the label hides and the equation term appears. Equation terms get ids with KaTeX's `\htmlId{eq-dw}{...}`, rendered with `{ trust: true, strict: false }`. List the term ids in `morphTerms`, because the engine hides them until the morph lands. Use `morphLab(tex, colorVar, valueText, posFn, targetId, opFn)` for labels that morph (`valueText` may be `''`). After rendering the equation, assign `morphTerms = [...ids].map(id => document.getElementById(id))` (no `const`: the engine declares it). The value under the symbol fades out during flight.

Order of beats for a morph: (a) show the pieces with their labels (rewind to a clean moment if needed), (b) `set: { eqOp: 1, morph: 1 }` with T ≈ 3, (c) a beat that explains the colours with the formula still up.

## 6. Checkpoints (pause-and-predict)

Add `predict: { kind, q, …, explain }` to the beat that **asks**. The next beat shows the answer on the stage. When playback reaches `start + T`, the video pauses and the card appears; it waits until the learner answers. After the answer the card shows the reasoning and a "Show me ▸" button that jumps to the next beat and plays. When scrubbing, the card is visible but nothing blocks. Use 3–6 per explainer, spread out, in at least three kinds (`instructional-design.md` § 8). A checkpoint can't be the last beat.

| `kind` | Card label | Fields |
|---|---|---|
| `'predict'` (default), `'concept'`, `'apply'`, `'error'` | Predict / Check the idea / Apply it / Find the mistake | `options`, `correct`, `whys`, optional `retry` |
| `'numeric'` | Work it out | `answer` (number or function, from the simulation), `tol` (default 0.01), optional `unit`, `hint` (shown after a first wrong try; one retry), `show` (how to print the answer) |
| `'explain'` | In your own words | `points: [...]` (2–4 things a good answer contains). The learner says or types it, presses "Compare", sees the points, and rates it: I had it / Partly / I missed it. The rating is saved, the text never is |

```js
{ ch: 3, cap: `Your turn to run the rule once.`, predict: { kind: 'numeric',
    q: () => `w = ${fmt(w1)}, slope = ${fmt(g1)}, η = ${ETA}. What is the new w?`, answer: () => +fmt(w2), tol: 0.011,
    hint: 'New = old − η × slope. Mind the sign of the slope.', explain: () => `${fmt(w1)} − ${ETA} × (${fmt(g1)}) = ${fmt(w2)}.` } },
{ ch: 6, role: 'check', cap: `Before the recap, say it yourself.`, predict: { kind: 'explain',
    q: 'Explain to a friend why a learning rate that is too large makes the loss go up.',
    points: ['the step is η × slope, so a big η overshoots the bottom', 'it lands higher on the other side, where the slope is steeper', 'so the next step is even bigger: it grows instead of shrinking'] } },
```

For the multiple-choice kinds (`instructional-design.md` § 8):
- `whys: [...]`, one per option, **required**: why that option is right or wrong (a wrong one names the misconception it holds). The picked option shows its why; the reveal shows all of them. Lint checks the length; `teach.mjs` fails without them.
- `retry: true` (3+ options, needs `whys`): the first wrong pick shows its why and lets the learner pick again before the answer. Use it when a second attempt teaches something.
- **The engine shuffles the options** on every page load, so write them in any order; `correct` and `whys` use your order. "Both", "Neither", "All of…" stay last. `order: 'fixed'` keeps your order: use it only when the order means something (sizes, line numbers).
- Keep the options about equally long. Lint warns when the right one is the longest almost every time.
- `q`, `options`, `explain`, `hint`, `answer`, each `why` and each point may be functions (formatted from the simulation).

**Saved answers.** Each answer is kept in the browser (`localStorage`, `mlx.log.<slug>`): 2 right first time, 1 second try or partly, 0 missed. **P**, the ✓ button, or "Your answers" on the last beat opens the list; "Save results file" downloads `<slug>.mlx-results.json`, which `scripts/review.mjs import` reads. Nothing leaves the browser otherwise. Renaming a player's file starts a new record.

**Keys.** Space or play at an open question moves to the answers instead of skipping them; → skips on purpose. Space or Enter on a focused option chooses it.

## 7. Tweak beats

The tweak is the learner's experiment: they change one thing and watch the mechanism respond. With ← / → stepping one beat at a time and the chapter map, it is the "controls" of the explainer; add a control only when it lets the learner discover a relationship.

`tweak: true` pauses at `start + T` and shows `#tweak` (slider, result line, Replay, Continue). During a tweak beat, `pathN` is driven by a wall clock (`userAnimStart`) instead of the timeline, so the user's run animates even while paused. `rerunUser()` [TOPIC] recomputes `PATHS.user` from the controls and writes a **computed verdict** (for example "converges, but bounces"), classified from the actual path, never hard-coded. The caption names the thresholds the viewer should look for, and those must match the simulation (check them with probe).

Replace the slider with whatever knob your phenomenon has (k, temperature, depth, kernel size…). Keep exactly one main knob, plus an optional click-on-stage control.

## 8. Hover and click picking

`canvas pointermove` raycasts the visible things in priority order (path dots → surface → grid dots) and shows `#tooltip` with exact values in the colour tokens. Data points in the SVG inset have their own pointer handlers. Clicks only count when the pointer moved less than 5 px (otherwise it was an orbit drag), and only in tweak beats. Every visible quantity should be hoverable for its exact number.

## 9. Overlays

- `heroTransform(el, h)` works for any absolutely placed panel with `transform-origin: 0 0`.
- `#side` (top right, 3D template): the running-example inset (`#inset`, an SVG that redraws from the current state each frame) and an optional `#losschart`. Both can fly to the centre and back: `heroTransform(el, S.insetHero)`.
- Cards (top left): `#eq`, `#arith` (StatQuest arithmetic), `#curv` (the deeper "why"), `#naive` (cost table), and `#recap` (centred). Each one is driven by its `xxxOp` field. Render KaTeX once at load from computed values.
- `#title` card for beat 0.
- The caption sits at the bottom centre with the chapter label above it. It fades on each beat change.
- `#bar`: prev, play, next, the chapter map (segments sized by duration, with a tick per beat; click or drag to scrub), time, speed, code toggle and camera reset. Keys: space, ←, →, C, R.

## 10. Code panel

`CODE[key] = [title, pythonSource, { kind, note }?]`. `kind` is `'library'` (calls the real library), `'educational'` (a from-scratch implementation that computes the same thing) or `'pseudo'` (pseudocode); the panel shows it as a badge, and lint checks the value. Always set it.

**Code walkthrough.** A beat can set `lines: 5` or `lines: [4, 6]` (1-based, inherited `code` key allowed) to highlight the line that is executing in this beat, `vars: () => ({ pair: "('e','l')", rank: 45 })` to show the live variables under the code, and `codeOpen: true|false` to open or close the panel on wide screens (≥ 900 px; once the viewer toggles it, beats stop overriding). Walk the code during the mechanism's worked example: each decision beat highlights the line that makes that decision and shows the values it used. Lint checks line ranges.

Keep it to 4–8 lines of NumPy that compute **exactly** the scene, with the on-screen numbers in comments (`# dL/dw = -3.33`). Python comments use `#`, and the highlighter colours comments, keywords and numbers. Use plain ASCII in code (`-3.33`, not `−3.33`).

## 11. 2D stage (topics without depth): `player-template-2d.html`

For matrices, sequences, vectors on a plane, trees and 1-D curves. Same timeline, captions, chapter map, cards, predict, tweak and morph; only the stage changes.

- The stage is `<svg id="stage" viewBox="0 0 1600 900">` with one `<g id="world">` holding your groups. Draw with `svgEl(tag, attrs, parent)` and `attr(el, attrs)`; `mkArrow(parent, color, width, head)` gives `.set(x1, y1, x2, y2)`, `.color(c)`, `.op(v)`.
- **Camera** is `{ cx, cy, z }` (centre and zoom, z = 1 shows the whole stage), animated through the `viewBox`. The viewer can scroll or pinch to zoom and drag to pan; the ⟲ button / R blends back to the script. Optional `STAGE = { w, h, portraitW, portraitTop, zoom: [min, max] }` before the engine block changes the defaults.
- **Portrait phones:** `portrait` is true when the screen is taller than wide. The attention template moves its weights panel under the plane in that case (a `transform` on its group in `apply`) and returns a fixed camera from `scriptedCam(S)`. Do the same: re-lay out, don't just shrink.
- **Hover:** `tipOn(el, () => html)` on any SVG element shows exact values on hover (hidden elements don't fire).
- **Clicks:** declare `function onStageClick(target, event)`; it runs for clicks that were not drags. Use `data-*` attributes on the elements to know what was clicked, and act only in the tweak beat.
- **Coordinate spaces:** labels and the morph read positions through `SPACES`. Add groups that have their own transform (`SPACES.p = gPanel`) and return `[x, y, 'p']`.

## 12. Test hook

The engine's loop block exposes `window.__gd = { stateAt, BEATS, CHAPTERS, DEFAULTS, CODE, starts, TOTAL, answered, seek(t), gotoBeat(i), t, setPlaying(bool) }`. `lint.mjs`, `beats.sh`, `probe.mjs` and `evals/autograde.mjs` rely on it. Add topic data your checks need with `const TEST = { PATHS, CONFIG }` just before the loop block.

Probe example: set the tweak knob, read the verdict. Inside `--eval` you have `wait(ms)`, `set(sel, v)`, `click(sel)`, `tap(sel)`, `press('Space')` (a real key), `text(sel)` and `shot(path)`:

```bash
node $S/probe.mjs ml-viz/<slug>.html --eval "await wait(400); const g=window.__gd; g.setPlaying(false); const i=g.BEATS.findIndex(b=>b.tweak); g.seek(g.starts[i]+g.BEATS[i].T+0.3); await wait(300); set('#tweak input[type=range]', 0.55); await wait(80); return text('#tres')"
```

## 13. Adapting checklist

1. Section 1: the running example and its exact maths. Precompute every path or run the page shows. Declare here everything captions read.
2. Section 2: cameras, `CHAPTERS`, `BEATS`, `DEFAULTS`, `CODE` (and `LINEAR` if needed).
3. Section 4: the scene objects, built with the stage toolkit (3D: `basic`, `setMatOp`, `makeRod`, `makeArrow`, `v3`; 2D: `svgEl`, `attr`, `mkArrow`, `tipOn`).
4. Section 5: label declarations and morph labels.
5. Section 6: inset/plots, card contents, KaTeX with `\htmlId` targets, then `morphTerms = …`.
6. Section 8: `rerunUser()` (the tweak verdict, computed from the actual run) and picking (`pick(e)` + `ray` in 3D, `onStageClick` in 2D).
7. Section 9: `apply(S)`: topic overlays and objects only. The engine then applies the camera (`S.cam`, or `scriptedCam(S)`), the labels, the predict/tweak cards, the chapter progress and the clock.
8. `const TEST = {…}` for probe checks.
9. HTML: the title text, `<title>` (2–4 words), card headings, tweak control labels, the hint. Delete overlays you don't use (and their lines in `apply`).
10. Run `node scripts/lint.mjs` before the first screenshot pass.
11. If a central equation gets the Math Formula lab: `FORMULA` and the `fl*` fields (§ 16, `math-formula-lab.md`).
12. Declare `const TEACH = {…}` next to `BEATS` (one stage entry per chapter) and tag beats that make a learning move with `role` (§ 2). Run `node scripts/teach.mjs` with lint. Once the player's numbers are final, write the companion and run `scripts/companion.mjs` (`SKILL.md` step 6). It loads the player and checks that every CHECK value of the lab is shown in it.

## 14. Engine regions, sync, and the hooks a topic provides

| Region | File | Holds |
|---|---|---|
| `core` | `engine/core.css` | player chrome CSS: labels, cards, predict/tweak cards, caption, bar, code panel, tooltip, phone and reduced-motion rules |
| `chrome` | `engine/chrome.html` | predict card, code panel, caption, next-episode button, error line, control bar, tooltip |
| `timeline` | `engine/timeline.js` | auto `dur`, `ends`, `stateAt`, `clamp`/`ease`/`lerp` |
| `dom` | `engine/dom.js` | `$`, `svgEl`, `attr`, `setOp`, `tex` (KaTeX), `REDUCED`, tooltip, `heroTransform` |
| `stage3d` / `stage2d` | `engine/stage3d.js` / `stage2d.js` | renderer or SVG camera, viewer hand-off and reset, toolkit, `labelScreen`, `stageResize`, `stageRender` |
| `labels` | `engine/labels.js` | `addLabel`, `morphLab`, `morphTerms`, `updateLabels` (boxed tags are nudged inside the screen; plain labels that are cut off or under a card are hidden) |
| `player` | `engine/player.js` | timeline state, chapter map, transport and keys, predict cards, saved answers, captions, code panel, series link, `applyChrome` |
| `loop` | `engine/loop.js` | the frame loop and `window.__gd`; must be last |

Topic code may override engine CSS after the `core` region (positions of `#predict`, `#tweak`, `#eq`, `#hint`…).

**What the topic provides** (names the engine looks for): `BEATS`, `CHAPTERS`, `DEFAULTS`, `CODE`, `apply(S)`, `TEACH` (the teaching map, `instructional-design.md` § 1; the player ignores it, `teach.mjs` audits it); optional `LINEAR`, `STAGE` (2D), `rerunUser()`, `onStageClick()` (2D), `scriptedCam(S)`, `TEST`. Functions must be function declarations (they're looked up with `typeof`).

**Sync:** `node scripts/sync-engine.mjs <files…>` rewrites each region from `assets/engine/`; `--check` only reports. Lint warns when a file's regions are out of date.

**Upgrading an explainer built before the engine split** (no markers): diff it against the matching template, wrap each block that matches an engine file in its markers, delete duplicates the engine now declares (`$`, `tooltip`, `labels`, camera hand-off, `frame`…), rename what clashes, then sync, lint and re-shoot. It's a manual job; do it only when the user wants the old file upgraded.

## 15. Narration and the transcript toggle

- **Transcript:** the CC button (key T) hides the caption box; the choice is remembered per viewer. Always present, nothing to do.
- **Narration** is optional and baked in after the explainer is finished: `node $S/voice.mjs ml-viz/<slug>.html --voice am_michael`.
  It reads every beat's text in the page (so computed numbers are spoken), turns symbols into speech, renders one MP3 per beat
  with Kokoro (local, cached by text) and embeds them as `<script id="mlx-voice" type="application/json">`. Re-run it after any
  caption change: it always renders from the current captions and only re-renders the beats that changed.
- **What is spoken:** `say` if the beat has one, else the caption. `--dry` prints the spoken text; read it and add a `say`
  wherever maths reads badly aloud (vectors like `(1.30, 0.00)`, `W<sub>Q</sub>·x`, `QK<sup>T</sup>`, ratios `a / b`).
  Use the same computed values as the caption.
- **Timing:** with narration, each beat lasts at least its clip + 0.9 s (timeline block). The audio follows seek, pause and speed.
  At a predict or tweak pause the sentence finishes. If the browser blocks sound before any click, the player waits at the
  start with a "Play with narration" button. The speaker button (key V) mutes it, remembered per viewer; it's hidden when there's no narration.
- **Voices:** the user picked `am_michael` (US male, 16 Dec). Others: `af_heart` (US female), `bf_emma` (UK female), `bm_george` (UK male).
- **Setup (once):** `uv venv -p 3.12 ~/.venvs/kokoro && VIRTUAL_ENV=~/.venvs/kokoro uv pip install "kokoro>=0.9.4" soundfile torch`.
  Kokoro needs Python ≤ 3.12. Size: about 0.45 MB of audio per minute of speech.


## 16. The Math Formula lab (optional region)

A full-screen room for taking a hard, central equation apart (`math-formula-lab.md`). Both templates carry its engine regions (`formula-css`, `formula-html`, `formula`); they stay inert until the topic declares `FORMULA`. Reference: `assets/formula-example/attention-formula.html`.

**Topic side.** Add `fl: 0, flFocus: '', flStep: 0, flPad: 0` to `DEFAULTS`, then declare (after the simulation, before the engine regions):

```js
const FORMULA = {
  sub: 'scaled dot-product attention',                    // small grey subtitle next to the MATH FORMULA badge
  tex: '\\term{sm}{\\operatorname{softmax}}\\!\\left(\\dfrac{\\term{q}{Q}\\,\\term{k}{K^{\\top}}}{\\term{d}{\\sqrt{d_k}}}\\right)\\term{v}{V}',
  terms: { q: { color: '#9A72AC', name: 'Q', what: 'queries: one row per token…', why: 'without it…' }, … },
  steps: [ { op: 'Dot product', tex: `\\ev{q\\cdot k} = … = \\res{${fmt(s)}}`, why: 'multiply matching components, add' }, … ],
  pad(S, svg) { svg.textContent = ''; /* draw what the lit term / current step does, from the simulation */ },
};
```

- `\term{id}{…}` wraps a symbol tied to `terms[id]` (coloured, dims or glows with focus). `\ev{…}` marks what the current row evaluates (yellow), `\res{…}` what it produced (orange). KaTeX renders them with `trust: true` (via `\htmlClass`).
- `fl` drives the door: a wipe from the centre line, then the contents settle. While `fl = 1` the room covers the stage; the caption, bar and code panel stay on top.
- `flFocus: 'q'` or `'q,k'` lights those terms, dims the rest, and shows their note cards (`what`, then `why` in grey).
- `flStep` reveals worked rows; the current row is lit with its `why`, earlier rows stay dimmed. Advance it by 1 per beat.
- `terms[id].unit` (units, dimensions or shape) shows as a tag in the note; `terms[id].effect` adds a "Change it:" line saying what changing the term does.
- `mistakes: [{ tex, why, fix }]` with state `flMistake: 1` (add `flMistake: 0` to `DEFAULTS`) shows the k-th common mistake under the formula: the wrong line struck through, why it's wrong, the corrected line. Set it back to 0 on the next beat.
- `sets: { name: steps }` with state `flSet: 'name'` swaps the board to a variation: the same formula on a changed input.
- `flPad` fades the intuition pad in. `pad(S, svg)` runs every frame while it's visible: redraw from `S.flFocus` / `S.flStep`.
- `window.__gd.FORMULA` exposes the declaration; `lint.mjs` checks the visit (entry with the whole formula, every term focused, one step per beat, every step with a `why`, an exit beat).

**Adding it to an older explainer:** add the three marker pairs in the template's places (CSS after `@end:core`, HTML before `@engine:chrome`, JS before `@engine:loop`), then run `sync-engine.mjs`.
