# Learner profile: who the explainer is for

Every decision about depth, prerequisites, maths and code is made against this profile. It describes the skill's main user. If someone else uses the skill, edit this file. Nothing else needs to change.

## Background

| Area | Level | What it means for the explainer |
|---|---|---|
| Python, OOP | Intermediate | Assume it. Never explain a loop, a function or a class. |
| NumPy, Pandas | Familiar | Assume arrays, broadcasting basics, `@`, `.mean(axis=…)`. Say what a reshape or `keepdims` is for when it carries the maths. |
| PyTorch | Familiar | Assume tensors, `nn.Module`, `.backward()` as a call. Don't assume they know *what* autograd computes or why shapes come out as they do. |
| Basic ML | Studied, fragmented | They have met most names (loss, gradient, softmax, attention, PCA) but often can't derive them or rebuild them from scratch. Re-ground each name in the running example. |
| Calculus | **Weaker** | Derivatives as slopes: probably fine. Partial derivatives, the chain rule across several variables, gradients as vectors, Taylor approximations: **check, don't assume.** |
| Linear algebra | **Weaker** | Vectors and dot products: probably fine. Matrix multiplication as a map, shapes through a product, projections, eigenvectors, rank: **check, don't assume.** |
| Probability, statistics | **Weaker** | Mean and variance: fine. Conditional probability, Bayes, likelihood, expectation, covariance, distributions as objects: **check, don't assume.** |
| Mathematical reasoning | Developing | Follows a derivation when every step is justified. Gets lost when a step is skipped or a formula appears without a source. |

**The rule:** an intermediate programming background is not advanced maths. Never let fluency in `torch` stand in for knowing what the tensor operation means mathematically.

## How they learn best (in priority order when space is short)

1. **See it.** Dynamic, geometric pictures of the mechanism, closer to 3Blue1Brown than to slides. Comparisons between states (before and after, good and bad η).
2. **Every step has a reason.** No formula appears without where it came from. No jump between two lines without saying why it's allowed.
3. **Real maths, not only intuition.** Definitions, notation, derivations, shapes, assumptions, limits. Introduced only after the foundations they rest on.
4. **Code they can run.** NumPy first, then PyTorch where the topic lives in PyTorch. Real numbers, real shapes.
5. **Make it stick.** Prediction, reconstructing equations, explaining from memory, spaced revision.
6. **Challenge.** Accessible but not shallow. The goal is research-level understanding over time, so don't round off the hard part.

## Goal

AI Engineer now, Machine Learning Engineer later. Every explainer should leave them able to: explain the mechanism, derive the central equation, implement it in NumPy and PyTorch, predict what a parameter change does, say where it fails, and connect it to a real system.

## What has already been covered

Before deciding what to assume, look at what is already in the output folder (`ml-viz/*.html` and `ml-viz/*.study.md`). A topic with an explainer there has been seen once. Reference it instead of re-teaching it ("same ball-on-a-surface picture as the gradient-descent explainer"), unless the user says they've forgotten it.

## What the user rejected (still holds)

The scrolling lesson page with overview, applications and quiz sections (v1). The player stays one phenomenon on one stage. Everything in this profile that sounds like "more content" goes into the companion files (`style-guide.md` § 1), not into the player.
