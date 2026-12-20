---
name: ml-explainer
description: >-
  Makes video-like animated explainers of ML, deep learning and AI ideas and their maths, in the style of
  Welch Labs, 3Blue1Brown, StatQuest, Reducible and Andrej Karpathy. Each is one self-contained HTML player
  telling one phenomenon as a captioned story: a running example, real computed numbers, picture-to-formula morphs,
  interactive 3D or 2D, pause-and-predict, a live "your turn" tweak, hover values, a NumPy code panel, plus
  study notes (derivations, recall questions, Anki cards) and a NumPy/PyTorch lab reproducing every number. Use it
  whenever the user wants an ML/DL/AI concept, algorithm, model mechanism or its maths explained, visualised,
  animated or shown working: gradient descent, backprop, attention, transformers, embeddings, CNNs, RNNs,
  regularisation, PCA, k-means, SVMs, trees, RL, diffusion, tokenisation, softmax, loss functions, eigenvectors,
  the chain rule, Bayes and so on, even for a bare "explain X" or "like a 3b1b video about X". Not for
  charting the user's own data or building dashboards.
---

# ML Explainer

Make the video the user's favourite channels haven't uploaded yet, as an interactive HTML player. Visuals come from **Welch Labs > 3Blue1Brown > StatQuest > Reducible**; explanation comes from **Andrej Karpathy**.

An explainer is **one phenomenon, shown**: a full-screen player telling one story on one stage. It is **not** a scrolling lesson page with overview, applications or quiz sections; the user rejected that format (`lessons.md`).

**Who it's for:** a CS student heading for AI/ML engineering. Strong in Python, NumPy and PyTorch; weaker in calculus, linear algebra and probability; wants rigour and challenge (`references/learner-profile.md`). The player is the heart. Around it, the skill builds the rest of the learning arc:

**See it → Understand it → Derive it → Implement it → Experiment with it → Apply it → Remember it.**

| Output (same stem, in `ml-viz/`) | Holds | Default |
|---|---|---|
| `<slug>.html` | the player: see, understand, the derivation's spine, experiment | always |
| `<slug>.study.md` | full derivation, symbols, shapes, misconceptions, transfer, real systems, active recall, revision schedule, sources | on, unless the user wants only the animation |
| `<slug>.lab.py` | NumPy implementation reproducing every number, and PyTorch when the topic lives there | on, with the study notes |
| `<slug>.anki.txt` | 6–15 cards, importable into Anki as-is | on, with the study notes |

## Files: what to read, when

| Read | When | For |
|---|---|---|
| `references/instructional-design.md` | **first, always, before the plan sheet** | the teaching map (objectives, components, dependencies, hard parts, misconceptions, distinctions); the example ladder; the decision pattern; narration that teaches; the ending; the two-reader self-review |
| `references/style-guide.md` | **first, always** | the channel rules, the beat recipe, colours, the frame, captions, choosing the representation (§ 8) |
| `references/learning-method.md` | **first, always** | the arc, the plan sheet, beat roles, transfer, real-system connections |
| `references/visual-completeness.md` | **first, always** | mandatory: nothing essential unexplained visually; the audit table run on the script and the screenshots |
| `references/learner-profile.md` | while planning | what to assume and what not to |
| `references/prerequisites.md` | while planning | the dependency map and the intervention ladder (assume → clause → bridge beat → companion → separate episode) |
| `references/mathematical-reasoning.md` | before the beat script and the notes | which equations get the full treatment; the eight layers; derivation steps; shapes |
| `references/math-formula-lab.md` | when a central equation is hard | adaptive depth (inline / on the stage / the lab); the Math Formula lab's six phases; visualising hard operations; the worked example on the board |
| `references/engine.md` | before editing a template | how the player works; the adapting checklist |
| `references/implementation-bridge.md` | before writing `lab.py` | the three levels, the CHECK protocol, when PyTorch is relevant |
| `references/knowledge-retention.md` | before writing the notes and cards | the companion's sections, recall questions, Anki format, size limits |
| `references/scientific-accuracy.md` | before delivery | the verification checklist, labelling simplifications, the verified reference shelf |
| `references/evaluation-guide.md` | verifying, and when running evals | technical vs. educational vs. learner evaluation; the 9-dimension rubric |
| `references/lessons.md` | before verification | pitfalls from earlier builds; what the user rejected |

Assets: `assets/player-template.html` (3D gradient descent, 30 beats: the default template and **the quality bar**; match its frame, style guide § 5). `assets/player-template-2d.html` (2D SVG stage, attention: copy its mechanics, not its look). `assets/engine/` (the shared player code, inlined between `@engine:NAME` markers; **don't edit it inside an explainer**: edit `assets/engine/*` and run `scripts/sync-engine.mjs`). `assets/formula-example/attention-formula.html` (the 2D template plus one Math Formula lab visit, beats 23–37: the reference for `FORMULA`). `assets/study-template.md`, and `assets/companion-example/gradient-descent.*`, a complete, checked companion for the 3D template. Read it before writing your first one.

Scripts: `lint.mjs`, `beats.sh`, `frame.mjs`, `probe.mjs`, `companion.mjs` (checks the companion files and cross-checks their numbers against the player), `sync-engine.mjs`, `voice.mjs`, `bundle-offline.mjs`, `series-index.mjs`. Evals: `evals/evals.json`, `evals/autograde.mjs`, `evals/selftest.mjs`.

## Workflow

### 1. Plan (think before any code)
First write the **teaching map** (`instructional-design.md` § 1): what the learner can *do* at the end, the components in dependency order, the hard parts, the misconceptions each wrong predict option will hold, the distinctions that must be on screen side by side (training vs inference, ID vs embedding…), the example ladder (intro, worked, contrast, edge, transfer) and the mastery check. Everything below is checked against it.

Then write the **plan sheet** (`learning-method.md` § 2), briefly. The core of it:
- **The phenomenon** in one sentence: what will the viewer *see happen*? ("A ball walks downhill on a loss surface using only the local slope, and the step size decides whether it crawls, bounces or explodes.")
- **The question**, concrete and about the running example. **The running example**: a real, recognisable thing (a sentence on a page, an image, a few documents, a ball on a landscape), cut to the smallest instance that shows the whole thing. Say what the viewer will *watch happen to it*, input to output (style guide § 7). **The naive attempt** and how it fails.
- **The representation and the hero.** Choose the simplest representation that accurately carries the structure (style guide § 8). That's 3D when a third axis carries a real quantity (a value as height, a data dimension, structure in space), which covers most ML topics; otherwise 2D, a grid, a graph or a timeline. Write down why. Name the hero: the one object that fills the stage, carries the key quantity as colour, and visibly moves (style guide § 5).
- **Prerequisites**: list them, classify them against the profile, and put each on the lowest sufficient rung of the ladder (`prerequisites.md`). At most 3 bridge beats. Don't re-teach what the profile assumes.
- **The maths**: the 1–3 central equations and the derivation path, with one picture per step (`mathematical-reasoning.md`). Shapes, if there are tensors. **The depth of each:** inline, decomposed on the stage, or the **Math Formula lab** for a hard central one (`math-formula-lab.md` § 1). Most explainers need 0 or 1 lab visit.
- **The key decision** for a pause-and-predict, **the knob** for the tweak, **the transfer** scenario and **the honest limit** (`learning-method.md` § 4), and **1–3 real-system connections** (§ 5).

- **The visual-completeness table** (`visual-completeness.md`): every concept, prerequisite and operation the story needs, and the beat that first *draws* it.

If the request is broad ("explain transformers"), choose the single most central phenomenon, build that one, and offer the next ones as a series. Don't squeeze a whole field into one player.

### 2. Simulate the example first
In `node -e`, implement the exact maths and print every number you plan to show. Tune until the numbers are clean and every regime (good, bouncing, diverging, slow…) is clearly visible. Pick thresholds from theory and confirm them numerically. Then write `lab.py` part 1 in NumPy (`implementation-bridge.md`). It's an independent second implementation, and its CHECK lines will catch any drift later. This is where the truth of the explainer is decided.

### 3. Write the beat script
Follow the recipe in the style guide (question → naive attempt → build the mechanism → morph to the rule → stress the knob → zoom out and recap) in 20–32 beats. For each beat: chapter, caption (with computed numbers as functions), the end-state `set`, camera, code key, and `role` when it makes a learning move (`'bridge'`, `'derive'`, `'transfer'`, `'limit'`). Put bridge beats right before the first use of their prerequisite. Show the derivation's spine one step per beat, then morph it into the formula. Include at least one `limit` or `transfer` beat when it fits the stage. Captions sound spoken, 1–2 sentences, and point at the screen. One new idea per beat. Dim the rest instead of removing it. Build the mechanism progressively and show each operation acting on real values, not as a labelled box. If an equation gets the lab, script its visit as its own run of beats after the mechanism has been seen: enter on the whole formula, one term per beat with its picture on the pad, one worked step per beat, then exit to the stage where the result works (`math-formula-lab.md` § 2). Then run the audit in `visual-completeness.md` on the script: nothing may be mentioned before it is drawn.

### 4. Build from the template
Copy `assets/player-template.html` (3D) or `assets/player-template-2d.html` (2D) to `ml-viz/<topic-slug>.html` (unless the user names a path). Follow the checklist in `engine.md` § 13: replace each [TOPIC] block, leave the `@engine` regions alone, delete overlays you don't use. Keep the colour meanings from the style guide. Every visible number must come from the simulation. Leave `dur` out to get reading time automatically.

### 5. Verify the player (seven layers; don't skip any)
Run from the project root (`S=.claude/skills/ml-explainer/scripts`):

```bash
node $S/lint.mjs ml-viz/<slug>.html
bash $S/beats.sh ml-viz/<slug>.html <scratch>/shots
bash $S/beats.sh ml-viz/<slug>.html <scratch>/phone --size 390x844
node $S/frame.mjs <scratch>/shots
```

a. **Lint:** fix every ERROR (unknown state keys, missing code keys, wrong number of tweak beats, unknown roles, page errors). Each warning names a beat: look at its screenshot and fix it, or confirm it's intended.
b. **Mechanics:** probe the interactive paths. Play into each predict beat and confirm it pauses, answer it, continue. In the tweak beat set the knob to each regime value and read the verdict:

```bash
node $S/probe.mjs ml-viz/<slug>.html --eval "await wait(400); const g=window.__gd; g.setPlaying(false); const i=g.BEATS.findIndex(b=>b.tweak); g.seek(g.starts[i]+g.BEATS[i].T+0.3); await wait(300); set('#tweak input[type=range]', 0.55); await wait(80); return text('#tres')"
```

c. **Visual:** open every `beat-NN.png` and the phone shots. Hunt for what lint can't see (`lessons.md`): labels showing through surfaces, a camera looking along the motion, unreadable KaTeX, empty or cluttered frames. Fix and re-shoot.
d. **Frame:** `frame.mjs` must PASS (on average ≥ 20% fill, ≥ 12% vivid colour, ≥ 8 change per beat; the quality bar scores 30% / 24% / 12.5). If it fails, fix the frame with a bigger hero, colour by value, a camera move or real motion, never decorative motion (`evaluation-guide.md` § 5).
e. **Truth:** read `captions.txt` against the simulation, cut any number that only recites what's on screen (style guide § 6), and run the `scientific-accuracy.md` checklist: generalisations true beyond the example, simplifications labelled, assumptions stated.
f. **Visual completeness:** re-run the `visual-completeness.md` audit against the screenshots: every caption's key nouns and verbs are visible in that beat's PNG, and the mechanism can be followed input → output from the pictures alone. Fix by adding or reordering beats.
g. **Self-review, two readers** (`instructional-design.md` § 11): read the captions and screenshots once as a technical expert and once as a first-time learner, write the answers down, and fix every "no" by improving the teaching (a decision shown, a sharper caption, a better example) before adding beats.

The desktop app's built-in browser pane has WebGL turned off, so don't use it to check 3D. Use the scripts.

### 6. Write the companion
Once the player's numbers are final: finish `lab.py` (PyTorch part if relevant; experiments: the knob's regimes and the transfer), then `<slug>.study.md` from `assets/study-template.md`, then `<slug>.anki.txt` (`knowledge-retention.md`). Every number in the notes comes from a CHECK line. Write the derivation with each step's justification. Cite only sources you're sure exist (`scientific-accuracy.md` § 5–6). Then:

```bash
node $S/companion.mjs ml-viz/<slug>
```

It must report 0 errors: the lab runs, every CHECK value is shown in the player, every decimal in the notes is computed, all sections are present, and the cards import. Also design **the concept icon**, `ml-viz/<slug>.icon.svg`: the folder icon the user sees in their library. 512×512, the library's house style: the folder tab path `M56 120a28 28 0 0 1 28-28h118l36 40h190a28 28 0 0 1 28 28v8H56z` in the topic's accent colour, the body `<rect x="40" y="140" width="432" height="290" rx="32">` in the dark gradient #1f2937 → #0b1020, and on it a drawing of the concept in the player's own colours (gradient descent: a ball stepping down contour rings; bias–variance: a straight line missing the true curve beside a wild fan). Make it read at 64 px: one idea, thick strokes, no text except an episode number. Render it with `magick -background none icon.svg -resize 256x256 icon.png` and look at it. Copy an existing `ml-viz/*.icon.svg` for the frame.

Finally, score yourself honestly on the 9-dimension rubric (`evaluation-guide.md` § 3) and fix any 0.

### 7. Deliver
**Library (automatic):** when `companion.mjs` reports 0 errors it runs `scripts/library.mjs`, which publishes the explainer to the user's library `/home/claire/Documents/ml-viz/<folder>/`: its own folder (named after the slug, or `--folder` on a first run, remembered in `.library.json`), the player and companion files, the concept icon from `ml-viz/<slug>.icon.svg` set as the folder icon, series next/prev links fixed, and the library `index.html` rebuilt with every icon. `voice.mjs` republishes after narration. Re-run `node $S/library.mjs ml-viz/<slug>.html` after any other later fix. Give the library path in the reply.

Reply with the paths, then one line per chapter saying what plays, then one line on the **prerequisite decisions** ("chain rule: bridge beat; matrix shapes: in the notes"), then the controls (orbit/zoom/pan or scroll-zoom/drag-pan with reset; hover; chapter map; space and arrow keys; C for code; T for transcript; V for narration; H or the eye button to hide the control bar; the tweak beat), what you verified, and any known rough edge. Point to the companion: what's in the notes, `python3 ml-viz/<slug>.lab.py`, and Anki's File → Import for the cards. Tell the user to open the player in their normal browser:

```bash
xdg-open /home/claire/Documents/ml-viz/<concept-folder>/<slug>.html
```

- **Narration:** once verified, run `node $S/voice.mjs ml-viz/<slug>.html --dry`, add a `say` to beats whose maths reads badly aloud, then `node $S/voice.mjs ml-viz/<slug>.html --voice am_michael` (the user's chosen voice; `engine.md` § 15). Re-run after changing any caption.
- **Offline copy:** `node $S/bundle-offline.mjs ml-viz/<slug>.html` writes `<slug>.offline.html` with Three.js, KaTeX and the fonts inlined. Check it with `probe.mjs <file> --offline`.
- **Series:** give each episode `<meta name="series" content="…">` and `<meta name="episode" content="N">`, then run `node $S/series-index.mjs ml-viz --link` (next/prev links, plus an index that also links each player's study notes and lab). A prerequisite on rung 4 is offered as episode 0 here.

## Non-negotiables
- **Real numbers only.** The surface, arrows, paths, captions, tooltips, code comments, lab and notes all come from the same simulation (`companion.mjs` checks it).
- **One running example, and it's a real thing**, from the first beat to the last, and in `lab.py` and the notes too. The viewer watches the process happen to it, every intermediate stage on screen, and new ideas return to it. An example that doesn't teach is decoration: cut it.
- **Morph, don't replace.** At least one picture-to-formula morph, with shared colours. **No formula without its origin**: the derivation's spine is in the player and the full argument is in the notes.
- **Hard central equations get the Math Formula lab; easy ones don't.** In the lab: the whole formula, then each term with what it does and why it's there, an intuition picture, a real case solved one justified step per beat, and an exit back into the mechanism. Never a lab for a trivial equation.
- **Pause-and-predict** at the key decisions (2–4 per explainer, counting the mastery check), each option with its own `why` naming the misconception, and **one tweak beat** whose verdict is computed, labelled as a real parameter or an educational knob.
- **Show the decision, not just the result.** Every algorithmic choice is drawn as candidates → criterion value on each → selection → what changed → stopping condition, in full once (`instructional-design.md` § 5). Captions say *why*, not what moved.
- **End with understanding, not with the last chapter:** a visual recap built from the stage's own objects, a new example run through the whole mechanism (`role: 'transfer'`), a reasoning question (`role: 'check'`), and the bridge to the next topic.
- **Code is synced and labelled.** The panel says whether it's pseudocode, an educational implementation or the real library (`CODE[k][2].kind`), and mechanism beats highlight the executing lines with live variables (`engine.md` § 10).
- **Keep the distinctions straight:** training vs inference, IDs vs embeddings, a model's specific behaviour vs the general rule, each analogy with its limit (`scientific-accuracy.md` § 3).
- **Look like the video, not like slides.** One hero object fills the stage, coloured by value, and every beat changes the picture. `frame.mjs` passes, through the mechanism's own motion, never through decoration.
- **Simplest accurate representation.** 3D when a third axis carries something real; otherwise 2D, a grid, a graph or a timeline, with the reason stated. Never imply a projection's true dimensionality.
- **Nothing essential stays invisible.** Every concept, connection, operation and transformation the viewer needs is drawn, its encoding stated, built up one step at a time, and never captioned before it is on screen (`visual-completeness.md`).
- **Narrate meaning, not numbers.** Captions explain what a value means; vectors, embeddings and learned parameters are highlighted, not read out. Say a number only when a calculation, comparison or lesson needs it (style guide § 6).
- **Teach what's missing, skip what's known.** Prerequisites at the lowest sufficient rung, at most 3 bridge beats, nothing the profile assumes.
- **No filler in the player:** no applications list, quiz section, overview cards, glossary or reference list. Those belong in the companion, and only in the amounts `knowledge-retention.md` allows.
- **Nothing fabricated:** no hand-typed numbers, no invented citations, no counterexample that misrepresents the theory.
- **Viewer control:** the camera can be orbited, zoomed and reset at any time, and every visible value can be hovered.
- **Single self-contained HTML file.** CDN libraries are pinned (three@0.160.0, katex@0.16.9, Google Fonts). Keep the no-WebGL fallback screen and the engine regions.
- **Respect reduced motion.** The engine doesn't autoplay and skips fades when the viewer asks for reduced motion. Don't add motion that bypasses `REDUCED`.
