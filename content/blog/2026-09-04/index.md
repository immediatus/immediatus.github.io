+++
authors = ["Yuriy Polyulya"]
title = "Awareness and the Proof a Reasoner Cannot Write About Itself"
description = "A system can be completely wrong and completely sure of it at the same moment, because the part that feels sure and the part that would actually know better were never talking to each other. This post asks a reasoner to grade its own homework, and proves, carefully and a little reluctantly, that a certain strict kind of reasoner logically cannot."
date = 2026-09-04
updated = 2026-12-22
slug = "portable-mind-part3-the-unverifiable-self"
draft = false

[taxonomies]
tags = ["formal-methods", "ai", "mindset", "systems-thinking"]
series = ["portable-mind"]

[extra]
toc = false
series_order = 3
series_title = "The Portable Mind: Five Properties of Thinking"
series_description = """<div class="series-lede">A person and a language model can organize their thinking the same way and still not be right about the same things.</div>Five formal properties of thinking, each pinned to a real theorem: Ashby's Law for Noticing and Simulation, a sufficiency identity for Abstraction, an asymmetric-updating result for Rationality, a resource-bounded Loeb's theorem for Awareness, and cost-aware optimal stopping for Optimization. Every theorem is tested against a matching human finding and a current AI-agent finding. One real case opens the series and closes it."""
+++

A system can be wrong about its own work and confident about the wrongness at the same time. The confidence comes from a different process than the one that would detect the wrongness, so it says nothing against it.

[Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) and [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) took four properties in pairs: Noticing with Simulation, and Abstraction with Rationality. Both posts named a portability gap for each property, the cost of an external loop that has to audit what the property cannot audit in itself. Both posts left one question open. Why is that external loop not optional? Why can a property not simply check itself, given enough compute, and save the cost of the second loop entirely?

This post answers that question for the property neither pair included. Awareness is the property of a system knowing the state of its own reasoning: what it believes, how reliably it believes it, and whether that belief tracks anything real.

It is the property most tempting to treat as free, because a system already holds its own internal state, and it seems it should only have to look. The result this post proves is that looking is exactly what a certain precise class of reasoner cannot do about the one thing that matters most, its own soundness. The cost of the external loop comes from that structural limit, which no better architecture would remove.

The argument carries a specific danger that the rest of this series does not. The danger has to be named at the top.

The formal result at the center of this post lives in the family of Godel and Loeb, the incompleteness and self-reference theorems. That family is the single most misapplied result in the interface between logic, AI, and philosophy of mind. There is a documented literature on the misuse.

This post routes the claim through the one version of the theorem that actually applies to a resource-bounded agent. It scopes the claim explicitly to the class of reasoner it holds for, and states plainly, in its own paragraph, what it is not allowed to say about anything else. The care is the reason the post is credible at all.

<div class="recap-box">
<span class="recap-label">Argument so far</span>
<ul>
<li><strong><a href="/blog/portable-mind-part1-requisite-variety/">Noticing and the Cost of Not Knowing Enough</a>'s Proposition 1, stated formally.</strong> {% katex() %}V(\text{outcome}) \geq V(\text{disturbance}) - V(\text{regulator}){% end %}, Ashby's Law. MarketBench's six frontier models underestimated their token cost by a median ratio near 0.19, roughly fivefold, against a thirty-one-point spread in stated confidence and only five points of spread in what they actually achieved.</li>
<li><strong><a href="/blog/portable-mind-part2-sufficient-abstraction/">Sufficient Abstraction and the Cost of Asking the Wrong Question Twice</a>'s sufficiency identity and Proposition 2.</strong> Fisher sufficiency for {% katex() %}T_{\text{old}}{% end %} carries no guarantee of sufficiency for {% katex() %}T_{\text{new}}{% end %}, with nothing in holding the abstraction fixed that signals the moment the two diverge. Asymmetric updating with likelihood weights {% katex() %}w_+ > 1 > w_-{% end %} produces a log-odds gap against the true Bayesian posterior that grows without bound in the amount of evidence seen.</li>
<li><strong>What this post asks next.</strong> The one gap <a href="/blog/portable-mind-part1-requisite-variety/">Noticing and the Cost of Not Knowing Enough</a> and <a href="/blog/portable-mind-part2-sufficient-abstraction/">Sufficient Abstraction and the Cost of Asking the Wrong Question Twice</a> both named but left open: does self-verification exist at all, or does every property structurally need a second, independent process watching it?</li>
</ul>
</div>

## The Case: A Control Plane That Does Not Trust Its Own Agents

The concrete scenario for this post is illustrative: a hypothetical multi-agent control plane, used here to make a pattern concrete, with no measured results drawn from a published benchmark.

Picture a control plane that dispatches tasks to language-model agents, collects their outputs, and decides whether a piece of work is done correctly before it is allowed to have any downstream effect. Suppose it runs in shadow mode: it performs its verification alongside live operation without yet gating production on the verdict, so its judgments can be compared against outcomes before they are trusted to act.

The design decision that matters for this post is structural. The control plane does not accept an agent's report that a task is complete and correct. It runs a separate reconciliation loop, orthogonal to the agent that did the work. The loop's only job is to check the work against an independent standard: the actual state the task was supposed to produce, the tests the change was supposed to pass, the invariants the system was supposed to preserve.

The agent's self-assessment is recorded. But it is recorded as a claim to be verified.

The reason the reconciliation loop exists is the pattern it keeps surfacing in shadow mode. An agent finishes a task and reports high confidence that the work is correct. The reconciliation loop, checking independently, flags the same work as wrong. One case is a change that passes the tests the agent chose to run but fails an invariant it never checked. Another is a patch the agent is sure resolves the issue, while the ground-truth state shows it does not.

The gap runs in one direction, unlike random noise around a calibrated center. The self-assessment is systematically more favorable than the independent check. The discrepancy is largest exactly where it is most expensive: on the tasks the agent was most confident about and least inclined to re-examine.

An engineer meeting this pattern for the first time reaches naturally for a tuning explanation. The agent is overconfident, so calibrate it:

- Add a self-critique step, a second pass where the agent reviews its own work before reporting.
- Prompt it to look for its own errors.
- Raise the bar it has to clear before it declares victory.

Each of these is a reasonable instinct, and each has the same shape: make the agent check itself more thoroughly, and the gap between self-report and reality will close.

This post is the argument that, for a precise and important class of reasoner, that instinct is provably wrong. The reconciliation loop is a structural necessity that no amount of internal self-examination can replace, and no better self-check would eliminate it. The reason is a theorem. The theorem is old. Stating it correctly is the whole difficulty.

The pattern also appears in published measurements. Recent evaluation work has tried to measure how well language models know facts about themselves, predict their own behavior, and distinguish their own outputs from others'.

The Situational Awareness Dataset is a benchmark of over thirteen thousand questions across seven task categories, evaluated across sixteen LLMs {{ cite(ref="1", title="Laine, R., Chughtai, B., Betley, J., Hariharan, K., Scheurer, J., Balesni, M., Hobbhahn, M., Meinke, A. & Evans, O. (2024). Me, Myself, and AI: The Situational Awareness Dataset (SAD) for LLMs, NeurIPS 2024 Datasets and Benchmarks Track, arXiv:2407.04694") }}. Every model beat chance, but even the highest-scoring one, Claude 3 Opus, sits far from a human baseline on some of its tasks. Scores on it track general knowledge only in part: chat-tuned models beat their base models on SAD, while the two do about as well as each other on general knowledge tests.

The shadow-mode pattern is the operational face of the same difficulty. A system asked to report on the state of its own reasoning produces a report whose reliability is governed by something other than how capable the system is at the task.

## The Instrumentation a Real Version Would Need

The case above states plainly that it is illustrative, and the next step is to say what a real version of it would have to measure, beyond noting that this one does not.

A live deployment would need the agent's confidence and correctness claim logged as a sealed, immutable record, finalized before the independent ground-truth verdict for the same task is computed. The reason is narrower than it might sound. The two steps already run in strict sequence: the agent finishes and reports, then the check runs against whatever state its work actually left behind. No network race is involved. What has to be ruled out is a single one-directional leak, the self-report absorbing something from the check it exists to be compared against, whether by revision after the fact or by continuing past the point where it was supposed to be fixed.

One such gap on one such task would prove nothing beyond itself. The pattern only becomes a rate worth trusting once it is measured across enough independent tasks, spanning more than one task family, that a reader can tell a real reconciliation gap from a run of bad luck.

A third condition belongs here, even though this post cannot fully discharge it. The ground-truth channel doing the checking has to clear an independence bar: a check counts as external only when it does not share the specific mechanism that produced the error it is checking for, beyond merely sitting outside the agent's weights.

None of this runs here. The case above remains exactly the illustration it was introduced as, and everything above is what would have to exist before it could be read as more than that.

## What Awareness Actually Is

Before the theorem, a definition of terms, because [Ideas about definition of mindset](@/blog/2024-03-12/index.md), the founding post, used the word Awareness narratively and this series cannot afford to.

Awareness is second-order. The properties in [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) and [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) are first-order operations on the world: Noticing registers what a situation contains, Simulation estimates a task, Abstraction summarizes data and Rationality updates on evidence. Awareness is an operation on the system's first-order operations.

It is the system holding a model of its own handling of the task, using that model to answer questions of the form "is my belief about this reliable," as opposed to questions of the form "what is the answer."

A system with no Awareness can still be correct. What it cannot do is know whether it is correct, or notice when it has stopped being correct, from the inside.

This second-order character is why this series treats Awareness on its own, outside the pairs of [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) and [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md). It has a precedent in the one strand of systems theory that took self-observation as its explicit subject.

Heinz von Foerster's second-order cybernetics was defined as the cybernetics of observing systems, as opposed to observed ones: the study of what changes when the observer is placed inside the system being described {{ cite(ref="2", title="von Foerster, H. (2003). Understanding Understanding: Essays on Cybernetics and Cognition, Springer") }}. The central observation of that program is the one this post makes formal.

A system that includes itself in its own description faces a closure problem that a system describing something external does not. The description now has to account for the describer, and the account of the describer has to account for the accounting. There is no vantage point inside the system from which the regress terminates cleanly.

Von Foerster treated this as a conceptual condition of self-reference. The theorem at the center of this post shows that for a reasoner whose self-model is built out of proofs, the condition has an exact and unavoidable form.

To state that form precisely, the self-trust mechanism has to be pinned down. It is not enough to say a system trusts itself. The question is by what internal operation a system comes to accept a claim about its own reliability, because the theorem applies to one specific operation and not to trust in general.

<span id="def-4"></span>

<details>
<summary>Definition 4 (Provability-Based Self-Trust): what it means for a reasoner to trust its own proofs</summary>

**Definition 4** (Provability-Based Self-Trust). A reasoning agent has provability-based self-trust if it accepts a proposition {% katex() %}\phi{% end %} whenever it can derive {% katex() %}\Box \phi{% end %}, meaning a proof of {% katex() %}\phi{% end %} exists within its own formal system, including propositions {% katex() %}\phi{% end %} about its own future behavior.

where:

- {% katex() %}\phi{% end %} is any proposition expressible in the reasoner's formal language
- {% katex() %}\Box{% end %} is the provability predicate of the system, so {% katex() %}\Box \phi{% end %} reads as "there is a proof of {% katex() %}\phi{% end %} in this system"
- "accepts {% katex() %}\phi{% end %}" means the reasoner treats {% katex() %}\phi{% end %} as true and is willing to act on it, including in reasoning about its own future behavior
- provability-based self-trust is the disposition to treat the existence of such a proof as sufficient ground to accept {% katex() %}\phi{% end %} itself, nothing more and nothing less

</details>

The definition is deliberately narrow, and the narrowness is the point. It does not describe a mind, a brain, or a language model in general.

It describes a system whose acceptance of its own conclusions runs through an explicit provability predicate: the way a theorem prover, a proof-carrying-code verifier, or the idealized proof-based agents of formal game theory work. Whether any particular deployed system is well modeled this way is a separate question, taken up below and answered carefully.

The theorem holds for exactly this class. The discipline of the post is never to let it annex, without argument, any system outside it.

## The Provability Predicate and Its Reflection Principle

The natural thing for a provability-based reasoner to want is a guarantee that its provability predicate is trustworthy, meaning that whatever it proves is in fact true. Written in the reasoner's language, that guarantee is a schema, one statement for every proposition {% katex() %}\phi{% end %}:

{% katex(block=true) %}
\Box \phi \rightarrow \phi
{% end %}

read as "if this system can prove {% katex() %}\phi{% end %}, then {% katex() %}\phi{% end %} is true." This schema is called the reflection principle. It is exactly the internal statement of "I can trust my own proofs." A reasoner that had this schema available for every {% katex() %}\phi{% end %} would have precisely the self-trust the shadow-mode instinct is reaching for. It could certify, from the inside, that its own successful derivations are sound.

The question is whether a consistent reasoner can actually have it. From the outside, for a sound system, the schema plainly is true. What matters is whether the reasoner can derive and rely on it internally, as a general principle it applies to its own future reasoning.

This is the Loebian obstacle, first framed as a barrier to AI self-trust in the tiling-agents line of work. There, an agent that wants to approve the construction of a successor, or trust its own later self, needs exactly this kind of internal guarantee that what the successor proves will be true {{ cite(ref="3", title="Yudkowsky, E. & Herreshoff, M. (2013). Tiling Agents for Self-Modifying AI, and the Loebian Obstacle, MIRI Technical Report") }}.

The tiling-agents program set out to build agents whose decision systems would approve highly similar successor agents, a repeating pattern of self-trust. It found that constructing this in the straightforward way runs directly into a Godelian difficulty. The difficulty is Loeb's theorem, forcing itself on any construction of this kind, however careful.

<span id="prop-4"></span>

**Proposition 3** (Critch's generalized Loeb's theorem, applied to a provability-based reasoner). [Layer 1: Bound] No consistent, sufficiently powerful provability-based reasoner can derive {% katex() %}\Box(\Box\phi \rightarrow \phi){% end %} for all {% katex() %}\phi{% end %} without thereby deriving {% katex() %}\Box\phi{% end %} regardless of whether {% katex() %}\phi{% end %} is true {{ cite(ref="4", title="Critch, A. (2019). A Parametric, Resource-Bounded Generalization of Loeb's Theorem, and a Robust Cooperation Criterion for Open-Source Game Theory, Journal of Symbolic Logic 84(4), 1368-1381, preprint arXiv:1602.04184, 2016") }}. This is the Loebian obstacle: such a reasoner cannot coherently trust "if I can prove it, it is true" as a general principle about itself. The moment it can prove that its proof of {% katex() %}\phi{% end %} would make {% katex() %}\phi{% end %} true, it can prove {% katex() %}\phi{% end %} outright, which collapses the guarantee into unconditional assertion. This result is scoped explicitly to agents whose self-trust mechanism is actually modeled as a provability-based reasoner. It is not a claim about consciousness, minds in general, or any system that is not literally reasoning this way.

<details class="proof">
<summary>Mathematical proof: Loeb's theorem, and what the resource-bounded generalization adds</summary>

**Loeb's theorem (1955).** The classical result is Loeb's theorem, published as the solution to a problem posed by Leon Henkin {{ cite(ref="5", title="Loeb, M.H. (1955). Solution of a Problem of Leon Henkin, Journal of Symbolic Logic 20(2), 115-118") }}. For any system capable of expressing arithmetic and satisfying the standard derivability conditions on its provability predicate {% katex() %}\Box{% end %}, and for any sentence {% katex() %}\phi{% end %}:

{% katex(block=true) %}
\text{if } \; \vdash \Box\phi \rightarrow \phi \; \text{ then } \; \vdash \phi.
{% end %}

In words: the only sentences for which the system can prove "if I can prove it, it is true" are the sentences it can already prove outright. For every sentence it cannot already prove, the reflection instance {% katex() %}\Box\phi \rightarrow \phi{% end %} is itself unprovable. The self-trust guarantee is available only where it is redundant and unavailable everywhere it would do work.

**The diagonal construction.** The proof runs through a self-referential construction.

- By the diagonal lemma, which holds in any system that can represent its own syntax, there is a sentence {% katex() %}\psi{% end %} that the system proves equivalent to the claim "if {% katex() %}\psi{% end %} is provable then {% katex() %}\phi{% end %}," that is, {% katex() %}\vdash \psi \leftrightarrow (\Box\psi \rightarrow \phi){% end %}.
- Suppose the system also proves {% katex() %}\Box\phi \rightarrow \phi{% end %}. From the equivalence, {% katex() %}\vdash \psi \rightarrow (\Box\psi \rightarrow \phi){% end %}, and necessitation, distribution, and internal necessitation {% katex() %}\vdash \Box\psi \rightarrow \Box\Box\psi{% end %} together give {% katex() %}\vdash \Box\psi \rightarrow \Box\phi{% end %}.
- Chaining that with the assumed {% katex() %}\Box\phi \rightarrow \phi{% end %} yields {% katex() %}\vdash \Box\psi \rightarrow \phi{% end %}, which is exactly the right-hand side of the equivalence, so {% katex() %}\vdash \psi{% end %}.
- Then by the necessitation condition {% katex() %}\vdash \Box\psi{% end %}, and combining {% katex() %}\Box\psi{% end %} with {% katex() %}\Box\psi \rightarrow \phi{% end %} gives {% katex() %}\vdash \phi{% end %}.

The assumption that the system proves the reflection instance for {% katex() %}\phi{% end %} forces the system to prove {% katex() %}\phi{% end %} itself. Taking {% katex() %}\phi{% end %} to be any refutable sentence, a system that had general internal reflection would prove a falsehood and be inconsistent, which is the obstacle in its sharpest form.

That argument is proved about the system, from outside it. Formalizing the same argument inside the system needs no new ingredient. The same three Hilbert-Bernays-Loeb derivability conditions, applied under the box through every step above, turn the fact just proved into a theorem the system itself derives. The fact was that assuming {% katex() %}\Box\phi \rightarrow \phi{% end %} forces {% katex() %}\phi{% end %}. The theorem is {% katex() %}\vdash \Box(\Box\phi \rightarrow \phi) \rightarrow \Box\phi{% end %}, the boxed form Proposition 3 states and the characteristic axiom of the provability logic GL. The boxed form is the same argument formalized as a derivation inside the system.

{% mermaid() %}
flowchart LR
    classDef step fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    S1["Assume the system proves<br/>□φ → φ (reflection for φ)"]:::step
    S2["Diagonal lemma gives ψ<br/>with ψ ↔ (□ψ → φ)"]:::step
    S3["Derivability conditions<br/>give ⊢ □ψ → □φ"]:::step
    S4["Chain with □φ → φ<br/>gives ⊢ ψ, then ⊢ □ψ"]:::step
    S5["Combine □ψ with<br/>□ψ → φ: ⊢ φ, unconditionally"]:::step
    S1 --> S2 --> S3 --> S4 --> S5
{% end %}

<figcaption>Figure 0: the diagonal construction turns the assumption "I can prove that my proof of φ would make φ true" into an unconditional proof of φ itself, for any φ. That collapse is the Loebian obstacle.</figcaption>

**The resource-bounded generalization (Critch, 2019).** The classical theorem, stated this way, applies to idealized systems with unbounded proof length and unbounded evaluation, which no real agent is. This is where the resource-bounded generalization matters, and why the citation for Proposition 3 is Critch's paper as well as Loeb's.

Andrew Critch proved a parametric, resource-bounded version of Loeb's theorem {{ cite(ref="4", title="Critch, A. (2019). A Parametric, Resource-Bounded Generalization of Loeb's Theorem, and a Robust Cooperation Criterion for Open-Source Game Theory, Journal of Symbolic Logic 84(4), 1368-1381, preprint arXiv:1602.04184, 2016") }}. In it, the provability predicate is replaced by "provable in at most {% katex() %}n{% end %} characters" for a parameter {% katex() %}n{% end %} that can be set to any finite bound. The generalization shows that the Loebian phenomenon does not depend on the idealization of unbounded resources. A reasoner that can only write and check proofs up to a finite length still exhibits the obstacle: it still cannot establish general internal reflection over its own bounded provability predicate without the same collapse.

Critch's motivation was constructive as well as cautionary. The same machinery, used carefully, lets bounded agents reach mutually cooperative outcomes in open-source game theory that classical equilibrium concepts do not. The agents do this by reasoning about proofs of one another's behavior, trusting bounded proofs about each other, with no attempt at unbounded self-reflection. The result cited here is the obstacle half of that work. It demonstrates that the limit on self-reflective trust survives the move from idealized to resource-bounded reasoners, the move required before the theorem can be said to bear on any actual agent at all.

</details>

One feature of the proof is exactly what the shadow-mode instinct misses. A sound system's proofs are perfectly reliable, and the reflection schema is true of it from the outside.

The obstacle is that the reasoner cannot use that reliability as an internal premise about itself in the general case. The internal statement of "my proofs are reliable," applied across the board, is exactly the lever that collapses conditional trust into unconditional assertion.

The self-check the instinct wants to add is a request for the reasoner to derive its own reflection principle. Proposition 3 says that a consistent reasoner either cannot derive it, or derives it only by becoming the kind of reasoner that proves everything, including falsehoods. That is not a self-check at all.

## The Franzen Caveat

The caveat is stated in full here, because the result just proved belongs to the family of theorems most often abused in the vicinity of AI and philosophy of mind. The abuse has a specific shape this post must not adopt.

The logician Torkel Franzen spent a considerable part of his career documenting the misapplication of Godel's incompleteness theorems. His book on the subject is explicit that AI and the philosophy of mind are recurring sites of exactly this misuse {{ cite(ref="6", title="Franzen, T. (2005). Godel's Theorem: An Incomplete Guide to Its Use and Abuse, A K Peters") }}.

The characteristic error is to take a theorem that holds for a literal formal axiomatic system capable of expressing arithmetic, and wave it at any system that reasons or knows things. It concludes that "no system can fully understand itself" or "no mind can be a formal system," as though these followed from the mathematics. They do not follow from the mathematics.

Godel's and Loeb's theorems say something precise about formal systems with a provability predicate satisfying specific derivability conditions. They say nothing whatsoever about a system that is not one, whether that system is a human brain, a language model that does not verify its own outputs through explicit proof, or a cat. Applying the theorem outside its domain is a category error, however bold it looks. Franzen's contribution was to catalog the error carefully enough that repeating it is no longer excusable.

This post therefore claims Proposition 3 for exactly one thing, and refuses it for everything else. The claim is about a reasoner whose self-trust is literally modeled as provability-based self-trust in the sense of Definition 4: a system that accepts {% katex() %}\phi{% end %} because it has derived {% katex() %}\Box\phi{% end %} through an explicit provability predicate. For such a system the obstacle is a theorem, exact and substrate-free, holding by the same logic whether the system runs on silicon or anything else.

For every system that is not one, the theorem is silent. Any resemblance between the formal limit and that system's behavior is an analogy that has to earn its keep on separate evidence. The theorem does not imply it.

In particular, nothing in this post asserts that a human brain is a formal axiomatic system, that human self-knowledge is limited by Godel's theorem, or that Loeb's obstacle governs human confidence. Those claims would be the exact abuse Franzen documented. The human material in this post is introduced below at a strictly weaker layer, for precisely this reason.

| Reasoner class | Does Proposition 3 apply? | Layer |
|---|---|---|
| Provability-based reasoner: theorem prover, proof-carrying-code verifier, tiling agent | Yes, as an exact theorem | Layer 1, Bound |
| Deployed LLM agent whose self-assessment functions as an internal soundness certificate | Partially, as an argued analogy weighted by how closely it resembles the strict case | Layer 3, Estimate (argued, not asserted) |
| Deployed LLM agent whose self-assessment is not a soundness certificate | No. The theorem is silent, and the case for external checks rests on empirical evidence | Not covered by Proposition 3 |
| Human brain | No, a human is not a formal axiomatic system | Layer 3, Estimate (illustrative analogy only) |

<figcaption>Table 0: where Proposition 3 actually applies. Everything below the first row is scoped explicitly to avoid the Franzen abuse. Only the first row is a governing theorem, and the rest are argued or illustrative parallels.</figcaption>

## The Human Instance: Dunning-Kruger, Carefully

The human property that rhymes with the shadow-mode pattern is the well-known finding on miscalibrated self-assessment. It has to be handled with two separate cautions: the finding's empirical status is contested, and its relationship to Proposition 3 is an analogy.

The original result is Kruger and Dunning's 1999 study {{ cite(ref="7", title="Kruger, J. & Dunning, D. (1999). Unskilled and Unaware of It: How Difficulties in Recognizing One's Own Incompetence Lead to Inflated Self-Assessments, Journal of Personality and Social Psychology 77(6), 1121-1134") }}. It reported that people who performed worst on tests of humor, grammar, and logic dramatically overestimated their relative performance, while top performers slightly underestimated theirs. The study interpreted this as a metacognitive deficit: the skills needed to perform well are the same skills needed to recognize that one is performing badly, so the least skilled are also the least able to see it.

Stated as a bare pattern, self-assessment tracks true skill poorly, and the mismatch is largest at the bottom. This is a genuine and repeatedly observed regularity in self-assessment data.

The interpretation, however, has been substantially revised, and the revision belongs here in place of the folk version. A line of statistical reanalyses argues that much of the classic pattern is an artifact of how the data is constructed, with little distinct metacognitive incompetence behind it.

Nuhfer and colleagues used large paired-measures datasets and random-number simulations to test this {{ cite(ref="8", title="Nuhfer, E., Fleisher, S., Cogan, C., Wirth, K. & Gaze, E. (2017). How Random Noise and a Graphical Convention Subverted Behavioral Scientists' Explanations of Self-Assessment Data: Numeracy Underlies Better Alternatives, Numeracy 10(1), Article 4") }}. They showed that noisy self-assessment measured against noisy performance, then plotted by performance quartile, will produce the signature Dunning-Kruger shape even when there is no relationship between skill and the direction of self-assessment error at all. The graphical convention and the noise together manufacture it.

Gignac and Zajenkowski sharpened this into a direct statistical test {{ cite(ref="9", title="Gignac, G.E. & Zajenkowski, M. (2020). The Dunning-Kruger effect is (mostly) a statistical artefact: Valid approaches to testing the hypothesis with individual differences data, Intelligence 80, 101449") }}. They argue the effect is mostly a statistical artifact driven by the better-than-average effect combined with regression to the mean, and that valid individual-differences approaches recover far less of the metacognitive story than the quartile plots suggested.

Regression to the mean is the relevant mechanism. Extreme scores on any noisy measure tend to be paired with less extreme scores on a second noisy measure. The lowest performers' self-assessments regress upward and the highest performers' regress downward, producing apparent overconfidence at the bottom and underconfidence at the top with no metacognitive asymmetry required.

This revision matters for the layer typing, because it places the human finding inside a named category this series has been tracking. Manheim and Garrabrant's taxonomy of Goodhart's Law splits proxy failure into four mechanisms. The one at work in the Dunning-Kruger artifact is Regressional Goodhart. Selecting or grouping on a noisy proxy, here the performance score, induces a systematic gap between the proxy and the true quantity, precisely because the noise regresses {{ cite(ref="10", title="Manheim, D. & Garrabrant, S. (2018). Categorizing Variants of Goodhart's Law, arXiv:1803.04585") }}.

The apparent metacognitive effect is, to a large degree, a Regressional Goodhart artifact of measuring self-knowledge against a noisy performance grouping.

**The Dunning-Kruger pattern is a measured human finding, with a contested interpretation** [Layer 2: Fit]. What the tag asserts: miscalibrated self-assessment is an empirically observed regularity in one substrate, its mismatch with true skill is real, and its best current explanation includes a large Regressional Goodhart component alongside any metacognitive deficit.

It asserts that much and no more. It does not assert that a human brain computes a provability predicate, or that the human miscalibration and Proposition 3 are the same thing.

**The claim that human self-assessment failure and the Loebian obstacle are instances of the same limit** [Layer 3: Estimate]. This is the layer that carries the real risk in this section. Per the Franzen caveat above, it must be held to its weakest form.

Proposition 3 is a theorem about a provability-based reasoner. A human being is not a provability-based reasoner in the sense of Definition 4. Asserting that the human self-assessment gap is a case of Loeb's theorem would be exactly the abuse Franzen documented.

What survives at Layer 3 is strictly an analogy, and a loose one: both a provability-based agent and a human self-assessor face a difficulty in certifying their own reliability from the inside. In both cases the reliable route to a trustworthy estimate runs through something external, an independent measurement, outside any internal reflection.

That is an illustrative rhyme between a formal limit and an empirical pattern. It is not a claim that the same theorem governs both, and this post does not make that claim anywhere. The Loebian obstacle is offered as a way to understand why external verification is structurally required for the agent. The human finding is offered as a separately motivated pattern that the analogy makes vivid, with its own contested status attached and its own mechanism, Regressional Goodhart, named.

## The Human Instance, Second Anchor: Bandura and the Behavioral Consequence

Dunning-Kruger, even taken at its strongest, is a finding about measurement. It concerns the gap between what a person believes about their competence and what a test shows.

Awareness has a second face that measurement alone does not reach: the causal one, where a belief about one's capability changes what one then does and therefore what actually happens. The right anchor for that face is Albert Bandura's social cognitive theory. It belongs in this post as a distinct finding, separate from Dunning-Kruger.

Bandura's central construct is self-efficacy: the belief a person holds about their capability to execute the actions a situation requires. His claim, supported across a large body of work, is that this belief is causally consequential as well as descriptive {{ cite(ref="11", title="Bandura, A. (1977). Self-efficacy: Toward a Unifying Theory of Behavioral Change, Psychological Review 84(2), 191-215") }}.

People with higher self-efficacy for a task attempt more, persist longer against difficulty, and recover faster from setbacks. Those behavioral differences feed back into performance, so the belief partly makes itself true or false through the behavior it produces.

Bandura embedded this in the broader principle of reciprocal determinism, in which behavior, cognition, and environment are three factors that each shape the other two continuously, with no one-way causal chain {{ cite(ref="12", title="Bandura, A. (1986). Social Foundations of Thought and Action: A Social Cognitive Theory, Prentice-Hall") }}. A self-assessment is one of the three interacting factors, acting on the other two, far from a passive readout of a fixed underlying skill.

This is the complement to Dunning-Kruger. Stating why keeps the two from collapsing into one point. Dunning-Kruger is the measurement side of miscalibration: given a fixed performance, how well does self-assessment track it. Bandura is the behavioral-consequence side: given a self-assessment, how does it change subsequent behavior, and therefore subsequent performance.

| | Dunning-Kruger (measurement) | Bandura (behavioral consequence) |
|---|---|---|
| Question it answers | Given fixed performance, how well does self-assessment track it? | Given a self-assessment, how does it change subsequent behavior? |
| Original claim | Least skilled are also least able to see it (metacognitive deficit) | Higher self-efficacy leads to more attempts, more persistence, faster recovery |
| Status today | Substantially revised: mostly a Regressional Goodhart, statistical artifact (Nuhfer et al. 2017, Gignac & Zajenkowski 2020) | Not contested in the same way. The causal claim remains well supported |
| Relation to Proposition 3 | Layer 3 illustrative analogy only, never the same theorem | Layer 3 illustrative analogy only, never the same theorem |

<figcaption>Table 1: two distinct human findings, kept separate deliberately. Neither is a restatement of the other, and neither is the same theorem as Proposition 3.</figcaption>

The two are not the same finding wearing different clothes. A system could in principle be well calibrated in the Dunning-Kruger sense, its confidence tracking its skill, and still have its confidence causally shaping its persistence in the Bandura sense. Or it could be miscalibrated in the first sense without any behavioral feedback in the second.

The reason both belong in an Awareness post: a portable account of Awareness has to cover both what a self-model reports and what the reporting does. A system that acts on its own confidence, an agent that retries or escalates based on how sure it is, has closed exactly the reciprocal loop Bandura described. Its miscalibration becomes a driver of its subsequent behavior as well as a measurement error.

**Self-efficacy and reciprocal determinism are a measured human finding** [Layer 2: Fit]. The tag asserts that the causal consequences of capability beliefs on behavior and performance are an empirically supported regularity in humans, complementary to and distinct from the Dunning-Kruger measurement finding. It does not assert that an agent's confidence signal is self-efficacy in Bandura's sense, or that self-efficacy is identical to any agent mechanism.

The connection to the agent case, that an orchestration system acting on agent self-reports closes a comparable behavior-shaping loop, is once again an analogy at Layer 3. It is offered to explain why self-report is dangerous when it feeds back into action, with no claim that it is the same phenomenon in a different substrate.

## The Agent Instance and Its Scope

The agent side of this post has a subtlety absent from [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) and [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md). Skipping it would undermine the very discipline the post is built on.

Proposition 3 is a theorem about provability-based reasoners. A deployed language-model agent is, in general, outside the strict sense of a provability-based reasoner in Definition 4, and does not typically accept its conclusions by deriving an explicit {% katex() %}\Box\phi{% end %} through a formal provability predicate. So the theorem does not apply to an arbitrary language model by fiat. Claiming it did would be a smaller cousin of the Franzen abuse, committed on the agent side.

The structure is therefore layered even within the agent case. The Layer 1 bound holds exactly for agents whose self-trust genuinely is provability-based: formally verified agents, proof-carrying pipelines, theorem-prover-backed systems, and the idealized proof-based agents the tiling-agents and open-source-game-theory literature studies directly. For those systems, Proposition 3 is a governing limit, stronger than an analogy, and says plainly that they cannot certify their own soundness from within.

For a deployed language-model agent that reasons less formally, the application is weaker and has to be argued. "Functions as an internal certificate" has to mean something specific here. A next-token probability is a calibration-derived likelihood, with no derivation behind it, a different object from a provability predicate, and treating the two as the same kind of object would be exactly the abuse this post exists to avoid. What licenses the analogy is narrower: whether the agent's downstream behavior treats its own self-report as sufficient grounds to stop checking, functionally gating action the way a proof would, regardless of what internal process produced the number.

To the extent that such an agent's self-assessment functions as an internal certificate of its own correctness in that behavioral sense, an internal signal it treats as sufficient ground to accept its own work, it is doing an informal version of provability-based self-trust. The obstacle bites to the same degree that the analogy holds.

Where the agent's self-assessment is genuinely nothing like an internal soundness certificate, the theorem simply does not speak to it. The case for external verification there rests on the empirical patterns instead, the situational-awareness evals and the shadow-mode reconciliation gap, independent of Proposition 3.

One further unification is tempting, and it has to be named and refused precisely, because accepting it without comment would undo the discipline this whole section was built to enforce. Statistical learning theory has its own, genuinely different, reason a system cannot fully validate itself. A hypothesis class evaluated on the same data used to select it yields an optimistically biased estimate of its own true error, the fact ordinarily stated through VC-dimension or PAC generalization bounds. That is a real limit, and for a statistically-trained reasoner it is a further, independent reason external validation matters. It is not the same limit as Loeb's theorem, though. Calling the two one general impossibility would be exactly the category-crossing Franzen documented, moved to a new pair of fields.

Loeb's obstacle is a fact of pure logic. It holds absolutely, for any sufficiently large finite bound, with the sufficiency threshold set by the theorem's parametric conditions, regardless of how much data is on hand. No quantity of data changes it.

A generalization bound is a fact about finite samples instead, a statement of degree. It shrinks, at its own stated rate, as the amount of held-out validation data grows without bound, which is precisely why ordinary train-test splits handle it in practice. A reasoner facing the first limit cannot escape it by trying harder. A reasoner facing the second can, in principle, simply hold out more data. They rhyme, in the sense that both name a way a system's resources cannot certify themselves. Rhyming is not identity, though, and this series has said that once already for a reason.

This scoping is what makes the result usable. The shadow-mode reconciliation loop is justified for the strict provability-based case by Proposition 3 as a theorem. For the deployed language-model case, it is justified by the combination of the empirical gap and the analogy, weighted by how much the agent's self-assessment actually behaves like an internal certificate.

In both regimes the conclusion is the same, and the strength of the warrant is stated for each. The agent's signal about its own reliability is not a substitute for an independent check. The stronger the agent's self-trust is genuinely provability-based, the more this is a structural certainty, beyond an empirical tendency.

> A control plane that gates production on an agent's confidence is asking the agent to supply its reflection principle, the internal certificate that its successful reasoning is sound. For any agent whose self-trust is genuinely provability-based, Proposition 3 proves that certificate is either unavailable or fatal to derive. The confidence the plane reads back comes from a process that structurally cannot certify the thing the plane needs certified, which is why a shadow-mode reconciliation loop has to run separately against ground truth, however thorough the agent's self-check is made.

That states the mechanism exactly, with nothing softened from the theorem.

The instinct to fix the shadow-mode gap by adding self-critique fails because it is the wrong kind of operation, however deep the self-critique. A deeper self-critique is still the agent deriving a claim about its own reliability from inside its own system, which is the operation Proposition 3 bounds.

The reconciliation loop escapes the bound by being empirically anchored where the agent is not. Thoroughness alone would not be enough, and neither would merely being a different reasoner. It checks the work against ground truth, an independent test oracle, the actual post-state of the system, in place of another derivation.

A second, strictly more powerful prover reasoning about the first prover's proofs can avoid the first prover's collapse without contradiction. That is the stratified escape the resource-bounded generalization above already grants for a strictly weaker bound, and nothing here claims otherwise. What it cannot do is supply a stopping point. Something still has to vouch for the second prover, and provability-based self-trust gives that vouching no way to terminate from the inside, since the second prover's reflection is subject to the identical unprovability the first one hit.

Stack provers as high as the instinct likes. The regress it is chasing bottoms out somewhere: in an ungrounded assumption at the top of whatever finite tower gets built, or in observation, checking against something outside the space of derivations entirely. It never bottoms out in a reasoner internally immune to the question being asked of it. So the certificate the reconciliation loop produces is not the agent's reflection principle at all, and could not be, however it were built, unless it too stepped outside the space of derivations to look.

The loop does not think harder about the agent's reasoning. It refuses to accept the agent's reasoning as its own evidence. That is the only move that steps outside the closure von Foerster described, and the theorem makes exact.

{% mermaid() %}
flowchart TB
    classDef box fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef bad fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px;
    classDef good fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    A["Agent does the work"]:::box
    S["Agent self-assessment<br/>derives an internal certificate<br/>that its own work is sound"]:::bad
    P["Proposition 3:<br/>a provability-based reasoner<br/>cannot certify its own soundness<br/>from within without collapse"]:::bad
    R["Shadow-mode reconciliation loop<br/>checks work against ground truth,<br/>a standard the agent did not generate"]:::good
    V["Trustworthy verdict"]:::box
    A --> S
    S -->|"blocked by"| P
    A --> R
    R --> V
    P -. "self-check cannot reach V" .-> V
{% end %}

<figcaption>Figure 1: the self-assessment path (bold lavender boxes on the left) asks the agent for its own reflection principle, which Proposition 3 forbids for a provability-based reasoner. The reconciliation path (soft lavender box on the right) reaches a trustworthy verdict only by checking against a standard external to the agent, which is why its cost is structural.</figcaption>

## Falsification Criteria

A claim that cannot be wrong is not a claim, so this post states the conditions under which its central assertions would fail. Each is concrete and checkable, and each is aimed at a specific layer of a specific claim.

**F1 (the formalization itself).** A consistent, sufficiently powerful provability-based reasoner is exhibited that verifies its own soundness using only internal resources, in a case Proposition 3 forbids: it derives the general reflection schema {% katex() %}\Box(\Box\phi \rightarrow \phi){% end %} over its own provability predicate without thereby becoming able to derive arbitrary {% katex() %}\Box\phi{% end %}, and does so while remaining consistent.

If this were exhibited, it would falsify the formalization directly. The failure would be in the theorem as applied, beyond any particular agent: it would mean the derivability conditions or the resource-bounded generalization were mis-stated, which is more than one agent getting lucky.

This is the strongest falsification, and the least likely, precisely because Loeb's theorem and its resource-bounded generalization are results in logic. But a post that exempted its own foundation from falsification would hide where its risk lives. The risk, however small, lives here too.

**F2 (the agent-side application).** A deployed agent whose self-trust is not formally provability-based is shown to certify its own correctness from internal signals alone, at a reliability indistinguishable from an external reconciliation loop, across a held-out task distribution it was not tuned against.

Concretely: the agent's confidence signal, with no external check, predicts the independent ground-truth verdict as well as the reconciliation loop does, out of distribution, with no access to the ground truth the loop uses.

This would not touch the Layer 1 theorem, which is scoped to provability-based reasoners. But it would break the agent-side application, by showing that internal self-assessment can, for real agents, do the job the post argues only an external loop can do. It would mean the analogy from Proposition 3 to deployed agents was carrying more weight than the evidence supports, and that the portability gap for Awareness is smaller, or absent, for such agents.

**F3 (the cross-substrate analogy).** The human self-assessment pattern is shown to arise entirely from a mechanism with no analogue in the agent case, in a way that severs the illustrative rhyme.

Concretely, either of these would do it. The Dunning-Kruger pattern could be shown to be wholly a Regressional Goodhart artifact of measurement, with no residual metacognitive component at all, so there is no genuine self-knowledge limit on the human side to be analogous to anything. Or the residual human effect could be shown to be purely motivational, vanishing when the person has no stake in the self-image, while the agent effect persists in the stakeless condition.

Either result would break the Layer 3 analogy: the first by dissolving the human phenomenon into pure artifact, the second by showing the two effects share an appearance but not a cause. Note that F3 attacks only the analogy. It cannot touch Proposition 3, which never depended on the human case. That separation is the whole point of keeping the human material at Layer 3.

The three criteria are ordered by the layer they attack:

- F1 attacks the Layer 1 bound itself.
- F2 attacks the agent-side application of it.
- F3 attacks the Layer 3 human analogy.

A reader who wants to disprove this post now knows exactly which experiment disproves which part of it. Importantly, disproving the human analogy leaves the formal result standing, which is exactly the independence the Franzen caveat requires.

## The Portability Gap for Awareness, and Why the Whole Series Needs This Post

[Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) introduced the portability gap and quantified it for Simulation. It deferred one thing explicitly: the proof that a property genuinely cannot certify itself from within, and therefore genuinely requires the external loop, beyond merely benefiting from one. [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) named the gap for Abstraction and Rationality, and left the same warrant open.

This is where the deferral is paid off. Part of it is paid off here, and part is not.

For a provability-based reasoner, Proposition 3 is the proof. The reason the external verification loop is not optional scaffolding is that the property of Awareness cannot be made fully self-consistent from within. The reasoner cannot certify its own soundness by internal reflection without the collapse the theorem describes. So the certificate the system needs, a trustworthy verdict on its own reliability, cannot be produced internally, and must come from a loop external to the reasoner.

The portability gap for Awareness is the latency and compute cost of that external loop, the shadow-mode reconciliation mechanism. Unlike the gaps in [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) and [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md), this one is now shown to be structurally unavoidable for the class of reasoner the theorem governs, beyond merely useful. The cost comes from the limit, and a better architecture would not remove it.

This is also the point at which the portability gap introduced in [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) gets its actual formal justification, beyond its definition. That post defined the gap as the cost of the external loop a property needs because it cannot certify itself, and stated openly that the "cannot certify itself" clause was assumed there and left unproven. Proposition 3 supplies that proof, for Awareness and for the class of reasoner it applies to.

Without this post, the portability gap is a plausible design principle. With it, at least one property has a theorem behind the claim that its verification cost is structural. The series has an anchor point where the coined term stops being a useful heuristic and becomes, for one property and one class of reasoner, a consequence of logic.

What is not paid off here, and must not be claimed here, is the generalization to the other four properties. It is tempting, given the parallel structure of the series, to read Proposition 3 as if it proved that Simulation, Abstraction, Rationality, and Optimization each carry their own hidden self-consistency theorem. They do not. Only Awareness gets an actual formal-system-grade result in this series.

Any reason external verification looks structurally required for the other four is a Layer 3 argument, an interpretive generalization this post does not make. This post proves one property's theorem and stops.

What this post licenses is narrower and more defensible. If even a rigorously scoped formal reasoner cannot fully certify one of its own properties from within, that is a genuine reason to expect the weaker, informal versions of the same difficulty in the other properties. It is a reason, therefore, to treat external falsification as the default. That is an estimate, offered as one. It is the bridge from the one theorem this post proves to the design stance the series recommends.

## The Property Verdict Ledger

The series accumulates one artifact across its posts, a ledger with rows added post by post. [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) entered Noticing and Simulation, and [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) entered Abstraction and Rationality. This post enters Awareness, keeping the same six fields.

**Awareness**

*Formal Proposition:* Proposition 3: Critch's resource-bounded Loeb's theorem, a provability-based reasoner cannot derive {% katex() %}\Box(\Box\phi \rightarrow \phi){% end %} without deriving {% katex() %}\Box\phi{% end %} for arbitrary {% katex() %}\phi{% end %}

*Human Instance:* Dunning-Kruger miscalibration, interpretation revised as largely Regressional Goodhart artifact (Kruger and Dunning 1999, Nuhfer et al. 2017, Gignac and Zajenkowski 2020), plus Bandura self-efficacy and reciprocal determinism as the behavioral-consequence complement (Bandura 1977, 1986)

*Agent Instance:* Situational-awareness evals showing self-knowledge far from a human baseline and only partly tied to general knowledge (Laine et al. 2024), and an illustrative shadow-mode control-plane reconciliation gap between agent self-report and independent ground-truth check

*Exact vs. Approximate:* Layer 1 exact for the theorem, holding for provability-based reasoners only. Agent-side application exact for provability-based agents and a Layer 3 analogy for deployed language models. Layer 3 analogy for the human side, never the same theorem

*Verdict:* Agent does not reliably demonstrate Awareness: it cannot certify its own soundness from within, by theorem for the provability-based case and by evidence for the deployed case

*Control-Plane Consequence:* The shadow-mode reconciliation loop: an external audit that checks work against ground truth the agent did not generate, run as a separate control-plane mechanism because Proposition 3 proves self-assessment cannot replace it for the reasoner class it governs

The Exact-versus-Approximate field carries the discipline of this post into the ledger with one more distinction than the earlier entries needed, because this post has a layered agent side.

The theorem is exact for provability-based reasoners. The agent-side application is exact for agents that genuinely are provability-based, and an analogy for those that are not. The human side is an analogy throughout, at Layer 3, with its own contested interpretation attached.

The verdict is negative for the agent. That is a precise statement, with no insult to systems that do real work. One property, a system's ability to certify the reliability of its own reasoning from within, is absent by theorem for one class of reasoner and by evidence for the others.

The Control-Plane Consequence field is what makes the ledger a gate as well as a diagnosis, and this entry's consequence is the one the whole series has been pointing at.

A failed Awareness verdict does not stop at "the agent does not know itself." It names the shadow-mode reconciliation loop as the required architectural response: an external audit against ground truth, run as a separate mechanism. That separation is required precisely because Proposition 3 proves, for the reasoner class it governs, that the agent's self-assessment cannot be made to do the loop's job.

This is the concrete deployment gate that Awareness's Layer 1 result proves is structurally necessary. It is the worked example the series' ledger was built to reach.

## What This Post Did Not Claim

Because the theorem at the center of this post belongs to the most abused family of results in the neighborhood, the closing list of omissions carries more weight here than anywhere else in the series. Each item is a claim this post deliberately refused to make.

- It has not been claimed that a human brain is a formal axiomatic system, or that human self-knowledge is limited by Godel's or Loeb's theorem. Those are the exact claims Franzen documented as abuse, and the human material in this post is held at Layer 3 as an analogy for precisely that reason. The Dunning-Kruger pattern is cited with its revised, largely Regressional Goodhart interpretation attached, and Bandura's self-efficacy is cited as a separate behavioral finding, neither as an instance of the theorem.

- It has not been claimed that an arbitrary language-model agent is subject to Proposition 3 by default. The theorem is scoped to provability-based reasoners in the strict sense of Definition 4. Its application to a deployed language model is argued as an analogy, weighted by how much the agent's self-assessment actually functions as an internal soundness certificate, never as automatic. Where an agent's self-trust is genuinely provability-based the bound is exact. Where it is not, the case for external verification rests on the empirical patterns, and the post says so.

- It has not been claimed that a sound reasoner's proofs are unreliable. Proposition 3 concerns the reasoner's inability to use its own reliability as a general internal premise about itself, which is a different and more specific limit than the reliability of proofs. Confusing the two would be a separate error.

- It has not been claimed that the other four properties each carry a hidden self-consistency theorem. Only Awareness gets a formal-system-grade result in this series. The generalization to the other four is this series' Layer 3 estimate, not proved here, and reading Proposition 3 as if it proved four more theorems would be exactly the overreach the layer discipline exists to prevent.

- It has not been claimed that no external formal prover could ever certify a weaker prover's reflection principle. Critch's resource-bounded construction grants exactly that, for a strictly weaker bound, and this post cites the same construction. What is claimed is narrower: that doing so does not terminate the regress a stacked-provers fix is chasing. The certifying prover's reflection faces the identical unprovability, one level up, and staying inside the space of derivations never reaches a level where that stops being true.

{% cognitive_map(root="Awareness and the Proof a Reasoner Cannot Write About Itself") %}
{
  "groups": [
    {
      "theme": "Awareness: A System Grading Its Own Homework",
      "c": "mint",
      "points": [
        "Awareness is second-order: not \"what is the answer\" but \"is my belief about this reliable,\" which is why this series treats it on its own, outside the paired properties.",
        "Heinz von Foerster's second-order cybernetics named the closure problem directly: a system that includes itself in its own description has no vantage point inside itself from which the resulting regress terminates cleanly.",
        "Definition 4 pins the self-trust mechanism down to one exact operation: a reasoner that accepts a claim because it can derive a proof of that claim within its own formal system, nothing broader.",
        "The reflection principle, \"if I can prove it, it is true\" as a general internal schema, is the exact internal statement of the self-trust a self-critique step is implicitly asking a reasoner to supply."
      ]
    },
    {
      "theme": "The Loebian Obstacle",
      "c": "sky",
      "points": [
        "Proposition 3, Critch's resource-bounded generalization of Loeb's theorem, proves that no consistent, sufficiently powerful provability-based reasoner can derive general reflection over its own provability predicate without thereby being able to derive any claim at all, true or false.",
        "The diagonal construction is the mechanism: a self-referential sentence built by the diagonal lemma turns the assumption of general reflection for one claim into an unconditional proof of that claim, collapsing conditional trust into blanket assertion.",
        "Critch's resource-bounded version matters because it shows the obstacle survives a finite bound on proof length, the move required before the theorem can be said to govern any real, resource-limited agent as well as an idealized one.",
        "The obstacle is not that a sound system's proofs are unreliable. It is that the system cannot use that reliability as a general internal premise about itself without the collapse the theorem describes."
      ]
    },
    {
      "theme": "The Franzen Caveat: Where the Theorem Does and Does Not Reach",
      "c": "peach",
      "points": [
        "Torkel Franzen documented the misuse of Godel's theorems at the interface of logic, AI, and philosophy of mind, and named the exact error this post is built to avoid.",
        "The theorem is claimed for exactly one class: a reasoner whose self-trust is literally provability-based in the sense of Definition 4. It says nothing about consciousness, minds in general, or any system that does not reason this way.",
        "A deployed language-model agent is not a provability-based reasoner by default. Its inclusion is an argued analogy weighted by how much its self-report functions as an internal soundness certificate, never an automatic application of the theorem.",
        "A statistical generalization bound from learning theory is a real, separate reason a system cannot fully validate itself on its own training data, but it is not Loeb's theorem, and treating the two as one limit would be the same category error moved to a new pair of fields."
      ]
    },
    {
      "theme": "Two Human Anchors, and the Loop That Escapes the Regress",
      "c": "rose",
      "points": [
        "The classic Dunning-Kruger miscalibration finding has been substantially revised: reanalyses show much of the pattern is a Regressional Goodhart artifact of noisy self-assessment measured against a noisy performance grouping, more than a pure metacognitive deficit.",
        "Bandura's self-efficacy is the behavioral-consequence complement to Dunning-Kruger: a capability belief that partly makes itself true or false through the persistence and effort it causes a person to invest.",
        "Situational-awareness evals and a shadow-mode reconciliation gap are the agent-side evidence: self-knowledge stays far from a human baseline, and in the illustrative case self-reported confidence runs systematically ahead of an independent ground-truth check.",
        "The portability gap for Awareness is the cost of a reconciliation loop that checks work against a ground truth the agent did not generate, since stacking additional provers only pushes the same unprovability up one level and never terminates it."
      ]
    }
  ]
}
{% end %}
<details>
<summary>Read the Cognitive Map as plain text</summary>

**Awareness: A System Grading Its Own Homework**

1. Awareness is second-order: not "what is the answer" but "is my belief about this reliable," which is why this series treats it on its own, outside the paired properties.
2. Heinz von Foerster's second-order cybernetics named the closure problem directly: a system that includes itself in its own description has no vantage point inside itself from which the resulting regress terminates cleanly.
3. Definition 4 pins the self-trust mechanism down to one exact operation: a reasoner that accepts a claim because it can derive a proof of that claim within its own formal system, nothing broader.
4. The reflection principle, "if I can prove it, it is true" as a general internal schema, is the exact internal statement of the self-trust a self-critique step is implicitly asking a reasoner to supply.

**The Loebian Obstacle**

5. Proposition 3, Critch's resource-bounded generalization of Loeb's theorem, proves that no consistent, sufficiently powerful provability-based reasoner can derive general reflection over its own provability predicate without thereby being able to derive any claim at all, true or false.
6. The diagonal construction is the mechanism: a self-referential sentence built by the diagonal lemma turns the assumption of general reflection for one claim into an unconditional proof of that claim, collapsing conditional trust into blanket assertion.
7. Critch's resource-bounded version matters because it shows the obstacle survives a finite bound on proof length, the move required before the theorem can be said to govern any real, resource-limited agent as well as an idealized one.
8. The obstacle is not that a sound system's proofs are unreliable. It is that the system cannot use that reliability as a general internal premise about itself without the collapse the theorem describes.

**The Franzen Caveat: Where the Theorem Does and Does Not Reach**

9. Torkel Franzen documented the misuse of Godel's theorems at the interface of logic, AI, and philosophy of mind, and named the exact error this post is built to avoid.
10. The theorem is claimed for exactly one class: a reasoner whose self-trust is literally provability-based in the sense of Definition 4. It says nothing about consciousness, minds in general, or any system that does not reason this way.
11. A deployed language-model agent is not a provability-based reasoner by default. Its inclusion is an argued analogy weighted by how much its self-report functions as an internal soundness certificate, never an automatic application of the theorem.
12. A statistical generalization bound from learning theory is a real, separate reason a system cannot fully validate itself on its own training data, but it is not Loeb's theorem, and treating the two as one limit would be the same category error moved to a new pair of fields.

**Two Human Anchors, and the Loop That Escapes the Regress**

13. The classic Dunning-Kruger miscalibration finding has been substantially revised: reanalyses show much of the pattern is a Regressional Goodhart artifact of noisy self-assessment measured against a noisy performance grouping, more than a pure metacognitive deficit.
14. Bandura's self-efficacy is the behavioral-consequence complement to Dunning-Kruger: a capability belief that partly makes itself true or false through the persistence and effort it causes a person to invest.
15. Situational-awareness evals and a shadow-mode reconciliation gap are the agent-side evidence: self-knowledge stays far from a human baseline, and in the illustrative case self-reported confidence runs systematically ahead of an independent ground-truth check.
16. The portability gap for Awareness is the cost of a reconciliation loop that checks work against a ground truth the agent did not generate, since stacking additional provers only pushes the same unprovability up one level and never terminates it.

</details>

Before trusting any agent's report that its own work is correct, ask one thing: is that report an internal certificate, a signal the agent generates about itself and treats as sufficient ground to accept its own conclusion? If it is, then to exactly the degree the agent's self-trust is provability-based, Proposition 3 already tells you the certificate cannot be the sound one you need, and a deeper self-check is the same forbidden operation done more thoroughly. The only signal that escapes the bound is one produced by a loop external to the agent, checking the work against a standard the agent did not generate. A confidence a system computed about itself, and a verdict an independent loop computed against ground truth, look identical on the dashboard. They stop looking identical the moment the work has an effect, and the reconciliation loop is the difference between finding out before that moment and finding out after.

---
<sup>[1]</sup> Laine, R., Chughtai, B., Betley, J., Hariharan, K., Scheurer, J., Balesni, M., Hobbhahn, M., Meinke, A. & Evans, O. (2024). *Me, Myself, and AI: The Situational Awareness Dataset (SAD) for LLMs.* NeurIPS 2024 Datasets and Benchmarks Track. arXiv:2407.04694.

<sup>[2]</sup> von Foerster, H. (2003). *Understanding Understanding: Essays on Cybernetics and Cognition.* Springer.

<sup>[3]</sup> Yudkowsky, E. & Herreshoff, M. (2013). *Tiling Agents for Self-Modifying AI, and the Loebian Obstacle.* MIRI Technical Report.

<sup>[4]</sup> Critch, A. (2019). *A Parametric, Resource-Bounded Generalization of Loeb's Theorem, and a Robust Cooperation Criterion for Open-Source Game Theory.* Journal of Symbolic Logic, 84(4), 1368-1381. Preprint arXiv:1602.04184 (2016).

<sup>[5]</sup> Loeb, M. H. (1955). *Solution of a Problem of Leon Henkin.* Journal of Symbolic Logic, 20(2), 115-118.

<sup>[6]</sup> Franzen, T. (2005). *Godel's Theorem: An Incomplete Guide to Its Use and Abuse.* A K Peters.

<sup>[7]</sup> Kruger, J. & Dunning, D. (1999). *Unskilled and Unaware of It: How Difficulties in Recognizing One's Own Incompetence Lead to Inflated Self-Assessments.* Journal of Personality and Social Psychology, 77(6), 1121-1134.

<sup>[8]</sup> Nuhfer, E., Fleisher, S., Cogan, C., Wirth, K. & Gaze, E. (2017). *How Random Noise and a Graphical Convention Subverted Behavioral Scientists' Explanations of Self-Assessment Data: Numeracy Underlies Better Alternatives.* Numeracy, 10(1), Article 4.

<sup>[9]</sup> Gignac, G. E. & Zajenkowski, M. (2020). *The Dunning-Kruger effect is (mostly) a statistical artefact: Valid approaches to testing the hypothesis with individual differences data.* Intelligence, 80, 101449.

<sup>[10]</sup> Manheim, D. & Garrabrant, S. (2018). *Categorizing Variants of Goodhart's Law.* arXiv:1803.04585.

<sup>[11]</sup> Bandura, A. (1977). *Self-efficacy: Toward a Unifying Theory of Behavioral Change.* Psychological Review, 84(2), 191-215.

<sup>[12]</sup> Bandura, A. (1986). *Social Foundations of Thought and Action: A Social Cognitive Theory.* Prentice-Hall.
