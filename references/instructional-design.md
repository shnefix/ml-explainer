# Instructional design: decide how to teach before deciding what to show

A good-looking explainer can still leave a learner who *recognises* the concept but can't *explain*, *reason about* or *reproduce* it. This file is the method that prevents that. It runs **before** the plan sheet's visual decisions and **before any code**. Its output is the **teaching map**, which is written into the player as `const TEACH = {…}` and checked by `scripts/teach.mjs`. The plan sheet, the beat script, the companion and the final review are all checked against it.

The standard: **a learner who starts with little or nothing ends able to say what the concept is, why it exists, how it works inside, how the maths describes it, how to use it, where it fails and what it connects to**, and can run it by hand on a new input.

The voice to aim for is one exceptional teacher: a storyteller's intuition, a professor's precision, an engineer's sense of what matters in practice, and the habit of noticing when an explanation didn't land and saying it another way.

## Contents
1. The teaching map (write this first; it becomes `TEACH`)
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

---

## 1. The teaching map

Write it before the plan sheet (`learning-method.md` § 2). Keep each line short.

```
Subject:               the playbook (subject-playbooks.md): what this kind of subject needs shown
Objectives (can-do):   3–5 statements of what the learner can DO at the end, each checkable
                       ("given a merge list, tokenize a new word by hand"; not "understand BPE")
Why / What / How:      one sentence each (§ 2)
Components:            the smallest concepts the mechanism is made of (6–15), one line each
Dependencies:          for each component, what it needs first  → the teaching order is a topological sort
Prerequisites:         components the profile doesn't cover, with their rung (prerequisites.md)
Hard parts:            the 1–3 components where learners usually fail, and why
Misconceptions:        3–6 wrong beliefs, each with the beat that breaks it
Distinctions:          pairs that get confused and must be separated on screen
                       (training vs inference, token ID vs embedding, speed vs velocity, average vs worst case)
Treatment per component: concrete example / animation / maths (inline, stage or lab) / code / experiment / analogy (§ 3)
Stages:                which of the ten stages each chapter carries, and which are skipped and why (§ 6)
Levels:                how deep each of the six levels goes for this subject (§ 6)
Examples:              the ladder (§ 4): intro, worked, contrast, edge/failure, transfer
Analogy:               none, or: what it stands for · what maps onto what · where it breaks (§ 9)
Checkpoints:           3–6 questions, their kinds and where they fall (§ 8); the last is the mastery check
Simplified:            what the picture leaves out compared with the real thing, and the caption that says so
Connections:           what this needs, what it leads to (§ 12)
```

**The map goes into the player.** The checkable part is declared as data, next to `BEATS`:

```js
const TEACH = {
  subject: 'ml',                                   // subject-playbooks.md
  objectives: ['compute one update by hand from θ, the gradient and η', 'predict what a larger η does and say why', '…'],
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

`node scripts/teach.mjs <file>` fails the build when the map is missing, a stage is dropped without a reason, the formula arrives before the problem, the checkpoints are all one kind, or an analogy has no stated breaking point. `--review` prints the questions only a reader can answer.

Rules:
- **Mentioning is not explaining.** Every component on the map has a beat that *shows* it (`visual-completeness.md`). A word in a caption doesn't count.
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
