# Lessons from building v1 and v2

These are concrete mistakes that only showed up in screenshots or in the user's reaction. Check for each one before you deliver.

## What the user wants (and rejected)
- **Rejected (v1):** a 9-section scrolling lesson page (overview, intuition, lab, steps, math, example, applications, summary, quiz) with sliders. They felt it was a textbook chapter, not an explanation.
- **Wanted (v2):** something that plays like a Welch Labs or 3b1b video: one phenomenon, a running example, morphs, captions, 3D they can orbit and zoom, pause-and-predict moments, one live tweak, hover for exact numbers, a chapter map, and a hidden code panel.
- They know the basics and want depth: the real mechanism and the real maths, with no hand-waving and no beginner padding.
- "The explainer is a phenomenon, how it's visually seen, that's it." No filler sections.

## Visual pitfalls (all found in screenshots, never by the error checker)
- **HTML labels show through 3D surfaces.** Floor tick labels ended up on top of the bowl. Fade floor labels with `surfOp`.
- **Faint leftovers clutter.** A tag at 0.2 opacity still reads as noise. Labels need a threshold (`clamp((op - 0.3) / 0.7)`) or should go to 0.
- **Arrows on the floor under a translucent surface look muddy.** Draw them with `depthTest: false` and a high `renderOrder`.
- **A camera looking along a path hides the motion.** In the descent beat the path pointed at the camera and looked like a vertical line. Aim perpendicular to the motion and raise elevation until the near rim stops hiding the bottom.
- **Labels near the right edge get clipped by the side panel.** Anchor labels on the side away from `#side`.
- **Duplicate markers.** A slice sphere plus the ball meant two white blobs at the same spot. Use one marker per concept.
- **Off-surface motion is fine but needs framing.** A diverging run leaves the drawn domain. Use a side camera that shows the zig-zag climbing, and pull back.
- **Small KaTeX in labels.** Use `\dfrac` and the `big` class (19px), or fractions shrink to unreadable.
- **On phones the hint overlaps the caption.** Hide the hint below 760px, and check the 390×844 screenshot.
- **A scene with nothing to show at the end.** The recap had a faint floor behind it. Set scene opacities to 0 on the recap beat.

## Truth pitfalls
- Tune the example in `node -e` **before** writing captions. The first "too small" learning rate (0.05) reached 0.58 after 30 steps, which isn't slow at all. 0.02 (reaching 1.86) shows it.
- Make every number a computed caption function. Hand-typed numbers drift the moment you change a default.
- State thresholds from theory and check them in the tweak beat with probe. For example, bouncing starts at η > 1/λ and blow-up at η > 2/λ. Classify the user's run from the actual path.

## Environment
- **The desktop app's built-in browser pane has WebGL turned off.** Three.js fails there with "Error creating WebGL context". Don't verify 3D there. Use `scripts/probe.mjs` / `scripts/beats.sh` (headless Chromium with SwiftShader). Tell the user to open the file in their normal browser (`xdg-open file.html` / `open` / `start`).
- The template shows a friendly "needs WebGL" screen instead of crashing. Keep it.
- Parallel headless Chromes under software WebGL sometimes drop a screenshot. `beats.sh` runs sequentially for that reason.
- No manim, ffmpeg or LaTeX is installed. The user chose the HTML player over MP4.
