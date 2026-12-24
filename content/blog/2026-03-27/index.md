+++
authors = ["Yuriy Polyulya"]
title = "The Logical Tax — Consistency is a Loan You Repay in Round Trips"
description = "Every consistency guarantee is a loan taken against latency: you borrow ordering and pay back in round trips. The spectrum from strict serializability to eventual consistency is a price list denominated in round trips. Every consensus protocol sets a coherency coefficient that decides where throughput peaks. Right-sizing the loan means choosing the weakest guarantee the application requires, from the protocol that delivers it at the lowest cost the team can operate. Conflict-free merge structures move their bill from writes to reads."
date = 2026-03-27
updated = 2026-12-22
slug = "architecture-compromise-part3-logic-of-coordination"
draft = false

[taxonomies]
tags = ["distributed-systems", "trade-offs", "consistency"]
series = ["architecture-of-compromise"]

[extra]
toc = false
series_order = 3
series_title = "The Architecture of Compromise: A Geometric Framework for Pricing Distributed Trade-offs"
series_description = """<div class="series-lede">A common illusion in distributed systems design is that you get to choose whether to pay the tax, when a formal proof already decided the only real choice is which currency it's paid in.</div>A standalone thinking framework for distributed engineers. Perfect systems do not exist, and the reason is a formal proof of impossibility, whatever the engineers' skill. This series turns that formal result into a practical instrument: the achievable region that defines what is possible, the Pareto frontier where genuine trade-offs live, and a decision framework for choosing your operating point deliberately."""
katex = true
+++

## The Logical Taxes

The rate limiter from [The Impossibility Tax](@/blog/2026-03-14/index.md) is finally exact, and it is slow. It enforces 1,000 requests per minute across US-East and EU-West. Admitting one request takes three round trips between the regions, one to read both counts and two to commit the increment only if neither count has changed: 300ms, against a target of 50ms. The network is healthy, the hardware is idle, and no amount of tuning helps, because the time is spent on agreement.

Consistency is a loan taken against latency. The guarantee is the principal, and the interest is a number of round trips paid on every operation, whether or not that operation needed the guarantee. A team that borrows more consistency than the application requires pays interest on nothing. A team that borrows less gets its bill later, as stale reads that carry no warning or as two regions that disagree about the same account.

This post writes out the price list. Its unit is {% katex() %}L{% end %}, the P99 round-trip time between the nodes that have to agree: 1–5ms inside a datacenter, and 100ms between the rate limiter's two regions. Three taxes follow from the choice of what "agreement" means:

| Logical tax | What you pay | What it decides |
| :--- | :--- | :--- |
| **Consistency** | Round trips per operation, or metadata per message | The latency floor, in multiples of {% katex() %}L{% end %} |
| **Consensus protocol** | Coordination per pair of nodes, {% katex() %}\beta{% end %} | The node count {% katex() %}N_{\max}{% end %} where throughput peaks |
| **Cognitive load** | States an engineer has to tell apart during an incident, {% katex() %}O_{\text{protocol}}{% end %} | Which protocols the team can operate |

[The Physics Tax](@/blog/2026-03-20/index.md) measured the cost of coordination as one number from a load test. Part of that number belongs to the hardware, and part belongs to the protocol. This post is about the second part, which a design can change.

<details>
<summary>Cross-series numbering reference: Definitions and Propositions from prior posts</summary>

The series numbers its definitions and propositions continuously. Definitions 1–9 and Propositions 1–5 are in [The Impossibility Tax](@/blog/2026-03-14/index.md). Definitions 10–13 and Propositions 6 and 7 are in [The Physics Tax](@/blog/2026-03-20/index.md). This post adds Definitions 14–16 and Propositions 8 and 8a.

</details>

---

## The Consistency Tax: What Each Level Costs

<span id="def-14"></span>

<details>
<summary>Definition 14. Consistency Tax Function: the pair of added write latency and metadata overhead at each consistency level, relative to eventual consistency as baseline</summary>

**Axiom:** Definition 14: Consistency Tax Function

**Formal Constraint:** For a consistency level {% katex() %}\ell{% end %} in the Viotti-Vukolic partial order, the consistency tax at level {% katex() %}\ell{% end %} is the pair {% katex() %}(\Delta T_{\text{write}}(\ell),\; \Delta M(\ell)){% end %} where {% katex() %}\Delta T_{\text{write}}{% end %} is the added write latency and {% katex() %}\Delta M{% end %} is the added per-message metadata overhead, both relative to eventual consistency as baseline {% katex() %}(0, 0){% end %}:

{% katex(block=true) %}
\tau(\ell) = \bigl(\Delta T_{\text{write}}(\ell),\; \Delta M(\ell)\bigr), \qquad \tau(\text{eventual}) = (0, 0)
{% end %}

**Engineering Translation:** Each level has a price in round trips, in bytes, or in both, and a load test can measure either one. Record the pair in the system's birth certificate (the record of what was measured at commissioning, and under which assumptions). The assumptions, each listed with the value it held at commissioning, are the system's **Assumed Constraints**.

</details>

The levels are the six of {% term(url="@/blog/2026-03-14/index.md#def-6", def="Position in the formal partial order from strict serializability to eventual consistency, where each step down trades a coordination round for reduced latency or metadata overhead") %}Definition 6{% end %} in [The Impossibility Tax](@/blog/2026-03-14/index.md), with strict serializability split by the number of shards and sequential consistency added for single objects. The price changes character at one point on that scale.

<span id="prop-10"></span>

**Proposition 8** (Consistency Ordering). *Snapshot isolation, the serializable levels and linearizability each exclude any implementation in which every replica commits writes without a synchronous exchange with other replicas. Causal consistency and the levels below it can be implemented with every write committed locally, and their cost appears as metadata and deferred work.*

<details>
<summary>Proof sketch. Consistency ordering (Viotti-Vukolic 2016): why the price switches from round trips to metadata at the causal level</summary>

**Axiom:** Proposition 8: Consistency Ordering

**Formal Constraint:** Suppose a protocol provides snapshot isolation or a stronger transactional level, and every replica commits writes without waiting for any other replica. During a partition it would still commit on both sides, because it waits for nobody. It would then be available under partition at a level the {% term(url="https://www.vldb.org/pvldb/vol7/p181-bailis.pdf", def="Highly Available Transactions: a class of transactions that provide availability guarantees while sacrificing strict isolation") %}HAT{% end %} result excludes {{ cite(ref="1", title="Bailis et al. (2014). Highly Available Transactions: Virtues and Limitations") }}. For linearizability, CAP excludes the same behavior. The argument concerns every replica. A primary-copy design commits some writes locally, at the replica that owns the key, and the side of a partition without the owner refuses them, so not every replica commits without waiting. For causal consistency and below, a construction is enough. A replica commits locally, sends the write with a record of what it depends on, and the receiver holds the write until those dependencies have arrived. Sequential consistency sits outside this order: a write can return at once if every read waits out the network delay instead {{ cite(ref="2", title="Attiya & Welch (1994). Sequential Consistency versus Linearizability") }}. Viotti and Vukolic {{ cite(ref="3", title="Viotti & Vukolic (2016). Consistency in Non-Transactional Distributed Storage Systems") }} catalog the non-transactional levels, and Bailis et al. the transactional ones.

**Engineering Translation:** Above the line, some writes always wait for another replica. The lever is how many operations sit above it.

</details>

The table prices each level. Four mechanisms appear in it. *Optimistic conflict checking* runs a transaction without locks and validates at commit that nothing it read has changed. *Pessimistic locking* takes the locks first and has to detect deadlocks. *Versioned snapshots* give each reader a fixed past state, so reads never block writes. *Conflict-free merge* uses data types whose replicas can be merged in any order with the same result.

<style>
#tbl_consistency_tax + table th:first-of-type { width: 22%; }
#tbl_consistency_tax + table th:nth-of-type(2) { width: 20%; }
#tbl_consistency_tax + table th:nth-of-type(3) { width: 25%; }
#tbl_consistency_tax + table th:nth-of-type(4) { width: 33%; }
</style>
<div id="tbl_consistency_tax"></div>

| Level | Round trips per write | Round trips per read | Metadata, and what goes wrong first |
| :--- | :--- | :--- | :--- |
| Strict serializability, one shard | 1 | 1, or 0 with a lease | None. Stops during a partition on the minority side |
| Strict serializability, across shards | 3 layered, 2 when the prepare is folded into replication, plus a clock wait | 1. A read at a past timestamp costs 0 and is serializable but stale | A commit timestamp. Blocks if the coordinator fails |
| Serializability | 1 on one shard. Across shards 3 layered, 2 folded, 1 with parallel commits | 0 from a snapshot, validated at commit | Versions per transaction. Aborts or deadlocks under contention |
| Snapshot isolation | 1 | 0 | Version stamps per object. Write skew |
| Sequential consistency (single object) | 1 to the leader's quorum | 0 from a replica that has caught up with the session's last write | A session token. Reads can lag behind real time |
| Causal consistency | 0 | 0 | One counter per replica that accepts writes. Delivery waits for missing dependencies |
| Read-your-writes | 0 | 0 while the session stays on its replica | A session token. Breaks on failover |
| Eventual consistency | 0 | 0, plus merge work | Deletion markers. Reads slow down as replicas diverge |

The numbers are floors, in units of {% katex() %}L{% end %}. Replica placement decides which {% katex() %}L{% end %} applies. Five replicas split three and two keep a majority in one region and commit at local speed. Five split two, two and one across three regions have no local majority, so every write waits for another region.

The order of the levels, and what each step down gives up:

{% mermaid() %}
flowchart TD
    subgraph COORDINATED["Requires coordination"]
        STRICT["Strict Serializability<br/>+1 RTT quorum per shard<br/>+2PC phases cross-shard"]:::branch
        SERIAL["Serializability<br/>optimistic: conflict check at commit<br/>pessimistic: lock acquisition"]:::branch
        SNAP["Snapshot Isolation<br/>version stamps, write-write conflicts abort"]:::branch
        SEQ["Sequential Consistency<br/>single-leader total order, stale reads OK"]:::branch
    end
    subgraph HAT["Coordination-free: HAT-compatible"]
        CAUSAL["Causal Consistency<br/>vector clock per msg<br/>+8KB naive, 24-40 bytes compact<br/>(compact degrades to naive in active-active)"]:::leaf
        RYW["Read-Your-Writes<br/>session token routing"]:::leaf
        EVENTUAL["Eventual Consistency<br/>conflict-free merge, tombstone growth"]:::leaf
    end

    STRICT -->|"drop real-time bound"| SERIAL
    SERIAL -->|"allow write skew, versioned"| SNAP
    SNAP -->|"drop snapshot, single leader"| SEQ
    SEQ -->|"drop total order: HAT boundary"| CAUSAL
    CAUSAL -->|"drop cross-session order"| RYW
    RYW -->|"drop session guarantee, merge-based"| EVENTUAL

    classDef branch fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef leaf fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
{% end %}

### Crossing Shards

A transaction that writes to several shards has to commit on all of them or on none. Two-phase commit ({% term(url="https://en.wikipedia.org/wiki/Two-phase_commit_protocol", def="Two-Phase Commit: a distributed atomic commitment protocol requiring a prepare phase followed by a commit or abort phase") %}2PC{% end %}) does that in two rounds: prepare, then commit. When each round is layered on a replicated log, the client waits for the write's quorum round and for both phases, three round trips in sequence, {% katex() %}3L{% end %}. Databases shorten this by folding the phases into replication. Sending the prepare message together with the replicated write brings the total to about {% katex() %}2L{% end %}. CockroachDB's parallel commits reach one round of consensus for its serializable transactions, by writing the transaction record at the same time as the data {{ cite(ref="4", title="Taft et al. (2020). CockroachDB: The Resilient Geo-Distributed SQL Database") }}. Strict serializability also needs real-time order across shards, which is what Spanner's clock wait adds. The rest of this post uses {% katex() %}3L{% end %} as the conservative planning number.

Two-phase commit also adds a failure mode. If the coordinator fails between the phases, the participants hold their locks until it comes back. Replicating the coordinator's decision, as these databases do, shrinks that window to the time a failover takes.

Deterministic databases such as Calvin {{ cite(ref="5", title="Thomson et al. (2012). Calvin: Fast Distributed Transactions for Partitioned Database Systems") }} take a different route. They agree on the order of the transactions first, as a batch, and then every shard executes the same batch in the same order. The commit phases disappear, and one round to fix the order takes their place. The method needs to know what each transaction will read and write before it runs. A transaction that reads a value, decides, and then writes has to be split or sent down the ordinary path.

### When Writers Collide

The price list assumes that writers rarely meet. Under optimistic checking, a transaction that loses a conflict retries, and each retry pays the full price again. If an attempt collides with probability {% katex() %}p_c{% end %}, the expected latency is

{% katex(block=true) %}
L_{\text{effective}} = \frac{L_{\text{quoted}}}{1 - p_c}
{% end %}

At 2% collisions the correction is invisible. At 90%, which one popular product key can reach during a sale, a write takes ten times its quoted latency, and the queue of retries produces more collisions. Averages over an operation class hide this, so measure {% katex() %}p_c{% end %} for the hottest keys. A staging run settles the limit: drive a single key with 1 to 50 concurrent writers from an open-loop load generator, and record the concurrency at which aborts pass 10–15%, the write concentration the level can carry on this storage.

### The Levels Below the Line

**Causal consistency** promises that anyone who sees a reply also sees the comment it answers. Its metadata depends on how many replicas accept writes. One counter for each of 1,000 nodes is 8KB on every message. Practical systems count something smaller. Cure {{ cite(ref="6", title="Akkoorath et al. (2016). Cure: Strong Semantics Meets High Availability and Low Latency") }} keeps one entry per datacenter, and Saturn {{ cite(ref="7", title="Bravo, Rodrigues & Van Roy (2017). Saturn: A Distributed Metadata Service for Causal Consistency") }} passes labels of constant size along a tree of datacenters. With three to five entries of 8 bytes, the cost is 24–40 bytes. It grows back toward the naive figure only if many nodes accept writes for the same data.

**Read-your-writes** costs nothing while the client's session stays on one replica. A failed health check, a rolling deployment or a region failover moves it to another, which may not have the session's writes yet. The session then needs one of three remedies: a quorum read on the new replica (which helps only if writes also went to a quorum), a wait until replication catches up, or a token that says which writes the session has seen. Without one, every failover turns the guarantee off without reporting an error.

**Sequential consistency** sits just above the line. All replicas agree on one order, and a read may still return a value that was overwritten a moment ago. A protocol that assumes "I wrote it, so another process can read it now" needs linearizability.

**A worked bill for checkout.** A checkout service handles 100,000 payments and 100,000 catalog reads per second, on an order shard and an inventory shard. A payment debits the cart, reserves stock and creates the order, so it needs strict serializability across both shards. Catalog reads need only causal consistency.

{% mermaid() %}
flowchart TD
    CHECKOUT["Checkout service<br/>200K ops/sec, 1000 nodes, 2 shards"]:::root
    PAY["Payment writes: 100K/sec<br/>requires cross-shard strict serializability"]:::branch
    CAT["Catalog reads: 100K/sec<br/>requires causal consistency"]:::branch
    PAY_COST["Cost: strict serial<br/>2 parallel Raft quorum writes + 2 2PC phases<br/>3-7.5ms latency, 300-750 blocked threads"]:::work
    CAT_COST["Cost: causal<br/>0 extra RTTs<br/>800 MB/sec with a counter per node<br/>4 MB/sec with a 40-byte compact vector"]:::work
    BILL["Total consistency bill<br/>write: 3-7.5ms per txn with this data layout<br/>read: 4-800 MB/sec, set by the clock format"]:::entry

    CHECKOUT --> PAY
    CHECKOUT --> CAT
    PAY --> PAY_COST
    CAT --> CAT_COST
    PAY_COST --> BILL
    CAT_COST --> BILL

    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef branch fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef work fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef entry fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
{% end %}

At {% katex() %}L{% end %} = 1 to 2.5ms inside one datacenter, a payment takes 3 to 7.5ms, and 300 to 750 transactions are in flight at any moment, each holding a thread or a connection while it waits. The catalog side pays in bandwidth: 800MB per second with a counter per node, and about 4MB per second with a compact vector of 40 bytes. Reserving stock in a separate step, after the order commits on its own shard, removes two of the payment's three round trips. That changes where the data lives, and it is usually the cheapest of the available improvements.

### The Read-Path Merge Tax

<span id="def-read-path-merge-tax"></span>

Conflict-free merge structures ({% term(url="https://crdt.tech", def="Conflict-free merge data structure: replicated and merged without coordination, guaranteeing eventual consistency") %}conflict-free merge{% end %}) {{ cite(ref="8", title="Shapiro et al. (2011). Conflict-free Replicated Data Types") }} make writes free of coordination. Two regions that each add items to a cart during a partition can merge the carts afterwards in either order. The work that the writes skipped is still there, and it moves to the reads and to the background. A deletion shows why. Merging can only add information, so removing the bread from the cart has to be recorded as a marker, and the marker has to travel with every synchronization until all replicas have seen it. Libraries such as Automerge {{ cite(ref="9", title="Kleppmann & Beresford (2017). A Conflict-Free Replicated JSON Datatype") }} and Yjs {{ cite(ref="10", title="Nicolaescu and 3 coauthors (2016). Near Real-Time Peer-to-Peer Shared Editing on Extensible Data Types") }} store these markers compactly, and workloads with many deletions still need scheduled compaction.

<details>
<summary>Formal definition. Read-Path Merge Tax: the throughput fraction consumed by conflict resolution on every read in conflict-free merge eventual consistency</summary>

**Axiom:** Formal Definition: Read-Path Merge Tax

**Formal Constraint:** For a conflict-free merge deployment, the read-path merge tax is the pair {% katex() %}(\Delta T_{\text{merge}},\; \Delta X_{\text{GC}}){% end %} extending the logical tax vector. The merge complexity depends on whether the conflict sets are sorted:

{% katex(block=true) %}
\Delta T_{\text{merge}}(d,\, K_{\text{scan}}) \;=\;
\begin{cases}
O\!\left(K_{\text{scan}} \log d\right) & \text{ordered merge: sorted conflict sets, LSM k-way} \\
O\!\left(d \cdot K_{\text{scan}}\right) & \text{metadata reconciliation scan: unsorted conflict metadata}
\end{cases}
{% end %}

where {% katex() %}d{% end %} is the divergence depth, the number of update sets written since the replicas last agreed, and {% katex() %}K_{\text{scan}}{% end %} is the number of entries the read examines in its key range: live entries plus deletion markers. Storage engines that keep sorted runs merge them with a heap and pay the first form. Implementations that compare every update set with every entry pay the second. {% katex() %}\Delta X_{\text{GC}}{% end %} is the background throughput spent on synchronization and on compacting markers, a share that grows with divergence. Protocols that pay on the write path avoid the merge, though their storage engines still collect old versions.

**Engineering Translation:** A 60-second partition at 50 writes and 5 deletions per second leaves {% katex() %}d = 3{,}000{% end %} update sets and 300 deletion markers. A read that meets all 300 markers costs about {% katex() %}300 \times \log_2 3{,}000 \approx 3{,}500{% end %} operations in the ordered form and {% katex() %}3{,}000 \times 300 = 900{,}000{% end %} in the unordered one.

</details>

**The metastable read cliff.** The unordered form has a second consequence. The first reads after the partition heals take longer than their timeout. The clients retry, and each retry starts the same merge again. The cluster is now doing its most expensive work under its heaviest load, and the backlog that makes reads slow never drains. The state diagram shows the loop, and the animation below it plots the queue.

{% mermaid() %}
graph TD
    HEAL["Partition heals<br/>d = 3000, K_scan = 300"]:::warn
    MERGE["First post-partition read<br/>O(d * K_scan) = 900k ops"]:::warn
    TO["TIMEOUT<br/>backlog not drained"]:::cliff
    RETRY["Retry re-enters cluster<br/>full merge re-triggered"]:::cliff
    DRAIN["Backlog drains<br/>stable fixed point"]:::ok

    HEAL --> MERGE
    MERGE -->|"exceeds timeout budget"| TO
    TO -->|"client retry fires"| RETRY
    RETRY -.->|"loop gain above 1<br/>lambda_retry grows, mu_drain fixed"| TO
    RETRY -->|"rate-limit retries<br/>lambda_retry below mu_drain"| DRAIN

    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef warn fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef cliff fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray: 4 4
{% end %}

<div style="margin:1.5em 0;">
<canvas id="chart-metastable-cliff" aria-label="Animated chart showing merge queue depth over time during a metastable read cliff. The queue spikes when the partition heals and the first read fires. It appears to recover across four retry cycles, then retry wave 5 flips loop gain above 1 and the queue diverges. A dashed green recovery curve shows the alternative outcome when retries are rate-limited at the cliff point." style="width:100%; aspect-ratio:700/440; border:1px solid #e0e0e0; border-radius:4px; background:#fff; display:block;"></canvas>
<script>
(function(){
  const canvas = document.getElementById('chart-metastable-cliff');
  const ctx = canvas.getContext('2d');
  let W, H, pw, ph, frame = 0;
  const L = 80, R = 80, T = 40, B = 68;
  const totalFrames = 150;
  const SIM = 170, T_OPEN = 25, T_HEAL = 80;
  const mu = 12, spike = 200, ri = 10, rb = 28;
  const T_CLIFF = T_HEAL + 5 * ri;
  const maxQ = 420;
  const qC = new Array(SIM).fill(0);
  let _q = 0, _rc = 0;
  for (let t = 0; t < SIM; t++) {
    if (t < T_HEAL) { _q = 0; }
    else if (t === T_HEAL) { _q = spike; }
    else { _q = Math.max(0, _q - mu); if ((t - T_HEAL) % ri === 0) { _rc++; _q += _rc * rb; } }
    qC[t] = Math.min(_q, maxQ);
  }
  const qR = new Array(SIM).fill(0);
  let _q2 = 0, _rc2 = 0;
  for (let t = 0; t < SIM; t++) {
    if (t < T_HEAL) { _q2 = 0; }
    else if (t === T_HEAL) { _q2 = spike; }
    else {
      _q2 = Math.max(0, _q2 - mu);
      if ((t - T_HEAL) % ri === 0) {
        if (t < T_CLIFF) { _rc2++; _q2 += _rc2 * rb; } else { _q2 += rb; }
      }
    }
    qR[t] = Math.max(0, _q2);
  }
  const px = t => L + (t / (SIM - 1)) * pw;
  const py = v => T + (1 - v / maxQ) * ph;
  function setupCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    W = rect.width; H = rect.height;
    pw = W - L - R; ph = H - T - B;
  }
  function drawAxes() {
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(px(0), T); ctx.lineTo(px(0), py(0)); ctx.lineTo(px(SIM-1), py(0)); ctx.stroke();
    ctx.fillStyle = '#444'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
    ctx.save(); ctx.translate(18, T + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('merge queue depth Q(t)', 0, 0); ctx.restore();
    ctx.fillText('time', L + pw / 2, H - 10);
    ctx.font = '11px sans-serif'; ctx.textAlign = 'right';
    for (let v = 0; v <= maxQ; v += 100) {
      const y = py(v);
      ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(px(0), y); ctx.lineTo(px(0) - 5, y); ctx.stroke();
      ctx.fillStyle = '#444'; ctx.fillText(v, px(0) - 7, y + 4);
    }
    const dc = mu * ri;
    ctx.setLineDash([5, 4]); ctx.strokeStyle = '#27ae60'; ctx.lineWidth = 1.2; ctx.beginPath();
    ctx.moveTo(px(0), py(dc)); ctx.lineTo(px(SIM - 1), py(dc)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#27ae60'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('mu * dt = ' + dc + '  (drain per cycle)', px(T_OPEN) + 4, py(dc) - 4);
    const phases = [
      { t: T_OPEN,  color: '#bbb',     top: 'partition', bot: 'opens' },
      { t: T_HEAL,  color: '#ca8a04',  top: 'partition heals', bot: 'merge fires' },
      { t: T_CLIFF, color: '#b71c1c',  top: 'CLIFF', bot: 'lambda > mu' }
    ];
    phases.forEach(p => {
      ctx.setLineDash([4, 4]); ctx.strokeStyle = p.color; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(px(p.t), T); ctx.lineTo(px(p.t), py(0)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = p.color; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(p.top, px(p.t), py(0) + 14);
      ctx.fillText(p.bot, px(p.t), py(0) + 26);
    });
  }
  function seg(arr, a, b, color, lw, dashed) {
    if (a >= b) return;
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
    ctx.moveTo(px(a), py(arr[a]));
    for (let t = a + 1; t <= b; t++) ctx.lineTo(px(t), py(arr[t]));
    ctx.stroke();
    if (dashed) ctx.setLineDash([]);
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawAxes();
    const progress = Math.min(frame / totalFrames, 1);
    const ease = progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress;
    const ds = Math.min(Math.floor(ease * (SIM - 1)), SIM - 1);
    seg(qC, 0, Math.min(ds, T_OPEN),  '#27ae60', 2.5, false);
    seg(qC, T_OPEN, Math.min(ds, T_CLIFF), '#ca8a04', 2.5, false);
    if (ds > T_CLIFF) seg(qC, T_CLIFF, ds, '#c0392b', 2.5, false);
    if (ds > T_CLIFF) seg(qR, T_CLIFF, ds, '#27ae60', 1.5, true);
    if (ds >= T_HEAL + 2) {
      ctx.fillStyle = '#ca8a04'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('900k ops', px(T_HEAL) - 4, py(spike) - 7);
    }
    if (ds >= T_CLIFF + 18) {
      ctx.fillStyle = '#c0392b'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('loop gain > 1', px(T_CLIFF + 4), py(qC[Math.min(T_CLIFF + 18, SIM-1)]) - 10);
    }
    if (ds >= T_CLIFF + 28) {
      ctx.fillStyle = '#27ae60'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('rate-limited: drains', px(T_CLIFF + 4), py(qR[Math.min(T_CLIFF + 28, SIM-1)]) + 14);
    }
    if (frame < totalFrames) { frame++; requestAnimationFrame(draw); }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries, observer) => {
      if (entries[0].isIntersecting) { observer.disconnect(); setupCanvas(); requestAnimationFrame(draw); }
    }, { threshold: 0.2 }).observe(canvas);
  } else { setupCanvas(); requestAnimationFrame(draw); }
  window.addEventListener('resize', () => { if (frame >= totalFrames) { setupCanvas(); draw(); } });
})();
</script>
</div>

Two measures keep the system out of the loop, and both reintroduce some coordination. The first caps the divergence: after a set time without contact, writes become synchronous again, or stop. The second repairs replicas during reads, which adds a round trip to each of them. A conflict-free design therefore decides *when* to pay for coordination. It can be on each write, or during recovery.

**Leaving the loop.** Once retries sustain the overload, adding capacity does not end it quickly, and the incoming reads have to fall below what the cluster can merge:

{% katex(block=true) %}
R(t) < T_{\text{rec}}(d,\, K_{\text{scan}})
{% end %}

where {% katex() %}R(t){% end %} is the rate of incoming reads, retries included, and {% katex() %}T_{\text{rec}}{% end %} is the rate at which reads can be completed at the current divergence. The controlled way to get there is to reject a fraction of the reads at the edge:

{% katex(block=true) %}
p_{\text{shed}} = \max\left(0,\; 1 - \frac{T_{\text{rec}}(d,\, K_{\text{scan}})}{R(t)} \cdot \lambda_{\text{safety}}\right)
{% end %}

with {% katex() %}\lambda_{\text{safety}} = 0.7{% end %} as a margin. The maximum keeps the rate at zero when the replica already keeps up, so no reads are shed. Four details decide whether it works:

- Start shedding when read P99 has stayed above the timeout for several windows *and* the merge queue keeps growing. A queue that shrinks between retries is an ordinary spike.
- Shed new reads and retries alike. Retries are most of the load in this state, so exempting them leaves the loop closed.
- Never shed read repair. It is the work that ends the incident.
- Answer rejected reads at once with a `503` and a `Retry-After` header. A connection that hangs until it times out comes back immediately.

Shedding can stop when a single read fits its timeout again. Markers and update sets both accumulate with the length of the partition, so the unordered merge cost grows as {% katex() %}c_{\text{merge}}\, d^2{% end %}, where {% katex() %}c_{\text{merge}}{% end %} is the cost of one merge step times the ratio of markers to update sets. For a read timeout {% katex() %}T_{\text{timeout}}{% end %} the threshold is {% katex() %}d_{\text{safe}} = \sqrt{T_{\text{timeout}} / c_{\text{merge}}}{% end %}.

<span id="prop-10a"></span>

<details>
<summary>Proposition 8a. Metastable Recovery Stability: load shedding drives R(t) below T_rec, establishing the stability condition for cluster exit from M</summary>

**Axiom:** Proposition 8a: Metastable Recovery Stability

**Formal Constraint:** Let {% katex() %}\mathcal{M}{% end %} be the state in which retries sustain the overload, and let {% katex() %}p_{\max} < 1{% end %} be the largest fraction of reads the service may reject within its availability budget. Shedding alone takes the cluster out of {% katex() %}\mathcal{M}{% end %} if some {% katex() %}p_{\text{shed}} \in [0, p_{\max}]{% end %} satisfies

{% katex(block=true) %}
(1 - p_{\text{shed}}) \cdot R_0 < T_{\text{rec}}(d_0,\, K_{\text{scan},0})
{% end %}

where {% katex() %}R_0{% end %} is the read rate at the onset and {% katex() %}(d_0, K_{\text{scan},0}){% end %} describe the divergence at that moment. Completed merges lower {% katex() %}d{% end %}, a lower {% katex() %}d{% end %} makes every following merge cheaper, and so {% katex() %}T_{\text{rec}}{% end %} only rises from its starting value. A condition that holds at the onset keeps holding until the backlog is gone. If even {% katex() %}p_{\max}{% end %} does not satisfy it, shedding cannot end the incident, and the writes have to become synchronous to stop {% katex() %}d{% end %} from growing.

**Engineering Translation:** Measure {% katex() %}T_{\text{rec}}{% end %} in staging at a realistic divergence depth. A service that may reject at most 77% of its reads survives an overload of {% katex() %}1 / (1 - 0.77) \approx 4.3{% end %} times {% katex() %}T_{\text{rec}}{% end %}, and about 3 times with the safety margin. If a plausible partition produces more than that, cap the divergence earlier.

</details>

### Linearizable Reads

A linearizable read has to return every write that completed before the read began. A single replica cannot promise that. A write may have committed on a quorum that does not include it, and it has no way to know. The replica has to hear from enough others to rule that out, or it has to rely on a promise made earlier. Raft {{ cite(ref="11", title="Ongaro & Ousterhout (2014). In Search of an Understandable Consensus Algorithm (Raft)") }} offers three ways to serve a read without adding an entry to the log:

{% mermaid() %}
flowchart TD
    subgraph RI["ReadIndex: 1 RTT per batch, always linearizable"]
        RI1["Client read arrives at leader"]:::entry
        RI2["Leader records commit index R_idx"]:::work
        RI3["Leader sends heartbeat to majority"]:::work
        RI4["Majority ACK: still the leader"]:::ok
        RI5["Leader serves read at R_idx"]:::work
        RI1 --> RI2 --> RI3 --> RI4 --> RI5
    end
    subgraph LR_["Lease read: 0 RTT, linearizable if clocks bounded"]
        LR1["Client read arrives at leader"]:::entry
        LR2{"now less than t0 + T_lease?"}:::decide
        LR3["Leader serves read, no network"]:::ok
        LR4["Lease renewal via write heartbeat"]:::work
        LR1 --> LR2 --> LR3
        LR4 -.->|"amortized"| LR2
    end
    subgraph FR["Follower stale read: 0 RTT, sequential or causal"]
        FR1["Client read arrives at follower"]:::entry
        FR2["Follower serves from local state<br/>stale by up to replication lag"]:::warn
        FR1 --> FR2
    end

    classDef entry fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef decide fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef work fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef warn fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray: 4 4;
{% end %}

| Method | Cost in {% katex() %}L{% end %} | Linearizable? | Throughput limit | Condition |
| :--- | :--- | :--- | :--- | :--- |
| Log append | 1 per read | Yes | The log, shared with writes | None. Every read takes a log slot |
| ReadIndex | 1 per batch | Yes | The leader | The leader has committed an entry in its own term |
| Lease read | 0 | Yes, if clocks hold | The leader's CPU | Clock error stays below the lease margin |
| Follower read | 0 | No. Sequential only with a session token that the replica waits on | All replicas | Readers accept data up to the replication lag old |

ReadIndex confirms with a heartbeat round that the leader is still the leader, and then serves every read that arrived in the meantime. At 10,000 reads per second and {% katex() %}L = 1{% end %}ms, one round serves about ten of them.

A lease read skips the round because no other leader can be elected before the lease ends. Its window must satisfy {% katex() %}T_{\text{lease}} \leq T_{\text{election}} - \delta_{\text{clock}}{% end %}. With a 300ms election timeout and clocks that may disagree by 250ms, the safe lease is 50ms. A team that sets the lease equal to the timeout has built a system in which an old leader can answer with stale data while a new one accepts writes. In a Raft system, this is where a clock error can break a guarantee.

### What a Clock Bound Buys

Systems that order transactions by timestamp depend on a bound on clock error, and they differ in who pays for it.

- **TrueTime** (Spanner {{ cite(ref="12", title="Corbett et al. (2013). Spanner: Google's Globally-Distributed Database") }}) gives each reading as an interval of half-width {% katex() %}\epsilon{% end %}. A commit takes its timestamp at the top of the interval and becomes visible only after the bottom has passed it, a wait of about {% katex() %}2\epsilon{% end %}. The 2013 paper reported {% katex() %}\epsilon{% end %} between about 1 and 7ms. Much of the wait overlaps with replication. Writes pay.
- **Hybrid logical clocks** (CockroachDB {{ cite(ref="13", title="Kulkarni et al. (2014). Logical Physical Clocks and Consistent Snapshots in Globally Distributed Databases") }}) need no special hardware and no wait at commit. A read that finds a value stamped inside the maximum clock offset, 500ms by default, cannot tell whether the value is from its past or its future, and it restarts with a later timestamp. Reads of recently written keys pay.
- **NTP alone** usually keeps servers within tens of milliseconds and guarantees nothing. A service that orders events by local timestamps will eventually log an effect before its cause.

{% mermaid() %}
flowchart TD
    NTP_NODE["NTP alone<br/>no guaranteed bound on drift<br/>not a causal ordering mechanism"]:::warn
    DRIFT["Drift: Server B lags 500ms behind A<br/>A writes at t=1,000ms by its clock<br/>B reads 100ms later, at t=600ms by its clock<br/>causal order violated"]:::warn
    ILLUSION["Out-of-order events in logs<br/>B appears before A<br/>no error thrown: silent failure"]:::warn
    HLC_FIX["Fix: HLC (CockroachDB, YugabyteDB)<br/>max_offset=500ms, restarts on hot reads<br/>restarts rise with contention"]:::ok
    TT_FIX["Fix: TrueTime (Spanner)<br/>epsilon=1-7ms, GPS + atomic clocks<br/>commit-wait blocks write for about 2 epsilon"]:::ok

    NTP_NODE -->|"allows drift-induced reordering"| DRIFT
    DRIFT --> ILLUSION
    ILLUSION -.->|"replace NTP with"| HLC_FIX
    ILLUSION -.->|"replace NTP with"| TT_FIX

    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef warn fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray: 4 4;
{% end %}

The bound is a purchasable input. In the worst case, when the wait does not overlap with replication, a write costs {% katex() %}L + 2\epsilon{% end %}. A 10ms write target with a 5ms quorum round leaves 5ms for the wait, so {% katex() %}\epsilon{% end %} can be at most 2.5ms. A 7ms uncertainty, a 14ms wait, makes external consistency unreachable at that target, and 1ms, for 7ms in total, fits. Better clocks enlarge the achievable region in the same way as a better protocol.

### The Latency Budget

Consistency and latency targets are often written by different people. Three numbers show whether they are compatible: the round trip {% katex() %}L{% end %}, the write target {% katex() %}W{% end %} and the read target {% katex() %}R{% end %}.

{% katex(block=true) %}
\text{Max write consistency} = \begin{cases}
\text{Strict Serial (cross-shard)} & \text{if } W \geq 3L \\
\text{Strict Serial (single-shard) or Snap. Iso.} & \text{if } L \leq W < 3L \\
\text{Causal or Eventual} & \text{if } W < L
\end{cases}
{% end %}

{% katex(block=true) %}
\text{Max read consistency} = \begin{cases}
\text{Linearizable (ReadIndex)} & \text{if } R \geq L \\
\text{Linearizable (Lease, clock-bounded)} & \text{if } R < L \text{ and } \delta_{\text{clock}} < T_{\text{election}} - T_{\text{lease}} \\
\text{Sequential or Causal (follower)} & \text{otherwise}
\end{cases}
{% end %}

For databases that fold two-phase commit into replication, the cross-shard line moves to {% katex() %}2L{% end %} or lower.

<div class="illustrative">

| Deployment | {% katex() %}L{% end %} | Write {% term(url="https://en.wikipedia.org/wiki/Service-level_agreement", def="Service-Level Agreement: a contractual commitment specifying availability, latency, and error-rate thresholds") %}SLA{% end %} | Read SLA | Max write | Max read |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Same-rack, single-DC | 0.5ms | 2ms | 1ms | Strict Serial cross-shard ({% katex() %}3 \times 0.5 = 1.5\,\text{ms}{% end %}) | ReadIndex (0.5ms) |
| Cross-rack, single-DC | 3ms | 3ms | 1ms | Strict Serial single-shard (3ms): barely | Lease only (ReadIndex needs 3ms) |
| Cross-rack, single-DC | 3ms | 10ms | 5ms | Strict Serial cross-shard (9ms) | ReadIndex (3ms) |
| US-East to EU | 100ms | 50ms | 50ms | Strict serial within a region only | ReadIndex within a region only |
| US-East to EU | 100ms | 400ms | 200ms | Global serializable (300ms+) | Global ReadIndex (100ms) |
| Global, regional quorums | 1ms intra | 5ms | 5ms | Per-region strict serial | Lease intra, stale cross-region |

</div>

The fourth row is the rate limiter. A 50ms target and a 100ms round trip leave no room for a globally coordinated guarantee, which means anything above causal consistency. The target has to move, the guarantee has to weaken, or the write quorum has to fit inside one region.

---

## The Consensus Protocol Tax

The level fixes how many round trips a write needs. The protocol that implements it fixes how the cost grows with the number of nodes.

<span id="def-15"></span>

<details>
<summary>Definition 15. Logical Coherency beta: the protocol-level coordination overhead above the hardware floor, which compounds with kappa to set the true scalability ceiling</summary>

**Axiom:** Definition 15: Logical Coherency {% katex() %}\beta{% end %}

**Formal Constraint:** The logical coherency coefficient {% katex() %}\beta{% end %} is the per-node-pair overhead imposed by a consensus protocol's agreement mechanics (quorum sizes, message rounds, dependency resolution) above the physical hardware floor {% katex() %}\kappa{% end %}, which [The Physics Tax](@/blog/2026-03-20/index.md) writes as {% katex() %}\kappa_{\text{phys}}{% end %}. A load test of the running system measures the sum of the two, and the node count at which throughput peaks ({% term(url="@/blog/2026-03-20/index.md#prop-7", def="Throughput under the Universal Scalability Law peaks at N_max and declines beyond it due to coherency overhead growing as N squared") %}Proposition 6{% end %}) becomes:

{% katex(block=true) %}
\kappa_{\text{total}} \approx \kappa + \beta \qquad \Longrightarrow \qquad N_{\max} = \sqrt{\frac{1-\alpha}{\kappa + \beta}}
{% end %}

Choosing another protocol lowers {% katex() %}\beta{% end %}. The hardware floor {% katex() %}\kappa{% end %} stays, and it caps what any protocol can achieve.

**Topology note:** How {% katex() %}\beta{% end %} distributes between the USL terms depends on the consensus topology. The {% katex() %}N(N-1){% end %} term in the Universal Scalability Law describes every node talking to every other. Gossip and dependency tracking in leaderless protocols fit that description. In Raft, all writes pass through one leader, which exchanges {% katex() %}N-1{% end %} messages per round. A fit of a Raft cluster therefore shows a large contention term {% katex() %}\alpha{% end %} and a small {% katex() %}\beta{% end %}, and the leader's CPU is the first thing to saturate. The values below are effective coefficients fitted with {% katex() %}\alpha{% end %} held at 0.02, which moves the leader's cost into {% katex() %}\beta{% end %} and puts the protocols on one scale.

**Composition note:** The sum describes the system at the moment of measurement. In production, load and neighbors change both parts, and the ceiling moves with them.

**Engineering Translation:** Raft: {% katex() %}\beta \approx 0.002\text{--}0.005{% end %} ({% katex() %}N_{\max} \approx 14\text{--}22{% end %}). {% term(url="https://dl.acm.org/doi/10.1145/2517349.2517350", def="Egalitarian Paxos: a leaderless consensus protocol achieving optimal commit latency for non-conflicting commands via fast-path quorums") %}EPaxos{% end %} fast path: {% katex() %}\beta \approx 0.0005{% end %} ({% katex() %}N_{\max} \approx 44{% end %} at 0% conflict rate, approaching Raft's ceiling as conflicts approach 100%, with {% katex() %}N_{\max} \approx 20{% end %} at 80%). Conflict-free merge structures: {% katex() %}\beta \approx 0{% end %} on writes, but the merge cost relocates to the read path as {% katex() %}\Delta T_{\text{merge}}{% end %}. The values take {% katex() %}\alpha = 0.02{% end %} and a negligible {% katex() %}\kappa{% end %}. They are estimates for comparing protocols, since the papers publish throughput curves and no {% katex() %}\beta{% end %}. Fit your own.

</details>

The resulting maximum is the system's **Protocol Ceiling**. The sections below follow {% katex() %}\beta{% end %} from protocol to protocol, with {% katex() %}\beta = 0.003{% end %} and {% katex() %}N_{\max} = 18{% end %} as the reference point for Raft.

### Raft, Inside and Across Regions

Inside a datacenter, Raft commits a write in one quorum round, 1–5ms. All writes pass through a single log, and a failed leader costs 300ms to 2 seconds of unavailability, two or three election timeouts.

Across regions the same round takes 100ms, and that is a floor on latency. It limits throughput only for a client that sends one write at a time, to about 10 per second. A leader can commit a thousand concurrent requests in a single round. Sustaining {% katex() %}n{% end %} writes per second then requires about {% katex() %}n \times 0.1{% end %} requests in flight, and the thread pools and connection limits have to be sized for that.

### EPaxos and the Conflict Rate

EPaxos {{ cite(ref="14", title="Moraru, Andersen & Kaminsky (2013). There Is More Consensus in Egalitarian Parliaments") }} has no leader. Any replica can commit an operation in one round if no concurrent operation conflicts with it, and a conflict costs a second round to agree on the order. With no leader to saturate, the fast path has {% katex() %}\beta \approx 0.0005{% end %} and {% katex() %}N_{\max} \approx 44{% end %}. Clients can also use the replica nearest to them.

The gain depends on {% katex() %}p{% end %}, the fraction of operations that conflict. Across a mixed workload,

{% katex(block=true) %}
\beta_{\text{eff}}(p) = (1-p)\,\beta_{\text{fast}} + p\,\beta_{\text{slow}} = (1-p) \times 0.0005 + p \times 0.003
{% end %}

<div class="illustrative">

| {% katex() %}p{% end %} (non-commuting) | {% katex() %}\beta_{\text{eff}}{% end %} | {% katex() %}N_{\max}{% end %} | Throughput ceiling | vs. Raft |
| :--- | :--- | :--- | :--- | :--- |
| 0% | 0.0005 | 44 | {% katex() %}15.68\gamma{% end %} | +97% |
| 10% | 0.00075 | 36 | {% katex() %}13.61\gamma{% end %} | +71% |
| 30% | 0.00125 | 28 | {% katex() %}11.27\gamma{% end %} | +41% |
| 50% | 0.00175 | 24 | {% katex() %}9.89\gamma{% end %} | +24% |
| 80% | 0.0025 | 20 | {% katex() %}8.58\gamma{% end %} | +8% |
| 100% (Raft's coefficient) | 0.003 | 18 | {% katex() %}7.97\gamma{% end %} | 0% |

</div>

At {% katex() %}N_{\max}{% end %} the throughput advantage falls under 10% at {% katex() %}p \approx 0.75{% end %} and is gone at {% katex() %}p = 1{% end %}. Tail latency suffers much earlier. As soon as more than 1% of operations take the slow path, the P99 commit is a slow-path commit, at {% katex() %}2L{% end %} where Raft stays at {% katex() %}L{% end %}.

The conflict rate is a property of the workload. Keys are rarely used evenly, and in payments, inventory and social feeds a small share of the keys takes a large share of the writes. Conflicts also rise together with load: a flash sale concentrates writes on the same few items. The extra headroom shrinks in the hour it was bought for. Measure {% katex() %}p{% end %} from a production trace of concurrent writes to the same key before estimating any gain.

Atlas {{ cite(ref="15", title="Enes et al. (2020). State-Machine Replication for Planet-Scale Systems") }} improves the slow side of this trade. Its fast quorum has {% katex() %}\lfloor n/2 \rfloor + f{% end %} replicas, and a system that tolerates one failure ({% katex() %}f = 1{% end %}) always takes the fast path with a plain majority. Dependencies between conflicting operations still have to be tracked and executed in order.

### Lowering Coordination Without a New Protocol

Three changes to a Raft or Paxos system lower the cost and keep the protocol the team already knows.

- **Uneven quorums.** Flexible Paxos {{ cite(ref="16", title="Howard, Malkhi & Spiegelman (2016). Flexible Paxos: Quorum Intersection Revisited") }} shows that the quorum that replicates writes and the quorum that elects a leader only have to overlap, {% katex() %}|Q_w| + |Q_e| > N{% end %}. With five nodes, two acknowledgments per write are enough if elections wait for four nodes. Writes get faster, and the group can elect a leader with only one node down.
- **Reads from followers, with bounded staleness.** If reads may be a few seconds old, they can leave the leader entirely. For a workload that is mostly reads, this raises the ceiling further than a new write protocol would.
- **Many small groups.** Three replicas per group and a partitioned key space keep every group far below its ceiling. CockroachDB and TiKV are built this way. The cost moves to transactions that cross groups, so it works while those are a small part of the traffic.

### Protocols for Other Corners

**Fast Paxos** {{ cite(ref="17", title="Lamport (2006). Fast Paxos") }} lets clients send proposals straight to the acceptors and saves one message delay per commit, about 50ms across the Atlantic. Its fast quorum is larger, {% katex() %}\lfloor 3N/4 \rfloor + 1{% end %}: four nodes of five, or seven of nine. When two clients propose at once, resolving the collision costs extra rounds, and the commit takes about {% katex() %}3L{% end %}. It suits wide-area groups with one writer at a time.

**HotStuff** {{ cite(ref="18", title="Yin and 4 coauthors (2019). HotStuff: BFT Consensus with Linearity and Responsiveness") }} tolerates Byzantine nodes, which Raft does not attempt. In the classic protocol ({% term(url="https://dl.acm.org/doi/10.1145/571637.571640", def="Practical Byzantine Fault Tolerance: BFT consensus algorithm with O(N^2) message complexity per round, a quadratic bottleneck that makes it impractical beyond ~20 replicas") %}PBFT{% end %}), all replicas broadcast to all others in each phase, about 10,000 messages per phase among 100 replicas, and each of them has to be authenticated. HotStuff routes the votes through a rotating leader that combines the signatures into one, so messages grow with {% katex() %}N{% end %} where they used to grow with {% katex() %}N^2{% end %}. A commit takes three rounds, and pipelining lets consecutive commits overlap.

**Conflict-free merges and HATs** {{ cite(ref="1", title="Bailis et al. (2014). Highly Available Transactions: Virtues and Limitations") }} leave consensus out. With {% katex() %}\beta \approx 0{% end %} on writes, node count is no longer limited by coordination. In return, they offer causal consistency at most and charge the read-path merge tax.

<div class="illustrative">

| Protocol | Fast-path commit | {% katex() %}\beta{% end %} / {% katex() %}N_{\max}{% end %} | High-contention behavior | Optimal topology and workload |
| :--- | :--- | :--- | :--- | :--- |
| Raft / Multi-Paxos | 1 {% term(url="https://en.wikipedia.org/wiki/Round-trip_delay", def="Round-Trip Time: P99 inter-node communication latency, the unit L that prices consistency guarantees in the consistency partial order") %}RTT{% end %} | 0.002–0.005 / 14–22 | Stable. Leader serializes all writes | Intra-DC. All workloads. Production default |
| Fast Paxos | 1 RTT client to fast quorum (common case, one message delay fewer than leader-based Paxos) | ~0.003 to 0.007 / 12 to 18 | Degrades to about 3 RTTs on collision, below Raft | WAN, low-contention, single-proposer common case |
| EPaxos (fast path) | 1 RTT | ~0.0005 / ~44 | Holds for commuting operations | High-throughput intra-DC. Commuting-dominant workloads |
| EPaxos (slow path) | 2 RTTs | ~0.003 / ~18 | Same {% katex() %}N_{\max}{% end %} as Raft. Full complexity cost | Fallback for conflicting operations |
| HotStuff ({% term(url="https://en.wikipedia.org/wiki/Byzantine_fault", def="Byzantine Fault Tolerance: ability of a distributed system to continue operating correctly when some nodes fail arbitrarily") %}BFT{% end %}, pipelined) | 3 RTTs per commit. Pipelining overlaps consecutive commits, and each commit still takes three | ~0.0001–0.0004 / 50–100 | Linear {% katex() %}O(N){% end %} messaging. Scales to ~100 replicas | Byzantine-fault required: blockchain, large replica groups |
| HATs / conflict-free merges (zero-coord.) | 0 RTT (write) | ~0 / unbounded | None on writes. Read merge cost grows with divergence | WAN geo-distribution. Causal or weaker. Read-heavy workloads |

</div>

{% mermaid() %}
flowchart LR
    CRDT["HATs / conflict-free merges<br/>l=0 write, c=causal, beta~0<br/>N_max=unbounded: zero-coordination frontier"]:::leaf
    RAFT["Raft / Multi-Paxos<br/>l=5ms, c=strict, t=8*gamma, N_max=18<br/>beta=0.003: production default"]:::branch
    FPAXOS["Fast Paxos<br/>l=3ms common case, c=strict, N_max=16<br/>collision path: l=15ms, N_max=13"]:::branch
    EPAXOS_FAST["EPaxos (fast path)<br/>l=5ms, c=strict, t=15.7*gamma, N_max=44<br/>commuting ops: frontier expansion"]:::ok
    EPAXOS_SLOW["EPaxos (slow path)<br/>l=10ms, c=strict, t=8*gamma, N_max=18<br/>same ceiling as Raft, full complexity"]:::warn
    HOTSTUFF["HotStuff BFT pipelined<br/>l=15ms, c=strict BFT, N_max=50-100<br/>O(N) messaging: BFT-axis expansion"]:::branch

    CRDT -->|"add consensus: cross to strict-serial"| RAFT
    RAFT -->|"WAN latency opt, low-contention only"| FPAXOS
    RAFT -->|"leaderless: 2x throughput ceiling"| EPAXOS_FAST
    RAFT -->|"BFT-axis expansion, up to ~100 replicas"| HOTSTUFF
    EPAXOS_FAST -->|"non-commuting path, no throughput benefit"| EPAXOS_SLOW

    classDef leaf fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef branch fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef warn fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray: 4 4;
{% end %}

The latencies in the diagram assume a 5ms round inside one region. Each arrow is a trade on the same map. EPaxos raises the throughput ceiling and lowers predictability, Fast Paxos lowers latency and raises the cost of a collision, HotStuff adds a fault model and pays in rounds, and merging removes the coordination together with the guarantee.

### The Multi-Region Round-Trip Tax

Light in fiber covers about 200,000 km per second, so a round trip over {% katex() %}D{% end %} kilometers of cable takes at least {% katex() %}D/100{% end %} ms. The cable path between the US East coast and Europe is about 6,500 km, which gives 65ms. Routing, queuing and tail variance bring the measured P99 to about 100ms, and {% katex() %}D/60{% end %} ms, 108ms for this path, is a usable planning estimate. No protocol commits a globally agreed write in less than the floor.

<div class="illustrative">

| Topology | Distance | RTT floor | Strict serial write floor | Achievable within 10ms write {% term(url="https://en.wikipedia.org/wiki/Service-level_agreement", def="Service-Level Agreement: a contractual commitment specifying availability, latency, and error-rate thresholds") %}SLA{% end %} |
| :--- | :--- | :--- | :--- | :--- |
| Same rack | 0.01 km | less than 1ms | 0.5–2ms | Strict serial (single or cross-shard) |
| Cross-rack, single DC | 0.5 km | less than 1ms | 1–5ms | Strict serial (single-shard within write SLA, cross-shard at limit) |
| Cross-AZ, single region | 30 km | 0.3ms | 3–10ms | Strict serial for single-shard writes (cross-shard needs 9–30ms) |
| US-East to US-West | 4,500 km | 45ms | 45ms+ | Causal or weaker only |
| US-East to EU | 6,500 km | 65ms | 65ms+ | Causal or weaker only |
| US-East to APAC | 12,000 km | 120ms | 120ms+ | Causal or weaker only |

</div>

Given a write target {% katex() %}W{% end %} in milliseconds and a distance {% katex() %}D{% end %} between continents:

{% katex(block=true) %}
c_{\max}(W, D) = \begin{cases}
\text{Strict serial (global quorum)} & \text{if } W \geq D/100 + \epsilon_{\text{route}} \\
\text{Regional strict serial only} & \text{if } W < D/100 + \epsilon_{\text{route}}
\end{cases}
{% end %}

where {% katex() %}\epsilon_{\text{route}} \approx 30\text{--}50\,\text{ms}{% end %} covers routing above the propagation minimum. Causal consistency is available at any distance.

The formula separates two problems that look alike on a dashboard. A single-datacenter service that runs two-phase commit for transactions on one shard has interior waste: the guarantee is right, the price is too high, and engineering can lower it. A specification that asks for strictly serializable writes in 10ms across the Atlantic describes an excluded corner. The system built from it will either serve stale reads between regions and not say so, or miss the latency target on every write. Compute the floor before the target is signed.

### Safety, Liveness, and the Timeout Misconception

A common reading of Raft's election timeout is that it protects the cluster from two leaders. It does not. The timeout decides only how quickly the cluster makes progress. Safety can be stated without mentioning time, as an invariant that holds in every state ({% katex() %}\Box{% end %}):

{% katex(block=true) %}
\textit{ElectionSafety} \triangleq \Box\!\left(\forall t \in \textit{Terms}:\; \bigl|\{s \in \textit{Server} : \textit{role}[s] = \textit{Leader} \land \textit{term}[s] = t\}\bigr| \leq 1\right)
{% end %}

{% katex(block=true) %}
\textit{StateMachineSafety} \triangleq \Box\!\left(\forall s_1, s_2 \in \textit{Server},\, i \in \mathbb{N}:\; \textit{committed}(s_1, i) \land \textit{committed}(s_2, i) \implies \textit{log}[s_1][i] = \textit{log}[s_2][i]\right)
{% end %}

Three mechanisms establish both invariants, and none of them uses a clock:

1. **Vote uniqueness.** A node writes its vote to durable storage and votes once per term.
2. **Quorum intersection.** Any two majorities of {% katex() %}N{% end %} nodes share a member.
3. **Log completeness.** A node refuses its vote to a candidate whose log is behind its own, so a new leader already holds every committed entry.

Liveness is a statement about the future ({% katex() %}\Diamond{% end %}), and it does need time:

{% katex(block=true) %}
\textit{EventualLeader} \triangleq \Diamond\!\left(\exists s \in \textit{Server}:\; \textit{role}[s] = \textit{Leader}\right)
{% end %}

It holds once message delays stay below a bound {{ cite(ref="19", title="Dwork, Lynch & Stockmeyer (1988). Consensus in the Presence of Partial Synchrony") }}, which is the partial synchrony assumption from [The Impossibility Tax](@/blog/2026-03-14/index.md).

{% mermaid() %}
flowchart LR
    subgraph ASYNC["Asynchronous model: no timing assumptions"]
        SAF["Safety holds<br/>quorum intersection prevents split-brain<br/>vote uniqueness, log completeness"]:::ok
    end
    subgraph PARTIAL_SYNC["Partial synchrony: delays bounded after GST"]
        LIV["Liveness holds<br/>leader eventually elected<br/>requires: election_timeout above 2 delta,<br/>one round trip"]:::ok
    end
    FLP["FLP impossibility<br/>no deterministic algorithm<br/>guarantees liveness in async alone"]:::warn

    ASYNC -->|"add partial synchrony"| PARTIAL_SYNC
    FLP -.->|"applies to liveness only"| ASYNC

    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef warn fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray: 4 4;
{% end %}

Misconfigurations sort cleanly into the two kinds:

| Configuration | What happens | Kind of failure |
| :--- | :--- | :--- |
| Election timeout of 150ms, round trips up to 200ms | Elections start while the leader is healthy, and writes stall | Liveness |
| Election timeout of 30 seconds, round trips of 5ms | A failed leader blocks writes for 30 seconds | Liveness |
| Four nodes, two votes accepted as a quorum | Two halves elect two leaders and commit conflicting entries | **Safety** |
| Lease as long as the election timeout, with clock error | An old leader serves stale reads | **Safety** |

The distance between the timeout and the network deserves a separate alert. Call it the GST margin, after the stabilization time in the model: {% katex() %}\text{GST margin} = T_{\text{election}} - \text{RTT}_{P99.9}{% end %}. With a 500ms timeout and a 2ms round trip the margin is 498ms. A brownout that raises the P99.9 round trip to 450ms leaves 50ms, and any further jitter starts elections. Short incidents make the cluster pause and recover. One that outlasts several timeouts stops writes until the network returns.

A review of a consensus deployment can use the same split.

*Safety. Every answer must be yes:*

1. Is the quorum {% katex() %}\lceil (N+1)/2 \rceil{% end %}, including during membership changes?
2. Does each node persist its vote before answering a vote request?
3. Are votes refused to candidates whose log is behind?
4. If leases are used, is {% katex() %}T_{\text{lease}} \leq T_{\text{election}} - \delta_{\text{clock}}{% end %}, with a measured {% katex() %}\delta_{\text{clock}}{% end %}?
5. Do membership changes use single-server changes or joint consensus?
6. Is every ordering decision made on term and index, and never on wall-clock time?

*Liveness. Every answer is a number to tune:*

7. Is the heartbeat interval well under half the election timeout?
8. Is the election timeout more than twice the largest round trip?

---

## The Cognitive Tax: Understanding as a Finite Resource

Round trips and {% katex() %}\beta{% end %} show up in a load test. The third cost appears during an incident, when an engineer has to work out which state the system is in and what can happen next. Some protocols make that much harder than others.

<span id="def-16"></span>

<details>
<summary>Definition 16. Protocol Operability Score O_protocol: the product of diagnostic state count and concurrent transition branching factor, which bounds incident diagnosability under production failure modes</summary>

**Axiom:** Definition 16: Protocol Operability Score

**Formal Constraint:** For a protocol {% katex() %}\Pi{% end %} under its most common production failure mode, enumerate: the observable states that require a different on-call action ({% katex() %}\mathcal{S}_{\text{diag}}{% end %}), and the maximum number of transitions that can occur simultaneously during that failure, the branching factor of the incident decision tree ({% katex() %}\mathcal{T}_{\text{concurrent}}{% end %}). The cognitive load estimate is their product:

{% katex(block=true) %}
O_{\text{protocol}} = |\mathcal{S}_{\text{diag}}| \times |\mathcal{T}_{\text{concurrent}}|
{% end %}

**Unit:** A dimensionless count. It becomes meaningful next to the team's capacity {% katex() %}C_{\text{team}}{% end %}, the highest score the on-call rotation can handle. The ratio {% katex() %}C_{\text{cog}} = O_{\text{protocol}} / C_{\text{team}}{% end %} is the share of that capacity the protocol uses.

**Heuristic scope:** This is a counting heuristic. Nobody has validated that the product predicts repair time, and two engineers will count differently. Use it to order protocols and to find out which failure modes the runbooks miss.

</details>

One defensible count for each design the rate limiter could use:

<div class="illustrative">

| Design and its common failure | States that need a different action | Transitions at once | {% katex() %}O_{\text{protocol}}{% end %} |
| :--- | :--- | :--- | :--- |
| One central counter in Redis, node failure | Node down, network timeout, memory exhausted | 1 | 3 |
| Raft, leader failure | Heartbeat missed, election running, new leader elected | 2 | 6 |
| EPaxos, partition with conflicting operations | Fast commit, slow path, dependency repair, waiting for dependencies, recovery running, recovery complete | 3 | 18 |
| EPaxos running only increments, which commute | Fast commit, recovery running, recovery complete, cleanup backlog | 2 | 8 |
| Append-only counter merged between nodes, partition | Local increment not yet sent, sync running, merge on diverged counts, marker cleanup during the partition, regions over the quota together, cleanup backlog blocking sync | 3 | 18 |

</div>

A team that has met split votes in production would count four states for Raft and get 8. A merged counter without background cleanup would score lower. The two EPaxos rows describe the same protocol on different workloads. Increments commute, so a counter built on EPaxos never takes the slow path or repairs dependencies, and only recovery and the cleanup backlog remain. The score of 18 belongs to a workload with conflicting operations.

EPaxos carries an obligation that no incident title mentions. Raft can truncate its log at the committed index. The EPaxos dependency graph has no such point that one replica can determine alone, so its cleanup needs coordination, cannot run during a partition, and falls behind when load is highest. The merged counter surprises teams that adopt it to escape leader elections. It has no leader, and its failure states are harder to tell apart, because every replica looks healthy while the total is wrong.

### The Complexity/Safety Trade-Off

A lower {% katex() %}\beta{% end %} is visible in the next load test, and its cost in the first incident that exercises the new failure mode. Both can be put into one formula. Let {% katex() %}\Delta X{% end %} be the throughput gained, {% katex() %}V{% end %} the value of an additional operation, {% katex() %}f_{\text{inc}}{% end %} the yearly rate of the incidents in question, {% katex() %}\Delta t_{\text{rep}}{% end %} the extra repair time, and {% katex() %}C_{\text{inc}}{% end %} the cost of an incident minute. Over a year,

{% katex(block=true) %}
\text{Net gain} = \Delta X \cdot V - f_{\text{inc}} \cdot \Delta t_{\text{rep}} \cdot C_{\text{inc}}
{% end %}

with {% katex() %}\Delta X{% end %} counted over the same year.

**Raft to EPaxos, in numbers.** At 18 nodes, moving from {% katex() %}\beta = 0.003{% end %} to {% katex() %}0.0005{% end %} adds about 51% throughput. For a service with {% katex() %}\gamma = 100{,}000{% end %} ops/sec that is about 408,000 ops/sec more. Suppose the workload produces 1.5 conflict storms a year, and that repair takes 180 minutes where Raft took 45. The additional outage is {% katex() %}1.5 \times 135 \approx 200{% end %} minutes a year. A service that is short of throughput may accept that gladly. One that runs at a third of its ceiling gains nothing it can use and still pays the minutes.

<div class="illustrative">

| Protocol change | Throughput gain at {% katex() %}N = 18{% end %} | Change in {% katex() %}O_{\text{protocol}}{% end %} | Worth it when |
| :--- | :--- | :--- | :--- |
| Raft to EPaxos | About 51%, less with conflicts | +12 | The ceiling binds and conflict storms are rare |
| Raft to conflict-free merge | About 69% on writes | +12, plus the merge tax | Causal consistency is enough |
| Raft to several Raft groups | Grows with the number of groups | Rises with each group boundary a transaction crosses | Transactions stay within a group |

</div>

The ratio {% katex() %}C_{\text{cog}}{% end %} tells the team which way it can move. Well below 1, there is room for a protocol with a lower {% katex() %}\beta{% end %}. Near 1, every new failure mode needs a runbook before it ships. Above 1, incidents end in escalations and blind restarts, and the remedies are a simpler protocol, better runbooks or a better-trained team. A runbook lowers the effective score, and writing it is cheapest before the incident.

---

## Synthesis: The Three Logical Taxes on the Achievable Region

Each tax contracts the {% term(url="@/blog/2026-03-14/index.md#def-1", def="The set of operating points a system can reach given its architecture, protocol choices, and network model") %}achievable region{% end %} along its own axis, and a choice that looks optimal on two of them can fail on the third.

{% mermaid() %}
flowchart TD
    FULL["Achievable region<br/>carved by CAP, FLP, SNOW, HAT"]:::root
    CONSISTENCY["Consistency spectrum tax<br/>each level adds RTTs or metadata<br/>prices denominated in L"]:::branch
    CONSENSUS["Consensus protocol tax<br/>protocol sets beta and N_max<br/>cross-region bounded by D/100 ms"]:::branch
    COGNITIVE["Cognitive tax<br/>protocol failure-mode complexity<br/>O_protocol = states x concurrent transitions"]:::branch
    CONTRACTED["Contracted achievable region<br/>consistency-latency-operational axes narrowed<br/>RTT floor and MTTR floor at every point"]:::leaf

    FULL -->|"consistency tax applied"| CONSISTENCY
    FULL -->|"protocol tax applied"| CONSENSUS
    FULL -->|"cognitive tax applied"| COGNITIVE
    CONSISTENCY -->|"RTT pricing constrains latency"| CONTRACTED
    CONSENSUS -->|"beta sets throughput ceiling"| CONTRACTED
    COGNITIVE -->|"O_protocol bounds minimum-operable beta"| CONTRACTED

    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef branch fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef leaf fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
{% end %}

**Ledger Update: {% katex() %}\mathbf{T}_{\text{logic}}{% end %}.** The second component of the cumulative tax vector is

{% katex(block=true) %}
\mathbf{T}_{\text{logic}} = (\beta,\; L \times n_{\text{RTT}},\; O_{\text{protocol}})
{% end %}

where {% katex() %}n_{\text{RTT}}{% end %} is the number of sequential round trips a write needs at the chosen level. A conflict-free merge deployment has {% katex() %}\beta \approx 0{% end %} and needs two more entries, {% katex() %}\Delta T_{\text{merge}}{% end %} and {% katex() %}\Delta X_{\text{GC}}{% end %}, for the cost that moved to the read path. An entry that records {% katex() %}\beta{% end %} should name the protocol it was measured on and the consistency level that protocol enforced.

### Pareto Ledger: Loan Servicing

The audit that finds overpaid and underpaid loans has six steps. Here it runs on the rate limiter.

**Step 1: List the operations and what each one borrows.** The limiter has three. The quota check reads two counter shards in one round. The increment commits through a two-phase commit that validates the versions the check read, and each shard's Raft quorum spans the Atlantic. A background job reconciles the totals. Most teams find at this step that nobody chose some of the levels, and a database default did.

**Step 2: Price the interest.** Multiply round trips by {% katex() %}L{% end %}. The check costs 100ms and the conditional commit {% katex() %}2 \times 100{% end %}ms, so each admitted request waits 300ms. Admissions that overlap fail the version check, so they take turns, about three a second against the seventeen a busy minute brings. Batching admissions would restore the rate but not the 300ms, because every request in a batch waits for the same light to cross the same ocean.

**Step 3: State the weakest guarantee that still meets the requirement.** The requirement says that the first 1,000 requests of each minute are admitted. Asked what one extra request costs, the product team answers that the quota protects a backend with ample headroom, and that an overrun of up to 5% of the quota, 50 requests a minute, is harmless. The limiter therefore needs a *bounded* overrun, and the design should stay far below that tolerance. Nobody had asked before.

**Step 4: Compute the overpayment.** Let each region count its own admissions and send its count to the other every `sync_interval`. A region's view of the other's count is then as old as one interval plus the one-way delay. With a 50ms interval and a 50ms one-way trip across the Atlantic, no view is older than 100ms. The quota runs out once a minute, and at that moment each region can admit what the other admitted in the last 100ms without knowing it. The overrun is therefore bounded by the demand rate at that moment times the age of the view. When demand runs exactly at the quota rate, that is {% katex() %}1{,}000 \times 0.1\,\text{s} / 60\,\text{s} \approx 1.7{% end %} requests. A limiter binds only when demand is higher, and the bound grows with it: 17 requests at ten times the quota rate, 1.7% of the quota. It reaches the 5% tolerance at thirty times. The limiter was spending about 295ms on each request to avoid a few extra requests a minute.

**Step 5: Choose the protocol with the lowest {% katex() %}\beta{% end %} the team can operate.** A Raft group inside each region admits a request in 1 to 5ms. During a partition the counts stop arriving, and the overrun would grow with the length of the outage, so the design needs a rule: after one second without news, twenty missed exchanges, each region admits at most half of the quota that remained by its own count. The timer has to span many intervals, or a healthy exchange that runs late would trip it. The other region's last count was already up to 100ms old when the silence began, so the unseen window is about 1.1 seconds, and the overrun stays below what arrives in it: 18 requests at the quota rate, and proportionally more under heavier demand. A busy region may refuse traffic that the other would have had room for, which is the price of staying bounded.

**Step 6: Price the incidents.** An append-only counter merged between all nodes would be faster still, below 1ms, with no leader to lose. It scores 18 where Raft scores 6. It also makes the rule of step 5 hard to enforce. No single place in a region knows the region's count, so during a partition every node admits against its own view. With 800 requests counted when the link fails, every node can admit the 200 that remain. Two such nodes already reach 20% over the quota, and each further node adds another 200.

<div class="illustrative">

| Design | Time to admit | Overrun, healthy network | Overrun in a partition | {% katex() %}O_{\text{protocol}}{% end %} |
| :--- | :--- | :--- | :--- | :--- |
| Exact counter across the Atlantic | 300ms | 0 | 0, and both regions refuse everything, since neither holds a majority | 6 |
| Raft group per region, counts exchanged | 1 to 5ms | Peak demand times 0.1s: 1.7 a minute at the quota rate | Peak demand times 1.1s: 18 at the quota rate, with the one-second rule | 6 |
| Counter merged between nodes | Under 1ms | Similar, and harder to bound | The unused quota for every node that admits: 200 each in the example | 18 |

</div>

The middle row meets the 50ms target and the revised requirement. The **Overage Rate**, the requests admitted above the quota in one quota window (here a minute) as a fraction of the quota, is the interest on the smaller loan, and from here on the limiter reports it as a metric.

### Pareto Ledger: Logical Taxes

<div class="illustrative">

| Tax Type | Metric / Notation | Price Paid: Rate Limiter Case Study | Drift Trigger |
| :--- | :--- | :--- | :--- |
| Logical: Consistency | {% katex() %}L \times n_{\text{RTT}}{% end %} | From 300ms across the Atlantic to {% katex() %}L_{\text{intra}} = 1\,\text{ms}{% end %} in the region, with a computed Overage Rate of 0.17% when demand equals the quota rate and inside the 5% tolerance up to thirty times that rate. Counts cross the Atlantic at {% katex() %}L_{\text{cross}} = 100\,\text{ms}{% end %} | {% katex() %}L_{\text{cross}} > 130\,\text{ms}{% end %}: recalculate `sync_interval` within 5 business days |
| Logical: Protocol | {% katex() %}\beta \to N_{\max}{% end %} | {% katex() %}\beta = 0.003{% end %} (Raft), {% katex() %}N_{\max} = 18{% end %} | {% katex() %}\beta > 0.004{% end %}: re-evaluate the protocol |
| Logical: Operability | {% katex() %}O_{\text{protocol}}{% end %} | 6 for Raft. EPaxos scores 18 with conflicting operations and 8 on increments alone. The merged counter scores 18 | {% katex() %}O_{\text{protocol}} > 10{% end %}: audit the runbooks before any migration |

</div>

The setting left to tune is `sync_interval`, how often the regions exchange their counts. A short interval keeps the views young and sends more messages. A long one sends fewer and lets the overrun grow, and an interval near one second would trip the partition rule on a healthy network. The {% katex() %}L_{\text{cross}} > 130\,\text{ms}{% end %} trigger follows from the view age: at 130ms a view is 115ms old, and the overrun at the quota rate is still under 0.2%. Because the overrun scales with demand at the moment the quota runs out, the best interval changes with traffic over the day, and a constant written at commissioning is right for only part of it. The round trip to Europe is a property of the cable, and the interval is a setting the team can retune as traffic changes.

---

## References

1. P. Bailis, A. Davidson, A. Fekete, A. Ghodsi, J. Hellerstein, I. Stoica. "Highly Available Transactions: Virtues and Limitations." *VLDB*, 7(3), 2014.

2. H. Attiya, J. L. Welch. "Sequential Consistency versus Linearizability." *ACM Transactions on Computer Systems* 12(2), 1994.

3. P. Viotti, M. Vukolic. "Consistency in Non-Transactional Distributed Storage Systems." *ACM Computing Surveys*, 49(1), 2016.

4. R. Taft et al. "CockroachDB: The Resilient Geo-Distributed SQL Database." *SIGMOD*, 2020.

5. A. Thomson, T. Diamond, S. Weng, K. Ren, P. Shao, D. Abadi. "Calvin: Fast Distributed Transactions for Partitioned Database Systems." *SIGMOD*, 2012.

6. D. D. Akkoorath, A. Z. Tomsic, M. Bravo, Z. Li, T. Crain, A. Bieniusa, N. Preguiça, M. Shapiro. "Cure: Strong Semantics Meets High Availability and Low Latency." *ICDCS*, 2016.

7. M. Bravo, L. Rodrigues, P. Van Roy. "Saturn: A Distributed Metadata Service for Causal Consistency." *EuroSys*, 2017.

8. M. Shapiro, N. Preguica, C. Baquero, M. Zawirski. "Conflict-free Replicated Data Types." *SSS*, 2011.

9. M. Kleppmann, A. R. Beresford. "A Conflict-Free Replicated JSON Datatype." *IEEE Transactions on Parallel and Distributed Systems*, 28(10):2733--2746, 2017.

10. P. Nicolaescu, K. Jahns, M. Derntl, R. Klamma. "Near Real-Time Peer-to-Peer Shared Editing on Extensible Data Types." *GROUP*, 2016.

11. D. Ongaro, J. Ousterhout. "In Search of an Understandable Consensus Algorithm." *USENIX ATC*, 2014.

12. J. Corbett et al. "Spanner: Google's Globally-Distributed Database." *ACM Transactions on Computer Systems*, 31(3), 2013.

13. S. Kulkarni, M. Demirbas, D. Madappa, B. Avva, M. Leone. "Logical Physical Clocks and Consistent Snapshots in Globally Distributed Databases." *OPODIS*, 2014.

14. I. Moraru, D. Andersen, M. Kaminsky. "There Is More Consensus in Egalitarian Parliaments." *SOSP*, 2013.

15. V. Enes, C. Baquero, T. Rezende, A. Gotsman, M. Perrin, P. Sutra. "State-Machine Replication for Planet-Scale Systems." *EuroSys*, 2020.

16. H. Howard, D. Malkhi, A. Spiegelman. "Flexible Paxos: Quorum Intersection Revisited." *arXiv:1608.06696*, 2016.

17. L. Lamport. "Fast Paxos." *Distributed Computing*, 19(2):79--103, 2006.

18. M. Yin, D. Malkhi, M. Reiter, G. Golan Gueta, I. Abraham. "HotStuff: BFT Consensus with Linearity and Responsiveness." *PODC*, 2019.

19. C. Dwork, N. Lynch, L. Stockmeyer. "Consensus in the Presence of Partial Synchrony." *Journal of the ACM*, 35(2):288--323, 1988.
