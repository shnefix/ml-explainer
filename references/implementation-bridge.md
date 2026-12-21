# Implementation bridge: picture → NumPy → PyTorch

The learner programs better than they derive, so code is their strongest route into the maths. They must also be able to rebuild the mechanism themselves in the framework they'll use at work. This file defines three representations of one phenomenon, all producing **the same numbers**, and the `lab.py` contract that makes that checkable.

## Contents
1. The three levels
2. Level 1: the code panel inside the player (unchanged)
3. Level 2 and 3: `<slug>.lab.py`
4. The CHECK protocol (how numbers are kept consistent)
5. When PyTorch is relevant, and when it isn't
6. Framework mappings that trip people up
7. The practice version: blanks to fill in

---

## 1. The three levels

| Level | Where | What it shows | Size |
|---|---|---|---|
| **1. Visual mechanism** | The player, with its code panel | What happens, and the scene's maths in 4–8 lines of NumPy per scene | small |
| **2. Maths + NumPy** | `<slug>.lab.py`, part 1 | A complete, compact implementation from scratch. Every intermediate value the player shows, every derivation step checked numerically, and the experiments (the tweak's regimes, the transfer scenario) | ~60–150 lines |
| **3. PyTorch** | `<slug>.lab.py`, part 2 (when relevant, § 5) | The same mechanism with tensors, autograd, `torch.nn` and `torch.optim`, asserted equal to part 1, with shapes asserted | ~30–80 lines |

Not every topic needs level 3. No topic gets more than 8 lines per scene inside the player.

## 2. Level 1: the code panel

Unchanged from `engine.md` § 10: `CODE[key] = [title, source]`, 4–8 lines of NumPy computing exactly the scene, with the on-screen numbers in comments. It's hidden by default. It's the bridge from the picture to the lab: a learner who opens it should recognise the same lines in `lab.py`.

## 3. `<slug>.lab.py`

One runnable file, next to the player, with the same stem. Structure:

```python
"""<Topic>: the lab for ml-viz/<slug>.html

Run:  python3 <slug>.lab.py
Part 1 reproduces every number in the player with NumPy and checks the derivation numerically.
Part 2 (PyTorch) builds the same thing with autograd/nn and asserts it matches part 1.
Part 3 runs the experiments: the knob's regimes and the transfer scenario.
"""
from decimal import Decimal, ROUND_HALF_UP
import numpy as np

def check(name, value, decimals=2):        # prints a CHECK line the companion checker compares to the player
    # rounds like the player's JS toFixed (ties away from zero); Python's f"{v:.1f}" prints 14.25 as 14.2, JS as 14.3
    q = Decimal(float(value)).quantize(Decimal(1).scaleb(-decimals), rounding=ROUND_HALF_UP)
    print(f"CHECK {name} {q:f}")   # :f = never exponent notation (Decimal prints 3.48E-7 otherwise)

# ---- Part 1: NumPy, from scratch (same names and values as the player's section 1) ----
...
# derivation identities, checked numerically:
assert np.isclose(dw_formula, dw_finite_difference, atol=1e-6)

# ---- Part 2: PyTorch ----
try:
    import torch
except ImportError:
    print("TORCH skipped (torch not installed)")
else:
    ...
    assert torch.allclose(...); assert X_t.shape == (4, 3)
    print("TORCH ok")

# ---- Part 3: experiments ----
...
```

Rules:
- **Same running example, same names** as the player's section 1. `x = np.array([-1., 0., 1.])` in the player means the same line in the lab.
- **Reproduce, then verify.** Every number the player states is printed as a `CHECK` line (§ 4). Every identity the derivation relies on is `assert`ed numerically, often against a finite difference: (L(θ + h) − L(θ − h)) / 2h.
- **Shapes are asserted**, not commented: `assert Q.shape == (4, 2)`.
- **Deterministic.** Fixed seeds, no downloads, no files written. It runs in a few seconds on a CPU.
- **Standard library + NumPy for part 1.** PyTorch only in part 2, imported inside `try/except ImportError` so the lab still runs without it. It must print exactly one of `TORCH ok`, `TORCH skipped (…)` or `TORCH n/a (reason)`. Use `n/a` when level 3 isn't relevant (§ 5).
- **Explain the important operations** in short comments that name the maths ("# chain rule: dL/dh = dL/dy · w2"), not the Python.
- **The experiments section** runs the tweak's regimes and the transfer scenario from the plan sheet, and prints `CHECK` lines for the numbers the study companion quotes.
- **Plain ASCII** in code (`-3.33`, not `−3.33`).

## 4. The CHECK protocol

Numbers drift when the player, the code and the notes are written separately. The protocol makes drift a failing check:

- `lab.py` prints `CHECK <name> <value>` for every number it reproduces, **formatted the way the player shows it** (same decimals).
- `scripts/companion.mjs` runs the lab, then loads the player in headless Chromium and collects every number the player can show: captions, predict cards, card text, KaTeX source and the code panel. **Every CHECK value named in the player must appear there.** Prefix a name with `x_` for numbers that exist only in the companion (the transfer scenario on a different function). Those are checked against the study notes instead.
- Every decimal number in `<slug>.study.md` must equal a CHECK value or a number shown in the player. A number in the notes that nothing computed is a failing check.

Formatting: the player's `fmt` uses JavaScript's `toFixed`, which rounds exact ties away from zero. Python's `f"{v:.1f}"` rounds them to even. The gradient-descent lab's first run printed the diverging loss 14.25 as 14.2 while the player showed 14.3. Always use the `check()` helper above, which rounds like `toFixed`. Never format CHECK values with an f-string.

## 5. When PyTorch is relevant

Use level 3 when the mechanism is **something you build or train in PyTorch**: anything with gradients (autograd *is* backprop), layers (`nn.Linear`, `nn.Conv2d`, `nn.MultiheadAttention`, `nn.Embedding`, `nn.LayerNorm`), optimisers (`torch.optim.SGD`/`Adam`), losses (`nn.CrossEntropyLoss`), and tensor-shape mechanics (batching, broadcasting, `view` versus `permute`).

Skip it (print `TORCH n/a (…)`) when the topic is mathematics that PyTorch adds nothing to: Bayes' theorem, eigenvectors on their own, k-means (use NumPy; scikit-learn's `KMeans` may be shown as an extra in part 3 only if installed), decision-tree splits, the bias–variance decomposition. **Don't force PyTorch into unrelated subjects.**

What level 3 should teach, by topic:

| Topic | The PyTorch part |
|---|---|
| Gradient descent | `requires_grad`, `loss.backward()`, `.grad` equals the hand-derived slopes; `torch.optim.SGD(lr=…)` reproduces the path; then `nn.Linear(1, 1)` + `nn.MSELoss` |
| Backprop | the same network as tensors; `.backward()` equals the hand chain rule for every weight; `retain_grad()` on hidden activations to see the backward signal |
| Attention | Q, K, V via matrices; scores, softmax and output by hand, compared with `F.scaled_dot_product_attention`; shapes at every step |
| CNN | manual sliding dot product → NumPy → `nn.Conv2d` with the same kernel loaded into `.weight`; input/output shapes (N, C, H, W); output-size formula versus `.shape` |
| Embeddings / retrieval | `nn.Embedding` lookups, cosine similarity with `F.cosine_similarity`, top-k with `torch.topk` |

## 6. Framework mappings that trip people up

Put the relevant one in the lab as a comment and in the companion's misconceptions:

- **`nn.Conv2d` computes cross-correlation**, with no kernel flip. The maths textbook's convolution flips the kernel. With a learned kernel the difference doesn't matter, but a hand-made "edge detector" copied from a textbook comes out mirrored.
- **`nn.Linear(in, out)` stores `weight` as (out, in)** and computes `x @ W.T + b`.
- **`nn.CrossEntropyLoss` takes logits**, not probabilities. It applies log-softmax itself.
- **`loss.backward()` accumulates** into `.grad`, so call `optimizer.zero_grad()` each step.
- **`nn.MSELoss` averages** over every element by default (`reduction='mean'`), which sets the gradient's scale.
- **`F.scaled_dot_product_attention` expects (…, L, E)** and scales by 1/√E by default.
- **Batch dimension first**: a single example needs `unsqueeze(0)`.

## 7. The practice version: blanks to fill in

Reading a finished lab isn't implementing. End **3–8 key lines** of `lab.py` with `#? hint`:

```python
dw = 2 * np.mean(r * x)          #? the slope along w: chain rule on r², averaged over the points
```

`companion.mjs` then writes `<slug>.practice.py` (also `node scripts/practice.mjs <lab>`): each marked right-hand side becomes `BLANK(n, "hint")`, the run stops at the first empty blank, and every CHECK is compared with the finished lab's value, so a wrong line is named at once. Never edit the practice file; it is regenerated.

- Mark the lines that **are** the mechanism (the score, the scaling, the backward step), not setup, printing or plotting.
- One complete line each: an assignment or a `return`.
- The hint says what the line must compute and any shape or variable name needed, never the code. Check that no comment nearby gives it away.
- A CHECK or assert should follow soon after, or a wrong line goes unnoticed.
