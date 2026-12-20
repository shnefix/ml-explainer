# Mathematical reasoning: from the picture to an equation the learner can rebuild

Showing an equation next to an animation is not the same as understanding it. The aim: **after the explainer, the learner can reconstruct the central equation from scratch and say why each piece is there.** This file says which equations get that treatment, the eight layers of it, and how the layers split between the player (picture first, one step per beat) and the study companion (the full derivation, every step justified).

## Contents
1. Which equations get the full treatment
2. The eight layers (A–H)
3. Where each layer lives
4. Writing a derivation step
5. Shapes
6. Notation conventions
7. Worked example: the gradient-descent update rule

---

## 1. Which equations

Pick **1–3 central equations** per explainer: the ones the mechanism *is* (the update rule, the chain-rule recursion, softmax(QKᵀ/√d)V, the eigen-equation Σv = λv). They get all eight layers.

**How each one is shown in the player depends on how hard it is:** inline, decomposed on the stage, or in the **Math Formula lab**, a separate room where the hard central equation is taken apart term by term and a real case is solved on the board (`math-formula-lab.md` § 1 has the table).

Supporting equations (the MSE, an output-size formula) get meaning and a numerical check, plus a one-line origin if it isn't obvious. Trivial ones (a mean) get nothing extra. **Depth follows conceptual importance and difficulty, not equation count.** Don't turn a definition into a lengthy derivation.

## 2. The eight layers

| | Layer | The learner can answer… |
|---|---|---|
| **A** | **Meaning** | What does it describe? What is every symbol? |
| **B** | **Origin** | Why would anyone write this down? What problem forces it? |
| **C** | **Derivation** | What are the steps from things I already accept, and why is each step valid? |
| **D** | **Numbers** | What does it give on the running example: inputs, intermediate values, result? |
| **E** | **Geometry** | What is it on screen? Which object, arrow, slope, area or shadow? |
| **F** | **Shapes** | What are the dimensions, why are they compatible, what comes out? |
| **G** | **Parameters** | What happens when each knob changes, and why? |
| **H** | **Assumptions and limits** | When does it hold? What breaks it? |

Skip a layer only when it can't apply (F for scalar maths, G with no parameter).

## 3. Where each layer lives

| Layer | In the player | In the companion (`<slug>.study.md` / `lab.py`) |
|---|---|---|
| A Meaning | The morph: each symbol flies in from the object it names, keeping its colour. A "where" line on the equation card can define symbols the picture can't show. For a hard central equation: the lab's component phase, one lit term at a time | Symbol glossary table |
| B Origin | The naive attempt and the question: the formula should feel *forced* | One paragraph: the problem, and why this is the answer |
| C Derivation | **Derivation beats** (`role: 'derive'`): one step per beat, each shown on the picture. The `#arith` card carries the arithmetic line by line, once. | The full derivation, every step with its justification (§ 4) |
| D Numbers | Captions as computed functions, the arithmetic card, hover tooltips; for a hard central equation, the lab's worked example, one justified transformation per beat | Worked numbers (from `lab.py` output) |
| E Geometry | It *is* the player | One sentence per equation pointing back to the beat that shows it |
| F Shapes | Hover shows a tensor's shape; one caption names the key product's shapes if it matters | Shape table (§ 5); the PyTorch lab asserts them |
| G Parameters | The tweak beat and the stress-it chapter, with the "why" in one deeper fact (the curvature card) | "What changes when…" lines with computed numbers |
| H Assumptions | One caption or a `role: 'limit'` beat when the failure is visual | Assumptions and limits list |

The player shows the derivation's **spine**, one picture per step. The companion holds the **full argument**. A player beat never shows more than one line of new algebra.

## 4. Writing a derivation step

Each step in the companion is three things: **the line, the rule that allows it, and (if it isn't obvious) what it means.**

```
L(w, b) = (1/3) Σᵢ (w xᵢ + b − yᵢ)²         definition: mean of the squared misses
∂L/∂w   = (1/3) Σᵢ 2 (w xᵢ + b − yᵢ) · xᵢ    chain rule on each square: d(u²)/dw = 2u · du/dw, and du/dw = xᵢ
        = (2/3) Σᵢ rᵢ xᵢ                     name the miss rᵢ = w xᵢ + b − yᵢ
```

Rules:
- **No silent jumps.** If a step uses a rule (chain rule, linearity of the sum, Σxᵢ = 0 because x is centred, the transpose of a product), name the rule.
- **Flag the conceptually hard steps** and slow down there: the multivariable chain rule summing over paths, why the gradient is the steepest direction, why the eigenvector maximises variance (the Lagrangian step), why dividing by √d keeps softmax from saturating.
- **Check every step numerically** on the running example in `lab.py`: compute both sides of each identity and assert they're equal. A derivation that passes on numbers is much harder to get subtly wrong.
- **End with the reconstruction prompt**: the few facts from which the learner can re-derive the equation without notes ("loss is a mean of squares → chain rule → the miss times the input").

## 5. Shapes

For any topic with vectors, matrices or tensors, the companion has a shape table for the running example, and the PyTorch lab asserts every shape in it:

| Tensor | Shape | Meaning |
|---|---|---|
| X | (n, d) = (4, 3) | 4 tokens, 3 features each |
| W_Q | (d, d_k) = (3, 2) | projects a token to a 2-D query |
| Q = X W_Q | (4, 3)·(3, 2) → (4, 2) | inner dimensions match (3), outer dimensions survive |
| Q Kᵀ | (4, 2)·(2, 4) → (4, 4) | one score per (query, key) pair |

Say the compatibility rule once: (a, **b**)·(**b**, c) → (a, c). Say what each axis *means*, not just its size. Note where the framework's layout differs from the maths (PyTorch's `nn.Linear` stores W as (out, in) and computes x Wᵀ; `Conv2d` wants (N, C, H, W)).

## 6. Notation conventions

- Keep the player's colours in the companion's prose where it helps (name the colour: "the blue slope ∂L/∂w").
- θ for all parameters, η for learning rate, L for the loss, ∇ for the gradient, ŷ for predictions, r for residuals. Bold or uppercase for matrices (X, W) and lowercase for vectors and scalars. Define any symbol the first time it appears, even a standard one.
- In Markdown, use `$…$` and `$$…$$` (GitHub and most viewers render them). In Anki cards, use `\(…\)` and `\[…\]` (`knowledge-retention.md` § 4).

## 7. Worked example: the gradient-descent update rule

θₜ₊₁ = θₜ − η ∇L(θₜ). What the full treatment looks like (the companion at `assets/companion-example/gradient-descent.study.md` has the complete version):

- **A.** θ = (w, b) is the current parameters, L(θ) the loss (a mean of squared misses), ∇L(θ) the vector of partial derivatives, and η > 0 the step size.
- **B.** We can't see the surface (drawing it is grid search), only the loss and its slope where we stand. Question: which small step lowers L the most?
- **C.** First-order Taylor: L(θ + δ) ≈ L(θ) + ∇L·δ. For a step of fixed length, ∇L·δ = |∇L||δ|cos φ is most negative when φ = π, so δ points along −∇L. Scaling it gives δ = −η∇L, and then ΔL ≈ −η|∇L|² < 0 for small η. The approximation is the reason η must be small.
- **D.** At (−1, 4.5): r = (5.5, 1.5, 0.5), ∇L = (−3.33, 5.00). η = 0.3 moves to (0.0, 3.0), and L drops from 10.92 to 3.00.
- **E.** The yellow arrow is ∇L; the orange arrow is −η∇L; the ball moves along the orange arrow.
- **F.** θ and ∇L have the same shape: (2,) here, (d,) for d parameters. That's why "one slope per parameter, one step each" generalises.
- **G.** For this quadratic loss each direction has curvature λ. Its distance to the minimum is multiplied by (1 − ηλ) each step: smooth for η < 1/λ, bouncing for 1/λ < η < 2/λ, diverging for η > 2/λ. Here λ_b = 2 and λ_w = 4/3.
- **H.** Assumes L is differentiable and the Taylor approximation holds over one step. On non-convex losses it finds *a* local minimum or saddle point, not *the* minimum. The exact curvature thresholds hold for quadratics. Elsewhere they hold only locally.
