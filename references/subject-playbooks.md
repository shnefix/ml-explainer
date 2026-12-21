# Subject playbooks: the teaching method changes with the subject

The teaching path (`instructional-design.md` § 6) is the same for every subject. What goes on the stage is not. A sorting algorithm is understood through its state changing; a physical law through a diagram, units and an experiment; a model through data flowing and shapes. Pick the playbook that fits (`TEACH.subject`), and use it to decide the hero, the worked example, what the checkpoints ask and what the "apply" stage shows.

These are starting points, not templates. A topic that sits between two subjects (the maths of an ML method) takes from both.

## Contents
1. Choosing the playbook
2. The playbooks: `ml`, `deep-learning`, `llm`, `maths`, `statistics`, `algorithms`, `programming`, `systems`, `physics`, `economics`, `other`
3. What stays the same everywhere

---

## 1. Choosing the playbook

Ask what the learner must be able to *do* at the end (the objectives). That names the subject better than the topic's title does:

| If the learner must… | Playbook |
|---|---|
| say how a model learns from data or makes a prediction | `ml` |
| follow tensors through layers, forwards and backwards | `deep-learning` |
| follow text becoming tokens, vectors, probabilities, text | `llm` |
| see why a statement is true and compute with it | `maths` |
| reason about uncertainty, samples and estimates | `statistics` |
| trace a procedure by hand and say what it costs | `algorithms` |
| predict what a piece of code does, line by line | `programming` |
| say how components interact, and where the bottleneck is | `systems` |
| predict what a physical system does and why | `physics` |
| predict how people, prices or quantities respond | `economics` |

## 2. The playbooks

Each lists what to put first on the stage (**prioritise**), the natural **hero** and **worked example**, what **checkpoints** should ask, what **apply** and **limits** look like, and the traps.

### `ml`: machine learning
- **Prioritise:** data flow, the model, the training loop, the loss, parameter updates, predictions, evaluation, with numbers small enough to compute by hand.
- **Hero:** the loss surface, the decision boundary over the data, the fitted curve moving.
- **Worked example:** a tiny real dataset (3–6 points) through one full loop: predict, measure the error, update, predict again.
- **Checkpoints:** which way a parameter moves; compute one update; what a hyperparameter change does; what's wrong with this training curve.
- **Apply:** the same loop at real scale, or the library call that does it. **Limits:** overfitting, bad hyperparameters, assumptions about the data.
- **Traps:** a picture of training with no data in it; "the model learns" with no update shown.

### `deep-learning`
- **Prioritise:** tensor shapes at every step, the forward pass, the computational graph, backpropagation, matrix operations, activations, gradients.
- **Hero:** the network in space with activations as light and gradients flowing back along the edges; a matrix as a heat grid.
- **Worked example:** one input through a network small enough to hold every number, forwards then backwards, shapes written at each layer.
- **Checkpoints:** the shape after this layer; the local derivative at this node; which gradient vanishes and why; find the shape bug.
- **Apply:** the PyTorch lines that do the same thing, checked against the hand computation. **Limits:** vanishing and exploding gradients, dead units, cost.
- **Traps:** boxes labelled "layer" with nothing computed inside; a chain rule stated but never multiplied out.

### `llm`: language models
- **Prioritise:** the text transformations in order (text → tokens → IDs → embeddings → attention → logits → probabilities → sampled token), context windows, autoregressive generation.
- **Hero:** a real sentence being transformed; an attention field; the next-token distribution as pillars.
- **Worked example:** one real sentence, start to end, with a real or faithfully simplified vocabulary.
- **Checkpoints:** how a new word splits; which token gets the most weight; what temperature does to this distribution; what the model can't see.
- **Apply:** the tokenizer or model call on the same sentence. **Limits:** what's invisible to the model (letters inside a token), context limits, and that **attention weights are not an explanation of the model's reasoning**: say so whenever they're shown.
- **Traps:** human-meaningful axes on learned embeddings; "the model understands"; toy numbers presented as a real model's.

### `maths`
- **Prioritise:** geometric intuition, a visual representation of each object, symbol-by-symbol decomposition, numerical calculation, the *idea* of the proof, relationships between objects.
- **Hero:** the geometric object itself: the grid a matrix transforms, the area under a curve, the tangent line.
- **Worked example:** one concrete instance computed in full, then one varied.
- **Checkpoints:** compute it; what happens to the picture when this symbol changes; which step of this argument is invalid; say why the theorem needs its hypothesis.
- **Apply:** a problem the result solves. **Limits:** the hypotheses, and a counterexample when one is dropped.
- **Traps:** a formula with no picture; a proof read line by line with no idea behind it. The Math Formula lab is usually the centre of the explainer here (`math-formula-lab.md`).

### `statistics`: probability and statistics
- **Prioritise:** concrete randomness first (dice, cards, a jar, a real survey), distributions as area or mass, sampling as dots landing, conditioning as dimming, the estimate moving as data arrives.
- **Hero:** the distribution, or the sample building up.
- **Worked example:** a small table of counts, worked to a probability or an estimate.
- **Checkpoints:** compute a conditional probability from the table; which way the posterior moves; what's wrong with this conclusion (base rate, confounding).
- **Apply:** a real decision the number feeds. **Limits:** the assumptions (independence, sample size) and the classic misreadings (p-values, base rates).
- **Traps:** formulas before counts. Count first, then write the fraction.

### `algorithms`
- **Prioritise:** the initial state, each individual operation, the state transition it causes, the data structure, the execution trace, time and space cost, edge cases.
- **Hero:** the data structure itself, large, coloured by value or by role (sorted / unsorted / being compared).
- **Worked example:** a small concrete input (6–8 elements) traced with nothing skipped, a counter for the operations being counted.
- **Checkpoints:** which element moves next; how many comparisons this step takes; find the bug in this version; what input is the worst case.
- **Apply:** where the standard library uses it and why. **Limits:** worst cases, memory, stability, the input sizes where a "slower" method wins.
- **Traps:** the animation of a sort with no reason given for any swap; complexity stated without counting anything. Count the operations on screen, then read the formula off the count. Steps go in `LINEAR`.

### `programming`
- **Prioritise:** actual code, variable states, execution order, function calls and the call stack, data transformations, memory and object relationships when they matter, a real bug and its debugging.
- **Hero:** the code beside the state it produces: the stack growing, objects and the references between them.
- **Worked example:** a short real program executed line by line, the code panel open and synced (`lines`, `vars`), every variable's value visible.
- **Checkpoints:** what does this line print; what is in this variable now; which line has the bug; explain why the two names point at the same list.
- **Apply:** the pattern in real code. **Limits:** the gotchas (aliasing, mutation, scope, off-by-one).
- **Traps:** describing code instead of running it. The code panel is part of the stage here, not hidden.

### `systems`
- **Prioritise:** the components, what flows between them, queues and waiting, the bottleneck, failure and recovery.
- **Hero:** the data in motion through the system, the bottleneck lighting up.
- **Worked example:** one request (or a small burst) followed end to end with real timings.
- **Checkpoints:** where the queue builds; what happens when this component fails; compute the throughput.
- **Apply:** a named real system. **Limits:** the trade-off it makes (consistency, latency, cost).
- **Traps:** an architecture diagram with arrows and nothing moving.

### `physics`
- **Prioritise:** physical intuition, a diagram of the situation, the forces and interactions, units on every quantity, the equations, a real experiment.
- **Hero:** the physical system itself, moving under its real law, with vectors drawn on it.
- **Worked example:** one concrete situation with numbers and units, predicted, computed, then run and compared.
- **Checkpoints:** predict what the system does before it's released; compute a quantity with its unit; which force is missing from this diagram; what changes on the Moon.
- **Apply:** a measurement or device that relies on it. **Limits:** the idealisations (no friction, small angle, point mass) and what breaks when they fail.
- **Traps:** equations without units; an animation that isn't integrating the real law. The simulation *is* the experiment: it must compute the motion, and the lab reproduces it.

### `economics` (and other social-science models)
- **Prioritise:** a concrete market or decision with a few actors and real-looking numbers, what each actor wants, how they respond to a change, the diagram (supply and demand, a payoff table), the equilibrium as the outcome of moves.
- **Hero:** the curves or the table, with the actors' moves animated towards the outcome.
- **Worked example:** one change (a tax, a price cap) followed through each actor's response to the new outcome.
- **Checkpoints:** which way the price moves; compute the new quantity; what's wrong with this argument ("prices rose, so demand fell, so prices fall").
- **Apply:** a real episode. **Limits:** the assumptions (rational actors, perfect information), stated as assumptions of the *model*.
- **Traps:** presenting a model's conclusion as a fact about the world.

### `other`
Use the path as it stands, and write in the plan sheet which three things this subject most needs shown.

## 3. What stays the same everywhere

Whatever the subject: the problem comes before the solution, one new idea per beat, a real example worked with every intermediate result, the formula taken apart and never just displayed, checkpoints before the reveals, the limits said out loud, every number computed by the page and reproduced by the lab, and the frame rules of the style guide (§ 5). The learner profile (`learner-profile.md`) still applies outside ML: strong at code, less sure of the maths, wants rigour.

The companion follows the subject too: `lab.py` reproduces the trace of an algorithm, integrates the physical law, or recomputes the table; PyTorch appears only where the subject lives there (`TORCH n/a` otherwise).
