# Learning method: how one explainer turns into durable understanding

**See it → Understand it → Derive it → Implement it → Experiment with it → Apply it → Remember it.**

The player is the heart of the method and stays one phenomenon on one stage. The other stages of the arc are given just enough room to work, and most of that room is **outside** the player, in companion files that sit next to it. This file says which stage lives where and how to plan them together. The detailed rules are in the references it points to.

## Contents
1. The arc and where each stage lives
2. The plan sheet (write this before any code)
3. Beat roles: tagging the learning moves inside the player
4. Transfer: does it work beyond the running example?
5. Engineering and research connections
6. What never goes into the player

---

## 1. The arc and where each stage lives

| Stage | Question it answers | Lives in | Rules |
|---|---|---|---|
| **See** | What happens? | Player: the hero, the motion, the camera | `style-guide.md` |
| **Understand** | Why does it happen? | Player: the naive attempt, the mechanism beats, pause-and-predict | `style-guide.md` § 3 |
| *(bridge)* | What do I need to know first? | Player: 0–3 bridge beats on the running example; or the companion; or a separate episode | `prerequisites.md` |
| **Derive** | Where does the equation come from? | Player: derivation beats + the morph into the formula. Companion: the full derivation with every step justified | `mathematical-reasoning.md` |
| **Implement** | How does it become code? | Player: the 4–8 line NumPy panel. Companion: `<slug>.lab.py`, NumPy then PyTorch, checked against the player's numbers | `implementation-bridge.md` |
| **Experiment** | What if I change something? | Player: the tweak beat (computed verdict). Lab: the experiments section | `engine.md` § 7, `implementation-bridge.md` |
| **Apply** | Does it hold elsewhere? When does it fail? | Player: a transfer or limit beat where it fits. Companion: transfer scenario with computed numbers | § 4 below |
| **Remember** | Will I still have it in a week? | Companion: `<slug>.study.md` (recall, misconceptions, schedule) and `<slug>.anki.txt` | `knowledge-retention.md` |

Accuracy runs through all of it (`scientific-accuracy.md`), and evaluation checks all of it (`evaluation-guide.md`).

**Outputs for one topic** (all in the output folder, same stem):

```
ml-viz/<slug>.html         the player (always)
ml-viz/<slug>.study.md     the study companion (default on; skip only if the user says so)
ml-viz/<slug>.lab.py       NumPy (+ PyTorch when relevant) lab that reproduces the player's numbers
ml-viz/<slug>.anki.txt     6–15 Anki cards, importable as-is
```

The companion is on by default because the learner asked for retention and implementation. It's cheap to skip: if the user asks for "just the animation", build only the player.

## 2. The plan sheet

Before any code, write this sheet down, briefly. It extends the phenomenon sheet in `SKILL.md` step 1. It takes five minutes and decides the whole explainer.

```
Phenomenon:      one sentence: what the viewer SEES happen
Question:        the concrete opening question
Running example: the real thing (a sentence, a page, an image, documents…) and the smallest instance of it (exact values);
                 what the viewer watches happen to it (style-guide § 7)
Naive attempt:   and how it fails, with a number
Subject:         the playbook (subject-playbooks.md) and what it says to prioritise
Topic type:      linear algebra / calculus / probability / statistics / optimisation /
                 neural nets / vision / NLP / systems / algorithms / physics   (style-guide § 8)
Stages:          the chapters, and which of the ten stages each carries; what is skipped and why
                 (instructional-design.md § 6). This is TEACH.stages
Checkpoints:     3–6, their kinds (predict / concept / numeric / apply / error / explain) and their beats
Representation:  3D / 2D / matrix-grid / graph / timeline, and WHY that one
Hero:            the object that fills the stage and carries the key quantity

Prerequisites:   each one → assume / inline clause / bridge beat / companion / separate episode
                 (prerequisites.md § 3: one line of reason each)
Central equation(s): which ones get the full treatment (mathematical-reasoning.md § 1), and each one's depth:
                 inline / decompose on the stage / Math Formula lab (math-formula-lab.md § 1)
Derivation path: the 3–6 steps from picture to equation, and which beat shows each
Shapes:          every tensor in the example with its shape, if the topic has matrices
Levels of code:  NumPy panel keys; lab.py sections; PyTorch: yes/no and why
Transfer:        the changed scenario and what it shows (§ 4)
Limit/failure:   the honest failure case, if the concept has one
Real systems:    1–3 connections that explain why this matters (§ 5)
Simplifications: what the picture simplifies or projects (scientific-accuracy.md § 3)
```

Keep the sheet in your scratch notes. It is also the outline of the study companion.

## 3. Beat roles

A beat may carry an optional `role` that names the learning move it makes. The engine ignores it. Lint checks the value, and `evals/autograde.mjs` and the companion checker read it.

| `role` | The beat… |
|---|---|
| `'bridge'` | teaches a prerequisite in context, on the running example (`prerequisites.md` § 4) |
| `'derive'` | shows one step of the derivation: an arithmetic line, a chain-rule link, the curvature fact |
| `'transfer'` | changes an essential aspect of the example and shows the mechanism behave differently, or the same, for a stated reason |
| `'limit'` | shows a failure, a counterexample or where an assumption breaks |
| `'check'` | the mastery check at the end: a checkpoint that needs reasoning about the mechanism on a new case, not recall (`instructional-design.md` § 10) |
| `'analogy'` | introduces an analogy; `TEACH.analogy` holds what it maps and where it breaks, and a caption within a few beats says the breaking point (`instructional-design.md` § 9) |
| `'apply'` | shows one real use working on the stage: real code running, a real dataset, a problem solved (the apply stage) |
| `'misconception'` | runs a common wrong belief on the example and lets it fail |
| `'connect'` | draws the concept map: what this idea needed, what it leads to (`instructional-design.md` § 12) |

```js
{ ch: 2, set: { sliceWOp: 1, cam: V.sliceW }, role: 'bridge', cap: () => `Freeze b and vary only w…` },
```

Roles, with the stage of each chapter in `TEACH.stages`, are what `scripts/teach.mjs` reads to audit the teaching design. Roles make the learning design visible to the checks without changing the player. Don't tag a beat that doesn't do the job. The rubric grades what the beat actually does, not its tag.

## 4. Transfer

A learner can follow one example perfectly without grasping the general principle. Transfer separates four levels:

1. understands **this example**,
2. understands **the mechanism**,
3. knows **when it applies**,
4. recognises **when it behaves differently or fails**.

**Every explainer gets at least one transfer scenario and, if the concept has one, one honest limit.** Choose the scenario by changing the one thing the mechanism depends on most:

| Topic | Change | What it shows |
|---|---|---|
| Gradient descent | convex bowl → a 1-D or 2-D non-convex function | the rule is local: different starts reach different minima |
| Attention | change one token's key (or the sentence) | the weights move because the dot products move, not because of word identity |
| CNN | move the pattern | the feature map's peak moves with it (equivariance). Pooling then buys a little invariance |
| PCA | uncorrelated → correlated variables; or a curved (non-linear) cloud | PC1 follows covariance; a curve breaks the linear picture |
| Bayesian inference | change the prior | the same evidence gives a different posterior. Strong data overwhelms the prior |
| SVM | move a point inside the margin; make the data non-separable | only support vectors matter; soft margin / kernels |
| Backprop | change an activation (sigmoid → ReLU), or deepen the chain | gradients shrink or die multiplicatively |
| k-means | a different initialisation; elongated clusters | local minima; the spherical-cluster assumption |

**Where it goes:**
- **In the player** when it's visual and cheap on the same stage: the CNN stroke moving, a new attention sentence, a second start point on the same surface. Tag it `role: 'transfer'`. It usually sits in chapter 5 (stress it) or chapter 6 (zoom out).
- **In the companion** when it needs a different stage (a non-convex surface next to a convex bowl). Give it real numbers computed in `lab.py` and a "predict first" prompt.

**Never manufacture a counterexample** that misrepresents the theory. Every changed scenario says *why* the result changes, in terms of the mechanism, and its numbers come from running it.

## 5. Engineering and research connections

The zoom-out chapter already pulls back to real scale. Use it, and the companion's "In real systems" section, to answer the questions an engineer would ask. Answer only the ones that help explain why the topic matters:

- **Where is it used** in actual architectures? (attention → every transformer block; convolution → the stem of a ResNet)
- **Why do engineers choose it** over the alternative? (the naive attempt, at scale)
- **How is it implemented in practice?** (the framework call, the default hyperparameters, what's fused or approximated)
- **What breaks at scale?** (O(n²) attention memory; exploding gradients in deep nets; ANN recall vs. exact search)
- **How is it evaluated?** (loss curves, recall@k, held-out accuracy, calibration)
- **What does it connect to next?** (SGD → momentum → Adam; dot product → cosine → vector search → RAG)

Examples of a good connection set (pick 1–3, not all):

| Topic | Connections that earn their place |
|---|---|
| Embeddings | cosine similarity → vector search → approximate nearest neighbours (HNSW) → RAG retrieval, and why embedding quality caps RAG quality |
| Attention | one head → multi-head → the n² cost → what FlashAttention-style kernels change |
| Gradient descent | full-batch → SGD minibatches → momentum and Adam → learning-rate schedules and warm-up |
| CNNs | stride, padding and output-size arithmetic → pooling → feature hierarchies in a ResNet |

**Avoid** a tour of every related technology. One connection explained beats five named.

## 6. What never goes into the player

The v1 page was rejected for being a textbook chapter cut into sections. The teaching path adds stages (apply, limits, consolidate) and checkpoints, and they all arrive **as beats of the story on the stage**, never as sections:
- **application** is one real use shown working (`role: 'apply'`), not a list of applications,
- **limits and misconceptions** are run on the example and seen to fail, not listed,
- **checkpoints** are 3–6 questions placed where the learner should think before a reveal (`instructional-design.md` § 8), not a quiz block at the end,
- **the concept map** is drawn from the stage's objects in one beat, not a glossary.

These still stay out of the player and live in the companion:
- overview and vocabulary sections, glossary lists, applications lists,
- a quiz section, or more than about one checkpoint per five beats,
- long derivations with more than one line per beat on screen,
- more than 8 lines of code in the panel,
- reference lists and citations (the player can say "Rumelhart et al., 1986" in one caption at most).
