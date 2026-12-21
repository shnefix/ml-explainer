# The Math Formula lab: a separate room for a hard equation

When a central, hard equation arrives, the player can **leave the stage and enter a separate room**, titled **Math Formula**. There the equation is taken apart, each piece is shown doing its job, and a real case is solved on the board one transformation at a time. Then the player returns to the stage, where the result works inside the mechanism. It extends `mathematical-reasoning.md`: the lab is where layers A (meaning), C (the derivation's spine), D (numbers) and E (geometry) of a *central* equation live in the player. It doesn't replace the morph: the morph is how a formula is *born* from the picture; the lab is where it is *taken apart*.

Engine: `engine.md` § 16. Reference build: `assets/formula-example/attention-formula.html` (the attention template with a lab visit at beats 23–37: read it before your first one).

## Contents
0. The protocol: nine things every important formula gets
1. Adaptive depth: inline, decompose, or the lab
2. The visit: six phases (A–F)
3. Visualising hard operations (the intuition pad)
4. The worked example on the board
5. Pacing, narration, colour
6. What the lab is not

---

## 0. The protocol

The goal is that the learner *understands* the equation and could rebuild it, not that they can recite it. Every important formula, whatever its depth of treatment (§ 1), gets these nine things in this order. In the lab each one has a place:

| # | Step | The learner hears | Where it lives in a lab visit |
|---|---|---|---|
| 1 | **The problem** | what are we trying to compute, and why do we need to | the stage beats before the visit, and the entry caption |
| 2 | **The whole formula** | "this is the whole thing; we'll take it apart" | phase A |
| 3 | **Decompose** | each symbol: what it stands for, its role, its value here, its units, dimensions or shape, and what changing it does | phase B: `terms[id].what`, `.unit`, `.effect` |
| 4 | **The relationship** | why the pieces are combined *this* way: why a minus, why a product and not a sum, why this one divides | phase B on composites (`flFocus: 'a,g'`), `terms[id].why`, the pad |
| 5 | **Real numbers** | the running example's values, every meaningful calculation | phase D: `steps` |
| 6 | **Animate the calculation** | the current operation lit, the expression transforming, intermediate results staying up | phase D: `\ev{}` → `\res{}`, one row per beat |
| 7 | **Interpret** | what the final number *means* for the original problem | the last step's caption and the exit beat (phase F): the number becomes a move on the stage |
| 8 | **Vary it** | change one variable, predict, solve again, compare | phase F0: `FORMULA.sets` + `flSet`, ideally behind a checkpoint |
| 9 | **Common mistakes** | a wrong reading or calculation, shown, and why it's wrong | `FORMULA.mistakes` + `flMistake` |

For the update rule θ ← θ − η∇J(θ): the problem first (we want parameters with a lower loss), then the whole rule, then θ, J, ∇J and η one at a time, then *why minus* and *why η multiplies*, then θ = 5, gradient 2, η = 0.1 solved to 4.8 while the point moves from 5 to 4.8, then what 4.8 means (a little lower on the curve), then a different gradient, then the mistake (adding the gradient climbs the hill).

Steps 1–2 and 5–7 are never skipped. A moderate equation decomposed on the stage (§ 1) does 3–4 in one or two beats and 8–9 in a caption. `teach.mjs` warns when a lab visit has no variation, no mistake, or no term that says what changing it does.

## 1. Adaptive depth

Not every equation earns a room. Decide per equation, in the plan sheet:

| Equation | Treatment | Example |
|---|---|---|
| **Simple**: one operation the profile already knows, or a definition | **Inline**: a caption clause, or a label on the picture. No card. | a mean; `r = ŷ − y`; `y = wx + b` once the line is on screen |
| **Moderate**: 2–3 operations, supporting the mechanism | **Decompose on the stage**: the `#eq` / `#arith` cards, one highlighted term per beat, one worked line with real numbers | MSE; an output-size formula; the residual `x + o` |
| **Hard or central**: several interacting operations, an unfamiliar operator (Σ over paths, softmax, a matrix product, ∂), or *the* equation the mechanism is | **The Math Formula lab** | softmax(QKᵀ/√dₖ)V; the backprop recursion δˡ = (Wˡ⁺¹)ᵀδˡ⁺¹ ⊙ σ′(zˡ); the update rule θ ← θ − η∇L when ∇L itself is new |

Rules:
- **At most 2 visits per explainer**, one per central equation. Lint warns at 3. More than that is a maths episode, not a detour.
- A visit lasts **about 8–15 beats**. If you can't fill 4 meaningful beats (whole formula, at least one component, at least two worked steps, exit), the equation wasn't hard enough: decompose it on the stage instead. Lint warns under 4.
- The lab never shows **derivations the concept doesn't need**. But it never hides an essential step to look simpler either: if the mechanism depends on why √dₖ is there, the lab shows why.
- Enter the lab **after** the viewer has seen the mechanism work on the stage, never before. The picture comes first (3b1b), so the formula reads as shorthand for something already seen.

## 2. The visit: six phases

One visit = these phases in order, each a beat or a few. The state fields are `fl` (0 → 1 enter, 1 → 0 exit), `flFocus` (which terms are lit), `flStep` (rows of the worked example) and `flPad` (the intuition pad).

| Phase | Beats | State | What happens |
|---|---|---|---|
| **A0. Intuition first (optional)** | 1 | `fl: 1, flEq: 0, flPad: 1` | For a learner weak in maths, open on the pad with the idea in pictures before any symbol appears; then raise `flEq` to 1 and continue with A. |
| **A. Enter: the whole formula** | 1 | `fl: 1`, no focus, no steps | The room wipes open. The complete formula is up, in the stage's colours. The caption says what it computes in one sentence, not term by term. Lint warns if the entry beat already focuses or calculates. |
| **B. Components** | 1 per term (or term group) | `flFocus: 'q'`, then `'k'`, then `'q,k'`… | One term lights up, everything else dims. Its note card says **what it represents**; its `why` line says **why it's needed / what breaks without it**. The caption adds its **role**: how it interacts with what's already lit. Go in **evaluation order**, not reading order (QKᵀ before √dₖ before softmax before V). Light a composite (`'q,k'` for QKᵀ) after its parts, to show the operation between them. Lint checks that every term is focused once. |
| **C. Intuition** | inside B | `flPad: 1` | While a term is lit, the pad *draws what it does* (§ 3): the dot product as matching parts multiplying, softmax as scores → exponentials → shares. Purpose before algebra. Where it means something, show the "what if it changed or disappeared" counterfactual with computed numbers (√dₖ removed → the top weight jumps to 0.98). |
| **D. Worked example** | 1 per step | `flStep: 1, 2, 3…` | The running example's real numbers, solved on the board one transformation per beat (§ 4). Lint warns if a beat adds more than one step. |
| **E. Hard operations** | inside B or D | `flPad` | An operation that symbols can't carry (Σ, ∂, ∫, a matrix product, softmax) gets its own picture on the pad *before* it's combined into the full formula (§ 3). |
| **G. A common mistake** | 1–2 | `flMistake: 1` | `FORMULA.mistakes = [{ tex, why, fix }]`: the wrong line appears struck through, with why it's wrong and the corrected line. Choose a mistake learners really make (a sign, a swapped order, dividing by the wrong total, reading a weight as a probability of truth), compute both lines from the simulation, and let the caption say what the wrong version would *do* ("it walks uphill"). Best after the worked example, when the right version is fresh. Set `flMistake: 0` on the next beat. |
| **F0. Change the input, solve again** | 1–3 | `flSet: 'name'`, `flStep` 0 → n | `FORMULA.sets = { name: steps }` holds a variation: the same formula on a changed input (a missing space, a doubled η). Predict first if you can. The board re-renders with the new rows; the caption says what changed in the answer and **why**. This is the test that the learner can use the formula, not just follow it. |
| **F. Exit: back to the mechanism** | 1 | `fl: 0` | The room closes and the stage returns, **showing the result working in the mechanism**: the worked example's output is the arrow, the step or the bar on stage. The caption ties the two together ("that output is exactly the end of the chain…"). Lint errors if there's no exit beat or the lab is still open on the last beat. |

## 3. Visualising hard operations (the intuition pad)

The pad (`FORMULA.pad(S, svg)`, an SVG 640×360) draws the operation the current term or step performs, from the simulation's numbers. Choose what the operation *actually does*:

| Operation | Show it as |
|---|---|
| **Summation Σ** | the individual terms as bars or arrows, collected one by one into a running total |
| **Dot product** | matching components side by side, each pair multiplying into a bar, the bars adding into one number |
| **Matrix multiplication** | one row of the left matrix sliding along one column of the right, producing one cell; then the grid filling |
| **Derivative** | a curve, a tangent at the current point, and its slope as rise/run as the point moves |
| **Integral** | the area under a curve accumulating strip by strip, with the running total |
| **Softmax** | scores → eˣ (all positive, gaps become ratios) → ÷ total (shares that add up to 1), three columns |
| **Vector operations** | arrows on a plane: addition head to tail, scaling as stretching, projection as a shadow. Never give arbitrary embedding axes human meanings unless the example was built that way and says so. |
| **Probability distribution** | a fixed amount of mass spread over the outcomes as bars or area, moving when conditioned |
| **Element-wise ⊙, chain rule** | two aligned vectors, each slot multiplied; the chain as a product of local slopes along a path |

Reuse the stage's own objects where you can (a small copy of the plane, the same bars). The pad belongs to the lab's identity, so it's chalk and colour on the board, not a screenshot of the stage.

**Units and dimensions.** When a quantity has a unit (m/s², tokens, comparisons) or a shape (4 × 4, one number per parameter), put it in `terms[id].unit`; it shows as a small tag in the term's note. A unit check is often the fastest way to see why a formula is built the way it is ("η has no unit of its own: it turns a slope into a step").

## 4. The worked example on the board

Each step in `FORMULA.steps` is one row: `{ op, tex, why }`.

- **Use the running example.** Its real numbers, computed by the simulation (`fmt(...)` inside template strings), never typed by hand. In a deep-learning topic solve **one row or one element**, the smallest slice that still shows every operation (bank's row, not the 4×4 matrix).
- **One transformation per row.** Substitute → evaluate one sub-expression → replace it by its value → the next operation. `y = 2(4) + 3` → `2 × 4 = 8` → `y = 8 + 3` → `y = 11` is the grain.
- **Mark what's happening.** `\ev{…}` is the part being evaluated (yellow, the "highlighted now" colour). `\res{…}` is the value it produced (orange, the "step/update" colour). On the current row both glow, so the viewer sees the input of the operation and its result together. Lint warns if a row after the first marks neither.
- **`why` is required:** the rule that makes the step valid ("a dot product multiplies matching components and adds them"; "eˣ is positive and increasing, so order is kept"). Lint errors without it. It's on screen under the current row while that row is current.
- **Earlier rows stay up, dimmed.** Every intermediate value stays visible; only the newest row is lit. Never show the finished calculation before its steps.
- **Check every row** in the lab (`lab.py` CHECK lines) like any other number. The rows are on-screen text, so `companion.mjs` finds them.

## 5. Pacing, narration, colour

- **The voice and the picture move together.** The caption of a beat narrates exactly the term lit or the row arriving in that beat. Never narrate a formula over an unrelated picture.
- **Narrate meaning, not numbers** (style guide § 6). The board carries the numbers; say a number only when it's the result the lesson needs ("river's score", "river gets 49%"), not each component.
- **Give transformations time.** Steps use `T: 2–2.5`. Let the reading-time default set `dur`. Don't put two operations in one beat.
- **Colours are the stage's colours.** Each term's `color` is the colour its object has on stage (Q purple, K teal, V coral, the loss red, the gradient yellow). The room has its own identity (graph-paper board, chalk text, the MATH FORMULA badge) but no new colour meanings.
- **The room is opaque.** While `fl = 1` the stage is hidden, so the frame metrics come from the board. The pad is the hero there: make it big and coloured by value, like any stage.

## 6. What the lab is not

- Not a slide of the formula with bullet points: every term has a picture, every step a rule.
- Not where a formula is first *introduced* from nothing: the picture comes first, then the morph or the lab.
- Not a derivation dump: the full derivation is in `<slug>.study.md`. The lab shows the spine and one real calculation.
- Not the default for every equation: small ones stay inline. The lab is for the maths that the subject's understanding depends on.
- Not compulsory: no hard central equation, no lab. Leave `FORMULA` undeclared and the engine region stays inert.
