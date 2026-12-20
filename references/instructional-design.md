# Instructional design: decide what to teach before deciding what to show

A good-looking explainer can still leave a learner who *recognises* the concept but can't *explain*, *reason about* or *reproduce* it. This file is the phase that prevents that. It runs **before** the plan sheet's visual decisions and **before any code**. Its output is the **teaching map**, a short document kept in your scratch notes. The plan sheet, the beat script, the companion and the final self-review are all checked against it.

The standard: **after the explainer, the learner can explain the mechanism in their own words, say why each step happens, run it by hand on a new input, and predict what changes when something is changed.**

## Contents
1. The teaching map (write this first)
2. The concept questions
3. Choosing the treatment for each concept
4. The example ladder
5. Animate the reasoning: the decision pattern
6. Learning levels and the sequence
7. Narration that teaches
8. Interactions that test understanding
9. Analogies and metaphors
10. The ending: organise, transfer, check
11. The self-review (two readers)

---

## 1. The teaching map

Write it before the plan sheet (`learning-method.md` § 2). Keep each line short.

```
Objectives (can-do):   3–5 statements of what the learner can DO at the end, each checkable
                       ("given a merge list, tokenize a new word by hand"; not "understand BPE")
Components:            the smallest concepts the mechanism is made of (6–15), one line each
Dependencies:          for each component, what it needs first  → the teaching order is a topological sort
Prerequisites:         components the profile doesn't cover, with their rung (prerequisites.md)
Hard parts:            the 1–3 components where learners usually fail, and why
Misconceptions:        3–6 wrong beliefs, each with the beat that breaks it
Distinctions:          pairs that get confused and must be separated on screen
                       (training vs inference, token ID vs embedding, character vs byte, parameter vs hyperparameter)
Treatment per component: concrete example / animation / maths (inline, stage or lab) / code / experiment / analogy (§ 3)
Examples:              the ladder (§ 4): intro, worked, contrast, edge/failure, transfer
Mastery check:         the question(s) at the end that only someone who understood can answer (§ 10)
```

Rules:
- **Mentioning is not explaining.** Every component on the map has a beat that *shows* it (`visual-completeness.md`). A word in a caption doesn't count.
- **Sequence by dependency, not by definition list.** A component is introduced only when the next step of the story needs it, and only after what it depends on.
- **The objectives decide what's cut.** A component that serves no objective goes to the companion or nowhere.

## 2. The concept questions

For each component, ask these and keep the answers the learner actually needs (not all of them, and not all on screen):

| Question | Usually lands in |
|---|---|
| What does it mean? | the beat that first draws it; the caption names its encoding |
| Why does it exist? What problem does it solve? | the naive attempt and its failure |
| How does it work? What happens internally? | mechanism beats, step by step, on the real example |
| Why this way and not another? | a contrast example, or the naive attempt |
| What if we changed something? | predict beat, tweak, Math Formula variation |
| Where is it used in practice? | zoom out, companion |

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
| abstract structure with no faithful picture | an analogy, with its limit stated (§ 9) |

## 4. The example ladder

Every major component gets the rungs it needs, chosen deliberately (rarely all five):

| Rung | Purpose | Tokenization, for instance |
|---|---|---|
| **Intro** | recognise it, smallest case | "Call me Ishmael." splits into pieces |
| **Worked** | follow the whole process with nothing skipped | " Ishmael": every candidate pair, every choice, until it stops |
| **Contrast** | same mechanism, different outcome, and why | "Ishmael" without its space: different pieces |
| **Edge / failure** | where it behaves surprisingly or breaks | digits one by one; letters invisible to the model |
| **Transfer** | a *new* input the learner predicts before seeing | a word they haven't seen tokenized ("Queequeg") |

The worked example is the **running example** (style guide § 7). The others must reuse its mechanism so the learner can compare.

## 5. Animate the reasoning: the decision pattern

Animations explain the mechanism's *decisions*, not just its results. For any algorithmic step, show:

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

## 6. Learning levels and the sequence

The levels a learner climbs. They're levels, not chapters; merge them freely.

1. **Recognition**: what it is, on the real example.
2. **Intuition**: the idea, and the problem it solves (naive attempt).
3. **Mechanism**: how it works internally (§ 5).
4. **Worked example**: the complete process, start to end.
5. **Mathematics**: the equation, in the right depth.
6. **Implementation**: the code walkthrough, synced to the animation.
7. **Application**: where it runs in real systems.
8. **Transfer**: a new input, predicted first.
9. **Mastery check**: a question only understanding can answer.

The style guide's beat recipe (§ 3) already covers 1–5 and 7. This file adds the rules for 6, 8 and 9, which earlier explainers skipped or left to the companion.

## 7. Narration that teaches

A caption is what an excellent instructor would *say* at that moment at the whiteboard. Each mechanism caption should do at least one of: say **why** it happens, say **what to notice**, say **what it means**, or **connect** to the previous step. A caption that only narrates motion ("the pair merges", "the number becomes 7") fails. Compare:

- ✗ "e and l fuse into el."
- ✓ "e + l has the lowest rank of every pair here, 45, so it goes first, even though it's at the end of the word: BPE doesn't read left to right."

Keep one idea per caption, give hard transformations a longer `T`, and never read out values whose individual components mean nothing (style guide § 6).

## 8. Interactions that test understanding

**Predict beats** (`engine.md` § 6):
- Ask about a *consequence* or a *reason*, never a fact just shown.
- Every wrong option is a real misconception from the teaching map. Give each option its own `why` (`whys: [...]`), so whichever the learner picks, they learn why it's wrong or right.
- Use `retry: true` when a second attempt teaches something (two-plus plausible options). The first wrong pick shows its `why` and lets them reconsider; the reveal comes after.
- The `explain` gives the correct *reasoning*, not just the answer.

**Experiments** (tweak, lab variations): say what the control *is* in the model's terms, what moving it means, show the effect immediately, and label whether it's a real model parameter or an educational knob (the merge budget is a real vocabulary-size choice made at training time; a learner can't change it on a deployed model).

## 9. Analogies and metaphors

Use one only when there is no faithful picture, or when it compresses a long chain of reasoning. When you do, one caption (or the companion) says **where it holds and where it breaks** ("a tokenizer is like a compression dictionary: frequent strings get short codes. It differs in that the codes are never decoded back by the model; they index vectors."). A visual metaphor (a page becoming a workbench) must preserve the real mechanism's properties: what is moved, cut or counted on screen is what the algorithm moves, cuts or counts.

## 10. The ending: organise, transfer, check

Don't stop when the chapters run out. The last chapter:
1. **A visual recap of the whole process**, as a pipeline or concept map built from the objects already seen (not a slide of bullets). The `#recap` card holds the 3-line text version.
2. **A new worked example** with a different input, run through the whole pipeline (fast), ideally predicted first (`role: 'transfer'`).
3. **A mastery check**: one predict beat that needs reasoning, not recall (`role: 'check'`).
4. **The bridge to the next topic**: what the output of this mechanism feeds into.

## 11. The self-review (two readers)

Before delivery, after `frame.mjs` and the truth check, read the captions and screenshots twice and write the answers in your scratch notes:

**As a technical expert:** Is every claim true for the stated model/library, and labelled when it's specific to one? Are training and inference separated where both exist? Are simplifications labelled? Is every number from the simulation, and is the simulation checked against a real implementation? Does the code say whether it's pseudocode, an educational implementation, or the real library?

**As a first-time learner:** Are all prerequisites explained? Is every term defined before use? Does each important transition say *why*? Are there abrupt jumps? Is there a concrete example for every abstraction? Are formulas explained, not read out? Is the code connected to what's on screen? Do the questions test reasoning? Could I now solve a new example alone, and explain the mechanism to a friend?

Any "no" is fixed by improving the teaching design first (a better example, a decision shown, a sharper caption), and only then by adding beats.
