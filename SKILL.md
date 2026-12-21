---
name: ml-explainer
description: >-
  Teaches an idea as a video-like animated explainer in the style of 3Blue1Brown, Welch Labs, StatQuest and
  Andrej Karpathy: an HTML player with a running example, real computed numbers, checkpoints and a live tweak,
  plus study notes, Anki cards and a lab. Load it BEFORE answering whenever the user asks to understand a concept,
  algorithm, mechanism or equation: "explain X", "how does X work", "why does X…", "I never understood X",
  "visualise / animate X", "quick explainer", "like 3b1b". A bare "explain X" counts, since this user learns from
  explainers and not from chat answers. Covers ML, deep learning, LLMs and their maths first, also maths,
  statistics, algorithms, programming, physics laws and economics; for these prefer it to the visualize skill,
  which is for physical objects, machines and devices. Also use it to review, quiz the user on, or import results
  from an explainer. Not when the user asks for a short text answer, or for fixing code, charting their own data,
  dashboards or architecture diagrams.
---

# ML Explainer

Make the video the user's favourite channels haven't uploaded yet, as an interactive HTML player. Visuals come from **Welch Labs > 3Blue1Brown > StatQuest > Reducible**; explanation comes from **Andrej Karpathy**.

**The goal is to teach, not to animate.** A learner who starts with little should leave knowing why the concept exists, what it is, how it works inside, how the maths describes it, how to use it, where it fails and what it connects to. An explainer is **one phenomenon, taught**: a full-screen player telling one story on one stage. It is **not** a scrolling lesson page with overview, applications or quiz sections; the user rejected that (`lessons.md`).

**Who it's for:** a CS student heading for AI/ML engineering. Strong in Python, NumPy and PyTorch; weaker in calculus, linear algebra and probability; wants rigour and challenge.

## Pick the mode

| The user wants | Mode |
|---|---|
| a concept, algorithm or equation taught | **Full**: steps 0–7 |
| one small question answered, or "short" / "quick" | **Quick**: `instructional-design.md` § 16. Same steps, 6–12 beats, no companion |
| to review, be quizzed, "what's due", or to import results | **Review**: the section below. Builds nothing |

A full build writes four files with one stem in `ml-viz/`: the player `<slug>.html` (always), and, unless the user wants only the animation, `<slug>.study.md` (full derivation, recall, sources), `<slug>.lab.py` (NumPy, and PyTorch when relevant, reproducing every number; `companion.mjs` turns it into `<slug>.practice.py` with blanks to fill in) and `<slug>.anki.txt`.

## What to read

**Always, before planning:** `references/instructional-design.md` (the plan, the ten stages, examples, narration, checkpoints, roles, transfer) and `references/style-guide.md` (channel rules, colours, the frame, captions, the running example, the representation, visual completeness).

**When the step needs it:**

| Read | At |
|---|---|
| `subject-playbooks.md`: only this subject's section | planning |
| `learner-profile.md`, `prerequisites.md` | planning, to decide what to assume and what gets a bridge beat |
| `mathematical-reasoning.md` | there is a central equation to derive |
| `math-formula-lab.md` | an important formula: the nine-step protocol, and the lab for a hard one |
| `engine.md` | before editing a template |
| `implementation-bridge.md` | before writing `lab.py` |
| `knowledge-retention.md` | before writing the notes and cards |
| `lessons.md`, `scientific-accuracy.md`, `evaluation-guide.md` | verifying |

**Templates:** `assets/player-template.html` (3D gradient descent: the default and **the quality bar**), `assets/player-template-2d.html` (2D SVG: copy its mechanics, not its look), `assets/formula-example/attention-formula.html` (a Math Formula lab visit), `assets/study-template.md`, `assets/companion-example/` (a complete companion; read it before your first). Shared player code is in `assets/engine/`: never edit it inside an explainer, edit it there and run `sync-engine.mjs`.

## Workflow

Run commands from the project root with `S=.claude/skills/ml-explainer/scripts`.

### 0. Look at what the learner already showed
`node $S/review.mjs import` (picks up saved results from ~/Downloads), then `node $S/review.mjs profile`. A weak objective this topic builds on gets a bridge beat and a checkpoint; a weak question kind gets one more of that kind. No results yet: go on.

### 1. Plan the teaching, before any code
Write the plan (`instructional-design.md` § 1). The parts that decide the result: the phenomenon in one sentence (what will the viewer *see happen*?); 3–5 objectives, each with the checkpoint that tests it; the smallest real running example; the naive attempt and how it fails; the hero object and why this representation; the misconceptions; which stages are skipped and why.

If the request is broad ("explain transformers"), build the single most central phenomenon and offer the rest as a series.

### 2. Simulate the example first
In `node -e`, implement the exact maths and print every number you plan to show. Tune until the numbers are clean and every regime (good, bouncing, diverging…) is visible; take thresholds from theory and confirm them. Then write `lab.py` part 1 in NumPy: an independent second implementation whose CHECK lines catch drift.

### 3. Write the beat script
24–40 beats following the recipe (`style-guide.md` § 3). Per beat: chapter, caption (computed numbers as functions), end-state `set`, camera, code key, `role`, and `tests` on checkpoints.
- One new idea per beat, 1–2 sentences, saying why and not only what moved. Each chapter's first caption says why we move on.
- The formula never comes before the problem and the intuition. Each important one follows the nine-step protocol; a lab visit is its own run of beats after the mechanism has been seen.
- Bridge beats sit right before the first use of their prerequisite. The derivation's spine is one step per beat, then morphs into the formula.
- Checkpoints come before the reveals, and the next beat shows the answer on the stage.
- Run the audit in `style-guide.md` § 9: nothing is mentioned before it is drawn.

### 4. Build from the template
Copy the 3D or 2D template to `ml-viz/<slug>.html` and follow the checklist in `engine.md` § 13. Leave `dur` out to get reading time automatically.

### 5. Verify the player
```bash
node $S/lint.mjs ml-viz/<slug>.html
node $S/teach.mjs ml-viz/<slug>.html
bash $S/beats.sh ml-viz/<slug>.html <scratch>/shots
bash $S/beats.sh ml-viz/<slug>.html <scratch>/phone --size 390x844
node $S/frame.mjs <scratch>/shots
```
Don't skip any of these:
1. **Lint:** 0 errors. Each warning names a beat: look at its screenshot, then fix it or confirm it's intended.
2. **Teaching:** `teach.mjs` 0 errors. They are design faults: fix the script, don't edit `TEACH` to match.
3. **Mechanics:** with `probe.mjs --eval`, play into each checkpoint (it pauses, answers, continues) and set the tweak knob to each regime and read the verdict (example in `engine.md` § 12).
4. **Visual:** open every `beat-NN.png` and the phone shots. Hunt for what lint can't see (`lessons.md`): labels through surfaces, a camera looking along the motion, empty or cluttered frames. Re-run the § 9 audit: the mechanism can be followed input → output from the pictures alone.
5. **Frame:** `frame.mjs` passes (fill ≥ 20%, vivid colour ≥ 12%, change ≥ 8). Fix it with a bigger hero, colour by value, a camera move or real motion, never decoration.
6. **Truth:** `captions.txt` against the simulation and the `scientific-accuracy.md` checklist: true beyond the example, simplifications labelled, assumptions stated.
7. **Two readers:** `teach.mjs --review`, once as an expert and once as a first-time learner (`instructional-design.md` § 11). Answer in writing and fix every "no" by improving the teaching before adding beats.

The desktop app's browser pane has no WebGL: check 3D with the scripts.

### 6. Write the companion
Finish `lab.py` (PyTorch if relevant, the knob's regimes, the transfer) and mark its 3–8 key lines with `#? hint` for the practice version (`implementation-bridge.md` § 7). Then the notes from `assets/study-template.md`, then the cards. Every number in the notes comes from a CHECK line; cite only sources you're sure exist.

Design **the concept icon** `ml-viz/<slug>.icon.svg`: copy the frame of an existing one (512×512, folder tab in the accent colour, dark gradient body), and draw the concept in the player's colours. One idea, thick strokes, no text except an episode number. Render it with `magick -background none icon.svg -resize 256x256 icon.png` and look at it at 64 px.

```bash
node $S/companion.mjs ml-viz/<slug>
```
0 errors, then score the 9-dimension rubric honestly (`evaluation-guide.md` § 3) and fix any 0.

### 7. Deliver
- **Library:** `companion.mjs` publishes to the user's library `~/Documents/ml-viz/<folder>/` when it passes (its own folder, the icon, a player bundled to work offline, series links, the index). After any later fix, or for a quick explainer, run `node $S/library.mjs ml-viz/<slug>.html`.
- **Narration:** `node $S/voice.mjs ml-viz/<slug>.html --dry`, add `say` where maths reads badly aloud, then `--voice am_michael` (the user's chosen voice). Re-run after changing any caption.
- **Series:** `<meta name="series">` and `<meta name="episode">` in each player, then `node $S/series-index.mjs ml-viz --link`.
- **Reply:** the library path; one line per chapter on what plays; the representation and why; the prerequisite decisions; the controls (← → step, space, drag/scroll, C code, T transcript, V voice, P answers, H hide bar); what you verified and any rough edge; the notes, `practice.py`, and Anki's File → Import. Say that pressing P at the end and saving the results file lets the next explainer and the reviews use them. Open it in a normal browser:

```bash
xdg-open ~/Documents/ml-viz/<folder>/<slug>.html
```

## Review mode
Reviews are due 1, 7 and 14 days after the first viewing. This is a conversation, not a page.
1. `review.mjs import`, then `review.mjs due`. If the user named a topic, take that one.
2. `review.mjs quiz <slug>` prints the questions, weakest first, **with answers for you only**. Ask **one at a time** and wait. Never show an answer before they try.
3. Grade each reply 2 (right, with the reason), 1 (partly) or 0. Say what was right, then what was missing. For a 0 or 1, ask one smaller question that leads there before explaining, and point to the chapter to rewatch.
4. `review.mjs record <slug> 1:2,4:0,…`. Tell them the next date, and suggest the practice lab if the misses were computational.

Results are personal: they live in the library's `.progress/`, never in the project repository.

## Non-negotiables
- **Real numbers only.** Surface, paths, captions, tooltips, code comments, lab and notes all come from the same simulation. Nothing fabricated: no typed-in numbers, invented citations or misleading counterexamples.
- **One running example, a real thing**, from the first beat to the last, in the lab and notes too, with every intermediate stage on screen.
- **The learner thinks before the reveal.** 3–6 checkpoints of at least three kinds; every option has its why; every objective is tested; the last needs reasoning.
- **Show the decision:** candidates → criterion → selection → what changed → stopping condition, in full once.
- **No formula without its origin.** At least one picture-to-formula morph with shared colours; the full argument is in the notes.
- **Limits and misconceptions are run on the example and fail.** An analogy says where it breaks. Distinctions stay straight (training vs inference, IDs vs embeddings, one model vs the general rule).
- **One tweak beat** with a computed verdict, labelled as a real parameter or an educational knob.
- **Nothing essential stays invisible**, and nothing is captioned before it is on screen.
- **Look like the video, not like slides.** One hero fills the stage, coloured by value; every beat changes the picture. 3D only when the third axis carries something real.
- **Narrate meaning, not numbers.** Say a number only when a calculation, comparison or lesson needs it.
- **Code is synced and labelled** as pseudocode, educational or the real library (`engine.md` § 10).
- **End with understanding:** visual recap, concept map (`connect`), a new example (`transfer`), a reasoning question (`check`), the bridge to the next topic.
- **Viewer control and reduced motion:** the camera can always be moved and reset, every value hovered, and no motion bypasses `REDUCED`. One self-contained HTML file, CDN versions pinned (three@0.160.0, katex@0.16.9), no-WebGL fallback kept.
