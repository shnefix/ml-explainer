# Instructional design: decide how to teach before deciding what to show

A good-looking explainer can still leave a learner who *recognises* the concept but can't *explain*, *reason about* or *reproduce* it. This file is the method that prevents that. It runs **before any code**. Its output is the **plan**: the teaching map, whose checkable part is written into the player as `const TEACH = {…}` and audited by `scripts/teach.mjs`, and the visual and technical decisions that follow from it.

The standard: **a learner who starts with little or nothing ends able to say what the concept is, why it exists, how it works inside, how the maths describes it, how to use it, where it fails and what it connects to**, and can run it by hand on a new input.

The voice to aim for is one exceptional teacher: a storyteller's intuition, a professor's precision, an engineer's sense of what matters in practice, and the habit of noticing when an explanation didn't land and saying it another way.

## Contents
1. The plan (write this first; its teaching half becomes `TEACH`)
2. Why, what, how: the concept questions
3. Choosing the treatment for each concept
4. Examples: the ladder and the five rules
5. Animate the reasoning: the decision pattern
6. The path: ten stages, six levels
7. Narration that teaches
8. Checkpoints and interactions
9. Analogies and metaphors
10. The ending: organise, transfer, check
11. The self-review (two readers)
12. Concept connections
13. Beat roles
14. Transfer: does it work beyond the running example?
15. Engineering and research connections
16. Quick mode

---

## 1. The plan

Write it in your scratch notes, one short line per entry. If the learner has saved results (`review.mjs profile`), start from their weak spots: a weak idea this topic depends on gets a bridge beat and a checkpoint. The plan is also the outline of the study notes.

```
TEACHING
Subject:               the playbook (subject-playbooks.md): what this kind of subject needs shown
Phenomenon, question:  one sentence on what the viewer SEES happen; the concrete opening question
Objectives (can-do):   3–5 statements of what the learner can DO at the end, each checkable, and the checkpoint that tests each
                       ("given a merge list, tokenize a new word by hand"; not "understand BPE")
Why / What / How:      one sentence each (§ 2)
Components:            the smallest concepts the mechanism is made of (6–15), and what each needs first
                       → the teaching order is a topological sort
Prerequisites:         the ones the profile doesn't cover → clause / bridge beat / companion / separate episode, with the reason
                       (prerequisites.md § 3; at most 3 bridge beats)
Hard parts:            the 1–3 components where learners usually fail, and why
Misconceptions:        3–6 wrong beliefs, each with the beat that breaks it
Distinctions:          pairs that must be separated on screen (training vs inference, token ID vs embedding, average vs worst case)
Stages, levels:        what each chapter carries; what is skipped and why (§ 6)
Examples:              the ladder (§ 4): intro, worked, contrast, edge/failure, transfer (§ 14)
Analogy:               none, or: what it stands for · what maps onto what · where it breaks (§ 9)
Checkpoints:           3–6, their kinds, their beats (§ 8); the last is the mastery check
Limit, connections:    the honest failure case; what this needs and leads to (§ 12); 1–3 real systems (§ 15)
Simplified:            what the picture leaves out, and the caption that says so (scientific-accuracy.md § 3)

VISUAL AND TECHNICAL
Running example:       the real thing, its smallest instance (exact values), what the viewer watches happen to it (style-guide.md § 7)
Naive attempt:         and how it fails, with a number
Representation, hero:  3D / 2D / grid / graph / timeline and WHY; the object that fills the stage and carries the key quantity (§ 5, § 8 there)
Treatment:             per component: example / animation / maths / code / experiment / analogy (§ 3)
Equations:             the 1–3 central ones, each inline / decomposed on the stage / Math Formula lab (math-formula-lab.md § 1);
                       the 3–6 derivation steps from picture to equation and their beats; every tensor's shape
The knob:              what the tweak beat lets the learner change
Code:                  panel keys; lab.py sections and its 3–8 practice blanks; PyTorch: yes/no and why
Completeness table:    every concept and operation, and the beat that first DRAWS it (style-guide.md § 9)
```

**The teaching half goes into the player**, declared as data next to `BEATS`:

```js
const TEACH = {
  subject: 'ml',                                   // subject-playbooks.md
  objectives: ['compute one update by hand from θ, the gradient and η', 'predict what a larger η does and say why', '…'],
  testedIn: {},                                    // objective number → where it is tested, when no checkpoint in the player does it
  why: 'A model with wrong parameters needs a way to improve them without trying every value.',
  what: 'A rule that repeatedly moves the parameters a small step against the gradient of the loss.',
  how: 'Measure the slope at the current point, scale it by the learning rate, subtract, repeat until the slope is flat.',
  stages: ['hook', 'problem', ['intuition', 'build', 'example'], 'formal', ['mechanism', 'limits'], ['apply', 'consolidate']],  // one per chapter
  skip: {},                                        // stage or level → the reason it is left out
  examples: { worked: 'three points, one line, start at (w, b) = (0, 0)', edge: 'η above 2/λ diverges', transfer: 'a second start point' },
  misconceptions: [{ belief: 'the gradient points to the minimum', fix: 'beat 17: the arrow points across the valley, not at the bottom' }, …],
  analogy: { is: 'a ball rolling downhill', maps: 'height = loss, position = parameters, slope = gradient', breaks: 'no momentum: each step uses only the local slope' },
  simplified: ['2 parameters instead of millions', 'full-batch gradient, no noise'],
  connects: { needs: ['loss function', 'slope of a curve'], next: ['backpropagation', 'SGD and momentum'] },
};
```

A checkpoint or tweak beat says which objectives it tests: `{ ch: 3, tests: [1], predict: {…} }` (numbers count from 1). That link is what makes the learner's saved results useful: a missed question names a weak objective.

`node scripts/teach.mjs <file>` fails the build when the map is missing, an objective is tested nowhere, a stage is dropped without a reason, the formula arrives before the problem, the checkpoints are all one kind, or an analogy has no stated breaking point. `--review` prints the questions only a reader can answer.

Rules:
- **Mentioning is not explaining.** Every component on the map has a beat that *shows* it (`style-guide.md` § 9). A word in a caption doesn't count.
- **Sequence by dependency, not by definition list.** A component is introduced only when the next step of the story needs it, and only after what it depends on. If B needs A, A comes first.
- **One new idea at a time.** A beat that introduces two unfamiliar things is two beats.
- **The objectives decide what's cut.** A component that serves no objective goes to the companion or nowhere.

## 2. Why, what, how: the concept questions

Every important concept answers three questions, in this order on screen:

- **WHY** does it exist? What problem does it solve, and what goes wrong without it?
- **WHAT** is it exactly? Its parts, their names, what each one is.
- **HOW** does it work inside, step by step?

Never stop at *what*. A definition tells the learner a name; why and how are what they can reason with. The formal definition appears only after the why has been felt (the problem stage) and the how has been watched (the example stage). An explainer that opens "X is the process of…" has taught nothing yet; `teach.mjs` rejects it.

For each component, the fuller list, keeping the answers the learner actually needs:

| Question | Usually lands in |
|---|---|
| Why does it exist? What problem does it solve? | the hook and the naive attempt's failure |
| What does it mean? | the beat that first draws it; the caption names its encoding |
| How does it work? What happens internally? | mechanism beats, step by step, on the real example |
| Why this way and not another? | a contrast example, or the naive attempt |
| What if we changed something? | a checkpoint, the tweak, a Math Formula variation |
| Where is it used in practice? | the apply beat, the companion |
| Where does it fail? | limit and misconception beats |

## 3. Choosing the treatment

Pick the cheapest treatment that produces understanding, per component:

| The component is… | Give it |
|---|---|
| a process acting on data | the real example, animated step by step (§ 5) |
| a choice among candidates | the decision pattern (§ 5): candidates, criterion, selection, consequence |
| a quantity with a formula | inline / on-stage decomposition / Math Formula lab (`math-formula-lab.md` § 1) |
| an implementation detail the learner will meet in code | the code walkthrough (`engine.md` § 10): highlighted lines + live variables |
| a sensitivity ("what if η doubles?") | predict first, then the experiment (tweak or lab variation) |
| a distinction | both sides on screen at once, same example, one changed thing |
| a common wrong belief | run the wrong belief on the example and let it fail (`role: 'misconception'`) |
| abstract structure with no faithful picture | an analogy, with its limit stated (§ 9) |

The subject changes the defaults: an algorithm is taught through its state and trace, a physical law through a diagram, units and an experiment, a model through data flowing and shapes (`subject-playbooks.md`).

## 4. Examples: the ladder and the five rules

Every major component gets the rungs it needs, chosen deliberately (rarely all five):

| Rung | Purpose | Tokenization, for instance |
|---|---|---|
| **Intro** | recognise it, smallest case | "Call me Ishmael." splits into pieces |
| **Worked** | follow the whole process with nothing skipped | " Ishmael": every candidate pair, every choice, until it stops |
| **Contrast** | same mechanism, different outcome, and why | "Ishmael" without its space: different pieces |
| **Edge / failure** | where it behaves surprisingly or breaks | digits one by one; letters invisible to the model |
| **Transfer** | a *new* input the learner predicts before seeing | a word they haven't seen tokenized ("Queequeg") |

The five rules:

1. **One central example.** The worked example is the running example (style guide § 7); the other rungs reuse its mechanism so the learner compares instead of starting over.
2. **Complexity rises in steps.** One input and one output, then several, then the realistic case. Each step up changes one thing.
3. **Intermediate results stay visible.** Never jump from the start to the answer when the operations between matter. Solve it: the situation, what we need to do, the operation, what changed (highlighted), why it changed, the intermediate result, and on to the next.
4. **Show a counterexample.** A case where the intuitive assumption is wrong ("the gradient points at the minimum"; "the already-sorted list is the easy case") teaches more than three where it's right.
5. **Label the toy.** Say when the example is simplified and what the real thing does differently, at the moment the learner might mistake it for the real thing (`scientific-accuracy.md` § 3).

An example that is visually interesting but doesn't explain the concept is decoration. Cut it.

## 5. Animate the reasoning: the decision pattern

Animations demonstrate the *operation*, not its result: `"Hello world" → ["Hello", "world"]` is a result; the sentence being cut, each cut justified, is the operation. For any algorithmic step, show:

1. the current state (input as it stands now),
2. the elements under consideration,
3. **the candidates** (every option the algorithm could take),
4. **the criterion** that ranks them (a value per candidate, drawn on the candidate),
5. **the selection**, highlighted, with the reason in the caption ("lowest rank wins"),
6. the operation, animated,
7. exactly what changed (and what didn't),
8. the updated state, with recomputed candidates,
9. why the next step follows,
10. the **stopping condition**, shown being met ("no candidate is in the list"),
11. the final result, verified (against a real implementation where possible).

Do steps 1–11 in full **once** (the worked example), then let later repetitions run faster with only the decision visible. Don't animate trivial bookkeeping. The questions the animation must answer visually: *why this one? why now? why did it stop?*

For a calculation, the same idea: the numbers move with the picture. When the update is computed, the term being evaluated lights up, its value appears, and the object on stage moves by exactly that amount in the same beat.

## 6. The path: ten stages, six levels

**The stages.** A complete explanation moves through these, each one preparing the next. They are a path, **not a ten-section template**: a chapter can carry two or three stages, a simple concept skips some, and the order can bend when the subject asks for it. What may not happen is a stage silently missing. Every stage is either carried by a chapter (`TEACH.stages`) or skipped with a reason (`TEACH.skip`).

| Stage | The learner gets | On screen | Skippable? |
|---|---|---|---|
| **hook** | a reason to care | a question, a surprise, a concrete problem, on the running example. No long introduction. | no |
| **problem** | the necessity | what goes wrong without the concept: the naive attempt, run for real, failing with a number | no |
| **intuition** | a mental model | the idea in plain terms, or a careful analogy (§ 9) | one of intuition / build is required |
| **build** | the concept, assembled | its parts appearing one at a time, each named when it arrives, never the whole system at once | |
| **example** | the operation, solved | the running example worked step by step with every intermediate result (§ 4, § 5) | no |
| **formal** | the precise statement | the definition, the notation, the algorithm, each tied to what was just watched (`math-formula-lab.md`) | when there is no notation worth having |
| **mechanism** | what happens inside | the deeper layer: data transformations, information flow, cost, intermediate representations | when the example already showed all of it |
| **apply** | where it is used | one real use, shown working on the stage: a dataset, real code running, a problem solved (`role: 'apply'`) | when the concept is a pure building block |
| **limits** | critical judgement | where it fails, what it can't do, what learners get wrong, how it differs from its neighbours (`role: 'limit'`, `'misconception'`) | rarely |
| **consolidate** | a coherent model | the whole process in one picture, the map of connections, a new case, questions that need reasoning (§ 10) | no |

The usual story runs **problem → curiosity → intuition → concept → example → mechanism → mathematics → application → limitations → understanding**. The beat recipe in the style guide (§ 3) is this path as chapters.

**The levels.** The stages are what the explainer does; the levels are what the learner can do afterwards. Decide per subject how far each goes, and give the important ones real room. A core ML concept (gradient descent, backprop, attention) gets all six.

| Level | The learner can… | Evidence in the player |
|---|---|---|
| 1. Intuition | say it in plain words | hook, problem, intuition |
| 2. Conceptual | name the parts, their relations, the purpose | build |
| 3. Operational | say what happens inside, step by step | example, mechanism (≥ 4 beats) |
| 4. Mathematical | read and use the equations | `role: 'derive'` beats, the equation card, the Math Formula lab |
| 5. Practical | use it in a real implementation | `role: 'apply'`, the code walkthrough, the tweak; then the lab |
| 6. Critical | spot limits, edge cases, misuse | `role: 'limit'` / `'misconception'`, a find-the-mistake checkpoint |

`teach.mjs` reports the evidence for each level. A level with none needs a reason in `TEACH.skip` (`maths`, `practice`, `critical`).

## 7. Narration that teaches

The narration is a teacher talking to one student, not documentation read aloud. Each mechanism caption does at least one of: say **why** it happens, say **what to notice**, say **what it means**, or **connect** to the previous step. A caption that only narrates motion fails.

- ✗ "The model calculates the attention scores and applies softmax."
- ✓ "Each token now has a score for how relevant it is to the one we're looking at. But scores aren't shares yet. Softmax turns them into weights that add up to one, and those weights decide how much we take from each token."

- ✗ "e and l fuse into el."
- ✓ "e + l has the lowest rank of every pair here, so it goes first, even though it's at the end of the word: BPE doesn't read left to right."

The rules:
- **Whenever the picture changes, the narration covers it:** what changed, why, what it means, and (when it isn't obvious) what comes next. No animation runs ahead of or apart from the explanation.
- **Transitions carry the story.** The first caption of each chapter says why we're moving on: what the last step left unanswered. "Now that we know how the model predicts, a new question: how does it learn from its mistakes?" A chapter that starts cold reads as a new slide deck.
- **Terms arrive gradually.** A new word is introduced by the thing it names, already on screen ("each of these pieces is called a token"). No abbreviation is used before it's spelled out once.
- **Questions keep it moving.** Ask what the learner is probably wondering, then answer it.
- **Say the hard thing twice, differently.** A step on the "hard parts" list gets a second explanation from another angle (a picture after the arithmetic, a counter-case after the rule), not the same sentence slower.
- **Emphasise distinctions.** When two things get confused, say so and put them side by side.
- **Plain words.** If a simpler word says it, use it.
- **Meaning, not numbers.** Never read out values whose components mean nothing; say a number only when a calculation, comparison or result needs it (style guide § 6).

Keep one idea per caption and give hard transformations a longer `T`.

## 8. Checkpoints and interactions

Watching is not understanding. The learner is asked to think **before** each important reveal, and the answer is then shown on the stage, not just stated.

**Checkpoints** are `predict` beats (`engine.md` § 6). A longer explainer has **3–6, spread through it** (roughly one per mechanism chapter, never two in a row, the last one the mastery check), in **at least three different kinds**:

| `kind` | Asks | For example |
|---|---|---|
| `'predict'` | what happens next | "The slope here is negative. Which way does the ball move?" |
| `'concept'` | a consequence or a reason | "Why does the smaller pile's front always decide the next output?" |
| `'numeric'` | compute it (the learner types a number) | "θ = 5, gradient 2, η = 0.1. What is the new θ?" |
| `'apply'` | use it in a new situation | "You have 1 MB of extra memory and a 1 GB file. Which sort?" |
| `'error'` | find the mistake | a worked line or a snippet with one wrong step: "which line is wrong?" |
| `'explain'` | say it in your own words (free response, then compare with the key points) | "Explain to a friend why the learning rate can't just be huge." |

Rules:
- Ask about a *consequence* or a *reason*, never a fact just shown. A question that can be answered by remembering the last caption tests memory.
- Every wrong option is a real misconception from the teaching map, and **every option has its own `why`** (`whys: [...]`), so whichever the learner picks, they learn why it's wrong or right. `teach.mjs` requires it.
- Use `retry: true` when a second attempt teaches something (3+ options).
- The video waits. Never reveal the answer in the same beat; the next beat *shows* it.
- A numeric checkpoint uses numbers from the simulation and a different case from the one just solved, so it can't be copied off the screen.
- Too many is a quiz. More than about one beat in five interrupts the story; `teach.mjs` warns.

**Interactions.** The learner should be able to *discover* the key relationship, not only be told it:
- **The tweak beat**: one live knob (the learning rate, the input order, k, the launch angle) with a verdict computed from the actual run. Say what the control *is* in the subject's terms and whether it's a real parameter or an educational knob.
- **Step-by-step execution** is always available: ← and → move one beat (one operation in a worked example), space pauses, the chapter map jumps, and the worked example is built so each beat is one step.
- **Alternative scenarios**: a second input (`FORMULA.sets`, a transfer beat) the learner predicts first.
- Hover gives every exact value; the camera can always be moved and reset.

No interaction for decoration: each one lets the learner find a relationship or see a mechanism respond.

## 9. Analogies and metaphors

An analogy is a tool for the intuition stage, and a risk everywhere else. Use one when it compresses a long chain of reasoning or when there is no faithful picture. Every analogy states four things, on screen:

1. **what it represents** ("think of the loss as a landscape"),
2. **which parts correspond** to the real concept ("height is the loss, your position is the parameters, the slope under your feet is the gradient"),
3. **where it stops being accurate** ("a real ball has momentum and would roll past; this rule doesn't: each step uses only the slope where it stands"),
4. **what the actual mechanism does** there.

Tag its beat `role: 'analogy'` and fill `TEACH.analogy = { is, maps, breaks }`. The breaking point is said within a few beats of the analogy, not saved for the notes. An analogy never replaces the real explanation: after it, the mechanism is still built and worked for real. A visual metaphor (a page becoming a workbench) must preserve the real mechanism's properties: what is moved, cut or counted on screen is what the algorithm moves, cuts or counts.

## 10. The ending: organise, transfer, check

Don't stop when the chapters run out. The consolidate stage:
1. **A visual recap of the whole process**, as a pipeline built from the objects already seen (not a slide of bullets). The `#recap` card holds the 3-line text version.
2. **The concept map** (`role: 'connect'`): this idea in the middle, what it needed on one side, what it leads to on the other (§ 12).
3. **A new worked example** with a different input, run through the whole pipeline (fast), predicted first (`role: 'transfer'`).
4. **A mastery check**: one checkpoint that needs reasoning, not recall (`role: 'check'`), and where it fits an `'explain'` checkpoint: "say the whole idea in two sentences".
5. **The bridge to the next topic**: what the output of this mechanism feeds into.

## 11. The self-review (two readers)

Before delivery, after `teach.mjs`, `frame.mjs` and the truth check, run `node scripts/teach.mjs <file> --review`, read the captions and screenshots twice and write the answers in your scratch notes:

**As a technical expert:** Is every claim true for the stated model/library/law, and labelled when it's specific to one? Are simplifications labelled where the learner meets them? Is every number from the simulation, and is the simulation checked against a real implementation? Does the code say whether it's pseudocode, an educational implementation, or the real library? Does any analogy claim more than it should (attention weights are not "what the model understands")?

**As a first-time learner:** Do I know why this exists before I'm told what it is? Are all prerequisites explained? Is every term defined before use? Does each chapter open by telling me why we're moving on? Are there abrupt jumps? Is there a concrete example for every abstraction? Are formulas taken apart, not read out? Is the code connected to what's on screen? Do the questions test reasoning? Could I now solve a new example alone, and explain the mechanism to a friend?

Then score the teaching checklist (`evaluation-guide.md` § 3). Any "no" is fixed by improving the teaching design first (a better example, a decision shown, a sharper caption), and only then by adding beats. **An explainer isn't excellent because it looks impressive.** If it still leans on a definition, a static diagram, an analogy without its limit or a formula nobody took apart, it isn't done.

## 12. Concept connections

No concept is an island, and a learner builds a map of the subject one link at a time.

- **Backwards:** name the ideas this one stands on, in a clause, when they're first used ("the slope, which is what a derivative measures"). A prerequisite the learner lacks gets its rung (`prerequisites.md`), not a detour.
- **Sideways:** separate it from its neighbours when they get confused (gradient descent vs. backpropagation: one *uses* gradients, the other *computes* them).
- **Forwards:** say what this makes possible ("this update needs a gradient for every weight; computing those is backpropagation").
- **Keep them short.** A connection is one caption. A long digression on a related idea breaks the story; it belongs in the next episode.
- **Close with the map** (`role: 'connect'`): a small diagram built from the stage's own objects, this concept in the centre, `TEACH.connects.needs` feeding in, `TEACH.connects.next` leading out. For gradient descent: loss function and derivative → **gradient descent** → backpropagation, learning-rate schedules, momentum.

---

## 13. Beat roles

A beat may carry an optional `role` that names the learning move it makes. The engine ignores it. Lint checks the value, and `evals/autograde.mjs` and the companion checker read it.

| `role` | The beat… |
|---|---|
| `'bridge'` | teaches a prerequisite in context, on the running example (`prerequisites.md` § 4) |
| `'derive'` | shows one step of the derivation: an arithmetic line, a chain-rule link, the curvature fact |
| `'transfer'` | changes an essential aspect of the example and shows the mechanism behave differently, or the same, for a stated reason |
| `'limit'` | shows a failure, a counterexample or where an assumption breaks |
| `'check'` | the mastery check at the end: a checkpoint that needs reasoning about the mechanism on a new case, not recall (§ 10) |
| `'analogy'` | introduces an analogy; `TEACH.analogy` holds what it maps and where it breaks, and a caption within a few beats says the breaking point (§ 9) |
| `'apply'` | shows one real use working on the stage: real code running, a real dataset, a problem solved (the apply stage) |
| `'misconception'` | runs a common wrong belief on the example and lets it fail |
| `'connect'` | draws the concept map: what this idea needed, what it leads to (§ 12) |

```js
{ ch: 2, set: { sliceWOp: 1, cam: V.sliceW }, role: 'bridge', cap: () => `Freeze b and vary only w…` },
```

Roles, with the stage of each chapter in `TEACH.stages`, are what `scripts/teach.mjs` reads to audit the teaching design. Roles make the learning design visible to the checks without changing the player. Don't tag a beat that doesn't do the job. The rubric grades what the beat actually does, not its tag.

## 14. Transfer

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

## 15. Engineering and research connections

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

## 16. Quick mode

For one small question ("what does softmax temperature do?", "why divide by √d?"), or when the user asks for something short. It answers **one** question well; it is not a rushed full explainer.

- `TEACH.mode: 'quick'`, 6–12 beats after the title, 1–3 chapters, 1–2 objectives, at least 1 misconception. `why`, `what`, `how` as usual.
- Four stages stay: hook, problem, example, consolidate. The others need no reason to be absent.
- 1–2 checkpoints, together testing the objectives. The tweak beat is optional, and usually the best beat of a "what does X do" question.
- Same frame, same real numbers, same captions, same checks (`lint`, `teach`, `frame`). No study notes, lab or cards: publish with `library.mjs` directly.
- If it needs a derivation, a bridge beat or a third objective, it isn't small: build the full one, or answer the question and offer the full one.
