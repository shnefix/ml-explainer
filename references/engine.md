# Engine reference: the player in `assets/player-template.html`

The template is a complete, verified explainer (gradient descent). Copy it and replace the parts marked **[TOPIC]**. Keep the parts marked **[ENGINE]** unless you are fixing a real bug. The section banners in the script say which is which.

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

---

## 1. The core idea

`stateAt(t)` returns the full scene state for any time `t`. Each beat declares only the **end** values it changes (`set`). The engine builds `ends[i]` cumulatively, and inside beat `i` it interpolates from `ends[i-1]` to `ends[i]` over `beat.T` seconds:

- numbers use ease-in-out cubic,
- `cam` interpolates its six fields (az, el, dist, tx, ty, tz),
- `pathN` interpolates **linearly**, so steps advance at a steady rate. If `pathKey` changes in this beat, `pathN` starts from 0,
- strings switch immediately.

`apply(S)` maps state to pixels every frame. Because nothing depends on history, scrubbing, jumping to a chapter and going back all land exactly. **Never** mutate scene state from event handlers. Write beats and let `apply` read state. The two exceptions are the user-driven tweak path (§7) and the camera after the user grabs it (§4).

## 2. Beats

```js
{ ch: 2,                 // chapter index into CHAPTERS
  dur: 11,               // seconds the beat lasts (reading time + animation)
  T: 2.5,                // transition length; default 1.5. Use T ≈ dur−3 for slow progressions (pathN 1→12)
  set: { sliceWOp: 1, surfOp: 0.18, cam: V.sliceW },   // END values only
  code: 'grad',          // key into CODE; inherited by later beats until changed
  cap: () => `... ${fmt(P0.gw)} ...`,                    // string or function (function = computed numbers)
  predict: { q, options: [...], correct: 1, explain },   // optional, §6
  tweak: true,           // optional, §7
}
```

**Timing:** `dur ≈ max(T + 2, characters / 16 + 1.5)`. A caption of 200 characters needs about 14 s. Beat 0 is a title card (`titleOp: 1`, empty caption, about 4.5 s).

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

`addLabel(html, cls, posFn, opFn, extra)` creates an HTML label at a 3D point: `posFn(S) → THREE.Vector3`, `opFn(S) → 0..1`. Classes: `''` (small, dim), `'tag'` (boxed), `'big'` (19px, for KaTeX symbols).

HTML labels are **always drawn on top of the 3D scene**, so they show through surfaces. Fade floor labels when an opaque surface is up (`floorLabOp = S => S.floorOp * (1 - 0.85 * S.surfOp)`).

**The morph (3b1b move).** A label with `extra.target = 'eq-dw'` flies from its 3D anchor to the centre of the DOM element with that id while `S.morph` goes 0 → 1. At morph ≥ 0.995 the label hides and the equation term appears. Equation terms get ids with KaTeX's `\htmlId{eq-dw}{...}`, rendered with `{ trust: true, strict: false }`. List the term ids in `morphTerms`, because the engine hides them until the morph lands. Use `morphLab(tex, colorVar, valueText, posFn, targetId, opFn)` for labels that morph. The value under the symbol fades out during flight.

Order of beats for a morph: (a) show the pieces with their labels (rewind to a clean moment if needed), (b) `set: { eqOp: 1, morph: 1 }` with T ≈ 3, (c) a beat that explains the colours with the formula still up.

## 6. Pause-and-predict

Add `predict: { q, options, correct, explain }` to the beat that **asks**. The next beat shows the answer. When playback reaches `start + T`, the video pauses and the card appears (`Pick one. The video waits for you.`). After a choice, the card shows ✓ or "Not quite" plus `explain`, and a "Show me ▸" button that jumps to the next beat and plays. When scrubbing, the card is visible but nothing blocks. Use 2–3 of these per explainer, at the decisions that matter. Wrong options should be tempting misconceptions, not jokes.

## 7. Tweak beats

`tweak: true` pauses at `start + T` and shows `#tweak` (slider, result line, Replay, Continue). During a tweak beat, `pathN` is driven by a wall clock (`userAnimStart`) instead of the timeline, so the user's run animates even while paused. `rerunUser()` [TOPIC] recomputes `PATHS.user` from the controls and writes a **computed verdict** (for example "converges, but bounces"), classified from the actual path, never hard-coded. The caption names the thresholds the viewer should look for, and those must match the simulation (check them with probe).

Replace the slider with whatever knob your phenomenon has (k, temperature, depth, kernel size…). Keep exactly one main knob, plus an optional click-on-stage control.

## 8. Hover and click picking

`canvas pointermove` raycasts the visible things in priority order (path dots → surface → grid dots) and shows `#tooltip` with exact values in the colour tokens. Data points in the SVG inset have their own pointer handlers. Clicks only count when the pointer moved less than 5 px (otherwise it was an orbit drag), and only in tweak beats. Every visible quantity should be hoverable for its exact number.

## 9. Overlays

- `#side` (top right): the running-example inset (`#inset`, an SVG that redraws from the current state each frame) and an optional `#losschart`. Both can fly to the centre and back: `heroTransform(el, S.insetHero)`.
- Cards (top left): `#eq`, `#arith` (StatQuest arithmetic), `#curv` (the deeper "why"), `#naive` (cost table), and `#recap` (centred). Each one is driven by its `xxxOp` field. Render KaTeX once at load from computed values.
- `#title` card for beat 0.
- The caption sits at the bottom centre with the chapter label above it. It fades on each beat change.
- `#bar`: prev, play, next, the chapter map (segments sized by duration, with a tick per beat; click or drag to scrub), time, speed, code toggle and camera reset. Keys: space, ←, →, C, R.

## 10. Code panel

`CODE[key] = [title, pythonSource]`. Keep it to 4–8 lines of NumPy that compute **exactly** the scene, with the on-screen numbers in comments (`# dL/dw = -3.33`). Python comments use `#`, and the highlighter colours comments, keywords and numbers. Use plain ASCII in code (`-3.33`, not `−3.33`).

## 11. 2D stage (topics without depth)

For matrices, sequences, trees and 1-D curves:
- Keep sections 3, 6, 7 and 8, the player, the caption, the chapter map, the cards, predict and tweak.
- Replace the Three.js scene with an SVG `<svg id="stage" viewBox="0 0 1600 900">` filling `#app` behind the overlays. Drop the import map, the camera code, OrbitControls, `applyCam`, the ⟲ button and the hint.
- Labels become SVG `<text>` or HTML positioned in stage coordinates. The morph still works: point `posFn` at a stage coordinate and convert it with the SVG's `getScreenCTM()`.
- For 2D "zoom in and out", animate the SVG `viewBox` from a `cam: { x, y, w }` state field. It's the same idea as the 3D camera, and the viewer can scroll to zoom and drag to pan (implement it with pointer events, then reset back to the script).

## 12. Test hook

The page exposes `window.__gd = { stateAt, BEATS, starts, PATHS, seek(t), t, setPlaying(bool) }`. `scripts/beats.sh` and `scripts/probe.mjs` rely on it. Keep it, and add topic data (like `PATHS`) that your checks need.

## 13. Adapting checklist

1. Section 1: the running example and its exact maths. Precompute every path or run the page shows.
2. Section 2: `V` cameras, `CHAPTERS`, `BEATS`, `DEFAULTS`, `CODE`.
3. Section 4 (after the toolkit): the scene objects. Reuse `makeRod`, `makeArrow`, `basic`, `setMatOp` and the value colour map.
4. Section 5: label declarations and morph labels.
5. Section 6: the inset SVG for the running example, card contents and KaTeX with `\htmlId` targets.
6. Section 7: `rerunUser` and picking.
7. Section 8: the body of `apply(S)`.
8. HTML: the title text, `<title>` (2–4 words), the inset title, card headings, and tweak control labels. Delete overlays you don't use (and their lines in `apply`).
