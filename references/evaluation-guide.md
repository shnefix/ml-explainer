# Evaluation guide: technical, educational, and learner outcomes

A player can work perfectly and teach badly. A beautiful frame can hide a shallow explanation. Notes can look thorough and contain a typed number nothing computed. So evaluation has **three layers, kept apart**, and none is allowed to stand in for another.

| Layer | Question | How it's measured | Where |
|---|---|---|---|
| **1. Technical** | Does the player work, and does it look like the video? | Automatic | `lint.mjs`, `frame.mjs`, `probe.mjs`, autograde `technical` checks |
| **2. Educational artifact** | Does the material support real understanding? | Automatic where it can be (`educational-auto`), a rubric where it can't (`educational-review`) | `companion.mjs`, autograde, § 3 rubric |
| **3. Learner outcome** | Did *this learner* understand and retain it? | Only by testing the learner | § 4 |

**Never claim** that layers 1–2 show a learner learned or retained anything. They show the material is correct, consistent and well designed: necessary, not sufficient.

## Contents
1. Running the checks
2. What the automatic checks can and can't see
3. The educational rubric (9 dimensions, 0–2)
4. Learner-outcome testing
5. Reading `frame.mjs` honestly

---

## 1. Running the checks

From the project root (`S=.claude/skills/ml-explainer/scripts`, `E=.claude/skills/ml-explainer/evals`):

```bash
node $S/lint.mjs ml-viz/<slug>.html                  # technical: structure, layout, roles
node $S/teach.mjs ml-viz/<slug>.html --review        # educational-auto: the teaching audit, then the questions for a reader
node $S/frame.mjs <shots>                            # technical: the frame against the quality bar
node $S/companion.mjs ml-viz/<slug>                  # educational-auto: lab, numbers, study, anki, roles
node $E/autograde.mjs ml-viz/<slug>.html <eval>      # both, per eval, with a summary per layer
node $E/selftest.mjs                                 # the checkers themselves: good fixtures pass, broken ones fail
```

Autograde's output has `summary: { technical, educational-auto, educational-review, review }` with passed / failed / pending counts. `pending` lines are for a grader. Report them as unscored, never as passed.

**Regression test for the skill itself:** the template with its example companion must pass every AUTO line of eval `gradient-descent-derive`:

```bash
node $E/autograde.mjs .claude/skills/ml-explainer/assets/player-template.html gradient-descent-derive \
  --companion .claude/skills/ml-explainer/assets/companion-example/gradient-descent
```

## 2. What the automatic checks can and can't see

| Check | Layer | Verifies | Can't verify |
|---|---|---|---|
| `lint`, `player`, `predict`, `tweak`, `morph`, `code`, `nofiller`, `engine` | technical | the player's structure and mechanics; layout collisions | whether the predict question is a good one |
| `computed` | technical | captions with decimals are functions of the simulation | whether the simulation models the right thing |
| `frame` | technical | fill, colour and change against the quality bar | whether the motion explains anything (§ 5) |
| `lab` | edu-auto | the lab runs and reproduces numbers | whether it's a faithful implementation |
| `torch` / `notorch` | edu-auto | PyTorch matched NumPy / PyTorch wasn't forced in | whether the framework mapping is well taught |
| `numbers` | edu-auto | the same numbers in player, lab and notes; nothing hand-typed | whether those numbers are the *right* ones to show |
| `study` | edu-auto | sections present, size bounded, recall answers hidden | whether the derivation is clear or correct |
| `anki` | edu-auto | imports into Anki as-is | whether the cards are worth reviewing |
| `transfer` | edu-auto | a transfer or limit exists somewhere | whether it changes something essential |
| `roles`, `bridge` | edu-auto | learning moves are tagged and within budget | whether a tagged beat actually does that job |
| `teach` | edu-auto | the `TEACH` map exists; problem before formula; every stage carried or skipped with a reason; evidence for each level; 3–6 checkpoints in ≥ 3 kinds, spread out, every option with a why; analogy with its limit; formula with a variation and a common mistake; simplifications and connections declared | whether the explanation is clear, the examples well chosen, the narration natural |

Every "can't verify" column is a rubric dimension in § 3. Automatic checks are cheap and catch drift; the rubric catches whether it teaches.

## 3. The educational rubric

Score each dimension 0, 1 or 2 by reading the player (captions, screenshots, playing the predict and tweak beats), the study notes, the lab and the cards. Write one sentence of evidence per score. These are the `REVIEW <dimension>:` lines in `evals.json`.

| Dimension | 0: fails | 1: partly | 2: meets |
|---|---|---|---|
| **concept**: the central mechanism | wrong, vague, or only named | right but the "why" is asserted, not shown | the mechanism is shown working on a real, recognisable example, input to output, and its cause is clear |
| **math**: derivation and justification | formula appears without origin | origin given, but steps skipped or unjustified, or symbols undefined | each step named with its rule; symbols, shapes and the hard step handled; reconstructable; a hard central equation is taken apart in the Math Formula lab with a real worked case, a trivial one isn't |
| **prereq**: prerequisite handling | a critical prerequisite ignored, *or* the assumed basics re-taught at length | critical ones handled, but at the wrong rung (a lecture where a clause would do, or vice versa) | each critical prerequisite at the lowest sufficient rung, on the running example; nothing repeated |
| **numbers**: numerical consistency | numbers disagree between player, code, lab or notes | they agree, but some are hand-typed or unexplained | one simulation behind every number; arithmetic shown once and adds up |
| **implementation**: code quality | no code, or code disconnected from the animation | code is right but generic (not the running example), or PyTorch forced or missing where it matters | NumPy reproduces the scene; PyTorch (if relevant) asserts equality and shapes and teaches the framework mapping |
| **transfer**: beyond the example | none, or a manufactured counterexample | a changed scenario, but either not computed or not explained | an essential aspect changes, the result is computed, and why it differs is explained; an honest limit |
| **accuracy**: scientific accuracy | a false generalisation or a fabricated source | correct, but simplifications or assumptions unlabelled | projections, simplifications and analogies labelled; assumptions and limits right; sources real |
| **relevance**: practical relevance | none, or a list of buzzwords | named connections without the why | 1–3 connections that explain why the topic matters in real systems |
| **retention**: support for remembering | no companion, or recognition-only questions | recall present but shallow, or cards trivial or too many | retrieval and reconstruction questions across ≥ 4 kinds; 6–15 conceptual, self-contained cards; a mental model worth memorising |

**The teaching checklist (pass/fail, every item).** Educational effectiveness is the first quality criterion: an explainer that looks impressive and fails this list isn't done. `teach.mjs` checks the items marked ⚙; `teach.mjs --review` prints the rest with the captions they concern. Answer each in writing, yes with the beat that shows it, or no with the fix.

| Area | Items |
|---|---|
| **Conceptual** | ⚙ the problem is introduced before the solution · the concept is explained intuitively before it is defined · technical definitions are accurate · ⚙ why, what and how are all covered · prerequisites are explained where needed |
| **Examples** | ⚙ there is a concrete worked example · it is solved step by step · intermediate results stay visible · examples get more complex one change at a time · ⚙ a counterexample or edge case where useful |
| **Mathematics** | formulas are decomposed symbol by symbol · ⚙ each variable says what it is and why it's there · numerical calculations are shown · the calculation and the picture move together · the result is interpreted · ⚙ a variation and a common mistake |
| **Animation** | each animation communicates something · it shows the real underlying mechanism · it shows the intermediate transformations · it is synchronised with the narration · no unnecessary movement |
| **Teaching** | the narration sounds like a teacher · the pacing fits · hard parts get a second explanation · ⚙ misconceptions are addressed · ⚙ connections to other concepts are made · ⚙ the learner is asked to think (checkpoints, varied) · the learner ends with an accurate mental model |
| **Practical** | ⚙ a real application is shown · ⚙ limitations are discussed · ⚙ simplified examples are labelled as such · the learner can apply it (the tweak, the lab) |

If the result still leans on a definition, a static diagram, an analogy without its limit or a formula that was displayed but not explained, improve it before delivery.

**Understanding checks (pass/fail, after the rubric).** From `instructional-design.md`: the teaching map's objectives each have a beat or a companion exercise that tests them; every algorithmic choice shows candidates, criterion, selection and stop; every predict option has a why; the code panel is labelled and synced on the worked example; the ending has a transfer example and a check; the two-reader self-review is written down with no open "no". A fail here is fixed before delivery even with a high rubric total.

**Reading the total (out of 18):** 16–18 is ready. 12–15: fix the 0s and 1s before delivering. Under 12, rethink the plan sheet. A 0 on **concept**, **numbers** or **accuracy** blocks delivery whatever the total.

**Visual quality is not on this rubric.** It's a technical layer measured by `frame.mjs` and screenshots. A beautiful frame earns nothing here unless it serves one of the nine dimensions.

## 4. Learner-outcome testing

Only the learner can show learning. The companion is already built for it, so testing costs one file and some honesty. `review.mjs` keeps the scores: answers saved from the player, and reviews on days 1, 7 and 14. Suggested protocol for the user:

1. **Before watching:** answer 3 of the active-recall questions cold. Score 0–2 each.
2. **Immediately after:** write the mental model and the central equation from memory, then check them against the notes.
3. **Day 7, without notes:** answer *all* active-recall questions and do the transfer exercise. Score 0–2 each.
4. **Day 14:** implement the mechanism from a blank file in NumPy (and PyTorch if relevant), then compare with `lab.py`.

Record them with `review.mjs record`; `review.mjs profile` shows the weak objectives across topics. A day-7 score well below the immediate one shows which section to strengthen: often the derivation (too fast) or the transfer (too close to the example). That feedback belongs in `lessons.md`, the same way visual feedback does.

Don't present a single learner's scores as evidence that the skill works in general.

## 5. Reading `frame.mjs` honestly

`frame.mjs` measures how alive the frame is: stage fill, vivid colour and change between beats. The thresholds come from the explainer the user loved (gradient descent: 30% / 24% / 12.5) and the ones they found flat (4–10% fill). It's a good test of "looks like the video, not like slides". It is **not** a test of explanation:
- a spinning, colourful object passes it while teaching nothing,
- a 2D explainer can be the right choice (style guide § 8) and still need work to reach the bar. Get there with a hero carrying real values, never with decorative motion.

So `frame` stays a technical check. If it fails, fix the frame as the style guide says, and never add motion that isn't the mechanism. If the simplest accurate representation genuinely can't reach the bar, deliver it, report the score, and say why in the delivery message. That's better than spectacle.
