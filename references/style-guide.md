# Style guide: how the best ML explainers work, as rules

The user ranks these channels. For visuals: Welch Labs > 3Blue1Brown > StatQuest > Reducible. For explanation: Andrej Karpathy. Every explainer combines their techniques. When two rules conflict, the higher-ranked channel wins.

## Contents
1. The core difference from a "lesson page"
2. Rules by channel
3. The beat recipe
4. Visual language (palette, type, motion)
5. Writing captions
6. Choosing the running example
7. When to use 3D

---

## 1. The core difference

An explainer is **one phenomenon, shown**. It isn't a web page *about* a topic. That rules out overview cards, an applications list, a quiz section, and a scrolling layout. The user rejected exactly that format (v1).

What it is: a full-screen player that tells one story on one stage. It has a single question, one example that stays on screen the whole time, and objects that change shape instead of being swapped out. It runs as long as the phenomenon needs and stops there.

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
| 1. The question | Welch Labs | The running example, big and centred. What's wrong, measured with a real number. One question. |
| 2. The naive attempt | Reducible | The obvious approach, run for real on the example, and where it fails or blows up. |
| 3. Build the mechanism | Karpathy + StatQuest + 3b1b | The core, one piece per beat, on the running example. The arithmetic shown once. A pause-and-predict at the key decision. Then the mechanism runs. |
| 4. The rule | 3b1b | Rewind to one moment. Labels fly from the picture into the formula, colours unchanged. |
| 5. Stress it | StatQuest + Welch Labs | Change one knob (learning rate, k, temperature…), predict first, then show the failure modes, then a "Your turn" tweak beat. Explain why with one deeper fact (curvature, variance…). |
| 6. Zoom out | Welch Labs | Pull back to real scale (millions of parameters, a real model). Then a 3-line recap. |

Rename the chapters to suit the topic, and merge or skip one if the phenomenon doesn't need it. A typical explainer has **20–32 beats and runs 4–6 minutes**, but length follows the phenomenon. Never pad it.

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

## 5. Writing captions

- One or two sentences, at most about 230 characters. The viewer reads while watching.
- Use the same colour spans as the visuals: `<b class="cw">w</b>`, `<b class="cl">L</b>`, `<b class="cg">∇L</b>`.
- **Every number in a caption is computed.** Make the caption a function, `cap: () => \`... ${fmt(P0.L)} ...\``, so it can't drift from the simulation.
- Write like a person talking: "It's a terrible fit." "That's the whole question." No textbook voice.
- Point at the screen: "Look at the line in the corner", "the orange arrow".
- Captions that pose a question come before a predict beat. The answer comes in the next beat, not the same one.

## 6. Choosing the running example

- Pick the smallest example that still shows the whole phenomenon (for example 3 points with 2 parameters, so the loss is a surface you can see).
- Pick values so the key numbers are clean (−3.33, 5.00, 10.92 → 3.00) and the interesting regimes are reachable. Simulate it in `node -e` first and tune until each regime is clear. For example, the "too small" learning rate had to be 0.02, not 0.05, before it looked slow.
- If you can, centre the data or choose it so the directions decouple. Then the deeper "why" (curvature per direction) is exact and easy to state.
- It must not be degenerate. A perfect fit (L = 0) or symmetric data hides the phenomenon.

## 7. When to use 3D

Use 3D when depth carries meaning: loss surfaces, decision boundaries over 2 features, embeddings in 3D, a network's layers in space, a kernel sliding over a volume. The viewer can always orbit, pan and zoom, and the scripted camera takes over again when they press reset.

Use 2D when the idea is a matrix, a sequence, a tree or a 1-D curve (attention weights, tokenisation, a decision tree, an activation function). 3D for its own sake makes these harder to read. 2D topics still use the same player, timeline, captions, morphs and chapter map. Only the stage changes (see `engine.md` § 2D stage).
