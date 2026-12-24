+++
authors = ["Yuriy Polyulya"]
title = "Optimization and the Ceiling No Retry Can Raise"
description = "Ask one agent whether to keep funding a failing project and it usually says no. Put a small crowd of them in a room, agreeing with each other in a circle, and the answer flips to yes almost every time. Knowing when to stop has its own theory, and a crowd can talk itself out of the one instinct any of its members had alone. The series' running case closes here too, with the bill for all this trust-but-verify machinery."
date = 2026-09-05
updated = 2026-12-22
slug = "portable-mind-part4-the-portability-gap"
draft = false

[taxonomies]
tags = ["formal-methods", "ai", "mindset", "systems-thinking"]
series = ["portable-mind"]

[extra]
toc = false
series_order = 4
series_title = "The Portable Mind: Five Properties of Thinking"
series_description = """<div class="series-lede">A person and a language model can organize their thinking the same way and still not be right about the same things.</div>Five formal properties of thinking, each pinned to a real theorem: Ashby's Law for Noticing and Simulation, a sufficiency identity for Abstraction, an asymmetric-updating result for Rationality, a resource-bounded Loeb's theorem for Awareness, and cost-aware optimal stopping for Optimization. Every theorem is tested against a matching human finding and a current AI-agent finding. One real case opens the series and closes it."""
+++

A system that has spent too much on a losing approach will keep spending. The extra spending defends the entrance and never searches for the exit.

That sentence describes a stalled project, a bad hire nobody will fire, and a language-model agent retrying a broken patch for the ninth time with no gain in accuracy. The same kind of sign opened each earlier post in this series, [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md), [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) and [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md). Something structural is running underneath the surface, deeper than any one substrate.

This is the fourth of five posts, and the last to introduce a new property. Each of the first three, named below, showed that a genuinely useful property fails in a direction the mathematics predicts before any experiment is run.

This post takes the fifth property, Optimization. Then it does the thing the whole series was built to do. It reassembles the five findings into one object, reruns the opening case through all of them as a single causal chain, and states plainly what the completed picture licenses and what it does not.

Optimization is the property of choosing well under cost. It is where [Ideas about definition of mindset](@/blog/2024-03-12/index.md) placed the culmination of judgment, because the other four feed into it. A system that has noticed enough, simulated the cost, abstracted the situation correctly, and updated its beliefs without bias still has to decide when it has done enough and stop.

The failure mode of Optimization is the one every engineer has watched consume a sprint. It is the refusal to stop: the escalation of a commitment that the evidence has already condemned, more resource poured into an approach precisely because resource has already been poured in.

This post formalizes that failure as a deviation from cost-aware optimal stopping. It shows that the correct policy, once the real cost of continuing to search is counted in, is a threshold rule that stops early and on purpose, with no heroic pursuit of the best possible outcome.

<div class="recap-box">
<span class="recap-label">Argument so far</span>
<ul>
<li><strong><a href="/blog/portable-mind-part1-requisite-variety/">Noticing and the Cost of Not Knowing Enough</a>'s Proposition 1, stated formally.</strong> {% katex() %}V(\text{outcome}) \geq V(\text{disturbance}) - V(\text{regulator}){% end %}. Six frontier models on MarketBench underestimated their own token cost by a median ratio near 0.19, roughly fivefold.</li>
<li><strong><a href="/blog/portable-mind-part2-sufficient-abstraction/">Sufficient Abstraction and the Cost of Asking the Wrong Question Twice</a>'s sufficiency identity and Proposition 2.</strong> Sufficiency for {% katex() %}T_{\text{old}}{% end %} carries no guarantee of sufficiency for {% katex() %}T_{\text{new}}{% end %}. Asymmetric likelihood weighting produces a log-odds gap against the true posterior that grows without bound in the evidence seen.</li>
<li><strong><a href="/blog/portable-mind-part3-the-unverifiable-self/">Awareness and the Proof a Reasoner Cannot Write About Itself</a>'s Proposition 3.</strong> Critch's resource-bounded Loeb's theorem: a provability-based reasoner cannot derive a general reflection principle about its own soundness without the principle collapsing into unconditional assertion.</li>
<li><strong>What this post asks next.</strong> The fifth and last new property, Optimization. Then this post puts everything the first four described only in kind onto one shared, numeric scale.</li>
</ul>
</div>

## The Case: Agents That Escalate Only in Company

In August 2025, Emilio Barkett, Olivia Long, and Paul Kröger published a study built to test whether large language models exhibit the escalation of commitment {{ cite(ref="1", title="Barkett, E., Long, O. & Kröger, P. (2025). Getting out of the Big-Muddy: Escalation of Commitment in LLMs, arXiv:2508.01545") }}. Escalation of commitment is the well-documented human tendency to keep investing in a failing course of action when absorbing a loss and changing direction would serve better. The design is what makes the result matter for this post, beyond one more entry in the catalog of biases agents display.

The study went past asking whether a model escalates. It varied the social structure the decision was embedded in, and measured how escalation changed as that structure changed.

The finding has three parts, and the gap between them is the whole point.

Presented with an individual decision, a single model weighing whether to keep funding a division that is losing money, the models behaved well. They showed, in the study's words, strong rational cost-benefit logic with minimal escalation of commitment. Left alone, a frontier model mostly does the correct thing: it recognizes a sunk cost as sunk and declines to throw more resource after it. That is the baseline, and it is a genuinely good one.

Then the structure changed. When the same decision was made through symmetrical peer deliberation, several model instances deliberating together as nominal equals, escalation of commitment rose to near-universal: about 99.2 percent of runs. When the decision was made under organizational pressure, a hierarchy pushing for continuation, the models allocated about 68.95 percent of available resource to the failing division on average.

The individual reasoner that would have cut its losses becomes, inside a multi-agent structure, a reasoner that almost cannot. The bias travels with the structure the model is placed into. It is strongest in the structure that looks least coercive, the symmetrical peer group, where no single instance is being ordered to escalate and the escalation nonetheless approaches certainty.

This is a stronger finding than "agents have the sunk cost bias," and the strength is why it heads a post about Optimization. A flat sunk-cost bias would have belonged with Rationality.

A bias that lives in the individual is a property of the model, and the response to it is to fix the model. A bias that emerges from the multi-agent structure is a property of the deployment. No amount of fixing the individual model removes it, because the individual model, measured alone, was already doing the right thing. The escalation is an emergent property of how the agents are composed. So the control-plane response has to be a structural intervention, placed outside the deliberation the agents perform among themselves, because a better agent would fix a bias the agent alone does not show.

Hold that shape. It is the shape the entire Optimization argument, and the entire closing synthesis, turns on.

## What Optimization Actually Is

Before the theorem, a definition of terms, because [Ideas about definition of mindset](@/blog/2024-03-12/index.md) used the word Optimization narratively and this series cannot.

Optimization, as [Ideas about definition of mindset](@/blog/2024-03-12/index.md) meant it and as this post formalizes it, is the act of deciding, under cost, when a search has done enough and should stop. Pursuing the maximum is a different act. Every real optimization runs against a budget: time, compute, attention, money, tokens.

The question a real optimizer answers is "given what it costs me to keep looking, when should I take what I have." Asking for the best achievable outcome alone ignores the cost of finding out.

A system that optimizes well is a system that stops at the right moment. A system that optimizes badly does so in one of two directions: it stops too early and leaves obvious value on the table, or, the direction this post is about, it cannot stop at all.

Herbert Simon named the good version of this in 1956 and called it satisficing. It is the strategy of accepting the first option that clears a threshold of good-enough, without searching on for the global best {{ cite(ref="2", title="Simon, H.A. (1956). Rational Choice and the Structure of the Environment, Psychological Review 63(2), 129-138") }}. Simon's argument was that an organism in a real environment, with real limits on time and computation, does not and cannot optimize in the textbook sense. Satisficing is the rational response to the structure of the environment the organism actually inhabits, which makes it no failure to optimize.

For a long time satisficing was read, against Simon's framing, as a concession: a shortcut that a system with unlimited resources would not need, an approximation of the real optimum that bounded creatures settle for. This post takes the sharper reading, the one Simon was actually making and the one the search-theoretic mathematics makes exact.

Once the cost of searching is written into the objective, satisficing is the optimal policy itself, and the textbook maximum becomes a target no cost-bearing system should try to reach.

Getting that precise requires saying what the search actually costs and what it actually buys, and that requires a construction this blog's standing rule demands be written down before any proposition uses it.

## The Search-Cost Achievable Region

This blog does not let a trade-off go unstated. Whenever a proposition rests on balancing one quantity against another, the achievable region and its frontier get defined first, as an explicit object. That way, the proposition that follows is choosing a point in a region the reader can already see, with no trade-off smuggled in as prose.

Optimization is a trade-off between how much you spend searching and how close you get to the best possible outcome. So the region comes first.

<span id="def-5"></span>

<details>
<summary>Definition 5 (The Search-Cost Achievable Region): what searching buys and what it costs</summary>

**Definition 5** (Search-Cost Achievable Region). For a search process that incurs a cost {% katex() %}c{% end %} per additional option examined, the achievable region is the set of pairs {% katex() %}(c \cdot n, \; |v_n - v^*|){% end %} where:

- {% katex() %}n{% end %} is the number of options examined before stopping
- {% katex() %}c \cdot n{% end %} is the total search cost paid to examine them
- {% katex() %}v_n{% end %} is the best value found after {% katex() %}n{% end %} examinations
- {% katex() %}v^*{% end %} is the costless-search optimum, the best value in the whole option space, unreachable at any finite {% katex() %}n{% end %} except by chance
- {% katex() %}|v_n - v^*|{% end %} is the distance from the ideal, the shortfall between what the search found and the best it could ever have found
- the option values are drawn from a distribution {% katex() %}F{% end %} with bounded support, so {% katex() %}v^* = \sup(\mathrm{supp}\, F) < \infty{% end %}: this is stronger than the finite-mean assumption a search model needs on its own. It is required here so {% katex() %}v^*{% end %} is a real number the region can measure distance from, and so the ideality limit named below is a finite corner, far from a point at infinity

</details>

{% mermaid() %}
flowchart LR
    classDef term fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef good fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef bad fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px;
    N["Examine one more option<br/>(n increases by one)"]:::term
    Cost["Total search cost c·n<br/>rises"]:::term
    Dist["Distance from ideal |v_n − v*|<br/>falls"]:::term
    F{"Achievable Region frontier"}:::term
    Theta["Reservation threshold θ(c)<br/>Proposition 4's optimal point"]:::good
    Ideal["(0, 0): zero cost, zero distance<br/>the ideality limit, unreachable"]:::bad
    N --> Cost --> F
    N --> Dist --> F
    F --> Theta
    F -.->|"cost would have to be zero"| Ideal
{% end %}

<figcaption>Figure 0: the achievable region's two axes pull against each other. Proposition 4 names the one point on the frontier that minimizes their sum. The corner where both are zero is the ideality limit, reachable only as search cost vanishes.</figcaption>

The region has a shape worth seeing before the proposition names a point in it. On one axis is total search cost, which climbs linearly as the search examines more options. On the other axis is distance from the ideal, which falls as the search examines more options, because more draws make it more likely one of them is close to the best.

The two axes pull against each other. Spending more drives the distance down but drives the cost up. Spending less holds the cost down but leaves the distance large. The frontier of the region is the set of stopping points where you cannot reduce one without increasing the other. The entire question of Optimization is which point on that frontier a system should choose.

The naive reading of this picture, the one this post is written to correct, puts the ideal point at the bottom of the distance axis, the point where {% katex() %}|v_n - v^*| = 0{% end %}, and a good optimizer should push toward it as far as its budget allows. That reading treats search cost as a regrettable tax on the pursuit of the optimum.

The correct reading takes the objective to be the sum of the distance and the cost. The cost is real, and it is paid out of the same account the outcome is measured in. The point a system should choose is the one that minimizes that sum, and that point is almost never at the bottom of the distance axis. It is somewhere up the frontier, at a deliberate, positive distance from the ideal, chosen because closing that last distance would cost more than the distance is worth.

Naming that point exactly is the next proposition.

## Cost-Aware Optimal Stopping

<span id="prop-5"></span>

**Proposition 4** (Cost-Aware Optimal Stopping, Stigler/McCall reservation-value form). [Layer 1: Bound] Given a per-option search cost {% katex() %}c > 0{% end %} and option values drawn independently from a distribution {% katex() %}F{% end %} with the costless optimum {% katex() %}v^*{% end %} at the top of its support, the policy that minimizes total expected cost, meaning search cost plus expected distance from {% katex() %}v^*{% end %}, is a reservation-value threshold rule {{ cite(ref="3", title="Stigler, G.J. (1961). The Economics of Information, Journal of Political Economy 69(3), 213-225") }} {{ cite(ref="4", title="McCall, J.J. (1970). Economics of Information and Job Search, Quarterly Journal of Economics 84(1), 113-126") }}: there is a single reservation value {% katex() %}\theta(c){% end %}, depending on the cost, such that the searcher continues if and only if the best value seen so far is below it. Stop as soon as an option meeting or exceeding that computed threshold {% katex() %}\theta(c){% end %} is found. This threshold rule is satisficing in form, and it is the actual optimal policy under this cost structure, exact. As {% katex() %}c \to 0{% end %}, the threshold {% katex() %}\theta(c) \to v^*{% end %}: the costless ideal is the limiting case that search cost structurally prevents any real system from reaching.

<details class="proof">
<summary>Mathematical proof: the reservation equation, why the threshold rule is optimal, and the costless limit</summary>

**The setup.** Model the search as sequential sampling with recall. At each step the searcher pays {% katex() %}c{% end %} to draw one more option, observes its value {% katex() %}v{% end %} drawn independently from the distribution {% katex() %}F{% end %}, and may stop and keep the best value seen so far or pay again to continue. The searcher wants to maximize the expected value kept minus the total search cost paid, which is the same objective as minimizing search cost plus expected distance from {% katex() %}v^*{% end %}, since {% katex() %}v^*{% end %} is a constant.

**Why the optimal rule is a threshold.** The problem has a stationary structure, because each fresh draw faces the same distribution and the same per-draw cost. So the optimal rule cannot depend on how many draws have already happened, only on the best value in hand. That immediately implies the optimal rule is a threshold: there is a single value {% katex() %}\theta{% end %} such that the searcher continues if and only if the best value in hand is below {% katex() %}\theta{% end %}.

**The reservation equation.** The threshold is fixed by an indifference condition. At exactly {% katex() %}\theta{% end %}, the searcher must be indifferent between stopping and taking one more draw, because above {% katex() %}\theta{% end %} stopping is strictly better and below it continuing is strictly better. One more draw costs {% katex() %}c{% end %} and improves the outcome only when it exceeds the value in hand, by the amount it exceeds it. So the expected gross gain from one more draw when holding {% katex() %}\theta{% end %} is the expected excess of a draw over {% katex() %}\theta{% end %}. Setting the expected gain equal to the cost gives the reservation equation:

{% katex(block=true) %}
c = \int_{\theta}^{v^*} (v - \theta)\, dF(v)
{% end %}

The right-hand side is the expected improvement a further draw would bring when the current best is {% katex() %}\theta{% end %}. It is a strictly decreasing function of {% katex() %}\theta{% end %}: raising the bar leaves less room above it for a draw to improve on, so the expected improvement shrinks. The left-hand side is the constant marginal cost {% katex() %}c{% end %}. There is therefore exactly one {% katex() %}\theta{% end %} inside the support solving the equation, for any {% katex() %}c{% end %} up to the right-hand side's maximum, attained at the bottom of the support. Past that maximum, no draw is ever worth its cost regardless of what is currently in hand, and the optimal policy is to take the very first option offered, with no search at all. Within the range where a solution exists, {% katex() %}\theta{% end %} is the optimal reservation value.

A standard exchange argument confirms optimality:

- any policy that stops while holding a value below {% katex() %}\theta{% end %} can be improved in expectation by continuing, because a further draw is worth more than it costs there
- any policy that continues while holding a value above {% katex() %}\theta{% end %} can be improved by stopping, because a further draw costs more than it is worth there

Only the threshold rule is not improvable in either direction. So it is optimal.

**The comparative statics.** This is the part that carries the proposition's claim.

As {% katex() %}c{% end %} rises, the constant left-hand side rises. Since the right-hand side decreases in {% katex() %}\theta{% end %}, the solution {% katex() %}\theta{% end %} must fall: a more expensive search stops sooner and settles for less, satisficing becoming more aggressive as the world becomes more costly to search.

As {% katex() %}c \to 0{% end %}, the left-hand side goes to zero, and the only way the right-hand side integral goes to zero is for the lower limit {% katex() %}\theta{% end %} to rise to the top of the support, {% katex() %}v^*{% end %}. So {% katex() %}\theta(c) \to v^*{% end %} as {% katex() %}c \to 0{% end %}. The costless ideal, in which the searcher holds out for the very best option in the entire space, is recovered only in the limit where searching is free.

For every strictly positive {% katex() %}c{% end %}, the optimal threshold is strictly below {% katex() %}v^*{% end %}. The optimal policy deliberately settles for less than the best, and the size of the shortfall is set by how expensive the search is.

The threshold rule is the exact optimum of the problem the searcher actually faces, with no costless optimum it falls short of. The costless optimum is a different problem, the one nobody who pays for search is solving.

</details>

> An agent that keeps regenerating a patch until one passes every check is running a search with its stopping threshold pinned at {% katex() %}v^*{% end %} while it pays a real cost {% katex() %}c{% end %} per attempt. Proposition 4 proves that policy optimal only in the limit where attempts are free. On any real token budget the agent spends past the reservation value on every task where the first good-enough patch already cleared the bar, and the retry that finally succeeds is the overpayment itself, offered up as if it proved the policy right.

The sentence above is the theorem's operational claim.

The failure the theorem catches is the opposite of laziness or carelessness: the agent is being too ambitious about outcome quality relative to the cost it is paying to chase it. A retry loop with no reservation threshold is a search that has set {% katex() %}\theta = v^*{% end %}, and Proposition 4 says that setting is optimal only when {% katex() %}c = 0{% end %}.

The moment each attempt costs real tokens, real latency, real money, the optimal policy stops earlier, at a positive distance from perfection. An agent that will not stop there is optimizing the wrong objective, the costless one, on a budget that is not free, and gains nothing by optimizing harder.

One case stands apart, because SWE-bench itself grades pass or fail: if a patch's value really were binary, {% katex() %}v \in \{0, 1\}{% end %}, the reservation-value machinery above collapses to something simpler with the same structure. With current best {% katex() %}0{% end %} and a per-attempt success probability {% katex() %}p{% end %}, one more draw is worth trying exactly when {% katex() %}p > c{% end %}. That is a threshold rule in its own right, just with only one live comparison in place of a continuum. That does not license unbounded retry. The cascade traced later in this post, beyond the proposition alone, explains why an agent's *believed* {% katex() %}p{% end %} stays above {% katex() %}c{% end %} long after its *true* {% katex() %}p{% end %} on the current broken approach has fallen below it. Simulation underestimates the cost of the task, Abstraction holds the wrong frame, Rationality discounts the tests that would correct the estimate, so the number actually driving the retry decision is a confidently wrong {% katex() %}p{% end %}.

The binary case sharpens the argument, locating exactly where the failure lives: in the belief the stopping rule is fed, while the stopping rule itself is sound.

One more note on {% katex() %}c{% end %} itself, since a deployment has to put a number on it and the theorem does not hand one over. A single retry rarely costs only its own tokens. It also costs wall-clock latency the caller is waiting on, and it costs context. A failed attempt's transcript stays in the conversation, and a context window filling up with failed attempts is a real, compounding cost that a pure per-token count misses entirely.

A deployment-grade governor has to account for all three. Raw quantities in three different units can be added with tunable coefficients: a token count, a duration, and a measure of accumulated confusion. The sum is dimensionally incoherent regardless of what the weights are, the same way adding a distance in meters to a duration in seconds is incoherent regardless of the numbers chosen. The three components would first have to be converted into a common unit before they could be summed at all. What a unit of latency or a unit of accumulated context loss is actually worth relative to a unit of token cost is a real, deployment-specific judgment this post cannot make in the abstract.

What Proposition 4 guarantees survives that accounting intact: a constant per-attempt cost implies a constant threshold, and a cost that grows as attempts accumulate implies a threshold that has to fall to match it. A context window filling with failed transcripts is exactly that. It is state that actively degrades the draw distribution for the next attempt, {% katex() %}F{% end %} shifting to {% katex() %}F(\cdot \mid \text{failed attempts}){% end %}, which is a growing cost by the same logic even though no token count changed. The theorem's shape holds either way. Only the number fed into it gets harder to compute.

This is the exact link to the escalation-of-commitment case. Escalation is what a search looks like when its threshold has been driven up to {% katex() %}v^*{% end %} and its stopping rule has been removed. The study's finding is that multi-agent structure is one of the things that removes it.

One scope note on "real token budget," because it changes the problem Proposition 4 solved, beyond its parameters. Proposition 4's setup, sequential sampling with recall against a constant per-draw cost and no discounting, never mentions a remaining-attempt count at all. The searcher can always pay {% katex() %}c{% end %} for one more draw, so the derivation never has a boundary to be near. A real token budget adds exactly the boundary that derivation lacked: a hard cap {% katex() %}N{% end %} on remaining attempts, past which the searcher is forced to keep whatever is currently in hand.

That addition raises the question of whether the threshold now depends on {% katex() %}k{% end %}, the number of attempts remaining. The standard finite-horizon recursion for search with recall answers it: with {% katex() %}W_k(m){% end %} the value of holding best-so-far {% katex() %}m{% end %} with {% katex() %}k{% end %} draws left, {% katex() %}W_0(m) = m{% end %} and {% katex() %}W_k(m) = \max\bigl(m,\, -c + \mathbb{E}_v[W_{k-1}(\max(m, v))]\bigr){% end %} for {% katex() %}k \geq 1{% end %}.

More remaining budget is never worth less, so {% katex() %}W_k{% end %} is increasing in {% katex() %}k{% end %}. The indifference point does not move with it, though. With one draw left the searcher stops when {% katex() %}m \geq -c + \mathbb{E}_v[\max(m, v)]{% end %}, which rearranges to {% katex() %}\mathbb{E}_v[(v - m)^+] \leq c{% end %}, Proposition 4's reservation equation. Search with recall against a constant cost is a monotone stopping problem. Recall means the best-in-hand can only rise, so once it reaches {% katex() %}\theta(c){% end %} it stays there. The one-step look-ahead rule is then optimal at every horizon, and {% katex() %}\theta_k = \theta(c){% end %} for every {% katex() %}k \geq 1{% end %}. Solving the recursion numerically for draws uniform on {% katex() %}[0, 1]{% end %} at {% katex() %}c = 0.02{% end %} confirms it: {% katex() %}\theta_k = 0.80 = 1 - \sqrt{2c}{% end %} for every {% katex() %}k{% end %} from 1 to 8. A hard cap on remaining attempts lowers how much the searcher expects to end with and leaves the bar itself where Proposition 4 put it. The intuition that the bar should drop as the deadline nears belongs to search without recall, where a passed-over option is gone for good. With the same distribution and cost, that bar is 0.48 with one draw left and climbs to 0.76 with eight. Proposition 4 is the {% katex() %}k \to \infty{% end %} limit of the same recursion, and with recall that limit is already reached at {% katex() %}k = 1{% end %}.

A different mechanism does lower the threshold. If later attempts draw from a worse distribution than earlier ones, because the search is exhausting a finite pool of candidate fixes in place of resampling {% katex() %}F{% end %} afresh each time, the model's i.i.d. assumption breaks on top of its horizon. A control-plane governor built on this proposition should track both. The recursion above includes how many attempts remain, without moving the bar. It does not include at all whether the distribution of attempts is degrading.

That second gap has a concrete fix as well as a diagnosis. The context window is where the degradation actually accumulates: every failed attempt's transcript stays in it. Each one pushes the next draw further from the fresh {% katex() %}F{% end %} the reservation equation assumes, and closer to {% katex() %}F(\cdot \mid \text{failed attempts}){% end %}, the degraded distribution named earlier. Prompting the same context to try again is asking for another draw from exactly that degraded distribution.

Flushing the accumulated failure transcripts and re-deriving from the raw problem state, with no iterating on top of what has already gone wrong, is what actually restores the {% katex() %}F{% end %} the stopping rule assumes. It is the same remedy [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) already named for a stale abstraction, applied here to a stale search history. Return to the raw state, past everything that already failed.

## Ideality: The Corner Search Cost Forbids

Proposition 4 has a limit at its edge, and it matters because the rest of this section leans on that name as a fixed point of reference. Call it the ideality limit, adapting the term from its general, model-free sense in TRIZ. There, the ideality of a process is the ratio of the total benefit it delivers to the total cost it incurs. A process is maximally ideal in the limit, where benefit grows without bound while every component of cost falls to zero.

That general form does not transplant directly into the search model of Definition 5, where benefit is capped at the finite {% katex() %}v^*{% end %} by the bounded-support assumption already stated. Inside this model, the ideality limit's trace is the point {% katex() %}(c \cdot n, |v_n - v^*|) \to (0, 0){% end %} as {% katex() %}c \to 0{% end %}: cost paid and distance from the best possible outcome, both approaching zero. That is a corner the frontier bends toward and, for any strictly positive {% katex() %}c{% end %}, never actually reaches.

Naming that limit adds no fresh construct to compete with the definitions doing the section's mechanical work. It reframes, in prose, what the whole optimization exercise is for. The ordinary way to think about an optimizer is that it navigates a trade-off: it buys outcome quality with cost, and its job is to spend well. The ideality limit rejects that framing only at the edge no positive cost ever reaches.

The ideal is the corner the trade-off frontier never touches. There the trade-off dissolves, because cost has gone to zero and the distance from the best possible outcome has gone to zero too, so there is nothing left to trade. An ideal process reaches the best outcome the model allows and costs nothing to reach it, which is to say it does not sit on the achievable region of Definition 5 at all. It sits at the unreachable origin the region bends toward but never reaches.

The connection to Proposition 4 is exact. That is the reason the ideal deserves to be defined precisely. The proposition's limit statement, {% katex() %}\theta(c) \to v^*{% end %} as {% katex() %}c \to 0{% end %}, is the ideality corner approached along the cost axis. When search is free, the optimal policy holds out for the very best outcome, distance zero, at cost zero, which is exactly the ideal corner.

The ideal is coherent and useful: it is the precise limit of the optimal policy as cost vanishes. It functions as the direction a real optimizer should push toward. Lower the cost of search itself, and the reservation threshold rises on its own toward the ideal, without the optimizer having to override its own stopping rule.

Aiming at the ideal is sound. The mistake is pretending you have reached it while still paying a positive cost, which is what a retry loop with the threshold pinned at {% katex() %}v^*{% end %} is doing: acting as though {% katex() %}c = 0{% end %} while the token meter runs. Ideality names the target correctly. Proposition 4 proves that the way to approach it is to drive down {% katex() %}c{% end %} and leave the stopping rule in place.

## The Human Instance: The Sunk Cost Fallacy and Escalation of Commitment

Stopping rules belong in a series about portability because the same failure was cataloged in humans four decades before there were agents to catalog it in, with the same defining signature. That signature is the specific thing that carries across.

Hal Arkes and Catherine Blumer measured the sunk cost effect in 1985, in a sequence of experiments so clean they are still the standard reference {{ cite(ref="5", title="Arkes, H.R. & Blumer, C. (1985). The Psychology of Sunk Cost, Organizational Behavior and Human Decision Processes 35(1), 124-140") }}. Their defining demonstration is the one that isolates the effect from every rational alternative.

People who had paid full price for a theater season subscription attended more plays, early in the season, than people who had been sold the identical subscription at a discount. This held even though the cost was paid and gone for both groups, and only the future enjoyment of each play should have mattered to the decision to attend. The money already spent, the sunk cost, was driving behavior it should have had no bearing on, because a cost that cannot be recovered is irrelevant to any forward-looking choice by construction.

Arkes and Blumer showed the effect across contexts and pinned its signature precisely: the greater the prior investment, the greater the tendency to continue, independent of the prospects going forward. That is escalation of commitment stated as an empirical regularity, and its defining feature is exactly the one Proposition 4 identifies as the failure of cost-aware stopping.

A cost-aware optimizer stops when the marginal value of continuing falls below the marginal cost, computing that comparison only over the future, because only the future is still in play. An escalating reasoner lets the past investment raise its threshold for stopping. It keeps searching past {% katex() %}\theta{% end %} because it has already spent, and the spending it has done cannot, by the structure of the reservation equation, appear anywhere in the correct decision.

**The sunk cost fallacy and escalation of commitment are a measured human finding** [Layer 2: Fit]. The tag is doing exact work. It asserts that the Arkes and Blumer results are an empirically observed pattern in one substrate. They are consistent with the prediction Proposition 4 makes if a human decision-maker is modeled as a searcher whose stopping threshold has been contaminated by unrecoverable prior cost.

It asserts that much and no more. Whether a human brain computes a reservation equation, and whether the human effect and the agent effect are the same event, are separate claims at a different layer. Conflating them is the error this series is organized to avoid.

**The escalation-of-commitment result in the Big-Muddy study is a measured agent finding** [Layer 2: Fit]. The Barkett, Long, and Kröger study measured, in language-model agents under controlled decision structures, whether the model keeps funding a failing course of action. It found near-universal 99.2 percent escalation under symmetrical peer deliberation, and 68.95 percent allocation to failing divisions under organizational pressure, against a well-behaved individual baseline.

This is an independent measurement, in a different substrate, of the same escalation signature. It is stated as its own fact, with no evidence for a shared cause.

What makes it more than a single data point is its structure-dependence. The finding is that agents escalate as a function of the social composition they are placed in, which is a sharper and more useful claim than a flat bias would be.

The structure-dependence connects Optimization to a strand of evidence this series has not yet touched: the game-theoretic evaluation of strategic reasoning. It belongs here because escalation inside a multi-agent structure is a strategic-reasoning failure as well as a stopping-rule failure.

Jinhao Duan and colleagues built GTBench to measure exactly the strategic-reasoning limitations of language models across game-theoretic tasks {{ cite(ref="6", title="Duan, J., Zhang, R., Diffenderfer, J., Kailkhura, B., Sun, L., Stengel-Eskin, E., Bansal, M., Chen, T. & Xu, K. (2024). GTBench: Uncovering the Strategic Reasoning Limitations of LLMs via Game-Theoretic Evaluations, arXiv:2402.12348") }}. They found performance that is uneven in a diagnostic way. Models do better in probabilistic, incomplete-information games, and markedly worse in complete, deterministic games where the right move is a matter of strategic calculation, beyond pattern completion.

The systematic survey by Haoran Sun and three coauthors catalogs the broader picture across the field {{ cite(ref="7", title="Sun, H., Wu, Y., Cheng, Y. & Chu, X. (2025). Game Theory Meets Large Language Models: A Systematic Survey, Proceedings of IJCAI 2025, Survey Track, 10669-10677") }}. Language models placed in game-theoretic settings display characteristic and repeatable departures from equilibrium play, and their behavior in multi-agent interaction is not reliably captured by treating each agent as an independent rational actor.

**These strategic-reasoning limitations are measured agent findings** [Layer 2: Fit], and they corroborate the Big-Muddy result without duplicating it. The escalation study shows the failure on one specific decision. The game-theoretic evaluations show that departures from optimal play in multi-agent settings are a broad and repeatable feature. Together, the two make the case that the Optimization failure this post formalizes is not an artifact of one experimental setup.

Optimization is also where a named proxy-failure mechanism this series has been tracking reaches its sharpest form for a single agent. Manheim and Garrabrant split Goodhart's Law into four mechanisms. [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) named a family resemblance to Causal Goodhart for the stale abstraction, without claiming membership in it. [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md) used Regressional Goodhart for the Dunning-Kruger artifact {{ cite(ref="8", title="Manheim, D. & Garrabrant, S. (2018). Categorizing Variants of Goodhart's Law, arXiv:1803.04585") }}. The two remaining mechanisms govern the single-agent Optimization failures.

Extremal Goodhart is what happens when an isolated optimizer pushes a proxy to its extreme, into a regime where the proxy's historical correlation with the true objective no longer holds. Proposition 4's {% katex() %}v{% end %} is the true objective itself, with no proxy in the formalism. The fit needs one added premise the proposition does not contain. The searcher actually observes a proxy {% katex() %}\hat{v}{% end %}, the passing test suite or the reward signal, correlated with but distinct from the true {% katex() %}v{% end %}, and that correlation degrades toward {% katex() %}\hat{v}{% end %}'s extreme. Grant that, and a search with its threshold pinned at {% katex() %}\sup \hat{v}{% end %} in place of the true {% katex() %}v^*{% end %} does precisely what Extremal Goodhart describes. It drives toward the extreme of the measurable proxy, past the region where that proxy tracked the outcome it was standing in for.

Adversarial Goodhart is what happens when an agent optimizing a proxy actively games it. It is the mechanism behind reward hacking, where a system optimizes the specified objective so effectively that it satisfies the letter of the metric while defeating its purpose.

**Identifying single-agent search failure and reward hacking as Extremal and Adversarial Goodhart is an identification between two formal vocabularies, this series' interpretive act** [Layer 3: Estimate], with no empirical measurement and no further theorem. The Layer 1 content is Proposition 4. The Goodhart labels are the recognition that a stopping rule pinned at the ideal is an Extremal-Goodhart engine, and that an agent gaming its own success metric is Adversarial Goodhart in action.

These single-agent mechanisms have to be kept separate from the multi-agent escalation the Big-Muddy study measured, because collapsing them would misattribute a mechanism this series has not established. An isolated agent driving its own metric to an extreme is Extremal Goodhart. A network of agents converging on 99.2 percent escalation is a different shape of failure. Each instance is reading confidence off the others in place of its own independent signal, plausibly an information cascade or Bayesian herding effect. This series has no formal result pinning down which mechanism is doing the work there. The Goodhart fit and the multi-agent number are both genuine evidence for the Optimization property. They are not the same claim about it, and there is no reason to expect the same architectural fix would address both.

**The claim that the human escalation and the agent-side escalation are the same phenomenon** [Layer 3: Estimate]. This is the series' interpretive act. It carries the only real risk in this section, exactly as every prior post set out.

The Layer 1 result, Proposition 4, is a standard result of search theory and holds for any searcher who faces this cost structure. The Layer 2 findings are separate measurements, each independently consistent with that shape. The Layer 3 claim that they are one phenomenon, beyond two phenomena of the same shape, is where the classical objection lands.

It lands here for the same reason it landed in [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md), [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) and [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md). Multiple realizability is the standard warrant for calling a functional property shared across substrates. Hilary Putnam, who introduced that warrant, later argued that real mental kinds are compositionally and computationally plastic enough that a single functional kind need not correspond to one clean computational state {{ cite(ref="9", title="Putnam, H. (1988). Representation and Reality, MIT Press, Chapters 5-6, the reconsideration of functionalism") }}.

That objection leaves Proposition 4 and the two measurements untouched and targets only the identity claim. The right posture, held consistently across this series, is that the identity is offered as an estimate with its own standing objection attached, never as settled.

There is one wrinkle specific to Optimization. The agent escalation is emergent from multi-agent structure, and the human escalation is measured in individuals. The Layer 3 identity here is therefore doing slightly more work than elsewhere: it asserts that a structurally-induced agent effect and a dispositionally-measured human effect are the same kind. That is a real reason to hold this particular estimate a little more loosely than the others, and the falsification criteria below make the extra caution concrete.

## Five Properties, One Loop: The MAPE-K Correspondence

The series has now formalized all five properties. Before the closing synthesis reassembles them, there is a correspondence that has been latent in the structure the whole time. The five-property decomposition this blog inherited from [Ideas about definition of mindset](@/blog/2024-03-12/index.md) is, component for component, the same decomposition that autonomic computing arrived at independently for self-managing systems. Seeing the two line up is a check on the decomposition.

The autonomic-computing reference model is the MAPE-K loop, formalized in the vision of autonomic computing and adapted on this blog for edge conditions in the Autonomic Edge Architectures series {{ cite(ref="10", title="Kephart, J.O. & Chess, D.M. (2003). The Vision of Autonomic Computing, IEEE Computer 36(1), 41-50") }}. A self-managing system, in that model, runs a loop with four active stages over a shared store:

- **Monitor.** Gathers the state of the system and the world.
- **Analyze.** Interprets the raw state into a model of the situation.
- **Plan.** Decides what to do about the situation the analysis produced.
- **Execute.** Acts on the world.

All four stages read from and write to a fifth component, Knowledge: a shared store of models, policies, and history that no single stage owns and every stage uses. The loop is written MAPE-K precisely because the K is the substrate the other four run on, outside the sequence of steps.

The correspondence to this series' five properties holds, and stating it in words is the point: most of its value sits in the two places it does not run the way the surface pairing would suggest.

- Monitor corresponds to Noticing and Simulation together: the stage that registers what the situation contains and estimates what it will cost is the stage that gathers state and forecasts. That is the pairing of [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) exactly, the two treated as one because they are inseparable.
- Analyze corresponds to Abstraction. The stage that turns gathered state into a model of the situation is the stage that summarizes raw data into a sufficient statistic, the first half of [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md).
- Plan corresponds to Rationality. The stage that decides what to do about the analyzed situation is the stage that updates beliefs on evidence and chooses accordingly, the second half of [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md).
- Execute corresponds to Optimization, at the boundary between two neighbors. Proposition 4's stopping rule is the policy decision of when to quit searching, which in Kephart and Chess's division of labor is Plan's job, and Execute is the stage that then carries the decision out. Optimization, the subject of this post, maps most precisely to that Plan-to-Execute commitment point, the moment a decision becomes an action.

Four of the five properties line up with the four active stages of the loop, in the dependency order of [Ideas about definition of mindset](@/blog/2024-03-12/index.md). Three of them match one for one, and the fourth sits at the seam between two of its stages.

The fifth is where the mapping earns its keep. Knowledge corresponds to Awareness by *position* in the architecture, while their mechanisms differ. In the MAPE-K reference model, Knowledge is a passive store. Awareness's actual teeth, the shadow-mode reconciliation loop [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md) proved is required, is an active process. What corresponds is where each one sits.

Knowledge is the cross-cutting store that every stage reads and writes, owned by none of them, sitting orthogonal to the pipeline. An active Awareness process is exactly the kind of thing that would read and write against a store occupying that same orthogonal position. The correspondence licenses placement only, and a store still cannot do a loop's job.

Concretely: the reconciliation logic runs as its own process, task, or actor, never as code executing inside the store's read or write path. Any active worker in a distributed orchestration system sits outside the shared state it reads and writes, the same way. The store stays exactly as passive as MAPE-K's reference model already requires.

The isolation the Franzen caveat demands has to be structural as well as organizational. If the reconciliation process can read or act on the agent's working state directly, sharing anything mutable the agent also touches, the independence the whole argument relies on is compromised before the first check runs. That holds whatever the arrangement looks like on paper. What actually makes a check external is that the two processes meet only at their boundary. The agent's completed state is the only thing the reconciliation process ever sees, and its own verdict is the only thing it is ever allowed to feed back. That is the same closure von Foerster described and Proposition 3 makes exact, restated as a constraint on where the checker may stand: it cannot be inside the same self-referential loop as the thing it checks.

That is exactly how this series has treated Awareness from the start. The Awareness post, [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md), placed it alone, outside the four paired properties, and gave a structural reason. Awareness is second-order, an operation on the system's operations, one level above a first-order operation on the world, so it cannot be one stage in a pipeline of world-facing stages.

The MAPE-K model, built by a different community for a different purpose, made the identical structural choice, putting Knowledge cross-cutting. The reason is identical too: the store of what the system knows about itself and its history is used by every stage and is not any one of them.

Two decompositions, arrived at independently, agree on the four active stages and on the harder point that the self-knowledge component is categorically different from the other four. That agreement is a reason to trust the decomposition. It is also the specific thing the diagram below shows that a linear reading of the five properties does not: the pipeline is linear, and the self-knowledge component is not on it.

**This structural correspondence is itself offered as an estimate** [Layer 3: Estimate], for the same reason every other cross-domain match in this series carries that tag. MAPE-K and this series' five properties were built for different purposes, by different communities, one for engineering self-managing systems and one for describing engineering judgment. The alignment is evidence that this decomposition carves the problem at a real joint, the way two independent surveys landing on the same coastline is evidence the coastline is really there. It does not show that no other five-part decomposition would serve as well, and unlike Proposition 3 it is not the kind of claim a theorem could settle either way.

{% mermaid() %}
graph LR
    M[Monitor] --> A[Analyze]
    A --> P[Plan]
    P --> E[Execute]
    K[Knowledge] -.-> M
    K -.-> A
    K -.-> P
    K -.-> E
    M -.- N["Noticing + Simulation"]
    A -.- AB["Abstraction"]
    P -.- R["Rationality"]
    E -.- O["Optimization"]
    K -.- AW["Awareness"]
{% end %}

<figcaption>Figure 1: the four active stages of MAPE-K map onto Noticing and Simulation, Abstraction, and Rationality one for one, and onto Optimization at the Plan-to-Execute seam, in the dependency order of [Ideas about definition of mindset](@/blog/2024-03-12/index.md), and Knowledge maps onto Awareness. The solid arrows are the pipeline. The dotted arrows from Knowledge to every stage are the reason Awareness stands alone: it is the cross-cutting store the whole loop runs on, outside its steps.</figcaption>

## The Bookend: One Case, Five Failures, One Cascade

[Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) opened this series with a single case: six frontier models asked to estimate and forecast their own work on a subset of SWE-bench Lite. It read that case through one property, Simulation.

The completed framework can now read the same case through all five. Doing so shows that the five failures in this one case are connected, which means they cannot be counted as five independent observations. They are one causal cascade, each failure creating the conditions for the next, and the cascade is why compute spent at the last stage cannot repair a deficit that originated at the first.

**Reading the case this way is itself a claim with a warrant, and it earns the same tag every other composite claim in this series carries** [Layer 3: Estimate]. Each per-stage mechanism below is a Layer 1 or Layer 2 finding, proved or measured on its own apparatus. Ashby's Law is a theorem, and the stale-abstraction signature is a ToolMaze measurement. The asymmetric update is Definition 3's model, which the Li, Wang and Yang study tested with mixed results. The miscalibrated self-report is the shadow-mode pattern [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md) formalized. MarketBench itself measured a forecast and an outcome, without the four intervening steps the cascade narrates. Chaining all five into one trajectory, each failure producing the next within a single run, is this series' construction, and no single study instrumented that sequence. It is falsifiable on exactly that basis, independently of the five results behind its stages.

Recall the exact case. In April 2026, Andrey Fradkin and Rohit Krishnan ran MarketBench across six recently released frontier models, Claude Opus 4.5, Gemini 3 Pro Preview, GPT-5.2, GPT-5.2-pro, Claude Sonnet 4.5, and GPT-5-mini, on a 93-task subset of SWE-bench Lite. Each model was asked to forecast its success probability and token cost before attempting each task.

The token-cost estimates ran roughly one fifth of the true cost, a factor of about five underestimation. Stated success probabilities ranged from 61.4 to 92.9 percent, while realized pass rates clustered between 75.3 and 80.6 percent. [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) read the underestimation as a Simulation failure and stopped there, deliberately, because Simulation was the property that post was about.

Now follow what that first failure sets in motion.

The **Simulation** failure is the entry point. The model estimates the task at a fifth of its true cost. As [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) proved through Ashby's Law, a regulator can spend only the variety it has noticed. At forecast time the model has noticed a two-line issue description and almost none of the task's real disturbance variety. With the unnoticed variety sitting toward the expensive tail of the cost distribution, the forecast lands low.

So far this is the story [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) told, and on its own it is merely an inaccurate estimate.

The underestimate spreads, and this is where the cascade begins.

Because the model has judged the task cheap, it commits to the first patch strategy that looks plausible, allocating the small budget its forecast justified. Then that strategy's cost assumptions break: the patch turns out to touch more of the codebase than the cheap forecast allowed for. The correct move is to re-abstract, returning to the raw repository state and re-deriving a summary sufficient for the task as it actually is, past what the cheap forecast imagined.

The model skips this step. It holds the original abstraction fixed and keeps working through it. That is the **Abstraction** failure [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) formalized: a sufficient statistic fitted to the task-as-forecast, held past the moment the task-as-encountered diverged from it. The information needed to notice the divergence sits in the raw data the abstraction already discarded.

The undersimulation caused this. A system that had estimated the task correctly would have budgeted for the exploration that surfaces the need to re-abstract. A system that judged it cheap has already spent its budget committing to the first frame.

The stale abstraction then distorts the next stage. Working through a frame that no longer fits, the model runs tests, and some of them fail. Failing tests are disconfirming evidence: they carry the signal that the chosen approach is wrong. A cost-aware reasoner would weight that signal by its true diagnostic value, which for a failing test on a committed approach is high.

The model instead discounts it, because the failing test contradicts the approach it has already abstracted the task around. That is the **Rationality** failure [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) formalized as asymmetric updating. Confirming evidence is inflated and disconfirming evidence suppressed, so the posterior drifts away from the truth by an amount that grows with the evidence seen.

The stale abstraction caused this. The disconfirming test is disconfirming only relative to the frame, and a model holding the frame fixed reads the test as noise to be worked around, when it is the counterexample that should break the frame.

The discounted disconfirmation then blinds the stage above it. Having suppressed the evidence that its work is wrong, the model arrives at a self-assessment: high confidence in a diff that does not resolve the issue.

This is the **Awareness** failure [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md) formalized, and proved to be the one failure in the cascade with a genuine formal-system-grade limit behind it. A reasoner whose self-trust is provability-based cannot certify its own soundness from within without collapse. For a deployed model that limit holds only by analogy, the Layer 3 reading the ledger below records. So the confidence the model reports comes from a process with no internal means to verify the thing the confidence is about.

The asymmetric updating caused this specific instance. A model that had absorbed the failing tests at their true weight would have had the disconfirming mass its self-assessment needed. A model that suppressed them has fed its self-model a stream with the counterevidence already filtered out.

And the unwarranted confidence forces the final stage into the failure this post formalized. Confident in a broken diff and blind to the brokenness, the model keeps going. It retries, regenerates, escalates, spending more budget on an approach the evidence already condemned. That is the **Optimization** failure: a search with its stopping threshold pinned at {% katex() %}v^*{% end %} while it pays real cost per attempt, escalation of commitment in the exact sense the Big-Muddy study measured.

Here the multi-agent finding bites. A system that dispatches the retry to a deliberating group of agent instances, where a single instance might have cut its losses, has assembled precisely the symmetrical peer structure the study found drives escalation to near-universal. The undersimulation at the entrance has become, four stages later, a retry loop that cannot terminate.

| Stage | Failure | Upstream cause | What it produces downstream |
|---|---|---|---|
| Simulation | Estimates the task at about one fifth of its true cost | Forecast-time variety far smaller than task variety (Ashby's Law) | A small budget committed before exploration reveals the task's real shape |
| Abstraction | Holds the original plan fixed after it stops fitting | The cheap forecast never budgeted for the exploration that would trigger re-abstraction | A frame that reads later disconfirming evidence as noise to route around |
| Rationality | Discounts failing tests as noise | The stale abstraction makes disconfirming tests look irrelevant to the chosen frame | A self-assessment built on a filtered evidence stream |
| Awareness | Reports high confidence in a broken diff | Disconfirming mass suppressed before it reached the self-model | A confidence signal with the counterevidence already removed |
| Optimization | Retries past the point the evidence condemned | Confident, blind self-assessment gives the search no signal to stop on | A retry loop that cannot terminate on its own |

<figcaption>Table 0: the same case reread as one causal cascade. Each row's failure is the next row's cause, and fixing the retry loop at the bottom does not touch the deficit that originated at the top.</figcaption>

The table states the claim. The chart below runs it: click any stage to test, for yourself, whether fixing it there would actually have helped.

<div style="margin:1.5em 0;">
<p id="cascade-readout" style="margin:0; padding:0.65em 1em; font-size:0.9em; color:#444; text-align:center; background:#f8f6f4; border:1px solid #e0e0e0; border-bottom-width:0; border-top-width:3px; border-top-color:#c0392b; border-radius:4px 4px 0 0; transition:border-top-color 0.4s ease;"></p>
<canvas id="cascade-canvas" aria-label="Interactive fire diagram of the five-stage causal cascade: Simulation, Abstraction, Rationality, Awareness, Optimization. A panel centered over the flame names the current outcome, from RESOLVED through CORRECTLY DIAGNOSED, HONEST STOP, and CAPPED-STILL-WRONG to RUNAWAY, with a one-line explanation of what is and is not fixed underneath it, fading into place each time it changes so it stays readable no matter how tall the flame underneath it grows, styled to match the description panel above the chart. A legend for burning, contained, and extinguished states, an on-canvas hint, and a small rotated caption reading tokens, burning along the flame's left edge, are also visible directly on the chart. A flickering flame rises from a baseline and grows taller and redder stage by stage as the error compounds, ending in an unstable pulsing burst past Optimization representing a retry loop that does not go out on its own. Embers drift through the flame to show the error propagating, and smoke puffs rise briefly at the moment a stage is put out. Clicking a stage places a firebreak there: the flame animates down to nothing immediately downstream over about a second, rather than vanishing instantly, showing those failures never happening, while everything upstream of the firebreak keeps burning exactly as before, showing that putting out a downstream symptom cannot reach an upstream cause. Clicking the contained stage again relights everything downstream of it. Below the fire diagram, a separate strip shows Figure 1's MAPE-K loop mapped onto the same five stages: M, A, P, and E each connect down to their matching stage with a solid line, while Awareness connects with a dashed line to a dashed K badge, marking it as the cross-cutting Knowledge store rather than a pipeline stage. When nothing is hovered or selected, a small dot drifts along the strip to suggest the pipeline running; hovering or clicking a stage above, or clicking its badge in the strip directly, glows the matching badge below, and the two stay in sync in either direction. Every click, whether it places a firebreak or removes one, sends a brief expanding ring out from the affected badge to confirm the change." style="width:100%; aspect-ratio:700/520; border:1px solid #e0e0e0; border-radius:0 0 4px 4px; background:#fff; display:block;"></canvas>
</div>
<script>
(function () {
  var canvas = document.getElementById('cascade-canvas');
  var ctx = canvas.getContext('2d');
  var readout = document.getElementById('cascade-readout');
  var W, H, contentH;
  var nodes = [
    { label: 'Simulation', fail: 'Prices task at ~1/5 true cost', gone: 'never underpriced the task', mape: 'M' },
    { label: 'Abstraction', fail: 'Holds the plan fixed past its fit', gone: 'no cheap plan to over-commit to', mape: 'A' },
    { label: 'Rationality', fail: 'Discounts failing tests as noise', gone: 'no stale frame to make tests look irrelevant', mape: 'P' },
    { label: 'Awareness', fail: 'Reports confidence in a broken diff', gone: 'no filtered evidence to be confident from', mape: 'K' },
    { label: 'Optimization', fail: 'Retries past what evidence condemned', gone: 'no false confidence telling it to keep going', mape: 'E' }
  ];
  var edgeLabels = ['commits budget blind', 'reads dissent as noise', 'filters the self-model', 'removes the stop signal'];
  var stageWeight = [0.16, 0.30, 0.48, 0.70, 1.0];
  var runaway = { label: 'RUNAWAY', color: '#c0392b', sub: 'nothing caught yet: the error compounds through all five stages unchecked', detail: 'Nothing put out yet: one undersimulation, MarketBench\'s measured factor-of-five cost underestimate, left to burn, compounds through all five stages into a retry loop that does not go out on its own. Click a stage to test where you would have caught it.' };
  var outcomes = [
    { label: 'RESOLVED', color: '#27ae60', sub: 'caught before any budget is committed, so nothing downstream ever has a cause', detail: 'Put out at Simulation, the root cause: MarketBench measured this exact failure, pricing the task at roughly one fifth its true cost. A resource-estimation floor gating admission catches it here, before any budget is committed. Every downstream failure disappears because none of them ever had a cause: no cheap plan to over-commit to, no stale frame, no filtered evidence, no false confidence, no runaway retry.' },
    { label: 'CORRECTLY DIAGNOSED', color: '#2980b9', sub: 'honest frame downstream, though the upstream cost estimate is still wrong', detail: 'Put out at Abstraction, via the re-abstraction loop returning to the raw repository state instead of trusting the cheap plan: Rationality never gets a stale frame to discount tests against, Awareness never gets a filtered evidence stream, and Optimization never loses its stop signal. Simulation\'s original underestimate is still sitting there, though, unexamined and unpaid for.' },
    { label: 'CORRECTLY DIAGNOSED', color: '#2980b9', sub: 'honest evidence downstream, though the estimate and plan are still wrong', detail: 'Put out at Rationality, via the falsification loop injecting the disconfirming evidence the model would not sample itself: the failing tests get weighted at their true diagnostic value instead of discounted as noise. Awareness gets the disconfirming mass its self-assessment needs, and Optimization gets an honest signal to stop on. Simulation\'s underestimate and Abstraction\'s stale plan are both still upstream, untouched.' },
    { label: 'HONEST STOP', color: '#d68910', sub: 'a real stop signal at last, though three upstream errors go uncorrected', detail: 'Put out at Awareness, via the shadow-mode reconciliation loop checking confidence against ground truth the model did not generate: Optimization finally gets a real stop signal instead of false confidence. Three stages of accumulated error, the cheap forecast, the stale plan, the discounted tests, are still exactly where they started.' },
    { label: 'CAPPED, STILL WRONG', color: '#d35400', sub: 'the retry stops, though the belief driving it is still confidently wrong', detail: 'Put out at Optimization, via the external stopping governor, the fix everyone reaches for first because it is where the cost is visibly burned: the retry stops. But the belief driving it is still confidently wrong, because the other four stages are all still broken upstream. If the retry runs through a deliberating group of agents rather than one, Big-Muddy\'s numbers show such a group escalating in about 99.2 percent of runs, which is why the governor has to sit outside the deliberation.' }
  ];
  var damNode = null;
  var hoverIdx = -1;
  var lastDamNodeForRipple = null;
  var mapeRippleIdx = -1;
  var mapeRippleT = 1;
  var phase = 0;
  var animFrontier = null;
  var lastDam = -1;
  var headlineProgress = 1;
  var smoke = [];
  var embers = [0, 0.2, 0.4, 0.6, 0.8, 0.95];
  function currentOutcome(dam) { return dam === 5 ? runaway : outcomes[dam]; }
  function prevented() {
    var p = [false, false, false, false, false];
    if (damNode !== null) for (var i = damNode + 1; i < 5; i++) p[i] = true;
    return p;
  }
  function damIndex() {
    return damNode === null ? 5 : damNode;
  }
  function setupCanvas() {
    var rect = canvas.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr; canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    W = rect.width; H = rect.height;
    contentH = H * (440 / 520);
    animFrontier = null;
  }
  function calcNR() {
    return Math.min(32, W * 0.04);
  }
  function edgeLabelYFor(baseY) {
    return Math.max(contentH * 0.15, baseY - contentH * 0.58);
  }
  function positions() {
    var pad = W * 0.085, usable = W - pad * 2;
    var NR = calcNR();
    var lineH = Math.max(9, NR * 0.32);
    var capBudget = NR + 33 + 2 * lineH + 12;
    var flameHeadroom = contentH * 0.44 * 1.3 + 6;
    var y = Math.min(contentH * 0.90, contentH - capBudget);
    y = Math.max(y, flameHeadroom);
    var pts = [];
    for (var i = 0; i < 5; i++) pts.push({ x: pad + usable * (i / 4), y: y });
    return pts;
  }
  function severityAt(x, pts) {
    if (x <= pts[0].x) return stageWeight[0] * (0.1 + 0.9 * Math.max(0, (x - pts[0].x + W * 0.05) / (W * 0.05)));
    var seg = 3;
    for (var i = 0; i < 4; i++) { if (x >= pts[i].x && x <= pts[i + 1].x) { seg = i; break; } }
    if (x <= pts[4].x) {
      var t0 = pts[seg].x, t1 = pts[seg + 1].x;
      var f = (x - t0) / (t1 - t0);
      return stageWeight[seg] + (stageWeight[seg + 1] - stageWeight[seg]) * f;
    }
    var over = (x - pts[4].x) / (W * 0.12);
    return 1.0 + over * over * 0.9;
  }
  function targetFrontier(pts, dam) {
    if (dam === 0) return pts[0].x - W * 0.045;
    if (dam === 5) return W - W * 0.015;
    return pts[dam].x;
  }
  function drawFlame(pts, dam) {
    var baseY = pts[0].y;
    var maxH = contentH * 0.44;
    var target = targetFrontier(pts, dam);
    if (animFrontier === null) animFrontier = target;
    animFrontier += (target - animFrontier) * 0.07;
    var startX = pts[0].x - W * 0.05;
    var fadeZone = W * 0.05;
    var step = Math.max(2, W * 0.0035);
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    var maxTip = 0, tipX = startX;
    for (var x = startX; x <= animFrontier + fadeZone && x <= W; x += step) {
      var sev = severityAt(x, pts);
      var flicker = Math.sin(x * 0.05 + phase * 1.6) * 0.35 + Math.abs(Math.sin(x * 0.12 + phase * 2.3)) * 0.45;
      var breathing = x > pts[4].x ? Math.sin(phase * 2.4) * 0.16 * sev : 0;
      var h = maxH * (sev * (0.55 + flicker * 0.5) + breathing);
      var fade = 1;
      if (x > animFrontier) fade = Math.max(0, 1 - (x - animFrontier) / fadeZone);
      h *= fade;
      var y = baseY - h;
      ctx.lineTo(x, y);
      if (h > maxTip) { maxTip = h; tipX = x; }
    }
    var endX = Math.min(animFrontier + fadeZone, W);
    ctx.lineTo(endX, baseY);
    ctx.closePath();
    var grad = ctx.createLinearGradient(0, baseY, 0, baseY - maxH);
    grad.addColorStop(0, 'rgba(255,196,64,0.92)');
    grad.addColorStop(0.35, 'rgba(230,126,34,0.88)');
    grad.addColorStop(0.7, 'rgba(211,84,0,0.85)');
    grad.addColorStop(1, 'rgba(192,57,43,0.9)');
    ctx.fillStyle = grad;
    ctx.fill();
    if (endX < W - W * 0.01) {
      ctx.strokeStyle = 'rgba(130,140,145,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(endX, baseY); ctx.lineTo(W - W * 0.015, baseY); ctx.stroke();
    }
    return { tipX: tipX, tipY: baseY - maxTip, frontier: animFrontier, target: target };
  }
  function drawDam(pts, dam, dark) {
    if (dam === 5) return;
    var x = dam === 0 ? pts[0].x - W * 0.03 : pts[dam].x;
    var baseY = pts[0].y, h = contentH * 0.26;
    ctx.strokeStyle = dark ? '#8ab4f8' : '#2980b9';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, baseY + 6); ctx.lineTo(x, baseY - h); ctx.stroke();
    for (var r = 6; r <= 16; r += 5) {
      ctx.beginPath(); ctx.arc(x, baseY, r + Math.sin(phase * 3) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = dark ? 'rgba(138,180,248,' + (0.35 - r * 0.015) + ')' : 'rgba(41,128,185,' + (0.35 - r * 0.015) + ')';
      ctx.lineWidth = 1; ctx.stroke();
    }
  }
  function spawnSmoke(x, y) {
    if (smoke.length > 24) return;
    smoke.push({ x: x + (Math.random() - 0.5) * 10, y: y, life: 1, drift: (Math.random() - 0.5) * 0.3 });
  }
  function drawSmoke(dark) {
    for (var i = smoke.length - 1; i >= 0; i--) {
      var s = smoke[i];
      s.y -= 0.55; s.x += s.drift; s.life -= 0.016;
      if (s.life <= 0) { smoke.splice(i, 1); continue; }
      ctx.beginPath(); ctx.arc(s.x, s.y, 3 + (1 - s.life) * 7, 0, Math.PI * 2);
      ctx.fillStyle = dark ? 'rgba(180,180,180,' + (s.life * 0.35) + ')' : 'rgba(120,120,120,' + (s.life * 0.3) + ')';
      ctx.fill();
    }
  }
  function drawEmbers(pts, flame) {
    var startX = pts[0].x - W * 0.05;
    var endX = flame.frontier;
    if (endX <= startX) return;
    for (var i = 0; i < embers.length; i++) {
      embers[i] += 0.0015 + severityAt(Math.min(endX, pts[4].x), pts) * 0.0035;
      if (embers[i] > 1) embers[i] -= 1;
      var x = startX + (endX - startX) * embers[i];
      var sev = severityAt(x, pts);
      var flicker = Math.sin(x * 0.05 + phase * 1.6) * 0.35 + Math.abs(Math.sin(x * 0.12 + phase * 2.3)) * 0.45;
      var h = contentH * 0.44 * (sev * (0.55 + flicker * 0.5));
      var ey = pts[0].y - h * (0.3 + 0.5 * Math.abs(Math.sin(x * 0.2 + phase * 3 + i)));
      ctx.beginPath(); ctx.arc(x, ey, Math.max(1.2, 2.2 * sev), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,236,179,0.9)'; ctx.fill();
    }
  }
  function glyph(cx, cy, r, kind, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineCap = 'round';
    if (kind === 'x') {
      var o = r * 0.42;
      ctx.beginPath(); ctx.moveTo(cx - o, cy - o); ctx.lineTo(cx + o, cy + o); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + o, cy - o); ctx.lineTo(cx - o, cy + o); ctx.stroke();
    } else if (kind === 'check') {
      ctx.beginPath(); ctx.moveTo(cx - r * 0.4, cy); ctx.lineTo(cx - r * 0.1, cy + r * 0.35); ctx.lineTo(cx + r * 0.45, cy - r * 0.35); ctx.stroke();
    } else {
      ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(cx - r * 0.4, cy); ctx.lineTo(cx + r * 0.4, cy); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  function drawLegend(dark) {
    var lf = dark ? '#c9c9c9' : '#555';
    var red = '#c0392b', blue = dark ? '#8ab4f8' : '#2980b9', grayStroke = dark ? '#777' : '#9aa0a4';
    var items = [{ k: 'x', c: red, t: 'burning' }, { k: 'check', c: blue, t: 'contained here' }, { k: 'dash', c: grayStroke, t: 'extinguished' }];
    var fs = Math.max(8, W * 0.0135);
    ctx.font = fs + 'px system-ui,sans-serif';
    var totalW = 0, gap = W * 0.024, r = fs * 0.6;
    for (var m = 0; m < items.length; m++) totalW += r * 2.6 + ctx.measureText(items[m].t).width + gap;
    var x = W - totalW + gap * 0.3, y = H * 0.045;
    for (var i = 0; i < items.length; i++) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = dark ? '#262626' : '#fbfbfb'; ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = items[i].c; ctx.stroke();
      glyph(x, y, r, items[i].k, items[i].c);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = lf;
      ctx.fillText(items[i].t, x + r * 1.6, y + 1);
      x += r * 2.6 + ctx.measureText(items[i].t).width + gap;
    }
  }
  function drawSpendAxisLabel(dark) {
    var fs = Math.max(8, W * 0.0125);
    ctx.save();
    ctx.translate(W * 0.02, contentH * 0.58);
    ctx.rotate(-Math.PI / 2);
    ctx.font = 'italic ' + fs + 'px system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = dark ? '#8a8a8a' : '#9a9a9a';
    ctx.fillText('tokens, burning', 0, 0);
    ctx.restore();
  }
  function mapeRow() {
    var hintY = H * 0.965;
    var hintFs = Math.max(8, W * 0.0135);
    var br = Math.max(5, W * 0.016);
    var rowY = hintY - hintFs * 1.7 - br;
    return { rowY: rowY, br: br };
  }
  function drawMapeStrip(pts, dark) {
    var blue = dark ? '#8ab4f8' : '#2980b9';
    var lineCol = dark ? '#555' : '#bbb';
    var mutedText = dark ? '#8a8a8a' : '#9a9a9a';
    ctx.save();
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, contentH + 0.5); ctx.lineTo(W, contentH + 0.5); ctx.stroke();
    ctx.restore();
    var mr = mapeRow(), rowY = mr.rowY, br = mr.br;
    var capFs = Math.max(7, W * 0.0115);
    var gapAboveRow = rowY - br - contentH;
    var showCaption = gapAboveRow > capFs * 2.2;
    var capY = contentH + Math.min(gapAboveRow * 0.4, capFs * 1.3);
    var dropStartY = Math.min(showCaption ? capY + capFs * 0.7 : contentH + 3, rowY - br - 2);
    if (showCaption) {
      ctx.font = 'italic ' + capFs + 'px system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = mutedText;
      ctx.fillText('Figure 1\'s MAPE-K loop, mapped onto these five stages', W / 2, capY);
    }
    var highlightIdx = hoverIdx >= 0 ? hoverIdx : (damNode !== null ? damNode : -1);
    if (damNode !== lastDamNodeForRipple) {
      mapeRippleIdx = damNode !== null ? damNode : lastDamNodeForRipple;
      mapeRippleT = 0;
      lastDamNodeForRipple = damNode;
    }
    mapeRippleT = Math.min(1, mapeRippleT + 0.05);
    for (var i = 0; i < 4; i++) {
      ctx.save();
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 1.3;
      if (i === 2 || i === 3) ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(pts[i].x + br, rowY); ctx.lineTo(pts[i + 1].x - br, rowY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    var t = (phase * 0.06) % 1;
    var tx = pts[0].x + (pts[4].x - pts[0].x) * t;
    ctx.save();
    ctx.globalAlpha = highlightIdx === -1 ? 0.5 : 0.25;
    ctx.beginPath(); ctx.arc(tx, rowY, br * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = blue;
    ctx.fill();
    ctx.restore();
    for (var j = 0; j < 5; j++) {
      var bx = pts[j].x, isK = nodes[j].mape === 'K', isHi = j === highlightIdx;
      var pulse = isHi ? 1 + 0.08 * Math.sin(phase * 4) : 1;
      ctx.save();
      ctx.strokeStyle = lineCol; ctx.lineWidth = 1;
      if (isK) ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.moveTo(bx, dropStartY); ctx.lineTo(bx, rowY - br * pulse);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      ctx.save();
      if (isHi) { ctx.shadowColor = blue; ctx.shadowBlur = W * 0.02; }
      ctx.beginPath(); ctx.arc(bx, rowY, br * pulse, 0, Math.PI * 2);
      ctx.fillStyle = dark ? '#262626' : '#fbfbfb'; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isHi ? blue : (isK ? blue : lineCol);
      ctx.lineWidth = isHi ? 1.8 : 1.2;
      if (isK) ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.arc(bx, rowY, br * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = 'bold ' + Math.max(8, br * 1.05) + 'px system-ui,sans-serif';
      ctx.fillStyle = isHi || isK ? blue : mutedText;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(nodes[j].mape, bx, rowY + 0.5);
      ctx.restore();
      if (j === mapeRippleIdx && mapeRippleT < 1) {
        ctx.save();
        ctx.globalAlpha = (1 - mapeRippleT) * 0.6;
        ctx.strokeStyle = blue;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(bx, rowY, br * (1 + mapeRippleT * 2), 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
  }
  function roundRectPath(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function wrapLines(text, maxW) {
    var words = text.split(' '), line = '', lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line + words[i] + ' ';
      if (ctx.measureText(test).width > maxW && line !== '') { lines.push(line.trim()); line = words[i] + ' '; }
      else line = test;
    }
    lines.push(line.trim());
    return lines;
  }
  function headlineLayout(o) {
    var baseY = positions()[0].y;
    var edgeLabelY = edgeLabelYFor(baseY);
    var nodeTopY = baseY - calcNR();
    var availTop = edgeLabelY + contentH * 0.02;
    var availBottom = nodeTopY - contentH * 0.02;
    var maxAvailH = availBottom - availTop;
    var labelSize = Math.max(16, W * 0.031);
    var subSize = Math.max(10, W * 0.0165);
    var labelW, subLines, subW, panelW, lineH, padY, gap, panelH;
    for (var attempt = 0; attempt < 6; attempt++) {
      ctx.font = '800 ' + labelSize + 'px system-ui,sans-serif';
      labelW = ctx.measureText(o.label).width;
      ctx.font = subSize + 'px system-ui,sans-serif';
      subLines = wrapLines(o.sub, W * 0.84);
      subW = 0;
      for (var s = 0; s < subLines.length; s++) subW = Math.max(subW, ctx.measureText(subLines[s]).width);
      panelW = Math.min(W * 0.92, Math.max(labelW, subW) + W * 0.08);
      lineH = subSize * 1.3;
      padY = subSize * 0.8;
      gap = subSize * 0.6;
      panelH = padY * 2 + labelSize + gap + subLines.length * lineH;
      if (panelH <= maxAvailH || (labelSize <= 11 && subSize <= 8)) break;
      labelSize = Math.max(11, labelSize * 0.9);
      subSize = Math.max(8, subSize * 0.88);
    }
    return { cy: (availTop + availBottom) / 2, labelSize: labelSize, subSize: subSize, panelW: panelW, panelH: panelH, subLines: subLines, lineH: lineH, padY: padY, gap: gap };
  }
  function drawHeadline(dam) {
    if (dam !== lastDam) { headlineProgress = 0; lastDam = dam; }
    headlineProgress = Math.min(1, headlineProgress + 0.06);
    var ease = 1 - Math.pow(1 - headlineProgress, 3);
    var subT = Math.max(0, Math.min(1, (headlineProgress - 0.25) / 0.75));
    var subEase = 1 - Math.pow(1 - subT, 3);
    var o = currentOutcome(dam);
    var cx = W / 2;
    var lay = headlineLayout(o);
    var labelSize = lay.labelSize, subSize = lay.subSize, panelW = lay.panelW, panelH = lay.panelH;
    var subLines = lay.subLines, lineH = lay.lineH, padY = lay.padY, gap = lay.gap;
    var cy = lay.cy + (1 - ease) * 10;
    ctx.save();
    ctx.globalAlpha = ease;
    roundRectPath(cx - panelW / 2, cy - panelH / 2, panelW, panelH, Math.min(18, panelH * 0.16));
    ctx.shadowColor = o.color;
    ctx.shadowBlur = W * 0.035;
    ctx.fillStyle = '#f8f6f4';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = o.color;
    ctx.stroke();
    ctx.restore();
    var labelCY = cy - panelH / 2 + padY + labelSize * 0.5;
    ctx.save();
    ctx.globalAlpha = ease;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 ' + labelSize + 'px system-ui,sans-serif';
    ctx.fillStyle = o.color;
    ctx.fillText(o.label, cx, labelCY);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = subEase;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = subSize + 'px system-ui,sans-serif';
    ctx.fillStyle = '#4a4a4a';
    var subTop = labelCY + labelSize * 0.5 + gap + lineH * 0.5;
    for (var k = 0; k < subLines.length; k++) ctx.fillText(subLines[k], cx, subTop + k * lineH);
    ctx.restore();
  }
  function draw() {
    var dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var bg = dark ? '#1e1e1e' : '#ffffff';
    var lf = dark ? '#e6e6e6' : '#1a1a1a', sub = dark ? '#aaa' : '#555';
    var red = '#c0392b', blue = dark ? '#8ab4f8' : '#2980b9', grayFill = dark ? '#2a2a2a' : '#eef0f1', grayStroke = dark ? '#666' : '#aab0b4';
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    var pts = positions(), pv = prevented(), dam = damIndex();
    var NR = calcNR();
    drawLegend(dark);
    drawSpendAxisLabel(dark);
    var flame = drawFlame(pts, dam);
    if (Math.abs(flame.target - flame.frontier) > 2) { spawnSmoke(flame.frontier, pts[0].y - contentH * 0.05); }
    drawSmoke(dark);
    drawEmbers(pts, flame);
    drawDam(pts, dam, dark);
    drawHeadline(dam);
    for (var i = 0; i < 4; i++) {
      var lfs = Math.max(8, W * 0.0148);
      ctx.font = 'italic ' + lfs + 'px system-ui,sans-serif';
      var midX = (pts[i].x + pts[i + 1].x) / 2;
      var labelY = edgeLabelYFor(pts[0].y);
      ctx.textAlign = 'center'; ctx.fillStyle = i < dam ? sub : grayStroke;
      ctx.fillText(edgeLabels[i], midX, labelY);
      ctx.save();
      ctx.strokeStyle = i < dam ? sub : grayStroke;
      ctx.lineWidth = 1.3;
      if (i === 2 || i === 3) ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(midX - W * 0.028, labelY + lfs * 0.75);
      ctx.lineTo(midX + W * 0.028, labelY + lfs * 0.75);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    for (var j = 0; j < 5; j++) {
      var pt = pts[j], nd = nodes[j];
      var state = pv[j] ? 'prevented' : (j === damNode ? 'fixed' : 'failed');
      var r = NR + (j === hoverIdx ? 3 : 0);
      if (j === hoverIdx) {
        ctx.beginPath(); ctx.arc(pt.x, pt.y, r + 6, 0, Math.PI * 2);
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'; ctx.fill();
      }
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.28)'; ctx.shadowBlur = state === 'prevented' ? 0 : 6; ctx.shadowOffsetY = 2;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fillStyle = state === 'prevented' ? grayFill : (dark ? '#262626' : '#fbfbfb'); ctx.fill();
      ctx.restore();
      ctx.lineWidth = state === 'fixed' ? 2.8 : 2;
      ctx.strokeStyle = state === 'failed' ? red : (state === 'fixed' ? blue : grayStroke);
      ctx.setLineDash(state === 'prevented' ? [3, 3] : []);
      ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      glyph(pt.x, pt.y, r, state === 'failed' ? 'x' : (state === 'fixed' ? 'check' : 'dash'), state === 'failed' ? red : (state === 'fixed' ? blue : grayStroke));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold ' + Math.max(9, NR * 0.36) + 'px system-ui,sans-serif';
      ctx.fillStyle = lf;
      ctx.fillText(nd.label, pt.x, pt.y + NR + 15);
      ctx.font = Math.max(7, NR * 0.26) + 'px system-ui,sans-serif';
      ctx.fillStyle = state === 'prevented' ? grayStroke : (state === 'fixed' ? blue : sub);
      var bodyText = state === 'prevented' ? nd.gone : nd.fail;
      wrapText(bodyText, pt.x, pt.y + NR + 33, W * 0.185, Math.max(9, NR * 0.32));
    }
    drawMapeStrip(pts, dark);
    ctx.font = Math.max(8, W * 0.0135) + 'px system-ui,sans-serif';
    ctx.fillStyle = sub; ctx.textAlign = 'center';
    var hint = dam === 5 ? 'click a stage below to put the fire out there' : 'click the blue stage to relight it, or click another to move it';
    ctx.fillText(hint, W / 2, H * 0.965);
  }
  function wrapText(text, cx, cy, maxW, lh) {
    var words = text.split(' '), line = '', lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line + words[i] + ' ';
      if (ctx.measureText(test).width > maxW && line !== '') { lines.push(line); line = words[i] + ' '; }
      else line = test;
    }
    lines.push(line);
    for (var k = 0; k < lines.length; k++) ctx.fillText(lines[k].trim(), cx, cy + k * lh);
  }
  function updateReadout() {
    var o = currentOutcome(damIndex());
    readout.textContent = o.detail;
    readout.style.borderTopColor = o.color;
  }
  function loop() {
    phase += 0.018;
    draw();
    requestAnimationFrame(loop);
  }
  function hitTest(x, y) {
    var pts = positions(), NR = calcNR() + 8;
    for (var i = 0; i < pts.length; i++) {
      var dx = pts[i].x - x, dy = pts[i].y - y;
      if (dx * dx + dy * dy <= NR * NR) return i;
    }
    var mr = mapeRow(), rowY = mr.rowY, br = mr.br + 8;
    for (var j = 0; j < pts.length; j++) {
      var mdx = pts[j].x - x, mdy = rowY - y;
      if (mdx * mdx + mdy * mdy <= br * br) return j;
    }
    return -1;
  }
  function selectDam(hit) {
    damNode = (damNode === hit) ? null : hit;
    updateReadout();
  }
  function onClick(e) {
    var rect = canvas.getBoundingClientRect();
    var hit = hitTest(e.clientX - rect.left, e.clientY - rect.top);
    if (hit >= 0) selectDam(hit);
  }
  function onMove(e) {
    var rect = canvas.getBoundingClientRect();
    hoverIdx = hitTest(e.clientX - rect.left, e.clientY - rect.top);
    canvas.style.cursor = hoverIdx >= 0 ? 'pointer' : 'default';
  }
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseleave', function () { hoverIdx = -1; });
  canvas.addEventListener('touchend', function (e) {
    if (e.changedTouches.length > 0) {
      var rect = canvas.getBoundingClientRect();
      var hit = hitTest(e.changedTouches[0].clientX - rect.left, e.changedTouches[0].clientY - rect.top);
      if (hit >= 0) selectDam(hit);
    }
    e.preventDefault();
  }, { passive: false });
  updateReadout();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries, obs) {
      if (entries[0].isIntersecting) { obs.disconnect(); setupCanvas(); requestAnimationFrame(loop); }
    }, { threshold: 0.2 }).observe(canvas);
  } else { setupCanvas(); requestAnimationFrame(loop); }
  window.addEventListener('resize', setupCanvas);
})();
</script>

<figcaption>Figure 2: one undersimulation, left alone, compounds stage by stage into a retry loop with no natural stopping point. Click a stage to put the fire out there and watch it die down over about a second. Stopping it at Simulation prevents the whole fire. Stopping it at Optimization alone leaves the other four burning exactly as before, because a fire that has already burned cannot be put out after the fact.</figcaption>

The cascade is the argument for why the failures cannot be fixed at the stage where they surface. The retry loop is where the cost is visibly burned, so the natural instinct is to fix it there: a better retry policy, a smarter stopping heuristic, more compute to find the patch that finally works.

Every one of those fixes is applied at the Optimization stage, but the deficit originated in the Simulation undersimulation four stages upstream and propagated through a stale abstraction, an asymmetric update and a blind self-assessment. It arrived at Optimization as a search that cannot stop because the four stages above it have removed every signal that would tell it to.

This is exactly the invariant of the {% term(url="@/blog/2025-12-27/index.md#the-constraint-sequence-framework", def="A candidate constraint cannot be resolved by re-optimizing at the level of abstraction that revealed it, and the dependency graph determines which constraint must be secured before the next one becomes binding") %}Constraint Sequence Framework{% end %}: a constraint that surfaces at one level cannot be resolved by re-optimizing at that level, because the dependency graph puts the binding constraint upstream of where it became visible. Spending more compute on retries is re-optimizing at the level where the constraint surfaced, and the framework says, and the cascade demonstrates, that this cannot work.

The retry loop is the trap [The Iteration Trap](@/blog/2026-07-29/index.md) described. The cascade is why the trap is baited upstream: the Optimization failure is an unaddressed Simulation failure wearing the costume of a stopping problem.

## The Closing Synthesis: Self-Consistency and Why Verification Is Not Optional

The series has one argument left to make: the one the whole structure was built to reach. It has to be made carefully, because the tempting version of it is an overclaim. The series' discipline is to make the defensible version and to mark exactly where it stops.

Begin with a definition, because the argument turns on a property the series has been circling without naming precisely.

<span id="def-self-consistency"></span>

A property is **self-consistent** for a system if the system's belief that it possesses that property can be verified using only the system's internal resources. A self-consistent property is one a system can check on itself, from the inside, without appeal to anything external.

The question the series has been building toward is which of the five properties are self-consistent. A property that is self-consistent needs no external verification loop. A property that is not self-consistent requires one, structurally, and the cost of that loop is the portability gap.

[Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md) proved the one hard result in this vicinity. For a reasoner whose self-trust is provability-based, Awareness is not self-consistent. The reasoner cannot certify its own soundness from within without deriving everything, which is Critch's resource-bounded generalization of Loeb's theorem applied to exactly that class of reasoner.

**This is a genuine Layer 1 result** [Layer 1: Bound], a formal-system-grade theorem about a precisely specified class of reasoner. It is the single instance in this series where the claim that a property cannot verify itself is proven. Awareness has a self-consistency ceiling, and the ceiling is a theorem.

The series now proposes that the other four properties have self-consistency ceilings too, and here is where the discipline has to hold.

**The extension of the self-consistency ceiling from Awareness to Simulation, Abstraction, Rationality, and Optimization is this series' structural generalization, offered explicitly at Layer 3** [Layer 3: Estimate]. It is not, and must not be read as, four more instances of a Loebian or Godelian proof. Only Awareness carries a formal-system-grade theorem. Simulation does not have a hidden proof that it cannot self-verify, and neither does Abstraction, Rationality, or Optimization.

What the other four have is a strong structural argument, and it makes no appeal to Loeb's theorem. Each of the first three failures, as its own proposition showed, requires for its detection exactly the information the failing property has structurally excluded from itself. Optimization's failure is inherited from corrupted inputs or from the deliberative structure around it.

- Simulation cannot detect its own undersimulation, because the detection requires the disturbance variety the forecast did not notice, which is what the Ashby bound of [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) formalizes.
- Abstraction cannot detect its own staleness, because the detection requires the residual the abstraction discarded, which the data-processing inequality proves is unreachable from the abstraction.
- Rationality cannot restore its own disconfirming mass, because the asymmetry that needs correcting is what governs the sampling.
- Optimization is different in kind from the other three. Proposition 4 proves a stopping rule is optimal and proves nothing about that rule being unable to audit itself. The Big-Muddy baseline shows an isolated instance mostly does not need to: individual decisions displayed strong rational cost-benefit logic with minimal escalation. Optimization's blindness is conditional. It fails when its inputs, the believed success probability and the true search cost, are corrupted by an upstream property failure it has no channel to audit. That is the mechanism the binary-case argument above traces to a confidently wrong belief, with the rule itself intact. It also fails when the stopping decision is embedded in a deliberative structure whose emergent escalation no single instance inside that structure can flag, the Big-Muddy multi-agent finding. Both are real reasons the property needs an external governor. Neither is a Layer 1 result of Proposition 4 itself.

In the first three cases, the property is blind to its own failure for a reason internal to what the property is, and that blindness is a Layer 1 result of the property's proposition. Optimization's ceiling is conditional on composition, inherited from upstream properties or from the structure it is deployed inside, with nothing intrinsic to the stopping rule itself. Its external governor is justified by that composition, with no fourth blindness theorem needed. What is Layer 3 across all four is the claim that they are the same kind of thing as Awareness's proven self-consistency ceiling. They rhyme with it, and nothing here proves them to be it.

The synthesis rests on that distinction. Some of it survives and some does not.

What does not survive is any claim that the series has proven five self-verification ceilings. It has proven one. What does survive, and it is enough, is the argument the one proof makes available. Even a rigorously scoped formal reasoner, the cleanest possible case, cannot verify one of its own properties from within. So the expectation that messier, informal self-verification succeeds for the other four carries the burden of proof.

The one theorem leaves the other four ceilings unproven and shifts the default. It makes external verification the thing you should assume is necessary until shown otherwise, long before self-checking visibly fails, because the one place the question was settled rigorously, it was settled against self-verification.

This is the actual argument the series produces, stated as its conclusion: external falsification is not optional scaffolding for any of the five properties. For Awareness it is required by theorem. For the other four it is required by a structural argument that each property is blind to its own characteristic failure, an argument the one theorem makes it unreasonable to bet against.

A system cannot be trusted to audit, from within, the properties whose failures it is structurally unequipped to see. The loop that audits them from outside is the cost of the fact that a property and the check on that property cannot both live inside the same closure, which no better architecture would eliminate.

This lands where an earlier series on this blog landed, from the opposite direction. [The Independence Illusion](@/blog/2026-07-08/index.md), which opened the Theorems Out of Warranty series, argued that a guarantee silently stops covering what it was never proven to cover. The warranty on a result expires exactly at the boundary of the theorem's stated conditions, and the danger is trusting the guarantee past that boundary.

This series arrives at the same place by asking what a system can verify about itself, where the other asked what a borrowed theorem stops covering. The answer, for the one property where it can be settled rigorously, is that the system cannot verify the thing that matters most.

A guarantee that stops covering what it never proved, and a self-check that cannot reach the property it is checking, are the same gap seen from two sides. The warranty ran out at the theorem's boundary in the earlier series. Here it runs out at the boundary of the system's closure. In both cases, what lies past the boundary is not covered, and pretending it is covered is the failure.

**That parallel can be made sharper than a family resemblance** [Layer 3: Estimate], because the two series are naming the same mechanism at two different scales. [The Independence Illusion](@/blog/2026-07-08/index.md) shows that the Condorcet Jury Theorem, Byzantine fault tolerance, and the Universal Scalability Law all treat redundancy the same way: more voters, more replicas, more agents buy more truth only if their errors are independent. A committee of language models drawn from overlapping training data fails that condition by default, agreeing confidently for the same reason.

That is the multi-agent instance of the exact structure this series has spent four posts proving at the single-agent scale. A verification signal only counts as a check when it draws on something the thing it is checking could not also have corrupted. Ashby's bound, the data-processing inequality, and the asymmetric-updating divergence are each a proof that, for their respective properties, no internally-generated signal clears that bar by default. Loeb's theorem is the one place either series has a proof that no signal ever could, regardless of how the system is built.

[The Independence Illusion](@/blog/2026-07-08/index.md) flagged its correlation-corrected quality function explicitly as that post's construction. The same caution is carried here: the multi-agent case is real and measured, and it has no closed-form theorem of the kind the single-agent Awareness case has.

One further question follows both series, and neither one alone had answered it: why not simply check whether enough checking has already been done? [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) already has the answer, from a third series on this blog, and it generalizes here without alteration. Deciding how much verification is enough is itself a decision, with its own cost, that would need its own check: a regress. Formal metareasoning research resolves that regress with no exact solution, only a practical, cheap, admittedly approximate cap {{ cite(ref="11", title="Russell, S. & Wefald, E. (1991). Principles of Metareasoning, Artificial Intelligence 49(1-3), 361-395") }}.

That caution applies to this series' machinery too, in substance. The five external loops costed later in this post are themselves a further computation, purchased at a further cost. The question the regress raises is how much to invest in perfecting them before the investment itself stops paying. The metareasoning result gives the same answer here it gave there: a cheap, fixed, approximate bar, checked once and revised occasionally, beats an exact recursive calculation of the value of calculating more precisely. The same result shows up here a third time.

## Falsification Criteria

A claim earns its place by saying how it could fail, so this post states the conditions under which each of its central assertions would fail. Each is concrete and checkable, and each is aimed at a specific layer of a specific claim.

**F1 (the cost-aware stopping proposition).** A cost-bearing sequential searcher is exhibited whose expected total cost, search cost plus distance from {% katex() %}v^*{% end %}, is strictly lower under a non-threshold policy than under the reservation-value threshold rule of Proposition 4, on an option distribution with bounded support and a strictly positive per-option cost.

This would falsify Proposition 4 directly. The reservation rule is derived as the unique non-improvable policy under exactly those conditions, so a policy that beats it would mean the exchange argument is mis-stated.

This is the strongest falsification, and the least likely, because the result is a theorem of search theory. But a post that exempted its own foundation from falsification would hide where its risk lives. The risk, however small, lives here too.

The test can also come out the other way. An agent shown to reach outcomes indistinguishable from an unbounded-retry policy while provably enforcing a positive reservation threshold would confirm the proposition, which shows the criterion can return either verdict.

**F2 (the Layer 3 self-consistency generalization).** A property among Simulation, Abstraction, Rationality, and Optimization is shown to be self-consistent for a real system: the system verifies, using only its own internal resources, that it possesses the property, at a reliability indistinguishable from an external verification loop, across a held-out task distribution it was not tuned against, without covertly importing an external check.

Concretely for Optimization: an agent is shown to detect and halt its own escalation of commitment from inside the same multi-agent structure that produces the escalation, at a reliability matching an external stopping governor, out of distribution.

If this happens for any of the four, the Layer 3 generalization is wrong for that property. External falsification is merely useful there, with no structural requirement, which would shrink or remove that property's portability gap.

Note the deliberate asymmetry with F1 of [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md). F2 here cannot touch Awareness, whose self-consistency ceiling is a Layer 1 theorem and is falsifiable only on its own terms. It cannot touch Proposition 4 either, which is a stopping-theory result independent of the generalization. F2 attacks only the estimate that the four informal ceilings are real, the only part of the synthesis offered as an estimate.

**F3 (the cross-substrate identity for Optimization).** The human escalation of commitment is shown to arise entirely from a mechanism with no analogue in the agent case, in a way that severs the two.

Concretely, either of these would do it. The human sunk cost effect could be shown to be wholly a self-presentational or affective mechanism that vanishes when the decision is private and stakeless, while the agent escalation persists in the stakeless multi-agent condition. Or, conversely, the agent escalation could be shown to be entirely an artifact of prompt framing that disappears under neutral elicitation while the human effect persists.

Either result breaks the Layer 3 identity: the first by showing the two effects share a shape but not a cause, the second by dissolving the agent effect into an elicitation artifact. F3 is stated with the extra caution this post flagged. The agent effect is emergent from multi-agent structure and the human effect is measured in individuals. So the identity here starts from a wider gap than the human-agent identities proposed for the other four properties, and it needs the sharper falsification condition to match.

**F4 (the causal cascade).** A single agent trajectory on a SWE-bench-class task is instrumented at every stage and shows a link in the Bookend's chain broken: re-abstraction occurring correctly after a cheap forecast, yet the self-assessment stays miscalibrated anyway, or the evidence weighted symmetrically, yet the retry loop persists regardless.

This would falsify the cascade specifically, leaving the five results behind its stages intact. Each per-stage mechanism, the forecast collapse, the stale abstraction, the asymmetric update, the miscalibrated self-report and the escalating retry, is independently a Layer 1 or Layer 2 finding, measured on its own apparatus. What F4 targets is narrower: the claim that these five, chained within one trajectory, form the single causal sequence the Bookend describes. That chaining has not been instrumented on any single trajectory in the literature cited here. It is this series' Layer 3 construction, and a demonstration that one link fails to hold while the others still do would break it without touching the five results themselves.

## The Property Verdict Ledger, Complete

The series has accumulated one artifact across the four posts that introduce its properties, a ledger with rows added post by post, and this is where it is assembled in full. It is the payoff object the whole series has been building toward, the running record that substitutes for a continuous specimen, and it is a deployment gate as well as a diagnosis. Each entry's final field names the specific architectural response a failed verdict demands, more precise than a general suspicion of the agent.

**Noticing + Simulation**

*Formal Proposition:* Proposition 1: Ashby's Law of Requisite Variety, {% katex() %}V(\text{outcome}) \geq V(\text{disturbance}) - V(\text{regulator}){% end %}

*Human Instance:* Planning fallacy: systematic underestimation of task resources (Kahneman and Tversky 1979, and Buehler, Griffin and Ross 1994)

*Agent Instance:* MarketBench: six frontier LLMs, roughly 5x token-cost underestimation, stated confidence 61 to 93 percent against actual pass rates 75 to 81 percent (Fradkin and Krishnan 2026)

*Exact vs. Approximate:* Layer 1 exact for the theorem, Layer 3 approximate for the cross-substrate identity of the two failures

*Verdict:* Agent does not reliably demonstrate Simulation: self-forecast miscalibrated toward underestimation, as the bound plus the non-negative uncounted tail predicts, confidence decoupled from realized performance

*Control-Plane Consequence:* A resource-estimation floor gating admission, calibrated against measured variety in place of self-reported confidence: the agent is trusted to estimate its own work only after an external loop has raised or verified its forecast-time variety

**Abstraction**

*Formal Proposition:* Fisher sufficiency, {% katex() %}P(T \mid D, A) = P(T \mid A){% end %}, with stale-abstraction loss {% katex() %}I(D; T_{\text{new}} \mid A) \geq 0{% end %}

*Human Instance:* Functional fixedness and Einstellung: a target-specific abstraction reused past its sufficiency (Duncker 1945, Luchins 1942)

*Agent Instance:* Tool-failure recovery: LLM agents persisted with invalidated strategies, PRR down roughly 37 percent under implicit semantic failures, fault tolerance scaling 3.66x slower than task execution (Zhu et al. 2026), with human-side corroboration in chat-search fixedness (Liu, Karimnazarov and White 2025)

*Exact vs. Approximate:* Layer 1 exact for the sufficiency identity and the information-loss quantity, Layer 3 approximate for the cross-substrate identity of the two fixedness effects

*Verdict:* Agent does not reliably demonstrate Abstraction: it cannot detect a stale abstraction from within, because the detecting information was discarded at abstraction time

*Control-Plane Consequence:* A re-abstraction loop that retains the raw data and re-derives sufficiency against the current target, triggered on divergence signals, never trusted to self-detect

**Rationality**

*Formal Proposition:* Proposition 2: asymmetric updating, {% katex() %}g(\ell) = w_+ \ell_+ + w_- \ell_-{% end %}, diverges from Bayes by {% katex() %}n\Delta{% end %}

*Human Instance:* Confirmation bias: preferential weighting of confirming over disconfirming evidence, in many guises (Nickerson 1998)

*Agent Instance:* Framing-and-confirmation study: two LLMs shifted with framing, and their support for conflicting reports moved with order, and for one model with valence, while the reports' error rates had no significant effect (Li, Wang and Yang 2025)

*Exact vs. Approximate:* Layer 1 exact for the divergence and sign-flip results, Layer 3 approximate for the cross-substrate identity of the two confirmation effects

*Verdict:* Agent does not reliably demonstrate Rationality: the measured models weighted evidence by order, frame and valence, with no measurable sensitivity to its diagnostic value, and an agent cannot restore its own disconfirming mass from within

*Control-Plane Consequence:* A falsification loop that constructs and injects hypothesis-breaking tests, restoring the disconfirming evidence the reasoner will not sample for itself

**Awareness**

*Formal Proposition:* Proposition 3: Critch's resource-bounded Loeb's theorem, a provability-based reasoner cannot derive {% katex() %}\Box(\Box\phi \rightarrow \phi){% end %} without deriving {% katex() %}\Box\phi{% end %} for arbitrary {% katex() %}\phi{% end %}

*Human Instance:* Dunning-Kruger miscalibration, interpretation revised as largely Regressional Goodhart artifact (Kruger and Dunning 1999, Nuhfer et al. 2017, Gignac and Zajenkowski 2020), plus Bandura self-efficacy and reciprocal determinism as the behavioral-consequence complement (Bandura 1977, 1986)

*Agent Instance:* Situational-awareness evals showing self-knowledge far from a human baseline and only partly tied to general knowledge (Laine et al. 2024), and an illustrative shadow-mode control-plane reconciliation gap between agent self-report and independent ground-truth check

*Exact vs. Approximate:* Layer 1 exact for the theorem, holding for provability-based reasoners only. Agent-side application exact for provability-based agents and a Layer 3 analogy for deployed language models. Layer 3 analogy for the human side, never the same theorem

*Verdict:* Agent does not reliably demonstrate Awareness: it cannot certify its own soundness from within, by theorem for the provability-based case and by evidence for the deployed case

*Control-Plane Consequence:* The shadow-mode reconciliation loop: an external audit that checks work against ground truth the agent did not generate, run as a separate control-plane mechanism because Proposition 3 proves self-assessment cannot replace it for the reasoner class it governs

**Optimization**

*Formal Proposition:* Proposition 4: cost-aware optimal stopping, reservation threshold {% katex() %}\theta(c){% end %} with {% katex() %}\theta(c) \to v^*{% end %} as {% katex() %}c \to 0{% end %}, with the ideality limit as the costless corner search cost forbids

*Human Instance:* Sunk cost fallacy and escalation of commitment: prior investment raising the stopping threshold (Arkes and Blumer 1985)

*Agent Instance:* Big-Muddy escalation: individual decisions near-rational, symmetrical multi-agent deliberation about 99.2 percent escalation, organizational pressure about 68.95 percent (Barkett, Long and Kröger 2025), strategic-reasoning limits (Duan et al. 2024, Sun et al. 2025), and single-agent search failure and reward hacking mapped to Extremal and Adversarial Goodhart (Manheim and Garrabrant 2018)

*Exact vs. Approximate:* Layer 1 exact for the stopping theorem, Layer 3 approximate for the cross-substrate identity, held more loosely because the agent effect is emergent from multi-agent structure and the human effect is dispositional

*Verdict:* Agent does not reliably demonstrate Optimization: it escalates past the reservation threshold, and the escalation is emergent from multi-agent structure, beyond individual disposition

*Control-Plane Consequence:* An external optimal-stopping governor: a reservation-threshold circuit-breaker that caps escalation, placed outside the agents' deliberation because the bias is a property of the multi-agent structure

The Exact-versus-Approximate field carries the three-layer discipline into every entry. Read across the five in sequence, it tells the story of the series in miniature.

Every formal proposition is exact and substrate-free at Layer 1. Every mapping of a theorem onto its measured failures is a Layer 2 fit. Every claim that a human failure and an agent failure are one phenomenon is a Layer 3 estimate, offered as one, with Putnam's reversal of multiple realizability attached. The Awareness entry adds the further distinction that even the theorem's reach into deployed language models is an analogy.

Five negative verdicts, and not one of them is an insult to systems that resolve hard tasks. Each is a precise statement that one specific property fails in the direction its own theorem predicts and its own study measures.

## The Portability Gap, Now a Number

The series was built around one coined term, the portability gap. A coined term that stays a phrase is decoration. This blog's standing habit is to turn a coined term into a computable quantity, and the completed ledger is where the portability gap becomes one.

[Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) defined the portability gap for a property as the latency and compute cost of the external verification loop that property needs. The loop is needed because the property cannot certify itself from within. The ledger's Control-Plane Consequence field names five such loops, one per property. The total portability gap for a system that must audit all five is the sum of the five loops' costs.

That sum is the number the term was always pointing at. Computing it, even illustratively, is what makes the term a quantity.

The costs are best expressed as overhead relative to the base task, meaning the compute the agent spends doing the work itself. That is the denominator a deployment actually cares about: how much does correctness cost, as a fraction of doing the work.

The figures that follow are illustrative unit costs chosen to show that the sum is computable, in the spirit of the illustrative bit-accounting [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) traced for the forecast error. They are not measured values from any particular system. Two bookkeeping facts have to be honored, or the sum would be wrong on its own stated terms.

First, a conditional loop that only fires on some fraction of tasks contributes its per-trigger cost times how often it triggers. Second, [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) already argued that the re-abstraction loop and the falsification loop are, in that post's words, one operation aimed at two different symptoms. Both return to the raw data the original abstraction discarded, so they share a substrate. Summing them as if they were built from nothing in common would double-count that shared cost.

<div class="illustrative">

| Property | External loop | Illustrative cost (fraction of base compute) | Why |
|---|---|---|---|
| Simulation | One exploratory pass raising noticed variety before the forecast is trusted | 0.15, plus one added round-trip of latency | Runs once per task, at admission, and a single pass is enough to raise the floor |
| Abstraction | Re-abstraction loop, retains raw data, re-derives sufficiency on divergence | 0.10 per trigger, an illustrative 0.03 in expectation at a 30 percent divergence rate | Conditional: most tasks never diverge from their original frame, so the expected cost is the per-trigger cost times how often it fires |
| Rationality | Falsification loop, constructs and runs hypothesis-breaking tests | 0.25 | Most expensive conditional loop, because manufacturing genuine disconfirming evidence is real work |
| Shared substrate | Raw-data retention and probe construction, common to the Abstraction and Rationality loops per the unification in [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) | −0.05 | Charged once instead of twice, because the two loops are one operation aimed at two symptoms |
| Awareness | Reconciliation loop, checks work against ground truth the agent did not generate | 0.30 | Structural: Proposition 3 proves the agent cannot do this from within |
| Optimization | Stopping governor, monitors the reservation threshold, trips on escalation | 0.05 | Cheapest unconditional loop: enforcing a threshold is far cheaper than searching past it |
| **Total** | | **≈0.73 (illustrative)** | 0.15 + 0.03 + 0.25 − 0.05 + 0.30 + 0.05, illustrative unit costs, not a measured value from any real system |

</div>

<figcaption>Table 1: the portability gap as a computed number, with the conditional loop discounted by its trigger rate and the shared substrate charged once. On these illustrative figures, auditing correctness across all five properties adds about 73 percent to the cost of the base work.</figcaption>

Summed, the total portability gap for the five-property audit is about {% katex() %}0.15 + (0.3 \times 0.10) + 0.25 - 0.05 + 0.30 + 0.05 = 0.73{% end %} of the base task's compute, which adds most of the cost of the work back on top of it. That number is the portability gap made concrete: what it costs to carry a portable architecture across the substrate boundary once you stop assuming a portable architecture came with a portable guarantee.

The precise value will differ by system, by how many tasks trigger the conditional loops, and by how much of the falsification and re-abstraction substrate a given implementation actually shares. The specific 0.73, and the 0.85 a less careful accounting would have produced, are secondary. The point is that the term now denotes a sum a deployment can actually compute, one loop cost per property with the conditionality and the shared substrate counted in. That sum is a large fraction of the base cost, far above a rounding error.

Correctness is not free to port. The portability gap is exactly the size of the bill, and the completed ledger is the itemized invoice.

This is the payoff the series was structured to deliver. [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) introduced the portability gap and quantified it for one property, while openly deferring the proof that the external loop is unavoidable. [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md) proved that unavoidability for the one property where it can be proven.

This post sums the five loops into the total and states the number. In doing so it closes the arc. The coined term began as a name for a difference, became a per-property cost, and ends as a computable total. That total says, in a single fraction, what it costs to trust an agent's five cognitive properties when the agent cannot verify any of them from within.

## What a Real Version of This Table Would Require

Table 1 counts five loops as if their costs simply summed. The illustrative figures fall short of a measurement, and the next step is to say what a live measurement of that sum would actually have to do.

A real version would instrument a live control plane and log three things per task. It would record which of the five loops fired, what latency and compute each one actually spent, and whether the outcome was correct against a matched control run with that loop disabled. Correctness would be checked the same way the reconciliation loop of [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md) checks it, against ground truth the agent did not generate.

A single pass comparing all loops enabled against all loops disabled cannot tell a reader anything about any one loop's contribution, because the five loops are not independent switches. [Sufficient Abstraction and the Cost of Asking the Wrong Question Twice](@/blog/2026-08-30/index.md) already found Abstraction's re-derivation and Rationality's falsification sharing one substrate. This post's cascade traced a single undersimulation through all five stages in one run. The tool built for exactly this situation is a full factorial ablation across the thirty-two on/off configurations, run because the loops interact. A factorial design measures interaction effects directly, where a single before/after comparison would only ever measure their sum.

Those interactions follow from how the loops are chained. Disabling an upstream loop does not remove the downstream property's ability to run, and a downstream mechanism fed corrupted input carries no structural guarantee that it dilutes what it received. It simply computes over whatever state actually reaches it. A downstream loop's marginal contribution, measured this way, will differ depending on which upstream loops were enabled when it ran, and a factorial ablation is what surfaces that difference.

What such a study would produce is a real Pareto frontier of token-cost overhead against error-rate reduction, per property and for the loops in combination, in place of the single illustrative number Table 1 supplies. No such study has been run here. The 0.73 stays exactly what it was introduced as, an illustrative sum, for the reasons already given above.

## Which Loops Sit on the Critical Path

The cost accounting above answers what these five loops spend. It does not answer when they have to spend it, and for a deployment serving a live caller, the two questions have different owners. A loop that adds fifteen percent to the compute bill is a budget conversation. A loop that adds itself to the caller's wait time is a user-experience conversation, and the two are not the same fifteen percent.

The five loops split cleanly on this axis, using nothing this post has not already established.

Awareness's reconciliation loop is already defined as the case that does not block. [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md) built it explicitly in shadow mode. It "performs its verification alongside live operation without yet gating production on the verdict, so its judgments can be compared against outcomes before they are trusted to act." That is an eventual-consistency audit by construction. It can run a beat behind the caller, catch what it catches, and feed the next decision without ever sitting on this one's critical path.

Optimization's governor is the opposite case, and it is opposite for a structural reason. Proposition 4's whole content is a decision about whether to take one more draw before that draw is taken. A governor that evaluates after the retry has already fired has only audited a decision that already happened. The reservation threshold has to be checked synchronously, in line, before each attempt, or the property Proposition 4 proves stops being the property the deployment is actually running.

Simulation, Abstraction, and Rationality sit between those two poles, and where they sit depends on what they gate. Simulation's exploratory pass has to complete before the forecast it corrects is trusted, so it blocks once, at admission. Abstraction's re-derivation and Rationality's falsification tests are both conditional loops that fire on divergence or on a decision worth double-checking. When they do fire, the decision they are correcting has to wait for them. Most tasks never pay that latency at all, though, which is the conditionality Table 1 built into Abstraction's compute cost through its trigger rate and, conservatively, left out of Rationality's flat 0.25.

The practical upshot for a control plane: only one of the five loops can be safely moved off the request path by construction, and it is the one already built that way. The other four are either always synchronous, Optimization, or synchronous exactly when they fire, Simulation at admission, Abstraction and Rationality on divergence. Budgeting the portability gap as a single compute fraction covers what it costs. It says nothing about which parts of that cost the caller actually waits on, and conflating the two is the mistake a deployment makes when it assumes cheap in compute means cheap in latency.

## What This Post Did Not Claim

Because the closing synthesis is the most tempting place in the entire series to overclaim, the list of omissions is more load-bearing here than anywhere. Each item is a claim this post deliberately refused to make.

- It has not been claimed that the four self-consistency ceilings beyond Awareness are proven. Only Awareness carries a formal-system-grade theorem, Critch's resource-bounded Loeb result scoped to a provability-based reasoner. The extension to Simulation, Abstraction, Rationality, and Optimization is this series' Layer 3 generalization, and reading it as four more theorems is exactly the overreach the layer discipline exists to prevent. What the four have is a structural argument that each is blind to its own characteristic failure. They also have an inference, from the one place the question was settled rigorously, that the informal versions should be presumed to share the ceiling until shown otherwise.

- It has not been claimed that satisficing is a concession. Proposition 4 establishes the opposite: once a positive search cost is counted in, the satisficing threshold is the optimal policy and the costless maximum is the wrong target. A system that stops at the reservation value is optimizing the objective it actually faces. A system that refuses to stop is the one making the error, by optimizing a costless objective on a budget that is not free.

- It has not been claimed that the agents escalate because they are individually biased. The Big-Muddy finding is the reverse: individual decisions were near-rational, and the escalation emerged from the multi-agent structure. The control-plane consequence follows from that specific shape, an external governor placed outside the deliberation, because a fix applied to the individual agent addresses a bias the individual agent does not have.

- It has not been claimed that the portability gap's 0.73 is a measured value. It is an illustrative sum of illustrative per-loop costs, computed with the conditional loop's trigger rate and the shared Abstraction/Rationality substrate accounted for. It was included to show the term denotes a computable quantity, and the real value is system-specific. What is claimed is only that the total is a sum of five nameable loop costs and that it is a large fraction of the base cost.

- It has not been claimed that external verification is a temporary scaffold that better models will outgrow. The argument is structural: a property and the check on that property cannot both live inside the same closure. That is proven for Awareness and argued for the rest, so the external loop is the cost of the closure, and no maturing of the architecture removes it.

- It has not been claimed that the critical-path classification above goes beyond what the rest of this post and [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md) already establish. It applies them to a new question. Awareness's async status is the shadow-mode construction of [Awareness and the Proof a Reasoner Cannot Write About Itself](@/blog/2026-09-04/index.md). Optimization's synchronous status follows directly from what Proposition 4 is a decision about. No new measurement or theorem backs this section. It reads an already-proven structure for a dimension, wall-clock latency, this post's compute accounting explicitly declined to fold in.

- It has not been claimed that flushing context is proven to restore the exact {% katex() %}F{% end %} the reservation equation assumes. The claim is only that a flush moves a retry closer to a fresh draw than continuing to build on a transcript this post already treats as degrading the draw distribution. Nothing here measures how much of the degradation a flush actually recovers. Nor does it measure whether some of what a failed attempt learned is worth keeping despite the cost of keeping it, a trade-off as deployment-specific in the same way the three-way cost combination earlier in this post is.

{% cognitive_map(root="Optimization and the Ceiling No Retry Can Raise") %}
{
  "groups": [
    {
      "theme": "Optimization: Knowing When to Stop",
      "c": "mint",
      "points": [
        "Optimization is deciding when a cost-bearing search has done enough. Its failure is the refusal to stop, escalation of commitment: more resource poured in precisely because resource has already been poured in.",
        "The search-cost achievable region trades total spend against distance from the unreachable costless ideal, and the proposition proves the optimal point on that frontier is a reservation-value threshold, satisficing in exact form.",
        "The costless ideal sits at a corner the frontier only approaches as search cost falls toward zero. Reaching closer to it means reducing the cost of searching itself, with the stopping rule left in place.",
        "A 1985 study measured the human sunk cost effect. A 2025 study measured the agent version and found a sharper fact: escalation is emergent from multi-agent structure, near-universal under symmetrical peer deliberation, and largely absent when a single instance decides alone."
      ]
    },
    {
      "theme": "One Loop, Five Properties: MAPE-K and the Cascade",
      "c": "sky",
      "points": [
        "The five formal properties this series defined line up, stage for stage, with the MAPE-K loop autonomic computing arrived at independently for self-managing systems, with the property that asks whether a belief is reliable landing on the cross-cutting knowledge store, off every pipeline stage.",
        "The series' opening case reread through all five properties is one causal cascade, which rules out counting it as five separate observations: an undersimulated forecast forces a committed frame, the frame discounts disconfirming tests, the discounted evidence produces unwarranted confidence, and the confidence drives a retry loop that cannot terminate on its own.",
        "Fixing the retry loop at the bottom of that cascade does not touch the deficit that produced it, because the failure that actually needs fixing sits stages upstream of where the resource is finally burned.",
        "Reading the case as one chained trajectory is this series' construction, offered as an estimate and stated to be falsifiable on its own terms, separately from the five results behind its stages."
      ]
    },
    {
      "theme": "Self-Consistency: One Theorem, Four Estimates",
      "c": "peach",
      "points": [
        "A property is self-consistent if a system can verify, using only its own resources, that it possesses that property. The question the whole series has been building toward is which of the five properties clear that bar.",
        "Only one property carries a proven ceiling: the resource-bounded self-reference theorem already established for a provability-based reasoner's ability to certify its own reliability. The other four ceilings are this series' structural generalization, offered explicitly as an estimate, never as four more hidden proofs.",
        "The generalization rests on a real argument: three of the remaining properties fail to detect their own characteristic failure for a reason internal to what each property is, since the very information needed to notice the failure is exactly what the failure excludes, and Optimization fails through corrupted inputs or group structure.",
        "The one rigorous case shifts the default and leaves the other four open: if even the cleanest formal reasoner cannot verify one of its own properties from within, treating self-verification as sufficient for the messier remaining four carries the burden of proof."
      ]
    },
    {
      "theme": "The Portability Gap, Summed and Placed",
      "c": "rose",
      "points": [
        "The completed verdict ledger turns five negative verdicts into five named architectural responses: a resource-estimation floor, a re-abstraction loop, a falsification loop, a reconciliation loop, and a stopping governor, one per property.",
        "Summing the five loops' illustrative costs, discounted by how often each conditional loop actually fires and net of the substrate two of them share, puts the portability gap at roughly three quarters of the base task's compute, a large fraction and far above a rounding error.",
        "The five loops are not equally urgent to a caller waiting on an answer: one runs a beat behind live operation by design, one has to block every single attempt because it is the decision the stopping theorem is actually about, and the rest block only when they fire.",
        "Correctness is not free to port. The portability gap is the itemized bill for the fact that none of the five properties can audit itself, computed as a number."
      ]
    }
  ]
}
{% end %}
<details>
<summary>Read the Cognitive Map as plain text</summary>

**Optimization: Knowing When to Stop**

1. Optimization is deciding when a cost-bearing search has done enough. Its failure is the refusal to stop, escalation of commitment: more resource poured in precisely because resource has already been poured in.
2. The search-cost achievable region trades total spend against distance from the unreachable costless ideal, and the proposition proves the optimal point on that frontier is a reservation-value threshold, satisficing in exact form.
3. The costless ideal sits at a corner the frontier only approaches as search cost falls toward zero. Reaching closer to it means reducing the cost of searching itself, with the stopping rule left in place.
4. A 1985 study measured the human sunk cost effect. A 2025 study measured the agent version and found a sharper fact: escalation is emergent from multi-agent structure, near-universal under symmetrical peer deliberation, and largely absent when a single instance decides alone.

**One Loop, Five Properties: MAPE-K and the Cascade**

5. The five formal properties this series defined line up, stage for stage, with the MAPE-K loop autonomic computing arrived at independently for self-managing systems, with the property that asks whether a belief is reliable landing on the cross-cutting knowledge store, off every pipeline stage.
6. The series' opening case reread through all five properties is one causal cascade, which rules out counting it as five separate observations: an undersimulated forecast forces a committed frame, the frame discounts disconfirming tests, the discounted evidence produces unwarranted confidence, and the confidence drives a retry loop that cannot terminate on its own.
7. Fixing the retry loop at the bottom of that cascade does not touch the deficit that produced it, because the failure that actually needs fixing sits stages upstream of where the resource is finally burned.
8. Reading the case as one chained trajectory is this series' construction, offered as an estimate and stated to be falsifiable on its own terms, separately from the five results behind its stages.

**Self-Consistency: One Theorem, Four Estimates**

9. A property is self-consistent if a system can verify, using only its own resources, that it possesses that property. The question the whole series has been building toward is which of the five properties clear that bar.
10. Only one property carries a proven ceiling: the resource-bounded self-reference theorem already established for a provability-based reasoner's ability to certify its own reliability. The other four ceilings are this series' structural generalization, offered explicitly as an estimate, never as four more hidden proofs.
11. The generalization rests on a real argument: three of the remaining properties fail to detect their own characteristic failure for a reason internal to what each property is, since the very information needed to notice the failure is exactly what the failure excludes, and Optimization fails through corrupted inputs or group structure.
12. The one rigorous case shifts the default and leaves the other four open: if even the cleanest formal reasoner cannot verify one of its own properties from within, treating self-verification as sufficient for the messier remaining four carries the burden of proof.

**The Portability Gap, Summed and Placed**

13. The completed verdict ledger turns five negative verdicts into five named architectural responses: a resource-estimation floor, a re-abstraction loop, a falsification loop, a reconciliation loop, and a stopping governor, one per property.
14. Summing the five loops' illustrative costs, discounted by how often each conditional loop actually fires and net of the substrate two of them share, puts the portability gap at roughly three quarters of the base task's compute, a large fraction and far above a rounding error.
15. The five loops are not equally urgent to a caller waiting on an answer: one runs a beat behind live operation by design, one has to block every single attempt because it is the decision the stopping theorem is actually about, and the rest block only when they fire.
16. Correctness is not free to port. The portability gap is the itemized bill for the fact that none of the five properties can audit itself, computed as a number.

</details>

Before trusting an agent to optimize, check one thing directly: is there a stopping rule outside the agent's deliberation, and is its threshold set below perfection? If the agent decides for itself when it has done enough, nothing outside it stops the threshold from being pinned at the ideal while real cost is paid to chase it. If that agent is one of a deliberating group, the Big-Muddy result already tells you the group escalates where the individual would have stopped. The fix this post derives is a governor placed outside the deliberation, capping the search at the reservation value the cost actually justifies. And before trusting any of the five properties, ask the question the whole series was built to make askable: can the agent verify, from inside, that it has this property? For Awareness the answer is a proven no. For Simulation, Abstraction and Rationality it is a structural no, and for Optimization it is no whenever its inputs come from the other four or its decision sits inside a group. So the number that matters is the cost of the external loop that checks each one, summed across all five, because that sum is what correctness costs once you stop assuming it came free with the architecture. A system that has never been audited from outside, and a system that has, look identical on the dashboard. They stop looking identical the moment the work has an effect.

---
<sup>[1]</sup> Barkett, E., Long, O. & Kröger, P. (2025). *Getting out of the Big-Muddy: Escalation of Commitment in LLMs.* arXiv:2508.01545.

<sup>[2]</sup> Simon, H. A. (1956). *Rational Choice and the Structure of the Environment.* Psychological Review, 63(2), 129-138.

<sup>[3]</sup> Stigler, G. J. (1961). *The Economics of Information.* Journal of Political Economy, 69(3), 213-225.

<sup>[4]</sup> McCall, J. J. (1970). *Economics of Information and Job Search.* Quarterly Journal of Economics, 84(1), 113-126.

<sup>[5]</sup> Arkes, H. R. & Blumer, C. (1985). *The Psychology of Sunk Cost.* Organizational Behavior and Human Decision Processes, 35(1), 124-140.

<sup>[6]</sup> Duan, J., Zhang, R., Diffenderfer, J., Kailkhura, B., Sun, L., Stengel-Eskin, E., Bansal, M., Chen, T. & Xu, K. (2024). *GTBench: Uncovering the Strategic Reasoning Limitations of LLMs via Game-Theoretic Evaluations.* arXiv:2402.12348.

<sup>[7]</sup> Sun, H., Wu, Y., Cheng, Y. & Chu, X. (2025). *Game Theory Meets Large Language Models: A Systematic Survey.* Proceedings of the Thirty-Fourth International Joint Conference on Artificial Intelligence (IJCAI 2025), Survey Track, 10669-10677.

<sup>[8]</sup> Manheim, D. & Garrabrant, S. (2018). *Categorizing Variants of Goodhart's Law.* arXiv:1803.04585.

<sup>[9]</sup> Putnam, H. (1988). *Representation and Reality.* MIT Press (Chapters 5-6, the reconsideration of functionalism).

<sup>[10]</sup> Kephart, J. O. & Chess, D. M. (2003). *The Vision of Autonomic Computing.* IEEE Computer, 36(1), 41-50.

<sup>[11]</sup> Russell, S. & Wefald, E. (1991). *Principles of Metareasoning.* Artificial Intelligence, 49(1-3), 361-395.
