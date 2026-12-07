---
name: ml-explainer
description: Makes video-like animated explainers for machine learning, deep learning and AI ideas in the style of Welch Labs, 3Blue1Brown, StatQuest, Reducible and Andrej Karpathy. Each one is a single self-contained HTML player that plays one phenomenon as a captioned story. It has a running example, real computed numbers, morphs from picture to formula, interactive 3D you can orbit and zoom (when the idea has depth), pause-and-predict moments, a live "your turn" tweak, hover for exact values, a chapter map and a toggleable NumPy code panel. Use it whenever the user wants an ML/DL/AI concept, algorithm, model mechanism or the maths behind one explained, visualised, animated or "shown how it works": gradient descent, backprop, attention, transformers, embeddings, CNNs, RNNs, regularisation, PCA, k-means, SVMs, trees, RL, diffusion, tokenisation, softmax, loss functions, eigenvectors, the chain rule, and so on. This holds even when they just say "explain X", "visualise X", "make an animation of X" or "like a 3b1b/Welch Labs video about X". Not for charting the user's own data or building dashboards.
---

# ML Explainer

Make the video the user's favourite channels haven't uploaded yet, as an interactive HTML player. Visuals come from **Welch Labs > 3Blue1Brown > StatQuest > Reducible**; explanation comes from **Andrej Karpathy**.

An explainer is **one phenomenon, shown**. It's a full-screen player telling one story on one stage. It is **not** a scrolling lesson page with overview, applications or quiz sections. The user rejected that format.

## Files

- `assets/player-template.html`: a complete, verified explainer (gradient descent, 30 beats, about 5 min). It is both the template and the quality bar. Sections are marked **[ENGINE]** (keep) and **[TOPIC]** (replace).
- `references/style-guide.md`: the channel techniques as rules, the 6-chapter beat recipe, the colour meanings, caption style, choosing the running example, and when to use 3D. **Read it first.**
- `references/engine.md`: how the player works (beats, state, cameras, labels and morph, predict, tweak, picking, the 2D stage) and an adapting checklist. Read it before editing the template.
- `references/lessons.md`: pitfalls found in earlier builds and what the user rejected. Read it before verification.
- `scripts/beats.sh`: screenshots every beat and dumps all captions. `scripts/probe.mjs` drives the page in headless Chromium for custom checks.

## Workflow

### 1. Pin down the phenomenon (think before any code)
Write down, briefly:
- **The phenomenon** in one sentence. What will the viewer *see happen*? Example: "a ball walks downhill on a loss surface using only the local slope, and the step size decides whether it crawls, bounces or explodes".
- **The question** that opens it, concrete and about the running example.
- **The running example**: the smallest instance that shows the whole thing (3 points, 4 tokens, a 5×5 image, 2 clusters of 6 points…).
- **The naive attempt** and how it fails.
- **The key decision** that gets a pause-and-predict, and **the knob** for the tweak beat.
- **Stage:** 3D if depth carries meaning, otherwise 2D (style guide § 7).

If the request is broad ("explain transformers"), choose the single most central phenomenon (for example "how attention mixes token vectors"), build that one, and offer the next ones as a series. Don't squeeze a whole field into one player.

### 2. Simulate the example first
In `node -e`, implement the exact maths and print every number you plan to show. Tune values until the numbers are clean and every regime you want (good, bouncing, diverging, slow…) is clearly visible. Pick thresholds from theory and confirm them numerically. This is where the truth of the explainer is decided.

### 3. Write the beat script
Follow the recipe in the style guide (question → naive attempt → build the mechanism → morph to the rule → stress the knob → zoom out and recap), using 20–32 beats. For each beat: chapter, caption (with computed numbers as functions), the end-state `set`, camera, and the code key. Captions should sound spoken, 1–2 sentences, and point at the screen. One new idea per beat. Dim the rest instead of removing it.

### 4. Build from the template
Copy `assets/player-template.html` to `ml-viz/<topic-slug>.html` in the current project (unless the user names a path). Then follow the checklist in `engine.md` § 13: replace each [TOPIC] block, keep the [ENGINE] blocks, and delete overlays you don't use. Keep the colour meanings from the style guide. Every visible number must come from the simulation.

### 5. Verify (three layers; don't skip any)
Run from the project root:

```bash
bash .claude/skills/ml-explainer/scripts/beats.sh ml-viz/<slug>.html <scratch>/shots
```

a. **Mechanics:** no page errors in the output. Also run a probe for the interactive paths: play into each predict beat and confirm it pauses, answer it, continue; and in the tweak beat set the knob to each regime value and read the verdict. Examples are in `engine.md` § 12 and in the commands below.
b. **Visual:** open every `beat-NN.png`, and a phone shot (`--size 390x844`). Hunt for the pitfalls in `lessons.md`: labels showing through surfaces, faint leftovers, a camera looking along the motion, clipped labels, unreadable KaTeX, empty or cluttered frames. Fix them and re-shoot.
c. **Truth:** read `captions.txt` against the simulation. Every claim ("drops from 10.92 to 3.00", "bounces above η = 0.5") must be what the page does at its defaults. Check the tweak thresholds with probe.

```bash
node .claude/skills/ml-explainer/scripts/probe.mjs ml-viz/<slug>.html --eval "await wait(400); const g=window.__gd; g.setPlaying(false); g.seek(g.starts[26]+3); await wait(300); set('#lr', 0.55); await wait(80); return text('#tres')"
```

The desktop app's built-in browser pane has WebGL turned off, so don't use it to check 3D. Use the scripts above.

### 6. Deliver
Reply with the path, then one line per chapter saying what plays, then the controls (orbit, zoom and pan with reset; hover; chapter map; space and arrow keys; C for code; the tweak beat), what you verified, and any known rough edge. Tell the user to open it in their normal browser:

```bash
xdg-open ml-viz/<slug>.html
```

## Non-negotiables
- **Real numbers only.** The surface, arrows, paths, captions, tooltips and code comments all come from the same simulation.
- **One running example**, from the first beat to the last.
- **Morph, don't replace.** At least one picture-to-formula morph, with shared colours.
- **Pause-and-predict** at the key decisions (2–3 per explainer), and **one tweak beat** whose verdict is computed.
- **Viewer control:** the camera can be orbited, zoomed and reset at any time, and every visible value can be hovered.
- **No filler:** no applications list, quiz section or overview cards. Length follows the phenomenon.
- **Single self-contained HTML file.** CDN libraries are pinned (three@0.160.0, katex@0.16.9, Google Fonts). Keep the no-WebGL fallback screen.
