# Visual completeness and explanation consistency (mandatory)

The player teaches **through** the picture. It is not a narrated lecture with occasional diagrams. **Nothing essential may stay visually unexplained.**

## The rules

1. **No invisible concepts.** Every concept, component, mechanism, operation, transformation or relationship the viewer needs is *drawn*, its visual encoding is *said* in a caption ("each bar is one token's score"), and it is *connected* to what is already on stage. Mentioning a thing is not teaching it.
2. **No unexplained dependencies.** Before a beat relies on a prerequisite, check that it has been shown — in an earlier beat, or assumed by `learner-profile.md`. If neither, give it a compact visual first (a bridge beat or an inset; `prerequisites.md` ladder). No jargon as a shortcut. (This sharpens "skip what's known": profile-assumed ideas still need no beat, but anything *not* assumed must be seen, not just named.)
3. **Visualise mechanisms, not just components.** Show the parts, their internal structure when it matters, the connections, the **direction of flow**, the **transformation between stages**, and the inputs, intermediate results and outputs as actual values. A row of labelled boxes is not a mechanism. If a caption says "multiply", "normalise", "sum", "project", the viewer watches it happen to real numbers.
4. **The real input goes in and the real output comes out.** The running example (style guide § 7) is on stage at the start in its real form, every stage of the mechanism acts on it visibly, and the end of the mechanism is its real output. A process shown only on placeholder shapes is not visible enough.
5. **Progressive construction.** Build the diagram one meaningful element or operation per beat, explain it, then fold it into the growing picture (dim, don't remove). Never open on the full complicated diagram.
6. **Strict caption–visual consistency.** No caption describes something as shown that is not on screen *in that beat's end state*. If the script needs an idea that isn't drawn yet, stop and add the beat that draws it.

## The audit (run on the beat script, then again on the screenshots)

Make a table in the plan/scratch notes, one row per item:

| Item (concept / prerequisite / operation / transformation) | First mentioned (beat) | First drawn (beat) | Encoding stated? | Linked to earlier elements? |

1. List every important concept in the captions and code panel.
2. List every prerequisite they depend on.
3. List every operation and transformation described.
4. Each needs a "first drawn" beat **≤** its "first mentioned" beat (or a profile assumption cited).
5. Read each beat's caption against its `beat-NN.png`: every noun and verb that matters is visible there.
6. Walk the whole mechanism input → output on the screenshots alone: no step may need imagining.

Any blank or late cell is a defect: add or reorder beats until the table is clean. Final standard: **the viewer never has to invent a missing component, connection, operation or transformation.**
