# Style guide: how the best ML explainers work, as rules

The user ranks these channels. For visuals: Welch Labs > 3Blue1Brown > StatQuest > Reducible. For explanation: Andrej Karpathy. Every explainer combines their techniques. When two rules conflict, the higher-ranked channel wins.

## Contents
1. The core difference from a "lesson page"
2. Rules by channel
3. The beat recipe
4. Visual language (palette, type, motion)
5. The frame: what makes it look like the video
6. Writing captions
7. Choosing the running example
8. Choosing the stage and representation
9. Visual completeness (mandatory)

---

## 1. The core difference

An explainer is **one phenomenon, taught**. It isn't a web page *about* a topic. That rules out overview cards, an applications list, a quiz section, and a scrolling layout. The user rejected exactly that format (v1). What makes it exceptional is not how it looks but whether a learner comes out understanding: the teaching path in `instructional-design.md` § 6 decides the story, and this guide decides how the story looks and sounds.

What it is: a full-screen player that tells one story on one stage. It has a single question, one example that stays on screen the whole time, and objects that change shape instead of being swapped out. It runs as long as the phenomenon needs and stops there. What the learner needs beyond the player (the full derivation, the lab, recall questions, cards) goes in the companion files next to it, never on the stage.

**Never in the player:** overview, vocabulary or glossary sections; an applications list (one real use is *shown working*, `role: 'apply'`); a quiz block (checkpoints sit where the learner should think, at most about one per five beats); more than one derivation line per beat; more than 8 lines in the code panel; reference lists (one caption may say "Rumelhart et al., 1986"). Limits and misconceptions are run on the example and seen to fail, not listed.

## 2. Rules by channel

### Welch Labs (top for visuals)
- **Start with a concrete mystery** about a concrete thing ("how does a model find the best line without trying them all?"), never "today we'll learn X".
- **Use one running example and never drop it.** The same 3 points, the same token, the same image, from the first beat to the last.
- **Change levels by moving the camera.** Zoom from the whole into one part and back out, instead of cutting to a new scene.
- **Every number on screen is real**, computed by the simulation on the page.
- Dark stage, few colours, each colour with one fixed meaning.
- Use history when the ideas really arrived in that order.

### 3Blue1Brown
- **Morph, don't replace.** A label on the picture slides into its slot in the equation, and a grid of dots rises into a surface. Things don't pop in.
- **Colour links symbols to pictures.** If w is blue in the equation, the w axis, the w slope and the w code comment are blue too.
- **Picture first, formula last.** By the time the formula appears, it should read as shorthand for something already seen.
- **Ask before answering**, with a pause-and-predict beat at the key decision.
- One new thing at a time. Dim everything else (lower opacity) instead of removing it.

### StatQuest
- **Use tiny numbers.** 3 to 6 data points with round values, so every calculation fits on screen.
- **Don't skip steps the first time.** Show the arithmetic once, line by line, with the real numbers (`⅔(−5.5 + 0 + 0.5) = −3.33`). Later passes can go fast.
- **Signpost constantly.** The chapter label sits above the caption, and the chapter map always shows where you are.
- Repeat the procedure with different values (for example the learning-rate chapter) until the pattern sticks.

### Reducible
- **Show the naive attempt and where it breaks** before the real method (for example grid search, then counting how its cost explodes). The design of the real method should feel forced by that failure.
- For algorithms, show the data structure changing step by step.

### Andrej Karpathy (top for explanation)
- **Build from zero, one piece at a time.** Each beat adds exactly one concept.
- **Start from the smallest example that still works**, then zoom out to real scale at the end.
- **Show the real code.** A NumPy panel for each scene computes exactly what's on screen, with the on-screen numbers in its comments.
- Say plainly which part is the core idea and which part is a detail.

## 3. The beat recipe

| Chapter | Taken from | On screen |
|---|---|---|
| 1. The question *(hook)* | Welch Labs | The running example, big and centred. What's wrong, measured with a real number. One question. Never a definition. |
| 2. The naive attempt *(problem)* | Reducible | The obvious approach, run for real on the example, and where it fails or blows up. The concept should feel necessary before it appears. |
| 3. Build the mechanism *(intuition, build, example)* | Karpathy + StatQuest + 3b1b | The idea in plain terms (an analogy only with its limit, `role: 'analogy'`). Then the core, one piece per beat, on the running example, solved step by step with every intermediate result. Bridge beats (`role: 'bridge'`) teach a shaky prerequisite right before its first use (`prerequisites.md`). The arithmetic shown once (`role: 'derive'`). A pause-and-predict at the key decision. Then the mechanism runs. |
| 4. The rule *(formal)* | 3b1b | Rewind to one moment. The derivation's spine, one step per beat on the picture (`role: 'derive'`), then labels fly from the picture into the formula, colours unchanged (`mathematical-reasoning.md`). |
| 5. Stress it *(mechanism, limits)* | StatQuest + Welch Labs | Change one knob (learning rate, k, temperature…), predict first, then show the failure modes (`role: 'limit'`), then a "Your turn" tweak beat. Explain why with one deeper fact (curvature, variance…). If the stage allows, change the world too: move the pattern, change the prior, a second start (`role: 'transfer'`). |
| 6. Zoom out *(apply)* | Welch Labs | One real use shown working (`role: 'apply'`): the real code running on the example, the real model's scale, a real problem solved. Not a list of applications. |
| 7. Make it yours *(consolidate)* | instructional design | A visual recap built from the stage's objects, the concept map (`role: 'connect'`), a new input run through the whole mechanism, predicted first (`role: 'transfer'`), a reasoning question (`role: 'check'`), and the bridge to the next topic (`instructional-design.md` § 10). Can merge with 6. |

Checkpoints fall inside chapters 3–7, one before each important reveal, in different kinds (`instructional-design.md` § 8). The first caption of every chapter is a transition: it says what the previous chapter left open.

Rename the chapters to suit the topic, and merge or skip one if the subject doesn't need it; write the stages each chapter carries into `TEACH.stages` and the reason for any skipped stage into `TEACH.skip`. A typical explainer has **24–40 beats and runs 5–8 minutes**, but length follows the subject: a simple concept is shorter, and it is never padded.

## 4. Visual language

**Stage:** near-black `#0b0d10` and dark only, like the channels. Text is `#e6e8eb`, secondary text `#8b95a3`.

**Colour meanings.** Keep these fixed across every explainer so the user carries the code from one to the next:

| Token | Hex | Means |
|---|---|---|
| `--w` | `#58C4DD` | the first parameter / weights / the x-like direction |
| `--b` | `#83C167` | the second parameter / bias / the other direction |
| `--loss` | `#FC6255` | loss, error, misses, "bad" |
| `--grad` | `#F4D345` | the gradient / the quantity being highlighted right now |
| `--step` | `#FF9F43` | an update, a step, the learning rate η |
| white | `#ffffff` | the current state: the ball, data points, the current line |

When a topic has more roles (Q/K/V, classes, tokens), add tokens from the same Manim-like family (`#9A72AC` purple, `#E07A5F` coral, `#5CD0B3` teal) and write the legend into the caption that first uses them. **Never** reuse a colour with a different meaning.

**Surfaces:** colour by value, from dark teal (good/low) through violet to pink (bad/high), plus a faint white wire mesh at 0.16 opacity. Light it softly (ambient 0.55, one key light, one cool rim light).

**Type:** Inter for UI and captions, KaTeX for maths, JetBrains Mono for numbers and code.

**Motion:**
- Every move is the mechanism doing something. No decorative motion.
- Transitions use ease-in-out cubic over 1.5–4 s. Discrete steps advance linearly, and each step is a small hop, because a step is a jump, not a slide.
- Camera moves are slow and deliberate. In every scene, aim the camera **perpendicular to the thing that moves** (a path, a slice, a zig-zag) so it reads as motion across the screen, not toward the viewer.

## 5. The frame: what makes it look like the video

The user's favourite explainer is the gradient-descent template. Next to the ones they found flat (attention, RAG, CNN), the story structure is the same. The difference is the frame. Measured on beat screenshots with `scripts/frame.mjs`:

| | Stage filled | Vivid colour | Change per beat |
|---|---|---|---|
| Gradient descent (the bar) | 30% | 24% | 12.5 |
| Attention, RAG, CNN | 4–10% | 2–4% | 4.5–7 |

The flat ones read like slides: a small diagram in a black frame, white lines, grey boxes, bar charts and text panels, with the same framing for 30 beats. The rules:

1. **One hero object fills the stage.** It's something with area: a surface, a field, a volume, a lit grid. When it's the subject it fills about half the stage, and in close-ups it runs off the edges. Never a small figure in the corner of a black screen.
2. **Colour by value, on the hero.** The quantity the story is about is the hero's colour (and its height, in 3D): the loss as a teal → violet → pink surface, attention weights as a heat field, activations as a glowing grid. White lines and grey boxes are only for annotation.
3. **The camera re-frames every beat.** Wide, then close on the part that's changing, then side-on, then top-down. Every beat changes something you can see: the framing, the hero's shape, or something moving. Two beats in a row with the same picture is a slide show.
4. **Something physically moves.** A ball rolls, a kernel sweeps, tokens get pulled together, dots rise into a surface. Find the motion inside the mechanism and make it the main event. Numbers changing inside a panel don't count.
5. **Keep text off the stage.** Exact numbers live in hover tooltips, one small corner inset and the code panel. A panel full of sentences or labelled bars is a hero moment that flies in and back out (`heroTransform`), not furniture that stays for the whole video.
6. **Measure it.** After `beats.sh`, run `node scripts/frame.mjs <shots>`. It checks the averages against fill ≥ 20%, colour ≥ 12% and change ≥ 8, and names the thin, grey and static beats. Below the bar means the frame needs work even when lint is clean.

**Finding the hero for an abstract idea** (these show what to look for; they aren't fixed designs):
- **Attention:** the query × key weights as a heat-coloured landscape of pillars. The output vector is pulled towards the tall ones, visibly.
- **Convolution:** the image as a lit height-map. The kernel is a glowing tile sweeping across it, and the feature map rises as a second surface beside it, cell by cell.
- **Embeddings and retrieval:** a large lit sphere with cosine similarity to the query painted on its surface as a heat field. The top-k region glows, rather than sitting as thin arrows in empty space.
- **K-means:** points on a floor, with each centroid's distance as a cone. The lower envelope of the cones is the assignment, coloured by cluster, so the Voronoi regions appear as the cones' intersections.
- **Backprop:** the network's layers in space. The gradient flows backwards as light along the edges, with thickness and colour set by its magnitude.
- **Positional encoding:** two clock dials (fast hand 1 rad/slot, slow hand 1/100 rad/slot) with a swept wedge and the tip's height and sideways drop-lines feeding the four PE cells. Show the slot number failing first, then the fast hand's near-repeat (slot 6, slot 44), then the slow hand fixing it. Only then unroll the readings into waves and give the formula (episode 1 of the transformer series).
- **Softmax and temperature:** the logits as pillars, coloured by probability. Changing the temperature melts them flat or sharpens them into one spike.

## 6. Writing captions

Every mechanism caption says **why**, **what to notice**, **what it means** or **how it connects** to the step before; a caption that only narrates motion fails (`instructional-design.md` § 7). It should sound like a teacher talking to one student, never like documentation.

- One or two sentences, at most about 230 characters. The viewer reads while watching.
- Use the same colour spans as the visuals: `<b class="cw">w</b>`, `<b class="cl">L</b>`, `<b class="cg">∇L</b>`.
- **Every number in a caption is computed.** Make the caption a function, `cap: () => \`... ${fmt(P0.L)} ...\``, so it can't drift from the simulation.
- Write like a person talking: "It's a terrible fit." "That's the whole question." No textbook voice.
- Point at the screen: "Look at the line in the corner", "the orange arrow".
- Captions that pose a question come before a predict beat. The answer comes in the next beat, not the same one.

### Don't read inspectable numbers aloud
The narrator teaches the meaning; the visualisation carries the numerical detail. Keep every value on screen (and hoverable) so the learner can inspect it at their own pace, and don't narrate what they can already read.
- **Learned vectors and embeddings:** highlight the selected vector or row and say what it represents and why it matters. Never list its components.
- **Values changing in training:** highlight the changes visually and say the model learned these parameters. Don't enumerate before/after values.
- **Calculations:** say a number only when the viewer needs it to follow this calculation, comparison or operation (e.g. "3 times 2 is 6, the biggest score").
- **Significant single values:** do name a number when it carries the lesson: a token ID, a dimension, a probability, a calculation's result.
- Test: if deleting the number from the caption loses nothing the screen doesn't already show, delete it. A computed `${fmt(...)}` is still required for every number that stays.

## 7. Choosing the running example

**The running example is a real thing, and the viewer watches the process happen to it.** Not a box labelled "input": a sentence on a page, a photo, a small table of houses, a stack of documents, a ball on a landscape. The viewer should feel they're *watching the concept happen*, not reading a diagram about it.

- **Start from something recognisable, with meaningful input and output.** The input is something a person would actually feed the system; the output is something they'd care about (a token-ID sequence a model reads, a retrieved passage and the answer it supports, a predicted class).
- **Animate the process, not just the result.** Show each intermediate transformation on that example (the sentence splitting, the pieces getting IDs) and say *why* it happens.
- **Name the bridge between the example and the abstraction.** One caption says which part of the real thing becomes which technical object ("each piece is a token; its number is its row in the vocabulary").
- **Return to it.** When a new idea arrives, show it acting on the same example, so every abstraction hangs on something already seen. A second example is for transfer (`instructional-design.md` § 14), not a replacement.
- **It must teach.** An example that only decorates (a book drawn behind a token list that never interacts with it) fails. Test: delete the example; if nothing in the explanation is lost, it was decoration.
- **Real, but honest.** A real sentence is tokenised with a real (or faithfully simplified, labelled) vocabulary; toy 2-D embeddings say they're toy; a projection says it's a projection (`scientific-accuracy.md` § 3).

These show the idea; they're not fixed designs. Choose the most natural real example for each concept:

| Concept | Concrete example and what the viewer watches |
|---|---|
| Tokenisation | a sentence on a book page gets highlighted, then split: spaces stay attached, punctuation separates, a rare word breaks into sub-words, each piece drops into its vocabulary slot and takes its ID |
| Embeddings | the same words and short sentences become vectors; similar ones end up near each other, and the distance is the number |
| Attention | one real sentence; one word asks, the others answer, and its vector visibly moves toward the word that settles its meaning |
| RAG | a small shelf of real documents; the question is embedded, passages light up by similarity, the top ones are pulled out and quoted into the answer |
| Gradient descent | a ball on the loss landscape of a real fit; each roll is one update, and the line in the inset improves with it |
| Neural networks | a real input (a handwritten digit) flows through the layers as glowing activations to a class probability |

**Then make it small.** Within that real example:

- Pick the smallest instance that still shows the whole phenomenon (for example 3 points with 2 parameters, so the loss is a surface you can see).
- Pick values so the key numbers are clean (−3.33, 5.00, 10.92 → 3.00) and the interesting regimes are reachable. Simulate it in `node -e` first and tune until each regime is clear. For example, the "too small" learning rate had to be 0.02, not 0.05, before it looked slow.
- If you can, centre the data or choose it so the directions decouple. Then the deeper "why" (curvature per direction) is exact and easy to state.
- It must not be degenerate. A perfect fit (L = 0) or symmetric data hides the phenomenon.


## 8. Choosing the stage and representation

**Choose the simplest representation that accurately carries the structure.** For most ML topics that's 3D, because a third axis carries a real quantity, and the user's quality bar is a 3D explainer. But 3D is never required for its own sake. A height that means nothing is decoration, and a 768-D embedding drawn as a 3-D point cloud must say it's a projection (`scientific-accuracy.md` § 3).

**Ask whether the third axis can carry something real:**
- **A value:** height = loss, score, attention weight, activation, probability, distance or density. That turns any matrix or grid into a landscape (attention weights, a feature map, a kernel, a confusion matrix) and any 2D point set into a field (the k-means objective, a classifier's confidence).
- **A dimension of the data:** embeddings (as a labelled projection), a decision boundary over 2 features, PCA from 3 dimensions.
- **Structure in space:** a network's layers, an RNN unrolled over time steps, the volume a kernel slides over, a tree grown downwards.

If it can, use 3D (`assets/player-template.html`). If it can't, use 2D (`assets/player-template-2d.html`, `engine.md` § 11): strings and tokenisation, the text rules of one decision tree, a single 1-D function graph, a probability table, a timeline of algorithm steps. **Say in the delivery message which you chose and why.**

**Match the treatment to the topic type.** This is a starting point, not a rule; the phenomenon decides.

| Topic type | What the hero usually is | Typical representation |
|---|---|---|
| Linear algebra | vectors and the grid a matrix transforms; projections as shadows; eigenvectors as directions that only stretch | 2D plane, or 3D when the matrix is 3×3 |
| Calculus | a curve or surface with tangent lines/planes; slopes as arrows; a nudge propagating | 1-D graph (2D) or a surface (3D) |
| Probability | a distribution as area or height; sampling as dots landing; conditioning as dimming | 2D bars/areas; 3D only for a joint distribution of two variables |
| Statistics | the data cloud, an estimator moving as data arrives, sampling distributions | 2D scatter/histogram; 3D for 3-feature data |
| Optimisation | the loss surface and the parameter trajectory | 3D surface (the template) |
| Neural networks | layers in space, activations as glowing nodes, gradients as light along edges | 3D structure, or a 2D graph for tiny nets |
| Computer vision | the image as a lit height-map, the kernel sweeping, feature maps rising | 3D height-maps, or 2D grids |
| NLP | tokens as vectors, attention as a weighted landscape, context pulling vectors | 3D landscape, or a projected embedding space (labelled as such) |
| Systems | components, data flowing, queues building, the bottleneck lighting up | 2D diagram with motion; 3D only if the space means something |
| Algorithms | the data structure changing state step by step, a counter for the cost | 2D, with `LINEAR` steps |
| Programming | the code beside the state it produces: variables, the call stack, references between objects | 2D, code panel open and synced |
| Physics | the physical system moving under its real law, forces as arrows, units on every quantity | 2D side view, or 3D when the motion is spatial |
| Economics | the curves or the table, the actors' moves animated towards the outcome | 2D graph |

What each subject needs taught (not only drawn) is in `subject-playbooks.md`.

**Other shapes that are often clearer than a stage of arrows:** a matrix or grid for structured data (heat-coloured, never a table of digits), a graph for relationships, a timeline for sequential mechanisms, a geometric transformation for linear maps.

**The frame rules (§ 5) apply to every representation.** A 2D explainer also needs a hero that fills the stage, colour by value, and change in every beat. The 2D template is the attention explainer, which the user found flat (frame score: 4% fill): copy its mechanics (SVG stage, zoom and pan, portrait layout), not its look. If the simplest accurate representation genuinely can't reach the frame bar without decoration, prefer accuracy and say so (`evaluation-guide.md` § 5).

In 3D the viewer can always orbit, pan and zoom, and the scripted camera takes over again when they press reset. Keep 3D readable with the label rules in `lessons.md`: threshold faint labels, and fade labels that would show through surfaces.

## 9. Visual completeness (mandatory)

The player teaches **through** the picture. It is not a narrated lecture with occasional diagrams. **Nothing essential may stay visually unexplained.**

1. **No invisible concepts.** Every concept, component, mechanism, operation, transformation or relationship the viewer needs is *drawn*, its visual encoding is *said* in a caption ("each bar is one token's score"), and it is *connected* to what is already on stage. Mentioning a thing is not teaching it.
2. **No unexplained dependencies.** Before a beat relies on a prerequisite, check that it has been shown — in an earlier beat, or assumed by `learner-profile.md`. If neither, give it a compact visual first (a bridge beat or an inset; `prerequisites.md` ladder). No jargon as a shortcut. (This sharpens "skip what's known": profile-assumed ideas still need no beat, but anything *not* assumed must be seen, not just named.)
3. **Visualise mechanisms, not just components.** Show the parts, their internal structure when it matters, the connections, the **direction of flow**, the **transformation between stages**, and the inputs, intermediate results and outputs as actual values. A row of labelled boxes is not a mechanism. If a caption says "multiply", "normalise", "sum", "project", the viewer watches it happen to real numbers.
4. **The real input goes in and the real output comes out.** The running example (§ 7) is on stage at the start in its real form, every stage of the mechanism acts on it visibly, and the end of the mechanism is its real output. A process shown only on placeholder shapes is not visible enough.
5. **Progressive construction.** Build the diagram one meaningful element or operation per beat, explain it, then fold it into the growing picture (dim, don't remove). Never open on the full complicated diagram.
6. **Strict caption–visual consistency.** No caption describes something as shown that is not on screen *in that beat's end state*. If the script needs an idea that isn't drawn yet, stop and add the beat that draws it.

### The audit (run on the beat script, then again on the screenshots)

Make a table in the plan/scratch notes, one row per item:

| Item (concept / prerequisite / operation / transformation) | First mentioned (beat) | First drawn (beat) | Encoding stated? | Linked to earlier elements? |

1. List every important concept in the captions and code panel.
2. List every prerequisite they depend on.
3. List every operation and transformation described.
4. Each needs a "first drawn" beat **≤** its "first mentioned" beat (or a profile assumption cited).
5. Read each beat's caption against its `beat-NN.png`: every noun and verb that matters is visible there.
6. Walk the whole mechanism input → output on the screenshots alone: no step may need imagining.

Any blank or late cell is a defect: add or reorder beats until the table is clean. Final standard: **the viewer never has to invent a missing component, connection, operation or transformation.**
