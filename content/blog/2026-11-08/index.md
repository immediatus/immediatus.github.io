+++
authors = ["Yuriy Polyulya"]
title = "Headroom Bought by the Round"
description = "The pod autoscaler asks only for what its ready pods justify, and the node autoscaler builds only what was asked for. Each rule is sensible. Together they make a surge wait for new nodes on every round instead of once. This post prices the spare capacity that removes the waits, finds where a little of it makes the surge slower than none, and settles when to keep leftover nodes, a choice as old as renting skis."
date = 2026-11-08
slug = "correct-in-isolation-part2-headroom-bought-by-the-round"
draft = false

[taxonomies]
tags = ["distributed-systems", "kubernetes", "control-theory", "formal-methods", "systems-thinking"]
series = ["correct-in-isolation"]

[extra]
toc = false
series_order = 2
series_title = "Correct in Isolation: Why Correct Parts Fail Together, and How to Find the Seams"
series_repo = "https://github.com/immediatus/experiments/tree/main/correct-in-isolation"
series_doi = "10.5281/zenodo.24808324"
repo = "https://github.com/immediatus/experiments/blob/main/correct-in-isolation/docs/part2-headroom-bought-by-the-round.md"
series_description = """<div class="series-lede">When every part meets its contract, the contract stops describing the system.</div>The most dangerous sentence in a design review is "every component is correct", because it is usually true. Every mechanism in a control plane passes its own tests, and its documentation warns about the pairings its authors thought of. This series is about the rest: the signal, the clock, the queue, the assumption and the order that correct parts share and nobody owns. Each part finds where the whole fails while every part keeps its word, and prices the patch the documentation offers. The last shows why a review of pairs finds the cause but not the blast radius, and what to test instead. Behind it is an open archived experiment: Kubernetes' documented rules simulated against exact math and formal models, measured on public cloud traces and the most starred Helm charts. Its admission failures are replayed, and sustained re-listing observed, on Kubernetes' own API server. Its models and simulations rerun byte for byte, and every part names the cluster observation that would prove it wrong."""
+++

Traffic to a service jumps thirtyfold. The pod autoscaler sees its pods saturated and doubles the replica count. The new pods do not start, because the nodes are full. The node autoscaler sees the pending pods and orders nodes for exactly those pods. Three and a half minutes later the nodes arrive, the pods start, and the pod autoscaler, seeing them ready and still saturated, doubles again. The new pods do not start, because the nodes are full.

The surge takes four rounds to meet. With nodes to spare it would have taken six minutes. Taking turns, the two autoscalers need twenty.

The numbers come from a model of the series' specimen: sixteen pods behind the Kubernetes Horizontal Pod Autoscaler (HPA) at a 50% CPU target. Each node holds eight pods, and the Cluster Autoscaler (CA) adds the nodes. A pod takes 90 seconds from the order to its first served request, the dead time [One Bit per Dead Time](@/blog/2026-10-04/index.md) used. A node takes 210 seconds, inside the three to four minutes the node autoscaler's documentation reports. Each controller follows its documented rule.

For a reader new to Kubernetes, a few terms carry the post. A pod is one running copy of a service, a deployment keeps a number of identical pods, its replicas, and pods run on nodes, the machines of a cluster. Each pod reserves a CPU request on its node and may use up to its limit. A free slot is room on an existing node for one more pod. A pod that fits on no node waits, pending and unschedulable, and a pod counts as ready once it can serve. A round is one cycle of the pod autoscaler asking for pods, nodes arriving for them if needed, and the pods becoming ready.

Neither controller is slow. The pod autoscaler asks for capacity as fast as its metric allows, one round per dead time, which is the most a saturated metric can reveal. Its metric saturates when it scales on CPU utilization and each pod's limit caps what it can use; a metric that counts requests or queue depth does not saturate, and one round can size the surge. The node autoscaler answers a pending pod within seconds of the scheduler giving up on it. Those twenty minutes come from the way their rules interlock. The fast loop cannot ask for more than its ready pods justify, and the slow loop sees only what the fast loop has asked for. Each waits for the other once per round.

That sum prices one surge of a fixed size, and demand at scale rarely comes in fixed sizes. When surge sizes have a heavy tail, the time a surge takes stays bounded on average, while the capacity it leaves short can lack an average altogether. How heavy real surges are is a question of measurement, and the measurements this post reads put request-driven load on the safer side.

<div class="recap-box">
<span class="recap-label">In brief</span>
<ul>
<li><strong>The belief.</strong> A fast loop nested in a slow one behaves as if the slow one were absent, which adds its delay once.</li>
<li><strong>The mechanism.</strong> The pod autoscaler counts pods that are not yet ready as zero, so each round can at most double the ready pods in the specimen; the node autoscaler adds nodes only for pods already waiting.</li>
<li><strong>The size.</strong> Two loops, priced by the surge they meet: a check against one surge prices only that surge.</li>
<li><strong>The law.</strong> Without spare capacity every round waits for nodes, so a surge that needs several rounds pays a node wait in each of them instead of once.</li>
<li><strong>The bill.</strong> In the model, a thirtyfold surge takes 1,200 seconds where 360 would do; removing every wait holds fourteen times the running pods idle.</li>
<li><strong>The gap.</strong> With heavy-tailed surges the time to capacity stays finite but the average shortfall can be infinite; measured web surges are lighter, so their shortfall has an average once applications that idle near zero are left out.</li>
<li><strong>The intervention.</strong> A controller that estimates the tail from each surge stays within 1.5% of the best cost on simulated surges; read naively, a replica cap makes an exponent of 0.69 look like 1.029.</li>
<li><strong>Where you stand.</strong> Desired replicas stepping up while pods wait for nodes: each step pays a node wait, and spare slots a few short of the next step buy nothing at best.</li>
</ul>
</div>

<details>
<summary>Results from earlier series this part uses</summary>

- Proposition 2 of [One Bit per Dead Time](@/blog/2026-10-04/index.md#prop-2): with a saturated metric, ready pods grow by at most a factor {% katex() %}g{% end %} per round, so a {% katex() %}k{% end %}-fold surge needs at least {% katex() %}R = \lceil \log_g (k\,u_h\,r/\ell) \rceil{% end %} rounds before capacity meets it.
- Proposition 9 of [The Barrier the Scaler Cannot Hold](@/blog/2026-10-25/index.md#prop-9): within one dead time an autoscaler cannot change the capacity it has ordered; only faster actuators can.
- Proposition 5 of [The Delay a Window Demands](@/blog/2026-10-11/index.md#prop-5): with a standing delay, a stabilization window held before acting, of at least {% katex() %}e \approx 2.72{% end %} dead times, a backlog-scaled loop recovers from an upward step without overshoot, whatever the length of its window.

</details>

<details>
<summary>Notation used in this part</summary>

Each part's symbols are its own: a letter that appears in another part, such as {% katex() %}\lambda{% end %} or {% katex() %}r{% end %}, means there only what that part's list says.

**A shared signal**

- {% katex() %}N{% end %} and {% katex() %}r{% end %} - the replica count and the CPU request of one pod
- {% katex() %}u_h{% end %} and {% katex() %}\text{tol}{% end %} - the horizontal autoscaler's target and its tolerance, 0.1 by default

**A shared time scale**

- {% katex() %}g = \ell/(r\,u_h){% end %} - the growth factor: the most the pod autoscaler can multiply its ready pods by in one round when its metric is saturated, {% katex() %}\ell{% end %} the CPU limit
- {% katex() %}k{% end %} and {% katex() %}R{% end %} - the size of a surge as a multiple of the load before it, and the rounds a saturated metric needs to meet it
- {% katex() %}\tau_{\text{pod}}{% end %} and {% katex() %}\tau_{\text{node}}{% end %} - the dead times of a pod and of a node, from the order to capacity that serves
- {% katex() %}n_0{% end %}, {% katex() %}H{% end %} and {% katex() %}c{% end %} - the running pods before a surge, the free pod slots held in advance, and the rounds those slots cover
- {% katex() %}T{% end %} - the time until capacity meets a surge, the second coordinate of the headroom region of Definition 8
- {% katex() %}T_2{% end %} and {% katex() %}C = R(\tau_{\text{pod}} + \tau_{\text{node}}){% end %} - the time until capacity meets a second surge, and the time a surge takes with no capacity held
- {% katex() %}S{% end %}, {% katex() %}U{% end %} and {% katex() %}M = S + U{% end %} - the pod autoscaler's downscale stabilization window, the node autoscaler's unneeded time, and the memory they keep together after a surge
- {% katex() %}T_g{% end %}, {% katex() %}\mu{% end %} and {% katex() %}N_s{% end %} - the gap between the end of one surge and the start of the next, its mean, and the spare nodes a surge leaves
- {% katex() %}W{% end %}, {% katex() %}\nu{% end %} and {% katex() %}J = W + \nu\,T_2{% end %} - the node-time held in the gap, the exchange rate in node-seconds per second short of capacity, and the cost
- {% katex() %}U_{\text{be}}{% end %} and {% katex() %}S_{\text{be}}{% end %} - the break-even unneeded time and the break-even window
- {% katex() %}\bar{F}{% end %}, {% katex() %}f{% end %} and {% katex() %}\zeta = f/\bar{F}{% end %} - the survival function, density and hazard of the gap
- {% katex() %}\Delta{% end %} - a deadline: the time within which a loop promises capacity after a surge
- {% katex() %}a{% end %} and {% katex() %}k_{\min}{% end %} - the tail exponent of surge sizes, a surge exceeding {% katex() %}k{% end %} with probability {% katex() %}(k_{\min}/k)^a{% end %}, and the smallest surge the tail describes
- {% katex() %}N^\ast{% end %} - the pods a surge needs for their limits to cover it
- {% katex() %}k_{\max}{% end %} - the largest surge a capped replica count can show: the replica maximum read as a surge size
- {% katex() %}V{% end %} and {% katex() %}\phi{% end %} - the pod-seconds of demand served short while capacity meets a surge, and the slot-seconds a team would pay to serve one of them; the post prices two different things, the second surge's delay at {% katex() %}\nu{% end %} and demand served short at {% katex() %}\phi{% end %}, and neither converts into the other

**The tags**

- L1 · Bound, L2 · Fit, L3 · Estimate and L4 · Measured - the tag on each paragraph: a proof or a cited fact, a judgment or approximation the text argues for, a worked example computed from the model, and a number read from real data, such as a public trace, the census of published charts or a run of released Kubernetes binaries
- *The numbers in full* - a drawer after a result holds every figure behind it; the body is the authority, and In brief, the map, the ledger and the claim drawer summarize it

</details>

## Two Loops and a Clock

[Two Setpoints for One Number](@/blog/2026-11-01/index.md) took two loops that read the same number. This post takes two loops that read different numbers, where one acts through the other. The pod autoscaler reads CPU utilization and changes a replica count. The node autoscaler reads pending pods and changes a node count. Neither reads the other's signal. The seam between them is time: the pod autoscaler's actions take effect only as fast as the node autoscaler can make room for them.

<details>
<summary>Series terms used below: seam, binding, history statistic, specimen</summary>

A seam is something two correct mechanisms share and neither owns: a signal, a time scale, state, an assumption or an order. A seam binds when its failure condition first comes true in a running system. A seam's history statistic, after Definition 5 of [Two Setpoints for One Number](@/blog/2026-11-01/index.md#def-5), is the least summary of the past that, added to what a dashboard shows, predicts what the composite does next. Each part works one specimen, a small modeled cluster whose numbers the text carries throughout.

</details>

The belief under test is the one that licenses designing them apart. Herbert Simon called it near-decomposability{{ cite(ref="1", title="Simon, H.A. (1962) -- The Architecture of Complexity, Proceedings of the American Philosophical Society 106") }}: subsystems that interact strongly inside and weakly between can be studied one at a time in the short run, and their coupling matters only over longer horizons. Control engineers use the same intuition every day. A fast inner loop nested in a slow outer one is tuned on its own. The assumption is that by the time the outer loop acts, the inner one has settled.

{{ layer(n=1, type="Bound", id="ando-simon") }}Simon's claim has a precise origin. Albert Ando and Herbert Simon proved it in 1961. The result covers linear dynamic systems whose matrices are nearly decomposable. Such a system can be represented as independent subsystems superposed on an aggregate system with one variable per subsystem, which separates short-run from long-run dynamics{{ cite(ref="2", title="Ando, A. & Simon, H.A. (1961) -- Aggregation of Variables in Dynamic Systems, Econometrica 29(2)") }}. The result concerns linear systems with weak links; feedback loops whose actuators pass through one another lie outside it, and it never claimed them. The engineering habit of designing nested loops apart extends it to a case it never covered.

## The Belief: The Node Wait Is Paid Once

{{ layer(n=1, type="Bound", id="the-faq-sums-one-round") }}The node autoscaler's documentation answers the question this post asks. Under "How fast is HPA when combined with CA?" it names three factors: the pod autoscaler's reaction time, the node autoscaler's reaction time and node provisioning time. It concludes: "Total time is a sum of those steps, and it's usually about 5 minutes. Please note that CA is the least significant factor here"{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Cluster Autoscaler FAQ and monitoring proposal") }}. On provisioning it reports that "on GCE it usually takes 3 to 4 minutes from CA request to when pods can be scheduled on newly created nodes".

{{ layer(n=2, type="Fit", id="one-round") }}The answer is right for one round. A surge small enough to be met by one request for capacity takes the pod autoscaler's reaction, then the node autoscaler's, then a node, then a pod, once each. It is the right model of a step that one round can size. A surge that takes several rounds to size, the case [One Bit per Dead Time](@/blog/2026-10-04/index.md) priced for the pod autoscaler alone, has no entry in that sum.

{{ layer(n=1, type="Bound", id="the-faq-describes-the-other-loop") }}The same answer describes the other controller's timing: "HPA checks CPU load metrics in Metrics Server every 30 seconds. However, after changing the number of replicas, HPA backs off for 3 minutes before taking further action." The pod autoscaler's own documentation says its sync period is 15 seconds by default. It describes a stabilization window of five minutes for scaling down, with none for scaling up{{ cite(ref="4", title="The Kubernetes Authors (2026) -- Kubernetes documentation: autoscaling, scheduling and metrics, kubernetes.io") }}. Each mechanism's documentation is authoritative for itself, and this post takes each mechanism's timing from its own page. The disagreement is evidence of a different kind: one mechanism's documentation carries a model of the other, and the model has aged. Nested loops are designed apart, and their documentation is written apart.

## The Three Rules, as Documented

Three documented rules make the seam, on top of the pod autoscaler's basic ratio. Two belong to the pod autoscaler and one to the node autoscaler.

{{ layer(n=1, type="Bound", id="the-ratio-rule") }}The pod autoscaler's basic rule is a ratio. It sets the desired replicas to the current replicas times the current metric over its target, rounded up{{ cite(ref="4", title="The Kubernetes Authors (2026) -- Kubernetes documentation: autoscaling, scheduling and metrics, kubernetes.io") }}. Each pod's limit {% katex() %}\ell{% end %} caps what it can use, so a saturated metric reads at most {% katex() %}\ell/r{% end %} of the request {% katex() %}r{% end %}, and the rule then asks for at most {% katex() %}g = \ell/(r\,u_h){% end %} times the pods it counts. This growth factor is the most the pod autoscaler can multiply its ready pods by in one round. With the limit equal to the request at a 50% target, {% katex() %}g = 2{% end %}, and a surge of {% katex() %}k{% end %} times the load needs {% katex() %}R = \lceil \log_g (k\,u_h) \rceil{% end %} rounds, four for a thirtyfold surge.

{{ layer(n=1, type="Bound", id="not-yet-ready-at-zero") }}The pod autoscaler's first rule is the one [One Bit per Dead Time](@/blog/2026-10-04/index.md) built its growth bound on. On a scale-up, pods that are not yet ready count at zero, so a saturated metric lets the ready pods grow by at most the growth factor per round{{ cite(ref="4", title="The Kubernetes Authors (2026) -- Kubernetes documentation: autoscaling, scheduling and metrics, kubernetes.io") }}. What nesting adds is which pods are not ready. A pod waiting for a node is not ready. So is a pod that has a node and is still starting.

{{ layer(n=1, type="Bound", id="the-scale-up-policy") }}The pod autoscaler's default scale-up policy allows, every 15 seconds, the larger of 100% of the current replicas and four pods, with no stabilization window. With a saturated metric the ratio rule asks for at most {% katex() %}g{% end %} times the ready pods, and at the specimen's growth factor of two that never exceeds the policy. A steeper growth factor would make the policy bind within a round; the model includes it, and at the specimen's settings it changes no number.

{{ layer(n=1, type="Bound", id="unschedulable-pods-only") }}The node autoscaler acts only on pods that are already pending. Its FAQ: "A pod is unschedulable when the Kubernetes scheduler is unable to find a node that can accommodate the pod". Every ten seconds it looks for such pods and simulates which node shapes would fit them, a simulation it calls "quite simplified" and one that "may require multiple iterations before all of the pods are eventually scheduled"{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Cluster Autoscaler FAQ and monitoring proposal") }}. It sizes nodes for the pods it sees pending. It cannot size them for pods the pod autoscaler has not yet asked for.

{{ layer(n=1, type="Bound", id="karpenter-reads-pending-too") }}The other node autoscaler that SIG Autoscaling maintains, Karpenter, launches nodes from the same signal. Its documentation says that it "simulates a tight bin-packing of pending pods to decide which nodes to launch", and its batching parameters "control how Karpenter batches an incoming stream of pending pods". A batch closes after one second without a new pending pod, or after ten seconds at most{{ cite(ref="5", title="Karpenter Authors (2026) -- Karpenter documentation: Scheduling, Disruption and Settings") }}. The batch window takes the place of the scan interval. What the node loop reads is unchanged, so rounds counted from the scan hold for either autoscaler, with the window in place of the scan. The two differ in how they give nodes back.

> **Physical translation.** A restaurant seats guests only at tables that are set, and a waiter sets tables only for guests already waiting at the door. The host, who decides how many guests to let in, counts only the guests already eating. A coach party arrives. The host lets in a few, who wait for tables; the waiter sets those tables; the guests sit and start eating; the host, now seeing more mouths fed, lets in a few more. Every course of the party waits for tables, though the waiter is quick and the host is decisive.

Together the three rules make the two autoscalers a pair of a particular kind, which the rest of this post names and prices.

<span id="def-6"></span>
<details>
<summary>Definition 6 -- Nested Pair: a fast loop whose actuator needs capacity that a slow loop provides</summary>

**Definition 6** (Nested Pair). *A nested pair is a fast loop and a slow loop in which the fast loop's actions take effect only within capacity that the slow loop provides. Here the fast loop is the pod autoscaler, with dead time {% katex() %}\tau_{\text{pod}}{% end %}, and the slow loop is the node autoscaler, with dead time {% katex() %}\tau_{\text{node}}{% end %}. The pair is* separated *when the slow loop provisions for the fast loop's final need at the first sign of it, and* nested *when the slow loop sees only the fast loop's actions so far.*

</details>

<span id="the-model"></span>
<details>
<summary>The model and its sources: what every result of this post assumes, and where each assumption comes from</summary>

- *The pod loop* is the horizontal autoscaler of the first part, at a 50% target with the limit equal to the request, counting pods not yet ready at zero. Source: the autoscaling documentation.
- *The node loop* adds nodes only for pods already unschedulable, scanning every 10 seconds, and removes a node unneeded for 10 minutes, empty ones ten at a time. Source: the Cluster Autoscaler FAQ.
- *Dead times* are 90 seconds for a pod and 210 for a node, from the order to capacity that serves. Specimen parameters, varied in the text.
- *Scale-down* waits out the pod loop's 300-second stabilization window. Source: the autoscaling documentation.
- *Surges* are steps of {% katex() %}k{% end %} times the load, with {% katex() %}k{% end %} Pareto above 2 where a tail is studied, a law whose chance of exceeding a size falls as a power of it, and gaps between them exponential or Weibull. A modeling choice; the Borg trace supplies an exponent.
- *Placement* packs running pods onto as few nodes as possible. A modeling choice, set against the default scheduler's spreading in the text.

</details>

## Every Round Waits for Nodes

With the separation gone, the rules decide what happens. The pod autoscaler's not-yet-ready rule paces it, and the node autoscaler's unschedulable rule paces it again.

<span id="prop-8"></span>
<details>
<summary>Proposition 8 -- Every Round Waits for Nodes: with no free slots, a surge of R rounds takes at least R times the sum of the two dead times, and at most a scan and a few syncs more per round</summary>

**Proposition 8** (Every Round Waits for Nodes). *Let a k-fold surge need {% katex() %}R{% end %} rounds of a saturated metric, {% katex() %}R = \lceil \log_g (k\,u_h\,r/\ell) \rceil{% end %}. Let no pod slot be free at the start of any round, as when a node holds one pod, or when each round's new pods fill whole nodes. Then capacity meets the surge no sooner than*

{% katex(block=true) %}
T_{\text{nested}} = R\,(\tau_{\text{pod}} + \tau_{\text{node}})
{% end %}

*and no later than that plus, per round, one scan interval and {% katex() %}\lceil \log_2 g \rceil{% end %} sync periods, since the default scale-up policy allows at least a doubling each period. If instead the node loop provisioned for the final need at the first pending pod, the separated time would be*

{% katex(block=true) %}
T_{\text{separated}} = R\,\tau_{\text{pod}} + \tau_{\text{node}}
{% end %}

*and the cost of nesting is {% katex() %}(R-1)\,\tau_{\text{node}}{% end %}.*

*Proof.* Under the not-yet-ready rule the pod autoscaler's ratio counts pending and starting pods at zero. With a saturated metric its desired count is therefore at most {% katex() %}g{% end %} times its ready pods, which it has already requested, and it requests nothing new until more pods are ready. So no round's pods are requested before the previous round's pods are ready. With no free slot at the start of a round, each round's pods are unschedulable when requested, and the node autoscaler can request nodes for them no earlier than that. The nodes arrive {% katex() %}\tau_{\text{node}}{% end %} later and the pods are ready {% katex() %}\tau_{\text{pod}}{% end %} after that. Each round therefore lasts at least {% katex() %}\tau_{\text{pod}} + \tau_{\text{node}}{% end %}, and there are {% katex() %}R{% end %} of them. For the upper bound, take a round whose pods have just become ready. The pod autoscaler reads them at its next sync, and since the default policy allows at least a doubling each period, it has requested the round's factor {% katex() %}g{% end %} within {% katex() %}\lceil \log_2 g \rceil{% end %} sync periods. The node autoscaler sees the resulting pending pods at its next scan, within one scan interval. The nodes and pods then take {% katex() %}\tau_{\text{node}} + \tau_{\text{pod}}{% end %}, so each round lasts at most that plus one scan interval and {% katex() %}\lceil \log_2 g \rceil{% end %} sync periods. For the separated case, one node wait at the first pending pod covers every later round, which then costs a pod's dead time each.

</details>

{{ layer(n=1, type="Bound", id="the-round-count-is-borrowed") }}The round count is the result of [One Bit per Dead Time](@/blog/2026-10-04/index.md), restated in the rules above rather than re-derived. What this post adds is the price of each round once the pod autoscaler's capacity comes through another loop.

{{ layer(n=3, type="Estimate", id="the-specimen-rounds") }}In the specimen the closed forms and the simulation agree to the second; the simulation replays the documented rules event by event, and a trace is one run's timeline. A threefold surge, one round, takes 300 seconds either way: with one round there is nothing to nest. A thirtyfold surge takes 1,200 seconds nested against 570 separated, and nesting costs one node wait for every round after the first.

<div style="margin:1.5em 0;">
<canvas id="chart-nested" role="img" aria-label="Time until capacity meets a surge, against its size, for a pod loop nested in a node loop with no free slots. Nested: 3x 300 s, 5x 600 s, 10x 900 s, 30x 1200 s, 100x 1800 s. Node loop that sees the final need: 3x 300 s, 5x 390 s, 10x 480 s, 30x 570 s, 100x 750 s. Ample nodes: 3x 90 s, 5x 180 s, 10x 270 s, 30x 360 s, 100x 540 s." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Every round waits for nodes. Time until capacity meets a surge, against the surge's size, with 90-second pods and 210-second nodes and no free slots. With ample nodes each round costs a pod's dead time. A node loop that saw the final need would add one node wait. The node loop as documented sees only the pods already pending, so every round waits for nodes, and the delay grows with every round.</figcaption>
<script>
(function(){var S={"id":"chart-nested","h":320,"ml":[44,52],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[3.0,300.0],[5.0,600.0],[10.0,900.0],[30.0,1200.0],[100.0,1800.0]],"c":"a","mk":3},{"t":"txt","x":100.0,"y":1800.0,"s":"nested: every round waits for nodes","n":"nested","al":"right","bl":"bottom","dx":-2,"dy":-8,"c":"a","b":true},{"t":"line","pts":[[3.0,300.0],[5.0,390.0],[10.0,480.0],[30.0,570.0],[100.0,750.0]],"c":"b","mk":3},{"t":"txt","x":100.0,"y":750.0,"s":"node loop sees the final need","n":"final need","al":"right","bl":"bottom","dx":-2,"dy":-8,"c":"b","b":false},{"t":"line","pts":[[3.0,90.0],[5.0,180.0],[10.0,270.0],[30.0,360.0],[100.0,540.0]],"c":"g","mk":3},{"t":"txt","x":100.0,"y":540.0,"s":"ample nodes","n":"ample","al":"right","bl":"top","dx":-2,"dy":16,"c":"g","b":false},{"t":"txt","x":3.0,"y":300.0,"s":"1 round","n":"1","al":"right","bl":"bottom","dx":-4,"dy":-4,"c":"a"},{"t":"txt","x":5.0,"y":600.0,"s":"2 rounds","n":"2","al":"right","bl":"bottom","dx":-4,"dy":-4,"c":"a"},{"t":"txt","x":10.0,"y":900.0,"s":"3 rounds","n":"3","al":"right","bl":"bottom","dx":-4,"dy":-4,"c":"a"},{"t":"txt","x":30.0,"y":1200.0,"s":"4 rounds","n":"4","al":"right","bl":"bottom","dx":-4,"dy":-4,"c":"a"}],"X":{"lo":2.6,"hi":120,"log":true,"ticks":[[3.0,"3x"],[5.0,"5x"],[10.0,"10x"],[30.0,"30x"],[100.0,"100x"]],"title":"surge, log scale","ntitle":"surge (log)"},"Y":{"lo":0,"hi":2000,"ticks":[[0,"0 s"],[500,"500 s"],[1000,"1000 s"],[1500,"1500 s"],[2000,"2000 s"]],"title":"time until capacity meets the surge","ntitle":"time to capacity"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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



{{ layer(n=2, type="Fit", id="nested-authority") }}Under the conditions of Proposition 8 the pod autoscaler's effective dead time per round is {% katex() %}\tau_{\text{pod}} + \tau_{\text{node}}{% end %}, and the nested time is {% katex() %}1 + \tau_{\text{node}}/\tau_{\text{pod}}{% end %} times the time with ample nodes. That is the nested form of the zero-authority result of [The Barrier the Scaler Cannot Hold](@/blog/2026-10-25/index.md): within its dead time an autoscaler cannot change the capacity it has ordered. Nested, the pod autoscaler's dead time is its own plus the node autoscaler's, so the interval in which it controls nothing grows by a node wait every round.

{{ layer(n=3, type="Estimate", id="node-time-sweep") }}For a thirtyfold surge the ratio runs from 1.33 with 30-second nodes to 3.33 with the specimen's 210 seconds and 7.67 with 600-second nodes. The nested time climbs from 480 to 2,760 seconds while a node loop that saw the final need would climb from 390 to 960. The nested line rises four times as steeply because it pays the node time once per round. The fast loop is, in the only sense that matters during a surge, slower than the slow loop's own provisioning.

<div style="margin:1.5em 0;">
<canvas id="chart-node-time" role="img" aria-label="Time until capacity meets a 30x surge against node provisioning time. Nested: 30 s: 480 s, 60 s: 600 s, 120 s: 840 s, 210 s: 1200 s, 300 s: 1560 s, 600 s: 2760 s. Node loop that sees the final need: 30 s: 390 s, 60 s: 420 s, 120 s: 480 s, 210 s: 570 s, 300 s: 660 s, 600 s: 960 s. Ample nodes: 360 s." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Slower nodes cost the nested pair once per round. Time until capacity meets a 30x surge, four rounds, as node provisioning gets slower. The documented pairing pays the node time once per round, so its line climbs four times as steeply as a node loop that saw the final need, which pays it once. The pod loop's effective dead time is its own plus the node loop's.</figcaption>
<script>
(function(){var S={"id":"chart-node-time","h":320,"ml":[44,52],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"hline","y":360.0,"c":"g","w":1,"dash":true},{"t":"txt","x":640,"y":360.0,"s":"ample nodes: 360 s","n":"ample","al":"right","bl":"bottom","dy":-4,"c":"g"},{"t":"line","pts":[[30.0,480.0],[60.0,600.0],[120.0,840.0],[210.0,1200.0],[300.0,1560.0],[600.0,2760.0]],"c":"a","mk":3},{"t":"line","pts":[[30.0,390.0],[60.0,420.0],[120.0,480.0],[210.0,570.0],[300.0,660.0],[600.0,960.0]],"c":"b","mk":3},{"t":"txt","x":600.0,"y":2760.0,"s":"nested: 2760 s","n":"nested","al":"right","bl":"bottom","dx":-6,"dy":-6,"c":"a","b":true},{"t":"txt","x":600.0,"y":960.0,"s":"final need: 960 s","n":"final need","al":"right","bl":"bottom","dx":-6,"dy":-6,"c":"b"},{"t":"txt","x":210.0,"y":1200.0,"s":"today's 210 s nodes: 1200 s","n":"","al":"right","bl":"bottom","dx":-6,"dy":-4,"c":"a"}],"X":{"lo":0,"hi":640,"ticks":[[0,"0 s"],[120,"120 s"],[240,"240 s"],[360,"360 s"],[480,"480 s"],[600,"600 s"]],"title":"node provisioning time","ntitle":"node time"},"Y":{"lo":0,"hi":3000,"ticks":[[0,"0 s"],[1000,"1000 s"],[2000,"2000 s"],[3000,"3000 s"]],"title":"time until capacity meets a 30x surge","ntitle":"time to capacity"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

> **Physical translation.** A relay team runs four legs, and each runner can start only when a stretcher-bearer has carried the previous runner off the track. The bearer is quick and the runners are fast. Each leg still costs a run and a carry, and the race costs four of each. A race in which the bearer cleared the whole track before the first leg would cost four runs and one carry.

## The Target Sets the Number of Waits

{{ layer(n=1, type="Bound", id="target-sets-rounds") }}Proposition 8 multiplies a node wait by the number of rounds, and the number of rounds is set by the growth factor {% katex() %}g = \ell/(r\,u_h){% end %}. The horizontal target, which reads like a cost setting, therefore decides how many node waits a surge pays.

{{ layer(n=3, type="Estimate", id="target-sweep") }}[One Bit per Dead Time](@/blog/2026-10-04/index.md) counted the rounds a thirtyfold surge needs at each target, from two at 30% to nine at 70%.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="target-sweep-full") }}Nested, with no spare capacity and one pod to a node, so that slot counts are exact, the specimen meets that surge in 630 seconds at a 30% target and 2,700 at 70%. That is three to three and a half times its time with ample nodes across these targets. The nested times equal the closed form to the second from 40% up. At 30% the growth factor exceeds two, and the pod autoscaler's scale-up policy of at most doubling per 15 seconds binds inside each round. That costs 30 seconds, within the bound's allowance per round of one scan and {% katex() %}\lceil \log_2 g \rceil{% end %} syncs, two at a growth factor of 3.33.

</details>

{{ layer(n=2, type="Fit", id="a-hot-target-pays-twice") }}A hot target pays twice under nesting. [One Bit per Dead Time](@/blog/2026-10-04/index.md) priced the first payment: more rounds, each a pod's dead time. Nested, each of those rounds also costs a node. Moving from a 50% target to 70% takes a thirtyfold surge from four rounds to nine, and from 1,200 seconds to 2,700. With ample nodes the same move costs 360 to 810. The target that saves pods at rest is the one that multiplies node waits in a surge.

## No Node Loop Can See the Final Need

{{ layer(n=2, type="Fit", id="why-not-separate") }}The separated case of Proposition 8 is a counterfactual, and it is worth saying why no documented setting reaches it. To provision for the final need, the node autoscaler would have to know it. The pod autoscaler does not know it either. A saturated metric reads the same at twice the load and at thirty times, so the pod autoscaler learns the surge's size one round at a time. The node autoscaler sees the pod autoscaler's requests, which are the pod autoscaler's best knowledge so far. A node loop that read the pod autoscaler's desired count instead of pending pods would see the same thing seconds earlier. The price is ordering nodes for pods the scheduler might have placed. The information that would separate the loops does not exist anywhere in the control plane while the surge is being sized.

## When the Slow Loop Is the Fast Loop's Actuator

The engineering version of Simon's argument has a theorem behind it. Singular perturbation theory treats a system with fast and slow states: freeze the slow states, let the fast ones settle, and use the settled values when analyzing the slow ones. The justification is a condition that the fast subsystem have an isolated quasi-steady state for every frozen value of the slow states, and that the state be stable. This is the Tikhonov condition in the treatment of Kokotovic, Khalil and O'Reilly{{ cite(ref="6", title="Kokotovic, P.V., Khalil, H.K. & O'Reilly, J. (1986) -- Singular Perturbation Methods in Control: Analysis and Design, Academic Press; SIAM reprint 1999") }}.

{{ layer(n=2, type="Fit", id="tikhonov-reading") }}Applied to a nested pair, the condition holds, and the theorem still does not rescue the belief. Freeze the node count below what a surge needs. The pod autoscaler then settles: it orders pods up to its factor per round, counts the ones that cannot start at zero, and orders no more. That state is isolated and stable. What the reduced model predicts is the trouble. With the fast loop settled, the node count grows by its factor once per node time, so the surge takes a node time for every round, which is the nested law above with the pod time set to zero. The belief needs the opposite arrangement. Cascade control puts the fast loop inside, driving the actuator the slow loop reads, and asks the inner loop to be several times faster than the outer. Here the slow loop is the fast loop's actuator, an inverted cascade, and no ratio of time scales repairs it. The rule that counts unready pods at zero acts as anti-windup: it keeps the fast loop from asking on credit for capacity that has not arrived, and its price is the rounds.

## Each Rule as a Property

{{ layer(n=2, type="Fit", id="formal-side") }}Each controller's documented rule is a promise with a clock in it. The pod autoscaler promises capacity within its rounds, and the node autoscaler promises nodes for a pending pod within a node's dead time. A promise that names a deadline is the kind of contract a model checker verifies against a bounded world: a fixed partner, a surge of known size, a finite set of states. This section states both promises in that form, and the rest of the post is what happens to them together.

<span id="def-7"></span>
<details>
<summary>Definition 7 -- Deadline Property: the promise that every surge is met within a fixed time, and the weaker promise that it is met eventually</summary>

**Definition 7** (Deadline Property). *Let* surge *hold from the moment demand steps up, and* met *hold while the ready pods' limits cover the demand. A loop meets the deadline {% katex() %}\Delta{% end %} when it satisfies {% katex() %}\Box(\textit{surge} \rightarrow \Diamond_{\le \Delta}\, \textit{met}){% end %}: always, a surge is followed by capacity within {% katex() %}\Delta{% end %} seconds. It is* live *when it satisfies the property with the bound dropped, {% katex() %}\Box(\textit{surge} \rightarrow \Diamond\, \textit{met}){% end %}.*

</details>

{{ layer(n=1, type="Bound", id="metric-temporal-logic") }}The bounded operator comes from metric temporal logic. Koymans introduced it for real-time systems by adding a distance function to the models of temporal logic and turning its qualitative operators into metric ones{{ cite(ref="7", title="Koymans, R. (1990) -- Specifying real-time properties with metric temporal logic, Real-Time Systems 2(4)") }}. The two properties differ the way the formal side and the measured side of this series differ. No finite run can refute a liveness property. A deadline is refuted by one run that misses it, and a surge is such a run.

{{ layer(n=1, type="Bound", id="deadlines-alone") }}Read directly, the rules give each loop its deadline. With a free slot for every pod it asks for, each round's pods start when requested and are ready a pod's dead time later. The not-yet-ready rule then lets the next round be asked for at the next sync. A surge needing {% katex() %}R{% end %} rounds is met within {% katex() %}R\,\tau_{\text{pod}}{% end %} plus a sync period per round. A pending pod is seen at the node autoscaler's next scan, and its nodes arrive a node's dead time later. Nested, each round is the two in sequence, and every round ends in finite time with the ready pods multiplied by the growth factor. A surge within the autoscaler's configured minimum and maximum replica counts is therefore met after finitely many rounds: the pair is live, which means it eventually meets every surge.

{{ layer(n=3, type="Estimate", id="deadline-check") }}The model checks these deadlines over surge sizes from threefold to a hundredfold. A thirtyfold surge needs four rounds. With ample slots the pod autoscaler meets it in 360 seconds, four pod times of 90, against its deadline of 420, four rounds of a pod time and a 15-second sync. A node loop that saw the final need meets it in 570, against a deadline of 670 for that composite: four rounds of a pod time, a sync and a 10-second scan, plus one node time of 210. Nested, every surge is met, and the thirtyfold one takes 1,200 seconds.

{{ layer(n=2, type="Fit", id="formal-composite") }}What composes is the weaker property. Each loop meets its deadline and the pair is live, so a verifier that checked each deadline alone and liveness together would pass all three. The pair's own deadline depends on the surge, through the number of rounds. A verifier that fixes the surge has fixed the one quantity this post varies.

{{ layer(n=1, type="Bound", id="tlc-check") }}The series checks the same deadlines with TLC, the model checker for TLA+{{ cite(ref="8", title="Yu, Y., Manolios, P. & Lamport, L. (1999) -- Model Checking TLA+ Specifications, CHARME 1999, LNCS 1703") }}. The specification runs the two rules in 30-second ticks, with pods at 3 ticks and nodes at 7, for seven surges that need from 2 to 50 times the running pods. At the specimen's 50% target a surge of size k needs k/2 times the running pods, so these are surges of 4 to 100 times the load. With free slots the pod loop meets its deadline of R pod times for each of them. A node loop that saw the final need meets R pod times plus one node time. Nested, TLC breaks the second deadline. A surge that needs three times the running pods, a sixfold surge of two rounds, has 32 of its 48 pods ready at tick 14, one tick past its deadline. The nested deadline of R (pod + node) holds for all seven, and so does liveness.

## Headroom, Priced

What the documentation offers instead is spare capacity held in advance. [The Barrier the Scaler Cannot Hold](@/blog/2026-10-25/index.md) called it the lever most teams already pull. The series before this one priced it from three directions, each in its own terms. The retry trap is the state in which timed-out requests come back as retries and keep the queue full. Nesting gives it a fourth price, with a different shape. A free slot buys nothing until it covers a whole round, and each round it covers costs more than the last. The node autoscaler's FAQ describes overprovisioning with low-priority placeholder pods: "Overprovisioning can be configured using deployment running pause pods with very low assigned priority ... If there is not enough resources then pause pods are preempted and new pods take their place. Next pause pods become unschedulable and force CA to scale up the cluster"{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Cluster Autoscaler FAQ and monitoring proposal") }}. A pause pod is a placeholder that holds a slot, and preempting it means evicting it to make room. Free slots let a round's pods start without waiting for nodes. The question is how much a slot buys.

<span id="def-8"></span>
<details>
<summary>Definition 8 -- Headroom Region: the pairs of free slots held and time to capacity a nested pair can achieve for a given surge</summary>

**Definition 8** (Headroom Region). *For a nested pair and a k-fold surge, the headroom region is the set of pairs {% katex() %}(H, T){% end %} of free pod slots held in advance and time until capacity meets the surge. Its frontier is the least time achievable with each amount of headroom. Moving along it trades capacity held idle before the surge, which costs every hour it is held, against time short of capacity during the surge.*

</details>

<span id="prop-9"></span>
<details>
<summary>Proposition 9 -- Headroom by the Round: free slots that keep the first c rounds off pending pods remove c node waits, at a price of n0 (g^c - 1) slots, or fewer for a surge of known size</summary>

**Proposition 9** (Headroom by the Round). *Let the free slots cover exactly the first {% katex() %}c{% end %} rounds of a surge needing {% katex() %}R{% end %}, every pod those rounds add starting in a free slot, for a surge of any size. Round {% katex() %}j{% end %} brings the replica count to {% katex() %}\min(n_0 g^j, N^\ast){% end %}, where {% katex() %}N^\ast = k\,n_0\,r\,u_h/\ell{% end %} is the pod count whose limits cover the surge, so covering {% katex() %}c{% end %} rounds takes*

{% katex(block=true) %}
H_c = \min\!\left(n_0\,(g^c - 1),\; N^\ast - n_0\right)
{% end %}

*free slots, {% katex() %}N^\ast{% end %} the pods the surge needs. The time to capacity is then {% katex() %}R\,\tau_{\text{pod}} + (R-c)\,\tau_{\text{node}}{% end %}.*

*Proof.* The covered rounds start their pods in free slots and cost a pod's dead time each; from round {% katex() %}c+1{% end %} on, every round's pods are unschedulable and Proposition 8 applies.

</details>

{{ layer(n=1, type="Bound", id="geometric-price") }}The price grows geometrically and the saving linearly. Each covered round saves one node wait, and each costs {% katex() %}g{% end %} times as many slots as the one before. At a growth factor of two the first round costs as many free slots as there are running pods, the second twice as many more, the third four times as many. For a thirtyfold surge, removing every node wait takes {% katex() %}N^\ast - n_0{% end %} slots: fourteen times the running pods, held idle against a surge that may not come.

{{ layer(n=3, type="Estimate", id="headroom-steps") }}In the specimen scaled up to 64 running pods, with one pod per node so that slots are exact, no headroom gives 1,200 seconds. Covering one round brings it to 990, two rounds to 780, three to 570, and all four, with 896 free slots, to 360, the time with ample nodes.

{{ layer(n=3, type="Estimate", id="headroom-steps-sooner") }}The steps come sooner than Proposition 9 prices them: at 56, 176, 416 and 896 free slots, where its {% katex() %}n_0(g^c - 1){% end %} asks for 64, 192, 448 and 896.

{{ layer(n=2, type="Fit", id="headroom-steps-why") }}Proposition 9 counts the slots that keep the first {% katex() %}c{% end %} rounds free of pending pods. Removing {% katex() %}c{% end %} node waits takes fewer, because the pod loop sizes each round from its ready pods. Once {% katex() %}n_0 + H{% end %} pods are ready the rounds continue from them, and the surge is {% katex() %}R - c{% end %} rounds from its need once {% katex() %}n_0 + H{% end %} reaches {% katex() %}N^\ast g^{c - R}{% end %}. The fewest slots that remove {% katex() %}c{% end %} node waits are therefore {% katex() %}\lceil N^\ast g^{c-R} \rceil - n_0{% end %}, and the simulation steps exactly there at tenfold, sixteenfold and thirtyfold surges. The two counts agree when the need is {% katex() %}n_0{% end %} times a power of the growth factor, as at sixteenfold.

## A Little More Headroom, a Little Slower

{{ layer(n=3, type="Estimate", id="the-penalty") }}Between the steps the time against headroom is not monotone, so more slots can be slower.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="the-penalty-full") }}With 53 free slots, three short of the first step, the thirtyfold surge takes 1,290 seconds, ninety more than with no headroom at all. The penalty sits in a narrow band. Every count from none to 52 slots takes the 1,200 seconds of no headroom, and only 53, 54 and 55 take longer. Below the next steps the bands run from 169 to 175 slots and from 402 to 415, and each is one pod's dead time, ninety seconds, slower than the step below it.

</details>

<div style="margin:1.5em 0;">
<canvas id="chart-headroom" role="img" aria-label="Time until capacity meets a 30x surge against free slots held in advance, as a multiple of 64 running pods. Closed-form steps at 56, 176, 416, 896 slots, to 1200, 990, 780, 570, 360 seconds. Simulated: 0 slots: 1200 s; 53 slots: 1290 s; 56 slots: 990 s; 64 slots: 990 s; 169 slots: 1080 s; 176 slots: 780 s; 192 slots: 780 s; 402 slots: 870 s; 416 slots: 570 s; 448 slots: 570 s; 896 slots: 360 s. Just short of a step, 53 slots take 1290 s; 169 slots take 1080 s; 402 slots take 870 s." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Headroom removes node waits one step at a time. Time until capacity meets a 30x surge against free slots held in advance. Each step of the dashed staircase saves one node wait and costs more slots than the last: removing every wait takes 14 times the running pods. The simulation (dots) sits on the steps, and just short of a step it is slower than the step below (red). A sweep of every count finds those bands 3, 7 and 14 slots wide, and only 53 to 55 slots slower than none.</figcaption>
<script>
(function(){var S={"id":"chart-headroom","h":320,"ml":[44,52],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[0,1200],[0.875,1200],[0.875,990],[2.75,990],[2.75,780],[6.5,780],[6.5,570],[14.0,570],[14.0,360],[14.6,360]],"c":"b","w":1.5,"dash":true},{"t":"pt","x":0.0,"y":1200,"r":4,"c":"b"},{"t":"pt","x":0.8281,"y":1290,"r":5,"c":"a"},{"t":"pt","x":0.875,"y":990,"r":4,"c":"b"},{"t":"pt","x":1.0,"y":990,"r":4,"c":"b"},{"t":"pt","x":2.6406,"y":1080,"r":5,"c":"a"},{"t":"pt","x":2.75,"y":780,"r":4,"c":"b"},{"t":"pt","x":3.0,"y":780,"r":4,"c":"b"},{"t":"pt","x":6.2812,"y":870,"r":5,"c":"a"},{"t":"pt","x":6.5,"y":570,"r":4,"c":"b"},{"t":"pt","x":7.0,"y":570,"r":4,"c":"b"},{"t":"pt","x":14.0,"y":360,"r":4,"c":"b"},{"t":"txt","x":0.8281,"y":1290,"s":"53 slots, just short of a step: 1290 s, slower than none","n":"53 slots: 1290 s","al":"left","bl":"bottom","dx":8,"dy":-2,"c":"a","b":true},{"t":"txt","x":14.4,"y":1250,"s":"dashed steps: each saves a node wait, at 56, 176, 416, 896 slots","n":"dashed: one wait per step","al":"right","bl":"middle","c":"b"},{"t":"txt","x":14.0,"y":360,"s":"896 slots, 14 x: 360 s","n":"14 x: 360 s","al":"right","bl":"bottom","dx":-8,"dy":-8,"c":"b"}],"X":{"lo":-0.3,"hi":14.6,"ticks":[[0,"0 x"],[2,"2 x"],[4,"4 x"],[6,"6 x"],[8,"8 x"],[10,"10 x"],[12,"12 x"],[14,"14 x"]],"title":"free slots held in advance, as a multiple of the running pods","ntitle":"free slots (x pods)"},"Y":{"lo":300,"hi":1400,"ticks":[[400,"400 s"],[600,"600 s"],[800,"800 s"],[1000,"1000 s"],[1200,"1200 s"]],"title":"time until capacity meets a 30x surge","ntitle":"time to capacity"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=3, type="Estimate", id="the-penalty-mechanism") }}The trace shows why. A round that starts with some pods still waiting for nodes is sized from the pods the autoscaler can see, and every later round inherits the shortfall.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="the-penalty-mechanism-full") }}With 53 slots, 53 of the first round's 64 new pods start at once and 11 wait for nodes. Ninety seconds later the 53 are ready, and the pod autoscaler does not wait for the 11. Counting them at zero, it sizes the next round from the 117 pods it can see, and asks for 234 where full information would have given 256. When the 11 become ready, the pod autoscaler sees 128 ready pods and a desired count of 256, but 256 lies within its 10% tolerance of the 234 it already asked for, 256/234 = 1.094, so it takes no action and the shortfall stays. Every later round doubles a count that started 8.6% short: 234, 468, 936. The surge needs 960, so the shortfall costs one more round. Against the 56 slots of the first step, which meet the surge in 990 seconds, that round is a pod's dead time and a node wait. Against no headroom it is only the pod's ninety seconds, because the 11 pods' node wait runs alongside the next round's.

</details>

{{ layer(n=3, type="Estimate", id="the-penalty-is-robust") }}The penalty is a property of the rules rather than of the timing.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="the-penalty-is-robust-full") }}The model varies pod dead times from 80 to 100 seconds, node times from 200 to 225 seconds and sync periods of 15 and 30 seconds. In all 30 cases, 53 slots are slower than none, by 90 to 120 seconds. It appears only where the surge sits near a rounds boundary, as the mechanism predicts. With 53 slots it costs a round at sixteenfold, thirtyfold and thirty-onefold surges, which need 3.0, 3.91 and 3.95 rounds, so that their last round is at least 0.9 full. It costs nothing at twelvefold, twentyfold, twenty-fourfold or twenty-eightfold surges, which need 2.58 to 3.81 rounds, so that their last round is at most 0.81 full.

</details>

{{ layer(n=2, type="Fit", id="what-the-penalty-means") }}The practical reading is narrow and worth keeping narrow. Headroom pays by the round. Headroom a little short of a round can buy nothing, or less than nothing, depending on the size of a surge nobody knows in advance. A team that sizes its overprovisioning from last month's peak is choosing a point on a frontier with cliffs, and a cliff can sit just under the point it chose.

## Node Size Is Headroom Too

{{ layer(n=3, type="Estimate", id="node-size") }}Free slots do not have to be bought on purpose. A node holds a whole number of pods, so the last node of any group has room left over. Back at the specimen's sixteen running pods, nodes of two, four, eight or sixteen pods leave no free slot and the thirtyfold surge takes 1,200 seconds. On nodes of 32 pods the remainder is 16 slots, one round's worth, and the time falls to 990. On nodes of 64 it is 48 slots and 780 seconds. Bin-packing waste is headroom, sized by the node shape rather than by anyone's estimate of the next surge.

{{ layer(n=3, type="Estimate", id="rounding-mid-surge") }}The same rounding acts during a surge. The node autoscaler adds whole nodes, and a round whose new pods do not fill them leaves slots for the next. At a 50% target each round adds as many pods as are ready, at least two nodes' worth in the specimen. The leftovers never cover a round, and the nested time is 1,200 seconds with nodes of one pod or of eight. At a 70% target each round adds only 43% more pods, fewer than a node holds while the count is small. With eight pods to a node the leftovers absorb some rounds whole: 2,490 seconds against the 2,700 that one pod to a node gives. Proposition 8 is exact when no slot is left over at the start of a round; node rounding is free headroom where rounds are small, which is where a hot target puts them.

{{ layer(n=2, type="Fit", id="refill") }}The overprovisioning the FAQ describes has a second-order cost of its own. The placeholder pods it preempts become pending, and the node autoscaler adds nodes for them. The headroom refills one node time after the first round has used it, when the second round has already needed it. Placeholder headroom covers the first rounds of a surge and then waits for nodes like everything else.

{{ layer(n=1, type="Bound", id="capacity-buffer") }}The node autoscaler now has an object for this, the capacity buffer, alpha in its release 1.34 and beta in 1.35. Its proposal gives as one reason that placeholder pods "require maintenance (sizing according to the pods user wants to run)"{{ cite(ref="9", title="The Kubernetes Authors (2026) -- CapacityBuffer API, Cluster Autoscaler proposal") }}. A buffer's spare capacity is held as fake pods the autoscaler adds to its own view, so a real pod takes a free slot without preempting anything. A buffer can follow a deployment and hold a percentage of its current replicas, rounded up. Karpenter implements the same object, in its documentation's words still "Feature State: Alpha"{{ cite(ref="5", title="Karpenter Authors (2026) -- Karpenter documentation: Scheduling, Disruption, Settings and CapacityBuffers") }}.

{{ layer(n=3, type="Estimate", id="a-buffer-that-grows") }}A buffer sized by percentage grows with every round, and the growth turns out to matter more than its size at rest.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="a-buffer-that-grows-full") }}The buffer's controller applies the percentage to the replicas the deployment's scale reports, "the actual number of observed instances", which for a deployment counts every pod that is not terminating, pending ones included{{ cite(ref="10", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. It holds capacity in chunks of one pod's worth each, and it sizes each chunk from the most recent running pod{{ cite(ref="9", title="The Kubernetes Authors (2026) -- CapacityBuffer API, Cluster Autoscaler proposal") }}. The node loop sees the unfilled part as pending pods. It orders nodes against the replica count the pod loop has just set, before any pod of the next round exists. In the specimen a 10% buffer holds two slots at rest and brings the thirtyfold surge from 1,200 seconds to 990. Two static slots change nothing. At 100%, sixteen slots, the time is 600 seconds against 990 for sixteen static ones; at 400% it is 390 against 780, and at 800% it reaches the 360 of ample nodes.

</details>

{{ layer(n=2, type="Fit", id="a-buffer-is-priced-at-the-peak") }}The bill moves with the buffer. A percentage is charged at the size the deployment has. The 800% buffer that costs 128 slots at rest asks for 1,920 when the surge is met at 240 pods. The pod loop does not stop there. It goes on to the 480 pods its 50% target asks for, and the buffer goes on to 3,840 slots, which it keeps asking for while the surge lasts. Static headroom is paid at rest and covers only a surge's first rounds. A percentage buffer is cheap at rest and is paid at the peak. Where that trade lands depends on how often surges come, which Proposition 9 does not price and the buffer's own documentation does not claim to.

## Headroom Left Behind

{{ layer(n=1, type="Bound", id="scale-down-timings") }}Headroom also arrives without anyone buying it, after a surge, because both controllers wait before they give capacity back. The pod autoscaler waits out a five-minute window and then drops to the highest count it recommended within it, every surplus pod at once{{ cite(ref="4", title="The Kubernetes Authors (2026) -- Kubernetes documentation: autoscaling, scheduling and metrics, kubernetes.io") }}. The node autoscaler looks for unneeded nodes only when no scale-up is pending, and "If a node is unneeded for more than 10 minutes, it will be terminated"{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Cluster Autoscaler FAQ and monitoring proposal") }}. It removes up to ten nodes at a time, and none within ten minutes of a scale-up. Together the two waits are fifteen minutes in which a second surge finds capacity still standing.

{{ layer(n=1, type="Bound", id="karpenter-forgets-at-once") }}Karpenter's defaults sit at one end of the range this section prices. A node pool that sets nothing reclaims empty or underused nodes as soon as it finds them: its wait "for new work to land on a node before considering it in consolidation" defaults to zero{{ cite(ref="5", title="Karpenter Authors (2026) -- Karpenter documentation: Scheduling, Disruption and Settings") }}. It therefore keeps no empty nodes after a surge, and what it keeps is what the pod loop's window keeps. It caps the pace of the release instead, with at most a tenth of a pool's nodes removed at once where the Cluster Autoscaler's cap is ten nodes.

{{ layer(n=2, type="Fit", id="two-windows-a-memory") }}Read together, the two windows are a memory. For {% katex() %}S{% end %} seconds after a surge ends the pods are still there, and for {% katex() %}U{% end %} seconds more the nodes are. The pair remembers the surge for {% katex() %}S + U{% end %}, fifteen minutes by default. A second surge inside that memory finds the first surge's nodes still standing, and free slots are what Proposition 9 priced. The question is what the memory buys and what it costs, and the answer has the same shape as the rest of this post: it buys by the round.

<span id="def-9"></span>
<details>
<summary>Definition 9 -- Second-Surge Region: the pairs of node-hours held after a surge and time to capacity for the next one, over the two scale-down settings</summary>

**Definition 9** (Second-Surge Region). *Take a nested pair and two k-fold surges, the second starting {% katex() %}T_g{% end %} seconds after the first ends. The second-surge region is the set of pairs {% katex() %}(W, T_2){% end %} that the pod loop's window {% katex() %}S{% end %} and the node loop's unneeded time {% katex() %}U{% end %} can produce. Here {% katex() %}W{% end %} is the node-time held above the base node count during the gap, and {% katex() %}T_2{% end %} is the time until capacity meets the second surge. Its frontier is the least {% katex() %}T_2{% end %} achievable with each {% katex() %}W{% end %}.*

</details>

<span id="prop-10"></span>
<details>
<summary>Proposition 10 -- Headroom by the Clock: nodes left behind cover exactly the rounds placed before the node loop deletes them</summary>

**Proposition 10** (Headroom by the Clock). *Let the pod loop's downscale stabilization window be {% katex() %}S{% end %} and the node loop's unneeded time {% katex() %}U{% end %}, and let the second surge start {% katex() %}T_g{% end %} seconds after the first ends. If {% katex() %}T_g < S{% end %}, the first surge's pods are still running and capacity meets the second surge at once. Otherwise let*

{% katex(block=true) %}
c(T_g) = \#\{\, j \in \{0, \dots, R-1\} : T_g + j\,\tau_{\text{pod}} < S + U \,\}
{% end %}

*be the rounds whose pods are placed before the emptied nodes are deleted. Then, scan and sync latencies left out,*

{% katex(block=true) %}
T_2 = R\,\tau_{\text{pod}} + \big(R - c(T_g)\big)\,\tau_{\text{node}}
{% end %}

*provided the running pods are packed onto as few nodes as possible, the emptied nodes go at once, and the first surge's last node was added more than ten minutes before {% katex() %}S + U{% end %}.*

*Proof.* At {% katex() %}S{% end %} the pod loop returns to the replica count the base load justifies, {% katex() %}n_0{% end %}. The second surge therefore starts from the same count as the first and needs the same {% katex() %}R{% end %} rounds, placed one pod dead time apart. A round placed before {% katex() %}S + U{% end %} finds the first surge's nodes, which held more than the second surge needs, and its pods start at once. At {% katex() %}S + U{% end %} every node with no pod on it goes, and from the first round placed after that every round's pods are unschedulable. The first {% katex() %}c(T_g){% end %} rounds are therefore covered and the rest are nested, and Proposition 9 with {% katex() %}c = c(T_g){% end %} gives the time.

</details>

{{ layer(n=1, type="Bound", id="scheduler-scoring") }}Which nodes the second surge's first pods land on depends on how the scheduler scores nodes, and the default spreads. Kubernetes offers bin-packing strategies, one of which "scores the nodes based on the utilization of resources, favoring the ones with higher allocation"{{ cite(ref="4", title="The Kubernetes Authors (2026) -- Kubernetes documentation: autoscaling, scheduling and metrics, kubernetes.io") }}. A scheduler that sets no strategy uses the opposite one, which "favors nodes with fewer requested resources"{{ cite(ref="10", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. Karpenter's documentation names the conflict: the default "*spreads* pods to maximize the free resources left on each node", the opposite of what Karpenter wants, and it recommends the packing strategy instead{{ cite(ref="5", title="Karpenter Authors (2026) -- Karpenter documentation: Scheduling, Disruption and Settings") }}.

{{ layer(n=2, type="Fit", id="packing-is-a-profile") }}Proposition 10 is therefore the model of a bin-packing profile: packing is the limit that the most-allocated scoring strategy scores toward, though the scheduler's other scoring plugins weigh in too. The default spreads instead. Spreading leaves fewer nodes empty, and empty nodes are the ones the node autoscaler removes in bulk. A node holding one pod is still below the utilization threshold, though, the share of a node's capacity its pods request under which the node autoscaler calls the node unneeded, 50% by default. The node autoscaler removes such nodes one at a time by moving their pods elsewhere, which restarts pods the surge is waiting for. Which effect wins under the default depends on how fast those drains run, and for that profile the direction is not claimed.

{{ layer(n=3, type="Estimate", id="second-surge-steps") }}The first surge leaves more behind than it needed.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="second-surge-steps-full") }}It counts as met at 240 pods, when the ready pods' limits cover the demand. It lasts long enough for the pod loop to reach its 50% target, 480 pods on 60 nodes. When it ends, the 16 base pods stay on their two nodes and 58 nodes are spare. With the default windows of 300 and 600 seconds, a second thirtyfold surge within 630 seconds of the first meets ample nodes and takes at most 360 seconds. Later gaps cost one node wait more per step, up to the cold cluster's 1,200 seconds from 900 seconds on. The steps fall where the arithmetic puts them, at {% katex() %}S + U - j\,\tau_{\text{pod}}{% end %}, and the simulation with instant deletion matches the closed form to within 15 seconds away from a threshold. The documented bulk of ten nodes per scan moves each step later by up to a minute.

</details>

<div style="margin:1.5em 0;">
<canvas id="chart-second-surge" role="img" aria-label="Time until capacity meets a second 30x surge, against the gap after the first, with the default 300-second pod stabilization and 600-second node unneeded time. Closed form: 0 s: 0 s, 150 s: 0 s, 280 s: 0 s, 300 s: 360 s, 450 s: 360 s, 600 s: 360 s, 630 s: 570 s, 640 s: 570 s, 660 s: 570 s, 675 s: 570 s, 720 s: 780 s, 765 s: 780 s, 810 s: 990 s, 855 s: 990 s, 900 s: 1200 s, 945 s: 1200 s, 1200 s: 1200 s. Simulated with instant deletion: 0 s: 0 s, 150 s: 0 s, 280 s: 0 s, 300 s: 360 s, 450 s: 360 s, 600 s: 360 s, 630 s: 570 s, 640 s: 580 s, 660 s: 570 s, 675 s: 575 s, 720 s: 780 s, 765 s: 795 s, 810 s: 990 s, 855 s: 1005 s, 900 s: 1200 s, 945 s: 1215 s, 1200 s: 1200 s. With the documented bulk of 10 nodes per scan: 0 s: 0 s, 150 s: 0 s, 280 s: 0 s, 300 s: 360 s, 450 s: 360 s, 600 s: 360 s, 630 s: 360 s, 640 s: 365 s, 660 s: 570 s, 675 s: 575 s, 720 s: 570 s, 765 s: 795 s, 810 s: 780 s, 855 s: 1005 s, 900 s: 990 s, 945 s: 1215 s, 1200 s: 1200 s. Node-hours held in the gap: 0 s: 0.0, 150 s: 2.4, 280 s: 4.5, 300 s: 4.8, 450 s: 7.2, 600 s: 9.7, 630 s: 10.2, 640 s: 10.3, 660 s: 10.6, 675 s: 10.9, 720 s: 11.6, 765 s: 12.3, 810 s: 13.1, 855 s: 13.8, 900 s: 14.4, 945 s: 14.4, 1200 s: 14.4." style="width:100%;height:340px;display:block;"></canvas>
<figcaption>Leftover capacity helps only while it lasts. Time until capacity meets a second 30x surge (red, left axis: the closed form as steps, the simulation with instant deletion as points) and the node-hours held in the gap (gray dashed, right axis). While the first surge's pods are still up, the second costs nothing. After that, each round the leftover nodes no longer cover adds a 210-second node wait, while the node-hours keep rising. Open blue points: the documented bulk deletion, which only shifts the steps.</figcaption>
<script>
(function(){var S={"id":"chart-second-surge","h":340,"ml":[44,52],"mr":[40,56],"mt":24,"mb":42,"els":[{"t":"vline","x":300,"c":"g","dash":true},{"t":"vline","x":900,"c":"g","dash":true},{"t":"txt","x":300,"y":1400,"s":"pods removed","n":"pods go","al":"left","bl":"top","dx":4,"dy":4,"c":"g"},{"t":"txt","x":300,"y":1400,"s":"pods still up: 0 s","n":"up: 0 s","al":"right","bl":"top","dx":-4,"dy":4,"c":"a"},{"t":"txt","x":900,"y":1400,"s":"nodes deleted","n":"nodes go","al":"left","bl":"top","dx":4,"dy":4,"c":"g"},{"t":"line","pts":[[0.0,0.0],[300.0,0.0]],"c":"a","w":2},{"t":"line","pts":[[300.0,360.0],[630.0,360.0]],"c":"a","w":2},{"t":"line","pts":[[630.0,570.0],[720.0,570.0]],"c":"a","w":2},{"t":"line","pts":[[720.0,780.0],[810.0,780.0]],"c":"a","w":2},{"t":"line","pts":[[810.0,990.0],[900.0,990.0]],"c":"a","w":2},{"t":"line","pts":[[900.0,1200.0],[1250,1200.0]],"c":"a","w":2},{"t":"line","pts":[[0.0,0.0],[150.0,2.4],[280.0,4.5],[300.0,4.8],[450.0,7.2],[600.0,9.7],[630.0,10.2],[640.0,10.3],[660.0,10.6],[675.0,10.9],[720.0,11.6],[765.0,12.3],[810.0,13.1],[855.0,13.8],[900.0,14.4],[945.0,14.4],[1200.0,14.4],[1250,14.4]],"c":"g","w":1.5,"dash":true,"ax":"R"},{"t":"pt","x":0.0,"y":0.0,"r":3.5,"c":"a"},{"t":"pt","x":150.0,"y":0.0,"r":3.5,"c":"a"},{"t":"pt","x":280.0,"y":0.0,"r":3.5,"c":"a"},{"t":"pt","x":300.0,"y":360.0,"r":3.5,"c":"a"},{"t":"pt","x":450.0,"y":360.0,"r":3.5,"c":"a"},{"t":"pt","x":600.0,"y":360.0,"r":3.5,"c":"a"},{"t":"pt","x":630.0,"y":570.0,"r":3.5,"c":"a"},{"t":"pt","x":630.0,"y":360.0,"r":4.5,"c":"b","open":true},{"t":"pt","x":640.0,"y":580.0,"r":3.5,"c":"a"},{"t":"pt","x":640.0,"y":365.0,"r":4.5,"c":"b","open":true},{"t":"pt","x":660.0,"y":570.0,"r":3.5,"c":"a"},{"t":"pt","x":675.0,"y":575.0,"r":3.5,"c":"a"},{"t":"pt","x":720.0,"y":780.0,"r":3.5,"c":"a"},{"t":"pt","x":720.0,"y":570.0,"r":4.5,"c":"b","open":true},{"t":"pt","x":765.0,"y":795.0,"r":3.5,"c":"a"},{"t":"pt","x":810.0,"y":990.0,"r":3.5,"c":"a"},{"t":"pt","x":810.0,"y":780.0,"r":4.5,"c":"b","open":true},{"t":"pt","x":855.0,"y":1005.0,"r":3.5,"c":"a"},{"t":"pt","x":900.0,"y":1200.0,"r":3.5,"c":"a"},{"t":"pt","x":900.0,"y":990.0,"r":4.5,"c":"b","open":true},{"t":"pt","x":945.0,"y":1215.0,"r":3.5,"c":"a"},{"t":"pt","x":1200.0,"y":1200.0,"r":3.5,"c":"a"},{"t":"txt","x":480,"y":360,"s":"nodes still there: 360 s","n":"360 s","al":"center","bl":"top","dy":8,"c":"a","b":true},{"t":"txt","x":1200,"y":1200,"s":"fully nested: 1200 s","n":"nested","al":"right","bl":"bottom","dx":-4,"dy":-8,"c":"a","b":true},{"t":"txt","x":1240,"y":14.4,"s":"held: 14.4 node-hours","n":"","al":"right","bl":"top","dy":6,"c":"g","ax":"R"}],"X":{"lo":0,"hi":1250,"ticks":[[0,"0 s"],[300,"300 s"],[600,"600 s"],[900,"900 s"],[1200,"1200 s"]],"title":"gap between the two surges","ntitle":"gap"},"Y":{"lo":0,"hi":1400,"ticks":[[0,"0 s"],[360,"360 s"],[570,"570 s"],[780,"780 s"],[990,"990 s"],[1200,"1200 s"]],"title":"time until capacity meets the second surge","ntitle":"time to capacity","col":"a"},"R":{"lo":0,"hi":17.5,"ticks":[[0,"0 h"],[5,"5 h"],[10,"10 h"],[15,"15 h"]],"title":"node-hours held in the gap","ntitle":"node-hours","col":"g"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=3, type="Estimate", id="the-ramp-outruns-the-memory") }}The trace at a gap of 660 seconds shows the mechanism, with the documented bulk deletion. The ramp is the second surge's own climb through its rounds.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="the-ramp-outruns-the-memory-full") }}The second surge places its first round at once, its second at 90 seconds and its third at 180. By then the first three rounds hold 112 pods on 14 of the 58 spare nodes, and 44 are empty. Between 230 and 260 seconds the node autoscaler deletes 40 of those, each of them empty when it goes. At 270 seconds the fourth round asks for 128 more pods and finds room for 32, the slots of the four empty nodes left. The other 96 wait for nodes, and the surge takes 570 seconds instead of 360.

</details>

{{ layer(n=2, type="Fit", id="unneeded-judged-now") }}Both controllers followed their rules in that trace. The node autoscaler checks for unneeded nodes only when no scale-up is needed, and none was. Every pod the pod autoscaler had asked for so far had found a slot. The nodes the fourth round needed were empty because the pod autoscaler had not yet asked for them. It had not asked because it learns a surge's size one round at a time. The node loop judges a node unneeded from the pods that exist. The pod loop's next round is not one of them. The node loop's blindness to the final need, which nests the two loops in one surge, is what in the next surge deletes the headroom the ramp was about to use.

{{ layer(n=2, type="Fit", id="memory-must-outlast-the-ramp") }}A memory of {% katex() %}S + U{% end %} therefore pays in full only if it outlasts the gap and the ramp, {% katex() %}T_g + (R-1)\,\tau_{\text{pod}}{% end %}. Remembering the gap alone buys the first rounds, which are the cheap ones. The last round is the one that needs most of the spare nodes, and it is the round a memory that only just covers the gap loses first.

## Remember with Pods

{{ layer(n=1, type="Bound", id="two-places-for-memory") }}The memory has two owners, and they are set in different places. The unneeded time is a flag of the node autoscaler, one value for the cluster{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Cluster Autoscaler FAQ and monitoring proposal") }}. The downscale stabilization window is a field of each pod autoscaler object, and the API bounds it: it "must be greater than or equal to zero and less than or equal to 3600 (one hour)"{{ cite(ref="4", title="The Kubernetes Authors (2026) -- Kubernetes documentation: autoscaling, scheduling and metrics, kubernetes.io") }}. A second flag sits beside the unneeded time: the delay after a scale-up, ten minutes by default, during which no node is removed. Releasing at once, an unneeded time of zero, needs that delay lowered too. Otherwise a surge shorter than ten minutes leaves its nodes standing whatever the unneeded time says.

{{ layer(n=2, type="Fit", id="same-nodes-different-state") }}While the window holds, the surge's pods stay, and so do the nodes under them. After it, the pods go and the nodes stay for the unneeded time. Either way the spare nodes are held, so the node-time is the same. What differs is what a second surge finds: ready pods, or empty nodes on which each round must still place pods and wait a pod's dead time for them.

<span id="prop-11"></span>
<details>
<summary>Proposition 11 -- Remember with Pods: for a fixed memory, moving it from the node loop into the pod loop's window holds the same node-time and never slows the second surge</summary>

**Proposition 11** (Remember with Pods). *Under the conditions of Proposition 10, fix the memory {% katex() %}M = S + U{% end %}. For every gap, the node-time held is {% katex() %}N_s \min(T_g, M){% end %} whatever the split, with {% katex() %}N_s{% end %} the spare nodes the first surge leaves, and the second surge's time does not increase as {% katex() %}S{% end %} grows with {% katex() %}M{% end %} fixed. The split {% katex() %}S = \min(M, 3600){% end %}, {% katex() %}U = M - S{% end %} is therefore at least as good as any other for every gap, and it serves at once every gap the smaller window would have sent through the ramp.*

*Proof.* The spare nodes are full of pods for {% katex() %}S{% end %} seconds and empty for {% katex() %}U{% end %} more. Either way they are held until the second surge or until {% katex() %}M{% end %}, whichever comes first. If {% katex() %}T_g < S{% end %} the second surge is served at once. If {% katex() %}T_g \ge S{% end %}, Proposition 10 counts the covered rounds as {% katex() %}c(T_g) = \#\{\, j < R : T_g + j\,\tau_{\text{pod}} < M \,\}{% end %}, which depends on {% katex() %}M{% end %} alone. Raising {% katex() %}S{% end %} with {% katex() %}M{% end %} fixed therefore changes the time only for gaps that move below {% katex() %}S{% end %}, and for those it falls to zero.

</details>

{{ layer(n=3, type="Estimate", id="pods-against-nodes") }}Take the default memory of 900 seconds and keep it two ways.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="pods-against-nodes-full") }}The defaults keep it as five minutes of pods and ten of nodes. Then a second thirtyfold surge 450 seconds after the first takes 360 seconds. One at 630 or 700 seconds takes 570 (580 in the simulation), and one at 850 seconds takes 990 (1,010).

</details>

{{ layer(n=3, type="Estimate", id="pods-against-nodes-kept") }}Kept as 900 seconds of pods and no unneeded time, every one of those second surges is served at once, whatever the gap within the 900 seconds. The node-hours held are identical in the simulation at every gap: 7.2, 10.2, 11.3 and 13.7. From 900 seconds on both are cold, 1,200 seconds for 14.4 node-hours.

{{ layer(n=2, type="Fit", id="the-ramp-disappears") }}A held pod skips the ramp entirely. The second surge does not have to be sized again one round at a time, because the pods it needs already exist and are ready. The need to outlast the ramp goes with it. A memory kept as pods has only to outlast the gap, while a memory kept as nodes has to outlast the gap and the ramp, as the previous section found. The memory sits better in the fast loop, the one whose state the surge actually uses.

{{ layer(n=2, type="Fit", id="what-pods-cost") }}Pods are not free in every cluster, and the model's cost counts only nodes. In a cluster shared with other workloads, an empty node is capacity the scheduler can give to someone else, and an idle pod is not. A pod may hold a license, connections to a database, or memory the node needs for other pods. A window also delays every scale-down of its workload, after any spike, not only after the surges it was set for. For a workload scaled on its backlog it also changes the loop's stability. [The Delay a Window Demands](@/blog/2026-10-11/index.md) showed that this same window makes such a loop hunt, overshooting and swinging back, unless its standing delay is at least about {% katex() %}e \approx 2.72{% end %} dead times. A long window is safe there only above that delay. Where those costs matter, they enter as a price per pod-second added to the node-time. The comparison of Proposition 11 then tilts back toward nodes by that amount times the spare pods held.

{{ layer(n=2, type="Fit", id="memory-at-the-right-layer") }}The two settings also differ in who sets them. The unneeded time is one value for the cluster, so a team whose surges recur at a known gap cannot change it without changing it for every other team. The window belongs to one workload, so the team that knows its gaps can set its own memory. The documented defaults put ten of the fifteen minutes in the setting nobody owns alone, and five in the one each workload owns.

## When the Gap Is Known

{{ layer(n=2, type="Fit", id="known-gap-intro") }}The memory costs node-hours, and what it buys depends on when the next surge comes. Start with a gap that is known, as a batch window or a scheduled job makes it. Kept as pods, the choice is plain: hold the pods through the gap, or release them at once. Kept as the defaults keep it, five minutes of pods and the rest as empty nodes, the ramp makes it less plain.

<span id="cor-1"></span>
<details>
<summary>Corollary 1 -- Hold All or Nothing: for a known gap, every unneeded time between releasing at once and holding through the ramp is dominated</summary>

**Corollary 1** (Hold All or Nothing). *Under the conditions of Proposition 10, let the gap {% katex() %}T_g \ge S{% end %} be known, and let {% katex() %}N_s{% end %} be the spare nodes the first surge leaves. Then {% katex() %}W = N_s \min(S + U, T_g){% end %}. The frontier of the second-surge region has at most two points: {% katex() %}U = 0{% end %}, which holds {% katex() %}N_s S{% end %} and gives {% katex() %}R(\tau_{\text{pod}} + \tau_{\text{node}}){% end %}, and any {% katex() %}U > T_g - S + (R-1)\,\tau_{\text{pod}}{% end %}, which holds {% katex() %}N_s T_g{% end %} and gives {% katex() %}R\,\tau_{\text{pod}}{% end %}.*

*Proof.* If {% katex() %}S + U \le T_g{% end %} the nodes are gone before the surge, so {% katex() %}c = 0{% end %} and {% katex() %}T_2{% end %} is the cold time, at a cost of {% katex() %}N_s(S + U){% end %}, no less than {% katex() %}U = 0{% end %} pays. If {% katex() %}S + U > T_g{% end %} the nodes are held through the whole gap, so the cost is {% katex() %}N_s T_g{% end %} whatever {% katex() %}U{% end %} is. The time {% katex() %}T_2{% end %} falls with {% katex() %}c(T_g){% end %}, which reaches its largest value, {% katex() %}R{% end %}, once {% katex() %}U{% end %} exceeds {% katex() %}T_g - S + (R-1)\,\tau_{\text{pod}}{% end %}.

</details>

{{ layer(n=3, type="Estimate", id="unneeded-sweep") }}Take a known gap of 1,200 seconds in the specimen. Releasing at once holds 4.75 node-hours in the simulation, close to the 4.83 of the 58 spare nodes held for the pod loop's five minutes, and the second surge takes 1,200 seconds. Unneeded times from 60 to 900 seconds hold 5.72 to 19.25 node-hours and the surge still takes 1,200.

{{ layer(n=3, type="Estimate", id="unneeded-sweep-held") }}From 1,000 to 1,170 seconds the nodes are held through the gap, 19.33 node-hours, and the surge takes 780 or 570. From 1,200 seconds on, past the 1,170 the corollary names, it takes 360 for the same 19.33. Of the eleven settings run, the two the corollary names are the only ones no other setting beats.

<div style="margin:1.5em 0;">
<canvas id="chart-unneeded" role="img" aria-label="Node-hours held against time until capacity meets a second 30x surge 1200 seconds after the first, one point per unneeded time. 0 s: 4.75 node-hours, 1200 s; 60 s: 5.72 node-hours, 1200 s; 300 s: 9.59 node-hours, 1200 s; 600 s: 14.42 node-hours, 1200 s; 900 s: 19.25 node-hours, 1200 s; 1000 s: 19.33 node-hours, 780 s; 1080 s: 19.33 node-hours, 780 s; 1140 s: 19.33 node-hours, 570 s; 1170 s: 19.33 node-hours, 570 s; 1200 s: 19.33 node-hours, 360 s; 1800 s: 19.33 node-hours, 360 s. Only releasing at once and holding through the gap are efficient." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Hold through the gap or release at once. Each point is one setting of the node loop's unneeded time, for a second surge 1200 seconds after the first. Holding nodes past the pod loop's window costs node-hours; it pays only once it covers the whole ramp. Every setting in between costs more than releasing at once without being faster, or as much as holding through the gap while slower. The two solid points are the frontier.</figcaption>
<script>
(function(){var S={"id":"chart-unneeded","h":320,"ml":[44,52],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"pt","x":4.75,"y":1200.0,"r":4.5,"c":"b","open":false},{"t":"pt","x":5.72,"y":1200.0,"r":3.5,"c":"a","open":true},{"t":"pt","x":9.59,"y":1200.0,"r":3.5,"c":"a","open":true},{"t":"pt","x":14.42,"y":1200.0,"r":3.5,"c":"a","open":true},{"t":"pt","x":19.25,"y":1200.0,"r":3.5,"c":"a","open":true},{"t":"pt","x":19.33,"y":780.0,"r":3.5,"c":"a","open":true},{"t":"pt","x":19.33,"y":780.0,"r":3.5,"c":"a","open":true},{"t":"pt","x":19.33,"y":570.0,"r":3.5,"c":"a","open":true},{"t":"pt","x":19.33,"y":570.0,"r":3.5,"c":"a","open":true},{"t":"pt","x":19.33,"y":360.0,"r":4.5,"c":"b","open":false},{"t":"pt","x":19.33,"y":360.0,"r":4.5,"c":"b","open":false},{"t":"txt","x":4.75,"y":1200.0,"s":"release at once: 4.75 h, 1200 s","n":"release","al":"left","bl":"top","dx":6,"dy":8,"c":"b","b":true},{"t":"txt","x":19.33,"y":360.0,"s":"hold through the gap: 19.33 h, 360 s","n":"hold","al":"right","bl":"top","dx":-8,"dy":8,"c":"b","b":true},{"t":"txt","x":12,"y":1200,"s":"unneeded 60 to 900 s: more hours, no gain","n":"dominated","al":"center","bl":"bottom","dy":-10,"c":"a"},{"t":"txt","x":19.33,"y":675,"s":"1000 to 1170 s: same hours, slower","n":"dominated","al":"right","bl":"middle","dx":-10,"c":"a"}],"X":{"lo":3,"hi":21,"ticks":[[5,"5 h"],[10,"10 h"],[15,"15 h"],[20,"20 h"]],"title":"node-hours held in a 1200-second gap","ntitle":"node-hours"},"Y":{"lo":200,"hi":1400,"ticks":[[360,"360 s"],[570,"570 s"],[780,"780 s"],[1200,"1200 s"]],"title":"time until capacity meets the second surge","ntitle":"time to capacity"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="the-default-is-a-bet") }}The documented default of ten minutes sits between the two efficient points for most gaps. In the specimen it is efficient only for second surges that start within 630 seconds of the first ending, where it covers every round. For gaps from 630 to 900 seconds it holds the nodes through the whole gap and loses the last rounds anyway. Beyond 900 seconds it holds 14.4 node-hours that buy nothing. A team that knows its surges recur at a fixed gap, as a batch window or a scheduled job does, has a two-way choice to make. The default makes neither choice.

## When the Gap Is Unknown

{{ layer(n=2, type="Fit", id="unknown-gaps") }}When the gap is not known, every memory is a bet that the next surge starts before the memory ends. A memory kept as nodes also has to outlast the ramp, so for it the bet is on {% katex() %}S + U - (R-1)\,\tau_{\text{pod}}{% end %}. A memory a round short of that pays for the whole gap and saves only the cheap rounds. Choosing the bet needs two things the known-gap case did not. One is a model of when the next surge comes, or the decision to use none. The other is a price for being short of capacity, in the same unit as the nodes held.

<span id="def-10"></span>
<details>
<summary>Definition 10 -- Exchange Rate: the node-seconds a team would pay to bring capacity one second sooner, which turns the second-surge region into one cost</summary>

**Definition 10** (Exchange Rate). *For the second-surge region of Definition 9, an exchange rate {% katex() %}\nu{% end %} is the number of node-seconds a team would pay to shorten the second surge's time to capacity by one second. The cost of a setting is {% katex() %}J = W + \nu\,T_2{% end %}. A setting that minimizes {% katex() %}J{% end %} for some {% katex() %}\nu{% end %} lies on the frontier of the region, and {% katex() %}\nu{% end %} is the slope of a straight line that touches the region there without cutting into it.*

</details>

{{ layer(n=2, type="Fit", id="why-a-rate") }}The rate is the team's to choose, and the results below hold for every value of it. It is the price of the region's two axes against each other: a node held for a second against a second of serving a surge short. Stating it does not make it known. It makes visible which rate a given setting implicitly assumes, and that turns out to be the more useful reading.

<span id="prop-12"></span>
<details>
<summary>Proposition 12 -- Release or Hold: with memoryless gaps before a repeat of the same surge, the cheapest unneeded time is zero or forever, never between</summary>

**Proposition 12** (Release or Hold). *Under the conditions of Proposition 10, let the gap be exponential with mean {% katex() %}\mu{% end %} and independent of the setting. Then*

{% katex(block=true) %}
\mathbb{E}[W] = N_s\,\mu\left(1 - e^{-(S+U)/\mu}\right), \qquad \mathbb{E}[T_2] = e^{-S/\mu} R\,\tau_{\text{pod}} + \tau_{\text{node}} \sum_{j=0}^{R-1} e^{-\max(S,\; S+U-j\tau_{\text{pod}})/\mu}
{% end %}

*and for every exchange rate the expected cost is least at {% katex() %}U = 0{% end %} or as {% katex() %}U \to \infty{% end %}, and no finite positive {% katex() %}U{% end %} is strictly cheaper than both. Holding until the next surge is cheaper than releasing at once iff*

{% katex(block=true) %}
N_s\,\mu < \nu\,R\,\tau_{\text{node}}
{% end %}

*Proof.* The node-time held is {% katex() %}N_s \min(T_g, S+U){% end %}, whose mean is the first expression. By Proposition 10 the second surge pays {% katex() %}R\,\tau_{\text{pod}}{% end %} once the gap passes {% katex() %}S{% end %}, and one node wait for each round {% katex() %}j{% end %} that lands after deletion, which happens when {% katex() %}T_g \ge \max(S, S+U-j\tau_{\text{pod}}){% end %}; the second expression is the mean of that count. Write {% katex() %}M = S + U{% end %}. Differentiating,*

{% katex(block=true) %}
\frac{d\,\mathbb{E}[J]}{dM} = e^{-M/\mu}\left[N_s - \frac{\nu\,\tau_{\text{node}}}{\mu} \sum_{j \in A(M)} e^{j\tau_{\text{pod}}/\mu}\right], \qquad A(M) = \{\, j < R : M - j\tau_{\text{pod}} > S \,\}
{% end %}

*The set {% katex() %}A(M){% end %} only grows with {% katex() %}M{% end %}, so the bracket only falls. The expected cost therefore rises and then falls, or does only one of the two, and its least value is at an end of the range. At {% katex() %}U = 0{% end %} every term of the sum is {% katex() %}e^{-S/\mu}{% end %}; as {% katex() %}U \to \infty{% end %} the held time tends to {% katex() %}N_s\,\mu{% end %} and every node wait vanishes. The two ends differ by {% katex() %}e^{-S/\mu}(\nu R\,\tau_{\text{node}} - N_s\,\mu){% end %}.*

</details>

> **Physical translation.** A shop expects its next rush at a random moment, as likely in the coming minute whether the shop has been quiet for one minute or for an hour. Keeping extra staff on for one more minute then buys the same chance of catching the rush at every minute. If the first minute was worth paying for, so is every later one, and if it was not, none is. A rule that keeps staff for exactly ten minutes and then sends them home is paying for a guess that the minutes after the tenth are worth less, and for a rush that comes at random they are not.

{{ layer(n=2, type="Fit", id="memoryless-reading") }}The mechanism is memorylessness, and the question is older than autoscaling: power management met it first. Suppose the chance that the surge comes in the next minute does not depend on how long the quiet has lasted. Then holding one more minute is worth the same at every minute, so a hold worth starting is worth continuing. The ramp bends the cost only in its first {% katex() %}(R-1)\,\tau_{\text{pod}}{% end %} seconds, while the memory is buying the cheap rounds before the expensive one. That bend is the rise before the fall. The switch condition has a plain reading: hold if the spare nodes held through an average gap cost less than every round's node wait.

{{ layer(n=3, type="Estimate", id="memoryless-specimen") }}In the specimen, with 58 spare nodes and a mean gap of 600 seconds, holding forever wins for any exchange rate above 41.4 node-seconds per second.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="memoryless-specimen-full") }}It holds 9.67 node-hours on average and serves the second surge in 218 seconds, against 3.80 and 728 for releasing at once, and the ten-minute default sits between. The switch moves with the mean gap, to 124.3 at 1,800 seconds and 497.1 at 7,200. Simulation over 200 gaps agrees with the closed form to within 0.2 node-hours, with times 7 to 26 seconds longer from the sync and scan latency it leaves out.

</details>

<div style="margin:1.5em 0;">
<canvas id="chart-memoryless" role="img" aria-label="Expected node-hours held against expected time to capacity for a second 30x surge, gaps exponential, one point per unneeded time. mean gap 600 s: unneeded 0 s 3.80 node-hours 727.8 s; unneeded 300 s 6.11 node-hours 610.8 s; unneeded 600 s 7.51 node-hours 456.4 s; unneeded 900 s 8.36 node-hours 362.7 s; unneeded 1200 s 8.87 node-hours 305.9 s; unneeded 1800 s 9.37 node-hours 250.6 s; unneeded 3600 s 9.65 node-hours 220.0 s; unneeded forever s 9.67 node-hours 218.4 s. mean gap 1800 s: unneeded 0 s 4.45 node-hours 1015.8 s; unneeded 300 s 8.22 node-hours 954.5 s; unneeded 600 s 11.41 node-hours 854.8 s; unneeded 900 s 14.11 node-hours 770.3 s; unneeded 1200 s 16.40 node-hours 698.8 s; unneeded 1800 s 19.97 node-hours 587.1 s; unneeded 3600 s 25.68 node-hours 408.6 s; unneeded forever s 29.00 node-hours 304.7 s. Dashed lines join releasing at once to holding forever; every intermediate point lies above them." style="width:100%;height:330px;display:block;"></canvas>
<figcaption>No middle setting is ever the cheapest. Each line traces the unneeded time from 0 to forever for memoryless gaps with a mean of 600 or 1,800 seconds. Every intermediate setting, the 600-second default marked, lies above the dashed line joining the two ends, so no exchange rate between node-hours and seconds makes it the cheapest. The cheapest setting is one end or the other.</figcaption>
<script>
(function(){var S={"id":"chart-memoryless","h":330,"ml":[44,52],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[3.8,727.8],[9.67,218.4]],"c":"g","w":1,"dash":true},{"t":"line","pts":[[3.8,727.8],[6.11,610.8],[7.51,456.4],[8.36,362.7],[8.87,305.9],[9.37,250.6],[9.65,220.0],[9.67,218.4]],"c":"b","w":2,"mk":3},{"t":"pt","x":7.51,"y":456.4,"r":6.5,"c":"b","open":true},{"t":"txt","x":7.51,"y":456.4,"s":"600 s default","n":"600 s","al":"left","bl":"bottom","dx":8,"dy":-4,"c":"b"},{"t":"txt","x":9.67,"y":218.4,"s":"mean gap 600 s: hold forever","n":"600 s gap","al":"left","bl":"top","dx":6,"dy":10,"c":"b","b":true},{"t":"line","pts":[[4.45,1015.8],[29.0,304.7]],"c":"g","w":1,"dash":true},{"t":"line","pts":[[4.45,1015.8],[8.22,954.5],[11.41,854.8],[14.11,770.3],[16.4,698.8],[19.97,587.1],[25.68,408.6],[29.0,304.7]],"c":"a","w":2,"mk":3},{"t":"pt","x":11.41,"y":854.8,"r":6.5,"c":"a","open":true},{"t":"txt","x":11.41,"y":854.8,"s":"600 s default","n":"600 s","al":"left","bl":"bottom","dx":8,"dy":-4,"c":"a"},{"t":"txt","x":29.0,"y":304.7,"s":"mean gap 1800 s: hold forever","n":"1800 s gap","al":"right","bl":"top","dx":-2,"dy":10,"c":"a","b":true},{"t":"txt","x":4.4,"y":1015.8,"s":"release at once","n":"release","al":"left","bl":"bottom","dx":8,"dy":-8,"c":"a"}],"X":{"lo":0,"hi":32,"ticks":[[0,"0 h"],[5,"5 h"],[10,"10 h"],[15,"15 h"],[20,"20 h"],[25,"25 h"],[30,"30 h"]],"title":"expected node-hours held between surges","ntitle":"node-hours"},"Y":{"lo":0,"hi":1200,"ticks":[[0,"0 s"],[300,"300 s"],[600,"600 s"],[900,"900 s"],[1200,"1200 s"]],"title":"expected time until capacity meets the second surge","ntitle":"expected time"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="real-gaps-are-not-memoryless") }}Real gaps are rarely memoryless. A daily cycle makes the next surge more likely as the hour approaches. A burst of retries makes it less likely the longer the quiet lasts. Either shape can make a finite hold the cheapest, and computing it needs the distribution of the cluster's own gaps. What the proposition settles is the default's justification. A fixed ten minutes cannot be the answer for gaps without memory, and nothing in the documentation says the gaps it was set for have one.

{{ layer(n=2, type="Fit", id="pods-under-memoryless") }}Proposition 12 holds the pod window at its default and varies only the node loop's time. Moving the memory into the window, as Proposition 11 recommends, changes the answer, because the window has a documented cap of an hour.

<span id="prop-13"></span>
<details>
<summary>Proposition 13 -- Three Settings: with memoryless gaps and the documented cap, the cheapest memory is none, an hour of pods, or an hour of pods and nodes kept until the next surge</summary>

**Proposition 13** (Three Settings). *Under the conditions of Proposition 10, let the gap be exponential with mean {% katex() %}\mu{% end %}, keep any memory as Proposition 11 splits it, and write {% katex() %}C = R(\tau_{\text{pod}} + \tau_{\text{node}}){% end %} for the cold time. Then the expected cost is least at one of three settings:*

- *release at once, {% katex() %}S = U = 0{% end %}, when {% katex() %}\nu < N_s\,\mu / C{% end %};*
- *an hour of pods and no unneeded time, when {% katex() %}N_s\,\mu / C \le \nu < N_s\,\mu / (R\,\tau_{\text{node}}){% end %};*
- *an hour of pods and nodes kept until the next surge, when {% katex() %}\nu \ge N_s\,\mu / (R\,\tau_{\text{node}}){% end %}.*

*Proof.* For {% katex() %}M \le 3600{% end %} the memory is all pods, so with {% katex() %}x = e^{-M/\mu}{% end %} the expected node-time is {% katex() %}N_s\,\mu\,(1 - x){% end %} and the expected time is {% katex() %}C x{% end %}. The cost is linear in {% katex() %}x{% end %}, so it is monotone in {% katex() %}M{% end %}, falling iff {% katex() %}N_s\,\mu < \nu C{% end %}. For {% katex() %}M \ge 3600{% end %} the window is at its cap, and Proposition 12 with {% katex() %}S = 3600{% end %} puts the least cost at {% katex() %}U = 0{% end %} or {% katex() %}U \to \infty{% end %}, the second iff {% katex() %}N_s\,\mu < \nu R\,\tau_{\text{node}}{% end %}. Since {% katex() %}R\,\tau_{\text{node}} < C{% end %}, the three conditions partition the rates in the order given.

</details>

{{ layer(n=3, type="Estimate", id="three-settings-specimen") }}Take a mean gap of 600 seconds. Each of the three settings is the cheapest over one range of the exchange rate, and the range moves with the mean gap.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="three-settings-specimen-full") }}Releasing at once is cheapest below 29.0 node-seconds per second, an hour of pods from there to 41.4, and nodes kept as well above that. The switches move with the mean gap, to 87.0 and 124.3 at 1,800 seconds. The form of the memory matters as much as its length. At the default's 11.41 node-hours and a mean gap of 1,800 seconds, the same memory serves the second surge in 855 seconds as nodes and in 728 as pods.

</details>

<div style="margin:1.5em 0;">
<canvas id="chart-pod-memory" role="img" aria-label="Expected node-hours held against expected time to capacity for a second 30x surge, gaps exponential with a mean of 1800 s. Memory kept as nodes after the default 300-second pod window: unneeded 0 s 4.45 node-hours 1015.8 s; unneeded 300 s 8.22 node-hours 954.5 s; unneeded 600 s 11.41 node-hours 854.8 s; unneeded 900 s 14.11 node-hours 770.3 s; unneeded 1200 s 16.40 node-hours 698.8 s; unneeded 1800 s 19.97 node-hours 587.1 s; unneeded 3600 s 25.68 node-hours 408.6 s; unneeded forever s 29.00 node-hours 304.7 s. Memory kept as pods first, up to the 3600-second cap, then as nodes: stabilization 0 s unneeded 0 s 0.00 node-hours 1200.0 s; stabilization 300 s unneeded 0 s 4.45 node-hours 1015.8 s; stabilization 600 s unneeded 0 s 8.22 node-hours 859.8 s; stabilization 900 s unneeded 0 s 11.41 node-hours 727.8 s; stabilization 1500 s unneeded 0 s 16.40 node-hours 521.5 s; stabilization 3600 s unneeded 0 s 25.08 node-hours 162.4 s; stabilization 3600 s unneeded 600 s 26.19 node-hours 136.7 s; stabilization 3600 s unneeded 3600 s 28.47 node-hours 65.3 s; stabilization 3600 s unneeded forever s 29.00 node-hours 48.7 s." style="width:100%;height:330px;display:block;"></canvas>
<figcaption>The same memory is faster kept as pods. Two ways to keep the same memory after a surge, for gaps with a mean of 1,800 seconds. Red keeps it as empty nodes behind the default five-minute pod window; blue keeps it as pods first, up to the one-hour cap on the window, and as nodes after that. At every amount of node-hours blue is faster: the default's 11.41 node-hours buy 855 seconds as nodes and 728 as pods.</figcaption>
<script>
(function(){var S={"id":"chart-pod-memory","h":330,"ml":[44,52],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[4.45,1015.8],[8.22,954.5],[11.41,854.8],[14.11,770.3],[16.4,698.8],[19.97,587.1],[25.68,408.6],[29.0,304.7]],"c":"a","w":2,"mk":3},{"t":"line","pts":[[0.0,1200.0],[4.45,1015.8],[8.22,859.8],[11.41,727.8],[16.4,521.5],[25.08,162.4],[26.19,136.7],[28.47,65.3],[29.0,48.7]],"c":"b","w":2,"mk":3},{"t":"pt","x":11.41,"y":854.8,"r":6.5,"c":"a","open":true},{"t":"pt","x":11.41,"y":727.8,"r":6.5,"c":"b","open":true},{"t":"txt","x":11.41,"y":854.8,"s":"default, 300 s pods + 600 s nodes: 855 s","n":"default: 855 s","al":"left","bl":"bottom","dx":8,"dy":-6,"c":"a","b":true},{"t":"txt","x":11.41,"y":727.8,"s":"900 s of pods, same hours: 728 s","n":"pods: 728 s","al":"right","bl":"top","dx":-8,"dy":6,"c":"b","b":true},{"t":"txt","x":25.08,"y":162.4,"s":"window cap, 3600 s","n":"cap","al":"right","bl":"top","dx":-6,"dy":8,"c":"b"},{"t":"txt","x":0,"y":1200,"s":"release at once","n":"","al":"left","bl":"bottom","dx":6,"dy":-6,"c":"b"}],"X":{"lo":0,"hi":32,"ticks":[[0,"0 h"],[5,"5 h"],[10,"10 h"],[15,"15 h"],[20,"20 h"],[25,"25 h"],[30,"30 h"]],"title":"expected node-hours held between surges, mean gap 1800 s","ntitle":"node-hours"},"Y":{"lo":0,"hi":1300,"ticks":[[0,"0 s"],[300,"300 s"],[600,"600 s"],[900,"900 s"],[1200,"1200 s"]],"title":"expected time until capacity meets the second surge","ntitle":"expected time"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=1, type="Bound", id="rent-or-buy") }}Without any model of the gap, the question has a classical shape. Karlin and three coauthors analyzed it for caches that must decide when to stop paying for a copy of shared data{{ cite(ref="11", title="Karlin, A.R., Manasse, M.S., Rudolph, L. & Sleator, D.D. (1988) -- Competitive Snoopy Caching, Algorithmica 3, 79-119") }}. The problem is better known as ski rental, and the name states the rule: rent until the rent paid equals the price of buying, then buy. Against every possible sequence of events, that rule pays at most twice what a player who knew the future would pay. Holding capacity after a surge is the rent, and a surge served short is the price of buying, paid in node waits.

<span id="cor-2"></span>
<details>
<summary>Corollary 2 -- Plain Rent or Buy: with the memory kept as pods, holding them for the break-even time costs at most twice what knowing the gap would, with no condition on the ramp</summary>

**Corollary 2** (Plain Rent or Buy). *Keep the memory as pods, with {% katex() %}U = 0{% end %} and {% katex() %}S_{\text{be}} = \nu C / N_s \le 3600{% end %}. For every gap the cost is at most twice the hindsight cost. Here the hindsight cost is the better of releasing at once and holding pods through the gap, chosen knowing the gap.*

*Proof.* With the memory kept as pods the second surge's time is zero inside the window and the cold time {% katex() %}C{% end %} past it. This is the rent-or-buy problem cited above with a rent of {% katex() %}N_s{% end %} per second and a price of {% katex() %}\nu C{% end %}: below {% katex() %}S_{\text{be}}{% end %} both costs are {% katex() %}N_s T_g{% end %}, and at or past it the cost is {% katex() %}2\nu C{% end %} against at least {% katex() %}\nu C{% end %}.

</details>

{{ layer(n=3, type="Estimate", id="pod-break-even-specimen") }}In the specimen the break-even window is 83 seconds at an exchange rate of 4, 331 at 16, 857 at 41.4, 1,324 at 64 and 3,310 at 160. The worst ratio at each is exactly 2.000, reached when the second surge comes the moment the window ends. The cap binds from a rate of 174.0, where the break-even window would pass an hour.

{{ layer(n=2, type="Fit", id="default-split-rental") }}For the split the defaults use, five minutes of pods and the rest as empty nodes, the same rule needs the ramp.

<span id="prop-14"></span>
<details>
<summary>Proposition 14 -- Break-Even Holding: with the default split, holding the nodes for the break-even time costs less than twice what knowing the gap would, whatever the gap</summary>

**Proposition 14** (Break-Even Holding). *Under the conditions of Proposition 10, set the unneeded time to*

{% katex(block=true) %}
U_{\text{be}} = \frac{\nu\,R\,\tau_{\text{node}}}{N_s}
{% end %}

*If {% katex() %}S \ge (R-1)\,\tau_{\text{pod}}{% end %}, then for every gap {% katex() %}T_g{% end %} the cost {% katex() %}N_s \min(T_g, S+U_{\text{be}}) + \nu\,T_2{% end %} is less than twice the cost of the better of Corollary 1's two settings chosen knowing {% katex() %}T_g{% end %}.*

*Proof.* Below {% katex() %}S{% end %} both costs are {% katex() %}N_s T_g{% end %}. Write {% katex() %}M = S + U_{\text{be}}{% end %}, so that {% katex() %}N_s U_{\text{be}} = \nu R\,\tau_{\text{node}}{% end %}, and let {% katex() %}J^\ast(T_g){% end %} be the hindsight cost, {% katex() %}\nu R\,\tau_{\text{pod}} + \min(N_s S + \nu R\,\tau_{\text{node}},\; N_s T_g){% end %}. If {% katex() %}T_g + (R-1)\tau_{\text{pod}} < M{% end %}, every round is covered and the cost is {% katex() %}N_s T_g + \nu R\,\tau_{\text{pod}}{% end %}, which is {% katex() %}J^\ast(T_g){% end %} because {% katex() %}T_g < M{% end %}. If {% katex() %}M - (R-1)\tau_{\text{pod}} \le T_g < M{% end %}, at least the first round is covered, so the cost is less than {% katex() %}N_s T_g + \nu R\,\tau_{\text{pod}} + N_s U_{\text{be}}{% end %} against {% katex() %}J^\ast(T_g) = N_s T_g + \nu R\,\tau_{\text{pod}}{% end %}. The ratio is below {% katex() %}1 + U_{\text{be}}/T_g{% end %}, and {% katex() %}T_g \ge S + U_{\text{be}} - (R-1)\tau_{\text{pod}} \ge U_{\text{be}}{% end %}. If {% katex() %}T_g \ge M{% end %}, the cost is {% katex() %}N_s S + 2N_s U_{\text{be}} + \nu R\,\tau_{\text{pod}}{% end %} against {% katex() %}N_s S + N_s U_{\text{be}} + \nu R\,\tau_{\text{pod}}{% end %}, a ratio below 2.

</details>

{{ layer(n=2, type="Fit", id="the-ramp-in-the-rental") }}The ramp is what the classical problem does not have. A ski rental ends the moment the skier buys. Here the purchase is spread over the ramp, and a memory that expires mid-ramp pays the rent for the whole gap and still buys the last rounds. The condition of Proposition 14 is where that difference lands. The pod loop's window has to outlast the ramp, so that the rent already paid while pods were held covers the middle case. In the specimen it does, barely, 300 seconds against 270.

{{ layer(n=3, type="Estimate", id="break-even-specimen") }}Against the worst gap in the specimen, break-even holding costs 1.152 times the hindsight cost at an exchange rate of 4 and 1.663 at 256. A search over unneeded times finds nothing better. The condition is sufficient and not necessary: ramps that outlast the pod loop's window keep the worst ratio below 1.69 as well. Releasing at once passes twice the hindsight cost from a rate of 36.25 and reaches 2.963 at 256.

<div style="margin:1.5em 0;">
<canvas id="chart-worst-gap" role="img" aria-label="Worst cost over all gaps as a multiple of the cost with the gap known, against the exchange rate. Break-even holding: 4: 1.152, 16: 1.368, 41.4: 1.519, 64: 1.571, 256: 1.663. The 600-second default: 4: 2.568, 16: 1.951, 41.4: 1.519, 64: 1.715, 256: 2.490. Releasing at once: 4: 1.178, 16: 1.580, 41.4: 2.077, 64: 2.329, 256: 2.963." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Break-even holding stays under twice the hindsight cost. The worst a setting can do, over every gap, against the cost of knowing the gap. Holding for the break-even time stays under twice the hindsight cost at every exchange rate. The 600-second default matches it only at the one rate, about 41 node-seconds per second, for which it is the break-even. Releasing at once exceeds twice the hindsight cost at high rates.</figcaption>
<script>
(function(){var S={"id":"chart-worst-gap","h":320,"ml":[44,52],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"hline","y":2,"c":"g","w":1,"dash":true},{"t":"txt","x":4,"y":2,"s":"twice the hindsight cost","n":"2x","al":"left","bl":"top","dy":4,"c":"g"},{"t":"line","pts":[[4.0,1.178],[16.0,1.58],[41.4,2.077],[64.0,2.329],[256.0,2.963]],"c":"g","mk":3},{"t":"txt","x":256.0,"y":2.963,"s":"release at once","n":"release","al":"right","bl":"bottom","dx":-8,"dy":-8,"c":"g","b":false},{"t":"line","pts":[[4.0,2.568],[16.0,1.951],[41.4,1.519],[64.0,1.715],[256.0,2.49]],"c":"a","mk":3},{"t":"txt","x":256.0,"y":2.49,"s":"600 s default","n":"default","al":"right","bl":"middle","dx":-12,"c":"a"},{"t":"line","pts":[[4.0,1.152],[16.0,1.368],[41.4,1.519],[64.0,1.571],[256.0,1.663]],"c":"b","mk":3},{"t":"txt","x":256.0,"y":1.663,"s":"break-even holding","n":"break-even","al":"right","bl":"top","dx":-8,"dy":10,"c":"b","b":true}],"X":{"lo":3.2,"hi":320,"log":true,"ticks":[[4.0,"4"],[16.0,"16"],[41.4,"41.4"],[64.0,"64"],[256.0,"256"]],"title":"exchange rate: node-seconds per second short of capacity, log scale","ntitle":"exchange rate (log)"},"Y":{"lo":1,"hi":3.2,"ticks":[[1.0,"1.0"],[1.5,"1.5"],[2.0,"2.0"],[2.5,"2.5"],[3.0,"3.0"]],"title":"worst cost over all gaps, as a multiple of knowing the gap","ntitle":"worst ratio"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=1, type="Bound", id="implied-price-formula") }}Read the other way, the break-even of Proposition 14 prices any fixed setting. Solving {% katex() %}U_{\text{be}} = U{% end %} for the rate, a fixed unneeded time {% katex() %}U{% end %} is the break-even holding for exactly one exchange rate,

{% katex(block=true) %}
\nu_U = \frac{N_s\,U}{R\,\tau_{\text{node}}}
{% end %}

which is proportional to the spare nodes a surge leaves and inversely proportional to the node waits it would cost.

{{ layer(n=3, type="Estimate", id="implied-price") }}In the specimen the ten-minute default is the break-even rule for 41.4 node-seconds per second short of capacity, and there its worst ratio is 1.519, the same as the break-even's. At an exchange rate of 4 its worst ratio is 2.568, and at 256 it is 2.490: past twice the hindsight cost at both ends.

{{ layer(n=2, type="Fit", id="one-number-many-prices") }}The default is one number for every cluster, and its implied rate is a different price in each. A cluster whose surges leave twice the spare nodes is told, by the same ten minutes, that a second short of capacity is worth twice as much. A cluster with faster nodes is told it is worth more again, because the waits it would save are shorter. Nothing in the setting's documentation states a price, and the implied one moves with the cluster's shape, which no one setting the flag is likely to have priced. That is one more reason to keep the memory in the pod loop's window first, where each workload sets its own.

## When Surges Cluster

{{ layer(n=2, type="Fit", id="gaps-have-shape") }}Propositions 12 and 13 rest on gaps without memory, and real gaps have shape. Some surges are near-periodic: a batch window or a daily peak makes the next one more likely as its hour approaches. Others cluster. A retry storm or a flash crowd arrives in bursts, so a second surge is most likely soon after the first and less likely the longer the quiet lasts. The quantity that carries the shape is the hazard of the gap, the chance that the next surge starts in the coming second given that it has not started yet.

{{ layer(n=2, type="Fit", id="memory-of-the-seam") }}This is where the time-scale seam carries the history statistic of Definition 5. Both scale-down settings are memories: the pod loop's window keeps the highest recommendation of the last {% katex() %}S{% end %} seconds, and the node loop counts how long each node has been empty. Neither shows in the replica count or the node count. Two clusters at the same counts, one a minute after a surge and one an hour after, serve the next surge differently. The gaps between surges carry memory of their own when their hazard is not flat, and the rules below are the policies that memory calls for.

{{ layer(n=2, type="Fit", id="history-statistic") }}The history statistic of this seam is the time since the last surge ended, {% katex() %}T_g{% end %}, read against the memory {% katex() %}S + U{% end %}. Proposition 10 counts the rounds of the next surge that the leftover nodes cover, {% katex() %}c(T_g){% end %}, so the time that surge takes, {% katex() %}R\,\tau_{\text{pod}} + (R - c(T_g))\,\tau_{\text{node}}{% end %}, is a function of the statistic alone. For gaps whose hazard is not flat, the same elapsed time is what a rule built on the hazard reads.

<span id="prop-15"></span>
<details>
<summary>Proposition 15 -- The Hazard Rule: keep the pods while the chance of a surge in the next second, priced at the cold time, exceeds a second of the spare nodes</summary>

**Proposition 15** (The Hazard Rule). *Under the conditions of Proposition 10, keep the memory as pods, with {% katex() %}U = 0{% end %} and a pod window {% katex() %}S \le 3600{% end %}. Let the gap have survival function {% katex() %}\bar{F}{% end %}, density {% katex() %}f{% end %} and hazard {% katex() %}\zeta = f/\bar{F}{% end %}. Then*

{% katex(block=true) %}
\frac{d\,\mathbb{E}[J]}{dS} = \bar{F}(S)\,\big[\,N_s - \nu\,C\,\zeta(S)\,\big]
{% end %}

*If the hazard does not fall, the expected cost is least at {% katex() %}S = 0{% end %} or {% katex() %}S = 3600{% end %}. If it does not rise, the expected cost is least at the first window where {% katex() %}\zeta(S) \le N_s/(\nu C){% end %}, capped at 3600.*

*Proof.* The spare nodes are held until {% katex() %}\min(T_g, S){% end %}, so the expected node-time is {% katex() %}N_s \int_0^S \bar{F}(t)\,dt{% end %}. A second surge inside the window is served at once, and one past it finds no pods and no empty nodes and takes the cold time {% katex() %}C{% end %}. The expected time is therefore {% katex() %}C\,\bar{F}(S){% end %}. Differentiating gives the expression above. A hazard that does not fall makes the bracket non-increasing. The cost then rises and then falls, or does only one of the two, and its least value is at an end. A hazard that does not rise makes the bracket non-decreasing, so the cost falls until the bracket turns positive and rises after.

</details>

> **Physical translation.** After an earthquake, aftershocks are most likely in the first hours and grow rarer as the days pass. A rescue team stays on site for a while and then stands down, because each extra hour on site is worth less than the one before. A ferry that runs to a timetable is the opposite case: the longer since the last one, the sooner the next, and a crew either meets every ferry or none. A crew that waits half an hour and then leaves is paying for half an hour that is worth little and leaving just before the arrival it was waiting for.

{{ layer(n=1, type="Bound", id="power-management-prior") }}Power management asked the same question of disks and wireless cards. Šimunić and three coauthors built event-driven managers for both in 2001{{ cite(ref="12", title="Šimunić, T., Benini, L., Glynn, P. & De Micheli, G. (2001) -- Event-Driven Power Management, IEEE Transactions on Computer-Aided Design of Integrated Circuits and Systems 20(7), 840-857") }}. Their earlier models could decide once per event because exponential and geometric distributions "are not history dependent (they are memoryless)". Their traces did not fit such a model: "the interarrival times between user requests are best modeled with a nonexponential distribution (a Pareto distribution shows the best fit, although our model applies to any distribution or direct data)." On those traces, a short timeout that forced the manager to reconsider its decision improved the results.

{{ layer(n=2, type="Fit", id="same-rule-for-disks") }}A disk deciding when to spin down and a pod autoscaler deciding when to let go of a surge's pods face one problem with different prices. Proposition 15 restates for the scale-down memory what power management found from its traces. A timeout earns its keep when the gaps have a falling hazard, and the Pareto distribution those traces fit has one. What the autoscalers add is the documented cap and the cold time, which set where the rule's threshold sits.

{{ layer(n=2, type="Fit", id="memoryless-is-the-boundary") }}The memoryless case sits on the boundary between the two. Its hazard is constant, so both halves of the rule apply at once, and the cost is least at an end, as Proposition 13 found. A finite window is the rule's answer only where surges cluster. The default window of five minutes is the answer for a workload whose hazard falls through {% katex() %}N_s/(\nu C){% end %} at exactly 300 seconds. That is a claim about that workload's gaps, and no one setting the default made it.

{{ layer(n=3, type="Estimate", id="hazard-specimen") }}Weibull gaps give the three shapes with one parameter: a shape below 1 makes the hazard fall, 1 is the exponential, and above 1 it rises.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="hazard-specimen-full") }}With a mean gap of 1,800 seconds and an exchange rate of 64 in the specimen, the rule puts the window at 487 seconds for shape 0.5. A search on a ten-second grid finds 490. That window costs 24.9% less than the cheaper of the two ends, holding the hour, and 29% less than releasing at once. The saving shrinks as the shape approaches 1, and at shapes of 1 and above the search finds zero or the hour at every rate, as the rule says.

</details>

{{ layer(n=3, type="Estimate", id="hazard-simulated") }}The simulation agrees on 300 gaps drawn at the quantiles of the shape-0.5 distribution.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="hazard-simulated-full") }}Its expected cost is 21.71 node-hour equivalents with no window, 15.63 at 300 seconds, 15.36 at 487, 15.69 at 900 and 20.25 at the hour. That is lowest at the rule's window, and within 0.5 of the closed form at every window run.

</details>

<div style="margin:1.5em 0;">
<canvas id="chart-hazard" role="img" aria-label="Expected cost of keeping the post-surge memory as pods, as a multiple of releasing at once, against the window, for Weibull gaps with a mean of 1800 s and an exchange rate of 64. shape 0.5: 0 s 1.000, 60 s 0.811, 120 s 0.765, 240 s 0.726, 360 s 0.712, 487 s 0.708, 600 s 0.710, 900 s 0.727, 1200 s 0.751, 1800 s 0.805, 2400 s 0.856, 3000 s 0.902, 3600 s 0.943; shape 0.7: 0 s 1.000, 60 s 0.939, 120 s 0.919, 240 s 0.903, 360 s 0.901, 487 s 0.904, 600 s 0.911, 900 s 0.936, 1200 s 0.964, 1800 s 1.022, 2400 s 1.073, 3000 s 1.117, 3600 s 1.154; shape 1.0: 0 s 1.000, 60 s 1.012, 120 s 1.023, 240 s 1.045, 360 s 1.065, 487 s 1.085, 600 s 1.102, 900 s 1.141, 1200 s 1.175, 1800 s 1.227, 2400 s 1.265, 3000 s 1.291, 3600 s 1.311; shape 1.5: 0 s 1.000, 60 s 1.040, 120 s 1.075, 240 s 1.137, 360 s 1.190, 487 s 1.237, 600 s 1.273, 900 s 1.343, 1200 s 1.386, 1800 s 1.420, 2400 s 1.418, 3000 s 1.403, 3600 s 1.388; shape 3.0: 0 s 1.000, 60 s 1.045, 120 s 1.090, 240 s 1.179, 360 s 1.266, 487 s 1.352, 600 s 1.424, 900 s 1.580, 1200 s 1.671, 1800 s 1.650, 2400 s 1.493, 3000 s 1.389, 3600 s 1.362." style="width:100%;height:340px;display:block;"></canvas>
<figcaption>Clustered surges reward a middle window. Expected cost against the pod scale-down window for gaps of five shapes with the same mean. Where surges cluster (shape below 1) the hazard falls and the cost has an interior minimum: 487 seconds at shape 0.5, 29% below releasing at once. Where the hazard is constant or rises, the cost rises first, and the cheapest window is zero or the hour the API allows.</figcaption>
<script>
(function(){var S={"id":"chart-hazard","h":340,"ml":[44,52],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"hline","y":1.0,"c":"g","w":1,"dash":true},{"t":"line","pts":[[0.0,1.0],[60.0,0.811],[120.0,0.765],[240.0,0.726],[360.0,0.712],[487.0,0.708],[600.0,0.71],[900.0,0.727],[1200.0,0.751],[1800.0,0.805],[2400.0,0.856],[3000.0,0.902],[3600.0,0.943]],"c":"b","w":2,"mk":2.5},{"t":"pt","x":487.0,"y":0.708,"r":6,"c":"b","open":true},{"t":"txt","x":487.0,"y":0.708,"s":"shape 0.5: surges cluster, least at 487 s: 0.708","n":"0.5: 487 s","al":"left","bl":"top","dx":8,"dy":6,"c":"b","b":true},{"t":"line","pts":[[0.0,1.0],[60.0,0.939],[120.0,0.919],[240.0,0.903],[360.0,0.901],[487.0,0.904],[600.0,0.911],[900.0,0.936],[1200.0,0.964],[1800.0,1.022],[2400.0,1.073],[3000.0,1.117],[3600.0,1.154]],"c":"c","w":2,"mk":2.5},{"t":"txt","x":3600.0,"y":1.154,"s":"shape 0.7","n":"0.7","al":"right","bl":"bottom","dx":-4,"dy":-6,"c":"c"},{"t":"line","pts":[[0.0,1.0],[60.0,1.012],[120.0,1.023],[240.0,1.045],[360.0,1.065],[487.0,1.085],[600.0,1.102],[900.0,1.141],[1200.0,1.175],[1800.0,1.227],[2400.0,1.265],[3000.0,1.291],[3600.0,1.311]],"c":"g","w":2,"mk":2.5},{"t":"txt","x":1800.0,"y":1.227,"s":"shape 1: memoryless","n":"1","al":"left","bl":"top","dx":4,"dy":8,"c":"g"},{"t":"line","pts":[[0.0,1.0],[60.0,1.04],[120.0,1.075],[240.0,1.137],[360.0,1.19],[487.0,1.237],[600.0,1.273],[900.0,1.343],[1200.0,1.386],[1800.0,1.42],[2400.0,1.418],[3000.0,1.403],[3600.0,1.388]],"c":"d","w":2,"mk":2.5},{"t":"txt","x":1800.0,"y":1.42,"s":"shape 1.5","n":"1.5","al":"center","bl":"bottom","dy":-8,"c":"d","b":false},{"t":"line","pts":[[0.0,1.0],[60.0,1.045],[120.0,1.09],[240.0,1.179],[360.0,1.266],[487.0,1.352],[600.0,1.424],[900.0,1.58],[1200.0,1.671],[1800.0,1.65],[2400.0,1.493],[3000.0,1.389],[3600.0,1.362]],"c":"a","w":2,"mk":2.5},{"t":"txt","x":1200.0,"y":1.671,"s":"shape 3: near-periodic","n":"shape 3.0","al":"center","bl":"bottom","dy":-8,"c":"a","b":true}],"X":{"lo":0,"hi":3700,"ticks":[[0,"0 s"],[600,"600 s"],[1200,"1200 s"],[1800,"1800 s"],[2400,"2400 s"],[3000,"3000 s"],[3600,"3600 s"]],"title":"pod scale-down window (the memory, kept as pods)","ntitle":"window"},"Y":{"lo":0.6,"hi":1.8,"ticks":[[0.6,"0.6"],[0.8,"0.8"],[1.0,"1.0"],[1.2,"1.2"],[1.4,"1.4"],[1.6,"1.6"],[1.8,"1.8"]],"title":"expected cost as a multiple of releasing at once","ntitle":"cost / release"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="periodic-needs-a-schedule") }}Near-periodic surges with long gaps are the case memory serves worst. A daily peak has a rising hazard and a gap of most of a day, so the rule's choice is zero or the hour. An hour of pods does not reach the next day's peak. Memory can only remember a surge that has happened. A surge whose hour is known is better met by capacity requested ahead of it, which neither autoscaler in this post does on its own.

{{ layer(n=2, type="Fit", id="reading-a-record") }}The rule turns a record of gaps into a setting. Fit the hazard, or a Weibull shape, to the gaps between surges the workload has already seen. A shape below 1 says the window is worth tuning, and the rule gives the value. A shape at or above 1 says the choice is between none and the hour, and the two thresholds of Proposition 13 decide it.

## Past the Hour

{{ layer(n=2, type="Fit", id="past-the-hour-lead") }}Past the window's hour, memory can only be kept as nodes, and Proposition 16 gives the rule for keeping them. It is a second-order decision. Nodes held beyond the hour paid in only four of the nine cases run, by 0.3% to 9.7%, and only at exchange rates of 500 node-seconds per second and above.

<details>
<summary>The section in full</summary>

{{ layer(n=2, type="Fit", id="what-is-left") }}The window stops at an hour, so a memory longer than that can only be kept as nodes. Proposition 12 priced that tail for memoryless gaps. For gaps with shape it has a rule of its own, and the ramp makes the rule less tidy than the hazard rule.

<span id="prop-16"></span>
<details>
<summary>Proposition 16 -- The Lagged Rule: past the hour, a node held one second longer is worth the gap's density at the deletion time and at each pod dead time before it</summary>

**Proposition 16** (The Lagged Rule). *Under the conditions of Proposition 10, keep the memory as pods for the full window {% katex() %}S = 3600{% end %} and then as nodes for {% katex() %}U{% end %}, so that {% katex() %}M = S + U{% end %}. Let the gap have survival function {% katex() %}\bar{F}{% end %}, density {% katex() %}f{% end %} and hazard {% katex() %}\zeta{% end %}. Then*

{% katex(block=true) %}
\frac{d\,\mathbb{E}[J]}{dU} = N_s\,\bar{F}(M) - \nu\,\tau_{\text{node}} \sum_{j < R,\; M - j\tau_{\text{pod}} > S} f(M - j\,\tau_{\text{pod}})
{% end %}

*If the hazard does not rise, the expected cost has at most one interior minimum with {% katex() %}U \ge (R-1)\,\tau_{\text{pod}}{% end %}. Below that, a further local minimum is possible.*

*Proof.* The expected node-time is {% katex() %}N_s \int_0^M \bar{F}(t)\,dt{% end %}. By Proposition 10, round {% katex() %}j{% end %} of the second surge loses its nodes when {% katex() %}T_g \ge \max(S, M - j\,\tau_{\text{pod}}){% end %}, so the expected time is {% katex() %}\bar{F}(S)\,R\,\tau_{\text{pod}} + \tau_{\text{node}} \sum_j \bar{F}(\max(S, M - j\,\tau_{\text{pod}})){% end %}; differentiating gives the expression above. Once {% katex() %}U \ge (R-1)\,\tau_{\text{pod}}{% end %} every term is active, and the derivative is {% katex() %}\bar{F}(M)\,[\,N_s - \nu\,\tau_{\text{node}} \sum_j \zeta(M - j\tau_{\text{pod}})\, \bar{F}(M - j\tau_{\text{pod}})/\bar{F}(M)\,]{% end %}. A hazard that does not rise makes each {% katex() %}\zeta(M - j\tau_{\text{pod}}){% end %} non-increasing in {% katex() %}M{% end %}, and each ratio {% katex() %}\bar{F}(M - j\tau_{\text{pod}})/\bar{F}(M){% end %}, the exponential of the hazard's integral over the last {% katex() %}j{% end %} dead times, non-increasing as well. The bracket is then non-decreasing and turns positive at most once. Below {% katex() %}(R-1)\,\tau_{\text{pod}}{% end %}, a new term joins the sum each time {% katex() %}M{% end %} passes {% katex() %}S + j\,\tau_{\text{pod}}{% end %}, and the derivative jumps down, which can turn a rising cost back down.

</details>

{{ layer(n=2, type="Fit", id="lagged-reading") }}The difference from the hazard rule is the ramp again. A pod held one second longer catches a surge that arrives in that second. A node held one second longer catches a round of a surge that started up to a ramp earlier. What counts is the density of the gap at the deletion time and at each time a pod dead time before it, as many times as the ramp has rounds. The hazard rule reads the distribution at one point; the lagged rule reads it at {% katex() %}R{% end %}.

{{ layer(n=3, type="Estimate", id="node-tail-specimen") }}The model tries Weibull gaps of shape 0.5 or 0.7, means of one and two hours, and exchange rates of 200, 500 and 1,000. In all nine cases the rule's candidates match a search on a 50-second grid. At a rate of 200, releasing the nodes at the hour is cheapest every time. At higher rates the rule finds both kinds of turn: local minima that releasing beats and long holds that win. Some are local minima that releasing at once beats; others are long holds, up to 36,800 seconds, that save at most 9.7% over the better end. The simulation is not used for these numbers, because the differences are comparable to the sync and scan latency it adds per round.

{{ layer(n=2, type="Fit", id="past-the-hour-is-second-order") }}The first hour, kept as pods, decides most of what memory can buy. A team setting the cluster's unneeded time can keep it short unless its surges cluster heavily and a second short of capacity is very expensive. When both hold, the lagged rule names the candidates, and they have to be compared.

</details>

## When Surges Have a Tail

{{ layer(n=2, type="Fit", id="tail-question") }}The memory sections priced when surges come. This one asks how large they are. Everything before it priced a surge of a known size, and a cluster meets a stream of surges whose sizes have a distribution. The rest of the post changes three things at once: the size is random, the slots are held before a surge rather than kept after one, and the price is demand served short rather than delay.

{{ layer(n=1, type="Bound", id="borg-tail") }}Demand at scale is heavy-tailed in at least one well-measured case. Tirmazi and seven coauthors analyzed Google's 2019 trace of eight Borg cells{{ cite(ref="13", title="Tirmazi, M., Barker, A., Deng, N., Haque, M.E., Qin, Z.G., Hand, S., Harchol-Balter, M. & Wilkes, J. (2020) -- Borg: the Next Generation, EuroSys 2020") }}. They report that "the workload exhibits an extremely heavy-tailed distribution where the top 1% of jobs consume over 99% of resources". A Pareto law makes the chance that a value exceeds {% katex() %}x{% end %} fall as a power of {% katex() %}x{% end %}; the smaller the power, its exponent, the heavier the tail, and at an exponent of 1 or below the values have no finite average. For jobs above one normalized CPU-hour, or memory-hour for memory, and leaving out the top 0.01% of jobs, a Pareto fit gives an exponent of 0.69 for CPU and 0.72 for memory. The trace measures how much a job consumes, which is a different quantity from how far one service's load steps up. Request traces measure that step more directly. Akbari and three coauthors characterized eight traces of function-as-a-service platforms in 2026, seven of them public{{ cite(ref="14", title="Akbari, S. and three coauthors (2026) -- Characterizing Serverless Workloads: A Large-Scale Analysis of Function-as-a-Service Platforms, arXiv 2611.05081") }}. Request rates peaked near 25 times their mean in Azure's 2021 trace and near 310 times in Globus's 2024 trace, though the study fits no tail exponent. It shows that exponents below 1 occur in production resource use, and the derivation below holds for every exponent.

<span id="prop-17"></span>
<details>
<summary>Proposition 17 -- The Log Tames the Time, Not the Shortfall: with Pareto surge sizes the rounds have a geometric tail, while the pod-seconds served short keep the surge's own tail</summary>

**Proposition 17** (The Log Tames the Time, Not the Shortfall). *Let surge sizes be Pareto with exponent {% katex() %}a{% end %} above {% katex() %}k_{\min} = \ell/(r\,u_h){% end %}, the surge that just saturates the running pods at their limit, which equals the growth factor {% katex() %}g{% end %}, 2 in the specimen. The pods a surge needs, {% katex() %}N^\ast = k\,n_0\,r\,u_h/\ell{% end %}, are then Pareto above {% katex() %}n_0{% end %}, taken as continuous: the count at which the pods' limits cover the demand, not the replica count the pod autoscaler settles at after the surge. Under the conditions of Proposition 9, the rounds have a geometric tail and, with no round covered, a finite mean time for every {% katex() %}a > 0{% end %}:*

{% katex(block=true) %}
P(R \ge j) = g^{-a(j-1)}, \qquad \mathbb{E}[T_{\text{nested}}] = \frac{\tau_{\text{pod}} + \tau_{\text{node}}}{1 - g^{-a}}
{% end %}

*With {% katex() %}c{% end %} rounds covered, the pod-seconds served short have mean*

{% katex(block=true) %}
\mathbb{E}[V_c] = \frac{n_0\,\big(\tau_{\text{pod}} + \tau_{\text{node}}\, g^{-c(a-1)}\big)}{(a-1)\,\big(1 - g^{1-a}\big)}
{% end %}

*for {% katex() %}a > 1{% end %}, and no finite mean for {% katex() %}a \le 1{% end %}, whatever the headroom. A node loop that saw the final need would have {% katex() %}\mathbb{E}[V] = n_0\,\tau_{\text{pod}}/((a-1)(1 - g^{1-a})) + n_0\,\tau_{\text{node}}/(a-1){% end %}, so nesting multiplies the node-wait part of the mean by {% katex() %}1/(1 - g^{1-a}){% end %}.*

*Proof.* A surge needs at least {% katex() %}j{% end %} rounds when {% katex() %}N^\ast > n_0 g^{j-1}{% end %}, which has probability {% katex() %}g^{-a(j-1)}{% end %}. Summing over {% katex() %}j{% end %} gives the mean rounds, each costing {% katex() %}\tau_{\text{pod}} + \tau_{\text{node}}{% end %} with nothing covered. Round {% katex() %}j{% end %} is served by the {% katex() %}n_0 g^{j-1}{% end %} pods ready before it, so it is short by {% katex() %}(N^\ast - n_0 g^{j-1})^+{% end %} for its length. The pods a round requests become ready together at its end, so the capacity served is a step function and the sum over rounds is exact, not a bound. That length is {% katex() %}\tau_{\text{pod}}{% end %}, plus {% katex() %}\tau_{\text{node}}{% end %} past the covered rounds. For a Pareto variable above {% katex() %}n_0{% end %} with {% katex() %}a > 1{% end %}, {% katex() %}\mathbb{E}[(N^\ast - x)^+] = n_0^a\,x^{1-a}/(a-1){% end %} at every {% katex() %}x \ge n_0{% end %}, and summing the geometric series over rounds gives the mean. For {% katex() %}a \le 1{% end %} the first round alone is short by {% katex() %}N^\ast - n_0{% end %} for at least {% katex() %}\tau_{\text{pod}}{% end %}, which has no finite mean. Separated, only the first round waits for nodes, and its share is {% katex() %}\tau_{\text{node}}\,\mathbb{E}[N^\ast - n_0] = n_0\,\tau_{\text{node}}/(a-1){% end %}.

</details>

{{ layer(n=3, type="Estimate", id="tail-numbers") }}In the specimen at an exponent of 1.5, a surge needs at least two rounds with probability 0.354 and at least four with 0.044.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="tail-numbers-full") }}The mean nested time is 464 seconds. The mean shortfall is 9,833 pod-seconds with ample nodes, 16,553 for a node loop that saw the final need, and 32,776 nested. At 1.1 the mean time is 562 seconds and the nested shortfall 716,771. At 1 the mean time is 600 seconds, and the shortfall has no mean. At 0.69, the exponent of the Borg trace, the mean time is 789 seconds. For single surges the simulation agrees with the closed form to the pod-second: 216,000 for a thirtyfold surge.

</details>

<div style="margin:1.5em 0;">
<canvas id="chart-surge-tail" role="img" aria-label="Mean pod-seconds short (left, log scale) and mean nested time to capacity (right) against the tail exponent of surge sizes. Nested: 1.1: 716771, 1.2: 185401, 1.5: 32776, 2: 9600, 3: 3200. Node loop that sees the final need: 248631, 72420, 16553, 6240, 2640. Ample nodes: 215031, 55620, 9833, 2880, 960. Mean nested time: 0.69: 789 s, 1: 600 s, 1.1: 562 s, 1.2: 531 s, 1.5: 464 s, 2: 400 s, 3: 343 s. At or below an exponent of 1 the mean shortfall is infinite." style="width:100%;height:340px;display:block;"></canvas>
<figcaption>The log tames the time, not the shortfall. Mean pod-seconds short (left axis, log scale) and mean nested time to capacity (green, right axis) as the tail of surge sizes gets heavier toward the left. The time stays finite at every exponent, 789 seconds at the Borg trace's 0.69. The shortfall grows without bound as the exponent falls to 1 and has no mean below it, and nesting widens its gap over a node loop that saw the final need.</figcaption>
<script>
(function(){var S={"h":340,"ml":[44,56],"mr":[40,48],"mt":24,"mb":42,"els":[{"t":"vline","x":1.0,"c":"g"},{"t":"txt","x":1.0,"y":1500000,"s":"no finite mean shortfall at or below 1","n":"infinite below 1","al":"left","bl":"middle","dx":6,"c":"g"},{"t":"line","pts":[[1.1,716771],[1.2,185401],[1.5,32776],[2.0,9600],[3.0,3200]],"c":"a","mk":3},{"t":"line","pts":[[1.1,248631],[1.2,72420],[1.5,16553],[2.0,6240],[3.0,2640]],"c":"b","mk":3},{"t":"line","pts":[[1.1,215031],[1.2,55620],[1.5,9833],[2.0,2880],[3.0,960]],"c":"g","mk":3},{"t":"txt","x":1.75,"y":600000,"s":"red: nested, every round waits","n":"red: nested","al":"left","bl":"middle","c":"a","b":true},{"t":"txt","x":1.75,"y":272727,"s":"blue: node loop sees the final need","n":"blue: final need","al":"left","bl":"middle","c":"b","b":false},{"t":"txt","x":1.75,"y":123967,"s":"gray: ample nodes","n":"gray: ample","al":"left","bl":"middle","c":"g","b":false},{"t":"line","ax":"R","pts":[[0.69,789],[1.0,600],[1.1,562],[1.2,531],[1.5,464],[2.0,400],[3.0,343]],"c":"c","mk":3,"dash":true},{"t":"txt","ax":"R","x":0.69,"y":789,"s":"789 s","n":"789 s","al":"left","bl":"bottom","dx":4,"dy":-6,"c":"c","b":true},{"t":"txt","ax":"R","x":2.0,"y":400,"s":"mean time to capacity, right axis","n":"time, right axis","al":"left","bl":"bottom","dx":4,"dy":-6,"c":"c"}],"X":{"lo":0.6,"hi":3.1,"ticks":[[0.69,"0.69"],[1.0,"1"],[1.5,"1.5"],[2.0,"2"],[2.5,"2.5"],[3.0,"3"]],"title":"tail exponent of surge sizes (lower: heavier tail)","ntitle":"tail exponent"},"Y":{"lo":500,"hi":3000000,"log":true,"ticks":[[1000,"1k"],[10000,"10k"],[100000,"100k"],[1000000,"1M"]],"title":"mean pod-seconds short","ntitle":"pod-s short"},"R":{"lo":0,"hi":1000,"col":"c","ticks":[[0,"0 s"],[250,"250 s"],[500,"500 s"],[750,"750 s"],[1000,"1000 s"]],"title":"mean time to capacity","ntitle":"mean time"},"id":"chart-surge-tail"};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="tail-reading") }}The two measurements disagree about the same surges. The time to capacity grows with the logarithm of a surge's size, and the logarithm turns a power-law tail into a geometric one. A dashboard of times to capacity therefore looks calm even at the Borg exponent, with a mean of 789 seconds. The pod-seconds short grow with the size itself, rounds times need, and keep the tail whole. At an exponent of 1 the mean shortfall crosses from finite to infinite, a transition the time to capacity does not show at all.

{{ layer(n=2, type="Fit", id="nesting-multiplier") }}Nesting makes the transition sharper. Its multiplier on the node-wait part is 2 at an exponent of 2, 3.41 at 1.5, 7.73 at 1.2 and 14.9 at 1.1, with a pole at 1. A light tail spends most of its shortfall in the first round, which a node loop that saw the need pays too. A heavy tail spends it in the late rounds of rare large surges, and those are the rounds nesting makes wait.

{{ layer(n=3, type="Estimate", id="sample-mean") }}A measured average does not settle where the mean is infinite.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="sample-mean-full") }}At the Borg exponent the average nested shortfall grows from 0.94 million pod-seconds over 100 simulated surges to 84.8 million over 100,000. It grows by a factor of two to eight with every tenfold more surges. At an exponent of 1.5 it climbs too, toward the finite mean of 32,776, and most of the climb is the arrival of rare large surges. With the headroom held at its optimum, the median run of a thousand surges averages 35% of the mean cost at an exponent of 1.2 and 97% at 3.

</details>

{{ layer(n=2, type="Fit", id="sample-epistemics") }}This is the part of the problem that is about knowledge rather than mechanism. A team that measures its shortfall over a quarter has measured a sample. The heavier the tail, the lower a sample's average usually reads, because the surges that set the mean have not arrived yet. Below an exponent of 1 there is no mean to read low. A claim about a cluster's surge cost therefore needs its type stated. It may be a bound that holds for every surge, a fit with its exponent and the exponent's uncertainty, or a measurement from a sample of stated length. The series types every claim the same way, as a bound, a fit, a model estimate or a measurement, and here the typing decides whether a number means anything.

> **Physical translation.** A ferry crosses a river in trips, and each trip can carry twice as many passengers as the last. A crowd of a thousand takes ten trips and a crowd of a million twenty, so even a huge crowd adds only a few trips. The passengers left waiting on the bank are another matter: their number grows with the crowd itself, trip after trip. A ferry company that counts trips sees a steady business. One that counts the hours its passengers waited sees the crowds.

## A Frontier That Moves With the Tail

{{ layer(n=2, type="Fit", id="frontier-question") }}Proposition 9 priced headroom by the round, and with a tail the price has to be paid in expectation. Hold slots that cover {% katex() %}c{% end %} rounds through the mean gap {% katex() %}\mu{% end %} between surges, at {% katex() %}\mu\,n_0(g^c - 1){% end %} slot-seconds per surge. Price every pod-second short at {% katex() %}\phi{% end %} slot-seconds. Like the exchange rate of Definition 10, the price is the team's to choose, and the results below hold for every value of it. It is a second price, not the first in other units: the exchange rate prices a second surge's delay in node-seconds per second, this one prices demand served short in slot-seconds per pod-second, and neither converts into the other.

<span id="cor-3"></span>
<details>
<summary>Corollary 3 -- The Headroom Frontier Moves With the Tail: the cheapest headroom grows as the tail exponent falls, without bound as it reaches 1</summary>

**Corollary 3** (The Headroom Frontier Moves With the Tail). *Under the conditions of Proposition 17 with {% katex() %}a > 1{% end %}, the expected cost per surge, {% katex() %}\mu\,n_0(g^c - 1) + \phi\,\mathbb{E}[V_c]{% end %}, is least over a continuous {% katex() %}x = g^c \ge 1{% end %} at {% katex() %}\max(1, x^\ast){% end %}, where*

{% katex(block=true) %}
x^\ast = \left(\frac{\phi\,\tau_{\text{node}}}{\mu\,(1 - g^{1-a})}\right)^{1/a}
{% end %}

*and the best whole number of rounds is one of the two next to {% katex() %}\log_g x^\ast{% end %}. Each further round keeps a fraction {% katex() %}g^{1-a}{% end %} of the node-wait part, so as {% katex() %}a{% end %} falls to 1 a round buys nothing and {% katex() %}x^\ast{% end %} grows without bound. At or below 1 no finite headroom bounds the expected cost.*

*Proof.* By Proposition 17 the cost is {% katex() %}\mu\,n_0(x - 1) + \phi\,n_0(\tau_{\text{pod}} + \tau_{\text{node}}\,x^{1-a})/((a-1)(1-g^{1-a})){% end %}, which is convex in {% katex() %}x{% end %}. Its derivative, {% katex() %}\mu\,n_0 - \phi\,n_0\,\tau_{\text{node}}\,x^{-a}/(1 - g^{1-a}){% end %}, vanishes at {% katex() %}x^\ast{% end %}, and convexity puts the best whole round next to it. A buffer cannot hold fewer than no slots, so when {% katex() %}x^\ast{% end %} falls below 1 the cost rises over the whole range and the least is at no headroom. At or below 1 the expected shortfall is infinite for every {% katex() %}c{% end %}.

</details>

{{ layer(n=3, type="Estimate", id="frontier-numbers") }}At a mean gap of an hour and a price of 100, the specimen's best headroom is one round at an exponent of 3, which is 16 slots.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="frontier-numbers-full") }}It is two rounds at 2, three at 1.5 and five at 1.2. At 1.1 it is six rounds, 1,008 slots or 63 times the running pods. At a price of 10 the same exponents ask for zero to three rounds, and at 1,000 for two to nine.

</details>

{{ layer(n=3, type="Estimate", id="frontier-in-slots") }}Corollary 3 counts headroom in whole rounds, and a buffer can hold any number of slots. Counted in slots, over the same tail, the frontier is a staircase with sloping treads. A slot short of a round still covers the last round of every surge small enough to fit, so the mean shortfall falls a little with each one. At the price of a whole round the round is covered for every larger surge at once. The mean then drops by a step, 16.5% at 48 slots at an exponent of 1.5. A search over every slot count from 0 to 2,999 puts the cheapest at the whole rounds of Corollary 3, at the same costs.

{{ layer(n=2, type="Fit", id="slots-reading") }}The efficient points of the continuous frontier are its corners. A team choosing a buffer in slots should choose it at a round's price, because between two corners each slot buys little. These are the cliffs found earlier, where a little more headroom made one surge slower, seen through a tail. Averaged over surges, the cliff under one surge becomes a slope under many, and the steps remain.

<div style="margin:1.5em 0;">
<canvas id="chart-cover-frontier" role="img" aria-label="Optimal headroom against the tail exponent, as x* = 1 + slots over running pods, log scale, for a mean gap of an hour. Price 10: 1.1: 7.15, 1.2: 3.51, 1.5: 1.58, 2: 1.08, 3: 1.00. Price 100: 58.03, 23.89, 7.35, 3.42, 1.98. Price 1000: 470.74, 162.75, 34.10, 10.80, 4.27." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Heavier tails call for more headroom. The continuous optimum of the headroom, one plus the free slots over the running pods, against the tail exponent, for prices of 10, 100 and 1,000 slot-seconds per pod-second short and an hour between surges. Each line rises toward a pole at an exponent of 1, where a further round of headroom buys nothing. At a price of 100 the best whole number of rounds is six at 1.1, three at 1.5 and one at 3.</figcaption>
<script>
(function(){var S={"h":320,"ml":[44,52],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[1.1,470.74],[1.2,162.75],[1.5,34.1],[2.0,10.8],[3.0,4.27]],"c":"b","mk":3},{"t":"line","pts":[[1.1,58.03],[1.2,23.89],[1.5,7.35],[2.0,3.42],[3.0,1.98]],"c":"a","mk":3},{"t":"line","pts":[[1.1,7.15],[1.2,3.51],[1.5,1.58],[2.0,1.08],[3.0,1.0]],"c":"g","mk":3},{"t":"txt","x":3.0,"y":4.27,"s":"price 1000","n":"1000","al":"right","bl":"bottom","dx":-4,"dy":-6,"c":"b"},{"t":"txt","x":3.0,"y":1.98,"s":"price 100","n":"100","al":"right","bl":"bottom","dx":-4,"dy":-6,"c":"a","b":true},{"t":"txt","x":3.0,"y":1.0,"s":"price 10","n":"10","al":"right","bl":"bottom","dx":-4,"dy":-6,"c":"g"},{"t":"txt","x":3.0,"y":300,"s":"price 100 at 1.1: six rounds, 1,008 slots","n":"","al":"right","bl":"middle","c":"a"}],"X":{"lo":1.0,"hi":3.1,"ticks":[[1.1,"1.1"],[1.5,"1.5"],[2.0,"2"],[2.5,"2.5"],[3.0,"3"]],"title":"tail exponent of surge sizes (lower: heavier tail)","ntitle":"tail exponent"},"Y":{"lo":0.8,"hi":700,"log":true,"ticks":[[1,"1x"],[10,"10x"],[100,"100x"]],"title":"best capacity held (running pods plus free slots), as a multiple of the running pods","ntitle":"capacity (x pods)"},"id":"chart-cover-frontier"};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="frontier-reading") }}No fixed headroom is right for more than a narrow band of tails. The buffer that is best at an exponent of 2 holds 48 slots, and at 1.1 the best is twenty-one times as large. A team that measured its surges in a quiet quarter would have estimated the lighter tail. [The Constraint Sequence Framework](@/blog/2025-12-27/index.md), which orders constraints by which binds first, orders what binds as the tail grows. For a light tail the first round's node wait binds, and one round of headroom removes most of the shortfall it causes. As the exponent falls toward 1 the late rounds of rare surges bind, and each round of headroom buys less than the one before. At 1 the binding constraint is the tail itself, and no amount of headroom moves it.

## What Measured Surges Show

The frontier needs an exponent, and the step a surge takes can be measured.

{{ layer(n=4, type="Measured", id="measured-surges") }}The step itself can be measured. Microsoft publishes how many times each function of a sample of applications on Azure Functions ran in every minute of 14 days in 2019{{ cite(ref="15", title="Shahrad, M. and nine coauthors (2020) -- Serverless in the Wild, USENIX ATC 2020, and the Azure Functions trace 2019") }}. Summing each application's functions gives a per-minute demand series. Call a surge a minute whose demand reaches twice the mean of the hour before it, when that mean is at least ten a minute. The surge lasts while demand stays at twice that baseline, and the minutes inside it do not start another, so each excursion counts once, as one episode. Its size is the peak over that mean. That is a peak, and the model's surge is a step held through every round. A step held at some size produces a peak at least as large, so these sizes bound the steps from above: a tail the peaks do not have, the steps do not have either. The 3,145 applications with such a mean produce 681,081 surges. Their tail is fitted by maximum likelihood above the cutoff that brings the data closest to the fit, the standard method for empirical power laws{{ cite(ref="16", title="Clauset, A., Shalizi, C.R. & Newman, M.E.J. (2009) -- Power-Law Distributions in Empirical Data, SIAM Review 51(4)") }}. The local exponent, the slope of the tail above the chosen cutoff, is 1.51, and resampling whole applications gives a 95% interval of 1.38 to 1.62. The 623 applications triggered only by HTTP requests, the load a pod autoscaler most often serves, give 1.88, from 1.67 to 2.10.

{{ layer(n=4, type="Measured", id="measured-surges-law") }}The same method then asks whether a power law describes the tail at all, and the answer is no. A goodness-of-fit test rejects it at every cutoff tried, with a p-value below 0.01. On tails of a few thousand to over a hundred thousand surges, that test rejects even a small departure from an exact power law, so the rejection alone says little; the evidence that decides is what follows, the exponent's drift with the cutoff and the comparison with a lognormal. The exponent also falls as the cutoff rises, for HTTP from 1.88 at a cutoff of 2 to 1.21 at 20. Above a cutoff of 20 a lognormal fits better than any Pareto law, by a likelihood-ratio statistic of minus 4.4 for every trigger and minus 4.1 for HTTP. Below it the best lognormal runs to the bound where a lognormal turns into a power law, so the test cannot tell the two apart there. The far tail bends down. It is lighter than a power law, and every moment of a lognormal is finite.

{{ layer(n=2, type="Fit", id="measured-surges-scope") }}The cut is a choice, so the experiment varies it: the baseline over 30, 60 or 240 minutes, and its floor at 1, 10 or 100 a minute. For applications triggered by HTTP the nine cuts give exponents from 1.08 to 2.31. At a floor of ten a minute or more no interval reaches 1. At a floor of one a minute two of the three do, with exponents of 1.08 and 1.11, because that floor admits applications that idle near zero. With every trigger and a floor of one a minute the exponent lies between 0.965 and 1.035, and the intervals straddle 1. Those applications wake in bursts, where a hundredfold surge is ordinary. A single cut's exponent is also fragile: the cutoff the method picks moves far where the distance it minimizes is flat, so the range across cuts is the reading to trust, not any one point. Read as local slopes, measured surges of web load sit on the side of 1 where the shortfall has a mean once the quietest applications are left out, and quiet applications sit on the line itself. Read as a law, the bend of the far tail only strengthens the first reading.

<div style="margin:1.5em 0;">
<canvas id="chart-measured-tail" role="img" aria-label="Fitted tail exponent of surge sizes in the Azure Functions 2019 trace against the floor of the baseline, with a one-hour baseline and its 95 percent interval, and open dots for 30 and 240 minute baselines. all, 30 min, floor 1: 0.965 (0.812 to 1.110); all, 30 min, floor 10: 1.183 (1.095 to 1.311); all, 30 min, floor 100: 1.550 (1.226 to 2.086); all, 60 min, floor 1: 1.035 (0.966 to 1.105); all, 60 min, floor 10: 1.508 (1.381 to 1.615); all, 60 min, floor 100: 1.547 (1.290 to 1.890); all, 240 min, floor 1: 1.025 (0.978 to 1.085); all, 240 min, floor 10: 1.177 (1.060 to 1.295); all, 240 min, floor 100: 1.516 (1.348 to 1.718); http, 30 min, floor 1: 1.322 (1.178 to 1.471); http, 30 min, floor 10: 1.829 (1.676 to 2.025); http, 30 min, floor 100: 1.353 (1.055 to 1.811); http, 60 min, floor 1: 1.113 (0.977 to 1.309); http, 60 min, floor 10: 1.879 (1.672 to 2.102); http, 60 min, floor 100: 1.766 (1.249 to 2.362); http, 240 min, floor 1: 1.083 (0.939 to 1.308); http, 240 min, floor 10: 1.886 (1.695 to 2.110); http, 240 min, floor 100: 2.306 (2.098 to 2.612). A line marks 1, below which the mean shortfall is infinite, and another the Borg job-size exponent 0.69." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Measured surges sit near or above the line. The local tail exponent of surge sizes in Azure's 2019 serverless trace, with a one-hour baseline and its 95% interval (bands), and with 30- and 240-minute baselines (open dots). The estimates for HTTP-triggered applications sit above 1 at every floor and well above it at a floor of ten a minute, 1.879; with every trigger and a floor of one a minute the exponent reaches 1.035, and its lowest, 0.965 with a 30-minute baseline, has an interval of 0.812 to 1.110 that contains 1. A power law is rejected at every cutoff and the far tail bends lighter. The Borg trace's job sizes, 0.69, are heavier than any measured surge.</figcaption>
<script>
(function(){var S={"id":"chart-measured-tail","h":320,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"hline","y":1.0,"c":"g","w":1},{"t":"txt","x":10,"y":1.0,"s":"at or below 1: no finite mean shortfall","n":"no finite mean below 1","al":"center","bl":"top","dy":6,"c":"g"},{"t":"hline","y":0.69,"c":"g","w":1},{"t":"txt","x":125,"y":0.69,"s":"Borg job sizes, 0.69","n":"Borg, 0.69","al":"right","bl":"bottom","dx":-4,"dy":-4,"c":"g"},{"t":"band","pts":[[1,0.977,1.309],[10,1.672,2.102],[100,1.249,2.362]],"c":"b","al":0.15},{"t":"line","pts":[[1,1.113],[10,1.879],[100,1.766]],"c":"b","w":2.5,"mk":3},{"t":"pt","x":1,"y":1.322,"r":3,"c":"b","open":true},{"t":"pt","x":10,"y":1.829,"r":3,"c":"b","open":true},{"t":"pt","x":100,"y":1.353,"r":3,"c":"b","open":true},{"t":"pt","x":1,"y":1.083,"r":3,"c":"b","open":true},{"t":"pt","x":10,"y":1.886,"r":3,"c":"b","open":true},{"t":"pt","x":100,"y":2.306,"r":3,"c":"b","open":true},{"t":"band","pts":[[1,0.966,1.105],[10,1.381,1.615],[100,1.29,1.89]],"c":"a","al":0.15},{"t":"line","pts":[[1,1.035],[10,1.508],[100,1.547]],"c":"a","w":2.5,"mk":3},{"t":"pt","x":1,"y":0.965,"r":3,"c":"a","open":true},{"t":"pt","x":10,"y":1.183,"r":3,"c":"a","open":true},{"t":"pt","x":100,"y":1.55,"r":3,"c":"a","open":true},{"t":"pt","x":1,"y":1.025,"r":3,"c":"a","open":true},{"t":"pt","x":10,"y":1.177,"r":3,"c":"a","open":true},{"t":"pt","x":100,"y":1.516,"r":3,"c":"a","open":true},{"t":"txt","x":100,"y":2.4,"s":"HTTP-triggered applications","n":"HTTP","al":"right","bl":"bottom","c":"b","b":true},{"t":"txt","x":100,"y":1.25,"s":"every trigger","n":"all","al":"right","bl":"top","c":"a","b":true}],"X":{"lo":0.8,"hi":125,"log":true,"ticks":[[1,"1"],[10,"10"],[100,"100"]],"title":"floor of the baseline, invocations a minute","ntitle":"floor per minute"},"Y":{"lo":0.6,"hi":2.6,"ticks":[[0.69,"0.69"],[1.0,"1"],[1.5,"1.5"],[2.0,"2"],[2.5,"2.5"]],"title":"local tail exponent of surge sizes","ntitle":"local exponent"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=3, type="Estimate", id="measured-surges-cost") }}Taken as Pareto laws, which overstates the far tail, and read as steps, which overstates their size, the measured exponents give upper bounds on the prices for the specimen through the derivation above. At 1.51 a nested surge takes 463 seconds on average and serves 31,876 pod-seconds short. The cheapest cover, at a price of 100, holds 112 slots. At 1.88 it takes 412 seconds and serves 11,968 short, and the cheapest cover holds 48.

## A Controller That Reads the Tail

{{ layer(n=2, type="Fit", id="controller-idea") }}The frontier depends on one unknown, the exponent, and every surge is a reading of it. That is the situation the autonomic computing program proposed controllers for. Kephart and Chess described systems that manage themselves toward objectives an administrator sets{{ cite(ref="17", title="Kephart, J.O. & Chess, D.M. (2003) -- The Vision of Autonomic Computing, IEEE Computer 36(1)") }}, as [Two Setpoints for One Number](@/blog/2026-11-01/index.md) quoted them. Here the objective is the price {% katex() %}\phi{% end %}, and the controller sets the headroom.

{{ layer(n=1, type="Bound", id="controller-actuator") }}The actuator exists. A capacity buffer can also hold a fixed number of chunks, and "The desired number is determined by taking the maximum of `replicas` and the computed replicas from `percentage`"{{ cite(ref="9", title="The Kubernetes Authors (2026) -- CapacityBuffer API, Cluster Autoscaler proposal") }}. A controller that rewrites that number after every surge holds the headroom it chose, and the node loop provisions for it as for any buffer.

{{ layer(n=1, type="Bound", id="controller-estimator") }}The estimator is classical. For sizes Pareto above a known threshold, the maximum-likelihood exponent is the number of readings over the sum of the logarithms of their ratios to the threshold. Hill gave the general form for the tail of any distribution, from the largest readings above a chosen order statistic, the reading of a given rank{{ cite(ref="18", title="Hill, B.M. (1975) -- A Simple General Approach to Inference About the Tail of a Distribution, Annals of Statistics 3(5)") }}.

{{ layer(n=3, type="Estimate", id="controller-numbers") }}The model runs the controller over a thousand surges from no headroom, with the buffer capped at eight rounds, re-estimating after each from the fifth on. As the median over twenty seeds, its expected cost per surge is within 1.5% of a controller that knew the exponent, at exponents of 1.2, 1.5, 2 and 3. Holding no headroom costs 1.34 to 1.53 times as much. Sizing the headroom from the largest surge seen so far, the rule of last month's peak, costs 2.16 to 4.15 times as much. The largest of a growing record from a Pareto tail keeps growing, and the rule follows it up. An unneeded time of forever turns into the same rule, since the nodes added for the largest surge are never released. Proposition 12 compares holding with releasing for a second surge of the same size; under a heavy tail of sizes, holding forever follows the record up as this rule does.

<div style="margin:1.5em 0;">
<canvas id="chart-tail-controller" role="img" aria-label="Expected cost per surge over the cost of knowing the exponent, median of twenty seeds, a thousand surges, against the tail exponent. Estimating controller: 1.2: 1.015, 1.5: 1.012, 2: 1.010, 3: 1.003. No headroom: 1.340, 1.491, 1.527, 1.527. Largest surge seen so far: 2.158, 3.667, 3.844, 4.149." style="width:100%;height:300px;display:block;"></canvas>
<figcaption>Re-estimating the tail stays close to the best. Expected cost per surge of three ways to set the headroom, over the cost of knowing the tail exponent, as the median of twenty runs of a thousand surges. The controller that re-estimates the exponent after every surge stays within 1.5%. Holding none costs about half again as much. Sizing from the largest surge seen so far costs the most, because the largest of a growing record from a Pareto tail keeps growing.</figcaption>
<script>
(function(){var S={"h":300,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"hline","y":1.0,"c":"g","dash":true},{"t":"line","pts":[[1.2,2.158],[1.5,3.667],[2.0,3.844],[3.0,4.149]],"c":"a","mk":3},{"t":"line","pts":[[1.2,1.34],[1.5,1.491],[2.0,1.527],[3.0,1.527]],"c":"b","mk":3},{"t":"line","pts":[[1.2,1.015],[1.5,1.012],[2.0,1.01],[3.0,1.003]],"c":"c","mk":3},{"t":"txt","x":3.0,"y":4.149,"s":"largest surge seen","n":"peak","al":"right","bl":"bottom","dx":-4,"dy":-6,"c":"a","b":true},{"t":"txt","x":3.0,"y":1.527,"s":"no headroom","n":"none","al":"right","bl":"bottom","dx":-4,"dy":-6,"c":"b"},{"t":"txt","x":3.0,"y":1.003,"s":"estimating controller","n":"estimate","al":"right","bl":"bottom","dx":-4,"dy":-6,"c":"c"}],"X":{"lo":1.1,"hi":3.1,"ticks":[[1.2,"1.2"],[1.5,"1.5"],[2.0,"2"],[2.5,"2.5"],[3.0,"3"]],"title":"tail exponent of surge sizes (lower: heavier tail)","ntitle":"tail exponent"},"Y":{"lo":0.8,"hi":4.6,"ticks":[[1,"1x"],[2,"2x"],[3,"3x"],[4,"4x"]],"title":"expected cost over the cost of knowing the exponent","ntitle":"cost / knowing"},"id":"chart-tail-controller"};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="controller-reading") }}The estimate converges because each surge is an independent reading of one number. The controller's readings come from a loop, though, and the loop has a cap.

<span id="prop-18"></span>
<details>
<summary>Proposition 18 -- A Cap Hides the Transition: read as exact sizes, replica counts capped at the maximum replica count make a tail look lighter, and carry exponents below 1 across it</summary>

**Proposition 18** (A Cap Hides the Transition). *Let the controller read each surge's size from the replica count the pod autoscaler reaches, capped at its maximum, so that the readings are {% katex() %}\min(k, k_{\max}){% end %}. Read as exact sizes, the maximum-likelihood estimate converges to*

{% katex(block=true) %}
\hat{a} = \frac{a}{1 - (k_{\min}/k_{\max})^{a}}
{% end %}

*which exceeds {% katex() %}a{% end %} for every cap. It exceeds 1 for every exponent between the root of {% katex() %}a = 1 - (k_{\min}/k_{\max})^a{% end %} and 1, so a tail with no finite mean shortfall reads as one with a finite mean. Read as censored, counting only the readings below the cap while keeping the capped ones in the sum, the estimate converges to {% katex() %}a{% end %}.*

*Proof.* The logarithm of a Pareto size over {% katex() %}k_{\min}{% end %} is exponential with rate {% katex() %}a{% end %}. Capped at {% katex() %}\ln(k_{\max}/k_{\min}){% end %}, its mean is {% katex() %}(1 - (k_{\min}/k_{\max})^a)/a{% end %}, and the naive estimate is the reciprocal. The censored estimate is the maximum-likelihood estimate for an exponential observed up to a fixed cap. It is the number of uncensored readings over the total observed log-size, which converges to the rate.

</details>

{{ layer(n=3, type="Estimate", id="censor-numbers") }}Take the maximum replica count at ten times the running pods. A cap read as a size moves every exponent from about 0.65 to 1 to just above 1. The reading also assumes a surge lasts the rounds the pod autoscaler needs to reach it; a peak of a minute, like many in the measured trace, ends first and reads smaller still, so short surges make the tail look lighter, not heavier.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="censor-numbers-full") }}At a 50% target the pod autoscaler settles at {% katex() %}k\,n_0{% end %} replicas after a {% katex() %}k{% end %}-fold surge, so that maximum is a cap of tenfold. Every exponent from 0.647 to 1 then reads above 1. The Borg exponent of 0.69 reads as 1.029, and one run of a thousand surges reads 1.003, while the censored estimate on the same readings is 0.653. With the cap at twentyfold the band narrows to 0.863 to 1. At an exponent of 1.5 and the twentyfold cap the naive reading is 1.549, a small error on the side that holds less headroom.

</details>

{{ layer(n=2, type="Fit", id="requisite-variety") }}At or below an exponent of 1 the controller's one actuator cannot do its job at any setting. In the model the estimate pins the buffer at its limit of eight rounds. Ashby stated the general limit as the law of requisite variety, quoted in [Two Setpoints for One Number](@/blog/2026-11-01/index.md): a regulator can absorb only as much variety in the disturbance as it has responses of its own{{ cite(ref="19", title="Ashby, W.R. (1956) -- An Introduction to Cybernetics, Chapman & Hall") }}. A regulator that holds capacity cannot answer a disturbance with no finite mean. What can answer it is an actuator on the disturbance itself. That actuator is a bound on the surge a workload accepts, with the load beyond it shed or queued at a price the team sets.

{{ layer(n=2, type="Fit", id="controller-is-a-mechanism") }}Half of that bound is already in place. The maximum replica count caps the capacity a surge can claim. An admission limit at the edge, a rate limit or a bounded queue, turns the load beyond it into requests refused at a known price. The same cap is the reason the controller's readings stop, so the actuator the controller needs is also the one that hides the tail from it. The controller is a mechanism with seams of its own, as the supervisor of [Two Setpoints for One Number](@/blog/2026-11-01/index.md) was. It reads a signal another loop shapes, the pod autoscaler's capped count. It acts once per surge, slower than either loop it sits above, so its first surges are met with whatever headroom it started from. And its actuator has a range the disturbance can exceed. Kephart and Chess named the requirement: knowing how local behavior maps to global behavior is necessary for designing such a system, and not sufficient{{ cite(ref="17", title="Kephart, J.O. & Chess, D.M. (2003) -- The Vision of Autonomic Computing, IEEE Computer 36(1)") }}. Here the mapping passes through one field, the maximum replica count, and that field cuts the readings short.

## Reading the Seam in a Cluster

{{ layer(n=1, type="Bound", id="the-metrics") }}The quantities in this post can be read from what a cluster already exports{{ cite(ref="4", title="The Kubernetes Authors (2026) -- Kubernetes documentation: autoscaling, scheduling and metrics, kubernetes.io") }}{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Cluster Autoscaler FAQ and monitoring proposal") }}:

- the pod autoscaler's desired replica count, whose steps are the rounds;
- the scheduler's pending pods, and among them its unschedulable queue, the pods "that the scheduler attempted to schedule and failed";
- the node autoscaler's own count of unschedulable pods, its nodes by state, ready or not yet started, and the nodes it considers unneeded.

{{ layer(n=1, type="Bound", id="not-the-dead-times") }}Two of the obvious measurements are not the dead times. The node autoscaler's metric of nodes scaled up counts a node as added "after updating node group size (without waiting for actual vm to spin up, run a kubelet, etc)"{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Cluster Autoscaler FAQ and monitoring proposal") }}, where a kubelet is the agent that runs pods on a node. So it marks the order rather than the capacity.

{{ layer(n=1, type="Bound", id="pod-start-metric") }}The kubelet's pod-start latency metric measures a start "excluding time to pull images and run init containers"{{ cite(ref="4", title="The Kubernetes Authors (2026) -- Kubernetes documentation: autoscaling, scheduling and metrics, kubernetes.io") }}, which leaves out part of what a new pod waits for.

{{ layer(n=2, type="Fit", id="what-to-measure") }}The dead times of this post run from the order to capacity that serves. For a node that is the time from the scale-up to a pod running on it; for a pod, from its creation to its Ready condition.

{{ layer(n=2, type="Fit", id="reading-the-rounds") }}The rounds show as a staircase in the desired replica count. In a nested surge, each step that leaves pods unschedulable is followed by two rises. The scheduler's queue of unschedulable pods grows, and so do the nodes the node autoscaler reports as not yet started. A node's dead time later the nodes are ready and the pods run, and a pod's dead time after that the next step comes. The steps between the start of the surge and the point where no pod is left unschedulable are the rounds {% katex() %}R{% end %}. Steps spaced by {% katex() %}\tau_{\text{pod}} + \tau_{\text{node}}{% end %} are the nested case of Proposition 8, and steps spaced by a pod's dead time alone are rounds that free slots covered.

{{ layer(n=2, type="Fit", id="reading-the-headroom") }}Headroom shows in the same trace. The early steps with no rise in unschedulable pods are the rounds the free slots covered, and the first step with one is where the headroom ran out. Comparing the free slots held with the steps {% katex() %}\lceil N^\ast g^{c-R} \rceil - n_0{% end %} of [Headroom, Priced](#headroom-priced) tells whether they sit on a step or between two. Between steps, a little more headroom was shown to cost a round.

{{ layer(n=2, type="Fit", id="reading-the-memory") }}The memory is configuration. The window {% katex() %}S{% end %} is a field of each pod autoscaler, its scale-down stabilization window{{ cite(ref="4", title="The Kubernetes Authors (2026) -- Kubernetes documentation: autoscaling, scheduling and metrics, kubernetes.io") }}, and the unneeded time {% katex() %}U{% end %} is one flag of the node autoscaler{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Cluster Autoscaler FAQ and monitoring proposal") }}. After a surge, the unneeded nodes and how long they stay give the node-time {% katex() %}W{% end %} the cluster held in the gap. The history of desired replicas gives the gaps between surges and their mean {% katex() %}\mu{% end %}. With the exchange rate {% katex() %}\nu{% end %} a team assigns to a second short of capacity, the break-even {% katex() %}U_{\text{be}} = \nu R\,\tau_{\text{node}}/N_s{% end %} of Proposition 14 is three measured numbers and one chosen one. Gaps whose hazard falls with time call for the rule of Proposition 15 instead.

## Where This Sits Among Known Results

{{ layer(n=2, type="Fit", id="new-and-borrowed") }}Sorted by origin, this post's results fall into three groups. Corollary 2 and Proposition 14 are rent-or-buy arguments in the line of Karlin and coauthors, adapted to a cost that arrives as a ramp of rounds. In the classic problem a randomized threshold lowers the deterministic factor of 2 to e/(e - 1), about 1.58{{ cite(ref="11", title="Karlin, A.R. and coauthors (1988, 1994) -- Competitive Snoopy Caching, Algorithmica 3; Competitive randomized algorithms for nonuniform problems, Algorithmica 11(6)") }}, and this post prices only deterministic rules. Lin and coauthors applied the same reasoning to switching data-center servers on and off, with an online rule within a factor of 3 of the best{{ cite(ref="12", title="Lin, M., Wierman, A., Andrew, L.L.H. & Thereska, E. (2011) -- Dynamic right-sizing for power-proportional data centers, IEEE INFOCOM 2011") }}. Propositions 12, 13 and 15 apply the memoryless and hazard reasoning that power management used for disks and radios, and that Shahrad and coauthors turned into a keep-alive policy for serverless functions, built from the distribution of idle times{{ cite(ref="15", title="Shahrad, M. and nine coauthors (2020) -- Serverless in the Wild, USENIX ATC 2020, and the Azure Functions trace 2019") }}{{ cite(ref="12", title="Šimunić, T., Benini, L., Glynn, P. & De Micheli, G. (2001) -- Event-Driven Power Management, IEEE Transactions on Computer-Aided Design of Integrated Circuits and Systems 20(7), 840-857") }}. Proposition 18 is the standard bias of a tail estimate read from capped samples, for the estimator Hill described{{ cite(ref="18", title="Hill, B.M. (1975) -- A Simple General Approach to Inference About the Tail of a Distribution, Annals of Statistics 3(5)") }}. The rest are new as far as the search went. They are the nested rounds of Proposition 8 and the two kinds of headroom in Propositions 9 to 11. The lagged rule of Proposition 16 is new too, and so is the split between time and shortfall in Proposition 17 and Corollary 3.

## The Same Seam in Another Domain

{{ layer(n=1, type="Bound", id="competing-retransmissions") }}A nested pair at incompatible time scales is old in networking. Balakrishnan and three coauthors compared ways of improving TCP over lossy wireless links in 1997{{ cite(ref="20", title="Balakrishnan, H., Padmanabhan, V.N., Seshan, S. & Katz, R.H. (1997) -- A Comparison of Mechanisms for Improving TCP Performance over Wireless Links, IEEE/ACM Transactions on Networking 5(6)") }}. A wireless link layer that retransmits lost packets on its own, they found, competes with TCP's retransmissions, "caused by an incompatible setting of timers at the two layers". In their measurements "about 90% of the lost packets are retransmitted by both the source and the base station", and a link layer that uses knowledge of TCP "gives a 10-30% higher throughput" than one that operates independently.

{{ layer(n=2, type="Fit", id="same-structure-tcp") }}Both retransmission loops are correct. The link layer recovers losses fast, and TCP recovers them end to end. Nested, with timers set without reference to each other, each loop's action reaches the other as a disturbance it was built to correct. The fix the authors found best is the one this post points to for the autoscalers. Give the inner loop knowledge of the outer one, so that its actions are sized for what the outer one is doing.

## What the Documentation Could Say

{{ layer(n=2, type="Fit", id="what-the-sum-needs") }}The FAQ's sum needs one more term to be right for any surge: the number of rounds. Total time is not the pod autoscaler's reaction plus the node autoscaler's plus a node plus a pod. It is that sum once, plus {% katex() %}R-1{% end %} rounds of a node plus a pod, unless headroom covers them. The node autoscaler is the least significant factor in one round and, nested, a factor paid every round. A one-line addition would turn the documented sum into Proposition 8.

## The Binding Constraint, in Sequence

[The Constraint Sequence Framework](@/blog/2025-12-27/index.md) orders constraints by which one binds first, so that work goes first to the constraint that limits the system now. A shared time scale binds at the first surge that needs more than one round, after the shared signal of the previous part has had its chance to bind at steady state. It is therefore the second seam to check. Once per pair of loops in which one acts through the other, compute the rounds the largest planned surge needs and multiply by the sum of the two dead times. The same shared clock binds a second time at the next surge, through the memory the scale-down leaves: check where that memory is kept, as pods or as empty nodes, before checking how long it lasts.

## Falsification Criteria

Each criterion names an observation on a real cluster that would refute this post, with the prediction the model makes for it.

**F11 (every round waits).**
- *Condition:* a surge needing several rounds of a saturated metric, no free slots, the documented not-yet-ready rule active.
- *Prediction:* capacity meets the surge no sooner than {% katex() %}R(\tau_{\text{pod}} + \tau_{\text{node}}){% end %}; for a thirtyfold surge at a 50% target with the limit equal to the request, four node waits.
- *Refuted if:* capacity meets such a surge in materially less than {% katex() %}R(\tau_{\text{pod}} + \tau_{\text{node}}){% end %} with no free slots and no change to either controller's rules.

**F12 (the cost of nesting).**
- *Condition:* the surge of F11, run once with no free slots and once with nodes pre-provisioned for the final need.
- *Prediction:* the difference is close to {% katex() %}(R-1)\,\tau_{\text{node}}{% end %}.
- *Refuted if:* the difference is close to one node wait or less.

**F13 (headroom by the round).**
- *Condition:* the surge of F11 with free slots covering exactly one, two and three rounds.
- *Prediction:* each step removes one node wait, and the slots needed grow by the growth factor each time.
- *Refuted if:* free slots short of a round remove a node wait in proportion to their number.

**F14 (the penalty near a boundary).**
- *Condition:* a surge whose rounds lie just below a whole number, with free slots a few short of one round.
- *Prediction:* time to capacity is longer than with no free slots at all.
- *Refuted if:* time to capacity falls monotonically with free slots for such a surge.

**F15 (headroom by the clock).**
- *Condition:* two surges of the size of F11, the second starting a known gap after the first ends, with the default scale-down windows and the running pods packed.
- *Prediction:* the second surge is served at once for gaps under {% katex() %}S{% end %}, in {% katex() %}R\,\tau_{\text{pod}}{% end %} for gaps under {% katex() %}S + U - (R-1)\,\tau_{\text{pod}}{% end %}, and one node wait slower for each round placed after {% katex() %}S + U{% end %}.
- *Refuted if:* a second surge placed so that its last round falls after {% katex() %}S + U{% end %} is served as fast as one that falls wholly inside it.

**F16 (remember with pods).**
- *Condition:* the two surges of F15, run once with the default windows. The second run moves the same total memory into the pod autoscaler's scale-down window, with the unneeded time at zero.
- *Prediction:* the same node-hours in both runs, and a second surge inside the memory served at once in the second run.
- *Refuted if:* the second run holds materially more node-hours, or still waits for a ramp inside the memory.

**F17 (release or hold).**
- *Condition:* a long record of surges with gaps that pass a test for memorylessness, replayed against several unneeded times under the default scale-down windows.
- *Prediction:* for any exchange rate, the cheapest setting among those replayed is the shortest or the longest; the switch falls where {% katex() %}N_s\,\mu = \nu R\,\tau_{\text{node}}{% end %}.
- *Refuted if:* an intermediate unneeded time is cheaper than both ends by more than the replay's noise.

**F18 (the hazard rule).**
- *Condition:* a record of surges whose gaps have a falling hazard, replayed against several pod scale-down windows with no unneeded time.
- *Prediction:* the cheapest window is near the one where the fitted hazard falls to {% katex() %}N_s/(\nu C){% end %}, and it beats both no window and the hour.
- *Refuted if:* for such a record the cheapest replayed window is zero or the hour.

**F19 (the lagged rule).**
- *Condition:* a record of clustered surges replayed with the pod window at its hour and several unneeded times beyond it.
- *Prediction:* the cheapest unneeded time is zero or one of the times where the lagged rule turns upward. Its saving over the better of zero and a very long hold is a few percent at most, unless a second short of capacity is priced in the hundreds of node-seconds.
- *Refuted if:* an unneeded time the rule does not name is cheapest by more than the replay's noise.

**F20 (a calm time and a heavy shortfall).**
- *Condition:* a record of surges on a nested pair with no free slots, with each surge's size, its time to capacity and the pod-seconds it served short.
- *Prediction:* with the sizes' tail exponent fitted above the saturating surge, the share of surges needing at least {% katex() %}j{% end %} rounds follows {% katex() %}g^{-a(j-1)}{% end %}. The average time to capacity settles as the record grows, while the average shortfall keeps climbing if the fitted exponent is at or below 1.
- *Refuted if:* the share of surges needing {% katex() %}j{% end %} rounds departs from {% katex() %}g^{-a(j-1)}{% end %} beyond sampling error, or the average shortfall settles over a long record whose fitted exponent is below 1.

**F21 (a cap that hides the tail).**
- *Condition:* the record of F20 with a replica cap that a material share of surges reach, the exponent estimated once with capped counts read as sizes and once read as censored.
- *Prediction:* the first estimate exceeds the second by about the factor {% katex() %}1/(1 - (k_{\min}/k_{\max})^a){% end %}.
- *Refuted if:* the two estimates agree within sampling error on such a record.

**F22 (measured surge tails).**
- *Condition:* per-minute request counts of services a pod autoscaler scales, with surges cut as in this post: a minute at twice the mean of the hour before it, that mean at least ten a minute.
- *Prediction:* the tail of surge sizes has a finite mean. Its local exponent lies above 1, near 1.9 for request-triggered services at the cut's lowest cutoff (1.67 to 2.10 on Azure Functions in 2019), and its far tail bends below a power law. Only cuts with a floor of one a minute, which admit applications that idle near zero, reach a local exponent of 1 within their intervals.
- *Refuted if:* a population of request-driven services gives a local exponent whose 95% interval lies wholly at or below 1, or a far tail a power law of exponent 1 or less fits better than a lognormal.

## The Ledger of What Correct Parts Share, Continued

**A shared time scale**

*Seam:* one round of a surge, in which the pod loop waits for ready pods before it asks for more, and the node loop waits to be asked before it adds nodes.

*Belief:* a fast loop nested in a slow one behaves as if the slow one were not there, and the slow one adds its delay once.

*Mechanism:* the pod autoscaler counts pending pods at zero and asks for at most a growth factor times its ready pods; the node autoscaler adds nodes only for pods already unschedulable.

*Size:* two loops with a surge as their input. Each loop meets its own deadline, and the pair's grows with the surge, because the number of rounds does. A check of the pair against one surge prices that surge and no larger one.

*Law:* Proposition 8: {% katex() %}R(\tau_{\text{pod}} + \tau_{\text{node}}){% end %} with no free slots and a cost of nesting of {% katex() %}(R-1)\tau_{\text{node}}{% end %}. Proposition 9: headroom by the round at {% katex() %}n_0(g^c - 1){% end %} slots, or fewer for a surge of known size. Proposition 10: nodes left behind by a surge cover the rounds of the next placed before {% katex() %}S + U{% end %}. Proposition 11: a memory kept as pods holds the same node-time and never serves later. Corollary 1: for a known gap only releasing at once and holding through the ramp are efficient. Proposition 12: for memoryless gaps before a repeat of the same surge the cheapest unneeded time is zero or forever. Proposition 13: with memoryless gaps and the one-hour cap the cheapest memory is none, an hour of pods, or an hour of pods and nodes kept. Corollary 2: holding pods for the break-even is plain rent or buy. Proposition 14: break-even holding at {% katex() %}\nu R\,\tau_{\text{node}}/N_s{% end %} stays under twice the hindsight cost. Proposition 15: keep the pods while the hazard of a surge, priced at the cold time, exceeds the spare nodes' rent. Proposition 16: past the hour, keep the nodes while the gap's density at the deletion time and a ramp before it, priced at a node wait, exceeds the rent. Each is tagged L1 · Bound.

*Gap:* each loop meets its deadline alone and the nested pair stays live, while the pair's own deadline grows with the surge. Proposition 17: with Pareto surge sizes the mean time to capacity stays finite for every exponent, 600 seconds at 1. The mean pod-seconds short has no finite value at or below 1, and nesting multiplies its node-wait part by {% katex() %}1/(1 - g^{1-a}){% end %}. Corollary 3: the cheapest headroom moves from one round at an exponent of 3 to six at 1.1 and has no finite value at 1.

*Intervention:* typed claims and twelve falsification criteria; the frontier of Corollary 3, sequenced as the tail grows. A controller that estimates the exponent after every surge holds within 1.5% of the cost of knowing it. Proposition 18: a replica cap read naively carries an exponent below 1 across it. The second actuator the law of requisite variety asks for is a bound on the surge accepted.

*Bill:* 1,200 seconds for a thirtyfold surge where 360 would do; fourteen times the running pods held idle to remove every wait; a frontier with cliffs, where a little more headroom can cost a round. After a surge, the default scale-down memory serves a second surge in full only within 630 seconds; later than that it either deletes nodes mid-ramp or holds 14.4 node-hours that buy nothing. With gaps that have no memory, ten minutes is never the cheapest setting at any price. Against the worst gap it costs between 1.519 and 2.568 times what knowing the gap would at exchange rates from 4 to 256, the least at the 41.4 it is the break-even for. The same fifteen minutes kept as pods instead of empty nodes would serve every second surge inside them at once, for the same node-hours.

## What This Post Did Not Claim

**Reversal condition.** The advice of this post is to multiply a pair's dead times by the rounds a surge needs and to buy headroom by the round. It reverses when the metric does not saturate, so that one round sizes the surge: then nesting costs one node wait, as the documented sum says. The advice to buy headroom reverses at or below a tail exponent of 1, where no headroom bounds the expected cost and the surge accepted has to be bounded instead.

### What Is Not Claimed

The times, the steps of the headroom frontier and the penalty come from a model of one specimen. The bound of Proposition 8, the cost of nesting and the price of covering a round do not depend on those numbers; the traces do. It is not claimed that either autoscaler is slow or badly designed. Each acts as fast as its signal allows, and the not-yet-ready rule removes a real instability, as the earlier series showed. Nor is it claimed that a node autoscaler reading the pod autoscaler's desired count would separate the loops; it would see the same partial knowledge a little earlier. Nor is it claimed that surge sizes in any cluster follow a Pareto law. The Borg trace measured what jobs consume, and the propositions on the tail state what follows for each exponent a cluster's own record supplies.

Two open questions are named on purpose. The comparison of pods with nodes counts node-time only, and in a cluster shared with other workloads, or with pods that carry costs of their own, it is not settled. And the node autoscaler's simulation, which the FAQ says may take several iterations, is modeled as exact.

### Where Each Claim Holds

The claims of this post leave their conditions in four recurring ways, and each is listed in full in the drawer below with its assumption and failure mode.

**Limits on nodes.** A node group at its maximum size, or a quota that refuses nodes, leaves pods pending forever, and the pair is no longer live. Provisioning that varies lets pods that are ready early size a round from part of them, which can add a round, and the node autoscaler's own simulation may take several iterations.

**How headroom is held.** Placeholder headroom refills one node time after it is used, so it covers only the first rounds. Deleting ten empty nodes per scan moves each step later by up to a minute, and the default scheduler spreads pods instead of packing them. In a shared cluster an empty node can go to another workload, and an idle pod cannot.

**Gaps with memory.** Gaps that follow a daily cycle or come in bursts have memory, and a finite hold can then be the cheapest. A hazard that falls and then rises can have more than one local minimum, and the rule then compares them.

**Tails that are Pareto only in part.** A real surge tail is Pareto only over some range and is bounded by the number of clients, so its mean is finite. Sizes that drift, or that depend on the headroom held, break the estimate's convergence, and a count held down by node quotas is censored at a moving value.

<details>
<summary>Every claim, with its assumption and failure mode, in the order the post derives them</summary>

**Claim.** Each loop meets its deadline alone, and the nested pair is live.
- *Assumption:* the documented rules, surges within the pod autoscaler's replica bounds, nodes that arrive in a constant time.
- *Failure mode:* a node group at its maximum size, or a quota that refuses nodes, leaves pods pending forever, and the pair is no longer live; the model has no such limit.

**Claim.** With no free slots, every round waits for nodes.
- *Assumption:* the documented not-yet-ready rule, a saturated metric, a node autoscaler that acts on unschedulable pods, and no slot left over at the start of any round.
- *Failure mode:* the node autoscaler's simulation "may require multiple iterations", which adds waits; the model is optimistic about it. Node provisioning is modeled as a constant. With variance a round waits for its slowest node, and pods that become ready early let the pod autoscaler size the next round from part of them. That is the mechanism of the headroom penalty, and it can add a round. Whole-node rounding can leave slots that absorb small rounds, which removes waits; at hot targets it does.

**Claim.** Headroom covering exactly c rounds removes c node waits.
- *Assumption:* the free slots exist when the surge begins and are not refilled during it.
- *Failure mode:* placeholder headroom refills one node time after it is used, so it covers the first rounds and not the later ones.

**Claim.** Between steps, more headroom can be slower.
- *Assumption:* the documented tolerance band and the not-yet-ready rule, which together size an early round from partly ready pods.
- *Failure mode:* the penalty appears only for surges whose rounds lie just below a whole number; elsewhere headroom between steps buys nothing rather than less than nothing.

**Claim.** Nodes left behind by a surge cover exactly the rounds of the next one placed before they are deleted.
- *Assumption:* the documented scale-down windows, running pods packed onto as few nodes as possible, emptied nodes deleted at once, and the first surge's last node added more than ten minutes earlier.
- *Failure mode:* the documented bulk of ten nodes per scan spreads deletion over several scans and moves each step later by up to a minute. The default scheduler profile spreads pods, trading bulk deletion of empty nodes for one-at-a-time drains that restart pods, in a direction this post does not claim. The model is the bin-packing profile.

**Claim.** A memory kept as pods holds the same node-time as one kept as nodes and never serves the second surge later.
- *Assumption:* cost counted in node-time only; the spare nodes hold only this workload's pods; the window within its documented cap of one hour.
- *Failure mode:* in a shared cluster an empty node can be given to another workload and an idle pod cannot; pods holding licenses, connections or memory add a per-pod cost that tilts the comparison back toward nodes.

**Claim.** With memoryless gaps the cheapest unneeded time is zero or forever.
- *Assumption:* gaps exponential and independent of the setting; the conditions of Proposition 10; cost linear in node-time held and in seconds short.
- *Failure mode:* gaps with a daily cycle or with bursts have memory, and a finite hold can then be cheapest; a cost that grows faster than linearly in the shortfall changes the exchange rate along the ramp.

**Claim.** Break-even holding costs less than twice the hindsight cost for every gap.
- *Assumption:* the pod loop's window outlasts the ramp, {% katex() %}S \ge (R-1)\,\tau_{\text{pod}}{% end %}, and the conditions of Proposition 10.
- *Failure mode:* the condition is sufficient and not necessary; the specimen's longer ramps stayed below 1.69, but no bound is claimed for them.

**Claim.** A finite pod window is the cheapest only where the hazard of the gap falls.
- *Assumption:* the memory kept as pods with no unneeded time, within the one-hour cap; gaps with a density; cost linear in node-time and in seconds short.
- *Failure mode:* a hazard that falls and then rises, as a burst followed by a daily peak gives, can have more than one local minimum; the rule then compares them rather than naming one.

**Claim.** Past the hour, holding nodes is worth little unless surges cluster heavily and a second short of capacity is very expensive.
- *Assumption:* Weibull gaps of shape 0.5 and 0.7 with means of one and two hours, exchange rates from 200 to 1,000; the conditions of Proposition 10.
- *Failure mode:* the size of the saving rests on these trace inputs. Proposition 16's rule holds for any gap with a density, but a gap distribution with more mass a ramp before typical deletion times would make the tail worth more.

**Claim.** With Pareto surge sizes the mean time to capacity is finite for every exponent, and the mean shortfall is infinite at or below 1.
- *Assumption:* sizes Pareto above the saturating surge and independent of each other; the ladder of Proposition 9, with the need taken as continuous.
- *Failure mode:* a real tail is Pareto only over some range and is bounded by the number of clients, so its mean is finite. The proposition then describes the range where the fit holds, and a sample average climbs until the bound is reached.

**Claim.** Measured surge sizes have a tail with a finite mean for request-driven load: local exponents above 1 once applications that idle near zero are left out, and a far tail lighter than a power law.
- *Assumption:* surges cut from per-minute invocation counts of Azure Functions in 2019 at twice the mean of a baseline window, with a Pareto tail fitted above the cutoff closest to the data.
- *Failure mode:* a power law is rejected at every cutoff, so the exponent is a local slope that moves with the trigger and the cutoff, from 1.08 to 2.31 for HTTP-triggered applications and down to 0.965 with every trigger at a floor of one a minute, and a single cut's cutoff is fragile where the fit's distance is flat; a serverless platform's applications need not resemble the services one cluster runs.

**Claim.** The cheapest headroom moves with the tail, and a controller that estimates the tail holds close to the cost of knowing it.
- *Assumption:* a cost linear in slots held and in pod-seconds short, at a price the team sets; surges independent; readings exact, or censored at a known cap.
- *Failure mode:* sizes that drift, or that depend on the headroom held, break the estimate's convergence; a controller with few surges behind it carries the estimate's uncertainty, which near an exponent of 1 moves the headroom a long way.

**Claim.** A replica cap read naively makes a heavy tail look lighter.
- *Assumption:* readings capped at a fixed maximum, sizes Pareto below it.
- *Failure mode:* a pod autoscaler that never reaches its cap leaves nothing to correct; a count held down by node quotas instead is censored at a moving value, which the fixed-cap estimate does not handle.

</details>

### What Is Left Open

The loops in this post share a clock. Another seam is less polite: two safeguards that share state, so that what one does to protect the system changes the work the other must do. The overload protection in front of a server and the correctness rules a client follows when that protection delays it are each correct, and each is documented. Whether they stay correct together is a question about state, not about time, and this post does not answer it.

{% cognitive_map(root="Headroom Bought by the Round") %}
{
  "intro": "A pod autoscaler nested in a node autoscaler cannot ask for more than its ready pods justify, and the node autoscaler sees only what has been asked for. This post derives what that costs from their documented rules and prices the spare capacity that removes the cost.",
  "groups": [
  {"theme": "The Belief and the Rules", "c": "mint", "points": [
    [1, "One Round in the Documentation", "The node autoscaler's FAQ sums the two controllers' reactions, a node and a pod as one round, about five minutes, and calls the node autoscaler the least significant factor. Its description of the pod autoscaler's timing disagrees with the pod autoscaler's own page."],
    [2, "Two Documented Rules Interlock", "The pod autoscaler counts not-yet-ready pods, pending ones included, at zero on scale-up; the node autoscaler adds nodes only for unschedulable pods. The fast loop cannot ask ahead, and the slow loop cannot see ahead."]
  ]},
  {"theme": "Every Round Waits", "c": "sky", "points": [
    [3, "R Times Both Dead Times", "With no free slots a surge needing R rounds takes at least R(tau_pod + tau_node): 1,200 seconds for a thirtyfold surge against 360 with ample nodes."],
    [4, "The Fast Loop's Dead Time Is Not Its Own", "Nested, the pod autoscaler's effective dead time is its own plus the node autoscaler's: 3.33 times the ample-node time at 210-second nodes, 7.67 at 600."],
    [5, "The Cost of Nesting", "A node loop that saw the final need would take R tau_pod + tau_node, so nesting costs (R - 1) tau_node: 630 seconds at thirtyfold. No documented node loop can see the need, because the pod autoscaler does not know it either."],
    [6, "An Inverted Cascade", "Singular perturbation treats a fast loop as settled, and with nodes short the pod autoscaler does settle; the reduced model then predicts a node time per round. The pair is an inverted cascade: the slow loop is the fast loop's actuator."],
    [7, "Deadlines Alone, Liveness Together", "Each loop meets a deadline in isolation. With ample slots a thirtyfold surge is met in 360 seconds against 420, and a node loop that saw the need meets it in 570 against 670. Nested, the pair stays live, so a verifier that checks each deadline alone and liveness together passes everything, while the pair's own deadline grows with the surge."]
  ]},
  {"theme": "Headroom by the Round", "c": "peach", "points": [
    [8, "A Geometric Price for a Linear Saving", "Free slots covering c rounds remove c node waits at a price of n0 (g^c - 1) slots; removing every wait of a thirtyfold surge takes fourteen times the running pods."],
    [9, "Cliffs on the Frontier", "Just short of a step, more headroom can be slower: 53 slots take 1,290 seconds against 1,200 with none. The pod autoscaler sizes an early round from partly ready pods, and the shortfall costs a round. Robust in 30 of 30 timing variations, present only near rounds boundaries."],
    [10, "Node Size and Placeholder Pods", "Bin-packing remainders are headroom sized by node shape; placeholder pods refill one node time after use, covering the first rounds only."],
    [11, "A Buffer That Grows", "A capacity buffer sized as a percentage of current replicas is seen by the node loop as pending pods. The node loop orders nodes for the size the pod loop just set. A buffer of 10% cuts a thirtyfold surge from 1,200 to 990 seconds, and one of 800% reaches the 360 of ample nodes, paid at the peak instead of at rest."]
  ]},
  {"theme": "Headroom Left Behind", "c": "rose", "points": [
    [12, "A Memory of S + U", "The pod loop keeps a surge's pods for its stabilization window and the node loop keeps the emptied nodes for its unneeded time, fifteen minutes by default. A second surge inside that memory finds free slots, but only for the rounds it places before the nodes are deleted."],
    [13, "Remember with Pods", "Kept as pods, the same memory holds the same nodes and serves a second surge inside it at once, because ready pods skip the ramp. The default's 900 seconds as pods would serve every gap under 900 seconds immediately, where as nodes it takes 360 to 990."],
    [14, "Hold All or Nothing", "The node loop deletes the nodes a ramp's last round needs, because no pod has asked for them yet. For a known gap only two unneeded times are efficient: release at once, or hold through the gap and the ramp. The ten-minute default is efficient only for gaps under 630 seconds in the specimen."],
    [15, "Release or Hold", "With memoryless gaps before a repeat of the same surge, the cheapest unneeded time is zero or forever at every exchange rate; hold iff the spare nodes held through a mean gap cost less than every round's node wait."],
    [16, "Three Settings and a Cap", "The pod window is capped at an hour. With memoryless gaps the cheapest memory is none, an hour of pods, or an hour of pods and nodes kept until the next surge, chosen by two thresholds in the exchange rate."],
    [17, "A Rental with a Ramp", "With no model of the gap, holding for the break-even time, the rent that equals what it can save, costs at most twice the hindsight cost. That holds plainly for pods, and for nodes when the pod loop's window outlasts the ramp. A fixed default is the break-even for one price only, and that price grows with the spare nodes."],
    [18, "The Hazard Rule", "Keep the pods while the chance of a surge in the next second, priced at the cold time, exceeds a second of the spare nodes. A finite window is cheapest only where surges cluster: 487 seconds at Weibull shape 0.5, 25% below the cheaper end; memoryless or near-periodic gaps get none or the hour."],
    [19, "Past the Hour", "Kept as nodes beyond the window's hour, the memory follows a lagged rule that reads the gap's density at the deletion time and a ramp before it. It paid in four of nine cases run, by 0.3% to 9.7%, and only at exchange rates of 500 and above."]
  ]},
  {"theme": "The Tail and the Controller", "c": "mint", "points": [
    [20, "The Log Tames the Time", "With Pareto surge sizes the rounds have a geometric tail, and the mean nested time is finite at every exponent. It is 464 seconds at 1.5, 600 at 1 and 789 at the Borg trace's 0.69."],
    [21, "Not the Shortfall", "The pod-seconds served short keep the surge's own tail: 32,776 on average at 1.5, 716,771 at 1.1, no finite mean at or below 1. Nesting multiplies the node-wait part by 1/(1 - g^(1 - a)), 2 at an exponent of 2 and 14.9 at 1.1, and a sample's average reads low the heavier the tail."],
    [22, "A Frontier That Moves", "The cheapest headroom covers one round at an exponent of 3 and six at 1.1, 63 times the running pods, at a price of 100 slot-seconds per pod-second short. Each round keeps a fraction g^(1 - a) of the node-wait part, and at 1 no headroom bounds the cost."],
    [23, "A Controller That Reads the Tail", "Estimating the exponent after every surge and holding the optimal cover for it stays within 1.5% of knowing the exponent. Sizing from the largest surge seen costs 2.16 to 4.15 times as much."],
    [24, "A Cap That Hides the Transition", "Read as exact sizes, counts capped at the maximum replica count make a tail look lighter. At a cap of ten times the running pods, every exponent from 0.647 to 1 reads above 1. Below 1 the buffer pins at its limit, and only a bound on the surge accepted can answer the tail, a bound whose replica half is what hides the tail."]
  ]},
  {"theme": "In a Cluster", "c": "sky", "points": [
    [25, "Reading the Seam", "The rounds show as a staircase in the desired replica count, each step followed by unschedulable pods and nodes not yet started. The count of nodes scaled up marks orders, not capacity, so dead times are read from node and pod readiness."]
  ]}
]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**The Belief and the Rules**

1. The node autoscaler's FAQ sums the two controllers' reactions, a node and a pod as one round, about five minutes, and calls the node autoscaler the least significant factor. Its description of the pod autoscaler's timing disagrees with the pod autoscaler's own page.
2. The pod autoscaler counts not-yet-ready pods, pending ones included, at zero on scale-up; the node autoscaler adds nodes only for unschedulable pods. The fast loop cannot ask ahead, and the slow loop cannot see ahead.

**Every Round Waits**

3. With no free slots a surge needing R rounds takes at least {% katex() %}R(\tau_{\text{pod}} + \tau_{\text{node}}){% end %}: 1,200 seconds for a thirtyfold surge against 360 with ample nodes.
4. Nested, the pod autoscaler's effective dead time is its own plus the node autoscaler's: 3.33 times the ample-node time at 210-second nodes, 7.67 at 600.
5. A node loop that saw the final need would take {% katex() %}R\,\tau_{\text{pod}} + \tau_{\text{node}}{% end %}, so nesting costs {% katex() %}(R - 1)\,\tau_{\text{node}}{% end %}: 630 seconds at thirtyfold. No documented node loop can see the need, because the pod autoscaler does not know it either.
6. Singular perturbation treats a fast loop as settled, and with nodes short the pod autoscaler does settle; the reduced model then predicts a node time per round. The pair is an inverted cascade: the slow loop is the fast loop's actuator.
7. Each loop meets a deadline in isolation. With ample slots a thirtyfold surge is met in 360 seconds against 420, and a node loop that saw the need meets it in 570 against 670. Nested, the pair stays live, so a verifier that checks each deadline alone and liveness together passes everything, while the pair's own deadline grows with the surge.

**Headroom by the Round**

8. Free slots covering c rounds remove c node waits at a price of {% katex() %}n_0 (g^c - 1){% end %} slots; removing every wait of a thirtyfold surge takes fourteen times the running pods.
9. Just short of a step, more headroom can be slower: 53 slots take 1,290 seconds against 1,200 with none. The pod autoscaler sizes an early round from partly ready pods, and the shortfall costs a round. Robust in 30 of 30 timing variations, present only near rounds boundaries.
10. Bin-packing remainders are headroom sized by node shape; placeholder pods refill one node time after use, covering the first rounds only.
11. A capacity buffer sized as a percentage of current replicas is seen by the node loop as pending pods. The node loop orders nodes for the size the pod loop just set. A buffer of 10% cuts a thirtyfold surge from 1,200 to 990 seconds, and one of 800% reaches the 360 of ample nodes, paid at the peak instead of at rest.

**Headroom Left Behind**

12. The pod loop keeps a surge's pods for its stabilization window and the node loop keeps the emptied nodes for its unneeded time, fifteen minutes by default. A second surge inside that memory finds free slots, but only for the rounds it places before the nodes are deleted.
13. Kept as pods, the same memory holds the same nodes and serves a second surge inside it at once, because ready pods skip the ramp. The default's 900 seconds as pods would serve every gap under 900 seconds immediately, where as nodes it takes 360 to 990.
14. The node loop deletes the nodes a ramp's last round needs, because no pod has asked for them yet. For a known gap only two unneeded times are efficient: release at once, or hold through the gap and the ramp. The ten-minute default is efficient only for gaps under 630 seconds in the specimen.
15. With memoryless gaps before a repeat of the same surge, the cheapest unneeded time is zero or forever at every exchange rate; hold iff the spare nodes held through a mean gap cost less than every round's node wait.
16. The pod window is capped at an hour. With memoryless gaps the cheapest memory is none, an hour of pods, or an hour of pods and nodes kept until the next surge, chosen by two thresholds in the exchange rate.
17. With no model of the gap, holding for the break-even time, the rent that equals what it can save, costs at most twice the hindsight cost. That holds plainly for pods, and for nodes when the pod loop's window outlasts the ramp. A fixed default is the break-even for one price only, and that price grows with the spare nodes.
18. Keep the pods while the chance of a surge in the next second, priced at the cold time, exceeds a second of the spare nodes. A finite window is cheapest only where surges cluster: 487 seconds at Weibull shape 0.5, 25% below the cheaper end; memoryless or near-periodic gaps get none or the hour.
19. Kept as nodes beyond the window's hour, the memory follows a lagged rule that reads the gap's density at the deletion time and a ramp before it. It paid in four of nine cases run, by 0.3% to 9.7%, and only at exchange rates of 500 and above.

**The Tail and the Controller**

20. With Pareto surge sizes the rounds have a geometric tail, and the mean nested time is finite at every exponent. It is 464 seconds at 1.5, 600 at 1 and 789 at the Borg trace's 0.69.
21. The pod-seconds served short keep the surge's own tail: 32,776 on average at 1.5, 716,771 at 1.1, no finite mean at or below 1. Nesting multiplies the node-wait part by {% katex() %}1/(1 - g^{1-a}){% end %}, 2 at an exponent of 2 and 14.9 at 1.1, and a sample's average reads low the heavier the tail.
22. The cheapest headroom covers one round at an exponent of 3 and six at 1.1, 63 times the running pods, at a price of 100 slot-seconds per pod-second short. Each round keeps a fraction {% katex() %}g^{1-a}{% end %} of the node-wait part, and at 1 no headroom bounds the cost.
23. Estimating the exponent after every surge and holding the optimal cover for it stays within 1.5% of knowing the exponent. Sizing from the largest surge seen costs 2.16 to 4.15 times as much.
24. Read as exact sizes, counts capped at the maximum replica count make a tail look lighter. At a cap of ten times the running pods, every exponent from 0.647 to 1 reads above 1. Below 1 the buffer pins at its limit, and only a bound on the surge accepted can answer the tail, a bound whose replica half is what hides the tail.

**In a Cluster**

25. The rounds show as a staircase in the desired replica count, each step followed by unschedulable pods and nodes not yet started. The count of nodes scaled up marks orders, not capacity, so dead times are read from node and pod readiness.

</details>

**Compute it.** For every pair of loops in which one acts through the other, take the largest surge you plan for. Compute the rounds a saturated metric needs to meet it. Multiply by the sum of the two dead times; that is the time with no spare capacity. Then compute the free slots that cover each round, {% katex() %}n_0(g^c - 1){% end %}, and decide how many rounds of headroom are worth holding idle. Check that the headroom you hold is not a few slots short of a step. If your surges recur at a known gap, either keep the surge's pods through the gap or release them at once; a memory kept as empty nodes has to cover the ramp as well, {% katex() %}(R-1)\,\tau_{\text{pod}}{% end %} past the gap. If they do not, price a second short of capacity in node-seconds. Then keep the memory in the workload's own scale-down window first, for the break-even {% katex() %}S_{\text{be}} = \nu C/N_s{% end %} up to the hour the API allows, and in the cluster's unneeded time only beyond that. If the record of gaps shows surges clustering, set the window where their hazard falls to {% katex() %}N_s/(\nu C){% end %}.

Each loop answers within seconds. The surge waits for both of them, once per round.

---
<sup>[1]</sup> Simon, H.A. (1962). *The Architecture of Complexity.* Proceedings of the American Philosophical Society 106, 467-482.

<sup>[2]</sup> Ando, A. & Simon, H.A. (1961). *Aggregation of Variables in Dynamic Systems.* Econometrica 29(2), 111-138.

<sup>[3]</sup> The Kubernetes Authors (2026). *Cluster Autoscaler documentation.* Kubernetes SIG Autoscaling: the *FAQ*, including its table of parameters, and the proposal on monitoring metrics.

<sup>[4]</sup> The Kubernetes Authors (2026). *Kubernetes documentation: autoscaling, scheduling and metrics.* kubernetes.io, pages *Horizontal Pod Autoscaling*, the *HorizontalPodAutoscaler v2* API reference (the scale-down stabilization window), *Resource Bin Packing* and *Kubernetes Metrics Reference*.

<sup>[5]</sup> Karpenter Authors (2026). *Karpenter documentation,* pages *Scheduling* (section "kube-scheduler settings"), *Disruption* (consolidation defaults and NodePool disruption budgets), *Settings* (batching parameters) and *CapacityBuffers*. karpenter.sh; Karpenter core is a Kubernetes SIG Autoscaling project.

<sup>[6]</sup> Kokotovic, P.V., Khalil, H.K. & O'Reilly, J. (1986). *Singular Perturbation Methods in Control: Analysis and Design.* Academic Press; reprinted by SIAM, 1999.

<sup>[7]</sup> Koymans, R. (1990). *Specifying Real-Time Properties with Metric Temporal Logic.* Real-Time Systems 2(4), 255-299. doi:10.1007/BF01995674.

<sup>[8]</sup> Yu, Y., Manolios, P. & Lamport, L. (1999). *Model Checking TLA+ Specifications.* Correct Hardware Design and Verification Methods (CHARME 1999), Lecture Notes in Computer Science 1703, 54-66. doi:10.1007/3-540-48153-2_6.

<sup>[9]</sup> The Kubernetes Authors (2026). *CapacityBuffer API.* Cluster Autoscaler proposal, alpha in 1.34 and beta in 1.35, and the buffer controller of the Cluster Autoscaler 1.35 release. Kubernetes SIG Autoscaling.

<sup>[10]</sup> The Kubernetes Authors (2026). *Kubernetes 1.37.* The Kubernetes project, with the *Kubernetes API* reference (the scale subresource) and the scheduler's default scoring strategy.

<sup>[11]</sup> Karlin, A.R. and coauthors. Karlin, A.R., Manasse, M.S., Rudolph, L. & Sleator, D.D. (1988). *Competitive Snoopy Caching.* Algorithmica 3, 79-119. doi:10.1007/BF01762111. And Karlin, A.R., Manasse, M.S., McGeoch, L.A. & Owicki, S. (1994). *Competitive randomized algorithms for nonuniform problems.* Algorithmica 11(6), 542-571. doi:10.1007/BF01189993.

<sup>[12]</sup> Two works on power management. Šimunić, T., Benini, L., Glynn, P. & De Micheli, G. (2001). *Event-Driven Power Management.* IEEE Transactions on Computer-Aided Design of Integrated Circuits and Systems 20(7), 840-857. And Lin, M., Wierman, A., Andrew, L.L.H. & Thereska, E. (2011). *Dynamic right-sizing for power-proportional data centers.* Proceedings of IEEE INFOCOM 2011, 1098-1106. doi:10.1109/INFCOM.2011.5934885.

<sup>[13]</sup> Tirmazi, M., Barker, A., Deng, N., Haque, M.E., Qin, Z.G., Hand, S., Harchol-Balter, M. & Wilkes, J. (2020). *Borg: the Next Generation.* Proceedings of the Fifteenth European Conference on Computer Systems (EuroSys 2020), 1-14. doi:10.1145/3342195.3387517.

<sup>[14]</sup> Akbari, S., Lazreg, Y., Malekabbasi, M. & Hauswirth, M. (2026). *Characterizing Serverless Workloads: A Large-Scale Analysis of Function-as-a-Service Platforms.* arXiv 2611.05081, Section 4.1 and Figure 2.

<sup>[15]</sup> Shahrad, M., Fonseca, R., Goiri, Í., Chaudhry, G., Batum, P., Cooke, J., Laureano, E., Tresness, C., Russinovich, M. & Bianchini, R. (2020). *Serverless in the Wild: Characterizing and Optimizing the Serverless Workload at a Large Cloud Provider.* Proceedings of the USENIX Annual Technical Conference (USENIX ATC 2020), 205-218. Data: Microsoft, *Azure Functions trace 2019*, github.com/Azure/AzurePublicDataset, CC BY 4.0.

<sup>[16]</sup> Clauset, A., Shalizi, C.R. & Newman, M.E.J. (2009). *Power-Law Distributions in Empirical Data.* SIAM Review 51(4), 661-703. doi:10.1137/070710111.

<sup>[17]</sup> Kephart, J.O. & Chess, D.M. (2003). *The Vision of Autonomic Computing.* IEEE Computer 36(1), 41-50. doi:10.1109/MC.2003.1160055.

<sup>[18]</sup> Hill, B.M. (1975). *A Simple General Approach to Inference About the Tail of a Distribution.* The Annals of Statistics 3(5), 1163-1174. doi:10.1214/aos/1176343247.

<sup>[19]</sup> Ashby, W.R. (1956). *An Introduction to Cybernetics.* Chapman & Hall, London; chapter 11, Requisite Variety, section 11/7. Quoted from the electronic edition of Principia Cybernetica.

<sup>[20]</sup> Balakrishnan, H., Padmanabhan, V.N., Seshan, S. & Katz, R.H. (1997). *A Comparison of Mechanisms for Improving TCP Performance over Wireless Links.* IEEE/ACM Transactions on Networking 5(6), 756-769. doi:10.1109/90.650137.
