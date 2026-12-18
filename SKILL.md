---
name: ml-explainer
description: Makes video-like animated explainers for machine learning, deep learning and AI ideas in the style of Welch Labs, 3Blue1Brown, StatQuest, Reducible and Andrej Karpathy. Each one is a single self-contained HTML player that plays one phenomenon as a captioned story. It has a running example, real computed numbers, morphs from picture to formula, interactive 3D you can orbit and zoom (3D by default), pause-and-predict moments, a live "your turn" tweak, hover for exact values, a chapter map and a toggleable NumPy code panel. Use it whenever the user wants an ML/DL/AI concept, algorithm, model mechanism or the maths behind one explained, visualised, animated or "shown how it works": gradient descent, backprop, attention, transformers, embeddings, CNNs, RNNs, regularisation, PCA, k-means, SVMs, trees, RL, diffusion, tokenisation, softmax, loss functions, eigenvectors, the chain rule, and so on. This holds even when they just say "explain X", "visualise X", "make an animation of X" or "like a 3b1b/Welch Labs video about X". Not for charting the user's own data or building dashboards.
---

# ML Explainer

Make the video the user's favourite channels haven't uploaded yet, as an interactive HTML player. Visuals come from **Welch Labs > 3Blue1Brown > StatQuest > Reducible**; explanation comes from **Andrej Karpathy**.

An explainer is **one phenomenon, shown**. It's a full-screen player telling one story on one stage. It is **not** a scrolling lesson page with overview, applications or quiz sections. The user rejected that format (`lessons.md`).

## Files

- `assets/player-template.html` (3D, gradient descent, 30 beats): the default template and **the quality bar**. It's the user's favourite explainer: match its frame (style guide § 5), not just its structure.
- `assets/player-template-2d.html` (2D SVG stage, attention, 31 beats): only for topics where a third axis would add nothing (style guide § 8). Copy its mechanics, not its look; the user found it flat.
- `assets/engine/`: the shared player code (timeline, player, 3D and 2D stages, labels and morph, chrome CSS/HTML). Templates hold it inline between `@engine:NAME` markers, so every explainer stays one file. **Don't edit engine code inside an explainer**; edit `assets/engine/*` and run `scripts/sync-engine.mjs`.
- `references/style-guide.md`: the channel techniques as rules, the 6-chapter beat recipe, the colour meanings, the frame rules, caption style, choosing the running example, and choosing the stage (3D first). **Read it first.**
- `references/engine.md`: how the player works (beats, state, cameras, labels and morph, predict, tweak, picking, both stages, the hooks a topic provides) and an adapting checklist. Read it before editing a template.
- `references/lessons.md`: pitfalls found in earlier builds and what the user rejected. Read it before verification.
- `scripts/`: `lint.mjs` (automatic checks), `beats.sh` (screenshot every beat + dump captions), `frame.mjs` (score the screenshots' fill, colour and change against the quality bar), `probe.mjs` (drive the page in headless Chromium), `sync-engine.mjs`, `voice.mjs` (bake in a spoken narration), `bundle-offline.mjs`, `series-index.mjs`.
- `evals/`: test prompts, trigger queries and `autograde.mjs` for measuring the skill against a no-skill baseline.

## Workflow

### 1. Pin down the phenomenon (think before any code)
Write down, briefly:
- **The phenomenon** in one sentence. What will the viewer *see happen*? Example: "a ball walks downhill on a loss surface using only the local slope, and the step size decides whether it crawls, bounces or explodes".
- **The question** that opens it, concrete and about the running example.
- **The running example**: the smallest instance that shows the whole thing (3 points, 4 tokens, a 5×5 image, 2 clusters of 6 points…).
- **The naive attempt** and how it fails.
- **The key decision** that gets a pause-and-predict, and **the knob** for the tweak beat.
- **Stage: 3D by default.** Use 2D only when a third axis can carry nothing real: no value as height, no data dimension, no structure in space (style guide § 8). If you pick 2D, write down why.
- **The hero:** the one object that fills the stage, carries the key quantity as colour (and height), and visibly moves (style guide § 5). If you can't name it, the explainer will look like slides.

If the request is broad ("explain transformers"), choose the single most central phenomenon (for example "how attention mixes token vectors"), build that one, and offer the next ones as a series. Don't squeeze a whole field into one player.

### 2. Simulate the example first
In `node -e`, implement the exact maths and print every number you plan to show. Tune values until the numbers are clean and every regime you want (good, bouncing, diverging, slow…) is clearly visible. Pick thresholds from theory and confirm them numerically. This is where the truth of the explainer is decided.

### 3. Write the beat script
Follow the recipe in the style guide (question → naive attempt → build the mechanism → morph to the rule → stress the knob → zoom out and recap), using 20–32 beats. For each beat: chapter, caption (with computed numbers as functions), the end-state `set`, camera, and the code key. Captions should sound spoken, 1–2 sentences, and point at the screen. One new idea per beat. Dim the rest instead of removing it.

### 4. Build from the template
Copy `assets/player-template.html` (3D, the default) or, only for a topic that needs no third axis, `assets/player-template-2d.html` (2D) to `ml-viz/<topic-slug>.html` in the current project (unless the user names a path). Then follow the checklist in `engine.md` § 13: replace each [TOPIC] block, leave the `@engine` regions alone, and delete overlays you don't use. Keep the colour meanings from the style guide. Every visible number must come from the simulation. Leave out `dur` on a beat to get reading time automatically.

### 5. Verify (five layers; don't skip any)
Run from the project root (`S=.claude/skills/ml-explainer/scripts`):

```bash
node $S/lint.mjs ml-viz/<slug>.html
bash $S/beats.sh ml-viz/<slug>.html <scratch>/shots
bash $S/beats.sh ml-viz/<slug>.html <scratch>/phone --size 390x844
node $S/frame.mjs <scratch>/shots
```

a. **Lint:** fix every ERROR (unknown state keys, missing code keys, wrong number of tweak beats, page errors). Each warning names a beat: look at that beat's screenshot and fix it, or confirm it's intended. Lint catches overlapping, clipped, faint and covered labels, captions under cards, long captions, short durations and hand-typed decimals in captions.
b. **Mechanics:** probe the interactive paths. Play into each predict beat and confirm it pauses, answer it, continue. In the tweak beat set the knob to each regime value and read the verdict:

```bash
node $S/probe.mjs ml-viz/<slug>.html --eval "await wait(400); const g=window.__gd; g.setPlaying(false); const i=g.BEATS.findIndex(b=>b.tweak); g.seek(g.starts[i]+g.BEATS[i].T+0.3); await wait(300); set('#tweak input[type=range]', 0.55); await wait(80); return text('#tres')"
```

c. **Visual:** open every `beat-NN.png` and the phone shots. Hunt for what lint can't see (`lessons.md`): labels showing through surfaces, a camera looking along the motion, unreadable KaTeX, empty or cluttered frames. Fix them and re-shoot.
d. **Frame:** `frame.mjs` must PASS: on average the stage is ≥ 20% filled, ≥ 12% vivid colour, and changes ≥ 8 per beat (the quality bar scores 30% / 24% / 12.5). If it fails, fix the frame, not the threshold: a bigger hero, colour by value, a camera move or real motion in the beats it names (style guide § 5). Re-shoot and re-score.
e. **Truth:** read `captions.txt` against the simulation. Every claim ("drops from 10.92 to 3.00", "bounces above η = 0.5") must be what the page does at its defaults. Check the tweak thresholds with probe.

The desktop app's built-in browser pane has WebGL turned off, so don't use it to check 3D. Use the scripts above.

### 6. Deliver
Reply with the path, then one line per chapter saying what plays, then the controls (orbit/zoom/pan or scroll-zoom/drag-pan with reset; hover; chapter map; space and arrow keys; C for code; T for transcript; V for narration; the tweak beat), what you verified, and any known rough edge. Tell the user to open it in their normal browser:

```bash
xdg-open ml-viz/<slug>.html
```

- **Narration:** once the explainer passes verification, run `node $S/voice.mjs ml-viz/<slug>.html --dry`, add a `say` to beats whose maths reads badly aloud, then `node $S/voice.mjs ml-viz/<slug>.html --voice am_michael` (the user's chosen voice). See `engine.md` § 15. Re-run it after changing any caption.
- **Offline copy:** if the user wants it to work without internet (a talk, a plane, sending it on), run `node $S/bundle-offline.mjs ml-viz/<slug>.html`. It writes `<slug>.offline.html` with Three.js, KaTeX and the fonts inlined (about 1–2.5 MB). Check it with `probe.mjs <file> --offline`.
- **Series:** when a broad topic became several episodes, give each `<meta name="series" content="…">` and `<meta name="episode" content="N">`, then run `node $S/series-index.mjs ml-viz --link`. That writes `rel=next/prev` links (the player shows "Next: … ▸" on the last beat) and an `ml-viz/index.html` listing every explainer.

## Non-negotiables
- **Real numbers only.** The surface, arrows, paths, captions, tooltips and code comments all come from the same simulation.
- **One running example**, from the first beat to the last.
- **Morph, don't replace.** At least one picture-to-formula morph, with shared colours.
- **Pause-and-predict** at the key decisions (2–3 per explainer), and **one tweak beat** whose verdict is computed.
- **Look like the video, not like slides.** One hero object fills the stage, coloured by value, and every beat changes the picture. `frame.mjs` passes.
- **3D by default.** 2D only when a third axis would carry nothing, and say why.
- **Viewer control:** the camera can be orbited, zoomed and reset at any time, and every visible value can be hovered.
- **No filler:** no applications list, quiz section or overview cards. Length follows the phenomenon.
- **Single self-contained HTML file.** CDN libraries are pinned (three@0.160.0, katex@0.16.9, Google Fonts). Keep the no-WebGL fallback screen and the engine regions (they make `sync-engine` and `lint` work).
- **Respect reduced motion.** The engine doesn't autoplay and skips fades when the viewer asks for reduced motion. Don't add motion that bypasses `REDUCED`.
