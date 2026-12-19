+++
authors = ["Yuriy Polyulya"]
title = "The Physics Tax — The Coherency Bill Your Hardware Runs Before the Protocol Speaks"
description = "Hardware runs a coherency bill on every distributed system before any protocol is chosen. Cache invalidation, NIC saturation, and memory bus contention add a cost that grows quadratically with node count under the Universal Scalability Law, and it sets a throughput ceiling no software optimization can move. Tail latency fans out geometrically through every microservice hop, invisible to average-latency dashboards. Both are irreducible. The Pareto Ledger (fitted coherency coefficients kappa+beta, measured N_max, coordinated-omission-free P99) converts these pre-protocol costs into documented numbers before any architecture decision is made."
date = 2026-03-20
updated = 2026-12-19
slug = "architecture-compromise-part2-distributed-systems-tax"
draft = false

[taxonomies]
tags = ["distributed-systems", "trade-offs", "capacity-planning"]
series = ["architecture-of-compromise"]

[extra]
toc = false
series_order = 2
series_title = "The Architecture of Compromise: A Geometric Framework for Pricing Distributed Trade-offs"
series_description = """<div class="series-lede">A common illusion in distributed systems design is that you get to choose whether to pay the tax, when a formal proof already decided the only real choice is which currency it's paid in.</div>A standalone thinking framework for distributed engineers. Perfect systems do not exist, and the reason is a formal proof of impossibility, whatever the engineers' skill. This series turns that formal result into a practical instrument: the achievable region that defines what is possible, the Pareto frontier where genuine trade-offs live, and a decision framework for choosing your operating point deliberately."""
katex = true
+++

## The Cost of Distribution

The platform team added nodes to the rate limiter's counter-shard service every time quota enforcement fell behind peak traffic. At 6 nodes the throughput curve had been climbing, and at 10 nodes it plateaued. They tripled the cluster to 30 nodes, and throughput dropped 38% within an hour of the rollout completing.

A two-hour run in a performance lab before any of those rollouts would have predicted the drop. Drive a staging cluster at 1, 2, 4, 8, 16, 24 and 32 nodes, record the throughput at which each size saturates, and fit a curve to the points. The curve gives the node count where throughput peaks. Production cannot run this experiment cleanly, because neighbors, live traffic and deployments all move while the node count is changing. Its job is to show whether the running system still matches the curve the lab produced.

The on-call engineer's first instinct was to look for the broken node. CPU was healthy across the fleet, network utilization was nominal, error rates were flat, and the load balancer showed even distribution. No alert fired. Dashboards reported a healthy cluster that was, inexplicably, slower than it had been before the scale-out. The team reverted the last deployment, and nothing changed. They blamed the load balancer, filed a bug, and rolled the cluster back to 10 nodes, and throughput recovered. They concluded that 30 nodes was somehow "too many" and moved on.

What no dashboard showed them: the number of node pairs. At 10 nodes there are 45 pairs. At 30 nodes there are 435: nearly ten times as many coordination channels for three times as many nodes. Every state-sharing event in the cluster (counter synchronization, quorum acknowledgment, invalidation broadcast) touches some fraction of those pairs. The cost grows with {% katex() %}N(N-1){% end %}, not {% katex() %}N{% end %}. The throughput formula's denominator gained a quadratic term faster than its numerator gained a linear one. At 10 nodes they were sitting at the peak of the scaling curve. At 30 nodes they were far past it.

Nothing was misconfigured; this is a provable property of distributed systems that share state. The Universal Scalability Law (USL) makes it precise: throughput as a function of node count has a single maximum, {% katex() %}N_{\max}{% end %}, beyond which each additional node reduces total throughput. The team's cluster had an {% katex() %}N_{\max}{% end %} of approximately 10. Nobody had measured it, and the dashboards were built to detect failure, which is a different job from describing the shape of a scaling curve.

Three physics taxes apply to every system that shares state: contention, coherency and fan-out. None of them depends on the cloud provider, the language runtime or the architecture diagram. Under them sits a fourth number, the single-node throughput {% katex() %}\gamma{% end %}, which storage usually sets and which the taxes then erode. The table lists what each one costs and how it is measured. The measuring itself has its own section, [Measuring the Taxes](#measuring-the-taxes); everything before it uses the results.

| Quantity | What you pay | Design consequence | How it is measured |
| :--- | :--- | :--- | :--- |
| **Storage floor ({% katex() %}\gamma{% end %})**, the baseline the taxes erode | Single-node throughput capped at {% katex() %}1/t_{\text{fsync}}{% end %} per writer thread: 500 ops/sec at 2ms fsync P99 | Durable consensus (Raft, Paxos, Zab) sends every committed entry through storage before any node-to-node cost appears; group commit is the usual way to recover {% katex() %}\gamma{% end %} | A single-threaded synchronous write benchmark on the production disk class |
| **Contention Tax ({% katex() %}\alpha{% end %})** | Throughput ceiling at {% katex() %}\gamma/\alpha{% end %} regardless of node count | {% katex() %}\alpha > 0{% end %} whenever operations share a coordinator; Amdahl's ceiling is hard | The linear term of a {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} fit, cross-checked with leader CPU and lock contention |
| **Coherency Tax ({% katex() %}\kappa{% end %})** | Throughput peaks at {% katex() %}N_{\max}{% end %} nodes, then declines | {% katex() %}\kappa > 0{% end %} is inevitable when nodes share state; the question is how large | The quadratic term of the same fit |
| **Geometric Tax (fan-out)** | P99 of a composite request grows with fan-out width and depth | Adding fan-out for coverage raises the tail latency floor | P99 against fan-out width at a fixed load below saturation |

The three taxes contract the Pareto frontier inward, excluding operating points that a naive analysis would consider reachable. The impossibility results that define the frontier's shape are the subject of [The Impossibility Tax](@/blog/2026-03-14/index.md).

The order of measurement matters. A consensus leader serializing writes to cloud-attached block storage hits 500–1,000 ops/sec per writer thread at 1–2ms fsync P99, before a single packet crosses the network. Fit the coordination costs on a system that is already storage-bound and the fit will be confident and wrong. Measure {% katex() %}\gamma{% end %} first, recover it with group commit if it is the limit, and only then fit {% katex() %}\alpha{% end %} and {% katex() %}\kappa{% end %}. Reducing {% katex() %}\kappa{% end %} on a storage-bound system returns nothing.

---

## The Coordination Tax: Universal Scalability Law

The Universal Scalability Law ({% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %}) {{ cite(ref="1", title="Gunther (2007). Guerrilla Capacity Planning") }} gives the coordination tax a formula. Throughput peaks at a specific node count {% katex() %}N_{\max}{% end %} and declines beyond it. Most capacity planning assumes the opposite: that N nodes deliver N times the single-node throughput. Every system that shares state pays a cost per pair of nodes, the number of pairs grows quadratically, and the size of that cost decides how much horizontal headroom the system has.

Three numbers make this precise. {% katex() %}\alpha{% end %} (contention) is the serial fraction. Think of it as friction: it slows progress from the first step, because some fraction of every workload cannot run in parallel however many nodes you add. {% katex() %}\kappa{% end %} (coherency) is the synchronization overhead per pair of nodes. Think of it as gravity: weak at small node counts, growing quadratically as the cluster expands, pulling throughput back down past {% katex() %}N_{\max}{% end %}. {% katex() %}N_{\max}{% end %} is the summit, where friction and gravity together peak throughput. All three hold only for the conditions they were measured under, so a recorded value has to name those conditions.

**Three nodes, ten nodes: the connection pool version.** A connection pool manager coordinates which worker holds which database connection. At three workers, there are three pairs: worker 1 and 2, worker 1 and 3, worker 2 and 3. When worker 1 checks out a connection, it broadcasts state to the other two: two messages, trivially fast. Scale to ten workers and there are 45 pairs. Every checkout coordinates across 45 potential contention points, because each worker must reconcile its view of available connections against nine others. The per-message cost is unchanged, but every checkout now sends 4.5 times as many coordination messages as at three workers, while adding only 3.3x as many workers. At some node count in this range, the coordination overhead overtakes the throughput benefit. Adding more workers past that point makes the pool slower. Connections have not run out; knowing what everyone else is holding costs more than the marginal connection is worth. In the notation above, at 3 nodes the overhead is {% katex() %}\kappa \cdot 3 \cdot 2 = 6\kappa{% end %}. At 10 nodes it is {% katex() %}\kappa \cdot 10 \cdot 9 = 90\kappa{% end %}: fifteen times more overhead for 3.3 times more workers.

The definitions below give the three numbers a form that can be measured and fitted.

<span id="def-10"></span>

<details>
<summary>Definition 10. Contention Tax alpha: the serial fraction that caps throughput gain regardless of node count, with two distinct physical sources</summary>

**Axiom:** Definition 10: Contention Tax {% katex() %}\alpha{% end %}

**Formal Constraint:** The {% term(url="#def-10", def="Fraction of operations that must serialize through a shared resource, bounding the Amdahl component of throughput degradation") %}contention coefficient{% end %} {% katex() %}\alpha \in [0,1]{% end %} is the fraction of operations that must serialize through a shared resource: a lock, a leader node, a write coordinator. When {% katex() %}\alpha = 0{% end %}, operations are perfectly parallelizable; when {% katex() %}\alpha = 1{% end %}, all operations serialize and adding nodes provides no benefit. The {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} treats {% katex() %}\alpha{% end %} as uniform across all {% katex() %}N{% end %} nodes (equipartition). Two physically distinct mechanisms contribute: **logical contention** (lock acquisition, write coordinator serialization; software can restructure it) and **physical contention** (WAL fsync serialization, cache-line ping-pong, NIC interrupt coalescing; bound by hardware). The {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} formula does not distinguish them; the denominator grows identically regardless of cause.

**Engineering Translation:** A consensus leader on cloud-attached general-purpose block storage (~1–2ms fsync P99 on a provisioned network-attached volume) hits ~500–1,000 ops/sec per writer thread at {% katex() %}N = 1{% end %} before {% katex() %}\alpha{% end %} or {% katex() %}\kappa{% end %} are relevant, because WAL fsync is the first serialization barrier. Logical contention yields to protocol redesign; physical contention yields only to hardware topology changes or load reduction. Measure {% katex() %}\alpha{% end %} by profiling lock contention and leader queue depth; profile CPU cache miss rates and NIC interrupt affinity separately to distinguish the two sources.

</details>

<span id="def-11"></span>

<details>
<summary>Definition 11. Physical Coherency Floor: the hardware-determined minimum coordination cost paid per node-pair for shared state, below which no protocol optimization can reach</summary>

**Axiom:** Definition 11: Physical Coherency Floor {% katex() %}\kappa_{\text{phys}}{% end %}

**Formal Constraint:** The {% term(url="#def-11", def="Per-node-pair hardware-determined coherency overhead: cache invalidation, NIC contention, memory bus synchronization; the physical floor below which no protocol optimization can descend") %}physical coherency coefficient{% end %} {% katex() %}\kappa_{\text{phys}} \geq 0{% end %} is the per-node-pair overhead of hardware-level state synchronization: cache invalidation, NIC contention, memory bus coordination. A load test measures the total observed coherency, the hardware floor plus a protocol-dependent component {% katex() %}\beta{% end %}:

{% katex(block=true) %}
\kappa_{\text{total}} = \kappa_{\text{phys}} + \beta
{% end %}

{% katex() %}\kappa{% end %}'s contribution grows quadratically: each of the {% katex() %}N(N-1)/2{% end %} node pairs contributes {% katex() %}\kappa{% end %} to total overhead. Sharding into {% katex() %}K{% end %} domains reduces total coherency cost by {% katex() %}K{% end %}: a structural reset of {% katex() %}N{% end %} in the quadratic term. The effective coefficient is {% katex() %}\kappa_{\text{eff}} = (1 - \chi)\,\kappa/K + \chi\,\kappa{% end %} where {% katex() %}\chi{% end %} is the fraction of cross-shard operations.

**Engineering Translation:** No protocol choice can reduce coherency below {% katex() %}\kappa_{\text{phys}}{% end %}. Sharding helps exactly as much as you can keep operations shard-local: a distributed transaction spanning all {% katex() %}K{% end %} shards restores the full {% katex() %}\kappa N^2{% end %} term for that operation. Measure {% katex() %}\kappa_{\text{total}}{% end %} from a load test per coherency domain instead of fleet-wide, and run the measurement at the telemetry configuration that will be active in production; observability pipelines (trace exporters, metrics scrapers, structured logging) are themselves contention sources and shift the measured {% katex() %}\kappa{% end %} upward. The value your load test produces is the operationally relevant number for that telemetry footprint.

**Topology note on {% katex() %}\beta{% end %} decomposition:** The additive form {% katex() %}\kappa_{\text{total}} = \kappa_{\text{phys}} + \beta{% end %} models {% katex() %}\beta{% end %} as a coherency-term penalty. This mapping is exact for leaderless protocols (EPaxos, Dynamo) whose all-to-all cross-talk scales as {% katex() %}O(N^2){% end %}. For leader-based protocols (Raft, Multi-Paxos), the leader's serialization queue acts as an Amdahl bottleneck: write overhead manifests primarily as an inflation of {% katex() %}\alpha{% end %} (contention), with {% katex() %}\kappa{% end %} picking up the follower fan-out component. Measuring {% katex() %}\kappa_{\text{total}}{% end %} from a USL fit automatically captures both contributions in the fitted coefficients; the decomposition matters when choosing between leader-based and leaderless topologies.

</details>

**NUMA topology: two-level coherency.** Definition 11 treats {% katex() %}\kappa_{\text{phys}}{% end %} as uniform across all node pairs in the coherency domain. This holds when all processes share a CPU socket. Multi-socket servers and tiered datacenter topologies create two levels: {% katex() %}\kappa_{\text{intra}}{% end %} inside a socket (shared L3 cache, sub-100ns invalidation latency) and {% katex() %}\kappa_{\text{inter}}{% end %} between sockets (QPI, UPI or Infinity Fabric, typically {% katex() %}3\text{--}5\times{% end %} {% katex() %}\kappa_{\text{intra}}{% end %}). A benchmark with all its threads pinned to one NUMA node measures {% katex() %}\kappa_{\text{intra}}{% end %} and can put {% katex() %}N_{\max}{% end %} up to about {% katex() %}2\times{% end %} above what a workload that spans sockets will reach. Run the fit under production thread placement and record the {% katex() %}\kappa_{\text{eff}}{% end %} it returns.

The node-pair count is what makes {% katex() %}\kappa{% end %} dangerous: 45 pairs at 10 nodes, 4,950 at 100 nodes, 499,500 at 1,000. The {% katex() %}N{% end %} in that count is the size of the coherency domain, which can be far smaller than the cluster. Sharding works by shrinking that domain, so {% katex() %}\kappa{% end %} has to be measured per domain.

<span id="def-12"></span>

<details>
<summary>Definition 12. Scalability Bound N_max: the node count at which throughput peaks and adding nodes begins to degrade performance</summary>

**Axiom:** Definition 12: Scalability Bound {% katex() %}N_{\max}{% end %}

**Formal Constraint:** For a system with {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} parameters {% katex() %}\alpha{% end %} and {% katex() %}\kappa{% end %}, the node count at which throughput peaks is:

{% katex(block=true) %}
N_{\max} = \sqrt{\frac{1 - \alpha}{\kappa}}
{% end %}

For {% katex() %}N > N_{\max}{% end %}, adding nodes decreases throughput, because the quadratic denominator grows faster than the linear numerator. The formula assumes {% katex() %}\alpha{% end %} and {% katex() %}\kappa{% end %} uniform across the coherency domain. *The derivation of this formula, which shows that {% katex() %}N_{\max}{% end %} is the unique maximum of the USL throughput curve, is Proposition 7 immediately following.*

**Engineering Translation:** {% katex() %}N_{\max}{% end %} depends on {% katex() %}\alpha{% end %} only weakly, through {% katex() %}\sqrt{1 - \alpha}{% end %}, and on {% katex() %}\kappa{% end %} strongly, so moving the peak means reducing {% katex() %}\kappa{% end %}. A hot shard with {% katex() %}\alpha_{\text{hot}} \gg \alpha_{\text{avg}}{% end %} fails in a different way: it saturates at {% katex() %}\gamma/\alpha_{\text{hot}}{% end %} while the cluster-wide fit still shows headroom. The fit that matters in production is per shard, under the production key distribution.

</details>

For {% katex() %}\kappa = 0.001{% end %} and {% katex() %}\alpha = 0{% end %}: {% katex() %}N_{\max} \approx 32{% end %}. For {% katex() %}\kappa = 0.0001{% end %}: {% katex() %}N_{\max} \approx 100{% end %}. For {% katex() %}\kappa = 0.00001{% end %}: {% katex() %}N_{\max} \approx 316{% end %}. Most production Raft clusters with strong consistency and cross-shard transactions operate with {% katex() %}\kappa \approx 0.002{% end %}--{% katex() %}0.005{% end %} (author's estimate from {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} fitting on production load tests; no published empirical benchmark exists for this range), placing {% katex() %}N_{\max}{% end %} between 14 and 22 nodes. Teams scaling past 30 nodes observe throughput plateau or decline and attribute it to noisy neighbors or hardware issues. The actual cause is coherency overhead reaching the quadratic regime.

<span id="prop-7"></span>

<details>
<summary>Proposition 7. USL Throughput Curve: throughput rises to a peak at N_max then declines as coherency overhead outpaces the parallelism gain from additional nodes</summary>

**Axiom:** Proposition 7: USL Throughput (Gunther 2007)

**Formal Constraint:** For a system with {% katex() %}N{% end %} nodes, serial fraction {% katex() %}\alpha{% end %}, coherency coefficient {% katex() %}\kappa{% end %}, and single-node throughput {% katex() %}\gamma{% end %}:

{% katex(block=true) %}
X(N) = \frac{\gamma N}{1 + \alpha(N - 1) + \kappa N(N - 1)}
{% end %}

For {% katex() %}\kappa > 0{% end %}, {% katex() %}X(N){% end %} peaks at {% katex() %}N_{\max}{% end %} and strictly declines for {% katex() %}N > N_{\max}{% end %}. When {% katex() %}\kappa = 0{% end %}, reduces to Amdahl's Law: throughput saturates at {% katex() %}\gamma / \alpha{% end %} but never declines. {{ cite(ref="1", title="Gunther (2007). Guerrilla Capacity Planning") }}

**Engineering Translation:** Stateless services (web tiers, API gateways, sharded databases with no cross-shard transactions) operate with {% katex() %}\kappa \approx 0{% end %}, so they plateau without collapsing. The "summit then decline" shape applies only to components that share state across nodes. Measure {% katex() %}\kappa{% end %} first: if it is effectively zero, Amdahl's serial fraction {% katex() %}\alpha{% end %} is your actual constraint, ahead of any USL retrograde.

</details>

<details>
<summary>Proof sketch. USL throughput ceiling (Gunther 2007): why the quadratic coherency term overtakes the linear parallelism term past N_max, making throughput decline</summary>

**Axiom:** USL Throughput Ceiling (Gunther 2007)

**Formal Constraint:** Differentiate {% katex() %}X(N){% end %} with respect to {% katex() %}N{% end %} treating it as continuous. Setting {% katex() %}dX/dN = 0{% end %} yields {% katex() %}N_{\max} = \sqrt{(1-\alpha)/\kappa}{% end %}. The second derivative is negative, confirming a maximum. For {% katex() %}N > N_{\max}{% end %}, the quadratic denominator grows faster than the linear numerator, so throughput declines monotonically. When {% katex() %}\kappa = 0{% end %}, reduces to Amdahl's Law, which saturates but never declines; the {% katex() %}\kappa{% end %} term turns saturation into regression. {{ cite(ref="1", title="Gunther (2007). Guerrilla Capacity Planning") }}

**Engineering Translation:** The peak is a summit, and you begin descending the moment you pass it. With {% katex() %}\kappa = 0.001{% end %} and {% katex() %}\alpha = 0.02{% end %} ({% katex() %}N_{\max} \approx 31{% end %}), a cluster at {% katex() %}2\times N_{\max}{% end %} delivers 84% of peak throughput; the hardware investment doubled, the extracted throughput shrank. Measure {% katex() %}\kappa{% end %} from a load test before provisioning past your estimated {% katex() %}N_{\max}{% end %}.

</details>

**The storage floor: {% katex() %}\gamma{% end %} before {% katex() %}\alpha{% end %} and {% katex() %}\kappa{% end %}.** For durable consensus protocols (Raft, Multi-Paxos, Zab), the single-node baseline is bounded by a constraint that comes before the USL denominator: {% term(url="https://en.wikipedia.org/wiki/Write-ahead_logging", def="Write-Ahead Log: persistence mechanism that durably appends committed entries before acknowledging writes; WAL fsync latency sets the single-node throughput baseline before network coordination costs apply") %}WAL{% end %} fsync latency. Every committed entry must be durably appended before the leader acknowledges it. At 2ms fsync P99 on general-purpose cloud block storage, an unbatched, single-threaded {% term(url="https://en.wikipedia.org/wiki/Write-ahead_logging", def="Write-Ahead Log: persistence mechanism that durably appends committed entries before acknowledging writes; WAL fsync latency sets the single-node throughput baseline before network coordination costs apply") %}WAL{% end %} caps {% katex() %}\gamma{% end %} at 500 ops/sec. With several writer threads a second limit can arrive first, because provisioned network storage has a fixed IOPS cap however fast each fsync is. The ceiling per writer thread is therefore {% katex() %}\min(1/t_{\text{fsync}},\; \text{IOPS}_{\text{device}} / N_{\text{writers}}){% end %}.

The usual way to recover {% katex() %}\gamma{% end %} is group commit: batch many WAL entries into one fsync behind a deliberate wait window, typically 1–10ms. Twenty entries batched behind a 2ms fsync cost 2ms in total instead of 40ms. Throughput rises and the P50 of a write rises by the wait window, so group commit is movement along the single-node Pareto frontier.

The wait does not stay inside the node. In a serial call chain of depth {% katex() %}D{% end %}, where each service waits on the one below, every hop that commits to storage has the window in its critical path, and the composite P50 floor rises by up to {% katex() %}D \times w{% end %}. In a parallel fan-out, all {% katex() %}N{% end %} branches wait at the same time and the floor rises by {% katex() %}w{% end %} once. Teams that measure group commit on a single node see the throughput gain and miss the latency shift in every serial caller above it. Batched fsyncs also arrive at the block device as bursts, and on storage with shared I/O credits those bursts can appear as intermittent P99 jitter in a neighboring service that has no group commit at all.

> Your 300-node cluster is slower than your 200-node cluster. The nodes were fine; the coherency tax {% katex() %}\kappa{% end %} compounds quadratically. At {% katex() %}N = 200{% end %} with {% katex() %}\kappa = 0.0001{% end %} and {% katex() %}\alpha = 0.02{% end %} ({% katex() %}N_{\max} \approx 99{% end %}), throughput is 88% of peak; at {% katex() %}N = 300{% end %}, it is 75%. For {% katex() %}\kappa = 0.001{% end %} ({% katex() %}N_{\max} \approx 32{% end %}), {% katex() %}N = 200{% end %} is already at 37%, and the degradation is catastrophic well before 200 nodes.

**The law as a mountain.** Picture throughput as elevation. Scaling horizontally means walking up. Friction sets how steep the climb feels, gravity sets how high the summit is, and past the summit every step goes down. With {% katex() %}\kappa = 0.001{% end %} and {% katex() %}\alpha = 0.02{% end %}, the summit is at 31 nodes. A cluster at twice that count delivers 84% of peak throughput, and at three times it delivers 66%. Two clusters on identical hardware with different coordination protocols climb different mountains: the same friction, different gravity, different summit heights.

Sharding gives each shard its own, smaller mountain. The cluster still obeys the USL; sharding resets the {% katex() %}N{% end %} in the quadratic term.

**The rate limiter's mountain.** The team in the opening planned for 30 nodes on the theory that more nodes means more quota throughput. This is the load test they had not run, with the production key distribution:

| {% katex() %}N{% end %} | {% katex() %}X(N){% end %} ops/sec | Efficiency {% katex() %}X(N)/(N \cdot \gamma){% end %} |
| :--- | :--- | :--- |
| 1 | 1,000 | 1.00 |
| 2 | 1,887 | 0.94 |
| 4 | 3,226 | 0.81 |
| 8 | 4,348 | 0.54 |

A regression on these points gives {% katex() %}\gamma = 1{,}000{% end %} ops/sec, {% katex() %}\alpha = 0.04{% end %} and {% katex() %}\kappa = 0.010{% end %}. The summit is {% katex() %}N_{\max} = \sqrt{0.96/0.010} \approx 10{% end %} nodes, with a peak throughput of {% katex() %}X(10) \approx 4{,}425{% end %} ops/sec. At the 30 nodes the team deployed, the same parameters predict:

{% katex(block=true) %}
X(30) = \frac{1{,}000 \times 30}{1 + 0.04 \times 29 + 0.010 \times 30 \times 29} = \frac{30{,}000}{1 + 1.16 + 8.70} = \frac{30{,}000}{10.86} \approx 2{,}762 \text{ ops/sec}
{% end %}

Three times the nodes delivers 62% of peak, which is the 38% drop from the opening. {% katex() %}\kappa = 0.010{% end %} is high for a counter service because every quota increment goes through one regional Raft quorum. Sharding to {% katex() %}K = 4{% end %} independent Raft groups removes cross-shard coordination for 95% of increments. With 5% cross-shard traffic, {% katex() %}\kappa_{\text{eff}} = 0.95 \times (0.010/4) + 0.05 \times 0.010 \approx 0.0029{% end %}. The summit moves to {% katex() %}N_{\max} \approx 18{% end %} nodes and about 7,000 ops/sec, 58% above the old peak. On the original ten nodes the sharded service already delivers about 6,170 ops/sec, 39% more than before.

These two fits, 10 nodes before sharding and 18 after, describe the rate limiter for the rest of this post.

The fitted coefficient is the total {% katex() %}\kappa_{\text{total}} = \kappa_{\text{phys}} + \beta{% end %} from Definition 11, and only the {% katex() %}\beta{% end %} part moves with the protocol. Conflict-free merge removes per-write consensus, which lowers {% katex() %}\beta{% end %} on the write path, and moves the coordination into two places a write-path load test does not look: background garbage collection of tombstones, and the merge at read time, which grows with state divergence. A team that migrates from Raft to conflict-free merge and tests only writes will report a large improvement and then find read latency and collection pressure in production. Test both paths.

The chart shows the {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} curve for three values of {% katex() %}\kappa{% end %} on the same hardware and the same workload. The peak of each curve is its {% katex() %}N_{\max}{% end %}.

<div style="margin:1.5em 0;">
<canvas id="chart-usl-throughput-curves" aria-label="Three USL throughput curves showing normalized throughput versus node count for kappa values of 0.0001, 0.001, and 0.01. Each curve peaks at a different N_max and declines afterward. The curves demonstrate how increasing coherency overhead contracts the scaling regime." style="width:100%; aspect-ratio:700/440; border:1px solid #e0e0e0; border-radius:4px; background:#fff; display:block;"></canvas>
<script>
(function(){
  const canvas = document.getElementById('chart-usl-throughput-curves');
  const ctx = canvas.getContext('2d');
  let W, H, pw, ph, globalMax, frame = 0;
  const L = 70, R = 50, T = 40, B = 60, maxN = 350, totalFrames = 120;
  const alpha = 0.02, kappas = [0.0001, 0.001, 0.01];
  const colors = ['#27ae60', '#2980b9', '#c0392b'], labels = ['low: 0.0001', 'mid: 0.001', 'high: 0.01'];
  const usl = (n, a, b) => n / (1 + a * (n - 1) + b * n * (n - 1));
  const nmax = (a, b) => Math.sqrt((1 - a) / b);
  const px = (n) => L + (n / maxN) * pw;
  const py = (v, vmax) => T + (1 - v / vmax) * ph;
  function setupCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    W = rect.width; H = rect.height;
    pw = W - L - R; ph = H - T - B;
    globalMax = 0;
    for (let i = 0; i < kappas.length; i++) {
      const peak = usl(nmax(alpha, kappas[i]), alpha, kappas[i]);
      if (peak > globalMax) globalMax = peak;
    }
  }
  function drawAxes(){
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(px(0), py(globalMax, globalMax)); ctx.lineTo(px(0), py(0, globalMax)); ctx.lineTo(px(maxN), py(0, globalMax)); ctx.stroke();
    ctx.fillStyle = '#444'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Node Count (N)', L + pw / 2, H - 8);
    ctx.save(); ctx.translate(16, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('Throughput X(N) / gamma', 0, 0); ctx.restore();
    ctx.font = '11px sans-serif'; ctx.textAlign = 'right';
    for (let tick = 0; tick <= maxN; tick += 50) {
      if (tick === 0) continue;
      const x = px(tick); ctx.beginPath(); ctx.moveTo(x, py(0, globalMax)); ctx.lineTo(x, py(0, globalMax) + 5); ctx.stroke();
      ctx.fillText(tick, x + 2, py(0, globalMax) + 18);
    }
  }
  function draw(){
    ctx.clearRect(0, 0, W, H);
    drawAxes();
    const progress = Math.min(frame / totalFrames, 1);
    const ease = progress < 0.5 ? 2 * progress * progress : -1 + ((4 - 2 * progress) * progress);
    let drawN = Math.max(2, Math.floor(ease * maxN));
    for (let i = 0; i < kappas.length; i++) {
      const b = kappas[i]; ctx.strokeStyle = colors[i]; ctx.lineWidth = 2.5; ctx.beginPath();
      for (let n = 1; n <= drawN; n++) {
        const xv = usl(n, alpha, b);
        if (n === 1) ctx.moveTo(px(n), py(xv, globalMax)); else ctx.lineTo(px(n), py(xv, globalMax));
      }
      ctx.stroke();
      const nm = nmax(alpha, b);
      if (drawN >= nm && nm <= maxN) {
        const peakX = usl(nm, alpha, b);
        ctx.beginPath(); ctx.arc(px(nm), py(peakX, globalMax), 5, 0, 2 * Math.PI); ctx.fillStyle = colors[i]; ctx.fill();
        ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left';
        const labelY = (i === 2) ? py(peakX, globalMax) + 16 : py(peakX, globalMax) - 10;
        ctx.fillText('N_max=' + Math.round(nm), px(nm) + 8, labelY);
      }
      if (progress >= 1) {
        ctx.fillStyle = colors[i]; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('kappa ' + labels[i], px(maxN) + 4, py(usl(maxN, alpha, b), globalMax) + 4);
      }
    }
    ctx.setLineDash([4, 4]); ctx.strokeStyle = '#999'; ctx.lineWidth = 1; ctx.beginPath();
    for (let n = 1; n <= Math.min(drawN, maxN); n++) {
      if (n === 1) ctx.moveTo(px(n), py(n, globalMax)); else ctx.lineTo(px(n), py(n, globalMax));
    }
    ctx.stroke(); ctx.setLineDash([]);
    if (progress >= 1) {
      ctx.fillStyle = '#999'; ctx.font = '11px sans-serif';
      ctx.fillText('linear scaling', px(Math.min(80, maxN)) + 4, py(Math.min(80, maxN), globalMax) - 8);
    }
    if (frame < totalFrames) { frame++; requestAnimationFrame(draw); }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries, observer) => {
      if (entries[0].isIntersecting) {
        observer.disconnect(); setupCanvas(); requestAnimationFrame(draw);
      }
    }, { threshold: 0.2 }).observe(canvas);
  } else { setupCanvas(); requestAnimationFrame(draw); }
  window.addEventListener('resize', () => {
    if (frame >= totalFrames) { setupCanvas(); draw(); }
  });
})();
</script>
</div>

The dashed gray line is linear scaling, the theoretical ideal where doubling nodes doubles throughput. The green curve ({% katex() %}\kappa = 0.0001{% end %}) peaks near 100 nodes, at about 25 times the throughput of one node. The blue curve ({% katex() %}\kappa = 0.001{% end %}) bends away earlier and peaks at about 31 nodes. The red curve ({% katex() %}\kappa = 0.01{% end %}) peaks at roughly 10 nodes and then falls steeply; at 50 nodes, throughput is lower than at 5. Each dot marks {% katex() %}N_{\max}{% end %}. The contention parameter {% katex() %}\alpha = 0.02{% end %} is held constant; only {% katex() %}\kappa{% end %} varies.

### What the Next Node Returns

Adding a node should produce a positive return. Node efficiency is the throughput gained per unit of baseline capacity:

{% katex(block=true) %}
\text{Efficiency}(N) = \frac{X(N)}{N \cdot \gamma}
{% end %}

An efficiency of 1.0 is perfect linear scaling. Once {% katex() %}N{% end %} passes {% katex() %}N_{\max}{% end %}, each additional node has a negative return: you are paying for hardware that reduces throughput. For the rate limiter before sharding:

| {% katex() %}N{% end %} | Throughput (ops/sec) | Efficiency | Reading |
| :--- | :--- | :--- | :--- |
| 4 | 3,226 | 0.81 | Interior: add freely |
| 8 | 4,348 | 0.54 | Interior: returns declining fast |
| 10 | 4,425 | 0.44 | At {% katex() %}N_{\max}{% end %}: the last two nodes added 77 ops/sec between them |
| 12 | 4,348 | 0.36 | Past {% katex() %}N_{\max}{% end %}: the same throughput as 8 nodes |
| 16 | 4,000 | 0.25 | Six extra nodes cost 10% of peak |
| 30 | 2,762 | 0.09 | Twenty extra nodes cost 38% of peak |

The question before the next scale-out is which structural change moves {% katex() %}N_{\max}{% end %} far enough out for the next node to pay. The levers are sharding, which creates independent coherency domains; protocol relaxation, such as conflict-free merge for operations that do not need a serial order; and weaker consistency, such as causal where linearizable is not required.

When production efficiency falls faster than the fitted parameters predict, there are two common causes. One is a serial path: if efficiency is already below 0.6 at four nodes and {% katex() %}\kappa{% end %} is small, {% katex() %}\alpha{% end %} is above 0.2 and nothing improves until that path is removed. The other is a hot shard, which the next section covers.

### Hot Shards: The Ceiling a Uniform Test Cannot See

A load generator with uniform keys sends every node the same load, so the fitted {% katex() %}\alpha{% end %} and {% katex() %}\kappa{% end %} are averages. Production keys are not uniform: popular user IDs, busy product categories, and monotonically increasing write keys all funnel traffic into a few partitions. The hottest shard serializes far more than the average, and it saturates while the cluster-wide curve still shows room. This post calls that limit the **shadow constraint**, because the uniform fit does not show it.

Let {% katex() %}f \in (0,1){% end %} be the fraction of cluster writes routed to the hottest shard and {% katex() %}\alpha_{\text{hot}}{% end %} the serialization coefficient measured on that shard under the production key distribution. The shard is replicated on {% katex() %}r{% end %} nodes, typically 3. At that size the quadratic term {% katex() %}\kappa \cdot r(r-1){% end %} is negligible, and what limits the shard is the Amdahl ceiling {% katex() %}\gamma/\alpha_{\text{hot}}{% end %}. The cluster cannot serve more than that ceiling divided by the share of traffic the shard carries:

{% katex(block=true) %}
X_{\text{shadow}} = \min\!\left(X_{\text{USL}}(N_{\max}),\; \frac{X_{\text{hot\_max}}}{f}\right) = \min\!\left(X_{\text{USL}}(N_{\max}),\; \frac{\gamma}{\alpha_{\text{hot}} \cdot f}\right)
{% end %}

Every node added past the shadow constraint contributes no throughput and adds coordination cost. The small-domain argument holds only while the hot shard's operations stay inside the shard. When it coordinates distributed transactions, as it can in Spanner or CockroachDB, its coherency domain grows to every node holding a conflicting lock, and the full {% katex() %}\kappa N^2{% end %} term returns on top of the serial ceiling.

**Numbers.** A shard receiving 80% of writes ({% katex() %}f = 0.8{% end %}) with {% katex() %}\alpha_{\text{hot}} = 0.30{% end %} caps the cluster at {% katex() %}\gamma / (0.30 \times 0.8) \approx 4.2\gamma{% end %}. A cluster whose uniform fit is {% katex() %}\alpha = 0.02{% end %}, {% katex() %}\kappa = 0.001{% end %} expects about {% katex() %}12\gamma{% end %} at 31 nodes. The shadow constraint cuts that to 35%, and it binds early: the uniform curve passes {% katex() %}4.2\gamma{% end %} at the fifth node.

{% mermaid() %}
flowchart LR
    UNIFORM["Uniform load test<br/>alpha=0.02, kappa=0.001<br/>N_max=31, X_max=12x gamma"]:::ok
    PROD["Production key distribution<br/>Hot shard: f=0.80 of writes<br/>alpha_hot=0.30"]:::warn
    SHADOW_CEIL["Shadow ceiling<br/>gamma / (alpha_hot x f) = 4.2x gamma"]:::warn
    GAP["Frontier contraction<br/>12x predicted, 4.2x achievable<br/>7.8x gamma unreachable"]:::warn
    NODES["Adding nodes past shadow ceiling<br/>Zero throughput gain<br/>Coordination cost still rises"]:::warn

    UNIFORM -->|"diverges in production"| PROD
    PROD -->|"Amdahl ceiling on hot shard"| SHADOW_CEIL
    SHADOW_CEIL -->|"shadow constraint"| GAP
    GAP -->|"consequence"| NODES

    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef warn fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray: 4 4;
{% end %}

A team in this position scales from 16 to 40 nodes, sees no gain, blames noisy neighbors, adds 20 more, and watches throughput fall. The uniform fit was correct for the uniform test. Run the fits under the production key distribution, and treat a uniform-key test as the optimistic case.

**Constraint Sequence Framework (CSF): finding which assumption broke.** When production diverges from the fit, work through four steps.

*Step 1: Observe the divergence.* Compare the predicted throughput to production peak throughput at each node count. If the production efficiency curve bends down earlier than the model's, the production {% katex() %}\alpha_{\text{eff}}{% end %} is higher than the fitted one. If throughput goes flat with no peak, the shadow constraint is capping it.

*Step 2: Classify the constraint.* Four signatures point to four causes:

| Signal | Root cause | Next step |
| :--- | :--- | :--- |
| P50 and P99 latency scale with disk iowait | {% term(url="https://en.wikipedia.org/wiki/Write-ahead_logging", def="Write-Ahead Log: persistence mechanism that durably appends committed entries before acknowledging writes; WAL fsync latency sets the single-node throughput baseline before network coordination costs apply") %}WAL{% end %} fsync saturation | Compare against the storage floor; review group commit batch sizing and the IOPS quota |
| P99 diverges while P50 is flat | Hot shard read amplification | Per-shard latency histograms |
| Throughput goes flat below {% katex() %}N_{\max}{% end %} | Hot shard write serialization ({% katex() %}\alpha_{\text{hot}}{% end %}) | Per-shard CPU and queue depth |
| Throughput falls faster than {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} predicts | Cross-shard coordination restoring {% katex() %}\kappa{% end %} | Cross-shard operation rate |

*Step 3: Measure {% katex() %}\alpha_{\text{hot}}{% end %}.* Run the hot shard alone in staging at its production share of traffic and fit the {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} to it. Compute {% katex() %}X_{\text{shadow}} = \gamma / (\alpha_{\text{hot}} \cdot f){% end %} and compare it to {% katex() %}X_{\text{USL}}(N_{\max}){% end %}. If the shadow ceiling is clearly lower, horizontal scaling is blocked until the hot shard is fixed.

*Step 4: Change the structure, then fit again.* There are three remedies. Re-partitioning hot keys reduces {% katex() %}f{% end %}. Splitting the hot shard reduces {% katex() %}\alpha_{\text{hot}}{% end %} by shrinking the serialized domain. Read replicas move reads off the shard and leave the write path alone.

**The ceiling moves with the tenant mix.** In a multi-tenant system the hot shard's share is a function of time. A fit on average-day traffic describes many small tenants with steady, nearly uniform load. It says nothing about the few large tenants whose batch exports and launches concentrate writes on a narrow key range for minutes at a time:

{% katex(block=true) %}
X_{\text{shadow}}(t) = \frac{\gamma}{\alpha_{\text{hot}} \cdot f_{\text{spike}}(t)}
{% end %}

Take {% katex() %}\alpha_{\text{hot}} = 0.60{% end %}. When one large tenant starts a batch export and {% katex() %}f_{\text{spike}}(t){% end %} rises from 0.05 to 0.30, the shadow ceiling drops from {% katex() %}33\gamma{% end %} to {% katex() %}5.6\gamma{% end %}. A cluster provisioned for {% katex() %}9\gamma{% end %} at its fitted {% katex() %}N_{\max}{% end %} crosses the ceiling the moment the export starts. For multi-tenant systems the useful artifact is the ceiling at several points of the tenant mix, for example the P50, P90 and P99 of the hot shard's share, and quota-critical services should be provisioned against the P99.

**When the cluster-wide {% katex() %}N_{\max}{% end %} stops helping.** Under extreme skew, such as Zipf exponents above 1.5, the shadow ceiling binds at so few nodes that the cluster-wide {% katex() %}N_{\max}{% end %} gives no practical guidance. The condition is:

{% katex(block=true) %}
X_{\text{shadow}} < X_{\text{USL}}(N) \quad \text{for all } N \geq N_{\text{shadow\_entry}}
{% end %}

where {% katex() %}N_{\text{shadow\_entry}}{% end %} is the node count at which the shadow ceiling first binds. Every node past it adds coordination cost for no throughput. The right unit of modeling is then the **localized coherency domain**: a partition of the cluster into independent sub-clusters, each with its own {% katex() %}(\alpha_i, \kappa_i){% end %} fitted under its own traffic share. The cluster ceiling is the minimum across domains:

{% katex(block=true) %}
X_{\text{cluster}} = \min_i \frac{\gamma}{\alpha_i \cdot f_i}
{% end %}

where {% katex() %}f_i{% end %} is the traffic fraction of domain {% katex() %}i{% end %}. Under a Zipf distribution with exponent {% katex() %}s{% end %}, the hot domain's traffic share {% katex() %}f_1 \approx 1/H_{N,s}{% end %} (where {% katex() %}H_{N,s}{% end %} is the generalized harmonic number). At {% katex() %}s = 1.8{% end %} and {% katex() %}N = 100{% end %} keys, {% katex() %}f_1 \approx 0.54{% end %}: over half of all writes route to a single partition regardless of cluster size. At {% katex() %}s = 2.0{% end %}, {% katex() %}f_1 \approx 0.61{% end %}. In either case, adding nodes to the cluster does not move {% katex() %}X_{\text{cluster}}{% end %}. Only sharding the hot key range (splitting domain {% katex() %}i{% end %} to reduce {% katex() %}f_i{% end %}) or reducing {% katex() %}\alpha_i{% end %} (restructuring the hot shard's serialization path) changes the ceiling.

<span id="prop-7a"></span>
<details>
<summary>Proposition 7a. Coherency Domain Decomposition: under extreme skew, replace the cluster USL with per-domain fits; the cluster ceiling is the minimum domain shadow ceiling</summary>

**Axiom:** Proposition 7a: Coherency Domain Decomposition

**Formal Constraint:** For a cluster partitioned into coherency domains {% katex() %}\{D_1, \ldots, D_k\}{% end %} with per-domain serialization coefficients {% katex() %}\{\alpha_1, \ldots, \alpha_k\}{% end %} and traffic fractions {% katex() %}\{f_1, \ldots, f_k\}{% end %} summing to 1, the achievable cluster throughput is bounded by:

{% katex(block=true) %}
X_{\text{cluster}} \leq \min_{1 \leq i \leq k} \frac{\gamma}{\alpha_i \cdot f_i}
{% end %}

The cluster-wide {% katex() %}N_{\max} = \sqrt{(1-\alpha_{\text{avg}})/\kappa_{\text{avg}}}{% end %} is a valid ceiling only when all {% katex() %}f_i{% end %} are approximately equal. Otherwise the minimum over domains is the tighter bound. As a working threshold, switch to per-domain fits when the hot domain receives more than twice its equal share, {% katex() %}\max_i f_i > 2/k{% end %}.

**Engineering Translation:** Fit USL separately for each coherency domain. A domain is any partition of state that is serialized independently: a shard, a keyspace range, a tenant bucket. For each domain, measure {% katex() %}\alpha_i{% end %} under its actual production traffic fraction {% katex() %}f_i{% end %}, in place of the cluster-wide average. The minimum {% katex() %}\gamma/(\alpha_i \cdot f_i){% end %} is the ceiling the architecture must be designed around. If that ceiling is below the required throughput, shard the hot domain, because no amount of horizontal scaling at the cluster level moves it.

</details>

The skew itself changes as a product matures. A new launch has nearly uniform key access, access concentrates as heavy users appear, and a viral event can push the exponent past 2.0 for minutes. Recompute the domain ceilings from production key histograms before each capacity planning cycle.

### Why a Good Fit Stops Being True

The {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} returns one throughput for each {% katex() %}N{% end %}. Real clusters return a distribution, and three forces push that distribution below the curve.

**Hardware varies.** Nominally identical instances differ in silicon revision, thermal state, NUMA layout and memory timing, and studies of public clouds find throughput variation between instances of the same type {{ cite(ref="4", title="Leitner & Cito (2016). Patterns in the Chaos: A Study of Performance Variation and Predictability in Public IaaS Clouds") }}. The {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} treats {% katex() %}\gamma{% end %} as a constant. In a serialized path the slowest node holds the lock or completes the quorum, so the fit describes mean {% katex() %}\gamma{% end %} while the bottleneck runs at worst-case {% katex() %}\gamma{% end %}. Measure single-node throughput across the fleet at the same offered load before trusting one value.

**The network varies.** The {% term(url="@/blog/2026-03-20/index.md", def="Universal Scalability Law: a formal model relating throughput to node count via contention alpha and physical coherency kappa, with throughput ceiling N_max") %}USL{% end %} folds round-trip time into {% katex() %}\kappa{% end %} as a constant. Production round-trip time has a heavy tail. A lost segment that has to be recovered by a retransmission timeout stalls its connection for 200ms with the default minimum timeout {{ cite(ref="5", title="Vasudevan et al. (2009). Safe and Effective Fine-grained TCP Retransmissions for Datacenter Communication") }}, hundreds of times a round trip inside a datacenter. Scheduling adds its own delay: if a follower's wake-up is late by 2ms on a network with a 0.3ms {% term(url="https://en.wikipedia.org/wiki/Round-trip_delay", def="Round-Trip Time: P99 inter-node communication latency; the unit L pricing consistency guarantees in the consistency partial order") %}RTT{% end %}, the effective round trip is 2.3ms, 7.7 times the floor, and whatever part of {% katex() %}\kappa{% end %} scales with the round trip grows with it. Hypervisor steal time has a similar effect and does not show up in per-node CPU utilization.

**State accumulates.** The fit from commissioning day does not describe the cluster six months later. Tombstone sets grow, compaction debt defers collection, logs lengthen recovery windows, and Bloom filters fill. Each raises the coordination cost per operation, so {% katex() %}\kappa{% end %} rises while {% katex() %}\alpha{% end %} stays where it was. The remedies are compaction, tombstone pruning and filter rebuilds. More nodes make it worse.

In a multi-tenant system the key distribution {% katex() %}D(t){% end %} moves as well, so both coefficients, and the summit with them, change over time:

{% katex(block=true) %}
N_{\max}(t) = \sqrt{\frac{1 - \alpha_{\text{eff}}(D(t))}{\kappa_{\text{eff}}(t)}}
{% end %}

The two drivers have different clocks. {% katex() %}\kappa_{\text{eff}}(t){% end %} drifts over weeks as state accumulates and spikes for seconds during infrastructure events. {% katex() %}\alpha_{\text{eff}}(D(t)){% end %} follows tenant behavior and can change within a minute. They also coincide at the worst time: the traffic spike that brings a noisy neighbor is often the one that raises the quota write rate. The cost of the drift is the gap between the promised ceiling and the current one:

{% katex(block=true) %}
\Delta X_{\text{drift}} = X\!\left(N_{\max}(\kappa_0)\right) - X\!\left(N_{\max}(\kappa_{\text{eff}})\right)
{% end %}

Suppose the sharded rate limiter runs for six months without compaction and its coherency coefficient doubles from {% katex() %}\kappa_0 = 0.0029{% end %} to {% katex() %}\kappa_{\text{eff}} = 0.0058{% end %}. The summit moves from 18 nodes to 13. The ceiling falls from about 7,010 to about 5,450 ops/sec, a gap of 1,560 ops/sec, or 22% of what was commissioned. An autoscaler still set to 18 nodes would now operate past the peak. No number of nodes recovers the gap; compaction and pruning do.

Treat the fitted {% katex() %}N_{\max}{% end %} as the middle of a range, and report it to stakeholders that way. A promise of linear scaling needs {% katex() %}\gamma{% end %}, {% term(url="https://en.wikipedia.org/wiki/Round-trip_delay", def="Round-Trip Time: P99 inter-node communication latency; the unit L pricing consistency guarantees in the consistency partial order") %}RTT{% end %} and {% katex() %}\kappa{% end %} to be constant, and none of them is.

The throughput ceiling is one constraint on the achievable region. The tail-latency floor is the other, and it has a different origin.

---

## The Geometric Tax: Tail Latency and Fan-Out

Average latency is what most dashboards show by default, and it hides the failure users actually feel. The response a user receives is the slowest of all the servers the request touched. Fan-out collects the tails instead of averaging them away, and nobody watching the P50 will see it happen.

The coordination tax limits throughput. The geometric tax acts on the other axis: every request that fans out to more servers raises the latency floor. The two are paid independently and at the same time.

<span id="prop-8"></span>

<details>
<summary>Proposition 8. Fan-Out Tail Amplification: composite P99 grows geometrically with fan-out because the slowest of N servers determines the response time</summary>

**Axiom:** Proposition 8: Tail Latency Fan-Out Amplification (Dean & Barroso 2013)

**Formal Constraint:** For a request fanning out to {% katex() %}N{% end %} independent servers, each with probability {% katex() %}p{% end %} of completing within time {% katex() %}T{% end %}:

{% katex(block=true) %}
P(\max \text{ latency} \leq T) = p^N
{% end %}

For {% katex() %}p = 0.99{% end %} and {% katex() %}N = 100{% end %}: {% katex() %}P(\text{all complete within } T) = 0.99^{100} \approx 0.366{% end %}. The effective P99 of the composite request is the single-server latency at the {% katex() %}0.99^{1/N}{% end %}-th percentile, which grows without bound as {% katex() %}N{% end %} increases. {{ cite(ref="2", title="Dean & Barroso (2013). The Tail at Scale") }}

**Engineering Translation:** To deliver composite P99 at fan-out {% katex() %}N = 100{% end %}, each server must hit P99.99. On a JVM service with P99 = 10ms and P99.99 = 500ms, a 100ms composite SLA cannot be met. Reduce fan-out before tuning individual servers, because every tenfold increase in the number of servers asks each of them for one more nine.

</details>

<details>
<summary>Proof sketch. Fan-out tail amplification (Dean & Barroso 2013): why the composite response time is the maximum across all servers and why averaging P99s understates the tail by orders of magnitude</summary>

**Axiom:** Fan-Out Tail Amplification (Dean & Barroso 2013)

**Formal Constraint:** By independence, the joint CDF of the maximum is the product of individual CDFs: {% katex() %}F_{\max}(T) = p^N{% end %}. To meet composite P99 at time {% katex() %}T^*{% end %}: {% katex() %}p(T^*)^N = 0.99{% end %}, so {% katex() %}p(T^*) = 0.99^{1/N}{% end %}, the single-server CDF value at which all N servers simultaneously meet the composite P99. As {% katex() %}N{% end %} grows, {% katex() %}0.99^{1/N} \to 1{% end %}, pushing the required single-server response time toward progressively deeper percentiles approaching P100.

**Engineering Translation:** At fan-out {% katex() %}N = 10{% end %}, each server must hit P99.9; at {% katex() %}N = 100{% end %}, P99.99. How much latency those extra nines cost depends on the shape of the tail, and the table below shows two shapes. For exponential service times the amplification is smaller than in either column; for heavier tails it is larger. The direction is always the same.

</details>

| Fan-out {% katex() %}N{% end %} | {% katex() %}0.99^{1/N}{% end %} | Each server must hit | Composite P99, mild tail | Composite P99, JVM with pauses |
| :--- | :--- | :--- | :--- | :--- |
| 1 | 0.990 | P99 | 10ms | 10ms |
| 10 | 0.9990 | P99.9 | ~16ms | ~30ms |
| 50 | 0.9998 | P99.98 | ~55ms | ~120ms |
| 100 | 0.9999 | P99.99 | ~105ms | ~500ms |
| 1,000 | 0.99999 | P99.999 | ~700ms | ~950ms |

Both services have a single-server P99 of 10ms. The mild one has a fast exponential body and a small power-law slow mode, with no stop-the-world pauses. The JVM one has a lognormal body with P99 = 10ms and P99.9 = 30ms, plus pauses of up to 1s that occupy 0.02% of wall-clock time. A request that arrives during a pause waits out the rest of it, so the pauses own everything beyond P99.9. The JVM service is the reference service for the rest of this section.

Read the table in the other direction to get a budget. With a composite {% term(url="https://en.wikipedia.org/wiki/Service-level_agreement", def="Service-Level Agreement: a contractual commitment specifying availability, latency, and error-rate thresholds") %}SLA{% end %} of 100ms and a fan-out of 100, every server must answer within 100ms at its P99.99. The reference service needs 500ms there, so the target is out of reach at that fan-out whatever its P99 is.

{% mermaid() %}
flowchart TD
    REQ["Client request"]:::entry
    FAN["Fan-out to N servers"]:::work
    S1["Server 1 -- P99=10ms"]:::work
    S2["Server 2 -- P99=10ms"]:::work
    SN["Server k (one of N) -- P99=10ms"]:::work
    AGG["Aggregator: waits for ALL"]:::decide
    RESP["Response -- P99 = 10ms x amplification"]:::work

    REQ --> FAN
    FAN --> S1
    FAN --> S2
    FAN --> SN
    S1 --> AGG
    S2 --> AGG
    SN --> AGG
    AGG --> RESP

    classDef entry fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef decide fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef work fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
{% end %}

### Why P99s Don't Average

It is tempting to assume that a request touching a hundred servers with a 10ms P99 has a P99 of about 10ms, since the average of a hundred identical numbers is that number. Averages do add up that way. Quantiles of a maximum do not. With {% katex() %}F{% end %} the response-time distribution of one server, the composite P99 is the {% katex() %}T^*{% end %} that solves {% katex() %}F(T^*)^N = 0.99{% end %}:

{% katex(block=true) %}
T^* = F^{-1}\!\left(0.99^{1/N}\right)
{% end %}

The only valid operation is to compute the required percentile and look it up in the measured distribution. No arithmetic on the per-server P99s will produce it, because the P99 says nothing about the shape of the tail beyond it.

**The rate limiter's quota check.** Before admitting a request, the coordinator reads ten counter shards, spread over the four Raft groups from the case study, and waits for every one to confirm that the global quota has room. Each shard runs on a JVM with P99 = 5ms and P99.9 = 15ms. Ten shards push the requirement to P99.9 per shard, so the composite P99 is about 15ms, comfortably inside the 50ms {% term(url="https://en.wikipedia.org/wiki/Service-level_agreement", def="Service-Level Agreement: a contractual commitment specifying availability, latency, and error-rate thresholds") %}SLA{% end %}.

Now add {% term(url="https://en.wikipedia.org/wiki/Garbage_collection_(computer_science)", def="Garbage Collection: automatic memory reclamation whose stop-the-world pauses inflate election timeouts, P99 tail latency, and can trigger false leadership transitions in distributed consensus systems") %}GC{% end %}. Each shard pauses for 50ms once every 30 seconds. Across ten shards that is a pause every 3 seconds, so at 300 checks per second about 5 checks each second, 1.7% of them, arrive during a pause and wait out the rest of it. The composite P99 rises from 15ms to about 27ms and the P99.9 from 37ms to about 49ms, at the edge of the {% term(url="https://en.wikipedia.org/wiki/Service-level_agreement", def="Service-Level Agreement: a contractual commitment specifying availability, latency, and error-rate thresholds") %}SLA{% end %}. The median stays at 1.5ms and the mean moves from 2.4ms to 2.8ms. An alarm on average latency would not fire.

**Depth multiplies width.** In a call tree with width {% katex() %}N{% end %} at every level and depth {% katex() %}d{% end %}, the required per-service percentile is {% katex() %}0.99^{1/N^d}{% end %}. At width ten, one level asks the leaves for P99.9, two levels for P99.99, three for P99.999. A two-level, ten-wide tree of reference services therefore has a composite P99 near 500ms. Removing a level saves a full nine. Halving the width of one level saves about a third of a nine. Cut depth first.

**Duplicating the slow request.** When fan-out cannot be reduced, the standard answer is the hedged request {{ cite(ref="2", title="Dean & Barroso (2013). The Tail at Scale") }}. Send the request to one replica, and if no answer has come by the 95th-percentile latency, send a second copy and take whichever returns first. Waiting that long keeps the extra load to about 5%. In a Bigtable benchmark that read 1,000 keys from 100 servers, hedging after 10ms cut the P99.9 from 1,800ms to 74ms with 2% more requests. Tied requests are a variant: both copies are queued at once and the first to start cancels the other, which the same paper reports as cutting P99.9 by nearly 40% for single reads. Both reshape the tail for a small, measurable amount of load.

**What duplication cannot fix.** Proposition 8 assumes that one server's slow moment says nothing about another's. Servers that share a rack switch, a hypervisor or a storage controller break that assumption. Model it as two regimes: with probability {% katex() %}1 - q{% end %} the servers behave independently, and with probability {% katex() %}q{% end %} a shared component is degraded and all of them are slow together:

{% katex(block=true) %}
P(\max \leq T) \approx (1 - q)\,p^N + q\,p_{\text{burst}}
{% end %}

where {% katex() %}p_{\text{burst}} \approx 0{% end %} at a threshold {% katex() %}T{% end %} chosen for normal operation. The composite success rate can then never exceed {% katex() %}1 - q{% end %}, however good each server is. If a shared component is degraded 1% of the time, no per-server tuning keeps a P99 within {% katex() %}T{% end %}. The symptom is a team that halves the P99 of every server and sees the composite P99 stay where it was. Hedging does not help either, because the second copy lands on the same slow component. Placing replicas on different racks and zones lowers {% katex() %}q{% end %}, and that is the lever that works here.

This is also a warning about how {% katex() %}p{% end %} is measured. If the per-server percentile already includes the shared slow periods, {% katex() %}p^N{% end %} counts each of them {% katex() %}N{% end %} times and the prediction is too pessimistic. If it was measured in a quiet lab, the prediction leaves them out and is too optimistic. Measure {% katex() %}q{% end %} separately.

Replication runs into the same trade. Every replica added to a scatter-gather read raises availability and raises the composite tail.

---

## Measuring the Taxes

Everything above depends on four measured numbers: {% katex() %}\gamma{% end %}, {% katex() %}\alpha{% end %}, {% katex() %}\kappa{% end %} and the latency distribution at the planned fan-out. This section is the single procedure for getting them. It starts with the error that corrupts most benchmarks, because it affects both the throughput fit and the latency tail.

### Coordinated Omission: Why Your Benchmark Is Lying

<span id="def-13"></span>

A benchmark that pauses during system overload never records the latency of the queued requests that real users experience. It measures the idle distribution, and the load distribution goes unrecorded.

<details>
<summary>Definition 13. Coordinated Omission: a benchmark error where request issuance pauses during system overload, systematically underestimating tail latency by omitting the queued high-latency samples</summary>

**Axiom:** Definition 13: Coordinated Omission

**Formal Constraint:** A latency benchmark exhibits {% term(url="#def-13", def="Systematic underestimation of tail latency caused by a benchmark that pauses request issuance during periods of system overload") %}coordinated omission{% end %} when it does not issue requests at the intended arrival rate during periods of system overload, because it pauses while the system is slow. The benchmark synchronizes with the system's slowness, omitting the latency samples that would occur during backlog clearance. The result: tail latency is systematically underestimated relative to what users experience under steady load. {{ cite(ref="3", title="Tene (2015). How NOT to Measure Latency") }}

**Engineering Translation:** The omitted samples are the highest-latency ones: the requests that queued during the overload and waited for the backlog to drain. A benchmark that omits them reports a P99 drawn from the idle distribution, while users experience the P99 of the loaded one. Proposition 9 gives the size of the gap for a simple queue: tenfold at 90% utilization.

</details>

<span id="prop-9"></span>

**Proposition 9** (Coordinated Omission Bias). *A benchmark with one outstanding request measures service time and never measures queueing. For an M/M/1 server at utilization {% katex() %}\rho{% end %}, every latency quantile it reports is smaller than the true one by a factor of exactly {% katex() %}1/(1 - \rho){% end %}. For other service-time distributions the factor differs, and {% katex() %}1/(1 - \rho){% end %} is a reference scale with no guarantee attached.*

<details>
<summary>Proof sketch. Coordinated omission bias (Tene 2015): why benchmarks that pause under load omit the worst-case latency samples and systematically understate tail latency</summary>

**Axiom:** Proposition 9: Coordinated Omission Bias (Tene 2015)

**Formal Constraint:** With one outstanding request the server is idle whenever a request arrives, so the benchmark samples the service time, which is exponential with rate {% katex() %}\mu{% end %}. Requests arriving at rate {% katex() %}\lambda = \rho\mu{% end %} on their own schedule experience the sojourn time, which in M/M/1 is exponential with rate {% katex() %}\mu(1 - \rho){% end %}. Two exponential distributions differ only in scale, so every quantile differs by the ratio of the rates, {% katex() %}1/(1 - \rho){% end %}.

**Engineering Translation:** With a mean service time of 10ms, the one-at-a-time benchmark reports a P99 of 46ms at any load. At {% katex() %}\rho = 0.9{% end %} the true P99 is 460ms. The benchmark's number does not change as load rises, and that flatness is the easiest way to recognize it.

</details>

A single stall shows the mechanism. A service handles 1,000 requests per second and freezes for 100ms. Under real traffic about 100 requests arrive during the freeze and wait up to 100ms each. A benchmark that waits for each response records one slow request. With ten such freezes in a 1,000-second run, the true share of slow requests is 0.1% and the benchmark reports 0.001%, so the stall is missing from its P99.9 entirely.

The same error distorts throughput. A generator that backs off when the system slows stops applying pressure at the point where the plateau should appear, so the plateau looks higher and later than it is, {% katex() %}\kappa{% end %} comes out too low and {% katex() %}N_{\max}{% end %} too high.

Three signals in existing metrics show that a benchmark has the problem. Its P99 is flat as load rises and then jumps vertically at saturation. Its error rate is zero while the load balancer counts timeouts. Its P99 at 80% load equals its P99 at 100%.

The fix, described by Gil Tene {{ cite(ref="3", title="Tene (2015). How NOT to Measure Latency") }}, is open-loop load generation: schedule each request at its own arrival time, whether or not earlier responses have come back, and measure latency from the scheduled time. From here on, every load test in this post is open-loop with Poisson arrivals.

### The Floor: Storage and Network

Two numbers can be measured before the application is deployed, on the infrastructure it will run on.

*Storage ceiling {% katex() %}\gamma_{\text{raw}}{% end %}.* Run one thread that writes one small record at a time and flushes it to durable storage before starting the next, with no batching and no buffering. The rate it reaches is the commit ceiling per writer thread. If the service's own throughput is at that ceiling, the bottleneck is the disk, and a USL fit would blame it on {% katex() %}\kappa{% end %}. The result depends so much on the storage class that a value from another class is useless. As orders of magnitude, to be replaced by your own measurement:

| Storage class | Single-threaded durable writes per second |
| :--- | :--- |
| General-purpose network volume | hundreds |
| Provisioned-IOPS network volume | one to a few thousand |
| Local NVMe | many thousands |

Then repeat the test with many threads to find the device's IOPS ceiling.

*Network floor {% katex() %}L{% end %}.* Measure the P99 round-trip time between the node pairs the topology will use, over enough samples to see a tail. A cross-zone pair and a same-rack pair give different numbers. {% katex() %}L{% end %} is the unit in which the rest of this series expresses consistency: a Raft commit costs at least one {% katex() %}L{% end %}, and a transaction that spans shards costs several.

### The Lab Run

The coefficients come from a controlled environment, for the same reason that aerodynamic coefficients come from a wind tunnel: the system has to be pushed past its peak on purpose. Two runs are needed, because throughput and latency require opposite conditions.

**The capacity run** measures {% katex() %}X(N){% end %}. At each cluster size, raise the arrival rate in steps of a few minutes and record the rate of completed requests. Stop at the first step where completions fall behind arrivals; the highest completed rate is the plateau. Do not hold the rate above capacity and read throughput from there, because the backlog grows without bound and the numbers turn to noise. Discard the latencies from this run. Keep production fsync settings on, or {% katex() %}\gamma{% end %} is fiction.

**The latency run** measures the tail. Fix the arrival rate near 80% of {% katex() %}X(N){% end %} at the node count you plan to operate, run for at least ten minutes, and record the full distribution in an {% term(url="https://hdrhistogram.github.io/HdrHistogram/", def="High Dynamic Range Histogram: a latency recording structure that captures values across six orders of magnitude with sub-percent relative accuracy at every percentile, preserving tail precision that fixed-bucket histograms discard") %}HDR Histogram{% end %}. A summary percentile cannot be re-analyzed later; a histogram can be merged and sliced. Repeat at each fan-out width you care about.

**Which node counts.** Three sizes determine the three parameters exactly and leave nothing over to estimate an error. Use at least five, such as 1, 2, 4, 8 and 16, and include at least one beyond the expected peak. Below the peak, a curve with a small {% katex() %}\kappa{% end %} and one with {% katex() %}\kappa = 0{% end %} fit almost equally well. If the first fit says {% katex() %}N_{\max} = 14{% end %}, run 20 nodes. If throughput is still rising there, {% katex() %}\hat{\kappa}{% end %} is wrong.

**Which windows count.** Repeat each size in about ten five-minute windows. Reject a window if the hypervisor took more than about 2% of the CPU during it, because the fit would read the missing throughput as coherency cost. Reject it if a virtual machine migrated. Keep the service's own {% term(url="https://en.wikipedia.org/wiki/Garbage_collection_(computer_science)", def="Garbage Collection: automatic memory reclamation whose stop-the-world pauses inflate election timeouts, P99 tail latency, and can trigger false leadership transitions in distributed consensus systems") %}GC{% end %} pauses, which are part of what the cluster delivers. Take the median of the accepted windows as {% katex() %}X(N){% end %} and their spread as its error. One pass over seven sizes takes about two hours and is enough to find the peak. Ten windows per size take most of a day and are what a confidence interval needs.

**Which keys.** A test with uniform keys describes a system that does not exist. Uniform synthetic keys are the simplest start. Keys drawn from a production access histogram take about a day to set up and remove the largest error. Replaying a recorded trace is the most accurate and the most work. Whichever is used, write it next to the result, so that whoever reads the number in six months knows what it describes.

### Fitting the Curve

Fit the model to the medians by weighted non-linear least squares:

{% katex(block=true) %}
\hat{\alpha},\, \hat{\kappa},\, \hat{\gamma} \;=\; \arg\min_{\alpha,\,\kappa,\,\gamma} \sum_{k} \frac{1}{s_k^2} \left( X(N_k) - \frac{\gamma N_k}{1 + \alpha(N_k - 1) + \kappa N_k(N_k - 1)} \right)^{\!2}
{% end %}

where {% katex() %}s_k{% end %} is the standard deviation across the windows at {% katex() %}N_k{% end %}. The weights give the noisier large clusters less influence than the stable single node. The optimizer needs a starting point, and the first three sizes provide one in closed form:

{% katex(block=true) %}
\kappa = \frac{4\,X(1)/X(4) - 6\,X(1)/X(2) + 2}{6} \qquad
\alpha = 2\cdot\frac{X(1)}{X(2)} - 1 - 2\kappa
{% end %}

Solve for {% katex() %}\kappa{% end %} first. The tempting shortcut {% katex() %}2X(1)/X(2) - 1{% end %} returns {% katex() %}\alpha + 2\kappa{% end %}, which is close to {% katex() %}\alpha{% end %} only when {% katex() %}\kappa{% end %} is much smaller. For the rate limiter's table the pair gives {% katex() %}\kappa = 0.010{% end %} and {% katex() %}\alpha = 0.040{% end %}, the same values the regression returns.

A negative coefficient describes a measurement problem and should stop the fit. {% katex() %}\alpha < 0{% end %} usually means uneven load or a closed-loop generator. {% katex() %}\kappa < 0{% end %} means throughput grew faster than linearly, usually because the small clusters started with cold caches.

**The interval matters more than the point.** Resample the windows at each {% katex() %}N{% end %} with replacement, refit, and repeat 1,000 times. The 5th and 95th percentiles of the resulting {% katex() %}\hat{N}_{\max}{% end %} values are a 90% confidence interval. A {% katex() %}\kappa{% end %} interval of {% katex() %}[0.003, 0.004]{% end %} is enough to act on. An interval of {% katex() %}[0.001, 0.009]{% end %} says that the data cannot yet tell a peak of 10 nodes from a peak of 31, and the next step is more accepted windows.

Set the autoscaler ceiling from the lower end of the interval, with a small margin. A workable rule is the lower bound minus two nodes: if {% katex() %}\hat{N}_{\max} = 18{% end %} with an interval of 14 to 22, the ceiling is 12. The extra throughput between 12 and 18 nodes is small, and the cost of being on the wrong side of the peak is not.

**When only noisy data is available.** Throughput series from a shared environment have outliers in one direction, because interference only ever takes throughput away. Least squares is pulled toward them. Quantile regression {{ cite(ref="8", title="Koenker & Bassett (1978). Regression Quantiles") }} at the 10th percentile fits the lower envelope instead and answers a slightly different question: what the cluster sustains through the interference. Use it for capacity commitments, and keep the lab fit for comparing architectures.

### Splitting the Coefficients

The fit returns totals. Deciding what to change requires the parts.

{% katex() %}\alpha{% end %} mixes logical contention, which protocol design can change, with physical contention, which it cannot:

{% katex(block=true) %}
\alpha_{\text{observed}} = \alpha_{\text{logic}} + \alpha_{\text{phys}}
{% end %}

Profile both during the capacity run. The instrument that shows the contention also points to the remedy:

| Contention source | Detection instrument | Remediation path |
| :--- | :--- | :--- |
| Lock queue depth / write serialization | Lock contention profiler (runtime or OS-level) | Protocol redesign: leaderless, sharding, batching |
| L3 cache-line ping-pong | Hardware performance counter monitoring for last-level cache miss rates | CPU affinity pinning, NUMA-aware memory allocation |
| NIC interrupt coalescing | NIC interrupt coalescing configuration inspection; RX interrupt rate vs. throughput | Interrupt affinity, RX queue steering, larger coalesce intervals |
| Hypervisor steal time | Host CPU steal time accounting (available from cloud provider instance metrics or OS-level CPU utilization telemetry) | Steal-time gate, container placement policy, dedicated tenancy |

{% katex() %}\kappa_{\text{total}}{% end %} mixes the hardware floor {% katex() %}\kappa_{\text{phys}}{% end %} with the protocol's {% katex() %}\beta{% end %}. Where the store has a tunable consistency level, run the capacity test twice with the smallest write it accepts: once acknowledged by a single node and once by a quorum. The first fit approximates {% katex() %}\kappa_{\text{phys}}{% end %}, the second {% katex() %}\kappa_{\text{total}}{% end %}, and the difference is {% katex() %}\beta{% end %}. Where there is no such setting, record the total and note that it is not split.

### Before You Can Run the Test

Some teams have no load generator and no staging cluster yet. Data they already have can still say whether the test is urgent. Find the last large traffic spike and ask three questions. Did P99 stay flat as throughput climbed? Then the system had room. Did P99 rise sharply while throughput stopped growing? Then it was near a ceiling. Did adding replicas during the spike lower latency per instance? If latency held or rose, the cluster may already be past {% katex() %}N_{\max}{% end %}. Two more observations point to the kind of ceiling: a leader much busier than its followers suggests {% katex() %}\alpha{% end %}, and traffic between nodes that far exceeds the payload being written suggests {% katex() %}\kappa{% end %}.

None of this yields a coefficient. A proxy can tell you to measure before the next scale-out, and no formula turns connection-pool events or packet drops into a value of {% katex() %}\kappa{% end %}.

### Keeping the Fit Current

A fit describes the system that was tested, so store it with its conditions: the key distribution, telemetry settings, storage class, thread placement and date. This post calls that the commissioning record.

Production has one job here, which is to notice when the record no longer holds. Compare actual throughput at the current node count to the fitted curve, and treat a gap of more than 15% as a working trigger for a new lab run. A rising share of request time spent waiting for locks points at {% katex() %}\alpha{% end %}. A {% katex() %}\kappa{% end %} that rises while {% katex() %}\alpha{% end %} holds still points at accumulated state. A step in either at a deployment boundary points at that deployment. Re-fit on a schedule as well, quarterly or after any change to the protocol, the storage or the traffic mix, and keep the harness in working order between runs. The re-fit is a two-hour job only while somebody can still start it.

---

## Synthesis: Three Taxes, Two Axes

Every result in this post contracts the {% term(url="@/blog/2026-03-14/index.md#def-1", def="The set of operating points a system can reach given its architecture, protocol choices, and network model") %}achievable region{% end %} established in [The Impossibility Tax](@/blog/2026-03-14/index.md). The Contention Tax {% katex() %}\alpha{% end %} and the Coherency Tax {% katex() %}\kappa{% end %} act on the throughput axis: one flattens the curve and the other turns it downward at {% katex() %}N_{\max}{% end %}. The Geometric Tax acts on the latency axis: the composite P99 grows with fan-out.

{% mermaid() %}
flowchart TD
    COORD["Contention and Coherency Taxes<br/>alpha flattens the throughput curve<br/>kappa reverses it above N_max"]:::warn
    LAT["Geometric Tax<br/>fan-out raises P99 floor<br/>composite tail grows with depth"]:::warn
    REGION["Actual achievable region<br/>all three physics taxes applied<br/>interior points are genuine gains"]:::ok

    COORD -->|"clips throughput at N_max"| REGION
    LAT -->|"raises latency floor"| REGION

    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef warn fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray: 4 4;
{% end %}

The three movement types from [The Impossibility Tax](@/blog/2026-03-14/index.md) apply directly.

**Movement toward the frontier** gains on one axis and gives up nothing the system needs. Examples are running fewer nodes when the cluster is past {% katex() %}N_{\max}{% end %}, co-locating related keys so that fewer writes cross shards, and replacing binary back-pressure with graduated delay. A limiter that either admits or drops fills its queue, rejects everything, drains, and repeats. Delaying requests in proportion to queue depth removes the oscillation at the same load.

**Movement along the frontier** exchanges one axis for another. A larger replication factor survives more failures at a higher {% katex() %}\kappa{% end %}. A wider group-commit window buys throughput with write latency. A narrower scatter-gather lowers the tail and covers fewer replicas.

**Expansion of the frontier** makes points reachable that were not. Sharding does this for throughput by resetting the coherency domain. Shortening {% term(url="https://en.wikipedia.org/wiki/Garbage_collection_(computer_science)", def="Garbage Collection: automatic memory reclamation whose stop-the-world pauses inflate election timeouts, P99 tail latency, and can trigger false leadership transitions in distributed consensus systems") %}GC{% end %} pauses does it for latency by changing the tail that fan-out amplifies.

Adding nodes past {% katex() %}N_{\max}{% end %} is none of the three. It moves the system away from the frontier: the hardware bill rises while throughput falls. The ways out are to reduce {% katex() %}\kappa{% end %} by changing the coordination, to shard so that each domain is smaller, or to accept the ceiling the protocol sets. Adding levels to a call tree does the same on the latency axis, one nine at a time.

The taxes themselves are irreducible. No protocol removes the {% katex() %}\kappa N(N-1){% end %} term while nodes share state, and no scatter-gather escapes {% katex() %}F^{-1}(0.99^{1/N}){% end %}. How much a given system pays depends on its protocol, its neighbors and its hardware generation, and is therefore a matter of measurement. Typical protocol ranges are {% katex() %}\kappa \approx 0.002{% end %}–{% katex() %}0.005{% end %} for Raft, {% katex() %}0.0005{% end %} for the {% term(url="https://dl.acm.org/doi/10.1145/2517349.2517350", def="Egalitarian Paxos: a leaderless consensus protocol achieving optimal commit latency for non-conflicting commands via fast-path quorums") %}EPaxos{% end %} fast path, and close to zero on the write path for conflict-free merge, where the coordination moves to the reads. Each of those values enters the same denominator, from {% term(url="#prop-7", def="Throughput under the Universal Scalability Law peaks at N_max and declines beyond it due to coherency overhead growing as N squared") %}Proposition 7{% end %}.

**Flexible quorums.** One more degree of freedom exists inside the consensus protocol. Flexible Paxos {{ cite(ref="6", title="Howard, Malkhi & Spiegelman (2016). Flexible Paxos: Quorum Intersection Revisited") }} shows that majorities are not required: only the quorums of the two phases, leader election and replication, have to intersect. A seven-node group can replicate to three nodes and elect with five, since {% katex() %}5 + 3 > 7{% end %}. Commits then wait for fewer nodes, and electing a new leader needs more of them alive. The consistency guarantee is unchanged, so this is a movement along the frontier between commit latency and availability during a leader change. Matchmaker Paxos {{ cite(ref="7", title="Whittaker et al. (2021). Matchmaker Paxos: A Reconfigurable Consensus Protocol") }} addresses the neighboring problem of replacing failed members with little effect on the throughput and latency of ongoing consensus.

**Map update.** The map now has two parts filled in. The impossibility results define the excluded corners, and the physics taxes define how far the interior contracts.

---

## The Pareto Ledger

A team that claims to have optimized a distributed system has to show two things: that it was interior before the change, and that it moved toward the frontier and not along it. Without measurement the claim cannot be tested. The Pareto Ledger is the minimum set of numbers that makes it testable. Its primary coordinates are the Coherency Tax {% katex() %}\kappa{% end %} ({% term(url="#def-11", def="Per-node-pair overhead of maintaining consistent shared state, whose contribution to coordination cost grows quadratically in node count") %}Definition 11{% end %}) and the scalability bound {% katex() %}N_{\max}{% end %} ({% term(url="#def-12", def="The node count at which throughput peaks under the Universal Scalability Law; adding nodes beyond this point decreases throughput") %}Definition 12{% end %}).

**Ledger Update: {% katex() %}\mathbf{T}_{\text{phys}}{% end %}.** [The Impossibility Tax](@/blog/2026-03-14/index.md) defined the shape of {% katex() %}\Omega{% end %} by removing excluded corners. This post adds the first measurable component of the cumulative tax vector {% katex() %}\mathbf{T}{% end %}:

{% katex(block=true) %}
\mathbf{T}_{\text{phys}} = (\alpha, \kappa, \text{fan-out depth})
{% end %}

{% katex() %}\alpha{% end %} sets the Amdahl ceiling, {% katex() %}\kappa{% end %} sets {% katex() %}N_{\max}{% end %}, and fan-out sets the composite P99 floor. The baseline {% katex() %}\gamma{% end %} is recorded next to the vector and is not part of it, because it is the value being taxed. Throughput and latency both belong on the entry. A system can sit well inside {% katex() %}N_{\max}{% end %} and still miss its latency target because of its call graph, and headroom on one axis does not pay for the other.

### Measuring Your Position

**Step 1: Read the coefficients.** Take {% katex() %}\alpha{% end %}, {% katex() %}\kappa{% end %} and {% katex() %}N_{\max}{% end %} from the lab run. The bands below are working thresholds for strongly consistent services, set by the author as a first reading; no published benchmark fixes them.

| Result | Healthy range | Warning | Critical |
| :--- | :--- | :--- | :--- |
| {% katex() %}\alpha{% end %} | {% katex() %}< 0.05{% end %} | {% katex() %}0.05\text{--}0.15{% end %} | {% katex() %}> 0.15{% end %}: serial bottleneck limits frontier |
| {% katex() %}\kappa{% end %} | {% katex() %}< 0.001{% end %} | {% katex() %}0.001\text{--}0.005{% end %} (Raft range) | {% katex() %}> 0.005{% end %}: throughput peaks below about 14 nodes |
| Operating {% katex() %}N{% end %} vs {% katex() %}N_{\max}{% end %} | {% katex() %}N < 0.7 N_{\max}{% end %} | {% katex() %}0.7\text{--}1.0 \cdot N_{\max}{% end %} | {% katex() %}N > N_{\max}{% end %}: every new node reduces throughput |

**Step 2: Estimate the effect of sharding.** If the deployment has {% katex() %}K{% end %} shards and a fraction {% katex() %}\chi{% end %} of writes crosses shard boundaries, use the form from Definition 11:

{% katex(block=true) %}
\kappa_{\text{eff}} = (1 - \chi) \cdot \frac{\kappa}{K} + \chi \cdot \kappa
{% end %}

At {% katex() %}\chi = 0{% end %} the coherency cost scales down perfectly with the number of shards, and at {% katex() %}\chi = 1{% end %} sharding gives nothing. That makes the cross-shard fraction the main design variable, and co-locating related data is often worth more than adding shards. The formula is a planning approximation. The USL does not distinguish within-shard pairs from cross-shard pairs, so weighting them by traffic share is a heuristic, and the sharded system needs its own lab run.

### The Auditor's Questions

Eight questions locate interior waste. Each needs an answer that comes from a measurement.

1. **What are {% katex() %}\alpha{% end %} and {% katex() %}\kappa{% end %}, and when were they last measured?** Without them the team cannot know where it stands relative to the frontier.

2. **What is {% katex() %}N_{\max}{% end %}, and how many nodes are running?** Above {% katex() %}N_{\max}{% end %}, every extra node reduces throughput and is still on the bill.

3. **What fraction of writes crosses shard boundaries?** If it is above 20% and {% katex() %}\kappa{% end %} is high, the sharding key does not match the access pattern.

4. **Does the benchmark's P99 rise between 20% and 80% of target load?** If it barely moves, suspect coordinated omission before celebrating.

5. **Which consistency level does each endpoint need, and which one does it get?** Strict serializability on an endpoint that needs only read-your-writes is latency spent on a guarantee nobody uses.

6. **How busy is the leader compared with its followers at peak?** A saturated leader and idle followers mean that {% katex() %}\alpha{% end %} is the limit. More replicas will not help. Serving reads from followers, spreading leadership over several consensus groups, or a larger leader will.

7. **How much traffic does the hottest shard carry compared with the average?** If it is more than about three times the average, work from the shadow ceiling {% katex() %}\gamma/(\alpha_{\text{hot}} \cdot f){% end %} in place of the cluster-wide {% katex() %}N_{\max}{% end %}. A typical sign is a global P99 that moves with one shard's P99 while the other shards are half idle. The remedies are splitting the hot key range or limiting its rate, and adding shards elsewhere changes nothing.

8. **Was {% katex() %}\gamma{% end %} measured with synchronous log flushes?** With flushes disabled, acknowledged writes can be lost in a crash, and the throughput figure can be several times what the service delivers at production durability. Every number derived from it inherits the error.

### Sample Ledger Entry: Raft Cluster with Leader Bottleneck

A 5-node Raft cluster handles 90% reads and 10% writes. All reads go to the leader via ReadIndex, because the team chose linearizability everywhere as the safe default. The team reports low latency and high availability.

The fit gives {% katex() %}\alpha = 0.45{% end %}, {% katex() %}\kappa = 0.003{% end %} and {% katex() %}\gamma = 10{,}000{% end %} ops/sec. The 45% serial fraction is the leader pipeline. {% katex() %}N_{\max} = \sqrt{(1 - 0.45) / 0.003} \approx 13.5{% end %}, so at five nodes coherency is not what limits the cluster.

| Metric | Current (all reads via ReadIndex) | After (90% reads to followers, batched ReadIndex) | Net |
| :--- | :--- | :--- | :--- |
| {% katex() %}\alpha{% end %} | 0.45 | 0.05 (writes + rare linearizable reads only) | -0.40 |
| {% katex() %}N_{\max}{% end %} | ~13.5 | ~18 | {% katex() %}1.3\times{% end %} |
| {% katex() %}X(5){% end %} at {% katex() %}\gamma = 10{,}000{% end %} | ~17,500 ops/sec | ~40,000 ops/sec | {% katex() %}2.3\times{% end %} |
| Consistency | Linearizable (all traffic) | Linearizable (10% writes + critical reads); sequential (90% reads) | Relaxed for non-critical reads |
| Hardware | 5 nodes | 5 nodes | None |

The system delivers 17,500 ops/sec on hardware that supports about 40,000 once reads are routed to followers. That {% katex() %}2.3\times{% end %} is interior waste in the sense of [The Impossibility Tax](@/blog/2026-03-14/index.md): a better configuration of the same machines was available the whole time.

The auditor's fifth question finds the decision behind it. Linearizability was applied to catalog reads whose callers never depended on ordering. For those reads the guarantee that was given up had no user, so the change cost nothing on any axis that mattered.

### Sample Ledger Entry: Single Database to Sharded Store

A platform moves from one PostgreSQL instance to a store with 10 shards, each of them a three-way Raft group. CockroachDB, TiKV and YugabyteDB all have this layout. Writes inside a shard commit in one Raft round. The 12% of writes that touch two shards run as a saga coordinated by the application. The team claims a "{% katex() %}3\times{% end %} performance improvement."

| Metric | Before (PostgreSQL, {% katex() %}N=1{% end %}) | After ({% katex() %}K=10{% end %} Raft shards, {% katex() %}\chi=0.12{% end %}) | Net |
| :--- | :--- | :--- | :--- |
| {% katex() %}\alpha{% end %} | ~0 (single node) | 0.02 (saga coordinator) | Increased slightly |
| {% katex() %}\kappa{% end %} inside one shard | 0 | 0.0001 (three-way Raft) | Increased |
| {% katex() %}\kappa_{\text{eff}}{% end %} | 0 | {% katex() %}0.88 \times 0.0001/10 + 0.12 \times 0.0001 \approx 0.000021{% end %} | Increased from 0 |
| {% katex() %}N_{\max}{% end %} | 1 node (cannot scale out) | {% katex() %}\sqrt{0.98 / 0.000021} \approx 216{% end %} nodes | Scales out |
| Consistency {% katex() %}c{% end %} | 6 (strict serializable) | 4 inside a shard (snapshot isolation); 1 across shards (saga) | Decreased |
| P99 write inside a shard | 5ms | 2ms | {% katex() %}2.5\times{% end %} better |
| P99 write across shards | 5ms | 15ms (saga steps in sequence) | {% katex() %}3\times{% end %} worse |
| Availability {% katex() %}a{% end %} | 0.999 (single node) | 0.9999 (replicated) | Increased |
| Throughput at 30 nodes | ~5K ops/sec | ~94K ops/sec ({% katex() %}19\gamma{% end %}) | {% katex() %}19\times{% end %} |
| Throughput ceiling | ~5K ops/sec | ~172K ops/sec ({% katex() %}34\gamma{% end %} at {% katex() %}N_{\max}{% end %}) | {% katex() %}34\times{% end %} |

The consistency levels are those of Definition 6 in [The Impossibility Tax](@/blog/2026-03-14/index.md#def-6), from 6 (strict serializability) down to 1 (eventual consistency). The coefficients are illustrative and were not measured. They show how the entry is filled in, and they are not starting values for another system. Note how far the ceiling is from {% katex() %}216\gamma{% end %}: even a 2% serial fraction keeps a 216-node cluster at 16% efficiency.

Read as movement on the map, the migration contains all three types. The throughput ceiling expanded, because points became reachable that one machine could never reach. Cross-shard writes moved along the frontier: they cost 15ms and lost isolation in exchange for the scale. The third type is the waste, and the ledger is what makes it visible. Of the 12% of writes that cross shards, suppose the audit finds that 4% really involve two customers. The other 8% cross because orders and their line items were sharded by different keys. Sharding both by customer brings those writes back inside one shard, at 2ms and with snapshot isolation.

So the claim of {% katex() %}3\times{% end %} is true of nothing in the table. Throughput at 30 nodes improved {% katex() %}19\times{% end %}, latency inside a shard improved {% katex() %}2.5\times{% end %}, and latency across shards got {% katex() %}3\times{% end %} worse.

A ledger entry describes one moment. {% katex() %}\kappa{% end %} drifts, hot keys move and the network changes, so the same numbers have to be read again. How to build that into a production governor is a question this post leaves open.

### Pareto Ledger: Physics Taxes

The entry for the rate limiter, before and after it was split into four Raft groups:

| Entry | Metric | Rate limiter | Drift trigger |
| :--- | :--- | :--- | :--- |
| Baseline | {% katex() %}\gamma{% end %}, single-node throughput with production fsync settings | 1,000 ops/sec | A drop of more than 20%: review storage and CPU. {% katex() %}N_{\max}{% end %} does not change, and throughput falls equally at every node count |
| Physics: Contention | {% katex() %}\alpha{% end %} | 0.04 | {% katex() %}\alpha > 0.10{% end %} sustained for 30 days: review the shard topology |
| Physics: Coherency | {% katex() %}\kappa{% end %}, and {% katex() %}N_{\max} = \sqrt{(1-\alpha)/\kappa}{% end %} | 0.010 with {% katex() %}N_{\max} = 10{% end %} before sharding; 0.0029 with {% katex() %}N_{\max} = 18{% end %} after | More than 20% above the recorded {% katex() %}\kappa{% end %} for 7 days: run the lab fit again |
| Physics: Tail latency | {% katex() %}F^{-1}(0.99^{1/N}){% end %} at the planned fan-out | 27ms at a fan-out of ten shards, with {% term(url="https://en.wikipedia.org/wiki/Garbage_collection_(computer_science)", def="Garbage Collection: automatic memory reclamation whose stop-the-world pauses inflate election timeouts, P99 tail latency, and can trigger false leadership transitions in distributed consensus systems") %}GC{% end %} pauses included | Composite P99 above 40ms against the 50ms {% term(url="https://en.wikipedia.org/wiki/Service-level_agreement", def="Service-Level Agreement: a contractual commitment specifying availability, latency, and error-rate thresholds") %}SLA{% end %}: review pause times and fan-out |

With the entry in place, the opening question has an answer before the rollout. The service had a peak at 10 nodes, the plan was 30, and the change that raises the peak was sharding.

---

## References

1. N. Gunther. "Guerrilla Capacity Planning." Springer, 2007.

2. J. Dean, L. Barroso. "The Tail at Scale." *Communications of the ACM*, 56(2):74-80, 2013.

3. G. Tene. "How NOT to Measure Latency." *Strange Loop*, 2015.

4. P. Leitner, J. Cito. "Patterns in the Chaos: A Study of Performance Variation and Predictability in Public IaaS Clouds." *ACM Transactions on Internet Technology*, 16(3), 2016.

5. V. Vasudevan, A. Phanishayee, H. Shah, E. Krevat, D. Andersen, G. Ganger, G. Gibson, B. Mueller. "Safe and Effective Fine-grained TCP Retransmissions for Datacenter Communication." *SIGCOMM*, 2009.

6. H. Howard, D. Malkhi, A. Spiegelman. "Flexible Paxos: Quorum Intersection Revisited." *arXiv:1608.06696*, 2016.

7. M. Whittaker, N. Giridharan, A. Szekeres, J. M. Hellerstein, H. Howard, F. Nawab, I. Stoica. "Matchmaker Paxos: A Reconfigurable Consensus Protocol." *Journal of Systems Research (JSys)*, 2021.

8. R. Koenker, G. Bassett Jr. "Regression Quantiles." *Econometrica*, 46(1):33–50, 1978.
