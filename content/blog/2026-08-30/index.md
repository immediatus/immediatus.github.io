+++
authors = ["Yuriy Polyulya"]
title = "Sufficient Abstraction and the Cost of Asking the Wrong Question Twice"
description = "A summary that was perfect yesterday can be perfectly wrong today, and nothing about the summary itself has to change for that to happen. The world moved. The old answer just kept insisting it was still the right one. That stubbornness has a quieter cousin, which is believing the evidence that agrees with you a little more than the evidence that doesn't."
date = 2026-08-30
updated = 2026-12-22
slug = "portable-mind-part2-sufficient-abstraction"
draft = false

[taxonomies]
tags = ["formal-methods", "ai", "mindset", "systems-thinking"]
series = ["portable-mind"]

[extra]
toc = false
series_order = 2
series_title = "The Portable Mind: Five Properties of Thinking"
series_description = """<div class="series-lede">A person and a language model can organize their thinking the same way and still not be right about the same things.</div>Five formal properties of thinking, each pinned to a real theorem: Ashby's Law for Noticing and Simulation, a sufficiency identity for Abstraction, an asymmetric-updating result for Rationality, a resource-bounded Loeb's theorem for Awareness, and cost-aware optimal stopping for Optimization. Every theorem is tested against a matching human finding and a current AI-agent finding. One real case opens the series and closes it."""
+++

An abstraction that was exactly right yesterday can be exactly wrong today without changing at all. Nothing has to happen to the abstraction. The world moves. The question moves with it. A summary that lost nothing important about the old question starts losing everything important about the new one, with no visible change to the summary.

This post takes the next two properties in the dependency order of [Ideas about definition of mindset](@/blog/2024-03-12/index.md), Abstraction and Rationality. Each has the same structure: a useful, load-bearing property that can fail in a direction the mathematics predicts before any experiment is run. Abstraction fails by holding a summary fixed after the thing it summarized has moved. Rationality fails by updating on evidence with a thumb on the scale.

Both failures were cataloged in humans decades before there were agents to fail the same way. Both were measured in agents in recent frontier studies. The discipline of this series is to say exactly how much that parallel licenses and no more.

Abstraction and Rationality belong in one post because they share a failure surface. An abstraction decides what a reasoner is allowed to see. Rationality decides what the reasoner does with what it sees. A reasoner that has abstracted away the evidence that would change its mind cannot update on that evidence, no matter how sound its updating rule is. A reasoner with a biased updating rule will corrupt even a perfect abstraction. The two properties fail into each other. That is the reason [Ideas about definition of mindset](@/blog/2024-03-12/index.md) placed them adjacent in its dependency graph, and the reason this post treats them as one argument in two halves.

<div class="recap-box">
<span class="recap-label">Argument so far</span>
<ul>
<li><strong><a href="/blog/portable-mind-part1-requisite-variety/">Noticing and the Cost of Not Knowing Enough</a>'s Proposition 1, stated formally.</strong> {% katex() %}V(\text{outcome}) \geq V(\text{disturbance}) - V(\text{regulator}){% end %}. Against MarketBench's six frontier models, the median token-forecast ratio came in near 0.19, a roughly fivefold underestimate, against a thirty-one-point spread in stated confidence and only a five-point spread in actual performance.</li>
<li><strong>What this post asks next.</strong> Two more properties from the same dependency graph: Abstraction and Rationality.</li>
</ul>
</div>

## The Case: Agents That Kept Using the Broken Tool

In June 2026, Dongsheng Zhu and colleagues published a benchmark built to test something specific {{ cite(ref="1", title="Zhu, D., Ma, X., Shen, Y., Li, X., Zhao, Y., Wang, S., Yan, L. & Yin, D. (2026). When Tools Fail: Benchmarking Dynamic Replanning and Anomaly Recovery in LLM Agents, arXiv:2606.05806") }}: does an LLM agent notice that its tools have stopped working and adapt, or does it keep executing a strategy the environment has already invalidated? Their benchmark, ToolMaze, subjects agents to two kinds of failure:

- explicit tool breakdowns, where a call visibly errors
- implicit semantic failures, where a tool returns output that is corrupted or stale but still well-formed enough to look usable

The question is whether the agent re-plans against the new reality or persists with the plan it formed before the reality changed.

Performance degraded broadly once tools began to fail. The sharpest damage came from the implicit failures, the ones that do not announce themselves.

The Perturbation Recovery Rate, the fraction of runs in which an agent recovers a correct outcome after a perturbation, dropped by roughly 37 percent in the implicit semantic failure scenarios. The authors attribute this to the agents' tendency to over-trust corrupted output without re-examining it. Complex task structures made it worse, trapping agents in unproductive retry loops: the same strategy, reissued, against an environment for which it had stopped being appropriate.

| ToolMaze, key numbers | Value |
|---|---|
| Perturbation Recovery Rate drop, implicit failures | about 37% |
| Fault-tolerance scaling vs. task-execution scaling | about 3.66x slower |

Scale did not rescue this. Agentic fault tolerance improved with model size about 3.66 times more slowly than basic task execution improved with size. The authors read this as a distinct bottleneck that neither scaling nor prompting solves, a deficit in how a held plan meets a changed world.

That shape is the subject of the Abstraction half of this post. The agent formed a working summary of its situation, a plan and a set of expectations about what its tools return. It kept acting through that summary after the situation moved out from under it. The retry loop is the operational signature: more computation spent on a strategy whose fit to the current target has already lapsed, with no mechanism to detect the lapse from inside the strategy itself.

The same failure was measured on the human side of the same interface. In April 2025, Jiqun Liu, Jamshed Karimnazarov, and Ryen W. White ran a crowdsourcing study of 450 people using LLM-enabled chat search across six decision-making tasks {{ cite(ref="2", title="Liu, J., Karimnazarov, J. & White, R.W. (2025). Trapped by Expectations: Functional Fixedness in LLM-Enabled Chat Search, arXiv:2504.02074") }}. They found that participants dragged the shape of their old tools along with them.

People with heavy virtual-assistant experience favored directive, command-shaped prompts, the interaction pattern those assistants had trained. That pattern reinforced a functional fixedness that kept them from using the new system's actual range. They had abstracted the tool as "a thing you issue commands to," an abstraction carried intact from a setting where it had been sufficient, reused where it discarded most of the available capability.

What broke the trap was the system visibly failing to match the summary the user carried, whatever its quality. When a response did not meet the command-shaped expectation, participants adapted, writing more detailed and more linguistically varied prompts. Unmet expectations prompted the adaptation.

Hold that shape. The rest of the Abstraction half of this post is about it and nothing else. A summary that fit the old target is carried forward. It keeps being applied to a new target it no longer fits, on the agent side as a retried plan and on the human side as a command-shaped prompt.

The only thing that reliably dislodges it is direct evidence that it has stopped fitting, evidence strong enough to survive the very filtering the summary imposes. That is functional fixedness stated operationally. It has an exact form in the theory of sufficient statistics.

## What Abstraction Actually Is

Before the theorem, a definition, because [Ideas about definition of mindset](@/blog/2024-03-12/index.md) used the word "abstraction" narratively and this series cannot.

Abstraction is the act of replacing raw data with a summary that is meant to preserve what matters and discard what does not. Three examples of the same move:

- A stack trace becomes "a null-pointer dereference in the caching layer."
- A repository becomes "a Django app with a custom ORM patch."
- A conversation becomes "the user wants a restaurant recommendation."

In every case a large object is compressed to a small one. The compression is useful exactly to the degree that the small object carries forward everything the reasoner will need, and drops only what it will not.

The word doing the hidden work in that sentence is "need." Need is always need relative to a target. An abstraction is sufficient or insufficient only for a particular thing the reasoner is trying to predict or decide.

The summary "the user wants a restaurant recommendation" is sufficient for the target "which cuisine to suggest." It is useless for the target "is the user actually asking about dietary restrictions they are embarrassed to name." Same raw conversation, same summary, two targets: one the summary serves, one it silently destroys.

This is the whole mechanism of functional fixedness in one observation. Fixedness is the reuse of an abstraction that was correctly sufficient for one target, on a second target for which its sufficiency was never established and generally does not hold. It requires no stubbornness and no stupidity. Making that precise requires an exact meaning for sufficiency. Statistics has said it exactly since 1922.

## Sufficiency: When an Abstraction Loses Nothing That Matters

The idea of a sufficient statistic comes from classical statistics, formalized by Ronald Fisher in the 1920s. Fisher asked a narrower question than this post does: given a batch of data and a family of distributions, which summaries of the data lose no information relevant to estimating the distribution's parameters?

This post keeps Fisher's exact mathematical structure. It generalizes only the target, from "a parameter" to "anything a reasoner cares about predicting or deciding." That is the same generalization machine learning makes when it talks about a sufficient representation in place of a sufficient statistic.

<span id="def-2"></span>

<details>
<summary>Definition 2 (Sufficiency): when an abstraction loses nothing that matters</summary>

**Definition 2** (Sufficient Abstraction). An abstraction {% katex() %}A{% end %} of raw data {% katex() %}D{% end %} is sufficient for a target {% katex() %}T{% end %} if

{% katex(block=true) %}
P(T \mid D, A) = P(T \mid A)
{% end %}

where:

- {% katex() %}D{% end %} is the full raw observation
- {% katex() %}A{% end %} is the retained abstraction, a function of {% katex() %}D{% end %}
- {% katex() %}T{% end %} is the target the abstraction is meant to predict or act on
- sufficiency is binary for a given target: an abstraction either loses nothing about {% katex() %}T{% end %} (sufficient) or loses something (insufficient), and the definition has no notion of partial credit

</details>

{% mermaid() %}
flowchart LR
    classDef term fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    D["Raw data D<br/>the full observation"]:::term
    A["Abstraction A = f(D)<br/>a function of D"]:::term
    T["Target T<br/>what the reasoner predicts or decides"]:::term
    D -->|"compresses to"| A
    A -->|"P(T | A)"| T
    D -.->|"P(T | D, A) equals P(T | A)<br/>when A is sufficient"| T
{% end %}

<figcaption>Figure 0: sufficiency means the solid path through A carries exactly as much information about T as the dotted path through the full raw data D. Nothing is lost by compressing, as long as the target stays fixed.</figcaption>

The definition says something sharp once it is unpacked. Because {% katex() %}A{% end %} is a function of {% katex() %}D{% end %}, knowing {% katex() %}D{% end %} always includes knowing {% katex() %}A{% end %}. So the conditional {% katex() %}P(T \mid D, A){% end %} is just {% katex() %}P(T \mid D){% end %}, the best a reasoner could possibly do about {% katex() %}T{% end %} with the entire raw observation in hand.

Sufficiency is the statement that the summary does exactly as well as the raw data. Once you hold {% katex() %}A{% end %}, the leftover detail in {% katex() %}D{% end %} tells you nothing further about {% katex() %}T{% end %}. That is what it means for a compression to be free: free precisely when, and only when, it is sufficient for the target you are compressing toward.

This matters, because it dissolves a framing that would otherwise force a detour. One might expect Abstraction to be governed by a trade-off, compression on one axis and fidelity on the other, more of one bought with less of the other. Sufficiency says otherwise: for a fixed target, there is no trade-off at that point at all.

Compression down to a sufficient summary is free. Compression past it costs fidelity, because the coarser summary no longer carries everything about the target. Sufficiency is a threshold, with no trade-off frontier on the free side of it. The reasoner's job is to sit on the threshold: the smallest summary that is still sufficient for the current target.

This post therefore needs no achievable-region construction. The object in play is a threshold, and I flag that explicitly so the compression-versus-fidelity language cannot smuggle in a trade-off the definition has already dismissed.

<span id="prop-2"></span>

**Fisher sufficiency and the information loss of a stale abstraction.** [Layer 1: Bound] If {% katex() %}A{% end %} is sufficient for {% katex() %}T{% end %}, discarding the rest of {% katex() %}D{% end %} costs no predictive power about {% katex() %}T{% end %} {{ cite(ref="3", title="Fisher, R.A. (1922). On the Mathematical Foundations of Theoretical Statistics, Philosophical Transactions of the Royal Society A 222, 309-368") }}. This is classical statistics, with no interpretive claim. The residual risk is entirely on the other side: an abstraction sufficient for yesterday's target {% katex() %}T_{\text{old}}{% end %} carries no guarantee of sufficiency for today's target {% katex() %}T_{\text{new}}{% end %}, and nothing about holding {% katex() %}A{% end %} fixed announces the moment {% katex() %}P(T_{\text{new}} \mid D, A) \neq P(T_{\text{new}} \mid A){% end %} starts holding. The information lost about the new target by continuing to reason through the old abstraction is exactly

{% katex(block=true) %}
I(D; T_{\text{new}}) - I(A; T_{\text{new}}) = I(D; T_{\text{new}} \mid A) \geq 0
{% end %}

and this quantity is zero if and only if {% katex() %}A{% end %} is still sufficient for {% katex() %}T_{\text{new}}{% end %}.

<details class="proof">
<summary>The derivation: the factorization, the data-processing inequality, and the residual that fixedness discards</summary>

**The forward half: free compression.** This is Fisher's result, stated in the modern conditional-independence form.

- Sufficiency, {% katex() %}P(T \mid D, A) = P(T \mid A){% end %}, says that {% katex() %}T{% end %} and {% katex() %}D{% end %} are conditionally independent given {% katex() %}A{% end %}.
- By the Fisher-Neyman factorization this is equivalent to the likelihood splitting into a part that touches the data only through {% katex() %}A{% end %} and a part that does not depend on the target at all: the precise sense in which {% katex() %}A{% end %} carries all the target-relevant content of {% katex() %}D{% end %}.
- In information terms, conditional independence gives {% katex() %}I(D; T \mid A) = 0{% end %}, so by the chain rule for mutual information {% katex() %}I(D; T) = I(A; T) + I(D; T \mid A) = I(A; T){% end %}.

The summary and the raw data carry identical information about the target. Discarding {% katex() %}D \setminus A{% end %} costs nothing about {% katex() %}T{% end %}. This is the free-compression statement, and it holds for any information-processing system by construction, with no assumption about what kind of reasoner holds the abstraction.

**The reverse half: where fixedness lives.** This is the data-processing inequality read against a target that has moved {{ cite(ref="4", title="Cover, T.M. & Thomas, J.A. (2006). Elements of Information Theory, 2nd ed., Wiley, data-processing inequality and mutual-information chain rule, Chapter 2") }}.

Because {% katex() %}A{% end %} is a deterministic function of {% katex() %}D{% end %}, the chain {% katex() %}T_{\text{new}} \to D \to A{% end %} is a Markov chain for any target whatsoever, and the data-processing inequality gives

{% katex(block=true) %}
I(A; T_{\text{new}}) \leq I(D; T_{\text{new}})
{% end %}

with equality if and only if {% katex() %}A{% end %} is sufficient for {% katex() %}T_{\text{new}}{% end %}. Subtracting and applying the chain rule again isolates the loss exactly:

{% katex(block=true) %}
I(D; T_{\text{new}}) - I(A; T_{\text{new}}) = I(D; T_{\text{new}} \mid A) \geq 0.
{% end %}

The quantity {% katex() %}I(D; T_{\text{new}} \mid A){% end %} is the mutual information between the raw data and the new target that survives after conditioning on the summary. It is the information about the new target that lives entirely in the residual {% katex() %}D \setminus A{% end %}, the part the abstraction already threw away.

When {% katex() %}A{% end %} was chosen to be sufficient for {% katex() %}T_{\text{old}}{% end %}, it was chosen to make {% katex() %}I(D; T_{\text{old}} \mid A) = 0{% end %}. Nothing about that choice constrains {% katex() %}I(D; T_{\text{new}} \mid A){% end %}. That quantity is generically strictly positive as soon as the new target depends on features of {% katex() %}D{% end %} that the old target did not.

A reasoner that keeps reasoning through {% katex() %}A{% end %} after the target has moved cannot recover that information by any amount of further processing of {% katex() %}A{% end %} alone. The data-processing inequality forbids any downstream function of {% katex() %}A{% end %} from carrying more about {% katex() %}T_{\text{new}}{% end %} than {% katex() %}A{% end %} itself does.

The information was lost at the moment of abstraction, before any reasoning began. It can only be regained by going back to {% katex() %}D{% end %} and re-deriving a statistic sufficient for the target that now applies. That return step is the entire remedy, and it is why unmet expectations break the trap where further prompting inside the old frame cannot.

</details>

The reframing this proposition makes possible is the core of the Abstraction half of the post. It rests entirely on the information-loss argument just given.

Functional fixedness is the exact failure of re-deriving a sufficient abstraction once the target changes: the reuse of {% katex() %}A{% end %} past the point where {% katex() %}I(D; T_{\text{new}} \mid A){% end %} became positive. Nothing about the rigidity is mysterious.

The usual antidotes, "think harder" and "be more creative," both operate on {% katex() %}A{% end %}, and the data-processing inequality has already established that no operation on {% katex() %}A{% end %} can recover what {% katex() %}A{% end %} does not contain. The antidote is to find the abstraction that is actually sufficient for the current target, which requires returning to the raw data the old abstraction discarded.

Stated this way, the remedy is the only move the mathematics leaves available. The information the new target needs is provably not in the summary, and provably is in the residual, which is only reachable from {% katex() %}D{% end %}.

A stale abstraction is a specific pathology, and the standard taxonomy of proxy failure shows how it differs from the known cases. Manheim and Garrabrant split Goodhart's Law into four distinct mechanisms, and none of the four is quite this one {{ cite(ref="5", title="Manheim, D. & Garrabrant, S. (2018). Categorizing Variants of Goodhart's Law, arXiv:1803.04585") }}. All four analyze what goes wrong when a proxy is optimized against a goal that stays put. The stale-abstraction failure has no goal that stays put, since the goal itself is what moved.

The nearest in spirit is Causal Goodhart: when the correlation between a proxy and a goal is not causal, intervening on the proxy may fail to move the goal. The family resemblance is real: a correlation is only as durable as whatever was actually generating it, which is exactly the point of Fisher sufficiency about {% katex() %}A{% end %}. But Causal Goodhart's proxy never had a causal path to a fixed goal. This abstraction was informative about {% katex() %}T_{\text{old}}{% end %} through a real, load-bearing correlation, and what failed is that the goal changed under it. That is the failure mode the taxonomy has no name for, outside its four named mechanisms, because the taxonomy assumes the goal holds still.

An abstraction {% katex() %}A{% end %} that was sufficient for {% katex() %}T_{\text{old}}{% end %} carried a real and load-bearing correlation with the old target. Continuing to treat it as a stand-in for {% katex() %}T_{\text{new}}{% end %} is trusting that correlation past the point where the residual {% katex() %}I(D; T_{\text{new}} \mid A){% end %} went positive and severed it. **Naming the family resemblance to Causal Goodhart is this series' interpretive act, and it claims no membership in the taxonomy** [Layer 3: Estimate]. The Layer 1 content is the information-loss identity of Fisher sufficiency. The resemblance is an identification between two formal vocabularies, with no empirical measurement behind it: the recognition that both failures share a lesson about correlations and the mechanisms that generate them. It does not place stale abstraction among Goodhart's four cases.

{% mermaid() %}
flowchart LR
    classDef box fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef lost fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px;
    classDef keep fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    D["Raw data D<br/>full observation"]:::box
    A["Abstraction A = f(D)<br/>sufficient for T_old:<br/>I(D; T_old | A) = 0"]:::keep
    R["Residual D \\ A<br/>discarded at abstraction time"]:::lost
    Tn["New target T_new"]:::box
    D --> A
    D --> R
    A -->|"I(A; T_new)"| Tn
    R -->|"I(D; T_new | A) &gt; 0<br/>unreachable from A"| Tn
{% end %}

<figcaption>Figure 1: functional fixedness is reasoning along the path from abstraction A alone. The information the new target needs runs through the residual R = D \ A, the bold lavender node, which was discarded when the abstraction was fitted to the old target. The data-processing inequality proves no further work on A can recover it.</figcaption>

> A chat-search agent keeps recommending the same category of answer after the query's real target has shifted. It compressed the conversation into a statistic sufficient for the target it inferred on the first turn, and it keeps feeding that stale statistic forward. The residual it discarded is exactly the part that carried the new target, so every additional turn spent reasoning inside the old abstraction is provably incapable of recovering the one thing the user now needs, however fluent or elaborate that reasoning becomes.

That is an operational claim.

The agent may be trying hard. The failure is that trying, in the sense of more computation applied to the existing summary, is mathematically the wrong operation. The correct operation is a return to the raw conversation and a re-derivation of what is now sufficient. An agent architecture that has already collapsed the conversation into a fixed intent representation has, by that collapse, made the correct operation unavailable to itself.

This is why, in the chat-search study, visible failure was what broke the fixedness. Visible failure is the signal that {% katex() %}I(D; T_{\text{new}} \mid A){% end %} has gone positive, and it is the signal that sends the reasoner back to {% katex() %}D{% end %}.

"Visible failure" is a practical detection threshold. The control plane does not compute {% katex() %}I(D; T_{\text{new}} \mid A){% end %} exactly or re-derive on the first infinitesimal departure from zero. An abstraction sufficient for a target that has drifted by a hair costs almost nothing and should not trigger anything. The trigger this post recommends is keyed to the same observable failures that broke fixedness in the study, because a real-time information-theoretic computation is beyond what the control plane can run.

## The Human Instance: Functional Fixedness and Einstellung

This belongs in a series about portability because the same failure was measured in humans in the 1940s, with two experimental paradigms so clean they are still taught. The match is to the defining signature.

Karl Duncker's candle problem, published in 1945, is the canonical demonstration {{ cite(ref="6", title="Duncker, K. (1945). On Problem-Solving, Psychological Monographs 58(5), whole No. 270") }}. Participants are given a candle, a box of tacks, and a book of matches. They are asked to fix the candle to the wall so it burns without dripping wax on the floor.

The solution is to empty the tack box, tack the box to the wall, and stand the candle in the box, using the box as a shelf. Participants routinely fail to see it when the box arrives full of tacks. A box full of tacks has already been abstracted as a container, and a container is not a shelf. When the same box is presented empty, with the tacks loose beside it, solution rates rise sharply.

Nothing about the box changed. What changed is which abstraction the box arrived wearing. Full, it was summarized as "container," a statistic sufficient for the target "hold the tacks" and insufficient for the target "support the candle." Empty, the summary loosened enough to let the residual through.

Duncker's term for the effect was functional fixedness. The mechanism he described is exactly the reuse of a target-specific abstraction against a target it does not serve.

Abraham Luchins pinned down the temporal version of the same effect three years earlier, in the water-jar experiments that gave the phenomenon its other name {{ cite(ref="7", title="Luchins, A.S. (1942). Mechanization in Problem Solving: The Effect of Einstellung, Psychological Monographs 54(6), i-95") }}. Participants learn to measure out a target quantity of water using three jars of fixed capacities. The first several problems all yield to the same three-step formula.

Then a later problem arrives that the old formula still solves, but that also admits a far simpler two-step solution. Most participants apply the old formula and never see the simpler path. Worse, a final problem arrives that the old formula does not solve at all. A substantial fraction of participants, having mechanized the old approach, fail it outright, while a control group that never learned the formula solves it easily.

Luchins called this Einstellung, the mechanization of a set. It is functional fixedness across time, where Duncker's was across objects. The formula was a procedure sufficient for the early targets. It was carried forward, unexamined, into targets for which it was suboptimal and then insufficient, and its very success on the early problems is what made it sticky on the later ones.

**Functional fixedness and Einstellung are a measured human finding** [Layer 2: Fit].

It asserts that the Duncker and Luchins results are empirically observed patterns in one substrate. They are consistent with the prediction the sufficiency identity makes if a human problem-solver is modeled as a reasoner holding an abstraction fitted to an earlier target and applying it to a later one. It asserts that much and no more. Whether a human brain computes the mutual-information chain rule, or whether the human effect and the agent effect are the same event, are separate claims it leaves open.

The Liu, Karimnazarov, and White chat-search study corroborates this same human-side finding in a modern tool-use setting. Its subjects were the 450 human participants, and its result, that their imported abstractions of prior tools constrained their use of a new one, is functional fixedness measured at the human-agent boundary, outside the agent itself. That is why it belongs here alongside Duncker and Luchins, apart from the agent instance.

**The tool-failure recovery result is a measured agent finding** [Layer 2: Fit]. The Zhu and colleagues study measured, inside the agents themselves, whether an LLM agent re-plans when its tools break or persists with a strategy the environment has invalidated.

Its findings start with a Perturbation Recovery Rate down roughly 37 percent in the implicit semantic failure scenarios, with agents over-trusting corrupted output. Complex tasks trapped agents in unproductive retry loops, and fault tolerance improved with model scale 3.66 times more slowly than basic task execution. This is an independent, agent-internal measurement of a held abstraction failing against a shifted target. It is stated as its own fact in its own substrate, consistent with the same sufficiency shape, with no evidence that the agent and the human are doing one thing.

**The claim that the human fixedness and the agent-side fixedness are the same phenomenon** [Layer 3: Estimate]. This is the series' interpretive act. It carries the only real risk in this section, exactly as [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) set out when it introduced the three-layer discipline.

The Layer 1 result, the sufficiency identity, is a triviality of the mathematics and holds for any information-processing system by construction. The Layer 2 findings are separate measurements, each independently consistent with that shape. The Layer 3 claim that they are one phenomenon, beyond two phenomena of the same shape, is where the classical objection lands.

It lands here for the same reason it landed in [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md). Multiple realizability is the standard warrant for calling a functional property shared across substrates. Hilary Putnam, who introduced that warrant, later argued that real mental kinds are compositionally and computationally plastic enough that a single functional kind need not correspond to one clean computational state {{ cite(ref="8", title="Putnam, H. (1988). Representation and Reality, MIT Press, Chapters 5-6, the reconsideration of functionalism") }}.

That objection leaves the sufficiency identity and the two measurements untouched and targets only the identity claim. The right posture, held consistently across this series, is that the identity is offered as an estimate with its own standing objection attached, never as settled.

| | Human (functional fixedness) | Agent (tool-failure recovery) |
|---|---|---|
| Measured by | Duncker 1945, Luchins 1942 | Zhu et al. 2026 |
| What was measured | Reuse of a container/procedure abstraction past its fit | Recovery rate after a tool's output silently degraded |
| Direction of error | Fails to see a shelf where the abstraction said "container" | Persists with a strategy the environment invalidated |
| What breaks the fixedness | Visible mismatch between the abstraction and the task | Not tested in this benchmark |
| Corroborating boundary case | Liu, Karimnazarov & White 2025: 450 humans carried old tool-abstractions into a new chat-search tool | (same study, human-agent boundary, not agent-internal) |
| Layer of this series' claim | Layer 2, Fit | Layer 2, Fit |

<figcaption>Table 1: functional fixedness and stale-tool persistence share a defining signature, a target-specific abstraction reused past the point where it stopped fitting, but remain two separate Layer 2 facts until Layer 3 claims otherwise.</figcaption>

## From Abstraction to Rationality

The two halves of this post meet at one point. An abstraction decides what evidence a reasoner can see. Rationality decides what the reasoner does with the evidence it sees. The Abstraction failure just formalized removes evidence before the updating rule ever runs. No updating rule, however sound, can update on evidence it never received. The Rationality failure this second half formalizes is the mirror image: the evidence arrives intact, the reasoner sees it, and the updating rule corrupts it on the way in.

The two compound. A reasoner that has abstracted away the disconfirming evidence has nothing to update on. A reasoner that updates asymmetrically will discount the disconfirming evidence even when its abstraction faithfully delivers it.

The chat-search participants who kept issuing command-shaped prompts were failing at Abstraction. A reasoner who receives a failing test result, sees it clearly, and downweights it because it contradicts the approach already chosen is failing at Rationality.

[Ideas about definition of mindset](@/blog/2024-03-12/index.md) placed these two properties adjacent for exactly this reason. The formal treatment makes the adjacency precise. Abstraction governs the sufficiency of the input, and Rationality governs the fidelity of the update. A portable mind needs both to be sound, because either one failing is enough to reach the wrong belief.

## The Case: Two Models That Believed the Frame They Were Handed

In 2025, Li Hao, Wang You, and Yang Xueling published a study in the Journal of Psychological Science {{ cite(ref="9", title="Li, H., Wang, Y. & Yang, X. (2025). Cognitive Biases in Artificial Intelligence: Susceptibility of a Large Language Model to Framing Effect and Confirmation Bias, Journal of Psychological Science 48(4), 892-906") }}. It tested whether two large language models, Gemini 1.5 Pro and DeepSeek, show two of the best-documented human reasoning biases, the framing effect and confirmation bias, under controlled conditions adapted from the classic human protocols.

The framing study is a genetic-testing decision. It varies the share of positive information in the scenario, at 20, 50 and 80 percent, and the order in which the information is presented, then records each model's inclination to test. The confirmation study gives each model a positive and a negative report about a robotaxi service. It varies the share of erroneous information in the reports, at 10, 30 and 50 percent, and the order of the two reports, then measures which report the model supports.

Both models showed the framing effect: more positive information pushed them toward testing, more negative information made them cautious, and presentation order made no significant difference. The confirmation results were mixed. DeepSeek preferred the positive report overall, Gemini 1.5 Pro showed no overall preference, and both models' choices shifted with the order of the reports, Gemini's toward whichever report came last. The share of erroneous information in the reports did not significantly change either model's decision.

That last result is the one that matters for this post. A report's error rate is a direct measure of its diagnostic value. A reasoner weighting evidence by its likelihood would trust a report that is half wrong less than one that is a tenth wrong. Both models let presentation order move their support, and DeepSeek let valence move it too, while the error rate of the evidence did not. That is a description of how a model moved from prior to posterior, apart from what it believed. That how has an exact form: a deviation from Bayes' rule in which the weight on a piece of evidence is set by something other than its likelihood ratio.

## Rationality Under a Thumb: Asymmetric Belief Updating

<span id="def-3"></span>

<details>
<summary>Definition 3 (Asymmetric Updating): confirmation bias as a precise deviation from Bayes' rule</summary>

**Definition 3** (Asymmetric Belief Updating). A reasoner updates asymmetrically if, given a prior {% katex() %}P(H){% end %} and evidence {% katex() %}E{% end %}, it applies likelihood weight {% katex() %}w_+ > 1{% end %} to evidence favoring {% katex() %}H{% end %} and {% katex() %}w_- < 1{% end %} to evidence disfavoring it, in place of the true likelihood ratio.

</details>

The definition is best read in log-odds, where Bayes' rule is at its simplest and the deviation is a single distortion applied to one term. Write the log-odds of the hypothesis as {% katex() %}L = \log \frac{P(H)}{P(\lnot H)}{% end %}. Bayes' rule says that on observing evidence {% katex() %}E{% end %}, the log-odds update additively by the log-likelihood ratio of that evidence:

{% katex(block=true) %}
L' = L + \ell, \qquad \ell = \log \frac{P(E \mid H)}{P(E \mid \lnot H)}
{% end %}

where:

- {% katex() %}L{% end %} is the prior log-odds of the hypothesis {% katex() %}H{% end %}
- {% katex() %}\ell{% end %} is the log-likelihood ratio carried by the evidence {% katex() %}E{% end %}
- {% katex() %}L'{% end %} is the posterior log-odds after the update

Confirming evidence is exactly evidence with {% katex() %}\ell > 0{% end %}, and disconfirming evidence is exactly evidence with {% katex() %}\ell < 0{% end %}. An asymmetric updater replaces the true increment {% katex() %}\ell{% end %} with a distorted increment {% katex() %}g(\ell){% end %} that stretches the positive part and shrinks the negative part:

{% katex(block=true) %}
g(\ell) = \begin{cases} w_+ \, \ell & \ell > 0 \\ w_- \, \ell & \ell \leq 0 \end{cases} \qquad w_+ > 1, \; 0 < w_- < 1.
{% end %}

{% mermaid() %}
flowchart LR
    classDef term fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef up fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef down fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px;
    E["Evidence E<br/>log-likelihood ratio ℓ"]:::term
    Pos["ℓ > 0, confirming<br/>stretched by w+ > 1"]:::up
    Neg["ℓ ≤ 0, disconfirming<br/>shrunk by w- < 1"]:::down
    E --> Pos
    E --> Neg
    Pos --> G["Distorted increment g(ℓ)"]:::term
    Neg --> G
{% end %}

<figcaption>Figure 2: an asymmetric updater does not ignore disconfirming evidence, it discounts it, while inflating confirming evidence by the mismatched weight w+. Both branches feed into the same posterior update.</figcaption>

This is confirmation bias written as arithmetic, with no claim about motivation or ego: a specific, named distortion of a specific, named term in the one equation that governs rational belief change.

<span id="prop-3"></span>

**Proposition 2** (Asymmetric Updating Diverges from Bayes). [Layer 1: Bound] Asymmetric updating with {% katex() %}w_+ > 1 > w_-{% end %} produces a posterior that provably diverges from the proper Bayesian posterior as evidence accumulates, by a gap that grows without bound in the amount of evidence, regardless of which hypothesis is actually true. When the favored hypothesis is false, that divergence is a lag behind the truth that, once the asymmetry passes a stated threshold, becomes a drift to confidence in the false hypothesis. Proper Bayesian updating, and Popper's falsification strategy, which actively seeks disconfirming evidence, converge strictly faster to the truth in that case, under the stated regularity conditions {{ cite(ref="10", title="Popper, K. (2002 [1959]). The Logic of Scientific Discovery, Routledge Classics") }}. When the favored hypothesis happens to be true, the same distortion runs the other way: the biased reasoner reaches the correct conclusion no slower, and generally faster, than the proper one. At every finite amount of evidence, though, its reported confidence strictly exceeds what the identical evidence stream would license under proper updating. The reason is that {% katex() %}g(\ell) \geq \ell{% end %} holds for every single piece of evidence, with equality only at {% katex() %}\ell = 0{% end %}. So the log-odds gap is positive from the first informative observation on, never shrinks, and grows at the average rate {% katex() %}\Delta{% end %} per piece, well before any limit. That gap is exact and permanent in log-odds, the metric the proposition is stated in. Read back in probability, where both posteriors are converging to certainty, the raw numerical distance between the two reported confidences shrinks toward zero as evidence accumulates without bound, and nothing here claims otherwise. That distance may vanish. The overstatement never does: the biased reasoner is never once, at any finite step a real reasoner could actually stop and report from, licensed by its own evidence to report the confidence it does.

<details class="proof">
<summary>Mathematical proof: the accumulated gap, the sign flip, and why falsification converges faster</summary>

**The setup.** Assume the standard regularity conditions:

- evidence pieces {% katex() %}E_1, E_2, \ldots{% end %} are drawn independently and identically from the true distribution
- the per-piece log-likelihood ratio {% katex() %}\ell{% end %} has finite mean under both hypotheses
- the weights {% katex() %}w_+, w_-{% end %} are fixed

The finite-mean condition is doing more than technical housekeeping. It rules out literally deterministic evidence: a test that fails with probability exactly zero under "the fix is correct" would give {% katex() %}\ell=-\infty{% end %} on that outcome, and no finite {% katex() %}w_-{% end %} can discount an infinite quantity into something finite. Only {% katex() %}w_-=0{% end %} can, outright non-observation, Definition 3's boundary. For "discounting a failing test" to describe what an asymmetric updater is doing, as opposed to "never running it," the test has to carry strong but finite evidential weight. That is also the realistic case: a real test suite is never a perfect oracle, since flaky tests, environment variance, and wrong assertions all keep the true failure probability under "correct" strictly positive, however small.

Write {% katex() %}\ell_+ = \max(\ell, 0){% end %} and {% katex() %}\ell_- = \min(\ell, 0){% end %}, so that {% katex() %}\ell = \ell_+ + \ell_-{% end %} and {% katex() %}g(\ell) = w_+ \ell_+ + w_- \ell_-{% end %}.

After {% katex() %}n{% end %} pieces of evidence the proper log-odds and the asymmetric log-odds are

{% katex(block=true) %}
L_n = L_0 + \sum_{i=1}^{n} \ell_i, \qquad L_n^{\text{bias}} = L_0 + \sum_{i=1}^{n} g(\ell_i).
{% end %}

The accumulated gap between them is {% katex() %}L_n^{\text{bias}} - L_n = \sum_{i=1}^{n} \left[ (w_+ - 1)\ell_{+,i} + (w_- - 1)\ell_{-,i} \right]{% end %}. By the law of large numbers this gap grows linearly in {% katex() %}n{% end %}, at rate

{% katex(block=true) %}
\Delta = (w_+ - 1)\,\mathbb{E}[\ell_+] + (w_- - 1)\,\mathbb{E}[\ell_-].
{% end %}

**The divergence.** Both terms are non-negative under the biasing regime, because {% katex() %}w_+ - 1 > 0{% end %} with {% katex() %}\mathbb{E}[\ell_+] \geq 0{% end %}, and {% katex() %}w_- - 1 < 0{% end %} with {% katex() %}\mathbb{E}[\ell_-] \leq 0{% end %}, so their product is non-negative. Hence {% katex() %}\Delta \geq 0{% end %}, and it is strictly positive whenever the evidence has any disconfirming mass at all. The two posteriors therefore diverge without bound: the gap {% katex() %}L_n^{\text{bias}} - L_n \approx n\Delta{% end %} grows linearly and never closes, which is the divergence claim, and it holds regardless of which hypothesis is true.

**The sign flip.** The sign of the destination is where the damage becomes concrete. Suppose {% katex() %}H{% end %} is in fact false, so the truth is {% katex() %}\lnot H{% end %}. Under the truth, the expected proper increment is {% katex() %}\mathbb{E}[\ell] = -D_{\mathrm{KL}}\!\left(P(\cdot \mid \lnot H) \,\|\, P(\cdot \mid H)\right) < 0{% end %}. The proper log-odds drift to {% katex() %}-\infty{% end %}, and the proper reasoner converges, correctly, to certainty in {% katex() %}\lnot H{% end %}.

The asymmetric reasoner's expected increment is instead {% katex() %}\mathbb{E}[g(\ell)] = w_+ \mathbb{E}[\ell_+] + w_- \mathbb{E}[\ell_-]{% end %}. Because {% katex() %}w_+{% end %} inflates the rare confirming evidence and {% katex() %}w_-{% end %} suppresses the frequent disconfirming evidence, there exist distributions and weight pairs for which {% katex() %}\mathbb{E}[g(\ell)] > 0{% end %} even though {% katex() %}\mathbb{E}[\ell] < 0{% end %}. In that regime the asymmetric log-odds drift to {% katex() %}+\infty{% end %}: the reasoner converges, with mounting confidence, to the false hypothesis, while the proper reasoner converges to the true one.

The underlying condition is {% katex() %}w_+ \mathbb{E}[\ell_+] > w_- \mathbb{E}[-\ell_-]{% end %}, which rearranges to the ratio form {% katex() %}w_+ / w_- > \mathbb{E}[-\ell_-] / \mathbb{E}[\ell_+]{% end %} whenever {% katex() %}\mathbb{E}[\ell_+] > 0{% end %}. State it in the unrearranged form and there is nothing to divide by zero. If the evidence stream perfectly separates the hypotheses, so that no evidence ever looks confirming under the true {% katex() %}\lnot H{% end %}, then {% katex() %}\mathbb{E}[\ell_+] = 0{% end %} and the left side of the unrearranged condition is zero regardless of {% katex() %}w_+{% end %}. No finite asymmetry can then produce a sign flip. The bias still slows convergence, but it can no longer manufacture confirming evidence that was never there to inflate. A large enough asymmetry guarantees the sign flip for any evidence source that carries both kinds of signal.

When the asymmetry is milder than this threshold, the sign is preserved but the convergence is retarded. The biased log-odds still drift toward the truth, yet they lag the proper reasoner's by the gap {% katex() %}n\Delta{% end %}, which itself grows linearly in {% katex() %}n{% end %}. At every finite amount of evidence, the biased reasoner is systematically less certain of the truth than the proper one, and the shortfall widens the more evidence it has seen.

**Why falsification converges faster.** The comparative claim about speed follows from the same accounting, and is where Popper enters as more than a slogan.

This is a sequential accumulation, unlike a fixed-sample test, so the right tool is Wald's theory of the sequential probability ratio test, and it is already in hand. By Wald's identity, the expected number of observations {% katex() %}L_n{% end %} needs to cross a decision boundary is, up to the overshoot, the distance to the boundary divided by the drift rate {% katex() %}\mathbb{E}[\ell]{% end %} computed under whichever hypothesis is true. That drift is exactly the quantity already derived above as {% katex() %}\mathbb{E}[\ell] = -D_{\mathrm{KL}}\!\left(P(\cdot \mid \lnot H) \,\|\, P(\cdot \mid H)\right){% end %}. Faster convergence means larger {% katex() %}|\mathbb{E}[\ell]|{% end %} under the true hypothesis, nothing more exotic than that.

A falsification strategy actively seeks high-{% katex() %}\mathbb{E}[-\ell_-]{% end %} evidence, tests designed to break the hypothesis. That is a strategy for sampling evidence with large {% katex() %}|\ell|{% end %} under the true hypothesis, which by Wald's identity is exactly what shortens the expected time to a correct decision. A strategy that samples confirming evidence instead draws evidence whose {% katex() %}\ell{% end %} clusters near zero under a false hypothesis, carrying little diagnostic weight and lengthening the road to the correct conclusion. That clustering is a property of confirmatory tests as ordinarily constructed, with no logical necessity behind it. A maximally severe test can carry large {% katex() %}|\ell|{% end %} under either hypothesis, and the argument here assumes the more common case of a test built to be passed, with little power to discriminate.

The asymmetric updater does the opposite of falsification when the favored hypothesis is false. It downweights precisely the disconfirming evidence that carries the most information, so its effective convergence rate toward the truth is strictly below the proper reasoner's whenever {% katex() %}w_- < 1{% end %}, and can run backward. Read this way, seeking disconfirmation is a sampling policy aimed at drift: it looks for the evidence with the largest {% katex() %}|\mathbb{E}[\ell]|{% end %} under whichever hypothesis is true, and the argument needs nothing about its variance. Confirmation bias is its inverse only in that failure mode. When the favored hypothesis happens to be true, confirmation bias does not slow the reasoner and inflates the confidence it reports on the way to the correct answer.

</details>

> A verification pipeline that only samples confirming test cases ships the wrong fix through a cousin of Definition 3's mechanism. It discounts no disconfirming evidence because it never draws any. Every passing test inflates its posterior that the fix is correct, the failing tests that would carry the counterexample are never drawn, and the number it reports as certainty is a measurement of its sampling policy.

The pipeline is computing a correct posterior over a skewed evidence stream, so it is neither lying nor miscalibrated in some vague sense. Definition 3 weighs evidence that is honestly sampled and dishonestly discounted, with {% katex() %}w_-{% end %} strictly between 0 and 1, and the proof above already excludes {% katex() %}w_- = 0{% end %} from that definition, as outright non-observation, distinct from discounting. A pipeline that never samples failing tests is doing the excluded thing instead: dishonest sampling of an honestly weighed stream, the mirror image of Definition 3's dishonest weighing of an honestly sampled one.

The two are cousins, distinct operations, and the difference has teeth. A reasoner that knows its own sampling policy can in principle correct for it, the way a survey corrects for who it failed to reach. It cannot correct, the same way, for a biased weighting rule baked into how it updates on whatever it does see.

The dishonesty is upstream, in the sampling. A test suite that draws only cases the fix was written to pass has an evidence distribution whose disconfirming mass is zero by construction. A Bayesian updater fed that distribution converges to certainty regardless of whether the fix is correct.

This is why "all tests pass" is a claim about the tests. It is also why the remedy is the deliberate construction of tests aimed at breaking the fix, since more tests of the same kind would only keep passing. Falsification is the sampling policy that puts disconfirming mass back into the stream. Without it, the posterior is uninformative, no matter how high it climbs.

## The Human Instance: Confirmation Bias

The human side of Rationality is the most thoroughly documented bias in the entire literature. Raymond Nickerson's 1998 review is its definitive synthesis {{ cite(ref="11", title="Nickerson, R.S. (1998). Confirmation Bias: A Ubiquitous Phenomenon in Many Guises, Review of General Psychology 2(2), 175-220") }}.

Nickerson's central move makes his review the right citation here over any single experiment. He catalogs confirmation bias as a family of distinct mechanisms that share one signature: the preferential treatment of evidence that supports a held hypothesis over evidence that opposes it. The family includes:

- the selective gathering of confirming evidence
- the selective interpretation of ambiguous evidence as confirming
- the failure to seek disconfirming tests
- differential scrutiny applied to welcome versus unwelcome findings, where confirming evidence is accepted at face value and disconfirming evidence is subjected to a search for flaws

One of those mechanisms realizes the {% katex() %}w_+ > 1, w_- < 1{% end %} distortion of Definition 3 directly, one realizes a sign-flipping variant of it, and two realize a related but formally distinct one, named separately because the difference matters for what fixes each.

- Differential scrutiny applies a literal weight, accepting confirming evidence with {% katex() %}w_+{% end %} and discounting disconfirming evidence with {% katex() %}w_-{% end %}: an honestly sampled stream, dishonestly weighed. This is Definition 3's mechanism exactly.
- Selective interpretation reassigns the sign of {% katex() %}\ell{% end %} itself, recoding evidence that should have been disconfirming as confirming, also a weighing operation, just one that acts before the sign is fixed.
- Selective gathering sets the sampling distribution so that disconfirming evidence is rarely drawn in the first place, driving the effective {% katex() %}\mathbb{E}[\ell_-]{% end %} toward zero by never observing it: an honestly weighed stream, dishonestly sampled.
- The failure to seek disconfirming tests is the same sampling failure in its passive form: never going looking for the kind of test that would produce disconfirming evidence, which differs from refusing it.

Nickerson's "many guises" split, on close inspection, into two formal families. The first is a weighing family, which Definition 3 covers, with selective interpretation as its sign-flipping extreme. The second is a sampling family, which produces the identical symptom, a posterior detached from the truth, through a distorted evidence measure in place of a distorted weight on an honest one. Both belong in the same catalog because both suppress disconfirming evidence's effect on the posterior, but by different mechanisms. The weighing family distorts the likelihood applied to evidence already observed, {% katex() %}w_- < 1{% end %} in Definition 3's terms. The sampling family instead prevents disconfirming evidence from being observed at all, {% katex() %}\mathbb{E}[\ell_-] \to 0{% end %} as the sampling policy excludes it. The first corrupts the update on the way in, and the second keeps the update from ever seeing the data.

That is exactly why the remedy this post recommends throughout, deliberately constructing tests aimed at breaking the fix, targets the sampling family directly, and only reaches the weighing family by making disconfirming evidence too well-supplied to discount away.

**Confirmation bias is a measured human finding** [Layer 2: Fit]. The tag asserts that the pattern Nickerson synthesizes is an empirically observed regularity in human reasoning, consistent with the prediction Proposition 2 makes if a human reasoner is modeled as applying asymmetric weights to confirming and disconfirming evidence. Whether a human brain computes log-odds increments, or whether the human and agent findings are one, are claims it leaves open.

**The framing-and-confirmation result in the 2025 study is a measured agent finding** [Layer 2: Fit]. The Li, Wang, and Yang study measured, in two large language models under controlled conditions, both the framing effect and the confirmation pattern. It found both models shifted with framing, and their support for two conflicting reports moved with presentation order, toward the positive report for DeepSeek, while the reports' error rates made no significant difference. This is an independent measurement, in a different substrate, of evidence weighted by something other than its diagnostic value. It matches the asymmetric form of Definition 3 only in part, most directly in DeepSeek's preference for the positive report. The study also did not hand the models a hypothesis to hold. It is stated as its own fact, with no evidence for a shared cause.

**The claim that the human confirmation bias and the agent-side confirmation pattern are the same phenomenon** [Layer 3: Estimate]. This is again the series' interpretive act, carrying the same risk and the same standing objection as the Abstraction identity above.

Proposition 2 is Layer 1 and substrate-free. The two measurements are Layer 2 and independent. The identity is Layer 3, offered as a working estimate with Putnam's reversal of multiple realizability attached, never asserted as settled.

The discipline is identical to the one in [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md), applied to a second property. The repetition is the point: the layers are the only thing keeping a genuinely striking double parallel from hardening into an overclaim, which is why they earn their place.

| | Human (confirmation bias) | Agent (framing and confirmation) |
|---|---|---|
| Measured by | Nickerson 1998 (review synthesis) | Li, Wang & Yang 2025 |
| What was measured | Preferential weighting of confirming over disconfirming evidence, in many guises | Framing shifts, and support for conflicting reports under varied error rates and order |
| Direction of error | {% katex() %}w_+ > 1{% end %} on confirming, {% katex() %}w_- < 1{% end %} on disconfirming | Support moved with order, and for DeepSeek toward the positive report, with no significant effect of error rate |
| Mechanisms cataloged | Selective gathering, selective interpretation, differential scrutiny | Not decomposed into sub-mechanisms in this study |
| Corrective that works | Deliberate falsification, seeking disconfirming tests | Not tested in this study |
| Layer of this series' claim | Layer 2, Fit | Layer 2, Fit |

<figcaption>Table 2: Nickerson's catalog and the Li, Wang and Yang measurement are two independent records of evidence weighted away from its diagnostic value, in two substrates, nearly thirty years apart. The agent record matches the asymmetric form only in part.</figcaption>

| This post's layer discipline | Layer 1, Bound | Layer 2, Fit | Layer 3, Estimate |
|---|---|---|---|
| Abstraction | Fisher sufficiency and the stale-abstraction information loss | Duncker 1945 and Luchins 1942 (human), Zhu et al. 2026 (agent), Liu, Karimnazarov & White 2025 (human-agent boundary) | The human and agent fixedness are one phenomenon, not two of the same shape |
| Rationality | Proposition 2: asymmetric updating diverges from Bayes by {% katex() %}n\Delta{% end %} | Nickerson 1998 (human), Li, Wang & Yang 2025 (agent) | The human and agent confirmation bias are one phenomenon, not two of the same shape |

<figcaption>Table 3: both properties carry the same three-layer structure <a href="/blog/portable-mind-part1-requisite-variety/">Noticing and the Cost of Not Knowing Enough</a> established. Only the Layer 3 column carries real interpretive risk. Layer 1 is substrate-free arithmetic and Layer 2 is independent measurement.</figcaption>

## Falsification Criteria

A claim that cannot be wrong is not a claim, so this post states the conditions under which each of its two central assertions would fail. Each condition is concrete and checkable, and each is aimed at a specific layer of a specific property's claim.

**F1 (Abstraction).** A reasoner is shown to escape functional fixedness by operations applied only to its held abstraction, without returning to the raw data the abstraction discarded.

Concretely: take an agent whose intent representation has been collapsed to a fixed summary sufficient for an initial target. On a held-out set of tasks where the target shifts mid-conversation, it recovers the new target's answer at a rate indistinguishable from an agent that re-reads the full conversation, while provably never re-accessing the discarded residual.

If this happens, the information-loss argument of the sufficiency identity is wrong as applied. The data-processing inequality forbids exactly this recovery, so the Layer 1 explanation of the fixedness finding would be mis-stated, which is worse than mis-mapped.

**F2 (Rationality).** An asymmetric updater with {% katex() %}w_+ > 1 > w_-{% end %} is exhibited whose posterior converges to the truth as fast as, or faster than, the proper Bayesian posterior, on an evidence stream with non-zero disconfirming mass and well-defined finite likelihood ratios, with the favored hypothesis {% katex() %}H{% end %} false. The favored-hypothesis-true case offers no counterexample: the proposition itself states that the biased reasoner converges no slower there, so a demonstration on that side would confirm it.

This would falsify Proposition 2 directly. The linear-in-{% katex() %}n{% end %} divergence gap {% katex() %}n\Delta{% end %} is derived, for the {% katex() %}\lnot H{% end %}-true case, under exactly those conditions, so a counterexample would mean the gap is mis-derived.

Separately, and attacking the Layer 3 identity and leaving the Layer 1 bound alone: the human confirmation bias could be shown to arise from a mechanism with no analogue in the agent case. For instance, a purely motivational or self-image-protective cause that vanishes when the reasoner has no stake in the hypothesis, while the agent effect persists in the stakeless condition.

Either result severs the two findings: the first by breaking the bound, the second by showing the two effects share a shape but not a cause.

## The Portability Gap for Abstraction and Rationality

The portability gap, defined and quantified in [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md), is the latency and compute cost of the external verification loop a property needs because it cannot certify itself from within. It takes a concrete form for each of the two properties in this post. I do not redefine it here. I state what it costs for these two.

For Abstraction, the gap is the cost of the loop that detects when a held abstraction has stopped being sufficient for the current target, and forces a return to the raw data.

An agent cannot reliably detect its own stale abstraction from inside. The detection requires the residual {% katex() %}I(D; T_{\text{new}} \mid A){% end %} that the abstraction has, by definition, discarded, and the data-processing inequality proves that quantity is unreachable from the abstraction alone.

The external loop is one that retains access to {% katex() %}D{% end %} and periodically re-derives sufficiency against the current target. Its latency and compute are the portability gap for Abstraction. The chat-search study's finding that visible failure broke the fixedness is the human-substrate version of the same loop running by accident.

For Rationality, the gap is the cost of the loop that supplies disconfirming evidence the reasoner will not sample for itself.

A confirmation-biased reasoner's posterior is uninformative when its evidence stream lacks disconfirming mass, even with a correct update rule. It cannot fix this from inside, because the very bias that needs fixing governs what it draws.

The external loop is a falsification loop: an independent process that constructs tests aimed at breaking the current hypothesis and injects them into the evidence stream, restoring the {% katex() %}\mathbb{E}[\ell_-]{% end %} that confirmation bias drives to zero. Its latency and compute are the portability gap for Rationality.

One requirement on that loop matters most, because it rules out the easiest wrong implementation. Running the agent's existing test suite again is not a falsification loop, however many times it runs. A suite the agent was already passing has, by construction, no disconfirming mass left in it for the current hypothesis. The loop has to generate tests aimed at the specific abstraction the agent is currently holding, probing exactly the assumptions that abstraction is not currently being checked against, never at the abstraction in general.

That generation problem is old, and a control plane does not have to solve it from nothing. Three existing infrastructure patterns already generate inputs aimed at breaking a specific claim. Property-based testing generates random cases from a stated specification of what should hold, with no fixed list of examples someone already believed would pass {{ cite(ref="12", title="Claessen, K. & Hughes, J. (2000). QuickCheck: A Lightweight Tool for Random Testing of Haskell Programs, Proceedings of the Fifth ACM SIGPLAN International Conference on Functional Programming (ICFP), 268-279") }}. Fuzzing generates malformed or unexpected input specifically to surface the cases a hand-written suite never thought to check {{ cite(ref="13", title="Miller, B.P., Fredriksen, L. & So, B. (1990). An Empirical Study of the Reliability of UNIX Utilities, Communications of the ACM 33(12), 32-44") }}. Chaos engineering runs the same logic against a live system, injecting real failures to find the assumptions an architecture rests on without saying so, before an uncontrolled failure finds them {{ cite(ref="14", title="Basiri, A., Behnam, N., de Rooij, R., Hochstein, L., Kosewski, L., Reynolds, J. & Rosenthal, C. (2016). Chaos Engineering, IEEE Software 33(3), 35-41") }}.

None of the three was built for Rationality's asymmetric-updating case specifically, and none is cited here as evidence for anything beyond its own domain. What they share with the falsification loop this post specifies is the one property that actually matters: generation aimed at a claim's weak points, unlike sampling from what the claim-holder already expects to see. Wiring a falsification loop for an LLM reasoner does not require inventing that generation mechanism. It requires pointing an existing one, property-based generation against the abstraction's stated invariants, or fuzzing against its input contract, at the specific hypothesis the agent is currently holding.

What makes this hard is that it cannot be done by consulting the abstraction itself. The very thing that needs probing is the boundary of what the abstraction was never built to represent, and an abstraction, by definition, carries no description of what it left out. Constructing genuine disconfirming evidence therefore requires the same operation the sufficiency identity already named as the only remedy for a stale abstraction. The reasoner has to return to the raw data the abstraction discarded and ask what could be true there that the current frame would not detect. Rationality's falsification loop and Abstraction's re-derivation loop are, in this sense, one operation aimed at two different symptoms of the same failure to keep a summary current.

As in [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md), the full warrant for why these loops are not optional scaffolding is not established here. Proving a self-certification limit for even one property, and generalizing it further, is a separate undertaking this post does not attempt.

## The Property Verdict Ledger

The series accumulates one artifact across the four posts that introduce its properties, a ledger with entries added post by post. [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md) entered Noticing and Simulation. This post enters Abstraction and Rationality, keeping the same six fields for each.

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

The Exact-versus-Approximate field carries the three-layer discipline into the ledger exactly as it did in [Noticing and the Cost of Not Knowing Enough](@/blog/2026-08-29/index.md). The theorems are exact and substrate-free. The mapping of each theorem onto its two measured failures is a fit. The claim that each pair of failures is one phenomenon is an approximation, offered as an estimate.

Both verdicts are negative, and neither is an insult to systems that do real work. They are precise statements that two specific properties, keeping a summary current as the target moves and updating on evidence without a thumb on the scale, are absent in the direction the theorems predict and the studies measure.

The Control-Plane Consequence field is what makes the ledger a gate as well as a diagnosis, and both consequences entered here are buildable.

The Abstraction consequence is a re-abstraction loop that keeps the raw data and re-derives sufficiency on divergence, because the agent provably cannot detect its own stale summary. The Rationality consequence is a falsification loop that manufactures the disconfirming evidence the agent will not draw, because the agent's asymmetry governs its own sampling. Both loops have a cost, and those costs are the portability gaps named above.

The philosophy in this post exists to justify where the two gates are drawn. It does not replace them.

## What This Post Did Not Claim

Because both parallels are seductive, the argument closes by listing what has deliberately not been asserted, since the omissions are as load-bearing as the claims.

- It has not been claimed that the agents are "as rigid as people" or "as biased as people." The human and agent effects were measured on different apparatuses, and their magnitudes are not commensurable across the substrate boundary in any way this post can defend. It has been claimed only that each pair of effects shares a defining signature, a reused abstraction on one hand and an asymmetric update on the other, and that each is consistent with the same Layer 1 bound.

- It has not been claimed that the chat-search study measured an agent's internal fixedness. That study measured human participants using an LLM system. It is cited as a rigorous measurement of the fixedness mechanism at the human-agent boundary, consistent with the sufficiency identity, not as proof that the agent itself is functionally fixed in isolation. The distinction is kept deliberately, because collapsing it would be exactly the kind of overclaim the layer discipline exists to prevent.

- It has not been claimed that Abstraction and Rationality are the same property because they fail into each other. They are distinct properties with distinct theorems, and their compounding is a structural observation about the dependency order and not an identity. Abstraction governs what evidence reaches the reasoner. Rationality governs what the reasoner does with it. A system can fail either alone, and the ledger records them as two separate entries for that reason.

- It has not been claimed that the biased and the proper reported confidences stay numerically far apart forever when the favored hypothesis is true. In probability they converge together, both toward certainty. The permanent gap Proposition 2 proves is stated in log-odds, the metric the theorem is actually about. What survives the translation to probability is the directional fact, strict overstatement at every finite step, while the raw size of the gap stays in log-odds.

- It has not been claimed that the two external loops named here are fully justified by this post. Their costs are stated. Their unavoidability is not established here, and a reader who wants the full warrant for why the loops are not optional should not read the consequences given here as complete.

- It has not been claimed that property-based testing, fuzzing, or chaos engineering were built to solve Rationality's asymmetric-updating case, or that any of the three has been shown to satisfy Definition 3's requirements formally. They are cited for a narrower reason: each already generates inputs aimed at a claim's weak points, the one property the falsification loop needs, and a control plane wiring that loop can reuse an existing mechanism.

{% cognitive_map(root="Sufficient Abstraction and the Cost of Asking the Wrong Question Twice") %}
{
  "groups": [
    {
      "theme": "Abstraction: A Summary That Outlived Its Target",
      "c": "mint",
      "points": [
        "A sufficient abstraction is a summary that loses nothing about a stated target. Sufficiency is a threshold, not a trade-off: compression down to it is free, compression past it costs fidelity, and the reasoner's job is to sit exactly on that threshold for whatever target is current.",
        "The sufficiency identity gives the cost of holding an old abstraction past a moved target exactly: the discarded residual carries a specific, positive mutual-information gap with the new target, and the data-processing inequality forbids recovering that gap by any further processing of the abstraction alone.",
        "Duncker's candle problem and Luchins' water-jar experiments measured the human version of this in the 1940s: a container abstraction that hides the shelf inside it, a mechanized formula that hides the simpler solution beside it.",
        "A 2026 benchmark measured the same failure inside agents directly: a roughly 37 percent drop in recovery after tool failures that did not announce themselves, with fault-tolerance scaling 3.66 times slower than basic task execution as models grew larger."
      ]
    },
    {
      "theme": "Rationality: Updating With a Thumb on the Scale",
      "c": "sky",
      "points": [
        "Asymmetric updating is confirmation bias written as arithmetic: confirming evidence stretched by a weight above one, disconfirming evidence shrunk by a weight below one, applied to the same log-odds update Bayes' rule would otherwise govern.",
        "Proposition 2 proves the resulting posterior diverges from the Bayesian one by a gap that grows without bound as evidence accumulates, and past a stated threshold the biased reasoner converges with rising confidence to the false hypothesis while the Bayesian one converges to the true one.",
        "Nickerson's 1998 review cataloged the human version's many guises: selective gathering, selective interpretation, and differential scrutiny of welcome versus unwelcome findings, splitting on inspection into a sampling family and a weighing family.",
        "A 2025 study measured a related signature in two large language models: both shifted with framing, and their support for conflicting reports moved with presentation order while the reports' error rates made no significant difference."
      ]
    },
    {
      "theme": "Two Verdicts, One Discipline",
      "c": "peach",
      "points": [
        "Both theorems are exact and substrate-free, both pairs of measurements independently fit their theorem, and the claim that each pair is one phenomenon, beyond two of the same shape, stays a labeled estimate, never settled fact.",
        "The Abstraction verdict is negative for the same reason twice: the information that would prove a held summary stale was discarded at the moment the summary was made, so no amount of reasoning inside it can surface the proof.",
        "The Rationality verdict is negative because an asymmetric updater's bias governs what it samples, so it cannot manufacture the disconfirming evidence needed to correct itself from inside its own evidence stream.",
        "The post closes by listing what it refuses to claim, including that agents are simply as biased as people, since the two verdicts rest on a shared mathematical signature, with no comparable magnitudes across substrates."
      ]
    },
    {
      "theme": "What Portability Costs Here",
      "c": "rose",
      "points": [
        "The Abstraction gap is the cost of an external loop that keeps the raw data on hand and re-derives sufficiency against the current target whenever a divergence signal appears, since the agent cannot trigger that check on itself.",
        "The Rationality gap is the cost of a falsification loop, an independent process that constructs tests aimed at breaking the reasoner's current hypothesis and injects the disconfirming evidence the reasoner's asymmetry would never sample.",
        "Property-based testing, fuzzing, and chaos engineering already generate inputs aimed at a claim's weak points, so the falsification loop can reuse that existing generation machinery aimed at whatever hypothesis the agent currently holds.",
        "Rerunning a suite the agent already passes is not a falsification loop no matter how many times it runs, because a suite already passed has, by construction, no disconfirming mass left in it to give."
      ]
    }
  ]
}
{% end %}
<details>
<summary>Read the Cognitive Map as plain text</summary>

**Abstraction: A Summary That Outlived Its Target**

1. A sufficient abstraction is a summary that loses nothing about a stated target. Sufficiency is a threshold, not a trade-off: compression down to it is free, compression past it costs fidelity, and the reasoner's job is to sit exactly on that threshold for whatever target is current.
2. The sufficiency identity gives the cost of holding an old abstraction past a moved target exactly: the discarded residual carries a specific, positive mutual-information gap with the new target, and the data-processing inequality forbids recovering that gap by any further processing of the abstraction alone.
3. Duncker's candle problem and Luchins' water-jar experiments measured the human version of this in the 1940s: a container abstraction that hides the shelf inside it, a mechanized formula that hides the simpler solution beside it.
4. A 2026 benchmark measured the same failure inside agents directly: a roughly 37 percent drop in recovery after tool failures that did not announce themselves, with fault-tolerance scaling 3.66 times slower than basic task execution as models grew larger.

**Rationality: Updating With a Thumb on the Scale**

5. Asymmetric updating is confirmation bias written as arithmetic: confirming evidence stretched by a weight above one, disconfirming evidence shrunk by a weight below one, applied to the same log-odds update Bayes' rule would otherwise govern.
6. Proposition 2 proves the resulting posterior diverges from the Bayesian one by a gap that grows without bound as evidence accumulates, and past a stated threshold the biased reasoner converges with rising confidence to the false hypothesis while the Bayesian one converges to the true one.
7. Nickerson's 1998 review cataloged the human version's many guises: selective gathering, selective interpretation, and differential scrutiny of welcome versus unwelcome findings, splitting on inspection into a sampling family and a weighing family.
8. A 2025 study measured a related signature in two large language models: both shifted with framing, and their support for conflicting reports moved with presentation order while the reports' error rates made no significant difference.

**Two Verdicts, One Discipline**

9. Both theorems are exact and substrate-free, both pairs of measurements independently fit their theorem, and the claim that each pair is one phenomenon, beyond two of the same shape, stays a labeled estimate, never settled fact.
10. The Abstraction verdict is negative for the same reason twice: the information that would prove a held summary stale was discarded at the moment the summary was made, so no amount of reasoning inside it can surface the proof.
11. The Rationality verdict is negative because an asymmetric updater's bias governs what it samples, so it cannot manufacture the disconfirming evidence needed to correct itself from inside its own evidence stream.
12. The post closes by listing what it refuses to claim, including that agents are simply as biased as people, since the two verdicts rest on a shared mathematical signature, with no comparable magnitudes across substrates.

**What Portability Costs Here**

13. The Abstraction gap is the cost of an external loop that keeps the raw data on hand and re-derives sufficiency against the current target whenever a divergence signal appears, since the agent cannot trigger that check on itself.
14. The Rationality gap is the cost of a falsification loop, an independent process that constructs tests aimed at breaking the reasoner's current hypothesis and injects the disconfirming evidence the reasoner's asymmetry would never sample.
15. Property-based testing, fuzzing, and chaos engineering already generate inputs aimed at a claim's weak points, so the falsification loop can reuse that existing generation machinery aimed at whatever hypothesis the agent currently holds.
16. Rerunning a suite the agent already passes is not a falsification loop no matter how many times it runs, because a suite already passed has, by construction, no disconfirming mass left in it to give.

</details>

Before trusting any agent's answer, check two things directly. First, has the target moved since the agent formed its working summary, and if it has, was the summary re-derived against the new target or carried forward from the old one? A summary carried forward has already discarded the residual the new target needs, and the data-processing inequality guarantees the agent cannot recover it by thinking harder. Second, what is the disconfirming mass in the evidence the agent actually saw? If every test it ran was a test it was built to pass, its confidence measures its sampling and nothing in its fix. It will climb to certainty on a false answer exactly as readily as on a true one. A belief that has never met evidence able to lower it, and a belief that has survived such evidence, look identical on the page. They stop looking identical the moment the target you actually have, and the counterexample you never sampled, arrive together.

---
<sup>[1]</sup> Zhu, D., Ma, X., Shen, Y., Li, X., Zhao, Y., Wang, S., Yan, L. & Yin, D. (2026). *When Tools Fail: Benchmarking Dynamic Replanning and Anomaly Recovery in LLM Agents.* arXiv:2606.05806.

<sup>[2]</sup> Liu, J., Karimnazarov, J. & White, R. W. (2025). *Trapped by Expectations: Functional Fixedness in LLM-Enabled Chat Search.* arXiv:2504.02074.

<sup>[3]</sup> Fisher, R. A. (1922). *On the Mathematical Foundations of Theoretical Statistics.* Philosophical Transactions of the Royal Society A, 222, 309-368.

<sup>[4]</sup> Cover, T. M. & Thomas, J. A. (2006). *Elements of Information Theory,* 2nd edition. Wiley (data-processing inequality and mutual-information chain rule, Chapter 2).

<sup>[5]</sup> Manheim, D. & Garrabrant, S. (2018). *Categorizing Variants of Goodhart's Law.* arXiv:1803.04585.

<sup>[6]</sup> Duncker, K. (1945). *On Problem-Solving.* Psychological Monographs, 58(5), whole No. 270.

<sup>[7]</sup> Luchins, A. S. (1942). *Mechanization in Problem Solving: The Effect of Einstellung.* Psychological Monographs, 54(6), i-95.

<sup>[8]</sup> Putnam, H. (1988). *Representation and Reality.* MIT Press (Chapters 5-6, the reconsideration of functionalism).

<sup>[9]</sup> Li, H., Wang, Y. & Yang, X. (2025). *Cognitive Biases in Artificial Intelligence: Susceptibility of a Large Language Model to Framing Effect and Confirmation Bias.* Journal of Psychological Science, 48(4), 892-906.

<sup>[10]</sup> Popper, K. (2002 [1959]). *The Logic of Scientific Discovery.* Routledge Classics.

<sup>[11]</sup> Nickerson, R. S. (1998). *Confirmation Bias: A Ubiquitous Phenomenon in Many Guises.* Review of General Psychology, 2(2), 175-220.

<sup>[12]</sup> Claessen, K. & Hughes, J. (2000). *QuickCheck: A Lightweight Tool for Random Testing of Haskell Programs.* Proceedings of the Fifth ACM SIGPLAN International Conference on Functional Programming (ICFP), 268-279.

<sup>[13]</sup> Miller, B. P., Fredriksen, L. & So, B. (1990). *An Empirical Study of the Reliability of UNIX Utilities.* Communications of the ACM, 33(12), 32-44.

<sup>[14]</sup> Basiri, A., Behnam, N., de Rooij, R., Hochstein, L., Kosewski, L., Reynolds, J. & Rosenthal, C. (2016). *Chaos Engineering.* IEEE Software, 33(3), 35-41.
