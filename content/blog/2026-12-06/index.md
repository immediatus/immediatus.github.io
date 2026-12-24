+++
authors = ["Yuriy Polyulya"]
title = "Every Pair Passes"
description = "Every warning in the documentation names a pair of mechanisms, so reviews check pairs. Telephone switches met the same trap as feature interaction: some sets fail as a whole while every smaller subset passes. In published Helm charts a review of pairs finds the cause and misses the blast radius. This post builds a whole-system test for each seam that costs less than checking the pairs, audits the series' specimens, and leaves people the job of writing down what parts share."
date = 2026-12-06
updated = 2026-12-22
slug = "correct-in-isolation-part6-every-pair-passes"
draft = false

[taxonomies]
tags = ["distributed-systems", "kubernetes", "control-theory", "formal-methods", "systems-thinking"]
series = ["correct-in-isolation"]

[extra]
toc = false
series_order = 6
series_title = "Correct in Isolation: Why Correct Parts Fail Together, and How to Find the Seams"
series_repo = "https://github.com/immediatus/experiments/tree/main/correct-in-isolation"
series_doi = "10.5281/zenodo.24808324"
repo = "https://github.com/immediatus/experiments/blob/main/correct-in-isolation/docs/part6-every-pair-passes.md"
series_description = """<div class="series-lede">When every part meets its contract, the contract stops describing the system.</div>The most dangerous sentence in a design review is "every component is correct", because it is usually true. Every mechanism in a control plane passes its own tests, and its documentation warns about the pairings its authors thought of. This series is about the rest: the signal, the clock, the queue, the assumption and the order that correct parts share and nobody owns. Each part finds where the whole fails while every part keeps its word, and tests the patch the documentation offers. Behind it is an open archived experiment: Kubernetes' documented rules simulated against exact math and formal models, measured on public cloud traces and the most starred Helm charts. Its admission failures are replayed, and sustained re-listing observed, on Kubernetes' API server."""
+++

Six control loops, each coupled weakly to every other, can pass every pairwise check. Every pair reads a relative gain of 1.0417, where 1 means a loop can be tuned without regard to the other, and the six together have no pairing at all: no assignment of one actuator to each loop works.

Every warning the documentation gives about these mechanisms names two of them. The vertical autoscaler "should not be used with the Horizontal Pod Autoscaler (HPA) on the same resource metric (CPU or memory) at this moment". A team adding admission webhooks next to the vertical autoscaler's is told that "it is important to analyze how they interact and whether they may conflict with each other"{{ cite(ref="1", title="The Kubernetes Authors (2026). Kubernetes autoscaler documentation: Vertical Pod Autoscaler and Cluster Autoscaler FAQ") }}.

The admission guidance warns in pairs too. "Two webhooks check each other's Pods. If both webhooks become unavailable at the same time, neither webhook can start." A webhook should not intercept "networking plugins or storage plugins, that your webhook depends on"{{ cite(ref="2", title="The Kubernetes Authors (2026). Kubernetes documentation: admission webhooks and flow control, kubernetes.io") }}.

Each of those warnings is right, and each of the five seams this series has followed was found between two mechanisms, the natural way to look, since an operator can hold two mechanisms in mind at once and a test can stand two of them up together. A review that checks every pair feels thorough, and for a control plane with a dozen mechanisms it is already sixty-six checks.

For a reader arriving here first, the five seams come from [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md), each found between two Kubernetes mechanisms. The shared signal was two autoscalers steering the same CPU utilization, and the shared time scale a pod autoscaler whose pods wait for a node autoscaler's nodes. Shared state was the API server's queue, whose delays push clients' watches past the retained history so that they list everything again. The shared assumption was admission webhooks that must be running to admit the pods they need, and the shared order mutating webhooks whose result depends on the order in which they run.

This post asks what a check of every pair misses. The answer, for three of the five seams, is that it can miss everything. There are sets of mechanisms of any size in which every smaller set passes its test and the whole fails. The other half of the answer is better: for each of those seams a test of the whole system exists, it is cheap, and it needs no sampling of combinations. For the signal it certifies the whole system while leaving open the subsets that run while other loops saturate, and certifying those is hard, as Proposition 38 below shows.

The numbers come from the same model the series has used throughout, and the audit runs on the specimens of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md). The conditions do not depend on them.

[Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) each ended with a controller for its own seam, and each worked in the model and failed somewhere precise. This post reads those controllers as what they are, mechanisms. Three of the five failed where their model of the system they regulated was incomplete, and the other two at limits [Two Setpoints for One Number](@/blog/2026-11-01/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) named. That is consistent with a theorem of cybernetics, and it is the reason the whole-system description this post asks for is worth writing down.

<div class="recap-box">
<span class="recap-label">In brief</span>
<ul>
<li><strong>The belief.</strong> A system of correct parts is correct where the parts' documented warnings say nothing, and those warnings name pairs.</li>
<li><strong>The mechanism.</strong> A seam has a size, the fewest mechanisms it needs to appear, and a pairwise check sees size two and nothing above.</li>
<li><strong>The law.</strong> For the signal, the assumption and the order there are seams of every size, sets in which every smaller set passes and the whole fails. Every seam has a test of the whole system. The signal's covers the whole but not its subsets, and leaving facts out of a description pushes every test but the signal's toward passing.</li>
<li><strong>The bill.</strong> On the specimens every seam binds. In published Helm charts, two injectors that nearly every chart needs strand whole clusters, and a pairwise review finds the injectors, the root cause, but not the blast radius, none of the charts they take down.</li>
<li><strong>The gap.</strong> Each seam crosses its own transition in its own variable. Read as ratios, only the shared state's grows with the number of nodes.</li>
<li><strong>The intervention.</strong> Three of the series' five controllers failed where their models were incomplete. Offered the same settings, a supervisor fixing seams by ratio alone meets surges more than twice as slowly as one that reads the couplings.</li>
<li><strong>Where you stand.</strong> Each test reads what the cluster already holds: how its loops' gains couple, which components need which to start, its webhook configuration names in sorted order, and its list costs. None needs a pair.</li>
</ul>
</div>

<details>
<summary>Earlier results this part uses</summary>

- Definition 0 of [Two Setpoints for One Number](@/blog/2026-11-01/index.md#def-0): a mechanism is defined by five interface components, its signals, its timing, its state footprint, its contract and its position, and two mechanisms share a seam when one of them overlaps.
- Definition 5 of [Two Setpoints for One Number](@/blog/2026-11-01/index.md#def-5): a composite keeps hidden memory when its future, given the state its operators and formal model observe, still depends on how that state was reached. Its history statistic is the least summary of the past that, added to that state, predicts the future.
- Proposition 3 of [Two Setpoints for One Number](@/blog/2026-11-01/index.md#prop-3): two autoscalers on one CPU metric rest only for horizontal targets in a band set by both tolerances, 0.791 to 0.966 on a steady load at the defaults.
- Proposition 8 of [Headroom Bought by the Round](@/blog/2026-11-08/index.md#prop-8): with no free slots, a surge needing {% katex() %}R{% end %} rounds takes at least {% katex() %}R(\tau_{\text{pod}} + \tau_{\text{node}}){% end %}.
- Proposition 21 of [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md#prop-22): a storm that keeps the server saturated needs the summed list work of a full trigger to pass {% katex() %}\kappa(\bar{T} + T_h){% end %}, however the work is split.
- Proposition 22 of [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md#prop-23): after a failure, recovery stops at the components on a cycle of availability edges among those that lost every replica, and at those that need one.
- Proposition 25 of [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md#prop-26): in a large random start-time graph, a giant stranded core appears exactly where {% katex() %}\mathbb{E}[k_{\text{in}}\,k_{\text{out}}] > \bar{k}{% end %}, with {% katex() %}\bar{k}{% end %} the mean number of needs per component.
- Proposition 27 of [The Second Pass Is the Last](@/blog/2026-11-29/index.md#prop-28): an order of a chain of value links, all opted in, reaches the common fixed point in one pass plus its inversions.
- Proposition 29 of [The Second Pass Is the Last](@/blog/2026-11-29/index.md#prop-30): a webhook that its match rules skip in the first pass is never called, so the members up to the last match link must be in chain order.
- Proposition 31 of [The Second Pass Is the Last](@/blog/2026-11-29/index.md#prop-32): a member of a value chain that runs once fails as a match link fails.
- Definition 17 of [The Second Pass Is the Last](@/blog/2026-11-29/index.md#def-17): a webhook has a value link from another when it acts on what the other wrote, and a match link when it is called only once the other has acted. An inversion is a link whose dependent runs before its enabler.
- From [The Second Pass Is the Last](@/blog/2026-11-29/index.md): a webhook opts in when its reinvocation policy is IfNeeded, so that it may be called a second time. A common fixed point is an object no webhook that matches it would change, and an orchestrator repeats dry-run admission, a trial submission that is checked but not stored, until the object stops changing.
- From [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md): a seat-second is one seat of the server's capacity held for a second. A watch that asks to resume from before the retained history is answered 410 Gone and lists again. A second wave is lists beyond those a trigger forced, and a storm is a second wave that sustains itself.
- From [Headroom Bought by the Round](@/blog/2026-11-08/index.md): a surge needs rounds of the pod autoscaler, and free slots held ahead of it cover the first rounds so that their pods start without waiting for nodes.

</details>

<details>
<summary>Notation used in this part</summary>

Each part's symbols are its own: a letter that appears in another part, such as {% katex() %}\lambda{% end %} or {% katex() %}r{% end %}, means there only what that part's list says.

**A shared signal**

- {% katex() %}N{% end %} and {% katex() %}r{% end %}: the replica count and the CPU request of one pod
- {% katex() %}u_h{% end %} and {% katex() %}\text{tol}{% end %}: the horizontal autoscaler's target and its tolerance, 0.1 by default
- {% katex() %}\delta_v{% end %}: the vertical autoscaler's update tolerance, how far the target may sit from a running pod's request, relative to that request, before the request is updated, at most 0.1
- {% katex() %}\text{tol}_{\uparrow}{% end %} and {% katex() %}\text{tol}_{\downarrow}{% end %}: the horizontal autoscaler's separate scale-up and scale-down tolerances, settable since Kubernetes 1.37
- {% katex() %}u_r{% end %}: the utilization at which the two loops rest, which is the vertical target {% katex() %}v = 1/((1+m)q){% end %} on a steady load, and anywhere the update tolerance allows otherwise
- {% katex() %}m{% end %} and {% katex() %}q{% end %}: the vertical autoscaler's margin fraction, 0.15 by default, and the ratio of the usage percentile it sizes from to mean usage

**A shared time scale**

- {% katex() %}g = \ell/(r\,u_h){% end %}: the growth factor, the most the pod autoscaler can multiply its ready pods by in one round when its metric is saturated, {% katex() %}\ell{% end %} the CPU limit
- {% katex() %}k{% end %} and {% katex() %}R{% end %}: the size of a surge as a multiple of the load before it, and the rounds a saturated metric needs to meet it
- {% katex() %}\tau_{\text{pod}}{% end %} and {% katex() %}\tau_{\text{node}}{% end %}: the dead times of a pod and of a node, from the order to capacity that serves
- {% katex() %}n_0{% end %} and {% katex() %}c{% end %}: the running pods before a surge, and the rounds that free slots held ahead of it cover

**A shared state**

- {% katex() %}N_I{% end %}: the informers, each holding one watch
- {% katex() %}\omega{% end %} and {% katex() %}\omega_0{% end %}: the server work of one list and of one re-watch, in seat-seconds
- {% katex() %}\kappa{% end %} and {% katex() %}B = N_I\,\omega/\kappa{% end %}: the server's capacity in seat-seconds of work per second, and the backlog a trigger forcing every informer to list builds
- {% katex() %}T_h{% end %}: the retained history, how long after a change a watch can still resume from it
- {% katex() %}T_{\min}{% end %} and {% katex() %}\bar{T}{% end %}: the shortest and the mean watch period

**A shared order**

- {% katex() %}P{% end %}: the passes an admission runs over its mutating webhooks, two under the reinvocation contract

**The whole**

- {% katex() %}n{% end %} and {% katex() %}t{% end %}: the mechanisms in a set, and the size of the subsets a check covers, so that a {% katex() %}t{% end %}-wise check tests every subset of at most {% katex() %}t{% end %}
- {% katex() %}\alpha{% end %}: the coupling between every two of {% katex() %}n{% end %} symmetric loops
- {% katex() %}a_{ij}{% end %}: the coupling of loop {% katex() %}j{% end %}'s action into loop {% katex() %}i{% end %}'s output, with every self-gain scaled to one
- {% katex() %}M_S{% end %}: the matrix of couplings among a set {% katex() %}S{% end %} of loops
- {% katex() %}\rho(f){% end %}: for a fact {% katex() %}f{% end %} a webhook writes, the most inversions along any path of the facts it needs, in a given order
- {% katex() %}w_f{% end %} and {% katex() %}\text{pre}(f){% end %}: the webhook that writes fact {% katex() %}f{% end %}, and the facts {% katex() %}f{% end %} needs before it can be written
- {% katex() %}\text{anc}(f){% end %}: the fact {% katex() %}f{% end %} with every fact it needs, directly or through others
- {% katex() %}\Pi{% end %} and {% katex() %}\mathcal{N}{% end %}: a seam's ratio of what the composite asks to what the contracts give, and the matrix of a start-time graph's needs
- {% katex() %}\vartheta{% end %}, {% katex() %}L_A(\vartheta){% end %} and {% katex() %}L_B(\vartheta){% end %}: a vector of settings two seams share, and the cost each seam's test assigns to it
- {% katex() %}k_{\text{in}}{% end %}, {% katex() %}k_{\text{out}}{% end %} and {% katex() %}\bar{k}{% end %}: a component's in- and out-degree in a start-time graph, and the mean degree

**The tags**

- B · Bound, F · Fit, E · Estimate and M · Measured: the tag on each paragraph, marking a proof or a cited fact, a judgment or approximation the text argues for, a worked example computed from the model, and a number read from real data, such as a public trace, the census of published charts or a run of released Kubernetes binaries
- *The numbers in full*: a drawer after a result holds every figure behind it. The body is the authority, and In brief, the map, the ledger and the claim drawer summarize it

</details>

## Five Seams, Each Found Between Two

{{ layer(n=2, type="Fit", id="what-the-series-found") }}Each part of this series took two mechanisms that are correct on their own and found what they share. [Two Setpoints for One Number](@/blog/2026-11-01/index.md) found two autoscalers holding one utilization. [Headroom Bought by the Round](@/blog/2026-11-08/index.md) found a pod loop nested in a node loop, paying a node's wait once a round. [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) found overload protection and a client's re-list rule sharing one delay. [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) found components whose guarantees each assume the other is running. [The Second Pass Is the Last](@/blog/2026-11-29/index.md) found idempotent webhooks editing one object in an order nobody chose.

<details>
<summary>Series terms used below: seam, binding, history statistic, specimen</summary>

A seam is something two correct mechanisms share and neither owns: a signal, a time scale, state, an assumption or an order. A seam binds when its failure condition first comes true in a running system. A seam's history statistic, after Definition 5 of [Two Setpoints for One Number](@/blog/2026-11-01/index.md#def-5), is the least summary of the past that, added to what a dashboard shows, predicts what the composite does next. Each part works one specimen, a small modeled cluster whose numbers the text carries throughout.

</details>

{{ layer(n=2, type="Fit", id="pairs-by-construction") }}Every one of those findings began with a pair, because every warning that led to it named one. A pair was enough to show each seam. Twice a part met a failure that no pair shows. One was the application a start-time cycle strands while each of its pairs recovers, the other three opted-in webhooks whose chain is inverted at both links. Two examples do not say how far this goes. A review that checks every pair of mechanisms and passes them all has shown that no seam lives between two of them. Whether it has shown anything about three, for every seam and at every size, is still open.

{{ layer(n=2, type="Fit", id="the-question") }}This post answers that question for the five seams the series has measured, and turns the answer into an audit. The first half is negative and exact. The second half is a set of tests that look at the whole system at once and are cheaper than the pairwise review they replace.

## The Belief: Correct Parts Fail Only Where the Warnings Say

{{ layer(n=1, type="Bound", id="the-belief") }}The belief is that a system of correct parts is correct, except where the parts' documentation warns, and that the warnings cover the ways it is not. The documentation does not claim this. Its warnings are what a reader is given, and every one the series quoted names a pair or treats a set as a pair. The pairs are two autoscalers on one metric, two webhooks that check each other's pods, and a webhook and an add-on it depends on. The set is the mutating webhooks, which should be idempotent as a set{{ cite(ref="2", title="The Kubernetes Authors (2026). Kubernetes documentation: admission webhooks and flow control, kubernetes.io") }}.

{{ layer(n=1, type="Bound", id="the-sum") }}The documentation also composes in pairs where it describes timing. The Cluster Autoscaler's FAQ asks "How fast is HPA when combined with CA?" and answers by adding the stages once: "Total time is a sum of those steps, and it's usually about 5 minutes"{{ cite(ref="1", title="The Kubernetes Authors (2026). Kubernetes autoscaler documentation: Vertical Pod Autoscaler and Cluster Autoscaler FAQ") }}. [Headroom Bought by the Round](@/blog/2026-11-08/index.md) showed that a thirtyfold surge pays that sum once a round, four rounds in a row.

{{ layer(n=2, type="Fit", id="the-gap") }}A warning that names two mechanisms is the right form for a warning. It is specific and it can be acted on. What it cannot do is cover the case of three mechanisms whose every pair is fine, and nothing in a list of pairwise warnings says whether such a case exists.

## Where This Sits Among Known Results

{{ layer(n=1, type="Bound", id="csi-failures") }}The failure this series follows has been studied empirically under another name. Tang and six coauthors called it a cross-system interaction failure. They defined it by where its root cause lies, "not contained within one system, but resides in the interactions between multiple systems", with "each system inspected in isolation" behaving "correctly as per its specification". Among 55 cloud incidents of Google, Azure and AWS they found 11 of this kind, and they added 120 cases from seven open-source systems often deployed together{{ cite(ref="3", title="Tang, L. and six coauthors (2023). Fail through the Cracks: Cross-System Interaction Failures in Modern Cloud Systems, EuroSys 2023") }}. Their study says how often such failures happen and what they look like. This series asks the complementary question: for a given thing two mechanisms share, under which condition the composite fails, and what test finds it.

{{ layer(n=1, type="Bound", id="sieve") }}The strongest check of one controller at a time is automatic. Sun and seven coauthors built Sieve, which tests a Kubernetes controller by perturbing its view of the cluster. Their premise is the reconciliation model this series has read throughout. "Each controller independently observes the current cluster state and issues corrective actions to converge the cluster to a desired state." Driving one controller at a time through states it is expected to tolerate, Sieve found "46 serious safety and liveness bugs" in ten popular controllers{{ cite(ref="4", title="Sun, X. and seven coauthors (2022). Automatic Reliability Testing for Cluster Management Controllers, OSDI 22") }}.

{{ layer(n=1, type="Bound", id="acto") }}A second line of work tests controllers against the system they manage. Gu and seven coauthors built Acto, which drives a Kubernetes operator through sequences of desired states and checks that the managed system reaches each one. They state the standard it holds an operator to: "A correct operator must not only satisfy correctness properties of its own code, but it must also maintain managed systems in desired states"{{ cite(ref="5", title="Gu, J.T. and seven coauthors (2023). Acto: Automatic End-to-End Testing for Operation Correctness of Cloud System Management, SOSP 2023") }}. Acto tests a seam between a controller and what it controls, one controller at a time. The same group's 2026 study examined 412 failures in thirteen Kubernetes operators. It found their largest source in an operator's interactions with the application it manages, interactions with no well-defined interface{{ cite(ref="5", title="Gu, J.T. and nine coauthors (2026). Who Watches the Watchers? On the Reliability of Softwarizing Cloud Application Management, NSDI 26") }}.

{{ layer(n=1, type="Bound", id="kivi") }}Interactions between controllers are newer ground. Liu and three coauthors built Kivi, which model-checks several Kubernetes controllers together. They state the gap this series has worked in: "Though controllers share states via the API server, there is no agreed-upon notion of a globally desired goal state." Kivi rests on a hypothesis it then tests: "if a cluster setup can violate an intent, then it can do so at relatively small scale". In every case they studied the failing setup was small, "the maximum minimum violation scale being 3 nodes and 6 pods"{{ cite(ref="6", title="Liu, B., Lim, G., Beckett, R. & Godfrey, P.B. (2024). Kivi: Verification for Cluster Management, USENIX ATC 24") }}.

{{ layer(n=1, type="Bound", id="welder") }}Verification has since reached the composition itself. Sun and ten coauthors built Anvil, which proves of one controller at a time that it eventually reconciles the cluster and keeps it there{{ cite(ref="5", title="Sun, X. and ten coauthors (2024). Anvil: Verifying Liveness of Cluster Management Controllers, OSDI 24") }}. Cai and seven coauthors extended that proof to sets of controllers in Welder, presented in 2026 as the first compositional verification of a cluster control plane{{ cite(ref="5", title="Cai, Z.C. and seven coauthors (2026). Welder: Compositional Liveness Verification of Cluster Control Planes, SOSP 26") }}. Welder composes two verified sets under two conditions. Their scopes must be disjoint: each set's rely condition "assumes that other controllers never send requests within the scope" of the set. And their liveness dependencies must form no cycle, a rule its authors find enough in practice "because controllers typically form an acyclic liveness dependency hierarchy".

{{ layer(n=2, type="Fit", id="outside-welder") }}The five seams sit where those two conditions do not reach. A shared signal and a shared order are overlapping scopes: two autoscalers writing one workload's size, webhooks editing one pod. Shared state is a capacity no scope divides, since every informer's lists draw on one server. A shared assumption is a cycle of liveness dependencies, and [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) found one among widely installed projects at their shipped defaults. The shared time scale meets both conditions, and there the composition is live: capacity does come. Liveness says it comes eventually, and the seam is how long eventually takes. A verified composition and the tests of this post therefore cover different ground, and a control plane needs both.

{{ layer(n=1, type="Bound", id="feature-interaction") }}Telephone networks met this problem as feature interaction. Call forwarding, call waiting, call screening and many other features were each specified and tested on their own, and some combinations behaved in ways no feature's specification allowed. Calder and three coauthors reviewed the field's approaches in 2003, grouped as software-engineering methods, formal methods and techniques that detect interactions while the network runs{{ cite(ref="7", title="Calder, M., Kolberg, M., Magill, E.H. & Reiff-Marganiec, S. (2003). Feature interaction: a critical review and considered forecast, Computer Networks 41(1), 115-141") }}.

{{ layer(n=1, type="Bound", id="stpa") }}Safety engineering met it a third time. Leveson's model of accidents, STAMP, treats safety as a problem of control: a loss can come from unsafe interactions among components none of which has failed, each doing what its specification asks. Its hazard analysis, STPA, walks the control structure of a system and asks of each control action in which contexts it becomes unsafe{{ cite(ref="8", title="Leveson, N.G. (2012). Engineering a Safer World: Systems Thinking Applied to Safety, The MIT Press") }}. People carry out that analysis, on a model of the control structure they draw. This series works the same ground at a smaller grain: five kinds of shared thing in one control plane, each with a test that a machine can run on every change.

{{ layer(n=2, type="Fit", id="what-differs") }}A control plane differs from a telephone switch in a way that helps. Its mechanisms interact through a few kinds of shared thing. For each kind the interaction has a mathematical form: a gain matrix, a sum over clients, a graph of start-time edges, a partial order of facts. Where the form is known, the test follows from it, and combinations need not be enumerated. Where it is not, as for a new kind of shared thing, the combinatorial approach of the testing literature is what remains.

<span id="the-model"></span>
<details>
<summary>The model and its sources: what every result of this post assumes, and where each assumption comes from</summary>

- *The parts* keep every model of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md), with its sources.
- *Gains* are steady-state and linear at the operating point, read through the relative gain. Source: Bristol's measure and the integrity conditions of Campo and Morari, which ask that the loops stay stable when any of them is switched off.
- *Descriptions* of the gain structure, the start-time needs, the facts and the informers are known and complete, except where the text drops parts of them on purpose. A modeling choice.
- *Random systems* draw couplings uniformly from a symmetric range, start-time needs independently, and facts as stated. A modeling choice, used only to measure prevalence.

</details>

## The Size of an Interaction

<span id="def-19"></span>
<details>
<summary>Definition 19 (Size of an Interaction): the size of a set of mechanisms whose seam test fails while the test passes on every proper subset</summary>

**Definition 19** (Size of an Interaction). *Fix a seam and a test for it, a function from a set of mechanisms to pass or fail. A set of {% katex() %}n{% end %} mechanisms has an* interaction of size {% katex() %}n{% end %} *when the test fails on the set and passes on every proper subset of it. A check of every subset of size at most {% katex() %}t{% end %} is called {% katex() %}t{% end %}-wise, and a pairwise check is the case {% katex() %}t = 2{% end %}.*

</details>

{{ layer(n=2, type="Fit", id="what-order-means") }}The size counts what the seam needs, whatever else the system contains. Two autoscalers on one metric are an interaction of size two: either alone is fine, and both together have a singular gain matrix, one that cannot be inverted, as the signal test below makes precise. An interaction of size three is one that no pair shows. A pairwise check sees every interaction of size two and, by definition, misses every interaction of larger size. The test may also ask about one component, whether it comes back after a restart, and then the size is counted per component. Injectors are webhooks that add a helper container to every pod they admit. Two injectors that strand each other are an interaction of size two, and a chart beside them that is stranded only when both are present is, for that chart, an interaction of size three.

{{ layer(n=2, type="Fit", id="the-test-per-seam") }}Each seam brings its own test. For a shared signal it is Bristol's relative gain, as [Two Setpoints for One Number](@/blog/2026-11-01/index.md) read it. A value near one means a loop can be tuned alone, and a large value means the other loops change its gain. A negative value means they reverse it, and a singular matrix means no pairing exists. With every loop's gain on its own output scaled to one, the test fails when the determinant of the gain matrix is not positive, or when any relative gain is not positive. The relative gains alone are not enough. Each is a ratio of two determinants, that of the matrix without the loop over that of the whole, and two negative determinants give a positive gain. A negative determinant of the whole is not harmless. Single loops with integral action, which keep correcting until their error is zero, are unstable under such a gain matrix{{ cite(ref="9", title="Grosdidier, P., Morari, M. & Holt, B.R. (1985). Closed-Loop Properties from Steady-State Gain Information, Industrial & Engineering Chemistry Fundamentals 24(2)") }}. A large positive relative gain passes the test, as a warning that tuning one loop moves the others. For a shared assumption it is whether recovery from a full failure leaves anything stranded. For a shared order it is whether every order the contract allows ends at a common fixed point within the contract's two passes.

{{ layer(n=1, type="Bound", id="integrity") }}Process control met the signal half of this post long ago. A plant run by single loops, each with integral action, should stay stable when some loops are switched off or saturate, a property called integrity. Campo and Morari derived conditions for it from the steady-state gain matrix alone. Among them is the necessary condition that every principal submatrix keep a determinant of the right sign{{ cite(ref="10", title="Campo, P.J. & Morari, M. (1994). Achievable Closed-Loop Properties of Systems under Decentralized Control: Conditions Involving the Steady-State Gain, IEEE Transactions on Automatic Control 39(5), 932-943") }}. The signal test applied to every subset of loops is that condition, read for software loops.

## Seams of Every Size

<span id="prop-36"></span>
<details>
<summary>Proposition 35 (Seams of Every Size): for a shared signal, a shared assumption and a shared order, every n from three up has a set of n mechanisms with an interaction of size n</summary>

**Proposition 35** (Seams of Every Size). *For each n of at least three:*

*(a) Signal. Let n loops each have unit gain on their own output and coupling {% katex() %}\alpha{% end %} to every other. At {% katex() %}\alpha = -1/(n-1){% end %} the n loops together are singular, while every proper subset is non-singular, a pair showing relative gain {% katex() %}1/(1 - \alpha^2){% end %} and a subset of {% katex() %}n - 1{% end %} loops showing {% katex() %}2(n-1)/n{% end %}.*

*(b) Assumption. Let n components each need the next to start, the last needing the first. After a failure of every replica, all n stay down, while any proper subset recovers.*

*(c) Order. Let n mutating webhooks form an enabling chain of value links, all opted in, run in an order with an inversion on the chain's first link and its last and nowhere else. The n need three passes, and every proper subset, in the order it inherits, needs at most two.*

*Proof.* (a) The gain matrix is {% katex() %}(1 - \alpha) I + \alpha J{% end %}, with eigenvalues {% katex() %}1 - \alpha{% end %} and {% katex() %}1 + (n-1)\alpha{% end %}, so it is singular exactly at {% katex() %}\alpha = -1/(n-1){% end %}. A subset of {% katex() %}m < n{% end %} loops has the same form and is singular only at {% katex() %}-1/(m-1){% end %}, which is a different value. The diagonal of the inverse of the m-loop matrix gives the relative gain {% katex() %}(1 - \alpha/(1 + (m-1)\alpha))/(1-\alpha){% end %}, which is {% katex() %}1/(1-\alpha^2){% end %} for a pair and {% katex() %}2(n-1)/n{% end %} for {% katex() %}m = n - 1{% end %}. (b) A cycle of n edges has no cycle among fewer than all n of its nodes. By Proposition 22 of [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) every proper subset recovers and the whole does not. (c) By Proposition 27 of [The Second Pass Is the Last](@/blog/2026-11-29/index.md) the n need one pass plus their two inversions, three in all. A proper subset may lack the chain's first member, and then nothing in it acts. Otherwise its chain ends at the first missing member, which removes the last link and its inversion. Either way it has at most one inversion and needs at most two passes.

</details>

{{ layer(n=3, type="Estimate", id="signal-numbers") }}The model computes the relative gains directly, for three loops sharing one coupling:

<div class="illustrative">

| Coupling | Relative gain of each pair | Relative gain of the three |
| :--- | :--- | :--- |
| -0.30 | 1.099 | 1.346 |
| -0.50 | 1.333 | singular |
| -0.60 | 1.562 | -1.250 |

</div>

On the way to the singular point the three climb fast, to 17.114 at minus 0.49 while the pairs read 1.316. Past it a loop's action is reversed once the others close. Every pairwise reading in that range lies between 1.099 and 1.562, and none of them would stop a pairwise review.

{{ layer(n=3, type="Estimate", id="larger-sets") }}Larger sets break sooner and look healthier while they do. Four loops are singular at a coupling of minus 0.3333, where each pair shows 1.1250 and each set of three shows 1.5000. Five are singular at minus 0.25, with pairs at 1.0667 and sets of four at 1.6000. Six are singular at minus 0.20, with pairs at 1.0417 and sets of five at 1.6667. The closed forms give the same numbers to four places.

{{ layer(n=2, type="Fit", id="healthier-pairs") }}Adding a loop makes the coupling that breaks the whole smaller in size, and at that smaller coupling every pair looks closer to independent. The largest proper subset never shows a relative gain above two, a reading most engineers would accept, at the exact point where the whole system has no pairing at all. A team that grows a control plane one mechanism at a time, checking each new one against each old one, sees its pairwise readings stay exactly where they were. At a coupling of minus 0.20 every pair reads 1.0417 whether there are two loops or six, and six are singular.

{{ layer(n=2, type="Fit", id="no-observed-triple") }}The construction is not an observed deployment. The series' signal specimens are pairs. A third loop on the same workload is easy to add, an autoscaler on a custom metric that rises with CPU, whose coupling [Two Setpoints for One Number](@/blog/2026-11-01/index.md#prop-7) computed, and it would make a set of three. How often clusters run such sets, and with what couplings, is not measured here.

> Phones in one cell each raise their transmit power until their own signal clears the noise, and each phone's power is noise to every other. At these targets two phones can always find powers that work for both, and so can any small group. Add enough phones and no setting works for all of them, although every pair and every group short of all of them could still settle. Checking the phones two at a time reports that every pair is fine, exactly as it did when the cell held two.

{{ layer(n=3, type="Estimate", id="assumption-numbers") }}The assumption case needs no estimate to believe, and the model confirms it anyway. Three webhooks, each checking the next one's pods, with one replica each, leave every pair recovered after a full failure. No pair among A, B and C strands anything. The three together leave all three stranded, in one start-time cycle. Cycles of four, five and six behave the same way: the whole cycle stays down and every proper subset recovers.

{{ layer(n=3, type="Estimate", id="order-numbers") }}The order case is the sidecar injector, the digest pin and the signer of [The Second Pass Is the Last](@/blog/2026-11-29/index.md): one webhook adds a container, the next replaces its image tag with an immutable digest, and the last signs the pinned reference. Under the two-pass contract every pair of them admits one object in every order, and the three, depending on the order, admit two different objects. With four to six webhooks in the order Proposition 35(c) constructs, the whole needs three passes and no proper subset needs more than two.

{{ layer(n=2, type="Fit", id="why-subsets-pass") }}The reasons differ by seam, and each is structural. The signal case is a matrix that loses rank only with every row present. The assumption case is a cycle, and a cycle is broken by removing any member. The order case is a path whose two inversions sit at its two ends, so any subset that cuts the path removes one of them. None of these is a coincidence of parameters that a slightly different cluster would avoid, since each is the shape of the seam.

{{ layer(n=1, type="Bound", id="no-subset-certifies") }}Taken with {% katex() %}n = t + 1{% end %}, Proposition 35 says what a check of every subset can certify for these three seams: nothing. For every {% katex() %}t{% end %} there is a system on which every {% katex() %}t{% end %}-wise check passes and the seam's test fails.

{{ layer(n=2, type="Fit", id="the-other-two") }}The other two seams do not need that statement, because their laws were never pairwise. The time-scale seam's cost, {% katex() %}R(\tau_{\text{pod}} + \tau_{\text{node}}){% end %}, depends on a surge's size through the number of rounds, and on every pod already running through the headroom it needs. The shared state's condition compares a backlog {% katex() %}B = N_I\,\omega/\kappa{% end %} summed over every informer against the retained history. A pairwise check of one informer against the server never sees a storm, because the storm is a sum over the specimen's two thousand informers.

{{ layer(n=3, type="Estimate", id="state-in-informers") }}The state seam's size can be counted in clients.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="state-in-informers-full") }}Take lists costing 100 seat-seconds against a capacity of 100 per second, a 300-second history and watches of 300 to 600 seconds. The backlog of a full trigger then grows by one second per informer, and its three thresholds are the shortest watch plus the history for a second wave, 600 seconds, the mean watch plus the history for a storm under any order of service, 750, and the mean watch plus twice the history for a storm in the idealized queue, a single queue served first in first out, 1,050. The backlog passes the second-wave threshold only with 601 informers or more. A storm under any order of service needs 751, and a storm in the idealized queue 1,051. No test of 600 clients and the server can show the second wave, and none of 750 can show a storm, whatever else it checks. Both laws are whole-system quantities already, and the series stated them that way.

</details>

## One Pass per Inversion, on Every Path

{{ layer(n=2, type="Fit", id="why-a-general-form") }}A whole-system test for order needs more than the chains of [The Second Pass Is the Last](@/blog/2026-11-29/index.md). Real webhooks write several fields, read several, and act on the base pod as well as on each other's work. A digest pin pins the application image whether or not a sidecar has arrived, and the sidecar's image only after it arrives. The general form is a set of facts, each written by one webhook once the facts it needs are present.

<span id="prop-37"></span>
<details>
<summary>Proposition 36 (One Pass per Inversion, on Every Path): in a given order, the passes admission needs are one plus the most inversions along any path of facts, computed in one pass over the facts</summary>

**Proposition 36** (One Pass per Inversion, on Every Path). *Let each mutating webhook be idempotent, and let each fact be written by one webhook, as a value computed from its prerequisite facts, so that the fact changes whenever a prerequisite does: in one call a webhook writes every fact it owns whose prerequisites are all present, each independently of the others. Inflationary webhooks, which only add facts, are one case, and a signer that rewrites a signature over the references it sees is another. Let every pass after the first call again each webhook the object changed after. For a fixed order, define for each fact {% katex() %}f{% end %} written by webhook {% katex() %}w_f{% end %}*

{% katex(block=true) %}
\rho(f) = \max_{g \in \text{pre}(f)} \Big( \rho(g) + [\,w_f \text{ stands before } w_g\,] \Big), \qquad \rho(f) = 0 \text{ if } \text{pre}(f) = \varnothing
{% end %}

*Here the bracket is 1 when the statement inside it holds and 0 otherwise, and* {% katex() %}\rho(f){% end %} *is the rank of fact* {% katex() %}f{% end %}*.*

*Then fact {% katex() %}f{% end %} takes its final value by pass {% katex() %}\rho(f) + 1{% end %}, and admission reaches the common fixed point within {% katex() %}1 + \max_f \rho(f){% end %} passes, exactly that many when the object arrives without the facts' final values.*

*Proof.* By induction over the facts in an order compatible with their prerequisites. A fact with no prerequisites takes its final value at its writer's first call. Let every prerequisite {% katex() %}e{% end %} of {% katex() %}f{% end %} take its final value in pass {% katex() %}\rho(e) + 1{% end %}, at {% katex() %}w_e{% end %}'s turn. If {% katex() %}w_f{% end %} stands after every writer of a last-settling prerequisite, it reads them all at its turn in that same pass and writes the final value of {% katex() %}f{% end %}. If it writes that prerequisite itself, the bracket is zero and {% katex() %}f{% end %} settles in the same call: by idempotence a second call changes nothing, so one call already writes every fact its own writes determine. If it stands before one of them, it has already been called in that pass on the old value. The object changed after its call, so it is called again in the next pass and writes the final value of {% katex() %}f{% end %} then. It cannot write that value any earlier, since {% katex() %}f{% end %} changes only when its prerequisite does, unless the object arrived already carrying it. The webhook is called at all in every pass where it is needed, because a value link never removes it from the chain. The last fact settles by pass {% katex() %}1 + \max_f \rho(f){% end %}, and nothing changes after. Two points of the hypothesis carry the step. A change made later in the same pass counts as a change after the call, as it does in the API server's rule. And the passes are counted as the model runs them, without the server's cap: the server itself runs at most one more pass, which is the contract's two.

</details>

{{ layer(n=3, type="Estimate", id="random-graphs") }}The model checks the count against simulation on 150 random dependency graphs of two to four webhooks and two to seven facts, over every order of each: 1,534 orders in all. The count and the simulation agree on all of them. Of those orders 756 need one pass, 673 need two, 103 need three and 2 need four. Proposition 27 of [The Second Pass Is the Last](@/blog/2026-11-29/index.md) is the case of one fact per webhook in a chain, and its inversions are the inversions along the only path.

{{ layer(n=3, type="Estimate", id="ping-pong") }}The count also settles what the size of an order interaction is: the worst path, which can pass through one webhook more than once. Two webhooks can fail the contract alone if they hand work back and forth. Let A write a first fact, B a second from it, A a third from the second and B a fourth from the third. Run in the order A, B they need two passes. Run in the order B, A they need three, because the path inverts twice while passing through each webhook twice. The contract then admits an object that is not a common fixed point. A pairwise check finds this one. It is an interaction of size two whose path is as long as a chain of four.

{{ layer(n=2, type="Fit", id="what-it-means-for-a-cluster") }}The proposition turns the share of orders that converge, which [The Second Pass Is the Last](@/blog/2026-11-29/index.md) computed, into a verdict. That post counted orders as if each were equally likely, because the documentation promises none. A real cluster runs exactly one order, which the current API server derives from configuration names, and for that order the test is exact. A cluster's mutating chain is safe under the contract when no path of facts through it has two inversions.

## The Size of a Seam, Computed

{{ layer(n=2, type="Fit", id="order-computed-question") }}Proposition 35 builds a system with a seam of any size. An audit needs the converse. Given a system that fails, it needs the size of its seam, because the size says exactly which review would have caught it. A check of every set of {% katex() %}t{% end %} mechanisms finds a seam of size {% katex() %}t{% end %} or less, and nothing above. The size of a seam is that of the smallest set of mechanisms its test fails. That set fails while every proper subset passes, or a smaller failing set would exist, so it is an interaction of exactly that size.

<span id="prop-38"></span>
<details>
<summary>Proposition 37 (The Size of a Seam): for a shared signal, assumption, order and state, the smallest failing set has a closed characterization</summary>

**Proposition 37** (The Size of a Seam). *Let a seam's size be the size of the smallest set of mechanisms its test fails.*

*(a) Signal. Divide each loop's row of the gain matrix by its own gain. A set of loops, and every subset of it, pass the signal test exactly when the set's matrix is a P-matrix, every principal minor positive. The size is that of the smallest principal submatrix with a non-positive determinant.*

*(b) Assumption. The size is the length of the shortest directed cycle of the start-time graph.*

*(c) Order. With prerequisites as in Proposition 36, each fact needing all of its prerequisites, let {% katex() %}\text{anc}(f) = \{f\} \cup \bigcup_{g \in \text{pre}(f)} \text{anc}(g){% end %}, the fact with every prerequisite it needs directly or through others. The size is {% katex() %}\min_{f : \rho(f) \ge P} \lvert \{ w_g : g \in \text{anc}(f) \} \rvert{% end %}: the fewest webhooks that together write some fact of rank {% katex() %}P{% end %} or more and everything it needs.*

*(d) State. The size is the least {% katex() %}j{% end %} for which the {% katex() %}j{% end %} largest list costs sum to more than {% katex() %}\kappa(\bar{T} + T_h){% end %}.*

*Proof.* (a) Rescaling a loop's output leaves its relative gains unchanged, so take every self-gain to be one. A loop's relative gain is then {% katex() %}\det M_{S \setminus i} / \det M_S{% end %}, the cofactor form of the inverse's diagonal. A single loop passes. If every proper subset of {% katex() %}S{% end %} passes, their determinants are positive, by induction, so {% katex() %}S{% end %} is regular with every relative gain positive exactly when {% katex() %}\det M_S > 0{% end %}. A set and all its subsets therefore pass exactly when every principal minor is positive, and the smallest failing set is the smallest principal submatrix whose determinant is not. Read for one test, it is the integrity condition of Campo and Morari. (b) By Proposition 22 of [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md), a set is stranded by a failure of every replica exactly when it contains a cycle. A shortest cycle's components fail together, and every failing set contains a cycle, so none is smaller. (c) A failing set writes some fact {% katex() %}f{% end %} of rank at least {% katex() %}P{% end %}, and to write it at all it keeps the writer of every fact in {% katex() %}\text{anc}(f){% end %}. By Proposition 36 the rank depends only on those facts and the order, so that closure already fails. (d) By Proposition 21 of [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) a set can saturate the server only if its summed list work passes {% katex() %}\kappa(\bar{T} + T_h){% end %}. For a given number of informers, the heaviest have the largest sum.

</details>

{{ layer(n=3, type="Estimate", id="seam-order-numbers") }}The series' systems have the sizes their parts found. The two autoscalers on one CPU metric have size 2. So does the split pairing of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), a horizontal autoscaler on CPU beside a vertical one on memory, once a garbage-collected program's heap ties the two together. That part's numbers put it there with half the memory in a heap that grows toward its limit. The audited webhook chain has size 3, and the surveyed defaults, the Kyverno policy engine and Consul's service-mesh injector needing each other to start, have size 2.

{{ layer(n=3, type="Estimate", id="seam-order-random") }}Random systems spread higher. Almost none of the random systems that fail has an interaction of size two, so a check of pairs misses nearly all of them.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="seam-order-random-full") }}With couplings drawn within 0.8, no failing system of three to five loops has size 2: at five loops 52% have size 3, 42% size 4 and 7% size 5. Among random webhook orders that fail the contract, 2.1% have size 2 at five webhooks, 54% size 3, 38% size 4 and 6% size 5.

</details>

{{ layer(n=3, type="Estimate", id="state-order-numbers") }}The state seam's size is a count of informers, and the tail of their list costs sets it.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="state-order-numbers-full") }}With 2,000 identical informers at a list cost of 100 seat-seconds the size is 751, the necessary condition of [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) counted in informers. With costs drawn from a Pareto law with a mean of 112.5, the median size is 387 at an exponent of 3, 107 at 1.5 and 46 at 1.2. In a tenth of the clusters at 1.2 it is two or fewer: one or two collections meet the condition alone. Lists that large run far past what ten seats, a list's maximum share of the server's concurrent capacity, finish within the server's one-minute request timeout, so this is a bound of the model, and no cluster can occur as drawn. The condition is necessary, so the size is a floor, the fewest informers that could storm. On the server's ten-seat lists a heavy tail needs more work than the condition, and such a pair storms only through the seats it keeps busy.

</details>

{{ layer(n=2, type="Fit", id="order-reading") }}The sizes turn two earlier findings, the construction of Proposition 35 and the sizes measured above, into one rule. A review of every pair finds a seam exactly when its size is 2. For three of the seams the size is cheap to read off a system's description. Whether a pairwise review would have caught a seam can then be computed before anyone runs the review. A scaled-down test can show the state seam only if its informers' list work still meets the condition. With a heavy tail that can take as few as two informers, so a test cluster without its two largest collections can lack the work to storm however many smaller informers it runs. With them it meets the necessary condition, and whether it storms is then a question for the simulation.

<span id="prop-39"></span>
<details>
<summary>Proposition 38 (Deciding Is Cheap, Locating Is Not Always): each whole-system test runs in polynomial time and covers every subset for the assumption, order and state. For the signal it does not, and certifying every subset is co-NP-complete</summary>

**Proposition 38** (Deciding Is Cheap, Locating Is Not Always). *Whether the whole system fails is decided in polynomial time for every seam. The signal needs Gaussian elimination, in {% katex() %}O(n^3){% end %}. The assumption needs strongly connected components, the order the ranks of Proposition 36, and the state a sum. The size of Proposition 37 is polynomial to compute for the assumption, the order and the state. For the assumption, the order and the state a subset fails only if the whole does, so the whole-system test covers every subset. The signal's test does not. From four loops up a subset can fail while the whole passes, and deciding whether the size exceeds the number of loops, that no subset fails, is co-NP-complete.*

*Proof.* Gaussian elimination gives the determinant and every relative gain of {% katex() %}n{% end %} loops in {% katex() %}O(n^3){% end %} steps. Tarjan's depth-first search finds the strongly connected components of a start-time graph in time linear in its components and needs{{ cite(ref="11", title="Tarjan, R.E. (1972). Depth-first search and linear graph algorithms, SIAM Journal on Computing 1(2), 146-160") }}. The ranks of Proposition 36 follow each fact's prerequisites once, and the state's test is one sum. A subset's start-time graph is a subgraph of the whole, so its cycles are cycles of the whole. A subset writes some of the facts, with the same prerequisites and its writers in the same relative order, so its ranks are no larger. A subset's list work is part of the whole's sum. For the signal, a whole that passes needs four loops before a subset can fail. Every relative gain of a passing set is positive, so the determinant of every set one loop smaller is positive too, and for three loops those are the pairs. Four loops whose rows are the cyclic shifts of (1, 2, 2, -2) pass together: the determinant is 153 and every relative gain is 7/51. The pairs of opposite loops have the determinant -3 and fail, and with them every set of three, each of which contains one. A set of three has the determinant 21, and the loop whose cofactor is that pair's {% katex() %}-3{% end %} has a relative gain of {% katex() %}-1/7{% end %}. A test of the whole cannot see either. For the size of Proposition 37, the girth comes from a breadth-first search from every component, and the closures of (c) from following prerequisites back from each fact of high rank. The state's size comes from sorting the costs. For the signal, by Proposition 37(a), the size exceeds the number of loops exactly when no principal minor is non-positive, that is, when the normalized matrix is a P-matrix. Unit self-gains lose nothing. A matrix with a diagonal entry that is not positive is not a P-matrix, and dividing each row by a positive diagonal entry keeps the sign of every principal minor. Coxson proved that deciding whether a matrix is a P-matrix is co-NP-complete{{ cite(ref="12", title="Coxson, G.E. (1994). The P-matrix problem is co-NP-complete, Mathematical Programming 64") }}.

</details>

{{ layer(n=2, type="Fit", id="deciding-reading") }}The two halves answer two questions an operator asks. Whether the cluster fails is cheap for every seam. Which smallest group of mechanisms to separate is cheap for three of them, and for loops that share signals it can take an enumeration of every subset. A dozen loops have 4,096 subsets, and enumerating them takes a moment. Hundreds of coupled loops have more subsets than any machine can enumerate. There the whole-system test can say that the loops fail together long before anything can say which few to pull apart. A pairwise review answers neither question. For the signal the whole-system test also answers only for the whole. A loop that saturates or is switched off leaves a subset, and a subset can fail where the whole passed.

## How Often No Pair Shows It

{{ layer(n=2, type="Fit", id="prevalence-question") }}Proposition 35 says that systems whose every pair passes can fail as a whole. It does not say how often that happens, and a reader can fairly ask whether the seam of large size is a curiosity built for the proof. The model answers in the only way a model can. It draws random systems for three of the seams, keeps the ones that fail, and counts how many of those a check of every pair would have passed.

{{ layer(n=1, type="Bound", id="pairs-cannot-reverse") }}For the shared signal one part of the answer needs no drawing. Take loops whose couplings are weaker than their own gains, so that {% katex() %}|a_{ij}\,a_{ji}| < 1{% end %} for every pair. A pair's relative gain is {% katex() %}1/(1 - a_{ij}\,a_{ji}){% end %}, and its denominator is then positive, so the pair's relative gain is positive too. No pair of such loops can show a reversal. Every loop that the whole system reverses is reversed only by three or more loops acting together.

{{ layer(n=3, type="Estimate", id="signal-prevalence") }}With couplings drawn uniformly between minus 0.8 and 0.8, some loop's relative gain is negative in 0.0086 of systems of three loops, 0.0503 of four and 0.1459 of five.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="signal-prevalence-full") }}With the range widened to 0.95 the shares are 0.0323, 0.1507 and 0.3156. In none of the reversed systems did a pair show a reversal, as the bound requires. In 0.65 to 0.71 of them at the narrower range, and in about a quarter at the wider one, every pair read below 2.

</details>

{{ layer(n=3, type="Estimate", id="assumption-prevalence") }}For the shared assumption the model draws start-time graphs in which each component needs each other one with a fixed probability. None matches its own pods, so none is a cycle of one, and the projects of [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) ship that exclusion by default. At a probability of 0.2, a full failure strands something in 0.1224 of graphs of three components and in 0.5551 of six. Of the graphs that strand, 0.0703 of the three-component ones have no pair that needs each other, and 0.1792 of the six-component ones. At 0.35 the shares are 0.0640 and 0.0763.

{{ layer(n=3, type="Estimate", id="order-prevalence") }}For the shared order the model draws random fact graphs the way the check of Proposition 36 did, 3,000 of them with up to eight facts, and keeps every order that needs more than the contract's two passes. Of those, every pair of webhooks, in the order it inherits, needs at most two passes in 0.8637 of orders of three webhooks, 0.9470 of four and 0.9788 of five. Every proper subset passes in 0.8637, 0.2848 and 0.0629, so as sets grow some triple usually shows the failure while a pair almost never does.

{{ layer(n=3, type="Estimate", id="order-prevalence-defaults") }}Those draws gave every webhook the opt-in the contract's repair needs. [The Second Pass Is the Last](@/blog/2026-11-29/index.md) found that ten of thirteen widely installed projects keep the default reinvocation policy, Never, so their webhooks run once. So the model draws again with each webhook keeping it at that rate and simulates every admission. Failures become far commoner and far easier to see. This second sample is a thousand graphs, simulated admission by admission where the first was counted over orders, so its opted-in baseline differs a little from the figures above: every pair passes in 0.8311 of failing cases among three webhooks and 0.9503 among four, against 0.8637 and 0.9470. With the default kept, failing cases among three rise from 675 to 3,637, and the share that every pair passes falls to 0.2117. Among four they rise from 4,587 to 17,209, and the share falls to 0.3139.

<div style="margin:1.5em 0;">
<canvas id="chart-pairwise-misses" role="img" aria-label="Share of failing random systems that a check of every pair passes, against the number of mechanisms. Order, random fact graphs: 3: 0.8637, 4: 0.9470, 5: 0.9788. Signal, couplings within 0.8, reversed loops with every pair below 2: 3: 0.6532, 4: 0.7068, 5: 0.7032. Assumption, start-time graphs at probability 0.2 with no self-matching: 3: 0.0703, 4: 0.1176, 5: 0.1580, 6: 0.1792." style="width:100%;height:300px;display:block;"></canvas>
<figcaption>How often a failure is one no pair shows, in random systems. Failing webhook orders almost always pass every pairwise check, because a chain of depth two needs three webhooks. Reversed loops never show a reversal in any pair, so for the signal every pair passes in all of them. The line shows the stricter share in which every pair also reads below a relative gain of 2. Start-time cycles are the most forgiving: most contain two components that need each other, which a pairwise check finds.</figcaption>
<script>
(function(){var S={"id":"chart-pairwise-misses","h":300,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[3.0,0.8637],[4.0,0.947],[5.0,0.9788]],"c":"a","w":2,"mk":3},{"t":"line","pts":[[3.0,0.6532],[4.0,0.7068],[5.0,0.7032]],"c":"b","w":2,"mk":3},{"t":"line","pts":[[3.0,0.0703],[4.0,0.1176],[5.0,0.158],[6.0,0.1792]],"c":"c","w":2,"mk":3},{"t":"txt","x":5.0,"y":0.9788,"s":"order: every pair needs 2 passes or fewer","n":"order","al":"right","bl":"bottom","dx":-6,"dy":-8,"c":"a","b":true},{"t":"txt","x":5.0,"y":0.7032,"s":"signal: no pair reversed, every pair below 2","n":"signal","al":"right","bl":"top","dx":-6,"dy":8,"c":"b","b":true},{"t":"txt","x":6.0,"y":0.1792,"s":"assumption: no pair needs each other","n":"assumption","al":"right","bl":"bottom","dx":-6,"dy":-8,"c":"c","b":true}],"X":{"lo":2.7,"hi":6.3,"ticks":[[3,"3"],[4,"4"],[5,"5"],[6,"6"]],"title":"mechanisms in the set","ntitle":"mechanisms"},"Y":{"lo":0,"hi":1.12,"ticks":[[0,"0%"],[0.25,"25%"],[0.5,"50%"],[0.75,"75%"],[1.0,"100%"]],"title":"share of failing systems whose every pair looks safe","ntitle":"pairs look safe"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="prevalence-reading") }}The three seams differ, and the difference has a reason in each case. The order seam is the one a pairwise review handles worst. A chain of depth two needs three webhooks before it exists, and most failures the contract allows are such chains. The signal seam hides its reversals from pairs completely whenever the couplings are weaker than the loops. The assumption seam is the most forgiving, because two components that need each other are the commonest cycle, and a pair finds them.

{{ layer(n=2, type="Fit", id="defaults-reading") }}The defaults move the order seam toward pairs, for a reason [The Second Pass Is the Last](@/blog/2026-11-29/index.md) proved. A dependent that runs once and stands before its enabler fails with that enabler alone, a failure of size two, and at the survey's rate most failures are of that kind. A pairwise review of a cluster at its defaults therefore finds most of its order failures. It still misses a fifth to a third of them, and it finds the rest only by testing the pair in the order and with the policies the cluster actually has.

{{ layer(n=2, type="Fit", id="prevalence-limits") }}The draws make no claim about real clusters. Uniform couplings and independent edges are model choices, and a cluster's actual graph is the one its configuration records. What the draws show is narrower and still useful. For two of the three seams the failure a pairwise check misses is common in the model, and for the order seam it is nearly every failure. That matches what the testing literature found for faults in general, where most failures need few conditions{{ cite(ref="13", title="Kuhn, D.R., Wallace, D.R. & Gallo, A.M. (2004). Software Fault Interactions and Implications for Software Testing, IEEE Transactions on Software Engineering 30(6), 418-421") }}, with one difference: for the order seam, few means three, one more than a pair.

## A Whole-System Test for Each Seam

{{ layer(n=1, type="Bound", id="whole-system-tests") }}Each seam has a test that reads the whole system and decides the seam's law, and each is the law of the part that owns the seam, read as a computation:

- Signal: the determinant and the relative gain array of the full gain matrix of the loops that share outputs, each loop's gain scaled to one, one inversion of an n by n matrix. A failure here is decisive. A pass is necessary for a stable whole without being sufficient, since steady-state gains do not see the loops' dynamics.
- Time scale: the rounds a surge needs and the headroom that covers them, {% katex() %}R(\tau_{\text{pod}} + \tau_{\text{node}}){% end %} and {% katex() %}n_0(g^c - 1){% end %}, arithmetic on the surge and the running pods.
- State: the backlog {% katex() %}B{% end %} against {% katex() %}T_{\min} + T_h{% end %}, {% katex() %}\bar{T} + T_h{% end %} and {% katex() %}\bar{T} + 2T_h{% end %}. These are the necessary conditions for a second wave, a storm under any order of service and a storm in the idealized queue. They use the history the watch cache actually keeps, and one simulation of the whole queue, with its wait limit, finds where the storm starts.
- Assumption: the strongly connected components of the start-time graph, in time linear in its components and edges, and for each webhook whether its rules reject its own pods.
- Order: the order the current API server uses, built-in plugins, then mutating policies, then webhooks by configuration name. On that order the test runs Proposition 36 on the facts the webhooks write. It adds the match-link condition of Proposition 29 in [The Second Pass Is the Last](@/blog/2026-11-29/index.md), and a search for webhooks that undo each other's writes. Each takes time linear in the facts and prerequisites.

{{ layer(n=1, type="Bound", id="whole-system-tests-cost") }}The strongly connected components are Tarjan's linear-time algorithm{{ cite(ref="11", title="Tarjan, R.E. (1972). Depth-first search and linear graph algorithms, SIAM Journal on Computing 1(2), 146-160") }}. Recovery stops exactly at the cyclic components and what depends on them, by Proposition 22 of [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md). Proposition 36's rank is a longest-path computation over an acyclic graph of facts. The state seam's onset is the one place a simulation is needed, and [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) ran it on the whole queue, with no pairing of clients, and everything else is arithmetic.

{{ layer(n=2, type="Fit", id="cost-against-pairs") }}A pairwise review of n mechanisms runs {% katex() %}n(n-1)/2{% end %} checks and misses every interaction of size three or more. A review of every subset runs {% katex() %}2^n{% end %} and misses nothing, at a cost no one pays for a dozen mechanisms, let alone fifty. The whole-system tests run once per seam. They do not sample combinations, because they read the structure that makes a combination fail: the rank of a matrix, the cycles of a graph, the inversions on a path. Their cost grows with the size of that description, whatever the number of combinations. The matrix inversion grows with the cube of the number of loops, the graph and fact tests with their edges, and the state test is one simulation of one queue.

{{ layer(n=2, type="Fit", id="cost-for-a-dozen") }}The arithmetic is worth doing once for a control plane of ordinary size. Twelve mechanisms have 66 pairs, 220 triples and 4,096 subsets. A review that stood every triple up together would take more than three times the work of the pairwise one. It would still miss every seam of size four, which Proposition 35 says exists. The five whole-system tests read one description of the twelve, written once and kept with the configuration it describes.

<span id="def-20"></span>
<details>
<summary>Definition 20 (Test Region): each way of reviewing n mechanisms, placed by the checks it runs and the sizes of interaction it can find</summary>

**Definition 20** (Test Region). *For a system of n mechanisms and a seam, the test region is the set of pairs (checks run, largest size of interaction found) that the available reviews achieve. A review is on the frontier when no other review finds interactions of at least the same size with fewer checks.*

</details>

{{ layer(n=2, type="Fit", id="frontier") }}For the assumption, the order and the state the frontier has one point. On a complete description their whole-system test runs one check per seam and catches a failure of any subset, so it dominates every {% katex() %}t{% end %}-wise review, the pairwise one included. For the signal it does not. Its whole-system test answers for the whole set, a pairwise review can find a failing pair inside a whole that passes, and only the co-NP-complete question covers both. A {% katex() %}t{% end %}-wise review is on the frontier only for a seam that has no whole-system test, and for the signal's subsets, where it buys the sizes up to {% katex() %}t{% end %} for {% katex() %}\binom{n}{t}{% end %} checks, the general case in software, with a literature of its own.

{{ layer(n=1, type="Bound", id="kuhn") }}Kuhn and two coauthors studied that general case empirically. Their data showed "that software failures in a variety of domains were caused by combinations of relatively few conditions". They drew the consequence for testing: if every fault needs at most n parameters to trigger, an n of their own and not this post's, then "testing all n-tuples of parameters is effectively equivalent to exhaustive testing for variables with a small set of discrete values"{{ cite(ref="13", title="Kuhn, D.R., Wallace, D.R. & Gallo, A.M. (2004). Software Fault Interactions and Implications for Software Testing, IEEE Transactions on Software Engineering 30(6), 418-421") }}. Proposition 35 shows why that bound cannot be assumed for the seams here: for each of the three there is no largest size. Structure saves them, and a small size does not.

### What a Verdict Proves

{{ layer(n=2, type="Fit", id="verdict-question") }}Each test reads a description, and writing the description is the expensive part. A real one is incomplete. Nothing records a start-time need through cluster DNS. A webhook's owners list the fields it writes but not every field it reads, and a coupling between two loops is known only where someone measured it. So the useful question about a verdict is which way an omission can move it.

<span id="prop-40"></span>
<details>
<summary>Proposition 39 (Omissions Err Toward Passing, Except for the Signal): on a description that leaves things out, a failing verdict of the assumption, order or state test holds for the whole system, while the signal test can err either way</summary>

**Proposition 39** (Omissions Err Toward Passing, Except for the Signal). *(a) Let a description of a system omit some start-time needs, some prerequisites of facts, or some informers. Then the components the assumption test finds stranded, the passes the order test computes for any order, and the summed list work the state test compares with {% katex() %}\kappa(\bar{T} + T_h){% end %} are each no larger than on the complete description. A failing verdict on the incomplete description is a failing verdict on the whole system, and a passing verdict is not a passing one.*

*(b) The signal test has no such direction. Omitting one coupling can turn a failing system into a passing one, and a passing system into a failing one.*

*Proof.* (a) A component is stranded when a path of needs leads from it into a cycle, by Proposition 22 of [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md). Every path and cycle of the incomplete graph is one of the complete graph, so its stranded set is a subset. For the order, take the facts in an order compatible with their prerequisites. Each rank of Proposition 36 is a maximum over a fact's prerequisites. Omitting prerequisites shrinks the set it is taken over, and by induction every remaining term is no larger, so every rank and the passes are no larger. The list work is a sum of nonnegative costs over the informers recorded. (b) Three symmetric loops with couplings of minus one half are singular and fail. With one coupling left out the determinant is 0.375 and every relative gain is positive. Take instead loop one coupled to the other two at minus 0.8, loop two to loop one at minus 0.8, and loop three to loop one at minus 0.8 and to loop two at plus 0.8. Its determinant is 0.232 and its relative gains are 4.31, 1.55 and 1.55, so it passes. Leave out the plus 0.8 and the determinant falls to minus 0.28, with every relative gain negative.

</details>

{{ layer(n=3, type="Estimate", id="verdict-numbers") }}The model measures how often an omission moves a verdict, by dropping parts of random descriptions as an inventory that missed them would. For the assumption and the order an omission hides failures and never invents one.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="verdict-numbers-full") }}In graphs of 30 components with one need each on average, dropping 5% of the needs hides the cycle in 6.9% of the graphs that have one. Dropping 20% hides it in 34.9%. In a graph of 1,000 components with 1.5 needs each, dropping a fifth of the needs reports 265 components stranded where 567 are. Among webhook orders that need more than two passes, dropping a tenth of the prerequisites makes 15.6% look convergent, and dropping three tenths makes 44.8%. Across every draw for the assumption and the order, no omission produced a failing verdict for a system that passes.

</details>

{{ layer(n=3, type="Estimate", id="verdict-signal") }}The signal errs both ways. For three loops with couplings drawn within 0.8, leaving out one coupling makes 85.5% of the failing systems pass and 0.08% of the passing systems fail. At five loops the shares are 23.3% and 1.44%.

{{ layer(n=2, type="Fit", id="verdict-reading") }}So three of the tests can be run on the description an operator has. Every failure the assumption and order tests report is real, and a failing state test says only that the storm's necessary condition holds. Their passes are only as good as the inventory, and near a transition they are worst. A graph near the critical density of needs loses more than half of its stranded core with a fifth of its needs missing. The signal test has no safe side. Leaving a coupling out is a guess that it is zero. A guess of zero can both hide a failing system and invent a failing one, so the signal's verdict needs every coupling measured. The state test is safe in the same direction as the assumption and the order, and it is also a necessary condition only. With 2,000 informers its ratio exceeds one at a list cost of 37.5, while in the queue with its wait limit a sudden trigger sustains a storm from 113, and every trigger from 114. Between the two it reports a storm that the queue does not sustain, and the simulation of the whole queue is what decides.

## Reading the Seams in a Cluster

{{ layer(n=2, type="Fit", id="reading-signal") }}Each test reads a description the cluster already holds. The signal's gain matrix comes from which autoscalers act on which resource of which workload, and from the elasticities [Two Setpoints for One Number](@/blog/2026-11-01/index.md) named. A shared metric has an elasticity of one, a split one couples through garbage collection, and a custom metric through the service rate's response to its CPU request. A loop whose relative gain is singular or negative in the full matrix is a pairing that no tuning fixes.

{{ layer(n=2, type="Fit", id="reading-assumption") }}The start-time graph comes from each webhook configuration's rules and selectors, matched against the pods of every other component, plus the add-ons each webhook needs, which only its owners can say. Its strongly connected components are the cycles, and a webhook whose rules reject its own pods is a rejection edge, which [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) showed binds at the first drain. That part found three more kinds of node the graph needs. The parameter objects of an in-process policy are components that exist only once their creator has run. Every node's Lease is a request that a webhook matching the node-lease namespace must admit. A reconciler that re-creates webhook configurations decides whether an out-of-band repair can hold at all.

{{ layer(n=2, type="Fit", id="reading-order") }}The order comes from the names of the mutating configurations, sorted. The mutating policies come ahead of every webhook and the built-in plugins ahead of both, as [The Second Pass Is the Last](@/blog/2026-11-29/index.md) found. The facts come from what each webhook writes and reads. Some names are not chosen for the cluster at all: an installer that names its configuration after the release puts the order in the hands of whoever typed the release name. The test is cheap enough to run on every change to a webhook configuration, and it should be. A configuration added with a name that sorts early changes the order for every pod it matches. The second admission of [The Second Pass Is the Last](@/blog/2026-11-29/index.md) checks the result on a real pod.

{{ layer(n=1, type="Bound", id="reading-order-static") }}A current feature adds one more input. Since Kubernetes 1.37 a beta feature, on by default, lets an operator load webhook configurations from files on disk at startup. By default those mutating webhooks run before every webhook configured through the API, in what their design document calls "the behavior shipped in 1.36/1.37". The same document proposes, for the next release, a setting that runs them last or sorts them in by name. It is frank about why order needs configuring at all: "Ordering dependencies are not recommended, but are enabled and supported by existing REST-based behavior"{{ cite(ref="14", title="The Kubernetes Authors (2026). KEP-5793: Manifest Based Admission Control Config") }}.

{{ layer(n=2, type="Fit", id="reading-order-inputs") }}The order test's description of a cluster therefore has four parts. It needs the sorted names, the layer each configuration comes from, the reinvocation policy of each webhook, and the facts each writes and reads. The survey of [The Second Pass Is the Last](@/blog/2026-11-29/index.md) showed the third is the one most often left at its default. The audit below shows it decides whether a rename can repair anything.

{{ layer(n=2, type="Fit", id="reading-time-and-state") }}The time-scale and state tests need numbers the cluster measures. The first needs pod and node dead times, the growth factor the pod autoscaler allows and the largest surge the service has seen. The second needs the number of informers per resource and the server work of a list. It also needs the history the watch cache actually keeps, which its event rate sets and the documentation leaves unstated, and whether bookmarks are sent and a resource has a watch cache at all, since each changes which lists the informers make, and neither test needs a pair.

{{ layer(n=2, type="Fit", id="reading-state-current") }}Two findings of [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) make the state test concrete on a current server. A list's cost is its seats times its execution time, and a list from the watch cache takes at most ten seats. The test therefore needs only the execution time per list, which the server already reports, and the priority level each informer's requests land in. And a restart of every server forces every informer, as does a rolling restart of three servers a few minutes apart whose informers return to the server they used. The trigger the test must assume is the cluster's next upgrade as well as its next outage.

## The Binding Constraint Moves With Scale

{{ layer(n=2, type="Fit", id="scale-question") }}A whole-system test reads one cluster at one size. [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) each found that its seam has a scale variable of its own, and that the seam changes character abruptly as that variable crosses a value. Read together, the transitions say which seam binds first as a cluster grows.

{{ layer(n=2, type="Fit", id="scale-signal-time") }}A shared signal's variable is the tail of per-pod usage. As usage grows burstier, [Two Setpoints for One Number](@/blog/2026-11-01/index.md) found, a 50% target drifts up, rests, drifts down and rests again, the later turns only for many pods whose spikes nothing clips. A shared time scale's variable is the tail of surge sizes. [Headroom Bought by the Round](@/blog/2026-11-08/index.md) found that the average capacity a surge leaves short stops having a finite value once that tail is heavy enough, while the average time to capacity stays finite.

{{ layer(n=2, type="Fit", id="scale-state-assumption-order") }}Shared state's variable is the backlog a full trigger builds, which grows with the informers and the size of what they list. [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) found a step in it, which a heavy tail of collection sizes turns into a probability. A shared assumption's variable is the density of start-time needs, and [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) found a giant stranded core at a critical density that hubs push toward zero. A shared order's variable is the length of the chains objects pass through. [The Second Pass Is the Last](@/blog/2026-11-29/index.md) found the share of orders the contract's two passes converge falling faster than exponentially in it.

{{ layer(n=2, type="Fit", id="scale-sequence") }}Only one of these variables grows with the number of nodes, the backlog, because some informers come with nodes. A cluster's size therefore predicts little of the rest. A cluster can double its nodes and move no other variable, while each mutating webhook it installs both lengthens its chains and adds start-time needs, moving two variables at once. [The Constraint Sequence Framework](@/blog/2025-12-27/index.md), which orders constraints by which binds first so that work goes to the one limiting the system now, orders the seams by what they need to bind. The scale variables order them by what growth brings them closer. The binding constraint is whichever seam's variable is nearest its transition, and that moves as the cluster changes, however long it has run.

### The Ratio Each Seam Reads

{{ layer(n=2, type="Fit", id="ratio-question") }}"Nearest its transition" needs a common measure, because the five variables are counted in different units: a target, a number of rounds, seconds of backlog, needs per component, passes. Each seam's law already compares what the composite asks of the shared thing with what the contracts give it. Written as a quotient, that comparison is a pure number that exceeds one where the seam binds.

<span id="def-21"></span>
<details>
<summary>Definition 21 (Seam Ratio): what the composite asks of a shared thing over what the contracts give it, a number that exceeds one where the seam binds</summary>

**Definition 21** (Seam Ratio). *For each seam, its ratio {% katex() %}\Pi{% end %} is:*

{% katex(block=true) %}
\Pi_S = \max\!\left(\frac{v}{(1+\text{tol}_{\uparrow})\,u_h},\ \frac{(1-\text{tol}_{\downarrow})\,u_h}{v}\right), \qquad \Pi_T = \frac{R}{c+1}, \qquad \Pi_B = \frac{\sum_i \omega_i}{\kappa\,(\bar{T} + T_h)}
{% end %}

{% katex(block=true) %}
\Pi_A = \lambda_{\max}(\mathcal{N}), \qquad \Pi_O = \frac{1 + \max_f \rho(f)}{P}
{% end %}

*where:*
- *{% katex() %}\Pi_S{% end %} is how far the horizontal target lies outside the rest band of Proposition 3 on a steady load, with the updater's tolerance {% katex() %}\delta_v = 0{% end %}, the band a running pair reaches,*
- *{% katex() %}\Pi_T{% end %} is the rounds {% katex() %}R{% end %} a surge needs over {% katex() %}c + 1{% end %}, where {% katex() %}c{% end %} is the rounds its headroom covers and the one is the node wait that even the separated pair pays,*
- *{% katex() %}\Pi_B{% end %} is the forced list work over what the server can do while a watch and the history last, the condition of Proposition 21,*
- *{% katex() %}\Pi_A{% end %} is the spectral radius of {% katex() %}\mathcal{N}{% end %}, the matrix of the start-time graph's needs, one where a component needs another and zero elsewhere. It detects a cycle that exists, and Proposition 25's ratio gives the margin of a graph that has none.*
- *{% katex() %}\Pi_O{% end %} is the passes the order needs, by Proposition 36, over the passes the contract allows.*

*A seam binds when its ratio exceeds one. The assumption binds when its ratio reaches one, since a single cycle has a radius of exactly one.*

</details>

{{ layer(n=1, type="Bound", id="radius-reading") }}The assumption's ratio carries more than the existence of a cycle. The spectral radius of a graph's adjacency matrix is zero when the graph has no cycle. Each strongly connected core that is a simple loop has a radius of exactly one. Adding any edge inside a core raises its radius above one, since the radius of an irreducible nonnegative matrix grows strictly with every entry. So a radius of one says every cycle is a simple loop sharing no component with another, broken by relaxing any one of its needs. The radius is a step at the transition, with no values between zero and one. It says whether a graph has crossed, and Proposition 25's ratio says how near a graph that has not is. A finite graph below the point where the giant core appears can already read one, from a few short loops the draw happens to contain. The radius also reads cycles and not their reach. A loop of two reads exactly one whether it strands only its members or, like Kyverno and Consul at their defaults, twelve of fifteen components. How many a cycle strands is the set of components with a path into it. A radius above one says cycles interlock, and choosing which needs to relax becomes the problem the relaxation controller of [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) solved greedily. Leaving needs out of the description can only lower the radius, which grows with every entry of the matrix, so an incomplete description errs as Proposition 39 says.

{{ layer(n=2, type="Fit", id="ratio-scope") }}Two of the ratios read only the main case of their seam. The signal's reads the shared metric of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), and not the split pairing's coupling through the heap or a custom metric's through the service rate, which the full relative gain array of [A Whole-System Test for Each Seam](#a-whole-system-test-for-each-seam) reads. The order's reads value links among webhooks that opt in. A match link, a webhook that runs once and a pair that undoes each other's writes need the order test's other checks, and a ratio below one says nothing about them.

{{ layer(n=2, type="Fit", id="ratio-not-commensurable") }}The five ratios share one meaning, which side of one a seam stands on, and nothing more. Their sizes do not compare across seams. A signal ratio of 1.6 and a time ratio of 4 cannot be ranked, because one is a quotient of setpoints and the other of rounds. The state's ratio is a necessary condition, and the simulated onset sits at about three times the list cost where it reaches one. The assumption's is a step with no values between zero and one. Ranking seams by their ratios is therefore only a heuristic for urgency, and [A Supervisor for the Whole](#a-supervisor-for-the-whole) below shows where it fails.

{{ layer(n=3, type="Estimate", id="ratio-numbers") }}The specimens place each seam on that scale.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="ratio-numbers-full") }}A 50% target reads 1.581 and the band's 0.8 reads 0.988. A thirtyfold surge with no headroom reads 4.0, and 112 free slots bring it to one. The specimen's server reads 2.667, and exactly one at 750 informers. The webhook chain reads 1.5 in the order its names give and 0.5 renamed, and the surveyed defaults read one, falling to zero once Kyverno fails open, admitting requests unchecked while it is down.

</details>

<div style="margin:1.5em 0;">
<canvas id="chart-seam-ratios" role="img" aria-label="Seam ratios of the specimens, one row per seam, binding right of the dashed line at one (the assumption on it too). Shared signal: horizontal CPU target: target 0.3: 2.635, 0.5: 1.581, 0.7: 1.129, 0.8: 0.988, 0.9: 0.931. Fix from 1.581 to 0.988. Shared time scale: free slots for a thirtyfold surge: no free slots: 4.0, 16: 2.0, 48: 1.333, 112 slots: 1.0. Fix from 4.0 to 1.0. Shared state: informers and the cost of one list: 2,000 at cost 120: 3.2, 2,000 at 100: 2.667, 750 at 100: 1.0. Fix from 2.667 to 1.0. Shared order: the names of the webhook configurations: as named: 1.5, renamed: 0.5. Fix from 1.5 to 0.5. Shared assumption: start-time cycles, binding at one: shipped defaults: 1.0, Kyverno fails open: 0. Fix from 1.0 to 0." style="width:100%;height:360px;display:block;"></canvas>
<figcaption>Each seam binds on its specimen, and one setting brings it back to the line. Each row is one seam and each point a setting of the specimen this series has followed, placed at the seam's ratio: what the composite asks of the shared thing over what the contracts give it. Right of the dashed line the seam binds. The assumption binds on the line as well, since a single start-time cycle has a radius of exactly one. A dashed connector joins each specimen's setting to its fix. Read each row separately: the rows share the line at one, and the scales differ from row to row.</figcaption>
<script>
(function(){var S={"id":"chart-seam-ratios","h":360,"ml":[10,12],"mr":[14,16],"mt":24,"mb":42,"X":{"lo":0,"hi":4.4,"ticks":[[0,"0"],[1,"1"],[2,"2"],[3,"3"],[4,"4"]],"title":"seam ratio: what the composite asks over what the contracts give","ntitle":"seam ratio"},"Y":{"lo":0.35,"hi":5.95,"ticks":[],"title":"","ntitle":""},"els":[{"t":"rect","x0":1.0,"x1":4.4,"y0":0.35,"y1":5.95,"c":"a","al":0.06},{"t":"vline","x":1.0,"c":"g","dash":true},{"t":"txt","x":0.97,"y":5.95,"s":"rests","n":"rests","al":"right","bl":"top","dy":4,"c":"c","b":true},{"t":"txt","x":1.03,"y":5.95,"s":"binds","n":"binds","al":"left","bl":"top","dy":4,"c":"a","b":true},{"t":"txt","x":0,"y":5.42,"s":"Shared signal: horizontal CPU target","n":"Signal: CPU target","al":"left","bl":"bottom","c":"ink","b":true},{"t":"line","pts":[[1.581,5],[0.988,5]],"c":"g","w":1,"dash":true},{"t":"pt","x":2.635,"y":5,"r":5,"c":"a"},{"t":"txt","x":2.635,"y":5,"s":"target 0.3","n":"0.3","al":"center","bl":"bottom","dy":-8,"c":"sub"},{"t":"pt","x":1.581,"y":5,"r":5,"c":"a"},{"t":"txt","x":1.581,"y":5,"s":"0.5","n":"0.5","al":"center","bl":"bottom","dy":-8,"c":"sub"},{"t":"pt","x":1.129,"y":5,"r":5,"c":"a"},{"t":"txt","x":1.129,"y":5,"s":"0.7","n":"0.7","al":"left","bl":"bottom","dy":-8,"c":"sub","dx":2},{"t":"pt","x":0.988,"y":5,"r":5,"c":"c"},{"t":"txt","x":0.988,"y":5,"s":"0.8","n":"0.8","al":"center","bl":"top","dy":8,"c":"sub"},{"t":"pt","x":0.931,"y":5,"r":5,"c":"c"},{"t":"txt","x":0.931,"y":5,"s":"0.9","n":"0.9","al":"right","bl":"bottom","dy":-8,"c":"sub","dx":-2},{"t":"txt","x":0,"y":4.42,"s":"Shared time scale: free slots for a thirtyfold surge","n":"Time: free slots","al":"left","bl":"bottom","c":"ink","b":true},{"t":"line","pts":[[4.0,4],[1.0,4]],"c":"g","w":1,"dash":true},{"t":"pt","x":4.0,"y":4,"r":5,"c":"a"},{"t":"txt","x":4.0,"y":4,"s":"no free slots","n":"none","al":"center","bl":"bottom","dy":-8,"c":"sub"},{"t":"pt","x":2.0,"y":4,"r":5,"c":"a"},{"t":"txt","x":2.0,"y":4,"s":"16","n":"16","al":"center","bl":"bottom","dy":-8,"c":"sub"},{"t":"pt","x":1.333,"y":4,"r":5,"c":"a"},{"t":"txt","x":1.333,"y":4,"s":"48","n":"48","al":"center","bl":"bottom","dy":-8,"c":"sub"},{"t":"pt","x":1.0,"y":4,"r":5,"c":"c"},{"t":"txt","x":1.0,"y":4,"s":"112 slots","n":"112","al":"center","bl":"top","dy":8,"c":"sub"},{"t":"txt","x":0,"y":3.42,"s":"Shared state: informers and the cost of one list","n":"State: informers, list cost","al":"left","bl":"bottom","c":"ink","b":true},{"t":"line","pts":[[2.667,3],[1.0,3]],"c":"g","w":1,"dash":true},{"t":"pt","x":3.2,"y":3,"r":5,"c":"a"},{"t":"txt","x":3.2,"y":3,"s":"2,000 at cost 120","n":"cost 120","al":"center","bl":"bottom","dy":-8,"c":"sub"},{"t":"pt","x":2.667,"y":3,"r":5,"c":"a"},{"t":"txt","x":2.667,"y":3,"s":"2,000 at 100","n":"cost 100","al":"center","bl":"top","dy":8,"c":"sub"},{"t":"pt","x":1.0,"y":3,"r":5,"c":"c"},{"t":"txt","x":1.0,"y":3,"s":"750 at 100","n":"750 inf.","al":"center","bl":"top","dy":8,"c":"sub"},{"t":"txt","x":0,"y":2.42,"s":"Shared order: the names of the webhook configurations","n":"Order: webhook names","al":"left","bl":"bottom","c":"ink","b":true},{"t":"line","pts":[[1.5,2],[0.5,2]],"c":"g","w":1,"dash":true},{"t":"pt","x":1.5,"y":2,"r":5,"c":"a"},{"t":"txt","x":1.5,"y":2,"s":"as named","n":"as named","al":"center","bl":"bottom","dy":-8,"c":"sub"},{"t":"pt","x":0.5,"y":2,"r":5,"c":"c"},{"t":"txt","x":0.5,"y":2,"s":"renamed","n":"renamed","al":"center","bl":"bottom","dy":-8,"c":"sub"},{"t":"txt","x":0,"y":1.42,"s":"Shared assumption: start-time cycles, binding at one","n":"Assumption (binds at 1)","al":"left","bl":"bottom","c":"ink","b":true},{"t":"line","pts":[[1.0,1],[0.0,1]],"c":"g","w":1,"dash":true},{"t":"pt","x":1.0,"y":1,"r":5,"c":"a"},{"t":"txt","x":1.0,"y":1,"s":"shipped defaults","n":"defaults","al":"center","bl":"top","dy":8,"c":"sub"},{"t":"pt","x":0.0,"y":1,"r":5,"c":"c"},{"t":"txt","x":0.0,"y":1,"s":"Kyverno fails open","n":"fails open","al":"left","bl":"bottom","dy":-8,"c":"sub"}]};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=3, type="Estimate", id="radius-numbers") }}On one random draw of 1,000 components for each setting the radius tracks Proposition 25.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="radius-numbers-full") }}With degrees independent it stays at 1.000 up to one need per component, where 13 components are stranded, and reads 1.065 at 1.2 needs, where 179 are. At 2.0 needs it reads 1.922 against a mean product of degrees over the mean degree of 1.967, with 761 stranded. With hubs, Pareto weights of exponent 1.8, it reads 1.599 at half a need per component, with 113 stranded. Well above the critical density the radius approaches Proposition 25's ratio, and near it the finite graph reads lower. It is read off the graph a cluster has, whatever distribution of degrees it came from.

</details>

{{ layer(n=2, type="Fit", id="ratio-scaling") }}Each ratio divides quantities measured in the same units, so each depends on scale only through what it counts. The signal ratio reads targets and tolerances. The time ratio reads a surge's multiple and the headroom as a share of the workload. The order ratio reads facts and an order, and the assumption ratio a graph that grows with the projects installed. The state ratio sums over informers, and some of them come with nodes: a kubelet on each, and an agent on each for every DaemonSet that watches. That part grows in proportion to the nodes, and as their square when each of those informers lists objects that also grow with the cluster. The controllers' informers do not grow with the nodes at all.

{{ layer(n=3, type="Estimate", id="tenth-numbers") }}A test cluster at a tenth of the scale shows the split.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="tenth-numbers-full") }}The pair at a 50% target doubles its replicas every 103.0 hours from ten replicas and every 104.0 from one. A thirtyfold surge takes 1,200 seconds at 160 pods and at 16, and 990 at both with one free slot per running pod. Sixteen free slots cover one round for 16 pods, 990 seconds, and none for 160, 1,200 seconds. Headroom bought in slots covers a round at the small scale and none at the large one. After a full trigger at a list cost of 120, 2,000 informers complete 2,998 lists an hour in hours two to four, a storm. Two hundred informers on the same server complete none. On a tenth of the capacity they complete 300 an hour, a tenth of the same storm at the same ratio of 3.2. Informers whose lists shrink with the cluster need a hundredth of the capacity, and then complete 298.

</details>

{{ layer(n=2, type="Fit", id="tenth-reading") }}A test at a small scale keeps a seam's verdict when it keeps that seam's ratio, since each seam's law reads the ratio and nothing else. For four seams that means keeping the mechanisms and their proportions: the same targets and tolerances, the same graph and order, headroom as a share of the workload. For the shared state it means scaling the server's capacity with the informers, by the scale or its square. The alternative is keeping the heaviest informers, whose sum sets the size of Proposition 37, a floor on what can storm. A test that shrinks the cluster and keeps the server keeps every seam except the one growth moves.

{{ layer(n=2, type="Fit", id="growth-binds-state") }}The same split says which seam growth alone brings to its threshold. With the four other ratios held below one, the state's is the only one that rises with the nodes. If every informer came with a node, it would reach one when the cluster grows by a factor of {% katex() %}1/\Pi_B{% end %}, and at {% katex() %}1/\sqrt{\Pi_B}{% end %} when lists grow with the cluster. The informers that do not come with nodes put the threshold later, by the share of the work they carry. The other four move with what a cluster installs and how it is configured, so an audit repeats their tests on every change and the state's on every growth.

### Small Scale, Checked

{{ layer(n=2, type="Fit", id="small-scale-and-order") }}Kivi's small-scale hypothesis is about how many objects a failure needs. The size of Definition 19 is about how many mechanisms it needs, and the two agree for four of the five seams here. A start-time cycle shows at its own size, an order chain of depth two at three webhooks, and a coupled set of loops at the set's size. A surge that waits for nodes needs one deployment and the node group under it, with any headroom held in the same proportion to the pods. Each fails in a small setup when the setup contains the mechanisms that make the seam.

{{ layer(n=2, type="Fit", id="state-breaks-small-scale") }}The shared state is the exception, and the reason is arithmetic. Its law compares the backlog {% katex() %}B = N_I\,\omega/\kappa{% end %} with the history, so it is counted in clients: 601 informers before the specimen's second wave can start. A smaller cluster talking to the same server never shows it. A small model shows it only if it shrinks the server's capacity with the number of clients and keeps the ratio. The reported case in [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) is that difference at work: a test cluster passed, and the clusters past a certain size failed. For this seam, verification at small scale has to preserve the backlog, whatever happens to the counts.

{{ layer(n=2, type="Fit", id="what-differs-from-checking") }}The approaches complement each other. Sieve and Kivi treat controllers as code and explore the states it can reach, which finds failures no contract describes. This series treats mechanisms as their documented contracts and asks which seam two of them share, which gives a closed form wherever the seam has one. A closed form says where to look and what scale a check must keep. Exploration then confirms the failure in code that the contracts only describe.

{{ layer(n=2, type="Fit", id="project-moves-to-whole") }}The project itself has begun to treat one seam as a property of the whole. The manifest-based configuration's design document accepts that operators rely on the order of mutating webhooks, and gives them a setting to keep it when they move a webhook between layers{{ cite(ref="14", title="The Kubernetes Authors (2026). KEP-5793: Manifest Based Admission Control Config") }}. That setting is an input to the order test of this post, written down by the operator who chose it. A cluster that records it, with the reinvocation policies and the facts, has the description the whole-system test needs.

## What the Formal Models Leave Out

{{ layer(n=2, type="Fit", id="memory-per-seam") }}Each seam also carries a memory its formal model leaves out, the hidden memory of Definition 5. A shared signal remembers through the recommender's histogram, and a shared time scale through the scale-down windows and the hazard of the gaps between surges. Shared state remembers through the clients' backoff, a shared assumption through where replicas were placed, and a shared order through each webhook's last call and the history of the configurations' names. In every case two clusters that look the same to every dashboard can be in different places on the way to a transition.

{{ layer(n=2, type="Fit", id="history-per-seam") }}Definition 5's history statistic makes that memory a quantity. Each part named the statistic its seam needs and what the statistic moves. The last column decides whether the memory can hold a system on one side of its transition: a statistic that is erased faster than the seam's cycle cannot.

| Seam | History statistic | What it moves | How long it lasts |
|---|---|---|---|
| A shared signal | the histogram's remembered weight | when the next step comes, and where the pair rests inside the band | a half-life of 24 hours |
| A shared time scale | the time since the last surge ended | how many rounds of the next surge the leftover nodes cover | the memory of the two windows, 900 seconds by default |
| A shared state | the backoff state a run of rejections starts in | the mean-field fold of the onset, 108.1 with fresh backoffs against 98.9 with backoffs at their cap, against a simulated onset of 113 | two minutes, shorter than a watch cycle, so no hysteresis |
| A shared assumption | where the replicas were placed, and each waiting component's backoff | the chance a failure binds a cycle, and how long recovery waits | from scheduling to the next failure, and through one outage |
| A shared order | which webhooks the first pass called, and the configurations' names | whether a webhook can act, and how many inversions an order has | one admission, and until the next rename |

*The history statistic of each seam, from the part that owns it. Only the shared state's is measured to be shorter than its seam's cycle.*

{{ layer(n=1, type="Bound", id="formal-side-checked") }}The formal side of each of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) was checked with TLC, the model checker for TLA+, on a small specification of its mechanisms' contracts. In each, every mechanism's contract holds on its own and the composite fails. The pair never rests, the separated deadline is missed, the queue never calms, nothing restarts, and admission stops short of the fixed point. In the shared state's specification the network bound is the hinge. With every partition shorter than the history TLC proves that no informer is ever answered 410, and with one tick more it finds one. The checks that pass are the ones a team would run, and the ones that fail need the composite and the assumption the checks fixed.

{{ layer(n=1, type="Bound", id="p-checked") }}Where the memory lives in a backoff, a timer or the calls of a first pass, a second checker explored the schedules. Models in the P language, a language of communicating state machines{{ cite(ref="15", title="Desai, A., Gupta, V., Jackson, E., Qadeer, S., Rajamani, S. & Zufferey, D. (2013). P: Safe Asynchronous Event-Driven Programming, PLDI 2013") }}, confirmed the run of rejections in [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md). It also confirmed the repair race in [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and the skipped call in [The Second Pass Is the Last](@/blog/2026-11-29/index.md). It also found a bound that the largest jitter alone misses: a fresh client can reach a 410 after 11 rejections, because a shorter delay early postpones the backoff's reset.

## The Audit, in the Order the Seams Bind

{{ layer(n=2, type="Fit", id="audit-intro") }}The audit runs every whole-system test on the specimens of this series, each seam on the specimen of the part that owns it. The specimens are stated with their numbers and come from the model. The order of the audit is the order in which the seams bind, which is set by what each one needs to happen before it shows.

{{ layer(n=2, type="Fit", id="csf") }}[The Constraint Sequence Framework](@/blog/2025-12-27/index.md) orders constraints by which one binds first, so that work goes first to the constraint that limits the system now. For these seams, what binds first is whatever needs the least to happen. A shared signal and a shared order need nothing: the signal drifts at steady load, and the order decides every admission. A shared time scale needs a surge. A shared state needs an overload that delays watches. A shared assumption needs a failure that takes every replica of a cycle, or, for a rejection edge, the first drain of a node that holds a replica.

{{ layer(n=3, type="Estimate", id="audit-signal") }}The signal comes first, on the deployment that opened [Two Setpoints for One Number](@/blog/2026-11-01/index.md). It has a horizontal target of 0.5, the vertical autoscaler on CPU with its 15% margin, a tolerance of 0.1 and a 24-hour half-life. The test is whether the target lies in the band where both loops can rest, 0.791 to 0.966 at a steady load. It does not. The replica count steps up every 79.7 hours and doubles every 99.9 to 109.5, with the CPU it requests unchanged. That deployment's capacity dashboard has shown nothing for weeks.

{{ layer(n=3, type="Estimate", id="audit-order") }}The order needs nothing to happen either: it binds at the first admission. The audited cluster has three mutating configurations, named "admission-signer", "image-digest" and "sidecar-injector", each with one webhook that opts in to a second call. Sorted by name they run the signer, then the digest pin, then the injector, which inverts both links of the chain. The test of Proposition 36 gives three passes against the contract's two. The admitted pod is not a common fixed point. Five of the six possible orders would have converged, and the names chose the sixth.

{{ layer(n=3, type="Estimate", id="audit-order-worked") }}The count takes three lines. The injector's proxy container has no prerequisite, so its rank is zero. The digest pin pins the proxy once the container exists, and it stands before the injector, so the pinned proxy's rank is one. The signer signs the pinned proxy, and it stands before the digest pin, so the signature's rank is two. One plus two is three passes, and the contract gives two. The signer rewrites its signature on every call from the references it sees, one of the cases Proposition 36 covers, so the count applies to it as it does to the facts that are only added. On the second pass the signer signs a proxy reference the digest pin has not yet rewritten, and nothing calls the signer a third time.

{{ layer(n=3, type="Estimate", id="audit-order-rename") }}The repair is as small as the fault. Rename "admission-signer" to "signer", and it sorts after "sidecar-injector", because the third letter of "sidecar-injector" is a d and that of "signer" a g. The order becomes digest pin, injector, signer. The pin still runs before the injector whose proxy it pins, one inversion, so the second pass repairs it: two passes suffice, and the model admits a common fixed point. Any name that sorts last gives the same verdict. A rename broke the chain, a rename fixes it, and neither shows in any webhook's tests.

{{ layer(n=3, type="Estimate", id="audit-order-policies") }}The audited cluster opted every webhook in, and the rename's repair depends on it. With the injector at the default and the other two opted in, the rename still repairs the chain, because the injector heads it and waits for no one. With the signer at the default the chain fails under every name the audit tried, none of which sorts the whole chain in order, and so it does with the digest pin at the default. The pin and the signer read what the webhooks before them write. Proposition 31 of [The Second Pass Is the Last](@/blog/2026-11-29/index.md) says a reader that runs once fails as a match link fails. Kyverno's digest pin, the case that post found, keeps the default.

{{ layer(n=2, type="Fit", id="audit-order-two-fixes") }}The order seam's fix is therefore two settings, in two kinds of place. The names have to put the chain in an order its readers can repair, and every reader has to opt in to the repair. A rename to a partial order needs the opt-in. With every webhook at the default only the names are available, and they then have to be complete. The names must sort injector, pin and signer exactly in chain order, one order of six.

{{ layer(n=3, type="Estimate", id="audit-time-scale") }}The time scale binds at the first surge. Take sixteen pods, a thirtyfold surge, 90-second pods and 210-second nodes, and no headroom. Capacity meets the surge after 1,200 seconds, where a node loop that saw the final need would take 570. Removing every node wait would take 224 free slots held in advance, fourteen times the running pods.

{{ layer(n=3, type="Estimate", id="audit-state") }}The state binds at the first overload that delays the watches.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="audit-state-full") }}Two thousand informers behind a server with 100 seat-seconds of capacity per second and lists costing 100 seat-seconds give a backlog of 2,000 seconds. The thresholds are 600 seconds for a second wave, 750 for a storm under any order of service and 1,050 for a storm in the idealized queue, so both a second wave and a storm are possible by the necessary conditions, and the queue with its wait limit decides between them. In the model the storm dies out at this list cost. Over the eight hours the model runs, 3,078 re-watches are answered 410 Gone, and by the eighth hour no lists are running. At a list cost of 114 the server is still running 3,156 lists in the eighth hour. The specimen is a second wave that stops, 14% of list cost short of one that does not. The verdict assumes the documented five minutes of history. [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) found that a watch cache at most event rates keeps less. With 150 seconds the same specimen is still running 3,598 lists in the eighth hour. The state test needs the history the cluster actually has.

</details>

{{ layer(n=3, type="Estimate", id="audit-assumption") }}The assumption binds last, and for this specimen only after a failure. Three webhooks each check the next one's pods, one replica each on distinct nodes of 100: one start-time cycle, of all three. Thirty random node failures strand it with probability 0.0251, and a full restart strands it every time. None of the three rejects its own pods, so no node drain removes it.

{{ layer(n=2, type="Fit", id="audit-reading") }}Every seam's test finds its necessary condition met on these specimens, though the state specimen stops short of a storm, and two of the five bind before anything happens at all. The specimens were chosen to show each seam, so that is expected. A real cluster's audit can pass any of the tests. The order says what to fix first. The seams that bind at steady state fail every day the cluster runs, and the seams that need an event fail on the day of the event.

> A building inspector checks a house in the order in which its faults would show. The wiring that overheats under ordinary use comes first, because it is failing now. The roof that leaks only in a storm comes next, then the foundation that shifts only in a flood. Inspecting each pair of rooms for faults between them would take longer and still miss a fault that runs through three, such as a pipe that passes through all of them and freezes only where it leaves the last.

## A Cluster Built From Defaults

{{ layer(n=2, type="Fit", id="defaults-audit-intro") }}The specimens were built to show each seam, so an audit of them finds what it was built to find. The harder audit takes a cluster assembled from widely installed projects at the settings they ship and runs the same five tests. Every input is a default that [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) read from a project's installation or documentation, with one exception: Kyverno holds a policy on Pods, the one setting the audit adds, since without a policy Kyverno checks nothing.

{{ layer(n=4, type="Measured", id="defaults-assumption") }}The assumption test finds a cycle of two. [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) built the start-time graph of fifteen components at their defaults, with Kyverno holding a policy on Pods. Kyverno and Consul's connect injector each fail closed and each match the other's pods, and a full restart leaves twelve of the fifteen down. Removing either project, or adding one namespace exclusion, leaves none down.

{{ layer(n=4, type="Measured", id="defaults-order") }}The order test finds readers that run once. [The Second Pass Is the Last](@/blog/2026-11-29/index.md) sorted the default configuration names of the same projects. Istio's injector cannot act on the containers that Kuma, Linkerd, the OpenTelemetry Operator and Vault inject. Kyverno's digest pin cannot pin Linkerd's, OpenTelemetry's or Vault's, and the EKS identity webhook misses Vault's agent. Azure Workload Identity, the one reader that opts in, misses nothing.

{{ layer(n=3, type="Estimate", id="defaults-state") }}The state test needs the cluster's execution times, and the defaults supply everything else. [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) measured the default priority levels. On 5,000 nodes the kubelets reach the necessary backlog with lists that run 1.11 seconds, and a DaemonSet that watches every pod with lists that run 3.67. A rolling restart of the servers a few minutes apart is a trigger as large as an outage.

{{ layer(n=2, type="Fit", id="defaults-signal") }}The signal and time-scale tests read the autoscalers, which have no defaults that pair them. A team that runs both on CPU with the documented margin and a 50% target drifts, as [Two Setpoints for One Number](@/blog/2026-11-01/index.md) showed. A node autoscaler that reads pending pods, either of the two that SIG Autoscaling maintains, pays a node's wait once a round, as [Headroom Bought by the Round](@/blog/2026-11-08/index.md) showed.

{{ layer(n=4, type="Measured", id="defaults-measured") }}[Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) also measured how common each seam's precondition is outside the specimens. Rendered at their defaults, the thousand most starred Helm charts on Artifact Hub{{ cite(ref="16", title="The Artifact Hub Authors (2026). Artifact Hub, Helm charts ranked by stars") }} suggest a CPU target of 80% in 117 charts and 50% in 27. None ships a vertical autoscaler beside it. Paired with one, those targets rest for 28.4% and 6.1% of Azure's measured machines. Measured surges of web load, once applications that idle near zero are left out, have local exponents above 1 and a far tail lighter than any power law, so the shortfall of [Headroom Bought by the Round](@/blog/2026-11-08/index.md) has a mean. Four of the charts ship fail-closed injectors that match nearly every namespace, and any two of them make a start-time cycle. Of 41 mutating webhooks on Pod creation, 33 run once. Each count measures a precondition: the seam binds only when two of these meet in one cluster. No public record counts how often they meet. The outcomes are on record one at a time. [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) quoted a managed cluster that its own fail-closed webhook configurations kept down after a scheduled stop and start, until they were deleted by hand. [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) quoted an outage in which forced work, the quantity of that post's condition, took down the control plane of most of a company's large clusters.

{{ layer(n=4, type="Measured", id="pairs-measured") }}The census also measures the claim this post is named for, as a structure, with no rate attached. Four charts ship fail-closed injectors that match nearly every namespace, and every other chart's pods need them. In a cluster that installs two of them, the two need each other, so after a loss of every replica no chart in the cluster comes back. A check of any chart with either injector alone passes, because one injector needs the other only when both are present. The smallest set that strands a chart has three members: the chart and the two injectors. A check of two flags the two injectors, the cause, and fixing them rescues every chart, so as a search for the fault the pairwise review succeeds. What it cannot give is the blast radius: it names none of the other charts, and says nothing of how much of the cluster a loss of both injectors takes down. Of the {% katex() %}n{% end %} charts such a cluster strands, a share of {% katex() %}(n-2)/n{% end %} lies in that unnamed radius, 95% at 40 charts and 99.4% at 320, and only a whole-system reachability test computes it. Both are shares of what is stranded once a cycle exists, separate from the chance of one: a cluster of 40 charts drawn from the census holds two of the injectors in 1.2% of draws. Sampled clusters match it. In the 600 most starred charts installed together, all 600 are stranded and only the three injectors among them are flagged.

<div style="margin:1.5em 0;">
<canvas id="chart-census-pairs" role="img" aria-label="Average number of charts per cluster that a full restart strands, and that some check of one or two charts flags, in clusters of n charts drawn from the census. 40 charts: 0.47 stranded, 0.024 flagged. 80 charts: 3.61 stranded, 0.094 flagged. 160 charts: 26.81 stranded, 0.349 flagged. 320 charts: 156.13 stranded, 1.093 flagged." style="width:100%;height:300px;display:block;"></canvas>
<figcaption>A check of pairs finds the root cause and misses the blast radius. Per cluster assembled from published charts, the average number of charts a loss of every replica strands (red) and the number a check of one chart or two would flag (blue). A cluster holding two of the four injectors that match nearly every namespace strands all its charts, and a check of pairs flags only the injectors, the cause, whose fix rescues every chart. The gap, (n-2)/n of what strands, is the blast radius a pairwise review leaves unnamed. At 80 charts a cluster strands 3.61 charts on average and pairs flag 0.094. At 320 it strands 156.1 against 1.09.</figcaption>
<script>
(function(){var S={"id":"chart-census-pairs","h":300,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[40,0.472],[80,3.608],[160,26.808],[320,156.128]],"c":"a","w":2.5,"mk":3},{"t":"line","pts":[[40,0.0241],[80,0.0938],[160,0.3485],[320,1.0929]],"c":"b","w":2.5,"mk":3},{"t":"txt","x":320,"y":156.128,"s":"stranded: the whole-system test","n":"stranded","al":"right","bl":"bottom","dx":-6,"dy":-6,"c":"a","b":true},{"t":"txt","x":90,"y":0.03,"s":"flagged by a check of one or two","n":"flagged by pairs","al":"left","bl":"middle","c":"b","b":true}],"X":{"lo":30,"hi":420,"log":true,"ticks":[[40,"40"],[80,"80"],[160,"160"],[320,"320"]],"title":"charts installed, drawn from the census","ntitle":"charts"},"Y":{"lo":0.005,"hi":300,"log":true,"ticks":[[0.01,"0.01"],[0.1,"0.1"],[1,"1"],[10,"10"],[100,"100"]],"title":"charts per cluster, on average","ntitle":"per cluster"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="pairs-measured-reading") }}For each chart beside the injectors, this is an interaction of size three in the sense of Definition 19, with the test asking whether that chart comes back. It turned up in published defaults, and nobody had to build it. The root cause has size two, and a pairwise review of the injectors finds it. A review of pairs never connects it to the charts it takes down: it approves every chart a team adds, and only the whole-system test of [A Whole-System Test for Each Seam](#a-whole-system-test-for-each-seam) shows that the cluster it approved cannot restart. The share is arithmetic once the structure is known, and the structure is the finding. How often a cluster holds two of the four depends on which charts it installs, which [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) counted. That post also replayed the size-three interaction on the released API server and controllers.

{{ layer(n=2, type="Fit", id="defaults-binding") }}On a cluster built from defaults, then, two seams bind before any event. The order seam binds at every admission of a pod an injector touches, and the signal seam wherever the pairing is made. A third waits only for a full restart. None of these needed an unusual setting. Each needed two projects installed side by side, each configured as its own documentation says, and a review of exactly those two would have found it, had anyone paired them.

## A Fix for One Seam Can Move Another

{{ layer(n=2, type="Fit", id="fixes-share-parameters") }}The audit tests each seam on its own, and each of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) measured the fixes for its seam. The fixes are not independent of one another, because the seams share parameters. The plainest shared parameter is the horizontal target. It sets the band in which the two autoscalers of [Two Setpoints for One Number](@/blog/2026-11-01/index.md) can rest. It also sets the growth factor that counts the rounds of [Headroom Bought by the Round](@/blog/2026-11-08/index.md).

{{ layer(n=1, type="Bound", id="target-moves-rounds") }}A target of 0.8 lies inside the rest band, which runs from 0.791 to 0.966 at a steady load, so it fixes the drift. With the limit equal to the request, the growth factor {% katex() %}g = \ell/(r\,u_h){% end %} is then 1.25 against 2 at a target of 0.5. A thirtyfold surge needs {% katex() %}\lceil \log_g (k\,u_h) \rceil{% end %} rounds, the count [One Bit per Dead Time](@/blog/2026-10-04/index.md#prop-2) derived, 15 against 4, and by Proposition 8 of [Headroom Bought by the Round](@/blog/2026-11-08/index.md) each of them waits for nodes when no slot is free.

{{ layer(n=3, type="Estimate", id="target-fix-numbers") }}The model runs the specimen of [Headroom Bought by the Round](@/blog/2026-11-08/index.md) at both targets. At 0.8 capacity meets the thirtyfold surge after 4,200 seconds, against the closed form's 4,500 and 1,200 at a target of 0.5. At 0.9 it takes 7,950 seconds. Node rounding absorbs a few of the many small rounds, which is why the simulation beats the closed form. Even with ample nodes the surge takes 1,350 and 2,700 seconds. Fixing the drift by moving the target into the band makes the surge three and a half to six and a half times slower.

{{ layer(n=2, type="Fit", id="tolerance-fix") }}Another fix became generally available with Kubernetes 1.37, after alpha in 1.33 and beta in 1.35. [Two Setpoints for One Number](@/blog/2026-11-01/index.md) found that a separate scale-up tolerance, 0.74 at a target of 0.5, stops the drift. It moves the horizontal loop's first scale-up to 0.870, the vertical loop's resting utilization. The pair then rests where a target of 0.87 would rest it. The two fixes differ in what they leave of the growth factor: the tolerance decides when the loop first acts, and the target still decides how far each round goes.

{{ layer(n=3, type="Estimate", id="tolerance-fix-numbers") }}In the model that difference decides the surge.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="tolerance-fix-numbers-full") }}A surge to thirty times the demand the pair rests at takes 6,180 seconds with the target moved to 0.87, and 2,070 even with ample nodes. With the tolerance fix the saturated ratio of 2 still clears 1.74, so each round still doubles. The same surge takes 1,500 seconds from sixteen pods, five rounds of a pod's and a node's wait, as [Proposition 40](#prop-41) below requires. From the nine that carry about the same demand at 87% it takes 1,290. The rounds are the same five. Nine pods on nodes of eight leave seven slots free, and those slots spare the surge one node wait. With one pod to a node the nine take 1,500 seconds too. That is at most one round more than the drifting pair's 1,200, because starting at 87% leaves one more doubling to do. The cost is the one [Two Setpoints for One Number](@/blog/2026-11-01/index.md) named. Between surges the pods run at 87% of their requests, and the headroom a 50% target was chosen to keep is gone.

</details>

{{ layer(n=2, type="Fit", id="metric-fix") }}The other documented fix for the signal seam moves the horizontal loop to a load metric, requests per second per pod. [Two Setpoints for One Number](@/blog/2026-11-01/index.md) showed that its relative gain is one, because the metric does not depend on the CPU request. The reversal condition of [Headroom Bought by the Round](@/blog/2026-11-08/index.md) says what else it does. A metric that does not saturate sizes a surge in one round, and nesting then costs a single node wait. Both results need the requests counted where they arrive, before any pod serves them. A count of requests served saturates at the pods' capacity, as utilization does.

{{ layer(n=3, type="Estimate", id="metric-fix-numbers") }}In the model the load metric, at a target of 0.5, meets the thirtyfold surge after 350 seconds, against 1,200 with utilization: one node wait and one pod start, plus the time the default scale-up policy takes to double the replica count up to the need. With ample nodes it takes 135 seconds.

{{ layer(n=2, type="Fit", id="fixes-reading") }}The moved target makes the second seam much worse, the tolerance costs it one round, and the load metric makes both seams better. A review that checks each seam's fix against that seam alone, as each of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) did, accepts all three. Telling them apart takes the parameter they share, and a second test that reads it. The load metric has a cost too, the one [Two Setpoints for One Number](@/blog/2026-11-01/index.md) named: it is blind to a pod that slows down. That cost belongs to the signal seam, and the audit can now state it next to the two seams the change repairs.

### The Frontier Two Seams Share

{{ layer(n=2, type="Fit", id="cross-question") }}Those three fixes are three points. The settings they move, the horizontal target, the scale-up tolerance and the metric, span a region with a frontier. The frontier says what any fix of the signal seam costs the time-scale seam.

<span id="def-22"></span>
<details>
<summary>Definition 22 (Cross-Seam Region): the pairs of costs two seams' tests assign to every setting of the parameters they share</summary>

**Definition 22** (Cross-Seam Region). *Let two seams read a shared vector of settings {% katex() %}\vartheta{% end %}, and let {% katex() %}L_A(\vartheta){% end %} and {% katex() %}L_B(\vartheta){% end %} be the costs their tests assign. Here they are the drift rate at a steady load, for the signal seam, and the time until capacity meets a surge to {% katex() %}k{% end %} times the demand the pair carries, for the time-scale seam. The cross-seam region is the set of pairs {% katex() %}(L_A(\vartheta), L_B(\vartheta)){% end %} over the settings. Its frontier is the least {% katex() %}L_B{% end %} achievable at each {% katex() %}L_A{% end %}, and a fix of one seam is* coupled *to the other when it moves along a frontier on which lowering one cost raises the other.*

</details>

<span id="prop-41"></span>
<details>
<summary>Proposition 40 (The Tolerance That Stops the Drift Caps the Surge): a pair resting at a utilization u_r of at least one half needs at least ceil(ln(k u_r) / ln 2) rounds for a k-fold surge</summary>

**Proposition 40** (The Tolerance That Stops the Drift Caps the Surge). *Let a horizontal and a vertical autoscaler share a CPU metric, with the limit equal to the request and the default scale-up policy. That policy allows the larger of doubling and four pods at a sync, so with four or more replicas it at most doubles them. Let the pair rest at a utilization {% katex() %}u_r \ge 1/2{% end %}, which on a steady load is the vertical loop's target {% katex() %}v = 1/((1+m)q){% end %}, and let pods not yet ready count at zero. Then every setting of the horizontal target {% katex() %}u_h{% end %} and the per-direction tolerances at which the pair rests needs at least*

{% katex(block=true) %}
R_{\text{rest}} = \left\lceil \frac{\ln (k\,u_r)}{\ln 2} \right\rceil
{% end %}

*rounds for a surge to {% katex() %}k{% end %} times the demand it carries. On a steady load with {% katex() %}u_h \le v{% end %}, at the matched scale-up tolerance {% katex() %}v/u_h - 1{% end %}, it needs exactly {% katex() %}\lceil \ln(k v)/\ln \min(1/u_h, 2) \rceil{% end %}.*

*Proof.* At rest the utilization is {% katex() %}u_r{% end %}, and the horizontal loop takes no action there only if {% katex() %}u_r \le u_h(1 + \text{tol}_{\uparrow}){% end %}. In a surge the metric saturates at the limit, so the ratio the horizontal loop reads is {% katex() %}(1/u_h)\cdot \text{ready}/\text{total}{% end %}. With four or more replicas the policy's larger step is the doubling, so a round's first action multiplies the replicas by {% katex() %}\min(1/u_h, 2){% end %} at most. If it doubled them, the new pods count at zero and the ratio falls to at most {% katex() %}1/(2u_h){% end %}, which is no more than {% katex() %}u_r/u_h \le 1 + \text{tol}_{\uparrow}{% end %} because {% katex() %}u_r \ge 1/2{% end %}. No further action comes in that round, so each round multiplies the ready pods by at most {% katex() %}\min(1/u_h, 2) \le 2{% end %}, and reaching {% katex() %}k u_r{% end %} times the running pods takes at least the stated rounds. On a steady load {% katex() %}u_r = v{% end %}, and at the matched tolerance every round's first sync passes the gate, because its ratio {% katex() %}1/u_h{% end %} exceeds {% katex() %}v/u_h{% end %}, so the bound is met with growth {% katex() %}\min(1/u_h, 2){% end %}.

</details>

{{ layer(n=3, type="Estimate", id="cross-numbers") }}The model fills the region in. On the shared metric, removing the drift costs speed and keeping the speed costs drift, and only the load metric has neither.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="cross-numbers-full") }}A drifting pair trades drift for speed. A target of 0.3 doubles 19.3 times per 1,000 hours and meets a thirtyfold surge in 630 seconds, while 0.7 doubles 3.9 times and takes 2,490. At the matched tolerance the drift is zero, and the surge takes 1,500 seconds at every target up to 0.5. Above it the time follows the proposition's rounds, 300 seconds each, from 1,800 at 0.55 to 3,000 at 0.7, and 4,200 at 0.8, the fifteen rounds the proposition counts with one round's wait saved, because nodes of eight pods leave free slots that the count of waits assumes away. A target moved into the band is slower still, and the load metric meets the surge in 350 seconds with no drift.

</details>

<div style="margin:1.5em 0;">
<canvas id="chart-cross-frontier" role="img" aria-label="Drift in doublings per 1,000 hours against seconds until capacity meets a 30x surge. Drifting targets 0.7, 0.6, 0.5, 0.4, 0.3: 3.93 and 2490 s, 6.71 and 1800, 10.01 and 1200, 14.05 and 900, 19.26 and 630. Zero drift: matched tolerance at targets 0.3 to 0.5 in 1500 s, 0.55 in 1800, 0.6 in 2100, 0.7 in 3000 and 0.8 in 4200. Target moved into the band: 0.8 in 4200 s, 0.85 in 5490 s and 0.9 in 7950 s. Load metric: zero drift, 350 s." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Stopping the drift slows the surge. Fixes for the shared signal, placed by what they cost a 30x surge. Drifting targets (red) trade drift for speed. Every fix that stops the drift on the utilization metric sits at zero drift: the matched tolerance (blue) never takes fewer than five rounds, 1,500 seconds with no free slots, and a target moved into the band (red, open, labeled by target) is slower still. At 0.8 the two coincide, at 4,200 seconds. The dashed line is the best that metric allows, and only a load metric (green) has neither drift nor delay.</figcaption>
<script>
(function(){var S={"id":"chart-cross-frontier","h":320,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"X":{"lo":-1.5,"hi":20,"ticks":[[0,"0"],[5,"5"],[10,"10"],[15,"15"],[20,"20"]],"title":"drift, doublings per 1,000 hours","ntitle":"drift"},"Y":{"lo":0,"hi":8000,"ticks":[[0,"0"],[2000,"2,000"],[4000,"4,000"],[6000,"6,000"],[8000,"8,000"]],"title":"seconds until capacity meets a 30x surge","ntitle":"surge, s"},"els":[{"t":"line","pts":[[0,1500],[10.01,1200],[14.05,900],[19.26,630]],"c":"g","w":1,"dash":true},{"t":"txt","x":5.005,"y":1350.0,"s":"dashed: fastest surge for each drift","n":"frontier","al":"center","bl":"top","dy":10,"c":"g"},{"t":"line","pts":[[3.93,2490],[6.71,1800],[10.01,1200],[14.05,900],[19.26,630]],"c":"a","w":2,"mk":3},{"t":"pt","x":0,"y":4200,"c":"a","open":true},{"t":"txt","x":0,"y":4200,"s":"0.8","n":"0.8","al":"right","bl":"middle","dx":-8,"c":"a"},{"t":"pt","x":0,"y":5490,"c":"a","open":true},{"t":"txt","x":0,"y":5490,"s":"0.85","n":"0.85","al":"right","bl":"middle","dx":-8,"c":"a"},{"t":"pt","x":0,"y":7950,"c":"a","open":true},{"t":"txt","x":0,"y":7950,"s":"0.9","n":"","al":"right","bl":"middle","dx":-8,"c":"a"},{"t":"line","pts":[[0,1500],[0,1800],[0,2100],[0,3000],[0,4200]],"c":"b","w":2,"mk":3},{"t":"pt","x":0,"y":350,"c":"c","r":5},{"t":"txt","x":10.01,"y":1200,"s":"target 0.5 to 0.3, drifting","n":"drifting","al":"left","bl":"bottom","dx":6,"dy":-6,"c":"a","b":true},{"t":"txt","x":3.93,"y":2490,"s":"target 0.7","n":"0.7","al":"right","bl":"middle","dx":-8,"c":"a"},{"t":"txt","x":0,"y":7950,"s":"target moved into the band, 0.8 to 0.9","n":"in band, 0.8 to 0.9","al":"left","bl":"middle","dx":10,"c":"a"},{"t":"txt","x":0,"y":3000,"s":"matched tolerance: no drift, 1,500 s at best (targets up to 0.5)","n":"matched: 1,500 s at best","al":"left","bl":"middle","dx":10,"c":"b","b":true},{"t":"txt","x":0,"y":350,"s":"load metric, 350 s","n":"load metric","al":"left","bl":"middle","dx":10,"c":"c","b":true}]};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="cross-reading") }}Under the default scale-up policy, the frontier on the utilization metric has a corner no setting reaches: zero drift with a surge in fewer than five rounds, faster than 1,500 seconds when no node has a free slot. The obvious way toward it, a lower target, works only while the pair drifts. Once the tolerance stops the drift, the gate that holds the pair at rest also stops each round after one doubling. So the fix of the signal seam is coupled to the time-scale seam through the scale-up tolerance. The signal seam's test reads that tolerance as an edge of the band, and the time-scale seam's rounds never mention it. The load metric leaves the region: it reads a signal the vertical loop does not write, and both costs fall together.

{{ layer(n=1, type="Bound", id="apf-levels") }}The default flow-control configuration already makes one choice of this kind. Node heartbeats get a priority level of their own, so that nodes can still report their health while the server is overloaded by pods starting up. Every other request from a node, the kubelets' lists among them, goes to a shared system level{{ cite(ref="17", title="The Kubernetes Authors (2026). Kubernetes 1.37") }}. Each level's share of the server is set by nominal shares, divided "in proportion to these shares"{{ cite(ref="2", title="The Kubernetes Authors (2026). Kubernetes documentation: admission webhooks and flow control, kubernetes.io") }}, and the defaults give the system level 30 shares of 245 and the heartbeat level 40{{ cite(ref="17", title="The Kubernetes Authors (2026). Kubernetes 1.37") }}.

{{ layer(n=2, type="Fit", id="apf-two-seams") }}That separation fixes a seam between [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) and [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md). A storm of lists that delayed Lease updates, the periodic writes by which a node reports it is alive, would turn the nodes' status to unknown, and [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) showed what a partial loss of heartbeats does to a cluster. With the heartbeats in their own level, no storm among the kubelets' lists can delay them. The same separation leaves those lists in a level with an eighth of the server.

{{ layer(n=3, type="Estimate", id="share-numbers") }}The share the system level holds is the second parameter two seams read, and the storm's onset scales with it exactly. From 15 to 200 shares of 245 a storm starts from list costs of 7 to 92, against 113 for the whole server, each in proportion to its share. The forced backlog at the onset is the invariant, between 2,254 and 2,310 seconds at every share.

<div style="margin:1.5em 0;">
<canvas id="chart-share-onset" role="img" aria-label="Storm onset list cost against shares of 245: 15: 7, 30: 14, 50: 23, 70: 33, 100: 47, 150: 70, 200: 92, 245: 113. Backlog at onset 2254 to 2310 s." style="width:100%;height:300px;display:block;"></canvas>
<figcaption>A larger share delays the storm. The list cost at which a sudden trigger leaves a storm still running in the eighth hour, against the share of the server the kubelets' lists are given. Every point sits at the same forced backlog, 2,254 to 2,310 seconds, so the onset falls on the dashed line through the whole server's 113. The default level holds 30 shares and storms from 14. Merged with the heartbeats' level it holds 70 and storms from 33.</figcaption>
<script>
(function(){var S={"id":"chart-share-onset","h":300,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"X":{"lo":0,"hi":245,"ticks":[[0,"0"],[30,"30"],[70,"70"],[245,"245"]],"title":"the list level's shares, of 245","ntitle":"shares"},"Y":{"lo":0,"hi":120,"ticks":[[0,"0"],[30,"30"],[60,"60"],[90,"90"],[120,"120"]],"title":"list cost at the storm's onset","ntitle":"onset"},"els":[{"t":"line","pts":[[0,0],[245,113.0]],"c":"g","w":1,"dash":true},{"t":"line","pts":[[15,7],[30,14],[50,23],[70,33],[100,47],[150,70],[200,92],[245,113]],"c":"b","w":2,"mk":3},{"t":"txt","x":170,"y":78.40816326530613,"s":"dashed: the whole server, scaled by share","n":"scaled","al":"left","bl":"top","dx":6,"dy":10,"c":"g"},{"t":"vline","x":30,"c":"a"},{"t":"vline","x":70,"c":"d"},{"t":"txt","x":30,"y":110,"s":"system, as configured","n":"default","al":"left","bl":"top","dx":4,"c":"a","b":true},{"t":"txt","x":70,"y":92,"s":"system and node-high merged","n":"merged","al":"left","bl":"top","dx":4,"c":"d","b":true},{"t":"txt","x":245,"y":113,"s":"whole server, 113","n":"113","al":"right","bl":"bottom","dx":-4,"dy":-6,"c":"b"}]};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="share-reading") }}That makes the share a second frontier, between the state seam and the assumption seam. Each share the list level gives up lowers its storm threshold in proportion. What it buys is the heartbeats' isolation, which keeps node status out of reach of a storm and the assumption seam's partial outage with it. The default buys that isolation for 30 shares, at a threshold of 14. Merging the two levels raises the threshold to 33 and puts every heartbeat behind the lists once a storm begins. Borrowing from idle levels would raise a level's capacity only while the rest of the server is quiet, and in a recovery it rarely is. The configuration cannot say which side of that trade a cluster is on. The backlog law, computed with the level's share, gives the threshold of any split before the cluster runs it.

{{ layer(n=1, type="Bound", id="fail-open-pair") }}The admission guidance pairs two fixes explicitly. It advises letting mutating webhooks fail open, and to "Use a validating controller to check the state of requests to ensure that they comply with your policies"{{ cite(ref="2", title="The Kubernetes Authors (2026). Kubernetes documentation: admission webhooks and flow control, kubernetes.io") }}. Failing open removes the mutating webhook's availability edges, as [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) found. The validating check catches the admitted pods that the order seam of [The Second Pass Is the Last](@/blog/2026-11-29/index.md) leaves wrong.

{{ layer(n=1, type="Bound", id="pair-same-outcome") }}For a pod the mutating webhook should have changed, the pair gives the outcome of failing closed while that webhook is down. Failing open, the pod is admitted unchanged, and a validating check that tests for the change rejects it. Failing closed, the failure policy rejects it. Either way the pod waits until the mutating webhook is back. The pair changes which component says no and what the record shows.

{{ layer(n=2, type="Fit", id="pair-moves-edge") }}What the pair does move is the start-time edge. A validating webhook that fails closed has availability edges too, to every pod it matches, its own pods included unless it excludes its namespace. A validating policy in the API server runs no pods, and it can still hold a rejection edge. If it matches the mutating webhook's pods, which that webhook leaves unchanged, it rejects them, and the mutating webhook can no longer replace a lost replica. The two components have to agree on which pods are exempt. That agreement is written in two configurations, often owned by two teams.

{{ layer(n=1, type="Bound", id="kyverno-ignore") }}The cycle of [A Cluster Built From Defaults](#a-cluster-built-from-defaults) has a fix of the same kind. Kyverno's installation options include a switch documented in one line: "Set to force Failure Policy to `Ignore`"{{ cite(ref="18", title="Kyverno Authors (2026). Customization guide and Kyverno v1.19") }}. With it Kyverno's webhooks no longer hold an availability edge, and the cycle with Consul's injector is gone.

{{ layer(n=2, type="Fit", id="kyverno-ignore-moves") }}The same webhooks also carry Kyverno's image policies, which pin tags to digests. Failing open, every object those policies would have pinned is admitted with its tags while Kyverno is down. If the rules pin pods, the pods admitted in that window run tags among pods that run digests, the mixed state [The Second Pass Is the Last](@/blog/2026-11-29/index.md) found a per-pod pin produces. If they pin templates, as Kyverno's generated rules do by default, a rollout admitted in the window runs on tags until the next one. Either way the assumption seam closes and the order seam opens, through one setting read by both tests. A validating policy in the API server that requires digests keeps the pin's purpose without an availability edge. Its cost is the one [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) named for rejection edges: it rejects any pod with a tag, Kyverno's and Consul's included, unless they are exempt.

{{ layer(n=2, type="Fit", id="fixes-are-mechanisms") }}The series' argument applies one level up, because a fix is a mechanism too: it changes some parameters, and every seam whose test reads one of them has to be tested again. The audit therefore needs one more column than the ledger at the end of this post has, the parameters each fix changes. In this series two parameters are read by two tests each. One is the horizontal target. The other is the ratio of a pod's CPU limit to its request, which the vertical autoscaler preserves. It sets how far a custom metric couples to the CPU request in [Two Setpoints for One Number](@/blog/2026-11-01/index.md), and the growth factor in [Headroom Bought by the Round](@/blog/2026-11-08/index.md). The priority levels' shares are read by the state test and decide whether heartbeats can be starved. The exemptions of a mutating webhook are read by the order check and by the start-time graph. So is its failure policy, whenever the webhook that fails open is also one whose writes other checks rely on.


### All Ten Pairs

{{ layer(n=2, type="Fit", id="ten-pairs") }}Five seams make ten pairs, and that column can be filled in for each of them. A pair is coupled when some setting or some mechanism is read by both tests, so that a fix of one seam changes what the other test computes. The table records what the series' models establish for each pair, and says so where they establish nothing.

| Pair | What both tests read | Where it is computed |
|---|---|---|
| Signal and time scale | the horizontal target, the scale-up tolerance, the metric, and the limit over the request | Proposition 40 and the frontier above |
| Signal and state | nothing the models found | not computed |
| Signal and assumption | the vertical autoscaler's webhook, which fails open by default and so holds no start-time edge | the surveyed defaults |
| Signal and order | the vertical autoscaler's webhook, which writes requests at admission and is one more writer in the order | not computed |
| Time scale and state | the node count, since every node bought as headroom brings a kubelet, which is an informer | the backlog law |
| Time scale and assumption | the surge's new pods, which pass every webhook that fails closed | not computed |
| Time scale and order | the surge's new pods, which a controller creates and the orchestrator never sees | [The Second Pass Is the Last](@/blog/2026-11-29/index.md) |
| State and assumption | the priority levels' shares, and the heartbeats' isolation | the share frontier above |
| State and order | the orchestrator's dry runs, each a request to the server | [The Second Pass Is the Last](@/blog/2026-11-29/index.md) |
| Assumption and order | the failure policies and exemptions of mutating webhooks | this section |

*Ten pairs of seams and what couples them, from the models of this series. "Not computed" marks a coupling named but not measured, or none found.*

{{ layer(n=3, type="Estimate", id="state-order-coupling") }}Two of the couplings are fixes that load another seam. The orchestrator of [The Second Pass Is the Last](@/blog/2026-11-29/index.md) repairs the order seam with dry runs. At seven webhooks each object it creates costs 4.24 requests to the server on average, where creating it directly costs one. Headroom held as nodes repairs the time-scale seam, and every node it holds runs a kubelet whose lists join the forced work of Proposition 21. A buffer that adds a tenth to the nodes adds a tenth to the kubelets' part of that work.

{{ layer(n=3, type="Estimate", id="assumption-order-frontier") }}The assumption and order pair has three ways off the defaults, and each leaves a different set of pods outside one webhook. At the defaults a full restart leaves 12 of 15 components down, and no pod is admitted unpinned. Any of the three brings every component back. Consul excluding the kyverno namespace leaves Kyverno's pods without the mesh's proxy. Kyverno excluding the consul namespace leaves Consul's pods never pinned. Kyverno failing open lets every pod admitted while it is down run on tags.

{{ layer(n=2, type="Fit", id="assumption-order-reading") }}No single cost orders the three, which is what makes them a frontier. Excluding a namespace exposes a named set of pods all the time. Failing open exposes every pod, only while Kyverno is down. Excluding Consul's namespace leaves fewer pods unpinned than failing open exactly when Consul's share of admissions is below the share that arrives while Kyverno is down. The share of time Kyverno is down understates the second, because an outage often comes with a restart, when admissions crowd together. Excluding Kyverno's namespace from Consul moves the cost out of the order seam altogether, into the mesh, which no test of this series reads.

{{ layer(n=2, type="Fit", id="ten-pairs-reading") }}Seven of the ten pairs have a coupling the models establish. Three share a setting, two share a fix that loads the other seam, one shares pods that a fix cannot reach, and in one the default removes the coupling. The other three are named but not computed, and they are where an audit of fixes is still blind. What the table supplies is the list of parameters to test again after a fix, the column the ledger lacked.

## The Controllers Are Mechanisms Too

{{ layer(n=2, type="Fit", id="controllers-idea") }}[Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) each answered its seam with a controller of the kind the autonomic computing program proposed, a system that manages itself toward objectives an administrator sets{{ cite(ref="19", title="Kephart, J.O. & Chess, D.M. (2003). The Vision of Autonomic Computing, IEEE Computer 36(1)") }}. Definition 0 applies to them as much as to what they regulate.

{{ layer(n=2, type="Fit", id="controllers-share-state") }}A controller is a mechanism in the sense of Definition 0. It reads what the mechanism it regulates writes, and it sets what that mechanism reads, which is shared state in both directions: a feedback loop between the two. Nothing about the controller exempts that loop from the five seams, and whether it settles is a question about them like any other.

{{ layer(n=3, type="Estimate", id="controllers-record") }}The series' controllers bear this out, each with a seam the series had already named. The margin supervisor of [Two Setpoints for One Number](@/blog/2026-11-01/index.md) reads the vertical autoscaler's usage history, which the drift itself inflates, so the replica count at which it halts the drift grows the less often it acts: 19, 41 and 117 replicas when it acts every hour, day and four days. The buffer controller of [Headroom Bought by the Round](@/blog/2026-11-08/index.md) reads surge sizes from a replica count that another loop caps, and a capped count read as a size makes a heavy tail look lighter, an exponent of 0.69 reading as 1.029.

{{ layer(n=3, type="Estimate", id="controllers-record-later") }}The split controller of [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) moves lists to a separate priority level while rejections persist. With no minimum time in the split it switches back and forth, 274 times at a list cost of 200, and it cannot tell a streaming list from a watch. The relaxation controller of [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) plans on a graph, and with 5% of the edges unseen it leaves 601 of 761 components stranded. Restarted once more, reading the refusals that name what it missed, it frees them all. The orchestrator of [The Second Pass Is the Last](@/blog/2026-11-29/index.md) reaches a fixed point where one exists. Where two webhooks keep overwriting each other there is none, and it stops on an object admission hands back unchanged. Pods a controller creates never pass through it.

{{ layer(n=1, type="Bound", id="good-regulator") }}Three of these failures have one shape, and cybernetics has a theorem for it. Conant and Ashby proved that "any regulator that is maximally both successful and simple must be isomorphic with the system being regulated", and concluded: "Making a model is thus necessary"{{ cite(ref="20", title="Conant, R.C. & Ashby, W.R. (1970). Every good regulator of a system must be a model of that system, International Journal of Systems Science 1(2)") }}. The buffer, split and relaxation controllers each failed exactly where its model was incomplete. One took a count for a size, one a classifier for a type, one a partial graph for the whole. The relaxation controller also shows the converse: restarted once more, reading the refusals that name the edges it missed, it completes its model and frees every component. The other two failed at limits a model cannot lift: the supervisor at its actuator's range, and the orchestrator at the edge of what it is shown.

{{ layer(n=2, type="Fit", id="model-is-the-test") }}The whole-system tests of [A Whole-System Test for Each Seam](#a-whole-system-test-for-each-seam) read one description of the system: its gain matrix, its start-time graph, its chains of facts. That description is the model the three controllers lacked. Writing it down is the audit's input and the controllers' prerequisite, and neither a pairwise review nor a controller can supply it for itself.

## A Supervisor for the Whole

{{ layer(n=2, type="Fit", id="whole-supervisor-idea") }}Each controller of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) regulates one seam. The audit suggests a controller one level up: a supervisor that holds the description, runs the five tests, reads the five ratios of Definition 21, and chooses fixes. The simplest such supervisor works one seam at a time, in order of ratio, and gives each the smallest change of one setting that brings its own ratio to one. A coupling-aware supervisor also reads the table of ten pairs, and chooses each fix by its effect on every ratio.

{{ layer(n=3, type="Estimate", id="whole-supervisor-numbers") }}On the deployment that [Two Setpoints for One Number](@/blog/2026-11-01/index.md) and [Headroom Bought by the Round](@/blog/2026-11-08/index.md) share, the two disagree. Both fixes are judged on a thirtyfold surge of the demand that 16 running pods carry at a 50% target. A fix that moves where the pair rests keeps that demand, so the number of pods changes with it. The time seam's ratio, 4, is the larger, so the greedy supervisor, which always fixes the seam with the largest ratio first, holds 112 free slots, and a thirtyfold surge takes 570 seconds against 1,200.

{{ layer(n=3, type="Estimate", id="whole-supervisor-greedy") }}The signal seam comes next, at 1.581, and its smallest fix moves the target to 0.8, which brings its ratio to 0.988 and the same demand onto 10 pods. At that target the 112 slots cover 11 of the 15 rounds, and the time ratio is back at 1.25. The surge takes 2,100 seconds, three quarters longer than before any fix. Bringing the time ratio back to one takes 218 slots, nearly 22 times the running pods, and the surge still takes 1,470 seconds. The ratio counts the fifteen rounds of the continuous formula. The pod autoscaler rounds each desired count up, which from ten pods reaches the surge in fourteen, so the surge takes fourteen pod waits and one node wait.

{{ layer(n=3, type="Estimate", id="whole-supervisor-aware") }}The coupling-aware supervisor moves the horizontal loop to the load metric instead, which removes the shared signal and leaves one round: no slots, and 350 seconds. Without a load metric it chooses the scale-up tolerance. The pair then rests at 87%, so the same demand runs on 9 pods, and 135 free slots meet the surge in 660 seconds. That beats the greedy path's end on both counts, with fewer slots than its 218 and less than half its 1,470 seconds.

<div class="illustrative">

| Where each supervisor ends | Pods | Free slots | Surge time |
| :--- | :--- | :--- | :--- |
| Greedy: target 0.8, then headroom | 10 | 218 | 1,470 s |
| Coupling-aware: scale-up tolerance | 9 | 135 | 660 s |
| Coupling-aware: load metric | 16 | 0 | 350 s |

</div>

{{ layer(n=2, type="Fit", id="whole-supervisor-ratio-is-not-cost") }}Both supervisors end with every ratio at or below one. Offered the same settings, the greedy one meets a surge 2.2 times slower than the coupling-aware one, 1,470 seconds against 660, and four times slower than the load metric, which it is not offered. A ratio says whether a seam binds and says nothing of what the fix cost elsewhere: a target of 0.8 with enough headroom no longer nests, and it needs fourteen rounds. A supervisor that ranks by ratio needs the cross-seam frontier as well, the region of Definition 22, to tell the fixes apart.

{{ layer(n=2, type="Fit", id="whole-supervisor-seams") }}The supervisor is a mechanism of Definition 0, and its seams can be tested with this post's results. It reads a description, so by Proposition 39 every assumption, order or state failure it reports is real, and its passes are as good as the inventory. A fifth of the needs unrecorded hides more than half of a stranded core. Its signal fixes are only as good as its measured couplings, since an unmeasured coupling moves the verdict either way. It acts through fixes, which are mechanisms too, so every fix is followed by all five tests, polynomial by Proposition 38. Between one fix and the next the cluster sits in a state neither fix was tested for. The greedy path's 2,100 seconds lasts as long as the supervisor takes to resize its headroom. Where the loops are many, Proposition 38 lets it detect that they fail together long before it can say which few to separate.

{{ layer(n=2, type="Fit", id="whole-supervisor-reading") }}The good-regulator theorem holds here at the scale of the whole. The supervisor succeeds where its description is complete and its couplings are measured, and the description is the same one the audit reads. What it adds over the audit is the order of its actions, which is where the greedy path lost: each step was correct for the seam it fixed.

## Beyond the Specimen

{{ layer(n=2, type="Fit", id="transfer-conditions") }}Kubernetes was the specimen because its contracts are written down and its defaults can be counted. The laws do not need it. Each part's main result is stated for the class its hypotheses describe, and each part met the same seam outside the specimen. A reader can test their own system against the conditions below. Kubernetes also made the description cheap to collect, since most of what its mechanisms sense, assume and touch sits behind one typed interface. Elsewhere the same description has to be assembled from wherever that state lives, and the tests read it the same way once it exists.

| Seam | What the law needs | Met outside the specimen |
|---|---|---|
| A shared signal | Two or more loops with integral action, each holding its own setpoint on a quantity that the other loops' actuators also move, one shared quantity being the extreme case | Video players choosing a bitrate from throughput that TCP's congestion control shapes, in [Two Setpoints for One Number](@/blog/2026-11-01/index.md) |
| A shared time scale | A fast loop that asks for at most a fixed multiple of its ready capacity, nested in a slow loop that adds capacity only for demand already blocked, with no spare capacity when a round starts | Link-layer retransmission nested under TCP's, in [Headroom Bought by the Round](@/blog/2026-11-08/index.md) |
| Shared state | A server that sheds load by delaying requests, a history of finite length, and clients that recover from a delay past that history by fetching everything again at far greater cost | Congestion collapse under end-to-end retransmission, in [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) |
| A shared assumption | Components that start only when every component they depend on answers, dependencies that close a cycle, and a loss of every replica at once | The 2021 Facebook outage, in which DNS withdrew and the tools that would restore the network assumed DNS, in [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) |
| A shared order | Idempotent edits of one object in an order no one owns, a fixed number of passes, and some edits that act on what others add or are chosen by what others write | Compiler optimization phases and term rewriting, in [The Second Pass Is the Last](@/blog/2026-11-29/index.md) |

{{ layer(n=2, type="Fit", id="transfer-reading") }}A system that meets a row's conditions inherits that part's law, and its whole-system test from this post. A system that breaks one condition is outside the law, and the law says nothing about it either way. The size of an interaction transfers with the law. The constructions of Proposition 35 use only the structure in the middle column, with two passes for a shared order. Wherever mechanisms meet those conditions, a check of every pair can pass while the whole fails.

## Monday Morning: The Description Is the Human Part

{{ layer(n=2, type="Fit", id="monday-split") }}The audit divides the work in a way that decides where people spend their attention. Every test of [A Whole-System Test for Each Seam](#a-whole-system-test-for-each-seam) is mechanical. Each is polynomial by Proposition 38, cheap enough to run on every change, and indifferent to who runs it. None of them can write its own input. By Proposition 39 a description that leaves out a need, a prerequisite or an informer makes the assumption, order and state tests err toward passing. [Reading the Seams in a Cluster](#reading-the-seams-in-a-cluster) also found edges no object records, such as a need for cluster DNS, which only their owners can state. The tests can be left to machines, and the description cannot.

{{ layer(n=2, type="Fit", id="monday-steps") }}A team can start on a Monday with what it already has. The steps follow the audit, and each names who does it.

1. Each mechanism's owner writes its entry once, with the five components of Definition 0. They are what it senses, how fast it acts, what it reads and writes, what it assumes, and where it sits in an order. Twelve mechanisms need twelve entries, against the 66 conversations a review of pairs would hold.
2. A machine runs the five tests on the entries, and again on every change to an autoscaler, a webhook configuration, a priority level or the node count.
3. People take the flagged seams in the order of [The Binding Constraint, in Sequence](#the-binding-constraint-in-sequence) below and choose each fix with the cross-seam frontier in view. [A Supervisor for the Whole](#a-supervisor-for-the-whole) showed a fix that is right for one seam slowing a surge from 1,200 to 2,100 seconds.
4. People also own what no test settles. The signal test needs couplings that have to be measured, and where many loops share outputs, Proposition 38 makes the choice of which few to separate hard to compute.
5. After every fix the machine runs all five tests again, because a fix is a mechanism too.

{{ layer(n=2, type="Fit", id="monday-residual") }}The split is the one [The Machine Speaks Last](@/blog/2026-11-26/index.md), a post on how design reviews divide work between people and tools, reached: machines settle what is written down, and named people own the rest. A control plane moves the line in the machines' favor. Its mechanisms are configured, and most of what they share sits in objects a machine can read. What stays with people is the part of the description no object holds, and the judgment of which fix to pay for. As machines write and test more of the parts, that residue is where a team's attention buys the most.

{{ layer(n=2, type="Fit", id="monday-measure") }}The experiment behind this series ships the five tests as an audit that reads a cluster's exported objects and never talks to the cluster. Run on a cluster that has just recovered from a loss of every replica, or failed to, it says whether the stall was one of these seams. No public census holds that measurement: how often the preconditions counted here become the outcomes quoted above.

### A Pre-Flight Seam Audit

{{ layer(n=2, type="Fit", id="preflight-checklist") }}Before a change ships, the five tests reduce to five questions, asked in the order the seams bind. Each names what to read and the answer that flags the seam.

1. Signal: collect every loop that acts on the outputs one workload shares, such as a horizontal and a vertical autoscaler on one CPU number, and write their full gain matrix. Invert it and read the relative gains on its diagonal. A singular matrix, a negative relative gain, or a target outside the band where both loops rest flags it. Checking the loops two at a time is not enough, because a pair can pass inside a whole that fails. A pass is a necessary condition and certifies nothing more: it rules out a steady-state reversal, and leaves open an instability from the loops' dynamics, such as lag, that no steady-state gain reads.
2. Order: write down the order the API server runs the admission chain, built-in plugins, then mutating policies, then webhooks by configuration name. Count for each written fact the passes its chain of prerequisites needs. A count above the passes the server allows flags it.
3. Time scale: take the largest surge the service must meet, count the rounds the pod autoscaler needs to reach it, and count the rounds the free node slots cover. If the rounds needed exceed the covered rounds plus one, later rounds wait for nodes as well as for pods, the nesting the time ratio reads, and the seam is flagged. Covering every round also removes the one node wait a separated pair still pays.
4. State: add up the backlog a forced re-list of every informer builds on its priority level. A backlog longer than the shortest watch plus the history the watch cache keeps can start a second wave of lists, and flags the seam early. One longer than the mean watch plus the history, the bound the state ratio reads, is the condition for a storm that sustains itself.
5. Assumption: draw the start-time graph, with an edge from each component to every fail-closed webhook its pods need, and find its strongly connected components. Any cycle flags it, together with every component that depends on the cycle.

## What Is Borrowed and What Is New

{{ layer(n=2, type="Fit", id="borrowed-and-new") }}Most of the mathematics here is borrowed, and it should be. Relative gains and integrity come from process control, cycles and percolation from graph theory, counts of permutations from combinatorics, fixed points from lattice theory. What this post adds is the mapping of control-plane mechanisms onto those forms, and three uses of it. One is the size of an interaction, as a measure of what a review of a few mechanisms at a time can see. Another is a test of the whole system for each seam, with what its verdict proves when the description is incomplete. The last is an audit of widely installed projects at their shipped defaults.

{{ layer(n=2, type="Fit", id="new-and-borrowed") }}Proposition by proposition, the split is this. Proposition 37(a) is the integrity condition of Campo and Morari read for one test{{ cite(ref="10", title="Campo, P.J. & Morari, M. (1994). Achievable Closed-Loop Properties of Systems under Decentralized Control: Conditions Involving the Steady-State Gain, IEEE Transactions on Automatic Control 39(5), 932-943") }}. The hardness in Proposition 38 is Coxson's result on P-matrices{{ cite(ref="12", title="Coxson, G.E. (1994). The P-matrix problem is co-NP-complete, Mathematical Programming 64") }}, and its polynomial tests use standard algorithms such as strongly connected components{{ cite(ref="11", title="Tarjan, R.E. (1972). Depth-first search and linear graph algorithms, SIAM Journal on Computing 1(2), 146-160") }}. The idea of an interaction's size comes from combinatorial testing{{ cite(ref="13", title="Kuhn, D.R., Wallace, D.R. & Gallo, A.M. (2004). Software Fault Interactions and Implications for Software Testing, IEEE Transactions on Software Engineering 30(6), 418-421") }}. Proposition 36 carries to paths of facts the bound of iterative data-flow analysis that [The Second Pass Is the Last](@/blog/2026-11-29/index.md) credited to Kam and Ullman, and matrices whose proper principal minors are positive while the whole is not are a studied class in matrix theory. New as far as the search went are the mapping of control-plane seams onto those forms, the seams of every size in Proposition 35 read for autoscalers and webhooks, and parts (c) and (d) of Proposition 37. So are the direction of error in Proposition 39 and the cap on surges in Proposition 40.

## What the Documentation Could Say

{{ layer(n=2, type="Fit", id="what-docs-could-say") }}Each project's warnings are written about its own mechanism, and they are right to name the pairs they know. What no single project's documentation can say is how the warnings combine. A page that collects them would serve readers better if it stated, next to each pairwise warning, the whole-system test the warning is an instance of. The autoscaler warning is an instance of the relative gain of the full matrix. The mutual webhooks are an instance of a start-time cycle of any length, and the idempotent set is an instance of Proposition 36. Then a reader with three autoscalers, or four webhooks, would know what to compute.

## The Binding Constraint, in Sequence

[The Constraint Sequence Framework](@/blog/2025-12-27/index.md) gives the audit its order: the seams that need nothing to happen, then a surge, then an overload, then a failure. Run the signal and order tests first, on every change to the autoscalers or the webhook configurations, since they fail at steady state. Size the headroom against the largest surge. Check the state's backlog against the history, with the wait limit's onset in view. Then find the start-time cycles and the rejection edges, before the next upgrade and the next full restart find them. After every fix, run all five tests again, because a fix is a mechanism and seven of the ten pairs of seams share something. Run the state's test again whenever the cluster grows, since its ratio is the only one that grows with the nodes.

## Falsification Criteria

Each criterion names an observation that would refute this post, with the prediction the model makes for it. F62 and F74 need real clusters, and the others can be run on a test cluster or offline.

**F59 (seams of every size, order).**
- *Condition:* four mutating webhooks forming a chain of value links, all opted in, with configuration names that put the second before the first and the fourth before the third.
- *Prediction:* the admitted pod is not a common fixed point. With any one configuration removed, the remaining webhooks admit a common fixed point.
- *Refuted if:* the four admit a common fixed point, or some proper subset does not.

**F60 (one pass per inversion, on every path).**
- *Condition:* a cluster's mutating webhooks, with the facts each writes and reads written down, and Proposition 36 applied to the order of their configuration names.
- *Prediction:* the admitted pod is a common fixed point exactly when the count is at most two, as a second admission of it shows. The webhooks Proposition 36 counts only add, so the returned pod is enough to read.
- *Refuted if:* a second admission changes a pod the count says converged, or leaves unchanged a pod it says did not.

**F61 (seams of every size, assumption).**
- *Condition:* three components on a test cluster, each failing closed and matching the next one's pods, and a failure of every replica.
- *Prediction:* none of the three comes back. With any one of the three configurations removed, the others come back.
- *Refuted if:* the three come back without an out-of-band step, or a pair does not.

**F62 (the series' tests, where they are exact).**
- *Condition:* a cluster whose webhook configurations, start-time needs and informer list costs are read from its own objects and measurements, with each of three tests run on that description.
- *Prediction:* three things the tests prove, each observable. With the state ratio below one, no full trigger produces a storm that keeps the list level saturated. The passes the order test computes for an admitted pod equal the passes after which a further admission no longer patches it. No component stays down after a full restart unless the start-time graph the assumption test reads has a cycle that reaches it.
- *Refuted if:* a saturated storm follows a full trigger at a state ratio below one, or an admission needs more or fewer passes than the order test computes, or a component stays down after a full restart with no cycle reaching it in the graph read from the cluster's objects.

**F63 (two settings for one order).**
- *Condition:* the audited cluster renamed so that its webhooks sort digest pin, injector, signer, with the digest pin left to run once.
- *Prediction:* the admitted pod's proxy image keeps its tag, and a second admission pins it. With the pin opted in, the admitted pod is a common fixed point.
- *Refuted if:* the renamed cluster admits a common fixed point with the pin running once.

**F64 (a controller fails where its model does).**
- *Condition:* any of the series' controllers deployed on a test cluster, once with the description it reads complete and once with one element removed. The element is a capped count read as a size, a list path replaced by streams, or an edge of a start-time cycle left out.
- *Prediction:* the controller succeeds with the complete description and fails with the incomplete one in the way its part predicts.
- *Refuted if:* the controller succeeds with the incomplete description as well.

**F65 (the tolerance that stops the drift caps the surge).**
- *Condition:* the paired loops on one CPU metric, the limit equal to the request, at targets of 0.3, 0.4 and 0.5. Each has the scale-up tolerance {% katex() %}v/u_h - 1{% end %}, and meets a surge to thirty times the demand it rests at, with no free slots.
- *Prediction:* no drift at any of the three, and the surge takes five rounds of a pod's and a node's dead time at each of them.
- *Refuted if:* a lower target meets the surge in fewer rounds while the pair stays at rest.

**F66 (an onset in proportion to the share).**
- *Condition:* the full trigger of [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) on priority levels given different shares of one server.
- *Prediction:* the onset list cost falls in proportion to the share, at the same forced backlog.
- *Refuted if:* the backlog at the onset differs between shares by more than about a tenth.

**F67 (the size of a seam, computed).**
- *Condition:* the audited cluster's three webhooks, Kyverno and Consul at their defaults, and every subset of each set installed on a test cluster in turn.
- *Prediction:* the smallest webhook set whose admitted pod is not a common fixed point has three members, and the smallest set stranded by a full restart has two.
- *Refuted if:* a pair of the webhooks fails to admit a common fixed point, or no pair is stranded.

**F68 (the state seam's size is a floor).**
- *Condition:* a test cluster at the specimen's capacity whose informers' list costs follow a heavy tail, run once with its two largest collections and once without them, where the costs without them sum to less than {% katex() %}\kappa(\bar{T} + T_h){% end %}.
- *Prediction:* the full trigger never sustains a storm in the run without them, whatever the number of smaller informers.
- *Refuted if:* the run without them sustains a storm.

**F69 (a small test keeps the ratio).**
- *Condition:* the full trigger of [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) at a list cost that storms, with a tenth of the informers. It runs once on the full server and once with the list level's share cut to a tenth.
- *Prediction:* no storm on the full server, and on the cut share a storm whose lists per hour are a tenth of the full cluster's.
- *Refuted if:* the small run on the full server storms, or the run on the cut share does not.

**F70 (omissions err toward passing).**
- *Condition:* a test cluster with a start-time cycle through a need that no configuration records, such as a webhook's need for cluster DNS. It is audited from its configuration alone, then given a full restart.
- *Prediction:* the audit finds no cycle through that need, and the restart strands the cycle anyway. Adding the need to the description makes the audit find it.
- *Refuted if:* the audit of the configuration alone reports a stranded component that the restart brings back.

**F71 (three ways off one cycle).**
- *Condition:* a test cluster with Kyverno and Consul at their defaults, run once with each of the three settings that break their cycle. Each run gets a full restart and a Kyverno outage.
- *Prediction:* every component recovers in all three. Kyverno's pods lack the proxy in the first, Consul's pods keep their tags in the second, and pods admitted during the outage keep their tags in the third.
- *Refuted if:* a setting leaves a component down, or exposes a set of pods other than the one predicted.

**F72 (a fix in ratio order reopens a seam).**
- *Condition:* the deployment of the two autoscalers on one CPU metric at a 50% target, given 112 free slots and then its target moved to 0.8 at the same demand. A thirtyfold surge meets it after each step.
- *Prediction:* about 570 seconds after the first step and about 2,100 after the second, slower than with no fix at all.
- *Refuted if:* the second step meets the surge faster than the first.

**F73 (pairs name the cause and miss the casualties).**
- *Condition:* clusters assembled from published Helm charts at their defaults, each chart's start-time needs read from its webhooks' selectors, the whole cluster's graph checked against every check of one chart or two.
- *Prediction:* published defaults contain fail-closed injectors that every chart's pods need, so a cluster holding two of them strands every chart while a check of two flags only the injectors: a share of (n - 2)/n of its n charts, 95% to 99.4% for clusters of 40 to 320, is never named by a pairwise check, each an interaction of size three for its chart.
- *Refuted if:* a census of the same kind finds no fail-closed injector that the pods of most other charts need, or finds the charts the whole strands flagged by some check of two.

**F74 (preconditions become outcomes).**
- *Condition:* the recovery records of clusters that lost every replica of their webhooks at once, in a full stop and start, a zone loss or a rebuilt node pool. Each cluster's webhook configurations at the time are read by the whole-system test for a shared assumption.
- *Prediction:* the test flags a start-time cycle of fail-closed webhooks or a webhook that matches its own pods. Clusters it flags need a manual change before pods are admitted again, such as a deleted configuration or a failure policy switched to Ignore. Clusters it passes recover by themselves.
- *Refuted if:* among such clusters, those the test flags recover without a manual change as often as those it passes.

## The Ledger of What Correct Parts Share, Complete

**The whole**

*Seam:* one description of the whole system, which a pairwise check reads two mechanisms at a time.

*Belief:* a system of correct parts is correct where the parts' pairwise warnings say nothing.

*Mechanism:* each seam has a size, the fewest mechanisms it needs, and a pairwise check sees size two and nothing above.

*Size:* every n from three up for a shared signal, a shared assumption and a shared order. For shared state it is the fewest heaviest informers whose lists meet the storm's necessary condition, a floor on the set that storms, and for a shared time scale a pair whose cost is set by the surge it meets.

*Law:* Proposition 35: seams of every size for a shared signal, a shared assumption and a shared order, with pairs near a relative gain of one where the whole is singular, so no subset check certifies the whole. Proposition 36: the passes an order needs are one plus the most inversions on any path of facts. Proposition 37: a seam's size is the smallest principal submatrix whose determinant is not positive for the signal, and the shortest start-time cycle for the assumption. For the order it is the closure of a high-rank fact, and for the state the floor of informers given under Size. Proposition 38: whether the whole fails is polynomial for every seam, and covers every subset for the assumption, order and state. For the signal it covers only the whole, and deciding the size is co-NP-complete. Every seam has a whole-system test that reads the system's description once. Proposition 39: a description that leaves things out can only hide an assumption, order or state failure, never invent one, while an omitted coupling moves the signal's verdict either way. Proposition 40: on a shared CPU metric with the limit at the request, every setting at which the pair rests, at a utilization {% katex() %}u_r{% end %}, needs at least {% katex() %}\lceil \ln(k u_r)/\ln 2 \rceil{% end %} rounds for a {% katex() %}k{% end %}-fold surge, whatever the target. Each is tagged Bound.

*Gap:* the binding constraint moves with scale, each seam crossing its own transition in its own variable. Definition 21 puts the five on one scale, a ratio that exceeds one where the seam binds, and only the state's grows with the nodes.

*Intervention:* the controllers of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md), read as mechanisms of Definition 0 that share state with what they regulate. Three of the five fail where their models are incomplete, consistent with Conant and Ashby's theorem, and the whole-system description is the model they need. A supervisor for the whole that fixes seams in order of their ratios ends with them all at or below one. Offered the same settings, its surge is then 2.2 times slower than with one that reads the couplings.

*Bill:* six loops singular at a coupling where every pair reads 1.0417. A cluster whose configuration names alone admit a stale signature. In random systems where every webhook opts in, failing webhook orders that every pair passes, 0.8637 of them among three webhooks and 0.9788 among five, and reversed loops that no pair shows at all. And a fix of the signal seam through the horizontal target that makes the surge three and a half to six and a half times slower, where a fix through the metric repairs both seams. A supervisor that fixes seams in ratio order, holding 218 free slots for a 1,470-second surge. And a description missing a fifth of its needs, which shows 265 stranded components where 567 are.

The five seam rows of the ledgers of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md), read together:

| Seam | What it is asked to satisfy | Belief | Binds when | Whole-system test |
|---|---|---|---|---|
| A shared signal | One utilization, at the horizontal target and at the vertical loop's setpoint | Each autoscaler is tuned and tested | At steady load, with no event | Relative gain of the full gain matrix |
| A shared time scale | One round, in which each loop waits for the other | A nested loop adds its delay once | At the first surge | Rounds and the headroom that covers them |
| A shared state | One delay, long enough to shed load and shorter than the history | Each safeguard is stable, so the stack is | At the first overload that delays watches | Backlog against the history, with the wait limit |
| A shared assumption | One start, which each guarantee assumes has already happened | Every component passes its checks, so the cluster recovers | At a failure of a cycle, or the first drain for a rejection edge | Cycles of the start-time graph, and rejection edges |
| A shared order | One object, unchanged by every webhook after an order nobody chose | Every webhook is idempotent, so admission is deterministic | At every admission | Inversions on the worst path of facts, match links, conflicts |

## The Deployment, Replayed

{{ layer(n=3, type="Estimate", id="replay-opening") }}[Two Setpoints for One Number](@/blog/2026-11-01/index.md) opened on a deployment whose CPU utilization sat at 51% against a target of 50%. Neither autoscaler reported a problem, and the replica count had jumped from 92 to 157 and then to 267, three days apart, with no change in traffic. Run through the audit, the same deployment reads differently.

{{ layer(n=3, type="Estimate", id="replay-readings") }}The signal test places its 50% target below the band where both loops can rest, 0.791 to 0.966, so the staircase is drift, with no growth behind it. It steps every 79.7 hours while the requested CPU stays flat. The time-scale test, run from 16 running pods as [A Supervisor for the Whole](#a-supervisor-for-the-whole) ran it, in place of the 267 replicas the drift reached, finds a thirtyfold surge taking 1,200 seconds through nested rounds. The seconds carry over to the 267 replicas, because the number of rounds depends on the surge's multiple of the load, whatever count it starts from. The slot counts below scale with the count. The two seams are coupled. In the order a greedy supervisor takes them, 112 free slots and then a target of 0.8 end the drift and slow the surge to 2,100 seconds, and bringing the time ratio back to one then takes 218 slots for a surge of 1,470 seconds. Moving the horizontal loop to a load metric ends both, and the surge takes 350 seconds.

{{ layer(n=2, type="Fit", id="replay-close") }}None of these readings came from a dashboard. Each came from a description that put the two autoscalers' metrics side by side. That fact lives in two objects, often owned by two teams, and in neither one's status. Each autoscaler was correct in isolation the whole time.

## What This Post Did Not Claim

**Reversal condition.** The advice of this post is to replace pairwise review with whole-system tests where they exist. It reverses for a seam that has no known form, where enumerating combinations of mechanisms up to some size is the only test available. There the testing literature's evidence on how many conditions failures need is the best guide to which size to stop at.

### What Is Not Claimed

No general theorem of composition is claimed. Proposition 35 is a statement about three seams and their tests, and the whole-system tests cover five. Other things two mechanisms can share, such as a network, a disk or a rate limit, may have seams too. Whether each has a whole-system test is a question for that seam. Nor is it claimed that the specimens describe a typical cluster, since they were chosen to show each seam.

### Where Each Claim Holds

The claims of this post leave their conditions in four recurring ways, and each is listed in full in the drawer below with its assumption and failure mode.

**Real systems and random draws.** Real couplings are asymmetric, real graphs are what configuration records, and a team that sets all its webhooks alike makes their policies correlated. The prevalence shares say what a pairwise review misses in the model, which need not hold in any one cluster, and a cluster without Kyverno or Consul has no default cycle.

**Ratios and sizes that are bounds.** The state's size and ratio are necessary conditions, so a ratio above one says a storm can start, without saying that one will. Headroom bought as a fixed number of slots makes the time ratio grow with the workload too.

**Descriptions that are wrong either way.** A description that records a need or a coupling that is not there errs toward failing, and a match link or a conflict left out of the order's description falls outside Proposition 39. An edge no object records, such as a need for cluster DNS, has to be asked of its owners.

**Settings outside the propositions.** A scale-up policy that allows more than doubling, or a limit above the request, raises the cap of Proposition 40. Borrowing from idle priority levels raises the storm's onset while the server is quiet, and a greedy supervisor offered the load metric as one setting would match the joint choice.

<details>
<summary>Every claim, with its assumption and failure mode, in the order the post derives them</summary>

**Claim.** Seams of every size exist for a shared signal.
- *Assumption:* symmetric coupling among the loops, steady-state gains, the relative gain as the test.
- *Failure mode:* real couplings are asymmetric. The construction shows that the size is unbounded, and a given cluster need not have a seam of large size.

**Claim.** Seams of every size exist for a shared assumption and a shared order.
- *Assumption:* the start-time relation as [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) modeled it and the enabling relation as [The Second Pass Is the Last](@/blog/2026-11-29/index.md) modeled it.
- *Failure mode:* a cycle that some component breaks by starting without its dependency, or a webhook that acts without its enabler, lowers the size.

**Claim.** The shared state needs 601 informers for a second wave and 751 for a storm under any order of service.
- *Assumption:* the trigger forces every informer to list at once, at the costs and capacity of the specimen.
- *Failure mode:* a trigger that reaches only some informers needs more of them. The count is the fewest for which the condition can hold, and the condition may still fail above it.

**Claim.** The passes an order needs are one plus the most inversions on any path of facts.
- *Assumption:* each webhook idempotent, each fact written by one webhook as a value computed from its prerequisites, called again whenever the object changes after it, value links only.
- *Failure mode:* a webhook that removes facts creates a conflict, which no path of facts describes. A match link is the case of Proposition 29 in [The Second Pass Is the Last](@/blog/2026-11-29/index.md).

**Claim.** A seam's size is computed from the system's description, and is polynomial to compute for every seam but the signal.
- *Assumption:* the relative gain as the signal's test with self-gains made one, the start-time relation and the facts as [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) modeled them, and Proposition 21's necessary condition for the state.
- *Failure mode:* the state's size is the fewest informers for which a storm can happen, a lower bound on the fewest for which it must. A signal seam among hundreds of loops can be decided failing without its smallest set being found.

**Claim.** Failures that no pair shows are common for the order seam and the signal seam.
- *Assumption:* random systems: couplings uniform in a symmetric range, start-time edges independent with a fixed probability, fact graphs as drawn for Proposition 36.
- *Failure mode:* real clusters are not drawn at random. Their graphs are what their configuration records, and the shares say what a pairwise review misses in the model, which need not hold in any one cluster.

**Claim.** At the rate of default reinvocation policies the survey found, order failures are commoner and mostly visible to a pairwise check.
- *Assumption:* random fact graphs as in the earlier draws, each webhook running once independently at ten in thirteen, admission simulated over two passes.
- *Failure mode:* a team that sets all its webhooks alike makes the policies correlated, and a cluster's real graph is the one its configuration records.

**Claim.** The whole-system tests are cheap.
- *Assumption:* the system's description is known: the gain structure, the start-time edges, the facts each webhook writes and reads.
- *Failure mode:* an edge no object records, such as a webhook's need for DNS, has to be asked of its owners. The test is cheap once the description is complete, and completing it is the expensive part.

**Claim.** An omission can only hide an assumption, order or state failure, while an omitted coupling moves the signal's verdict either way.
- *Assumption:* omissions that drop needs, prerequisites, informers or couplings, with value links for the order.
- *Failure mode:* a description that records a need or a coupling that is not there errs the other way. A match link or a conflict left out of the order's description is outside the proposition, since neither is a prerequisite.

**Claim.** The spectral radius of the start-time graph is one for simple loops and above one where cycles interlock.
- *Assumption:* a need is a zero-or-one entry, every one counted alike.
- *Failure mode:* the statement holds for every graph, by the Perron-Frobenius theory of nonnegative matrices. The closeness to Proposition 25's ratio is measured on random graphs of 1,000 components and unproved.

**Claim.** Each seam has a ratio that exceeds one where it binds, and only the shared state's grows with the nodes.
- *Assumption:* the laws of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md) and [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) as each states them: a steady load for the signal, headroom held as a share of the workload for the time scale, informers that come with nodes for the state.
- *Failure mode:* headroom bought as a fixed number of slots makes the time ratio grow with the workload too. The state's ratio is a necessary condition for a storm, so a ratio above one says a storm can start, without saying that one will.

**Claim.** The audit's verdicts on the specimens.
- *Assumption:* the specimens and their numbers as each of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) stated them.
- *Failure mode:* each verdict is a property of its specimen, and a different cluster has different verdicts.

**Claim.** A rename repairs the audited chain only if the pin and the signer opt in to reinvocation.
- *Assumption:* the audited cluster's three webhooks and names, two passes.
- *Failure mode:* names that sort the whole chain in order repair it at any policies. A pin that pins only the application image, leaving injected ones alone, is not a dependent of the injector.

**Claim.** A cluster assembled from widely installed projects at their shipped defaults fails the assumption and order tests.
- *Assumption:* the default installations read in [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md), each project in its own namespace, Kyverno with a policy on Pods, and the default configuration and release names.
- *Failure mode:* operators often change these defaults, and a cluster without Kyverno or without Consul has no start-time cycle among these projects.

**Claim.** Verification at small scale finds four of the five seams, and the shared state only if the backlog is kept.
- *Assumption:* the small-scale hypothesis as Kivi states and tests it for controller interactions, the shared state's law as a ratio of forced work to capacity, and headroom held in proportion to the pods, without which a small test covers rounds the full cluster does not.
- *Failure mode:* a seam with a threshold in absolute numbers, such as a fixed queue length, would need its own scaling rule. None of the five has one except through the backlog.

**Claim.** Moving the horizontal target into the rest band fixes the drift and slows the surge, and moving the horizontal loop to a load metric fixes both.
- *Assumption:* the specimens of [Two Setpoints for One Number](@/blog/2026-11-01/index.md) and [Headroom Bought by the Round](@/blog/2026-11-08/index.md), limit equal to request. The load is counted on arrival, before any pod serves it, so that it neither saturates nor depends on the CPU request.
- *Failure mode:* a load metric counted from requests served saturates like utilization and inherits the CPU request. Spare node slots absorb some of the extra rounds, as the simulation shows.

**Claim.** Every setting that rests the pair on a shared CPU metric needs at least {% katex() %}\lceil \ln(k u_r)/\ln 2 \rceil{% end %} rounds for a {% katex() %}k{% end %}-fold surge.
- *Assumption:* the limit equal to the request, the default scale-up policy with four or more replicas, pods not yet ready counted at zero, and a resting utilization {% katex() %}u_r \ge 1/2{% end %}. The numbers take a steady load, where {% katex() %}u_r = v{% end %}. A vertical loop that leaves requests within a band of its target rests anywhere from {% katex() %}v(1-\delta_v){% end %}, and the count is then read at that utilization.
- *Failure mode:* a scale-up policy that allows more than doubling at a sync, or a limit above the request, raises the cap. The load metric is outside the proposition because it does not saturate.

**Claim.** The storm's onset falls in proportion to the list level's share of the server.
- *Assumption:* the specimen's informers, a sudden trigger, the wait limit, and no borrowing between levels.
- *Failure mode:* borrowing lends idle seats to the list level and raises its onset while the rest of the server is quiet.

**Claim.** The default priority levels protect heartbeats and lower the storm's threshold, and failing open with a validating check moves the start-time edge.
- *Assumption:* the default flow schemas and shares, no borrowing, the specimen of [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), and a validating check that tests for the mutation the mutating webhook makes.
- *Failure mode:* borrowing from idle levels raises the threshold while the rest of the server is quiet. A validating check whose exemptions match the mutating webhook's exactly holds no rejection edge to it.

**Claim.** Seven of the ten pairs of seams have a coupling the models establish, and three are named but not computed.
- *Assumption:* the specimens, the surveyed defaults and the fixes [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) measured.
- *Failure mode:* a cluster with other projects or other fixes has couplings this table does not list. "Not computed" means unmeasured, and the coupling may still exist.

**Claim.** Every supervisor shares state with what it regulates, and three of the series' five controllers failed where their models were incomplete.
- *Assumption:* the controllers as each of [Two Setpoints for One Number](@/blog/2026-11-01/index.md), [Headroom Bought by the Round](@/blog/2026-11-08/index.md), [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md), [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) and [The Second Pass Is the Last](@/blog/2026-11-29/index.md) modeled them, and Definition 0's five components.
- *Failure mode:* a controller with a complete model can still fail on its own time scale or actuator range, as the hold of [A Watch Delayed Becomes a List](@/blog/2026-11-15/index.md) and the requisite variety of [Two Setpoints for One Number](@/blog/2026-11-01/index.md) showed. The theorem says a model is necessary and stops short of sufficient.

**Claim.** A supervisor that fixes seams one at a time in order of their ratios can reopen a seam it fixed, and ends far from the coupling-aware choice.
- *Assumption:* the deployment of [Two Setpoints for One Number](@/blog/2026-11-01/index.md) and [Headroom Bought by the Round](@/blog/2026-11-08/index.md), the smallest one-setting fix for each seam, and headroom as the time seam's fix.
- *Failure mode:* a greedy supervisor offered the load metric as a one-setting change would choose it and match the joint choice. The gap is a property of the fixes it is offered.

**Claim.** Published defaults contain pairs of injectors that strand every chart of a cluster holding both, while every check of one or two charts passes all but the injectors.
- *Assumption:* the thousand most starred Helm charts on Artifact Hub rendered at their defaults, charts drawn at random, each in a namespace that carries only its name, and the one self-loop set aside.
- *Failure mode:* real clusters choose their charts. The most starred 300 together strand nothing, and labels or narrowed selectors change the edges.

</details>

### What Is Left Open

Three questions are left open on purpose, and all are larger than one post. The relative gain of this series is the steady-state one. [Two Setpoints for One Number](@/blog/2026-11-01/index.md) followed one fix through its transit, and found that it stops the drift without undoing it. How the other seams behave while loops at different speeds are still moving is a question for dynamic analysis. And the five seams were chosen from what the documentation warns about. Whether they are all the seams a control plane has is not something a list of warnings can settle. Three of the ten pairs of seams are named but not computed: the signal with the state, the signal with the order, and the time scale with the assumption.

{% cognitive_map(root="Every Pair Passes") %}
{
  "groups": [
  {"theme": "The Size of an Interaction", "c": "mint", "points": [
    [1, "Warnings Name Pairs", "Every warning the series quoted names two mechanisms, and a pairwise review of a dozen mechanisms is already sixty-six checks and sees only seams of size two."],
    [2, "Size Defined", "A set has an interaction of size n when its seam test fails and every proper subset passes, and a t-wise check misses every size above t."]
  ]},
  {"theme": "Seams of Every Size", "c": "sky", "points": [
    [3, "Signal", "n symmetric loops are singular at coupling -1/(n - 1) while every proper subset is regular. Pairs read 1/(1 - alpha^2), near one, and n - 1 loops read 2(n - 1)/n, below two."],
    [4, "Assumption and Order", "A start-time cycle of n is broken by removing any member, and a chain of n webhooks with inversions at both ends needs three passes while every subset needs two."],
    [5, "No Subset Check Certifies", "For these three seams and any t, a system exists on which every t-wise check passes and the seam's test fails."],
    [6, "One Pass per Inversion, on Every Path", "In a given order, admission needs one plus the most inversions along any path of facts. Checked against simulation on 1,534 orders of 150 random graphs, the count never disagrees."],
    [7, "The Size of a Seam, Computed", "A seam's size is the smallest failing set: a principal minor that is not positive, the shortest start-time cycle, the closure of a high-rank fact, the fewest heaviest informers. The series' systems have sizes 2, 2, 3 and 2, and random loops never have size 2. Deciding failure is polynomial for every seam, while locating the signal's smallest set is co-NP-complete."]
  ]},
  {"theme": "Whole-System Tests", "c": "peach", "points": [
    [8, "How Often No Pair Shows It", "In random systems that fail with every webhook opted in, every pair passes in 0.8637 to 0.9788 of webhook orders. Loops weaker in their couplings than in their own gains never show a reversal in any pair. Start-time cycles hide from pairs in 7 to 18% of stranding graphs."],
    [9, "At the Defaults", "With webhooks keeping the default reinvocation policy at the survey's rate, failing cases rise from 675 to 3,637 among three webhooks and from 4,587 to 17,209 among four, mostly of size two. Every pair still passes in 0.2117 and 0.3139 of them."],
    [10, "Cheap Tests", "One matrix inversion for the signal, arithmetic for time scale and state, strongly connected components for the assumption, a longest path over facts for the order."],
    [11, "The Frontier", "For the assumption, order and state, where the description is complete, the whole-system test dominates every t-wise review. Where none exists, combinatorial testing is what remains."],
    [12, "Omissions Err Toward Passing", "On a description that leaves things out, the assumption, order and state tests can only miss a failure, never invent one, while an omitted coupling moves the signal's verdict either way. A fifth of the needs missing reports 265 of 567 stranded components, and one coupling missing passes 85.5% of failing three-loop systems."],
    [13, "Order as Configuration", "The design of manifest-based admission configuration accepts that operators rely on webhook order and offers a setting to keep it. That setting, with the reinvocation policies and the facts, is the description the order test reads."]
  ]},
  {"theme": "Scale and Ratio", "c": "rose", "points": [
    [14, "The Binding Constraint Moves With Scale", "Each seam has its own scale variable and its own transition: the tail of usage, the tail exponent of surges, the backlog, the density of start-time needs, the length of webhook chains. Only the state's grows with the number of nodes, so the seam that binds first is whichever variable is nearest its transition. Each seam also carries a memory its formal model omits, and TLC confirms each formal side: every contract holds alone and the composite fails."],
    [15, "One Ratio per Seam", "Each seam reads a ratio that exceeds one where it binds. The assumption's is the spectral radius of the start-time graph, one for simple loops and above one where cycles interlock. Only the state's grows with the nodes. A test at a tenth of the scale keeps four verdicts, and the storm only on a tenth of the capacity."],
    [16, "Small Scale Keeps the Ratio", "Sieve tests one controller at a time and Kivi model-checks several at small scale, at most 3 nodes and 6 pods in its cases. Four seams show at small scale, and the shared state only in a model that shrinks capacity with clients."]
  ]},
  {"theme": "The Audit", "c": "mint", "points": [
    [17, "Order of Binding", "Signal and order bind at steady state, time scale at a surge, state at an overload, assumption at a failure or a drain."],
    [18, "The Specimens", "A target outside the band doubles the replicas every 99.9 to 109.5 hours. Names that run a signer before its injector need three passes against two. A thirtyfold surge takes 1,200 s where a node loop that saw the final need would take 570. A list cost 14% short of a storm gives a second wave with five minutes of history and a storm with 150 seconds, and every full restart strands the cycle."],
    [19, "Two Settings for One Order", "The audited chain is repaired by a rename only if the pin and the signer opt in to reinvocation. At the projects' defaults the names must sort the whole chain in order, one order of six."],
    [20, "A Cluster Built From Defaults", "At shipped defaults Kyverno and Consul form a start-time cycle that strands twelve of fifteen components after a full restart. Readers that run once miss the containers of injectors whose names sort after theirs."]
  ]},
  {"theme": "Fixes and Controllers", "c": "sky", "points": [
    [21, "A Fix Can Move Another Seam", "Moving the target into the rest band fixes the drift and takes the surge from 1,200 to 4,200 or 7,950 seconds. Every setting that rests the pair needs at least five rounds for a thirtyfold surge, 1,500 seconds with no free slots, whatever its target. A scale-up tolerance that fixes it costs one round, 1,290 to 1,500. Moving the loop to a load metric counted on arrival fixes both, 350 seconds. A fix is a mechanism, and its parameters must be re-tested. Kyverno's option to fail open removes a start-time cycle and lets objects through unpinned while Kyverno is down."],
    [22, "Two Defaults That Trade Seams", "The default priority levels keep heartbeats out of a list storm and leave the kubelets' lists 30 of 245 shares. So their storm starts from a list cost of 14, against 113. The onset falls in proportion to the share, at a forced backlog between 2,254 and 2,310 seconds. Failing open with a validating check blocks the same pods as failing closed and moves the edge to the validator."],
    [23, "All Ten Pairs", "Seven of the ten pairs of seams have a coupling the models establish, and three are named but not computed. The orchestrator costs 4.24 requests per object at seven webhooks, and nodes held as headroom add kubelets to the forced list work. Three settings break the Kyverno and Consul cycle, each leaving a different set of pods outside one webhook. Excluding Consul's namespace beats failing open exactly when Consul's share of admissions is below the share that arrives while Kyverno is down."],
    [24, "The Controllers Are Mechanisms Too", "A supervisor that reads what a mechanism writes and sets what it reads shares state with it both ways. Three of the series' five controllers failed where their models were incomplete: a capped count, a classifier blind to streams, 5% of a graph unseen. That is consistent with Conant and Ashby's good-regulator theorem."],
    [25, "A Supervisor for the Whole", "Fixing seams in order of their ratios, each with its own smallest fix, reopens the first. A buffer of 112 slots brings a surge to 570 s, the target moved to 0.8 sends it to 2,100 s, and 218 slots bring it back to 1,470 s. Reading the couplings chooses the load metric, no slots and 350 s. The supervisor's seams are the description it reads, the order of its actions, and the signal it cannot localize."],
    [26, "What Is Not Claimed", "No general composition theorem is claimed. Other shared things may have seams too, and the steady-state relative gain says nothing about transit."]
  ]}
]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**The Size of an Interaction**

1. Every warning the series quoted names two mechanisms, and a pairwise review of a dozen mechanisms is already sixty-six checks and sees only seams of size two.
2. A set has an interaction of size {% katex() %}n{% end %} when its seam test fails and every proper subset passes, and a {% katex() %}t{% end %}-wise check misses every size above {% katex() %}t{% end %}.

**Seams of Every Size**

3. {% katex() %}n{% end %} symmetric loops are singular at coupling {% katex() %}-1/(n-1){% end %} while every proper subset is regular. Pairs read {% katex() %}1/(1-\alpha^2){% end %}, near one, and {% katex() %}n-1{% end %} loops read {% katex() %}2(n-1)/n{% end %}, below two.
4. A start-time cycle of {% katex() %}n{% end %} is broken by removing any member, and a chain of {% katex() %}n{% end %} webhooks with inversions at both ends needs three passes while every subset needs two.
5. For these three seams and any {% katex() %}t{% end %}, a system exists on which every {% katex() %}t{% end %}-wise check passes and the seam's test fails.
6. In a given order, admission needs one plus the most inversions along any path of facts. Checked against simulation on 1,534 orders of 150 random graphs, the count never disagrees.
7. A seam's size is the smallest failing set: a principal minor that is not positive, the shortest start-time cycle, the closure of a high-rank fact, the fewest heaviest informers. The series' systems have sizes 2, 2, 3 and 2, and random loops never have size 2. Deciding failure is polynomial for every seam, while locating the signal's smallest set is co-NP-complete.

**Whole-System Tests**

8. In random systems that fail with every webhook opted in, every pair passes in 0.8637 to 0.9788 of webhook orders. Loops weaker in their couplings than in their own gains never show a reversal in any pair. Start-time cycles hide from pairs in 7 to 18% of stranding graphs.
9. With webhooks keeping the default reinvocation policy at the survey's rate, failing cases rise from 675 to 3,637 among three webhooks and from 4,587 to 17,209 among four, mostly of size two. Every pair still passes in 0.2117 and 0.3139 of them.
10. One matrix inversion for the signal, arithmetic for time scale and state, strongly connected components for the assumption, a longest path over facts for the order.
11. For the assumption, order and state, where the description is complete, the whole-system test dominates every {% katex() %}t{% end %}-wise review. Where none exists, combinatorial testing is what remains.
12. On a description that leaves things out, the assumption, order and state tests can only miss a failure, never invent one, while an omitted coupling moves the signal's verdict either way. A fifth of the needs missing reports 265 of 567 stranded components, and one coupling missing passes 85.5% of failing three-loop systems.
13. The design of manifest-based admission configuration accepts that operators rely on webhook order and offers a setting to keep it. That setting, with the reinvocation policies and the facts, is the description the order test reads.

**Scale and Ratio**

14. Each seam has its own scale variable and its own transition: the tail of usage, the tail exponent of surges, the backlog, the density of start-time needs, the length of webhook chains. Only the state's grows with the number of nodes, so the seam that binds first is whichever variable is nearest its transition. Each seam also carries a memory its formal model omits, and TLC confirms each formal side: every contract holds alone and the composite fails.
15. Each seam reads a ratio that exceeds one where it binds. The assumption's is the spectral radius of the start-time graph, one for simple loops and above one where cycles interlock. Only the state's grows with the nodes. A test at a tenth of the scale keeps four verdicts, and the storm only on a tenth of the capacity.
16. Sieve tests one controller at a time and Kivi model-checks several at small scale, at most 3 nodes and 6 pods in its cases. Four seams show at small scale, and the shared state only in a model that shrinks capacity with clients.

**The Audit**

17. Signal and order bind at steady state, time scale at a surge, state at an overload, assumption at a failure or a drain.
18. A target outside the band doubles the replicas every 99.9 to 109.5 hours. Names that run a signer before its injector need three passes against two. A thirtyfold surge takes 1,200 s where a node loop that saw the final need would take 570. A list cost 14% short of a storm gives a second wave with five minutes of history and a storm with 150 seconds, and every full restart strands the cycle.
19. The audited chain is repaired by a rename only if the pin and the signer opt in to reinvocation. At the projects' defaults the names must sort the whole chain in order, one order of six.
20. At shipped defaults Kyverno and Consul form a start-time cycle that strands twelve of fifteen components after a full restart. Readers that run once miss the containers of injectors whose names sort after theirs.

**Fixes and Controllers**

21. Moving the target into the rest band fixes the drift and takes the surge from 1,200 to 4,200 or 7,950 seconds. Every setting that rests the pair needs at least five rounds for a thirtyfold surge, 1,500 seconds with no free slots, whatever its target. A scale-up tolerance that fixes it costs one round, 1,290 to 1,500. Moving the loop to a load metric counted on arrival fixes both, 350 seconds. A fix is a mechanism, and its parameters must be re-tested. Kyverno's option to fail open removes a start-time cycle and lets objects through unpinned while Kyverno is down.
22. The default priority levels keep heartbeats out of a list storm and leave the kubelets' lists 30 of 245 shares. So their storm starts from a list cost of 14, against 113. The onset falls in proportion to the share, at a forced backlog between 2,254 and 2,310 seconds. Failing open with a validating check blocks the same pods as failing closed and moves the edge to the validator.
23. Seven of the ten pairs of seams have a coupling the models establish, and three are named but not computed. The orchestrator costs 4.24 requests per object at seven webhooks, and nodes held as headroom add kubelets to the forced list work. Three settings break the Kyverno and Consul cycle, each leaving a different set of pods outside one webhook. Excluding Consul's namespace beats failing open exactly when Consul's share of admissions is below the share that arrives while Kyverno is down.
24. A supervisor that reads what a mechanism writes and sets what it reads shares state with it both ways. Three of the series' five controllers failed where their models were incomplete: a capped count, a classifier blind to streams, 5% of a graph unseen. That is consistent with Conant and Ashby's good-regulator theorem.
25. Fixing seams in order of their ratios, each with its own smallest fix, reopens the first. A buffer of 112 slots brings a surge to 570 s, the target moved to 0.8 sends it to 2,100 s, and 218 slots bring it back to 1,470 s. Reading the couplings chooses the load metric, no slots and 350 s. The supervisor's seams are the description it reads, the order of its actions, and the signal it cannot localize.
26. No general composition theorem is claimed. Other shared things may have seams too, and the steady-state relative gain says nothing about transit.

</details>

Write down the system once: which loops act on which outputs, which components need which others to start, which webhooks write and read which fields, and the names of their configurations. Invert the gain matrix and read its diagonal. Find the strongly connected components of the start-time graph and the webhooks that reject their own pods. Sort the mutating configurations by name and count the inversions on the worst path of facts. Size the headroom against the largest surge and the backlog against the history. Then fix the seams in the order they bind, starting with the ones that fail at steady state.

The deployment that opened this series still reads 51% against a target of 50%. Each autoscaler passes its own test, and only a test of what they share says why.

---
<sup>[1]</sup> The Kubernetes Authors (2026). *Kubernetes autoscaler documentation,* Kubernetes SIG Autoscaling: *Vertical Pod Autoscaler* pages *README* and *Known limitations*, and the *Cluster Autoscaler FAQ*.

<sup>[2]</sup> The Kubernetes Authors (2026). *Kubernetes documentation: admission webhooks and flow control.* kubernetes.io, pages *Admission Webhook Good Practices* and *API Priority and Fairness*.

<sup>[3]</sup> Tang, L., Bhandari, C., Zhang, Y., Karanika, A., Ji, S., Gupta, I. & Xu, T. (2023). *Fail through the Cracks: Cross-System Interaction Failures in Modern Cloud Systems.* Proceedings of the Eighteenth European Conference on Computer Systems (EuroSys 23). doi:10.1145/3552326.3587448.

<sup>[4]</sup> Sun, X., Luo, W., Gu, J.T., Ganesan, A., Alagappan, R., Gasch, M., Suresh, L. & Xu, T. (2022). *Automatic Reliability Testing for Cluster Management Controllers.* 16th USENIX Symposium on Operating Systems Design and Implementation (OSDI 22).

<sup>[5]</sup> Gu, J.T., Sun, X., Zhang, W., Jiang, Y., Wang, C., Vaziri, M., Legunsen, O. & Xu, T. (2023). *Acto: Automatic End-to-End Testing for Operation Correctness of Cloud System Management.* Proceedings of the 29th ACM Symposium on Operating Systems Principles (SOSP 23). doi:10.1145/3600006.3613161. With the same group's later work on controller reliability: Sun, X., Ma, W., Gu, J.T., Ma, Z., Chajed, T., Howell, J., Lattuada, A., Padon, O., Suresh, L., Szekeres, A. & Xu, T. (2024). *Anvil: Verifying Liveness of Cluster Management Controllers.* OSDI 24. Gu, J.T., Tang, Z., Su, Y., Stoica, B.A., Sun, X., Zheng, W.X., Zhang, Y., Rahman, A., Wang, C. & Xu, T. (2026). *Who Watches the Watchers? On the Reliability of Softwarizing Cloud Application Management.* NSDI 26, 1171-1190. Cai, Z.C., Date, N., Gu, J.T., Rivera, C., Chajed, T., Padon, O., Xu, T. & Sun, X. (2026). *Welder: Compositional Liveness Verification of Cluster Control Planes.* SOSP 26, Sections 3 and 8. doi:10.1145/3830418.3843868.

<sup>[6]</sup> Liu, B., Lim, G., Beckett, R. & Godfrey, P.B. (2024). *Kivi: Verification for Cluster Management.* 2024 USENIX Annual Technical Conference (USENIX ATC 24).

<sup>[7]</sup> Calder, M., Kolberg, M., Magill, E.H. & Reiff-Marganiec, S. (2003). *Feature interaction: a critical review and considered forecast.* Computer Networks 41(1), 115-141. doi:10.1016/S1389-1286(02)00352-3.

<sup>[8]</sup> Leveson, N.G. (2012). *Engineering a Safer World: Systems Thinking Applied to Safety.* The MIT Press. doi:10.7551/mitpress/8179.001.0001.

<sup>[9]</sup> Grosdidier, P., Morari, M. & Holt, B.R. (1985). *Closed-Loop Properties from Steady-State Gain Information.* Industrial & Engineering Chemistry Fundamentals 24(2), 221-235. doi:10.1021/i100018a015.

<sup>[10]</sup> Campo, P.J. & Morari, M. (1994). *Achievable Closed-Loop Properties of Systems under Decentralized Control: Conditions Involving the Steady-State Gain.* IEEE Transactions on Automatic Control 39(5), 932-943.

<sup>[11]</sup> Tarjan, R.E. (1972). *Depth-first search and linear graph algorithms.* SIAM Journal on Computing 1(2), 146-160.

<sup>[12]</sup> Coxson, G.E. (1994). *The P-matrix problem is co-NP-complete.* Mathematical Programming 64, 173-178. doi:10.1007/BF01582570.

<sup>[13]</sup> Kuhn, D.R., Wallace, D.R. & Gallo, A.M. (2004). *Software Fault Interactions and Implications for Software Testing.* IEEE Transactions on Software Engineering 30(6), 418-421. doi:10.1109/TSE.2004.24.

<sup>[14]</sup> The Kubernetes Authors (2026). *KEP-5793: Manifest Based Admission Control Config.* Kubernetes enhancement proposal, alpha in 1.36, beta in 1.37, latest milestone v1.38, section *Mutating Webhook Merge Order*.

<sup>[15]</sup> Desai, A., Gupta, V., Jackson, E., Qadeer, S., Rajamani, S. & Zufferey, D. (2013). *P: Safe Asynchronous Event-Driven Programming.* Proceedings of the 34th ACM SIGPLAN Conference on Programming Language Design and Implementation (PLDI 2013), 321-332. doi:10.1145/2491956.2462184.

<sup>[16]</sup> The Artifact Hub Authors (2026). *Artifact Hub.* A Cloud Native Computing Foundation project indexing Kubernetes packages, through its packages API, Helm charts sorted by stars, retrieved 30 November 2026. The experiment renders the 1,000 most starred charts at their default values with Helm v3.16.4.

<sup>[17]</sup> The Kubernetes Authors (2026). *Kubernetes 1.37.* The Kubernetes project: the priority levels and flow schemas that API Priority and Fairness installs by default.

<sup>[18]</sup> Kyverno Authors (2026). *Customization,* kyverno.io, the option that forces every webhook to fail open, and *Kyverno v1.19.* kyverno.io.

<sup>[19]</sup> Kephart, J.O. & Chess, D.M. (2003). *The Vision of Autonomic Computing.* IEEE Computer 36(1), 41-50. doi:10.1109/MC.2003.1160055.

<sup>[20]</sup> Conant, R.C. & Ashby, W.R. (1970). *Every Good Regulator of a System Must Be a Model of That System.* International Journal of Systems Science 1(2), 89-97. doi:10.1080/00207727008920220.
