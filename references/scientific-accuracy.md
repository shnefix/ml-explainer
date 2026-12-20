# Scientific accuracy: correct numbers are not enough

An explainer can be numerically perfect for its example and still teach a false generalisation ("the gradient always points at the minimum", "embeddings live in 3D", "attention is the model's explanation"). This file covers what to verify, how to label simplifications, and how to cite sources without making any up.

## Contents
1. What to verify (the checklist)
2. Simulation honesty
3. Labelling simplifications
4. Assumptions and limits
5. Sources: when, which, and never fabricated
6. Reference shelf (verified, for common topics)

---

## 1. What to verify

Run through this before delivery. The automatic checks cover some of it (marked ⚙). The rest is your reading of `captions.txt`, the screenshots and `lab.py`.

**Mathematical correctness**
- [ ] Every formula is the standard one, or the difference is stated (a ½ in the MSE, scaling by 1/√d, biased versus unbiased variance).
- [ ] ⚙ Every number in the player is computed by its simulation (lint, autograde `computed`).
- [ ] ⚙ `lab.py` reproduces the player's numbers independently (companion CHECK lines).
- [ ] ⚙ Derivation identities hold numerically (asserts in `lab.py`, often against finite differences).
- [ ] ⚙ Intermediate values add up to the final ones (the arithmetic card's lines sum to the slope shown).
- [ ] ⚙ Dimensions are consistent (shape asserts in the PyTorch lab).
- [ ] Units, where the topic has them (seconds, bytes, FLOPs, probabilities in [0, 1]), are stated and consistent.

**Simulation correctness**
- [ ] The animation shows the mechanism it claims to. The ball moves to the computed next point, not along a pretty curve. The output arrow is the computed weighted sum.
- [ ] Interpolation between beats is presentation only. Where the in-between frames could be read as the mechanism (a discrete step drawn as a slide), use `LINEAR` and hops (`engine.md` § 1).
- [ ] No arbitrary motion added for spectacle. Every movement is the mechanism doing something (style guide § 4).
- [ ] The tweak verdict is classified from the actual run, and its thresholds match theory (⚙ autograde `tweak`; check them with probe).

**Generalisation correctness**
- [ ] Each sentence that generalises ("always", "never", "every network") is true beyond the example. If it's only true here, say "here".
- [ ] The running example is not degenerate in a way that hides the phenomenon (style guide § 7), and its special properties are named when they matter ("x is centred, so the two directions decouple; in general they don't").

## 2. Simulation honesty

The scene is a pure function of time computed from the example. Three things are allowed and must not be confused with the mechanism:
- **Easing and camera moves**: presentation.
- **Visual scaling**: the gradient drawn at 0.3× length, a height scale on the loss. Say so the first time ("drawn here at 0.3× length").
- **Clipping**: a diverging path stops drawing at a cap. Say it blew up, with the last computed values.

Anything else that moves must be computed.

## 3. Labelling simplifications

Every visual element is one of four kinds. When it isn't the first, the viewer must be told once, in a caption, a tooltip or the companion's "What the picture simplifies" section:

| Kind | Example | How to label it |
|---|---|---|
| **Actual model** | The exact 3-point MSE surface; the actual 4×4 attention weights | nothing needed |
| **Simplified model** | A 2-2-1 network standing in for a deep net; 2 parameters instead of millions | "A real network has millions of these; the rule is the same." |
| **Projection or approximation** | 768-D embeddings drawn on a 3-D sphere (via PCA or by construction); a loss slice through 2 of many dimensions | "Drawn in 3D; real embeddings have hundreds of dimensions. Angles are what carry over, and even those only approximately." |
| **Illustrative analogy** | The ball "rolling" (no momentum in plain GD); attention as "looking at" | Use it, then say once where it breaks: "unlike a real ball, it has no momentum: each step uses only the slope where it stands." |

**Distinctions that must never blur** (put both sides on screen, same example, when the topic has both):
- **Training vs inference.** What is learned once, offline (a merge list, weights, a vocabulary) vs what runs on each input. Say which phase each beat shows.
- **Identifiers vs representations.** A token ID is an index; the embedding row it selects is the learned vector. Never call an ID a "representation" or say the model sees characters it only sees through IDs.
- **This model vs every model.** Numbers and behaviours specific to one tokenizer/model/library version are labelled with its name ("in Qwen2.5's tokenizer…"); the general rule is stated separately.
- **Analogy vs mechanism.** Each analogy gets one line on where it breaks (`instructional-design.md` § 9).
- **Educational knob vs real parameter.** Say whether a slider is something practitioners actually set, and when (at training time, at inference, never).

**Never let a projection suggest its true dimensionality.** Never let an analogy stand in for the mechanism without saying where it stops.

## 4. Assumptions and limits

Each central equation gets its assumptions written down (layer H in `mathematical-reasoning.md`). Common ones:

| Topic | Assumptions worth stating |
|---|---|
| Gradient descent | differentiable loss; small enough η for the linear approximation; convexity for "finds the global minimum" |
| Backprop | differentiable (or subdifferentiable, e.g. ReLU at 0) operations; computes exact gradients of the *given* graph, not "how the brain learns" |
| Attention | weights are a softmax over similarity, not a faithful explanation of the model's reasoning; O(n²) in sequence length |
| PCA | linear structure; variance as the measure of information; sensitive to feature scaling |
| k-means | spherical, similar-sized clusters; k given; local minima depend on initialisation |
| Bayes | the prior and likelihood are the right model; independence assumptions (naive Bayes) |
| SVM | linear separability for the hard margin; feature scaling matters |
| Softmax / cross-entropy | outputs as probabilities is a modelling choice; overconfidence and calibration |

The honest limit often makes the best `role: 'limit'` beat: a computed failure on the same example.

## 5. Sources

**When:** established technical concepts get a short source list in the companion (`## Sources`, 2–5 entries). Research claims get the primary source ("attention was introduced in…"), and framework behaviour gets the official documentation. A simple, standard fact (the derivative of x²) gets no citation. **The player stays uncluttered:** at most one name-and-year in a caption, when the history is the story.

**Which:** prefer original papers for research claims; established textbooks and university course notes for standard maths and ML; the official framework documentation for implementation details (PyTorch docs for `Conv2d`'s layout).

**Never fabricate.** A citation is only written if you are certain it exists with those authors, title and year. Use the shelf below, or a source you have just opened (web search or fetch, if available, then cite what you read). Otherwise:
- cite at the level you're sure of (the textbook and the chapter topic, without a page number), or
- write "Source not checked" and leave it for the user.

No invented page numbers, DOIs, URLs, quotes or results. A missing citation is fine; a fabricated one is a failure.

## 6. Reference shelf

Verified entries for common topics. Copy them exactly.

**Textbooks and courses (general)**
- Goodfellow, I., Bengio, Y., Courville, A. (2016). *Deep Learning*. MIT Press. https://www.deeplearningbook.org
- Deisenroth, M. P., Faisal, A. A., Ong, C. S. (2020). *Mathematics for Machine Learning*. Cambridge University Press. https://mml-book.github.io
- Bishop, C. M. (2006). *Pattern Recognition and Machine Learning*. Springer.
- Strang, G. *Introduction to Linear Algebra*. Wellesley-Cambridge Press.
- Boyd, S., Vandenberghe, L. (2004). *Convex Optimization*. Cambridge University Press.
- Nocedal, J., Wright, S. J. (2006). *Numerical Optimization* (2nd ed.). Springer.
- Stanford CS231n course notes: https://cs231n.github.io

**Optimisation**
- Robbins, H., Monro, S. (1951). A stochastic approximation method. *Annals of Mathematical Statistics*, 22(3).
- Kingma, D. P., Ba, J. (2014). Adam: A method for stochastic optimization. arXiv:1412.6980.

**Backprop and autodiff**
- Rumelhart, D. E., Hinton, G. E., Williams, R. J. (1986). Learning representations by back-propagating errors. *Nature*, 323, 533–536.
- Baydin, A. G., Pearlmutter, B. A., Radul, A. A., Siskind, J. M. (2018). Automatic differentiation in machine learning: a survey. *JMLR*, 18. arXiv:1502.05767.
- PyTorch documentation, Autograd mechanics: https://pytorch.org/docs/stable/notes/autograd.html

**Attention and transformers**
- Bahdanau, D., Cho, K., Bengio, Y. (2014). Neural machine translation by jointly learning to align and translate. arXiv:1409.0473.
- Vaswani, A., et al. (2017). Attention is all you need. NeurIPS. arXiv:1706.03762.
- Ba, J. L., Kiros, J. R., Hinton, G. E. (2016). Layer normalization. arXiv:1607.06450.
- Dao, T., et al. (2022). FlashAttention: Fast and memory-efficient exact attention with IO-awareness. arXiv:2205.14135.

**Convolution and vision**
- LeCun, Y., Bottou, L., Bengio, Y., Haffner, P. (1998). Gradient-based learning applied to document recognition. *Proceedings of the IEEE*, 86(11), 2278–2324.
- Dumoulin, V., Visin, F. (2016). A guide to convolution arithmetic for deep learning. arXiv:1603.07285.
- He, K., Zhang, X., Ren, S., Sun, J. (2015). Deep residual learning for image recognition. arXiv:1512.03385.
- PyTorch documentation, `torch.nn.Conv2d`: https://pytorch.org/docs/stable/generated/torch.nn.Conv2d.html

**Regularisation and normalisation**
- Srivastava, N., et al. (2014). Dropout: A simple way to prevent neural networks from overfitting. *JMLR*, 15.
- Ioffe, S., Szegedy, C. (2015). Batch normalization. arXiv:1502.03167.

**Embeddings and retrieval**
- Mikolov, T., Chen, K., Corrado, G., Dean, J. (2013). Efficient estimation of word representations in vector space. arXiv:1301.3781.
- Malkov, Y. A., Yashunin, D. A. (2016). Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs. arXiv:1603.09320.
- Lewis, P., et al. (2020). Retrieval-augmented generation for knowledge-intensive NLP tasks. arXiv:2005.11401.

**Classical ML and statistics**
- Pearson, K. (1901). On lines and planes of closest fit to systems of points in space. *Philosophical Magazine*, 2(11).
- Hotelling, H. (1933). Analysis of a complex of statistical variables into principal components. *Journal of Educational Psychology*, 24.
- Lloyd, S. P. (1982). Least squares quantization in PCM. *IEEE Transactions on Information Theory*, 28(2).
- Cortes, C., Vapnik, V. (1995). Support-vector networks. *Machine Learning*, 20, 273–297.
- Gelman, A., et al. (2013). *Bayesian Data Analysis* (3rd ed.). CRC Press.
