+++
authors = ["Yuriy Polyulya"]
title = "Safe in Probability, Not in Size"
description = "A permanent probe needs a boundary a reviewer can approve once. A discrete-time stochastic control barrier function can serve as that boundary, with a gap: bounding how often a system leaves its safe region says nothing about how far it goes. Under a heavy tail, two designs the reviewer cannot tell apart can differ in their worst day by more than any probability bound will ever report."
date = 2026-09-24
updated = 2026-12-22
slug = "cost-of-knowing-part3-safe-in-probability-not-in-size"
draft = false

[taxonomies]
tags = ["distributed-systems", "control-theory", "systems-thinking", "queueing-theory", "decision-making"]
series = ["cost-of-knowing"]

[extra]
toc = false
series_order = 3
series_title = "The Cost of Knowing: Dual Control, Bounded Probing, and the Limits of Forward Simulation"
series_description = """<div class="series-lede">More simulation says little about conditions nobody has simulated yet.</div>A simulator validated against history has never once been wrong about the past, which is why its clean result is so easy to mistake for evidence. This series asks when to stop simulating and start learning from live operation. Each part takes one step of that decision and ends by naming the condition under which its own recommendation reverses."""
+++

[Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) ended with a design and no resolution. The platform team's admission-control layer no longer sits still and trusts history, and it no longer burns a two-week canary window hoping to catch the one regime it already suspects. It runs Cyclic Adaptive Regulation: a control action that treats its ordinary operation as a continuous measurement. It cycles between regulating and probing the way TCP BBR has been doing at internet scale since 2016. Proposition 2 said this is mathematically necessary. It said nothing about who signs off on it.

That post named the silence at the time. A policy with no scheduled end is a fundamentally different kind of thing to ask an organization to approve than a two-week experiment with a rollback trigger. A reviewer can read a bounded proposal in ten minutes. A standing, perpetual probe has no such shape, because it is never done being reviewed. Loss aversion sharpens the asymmetry further: the reviewer reads the statistics correctly and weighs an open-ended downside against a bounded one. The open-ended one loses every time, regardless of which one the expected-value arithmetic actually favors.

This post answers that gap with a boundary a reviewer approves once, the way you approve a building code and leave the renovations built to it alone. The boundary makes the probe's safety a property of its construction, so no promise has to rest on trust. This series has not once let its apparatus pass a validation check for free, so this post asks the harder question of the boundary itself: bounded how, and bounded against what.

<div class="recap-box">
<span class="recap-label">Argument so far</span>
<ul>
<li><strong><a href="/blog/cost-of-knowing-part1-the-simulation-singularity/">The Simulation Singularity</a>'s Proposition 1.</strong> Refusing to explore an unknown environment does not eliminate the cost of not knowing it. It compounds silently until an incident collects the bill.</li>
<li><strong><a href="/blog/cost-of-knowing-part2-dual-control-and-the-weaponized-probe/">Dual Control and the Weaponized Probe</a>'s Proposition 2.</strong> When parameters are unknown and a control action also changes what can be learned about them, that action has to regulate and explore at once, the dual effect. Cyclic Adaptive Regulation makes that continuous, borrowing the shape TCP BBR already runs at internet scale.</li>
<li><strong>The gap that post left open.</strong> A reviewer can bound and sign off on a two-week experiment. A perpetual probe with no scheduled end offers no such shape, and this post builds the boundary that gives it one.</li>
</ul>
</div>

**Notation used in this post.** Where:

- {% katex() %}h{% end %} and {% katex() %}\mathcal{C}{% end %} are Definition 3's barrier function and the safe region its sign defines
- {% katex() %}\epsilon{% end %} is Definition 3's probability tolerance for ever leaving {% katex() %}\mathcal{C}{% end %}
- {% katex() %}T{% end %} is Definition 3's decision horizon
- Pareto {% katex() %}\alpha{% end %} is the tail-weight parameter in the severity table
- {% katex() %}\eta{% end %} is Corollary 1's CVaR tail fraction, and {% katex() %}\rho{% end %} is the maximum tolerable severity within that tail, chosen independently of {% katex() %}\epsilon{% end %}
- Gunther's USL {% katex() %}\sigma{% end %} and {% katex() %}\kappa{% end %} measure ordinary contention and the coherency penalty, and {% katex() %}\sigma{% end %} is near zero for this post's executors
- {% katex() %}s{% end %} is one executor's comfortable-load rate, {% katex() %}C{% end %} the comfortable concurrency, and {% katex() %}P{% end %} the executor pool size, 8
- {% katex() %}X(n){% end %} in the USL deep dive is throughput at concurrency {% katex() %}n{% end %}, and everywhere else {% katex() %}X{% end %} is the state space of Definition 3 and Proposition 3
- {% katex() %}m_{\text{tot}}{% end %} is the fixed control-authority budget the achievable-region frontier splits
- {% katex() %}M{% end %} is the fleet size in "From Two Controllers to a Fleet" and its defection threshold, the number of controllers simultaneously facing the coordination-signal outage
- B · Bound, F · Fit and E · Estimate are the tags on claims: a proof or a cited fact, a judgment or approximation the text argues for, and a worked example computed from the model

## Why a Rulebook Cannot Do This Job

Picture the obvious alternative first. It is the one most organizations reach for, and seeing why it fails is most of the work of seeing why a control barrier function is the right shape for the job.

A rulebook approach writes down conditions by hand. Do not let the queue exceed 80 percent. Do not probe if downstream health has dropped in the last minute. Roll back if the retry rate crosses a threshold. Each rule, read alone, sounds reasonable. Taken together, they share a defect this series keeps finding under different names. A rulebook is congruent with whatever the engineer who wrote it happened to imagine going wrong. It enumerates the failure modes someone already thought of. It has no structural reason to cover the ones nobody did. The platform team's postmortem, back in [The Simulation Singularity](@/blog/2026-09-13/index.md), was already proof of the pattern: the failure modes worth worrying about are disproportionately the ones nobody thought to write a rule for.

A control barrier function enumerates nothing. It defines a function of the system's state whose sign says whether the system is currently inside a declared safe region. It constrains the control action, at every decision, to keep that function from crossing zero. The rule is to stay inside a declared region, however many ways there turn out to be of leaving it, so no list of things to avoid is needed. That shift, from listing failure modes to bounding a region, is what lets this approach be reviewed once. A reviewer does not have to imagine every way the system could misbehave. They only have to check that the region is the right one and that the barrier keeps the system inside it.

Whether it does that has to be checked. The rest of this post measures how much that promise is worth, and where it runs out.

This system is 8 concurrent executors pulling from a shared backlog and calling a downstream dependency directly, with a comfortable concurrency of 4. Two separate rules govern how fast it clears work, and each sounds reasonable in isolation. Downstream health scales every executor's clearing rate directly: a degraded dependency slows every request in flight, the oldest as much as the newest. Past the comfortable concurrency, contention does the same thing for a different reason. It is the cost any shared, contended resource exacts once more than a few workers draw on it at once: lock contention, connection-pool pressure, memory pressure.

{{ layer(n=3, type="Estimate", id="model-that-degradation-the-sam") }}Model that second effect the way this post's reference model does, a per-executor rate proportional to {% katex() %}(C/n)^2{% end %} once {% katex() %}n{% end %} concurrent requests exceed {% katex() %}C{% end %}. The joint, worst-case throughput at full saturation, all 8 executors busy, has an exact closed form:

{% katex(block=true) %}
\text{Rate}_{\max} = P \cdot s \cdot \left(\frac{C}{P}\right)^2 = \frac{s C^2}{P}
{% end %}

where:

- {% katex() %}s{% end %} is one executor's comfortable-load rate
- {% katex() %}C{% end %} is the comfortable concurrency
- {% katex() %}P{% end %} is the executor pool size

With this model's numbers, {% katex() %}s=37.5{% end %}, {% katex() %}C=4{% end %}, {% katex() %}P=8{% end %}, that ceiling is exactly 75 requests per second, verified directly against this post's reference model. Nothing in the system is broken to produce it. Every rule fired as designed. Health-scaled clearing and contention-scaled clearing are each, on their own, an ordinary and defensible modeling choice. Composed, they produce a real threshold neither rule alone predicts, which is the entire reason a rulebook approach cannot be trusted to catch it in advance.

<details>
<summary>Deeper: why the 1/N shape follows from Gunther's USL for any coherency-dominated system</summary>

{{ layer(n=1, type="Bound", id="the-1-n-tail-this-models-own") }}The 1/N tail in this model's numbers follows from structure, and no power was fitted to the data after the fact. Gunther's Universal Scalability Law describes exactly this class of system: throughput as a function of concurrency {% katex() %}n{% end %}, {% katex() %}X(n) = \gamma n / (1 + \sigma(n-1) + \kappa n(n-1)){% end %}. Here {% katex() %}\sigma{% end %} measures ordinary queueing contention and {% katex() %}\kappa{% end %} measures a coherency penalty, the cost of cross-talk between concurrently active workers that grows with every additional pair of them{{ cite(ref="1", title="Gunther, N.J. (2008). A General Theory of Computational Scalability Based on Rational Functions, arXiv:0808.1431") }}. A system where contention is negligible next to the coherency cost, {% katex() %}\sigma \approx 0{% end %}, the case this model's executors are in, degrades to {% katex() %}X(n) = \gamma n / (1 + \kappa n(n-1)){% end %}. For large {% katex() %}n{% end %} the {% katex() %}\kappa n^2{% end %} term dominates the denominator, forcing {% katex() %}X(n) \to \gamma / (\kappa n){% end %}. Throughput falling as 1/N predates this model. Within USL it is the large-{% katex() %}n{% end %} signature of any system with a coherency penalty and negligible contention, whatever its specific numbers.

{{ layer(n=3, type="Estimate", id="what-usl-does-not-do-is-repr") }}What USL does not do is reproduce this post's piecewise {% katex() %}(C/n)^2{% end %} formula at every {% katex() %}n{% end %}. The two curves share only the asymptotic tail and are different functions. USL degrades smoothly from {% katex() %}n=1{% end %}, while this model holds a full, undegraded rate up to {% katex() %}C{% end %} and only bends past it, a modeling simplification. A {% katex() %}\sigma \approx 0{% end %} USL curve can be fit two ways, both stated exactly. First, {% katex() %}\gamma = 37.5{% end %}, matching this model's comfortable-load rate at {% katex() %}n=1{% end %}. Second, {% katex() %}\kappa = 1/C^2 = 0.0625{% end %}, chosen so USL's peak-throughput concurrency, {% katex() %}\sqrt{1/\kappa}{% end %} in the {% katex() %}\sigma=0{% end %} case, lands on this model's comfortable concurrency {% katex() %}C=4{% end %}. That is the concurrency past which this model's degradation starts. At {% katex() %}n=8{% end %}, the concurrency this post's reference model actually runs, that curve gives roughly 67 requests per second, below the 75 this post derives and verifies directly against its code. The 75 figure stays what it already was: this post's reference model's result, checked against its code, independent of Gunther's formula. What the formula licenses is narrower and still real. The shape of the collapse, decay as 1/N with that exact exponent, is what USL requires of any coherency-dominated system, and it was never chosen to fit this one running case.

</details>

### Naming the Shape: Metastability

{{ layer(n=2, type="Fit", id="metastable-fit") }}This post calls the queue's slow recovery metastable, and the mechanism above earns the word in one specific sense. A metastable state, as this post uses the term, is a state whose relaxation time back to the one true equilibrium is anomalously long, with no second, permanent trap sitting next to it. Below the derived ceiling, there is a single fixed point, approached ever more slowly as traffic nears it, the same qualitative signature physics calls critical slowing down near a bifurcation. The reference model shows it directly: after one health dip, the queue takes 2.1 seconds to drain at a traffic of 40, 38.5 seconds at 70 and 386 seconds at 74.5. At or above the ceiling, the system gains a second, permanent state, genuine bistability, because traffic now exceeds the joint throughput ceiling itself. A queue pushed to saturation stays there after health recovers. The systems literature's "metastable failure", a state that persists after its trigger, is this second, bistable case.

### Rejecting Early as Partial Coordination

{{ layer(n=1, type="Bound", id="name-the-shape-of-the") }}The no-rejection baseline already has a name in game theory. Eight executors independently pull from the same backlog, each accepting a job whenever one is available with no regard for how many others are already busy. That is a textbook congestion game: each player's payoff, an executor's completion rate, depends on how many others are simultaneously using the same shared, contended resource{{ cite(ref="2", title="Rosenthal, R.W. (1973). A class of games possessing pure-strategy Nash equilibria, International Journal of Game Theory, 2, 65-67") }}.

The uncoordinated equilibrium, every idle executor pulling the instant a job is available, falls short of the social optimum. An executor that pulls an eighth job while seven others already contend for downstream lowers everyone's completion rate, an externality its decision never has to count. The gap between that equilibrium and the coordinated optimum has a name and a literature: the price of anarchy{{ cite(ref="3", title="Roughgarden, T. & Tardos, E. (2002). How bad is selfish routing?, Journal of the ACM, 49(2), 236-259") }}. In this model the gap is a factor of two at saturation: four busy executors clear {% katex() %}4s = 150{% end %} requests per second, and all eight clear the 75 of the ceiling above. {{ layer(n=3, type="Estimate", id="measured-directly-against-this") }}Proactive rejection coordinates less than a cap on concurrency would. It leaves the executors alone and caps how deep the backlog grows. In this post's reference model, just past the ceiling, the no-rejection baseline carries about a quarter more backlog-time, 24.7 percent, than the same schedule run with rejection engaged from 70 percent occupancy.

Rejecting early helps here for a reason that separates this model from an ordinary buffer. Standard queueing theory says a bigger buffer only ever helps or is neutral to long-run throughput. That argument assumes the server's rate is fixed, independent of how many requests are waiting on it. This model's clearing rate is coupled to how many executors are busy at once, which tracks queue depth up to the pool size. That coupling stands in for a shared, contended resource: connection or thread-pool exhaustion, memory pressure, duplicate retries consuming downstream capacity while their originals also wait. Once the queue holds eight or more requests, every executor is busy and the pool clears at its joint ceiling, so traffic above 75 can never drain it. Admitting one more request then only lengthens the wait of every request behind it. Rejecting it sheds that demand and holds the queue near the rejection threshold, at the cost of the shed requests themselves. Below the ceiling the queue drains on its own, and the same rejection would have been pure loss. The Model Scope table below states this condition.

Six disciplines carry the argument from here:

- **Control theory** for the barrier itself, the formal object that turns a probability-of-exit guarantee into something a reviewer approves once
- **Risk and decision theory** for the separate gap between bounding how often the barrier is crossed and bounding how badly, and the worst-case CVaR construction that closes it
- **Distributed systems engineering** for the actuator-inversion failure mode, the organizational precedent for bounded experiments, and the two impossibility results that say why a lost coordination signal forces a genuine choice with no compromise available
- **Game theory** for naming the uncoordinated baseline as a congestion game and measuring what coordination buys, down to a fleet's tipping point
- **Cybernetics and verification theory** for naming why a probability-only barrier is a real improvement on a rulebook and still a form of congruence in the one dimension it was never built to watch
- **Practitioner systems literature** for weighing this post's barrier against real, deployed admission-control systems that already solve problems it does not

The Ledger near the end of this post names all six again, with the specific sections each one grounds.

## The Formal Apparatus

<span id="def-3"></span>

<details>
<summary>Definition 3 (Discrete-Time Stochastic Control Barrier Function): a probability bound on ever leaving a declared safe region</summary>

**Definition 3** (Discrete-Time Stochastic Control Barrier Function). Let {% term(url="", def="h: a function of the system's state, chosen so its sign reads directly off a quantity an operator already tracks, in this series' running case, queue occupancy relative to a declared capacity.") %}{% katex() %}h : X \to \mathbb{R}{% end %}{% end %} be a function of the system's state whose zero-superlevel set {% term(url="", def="C (script C): the declared safe region itself, the set of states where h(x) has not yet gone negative.") %}{% katex() %}\mathcal{C} = \{x : h(x) \geq 0\}{% end %}{% end %} defines a declared safe region. A control policy is a valid discrete-time stochastic control barrier function if, for a stated {% term(url="", def="epsilon: the stated, reviewable tolerance for ever leaving the safe region within the horizon, the number a reviewer signs off on once.") %}{% katex() %}\epsilon \in (0,1){% end %}{% end %} and a finite horizon {% term(url="", def="T: the decision horizon the bound is stated over, finite, with no limit taken as T goes to infinity.") %}{% katex() %}T{% end %}{% end %}, the closed-loop trajectory {% katex() %}x(t){% end %} satisfies

{% katex(block=true) %}
\Pr\big[\exists\, t \leq T : x(t) \notin \mathcal{C} \;\big|\; x(0) \in \mathcal{C}\big] \leq \epsilon
{% end %}

where:

- {% katex() %}h(x){% end %} is chosen so its sign reads directly off a quantity an operator already tracks, queue occupancy relative to a declared capacity, in this series' running case, so no translation layer is needed
- {% katex() %}\epsilon{% end %} is the stated, reviewable tolerance for ever leaving the safe region within the horizon, the number a reviewer actually signs off on, once, in place of trusting a probe's good behavior indefinitely
- the bound is on a finite decision horizon {% katex() %}T{% end %}, with no limit taken as {% katex() %}T \to \infty{% end %}, and a longer horizon, all else equal, only ever loosens what a fixed per-step safety margin can guarantee over it

</details>

Cosner, Culbertson, and Ames give this bound its sharpest known form for discrete-time systems by way of Freedman's inequality, sharper than the cruder worst-case bounds the barrier-function literature had relied on before{{ cite(ref="4", title="Cosner, R.K., Culbertson, P. & Ames, A.D. (2024). Bounding Stochastic Safety: Leveraging Freedman's Inequality with Discrete-Time Control Barrier Functions, IEEE Control Systems Letters, 8, 1937-1942") }}.

{{ layer(n=1, type="Bound", id="their-result-does-not-require") }}Their result does not require {% katex() %}h{% end %} to be bounded above, which matters for the running case. Queue occupancy has a hard ceiling, but the *signed distance* a barrier function uses to express how safe a state currently is does not need one. Forcing an artificial upper bound onto it, just to satisfy an older proof technique, would throw away useful structure for no safety benefit. Freedman's inequality adapts the bound to the actual variance of the disturbance process the barrier is fighting, while a distribution-agnostic bound built on Ville's inequality has to assume the worst case. That difference is what makes the resulting probability bound tighter.

Freedman's inequality is the martingale generalization of Bernstein's inequality, the family of results [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) leaned on implicitly when it distinguished a naive sample mean from a robust estimator under heavy tails.

A Hoeffding-style bound treats every step of a martingale as though it could swing across its full possible range, and it charges that penalty however calm the process has been so far. A Bernstein-style bound, and Freedman's inequality specifically, accumulates the process's *conditional variance* step by step. The worst-case range enters only through the size of a single step, so the horizon is no longer charged up front. A downstream dependency that has been quiet for the last several hundred decisions has accumulated little variance, far less than a Hoeffding-style bound would have charged it for merely existing. The barrier's admission decisions can be less conservative as a result.

The gain has the same shape as replacing a plain sample mean with a median-of-means estimator: the sharper method uses what has been happening. The naive one assumes the worst at every step.

<span id="prop-3"></span>

**Proposition 3** (High-Probability Safety Filtration). Given a nominal, unconstrained controller optimizing for whatever objective the admission-control layer already has, a valid discrete-time stochastic control barrier function filters its proposed actions at every decision, modifying them only enough to keep Definition 3's probability bound satisfied, and no more. Formally, the filter is a function {% term(url="", def="X: the state space, the set of every value the system's current state can take. A: the action space, the set of every action a controller can propose or a filter can output.") %}{% katex() %}F: X \times A \to A{% end %}{% end %}, mapping the system's current state and the nominal controller's proposed action to the action actually taken:

{% katex(block=true) %}
F(x, a_{\text{nom}}) = \arg\min_{a \in A} \; \lVert a - a_{\text{nom}} \rVert \quad \text{s.t.} \quad \Pr\big[h(x_{t+1}) \geq 0 \mid x, a\big] \geq 1 - \epsilon / T
{% end %}

The per-step tolerance is {% katex() %}\epsilon / T{% end %} because Definition 3's bound covers the whole horizon. A trajectory that starts in {% katex() %}\mathcal{C}{% end %} and leaves it does so at some first step. Each step's chance of being that step is at most {% katex() %}\epsilon / T{% end %} given the state it starts from, so a union bound over the {% katex() %}T{% end %} steps keeps the total at or below {% katex() %}\epsilon{% end %}. Cosner, Culbertson and Ames's Freedman bound reaches a horizon guarantee with less conservatism than this union bound. The per-step QP is one way of computing this function, and {% term(url="", def="the claim that F's signature is the entire boundary, independent of which algorithm computes it, is what makes it an interface as well as an implementation.") %}the signature is the interface{% end %}, whatever the solver.

- {{ layer(n=1, type="Bound", id="clark-established-the-general") }}Clark established the general framework for constructing control barrier functions for systems driven by stochastic noise, with full or partial state information, including a reciprocal-barrier-function construction proven safe with probability one under stated conditions{{ cite(ref="4", title="Clark, A. (2021). Control barrier functions for stochastic systems, Automatica, 130, 109688") }}. **A caveat belongs here, in the main text.** The same 2021 paper's separate zero-control-barrier-function (ZCBF) theorem, claiming almost-sure safety by a different proof technique, was later shown to be false. So, Clark and Fan give a toy counterexample on which the ZCBF theorem's almost-sure guarantee fails, and they locate the flaw in its proof{{ cite(ref="4", title="So, O., Clark, A. & Fan, C. (2023). Almost-Sure Safety Guarantees of Stochastic Zero-Control Barrier Functions Do Not Hold, arXiv:2312.02430") }}. The same paper shows, by a different proof, that stochastic reciprocal barrier functions are safe with probability one, so the result this post leans on is unaffected. It also derives a modified ZCBF condition that does hold. Two claims need separating. The flawed claim was for *almost-sure* safety, probability exactly one, {% katex() %}\epsilon = 0{% end %}. Definition 3's claim is for a *stated, generally nonzero* {% katex() %}\epsilon{% end %}, a strictly weaker and different guarantee that the 2023 correction does not address. This post uses Clark's reciprocal-barrier-function framework and the Freedman's-inequality result built on top of it, both outside the corrected theorem.
- {{ layer(n=1, type="Bound", id="modifying-them-only-enough-has") }}"Modifying them only enough" has an exact mathematical form. Ames, Xu, Grizzle, and Tabuada unified two things: a control barrier function's safety constraint, and a control Lyapunov function's performance objective{{ cite(ref="5", title="Ames, A.D., Xu, X., Grizzle, J.W. & Tabuada, P. (2016-17). Control Barrier Function Based Quadratic Programs for Safety Critical Systems, IEEE Transactions on Automatic Control, DOI 10.1109/TAC.2016.2638961, arXiv:1609.06408") }}. Both fit inside one per-step quadratic program. The program minimizes deviation from whatever action the nominal controller would have taken. The barrier constraint is the one requirement it must hold. Proposition 3's filter is this CBF-CLF-QP construction, applied to admission control. The nominal controller proposes an accept, throttle, or reject decision, and that proposal plays the role of the unconstrained CLF-optimal action. The filter's job is to find the closest action, in whatever metric the QP uses, that keeps {% katex() %}h(x){% end %} from crossing zero. "Closest" is the literal objective the quadratic program minimizes, which makes "modifying them only enough" a property of the filter's construction.
- {{ layer(n=2, type="Fit", id="a-safety-filter-of-this") }}A safety filter of this kind applied to an admission-control layer's accept, throttle or reject decision is this post's synthesis, with no direct precedent to cite. The literature's usual setting is a robotic or vehicular actuator, and none of the citations above has proven this for a shadow-routing queue. The architecture itself, a learned or otherwise unconstrained policy wrapped by a barrier-function safety filter, is the standard shape of safe reinforcement learning. "What This Buys Over Deployed Overload Control" below both credits that lineage and states what a production overload-control system already has that this post's barrier does not.
- {{ layer(n=3, type="Estimate", id="at-production-request-rates-so") }}At production request rates, solving a fresh quadratic program at every decision costs real time. An admission-control layer making thousands of decisions per second cannot always afford one. Mestres and six coauthors solve this with a resource-aware implementation{{ cite(ref="6", title="Mestres, P., Mousavi, S.S., Ong, P., Yang, L., Das, E., Burdick, J.W. & Ames, A.D. (2025). Explicit Control Barrier Function-based Safety Filters and their Resource-Aware Computation, arXiv:2512.10118") }}. It partitions the state space in advance. Each region gets one closed-form solution, reused until the state crosses into a different region. The online solve only runs again at that boundary. Whether this platform's state space is simple enough for that closed-form approach, or complex enough to need the full online solve, is an engineering question this post flags and leaves open.
- {{ layer(n=1, type="Bound", id="state-what-this-buys-a") }}{% katex() %}F{% end %}'s signature gives a systems architect something too. {% katex() %}F: X \times A \to A{% end %} names an interface boundary as well as a mathematical one. A regulator producing {% katex() %}a_{\text{nom}}{% end %} and a downstream admission mechanism consuming {% katex() %}F{% end %}'s output can be built, tested and reasoned about separately, as long as both agree on {% katex() %}F{% end %}'s domain and codomain. This is the separation of concerns this post argues for below by subsystem, where [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) argued by time. The signature leaves open which runtime enforces it and how {% katex() %}X{% end %} and {% katex() %}A{% end %} are represented in a given language, and the definition is complete without them.

{% mermaid() %}
flowchart LR
    classDef term fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    A["Nominal controller proposes an action<br/>whatever Cyclic Adaptive Regulation<br/>currently wants to do"]:::term
    B["QP checks: does this action<br/>keep h(x) >= 0?"]:::term
    C["Passes through unchanged<br/>no correction needed"]:::term
    D["QP finds the closest action<br/>that keeps h(x) >= 0"]:::term
    E["State updates<br/>one decision later"]:::term
    A --> B
    B -->|"yes"| C --> E
    B -->|"no"| D --> E
    E --> B
{% end %}

<figcaption>Figure 1: Proposition 3's filter has no exit state, the same shape as the ProbeBW-cycle diagram in <a href="/blog/cost-of-knowing-part2-dual-control-and-the-weaponized-probe/">Dual Control and the Weaponized Probe</a>. It checks the barrier condition at every decision for as long as the controller runs. That is what lets a reviewer approve the loop once and leave the individual actions that pass through it alone.</figcaption>

### What Proposition 3 Rules Out

[Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) stated what Proposition 2's intractability result did not claim, and Proposition 3 gets the same treatment. It makes no claim that the filter makes the admission-control layer's underlying decisions optimal. The nominal controller Proposition 2 already built, the one running Cyclic Adaptive Regulation, keeps making whatever decisions it was already making. The filter's job is narrower and more mechanical: modify those decisions only when they would push the system outside {% katex() %}\mathcal{C}{% end %}, and modify them as little as possible even then. A bad nominal policy filtered this way is still a bad policy, just a safely bad one. Proposition 3 buys safety and leaves competence where it was.

Nor is the filter the only safety mechanism a real deployment needs. Netflix's account of automating chaos experiments in production describes the complementary role. It is a controlled, bounded fault-injection platform that checks whether a system tolerates degradation it was designed to tolerate, run continuously with a human-approved blast radius{{ cite(ref="7", title="Basiri, A., Hochstein, L., Jones, N. & Tucker, H. (2019). Automating Chaos Experiments in Production, ICSE-SEIP 2019, arXiv:1905.04648") }}. A discrete-time stochastic control barrier function is the innermost layer of a defense-in-depth architecture, the one that acts automatically, at every decision, with no human in the loop. A chaos-engineering platform is an outer layer, exercised deliberately and reviewed explicitly, that catches whatever the inner layer's disturbance model was never calibrated to expect. This post is about the inner layer only.

## This Model's Barrier, Stated Explicitly

The mapping between this model and Definition 3, stated as a direct correspondence:

| Definition 3's object | This model's version of it |
|---|---|
| State {% katex() %}x(t){% end %} | Queue depth (0 to 200) and downstream health (0 to 100 percent) |
| Barrier function {% katex() %}h(x){% end %} | A signed distance from a declared occupancy ceiling, zero exactly at that ceiling |
| Safe region {% katex() %}\mathcal{C} = \{h \geq 0\}{% end %} | Queue occupancy at or below the declared ceiling. Bounding the chance of crossing it bounds how often the queue gets deep, a different fact from whether it then drains, the probability-versus-magnitude gap "The Boundary Only Watches Probability" states below |
| A filtered action | Rejecting a growing share of arrivals as occupancy nears the ceiling, exactly "modifying actions only enough to keep the probability bound satisfied" from Proposition 3, made literal and computable |
| What the filter does *not* do | Fix downstream health, coordinate with any other service, or manufacture capacity downstream does not have: above the executor pool's joint ceiling, verified directly against this post's reference model, the filter keeps the queue bounded without being able to drain it, because rejection can only shed admitted demand, and no admission policy can clear more than the pool's joint rate |

Return to this model with this table in hand. Its two clearing rules, health-scaled and congestion-compounded, were already justified on their own terms in [The Simulation Singularity](@/blog/2026-09-13/index.md) and [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md). The running case adds a third rule that the reference model leaves out, retries re-entering as arrivals, and it does more formal work than "retries happen" suggests. Once the composed rules are running, external traffic is no longer the only source of arrivals: a request that fails downstream and retries re-enters the same backlog as a new arrival. That is the partly-open construction [The Simulation Singularity](@/blog/2026-09-13/index.md) cited to explain why a load test built on a closed or purely open generator cannot manufacture a correlated-retry regime{{ cite(ref="8", title="Schroeder, B., Wierman, A. & Harchol-Balter, M. (2006). Open Versus Closed: A Cautionary Tale, NSDI '06: 3rd USENIX Symposium on Networked Systems Design and Implementation, 239-252") }}.

With retries added, the running case is an instance of that construction in shape. Arrivals are open at the top, external traffic, and a request that fails downstream re-enters the same backlog as a retry where it would otherwise leave, the follow-up-request mechanism the partly-open model formalizes. The retry probability could be constant, the way Schroeder's {% katex() %}p{% end %} is, or it could rise as downstream health falls, the way the opening incident in [The Simulation Singularity](@/blog/2026-09-13/index.md) describes. The worked ceiling above turns on neither, because the reference model holds traffic fixed: its ceiling and its trap come from the contention coupling alone. Retries push the same way, because a saturated queue sheds failures that come back as new load, so a fixed-traffic model understates how fast the runaway feeds itself.

A discrete-time stochastic control barrier function adds a standing constraint that watches all of these rules at once and intervenes before their composition crosses a declared line. It is a constraint over the rules and adds none to their number. The admission filter is that constraint made computable. Without it, the composed rules run away unfiltered. With it, the rules are unchanged. Something now sits upstream of all of them, watching the same state and correcting the one thing they never counted, up to the limit the table's last row states.

## Separating the Two Demands by Subsystem

[The Simulation Singularity](@/blog/2026-09-13/index.md) named a discipline for resolving an engineering trade-off by separation, with no compromise, borrowed from Genrich Altshuller's study of tens of thousands of patent records{{ cite(ref="9", title="Altshuller, G.S. (1984). Creativity as an Exact Science: The Theory of the Solution of Inventive Problems, Gordon and Breach") }}. It named three separating moves that discipline permits, without stating which, if any, this series would actually take. Validation scope, [The Simulation Singularity](@/blog/2026-09-13/index.md) argued, is asked to be two incompatible things at once: narrow, cheap, and shippable, and wide enough to cover regimes that have not yet occurred.

[Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) separated those demands in time: a regulator for six round trips, an explorer for one, a debtor paying down the explorer's cost for one, never asked to be both at the same instant. Separation by subsystem was the second of the three moves [The Simulation Singularity](@/blog/2026-09-13/index.md) left open. This post takes it, by subsystem. A policy layer stays free to be narrow and wrong while it learns, decoupled from a safety layer that cannot be wrong regardless of what the policy layer tries.

The two separations work by different mechanisms. The separation in time from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) works because the same controller occupies both roles, one after the other. This post's separation by subsystem works because *two different mechanisms* occupy the two roles *simultaneously*, one unconstrained and free to be wrong, one constrained and unable to be. Cyclic Adaptive Regulation, the nominal policy Proposition 2 built, is still free to probe, still free to be occasionally miscalibrated, still free to be as exploratory as [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) argued it must be. Definition 3's filter sits underneath it, watching the same state, correcting only the actions that would leave {% katex() %}\mathcal{C}{% end %}. It is indifferent to whether the policy's reasoning for proposing that action was sound.

That indifference is the source of the review-friction payoff [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) closed by naming. A reviewer approving Cyclic Adaptive Regulation directly has to trust every future decision that policy will ever make, including decisions under conditions nobody has anticipated yet. That is the standing, perpetual-review problem [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) identified and could not solve on its own terms. A reviewer approving Definition 3's barrier instead has to trust one fixed, checkable object: the safe region {% katex() %}\mathcal{C}{% end %}, the stated {% katex() %}\epsilon{% end %}, and, once Corollary 1 below adds it, a magnitude bound {% katex() %}\rho{% end %}. Once that object is approved, the policy layer underneath it can be replaced, retrained, or left to misbehave in ways nobody predicted. The review need not happen again, because the safety property was always a claim about the boundary.

{{ layer(n=3, type="Estimate", id="this-framing-like-part-s") }}This carries the same retrospective-lens qualification [The Simulation Singularity](@/blog/2026-09-13/index.md) already stated in full. Nobody consulted Altshuller's method to invent control barrier functions. Naming it here only explains why separation by subsystem was one of the moves this series' opening framework left open.

## The Cycle Finds Drift, the Barrier Has to Watch the Cliff

[Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) drew a sharp distinction between what BBR-style persistent excitation actually identifies and what it does not. It identifies drift in a continuously-varying local parameter and misses a distant, discontinuous regime shift like the correlated-retry cascade this series opened with. That distinction carries over here, in a form specific to what a barrier function can certify.

Definition 3's safe region {% katex() %}\mathcal{C}{% end %} is calibrated against something: a model of the disturbance the barrier is defending against. In this running case, that means a model of how fast and how far downstream health can move, and how strongly the queue's occupancy compounds that movement.

{{ layer(n=2, type="Fit", id="a-barrier-calibrated-correctly") }}A barrier calibrated correctly against every disturbance the historical record has produced has no calibration at all for a disturbance the record never produced. That is the modeling tax of [The Simulation Singularity](@/blog/2026-09-13/index.md), recurring at the safety layer, one level past the validation layer. A control barrier function certifies safety relative to the disturbance class it was built to defend against, and to no other. Nothing about Definition 3's probability bound distinguishes a well-calibrated barrier from a badly-calibrated one facing a regime its calibration never covered. Both report a clean {% katex() %}\epsilon{% end %}-bound right up until the moment the uncovered regime actually arrives.

A probability-of-exit guarantee therefore covers the disturbance class the barrier's construction assumed, and a barrier's {% katex() %}\epsilon{% end %} says nothing at all about how good that assumption was. Recalibrating the barrier as the system's understanding of its disturbance evolves is the kind of thing Cyclic Adaptive Regulation was built to keep doing, long after setup. The barrier and the regulator it filters are coupled for that reason: the regulator keeps learning what the barrier is defending against.

Reading this against the cybernetic parallel in [The Simulation Singularity](@/blog/2026-09-13/index.md) sharpens the shape further. Ashby's Law of Requisite Variety says a regulator cannot drive outcome variety below the gap between disturbance variety and the regulator's variety{{ cite(ref="10", title="Ashby, W.R. (1956). An Introduction to Cybernetics, Chapman and Hall, Chapter 11") }}. [The Simulation Singularity](@/blog/2026-09-13/index.md) used it to explain why the platform team's original simulator had a residual, unmodeled variety it could never have covered.

A barrier's disturbance model is this kind of variety budget, stated for the safety layer this time. {% katex() %}\mathcal{C}{% end %} is drawn wide enough to absorb every disturbance the model accounts for. Disturbance variety the model leaves out stays in the system with a barrier watching. It reappears, unabsorbed, as the same kind of residual [The Simulation Singularity](@/blog/2026-09-13/index.md) counted in bits. At the safety layer that residual shows up as an excursion the barrier had no way to see coming, certified safe at {% katex() %}\epsilon{% end %} until the moment it happens.

Calibrating a wider {% katex() %}\mathcal{C}{% end %} is the direct analogue of increasing a regulator's variety in Ashby's original accounting, and it faces the identical limit. Variety bought by widening the safe region is variety the barrier can absorb, and variety past that width is variety no barrier, however well constructed, was ever going to catch.

## The Boundary Only Watches Probability

<div class="pull-quote">Bounding the probability of an excursion says nothing about the blast radius.</div>

Everything so far has bounded the *chance* of the queue ever crossing its declared occupancy ceiling. Nothing so far has said anything about *how bad* it is if the barrier's {% katex() %}\epsilon{% end %}-tail event actually happens. Those are different guarantees, and [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) already showed that the difference has real consequences.

### Stating the Gap Precisely

Definition 3's bound is this: {% katex() %}\Pr[\text{exit}] \leq \epsilon{% end %}. It says nothing about {% katex() %}E[\text{cost} \mid \text{exit}]{% end %}, the expected severity of an excursion given that one occurs. It also says nothing about the worst excursion a heavy tail can actually produce. Under a light-tailed disturbance, where no single excursion can be arbitrarily bad, this omission costs little, because bounding the chance of a bounded-cost event is most of what a decision-maker needs. That shortcut fails here. The severity problem in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) showed the correlated-retry regime's severity is heavy-tailed. A bounded number of observed occurrences systematically underestimates the true worst case, worse as the tail gets heavier. A probability-of-exit bound, sitting on top of a heavy-tailed severity distribution, certifies the wrong thing: how rarely the cliff is approached, never how far the fall actually goes once it is.

{{ layer(n=3, type="Estimate", id="make-the-gap-concrete-with") }}A small numerical illustration makes the gap concrete. Three admission-control designs are each certified, by construction, to leave their declared safe region with the same probability, 5 percent, the {% katex() %}\epsilon{% end %} a reviewer might reasonably approve. They differ only in how heavy-tailed the *severity* of an excursion is, once one occurs, modeled as a Pareto distribution with a fixed median so that a "typical" excursion looks the same size in all three:

<div class="illustrative">

| Tail weight | Mean excursion severity, given an excursion (multiple of median) | Worst of 2,000,000 sampled excursions (multiple of median) |
|---|---|---|
| Moderate ({% katex() %}\alpha=3.0{% end %}, finite variance) | 1.2x | 202x |
| Heavy ({% katex() %}\alpha=1.5{% end %}, infinite variance) | 1.9x | 40,750x |
| Very heavy ({% katex() %}\alpha=1.1{% end %}, infinite variance) | 5.9x | 1,934,372x |

</div>

All three pass Definition 3's test identically: a 5 percent chance of leaving the safe region, over however many trials a reviewer chooses to check. A control barrier function that only certifies {% katex() %}\epsilon{% end %} would sign off on all three the same way, because {% katex() %}\epsilon{% end %} is the only thing it measures. The worst of the same number of sampled excursions differs by nearly four orders of magnitude between the first design and the third, a factor of about 9,600. The reviewer who signs off on "5 percent chance of an excursion" sees the same number whether a system's worst day is 202 times worse than typical or nearly two million times worse.

The figure below walks through that comparison in four steps on one sample of four hundred trials. A sample that small lands near 5 percent, slightly off it, and its largest excursion is far smaller than the table's, which had two million excursions to find one.

<div style="margin:1.5em 0;">
<canvas id="chart-probability-not-size" aria-label="Three rows, one each for a design with a moderate tail, a heavy tail, and a very heavy tail. On the left of every row, a grid of four hundred sampled trials marks the ones that left the safe region; the marked trials are the same in all three rows, so the count is identical. On the right of every row, a horizontal bar on one shared linear scale shows how big the largest of those excursions was. Four steps change the view. Step one shows, in place of the size bar, an identical frequency bar in every row against the five percent bound, because a probability bound only counts how often. Step two reveals the sizes, which differ widely between the three systems. Step three tightens the probability bound from five percent to one percent, which removes excursions without regard to their size. Step four adds a magnitude bound that cuts every excursion off at ten times a typical one." style="width:100%; height:330px; border:1px solid #e0e0e0; border-radius:4px; background:#fff; display:block;"></canvas>
<div id="chart-probability-not-size-steps" style="display:flex; flex-wrap:wrap; gap:0.5em; align-items:center; justify-content:center; margin-top:0.75em; font-size:0.85em;">
<button type="button" data-step="1">1. How often</button>
<button type="button" data-step="2">2. How big</button>
<button type="button" data-step="3">3. Allow 1% instead of 5%</button>
<button type="button" data-step="4">4. Cap the size at 10×</button>
<span aria-hidden="true" style="width:1px; height:1.8em; background:#b0bec5; margin:0 0.5em;"></span>
<button type="button" id="chart-probability-not-size-new" title="Draw another 400 trials">&#8635; New sample</button>
</div>
<p id="chart-probability-not-size-say" aria-live="polite" style="min-height:4.8em; margin:0.75em auto 0; max-width:42em; font-size:0.92em; text-align:center;"></p>
<script>
(function(){
var cv=document.getElementById('chart-probability-not-size');
if(!cv)return;
var ctx=cv.getContext('2d');
var say=document.getElementById('chart-probability-not-size-say');
var stepBox=document.getElementById('chart-probability-not-size-steps');
var stepBtns=stepBox.querySelectorAll('button[data-step]');
var btnNew=document.getElementById('chart-probability-not-size-new');
var N=400,GC=40,GR=10,BOUND=10,EPS_BASE=0.05,EPS_TIGHT=0.01;
var KEYS=['A','B','C'];
var ALPHA={A:3.0,B:1.5,C:1.1};
var NAME={A:'Moderate tail',B:'Heavy tail',C:'Very heavy tail'};
var W=0,H=0,narrow=false,labW0=130;
var seed=38,step=1,pairs=[],started=false,animating=false;
var cur={A:0,B:0,C:0,reveal:0};
var reduceMotion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)').matches:false;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function sev(k,u){return Math.pow(2*u,-1/ALPHA[k]);}
function sample(){var r=mulberry32(seed);pairs=[];for(var i=0;i<N;i++){pairs.push([r(),r()]);}}
function eps(){return step===3?EPS_TIGHT:EPS_BASE;}
function worst(k,e){var m=0;for(var i=0;i<N;i++){if(pairs[i][0]<e){m=Math.max(m,sev(k,pairs[i][1]));}}return m;}
function count(e){var n=0;for(var i=0;i<N;i++){if(pairs[i][0]<e)n++;}return n;}
function scaleMax(){return Math.max(12,worst('A',EPS_BASE),worst('B',EPS_BASE),worst('C',EPS_BASE));}
function target(k){if(step===1)return 0;var w=worst(k,eps());return step===4?Math.min(w,BOUND):w;}
function fmt(v){return Math.round(v).toLocaleString('en-US')+'×';}
function fit(text,maxW,size,style){var s=size;ctx.font=style.replace('%',s);while(s>7&&ctx.measureText(text).width>maxW){s--;ctx.font=style.replace('%',s);}return s;}
function txt(t,x,y){ctx.fillText(t,Math.round(x),Math.round(y));}
function layout(){
var g={rows:[]};
if(narrow){
var gw=W-24,cell=gw/GC,gh=cell*GR,rowH=22+gh+8+54+14;
for(var i=0;i<3;i++){var y=Math.round(8+i*rowH);g.rows.push({lx:12,ly:y,gx:12,gy:y+22,sx:12,sy:y+22+gh+8,sw:W-24});}
g.cell=cell;g.head=0;g.h=8+3*rowH;
}else{
var labW=labW0,gw2=Math.min(W*0.38,300),cell2=gw2/GC,gh2=cell2*GR,rowH2=Math.max(92,gh2+30),head=30;
for(var j=0;j<3;j++){var y2=head+j*rowH2;g.rows.push({lx:14,ly:Math.round(y2+rowH2/2-16),gx:labW,gy:Math.round(y2+(rowH2-gh2)/2),sx:Math.round(labW+gw2+30),sy:Math.round(y2+(rowH2-54)/2),sw:Math.round(W-(labW+gw2+30)-18)});}
g.cell=cell2;g.head=head;g.h=head+3*rowH2+6;g.gx=labW;g.sx=Math.round(labW+gw2+30);
}
return g;
}
function setup(){
W=cv.clientWidth;
narrow=W<560;
H=Math.ceil(layout().h);
cv.style.height=H+'px';
if(cv.clientHeight&&cv.clientHeight!==H){cv.style.height=(2*H-cv.clientHeight)+'px';}
var dpr=window.devicePixelRatio||1;
cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);
}
function drawGrid(r,cell){
var e=eps();
for(var i=0;i<N;i++){
var x=r.gx+(i%GC)*cell,y=r.gy+Math.floor(i/GC)*cell,u=pairs[i][0];
if(u<e){ctx.fillStyle='#263238';ctx.fillRect(x+0.8,y+0.8,cell-1.6,cell-1.6);}
else if(u<EPS_BASE){ctx.strokeStyle='#90a4ae';ctx.lineWidth=1;ctx.strokeRect(x+1.3,y+1.3,cell-2.6,cell-2.6);}
else{ctx.fillStyle='#d9dee1';ctx.beginPath();ctx.arc(x+cell/2,y+cell/2,Math.max(0.9,cell*0.17),0,6.2832);ctx.fill();}
}
}
function headline(big,rest,x,y,w){
ctx.textAlign='left';ctx.textBaseline='alphabetic';
ctx.fillStyle='#263238';ctx.font='bold 16px sans-serif';
txt(big,x,y+15);
var bw=ctx.measureText(big).width+7;
ctx.fillStyle='#607d8b';
fit(rest,w-bw,12,'%px sans-serif');
txt(rest,x+bw,y+15);
}
function drawSize(k,r,xmax){
var x0=r.sx,w=r.sw,ty=r.sy+24,th=16;
function X(v){return x0+Math.min(v/xmax,1)*w;}
if(cur.reveal<0.999){
ctx.save();ctx.globalAlpha=1-cur.reveal;
var n0=count(EPS_BASE),pct=n0/N*100;
function P(v){return x0+Math.min(v/10,1)*w;}
headline(pct.toFixed(1)+'%','of trials had an excursion',x0,r.sy,w);
ctx.fillStyle='#eceff1';ctx.fillRect(x0,ty,w,th);
ctx.fillStyle='#263238';ctx.fillRect(x0,ty,P(pct)-x0,th);
ctx.strokeStyle='#2e7d32';ctx.lineWidth=2;
ctx.beginPath();ctx.moveTo(P(5),ty-3);ctx.lineTo(P(5),ty+th+3);ctx.stroke();
ctx.fillStyle='#2e7d32';ctx.font='11px sans-serif';ctx.textAlign='center';ctx.textBaseline='top';
txt('allowed: 5%',P(5),ty+th+5);
ctx.restore();
}
if(cur.reveal<=0.001)return;
ctx.save();ctx.globalAlpha=cur.reveal;
var wBase=worst(k,EPS_BASE),len=cur[k],wNow=target(k),rest='the size of a typical excursion';
if(step===3)rest='largest remaining (was '+fmt(wBase)+')';
if(step===4)rest=wBase>BOUND?'capped (was '+fmt(wBase)+')':'already under the cap';
headline(fmt(wNow),rest,x0,r.sy,w);
if(step>=3&&wBase>len+0.05){ctx.fillStyle='#e3e8eb';ctx.fillRect(x0,ty,X(wBase)-x0,th);}
ctx.fillStyle='#263238';
ctx.fillRect(x0,ty,Math.max(2,X(len)-x0),th);
if(step===4){
ctx.strokeStyle='#c62828';ctx.lineWidth=2;
ctx.beginPath();ctx.moveTo(X(BOUND),ty-3);ctx.lineTo(X(BOUND),ty+th+3);ctx.stroke();
ctx.fillStyle='#c62828';ctx.font='11px sans-serif';ctx.textAlign='left';ctx.textBaseline='top';
txt('cap: 10×',X(BOUND)-2,ty+th+5);
}
ctx.restore();
}
function draw(){
if(!started)return;
ctx.clearRect(0,0,W,H);
var g=layout(),xmax=scaleMax(),n=count(eps());
if(!narrow){
ctx.fillStyle='#546e7a';ctx.textBaseline='top';ctx.textAlign='left';
fit('400 TRIALS  (dark square = excursion)',g.sx-g.gx-20,11,'bold %px sans-serif');
txt('400 TRIALS  (dark square = excursion)',g.gx,10);
var hr=step===1?'HOW OFTEN  (all the bound checks)':'HOW BIG  (never checked by the bound)';
fit(hr,W-g.sx-18,11,'bold %px sans-serif');
txt(hr,g.sx,10);
}
for(var i=0;i<3;i++){
var k=KEYS[i],r=g.rows[i];
ctx.textAlign='left';ctx.textBaseline='top';
ctx.fillStyle='#263238';
fit(NAME.C,narrow?W*0.5:labW0-18,14,'bold %px sans-serif');
txt(NAME[k],r.lx,r.ly);
ctx.fillStyle='#546e7a';ctx.font='11px sans-serif';
if(narrow){ctx.textAlign='right';txt(n+' excursions in 400 trials',W-12,r.ly+2);}
else{txt(n+' excursions',r.lx,r.ly+19);txt('in 400 trials',r.lx,r.ly+33);}
drawGrid(r,g.cell);
drawSize(k,r,xmax);
}
}
function settle(){
var done=true,goal={A:target('A'),B:target('B'),C:target('C'),reveal:step===1?0:1};
for(var k in goal){
var d=goal[k]-cur[k];
if(reduceMotion||Math.abs(d)<Math.max(0.004,Math.abs(goal[k])*0.004)){cur[k]=goal[k];}
else{cur[k]+=d*0.16;done=false;}
}
draw();
if(done){animating=false;}else{requestAnimationFrame(settle);}
}
function narrate(){
var n=count(EPS_BASE),n1=count(EPS_TIGHT),t;
var a=fmt(worst('A',eps())),b=fmt(worst('B',eps())),c=fmt(worst('C',eps()));
if(step===1){t='Step 1. Each mark is one trial, and a dark square is an excursion: a trial that left the safe region. A probability bound only counts them. Here that is '+n+' of 400, the same trials in all three designs, so by this measure the three are identical.';}
else if(step===2){t='Step 2. Now the size of the largest excursion in each design, on one shared scale: '+a+' a typical excursion with a moderate tail, '+b+' with a heavy tail, '+c+' with a very heavy tail. Size is the only thing that differs, and step 1 never measured it.';
if(worst('C',EPS_BASE)<=BOUND){t+=' This sample makes the very heavy tail look harmless, which happens in about 45% of samples. Draw a new one.';}}
else if(step===3){t='Step 3. Allowing 1% instead of 5% keeps '+n1+' of the '+n+' excursions; the hollow squares no longer count. Which ones remain has nothing to do with their size, and the largest are still '+a+', '+b+' and '+c+'.';}
else{t='Step 4. A magnitude bound limits size directly: no excursion may exceed 10× a typical one, in any design. The pale part of each bar is what the cap removed.';}
say.textContent=t;
for(var i=0;i<stepBtns.length;i++){
var on=parseInt(stepBtns[i].getAttribute('data-step'),10)===step;
stepBtns[i].style.background=on?'#263238':'transparent';
stepBtns[i].style.color=on?'#fff':'inherit';
stepBtns[i].setAttribute('aria-pressed',on?'true':'false');
}
}
function refresh(){
narrate();
if(!started)return;
if(!animating){animating=true;requestAnimationFrame(settle);}
}
var all=stepBox.querySelectorAll('button');
for(var q=0;q<all.length;q++){
all[q].style.border='1px solid #90a4ae';all[q].style.borderRadius='4px';all[q].style.padding='0.35em 0.8em';
all[q].style.cursor='pointer';all[q].style.font='inherit';all[q].style.background='transparent';all[q].style.color='inherit';
}
btnNew.style.border='1px dashed #1e88e5';btnNew.style.color='#1e88e5';btnNew.style.borderRadius='999px';
for(var b=0;b<stepBtns.length;b++){
stepBtns[b].addEventListener('click',function(ev){step=parseInt(ev.currentTarget.getAttribute('data-step'),10);refresh();});
}
btnNew.addEventListener('click',function(){seed+=1;sample();if(step>1){cur.A=0;cur.B=0;cur.C=0;}refresh();});
sample();
narrate();
function start(){
if(cv.clientWidth<10){requestAnimationFrame(start);return;}
started=true;setup();refresh();
}
if('IntersectionObserver' in window){
new IntersectionObserver(function(es,ob){if(es[0].isIntersecting){ob.disconnect();start();}},{threshold:0.1}).observe(cv);
}else{start();}
window.addEventListener('resize',function(){if(started){setup();draw();}});
})();
</script>
<figcaption>Three systems pass the same probability review because they lose the same trials. Step through the four views: the review counts how often, the sizes it never measured differ by orders of magnitude, a tighter probability bound thins the excursions without shortening them, and only a magnitude bound limits how far one goes. Each sample is four hundred trials, so the heaviest tail often hides in a single draw.</figcaption>
</div>

### Shrinking {% katex() %}\epsilon{% end %} Does Not Rescue This

The obvious objection is that a small enough {% katex() %}\epsilon{% end %} should still make the *expected* cost of relying on probability alone acceptable, the way this series has treated expected cost everywhere else. {% katex() %}\epsilon \cdot L{% end %}, an exit probability times a severity, echoes the {% katex() %}N \cdot p \cdot L{% end %} crossover of [The Simulation Singularity](@/blog/2026-09-13/index.md) exactly. Whether that objection holds depends entirely on whether {% katex() %}L{% end %}, the expected severity given an excursion, is itself a finite number. A Pareto severity distribution's mean is not always finite.

For a Pareto distribution with tail-weight parameter {% term(url="", def="alpha: the Pareto tail-weight parameter, how heavy the severity distribution's tail is.") %}{% katex() %}\alpha{% end %}{% end %} and scale {% katex() %}x_m{% end %}, the mean is {% katex() %}\frac{\alpha}{\alpha - 1}x_m{% end %} for {% katex() %}\alpha > 1{% end %}. It diverges for {% katex() %}\alpha \leq 1{% end %}. All three tail weights in the table above, 3.0, 1.5, and even 1.1, have {% katex() %}\alpha > 1{% end %}, so their means stay finite. {% katex() %}\frac{\alpha}{\alpha-1}{% end %} gives 1.5, 3.0, and 11 times the scale {% katex() %}x_m{% end %}. Against the fixed median {% katex() %}x_m 2^{1/\alpha}{% end %} the table is built on, that works out to the 1.2x, 1.9x, and 5.9x mean severities the table already reports. A heavier tail than any modeled above, {% katex() %}\alpha \leq 1{% end %}, needs no hypothetical reach. Real network and service-time distributions can sit in or near this regime, and [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) already cited the literature describing why{{ cite(ref="11", title="Resnick, S.I. (1997). Heavy tail modeling and teletraffic data, Annals of Statistics, 25(5), 1805-1869") }}.

At that point, {% katex() %}\epsilon \cdot L{% end %} is {% katex() %}\epsilon{% end %} times infinity, for every {% katex() %}\epsilon > 0{% end %} a reviewer could possibly approve. No probability bound, however small, rescues an expected-cost argument once the tail is heavy enough that the cost itself has no finite expectation. This is the sharpest form of the gap this section opened with: {% katex() %}\epsilon{% end %} alone is answering a question that, past a certain tail weight, has no finite answer to give, whatever the current value of {% katex() %}\epsilon{% end %}.

No re-optimizing of {% katex() %}\epsilon{% end %} reaches the magnitude constraint this gap just exposed. That is the sequencing move the {% term(url="@/blog/2025-12-27/index.md#the-constraint-sequence-framework", def="A candidate constraint cannot be resolved by re-optimizing at the level of abstraction that revealed it. The dependency graph determines which constraint must be secured before the next one becomes binding.") %}Constraint Sequence Framework{% end %} names: a constraint exposed at one level of abstraction cannot be resolved by re-optimizing at that level, so the next binding constraint, magnitude, needs a separate mechanism.

### A Second Bound on Top of the First

{{ layer(n=1, type="Bound", id="this-is-exactly-the-gap") }}This is the gap Kishida's worst-case Conditional Value-at-Risk control barrier function is built to close{{ cite(ref="12", title="Kishida, M. (2023-25). A Risk-Aware Control: Integrating Worst-Case CVaR with Control Barrier Function, arXiv:2308.14265, published as Risk-Aware Control: Integrating Worst-Case Conditional Value-At-Risk With Control Barrier Function, IET Control Theory & Applications, 19, e70024") }}. A worst-case-CVaR barrier constrains the *conditional expectation of severity in the worst tail fraction*, for a stated risk level, the exact quantity Definition 3 is silent on. Kishida shows the resulting control input comes from a quadratic program for half-space and polytopic safe sets, the same kind of per-step program Proposition 3 leans on. For ellipsoidal sets it comes from a semidefinite program.

<span id="cor-2"></span>

**Corollary 1** (Worst-Case CVaR Extension: Bounding Excursion Magnitude). Add to Proposition 3's filter a second constraint: the worst-case Conditional Value-at-Risk of {% katex() %}-h(x(t)){% end %} at level {% term(url="", def="eta: the CVaR tail fraction, chosen independently of epsilon. The two numbers answer different questions and do not have to agree.") %}{% katex() %}\eta{% end %}{% end %} stays below a stated bound {% term(url="", def="rho: the maximum tolerable expected severity within the worst tail fraction, the number that captures what a plain epsilon-bound alone cannot see.") %}{% katex() %}\rho{% end %}{% end %}. For half-space and polytopic safe sets the joint filter is still a single per-step quadratic program, and for an ellipsoidal safe set a single semidefinite program, so the filter bounds both the probability of an excursion, per Definition 3, and the expected severity of an excursion among the worst {% katex() %}\eta{% end %}-fraction of outcomes, in one jointly optimized program.

where:

- {% katex() %}\eta{% end %} is the tail fraction the CVaR constraint covers, chosen independently of {% katex() %}\epsilon{% end %}, because the two numbers answer different questions and do not have to agree
- {% katex() %}\rho{% end %} is the maximum tolerable expected severity within that worst tail fraction, the number that bounds what the table above shows a plain {% katex() %}\epsilon{% end %}-bound cannot see
- the two bounds are independent of each other: a system can satisfy Definition 3 at a small {% katex() %}\epsilon{% end %} and still fail Corollary 1 badly, as the moderate-versus-very-heavy-tail comparison above shows with {% katex() %}\epsilon{% end %} held fixed at 5 percent

{{ layer(n=3, type="Estimate", id="applied-to-the-running-case") }}Applied to the running case, {% katex() %}h(x){% end %} stays the queue's signed distance from the declared occupancy ceiling. {% katex() %}-h(x){% end %} in the worst tail is, concretely, how far past that line the queue is driven and for how long, before whatever downstream recovery eventually arrives. This post's reference model shows that duration can be seconds, hundreds of seconds, or never, depending on traffic relative to the executor pool's joint ceiling. Definition 3 alone treats all three the same. Corollary 1 leaves what Definition 3 certifies unchanged and adds a second, independent number a reviewer can demand, and Falsification Criterion F10 below states what would show this addition is unnecessary.

### The Two Bounds Trade Against Each Other

<span id="def-3a"></span>

<details>
<summary>Definition 3a (Safety Achievable Region): every split of a fixed control-authority budget between a probability margin and a magnitude margin maps to a point, and only the frontier of that set is worth choosing</summary>

**Definition 3a** (Safety Achievable Region). For a fixed control-authority budget {% katex() %}m_p + m_c = m_{\text{tot}}{% end %}, every split between a probability margin {% katex() %}m_p{% end %} and a magnitude margin {% katex() %}m_c{% end %} maps to a point: an achievable {% katex() %}\epsilon{% end %} and an achievable severity bound {% katex() %}\rho{% end %}. The achievable region is the set of such points, and its frontier is the non-dominated set, the achievable region and Pareto frontier of [The Impossibility Tax](@/blog/2026-03-14/index.md#def-1) applied to a safety budget.

</details>

Corollary 1 says both bounds can be jointly enforced and says nothing about what that costs. Definition 3a states what the enforcement is bought against: a fixed budget. It is the tool [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) reached for the one other time this series compared two ways of spending a fixed budget.

<span id="cor-3"></span>

{{ layer(n=1, type="Bound", id="joint-enforcement-cost-floor") }}**The joint enforcement cost floor.** A per-step quadratic program selects the action closest to a nominal, highest-utility choice, subject to whichever barrier constraints are active. Adding Corollary 1's CVaR constraint to Definition 3's probability constraint can only shrink the feasible set that program searches, and a minimum taken over a smaller set can only be higher or equal. So the cost of jointly enforcing both bounds, measured in forgone throughput relative to the nominal action, is never smaller than the cost of enforcing Definition 3's probability bound alone. It is strictly larger whenever the probability-only action violates the CVaR constraint. This holds for any constrained minimization, beyond Cosner, Culbertson and Ames's bound or Kishida's construction. It says a cost floor exists and leaves its shape and size open. The achievable-region table below illustrates the shape with an explicitly illustrative closed form, which makes no claim about either cited bound's literal functional form.

{% mermaid() %}
flowchart TD
    NOM["Nominal action u-nominal<br/>Cyclic Adaptive Regulation<br/>Proposition 2"]:::leaf
    DEF3["Definition 3<br/>Probability constraint<br/>P(exit safe region) less than or equal to epsilon"]:::leaf
    COR2["Corollary 1<br/>CVaR constraint<br/>bounds excursion magnitude by rho"]:::leaf
    QP["Per-step QP<br/>minimize distance to u-nominal<br/>subject to both constraints"]:::branch
    FEAS{"Feasible set<br/>non-empty?"}:::branch
    SAFE["Safe action u-star<br/>both bounds honored"]:::ok
    EMPTY["No action satisfies both bounds<br/>the cost floor does not<br/>cover this case"]:::alt

    NOM --> QP
    DEF3 --> QP
    COR2 --> QP
    QP --> FEAS
    FEAS -->|yes| SAFE
    FEAS -->|no, F17| EMPTY

    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px
    classDef leaf fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef branch fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef alt fill:#f8f6f4,stroke:#6b7280,stroke-width:1px,stroke-dasharray:4 4
{% end %}

<figcaption>Figure 2: the per-step safety filter as a single optimization. The nominal action from Cyclic Adaptive Regulation is the QP's starting point, which it adjusts and never vetoes wholesale. The filter finds the closest action that still satisfies both Definition 3's probability bound and Corollary 1's magnitude bound at once.</figcaption>

> **Read the diagram.** Figure 1 showed Proposition 3's filter alone, a single barrier constraint, looping forever with no exit state. This figure shows what changes inside the QP box once Corollary 1 adds a second, independent constraint. Two constraints, one from Definition 3 and one from Corollary 1, feed into a single per-step optimization, which is what "jointly enforced" means as a computation. The dashed branch is the case the cost floor leaves out: a highly constrained state can leave no action satisfying both bounds at once, the gap "A Cost Floor Assumes a Solution Exists at All," directly below, and Falsification Criterion F17 name. This post has not built the explicit backup policy that would close it.

{{ layer(n=3, type="Estimate", id="state-the-shape-of-the") }}The shape of the tradeoff shows up in a small, explicitly illustrative model: one instance of Definition 3a's achievable region, with no claim about either cited bound's literal functional form. Let a fixed total control-authority budget {% katex() %}m_{\text{tot}}{% end %} split between a probability-margin {% katex() %}m_p{% end %} and a CVaR-margin {% katex() %}m_c{% end %}, {% katex() %}m_p + m_c = m_{\text{tot}}{% end %}. Model the achievable {% katex() %}\epsilon{% end %} with the Gaussian-type tail this family of concentration inequalities reduces to for small deviations, {% katex() %}\epsilon(m_p) = e^{-m_p^2/2v}{% end %} for a disturbance-variance proxy {% katex() %}v{% end %}, here {% katex() %}v = 1{% end %}. Model the achievable severity bound with a generic diminishing-returns form, {% katex() %}S(m_c) = S_0 / (1 + m_c/k){% end %}, here {% katex() %}S_0 = 100{% end %} and {% katex() %}k = 1{% end %}. Sweeping the split at a fixed {% katex() %}m_{\text{tot}}=4{% end %} gives:

<div class="illustrative">

| {% katex() %}m_p{% end %} (probability margin) | {% katex() %}m_c{% end %} (CVaR margin) | Achievable {% katex() %}\epsilon{% end %} | Achievable severity bound |
|---|---|---|---|
| 0.0 | 4.0 | 1.000 | 20.0 |
| 1.0 | 3.0 | 0.607 | 25.0 |
| 2.0 | 2.0 | 0.135 | 33.3 |
| 3.0 | 1.0 | 0.011 | 50.0 |
| 4.0 | 0.0 | 0.0003 | 100.0 |

</div>

<div style="margin:1.5em 0;">
<canvas id="chart-frontier" aria-label="A chart of what one fixed budget of four units of control authority can buy. A curve plots the allowed chance of an excursion, epsilon, on a horizontal logarithmic axis against the severity bound on the vertical axis; smaller is better on both. The curve runs from epsilon 0.0003 with severity bound 100, where the whole budget sits on the probability bound, down to epsilon 1 with severity bound 20, where the whole budget sits on the magnitude bound. The corner below and to the left of the curve, where both numbers are small, is shaded as unreachable with this budget. Five points mark the table's five splits." style="width:100%; height:360px; border:1px solid #e0e0e0; border-radius:4px; background:#fff; display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('chart-frontier');
if(!cv)return;
var ctx=cv.getContext('2d');
var M=4,N=200,BLUE='#1e6fb8',ORANGE='#e07b39',INK='#263238',GREY='#607d8b';
var W=0,H=0,narrow=false,L=46,R=18,T=44,B=50,started=false;
var E0=Math.log(0.0002),E1=Math.log(1.6),S0=10,S1=108;
function epsOf(mp){return Math.exp(-(mp*mp)/2);}
function sevOf(mp){return 100/(1+(M-mp));}
function px(e){return L+(Math.log(e)-E0)/(E1-E0)*(W-L-R);}
function py(s){return T+(1-(s-S0)/(S1-S0))*(H-T-B);}
function txt(t,x,y){ctx.fillText(t,Math.round(x),Math.round(y));}
function fit(t,maxW,size,style){var s=size;ctx.font=style.replace('%',s);while(s>8&&ctx.measureText(t).width>maxW){s--;ctx.font=style.replace('%',s);}return s;}
function fe(e){return e>=0.1?e.toFixed(3):e>=0.001?e.toFixed(3):e.toFixed(4);}
function setup(){
W=cv.clientWidth;narrow=W<560;H=narrow?330:360;
cv.style.height=H+'px';
if(cv.clientHeight&&cv.clientHeight!==H){cv.style.height=(2*H-cv.clientHeight)+'px';}
var dpr=window.devicePixelRatio||1;
cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);
}
function draw(){
if(!started)return;
var i;
ctx.clearRect(0,0,W,H);
ctx.fillStyle=INK;ctx.textAlign='left';ctx.textBaseline='alphabetic';
fit('SEVERITY BOUND  (smaller is better)',W-L-R,11,'bold %px sans-serif');
txt('SEVERITY BOUND  (smaller is better)',L,T-10);
var x0=L,x1=W-R,y0=T,y1=H-B;
ctx.save();ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();
ctx.beginPath();ctx.moveTo(x0,y1);ctx.lineTo(x0,y0);ctx.lineTo(px(epsOf(M)),y0);
for(i=N;i>=0;i--){var m=i/N*M;ctx.lineTo(px(epsOf(m)),py(sevOf(m)));}
ctx.lineTo(x1,py(sevOf(0)));ctx.lineTo(x1,y1);ctx.closePath();
ctx.fillStyle='rgba(198,40,40,0.09)';ctx.fill();
ctx.restore();
var xt=[0.001,0.01,0.1,1],yt=[20,40,60,80,100];
ctx.font='11px sans-serif';ctx.lineWidth=1;
for(i=0;i<yt.length;i++){
ctx.strokeStyle='#eceff1';ctx.beginPath();ctx.moveTo(x0,Math.round(py(yt[i]))+0.5);ctx.lineTo(x1,Math.round(py(yt[i]))+0.5);ctx.stroke();
ctx.fillStyle=GREY;ctx.textAlign='right';ctx.textBaseline='middle';txt(String(yt[i]),x0-8,py(yt[i]));
}
for(i=0;i<xt.length;i++){
ctx.strokeStyle='#eceff1';ctx.beginPath();ctx.moveTo(Math.round(px(xt[i]))+0.5,y0);ctx.lineTo(Math.round(px(xt[i]))+0.5,y1);ctx.stroke();
ctx.fillStyle=GREY;ctx.textAlign='center';ctx.textBaseline='top';txt(xt[i]===1?'1.0':String(xt[i]),px(xt[i]),y1+7);
}
ctx.fillStyle=INK;ctx.textAlign='center';ctx.textBaseline='top';
var xl=narrow?'CHANCE OF AN EXCURSION, ε  (smaller is better)':'ALLOWED CHANCE OF AN EXCURSION, ε  (smaller is better, log scale)';
fit(xl,W-L-R,11,'bold %px sans-serif');txt(xl,(x0+x1)/2,y1+25);
ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.beginPath();
for(i=0;i<=N;i++){var m2=i/N*M;if(i===0)ctx.moveTo(px(epsOf(m2)),py(sevOf(m2)));else ctx.lineTo(px(epsOf(m2)),py(sevOf(m2)));}
ctx.stroke();
ctx.fillStyle='#b23b3b';ctx.textAlign='left';ctx.textBaseline='alphabetic';
fit('UNREACHABLE WITH THIS BUDGET',(x1-x0)*0.5,12,'bold %px sans-serif');
txt('UNREACHABLE WITH THIS BUDGET',x0+12,y1-26);
ctx.font='11px sans-serif';txt('both numbers small at once',x0+12,y1-11);
ctx.fillStyle=GREY;ctx.textAlign='right';ctx.font='11px sans-serif';
txt('reachable, but worse on both',x1-10,(y0+y1)/2-30);
var MARK=[[0,'whole budget on the magnitude bound',1],[1,'',0],[2,'even split',1],[3,'',0],[4,'whole budget on the probability bound',1]];
for(i=0;i<5;i++){
var mp=MARK[i][0],X=px(epsOf(mp)),Y=py(sevOf(mp));
ctx.fillStyle='#fff';ctx.strokeStyle=INK;ctx.lineWidth=MARK[i][2]?3:2;ctx.beginPath();ctx.arc(X,Y,MARK[i][2]?6:4,0,6.2832);ctx.fill();ctx.stroke();
if(!MARK[i][2]||(narrow&&i===2))continue;
var l1='ε = '+fe(epsOf(mp))+',  bound = '+sevOf(mp).toFixed(1),l2=MARK[i][1],left=i===0;
ctx.textBaseline='alphabetic';ctx.textAlign=left?'right':'left';
var tx=left?(narrow?x1-4:X-12):X+12,ty=i===4?Y+22:(narrow?Y-34:Y-22);
ctx.fillStyle=INK;fit(l1,left?X-x0-18:x1-X-18,13,'bold %px sans-serif');txt(l1,tx,ty);
ctx.fillStyle=GREY;fit(l2,left?X-x0-18:x1-X-18,11,'%px sans-serif');txt(l2,tx,ty+15);
}
}
function start(){if(cv.clientWidth<10){requestAnimationFrame(start);return;}started=true;setup();draw();}
if('IntersectionObserver' in window){
new IntersectionObserver(function(es,ob){if(es[0].isIntersecting){ob.disconnect();start();}},{threshold:0.1}).observe(cv);
}else{start();}
window.addEventListener('resize',function(){if(started){setup();draw();}});
})();
</script>
<figcaption>One instance of Definition 3a's achievable region, for a fixed budget of four units. The five marked points are the table's five splits, and the curve is every split in between: each position trades a smaller chance of an excursion for a larger severity bound. The shaded corner, where both are small at once, costs more control authority than this budget has.</figcaption>
</div>

Read the table for its shape, since its specific numbers are illustrative. Moving margin toward tightening {% katex() %}\epsilon{% end %} strictly worsens the achievable severity bound, and moving margin the other way strictly worsens {% katex() %}\epsilon{% end %}, at every split in between as well as at the two ends. No split of a fixed budget improves both numbers at once. This is the achievable-region logic [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) used for a cost-over-time tradeoff, applied to a tradeoff between two safety dimensions. The frontier this table traces is the lower envelope of what one fixed budget can jointly buy, and neither bound alone was ever the full cost.

The Reversal Condition already stated below is this frontier's degenerate case. Under a genuinely light-tailed disturbance, Definition 3's probability bound and Corollary 1's magnitude bound converge to saying nearly the same thing. That is the condition under which {% katex() %}\epsilon{% end %} and the severity bound stop trading against each other, because tightening one no longer costs the other anything that matters. The achievable region collapses toward a single point. Falsification Criterion F16 asks whether this frontier has real bite in the running case. The alternative is that it is a theoretical possibility a heavy-tailed system never operates close enough to its constraints to feel.

### A Cost Floor Assumes a Solution Exists at All

A sharper failure than "expensive" exists, and the cost floor covers only the milder one. The cost floor and the achievable-region table both treat the per-step QP as though it always has *some* feasible action to return. They ask only how costly that action gets as the feasible set shrinks. Push two constraints hard enough at once, at a state where the disturbance is already severe, and the feasible set can vanish outright. A quadratic program with an empty feasible set returns no action at all, costly or otherwise.

{{ layer(n=1, type="Bound", id="this-is-not-a-hypothetical") }}The defect is general beyond Corollary 1's construction, a known property of per-step barrier QPs without a separate feasibility guarantee, and the control-barrier-function literature has a fix for it. Chen, Jankovic, Santillo, and Ames showed that an ordinary CBF-QP safety filter can lose feasibility as the state evolves{{ cite(ref="13", title="Chen, Y., Jankovic, M., Santillo, M. & Ames, A.D. (2021). Backup Control Barrier Functions: Formulation and Comparative Study, arXiv:2104.11332") }}. Nothing in the filter's per-step construction certifies in advance that a next feasible action will still exist. Their fix anchors the filter to an explicit backup policy, a known, pre-verified fallback trajectory. That anchor guarantees the QP's feasible set stays non-empty by construction.

Proposition 3 and Corollary 1, as this post states them, have no such backup set. The QP they describe assumes, without proving, that a nearby feasible action exists at every state the barrier is asked to filter. In a highly constrained region, both constraints pulled tight by a disturbance already running hot, that assumption is the one this post's achievable-region table shows getting more expensive to satisfy. The same table gives no reason to believe the feasible set stays non-empty, and it may stay merely small right up until it empties out.

This post has not built the backup-policy machinery that would close this gap, and the cost-floor argument was never built to be a feasibility guarantee. Falsification Criterion F17 below states the open, testable form of the claim.

### Compute Your Own Boundary, a Checklist

Everything above is one worked instance, using this post's executor pool. Here is the same procedure, stripped to five steps, for a reader building a barrier against their own system.

1. **Name {% katex() %}h(x){% end %} and {% katex() %}\mathcal{C}{% end %}.** The signed-distance function should read directly off a quantity you already track: queue occupancy, error rate, whatever margin your system is actually trying not to run out of. Name the safe region it defines. If you cannot state {% katex() %}h(x){% end %} concretely, Definition 3 has nothing to filter yet.
2. **Estimate {% katex() %}\epsilon{% end %}, the probability tolerance a reviewer would actually sign off on.** It is the number a reviewer would read once and trust, which is larger than the smallest number you can compute. It is the boundary approved once that "Why a Rulebook Cannot Do This Job" describes.
3. **Check whether excursion severity, conditional on leaving {% katex() %}\mathcal{C}{% end %}, is heavy-tailed.** If it is provably light-tailed, with a bounded worst case, stop here. The Reversal Condition below applies, and {% katex() %}\epsilon{% end %} alone is close to the full guarantee. Correlated-retry regimes rarely meet that condition.
4. **If it is heavy-tailed, estimate {% katex() %}\eta{% end %} and {% katex() %}\rho{% end %}**, Corollary 1's CVaR tail fraction and its maximum tolerable severity within that fraction. Both are chosen independently of {% katex() %}\epsilon{% end %}, because they answer different questions.
5. **Check the joint QP's feasible set as well as its cost.** Verify, empirically against your own reference model or by construction, that enforcing {% katex() %}\epsilon{% end %} and {% katex() %}\rho{% end %} together never empties the feasible set across your operating envelope. "A Cost Floor Assumes a Solution Exists at All" above explains why. If you cannot verify this, build the backup-policy machinery this post has not, or treat the resulting filter as unverified at your system's worst-case states.

This checklist does not remove the judgment call in step 2, what a reviewer will actually accept, or the engineering work in step 5, an actual backup policy. It fixes their shape, so what remains is a specific boundary to defend, firmer than a feeling that the system is probably safe enough.

## When the Probe Causes the Cliff It Is Measuring For

The ProbeBW cycle from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) is the concrete mechanism Cyclic Adaptive Regulation borrows to keep reading its regulation as measurement. It has eight round trips: six cruising at its current bandwidth estimate, one probing 25 percent above it, one draining 25 percent below it. That cycle's drain phase carries an assumption, and this series' running case contains the dynamic that can break it.

### The Assumption the Drain Phase Actually Makes

The drain phase's job is to pay down whatever queue the probe phase's 1.25x pacing just built up, by pacing at 0.75x for one round trip afterward. That works if downstream capacity stays roughly where the current bandwidth estimate assumes it is across both phases. It is a *stationarity* assumption, made silently, about one full cycle's worth of time, and the whole opening argument of [The Simulation Singularity](@/blog/2026-09-13/index.md) is that stationarity is the assumption a correlated-retry regime breaks.

{{ layer(n=3, type="Estimate", id="make-this-precise-with-a") }}A small worked model makes this precise. It reuses the ProbeBW gains as [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) stated them, and this post's health-scaled clearing-capacity mechanism from [The Simulation Singularity](@/blog/2026-09-13/index.md). Suppose downstream capacity, normally matching the current bandwidth estimate exactly, collapses to some fraction of nominal as the probe phase begins. The bandwidth estimate itself, matching BBR's deliberately slow, windowed-maximum filter on delivered rate, does not revise downward until the next cycle starts:

<div class="illustrative">

| Downstream capacity during the collapse (fraction of nominal) | Queue built during the probe round trip | Queue built (or drained) during the drain round trip | Net queue built over the probe and drain rounds |
|---|---|---|---|
| 1.00 (no collapse) | +0.25 | -0.25 | 0.00 |
| 0.90 | +0.35 | -0.15 | 0.20 |
| 0.80 | +0.45 | -0.05 | 0.40 |
| **0.75** | +0.50 | **0.00** | 0.50 |
| 0.70 | +0.55 | +0.05 | 0.60 |
| 0.50 | +0.75 | +0.25 | 1.00 |
| 0.30 | +0.95 | +0.45 | 1.40 |

</div>

Read the bold row first. The drain phase stops draining exactly when downstream capacity falls to 75 percent of the nominal estimate the probe and drain gains are both computed against. At that point 0.75 times the estimate is no longer less than the collapsed capacity itself. Below that line, the drain phase actively adds to the queue, on top of what the probe phase already added, right when the system can least afford it.

The last column sums the probe and drain rounds alone, because those two are the rounds whose cancellation the cycle's design promises, and the inversion of that promise is what this section names. A collapse that persists through the cycle's remaining six cruise round trips builds more queue on top. Cruising at gain 1.0 against capacity {% katex() %}c{% end %} adds {% katex() %}(1.0 - c){% end %} per round trip: another 1.5 queue-units at the 0.75 line and another 3.0 at 0.50. The cruise rounds fail for the ordinary reason, a stale estimate. The table isolates the two rounds whose designed cancellation inverts, so its totals are a floor on the full cycle's damage.

### The Backlog Does Not Drain Itself Afterward

The one bad cycle is the smaller problem, and what happens after it is the larger one. Model a second cycle, one full ProbeBW cycle later, in which downstream capacity has stabilized at its new, lower level and the bandwidth estimate has, in the best case for the system, fully caught up to it by then:

<div class="illustrative">

| | Probe send (gain x estimate) | Drain send (gain x estimate) | Net this cycle | Running backlog |
|---|---|---|---|---|
| Cycle 1, healthy, estimate = 1.0 | 1.25 | 0.75 | 0.00 | 0.00 |
| Cycle 2, capacity collapses to 0.5 mid-cycle, estimate still 1.0 | 1.25 | 0.75 | **+1.00** | 1.00 |
| Cycle 3, capacity stays 0.5, estimate has now adapted to 0.5 | 0.625 | 0.375 | 0.00 | **1.00** |

</div>

The same probe-and-drain scoping applies to this table's "net" column as to the last one's. A collapse persisting through cycle 2's cruise rounds adds {% katex() %}0.5 \times 6 = 3.0{% end %} more, leaving a scar of 4.0 against 1.0 before cycle 3 takes over. The direction of the argument only strengthens under the fuller accounting.

Cycle 3 is correct on its own terms: once the estimate has adapted, cruising and cycling at the new, lower capacity is stable and self-consistent. It is also net zero over the cycle, with nothing drained. Ordinary operation at a correctly adapted estimate holds a queue steady and leaves a backlog that arrived before the estimate adapted where it is. The bad cycle's overshoot becomes a permanent scar in the queue, with nothing afterward misconfigured. Nothing in the ordinary cycle's design is built to notice and repay a debt incurred before it started paying attention.

### What This Means for the Barrier

{{ layer(n=2, type="Fit", id="this-is-part-s-own") }}This is the metastable-collapse signature from [The Simulation Singularity](@/blog/2026-09-13/index.md), reappearing inside the very mechanism [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) built to avoid repeating the mistake in [The Simulation Singularity](@/blog/2026-09-13/index.md). A probe's up-phase, landing on a downstream collapse already underway, can be the specific push that tips a system already near its edge into the regime this series opened by diagnosing. BBR's documented windowed-maximum bandwidth filter makes this worse, because it is deliberately slow to revise downward so that a transient dip does not cause needless underestimation. That lengthens the mismatch window this section models.

A discrete-time stochastic control barrier function, as Definition 3 states it, bounds the probability of the *queue itself* leaving its declared safe region. That statement alone never asks whether the probe *currently in flight* is what pushes it there. Closing this gap needs two things from the barrier. It has to observe a real-time rate-of-change signal as well as current occupancy. It also has to be willing to abort a probe phase mid-cycle, the moment downstream clearing capacity visibly decouples from the estimate the current cycle's gains were computed against.

**This post has not built that mechanism**, though the next section sketches its formal shape. Falsification Criterion F11 states the testable form of the claim that it is needed. Until it is built, or until F11 is shown false, treat the ProbeBW-style cycle as carrying a residual risk. The probe that measures the cliff can, in the quantified circumstance above, be the thing that causes it.

### A Formal Sketch of the Missing Mechanism

{{ layer(n=3, type="Estimate", id="the-tool-this-gap-actually") }}The tool this gap needs extends one already inside this post's apparatus. Proposition 3's Bound layer reaches for the CBF-CLF-QP framework to unify a safety constraint and a performance objective in one per-step program. Xiao and Belta's High-Order Control Barrier Function construction extends that framework and supplies the missing rate signal. The Model Scope table cites it again for the separate problem of relative degree{{ cite(ref="14", title="Xiao, W. & Belta, C. (2022). High-Order Control Barrier Functions, IEEE Transactions on Automatic Control, 67(7), 3655-3662") }}.

The construction below is stated in enough detail to check.

<span id="def-4"></span>

**Definition 4** (First-Order Rate-of-Closure Barrier Extension). Let {% katex() %}\varphi_0(x){% end %} be Definition 3's barrier, the signed margin between current queue occupancy and the declared safe boundary. A first-order High-Order Control Barrier Function extension adds a second constraint on top of it,

{% katex(block=true) %}
\varphi_1(x) = \dot\varphi_0(x) + \alpha_0(\varphi_0(x)) \geq 0
{% end %}

for a class-{% katex() %}\mathcal{K}{% end %} function {% katex() %}\alpha_0{% end %}, enforced jointly with {% katex() %}\varphi_0(x) \geq 0{% end %} in the same per-step quadratic program Proposition 3's filter already runs.

where:

- {% katex() %}\dot\varphi_0(x){% end %} inherits Xiao and Belta's continuous-time notation{{ cite(ref="14", title="Xiao, W. & Belta, C. (2022). High-Order Control Barrier Functions, IEEE Transactions on Automatic Control, 67(7), 3655-3662") }}, written for a system evolving as a differential equation. This post's runtime is discrete and event-driven, so every occurrence of {% katex() %}\dot\varphi_0(x){% end %} below is read as the one-step drift the per-step QP can actually observe, {% katex() %}\dot\varphi_0(x) \approx \Delta\varphi_0(x_t) = \varphi_0(x_{t+1}) - \varphi_0(x_t){% end %}, since no discrete controller can compute a literal time derivative
- {% katex() %}\varphi_1{% end %} adds information {% katex() %}\varphi_0{% end %} lacks: it bounds how fast the margin is closing as well as whether it has closed yet, computed from the same bandwidth estimate the probe phase's gain already uses, so it needs no new instrumentation
- {% katex() %}\alpha_0{% end %} sets how fast the margin may close at each margin size: the constraint {% katex() %}\dot\varphi_0 \geq -\alpha_0(\varphi_0){% end %} allows fast closure while the margin is wide and forces closure toward zero as the margin shrinks, so it can bind, forcing the pacing gain down or aborting the probe outright, before {% katex() %}\varphi_0{% end %} itself would cross zero
- this is a candidate mechanism, with no proof yet that it closes the gap "What This Means for the Barrier" names, because {% katex() %}\dot\varphi_0{% end %} is computed from the same bandwidth estimate the actuator-inversion failure mode can corrupt, so the construction moves the blind spot one derivative and keeps it

Map Definition 4 onto the ProbeBW cycle directly. Read {% katex() %}\varphi_0{% end %} as the queue's margin below its declared safe threshold, and {% katex() %}\dot\varphi_0{% end %} as that margin's rate of consumption during the probe round trip specifically. The worked table above shows what {% katex() %}\varphi_1{% end %} catches that {% katex() %}\varphi_0{% end %} alone misses. At 0.75 nominal capacity, the queue-fraction {% katex() %}\varphi_0{% end %} may still show comfortable margin one round trip into the probe, while its rate of consumption is already well past whatever a stationary, non-collapsing cycle would produce.

What Definition 4 buys is narrower than a proof, and still real. It converts an unspecified mechanism into a named formal object with a stated residual gap, an advance over an open question with no candidate shape. Falsification Criterion F11 below tests a prior, narrower question: whether the failure regime this construction targets occurs in production traffic at all. Whether Definition 4, once built, closes the gap given that the regime is real is a further question this post does not reduce to a single falsifiable criterion. The construction's residual gap, a stale bandwidth estimate corrupting {% katex() %}\dot\varphi_0{% end %} the same way it corrupts {% katex() %}\varphi_0{% end %}, cannot be isolated by a test against production traffic alone.

The construction carries one more cost, because aborting loses information.

{{ layer(n=1, type="Bound", id="a-probebw-style-up-phase") }}A ProbeBW-style up-phase exists to generate one thing, and only that phase can generate it: a delivery-rate sample taken while sending at the elevated 1.25x gain. That sample tells the estimator whether more capacity than currently assumed is available, which is what the account of the cycle in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) says the up-phase is for.

{{ layer(n=2, type="Fit", id="aborting-mid-cycle-the-way") }}Aborting mid-cycle, the way {% katex() %}\alpha_0{% end %} above is built to force, preserves {% katex() %}\varphi_0{% end %}, the queue margin Definition 3 actually bounds, at the direct cost of that sample. An up-phase cut short before completing its round trip at the elevated gain never learns whether the collapse it reacted to has eased, only that it was underway at the moment of abort. The estimate {% katex() %}\dot\varphi_0{% end %} itself depends on, already named above as this construction's residual gap, enters the next cycle stale and is *guaranteed* to stay that stale. The same action that protects the queue this cycle is the action that withholds the one measurement able to correct it.

The next cycle's probe starts from the same unrevised estimate and faces the same choice. That repeats until some cycle is allowed to run long enough to refresh it or the estimate is corrected by a channel this post has not specified. BBR's probe-drain-cruise design pays the same cost by construction, so the flaw is general beyond Definition 4. Any mechanism that protects a queue by declining to sustain the elevated rate a capacity sample requires is, by that same action, declining to learn whether the thing it is protecting against has actually ended.

## Trusting the Estimate That Triggers the Boundary

One more piece of the apparatus in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) needs re-examining before this post's safety claims can rest on it, because it was verified under conditions this post's subject matter changes.

Definition 2's ensemble is the interacting-multiple-model mechanism that lets Cyclic Adaptive Regulation notice a regime shift quickly. It needs a small, constant, ongoing mixing probability to stay willing to reconsider a confident hypothesis. That much [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) verified. The mixing fixes a real failure mode, in which a naive ensemble that never revisits its confidence fails completely, worse than a plain moving average. Its worked demonstration never tested that mixing probability against heavy-tailed background noise, the kind of noise this post's severity table takes as given.

{{ layer(n=2, type="Fit", id="state-the-tension-directly-a") }}A mixing probability tuned high enough to unlock quickly from a stale hypothesis also treats an ordinary, if unusually large, heavy-tailed noise draw as evidence of a regime shift. It does so more often than a light-tailed noise model would predict. Tuned low enough to avoid that false alarm, it reintroduces the detection lag, and with it the linear frozen-policy cost [The Simulation Singularity](@/blog/2026-09-13/index.md#cor-1) already measured. The tension is an untested interaction between two apparatuses this series built and verified separately, the ensemble against simple noise and the severity table against a heavy tail. The ensemble mechanism itself is sound.

{{ layer(n=3, type="Estimate", id="test-the-interaction-directly") }}The interaction can be tested directly. Reuse the two-hypothesis IMM construction from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md): one hypothesis pinned to the true, unchanging regime, the other to a fixed alternate 3 standard deviations away. Mix them each step by a small, constant probability, as the mechanism in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) does. That post requires the probability to be small and constant without fixing a value, and this table uses 0.02 per step.

Hold the true regime fixed for the entire run, so any sustained shift in belief toward the alternate hypothesis is a false alarm. "Sustained" means the alternate hypothesis's posterior stays above 0.5 for at least 5 consecutive steps, over a 200-step run. Feed the identical ensemble Gaussian noise, then Student-t noise at two tail weights, all at the same scale parameter:

<div class="illustrative">

| Background noise | Sustained false-alarm rate over 30,000 trials |
|---|---|
| Gaussian (light-tailed) | 0.03% |
| Student-t, {% katex() %}\nu=3{% end %} (heavy-tailed) | 3.08% |
| Student-t, {% katex() %}\nu=1.5{% end %} (very heavy-tailed) | 12.44% |

</div>

With the same ensemble, the same mixing probability and no real regime shift, a heavy tail alone raises the false-alarm rate by two to three orders of magnitude over the light-tailed baseline, about 100 times at {% katex() %}\nu=3{% end %} and about 400 times at {% katex() %}\nu=1.5{% end %}. The verification of this mechanism in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) used noise closer to the first row. This series' running case, a correlated-retry regime whose severity this post has already modeled as heavy-tailed, lives closer to the second and third.

Two failure modes follow, for two audiences. For this post's safety filter, a false regime-shift signal can trigger an unnecessary and costly intervention, tightening the barrier's filtering action against a threat that was never real. This post also flags and leaves open a future stopping rule built on the right to probe, with no obligation attached. Such a rule's value depends on trusting the signal that would trigger exercising it. If that signal is itself prone to mistaking noise for drift under the heavy-tailed conditions this series' running case describes, the rule would be deciding when to act on a trigger this post cannot yet certify as trustworthy. Falsification Criterion F12 states this as a testable claim.

## Bootstrapping the Boundary Before Any Telemetry Exists

Every piece of trust counted above assumes the mechanism doing the measuring is already running: Definition 3's {% katex() %}\epsilon{% end %} calibrated against a disturbance model, Definition 2's mixing probability tuned against a noise process. Neither is true on day zero, and the series has not yet said what happens before it is.

The problem sits underneath everything built so far. Cyclic Adaptive Regulation's ensemble needs a running estimate of the environment's noise characteristics before its mixing probability can be sanity-checked against anything real. Definition 3's safe region {% katex() %}\mathcal{C}{% end %} and disturbance bound need a calibration source before {% katex() %}\epsilon{% end %} means anything at all. [The Simulation Singularity](@/blog/2026-09-13/index.md) spent an entire post arguing that historical validation is structurally blind to the regime that matters. A team deploying this apparatus for the first time has nothing else to calibrate against.

{{ layer(n=2, type="Fit", id="the-honest-answer-does-not-e") }}The answer does not escape this. The initial barrier and the initial ensemble prior are bootstrapped from history, or from a conservative engineering heuristic standing in for history. That is the kind of source this series has spent three posts distrusting for a different purpose. The starting point stays, and what changes is what happens after it. A system frozen at its historical validation, the subject of [The Simulation Singularity](@/blog/2026-09-13/index.md), never gets a second, better estimate, because nothing about running it generates new information about a regime it never saw. Cyclic Adaptive Regulation's cycle, once running, does that. Every round trip through Definition 2's persistent excitation is a chance to notice the initial calibration was wrong and correct it. That is the property [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) built the mechanism to have.

That correction takes time, and assuming the mechanism starts out calibrated would be its own kind of congruence, in a post that has spent this many pages naming other systems' false confidence. Between deployment and the cycle at which the ensemble has accumulated enough persistent excitation to trust its mixing probability against real noise, the barrier runs on the same kind of untested historical guess this series opened by diagnosing. Falsification Criterion F18 below states the condition under which that warm-up window is short enough not to matter, and the condition under which it is not.

## What One Controller Does When the Coordinator Goes Quiet

The next several sections belong in a post about probability and magnitude because the connection is load-bearing. Several sections ahead, "The Fleet Question This Post Does Not Answer" considers extending Corollary 1's magnitude bound to a fleet by feeding each node's barrier a dynamic penalty weight built from the shared Kelly price. That price is the coordination signal named below. That candidate fix depends on the signal being there. Before asking whether it stabilizes a fleet's joint safety, a narrower question comes first: what does a single node do the moment that signal is stale or unreachable? A CVaR constraint calibrated against a coordination signal that can silently disappear is exposed to the kind of gap this post has been naming throughout. This section and the two that follow answer the narrower question before the fleet-wide one is asked.

[Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) closed its game-theory section by naming what a shared Kelly-style pricing signal buys a fleet of simultaneously probing controllers. It buys convergence toward a declared-fair split, away from the roughly 33.6-to-1 starvation split, 97.1 percent versus 2.9 percent, an uncoordinated fleet reaches on its own. That pricing signal needs a control plane, telemetry aggregation and some form of consensus, and [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) already noted that all three take real network round trips.

The question that leaves open has an answer at the single-agent level, without resolving anything about the fleet as a whole. What does *this* controller do, on its own, the moment its input, the shared price, goes stale or becomes unreachable?

### The Choice Is Consistency or Availability

That question already has a name, proven in a completely different corner of distributed systems engineering. A shared price signal is a consistency mechanism: it exists so every controller acts on the same, agreed view of how much capacity is actually available. Losing access to it, whether the control plane is down, the telemetry aggregation is stale, or consensus cannot currently be reached, is a network partition. Gilbert and Lynch formalized what that means when they proved Brewer's conjecture. In an asynchronous network, a system cannot guarantee both strong consistency and full availability once a partition genuinely separates it from the source of truth it depends on{{ cite(ref="15", title="Gilbert, S. & Lynch, N. (2002). Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services, ACM SIGACT News, 33(2), 51-59") }}.

The controller has two options once the price goes quiet. It can freeze: hold the last price it received and stop adapting until the signal returns. It can fall back: revert to uncoordinated local dual control and keep probing on its own. Read against that theorem, they are the two sides of Gilbert and Lynch's impossibility result, instantiated for this one controller. Freezing chooses consistency: refuse to act on a price that might be stale, and accept the unavailability of continuing to adapt as the cost. Falling back chooses availability: keep adapting, keep serving the control objective, and accept that the view being acted on is no longer guaranteed consistent with what every other controller believes. No third option keeps both, and no design effort could add one: Gilbert and Lynch proved, for the general case, that none exists once the partition is real.

This post recommends freezing, and the reason is two costs this series has already measured. A frozen controller pays the frozen-policy cost, the per-round gap between its last action and the true optimum multiplied by the number of rounds the outage lasts. The cost grows linearly with the outage and stays bounded by its length. A controller that falls back rejoins the uncoordinated dynamic [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) simulated, where simultaneous probing settles on the 97.1-to-2.9 percent starvation split. Nothing local bounds which side of it this controller lands on. Naming the choice as consistency against availability leaves that recommendation where it was and changes the status of the choice itself. That one side must be picked is a proven theorem this series did not need to re-derive, and which side to pick stays an engineering judgment for this running case.

<details>
<summary>Deeper: knowing which branch you are in is a separate unsolved problem. FLP's impossibility result means no failure detector can perfectly tell a slow coordinator from a dead one, so the freeze/fallback choice trades one error rate against the other and never removes the error.</summary>

{{ layer(n=1, type="Bound", id="the-paragraph-above-already-co") }}The paragraph above already conflates three distinct causes into one: "the control plane is down, the telemetry aggregation is stale, or consensus cannot currently be reached," treated as equivalent to a partition. That conflation is forced. It has a name older and more fundamental than Gilbert and Lynch's theorem. Fischer, Lynch, and Paterson proved it{{ cite(ref="15", title="Fischer, M.J., Lynch, N.A. & Paterson, M.S. (1985). Impossibility of Distributed Consensus with One Faulty Process, Journal of the ACM, 32(2), 374-382") }}. In an asynchronous system, no deterministic protocol can guarantee that consensus terminates if even one process may crash. The reason is silence. A slow, live process and a genuinely crashed one look identical from every other process's local point of view, for as long as that other process is willing to wait.

The controller in this running case sits in that position with respect to the shared price signal. It cannot, from local observation alone, tell "the coordinator is dead" from "the coordinator, or the network between us, is merely slower right now than I expected." No amount of additional waiting converts that uncertainty into certainty. It only converts it into a longer wait.

{{ layer(n=1, type="Bound", id="what-a-real-system-does") }}FLP rules out doing this perfectly. What a real system does instead is implement an unreliable failure detector, Chandra and Toueg's term for it{{ cite(ref="15", title="Chandra, T.D. & Toueg, S. (1996). Unreliable Failure Detectors for Reliable Distributed Systems, Journal of the ACM, 43(2), 225-267") }}. It is a local oracle, typically a timeout, that outputs one suspicion: "I believe the coordinator has failed." That suspicion can be wrong in either direction. It can falsely suspect a coordinator that is merely slow, or it can miss the detection and keep trusting a coordinator that is actually gone. Read "freeze" and "fall back" this way and the choice named above sharpens further. It is a decision about which class of failure detector to build, made before any partition is confirmed.

Every real timeout-based implementation of one sits on the same shape of tradeoff this post has already met once, in a completely different subsystem. Definition 2's ensemble, tuned to notice a regime shift quickly, pays for that speed with a higher false-alarm rate under heavy-tailed noise. This post's IMM table measured it at 3.08 percent and 12.44 percent against a light-tailed baseline of 0.03 percent. A failure detector tuned to suspect quickly pays for that speed the same way. Tuning it to catch a genuinely dead coordinator fast, so a controller does not keep trusting it too long, buys a higher rate of freezing against a coordinator that was only ever slow. These are two independent instances, in two subsystems this post built separately, of one abstract shape, through different mechanisms. A local test, forced to decide under time pressure from incomplete information, cannot minimize both kinds of error at once. It can only trade one against the other.

This sharpens the recommendation above. Freezing is still the safer default this post recommends, conditional on a trust or monitoring mechanism, per Falsification Criterion F13 and the trust condition the Stag Hunt below derives. What FLP and Chandra-Toueg add is the reason no such mechanism, however carefully engineered, can be made perfectly accurate. The controller is choosing, permanently, which of two error rates to prefer, and neither choice is a correct belief about the coordinator's state. This series already named this family of tradeoff once, under a different discipline, in the account [The Simulation Singularity](@/blog/2026-09-13/index.md) gave of a positive test bought cheap because it only has to tell two hypotheses apart.

</details>

<details>
<summary>Deeper: the same impossibility costs latency too, even without a partition. PACELC extends Gilbert-Lynch to the ordinary case, and a delayed Kelly price can lose stability outright, worse than arriving late.</summary>

Gilbert and Lynch's theorem is a statement about what happens during a genuine partition. It has a natural extension to the ordinary, no-partition case this series has been studying since [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), where the price signal is merely slow. Abadi names that extension directly: even when the network is not partitioned, a distributed system still trades consistency against latency. Waiting for a fully consistent view costs real, physical time{{ cite(ref="15", title="Abadi, D.J. (2012). Consistency Tradeoffs in Modern Distributed Database System Design: CAP is Only Part of the Story, IEEE Computer, 45(2), 37-42") }}. Abadi's compact form for it is: if there is a Partition, choose Availability or Consistency. Else, choose Latency or Consistency. That is PACELC, one acronym naming both tradeoffs, with the ordinary case given equal weight to the partition case.

This is a name for a fact this series measured twice already, under two different vocabularies. This section's opening already restated what [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) noted: a shared Kelly-pricing coordination signal carries a physical latency floor. That floor is real, nonzero time consensus and telemetry aggregation cost even when nothing has failed. PACELC's "else, latency or consistency" branch is that floor, formalized. A controller can wait for the fully consistent price, paying that floor's latency, or it can act on a possibly-stale local view sooner, paying a consistency cost instead. This trade exists continuously, beyond the partition Gilbert and Lynch's theorem addresses.

The freeze-versus-fallback choice named above is this series' instance of PACELC's *partition* branch. Likewise, the physical latency floor in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) is this series' instance of its *else* branch, arrived at independently, under different vocabulary, before this post named the theorem that unifies them. Naming both under one acronym leaves either finding unchanged. It shows that the observation about outages and the one about ordinary latency were the same tradeoff, sampled at two points on one axis: how stale is the view being acted on, and who pays for making it fresher.

This deepens the distributed-systems row of the Ledger below without needing a separate Falsification Criterion. PACELC names a second instance of a tradeoff this series had already described under a different vocabulary, in the latency-floor finding of [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md). It does not add a new claim this post did not already make under Gilbert and Lynch's theorem alone.

Tighten this a step further. Latency so far has been treated only as a cost, how long a controller waits or how stale its view becomes. It has not yet been treated as a threat to whether the shared price converges to a fair split at all.

{{ layer(n=1, type="Bound", id="a-shared-price-fed-back") }}A shared price fed back to every controller with a real round-trip delay turns Kelly's proportional-fairness recursion into a delayed difference equation, which can behave worse than a slow one. Johari and Tan characterized local stability of that delayed loop exactly for a single flow on a single link. They also gave decentralized stability conditions, each flow needing only its own round-trip delay, for networks whose delays differ. Their conditions bound each flow's gain against its delay. Past that bound, the equilibrium a synchronous analysis guarantees, the idealized limit in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), can lose local stability. The price then oscillates around the fair split without converging to it{{ cite(ref="16", title="Johari, R. & Tan, D.K.H. (2001). End-to-end congestion control for the internet: delays and stability, IEEE/ACM Transactions on Networking, 9(6), 818-832") }}.

That is a materially different failure than the convergence transient found by the slow-tracking simulation in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md). That transient is the roughly 2.9-to-1 residual split at 80,000 rounds, closing toward Kelly's speed-independent equilibrium as the slow flow converges, independent of price-loop speed itself. A convergence transient is an efficiency cost: fairness reached late. A lost stability margin is worse: fairness never reached at all, replaced by a limit cycle a naive per-controller view cannot distinguish from ordinary price noise. This post has not measured whether this running case's control-plane latency, or its heterogeneity across the fleet, sits above or below that threshold, and does not claim it does. The delay PACELC's "else" branch describes as a latency cost does double duty: past an unmeasured threshold, the same delay decides whether the coordination mechanism is stable at all.

</details>

### Is Freezing Even a Stable Choice?

Everything said so far treats "freeze" as though it were simply the cheaper of two private costs, decided once, by one controller, in isolation. That framing assumes freezing is a decision this controller can make without guessing what every *other* controller, facing the same outage at the same moment, is about to do. It cannot. Below is the two-player game it actually is, illustrative and symmetric, with no claim about the full fleet. The question is whether "freeze" survives contact with a second rational agent making the same calculation.

{{ layer(n=3, type="Estimate", id="assign-illustrative-costs-to-t") }}Illustrative costs go on the four outcomes, anchored to the results of [The Simulation Singularity](@/blog/2026-09-13/index.md) and [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) where one applies and otherwise chosen to show the shape. Both freeze: each pays the frozen-policy cost, normalized to 1. Both fall back: each competes uncoordinated against the other, and even a fair, symmetric split does not erase the risk this series opened with. Simultaneous uncoordinated adaptation against a downstream dependency already stressed by an outage can tip it into the metastable regime [The Simulation Singularity](@/blog/2026-09-13/index.md) diagnosed. That shared risk is set at 1.3 each, worse than mutual freezing.

One freezes while the other falls back: the lone defector, facing no competition for whatever headroom exists, does only slightly worse than baseline, set at 1.1. A lone uncoordinated probe against a recovering dependency still carries real risk the missing price signal would otherwise have bounded. The lone freezer, its fixed rate now crowded out by a counterpart that is actively adapting and it is not, pays the worst cost in the table, set at 2.0. The frozen-policy cost measures what a frozen policy costs *on its own terms*, holding its share of traffic fixed. It was never a claim that a frozen share stays the same size while an uncoordinated neighbor is actively expanding into it.

<div class="illustrative">

| | Other freezes | Other falls back |
|---|---|---|
| **I freeze** | 1, 1 | 2.0, 1.1 |
| **I fall back** | 1.1, 2.0 | 1.3, 1.3 |

</div>

What "crowded out" means for the lone freezer has a mechanism, so the 2.0 rests on more than a share lost to a bigger neighbor.

{{ layer(n=2, type="Fit", id="this-post-s-own-joint-clearing") }}This post's joint-clearing-rate model, named above for this shape of shared, contended resource, gives the mechanism a precise form. Throughput past a comfortable concurrency threshold {% katex() %}C{% end %} falls as {% katex() %}sC^2/n{% end %}, a *decreasing* function of concurrent load {% katex() %}n{% end %}, so the two controllers are splitting a total that shrinks.

An uncoordinated counterpart claims a larger share of that total and does more. Its own additional concurrent probing is the kind of load that pushes {% katex() %}n{% end %} further past {% katex() %}C{% end %}, so the total the two controllers are dividing is itself shrinking as the defector pushes into it. The lone freezer's cost of 2.0 reflects a collapsing denominator in the shared dependency's throughput as well as a shrinking numerator, its share that a fixed neighbor happens to be claiming more of.

This is the mechanism named at the top of this post. The table was built illustratively, and no claim is made that the executor pool's worked values of {% katex() %}s{% end %}, {% katex() %}C{% end %} and {% katex() %}n{% end %} reproduce 2.0 exactly. Only the shape of the collapse is claimed to match, so the game adds no unrelated cost.

Two claims in this table can be verified directly. Is mutual freezing a Nash equilibrium: facing a freezing opponent, is freezing my best response? Compare my cost if I freeze, 1, against my cost if I defect instead, 1.1. One is smaller, so freezing is a best response to freezing. Is mutual fallback also a Nash equilibrium: facing a defecting opponent, is defecting my best response? Compare my cost if I fall back, 1.3, against my cost if I freeze alone against them instead, 2.0. Fallback is cheaper, so fallback is also a best response to fallback.

Both {% katex() %}(\text{Freeze},\text{Freeze}){% end %} and {% katex() %}(\text{Fallback},\text{Fallback}){% end %} are Nash equilibria, verified directly from the table. This is the textbook structure of a Stag Hunt: two self-reinforcing equilibria, one Pareto-dominant, {% katex() %}(1,1){% end %} beating {% katex() %}(1.3,1.3){% end %}. Both players would prefer that outcome if they could coordinate on it. The coordination mechanism that would normally let them do so is the shared price signal this whole scenario assumes is unavailable.

Whether a rational controller actually lands on the good equilibrium depends on what it believes the other will do, and this is where the asymmetry bites. Savage's minimax-regret criterion from [The Simulation Singularity](@/blog/2026-09-13/index.md) applies directly, with no new decision rule invented for this section. Regret compares my two choices against each other under one fixed state of the world, never one choice against itself across two different states.

If the other player freezes, my choices cost 1 (freeze) or 1.1 (fall back). Freezing is the best response to that state, so guessing fall back and being wrong there costs {% katex() %}1.1 - 1 = 0.1{% end %} more than guessing right would have. If the other player falls back, my choices cost 2.0 (freeze) or 1.3 (fall back). Falling back is the best response to that state, so guessing freeze and being wrong there costs {% katex() %}2.0 - 1.3 = 0.7{% end %} more than guessing right would have.

Freeze's worst-case regret, 0.7, is seven times fallback's, 0.1, so the minimax-regret criterion of [The Simulation Singularity](@/blog/2026-09-13/index.md) picks fallback. The same two numbers make mutual fallback the risk-dominant equilibrium in game theory's technical sense. A player loses 0.7 by deviating from it alone and only 0.1 by deviating alone from mutual freezing. Fallback is the safer bet under genuine uncertainty about what a rational counterpart will do, even though mutual freezing is the jointly better outcome if trust could be established.

### From Two Controllers to a Fleet: Where the Tipping Point Sits

The two-player illustration above is the simplest case that still makes the mechanism checkable. It generalizes one step further, with an exact answer under the same illustrative payoffs, and the generalization sharpens the trust condition the two-player case named. It is an incentive question about which of the two Nash equilibria a fleet of individually safe controllers lands in, holding each controller's barrier as valid. It makes no claim that a single controller's safety boundary composes across a fleet, the control-theoretic question "The Fleet Question This Post Does Not Answer" below leaves open on purpose.

{{ layer(n=3, type="Estimate", id="consider-katex-n-end-controlle") }}Take {% katex() %}M{% end %} controllers, each facing the identical outage, each choosing freeze or fall back. Let {% katex() %}f{% end %} be the fraction of the other {% katex() %}M-1{% end %} controllers a given controller expects to fall back. The illustrative payoffs above extend by linear interpolation on {% katex() %}f{% end %}, the standard construction behind a threshold or tipping-point model of collective behavior{{ cite(ref="17", title="Schelling, T.C. (1978). Micromotives and Macrobehavior, W.W. Norton & Company") }}, pinned at the two-player corner cases already established.

<span id="prop-4"></span>

**The fleet defection threshold.** A controller's cost from freezing rises linearly from 1, at {% katex() %}f=0{% end %}, to 2.0, at {% katex() %}f=1{% end %}, as more of its counterparts fall back and crowd out its fixed rate, the lone-freezer cell of the two-player table: {% katex() %}C_{\text{freeze}}(f) = 1 + f{% end %}. Its cost from falling back rises linearly from 1.1 to 1.3 over the same range, because more simultaneous fallback means more uncoordinated competition: {% katex() %}C_{\text{fallback}}(f) = 1.1 + 0.2f{% end %}. The two lines cross once:

{% katex(block=true) %}
C_{\text{freeze}}(f^\ast) = C_{\text{fallback}}(f^\ast) \implies f^\ast = \frac{1.1-1}{1-0.2} = \frac{1}{8} = 0.125
{% end %}

Below {% katex() %}f^\ast{% end %}, freezing is every controller's individually rational best response, and above it falling back is. The threshold depends only on the four illustrative payoffs (1, 1.1, 1.3, 2.0) and is independent of {% katex() %}M{% end %}, because it is a *fraction* of counterparts, so the same {% katex() %}f^\ast{% end %} applies at any fleet size.

Sweeping {% katex() %}f{% end %} across the full range shows the crossing:

<div class="illustrative">

| Fraction of others expected to fall back ({% katex() %}f{% end %}) | Cost of freezing | Cost of falling back | Individually rational choice |
|---|---|---|---|
| 0.00 | 1.000 | 1.100 | Freeze |
| 0.10 | 1.100 | 1.120 | Freeze |
| **1/8 (= 0.125)** | **1.125** | **1.125** | **indifferent** |
| 0.20 | 1.200 | 1.140 | Fall back |
| 0.50 | 1.500 | 1.200 | Fall back |
| 1.00 | 2.000 | 1.300 | Fall back |

</div>

A defection rate just above one in eight, under this post's illustrative payoffs, is already enough to flip every remaining controller's best response from freeze to fallback. That is the quantitative form of the trust condition the two-player case named. Freezing has a computable breaking point, and a fleet needs nothing close to a majority of defectors before the mutual-freeze equilibrium stops being anyone's best response. Falsification Criterion F15 states this threshold's testable form.

For the single-agent recommendation the consistency-or-availability argument made, freezing is still this post's recommendation. It remains the Pareto-optimal choice if a controller has independent reason to trust that its counterparts will also freeze. That assumption is reasonable for a small, known set of services operated by one team under one incident-response process. The recommendation does not survive generalization to an arbitrary, uncoordinated fleet without that trust. The minimax logic [The Simulation Singularity](@/blog/2026-09-13/index.md) used to compute the cost of an unhedged bet gives a controller uncertain about its peers' behavior a quantified reason to defect toward fallback. That risk makes "all freeze" a fragile equilibrium. Falsification Criterion F13 below states the condition under which fallback should be preferred outright, and F14 states the sharper, game-theoretic version this section establishes.

## The Fleet Question This Post Does Not Answer

The sections above cover less than they might seem to. Does a single controller's discrete-time stochastic control barrier function compose safely when several such controllers, across a fleet, probe the same shared downstream dependency at once? That question is open. This series has named it on purpose since [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), and this post does not resolve it.

Resolving it would need a different formal object: a result about the *joint* behavior of several barrier-filtered controllers sharing one dependency, beyond any bound on one controller's worst-case behavior. That object plausibly needs its own game-theoretic layer on top of Corollary 1's magnitude bound, applied per-agent and extended to a multi-agent safe set. The control-theory literature already has a name for that shape: a decentralized or distributed multi-agent control barrier function.

Naming the category supplies no citation that closes this gap. The published work under that name is built for agents that endanger each other directly, spatial collision avoidance among multiple robots sharing physical space. This post's agents endanger each other only indirectly, by jointly loading one contended resource none of them occupies physically. Reusing that machinery here would need the underlying safe-set coupling re-derived for a shared-capacity constraint in place of a shared-space one, before any specific citation could stand in this sentence.

That is a harder problem than the one this post was scoped to solve. Solving it on top of the magnitude bound, the actuator-inversion risk and the heavy-tailed-noise tension would overload one post. Falsification Criterion F8, stated in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), remains the testable form of the claim that a fleet needs this coordination layer at all. Everything above holds without an answer to it.

The difference is easy to elide. Definition 3's probability bound is proven against a *fixed* disturbance process, one whose statistics do not change in response to the barrier's filtering. That assumption holds for a single controller watching a downstream dependency it does not itself destabilize by watching. It stops holding once several controllers are all filtering their actions against the *same* downstream dependency.

Each one's filtered behavior changes the load that dependency experiences. That, in turn, changes the disturbance every other controller's barrier is trying to bound. The disturbance stops being a fixed external process and becomes, in part, the aggregate output of the mechanisms trying to bound it. That is the shift [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) named when it moved from a single dual-effect controller to a fleet of them sharing one bottleneck.

A single-agent probability bound is proven against a disturbance that does not react to the controller, and a multi-agent bound would be proven against one that does. These are different theorems about different kinds of object, and this post builds only the first. Definition 3 and Corollary 1 hold at the scale they were actually proven for: one controller, one dependency, watched by a barrier that does not have to account for anyone else watching the same thing.

One direction stays unbuilt in this post. The Kelly-style pricing signal from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) already fixes the *fairness* problem for a fleet of simultaneously probing controllers. Nothing about that signal is specific to the regulator it was built for. It is a plausible input to each node's QP as well as to its regulator. It could enter as a dynamic penalty weight inside Corollary 1's per-step objective. A node's filter would then tighten its admission margin as fleet-wide contention for the shared dependency rises, as well as when its local queue does. Each node would have a reason to throttle back before the disturbance it creates jointly with its neighbors gets bad enough to test any one node's barrier. It is the coordination effect the price signal already gives fairness, aimed at safety.

That is a plausible mitigation and no proof. A dynamic penalty weight changes what each node's QP optimizes, and that alone establishes no fleet-wide probability bound analogous to Definition 3's. The disturbance each node's barrier faces is still the aggregate behavior of every other node's filtered decision, now itself a function of the same shared price all of them are reading. Whether that closed loop is even stable, let alone provably safe at a stated {% katex() %}\epsilon{% end %}, is the different formal object named above, which no penalty term settles by existing.

The stability question has a concrete failure mode behind it. The deep dive on "the same impossibility costs latency too, even without a partition" showed, via Johari and Tan, that the shared price this mitigation would feed into each node's barrier can lose local stability. That happens when round-trip delay is large relative to the price loop's gain, and the price then oscillates around the fair split without converging to it.

A penalty weight built from an oscillating price is a periodic forcing term the barrier's disturbance model was never calibrated to expect, layered on top of the disturbance the barrier already watches. Definition 3's probability bound assumes a fixed disturbance process, and an oscillating coordination signal fed in as a correction adds a second, self-inflicted way to violate that assumption.

Falsification Criterion F8 still states the open, testable form of the claim. A candidate fix would have to stay stable under that oscillation before it could close the gap F8 names.

## Why the Boundary Resists Congruence

One more connection belongs before the closing apparatus, because it uses the piece of vocabulary this whole series has been building toward.

A rulebook, the alternative this post opened by rejecting, is congruent by construction. It checks only for the failure modes its author already imagined, and it reports "no rule violated" with the same confidence whether that silence means safety or an unimagined blind spot. A discrete-time stochastic control barrier function checks a region, continuously, against the system's actual current state, with no list involved. Its {% katex() %}\epsilon{% end %} is falsifiable in a way a rulebook's silence never is: run the system long enough, and either it leaves {% katex() %}\mathcal{C}{% end %} more often than {% katex() %}\epsilon{% end %} allows, or it does not.

That is real progress, and the caveats this post has added leave it standing. It is also a partial escape from congruence, for the reason this post's argument gives. A barrier certified only against Definition 3's probability bound is never checked against Corollary 1's magnitude bound. It agrees with its calibration in the same way the simulator in [The Simulation Singularity](@/blog/2026-09-13/index.md) agreed with its historical corpus. It is correct as far as it goes, and silently blind to the one dimension, severity, it was never built to watch. The fix is the one this series keeps reaching for. Measure the dimension the current check cannot see, explicitly, so a passing grade on one axis is never read as safety on every axis nobody thought to check.

## Model Scope and Failure Envelope

**Claim.** The discrete-time stochastic CBF bounds the probability of an excursion.
- *Assumption:* The disturbance model the barrier was calibrated against still describes the system's actual current disturbance.
- *Failure Mode:* A regime shift outside the calibrated disturbance class, per "The Cycle Finds Drift, the Barrier Has to Watch the Cliff," is invisible to {% katex() %}\epsilon{% end %} until it has already happened.

**Claim.** Bounding {% katex() %}\epsilon{% end %} is sufficient for operational safety.
- *Assumption:* Excursion severity, conditional on occurring, is not heavy-tailed.
- *Failure Mode:* Under a heavy tail, the worked table above shows the same {% katex() %}\epsilon{% end %} certifying worst-case excursions differing by four orders of magnitude. Corollary 1's CVaR extension is required once severity is heavy-tailed.

**Claim.** A BBR-style probe cycle's drain phase pays down what its probe phase built.
- *Assumption:* Downstream capacity is roughly stationary across one full cycle.
- *Failure Mode:* If capacity collapses below 75 percent of the estimate the cycle's gains are computed against, the drain phase adds to the queue. The resulting backlog does not clear itself once the estimate re-adapts.

**Claim.** Definition 3's barrier construction applies directly to the admission-control layer's dynamics.
- *Assumption:* The system has relative degree exactly one: the control input appears directly in the barrier function's first difference, with no intermediate state in between.
- *Failure Mode:* A system where admission decisions only affect queue occupancy indirectly, through an intermediate state the controller cannot set directly, has higher relative degree. It needs High-Order CBFs{{ cite(ref="14", title="Xiao, W. & Belta, C. (2022). High-Order Control Barrier Functions, IEEE Transactions on Automatic Control, 67(7), 3655-3662") }}. Naively applying Definition 3 as stated would understate the control authority actually required to stay safe. A concurrent runtime's connection pooling or lock contention is a concrete instance of this failure mode. The admission decision sets how many requests are let in, but that decision only reaches queue occupancy after passing through a pooled-connection state the controller does not set directly. Definition 4 uses the same high-order construction for a different signal. Definition 4 as stated derives {% katex() %}\varphi_1{% end %} from a bandwidth estimate's rate of change. A connection-pool-mediated system would need {% katex() %}\varphi_1{% end %} re-derived from the pool's occupancy dynamics, never reused unchanged. The construction generalizes, even though the specific instance does not. A different failure mode is easy to conflate with this one. Pure transit delay, such as network round trips, executor spooling or a downstream dependency's response time, is neither a chain-of-integrator structure the control input passes through nor higher relative degree in Xiao and Belta's sense. High-Order CBFs answer the first failure mode and leave the second open. Predictor-feedback control barrier functions are the correct tool for that second case{{ cite(ref="18", title="Molnar, T.G., Kiss, A.K., Ames, A.D. & Orosz, G. (2023). Safety-Critical Control with Input Delay in Dynamic Environment, IEEE Transactions on Control Systems Technology, 31(4), 1507-1520") }}. They reconstruct the delayed state from the input history and leave the barrier's derivative chain intact. That is the right tool once delay itself, more than intermediate structure, separates an admission decision from its effect on queue occupancy. This post's admission-control layer sits close enough to its queue to treat network transit as negligible relative to the control loop's cycle time. A control plane spanning a slower network path cannot make that assumption.

**Claim.** Rejecting proactively reduces total backlog-time under sustained overload, as this post's reference model shows.
- *Assumption:* The executor pool's joint clearing rate is *coupled* to how many of its members are simultaneously busy. Past a comfortable concurrency, real contention (connection or thread-pool exhaustion, lock contention, memory pressure) degrades every busy executor's rate, the relationship this post's reference model's per-executor rate function encodes.
- *Failure Mode:* In a classical decoupled buffer, where each server's service rate is fixed and independent of how many peers are busy, ordinary queueing theory holds: a larger buffer helps or is neutral to long-run throughput, converting a burst into delay with no loss, and proactive rejection is pure throughput loss. This model's result is conditional on the coupling above and makes no general argument against buffering. A system whose servers do not contend with each other should size its buffer for its expected burst, and this post gives it no reason to shed load early.

**Claim.** The per-step QP jointly enforcing Definition 3 and Corollary 1 always returns some action, possibly an expensive one.
- *Assumption:* The joint feasible set stays non-empty across the running case's operating envelope, the assumption the cost-floor argument leaves unexamined.
- *Failure Mode:* Per "A Cost Floor Assumes a Solution Exists at All," a highly constrained state can empty the feasible set entirely. The QP then returns no action at all, a harder failure than the cost floor covers. The fix, an explicit backup policy per Chen, Jankovic, Santillo and Ames, is not built in this post.

**Claim.** This model's {% katex() %}(C/n)^2{% end %} throughput collapse follows the correct asymptotic shape for a coherency-dominated system.
- *Assumption:* Queueing contention is negligible next to the coherency penalty, {% katex() %}\sigma \approx 0{% end %} in USL terms, the condition under which USL's asymptotic tail matches this model's {% katex() %}1/N{% end %} decay.
- *Failure Mode:* Gunther's formula confirms only the tail exponent, and leaves this post's specific ceiling number to the code. A {% katex() %}\sigma \approx 0{% end %} USL curve fit to this model's comfortable-load rate gives roughly 67 requests per second at {% katex() %}n=8{% end %}, below the 75 this post derives and verifies directly against its reference model. The two curves share a tail and differ elsewhere, and the 75 figure was never derived from USL and does not depend on it.

**Reversal Condition.** This post's central recommendation is that a discrete-time stochastic control barrier function needs an explicit magnitude bound where a probability bound alone falls short. It reverses when the disturbance the barrier defends against is genuinely light-tailed, with a provably bounded worst case. Under that condition, Definition 3's probability bound and Corollary 1's magnitude bound converge to saying nearly the same thing, since no single excursion can be arbitrarily costly regardless of how the tail is modeled. Building the CVaR extension then buys little beyond what {% katex() %}\epsilon{% end %} alone already covers. Distributed admission-control systems facing correlated-retry regimes, the running case this series has followed, rarely meet this condition, so the reversal is stated without being expected to apply here.

## Falsification Criteria

A claim that cannot be wrong is not a claim. [The Simulation Singularity](@/blog/2026-09-13/index.md) and [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) stated the conditions under which their central assertions would fail. This post continues that numbering, and states the conditions under which its ten central assertions would fail:

- a probability bound requires an independent magnitude bound under heavy tails
- a probe cycle's drain phase can fail to drain
- the ensemble's regime-detection is untrustworthy under heavy-tailed noise until shown otherwise
- freezing is the safer single-agent default when the coordination signal is lost
- freezing is not a self-enforcing choice without a trust or monitoring mechanism
- a fleet's tipping point away from mutual freezing sits at a specific, computable defection fraction
- jointly enforcing a probability bound and a magnitude bound trades real control authority at a real cost
- the per-step QP jointly enforcing both bounds can lose feasibility entirely, beyond growing more expensive, without an explicit backup guarantee
- the barrier and ensemble both start from a historical prior and stay vulnerable until enough persistent excitation accumulates to correct it
- the 1/N throughput-collapse shape is structurally required for a coherency-dominated system, beyond a curve fit to this one running case

<details>
<summary>The ten criteria in full</summary>

**F10 (the magnitude bound is unnecessary), refining F9 from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) now that the mechanism it asked about actually exists.**
- *Condition:* a discrete-time stochastic control barrier function satisfying only Definition 3's probability bound, with no CVaR or other magnitude-aware extension, is shown to also bound expected excursion severity under a genuinely heavy-tailed disturbance, without Corollary 1's added constraint.
- *If confirmed:* Corollary 1 is redundant, and this post's central addition collapses to a restatement of Definition 3. F9 in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) asked this question prospectively, before Definition 3 was built. "The Boundary Only Watches Probability" above tested it, with the severity table showing a probability bound alone does not bound magnitude, so F9's condition is not confirmed in this post. F10 restates F9 against the actual, now-built mechanism, and remains open to the same reversal.

**F11 (the drain phase never actually fails in practice).**
- *Condition:* it is shown, empirically or by a tighter model than this post's worked table, that BBR's actual windowed-maximum bandwidth estimator adapts fast enough, or that real downstream capacity collapses are shallow enough, that the drain phase's net-positive-queue regime identified above (capacity below 75 percent of the pre-collapse estimate) essentially never occurs in production traffic.
- *If confirmed:* the actuator-inversion risk this post names is a modeling artifact with no real operational weight. This post's safety mechanism does not need the sub-cycle abort capability "What This Means for the Barrier" calls for.

**F12 (the ensemble is trustworthy under heavy tails without modification).**
- *Condition:* Definition 2's interacting-multiple-model ensemble, tuned with a small, constant mixing probability in the same spirit as the mechanism in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), is shown not to increase its false regime-shift rate when tested against a genuinely heavy-tailed noise process matching this post's severity model.
- *If confirmed:* the tension this post names between fast regime-detection and heavy-tailed false alarms does not exist in practice. Any future stopping rule built on this ensemble could then trust its trigger signal without a separate argument for heavy tails.

**F13 (falling back is the safer single-agent default).**
- *Condition:* it is shown that a controller falling back to uncoordinated local dual control when the shared price signal is unreachable incurs a bounded cost, comparable to or better than the frozen-policy cost, unlike the unbounded starvation dynamic that the simulation in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) demonstrates for the uncoordinated multi-agent case.
- *If confirmed:* this post's recommendation to freeze should be reversed, or at minimum qualified to the conditions under which fallback's cost stays bounded.

**F14 (mutual freezing is the unique, self-enforcing equilibrium).**
- *Condition:* the freeze-versus-fallback game named above is shown, under a realistic payoff structure in place of this post's illustrative one, to have mutual freezing as its only Nash equilibrium, or to have fallback's worst-case regret exceed freeze's, contrary to the risk-dominance finding above.
- *If confirmed:* the single-agent recommendation to freeze needs no trust or monitoring qualification, and the Stag Hunt framing this section builds collapses to a restatement of Falsification Criterion F13.

**F15 (the fleet's tipping point sits somewhere other than a one-in-eight defection fraction).**
- *Condition:* under a realistic payoff structure in place of this post's illustrative linear interpolation, the fraction of other controllers a given controller must expect to fall back before fallback becomes its individually rational best response is shown to differ substantially from the {% katex() %}f^\ast = 0.125{% end %} this post's worked model finds, or the relationship is shown not to be well-approximated by linear interpolation between the two-player corner cases at all.
- *If confirmed:* the tipping-point number this post reports is an artifact of its illustrative payoff choice. The qualitative finding, that some fleet-wide tipping point exists far below a majority, would need to be re-examined on its own before anyone assumes it false.

**F16 (jointly enforcing both bounds costs nothing in practice).**
- *Condition:* in the running case's actual operating envelope, Corollary 1's CVaR constraint is shown to rarely or never bind against Definition 3's probability constraint, so that tightening one bound's margin does not measurably worsen the other, contrary to the achievable-region illustration above.
- *If confirmed:* the Pareto-frontier framing in "The Two Bounds Trade Against Each Other" is a theoretical possibility without practical bite in this running case. An operator can then treat both bounds as effectively free to tighten together here. The cost floor, that shrinking a feasible set cannot lower an optimum, remains true regardless.

**F17 (the joint safety filter never actually loses feasibility in practice).**
- *Condition:* it is shown, empirically against this post's reference model or by a tighter argument than the cost-floor one, that the per-step QP jointly enforcing Definition 3's probability constraint and Corollary 1's CVaR constraint always has a nonempty feasible set across the running case's actual operating envelope, without requiring an explicit backup policy of the kind Chen, Jankovic, Santillo, and Ames construct.
- *If confirmed:* "A Cost Floor Assumes a Solution Exists at All" names a theoretical risk without practical bite in this specific running case, the same shape of resolution F16 states for the achievable-region frontier. This post's two-constraint filter can then be trusted as stated without a backup-set extension. If disconfirmed, Proposition 3 and Corollary 1 as this post states them are incomplete as a safety filter at states where the joint feasible set empties out. They would need the backup-policy construction this post has not built.

**F18 (the bootstrap window is short enough not to matter).**
- *Condition:* it is shown, empirically or by a tighter argument than the qualitative one in "Bootstrapping the Boundary Before Any Telemetry Exists," that Cyclic Adaptive Regulation's ensemble and Definition 3's barrier converge from a conservative historical prior to their stated guarantees, a trustworthy false-alarm rate and a calibrated {% katex() %}\epsilon{% end %} respectively, within a number of cycles short enough that the system is not meaningfully exposed to the exact regime the initial, historically-calibrated prior was blind to.
- *If confirmed:* the bootstrapping vulnerability named above is a transient, boundable cost, and a team can treat the warm-up period as a known, counted risk. If disconfirmed, a novel regime arriving during the warm-up window is defended by the same historical prior [The Simulation Singularity](@/blog/2026-09-13/index.md) already showed fails. This post's safety claims then hold only after that window closes.

**F19 (the 1/N tail shape is not structurally required, and other exponents are equally plausible for a coherency-dominated system).**
- *Condition:* a system with negligible queueing contention ({% katex() %}\sigma \approx 0{% end %} in USL terms) and a genuine per-pair coherency penalty ({% katex() %}\kappa > 0{% end %}) is shown, empirically or by a tighter argument than Gunther's rational-function derivation, to exhibit throughput decay asymptotically different from 1/N at large concurrency.
- *If confirmed:* this post's reference model's choice of {% katex() %}(C/n)^2{% end %} decay would need to be re-examined as an unexplained empirical fit. The specific 75 requests-per-second ceiling this post verifies directly against its code would be unaffected either way, since that number was never derived from USL in the first place.

</details>

## The Property Verdict Ledger, Continued

**Discrete-Time Stochastic Control Barrier Function, with Worst-Case CVaR Extension**

*Formal Proposition:* Proposition 3, High-Probability Safety Filtration, extended by Corollary 1, Worst-Case CVaR Extension.

*Production Instance:* this post's reference model, the same contention-compounded, health-scaled admission queue this post opened with. It enters a non-recovering state once traffic exceeds the executor pool's derived joint ceiling while downstream health is degraded. That is the excursion a barrier calibrated to the queue's threshold is built to prevent, and the excursion whose *severity*, once it happens, Definition 3 alone cannot bound.

*Exact vs. Approximate:* The Bound layer is exact for the discrete-time probability bound (Cosner, Culbertson & Ames) and for the worst-case CVaR magnitude bound (Kishida), each as proven in its cited setting. The Fit layer is approximate for applying either bound to an admission-control queue, a setting neither citation was proven for. The Estimate layer is approximate for the actuator-inversion and heavy-tailed-ensemble sections, this post's worked constructions.

*Verdict:* a probability-only safety filter resolves the organizational half of the closing gap in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), giving a reviewer a boundary to approve once. The statistical half stays open. Under a heavy tail, bounding how often the boundary is crossed is a weaker guarantee than bounding how bad a crossing can be. This post's worked comparison shows the gap between those two guarantees can span four orders of magnitude, at an identical, reviewer-approved {% katex() %}\epsilon{% end %}.

Read this post's sections as more than one discipline converging on the same requirement, the way [The Simulation Singularity](@/blog/2026-09-13/index.md) and [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) read their ledger rows.

| Discipline | What it contributes | Where it appears above |
|---|---|---|
| Control theory | Establishes the probability-of-exit bound, the CBF-CLF-QP mechanism that filters actions to it, a High-Order CBF sketch of the rate-of-change constraint the actuator-inversion gap needs, and the constrained-optimization fact that jointly enforcing a probability bound and a magnitude bound trades real control authority, so the second guarantee has a cost | Cosner, Culbertson & Ames, Clark, Ames, Xu, Grizzle & Tabuada, Xiao & Belta, Mestres et al., Definition 3, Proposition 3, Definition 4 and the joint enforcement cost floor |
| Risk and decision theory | Names the specific, formal gap between a probability bound and a magnitude bound, supplies the worst-case CVaR construction that closes it, and reuses the minimax-regret criterion of [The Simulation Singularity](@/blog/2026-09-13/index.md) to select between two self-enforcing equilibria | Kishida, Corollary 1, and Wald and Savage, reused from [The Simulation Singularity](@/blog/2026-09-13/index.md), in "Is Freezing Even a Stable Choice?" |
| Distributed systems engineering | Supplies the concrete actuator-inversion failure mode, the organizational precedent for bounded safety experiments, the impossibility result showing why a lost coordination signal forces a choice with no compromise available, that result's extension to the ordinary, no-partition latency cost this series had already described under a different name, the stability conditions past which that latency starts eroding the shared price's stability, and the deeper impossibility result explaining why a controller cannot even locally confirm which side of that choice it is on | Basiri, Hochstein, Jones & Tucker, Gilbert & Lynch, Fischer, Lynch & Paterson, Chandra & Toueg, Abadi, Johari & Tan, "When the Probe Causes the Cliff It Is Measuring For", "The Choice Is Consistency or Availability", and the deep dives "the same impossibility costs latency too, even without a partition" and "knowing which branch you are in is a separate unsolved problem" |
| Game theory | Names this model's no-rejection baseline as a congestion game's uncoordinated equilibrium, measures the resulting inefficiency as a price-of-anarchy gap, shows the single-agent freeze recommendation is Pareto-optimal but not uniquely stable, a Stag Hunt with two Nash equilibria and no dominant strategy, and generalizes the two-player case to a computable fleet-wide tipping point | Rosenthal, Roughgarden & Tardos, Schelling, "Rejecting Early as Partial Coordination", "Is Freezing Even a Stable Choice?" and the fleet defection threshold |
| Cybernetics and verification theory | Explains, in this series' vocabulary, why a probability-only barrier remains a form of congruence even though it improves on a rulebook, and names this model's recovery-time behavior, critical slowing down below a derived threshold and a non-recovering state above it, derived from the mechanism | "Why the Boundary Resists Congruence" and "Naming the Shape: Metastability" |
| Practitioner systems literature | Credits the safe-reinforcement-learning lineage this post's barrier-filtered-controller architecture belongs to, and weighs this post's reviewable probability and magnitude bounds against three deployed admission-control systems that already solve problems this post's barrier does not | Cheng, Orosz, Murray & Burdick, Zhou et al. (DAGOR), Cho et al. (Breakwater), Landau, Thurston & Bozarth, and "What This Buys Over Deployed Overload Control" |

These six disciplines share the property [The Simulation Singularity](@/blog/2026-09-13/index.md) and [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) claimed for theirs: none needed the others to reach its conclusion. Five of them converge on the same diagnosis independently, which points to a property of what a boundary drawn once is for, more than to whichever field happened to describe it first. The sixth works differently. It weighs this post's diagnosis against a body of work that solved adjacent problems first and places this post's contribution relative to it.

## What This Buys Over Deployed Overload Control

Everything above has been argued against a hand-built rulebook, the strawman "Why a Rulebook Cannot Do This Job" opened with. That comparison holds as far as it goes, and it is incomplete in one way: production admission control did not stop at rulebooks. Published, deployed systems already run more sophisticated mechanisms, and a reviewer who has operated one of them is entitled to ask what this post's barrier adds.

**DAGOR**, WeChat's overload-control system, is the sharpest comparison available. It targets this post's layer: per-request admission decisions across a fleet of interdependent microservices, beyond a single-node control loop. Each service monitors its load in real time. Once overload is detected, services shed requests collaboratively with whatever they depend on, prioritizing by business-assigned and user-assigned priority levels{{ cite(ref="19", title="Zhou, H., Chen, M., Lin, Q., Wang, Y., She, X., Liu, S., Gu, R., Ooi, B.C. & Yang, J. (2018). Overload Control for Scaling WeChat Microservices, Proceedings of the ACM Symposium on Cloud Computing (SoCC 2018), 149-161") }}. It has run in WeChat's production backend since before its publication, priority-aware admission logic this post's model does not have. Definition 3's barrier treats every request identically once it decides whether to admit or reject, and says nothing about which request to shed first. DAGOR already solves that priority-differentiation problem.

**Breakwater**, built for microsecond-scale RPCs, solves a different piece of the same problem. It is a server-driven, credit-based admission scheme. The server sizes its credit pool from measured queueing delay against a target. When demand spikes to 1.4 times capacity the scheme converges to stable performance in under 20 milliseconds{{ cite(ref="19", title="Cho, I., Saeed, A., Fried, J., Park, S.J., Alizadeh, M. & Belay, A. (2020). Overload Control for microsecond-scale RPCs with Breakwater, 14th USENIX Symposium on Operating Systems Design and Implementation (OSDI 20), 299-314") }}. Read against Definition 3, Breakwater's credits are an admission filter. A credit pool that keeps resizing itself from measured delay is a self-calibrating disturbance model, the kind "The Cycle Finds Drift, the Barrier Has to Watch the Cliff" named this post's barrier as lacking. Here {% katex() %}\epsilon{% end %} is fixed once, at review time, while Breakwater's credit pool keeps adjusting to the server's observed queueing behavior.

**Netflix's adaptive concurrency limits** are the current-practice limiter named in the opening paragraph of [The Simulation Singularity](@/blog/2026-09-13/index.md). They derive their ceiling the same self-calibrating way. A gradient algorithm tracks divergence between a long-window and a short-window average of observed request latency. It uses the minimum observed round-trip time as a moving baseline, so no operator configures a fixed number once and never revisits it{{ cite(ref="19", title="Landau, E., Thurston, W. & Bozarth, T. (2018). Performance Under Load, Netflix Technology Blog, March 23") }}. The limiter has no {% katex() %}\epsilon{% end %} and no reviewer sign-off. The limit adjusts continuously, and the guarantee it offers is empirical, with nothing stated in advance.

What this post's barrier adds, which none of the three states as a first-class guarantee, is Definition 3's {% katex() %}\epsilon{% end %}, plus Corollary 1's magnitude bound on top of it. Either is a number a reviewer can read once, before deployment, and hold the system to afterward. DAGOR, Breakwater, and Netflix's limiter all report how they behave. None of the three publishes a reviewable probability that a declared safe region will hold, or a bound on how bad an excursion can get conditional on leaving it. That is a specific gap between what this literature deploys and what this post's formalism offers, independent of maturity.

The comparison does not excuse this post from what those three systems already solved and this post has not: DAGOR's priority-aware shedding and Breakwater's and Netflix's self-calibrating disturbance models that need no separately maintained {% katex() %}\epsilon{% end %}. In DAGOR's case specifically, that also includes coordination across a fleet of interdependent services, the fleet-composition question "The Fleet Question This Post Does Not Answer" names as open here. A reviewer weighing this post's barrier against an existing DAGOR-style deployment is weighing a reviewable, falsifiable safety number against a self-tuning, priority-aware, already-running system with none of that number. Neither dominates the other outright, and this post leaves the trade for a specific fleet to the people who run it. Naming both sides is what this section adds to the earlier rulebook comparison.

Credit the architecture's lineage here, since Proposition 3's scope-of-novelty bullet above deferred it to this section. Wrapping an otherwise-unconstrained learned or heuristic policy with a barrier-function safety filter is this post's Cyclic-Adaptive-Regulation-plus-Definition-3 structure. It is the standard shape of safe reinforcement learning, established for continuous robotic control several years before this post's running case{{ cite(ref="20", title="Cheng, R., Orosz, G., Murray, R.M. & Burdick, J.W. (2019). End-to-End Safe Reinforcement Learning through Barrier Functions for Safety-Critical Continuous Control Tasks, AAAI 2019, arXiv:1903.08792") }}. That literature already owns the wrapping pattern. This post's contribution is the pattern's transposition onto an admission-control decision, a discrete accept-throttle-reject choice in place of a continuous actuator command. It also includes the specific composition with Corollary 1's magnitude bound on top of it. A reader who already knows the safe-RL literature should read this post's Definition 3 and Proposition 3 as an instance of a known pattern in a new setting.

## What This Post Did Not Claim

Every worked model in this post is an illustration of a cited result, and none of its specific numbers generalize. The 5-percent-versus-four-orders-of-magnitude severity comparison, the 75-percent drain-failure threshold and the exact backlog left by one bad cycle all change when the anchors, the barrier function or the disturbance model change. What survives a change of anchors is the shape each illustration makes concrete, the same standard this series has held itself to since [The Simulation Singularity](@/blog/2026-09-13/index.md).

This post claims no precedent in the cited control-barrier-function literature for applying Definition 3 and Proposition 3 to an admission-control queue. That literature is built almost entirely around robotic and vehicular actuation, and applying it here is this post's synthesis, stated as such. Corollary 1 is this post's combination of an existing probability bound and an existing magnitude bound, stated jointly for this series' running case, and the cited papers never proved it for this setting.

The actuator-inversion risk in "When the Probe Causes the Cliff It Is Measuring For" is not claimed to have ever been observed in a real BBR deployment. It is a worked consequence of BBR's published gain structure and this series' health-scaled clearing model, offered as a named, quantified risk, with no documented incident. The High-Order CBF construction in "A Formal Sketch of the Missing Mechanism" makes no claim to resolve that risk. It names a formal object with a stated residual gap, a sharper open question.

The achievable-region table in "The Two Bounds Trade Against Each Other" makes no claim to reflect the literal functional form of either Cosner, Culbertson & Ames's or Kishida's bound. Only the cost floor is a general claim: adding a constraint to a minimization cannot lower its optimum. Falsification Criterion F16 states the condition under which the tradeoff would have no practical bite in this specific running case regardless.

Fischer, Lynch & Paterson's impossibility result and Chandra and Toueg's failure-detector taxonomy are applied here informally, without the formal model in which either paper proves its results. The deep dive on "knowing which branch you are in is a separate unsolved problem" uses both to explain why the freeze/fallback choice cannot rest on a perfectly accurate local test. That is a structural point the cited theorems support directly, with no claim that this running case's timeout logic has been formally verified against either paper's model.

Freezing is claimed neither as the universally correct response to a lost coordination signal nor as a strategy immune to unilateral defection. "What One Controller Does When the Coordinator Goes Quiet" states a single-agent recommendation among this series' compared alternatives, reversible under Falsification Criterion F13. The section's game-theoretic analysis names the condition, verified trust between controllers, under which that recommendation is stable as well as cheaper in isolation.

The {% katex() %}f^\ast = 0.125{% end %} tipping point in "From Two Controllers to a Fleet" is claimed only for this post's illustrative, linearly-interpolated payoff structure, and never for real fleets. Falsification Criterion F15 states the condition under which the number itself would need revision, though not necessarily the qualitative existence of some tipping point well short of a majority. Nowhere in this post is it claimed that a single controller's safety boundary composes across a fleet of simultaneously probing services. That question is named, on purpose, as unresolved in "The Fleet Question This Post Does Not Answer," and nothing elsewhere in this post answers it by implication.

{% cognitive_map(root="Safe in Probability, Not in Size") %}
{
  "groups": [
  {"theme": "A Boundary Instead of a Rulebook", "c": "mint", "points": [
    [1, "A Region, Not a Rulebook", "A rulebook enumerates failure modes someone already imagined. A discrete-time stochastic control barrier function bounds a region instead, which is what lets a reviewer approve it once, with no need to trust every experiment it permits."],
    [2, "Freedman Sharpens the Bound", "Definition 3's probability bound, sharpened by Freedman's inequality, is a genuine improvement over older, worst-case barrier constructions, and does not require the barrier function itself to be bounded above."],
    [3, "Clark's Correction, Precisely Scoped", "A real correction exists in this literature, and it is precisely scoped. Clark's 2021 zero-CBF almost-sure-safety theorem was shown false in 2023, but the flaw is specific to that theorem. It does not touch the reciprocal-CBF construction, or the weaker, ε > 0 probability bound, this post actually relies on."],
    [4, "Two Rules Compose Into Lock-In", "This model's congestion-compounded clearing rate shows a rulebook's blind spot directly: two individually reasonable degradation rules, health-scaled and occupancy-scaled, compose into a self-sustaining lock-in neither rule alone predicts."],
    [5, "Modeling Tax Recurs at the Safety Layer", "A barrier calibrated against a historical disturbance model has no calibration at all for a disturbance the historical record never produced, the same modeling tax <a href=\"/blog/cost-of-knowing-part1-the-simulation-singularity/\">The Simulation Singularity</a> measured, recurring at the safety layer."],
    [6, "The 1/N Tail Is Structurally Required", "This model's (C/n)^2 throughput collapse has a structural reason. Gunther's Universal Scalability Law, reduced to the case where contention is negligible next to the coherency penalty, forces throughput to fall as 1/N for any such system. It confirms only the tail exponent, and this post's specific ceiling number comes from the code. A sigma approx 0 USL curve fit to this model's comfortable-load rate gives roughly 67 requests per second at n=8, below the 75 this post derives and verifies directly against its code."]
  ]},
  {"theme": "Probability Is Not Magnitude", "c": "sky", "points": [
    [7, "Probability and Magnitude Differ", "Probability and magnitude are different guarantees. This post's numerical comparison shows three designs, identically certified at a 5 percent chance of an excursion, whose worst observed excursion differs by nearly four orders of magnitude once severity is heavy-tailed."],
    [8, "Kishida's CVaR Bridges the Gap", "Kishida's worst-case CVaR control barrier function is the existing, verified literature bridge from a probability bound to a magnitude bound. Corollary 1 states the combined guarantee precisely: both bounds, jointly enforced in one program."],
    [9, "Both Bounds Cost Real Authority", "Jointly enforcing both bounds has a cost. Shrinking a minimization's feasible set can only raise its optimal cost or leave it unchanged, so a fixed control-authority budget traces an achievable-region frontier between how tight ε can go and how tight the severity bound can go. That is the same lower-envelope logic <a href=\"/blog/cost-of-knowing-part2-dual-control-and-the-weaponized-probe/\">Dual Control and the Weaponized Probe</a> used for its cost-over-time tradeoff, applied here to a tradeoff over safety dimensions instead."],
    [10, "A Cost Floor Isn't a Feasibility Guarantee", "A cost floor is not a feasibility guarantee. The per-step QP enforcing both bounds can lose its feasible set entirely at a highly constrained state, beyond growing more expensive. This post has not built the explicit backup policy the control-barrier-function literature uses to rule that out."],
    [11, "The Drain Phase's Own Failure Threshold", "BBR's drain phase assumes downstream capacity is stationary across one cycle. This post's worked table finds the exact threshold at which that assumption fails. Capacity at or below 75 percent of the estimate the cycle's gains were computed against is the point where the drain phase stops paying the queue down, and below it the drain adds to the queue."]
  ]},
  {"theme": "Where the Boundary's Machinery Breaks", "c": "peach", "points": [
    [12, "The Backlog Doesn't Clear Itself", "The backlog from one such cycle does not clear itself afterward, even once the bandwidth estimate correctly adapts to the new, lower capacity. Ordinary operation at a correctly adapted estimate holds a queue steady and leaves unpaid a debt incurred before the estimate adapted."],
    [13, "A Candidate Fix, Not Yet a Proof", "The actuator-inversion gap has a candidate formal fix, not yet proved. A High-Order CBF constraint on the margin's rate of consumption as well as its current value would catch a probe phase collapsing capacity before the margin itself hits zero. The fix inherits the same stale-estimate blind spot one derivative removed and still unresolved."],
    [14, "Fast Detection Trades Against False Alarms", "Definition 2's ensemble, verified once against simple noise, has a tension under heavy-tailed noise between fast regime-detection and false alarms. This post's IMM table quantifies it directly: a false-alarm rate near zero under light-tailed noise rises to single digits under a heavy tail and higher still under a very heavy one. That has consequences for this post's safety filter and for any future rule that would trigger on the same signal."],
    [15, "Freeze or Fallback Can't Be Confirmed Locally", "A controller cannot even locally confirm which side of the freeze/fallback choice it is on. Fischer, Lynch, and Paterson proved a slow, live coordinator and a dead one are indistinguishable from local observation alone. Any real implementation is necessarily an unreliable failure detector in Chandra and Toueg's sense, trading false suspicions against missed detections in the same shape this post's ensemble already traded fast detection against false alarms."],
    [16, "Consistency or Availability, Never Both", "When a shared coordination signal is lost, a single controller faces the choice Gilbert and Lynch proved is unavoidable under a partition: consistency (freeze) or availability (fall back), never both. PACELC extends the same tradeoff to the ordinary, no-partition case, naming the physical latency floor <a href=\"/blog/cost-of-knowing-part2-dual-control-and-the-weaponized-probe/\">Dual Control and the Weaponized Probe</a> had already noted under different vocabulary. Modeled as a two-player game against another controller facing the same outage, both mutual freezing and mutual fallback are Nash equilibria, a Stag Hunt. Freezing is Pareto-better if trust holds, but fallback carries one seventh of freezing's worst-case regret under <a href=\"/blog/cost-of-knowing-part1-the-simulation-singularity/\">The Simulation Singularity</a>'s minimax criterion, and mutual fallback is also the risk-dominant equilibrium. Once that trust cannot be verified, this post's freeze recommendation stops holding."]
  ]},
  {"theme": "The Fleet, and What's Still Unverified", "c": "rose", "points": [
    [17, "The Fleet's Exact Tipping Point", "Generalized to a fleet, the same game has an exact tipping point. Under this post's illustrative payoffs, once more than exactly one in eight of a controller's counterparts is expected to fall back, falling back becomes every remaining controller's individually rational best response. That is a small threshold, well short of majority defection."],
    [18, "Fleet Composition Stays an Open Question", "Whether one controller's safety boundary composes across a fleet of many, sharing one downstream dependency, remains the open question <a href=\"/blog/cost-of-knowing-part2-dual-control-and-the-weaponized-probe/\">Dual Control and the Weaponized Probe</a> named it as. This post does not answer it, on purpose, because answering it needs a different formal object."],
    [19, "The Fix That Oscillates Instead", "A candidate fix feeds the shared Kelly price into each node's barrier as a dynamic penalty weight. It has a specific failure mode this post has already described under a different name: Johari and Tan's delay-induced instability means that price can oscillate without converging when delay is large relative to the price loop's gain. That turns the proposed fix into a periodic disturbance the barrier's calibration never accounted for."],
    [20, "Still Congruent, Just on One Axis", "A probability-only barrier is real progress over a rulebook, and it is still a form of congruence: it agrees with its calibration, correctly, right up until the one dimension, severity, it was never built to check."],
    [21, "Both Start From a Historical Prior", "Both the ensemble and the barrier must start from a historical prior on day zero, the same kind of source this series has spent three posts distrusting. What makes this different from the failure diagnosed in <a href=\"/blog/cost-of-knowing-part1-the-simulation-singularity/\">The Simulation Singularity</a> is that Cyclic Adaptive Regulation's cycle keeps generating new information to correct that prior, where a frozen simulator never did. The correction takes real cycles to arrive, though."],
    [22, "Deployed Systems Already Solve Half of This", "DAGOR, Breakwater, and Netflix's adaptive concurrency limits are running admission-control systems. Each already solves something this post's barrier does not: priority-aware shedding, a self-calibrating disturbance model, or both. What this post's barrier adds over all three is a reviewable epsilon and a magnitude bound stated in advance. What it lacks is their already-solved machinery, and a reviewer weighing the two weighs a falsifiable number against an already-running system, with neither strictly better."]
  ]}
]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**A Boundary Instead of a Rulebook**

1. A rulebook enumerates failure modes someone already imagined. A discrete-time stochastic control barrier function bounds a region instead, which is what lets a reviewer approve it once, with no need to trust every experiment it permits.
2. Definition 3's probability bound, sharpened by Freedman's inequality, is a genuine improvement over older, worst-case barrier constructions, and does not require the barrier function itself to be bounded above.
3. A real correction exists in this literature, and it is precisely scoped. Clark's 2021 zero-CBF almost-sure-safety theorem was shown false in 2023, but the flaw is specific to that theorem. It does not touch the reciprocal-CBF construction, or the weaker, {% katex() %}\epsilon > 0{% end %} probability bound, this post actually relies on.
4. This model's congestion-compounded clearing rate shows a rulebook's blind spot directly: two individually reasonable degradation rules, health-scaled and occupancy-scaled, compose into a self-sustaining lock-in neither rule alone predicts.
5. A barrier calibrated against a historical disturbance model has no calibration at all for a disturbance the historical record never produced, the same modeling tax [The Simulation Singularity](@/blog/2026-09-13/index.md) measured, recurring at the safety layer.
6. This model's {% katex() %}(C/n)^2{% end %} throughput collapse has a structural reason. Gunther's Universal Scalability Law, reduced to the case where contention is negligible next to the coherency penalty, forces throughput to fall as 1/N for any such system. It confirms only the tail exponent, and this post's specific ceiling number comes from the code. A {% katex() %}\sigma \approx 0{% end %} USL curve fit to this model's comfortable-load rate gives roughly 67 requests per second at {% katex() %}n=8{% end %}, below the 75 this post derives and verifies directly against its code.

**Probability Is Not Magnitude**

7. Probability and magnitude are different guarantees. This post's numerical comparison shows three designs, identically certified at a 5 percent chance of an excursion, whose worst observed excursion differs by nearly four orders of magnitude once severity is heavy-tailed.
8. Kishida's worst-case CVaR control barrier function is the existing, verified literature bridge from a probability bound to a magnitude bound. Corollary 1 states the combined guarantee precisely: both bounds, jointly enforced in one program.
9. Jointly enforcing both bounds has a cost. Shrinking a minimization's feasible set can only raise its optimal cost or leave it unchanged, so a fixed control-authority budget traces an achievable-region frontier between how tight {% katex() %}\epsilon{% end %} can go and how tight the severity bound can go. That is the same lower-envelope logic [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) used for its cost-over-time tradeoff, applied here to a tradeoff over safety dimensions instead.
10. A cost floor is not a feasibility guarantee. The per-step QP enforcing both bounds can lose its feasible set entirely at a highly constrained state, beyond growing more expensive. This post has not built the explicit backup policy the control-barrier-function literature uses to rule that out.
11. BBR's drain phase assumes downstream capacity is stationary across one cycle. This post's worked table finds the exact threshold at which that assumption fails. Capacity at or below 75 percent of the estimate the cycle's gains were computed against is the point where the drain phase stops paying the queue down, and below it the drain adds to the queue.

**Where the Boundary's Machinery Breaks**

12. The backlog from one such cycle does not clear itself afterward, even once the bandwidth estimate correctly adapts to the new, lower capacity. Ordinary operation at a correctly adapted estimate holds a queue steady and leaves unpaid a debt incurred before the estimate adapted.
13. The actuator-inversion gap has a candidate formal fix, not yet proved. A High-Order CBF constraint on the margin's rate of consumption as well as its current value would catch a probe phase collapsing capacity before the margin itself hits zero. The fix inherits the same stale-estimate blind spot one derivative removed and still unresolved.
14. Definition 2's ensemble, verified once against simple noise, has a tension under heavy-tailed noise between fast regime-detection and false alarms. This post's IMM table quantifies it directly: a false-alarm rate near zero under light-tailed noise rises to single digits under a heavy tail and higher still under a very heavy one. That has consequences for this post's safety filter and for any future rule that would trigger on the same signal.
15. A controller cannot even locally confirm which side of the freeze/fallback choice it is on. Fischer, Lynch, and Paterson proved a slow, live coordinator and a dead one are indistinguishable from local observation alone. Any real implementation is necessarily an unreliable failure detector in Chandra and Toueg's sense, trading false suspicions against missed detections in the same shape this post's ensemble already traded fast detection against false alarms.
16. When a shared coordination signal is lost, a single controller faces the choice Gilbert and Lynch proved is unavoidable under a partition: consistency (freeze) or availability (fall back), never both. PACELC extends the same tradeoff to the ordinary, no-partition case, naming the physical latency floor [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) had already noted under different vocabulary. Modeled as a two-player game against another controller facing the same outage, both mutual freezing and mutual fallback are Nash equilibria, a Stag Hunt. Freezing is Pareto-better if trust holds, but fallback carries one seventh of freezing's worst-case regret under the minimax criterion of [The Simulation Singularity](@/blog/2026-09-13/index.md), and mutual fallback is also the risk-dominant equilibrium. Once that trust cannot be verified, this post's freeze recommendation stops holding.

**The Fleet, and What's Still Unverified**

17. Generalized to a fleet, the same game has an exact tipping point. Under this post's illustrative payoffs, once more than exactly one in eight of a controller's counterparts is expected to fall back, falling back becomes every remaining controller's individually rational best response. That is a small threshold, well short of majority defection.
18. Whether one controller's safety boundary composes across a fleet of many, sharing one downstream dependency, remains the open question [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) named it as. This post does not answer it, on purpose, because answering it needs a different formal object.
19. A candidate fix feeds the shared Kelly price into each node's barrier as a dynamic penalty weight. It has a specific failure mode this post has already described under a different name: Johari and Tan's delay-induced instability means that price can oscillate without converging when delay is large relative to the price loop's gain. That turns the proposed fix into a periodic disturbance the barrier's calibration never accounted for.
20. A probability-only barrier is real progress over a rulebook, and it is still a form of congruence: it agrees with its calibration, correctly, right up until the one dimension, severity, it was never built to check.
21. Both the ensemble and the barrier must start from a historical prior on day zero, the same kind of source this series has spent three posts distrusting. What makes this different from the failure diagnosed in [The Simulation Singularity](@/blog/2026-09-13/index.md) is that Cyclic Adaptive Regulation's cycle keeps generating new information to correct that prior, where a frozen simulator never did. The correction takes real cycles to arrive, though.
22. DAGOR, Breakwater, and Netflix's adaptive concurrency limits are running admission-control systems. Each already solves something this post's barrier does not: priority-aware shedding, a self-calibrating disturbance model, or both. What this post's barrier adds over all three is a reviewable epsilon and a magnitude bound stated in advance. What it lacks is their already-solved machinery, and a reviewer weighing the two weighs a falsifiable number against an already-running system, with neither strictly better.

</details>

Before approving a control barrier function as the safety layer for a probe that never stops, ask two separate questions. What is the stated {% katex() %}\epsilon{% end %}, the probability of ever leaving the safe region? And what is the worst excursion the barrier's disturbance model allows for, conditional on that {% katex() %}\epsilon{% end %}-event actually happening? A barrier can report an excellent answer to the first question and an unbounded answer to the second. Under a heavy-tailed disturbance, both of those things are true at once far more often than a single clean {% katex() %}\epsilon{% end %} would suggest.

This post replaced a rulebook, congruent with whatever its author happened to imagine, with a boundary that is falsifiable against the system's actual behavior. That boundary is still congruent with one thing: the disturbance model it was calibrated against, and the one dimension, magnitude, its probability bound alone was never built to see. Corollary 1 bounds that second dimension explicitly, never letting a passing {% katex() %}\epsilon{% end %} stand in for a safety claim it was never measuring.

What remains, once probability and magnitude are both bounded and the boundary itself is drawn, is the question this series has been building toward from its first page.

<div class="pull-quote">Exploring costs less than not exploring. A probe engineered correctly costs less than one built to repeat the original mistake. A boundary drawn once costs less than review paid forever.</div>

Given all three, exactly when does the model stop being the cheaper choice and the probe become the required one? That question is still open when this post ends.

---
<sup>[1]</sup> Gunther, N.J. (2008). *A General Theory of Computational Scalability Based on Rational Functions.* arXiv:0808.1431.

<sup>[2]</sup> Rosenthal, R.W. (1973). *A class of games possessing pure-strategy Nash equilibria.* International Journal of Game Theory, 2, 65-67.

<sup>[3]</sup> Roughgarden, T. & Tardos, E. (2002). *How bad is selfish routing?* Journal of the ACM, 49(2), 236-259.

<sup>[4]</sup> Control barrier functions under stochastic noise. Cosner, R.K., Culbertson, P. & Ames, A.D. (2024). *Bounding Stochastic Safety: Leveraging Freedman's Inequality with Discrete-Time Control Barrier Functions.* IEEE Control Systems Letters, 8, 1937-1942. And Clark, A. (2021). *Control barrier functions for stochastic systems.* Automatica, 130, 109688. And So, O., Clark, A. & Fan, C. (2023). *Almost-Sure Safety Guarantees of Stochastic Zero-Control Barrier Functions Do Not Hold.* arXiv:2312.02430.

<sup>[5]</sup> Ames, A.D., Xu, X., Grizzle, J.W. & Tabuada, P. (2016-17). *Control Barrier Function Based Quadratic Programs for Safety Critical Systems.* IEEE Transactions on Automatic Control, DOI 10.1109/TAC.2016.2638961, arXiv:1609.06408.

<sup>[6]</sup> Mestres, P., Mousavi, S.S., Ong, P., Yang, L., Das, E., Burdick, J.W. & Ames, A.D. (2025). *Explicit Control Barrier Function-based Safety Filters and their Resource-Aware Computation.* arXiv:2512.10118.

<sup>[7]</sup> Basiri, A., Hochstein, L., Jones, N. & Tucker, H. (2019). *Automating Chaos Experiments in Production.* Proceedings of the 41st International Conference on Software Engineering: Software Engineering in Practice (ICSE-SEIP), arXiv:1905.04648.

<sup>[8]</sup> Schroeder, B., Wierman, A. & Harchol-Balter, M. (2006). *Open Versus Closed: A Cautionary Tale.* NSDI '06: 3rd USENIX Symposium on Networked Systems Design and Implementation, 239-252.

<sup>[9]</sup> Altshuller, G.S. (1984). *Creativity as an Exact Science: The Theory of the Solution of Inventive Problems.* Gordon and Breach.

<sup>[10]</sup> Ashby, W.R. (1956). *An Introduction to Cybernetics.* Chapman and Hall (Chapter 11, The Law of Requisite Variety).

<sup>[11]</sup> Resnick, S.I. (1997). *Heavy tail modeling and teletraffic data.* Annals of Statistics, 25(5), 1805-1869.

<sup>[12]</sup> Kishida, M. (2023-25). *A Risk-Aware Control: Integrating Worst-Case CVaR with Control Barrier Function.* arXiv:2308.14265, published as *Risk-Aware Control: Integrating Worst-Case Conditional Value-At-Risk With Control Barrier Function*, IET Control Theory & Applications, 19, e70024.

<sup>[13]</sup> Chen, Y., Jankovic, M., Santillo, M. & Ames, A.D. (2021). *Backup Control Barrier Functions: Formulation and Comparative Study.* arXiv:2104.11332.

<sup>[14]</sup> Xiao, W. & Belta, C. (2022). *High-Order Control Barrier Functions.* IEEE Transactions on Automatic Control, 67(7), 3655-3662.

<sup>[15]</sup> Impossibility results in distributed systems and the design trade-offs that follow. Gilbert, S. & Lynch, N. (2002). *Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services.* ACM SIGACT News, 33(2), 51-59. And Fischer, M.J., Lynch, N.A. & Paterson, M.S. (1985). *Impossibility of Distributed Consensus with One Faulty Process.* Journal of the ACM, 32(2), 374-382. And Chandra, T.D. & Toueg, S. (1996). *Unreliable Failure Detectors for Reliable Distributed Systems.* Journal of the ACM, 43(2), 225-267. And Abadi, D.J. (2012). *Consistency Tradeoffs in Modern Distributed Database System Design: CAP is Only Part of the Story.* IEEE Computer, 45(2), 37-42.

<sup>[16]</sup> Johari, R. & Tan, D.K.H. (2001). *End-to-end congestion control for the internet: delays and stability.* IEEE/ACM Transactions on Networking, 9(6), 818-832.

<sup>[17]</sup> Schelling, T.C. (1978). *Micromotives and Macrobehavior.* W.W. Norton & Company.

<sup>[18]</sup> Molnar, T.G., Kiss, A.K., Ames, A.D. & Orosz, G. (2023). *Safety-Critical Control with Input Delay in Dynamic Environment.* IEEE Transactions on Control Systems Technology, 31(4), 1507-1520.

<sup>[19]</sup> Overload control in production services. Zhou, H., Chen, M., Lin, Q., Wang, Y., She, X., Liu, S., Gu, R., Ooi, B.C. & Yang, J. (2018). *Overload Control for Scaling WeChat Microservices.* Proceedings of the ACM Symposium on Cloud Computing (SoCC 2018), 149-161. And Cho, I., Saeed, A., Fried, J., Park, S.J., Alizadeh, M. & Belay, A. (2020). *Overload Control for microsecond-scale RPCs with Breakwater.* 14th USENIX Symposium on Operating Systems Design and Implementation (OSDI 20). And Landau, E., Thurston, W. & Bozarth, T. (2018). *Performance Under Load.* Netflix Technology Blog, March 23.

<sup>[20]</sup> Cheng, R., Orosz, G., Murray, R.M. & Burdick, J.W. (2019). *End-to-End Safe Reinforcement Learning through Barrier Functions for Safety-Critical Continuous Control Tasks.* AAAI 2019, arXiv:1903.08792.
