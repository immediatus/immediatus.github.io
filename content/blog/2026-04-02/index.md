+++
authors = ["Yuriy Polyulya"]
title = "The Stochastic Tax — AI Doesn't Escape the Frontier: It Just Navigates It Differently"
description = "AI expands the achievable region on new axes (accuracy, explainability, privacy) and automates navigation along them, but the frontier still holds. Compression moves along the accuracy/latency trade-off without dissolving it. A multi-objective RL navigator learns to find Pareto-optimal operating points that already exist. The stochastic tax is what learning costs: fidelity gap between model and explanation, exploration budget spent acquiring policy knowledge, privacy budget that degrades accuracy under formal data-use constraints. All three stack on top of the physics and logical taxes already owed."
date = 2026-04-02
updated = 2026-12-22
slug = "architecture-compromise-part4-ai-changes-map"
draft = false

[taxonomies]
tags = ["distributed-systems", "ai", "trade-offs", "optimization"]
series = ["architecture-of-compromise"]

[extra]
toc = false
series_order = 4
series_title = "The Architecture of Compromise: A Geometric Framework for Pricing Distributed Trade-offs"
series_description = """<div class="series-lede">A common illusion in distributed systems design is that you get to choose whether to pay the tax, when a formal proof already decided the only real choice is which currency it's paid in.</div>A standalone thinking framework for distributed engineers. Perfect systems do not exist, and the reason is a formal proof of impossibility, whatever the engineers' skill. This series turns that formal result into a practical instrument: the achievable region that defines what is possible, the Pareto frontier where genuine trade-offs live, and a decision framework for choosing your operating point deliberately."""
katex = true
+++

## Two Roles, One Geometry

The rate limiter's RL navigator was proposing a 30ms sync interval during a traffic spike. The formal shield intercepted it and substituted 50ms, the derived floor. The 30ms proposal cleared the 25ms heuristic floor (half the formal minimum, accounting for measurement error) and violated the 50ms formal floor. The navigator had learned that tighter sync intervals reduce quota-enforcement lag during spikes. Its world model did not account for the one-way delay that sets a floor under the age of every view, or for the exchange work that each shorter interval adds to the regional leaders. The shield's job is precisely this: reject proposals that optimize for a learned proxy while violating a derived constraint. Shield activation that week was 22%: roughly 1 in 5 proposals rejected. No alert fired, because the shield was working as designed. What no alert captured was that the navigator's world model had drifted two weeks earlier, and it had been operating on a hallucinated frontier the entire time, regularly proposing configurations that only existed in its outdated model of the cluster. Every executed setting stayed safe, and nothing on the dashboard showed that the navigator behind the shield was getting worse.

The incident shows both things AI does when it enters a distributed system. First, it *expands the map*: accuracy, explainability, privacy, and model freshness become new axes in the design space. The achievable region gains dimensions, the Pareto frontier becomes a higher-dimensional surface, and the impossibility results from [The Impossibility Tax](@/blog/2026-03-14/index.md) and the taxes from [The Physics Tax](@/blog/2026-03-20/index.md) still apply on every classical axis. The new axes are bounded by information theory and current hardware, limits that research can move and that still act as hard constraints at runtime.

Second, AI *navigates the map*. Where a human engineer once chose a static operating point on the frontier, a learning agent shifts the operating point at runtime in response to observed conditions. The frontier stays where it was, and the navigator moves along it.

Neither role exempts AI from the physics, because AI systems are distributed systems. An inference server pays the tail-latency tax: fan-out across a model ensemble compounds the way microservice fan-out does, and coordinated omission produces the same optimistic P50 figures. Synchronizing weights across model replicas is a coherency cost too, of a different kind from the per-request {% katex() %}\kappa{% end %}, and the next section keeps the two apart.

**Where the series stands entering this post.** The cumulative tax vector {% katex() %}\mathbf{T}{% end %} now has two measured components: {% katex() %}\mathbf{T}_{\text{phys}} = (\alpha, \kappa, \text{fan-out depth}){% end %} from [The Physics Tax](@/blog/2026-03-20/index.md) and {% katex() %}\mathbf{T}_{\text{logic}} = (\beta, L \times n_{\text{RTT}}, O_{\text{protocol}}){% end %} from [The Logical Tax](@/blog/2026-03-27/index.md), extended to {% katex() %}(\beta, L \times n_{\text{RTT}}, O_{\text{protocol}}, \Delta T_{\text{merge}}, \Delta X_{\text{GC}}){% end %} for conflict-free merge deployments where {% katex() %}\beta \approx 0{% end %} and the deferred read-path merge cost is the dominant term. Both contract the Pareto frontier {% katex() %}\mathcal{F}{% end %} of the achievable region {% katex() %}\Omega{% end %} inward. AI does two things to this geometry simultaneously: it expands {% katex() %}\Omega{% end %} by adding new axes (accuracy, explainability, privacy), and it provides new runtime instruments to navigate {% katex() %}\mathcal{F}{% end %}. 

This post adds the third measured tax component: {% katex() %}\mathbf{T}_{\text{stoch}} = (\mathrm{FG}_{\text{model}}, B_{\text{explore}}){% end %}: world model fidelity gap and exploration budget. {% katex() %}\mathrm{FG}_{\text{model}}{% end %} is the operational component: how well the deployed system's model of its own behavior matches actual infrastructure behavior. A second quantity, {% katex() %}\mathrm{FG}_{\text{explain}}{% end %}, how well a post-hoc explanation method (LIME, SHAP) approximates the model's output for regulatory purposes, is addressed in the Capability vs. Explainability section as a governance premium: you pay {% katex() %}\mathrm{FG}_{\text{model}}{% end %} to keep the system running, and you pay {% katex() %}\mathrm{FG}_{\text{explain}}{% end %} to keep the system legal. Only {% katex() %}\mathrm{FG}_{\text{model}}{% end %} is a component of the operational tax vector.

When a differential-privacy mechanism is deployed, the privacy budget {% katex() %}\epsilon{% end %} caps the accuracy the system can reach with a given amount of data: a stricter privacy requirement (smaller {% katex() %}\epsilon{% end %}, more noise per output) degrades gradient signal. Both the Laplace mechanism (noise scale {% katex() %}\Delta f / \epsilon{% end %}) and the Gaussian mechanism (noise {% katex() %}\sigma \propto \Delta f / \epsilon{% end %}) inject noise proportional to {% katex() %}1/\epsilon{% end %}, so the noise variance scales as {% katex() %}\epsilon^{-2}{% end %}. When that noise is added to every record and averaged away, as in local differential privacy, the data volume needed for a given signal-to-noise ratio (the sample complexity) also scales as {% katex() %}\epsilon^{-2}{% end %}. Moving from {% katex() %}\epsilon = 1{% end %} to {% katex() %}\epsilon = 0.1{% end %} then raises the variance by a factor of 100 and the data requirement by the same factor. A central mechanism that adds noise once to an aggregate needs less data, with a {% katex() %}1/\epsilon{% end %} dependence when it estimates a mean. Like an SLA floor, the cap is stated as an Assumed Constraint in the ADR, outside the measured tax vector. Pricing it formally requires specifying a DP mechanism and a sensitivity model, which is outside the scope of this series.

---

## AI Expands the Map

The physics taxes from [The Physics Tax](@/blog/2026-03-20/index.md) are hardware-determined: physical coherency floor {% katex() %}\kappa{% end %}, tail-latency fan-out, the {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} throughput ceiling, all costs priced in nanoseconds and node counts. The logical taxes from [The Logical Tax](@/blog/2026-03-27/index.md) are protocol-determined: {% term(url="@/blog/2026-03-27/index.md", def="Round-Trip Time: P99 inter-node communication latency, the unit L that prices consistency guarantees in the consistency partial order") %}RTT{% end %} pricing at each consistency level, logical coherency overhead {% katex() %}\beta{% end %} set by consensus protocol choice, all costs priced in round-trips and {% katex() %}N_{\max}{% end %}. AI introduces a third category: **the Stochastic Tax**, whose costs come from uncertainty, whatever the hardware or protocol design. Accuracy degrades with compression because the model is a learned approximation with irreducible error. Privacy guarantees require noise that corrupts gradient signal. Explanation fidelity decreases as model complexity increases. Each is a cost paid for operating in a domain where the mapping from input to output is not analytically known. The Stochastic Tax has two components: the world model fidelity gap {% katex() %}\mathrm{FG}_{\text{model}}{% end %} and the exploration budget {% katex() %}B_{\text{explore}}{% end %}. Both are structurally unavoidable on every request that routes through a stochastic node, both expressible in production units, though with different measurement maturity.

The distinction between the first two taxes and the stochastic tax runs deeper than measurement difficulty. Physics taxes and logical taxes are properties of the system, charged regardless of what anyone knows: {% katex() %}\kappa{% end %} is a real cost whether or not you have run a load test, and {% katex() %}\beta{% end %} is paid whether or not you have characterized your consensus protocol. The stochastic tax is **epistemic**: it is charged at a rate set by the gap between your model of the system and the system's actual behavior. The limit is no longer the speed of light or the cost of agreement. It is the accuracy of a representation, and that changes how the tax behaves. {% katex() %}\mathbf{T}_{\text{phys}}{% end %} and {% katex() %}\mathbf{T}_{\text{logic}}{% end %} are constants you pay at the door, fixed at architecture time. {% katex() %}\mathbf{T}_{\text{stoch}}{% end %} is a variable-rate obligation: {% katex() %}\mathrm{FG}_{\text{model}}{% end %} is the current interest rate on your epistemic debt, and {% katex() %}B_{\text{explore}}{% end %} is the principal payment that keeps it from compounding. Stop paying {% katex() %}B_{\text{explore}}{% end %} (stop retraining, stop exploration, stop monitoring) and {% katex() %}\mathrm{FG}_{\text{model}}{% end %} grows, because the system keeps changing while the model does not.

The pricing units differ from the logical taxes' round-trip multiples: stochastic taxes denominate inference latency in absolute compute time, where the logical taxes use network RTT. Accuracy, fidelity, and privacy budget are the currency. The physics and logical taxes continue to apply on every classical axis underneath. Operationally, a team deploying an RL navigator carries two invoices at once: the classical coordination taxes measured against the hardware, and the stochastic taxes measured against the model's representational accuracy.

**Stochastic Nodes in the Distributed Graph.** A classical distributed node has a deterministic transfer function: given the same input and state, it produces the same output. An AI inference node is a *stochastic node*: its output is drawn from a learned probability distribution {% katex() %}\mathcal{P}(\hat{y} \mid x, \theta){% end %} parameterized by weights {% katex() %}\theta{% end %}.

The weights {% katex() %}\theta{% end %} are shared state in the deployment-plane sense. In a fleet of ten inference workers serving one model, every weight update (a retraining job, a hot-reload, a model version promotion) must reach all ten workers consistently before any of them serves the new version. That propagation is a coordination operation: it has a roll-out window, a version-check round-trip, and a warm-up cost before the new weights are live everywhere. The deployment transfer cost {% katex() %}D_\theta{% end %} for a model fleet is non-zero and measurable: it is proportional to model size, the gigabytes transferred to each worker. The fleet rollout window built on it grows with worker count (how many nodes must receive the new version before the rollout is complete) through the deployment topology. A 7B-parameter LLM pushed to 50 GPU workers on a weekly retraining schedule has a heavier deployment load than a 50MB gradient-boosted tree pushed to 10 CPU workers monthly. The physics taxes stay when a stochastic node enters the graph, and they acquire a new cost term denominated in model bytes and update frequency, where the logical taxes count Raft quorum round trips.

{% katex() %}D_\theta{% end %} is a deployment-plane cost. A rollout blocks the rollout process while the serving process keeps running, so the cost appears in rollout latency and never in per-request P99. {% katex() %}\mathbf{T}_{\text{stoch}} = (\mathrm{FG}_{\text{model}}, B_{\text{explore}}){% end %} captures only what is paid on every inference request. The two-plane accounting below separates the two planes.

<details>
<summary>Cross-series numbering reference: Definitions and Propositions from prior posts</summary>

Note: the series uses a continuous numbering scheme across posts. Definitions 1–9 and Propositions 1–5 appear in [The Impossibility Tax](@/blog/2026-03-14/index.md). Propositions 6 and 7 (Coordinated Omission Bias) and Definitions 10–13 appear in [The Physics Tax](@/blog/2026-03-20/index.md). Propositions 8 and 8a and Definitions 14–16 appear in [The Logical Tax](@/blog/2026-03-27/index.md). This post states the two-plane accounting and the AI serving frontier as model assumptions. It introduces Propositions 9 (Attribution Intractability), 10 (Rashomon Multiplicity), and 11 (Multi-Objective Frontier Convergence), and Definitions 17 (Fidelity Gap), 18 (Exploration Budget), 19 (Hypervolume Indicator), 20 (World Model Fidelity Gap), 21 (Safety Envelope), 22 (Environmental Variance), and 23 (Compaction Debt). Note: the World Model Fidelity Gap (Definition 20) measures the accuracy of the navigator's world model, an epistemic cost. Any coherency overhead that the telemetry infrastructure adds to the cluster it measures is a physical cost of a different kind. The two contract the frontier independently, and neither subsumes the other.

</details>

<span id="two-plane"></span>
<details>
<summary>Model assumption. Two-Plane Architecture: AI-augmented distributed systems decompose into disjoint operational and deployment coordination planes with different scaling laws</summary>

**Model assumption:** Two-Plane Architecture

An AI-augmented distributed system has two distinct cost planes that cannot be merged into a single scaling model.

The **operational plane** is charged on every inference request. Its costs accumulate quadratically with node count at the current request rate:

{% katex(block=true) %}
C_{\text{operational}}(N, \lambda) = \lambda \cdot \left[\frac{\alpha(N-1) + \kappa N(N-1)}{\gamma} + T(m, H) + p_{\text{explore}}\, C_{\text{explore}}\right]
{% end %}

Dividing the USL terms by the single-node rate {% katex() %}\gamma{% end %} turns them into seconds of coordination per request, the unit of {% katex() %}T(m, H){% end %}. The last term is the per-request exploration cost, so the factor {% katex() %}\lambda{% end %} turns it into {% katex() %}B_{\text{explore}} = p_{\text{explore}} \times C_{\text{explore}} \times \lambda{% end %} (Definition 18) without counting the request rate twice. The fidelity gap {% katex() %}\mathrm{FG}_{\text{model}}{% end %} is also charged on the operational plane, but it is a volume of hallucinated operating points (Definition 20), so it travels beside this latency sum as a separate coordinate of {% katex() %}\mathbf{T}_{\text{stoch}}{% end %} and is never added to it.

The **deployment plane** is charged on every model update. Its costs grow with worker count through the topology factor at the retraining cadence:

{% katex(block=true) %}
C_{\text{deployment}}(N_{\text{workers}}, \rho) = \rho \cdot D_\theta \cdot f(N_{\text{workers}},\, \text{topo})
{% end %}

**Formal Constraint:** The two planes are dimensionally disjoint. Operational costs are denominated in per-request throughput loss and latency. Deployment costs are denominated in per-update rollout window duration. No cost term belongs to both planes.

**Engineering Translation:** A load test exposes the operational plane. A deployment pipeline exposes the deployment plane. The operational plane degrades with quadratic coordination overhead per node at serving rate, while the deployment plane scales with topology factor {% katex() %}f(N_{\text{workers}},\, \text{topo}){% end %} at update cadence. Conflating the two produces an architectural model with the wrong scaling exponent for at least one of the costs it contains.

</details>

<span id="two-plane-separation"></span>
<details>
<summary>Model assumption. Two-Plane Separation: operational and deployment costs are disjoint and must not be combined in a single tax vector</summary>

**Model assumption:** Two-Plane Separation

The achievable region framework tracks costs on two disjoint planes. A cost belongs to exactly one plane.

| Cost | Plane | Clock | Observable in | Part of tax vector? |
| :--- | :--- | :--- | :--- | :--- |
| {% katex() %}\kappa{% end %} (write-path coherency) | Operational | Per-request | Load-test throughput curve | {% katex() %}\mathbf{T}_{\text{phys}}{% end %} |
| {% katex() %}\alpha{% end %} (contention) | Operational | Per-request | USL fit at varying N | {% katex() %}\mathbf{T}_{\text{phys}}{% end %} |
| {% katex() %}\beta{% end %} (logical coherency) | Operational | Per-request | Consensus round-trip measurement | {% katex() %}\mathbf{T}_{\text{logic}}{% end %} |
| {% katex() %}T(m, H){% end %} (inference latency) | Operational | Per-request | P99 latency histogram | Operational, not a {% katex() %}\mathbf{T}_{\text{stoch}}{% end %} component |
| {% katex() %}\mathrm{FG}_{\text{model}}{% end %} (fidelity gap) | Operational | Per-request | Shadow-mode divergence measurement | {% katex() %}\mathbf{T}_{\text{stoch}}{% end %} |
| {% katex() %}B_{\text{explore}}{% end %} (exploration budget) | Operational | Per-request | Bandit regret accounting | {% katex() %}\mathbf{T}_{\text{stoch}}{% end %} |
| {% katex() %}D_\theta{% end %} (deployment transfer cost) | **Deployment** | Per-update | Rollout pipeline latency: {% katex() %}B_{\text{deploy}}{% end %} scales with topology factor {% katex() %}f(N_{\text{workers}},\, \text{topo}){% end %} | **Not in any tax vector** |
| Rollout window duration | **Deployment** | Per-update | Deployment pipeline observability | **Not in any tax vector** |
| Weight warm-up cost | **Deployment** | Per-update | Inference latency spike post-deploy | **Not in any tax vector** |

**Formal Constraint:** The operational tax vector is:
{% katex(block=true) %}
\mathbf{T}_{\text{operational}} = \mathbf{T}_{\text{phys}} \oplus \mathbf{T}_{\text{logic}} \oplus \mathbf{T}_{\text{stoch}}
{% end %}

Deployment-plane costs are tracked in a separate deployment budget {% katex() %}B_{\text{deploy}} = D_\theta \times f(N_{\text{workers}},\, \text{topo}){% end %}, which denominates in rollout latency and deployment pipeline capacity. Per-request throughput and P99 stay in the operational budget.

**Engineering Translation:** If a load test captures {% katex() %}D_\theta{% end %} interference (e.g., a weight rollout fires mid-test), the resulting {% katex() %}\kappa{% end %} fit is contaminated: it reflects a transient deployment event and overstates the structural per-request cost. Schedule load tests outside deployment windows, or use shadow-mode weight loading that does not interrupt the serving path. A birth certificate (the record of the coefficients measured at commissioning and the assumptions behind them) needs an entry for {% katex() %}D_\theta{% end %}, and that entry belongs in the deployment pipeline ADR, apart from the per-request Pareto Ledger. The separation holds while the retraining duty cycle is low. The deployment-operational bleed below gives the threshold where it fails.

</details>

**Core principle: the deployment-operational bleed.** The two-plane separation is a precision instrument, and it can fail. It holds when deployment events are rare interruptions. It breaks down under high-frequency learning, and when it breaks, the physics are identical to the operational taxes this series has been quantifying throughout.

Pushing multi-gigabyte neural network weights to a fleet of inference workers is physically the same operation as a heavy LSM compaction flush. Both saturate the NIC and the memory bus during their execution window. Both raise the effective {% katex() %}\kappa{% end %} and the environmental variance {% katex() %}\sigma_{\text{env}}{% end %} (the spread of {% katex() %}\kappa{% end %} across measurement windows, Definition 22) for every serving process sharing those resources. The difference is controllability: LSM compaction is an internal process the scheduler can defer, and weight rollout is an externally-triggered event the serving process cannot resist. For a 7B-parameter model at 16-bit precision (14 GB) pushed to a 50-worker fleet over a 10 Gbps deployment NIC, {% katex() %}B_{\text{deploy}} = 14\,\text{GB} \times 50 / 1.25\,\text{GB/s} = 560{% end %} seconds under unicast. During that window the deployment NIC competes with consensus round-trip traffic, and the memory bus competes with inference batch allocation. The {% katex() %}\kappa{% end %} recorded on the birth certificate is the idle-state value, which is lower than {% katex() %}\kappa_{\text{rollout}} = \kappa + \Delta\kappa_{D_\theta}{% end %}, the elevated value the rollout is causing.

The NIC saturation window is the visible part of the deployment tax. There is a second, less visible contribution: **GPU memory pressure on the inference workers themselves**. On a cloud GPU inference node (A100 or H100, 80 GB HBM), the on-device memory pool is shared between model weights, the KV-cache for in-flight requests, and any activation buffers for concurrent batches. When incoming model weights stream into device memory during a rolling deployment, the GPU memory allocator must evict KV-cache pages to make room. An in-flight request that loses its cached context must recompute it from scratch on the next token, a cost that appears in P99 as an irregular latency spike, uncorrelated with any visible network event from the client's perspective. The weights arrived intact. The fault lies in the **eviction policy**: the allocator resolved contention by discarding the KV-cache state of live requests. The spike adds to {% katex() %}\sigma_{\text{env}}{% end %}, leaves {% katex() %}\kappa{% end %} unchanged, and lasts only while the deployment overlaps serving. A baseline measured during that overlap carries the eviction artifact in its P99 tail, so every baseline records whether a deployment event, model weight load, or KV-cache eviction spike was active during its window.

The threshold:

{% katex(block=true) %}
\frac{B_{\text{deploy}}}{T_{\text{retrain}}} > 0.10
{% end %}

The 10% line is a working value of this series. Above it, {% katex() %}D_\theta{% end %} bleeds into {% katex() %}\sigma_{\text{env}}{% end %} as periodic jitter. The deployment and operational planes are no longer disjoint in measurement terms, even though they remain conceptually distinct. The birth certificate Assumed Constraints field must list the retraining cadence and rollout window alongside {% katex() %}\kappa{% end %}, and the {% katex() %}\sigma_{\text{env}}{% end %} entry must note whether it includes the deployment-bleed contribution.

**PACT: the four-axis operating model.** The operational tax components of an AI-augmented distributed system decompose onto four axes: **P**redictability, **A**ccuracy, **C**ost, **T**ime, formalized as **PACT**. Each axis maps to notation already established. **Accuracy** maps to {% katex() %}\mathrm{FG}_{\text{model}}{% end %}: the fidelity gap between the navigator's learned world model and the current data distribution, which makes gradient staleness formal and measurable. When {% katex() %}\mathrm{FG}_{\text{model}}{% end %} exceeds the safety envelope, the policy is operating on a hallucinated distribution and inference outputs are systematically off-distribution regardless of P99. **Cost** maps to the {% katex() %}\alpha{% end %} and {% katex() %}\kappa{% end %} components of {% katex() %}\mathbf{T}_{\text{phys}}{% end %} and {% katex() %}D_\theta{% end %}: contention and coherency overhead that compound quadratically with node count, plus the per-update deployment transfer cost that bleeds into {% katex() %}\sigma_{\text{env}}{% end %} above the 10% duty-cycle threshold. **Time** maps to {% katex() %}T(m, H){% end %}: P99 inference latency on hardware {% katex() %}H{% end %}, which compression and speculative decoding navigate, and which couples to the downstream consistency tax through scatter-gather fan-out on every composite request. **Predictability** maps to {% katex() %}B_{\text{explore}}{% end %} and {% katex() %}\sigma_{\text{env}}{% end %}: the exploration budget determines output variance under non-greedy actions. Environmental jitter determines P99 tail stability across hardware instances and retraining cycles.

The four axes are not independent. A rising {% katex() %}\mathrm{FG}_{\text{model}}{% end %} (degrading Accuracy) compounds into a Predictability failure: distribution shift makes output variance uncontrollable precisely when the serving fleet is under heaviest load, the same condition that drives {% katex() %}\sigma_{\text{env}}{% end %} up. A Cost reduction via aggressive sharding can partition the action space, inflating {% katex() %}B_{\text{explore}}{% end %} and degrading Predictability. Balancing inference P99s against gradient staleness is a feasibility problem over all four PACT dimensions simultaneously: the system must stay within SLA bounds on all four axes at once, and the axes pull against each other at every operating point.

**The Deployment Budget Ledger.** The two-plane separation places {% katex() %}D_\theta{% end %} on the deployment plane, outside the operational tax vector. That separation is only useful if {% katex() %}D_\theta{% end %} is actually measured. The calculation protocol follows.

{% katex() %}D_\theta{% end %} is the time to push one copy of the model weights to one worker at full deployment-pipe bandwidth. It is a per-worker transfer time and has nothing in common with a coherency coefficient:

{% katex(block=true) %}
D_\theta = \frac{\theta_{\text{bytes}}}{BW_{\text{deploy}}}
{% end %}

where {% katex() %}\theta_{\text{bytes}}{% end %} is the serialized model checkpoint size (parameter count {% katex() %}\times{% end %} bytes-per-parameter) and {% katex() %}BW_{\text{deploy}}{% end %} is the per-node bandwidth available for weight transfer. The fleet rollout window is no fixed linear function of {% katex() %}N_{\text{workers}}{% end %}. The deployment topology determines it, because the topology sets how many serial transfer rounds run before every worker holds the new weights:

{% katex(block=true) %}
B_{\text{deploy}}(\text{topo}) = D_\theta \times f(N_{\text{workers}},\, \text{topo})
{% end %}

The topology factor {% katex() %}f{% end %} compresses wall-clock time by exploiting parallelism that a source-serialized unicast push cannot achieve:

| Topology | {% katex() %}f(N,\, \text{topo}){% end %} | Wall-clock scaling | Representative systems |
| :--- | :--- | :--- | :--- |
| Unicast (hub-and-spoke) | {% katex() %}N{% end %} | {% katex() %}O(N){% end %} | Small fleets ({% katex() %}\leq{% end %} 10). Version mixing unacceptable |
| Tree-based ({% katex() %}k{% end %}-ary) | {% katex() %}k \times \lceil \log_k N \rceil{% end %} | {% katex() %}O(\log N){% end %} | Medium fleets. Dragonfly supernode layer |
| Ring broadcast (pipelined) | {% katex() %}\approx 1{% end %} | {% katex() %}O(1){% end %} | Inference deployment: immutable weights pushed from a central registry to {% katex() %}N{% end %} workers. One pass around the ring suffices |
| Ring All-Reduce (NCCL) | {% katex() %}2(N-1)/N \approx 2{% end %} | {% katex() %}O(1){% end %} | Decentralized federated training: gradient aggregation requires Reduce-Scatter then All-Gather (two passes). Restricted to the training plane |
| P2P (BitTorrent-style) | {% katex() %}\approx 1{% end %} | {% katex() %}O(1){% end %} | Large fleets. Each receiver becomes a seeder |

Under unicast, the deployment source serializes {% katex() %}N{% end %} pushes from a single origin: {% katex() %}B_{\text{deploy}} = D_\theta \times N{% end %}. Under a binary tree ({% katex() %}k=2{% end %}), transfers within one tree level run in parallel across subtrees, but each parent node must serialize {% katex() %}k{% end %} pushes on its uplink before any child can begin forwarding, so the uplink is the bottleneck: {% katex() %}B_{\text{deploy}} = D_\theta \times k \times \lceil \log_k N \rceil = D_\theta \times 2 \times \lceil \log_2 N \rceil{% end %}. Under pipelined ring broadcast (the deployment topology for an inference fleet receiving immutable weights from a central registry), each node forwards the payload to the next as it arrives, in one pass around the ring: {% katex() %}B_{\text{deploy}} = D_\theta \times 1 \approx D_\theta{% end %}. Under ring All-Reduce (the NCCL pattern for gradient aggregation in distributed training), the payload makes two passes, Reduce-Scatter followed by All-Gather, because each node must both contribute and receive partial sums: {% katex() %}B_{\text{deploy}} = D_\theta \times 2(N-1)/N \approx 2\,D_\theta{% end %}. The {% katex() %}f \approx 2{% end %} factor applies only to the training plane. Inference deployment is a broadcast, which needs no all-reduce. Under P2P, once the first seeder holds the payload, all subsequent receivers download in parallel from the growing seeder pool. Wall-clock time approaches {% katex() %}D_\theta{% end %} asymptotically as {% katex() %}N{% end %} grows. Total bytes transferred across the fleet is {% katex() %}O(N \times \theta_{\text{bytes}}){% end %} in every case: topology compresses the wall-clock window and leaves the total data moved unchanged.

Denominated in seconds, {% katex() %}B_{\text{deploy}}{% end %} is the minimum propagation window before all workers serve from the new weights. It is a deployment-plane analogue of {% katex() %}N_{\max}{% end %}: set at architecture time mainly by model size, topology, and available bandwidth. Serving load changes it only through contention on {% katex() %}BW_{\text{deploy}}{% end %}. Rollout strategy (sequential, rolling, canary) governs serving availability during the window. The window length itself is set by topology:

| Strategy | Serving availability during rollout | When to use |
| :--- | :--- | :--- |
| Sequential | 100% (old version throughout) | Fleet {% katex() %}\leq 10{% end %} nodes. Version mixing not acceptable |
| Rolling ({% katex() %}N/2{% end %} at a time) | 50% old + 50% new | Standard pattern. Both versions serve during the window |
| Canary (1 worker, then {% katex() %}N-1{% end %}) | Full on canary. 50% on promote | Safety-critical. Behavioral verification before fleet promotion |

**Concrete calculation.** The gradient-boosted tree navigator is 50 MB serialized, served by 10 inference workers on a 1 Gbps NIC with 20% allocated to the rollout pipeline. The 7B-parameter LLM fleet at 50 workers with a dedicated 10 Gbps deployment pipe, under four deployment topologies:

<div class="illustrative">

| | Rate-limiter navigator | 7B LLM: unicast | 7B LLM: binary tree | 7B LLM: ring broadcast | 7B LLM: P2P |
| :--- | :--- | :--- | :--- | :--- | :--- |
| {% katex() %}\theta_{\text{bytes}}{% end %} | 50 MB | 14 GB | 14 GB | 14 GB | 14 GB |
| {% katex() %}N_{\text{workers}}{% end %} | 10 | 50 | 50 | 50 | 50 |
| {% katex() %}BW_{\text{deploy}}{% end %} | 25 MB/s | 1.25 GB/s | 1.25 GB/s | 1.25 GB/s | 1.25 GB/s |
| {% katex() %}D_\theta{% end %} | 2 s | 11.2 s | 11.2 s | 11.2 s | 11.2 s |
| {% katex() %}f(N,\text{topo}){% end %} | 10 | 50 | {% katex() %}2 \times \lceil \log_2 50 \rceil = 2 \times 6 = 12{% end %} | {% katex() %}\approx 1{% end %} | {% katex() %}\approx 1{% end %} |
| {% katex() %}B_{\text{deploy}}{% end %} | 20 s | 560 s (9.3 min) | 134 s | ~11 s | ~11 s |
| Max update frequency | 3/min | Every 9.3 min | ~Every 2.2 min | ~5/min | ~5/min |

</div>

The 560-second figure is the unicast case. A binary-tree push reduces that window to 134 seconds on the same hardware, and BitTorrent-style P2P reduces it to about 11 seconds. For the LLM on a shared 1 Gbps NIC with 20% allocation (25 MB/s) under unicast, {% katex() %}B_{\text{deploy}}{% end %} rises to 28,000 seconds (7.8 hours). Daily retraining then spends a third of every day in rollout, far above the 10% duty cycle at which rollout traffic bleeds into serving jitter. P2P on the same NIC needs about 560 seconds, 0.6% of a day, so the topology, more than the pipe, decides whether the window is measured in hours or minutes.

The deployment-plane birth certificate entry records {% katex() %}\theta_{\text{bytes}}{% end %} from the model checkpoint at commissioning, {% katex() %}BW_{\text{deploy}}{% end %} measured from the deployment pipeline with production serving traffic active (never on a quiet network), and {% katex() %}N_{\text{workers}}{% end %} at commissioning. It also records the deployment topology (unicast, tree with branching factor {% katex() %}k{% end %}, or P2P), and the resulting end-to-end {% katex() %}B_{\text{deploy}}{% end %} measured under that topology at P50 serving load. A {% katex() %}B_{\text{deploy}}{% end %} figure without a topology annotation is uninterpretable: 560 s and ~11 s are both correct answers for the same fleet and model, depending on the deployment architecture. Drift Trigger: any fleet size change, NIC capacity reallocation, or deployment tool migration invalidates the rollout window and requires re-measurement.

**Perf lab measurement of {% katex() %}BW_{\text{deploy}}{% end %} and {% katex() %}B_{\text{deploy}}{% end %}.** Two quantities require separate measurement. {% katex() %}BW_{\text{deploy}}{% end %}, the per-node transfer bandwidth available under production serving load, is measured by timing a full single-node model push with a background synthetic inference load at P50 production rate and deriving MB/s from the transfer log. Run under both idle and P50 serving load. The gap between the two figures is the serving-traffic contention tax on rollout throughput. {% katex() %}B_{\text{deploy}}{% end %}, the wall-clock fleet rollout window, depends on topology and must be measured end-to-end. Time the interval from first-byte dispatch at the registry to last-worker confirmation with the actual deployment tool (Dragonfly, OCI distribution, or equivalent) and the full fleet at P50 serving load. Under unicast, the two measurements are equivalent: {% katex() %}B_{\text{deploy}} = D_\theta \times N{% end %}. Under P2P or tree topologies, the end-to-end window is the authoritative figure. Deriving it analytically from {% katex() %}BW_{\text{deploy}}{% end %} alone underestimates the actual coordination overhead. Record both on the deployment-plane entry. The idle-to-loaded gap becomes decisive when {% katex() %}B_{\text{deploy}}{% end %} is already close to the retraining cadence.

Two measurable properties place a stochastic node in the achievable region. The first is **inference latency** {% katex() %}T(m, H){% end %} on hardware {% katex() %}H{% end %}, characterized as a tail distribution (P99, never the mean) because the sampling cost depends on the input. The second is the **fidelity gap**: the divergence between the node's output and any proxy used in its place, such as a compressed model, a distilled approximation or a local explanation. Model architecture and hardware set the floor of the first, and the difference in expressiveness between model and proxy sets the floor of the second. Both are paid on every request that routes through the node, as irreducible as the RTT floor of a consensus protocol, with less mature measurement tooling.

Closing the fidelity gap means pushing new weights to the fleet, and that step has a cost of the physical kind. Moving {% katex() %}\theta_{\text{bytes}}{% end %} into accelerator memory follows the same bandwidth physics as any large data movement, however accurate the new weights are, so the scale-out trap below can strike an excellent model.

**Memory-bandwidth saturation during horizontal scale-out.** The steady-state floor above holds when hardware {% katex() %}H{% end %} is fully warm: model weights resident in accelerator memory, KV cache populated for autoregressive models, and TLB/page tables hot from recent access. Horizontal scale-out under a sudden load spike violates this assumption by construction. Each new inference node must load {% katex() %}\theta_{\text{bytes}}{% end %} from host memory into accelerator memory before serving at the steady-state floor. For a GPU node loading a 14 GB model (FP16) over PCIe at ~16 GB/s effective bandwidth, the weight-load phase takes approximately 1 second. During that window, memory bandwidth is split between the load operation and any requests already routed to the node, and effective bandwidth available to inference drops, raising {% katex() %}T(m, H){% end %} above its steady-state value. For autoregressive transformer models a second warm-up phase follows. Kernel selection, graph capture, allocator growth and, where requests share prefixes, the prefix cache all settle over the first hundred or so requests, and {% katex() %}T(m, H){% end %} stays elevated until they do.

The failure mode is a **scale-out trap**: the autoscaler triggers new nodes precisely when traffic is highest. New nodes serve degraded P99 for their warm-up window. The autoscaler reads continued high latency as insufficient capacity and provisions additional nodes, compounding the memory contention. A shield-driven circuit breaker partially contains this (a shield activation rate spike is the detection signal), but only when the shield's sampling window is shorter than the warm-up duration. The birth certificate must record two {% katex() %}T(m, H){% end %} values: {% katex() %}T_{\text{warm}}{% end %} (steady-state, measured on a fully warmed node) and {% katex() %}T_{\text{cold}}{% end %} (first-request latency on a freshly loaded node). Autoscaler headroom thresholds must be derived from {% katex() %}T_{\text{cold}}{% end %}, because a headroom target set against the steady-state floor {% katex() %}T_{\text{warm}}{% end %} will appear breached during every scale-out event, triggering additional provisioning that adds to the contention.

**Perf lab measurement of {% katex() %}T_{\text{warm}}{% end %} and {% katex() %}T_{\text{cold}}{% end %}.** In a production environment, capturing {% katex() %}T_{\text{cold}}{% end %} requires either waiting for a natural restart event or coordinating a controlled cold-start under live traffic, both constrained by production safety requirements. In a perf lab with dedicated GPU nodes, both values are obtainable in under an hour. Stop the inference service and flush the operating system's page cache, so the model weights are no longer resident in host memory. Then restart the service and instrument the first 200 requests from a CO-free, open-loop load generator. The P99 of those requests is {% katex() %}T_{\text{cold}}{% end %}. Let the service run under steady-state synthetic load until P99 stabilizes (about 100–150 requests for autoregressive models, a working figure). The stable P99 is {% katex() %}T_{\text{warm}}{% end %}. Run three trials and take the median. Restart noise on bare metal is low. The perf lab eliminates the scheduling coordination that makes production cold-start measurement risky, and eliminates cloud jitter that inflates both values. Record {% katex() %}T_{\text{cold}}{% end %} under Deployment-Plane entries, since warm-up is paid on every model update, and {% katex() %}T_{\text{warm}}{% end %} as the operational {% katex() %}T(m, H){% end %}.

**The ({% katex() %}d+n{% end %})-Dimensional Achievable Region.** The {% term(url="@/blog/2026-03-14/index.md#def-1", def="The set of operating points a system can reach given its architecture, protocol choices, and network model") %}achievable region{% end %} {% katex() %}\Omega(\Sigma, \mathcal{N}){% end %}, Definition 1 of [The Impossibility Tax](@/blog/2026-03-14/index.md#def-1), is {% katex() %}d{% end %}-dimensional over classical infrastructure objectives {% katex() %}\{\text{consistency},\, \text{latency},\, \text{throughput},\, \text{availability}\}{% end %}. Integrating stochastic nodes under architecture {% katex() %}\Sigma{% end %} with model family {% katex() %}\mathcal{M}{% end %} extends the achievable region to {% katex() %}d + n{% end %} dimensions:

{% katex(block=true) %}
\Omega_{\text{AI}}(\Sigma, \mathcal{N}, \mathcal{M}) \subseteq \mathbb{R}^{d+n}
{% end %}

where the additional {% katex() %}n{% end %} stochastic dimensions, {% katex() %}\{\text{accuracy},\, \text{fidelity},\, \text{privacy budget},\, \text{inference latency}\}{% end %}, are governed by the stochastic taxes.

The {% katex() %}d+n{% end %} extension deserves precision: it is a projection from high-dimensional stochastic behavior onto {% katex() %}n{% end %} observable axes. The stochastic tax is partly the cost of this projection: the gap between the model's actual performance surface and the {% katex() %}n{% end %}-dimensional summary that can be measured. A model that performs well on the (accuracy, inference latency) axes may still have {% katex() %}\mathrm{FG}_{\text{model}} > \delta{% end %} on specific input subpopulations that the projection does not surface. The exclusions from {% term(url="https://en.wikipedia.org/wiki/CAP_theorem", def="CAP Theorem: while a network partition lasts, a replicated read-write register cannot be both linearizable and available") %}CAP{% end %}, {% term(url="https://dl.acm.org/doi/10.1145/3149.214121", def="Fischer-Lynch-Paterson: no deterministic consensus protocol can guarantee termination in a purely asynchronous model") %}FLP{% end %}, and SNOW still apply identically on the first {% katex() %}d{% end %} dimensions. Integrating a stochastic node leaves the consistency/latency boundary where it was. The constraints on the {% katex() %}n{% end %} new dimensions are empirical and information-theoretic, without the axiomatic weight of FLP or CAP. The accuracy/latency face is {% term(url="#serving-frontier", def="Empirical AI Serving Pareto Frontier: the achievable region in accuracy/latency space is bounded by model architecture and hardware, an information-theoretic bound on bit allocation that better hardware or a better model can move") %}the AI serving frontier{% end %}. Two floors join it: the differential-privacy floor ({% katex() %}\epsilon < \epsilon_{\min}{% end %} collapses gradient signal) and the explanation fidelity floor (a sufficiently complex model has {% katex() %}\mathrm{FG}_{\text{explain}} > 0{% end %} for any interpretable proxy). Current learning algorithms and hardware set all three. A new model architecture can move any of them, and no algorithm will ever move the CAP boundary. For an engineer deploying a given model on given hardware today, they still act as strict runtime limits. The Pareto frontier of {% katex() %}\Omega_{\text{AI}}{% end %} is a {% katex() %}(d+n-1){% end %}-dimensional manifold. {% term(url="https://arxiv.org/abs/2103.09568", def="Multi-Objective Reinforcement Learning: RL where the agent optimizes a vector of objectives, one reward per objective") %}multi-objective RL{% end %} learns its shape in the stochastic subspace. The impossibility theorems bound it in the classical subspace. Neither subspace escapes the frontier, and both layers pay their taxes simultaneously.

The result is not predictable from CAP, PACELC, or USL individually, because the classical and stochastic dimensions interact. CAP and PACELC constrain the first {% katex() %}d{% end %} axes and have no slot for a parameter that varies with world-model accuracy. USL treats {% katex() %}\kappa{% end %} as a hardware constant and does not model that the telemetry pipeline measuring {% katex() %}\kappa{% end %} also moves it, an observer effect that can be written {% katex() %}\kappa_{\text{instrumented}} \neq \kappa_{\text{bare}}{% end %}. In the stochastic subspace the interaction is direct: under environmental jitter, {% katex() %}\mathrm{FG}_{\text{model}}{% end %} can degrade as the system approaches {% katex() %}N_{\max}{% end %}, because the jitter that compresses the frontier margin also degrades the frontier estimate the navigator depends on. The navigator's world model is least reliable exactly where proximity to the frontier has the largest consequences, and no single prior framework models that feedback.

### Accuracy vs. Inference Latency

The accuracy/latency Pareto frontier in ML serving is the direct analogue of the consistency/latency frontier from [The Impossibility Tax](@/blog/2026-03-14/index.md). Both are boundaries of an achievable region where improving one axis costs the other. In consistency/latency, impossibility theorems and physics set the boundary. In accuracy/latency, model architecture and hardware set the boundary, and compression techniques navigate it. Quantizing a model from FP32 to INT8 is lossy compression that throws away entropy, and the resulting frontier is the best allocation of bits for one set of tensor cores. A new architecture or a better quantization scheme moves it.

> **Two boundary types, one framework.** CAP, FLP, and SNOW define *logically closed* boundaries: corners of the achievable region excluded by proof, permanently, regardless of engineering effort or future hardware. The accuracy/latency frontier is *empirically open*: speculative decoding expands it through architectural innovation, making (latency, accuracy) pairs reachable that no compression on the same hardware can achieve. Both are Pareto trade-offs in the same geometric framework. They are not the same kind of constraint. Conflating them has opposite failure modes: treating CAP as an engineering optimization frontier leads to wasted effort trying to "beat" the theorem. Treating quantization limits as logical impossibilities leads to premature acceptance of today's accuracy floors and blindness to frontier expansion techniques.

<span id="serving-frontier"></span>

<details>
<summary>Model assumption. AI Serving Pareto Frontier: the hardware-specific boundary where accuracy and inference latency trade off, movable by architectural innovation but not by optimization alone</summary>

**Model assumption:** AI Serving Pareto Frontier

**Formal Constraint:** Let {% katex() %}A(m){% end %} be the model's accuracy on the evaluation distribution and {% katex() %}T(m, H){% end %} its P99 inference latency on hardware {% katex() %}H{% end %}. The achievable region in {% katex() %}(T, A){% end %} space is:

{% katex(block=true) %}
\mathcal{R}_{\text{serve}}(H) = \left\{ (T(m, H),\; A(m)) \;\middle|\; m \in \mathcal{M}(H) \right\}
{% end %}

where {% katex() %}\mathcal{M}(H){% end %} is the set of models deployable on {% katex() %}H{% end %}. The Pareto frontier {% katex() %}\mathcal{F}_{\text{serve}}(H){% end %} is hardware-specific: the same compression technique moves the operating point by different amounts on different hardware.

**Engineering Translation:** Compression techniques (quantization, distillation, early exit) navigate the frontier: they trade accuracy for latency. Speculative decoding expands it: it makes points reachable that no compression can achieve at the same accuracy. Characterize the frontier on your deployment hardware, since INT8 delivers 4–8x speedup on CPU but only 2x on GPU for the same model and quantization step.

</details>

<details>
<summary>Evidence. AI serving Pareto frontier (Gholami et al. 2022): why quantization speedup depends on hardware instruction set and why the same compression moves the frontier differently on CPU versus GPU</summary>

**Axiom:** AI Serving Pareto Frontier (Gholami et al. 2022)

**Formal Constraint:** The achievable region is parameterized by model architecture (layer count, width, attention mechanism) and compression level (bit width, pruning ratio, exit thresholds). Hardware specificity follows from quantization speedup being architecture-dependent: INT8 runs on {% term(url="https://en.wikipedia.org/wiki/AVX-512", def="Vector Neural Network Instructions: an Intel AVX-512 extension for INT8 matrix arithmetic on compatible CPUs, a hardware-specific speedup path for quantized neural network inference") %}VNNI{% end %}/AVX-512 instructions on CPU and on Tensor Cores on GPU, and the measured speedups differ by device and model {{ cite(ref="1", title="Gholami et al. (2022). A Survey of Quantization Methods for Efficient Neural Network Inference") }}. This post uses 4–8x on CPU and about 2x on GPU as working values. The same quantization step moves the frontier shape differently on different hardware.

**Engineering Translation:** Speculative decoding {{ cite(ref="2", title="Leviathan, Kalman & Matias (2023). Fast Inference from Transformers via Speculative Decoding") }} (candidate tokens from a small draft model, verified in parallel by the large model) achieves 2–3x latency reduction at near-identical accuracy. Compression sacrifices accuracy for speed. Speculative decoding is an architectural change that expands the frontier, reaching points no compression on the same hardware can match. Validate quantization benefit on the actual deployment hardware before characterizing the frontier. CPU and GPU shapes are not interchangeable.

</details>

Four compression paths navigate this frontier, each with different cost and direction of movement:

- **Quantization FP32 to INT8:** 1–5% accuracy loss, at a speedup that depends on the hardware (table below).
- **Knowledge distillation** (10x size reduction): 1–3% accuracy loss. Changes the model architecture as well as precision: a distilled model computes a different function from the original.
- **Early exit networks:** dynamic per-input operating point. Easy inputs exit at layer 4. Hard inputs proceed to layer 40. The system operates at a *distribution* of frontier points.
- **Speculative decoding:** 2–3x latency reduction at near-identical accuracy. The draft model generates candidates. The large model verifies in parallel. This *expands* the frontier: no compression technique achieves comparable latency at the same accuracy.

**Quantization as consistency degradation.** The parallel to [The Logical Tax](@/blog/2026-03-27/index.md) lies in cost geometry. Relaxing consistency buys latency with data currency, and reducing precision buys inference speed with model fidelity. The accuracy drop per quantization step is the accuracy tax: a coordinate given up on the accuracy axis to gain one on the latency axis. The factors and accuracy costs in the table are working values for illustration.

<div class="illustrative">

| Precision | Consistency analogue | Latency factor (CPU) | Latency factor (GPU) | Accuracy tax |
| :--- | :--- | :--- | :--- | :--- |
| FP32 | Strict serial | 1x | 1x | 0% |
| FP16 | Sequential | 1.5–2x | 1.2–1.5x | 0–1% |
| INT8 | Causal / read-your-writes | 4–8x | 1.8–2.5x | 1–5% |
| INT4 | Eventual | 8–16x | 3–5x | 5–15% |

</div>

The tax rate depends on the hardware for the same reason the coordination tax depends on network topology. INT8 buys 4 to 8 times on CPU and 1.8 to 2.5 times on GPU for the same 1 to 5% accuracy cost. An engineer who characterizes the accuracy tax on GPU and deploys on CPU has measured the wrong frontier.

**Memory-bandwidth bound inference.** For autoregressive models, which generate tokens sequentially, one at a time, inference is bound by memory bandwidth, with compute to spare. The GPU ALU is idle most of the time waiting for weight bytes to transfer from VRAM to on-chip SRAM. At FP16, a 7B-parameter model requires ~14 GB of weight transfer per forward pass. At INT8, that drops to ~7 GB. Quantization accelerates this class of inference primarily by reducing bytes-per-parameter, keeping the ALU fed. The speedup of INT8 over FP16 on modern GPUs for autoregressive generation, at most 2x, comes from halving the bytes per weight, which halves the transfer that bounds generation. At the hardware frontier, bytes-per-weight is the binding constraint: the same ALU throughput that delivers 6x speedup on compute-bound workloads delivers only 1.5–2x on memory-bandwidth-bound autoregressive generation. Any serving system for large autoregressive models that characterizes quantization benefit using compute throughput (FLOPS) is measuring the wrong axis, since memory bandwidth (GB/s) sets the limit.

The following diagram maps compression paths across hardware configurations to their positions in accuracy/latency space, showing how the same quantization step produces different frontier movements on CPU versus GPU.

{% mermaid() %}
flowchart TD
    FP32_CPU["FP32 on CPU<br/>latency 120ms, accuracy 0.95"]:::leaf
    INT8_CPU["INT8 on CPU<br/>latency 20ms, accuracy 0.93, 6x speedup"]:::ok
    FP32_GPU["FP32 on GPU<br/>latency 15ms, accuracy 0.95"]:::leaf
    INT8_GPU["INT8 on GPU<br/>latency 8ms, accuracy 0.93, 2x speedup"]:::ok
    DISTILL["Distilled model<br/>latency 5ms, accuracy 0.92<br/>different architecture"]:::ok
    SPEC["Speculative decoding<br/>latency 6ms, accuracy 0.949<br/>frontier expansion"]:::ok

    FP32_CPU -->|"quantize: 6x speedup on CPU"| INT8_CPU
    FP32_GPU -->|"quantize: 2x speedup on GPU"| INT8_GPU
    FP32_GPU -->|"distill: new architecture"| DISTILL
    FP32_GPU -->|"speculative decode: expand frontier"| SPEC

    classDef leaf fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
{% end %}

Each node in the diagram is an illustrative operating point in (latency, accuracy) space. Arrows show compression paths. The CPU path (FP32 to INT8) covers 6x latency reduction, a large movement along the frontier. The GPU path covers only 2x for the same quantization, a shorter movement. Speculative decoding reaches a point (low latency, high accuracy) that no compression path from FP32 on GPU can reach: that is frontier expansion.

**Interior vs. frontier diagnostic.** Apply the same test from [The Impossibility Tax](@/blog/2026-03-14/index.md): take the current model and relax compression by one step: move from INT8 back to FP16, or remove one early-exit layer. If accuracy improves significantly with only modest latency increase, you are in the interior of the serving Pareto region: free accuracy improvement is available. If accuracy degrades immediately at any reduction in compression, you are on the frontier. Most production serving systems are interior because the model was chosen for development convenience, with Pareto optimality never checked.

The accuracy/latency Pareto frontier is computed over an evaluation distribution. In production, the serving distribution drifts. When it drifts outside the training distribution, accuracy degrades without any change to model or hardware, and the operating point moves off the frontier silently. An illustrative case of this frontier drift: a team validates a quantized model at {% katex() %}A = 0.94{% end %} on the evaluation set, deploys it, and observes {% katex() %}A = 0.87{% end %} in production metrics six months later without any model change. The distribution shifted, nobody detected it, and the evaluation set went stale. The fix is continuous evaluation against a representative production sample with automatic re-validation gates. If {% katex() %}A_{\text{prod}} < A_{\text{eval}} - \epsilon{% end %} for a configurable threshold {% katex() %}\epsilon{% end %}, the model needs re-evaluation on current production data.

**Accuracy vs. Inference Latency, a Case Study: Burst Detection Model Selection for the Rate Limiter.** The rate-limiter navigator observes traffic conditions and adjusts `sync_interval` each control cycle. Its analysis step uses a burst detector to classify incoming traffic as normal, elevated, or burst before proposing a new `sync_interval`. Three candidates, evaluated against the control period ({% katex() %}T_{\text{control}} = 5{,}000\,\text{ms}{% end %}, inference budget {% katex() %}t_{\text{inf,P99}} \leq 500\,\text{ms}{% end %}):

<div class="illustrative">

| Model | P99 inference | Burst F1 | Inference budget | Operability {% katex() %}O{% end %} |
| :--- | :--- | :--- | :--- | :--- |
| Rule-based threshold | 0.1ms | 0.72 | Satisfied | Low: single threshold, visible state |
| Gradient boosting | 2ms | 0.88 | Satisfied | Low: feature weights are inspectable |
| LSTM (FP32) | 18ms | 0.94 | Satisfied | High: internal state not interpretable |

</div>

All three models satisfy the inference budget, so inference latency does not decide between them. The interior diagnostic downgrades from LSTM to gradient boosting and asks whether F1 drops below the operational requirement. A burst induction test (demand at exhaustion held at 14 times the quota rate for three minutes) shows {% katex() %}\mathrm{FG}_{\text{model}} = 53{% end %} at burst onset with the LSTM deployed. The same test with the gradient boosting model gives a comparable spike. The LSTM's 6-point F1 advantage (0.94 versus 0.88) did not help, because the burst pattern lay outside the training data of both models. The frontier that counts operationally is (burst prediction drift, {% katex() %}O{% end %}), in place of ({% katex() %}T_{\text{inf}}{% end %}, F1).

The gradient boosting model is Pareto-superior on the operational frontier: same {% katex() %}\mathrm{FG}_{\text{model}}{% end %} behavior under out-of-distribution burst, lower operability cost (feature weights are inspectable at 3am), lower inference cost. The system is interior on the accuracy/latency axis: the LSTM provides F1 accuracy the rate limiter does not use at burst onset, and the correct move is toward the frontier on the {% katex() %}O{% end %} axis.

Evaluation F1 is no evidence about drift in production. Burst traffic was underrepresented in the training data, so the F1 of 0.94 described the evaluation distribution and said nothing about bursts. Run the same burst induction test before production deployment and measure {% katex() %}\mathrm{FG}_{\text{model}}{% end %} in each quota minute of the burst. If it exceeds 10 at burst onset, the model's evaluation F1 is irrelevant to its operational fitness: the world model has been measured, and it is wrong.

**Distribution shift taxonomy: three distinct mechanisms, three distinct responses.** Both named failure modes above treat distribution shift as a single phenomenon. In production it has three distinct mechanisms that diagnose differently and require different actions.

**Covariate shift** ({% katex() %}P(X){% end %} changes, {% katex() %}P(Y|X){% end %} stable): input frequency distribution changes but the input-output relationship is unchanged. The burst detector sees traffic patterns outside its training distribution, but the correct classification logic is identical. Response: add representative samples from the new distribution and fine-tune. Because {% katex() %}P(Y|X){% end %} has not changed, the existing model is still right where it has data, and fine-tuning costs far less than retraining from scratch.

**Concept drift** ({% katex() %}P(Y|X){% end %} changes): the relationship between inputs and correct outputs changes. What constituted a 'normal' request pattern six months ago now constitutes an attack signature. The classifier's learned boundaries are wrong, which is worse than undersampled. Response: full retraining required. Historical training samples from before the drift describe a classification problem that no longer exists, so they are mislabeled data in the current context.

**Label shift** ({% katex() %}P(Y){% end %} changes, {% katex() %}P(X|Y){% end %} stable): the underlying base rate changes without the patterns changing. Fraud rate doubles but fraud patterns are unchanged. Response: reweight the class priors or move the output threshold, which needs only an estimate of the new base rate. Retraining works too, but it needs labeled data from the new regime and costs far more.

The current {% katex() %}\mathrm{FG}_{\text{model}}{% end %} drift trigger fires the same action regardless of which mechanism is active: retraining. For covariate shift, full retraining is more than the problem needs. For label shift, it is an expensive way to apply a threshold change. The drift trigger for {% katex() %}\mathrm{FG}_{\text{model}}{% end %} should include a 15-minute classification step before committing to retraining: compute input distribution shift (KL divergence of {% katex() %}P(X){% end %} vs. training baseline), output shift (class frequency change), and conditional accuracy shift (accuracy on a holdout set stratified by input cluster). The dominant shift type determines the response. Record the diagnosis in the governance ADR alongside the trigger value.

---

### Capability vs. Explainability

An ML-driven autoscaler is trained on six months of production traffic. It has learned that when p95 memory exceeds 70% and queue depth is growing, adding a replica reduces P99 latency. After a traffic pattern shift (a new API client sending large, low-rate batch requests), the team asks SHAP to explain a recent scale-out decision. SHAP reports memory utilization as the dominant feature, weight 0.82. That explanation is accurate as a linear summary, but the model's actual decision used a three-way interaction: `memory * queue_depth * time_of_day`. SHAP's local linear approximation cannot represent a three-way interaction term. The model computed one thing. The explanation described a simpler, different thing. The gap between the model's actual computation and what any explanation method can faithfully represent is the **fidelity gap**. It does not go to zero as tooling matures, because compressing a non-linear function into a linear feature ranking is a structural information loss.

The trade-off rests on three formal results in the detail blocks below. Exact attribution is intractable for general model classes, a complexity-theoretic result. Models of equal accuracy can give conflicting attributions, an estimation-theoretic one, and information theory limits what an explanation of bounded size can carry.

<span id="prop-11"></span>

<details>
<summary>Proposition 9. Attribution Intractability: exact feature attribution is computationally infeasible for general neural networks, making explainability a soft constraint with no unconditional guarantee</summary>

**Axiom:** Proposition 9: Attribution Intractability

**Formal Constraint:** Let {% katex() %}m: \{0,1\}^d \to \mathbb{R}{% end %} be a general Boolean circuit classifier. Shapley value requires summing marginal contributions over all {% katex() %}2^d{% end %} coalitions:

{% katex(block=true) %}
\phi_i(m, x) = \sum_{S} \frac{|S|!\,(d - |S| - 1)!}{d!} \left[ m(x_{S \cup \{i\}}) - m(x_S) \right]
{% end %}

For a general Boolean circuit, the weighted sum over coalitions is at least as hard as counting the satisfying assignments of a Boolean formula, a {% katex() %}\#\text{P}{% end %}-complete problem, so exact Shapley computation is {% katex() %}\#\text{P}{% end %}-hard. {{ cite(ref="3", title="Van den Broeck et al. (2021). On the Tractability of SHAP Explanations") }}

**Engineering Translation:** Production SHAP implementations sample coalitions by Monte Carlo, so every attribution carries a sampling error that shrinks only with more samples. {% term(url="https://arxiv.org/abs/1705.07874", def="TreeSHAP: polynomial-time exact Shapley value computation for tree ensembles, exploiting tree branching structure to factorize the coalition sum") %}TreeSHAP{% end %} is polynomial because the tree's branching structure factorizes the coalition sum. Interpretable model classes are cheap to explain because their structure makes attribution tractable. Restricting model class is the only way to make attribution both exact and affordable.

</details>

**Engineering consequence.** Reducing the approximation error takes either a narrower model class, paid in capability, or more coalition samples, paid in compute.

Computational intractability is one obstacle to stable attributions. Multiplicity is a separate obstacle, and it concerns the stability of the model that produces the attributions, whatever they cost to compute.

**The autoscaler's confident wrong answer.** A second autoscaler is trained on the same six months of telemetry, with four inputs: CPU utilization, memory utilization, request rate, error rate. In the training data, CPU and memory rise together: every traffic spike drives both metrics in lockstep. The first trained model learns to weight CPU heavily and treats memory as a redundant signal. A second model, retrained with equal accuracy on the same historical data, happens to weight memory heavily and treats CPU as redundant. Both score 94% on the held-out validation set. Both would pass any accuracy gate. A library upgrade introduces a memory leak. Memory climbs steadily. CPU stays flat. The first model sees low CPU and predicts: no scaling action needed. The second model sees rising memory and predicts: scale now. Two models, equal accuracy, opposite decisions on the exact input that decides the scaling action. Neither model is wrong by any training metric.

Neither data quality nor model quality is at fault. This is a structural consequence of how much freedom remains in the parameter space after training loss is minimized. This property, **Rashomon Multiplicity**, is what Proposition 10 names.

<span id="prop-12"></span>

<details>
<summary>Proposition 10. Rashomon Multiplicity: models with indistinguishable accuracy can produce contradictory explanations for the same input, making explanation stability a separate optimization target</summary>

**Axiom:** Proposition 10: Rashomon Multiplicity

**Formal Constraint:** For a model class with {% katex() %}d_{\text{VC}} \gg n{% end %}, define the Rashomon set {% katex() %}\mathcal{R}_\epsilon = \{m \in \mathcal{M} : \hat{L}(m) \leq \hat{L}(m^*) + \epsilon\}{% end %}. The set can hold models that explain the same input differently. Suppose features {% katex() %}j{% end %} and {% katex() %}k{% end %} are equal on every training input, and a model depends on them only through {% katex() %}a\,x_j + b\,x_k{% end %}. Every pair {% katex() %}(a, b){% end %} with the same sum {% katex() %}a + b = c{% end %} gives the same predictions on the training set and therefore the same training loss, so {% katex() %}\mathcal{R}_\epsilon{% end %} contains {% katex() %}m_1{% end %} with {% katex() %}(a, b) = (c, 0){% end %} and {% katex() %}m_2{% end %} with {% katex() %}(a, b) = (0, c){% end %}. On an input where {% katex() %}x_j \neq x_k{% end %}, the two models give different outputs, {% katex() %}m_1{% end %} attributes its output to feature {% katex() %}j{% end %} with {% katex() %}\phi_k(m_1, x) = 0{% end %}, and {% katex() %}m_2{% end %} does the reverse. For overparameterized classes the empirical loss has flat regions, where many configurations yield identical training accuracy and encode conflicting decision boundaries. Measured Rashomon sets of real model classes are often large {{ cite(ref="4", title="Semenova, Rudin & Parr (2022). On the Existence of Simpler Machine Learning Models") }}. As a rule of thumb the set widens with excess capacity {% katex() %}d_{\text{VC}} - n{% end %} and narrows as training data grows.

**Engineering Translation:** Two models with equal accuracy can attribute the same output to different features, and both pass any accuracy gate, as the two autoscaler models above do. Attribution stability depends on the width of the Rashomon set, which excess capacity {% katex() %}d_{\text{VC}} - n{% end %} widens. Test on the production distribution as well as the training distribution.

</details>

**Engineering consequence.** A team's model selection from {% katex() %}\mathcal{R}_\epsilon{% end %} determines which explanation is produced. Two teams deploying models of equal accuracy on the same task may produce conflicting explanations, each correct within its own model. Regulatory contexts that require explanations cannot rely on accuracy alone to stabilize them: model selection and explanation stability must be co-optimized as one problem.

A third bound comes from information theory. An explanation drawn from a class of bounded capacity, {% katex() %}C_E{% end %} bits (a fixed-size linear proxy, a ten-feature attribution), can carry at most that much information about the input:

{% katex(block=true) %}
I(X;\; E_m(X)) \;\leq\; H(E_m(X)) \;\leq\; C_E
{% end %}

When the model's output carries more, {% katex() %}I(X; m(X)) > C_E{% end %}, no explanation in the class can reproduce the output on every input, because one that did would carry {% katex() %}I(X; m(X)){% end %} bits. The fidelity gap of Definition 17 is then non-zero on some inputs, and a deeper model with a higher {% katex() %}I(X; m(X)){% end %} leaves a fixed-capacity explanation further behind.

These constraints differ from FLP and CAP in three ways: they are model-class-conditional (linear models and shallow trees escape the intractability because attribution factorizes), dataset-conditional (instability shrinks as training data grows), and non-axiomatic (frontier movement is possible, since mechanistic interpretability research can tighten the bound). FLP holds unconditionally, and the capability/explainability constraints hold under current model classes and finite training sets, which is where every production system operates.

The practical consequence is measurable. When a team deploys Local Interpretable Model-agnostic Explanations ({% term(url="https://arxiv.org/abs/1602.04938", def="Local Interpretable Model-agnostic Explanations: a technique for explaining predictions of any classifier by learning a local linear approximation") %}LIME{% end %}) or SHapley Additive exPlanations ({% term(url="https://arxiv.org/abs/1705.07874", def="SHapley Additive exPlanations: a method for explaining individual model predictions using Shapley values from cooperative game theory") %}SHAP{% end %}) to explain a production model, the explanation is a local linear fit to the model's behavior around a specific input. That fit has a fidelity: how well the explanation's prediction matches the model's actual output. When fidelity is low, the explanation is misleading: it describes a different function than the one the model computed.

> **Operability pricing.** These results price the operability axis {% katex() %}O{% end %} from [The Logical Tax](@/blog/2026-03-27/index.md): an ML model with unmeasured fidelity gap raises {% katex() %}O{% end %} exactly as a consensus protocol with unmeasured {% katex() %}\kappa{% end %} raises {% katex() %}O{% end %}.

<span id="def-17"></span>

<details>
<summary>Definition 17. Fidelity Gap: the per-input divergence between what an explanation claims the model does and what the model actually computes</summary>

**Axiom:** Definition 17: Fidelity Gap

**Formal Constraint:** The {% term(url="#def-17", def="The absolute difference between the model's output and the explanation method's prediction at a given input, measuring how well the explanation describes what the model actually computed") %}fidelity gap{% end %} of an explanation method {% katex() %}E{% end %} applied to model {% katex() %}m{% end %} at input {% katex() %}x{% end %} is:

{% katex(block=true) %}
\text{FG}(m, E, x) = \left| m(x) - E_m(x) \right|
{% end %}

where {% katex() %}E_m(x){% end %} is the explanation's local approximation (linear for LIME {{ cite(ref="5", title="Ribeiro, Singh & Guestrin (2016). Why Should I Trust You? Explaining the Predictions of Any Classifier") }}, additive for SHAP {{ cite(ref="6", title="Lundberg & Lee (2017). A Unified Approach to Interpreting Model Predictions") }}). When {% katex() %}\text{FG} > \delta{% end %} for a deployment-specific threshold, the explanation does not describe what the model computed at that input.

**Engineering Translation:** Measure {% katex() %}\mathbb{E}[\text{FG}]{% end %} on a held-out set before claiming any explanation as adequate for regulatory or operational purposes. Unvalidated explanations, including attention heatmaps, are attention theater: plausible-looking signals that do not describe actual computation.

</details>

> The fidelity gap is a position in the capability-explainability achievable region: higher capability goes with a larger gap. Neither the EU AI Act nor GDPR Article 22 names the fidelity gap. An explanation offered under either is only as good as that gap, so measure it, report it and validate it against a deployment-specific threshold before seeking approval.

**Measurement maturity.** The USL protocol in [The Physics Tax](@/blog/2026-03-20/index.md) is a solved engineering task: a CO-free, open-loop load generator with high-resolution histogram output, curve fit, two hours. Fidelity gap measurement has the same formal grounding but has not reached equivalent tooling maturity across all model classes. For bounded predictors such as shallow decision trees and linear models, {% katex() %}\mathrm{FG}_{\text{explain}}{% end %} is directly observable. For large transformer models, measuring {% katex() %}\mathrm{FG}_{\text{explain}}{% end %} via LIME or SHAP involves approximating an approximation: coalition sampling introduces error whose bounds are not yet standardized for production monitoring at scale. Proposition 9 and the capacity bound establish that a non-zero {% katex() %}\mathrm{FG}_{\text{explain}}{% end %} is to be expected for large models, though they do not make it easy to measure precisely on a 70B-parameter model under production traffic. Current practice: measure {% katex() %}\mathbb{E}[\mathrm{FG}_{\text{explain}}]{% end %} on a staged evaluation set, report it as a deployment qualifier, and document the measurement methodology as approximate. This beats no measurement and gives less certainty than a USL fit.

The maturity caveat applies specifically to {% katex() %}\mathrm{FG}_{\text{explain}}{% end %}, explanation-model divergence for large transformer models. {% katex() %}\mathrm{FG}_{\text{model}}{% end %} (world model fidelity gap, Definition 20) is estimated by a structurally different measurement: forecast-reality divergence per cycle, an operational proxy for the volume of Definition 20. It is the absolute error between the navigator's prediction and the observed outcome at the end of each control window. With no coalition sampling and no approximation layer, the ground truth arrives automatically each cycle. The rate limiter case study below demonstrates that measurement protocol at full production fidelity. A team deploying a bounded-predictor navigator, the entry-level navigator class, can instrument {% katex() %}\mathrm{FG}_{\text{model}}{% end %} today with a rolling average over existing counter metrics. The measurement roadmap runs from the bounded predictor, measurable now, through a shallow learned model within current tooling, to a large transformer at the research frontier. Each level is navigable, and only the last depends on advances in interpretability tooling.

Attention weights in transformer models were proposed as explanations. Research shows that attention weights are not reliably correlated with feature importance: very different attention distributions can yield equivalent predictions, and randomly permuting the weights often changes the output little {{ cite(ref="7", title="Jain & Wallace (2019). Attention is not Explanation") }}. In attention theater, a team presents attention heatmaps as its regulatory explanation, the auditor asks for a fidelity measurement, and there is none, which puts regulatory approval at risk. Measure {% katex() %}\mathrm{FG}_{\text{explain}}{% end %} on a held-out set before claiming attention weights as explanations. If {% katex() %}\mathbb{E}[\mathrm{FG}_{\text{explain}}]{% end %} over the held-out set exceeds the deployment threshold, the explanation method is inadequate for the stated purpose.

**Attention Theater, a Case Study: Fidelity-Gap Measurement in Counter-Drift Predictions.** The navigator for the rate limiter counter predicts the overrun {% katex() %}\hat{d}(t + \tau){% end %} for the coming quota minute {% katex() %}\tau{% end %}: how many requests above the quota will be admitted when the quota runs out. The forecast rests on the demand it expects at that moment and a view age of `sync_interval` plus the 50ms one-way delay. This prediction is the navigator's implicit rationale for each `sync_interval` adjustment: the drift it expects determines the action it proposes.

This forecast gap is the world model fidelity gap {% katex() %}\mathrm{FG}_{\text{model}}{% end %} of Definition 20, distinct from the explanation gap of Definition 17. It is estimated once per quota minute as forecast-reality divergence, an operational proxy for the volume in Definition 20:

{% katex(block=true) %}
\mathrm{FG}_{\text{model}}(t) = \left| d_{\text{actual}}(t + \tau) - \hat{d}(t + \tau) \right|
{% end %}

where {% katex() %}d_{\text{actual}}{% end %} is the observed overage count at the end of the quota minute. Overruns occur only at the moment each minute's quota runs out, so the count is one number per minute. Production measurement during a steady traffic period (8 hours), with the navigator holding `sync_interval` at its night-time 200ms and demand at exhaustion near 20 requests a second: average {% katex() %}\mathrm{FG}_{\text{model}}{% end %} = 1.8 requests, so the navigator's world model fits well during mean-rate traffic. During a burst in which demand at exhaustion rose to 14 times the quota rate before the navigator reacted, {% katex() %}\mathrm{FG}_{\text{model}}{% end %} spikes:

<div class="illustrative">

| Quota minute | {% katex() %}\hat{d}{% end %} (predicted overage) | {% katex() %}d_{\text{actual}}{% end %} (observed overage) | {% katex() %}\mathrm{FG}_{\text{model}}{% end %} |
| :--- | :--- | :--- | :--- |
| Minute 0 (pre-burst, steady) | 4 | 5 | 1 |
| Minute 1 (burst onset) | 5 | 58 | 53 |
| Minute 2 (burst sustained) | 5 | 50 | 45 |
| Minute 3 (burst sustained) | 5 | 46 | 41 |
| Minute 6 (post-burst, steady) | 4 | 5 | 1 |

</div>

In minute 1, the navigator explains: "Overage Rate is within bounds. Current `sync_interval` is appropriate." The actual overage is {% katex() %}11.6\times{% end %} the predicted value. The 5% {% term(url="https://en.wikipedia.org/wiki/Service-level_agreement", def="Service-Level Agreement: a contractual commitment specifying availability, latency, and error-rate thresholds") %}SLA{% end %} cap of 50 over-admitted requests is breached in that minute: 233 requests a second at exhaustion times a 0.25s view age is 58. The navigator proposes no tightening action because its classifier and policy act on the forecast {% katex() %}\hat{d}{% end %} for the coming window, and the observed count reaches it only later as training data. A forecast of 5 stays under the analysis threshold of 25 overages per quota minute, so the classification returns "acceptable" while the world model misses the burst. The model produces a plausible-looking internal signal ({% katex() %}\hat{d} = 5{% end %}) that diverges from the actual system behavior ({% katex() %}d_{\text{actual}} = 58{% end %}) without any visible error, the infrastructure analogue of attention theater.

The shield does not catch this failure: the proposed `sync_interval` remains within `[50ms, 250ms]` and passes all constraint checks. Only tracking {% katex() %}\mathrm{FG}_{\text{model}}{% end %} reveals that the navigator's basis for its decision is wrong. Operationally:

- {% katex() %}\mathrm{FG}_{\text{model}}{% end %} average below 3 during any 60-second window: navigator world model is current. No action required
- {% katex() %}\mathrm{FG}_{\text{model}}{% end %} average above 10 during a sustained window: world model drift detected. Schedule retraining
- {% katex() %}\mathrm{FG}_{\text{model}}{% end %} average above 20 during a sustained window: fallback to static `sync_interval` (the pre-navigator default) until retraining completes

The three thresholds encode a **Tax Arbitrage** policy, the decision of whether the stochastic gain from the navigator exceeds the epistemic cost of operating it. When {% katex() %}\mathrm{FG}_{\text{model}}{% end %} is low, the epistemic cost of operating the navigator is less than the gain it delivers over a static policy. That is positive arbitrage: you pay a variable-rate stochastic tax and get frontier navigation in return. When {% katex() %}\mathrm{FG}_{\text{model}}{% end %} exceeds the red threshold, the arbitrage has inverted: the navigator is now consuming epistemic budget faster than it is capturing frontier value. The system switches from {% katex() %}\mathbf{T}_{\text{stoch}}{% end %} to {% katex() %}\mathbf{T}_{\text{logic}}{% end %}, from a variable-rate epistemic obligation to a fixed-rate logical tax. The static fallback's `sync_interval = 50ms`, the value commissioned in [The Logical Tax](@/blog/2026-03-27/index.md), is a known point on the logical frontier. It pays the most exchange work at every hour of the day, and in return its overrun is the smallest the design allows, bounded and predictable. Returning to {% katex() %}\mathbf{T}_{\text{stoch}}{% end %} requires the same deliberate deployment gate as the original navigator commissioning, and it never resumes automatically when {% katex() %}\mathrm{FG}_{\text{model}}{% end %} recovers.

**{% katex() %}\mathrm{FG}_{\text{model}}{% end %} Drift Detection Protocol.** Unlike {% katex() %}\kappa{% end %}, measured once per USL fit, {% katex() %}\mathrm{FG}_{\text{model}}(t){% end %} must be tracked continuously. The measurement infrastructure is a deployment gate, in place before go-live:

1. **Establish baseline in staging.** Run the navigator in shadow mode for 24 hours against a synthetic steady-traffic workload in staging. Production traffic is the wrong baseline, because its distribution shifts unpredictably. Record P50, P95, and P99 of {% katex() %}\mathrm{FG}_{\text{model}}{% end %} across the full window. **Why staging:** the baseline must represent the navigator's fidelity against a stable, known-distribution workload. If the baseline is measured from production traffic, any subsequent deviation in the production distribution will corrupt the threshold, and you will not be able to tell whether {% katex() %}\mathrm{FG}_{\text{model}}{% end %} rose because the model drifted or because the arrival distribution shifted. The staging synthetic workload is the reference the thresholds anchor to.
2. **Track in production.** Compute {% katex() %}\mathrm{FG}_{\text{model}}(t){% end %} as a 60-second rolling average on every control cycle.
3. **Calibrate thresholds against baseline.** Yellow threshold: {% katex() %}2\times{% end %} the baseline P95. Red threshold: {% katex() %}4\times{% end %} the baseline P95. With the staging baseline P95 of 5 requests, these give the 10 and 20 used above. Document both in the ADR before go-live, ahead of the first incident.
4. **Attribute drift source when threshold fires.** Endogenous drift: {% katex() %}\mathrm{FG}_{\text{model}}{% end %} rises in a ramp pattern that tracks navigator action frequency: the navigator is driving the system into regions its model doesn't cover, amplifying the very error it was meant to correct. Exogenous drift: step-change pattern that correlates with infrastructure events (deployment, topology change, traffic spike): the environment has moved and the model hasn't been retrained. Endogenous drift requires action entropy monitoring. Exogenous drift requires retraining and a new baseline established in staging.

The drift monitor and the shield address different failure modes. The shield prevents proposals that violate hard constraints, hallucinated operating points that the achievable region excludes. The drift monitor detects degrading world-model fidelity before the shield is exercised, catching a navigator that drives confidently off an outdated map. Both are required. A navigator with a correctly functioning shield but no drift tracking is an attention theater system: its control decisions appear justified by its internal signals while the actual system state has diverged.

**Mandatory quarterly USL re-fit.** Drift detection on {% katex() %}\mathrm{FG}_{\text{model}}{% end %} catches a stale model. It misses slow frontier drift, when {% katex() %}\kappa{% end %} rises gradually from compaction debt or aging infrastructure and no single measurement window crosses a threshold. A quarterly perf lab re-run of the commissioning procedure produces an updated frontier reference, and any gap between the commissioning {% katex() %}N_{\max}{% end %} and the current one is structural drift that requires retargeting the navigator's training distribution. The re-fit runs on its schedule and also whenever a threshold fires.

This is an Operability ({% katex() %}O{% end %}) failure in the achievable region. The navigator has moved the latency and consistency coordinates toward the Pareto frontier, while the {% katex() %}O{% end %} coordinate, the on-call engineer's ability to diagnose the system's actual state at 3am, has been moved to its ceiling without anyone choosing it. An operating point with {% katex() %}\mathrm{FG}_{\text{model}} = 53{% end %} is Pareto-optimal in two coordinates and inoperable in the third. Drift monitoring is the operability instrument for AI navigators, serving the same function that runbook coverage serves for consensus protocols: it makes the operability coordinate visible before the incident that reveals its absence.

The theoretical boundary is not fixed. Mechanistic interpretability, circuit-level analysis that discovers algorithmic structures inside neural networks {{ cite(ref="8", title="Olah et al. (2020). Zoom In: An Introduction to Circuits") }}, demonstrates that for specific behaviors of a trained vision model the mechanism producing a behavior can be extracted directly, with no local approximation. This is structurally different from LIME/SHAP, which explain behavior at a point: it identifies the computation responsible for behavior across inputs. No proof fixes the high-capability end of this frontier, so research may move it. Mechanistic interpretability does not yet scale to production-size models, and at production scale the constraint still holds.


---

## AI Navigates the Map

Classical distributed systems engineering treats the operating point as a design-time decision: choose your consistency level, set your replication factor, deploy. AI-based navigation treats the operating point as a runtime variable, adjusted by a learning agent that observes conditions and responds. The navigator role automates the movement policy on the frontier, and the trade-offs remain. The engineer who tuned `sync_interval` for the rate limiter in [The Logical Tax](@/blog/2026-03-27/index.md) made that decision once, in a design review, from a static load test. A navigator makes the same decision continuously at runtime, updating after each observation cycle.

The vocabulary shift from consensus protocols to learning agents is large, but the underlying structure is the same achievable region geometry. Every distributed systems concept from [The Impossibility Tax](@/blog/2026-03-14/index.md), [The Physics Tax](@/blog/2026-03-20/index.md) and [The Logical Tax](@/blog/2026-03-27/index.md) has a direct navigator equivalent:

| Distributed systems concept | Navigator formulation |
| :--- | :--- |
| Observable signals: traffic rate, overage count, P99 latency, {% katex() %}\kappa + \beta{% end %} | State **s**: what the agent observes each decision round |
| Architectural move: tighten `sync_interval`, raise consistency level, scale N | Action **a**: what the agent proposes each round |
| Three-tax Pareto Ledger score at the current operating point | Reward r(**s**, **a**): what the agent optimizes |
| CAP/FLP/SNOW exclusion zones, {% katex() %}N \leq N_{\max}{% end %} ceiling, SLA floors | Hard constraints: the safety envelope {% katex() %}\mathcal{E}{% end %} |
| One design review decision | A single round of the control loop |
| Capacity review that revisits a decision | Retraining trigger when frontier quality {% katex() %}\text{HV}(t){% end %} declines |

The impossibility results from [The Impossibility Tax](@/blog/2026-03-14/index.md) do not change when a navigator enters the loop. CAP exclusion zones remain hard boundaries that remove operating points from the action space, never reward terms. {% katex() %}N \leq N_{\max}{% end %} remains a safety constraint, never a target. The consensus protocol from [The Logical Tax](@/blog/2026-03-27/index.md) still sets the {% katex() %}\beta{% end %} that shapes the region the navigator moves in. What changes is the cadence and the source of each decision: a learned policy decides every control cycle from live production signals, where a design review once decided from a static load test.

**RL vocabulary for infrastructure engineers.** Two terms appear throughout the navigator sections that have direct infrastructure equivalents. *Exploration budget* ({% term(url="#def-18", def="The expected extra cost of exploratory actions over the current best-known policy: exploration probability times per-exploration cost times request rate") %}Definition 18{% end %}) is the SLA-denominated cost of routing a fraction of live traffic to candidate configurations other than the current best. It is the same exposure as A/B test traffic or a canary deployment percentage. You allocate some requests to learn whether a new operating point is better. Those requests pay a potential SLA cost if the candidate turns out to be worse. *Regret* is cumulative throughput (or SLA metric) loss relative to running the optimal configuration from the start. Sublinear regret means the navigator converges: it loses less per round as it learns, like a circuit breaker that trips fewer times as it learns the right threshold.

Every adaptive system (TCP congestion control, a circuit breaker, a rate-limit adjuster, the navigators in this post) runs the same four-phase control cycle: observe the current state, analyze it against a model, plan the next action, execute it. The navigator formulations in this post differ only in how they implement the analyze and plan steps. A bandit selects the next arm from confidence bounds on observed reward, and a model-based agent plans against an internal forward model of the environment. Observe and execute are the same at every level. The critical risk is a stale internal model, which no constraint check catches and the drift monitor above exists to find.

Every `sync_interval` adjustment the navigator makes changes the traffic pattern the rate limiter experiences, which changes the counter dynamics the navigator's world model must predict. When the navigator drives the system into unmodeled regions, {% katex() %}\mathrm{FG}_{\text{model}}{% end %} grows endogenously. The **Stability Tax** is that growth, the additional epistemic cost paid when the observe-model-act cycle amplifies model error where it should damp it. It is the stochastic analogue of the USL retrograde region: past {% katex() %}N_{\max}{% end %}, adding nodes reduces throughput. Past the stability threshold, navigator actions accelerate epistemic debt. The Shield prevents safety violations. The drift detection protocol catches environmental drift. The Stability Tax requires a third instrument, **action entropy monitoring**: if the navigator's proposals are becoming more dispersed (higher variance across consecutive rounds), the endogenous feedback loop may be active. Track {% katex() %}\text{Var}(\text{proposed sync\_interval}){% end %} on a 10-minute rolling window alongside {% katex() %}\mathrm{FG}_{\text{model}}(t){% end %}. Rising action entropy with rising {% katex() %}\mathrm{FG}_{\text{model}}{% end %} is the endogenous drift signature. Rising {% katex() %}\mathrm{FG}_{\text{model}}{% end %} with stable action entropy is exogenous.

**The Autonomy Spectrum.** Navigator formulations occupy distinct levels of industry maturity, operational complexity, and stochastic gain. This series treats all four levels in one geometric framework, but the entrance criteria differ.

| Level | Name | Mechanism | Industry adoption | When it applies |
| :--- | :--- | :--- | :--- | :--- |
| L0: Static | Fixed policy | Hard-coded timeouts, retry counts, static rate limits | Universal current standard | No runtime adaptation. Standard change review |
| L1: Reactive | Rule-based adaptation | Adaptive concurrency limits, circuit breakers (Resilience4j, Netflix concurrency-limits, TCP AIMD) | Universal current standard | Constraint-triggered fallback. No learning. Standard change review |
| L2: Stochastic simple | Multi-armed bandits | Request routing, A/B allocation, cache-strategy selection | Emerging: request routing and experiment allocation at large operators | Small discrete action space. Stationary environment. Learning-system review with a low operational maturity bar |
| L3: Stochastic advanced | Multi-objective RL | Global frontier navigation across interacting parameters | High-maturity only: research production environments | High-dimensional action space. Non-stationary frontier. Learning-system review with a full operability audit |

**Between L1 and L2 in practice.** The table omits a level that most production systems encounter before reaching stochastic territory: classical feedback control, such as PID controllers, exponentially weighted moving average (EWMA) threshold adjustment and gradient-following autoscalers. A PID controller adjusting concurrency limits based on observed queue depth, or an EWMA-based rate adjuster that tracks rolling request-rate drift, is more adaptive than a fixed circuit breaker (L1). It needs neither an exploration budget nor a reward function, and it assumes nothing about stationarity. It follows a gradient defined by a single measured signal and never learns the shape of the frontier. For most teams moving from L0/L1 toward runtime adaptation, classical feedback control is the natural first step, because the operational complexity is low and the signal requirements are minimal. The stochastic gains of bandits (L2) are real, but they come with infrastructure prerequisites: exploration budgeting, stationarity monitoring, Drift Trigger wiring that reopens the decision when conditions move. A team that has not yet demonstrated that a PID-class controller is insufficient for its adaptation needs is not ready for the operational overhead of L2. The framework applies at every level. The entrance criteria differ.

**This series as an anticipatory instrument.** A team running L0 rate limiters and a team running L3 multi-objective navigators occupy the same {% katex() %}\Omega{% end %}, pay taxes from the same {% katex() %}\mathbf{T}{% end %}, and are bounded by the same exclusion zones. An engineer moving up a level finds the accounting already in place and needs only the new navigator machinery and the operational maturity to run it safely.

Two navigator formulations from this spectrum follow from the vocabulary table above. Bandits select one operating point per round, the right tool when the parameter space is small and discrete (`sync_interval` scaled up or down by a fixed factor, three compression levels, four consistency options). Multi-objective RL learns the shape of the entire Pareto frontier, which is necessary when multiple parameters interact and the goal is to navigate across the full manifold at runtime. Both are grounded in the rate limiter running example from [The Logical Tax](@/blog/2026-03-27/index.md), where the state, action, and reward are distributed systems signals, architectural moves, and coordination costs.

### Bandit Algorithms as Runtime Pareto Navigators

A bandit algorithm maintains a distribution over {% katex() %}K{% end %} arms, operating points on the Pareto frontier, each representing a different system configuration (routing policy, compression level, consistency setting, cache strategy). At each round {% katex() %}t{% end %}, it selects an arm based on its policy, observes a reward, and updates the distribution. {% term(url="https://en.wikipedia.org/wiki/Multi-armed_bandit#Upper_confidence_bound", def="Upper Confidence Bound: a bandit algorithm that balances exploration and exploitation by selecting the arm with the highest upper confidence bound on its reward estimate, with O(sqrt(KT ln T)) regret in stationary environments") %}Confidence-bound selection{% end %} (Upper Confidence Bound) achieves {% katex() %}O(\sqrt{KT \ln T}){% end %} regret in stationary environments. {% term(url="https://en.wikipedia.org/wiki/Multi-armed_bandit#EXP3", def="Exponential-weight algorithm for Exploration and Exploitation: a bandit algorithm designed for adversarial settings that maintains a probability distribution over arms, achieving O(sqrt(KT ln K)) regret against any fixed arm") %}Adversarial arm selection{% end %} achieves {% katex() %}O(\sqrt{KT \ln K}){% end %} in adversarial settings. Both grow sublinearly in {% katex() %}T{% end %}: the navigator converges to the best operating point under its assumed model.


<span id="def-18"></span>

<details>
<summary>Definition 18. Exploration Budget: the SLA budget consumed by bandit exploration, a function of exploration rate, per-explore latency cost, and request volume</summary>

**Axiom:** Definition 18: Exploration Budget

**Formal Constraint:** The {% term(url="#def-18", def="The expected extra cost of exploratory actions over the current best-known policy: exploration probability times per-exploration cost times request rate") %}exploration budget{% end %} of a bandit navigator is the expected additional cost incurred by exploratory actions relative to the current best-known policy:

{% katex(block=true) %}
B_{\text{explore}} = p_{\text{explore}} \times C_{\text{explore}} \times \lambda
{% end %}

where {% katex() %}p_{\text{explore}}{% end %} is the exploration probability, {% katex() %}C_{\text{explore}}{% end %} is the per-exploration {% term(url="https://en.wikipedia.org/wiki/Service-level_agreement", def="Service-Level Agreement: a contractual commitment specifying availability, latency, and error-rate thresholds") %}SLA{% end %} cost, and {% katex() %}\lambda{% end %} is the request rate.

**Engineering Translation:** At {% katex() %}\lambda = 10{,}000{% end %} req/sec, {% katex() %}p_{\text{explore}} = 0.05{% end %}, and a 50ms suboptimal arm, the exploration budget is 25,000 request-milliseconds of injected latency per second, a direct production SLA exposure. Budget exploration explicitly before deploying any bandit navigator. It is a continuous tax proportional to request rate and exploration probability.

</details>

> A bandit algorithm picking between system configurations is choosing between operating points on the frontier in real time. The regret bound guarantees that total cost of exploration over {% katex() %}T{% end %} rounds is bounded. It does not guarantee that per-request exploration cost is small. The exploration budget has to be set separately, before any bandit navigator is deployed.

The following diagram maps the three arm configurations to their exploitation and exploration paths under a bandit policy.

{% mermaid() %}
flowchart LR
    ARM1["Arm 1: low latency config<br/>score 0.82 +/- 0.05"]:::leaf
    ARM2["Arm 2: balanced config<br/>score 0.91 +/- 0.03"]:::ok
    ARM3["Arm 3: high throughput config<br/>score 0.78 +/- 0.08"]:::branch
    NAVIGATOR["Bandit navigator<br/>selects arm per round"]:::root
    EXPLOIT["Exploitation<br/>pick Arm 2: highest mean"]:::ok
    EXPLORE["Exploration<br/>pick Arm 3: widest CI"]:::branch

    NAVIGATOR -->|"exploit: highest expected reward"| EXPLOIT
    NAVIGATOR -->|"explore: most uncertain arm"| EXPLORE
    EXPLOIT --> ARM2
    EXPLORE --> ARM3
    NAVIGATOR -.->|"not selected this round"| ARM1

    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef branch fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef leaf fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
{% end %}


Standard confidence-bound selection and {% term(url="https://en.wikipedia.org/wiki/Multi-armed_bandit#EXP3", def="Exponential-weight algorithm for Exploration and Exploitation: a bandit algorithm designed for adversarial settings that maintains a probability distribution over arms, achieving O(sqrt(KT ln K)) regret against any fixed arm") %}adversarial arm selection{% end %} regret bounds assume the arm reward distributions are stationary. Production systems are non-stationary: traffic patterns change by hour, day, and season. System load shifts. Hardware fails and recovers. Exploration then goes stale. A bandit navigator in a stationary regime identifies a near-optimal arm and reduces exploration to near-zero. When the environment shifts, the navigator continues exploiting the formerly-good arm, unaware the frontier has moved. Regret accumulates at a linear rate (worst case) until sufficient exploration restores convergence. The fix is periodic forced exploration, with sliding-window variants that discard observations older than a configurable window so stale arm estimates cannot anchor the navigator. Explicit environment-shift detection also works: a running tripwire accumulates deviations from the expected arm reward and resets the navigator's distribution once the rolling average shifts beyond a set threshold. Both mechanisms share a design principle: treat the arm reward distribution as perishable.

*Applicability conditions.* Bandits are the right navigator when three conditions hold simultaneously. (1) The action space is small and discrete, because confidence-bound regret grows with the number of arms, and beyond about 20 arms (a rule of thumb) the exploration budget for convergence becomes prohibitive. (2) The reward signal arrives within one decision epoch, because bandits credit the most recent action and cannot handle multi-step consequences. (3) The environment shifts slowly relative to the exploration window, so a sliding-window confidence-bound variant can track it. If any condition fails, a bandit is the wrong tool, and multi-objective RL buys the full frontier shape at far higher sample complexity.

---

### Multi-Objective {% term(url="https://en.wikipedia.org/wiki/Reinforcement_learning", def="Reinforcement Learning: a machine learning approach where an agent learns optimal behavior by taking actions and receiving reward signals") %}RL{% end %}: Learning the Frontier Itself

Bandits navigate to a single operating point. When the objective space has more than two or three interacting dimensions (latency, throughput, accuracy, privacy budget, energy cost simultaneously), a bandit cannot enumerate the frontier. {% term(url="https://arxiv.org/abs/2103.09568", def="Multi-Objective Reinforcement Learning: RL where the agent optimizes a vector of objectives, one reward per objective") %}multi-objective RL{% end %} learns the Pareto frontier as a whole: a single policy network conditioned on a preference weight vector {% katex() %}\mathbf{w}{% end %} produces the operating point appropriate for each trade-off. Training across a distribution of {% katex() %}\mathbf{w}{% end %} vectors traces the entire frontier. At runtime, shifting {% katex() %}\mathbf{w}{% end %}, from throughput-favoring to latency-favoring during interactive sessions, moves the operating point without redeployment. The design review survives as the reward vector. The frontier shape is still set by hardware and architecture. {% term(url="https://arxiv.org/abs/2103.09568", def="Multi-Objective Reinforcement Learning: RL where the agent optimizes a vector of objectives, one reward per objective") %}Multi-objective RL{% end %} navigates it and cannot transcend it.

<span id="def-19"></span>

<details>
<summary>Definition 19. Hypervolume Indicator: the scalar measure of how much of the objective space the learned Pareto set covers above SLA floors, used to track navigator convergence over time</summary>

**Axiom:** Definition 19: Hypervolume Indicator

**Formal Constraint:** For a finite Pareto set {% katex() %}\mathcal{P} \subset \Omega{% end %} and a reference point {% katex() %}\mathbf{r}_{\text{ref}}{% end %} weakly dominated by every point in {% katex() %}\mathcal{P}{% end %}:

{% katex(block=true) %}
\text{HV}(\mathcal{P}, \mathbf{r}_{\text{ref}}) = \lambda_d\!\left(\left\{\, \mathbf{q} \in \mathbb{R}^d \;\middle|\; \mathbf{r}_{\text{ref}} \preceq \mathbf{q} \;\text{ and }\; \exists\, \mathbf{p} \in \mathcal{P} : \mathbf{q} \preceq \mathbf{p} \right\}\right)
{% end %}

where {% katex() %}\lambda_d{% end %} is the {% katex() %}d{% end %}-dimensional Lebesgue measure and {% katex() %}\preceq{% end %} is componentwise {% katex() %}\leq{% end %} with every objective oriented so that larger is better. The orientation is the reverse of the dominance relation of Definition 2 in [The Impossibility Tax](@/blog/2026-03-14/index.md#def-2). HV is monotone: adding a non-dominated point never decreases it.

**Engineering Translation:** Set {% katex() %}\mathbf{r}_{\text{ref}}{% end %} to the SLA-floor coordinate on each axis to confine measurement to operationally viable points. A declining HV(t) signals the environment has shifted and the learned frontier no longer describes what is achievable. Trigger retraining when {% katex() %}\text{HV}(t) < (1 - \delta) \cdot \text{HV}(t_0){% end %}. HV(t) plays the role that {% katex() %}N_{\max}{% end %} drift plays in [The Physics Tax](@/blog/2026-03-20/index.md): a scalar that degrades measurably, here when the world model diverges.

</details>

The {% term(url="#def-19", def="The Lebesgue measure of objective space dominated by the learned Pareto set above an SLA reference floor, a scalar summary of frontier quality") %}hypervolume indicator{% end %} {% katex() %}\text{HV}(t){% end %} is the navigator's operational health metric, with the retraining gate and SLA reference floor of Definition 19. Multi-objective RL is the right tool when three conditions hold: the action space involves more than two or three interacting dimensions, the objectives can be written as a reward vector, and the team has infrastructure to retrain when {% katex() %}\text{HV}(t){% end %} declines. For simpler systems, including the rate limiter, a bandit or classical multi-objective optimization is appropriate. The burst detector case study above is the diagnostic: if the system is interior on the dimension being navigated, the correct move is toward the frontier on that axis, before any investment in navigation machinery.

<span id="prop-13"></span>

<details>
<summary>Proposition 11. Multi-Objective Frontier Convergence: a navigator that keeps sampling every frontier action covers the true frontier as experience accumulates, which sub-linear Pareto regret alone does not guarantee</summary>

**Axiom:** Proposition 11: Multi-Objective Frontier Convergence

**Formal Constraint:** Let a stationary environment have {% katex() %}K{% end %} actions whose mean outcome vectors lie in a box of side {% katex() %}M{% end %} above {% katex() %}\mathbf{r}_{\text{ref}}{% end %} in {% katex() %}d{% end %} objectives, with outcome noise bounded in that box. Suppose the navigator achieves sub-linear Pareto regret {% katex() %}R_T = o(T){% end %} and also satisfies a coverage condition: every Pareto-optimal action is selected in at least a fraction {% katex() %}c/K{% end %} of rounds, as a Pareto UCB navigator that chooses uniformly within its estimated Pareto set does. Then:

{% katex(block=true) %}
\lim_{T \to \infty} \mathbb{E}\!\left[\,\text{HV}(\mathcal{F},\, \mathbf{r}_{\text{ref}}) - \text{HV}(\mathcal{P}_T,\, \mathbf{r}_{\text{ref}})\right] = 0
{% end %}

where {% katex() %}\mathcal{F}{% end %} is the true Pareto frontier, {% katex() %}\mathcal{P}_T{% end %} is the non-dominated set of estimated mean vectors after {% katex() %}T{% end %} rounds, and the HV gap is {% katex() %}O\!\left(\sqrt{K \ln T / T}\right){% end %} for fixed {% katex() %}d{% end %}, {% katex() %}M{% end %} and frontier size.

*Proof sketch.* Hoeffding's inequality with a union bound puts every Pareto-optimal estimate within {% katex() %}\varepsilon_T = M\sqrt{K \ln(dKT) / (2cT)}{% end %} of its true mean with probability at least {% katex() %}1 - 2/T{% end %}. A dominated action is excluded from {% katex() %}\mathcal{P}_T{% end %} once its own estimate is within half its Pareto gap, and the sub-linear regret navigator samples it the logarithmic number of times this needs. Moving one point of a set by {% katex() %}\varepsilon{% end %} in each coordinate changes the dominated volume by at most the slab {% katex() %}d M^{d-1} \varepsilon{% end %}, so the gap is at most {% katex() %}|\mathcal{F}|\, d M^{d-1} \varepsilon_T{% end %}. The coverage condition cannot be dropped: a navigator that converges to a single Pareto-optimal action has zero Pareto regret and leaves the HV gap at the full volume the other frontier points contribute. In a seeded check with five actions, three on a frontier of hypervolume 0.52, the single-action navigator's gap stays at 0.36. The uniform Pareto UCB navigator's mean gap over 40 runs falls from 0.0068 to 0.0032 to 0.0014 (standard error at most 0.0009) as {% katex() %}T{% end %} rises from 500 to 2,000 to 8,000. It roughly halves with each fourfold increase as the {% katex() %}1/\sqrt{T}{% end %} rate predicts.

**Engineering Translation:** Convergence holds only in stationary environments. In production, the HV gap depends on drift rate: the learned frontier trails the actual frontier at a lag proportional to retraining frequency. A declining HV(t) against a stationary reference floor is the operational retraining trigger. Track HV continuously. Do not wait for an incident to reveal that the navigator's world model has diverged from the current achievable region.

</details>

---

## The Shielded Navigator: Safety Envelopes and Fidelity Tax

The {% term(url="https://arxiv.org/abs/2103.09568", def="Multi-Objective Reinforcement Learning: RL where the agent optimizes a vector of objectives, one reward per objective") %}multi-objective RL{% end %} navigator learns a policy from observed transitions. What it cannot learn is whether the achievable region it believes it inhabits is the achievable region that physics and impossibility theorems actually permit. Every learned world model has a fidelity gap, the same structural property that makes SHAP a proxy for the model ({% term(url="#def-17", def="The absolute difference between the model's output and the explanation method's prediction at a given input, measuring how well the explanation describes what the model actually computed") %}Definition 17{% end %}) and INT8 a proxy for FP32. When that gap is applied to the *navigator's model of the frontier itself*, the consequence goes beyond a degraded output: the navigator proposes an operating point that does not exist.

<span id="def-20"></span>

<details>
<summary>Definition 20. World Model Fidelity Gap: the volume of operating points the navigator believes reachable that production cannot sustain, measuring the gap between the model's frontier and the true one</summary>

**Axiom:** Definition 20: World Model Fidelity Gap

**Formal Constraint:** Let {% katex() %}\hat{\Omega}(\pi){% end %} be the navigator's learned model of the achievable region. The world model fidelity gap is:

{% katex(block=true) %}
\text{FG}_{\text{model}}(\pi) = \text{Vol}\!\left(\hat{\Omega}(\pi) \;\setminus\; \Omega(\Sigma, \mathcal{N})\right)
{% end %}

the volume of operating points the navigator believes reachable but are not. {% katex() %}\text{FG}_{\text{model}} > 0{% end %} whenever training did not expose the navigator to the full boundary, including exclusion zones imposed by {% term(url="https://en.wikipedia.org/wiki/CAP_theorem", def="CAP Theorem: while a network partition lasts, a replicated read-write register cannot be both linearizable and available") %}CAP{% end %}, {% term(url="https://dl.acm.org/doi/10.1145/3149.214121", def="Fischer-Lynch-Paterson: no deterministic consensus protocol can guarantee termination in a purely asynchronous model") %}FLP{% end %}, and SNOW.

**Engineering Translation:** In non-stationary production environments the gap never fully closes: the achievable region shifts with hardware degradation and {% katex() %}\kappa + \beta{% end %} drift while the navigator's model reflects the past. The shield (hard constraint checks against known impossibility exclusion zones) is the backstop when {% katex() %}\text{FG}_{\text{model}} > 0{% end %}: it prevents the navigator from committing resources to an operating point that does not exist.

</details>

An untrained navigator has {% katex() %}\hat{\Omega} \approx \mathbb{R}^{d+n}{% end %}: it believes every point is reachable. A fully trained navigator under a stationary environment converges toward {% katex() %}\hat{\Omega} \to \Omega(\Sigma, \mathcal{N}){% end %}, closing the gap. The world model fidelity gap is the Fidelity Tax on the navigator itself, paid in hallucinated operating points where other models pay in accuracy.

**Hallucination Risk.** When {% katex() %}\text{FG}_{\text{model}} > 0{% end %}, the navigator will occasionally propose an operating point in {% katex() %}\hat{\Omega}(\pi) \setminus \Omega(\Sigma, \mathcal{N}){% end %}, a point it believes is Pareto-optimal but that is physically or logically unreachable. The probability of such a proposal at any decision step is:

{% katex(block=true) %}
P_{\text{hall}}(\pi, s) = P\!\left(\pi(a \mid s) \notin \Omega(\Sigma, \mathcal{N})\right)
{% end %}

In the consistency-latency dimension, a hallucinated proposal means "strict serializability at sub-{% term(url="@/blog/2026-03-27/index.md", def="Round-Trip Time: P99 inter-node communication latency, the unit L that prices consistency guarantees in the consistency partial order") %}RTT{% end %} write latency," excluded by CAP and the speed of light. In the accuracy-latency dimension, it means "INT4 precision at FP32 accuracy," excluded by quantization information loss. In the throughput dimension, it means "{% katex() %}N = 40{% end %} nodes at {% katex() %}N_{\max} = 18{% end %} efficiency," excluded by the {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} coherency term. None of these are executable. {% katex() %}P_{\text{hall}}{% end %} is never exactly zero for a learned navigator: training distributions are finite, the boundary of the achievable region is a set of measure zero, and edge cases along the exclusion-zone boundaries are systematically underrepresented.

<span id="def-21"></span>

**Definition 21** (Safety Envelope). *The safety envelope {% katex() %}\mathcal{E}(\Sigma, \mathcal{N}) \subseteq \Omega(\Sigma, \mathcal{N}){% end %} is the set of operating points satisfying all hard constraints: the CAP, FLP, SNOW, and {% term(url="https://www.vldb.org/pvldb/vol7/p181-bailis.pdf", def="Highly Available Transactions: a class of transactions that provide availability guarantees while sacrificing strict isolation") %}HAT{% end %} exclusion zones from [The Impossibility Tax](@/blog/2026-03-14/index.md), the {% katex() %}N \leq N_{\max}{% end %} ceiling from [The Physics Tax](@/blog/2026-03-20/index.md) for the current fitted {% katex() %}\kappa + \beta{% end %}, the write quorum floor {% katex() %}\lceil (N+1)/2 \rceil{% end %} from [The Logical Tax](@/blog/2026-03-27/index.md), and user-specified {% term(url="https://en.wikipedia.org/wiki/Service-level_agreement", def="Service-Level Agreement: a contractual commitment specifying availability, latency, and error-rate thresholds") %}SLA{% end %} floors (minimum yield, maximum P99 latency). The safety envelope is derived from formal analysis of the architecture and the most recent USL fit, and nothing in it is learned. Every point outside {% katex() %}\mathcal{E}{% end %} is forbidden regardless of the navigator's reward signal.*

The safety envelope must therefore be derived from classical constraints, because learned ones cannot carry it. The ML navigator operates in the empirical space where rules are probabilistic and boundaries shift with better architectures. The shield operates in the axiomatic space where {% katex() %}N \leq N_{\max}{% end %} is an enforced physical reality and CAP exclusion zones are mathematical fact. A learned safety envelope is only a statistical estimate of where the cliff is, revised at every gradient step, so mixing the two is fatal.

The safety envelope is strictly smaller than the achievable region whenever SLA constraints cut into it: all points in {% katex() %}\mathcal{E}{% end %} are in {% katex() %}\Omega{% end %}, but not all points in {% katex() %}\Omega{% end %} are in {% katex() %}\mathcal{E}{% end %}. Points in {% katex() %}\Omega \setminus \mathcal{E}{% end %} are physically reachable but operationally forbidden. Points outside {% katex() %}\Omega{% end %} are unreachable by any means: the hallucination target.

**The Shielded Navigator Pattern.** The shield is the runtime enforcement layer that maps every navigator proposal to the nearest feasible action in {% katex() %}\mathcal{E}{% end %}:

{% katex(block=true) %}
a_{\text{exec}} = \mathcal{S}(a_{\text{prop}},\, s) = \underset{a' \in \mathcal{E}(s)}{\arg\min}\;\|a_{\text{prop}} - a'\|
{% end %}

where {% katex() %}a_{\text{prop}} = \pi_\theta(a \mid s){% end %} is the navigator's proposal and {% katex() %}a_{\text{exec}}{% end %} is what actually executes. Two properties hold whenever the shield's model of state transitions is correct. (1) No executed action violates a hard constraint, so the system never enters an excluded corner whatever the navigator proposes. (2) The navigator's exploration is unrestricted within {% katex() %}\mathcal{E}{% end %}, so the shield does not impede learning inside the safe region. A third depends on the learner: a navigator that receives its overrides as feedback learns the boundary of {% katex() %}\mathcal{E}{% end %}, and override frequency falls as the policy matures. The first two constitute the shielded {% term(url="https://en.wikipedia.org/wiki/Reinforcement_learning", def="Reinforcement Learning: a machine learning approach where an agent learns optimal behavior by taking actions and receiving reward signals") %}RL{% end %} guarantee.

**MAPE-K Grounding.** The shielded navigator is a formal instance of the MAPE-K autonomic control loop (Monitor-Analyze-Plan-Execute-Knowledge). The fidelity gap monitor and drift triggers constitute the **Monitor** phase. The RL agent's policy inference over the current state is the **Analyze** phase. Its action proposal {% katex() %}a_{\text{prop}}{% end %} is the **Plan** output. The shield is the **Execute** constraint policy: every plan is filtered against {% katex() %}\mathcal{E}{% end %} before reaching the actuator. The **Knowledge** base has two layers with distinct update semantics. The static layer (axiomatic constraints: CAP, FLP, USL coefficients from the birth certificate) is updated only by re-measurement triggered by Drift Triggers, never by the navigator's learning. The dynamic layer (world model {% katex() %}\hat{\Omega}(\pi){% end %}) is updated through retraining. This partition is architecturally load-bearing: a navigator that could write its own static Knowledge layer could learn to expand the Safety Envelope, converting impossibility constraints into soft learned boundaries. The formal shield guarantee holds only when the static Knowledge layer is current: stale USL coefficients or missing constraint specifications produce a shield that is formally correct about the wrong constraint set.

*Shield specification brittleness.* "When the shield's model of state transitions is correct" is load-bearing. The formal guarantee holds for the shield as specified. It cannot hold for constraints that were not specified, specified ambiguously, or specified against monitoring infrastructure that itself has latency or sampling gaps. The production safety chain (hard constraint, to formal specification, to shield implementation, to monitoring infrastructure, to correct execution) has brittle links at each step. A constraint specified as "availability > 99.9% in any 5-minute window" fails silently if the availability monitor reports with 10-minute lag: the shield passes proposals that violate the intent while satisfying the letter. A shield enforcing `N ≤ N_max` using a cached value of N_max from three months ago enforces the wrong bound. A shield that requires reading distributed state for verification is itself subject to the coordination properties it enforces, so it can split-brain. The shield makes the specification and monitoring problem load-bearing. If the specification is wrong, the formal guarantee is correct about the wrong thing.

**Verification Overhead.** The shield has a price. Every action proposal requires {% katex() %}k{% end %} constraint checks at a decision rate of {% katex() %}r{% end %} per second:

{% katex(block=true) %}
V_{\text{OH}} = k \cdot r \cdot T_{\text{check}}
{% end %}

where {% katex() %}T_{\text{check}}{% end %} is the per-constraint validation time. Hard arithmetic bounds (quorum size floor, node count ceiling) cost microseconds per check and fit on the critical path at any decision rate. Constraints involving cross-component state (quorum overlap invariants, split-brain detection, {% katex() %}N_{\max}{% end %} from the current fitted {% katex() %}\kappa + \beta{% end %}) require reading distributed state, at milliseconds per check. At high decision rates (a bandit making 1,000 routing decisions per second), a 5ms cross-component constraint check adds 5 seconds of blocking verification overhead per second of operation. The constraint set must be partitioned: fast local checks on the critical path, slow distributed checks moved to an asynchronous pre-commitment filter that validates the envelope ahead of the decision epoch, off the critical path.

<div class="illustrative">

| Constraint type | Example | {% katex() %}T_{\text{check}}{% end %} | On critical path? |
| :--- | :--- | :--- | :--- |
| Arithmetic bound | {% katex() %}N \leq N_{\max}{% end %}, quorum {% katex() %}\geq \lceil (N+1)/2 \rceil{% end %} | {% katex() %}<1\,\mu\text{s}{% end %} | Yes |
| Consistency level floor | Write consistency cannot drop below SLA-specified minimum | {% katex() %}<1\,\mu\text{s}{% end %} | Yes |
| State membership | Log monotonicity, quorum overlap across config change | 1–5ms | Pre-commit filter |
| Envelope freshness | Is the safety envelope's {% katex() %}N_{\max}{% end %} from the last USL fit still current? | Requires re-measurement | Background job |

</div>

The last row names the fundamental staleness problem. Verifying the envelope against the current achievable region means re-running the load test and the fit with the same {% term(url="@/blog/2026-03-20/index.md#def-13", def="Coordinated Omission: a benchmark error where request issuance pauses during system overload, systematically underestimating tail latency") %}CO{% end %}-free {% katex() %}\kappa + \beta{% end %} measurement procedure from [The Physics Tax](@/blog/2026-03-20/index.md). A safety envelope derived from a three-month-old measurement is a shield against the boundary that existed three months ago. {% katex() %}\kappa + \beta{% end %} drift may have moved {% katex() %}N_{\max}{% end %} from 18 to 14, and the navigator can hallucinate operating points that were once in {% katex() %}\mathcal{E}{% end %} but are now in {% katex() %}\Omega \setminus \mathcal{E}{% end %}. The Verification Overhead includes the cost of keeping the envelope current, which is non-trivial.

**The Verification Bottleneck.** The {% katex() %}V_{\text{OH}}{% end %} formula above treats verification as a tax on throughput. At low decision rates it is. At high decision rates it becomes a structural ceiling: when the per-decision shield cost {% katex() %}k \cdot T_{\text{check}}{% end %} for distributed-state constraints approaches the control loop period {% katex() %}T_{\text{control}}{% end %}, the shield stops the loop. The rate-limiter navigator at {% katex() %}T_{\text{control}} = 5{,}000\,\text{ms}{% end %} absorbs a 200ms distributed check at 4% epoch overhead, which is tolerable. Compress the loop to {% katex() %}T_{\text{control}} = 500\,\text{ms}{% end %} for a routing navigator that must react to partition events, and the same check now consumes 40% of the decision epoch. At {% katex() %}T_{\text{control}} = 100\,\text{ms}{% end %}, inline blocking verification is structurally impossible: {% katex() %}k \cdot T_{\text{check}} > T_{\text{control}}{% end %}, and the shield has destroyed the control frequency the system requires.

Additional cores cannot help. A distributed-state check waits at least one inter-node round trip {% katex() %}L{% end %}, whatever the local compute, so inline blocking verification amounts to a synchronous distributed lock on every control cycle. With a 50ms check, no loop closes faster than 50ms, and the shield creates the coordination bottleneck it was designed to prevent. The fix is to **decouple the verification plane from the application plane**.

**Two-Timescale Separation.** Control theory's singular perturbation framework formalizes the prescription. Fast dynamics, changing at the control frequency, are governed by locally available state. Slow dynamics, the evolution of the safety envelope itself, are tracked on a separate, lower-frequency loop. The safety envelope {% katex() %}\mathcal{E}{% end %} changes only when system state changes: a node fails, {% katex() %}\kappa + \beta{% end %} drifts past its measurement threshold, an SLA contract is renegotiated. These events are rare on the timescale of individual control decisions, so the envelope belongs on the slow loop. The architecture separates into two planes:

- **Maintenance plane** (period {% katex() %}T_{\text{slow}}{% end %}): A background process re-derives {% katex() %}\mathcal{E}{% end %} from live system state: re-running the load test to fit a fresh {% katex() %}\kappa + \beta{% end %}, querying the partition detector, confirming quorum membership. Runs at {% katex() %}T_{\text{slow}} \gg k \cdot T_{\text{check}}{% end %}, so distributed verification is a small fraction of the update period, never a deadline. Atomically publishes a versioned envelope snapshot on completion.
- **Application plane** (period {% katex() %}T_{\text{control}}{% end %}): The navigator's proposal is tested against the most recently committed snapshot. An O(1) local predicate check with no network I/O and no quorum, sub-microsecond regardless of cluster size.

Between maintenance cycles the application plane operates on a snapshot that may be up to {% katex() %}T_{\text{slow}}{% end %} stale.

**The Staleness Budget.** Staleness is not free. An envelope computed {% katex() %}T_{\text{slow}}{% end %} seconds ago may not reflect a node failure that occurred {% katex() %}T_{\text{slow}} - \epsilon{% end %} seconds ago. If envelope-invalidating events arrive as a Poisson process with mean inter-arrival time {% katex() %}\bar{T}_{\text{change}}{% end %}, and the cost of a mis-shielded proposal is {% katex() %}C_{\text{slip}}{% end %}, the expected staleness cost per maintenance cycle is:

{% katex(block=true) %}
\mathbb{E}[C_{\text{stale}}] \approx \frac{T_{\text{slow}}}{\bar{T}_{\text{change}}} \cdot C_{\text{slip}}
{% end %}

For a topology-stable cluster where hardware failures arrive at a mean rate of once per 72 hours ({% katex() %}\bar{T}_{\text{change}} = 259{,}200\,\text{s}{% end %}) with a 30-second refresh ({% katex() %}T_{\text{slow}} = 30\,\text{s}{% end %}), the staleness exposure per cycle is {% katex() %}1.2 \times 10^{-4}{% end %}, which is negligible. For a spot-instance pool where topology shifts every few minutes ({% katex() %}\bar{T}_{\text{change}} = 180\,\text{s}{% end %}), the same 30-second window produces 17% per-cycle exposure: {% katex() %}T_{\text{slow}}{% end %} must compress, or the maintenance plane must subscribe to topology-change events and publish an envelope update on each event, with no fixed polling timer. Document {% katex() %}T_{\text{slow}}{% end %} explicitly in the {% term(url="https://adr.github.io/", def="Architecture Decision Record: a structured document capturing a significant architectural choice, its context, and its trade-offs") %}ADR{% end %} alongside the envelope bounds, because it is part of the safety contract.

**Boundary Proposals: Hard Rejection Over Optimistic Execution.** The cached envelope handles proposals clearly interior to {% katex() %}\mathcal{E}{% end %} with an O(1) local predicate check. Proposals that land near a constraint boundary (close enough that staleness could flip their validity) require a different treatment. The tempting pattern is optimistic execution: accept the proposal immediately and asynchronously verify, compensating if verification fails. This pattern is wrong for infrastructure safety limits.

Compensation works only when the damage from an invalid proposal can be undone. For application state (a shopping cart, a session preference), rollback is well-defined. For infrastructure limits, the damage is already in the system by the time async verification completes. If the navigator optimistically accepts a `sync_interval = 30ms` proposal that the async verifier rejects 500ms later, the system has already operated for 500ms below the derived floor. That window may have pushed exchange commits past the regional leaders' budget, admitted requests that breach the 5% Overage Rate SLA, or both. "Restoring the prior interval" does not undo the traffic that already transited at the wrong interval. You cannot issue a compensating action for network saturation that has already occurred.

The correct treatment for boundary proposals is **immediate static fallback routing**: if the cached envelope places the proposal within a configurable margin of a constraint boundary (not clearly interior), route it to the static fallback value without executing or queuing it. The static fallback is a known-safe pre-computed value, the same value the heuristic shield falls back to. This design deliberately trades some frontier performance (occasionally routing to a conservative static value when the proposal may in fact be valid) for unconditional safety. The maintenance plane closes this gap: when the next envelope publication narrows the boundary uncertainty, the navigator resumes using the full cached envelope. Tighten {% katex() %}T_{\text{slow}}{% end %} if static fallback routing fires at high frequency, because that signals boundary uncertainty that is too large, and leave the routing rule as it is.

**Heuristic Shields: Defense in Depth Without a Formal Model.** The formal safety shield (the Shielded Navigator pattern above) intercepts navigator proposals that violate the derived safety envelope. That envelope covers constraints where a correct derivation exists: axiomatic bounds and measurement-derived bounds. For the slice of the operating space that cannot be fully enumerated (emergent failure modes, incomplete state-transition models, deployment-environment specifics that no model anticipates), a second, outer defense layer complements the formal shield: the heuristic shield.

A heuristic shield is a set of hard-coded, model-free rules applied before the formal shield sees the proposal. Each rule is stateless, runs in O(1), and encodes a conservative bound on a dimension where the cost of exceeding the bound is catastrophic and the cost of being too conservative is recoverable. The rules make no claim to a formal model. They are engineering judgment crystallized into a failsafe.

The following diagram shows the two-layer defense: the heuristic shield inspects proposals first. Only those passing all stateless rules reach the formal safety envelope check.

{% mermaid() %}
flowchart TD
    NAV["Navigator: proposes action"]:::entry
    H_SHIELD{"Heuristic shield<br/>hard-coded rules, stateless O(1)"}:::decide
    H_BLOCK["Reject + escalate to static fallback"]:::warn
    F_SHIELD{"Formal shield<br/>derived safety envelope<br/>axiomatic + measured constraints"}:::decide
    F_SUB["Substitute nearest feasible point"]:::ok
    EXECUTE["Execute proposal"]:::ok

    NAV --> H_SHIELD
    H_SHIELD -->|"rule fires"| H_BLOCK
    H_SHIELD -->|"all rules pass"| F_SHIELD
    F_SHIELD -->|"envelope violated"| F_SUB
    F_SHIELD -->|"inside envelope"| EXECUTE

    classDef entry fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef decide fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef warn fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray: 4 4;
{% end %}

Valid heuristic rules share four properties: they are **stateless** (the outcome depends only on the current proposal and never on history), **O(1)** (no database lookups, network calls or aggregation), **hard-coded** (the threshold lives in the binary or a locked config, outside any learned model or tunable parameter), and **conservative by design** (the threshold sits well inside the actual safety limit, erring toward rejection). A rule that requires reading state, calling a model, or dynamically adjusting its threshold is a second navigator, whatever its label, and belongs outside the shield.

Concrete examples applicable to the regional rate limiter case study:

| Rule | Threshold | Rationale |
| :--- | :--- | :--- |
| Min sync interval floor | Reject any proposal with `sync_interval < 25ms`: half the formal shield floor | Formal floor is 50ms. The heuristic floor adds a hard margin below measurement error. Even if the formal shield's estimate of the one-way delay is off, the heuristic catches the extreme. |
| Max sync interval ceiling | Reject any proposal with `sync_interval > 500ms` | Formal ceiling is 250ms, four exchanges inside the one-second partition timer. At 500ms only two fit, and one late exchange can trip the partition rule. Heuristic catches proposals near that point even if the formal envelope was entered wrongly. |
| Rate floor | Reject any proposal that reduces `sync_interval` by more than 50% in a single step | Navigator policy may be valid on average but produce step-function drops in bursty traffic. Single-step floor-to-floor drops amplify downstream propagation. |
| Static fallback gate | If three consecutive proposals are heuristic-blocked, suspend navigator and engage static `sync_interval = 50ms` | Three blocked proposals in sequence indicate the navigator's distribution has departed from normal operating range. Human review is required before resuming. |

The heuristic shield rejects and escalates, and by design it never substitutes a corrected value. A formal shield computes the nearest feasible point within the derived envelope, because it has a model to do so correctly. A heuristic shield has no model. Substituting a "corrected" value under an incomplete model is the model-gap failure mode in disguise. When a heuristic fires, the output is either the static fallback (a known-safe pre-computed value) or a direct escalation to human review. The absence of model-derived substitution is the source of safety.

**Heuristic drift under deployment pressure.** Hard-coded thresholds in heuristic shields are frequently relaxed incrementally to reduce alert noise. Each individual adjustment is small. The cumulative effect over six months is that the heuristic floor approaches the formal shield floor and the outer defense layer collapses. Lock heuristic thresholds to the ADR and require a formal safety-envelope review before any relaxation. The threshold value lives in the ADR, where an on-call slack thread cannot lose it.

**The Shielded Navigator, a Case Study: Shielded RL Control of Counter Sync Intervals.** The regional Raft rate limiter counter from [The Logical Tax](@/blog/2026-03-27/index.md) has two runtime settings, `sync_interval` and the one-second partition timer, and the navigator tunes only the first: the period between cross-region count exchanges. Shorter intervals make each region's view of the other younger and reduce the Overage Rate (less over-admission when the quota runs out) at the cost of more exchange work, in cross-region messages and in commits to each regional log. Longer intervals save that work at the cost of a higher Overage Rate. An RL navigator adjusts `sync_interval` dynamically based on observed traffic patterns.

The navigator's state space is `{traffic_rate, overage_last_minute, exchange_load_5s, sync_interval_current}`. Each action multiplies the current `sync_interval` by a factor in `{0.5, 0.75, 1.0, 1.25, 2.0}`. The reward is {% katex() %}-w_o \cdot \text{overage\_count} - w_b \cdot \text{exchange\_load}{% end %}, a weighted penalty on over-admission and exchange cost simultaneously. At peak traffic the navigator tightens the interval, and off-peak it relaxes it. Without a shield, the navigator can propose `sync_interval = 20ms` (below the derived floor) or `sync_interval = 2s` (past the partition timer, so every healthy exchange looks like a partition and both regions halve their remaining quota).

The safety envelope for this navigator, recorded in its governance ADR:

| Constraint | Bound | Derivation | Basis |
| :--- | :--- | :--- | :--- |
| `sync_interval` lower bound | 50ms | A view is `sync_interval` plus the 50ms one-way delay old. At 50ms the interval equals that delay, and halving it again shortens the view age by a quarter while doubling the exchange commits in each regional log | Derivation |
| `sync_interval` upper bound | 250ms | Four exchanges fit inside the one-second partition timer, so one late exchange cannot trip it. The overrun at the quota rate is then {% katex() %}16.7/\text{s} \times 0.3\,\text{s} = 5{% end %} requests a minute | Derivation |
| Overage Rate SLA floor | at most 5% of quota | Product requirement from The Logical Tax: 50 requests per quota minute at 1,000 req/min. With view age {% katex() %}a{% end %}, the bound holds while demand at exhaustion stays below {% katex() %}50/a{% end %}, 167 requests a second at the upper bound | Requirement |
| Write quorum | {% katex() %}\geq \lceil (N+1)/2 \rceil{% end %} | Raft safety invariant: immutable | Axiomatic |

The navigator's control loop runs at a 5-second observation cadence:

*Monitor.* Sample `{overage_last_minute, exchange_load_5s, traffic_rate_5s, sync_interval_current}` from counter metrics.

*Analyze.* Classify on the observed count, never on the forecast (classifying the forecast is how the burst in the attention-theater case study passed a 58-overage minute). If `overage_last_minute > 25` (half the 5% tolerance of 50 requests), the sync interval is too long. If `exchange_load > 0.7` times the share of leader capacity budgeted for exchanges, it is too short. Otherwise, the current position is acceptable.

*Plan.* The navigator proposes a new `sync_interval` using policy {% katex() %}\pi(\text{action} \mid s){% end %}. The proposal may fall outside `[50ms, 250ms]` when the navigator's world model has diverged from current traffic conditions, the world model fidelity gap (Definition 20).

*Execute through the shield.* The proposed `sync_interval` is checked against the safety envelope. If the proposal is below 50ms, the shield substitutes 50ms. If above 250ms, the shield substitutes 250ms. The shield activation rate is the fraction of navigator proposals that require substitution. At commissioning: shield activation 12% (the navigator has not yet learned the envelope boundary). After 200 control cycles: shield activation 1.4% (the navigator's policy has learned to stay inside the envelope without correction). A rising shield activation rate after the learning phase indicates world model drift: the navigator's beliefs about the achievable `sync_interval` range no longer match the current system state.

The safety envelope is derived, with no learning involved, from the architecture constraints above and refreshed whenever the cross-region delay, the partition timer or the quota SLA changes. The navigator explores freely within it, and the shield prevents it from proposing configurations that violate the derived floor, the partition timer or the quota SLA regardless of what the reward signal suggests.

High shield activation reads green on the dashboard as "safety system is working." What it actually reports is a fidelity gap. Frequent intercepts mean the navigator's world model has drifted. It is proposing operating points that only exist in its stale beliefs about the cluster. Tightening the shield changes nothing. The navigator will hit the tighter boundary at the same rate. The fix is to retrain on current boundary data, so proposals land inside {% katex() %}\mathcal{E}{% end %} without correction in the first place.

> **Confidence blindness.** Shield activation declines from 12% at commissioning to 0.1% over six months as the navigator learns the envelope. Fourteen months later a cable fault reroutes the cross-region path, and the one-way delay rises from 50ms to 70ms, which moves the derived floor to 70ms. The envelope still encodes the 50ms floor from commissioning. The navigator proposes 55ms, the shield passes it, and the limiter pays exchange work below the floor the current delay gives. The fix is to refresh the envelope whenever an input of its derivation changes, the cross-region delay included, and on the same schedule as the USL re-fits, because a measurement-derived constraint set expires when the measurement does.


---

## Synthesis: Same Geometry, New Instruments

Both roles of AI, expanding the map and navigating the map, involve the same {% term(url="@/blog/2026-03-14/index.md#def-1", def="The set of operating points a system can reach given its architecture, protocol choices, and network model") %}achievable region{% end %} from [The Impossibility Tax](@/blog/2026-03-14/index.md). The new axes (accuracy, explainability, privacy) add dimensions to the consistency/latency/throughput axes and replace none of them. The navigator role (bandits, {% term(url="https://arxiv.org/abs/2103.09568", def="Multi-Objective Reinforcement Learning: RL where the agent optimizes a vector of objectives, one reward per objective") %}multi-objective RL{% end %}) automates the movement policy on the frontier and leaves the trade-offs, and the fundamental geometry, unchanged.

**Ledger Update: {% katex() %}\mathbf{T}_{\text{stoch}}{% end %}.** This post adds the third component to {% katex() %}\mathbf{T}{% end %}: {% katex() %}\mathbf{T}_{\text{stoch}} = (\mathrm{FG}_{\text{model}}, B_{\text{explore}}){% end %}. Two measurement concepts introduced here, environmental variance {% katex() %}\sigma_{\text{env}}{% end %} (Definition 22) and compaction debt {% katex() %}D_{\text{comp}}{% end %} (Definition 23), stay outside the vector: they describe the conditions under which the other components were measured. The world model fidelity gap {% katex() %}\mathrm{FG}_{\text{model}}{% end %} ({% term(url="#def-20", def="Volume of the navigator's learned achievable region that does not exist in the true achievable region: the set of hallucinated operating points the navigator believes are reachable") %}Definition 20{% end %}) is the operational component, the interest rate on the system's world model debt. The exploration budget {% katex() %}B_{\text{explore}}{% end %} ({% term(url="#def-18", def="The expected extra cost of exploratory actions over the current best-known policy: exploration probability times per-exploration cost times request rate") %}Definition 18{% end %}) prices navigator learning: the {% term(url="https://en.wikipedia.org/wiki/Service-level_agreement", def="Service-Level Agreement: a contractual commitment specifying availability, latency, and error-rate thresholds") %}SLA{% end %} cost of exploratory actions during bandit or multi-objective RL training. Both are payable continuously: {% katex() %}\mathrm{FG}_{\text{model}}{% end %} on every decision round as an epistemic overhead, {% katex() %}B_{\text{explore}}{% end %} on every exploratory action as a direct SLA exposure. The privacy budget {% katex() %}\epsilon{% end %}, where a differential-privacy mechanism is deployed, is recorded as an Assumed Constraint, outside {% katex() %}\mathbf{T}_{\text{stoch}}{% end %}. The Pareto Ledger from [The Physics Tax](@/blog/2026-03-20/index.md) now tracks three tax components simultaneously: a system running an AI navigator has entries for {% katex() %}\mathbf{T}_{\text{phys}}{% end %}, {% katex() %}\mathbf{T}_{\text{logic}}{% end %}, and {% katex() %}\mathbf{T}_{\text{stoch}}{% end %}, all paid at every operating point, none canceling the others.

The three movement types apply directly to AI systems:

**Movement toward the frontier.** It starts by identifying that the serving model sits in the interior of its accuracy/latency achievable region. The interior diagnostic (move compression by one step in either direction, measure how accuracy responds) reveals free improvement. In an illustrative case, a team validates BERT-large at FP32 on GPU (P99 120ms, F1 0.893), ships under deadline to a CPU inference tier, and measures P99 320ms: the same accuracy at 2.7x the latency. FP16 on that CPU gives P99 185ms at F1 0.891, a 42% latency reduction within accuracy measurement noise, which is the free improvement. INT8 gives P99 52ms at F1 0.877, below the team's 0.88 accuracy floor, a genuine trade-off requiring a decision. The free improvement was never measured because the evaluation frontier (GPU) and the deployment frontier (CPU) are different objects, and the interior diagnostic was never run.

**Movement along the frontier.** Compression choice trades accuracy for latency. The fidelity gap measures the capability/explainability position. These are genuine trade-offs: each gain demands a corresponding loss, quantified by the definitions in this post.

**Expansion of the frontier.** Speculative decoding makes accuracy/latency points reachable that no compression technique can reach. Hardware upgrade changes the frontier shape. Mechanistic interpretability expands the capability/explainability frontier by analyzing the circuits themselves. Multi-objective RL is not in this list: it reaches more of the existing frontier at runtime than a static policy can, and it adds no point to it.

---

The AI hype cycle runs on one specific claim: that learning systems escape the trade-off constraints that govern classical systems. The achievable region framework shows exactly where that claim fails. Every compression technique moves along the accuracy/latency frontier and cannot escape it. Every multi-objective RL policy navigates to a point on the Pareto set and cannot conjure points outside it. What AI genuinely does is expand some frontiers (speculative decoding, mechanistic interpretability) and automate navigation on others (bandits, multi-objective RL). Those are real improvements, and each still operates inside an achievable region set by hardware and data.

The three-tax structure of the series completes here. Physics taxes price hardware-determined costs in {% katex() %}\kappa{% end %} and nanoseconds, paid whether AI is present or not. Logical taxes price protocol-determined costs in RTTs and {% katex() %}N_{\max}{% end %}, paid on every coordination event. Stochastic taxes price uncertainty-determined costs in accuracy, fidelity, and privacy budget, paid by every system that relies on a learned approximation in place of an analytically derived function. All three apply at once, and paying one leaves the other two owed.

Do not conflate these taxes. A temporary optimization bottleneck is easy to mistake for a law of compute. A quantization cliff can move with the next architecture, while the CAP theorem and FLP never will. As a distributed systems engineer, your job is to build a system that survives the frontier you have today, without waiting for the research breakthrough that moves it. The stochastic tax is the price of operating within the limits of current approximations. You must budget for it just as rigorously as your network timeouts.

**Stochastic Tax Position Audit.** Four steps before deploying any AI navigator. The stochastic tax shows up in incidents, long after the load tests passed.

**Step 1: Measure {% katex() %}\mathrm{FG}_{\text{model}}{% end %} at steady state and burst.** Run the navigator in shadow mode (proposals logged but never executed) for a minimum of 8 hours of steady traffic, then run the burst induction test for three quota minutes. Record the average {% katex() %}\mathrm{FG}_{\text{model}}{% end %} in both conditions. If the average exceeds 3 at steady state, the world model is miscalibrated at baseline. Do not proceed to deployment. If {% katex() %}\mathrm{FG}_{\text{model}}{% end %} exceeds 10 at burst onset, document the fallback-to-static-policy threshold in the {% term(url="https://adr.github.io/", def="Architecture Decision Record: a structured document capturing a significant architectural choice, its context, and its trade-offs") %}ADR{% end %} before deployment, ahead of the first production incident that exercises it.

**Step 2: Price {% katex() %}B_{\text{explore}}{% end %} in SLA units.** Measure {% katex() %}p_{\text{explore}}{% end %} (fraction of decisions that invoke exploratory actions) and {% katex() %}C_{\text{explore}}{% end %} (per-exploration added latency versus the greedy policy). Compute {% katex() %}B_{\text{explore}} = p_{\text{explore}} \times C_{\text{explore}} \times \lambda{% end %}. Present this to the SLA owner before any production rollout. An exploration probability of 5% sets no budget until it is multiplied out: {% katex() %}B_{\text{explore}}{% end %} is the budget, denominated in latency units at the current request rate.

**Step 3: Verify shield envelope currency.** Confirm the safety envelope was derived from a {% katex() %}\kappa + \beta{% end %} measurement taken within the last quarter and after the last significant infrastructure event. An older envelope shields the boundary as it stood when it was measured.

**Step 4: Price the operability {% katex() %}O{% end %} of navigator failure modes.** For each failure mode introduced by the navigator (world model drift, burst-condition {% katex() %}\mathrm{FG}_{\text{model}}{% end %} spike, stale safety envelope) compute {% katex() %}O_{\text{protocol}}{% end %} using Definition 16 from [The Logical Tax](@/blog/2026-03-27/index.md). A navigator whose diagnosis requires simultaneously inspecting the {% katex() %}\mathrm{FG}_{\text{model}}{% end %} time series, shield activation history, control loop phase state, and training data provenance introduces four concurrent diagnostic streams with up to two simultaneous transitions: {% katex() %}O_{\text{protocol}}(\text{navigator failure}) \approx 4 \times 2 = 8{% end %}. Total operability cost {% katex() %}O_{\text{total}} = O_{\text{protocol}}(\text{protocol}) + O_{\text{protocol}}(\text{navigator}){% end %}: for the rate limiter, {% katex() %}O_{\text{protocol}}(\text{Raft}) + O_{\text{protocol}}(\text{navigator}) = 6 + 8 = 14{% end %}, above the {% katex() %}O_{\text{protocol}} > 10{% end %} Drift Trigger. Navigator failure modes require runbook coverage before production deployment.

### Pareto Ledger: Stochastic Taxes

<div class="illustrative">

| Tax Type | Metric / Notation | Price Paid: Rate Limiter Case Study | Drift Trigger |
| :--- | :--- | :--- | :--- |
| Stochastic: Fidelity | {% katex() %}\mathrm{FG}_{\text{model}}(t) = \lvert d_{\text{actual}}(t+\tau) - \hat{d}(t+\tau) \rvert{% end %} | avg {% katex() %}\mathrm{FG}_{\text{model}}{% end %} = 1.8 requests (steady state), and {% katex() %}\mathrm{FG}_{\text{model}} = 53{% end %} at burst onset: operability ceiling reached | {% katex() %}\mathrm{FG}_{\text{model}}{% end %} avg > 10 for 2 consecutive windows: schedule navigator retraining |
| Stochastic: Exploration | {% katex() %}B_{\text{explore}} = p_{\text{explore}} \times C_{\text{explore}} \times \lambda{% end %} | Static baseline: {% katex() %}B_{\text{explore}} = 0{% end %}. Learning phase: here {% katex() %}\lambda{% end %} is the navigator's decision rate, and 40% of its 0.2 decisions a second are exploratory, 0.08 a second, each charged {% katex() %}C_{\text{explore}}{% end %} | {% katex() %}B_{\text{explore}}{% end %} exceeds approved SLA cap: reduce exploration probability |
| Stochastic: Operability | Shield activation rate: fraction of navigator proposals intercepted | 12% at commissioning, 1.4% after 200 control cycles | Rate > 5% after learning phase. Two actions required: (1) retrain the navigator on the current frontier model, and (2) re-run the perf lab USL fit, because a navigator can correctly model a frontier that has shifted since commissioning |

</div>

Two measurement concepts used throughout this post get their formal statements here, because every coefficient measured on shared infrastructure depends on them.

<span id="def-22"></span>

**Definition 22** (Environmental Variance). *The environmental variance {% katex() %}\sigma_{\text{env}}{% end %} is the sample standard deviation of the {% term(url="@/blog/2026-03-20/index.md#def-11", def="Per-node-pair overhead of maintaining consistent shared state, whose contribution to coordination cost grows quadratically in node count") %}USL coherency coefficient{% end %} {% katex() %}\kappa{% end %} across {% katex() %}n{% end %} independent load-test windows on shared cloud infrastructure:*

{% katex(block=true) %}
\sigma_{\text{env}} = \sqrt{\frac{1}{n-1} \sum_{i=1}^{n} (\kappa_i - \bar{\kappa})^2}
{% end %}

*where {% katex() %}\kappa_i{% end %} is the coefficient fitted in window {% katex() %}i{% end %} and {% katex() %}\bar{\kappa}{% end %} is the window mean. {% katex() %}\sigma_{\text{env}} = 0{% end %} on dedicated bare-metal hardware under constant load. {% katex() %}\sigma_{\text{env}} > 0{% end %} whenever noisy-neighbor CPU steal-time, NIC interrupt coalescing, or memory bandwidth contention varies across windows. {% katex() %}\sigma_{\text{env}}{% end %} sets the half-width of the uncertainty band around any frontier measured on shared infrastructure, and it is the jitter component of the environment's cost.*

<span id="def-23"></span>

**Definition 23** (Compaction Debt). *The compaction debt {% katex() %}D_{\text{comp}}{% end %} of an {% term(url="https://en.wikipedia.org/wiki/Log-structured_merge-tree", def="Log-Structured Merge-Tree: a data structure that buffers writes in memory and flushes sorted runs to disk, deferring merge cost to background compaction") %}LSM{% end %}-backed storage node is the ratio of the current unmerged run depth to the target compaction depth:*

{% katex(block=true) %}
D_{\text{comp}} = \frac{d_{\text{actual}}}{d_{\text{target}}}
{% end %}

*where {% katex() %}d_{\text{actual}}{% end %} is the current number of unmerged sorted runs and {% katex() %}d_{\text{target}}{% end %} is the depth at which compaction throughput equals write rate. {% katex() %}D_{\text{comp}} > 1{% end %} when the write rate exceeds background compaction capacity: each new read must scan {% katex() %}d_{\text{actual}}{% end %} runs where {% katex() %}d_{\text{target}}{% end %} would do, increasing {% katex() %}K_{\text{scan}}{% end %} (from the Read-Path Merge Tax in [The Logical Tax](@/blog/2026-03-27/index.md)) and raising {% katex() %}\kappa_{\text{eff}}{% end %} above its bare commissioning value. Compaction debt is a main driver of entropy-driven frontier drift in storage-intensive distributed systems.*

---

## References

1. A. Gholami, S. Kim, Z. Dong, Z. Yao, M. Mahoney, K. Keutzer. "A Survey of Quantization Methods for Efficient Neural Network Inference." In *Low-Power Computer Vision: Improving the Efficiency of Artificial Intelligence*, CRC Press, 2022.

2. Y. Leviathan, M. Kalman, Y. Matias. "Fast Inference from Transformers via Speculative Decoding." *ICML*, 2023.

3. G. Van den Broeck, A. Lykov, M. Schleich, D. Suciu. "On the Tractability of SHAP Explanations." *AAAI Conference on Artificial Intelligence*, 2021.

4. L. Semenova, C. Rudin, R. Parr. "On the Existence of Simpler Machine Learning Models." *ACM Conference on Fairness, Accountability, and Transparency (FAccT)*, 2022.

5. M. Ribeiro, S. Singh, C. Guestrin. "Why Should I Trust You?: Explaining the Predictions of Any Classifier." *KDD*, 2016.

6. S. Lundberg, S. Lee. "A Unified Approach to Interpreting Model Predictions." *NeurIPS*, 2017.

7. S. Jain, B. Wallace. "Attention is not Explanation." *NAACL*, 2019.

8. C. Olah, N. Cammarata, L. Schubert, G. Goh, M. Petrov, S. Carter. "Zoom In: An Introduction to Circuits." *Distill*, 2020.
