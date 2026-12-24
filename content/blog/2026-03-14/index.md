+++
authors = ["Yuriy Polyulya"]
title = "The Impossibility Tax — How Formal Proofs Clear the Design Space Before You Start"
description = "CAP, FLP, SNOW and HAT are proofs, a stronger thing than engineering constraints. Each one clears a corner of the design space before the first line of code: operating points no implementation can reach, trade-offs no optimization can dissolve. What the proofs leave is the achievable region, the positions that actually exist, and its Pareto frontier, where every real engineering decision lives. Each theorem extracts a tax, and from any position three movements remain: toward the frontier, along it, or expanding it."
date = 2026-03-14
updated = 2026-12-22
slug = "architecture-compromise-part1-inescapable-tradeoff"
draft = false

[taxonomies]
tags = ["distributed-systems", "trade-offs", "formal-methods"]
series = ["architecture-of-compromise"]

[extra]
toc = false
series_order = 1
series_title = "The Architecture of Compromise: A Geometric Framework for Pricing Distributed Trade-offs"
series_description = """<div class="series-lede">A common illusion in distributed systems design is that you get to choose whether to pay the tax, when a formal proof already decided the only real choice is which currency it's paid in.</div>A standalone thinking framework for distributed engineers. Perfect systems do not exist, and the reason is a formal proof of impossibility, whatever the engineers' skill. This series turns that formal result into a practical instrument: the achievable region that defines what is possible, the Pareto frontier where genuine trade-offs live, and a decision framework for choosing your operating point deliberately."""
info = """This series is self-contained. Each post defines the vocabulary it uses, so no prior posts are required. The target reader works with distributed systems at the level where production incidents have exposed the gap between what an architecture is supposed to do and what it does under load, partition, or drift. The mathematics carries weight: each formula either produces a number you can extract from a load test, or states a boundary you cannot cross by any engineering means. If you have never hit a theorem in production, this series will help you recognize when you are about to."""
+++

---

## The Design Space Problem

Every distributed system confronts the same structural question: what can this architecture actually achieve? The folklore answer, "pick 2 of 3", is wrong, because the theorem behind it offers no menu. When the network splits, a system either accepts stale reads or refuses requests {{ cite(ref="1", title="Brewer (2012). CAP Twelve Years Later: How the 'Rules' Have Changed") }}. The slogan also has no vocabulary for anything between the extremes, and this post supplies one.

**The specimen is a multi-region rate limiter.** A platform team needs to enforce a global API quota across US-East and EU-West. The product requirement is three sentences. Admit the first 1,000 requests of each minute, counted globally, and refuse the rest. Answer every increment request within 50ms. Keep enforcing during network incidents. The round trip between the two regions takes 100ms.

The team picked a database from a vendor page that promised "globally distributed," "multi-region active-active," and "zero operational overhead," and deployed it with the default settings: eventual consistency with asynchronous cross-region replication. Three weeks after launch, a BGP re-route cut the trans-Atlantic path for 90 seconds. Both regions kept admitting requests against their local counters, each up to the full quota, and the global rate peaked at 1,847 requests per minute. No alert fired. The overrun surfaced in the next day's billing reconciliation.

The database did what it promised. Eventual consistency means accepting writes on both sides of a partition and converging afterwards, and the first sentence of the requirement forbids exactly that. No setting of that database, or of any other, satisfies all three sentences. A partition test in staging would have shown the problem before launch: split the cluster in two, drive load at both halves, and compare the total with the quota.

Nobody in the selection meeting asked which sentence the defaults gave up. The theorems in this post are the vocabulary for asking. The rate limiter returns after each of them, because each of the team's next fixes ran into the next theorem.

**Proofs and physics set different kinds of limit.** A proof excludes a combination of properties under a stated model. Hardware and the speed of light make other combinations expensive, and those limits move with a better network or a larger budget. The difference decides what a team can do about the limit. An expensive operating point can be bought. An excluded one can only be reached by changing the goal or the model, and every hour spent optimizing toward it is lost. This post calls the set of operating points a theorem removes its **exclusion zone**.

---

## Framework Overview

The {% term(url="#def-1", def="The set of operating points a system can reach given its architecture, protocol choices, and network model") %}achievable region{% end %} is the set of operating points an architecture can reach. The {% term(url="#def-2", def="The boundary of the achievable region where improving one objective requires degrading another, so no feasible point dominates any point on this boundary") %}Pareto frontier{% end %} is the part of its boundary where improving one property costs another. Four proofs cut pieces out of the region: {% term(url="https://en.wikipedia.org/wiki/CAP_theorem", def="CAP Theorem: while a network partition lasts, a replicated read-write register cannot be both linearizable and available") %}CAP{% end %}, {% term(url="https://dl.acm.org/doi/10.1145/3149.214121", def="Fischer-Lynch-Paterson: the impossibility result proving no deterministic consensus protocol can guarantee termination in a purely asynchronous model") %}FLP{% end %}, {% term(url="@/blog/2026-03-14/index.md#prop-4", def="SNOW Theorem (Lu et al. 2016): no read-only transaction algorithm can simultaneously achieve Strict serializability, Non-blocking execution, One-round-trip latency, and Write-compatibility with concurrent transactions") %}SNOW{% end %} and {% term(url="https://www.vldb.org/pvldb/vol7/p181-bailis.pdf", def="Highly Available Transactions: a class of transactions that provide availability guarantees while sacrificing strict isolation") %}HAT{% end %}. Two descriptive models, harvest/yield and {% term(url="#def-5", def="If Partitioned: choose Availability or Consistency. Else (normal operation): choose Latency or Consistency") %}PACELC{% end %}, cover what the proofs leave open, and the gray failure model describes how the region shrinks when links are neither up nor down.

| Concept | What it establishes | How to locate your system |
| :--- | :--- | :--- |
| **CAP** | During a partition, linearizable reads and full availability cannot both hold | Inject a partition in staging. Stale reads mean the system chose availability. Refused requests mean it chose consistency |
| **Harvest and yield** | Under faults, a fixed budget is split between complete answers and answered requests | Measure both from the client. Server logs miss the requests whose clients gave up |
| **PACELC** | The latency/consistency trade-off is paid on every request, with or without a fault | Run two staging load tests at the same offered load, one with synchronous and one with asynchronous replication, and compare P99 write latency and stale reads |
| **FLP** | If even one process can crash, deterministic consensus cannot guarantee an answer without a timing assumption | Write down the message delay your election timeout assumes |
| **SNOW** | A read-only transaction gives up at least one of four properties | Name the one your reads give up |
| **HAT** | Guarantees above causal consistency need coordination across a partition for transactions that write | List the operations whose correctness depends on a global view |
| **Gray failure** | Reachability is a probability, and the achievable region contracts as it falls | Compare the health endpoint with the timing of heartbeats and replication |

Definitions 1–9 and Propositions 1–5 belong to this post, and the numbering continues through the series.

**Three symbols recur across all six posts in this series.** {% katex() %}\Omega{% end %} is the achievable region, {% katex() %}\mathcal{F}{% end %} is its Pareto frontier, and {% katex() %}\mathbf{T}{% end %} is the cumulative tax vector: all the coordination costs an operating point pays. The vector has a physics, a logical, a stochastic, a reality and a governance component. Taxes contract {% katex() %}\mathcal{F}{% end %} inward, and architecture changes expand it outward. This post covers only the corners that no payment reaches.

---

## The Achievable Region

<span id="def-1"></span>

The achievable region is every combination of consistency, availability, latency and throughput that a system can reach given its architecture and deployment environment. Its shape is set by the architecture and bounded by the impossibility theorems, so changing the architecture changes the region.

<details>
<summary>Definition 1. Achievable Region: the set of operating points reachable from a given architecture under its physical and logical constraints</summary>

**Axiom:** Definition 1: Achievable Region

**Formal Constraint:** Given a system configuration {% katex() %}\Sigma{% end %} and network model {% katex() %}\mathcal{N}{% end %}, the achievable region is the set of all objective vectors reachable by feasible operating configurations: protocol parameters, replication factors, and timeout values compatible with {% katex() %}\Sigma{% end %} and {% katex() %}\mathcal{N}{% end %}.

{% katex(block=true) %}
\Omega(\Sigma, \mathcal{N}) = \left\{ \mathbf{f}(x) = (f_1(x), \ldots, f_m(x)) \;\middle|\; x \in \mathcal{X}(\Sigma, \mathcal{N}) \right\}
{% end %}

**Engineering Translation:** The achievable region is your architecture's performance envelope. Changing the protocol or topology changes the region's shape. No tuning of configuration parameters reaches points outside it.

</details>

Four axes recur in this post, and a load test or a fault test can measure each of them. Write latency {% katex() %}l{% end %} is in milliseconds and lower is better. Consistency level {% katex() %}c{% end %} is an index from 1 to 6, defined in {% term(url="#def-6", def="Position in the formal partial order from strict serializability to eventual consistency, where each step down trades a coordination round for reduced latency or metadata overhead") %}Definition 6{% end %}. Availability {% katex() %}a{% end %} is the fraction of requests answered correctly during a partition. Throughput {% katex() %}t{% end %} is in operations per second. The **ideal point** {% katex() %}(l = 0,\; c = 6,\; a = 1,\; t = \infty){% end %} lies outside every achievable region.

For the rate limiter, the consistency axis has a natural unit. Counter drift {% katex() %}d{% end %} is the number of requests admitted beyond the quota before the regions agree again. The product requirement asks for {% katex() %}d = 0{% end %}, {% katex() %}l \leq 50{% end %}ms and {% katex() %}a = 1{% end %} at the same time.

<span id="def-2"></span>

A system on the Pareto frontier faces a genuine trade-off on every axis. A system in the interior can still improve one property without paying for it with another.

<details>
<summary>Definition 2. Pareto Frontier: the boundary where every improvement on one axis requires a measurable cost on another</summary>

**Axiom:** Definition 2: Pareto Frontier

**Formal Constraint:** The Pareto frontier is the set of all operating points in the achievable region where no feasible configuration dominates, that is, is at least as good on every objective and strictly better on at least one. Every objective is oriented so that smaller is better, so {% katex() %}\mathbf{f}(x) \preceq \mathbf{f}(x^*){% end %} reads "{% katex() %}x{% end %} is at least as good as {% katex() %}x^*{% end %} on every axis".

{% katex(block=true) %}
\mathcal{F} = \left\{ \mathbf{f}(x^*) \in \Omega \;\middle|\; \nexists\, x \in \mathcal{X} : \mathbf{f}(x) \preceq \mathbf{f}(x^*),\; \mathbf{f}(x) \neq \mathbf{f}(x^*) \right\}
{% end %}

**Assumption:** This definition treats {% katex() %}\mathcal{F}{% end %} as a fixed surface, with deterministic latency and a constant coherency coefficient {% katex() %}\kappa{% end %} (the cost, per pair of nodes, of keeping them in agreement). In a live deployment both vary with load, neighbors and network conditions, so {% katex() %}\mathcal{F}{% end %} is a ribbon with real width.

**Engineering Translation:** A system in the interior of {% katex() %}\Omega{% end %} has free improvements available: you can gain latency, throughput, or consistency without trading anything. A system on {% katex() %}\mathcal{F}{% end %} does not: every gain requires a corresponding loss, and that trade-off must be made deliberately.

</details>

Two habits follow from that ribbon. Keep the operating point a deliberate margin inside the frontier, so that a garbage collection pause or a burst of retransmits does not push it over. Set capacity ceilings from the high end of the measured range of {% katex() %}\kappa{% end %}, because the frontier itself moves when coordination becomes more expensive.

---

## CAP: The Excluded Corner

Brewer's 2000 conjecture was formalized by Gilbert and Lynch in 2002 {{ cite(ref="2", title="Gilbert & Lynch (2002). Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services") }}, and Brewer himself corrected its popular reading in 2012 {{ cite(ref="1", title="Brewer (2012). CAP Twelve Years Later: How the 'Rules' Have Changed") }}. The actual result is narrower than "pick 2 of 3" and more useful.

<span id="prop-1"></span>

**Proposition 1** ({% term(url="https://en.wikipedia.org/wiki/CAP_theorem", def="CAP Theorem: while a network partition lasts, a replicated read-write register cannot be both linearizable and available") %}CAP{% end %} Boundary Condition, Gilbert-Lynch 2002). *In the asynchronous network model, no algorithm implementing a read-write register can simultaneously guarantee all three of the following:*

*(C) Linearizability: every read returns the value of the most recent completed write*

*(A) Availability: every request to a non-failing node receives a response*

*(P) Partition tolerance: the system continues to operate correctly despite arbitrary message loss between nodes*

*C and A are binary here: linearizability either holds or it does not, and a response either arrives in finite time or it does not. The theorem excludes their combination during a partition. It does not rule out a system that gives up a little of either.*

<details>
<summary>Proof sketch. CAP (Gilbert-Lynch 2002): why simultaneous consistency, availability, and partition tolerance is provably unreachable</summary>

**Axiom:** Proposition 1: CAP Boundary Condition (Gilbert-Lynch 2002)

**Formal Constraint:** In the asynchronous model, no read-write register replicated across two partitioned nodes can be simultaneously consistent and available. A client writes {% katex() %}v{% end %} to {% katex() %}G_1{% end %}. All messages between {% katex() %}G_1{% end %} and {% katex() %}G_2{% end %} are lost. {% katex() %}G_2{% end %} must respond (availability) but cannot return {% katex() %}v{% end %} (partition prevents delivery), which violates linearizability. The contradiction removes the combination {% katex() %}C = 1{% end %}, {% katex() %}A = 1{% end %} during a partition from the achievable region. {{ cite(ref="2", title="Gilbert & Lynch (2002). Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services") }}

**Engineering Translation:** During a partition your system must choose: serve stale data or refuse to serve. There is no third option. A system whose designers did not choose still does one of the two, whichever its defaults select.

</details>

Four corrections to the folk version matter for engineering:

1. **Partition tolerance is mandatory.** Partitions happen in every real network: between datacenters, between racks, between a node and its disk. The choice is between consistency and availability *during* a partition.

2. **The properties are binary, and real systems are graded.** Operating points such as "99% of the data, for 99.9% of requests" need different quantities, which the next section defines.

3. **The choice is per operation and per data item.** A single database can serve user profiles with eventual consistency and payments with linearizability. Labeling the whole system CP or AP is a simplification.

4. **Timing assumptions do not lift the exclusion.** Gilbert and Lynch prove the same result for partially synchronous networks in which messages can be lost. Paxos and Raft rely on timing bounds and still take a side: the half without a majority stops answering.

{% mermaid() %}
flowchart LR
    PERFECT["Excluded: C=1 and A=1<br/>during a partition"]:::warn
    FRONTIER["Pareto Frontier"]:::root
    CP["CP region<br/>Spanner, CockroachDB<br/>Strong consistency"]:::leaf
    AP["AP region<br/>Cassandra, DynamoDB<br/>High availability"]:::leaf
    INTERIOR["Interior<br/>free improvement available"]:::ok

    PERFECT -.->|"excluded"| FRONTIER
    FRONTIER --- CP
    FRONTIER --- AP
    INTERIOR -->|"improve toward frontier"| FRONTIER

    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef leaf fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef warn fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray: 4 4;
{% end %}

Spanner and CockroachDB keep strong consistency and refuse some requests during a partition. Cassandra and DynamoDB, with their default settings, answer every request and may answer with old data. In the four-axis space, fixing {% katex() %}c{% end %} and {% katex() %}a{% end %} at their best values leaves latency and throughput free, so the theorem removes a whole face. No amount of extra latency or surrendered throughput buys that combination back while the partition lasts.

**The rate limiter as a counter that is exact and always available.** During the 90-second re-route, a request arrives at US-East. The counter can contact EU-West first, and then it waits until the partition heals and misses the 50ms {% term(url="https://en.wikipedia.org/wiki/Service-level_agreement", def="Service-Level Agreement: a contractual commitment specifying availability, latency, and error-rate thresholds") %}SLA{% end %}. It can admit the request on its local count and respond in 2ms, and then EU-West does not know about it. The defaults chose the second path. Splitting the quota in advance, 500 requests for each region, looks like a third path, and it only moves the error: nothing is over-admitted, but a busy region refuses traffic while the other still has quota left.

The team had no limit on the drift and no written partition stance. One staging test supplies both. Inject a 60-second partition between the regions and measure how far {% katex() %}d{% end %} grows before the counters converge. Record the number in the {% term(url="https://adr.github.io/", def="Architecture Decision Record: a structured document capturing a significant architectural choice, its context, and its trade-offs") %}ADR{% end %} before the system ships.

---

## Harvest and Yield: The Operational Framing

CAP classifies systems. It does not help anyone design the degradation. Fox and Brewer's 1999 model {{ cite(ref="3", title="Fox & Brewer (1999). Harvest, Yield, and Scalable Tolerant Systems") }} does, with two continuous quantities that describe how a system degrades under faults. Harvest measures how complete the answers are, and yield measures how many requests get one.

<span id="def-3"></span>

<details>
<summary>Definition 3. Harvest: the completeness fraction of a single response, from empty to complete</summary>

**Axiom:** Definition 3: Harvest

**Formal Constraint:** The {% term(url="#def-3", def="Fraction of complete data returned in a response: harvest = data_in_response / complete_data, ranging from 0 to 1") %}harvest{% end %} of a response is the fraction of complete data it contains:

{% katex(block=true) %}
h = \frac{\text{data in response}}{\text{complete data}} \in [0, 1]
{% end %}

{% katex() %}h = 1{% end %}: full response, no degradation. {% katex() %}h = 0{% end %}: empty payload (timeout or null). The value is continuous and independently observable per request.

**Engineering Translation:** A search returning 80 of 100 relevant documents has {% katex() %}h = 0.80{% end %}: the system degraded without failing. Harvest is observable from the client by comparing against a known-complete reference under identical queries. Server logs cannot report it reliably.

</details>

<span id="def-4"></span>

<details>
<summary>Definition 4. Yield: the fraction of requests successfully served under partial failure</summary>

**Axiom:** Definition 4: Yield

**Formal Constraint:** The {% term(url="#def-4", def="Fraction of requests successfully completed: yield = requests_completed / requests_attempted, ranging from 0 to 1") %}yield{% end %} of a system is the fraction of requests it successfully completes:

{% katex(block=true) %}
y = \frac{\text{requests completed}}{\text{requests attempted}} \in [0, 1]
{% end %}

{% katex() %}y = 1{% end %}: all requests answered within SLA. {% katex() %}y = 0{% end %}: fully unavailable. Harvest and yield are independent: a system under partition may maintain {% katex() %}y = 1{% end %} by returning partial results ({% katex() %}h < 1{% end %}), or maintain {% katex() %}h = 1{% end %} by rejecting unserviceable requests ({% katex() %}y < 1{% end %}).

**Engineering Translation:** The operating point on the {% katex() %}h \times y{% end %} envelope is a design decision. Serve partial data to all users, or complete data to fewer users, and configure the policy before the first incident.

</details>

Measure yield from the client side. A response that arrives after the client has timed out and retried still counts as a success in the server's log, so under load the log overstates yield.

Together the two quantities turn the CAP choice into a continuous one. A stale answer can be treated as a harvest loss, since it misses the newest writes. Choosing availability during a partition means holding {% katex() %}y = 1{% end %} and accepting {% katex() %}h < 1{% end %}. Choosing consistency means holding {% katex() %}h = 1{% end %} and accepting {% katex() %}y < 1{% end %}.

<span id="prop-2"></span>

<details>
<summary>Harvest-yield envelope: the maximum joint completeness-availability product under k simultaneous node failures</summary>

**Axiom:** Harvest-Yield Operating Envelope, a bound that follows from Definitions 3 and 4 under equipartition

**Formal Constraint:** Define an *equipartitioned* system as one where each of the {% katex() %}n{% end %} shards holds exactly {% katex() %}1/n{% end %} of the total data and receives exactly {% katex() %}1/n{% end %} of the request traffic under nominal load. Let {% katex() %}h{% end %} be the mean harvest of the answered requests. Under {% katex() %}k{% end %} simultaneous node failures, the achievable {% katex() %}(h, y){% end %} region satisfies:

{% katex(block=true) %}
h \cdot y \leq \frac{n - k}{n}
{% end %}

Pure harvest reduction reaches the bound at {% katex() %}h = (n-k)/n,\; y = 1{% end %}. When each request touches a single shard, pure yield reduction reaches it at {% katex() %}h = 1,\; y = (n-k)/n{% end %}.

**Engineering Translation:** {% katex() %}k{% end %} failures give a budget of {% katex() %}(n-k)/n{% end %} to allocate between data completeness and request success rate. A 100-shard cluster losing 5 shards has 0.95 to spend: 95% data to all users, or 100% data to 95% of users. Without a configured policy, the split is whatever the timeouts and retry defaults happen to produce.

</details>

<details>
<summary>Derivation. Harvest-yield envelope: why the joint product of completeness and availability is bounded by the surviving node fraction</summary>

**Axiom:** Harvest-Yield Operating Envelope

**Formal Constraint:** Yield is the fraction of requests answered, and mean harvest is the fraction of the requested data that those answers contain. For requests of equal size, the product {% katex() %}h \cdot y{% end %} is therefore the fraction of all requested data that was delivered. Under equipartition, the surviving shards hold exactly {% katex() %}(n-k)/n{% end %} of the requested data, and nothing else can be delivered.

**Engineering Translation:** Fan-out makes yield reduction worse than the bound suggests. A search that must touch all 100 shards and insists on complete answers has {% katex() %}y = 0{% end %} as soon as one shard fails. Wide queries should degrade through harvest.

</details>

**Skew breaks the equal-shard assumption on both axes.** Let {% katex() %}P_i{% end %} be the fraction of the data on shard {% katex() %}i{% end %} and {% katex() %}q_i{% end %} the fraction of requests that go to it. Losing that shard drops harvest to {% katex() %}1 - P_i{% end %} or yield to {% katex() %}1 - q_i{% end %}, whatever the cluster size. On a 1,000-node cluster the formula predicts a loss of 0.1%. If the hottest shard holds 30% of the data, harvest falls to 0.70, and if it receives 40% of the traffic, yield falls to 0.60. Popular keys make such shards common, so measure the largest {% katex() %}P_i{% end %} and {% katex() %}q_i{% end %} under the real key distribution before promising any degradation budget.

{% mermaid() %}
flowchart LR
    START["k=5 failures, n=100 shards<br/>budget = 0.95"]:::root
    HARVEST["Reduce harvest<br/>h=0.95, y=1.0<br/>partial data to all users"]:::ok
    MIX["Mixed reduction<br/>h=0.974, y=0.975<br/>h*y approx 0.95"]:::branch
    YIELD["Reduce yield<br/>h=1.0, y=0.95<br/>complete data, fewer users"]:::warn

    START --> HARVEST
    START --> MIX
    START --> YIELD

    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef branch fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef warn fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray: 4 4;
{% end %}

**The two directions differ in stability.** Yield reduction fails requests, and failed requests are retried. If a failed request is retried with probability {% katex() %}\rho{% end %}, the offered load grows from {% katex() %}\lambda{% end %} to about {% katex() %}\lambda / (1 - \rho(1-y)){% end %}. When that extra load causes further failures, yield falls below the envelope and stays there, even after the failed nodes return. This is a *metastable failure* {{ cite(ref="4", title="Bronson et al. (2021). Metastable Failures in Distributed Systems") }}: the retries now sustain the state that the node failures started. Leaving it takes a circuit breaker or load shedding that drains the retries first.

Harvest reduction is calmer, because the requests succeed and nothing retries automatically. It still has a feedback loop, a weaker one. People who see a dashboard with missing metrics refresh it by hand, and a deep enough cut in harvest can multiply load that way. A cache at the edge that serves the same partial result for 30–60 seconds absorbs the refreshes. A team that has to choose one default should reduce harvest first and keep yield reduction for operations where a partial answer is wrong, with a circuit breaker already in place.

What harvest and yield leave open is the cost of consistency on the days when nothing has failed.

---

## PACELC: The Hidden Continuous Tax

Partitions are rare, and CAP says nothing about the rest of the time. During normal operation the trade-off is between latency and consistency, and every request pays it.

Partition length decides the CAP half of the choice. A study of failures in production datacenters found that most link failures were resolved within five minutes, the exception being links between datacenters, which took longer to repair {{ cite(ref="5", title="Gill, Jain & Nagappan (2011). Understanding Network Failures in Data Centers: Measurement, Analysis, and Implications") }}. For a typical short fault, a few minutes of refused writes and a few minutes of divergent state may cost about the same. The long faults decide the question: refused writes become an outage, and divergence accumulates until it is expensive to reconcile. A system that spans two regions, like the rate limiter, depends on exactly the links with the longest repairs.

<span id="def-5"></span>

<details>
<summary>Definition 5. PACELC Classification: trade-off stance under partition (Availability vs. Consistency) and under normal operation (Latency vs. Consistency), extending CAP to cover the daily latency cost on every request</summary>

**Axiom:** Definition 5: PACELC Classification

**Formal Constraint:** The {% term(url="#def-5", def="System classification under partition (choose Availability or Consistency) and under normal operation (choose Latency or Consistency)") %}PACELC classification{% end %} of a distributed system describes its trade-off stance in two regimes {{ cite(ref="6", title="Abadi (2012). Consistency Tradeoffs in Modern Distributed Database System Design") }}:

*If Partition (P): choose Availability (A) or Consistency (C).*
*Else (E) during normal operation: choose Latency (L) or Consistency (C).*

A system that chooses availability during partition and latency during normal operation is classified PA/EL. One that chooses consistency in both regimes is PC/EC. A linearizable write to a three-node Raft cluster needs at least one round-trip to a quorum before it is acknowledged, however healthy the network is. Representative system classifications, by default configuration:

| System | Partition Behavior | Normal Behavior | Classification |
| :--- | :--- | :--- | :--- |
| Cassandra | Availability | Latency | PA/EL |
| DynamoDB | Availability | Latency | PA/EL |
| Riak | Availability | Latency | PA/EL |
| MongoDB < 5.0 (default: single-node acknowledgment) | Availability | Latency | PA/EL |
| MongoDB 5.0 and later (default: majority-quorum acknowledgment) | Consistency | Consistency (writes) / Latency (reads) | PC/EC (writes) / PC/EL (reads)(*) |
| VoltDB | Consistency | Consistency | PC/EC |
| PostgreSQL (sync replication) | Consistency | Consistency | PC/EC |
| CockroachDB | Consistency | Consistency | PC/EC |
| Spanner | Consistency | Consistency | PC/EC |

(*) MongoDB 5.0 and later cannot be placed in a single PACELC cell. The partition behavior is PC: a primary that cannot reach a quorum majority steps down and stops acknowledging writes. The normal-operation behavior splits by operation type: writes require quorum acknowledgment (EC), but reads default to local consistency, returning the local replica's value without waiting for majority acknowledgment (EL). Both cells are right, because they describe different default operations on the same system. Before 5.0 the primary alone acknowledged a write by default, so no write waited for a replica, which places that default at EL. Abadi's paper classifies the MongoDB of 2012 as PA/EC, because reads went to the primary and saw its latest write. The two cells answer different questions: whether a read is current, and whether a write waits for its copies.

**Engineering Translation:** The normal-operation column decides the latency users see almost all of the time, which usually makes it the more consequential of the two choices. Record both cells, and name the configuration they describe.

</details>

PACELC assigns one cell to a system, and several databases expose the choice per operation: Cassandra through `ONE` and `QUORUM`, DynamoDB through eventually and strongly consistent reads, MongoDB through read and write concerns. For those systems the useful question is what the default operating point is and what moving the knob costs in latency. That question is about a position on a frontier, and it is the one this series keeps asking.

---

## FLP: Why Consensus Is Impossible

CAP and PACELC bound the trade-off between consistency, availability and latency. The next result bounds what a distributed system can decide at all. The FLP theorem {{ cite(ref="7", title="Fischer, Lynch & Paterson (1985). Impossibility of Distributed Consensus with One Faulty Process") }}, whose paper received the Dijkstra Prize in 2001, proves that no deterministic protocol solves consensus in an asynchronous system if even one process can fail.

The difficulty is easy to see in a Raft group. The leader has been silent for a while, and a follower has to decide whether the leader crashed or its heartbeat is still in transit. Both explanations fit everything the follower has observed. Seen from the whole group, the next decision, such as which entry the next term commits, is not yet fixed, and either outcome can still be reached. FLP calls such a configuration *bivalent*. The follower's doubt is what keeps it there. An adversary that controls message timing can always delay the next message just long enough to keep the configuration bivalent for one more step.

<span id="prop-3"></span>

**Proposition 2** ({% term(url="https://dl.acm.org/doi/10.1145/3149.214121", def="Fischer-Lynch-Paterson: the impossibility result proving no deterministic consensus protocol can guarantee termination in a purely asynchronous model") %}FLP{% end %} Bivalence Lemma, Fischer, Lynch, Paterson 1985). *In an asynchronous distributed system (messages are eventually delivered but with unbounded delay), no deterministic protocol solves binary consensus if even one process may crash-fail. Formally: every such protocol has an admissible execution that never terminates.*

The argument proceeds through the concept of bivalence:

- A configuration is *bivalent* if both outcomes (0 and 1) are still reachable from it through some admissible execution
- A configuration is *univalent* if only one outcome is reachable, so the decision is forced

<details>
<summary>Proof sketch. FLP bivalence (Fischer-Lynch-Paterson 1985): deterministic consensus impossible in async systems</summary>

**Axiom:** Proposition 2: FLP Bivalence Lemma (Fischer-Lynch-Paterson 1985)

**Formal Constraint:** Three steps establish impossibility. (1) Some initial configuration is bivalent. Otherwise two initial configurations that differ in the input of a single process would have to lead to different decisions, and they look the same to everyone else if that process crashes before sending anything. (2) From a bivalent configuration, and for any pending message {% katex() %}e{% end %}, some sequence of events ending with the delivery of {% katex() %}e{% end %} leads to another bivalent configuration. (3) A scheduler that repeats step 2 delivers every message eventually and never lets the protocol decide. {{ cite(ref="7", title="Fischer, Lynch & Paterson (1985). Impossibility of Distributed Consensus with One Faulty Process") }}

**Engineering Translation:** Deterministic consensus is impossible in the asynchronous model because a slow process and a crashed one are indistinguishable without timing bounds. Real protocols add a timing assumption. When the assumption fails, they stop making progress and keep their state correct.

</details>

FLP applies to *deterministic* protocols. Randomized consensus, starting with Ben-Or in 1983, terminates with probability 1 in the asynchronous model, because the adversary cannot predict the coin. Most deployed systems take the other exit and change the timing model.

**The partial synchrony assumption.** Dwork, Lynch and Stockmeyer {{ cite(ref="8", title="Dwork, Lynch & Stockmeyer (1988). Consensus in the Presence of Partial Synchrony") }} described a network that is asynchronous for an unknown period and then settles. After some Global Stabilization Time (GST), every message arrives within a bound {% katex() %}\delta{% end %}. Neither GST nor {% katex() %}\delta{% end %} is known in advance. Under this model the two halves of consensus separate:

| Property | Asynchronous model | Partial synchrony (after GST) |
| :--- | :--- | :--- |
| **Safety**: no two nodes commit conflicting values | Holds unconditionally | Holds unconditionally |
| **Liveness**: progress is eventually made | Impossible (FLP) | Holds when the election timeout exceeds {% katex() %}2\delta{% end %} |

Safety in Raft rests on quorum arithmetic: each node votes once per term, any two majorities overlap, and a new leader must hold every committed entry. None of these rules refers to time, so a partition, a crashed leader or a slow network cannot produce two conflicting committed values. Liveness does depend on time. A candidate has to send its request for votes and collect the answers before its own timer expires, which is one round trip, {% katex() %}2\delta{% end %}.

**The timeout is an assertion.** Setting {% katex() %}T_{\text{election}} = 500{% end %}ms states that, once the network is stable, messages arrive within 250ms. If that holds, a leader is elected and entries commit. If a brownout or a long garbage collection pause breaks it, the group stops committing until the delays come back down. The stop is the protocol doing its job.

Every value of the timeout is also a position on a two-dimensional frontier, with detection speed on one axis and false elections on the other:

| {% katex() %}T_{\text{election}}{% end %} | {% katex() %}\delta{% end %} assertion | Protected against | Vulnerable to | Unavailability on real failure |
| :--- | :--- | :--- | :--- | :--- |
| 50ms | {% katex() %}\delta < 25{% end %}ms | Hard crashes only | Any garbage collection pause, P99.9 spike | 50ms + election round-trip |
| 150ms | {% katex() %}\delta < 75{% end %}ms | Pauses under 75ms | Cloud brownouts | 150ms + election round-trip |
| 500ms | {% katex() %}\delta < 250{% end %}ms | Most cloud brownouts | Extended partitions | 500ms + election round-trip |
| 2,000ms | {% katex() %}\delta < 1{,}000{% end %}ms | Nearly all transient delays | Slow leader failure detection | 2s + election round-trip |

A cluster inside one datacenter can afford 150ms and recovers quickly. A cluster that spans regions, or runs on a JVM with long pauses, needs 500ms or more. Real networks rarely settle once and stay settled. They cross the {% katex() %}\delta{% end %} bound again and again, and each crossing can start an election that no failure caused. The rate of elections without a failed leader is therefore a direct measurement of how well the timing assumption fits the deployed network.

**The rate limiter's consensus counter.** After the billing incident, the team put every admission through one Raft group with two replicas in each region. A majority of four is three, so every commit needs a replica on the other side of the Atlantic. Each admission was one log entry, "add one if the count is below 1,000", and the team's client sent one entry at a time and waited for its commit. The counter was now exact, with {% katex() %}d = 0{% end %} by construction, and every increment paid at least one 100ms round trip against the original 50ms target, which the team set aside. The election timeout was set to 3 seconds, which asserts that one-way delay stays below 1.5 seconds.

Then a cloud brownout raised the trans-Atlantic round trip from 100ms to 3,200ms for 45 seconds. Every increment waited at least 3.2 seconds for its quorum, so with one entry in flight the counter admitted about 14 requests in 45 seconds that could have brought 750. Any election that began during the brownout failed as well, because collecting the votes took longer than the timeout. The counter over-admitted nothing and admitted almost nothing. Safety was kept and liveness was lost, as the protocol specifies. Nobody had decided in advance that 45 seconds of refused traffic was better than a bounded overrun, so the brownout made that decision.

### Leases: A Distinct Safety Condition

Consensus keeps its safety without clocks. **Lease-based coordination** does not. A lease gives one node exclusive rights for a fixed time, and its safety claim, that no two nodes hold the lease at once, depends on the clocks of the holder and the grantor. The holder must stop before the grantor considers the lease expired, so the safety margin has to exceed the largest clock error between them. A virtual machine pause, a suspended process or a clock stepped backward can leave a holder serving requests after a new lease was granted elsewhere, and then two leaders answer at the same time.

Spanner's TrueTime bounds clock uncertainty to an interval {% katex() %}\epsilon{% end %} with GPS and atomic clocks, and holds each commit until that interval has passed. Systems without such hardware, including etcd, CockroachDB range leases and Chubby, use conservative margins and grace periods. A system that uses leases for leader exclusion, range ownership or locks should record its maximum clock error as a safety precondition, next to the election timeout, which is only a liveness one.

---

## Transaction Impossibility Boundaries

The results so far concern single operations: a read, a write, one decision. Transactions touch several shards at once, and two more theorems bound them. Both need a scale of guarantees to refer to.

<span id="def-6"></span>

<details>
<summary>Definition 6. Consistency Level: position in the formal partial order from strict serializability to eventual consistency, where each step down trades a coordination round for reduced latency or metadata overhead</summary>

**Axiom:** Definition 6: Consistency Level

**Formal Constraint:** The {% term(url="#def-6", def="Formal partial order from strict serializability to eventual consistency, where each step down reduces coordination requirements and increases metadata or semantic cost") %}consistency level{% end %} of a distributed storage system is its position in a partial order of guarantees, from strict serializability (strongest, most coordination) to eventual consistency (weakest, least coordination). Viotti and Vukolic {{ cite(ref="9", title="Viotti & Vukolic (2016). Consistency in Non-Transactional Distributed Storage Systems") }} survey the order for single operations, and Bailis et al. {{ cite(ref="10", title="Bailis et al. (2014). Highly Available Transactions: Virtues and Limitations") }} extend it to transactions. This series uses six levels of it, numbered from 6 at the top of the table to 1 at the bottom.

| Level | Guarantee | Coordination cost | Representative systems |
| :--- | :--- | :--- | :--- |
| Strict serializability | Linearizable ops + real-time transaction order | Highest: quorum on every op | Spanner, FoundationDB |
| Serializability | Transactions appear serial (no real-time bound) | High: distributed locking or {% term(url="https://en.wikipedia.org/wiki/Optimistic_concurrency_control", def="Optimistic Concurrency Control: a transaction strategy that runs without locks and validates conflicts at commit time") %}OCC{% end %} | CockroachDB, PostgreSQL (Serializable) |
| Snapshot isolation | Reads see consistent snapshot. Write-write conflicts abort | Medium: version tracking | PostgreSQL (Repeatable Read), SQL Server (Snapshot) |
| Causal consistency | Causally related ops seen in order by all | Low: vector clocks or DAG tracking | MongoDB causal sessions, COPS |
| Read-your-writes | A writer sees its own writes immediately | Very low: client session affinity | Most databases with sticky routing |
| Eventual consistency | Replicas converge. No ordering guarantee | None: async replication | Cassandra (ONE), DynamoDB (default) |

CockroachDB misses the top level by one anomaly. Two transactions that touch different keys can appear in an order that contradicts real time.

**Engineering Translation:** Choose the level per operation, from what the operation must never get wrong. The most important line is the one between snapshot isolation and causal consistency, because everything above it needs coordination (Proposition 4).

</details>

### SNOW: Four Properties, Three at a Time

<span id="prop-4"></span>

**Proposition 3** (SNOW Impossibility, Lu et al. 2016). *No read-only transaction algorithm can simultaneously achieve all four of the following properties {{ cite(ref="11", title="Lu et al. (2016). The SNOW Theorem and Latency-Optimal Read-Only Transactions") }}:*

*(S) Strict serializability: transactions appear to execute in some serial order consistent with real time*

*(N) Non-blocking: each shard answers at once, without waiting for another transaction*

*(O) One round-trip: each shard is contacted once and returns one version*

*(W) Write-compatibility: the algorithm works correctly in the presence of concurrent write transactions*

*Any three of the four are achievable, but never all four together.*

<details>
<summary>Proof sketch. SNOW impossibility (Lu et al. 2016): why a read-only transaction cannot be strictly serializable, non-blocking and one-round while writes continue</summary>

**Axiom:** Proposition 3: SNOW Impossibility (Lu et al. 2016)

**Formal Constraint:** A read {% katex() %}R{% end %} contacts shards A and B in one round. Shard A answers. Then a write {% katex() %}w_1{% end %} completes on A, and after it a write {% katex() %}w_2{% end %} completes on B. Only now does {% katex() %}R{% end %} reach B. Shard B cannot tell {% katex() %}R{% end %} from a read that began after {% katex() %}w_2{% end %} finished, and such a read must see {% katex() %}w_2{% end %}. If B waits, N is lost. If it returns several versions or asks for another round, O is lost. If it answers with {% katex() %}w_2{% end %}, then {% katex() %}R{% end %} has seen the later write and missed the earlier one, and no serial order consistent with real time allows that. Lu et al. give the general proof. {{ cite(ref="11", title="Lu et al. (2016). The SNOW Theorem and Latency-Optimal Read-Only Transactions") }}

**Engineering Translation:** Every read-only transaction protocol drops one of the four. Name the one yours drops. The failure is quiet when nobody has: the read succeeds, returns on time, and contains a combination of values that never existed.

</details>

**The rate limiter's quota check.** With one entry in flight and a 100ms round trip, the consensus counter admitted at most ten requests a second, and a busy minute needs seventeen. The team split the counter into two shards with the same replica layout, one led from each region, and admitted a request only if the sum of the two was below 1,000. The check is a read-only transaction across two shards. Its specification asked for all four properties: an exact sum, no waiting behind increments, one round, and increments arriving throughout.

In a minute when demand ran at 1,400 requests, the sum was sometimes wrong. Near the end of the minute, the check read the US-East shard just before a batch client landed 80 increments there in one entry. It read the EU-West shard a moment later and saw increments that had arrived after the batch. The sum missed the 80 and included the later ones. It showed 920 when the true count had reached 1,000, and the counter admitted requests past the quota. Neither shard had a bug, and no log recorded an error.

The fix gave up O, and it had to cover the increment as well as the read. A second read that confirms both counts is not enough by itself, because two regions can both confirm a count of 999 and both commit, which makes 1,001. The team made the increment conditional. The check reads both counts with their versions, and a two-phase commit then adds the increment only if both shards still hold those versions. Admission went from one 100ms round trip to three: one to read, one to prepare and one to commit. The counter was exact again. Two admissions that overlap cannot both pass the version check, so admissions took turns, at most about three a second, and in busy minutes the counter refused requests the quota still allowed. Giving up O bought exactness at an operating point that exists. Whether it was the best point available is a question for the frontier section below.

### HAT: The Coordination Boundary

Some operations survive a partition without harm. If US-East and EU-West briefly disagree about a shopping cart, the two versions merge and no item is lost. Two passengers who both reserve seat 14A do not merge. The next result says where the line between the two kinds falls.

<span id="prop-5"></span>

**Proposition 4** ({% term(url="https://www.vldb.org/pvldb/vol7/p181-bailis.pdf", def="Highly Available Transactions: a class of transactions that provide availability guarantees while sacrificing strict isolation") %}HAT{% end %} Coordination Boundary, Bailis et al. 2014). *Every consistency level above causal consistency requires coordination between replicas across a partition for transactions that write. No partition-available protocol can guarantee snapshot isolation or above, and causal consistency is the strongest level achievable without coordination {{ cite(ref="10", title="Bailis et al. (2014). Highly Available Transactions: Virtues and Limitations") }}.*

<details>
<summary>Proof sketch. HAT boundary (Bailis et al. 2014): why snapshot isolation cannot be provided on both sides of a partition</summary>

**Axiom:** Proposition 4: HAT Coordination Boundary (Bailis et al. 2014)

**Formal Constraint:** Snapshot isolation forbids lost updates: of two concurrent transactions that write the same item, only one may commit. Place two clients on opposite sides of a partition. Both read {% katex() %}x = 100{% end %}. One writes {% katex() %}x = 120{% end %} and the other writes {% katex() %}x = 130{% end %}. Availability requires both to commit, and after the partition heals one of the two updates is gone. Preventing that takes a message across the partition. Repeatable read and both forms of serializability also forbid lost updates, so the same schedule excludes them. {{ cite(ref="10", title="Bailis et al. (2014). Highly Available Transactions: Virtues and Limitations") }}

**Engineering Translation:** Operations that commute, such as adding to a cart, incrementing a counter or appending to a log, stay below the boundary. Operations that must see the latest global state before they write, such as debiting an exact balance or reserving a specific seat, sit above it. A product that claims both snapshot isolation and availability during a partition is wrong about one of them.

</details>

Bailis et al. sort the levels as follows:

**Achievable without coordination:** Read Committed, Monotonic Atomic View, Read-Your-Writes, Causal Consistency

**Requires coordination:** Snapshot Isolation, Repeatable Read, One-Copy Serializability, Strict Serializability

Read-your-writes and causal consistency carry a condition. They are available only to a client that keeps talking to the same replicas, which the paper calls sticky availability. A client that fails over to another region in the middle of a session can lose both.

**The rate limiter's reconciliation job.** Billing and the support dashboard needed a total that could always be read. The third fix was a background job: every 5 seconds the regions exchange their counts and publish one global view. The job had to run during a partition and had to show both counters as of a single instant. A view that current needs news from the far side of the partition. It is a recency guarantee, which CAP excludes during a partition, and so does the recency result in the HAT paper. During the first partition the job blocked.

Lowering the goal to causal consistency let it run. While the regions can talk, each sees the other's increments in order and at most one interval late. At a steady quota rate that is about 83 increments, and a burst can make it more. During a partition the view stops advancing, and its age grows for as long as the outage lasts. The dashboard now shows that age next to the total.

Increments commute, so they sit below the boundary. The quota, "the sum never exceeds 1,000", is a condition on both regions at once, so no mechanism makes the limiter exact and available, however cheaply it counts.

**Scope of the four theorems.** All of them assume that nodes fail by stopping. Nodes that send wrong or conflicting messages (Byzantine faults) shrink the region further: consensus then needs {% katex() %}3f+1{% end %} nodes to tolerate {% katex() %}f{% end %} failures where crash faults need {% katex() %}2f+1{% end %}. This series assumes crash faults. A system that depends on third-party APIs or on AI inference sits between the two, because those components can return plausible wrong answers, and it needs extra redundancy or validation at its boundary.

---

## Gray Failures and the Continuous Achievable Region

The results above treat a node as reachable or unreachable. Production failures are often neither. A network path drops 5% of its packets, a disk answers at ten times its normal latency, or a replica pauses for 1.8 seconds out of every 12. Huang et al. call these *gray failures* {{ cite(ref="12", title="Huang et al. (2017). Gray Failure: The Achilles' Heel of Cloud-Scale Systems") }}: the component degrades without crossing the threshold that would make a detector fire.

<span id="def-7"></span>

<details>
<summary>Definition 7. Gray Failure Reachability: the continuous link-reliability signal that replaces binary up/down with a probability of message delivery</summary>

**Axiom:** Definition 7: Gray Failure Reachability

**Formal Constraint:** Extend the binary network model by replacing {% katex() %}r(i,j) \in \{0,1\}{% end %} with a continuous reachability function:

{% katex(block=true) %}
r: V \times V \times \mathcal{T} \to [0,1]
{% end %}

where {% katex() %}r(i,j,t){% end %} is the probability a message from node {% katex() %}i{% end %} reaches node {% katex() %}j{% end %} during interval {% katex() %}t{% end %}, independently across attempts. {% katex() %}r = 1{% end %}: fully reliable. {% katex() %}r = 0{% end %}: classical partition. {% katex() %}r \in (0,1){% end %}: partially degraded. The achievable region under gray failure is {% katex() %}\Omega(\Sigma, \mathcal{N}(r)){% end %}, reducing to the classical region at {% katex() %}r = 1{% end %}.

**Engineering Translation:** Measure {% katex() %}r{% end %} for each pair of nodes over a window of heartbeats, and alert on its decline. Independence between attempts is the optimistic case. A pause or a saturated link delays consecutive messages together, and then an immediate retry helps less than the formula says.

</details>

<span id="prop-6"></span>

**Proposition 5** (Frontier Contraction under Partial Reachability). *Let a write need {% katex() %}k{% end %} of {% katex() %}N{% end %}, with {% katex() %}1 \le k \le N{% end %}, acknowledgments within a timeout {% katex() %}T{% end %}, and let each arrive independently with probability {% katex() %}r{% end %}. The probability that one attempt completes is*

{% katex(block=true) %}
Q(r) = \sum_{j=k}^{N} \binom{N}{j} r^j (1-r)^{N-j}
{% end %}

*and it increases strictly with {% katex() %}r{% end %}, up to {% katex() %}Q(1) = 1{% end %}. For a fixed k-of-N quorum, every operating point that promises availability above {% katex() %}Q(r){% end %} within one timeout leaves the achievable region. A point that promises {% katex() %}a_0 < 1{% end %} leaves it once {% katex() %}Q(r){% end %} falls below {% katex() %}a_0{% end %}, and the frontier as a whole shrinks for every {% katex() %}r < 1{% end %}, with no threshold at which that loss begins.*

<details>
<summary>Proof sketch. Frontier contraction (Proposition 5): how probabilistic link failure continuously shrinks the achievable region even when all nodes appear up</summary>

**Axiom:** Proposition 5: Frontier Contraction under Partial Reachability

**Formal Constraint:** The number of acknowledgments is binomial, so {% katex() %}Q(r){% end %} is its upper tail. Differentiating term by term, the sum telescopes to

{% katex(block=true) %}
Q'(r) = N \binom{N-1}{k-1}\, r^{k-1} (1-r)^{N-k} > 0 \quad \text{for } r \in (0,1)
{% end %}

A write that misses its quorum is never acknowledged, so the consistency guarantee holds and the loss falls on availability. Retrying recovers it at the cost of latency: {% katex() %}m{% end %} attempts succeed with probability {% katex() %}1 - (1 - Q)^m{% end %}, and the last of them starts after {% katex() %}(m-1)\,T{% end %}.

**Engineering Translation:** Larger quorum margins buy tolerance to bad links. A write that waits for all three of three replicas fails far more often at the same {% katex() %}r{% end %} than one that waits for three of five.

</details>

| Reachability {% katex() %}r{% end %} | 3 of 3 replicas: attempts that miss | 3 of 5 replicas: attempts that miss |
| :--- | :--- | :--- |
| 0.95 | 14.3% | 0.12% |
| 0.90 | 27.1% | 0.86% |
| 0.85 | 38.6% | 2.7% |

All the nodes in this table are up, and every health endpoint returns 200. CAP, FLP, SNOW and HAT remove fixed corners, and those corners stay where they are. What moves here is the frontier, and it moves back when {% katex() %}r{% end %} recovers. An operating point recorded on a healthy network describes a frontier that is temporarily somewhere else.

**A garbage collection storm.** One replica of a Raft group runs on a JVM that stops for 1.8 seconds every 12 seconds. Between pauses it behaves normally. About 15% of the messages sent to it arrive during a pause, so {% katex() %}r \approx 0.85{% end %} on its links. The failure detector waits 2 seconds before it declares a node dead, so a 1.8-second pause never triggers it. One day a pause lasts 2.1 seconds. If the paused node is the leader, or if a second replica pauses at the same time, the group loses its quorum contact and elects. After the election comes log reconciliation, a stretch of normal work, and the next long pause. Throughput collapses while every node is still up, and the detector sees a series of unrelated short outages where there was one condition that had lasted for hours.

### Differential Observability

A health check asks one question of each node: up or down? Seeing a gray failure takes several channels compared with one another, because what gives it away is their disagreement.

<span id="def-8"></span>

<details>
<summary>Definition 8. Differential Observability: the five-channel signal vector that detects gray failures invisible to binary health checks</summary>

**Axiom:** Definition 8: Differential Observability

**Formal Constraint:** For a node {% katex() %}i{% end %} at time {% katex() %}t{% end %}, the differential observability signal is a 5-component vector:

{% katex(block=true) %}
\mathbf{O}(i,t) = \bigl(h_i(t),\;\delta_{\mathrm{RTT}}(i,t),\;\delta_{\mathrm{lag}}(i,t),\;\delta_{\sigma\text{-hb}}(i,t),\;\delta_{\mathrm{gc}}(i,t)\bigr)
{% end %}

where {% katex() %}h_i(t) \in \{0,1\}{% end %} is the health endpoint, {% katex() %}\delta_{\mathrm{RTT}}{% end %} is the median RTT deviation from the P50 baseline over the prior hour, {% katex() %}\delta_{\mathrm{lag}}{% end %} is the replication lag delta versus the peer median, {% katex() %}\delta_{\sigma\text{-hb}}{% end %} is the heartbeat inter-arrival standard deviation over 100 samples, and {% katex() %}\delta_{\mathrm{gc}}{% end %} is the GC pause rate per minute. Each channel has its own threshold, and a node is anomalous when any channel exceeds it.

**Engineering Translation:** In the storm above, the health endpoint returns 200 throughout. Heartbeat gaps fall into two groups, the normal interval and the normal interval plus 1.8 seconds, and replication lag opens and closes every 12 seconds. A clean partition looks different: all the timing channels go silent at once.

</details>

<span id="def-9"></span>

<details>
<summary>Definition 9. Gray Failure Classification: three-state node health taxonomy (Healthy, Gray-failing, Partitioned) derived from the five-channel observability signal, enabling protocol responses calibrated to failure severity</summary>

**Axiom:** Definition 9: Gray Failure Classification

**Formal Constraint:** A node {% katex() %}i{% end %} at time {% katex() %}t{% end %} is classified by its observability signal {% katex() %}\mathbf{O}(i,t){% end %} as:

- **Healthy:** {% katex() %}\|\mathbf{O}(i,t) - \mathbf{O}_{\text{baseline}}\|_\infty < \theta{% end %}, with each channel scaled by its own threshold: all five channels are within bounds.
- **Gray-failing:** every node that is neither healthy nor partitioned. The usual case is {% katex() %}h_i(t) = 1{% end %} with at least one timing channel off its baseline by more than its threshold, so the binary health check passes while the timing signal diverges.
- **Partitioned:** {% katex() %}h_i(t) = 0{% end %} AND all timing channels are silent: the node is unreachable.

**Engineering Translation:** Gray-failing and partitioned nodes require categorically different protocol responses. Route traffic away from a gray-failing node and diagnose it. If it is the leader, transfer leadership once, deliberately. An automatic election is the right response to a partition and the wrong one to a pause storm, where it repeats with every long pause.

</details>

Gray failures are common enough in large systems to count as a normal operating condition, so the record of an operating point should include the reachability it was measured at.

---

## The Pareto Frontier as Unifying Object

The diagram collects what each theorem removes from the region around the ideal point.

{% mermaid() %}
flowchart TD
    ORIGIN["Ideal corner: l=0, c=max, a=1, t=inf<br/>excluded by all impossibility results"]:::warn
    CAP_C["CAP: no c=max with a=1 during a partition"]:::leaf
    SNOW_C["SNOW: no c=max with non-blocking one-round reads while writes continue"]:::leaf
    FLP_C["FLP: no guaranteed deterministic decision without timing bounds"]:::leaf
    HAT_C["HAT: no a=1 with c above causal"]:::leaf
    FRONTIER["Pareto frontier<br/>every gain costs something else"]:::root
    INTERIOR["Interior: l and t suboptimal<br/>free gains available"]:::ok
    FRONTIER_NEW["Expanded frontier after protocol change<br/>EPaxos: no single leader, t ceiling rises"]:::ok

    ORIGIN -->|"excluded by CAP"| CAP_C
    ORIGIN -->|"excluded by SNOW"| SNOW_C
    ORIGIN -->|"excluded by FLP"| FLP_C
    ORIGIN -->|"excluded by HAT"| HAT_C
    INTERIOR -->|"remove unnecessary coordination"| FRONTIER
    FRONTIER -->|"change architecture or protocol"| FRONTIER_NEW

    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef leaf fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef warn fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray: 4 4;
{% end %}

The shapes differ. CAP and SNOW remove combinations of extreme values. HAT is a threshold across the consistency axis. FLP removes a guarantee and depends entirely on the timing model. What the four have in common is that they act on the same region, so one map can carry them all. The lower half of the diagram shows two of the three ways a system can move on that map. The third, along the frontier, keeps the system on the frontier node.

**Toward the frontier.** A system in the interior can improve one objective while the others stay where they are. The difference between its position and the frontier is **interior waste**: coordination that buys no correctness, latency that buys no consistency, replication that buys no durability. It accumulates through defaults nobody examined, such as a replication factor chosen after one incident or an election timeout copied from a tutorial. A service that keeps five Raft replicas for user preferences, where read-your-writes would do, carries interior waste. So does one that runs a two-phase commit over a row only one session ever touches. Removing the waste costs no guarantee, so it comes before any compromise.

**Along the frontier.** Here every gain has a matching loss. Raising consistency from causal to linearizable adds latency, and lowering the replication factor reduces durability.

**Where the rate limiter sits.** After three fixes it is exact, and admitting one request takes a read round and a two-round conditional commit, about 300ms against the original 50ms. The consensus counter of the FLP section, one Raft group that applies each admission as a single conditional entry, was exact too, and it has no cross-shard read for SNOW to govern. It answers a US-East request in one quorum round, 100ms, and an EU-West request in 200ms, forwarded to the leader and back. Raft pipelines entries, so that group was never held to ten a second. The sharded design is therefore interior, and its extra 100 to 200ms is waste. What remains, 100 to 200ms against a 50ms target, is the price of exactness at this distance. Allowing a small documented overrun would bring back most of that time. Whether the trade is good depends on what an extra request costs the business, and the requirement never said.

**Expanding the frontier.** Changing the architecture from {% katex() %}\Sigma{% end %} to {% katex() %}\Sigma'{% end %} can enlarge the region itself, {% katex() %}\Omega(\Sigma', \mathcal{N}) \supsetneq \Omega(\Sigma, \mathcal{N}){% end %}. Points that no setting could reach become reachable. Four patterns account for most expansions in practice:

- *Protocol substitution* keeps the guarantee and drops a coupling constraint. Moving from Raft to EPaxos removes the single leader at the same consistency level. Moving from quorum-confirmed reads to lease reads removes a round trip per read, provided clock error is bounded.
- *Workload decomposition* gives each class of operation its own coordination path. A shop that needs linearizable payments stops charging the same latency to catalog reads once the two are separated.
- *Axis elimination* takes a class of operations out of coordination altogether. Conflict-free merge structures do this for writes that commute. The cost moves elsewhere, to merging on the read path and to collecting tombstones.
- *Infrastructure investment* changes a physical input. Lowering clock uncertainty from 7ms to 1ms shortens every commit that waits for it, and faster networking lowers the round trip under every protocol at once.

**Choosing between the last two.** If no setting of the current architecture reaches the point the product needs, the options are expansion or a changed goal, and for a point that a theorem excludes only the second works. If the point is reachable at a cost, compare the two bills over the life of the system. Expansion is cheaper when

{% katex(block=true) %}
\text{migration cost} + \Delta C_{\text{ops}} \times \text{lifetime} \;<\; \text{trade-off cost per operation} \times \text{operation rate} \times \text{lifetime}
{% end %}

where {% katex() %}\Delta C_{\text{ops}}{% end %} is the extra cost per unit of time of operating and debugging the new protocol. A faster protocol that doubles the time to diagnose an incident can lose this comparison.

### Protocols as Points on the Map

A protocol with a specific configuration is one point in the region. The set of best points across all its configurations is that protocol's frontier. The latencies below are typical ranges within one region unless stated otherwise.

<div class="illustrative">

| Protocol and mode | {% katex() %}c{% end %} | During a partition | Write latency | Position |
| :--- | :--- | :--- | :--- | :--- |
| Raft, one datacenter, three replicas | 6 within one group | The majority side keeps serving | 1–5ms: one quorum round trip | Near the frontier for {% katex() %}c = 6{% end %} |
| Spanner | 6 | The majority side keeps serving | 10–50ms across regions, commit wait included | On the frontier, with the highest latency in the table |
| CockroachDB, default | 5, plus no stale reads | The majority side keeps serving | 5–15ms when a transaction spans ranges | On the frontier. Multi-range transactions add a round |
| Cassandra, `QUORUM` reads and writes | No named level: single keys only, conflicts resolved by timestamp | The majority side keeps serving | 2–10ms: one quorum round trip | Interior if Raft's single leader is acceptable |
| Cassandra, `ONE` | 1 | Every reachable replica answers | Under 1ms: one local replica | Near the frontier for {% katex() %}c = 1{% end %} |

</div>

The `QUORUM` row waits for a majority as Raft does and gives a weaker guarantee, so for many workloads Raft dominates it. What it offers in return is the absence of a leader, so no write waits for an election. A team that does not need that property is paying for it anyway.

### Locating Your System

One experiment, the **interior diagnostic**, tells a team which of the three movements is open to it. In staging, with production-shaped load and the partition and delay tests running, reduce coordination by a single step. Drop one operation from linearizable to causal, remove one replica from a write quorum, or make one cross-region write asynchronous. Then measure throughput, latency and consistency violations for 15 minutes at production load.

- Performance improves and no violation appears: the system was probably in the interior, and the improvement looks free. A finite run cannot prove that no violation will ever appear, so keep the consistency checks running after the change.
- Violations appear: the system was on the frontier, and going further costs correctness.
- Nothing changes: coordination is not the bottleneck.

Run it in staging only. In production, the second outcome is an incident.

### When the Map Moves

The curve in the animation below is drawn for one value of {% katex() %}\beta{% end %}, the coordination cost a protocol adds for each pair of nodes. A system whose only tax is {% katex() %}\beta{% end %} reaches its highest throughput at about {% katex() %}1/\sqrt{\beta}{% end %} nodes.

<div style="margin:1.5em 0;">
<canvas id="chart-pareto-frontier-shift" aria-label="Animation showing the Pareto frontier contracting as the coherency coefficient beta increases. Shows a probabilistic degradation zone bleeding inward from the frontier." style="width:100%; aspect-ratio: 700 / 440; border:1px solid #e0e0e0; border-radius:4px; background:#fff; display:block;"></canvas>
<script>
(function(){
  const canvas = document.getElementById('chart-pareto-frontier-shift');
  const ctx = canvas.getContext('2d');
  let W, H, pw, ph;
  const L = 70, R = 40, T = 40, B = 60;
  let bMin = 0.001, bMax = 0.01, b = bMin, dir = 1;
  const px = (v) => L + v * pw;
  const py = (v) => T + (1 - v) * ph;
  const fy = (x, beta) => Math.pow(1 - x, 0.5 + beta * 200);
  function setupCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    W = rect.width; H = rect.height;
    pw = W - L - R; ph = H - T - B;
  }
  function drawAxes(){
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(px(0), py(1)); ctx.lineTo(px(0), py(0)); ctx.lineTo(px(1), py(0)); ctx.stroke();
    ctx.fillStyle = '#444'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Throughput', px(0.5), H - 8);
    ctx.save(); ctx.translate(16, py(0.5)); ctx.rotate(-Math.PI / 2);
    ctx.fillText('Consistency', 0, 0); ctx.restore();
  }
  function fillRegion(beta, color){
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(px(0), py(0));
    for(let i = 0; i <= 100; i++){ const x = i / 100; ctx.lineTo(px(x), py(fy(x, beta))); }
    ctx.lineTo(px(1), py(0)); ctx.closePath(); ctx.fill();
  }
  function drawFuzzyBand(beta, color) {
    ctx.strokeStyle = color; ctx.globalAlpha = 0.25; ctx.lineWidth = 18; ctx.beginPath();
    for(let i = 0; i <= 100; i++){
      const x = i / 100;
      let yShift = fy(x, beta) - 0.02;
      if(yShift < 0) yShift = 0;
      if(i === 0) ctx.moveTo(px(x), py(yShift)); else ctx.lineTo(px(x), py(yShift));
    }
    ctx.stroke(); ctx.globalAlpha = 1.0;
  }
  function drawCurve(beta, color, dash){
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.setLineDash(dash ? [6, 3] : []); ctx.beginPath();
    for(let i = 0; i <= 100; i++){
      const x = i / 100;
      if(i === 0) ctx.moveTo(px(x), py(fy(x, beta))); else ctx.lineTo(px(x), py(fy(x, beta)));
    }
    ctx.stroke(); ctx.setLineDash([]);
  }
  function draw(){
    ctx.clearRect(0, 0, W, H);
    fillRegion(bMin, 'rgba(39,174,96,0.12)'); fillRegion(b, 'rgba(41,128,185,0.20)');
    drawAxes();
    drawFuzzyBand(bMin, '#27ae60'); drawFuzzyBand(b, '#2980b9');
    drawCurve(bMin, '#27ae60', true); drawCurve(b, '#2980b9', false);
    ctx.fillStyle = '#c0392b'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('EXCLUDED', px(0.82), py(0.80)); ctx.fillText('(perfect corner)', px(0.82), py(0.80) + 14);
    ctx.fillStyle = '#e67e22'; ctx.font = 'italic 10px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('Probabilistic', px(0.45), py(fy(0.45, b)) + 25);
    ctx.fillText('Degradation Zone', px(0.45), py(fy(0.45, b)) + 37);
    ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#27ae60'; ctx.fillText('low \u03B2 (0.001)', px(0.06), py(fy(0.06, bMin)) - 6);
    ctx.fillStyle = '#2980b9'; ctx.fillText('\u03B2 = ' + b.toFixed(4), px(0.06), py(fy(0.06, b)) + 14);
    b += dir * 0.000015;
    if(b >= bMax){ b = bMax; dir = -1; } if(b <= bMin){ b = bMin; dir = 1; }
    requestAnimationFrame(draw);
  }
  let isRunning = false;
  if('IntersectionObserver' in window){
    new IntersectionObserver((entries, observer) => {
      if(entries[0].isIntersecting){
        observer.disconnect(); setupCanvas();
        if(!isRunning){ isRunning = true; requestAnimationFrame(draw); }
      }
    }, {threshold: 0.2}).observe(canvas);
  } else { setupCanvas(); isRunning = true; requestAnimationFrame(draw); }
  window.addEventListener('resize', () => { setupCanvas(); if(!isRunning){ draw(); } });
})();
</script>
</div>

> In the animation, the dashed green curve is the frontier at low coordination cost, {% katex() %}\beta = 0.001{% end %}, where throughput peaks at about 32 nodes. The blue curve moves as {% katex() %}\beta{% end %} rises to 0.01, where the peak is at 10 nodes, and the region under it shrinks. The soft band under each curve represents gray failure and jitter: the real edge has width. The "excluded" label marks the ideal corner, which lies outside every achievable region, and no value of {% katex() %}\beta{% end %} reaches it.

The map has one blind spot. It describes steady states and says nothing about stability. Two points on the same frontier can differ completely in what happens after a disturbance, as the two directions in the harvest section do. Besides the zone excluded by proof there is a second zone that no design aims for and systems fall into: the metastable states held in place by retries, election storms and backoff timers. Gray failure brings that zone closer, because every missed quorum adds a retry. At {% katex() %}r = 0.90{% end %} a 3-of-5 write misses on 0.86% of attempts, too few for a circuit breaker tuned to outages and enough to add steady load. The distance to that zone has to be measured separately, by pushing a staging cluster into overload and checking whether it recovers when the load goes away.

---

## Writing the Decision Down

Each of the rate limiter's failures traces back to a choice nobody had stated. "We chose eventual consistency for performance" records what was done. The following records what was decided: "During a partition both regions stop admitting requests, because the counter chose exactness over availability. The choice is reviewed when the business accepts a documented overrun or the median cross-region round trip rises by more than 50%." The second version names the theorem it lives with, says what it costs, and says when to look again.

The minimum viable ADR header for any distributed systems decision:

| Field | Content |
| :--- | :--- |
| **Theorem paid** | Which impossibility result bounds this decision ({% term(url="https://en.wikipedia.org/wiki/CAP_theorem", def="CAP Theorem: while a network partition lasts, a replicated read-write register cannot be both linearizable and available") %}CAP{% end %}, {% term(url="https://dl.acm.org/doi/10.1145/3149.214121", def="Fischer-Lynch-Paterson: the impossibility result proving no deterministic consensus protocol can guarantee termination in a purely asynchronous model") %}FLP{% end %}, SNOW, {% term(url="https://www.vldb.org/pvldb/vol7/p181-bailis.pdf", def="Highly Available Transactions: a class of transactions that provide availability guarantees while sacrificing strict isolation") %}HAT{% end %}, or combination) |
| **Exclusion zone** | Which combination of properties is out of reach, and therefore not a goal |
| **Operating point** | Specific {% katex() %}(l, c, a, t, O_{\text{protocol}}){% end %} coordinates: latency budget, consistency level, availability under partition, throughput target, and protocol operability score (failure-mode states times concurrent transitions, a dimensionless count of how much an operator must hold in mind during an incident) |
| **Revision trigger** | The specific metric threshold (a number, never a general hope) that moves this decision to "Under Review" |

A team that cannot fill in the first two rows has not yet found out what it decided.

### Pareto Ledger: Impossibility Boundaries

The ledger holds one row for each theorem the design lives with: what was given up and what would reopen the question. The last column, the **Drift Trigger**, names the measured threshold that reopens it. These are the rows for the rate limiter after its three fixes.

<div class="illustrative">

| Tax Type | Metric / Notation | Price Paid: Rate Limiter Case Study | Drift Trigger |
| :--- | :--- | :--- | :--- |
| Impossibility: CAP | Consistency or availability during a partition | Chose consistency: every commit needs a replica on the other side, so during a partition both regions stop admitting requests | The business accepts a documented overrun: reopen the choice |
| Impossibility: FLP | {% katex() %}T_{\text{election}}{% end %}, the liveness assumption | {% katex() %}T_{\text{election}} = 3{% end %}s across the Atlantic. Liveness holds while one-way delay stays below 1.5s | An election starts with no failed leader, or the P99.9 round trip passes 1.5s, half the timeout: review {% katex() %}T_{\text{election}}{% end %} |
| Impossibility: SNOW | The property dropped by read-only transactions | Admission dropped the single round: a read and a two-round conditional commit, 300ms where one round would take 100ms | Staleness becomes acceptable for the check: return to one round |
| Impossibility: HAT | The strongest level available without coordination | The reconciled total is causal: one 5-second interval old while the regions can talk, and older for as long as a partition lasts | The total is used for financial settlement: it then needs coordination |

</div>

Every row is now deliberate, and the design is still six times slower than the original target, part of it interior waste. The theorems are satisfied. What remains is a question of cost, and costs can be measured.

---

## References

1. E. Brewer. "{% term(url="https://en.wikipedia.org/wiki/CAP_theorem", def="CAP Theorem: while a network partition lasts, a replicated read-write register cannot be both linearizable and available") %}CAP{% end %} Twelve Years Later: How the 'Rules' Have Changed." *IEEE Computer*, 45(2), 2012.

2. S. Gilbert, N. Lynch. "Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services." *ACM SIGACT News*, 33(2), 2002.

3. A. Fox, E. Brewer. "Harvest, Yield, and Scalable Tolerant Systems." *HotOS VII*, 1999.

4. N. Bronson, A. Aghayev, A. Charapko, T. Zhu. "Metastable Failures in Distributed Systems." *HotOS XVIII*, 2021.

5. P. Gill, N. Jain, N. Nagappan. "Understanding Network Failures in Data Centers: Measurement, Analysis, and Implications." *SIGCOMM*, 2011.

6. D. Abadi. "Consistency Tradeoffs in Modern Distributed Database System Design." *IEEE Computer*, 45(2), 2012.

7. M. Fischer, N. Lynch, M. Paterson. "Impossibility of Distributed Consensus with One Faulty Process." *Journal of the ACM*, 32(2):374-382, 1985.

8. C. Dwork, N. Lynch, L. Stockmeyer. "Consensus in the Presence of Partial Synchrony." *Journal of the ACM*, 35(2):288-323, 1988.

9. P. Viotti, M. Vukolic. "Consistency in Non-Transactional Distributed Storage Systems." *ACM Computing Surveys*, 49(1), 2016.

10. P. Bailis, A. Davidson, A. Fekete, A. Ghodsi, J. Hellerstein, I. Stoica. "Highly Available Transactions: Virtues and Limitations." *VLDB*, 7(3), 2014.

11. H. Lu, K. Hodsdon, K. Ngo, S. Mu, W. Lloyd. "The SNOW Theorem and Latency-Optimal Read-Only Transactions." *OSDI*, 2016.

12. P. Huang, C. Guo, L. Zhou, J. R. Lorch, Y. Dang, M. Chintalapati, R. Yao. "Gray Failure: The Achilles' Heel of Cloud-Scale Systems." *HotOS XVI*, 2017.
