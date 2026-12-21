# Lessons from building v1, v2 and the follow-up explainers

These are concrete mistakes that only showed up in screenshots or in the user's reaction. Check for each one before you deliver.

## What the user wants (and rejected)
- **Rejected (v1):** a 9-section scrolling lesson page (overview, intuition, lab, steps, math, example, applications, summary, quiz) with sliders. They felt it was a textbook chapter, not an explanation.
- **Wanted (v2):** something that plays like a Welch Labs or 3b1b video: one phenomenon, a running example, morphs, captions, 3D they can orbit and zoom, pause-and-predict moments, one live tweak, hover for exact numbers, a chapter map, and a hidden code panel.
- They want depth: the real mechanism and the real maths, with no hand-waving and no padding. **Programming is strong, maths is weaker** (18 Dec): don't explain Python or NumPy, but don't assume partial derivatives, the multivariable chain rule, matrix shapes or conditional probability either. Bridge them on the running example (`learner-profile.md`, `prerequisites.md`).
- **They want to derive, implement and remember, not only watch** (18 Dec). The player stays one phenomenon on one stage; the derivation, the NumPy/PyTorch lab, recall questions and Anki cards go in companion files next to it (`style-guide.md` § 1). Never bring them back into the player as sections.
- "The explainer is a phenomenon, how it's visually seen, that's it." No filler sections.
- **The favourite (16 Dec):** the gradient-descent explainer is the one the user likes most. Attention, RAG and CNN, built later with the same story structure, didn't reach it. The gap was the frame, not the story (next section).
- **3D when the third axis carries something real**, which is most ML topics (style guide § 8). On 18 Dec the user added: never force 3D, or any other representation, when a simpler one is more accurate.
- **Narration that reads numbers aloud is uncomfortable (19–20 Dec).** "0.1, 0.1, 0, minus 0.5…" for every vector made the user stop. The narrator explains meaning; the numbers stay on screen (style guide § 6, "Don't read inspectable numbers aloud").
- **A plot is not an explanation of where numbers come from (19 Dec).** Episode 1 said position vectors are "read off waves" and showed four sine curves; the user didn't understand it. What worked: build the mechanism first (naive try → why it fails → a clock hand whose tip gives sin/cos → why one hand repeats → a slow second hand), and only then unroll it into the waves and the formula. Whenever numbers come from a function, show the thing that generates them before its graph.

- **"I want a skill that knows how to TEACH" (20 Dec).** The user asked for the teaching method itself to change, for any technical subject, not more animation: intuition before definitions, why/what/how, one worked example solved step by step, a dedicated maths room that also varies the formula and shows the common mistake, checkpoints of different kinds spread through the explainer, real application, limits, a concept map. This supersedes the earlier "no questions except predict" reading: checkpoints, application and limits are wanted, as beats of the story, never as page sections. `TEACH` + `scripts/teach.mjs` exist so this is checked on every build, not remembered.

## The frame (why attention, RAG and CNN felt flat)
- **A small figure in a black frame reads as a slide.** Attention's stage was 4% filled, CNN's 10% and RAG's 7%, against 30% for gradient descent. Give the story one hero object that fills the stage.
- **White lines, grey boxes and bar charts look like a textbook figure.** Those three had 2–4% vivid colour against 24%. Put the key quantity on the hero as colour (and height).
- **Purple `#9A72AC` never counts as colour.** Its saturation is 0.34, just under `frame.mjs`'s 0.35, so a hero lit in it scores as grey (the backprop build scored 8% colour until negative gradients moved to `#c792ea`). Use it for small accents. Translucent plates count as colour only in saturated hues: green or yellow at 0.2 opacity, not purple.
- **The same framing for 30 beats is a slide show.** They changed about 5 per beat against 12.5. Re-frame the camera or move something in every beat.
- **Text panels on stage for the whole video** (RAG's handbook list, attention's labelled bars) pull the eye away from the picture. Keep them small, or fly them in as a hero moment and back out.
- **Lint can't see any of this.** A sparse, static frame passes lint with zero warnings. `frame.mjs` exists for this; run it on every build.

## Visual pitfalls (all found in screenshots, never by the error checker)
- **HTML labels show through 3D surfaces.** Floor tick labels ended up on top of the bowl. Fade floor labels with `surfOp`.
- **Faint leftovers clutter.** A tag at 0.2 opacity still reads as noise. Labels need a threshold (`clamp((op - 0.3) / 0.7)`) or should go to 0.
- **Arrows on the floor under a translucent surface look muddy.** Draw them with `depthTest: false` and a high `renderOrder`.
- **A camera looking along a path hides the motion.** In the descent beat the path pointed at the camera and looked like a vertical line. Aim perpendicular to the motion and raise elevation until the near rim stops hiding the bottom.
- **Labels near the right edge get clipped by the side panel.** Anchor labels on the side away from `#side`.
- **Duplicate markers.** A slice sphere plus the ball meant two white blobs at the same spot. Use one marker per concept.
- **Off-surface motion is fine but needs framing.** A diverging run leaves the drawn domain. Use a side camera that shows the zig-zag climbing, and pull back.
- **Small KaTeX in labels.** Use `\dfrac` and the `big` class (19px), or fractions shrink to unreadable.
- **On phones the hint overlaps the caption.** Hide the hint below 760px, and check the 390×844 screenshot.
- **A scene with nothing to show at the end.** The recap had a faint floor behind it. Set scene opacities to 0 on the recap beat.

## Layout pitfalls found by `lint.mjs` (in the already-approved template)
- **Floor labels under a translucent surface sat at 0.14–0.26 opacity** for most of the video. Threshold them to 0 instead.
- **Height-axis labels pile onto floor ticks when the camera looks down** (top views, far shots). Fade them with camera elevation and distance.
- **On phones the predict and tweak cards covered the caption.** Put them at the top on narrow screens; the caption owns the bottom.
- **The recap card was 735 px tall on a phone** and ran into the caption. The engine now shrinks recap text below 760 px.
- **An equation card at the bottom can collide with a 2-line caption.** Keep bottom cards ≥ 170 px up (≥ 200 px on phones).
- **Captions typed by hand drift.** The first template had a dozen decimals typed into fixed-text captions and labels (`w = 1.5`, `η = 0.3`, `0.5 and 1.0`). Lint flags them; make the caption a function.

## 2D stage (from the attention build)
- **Portrait phones need a different layout, not a smaller one.** The attention player moves its weights panel under the plane and pins one camera (`scriptedCam`). Letterboxing a 16:9 stage makes text unreadable.
- **Labels on a group with its own transform** (a side panel) need their own coordinate space (`SPACES.p = gPanel`), or the morph flies from the wrong place.
- **Step-like progressions** (a chain of weighted vectors drawn one by one) belong in `LINEAR`, like `pathN`, or they ease and look like slides.

## Truth pitfalls
- Tune the example in `node -e` **before** writing captions. The first "too small" learning rate (0.05) reached 0.58 after 30 steps, which isn't slow at all. 0.02 (reaching 1.86) shows it.
- Make every number a computed caption function. Hand-typed numbers drift the moment you change a default.
- Caption functions run at load (the engine computes `dur` from caption length), so a caption that reads a constant declared later in the file throws a TDZ ReferenceError. Declare everything captions use in section 1.
- State thresholds from theory and check them in the tweak beat with probe. For example, bouncing starts at η > 1/λ and blow-up at η > 2/λ. Classify the user's run from the actual path.

## Companion pitfalls
- **Python and JavaScript round ties differently.** The gradient-descent lab's first run printed the diverging loss 14.25 as `14.2` (Python rounds half to even); the player's `toFixed` shows `14.3`. `companion.mjs` caught it. Format CHECK values only with the lab's `check()` helper, which rounds like `toFixed`.
- **A check that fails for the wrong reason is a check that doesn't work.** The first self-test "caught" a hand-edited 10.93 only because an unrelated number (4.5) was unbacked. `selftest.mjs` now asserts the specific error. Back every number the notes use with a CHECK line, including the starting values.
- **"0 of 0 agree" is not a pass.** autograde's `numbers` check once passed a player with no lab and no notes at all. A consistency check must fail when there's nothing to compare.
- **An older copy of a player can show less than its template.** `ml-viz/v2/gradient-descent.html` never shows λ_w = 1.33, though the template does; `companion.mjs` flagged it. Name such values `x_…` in that copy's lab.
- **A first-order Taylor check needs a second-order tolerance.** Asserting |L(θ+δ) − (L + ∇L·δ)| < 1e-5 failed for |δ| ≈ 6e-3. Test that the error scales with |δ|² (10× smaller step → 100× smaller error). It's also the better lesson.
- **Cutting a number from a caption breaks its lab check.** `companion.mjs` looks for each `check()` value in the player's text. When a number leaves the narration but stays in an on-screen cell, rename its check with the `x_` prefix (companion-only) rather than putting the number back into the caption.
- **Stale narration can outlive a re-voice.** A file once held two `mlx-voice` blocks; `voice.mjs` replaced only the second and the player kept playing the first, old recording. `voice.mjs` now strips every block and `lint.mjs` errors on more than one. After any re-voice, spot-check that the embedded clip texts match the current captions.

## Environment
- **The desktop app's built-in browser pane has WebGL turned off.** Three.js fails there with "Error creating WebGL context". Don't verify 3D there. Use `scripts/probe.mjs` / `scripts/beats.sh` (headless Chromium with SwiftShader). Tell the user to open the file in their normal browser (`xdg-open file.html` / `open` / `start`).
- The template shows a friendly "needs WebGL" screen instead of crashing. Keep it.
- Parallel headless Chromes under software WebGL sometimes drop a screenshot. `beats.sh` uses one browser and shoots beats one after another (about 50 s for 30 beats; launching a browser per beat took about 2.5 min).
- A screenshot taken less than ~0.6 s after a beat change can catch the caption mid-fade. `beats.sh` waits 0.9 s; lint waits 0.45 s before measuring.
- No manim, ffmpeg or LaTeX is installed. The user chose the HTML player over MP4.

## From the tokenization build (user-reported)
- **SVG text ran off a drawn object.** The faded continuation lines on the book page were wrapped longer than the paragraph and spilled past the paper. Lint only checks HTML labels; for any text drawn inside a stage object, check its `getBBox()` against the object in a probe.
- **The code panel covered the scene.** Opening C used to overlay the stage. The engine now narrows the stage beside it on wide screens (`body.codeopen`); keep topic cards on the left so they stay clear of it, and shoot one pass with the panel open.
- **A cut-off sliver of an off-camera object reads as a glitch.** Hide objects that a close camera would crop (opacity 0), and bring them back when the camera returns.

## From the tokenization understanding pass
- **A good-looking explainer still left gaps.** v1 showed *that* pairs merge by rank but never where ranks come from (training), never showed the losing candidates, and stopped at "six IDs" as if the ID were the meaning. Fix pattern: a training-vs-inference chapter, every candidate drawn with its rank (✗ when absent), and an ID → embedding-row beat with real weights.
- **Predicts without whys teach only the right answer.** Give every option a `why`; use `retry` on 3+ options.
- **Python heredocs and KaTeX escapes:** `\;` written through an unquoted Python string becomes `\;`, and in a JS template literal that is just `;` (it rendered "(a*, b*); =;"). Use `\\ ` or `\\quad`, write fix scripts with quoted heredocs, and look at the lab screenshot.
- **New `ALT`-style specs must carry every field the renderer reads** (a missing `notes` array crashed the frame loop only on that beat; the probe's per-beat seek found it).
- **Portrait camera mapping:** a scene that spans the whole world (the concept map) needs its own portrait framing in `scriptedCam`.

## From the teaching-system upgrade (Dec 2026: tokenization, backprop, merge sort, templates)
- **A numeric checkpoint must not show its own answer.** Tokenization asked for the ID of "el" while the ID tiles (301) were on stage. Merge sort asked "most comparisons to merge two piles of two?" while a faded future ledger row read "3+3 = 6". Hide the answer for the question beat (`idT: 0` there, back to 1 on the reveal beat), and draw future rows as "?" rather than dimmed numbers. `lint.mjs` now seeks to each numeric question, reads every visible number (KaTeX from its TeX source, anything above 15% opacity) and warns on a match. Single-digit answers are matched only after "=" because the digit is everywhere; check those by eye.
- **Dimmed is not hidden.** A row at 18% opacity is still readable. Anything that would answer a later checkpoint must be absent or a placeholder, not faded.
- **The starters must pass the audits they teach.** `player-template-2d.html` and `formula-example/attention-formula.html` had no TEACH map, no per-option whys, one checkpoint kind and no misconception, connect or mastery beat; a build copied from them started behind. Both now pass `teach.mjs` (all six levels). Re-run `teach.mjs` on every asset after an engine or rule change.
- **The pad's top edge sits under the mistake card.** Labels drawn near y < 60 in `FORMULA.pad` show through `#mlabwrong`. Move them down or skip them while `S.flMistake` is set.
- **CSS beats SVG presentation attributes, whatever the specificity.** The engine's `#mlabpad text{fill:…}` turned every coloured pad label chalk-white in every explainer (merge sort's red sums, tokenization's red ∞, PCA's ratios) without any check noticing. The rule is now `text:not([fill])`. A colour that matters should be checked in a screenshot, by pixel if in doubt.
- **`sync-engine --check` lists every region of a stale file**, not only the changed ones; read it as "this file is stale".
- **Thousands separators are part of a number.** `companion.mjs` read "40,320" as 40 and 320 and reported the check as missing; it now strips a comma between digit groups before matching.
- **A topic state named like an engine state collides.** Tokenization's own `mapOp` (its pipeline map) fought the engine's concept-map `mapOp`; rename topic states (`pipeOp`) rather than the engine's. Likewise a topic function named `frame` clashed with the engine loop's `frame`.

## From the skill audit (21 Dec)
- **Space skipped the question.** With an answer focused, Space resumed the video. Test keys with real key events (`press()` in probe), not only clicks.
- **The right answer was the second option in 25 of 34 questions.** Authors don't notice their own habit: the engine shuffles, and lint watches the lengths.
- **A finished lab teaches reading, not implementing.** Hence the practice version.
- **An objective nobody tests is a wish.** `tests` links each one to a checkpoint, and `teach.mjs` enforces it.
- **Never store learner results in the project**: it is pushed automatically and is public.
