# Prerequisites: adaptive, minimal, on the running example

Understanding backprop takes more than reading a network diagram. It needs derivatives, partial derivatives, the chain rule and matrix products. This file is how the skill finds those dependencies and decides, for each one, the smallest thing that will do. It is **not** a mandatory prerequisite course. Most explainers need zero to two bridges.

## Contents
1. The procedure
2. The dependency map (candidates, not a checklist)
3. The intervention ladder
4. Bridge beats: how to teach a prerequisite inside the player
5. Signals that move a decision up or down
6. Examples

---

## 1. The procedure

During the plan sheet (`instructional-design.md` § 1):

1. **List** the concepts the explanation *uses*: every operation that appears in an equation, a caption or the code panel. Use § 2 as a prompt, then add what this specific example needs.
2. **Classify** each one against `learner-profile.md`: *assumed* (programming, basic algebra, mean), *probably fine* (slope, vector, dot product), *likely trouble* (partial derivatives, the multivariable chain rule, matrix shapes, conditional probability, eigenvectors, expectation).
3. **Find the critical ones**: the prerequisites the central mechanism can't be understood without. A prerequisite that's only mentioned in passing is never critical.
4. **Pick a rung** on the ladder (§ 3) for each one, the lowest that works. Write a one-line reason.
5. **Check the budget**: at most **3 bridge beats** in one player. If more are needed, the topic is too far ahead of the foundations. Split off a prerequisite episode (rung 4) and say so.

Write the result into the plan sheet as one line per prerequisite: `chain rule (multivariable): likely trouble, critical → bridge beat on the 1-1-1 chain before the network`.

## 2. The dependency map

Candidate dependencies for common topics. These are prompts for step 1, not a list to show the user.

| Topic | Candidate prerequisites (critical ones in **bold**) |
|---|---|
| Gradient descent | functions of two variables, **partial derivative**, **gradient as a vector**, directional derivative (why −∇L is steepest), curvature (for the learning-rate story) |
| Backpropagation | derivative, **chain rule**, **multivariable chain rule (sum over paths)**, partial derivatives, matrix multiplication and shapes (for the vectorised form) |
| Attention | vectors, **dot product as similarity**, **matrix multiplication and shapes**, **softmax**, weighted average |
| Transformers | embeddings, matrix operations, attention, softmax, residual connections, layer norm, probability over a vocabulary |
| Embeddings / RAG | vectors, dot product, **cosine similarity**, norms, nearest neighbours |
| PCA | mean centring, **variance**, **covariance matrix**, projection onto a unit vector, **eigenvectors and eigenvalues** |
| Bayesian inference | **conditional probability**, **Bayes' theorem**, prior, likelihood, normalisation |
| SVM | dot product, **projection and distance to a hyperplane**, constrained optimisation (margin), Lagrange multipliers (only for the dual) |
| CNNs | matrices as images, **convolution as a sliding dot product**, **output-size arithmetic** (kernel, stride, padding), channels as a dimension |
| k-means | Euclidean distance, mean, objective function |
| Softmax / cross-entropy | exponentials, logarithms, **probability distribution**, log-likelihood |
| Regularisation | norms (L1, L2), the loss as a sum of terms, overfitting |
| Diffusion | Gaussian noise, **conditional distributions**, the reparameterisation trick, expectation |
| Tensor operations / autograd | **shapes and broadcasting**, **computational graph**, chain rule |

## 3. The intervention ladder

Pick the lowest rung that will work.

| Rung | When | What to do | Cost |
|---|---|---|---|
| **0. Assume** | Profile says assumed, or the user said they know it, or an earlier explainer in `ml-viz/` covered it | Nothing. At most a pointer: "the same slope as in the gradient-descent explainer". | 0 |
| **1. Inline clause** | Simple, and the picture already shows it | Half a sentence in the caption that uses it: "the dot product, which is large when two arrows point the same way, …". A hover tooltip can carry the definition. | 0 beats |
| **2. Bridge beat** | Moderately hard *and* critical, and it can be shown on the running example | 1–3 beats right before the first use, on the same stage, tagged `role: 'bridge'` (§ 4). | 1–3 beats |
| **3. Companion** | Needed for the derivation but not for seeing the mechanism | A short "Before you start" entry in `<slug>.study.md` with a worked example on the same numbers. The player stays lean. | 0 beats |
| **4. Separate episode** | Essential *and* substantially more advanced (eigenvectors before PCA, Bayes before variational inference) | Say so plainly in the delivery message. Offer it as episode 0 of a series, or as the next explainer to build. Don't build it unasked. | another explainer |

**Never** generate a separate lesson for every prerequisite. **Never** re-teach what the learner already knows. Repetition costs attention and makes the explainer feel like the rejected v1 page.

## 4. Bridge beats

A bridge beat teaches a prerequisite **on the running example, on the same stage**, right before the mechanism needs it. It's a camera move or an extra object, not a new scene. Good bridges are already in the quality-bar template:

- **Partial derivative** (gradient descent): "Freeze b and vary only w. That slices the surface into a parabola. Its slope where we stand is ∂L/∂w." The slice *is* the definition, shown.
- **Gradient as a vector**: the two slopes placed head to tail make one arrow.

More patterns:
- **Chain rule** (before backprop): one input → one hidden → one output. Nudge the input by 0.01 and show each downstream nudge, with the ratio at each link. Then multiply the ratios and compare with the end-to-end nudge, using real numbers.
- **Dot product** (before attention): two arrows on the plane, the shadow of one on the other, the number. Rotate one arrow and watch the number change sign.
- **Softmax**: the scores as pillars; exponentiate (they all grow, the big one more); divide by the sum (they become a distribution). Three numbers, three beats at most.
- **Covariance** (before PCA): the point cloud with the mean subtracted, and the products xᵢyᵢ coloured by sign (positive quadrants versus negative).
- **Conditional probability** (before Bayes): a population grid. Condition by dimming everything outside the evidence, then count.
- **Output size** (before a CNN): the kernel sliding, with a counter of positions, then the formula ⌊(n + 2p − k)/s⌋ + 1 morphing out of the count.

Rules:
- A bridge uses the running example's numbers or a sub-part of it (one neuron of the network, one row of the matrix). Never a separate toy.
- One idea per bridge beat. It ends on the fact the next beat needs.
- Captions say why the bridge is there in a few words ("To see why, we need one tool first: …"), never "Prerequisite: …".
- Tag it `role: 'bridge'`. It counts against the 3-bridge budget.

## 5. Signals that move a decision

Move **down** a rung (less teaching) when:
- the user says they know it ("I get the idea of gradients"),
- an earlier explainer in the output folder covered it,
- the user asks for an advanced framing ("explain the dual of the SVM").

Move **up** a rung (more teaching) when:
- the user says they've forgotten or never got it ("I never understood eigenvectors"),
- the concept is critical *and* listed as weaker in the profile,
- the derivation can't be followed without it.

When the request gives no signal, use the profile. If a prerequisite sits between rung 2 and rung 4 and the choice really matters (PCA with no eigenvector background), say what you chose in the delivery message in one line. Don't stop to ask.

## 6. Examples

**"Help me understand backpropagation."** Chain rule: likely trouble, critical, so rung 2 (one bridge beat on a 1-1-1 chain using the network's own first weight). Multivariable chain rule (sum over paths): likely trouble, critical, so rung 2 (a second bridge where two paths meet). Partial derivatives: covered by the gradient-descent explainer, so rung 0 with a pointer. Matrix shapes for the vectorised form: needed for the derivation, not for seeing it, so rung 3 (companion "Shapes" section and lab).

**"Animate attention."** Dot product: probably fine, rung 1 (an inline clause plus a tooltip). Softmax: critical and moderately hard, so rung 2 (one bridge beat on the actual four scores). Matrix shapes (n×d · d×n): rung 3, in the companion's shape table and the PyTorch lab.

**"How does PCA find its directions?"** Variance: rung 1. Covariance: critical, so rung 2. Eigenvectors: critical and advanced. If the user gives no signal, rung 2 with a geometric bridge (the covariance matrix maps a circle of unit vectors to an ellipse; the eigenvectors are the directions that only stretch), and offer an eigenvector episode in the delivery message.
