+++
authors = ["Yuriy Polyulya"]
title = "The Guarantee Nobody Breaks"
description = "Each component promises to start once the other is up, and each keeps its word. After a full restart the cluster stays down anyway, everyone politely waiting for someone else to move, a state the documentation calls a deadlock. This post finds when such cycles bind, why checking components in isolation sees a missing dependency but never the cycle, and how widely installed projects form such a cycle at their defaults. Recovery needs a component whose promise asks for nothing."
date = 2026-11-22
updated = 2026-12-06
slug = "correct-in-isolation-part4-the-guarantee-nobody-breaks"
draft = false

[taxonomies]
tags = ["distributed-systems", "kubernetes", "control-theory", "formal-methods", "systems-thinking"]
series = ["correct-in-isolation"]

[extra]
update_note = "Census and scale data refreshed for the full series release"
toc = false
series_order = 4
series_title = "Correct in Isolation: Why Correct Parts Fail Together, and How to Find the Seams"
series_repo = "https://github.com/immediatus/experiments/tree/main/correct-in-isolation"
series_doi = "10.5281/zenodo.24808324"
repo = "https://github.com/immediatus/experiments/blob/main/correct-in-isolation/docs/part4-the-guarantee-nobody-breaks.md"
series_description = """<div class="series-lede">When every part meets its contract, the contract stops describing the system.</div>The most dangerous sentence in a design review is "every component is correct", because it is usually true. Every mechanism in a control plane passes its own tests, and its documentation warns about the pairings its authors thought of. This series is about the rest: the signal, the clock, the queue, the assumption and the order that correct parts share and nobody owns. Each part finds where the whole fails while every part keeps its word, and prices the patch the documentation offers. The last shows why a review of pairs finds the cause but not the blast radius, and what to test instead. Behind it is an open archived experiment: Kubernetes' documented rules simulated against exact math and formal models, measured on public cloud traces and the most starred Helm charts. Its admission failures are replayed, and sustained re-listing observed, on Kubernetes' own API server. Its models and simulations rerun byte for byte, and every part names the cluster observation that would prove it wrong."""
+++

A cluster comes back after every node in one zone was replaced at once. The admission webhook that checks new pods ran three replicas, all in that zone, and all three are gone. Its Deployment asks for new pods. Each new pod needs admission, and admission needs the webhook, which is not running. The request fails, the Deployment tries again, and the request fails again. Nothing is broken in the usual sense. Every component is doing exactly what its documentation promises.

For a reader new to Kubernetes, a few terms carry the post. A pod is one running copy of a service, and pods run on nodes, the machines of a cluster, grouped into zones. A Deployment keeps a set number of identical pods, its replicas, through a ReplicaSet, the controller that creates missing pods and retries a creation that fails. Before the API server accepts a new pod it calls its admission webhooks, services that may change or reject the pod. A webhook that fails closed makes the server reject any request the webhook cannot be reached for; one that fails open lets the request through unchecked. A namespace is a named partition of the cluster, and the system namespace holds the cluster's own components, cluster DNS among them.

The Kubernetes documentation describes this case in one sentence: "Two webhooks check each other's Pods. If both webhooks become unavailable at the same time, neither webhook can start"{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. The same page describes a second way to reach the same place, in which the webhook is running and rejects the pods it would need to replace itself. The two look alike from outside. They are different failures, they bind under different conditions, and the documented fixes treat them differently.

Two widely installed projects, the Kyverno policy engine and the injector of the Consul service mesh, a webhook that adds a helper container to every pod it admits, form such a cycle at the settings they ship once one policy on pods is added. A full restart of the fifteen components the experiment models then leaves twelve down.

This post works through both on the series' specimen: a cluster of nine nodes in three zones, running an admission webhook, cluster DNS and an application. The admission rules are taken as documented. Numbers come from a model of that specimen, and the conditions do not depend on it.

Every component in these failures keeps its guarantee. That is the part of the problem a check cannot see, and the reason this post is about an assumption rather than a fault.

A cluster also grows, and the post ends by asking what happens to these cycles as it does, and what a controller that acts at restart can and cannot repair.

<div class="recap-box">
<span class="recap-label">In brief</span>
<ul>
<li><strong>The belief.</strong> Every component passes its own checks, so the cluster recovers from any failure each component can survive.</li>
<li><strong>The mechanism.</strong> A webhook that must be running to admit the pods it needs to start forms a start-time cycle; a webhook that rejects its own pods cannot replace a lost replica.</li>
<li><strong>The size.</strong> Two for webhooks that need each other, which a check of that pair finds; three for an application beside them, since every pair that includes the application recovers.</li>
<li><strong>The law.</strong> Recovery stops exactly at components on a cycle whose members all lost every replica, and at those that need one.</li>
<li><strong>The bill.</strong> Modelled at their defaults, a policy engine and a mesh injector strand twelve of fifteen components; among published Helm charts, four webhooks that match nearly every pod can form six such cycles.</li>
<li><strong>The gap.</strong> Each guarantee holds, but recovery is a promise that something eventually happens, which no check of one component covers; in random dependency graphs a large stranded core appears near one need per component, earlier with hubs.</li>
<li><strong>The intervention.</strong> A controller that suspends a few components' needs at restart frees the core, 761 components with 64 suspended. Planning on the needs it can see, it leaves 601 stranded when 5% are unseen, and a second restart that reads the refusals frees them all.</li>
<li><strong>Where you stand.</strong> A dry-run creation of a webhook's own pod: a denial means a rejection edge that the first drain of a node binds. Webhooks that fail closed and match each other's pods form a cycle.</li>
</ul>
</div>

<details>
<summary>Results from earlier series this part uses</summary>

- Proposition 66 of [The Constraint Sequence and the Handover Boundary](@/blog/2026-02-19/index.md#prop-66): a valid sequence exists if and only if the prerequisite graph is acyclic.

</details>

<details>
<summary>Notation used in this part</summary>

Each part's symbols are its own: a letter that appears in another part, such as {% katex() %}\lambda{% end %} or {% katex() %}r{% end %}, means there only what that part's list says.

**A shared assumption**

- {% katex() %}Q{% end %}, {% katex() %}K{% end %} and {% katex() %}Z{% end %} - the nodes of a cluster, the nodes that fail, and the distinct nodes the replicas of a start-time cycle occupy
- {% katex() %}n_w{% end %} and {% katex() %}a_w{% end %} - a webhook's replicas, and the minimum its disruption budget keeps available
- {% katex() %}n_a{% end %} and {% katex() %}\tau_f{% end %} - the replicas of an application the webhook checks, and a node's mean time between failures
- {% katex() %}j{% end %} - the number of the application's replicas a drain takes down
- {% katex() %}T{% end %} and {% katex() %}i{% end %} - the moment a component that others wait for becomes ready, and the count of a waiting component's retries
- {% katex() %}\bar{k}{% end %} - the mean number of needs per component in a random start-time graph
- {% katex() %}k_{\text{in}}{% end %} and {% katex() %}k_{\text{out}}{% end %} - its in-degree, the components that need it, and its out-degree, the components it needs
- {% katex() %}\omega{% end %} - a component's weight in a random start-time graph with hubs, which scales both its degrees
- {% katex() %}F{% end %} - the set of components into which the restart controller relaxes every start-time edge, so that whatever needs them may start without them
- {% katex() %}n{% end %} - the number of charts installed together in a cluster assembled from the census
- {% katex() %}\phi{% end %} - the probability that one call to a failing webhook fails
- {% katex() %}\lambda = 1/\tau_f{% end %} and {% katex() %}w{% end %} - the rate at which a node fails, and how long a lost replica stays down

**The tags**

- L1 · Bound, L2 · Fit, L3 · Estimate and L4 · Measured - the tag on each paragraph: a proof or a cited fact, a judgment or approximation the text argues for, a worked example computed from the model, and a number read from real data, such as a public trace, the census of published charts or a run of released Kubernetes binaries
- *The numbers in full* - a drawer after a result holds every figure behind it; the body is the authority, and In brief, the map, the ledger and the claim drawer summarize it

</details>

## Two Components That Need Each Other

{{ layer(n=2, type="Fit", id="what-they-share") }}The earlier parts of this series followed a signal, a time scale and state that two mechanisms share. Here the shared thing is an assumption. Every component that admits, schedules or resolves something for the others assumes the others are already running, and guarantees its own behavior only under that assumption. The guarantee is conditional, and the condition is another component's state.

<details>
<summary>Series terms used below: seam, binding, history statistic, specimen</summary>

A seam is something two correct mechanisms share and neither owns: a signal, a time scale, state, an assumption or an order. A seam binds when its failure condition first comes true in a running system. A seam's history statistic, after Definition 5 of [Two Setpoints for One Number](@/blog/2026-11-01/index.md#def-5), is the least summary of the past that, added to what a dashboard shows, predicts what the composite does next. Each part works one specimen, a small modeled cluster whose numbers the text carries throughout.

</details>

{{ layer(n=2, type="Fit", id="why-conditional") }}A conditional guarantee is the honest kind. A webhook cannot promise to admit a pod while it is not running, and DNS cannot resolve names while the pods that serve it are gone. Each component's documentation states what it does when its inputs are present, and that is all a component can state. The trouble starts when the inputs of one component are the outputs of another, and the outputs of that one are inputs of the first.

{{ layer(n=1, type="Bound", id="prior-runtime-cycle") }}The topological core of that trouble is already established. [The Constraint Sequence and the Handover Boundary](@/blog/2026-02-19/index.md) proved that a valid sequence exists if and only if the prerequisite graph is acyclic. It also showed that a runtime graph can contain a cycle the development graph does not, which deadlocks a cold start. This post takes that result as given. What it adds is what the earlier post left open for a real control plane. Components have replicas that fail in part, and the edges are read from documented configuration. No check of one component at a time can see the cycle, and each documented fix has a price.

## The Belief: A Cluster of Passing Components Recovers

{{ layer(n=2, type="Fit", id="the-belief") }}The belief is that every component passes its checks, so the cluster recovers. A webhook's tests show that it admits what it should and rejects what it should. Its readiness probe shows that it is serving. Its replicas are spread across zones, so no single failure takes all of them. Each of these checks is meaningful, and each passes on a cluster that, after the wrong failure, never comes back.

{{ layer(n=1, type="Bound", id="default-is-fail") }}The documentation sets the default that makes the cycle possible. "The default `failurePolicy` for an admission webhooks [sic] is `Fail`", and "`Fail` means that an error calling the webhook causes the admission to fail and the API request to be rejected"{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. A webhook that cannot be reached therefore blocks every request it matches, including the requests to create its own replacement pods, unless its configuration keeps it from matching them.

## The Rules, as Documented

{{ layer(n=1, type="Bound", id="self-mutation") }}The good-practices page describes the first way into the failure, under "Avoid self-mutations", a mutation being a webhook's edit to an object it admits. A webhook that runs in the cluster "might cause deadlocks for its own deployment if it is configured to intercept resources required to start its own Pods". Its example is a webhook that rejects pods without a certain label, running in a Deployment whose pods lack it. When a node fails, the replicas still running reject the replacement pods, and "the migration cannot happen". The advice is to "Exclude the namespace where your webhook is running"{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}.

{{ layer(n=1, type="Bound", id="dependency-loops") }}The second way is under "Avoid dependency loops": two webhooks that check each other's pods, or a webhook that intercepts an add-on it depends on, such as a network or storage plugin. "If both the webhook and the dependent add-on become unavailable, neither component can function." The page also advises leaving the system namespace alone{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}.

{{ layer(n=1, type="Bound", id="explicit-rejection") }}One sentence of the admission reference separates the two ways. The failure policy applies to errors in calling the webhook, not to its answers: "An explicit rejection, correctly transmitted, always denies the API request, regardless of the `failurePolicy` setting"{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. A webhook that is down blocks the request when it fails closed, under `Fail`, and lets it through when it fails open, under `Ignore`. A webhook that is up and says no blocks under both.

{{ layer(n=1, type="Bound", id="eviction-rules") }}The last rule belongs to node maintenance. A drain evicts pods through the Eviction API, and that API refuses an eviction that would break a disruption budget, the PodDisruptionBudget, or PDB, that sets how many replicas must stay available. The eviction page also describes what happens when the replacements never arrive. Applications "may enter a broken state", in which evictions keep failing "until you intervene", for example when "new pods do not enter a `Ready` state"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: disruptions and rollouts, kubernetes.io") }}.

> **Physical translation.** A building's front door opens only for a guard who checks badges, and the guard's own badge is renewed at that same door. On a normal day the guard is inside and lets the next guard in. If every guard steps out at once, nobody can be let in, including the guards, and the building stays shut with every rule still in force. A second building has a guard who is always inside but refuses anyone without a certain badge, and the guards' own badges lack it. That building never shuts at once. Each guard who leaves simply cannot be replaced, until there is no guard left.

## Two Kinds of Edge

<span id="def-14"></span>
<details>
<summary>Definition 14 -- Start-Time Edge: one component needs another to admit, schedule or serve the pods it needs in order to start; the need is an availability edge or a rejection edge</summary>

**Definition 14** (Start-Time Edge). *A component A has a start-time edge to a component B when a pod A needs in order to start cannot be created, or cannot start, without B. The edge is an* availability edge *when it binds, blocking A, only while B is down, as for a webhook that fails closed and must answer before A's pod is admitted, or for an add-on A needs in order to run. It is a* rejection edge *when it holds while B is up, as for a running webhook whose rules reject A's pods.*

</details>

{{ layer(n=2, type="Fit", id="why-two-kinds") }}The two kinds behave in opposite ways, and the rest of this post follows from the difference. An availability edge does nothing while its target runs, so it binds only in the rare moment when the target has lost every replica. A rejection edge does nothing while its target is down and binds the whole time its target runs. One is a cold-start problem. The other is a problem every time a pod has to move.


<span id="the-model"></span>
<details>
<summary>The model and its sources: what every result of this post assumes, and where each assumption comes from</summary>

- *Admission* admits a pod only if every matching webhook whose failure policy is Fail answers, with selectors deciding what matches. Source: the admission control documentation.
- *Start* happens for a component once every component it needs is running, and a full restart loses every replica. The model of the start-time graph.
- *A full restart* is any event after which every replica must be created again: nodes replaced, a node pool rebuilt, a cluster restored from backup, every pod evicted. A reboot of nodes that keep their pods is not one, because the kubelet restarts the pods it has without creating new ones, and admission never sees them.
- *Retries* double: a ReplicaSet retries creation with a growing delay, and the kubelet restarts a container from 10 seconds up to 300. Source: the controllers' shared workqueue for the ReplicaSet, and the pod lifecycle documentation for the kubelet.
- *Heartbeats* renew a node's Lease every 10 seconds, retrying from 0.2 seconds up to 7. The kubelet also updates the node's status when it changes, checking every 10 seconds, or every five minutes otherwise, and a node turns unknown after 50 seconds with neither. Source: the nodes and heartbeats documentation.
- *Failures* strike nodes independently, and replicas sit where the default spreading puts them. A modeling choice.

</details>

## Recovery Stops at Cycles

<span id="prop-23"></span>
<details>
<summary>Proposition 23 -- Recovery Stops at Cycles: after a failure, the components that never come back are exactly those on a cycle of availability edges among components that lost every replica, or needing one through such edges</summary>

**Proposition 23** (Recovery Stops at Cycles). *Let a set of nodes fail and come back empty, and let a component be down when every node holding one of its replicas failed. Let a down component start once every component it has an availability edge to has a replica up. Then recovery stops with exactly the down components that lie on a cycle of availability edges among down components, or have a path of such edges to one.*

*Proof.* Recovery is a fixpoint, the state that applying the rule again no longer changes: a down component starts as soon as none of its edges points to a down component. A down component on a cycle of down components never starts, because each member waits for another. A component with a path to such a cycle waits for a component that never starts. Every other down component has edges only to components that start, by induction along the acyclic part of the graph. That is the acyclic-graph argument of Proposition 66 of [The Constraint Sequence and the Handover Boundary](@/blog/2026-02-19/index.md). Components with a replica left are up throughout.

</details>

{{ layer(n=2, type="Fit", id="replicas-change-the-question") }}With replicas, the question is no longer whether a cycle exists but how often it binds. An availability edge to a replicated component binds only when the failure takes every replica, which is the documented "at the same time". Spreading replicas across zones does not remove the cycle. It makes the failures that cover it rarer.

{{ layer(n=3, type="Estimate", id="specimen-recovery") }}The specimen has nine nodes, numbered 0 to 8, in three zones of three: {0, 1, 2}, {3, 4, 5} and {6, 7, 8}. The webhook runs one replica in each zone, on nodes 0, 3 and 6, with DNS on nodes 1 and 4 and the application on nodes 2, 5 and 8. Under the documented practice, a webhook that excludes its own namespace and the system namespace, the cluster recovers from every failure of one node, one zone, two zones and all nodes. A webhook that matches its own pods, with one replica per zone, recovers from everything except a restart of the whole cluster, after which it never comes back. With its three replicas in one zone, a third of the single-zone failures and two thirds of the two-zone failures strand it. A webhook that matches the system namespace and needs cluster DNS to start strands the cluster when the two zones holding DNS fail with it. For replicas in one zone that is a third of the two-zone failures, and it happens again on every full restart.

<span id="prop-24"></span>
<details>
<summary>Proposition 24 -- How Often a Cycle Binds: K random node failures among Q cover a cycle whose replicas occupy Z distinct nodes with probability C(Q - Z, K - Z) / C(Q, K)</summary>

**Proposition 24** (How Often a Cycle Binds). *Let a cycle of availability edges have its members' replicas on {% katex() %}Z{% end %} distinct nodes, and let {% katex() %}K{% end %} of the cluster's {% katex() %}Q{% end %} nodes fail, every set of {% katex() %}K{% end %} equally likely. The cycle binds with probability*

{% katex(block=true) %}
\Pr[\text{bind}] = \binom{Q - Z}{K - Z} \bigg/ \binom{Q}{K}
{% end %}

*zero when {% katex() %}K < Z{% end %} and one when {% katex() %}K = Q{% end %}.*

*Proof.* The cycle binds when the failed set contains all {% katex() %}Z{% end %} nodes. The failed sets that do are the choices of the other {% katex() %}K - Z{% end %} failed nodes from the remaining {% katex() %}Q - Z{% end %}.

</details>

{{ layer(n=3, type="Estimate", id="bind-probabilities") }}In a larger cluster of 100 nodes, with 30 of them failed, a cycle on one node binds with probability 0.300, on three distinct nodes 0.025108, and on six 0.000498.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="bind-probabilities-full") }}With 90 failed the same three spreads give 0.900, 0.726531 and 0.522305. With all 100 failed every spread gives 1.

</details>

{{ layer(n=3, type="Estimate", id="mutual-case") }}The documented case of two webhooks that check each other's pods is a cycle of two members, and Proposition 24 prices its "at the same time". Its replicas occupy the union of the two webhooks' nodes, six distinct nodes for three replicas each. With 30 of 100 nodes failed it binds with probability 0.000498, and with 90 failed with probability 0.522305. A pair that shares nodes occupies fewer of them and binds more often. Placing both webhooks' replicas on the same three nodes brings the first figure to 0.025108, fifty times higher.

{{ layer(n=2, type="Fit", id="rare-not-impossible") }}Spreading makes the deadlock rare and never impossible, and the one failure it cannot help with is the one that matters most. A full restart, after a power loss, a control-plane rebuild or a disaster recovery drill, covers every cycle whatever its spread. The only change that helps there is to remove the edge.

{{ layer(n=2, type="Fit", id="placement-memory") }}The hidden memory of Definition 5, a past that the visible state leaves out, lives here in placement. Whether a failure binds a cycle depends on which nodes hold its members' replicas. That placement is the history of every scheduling decision since the replicas started, rather than a property of the components that are up. Two clusters can run the same components with their replicas spread differently. They then survive the same failure differently, and Proposition 24 prices the difference.

## How Often a Cycle Binds Over Time

{{ layer(n=2, type="Fit", id="per-event-to-rate") }}Proposition 24 prices one failure event. A cluster lives through many, and between them it repairs itself: a replica lost with its node is replaced elsewhere, provided something can admit the replacement. A webhook that must be up to admit its own pods can always replace a replica while another one runs. It binds only at the moment when every replica is down at once.

{{ layer(n=1, type="Bound", id="toleration-window") }}How long a lost replica stays down is documented. Pods are bound to a node for five minutes after it becomes unreachable or not ready, a default grace period, which Kubernetes calls a toleration, given to every pod{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes documentation: pod lifecycle and scheduling, kubernetes.io") }}. The five minutes start once the node is marked unreachable, 50 seconds after its last heartbeat. A replica on a failed node is therefore gone for those 50 seconds, the five minutes, and then as long as its replacement takes to start. With a pod that takes 90 seconds from creation to ready, the series' standard, the window is 440 seconds.

{{ layer(n=1, type="Bound", id="rate-of-binding") }}With node failures independent at rate {% katex() %}\lambda = 1/\tau_f{% end %} and each lost replica down for a window {% katex() %}w{% end %}, a webhook with {% katex() %}n_w{% end %} replicas on distinct nodes binds when a failure finds the other {% katex() %}n_w - 1{% end %} already down. Failures arrive at rate {% katex() %}n_w \lambda{% end %}, and each finds the others down with probability close to {% katex() %}(\lambda w)^{n_w - 1}{% end %}. The mean time to bind is then, to leading order in {% katex() %}\lambda w{% end %},

{% katex(block=true) %}
\mathbb{E}[\text{time to bind}] \approx \frac{1}{n_w \lambda\,(\lambda w)^{n_w - 1}}
{% end %}

and exactly {% katex() %}\tau_f{% end %} for one replica, which binds at its first failure. The correction is of the order of {% katex() %}n_w \lambda w{% end %}, a few hundredths of a percent at real failure rates.

{{ layer(n=3, type="Estimate", id="time-to-bind-numbers") }}With nodes failing on average every 30 days, one replica binds after 30 days on average.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="time-to-bind-numbers-full") }}Two replicas take about 242 years, and three about 950,000. At 90 days between failures the figures are 90 days, about 2,177 years and about 26 million years. At accelerated rates an event simulation can reach the binding, and there the leading term sits below the simulated mean by the expected amount. With a node mean time between failures of 30 units, and down windows of 1 and 0.3 units, the leading term gives 450.0 against a simulated 502.7 and 1,500.0 against 1,528.5 for two replicas; for three replicas with a window of 1 it gives 9,000.0 against 9,924.0.

</details>


{{ layer(n=2, type="Fit", id="what-the-rate-says") }}The rate also says where the risk of an availability cycle actually lives. Independent failures will essentially never take every replica of a replicated webhook within the same few minutes. What does are the events that fail many nodes together: a zone, a power domain, a control-plane rebuild, a full restart. A single-replica webhook is the exception, and a common one. With one replica failing closed and matching its own pods, the first failure of its node strands it, on average within a month.

## Why Every Check Passes

{{ layer(n=2, type="Fit", id="what-a-check-sees") }}Each component's check tests its own guarantee, and its guarantee is conditional on the others. The webhook guarantees to admit pods when it is running. DNS guarantees to resolve names when its pods are up. The application guarantees to serve when it is admitted. A check of one component, with the others assumed, can only test whether that implication holds.

{{ layer(n=1, type="Bound", id="every-guarantee-holds") }}Let each component guarantee to start whenever every component it has an availability edge to is up. On the trace that follows a failure binding a cycle of such edges, every one of those guarantees holds, although the cycle's members never start. A member's edge points to another member, down for the whole trace, so its guarantee's condition is never met and the guarantee holds vacuously. Every other component starts, by Proposition 23, and its guarantee holds because it is met. Nothing here needs proving beyond the definitions. The point is that a check of one component at a time is a check of exactly these guarantees, and on this trace every such check passes.

{{ layer(n=1, type="Bound", id="assume-guarantee") }}This is a known limit of reasoning about components one at a time, and verification has a precise form of it. Abadi and Lamport showed when a system can be proved correct from components each specified under assumptions about the others. Their rule for discharging such circular assumptions needs every component's guarantee to keep holding for one step after its assumption fails, an induction over time{{ cite(ref="4", title="Abadi, M. & Lamport, L. (1995) -- Conjoining Specifications, ACM Transactions on Programming Languages and Systems 17(3), 507-535") }}. McMillan extended circular reasoning of this kind from safety, a promise that nothing bad happens, to liveness, a promise that something good eventually does{{ cite(ref="5", title="McMillan, K.L. (1999) -- Circular Compositional Reasoning about Liveness, CHARME 1999, LNCS 1703") }}. The newest verification of Kubernetes controllers keeps the same boundary. Welder, presented in 2026, composes the liveness proofs of controllers only when their dependencies form no cycle{{ cite(ref="6", title="Cai, Z.C. and seven coauthors (2026) -- Welder: Compositional Liveness Verification of Cluster Control Planes, SOSP 26") }}. Its authors find that rule enough in practice "because controllers typically form an acyclic liveness dependency hierarchy". The shipped defaults read later in this post form a cycle all the same.

{{ layer(n=1, type="Bound", id="sins-of-omission") }}Abadi and Lamport's own example is this post's cycle. Two processes each copy the other's output, and each guarantees that its output eventually equals 1 assuming the other's does. Each guarantee holds, and the composition leaves both outputs unchanged forever. Their first example, in which each guarantees that its output always equals 0, composes soundly. Violations of the eventual properties, in their words, are "sins of omission that do not occur at any particular instant", and "A property that can be made false only by being violated at some instant is called a safety property"{{ cite(ref="4", title="Abadi, M. & Lamport, L. (1995) -- Conjoining Specifications, ACM Transactions on Programming Languages and Systems 17(3), 507-535") }}.

{{ layer(n=1, type="Bound", id="tlc-check") }}TLC, the model checker for TLA+, confirms the reading on the documented mutual case. Two webhooks match each other's pods, with an application behind one of them, after a full restart. Every component's guarantee, that it starts once what it needs is up, holds. The property that every component eventually runs fails, on a trace in which nothing ever starts. With the cycle cut, one webhook needing DNS instead of the other, both properties hold.

{{ layer(n=2, type="Fit", id="no-base-case") }}Neither Abadi and Lamport's rule nor McMillan's is wrong here, and neither can rescue the cluster, because the induction they need has no base case. Recovery from a start-time cycle is a liveness property, the cluster eventually comes back, resting on a circular assumption whose first step never happens. A sound compositional rule cannot prove that the cluster recovers, because after the wrong failure it does not. What the rules can do is say what is missing: a component whose guarantee does not depend on the cycle, from which the induction can start. The documented fixes are all ways of supplying one.

> **Physical translation.** Two night watchmen each hold the key to the other's door, and each promises to open the other's door once inside their own. Each promise is sound, and each is kept: no watchman who is inside fails to open the other door. If both doors are ever locked at once, both promises stay kept forever, and neither watchman gets in. Checking each watchman's promise, however carefully, confirms that the promise holds. It cannot show that someone will get in, because that depends on a first door neither promise opens.

## A Component That Cannot Heal

{{ layer(n=2, type="Fit", id="rejection-different") }}The documented self-mutation example is the other kind of edge. Its webhook is running throughout. It is not waiting for anything; it is rejecting its own replacement pods, because its own rules reject them. Nothing in Proposition 23 covers it, because the webhook is never down, and its effect has nothing to do with zones failing together.

<span id="prop-25"></span>
<details>
<summary>Proposition 25 -- A Component That Cannot Heal: a webhook that rejects its own pods never replaces a lost replica while one runs; a rolling drain removes it failing closed, takes it to none and back unchecked failing open, and stalls under a disruption budget</summary>

**Proposition 25** (A Component That Cannot Heal). *Let a webhook with {% katex() %}n_w{% end %} replicas have a rejection edge to itself, and let a rolling node upgrade drain every node once, one at a time. While any replica runs, no lost replica is replaced. When the webhook fails closed, the drain removes every replica, and every later pod the webhook must admit is rejected. Failing open, it falls to none, and then every replica comes back at once, admitted while nothing checked them, each again rejecting its own replacements. With a disruption budget of {% katex() %}a_w{% end %} available replicas, the drain stalls after {% katex() %}n_w - a_w{% end %} evictions, at the documented stuck eviction.*

*Proof.* A replacement pod is admitted only if no webhook that rejects it is running. While a replica runs, the webhook rejects its own replacement, whatever its failure policy, because an explicit rejection always denies. Each eviction the drain makes therefore lowers the count by one for good. Failing closed, once the count reaches zero the webhook cannot be reached and its replacement is rejected by the failure policy. Failing open, the webhook is down once the count reaches zero and its failure is ignored. Its ReplicaSet creates every missing pod in one batch, before any of them is ready to reject the others, so all {% katex() %}n_w{% end %} are admitted, and each rejects its own replacements from then on. A budget of {% katex() %}a_w{% end %} lets the Eviction API allow evictions only while more than {% katex() %}a_w{% end %} replicas are healthy, so it allows {% katex() %}n_w - a_w{% end %} and then refuses every later one.

</details>

{{ layer(n=3, type="Estimate", id="drain-specimen") }}In the specimen the webhook is on three nodes, DNS on two and the application on three. One drain of every node in order leaves the documented practice untouched, and a webhook with only an availability edge to itself as well. Both end with three webhook replicas and three application replicas. With a rejection edge, failing closed, the webhook ends with none, and the application loses the replica drained after the webhook's last, ending with two. Failing open, it ends with three: when its last replica goes, its ReplicaSet re-creates all three at once, and for the seconds before they are ready nothing checks the pods the webhook guards. With a budget of two available replicas the drain stalls at the second node holding a webhook replica, node 3, with two replicas left. With a budget of one it stalls at node 6, with one.

{{ layer(n=1, type="Bound", id="drain-order") }}What the guarded application loses depends on the order of the drain. Suppose first that every replacement the webhook admits lands where no later drain reaches it, the best case, which [Where the Replacements Go](#where-the-replacements-go) below relaxes. When the webhook fails closed the application then loses exactly the replicas whose nodes are drained after the webhook's last one. With each replica on its own node and every order equally likely, it loses {% katex() %}j{% end %} of its {% katex() %}n_a{% end %} replicas with probability {% katex() %}\binom{n_a + n_w - j - 1}{n_w - 1} \big/ \binom{n_a + n_w}{n_w}{% end %}, and {% katex() %}n_a/(n_w + 1){% end %} on average.

{{ layer(n=3, type="Estimate", id="drain-order-specimen") }}With three replicas of each, the application keeps all of them with probability 0.500 and loses one, two or three with probabilities 0.300, 0.150 and 0.050. Over 20,000 random orders the shares are 0.505, 0.300, 0.148 and 0.047. Half of all rolling upgrades take the application down a replica or more, and one in twenty takes it down entirely, on the same configuration.

<span id="cor-4"></span>
<details>
<summary>Corollary 4 -- A Finite Life: a webhook that rejects its own pods loses a replica at each failure of a node holding one, and lasts its replica count's harmonic number times a node's mean time between failures</summary>

**Corollary 4** (A Finite Life). *Let the webhook's {% katex() %}n_w{% end %} replicas sit on distinct nodes, each node failing independently, at exponential times with mean {% katex() %}\tau_f{% end %}, and let the webhook reject its own pods and fail closed. Then its replicas only fall, and the expected time until none is left is*

{% katex(block=true) %}
\mathbb{E}[\text{life}] = \tau_f \sum_{i=1}^{n_w} \frac{1}{i}
{% end %}

*whatever its disruption budget.*

*Proof.* By Proposition 25 no lost replica is replaced while one runs, so the webhook is gone when every node holding a replica has failed once. That time is the largest of {% katex() %}n_w{% end %} independent exponential times, whose mean is {% katex() %}\tau_f{% end %} times the harmonic number. A disruption budget governs evictions, not node failures, so it does not change this.

</details>

{{ layer(n=1, type="Bound", id="life-failing-open") }}Failing open, the same time ends differently. When the last replica is lost, Proposition 25 brings every replica back at once, unchecked, and the count starts falling again. The expected life is then the mean time between such windows, in which the pods the webhook guards go unchecked, with the replacements on distinct nodes again.

{{ layer(n=3, type="Estimate", id="life-specimen") }}With nodes failing on average every 30 days, one replica lasts 30 days, three last 55.0 and five last 68.5; a simulation of 20,000 draws gives 30.1, 55.6 and 69.1. At 90 days between failures, three replicas last 165.0 days. Each replica added buys less than the one before: the life grows with the logarithm of the replica count, so replication postpones the loss and cannot prevent it.

{{ layer(n=2, type="Fit", id="what-replication-buys") }}Replication buys opposite things against the two kinds of edge. Against an availability cycle it buys rarity. Each replica placed on a new node makes the failures that cover the cycle less likely, by a factor that grows with every node added. A full restart is the exception, and no spread survives it. Against a rejection edge it buys only time, and little of it. The webhook's life grows with the logarithm of its replicas, and no number of them changes the end. Spreading, the standard remedy, is the right remedy for the first kind and nearly no remedy for the second.

{{ layer(n=3, type="Estimate", id="the-first-upgrade") }}Seen from an operator's chair, the first upgrade with a budget of two looks like this. The drain of node 0 evicts one webhook replica, which the budget allows because three are healthy. The Deployment creates a replacement, and the running replicas reject it, so the webhook now has two. Nodes 1 and 2 drain normally. The drain of node 3 asks to evict the next webhook replica, and the Eviction API answers 429, too many requests, which refuses the eviction. Evicting it would leave one healthy replica where the budget asks for two. The drain waits and retries, and gets 429 every time. Nothing in the cluster has failed, every component is healthy by its own checks, and the upgrade will not finish.

{{ layer(n=2, type="Fit", id="maintenance-not-disaster") }}The availability cycle needs a disaster. The rejection edge needs only maintenance. A rolling node upgrade is the most ordinary operation a cluster has, and it moves every pod at least once. A webhook that rejects its own pods does not fail in an outage; it fails at the first upgrade, by not coming back. With a disruption budget, which is what careful operators add, the upgrade does not complete either, and the drain waits on an eviction the API will refuse until someone intervenes.

{{ layer(n=2, type="Fit", id="two-edges-two-clocks") }}Set beside the binding rate of availability cycles, Corollary 4's life separates the two kinds of edge more sharply than anything else in this post. Three replicas with a rejection edge to themselves last 55 days on average at 30 days between node failures, because no lost replica ever comes back. Three replicas with only an availability edge to themselves would wait about 950,000 years for independent failures to strand them, because every lost replica comes back within about seven and a half minutes. The same three replicas on the same nodes differ by a factor of about six million in how long they survive. The difference is whether the webhook's rules reject its own pods.

## Where the Replacements Go

{{ layer(n=2, type="Fit", id="best-case-placement") }}The drain so far put every admitted replacement where no later drain could reach it. That is the best case, and the first node of every upgrade rules it out. A replacement is created the moment its pod is evicted, before any drained node has come back. The first replacements have to land on nodes the upgrade has not reached yet; later ones can land on drained nodes, which come back empty. When that node's turn comes, the replacement is evicted again.

{{ layer(n=1, type="Bound", id="drain-cordons") }}Two documented rules decide where a replacement lands. The node being drained is closed to new pods{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: disruptions and rollouts, kubernetes.io") }}. Among the other nodes, the scheduler's default scoring "favors nodes with fewer requested resources"{{ cite(ref="7", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}, which spreads pods out, while the documented alternative, the most-allocated scoring, packs them onto the busiest nodes{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes documentation: pod lifecycle and scheduling, kubernetes.io") }}.

{{ layer(n=3, type="Estimate", id="placement-numbers") }}The model places each replacement by those rules, on the specimen of the earlier sections, over 20,000 random drain orders. With every replacement out of reach of later drains, the application loses 0.739 replicas on average, against 0.75 from the closed form of the drain-order result. With the default spreading it loses 0.831, and with packing 1.877. Spreading costs little: the loss distribution keeps its shape, with three replicas lost in 0.062 of orders against 0.046 when every replacement is out of reach. Packing changes the shape. The application keeps all three replicas in 0.374 of orders and loses all three in 0.626, and no order loses one or two.

<div style="margin:1.5em 0;">
<canvas id="chart-placement" role="img" aria-label="Share of 20000 rolling-upgrade orders in which the application loses 0, 1, 2 or 3 of its 3 replicas. out of reach: 0 lost 50%, 1 lost 30%, 2 lost 15%, 3 lost 5%. spread: 0 lost 46%, 1 lost 30%, 2 lost 17%, 3 lost 6%. packed: 0 lost 37%, 1 lost 0%, 2 lost 0%, 3 lost 63%." style="width:100%;height:300px;display:block;"></canvas>
<figcaption>What one rolling upgrade takes from an application whose pods need a webhook that rejects its own. With replacements out of reach of later drains, or spread by the default scorer, the loss is graded. Packed by the most-allocated scorer, the replicas gather on one node not yet drained, and the application keeps all three or loses all three.</figcaption>
<script>
(function(){var S={"id":"chart-placement","h":300,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"rect","x0":-0.39,"x1":-0.15000000000000002,"y0":0,"y1":0.503,"c":"g","al":0.85},{"t":"rect","x0":0.61,"x1":0.85,"y0":0,"y1":0.301,"c":"g","al":0.85},{"t":"rect","x0":1.6099999999999999,"x1":1.85,"y0":0,"y1":0.15,"c":"g","al":0.85},{"t":"rect","x0":2.61,"x1":2.85,"y0":0,"y1":0.046,"c":"g","al":0.85},{"t":"rect","x0":-0.12,"x1":0.12,"y0":0,"y1":0.464,"c":"b","al":0.85},{"t":"rect","x0":0.88,"x1":1.12,"y0":0,"y1":0.305,"c":"b","al":0.85},{"t":"rect","x0":1.88,"x1":2.12,"y0":0,"y1":0.169,"c":"b","al":0.85},{"t":"rect","x0":2.88,"x1":3.12,"y0":0,"y1":0.062,"c":"b","al":0.85},{"t":"rect","x0":0.15000000000000002,"x1":0.39,"y0":0,"y1":0.374,"c":"a","al":0.85},{"t":"rect","x0":3.15,"x1":3.39,"y0":0,"y1":0.626,"c":"a","al":0.85},{"t":"txt","x":0.55,"y":0.68,"s":"gray: out of reach of later drains","n":"gray: out of reach","al":"left","bl":"top","c":"g"},{"t":"txt","x":0.55,"y":0.62,"s":"blue: spread, the default","n":"blue: spread","al":"left","bl":"top","c":"b"},{"t":"txt","x":0.55,"y":0.56,"s":"red: packed onto the fullest node","n":"red: packed","al":"left","bl":"top","c":"a","b":true}],"X":{"lo":-0.6,"hi":3.6,"ticks":[[0,"0"],[1,"1"],[2,"2"],[3,"3"]],"title":"application replicas lost to one rolling upgrade, of 3","ntitle":"replicas lost, of 3"},"Y":{"lo":0,"hi":0.7,"ticks":[[0,"0%"],[0.2,"20%"],[0.4,"40%"],[0.6,"60%"]],"title":"share of drain orders","ntitle":"share of orders"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="why-packing-is-binary") }}Packing sends each replacement to the fullest node not being drained, and the fullest node is the one that already holds the most replacements. The application's replicas therefore gather on one node that the upgrade has not reached. Their fate is then decided once, by whether that node is drained before or after the webhook's last replica. Before it, they are replaced while the webhook still admits pods. After it, all of them are evicted at once into a cluster that can no longer admit any.

{{ layer(n=3, type="Estimate", id="placement-evictions") }}The extra evictions are visible in the same runs. A drain of the specimen evicts 8 pods when every replacement is out of reach, 8.60 on average with spreading, and 15.84 with packing. Under packing most replacements are evicted a second time, and some a third. Every one of those evictions is another admission request the webhook has to answer.

{{ layer(n=3, type="Estimate", id="surge-node") }}A surge node, an extra empty node added for the upgrade, does not change these numbers in the specimen. Spreading already finds empty nodes, because a drained node comes back empty and is the emptiest place for the next replacement. Adding one empty node that is never drained leaves every share where it was, under spreading and under packing. Packing ignores empty nodes by design, and spreading already had one.

{{ layer(n=2, type="Fit", id="cost-optimization-as-risk") }}The scoring strategy is chosen for cost. Packing frees whole nodes for the node autoscaler to remove, which is why [Headroom Bought by the Round](@/blog/2026-11-08/index.md) met it among the scheduler's documented strategies. Here the same choice turns a webhook that rejects its own pods from a graded loss into a coin toss. The coin comes up all or nothing, with the worse face up more often than not. Nobody who chose the scorer was thinking about admission, and nobody who wrote the webhook was thinking about the scorer.

> **Physical translation.** A hotel renovates one floor at a time and moves the guests from each floor before work starts. If the front desk spreads the moved guests over the emptiest rooms, most of them land on floors already renovated, and a few move twice. If it packs them into the fullest floor to keep the rest of the hotel free, everyone ends up on the same unrenovated floor. When that floor's turn comes, they all have to move at once, and whether there is anywhere to go depends only on what has happened to the rest of the hotel by then.

## The Documented Remedy for a Stuck Eviction

{{ layer(n=1, type="Bound", id="stuck-remedy") }}The eviction page that names the stuck eviction also says what to do about it: "Abort or pause the automated operation causing the issue" and investigate the stuck application. If need be, "directly delete the Pod from your cluster control plane instead of using the Eviction API"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: disruptions and rollouts, kubernetes.io") }}. The cause it names is a ReplicaSet whose new pods never become ready.

{{ layer(n=1, type="Bound", id="unhealthy-policy") }}A disruption budget also has a documented switch for drains that unhealthy applications block. By default a pod that runs but is not ready can be evicted "only if the guarded application is not disrupted". Switched to always allow, such pods "are considered disrupted and can be evicted regardless of whether the criteria in a PDB is met"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: disruptions and rollouts, kubernetes.io") }}.

{{ layer(n=2, type="Fit", id="policy-does-not-apply") }}Neither switch reaches the stall of Proposition 25, because there is no unhealthy pod to evict. The webhook's replacement is rejected at admission, so it never exists as a pod, running or otherwise. The replicas the budget protects are healthy, serving and ready. The always-allow policy is the right remedy for the case the documentation names, a replacement that exists and does not become ready. It does nothing for a replacement that the webhook refuses to let exist.

{{ layer(n=3, type="Estimate", id="remedy-numbers") }}The second remedy works, and its result is the problem. In the drain of the specimen in node order, a budget of two available replicas stalls the drain at node 3. An operator who deletes the stuck pod directly, as the page suggests, moves the drain on to node 6, where it stalls again, and deletes again. With a budget of one the drain stalls once, at node 6. Either way the drain finishes with no webhook replicas and two application replicas, exactly where it would have finished with no budget at all. Deleting a pod bypasses the budget, and for a webhook that cannot replace its own pods, every bypass is a replica lost for good.

{{ layer(n=2, type="Fit", id="budget-was-the-signal") }}The budget did its job. It stopped the drain at the moment the webhook was about to lose a replica it could not get back. The stall was the only signal the cluster gave that something was wrong with the webhook rather than with the drain. The documented remedy treats the stall as the problem and removes it. The page's first suggestion, to "Investigate the stuck application before you restart the operation", is the one that finds the rejection edge. It is also the one a runbook under time pressure is most likely to skip.

{{ layer(n=2, type="Fit", id="what-to-investigate") }}What the investigation looks for is visible in two places. The ReplicaSet's events show failed creations with the webhook's rejection message, and the API server's count of webhook rejections shows explicit refusals of the webhook's own pods. Either is enough to tell a rejection edge from a pod that will not become ready, and the two need opposite responses. The first needs the webhook's namespace excluded before any pod is deleted; the second may well need the budget switched to always allow.

## A Webhook That Cannot Upgrade Itself

{{ layer(n=2, type="Fit", id="upgrade-is-a-rollout") }}A node upgrade is not the only operation that moves a webhook's pods. So does an upgrade of the webhook itself. A new version is a new pod template, its Deployment rolls it out by creating new pods and removing old ones, and every new pod needs admission. A webhook whose running rules reject its own pods rejects its next version's pods too.

{{ layer(n=1, type="Bound", id="rollout-rules") }}The rollout's arithmetic is documented. By default a quarter of the desired pods may be unavailable during an update, rounded down, and a quarter more may be created, rounded up. The old ReplicaSet can therefore shrink by that quarter "immediately when the rolling update starts"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: disruptions and rollouts, kubernetes.io") }}.

{{ layer(n=1, type="Bound", id="stall-rules") }}A rollout that makes no progress is reported and left alone. After ten minutes without progress the Deployment is marked as failed to progress, and "Kubernetes takes no action on a stalled Deployment other than to report a status condition"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: disruptions and rollouts, kubernetes.io") }}.

{{ layer(n=2, type="Fit", id="what-the-rollout-does") }}Put together, the rollout of a webhook with {% katex() %}n_w{% end %} replicas and a rejection edge to itself goes as follows. The old ReplicaSet is scaled down by the unavailable budget at once, to {% katex() %}n_w - \lfloor n_w/4 \rfloor{% end %}. The new ReplicaSet asks for pods, and the old webhook rejects every one of them. The rollout stalls, is reported as failed after ten minutes, and stays where it is. The replicas scaled down are gone for good, because a rollback is a rollout too, and its pods are the webhook's own.

{{ layer(n=3, type="Estimate", id="rollout-numbers") }}The rounding protects small webhooks. With two or three replicas the unavailable budget rounds down to zero, nothing is scaled down, and the rollout stalls with every replica still running, one rejected new pod waiting. With four replicas one is lost and three remain, with eight two are lost, with ten two. The loss shortens Corollary 4's life by one rung of the harmonic series for each replica lost. At 30 days between node failures, four replicas would have lasted 62.5 days and the three left last 55.0; eight would have lasted 81.5 and the six left last 73.5.

{{ layer(n=2, type="Fit", id="silent-stall") }}From the operator's side the upgrade simply does not happen. The old version keeps serving, on fewer replicas than it was given. The Deployment shows a failed rollout that looks like any other: a pod that would not start, an image that would not pull. Repeating the rollout loses nothing more, because availability is already at the floor the rollout's unavailability allowance permits. It also gains nothing. The way out is the same as for the drain: an out-of-band change that stops the webhook from rejecting its own pods. It has to come before the next node failure takes another replica that cannot come back.

{{ layer(n=2, type="Fit", id="availability-only-upgrades") }}A webhook with only an availability edge to itself upgrades normally. Its old pods are running and answer the admission requests for the new ones, which they accept. The contrast is the one this post keeps finding: the same configuration, the same failure policy, the same Deployment, and the outcome decided by whether the webhook's rules reject its own pods.

## What Each Fix Costs

{{ layer(n=2, type="Fit", id="fix-exclusion") }}Excluding the webhook's own namespace, or the system namespace, with a namespace selector or an object selector, the label conditions under which a webhook is called, removes both kinds of edge for the excluded pods. Its price is that those pods are never checked, by this webhook, at any time.

{{ layer(n=1, type="Bound", id="fix-ignore") }}Switching a webhook to fail open removes availability edges and leaves rejection edges in place, because an explicit rejection denies whatever the policy says. The good-practices page recommends it for mutating webhooks, which may change an object, paired with validating ones, which only accept or reject it: "Let your mutating webhooks 'fail open' by setting the `failurePolicy` field to Ignore. Use a validating controller to check the state of requests to ensure that they comply with your policies"{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}.

{{ layer(n=1, type="Bound", id="ignore-fixes-half") }}So failing open fixes half of the problem. An availability edge holds only through the failure policy, which failing open turns off, so no availability edge to the webhook binds. A rejection edge holds through an explicit rejection, which the documentation says denies the request regardless of the policy. Every rejection edge from the webhook still binds, and the webhook of Proposition 25 still cannot replace a replica while one runs, even failing open. It recovers only by losing all of them.

{{ layer(n=2, type="Fit", id="ignore-price") }}Failing open has its own price, and it falls when the webhook is down, which is exactly when recovery happens. While it is unreachable every request it matches goes through unchecked, which is why the documentation pairs it with a validating controller that checks the final state.

{{ layer(n=1, type="Bound", id="fix-policy") }}Moving the check into the API server removes the need for any webhook pod to start. "Validating admission policies offer a declarative, in-process alternative to validating admission webhooks", and their expressions keep running "so long as the control plane's API server component remains available"{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. The price is what a policy can see: the request, the object and its old version, a parameter object, the namespace, and who is asking. A check that needs anything else, a registry, a signing service, the state of another workload, stays a webhook. Since Kubernetes 1.36 the same move is open to mutation, generally available and on by default{{ cite(ref="7", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}, at the same price.

<span id="def-15"></span>
<details>
<summary>Definition 15 -- Fix Region: each way of removing a start-time edge, placed by what it leaves unchecked and which edges it leaves in place</summary>

**Definition 15** (Fix Region). *For a webhook and the components it checks, the fix region is the set of pairs (what goes unchecked, which start-time edges remain) that the documented fixes produce. Both coordinates are sets, compared by inclusion, so two fixes can be incomparable. A fix is on the frontier when no other fix leaves a subset of what it leaves unchecked while removing a superset of the edges it removes, with one of the two strictly larger.*

</details>

{{ layer(n=2, type="Fit", id="frontier") }}None of the three fixes is free, and they do not lie on one line. Exclusion is the only fix that removes a rejection edge for a webhook that must stay a webhook, and it pays by never checking the excluded pods. Failing open pays only during downtime but leaves rejection edges. An in-process policy pays in expressiveness. A team choosing among them is choosing what it will not see, and when.

{{ layer(n=2, type="Fit", id="plan-the-base-case") }}Each fix supplies the base case the compositional argument was missing: a component whose start does not depend on the cycle. Exclusion makes the webhook's own pods that component. An in-process policy removes the webhook's pods altogether. Failing open lets any pod through while the webhook is down. Where none of these is acceptable, as for a security control that must not be bypassed, the base case has to be supplied from outside. It takes a person with the rights to delete the webhook's configuration or change its failure policy. That path is the one the cluster will need at the worst moment, so it is the one to write down and rehearse while the cluster is healthy.

## What an In-Process Policy Still Needs

{{ layer(n=2, type="Fit", id="policy-moves-the-edge") }}Moving a check into a validating admission policy removes the webhook's pods, and with them every edge that pointed at those pods. It does not remove every start-time edge. A policy can still reject the pods of other components, exactly as a webhook can, and an explicit denial by a policy is as final as a webhook's. And a policy that takes parameters has an edge of a new kind, to an object rather than to a pod.

{{ layer(n=1, type="Bound", id="policy-failure-default") }}A policy's failure policy covers more than expressions that fail to evaluate. It also covers a policy or binding that names a parameter kind or object that does not exist, and it "Defaults to Fail"{{ cite(ref="7", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}.

{{ layer(n=1, type="Bound", id="param-not-found") }}A binding that selects its parameters by label must also say what an empty match means: allow, or deny. Under deny, "the binding enforces the `failurePolicy` of the policy. If the `failurePolicy` is `Fail`, the request is rejected"{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}.

{{ layer(n=2, type="Fit", id="edge-to-an-object") }}A policy under the default failure policy therefore has an availability edge to every object it names. The policy rejects every request it matches in three states. Its parameter kind may not be installed, the named parameter object may not exist, or a selector may match none while the binding is set to deny. That is the same edge a webhook that fails closed has to its pods. The difference is what has to exist: a custom resource definition and an object of that kind, instead of a running pod.

{{ layer(n=2, type="Fit", id="who-creates-the-object") }}Objects are created by someone. A parameter kind is a custom resource definition that an operator or a deployment pipeline installs, and the parameter object is often written by a controller. If that controller's pods are among the requests the policy matches, the policy needs the controller to create the object, and the controller needs the policy to admit its pods. That is a start-time cycle with no webhook in it. Proposition 23 applies to it as it stands, with the object counted as a component that is down until its creator runs.

{{ layer(n=2, type="Fit", id="restore-order") }}This edge binds in an ordinary event that the webhook case never needed: restoring a cluster from its stored configuration. Suppose a reconciler, a controller that keeps the cluster equal to a stored copy of its configuration, applies the policy and its binding before the parameter kind exists. Every matching request is then rejected until the reconciler reaches the definition, and it reaches the definition only if the components that apply it are not matched themselves. A restore in order removes the window: definitions first, then parameter objects, then policies and bindings. Telling the binding to allow requests whose parameter is missing removes it too, at the price of admitting those requests unchecked.

{{ layer(n=2, type="Fit", id="policy-frontier") }}On the frontier of Definition 15 an in-process policy is therefore not a point but a short segment. Without parameters it removes the webhook's own edges and keeps its rejection edges to others. With parameters, failing closed and denying, it adds an availability edge to an object and to that object's creator. It reaches the point the earlier section credited it with only when its parameters cannot be missing, or when a missing parameter is allowed.

## How Long the Way Back Takes

{{ layer(n=2, type="Fit", id="who-not-when") }}Proposition 23 says which components come back. It says nothing about when. In a start-time graph without a bound cycle, every component does come back, in an order the edges set. How long that takes is set by something the graph does not show: how each component waiting on another finds out that the other is ready.

{{ layer(n=1, type="Bound", id="workqueue-backoff") }}A component waiting on a webhook finds out by retrying. When the webhook rejects a pod creation, the ReplicaSet controller's sync fails, and the controller puts the ReplicaSet back on its queue through its rate limiter{{ cite(ref="7", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. Its default rate limiter waits after each consecutive failure of one item twice as long as after the one before, from 5 milliseconds up to 1,000 seconds{{ cite(ref="7", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. A rejected creation leaves no pod behind, so no pod event arrives to retry it sooner. The {% katex() %}i{% end %}-th retry falls 5 milliseconds times {% katex() %}2^i - 1{% end %} after the first failure when each attempt fails at once, as a refused connection does, and the model of this section assumes so. An attempt that waits out a timeout instead adds that timeout to every retry.

{{ layer(n=1, type="Bound", id="kubelet-backoff") }}A component waiting on an add-on finds out by crashing. A webhook that needs DNS to start exits while DNS is down, and the kubelet "restarts them with an exponential backoff delay (10s, 20s, 40s, …), that is capped at 300 seconds (5 minutes)". The timer resets only after "a container has executed for 10 minutes without any problems"{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes documentation: pod lifecycle and scheduling, kubernetes.io") }}.

{{ layer(n=1, type="Bound", id="as-long-again") }}Both schedules double, and a doubling schedule has a simple property. If the component it waits for is ready at time {% katex() %}T{% end %}, the workqueue's next retry comes before {% katex() %}2T{% end %} plus 5 milliseconds. The retries so far add up to just under the next gap. So a ReplicaSet behind a webhook that was down for {% katex() %}T{% end %} can wait up to {% katex() %}T{% end %} again after the webhook is back. Down a chain each link starts its own doubling at the same moment, the moment of the restart. Each link can therefore double the time of the link before it, until the caps bind.

{{ layer(n=3, type="Estimate", id="backoff-numbers") }}The model runs the specimen's chain from a full restart: DNS, then a webhook that needs DNS, then an application whose pods the webhook, which fails closed, admits. The webhook first starts at 30 seconds, crashes 5 seconds into every start that finds DNS down, and is ready 10 seconds after one that finds it up; the application's pod is ready 90 seconds after it is admitted. Those four durations are the model's, not documented ones. With instant retries the application would be ready 90 seconds after the webhook. With the documented backoffs, a quick DNS costs a second, and a slow one doubles the wait: DNS at 600 seconds makes the application ready at 1,400.7 seconds against 700.0. On a grid of every 15 seconds the worst case is DNS at 375 seconds, 2.95 times as long. Between grid points it is worse: with DNS ready just after 365 seconds the ratio reaches 3.01. Only past the caps does it fall back.

<div style="margin:1.5em 0;">
<canvas id="chart-cold-start" role="img" aria-label="Seconds until the application is ready after a full restart, against seconds until DNS is ready, every 15 s from 30 to 1200. Instant retries and documented backoffs at selected points: 30 s: 130 and 131, 90 s: 190 and 254, 120 s: 220 and 418, 300 s: 400 and 745, 600 s: 700 and 1401, 1200 s: 1300 and 1401." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>The way back through two backoffs. With instant retries the application follows DNS by a fixed 100 seconds. With the kubelet's restart backoff and the workqueue's retry backoff it climbs in steps, past twice that time and about three times at worst, and its ratio to it falls back only where the caps of 300 and 1000 seconds bind. The long flat step is exact, not a gap in the data: for DNS from 375 to 1200 seconds the webhook returns between 680 and 1290, and the workqueue, doubling, retries at 655.4 and next at 1310.7, so the application is ready 90 seconds after that, at 1400.7, wherever DNS lands in the range.</figcaption>
<script>
(function(){var S={"id":"chart-cold-start","h":320,"ml":[46,54],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[30.0,260.0],[45.0,290.0],[60.0,320.0],[75.0,350.0],[90.0,380.0],[105.0,410.0],[120.0,440.0],[135.0,470.0],[150.0,500.0],[165.0,530.0],[180.0,560.0],[195.0,590.0],[210.0,620.0],[225.0,650.0],[240.0,680.0],[255.0,710.0],[270.0,740.0],[285.0,770.0],[300.0,800.0],[315.0,830.0],[330.0,860.0],[345.0,890.0],[360.0,920.0],[375.0,950.0],[390.0,980.0],[405.0,1010.0],[420.0,1040.0],[435.0,1070.0],[450.0,1100.0],[465.0,1130.0],[480.0,1160.0],[495.0,1190.0],[510.0,1220.0],[525.0,1250.0],[540.0,1280.0],[555.0,1310.0],[570.0,1340.0],[585.0,1370.0],[600.0,1400.0],[615.0,1430.0],[630.0,1460.0],[645.0,1490.0],[660.0,1520.0],[675.0,1550.0],[690.0,1580.0]],"c":"g","w":1,"dash":true},{"t":"line","pts":[[30.0,130.0],[45.0,145.0],[60.0,160.0],[75.0,175.0],[90.0,190.0],[105.0,205.0],[120.0,220.0],[135.0,235.0],[150.0,250.0],[165.0,265.0],[180.0,280.0],[195.0,295.0],[210.0,310.0],[225.0,325.0],[240.0,340.0],[255.0,355.0],[270.0,370.0],[285.0,385.0],[300.0,400.0],[315.0,415.0],[330.0,430.0],[345.0,445.0],[360.0,460.0],[375.0,475.0],[390.0,490.0],[405.0,505.0],[420.0,520.0],[435.0,535.0],[450.0,550.0],[465.0,565.0],[480.0,580.0],[495.0,595.0],[510.0,610.0],[525.0,625.0],[540.0,640.0],[555.0,655.0],[570.0,670.0],[585.0,685.0],[600.0,700.0],[615.0,715.0],[630.0,730.0],[645.0,745.0],[660.0,760.0],[675.0,775.0],[690.0,790.0],[705.0,805.0],[720.0,820.0],[735.0,835.0],[750.0,850.0],[765.0,865.0],[780.0,880.0],[795.0,895.0],[810.0,910.0],[825.0,925.0],[840.0,940.0],[855.0,955.0],[870.0,970.0],[885.0,985.0],[900.0,1000.0],[915.0,1015.0],[930.0,1030.0],[945.0,1045.0],[960.0,1060.0],[975.0,1075.0],[990.0,1090.0],[1005.0,1105.0],[1020.0,1120.0],[1035.0,1135.0],[1050.0,1150.0],[1065.0,1165.0],[1080.0,1180.0],[1095.0,1195.0],[1110.0,1210.0],[1125.0,1225.0],[1140.0,1240.0],[1155.0,1255.0],[1170.0,1270.0],[1185.0,1285.0],[1200.0,1300.0]],"c":"b","w":2},{"t":"pt","x":30.0,"y":131.0,"r":2.5,"c":"a"},{"t":"line","pts":[[45.0,171.9],[60.0,171.9]],"c":"a","w":2},{"t":"line","pts":[[75.0,253.8],[90.0,253.8],[105.0,253.8]],"c":"a","w":2},{"t":"line","pts":[[120.0,417.7],[135.0,417.7],[150.0,417.7],[165.0,417.7],[180.0,417.7],[195.0,417.7]],"c":"a","w":2},{"t":"line","pts":[[210.0,745.4],[225.0,745.4],[240.0,745.4],[255.0,745.4],[270.0,745.4],[285.0,745.4],[300.0,745.4],[315.0,745.4],[330.0,745.4],[345.0,745.4],[360.0,745.4]],"c":"a","w":2},{"t":"line","pts":[[375.0,1400.7],[390.0,1400.7],[405.0,1400.7],[420.0,1400.7],[435.0,1400.7],[450.0,1400.7],[465.0,1400.7],[480.0,1400.7],[495.0,1400.7],[510.0,1400.7],[525.0,1400.7],[540.0,1400.7],[555.0,1400.7],[570.0,1400.7],[585.0,1400.7],[600.0,1400.7],[615.0,1400.7],[630.0,1400.7],[645.0,1400.7],[660.0,1400.7],[675.0,1400.7],[690.0,1400.7],[705.0,1400.7],[720.0,1400.7],[735.0,1400.7],[750.0,1400.7],[765.0,1400.7],[780.0,1400.7],[795.0,1400.7],[810.0,1400.7],[825.0,1400.7],[840.0,1400.7],[855.0,1400.7],[870.0,1400.7],[885.0,1400.7],[900.0,1400.7],[915.0,1400.7],[930.0,1400.7],[945.0,1400.7],[960.0,1400.7],[975.0,1400.7],[990.0,1400.7],[1005.0,1400.7],[1020.0,1400.7],[1035.0,1400.7],[1050.0,1400.7],[1065.0,1400.7],[1080.0,1400.7],[1095.0,1400.7],[1110.0,1400.7],[1125.0,1400.7],[1140.0,1400.7],[1155.0,1400.7],[1170.0,1400.7],[1185.0,1400.7],[1200.0,1400.7]],"c":"a","w":2},{"t":"txt","x":560,"y":1450,"s":"twice the instant-retry time (dashed)","n":"2 x (dashed)","al":"right","bl":"bottom","c":"g"},{"t":"txt","x":900,"y":900,"s":"instant retries","n":"instant","al":"left","bl":"top","dx":4,"dy":6,"c":"b","b":true},{"t":"txt","x":700,"y":1500,"s":"documented backoffs","n":"backoffs","al":"left","bl":"bottom","dx":6,"c":"a","b":true}],"X":{"lo":0,"hi":1230,"ticks":[[0,"0"],[300,"300"],[600,"600"],[900,"900"],[1200,"1200"]],"title":"seconds until DNS is ready after a full restart","ntitle":"DNS ready, s"},"Y":{"lo":0,"hi":1600,"ticks":[[0,"0"],[400,"400"],[800,"800"],[1200,"1200"],[1600,"1600"]],"title":"seconds until the application is ready","ntitle":"application ready, s"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=3, type="Estimate", id="fifteen-seconds") }}The steepest step on that grid is fifteen seconds wide. With DNS ready at 360 seconds the application is ready at 745.4. With DNS ready at 375 seconds it is ready at 1,400.7. The webhook's restart that would have found DNS up comes just before DNS is. So the webhook waits out the kubelet's full 300-second cap and is ready at 680.0 instead of 385.0. The ReplicaSet's retry then comes just before that, and its next one lands at 1,310.7. Fifteen more seconds of DNS outage cost eleven more minutes of recovery.

{{ layer(n=2, type="Fit", id="sawtooth") }}The ratio is not monotone in the outage, and two doubling links compound. Each can come close to doubling the wait it inherits, which is why the worst case on the grid exceeds twice the instant-retry time. It depends on where the webhook's ready time falls between two retries. Just after a retry the ReplicaSet waits nearly a full gap; just before one it waits almost nothing. The webhook's own crash loop adds a second sawtooth on top. From outside, the same cluster after two similar outages can take very different times to come back, and neither time says anything about what was broken.

{{ layer(n=2, type="Fit", id="backoffs-are-correct") }}Each backoff is correct on its own terms. The workqueue's protects the API server from a controller retrying a hopeless creation thousands of times a second. The kubelet's protects a node from a container that crashes in a hot loop. Neither knows that the thing it is backing off from has a dependency that has just come back, and neither is told. Recovery after an outage runs at the pace of the last doubling interval each one reached during it.

{{ layer(n=1, type="Bound", id="backoff-cap-configurable") }}One of the two backoffs is now a setting. Since Kubernetes 1.35 a beta feature, on by default, lets a node's kubelet configuration "reconfigure the maximum delay between container start retries from the default of 300s", to any value from one second to 300. Delays still start at 10 seconds and double, and a cap below 10 seconds becomes the first delay as well. A further alpha feature would start retries at one second and cap them at 60 cluster-wide{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes documentation: pod lifecycle and scheduling, kubernetes.io") }}.

{{ layer(n=3, type="Estimate", id="what-a-lower-cap-buys") }}A lower cap shortens the worst case and leaves the shape.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="what-a-lower-cap-buys-full") }}On the same grid the worst ratio falls from 2.95 to 2.40 at a cap of 120 seconds, 1.90 at 60 and 1.88 at 30. The mean falls from 1.71 to 1.50, 1.37 and 1.34. With the reduced-decay alpha it is 2.10. The floor near 1.9 belongs to the other link: the ReplicaSet's workqueue backoff, which no kubelet setting reaches, still doubles the wait it inherits.

</details>

{{ layer(n=3, type="Estimate", id="lower-cap-not-nested") }}The cap also does not help every outage.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="lower-cap-not-nested-full") }}Restart times under two caps do not nest. With DNS ready at 190 seconds, a 60-second cap restarts the webhook at 180 and then at 245, while the default restarts it at 200. Of the 79 outage lengths on the grid, a cap of 60 seconds makes the webhook ready later than the default at 8 and a cap of 120 at 11.

</details>

{{ layer(n=1, type="Bound", id="nudge") }}There is a way to cut the wait. The controller queues a ReplicaSet at once, past its rate limiter, whenever the object is updated{{ cite(ref="7", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. A runbook that brings a webhook back can follow it with a no-op change, such as an annotation, to each ReplicaSet the webhook was rejecting. The creations then retry immediately. For crash-looping containers, deleting the pod gives the replacement a fresh restart timer. Both are steps a person has to know to take, because nothing in the cluster connects the webhook's return to the components still waiting on it.

{{ layer(n=2, type="Fit", id="history-statistic") }}The history statistic of this seam has two parts. Before a failure it is {% katex() %}Z{% end %}, the number of distinct nodes the cycle's replicas occupy, and Proposition 24's binding probability is a function of {% katex() %}Z{% end %} alone. During recovery it is each waiting component's backoff stage, which decides how long the component waits after its dependency is back, a sawtooth of doubling delays.

## Restoring a Cluster in Order

{{ layer(n=2, type="Fit", id="restore-lead") }}A cluster rebuilt from its repository is a cold start in which the deployment tools decide what comes back first. Argo CD and Helm, two tools that apply a stored configuration to a cluster, both create a webhook's configuration after its Deployment, and neither waits for the webhook's pods in between. A configuration that matches its own pods can then reject them on a cluster that never failed. A sync wave between the two, a numbered batch the deployment tool applies only after the previous batch is healthy, removes the race.

<details>
<summary>The section in full</summary>

{{ layer(n=2, type="Fit", id="restore-is-a-cold-start") }}A cluster rebuilt from its repository is a cold start in which the tools, not the failure, decide what comes back first. Every object is created again, the webhook's Deployment and its configuration among them. The order in which they are created decides whether the webhook's first pods meet a configuration that rejects them.

{{ layer(n=1, type="Bound", id="argo-order") }}Argo CD orders a sync by phase, then by wave, lower values first, then by kind and then by name. It applies one wave at a time until "all phases and waves are in-sync and healthy"{{ cite(ref="8", title="Argo CD Authors (2026) -- Argo CD user guide") }}. Webhook configurations are not on its list of kinds, and a kind not on the list sorts after every listed kind, after the Deployment of the webhook's own pods included.

{{ layer(n=1, type="Bound", id="helm-order") }}Helm's install order puts webhook configurations last on purpose, after every Deployment, and its uninstall order removes the validating kind first, "to ensure webhooks don't block removal"{{ cite(ref="9", title="Helm Authors (2026) -- Helm v4.3.1, install and uninstall order") }}.

{{ layer(n=2, type="Fit", id="order-is-not-readiness") }}Both tools create the configuration after the Deployment, which is the right order, and neither waits between the two for the webhook's pods. Inside one wave, Argo CD waits for health only before the next wave. Helm applies its list and waits, if asked, only after everything has been applied. The Deployment object exists before the configuration, but its pods do not. They are created a moment later by two controllers in turn, and by then the configuration may already be in force.

{{ layer(n=2, type="Fit", id="the-race") }}For a webhook whose configuration matches its own pods and fails closed, that moment is a race with a permanent loser. If the webhook's first pods are admitted before the API server picks up the configuration, the webhook starts and nothing is wrong. If the configuration arrives first, the first pods are rejected, because no webhook pod is running to answer for them. The cycle of Proposition 23 then binds on a cluster that has never failed at all. The ReplicaSet then retries on the doubling backoff of [How Long the Way Back Takes](#how-long-the-way-back-takes), and every retry meets the same configuration.

{{ layer(n=1, type="Bound", id="waves-fix") }}The documented fix is to separate the two by a wave. A resource gets its wave from an annotation, "Hooks and resources are assigned to wave 0 by default", and a wave runs only after the waves before it are "in-sync and healthy"{{ cite(ref="8", title="Argo CD Authors (2026) -- Argo CD user guide") }}. A configuration in a wave after its webhook's Deployment is created only once the Deployment is healthy, that is, once the webhook can answer.

{{ layer(n=2, type="Fit", id="restore-checklist") }}The same reasoning orders the rest of a restore. Custom resource definitions and parameter objects come before the admission policies that name them, as [What an In-Process Policy Still Needs](#what-an-in-process-policy-still-needs) found. Webhook Deployments come before their configurations, with a wave between. And a reconciler that will repair drift should be told about the order before it is asked to restore anything, since its own pods may be among those the configurations match. None of this is visible to a test of any one installation. Each is correct in the order it was written for: installation into a cluster that is already running.

</details>

## A Repair the Reconciler Undoes

{{ layer(n=2, type="Fit", id="repair-lead") }}The documented way out of a bound cycle is an edit: delete the webhook's configuration, or switch it to fail open, until the webhook's pods are up. A reconciler that keeps the cluster equal to a repository sees that edit as drift and undoes it. The repair has to be made where the reconciler reads, or with the reconciler paused.

<details>
<summary>The section in full</summary>

{{ layer(n=2, type="Fit", id="repair-is-an-edit") }}Every out-of-band repair of a bound cycle is an edit to the cluster. Someone deletes the webhook's configuration, or switches it to fail open, waits for the webhook's pods to start, and puts the configuration back. On many clusters the owner of that configuration is a reconciler that keeps the cluster equal to a repository, and to the reconciler the repair is drift.

{{ layer(n=1, type="Bound", id="argo-self-heal") }}Argo CD documents both behaviors. By default, "changes that are made to the live cluster will not trigger automated sync". Its opt-in self-heal changes that: the sync "will be attempted again after self-heal timeout (5 seconds by default)"{{ cite(ref="8", title="Argo CD Authors (2026) -- Argo CD user guide") }}.

{{ layer(n=2, type="Fit", id="repair-race") }}The repair is a race, though not the one it looks like. The webhook's own pod needs admission once, when the ReplicaSet creates it. A pod created while the configuration is deleted is admitted. It becomes ready a minute and a half later whatever the configuration does in between, because readiness is not an admission. The repair works, then, if the ReplicaSet creates the pod before the configuration comes back. With self-heal off, nothing re-applies the configuration until the next commit, and the repair works as the documentation intends. With self-heal on, the configuration is back after five seconds. The ReplicaSet's next creation comes wherever its doubling backoff has reached during the outage, seconds or many minutes away. Usually the configuration is back first, and the cycle binds again. The nudge of [How Long the Way Back Takes](#how-long-the-way-back-takes) decides the race. An update to the ReplicaSet right after the deletion makes it create the pod at once, inside the five seconds.

{{ layer(n=3, type="Estimate", id="p-check") }}A model in the P language, a language of communicating state machines{{ cite(ref="10", title="Desai, A., Gupta, V., Jackson, E., Qadeer, S., Rajamani, S. & Zufferey, D. (2013) -- P: Safe Asynchronous Event-Driven Programming, PLDI 2013") }}, checks the race. It keeps what the documentation fixes: one replica, a configuration that fails closed and matches its own pods, admission at creation, readiness 90 seconds later, and a re-apply five seconds after the deletion. It leaves to the checker where the ReplicaSet's next retry stands, from 1 to 512 seconds, and the order of requests within a second. With self-heal on, the checker finds a schedule in which the configuration comes back first and the pod is never admitted. With the reconciler paused, or the ReplicaSet nudged right after the deletion, none of 500 sampled schedules breaks the repair, which is evidence rather than proof that none can. The nudged pod is admitted although its readiness takes 90 seconds.

{{ layer(n=2, type="Fit", id="reconciler-in-the-graph") }}The reconciler belongs in the start-time graph as a component of its own. Its edge to the webhook configuration is an edge from the repair: it decides whether the base case the earlier sections called for can exist at all. If the reconciler's own pods are matched by a webhook failing closed, it has an availability edge to that webhook as well. After a full restart it is then a member of the cycle, not a way out of it. The audit of start-time edges should include every controller that can re-create a webhook configuration. The runbook should switch off its self-heal, or its automated sync, before the first deletion.

{{ layer(n=2, type="Fit", id="two-correct-reconcilers") }}This is the series' seam in miniature. The reconciler is correct: it keeps the cluster equal to the repository, which is its whole job. The person repairing the cluster is correct: deleting the configuration is the documented way out. Each acts on the same object, and neither owns the moment at which the object has to stay absent.

> **Physical translation.** A building's doors lock themselves on a timer that the building's management resets every few seconds. A guard locked out of the building is told to disable the lock and step inside; once inside, the guard can let the others in whatever the lock does next. But the guard tries the door only at intervals that grew longer every time it was found locked, and the next try is minutes away. Management sees a lock that is off, which is not how the building is supposed to be, and turns it back on long before then. A knock on the guard's shoulder right after the lock goes off is all the repair needed.

</details>

## Configurations Kept on Disk

{{ layer(n=1, type="Bound", id="static-configs") }}Since Kubernetes 1.37 an API server can load webhook and policy configurations from files on disk at startup, a beta feature on by default{{ cite(ref="7", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. Their design document promises that they are "guaranteed to be active before the API server begins processing requests" and that they "Cannot be bypassed or modified through the Kubernetes API". It also sets two constraints that matter here. A webhook of this kind must be reached by a fixed address rather than through a cluster service, and "Each API server instance loads its own manifest files"{{ cite(ref="11", title="The Kubernetes Authors (2026) -- KEP-5793: Manifest Based Admission Control Config") }}.

{{ layer(n=2, type="Fit", id="static-policies") }}For the start-time graph the two kinds differ sharply. A policy kept on disk has no pods, so it adds no availability edge, and nothing in the cluster can delete it by accident. The design document's first story is that use, a rule against privileged containers "active the moment the API server starts, before any other workloads can be created". It is the in-process fix of [What Each Fix Costs](#what-each-fix-costs), made permanent.

{{ layer(n=2, type="Fit", id="static-webhooks") }}A webhook kept on disk keeps whatever availability edge its backend has. If the URL leads to pods in the cluster, those pods still have to start, and a full restart can still strand them. The documented way out is then gone. Deleting the configuration through the API, the repair of [A Repair the Reconciler Undoes](#a-repair-the-reconciler-undoes), is exactly what the feature forbids. The repair becomes an edit to a file on every API server, each of which watches its files and reloads them, while the cluster stays down. The reconciler's race disappears with the API path, and so does the operator's quickest exit. A webhook placed on disk for its protection should therefore have a backend outside the cycles it guards, which the requirement of a static address already pushes toward.

{{ layer(n=1, type="Bound", id="virtual-resources") }}The same release removed one class of edge altogether. Validating admission policies already skipped a fixed list of authentication and authorization requests, because "an admission control intercepting these resources can wedge a cluster out of its own auth path". From 1.37 webhooks skip them too, under a feature on by default{{ cite(ref="11", title="The Kubernetes Authors (2026) -- KEP-5793: Manifest Based Admission Control Config") }}. The list holds six resources that are never stored: token reviews and self-subject reviews for authentication, and for authorization the subject access reviews, local and self-subject access reviews, and self-subject rules reviews. A webhook can no longer stand between the API server and its own decisions about who is asking, whatever its rules say.

## A Webhook in Every Heartbeat

{{ layer(n=2, type="Fit", id="heartbeat-lead") }}A node's heartbeat is an update to its Lease, so a fail-closed webhook whose rules match Leases sits in every heartbeat. It cannot hold a node unknown for long, because the node reports its status as well, and the control plane counts that report as a heartbeat too. A webhook that matches Leases alone produces short spells in which the control plane marks a node's status unknown, each of which takes the node's pods out of their Services, the stable addresses that route traffic to them, for a moment. To get pods evicted it must match the node's status as well and fail nearly every call. The fix is a rule that never matches the namespace that holds the Leases.

<details>
<summary>The section in full</summary>

{{ layer(n=1, type="Bound", id="lease-heartbeat") }}A node tells the control plane it is alive by writing to the API: every heartbeat is an update to the node's Lease object. It is sent every 10 seconds, and retried with a backoff of 200 milliseconds up to 7 seconds when it fails{{ cite(ref="12", title="The Kubernetes Authors (2026) -- Kubernetes documentation: nodes and heartbeats, kubernetes.io") }}. A node the controller has not heard from for 50 seconds is marked unknown. The same page also speaks of "the 40 second default timeout for unreachable nodes", so the two figures in one document disagree; this post uses 50.

{{ layer(n=1, type="Bound", id="status-heartbeat") }}The Lease is one of two heartbeats. The documentation lists "Updates to the `.status` of a Node" beside it, and the kubelet makes such an update "either when there is change in status or if there has been no update for a configured interval", five minutes by default{{ cite(ref="12", title="The Kubernetes Authors (2026) -- Kubernetes documentation: nodes and heartbeats, kubernetes.io") }}. A node the controller has just marked unknown differs from the status its kubelet computes, so at its next check, every 10 seconds by default, the kubelet reports the node ready again. That report goes to the node's status subresource, a separate API path for that part of the node object. A rule on Leases does not match it, and neither does a rule on every resource, since `"*"` "matches all resources, but not subresources"{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. Only a rule such as `"*/*"` puts a webhook in both heartbeats.

{{ layer(n=1, type="Bound", id="lease-warning") }}Every heartbeat is therefore an admission request, and the good-practices page warns about it in one line: "Don't mutate node leases"{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. A validating webhook failing closed whose rules match every resource, as those of the policy engine Gatekeeper do apart from its own namespace, matches every node's Lease. Gatekeeper fails open, and that alone keeps its availability out of every node's heartbeat.

{{ layer(n=1, type="Bound", id="node-controller-limits") }}What the node controller does with nodes it cannot hear from is documented with care. After a node has been unknown for five minutes it starts evicting the node's pods, at most "1 node per 10 seconds". If at least 55% of a zone's nodes are unhealthy the rate is reduced, and evictions stop in a cluster of 50 nodes or fewer. When every zone is unhealthy, the controller assumes a problem between the control plane and the nodes and evicts nothing{{ cite(ref="12", title="The Kubernetes Authors (2026) -- Kubernetes documentation: nodes and heartbeats, kubernetes.io") }}.

{{ layer(n=2, type="Fit", id="total-outage-is-safe") }}A webhook that is completely down and sits in both heartbeats meets the corner case. Every heartbeat fails, every node's status turns unknown at once, and the node controller, reading that as a broken connection, evicts nothing. The pods keep running, though new pods cannot be scheduled onto nodes that look dead. It is the partial outage that the safeguard does not cover. The page says so in a parenthesis: "If there has been an outage and some nodes reappear, the node controller does evict pods from the remaining nodes that are unhealthy or unreachable."

{{ layer(n=3, type="Estimate", id="heartbeat-numbers") }}The model puts one node's renewals and status updates behind a webhook that fails each call it intercepts with probability {% katex() %}\phi{% end %}, with the documented intervals, backoff and grace period, for 200 hours.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="heartbeat-numbers-full") }}After a success a node gets 10 Lease attempts before its status turns unknown. With rules that do not match the status update, no unknown spell lasts more than 10 seconds at any {% katex() %}\phi{% end %}. The node is unknown 2.75% of the time at 0.8, 7.5% at 0.9 and 16.7% when every Lease update fails, and none of those spells comes near the five minutes after which pods are evicted. With rules that match the status update too, the longest spell is 130 seconds at 0.9 and still evicts nothing. At 0.95 the node is unknown 34% of the time, with 0.01 spells of five minutes or more an hour. At 0.99 it is unknown 75% of the time, with 2.6 such spells an hour.

</details>

{{ layer(n=3, type="Estimate", id="heartbeat-past-the-limit") }}At 0.99, with both heartbeats matched, the share of unknown nodes passes 55%, the controller drops to one node every 100 seconds, and up to 36 nodes an hour in a cluster of 100 are evicted. When every call fails, none are.

{{ layer(n=3, type="Estimate", id="heartbeat-latency") }}A webhook under load more often hangs than refuses, and the API server waits out its timeout, ten seconds by default, before the renewal fails and the backoff starts. Then only four Lease attempts start in time. With both heartbeats matched and ten-second failures, the node is unknown 24.4% of the time at 0.9 and 41.0% at 0.95, against 16.2% and 34.2% for failures that cost nothing, and spells of five minutes or more appear from 0.95 either way. With the status update unmatched, the slow failures still end every spell within 10 seconds.

{{ layer(n=2, type="Fit", id="worse-when-half-working") }}With both heartbeats in its rules, a webhook that answers one heartbeat in a hundred does more damage than one that answers none. The safeguard is designed for a total loss of contact, and it works for one. A webhook with a few replicas left, or recovering after an outage, can sit in the regime the safeguard was not written for. Enough nodes reappear for the controller to trust its view, and the rest are evicted for a failure that is the webhook's, not theirs. With the status update outside its rules, the same webhook only flickers nodes unknown. Each spell marks the node's pods not ready and takes them out of their Services until the kubelet reports them again, a cost paid in moments rather than in evictions.

{{ layer(n=2, type="Fit", id="heartbeat-fix") }}The fix is the one the good-practices page gives: rules that never match the namespace that holds the Leases. It is worth checking explicitly, because a webhook written to check workloads rarely means to match Leases, and a rule that matches every resource matches them anyway. A namespace selector that excludes that namespace by name removes this edge without changing what the webhook checks for any workload. A rule on `"*/*"` deserves the same check for the status of nodes.

</details>

## How Three Projects Ship Their Webhooks

{{ layer(n=2, type="Fit", id="three-projects") }}The documented fixes are not hypothetical. Three widely used projects that install admission webhooks have each chosen a point in the fix region, and their default installations and documentation say which. Read together, they show the region of Definition 15 drawn by the people who live in it.

{{ layer(n=1, type="Bound", id="gatekeeper") }}Gatekeeper, the policy controller of the Open Policy Agent project, ships its pod webhooks failing open, with short timeouts, and excludes its own namespace and any namespace labeled to opt out. The one webhook it ships failing closed checks namespaces, not pods, and it excludes its own namespace too{{ cite(ref="13", title="Open Policy Agent Gatekeeper Authors (2026) -- Gatekeeper, default installation") }}.

{{ layer(n=2, type="Fit", id="gatekeeper-reading") }}In the terms of this post, Gatekeeper removes every availability edge by failing open and every rejection edge to itself with exclusion. It pays twice for that. Its own namespace is never checked, and while it is unreachable nothing it would have rejected is rejected. The namespace webhook keeps one availability edge on purpose. While Gatekeeper is down, namespaces cannot be created or labeled, because the label that exempts a namespace is the label it guards.

{{ layer(n=1, type="Bound", id="cert-manager") }}cert-manager ships both of its webhooks failing closed, with the longest timeout the API allows, but they intercept only the project's own certificate resources, never pods{{ cite(ref="13", title="cert-manager Authors (2026) -- cert-manager v1.21.3, default installation") }}.

{{ layer(n=2, type="Fit", id="cert-manager-reading") }}cert-manager has no start-time edge to its own pods, and it needs no exclusion to avoid one, because its rules never match a pod. The webhook fails closed, and the edge it creates points only at certificate objects. The lesson is that the rules decide the edge before the failure policy does. A webhook that intercepts only its own resource types can fail closed without stranding anything at start. It can still block the renewal of a certificate while it is down. That is an edge in time rather than at start, and the start-time graph does not show it.

{{ layer(n=1, type="Bound", id="kyverno") }}Kyverno writes the trade-off out in its installation guide. Its webhooks fail closed by default, so "if the API server cannot reach Kyverno in its attempt to send an AdmissionReview request for a resource that matches a policy, the request will fail". The guide offers two installations. Not excluding the system namespaces gives "a more secure-by-default posture but potentially requiring manual recovery steps in some outage scenarios"; excluding them gives "easier cluster recovery"{{ cite(ref="14", title="Kyverno Authors (2026) -- Installation guide and Kyverno v1.19.2") }}. Its current default installation excludes Kyverno's own namespace and the system namespace.

{{ layer(n=1, type="Bound", id="kyverno-price") }}The guide also prices that exclusion. With it, "Kyverno should be able to recover by itself with no manual intervention", and securing the excluded namespaces "lies in the hands of the cluster administrator to implement"{{ cite(ref="14", title="Kyverno Authors (2026) -- Installation guide and Kyverno v1.19.2") }}.

{{ layer(n=2, type="Fit", id="three-points") }}The three projects sit at three points of Definition 15. Gatekeeper gives up availability edges and its own namespace. cert-manager fails closed and narrows its rules until no start-time edge is left. Kyverno fails closed, excludes its own namespace by default, and tells its users in plain words what the other choice costs. None of the three claims a fix that is free, and each fix leaves something unchecked that the documentation then hands to the cluster's administrator. None of them can say what happens when two of them are installed in one cluster with rules that match each other's pods. That question belongs to no single project.

## Self-Exclusion Removes Loops, Not Cycles

{{ layer(n=2, type="Fit", id="loops-not-cycles") }}The default that two of the three projects ship, excluding the webhook's own namespace, removes one edge: the webhook's edge to itself. In a start-time graph that edge is a loop, the shortest cycle there is. It is not the cycle the good-practices page names first. That one is "Two webhooks check each other's Pods"{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}, and it has no loop in it at all. Each webhook can exclude its own namespace and still check the other's.

{{ layer(n=2, type="Fit", id="cluster-wide-webhooks") }}A webhook whose rules match pods in every namespace except its own matches every other webhook's pods. Install two of them, each failing closed, and each has an availability edge to the other. Install a third, and every pair has one in each direction. Every project's documentation can be followed exactly, every webhook can recover from the loss of its own pods, and the cluster still holds a cycle through all of them.

{{ layer(n=1, type="Bound", id="two-real-defaults") }}Two widely installed projects ship that shape. Kyverno's webhooks fail closed and exclude only the system namespace and Kyverno's own, so with any Kyverno policy on pods its webhook sees every other pod in the cluster. When Kyverno cannot confirm its own health, after a restart included, it keeps the webhook configuration it last wrote{{ cite(ref="14", title="Kyverno Authors (2026) -- Installation guide and Kyverno v1.19.2") }}. A report from May 2026 shows what that costs. After a scheduled stop and start of a managed cluster, the stale configurations, still failing closed, kept the cluster from coming back. Only deleting them by hand broke the deadlock. Kyverno 1.19 answered with a setting that lets nodes and certificate signing requests past those webhooks while no Kyverno pod runs, off by default{{ cite(ref="14", title="Kyverno Authors (2026) -- issue 16177, Admission controller bootstrap deadlock on AKS cluster after restart, and its fix") }}. Consul's injector is on by default, fails closed, and skips the system and platform namespaces and its own pods{{ cite(ref="13", title="HashiCorp (2026) -- Consul on Kubernetes, connect injector defaults") }}. Each project follows the good-practices page, and each matches the other's pods.

{{ layer(n=3, type="Estimate", id="two-real-numbers") }}The model builds the start-time graph of fifteen components at their shipped defaults. Thirteen are widely installed projects whose webhooks act on pods, among them the meshes, the policy engines and the identity injectors; cert-manager and the cluster's DNS complete the set. Kyverno and Consul form the one cycle. After a full restart twelve of the fifteen stay down: every component outside the system namespace, because each of them needs one of the two webhooks of the cycle. Only the three installed there, which both webhooks exclude, come back. Without Consul nothing stays down, and nothing does without Kyverno. One exclusion of Kyverno's namespace from Consul's selector, or Kyverno's option to force its webhooks to fail open, also leaves nothing down.

<div style="margin:1.5em 0;">
<canvas id="chart-start-cycle" role="img" aria-label="Three panels, one per setting, each with four boxes: Kyverno, the Consul injector, the ten other components and the three in kube-system; an arrow means a component waits for that webhook. Shipped defaults: Kyverno and Consul wait on each other and the ten wait on both, so those twelve never start; the three in kube-system start in round 1: 3 of 15 come back. Consul excludes Kyverno's namespace: Kyverno's wait on Consul is crossed out; Kyverno starts in the first round of recovery, Consul in the second, the ten in the third: all 15 back. Kyverno fails open: every wait on Kyverno is crossed out; Consul starts in round 1, Kyverno and the ten in round 2: all 15 back." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('chart-start-cycle');if(!cv)return;var ctx=cv.getContext('2d');var G={"panels":[{"lane":{"kyverno":null,"consul":null,"ten":null,"sys":1},"waits":[["consul","kyverno"],["kyverno","consul"],["ten","consul"],["ten","kyverno"]],"removed":[],"up":3,"rounds":1},{"lane":{"kyverno":1,"consul":2,"ten":3,"sys":1},"waits":[["consul","kyverno"],["ten","consul"],["ten","kyverno"]],"removed":[["kyverno","consul"]],"up":15,"rounds":3},{"lane":{"kyverno":2,"consul":1,"ten":2,"sys":1},"waits":[["kyverno","consul"],["ten","consul"]],"removed":[["consul","kyverno"],["ten","kyverno"]],"up":15,"rounds":2}],"titles":["Shipped defaults","Consul excludes Kyverno's namespace","Kyverno fails open"],"subs":["as installed","Kyverno no longer waits on Consul","no one waits on Kyverno any more"],"results":["3 of 15 come back","all 15 back, in 3 rounds","all 15 back, in 2 rounds"],"names":{"kyverno":"Kyverno","consul":"Consul","ten":"10 others","sys":"3 in kube-system"}};var W=0,H=0;
function dark(){return window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;}
function pal(){return dark()?{bg:'#1e1e1e',ink:'#e6e6e6',sub:'#a9b1b6',up:'#81c784',upFill:'#25332a',down:'#ef9a9a',downFill:'#3a2828',wait:'#b0bec5',gone:'#5c6366',x:'#ef9a9a',rule:'#33383a'}:{bg:'#ffffff',ink:'#263238',sub:'#5f6b73',up:'#2e7d32',upFill:'#eef6ee',down:'#c62828',downFill:'#fcefef',wait:'#546e7a',gone:'#c9d0d4',x:'#c62828',rule:'#e3e7ea'};}
function T(s,x,y,al,col,font,bl){ctx.font=font;ctx.fillStyle=col;ctx.textAlign=al||'center';ctx.textBaseline=bl||'middle';ctx.fillText(s,Math.round(x),Math.round(y));}
function fit(s,maxW,size,bold){var f=size;while(f>8){ctx.font=(bold?'bold ':'')+f+'px sans-serif';if(ctx.measureText(s).width<=maxW)break;f--;}return ctx.font;}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x0,y0,x1,y1,col,w,dash){ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.setLineDash(dash?[4,4]:[]);ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();ctx.setLineDash([]);
if(!dash){var a=Math.atan2(y1-y0,x1-x0),s=8;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x1-s*Math.cos(a-0.42),y1-s*Math.sin(a-0.42));ctx.lineTo(x1-s*Math.cos(a+0.42),y1-s*Math.sin(a+0.42));ctx.closePath();ctx.fill();}}
function cross(x,y,col){ctx.strokeStyle=col;ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(x-6,y-6);ctx.lineTo(x+6,y+6);ctx.moveTo(x+6,y-6);ctx.lineTo(x-6,y+6);ctx.stroke();}
function panel(i,px,py,pw,P){var p=G.panels[i],bw=Math.min(96,pw*0.38),bh=40,gap=pw-2*bw-16;
var B={kyverno:{x:px+8,y:py+56,w:bw,h:bh},consul:{x:px+pw-8-bw,y:py+56,w:bw,h:bh},ten:{x:px+(pw-bw*1.1)/2,y:py+56+bh+56,w:bw*1.1,h:bh},sys:{x:px+(pw-bw*1.6)/2,y:py+56+2*bh+84,w:bw*1.6,h:bh-6}};
T(G.titles[i],px+pw/2,py+12,'center',P.ink,fit(G.titles[i],pw-8,13,true));T(G.subs[i],px+pw/2,py+31,'center',P.sub,fit(G.subs[i],pw-8,11,false));
function has(list,a,b){return list.some(function(w){return w[0]===a&&w[1]===b;});}
var K=B.kyverno,C=B.consul,Tn=B.ten;
var lines=[['kyverno','consul',K.x+K.w,K.y+K.h*0.32,C.x,C.y+C.h*0.32],['consul','kyverno',C.x,C.y+C.h*0.68,K.x+K.w,K.y+K.h*0.68],
['ten','kyverno',Tn.x+Tn.w*0.3,Tn.y,K.x+K.w*0.6,K.y+K.h],['ten','consul',Tn.x+Tn.w*0.7,Tn.y,C.x+C.w*0.4,C.y+C.h]];
lines.forEach(function(l){var on=has(p.waits,l[0],l[1]),gone=has(p.removed,l[0],l[1]);if(!on&&!gone)return;
if(on)arrow(l[2],l[3],l[4],l[5],P.wait,1.8,false);else{arrow(l[2],l[3],l[4],l[5],P.gone,1.4,true);cross((l[2]+l[4])/2,(l[3]+l[5])/2,P.x);}});
['kyverno','consul','ten','sys'].forEach(function(g){var b=B[g],v=p.lane[g],up=v!==null&&v!==undefined;rr(b.x,b.y,b.w,b.h,8);ctx.fillStyle=up?P.upFill:P.downFill;ctx.fill();ctx.lineWidth=g==='kyverno'||g==='consul'?2.2:1.6;ctx.strokeStyle=up?P.up:P.down;ctx.stroke();
T(G.names[g],b.x+b.w/2,b.y+b.h*0.36,'center',P.ink,fit(G.names[g],b.w-8,12,true));T(up?'round '+v:'never',b.x+b.w/2,b.y+b.h*0.74,'center',up?P.up:P.down,'bold 11px sans-serif');});
T(G.results[i],px+pw/2,py+56+2*bh+84+bh+16,'center',p.up<15?P.down:P.up,fit(G.results[i],pw-8,13,true));}
function draw(){W=cv.clientWidth;if(W<10)return;var nar=W<640,P=pal(),pad=8,ph=56+3*40+84+30,gap=18;
H=nar?3*ph+2*gap+40:ph+44;
cv.style.height=H+'px';if(cv.clientHeight&&cv.clientHeight!==H){cv.style.height=(2*H-cv.clientHeight)+'px';}
var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);
ctx.fillStyle=P.bg;ctx.fillRect(0,0,W,H);
for(var i=0;i<3;i++){var px,py,pw;if(nar){pw=Math.min(W-2*pad,360);px=(W-pw)/2;py=i*(ph+gap);}else{pw=(W-2*pad-2*gap)/3;px=pad+i*(pw+gap);py=0;}
if(i>0){ctx.fillStyle=P.rule;if(nar)ctx.fillRect(pad,py-gap/2,W-2*pad,1);else ctx.fillRect(Math.round(px-gap/2),8,1,ph-8);}panel(i,px,py,pw,P);}
var ly=H-14;arrow(pad,ly,pad+28,ly,P.wait,1.8,false);T('waits for that webhook',pad+36,ly,'left',P.sub,'11px sans-serif');
var lx=pad+200;arrow(lx,ly,lx+28,ly,P.gone,1.4,true);cross(lx+14,ly,P.x);T('wait the fix removes',lx+36,ly,'left',P.sub,'11px sans-serif');}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',draw);}else{draw();}
window.addEventListener('load',draw);window.addEventListener('resize',draw);
var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
<figcaption>Breaking one wait is enough. The fifteen surveyed components after a full restart, at their shipped defaults and under two fixes. An arrow means a component waits for that webhook, and a crossed-out arrow is a wait the fix removes. With the defaults Kyverno and Consul wait on each other, so neither starts, and the ten others, which wait on both, never start either: 3 of 15 come back. Removing Kyverno's wait on Consul brings all fifteen back in three rounds; Kyverno failing open removes every wait on Kyverno and does it in two.</figcaption>
</div>

{{ layer(n=2, type="Fit", id="two-real-reading") }}The pair needs no unusual configuration, only a policy on Pods. It is also a pair, an interaction of the lowest order, which any review of the two projects together would find. It is missed because neither project's documentation looks at the other, and a cluster's add-ons are installed one at a time, months apart, each checked against its own guide.

{{ layer(n=3, type="Estimate", id="fix-set-numbers") }}The model counts what that costs. Breaking every cycle with exclusions takes one for each pair of webhooks, so the work grows with the square of their number; failing open takes one fewer than the number of webhooks.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="fix-set-numbers-full") }}With two, three, four or five such webhooks, a full restart strands all of them, as Proposition 23 says it must. Breaking every cycle takes 1, 3, 6 or 10 exclusions of one webhook's namespace from another's rules, one for every pair. Switching webhooks to fail open takes 1, 2, 3 or 4 of them instead. Narrower rules help less than they seem to. Suppose each webhook matches another's pods only with probability one half. A cycle then remains in exactly a quarter of clusters of two, since each must match the other, and in 0.609 of three, 0.867 of four and 0.972 of five. A full restart of five strands 4.53 of them on average.

</details>

{{ layer(n=1, type="Bound", id="fix-is-feedback-set") }}Choosing the cheapest fix is a problem with a name. Removing the fewest edges so that no cycle remains is the minimum feedback arc set, and removing the fewest components is the minimum feedback vertex set. Both were among the problems Karp showed to be NP-complete in 1972{{ cite(ref="15", title="Karp, R.M. (1972) -- Reducibility among Combinatorial Problems, in Complexity of Computer Computations, Plenum, 85-103") }}. For the handful of webhooks a cluster runs, both are small enough to solve exactly by trying every order or every subset, which is what the model does. The hardness matters for a different reason. No local rule, such as each webhook excluding its own namespace, can be relied on to find the cheapest fix, because the cheapest fix depends on the whole graph.

{{ layer(n=2, type="Fit", id="what-the-cheapest-fix-means") }}The two kinds of fix also cost different things. An exclusion leaves one webhook's checks off one other webhook's pods. Switching a webhook to fail open leaves all of its checks off everything while it is down, and its rejection edges in place. For five cluster-wide webhooks the choice is between ten narrow holes and four wide ones, and which is cheaper depends on what each webhook is for, which no graph records. The audit can say how many holes are needed. It cannot say where a security team is willing to have them.

## What a Thousand Charts Install

{{ layer(n=4, type="Measured", id="census") }}That question can be asked of the charts people install. Artifact Hub ranks published Helm charts, packages of Kubernetes objects with configurable defaults, by stars{{ cite(ref="16", title="The Artifact Hub Authors (2026) -- Artifact Hub, Helm charts ranked by stars") }}, and the experiment renders the thousand most starred, turning each into the objects it would install, at their default values, each in a namespace that carries only its name. Of the 841 that render without a value the user must supply, 72 install admission webhooks, 431 in all, and 300 of those fail closed. Another 67 grant their own controllers the right to change webhook configurations at run time, the way Kyverno registers its webhooks, and a rendering cannot see what those add.

{{ layer(n=4, type="Measured", id="census-self") }}The guarantee each project owns is kept. Of the 22 fail-closed webhooks that intercept Pod creation, one matches a pod that serves it. It exempts any namespace labeled to opt out, a label a real install adds to its namespace and the census does not. Of the 22 that fail open, 14 match their own pods, which costs nothing at start.

{{ layer(n=4, type="Measured", id="census-cross") }}The pairs belong to no one. Four charts ship a fail-closed webhook on Pod creation whose selectors pass the pods of nearly every namespace. They are Consul's connect injector, the Connaisseur image verifier, the k8tz time-zone injector and Keptn's lifecycle operator. Each matches the pods that serve the webhooks of 63 or 64 other charts. Any two of the four installed together form a start-time cycle of Proposition 23, six possible cycles in all. After a full restart neither member of a cycle comes back without a hand. Across the 65 charts that ship webhook servers, the census counts 255 start-time edges between charts. The other 7 of the 72 point their webhooks at servers their rendering does not contain, so no edge can be traced to them.

{{ layer(n=2, type="Fit", id="census-scope") }}Each of the four charts is correct alone, and the cycle exists only in a cluster that installs two of them. The census reads defaults in namespaces that carry only their names. An operator who labels a namespace, narrows a selector or installs into the system namespace changes edges in either direction. The 67 charts that register webhooks at run time add edges it cannot count. It measures what the defaults set up, not any running cluster. What that shape does in a running cluster is on record for a webhook of the same kind. Kyverno's troubleshooting guide lists a blocked API server among its known problems. It says the problem "can happen if all Kyverno Pods are down, due typically to a cluster outage or improper scaling/killing of full node groups" while policies fail closed on Pods{{ cite(ref="14", title="Kyverno Authors (2026) -- Troubleshooting guide, section API server is blocked") }}. The May 2026 report in [Self-Exclusion Removes Loops, Not Cycles](#self-exclusion-removes-loops-not-cycles) is one such outage. The census counts how many charts carry the shape, and the guide and the report show what the shape does.

{{ layer(n=4, type="Measured", id="census-assembled") }}Real clusters install some charts and not others, so the experiment assembles clusters from the census and asks how often one has a cycle. It is a counting question of the kind Proposition 24 answered for failures. A cluster of {% katex() %}n{% end %} charts drawn from the 841 holds two of the four injectors with probability {% katex() %}1 - \left[\binom{837}{n} + 4\binom{837}{n-1}\right] / \binom{841}{n}{% end %}. That is 1.2% at 40 charts, 4.7% at 80, 17% at 160 and 49% at 320, and 2,000 sampled clusters at each size agree. Every cluster with a cycle strands every chart in it, because each chart needs both injectors.

{{ layer(n=4, type="Measured", id="census-assembled-weighted") }}Drawing charts in proportion to their stars, a rough stand-in for how often teams install them, changes little: about 1% at 40 and 53% at 320. Either way the probability is conditional on how the charts are drawn, which no public record shows for real clusters.

{{ layer(n=2, type="Fit", id="census-scale") }}How many charts a real cluster installs is not on record either. At the tens of charts a team is likely to run, a cycle from these four is rare: 1.2% of clusters at 40. The larger sizes show how fast the chance grows as a cluster adds charts, not what a typical cluster holds. The count also leaves out the 67 charts whose controllers register webhooks at run time, Kyverno's among them. A webhook added at run time can only add needs, so at every size those charts push the chance up, not down.

<div style="margin:1.5em 0;">
<canvas id="chart-census-cycle" role="img" aria-label="Probability that a cluster of n charts drawn from the 841 rendered charts contains a start-time cycle, counted and sampled. 10 charts: 0.1% counted, 0.1% sampled; 20 charts: 0.3% counted, 0.4% sampled; 40 charts: 1.2% counted, 1.1% sampled; 80 charts: 4.7% counted, 5.1% sampled; 160 charts: 16.6% counted, 16.7% sampled; 320 charts: 49.1% counted, 48.9% sampled; 640 charts: 95.6% counted, 95.0% sampled. After a full restart every cluster with a cycle strands all its charts." style="width:100%;height:300px;display:block;"></canvas>
<figcaption>Two injectors make a cycle. The share of clusters assembled from n published charts that contain a start-time cycle, counted from the four charts whose fail-closed injectors match nearly every namespace (line), sampled uniformly (circles) and sampled in proportion to stars (dots). At 40 charts it is 1.2%, and it grows to 49% at 320; after a full restart every cluster with a cycle strands every chart in it. The 300 most starred charts together hold only one of the four.</figcaption>
<script>
(function(){var S={"id":"chart-census-cycle","h":300,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[10,0.0008],[20,0.0031],[40,0.0125],[80,0.0473],[160,0.1656],[320,0.491],[640,0.9556]],"c":"b","w":2.5},{"t":"pt","x":10,"y":0.0005,"r":4,"c":"a","open":true},{"t":"pt","x":20,"y":0.0035,"r":4,"c":"a","open":true},{"t":"pt","x":40,"y":0.0115,"r":4,"c":"a","open":true},{"t":"pt","x":80,"y":0.0515,"r":4,"c":"a","open":true},{"t":"pt","x":160,"y":0.1665,"r":4,"c":"a","open":true},{"t":"pt","x":320,"y":0.489,"r":4,"c":"a","open":true},{"t":"pt","x":640,"y":0.9495,"r":4,"c":"a","open":true},{"t":"pt","x":10,"y":0.0,"r":3,"c":"c"},{"t":"pt","x":20,"y":0.0025,"r":3,"c":"c"},{"t":"pt","x":40,"y":0.0095,"r":3,"c":"c"},{"t":"pt","x":80,"y":0.037,"r":3,"c":"c"},{"t":"pt","x":160,"y":0.158,"r":3,"c":"c"},{"t":"pt","x":320,"y":0.5305,"r":3,"c":"c"},{"t":"pt","x":640,"y":0.974,"r":3,"c":"c"},{"t":"txt","x":20,"y":0.62,"s":"line: counted, charts drawn uniformly","n":"line: counted","al":"left","c":"b","b":true},{"t":"txt","x":20,"y":0.52,"s":"circles: sampled uniformly","n":"circles: uniform","al":"left","c":"a"},{"t":"txt","x":20,"y":0.42,"s":"dots: sampled in proportion to stars","n":"dots: by stars","al":"left","c":"c"}],"X":{"lo":8,"hi":800,"log":true,"ticks":[[10,"10"],[20,"20"],[40,"40"],[80,"80"],[160,"160"],[320,"320"],[640,"640"]],"title":"charts installed, drawn from the census","ntitle":"charts"},"Y":{"lo":0,"hi":1.0,"ticks":[[0,"0%"],[0.25,"25%"],[0.5,"50%"],[0.75,"75%"],[1.0,"100%"]],"title":"clusters with a start-time cycle","ntitle":"with a cycle"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="census-popular") }}Popular clusters are safer than random ones. Consul is the 59th most starred chart, and the other three rank 378th, 671st and 797th. Installed together, the 300 most starred charts that render hold only Consul and strand nothing, and the 600 most starred hold three of the four and strand all 600. The risk sits in the long tail of charts a team adds one at a time, each reviewed on its own.

## On a Real API Server

{{ layer(n=4, type="Measured", id="real-cycle-setup") }}The cycle above comes from a model of admission and the ReplicaSet controller, so the experiment also runs them. It starts the released Kubernetes 1.37.3 API server, controller manager and scheduler{{ cite(ref="7", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }} as ordinary processes, with emulated nodes that run every pod the server admits. Two injectors each fail closed on Pod creation and match every namespace but their own and the system namespace, as the four in the census do. Each injector's webhook server runs exactly while a pod of its deployment runs. Each case installs its members, then deletes every pod at once, the loss a node replacement or a restore causes, and watches for 90 seconds.

{{ layer(n=4, type="Measured", id="real-cycle-results") }}The server and the controller do what Proposition 23 says. The application alone recovers. With either injector it recovers too, after the server refuses its pods seven times while the injector's own pods come back. The two injectors together stay at no running pods, each refused 13 or 14 times with the webhook unreachable. With an application whose pods both injectors match added, all three stay down, although the application recovers beside each injector alone. One more excluded namespace in one injector's selector, and all three recover. A single injector that matches its own pods stays down as well, refused 14 times.

{{ layer(n=2, type="Fit", id="real-cycle-reading") }}This is the structure the census found in published defaults, played out by the controllers that run every cluster. The two injectors strand each other, and a check of that pair finds them. The application is stranded only when both are present, so a check of any pair that includes it passes, and for the application the failure has size three. The run leaves out a real kubelet and real injectors. The model's rule is that a pod is created only if every fail-closed webhook it matches answers. The run shows that this is the rule the server enforces, and that the ReplicaSet controller's retries do not get past it.

## When the Graph Grows

{{ layer(n=2, type="Fit", id="growth-question") }}The surveyed defaults are fifteen components and one cycle. A platform team running a shared control plane, with operators, admission policies, meshes and per-tenant controllers, can run hundreds of components, more than any review reads as a graph, and a cluster that installs more projects draws more edges. The question then changes from whether one pair checks each other to how the set of stranded components grows with the density of needs. Random graphs answer it, and the answer has the shape of a phase transition.

<span id="prop-26"></span>
<details>
<summary>Proposition 26 -- A Giant Stranded Core: in a large random start-time graph a giant set of components stranded by a full restart appears exactly where the mean product of in- and out-degree passes the mean degree</summary>

**Proposition 26** (A Giant Stranded Core). *Let a start-time graph be drawn with independent components and a joint distribution of each component's in-degree {% katex() %}k_{\text{in}}{% end %} (components that need it) and out-degree {% katex() %}k_{\text{out}}{% end %} (components it needs), of mean {% katex() %}\bar{k}{% end %}. In the large-graph limit, a full restart strands a nonzero share of the components exactly when*

{% katex(block=true) %}
\mathbb{E}[k_{\text{in}}\,k_{\text{out}}] > \bar{k}
{% end %}

*With both degrees independent this is {% katex() %}\bar{k} > 1{% end %}. With both drawn around one weight {% katex() %}\omega{% end %} per component, it is {% katex() %}\bar{k} > \mathbb{E}[\omega]^2/\mathbb{E}[\omega^2]{% end %}, which is zero when the weights have no second moment.*

*Proof.* By Proposition 23 with every component down, the stranded components are those with a path of needs into a cycle. In the large-graph limit these are the giant strongly connected component, a set in which every member reaches every other through needs, and the giant in-component, the components with a path of needs into it. Dorogovtsev and two coauthors showed that both appear, together with the giant out-component, where {% katex() %}\sum (2k_{\text{in}}k_{\text{out}} - k_{\text{in}} - k_{\text{out}})P(k_{\text{in}}, k_{\text{out}}) > 0{% end %}{{ cite(ref="17", title="Dorogovtsev, S.N., Mendes, J.F.F. & Samukhin, A.N. (2001) -- Giant strongly connected component of directed networks, Physical Review E 64, 025101") }}, which is the stated condition. With both degrees Poisson of mean {% katex() %}\bar{k}\,\omega/\mathbb{E}[\omega]{% end %} given the weight, {% katex() %}\mathbb{E}[k_{\text{in}}k_{\text{out}}] = \bar{k}^2\,\mathbb{E}[\omega^2]/\mathbb{E}[\omega]^2{% end %}.

</details>

{{ layer(n=3, type="Estimate", id="percolation-numbers") }}The model draws thirty start-time graphs of 1,000 components for each setting, because near the threshold one draw varies widely. The share a full restart strands, by mean needs per component:

| Graph | Threshold | Share stranded |
| :--- | :--- | :--- |
| Independent degrees | 1 | 7.9% at 1, 26.5% at 1.2, 79.2% at 2 |
| Pareto weights, exponent 2.5 | 0.56 in the limit, 0.66 for the truncated weights of a 1,000-component draw | 1.2% at 0.5, 12.9% at 0.8, 29.3% at 1 |
| Pareto weights, exponent 1.8, no second moment | 0.34 as drawn | 7.4% at 0.5 |

{{ layer(n=2, type="Fit", id="percolation-below-threshold") }}Below the threshold the few components stranded sit on short cycles that a finite draw happens to contain, and their share falls toward zero as the graph grows. Above it the stranded core keeps its share.

<div style="margin:1.5em 0;">
<canvas id="chart-percolation" role="img" aria-label="Share of 1,000 components stranded after a full restart against the mean number of start-time needs per component. Independent degrees: 0.2: 0, 0.5: 0.001, 0.8: 0.020, 1.0: 0.079, 1.2: 0.265, 1.5: 0.563, 2.0: 0.792. Hubs, Pareto weights of exponent 2.5: 0.001, 0.012, 0.129, 0.293, 0.423, 0.584, 0.741. Hubs, exponent 1.8: 0.006, 0.074, 0.245, 0.350, 0.441, 0.553, 0.687." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Hubs strand a restart sooner. Share of components that never start after a full restart, against the mean number of components each one needs, for random start-time graphs of 1,000 components, the mean of 30 draws. With independent degrees the stranded set appears near one need per component. With hubs whose needs and dependents grow together it appears earlier, near the predicted 0.56 for weights of exponent 2.5, and almost at once for exponent 1.8, whose weights have no second moment.</figcaption>
<script>
(function(){var S={"h":320,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"vline","x":1.0,"c":"g"},{"t":"line","pts":[[0.2,0.0],[0.5,0.001],[0.8,0.02],[1.0,0.079],[1.2,0.265],[1.5,0.563],[2.0,0.792]],"c":"b","mk":3},{"t":"line","pts":[[0.2,0.001],[0.5,0.012],[0.8,0.129],[1.0,0.293],[1.2,0.423],[1.5,0.584],[2.0,0.741]],"c":"d","mk":3},{"t":"line","pts":[[0.2,0.006],[0.5,0.074],[0.8,0.245],[1.0,0.35],[1.2,0.441],[1.5,0.553],[2.0,0.687]],"c":"a","mk":3},{"t":"txt","x":1.2,"y":0.265,"s":"independent degrees","n":"independent","al":"left","bl":"top","dx":6,"dy":2,"c":"b"},{"t":"txt","x":1.5,"y":0.584,"s":"hubs, exponent 2.5","n":"2.5","al":"right","bl":"bottom","dx":-8,"dy":-6,"c":"d"},{"t":"txt","x":0.5,"y":0.074,"s":"hubs, exponent 1.8","n":"1.8","al":"right","bl":"bottom","dx":-6,"dy":-4,"c":"a","b":true},{"t":"txt","x":1.0,"y":0.95,"s":"one need per component","n":"","al":"left","bl":"middle","dx":4,"c":"g"}],"X":{"lo":0.15,"hi":2.05,"ticks":[[0.5,"0.5"],[1.0,"1"],[1.5,"1.5"],[2.0,"2"]],"title":"mean start-time needs per component","ntitle":"mean needs"},"Y":{"lo":-0.02,"hi":1.0,"ticks":[[0,"0%"],[0.25,"25%"],[0.5,"50%"],[0.75,"75%"]],"title":"share stranded after a full restart","ntitle":"share stranded"},"id":"chart-percolation"};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="percolation-reading") }}A control plane's start-time graph has hubs. Cluster DNS, a mesh's injector and a policy engine that fails closed on every pod are each needed by most components. Each needs a few things of its own: a certificate, a network, the API it watches. A hub that both needs and is needed is what raises the mean product of the two degrees, and with it the danger. A graph with such hubs crosses the transition at a density where a graph without them would still be safe. The surveyed defaults are fifteen components, too few for an asymptotic threshold to say much. Their degrees put them exactly on it, with one small cycle, and each component added that both needs and is needed moves the graph past it. The census shows the same structure at scale. The 100 or 300 most starred charts installed together hold one injector, which every other chart needs and which needs nothing, and the ratio of Proposition 26, the mean product of a component's in- and out-degree over its mean degree, is 0. All 841 together hold the four injectors that need each other, and the ratio is 3.0, far past the threshold, with every chart stranded. [The Constraint Sequence Framework](@/blog/2025-12-27/index.md) orders what binds as the graph grows. Below the threshold the binding constraint is a particular pair, which an audit can name. Above it the binding constraint is the giant core, which no pairwise audit can see whole.

> **Physical translation.** A town's shops lend each other tools. With few loans, a power cut that closes every shop leaves a handful of pairs each waiting for the other's drill. Past some number of loans per shop the waiting chains link up, and most of the town waits on itself. A hardware store that lends to everyone and borrows from a few brings that day much sooner.

## A Controller That Breaks the Cycle at Restart

{{ layer(n=2, type="Fit", id="controller-idea") }}The documented repair of a bound cycle is to relax an edge by hand, suspending a need until the cycle's members are up: switch a webhook to fail open, or exclude a namespace, and restore it afterwards. A controller can do that at restart from the start-time graph. That is what the autonomic computing program proposed for systems too complex to repair by hand. Kephart and Chess described systems that manage themselves toward objectives an administrator sets{{ cite(ref="18", title="Kephart, J.O. & Chess, D.M. (2003) -- The Vision of Autonomic Computing, IEEE Computer 36(1)") }}, as [Two Setpoints for One Number](@/blog/2026-11-01/index.md) quoted them. Here the objective is a cluster that comes back.

{{ layer(n=1, type="Bound", id="relaxation-set") }}What the controller needs follows from Proposition 23. Relax every start-time edge into each component of a set {% katex() %}F{% end %}. Every cycle through a component enters it by an edge, so this breaks exactly the cycles {% katex() %}F{% end %} meets. By Proposition 23 every component then starts if and only if {% katex() %}F{% end %} meets every cycle. Such a set is a feedback vertex set, and finding the smallest is one of Karp's NP-complete problems, so a controller works with an upper bound. The greedy rule this post uses is a plain one. Network science has stronger heuristics for the same problem on large random graphs, among them decycling by belief propagation, so the counts below bound the smallest set from above and can be improved{{ cite(ref="17", title="Dorogovtsev, S.N. and coauthors (2001); and Braunstein, A., Dall'Asta, L., Semerjian, G. & Zdeborová, L. (2016) -- Network dismantling, PNAS 113(44)") }}.

{{ layer(n=3, type="Estimate", id="relaxation-numbers") }}The model's controller picks components one at a time from the largest set of stranded components that all reach one another through needs, by the most edges into and out of them within it, an upper bound on the minimum.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="relaxation-numbers-full") }}On one drawn graph of 1,000 components for each setting, with independent degrees, it relaxes 3 components to free 179 stranded ones at 1.2 needs per component, and 64 to free 761 at 2. With hubs of exponent 1.8 it relaxes 8 to free 259 at 0.8, and 37 to free 680 at 2. For the surveyed defaults the exact minimum is one component, Consul, whose relaxation frees all twelve.

</details>

{{ layer(n=2, type="Fit", id="relaxation-reading") }}Hubs cut both ways. They create the core early, and at high density they also concentrate it: at two needs per component each relaxation frees 18 components with hubs and 12 without. At lower densities they only add core to free, 13 relaxations for 463 components at 1.2 against 3 for 179. The controller's price is the window in which the relaxed components admit what they would have checked, the window that [Configurations Kept on Disk](#configurations-kept-on-disk) closes for a policy kept on disk.

{{ layer(n=3, type="Estimate", id="relaxation-cliff") }}The trade-off between components relaxed and components stranded is a cliff.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="relaxation-cliff-full") }}On the same drawn graph with independent degrees at two needs per component, the first 48 of the 64 relaxations leave 630 of 761 components stranded. After 62, 277 remain, and the last two free the rest. With hubs the curve is gentler: 32 of the 37 relaxations leave 436 of 680, 36 leave 190, and the last frees them all.

</details>

<div style="margin:1.5em 0;">
<canvas id="chart-relaxation-cliff" role="img" aria-label="Components still stranded after relaxing the first k components of the controller's relaxation, at two needs per component. Independent degrees: 0: 761, 1: 760, 2: 757, 4: 757, 8: 752, 16: 734, 24: 729, 32: 705, 48: 630, 62: 277, 63: 3, 64: 0. Hubs, Pareto 1.8: 0: 680, 1: 653, 2: 634, 4: 617, 8: 597, 16: 556, 24: 502, 32: 436, 35: 308, 36: 190, 37: 0." style="width:100%;height:300px;display:block;"></canvas>
<figcaption>A relaxation pays only when it is complete. Components still stranded as the controller relaxes the components of its set one at a time, in the order it chose them, on one drawn graph of 1,000 components for each kind of degree. With independent degrees the first 48 of 64 relaxations free 131 of 761 components, and the last two free 277. With hubs the curve is gentler, and the last relaxation still frees 190. A relaxation pays when it is complete, which is why one unseen edge undoes it.</figcaption>
<script>
(function(){var S={"h":300,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[0,761],[1,760],[2,757],[4,757],[8,752],[16,734],[24,729],[32,705],[48,630],[62,277],[63,3],[64,0]],"c":"b","mk":3},{"t":"line","pts":[[0,680],[1,653],[2,634],[4,617],[8,597],[16,556],[24,502],[32,436],[35,308],[36,190],[37,0]],"c":"a","mk":3},{"t":"txt","x":48,"y":630,"s":"independent: 630 left after 48 of 64","n":"48 of 64: 630","al":"right","bl":"top","dx":-6,"dy":10,"c":"b"},{"t":"txt","x":32,"y":436,"s":"hubs: 436 left after 32 of 37","n":"32 of 37: 436","al":"right","bl":"top","dx":-6,"dy":6,"c":"a","b":true}],"X":{"lo":-1,"hi":66,"ticks":[[0,"0"],[16,"16"],[32,"32"],[48,"48"],[64,"64"]],"title":"components relaxed, in the controller's order","ntitle":"relaxed"},"Y":{"lo":-20,"hi":800,"ticks":[[0,"0"],[200,"200"],[400,"400"],[600,"600"],[800,"800"]],"title":"components still stranded, of 1,000","ntitle":"stranded"},"id":"chart-relaxation-cliff"};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="cliff-reading") }}Proposition 23 says why. A component starts only when no cycle is left among what it needs. A relaxation that meets all but one cycle therefore frees only the components with no path into the cycle it missed. In a giant core nearly every component has one. The controller's trade is all or nothing, as holding nodes through a gap was in [Headroom Bought by the Round](@/blog/2026-11-08/index.md). The same fact makes the controller fragile to edges it cannot see, since an unseen edge is a cycle the relaxation did not meet.

{{ layer(n=3, type="Estimate", id="hidden-edges") }}The controller plans on the graph it can read, and some edges are recorded in no object the API server holds. A webhook's need for cluster DNS, or for an add-on, is known only to its owners. Missing edges matter far more than their share. On the same drawn graphs, with 5% of the edges missing from its graph, its relaxation leaves 601 of 761 components stranded with independent degrees, and 378 of 680 with hubs. With 20% missing it leaves 713 and 509.

<div style="margin:1.5em 0;">
<canvas id="chart-relaxation-limits" role="img" aria-label="Components still stranded after the controller's relaxation, of 1,000 at a mean of two needs per component, against a share of edges. Edges the controller cannot see, independent degrees: 0: 0, 0.05: 601, 0.10: 650, 0.20: 713 of 761. Same, hubs of exponent 1.8: 0, 378, 442, 509 of 680. Edges that cannot be relaxed, independent degrees: 0.1: 0, 0.2: 0, 0.3: 0, 0.5: 23. Same, hubs: 2, 70, 177, 384." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>A few unseen edges undo the plan. Components still stranded after the recovery controller acts, at two needs per component, on one drawn graph for each kind of degree. Solid lines: edges missing from the graph it plans on, where 5% missing leaves most of the stranded set in place. Dashed lines: edges nobody can relax, which leave a floor, zero until half the edges with independent degrees, rising from a tenth with hubs. A controller that restarts and reads the refusals learns the missing edges: in every case shown it leaves none stranded after 2 restarts.</figcaption>
<script>
(function(){var S={"h":320,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[0,0],[0.05,601],[0.1,650],[0.2,713]],"c":"b","mk":3},{"t":"line","pts":[[0,0],[0.05,378],[0.1,442],[0.2,509]],"c":"a","mk":3},{"t":"line","pts":[[0.1,0],[0.2,0],[0.3,0],[0.5,23]],"c":"b","mk":3,"dash":true},{"t":"line","pts":[[0.1,2],[0.2,70],[0.3,177],[0.5,384]],"c":"a","mk":3,"dash":true},{"t":"txt","x":0.2,"y":713,"s":"unseen edges, independent","n":"unseen, indep.","al":"left","bl":"middle","dx":6,"c":"b"},{"t":"txt","x":0.2,"y":509,"s":"unseen edges, hubs","n":"unseen, hubs","al":"left","bl":"middle","dx":6,"c":"a","b":true},{"t":"txt","x":0.5,"y":384,"s":"hard edges, hubs","n":"hard, hubs","al":"right","bl":"bottom","dx":-4,"dy":-6,"c":"a"},{"t":"txt","x":0.5,"y":23,"s":"hard edges, independent","n":"hard, indep.","al":"right","bl":"bottom","dx":-4,"dy":-6,"c":"b"}],"X":{"lo":-0.01,"hi":0.52,"ticks":[[0,"0"],[0.1,"10%"],[0.2,"20%"],[0.3,"30%"],[0.4,"40%"],[0.5,"50%"]],"title":"share of edges unseen (solid) or unrelaxable (dashed)","ntitle":"share of edges"},"Y":{"lo":-20,"hi":800,"ticks":[[0,"0"],[200,"200"],[400,"400"],[600,"600"],[800,"800"]],"title":"components still stranded, of 1,000","ntitle":"still stranded"},"id":"chart-relaxation-limits"};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="hidden-reading") }}A relaxation set close to the minimum has no slack. It breaks exactly the cycles it knows, and a cycle that runs through one unseen edge survives intact, together with everything that needs it. Planning once needs the graph complete. A controller that restarts and reads why each stranded component stays down learns the missing edges from the cluster itself, since a ReplicaSet's refusals name the webhook that turned it away. In the model it frees every component in a second restart, at 5%, 10% and 20% of edges hidden and with either kind of degree. What no restart can teach is a way around an edge that cannot be relaxed.

{{ layer(n=2, type="Fit", id="requisite-variety") }}Some edges no controller can relax. A pod needs a node, a network and its image, and no failure policy turns those off. Edges of that kind leave a floor. With independent degrees at two needs per component the floor stays at zero until half the edges are hard, 23 components then. With hubs it is 2 components with a tenth of the edges hard, 70 with a fifth and 177 with three tenths. Ashby's law of requisite variety, quoted in [Two Setpoints for One Number](@/blog/2026-11-01/index.md), states the limit: a regulator can absorb only as much variety in the disturbance as it has responses of its own{{ cite(ref="19", title="Ashby, W.R. (1956) -- An Introduction to Cybernetics, Chapman & Hall") }}. A controller whose only action is to relax relaxable edges cannot answer cycles made of the others.

{{ layer(n=2, type="Fit", id="controller-is-a-mechanism") }}The controller is a component of the graph it repairs. It must start before the cycle's members, so it cannot need any of them. It runs as a static pod, one the kubelet starts from a file on the node without admission, or outside the cluster, in the same position as a configuration kept on disk. Its relaxation is an edit, which a reconciler with self-heal undoes, as [A Repair the Reconciler Undoes](#a-repair-the-reconciler-undoes) found. It has to be applied where the reconciler reads, or with the reconciler paused. And it acts once per restart, on a graph read before the restart, so what it knows is as old as its last reading. Kephart and Chess named the requirement: knowing how local behavior maps to global behavior is necessary for designing such a system, and not sufficient{{ cite(ref="18", title="Kephart, J.O. & Chess, D.M. (2003) -- The Vision of Autonomic Computing, IEEE Computer 36(1)") }}. Here the mapping is the start-time graph, and its missing edges are the controller's blind spot.

## Reading the Seam in a Cluster

{{ layer(n=1, type="Bound", id="the-metrics") }}The API server counts the two kinds of edge apart. Its count of webhook rejections is broken out by webhook and by error type, separating calls that failed from answers that said no{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. A climb in failed calls for pod creation in the webhook's own namespace is an availability edge binding. A steady count of refusals of the webhook's own pods is a rejection edge, and it shows up long before an upgrade turns it into an outage.

{{ layer(n=1, type="Bound", id="matching-fields") }}The edges can also be read before anything fails, from four documented fields of each webhook configuration. They name the operations and resources it intercepts, select by the namespace's labels and by the object's labels, and add match conditions written as expressions{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. When a match condition cannot be evaluated, the failure policy decides. Under a policy that fails closed, the match condition can then block a request on its own.

{{ layer(n=2, type="Fit", id="static-audit") }}An audit takes each configuration that fails closed and asks whether those fields match the pods of its own Deployment, of another webhook, or of an add-on it depends on. Each match is a start-time edge. Whether the edge is a rejection edge depends on the webhook's logic: on whether its rules would reject the pods they match, as the documented label check does. The edges to add-ons are the ones configuration does not record at all. That the webhook needs DNS or a network plugin to start is in its implementation, not in any object the API server holds. An audit has to ask its owners.

{{ layer(n=1, type="Bound", id="dry-run-test") }}A rejection edge can be tested before an upgrade finds it, without moving a pod. A dry-run request runs through admission without being persisted. A webhook receives it if its configuration declares that it has no side effects, or that it suppresses them on dry runs. For any other webhook "the dry-run request will not be sent to the webhook and the API request will fail instead"{{ cite(ref="1", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}.

{{ layer(n=2, type="Fit", id="dry-run-reading") }}For most webhooks, then, a dry-run creation of a copy of the webhook's own pod answers the question an upgrade would otherwise answer. Allowed means no rejection edge, and denied by the webhook means there is one. For a webhook with other side effects the test fails without reaching the webhook, and says nothing either way.

{{ layer(n=3, type="Estimate", id="specimen-audit") }}Read this way, the specimen's three configurations sort themselves. The documented practice, excluding the webhook's namespace and the system namespace, matches neither its own pods nor DNS. It has no start-time edge, and nothing in this post applies to it. The webhook that matches its own pods has an availability edge to itself. If its rules reject its own pods, as the documented label check does, it has a rejection edge as well. The rejection edge binds first, at the first upgrade, by Proposition 25. The webhook that matches the system namespace and needs DNS has a two-member availability cycle with DNS, which binds when a failure covers both components' nodes, by Propositions 23 and 24.

## Where This Sits Among Known Results

{{ layer(n=2, type="Fit", id="new-and-borrowed") }}Sorted by origin, two of this post's results restate known ones. Proposition 23 is the acyclicity condition of [The Constraint Sequence and the Handover Boundary](@/blog/2026-02-19/index.md), read for replicas that fail in part. Proposition 26 is the threshold of the giant strongly connected component that Dorogovtsev and coauthors derived for directed networks{{ cite(ref="17", title="Dorogovtsev, S.N., Mendes, J.F.F. & Samukhin, A.N. (2001) -- Giant strongly connected component of directed networks, Physical Review E 64, 025101") }}. Proposition 23 is also the AND model of deadlock in a wait-for graph, where a process waits for every process it needs, classical in distributed computing. Corollary 4 is the classical lifetime of a population that only shrinks. Propositions 24 and 25 are elementary in their mathematics, a hypergeometric count and a reading of the documented rejection rule. Their application is new as far as the search went: how often random failures cover a cycle of webhooks, and a webhook that rejects its own pods and cannot heal.

## The Same Seam in Another Domain

{{ layer(n=1, type="Bound", id="facebook-2021") }}The largest public example is a network rather than a cluster. In October 2021 Facebook's backbone went down during maintenance. Its DNS servers did what they were built to do. They "disable those BGP advertisements if they themselves can not speak to our data centers, since this is an indication of an unhealthy network connection." The engineers who could fix the backbone could not reach the data centers through the network that was down. And "the total loss of DNS broke many of the internal tools we’d normally use to investigate and resolve outages like this"{{ cite(ref="20", title="Janardhan, S. (2021) -- More details about the October 4 outage, Engineering at Meta") }}.

{{ layer(n=2, type="Fit", id="same-structure") }}Each safeguard was correct, and each assumed the others were running. The DNS servers withdrew because they could not see the data centers, which is the right answer for a server that cannot serve. The tools that would restore the network assumed DNS. The guarantee of each held, and the composite needed a path in from outside, which is what physical access to the data centers supplied, slowly.

## What the Documentation Could Say

{{ layer(n=2, type="Fit", id="what-docs-could-say") }}The good-practices page names both failures and gives a fix for each, as two separate warnings. It could say that they are different kinds of edge, and that the fixes are not interchangeable. Failing open cures the first and not the second, and the self-mutation example on the same page is the second. One sentence would do it. An explicit rejection of the webhook's own pods is not affected by the failure policy, so only excluding those pods, or moving the check out of a webhook, prevents it. The eviction page's section on stuck evictions could name the same cause, a ReplicaSet whose new pods are rejected at admission, next to the pods that never become ready. An operator reading it during a stalled upgrade is looking at exactly that.

{{ layer(n=2, type="Fit", id="docs-could-say-more") }}Three smaller changes would follow from the sections above. The stuck-eviction page could say that deleting the pod directly is the wrong remedy when the replacement is rejected at admission. Each deletion is then a replica lost for good. The node controller's description could say that its corner case protects only a total loss of contact. A partial outage of anything in the heartbeat's path then evicts at the normal rate. And the Node Status page could give one default for the unreachable timeout instead of two, 40 seconds in one paragraph and 50 in another.

## The Binding Constraint, in Sequence

[The Constraint Sequence Framework](@/blog/2025-12-27/index.md) orders constraints by which one binds first, so that work goes first to the constraint that limits the system now. A shared assumption binds later than the seams before it, because an availability edge needs a failure that takes every replica of a cycle. A rejection edge binds sooner than that, at the first drain of a node holding a replica. Check the rejection edges first, once per webhook, against its own namespace; then the availability cycles, once per pair of components, against the failures they could survive.

## Falsification Criteria

Each criterion names an observation on a real cluster that would refute this post, with the prediction the model makes for it.

**F37 (recovery stops at cycles).**
- *Condition:* a webhook that fails closed and matches its own pods, and a failure that takes every replica.
- *Prediction:* the webhook does not come back without an out-of-band step, such as deleting its configuration or changing its failure policy.
- *Refuted if:* it comes back by itself, with no change to its configuration.

**F38 (every guarantee holds).**
- *Condition:* the cluster of F37 after the failure, with each component's own health checks and tests run.
- *Prediction:* every check of one component at a time passes or reports its dependency as missing, and none reports a fault of its own.
- *Refuted if:* a per-component check reports a fault in a component whose dependencies are all down.

**F39 (a component that cannot heal).**
- *Condition:* a webhook whose running rules reject its own pods, failing closed, with no disruption budget, and a rolling node upgrade.
- *Prediction:* after the upgrade the webhook has no replicas; failing open, its count falls to none during the upgrade and every replica then returns at once.
- *Refuted if:* failing closed, the webhook keeps a replica through the upgrade with no change to its rules; or, failing open, its count never reaches zero during the upgrade.

**F40 (the stuck eviction).**
- *Condition:* the webhook of F39 with a disruption budget of {% katex() %}a_w{% end %} available replicas.
- *Prediction:* the drain stalls after {% katex() %}n_w - a_w{% end %} of the webhook's pods are evicted, and the Eviction API returns 429 until someone intervenes.
- *Refuted if:* the drain completes, or stalls at a different count.

**F41 (a finite life).**
- *Condition:* a webhook whose running rules reject its own pods, in a cluster with no upgrades, observed through node failures.
- *Prediction:* each failure of a node holding a replica removes that replica for good, and no failure adds one back.
- *Refuted if:* a replica lost to a node failure is replaced while another replica runs, with no change to the webhook's rules.

**F42 (configurations kept on disk).**
- *Condition:* a mutating webhook loaded from a file on every API server, failing closed, whose backend runs as pods it matches, after a full restart.
- *Prediction:* its pods are rejected; its configuration is not found through the API, so no API request removes it; editing the file on every server and waiting for the reload ends the cycle.
- *Refuted if:* the configuration can be removed through the API, or the webhook's pods are admitted while it cannot be reached.

**F43 (two real defaults).**
- *Condition:* Kyverno with a policy on Pods and Consul's connect injector installed with their default settings, each in its own namespace, followed by a full restart of every node.
- *Prediction:* neither Kyverno's pods nor Consul's injector pods are admitted, and every other component outside the system namespace stays down until one of the two webhooks is relaxed by hand.
- *Refuted if:* either project's pods are admitted while the other's webhook is unreachable, or the cluster recovers on its own.

**F44 (a giant stranded core).**
- *Condition:* start-time graphs read from several clusters of different sizes, each with its needs counted per component, and a full restart replayed on each.
- *Prediction:* the share stranded is small below the density where the mean product of each component's in- and out-degree passes the mean degree, and large above it. Clusters with hubs that both need and are needed cross at lower densities.
- *Refuted if:* graphs above that density recover from a full restart, or graphs well below it strand a large share.

**F45 (a relaxation that misses an edge).**
- *Condition:* a full restart of a test cluster with a relaxation set planned on its start-time graph. It runs once with the complete graph and once with an edge of one cycle left out of the plan.
- *Prediction:* the complete plan recovers every component; the incomplete one leaves that cycle and everything that needs it stranded.
- *Refuted if:* the incomplete plan recovers the cluster.

**F46 (cycles between published defaults).**
- *Condition:* the published Helm charts that install admission webhooks, rendered at their defaults, each in a namespace that carries only its name, with every pair of charts checked for webhooks that fail closed on Pod creation and match the pods serving the other's webhook.
- *Prediction:* a fail-closed webhook rarely matches the pods that serve it, one of 22 in the thousand most starred charts, while a few unselective fail-closed injectors match the webhook pods of nearly every other chart, so pairs of them form start-time cycles: six among four charts in that census.
- *Refuted if:* a census of the same kind finds no pair of widely installed charts whose defaults form a start-time cycle, or finds fail-closed webhooks matching their own pods as often as not.

## The Ledger of What Correct Parts Share, Continued

**A shared assumption**

*Seam:* one start, which each component's guarantee assumes has already happened for the components it needs.

*Belief:* every component passes its own checks, so the cluster recovers from any failure each can survive.

*Mechanism:* a webhook with the default failure policy blocks what it cannot check, including the pods it needs to run; a webhook that rejects its own pods blocks them while it runs.

*Size:* two for the components in a cycle, three for what depends on them. Two fail-closed injectors that match each other's pods strand each other, and a check of that pair finds them. An application beside them is stranded only when both are present. Every pair it belongs to recovers, so for the application the failure has size three, and the released API server shows both.

*Law:* Proposition 23: recovery stops at cycles of availability edges among components that lost every replica. Proposition 24: random failures cover such a cycle with probability {% katex() %}\binom{Q-Z}{K-Z}/\binom{Q}{K}{% end %}. Proposition 25: a rejection edge loses a replica per drained node and gets none back while one runs. Corollary 4: the life of such a webhook is the harmonic number of its replicas times a node's mean time between failures. Each is tagged L1 · Bound. Every component's guarantee holds, vacuously, on the trace in which nothing starts, and failing open removes availability edges only, read directly from the definitions.

*Gap:* every guarantee holds, vacuously, on the trace in which nothing starts, and circular reasoning from them is sound for safety, while recovery is liveness. Proposition 26: a giant stranded core appears where the mean product of in- and out-degree passes the mean degree. That is near one need per component with independent degrees and much earlier with hubs, 7.4% stranded at half a need per component.

*Intervention:* typed claims and ten falsification criteria; the binding constraint sequenced as the graph grows. A controller that relaxes a feedback set at restart frees the core, 64 relaxations for 761 components. With 5% of edges unseen it leaves 601 stranded when it acts once, and none when it restarts once more and reads the refusals; with hubs, edges no one can relax leave a floor of 70 at a fifth hard. Its trade-off is a cliff: 48 of 64 relaxations leave 630 of 761 components stranded.

*Bill:* a webhook that strands the cluster on every full restart whatever its spread. One rolling upgrade that removes a webhook rejecting its own pods, or stops at a stuck eviction if it has a budget, which the documented remedy then completes. With packing, an application that loses all of its replicas in most upgrades. A webhook that cannot roll out its own next version and keeps fewer replicas than it was given. Cluster-wide webhooks that each exclude their own namespace and still strand one another on a full restart. After an outage, a way back up to 2.95 times as long as the outage made necessary at the default restart cap, 1.90 times at a cap of 60 seconds.

## What This Post Did Not Claim

**Reversal condition.** The advice of this post is to find every start-time edge and remove the ones that can bind. It reverses where the check a webhook performs matters more than the cluster's recovery, as for a security control that must not be bypassed during an outage. There an availability edge is the point, and the price is an out-of-band recovery path, planned in advance.

### What Is Not Claimed

The shares of failures that strand the specimen, the bind probabilities at particular spreads and the counts after a drain come from a model of one specimen. Propositions 23 to 25 do not depend on those numbers. It is not claimed that admission webhooks, disruption budgets or the failure policy are badly designed; each does what its documentation says, and the documentation names both failures. Nor is it claimed that the Facebook outage was a webhook failure; it is a case of the same structure in a different system.

Two open questions are named on purpose. The edges to add-ons are not recorded in any object the API server holds, so a static audit cannot find them without asking each webhook's owners. [Where the Replacements Go](#where-the-replacements-go) computes the placement of replacements, with and without a surge node. What it does not cover is a scheduler that weighs more than requested resources, such as topology spread or affinity, which can pull replacements toward particular nodes.

### Where Each Claim Holds

The claims of this post leave their conditions in four recurring ways, and each is listed in full in the drawer below with its assumption and failure mode.

**Failures that are not independent.** A zone, a rack or a power domain covers a cycle placed within it more often than the formula for random failures gives. Correlated failures shorten a self-rejecting webhook's life when they take several replicas at once, and heartbeat failures that come and go can switch the regime within one outage.

**Where replacements land, and how rollouts run.** During a drain the scheduler places replacements on nodes not yet drained, so they are evicted again; spreading raises the mean loss from 0.739 to 0.831. A new version whose pods the old rules accept upgrades normally, and a restore in one wave is a race that can succeed one time and fail the next.

**Configuration that removes an edge.** Excluding the other's namespace, or failing open, removes the Kyverno and Consul cycle. A policy without parameters has no parameter edge, and a configuration kept on disk whose backend is outside the cluster has no edge to the cluster's pods.

**What a test or a controller cannot see.** A webhook that decides on something a dry-run copy lacks, such as the identity of the creating controller, can admit the dry run and still reject the real pod. Real start-time graphs are built by design, not drawn, and in the model a controller that re-reads the graph after a first pass frees everything an unseen edge stranded in one more restart.

<details>
<summary>Every claim, with its assumption and failure mode, in the order the post derives them</summary>

**Claim.** Recovery stops at cycles of availability edges.
- *Assumption:* failed nodes come back empty; a component is up while one replica is up; a down component starts once everything it needs is up.
- *Failure mode:* partial capacity, slow restarts and readiness gates change when a component comes back, not whether a cycle binds.

**Claim.** The released API server and ReplicaSet controller strand two fail-closed injectors that need each other, and an application beside them, while every pair that includes the application recovers.
- *Assumption:* Kubernetes 1.37.3's own API server, controller manager and scheduler, nodes emulated by kwok, and webhook servers that run exactly while a pod of theirs runs; every pod lost at once.
- *Failure mode:* no real kubelet or injector, and 90 seconds of watching; a reboot of nodes that keep their pods does not reach admission.

**Claim.** The probability that random failures cover a cycle.
- *Assumption:* every set of failed nodes of a given size equally likely.
- *Failure mode:* correlated failures, a zone, a rack, a power domain, cover a cycle placed within them more often than the formula gives.

**Claim.** A component can wait as long again after its dependency returns.
- *Assumption:* the ReplicaSet controller's default rate limiter and the kubelet's documented restart backoff; no other event requeues the waiting ReplicaSet.
- *Failure mode:* any update to the ReplicaSet, or a deletion of the crash-looping pod, resets the wait; the ratio depends on where the dependency's return falls between two retries.

**Claim.** A webhook that rejects its own pods cannot heal.
- *Assumption:* the webhook's rules reject its own pods, as in the documented example; replacements land where no later drain reaches them.
- *Failure mode:* a replacement that lands on a node not yet drained is evicted again, which loses replicas sooner; failing open, a replica re-created after the fall can land on such a node and be lost again, leaving the webhook one short.

**Claim.** A webhook that rejects its own pods has a finite life.
- *Assumption:* node failures independent and exponential with a common mean; the webhook fails closed, so a failed node's replica is lost and never replaced; failing open, the same time separates windows with no replica.
- *Failure mode:* correlated failures shorten the life when they take several replicas at once and lengthen it when they cluster on one node.

**Claim.** Under one rolling drain, the application loses the replicas drained after the webhook's last.
- *Assumption:* each replica on its own node, every drain order equally likely, replacements out of reach of later drains.
- *Failure mode:* the scheduler places replacements on nodes not yet drained; the default spreading raises the mean loss from 0.739 to 0.831, and packing to 1.877, all or nothing.

**Claim.** The documented remedy for a stuck eviction completes the loss.
- *Assumption:* the stall is the rejection edge of Proposition 25, so the replacement is never admitted; the operator deletes the pod directly at each stall.
- *Failure mode:* for a stall caused by a pod that will not become ready, the remedy is the right one and loses nothing a later replacement cannot restore.

**Claim.** A webhook that rejects its own pods cannot upgrade itself.
- *Assumption:* the Deployment's documented rolling-update defaults; the new version's pods are rejected by the old version's rules, as its own pods are.
- *Failure mode:* a new version whose pods the old rules happen to accept upgrades normally. A Recreate strategy removes every old pod first, then admits the new ones if the webhook fails open, or blocks them if it fails closed.

**Claim.** An in-process policy has an availability edge to its parameters.
- *Assumption:* the documented default, failing closed, and a binding that denies when its parameter is missing, for a binding that selects its parameters.
- *Failure mode:* a policy without parameters, or one that fails open or allows a missing parameter, has no such edge; its rejection edges to other components remain.

**Claim.** Self-exclusion leaves cycles between webhooks.
- *Assumption:* each webhook fails closed and excludes only its own namespace; one replica each, on distinct nodes, for the restart; whether one webhook matches another's pods drawn at random, with probability one half, in the rows that report it.
- *Failure mode:* webhooks scoped to a few namespaces form fewer cycles; the shares and counts of fixes are exact over every graph the probability allows, and the cost of each fix is not in the graph.

**Claim.** Kyverno with a policy on Pods and Consul's connect injector, at their shipped defaults, form a start-time cycle that strands every component outside the system namespace after a full restart.
- *Assumption:* each project in its own namespace at its default installation; Kyverno's resource webhooks failing closed and kept while Kyverno is down, as Kyverno v1.19.2 does; components placed in the namespaces their guides use.
- *Failure mode:* a Consul namespace selector or a Kyverno exclusion that leaves out the other's namespace, or Kyverno's option to fail open, removes the cycle. A cluster that restarts only some nodes strands the pair only if every replica of both goes down.

**Claim.** Published webhooks rarely strand themselves, while a few unselective fail-closed injectors make cycles with each other.
- *Assumption:* the thousand most starred Helm charts on Artifact Hub rendered at their defaults, each in a namespace that carries only its name.
- *Failure mode:* labels, narrowed selectors or installation into a system namespace change edges in either direction, and webhooks a controller registers at run time are not seen.

**Claim.** A giant stranded core appears where the mean product of in- and out-degree passes the mean degree.
- *Assumption:* a large random graph with independent components and the given joint degree distribution; a full restart.
- *Failure mode:* real start-time graphs are small and built by design, not drawn. The proposition describes how the danger scales as projects are added, and a given cluster's graph has to be read, as this post read the surveyed defaults.

**Claim.** A webhook in both of a node's heartbeats that fails nearly every call evicts more than one that fails all of them; one in the Lease heartbeat alone evicts nothing.
- *Assumption:* each call fails independently with probability {% katex() %}\phi{% end %}, Lease renewals at once or after the webhook's timeout and status updates at once; the documented intervals, backoff, grace period and eviction limits; the unhealthy share taken as the time average, one zone of 100 nodes.
- *Failure mode:* failures correlated in time, as in an overload that comes and goes, change the spell lengths; the controller reads the instantaneous share, which moves around the average, so the regime can switch within an outage.

**Claim.** A restore in one wave can strand a webhook that matches its own pods.
- *Assumption:* the documented ordering of Argo CD and the install order of Helm; the configuration takes effect before the ReplicaSet creates the webhook's first pods.
- *Failure mode:* the outcome is a race; when the pods are admitted first, the restore succeeds, and the same stored configuration can succeed on one restore and fail on the next.

**Claim.** A webhook configuration kept on disk with a backend inside the cluster keeps its start-time edge and cannot be repaired through the API.
- *Assumption:* the feature as its design document describes it, beta and on by default since 1.37, and a backend URL that resolves to pods the cluster runs.
- *Failure mode:* a backend outside the cluster, or behind an address the cluster does not serve, has no edge to the cluster's pods. An operator with access to every API server's files can still repair it by editing them.

**Claim.** A controller that relaxes a feedback set frees the core, and fails with edges it cannot see or cannot relax.
- *Assumption:* relaxation by failure policy or exclusion, applied before the cycle's members start and kept until they are up; the greedy set as an upper bound on the minimum.
- *Failure mode:* the shares of unseen and unrelaxable edges are inputs, not measurements; a controller that re-reads the graph after a restart recovers everything an unseen edge strands in the model, in one more restart, and nothing an unrelaxable edge strands.

**Claim.** A dry-run creation of the webhook's own pod reveals a rejection edge.
- *Assumption:* the webhook's configuration declares no side effects, or none on dry runs, so the dry run reaches it, and the copy of the pod carries the labels and fields the Deployment would give it.
- *Failure mode:* a webhook that decides on something the copy lacks, such as the identity of the controller that creates the pod, can admit the dry run and still reject the real replacement.

</details>

### What Is Left Open

The components in this post need each other to start. Another seam has no failure at all: mechanisms that each transform the same object, in an order nobody chose. Whether the result depends on that order is a question about composition, not about availability, and this post does not answer it.

{% cognitive_map(root="The Guarantee Nobody Breaks") %}
{
  "intro": "Admission webhooks guarantee what they do while they run, and with the default failure policy they block what they cannot check. This post derives when two such guarantees lock a cluster out of its own recovery, why a check of one component sees only a missing dependency and never the cycle, and what an ordinary rolling upgrade does to a webhook that rejects its own pods.",
  "groups": [
  {"theme": "A Conditional Guarantee", "c": "mint", "points": [
    [1, "The Default Blocks", "By default a webhook fails closed: a webhook that cannot be reached blocks every request it matches, including its own replacement pods, unless its configuration excludes them."],
    [2, "Two Kinds of Edge", "An availability edge holds only while the webhook is down; a rejection edge holds while it runs, because an explicit rejection denies whatever the failure policy says."]
  ]},
  {"theme": "Availability Cycles", "c": "sky", "points": [
    [3, "Recovery Stops at Cycles", "After a failure, exactly the components on a cycle of availability edges among components that lost every replica, or needing one, never come back. The topological core is Proposition 66 of an earlier post."],
    [4, "Spread Makes It Rare, Not Impossible", "K random failures among Q nodes cover a cycle on Z nodes with probability C(Q - Z, K - Z) / C(Q, K). With 30 of 100 nodes failed it is 0.300, 0.025108 and 0.000498 for one, three and six nodes, and 1 on a full restart."],
    [5, "Binding Over Time", "A replicated webhook with only an availability edge binds when every replica is down at once. At 30 days between node failures that is about 242 years for two replicas and 950,000 for three, against 55 days for three with a rejection edge."],
    [6, "Every Guarantee Holds", "On the trace in which nothing in the cycle starts, every component's conditional guarantee is satisfied, so no check of one component's guarantee at a time can fail, and the most it reports is a missing dependency; circular compositional reasoning needs a base case the cycle lacks."]
  ]},
  {"theme": "Rejection Edges", "c": "peach", "points": [
    [7, "A Component That Cannot Heal", "A webhook that rejects its own pods never replaces a lost replica while it runs. One rolling upgrade removes it when it fails closed; failing open, it falls to none and comes back whole, admitted while nothing checked."],
    [8, "The Stuck Eviction", "With a disruption budget of a_w replicas the drain stalls after n_w - a_w evictions: the documented stuck eviction, at node 3 with a budget of two in the specimen."],
    [9, "A Finite Life", "Without any upgrade, such a webhook loses a replica at each failure of a node holding one. Three replicas last 55 days at a 30-day mean time between node failures, and each added replica buys less than the last."],
    [10, "Where the Replacements Go", "A drained node is unschedulable and the first replacements must land on nodes not yet drained; spreading raises the application's mean loss from 0.739 to 0.831, packing to 1.877, all three replicas or none."],
    [11, "The Remedy for a Stuck Eviction", "The unhealthy-pod policy cannot reach a replacement that was never admitted; deleting the stuck pod, the documented remedy, ends the drain with no webhook replicas, as if there had been no budget."],
    [12, "A Webhook That Cannot Upgrade Itself", "Rolling out a new version scales the old pods down by as many as the rollout may leave unavailable at once while the old webhook rejects every new pod. Two or three replicas lose nothing, four lose one, eight lose two, and a rollback is rejected the same way."]
  ]},
  {"theme": "Fixes and Their Prices", "c": "rose", "points": [
    [13, "Failing Open Fixes Half", "Failing open removes availability edges and leaves every rejection edge; its own price falls during downtime, when recovery happens."],
    [14, "Exclusion and Policies", "Excluding the webhook's namespace removes both edges by never checking those pods; an in-process policy removes them by giving up anything its expressions cannot see."],
    [15, "What a Policy Still Needs", "Failing closed by default, a validating policy rejects every request it matches while its parameter kind or object is missing, an availability edge to an object and to whoever creates it."]
  ]},
  {"theme": "The Way Back", "c": "mint", "points": [
    [16, "The Way Back Doubles", "Rejected creations retry on a doubling backoff and crashing containers restart on another, so a component can wait as long again after its dependency returns. With DNS ready at 300 s the application is ready at 745 s, against 400."],
    [17, "A Cap per Node", "Since 1.35 a node can lower the kubelet's restart cap from 300 seconds. At 60 the worst way back on a 15-second grid falls from 2.95 to 1.90 times the necessary, and little further at lower caps, because the workqueue's backoff remains. Some outages come back later than under the default."],
    [18, "Restoring a Cluster in Order", "Argo CD and Helm create a webhook configuration after its Deployment but not after its pods are ready. Within one wave a self-matching webhook that fails closed races its own configuration and can lose for good, and a later wave removes the race."],
    [19, "A Repair the Reconciler Undoes", "Deleting the webhook's configuration is the documented way out; a reconciler with self-heal re-applies it after five seconds, usually before the ReplicaSet's backoff lets it create the webhook's pod. An update to the ReplicaSet right after the deletion wins the race."],
    [20, "Configurations Kept on Disk", "Since 1.37 policies and webhooks can be loaded from files the API cannot change. A policy on disk adds no start-time edge and cannot be deleted. A webhook on disk with an in-cluster backend keeps its edge and loses the documented way out. Webhooks no longer see the six authentication and authorization reviews."],
    [21, "A Webhook in Every Heartbeat", "A node's heartbeat is a Lease update and, when its status changes, a status update. A fail-closed webhook in the Lease heartbeat alone only flickers nodes unknown for up to 10 seconds. One in both that fails a share of 0.99 of its calls evicts up to 36 nodes an hour in 100. One that fails every call evicts none, because the node controller reads a total loss as broken connectivity."]
  ]},
  {"theme": "Shipped Defaults at Scale", "c": "sky", "points": [
    [22, "Three Projects, Three Points", "Gatekeeper ships failing open and excludes its own namespace; cert-manager fails closed with rules that never match a pod; Kyverno fails closed, excludes its own namespace by default and writes the trade-off out."],
    [23, "Self-Exclusion Removes Loops, Not Cycles", "Excluding the webhook's own namespace removes its loop, not the documented cycle of two webhooks that check each other. Any k cluster-wide webhooks that fail closed need k(k - 1)/2 exclusions or k - 1 switched to fail open, a minimum feedback set."],
    [24, "Two Real Defaults", "Kyverno with a policy on Pods and Consul's connect injector each fail closed and each match the other's pods; at shipped defaults a full restart leaves twelve of fifteen components down, and one exclusion leaves none."],
    [25, "A Giant Stranded Core", "In a large random start-time graph a full restart strands a nonzero share of components exactly when the mean product of in- and out-degree passes the mean degree. That happens near one need per component with independent degrees, with 79.2% stranded at two. Hubs that need and are needed bring it far earlier: 7.4% at half a need when their weights have no second moment."],
    [26, "A Controller That Breaks the Cycle", "Relaxing the incoming edges of a set that meets every cycle lets everything start; the smallest set is a feedback vertex set, NP-hard. A greedy controller relaxes 64 components to free 761 at two needs per component, and one, Consul, frees the twelve of the surveyed defaults. The relaxation pays only when complete: 48 of 64 relaxations still leave 630 of 761 components stranded."],
    [27, "Unseen Edges and Hard Edges", "A relaxation close to the minimum has no slack: with 5% of edges missing from its graph it leaves 601 of 761 components stranded, until a second restart reads the refusals and frees them. Edges no one can relax leave a floor, zero with independent degrees until half are hard, 70 components with hubs at a fifth. The controller must start outside the cycle, and a reconciler with self-heal undoes it."],
    [28, "Reading the Seam", "The API server counts webhook rejections by error type. Calling errors are availability edges binding, and explicit rejections of the webhook's own pods are a rejection edge waiting for the next upgrade."]
  ]}
]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**A Conditional Guarantee**

1. By default a webhook fails closed: a webhook that cannot be reached blocks every request it matches, including its own replacement pods, unless its configuration excludes them.
2. An availability edge holds only while the webhook is down; a rejection edge holds while it runs, because an explicit rejection denies whatever the failure policy says.

**Availability Cycles**

3. After a failure, exactly the components on a cycle of availability edges among components that lost every replica, or needing one, never come back. The topological core is Proposition 66 of an earlier post.
4. {% katex() %}K{% end %} random failures among {% katex() %}Q{% end %} nodes cover a cycle on {% katex() %}Z{% end %} nodes with probability {% katex() %}\binom{Q-Z}{K-Z}/\binom{Q}{K}{% end %}. With 30 of 100 nodes failed it is 0.300, 0.025108 and 0.000498 for one, three and six nodes, and 1 on a full restart.
5. A replicated webhook with only an availability edge binds when every replica is down at once. At 30 days between node failures that is about 242 years for two replicas and 950,000 for three, against 55 days for three with a rejection edge.
6. On the trace in which nothing in the cycle starts, every component's conditional guarantee is satisfied, so no check of one component's guarantee at a time can fail, and the most it reports is a missing dependency; circular compositional reasoning needs a base case the cycle lacks.

**Rejection Edges**

7. A webhook that rejects its own pods never replaces a lost replica while it runs. One rolling upgrade removes it when it fails closed; failing open, it falls to none and comes back whole, admitted while nothing checked.
8. With a disruption budget of {% katex() %}a_w{% end %} replicas the drain stalls after {% katex() %}n_w - a_w{% end %} evictions: the documented stuck eviction, at node 3 with a budget of two in the specimen.
9. Without any upgrade, such a webhook loses a replica at each failure of a node holding one. Three replicas last 55 days at a 30-day mean time between node failures, and each added replica buys less than the last.
10. A drained node is unschedulable and the first replacements must land on nodes not yet drained; spreading raises the application's mean loss from 0.739 to 0.831, packing to 1.877, all three replicas or none.
11. The unhealthy-pod policy cannot reach a replacement that was never admitted; deleting the stuck pod, the documented remedy, ends the drain with no webhook replicas, as if there had been no budget.
12. Rolling out a new version scales the old pods down by as many as the rollout may leave unavailable at once while the old webhook rejects every new pod. Two or three replicas lose nothing, four lose one, eight lose two, and a rollback is rejected the same way.

**Fixes and Their Prices**

13. Failing open removes availability edges and leaves every rejection edge; its own price falls during downtime, when recovery happens.
14. Excluding the webhook's namespace removes both edges by never checking those pods; an in-process policy removes them by giving up anything its expressions cannot see.
15. Failing closed by default, a validating policy rejects every request it matches while its parameter kind or object is missing, an availability edge to an object and to whoever creates it.

**The Way Back**

16. Rejected creations retry on a doubling backoff and crashing containers restart on another, so a component can wait as long again after its dependency returns. With DNS ready at 300 s the application is ready at 745 s, against 400.
17. Since 1.35 a node can lower the kubelet's restart cap from 300 seconds. At 60 the worst way back on a 15-second grid falls from 2.95 to 1.90 times the necessary, and little further at lower caps, because the workqueue's backoff remains. Some outages come back later than under the default.
18. Argo CD and Helm create a webhook configuration after its Deployment but not after its pods are ready. Within one wave a self-matching webhook that fails closed races its own configuration and can lose for good, and a later wave removes the race.
19. Deleting the webhook's configuration is the documented way out; a reconciler with self-heal re-applies it after five seconds, usually before the ReplicaSet's backoff lets it create the webhook's pod. An update to the ReplicaSet right after the deletion wins the race.
20. Since 1.37 policies and webhooks can be loaded from files the API cannot change. A policy on disk adds no start-time edge and cannot be deleted. A webhook on disk with an in-cluster backend keeps its edge and loses the documented way out. Webhooks no longer see the six authentication and authorization reviews.
21. A node's heartbeat is a Lease update and, when its status changes, a status update. A fail-closed webhook in the Lease heartbeat alone only flickers nodes unknown for up to 10 seconds. One in both that fails a share of 0.99 of its calls evicts up to 36 nodes an hour in 100. One that fails every call evicts none, because the node controller reads a total loss as broken connectivity.

**Shipped Defaults at Scale**

22. Gatekeeper ships failing open and excludes its own namespace; cert-manager fails closed with rules that never match a pod; Kyverno fails closed, excludes its own namespace by default and writes the trade-off out.
23. Excluding the webhook's own namespace removes its loop, not the documented cycle of two webhooks that check each other. Any k cluster-wide webhooks that fail closed need k(k - 1)/2 exclusions or k - 1 switched to fail open, a minimum feedback set.
24. Kyverno with a policy on Pods and Consul's connect injector each fail closed and each match the other's pods; at shipped defaults a full restart leaves twelve of fifteen components down, and one exclusion leaves none.
25. In a large random start-time graph a full restart strands a nonzero share of components exactly when the mean product of in- and out-degree passes the mean degree. That happens near one need per component with independent degrees, with 79.2% stranded at two. Hubs that need and are needed bring it far earlier: 7.4% at half a need when their weights have no second moment.
26. Relaxing the incoming edges of a set that meets every cycle lets everything start; the smallest set is a feedback vertex set, NP-hard. A greedy controller relaxes 64 components to free 761 at two needs per component, and one, Consul, frees the twelve of the surveyed defaults. The relaxation pays only when complete: 48 of 64 relaxations still leave 630 of 761 components stranded.
27. A relaxation close to the minimum has no slack: with 5% of edges missing from its graph it leaves 601 of 761 components stranded, until a second restart reads the refusals and frees them. Edges no one can relax leave a floor, zero with independent degrees until half are hard, 70 components with hubs at a fifth. The controller must start outside the cycle, and a reconciler with self-heal undoes it.
28. The API server counts webhook rejections by error type. Calling errors are availability edges binding, and explicit rejections of the webhook's own pods are a rejection edge waiting for the next upgrade.

</details>

**Compute it.** For every webhook configuration that fails closed, read its rules and selectors and list the components whose pods it matches. If it matches its own pods and its rules would reject them, that is a rejection edge: exclude its namespace before the next node upgrade. If it matches its own pods, another webhook's, or an add-on it needs, that is an availability edge. Count the distinct nodes the cycle's replicas occupy and compute how often a failure covers them, remembering that a full restart always does. Then decide, for each edge, what you are willing to leave unchecked to remove it. Before the next outage, write the repair down: which reconciler must stop self-healing first, and which ReplicaSets to touch once the webhook is back. Touched, they retry at once instead of at the end of a doubled wait.

Each component keeps its guarantee. The cluster waits for one of them to go first.

---
<sup>[1]</sup> The Kubernetes Authors (2026). *Kubernetes documentation: admission control.* kubernetes.io, pages *Admission Webhook Good Practices*, *Dynamic Admission Control*, *Validating Admission Policy*, *Mutating Admission Policy* and *Common Expression Language in Kubernetes*, with the *Kubernetes Metrics Reference*.

<sup>[2]</sup> The Kubernetes Authors (2026). *Kubernetes documentation: disruptions and rollouts.* kubernetes.io, pages *API-initiated Eviction*, *Safely Drain a Node*, *Specifying a Disruption Budget for your Application* and *Deployments*.

<sup>[3]</sup> The Kubernetes Authors (2026). *Kubernetes documentation: pod lifecycle and scheduling.* kubernetes.io, pages *Pod Lifecycle*, *Taints and Tolerations* and *Resource Bin Packing*.

<sup>[4]</sup> Abadi, M. & Lamport, L. (1995). *Conjoining Specifications.* ACM Transactions on Programming Languages and Systems 17(3), 507-535. doi:10.1145/203095.201069.

<sup>[5]</sup> McMillan, K.L. (1999). *Circular Compositional Reasoning about Liveness.* Correct Hardware Design and Verification Methods (CHARME 1999), LNCS 1703, Springer.

<sup>[6]</sup> Cai, Z.C., Date, N., Gu, J.T., Rivera, C., Chajed, T., Padon, O., Xu, T. & Sun, X. (2026). *Welder: Compositional Liveness Verification of Cluster Control Planes.* SOSP 26, Sections 3 and 8. doi:10.1145/3830418.3843868.

<sup>[7]</sup> The Kubernetes Authors (2026). *Kubernetes 1.37.* The Kubernetes project, with the *Feature Gates* reference on kubernetes.io.

<sup>[8]</sup> Argo CD Authors (2026). *Argo CD user guide,* pages *Sync Phases and Waves* and *Automated Sync Policy*, and the sync order of the current release. argo-cd.readthedocs.io.

<sup>[9]</sup> Helm Authors (2026). *Helm v4.3.1.* helm.sh, the order in which it installs and uninstalls resource kinds.

<sup>[10]</sup> Desai, A., Gupta, V., Jackson, E., Qadeer, S., Rajamani, S. & Zufferey, D. (2013). *P: Safe Asynchronous Event-Driven Programming.* Proceedings of the 34th ACM SIGPLAN Conference on Programming Language Design and Implementation (PLDI 2013), 321-332. doi:10.1145/2491956.2462184.

<sup>[11]</sup> The Kubernetes Authors (2026). *KEP-5793: Manifest Based Admission Control Config.* Kubernetes enhancement proposal; alpha in 1.36, beta in 1.37, latest milestone v1.38; sections *Summary*, *User Stories*, *Notes/Constraints/Caveats* and *Unifying Excluded Virtual Resources for Webhook Admission*.

<sup>[12]</sup> The Kubernetes Authors (2026). *Kubernetes documentation: nodes and heartbeats.* kubernetes.io, pages *Nodes*, *Node Status* and *Leases*.

<sup>[13]</sup> Project authors (2026). *Default installations* of Open Policy Agent Gatekeeper (open-policy-agent.github.io/gatekeeper), cert-manager v1.21.3 (cert-manager.io), and the connect injector of Consul on Kubernetes (HashiCorp, developer.hashicorp.com).

<sup>[14]</sup> Kyverno Authors (2026). *Installation,* section *Security vs Operability,* and *Troubleshooting,* section *API server is blocked.* kyverno.io; and *Kyverno v1.19.2,* released 20 October 2026, default installation. kyverno.io. With issue #16177, *Admission controller bootstrap deadlock on AKS cluster after restart* (opened 26 May 2026), closed for the 1.19.0 milestone by pull request #16397, which adds an opt-in exclusion of Node and CertificateSigningRequest objects from the webhooks that fail closed.

<sup>[15]</sup> Karp, R.M. (1972). *Reducibility among Combinatorial Problems.* In R.E. Miller & J.W. Thatcher (eds.), *Complexity of Computer Computations,* Plenum Press, 85-103.

<sup>[16]</sup> The Artifact Hub Authors (2026). *Artifact Hub.* A Cloud Native Computing Foundation project indexing Kubernetes packages; its packages API, Helm charts sorted by stars, retrieved 30 November 2026. The experiment renders the 1,000 most starred charts at their default values with Helm v3.16.4.

<sup>[17]</sup> Two works of network science. Dorogovtsev, S.N., Mendes, J.F.F. & Samukhin, A.N. (2001). *Giant Strongly Connected Component of Directed Networks.* Physical Review E 64, 025101. doi:10.1103/PhysRevE.64.025101. And Braunstein, A., Dall'Asta, L., Semerjian, G. & Zdeborová, L. (2016). *Network dismantling.* Proceedings of the National Academy of Sciences 113(44), 12368-12373. doi:10.1073/pnas.1605083113.

<sup>[18]</sup> Kephart, J.O. & Chess, D.M. (2003). *The Vision of Autonomic Computing.* IEEE Computer 36(1), 41-50. doi:10.1109/MC.2003.1160055.

<sup>[19]</sup> Ashby, W.R. (1956). *An Introduction to Cybernetics.* Chapman & Hall, London; chapter 11, Requisite Variety, section 11/7. Quoted from the electronic edition of Principia Cybernetica.

<sup>[20]</sup> Janardhan, S. (2021). *More details about the October 4 outage.* Engineering at Meta blog, 5 October 2021.
