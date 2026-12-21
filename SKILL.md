---
name: ml-explainer
description: >-
  Teaches a concept as a video-like animated explainer, in the style of Welch Labs, 3Blue1Brown, StatQuest,
  Reducible and Andrej Karpathy: one self-contained HTML player that takes a learner from the problem to an
  intuitive, mathematical and practical understanding. A running example solved step by step with real computed
  numbers, intuition before definitions, a Math Formula room that takes equations apart, checkpoints of several
  kinds, a live tweak, limits and misconceptions, a concept map, plus study notes, Anki cards and a lab
  reproducing every number. Best on ML, deep learning, LLMs and their maths (gradient descent, backprop,
  attention, transformers, embeddings, CNNs, PCA, k-means, tokenisation, softmax, Bayes…), also maths,
  statistics, algorithms, programming, physics and economics. Use it whenever the user wants a
  concept, algorithm, mechanism or equation explained, taught or animated, even a bare "explain X" or "like
  a 3b1b video about X". Not for charting the user's own data or building dashboards.
---

# ML Explainer

Make the video the user's favourite channels haven't uploaded yet, as an interactive HTML player. Visuals come from **Welch Labs > 3Blue1Brown > StatQuest > Reducible**; explanation comes from **Andrej Karpathy**.

**The goal is a skill that teaches, not one that animates.** Each explainer should feel like one exceptional teacher: a storyteller's intuition, a professor's precision, an engineer's practicality, Welch Labs' pictures and a maths teacher's step-by-step working. A learner who starts with little or nothing should leave knowing **why the concept exists, what it is, how it works inside, how the maths describes it, how to use it, where it fails and what it connects to**. Educational effectiveness is the first quality criterion; a beautiful frame that leaves those questions open is not done.

The method (`instructional-design.md`) in one breath: **intuition before definitions; one new idea at a time; why, what and how for every important concept; a concrete example before every abstraction, solved step by step with every intermediate result; the formula taken apart, computed, varied and its common mistake shown; the learner asked to think before each reveal; the limits said out loud; the whole tied into a map at the end.** It adapts to the subject (`subject-playbooks.md`): a sort is taught through its state, a law of physics through its diagram and units, a model through its data flow and shapes.

An explainer is **one phenomenon, taught**: a full-screen player telling one story on one stage. It is **not** a scrolling lesson page with overview, applications or quiz sections; the user rejected that format (`lessons.md`). Application, limits, checkpoints and the concept map arrive as beats of the story.

**Who it's for:** a CS student heading for AI/ML engineering (the same profile applies to non-ML subjects). Strong in Python, NumPy and PyTorch; weaker in calculus, linear algebra and probability; wants rigour and challenge (`references/learner-profile.md`). The player is the heart. Around it, the skill builds the rest of the learning arc:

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
| `references/instructional-design.md` | **first, always, before the plan sheet** | the teaching method: the teaching map and `TEACH`; why/what/how; the example ladder and rules; the decision pattern; the ten stages and six levels; narration that teaches; checkpoints and interactions; analogies with limits; the ending; concept connections; the self-review |
| `references/subject-playbooks.md` | **first, always** | what this kind of subject needs shown and asked: ML, deep learning, LLMs, maths, statistics, algorithms, programming, systems, physics, economics |
| `references/style-guide.md` | **first, always** | the channel rules, the beat recipe, colours, the frame, captions, choosing the representation (§ 8) |
| `references/learning-method.md` | **first, always** | the arc, the plan sheet, beat roles, transfer, real-system connections |
| `references/visual-completeness.md` | **first, always** | mandatory: nothing essential unexplained visually; the audit table run on the script and the screenshots |
| `references/learner-profile.md` | while planning | what to assume and what not to |
| `references/prerequisites.md` | while planning | the dependency map and the intervention ladder (assume → clause → bridge beat → companion → separate episode) |
| `references/mathematical-reasoning.md` | before the beat script and the notes | which equations get the full treatment; the eight layers; derivation steps; shapes |
| `references/math-formula-lab.md` | whenever the subject has an important formula | the nine-step formula protocol (problem → whole → symbols → relationship → numbers → animated calculation → interpretation → variation → common mistake); adaptive depth; the lab's phases; visualising hard operations |
| `references/engine.md` | before editing a template | how the player works; the adapting checklist |
| `references/implementation-bridge.md` | before writing `lab.py` | the three levels, the CHECK protocol, when PyTorch is relevant |
| `references/knowledge-retention.md` | before writing the notes and cards | the companion's sections, recall questions, Anki format, size limits |
| `references/scientific-accuracy.md` | before delivery | the verification checklist, labelling simplifications, the verified reference shelf |
| `references/evaluation-guide.md` | verifying, and when running evals | technical vs. educational vs. learner evaluation; the 9-dimension rubric |
| `references/lessons.md` | before verification | pitfalls from earlier builds; what the user rejected |

Assets: `assets/player-template.html` (3D gradient descent, 30 beats: the default template and **the quality bar**; match its frame, style guide § 5). `assets/player-template-2d.html` (2D SVG stage, attention: copy its mechanics, not its look). `assets/engine/` (the shared player code, inlined between `@engine:NAME` markers; **don't edit it inside an explainer**: edit `assets/engine/*` and run `scripts/sync-engine.mjs`). `assets/formula-example/attention-formula.html` (the 2D template plus one Math Formula lab visit, beats 23–37: the reference for `FORMULA`). `assets/study-template.md`, and `assets/companion-example/gradient-descent.*`, a complete, checked companion for the 3D template. Read it before writing your first one.

Scripts: `lint.mjs` (does the player work), `teach.mjs` (is it built to teach: the `TEACH` map, the stage order, checkpoints, the formula protocol; `--review` prints the reader's checklist), `beats.sh`, `frame.mjs`, `probe.mjs`, `companion.mjs` (checks the companion files and cross-checks their numbers against the player), `sync-engine.mjs`, `voice.mjs`, `bundle-offline.mjs`, `series-index.mjs`. Evals: `evals/evals.json`, `evals/autograde.mjs`, `evals/selftest.mjs`.

## Workflow

### 1. Plan the teaching (think before any code)
First pick the **subject playbook** (`subject-playbooks.md`) and write the **teaching map** (`instructional-design.md` § 1): what the learner can *do* at the end; the why, what and how in one sentence each; the components in dependency order; the hard parts; the misconceptions each wrong checkpoint option will hold; the distinctions that must be on screen side by side; the example ladder (intro, worked, contrast, edge, transfer); the analogy, if any, with where it breaks; what the picture simplifies; the connections backwards and forwards.

Then lay out **the path** (`instructional-design.md` § 6): which of the ten stages (hook, problem, intuition, build, example, formal, mechanism, apply, limits, consolidate) each chapter carries, which are skipped and why, and how deep each of the six levels goes. A core ML concept gets all six levels; a simple one skips stages for stated reasons. Place **3–6 checkpoints** of at least three kinds (predict, concept, numeric, apply, error, explain) before the important reveals. Everything below is checked against this map, and it goes into the player as `TEACH`.

Then write the **plan sheet** (`learning-method.md` § 2), briefly. The core of it:
- **The phenomenon** in one sentence: what will the viewer *see happen*? ("A ball walks downhill on a loss surface using only the local slope, and the step size decides whether it crawls, bounces or explodes.")
- **The question**, concrete and about the running example: a hook, never a definition. **The running example**: a real, recognisable thing (a sentence on a page, an image, a few documents, a ball on a landscape), cut to the smallest instance that shows the whole thing. Say what the viewer will *watch happen to it*, input to output (style guide § 7). **The naive attempt** and how it fails.
- **The representation and the hero.** Choose the simplest representation that accurately carries the structure (style guide § 8). That's 3D when a third axis carries a real quantity (a value as height, a data dimension, structure in space), which covers most ML topics; otherwise 2D, a grid, a graph or a timeline. Write down why. Name the hero: the one object that fills the stage, carries the key quantity as colour, and visibly moves (style guide § 5).
- **Prerequisites**: list them, classify them against the profile, and put each on the lowest sufficient rung of the ladder (`prerequisites.md`). At most 3 bridge beats. Don't re-teach what the profile assumes.
- **The maths**: the 1–3 central equations and the derivation path, with one picture per step (`mathematical-reasoning.md`). Shapes, if there are tensors. **The depth of each:** inline, decomposed on the stage, or the **Math Formula lab** for a hard central one (`math-formula-lab.md` § 1). Most explainers need 0 or 1 lab visit.
- **The key decision** for a pause-and-predict, **the knob** for the tweak, **the transfer** scenario and **the honest limit** (`learning-method.md` § 4), and **1–3 real-system connections** (§ 5).

- **The visual-completeness table** (`visual-completeness.md`): every concept, prerequisite and operation the story needs, and the beat that first *draws* it.

If the request is broad ("explain transformers"), choose the single most central phenomenon, build that one, and offer the next ones as a series. Don't squeeze a whole field into one player.

### 2. Simulate the example first
In `node -e`, implement the exact maths and print every number you plan to show. Tune until the numbers are clean and every regime (good, bouncing, diverging, slow…) is clearly visible. Pick thresholds from theory and confirm them numerically. Then write `lab.py` part 1 in NumPy (`implementation-bridge.md`). It's an independent second implementation, and its CHECK lines will catch any drift later. This is where the truth of the explainer is decided.

### 3. Write the beat script
Follow the path from the teaching map as chapters (style guide § 3: question → naive attempt → build and solve the example → the rule → stress it and its limits → one real use → consolidate) in 24–40 beats, as many as the subject needs. The first caption of each chapter says why we move on. The formal definition or formula never appears before the problem and the intuition. Every important formula follows the nine-step protocol (`math-formula-lab.md` § 0), in the lab or on the stage. Checkpoints go where the learner should think before a reveal, and the next beat shows the answer on the stage. For each beat: chapter, caption (with computed numbers as functions), the end-state `set`, camera, code key, and `role` when it makes a learning move (`'bridge'`, `'derive'`, `'analogy'`, `'misconception'`, `'apply'`, `'transfer'`, `'limit'`, `'connect'`, `'check'`). Put bridge beats right before the first use of their prerequisite. Show the derivation's spine one step per beat, then morph it into the formula. Include at least one `limit` or `transfer` beat when it fits the stage. Captions sound like a teacher talking to one student, 1–2 sentences, point at the screen, and say why, not only what moved. One new idea per beat. Dim the rest instead of removing it. Build the mechanism progressively and show each operation acting on real values, not as a labelled box. If an equation gets the lab, script its visit as its own run of beats after the mechanism has been seen: enter on the whole formula, one term per beat with its picture on the pad, one worked step per beat, then exit to the stage where the result works (`math-formula-lab.md` § 2). Then run the audit in `visual-completeness.md` on the script: nothing may be mentioned before it is drawn.

### 4. Build from the template
Copy `assets/player-template.html` (3D) or `assets/player-template-2d.html` (2D) to `ml-viz/<topic-slug>.html` (unless the user names a path). Follow the checklist in `engine.md` § 13: declare `TEACH` from the teaching map, replace each [TOPIC] block, leave the `@engine` regions alone, delete overlays you don't use. Keep the colour meanings from the style guide. Every visible number must come from the simulation. Leave `dur` out to get reading time automatically.

### 5. Verify the player (eight layers; don't skip any)
Run from the project root (`S=.claude/skills/ml-explainer/scripts`):

```bash
node $S/lint.mjs ml-viz/<slug>.html
node $S/teach.mjs ml-viz/<slug>.html
bash $S/beats.sh ml-viz/<slug>.html <scratch>/shots
bash $S/beats.sh ml-viz/<slug>.html <scratch>/phone --size 390x844
node $S/frame.mjs <scratch>/shots
```

a. **Lint:** fix every ERROR (unknown state keys, missing code keys, wrong number of tweak beats, unknown roles, page errors). Each warning names a beat: look at its screenshot and fix it, or confirm it's intended.
a2. **Teaching audit:** `teach.mjs` must report 0 errors. Its errors are design faults (no `TEACH`, a formula before the problem, a stage dropped without a reason, checkpoints without whys, an analogy without its limit); fix them in the script, not by editing `TEACH` to match. Read every warning.
b. **Mechanics:** probe the interactive paths. Play into each predict beat and confirm it pauses, answer it, continue. In the tweak beat set the knob to each regime value and read the verdict:

```bash
node $S/probe.mjs ml-viz/<slug>.html --eval "await wait(400); const g=window.__gd; g.setPlaying(false); const i=g.BEATS.findIndex(b=>b.tweak); g.seek(g.starts[i]+g.BEATS[i].T+0.3); await wait(300); set('#tweak input[type=range]', 0.55); await wait(80); return text('#tres')"
```

c. **Visual:** open every `beat-NN.png` and the phone shots. Hunt for what lint can't see (`lessons.md`): labels showing through surfaces, a camera looking along the motion, unreadable KaTeX, empty or cluttered frames. Fix and re-shoot.
d. **Frame:** `frame.mjs` must PASS (on average ≥ 20% fill, ≥ 12% vivid colour, ≥ 8 change per beat; the quality bar scores 30% / 24% / 12.5). If it fails, fix the frame with a bigger hero, colour by value, a camera move or real motion, never decorative motion (`evaluation-guide.md` § 5).
e. **Truth:** read `captions.txt` against the simulation, cut any number that only recites what's on screen (style guide § 6), and run the `scientific-accuracy.md` checklist: generalisations true beyond the example, simplifications labelled, assumptions stated.
f. **Visual completeness:** re-run the `visual-completeness.md` audit against the screenshots: every caption's key nouns and verbs are visible in that beat's PNG, and the mechanism can be followed input → output from the pictures alone. Fix by adding or reordering beats.
g. **Self-review, two readers** (`instructional-design.md` § 11): run `teach.mjs --review`, read the captions and screenshots once as a technical expert and once as a first-time learner, answer the teaching checklist (`evaluation-guide.md` § 3) in writing, and fix every "no" by improving the teaching (a decision shown, a sharper caption, a better example) before adding beats. If it still leans on a definition, a static diagram, an analogy without its limit or an unexplained formula, it isn't done.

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
- **Teach, don't display.** Problem before solution, intuition before definition, why/what/how for every important concept, one new idea per beat. The teaching map is declared as `TEACH` and `teach.mjs` passes.
- **The learner thinks before the reveal.** 3–6 checkpoints in at least three kinds, spread through the story, every option with its why; the last one a mastery check that needs reasoning.
- **Limits and misconceptions are shown, not listed.** At least one wrong belief runs on the example and fails; the concept's honest limit is on the stage.
- **Real numbers only.** The surface, arrows, paths, captions, tooltips, code comments, lab and notes all come from the same simulation (`companion.mjs` checks it).
- **One running example, and it's a real thing**, from the first beat to the last, and in `lab.py` and the notes too. The viewer watches the process happen to it, every intermediate stage on screen, and new ideas return to it. An example that doesn't teach is decoration: cut it.
- **Morph, don't replace.** At least one picture-to-formula morph, with shared colours. **No formula without its origin**: the derivation's spine is in the player and the full argument is in the notes.
- **Every important formula follows the protocol** (`math-formula-lab.md` § 0): the problem, the whole formula, each symbol (meaning, role, value, units, effect of changing it), why they combine this way, real numbers, the calculation animated with the picture, the result interpreted, one variation, one common mistake. Hard central equations get the Math Formula lab for it; small ones stay inline.
- **One tweak beat** whose verdict is computed, labelled as a real parameter or an educational knob: the learner's experiment.
- **Show the decision, not just the result.** Every algorithmic choice is drawn as candidates → criterion value on each → selection → what changed → stopping condition, in full once (`instructional-design.md` § 5). Captions say *why*, not what moved.
- **End with understanding, not with the last chapter:** a visual recap built from the stage's own objects, the concept map (`role: 'connect'`), a new example run through the whole mechanism (`role: 'transfer'`), a reasoning question (`role: 'check'`), and the bridge to the next topic.
- **Analogies carry their limit.** What it represents, what maps onto what, where it breaks and what really happens, on screen (`role: 'analogy'`, `TEACH.analogy`). It never replaces the real explanation.
- **Code is synced and labelled.** The panel says whether it's pseudocode, an educational implementation or the real library (`CODE[k][2].kind`), and mechanism beats highlight the executing lines with live variables (`engine.md` § 10).
- **Keep the distinctions straight:** training vs inference, IDs vs embeddings, a model's specific behaviour vs the general rule, each analogy with its limit (`scientific-accuracy.md` § 3).
- **Look like the video, not like slides.** One hero object fills the stage, coloured by value, and every beat changes the picture. `frame.mjs` passes, through the mechanism's own motion, never through decoration.
- **Simplest accurate representation.** 3D when a third axis carries something real; otherwise 2D, a grid, a graph or a timeline, with the reason stated. Never imply a projection's true dimensionality.
- **Nothing essential stays invisible.** Every concept, connection, operation and transformation the viewer needs is drawn, its encoding stated, built up one step at a time, and never captioned before it is on screen (`visual-completeness.md`).
- **Narrate meaning, not numbers.** Captions explain what a value means; vectors, embeddings and learned parameters are highlighted, not read out. Say a number only when a calculation, comparison or lesson needs it (style guide § 6).
- **Teach what's missing, skip what's known.** Prerequisites at the lowest sufficient rung, at most 3 bridge beats, nothing the profile assumes.
- **No filler in the player:** no applications list, quiz section, overview cards, glossary or reference list (one real application shown working is a beat, not filler). Those belong in the companion, and only in the amounts `knowledge-retention.md` allows.
- **Nothing fabricated:** no hand-typed numbers, no invented citations, no counterexample that misrepresents the theory.
- **Viewer control:** the camera can be orbited, zoomed and reset at any time, and every visible value can be hovered.
- **Single self-contained HTML file.** CDN libraries are pinned (three@0.160.0, katex@0.16.9, Google Fonts). Keep the no-WebGL fallback screen and the engine regions.
- **Respect reduced motion.** The engine doesn't autoplay and skips fades when the viewer asks for reduced motion. Don't add motion that bypasses `REDUCED`.
