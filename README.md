# ml-explainer

A Claude Code skill that makes **video-like, interactive explainers** for machine learning ideas, in the style of Welch Labs, 3Blue1Brown, StatQuest, Reducible and Andrej Karpathy.

Ask *"explain gradient descent"* and you get a single HTML file that plays like a video. It follows one phenomenon on one stage, with captions, a running example and real computed numbers. Labels morph from the picture into the formula. You can orbit and zoom the 3D at any time, answer pause-and-predict questions, try a live "your turn" tweak, hover for exact values, jump around with a chapter map, and open a NumPy code panel.

Next to the player come three small companion files: **study notes** (the full derivation, symbols and shapes, misconceptions, a transfer scenario, real-system connections, active-recall questions, a revision schedule and sources), a **lab** (NumPy, then PyTorch where the topic lives there, reproducing every number on screen), and **Anki cards** that import as-is. A checker makes sure the player, lab and notes all show the same numbers.

**See it → understand it → derive it → implement it → experiment with it → apply it → remember it.** The player stays the heart; everything else exists to make it stick.

![The loss landscape](docs/screenshots/03-loss-landscape.png)

## Install

Clone into your personal skills folder to use it in every project:

```bash
git clone https://github.com/shnefix/ml-explainer.git ~/.claude/skills/ml-explainer
```

Or clone into a single project's `.claude/skills/` folder.

## Use

```
/ml-explainer attention in transformers
```

You can also just ask: "explain backpropagation", "visualise how k-means works", "make a Welch Labs style animation of PCA". Output goes to `ml-viz/<topic>.html`, with `<topic>.study.md`, `<topic>.lab.py` and `<topic>.anki.txt` next to it (say "just the animation" to skip those). Open the player in a normal browser (3D explainers need WebGL):

```bash
xdg-open ml-viz/<topic>.html
```

## What's inside

| Path | What it is |
|---|---|
| `SKILL.md` | The workflow: plan (phenomenon, prerequisites, maths, transfer), simulate, write the beat script, build, verify, write the companion, deliver |
| `references/learner-profile.md` | Who the explainers are for (strong code, weaker maths) and what to assume. Edit it to retarget the skill |
| `references/instructional-design.md` | How to teach: the plan, the ten stages, examples, narration, checkpoints, analogies, beat roles, transfer, quick mode |
| `references/subject-playbooks.md`, `references/math-formula-lab.md` | What each kind of subject needs, and how an important formula is taken apart |
| `references/prerequisites.md` | Finding a topic's prerequisites and the smallest intervention for each: assume, a clause, a bridge beat, the notes, or a separate episode |
| `references/mathematical-reasoning.md` | Which equations get the full treatment, and its eight layers (meaning, origin, derivation, numbers, geometry, shapes, parameters, limits) |
| `references/implementation-bridge.md` | Picture → NumPy → PyTorch: the lab file, the CHECK protocol that keeps numbers consistent, when PyTorch is relevant |
| `references/knowledge-retention.md` | The study notes' sections, active-recall questions, the Anki format, the revision schedule, size limits |
| `references/scientific-accuracy.md` | The verification checklist, labelling simplifications and projections, and a shelf of verified references (no invented citations) |
| `references/evaluation-guide.md` | Technical vs. educational vs. learner-outcome evaluation, and the 9-dimension rubric |
| `references/style-guide.md` | Each channel's techniques as rules, the 6-chapter beat recipe, colour meanings, the frame rules (what makes it look like the video), caption style, choosing the stage, and the visual-completeness audit |
| `references/engine.md` | How the player works: beats, state, cameras, morph, predict, tweak, picking, both stages, engine regions |
| `references/lessons.md` | Pitfalls caught while building, so they aren't repeated |
| `assets/player-template.html` | A complete, verified 3D explainer (gradient descent): the default template and the quality bar |
| `assets/player-template-2d.html` | A complete, verified 2D explainer (attention) on an SVG stage with zoom and pan, only for topics where a third axis would add nothing |
| `assets/engine/` | The shared player code, inlined into every explainer between `@engine` markers |
| `assets/study-template.md` | The skeleton of the study notes |
| `assets/companion-example/` | A complete, checked companion for the gradient-descent template: notes, lab (NumPy + PyTorch) and 12 Anki cards |
| `scripts/lint.mjs` | Automatic checks: state keys, beat counts, caption length and timing, hand-typed numbers, label overlap/clipping/fading, cards over captions, at desktop and phone sizes |
| `scripts/frame.mjs` | Scores the beat screenshots against the quality bar: how much of the stage is filled, how much is in vivid colour, and how much the picture changes per beat. Names the thin, grey and static beats |
| `scripts/beats.sh`, `scripts/probe.mjs` | Headless-Chromium checks: screenshot every beat in one browser, dump captions, drive interactions (`--offline`, `--reduced-motion`) |
| `scripts/companion.mjs` | Checks the companion: the lab runs, every number it computes is shown in the player, every decimal in the notes is computed, the sections are present, the cards import into Anki |
| `scripts/teach.mjs` | Audits the teaching: stage order, every objective tested, checkpoint kinds, analogies with their limit |
| `scripts/review.mjs` | Imports saved answers, finds weak spots, schedules reviews on days 1, 7 and 14 |
| `scripts/practice.mjs` | Turns the lab into a version with blanks to fill in |
| `scripts/library.mjs` | Publishes to a local library, one folder per concept, with offline players |
| `scripts/sync-engine.mjs` | Copies engine fixes from `assets/engine/` into the templates and older explainers |
| `scripts/voice.mjs` | Bakes a spoken narration (Kokoro, local) into an explainer, one clip per beat |
| `scripts/bundle-offline.mjs` | Inlines Three.js, KaTeX and fonts so an explainer works with no internet |
| `scripts/series-index.mjs` | Links the episodes of a series (next-episode button) and writes an index page |
| `evals/` | 10 test prompts across maths, statistics, ML, deep learning, vision, programming and prerequisite handling; trigger queries with a runner (`trigger.mjs`); an autograder that keeps technical checks, automatic educational checks and the review rubric apart; `selftest.mjs`, which proves the checkers catch broken files |

## Review what you learned

Answers are saved in your browser as you watch. Press **P** in the player, choose "Save results file", then ask Claude *"quiz me on gradient descent"* or *"what's due for review?"*. Results are kept in `~/Documents/ml-viz/.progress/` (`ML_VIZ_LIBRARY` changes the library folder), on your computer only. The next explainer is planned around what you missed.

For a small question, ask for a quick one: *"quick explainer: what does softmax temperature do?"* gives 6–12 beats and no companion files.

## Offline copies and series

```bash
node .claude/skills/ml-explainer/scripts/bundle-offline.mjs ml-viz/attention.html
```

```bash
node .claude/skills/ml-explainer/scripts/series-index.mjs ml-viz --link
```

The first writes `attention.offline.html` (about 1 MB; 2.5 MB with Three.js). The second reads `<meta name="series">` / `<meta name="episode">` tags, adds next/previous links and writes `ml-viz/index.html`.

## The test build: gradient descent

These screenshots come from the template, rendered in headless Chromium by `scripts/beats.sh`. The explainer has 30 beats in 6 chapters and runs about 5 minutes. Every number on screen is computed by the page's own simulation. The full caption script, with its computed values, is in [`docs/captions.txt`](docs/captions.txt).

### 1 · The question
Three points and a bad line. The pink misses become the loss.

![The question](docs/screenshots/01-question.png)

### 2 · Try everything
Grid search: every dot is one (w, b) pair, coloured by loss. Then the cost table shows why it can't scale.

![Grid search](docs/screenshots/02-grid-search.png)

### 3 · The landscape
The dots rise into the loss surface. Two slices through the ball give the two slopes. The arithmetic is shown once, StatQuest-style. The slopes combine head to tail into the gradient, and the video pauses for a prediction.

| | |
|---|---|
| ![Slice along w](docs/screenshots/04-slice-w.png) | ![Slice along b](docs/screenshots/05-slice-b.png) |
| ![Arithmetic](docs/screenshots/06-arithmetic.png) | ![Gradient](docs/screenshots/07-gradient.png) |

![Pause and predict](docs/screenshots/08-predict.png)

The ball then walks downhill, and the steps shrink on their own:

![Descent](docs/screenshots/10-descent.png)

### 4 · The rule
The slope labels fly off the arrows into the update rule, keeping their colours (mid-morph shown):

![Morph into the update rule](docs/screenshots/09-morph-to-rule.png)

### 5 · Step size
η = 0.9 overshoots, η = 1.2 explodes, η = 0.02 crawls. Then it's your turn with a learning-rate slider.

| | |
|---|---|
| ![Overshoot](docs/screenshots/11-overshoot.png) | ![Diverge](docs/screenshots/12-diverge.png) |
| ![Too small](docs/screenshots/13-too-small.png) | ![Your turn](docs/screenshots/14-your-turn.png) |

### 6 · Zoom out
In practice the loss curve is all you ever see. Then a recap.

| | |
|---|---|
| ![Loss curve](docs/screenshots/15-loss-curve.png) | ![Recap](docs/screenshots/16-recap.png) |

### Phone layout

<img src="docs/screenshots/17-phone.png" width="300" alt="Phone layout">

## Verified

- No page errors in headless Chromium (SwiftShader WebGL) at desktop and phone sizes.
- Predict beats pause and wait for an answer, and continue afterwards.
- Tweak-beat verdicts match theory: smooth below η = 0.5, bouncing between 0.5 and 1.0, blowing up above 1.0.
- Every caption number comes from the simulation (10.92 → 3.00 in the first step, minimum 0.50, divergence 10.9 → 14.3 → 25.1 → 47.8).
- `scripts/frame.mjs` scores the 3D template at 30% fill, 24% colour and 12.5 change per beat; the bar is set at 20% / 12% / 8.
- `scripts/companion.mjs` passes the example companion against the 3D template: 54 CHECK lines, all 26 player-scoped values shown in the player, every decimal in the notes computed, PyTorch matching NumPy, 12 importable cards. `evals/selftest.mjs` confirms each kind of breakage (a hand-edited number, a value the player doesn't show, `$…$` in a card, a missing section, a crashing lab…) fails for the right reason.
- `scripts/lint.mjs` reports no errors on either template. The 2D template has no warnings; the 3D one keeps a few minor ones (axis labels cut off at the screen edge in close-up shots, mostly on phones). `evals/autograde.mjs` passes every automatic check on both, and fails the rejected v1 page on all of them.
