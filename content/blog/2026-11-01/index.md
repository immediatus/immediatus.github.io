+++
authors = ["Yuriy Polyulya"]
title = "Two Setpoints for One Number"
description = "The documentation warns against letting the horizontal and vertical pod autoscalers share a CPU number, and it is right: each hits its target while the deployment multiplies under a flat capacity dashboard. This post shows why, with a test process control kept for exactly this pairing. It finds a band where both could rest that most measured cloud machines miss, a recommended split that is safe but for an old collector's corner, and a permitted one that works only while latency ignores CPU."
date = 2026-11-01
updated = 2026-12-06
slug = "correct-in-isolation-part1-two-setpoints-for-one-number"
draft = false

[taxonomies]
tags = ["distributed-systems", "kubernetes", "control-theory", "formal-methods", "systems-thinking"]
series = ["correct-in-isolation"]

[extra]
update_note = "Census and scale data refreshed for the full series release"
toc = false
series_order = 1
series_title = "Correct in Isolation: Why Correct Parts Fail Together, and How to Find the Seams"
series_repo = "https://github.com/immediatus/experiments/tree/main/correct-in-isolation"
series_doi = "10.5281/zenodo.24808324"
repo = "https://github.com/immediatus/experiments/blob/main/correct-in-isolation/docs/part1-two-setpoints-for-one-number.md"
series_description = """<div class="series-lede">When every part meets its contract, the contract stops describing the system.</div>The most dangerous sentence in a design review is "every component is correct", because it is usually true. Every mechanism in a control plane passes its own tests, and its documentation warns about the pairings its authors thought of. This series is about the rest: the signal, the clock, the queue, the assumption and the order that correct parts share and nobody owns. Each part finds where the whole fails while every part keeps its word, and prices the patch the documentation offers. The last shows why a review of pairs finds the cause but not the blast radius, and what to test instead. Behind it is an open archived experiment: Kubernetes' documented rules simulated against exact math and formal models, measured on public cloud traces and the most starred Helm charts. Its admission failures are replayed, and sustained re-listing observed, on Kubernetes' own API server. Its models and simulations rerun byte for byte, and every part names the cluster observation that would prove it wrong."""
+++

The deployment's CPU utilization sits at 51% against a target of 50%. The vertical autoscaler's recommendation sits at its documented 15% above each pod's 90th-percentile usage. Neither autoscaler's status reports a problem. Both are doing what their documentation says, and both are right.

Three days ago the replica count jumped from 157 to 267. Three days before that it jumped from 92 to 157. Each jump came without a change in traffic, and between jumps nothing moved at all.

The numbers come from a model of an ordinary service, the first of the specimens this series carries through its six parts. Ten pods carry a steady load under the Kubernetes Horizontal Pod Autoscaler, holding CPU utilization at 50%. The Vertical Pod Autoscaler sizes the same pods' CPU requests from their usage. Each controller follows its documented rule, with documented defaults. Demand never moves.

A few terms carry the rest of the post. A pod is one running copy of a service, and a deployment keeps a chosen number of identical pods, its replicas. Each pod declares a CPU request, the share of a machine reserved for it, and may have a limit, the ceiling the kernel enforces on its use; its utilization is the CPU it uses divided by that request. The horizontal autoscaler changes the number of replicas to hold average utilization at a target. The vertical autoscaler changes each pod's request so that it sits a margin above the pod's recent usage.

In that model the replica count climbs a staircase. Every three days and eight hours it steps up by about 70%. It stops only when the per-pod request reaches the smallest recommendation the vertical autoscaler will make, at 800 times the original count. Through all of it, the total CPU the deployment requests stays within 3% of where it started. The utilization graph is flat. The bill that grows is everything a pod costs beyond its CPU: its share of every node's memory, its sidecars, its scheduling work, its address in the network.

The vertical autoscaler's documentation warns against exactly this pairing. It is the only pairing with another autoscaler it warns against; its other warnings concern configuration mistakes of other kinds. This post asks why that warning holds, what it leaves out, and whether the pairing the same documentation recommends instead is safe. The answer to the last question is: only while two resources stay independent, or while the memory it watches grows only with the data a program actually keeps. Where it does not, the vertical autoscaler's own rule pushes the pair toward the point where it fails.

The post also asks what a steady load hides. Each autoscaler's guarantee can be proved against a world that holds still, and the drift above lives in that world. A real load has a tail of busy moments, and the two autoscalers read it differently: one averages it away and the other sizes from it. With the tail in the model, the same settings drift up, rest, drift down and rest again as the load grows burstier. A supervisor can steer the pair through that map, and it brings limits of its own.

Read together, the answers make a map of the ground two autoscalers share. A narrow band of targets lets both rest. Below it the ground gives way to the staircase, and nothing on a dashboard marks the edge. The split the documentation recommends is solid almost everywhere, with one cliff, reached only through the heap. Along the way the post gives the readings that tell an operator which of these regions a deployment is standing in.

Failures of this shape have been counted. Tang and six coauthors studied failures whose root cause lies between systems, with "each system inspected in isolation" behaving "correctly as per its specification", and found them behind 11 of 55 incidents at Google, Azure and AWS{{ cite(ref="1", title="Tang, L. and six coauthors (2023) -- Fail through the Cracks: Cross-System Interaction Failures in Modern Cloud Systems, EuroSys 2023") }}. This series asks the formal question their count leaves open. For each kind of thing two mechanisms share, it asks for the condition under which the composite fails, and a test that finds it. What it adds is a measure and a test. Each failure gets a seam, the thing two mechanisms share, and a size, the fewest mechanisms it needs to appear; each seam gets a test of the whole system that decides it and a ratio that says how near a cluster is. Tools that verify one controller at a time prove each loop's own contract, and the first tools that check several controllers together explore their code at small scale. Neither states the composite's condition as a band or a ratio an operator can compute.

The seam in this post needs two mechanisms, and the documentation's one warning names exactly those two. That leaves a question the form of the warning cannot answer. A review that checks every pair of mechanisms and passes them all has shown that no seam lives between two of them. Whether it has shown anything about three is open, and nothing in this post settles it.

<div class="recap-box">
<span class="recap-label">In brief</span>
<ul>
<li><strong>The belief.</strong> Each autoscaler is tuned and tested, so two of them on one deployment are safe.</li>
<li><strong>The mechanism.</strong> Both autoscalers steer one number, CPU utilization: the horizontal one holds it at its target, the vertical one at 0.870 by default, and the pair can rest only where the two agree.</li>
<li><strong>The size.</strong> Two: a check of the pair finds it, and the documentation's one warning is that check.</li>
<li><strong>The law.</strong> The pair rests only for targets from 0.791 to 0.966 on a steady load. For 87.5% of 214,444 measured Azure machines, a 50% target sits below that band.</li>
<li><strong>The bill.</strong> In the model the replica count doubles every 99.9 to 109.5 hours while the CPU requested stays flat; ten replicas become 6,680 in 30 days. The split the documentation recommends loses its pairing only under the Parallel garbage collector, whose cost climbs as the heap fills; G1, Shenandoah and ZGC never reverse it.</li>
<li><strong>The gap.</strong> Each autoscaler's guarantee is proved against a partner that holds still. With the partner moving, a burstier load can reverse the drift, and what the vertical autoscaler remembers moves the staircase in time: 6,680 replicas after 30 days with no memory, 1,099 with one remembered burst.</li>
<li><strong>The intervention.</strong> A supervisor that resets the vertical margin from usage halts the drift at 19 replicas when it acts hourly; where the right margin would be negative, it cannot act.</li>
<li><strong>Where you stand.</strong> Replicas rising in steps every 79.7 hours while requested CPU stays flat and the vertical recommendation falls by the same ratio: drift, not growth.</li>
</ul>
</div>

<details>
<summary>Notation used in this part</summary>

Each part's symbols are its own: a letter that appears in another part, such as {% katex() %}\lambda{% end %} or {% katex() %}r{% end %}, means there only what that part's list says.

**A shared signal**

- {% katex() %}N{% end %} and {% katex() %}r{% end %} - the replica count and the CPU request of one pod
- {% katex() %}D{% end %} and {% katex() %}u = D/(N r){% end %} - the deployment's CPU demand and its utilization
- {% katex() %}u_h{% end %} and {% katex() %}\text{tol}{% end %} - the horizontal autoscaler's target and its tolerance, 0.1 by default
- {% katex() %}\delta_v{% end %} - the vertical autoscaler's update tolerance: how far the target may sit from a running pod's request, relative to that request, before the request is updated, at most 0.1
- {% katex() %}v = 1/((1+m)q){% end %} - the utilization the vertical loop holds at its target request, 0.870 at the defaults on a steady load
- {% katex() %}R_h{% end %} and {% katex() %}R_v{% end %} - the rest sets of Definition 1, the states in which the horizontal and the vertical loop take no action
- {% katex() %}m{% end %} and {% katex() %}q{% end %} - the vertical autoscaler's margin fraction, 0.15 by default, and the ratio of the usage percentile it sizes from to mean usage
- {% katex() %}h{% end %} and {% katex() %}p{% end %} - the half-life of the vertical autoscaler's usage history, 24 hours by default, and the usage percentile it sizes from, 0.9 by default
- {% katex() %}s^\ast{% end %}, {% katex() %}F{% end %} and {% katex() %}T_{\text{dbl}}{% end %} - the interval between the steps of the replica staircase, the factor each step multiplies the replica count by, and the time the count takes to double
- {% katex() %}b{% end %} - the width ratio of the vertical recommender's histogram buckets, 1.05 in its current implementation
- {% katex() %}A_0{% end %}, {% katex() %}H_0{% end %} and {% katex() %}r_s{% end %} - the weight the vertical recommender's histogram remembers above the current usage, its whole weight, both in units of one sample at the start, and the samples it takes an hour
- {% katex() %}G{% end %} and {% katex() %}\lambda_{11}{% end %} - a steady-state gain matrix and Bristol's relative gain of its first loop
- {% katex() %}\Lambda{% end %} - Bristol's relative gain array, {% katex() %}G \circ (G^{-1})^{\mathsf{T}}{% end %}
- {% katex() %}\beta{% end %} and {% katex() %}\theta{% end %} - the elasticity of CPU use with respect to the heap over its live set, which the memory request sets through the limit, and the share of memory use that grows in proportion to per-pod load
- {% katex() %}\theta_L{% end %} and {% katex() %}\xi{% end %} - the share of a runtime's live set that grows in proportion to per-pod load, and the elasticity of observed memory with respect to the memory request
- {% katex() %}r_{\text{mem}}{% end %}, {% katex() %}L{% end %} and {% katex() %}c_{\text{pod}}{% end %} - a pod's memory request, its runtime's live set and its CPU use, in the split pairing
- {% katex() %}s_H{% end %} - the heap's share of the memory the vertical loop observes
- {% katex() %}\xi_H{% end %} and {% katex() %}\theta_{\text{off}}{% end %} - the heap's own elasticity with respect to its limit, and the elasticity with which memory outside the heap follows per-pod load
- {% katex() %}\gamma{% end %} - the elasticity of a pod's service rate with respect to its CPU request, on a custom metric
- {% katex() %}\varepsilon{% end %} and {% katex() %}\mu(r){% end %} - a custom metric's elasticity with respect to load per unit of service, and a pod's service rate at request {% katex() %}r{% end %}
- {% katex() %}\sigma{% end %} and {% katex() %}z_p{% end %} - the shape of a lognormal factor on per-pod usage, and the standard normal quantile of the percentile {% katex() %}p{% end %}
- {% katex() %}q_{\text{edge}}{% end %} - the value of {% katex() %}q{% end %} at an edge of the rest band for a given target, where Proposition 5 places a change of regime
- {% katex() %}T{% end %} - the period, in hours, at which the supervisor re-estimates {% katex() %}q{% end %} and resets the margin
- {% katex() %}\Phi{% end %} - a composite's history statistic: the least function of its past that, added to the observed state, makes it Markov again

**The tags**

- L1 · Bound, L2 · Fit, L3 · Estimate and L4 · Measured - the tag on each paragraph: a proof or a cited fact, a judgment or approximation the text argues for, a worked example computed from the model, and a number read from real data, such as a public trace, the census of published charts or a run of released Kubernetes binaries
- *The numbers in full* - a drawer after a result holds every figure behind it; the body is the authority, and In brief, the map, the ledger and the claim drawer summarize it

</details>

## The Belief: Each Autoscaler Is Tuned and Tested

The horizontal autoscaler changes how many pods a deployment runs. The vertical autoscaler changes how much CPU and memory each pod asks for. They are part of the Kubernetes project. Both are documented, widely deployed and individually well understood. A team that wants a deployment to grow wider under load and to stop wasting requests at rest has an obvious move: run both.

{{ layer(n=1, type="Bound", id="the-warning-as-written") }}The vertical autoscaler's documentation warns against exactly this pairing, and against no other pairing with an autoscaler. Its known limitations say it "should not be used with the Horizontal Pod Autoscaler (HPA) on the same resource metric (CPU or memory) at this moment", and allow the two together on separate resources or on custom and external metrics{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Vertical Pod Autoscaler") }}. The FAQ names the configuration it recommends: "Memory-only VPA with CPU-based HPA", which "prevents conflicts between VPA and HPA".

{{ layer(n=1, type="Bound", id="the-warning-was-wider") }}The warning used to be broader. A 2023 issue in the project's tracker quotes the limitation as it then read: the Vertical Pod Autoscaler "should not be used with the Horizontal Pod Autoscaler (HPA) on CPU or memory at this moment"{{ cite(ref="3", title="The Kubernetes Authors (2023) -- Can the VPA and HPA be used together on separate resource metrics? Issue #6247") }}. The question in that issue is whether the two can be combined on different resources. Today's wording permits exactly that. Nothing here claims the issue caused the change; the record shows only that the warning now covers one pairing where it once covered two resources.

{{ layer(n=2, type="Fit", id="what-the-warning-implies") }}A warning of this shape implies a belief about the rest of the space. It names one configuration that fails and one that works. Everything it does not name is left to the reader's sense that each autoscaler, tested on its own, will behave when combined. That is a reasonable simplification. The documentation cannot list every pairing, and most pairings it does not list are fine. The cost of the simplification is that the warning says what fails without saying why, so a reader cannot tell which unlisted configurations share the reason.

The reason is the subject of this post. Once it is written as a condition, the documented warning becomes one case of it, the documented recommendation becomes another, and the condition says where the recommendation stops being safe.

## What Two Correct Mechanisms Can Share

This series takes the mechanisms of one control plane and asks what happens between them. Each mechanism has a documented contract: what it reads, what it changes, how fast, and what it assumes about the rest of the system. Each passes its own tests. The question is what their tests cannot see.

The question needs an object to ask it about. A mechanism, for this series, is its documented interface and nothing else, the five components Definition 0 below lists.

<span id="def-0"></span>
<details>
<summary>Definition 0 -- Mechanism: the five interface components a mechanism is defined by</summary>

**Definition 0** (Mechanism). *A mechanism is defined by five interface components:*

- *its signals: what it senses;*
- *its timing: how often it acts and how long its actions take to arrive;*
- *its state footprint: what it reads and what it writes;*
- *its contract: what it assumes about its environment, and what it guarantees in return;*
- *its position: where it sits in any sequence of mechanisms applied to the same object.*

*Two mechanisms share a* seam *when one of these components overlaps, and the five overlaps give the five seams. A shared signal: both sense one quantity. A shared time scale: their timing is comparable. Shared state: one writes what the other reads. A shared assumption: one assumes what the other's guarantee discharges. A shared order: both transform one object in sequence.*

</details>

{{ layer(n=2, type="Fit", id="five-seams-within-the-model") }}The five seams are the series' model, not a result. Definition 0 lists what the series counts as a mechanism's interface, and the seams are the overlaps that list can name; nothing proves that interactions run only through them. An interaction the contracts do not record, a shared physical resource nobody wrote down as state, for example, lies outside the model until someone writes it down. The five components are also not disjoint as wires: signals, contracts and positions are all realized by reading and writing state. They differ as mathematical objects. A shared signal is a matter of steady-state gains. Timing is a matter of delays and the frequencies they reach. State is a matter of how much one mechanism's output feeds another's input under load. A contract is a temporal implication. Position is composition of operators. Each part of this series isolates one of them and holds the others fixed.

{{ layer(n=2, type="Fit", id="order-of-the-seams") }}The series takes the seams from loops to structure. Three are feedback loops that share something: a signal, a time scale and state. Then come the dependencies among components, and last the composition of the functions that edit one object. That is not the order in which they bind, the order in which each seam's failure condition first comes true in a running system. A shared signal binds at steady state, a shared time scale in a transient, shared state under overload and a shared assumption at recovery. A shared order binds at every admission, so like the signal it needs no event to show itself.

The series works in a gap between two ways of making a control plane trustworthy. Formal methods prove a component's contract against a model of its world, and the model is bounded and deterministic: a fixed partner, a steady load, a known set of states. Reactive control loops make no such assumption. They watch metrics, cross thresholds and repair after the fact. Between the two lie the failures neither covers. They are transitions that appear only past a critical setting, behavior that depends on the tail of the load rather than its mean, and cascades that need scale to exist.

Each part therefore follows one arc. It states a mechanism's contract as a property and proves it in isolation, the formal side. It reads the mechanism as it ships today, the reactive side. It derives what the composite does in the gap: a sudden edge, a dependence on the tail, memory, or a cascade at scale. And it closes with an intervention. Every claim is typed in one of four layers, a bound, a fit, an estimate from the model or a measurement from real data, and paired with the observation that would refute it. Each trade-off is traced as a frontier, the settings that no other setting beats on both of its costs, which moves with load, tail and scale and is sequenced by which constraint binds first. And where a closed loop can move the system along that frontier, the part designs it and prices its seams, because an autonomic controller is a mechanism too.

The specimen is Kubernetes, and it is evidence rather than subject. Every claim about a mechanism cites its documented contract where one exists: an API reference, the official documentation or a published design document. Where the contract leaves behavior open, the condition is derived for the worst case the contract allows. Where the current release fixes what the contract leaves open, the post says so and cites the release. Defaults enter as parameters with their documented values, and every law is stated for the class of mechanism it belongs to.

The belief under test across the series is the oldest one engineers hold about complexity: that a system built from correct parts is correct. Herbert Simon gave it its theoretical license in 1962{{ cite(ref="4", title="Simon, H.A. (1962) -- The Architecture of Complexity, Proceedings of the American Philosophical Society 106") }}. His argument was that complex systems are hierarchies of nearly decomposable parts. Subsystems interact strongly inside and weakly between, so their short-run behavior can be studied one at a time and their coupling matters only in the long run. That reading underwrites modular design. This series reads it as a statement about frequencies. It asks what happens to parts that are feedback loops, since a feedback loop is a device for making the long run arrive.

[The Boolean Fallacy](@/blog/2026-07-22/index.md) showed one static version of the problem: calls that are each correct composing into a verdict that is wrong. This series follows the dynamic version, in which the parts are not verdicts but controllers, queues and admission plugins, each running its own loop against a world the others are also changing.

## The Two Rules as Documented

Both controllers publish their rules, and the documentation states both in full.

{{ layer(n=1, type="Bound", id="the-horizontal-rule") }}The horizontal autoscaler's documentation gives its rule as a ratio. The desired replica count is the current count multiplied by the current metric over the desired metric, rounded up. The controller takes no action while that ratio is within "a configurable tolerance ... 0.1 by default" of one. It evaluates the rule once per sync period, 15 seconds by default{{ cite(ref="5", title="The Kubernetes Authors (2026) -- Kubernetes documentation and the Kubernetes 1.37 release, kubernetes.io") }}. [One Bit per Dead Time](@/blog/2026-10-04/index.md) showed how much the documented summary leaves out on a saturated metric. None of that matters here: the load in this post is steady and well below saturation, which is the regime in which the one-line rule and the controller agree.

{{ layer(n=1, type="Bound", id="the-vertical-rule") }}The vertical autoscaler has three parts: a recommender that computes each pod's target request from its usage, an updater that applies new targets to running pods, and an admission controller that sets them on new ones. The recommender's rule comes down to four numbers, each a documented default{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Vertical Pod Autoscaler") }}. It takes the 90th percentile of a pod's CPU usage and adds a safety margin of 15%. Old samples lose half their weight every 24 hours, so the percentile is read from a decaying history. And no recommendation falls below 25 millicores, 25 thousandths of a CPU core.

Both rules can be written in a single line each. Let {% katex() %}D{% end %} be the deployment's CPU demand in cores, {% katex() %}N{% end %} its replica count and {% katex() %}r{% end %} the CPU request of one pod. Utilization is demand over requested capacity:

{% katex(block=true) %}
u = \frac{D}{N\,r}
{% end %}

where:

- {% katex() %}D{% end %} - the CPU the deployment uses, in cores
- {% katex() %}N{% end %} - the number of pods
- {% katex() %}r{% end %} - the CPU each pod requests, in cores

The horizontal loop changes {% katex() %}N{% end %} until {% katex() %}u{% end %} is within the tolerance of its target {% katex() %}u_h{% end %}. The vertical loop changes {% katex() %}r{% end %} until it equals {% katex() %}(1+m){% end %} times a usage percentile per pod. If the percentile is {% katex() %}q{% end %} times mean usage per pod, the vertical loop's target request is

{% katex(block=true) %}
r^\ast = (1+m)\, q\, \frac{D}{N}
{% end %}

and at that request the utilization is {% katex() %}u = 1/((1+m)q){% end %}. That is the whole of the problem. Both loops hold the same number. Each holds it at a value of its own.

{{ layer(n=2, type="Fit", id="what-q-is") }}The ratio {% katex() %}q{% end %} is a property of per-pod usage, not of either controller, and the horizontal loop shapes it. A load that rises and falls over hours is mostly absorbed by the horizontal loop, which changes the replica count so that each pod's usage stays near the target. What the vertical loop's histogram sees is what the horizontal loop leaves behind: variation within the tolerance band, and fluctuations faster than the horizontal loop can answer. For a load that varies only slowly, {% katex() %}q{% end %} therefore stays close to one, and the vertical loop's resting utilization close to 0.870. Fast fluctuations raise {% katex() %}q{% end %} and lower that utilization: 0.725 at {% katex() %}q = 1.2{% end %} and 0.580 at {% katex() %}q = 1.5{% end %}. The propositions below take {% katex() %}q{% end %} as given. Because the horizontal loop shapes it, a deployment rests only where the band computed from the {% katex() %}q{% end %} its own pod count leaves behind contains the target, a fixed point; the band is that fixed point whenever {% katex() %}q{% end %} does not move with the pod count. The case in which the two loops are furthest apart is the case the horizontal loop works hardest to produce.

> **Physical translation.** Two thermostats in one room, one controlling a radiator and one controlling a window, read the same thermometer. One is set to 20 degrees and the other to 22. Neither is broken, and each does what its manual says. The radiator heats until the room passes 20 and stops; the window stays shut until the room passes 22. Between 20 and 22 nothing moves. Set them the other way round, the radiator to 22 and the window to 20, and the radiator runs while the window stays open. Each thermostat is correct. The room's temperature is the one thing both are trying to own. The rest band below is the first arrangement, where the two settings leave room for both to rest; a 50% target is the second, and the pair acts against itself without end.


<span id="the-model"></span>
<details>
<summary>The model and its sources: what every result of this post assumes, and where each assumption comes from</summary>

- *The horizontal loop* acts when utilization over its target leaves 1 ± 0.1, every 15 seconds. It adds at most the larger of 100% and four pods, with pods not yet ready counted at zero. Source: the autoscaling documentation.
- *The vertical loop* recommends 1.15 times the 90th percentile of a usage histogram whose samples halve in weight every 24 hours, and keeps requests and limits in their original ratio. Source: the Vertical Pod Autoscaler's README.
- *The load* is steady and spread evenly, so per-pod usage is demand over replicas. A modeling choice, relaxed for the tail.
- *The heap* is sized from the memory limit, and collection costs CPU as a function of the heap over its live set. Source: the garbage-collection measurements of Hertz and Berger and of Cai and coauthors.
- *The tail* is per-pod samples equal to the mean times an independent lognormal factor, over many pods, with nothing clipping a sample. A modeling choice, scoped where it is used.

</details>

## Each Rule as a Property

{{ layer(n=2, type="Fit", id="formal-side") }}Each rule above is the kind of contract formal methods can verify. Read as a transition system, each loop has a set of states in which it does nothing, and its guarantee is that it gets there and stays. That guarantee is checked against a world that holds still: a steady demand, a fixed partner, a bounded set of states. The reactive side of the control plane makes no such assumption, and the gap between the two is where this post works.

<span id="def-1"></span>
<details>
<summary>Definition 1 -- Rest Set: the states in which a loop takes no action, and its contract as the property that it eventually stays in them</summary>

**Definition 1** (Rest Set). *For the horizontal loop the rest set is {% katex() %}R_h = \{ (N, r) : |u/u_h - 1| \le \text{tol} \}{% end %}, and for the vertical loop {% katex() %}R_v = \{ (N, r) : |r^\ast/r - 1| \le \delta_v \}{% end %} with {% katex() %}r^\ast = (1+m)\,q\,D/N{% end %} the vertical loop's target request and {% katex() %}\delta_v{% end %} its update tolerance, at most 0.1, which [Where the Two Can Rest](#where-the-two-can-rest) below derives. A loop* settles *when its state satisfies {% katex() %}\Diamond\Box R{% end %}: eventually, and from then on always, it lies in its rest set.*

</details>

{{ layer(n=1, type="Bound", id="temporal-notation") }}The notation is the temporal logic Pnueli introduced for reasoning about programs that run forever, in which {% katex() %}\Diamond{% end %} reads "eventually" and {% katex() %}\Box{% end %} reads "always"{{ cite(ref="6", title="Pnueli, A. (1977) -- The temporal logic of programs, 18th Annual Symposium on Foundations of Computer Science") }}. A property of the form {% katex() %}\Diamond\Box R{% end %} is a liveness property: no finite run can refute it, and a run violates it only by leaving {% katex() %}R{% end %} infinitely often or never reaching it.

<span id="prop-1"></span>
<details>
<summary>Proposition 1 -- Each Loop Settles in Isolation: with demand steady and the other actuator held fixed, each loop stops acting, and each stops inside its rest set when demand is a few replicas' worth or more</summary>

**Proposition 1** (Each Loop Settles in Isolation). *Let demand {% katex() %}D{% end %} be steady and write {% katex() %}x = D/(r u_h){% end %}. With {% katex() %}r{% end %} held fixed, the horizontal loop, if it acts at all, moves monotonically to {% katex() %}N^\ast = \lceil x \rceil{% end %} and then never acts again. It satisfies {% katex() %}\Diamond\Box R_h{% end %} from every starting replica count exactly when {% katex() %}x/\lceil x \rceil \ge 1 - \text{tol}{% end %}, and in particular whenever {% katex() %}x \ge (1-\text{tol})/\text{tol}{% end %}, nine replicas' worth at the default tolerance. With {% katex() %}N{% end %} held fixed and the usage distribution stationary, the vertical loop satisfies {% katex() %}\Diamond\Box R_v{% end %}.*

*Proof.* With {% katex() %}r{% end %} fixed, utilization is {% katex() %}D/(N r){% end %}, a function of {% katex() %}N{% end %} alone. The ratio rule sets {% katex() %}N' = \lceil N u/u_h \rceil = \lceil D/(r u_h) \rceil = N^\ast{% end %}, which does not depend on {% katex() %}N{% end %}. From {% katex() %}N^\ast{% end %} the rule asks for {% katex() %}N^\ast{% end %} again, so whether or not the tolerance lets it act, it never changes the count. There {% katex() %}u/u_h = x/\lceil x \rceil{% end %}, which is at most one, so the state lies in {% katex() %}R_h{% end %} exactly when {% katex() %}x/\lceil x \rceil \ge 1 - \text{tol}{% end %}. Since {% katex() %}\lceil x \rceil < x + 1{% end %}, that holds once {% katex() %}x/(x+1) \ge 1 - \text{tol}{% end %}, that is {% katex() %}x \ge (1-\text{tol})/\text{tol}{% end %}. Below it the loop can stop outside its band: at {% katex() %}x = 4.1{% end %} it holds five replicas at 0.82 of its target. A start that already lies in {% katex() %}R_h{% end %} is never left, so the condition decides only the other starts; one of them is {% katex() %}N^\ast{% end %} itself, which is why it is needed from every starting count. With {% katex() %}N{% end %} fixed and the usage distribution stationary, the decaying histogram's percentile converges to the distribution's, so {% katex() %}r^\ast{% end %} converges. The updater moves {% katex() %}r{% end %} to {% katex() %}r^\ast{% end %} once it leaves the band of {% katex() %}\delta_v{% end %}, and never again once inside it.

</details>

{{ layer(n=2, type="Fit", id="formal-composite") }}Each half of the proposition holds the other loop still, and that is the assumption the composite removes. The pair settles only if {% katex() %}\Diamond\Box (R_h \wedge R_v){% end %} holds, which needs the intersection of the two rest sets to be non-empty and reachable. The rest of this post is that intersection: when it exists, and what the pair does when it does not. A verifier that checked each loop's property against a frozen partner would pass both and miss the composite, because the partner it froze is the one that moves.

{{ layer(n=1, type="Bound", id="tlc-check") }}The series checks these properties with TLC, the model checker for TLA+. It explores every state of a finite specification and returns a counterexample when a property fails{{ cite(ref="7", title="Yu, Y., Manolios, P. & Lamport, L. (1999) -- Model Checking TLA+ Specifications, CHARME 1999, LNCS 1703") }}. The specification fixes demand at 1,000 millicores and starts from every replica count from 1 to 30 with each of seven request sizes, 210 starts in all. It confirms Proposition 1: each loop alone settles from every one of them, after exploring 212 and 239 distinct states for the two loops. With requests of 480 millicores, just over four replicas' worth of demand, it returns the other half of the proposition: from every start but four replicas the horizontal loop ends at five, at 0.83 of its target, and stays there.

{{ layer(n=1, type="Bound", id="p-introduced") }}Where a seam's memory lives in a client's backoff, a timer or a queue of messages, the series checks it a second way. The P language, a language of communicating state machines that Desai and five coauthors introduced{{ cite(ref="7", title="Desai, A., Gupta, V., Jackson, E., Qadeer, S., Rajamani, S. & Zufferey, D. (2013) -- P: Safe Asynchronous Event-Driven Programming, PLDI 2013") }}, models each mechanism as a machine that reacts to events and keeps its own state. Its checker explores the order of the events and the choices each machine makes, from a fixed seed. When no explored schedule breaks a property, that is a finding over those schedules, not a proof. Each model keeps what the mechanism's contract fixes and replaces the rest with a choice wide enough to cover every case the contract allows.

## Two Loops on One Number

The thermostat picture is accurate about the setpoints and silent about the arithmetic. The arithmetic is old and comes from process control, where plants with several actuators and several sensors have had to decide for sixty years which actuator should answer to which sensor.

<span id="def-2"></span>
<details>
<summary>Definition 2 -- Steady-State Gain Matrix: how each controlled output moves with each actuator, at rest, in logarithms</summary>

**Definition 2** (Steady-State Gain Matrix). *For two loops with actuators {% katex() %}x_1, x_2{% end %} and controlled outputs {% katex() %}y_1, y_2{% end %}, the steady-state gain matrix is {% katex() %}G{% end %} with {% katex() %}G_{ij} = \partial y_i / \partial x_j{% end %} at rest. For the autoscalers the actuators are {% katex() %}\log N{% end %} and {% katex() %}\log r{% end %}, and each output is the logarithm of the utilization its loop holds.*

</details>

Logarithms make the products in the utilization formula additive. With both loops holding CPU utilization, both outputs are the same quantity:

{% katex(block=true) %}
y_1 = y_2 = \log u = \log D - \log N - \log r
\qquad\Longrightarrow\qquad
G = \begin{pmatrix} -1 & -1 \\ -1 & -1 \end{pmatrix}
{% end %}

The rows are equal because the outputs are equal. Bristol's 1966 measure of interaction says what that does to the pairing.

<span id="def-3"></span>
<details>
<summary>Definition 3 -- Relative Gain: a loop's gain with the other loop open, over its gain with the other loop closed</summary>

**Definition 3** (Relative Gain, Bristol). *For a nonsingular gain matrix {% katex() %}G{% end %}, the relative gain array is {% katex() %}\Lambda = G \circ (G^{-1})^{\mathsf{T}}{% end %}, the elementwise product of {% katex() %}G{% end %} with the transpose of its inverse. For two loops,*

{% katex(block=true) %}
\lambda_{11} = \frac{1}{1 - \dfrac{G_{12}\,G_{21}}{G_{11}\,G_{22}}}, \qquad
\Lambda = \begin{pmatrix} \lambda_{11} & 1-\lambda_{11} \\ 1-\lambda_{11} & \lambda_{11} \end{pmatrix}
{% end %}

*and {% katex() %}\lambda_{11}{% end %} is the ratio of the first loop's steady-state gain with the second loop open to its gain with the second loop closed. Rows and columns of {% katex() %}\Lambda{% end %} sum to one.*

</details>

{{ layer(n=1, type="Bound", id="bristol-1966") }}Bristol introduced the array as "a new measure of interaction for multivariable process control"{{ cite(ref="8", title="Bristol, E.H. (1966) -- On a new measure of interaction for multivariable process control, IEEE Transactions on Automatic Control 11(1)") }}. His insight was that the right question about a pairing is not how large a gain is but how much it changes when the other loops close. A relative gain of one means closing the other loop leaves this loop's gain alone: the pairing can be designed one loop at a time. A relative gain far above one means closing the other loop shrinks this loop's effective gain, so a loop tuned in isolation becomes sluggish in company. A negative relative gain means closing the other loop reverses the sign of this loop's gain: an action tuned to raise its output lowers it.

The definition reads the meaning straight off the ratio. Nothing about it needs a controller design, a model of dynamics or a simulation. It needs the steady-state gains, which here come from one line of algebra.

<span id="prop-2"></span>
<details>
<summary>Proposition 2 -- One Number, No Pairing: two loops holding the same metric have a singular gain matrix, and no assignment of actuators to outputs is defined</summary>

**Proposition 2** (One Number, No Pairing). *If a horizontal and a vertical autoscaler both hold the CPU utilization of one deployment, their steady-state gain matrix is singular and the relative gain array is not defined. Two integrating loops, loops that keep adjusting until their error is zero, on one output have an equilibrium only when their setpoints coincide; when they coincide, the equilibria form a continuum along which the product {% katex() %}N r{% end %} is fixed and its factors are not.*

*Proof.* Both outputs equal {% katex() %}\log u{% end %}, so the two rows of {% katex() %}G{% end %} are equal and its determinant is zero. An integrating loop rests only where its output equals its setpoint, so both rest only if both setpoints equal the same value of {% katex() %}u{% end %}. If they do, any {% katex() %}(N, r){% end %} with {% katex() %}N r = D/u{% end %} is at rest, and nothing selects among them. If they do not, no {% katex() %}(N, r){% end %} satisfies both, and the loops move until something outside them stops one.

</details>

{{ layer(n=1, type="Bound", id="singular-is-the-warning") }}Proposition 2 is the documented warning, stated as a condition. The documentation says not to pair the two autoscalers on the same resource metric. The proposition says what that pairing is in Bristol's terms. It is two actuators on one output, and the relative gain array can recommend no pairing because the array does not exist.

> **Physical translation.** A car with two accelerator pedals, each pressed by a different driver, each holding the speedometer at a speed of their own choosing. If they choose the same speed, the car holds it, and nothing decides how much each driver presses. If they choose different speeds, the faster driver presses harder and the slower driver lifts off, until one pedal is on the floor and the other is fully released. The speedometer was never the problem. The car has one speed and two people who own it.

The relative gain is a steady-state measure. It says what each loop's gain becomes once the other has settled, and nothing about how the two get there. In this pairing the steady state is the right place to read it.

{{ layer(n=2, type="Fit", id="time-scales-are-far-apart") }}The two loops run on time scales thousands of times apart. The horizontal loop acts every 15 seconds. The vertical loop's history has a half-life of 24 hours. The vertical loop moves a request at most once per percentile delay, the time the 90th percentile of its history takes to let go of an old level, three and a third days at the defaults. That gap is what makes a steady-state test exact enough here. Whenever the vertical loop moves, the horizontal loop has had days to settle. On the vertical loop's time scale the horizontal loop is therefore always at its own steady state, and its gain there is the closed-loop gain the relative gain reads. The reading holds while the horizontal loop's settling time, a few syncs and a pod start, stays far below that interval, 79.7 hours at the defaults. It would weaken if the half-life were cut to minutes, and it says nothing about the hours right after a fix, which [A Fix Applied Mid-Drift](#a-fix-applied-mid-drift) below follows. How a separation of time scales can fail in a different pairing is a separate seam with a separate condition, and nothing in this post depends on it.

## Where the Two Can Rest

Proposition 2 says the setpoints must coincide. The documented rules do not quite require coincidence, because the horizontal loop has a tolerance band. A band turns a point into an interval, and the interval can be computed.

<span id="def-4"></span>
<details>
<summary>Definition 4 -- Setpoint Region: the pairs of horizontal target and vertical margin at which both loops can rest</summary>

**Definition 4** (Setpoint Region). *Fix a load with percentile ratio {% katex() %}q{% end %} and a horizontal tolerance {% katex() %}\text{tol}{% end %}. The setpoint region is the set of pairs {% katex() %}(u_h, m){% end %} of horizontal target and vertical margin fraction at which the two loops on a shared CPU metric have an equilibrium. Moving along the region trades the horizontal target, which sets how much requested capacity is used, against the vertical margin, which sets how much headroom each pod keeps against its own usage.*

</details>

<span id="prop-3"></span>
<details>
<summary>Proposition 3 -- The Rest Band: both loops rest only if the horizontal target lies within a band, set by both loops' tolerances, around the vertical loop's utilization</summary>

**Proposition 3** (The Rest Band). *Let the vertical autoscaler leave a running pod's request alone while its target differs from it by at most {% katex() %}\delta_v{% end %} of the request, as the updater measures it. Two autoscalers on a shared CPU metric, following the documented rules, have an equilibrium if and only if*

{% katex(block=true) %}
\frac{1-\delta_v}{(1+m)\,q\,(1+\text{tol})} \;\le\; u_h \;\le\; \frac{1+\delta_v}{(1+m)\,q\,(1-\text{tol})}
{% end %}

*Equivalently, the setpoint region of Definition 4 is the strip {% katex() %}(1-\delta_v)/(1+\text{tol}) \le u_h (1+m) q \le (1+\delta_v)/(1-\text{tol}){% end %}.*

*Proof.* At its target request {% katex() %}r^\ast{% end %} the vertical loop holds the utilization at {% katex() %}v = 1/((1+m)q){% end %}. Because it leaves a request alone while the target lies within {% katex() %}\delta_v{% end %} of it, relative to the request, it rests at any utilization in {% katex() %}[v(1-\delta_v),\, v(1+\delta_v)]{% end %}. The horizontal loop rests at any utilization in {% katex() %}[u_h(1-\text{tol}),\, u_h(1+\text{tol})]{% end %}. Both rest exactly when the two intervals overlap, which rearranges to the stated inequality.

</details>

{{ layer(n=1, type="Bound", id="the-vertical-tolerance") }}The vertical loop also tolerates some error before it acts. It updates a running pod when the pod's request leaves the recommended bounds, after an out-of-memory kill soon after start, or "For long-running pods (>12h), when recommendations differ significantly (>10%)"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Vertical Pod Autoscaler") }}. The bounds come from the 50th and 95th percentiles of usage. A confidence factor widens the upper one by one over the history's length in days: twice the estimate at one day, 1.14 times at a week{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Vertical Pod Autoscaler") }}. A request is left alone only while both triggers stay quiet, so {% katex() %}\delta_v{% end %} is the smaller of the bounds' relative width and 0.1. For a steady load, whose percentiles coincide, the lower bound closes on the target and the upper one stays above it by one over the days of history. So {% katex() %}\delta_v{% end %} approaches zero only as the history grows. The full threshold of 0.1 holds for about the first ten days, and longer on a variable load. Which of the two bands a running pair obeys is settled after the next two paragraphs.


{{ layer(n=1, type="Bound", id="the-band-at-defaults") }}At the documented defaults, a margin of 0.15 and a tolerance of 0.1, the band is narrow. For a steady load it runs from 0.791 to 0.966, and at most, with the threshold at its upper limit of 0.1, from 0.711 to 1.063. That widening needs the threshold on both sides. On a strictly steady load the recommender's lower bound sits on its target, so a request below the target is updated at once, and only the lower side widens: 0.711 to 0.966.

{{ layer(n=3, type="Estimate", id="the-band-moves-down") }}A more variable load moves the band down: at {% katex() %}q = 1.5{% end %} it runs from 0.527 to 0.644, or from 0.474 to 0.709 with the full threshold. The common targets around a half sit below it for every {% katex() %}q{% end %} from 1 to 1.5.

{{ layer(n=2, type="Fit", id="rest-set-not-reach") }}The band says where both loops can rest, not where a running pair gets to. The vertical loop moves a request to its target in one jump, not to the nearest edge of its tolerance. That lets a running pair step over resting points the widened band contains. Which of them a pair actually reaches is a question about the update rule.

{{ layer(n=1, type="Bound", id="between-the-bands") }}The first move settles which band governs. A pair started from the horizontal loop's own steady state sees a first vertical move that differs from the request by at least {% katex() %}1-(1+m)u_h{% end %}: the horizontal loop rounds its replica count up, so its usage then sits at or below {% katex() %}u_h{% end %}, which only makes the move larger. That is more than the 10% threshold for any target below 0.783 at the defaults, and every later move repeats the ratio, so the pair never lands in the resting points the widened band offers. Between 0.783 and the steady-load band's lower edge, 0.791, a pair whose usage sits at the target sees a first move within the 10% threshold and rests at first, but only while the threshold lasts: on a steady load the recommender's upper bound comes within 10% of its target after about ten days of history, the tolerance shrinks toward zero, and the pair drifts as below the band. The band that decides what a running pair does is the steady-load one, 0.791 to 0.966, and the rest of this post reads targets against it.

<div style="margin:1.5em 0;">
<canvas id="chart-rest-band" role="img" aria-label="Rest band of horizontal targets against q, margin 0.15 and tolerance 0.1, for a steady load and widened by the vertical autoscaler's documented 10 percent update threshold. q 1.0: 0.791 to 0.966, widened 0.711 to 1.063; q 1.1: 0.719 to 0.878, widened 0.647 to 0.966; q 1.2: 0.659 to 0.805, widened 0.593 to 0.886; q 1.3: 0.608 to 0.743, widened 0.547 to 0.818; q 1.4: 0.565 to 0.690, widened 0.508 to 0.759; q 1.5: 0.527 to 0.644, widened 0.474 to 0.709. Filled dots mark targets inside the band for a steady load, open dots targets inside only the widened band." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Where both autoscalers can rest. On a steady load the two loops stop moving only inside the darker band; the lighter band is the most the vertical autoscaler's 10% update threshold can add. Filled dots are common targets inside the band, open dots only inside the lighter one. For a steady load, q = 1, every target of 70% or less sits below both and drifts.</figcaption>
<script>
(function(){var S={"id":"chart-rest-band","h":320,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"band","pts":[[1.0,0.711,1.0],[1.1,0.647,0.966],[1.2,0.593,0.886],[1.3,0.547,0.818],[1.4,0.508,0.759],[1.5,0.474,0.709]],"c":"b","al":0.08},{"t":"band","pts":[[1.0,0.791,0.966],[1.1,0.719,0.878],[1.2,0.659,0.805],[1.3,0.608,0.743],[1.4,0.565,0.69],[1.5,0.527,0.644]],"c":"b","al":0.2,"edge":true},{"t":"line","pts":[[1.0,0.87],[1.1,0.791],[1.2,0.725],[1.3,0.669],[1.4,0.621],[1.5,0.58]],"c":"b","w":1.5,"dash":true},{"t":"pt","x":1.0,"y":0.8,"r":4,"c":"c","open":false},{"t":"pt","x":1.0,"y":0.9,"r":4,"c":"c","open":false},{"t":"pt","x":1.1,"y":0.7,"r":4,"c":"c","open":true},{"t":"pt","x":1.1,"y":0.8,"r":4,"c":"c","open":false},{"t":"pt","x":1.1,"y":0.9,"r":4,"c":"c","open":true},{"t":"pt","x":1.2,"y":0.6,"r":4,"c":"c","open":true},{"t":"pt","x":1.2,"y":0.7,"r":4,"c":"c","open":false},{"t":"pt","x":1.2,"y":0.8,"r":4,"c":"c","open":false},{"t":"pt","x":1.3,"y":0.6,"r":4,"c":"c","open":true},{"t":"pt","x":1.3,"y":0.7,"r":4,"c":"c","open":false},{"t":"pt","x":1.3,"y":0.8,"r":4,"c":"c","open":true},{"t":"pt","x":1.4,"y":0.6,"r":4,"c":"c","open":false},{"t":"pt","x":1.4,"y":0.7,"r":4,"c":"c","open":true},{"t":"pt","x":1.5,"y":0.5,"r":4,"c":"c","open":true},{"t":"pt","x":1.5,"y":0.6,"r":4,"c":"c","open":false},{"t":"pt","x":1.5,"y":0.7,"r":4,"c":"c","open":true},{"t":"txt","x":1.0,"y":0.966,"s":"both loops can rest","n":"rest band","al":"left","bl":"bottom","dx":4,"dy":-4,"c":"b","b":true},{"t":"txt","x":1.0,"y":0.468,"s":"dashed: where the vertical autoscaler holds utilization","n":"dashed: vertical loop","al":"left","c":"b"}],"X":{"lo":0.97,"hi":1.53,"ticks":[[1.0,"1.0"],[1.1,"1.1"],[1.2,"1.2"],[1.3,"1.3"],[1.4,"1.4"],[1.5,"1.5"]],"title":"q: how spiky per-pod usage is, its 90th percentile over its mean","ntitle":"q (spikiness)"},"Y":{"lo":0.44,"hi":1.0,"ticks":[[0.5,"50%"],[0.6,"60%"],[0.7,"70%"],[0.8,"80%"],[0.9,"90%"],[1.0,"100%"]],"title":"pod autoscaler's CPU target","ntitle":"target"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
function draw(){var W=cv.clientWidth,H=S.h;var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.clearRect(0,0,W,H);
var dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
var P=dark?{ink:'#ddd',sub:'#aaa',grid:'#444',a:'#ef9a9a',b:'#8ab4f8',c:'#81c784',d:'#ffcc80',e:'#ce93d8',g:'#bbb'}:{ink:'#333',sub:'#555',grid:'#d6d6d6',a:'#b71c1c',b:'#1565c0',c:'#2e7d32',d:'#e65100',e:'#6a1b9a',g:'#777'};
if(dark){ctx.fillStyle='#1e1e1e';ctx.fillRect(0,0,W,H);}
var nar=W<560,fs=nar?9:11,L=nar?S.ml[0]:S.ml[1],R=nar?S.mr[0]:S.mr[1],T=S.mt,B=S.mb,pw=W-L-R,ph=H-T-B;
function sc(a,v){return a.log?(Math.log(v)-Math.log(a.lo))/(Math.log(a.hi)-Math.log(a.lo)):(v-a.lo)/(a.hi-a.lo);}
function X(v){return L+pw*sc(S.X,v);}function Y(v,k){return T+ph*(1-sc(k==='R'?S.R:S.Y,v));}
function tx(s,x,y,al,bl,col,bold){ctx.font=(bold?'bold ':'')+fs+'px sans-serif';ctx.textAlign=al||'left';ctx.textBaseline=bl||'middle';ctx.fillStyle=P[col]||P.ink;ctx.fillText(s,Math.round(x),Math.round(y));}
ctx.lineWidth=1;S.Y.ticks.forEach(function(t){var y=Math.round(Y(t[0],'L'))+0.5;ctx.strokeStyle=P.grid;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(L+pw,y);ctx.stroke();tx(t[1],L-5,y,'right','middle',S.Y.col||'sub');});
if(S.R){S.R.ticks.forEach(function(t){tx(t[1],L+pw+5,Y(t[0],'R'),'left','middle',S.R.col||'sub');});}
var xt=nar&&S.X.nticks?S.X.nticks:S.X.ticks;xt.forEach(function(t,i){var al=(sc(S.X,t[0])<0.01)?'left':(sc(S.X,t[0])>0.99?'right':'center');tx(t[1],X(t[0]),T+ph+6,al,'top','sub');});
ctx.strokeStyle=P.sub;ctx.beginPath();ctx.moveTo(L,T+ph+0.5);ctx.lineTo(L+pw,T+ph+0.5);ctx.stroke();
tx(nar&&S.Y.ntitle?S.Y.ntitle:S.Y.title,L,4,'left','top',S.Y.col||'ink');if(S.R){tx(nar&&S.R.ntitle?S.R.ntitle:S.R.title,L+pw,4,'right','top',S.R.col||'ink');}
tx(nar&&S.X.ntitle?S.X.ntitle:S.X.title,L+pw,H-2,'right','bottom','ink');
S.els.forEach(function(e){var k=e.ax||'L',c=P[e.c]||P.ink;ctx.setLineDash(e.dash?[5,4]:[]);ctx.globalAlpha=1;
if(e.t==='hband'){ctx.globalAlpha=('al' in e)?e.al:0.12;ctx.fillStyle=c;var y0=Y(e.y0,k),y1=Y(e.y1,k);ctx.fillRect(L,Math.min(y0,y1),pw,Math.abs(y1-y0));}
else if(e.t==='rect'){ctx.globalAlpha=('al' in e)?e.al:1;ctx.fillStyle=c;var rx0=X(e.x0),rx1=X(e.x1),ry0=Y(e.y0,k),ry1=Y(e.y1,k);ctx.fillRect(Math.min(rx0,rx1),Math.min(ry0,ry1),Math.abs(rx1-rx0),Math.abs(ry1-ry0));}
else if(e.t==='vline'){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(X(e.x))+0.5,T);ctx.lineTo(Math.round(X(e.x))+0.5,T+ph);ctx.stroke();}
else if(e.t==='hline'){ctx.strokeStyle=c;ctx.lineWidth=e.w||1;ctx.beginPath();ctx.moveTo(L,Math.round(Y(e.y,k))+0.5);ctx.lineTo(L+pw,Math.round(Y(e.y,k))+0.5);ctx.stroke();}
else if(e.t==='band'){ctx.globalAlpha=('al' in e)?e.al:0.18;ctx.fillStyle=c;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[2],k)):ctx.moveTo(X(p[0]),Y(p[2],k));});for(var i=e.pts.length-1;i>=0;i--){ctx.lineTo(X(e.pts[i][0]),Y(e.pts[i][1],k));}ctx.closePath();ctx.fill();if(e.edge){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;[1,2].forEach(function(j){ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[j],k)):ctx.moveTo(X(p[0]),Y(p[j],k));});ctx.stroke();});}}
else if(e.t==='line'){ctx.strokeStyle=c;ctx.lineWidth=e.w||2;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[1],k)):ctx.moveTo(X(p[0]),Y(p[1],k));});ctx.stroke();ctx.setLineDash([]);if(e.mk){e.pts.forEach(function(p){ctx.beginPath();ctx.arc(X(p[0]),Y(p[1],k),e.mk,0,6.2832);if(e.open){ctx.fillStyle=dark?'#1e1e1e':'#fff';ctx.fill();ctx.lineWidth=1.5;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}});}}
else if(e.t==='pt'){ctx.setLineDash([]);ctx.beginPath();ctx.arc(X(e.x),Y(e.y,k),e.r||4,0,6.2832);if(e.open){ctx.strokeStyle=c;ctx.lineWidth=1.8;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}}
else if(e.t==='txt'){var s=nar&&('n' in e)?e.n:e.s;if(s){tx(s,X(e.x)+(e.dx||0),Y(e.y,k)+(e.dy||0),e.al,e.bl,e.c,e.b);}}
ctx.setLineDash([]);ctx.globalAlpha=1;});}
draw();window.addEventListener('resize',draw);var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
</div>

{{ layer(n=3, type="Estimate", id="common-targets") }}At the documented margin of 0.15 and tolerance of 0.1 the band leaves out the common targets.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="common-targets-full") }}Take the targets 0.5, 0.6, 0.7, 0.8 and 0.9. For a steady load, {% katex() %}q = 1{% end %}, only 0.8 and 0.9 lie inside the band, whatever {% katex() %}\delta_v{% end %} up to 0.1, so every target of 0.7 or less drifts.

</details>

{{ layer(n=3, type="Estimate", id="common-targets-variable-load") }}With {% katex() %}\delta_v = 0{% end %}, no load with {% katex() %}q{% end %} from 1 to 1.5 admits more than two of the five, and a 50% target is outside for all of them. Only with the full update threshold and the most variable load considered, {% katex() %}q = 1.5{% end %}, does a 50% target reach the widened band, which no running pair reaches.

{{ layer(n=2, type="Fit", id="why-common-targets-miss") }}The result reads oddly at first. A 50% target is a cautious, common choice for a service that wants room to absorb a burst, and it guarantees that the two loops never rest. The reason is that the vertical loop's margin was designed for a different job. It keeps each pod's request a little above that pod's own usage, so a pod is not throttled by a small rise. It was never meant to leave half of every request idle. The horizontal loop's target was designed to leave exactly that much idle across the deployment. On separate metrics, each loop does its job. On one metric, each loop's job is the other loop's error.

{{ layer(n=1, type="Bound", id="the-region-has-no-interior-trade") }}The setpoint region of Definition 4 makes the trade explicit. To use a 50% target with a shared metric, the vertical margin would have to rise until {% katex() %}u_h(1+m)q{% end %} reached the band. At {% katex() %}q = 1{% end %} that needs a margin between 0.82 and 1.22 for a steady load, or 0.64 and 1.44 with the full update threshold. Each pod then asks for roughly twice its usage. A vertical autoscaler set that way is no longer right-sizing anything. Inside the region the two settings can be traded against each other; outside it neither setting means what its documentation says.

{{ layer(n=1, type="Bound", id="one-setting") }}Solved for the vertical margin, the band of Proposition 3 says the pair rests only if the vertical loop's target request lies between {% katex() %}(1-\delta_v)/(u_h(1+\text{tol})){% end %} and {% katex() %}(1+\delta_v)/(u_h(1-\text{tol})){% end %} times mean usage per pod, whatever the load's percentile ratio {% katex() %}q{% end %}. The request is {% katex() %}(1+m)q{% end %} times mean usage, so the margin that achieves it is

{% katex(block=true) %}
\frac{1-\delta_v}{u_h\, q\,(1+\text{tol})} - 1 \;\le\; m \;\le\; \frac{1+\delta_v}{u_h\, q\,(1-\text{tol})} - 1
{% end %}

This is the band's margin condition, and the sections below refer to it by that name.

{{ layer(n=1, type="Bound", id="the-two-settings-are-one") }}The margin condition says what the setpoint region of Definition 4 really contains. For the two loops to rest, the vertical loop must size each request at the inverse of the horizontal target, give or take the two tolerances. With {% katex() %}\delta_v = 0{% end %} that is 1.82 to 2.22 times mean usage at a 50% target, narrowing to 1.01 to 1.23 at 90%. The full update threshold widens the 50% case to 1.64 to 2.44.

{{ layer(n=3, type="Estimate", id="the-margin-that-rests") }}The margin that produces that request depends on the load. At a 50% target:

| Load | Margins that rest the pair |
| :--- | :--- |
| Steady | 0.82 to 1.22 |
| Steady, with the full update threshold | 0.64 to 1.44 |
| More variable, {% katex() %}q = 1.2{% end %} | 0.52 to 0.85 |

At an 80% target and {% katex() %}q = 1.2{% end %}, the range is -0.05 to 0.16 and contains the documented default of 0.15, which is why that pair appears inside the band.

{{ layer(n=2, type="Fit", id="one-setting-in-two-places") }}A shared-metric pairing that rests is one in which the vertical loop has been told the horizontal loop's target. The two settings are one setting, written in two places, and the configuration that rests is the one where someone made the two copies agree.


## Where Measured Workloads Sit

{{ layer(n=4, type="Measured", id="measured-q") }}The band is drawn against q, and q belongs to the workload, not to either autoscaler. Microsoft publishes the CPU readings of a sample of Azure's virtual machines from 2019, one average every five minutes, for research{{ cite(ref="9", title="Cortez, E. and five coauthors (2017) -- Resource Central, SOSP 2017, and the Azure Public Dataset V2") }}. Of the 214,444 machines that ran through the whole first day, the median one has a 90th percentile 1.31 times its mean. Four in five lie between 1.04 and 1.68, and the medians of interactive and delay-insensitive machines, 1.28 and 1.33, barely differ.

{{ layer(n=4, type="Measured", id="measured-band") }}Read against the band of Proposition 3, a horizontal target of 50% rests for 6.1% of these machines. For 87.5% it sits below the band, where the replica count climbs the staircase. The median machine rests only for targets from 60% to 74%. An 80% target rests for 28.4%, and for 69.0% it sits above the band, where the pair drifts down instead, by the reverse staircase that [The Drift Every Dashboard Approves](#the-drift-every-dashboard-approves) below describes.

<div style="margin:1.5em 0;">
<canvas id="chart-measured-q" role="img" aria-label="Share of 214,444 measured Azure virtual machines for which a horizontal CPU target rests with the vertical autoscaler on one metric, sits below the band so replicas climb, or sits above it so the pair drifts down, at targets of 50 to 90 percent. 50%: rest 6.1%, climb 87.5%, down 6.4%, rest with the 95th percentile 20.4%; 60%: rest 37.6%, climb 50.8%, down 11.5%, rest with the 95th percentile 41.2%; 70%: rest 44.4%, climb 20.0%, down 35.6%, rest with the 95th percentile 26.2%; 80%: rest 28.4%, climb 2.6%, down 69.0%, rest with the 95th percentile 15.7%; 90%: rest 13.1%, climb 1.0%, down 85.9%, rest with the 95th percentile 7.5%." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Common targets miss most measured workloads. For each CPU target, the share of measured machines whose usage ratio lets both autoscalers rest (blue), puts the target below the band so replicas climb (red), or above it so the pair drifts down (gray). At 50%, 6.1% rest and 87.5% climb. The dashed line reads each machine's ratio from its 95th percentile, a stand-in for the larger per-minute ratio a pod shows.</figcaption>
<script>
(function(){var S={"id":"chart-measured-q","h":320,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[0.5,0.875],[0.6,0.5084],[0.7,0.1996],[0.8,0.0257],[0.9,0.0103]],"c":"a","w":2.5,"mk":3},{"t":"line","pts":[[0.5,0.0637],[0.6,0.1153],[0.7,0.3561],[0.8,0.6898],[0.9,0.859]],"c":"g","w":2,"mk":3},{"t":"line","pts":[[0.5,0.0613],[0.6,0.3763],[0.7,0.4443],[0.8,0.2845],[0.9,0.1308]],"c":"b","w":2.5,"mk":3},{"t":"line","pts":[[0.5,0.2041],[0.6,0.412],[0.7,0.2618],[0.8,0.1567],[0.9,0.0751]],"c":"b","w":1.5,"dash":true},{"t":"txt","x":0.5,"y":0.875,"s":"below the band: replicas climb","n":"climb","al":"left","bl":"bottom","dx":6,"dy":-4,"c":"a","b":true},{"t":"txt","x":0.9,"y":0.859,"s":"above the band: drift down","n":"drift down","al":"right","bl":"bottom","dx":-6,"dy":-4,"c":"g"},{"t":"txt","x":0.7,"y":0.4443,"s":"both loops rest","n":"rest","al":"center","bl":"bottom","dy":-8,"c":"b","b":true},{"t":"txt","x":0.7,"y":0.97,"s":"dashed: rest, q from the 95th percentile","n":"dashed: 95th pct","al":"center","bl":"middle","c":"b"}],"X":{"lo":0.47,"hi":0.93,"ticks":[[0.5,"50%"],[0.6,"60%"],[0.7,"70%"],[0.8,"80%"],[0.9,"90%"]],"title":"pod autoscaler's CPU target","ntitle":"target"},"Y":{"lo":0,"hi":1.0,"ticks":[[0,"0%"],[0.25,"25%"],[0.5,"50%"],[0.75,"75%"],[1.0,"100%"]],"title":"share of measured machines","ntitle":"share"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
function draw(){var W=cv.clientWidth,H=S.h;var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.clearRect(0,0,W,H);
var dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
var P=dark?{ink:'#ddd',sub:'#aaa',grid:'#444',a:'#ef9a9a',b:'#8ab4f8',c:'#81c784',d:'#ffcc80',e:'#ce93d8',g:'#bbb'}:{ink:'#333',sub:'#555',grid:'#d6d6d6',a:'#b71c1c',b:'#1565c0',c:'#2e7d32',d:'#e65100',e:'#6a1b9a',g:'#777'};
if(dark){ctx.fillStyle='#1e1e1e';ctx.fillRect(0,0,W,H);}
var nar=W<560,fs=nar?9:11,L=nar?S.ml[0]:S.ml[1],R=nar?S.mr[0]:S.mr[1],T=S.mt,B=S.mb,pw=W-L-R,ph=H-T-B;
function sc(a,v){return a.log?(Math.log(v)-Math.log(a.lo))/(Math.log(a.hi)-Math.log(a.lo)):(v-a.lo)/(a.hi-a.lo);}
function X(v){return L+pw*sc(S.X,v);}function Y(v,k){return T+ph*(1-sc(k==='R'?S.R:S.Y,v));}
function tx(s,x,y,al,bl,col,bold){ctx.font=(bold?'bold ':'')+fs+'px sans-serif';ctx.textAlign=al||'left';ctx.textBaseline=bl||'middle';ctx.fillStyle=P[col]||P.ink;ctx.fillText(s,Math.round(x),Math.round(y));}
ctx.lineWidth=1;S.Y.ticks.forEach(function(t){var y=Math.round(Y(t[0],'L'))+0.5;ctx.strokeStyle=P.grid;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(L+pw,y);ctx.stroke();tx(t[1],L-5,y,'right','middle',S.Y.col||'sub');});
if(S.R){S.R.ticks.forEach(function(t){tx(t[1],L+pw+5,Y(t[0],'R'),'left','middle',S.R.col||'sub');});}
var xt=nar&&S.X.nticks?S.X.nticks:S.X.ticks;xt.forEach(function(t,i){var al=(sc(S.X,t[0])<0.01)?'left':(sc(S.X,t[0])>0.99?'right':'center');tx(t[1],X(t[0]),T+ph+6,al,'top','sub');});
ctx.strokeStyle=P.sub;ctx.beginPath();ctx.moveTo(L,T+ph+0.5);ctx.lineTo(L+pw,T+ph+0.5);ctx.stroke();
tx(nar&&S.Y.ntitle?S.Y.ntitle:S.Y.title,L,4,'left','top',S.Y.col||'ink');if(S.R){tx(nar&&S.R.ntitle?S.R.ntitle:S.R.title,L+pw,4,'right','top',S.R.col||'ink');}
tx(nar&&S.X.ntitle?S.X.ntitle:S.X.title,L+pw,H-2,'right','bottom','ink');
S.els.forEach(function(e){var k=e.ax||'L',c=P[e.c]||P.ink;ctx.setLineDash(e.dash?[5,4]:[]);ctx.globalAlpha=1;
if(e.t==='hband'){ctx.globalAlpha=('al' in e)?e.al:0.12;ctx.fillStyle=c;var y0=Y(e.y0,k),y1=Y(e.y1,k);ctx.fillRect(L,Math.min(y0,y1),pw,Math.abs(y1-y0));}
else if(e.t==='rect'){ctx.globalAlpha=('al' in e)?e.al:1;ctx.fillStyle=c;var rx0=X(e.x0),rx1=X(e.x1),ry0=Y(e.y0,k),ry1=Y(e.y1,k);ctx.fillRect(Math.min(rx0,rx1),Math.min(ry0,ry1),Math.abs(rx1-rx0),Math.abs(ry1-ry0));}
else if(e.t==='vline'){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(X(e.x))+0.5,T);ctx.lineTo(Math.round(X(e.x))+0.5,T+ph);ctx.stroke();}
else if(e.t==='hline'){ctx.strokeStyle=c;ctx.lineWidth=e.w||1;ctx.beginPath();ctx.moveTo(L,Math.round(Y(e.y,k))+0.5);ctx.lineTo(L+pw,Math.round(Y(e.y,k))+0.5);ctx.stroke();}
else if(e.t==='band'){ctx.globalAlpha=('al' in e)?e.al:0.18;ctx.fillStyle=c;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[2],k)):ctx.moveTo(X(p[0]),Y(p[2],k));});for(var i=e.pts.length-1;i>=0;i--){ctx.lineTo(X(e.pts[i][0]),Y(e.pts[i][1],k));}ctx.closePath();ctx.fill();if(e.edge){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;[1,2].forEach(function(j){ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[j],k)):ctx.moveTo(X(p[0]),Y(p[j],k));});ctx.stroke();});}}
else if(e.t==='line'){ctx.strokeStyle=c;ctx.lineWidth=e.w||2;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[1],k)):ctx.moveTo(X(p[0]),Y(p[1],k));});ctx.stroke();ctx.setLineDash([]);if(e.mk){e.pts.forEach(function(p){ctx.beginPath();ctx.arc(X(p[0]),Y(p[1],k),e.mk,0,6.2832);if(e.open){ctx.fillStyle=dark?'#1e1e1e':'#fff';ctx.fill();ctx.lineWidth=1.5;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}});}}
else if(e.t==='pt'){ctx.setLineDash([]);ctx.beginPath();ctx.arc(X(e.x),Y(e.y,k),e.r||4,0,6.2832);if(e.open){ctx.strokeStyle=c;ctx.lineWidth=1.8;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}}
else if(e.t==='txt'){var s=nar&&('n' in e)?e.n:e.s;if(s){tx(s,X(e.x)+(e.dx||0),Y(e.y,k)+(e.dy||0),e.al,e.bl,e.c,e.b);}}
ctx.setLineDash([]);ctx.globalAlpha=1;});}
draw();window.addEventListener('resize',draw);var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
</div>

{{ layer(n=2, type="Fit", id="measured-q-bias") }}Three things separate these machines from pods, and all three are stated rather than corrected. A five-minute average smooths out the short peaks that the vertical autoscaler's per-minute samples see, so a pod's q is expected to be larger than its machine's. Read from the 95th percentile instead, as a stand-in for that larger q, a 50% target rests for 20.4% of the machines. A machine also carries whatever runs on it, where a deployment's pods share one service's load. The third pulls the other way. Each machine's q is read over a whole day, so it includes the daily swing, and on a pod under a horizontal autoscaler the horizontal loop absorbs that swing by adding pods, which leaves the pod a smaller q than its machine. The first bias moves the common 50% target toward its band without reaching it for most machines; the third moves it away, and the trace does not say which is larger.

{{ layer(n=4, type="Measured", id="measured-chart-targets") }}The targets published charts suggest sit where the band is thin. Of the thousand most starred Helm charts on Artifact Hub{{ cite(ref="10", title="The Artifact Hub Authors (2026) -- Artifact Hub, Helm charts ranked by stars") }}, the packaged default configurations teams install, 171 set a CPU target in their default values. 117 of them set 80% and 27 set 50%, the two targets that rest for 28.4% and 6.1% of the measured machines. A value is a suggestion, not a pairing. Only 16 of the 841 charts that render turn on a horizontal autoscaler by default, none turns on a vertical one, and none ships the two together. The pairing is something a team builds by adding a vertical autoscaler to a chart, and the target it inherits is the one the chart suggested.

## The Drift Every Dashboard Approves

Outside the band the two loops move. Proposition 2 says nothing stops them but something outside both. The direction and the speed come from the two rules.

Take a target below the band, the common case, on a steady load. The vertical loop sizes each request from the 90th percentile of usage over a history whose samples lose half their weight every day. The horizontal loop keeps usage per pod near its target, so between moves usage is constant and the history holds older, higher values above it. The percentile stays on the older level until the current level carries 90% of the weight. Then it lets go, the request falls by a large step, utilization jumps above the horizontal band, and the horizontal loop adds pods in one move. Usage per pod falls to a new level, and the wait begins again.

<span id="prop-4"></span>
<details>
<summary>Proposition 4 -- The Staircase: below the rest band on a steady load, requested capacity stays fixed while replicas step up, once per percentile delay, by a factor set by the margin and the target</summary>

**Proposition 4** (The Staircase). *Let demand be steady and the horizontal target satisfy {% katex() %}(1+m)\,u_h\,(1+\text{tol}) < 1{% end %}, below the band of Proposition 3 for a steady load, and let the change a vertical move makes to the request, {% katex() %}1 - (1+m)\,u_h{% end %}, exceed the vertical loop's update tolerance {% katex() %}\delta_v{% end %}. Let the vertical recommendation be {% katex() %}(1+m){% end %} times the {% katex() %}p{% end %}-th percentile of per-pod usage in a history whose samples lose half their weight every {% katex() %}h{% end %}. Then:*

1. *Utilization stays within the horizontal tolerance of {% katex() %}u_h{% end %}, so total requested CPU {% katex() %}N r{% end %} stays within that tolerance of {% katex() %}D/u_h{% end %}, up to the rounding of one replica.*
2. *The vertical loop moves once every*

{% katex(block=true) %}
s^\ast = h \log_2 \frac{1}{1-p}
{% end %}

*and each move multiplies the replica count by {% katex() %}F = 1/((1+m)u_h){% end %}, so the long-run doubling time is {% katex() %}T_{\text{dbl}} = s^\ast \ln 2 / \ln F{% end %}. A histogram that reports the upper edge of buckets whose edges grow by a ratio {% katex() %}b{% end %}, 1.05 in the current recommender, lowers {% katex() %}F{% end %} by up to that factor, so*

{% katex(block=true) %}
\frac{s^\ast \ln 2}{\ln \dfrac{1}{(1+m)u_h}} \;\le\; T_{\text{dbl}} \;\le\; \frac{s^\ast \ln 2}{\ln \dfrac{1}{(1+m)u_h b}}
{% end %}

*up to the horizontal loop's rounding up of the replica count, which makes a move multiply by a little more than {% katex() %}F{% end %} and can bring the doubling slightly under the left bound.*

3. *The drift ends only when a bound outside both loops binds: the vertical autoscaler's minimum recommendation, or the horizontal autoscaler's replica ceiling.*

*Proof.* Clause 1 is the horizontal loop's band: it acts whenever {% katex() %}u/u_h{% end %} leaves {% katex() %}1 \pm \text{tol}{% end %}, and its rounding up puts {% katex() %}u{% end %} back at or just below {% katex() %}u_h{% end %}. For clause 2, suppose usage per pod has just fallen to a new level. Every older sample is higher. The weight of samples older than {% katex() %}s{% end %} is {% katex() %}2^{-s/h}{% end %} of the total, so the {% katex() %}p{% end %}-th percentile stays on an older level until {% katex() %}2^{-s/h} \le 1-p{% end %}, that is, for {% katex() %}s^\ast{% end %}. The levels before the last one carry less than {% katex() %}1-p{% end %} of the weight from the start of the wait. So the percentile sits on the level the current request was sized from, and the recommendation does not move until then. Then the recommendation falls to {% katex() %}(1+m){% end %} times current usage, which is {% katex() %}(1+m)u_h{% end %} times the current request, a change larger than {% katex() %}\delta_v{% end %}, so the updater applies it. Utilization rises by {% katex() %}F{% end %}; because {% katex() %}F > 1+\text{tol}{% end %} the horizontal loop acts and multiplies the replica count by {% katex() %}F{% end %}, which lowers usage per pod by the same factor and starts the next wait. The third clause follows from Proposition 2: nothing inside the two loops selects a resting point.

</details>

{{ layer(n=1, type="Bound", id="requested-capacity-is-held") }}The first clause of the proposition is why the drift is invisible. Total requested CPU is the quantity a capacity dashboard shows and the quantity a cost report charges. It does not move. Utilization is the quantity the horizontal autoscaler's status reports, and it sits at the target. The vertical autoscaler's status reports a recommendation that tracks usage, which it does. Every signal either team watches says the system is right.

> **Physical translation.** Two people share a fixed budget of floor space and disagree about how big each desk should be. One keeps adding desks whenever the room looks crowded per desk. The other keeps shrinking desks whenever a desk looks underused. The room's total desk area never changes, so the facilities report never moves. After a month the room holds eight hundred desks the size of a dinner plate. Every person is at a desk, and nobody can work.

{{ layer(n=2, type="Fit", id="the-bill-is-per-pod") }}The bill is real but sits in places neither autoscaler measures. Every pod carries fixed costs that do not scale with its CPU request. It needs the memory of its runtime and any sidecar, a slot in a node's pod limit and an address in the network. It also takes a share of every controller's watch traffic and of the scheduler's work. A deployment that multiplies its pod count by several hundred multiplies all of these. None of this appears in the CPU utilization both loops are holding.

{{ layer(n=3, type="Estimate", id="the-specimen-drift") }}In the specimen, 100 cores of steady demand on 10 pods at a 50% target, the staircase reaches 6,680 replicas on day 30. That is more than a doubling every 100 hours from ten would give, because the first day is fast: a history that remembers only the starting usage lets go at once, so the pair steps within six minutes and holds 54 replicas after a day before it settles into the steady rhythm.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="the-specimen-drift-full") }}Two days later the request reaches the vertical autoscaler's documented minimum of 25 millicores per pod, and the count stops at 8,000, 800 times where it began. Throughout, the deployment requests between 200.0 and 205.2 cores, within the tolerance of the 200 its target implies. The trace is scale-free in demand. How far it runs depends only on how far the request can fall before the minimum stops it.

</details>

<div style="margin:1.5em 0;">
<canvas id="chart-drift" role="img" aria-label="Specimen drift over 60 days at a 50 percent target with the vertical autoscaler on the same CPU metric, steady demand. On a logarithmic scale of multiples of the starting count, replicas rise in steps: day 0 10, day 5 92, day 10 267, day 15 457, day 20 1,336, day 25 2,284, day 30 6,680, and stop at 8,000. Requested cores stay between 200.0 and 205.2 throughout." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>The drift every dashboard approves. With steady demand and both autoscalers on one CPU metric at their defaults, replicas climb a staircase from 10 to 8,000, quickly in the first day and then one step about every three and a third days, while the CPU requested in total stays between 200.0 and 205.2 cores. A capacity dashboard draws the flat line.</figcaption>
<script>
(function(){var S={"id":"chart-drift","h":320,"ml":[48,56],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[0.0,1.0],[0.5,1.026],[1.0,1.0125],[1.5,1.0125],[2.0,1.0125],[2.5,1.0125],[3.0,1.0085],[3.5,1.0085],[4.0,1.0085],[4.5,1.0085],[5.0,1.0085],[5.5,1.0085],[6.0,1.0065],[6.5,1.0065],[7.0,1.0065],[7.5,1.0065],[8.0,1.0065],[8.5,1.0065],[9.0,1.0005],[9.5,1.0005],[10.0,1.0005],[10.5,1.0005],[11.0,1.0005],[11.5,1.0005],[12.0,1.0005],[12.5,1.0015],[13.0,1.0015],[13.5,1.0015],[14.0,1.0015],[14.5,1.0015],[15.0,1.0015],[15.5,1.0015],[16.0,1.0005],[16.5,1.0005],[17.0,1.0005],[17.5,1.0005],[18.0,1.0005],[18.5,1.0005],[19.0,1.0005],[19.5,1.0005],[20.0,1.0005],[20.5,1.0005],[21.0,1.0005],[21.5,1.0005],[22.0,1.0005],[22.5,1.0005],[23.0,1.0005],[23.5,1.0005],[24.0,1.0005],[24.5,1.0005],[25.0,1.0005],[25.5,1.0005],[26.0,1.0],[26.5,1.0],[27.0,1.0],[27.5,1.0],[28.0,1.0],[28.5,1.0],[29.0,1.0],[29.5,1.0],[30.0,1.0],[30.5,1.0],[31.0,1.0],[31.5,1.0],[32.0,1.0],[32.5,1.0],[33.0,1.0],[33.5,1.0],[34.0,1.0],[34.5,1.0],[35.0,1.0],[35.5,1.0],[36.0,1.0],[36.5,1.0],[37.0,1.0],[37.5,1.0],[38.0,1.0],[38.5,1.0],[39.0,1.0],[39.5,1.0],[40.0,1.0],[40.5,1.0],[41.0,1.0],[41.5,1.0],[42.0,1.0],[42.5,1.0],[43.0,1.0],[43.5,1.0],[44.0,1.0],[44.5,1.0],[45.0,1.0],[45.5,1.0],[46.0,1.0],[46.5,1.0],[47.0,1.0],[47.5,1.0],[48.0,1.0],[48.5,1.0],[49.0,1.0],[49.5,1.0],[50.0,1.0],[50.5,1.0],[51.0,1.0],[51.5,1.0],[52.0,1.0],[52.5,1.0],[53.0,1.0],[53.5,1.0],[54.0,1.0],[54.5,1.0],[55.0,1.0],[55.5,1.0],[56.0,1.0],[56.5,1.0],[57.0,1.0],[57.5,1.0],[58.0,1.0],[58.5,1.0],[59.0,1.0],[59.5,1.0],[60.0,1.0]],"c":"b","w":2.5},{"t":"line","pts":[[0.0,1.0],[0.5,3.2],[1.0,5.4],[1.5,5.4],[2.0,5.4],[2.5,5.4],[3.0,9.2],[3.5,9.2],[4.0,9.2],[4.5,9.2],[5.0,9.2],[5.5,9.2],[6.0,15.7],[6.5,15.7],[7.0,15.7],[7.5,15.7],[8.0,15.7],[8.5,15.7],[9.0,26.7],[9.5,26.7],[10.0,26.7],[10.5,26.7],[11.0,26.7],[11.5,26.7],[12.0,26.7],[12.5,45.7],[13.0,45.7],[13.5,45.7],[14.0,45.7],[14.5,45.7],[15.0,45.7],[15.5,45.7],[16.0,78.1],[16.5,78.1],[17.0,78.1],[17.5,78.1],[18.0,78.1],[18.5,78.1],[19.0,133.6],[19.5,133.6],[20.0,133.6],[20.5,133.6],[21.0,133.6],[21.5,133.6],[22.0,133.6],[22.5,228.4],[23.0,228.4],[23.5,228.4],[24.0,228.4],[24.5,228.4],[25.0,228.4],[25.5,228.4],[26.0,390.6],[26.5,390.6],[27.0,390.6],[27.5,390.6],[28.0,390.6],[28.5,390.6],[29.0,668.0],[29.5,668.0],[30.0,668.0],[30.5,668.0],[31.0,668.0],[31.5,668.0],[32.0,668.0],[32.5,800.0],[33.0,800.0],[33.5,800.0],[34.0,800.0],[34.5,800.0],[35.0,800.0],[35.5,800.0],[36.0,800.0],[36.5,800.0],[37.0,800.0],[37.5,800.0],[38.0,800.0],[38.5,800.0],[39.0,800.0],[39.5,800.0],[40.0,800.0],[40.5,800.0],[41.0,800.0],[41.5,800.0],[42.0,800.0],[42.5,800.0],[43.0,800.0],[43.5,800.0],[44.0,800.0],[44.5,800.0],[45.0,800.0],[45.5,800.0],[46.0,800.0],[46.5,800.0],[47.0,800.0],[47.5,800.0],[48.0,800.0],[48.5,800.0],[49.0,800.0],[49.5,800.0],[50.0,800.0],[50.5,800.0],[51.0,800.0],[51.5,800.0],[52.0,800.0],[52.5,800.0],[53.0,800.0],[53.5,800.0],[54.0,800.0],[54.5,800.0],[55.0,800.0],[55.5,800.0],[56.0,800.0],[56.5,800.0],[57.0,800.0],[57.5,800.0],[58.0,800.0],[58.5,800.0],[59.0,800.0],[59.5,800.0],[60.0,800.0]],"c":"a","w":2.5},{"t":"txt","x":32.5,"y":800.0,"s":"replicas: 8,000, 800x, at the 25-millicore floor","n":"replicas 800x","al":"left","bl":"bottom","dx":4,"dy":-6,"c":"a","b":true},{"t":"txt","x":60.0,"y":1.0,"s":"CPU requested in total: unchanged","n":"requested CPU: flat","al":"right","bl":"bottom","dy":-6,"c":"b","b":true}],"X":{"lo":0,"hi":60,"ticks":[[0,"0"],[10,"10"],[20,"20"],[30,"30"],[40,"40"],[50,"50"],[60,"60"]],"title":"days","ntitle":"days"},"Y":{"lo":0.6,"hi":1400,"log":true,"ticks":[[1,"1x"],[10,"10x"],[100,"100x"],[1000,"1,000x"]],"title":"times the starting value","ntitle":"times start"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
function draw(){var W=cv.clientWidth,H=S.h;var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.clearRect(0,0,W,H);
var dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
var P=dark?{ink:'#ddd',sub:'#aaa',grid:'#444',a:'#ef9a9a',b:'#8ab4f8',c:'#81c784',d:'#ffcc80',e:'#ce93d8',g:'#bbb'}:{ink:'#333',sub:'#555',grid:'#d6d6d6',a:'#b71c1c',b:'#1565c0',c:'#2e7d32',d:'#e65100',e:'#6a1b9a',g:'#777'};
if(dark){ctx.fillStyle='#1e1e1e';ctx.fillRect(0,0,W,H);}
var nar=W<560,fs=nar?9:11,L=nar?S.ml[0]:S.ml[1],R=nar?S.mr[0]:S.mr[1],T=S.mt,B=S.mb,pw=W-L-R,ph=H-T-B;
function sc(a,v){return a.log?(Math.log(v)-Math.log(a.lo))/(Math.log(a.hi)-Math.log(a.lo)):(v-a.lo)/(a.hi-a.lo);}
function X(v){return L+pw*sc(S.X,v);}function Y(v,k){return T+ph*(1-sc(k==='R'?S.R:S.Y,v));}
function tx(s,x,y,al,bl,col,bold){ctx.font=(bold?'bold ':'')+fs+'px sans-serif';ctx.textAlign=al||'left';ctx.textBaseline=bl||'middle';ctx.fillStyle=P[col]||P.ink;ctx.fillText(s,Math.round(x),Math.round(y));}
ctx.lineWidth=1;S.Y.ticks.forEach(function(t){var y=Math.round(Y(t[0],'L'))+0.5;ctx.strokeStyle=P.grid;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(L+pw,y);ctx.stroke();tx(t[1],L-5,y,'right','middle',S.Y.col||'sub');});
if(S.R){S.R.ticks.forEach(function(t){tx(t[1],L+pw+5,Y(t[0],'R'),'left','middle',S.R.col||'sub');});}
var xt=nar&&S.X.nticks?S.X.nticks:S.X.ticks;xt.forEach(function(t,i){var al=(sc(S.X,t[0])<0.01)?'left':(sc(S.X,t[0])>0.99?'right':'center');tx(t[1],X(t[0]),T+ph+6,al,'top','sub');});
ctx.strokeStyle=P.sub;ctx.beginPath();ctx.moveTo(L,T+ph+0.5);ctx.lineTo(L+pw,T+ph+0.5);ctx.stroke();
tx(nar&&S.Y.ntitle?S.Y.ntitle:S.Y.title,L,4,'left','top',S.Y.col||'ink');if(S.R){tx(nar&&S.R.ntitle?S.R.ntitle:S.R.title,L+pw,4,'right','top',S.R.col||'ink');}
tx(nar&&S.X.ntitle?S.X.ntitle:S.X.title,L+pw,H-2,'right','bottom','ink');
S.els.forEach(function(e){var k=e.ax||'L',c=P[e.c]||P.ink;ctx.setLineDash(e.dash?[5,4]:[]);ctx.globalAlpha=1;
if(e.t==='hband'){ctx.globalAlpha=('al' in e)?e.al:0.12;ctx.fillStyle=c;var y0=Y(e.y0,k),y1=Y(e.y1,k);ctx.fillRect(L,Math.min(y0,y1),pw,Math.abs(y1-y0));}
else if(e.t==='rect'){ctx.globalAlpha=('al' in e)?e.al:1;ctx.fillStyle=c;var rx0=X(e.x0),rx1=X(e.x1),ry0=Y(e.y0,k),ry1=Y(e.y1,k);ctx.fillRect(Math.min(rx0,rx1),Math.min(ry0,ry1),Math.abs(rx1-rx0),Math.abs(ry1-ry0));}
else if(e.t==='vline'){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(X(e.x))+0.5,T);ctx.lineTo(Math.round(X(e.x))+0.5,T+ph);ctx.stroke();}
else if(e.t==='hline'){ctx.strokeStyle=c;ctx.lineWidth=e.w||1;ctx.beginPath();ctx.moveTo(L,Math.round(Y(e.y,k))+0.5);ctx.lineTo(L+pw,Math.round(Y(e.y,k))+0.5);ctx.stroke();}
else if(e.t==='band'){ctx.globalAlpha=('al' in e)?e.al:0.18;ctx.fillStyle=c;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[2],k)):ctx.moveTo(X(p[0]),Y(p[2],k));});for(var i=e.pts.length-1;i>=0;i--){ctx.lineTo(X(e.pts[i][0]),Y(e.pts[i][1],k));}ctx.closePath();ctx.fill();if(e.edge){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;[1,2].forEach(function(j){ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[j],k)):ctx.moveTo(X(p[0]),Y(p[j],k));});ctx.stroke();});}}
else if(e.t==='line'){ctx.strokeStyle=c;ctx.lineWidth=e.w||2;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[1],k)):ctx.moveTo(X(p[0]),Y(p[1],k));});ctx.stroke();ctx.setLineDash([]);if(e.mk){e.pts.forEach(function(p){ctx.beginPath();ctx.arc(X(p[0]),Y(p[1],k),e.mk,0,6.2832);if(e.open){ctx.fillStyle=dark?'#1e1e1e':'#fff';ctx.fill();ctx.lineWidth=1.5;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}});}}
else if(e.t==='pt'){ctx.setLineDash([]);ctx.beginPath();ctx.arc(X(e.x),Y(e.y,k),e.r||4,0,6.2832);if(e.open){ctx.strokeStyle=c;ctx.lineWidth=1.8;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}}
else if(e.t==='txt'){var s=nar&&('n' in e)?e.n:e.s;if(s){tx(s,X(e.x)+(e.dx||0),Y(e.y,k)+(e.dy||0),e.al,e.bl,e.c,e.b);}}
ctx.setLineDash([]);ctx.globalAlpha=1;});}
draw();window.addEventListener('resize',draw);var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
</div>

{{ layer(n=3, type="Estimate", id="the-bracket-holds") }}The steps come exactly where clause 2 of Proposition 4 puts them.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="the-bracket-holds-full") }}Once past the first steps, the gaps between them in the specimen are 79.5 to 79.8 hours against a predicted 79.7. Each step multiplies the replica count by 1.70 to 1.71 at a 50% target, against 1.74 without bucket rounding, and by 1.40 to 1.41 at 60%, against 1.45. The specimen uses buckets 5% wide, {% katex() %}b = 1.05{% end %}, as the current recommender implements them; the documentation does not fix the width.

</details>

{{ layer(n=3, type="Estimate", id="the-bracket-table") }}The bracket of clause 2 holds in every run. The simulated long-run doubling time falls inside it at each target:

| Target | Bracket, hours | Simulated doubling time, hours |
| :--- | :--- | :--- |
| 50% | 99.9 to 109.5 | 103.0 |
| 60% | 148.9 to 171.5 | 161.8 |
| 70% | 254.8 to 328.7 | 284.5 |

At 75% the bracket is 373.6 to 557.5 hours and the run doubles in 381.0. The rate does not depend on the demand or the starting replica count.

{{ layer(n=3, type="Estimate", id="tlc-staircase") }}With both loops at a 50% target, TLC returns the staircase. The specification has no histogram: its vertical loop sets the request at once from the usage it sees, so it checks that the steps happen, and Proposition 4's interval between them comes from the simulation.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="tlc-staircase-full") }}From one replica at 25 millicores the replica count goes to 80, 134 and the specification's cap of 200. Meanwhile the request falls from 25 to 15 to 9 to 6 millicores, and the pair never rests. At an 85% target, inside the band, the pair settles from every start.

</details>

{{ layer(n=2, type="Fit", id="tlc-floor") }}The specification leaves out the vertical autoscaler's 25-millicore floor to keep its state space small, so its request falls past that floor. With the floor in place the request would stop there, and so would the staircase, as Proposition 4's does.

{{ layer(n=3, type="Estimate", id="a-daily-cycle") }}The staircase is a law for steady demand. A daily cycle keeps usage per pod moving, so the percentile no longer waits out a full plateau, and the drift runs faster. It takes 96.3 hours per doubling with demand swinging 30% either side of its mean, and 76.1 with a 60% swing. It never stops. A 10% swing barely moves it, at 106.6 hours against 103.0 for the same run with steady demand. A cycle of 20% or more makes the drift worse, not better.

{{ layer(n=3, type="Estimate", id="updates-are-not-instant") }}The drift traces apply each new recommendation to running pods at once. The documented updater is coarser. New pods are admitted at the current recommendation. A running pod is updated only when its request falls outside the recommended bounds, or when it is older than twelve hours and more than 10% off, checked once a minute. Run with that rule, the drift barely changes: 103.0 hours per doubling at a 50% target with the bounds closed, 101.4 with only the twelve-hour and 10% rule. Each step of the staircase moves the recommendation by far more than the threshold, by {% katex() %}1-(1+m)u_h{% end %}, which is 42.5% at a 50% target. Every running pod is therefore updated at the step, and the pods the horizontal loop adds are admitted at the new recommendation anyway.

{{ layer(n=1, type="Bound", id="the-update-modes") }}The staircase does not depend on how an update reaches the pod. The vertical autoscaler can evict a pod so that it is admitted again at the new request, the recreate mode, or resize it in place, with eviction as the fallback or without it, the in-place modes. The documentation gives the mixed mode the same three triggers, the twelve-hour and 10% one included, and the updater ranks pods for all three modes by one priority calculation{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Vertical Pod Autoscaler") }}. The staircase runs under each of them.

{{ layer(n=3, type="Estimate", id="between-the-bands-numbers") }}The simulation confirms that no running pair rests in the widened band. A 75% target, which lies inside the widened band and below the steady-load one, drifts under every update rule, doubling every 378.5 to 381.0 hours; a 72% target every 360.4 to 365.6. At 78%, just below the steady-load band, the histogram's rounding is enough to stop it.

{{ layer(n=1, type="Bound", id="above-the-band") }}Above the band the staircase runs the other way. When {% katex() %}F{% end %} falls below {% katex() %}1-\text{tol}{% end %}, the vertical loop's moves raise the request, and utilization drops below the horizontal band. The horizontal loop then removes pods until its minimum or the rounding of a small replica count stops it. For a steady load at the defaults that needs a target above 96.6%, which few deployments set.

## Memory the State Does Not Show

{{ layer(n=2, type="Fit", id="memory-question") }}The specification TLC checked above has two variables, the replica count and the request, and its next state is a function of them. That is the deterministic, Markov world the formal side works in: the state it names determines what happens next. The recommender does not live in that world, and the gap this series follows begins there.

<span id="def-5"></span>
<details>
<summary>Definition 5 -- Hidden Memory: a mechanism whose next action depends on a past the observed state omits makes the composite non-Markovian in that state</summary>

**Definition 5** (Hidden Memory). *Let {% katex() %}X{% end %} be the state a composite's operators and its formal model observe. The composite is* Markov in {% katex() %}X{% end %} *when its future, given {% katex() %}X{% end %} now, does not depend on how {% katex() %}X{% end %} was reached. A mechanism carries* hidden memory *when its next action depends on a past that {% katex() %}X{% end %} omits, and the composite is then non-Markovian in {% katex() %}X{% end %}. The* history statistic *of the composite is the least function {% katex() %}\Phi{% end %} of its past that makes it Markov in {% katex() %}(X, \Phi){% end %}.*

</details>

{{ layer(n=1, type="Bound", id="histogram-is-memory") }}The vertical recommender carries such memory by design. Its percentile is read from a histogram in which every sample keeps a weight that halves each half-life {% katex() %}h{% end %}, 24 hours by default. At any moment the recommendation is a weighted record of every sample it has seen. Neither the replica count nor the utilization shows that record.

{{ layer(n=3, type="Estimate", id="memory-numbers") }}The model makes the difference visible. Start the pair at a 50% target from ten replicas, with the same requests and the same demand, three times. With no memory beyond the starting usage it reaches 6,680 replicas after 30 days. Let the histogram also remember a burst at twice the starting usage six hours before the start, and it reaches 1,099. Let it remember a lull at half the usage instead, and it reaches 4,306. The replica count, the requests and the utilization were the same at the start of the three runs; only the vertical autoscaler's own recommendation, read from the histogram, could have told them apart.

{{ layer(n=3, type="Estimate", id="lull-reading") }}The lull is not the burst's opposite, and the trace of steps shows why.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="lull-reading-full") }}Both it and the run with no memory step within the first six minutes. The run with no memory steps again at 1.6 and 13.6 hours and holds 54 replicas after a day, because nothing in its histogram sits above the usage for long. The lull run's first step doubles the replicas to 20, which halves the per-pod usage to the level its 200 remembered samples hold. There they hold the next step back as a remembered burst does, until 19.1 hours, and the run holds 35 after a day. From the first day on, all three climb the same staircase, a doubling about every 103 hours. After 30 days each run has 122 to 124 times what it held on day one, which was 54, 9 and 35 replicas.

</details>

{{ layer(n=2, type="Fit", id="memory-reading") }}A model whose state omits the histogram is a different system. It would have passed or failed the same checks for every one of these runs, because it cannot tell them apart. The tail of usage lives in the same histogram, so nothing that depends on it has a counterpart in the two-variable specification. Each of the five seams has a memory of this kind, and each part names where its memory lives.

{{ layer(n=1, type="Bound", id="history-statistic") }}The least such statistic has a name in the study of prediction. Shalizi and Crutchfield group pasts that predict the same future into causal states, and show that this representation "is the minimal one consistent with accurate prediction"{{ cite(ref="11", title="Shalizi, C.R. & Crutchfield, J.P. (2001) -- Computational Mechanics: Pattern and Prediction, Structure and Simplicity, Journal of Statistical Physics 104") }}. For a composite, the history statistic is what a formal model has to add to its state before it is Markov again. A seam's transition point is then a function of that statistic, and each part of this series names its own.

{{ layer(n=1, type="Bound", id="first-step-law") }}For this seam the statistic is the histogram's remembered weight. Let {% katex() %}A_0{% end %} be the weight it holds above the usage the horizontal loop now holds, and {% katex() %}H_0{% end %} the whole weight, both in units of one sample at the start. New samples arrive at {% katex() %}r_s{% end %} an hour, each weighted {% katex() %}2^{t/h}{% end %}, and the percentile lets go of the remembered level once {% katex() %}A_0{% end %} falls to {% katex() %}1-p{% end %} of the total. That happens at

{% katex(block=true) %}
s_1 = h \log_2\!\left(1 + \frac{\ln 2}{r_s\,h}\left(\frac{A_0}{1-p} - H_0\right)\right)
{% end %}

The form holds while {% katex() %}A_0 > (1-p)\,H_0{% end %}. At {% katex() %}A_0 = (1-p)\,H_0{% end %} it gives zero, and below that the percentile has already let go and the step is due at once. A long steady history, with {% katex() %}A_0 = H_0 = r_s\,h/\ln 2{% end %}, gives back the staircase's {% katex() %}h \log_2(1/(1-p)){% end %}. The time to the next step is a function of the history statistic, and of nothing a dashboard shows.

{{ layer(n=3, type="Estimate", id="first-step-numbers") }}The closed form and the model agree.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="first-step-numbers-full") }}Take the recommender's one sample a minute, {% katex() %}r_s = 60{% end %} an hour, and 200 remembered samples at twice the usage six hours before the start. Each counts {% katex() %}2^{-6/24}{% end %} of a sample at the start, so together with the one seed sample at the starting usage the remembered weight is 169.2. The burst raises the request, the horizontal loop scales in to nine replicas, and the usage per pod rises above that seed, so 168.2 of the weight lies above it. The formula then puts the first scale-up at 18.9 hours and the simulation at 18.9. With 2,000 such samples it gives 73.2 hours and the simulation 73.2. With 1,000 samples at one and a half times the usage a day earlier, it gives 39.9 against 39.9.

</details>

{{ layer(n=3, type="Estimate", id="history-selects-rest") }}Inside the band the history decides something else: where the pair rests. Proposition 2 found that at rest the product {% katex() %}N r{% end %} is fixed and nothing in the two loops selects its factors. At an 80% target, inside the band, the same start rests at 10 replicas with no remembered burst, at 5 with 200 samples remembered at twice the usage and at 7 with 1,000 at one and a half times. Each run is unchanged over its last five days. What selects the resting point is what the histogram remembered.

## A Transition at the Band's Edge

{{ layer(n=2, type="Fit", id="edge-question") }}Proposition 4 gives the drift's speed below the band and none inside it. What happens at the edge is the shape of a transition, and the shape decides what an operator who moves the target toward the band will see.

{{ layer(n=3, type="Estimate", id="edge-numbers") }}The closed form answers it. The drift's rate is the logarithm of the step factor over the step interval, 0.00694 per hour at a 50% target, a doubling every 99.9 hours. It slows as the target rises, to 0.00272 at 70% and 0.00120 at 79.05%, a doubling every 579.7 hours. At 79.1%, inside the band, it is zero. Approaching the edge, the rate falls only as far as {% katex() %}\ln(1 + \text{tol})/s^\ast{% end %}, and then jumps to zero.

{{ layer(n=2, type="Fit", id="edge-reading") }}So the drift rate jumps at the band's edge instead of fading out. The jump comes from the horizontal loop's tolerance, a dead zone that swallows any step smaller than itself. Just outside the band the drift is slow, a doubling every three to four weeks, and slow enough to pass for growth. A team that raises its target in small steps toward the band sees the drift slow down and then stop at once. Nothing on the way warns that the next step would have been the one that mattered.

## What the Recommender's Own Settings Do

Clause 2 of Proposition 4 names who controls the staircase. The step interval {% katex() %}s^\ast = h \log_2(1/(1-p)){% end %} belongs entirely to the vertical autoscaler's recommender: its history's half-life and the percentile it sizes from. The step factor {% katex() %}1/((1+m)u_h){% end %} belongs to both controllers: the recommender's margin and the horizontal target. Neither loop's documentation describes either quantity, because neither describes the other loop.

{{ layer(n=3, type="Estimate", id="settings-move-the-clock") }}The law holds away from the defaults at a 50% target, with the request floor lowered so that each staircase runs long enough to measure.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="settings-move-the-clock-full") }}A setting that moves the step interval moves the doubling time in proportion, along the bracket of the default step factor. It runs from 29.8 hours at the 50th percentile to 206.0 at a half-life of 48 hours. Every simulated doubling lies inside its bracket except at the 50th percentile, 1% under the fastest bound of 30.1, which is the rounding up of the replica count at work. The margin moves the step factor instead, and with it the slope. A margin of zero doubles the replicas at every step, and the count doubles in 80.9 hours. A margin of 0.3 lowers the factor to 1.54, and the doubling stretches to 141.8.

</details>

<div style="margin:1.5em 0;">
<canvas id="chart-settings" role="img" aria-label="Hours for the replica count to double against hours between steps, target 0.5, steady demand. Band: the closed-form bracket at step factor 1.739. Bars: each setting's bracket, dots: simulated. documented defaults: step 79.7 h, bracket 99.9 to 109.5, simulated 103.0; percentile 0.5: step 24.0 h, bracket 30.1 to 33.0, simulated 29.8; percentile 0.95: step 103.7 h, bracket 129.9 to 142.5, simulated 134.0; half-life 12.0: step 39.9 h, bracket 49.9 to 54.8, simulated 51.5; half-life 48.0: step 159.5 h, bracket 199.7 to 219.0, simulated 206.0; margin 0.0: step 79.7 h, bracket 79.7 to 85.8, simulated 80.9; margin 0.3: step 79.7 h, bracket 128.3 to 144.7, simulated 141.8." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Tuning the vertical autoscaler changes how fast the drift runs, not whether it runs. Another percentile or half-life moves a setting along the bracket; the margin changes the slope: zero doubles the replicas at every step, 0.3 multiplies them by 1.54. Bars are the closed form, dots the simulation.</figcaption>
<script>
(function(){var S={"id":"chart-settings","h":320,"ml":[44,52],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"band","pts":[[0,0,0],[175,219.35,240.43]],"c":"b","al":0.12,"edge":true},{"t":"line","pts":[[79.7,99.9],[79.7,109.5]],"c":"b","w":3},{"t":"pt","x":79.7,"y":103.0,"r":4,"c":"b"},{"t":"txt","x":79.7,"y":103.0,"s":"defaults","n":"defaults","al":"left","dx":8,"c":"b","b":true},{"t":"line","pts":[[24.0,30.1],[24.0,33.0]],"c":"b","w":3},{"t":"pt","x":24.0,"y":29.8,"r":4,"c":"b"},{"t":"txt","x":24.0,"y":29.8,"s":"50th percentile","n":"p50","al":"left","dx":8,"c":"b","b":false},{"t":"line","pts":[[103.7,129.9],[103.7,142.5]],"c":"b","w":3},{"t":"pt","x":103.7,"y":134.0,"r":4,"c":"b"},{"t":"txt","x":103.7,"y":134.0,"s":"95th percentile","n":"p95","al":"left","dx":8,"c":"b","b":false},{"t":"line","pts":[[39.9,49.9],[39.9,54.8]],"c":"b","w":3},{"t":"pt","x":39.9,"y":51.5,"r":4,"c":"b"},{"t":"txt","x":39.9,"y":51.5,"s":"half-life 12 h","n":"12 h","al":"left","dx":8,"c":"b","b":false},{"t":"line","pts":[[159.5,199.7],[159.5,219.0]],"c":"b","w":3},{"t":"pt","x":159.5,"y":206.0,"r":4,"c":"b"},{"t":"txt","x":159.5,"y":206.0,"s":"half-life 48 h","n":"48 h","al":"right","dx":-8,"c":"b","b":false},{"t":"line","pts":[[79.7,79.7],[79.7,85.8]],"c":"d","w":3},{"t":"pt","x":79.7,"y":80.9,"r":4,"c":"d"},{"t":"txt","x":79.7,"y":80.9,"s":"margin 0: x2 per step","n":"m 0","al":"right","dx":-8,"c":"d","b":false},{"t":"line","pts":[[79.7,128.3],[79.7,144.7]],"c":"d","w":3},{"t":"pt","x":79.7,"y":141.8,"r":4,"c":"d"},{"t":"txt","x":79.7,"y":141.8,"s":"margin 0.3: x1.54 per step","n":"m 0.3","al":"right","dx":-8,"c":"d","b":false},{"t":"txt","x":4,"y":222,"s":"band: settings that keep the default growth per step (x1.74)","n":"band: default growth per step","al":"left","c":"sub"}],"X":{"lo":0,"hi":175,"ticks":[[0,"0"],[40,"40"],[80,"80"],[120,"120"],[160,"160"]],"title":"hours between the staircase's steps","ntitle":"hours between steps"},"Y":{"lo":0,"hi":235,"ticks":[[0,"0"],[50,"50"],[100,"100"],[150,"150"],[200,"200"]],"title":"hours to double the replicas","ntitle":"doubling, hours"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
function draw(){var W=cv.clientWidth,H=S.h;var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.clearRect(0,0,W,H);
var dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
var P=dark?{ink:'#ddd',sub:'#aaa',grid:'#444',a:'#ef9a9a',b:'#8ab4f8',c:'#81c784',d:'#ffcc80',e:'#ce93d8',g:'#bbb'}:{ink:'#333',sub:'#555',grid:'#d6d6d6',a:'#b71c1c',b:'#1565c0',c:'#2e7d32',d:'#e65100',e:'#6a1b9a',g:'#777'};
if(dark){ctx.fillStyle='#1e1e1e';ctx.fillRect(0,0,W,H);}
var nar=W<560,fs=nar?9:11,L=nar?S.ml[0]:S.ml[1],R=nar?S.mr[0]:S.mr[1],T=S.mt,B=S.mb,pw=W-L-R,ph=H-T-B;
function sc(a,v){return a.log?(Math.log(v)-Math.log(a.lo))/(Math.log(a.hi)-Math.log(a.lo)):(v-a.lo)/(a.hi-a.lo);}
function X(v){return L+pw*sc(S.X,v);}function Y(v,k){return T+ph*(1-sc(k==='R'?S.R:S.Y,v));}
function tx(s,x,y,al,bl,col,bold){ctx.font=(bold?'bold ':'')+fs+'px sans-serif';ctx.textAlign=al||'left';ctx.textBaseline=bl||'middle';ctx.fillStyle=P[col]||P.ink;ctx.fillText(s,Math.round(x),Math.round(y));}
ctx.lineWidth=1;S.Y.ticks.forEach(function(t){var y=Math.round(Y(t[0],'L'))+0.5;ctx.strokeStyle=P.grid;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(L+pw,y);ctx.stroke();tx(t[1],L-5,y,'right','middle',S.Y.col||'sub');});
if(S.R){S.R.ticks.forEach(function(t){tx(t[1],L+pw+5,Y(t[0],'R'),'left','middle',S.R.col||'sub');});}
var xt=nar&&S.X.nticks?S.X.nticks:S.X.ticks;xt.forEach(function(t,i){var al=(sc(S.X,t[0])<0.01)?'left':(sc(S.X,t[0])>0.99?'right':'center');tx(t[1],X(t[0]),T+ph+6,al,'top','sub');});
ctx.strokeStyle=P.sub;ctx.beginPath();ctx.moveTo(L,T+ph+0.5);ctx.lineTo(L+pw,T+ph+0.5);ctx.stroke();
tx(nar&&S.Y.ntitle?S.Y.ntitle:S.Y.title,L,4,'left','top',S.Y.col||'ink');if(S.R){tx(nar&&S.R.ntitle?S.R.ntitle:S.R.title,L+pw,4,'right','top',S.R.col||'ink');}
tx(nar&&S.X.ntitle?S.X.ntitle:S.X.title,L+pw,H-2,'right','bottom','ink');
S.els.forEach(function(e){var k=e.ax||'L',c=P[e.c]||P.ink;ctx.setLineDash(e.dash?[5,4]:[]);ctx.globalAlpha=1;
if(e.t==='hband'){ctx.globalAlpha=('al' in e)?e.al:0.12;ctx.fillStyle=c;var y0=Y(e.y0,k),y1=Y(e.y1,k);ctx.fillRect(L,Math.min(y0,y1),pw,Math.abs(y1-y0));}
else if(e.t==='rect'){ctx.globalAlpha=('al' in e)?e.al:1;ctx.fillStyle=c;var rx0=X(e.x0),rx1=X(e.x1),ry0=Y(e.y0,k),ry1=Y(e.y1,k);ctx.fillRect(Math.min(rx0,rx1),Math.min(ry0,ry1),Math.abs(rx1-rx0),Math.abs(ry1-ry0));}
else if(e.t==='vline'){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(X(e.x))+0.5,T);ctx.lineTo(Math.round(X(e.x))+0.5,T+ph);ctx.stroke();}
else if(e.t==='hline'){ctx.strokeStyle=c;ctx.lineWidth=e.w||1;ctx.beginPath();ctx.moveTo(L,Math.round(Y(e.y,k))+0.5);ctx.lineTo(L+pw,Math.round(Y(e.y,k))+0.5);ctx.stroke();}
else if(e.t==='band'){ctx.globalAlpha=('al' in e)?e.al:0.18;ctx.fillStyle=c;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[2],k)):ctx.moveTo(X(p[0]),Y(p[2],k));});for(var i=e.pts.length-1;i>=0;i--){ctx.lineTo(X(e.pts[i][0]),Y(e.pts[i][1],k));}ctx.closePath();ctx.fill();if(e.edge){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;[1,2].forEach(function(j){ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[j],k)):ctx.moveTo(X(p[0]),Y(p[j],k));});ctx.stroke();});}}
else if(e.t==='line'){ctx.strokeStyle=c;ctx.lineWidth=e.w||2;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[1],k)):ctx.moveTo(X(p[0]),Y(p[1],k));});ctx.stroke();ctx.setLineDash([]);if(e.mk){e.pts.forEach(function(p){ctx.beginPath();ctx.arc(X(p[0]),Y(p[1],k),e.mk,0,6.2832);if(e.open){ctx.fillStyle=dark?'#1e1e1e':'#fff';ctx.fill();ctx.lineWidth=1.5;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}});}}
else if(e.t==='pt'){ctx.setLineDash([]);ctx.beginPath();ctx.arc(X(e.x),Y(e.y,k),e.r||4,0,6.2832);if(e.open){ctx.strokeStyle=c;ctx.lineWidth=1.8;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}}
else if(e.t==='txt'){var s=nar&&('n' in e)?e.n:e.s;if(s){tx(s,X(e.x)+(e.dx||0),Y(e.y,k)+(e.dy||0),e.al,e.bl,e.c,e.b);}}
ctx.setLineDash([]);ctx.globalAlpha=1;});}
draw();window.addEventListener('resize',draw);var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
</div>

{{ layer(n=1, type="Bound", id="percentiles-per-object") }}Today these settings are flags of the recommender, shared by every deployment it serves. A proposal filed in July 2026, AEP-9970, would let each vertical autoscaler set its own lower-bound, target and upper-bound percentiles, and its record lists the implementation as "TBD"{{ cite(ref="12", title="The Kubernetes Authors (2026) -- Autoscaler enhancement proposals AEP-9970 and AEP-5342") }}. If it lands, the step interval moves from the cluster's configuration to the object that the deployment's own team writes.

{{ layer(n=2, type="Fit", id="no-setting-stops-it") }}The pattern in those numbers is the useful part. A longer half-life, a higher percentile or a larger margin slows the drift. None of them stops it. Stopping it needs the step factor at or below {% katex() %}1+\text{tol}{% end %}, which is the band of Proposition 3. Reaching the band from a 50% target needs a margin between 0.82 and 1.22, the band's margin condition. Every setting short of that buys time. The recommender's settings decide how fast the deployment fills. Whether it fills at all is decided by the horizontal side, its target and its tolerance, or by a margin chosen to match the target.

{{ layer(n=1, type="Bound", id="per-direction-tolerance") }}Since Kubernetes 1.37 the horizontal side has a setting of its own that reaches the band. The tolerance is now a field of each horizontal autoscaler, set separately for scaling up and scaling down, and the feature is generally available and locked on{{ cite(ref="5", title="The Kubernetes Authors (2026) -- Kubernetes documentation and the Kubernetes 1.37 release, kubernetes.io") }}. The documentation's example sets "a scale-up tolerance of 5%", with which "the HPA algorithm will only consider scaling up if the memory consumption is higher than 105MiB"{{ cite(ref="5", title="The Kubernetes Authors (2026) -- Kubernetes documentation and the Kubernetes 1.37 release, kubernetes.io") }}. A field left unset falls back to the cluster-wide 10%.

{{ layer(n=3, type="Estimate", id="a-wider-scale-up-band") }}With two tolerances, Proposition 3 and its margin condition read the scale-up one in their lower bounds and the scale-down one in their upper bounds.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="a-wider-scale-up-band-full") }}The scale-up tolerance therefore sets the low edge of the band, and a wide enough one stops the staircase. The width it needs is the step factor minus one: 0.739 at a 50% target, 0.449 at 60% and 0.242 at 70%. The histogram's buckets shave a little off each step. In simulation over 60 days the replica count stays below one and a half times its start from a scale-up tolerance of 0.74, 0.45 and 0.22 respectively.

</details>

{{ layer(n=2, type="Fit", id="the-same-target-renamed") }}The price of that setting is the target itself. At each of those tolerances the horizontal loop first adds pods when utilization reaches its target times one plus the tolerance. That product is 0.870 at each of the three targets: the vertical loop's own resting utilization. A 50% target with a 74% scale-up tolerance behaves as an 87% target under another name. It stops the drift by giving up the headroom the 50% target was chosen to keep, which is the band's margin condition reached from the other loop.

> **Physical translation.** A tap drips into a basin whose drain is slightly too small. Turning the tap down makes the basin fill more slowly, and so does a wider basin. Neither stops the overflow. Only a drain at least as wide as the tap, the one setting chosen with the other in mind, does that.

## A Fix Applied Mid-Drift

{{ layer(n=2, type="Fit", id="transit-question") }}Each fix so far compares one resting setting with another. An operator applies a fix to a deployment already partway up the staircase, and what happens between the two rests is a question a steady-state analysis cannot answer.

{{ layer(n=3, type="Estimate", id="transit-numbers") }}The model applies each fix at an hour of the drift and runs on to day 40.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="transit-numbers-full") }}At hour 400 the pair holds 781 replicas and requests 200.1 cores. Moving the target to 0.8 drops the count to 488 within the hour, and the pair rests there at 119.1 cores and a utilization of 0.84. A scale-up tolerance of 0.739 moves nothing at once: the count stays at 781, the vertical loop lowers each request, and the pair rests at 117.0 cores. Applied at hour 100, the two fixes freeze the count at 58 and 92.

</details>

{{ layer(n=2, type="Fit", id="transit-reading") }}Either fix stops the staircase where it stands, and neither walks it back. Once the drift ends, both loops are satisfied at any replica count, so the count the drift reached is the count the pair keeps. Requested CPU falls by about 40%, but the pods stay many and small: at hour 400 the deployment keeps 49 to 78 times its starting count. Late in the drift the vertical loop's minimum binds first. Applied at hour 700, the tolerance fix holds the 6,680 pods while the next vertical step puts them at the 25-millicore floor. There the request cannot fall below 167 cores, and utilization stays at 0.60. A return to the starting count needs an action outside both loops, which this model does not simulate.

## When the Load Has a Tail

{{ layer(n=2, type="Fit", id="tail-question") }}Everything so far took the spread of per-pod usage as fixed, one value of {% katex() %}q{% end %} for the whole run, the world of Proposition 1. Real usage per pod fluctuates, and its fluctuations are often heavy-tailed: most minutes look alike, and a few are far above the rest. The two loops read those fluctuations differently, and the difference is the gap this post set out to find.

{{ layer(n=2, type="Fit", id="tail-asymmetry") }}The horizontal loop holds the average utilization across all pods, and an average over enough pods washes out each pod's fluctuations. The vertical loop sizes from a percentile of per-pod samples, and a percentile keeps them. So the ratio {% katex() %}q{% end %} of Proposition 3, the percentile over the mean, is set by the tail of a single pod's usage, which the horizontal loop never sees.

<span id="prop-5"></span>
<details>
<summary>Proposition 5 -- A Tail That Crosses the Band Twice: as the lognormal usage tail grows, q rises then falls, so a target such as 50% drifts up, rests, drifts down, rests and drifts up again, if nothing clips the samples</summary>

**Proposition 5** (A Tail That Crosses the Band Twice). *Let each per-pod usage sample be the mean times a lognormal factor of mean one and shape {% katex() %}\sigma{% end %}. Then*

{% katex(block=true) %}
q(\sigma) = \exp\big(z_p\,\sigma - \sigma^2/2\big)
{% end %}

*with {% katex() %}z_p{% end %} the standard normal quantile of the percentile, which rises from 1 to a maximum of {% katex() %}e^{z_p^2/2}{% end %} at {% katex() %}\sigma = z_p{% end %} and falls toward zero after it. A target {% katex() %}u_h{% end %} rests exactly while {% katex() %}q(\sigma){% end %} lies between {% katex() %}1/((1+m)u_h(1+\text{tol})){% end %} and {% katex() %}1/((1+m)u_h(1-\text{tol})){% end %}, the band of Proposition 3 with {% katex() %}\delta_v = 0{% end %}, so as {% katex() %}\sigma{% end %} grows its regime changes, with {% katex() %}q_{\text{edge}}{% end %} either edge of that band solved for {% katex() %}q{% end %}, at the four roots {% katex() %}\sigma = z_p \mp \sqrt{z_p^2 - 2\ln q_{\text{edge}}}{% end %}, where they exist.*

*Proof.* A lognormal factor of mean one is {% katex() %}e^{\sigma Z - \sigma^2/2}{% end %} with {% katex() %}Z{% end %} standard normal, whose {% katex() %}p{% end %}-quantile is the stated {% katex() %}q{% end %}. Its logarithm is a concave quadratic in {% katex() %}\sigma{% end %} with vertex at {% katex() %}z_p{% end %}. The band condition is Proposition 3 solved for {% katex() %}q{% end %}, and each edge meets the quadratic at most twice. The band is the one with {% katex() %}\delta_v = 0{% end %}, the band a running pair can reach. A vertical move changes the request by {% katex() %}1-(1+m)u_h q{% end %}, 42.5% at a 50% target on a steady load. Wherever that exceeds the update tolerance the move lands on the target request and steps over the wider band's extra resting points. The simulation follows the regimes of the narrower band.

</details>

{{ layer(n=3, type="Estimate", id="tail-numbers") }}For the 90th percentile {% katex() %}q{% end %} peaks at 2.27 when {% katex() %}\sigma{% end %} is 1.28.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="tail-numbers-full") }}At a 50% target the regime changes at shapes of 0.43, 0.71, 1.85 and 2.13. Below 0.43 the pair drifts up, and from 0.43 to 0.71 it rests. From 0.71 to 1.85 it drifts down, from 1.85 to 2.13 it rests again, and beyond that it drifts up again. The regimes past a shape of about 1.2 hold only in an idealized limit, which the scope below takes apart: enough pods that their average is steady, and samples that nothing clips.

</details>

{{ layer(n=3, type="Estimate", id="tail-simulation") }}The simulation, whose histogram receives twenty per-pod samples a minute, as from twenty pods, follows the regimes.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="tail-simulation-full") }}It lowers the request floor to a millionth of a core so that the regimes show. At the documented 25 millicores the upward drift stops at 8,000 replicas with no tail and at 7,733 at a shape of 2.4. One simulated run over 30 days from ten replicas shows each regime. It ends at 6,680 with no tail, falls to 3 at a shape of 1.2, and climbs to 36,845 at 2.4.

</details>

{{ layer(n=3, type="Estimate", id="pareto-tail-no-reversal") }}A Pareto tail gives a curve that also rises and falls, with a lower peak: at a 50% target the pair rests only for tail indices from about 1.6 to 2, where {% katex() %}q{% end %} peaks at 1.60 near an index of 1.77. That peak stays inside the band, so a Pareto tail never reaches the downward drift, and the drift up stops and returns without reversing.

<div style="margin:1.5em 0;">
<canvas id="chart-tail-regimes" role="img" aria-label="The 90th percentile of per-pod usage over its mean against the lognormal shape of per-pod usage. 0: 1.000; 0.3: 1.404; 0.5: 1.675; 0.55: 1.740; 0.7: 1.919; 0.9: 2.114; 1: 2.185; 1.2: 2.266; 1.2816: 2.273; 1.5: 2.220; 1.6: 2.161; 2: 1.756; 2.4: 1.216; 2.5: 1.082. A 50% target rests while q lies between 1.581 and 1.932, which the curve crosses at shapes 0.43, 0.71, 1.85, 2.13." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>A heavier usage tail can reverse the drift. Inside the green band a 50% target rests; below it the pair drifts up, above it down. As the tail grows the curve rises through the band, peaks at 2.27 and falls back, so one setting drifts up, rests, drifts down, rests and drifts up again. Past a shape of 1.2, shaded, the branches hold only in an idealized limit: enough pods that their average is steady, and samples that no CPU limit or node core count clips.</figcaption>
<script>
(function(){var S={"h":320,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"hband","y0":1.581,"y1":1.9324,"c":"c","al":0.18},{"t":"rect","x0":1.2,"x1":2.6,"y0":0.9,"y1":2.55,"c":"g","al":0.1},{"t":"txt","x":1.9,"y":1.0,"s":"shaded: many pods, nothing clipped","n":"idealized","al":"center","bl":"middle","c":"g"},{"t":"vline","x":0.4294,"c":"g"},{"t":"vline","x":0.7116,"c":"g"},{"t":"vline","x":1.8515,"c":"g"},{"t":"vline","x":2.1337,"c":"g"},{"t":"line","pts":[[0.0,1.0],[0.05,1.0648],[0.1,1.1311],[0.15,1.1984],[0.2,1.2666],[0.25,1.3353],[0.3,1.4042],[0.35,1.473],[0.4,1.5413],[0.45,1.6088],[0.5,1.675],[0.55,1.7396],[0.6,1.8021],[0.65,1.8623],[0.7,1.9196],[0.75,1.9738],[0.8,2.0244],[0.85,2.0712],[0.9,2.1137],[0.95,2.1517],[1.0,2.185],[1.05,2.2132],[1.1,2.2362],[1.15,2.2537],[1.2,2.2658],[1.25,2.2722],[1.3,2.273],[1.35,2.268],[1.4,2.2575],[1.45,2.2413],[1.5,2.2198],[1.55,2.1929],[1.6,2.161],[1.65,2.1242],[1.7,2.0828],[1.75,2.0371],[1.8,1.9875],[1.85,1.9342],[1.9,1.8777],[1.95,1.8182],[2.0,1.7563],[2.05,1.6922],[2.1,1.6264],[2.15,1.5592],[2.2,1.4911],[2.25,1.4224],[2.3,1.3535],[2.35,1.2847],[2.4,1.2163],[2.45,1.1487],[2.5,1.0822],[2.55,1.017],[2.6,0.9533]],"c":"b"},{"t":"pt","x":0.0,"y":1.0,"r":3.5,"c":"b"},{"t":"pt","x":0.3,"y":1.4042,"r":3.5,"c":"b"},{"t":"pt","x":0.5,"y":1.6749,"r":3.5,"c":"b"},{"t":"pt","x":0.55,"y":1.7395,"r":3.5,"c":"b"},{"t":"pt","x":0.7,"y":1.9195,"r":3.5,"c":"b"},{"t":"pt","x":0.9,"y":2.1136,"r":3.5,"c":"b"},{"t":"pt","x":1.0,"y":2.1849,"r":3.5,"c":"b"},{"t":"pt","x":1.2,"y":2.2657,"r":3.5,"c":"b"},{"t":"pt","x":1.2816,"y":2.2732,"r":3.5,"c":"b"},{"t":"pt","x":1.5,"y":2.2196,"r":3.5,"c":"b"},{"t":"pt","x":1.6,"y":2.1608,"r":3.5,"c":"b"},{"t":"pt","x":2.0,"y":1.7561,"r":3.5,"c":"b"},{"t":"pt","x":2.4,"y":1.2162,"r":3.5,"c":"b"},{"t":"pt","x":2.5,"y":1.0821,"r":3.5,"c":"b"},{"t":"txt","x":0.2147,"y":2.45,"s":"drift up","n":"up","al":"center","bl":"middle","c":"ink"},{"t":"txt","x":0.5705,"y":2.45,"s":"rest","n":"rest","al":"center","bl":"middle","c":"ink"},{"t":"txt","x":1.2815,"y":2.45,"s":"drift down","n":"down","al":"center","bl":"middle","c":"ink"},{"t":"txt","x":1.9926,"y":2.45,"s":"rest","n":"rest","al":"center","bl":"middle","c":"ink"},{"t":"txt","x":2.3669,"y":2.45,"s":"drift up","n":"up","al":"center","bl":"middle","c":"ink"},{"t":"txt","x":1.05,"y":1.7567,"s":"a 50% target rests","n":"rests","al":"center","bl":"middle","c":"c"}],"X":{"lo":0,"hi":2.6,"ticks":[[0,"0"],[0.5,"0.5"],[1,"1"],[1.5,"1.5"],[2,"2"],[2.5,"2.5"]],"title":"how heavy the tail of per-pod usage is (lognormal shape)","ntitle":"tail"},"Y":{"lo":0.9,"hi":2.55,"ticks":[[1,"1"],[1.5,"1.5"],[2,"2"],[2.5,"2.5"]],"title":"q: how spiky per-pod usage is, its 90th percentile over its mean","ntitle":"q (spikiness)"},"id":"chart-tail-regimes"};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
function draw(){var W=cv.clientWidth,H=S.h;var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.clearRect(0,0,W,H);
var dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
var P=dark?{ink:'#ddd',sub:'#aaa',grid:'#444',a:'#ef9a9a',b:'#8ab4f8',c:'#81c784',d:'#ffcc80',e:'#ce93d8',g:'#bbb'}:{ink:'#333',sub:'#555',grid:'#d6d6d6',a:'#b71c1c',b:'#1565c0',c:'#2e7d32',d:'#e65100',e:'#6a1b9a',g:'#777'};
if(dark){ctx.fillStyle='#1e1e1e';ctx.fillRect(0,0,W,H);}
var nar=W<560,fs=nar?9:11,L=nar?S.ml[0]:S.ml[1],R=nar?S.mr[0]:S.mr[1],T=S.mt,B=S.mb,pw=W-L-R,ph=H-T-B;
function sc(a,v){return a.log?(Math.log(v)-Math.log(a.lo))/(Math.log(a.hi)-Math.log(a.lo)):(v-a.lo)/(a.hi-a.lo);}
function X(v){return L+pw*sc(S.X,v);}function Y(v,k){return T+ph*(1-sc(k==='R'?S.R:S.Y,v));}
function tx(s,x,y,al,bl,col,bold){ctx.font=(bold?'bold ':'')+fs+'px sans-serif';ctx.textAlign=al||'left';ctx.textBaseline=bl||'middle';ctx.fillStyle=P[col]||P.ink;ctx.fillText(s,Math.round(x),Math.round(y));}
ctx.lineWidth=1;S.Y.ticks.forEach(function(t){var y=Math.round(Y(t[0],'L'))+0.5;ctx.strokeStyle=P.grid;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(L+pw,y);ctx.stroke();tx(t[1],L-5,y,'right','middle',S.Y.col||'sub');});
if(S.R){S.R.ticks.forEach(function(t){tx(t[1],L+pw+5,Y(t[0],'R'),'left','middle',S.R.col||'sub');});}
var xt=nar&&S.X.nticks?S.X.nticks:S.X.ticks;xt.forEach(function(t,i){var al=(sc(S.X,t[0])<0.01)?'left':(sc(S.X,t[0])>0.99?'right':'center');tx(t[1],X(t[0]),T+ph+6,al,'top','sub');});
ctx.strokeStyle=P.sub;ctx.beginPath();ctx.moveTo(L,T+ph+0.5);ctx.lineTo(L+pw,T+ph+0.5);ctx.stroke();
tx(nar&&S.Y.ntitle?S.Y.ntitle:S.Y.title,L,4,'left','top',S.Y.col||'ink');if(S.R){tx(nar&&S.R.ntitle?S.R.ntitle:S.R.title,L+pw,4,'right','top',S.R.col||'ink');}
tx(nar&&S.X.ntitle?S.X.ntitle:S.X.title,L+pw,H-2,'right','bottom','ink');
S.els.forEach(function(e){var k=e.ax||'L',c=P[e.c]||P.ink;ctx.setLineDash(e.dash?[5,4]:[]);ctx.globalAlpha=1;
if(e.t==='hband'){ctx.globalAlpha=('al' in e)?e.al:0.12;ctx.fillStyle=c;var y0=Y(e.y0,k),y1=Y(e.y1,k);ctx.fillRect(L,Math.min(y0,y1),pw,Math.abs(y1-y0));}
else if(e.t==='rect'){ctx.globalAlpha=('al' in e)?e.al:1;ctx.fillStyle=c;var rx0=X(e.x0),rx1=X(e.x1),ry0=Y(e.y0,k),ry1=Y(e.y1,k);ctx.fillRect(Math.min(rx0,rx1),Math.min(ry0,ry1),Math.abs(rx1-rx0),Math.abs(ry1-ry0));}
else if(e.t==='vline'){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(X(e.x))+0.5,T);ctx.lineTo(Math.round(X(e.x))+0.5,T+ph);ctx.stroke();}
else if(e.t==='hline'){ctx.strokeStyle=c;ctx.lineWidth=e.w||1;ctx.beginPath();ctx.moveTo(L,Math.round(Y(e.y,k))+0.5);ctx.lineTo(L+pw,Math.round(Y(e.y,k))+0.5);ctx.stroke();}
else if(e.t==='band'){ctx.globalAlpha=('al' in e)?e.al:0.18;ctx.fillStyle=c;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[2],k)):ctx.moveTo(X(p[0]),Y(p[2],k));});for(var i=e.pts.length-1;i>=0;i--){ctx.lineTo(X(e.pts[i][0]),Y(e.pts[i][1],k));}ctx.closePath();ctx.fill();if(e.edge){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;[1,2].forEach(function(j){ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[j],k)):ctx.moveTo(X(p[0]),Y(p[j],k));});ctx.stroke();});}}
else if(e.t==='line'){ctx.strokeStyle=c;ctx.lineWidth=e.w||2;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[1],k)):ctx.moveTo(X(p[0]),Y(p[1],k));});ctx.stroke();ctx.setLineDash([]);if(e.mk){e.pts.forEach(function(p){ctx.beginPath();ctx.arc(X(p[0]),Y(p[1],k),e.mk,0,6.2832);if(e.open){ctx.fillStyle=dark?'#1e1e1e':'#fff';ctx.fill();ctx.lineWidth=1.5;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}});}}
else if(e.t==='pt'){ctx.setLineDash([]);ctx.beginPath();ctx.arc(X(e.x),Y(e.y,k),e.r||4,0,6.2832);if(e.open){ctx.strokeStyle=c;ctx.lineWidth=1.8;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}}
else if(e.t==='txt'){var s=nar&&('n' in e)?e.n:e.s;if(s){tx(s,X(e.x)+(e.dx||0),Y(e.y,k)+(e.dy||0),e.al,e.bl,e.c,e.b);}}
ctx.setLineDash([]);ctx.globalAlpha=1;});}
draw();window.addEventListener('resize',draw);var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
</div>

{{ layer(n=3, type="Estimate", id="tail-scope") }}Two assumptions carry the diagram past its first rest, and both weaken as the shape grows.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="tail-scope-full") }}The first is that the average over pods is steady. The horizontal loop reads the mean of {% katex() %}n{% end %} samples, whose coefficient of variation is {% katex() %}\sqrt{(e^{\sigma^2} - 1)/n}{% end %}. At ten pods it is 0.19 at a shape of 0.55, 0.57 at 1.2 and 5.6 at 2.4, against a tolerance of 0.1. It falls to the tolerance at 36 pods for a shape of 0.55 and only at 31,635 for 2.4.

</details>

{{ layer(n=3, type="Estimate", id="tail-clipping") }}The second assumption is that nothing clips a sample. The share of the mean carried by samples above eight times the mean is 0.0002 at a shape of 0.55, 0.13 at 1.2, and 0.63 at 2.4. A pod whose mean use is an eighth of its node's cores cannot produce those samples. Its node cuts them off, and with them goes most of the mean the upper branches rest on. A CPU limit cuts them off sooner. The vertical loop keeps a limit in its original ratio to the request, which at these shapes is at most 2.6 times mean use. With a limit twice the request, no sample passes about five times the mean. The branches past a shape of 1.2 need pods with no CPU limit. The simulation above hands the horizontal loop the exact mean, so its endpoints show the many-pod limit at a small scale, not the behavior of ten real pods.

{{ layer(n=2, type="Fit", id="tail-reading") }}The map of regimes is the part of this seam that no steady-load test can reach. Its lower branches, up to the first rest, hold for a deployment of several dozen pods. The branches beyond a shape of about 1.2 belong to the many-pod, unclipped limit. A deployment of ten pods meets a noisy average there long before it meets the second rest, and what the horizontal loop does with that noise is outside this model. The same two loops, with the same settings and the same mean load, can drift up, rest, or drift down. Which one they do is decided by the tail of a single pod's usage. A service whose traffic grows burstier, with its mean unchanged, can cross from rest into drift. A team that measured the pair at rest last quarter has measured a point in this diagram, not a property of its configuration.

> **Physical translation.** Two people keep a room's temperature, one by the average reading of many thermometers and one by the reading most thermometers stay below. On a still day both readings move together. On a gusty day the second reading jumps with every draught, and the two people start to disagree, though the average has not changed. On a day of rare violent gusts the second reading settles back toward the average again, because the gusts are too rare to move it.

## A Frontier That Moves With the Tail

{{ layer(n=1, type="Bound", id="resting-frontier") }}The band of Proposition 3 also gives the frontier between utilization and the tail. A target rests at some margin of at least zero exactly when it lies at most {% katex() %}1/((1+m)q(1-\text{tol})){% end %} for some {% katex() %}m \ge 0{% end %}, and that bound is largest at {% katex() %}m = 0{% end %}. The highest target that can rest is therefore

{% katex(block=true) %}
u^\ast(\sigma) = \frac{1}{q(\sigma)\,(1-\text{tol})}
{% end %}

the resting frontier, and every smaller target rests at the margin that places it inside the band.

{{ layer(n=3, type="Estimate", id="frontier-numbers") }}With no tail the frontier lies above one, and every target can rest at a suitable margin. At a shape of 0.5 it is 0.663. It reaches its lowest, 0.489, at a shape of 1.28, where no margin of zero or more rests a 50% target. It rises again to 0.633 at 2.0 and above one at 2.5.

{{ layer(n=3, type="Estimate", id="frontier-margin") }}The margin that rests a 50% target with both loops exactly at their setpoints follows the same curve. It is 1.0 with no tail and 0.194 at 0.5, and below zero from about 0.78 to 1.79, where {% katex() %}q{% end %} exceeds 2.

{{ layer(n=2, type="Fit", id="frontier-reading") }}The frontier is continuous, and it moves. A target of 50% buys headroom for surges, and the frontier says what that headroom costs in a stable pairing as the load's tail changes. Through most of the range a margin can keep the pair at rest. Where the frontier dips below the target, no margin can, and the only levers left are the target itself or the horizontal loop's tolerance. [The Constraint Sequence Framework](@/blog/2025-12-27/index.md) orders what binds as the tail grows. For a light tail the shared signal binds first, as drift. For a moderate tail the margin's floor of zero binds next, as the frontier crossing the target. For a heavy tail the shared signal binds again, from the other side.

## The Pairing the Documentation Recommends

The documentation's alternative is to split the resources: the horizontal autoscaler on CPU, the vertical autoscaler on memory. In Bristol's terms this changes the gain matrix, and the relative gain says exactly how much.

With the horizontal loop on CPU utilization and the vertical loop on memory utilization, the actuators are {% katex() %}\log N{% end %} and {% katex() %}\log r_{\text{mem}}{% end %}. The outputs are now different numbers, and how they couple depends on how the runtime spends memory. Let it size its heap from the container's memory limit, which the vertical loop keeps in ratio to the request. Let garbage collection cost CPU according to the heap's size over the live set it traces, which is how the benchmarks below measure it. Then:

{% katex(block=true) %}
G_{\text{split}} = \begin{pmatrix} -(1 + \beta\,\theta_L) & -\beta \\ -\theta & -(1 - \xi) \end{pmatrix}
{% end %}

where:

- {% katex() %}\beta{% end %} - the elasticity of per-pod CPU use with respect to the heap over its live set; zero if memory has no effect on CPU
- {% katex() %}\theta{% end %} - the share of the per-pod memory the vertical loop observes that grows in proportion to per-pod load; zero for a fixed footprint, one for memory proportional to work
- {% katex() %}\theta_L{% end %} - the share of the live set that grows in proportion to per-pod load; scaling out shrinks it, which raises the heap's multiple of it and lowers collection CPU
- {% katex() %}\xi{% end %} - the elasticity of observed memory with respect to the request; zero for a heap that stays near its working set, toward one for a heap that grows into its limit
- {% katex() %}s_H{% end %} - the heap's share of the memory the vertical loop observes
- {% katex() %}\xi_H{% end %} and {% katex() %}\theta_{\text{off}}{% end %} - the heap's own elasticity with respect to its limit, and the elasticity with which memory outside the heap follows per-pod load

<span id="prop-6"></span>
<details>
<summary>Proposition 6 -- The Split Is Safe While Memory Stays Out of CPU: relative gain one without coupling; with it, singular only where observed memory follows load or the limit more than the live set does</summary>

**Proposition 6** (The Split Is Safe While Memory Stays Out of CPU). *Let a horizontal autoscaler hold CPU and a vertical autoscaler hold memory. Let per-pod CPU use follow load per pod and move with the heap's multiple of its live set at a constant elasticity {% katex() %}-\beta{% end %}. Let the live set and the observed memory follow load per pod with shares {% katex() %}\theta_L{% end %} and {% katex() %}\theta{% end %}, and the observed memory follow the memory request with elasticity {% katex() %}\xi{% end %}. Then the relative gain of the horizontal loop is*

{% katex(block=true) %}
\lambda_{11} = \frac{(1 + \beta\,\theta_L)(1 - \xi)}{(1 + \beta\,\theta_L)(1 - \xi) - \beta\,\theta}
{% end %}

*It is exactly one when {% katex() %}\beta = 0{% end %}. It rises without bound as the denominator approaches zero, where the matrix is singular, and is negative beyond. With a live set that does not follow load and a heap that stays near its working set it is {% katex() %}1/(1 - \beta\theta){% end %}. Only memory outside the heap then follows load, at most in proportion, so {% katex() %}\theta \le 1 - s_H{% end %}, and it turns singular only if {% katex() %}\beta\,(1 - s_H) \ge 1{% end %}. With a live set that follows load as the observed memory does and a heap near its working set it is {% katex() %}1 + \beta\theta{% end %}, and never singular.*

*Proof.* CPU utilization is per-pod CPU use over the CPU request. Per-pod CPU use falls with {% katex() %}N{% end %} in proportion to load per pod, and moves with the heap's multiple of its live set with elasticity {% katex() %}-\beta{% end %}. The heap follows the request, and the live set falls with {% katex() %}N{% end %} with share {% katex() %}\theta_L{% end %}, so the multiple rises with both. Per pod, with {% katex() %}c_{\text{pod}}{% end %} its CPU use, {% katex() %}L{% end %} its live set and {% katex() %}r_{\text{mem}}{% end %} its memory request,

{% katex(block=true) %}
c_{\text{pod}} \propto \frac{D}{N}\Big(\frac{r_{\text{mem}}}{L}\Big)^{-\beta}, \quad L \propto \Big(\frac{D}{N}\Big)^{\theta_L} \;\Longrightarrow\; c_{\text{pod}} \propto N^{-(1+\beta\theta_L)}\, r_{\text{mem}}^{-\beta}
{% end %}

and the CPU request is fixed, so the first row is {% katex() %}(-(1 + \beta\theta_L), -\beta){% end %}. Memory utilization is observed memory over the request. Observed memory falls with {% katex() %}N{% end %} with share {% katex() %}\theta{% end %} and rises with the request with elasticity {% katex() %}\xi{% end %}, which gives the second row. Definition 3 then gives {% katex() %}G_{12}G_{21}/(G_{11}G_{22}) = \beta\theta / ((1 + \beta\theta_L)(1 - \xi)){% end %}, and with it the stated form. The determinant {% katex() %}(1 + \beta\theta_L)(1 - \xi) - \beta\theta{% end %} vanishes where the denominator does and changes sign beyond it, and so does {% katex() %}\lambda_{11}{% end %}. With {% katex() %}\theta_L = 0{% end %} no part of the heap's live set follows load, so the load-following memory lies outside the heap, which holds {% katex() %}s_H{% end %} of observed memory; hence {% katex() %}\theta \le 1 - s_H{% end %}, and with {% katex() %}\xi = 0{% end %} the denominator {% katex() %}1 - \beta\theta{% end %} is at least {% katex() %}1 - \beta(1 - s_H){% end %}.

</details>

{{ layer(n=1, type="Bound", id="triangular-is-the-recommendation") }}Without coupling the matrix is triangular and the relative gain is one. That is the documented recommendation, stated as a condition. The pairing can be designed one loop at a time because closing the vertical loop does not change the horizontal loop's gain. The recommendation is right. What the proposition adds is the term that keeps it right.

{{ layer(n=2, type="Fit", id="where-beta-comes-from") }}The coupling term is not exotic. A memory request caps a container's memory only through its limit, and the vertical autoscaler's README says it "will also maintain ratios between requests and limits that were specified in initial containers configuration"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Vertical Pod Autoscaler") }}. A runtime configured to size its heap from the container's memory limit therefore gets a smaller heap when the request shrinks. A smaller heap means more frequent garbage collection, and garbage collection spends CPU. So a vertical loop that lowers a memory request can raise CPU use, which the horizontal loop answers by adding pods. That is {% katex() %}\beta > 0{% end %}. The same multiple moves with the replica count: where the live set follows load, scaling out shrinks it and lowers collection CPU, which is {% katex() %}\theta_L{% end %}. And a heap sized from a limit often grows toward it, so the memory the vertical loop observes rises with the request it sets, which is {% katex() %}\xi{% end %}.

{{ layer(n=3, type="Estimate", id="hertz-berger-beta") }}The size of {% katex() %}\beta{% end %} depends on how close the heap sits to its working set. Hertz and Berger measured the cost of garbage collection against explicit memory management across Java benchmarks{{ cite(ref="13", title="Hertz, M. & Berger, E.D. (2005) -- Quantifying the Performance of Garbage Collection vs. Explicit Memory Management, OOPSLA 2005") }}. With five times as much memory as explicit management needs, the collector matched it. With three times, it ran 17% slower. With twice, "nearly 70%" slower. Read as an elasticity of run time with respect to heap size, that is about 0.92 between twice and three times that memory, and 0.31 between three and five times. With a live set that does not follow load, {% katex() %}\theta{% end %} is at most the share of memory outside the heap. With half the memory in the heap the relative gain is then 1.85 near the knee, the heap size of about twice that memory below which collection cost climbs steeply, and 1.18 above it, and with a quarter 3.23 and 1.30. Because {% katex() %}\beta{% end %} stays below one, no share of heap turns it singular. These numbers come from benchmarks of 2005 and from run time rather than CPU.

{{ layer(n=1, type="Bound", id="current-collectors") }}Current collectors have been measured more directly. Cai and three coauthors estimated the cost of five production collectors in OpenJDK 17 at eight heap sizes, from 1.4 to 6 times the minimum heap. Their measure is a lower bound on the CPU cycles each collector adds over running without collection{{ cite(ref="14", title="Cai, Z., Blackburn, S.M., Bond, M.D. & Maas, M. (2022) -- Distilling the Real Cost of Production Garbage Collectors, ISPASS 2022") }}. With a modestly sized heap they found the collectors "spending *at least* 7-82% more wall-clock time and 6-92% more CPU cycles relative to the baseline cost", and that "newer low-pause GCs are significantly more expensive than older GCs". Blackburn and five coauthors repeated the measurement on the collectors of OpenJDK 21 and found the same pattern, which they call "robust across JVM versions and benchmark versions"{{ cite(ref="14", title="Blackburn, S.M. and five coauthors (2025) -- Rethinking Java Performance Analysis, ASPLOS 2025") }}. Neither study covers ZGC's generational mode, which arrived in OpenJDK 21. Cai's doctoral thesis, which reports both, left it out because it could not finish every benchmark at heaps below six times the minimum, so its {% katex() %}\beta{% end %} is not known here.

{{ layer(n=3, type="Estimate", id="current-beta") }}Read as an elasticity of CPU cycles with respect to heap size, their averages put the knee where the 2005 benchmarks did, and for one collector past it. The steepest steps, and the relative gain each gives with half the memory in the heap:

| Collector | Steepest elasticity, at heap multiples | Relative gain |
| :--- | :--- | :--- |
| Parallel | 1.28, at 1.4 to 1.9 | 2.78 |
| G1 | 0.58, at 1.9 to 2.4 | 1.41 |
| ZGC | 0.60, at 2.4 to 3 | 1.43 |

Shenandoah's steepest is 0.55, a gain of 1.38. With a live set that does not follow load, only memory outside the heap follows it. The Parallel pairing then reaches the singular point only if the heap holds less than 21.9% of the memory the vertical loop observes. With a quarter of it in the heap the gain is 24.97, nearly singular.

{{ layer(n=2, type="Fit", id="beta-is-an-order-of-magnitude") }}These elasticities come from neighboring table values rounded to two decimals. They show an order of magnitude and are not a measurement of any service. These are elasticities of the runtime's own CPU, and a pod's {% katex() %}\beta{% end %} is that elasticity times the share of the pod's CPU the runtime spends. A small heap share with a live set that ignores load fits a service whose load-following memory lives off the heap, in direct buffers or another container in the pod. A team that wants the real {% katex() %}\beta{% end %} has to measure CPU against heap for its own workload.

{{ layer(n=3, type="Estimate", id="structure-numbers") }}The structure of the heap decides the sign, not the collector alone. If the live set follows load as the observed memory does, at {% katex() %}\theta = \theta_L = 1{% end %}, the Parallel collector's gain is 2.28, G1's 1.58 and ZGC's 1.60. None of them turns singular while the heap stays near its working set, because scaling out lowers collection CPU as much as the vertical loop's answer raises it. Whether a heap that grows into its limit can change that is taken up below, and the answer turns on the memory outside the heap.

{{ layer(n=1, type="Bound", id="xi-alone") }}The same term limits the vertical loop on its own. Its diagonal entry, {% katex() %}-(1 - \xi){% end %}, is how far the memory it holds falls, relative to the request, when the request rises. At {% katex() %}\xi = 1{% end %} a heap that fills whatever limit it is given makes observed memory follow the request one for one. The vertical loop alone then has no rest point. Each recommendation is a margin above the memory it observes, and the memory it observes is a fixed share of the request. Where the margin outgrows the share the heap leaves unused, each recommendation raises the memory it will observe next; where it falls short, each lowers it; only where the two match exactly does every request rest. That ratchet needs no horizontal loop at all.

{{ layer(n=2, type="Fit", id="beta-xi-together") }}The two terms are also not independent. Take a runtime that sizes its heap from the limit and lets the heap fill toward it before collecting. It has {% katex() %}\beta > 0{% end %} and {% katex() %}\xi > 0{% end %} for one reason: the limit sets both how often it collects and how much memory the container reports. The same reason ties {% katex() %}\xi{% end %} to {% katex() %}\theta{% end %}. Take, as a local scaling assumption rather than an identity, that heap memory doubles when its live set and its limit both double, so its elasticities in the two sum to one. Fixed parts of the heap, such as a collector's metadata, class metadata and a generation's minimum size, break it near small heaps. A heap whose size follows the limit with elasticity {% katex() %}\xi_H{% end %} follows its live set with only {% katex() %}1 - \xi_H{% end %}. With a share {% katex() %}s_H{% end %} of observed memory in the heap, and {% katex() %}\theta_{\text{off}}{% end %} for how the memory outside it follows load,

{% katex(block=true) %}
\xi = s_H\,\xi_H, \qquad \theta = (s_H - \xi)\,\theta_L + (1 - s_H)\,\theta_{\text{off}}, \qquad (1 + \beta\theta_L)(1 - \xi) - \beta\theta = (1 - \xi) - \beta\,(1 - s_H)(\theta_{\text{off}} - \theta_L)
{% end %}

{{ layer(n=1, type="Bound", id="heap-fill-cancels") }}The terms in {% katex() %}\xi\theta_L{% end %} cancel. A heap that fills its limit lowers the vertical loop's own gain and the coupling by the same amount. Where the live set and the memory outside the heap follow load alike, the determinant is {% katex() %}1 - \xi{% end %}, positive at any fill, and the gain stays {% katex() %}1 + \beta\theta_L{% end %}. The fill can reverse the pairing only where memory outside the heap follows load faster than the live set, and then only for {% katex() %}\beta > (1-\xi)/((1-s_H)(\theta_{\text{off}} - \theta_L)){% end %}. Since {% katex() %}1 - \xi \ge 1 - s_H{% end %}, a collector with {% katex() %}\beta{% end %} below one never turns singular, at any fill and any heap share, while the memory outside the heap grows no faster than load. The chart below reads {% katex() %}\beta{% end %} at its measured value with {% katex() %}\xi = 0{% end %}, a heap held near its working set.

{{ layer(n=3, type="Estimate", id="heap-fill-numbers") }}The case most favorable to a reversal is a live set that ignores load with half the memory outside the heap following it. There the Parallel collector's gain is 2.78 with the heap near its working set. It turns singular once the heap's own elasticity {% katex() %}\xi_H{% end %} passes 0.72, and reads -15.0 at 0.8. G1, Shenandoah and ZGC never turn singular, and read 1.938, 1.838 and 1.995 at 0.8, computed from the elasticities before the table rounds them to two decimals.

{{ layer(n=2, type="Fit", id="what-the-gains-mean") }}The numbers have a standard operational reading. A relative gain between one and about three, as G1, Shenandoah and ZGC give, means a weaker loop than either alone, a range process control still pairs on. A negative relative gain means more: Grosdidier, Morari and Holt showed that with integral action in both loops a pairing with a negative relative gain is unstable in at least one of three cases, both loops closed, that loop opened, or that loop alone, however each is tuned on its own{{ cite(ref="8", title="Bristol, E.H. (1966); and Grosdidier, P., Morari, M. & Holt, B.R. (1985) -- Closed-loop properties from steady-state gain information, Industrial & Engineering Chemistry Fundamentals 24(2)") }}. Both autoscalers act as integrators, so by the integrity result above a reading of -15.0 marks a pairing that is unstable in at least one of its three cases.

{{ layer(n=2, type="Fit", id="go-memory-limit") }}The cliff is not only a Java matter. Go's runtime lets a program set a soft memory limit, and as the heap nears it the collector runs more often, so CPU climbs with memory the way it does for the Parallel collector near a full heap{{ cite(ref="14", title="The Go Authors -- A Guide to the Go Garbage Collector, section Memory limit") }}. The climb is bounded: the runtime caps the collector at roughly half the CPU over a short window and lets memory pass the limit rather than collect without end, so the program slows by at most a factor of two. A Go service whose limit sits close to its container's memory request, with memory outside the heap that follows load, can enter the region where the relative gain turns negative. A vertical loop that raises the request moves the limit only if the limit is derived from the request; a fixed value set at deploy time stays where it was.

{{ layer(n=3, type="Estimate", id="concurrent-keep-coupling") }}The collectors built for short pauses keep the coupling where the others lose it. Between 5.2 and 6 times the minimum heap, the table's values give an elasticity of zero for Serial and G1 and 0.07 for Parallel. For Shenandoah the same step gives 0.16, and for ZGC 0.31, the elasticity the 2005 benchmarks show above three times the minimum heap. A team that moves to a concurrent collector for its pause times keeps something else too. The vertical loop's memory request stays inside the horizontal loop's CPU signal at heap sizes where an older collector would have let it go.

{{ layer(n=2, type="Fit", id="the-margin-pushes-toward-the-knee") }}The direction matters more than the number. The vertical autoscaler's job is to bring a memory request down to its usage plus a margin. A heap sized from that request is brought down toward its working set, which is exactly where the collector's cost per byte rises fastest and {% katex() %}\beta{% end %} is largest. The gain matrix of Definition 2 is a Jacobian at the operating point, so {% katex() %}\beta{% end %} is the slope at the heap the deployment has now. As the vertical loop brings the heap toward its working set, {% katex() %}\beta{% end %} rises. The determinant {% katex() %}(1 + \beta\theta_L)(1 - \xi) - \beta\theta{% end %} then falls toward zero whenever the memory outside the heap follows load faster than the live set, as the identity above shows. A heap that fills its limit does not do it alone. Where that holds, the recommended pairing is safe at rest and less safe the better the vertical autoscaler does its job.

<div style="margin:1.5em 0;">
<canvas id="chart-coupling" role="img" aria-label="Relative gain of the CPU loop in the split pairing against the heap's share of the memory a pod uses, for a live set that does not follow load, at the largest coupling that share allows; a gain of 1 means the loops are independent. Collectors of OpenJDK 17, measured by Cai and coauthors in 2022. Parallel, beta 1.28: 24.97 at 25%, 2.78 at 50%, 1.47 at 75%; Serial, beta 0.40: 1.43 at 25%, 1.25 at 50%, 1.11 at 75%; G1, beta 0.58: 1.77 at 25%, 1.41 at 50%, 1.17 at 75%; Shenandoah, beta 0.55: 1.7 at 25%, 1.38 at 50%, 1.16 at 75%; ZGC, beta 0.60: 1.81 at 25%, 1.43 at 50%, 1.18 at 75%. Only the Parallel collector turns singular, at a heap of 21.9% of memory, and is reversed below it." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>How much the memory autoscaler disturbs the CPU autoscaler, as the heap takes a smaller share of a pod's memory. At 1 the two do not affect each other. For Serial, G1, Shenandoah and ZGC the effect stays small (gray band). Only the Parallel collector breaks the pairing: its curve runs off the scale toward a heap of 21.9% of memory, and below that the memory autoscaler turns the CPU autoscaler's corrections around. Collector costs: OpenJDK 17, measured by Cai and coauthors.</figcaption>
<script>
(function(){var S={"id":"chart-coupling","h":320,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"rect","x0":0,"x1":0.219,"y0":0,"y1":10,"c":"a","al":0.08},{"t":"vline","x":0.219,"c":"a"},{"t":"txt","x":0.01,"y":9.7,"s":"reversed for Parallel","n":"reversed","al":"left","bl":"top","c":"a","b":true},{"t":"txt","x":0.219,"y":0.25,"s":"singular at a 21.9% heap","n":"21.9%","al":"left","bl":"bottom","dx":5,"c":"a","b":true},{"t":"hline","y":1,"c":"g","w":1,"dash":true},{"t":"band","pts":[[0.0,1.664,2.49],[0.05,1.611,2.317],[0.1,1.561,2.167],[0.15,1.513,2.035],[0.2,1.469,1.918],[0.25,1.427,1.814],[0.3,1.388,1.721],[0.35,1.35,1.637],[0.4,1.315,1.56],[0.45,1.281,1.491],[0.5,1.249,1.427],[0.55,1.219,1.369],[0.6,1.19,1.315],[0.65,1.162,1.265],[0.7,1.136,1.219],[0.75,1.111,1.176],[0.8,1.087,1.136],[0.85,1.064,1.099],[0.9,1.042,1.064],[0.95,1.02,1.031]],"c":"g","al":0.35},{"t":"line","pts":[[0.3,9.611],[0.35,5.951],[0.4,4.31],[0.45,3.378],[0.5,2.777],[0.55,2.358],[0.6,2.049],[0.65,1.812],[0.7,1.623],[0.75,1.471],[0.8,1.344],[0.85,1.238],[0.9,1.147],[0.95,1.068]],"c":"a","w":3},{"t":"txt","x":0.45,"y":9.4,"s":"red: Parallel collector, OpenJDK 17","n":"red: Parallel","al":"left","bl":"middle","c":"a","b":true},{"t":"txt","x":0.45,"y":8.6,"s":"gray band: Serial, G1, Shenandoah, ZGC, OpenJDK 17","n":"gray: the others","al":"left","bl":"middle","c":"sub","b":false}],"X":{"lo":0,"hi":1.0,"ticks":[[0,"0%"],[0.25,"25%"],[0.5,"50%"],[0.75,"75%"],[1.0,"100%"]],"title":"heap's share of the memory a pod uses","ntitle":"heap share"},"Y":{"lo":0,"hi":10,"ticks":[[0,"0"],[1,"1"],[2,"2"],[4,"4"],[6,"6"],[8,"8"],[10,"10"]],"title":"relative gain of the CPU loop (1: the loops are independent)","ntitle":"relative gain"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
function draw(){var W=cv.clientWidth,H=S.h;var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.clearRect(0,0,W,H);
var dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
var P=dark?{ink:'#ddd',sub:'#aaa',grid:'#444',a:'#ef9a9a',b:'#8ab4f8',c:'#81c784',d:'#ffcc80',e:'#ce93d8',g:'#bbb'}:{ink:'#333',sub:'#555',grid:'#d6d6d6',a:'#b71c1c',b:'#1565c0',c:'#2e7d32',d:'#e65100',e:'#6a1b9a',g:'#777'};
if(dark){ctx.fillStyle='#1e1e1e';ctx.fillRect(0,0,W,H);}
var nar=W<560,fs=nar?9:11,L=nar?S.ml[0]:S.ml[1],R=nar?S.mr[0]:S.mr[1],T=S.mt,B=S.mb,pw=W-L-R,ph=H-T-B;
function sc(a,v){return a.log?(Math.log(v)-Math.log(a.lo))/(Math.log(a.hi)-Math.log(a.lo)):(v-a.lo)/(a.hi-a.lo);}
function X(v){return L+pw*sc(S.X,v);}function Y(v,k){return T+ph*(1-sc(k==='R'?S.R:S.Y,v));}
function tx(s,x,y,al,bl,col,bold){ctx.font=(bold?'bold ':'')+fs+'px sans-serif';ctx.textAlign=al||'left';ctx.textBaseline=bl||'middle';ctx.fillStyle=P[col]||P.ink;ctx.fillText(s,Math.round(x),Math.round(y));}
ctx.lineWidth=1;S.Y.ticks.forEach(function(t){var y=Math.round(Y(t[0],'L'))+0.5;ctx.strokeStyle=P.grid;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(L+pw,y);ctx.stroke();tx(t[1],L-5,y,'right','middle',S.Y.col||'sub');});
if(S.R){S.R.ticks.forEach(function(t){tx(t[1],L+pw+5,Y(t[0],'R'),'left','middle',S.R.col||'sub');});}
var xt=nar&&S.X.nticks?S.X.nticks:S.X.ticks;xt.forEach(function(t,i){var al=(sc(S.X,t[0])<0.01)?'left':(sc(S.X,t[0])>0.99?'right':'center');tx(t[1],X(t[0]),T+ph+6,al,'top','sub');});
ctx.strokeStyle=P.sub;ctx.beginPath();ctx.moveTo(L,T+ph+0.5);ctx.lineTo(L+pw,T+ph+0.5);ctx.stroke();
tx(nar&&S.Y.ntitle?S.Y.ntitle:S.Y.title,L,4,'left','top',S.Y.col||'ink');if(S.R){tx(nar&&S.R.ntitle?S.R.ntitle:S.R.title,L+pw,4,'right','top',S.R.col||'ink');}
tx(nar&&S.X.ntitle?S.X.ntitle:S.X.title,L+pw,H-2,'right','bottom','ink');
S.els.forEach(function(e){var k=e.ax||'L',c=P[e.c]||P.ink;ctx.setLineDash(e.dash?[5,4]:[]);ctx.globalAlpha=1;
if(e.t==='hband'){ctx.globalAlpha=('al' in e)?e.al:0.12;ctx.fillStyle=c;var y0=Y(e.y0,k),y1=Y(e.y1,k);ctx.fillRect(L,Math.min(y0,y1),pw,Math.abs(y1-y0));}
else if(e.t==='rect'){ctx.globalAlpha=('al' in e)?e.al:1;ctx.fillStyle=c;var rx0=X(e.x0),rx1=X(e.x1),ry0=Y(e.y0,k),ry1=Y(e.y1,k);ctx.fillRect(Math.min(rx0,rx1),Math.min(ry0,ry1),Math.abs(rx1-rx0),Math.abs(ry1-ry0));}
else if(e.t==='vline'){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(X(e.x))+0.5,T);ctx.lineTo(Math.round(X(e.x))+0.5,T+ph);ctx.stroke();}
else if(e.t==='hline'){ctx.strokeStyle=c;ctx.lineWidth=e.w||1;ctx.beginPath();ctx.moveTo(L,Math.round(Y(e.y,k))+0.5);ctx.lineTo(L+pw,Math.round(Y(e.y,k))+0.5);ctx.stroke();}
else if(e.t==='band'){ctx.globalAlpha=('al' in e)?e.al:0.18;ctx.fillStyle=c;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[2],k)):ctx.moveTo(X(p[0]),Y(p[2],k));});for(var i=e.pts.length-1;i>=0;i--){ctx.lineTo(X(e.pts[i][0]),Y(e.pts[i][1],k));}ctx.closePath();ctx.fill();if(e.edge){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;[1,2].forEach(function(j){ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[j],k)):ctx.moveTo(X(p[0]),Y(p[j],k));});ctx.stroke();});}}
else if(e.t==='line'){ctx.strokeStyle=c;ctx.lineWidth=e.w||2;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[1],k)):ctx.moveTo(X(p[0]),Y(p[1],k));});ctx.stroke();ctx.setLineDash([]);if(e.mk){e.pts.forEach(function(p){ctx.beginPath();ctx.arc(X(p[0]),Y(p[1],k),e.mk,0,6.2832);if(e.open){ctx.fillStyle=dark?'#1e1e1e':'#fff';ctx.fill();ctx.lineWidth=1.5;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}});}}
else if(e.t==='pt'){ctx.setLineDash([]);ctx.beginPath();ctx.arc(X(e.x),Y(e.y,k),e.r||4,0,6.2832);if(e.open){ctx.strokeStyle=c;ctx.lineWidth=1.8;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}}
else if(e.t==='txt'){var s=nar&&('n' in e)?e.n:e.s;if(s){tx(s,X(e.x)+(e.dx||0),Y(e.y,k)+(e.dy||0),e.al,e.bl,e.c,e.b);}}
ctx.setLineDash([]);ctx.globalAlpha=1;});}
draw();window.addEventListener('resize',draw);var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
</div>

> **Physical translation.** A shower with separate taps for hot and cold, each with its own thermostat, one holding the temperature and one holding the flow. In a building where the pipes are independent, each tap can be set alone. In a building where opening the cold tap drops the pressure on the hot one, adjusting the flow changes the temperature, and the temperature thermostat answers by moving the hot tap, which changes the flow. Behind the wall, the pipes connect what the labels on the taps keep apart.

## The Other Recommendation: Custom Metrics

The same documentation entry permits a second pairing: the vertical autoscaler with the horizontal autoscaler "on custom and external metrics". Requests per second per pod, queue length per pod, in-flight requests per pod and latency are all such metrics, and all are common choices for the horizontal loop. The recommendation treats them as one class. The relative gain does not.

{{ layer(n=1, type="Bound", id="the-links-in-the-chain") }}Two documented facts connect a custom metric back to the CPU request. The vertical autoscaler maintains the ratio between a container's requests and limits as it changes the request, as its README says{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Vertical Pod Autoscaler") }}. And a CPU limit is enforced by throttling: "When a container approaches its `cpu` limit, the kernel will restrict access to the CPU corresponding to the container's limit. Thus, a `cpu` limit is a hard limit the kernel enforces"{{ cite(ref="5", title="The Kubernetes Authors (2026) -- Kubernetes documentation and the Kubernetes 1.37 release, kubernetes.io") }}. A vertical loop that lowers a pod's CPU request therefore lowers its limit, and a pod near its limit then serves fewer requests per second.

Write the horizontal loop's metric as a function of the load each pod receives over the rate each pod can serve. Queue length, in-flight requests and latency all rise with that ratio, each with its own shape. Let the metric's elasticity with respect to the ratio be {% katex() %}\varepsilon{% end %}, and let a pod's service rate scale with its CPU request with elasticity {% katex() %}\gamma{% end %}. With the vertical loop still on CPU utilization, the gain matrix is

{% katex(block=true) %}
G_{\text{custom}} = \begin{pmatrix} -\varepsilon & -\varepsilon\gamma \\ -1 & -1 \end{pmatrix}
{% end %}

where:

- {% katex() %}\varepsilon{% end %} - how steeply the custom metric rises with load per pod over service rate per pod; any positive value
- {% katex() %}\gamma{% end %} - the elasticity of a pod's service rate with respect to its CPU request; zero if the request does not limit how fast a pod serves, one if service is bound by CPU at the limit

<span id="prop-7"></span>
<details>
<summary>Proposition 7 -- A Custom Metric Is Separate Only If It Ignores CPU: the horizontal loop's relative gain on a metric of load over service rate is 1/(1 - gamma), whatever the metric's own elasticity</summary>

**Proposition 7** (A Custom Metric Is Separate Only If It Ignores CPU). *For a horizontal autoscaler on a custom metric that rises with load per pod over service rate per pod, and a vertical autoscaler on CPU utilization, the horizontal loop's relative gain is*

{% katex(block=true) %}
\lambda_{11} = \frac{1}{1 - \gamma}
{% end %}

*It does not depend on the metric's elasticity {% katex() %}\varepsilon{% end %}. It is one for a metric that does not depend on the CPU request, and the matrix is singular at {% katex() %}\gamma = 1{% end %}, where the custom metric carries the same signal as CPU utilization.*

*Proof.* The metric depends on {% katex() %}N{% end %} and {% katex() %}r{% end %} only through load per pod over service rate per pod, {% katex() %}D/(N\,\mu(r)){% end %} with {% katex() %}\mu{% end %} of elasticity {% katex() %}\gamma{% end %} in {% katex() %}r{% end %}. Its elasticities are therefore {% katex() %}-\varepsilon{% end %} in {% katex() %}N{% end %} and {% katex() %}-\varepsilon\gamma{% end %} in {% katex() %}r{% end %}, the first row. The vertical loop's output is CPU utilization, {% katex() %}D/(N r){% end %}, the second row {% katex() %}(-1, -1){% end %}. Definition 3 gives {% katex() %}G_{12}G_{21}/(G_{11}G_{22}) = (\varepsilon\gamma)/\varepsilon = \gamma{% end %}: the elasticity {% katex() %}\varepsilon{% end %} multiplies a whole row and cancels, so the relative gain is the same for every metric of this form.

</details>

{{ layer(n=1, type="Bound", id="what-gamma-separates") }}The proposition splits the documented class of custom metrics in two. Requests per second per pod measures load and nothing about how fast a pod serves it. For that metric's purposes {% katex() %}\gamma = 0{% end %}, and the pairing has relative gain one: the recommendation holds. A metric that rises when pods serve more slowly, latency, in-flight requests or queue length per pod, inherits the pod's service rate, and with it the CPU request. At {% katex() %}\gamma{% end %} of 0.25 the relative gain is 1.33; at 0.5, 2; at 0.75, 4; at 0.9, 10; at 0.95, 20. At one, the custom metric and CPU utilization are the same number written two ways, and Proposition 2 applies to a pairing the documentation recommends.

{{ layer(n=2, type="Fit", id="what-sets-gamma") }}What sets {% katex() %}\gamma{% end %} in practice is how close a pod runs to its CPU limit. A pod that uses well under its limit is not throttled, and a smaller request changes nothing about how fast it serves: {% katex() %}\gamma{% end %} is near zero. A pod that runs at its limit is throttled, and its service rate follows the limit: {% katex() %}\gamma{% end %} is near one for a CPU-bound service. The vertical autoscaler decides where the pod runs. With the limit equal to the request, a common configuration, and a request set at 1.15 times a usage percentile, a pod spends its busy moments close to its limit. With the limit at twice the request, it rarely reaches it. The ratio the vertical autoscaler preserves, chosen once when the deployment was written, therefore decides whether the documented custom-metric pairing is two loops or one.

> **Physical translation.** A shop measures its queue rather than its tills, on the theory that the queue is a separate signal from how many tills are open. One manager opens tills when the queue is long. Another, watching how busy each till is, slows each till down when it looks idle. The queue grows exactly when the tills slow down, so the two managers are steering by one fact, whatever the dashboard calls it.

## What Each Status Shows

Every result so far predicts a drift that the deployment's metrics do not show. The two controllers publish status objects of their own, and the API defines exactly what each can report. Either might show what is happening.

{{ layer(n=1, type="Bound", id="the-horizontal-status") }}Nothing in the horizontal autoscaler's status signals the drift. Its conditions report whether it can scale, whether a transient issue is blocking it and whether its result was capped at the replica range. Since scaling to zero became beta in Kubernetes 1.37, they also report whether it scaled to zero{{ cite(ref="5", title="The Kubernetes Authors (2026) -- Kubernetes documentation and the Kubernetes 1.37 release, kubernetes.io") }}. During the drift every one of them reports a healthy controller, which it is. The cap is the only condition that turns on, and only when the replica count reaches its maximum: at the end of the drift, not at its start.

{{ layer(n=1, type="Bound", id="the-vertical-status") }}The vertical autoscaler's status is no better placed. It reports a target request with lower and upper bounds, and conditions for whether it has a recommendation, enough history and a valid target{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Vertical Pod Autoscaler") }}. The condition that sounds like the right alarm is defined for a different case: "If VerticalPodAutoscaler cannot use specified target it will report ConfigUnsupported condition". That is a problem with the object the autoscaler points at. Another controller acting on the same pods is not one, and during the drift the recommender has its history, its target and a recommendation.

{{ layer(n=2, type="Fit", id="the-drift-lives-between-two-status-objects") }}No condition in either API describes another controller. That is by design: each status describes its own controller, and each controller's contract is about its own behavior. The drift lives between the two status objects. It shows in two fields read together: the horizontal autoscaler's desired replicas rising over days while the vertical autoscaler's CPU recommendation falls, with demand flat. Neither team that owns one of the two objects has a reason to plot the other's field.

{{ layer(n=3, type="Estimate", id="how-long-until-limited") }}How long the drift runs before the only condition that can change does change depends on the configured maximum. In the specimen's trace the replica count passes 100 on day 6 and 1,000 on day 19. A maximum of 100 replicas would end the drift within a week, when the autoscaler reports that scaling is limited; a maximum of 1,000, within three. Either way, the first alarm is the drift running into a wall the configuration put there for a different reason.

{{ layer(n=2, type="Fit", id="in-place-is-quieter") }}What changes with the mode is how visible each step is. In the recreate mode every step evicts the running pods, in batches the updater's eviction tolerance holds to half the replicas. A restart count on a dashboard at least marks the day it happened. Under the in-place modes the request changes inside a running pod, and the step leaves no restart behind. The newer the mode, the less trace the drift leaves.

## Reading the Staircase in a Real Cluster

A drift this slow is easy to mistake for growth. A deployment that gains 70% more replicas every three days looks, on a weekly capacity review, like a service whose traffic is rising. The staircase has a signature that growth does not, and every part of it can be computed from the two controllers' configuration before anyone looks at a graph.

{{ layer(n=2, type="Fit", id="the-signature") }}Four features separate the staircase from growth. The steps come at a fixed interval, {% katex() %}h \log_2(1/(1-p)){% end %}, 79.7 hours at the defaults, whatever the traffic does. Consecutive plateaus stand in a fixed ratio, close to {% katex() %}1/((1+m)u_h){% end %}, 1.7 at a 50% target. The total CPU the deployment requests does not move. And the vertical autoscaler's target recommendation falls by the inverse of the same ratio at each step. Traffic growth has none of these: it follows demand, it has no preferred interval, and it raises requested CPU along with the replica count.

{{ layer(n=2, type="Fit", id="what-to-compare") }}The test, then, needs two series and one configuration. Plot the horizontal autoscaler's desired replicas and the vertical autoscaler's CPU target over two weeks. If the first rises in steps while the second falls in steps, the ratio of the steps matches {% katex() %}1/((1+m)u_h){% end %} and the interval matches {% katex() %}h \log_2(1/(1-p)){% end %}, the deployment is drifting. The drift will run until the replica ceiling or the recommender's minimum ends it. A daily cycle blurs the steps and shortens the interval, as the runs above show. On a service with strong diurnal traffic the interval is an upper bound rather than a match. The ratio and the flat requested CPU remain.

## The Project's Own Answer

{{ layer(n=1, type="Bound", id="aep-5342") }}The autoscaler project has described the problem in its own words. Its enhancement proposal AEP-5342, the Multi-dimensional Pod Autoscaler, starts from the pairing of a vertical autoscaler with a horizontal one on a performance metric: "their logic is entirely ignorant of each other. Due to the independence of these two controllers, they can lead to an awkward situation where VPA tries to squeeze the pods into smaller sizes based on their measured utilization. Still, HPA tries to scale out the applications to improve the customized performance metrics"{{ cite(ref="12", title="The Kubernetes Authors (2026) -- Autoscaler enhancement proposals AEP-9970 and AEP-5342") }}. That is the case of Proposition 7, a custom metric that inherits the CPU request, described by the people who maintain both controllers, under the configuration the limitations page recommends.

{{ layer(n=1, type="Bound", id="one-recommender") }}The proposal's remedy is structural. It "combines the actions of vertical and horizontal autoscaling in a single action", with one recommender computing both decisions and separate components carrying them out, and it states that "Each MPA object is supposed to use only one recommender". The proposal's own approval checklist is unchecked, so nothing here claims it is implemented or released.

{{ layer(n=2, type="Fit", id="one-owner-is-the-control-answer") }}In Bristol's terms the remedy is the standard one. A pairing whose relative gain is near one can be run as two loops, each designed alone. A pairing whose gain matrix is singular cannot be paired at all. The remedy in process control is a single multivariable controller that sees both outputs and moves both actuators knowing what each does to the other. One recommender owning the replica count and the pod size is that controller. What the relative gain adds is the test for when it is needed. A triangular matrix, as in the split pairing at {% katex() %}\beta\theta = 0{% end %} or a requests-per-second metric at {% katex() %}\gamma = 0{% end %}, does not need it. A matrix near singular does.

## A Supervisor That Closes the Loop

{{ layer(n=2, type="Fit", id="supervisor-idea") }}The frontier names the margin that rests the pair for any tail, and the vertical loop's own histogram measures the tail. That invites the answer the autonomic computing program proposed for systems too complex to tune by hand. Kephart and Chess described "computing systems that can manage themselves given high-level objectives from administrators"{{ cite(ref="15", title="Kephart, J.O. & Chess, D.M. (2003) -- The Vision of Autonomic Computing, IEEE Computer 36(1)") }}. Here the objective is a target, and the supervisor's job is to keep the margin where the target rests.

{{ layer(n=3, type="Estimate", id="supervisor-numbers") }}The model runs a supervisor that, every {% katex() %}T{% end %} hours, estimates {% katex() %}q{% end %} as the histogram's percentile over its mean and sets the margin to {% katex() %}\max(0, 1/(u_h q) - 1){% end %}. The request floor is again a millionth of a core, so the unsupervised counts below are the drift without that stop. Unsupervised, the pair with no tail grows from ten replicas to 6,680 in 30 days and 836,552 in 60. Supervised, it stops and stays there through day 60, at a plateau that grows with the supervisor's period:

| Usage tail | Every hour | Every day | Every four days |
| :--- | :--- | :--- | :--- |
| None | 19 | 41 | 117 |
| Shape 0.3 | 18 | 30 | 40 |
| Shape 2.4 | 49 | 83 | 210 |

{{ layer(n=2, type="Fit", id="supervisor-price") }}The supervisor halts the drift, and the plateau it halts at is the price of its period. Between two of its readings the staircase keeps climbing, and the histogram it reads still holds the higher levels the drift left behind, which inflates its estimate of {% katex() %}q{% end %}. A supervisor slower than the vertical loop's step interval pays for every step it misses. It is a seam of time scales, appearing inside the cure for a seam of signals. It also needs somewhere to act. The margin is a flag of the recommender, shared by every deployment one recommender serves, so a supervisor that tunes it per deployment needs a recommender of its own for each, which a vertical autoscaler object can name.

{{ layer(n=2, type="Fit", id="requisite-variety") }}The supervisor also has a limit no period removes. At a shape of 1.2 no margin of zero or more rests a 50% target. The margin that would put the vertical setpoint exactly at the target is minus 0.12 at the peak of {% katex() %}q{% end %}, and even the least negative margin that rests it is about minus 0.02, while a margin cannot go below zero. The supervisor's only actuator saturates, and in the model the pair keeps drifting down from ten replicas to between three and five, supervised or not. That is actuator saturation: a regulator whose one actuator is bounded at zero cannot answer a disturbance that needs the other sign. Ashby's law of requisite variety states the general form, that a regulator needs a response for every disturbance it must cancel: "only variety in R can force down the variety due to D; variety can destroy variety"{{ cite(ref="16", title="Ashby, W.R. (1956) -- An Introduction to Cybernetics, Chapman & Hall") }}.

{{ layer(n=2, type="Fit", id="supervisor-is-a-mechanism") }}A supervisor is therefore a mechanism too, with the five components of Definition 0. It reads a signal the pair shapes, the histogram, which is the seam of this post again. It acts on a time scale that has to be slower than the vertical loop and fast enough to catch it. And its actuator has a range the disturbance can exceed. Kephart and Chess saw the problem in general: "Understanding the mapping from local behavior to global behavior is a necessary but insufficient condition for controlling and designing autonomic systems"{{ cite(ref="15", title="Kephart, J.O. & Chess, D.M. (2003) -- The Vision of Autonomic Computing, IEEE Computer 36(1)") }}. The supervisor of this section needs a second actuator for the region where the margin saturates. That actuator is the horizontal tolerance, whose scale-down side, like its scale-up side, Kubernetes 1.37 made a field of each autoscaler. With two actuators it becomes a two-by-two problem. Its own gain matrix has to be triangular, the condition of Proposition 6, so that its relative gain stays at one, or the supervisor will have a shared signal of its own.

## A Worked Audit

The propositions turn the documented warning into a check that can be run on any pair of loops before they share a deployment. Three configurations the documentation permits, each read through one proposition, show how the check reads.

| Configuration | Gain matrix | Relative gain | Verdict |
|---|---|---|---|
| Horizontal on requests per second per pod, vertical on CPU | triangular, {% katex() %}\gamma = 0{% end %} | 1 | Safe: the loops can be designed one at a time |
| Horizontal on in-flight requests per pod, vertical on CPU, limit equal to request | {% katex() %}\gamma{% end %} near 1 for a CPU-bound service | 10 at {% katex() %}\gamma = 0.9{% end %}, singular at 1 | The shared-signal case in disguise; check the band of Proposition 3 |
| Horizontal on CPU, vertical on memory, heap sized from the limit | {% katex() %}\beta{% end %} up to about 0.9 near the knee in 2005 benchmarks, 1.28 for one current collector | 2.78 for that collector with a live set that ignores load and half the memory in the heap, singular only below a heap of 21.9%; {% katex() %}1 + \beta\theta{% end %} when the live set follows load; negative only where memory outside the heap follows load faster than the live set, -15.0 for the Parallel collector with half the memory in a heap whose fill elasticity is 0.8 | Close to singular, or past it, when the heap sits near its working set and the memory the vertical loop observes is not the live set |

*Three configurations the documentation permits, read through Propositions 6 and 7. The numbers come from the closed forms; the values of the coupling terms are illustrations, and each deployment has to measure its own.*

{{ layer(n=2, type="Fit", id="what-the-audit-asks-for") }}The audit asks for two kinds of fact a team rarely writes down. The first is which quantity each loop's output depends on, beyond the one its documentation names. A latency metric depends on the CPU limit, and a heap on the memory limit. The second is how close the deployment runs to the place where that dependence is strong: a pod at its CPU limit, a heap at its working set. Neither fact is in either controller's configuration, and neither is in the documented warning. Both decide whether the warning's recommendation holds.

{{ layer(n=2, type="Fit", id="what-a-fix-costs") }}Each row has a fix, and each fix has a price. Moving the horizontal loop to requests per second per pod makes the pairing triangular, at the price of a metric that does not see a pod slowing down. Raising the limit above the request lowers {% katex() %}\gamma{% end %}, at the price of pods that can burst past what the scheduler reserved for them. Sizing a heap independently of the limit removes {% katex() %}\beta{% end %}, at the price of a vertical autoscaler that no longer controls the memory the runtime uses. None of these is wrong. Each moves a coupling term toward zero at a price, trading one loop's freedom for the other's independence.

## Where This Sits Among Known Results

{{ layer(n=1, type="Bound", id="interacting-loops-are-known") }}That two control loops can interfere is not news. Process control has paired actuators with sensors by the relative gain array since Bristol's paper. Self-adaptive systems research names the problem for software directly. Vromant and three coauthors studied interacting control loops in self-adaptive systems in 2011{{ cite(ref="17", title="Vromant, P., Weyns, D., Malek, S. & Andersson, J. (2011) -- On interacting control loops in self-adaptive systems, SEAMS 2011") }}. They start from the observation that simple loops are not always sufficient once adaptations become more complex, and propose coordination between the loops' computations. Control theory has since reached the horizontal autoscaler itself. Serracanta and four coauthors modeled it as a feedback loop in 2025, analyzed its stability and extended the model across a graph of services{{ cite(ref="18", title="Serracanta, B. and four coauthors (2025) -- On the Stability of the Kubernetes Horizontal Autoscaler Control Loop, IEEE Access 13") }}. Their loops are all horizontal, and this post pairs one with a vertical loop on the same workload. Google has run the two directions together longest. Autopilot, the system the vertical autoscaler's recommender descends from, scales jobs both vertically and horizontally from histograms of their usage, and Google's Kubernetes service ships the recommended split as one object: "horizontal scaling based on CPU and vertical scaling based on memory at the same time"{{ cite(ref="19", title="Rzadca, K. and ten coauthors (2020) -- Autopilot: Workload Autoscaling at Google, EuroSys 2020; and Google Kubernetes Engine documentation, multidimensional Pod autoscaling") }}. Neither states the condition under which the split stops being independent, which is Proposition 6's question.

{{ layer(n=2, type="Fit", id="what-is-added-here") }}What this post adds is the reading of one documented warning, and one documented recommendation, as two cases of a single computable condition. The warning is Proposition 2's singular matrix. The recommendation is Proposition 6's triangular one. The band of Proposition 3 and the bracket of Proposition 4 put numbers on what the warning leaves implicit. Three terms, {% katex() %}\beta\theta{% end %}, {% katex() %}\theta_L{% end %} and {% katex() %}\xi{% end %}, say where the recommendation's own guarantee ends. Nothing here was found stated this way in the documentation, proposals and papers read, and nothing here is claimed as first.

{{ layer(n=2, type="Fit", id="new-and-borrowed") }}Sorted by origin, the propositions fall into two groups. Propositions 1 and 2 restate known facts in this setting: each loop settles against a frozen partner, and two integrating loops on one output have a singular gain matrix, which Bristol's array already excludes{{ cite(ref="8", title="Bristol, E.H. (1966) -- On a new measure of interaction for multivariable process control, IEEE Transactions on Automatic Control 11(1)") }}. Propositions 3 to 7 are new as far as the search went. They give the rest band built from the two documented tolerances, and the staircase and its bracket from the recommender's decaying histogram. They also give the drift that returns as the usage tail grows, and the relative gains of the split pairing and of a custom metric. Their mathematics is elementary. The mechanisms they read had not been read this way.

## The Same Seam in Another Domain

{{ layer(n=1, type="Bound", id="the-downward-spiral") }}The seam does not depend on Kubernetes. Huang and four coauthors measured three commercial video streaming services in 2012 and found two correct mechanisms reading one signal{{ cite(ref="20", title="Huang, T.-Y., Handigol, N., Heller, B., McKeown, N. & Johari, R. (2012) -- Confused, Timid, and Unstable: Picking a Video Streaming Rate is Hard, IMC 2012") }}. A video client picks its bitrate from the throughput it measures, which is correct. TCP resets its congestion window after a connection has been idle, which is also correct. Together, the paper found, "rate selection based on inaccurate estimates can trigger a feedback loop, leading to undesirably variable and low-quality video. We call this phenomenon the downward spiral effect". With its buffer full the client pauses between downloads, the pause lets TCP reset its window, and the next chunk downloads before the window climbs back. The client measures less than the path offers, picks a lower rate, downloads smaller chunks and measures less again. "In the worst case, the feedback loop creates a "death spiral" and brings the playback rate all the way down to its lowest value."

{{ layer(n=2, type="Fit", id="the-same-structure") }}In the terms of this post the client's metric, measured throughput, depends on how the other mechanism behaves between the client's own requests. A latency metric depends on the throttled CPU limit in Proposition 7 the same way. Neither mechanism has a defect, and neither documentation could have warned about the other. The fix the authors validate is on the client's side of the seam, in how it estimates throughput. It is the same move as a horizontal loop scaling on requests per second instead of a metric the other loop shapes: choosing a signal the other mechanism does not write.

## The Binding Constraint, in Sequence

[The Constraint Sequence Framework](@/blog/2025-12-27/index.md) orders constraints by which one binds first, so that work goes first to the constraint that limits the system now. A shared signal needs no disturbance at all to bind. The drift of Proposition 4 runs on perfectly steady demand. Only a shared order, which binds at every admission, needs as little; the other three seams wait for something to happen: a surge, an overload, a restart. A pairing that fails here has failed before any of those arrive, so it is among the first seams to check and the cheapest: one line of algebra per pair of loops that read related numbers.

## Falsification Criteria

Each criterion names an observation on a real cluster that would refute this post, with the prediction the model makes for it.

**F1 (no rest on a shared metric).**
- *Condition:* a horizontal autoscaler on CPU at a 50% target and a vertical autoscaler on the same deployment's CPU, documented defaults, steady load.
- *Prediction:* the replica count steps up about every 79.7 hours, each step by a factor near 1.7. The long-run doubling time is between 99.9 and 109.5 hours on steady demand and shorter under a daily cycle, until the vertical minimum or the replica ceiling binds. Total requested CPU stays within the 10% tolerance throughout.
- *Refuted if:* the two settle to a fixed replica count and request with the target outside the band of Proposition 3.

**F2 (the band).**
- *Condition:* the same pairing at targets of 0.8 and 0.9 with a steady load.
- *Prediction:* both rest; at 0.7 and below the drift of F1 appears, whatever the vertical update threshold, because at a steady load the widest band starts at 0.711.
- *Refuted if:* under steady load a target from 0.791 to 0.920 drifts, or one below the widened band's 0.711 rests. The steady-load band runs to 0.966, but the histogram reports a bucket's upper edge, which can raise the request by up to the bucket ratio of 1.05 and lowers the top of the band to 0.920, so only the part every bucket position keeps is tested.

**F3 (requested capacity held).**
- *Condition:* the drift of F1.
- *Prediction:* total requested CPU stays within the 10% tolerance of demand over target throughout.
- *Refuted if:* requested CPU moves by more than the tolerance while the drift runs.

**F4 (coupling in the split pairing).**
- *Condition:* the recommended pairing, a workload whose runtime sizes its heap from the memory limit, run with the memory request near its working set.
- *Prediction:* CPU use rises as the vertical autoscaler lowers the memory request, and the horizontal autoscaler adds pods in response; the effect vanishes with a heap sized independently of the limit.
- *Refuted if:* no change in CPU use or replica count follows a lowered memory request near the working set.

**F5 (a custom metric that depends on CPU).**
- *Condition:* a horizontal autoscaler on in-flight requests per pod and a vertical autoscaler on CPU, limit equal to request, a CPU-bound service.
- *Prediction:* when the vertical autoscaler lowers the CPU request, per-pod throughput falls, in-flight requests per pod rise and the horizontal autoscaler adds pods; with the limit at twice the request the effect is much weaker.
- *Refuted if:* in-flight requests per pod do not change when the request falls for pods running at their CPU limit.

**F6 (the staircase signature).**
- *Condition:* the pairing of F1 on steady demand, observed for two weeks.
- *Prediction:* desired replicas rise in steps about 79.7 hours apart, each by a factor near 1.7. The vertical recommendation falls in steps at the same moments, and total requested CPU stays flat.
- *Refuted if:* the replica count rises smoothly, or in steps whose interval or ratio does not follow {% katex() %}h \log_2(1/(1-p)){% end %} and {% katex() %}1/((1+m)u_h){% end %} for the configured half-life, percentile, margin and target.

**F7 (the tail reverses the drift).**
- *Condition:* the paired loops at a 50% target on a service whose mean load is steady, with enough pods for a steady average, a few hundred at the heavier tail. One run has per-pod usage of a light tail, the other a tail heavy enough that the vertical recommendation's percentile sits more than twice the mean.
- *Prediction:* with the light tail the replica count climbs the staircase; with the heavier tail it does not climb, and falls instead while the percentile-to-mean ratio stays above about 1.93. The return to rest past a shape of 1.85 is outside the criterion, since it needs spikes no node clips.
- *Refuted if:* the direction of the drift does not change with the ratio of the vertical recommender's percentile to the mean usage, at an unchanged mean load.

**F8 (a supervisor that saturates).**
- *Condition:* a controller that sets the vertical autoscaler's margin from its own histogram every hour. It runs on a drifting pair, and on a pair whose ratio of percentile to mean is too large for any margin of zero or more to rest it, above {% katex() %}1/(u_h(1-\text{tol})){% end %}, 2.22 at a 50% target and the default tolerance.
- *Prediction:* the first pair stops within two steps of the staircase; the second keeps drifting down, with the margin held at zero.
- *Refuted if:* the supervised drifting pair keeps climbing, or the second pair stops drifting with the margin at zero.

**F9 (memory the state does not show).**
- *Condition:* two test deployments of the paired loops at a 50% target, brought to the same replica count, requests and demand. One gets there after a week of steady load, the other after a day with a burst at twice that load.
- *Prediction:* the two follow different replica counts from then on, the one that remembers the burst staying lower for weeks. Its next scale-up comes {% katex() %}h \log_2(1 + \ln 2\,(A_0/(1-p) - H_0)/(r_s h)){% end %} hours after the counts were equal, with the weights read from its histogram.
- *Refuted if:* the two follow the same replica counts once their visible state is equal.

**F10 (where measured workloads sit).**
- *Condition:* the per-minute CPU usage of the deployments of a production fleet, each deployment's 90th percentile over its mean, read against the band of Proposition 3 at the documented margin and tolerance.
- *Prediction:* a 50% target rests for a small minority of deployments and sits below the band for most. On Azure's 2019 machines, from five-minute averages, 6.1% rest and 87.5% sit below; read from the 95th percentile, 20.4% rest.
- *Refuted if:* most deployments of a fleet, measured per minute, have a ratio between 1.58 and 1.93, where a 50% target rests.

## The Ledger of What Correct Parts Share

This series keeps one ledger across its six parts. Each part adds a row naming the seam, the belief that hides it, the condition, the fewest mechanisms the failure needs, the gap it opens past the formal side, the intervention, and the bill.

**A shared signal**

*Seam:* one utilization, which the horizontal loop holds at its target and the vertical loop at {% katex() %}1/((1+m)q){% end %}; the deployment can satisfy both only inside the band.

*Belief:* each autoscaler is tuned and tested, so two on one deployment are safe.

*Mechanism:* both loops hold one utilization, each at its own setpoint; the documented warning covers this case and no other pairing of autoscalers.

*Size:* two. Either autoscaler alone settles at its setpoint, and the two together have no pairing; a check of the pair finds it, and the documented warning is that check.

*Law:* Proposition 2: a singular gain matrix and no pairing. Proposition 3: rest only within a band set by both loops' tolerances, 0.791 to 0.966 at a steady load and at most 0.711 to 1.063, which a strictly steady load widens only below, to 0.711. Proposition 4: a staircase below the band, one step every 79.7 hours at the defaults, with requested CPU held. Proposition 6: the split pairing's relative gain {% katex() %}(1+\beta\theta_L)(1-\xi)/((1+\beta\theta_L)(1-\xi)-\beta\theta){% end %}, singular only where observed memory follows load or the limit more than the live set does. Proposition 7: {% katex() %}1/(1-\gamma){% end %} for a metric of load over service rate. Each is tagged L1 · Bound.

*Gap:* Proposition 1: each loop settles against a frozen partner. In the closed form the drift rate jumps at the band's edge, from a doubling every 579.7 hours to zero; the simulated edge lies between targets of 75% and 78%. Proposition 5: the tail of per-pod usage carries a target out of the band and back twice, with q peaking at 2.27. The resting frontier, from the band of Proposition 3 at zero margin, falls to 0.489 at that peak. Definition 5, hidden memory: the recommender's histogram makes the pair non-Markovian in replicas and utilization, and three runs from one dashboard state reach 6,680, 4,306 and 1,099 replicas. The remembered weight sets when the next step comes, 18.9 hours by the closed form and in the simulation, and inside the band it selects where the pair rests.

*Intervention:* typed claims and ten falsification criteria; the resting frontier, sequenced as the tail grows; a supervisor that halts the drift at a plateau set by its period and saturates where the margin it needs is negative.

*Bill:* at a 50% target, a replica count stepping up by about 70% every 79.7 hours and doubling every 99.9 to 109.5, with nothing on the CPU dashboards moving. Near a collector's knee, in the configuration the documentation recommends, a relative gain of 2.78 with half the memory in the heap, and, for the Parallel collector alone, a reversed pairing, -15.0, once a heap holding half the memory fills toward its limit while the memory outside it follows load; G1, Shenandoah and ZGC never reverse.

## What This Post Did Not Claim

**Reversal condition.** The advice of this post is to read any two loops on related numbers as a gain matrix before running them together. It reverses for loops whose outputs share nothing, where the matrix is diagonal and the reading adds nothing.

### What Is Not Claimed

The drift trace, its 800-fold growth and its course of about 32 days come from a model of one specimen and illustrate the propositions in one concrete case. The singular matrix, the band and the bracket do not depend on those numbers; the trace does.

It is not claimed that either autoscaler is badly designed. Each does what its documentation says, and the vertical autoscaler's documentation names the failing pairing. Nor is it claimed that the recommended split pairing is unsafe. It is safe while memory and CPU stay apart, and the post states the term that measures how far apart they are.

Four open questions are named on purpose. The relative gain is a steady-state measure, and how two loops this far apart in time interact in a transient is not derived here. The size of {% katex() %}\beta{% end %} for any real service is not measured here; the post shows only why the vertical loop's own rule moves it in the wrong direction. The staircase law is derived for steady demand, and the faster drift under a daily cycle is shown in simulation only: no closed form for it is offered. And near the edges of the band, existence and reach come apart: a resting point can exist that a running pair, started from its horizontal steady state, never finds. Where the boundary between the two lies, beyond the cases run here, is not derived.

### Where Each Claim Holds

The claims of this post leave their conditions in four recurring ways, and each is listed in full in the drawer below with its assumption and failure mode.

**Moving demand and few replicas.** A daily cycle shortens the plateaus and speeds the drift, so the staircase bracket is a steady-demand result. Usage that moves while the history decays changes the weight that times the next step. With only a few replicas, one replica's rounding can exceed the tolerance, and the horizontal loop stops at a count outside its band: the ratio rule asks for the count it already has.

**Clipped samples.** The return of the drift past a shape of 1.2 needs samples that nothing clips. A CPU limit equal to the request bounds {% katex() %}q{% end %}, a node's cores cut the spikes that carry 0.42 of the mean at a shape of 1.85, and tens of pods read a noisy average.

**Memory and CPU that do not stay apart.** Memory outside the heap that grows faster than load, such as buffers for requests queued near saturation, lets {% katex() %}\theta{% end %} pass {% katex() %}1 - s_H{% end %}. The slope {% katex() %}\beta{% end %} depends on where the heap sits and on the collector, and {% katex() %}\gamma{% end %} moves as the vertical loop brings pods toward their CPU limit.

**Where a pair starts, and what a supervisor holds.** Requests set by hand near the vertical target can start a pair inside the widened band, where it stays. The histogram's 5% buckets move the band's edge a little, so a 78% target already stops in simulation. A supervisor given a second actuator, the scale-down tolerance, can reach the downward regime.

<details>
<summary>Every claim, with its assumption and failure mode, in the order the post derives them</summary>

**Claim.** Each autoscaler satisfies its liveness property against a frozen partner.
- *Assumption:* a steady demand, a stationary usage distribution, and demand of at least {% katex() %}(1-\text{tol})/\text{tol}{% end %} replicas' worth at the target, so that rounding leaves the horizontal loop inside its band.
- *Failure mode:* with only a few replicas' worth of demand the horizontal loop stops at a count whose utilization lies below its band, and stays there; it does not oscillate.

**Claim.** Two loops on one metric have no pairing and rest only within the band.
- *Assumption:* the documented rules, with the vertical percentile written as {% katex() %}q{% end %} times mean usage.
- *Failure mode:* none for the singular matrix, which follows from the outputs being equal. The band moves with {% katex() %}q{% end %} and widens with {% katex() %}\delta_v{% end %}, which the vertical autoscaler's percentile bounds set and a changing load moves while the loops run.

**Claim.** On measured machine usage, a 50% target rests for few workloads and sits below the band for most.
- *Assumption:* a machine's five-minute CPU averages stand in for a deployment's per-pod samples, read against the steady-load band at the documented margin and tolerance.
- *Failure mode:* per-minute samples raise each ratio and move machines toward the 50% band, 20.4% resting when the 95th percentile stands in; a machine that runs several services mixes their loads.

**Claim.** Below the band, requested CPU is held and replicas climb a staircase with steps every {% katex() %}h \log_2(1/(1-p)){% end %} hours.
- *Assumption:* steady demand, and a recommender that sizes from a percentile of an equally weighted, decaying history, as the documented flags and the current recommender describe.
- *Failure mode:* a daily cycle shortens the plateaus and speeds the drift, so the bracket is a steady-demand result; the documented update rule changes nothing, because each step exceeds its threshold.

**Claim.** The remembered weight sets when the next step of the staircase comes, and inside the band it selects where the pair rests.
- *Assumption:* samples arrive at a steady rate at the current usage, and the remembered weight lies above it.
- *Failure mode:* a usage that moves while the history decays changes the weight the formula needs; the resting point inside the band depends on the whole history, not on one number.

**Claim.** The drift rate jumps to zero at the band's edge.
- *Assumption:* the closed form of Proposition 4 without histogram rounding.
- *Failure mode:* the histogram's buckets move the edge a little, so in simulation a 78% target already stops; the jump remains, at a slightly different target.

**Claim.** A scale-up tolerance of at least the step factor minus one stops the staircase, and moves the horizontal loop's first scale-up to the vertical loop's resting utilization.
- *Assumption:* a steady load, the documented margin, and the per-direction tolerance generally available since Kubernetes 1.37.
- *Failure mode:* the histogram's buckets lower the width needed by up to 5% of the step, so the simulated thresholds match the closed form to the grid's 0.01 at targets of 0.5 and 0.6 and sit below it at 0.7; under a daily cycle the needed width is not derived here.

**Claim.** A fix applied mid-drift stops the staircase where it stands and does not undo it.
- *Assumption:* the specimen's steady demand, the fix applied in one step, the vertical loop's minimum recommendation of 25 millicores.
- *Failure mode:* demand that moves after the fix, or a scale-down policy slower than the model's, changes the path; the frozen count is the model's, and how a cluster returns from it is not simulated.

**Claim.** As the tail of per-pod usage grows, the pair's regime returns to rest twice.
- *Assumption:* per-pod samples are the mean times an independent lognormal factor. The horizontal loop holds the mean across enough pods for a steady reading, about {% katex() %}(e^{\sigma^2} - 1)/0.01{% end %} of them. Neither a CPU limit nor the node's cores clip the samples.
- *Failure mode:* a limit equal to the request clips the tail the vertical loop sees and bounds q. A node's cores clip the spikes the upper branches need, which carry 0.42 of the mean at a shape of 1.85. A deployment of tens of pods reads a noisy average at shapes above about 1.2. Correlated fluctuations across pods reach the horizontal loop's average as well. Real tails are neither lognormal nor Pareto, so the boundaries are examples of a shape, not constants.

**Claim.** The split pairing's relative gain is {% katex() %}(1+\beta\theta_L)(1-\xi)/((1+\beta\theta_L)(1-\xi)-\beta\theta){% end %}.
- *Assumption:* a linear, steady-state reading of the coupling; collection CPU a function of the heap over its live set, the heap sized from the limit; heap memory locally homogeneous of degree one in its live set and its limit, which fixed metadata and minimum generation sizes break near small heaps; {% katex() %}\theta_L{% end %} and {% katex() %}\xi{% end %} are properties of the runtime that the benchmarks do not report, so the numbers are given for the cases they bound; with a live set that does not follow load, {% katex() %}\theta{% end %} is bounded by the share of memory outside the heap, which the benchmarks do not report either.
- *Failure mode:* memory outside the heap that grows faster than load, such as buffers for requests queued near saturation, makes the observed elasticity exceed the share, and {% katex() %}\theta{% end %} can pass {% katex() %}1 - s_H{% end %}. Garbage-collection cost is strongly nonlinear in heap size, so {% katex() %}\beta{% end %} depends on where the heap sits and on the collector, and the 2005 and 2022 benchmarks only show its order of magnitude; ZGC's generational mode has not been measured this way.

**Claim.** A custom metric's relative gain is {% katex() %}1/(1-\gamma){% end %}.
- *Assumption:* the metric is a function of load per pod over service rate per pod, and {% katex() %}\gamma{% end %} is the local elasticity of service rate with respect to the CPU request.
- *Failure mode:* {% katex() %}\gamma{% end %} changes with how close pods run to their limit, so it moves as the vertical loop moves the request; a service bound by something other than CPU has {% katex() %}\gamma{% end %} near zero whatever its limit.

**Claim.** The widened band of Proposition 3 holds resting points a running pair does not reach.
- *Assumption:* the pair starts from the horizontal loop's own steady state, and each vertical move exceeds the update threshold, which holds for targets below 0.783 at the defaults.
- *Failure mode:* a pair started elsewhere, for example with requests set by hand near the vertical target, can begin inside the widened band and stay there; the band then describes it correctly.

**Claim.** A supervisor that sets the margin from the histogram halts an upward drift and saturates in the downward regime.
- *Assumption:* the supervisor reads the vertical loop's histogram percentile and mean and acts every T hours; the margin is bounded below by zero.
- *Failure mode:* a supervisor with a second actuator, the scale-down tolerance, can reach the downward regime; and one acting faster than the histogram forgets can chase its own transient.

</details>

### What Is Left Open

The two loops in this post read the same number. Another seam is subtler: two loops that read different numbers, where one acts through the other. A pod autoscaler's new pods need room on nodes, and room on nodes comes from a node autoscaler with a delay of its own. Simon's license for treating a fast loop as settled before a slow one acts has a precise form in control theory, and that form has a condition. Whether a pod autoscaler nested in a node autoscaler meets it is a question about time, not about signals, and this post does not answer it.

{% cognitive_map(root="Two Setpoints for One Number") %}
{
  "intro": "Two autoscalers can each meet their target on the same metric while the deployment under them grows without end. This post writes their documented rules as two loops on one number, finds the narrow band of targets where they can rest, and shows that the pairing the documentation recommends instead is safe only while memory stays out of CPU.",
  "groups": [
  {"theme": "The Belief and the Five Seams", "c": "mint", "points": [
    [1, "The Warning Covers One Pairing", "The vertical autoscaler's documentation warns against pairing it with the horizontal autoscaler on the same resource metric, recommends memory-only vertical scaling with CPU-based horizontal scaling, and once covered both resources."],
    [2, "A Mechanism Is Its Contract", "Definition 0 defines a mechanism by five interface components: signals, timing, state footprint, contract and position. Two mechanisms share a seam when one component overlaps."],
    [3, "Five Seams Are a Model, Not a Result", "The five seams are a classification the series adopts, not a theorem: Definition 0 names five interface components, and a seam is an overlap of one of them. An interaction no contract records, such as a shared physical resource nobody wrote down as state, lies outside the model until someone writes it down."],
    [4, "Each Rule as a Property", "Each loop's contract is the liveness property eventually-always at rest, and each holds against a frozen partner; the composite holds only where the two rest sets meet, which a check against a frozen partner never tests."]
  ]},
  {"theme": "One Number, Two Setpoints", "c": "sky", "points": [
    [5, "No Pairing on a Shared Metric", "Both loops hold log u = log D - log N - log r, so the gain matrix has equal rows, is singular, and Bristol's relative gain array is undefined. Two integrating loops on one output rest only where their setpoints agree."],
    [6, "A Band Set by Both Tolerances", "The vertical loop holds utilization at 1/((1+m)q), 0.870 at the defaults and steady load. Both rest only if the horizontal target lies in a band set by the horizontal tolerance and the vertical update threshold: 0.791 to 0.966 at q = 1, at most 0.711 to 1.063. A strictly steady load widens it only below. At a steady load every target of 70% or less drifts."],
    [7, "The Drift Every Dashboard Approves", "Below the band, replicas climb a staircase while total requested CPU stays within the tolerance of demand over target. The vertical loop's percentile lets go of the old level once every h log2(1/(1-p)) hours, 79.7 at the defaults, and each move multiplies replicas by 1/((1+m)u_h). The replicas double every 99.9 to 109.5 hours at a 50% target, faster under a daily cycle."],
    [8, "Memory the State Does Not Show", "The recommender's histogram is memory the replica count and utilization omit, so the pair is non-Markovian in them. From the same replicas, requests and demand, three runs reach 6,680, 4,306 and 1,099 replicas after 30 days, depending only on what the histogram remembers. The remembered weight sets when the next step comes, and inside the band it selects where the pair rests: 10, 7 or 5 replicas from one start. The specification TLC checked has no such memory."],
    [9, "A Jump at the Band's Edge", "The drift rate falls only to ln(1 + tol) over the step interval, a doubling every 579.7 hours just below the band, and then jumps to zero, a jump made by the horizontal tolerance's dead zone."],
    [10, "The Recommender Sets the Clock", "The step interval h log2(1/(1-p)) belongs to the vertical recommender's half-life and percentile, the step factor 1/((1+m)u_h) to its margin and the horizontal target. A longer half-life, a higher percentile or a larger margin slows the drift. A margin that matches the target, the band's margin condition, stops it. So does a scale-up tolerance of at least the step factor minus one, 0.739 at a 50% target. With it the horizontal loop first scales up at 0.870, the vertical loop's own setpoint."],
    [11, "A Fix Applied Mid-Drift", "Applied partway up the staircase, either fix stops it where it stands and neither undoes it. At hour 400 the count stays at 488 or 781, from ten, at about 40% less requested CPU."]
  ]},
  {"theme": "When the Load Has a Tail", "c": "peach", "points": [
    [12, "When the Load Has a Tail", "The horizontal loop averages per-pod fluctuations away and the vertical loop sizes from their percentile, so q follows a single pod's tail. With lognormal fluctuations a 50% target drifts up, rests, drifts down, rests and drifts up again at shapes 0.43, 0.71, 1.85 and 2.13. The branches past 1.2 hold only for many pods whose spikes nothing clips."],
    [13, "A Frontier That Moves With the Tail", "The highest target that can rest at any margin of at least zero is 1/(q(1 - tol)), 0.663 at shape 0.5 and 0.489 at the peak of q. The shared signal binds first for light tails, the margin's floor for moderate ones."]
  ]},
  {"theme": "The Documented Alternatives", "c": "rose", "points": [
    [14, "Triangular Without Coupling", "With the horizontal loop on CPU and the vertical loop on memory, the gain matrix is triangular and the relative gain is one: the documented recommendation, stated as a condition."],
    [15, "Coupling Through the Heap", "If a smaller memory request shrinks a heap and raises garbage-collection CPU with elasticity beta, the relative gain depends on where the memory lives. With a live set that ignores load it is 1/(1 - beta theta), where theta is at most the share of memory outside the heap while that memory grows no faster than load; with a live set that follows load it is 1 + beta theta and safe; a heap that fills its limit turns it singular only where memory outside the heap follows load faster than the live set, past a fill of 0.72 for the Parallel collector and never for G1, Shenandoah or ZGC."],
    [16, "The Margin Pushes Toward the Knee", "Benchmarks from 2005 put beta near 0.92 close to the minimum heap; current collectors put it between 0.55 and 1.28 at their steepest, and concurrent ones keep it near 0.3 even at six times the minimum heap. The vertical loop's own rule moves the heap toward the region where beta is largest."],
    [17, "A Custom Metric Is Separate Only If It Ignores CPU", "A metric that rises with load per pod over service rate per pod gives the horizontal loop a relative gain of 1/(1 - gamma), gamma being how a pod's service rate follows its CPU request through the throttled limit. Requests per second per pod is safe; latency or in-flight requests on a CPU-bound service at its limit is the shared-signal case again."]
  ]},
  {"theme": "Closing the Loop", "c": "mint", "points": [
    [18, "A Supervisor That Closes the Loop", "A supervisor that sets the margin from the vertical loop's own histogram halts the drift at a plateau set by its period. The plateau is 19 to 117 replicas, against 836,552 with the request floor removed. Where the needed margin is negative, its one actuator saturates, and it needs a second actuator, such as the scale-down tolerance, paired so that its relative gain stays at one."]
  ]}
]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**The Belief and the Five Seams**

1. The vertical autoscaler's documentation warns against pairing it with the horizontal autoscaler on the same resource metric, recommends memory-only vertical scaling with CPU-based horizontal scaling, and once covered both resources.
2. Definition 0 defines a mechanism by five interface components: signals, timing, state footprint, contract and position. Two mechanisms share a seam when one component overlaps.
3. The five seams are a classification the series adopts, not a theorem: Definition 0 names five interface components, and a seam is an overlap of one of them. An interaction no contract records, such as a shared physical resource nobody wrote down as state, lies outside the model until someone writes it down.
4. Each loop's contract is the liveness property eventually-always at rest, and each holds against a frozen partner; the composite holds only where the two rest sets meet, which a check against a frozen partner never tests.

**One Number, Two Setpoints**

5. Both loops hold {% katex() %}\log u = \log D - \log N - \log r{% end %}, so the gain matrix has equal rows, is singular, and Bristol's relative gain array is undefined. Two integrating loops on one output rest only where their setpoints agree.
6. The vertical loop holds utilization at {% katex() %}1/((1+m)q){% end %}, 0.870 at the defaults and steady load. Both rest only if the horizontal target lies in a band set by the horizontal tolerance and the vertical update threshold: 0.791 to 0.966 at {% katex() %}q = 1{% end %}, at most 0.711 to 1.063. A strictly steady load widens it only below. At a steady load every target of 70% or less drifts.
7. Below the band, replicas climb a staircase while total requested CPU stays within the tolerance of demand over target. The vertical loop's percentile lets go of the old level once every {% katex() %}h \log_2(1/(1-p)){% end %} hours, 79.7 at the defaults, and each move multiplies replicas by {% katex() %}1/((1+m)u_h){% end %}. The replicas double every 99.9 to 109.5 hours at a 50% target, faster under a daily cycle.
8. The recommender's histogram is memory the replica count and utilization omit, so the pair is non-Markovian in them. From the same replicas, requests and demand, three runs reach 6,680, 4,306 and 1,099 replicas after 30 days, depending only on what the histogram remembers. The remembered weight sets when the next step comes, and inside the band it selects where the pair rests: 10, 7 or 5 replicas from one start. The specification TLC checked has no such memory.
9. The drift rate falls only to {% katex() %}\ln(1+\text{tol})/s^\ast{% end %}, a doubling every 579.7 hours just below the band, and then jumps to zero, a jump made by the horizontal tolerance's dead zone.
10. The step interval {% katex() %}h \log_2(1/(1-p)){% end %} belongs to the vertical recommender's half-life and percentile, the step factor {% katex() %}1/((1+m)u_h){% end %} to its margin and the horizontal target. A longer half-life, a higher percentile or a larger margin slows the drift. A margin that matches the target, the band's margin condition, stops it. So does a scale-up tolerance of at least the step factor minus one, 0.739 at a 50% target. With it the horizontal loop first scales up at 0.870, the vertical loop's own setpoint.
11. Applied partway up the staircase, either fix stops it where it stands and neither undoes it. At hour 400 the count stays at 488 or 781, from ten, at about 40% less requested CPU.

**When the Load Has a Tail**

12. The horizontal loop averages per-pod fluctuations away and the vertical loop sizes from their percentile, so {% katex() %}q{% end %} follows a single pod's tail. With lognormal fluctuations a 50% target drifts up, rests, drifts down, rests and drifts up again at shapes 0.43, 0.71, 1.85 and 2.13. The branches past 1.2 hold only for many pods whose spikes nothing clips.
13. The highest target that can rest at any margin of at least zero is {% katex() %}1/(q(1-\text{tol})){% end %}, 0.663 at shape 0.5 and 0.489 at the peak of {% katex() %}q{% end %}. The shared signal binds first for light tails, the margin's floor for moderate ones.

**The Documented Alternatives**

14. With the horizontal loop on CPU and the vertical loop on memory, the gain matrix is triangular and the relative gain is one: the documented recommendation, stated as a condition.
15. If a smaller memory request shrinks a heap and raises garbage-collection CPU with elasticity {% katex() %}\beta{% end %}, the relative gain depends on where the memory lives. With a live set that ignores load it is {% katex() %}1/(1 - \beta\theta){% end %}, where {% katex() %}\theta{% end %} is at most the share of memory outside the heap while that memory grows no faster than load; with a live set that follows load it is {% katex() %}1 + \beta\theta{% end %} and safe; a heap that fills its limit turns it singular only where memory outside the heap follows load faster than the live set, past a fill of 0.72 for the Parallel collector and never for G1, Shenandoah or ZGC.
16. Benchmarks from 2005 put {% katex() %}\beta{% end %} near 0.92 close to the minimum heap; current collectors put it between 0.55 and 1.28 at their steepest, and concurrent ones keep it near 0.3 even at six times the minimum heap. The vertical loop's own rule moves the heap toward the region where {% katex() %}\beta{% end %} is largest.
17. A metric that rises with load per pod over service rate per pod gives the horizontal loop a relative gain of {% katex() %}1/(1 - \gamma){% end %}, {% katex() %}\gamma{% end %} being how a pod's service rate follows its CPU request through the throttled limit. Requests per second per pod is safe; latency or in-flight requests on a CPU-bound service at its limit is the shared-signal case again.

**Closing the Loop**

18. A supervisor that sets the margin from the vertical loop's own histogram halts the drift at a plateau set by its period. The plateau is 19 to 117 replicas, against 836,552 with the request floor removed. Where the needed margin is negative, its one actuator saturates, and it needs a second actuator, such as the scale-down tolerance, paired so that its relative gain stays at one.

</details>

**Compute it.** For every pair of loops that touch one deployment, write each loop's output in logarithms of the quantities the other loop moves. Then read off the two-by-two gain matrix. If two rows are equal, the pair has no pairing, and the only question is whether their setpoints fall within both loops' tolerances of each other. If the matrix is triangular, find the term that would make it not triangular, and ask what moves it. If a horizontal and a vertical loop already share a metric, compute {% katex() %}h \log_2(1/(1-p)){% end %} and {% katex() %}1/((1+m)u_h){% end %} from their configuration. Then look for steps of that interval and that ratio in the replica history.

Each autoscaler holds the number it owns. The deployment has one number, and two owners.

---
<sup>[1]</sup> Tang, L., Bhandari, C., Zhang, Y., Karanika, A., Ji, S., Gupta, I. & Xu, T. (2023). *Fail through the Cracks: Cross-System Interaction Failures in Modern Cloud Systems.* Proceedings of the Eighteenth European Conference on Computer Systems (EuroSys 23). doi:10.1145/3552326.3587448.

<sup>[2]</sup> The Kubernetes Authors (2026). *Vertical Pod Autoscaler.* Kubernetes SIG Autoscaling, the current release and its documentation pages *Quick start* (update modes), *Features* (in-place updates), *Known limitations*, *FAQ* and *Flags*.

<sup>[3]</sup> The Kubernetes Authors (2023). *Can the VPA and HPA be used together on separate resource metrics?* Issue #6247 of the Kubernetes autoscaler project, opened 5 November 2023.

<sup>[4]</sup> Simon, H.A. (1962). *The Architecture of Complexity.* Proceedings of the American Philosophical Society 106, 467-482.

<sup>[5]</sup> The Kubernetes Authors (2026). *Kubernetes documentation and the Kubernetes 1.37 release.* kubernetes.io, pages *Horizontal Pod Autoscaling*, including its section on tolerance, *Resource Management for Pods and Containers* and the *Feature Gates* reference, with the release notes of Kubernetes 1.37.

<sup>[6]</sup> Pnueli, A. (1977). *The temporal logic of programs.* Proceedings of the 18th Annual Symposium on Foundations of Computer Science (FOCS 1977), 46-57. doi:10.1109/SFCS.1977.32.

<sup>[7]</sup> The two model checkers the experiment runs. Yu, Y., Manolios, P. & Lamport, L. (1999). *Model Checking TLA+ Specifications.* Correct Hardware Design and Verification Methods (CHARME 1999), Lecture Notes in Computer Science 1703, 54-66. doi:10.1007/3-540-48153-2_6. Desai, A., Gupta, V., Jackson, E., Qadeer, S., Rajamani, S. & Zufferey, D. (2013). *P: Safe Asynchronous Event-Driven Programming.* Proceedings of the 34th ACM SIGPLAN Conference on Programming Language Design and Implementation (PLDI 2013), 321-332. doi:10.1145/2491956.2462184.

<sup>[8]</sup> Bristol, E.H. (1966). *On a new measure of interaction for multivariable process control.* IEEE Transactions on Automatic Control 11(1), 133-134. And Grosdidier, P., Morari, M. & Holt, B.R. (1985). *Closed-loop properties from steady-state gain information.* Industrial & Engineering Chemistry Fundamentals 24(2), 221-235. doi:10.1021/i100018a015.

<sup>[9]</sup> Cortez, E., Bonde, A., Muzio, A., Russinovich, M., Fontoura, M. & Bianchini, R. (2017). *Resource Central: Understanding and Predicting Workloads for Improved Resource Management in Large Cloud Platforms.* Proceedings of the 26th Symposium on Operating Systems Principles (SOSP 2017), 153-167. doi:10.1145/3132747.3132772. Data: Microsoft, *Azure Public Dataset V2*, virtual-machine CPU readings and table, github.com/Azure/AzurePublicDataset, CC BY 4.0.

<sup>[10]</sup> The Artifact Hub Authors (2026). *Artifact Hub.* A Cloud Native Computing Foundation project indexing Kubernetes packages; its packages API, Helm charts sorted by stars, retrieved 30 November 2026. The experiment renders the 1,000 most starred charts at their default values with Helm v3.16.4.

<sup>[11]</sup> Shalizi, C.R. & Crutchfield, J.P. (2001). *Computational Mechanics: Pattern and Prediction, Structure and Simplicity.* Journal of Statistical Physics 104, 817-879. doi:10.1023/A:1010388907793.

<sup>[12]</sup> The Kubernetes Authors (2026). *Autoscaler enhancement proposals AEP-9970: Per-VPA Target Percentiles and AEP-5342: Multi-dimensional Pod Autoscaler.* Kubernetes autoscaler repository; AEP-9970 filed 11 July 2026, initial implementation listed as TBD; AEP-5342 opened 30 November 2022.

<sup>[13]</sup> Hertz, M. & Berger, E.D. (2005). *Quantifying the Performance of Garbage Collection vs. Explicit Memory Management.* Proceedings of OOPSLA 2005, 313-326.

<sup>[14]</sup> Cai, Z., Blackburn, S.M., Bond, M.D. & Maas, M. (2022). *Distilling the Real Cost of Production Garbage Collectors.* IEEE International Symposium on Performance Analysis of Systems and Software (ISPASS 2022). doi:10.1109/ISPASS55109.2022.00005. With the same measurement on OpenJDK 21: Blackburn, S.M., Cai, Z., Chen, R., Yang, X., Zhang, J. & Zigman, J. (2025). *Rethinking Java Performance Analysis.* ASPLOS 2025, Figure 1 and Section 6.2. And Cai, Z. (2026). *Garbage Collection Across the Stack: From Software to Near-Memory Acceleration.* PhD thesis, The Australian National University, Section 3.2.4 and Table 3.7. And The Go Authors (2026). *A Guide to the Go Garbage Collector.* go.dev/doc/gc-guide, section *Memory limit*, including the collector's CPU limit.

<sup>[15]</sup> Kephart, J.O. & Chess, D.M. (2003). *The Vision of Autonomic Computing.* IEEE Computer 36(1), 41-50. doi:10.1109/MC.2003.1160055.

<sup>[16]</sup> Ashby, W.R. (1956). *An Introduction to Cybernetics.* Chapman & Hall, London; chapter 11, Requisite Variety, section 11/7. Quoted from the electronic edition of Principia Cybernetica.

<sup>[17]</sup> Vromant, P., Weyns, D., Malek, S. & Andersson, J. (2011). *On interacting control loops in self-adaptive systems.* Proceedings of the 6th International Symposium on Software Engineering for Adaptive and Self-Managing Systems (SEAMS), 202-207. doi:10.1145/1988008.1988037.

<sup>[18]</sup> Serracanta, B., Lukács, A., Rodriguez-Natal, A., Cabellos, A. & Rétvári, G. (2025). *On the Stability of the Kubernetes Horizontal Autoscaler Control Loop.* IEEE Access 13, 7160-7166. doi:10.1109/ACCESS.2025.3526751.

<sup>[19]</sup> Google. Rzadca, K. and ten coauthors (2020). *Autopilot: Workload Autoscaling at Google.* Proceedings of the Fifteenth European Conference on Computer Systems (EuroSys 2020), 1-16. doi:10.1145/3342195.3387524. And *Google Kubernetes Engine documentation,* page *Configure multidimensional Pod autoscaling* (2026). cloud.google.com.

<sup>[20]</sup> Huang, T.-Y., Handigol, N., Heller, B., McKeown, N. & Johari, R. (2012). *Confused, Timid, and Unstable: Picking a Video Streaming Rate is Hard.* Proceedings of the ACM Internet Measurement Conference (IMC 2012).
