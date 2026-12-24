+++
authors = ["Yuriy Polyulya"]
title = "The Shared Ancestor Problem"
description = "Two series on this blog solved the same puzzle. Neither knew the other existed. Both landed on one rule: a check is only as good as the mistake it cannot inherit. The rule comes in two flavors, one that bends under pressure and one that never does, plus a third case nobody ordered: a process with nothing wrong with it that still needs a babysitter, because of where its inputs came from."
date = 2026-09-06
updated = 2026-12-22
slug = "portable-mind-part5-the-shared-ancestor-problem"
draft = false

[taxonomies]
tags = ["formal-methods", "ai", "mindset", "systems-thinking"]
series = ["portable-mind"]

[extra]
toc = false
series_order = 5
series_title = "The Portable Mind: Five Properties of Thinking"
series_description = """<div class="series-lede">A person and a language model can organize their thinking the same way and still not be right about the same things.</div>Five formal properties of thinking, each pinned to a real theorem: Ashby's Law for Noticing and Simulation, a sufficiency identity for Abstraction, an asymmetric-updating result for Rationality, a resource-bounded Loeb's theorem for Awareness, and cost-aware optimal stopping for Optimization. Every theorem is tested against a matching human finding and a current AI-agent finding. One real case opens the series and closes it."""
+++

Five agent instances score between 0.83 and 1.00 on a convergent proof task, averaging 0.967. By simple headcount, the pool looks like it is performing near its ceiling. Run it through outlier-resistant selection instead and the diversity-adjusted quality signal drops to 0.400, roughly forty cents on the dollar. Five high scores were one answer, restated five times by instances drawn from the same training distribution, with no independent confirmation among them. The algorithm built to reject a corrupted minority did exactly what it was built to do. It found the disagreement and discarded it, on a task where the disagreement was the only genuine signal left in the pool. The measurement comes from [The Independence Illusion](@/blog/2026-07-08/index.md).

That number is from a post on this blog published in July 2026. A different post on this blog, published in September 2026, applied a different theorem {{ cite(ref="1", title="Loeb, M.H. (1955). Solution of a Problem of Leon Henkin, Journal of Symbolic Logic 20(2), 115-118") }} {{ cite(ref="2", title="Critch, A. (2019). A Parametric, Resource-Bounded Generalization of Loeb's Theorem, and a Robust Cooperation Criterion for Open-Source Game Theory, Journal of Symbolic Logic 84(4), 1368-1381") }}: a reasoner whose self-trust is modeled as provability cannot derive a general reflection schema about its own soundness without collapsing into unconditional assertion. That holds for any system satisfying three specific derivability conditions, regardless of how reliable that system actually is.

Neither post cites the other. Both were computing the same requirement, and neither one derived the requirement itself, only one instance of it.

<div class="recap-box">
<span class="recap-label">Argument so far</span>
<ul>
<li><strong><a href="/blog/portable-mind-part1-requisite-variety/">Noticing and the Cost of Not Knowing Enough</a>'s Proposition 1.</strong> {% katex() %}V(\text{outcome}) \geq V(\text{disturbance}) - V(\text{regulator}){% end %}, Ashby's Law, tested against MarketBench's fivefold token-cost underestimate.</li>
<li><strong><a href="/blog/portable-mind-part2-sufficient-abstraction/">Sufficient Abstraction and the Cost of Asking the Wrong Question Twice</a>'s sufficiency identity and Proposition 2.</strong> Sufficiency for {% katex() %}T_{\text{old}}{% end %} carries no guarantee of sufficiency for {% katex() %}T_{\text{new}}{% end %}. Asymmetric likelihood weighting diverges from the true posterior by a gap unbounded in the evidence seen.</li>
<li><strong><a href="/blog/portable-mind-part3-the-unverifiable-self/">Awareness and the Proof a Reasoner Cannot Write About Itself</a>'s Proposition 3.</strong> Critch's generalized version of Loeb's theorem, scoped to a provability-based reasoner, well short of minds in general, the one form of the result this blog treats as actually applying here.</li>
<li><strong><a href="/blog/portable-mind-part4-the-portability-gap/">Optimization and the Ceiling No Retry Can Raise</a>'s Proposition 4.</strong> Cost-aware optimal stopping: the policy that minimizes total expected cost is a reservation-value threshold rule that stops on purpose before the costless ideal, which search cost makes unreachable.</li>
<li><strong>What this post asks next.</strong> Every one of the five external loops those posts named audits something the property it audits could not verify in itself. This post asks what has to be true of an auditor for that audit to mean anything, and finds two reasons a check can fail that differ in kind.</li>
</ul>
</div>

## One Requirement, Computed Twice

Strip the vocabulary each series built for its own purpose and the underlying claim is identical. A verification signal only counts as a check if it draws on something the thing it checks could not also have corrupted. [The Independence Illusion](@/blog/2026-07-08/index.md) proved this for committees: Condorcet's jury theorem, Byzantine fault tolerance, and the Universal Scalability Law all treat redundancy the same way. A committee of language-model instances drawn from overlapping training data fails the independence assumption by default, agreeing confidently for the same reason. Loeb's theorem, applied to a single provability-based reasoner, proves the same requirement fails for a different reason entirely. The reasoner's only available derivation apparatus is the one thing that could be wrong, so there is no computation inside the same system that avoids depending on it.

Both are instances of one question: when a system checks itself, or is checked by something built alongside it, what has to be true of the checker for the check to mean anything? The first draft of this post answered that question with one unified criterion and got it wrong in a specific, instructive way. It treated Loeb's theorem as though it were a third instance of the committee mechanism, correlated failure at the limit where correlation reaches one. Loeb's theorem is no such instance. The two mechanisms differ in kind, and that difference is load-bearing enough that stating it precisely is most of this post's actual content.

Numbering continues from [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md): Propositions resume at 5, and Definition 5 there is followed directly by Definition 7 here. The series assigns the number 6 to no Definition, so no text is missing between them.

<span id="def-7"></span>

<details>
<summary>Definition 7 (Common-Cause Check Validity): what a verification signal actually needs</summary>

**Definition 7** (Common-Cause Check Validity). For a property {% katex() %}P{% end %}, let {% katex() %}\Phi{% end %} be the specific process whose malfunction constitutes {% katex() %}P{% end %}'s failure mode. Let {% katex() %}E_O{% end %} be the event that the object-level output is wrong, and {% katex() %}E_V{% end %} the event that a verification signal {% katex() %}V{% end %}'s verdict about that output is wrong. {% katex() %}V{% end %} is a valid check on {% katex() %}P{% end %} to the degree that two conditions hold:

- **Independence.** {% katex() %}E_V{% end %} and {% katex() %}E_O{% end %} are not both driven by {% katex() %}\Phi{% end %} as a common ancestor. This is stated over an explicit computation graph, inputs, {% katex() %}\Phi{% end %}, the object-level process, {% katex() %}V{% end %}, and any ground-truth channel {% katex() %}V{% end %} has access to, and it is not stated over the raw outputs themselves. A verifier is allowed to read the same inputs the object-level process read. What breaks validity outright is sharing the specific mechanism that could produce the error. Avoiding that shared mechanism is necessary but not sufficient for zero correlation: the inputs themselves can carry a residual difficulty structure no mechanism can fully resolve. That residual is why C1's independence condition is graded, as the next section establishes.
- **Power.** Bounding a verifier's false-negative rate, {% katex() %}\beta = P(V \text{ says pass} \mid E_O \text{ true}){% end %}, below 1 is necessary but not sufficient: a verifier that always says fail achieves {% katex() %}\beta = 0{% end %} while carrying no information at all, since a constant output cannot correlate with anything. The correct condition also bounds the false-positive rate, {% katex() %}\alpha = P(V \text{ says fail} \mid E_O \text{ false}){% end %}, and requires {% katex() %}1 - \beta > \alpha{% end %}, the standard signal-detection condition that a check's true-positive rate must exceed its false-positive rate to carry any real discriminative power.

</details>

> Independence without power certifies a coin flip: unconditionally independent of everything, and unconditionally useless. Power without independence certifies an echo. A checksum computed from the same original data as the payload it verifies satisfies both: it shares an ancestor with the payload, the source data, while sharing nothing with the specific failure mode being checked for: corruption introduced in a transmission channel the checksum's computation never passes through. That is the whole distinction. Sharing an origin differs from sharing a failure mode, and only the second one breaks a check.

{% mermaid() %}
flowchart LR
    classDef term fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef bad fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px;
    classDef good fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    subgraph "Shares Φ"
        I1["Inputs"]:::term --> P1["Φ"]:::term
        P1 --> O1["Object-level output<br/>E_O"]:::term
        P1 --> V1["Verifier V<br/>E_V"]:::bad
    end
    subgraph "Avoids Φ"
        I2["Inputs"]:::term --> P2["Φ"]:::term
        P2 --> O2["Object-level output<br/>E_O"]:::term
        I2 --> G["Ground-truth channel G"]:::term
        G --> V2["Verifier V<br/>E_V"]:::good
    end
{% end %}

<figcaption>Figure 0: the same inputs feed both checkers in both graphs, so reading the same data is never what breaks a check. What differs is whether V's path back to the inputs passes through Φ. On the left it does, failing Definition 7's independence condition, and E_V inherits whatever E_O inherits from Φ. On the right, V reaches the inputs through a separate channel G that never touches Φ, satisfying independence: E_V's dependence on Φ is severed even though V and O still share an ultimate origin.</figcaption>

This is a synthesis of two established tools, with no new theorem. The first is Pearl's causal graphs, specifically the question of whether a shared ancestor creates a dependency between two variables {{ cite(ref="3", title="Pearl, J. (1988). Probabilistic Reasoning in Intelligent Systems: Networks of Plausible Inference, Morgan Kaufmann") }}. The second is the standard signal-detection pairing of false-negative and false-positive rates from hypothesis testing. Definition 7 is this post's construction, assembled from those two tools to state precisely what both series' results were computing separately. No cited source states the combination.

One scoping note the first draft of this criterion got wrong, and the error is instructive. A verifier checking a single object-level output is not a special case of an {% katex() %}N{% end %}-voter committee at {% katex() %}N=2{% end %}. The committee theorem of [The Independence Illusion](@/blog/2026-07-08/index.md) restricts explicitly to odd {% katex() %}N{% end %}, since an even pool admits an exact tie that majority rule cannot resolve. The relational structure differs besides: symmetric peers estimating the same ground truth in parallel, versus an asymmetric pipeline where {% katex() %}V{% end %} is built specifically to inspect an artifact {% katex() %}O{% end %} already produced. The relationship is structural similarity, short of formal reduction: both put a cost on a correlation {% katex() %}\rho{% end %} between error events, and neither theorem is a special case of the other.

Definition 7 states independence and power as two separate conditions. They cannot be satisfied independently of each other, and the definition of correlation fixes the exact relationship between them.

<span id="prop-6"></span>

**The power-margin identity** [Layer 1: Bound]. Let {% katex() %}p = P(E_O){% end %} be the object-level error rate and {% katex() %}q = P(\text{V says fail}){% end %} the checker's flag rate, with {% katex() %}\rho{% end %} the correlation between {% katex() %}E_O{% end %} and {% katex() %}V{% end %}'s fail verdict. Correlation between {% katex() %}E_O{% end %} and {% katex() %}E_V{% end %} itself would be the wrong quantity: {% katex() %}E_V{% end %}, whether {% katex() %}V{% end %}'s verdict is wrong, is a false positive or a false negative depending on which side of {% katex() %}E_O{% end %} it lands, so it is not the single Bernoulli variable this identity is stated over. The power margin is exactly {% katex(block=true) %}(1 - \beta) - \alpha = \rho \sqrt{\frac{q(1-q)}{p(1-p)}}{% end %} When the checker's flag rate matches the object-level error rate, {% katex() %}q = p{% end %}, this reduces to {% katex() %}(1 - \beta) - \alpha = \rho{% end %} exactly. The identity follows from the definition of correlation by algebra alone, so it carries no claim about any particular system.

<details class="proof">
<summary>Derivation: the identity, verified against two numeric cases</summary>

**The setup.** Let {% katex() %}X = \mathbb{1}[E_O]{% end %} and {% katex() %}Y = \mathbb{1}[V \text{ says fail}]{% end %}, Bernoulli variables with {% katex() %}E[X] = p{% end %}, {% katex() %}E[Y] = q{% end %}, matching Definition 7's {% katex() %}\beta = P(V \text{ says pass} \mid E_O){% end %} and {% katex() %}\alpha = P(V \text{ says fail} \mid \lnot E_O){% end %} exactly, both stated over {% katex() %}V{% end %}'s verdict, in place of {% katex() %}E_V{% end %}. Their correlation, by the standard definition for two binary variables, is {% katex() %}\rho = \frac{P(X{=}1,Y{=}1) - pq}{\sqrt{p(1-p)q(1-q)}}{% end %}, which pins down the joint probability: {% katex(block=true) %}P(X{=}1, Y{=}1) = pq + \rho\sqrt{p(1-p)q(1-q)}{% end %}

**The two rates.** {% katex() %}1 - \beta = P(Y{=}1 \mid X{=}1) = P(X{=}1,Y{=}1)/p = q + \rho\sqrt{(1-p)q(1-q)/p}{% end %}. Symmetrically, {% katex() %}\alpha = P(Y{=}1 \mid X{=}0) = \bigl(q - P(X{=}1,Y{=}1)\bigr)/(1-p) = q - \rho\sqrt{pq(1-q)/(1-p)}{% end %}.

**The identity.** Subtracting the two: {% katex(block=true) %}(1-\beta) - \alpha = \rho\sqrt{q(1-q)} \left[ \sqrt{\frac{1-p}{p}} + \sqrt{\frac{p}{1-p}} \right]{% end %} The bracketed term reduces algebraically to {% katex() %}1/\sqrt{p(1-p)}{% end %} exactly, giving the identity stated above. This holds with equality for any joint distribution of two Bernoulli variables, by construction of {% katex() %}\rho{% end %}, exactly.

**Checked against two numeric cases.** At {% katex() %}p=q=0.3{% end %}, {% katex() %}\rho=0.5{% end %}: the joint probability works out to {% katex() %}0.195{% end %}, giving {% katex() %}\beta=0.35{% end %}, {% katex() %}\alpha=0.15{% end %}, and {% katex() %}(1-\beta)-\alpha = 0.5{% end %}, matching {% katex() %}\rho{% end %} exactly as the matched-rate case predicts. At {% katex() %}p=0.3{% end %}, {% katex() %}q=0.5{% end %}, {% katex() %}\rho=0.4{% end %}: the general formula gives {% katex() %}(1-\beta)-\alpha \approx 0.4364{% end %}, matching a direct computation from the joint probability to four decimal places.

</details>

> A checker whose own flag rate happens to match the base error rate it is checking, and whose correlation with the true error is exactly zero, has exactly zero power margin: it is the coin flip Definition 7 already named, now derived. Zero correlation with {% katex() %}E_O{% end %} and positive discriminative power cannot coexist in that setting. The two trade off directly, at a rate the identity makes exact.

This sharpens what Definition 7's independence condition actually forbids. Correlation with {% katex() %}E_O{% end %} itself is allowed, since the power-margin identity shows power requires exactly that. What it forbids is the specific correlation that runs through {% katex() %}\Phi{% end %}.

A checker built on the ground-truth channel {% katex() %}G{% end %} in Figure 0 earns its correlation with {% katex() %}E_O{% end %} legitimately, by actually tracking the truth. A checker sharing {% katex() %}\Phi{% end %} earns the identical numerical correlation for free, by inheriting the same mistake. The power-margin identity cannot tell the two apart on its own: it measures how much correlation power needs, and stays silent on where that correlation is allowed to come from. Supplying the second half is Definition 7's whole job. That is why "independent" in Definition 7 means independent of {% katex() %}\Phi{% end %} specifically. It was never a demand for independence from {% katex() %}E_O{% end %} outright.

## What Diversity Actually Buys, and What It Cannot

A checksum genuinely achieves independence, because the specific defect it screens for happens after the checksum was computed. Most real verification is messier, and the reason is a genuine trade-off, with no sloppy engineering required, stated in the form this blog states every trade-off in: an achievable region.

<span id="def-8"></span>

<details>
<summary>Definition 8 (The Diversity-Correlation Achievable Region): what independence costs and what it cannot buy</summary>

**Definition 8** (Diversity-Correlation Achievable Region). Order the layers of substrate that can be diversified between an object-level process and a checker verifying it, from cheapest to most expensive to change: prompt, then model weights, then training corpus, then the ground-truth channel itself. Let {% katex() %}c(k){% end %} be the engineering cost of diversifying through the {% katex() %}k{% end %}-th layer in that order, and {% katex() %}\rho(k){% end %} the resulting correlation between {% katex() %}E_O{% end %} and {% katex() %}V{% end %}'s fail verdict, in the power-margin identity's sense of {% katex() %}\rho{% end %}, specifically its {% katex() %}\Phi{% end %}-mediated component. The achievable region is the set of pairs {% katex() %}(c(k), \rho(k)){% end %} reachable by diversifying through layer {% katex() %}k{% end %}. It has a floor above zero: {% katex() %}\rho(k) \to \rho_{\min}(\text{task}){% end %} as diversification exhausts every available layer, where {% katex() %}\rho_{\min}(\text{task}) > 0{% end %} is set by the difficulty structure of the task itself, a property of the input space no substrate diversification touches.

</details>

The qualifier "its {% katex() %}\Phi{% end %}-mediated component" in that definition is not a technicality, and skipping it would put Definition 8 at odds with the power-margin identity. The identity already showed that correlation between {% katex() %}E_O{% end %} and {% katex() %}V{% end %}'s fail verdict is not, on its own, something to drive to zero: it is what power is made of. Driving Definition 8's {% katex() %}\rho(k){% end %} toward its floor cannot mean driving *that* correlation down, on pain of driving power down with it, all the way to the coin flip at {% katex() %}\rho = 0{% end %}.

What diversification actually shrinks is narrower. Total correlation between {% katex() %}E_O{% end %} and {% katex() %}V{% end %}'s fail verdict splits into two sources, matching Figure 0's two paths. One is a {% katex() %}\Phi{% end %}-mediated part, earned for free by inheriting the same mistake {% katex() %}O{% end %} makes. The other is a {% katex() %}G{% end %}-mediated part, earned legitimately by actually tracking the truth. Diversifying through a layer targets only the first. A well-built checker never aims for zero total correlation. It diversifies the {% katex() %}\Phi{% end %}-component toward {% katex() %}\rho_{\min}(\text{task}){% end %} while holding, or growing, the {% katex() %}G{% end %}-component that the power-margin identity says its power margin actually depends on. The floor this section is about is a floor on the bad half of the correlation, and leaves the good half unconstrained.

Eckhardt and Lee proved something stronger than an empirical observation about sloppy engineering. Even genuinely independently developed checkers generically produce correlated failures whenever task difficulty varies across the input space. Harder inputs make every checker more likely to fail together, regardless of how differently they were built {{ cite(ref="4", title="Eckhardt, D.E. & Lee, L.D. (1985). A Theoretical Basis for the Analysis of Multiversion Software Subject to Coincident Errors, IEEE Transactions on Software Engineering 11(12), 1511-1517") }}.

Knight and Leveson ran the experiment directly: twenty-seven implementations of the same specification, each written independently by a different programmer and each passing the same acceptance test. They still failed on a shared subset of inputs far more often than an independence assumption predicts, the empirical floor beneath Eckhardt and Lee's theoretical one {{ cite(ref="5", title="Knight, J.C. & Leveson, N.G. (1986). An Experimental Evaluation of the Assumption of Independence in Multi-Version Programming, IEEE Transactions on Software Engineering SE-12(1), 96-109") }}. Littlewood and Miller later extended the model to deliberately forced diversity of development methods. In their model, forced diversity can push coincident failure below what independent development achieves, and in principle even below what full independence would give, when the methods find different inputs hard {{ cite(ref="6", title="Littlewood, B. & Miller, D.R. (1989). Conceptual Modeling of Coincident Failures in Multiversion Software, IEEE Transactions on Software Engineering 15(12), 1596-1614") }}.

So the floor drops under forced diversity. The positive floor Definition 8 assumes describes checkers whose methods find the same inputs hard, and that is the case measured for language models below.

Kim and three coauthors measured the same failure in language models directly {{ cite(ref="7", title="Kim, E., Garg, A., Peng, K. & Garg, N. (2025). Correlated Errors in Large Language Models, arXiv:2506.07962, accepted ICML 2025") }}: LLM errors correlate across models far more than an independence assumption predicts. On one leaderboard dataset, two models that both answer wrong give the same wrong answer 60 percent of the time. That undercuts the independence assumption that naive ensembling, majority-vote aggregation and the committee math of [The Independence Illusion](@/blog/2026-07-08/index.md) rely on.

Auditing that correlation formally is a further step, and this post is not the first to try it either. A concurrent statistical framework audits behavioral entanglement among black-box LLM judges directly. It introduces information-theoretic metrics that track judge over-endorsement bias {{ cite(ref="8", title="Kuai, C., Jiang, J., Zhu, Z., Wang, H., Wu, K., Li, Z., Zhang, Y., Liu, C., Tu, Z., Fan, Z. & Zhou, Y. (2026). A Statistical Framework for Auditing Behavioral Dependence and Induced Bias in LLM Judges, arXiv:2604.07650") }}. It derives a de-entangled verifier-reweighting scheme along lines close to what Definition 7's power condition demands. It stays entirely within the graded, empirical register {% term(url="@/blog/2026-09-06/index.md#prop-8", def="C1, the common-cause clause: a check fails when its own error correlates with the object-level error through a shared mechanism, graded by correlation and escapable at a cost through substrate diversification") %}C1{% end %} covers. It never crosses into the unconditional, self-reference register {% term(url="@/blog/2026-09-06/index.md#prop-8", def="C2, the self-reference clause: Loeb's theorem forbids a provability-based reasoner from certifying its own soundness from within, binary and unconditional, with no escape at any cost") %}C2{% end %} requires.

Both works above already establish that verifiers correlate with what they check. This post's contribution is stating precisely when that correlation is C1's kind and when it is C2's. Neither work needed to draw that distinction, because neither one crosses into the Löbian half of the question at all.

Applied to a checker built from a language model, the hierarchy of shared, diversifiable ancestors runs in the fixed order Definition 8 already named:

- prompt
- model weights
- training corpus
- the ground-truth channel itself

Beyond even the last of these sits one ancestor that Definition 8 treats as untouched by substrate diversity: the difficulty structure of the task itself. A checker built on a completely different model still shares that difficulty structure with the thing it is checking.

That floor is why Definition 7's independence condition has to be graded, correlation {% katex() %}\rho{% end %} somewhere between 0 and 1, finer than a binary valid-or-invalid predicate. The correlation-corrected quality function of [The Independence Illusion](@/blog/2026-07-08/index.md) is the working form of {% katex() %}\rho{% end %} at the committee scale {{ cite(ref="9", title="Ladha, K. (1992). The Condorcet Jury Theorem, Free Speech, and Correlated Votes, American Journal of Political Science 36, 617-634, cited via this blog's Independence Illusion post, 2026-07-08") }}. It was built for this purpose, and explicitly flagged there as that post's interpolation. The multi-agent series' committee math and the single-agent series' verifier math are measuring the same {% katex() %}\rho{% end %}, at two different scales. The shared symbol names one quantity.

### What This Buys: When to Stop Diversifying

Definition 8 names a floor. It does not say where a deployment should rationally stop short of it. That question has an actual answer, provable by the same exchange argument [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md) used for its own stopping rule.

<span id="prop-7"></span>

**Proposition 5** (Diversification Stopping Rule). [Layer 1: Bound] Let {% katex() %}\Delta\rho(k) = \rho(k-1) - \rho(k){% end %} be the correlation reduction bought by diversifying through layer {% katex() %}k{% end %}, and let {% katex() %}\lambda{% end %} be the deployment's exchange rate: how much engineering cost it is willing to pay per unit of correlation reduced. Assume returns are diminishing along Definition 8's cheapest-to-most-expensive order, {% katex() %}c(k)/\Delta\rho(k){% end %} non-decreasing in {% katex() %}k{% end %}, which holds, for example, whenever each layer costs at least as much as the one before it and removes no more correlation. Under that assumption, the policy minimizing cost paid plus residual correlation is to diversify through layer {% katex() %}k{% end %} exactly when {% katex() %}c(k) < \lambda \cdot \Delta\rho(k){% end %}, and stop at the first layer where this fails.

<details class="proof">
<summary>Mathematical proof: the exchange argument, and why the floor is never actually reached</summary>

**The objective.** A deployment choosing how many layers to diversify through is minimizing {% katex() %}C_k + \lambda \cdot \rho(k){% end %}: total cost paid, plus the residual correlation left, weighted by what avoiding it is actually worth. {% katex() %}C_k = \sum_{i \le k} c(i){% end %} is cumulative cost through layer {% katex() %}k{% end %}.

**Why the marginal rule is optimal.** Taking layer {% katex() %}k{% end %} changes the objective by {% katex() %}c(k) - \lambda \cdot \Delta\rho(k){% end %}: it costs {% katex() %}c(k){% end %} and saves {% katex() %}\lambda \cdot \Delta\rho(k){% end %} in residual correlation. Take the step exactly when this is negative, {% katex() %}c(k) < \lambda \cdot \Delta\rho(k){% end %}, and stop otherwise. Any policy that stops before this holds can be improved by taking the next step. Any policy that continues past it can be improved by stopping there. Only the threshold rule is not improvable in either direction.

The diminishing-returns assumption is what makes that local argument a global one. It guarantees that once a layer fails the test, every later layer fails it too. So checking layers in the fixed order and stopping at the first failure is the same policy as checking every possible subset and keeping the best. Without it, a bad layer sitting in front of a good one could make skipping ahead beat the threshold rule outright. A layer costing 100 for a return of 0.1 blocks a later layer costing 1 for a return of 0.2, and stopping at the first failure throws away the second layer's real value. Definition 8's cheapest-to-most-expensive ordering is what the assumption asks the engineering reality to match, so the simplification has a cost.

The exchange argument itself is borrowed from Proposition 4 of [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md), deliberately reused here, though the theorem itself differs. That Proposition 4 solves a stochastic problem, a reservation value pinned by an integral over a continuous draw distribution. This is a deterministic problem over a small, fixed, ordered set of layers instead. Claiming the diversification rule is a special case of Proposition 4 would repeat exactly the overclaim this post already rejected once for the N=2 committee case. What transfers is the proof *technique*, an exchange argument showing a threshold is non-improvable in either direction, while the probability model underneath it stays behind.

**Why the floor is never reached.** For any {% katex() %}\lambda{% end %} below the largest layer ratio {% katex() %}\max_k c(k)/\Delta\rho(k){% end %}, the rule stops at the first layer whose marginal correlation reduction is no longer worth its cost, at some {% katex() %}\rho(k^*) > \rho_{\min}(\text{task}){% end %}, strictly above the floor. For {% katex() %}\lambda{% end %} above that ratio, a deployment willing to pay for every available reduction, the rule takes the last available layer, and even there {% katex() %}\rho{% end %} only approaches {% katex() %}\rho_{\min}{% end %}, because no further layer exists to buy the rest.

</details>

> This is the same shape as the reservation value of [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md), arrived at independently: an ideal a system would reach if the relevant cost were zero, approached but never touched at any positive cost, with the actual stopping point set by what the next unit of improvement is worth to the deployment, whatever closeness to the ideal it would like. That post measured how much search is worth, and this one measures how much independence is worth. In both cases the answer is less than a system would like, for a reason a formula makes precise.

Proposition 5 is about four discrete layers, in the fixed cheapest-to-most-expensive order Definition 8 named: prompt, model weights, training corpus, the ground-truth channel. The chart below runs that rule on one fixed set of illustrative per-layer cost and correlation-reduction numbers. Drag the exchange rate {% katex() %}\lambda{% end %} and watch which layers the rule actually takes, marked directly against {% katex() %}c(k) < \lambda \cdot \Delta\rho(k){% end %}, the condition Proposition 5 proves is the whole policy.

<div style="margin:1.5em 0;">
<div style="display:flex; align-items:center; gap:0.75em; margin-bottom:0.5em; flex-wrap:wrap;">
<label for="lambda-slider2" style="font-size:0.9em; color:#444;">Exchange rate λ, cost per unit of ρ reduced:</label>
<input type="range" id="lambda-slider2" min="0" max="3.1703" value="2" step="0.001" style="flex:1; min-width:140px;">
<span id="lambda-value2" style="font-family:monospace; font-size:0.9em; min-width:4em; text-align:right;">100</span>
</div>
<canvas id="chart-diversify-bars" aria-label="Bar chart with one pair of bars per diversification layer: the layer's cost against that layer's marginal correlation reduction times the exchange rate lambda. The diversification stopping rule says to take a layer while its cost bar is shorter than its priced-benefit bar, and stop at the first layer where the cost bar is taller. The chart marks that first failing layer. Moving the exchange rate slider changes which layers are taken." style="width:100%; aspect-ratio:700/400; border:1px solid #e0e0e0; border-radius:4px; background:#fff; display:block;"></canvas>
<p id="diversify-readout" style="font-size:0.9em; color:#444; margin-top:0.5em;"></p>
</div>
<script>
(function () {
  const canvas = document.getElementById('chart-diversify-bars');
  const ctx = canvas.getContext('2d');
  const slider = document.getElementById('lambda-slider2');
  const lambdaLabel = document.getElementById('lambda-value2');
  const readout = document.getElementById('diversify-readout');
  const layerLabels = ['prompt', 'weights', 'corpus', 'ground truth'];
  const layers = [
    { c: 1, dRho: 0.30 },
    { c: 4, dRho: 0.20 },
    { c: 12, dRho: 0.15 },
    { c: 30, dRho: 0.05 },
  ];
  let W, H, pw, ph;
  const L = 55, R = 20, T = 20, B = 55;
  function stopIndex(layers, lambda) {
    for (let i = 0; i < layers.length; i++) {
      if (!(layers[i].c < lambda * layers[i].dRho)) return i;
    }
    return layers.length;
  }
  function setupCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    W = rect.width; H = rect.height;
    pw = W - L - R; ph = H - T - B;
  }
  function draw() {
    const lambda = Math.pow(10, parseFloat(slider.value));
    const benefits = layers.map(l => lambda * l.dRho);
    const yMax = Math.max(1, ...layers.map(l => l.c), ...benefits) * 1.15;
    function py(v) { return T + (1 - v / yMax) * ph; }
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(L, T); ctx.lineTo(L, T + ph); ctx.lineTo(L + pw, T + ph); ctx.stroke();
    ctx.font = '11px sans-serif'; ctx.fillStyle = '#444'; ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const v = (yMax / 4) * i;
      const y = py(v);
      ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(L, y); ctx.lineTo(L - 5, y); ctx.stroke();
      ctx.fillText(v.toFixed(v < 1 ? 2 : 0), L - 8, y + 4);
    }
    ctx.save(); ctx.translate(15, T + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center'; ctx.fillText('cost / priced benefit', 0, 0); ctx.restore();
    const k = stopIndex(layers, lambda);
    const groupW = pw / 4, barW = groupW * 0.32, gap = groupW * 0.06;
    layers.forEach((l, i) => {
      const gx = L + i * groupW;
      const takes = l.c < benefits[i];
      const cx = gx + groupW * 0.15;
      ctx.fillStyle = (i < k) ? '#2980b9' : '#93b8d1';
      ctx.fillRect(cx, py(l.c), barW, py(0) - py(l.c));
      const bx = cx + barW + gap;
      ctx.fillStyle = (i < k) ? '#27ae60' : '#a3d9b5';
      ctx.fillRect(bx, py(benefits[i]), barW, py(0) - py(benefits[i]));
      if (i === k) {
        ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2;
        ctx.strokeRect(gx + 2, T + 2, groupW - 4, ph - 4);
      }
      ctx.fillStyle = '#333'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(i + 1) + ': ' + layerLabels[i], gx + groupW / 2, T + ph + 16);
      ctx.fillText(takes ? 'take' : 'skip', gx + groupW / 2, T + ph + 30);
    });
    if (k < 4) {
      ctx.fillStyle = '#c0392b'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('stops here', L + k * groupW + groupW / 2, T + 14);
    }
    ctx.fillStyle = '#2980b9'; ctx.fillRect(L + pw - 90, T, 10, 10);
    ctx.fillStyle = '#444'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('c(k)', L + pw - 76, T + 9);
    ctx.fillStyle = '#27ae60'; ctx.fillRect(L + pw - 40, T, 10, 10);
    ctx.fillStyle = '#444'; ctx.fillText('λ·Δρ(k)', L + pw - 26, T + 9);
    lambdaLabel.textContent = lambda.toFixed(lambda < 10 ? 2 : 0);
    readout.textContent = k === 0
      ? ('At λ = ' + lambda.toFixed(2) + ', layer 1 already costs more than it is worth: the rule takes no layers.')
      : k === 4
      ? ('At λ = ' + lambda.toFixed(2) + ', every layer is worth its cost: the rule takes all four, still short of ρ_min(task).')
      : ('At λ = ' + lambda.toFixed(2) + ', the rule takes layers 1 through ' + k + ' and stops before layer ' + (k + 1) + ' (' + layerLabels[k] + '), where cost ' + layers[k].c.toFixed(2) + ' exceeds priced benefit ' + benefits[k].toFixed(2) + '.');
  }
  slider.addEventListener('input', draw);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries, observer) => {
      if (entries[0].isIntersecting) { observer.disconnect(); setupCanvas(); draw(); }
    }, { threshold: 0.2 }).observe(canvas);
  } else { setupCanvas(); draw(); }
  window.addEventListener('resize', () => { setupCanvas(); draw(); });
})();
</script>

<figcaption>Figure 1: one fixed, illustrative cost and correlation-reduction number per layer, with Proposition 5's stopping condition run directly against them. Each bar pair compares that layer's cost to its benefit valued at λ. The rule takes a layer while the cost bar is shorter, and the chart marks the first layer where that stops holding. Drag the slider and watch the stopping point move.</figcaption>

One note this shares with [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md): {% katex() %}\lambda{% end %} is a real number a deployment has to supply, and this post does not derive one. What a unit of residual correlation actually costs, in downstream incidents, wasted retries, or a silently wrong deployment, is a deployment-specific judgment. [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md) already flagged that kind of judgment when it declined to collapse token cost, latency, and context loss into one number. The theorem's shape holds regardless of the number chosen. Only the number itself resists derivation.

## Five Properties, Checked Against the Same Requirement

<span id="prop-8"></span>

**Proposition 6** (Two Structurally Different Reasons a Check Fails). [Layer 2: Fit] Definition 7's requirement resolves differently across the five properties this series formalized, and the resolution splits. Four of the five admit an available, if costly, internal pathway around their own worst-case regime. One does not, for any regime.

<details class="proof">
<summary>Working the five cases against Definition 7</summary>

**Simulation.** {% katex() %}\Phi{% end %} is the noticing process. A verification signal computed purely from noticed variety, the same channel that produced the original forecast, shares {% katex() %}\Phi{% end %} with it: the question "have I noticed enough" is answered using the same resource the forecast itself was built from. An externally-anchored variety estimate, one that does not derive from the same noticed-variety channel, avoids {% katex() %}\Phi{% end %}. It still has to actually cover the task's disturbance variety to satisfy the power condition. Independence relocates Ashby's Law's requirement without discharging it.

**Abstraction.** {% katex() %}\Phi{% end %} is the compression step that produced the working summary {% katex() %}A{% end %} from the raw data {% katex() %}D{% end %}. This is the cleanest case, because the theorem and the graph coincide exactly. By the chain rule, {% katex() %}I(D;T) = I(A;T) + I(D;T \mid A){% end %}, and because {% katex() %}A{% end %} is a deterministic function of {% katex() %}D{% end %}, the sequence {% katex() %}T \to D \to A{% end %} is a Markov chain for any target whatsoever, so the data processing inequality guarantees no computation on {% katex() %}A{% end %} alone can recover the residual {% katex() %}I(D;T \mid A){% end %}. A verifier confined to {% katex() %}A{% end %} shares exactly that residual's absence with the object-level process, and one that returns to {% katex() %}D{% end %} does not share it.

This is a hard zero within the {% katex() %}A{% end %}-only regime, unlike the graded correlation of the other cases. But the regime itself is a choice: nothing prevents a system from retaining and returning to {% katex() %}D{% end %}, at a cost. That escapability is what keeps this case distinct from Awareness, the one case below with no escape at any cost.

**Rationality.** {% katex() %}\Phi{% end %} is more than the weighting function. A verifier applying a genuinely different weight to the same censored evidence stream still shares the actual failure, because the censorship happened in how evidence was sampled, before any weighing. {% katex() %}\Phi_{\text{Rationality}} = (g, \pi){% end %}, the weighting function and the sampling policy together. A valid check needs independence in both: a correct weight applied to a censored sample is still corrupted, and so is a full sample weighed asymmetrically.

**Awareness.** {% katex() %}\Phi{% end %} is the entire derivation apparatus of a provability-based reasoner. This is the case that does not admit an internal escape at any cost. Loeb's theorem, applied to resource-bounded reasoners, proves that no internal derivation, however structured, avoids answering to the same provability predicate the object-level claim itself was derived through. There is no "return to {% katex() %}D{% end %}" move available here the way there is for Abstraction. No analogue of raw data sits outside the derivation system for a check to return to while remaining an internal derivation.

The obstruction binds regardless of the system's actual reliability. A hypothetically perfectly sound reasoner, one whose every proof happens to be true, still cannot derive the general reflection schema. Deriving it for every statement would force the reasoner to derive every statement outright, true or false, which is the collapse into unconditional assertion. This is a fact about what is derivable, separate from what fails together. There is no error to correlate, because the obstruction does not depend on there being one.

**Optimization.** Proposition 4 of [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md) proves the reservation-value threshold rule is exactly optimal given correct inputs. There is no {% katex() %}\Phi{% end %}-level failure to check for in Optimization's mechanism at all. What still requires external governance is addressed separately below, because it is not an instance of either pattern above.

</details>

The pattern that emerges falls short of one criterion with five uniform instances. It shows two structurally different reasons a check can fail, and knowing which one applies changes what the fix actually has to be.

**C1, the common-cause clause**, covers Simulation, Abstraction, and Rationality, plus the multi-agent committee results [The Independence Illusion](@/blog/2026-07-08/index.md) already proved. A check fails when its error correlates with the object-level error through a shared {% katex() %}\Phi{% end %}. This is graded and escapable at a cost per Definition 8's achievable region. It is the reliability-engineering and social-choice mechanism this whole first half of the post has been building: Condorcet, Krum, and the Universal Scalability Law on one side, Ashby's Law, the data-processing inequality, and the asymmetric-updating divergence result on the other.

**C2, the self-reference clause**, covers Awareness alone. Loeb's theorem binds even at zero error rate. There is no failure to correlate, because there is no failure, only a structural fact about what a system can derive about itself. This is binary and unconditional, and it is the one place either series has a proof where the others have a measured or argued-for correlation.

Both clauses cash out as "the check has to live outside the closure of the thing it checks." They give different reasons for it. Collapsing them into one mechanism, the way the first draft of this criterion did, would misstate what Loeb's theorem actually proves.

| | C1, common-cause | C2, self-reference |
|---|---|---|
| Nature | Graded, correlation {% katex() %}\rho \in [0,1]{% end %} | Binary, unconditional |
| Escapable? | Yes, at a cost (Definition 8) | No, for any regime |
| Governs | Simulation, Abstraction, Rationality, the multi-agent committee case | Awareness alone |
| Warrant | Measured or argued-for correlation | Proof, Loeb's theorem |
| Binds at zero error rate? | No, independence can reach it | Yes, unconditionally |

<figcaption>Table 1: the two clauses side by side. They share one conclusion, that external verification is required, and differ on every row of the table, which is why collapsing them into one mechanism was the first draft's central defect.</figcaption>

{% mermaid() %}
graph LR
    classDef c1graded fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef c1hard fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px,stroke-dasharray: 4 4;
    classDef c2 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px;
    classDef ic fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    C1["C1: common-cause<br/>graded, escapable at a cost"]:::c1graded
    C2["C2: self-reference<br/>binary, no escape, any regime"]:::c2
    IC["Inherited Consequence<br/>corollary of C1/C2, not a clause"]:::ic
    C1 --- Sim["Simulation"]:::c1graded
    C1 --- Rat["Rationality"]:::c1graded
    C1 --- MA["Multi-agent committee<br/>Independence Illusion"]:::c1graded
    C1 -.-> Abs["Abstraction<br/>hard-zero sub-case, still escapable"]:::c1hard
    C2 --- Awa["Awareness"]:::c2
    IC --- Opt["Optimization"]:::ic
{% end %}

<figcaption>Figure 2: five properties plus the multi-agent case, sorted by which structural pattern actually governs their failure. Solid soft lavender is graded C1. Dashed soft lavender marks Abstraction's hard-zero sub-case, which looks C2-shaped locally but stays escapable, the distinction the next section proves. Bold deep lavender is C2's unconditional bind. Optimization sits outside both, governed by composition, with no failure of its own.</figcaption>

This lines up with the correspondence [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md) drew to {% term(url="@/blog/2026-09-05/index.md", def="Monitor-Analyze-Plan-Execute-Knowledge: the autonomic-computing reference loop Kephart and Chess formalized in 2003, mapped in Post 4 onto this series' five properties, with Knowledge sitting cross-cutting, outside the pipeline stages") %}MAPE-K{% end %} at exactly one seam and diverges from it at another. Knowledge's cross-cutting position there, standing outside the four active stages, is why Awareness stands alone here too. C2 governs a property that answers for the whole loop, beyond any one stage of it, and that structural reason is the same in both posts.

Where the two correspondences part ways is Optimization. Execute sits inside the active pipeline in the mapping of [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md), on the same footing as Monitor, Analyze, and Plan. Those three correspond to the properties C1 does govern here: Simulation, Abstraction, and Rationality. Optimization does not follow its own pipeline neighbors into C1, for the composition reason argued below. Two independently built structural pictures agree exactly on where Awareness sits and disagree on whether Optimization is ordinary. That disagreement is this section's finding, reached from a different direction.

One dashed line in that figure is doing more work than it looks like it's doing.

### Is the split actually exhaustive

Checked directly, because Abstraction's hard zero is a plausible place for a third category to be hiding, the way Awareness turned out to hide C2 in the first place. Confined to computing from {% katex() %}A{% end %} alone, the data processing inequality gives exactly zero recoverable information about the discarded residual. That is a hard fact, with none of the grading between 0 and 1 that Simulation's variety bound and Rationality's divergence bound show. Within the {% katex() %}A{% end %}-only regime, Abstraction looks momentarily Loeb-shaped: absolute, with no grading.

It is no third category, for the same reason C2 does not reduce to C1 in the other direction. Whether the {% term(url="@/blog/2026-08-30/index.md", def="Data-Processing Inequality: no downstream computation can increase the information a signal carries about a target beyond what its input already carried, proven in Post 2 via Cover and Thomas (2006)") %}DPI{% end %}'s hard zero applies at all is an architectural choice. Nothing stops a verifier from retaining and returning to {% katex() %}D{% end %}, the re-abstraction remedy this series already prescribes elsewhere, which is always architecturally available and only costly. Loeb's theorem has no analogous escape. There is no "just don't restrict yourself" move available inside the same formal system, because every internal derivation, however structured, answers to the same provability predicate, regardless of how the system is built or reconfigured. The DPI's absoluteness is conditional on an architectural choice a system could make differently. Loeb's is not conditional on anything a system could choose.

That is the actual line between C1 and C2. C1 cases have an available, if costly, internal escape route from their own worst-case regime, and C2 has none, for any regime. C1 splits further into a hard-zero sub-case escapable by regime change, Abstraction, and continuously-graded sub-cases, Simulation, Rationality, and the multi-agent committee result. Both sub-cases remain on the escapable side of the line that actually separates C1 from C2. The split is exhaustive, beyond merely unrefuted.

## The Case a Verification Criterion Cannot Just File Away

Optimization does not fit either clause, and it still needs a place inside the framework. Individual decisions in a controlled multi-agent study showed strong rational cost-benefit logic with minimal escalation of commitment. The same decision, made through symmetrical peer deliberation among several model instances, escalated to near-universal, about 99.2 percent of runs {{ cite(ref="10", title="Barkett, E., Long, O. & Kröger, P. (2025). Getting out of the Big-Muddy: Escalation of Commitment in LLMs, arXiv:2508.01545") }}. The threshold rule of [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md) did not become unsound between the individual case and the group case. Nothing in the object-level mechanism changed.

<span id="def-9"></span>

<details>
<summary>Definition 9 (Inherited Consequence): why a sound mechanism can still need a governor</summary>

**Definition 9** (Inherited Consequence). [Layer 2: Fit] If a property's verification is sound, neither C1 nor C2 applies to its own {% katex() %}\Phi{% end %}, but its inputs are drawn from a property where C1 or C2 does apply, the composed system still needs external verification. The downstream property has no hidden failure of its own. C1 and C2 failures propagate through data dependencies regardless of how sound each individual computation is.

</details>

> A stopping rule fed a corrupted probability estimate will stop at the wrong place with perfect internal consistency, because internal consistency was never what was in question. The rule did not fail. It executed faithfully on state it had no way to audit, because auditing its inputs is an operation its theorem never covered and never claimed to.

Optimization is not a third instance of {% term(url="@/blog/2026-09-06/index.md#prop-8", def="C1, the common-cause clause: a check fails when its own error correlates with the object-level error through a shared mechanism, graded by correlation and escapable at a cost through substrate diversification") %}C1{% end %}. Forcing it into that clause would misstate what Proposition 4 of [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md) actually proves, that the rule itself has no shared ancestor with any error, because it has no error of its own to correlate. Nor is it {% term(url="@/blog/2026-09-06/index.md#prop-8", def="C2, the self-reference clause: Loeb's theorem forbids a provability-based reasoner from certifying its own soundness from within, binary and unconditional, with no escape at any cost") %}C2{% end %}, since nothing about the threshold computation is a self-reference obstruction. And Inherited Consequence is not a peer to C1 and C2 either. Giving it a letter of its own would imply a third *reason a property's check can fail*. This is precisely the case where the check does not fail: it is a corollary of the two clauses under composition.

The word corollary is doing real work here. A sound downstream mechanism sounds like it should offer some protection, the way redundancy ordinarily does. It offers no guaranteed protection, for the reason set out next.

<span id="prop-9"></span>

**No structural guarantee of dilution** [Layer 1: Bound]. If a downstream mechanism is a deterministic function of its input with no branch, cross-check, or aggregation step that compares that input against anything else, composing through it carries no structural guarantee that an upstream C1 or C2 failure is diluted. The propagated error rate can be no higher than the upstream rate. Where it lands below that bound is set by the geometry of the corruption relative to that mechanism's mapping, a fact about that specific mapping and that specific corruption, which soundness does not confer. A downstream mechanism cannot be trusted, on soundness alone, to have reduced the error rate an upstream failure introduced, and cannot be assumed to have left that rate exactly as it was either. The statement follows from its premise, because a stage with nothing to compare its input against has no way to detect corruption.

<details class="proof">
<summary>The argument: why soundness downstream neither corrects nor is bound to preserve what it cannot see</summary>

**The mechanism.** Let {% katex() %}f{% end %} be the downstream computation, sound in the sense that Proposition 4 of [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md) is sound: it correctly implements its own specification given whatever input it receives. Soundness is a claim about {% katex() %}f{% end %}'s relationship to its own input, and silent on the input's relationship to the truth.

**Why composition carries no guarantee either way.** Suppose the upstream signal is wrong with probability {% katex() %}\varepsilon{% end %}, and {% katex() %}f{% end %} has no second input, cross-check, or aggregation over multiple estimates that could reveal this. Then {% katex() %}f{% end %} cannot condition its behavior on whether the input is wrong, because a wrong input and a right one differ only in value, never in any signal {% katex() %}f{% end %} can observe.

The propagated error rate cannot exceed {% katex() %}\varepsilon{% end %}, because the output can differ from what the true input would have produced only on inputs that were wrong in the first place. Whether it ends up at {% katex() %}\varepsilon{% end %} or below is left undecided by soundness. It turns on whether {% katex() %}f{% end %} happens to map the specific wrong values the corruption produces to the same output the true values would have produced. That is a question about the geometry of {% katex() %}f{% end %}'s level sets against the corruption's distribution, apart from {% katex() %}f{% end %}'s soundness. A many-to-one {% katex() %}f{% end %}, a threshold comparison among the plainest examples, can absorb corruption that stays on the same side of its boundary the truth was already on. What soundness forecloses is narrower than any claim about the resulting rate: only that {% katex() %}f{% end %} detects the corruption and corrects for it, since detection requires exactly the second signal, cross-check, or aggregation step the premise excludes.

For any particular downstream mechanism, Optimization's threshold rule included, this leaves a case-specific question outside the Layer 1 facts. The question is whether the corruption it actually receives has a geometry {% katex() %}f{% end %}'s mapping happens to absorb, whatever the trustworthiness of {% katex() %}f{% end %}. The statement answers "no guarantee either way" in general. Whether a given stage dilutes or preserves a given upstream failure has to be checked against that failure's shape, taken up below for Optimization specifically.

</details>

> A vote-counting machine that counts every ballot correctly does not care whether the ballots were stuffed. Perfect correctness at the counting stage says nothing about the count's relationship to who actually voted, because the counting stage was never built to check that relationship at all. Composition can move where an error becomes visible, and can happen to blunt it or pass it through whole, depending on how the stage's arithmetic lands relative to the stuffing. It earns no credit either way, because nothing in soundness was ever aimed at getting that relationship right in the first place.

The tempting reading runs the other way, and it fails here. A system with several sound stages generally feels more reliable than any one stage alone, and for genuinely independent errors that intuition is correct: redundancy really does average out uncorrelated mistakes.

A pipeline lacks what a committee has. Each stage consumes only what the one before it produced, so there are no redundant estimates of the same fact to combine and no redundancy to average. The no-dilution statement above is why the usual intuition does not apply here.

{% mermaid() %}
flowchart LR
    classDef term fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef bad fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px;
    classDef good fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    subgraph "Committee: has redundancy to average"
        A1["Estimate 1"]:::term --> Agg["Aggregator<br/>e.g. majority vote"]:::good
        A2["Estimate 2"]:::term --> Agg
        A3["Estimate 3"]:::term --> Agg
        Agg --> Out1["Output<br/>wrong only if most inputs agree wrongly"]:::good
    end
    subgraph "Pipeline: no redundancy to average"
        X["Upstream signal<br/>wrong with probability ε"]:::bad --> F["f: sound, single input,<br/>no cross-check"]:::term
        F --> Out2["Output<br/>error rate not guaranteed<br/>lower than ε either way"]:::bad
    end
{% end %}

<figcaption>Figure 3: an aggregator has several independent-ish estimates to check against each other, so a minority error can be outvoted, the case [The Independence Illusion](@/blog/2026-07-08/index.md) already covers. A single-input pipeline stage has nothing to check its one input against, so nothing in its own soundness promises the output is any less wrong than the input was. Whether it happens to be turns on how the stage's mapping lands relative to the specific corruption, with nothing conferred by soundness.</figcaption>

Calling this a corollary, in place of a third clause, is a claim about its structure, leaving its stakes as high as ever. C1 and C2 answer why a property's check can fail. The no-dilution statement answers a different question: what happens when a sound mechanism sits downstream of one that already failed. For anyone assembling a multi-stage or multi-agent pipeline out of individually-verified pieces, that second question is the one actually load-bearing in production. Soundness at every stage, checked independently, is not evidence the pipeline as a whole is safe to run. That is a practical warning in itself, before the next section narrows to Optimization's specific case, because the general point survives even where that specific case does not.

**Optimization's threshold is a specific case of the no-dilution statement, with its geometry filled in** [Layer 2: Fit]. Whether composition through the threshold rule of [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md) dilutes or preserves what feeds it depends on the geometry that statement leaves open, and that geometry is not generic here. The signal reaching the threshold carries no noise scattered symmetrically around the true value. It inherits Simulation's systematic direction, the token-cost forecast MarketBench measured biased low by a factor of roughly five, and Rationality's systematic direction, Proposition 2's asymmetric updating inflating confidence in whatever hypothesis was already favored. Both push the same way: believed cost down, believed odds of success up, toward the side of the threshold that says keep going.

A threshold does not attenuate a bias aimed at the specific side of {% katex() %}\theta{% end %} it is least equipped to catch. A corrupted value that lands on the wrong side of {% katex() %}\theta{% end %} produces the wrong decision with the same certainty a true value on the right side would have produced the right one. A bias large and consistently signed relative to the margin between the true value and {% katex() %}\theta{% end %} lands on the wrong side far more often than a bias with no preferred direction would. This is what the general result's open question answers to, once the specific shape of the corruption feeding this specific stage is put in.

**Applying Inherited Consequence to the multi-agent escalation result is a hypothesis** [Layer 3: Estimate]. Each agent instance's verdict is read by the others in a symmetrical peer structure. That deliberative coupling would be a shared ancestor of every member's vote, if the coupling is in fact what drives the escalation. It would explain the group's effective independent count collapsing toward one, the same pattern [The Independence Illusion](@/blog/2026-07-08/index.md) formalizes for committees generally.

That qualifier is load-bearing. The account in [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md) of this same study states outright that no formal result pins down which mechanism actually drives the escalation. An information cascade among correlated peers is one candidate among others. This post does not have stronger grounds than that post did. What is solid is narrower than "a live C1 instance." The multi-agent finding is consistent with C1, and would be explained by it if the mechanism turns out to be correlated voting. That is a real, checkable hypothesis about the same data, and not yet a measured mechanism.

[The Constraint Sequence Framework](@/blog/2025-12-27/index.md), this blog's general systems-engineering maxim, said as much already. A constraint that surfaces at one level cannot be resolved by re-optimizing at that level, because the dependency graph puts the binding constraint upstream of where it became visible. The claim stays the same and the grounding changes: precise verification theory replaces a general maxim. Optimization's portability gap is that constraint. The local mechanism is operating on borrowed guarantees from a property that was never secured, while the mechanism itself works.

## Falsification Criteria

**F1 (the common-cause criterion).** A verification signal is exhibited that shares its computation graph's {% katex() %}\Phi{% end %} with the object-level process it checks, thereby failing Definition 7's independence condition, yet still satisfies the power condition as stated in Definition 7 and reliably detects errors at a rate the correlation floor established above says it should not be able to reach.

This would falsify Definition 7 directly. If a checker sharing a common cause with the thing it checks can still reliably discriminate errors above what the correlation floor predicts, the independence condition is not doing the work claimed for it.

**F2 (the self-reference criterion).** A consistent, sufficiently powerful provability-based reasoner is exhibited that derives the general reflection schema for arbitrary statements without thereby becoming able to derive arbitrary falsehoods, while remaining consistent.

[Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md), this series' Awareness post, already states this exact criterion for Proposition 3 as its own F1. It appears here as F2 only because this post's numbering runs C1 first: the two labels name one criterion. A counterexample here breaks C2 alone, leaving C1 and the graded cases untouched.

**F3 (the directional non-dilution claim).** A single-input, non-aggregating, cross-check-free downstream mechanism is exhibited, fed a systematic, directional corruption engineered to land on the side of its decision boundary the mechanism is least equipped to catch, exactly the shape Simulation's and Rationality's biases give Optimization's threshold, whose output error rate is nonetheless measurably lower than the rate at which the corruption itself crosses that boundary.

This would falsify the Layer 2 claim about Optimization specifically, leaving the no-dilution statement intact. That statement claims only that composition carries no guaranteed dilution, which a mechanism that happens to dilute a directional bias would not contradict, since no guarantee was made either way. What F3 tests is narrower, and it is the claim the Optimization case actually needs. Can a bare threshold, with nothing to compare its input against, be relied on to attenuate a bias aimed at the specific side of its own boundary? A counterexample built from symmetric noise would not touch this, since any threshold dilutes symmetric noise that rarely reaches the boundary at all. F3 asks for a different case.

This is the newest and least-tested claim in this post. Unlike F1 and F2, it has not been checked against an independent case beyond the one it was built from. Note the scope the no-dilution statement itself sets: a downstream mechanism that does aggregate multiple estimates, a committee vote, a median filter, is outside what F3 tests at all, and is exactly the subject of [The Independence Illusion](@/blog/2026-07-08/index.md).

**F4 (the diversification stopping rule).** A cost-correlation profile satisfying Definition 8 and Proposition 5's diminishing-returns assumption is exhibited, with a fixed exchange rate {% katex() %}\lambda{% end %}, under which some policy other than Proposition 5's marginal rule reaches a strictly lower value of {% katex() %}C_k + \lambda \cdot \rho(k){% end %} than the marginal rule's stopping point {% katex() %}k{% end %} does.

This is the least likely of the four to fail. The exchange argument behind it is a standard optimality proof for monotone marginal problems, in the same style Proposition 4 of [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md) already uses. The more realistic failure mode is that {% katex() %}\lambda{% end %} is not actually a single stable number. If what a unit of residual correlation costs itself changes with how much correlation remains, the single-exchange-rate premise the proof depends on breaks before the rule does.

## What This Post Did Not Claim

- Nothing here claims that {% term(url="@/blog/2026-09-06/index.md#prop-8", def="C1, the common-cause clause: a check fails when its own error correlates with the object-level error through a shared mechanism, graded by correlation and escapable at a cost through substrate diversification") %}C1{% end %} and {% term(url="@/blog/2026-09-06/index.md#prop-8", def="C2, the self-reference clause: Loeb's theorem forbids a provability-based reasoner from certifying its own soundness from within, binary and unconditional, with no escape at any cost") %}C2{% end %} are two instances of one mechanism. They are distinct. Awareness's obstruction holds at zero error rate, while the three C1 properties' obstructions are statements about correlated error and shrink toward the task's difficulty floor as independent channels are built. Optimization has no obstruction of its own. Conflating them would be the same category-crossing this series' Franzen caveat was built to refuse, committed here in the opposite direction: a reliability-engineering criterion annexing a provability theorem, the reverse of a provability theorem annexing an empirical claim.
- It has not been claimed that a single verifier checking one output is a special case of the committee math at {% katex() %}N=2{% end %}. That claim was made in an earlier draft of this criterion, failed independent review on the grounds stated above, and has been dropped outright. The relationship is structural similarity, short of formal reduction.
- It has not been claimed that Definition 7 is a new theorem, only a synthesis of Pearl's causal graphs and standard signal-detection theory, assembled to state precisely what two already-published series were computing separately. The synthesis is this post's construction, and the tools it is built from are established.
- It has not been claimed that this criterion has passed independent review in the strong sense that phrase usually carries. A protocol-driven check of nine specific, individually-scored claims corrected two real errors that neither round of this post's self-review had caught. The first was the discarded N=2 overclaim above. The second was an earlier power condition that bounded only the false-negative rate, which the always-fail verifier in Definition 7 satisfies while carrying zero information. A third finding was more interesting than either: the review process's attempt to correct a citation detail was itself checked further and found wrong, so the original text, already correctly hedged, was left unchanged. That is a live instance of the exact problem this post is about, a checker's verdict needing a check in turn. It was caught only because the checking did not stop at one pass, and it adds no third error to the tally. None of this is evidence that correlation between drafting and checking reached zero. By this post's Eckhardt and Lee citation, a checking process sharing a training corpus and a task-difficulty structure with the drafting process carries a common ancestor regardless of how independently it was prompted. Whether this particular round of checking cleared that bar was never itself tested. Every claim above should be read as surviving one round of checking of unknown independence, short of independent confirmation in the strong sense the phrase carries elsewhere in this post.
- It has not been claimed that every single-input downstream mechanism propagates an upstream failure at the same rate it received it. The no-dilution statement claims only that composition without a cross-check offers no structural guarantee of dilution either way. A mechanism whose mapping happens to absorb the specific corruption it receives can and sometimes will dilute it. The claim for Optimization specifically, that its threshold does not dilute the bias reaching it, is argued at Layer 2 from the directional shape Propositions 1 and 2 already gave that bias, beyond what the no-dilution statement alone derives. It carries the same single-case, no-independent-counterexample status the rest of Inherited Consequence does.
- It has not been claimed that Proposition 5 tells a deployment what {% katex() %}\lambda{% end %} actually is. It tells a deployment what to do once {% katex() %}\lambda{% end %} is known, the same division of labor [Optimization and the Ceiling No Retry Can Raise](@/blog/2026-09-05/index.md) drew between its own stopping theorem and the token-cost number that theorem needs fed into it.
- It has not been claimed that the diversification stopping rule is optimal for an arbitrary cost-and-benefit profile across the four layers. It requires diminishing returns along Definition 8's ordering, {% katex() %}c(k)/\Delta\rho(k){% end %} non-decreasing in {% katex() %}k{% end %}, stated explicitly in the proof for exactly this reason. A layer that costs little for a large reduction, sitting behind one that costs much for a small reduction, would make skipping ahead beat the threshold rule. The exchange argument only proves the rule cannot be improved along the fixed order, short of every possible subset of layers.
- It has not been claimed that a constant {% katex() %}\lambda{% end %} measures what residual correlation costs under every consensus mechanism. The exchange argument needs one number, the marginal cost of a unit of {% katex() %}\rho{% end %} at the point a deployment is choosing between. That is exactly what the {% katex() %}Q(N,p,\rho){% end %} of [The Independence Illusion](@/blog/2026-07-08/index.md) supplies: a graded, linear-in-{% katex() %}\rho{% end %} interpolation, that post's construction, as Definition 2 there already flagged. A deployment running strict Byzantine quorum consensus instead, where correlated faults crossing a fixed fraction collapse safety as a step, is outside the case {% katex() %}Q{% end %} was built for, and Proposition 5 inherits that scope from it unchanged.
- It has not been claimed that the power-margin identity is a substantive result the way the numbered propositions are. It is an algebraic identity, following directly from the definition of correlation for two Bernoulli variables, true for any joint distribution by construction, with no claim about any particular system. Its content lies in what it forces once Definition 7's two conditions are read together. No falsification criterion is stated for it above for that reason: there is no experiment that could find it false, only a check of the algebra, which the two numeric cases above already are.

{% cognitive_map(root="The Shared Ancestor Problem") %}
{
  "groups": [
    {
      "theme": "One Requirement, Computed Twice",
      "c": "mint",
      "points": [
        "Two series on this blog proved the same requirement from opposite directions without citing each other: a verification signal only counts as a check if it draws on something the thing it checks could not also have corrupted.",
        "A verification signal is valid to the degree it satisfies two separate conditions: independence from the specific process whose malfunction constitutes the failure being checked for, and enough discriminative power that its true-positive rate actually exceeds its false-positive rate.",
        "Independence and power are not two separately tunable knobs. At matched base rates, the power margin equals the correlation between checker and object-level error exactly, which shows why a checker uncorrelated with the object-level error carries zero discriminative power.",
        "What the independence condition actually forbids is narrower than correlation with the truth itself, since power requires exactly that. It forbids only the specific correlation that runs through the shared failure-producing process."
      ]
    },
    {
      "theme": "What Diversity Buys, and What It Cannot",
      "c": "sky",
      "points": [
        "Diversifying a checker's substrate away from the process it checks, through prompt, model weights, training corpus, and finally the ground-truth channel, buys a real reduction in shared-cause correlation, but never reaches zero.",
        "Even genuinely independently built checkers correlate whenever task difficulty varies across the input space, a result proved decades before language models existed and then measured directly in twenty-seven independently written program versions that still failed together far more than independence would predict.",
        "Two recent studies confirm the same floor in language models: LLM errors correlate across models more than an independence assumption predicts, and a separate statistical framework now audits that correlation directly in LLM judges.",
        "How far to push diversification has an exact answer: diversify through a layer exactly while its cost is below what the correlation it removes is worth, and stop at the first layer where that stops holding."
      ]
    },
    {
      "theme": "Two Clauses Behind One Requirement",
      "c": "peach",
      "points": [
        "Checking all five properties this series formalized against the same requirement reveals two structurally different reasons a check can fail, and conflating them was an error an earlier draft of this post made and had to retract.",
        "The common-cause clause covers three of the five properties: a check fails when its own error correlates with the object-level error through a shared process, graded between zero and one and escapable at a cost through substrate diversification.",
        "The self-reference clause covers Awareness alone: the resource-bounded self-reference theorem already proved for a provability-based reasoner binds even at zero error rate, because there is no failure to correlate, only a structural fact about what such a system can derive about itself.",
        "Checked directly, the split is exhaustive: one property's failure looks momentarily as absolute as the self-reference case, but the absoluteness turns out to depend on a regime a system could choose to leave, exactly the escape the self-reference clause never offers."
      ]
    },
    {
      "theme": "Inherited Consequence: When a Sound Mechanism Still Needs a Babysitter",
      "c": "rose",
      "points": [
        "A property whose own verification mechanism is sound, with neither clause applying to its own workings, can still need external verification if its inputs are drawn from a property where one of the two clauses does apply.",
        "A downstream mechanism with no cross-check on its input carries no structural guarantee of diluting an upstream error, which is exactly why the comfort redundancy provides in a committee does not transfer to a pipeline, where each stage only ever sees what the one before it produced.",
        "The property that stops early under cost inherits exactly this problem: the bias feeding its stopping decision is directional, unlike symmetric noise, pushing believed cost down and believed odds of success up on precisely the side that says keep going, which a bare threshold has no way to catch.",
        "The post closes by naming its own open epistemic status directly: a review process that caught two real errors in its own construction is evidence checking helped, and leaves open whether the checking process was independent of the process that built what it checked."
      ]
    }
  ]
}
{% end %}
<details>
<summary>Read the Cognitive Map as plain text</summary>

**One Requirement, Computed Twice**

1. Two series on this blog proved the same requirement from opposite directions without citing each other: a verification signal only counts as a check if it draws on something the thing it checks could not also have corrupted.
2. A verification signal is valid to the degree it satisfies two separate conditions: independence from the specific process whose malfunction constitutes the failure being checked for, and enough discriminative power that its true-positive rate actually exceeds its false-positive rate.
3. Independence and power are not two separately tunable knobs. At matched base rates, the power margin equals the correlation between checker and object-level error exactly, which shows why a checker uncorrelated with the object-level error carries zero discriminative power.
4. What the independence condition actually forbids is narrower than correlation with the truth itself, since power requires exactly that. It forbids only the specific correlation that runs through the shared failure-producing process.

**What Diversity Buys, and What It Cannot**

5. Diversifying a checker's substrate away from the process it checks, through prompt, model weights, training corpus, and finally the ground-truth channel, buys a real reduction in shared-cause correlation, but never reaches zero.
6. Even genuinely independently built checkers correlate whenever task difficulty varies across the input space, a result proved decades before language models existed and then measured directly in twenty-seven independently written program versions that still failed together far more than independence would predict.
7. Two recent studies confirm the same floor in language models: LLM errors correlate across models more than an independence assumption predicts, and a separate statistical framework now audits that correlation directly in LLM judges.
8. How far to push diversification has an exact answer: diversify through a layer exactly while its cost is below what the correlation it removes is worth, and stop at the first layer where that stops holding.

**Two Clauses Behind One Requirement**

9. Checking all five properties this series formalized against the same requirement reveals two structurally different reasons a check can fail, and conflating them was an error an earlier draft of this post made and had to retract.
10. The common-cause clause covers three of the five properties: a check fails when its own error correlates with the object-level error through a shared process, graded between zero and one and escapable at a cost through substrate diversification.
11. The self-reference clause covers Awareness alone: the resource-bounded self-reference theorem already proved for a provability-based reasoner binds even at zero error rate, because there is no failure to correlate, only a structural fact about what such a system can derive about itself.
12. Checked directly, the split is exhaustive: one property's failure looks momentarily as absolute as the self-reference case, but the absoluteness turns out to depend on a regime a system could choose to leave, exactly the escape the self-reference clause never offers.

**Inherited Consequence: When a Sound Mechanism Still Needs a Babysitter**

13. A property whose own verification mechanism is sound, with neither clause applying to its own workings, can still need external verification if its inputs are drawn from a property where one of the two clauses does apply.
14. A downstream mechanism with no cross-check on its input carries no structural guarantee of diluting an upstream error, which is exactly why the comfort redundancy provides in a committee does not transfer to a pipeline, where each stage only ever sees what the one before it produced.
15. The property that stops early under cost inherits exactly this problem: the bias feeding its stopping decision is directional, unlike symmetric noise, pushing believed cost down and believed odds of success up on precisely the side that says keep going, which a bare threshold has no way to catch.
16. The post closes by naming its own open epistemic status directly: a review process that caught two real errors in its own construction is evidence checking helped, and leaves open whether the checking process was independent of the process that built what it checked.

</details>

Before trusting any check, whether it is a second model instance voting alongside the first or a verification loop auditing a single agent's output, ask what {% katex() %}\Phi{% end %} is for the specific failure being checked for. Then ask whether the check's computation passes through it. If it does, additional checking through the same pathway adds nothing, and only a genuinely different pathway helps. How different is measured in prompt, weights, training corpus, and the ground-truth channel, each one a harder floor to clear than the last and none of them free. Past all four waits the task's difficulty structure, which Definition 8 treats as a floor no substrate change removes. Before deciding how far down that list to go, put a number on what a unit of residual correlation actually costs, and stop at the first layer that costs more than it saves. Going further than that number justifies spends past the point the spending was worth. And before trusting a property that seems to need no check at all, ask whether its inputs came from somewhere that did, and whether the mechanism in between has anything that could have caught the difference. A sound mechanism fed corrupted state and a sound mechanism fed correct state produce outputs that look identical until the state they were built on turns out to have been wrong. By then the mechanism that failed is not the one anyone was watching.

---

<sup>[1]</sup> Loeb, M. H. (1955). *Solution of a Problem of Leon Henkin.* Journal of Symbolic Logic, 20(2), 115-118.

<sup>[2]</sup> Critch, A. (2019). *A Parametric, Resource-Bounded Generalization of Loeb's Theorem, and a Robust Cooperation Criterion for Open-Source Game Theory.* Journal of Symbolic Logic, 84(4), 1368-1381.

<sup>[3]</sup> Pearl, J. (1988). *Probabilistic Reasoning in Intelligent Systems: Networks of Plausible Inference.* Morgan Kaufmann.

<sup>[4]</sup> Eckhardt, D. E. & Lee, L. D. (1985). *A Theoretical Basis for the Analysis of Multiversion Software Subject to Coincident Errors.* IEEE Transactions on Software Engineering, 11(12), 1511-1517.

<sup>[5]</sup> Knight, J. C. & Leveson, N. G. (1986). *An Experimental Evaluation of the Assumption of Independence in Multi-Version Programming.* IEEE Transactions on Software Engineering, SE-12(1), 96-109.

<sup>[6]</sup> Littlewood, B. & Miller, D. R. (1989). *Conceptual Modeling of Coincident Failures in Multiversion Software.* IEEE Transactions on Software Engineering, 15(12), 1596-1614.

<sup>[7]</sup> Kim, E., Garg, A., Peng, K. & Garg, N. (2025). *Correlated Errors in Large Language Models.* arXiv:2506.07962. Accepted to ICML 2025.

<sup>[8]</sup> Kuai, C., Jiang, J., Zhu, Z., Wang, H., Wu, K., Li, Z., Zhang, Y., Liu, C., Tu, Z., Fan, Z. & Zhou, Y. (2026). *A Statistical Framework for Auditing Behavioral Dependence and Induced Bias in LLM Judges.* arXiv:2604.07650.

<sup>[9]</sup> Ladha, K. (1992). *The Condorcet Jury Theorem, Free Speech, and Correlated Votes.* American Journal of Political Science, 36, 617-634.

<sup>[10]</sup> Barkett, E., Long, O. & Kröger, P. (2025). *Getting out of the Big-Muddy: Escalation of Commitment in LLMs.* arXiv:2508.01545.
