# Knowledge retention: the study companion and the cards

Watching and understanding a player doesn't mean it'll still be there in a week. The companion is a small Markdown file and a small deck of cards that turn one viewing into something the learner can rebuild from memory. It's generated next to the player and never inside it.

## Contents
1. The study companion: `<slug>.study.md`
2. Writing active-recall questions
3. Misconceptions
4. Anki cards: `<slug>.anki.txt`
5. The revision schedule
6. Size limits

---

## 1. The study companion

Start from `assets/study-template.md`. A complete example, checked against the gradient-descent template, is `assets/companion-example/gradient-descent.study.md`. Read it before writing your first one.

Sections, in order. Headings are fixed, because `scripts/companion.mjs` checks them:

| Section | What goes in it | Not this |
|---|---|---|
| `## Core idea` | 3–5 sentences: the mechanism, why it works, in fresh words | a copy of the captions |
| `## Before you start` | Only the prerequisites put on rung 3 (`prerequisites.md`), each with a worked example on the same numbers. Write "Nothing beyond the player." if none. | a refresher on everything |
| `## The central equation` | Layers A, B, C and G from `mathematical-reasoning.md`: meaning, origin, the full derivation with each step's justification, what each parameter does | an equation with no derivation |
| `## Symbols` | A table: symbol, meaning, shape (if any), value in the example | |
| `## Shapes` | The shape table (`mathematical-reasoning.md` § 5). Write "Scalars only." if none. | |
| `## Worked numbers` | The running example's key values, step by step, all from `lab.py` CHECK output | numbers nothing computed |
| `## Mental model` | The 2–4 line version to rebuild from memory: the picture, plus the few facts the equation follows from | a summary of the summary |
| `## Misconceptions` | 3–5 tempting wrong beliefs, each with why it's wrong (§ 3) | trivia |
| `## Transfer and limits` | The changed scenario with its numbers and why it differs; the honest limit; the assumptions (layer H) | an invented counterexample |
| `## What the picture simplifies` | The simplifications and projections (`scientific-accuracy.md` § 3) | |
| `## In real systems` | 1–3 engineering or research connections (`instructional-design.md` § 15) | a technology tour |
| `## Code` | How to run `lab.py` and what each part shows, in 3–5 lines | the code itself |
| `## Active recall` | 6–10 questions, answers hidden in `<details>` (§ 2) | a quiz of definitions |
| `## Revision schedule` | The table from § 5, adapted to this topic | a mandatory plan |
| `## Sources` | 2–5 entries (`scientific-accuracy.md` § 5) | made-up citations |

## 2. Active-recall questions

Questions make the learner *retrieve* and *rebuild*, not recognise. Each one starts with a verb from this list, and the set covers at least four kinds:

| Kind | Example |
|---|---|
| **Explain** the mechanism | "Without looking: why does the ball slow down near the bottom even though η is fixed?" |
| **Reconstruct** an equation | "Derive ∂L/∂w for the 3-point MSE from the definition. Which rule does each line use?" |
| **Justify** a step | "Why does −∇L, rather than any other direction, give the steepest decrease?" |
| **Predict** a change | "The data is no longer centred (Σxᵢ ≠ 0). What happens to the curvature picture?" |
| **Compute** on new numbers | "One step from (w, b) = (0, 0) with η = 0.3: what are the new values?" (answer from `lab.py`) |
| **Apply / transfer** | "f(x) = x⁴ − 3x² + x has two minima. Which one does GD find from x₀ = 2?" |
| **Limit** | "Name one situation where this rule fails and say why." |
| **Connect** | "What does Adam change in this update rule, and which failure from the player does it address?" |

Each answer sits in `<details><summary>Answer</summary>…</details>`. Numerical answers come from `lab.py` CHECK lines.

## 3. Misconceptions

Good misconceptions are the ones a smart learner actually forms. Often they're the wrong options of the predict cards, or what the picture invites:
- "The gradient points at the minimum." (It points steepest uphill locally. On an elongated bowl, −∇L misses the minimum.)
- "A bigger learning rate is always faster." (Past 1/λ it bounces; past 2/λ it diverges.)
- "Attention weights explain what the model thinks."
- "Convolution in PyTorch flips the kernel." (`nn.Conv2d` is cross-correlation.)

Each one: the belief in quotes, then one or two sentences on why it's wrong and what's true instead, pointing at the player beat or lab line that shows it.

## 4. Anki cards: `<slug>.anki.txt`

A plain-text file Anki (2.1.54+) imports directly: **File → Import**, choose the file, and the header sets everything. Format:

```
#separator:Tab
#html:true
#notetype:Basic
#deck:ML explainers::<Topic>
#tags:ml-explainer <slug>
#columns:Front	Back
Why does gradient descent step along \(-\nabla L\)?	\(\nabla L\) points in the direction of steepest local increase …
```

Rules (checked by `scripts/companion.mjs`):
- Header lines first, each `#key:value`, spelled as in the Anki manual (`#separator:Tab`, capital T). Fields are separated by a single tab, and every card line has exactly as many fields as `#columns` names (two: Front, Back).
- **Maths uses Anki's MathJax delimiters**: `\(…\)` inline and `\[…\]` display. **Not `$…$`**, which Anki doesn't render as MathJax.
- `#html:true`, so a line break inside a field is `<br>`, and a literal `<`, `>` or `&` outside a tag is written `&lt;`, `&gt;`, `&amp;`. Inside MathJax use `\lt` / `\gt`.
- No tabs or newlines inside a field.
- **6–15 cards.** Prioritise the mechanism, relationships, the equation and its derivation steps, parameter effects, misconceptions and limits. No trivial definition cards ("What does η stand for?") unless the symbol is genuinely confusing.
- **One idea per card**, with the answer at most ~350 characters. Prefer "why" and "what happens if" over "what is".
- Cards must make sense without the player open (don't write "the yellow arrow"; write "the gradient").
- Numbers on cards come from `lab.py`, like everything else.

## 5. The revision schedule

The table goes in the notes; adapt the activities to the topic. For days 1, 7 and 14 the learner can also just ask for a review: `review.mjs` tracks what's due and what was missed, and Claude asks the active-recall questions one at a time (`SKILL.md`, Review mode). So write recall questions that can be answered in a chat message, with answers complete enough to grade against.

| When | Activity | Uses |
|---|---|---|
| Immediately | Close everything. Write the mental model and the central equation from memory, then check. | Mental model, central equation |
| Day 1 | Answer the active-recall questions without the player. Re-watch only the beats you missed. | Active recall |
| Day 3 | Fill in the blanks of `practice.py`, then run `lab.py` part 3 with your own changed values. | Practice, lab |
| Day 7 | Explain the topic aloud, or in writing, with no notes, including one limit. Then derive the equation again. | Everything |
| Day 14 | Connect it to another concept (pick one from "In real systems"). | In real systems |

Anki handles its own spacing for the cards. The table is for the deeper practice cards can't do.

## 6. Size limits

- `study.md`: **about 900–2,200 words** (the checker fails it above 2,600). If it's longer, the derivation is doing the player's job, or the notes are restating captions.
- Cards: 6–15.
- `lab.py`: part 1 ≤ ~150 lines, part 2 ≤ ~80 lines.

Enormous notes don't get re-read. Short, retrievable ones do.
