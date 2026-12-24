+++
authors = ["Yuriy Polyulya"]
title = "One Equation Governs CPU Caches, Human Teams, and AI Agent Systems"
description = "Expanding an AI agent swarm can make it slower and less accurate while burning far more tokens. Neil Gunther wrote the equation behind that collapse for parallel databases, and the same coherency math governs MESI CPU caches, engineering teams, and LLM swarms alike. Adding agents past the ceiling turns a parallel system into a committee arguing over stale state. Measure contention, base coherency, common ground, and role error weights, and compute the right topology before spawning the swarm."
date = 2026-04-24
updated = 2026-12-22
slug = "coordination-constant-usl-human-ai-teams"
draft = false

[taxonomies]
tags = ["distributed-systems", "ai", "multi-agent", "consistency"]

[extra]
toc = false
+++

## The Cost of Checking Your Private World

Put four LLM agents on a complex reasoning benchmark and collective performance improves. In the illustrative case this post carries to its end, doubling the group to eight agents on the same task brings accuracy back to the four-agent level while token cost climbs. Coordination overhead between agents has overtaken the reasoning value of adding them, and the equation that predicts this crossing was written in 1993 for parallel databases.

Every node carries a private world, whether it is a CPU core, a human engineer, or an LLM agent. A cache line holds a value that may already be stale. An engineer holds a mental model of the system that diverged from reality the moment a colleague merged a pull request. An LLM agent holds a temperature-sampled conclusion drawn from the same training distribution as every other agent, yet arriving at a different answer.

Coordination pays for bridges between private worlds that will never fully merge, well beyond the raw cost of sending messages. That pairwise tax has a name, {% katex() %}\kappa{% end %}, and it enters the same equation for CPU cores synchronizing cache lines, engineers aligning on architecture, and LLM agents reconciling different conclusions from the same training distribution.

In 1993, Neil Gunther formalized this cost as the coherency coefficient in the {% term(url="https://en.wikipedia.org/wiki/Neil_J._Gunther#Universal_Scalability_Law", def="Universal Scalability Law: a nonlinear model of system throughput as a function of concurrency, capturing both contention (serial bottleneck) and coherency (mutual consistency) costs") %}Universal Scalability Law{% end %} {{ cite(ref="1", title="Gunther (1993). A Simple Capacity Model of Massively Parallel Transaction Systems") }}. It predicts {% term(url="#prop-1", def="Throughput retrograde: the regime past N_max where adding more nodes reduces total throughput because quadratic coherency overhead exceeds parallel gain") %}throughput retrograde{% end %}, where adding processors makes the system slower. What Gunther captured reaches beyond databases: whenever {% katex() %}N{% end %} nodes must maintain mutual consistency, the coordination cost grows as {% katex() %}\kappa N(N-1){% end %}, and at some {% katex() %}N{% end %}, that quadratic term dominates the linear benefit of adding capacity.

This post traces that equation across three layers of coordination (hardware, human, AI) and extends it with an epistemic dimension that the original formulation did not need. Hardware coherency operates at {% katex() %}\tau = 0{% end %}, deterministic and free of interpretive variance. Human teams operate at high {% katex() %}\tau{% end %}: every engineer reads shared specifications through personal experience, so irreducible epistemic diversity drives both collective intelligence and coordination cost. LLM agents occupy a middle ground where {% katex() %}\tau{% end %} is literally a parameter, the sampling temperature, and its effect on coordination cost can be measured in tokens.

One equation governs all three layers and one topology decision resolves them, with only the calibration changing.

---

## Framework Overview

| Concept | What It Tells You | Design Consequence |
| :--- | :--- | :--- |
| **USL extended with epistemic coherency** | Throughput peaks at {% katex() %}N_{\max} = \sqrt{(1 - \alpha) / \kappa_{\text{eff}}}{% end %} and declines beyond it, whether the nodes are cores, people, or agents | Adding capacity past {% katex() %}N_{\max}{% end %} slows the system down, so measure {% katex() %}\kappa{% end %} before hiring or spawning |
| **{% term(url="#def-3", def="Common ground coefficient: product of knowledge overlap (Jaccard similarity) and interpretive alignment between two nodes, bounded in [0, 1]") %}Common Ground coefficient{% end %}** | {% katex() %}\mathrm{\mathrm{CG}}(i,j) = J(K_i, K_j) \times \text{alignment}(\tau_i, \tau_j){% end %}: shared knowledge and interpretive alignment between any two nodes | Effective coherency cost is {% katex() %}\kappa_{\text{base}} / \overline{\mathrm{\mathrm{CG}}}{% end %}, where overlapping knowledge lowers coordination tax and disjoint expertise amplifies it |
| **Flat vs. hierarchy edge count** | Flat topology: {% katex() %}N(N-1)/2{% end %} coordination edges. Tree topology: {% katex() %}N - 1{% end %} edges | Hierarchy works as a graph transformation that converts quadratic coordination cost to linear |
| **Multiplication condition** | Collective performance exceeds individual performance only when baseline competence, error decorrelation, and minimum common ground all hold simultaneously | Adding a node that violates any condition makes the collective worse because the Condorcet threshold is a hard gate |
| **Byzantine expected loss** | {% katex() %}L_i = c_i \times P(\text{hallucination}_i) \times \text{propagation}(\text{topology}){% end %}: error damage is weighted by role and amplified by topology | In a flat mesh, one hallucinating agent contaminates {% katex() %}N - 1{% end %} peers. A hierarchy bounds contamination by the branching factor |
| **CRDT vs. consensus merge** | Consensus collapses epistemic diversity to a single value, while CRDT merge preserves all contributions with constant-cost reconciliation | When diversity has value, as it almost always does, CRDT-merge hierarchy is {% term(url="#def-9", def="Pareto-dominant: at least as good as an alternative on every objective and strictly better on at least one") %}Pareto-dominant{% end %} over flat consensus once the team exceeds {% katex() %}N_{\max}{% end %}, under benign faults |

> The design consequence column encodes one claim: the choice among flat mesh, hierarchy, and hybrid topology is computable from three measured quantities ({% katex() %}\alpha{% end %}, {% katex() %}\kappa_{\text{eff}}{% end %}, and role error weights) at every layer. Instrumentation replaces intuition.

---

## Foundations: The Universal Scalability Law, Extended

The original USL models throughput {% katex() %}X{% end %} as a function of concurrency {% katex() %}N{% end %} with two degradation terms {{ cite(ref="1", title="Gunther (1993). A Simple Capacity Model of Massively Parallel Transaction Systems") }}. The {% term(url="#def-1", def="Contention coefficient: the fraction of work that is strictly serial, creating a bottleneck that limits parallel speedup (Amdahl's Law term)") %}contention coefficient{% end %} {% katex() %}\alpha{% end %} captures the serial fraction, the {% term(url="#def-1", def="Amdahl's Law: the serial fraction alpha bounds maximum parallel speedup at 1/alpha regardless of how many nodes are added") %}Amdahl's Law{% end %} bottleneck that limits speedup even with perfect coordination. The {% term(url="#def-2", def="Coherency coefficient: the per-pair cost of maintaining mutual consistency between nodes, driving the quadratic N(N-1) degradation term") %}coherency coefficient{% end %} {% katex() %}\kappa{% end %} captures the pairwise cost of maintaining mutual consistency, which is the cost of verifying that your private world still matches everyone else's.

<span id="def-1"></span>

The contention coefficient measures the serial bottleneck. Every system has work that cannot be parallelized: a lock that must be held, a shared resource that admits one writer, a decision that requires a single authoritative voice. As {% katex() %}N{% end %} grows, this serial fraction becomes the throughput ceiling.

<details>
<summary>Definition 1 (Contention Coefficient): the serial fraction that limits parallel speedup</summary>

**Definition 1** (Contention Coefficient). The contention coefficient {% katex() %}\alpha \in [0, 1){% end %} is the fraction of total work that is strictly serial. Under Amdahl's Law, maximum speedup is bounded by {% katex() %}1 / \alpha{% end %} regardless of the number of nodes.

{% katex(block=true) %}
X_{\text{Amdahl}}(N) = \frac{N}{1 + \alpha(N - 1)}
{% end %}

At {% katex() %}\alpha = 0{% end %}, speedup is linear. At {% katex() %}\alpha = 0.1{% end %}, maximum speedup is 10 regardless of {% katex() %}N{% end %}.

</details>

> The contention coefficient is the fraction of your workload that forces everyone to wait in line. A database serializes on the lock guarding the write-ahead log. A human team queues at the architecture review that every design must clear, and an agent system stalls on the shared context window that admits one writer at a time. Everything else can run in parallel, yet this serial fraction gates the whole system.

<span id="def-2"></span>

The coherency coefficient measures the pairwise synchronization cost. When any node updates its private state, every other node sharing that state must receive and reconcile the change. The number of such pairs grows as {% katex() %}N(N-1)/2{% end %}, which is why coherency drives throughput retrograde and contention does not.

<details>
<summary>Definition 2 (Coherency Coefficient): the pairwise cost of maintaining mutual consistency</summary>

**Definition 2** (Coherency Coefficient). The coherency coefficient {% katex() %}\kappa \geq 0{% end %} is the per-pair synchronization cost. The USL throughput function under both contention and coherency is:

{% katex(block=true) %}
X(N) = \frac{N}{1 + \alpha(N - 1) + \kappa N(N - 1)}
{% end %}

When {% katex() %}\kappa > 0{% end %}, {% katex() %}X(N){% end %} has a maximum at finite {% katex() %}N{% end %} and declines beyond it, which is throughput retrograde.

</details>

> The coherency coefficient is the tax paid every time two nodes must agree. Hardware pays it in cache invalidation messages crossing the memory bus. A human team pays it in the Slack thread where two engineers discover they built the same abstraction differently. An agent system pays it in tokens whenever Agent B reads Agent A's output to check for contradictions against its own reasoning. Because that tax is per pair, doubling the team roughly quadruples the bill.

{% katex() %}\kappa{% end %} varies. It depends on topology, communication protocol, and, as developed next, the epistemic distance between nodes. The USL as originally formulated treats {% katex() %}\kappa{% end %} as a fixed hardware parameter. Extending it to human and AI systems requires making {% katex() %}\kappa{% end %} a function of the knowledge and interpretive stance of each pair.

---

The USL predicts a throughput peak. The position of that peak determines the maximum useful team size, the point beyond which adding capacity makes the system worse.

<span id="prop-1"></span>

<details>
<summary>Proposition 1 (Scalability Ceiling): the maximum useful team size is computable from contention and coherency</summary>

**Proposition 1** (Scalability Ceiling). Given contention coefficient {% katex() %}\alpha{% end %} and coherency coefficient {% katex() %}\kappa > 0{% end %}, the throughput function {% katex() %}X(N){% end %} achieves its maximum at:

{% katex(block=true) %}
N_{\max} = \sqrt{\frac{1 - \alpha}{\kappa}}
{% end %}

Every added node past {% katex() %}N_{\max}{% end %} pushes {% katex() %}X(N){% end %} below {% katex() %}X(N_{\max}){% end %} and places the system in throughput retrograde.

**Proof sketch.** Differentiate {% katex() %}X(N){% end %} with respect to {% katex() %}N{% end %} and set {% katex() %}dX/dN = 0{% end %}. The numerator vanishes when {% katex() %}1 - \alpha - \kappa N^2 = 0{% end %}, so {% katex() %}N^2 = (1 - \alpha)/\kappa{% end %}. The second derivative is negative at that root, which confirms a maximum.

</details>

> Before you hire or spawn a team, the formula fixes a ceiling beyond which each added node destroys more throughput in coordination overhead than it contributes in parallel work. Using the calibrated layer parameters developed in the sections below (see the Three Curves summary), a hardware cluster at {% katex() %}\alpha = 0.02{% end %} and {% katex() %}\kappa = 0.0003{% end %} peaks near 57 cores. A human team at {% katex() %}\alpha = 0.10{% end %} and effective coherency {% katex() %}\kappa_{\text{eff}} = 0.0083{% end %} peaks near 10 engineers, while an LLM agent swarm at {% katex() %}\alpha = 0.15{% end %} and {% katex() %}\kappa_{\text{eff}} = 0.025{% end %} peaks near 6 agents. The equation stays the same while the constants change by two orders of magnitude.

---

### The Epistemic Extension

The original USL assumes {% katex() %}\kappa{% end %} is a hardware constant, a property of the bus protocol, the cache coherence mechanism and the network fabric. This assumption holds for CPU cores, where every core interprets a cache line identically. It breaks for human teams and AI agents, where each node interprets the same shared artifact (a specification, a codebase, a prompt) differently.

The cost of synchronization between two nodes depends on how much common ground they share. Two engineers who have worked together for years on the same codebase synchronize cheaply: a sentence conveys what would take a paragraph between strangers. Two engineers from different domains, using the same words to mean different things, pay an enormous synchronization premium, and may not detect the misalignment until it surfaces as a production bug.

<span id="def-3"></span>

<details>
<summary>Definition 3 (Common Ground Coefficient): the shared epistemic substrate between two nodes</summary>

**Definition 3** (Common Ground Coefficient). For nodes {% katex() %}i{% end %} and {% katex() %}j{% end %} with knowledge bases {% katex() %}K_i{% end %} and {% katex() %}K_j{% end %} and interpretive stances {% katex() %}\tau_i{% end %} and {% katex() %}\tau_j{% end %}, the common ground coefficient is:

{% katex(block=true) %}
\mathrm{\mathrm{CG}}(i, j) = J(K_i, K_j) \times \text{alignment}(\tau_i, \tau_j)
{% end %}

where {% katex() %}J(K_i, K_j) = |K_i \cap K_j| / |K_i \cup K_j|{% end %} is the {% term(url="https://en.wikipedia.org/wiki/Jaccard_index", def="Jaccard similarity: size of the intersection of two sets divided by the size of their union, measuring set overlap from 0 to 1") %}Jaccard similarity{% end %} of knowledge bases, and {% katex() %}\text{alignment}(\tau_i, \tau_j) = 1 - |\tau_i - \tau_j| / \tau_{\max}{% end %} measures how similarly the nodes interpret shared knowledge. {% katex() %}\mathrm{\mathrm{CG}} \in [0, 1]{% end %}, where 1 means perfect overlap in both knowledge and interpretation and 0 means complete disjointness.

*Namespace note: {% katex() %}\tau{% end %} throughout this post denotes the **epistemic temperature parameter**, the degree to which a node applies creative or divergent interpretation to shared artifacts. For LLM agents, this maps directly to the softmax temperature of the sampling distribution. For human nodes, it represents the agent's interpretive stance calibrated on a [0, 1.5] scale, which is also where {% katex() %}\tau_{\max}{% end %} in the alignment formula above is fixed for every worked example in this post. This usage is independent of other distributed-systems variables that conventionally share the symbol, such as consensus termination thresholds, translation fidelity coefficients, or timeout constants in governance protocols. Where ambiguity could arise in cross-framework derivations, the subscript {% katex() %}\tau_{\text{ep}}{% end %} may be substituted without loss of meaning.*

*Approximation note: Jaccard similarity applies directly when knowledge bases are discrete sets, such as retrieved document chunks in a RAG system. For LLM knowledge bases represented as continuous weight spaces, actual epistemic overlap scales with distance in the latent manifold. Similarly, temperature affects softmax entropy logarithmically, so a small increase at {% katex() %}\tau = 0.2{% end %} shifts the output distribution far more than the same increase at {% katex() %}\tau = 1.2{% end %}. The linear alignment formula {% katex() %}1 - |\tau_i - \tau_j| / \tau_{\max}{% end %} is a tractable approximation. True epistemic divergence is nonlinear and scales with the {% term(url="https://en.wikipedia.org/wiki/Kullback%E2%80%93Leibler_divergence", def="Kullback-Leibler divergence: an asymmetric measure of how one probability distribution differs from a reference distribution") %}KL divergence{% end %} between the agents' output distributions, which tracks softmax entropy differences. This model uses the linear form for the same reason the USL uses a polynomial denominator, capturing the qualitative structure with computable inputs.*

</details>

> Common ground is the measured overlap between what two nodes know and how they interpret it, which is narrower than general "communication skill." A backend engineer and a frontend engineer may both know an API contract, so their Jaccard overlap is high. If one reads that contract as a stability guarantee and the other reads it as a versioned interface, their alignment is low, and every synchronization costs more than their shared vocabulary suggests.

<span id="def-4"></span>

The mean common ground across all pairs determines the effective coherency cost for the entire team.

<details>
<summary>Definition 4 (Effective Coherency Coefficient): the team-wide coordination tax adjusted for epistemic overlap</summary>

**Definition 4** (Effective Coherency Coefficient). Given a base coherency cost {% katex() %}\kappa_{\text{base}}{% end %} (the hardware or protocol minimum) and the mean pairwise common ground {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %}, the effective coherency coefficient is:

{% katex(block=true) %}
\kappa_{\text{eff}} = \frac{\kappa_{\text{base}}}{\overline{\mathrm{\mathrm{CG}}}}
{% end %}

where:

{% katex(block=true) %}
\overline{\mathrm{\mathrm{CG}}} = \frac{2}{N(N-1)} \sum_{i < j} \mathrm{\mathrm{CG}}(i, j)
{% end %}

When {% katex() %}\overline{\mathrm{\mathrm{CG}}} \to 1{% end %}, the team approaches hardware-level coherency cost. When {% katex() %}\overline{\mathrm{\mathrm{CG}}} \to 0{% end %}, effective coherency diverges, and coordination becomes impossible at any communication bandwidth.

</details>

> The effective coherency coefficient is what {% katex() %}\kappa{% end %} actually costs your team. A team of five generalists with high knowledge overlap might hold {% katex() %}\overline{\mathrm{\mathrm{CG}}} = 0.8{% end %}, so {% katex() %}\kappa_{\text{eff}} = 1.25 \kappa_{\text{base}}{% end %}, close to the hardware minimum. A team of five deep specialists with disjoint expertise might drop to {% katex() %}\overline{\mathrm{\mathrm{CG}}} = 0.2{% end %}, where {% katex() %}\kappa_{\text{eff}} = 5\kappa_{\text{base}}{% end %} and coordination costs five times the base rate. Since {% katex() %}N_{\max} \propto \sqrt{\overline{\mathrm{\mathrm{CG}}}}{% end %} at fixed {% katex() %}\alpha{% end %} and {% katex() %}\kappa_{\text{base}}{% end %}, the scalability ceiling drops by {% katex() %}\sqrt{0.8/0.2} = 2{% end %} going from the generalist team to the specialist team. Specialist teams come out smaller because the square root of their common ground is smaller.

---

### The Extended USL

Combining the epistemic extension with the original USL yields the full throughput function.

<span id="def-5"></span>

<details>
<summary>Definition 5 (Extended USL): throughput as a function of team size, knowledge overlap, and interpretive diversity</summary>

**Definition 5** (Extended USL). For a team of {% katex() %}N{% end %} nodes with contention {% katex() %}\alpha{% end %}, base coherency {% katex() %}\kappa_{\text{base}}{% end %}, knowledge bases {% katex() %}\{K_i\}{% end %}, and interpretive stances {% katex() %}\{\tau_i\}{% end %}:

{% katex(block=true) %}
X(N, \tau, K) = \frac{N}{1 + \alpha(N - 1) + \kappa_{\text{eff}}(\tau, K) \cdot N(N - 1)}
{% end %}

where {% katex() %}\kappa_{\text{eff}}{% end %} is computed from the mean common ground as in Definition 4. The scalability ceiling becomes:

{% katex(block=true) %}
N_{\max} = \sqrt{\frac{(1 - \alpha) \cdot \overline{\mathrm{\mathrm{CG}}}}{\kappa_{\text{base}}}}
{% end %}

The ceiling holds {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %} fixed at the current team's value. When each added node dilutes common ground, the true peak arrives earlier, so the formula gives an upper bound.

</details>

> The extended USL says your maximum team size is proportional to the square root of how much your team members share in knowledge and interpretation. Hiring five specialists who each know something nobody else knows lowers {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %} and contracts your scalability ceiling, however much it looks like pooling diverse expertise. The design response is to invest in structures that raise {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %} without collapsing diversity: shared documents, rotation programs, pair programming, and architectural decision records all raise common ground directly.

> **Cognitive Map: Foundations.** The USL captures two degradation terms: serial bottleneck and pairwise coherency. Coherency drives retrograde because it grows quadratically with team size. The common ground coefficient measures the epistemic overlap that modulates coherency cost. Effective coherency is the base cost divided by mean common ground, so less overlap means more expensive coordination. The extended USL combines all three into a single throughput function with a computable team size ceiling, and each layer below calibrates the same equation.

---

## Layer 1. Hardware Coherency: Epistemology at Zero Temperature

The cleanest instantiation of {% katex() %}\kappa{% end %} exists inside your CPU. When a core writes to a cache line, every other core holding a copy of that line must be notified. The {% term(url="https://en.wikipedia.org/wiki/MESI_protocol", def="MESI protocol: a cache coherence protocol where each cache line is in one of four states (Modified, Exclusive, Shared, or Invalid), ensuring all cores observe a consistent memory view") %}MESI protocol{% end %} governs this: each cache line exists in one of four states (Modified, Exclusive, Shared, Invalid), and transitions between states require messages on the interconnect bus {{ cite(ref="2", title="Papamarcos & Patel (1984). A Low-Overhead Coherence Solution for Multiprocessors with Private Cache Memories") }}.

Hardware coherency is the ideal starting point for its epistemic simplicity more than its speed. Every core interprets a cache line identically, with no room for ambiguity or for "well, it depends on context." The knowledge base of every core is the same instruction set architecture. Because every core is deterministic ({% katex() %}\tau = 0{% end %}), the common ground coefficient between any two cores equals 1:

{% katex(block=true) %}
\mathrm{\mathrm{CG}}_{\text{hardware}}(i, j) = J(K_i, K_j) \times \text{alignment}(0, 0) = 1 \times 1 = 1
{% end %}

Therefore {% katex() %}\kappa_{\text{eff}} = \kappa_{\text{base}}{% end %}: the effective coherency cost equals the raw hardware cost, with no epistemic tax. Even when interacting nodes agree completely on what shared state means, they still pay this coordination floor.

The MESI state machine is a solved epistemology. When Core 0 writes to address {% katex() %}A{% end %}, the bus snoops all other caches. Any core holding {% katex() %}A{% end %} in Shared or Exclusive state must invalidate its copy, a core holding it in Modified writes it back first and then invalidates, and Core 0 transitions to Modified. One bus transaction completes the transition in bounded latency with nothing to negotiate or misread. Read as a whole, the MESI transition diagram shows that perfect coordination is achievable when {% katex() %}\mathrm{\mathrm{CG}} = 1{% end %}.

{% mermaid() %}
flowchart LR
    classDef state fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    I[Invalid]:::state -->|Read: another cache holds it| S[Shared]:::state
    I -->|Read: no other cache holds it| E[Exclusive]:::state
    I -->|Write: bus read-exclusive| M[Modified]:::state
    S -->|Write: invalidate others| M
    S -->|Snoop write: peer invalidation| I
    M -->|Snoop read: writeback and share| S
    M -->|Evict: writeback to memory| I
    E -->|Write: silent upgrade| M
    E -->|Snoop read: transition to shared| S
    E -->|Evict: discard clean line| I
    E -->|Snoop write: invalidate| I
    M -->|Snoop write: writeback and invalidate| I
{% end %}

> Each node is a cache line state on one core, and each arrow is a bus transaction with deterministic cost. The critical path is Shared-to-Modified (a write to shared data): it invalidates every other core's copy, so its cost scales with the number of sharers. That per-pair consistency tax, paid in nanoseconds on a memory bus, is {% katex() %}\kappa{% end %} in silicon.

The hardware USL calibration gives concrete {% katex() %}N_{\max}{% end %} values. For a multi-core processor with {% katex() %}\alpha \approx 0.02{% end %} (a minimal serial fraction, since most work is parallelizable) and {% katex() %}\kappa_{\text{base}} \approx 0.0003{% end %} (an illustrative value chosen for this post):

{% katex(block=true) %}
N_{\max}^{\text{hardware}} = \sqrt{\frac{1 - 0.02}{0.0003}} \approx 57
{% end %}

Snooping buses saturate as the number of sharers grows, which is why large multiprocessors moved to directory-based coherence and why many workloads scale out across machines. The 57 follows from the illustrative {% katex() %}\kappa{% end %}, so a measured {% katex() %}\kappa{% end %} for a given machine moves it.

> Hardware is the proof of concept for the whole post. CPU cores share a cache line at {% katex() %}\mathrm{\mathrm{CG}} = 1{% end %}, pay the minimum coherency cost, and still hit a wall, near 57 cores at this calibration. Once nodes disagree on what shared state means, as human teams do, the effective coherency tax rises and the ceiling drops well below 57.

> **Cognitive Map: Layer 1.** MESI is epistemology at zero temperature: no interpretive variance, perfect common ground, deterministic cost. The coherency coefficient is a hardware constant measured in bus transactions. Even at this floor, the quadratic term produces a finite scalability ceiling. Every subsequent layer inherits this structure but pays a higher effective cost because common ground is less than 1.

---

## Layer 2. Human Teams: Wittgenstein on the Standup Call

The philosopher Ludwig Wittgenstein spent his career investigating how two minds operating on private internal representations achieve enough shared meaning to coordinate action, concluding that meaning comes from use within {% term(url="https://en.wikipedia.org/wiki/Language_game_(philosophy)", def="Language game: Wittgenstein's concept that the meaning of a word is determined by the rules of the social practice in which it is used, with no abstract object it refers to") %}language games{% end %} played inside a {% term(url="https://en.wikipedia.org/wiki/Form_of_life_(philosophy)", def="Form of life: the shared background of practices, assumptions, and agreements that make communication possible within a community") %}form of life{% end %}, a direct analogue to the common ground coefficient {{ cite(ref="3", title="Wittgenstein (1953). Philosophical Investigations") }}.

When a backend engineer says "the service is down," they mean the process exited or the health check is failing. When a product manager says the same words, they mean customers are complaining. The sentence is the same and the language game differs. The Jaccard overlap of their knowledge bases may be substantial, since both know what the service does, but the alignment of their interpretive stances is low. Every standup where these two synchronize costs more tokens (in the information-theoretic sense) than a standup between two backend engineers who share both knowledge and interpretation.

Neither of them communicated badly: the gap is a structural property of epistemic diversity, and it has a direct, measurable effect on the coherency coefficient.

### Dunbar Layers as Empirical Calibration

Robin Dunbar's research on primate social group sizes provides the empirical anchor for human {% katex() %}\kappa{% end %}. The 1992 paper regressed group size on neocortex ratio across 38 primate genera {{ cite(ref="4", title="Dunbar (1992). Neocortex Size as a Constraint on Group Size in Primates") }}. The 1993 paper extrapolated that regression to a human group size near 150 {{ cite(ref="5", title="Dunbar (1993). Coevolution of Neocortex Size, Group Size and Language in Humans") }}, and later work described nested layers of roughly 5, 15, 50, and 150. Each layer sets a coherency boundary, the maximum number of relationships at a given depth of mutual model that a human brain can maintain. Lindenfors, Wartel, and Lind reanalyzed the primate dataset in 2021 and found much wider confidence intervals around 150 {{ cite(ref="6", title="Lindenfors, Wartel & Lind (2021). 'Dunbar's number' deconstructed") }}, though the nested layers remain a standard empirical heuristic for human social scaling.

The innermost layer of roughly 5 people holds high {% katex() %}\mathrm{\mathrm{CG}}{% end %}, combining deep mutual knowledge with shared interpretation and low synchronization cost: a pair-programming partner, a war-room incident team, or a founding engineering group. At this scale, {% katex() %}\kappa_{\text{eff}}{% end %} is low enough that flat coordination works.

The next layer, roughly 15, is where {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %} begins to drop, because people no longer know each other's work in detail. Synchronization requires explicit artifacts: meeting notes, design documents, status updates. The coherency cost increases measurably. The two-pizza team heuristic records the same {% katex() %}\kappa{% end %} observation as a cultural rule.

At 50 people, Dunbar's clan layer, flat coordination becomes structurally impossible. The number of pairwise channels is {% katex() %}50 \times 49 / 2 = 1{,}225{% end %}. No standup can service 1,225 synchronization edges. Hierarchy becomes a graph-theoretic necessity, whatever the management preference: replace {% katex() %}O(N^2){% end %} edges with {% katex() %}O(N){% end %} edges by routing coordination through intermediate nodes.

<span id="def-6"></span>

<details>
<summary>Definition 6 (Coordination Edge Count): the topology tax on synchronization</summary>

**Definition 6** (Coordination Edge Count). The number of pairwise coordination channels required under different topologies:

{% katex(block=true) %}
m_{\text{flat}} = \frac{N(N-1)}{2} \qquad m_{\text{tree}} = N - 1
{% end %}

For a tree with branching factor {% katex() %}k{% end %}, each internal node coordinates with at most {% katex() %}k{% end %} children and 1 parent. Total coordination edges equal {% katex() %}N - 1{% end %}, independent of the branching factor {% katex() %}k{% end %}, so the exact ratio {% katex() %}m_{\text{flat}} / m_{\text{tree}} = N/2{% end %} holds for every {% katex() %}N \geq 2{% end %}.

</details>

> A flat team of 20 engineers maintains {% katex() %}20 \times 19 / 2 = 190{% end %} coordination edges. A tree-structured organization of the same 20 engineers, with team leads of 5, maintains 19 edges. The coordination tax drops by a factor of 10. What looks like added management overhead removes 171 synchronization channels that nobody was servicing anyway. The flat team was a fully connected mesh in disguise, with most edges carrying zero bandwidth and accumulating silent drift.

### Conway's Law as Graph Homomorphism

Melvin Conway observed that organizations produce system designs mirroring their communication structures. Matsutani and three coauthors formalized that relationship as a {% term(url="https://en.wikipedia.org/wiki/Graph_homomorphism", def="Graph homomorphism: a structure-preserving map between two graphs that sends adjacent nodes in the source graph to adjacent nodes in the target graph") %}graph homomorphism{% end %} {{ cite(ref="7", title="Matsutani et al. (2023). Conway's law, revised from a mathematical viewpoint") }}:

{% katex(block=true) %}
\varphi: G_{\text{org}} \to G_{\text{system}}
{% end %}

The homomorphism {% katex() %}\varphi{% end %} maps teams to modules and communication channels to interfaces. Conway's Law says this mapping exists. The epistemic extension says something Conway did not: the mapping is valid only when the common ground coefficient along every organizational edge exceeds a coordination threshold.

<span id="epistemic-conway"></span>

<details>
<summary>Model assumption (Epistemic Conway Constraint): structural validity requires minimum common ground on every communication edge</summary>

**Model assumption** (Epistemic Conway Constraint). The organizational homomorphism {% katex() %}\varphi: G_{\text{org}} \to G_{\text{system}}{% end %} produces a correct system decomposition only if, for every edge {% katex() %}(i, j){% end %} in {% katex() %}G_{\text{org}}{% end %}:

{% katex(block=true) %}
\mathrm{\mathrm{CG}}(i, j) \geq \theta_{\text{coord}}
{% end %}

where {% katex() %}\theta_{\text{coord}}{% end %} is the minimum common ground required for the shared interface to be specified unambiguously. When {% katex() %}\mathrm{\mathrm{CG}}(i, j) < \theta_{\text{coord}}{% end %}, the interface between modules {% katex() %}\varphi(i){% end %} and {% katex() %}\varphi(j){% end %} is under-specified: each team implements its side of the contract against a different interpretation, and integration reveals the mismatch.

**Rationale.** Suppose {% katex() %}\mathrm{\mathrm{CG}}(i, j) < \theta_{\text{coord}}{% end %} and the interface is correctly specified. Then there exist terms in the interface contract that {% katex() %}i{% end %} and {% katex() %}j{% end %} interpret differently (low common ground means that their shared knowledge, their interpretive alignment, or both fall short). Both implement according to their interpretation. The implementations are individually correct and mutually inconsistent, which contradicts the assumption that the interface specification was unambiguous. The argument follows from how {% katex() %}\theta_{\text{coord}}{% end %} is defined, the level below which ambiguity appears, so the statement is a modeling assumption and has no proof of its own. Its content is the claim that such a threshold exists per edge and can be estimated, which Step 5 of the decision framework turns into a heuristic.

</details>

> Conway's Law explains why your system architecture mirrors your org chart. The epistemic extension explains why mirroring the org chart falls short: if the teams on either side of an API boundary do not share enough common ground, they will build two correct implementations of two different contracts. You will discover this in integration testing or, more commonly, in production. Structurally valid org charts with epistemically invalid edges are a common cause of "but it works on my machine" at the organizational scale.

### Role-Weighted Error Costs

Coordination failures differ in cost. A synchronization failure between two backend engineers produces a bug. A synchronization failure between the security architect and the team building the authentication module produces a vulnerability. The cost of coordination failure must be weighted by the role of the nodes involved.

<span id="def-7"></span>

<details>
<summary>Definition 7 (Role-Weighted Interaction Graph): coordination edges weighted by error consequence</summary>

**Definition 7** (Role-Weighted Interaction Graph). Each node {% katex() %}i{% end %} carries a tuple {% katex() %}(K_i, \tau_i, r_i, c_i){% end %}: knowledge base, interpretive stance, role, and error cost weight. The weight of the coordination edge between {% katex() %}i{% end %} and {% katex() %}j{% end %} is:

{% katex(block=true) %}
w_{ij} = f\!\left(\text{freq}_{ij},\; c_i \times c_j,\; \kappa_{\text{eff}}(i, j)\right)
{% end %}

where {% katex() %}\text{freq}_{ij}{% end %} is communication frequency and {% katex() %}c_i{% end %} is the cost of an error in role {% katex() %}r_i{% end %} propagating to production, and {% katex() %}\kappa_{\text{eff}}(i, j) = \kappa_{\text{base}} / \mathrm{\mathrm{CG}}(i, j){% end %} is the pairwise form of Definition 4. Total coordination cost:

{% katex(block=true) %}
C_{\text{total}} = \sum_{i < j} w_{ij}
{% end %}

Under flat topology: {% katex() %}C_{\text{flat}} = O\!\left(N^2 \cdot \overline{w}\right){% end %}. Under hierarchy with branching factor {% katex() %}k{% end %}, where the members of each subtree still coordinate with one another: {% katex() %}C_{\text{tree}} = O\!\left(N \cdot k \cdot \overline{w}_{\text{level}}\right){% end %}. The tree edges alone number {% katex() %}N - 1{% end %} (Definition 6), and the flat coordination inside each subtree of size {% katex() %}k{% end %} adds the rest.

</details>

> The role-weighted graph makes explicit what every experienced engineering leader knows implicitly: the security architect must be on a short coordination edge with every team that handles credentials, regardless of how the org chart is drawn. The interaction graph captures the *actual* synchronization topology, weighted by the damage of a misunderstanding between each pair. The org chart only approximates it, and drawing an org chart without mapping the interaction graph first leaves high-cost edges unmanaged.

### Accountability and Nash Equilibrium

Game theory provides a formal basis for why accountability structures affect coordination cost. In a flat team with no designated decision authority, every design decision is a coordination game with {% katex() %}N{% end %} players. The {% term(url="https://en.wikipedia.org/wiki/Nash_equilibrium", def="Nash equilibrium: a strategy profile in a game where no player can improve their outcome by changing strategy unilaterally") %}Nash equilibrium{% end %} of such a game, where no player can unilaterally improve their outcome, can be Pareto-suboptimal. Either everyone waits for someone else to decide, or everyone decides independently and discovers the conflict at integration time.

Hierarchy introduces a mechanism designer, the team lead, who restructures the game from {% katex() %}N{% end %}-player simultaneous coordination to a sequence of {% katex() %}k{% end %}-player games, each with a designated tiebreaker. The Nash equilibrium of the restructured game is Pareto-superior: decisions are made faster, conflicts are detected earlier, and the total coordination cost drops from quadratic to linear in {% katex() %}N{% end %}.

The argument is for designated merge authorities, which is a narrower thing than command-and-control management: nodes in the interaction graph that resolve ambiguity at bounded cost before it propagates through the mesh. The merge authority earns its value from its topological position, whatever its wisdom.

> **Cognitive Map: Layer 2.** Human teams pay a higher effective coherency cost than hardware because common ground is less than 1. Wittgenstein's language games explain why: meaning depends on shared practice, and shared vocabulary does not supply it. Dunbar layers provide empirical calibration: flat coordination breaks at team sizes consistent with {% katex() %}N_{\max}{% end %} predictions. Conway's Law is necessary, and the epistemic extension adds a common ground floor for valid interfaces. Role-weighted edges make error costs explicit, and game theory shows that hierarchy, read as mechanism design, is Pareto-improving. The AI layer inherits all of this structure, with temperature as the epistemic parameter.

---

## Layer 3. AI Agent Systems: Temperature as Epistemological Stance

LLM agents introduce a property that neither CPU cores nor human engineers possess: the interpretive stance is a tunable parameter. The sampling temperature {% katex() %}\tau{% end %} literally controls how much an agent's output distribution diverges from the mode of the training distribution. At {% katex() %}\tau \to 0{% end %}, the agent behaves like a CPU core: deterministic, with zero variance and maximum coherency. At {% katex() %}\tau > 1{% end %}, the agent samples from the tails of the distribution, with high variance, high novelty and low coherency with other agents sampling from the same distribution at different temperatures.

This makes the common ground coefficient directly measurable for AI agent systems. Two agents with identical knowledge bases (same model, same context window) but different temperatures have:

{% katex(block=true) %}
\mathrm{\mathrm{CG}}_{\text{AI}}(i, j) = 1 \times \text{alignment}(\tau_i, \tau_j) = 1 - \frac{|\tau_i - \tau_j|}{\tau_{\max}}
{% end %}

For two agents with the same temperature, {% katex() %}\mathrm{\mathrm{CG}} = 1{% end %}, which matches hardware-level coherency. For agents at {% katex() %}\tau_1 = 0.2{% end %} and {% katex() %}\tau_2 = 1.1{% end %} (a conservative analyst and an exploratory brainstormer), {% katex() %}\mathrm{\mathrm{CG}} = 0.4{% end %} and {% katex() %}\kappa_{\text{eff}} = 2.5\kappa_{\text{base}}{% end %}, shrinking {% katex() %}N_{\max}{% end %} by a factor of {% katex() %}\sqrt{2.5} \approx 1.58{% end %}.

When agents have different context windows or different retrieved document sets, the Jaccard term drops below 1 as well. A RAG-augmented agent system where each agent retrieves different documents has both low knowledge overlap and potentially divergent interpretive stances, a double penalty on {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %}.

### Hallucination as Byzantine Fault

A hallucinating agent keeps running and errs with high confidence and internally consistent justification, the classic signature of a {% term(url="https://en.wikipedia.org/wiki/Byzantine_fault", def="Byzantine fault: a failure mode where a node produces arbitrary (including plausible but incorrect) outputs while appearing to function correctly to external observers") %}Byzantine fault{% end %}. Unlike a crash fault, which is self-announcing, a Byzantine fault produces output that looks correct to every other node in the system. In a multi-agent swarm, this error propagates: peer nodes ingest the confident falsehood as ground truth, compounding it across downstream reasoning steps.

<span id="def-8"></span>

<details>
<summary>Definition 8 (Byzantine Expected Loss): the damage from trusting a hallucinating node, weighted by role and topology</summary>

**Definition 8** (Byzantine Expected Loss). The expected loss from trusting node {% katex() %}i{% end %} is:

{% katex(block=true) %}
L_i = c_i \times P(\text{hallucination}_i) \times \text{propagation}(\text{topology})
{% end %}

where {% katex() %}c_i{% end %} is the error cost weight of role {% katex() %}r_i{% end %}, {% katex() %}P(\text{hallucination}_i){% end %} is the per-step hallucination probability, and the propagation factor depends on topology:

{% katex(block=true) %}
\text{propagation}_{\text{flat}} = N - 1 \qquad \text{propagation}_{\text{tree}} \leq k
{% end %}

In a flat mesh, a hallucinating node's output is visible to all {% katex() %}N - 1{% end %} peers. In a tree with branching factor {% katex() %}k{% end %}, the hallucination propagates to at most {% katex() %}k{% end %} children before the parent node (the merge authority) can detect and quarantine it. The flat count covers peer contamination for {% katex() %}N \geq 2{% end %}. A lone agent passes its error straight to the human, so its propagation factor is 1.

</details>

> In a flat four-agent system, one hallucination contaminates three peer agents. In a four-agent tree where a coordinator mediates between leaves, a faulty leaf reaches only the coordinator before quarantine, keeping the remaining peers clean. With the same number of agents and the same hallucination rate, the damage differs. The topology is a containment parameter, and for LLM agents, where errors compound across reasoning steps (a chain with 95% per-step accuracy collapses to under 60% end-to-end reliability across 10 steps), containment is a hard structural constraint.

<span id="update-2"></span>

This containment model assumes the fault is a minority, chosen adversarially, the classical Byzantine precondition. A committee of same-family LLMs can fail the other way: an honest, correlated *majority* converges confidently on the same wrong answer, so an outlier-resistant rule built to distrust the minority discards the correct answer along with the noise. The {% katex() %}k{% end %}-branching containment bound above holds for adversarial or independent random faults, while the correlated-majority case breaks it and stays unbounded in this post.

### The Empirical Evidence: Retrograde in Production

Benchmark measurements show the accuracy counterpart of throughput retrograde. Yubin Kim and coauthors measured multi-agent scaling across six agentic benchmarks in 260 configurations {{ cite(ref="8", title="Kim et al. (2025). Towards a Science of Scaling Agent Systems") }}. The revised version of their paper reports a regression coefficient of {% katex() %}\beta = -0.236{% end %} ({% katex() %}p = 0.004{% end %}) for what they term a capability ceiling: once single-agent accuracy exceeds roughly 45%, adding agents produces negative returns.

The OrgAgent framework demonstrates the hierarchy solution constructively {{ cite(ref="9", title="Wang et al. (2026). OrgAgent: Organize Your Multi-Agent System like a Company") }}. Structuring agents into governance, execution, and compliance layers with role specialization and designated merge authorities raised the F1 score of OrgAgent's GPT-OSS-120B configuration by 102.73% over a flat multi-agent system on SQuAD 2.0 while cutting token consumption by 74.52%.

That is a large effect for a single benchmark configuration. A 74.52% reduction in token consumption means the hierarchical topology spent about a quarter of the flat baseline's tokens on that task, and in a flat baseline much of that spend is agents reading one another's output. In USL terms, the transition from flat to hierarchy reduced {% katex() %}\kappa_{\text{eff}}{% end %} substantially, consistent with the edge-count reduction from {% katex() %}N(N-1)/2{% end %} to {% katex() %}N - 1{% end %}.

Gartner recorded a 1,445% increase in client inquiries about multi-agent systems between Q1 2024 and Q2 2025, which measures practitioner urgency and says little about adoption {{ cite(ref="10", title="Coshow & Zamanian, Gartner (Dec 2025). Multiagent Systems in Enterprise AI") }}. If the default deployment pattern is flat-mesh coordination, the default outcome will be throughput retrograde at scale, as the USL predicts.

### The Multiplication Condition

Adding an agent helps the collective only under strict conditions. In 1785, the Marquis de Condorcet formalized the binary-vote version: when each juror is independently right with probability above 0.5, the majority's accuracy approaches 1 as the jury grows {{ cite(ref="11", title="Condorcet (1785). Essai sur l'Application de l'Analyse à la Probabilité des Décisions Rendues à la Pluralité des Voix") }}. Multi-agent systems need three conditions to hold at once.

<span id="prop-2"></span>

<details>
<summary>Model assumption (Multiplication Condition): when adding nodes improves collective performance</summary>

**Model assumption** (Multiplication Condition, Condorcet Generalized). The collective output can exceed the output of an individual of the same competence, and of the best individual when competences are comparable, only if all three conditions hold simultaneously:

1. **Baseline competence:** {% katex() %}P(\text{individual correct}) > 0.5{% end %}, so each agent beats chance.
2. **Error decorrelation:** {% katex() %}\text{Corr}(\varepsilon_i, \varepsilon_j) < 1{% end %} for all pairs, so errors are less than perfectly correlated.
3. **Coordination feasibility:** {% katex() %}\mathrm{\mathrm{CG}}(i, j) \geq \theta_{\text{coord}}{% end %} for all connected pairs, providing enough common ground to merge outputs.

The three are necessary and fall short of sufficient: correlation must also sit far enough below 1 for the competence level, and the merge must preserve the majority signal. Violating any single condition makes addition harmful. Condition (2) and (3) are in direct tension: maximizing error decorrelation requires diverse stances (low {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %}), while minimizing coordination cost requires shared ground (high {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %}).

**Rationale.** Each condition is taken from an earlier source or from the model, so the statement is an assumption and is not derived here. Baseline competence is the classical Condorcet requirement. Error decorrelation follows from Hong and Page (2004): perfectly correlated errors produce no diversity benefit because the group makes the same mistake as the individual {{ cite(ref="12", title="Hong & Page (2004). Groups of Diverse Problem Solvers Can Outperform Groups of High-Ability Problem Solvers") }}. Coordination feasibility is the epistemic extension, the same threshold the Epistemic Conway Constraint assumes: without sufficient common ground, the merge operation itself introduces errors that dominate the diversity benefit.

**Empirical violation note (LLM ensembles).** Elliot Kim and three coauthors evaluated errors across hundreds of LLMs and found that LLM ensembles violate condition (2) by default {{ cite(ref="13", title="Kim, E., Garg, A., Peng, K. & Garg, N. (2025). Correlated Errors in Large Language Models, ICML 2025") }}. Models trained on overlapping corpora with similar alignment pipelines converge on the same wrong answers well above chance: when two models are both wrong, they agree on the same incorrect answer roughly 60% of the time on the Helm leaderboard questions, where picking among the wrong answers at random would agree a third of the time. Pairs of individually more accurate models exhibit *higher* error correlation, consistent with stronger training converging on overlapping failure modes. Shared pre-training data and RLHF pipelines make knowledge bases {% katex() %}K_i{% end %} and {% katex() %}K_j{% end %} projections of one underlying corpus through similar objectives, far from independent draws.

Consequently, **condition (2) cannot be assumed and must be structurally manufactured.** Spawning more agents from the same model family scales token costs without reducing error correlation and often compounds it. Decorrelation requires topology-level intervention: assigning adversarial roles (a critic tasked with finding flaws in a generator's output), mixing base architectures where available, and separating sampling temperatures. Running a test agent at {% katex() %}\tau = 0{% end %} against a coder agent at {% katex() %}\tau = 0.4{% end %} widens the gap between their output distributions, lowering the chance both land on the same error. The Team-Swarm Hybrid's role differentiation exists for that mathematical reason: condition (2) depends on it.

</details>

<span id="update-1"></span>

Stating independence as a precondition does not supply it. Three questions stay open beyond this post: how much correlation erodes the naive Condorcet gain, how to measure effective independence directly from agent outputs without assuming it, and how a merge step should treat a converged pool differently from a diverse one.

> The multiplication condition formalizes Brooks's warning about adding people to a late project, and defines when adding agents helps: each agent must be competent, their errors must differ, and they must share enough context to combine their work. Violate any one condition and the addition hurts. Two agents hallucinating the same misconception (condition 2 violated) perform worse than one, while two agents producing strong answers on incompatible assumptions (condition 3 violated) waste both token budgets.

Condition (2) is the one LLM systems violate by default. Adding more agents from the same training lineage amplifies the violation, because each additional agent adds another correlated error channel at a cost of about {% katex() %}2\kappa_{\text{eff}} N{% end %} in additional coordination overhead. The Team-Swarm Hybrid addresses this directly: the adversarial role assignment (coder vs. security reviewer vs. test agent) looks like organizational overhead and is the mechanism that manufactures the error decorrelation that the Condorcet theorem requires but LLM training pipelines destroy.

### CRDT vs. Consensus: How You Merge Matters

The merge semantics, how nodes reconcile their divergent private worlds, is the final piece. Two canonical approaches dominate: consensus and CRDT merge.

{% term(url="https://en.wikipedia.org/wiki/Consensus_(computer_science)", def="Consensus protocol: a distributed algorithm that ensures all non-faulty nodes agree on a single value, typically requiring multiple message rounds and a majority quorum") %}Consensus{% end %} forces all nodes to agree on a single value. Paxos, Raft, and majority-vote aggregation all implement consensus. Latency scales at {% katex() %}O(\log N){% end %} message rounds for tree-based aggregation. Message volume is separate: a leader-based protocol such as Raft replicates each entry with {% katex() %}O(N){% end %} messages, and an all-to-all exchange in a flat mesh takes {% katex() %}O(N^2){% end %}. In all cases it collapses epistemic diversity by construction because the final output keeps one value and discards every other, with a USL coherency term, counted in rounds, of:

{% katex(block=true) %}
\kappa_{\text{consensus}} = O(\log N) \times \text{message cost}
{% end %}

{% term(url="https://en.wikipedia.org/wiki/Conflict-free_replicated_data_type", def="CRDT: a data structure designed so that concurrent updates by multiple nodes always converge to the same result without coordination, using mathematically guaranteed merge operations") %}CRDT{% end %} merge of the set-union kind preserves all contributions. Each node maintains its local state, and the merge operation, a join in a {% term(url="https://en.wikipedia.org/wiki/Semilattice", def="Join-semilattice: a partially ordered set where every pair of elements has a unique least upper bound (join) that is commutative, associative, and idempotent") %}semilattice{% end %}, is commutative, associative, and idempotent. No synchronous coordination round is required: each node merges independently, without waiting for acknowledgment from others. The synchronous blocking cost is constant per merge:

{% katex(block=true) %}
\kappa_{\text{CRDT}} = O(1) \times \text{merge cost (synchronous blocking only)}
{% end %}

*Note: CRDTs eliminate synchronous coordination rounds and leave network traffic in place. Achieving eventual consistency still requires asynchronous state propagation: {% katex() %}O(N){% end %} messages for a full broadcast, or {% katex() %}O(\log N){% end %} rounds with gossip. The {% katex() %}O(1){% end %} bound covers per-node blocking overhead, the wait time that enters the USL denominator, while async propagation stays outside throughput retrograde. A second cost also stays out of retrograde yet affects LLM deployments: as a CRDT state vector accumulates mutations, its payload grows because each merge carries more history. That trades synchronous blocking time for larger asynchronous token payloads across inter-agent messages, so token-constrained deployments need periodic state compaction (collapsing history to the current join value).*

<span id="merge-semantics"></span>

<details>
<summary>Observation (Merge Semantics and Epistemic Preservation): CRDT merge preserves diversity while consensus collapses it</summary>

**Observation** (Merge Semantics and Epistemic Preservation). Let {% katex() %}H(\tau){% end %} denote the entropy of the interpretive stance distribution across the team, a measure of epistemic diversity. Under consensus merge:

{% katex(block=true) %}
H(\tau)_{\text{post-consensus}} = 0
{% end %}

All nodes converge to the same output, so the stances represented in the merged output carry zero entropy. Both post-merge values measure the stances that survive in the merged output, while the agents themselves keep theirs. Under a set-union CRDT merge, whose join keeps every contribution as a grow-only set does (a last-writer-wins register is also a CRDT and discards the losing values):

{% katex(block=true) %}
H(\tau)_{\text{post-CRDT}} = H(\tau)_{\text{pre-merge}}
{% end %}

Every contribution stays in the merged structure, so diversity is preserved.

**Why it holds by construction.** Consensus selects one value from the input set, mapping the distribution to a point mass, so entropy collapses to 0. CRDT merge is a join in a semilattice, preserving all input elements: the merged state is the least upper bound of all contributions, and no information is discarded.

</details>

> Consensus is a vote. The majority wins, and the minority's contribution is discarded. If the minority happened to be right, say an agent that caught an edge case everyone else missed, the system loses that signal. CRDT merge is a union. Every contribution survives in the merged output. The coordinator organizes the merged contributions into a coherent whole and picks no winner. In the language of the multiplication condition, majority consensus is the mechanism Condorcet's theorem assumes: it turns decorrelated errors into accuracy when the majority is right, and it discards a correct minority when the majority is wrong, the correlated-majority case LLM ensembles fall into. CRDT merge keeps the minority for the coordinator to weigh, and the quality of the result then rests on that coordinator.

> **Cognitive Map: Layer 3.** LLM temperature is a tunable epistemic parameter, the first system where common ground is directly adjustable. Hallucination maps to Byzantine fault, with topology-dependent propagation damage. Benchmark evidence shows the accuracy counterpart of retrograde: past a capability threshold, adding agents degrades performance. The multiplication condition gates when addition helps: competence, decorrelation, and common ground must all hold. CRDT merge preserves epistemic diversity at constant blocking cost while consensus collapses it at logarithmic cost, fixing both topology and merge semantics.

---

## The Three Curves: Calibrated USL Across Layers

The throughput function {% katex() %}X(N){% end %} produces three distinct curves across hardware, human, and AI systems. Gunther's equation stays unchanged while the coefficients shift by two orders of magnitude, moving the peak earlier and making retrograde steeper. At low {% katex() %}N{% end %}, all three layers gain from parallelism. AI agents peak earliest near 6, human teams peak near 10 while AI is already in retrograde, and hardware peaks near 57 because its coherency cost is lowest.

The canvas below plots those three curves from the calibrated parameters, with node count {% katex() %}N{% end %} on the horizontal axis and each layer's share of its peak throughput, {% katex() %}X(N) / X(N_{\max}){% end %}, on the vertical axis. Drag the sliders to see how changing {% katex() %}\alpha{% end %}, {% katex() %}\kappa_{\text{base}}{% end %}, temperature spread, and knowledge overlap shifts the green curve's peak relative to the three reference layers.

<div style="margin:2rem 0 0.5rem;">
<canvas id="usl-canvas" aria-label="Interactive USL throughput simulation across hardware, human, and AI agent layers" style="width:100%;aspect-ratio:700/520;display:block;border-radius:6px;cursor:default;"></canvas>
<script>
(function(){
  var canvas=document.getElementById('usl-canvas');
  if(!canvas)return;
  var ctx=canvas.getContext('2d');
  var W,H,CL,CR,CT,CB,CW,CH,LGND_Y,SLD_TOP;
  var params={alpha:0.10,kappa:0.005,dtau:0.50,koverlap:0.60};
  var sliders=[
    {key:'alpha',   label:'\u03b1 (contention)',short:'\u03b1 contention',      min:0.01,  max:0.50, step:0.01,   fmt:function(v){return v.toFixed(2);}},
    {key:'kappa',   label:'\u03ba base (coherency)',short:'\u03ba coherency',  min:0.0001,max:0.08, step:0.0001, fmt:function(v){return v.toFixed(4);}},
    {key:'dtau',    label:'\u0394\u03c4 (temp spread)',short:'\u0394\u03c4 spread',min:0,    max:1.5,  step:0.01,   fmt:function(v){return v.toFixed(2);}},
    {key:'koverlap',label:'K (knowledge overlap)',short:'K overlap',    min:0.05,  max:1.0,  step:0.01,   fmt:function(v){return v.toFixed(2);}}
  ];
  var srects=[];
  var drag=null;
  var layers=[
    {label:'Hardware',   alpha:0.02,ke:0.0003,color:'#4a90d9'},
    {label:'Human teams',alpha:0.10,ke:0.0083,color:'#e07b39'},
    {label:'AI agents',  alpha:0.15,ke:0.025, color:'#9b59b6'}
  ];
  var NX=80;
  function cgVal(p){var a=Math.max(0.05,1-p.dtau/1.5);return Math.max(0.05,p.koverlap*a);}
  function keVal(p){return p.kappa/cgVal(p);}
  function usl(N,a,ke){return N/(1+a*(N-1)+ke*N*(N-1));}
  function nmx(a,ke){var v=(1-a)/ke;return v>0?Math.sqrt(v):NX+1;}
  function setup(){
    var w0=canvas.getBoundingClientRect().width;
    canvas.style.aspectRatio=w0<560?(Math.round(w0)+'/'+Math.round(Math.max(w0*520/700,430))):'700/520';
    var r=canvas.getBoundingClientRect();
    var dpr=window.devicePixelRatio||1;
    canvas.width=r.width*dpr;canvas.height=r.height*dpr;
    ctx.scale(dpr,dpr);
    W=r.width;H=r.height;
    CL=W*0.11;CR=W*0.04;CT=H*0.13;CB=H*0.37;
    CW=W-CL-CR;CH=H-CT-CB;
    LGND_Y=CT+CH+H*0.085;
    SLD_TOP=CT+CH+H*0.105;
  }
  function cx(N){return CL+(N-1)/(NX-1)*CW;}
  function cy(v){return CT+CH*(1-v);}
  function drawChart(dark){
    var gc=dark?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.06)';
    var lc=dark?'#666':'#aaa';
    var fs=Math.max(8,W*0.013);
    ctx.font=fs+'px system-ui,sans-serif';
    ctx.strokeStyle=gc;ctx.lineWidth=1;
    var hlines=[0,0.25,0.5,0.75,1.0];
    for(var i=0;i<hlines.length;i++){
      var yy=cy(hlines[i]);
      ctx.beginPath();ctx.moveTo(CL,yy);ctx.lineTo(CL+CW,yy);ctx.stroke();
      ctx.fillStyle=lc;ctx.textAlign='right';
      ctx.fillText(Math.round(hlines[i]*100)+'%',CL-5,yy+4);
    }
    var vlines=[1,10,20,40,60,80];
    for(var j=0;j<vlines.length;j++){
      var xx=cx(vlines[j]);
      ctx.beginPath();ctx.moveTo(xx,CT);ctx.lineTo(xx,CT+CH);ctx.stroke();
      ctx.fillStyle=lc;ctx.textAlign='center';
      ctx.fillText(vlines[j],xx,CT+CH+13);
    }
    ctx.fillStyle=lc;ctx.textAlign='center';
    ctx.fillText('N  (nodes / agents / team members)',CL+CW/2,CT+CH+Math.max(22,H*0.052));
    ctx.save();ctx.translate(CL*0.38,CT+CH/2);ctx.rotate(-Math.PI/2);
    ctx.fillStyle=lc;ctx.textAlign='center';
    ctx.fillText('X(N) / X(Nmax)',0,0);ctx.restore();
    ctx.strokeStyle=dark?'#555':'#ccc';ctx.lineWidth=1;
    ctx.strokeRect(CL,CT,CW,CH);
  }
  function drawCurve(a,ke,color,lw,dashed){
    var mx=0;
    for(var N=1;N<=NX;N++){var v=usl(N,a,ke);if(v>mx)mx=v;}
    if(mx===0)return;
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=lw;
    if(dashed)ctx.setLineDash([5,4]);else ctx.setLineDash([]);
    for(var N2=1;N2<=NX;N2++){
      var py=cy(usl(N2,a,ke)/mx);
      var px=cx(N2);
      if(N2===1)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.stroke();ctx.setLineDash([]);
  }
  function drawNmax(a,ke,color,yOff){
    var nm=nmx(a,ke);
    if(nm<1||nm>NX)return;
    var x=cx(nm);
    ctx.beginPath();ctx.moveTo(x,CT);ctx.lineTo(x,CT+CH);
    ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.setLineDash([3,4]);
    ctx.stroke();ctx.setLineDash([]);
    var fs=Math.max(8,W*0.013);
    ctx.font=fs+'px system-ui,sans-serif';
    ctx.fillStyle=color;
    var anchor=x>CL+CW*0.72?'right':'left';
    ctx.textAlign=anchor;
    ctx.fillText('\u224b'+Math.round(nm),x+(anchor==='left'?3:-3),CT+13+(yOff||0));
  }
  function drawLegend(dark){
    var fs=Math.max(8,W*0.014);
    ctx.font=fs+'px system-ui,sans-serif';
    var y0=LGND_Y;
    var items=[
      {label:'Hardware',  color:'#4a90d9',dash:true,lw:1.5},
      {label:W<480?'Humans':'Human teams',color:'#e07b39',dash:true,lw:1.5},
      {label:'AI agents', color:'#9b59b6',dash:true,lw:1.5},
      {label:'Your team', color:'#2ecc71',dash:false,lw:2.5}
    ];
    var seg=CW/4;
    for(var i=0;i<items.length;i++){
      var x0=CL+i*seg;
      ctx.strokeStyle=items[i].color;ctx.lineWidth=items[i].lw;
      if(items[i].dash)ctx.setLineDash([5,4]);else ctx.setLineDash([]);
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0+18,y0);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle=dark?'#bbb':'#444';ctx.textAlign='left';
      ctx.fillText(items[i].label,x0+22,y0+4);
    }
  }
  function findSlider(key){for(var i=0;i<sliders.length;i++){if(sliders[i].key===key)return sliders[i];}return null;}
  function drawSliders(dark){
    srects=[];
    var fs=Math.max(9,W*0.016);
    var sh=Math.max(18,H*0.038);
    var sp=sh*1.7;
    var th=4;var tr=Math.max(7,W*0.011);
    var tL=CL+W*0.23;var tW=W<480?W*0.46:(W<560?W*0.50:W*0.54);
    for(var i=0;i<sliders.length;i++){
      var sl=sliders[i];
      var y=SLD_TOP+i*sp;
      var val=params[sl.key];
      var t=(val-sl.min)/(sl.max-sl.min);
      var tx=tL+t*tW;
      var ty=y+sh/2;
      ctx.font=fs+'px system-ui,sans-serif';
      ctx.fillStyle=dark?'#999':'#555';ctx.textAlign='left';
      ctx.fillText(W<480?sl.short:sl.label,CL,ty+4);
      ctx.fillStyle=dark?'#2a2a2a':'#e0e0e0';
      ctx.fillRect(tL,ty-th/2,tW,th);
      ctx.fillStyle='#4a90d9';
      ctx.fillRect(tL,ty-th/2,t*tW,th);
      ctx.shadowColor='rgba(0,0,0,0.18)';ctx.shadowBlur=5;
      ctx.beginPath();ctx.arc(tx,ty,tr,0,Math.PI*2);
      ctx.fillStyle=dark?'#ccc':'#fff';ctx.fill();
      ctx.shadowBlur=0;ctx.shadowColor='transparent';
      ctx.beginPath();ctx.arc(tx,ty,tr,0,Math.PI*2);
      ctx.strokeStyle='#4a90d9';ctx.lineWidth=2;ctx.stroke();
      ctx.font='bold '+fs+'px system-ui,sans-serif';
      ctx.fillStyle=dark?'#4a90d9':'#2970c0';ctx.textAlign='right';
      ctx.fillText(sl.fmt(val),W-CR,ty+4);
      srects.push({key:sl.key,tL:tL,tW:tW,ty:ty,tr:tr,min:sl.min,max:sl.max});
    }
  }
  function drawHeader(dark){
    var ke=keVal(params);var cg_v=cgVal(params);var nm=nmx(params.alpha,ke);
    var fs=Math.max(9,W*0.016);
    ctx.font='bold '+fs+'px system-ui,sans-serif';
    ctx.fillStyle=dark?'#ddd':'#222';ctx.textAlign='left';
    ctx.fillText('USL Coordination Surface',CL,CT-H*0.058);
    var fs2=Math.max(8,W*0.013);
    ctx.font=fs2+'px system-ui,sans-serif';
    ctx.fillStyle=dark?'#666':'#888';ctx.textAlign='left';
    ctx.fillText('CG = '+cg_v.toFixed(2)+'    ke = '+ke.toFixed(4)+'    Nmax \u2248 '+Math.round(nm)+(W<480?'':'    \u2190 drag sliders to explore'),CL,CT-H*0.022);
  }
  function draw(){
    var dark=window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle=dark?'#1e1e1e':'#fafafa';ctx.fillRect(0,0,W,H);
    drawHeader(dark);
    drawChart(dark);
    drawCurve(layers[0].alpha,layers[0].ke,layers[0].color,1.5,true);
    drawNmax(layers[0].alpha,layers[0].ke,layers[0].color,0);
    drawCurve(layers[1].alpha,layers[1].ke,layers[1].color,1.5,true);
    drawNmax(layers[1].alpha,layers[1].ke,layers[1].color,14);
    drawCurve(layers[2].alpha,layers[2].ke,layers[2].color,1.5,true);
    drawNmax(layers[2].alpha,layers[2].ke,layers[2].color,28);
    var ke=keVal(params);
    drawCurve(params.alpha,ke,'#2ecc71',2.5,false);
    drawNmax(params.alpha,ke,'#2ecc71',42);
    drawLegend(dark);
    drawSliders(dark);
  }
  function hitSlider(cx2,cy2){
    var r=canvas.getBoundingClientRect();
    var mx=cx2-r.left;var my=cy2-r.top;
    for(var i=0;i<srects.length;i++){
      var s=srects[i];
      if(Math.abs(my-s.ty)<s.tr*3&&mx>=s.tL-10&&mx<=s.tL+s.tW+10)return{s:s,mx:mx};
    }
    return null;
  }
  function applySlider(s,mx){
    var t=Math.max(0,Math.min(1,(mx-s.tL)/s.tW));
    var sl=findSlider(s.key);if(!sl)return;
    var v=s.min+t*(s.max-s.min);
    v=Math.round(v/sl.step)*sl.step;
    v=Math.max(s.min,Math.min(s.max,v));
    if(params[s.key]!==v){
      params[s.key]=v;
      draw();
    }
  }
  canvas.addEventListener('mousedown',function(e){
    var h=hitSlider(e.clientX,e.clientY);
    if(h){drag=h.s;applySlider(h.s,h.mx);canvas.style.cursor='ew-resize';e.preventDefault();}
  });
  canvas.addEventListener('mousemove',function(e){
    if(!drag){canvas.style.cursor=hitSlider(e.clientX,e.clientY)?'ew-resize':'default';}
  });
  window.addEventListener('mousemove',function(e){
    if(!drag)return;
    var r=canvas.getBoundingClientRect();
    applySlider(drag,e.clientX-r.left);
  });
  window.addEventListener('mouseup',function(){drag=null;canvas.style.cursor='default';});
  canvas.addEventListener('touchstart',function(e){
    var h=hitSlider(e.touches[0].clientX,e.touches[0].clientY);
    if(h){drag=h.s;applySlider(h.s,e.touches[0].clientX-canvas.getBoundingClientRect().left);e.preventDefault();}
  },{passive:false});
  window.addEventListener('touchmove',function(e){
    if(!drag)return;
    applySlider(drag,e.touches[0].clientX-canvas.getBoundingClientRect().left);
    e.preventDefault();
  },{passive:false});
  window.addEventListener('touchend',function(){drag=null;});
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(en,ob){
      if(en[0].isIntersecting){ob.disconnect();setup();draw();}
    },{threshold:0.1}).observe(canvas);
  }else{setup();draw();}
  window.addEventListener('resize',function(){setup();draw();});
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){draw();});
}());
</script>
</div>
<figcaption>Figure: USL throughput surface across three coordination layers. Dashed curves are calibrated reference points (hardware, human teams, AI agents). Green curve responds to sliders. The labeled vertical dotted lines mark N&#x2098;&#x2090;&#x2093;, the throughput peak beyond which adding nodes causes retrograde scaling. Raise the temperature-diversity slider or lower knowledge-overlap to watch the green curve's ceiling collapse.</figcaption>

The three calibration points are illustrative values chosen to reproduce the empirical ordering of the layers:

<style>
#tbl_calibration + table th:first-of-type { width: 18%; }
#tbl_calibration + table th:nth-of-type(2) { width: 12%; }
#tbl_calibration + table th:nth-of-type(3) { width: 15%; }
#tbl_calibration + table th:nth-of-type(4) { width: 15%; }
#tbl_calibration + table th:nth-of-type(5) { width: 15%; }
#tbl_calibration + table th:nth-of-type(6) { width: 25%; }
</style>
<div class="illustrative">

<div id="tbl_calibration"></div>

| Layer | {% katex() %}\alpha{% end %} | {% katex() %}\kappa_{\text{base}}{% end %} | {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %} | {% katex() %}\kappa_{\text{eff}}{% end %} | {% katex() %}N_{\max}{% end %} |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hardware** | 0.02 | 0.0003 | 1.0 | 0.0003 | ~57 |
| **Human teams** | 0.10 | 0.005 | 0.6 | 0.0083 | ~10 |
| **AI agents** | 0.15 | 0.01 | 0.4 | 0.025 | ~6 |

</div>

> The table compresses the entire argument. Hardware has the lowest coherency cost and the highest scalability ceiling because cores share perfect common ground. Human teams pay an epistemic premium, with knowledge overlap and interpretive alignment both below 1, that shrinks the ceiling to roughly 10. AI agents pay the highest premium because temperature diversity and context divergence drive {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %} below 0.5, which drops the ceiling to roughly 6 agents. One equation covers effective {% katex() %}\kappa{% end %} values two orders of magnitude apart, from 0.0003 to 0.025.

---

## Design Consequence: CRDT-Merge Hierarchy is Pareto-Dominant

The design space has three competing objectives: throughput {% katex() %}X(N){% end %}, error containment {% katex() %}E{% end %}, and epistemic diversity {% katex() %}H(\tau){% end %}.

<span id="def-9"></span>

<details>
<summary>Definition 9 (Three-Axis Pareto Frontier): the topology trade-off surface</summary>

**Definition 9** (Three-Axis Pareto Frontier). The three objectives are:

{% katex(block=true) %}
\text{Throughput: } X(N) \qquad \text{Containment: } E = 1 - \frac{\text{contamination paths}}{N^2} \qquad \text{Diversity: } H(\tau) = -\sum_i p(\tau_i) \log p(\tau_i)
{% end %}

Here contamination paths count the node pairs a single hallucination can reach before a merge authority intercepts it. The scores in the Pareto map later in this post are normalized ratings anchored to that mechanism. They rank topologies and are not direct substitutions into the formula.

A topology {% katex() %}T_1{% end %} Pareto-dominates {% katex() %}T_2{% end %} if {% katex() %}T_1{% end %} is at least as good on all three axes and strictly better on at least one.

</details>

> Every topology decision trades between three things: how much work gets done (throughput), how much damage a single failure causes (containment), and how many distinct perspectives survive the merge process (diversity). A Pareto-dominant topology wins on all three. Such topologies are rare, and CRDT-merge hierarchy is one.

<span id="prop-3"></span>

<details>
<summary>Observation (CRDT-Merge Hierarchy Dominance): hierarchy with CRDT merge Pareto-dominates flat consensus on all three axes</summary>

**Observation** (CRDT-Merge Hierarchy Dominance). *Precondition: benign epistemic diversity (crash-fault model). Nodes may produce incorrect or divergent outputs due to sampling variance, and never actively equivocate or inject adversarially crafted state. The dominance result fails under Byzantine fault conditions (see safety constraint below).* For {% katex() %}N > N_{\max}^{\text{flat}}{% end %}, a tree topology with branching factor {% katex() %}k{% end %} and CRDT merge semantics Pareto-dominates a flat topology with consensus merge on all three objectives:

1. **Throughput:** {% katex() %}X_{\text{tree}}(N) > X_{\text{flat}}(N){% end %} because the tree replaces {% katex() %}O(N^2){% end %} coordination edges with at most {% katex() %}O(N \cdot k){% end %}: {% katex() %}N - 1{% end %} tree edges plus flat coordination inside each subtree of size {% katex() %}k{% end %}, modeled as a reduced {% katex() %}\kappa_{\text{eff}}{% end %} in the standard USL formula as a macro-approximation (see rationale)
2. **Containment:** {% katex() %}E_{\text{tree}} > E_{\text{flat}}{% end %} because propagation factor drops from {% katex() %}N - 1{% end %} to {% katex() %}k{% end %}
3. **Diversity:** {% katex() %}H(\tau)_{\text{CRDT}} \geq H(\tau)_{\text{consensus}}{% end %} because CRDT merge preserves all contributions while consensus collapses to a point mass

**Rationale.** Each axis rests on a mechanism stated earlier (the edge count of Definition 6, the propagation factor of Definition 8, the merge-semantics observation), so the dominance is an observation assembled from them and carries no separate proof. Axis 1: Tree topology reduces coordination edges from {% katex() %}O(N^2){% end %} to {% katex() %}N - 1{% end %} for a pure tree, or to {% katex() %}O(N \cdot k){% end %} when the members of each subtree also coordinate with one another, linear in {% katex() %}N{% end %} either way at fixed {% katex() %}k{% end %}, shrinking the quadratic term in the USL denominator. *Note: this axis applies the standard USL formula with a reduced {% katex() %}\kappa_{\text{eff}}{% end %} as a macro-approximation. Gunther's USL was derived for symmetric multiprocessing, assuming a fully connected graph where every pair of nodes synchronizes at the same cost. A tree topology breaks that assumption because most node pairs share no direct coordination edge. Strictly, the {% katex() %}\kappa N(N-1){% end %} term assumes a full mesh and is replaced by {% katex() %}O(N \cdot k){% end %} interaction cost (Definition 7). Using a reduced {% katex() %}\kappa_{\text{eff}}{% end %} inside the standard formula is a practical approximation for throughput estimates, with no first-principles derivation behind it.* Axis 2: A hallucinating node in a flat mesh contaminates {% katex() %}N - 1{% end %} peers. In a tree it contaminates at most {% katex() %}k{% end %} children before the parent merge authority detects the inconsistency. *(Crash-fault scope: this bound holds when errors are random and detectable by cross-checking. Under Byzantine conditions, where a node crafts outputs to pass consistency checks, the {% katex() %}k{% end %}-containment bound breaks, as covered in the safety constraint below.)* Axis 3: Consensus maps the output distribution to a point mass (zero entropy), while CRDT merge preserves the full distribution (maximum entropy compatible with the merge lattice).

**Safety constraint (Byzantine fault boundary).** CRDTs are designed for crash-fault settings: concurrent updates are applied independently and converge without global coordination. This independence is the source of their throughput advantage and of their security vulnerability. A single Byzantine node, one that actively equivocates where a crash-fault node would only fail or emit random errors, can exploit the absence of global coordination to inject inconsistent state into the CRDT lattice. Because CRDT merge is commutative and idempotent, it cannot distinguish a legitimately divergent update from a poisoned one, and merges both. The result is a monotone pollution of the shared state that cannot be rolled back without abandoning the CRDT's convergence guarantees.

The boundary condition is role error cost {% katex() %}c_i{% end %}. When {% katex() %}c_i{% end %} is low (the node produces prose, summaries, exploratory code), the cost of a merged incorrect contribution is bounded and recoverable. CRDT merge is appropriate. When {% katex() %}c_i{% end %} is critically high (the node controls financial logic, security primitives, safety-critical decisions), a poisoned merge may be unrecoverable. In this regime, the throughput and diversity advantages of CRDT merge are outweighed by the containment failure, and the precondition of the dominance observation no longer holds.

In the Byzantine / high-{% katex() %}c_i{% end %} regime, BFT consensus mechanisms that force state collapse become mathematically necessary. Options include geometric median aggregation (robust to up to {% katex() %}\lfloor(N-1)/2\rfloor{% end %} Byzantine inputs out of {% katex() %}N{% end %} nodes), semantic trimmed means (discarding the top and bottom {% katex() %}p\%{% end %} of contributions before merging), or full {% term(url="https://en.wikipedia.org/wiki/Byzantine_fault", def="Practical Byzantine Fault Tolerance: a replicated state machine consensus protocol tolerating up to f Byzantine faults among 3f+1 nodes at O(N^2) message cost") %}PBFT{% end %} consensus when role error cost {% katex() %}c_i{% end %} justifies {% katex() %}O(N^2){% end %} message overhead. Whenever {% katex() %}c_i \times P(\text{Byzantine}) > \kappa_{\text{consensus}}{% end %}, with the message cost inside {% katex() %}\kappa_{\text{consensus}}{% end %} and the error cost {% katex() %}c_i{% end %} measured in the same unit, tokens, replace CRDT merge with BFT consensus at that node's subtree.

</details>

> Flat consensus is epistemically violent: it destroys the diversity that justified having multiple agents, while paying the maximum coordination cost and exposing every node to every failure. CRDT-merge hierarchy preserves diversity (every agent's contribution survives in the merged structure), contains failures (each hallucination is quarantined within a subtree), and reduces coordination cost (each merge authority synchronizes with its children alone). It dominates on all three objectives, so no compromise among them is needed.

This dominance result holds for {% katex() %}N > N_{\max}^{\text{flat}}{% end %} **and** under the benign-fault precondition. Two boundary conditions break it. First, for very small teams ({% katex() %}N \leq 3{% end %}), the overhead of a merge authority node that coordinates without producing primary output can exceed the coordination savings, and at {% katex() %}N = 2{% end %} flat is always optimal. Second, when any node in the subtree operates in the Byzantine or critically high {% katex() %}c_i{% end %} regime (see safety constraint above), CRDT merge must be replaced with BFT consensus at that subtree boundary. The rest of the hierarchy can keep CRDT semantics, so only high-risk subtrees pay the consensus penalty.

<span id="update-3"></span>

There is a third case. The benign-fault precondition above covers honest random error and adversarial Byzantine error. It leaves out sub-claims that are each individually honest and correct, combined by a merge rule that produces an incoherent whole. A compound claim decomposed into premises, each majority-correct individually, can compose into a conclusion no single evaluator reasoning about the whole claim would have endorsed. CRDT merge offers no protection here: preserving every contribution says nothing about whether the rule used to derive a verdict *from* those contributions is coherent. List and Pettit proved that no general judgment-aggregation rule can guarantee collective consistency under standard axioms {{ cite(ref="14", title="List & Pettit (2002). Aggregating Sets of Judgments: An Impossibility Result") }}.

---

## Decision Framework: The Engineering Leader's Instrument

The preceding sections provide the formal basis. This section provides the instrument: given measurable inputs, compute the topology decision.

### Step 1: Measure Your Coefficients

**Contention** {% katex() %}\alpha{% end %}: identify the serial bottleneck. For a human team, this is the approval gate, the shared CI pipeline, the architecture review. For an agent system, this is the shared context window or the orchestrator's sequential planning step. Measure the fraction of total wall-clock time consumed by serial work.

**Base coherency** {% katex() %}\kappa_{\text{base}}{% end %}: instrument the pairwise synchronization cost. For a human team, measure the hours per sprint spent in cross-team alignment meetings, divided by the number of pairwise channels serviced. For an agent system, measure the tokens consumed by inter-agent communication as a fraction of total tokens, divided by the number of agent pairs that exchange messages. Where throughput can be measured at several team sizes, fitting {% katex() %}\alpha{% end %} and {% katex() %}\kappa{% end %} to the USL by regression is the standard calibration and replaces both estimates.

**Common ground** {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %}: assess knowledge overlap and interpretive alignment. For a human team, proxy it with code review velocity, where fast pull-request reviews indicate high {% katex() %}\mathrm{\mathrm{CG}}{% end %} and slow reviews with repeated clarifying rounds indicate low {% katex() %}\mathrm{\mathrm{CG}}{% end %}. For an agent system, measure the agreement rate on a calibration set, counting the fraction of prompts where agents at different temperatures return the same answer.

### Step 2: Compute the Ceiling

{% katex(block=true) %}
N_{\max} = \sqrt{\frac{(1 - \alpha) \cdot \overline{\mathrm{\mathrm{CG}}}}{\kappa_{\text{base}}}}
{% end %}

If your current team size exceeds {% katex() %}N_{\max}{% end %}, you are in throughput retrograde. Every additional node makes the system slower, and the fix is topological restructuring, which "better communication" cannot replace.

<span id="update-4"></span>

This ceiling answers how many nodes should coordinate. Whether the task is solvable at all within a single node's reasoning budget, however many nodes you throw at it, is a separate question. A task whose required reasoning exceeds what a bounded forward pass can pay may not yield to more agents or more retries at all, only to decomposing the task itself, and this post does not derive that floor. Check solvability first. A perfectly computed {% katex() %}N_{\max}{% end %} is moot if the task was never solvable at the per-pass budget to begin with.

### Step 3: Choose the Topology

**If {% katex() %}N \leq N_{\max}{% end %}:** flat coordination is viable, because the quadratic term has yet to dominate. Invest in raising {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %} (shared context, rotation, pair programming) to extend the ceiling.

**If {% katex() %}N > N_{\max}{% end %}:** hierarchy is required. Compute the branching factor:

{% katex(block=true) %}
k_{\text{opt}} = N_{\max}^{\text{flat}}
{% end %}

Each subtree should contain at most {% katex() %}N_{\max}{% end %} nodes, the largest group that can coordinate effectively in a flat structure. The merge authority at each internal node handles {% katex() %}k{% end %} children so pairwise coordination inside each subtree stays below the retrograde threshold. *This is an engineering heuristic with no theorem behind it: in principle, the optimal branching factor varies with tree depth and the ratio of intra-subtree to inter-level message costs. In practice, {% katex() %}k = N_{\max}^{\text{flat}}{% end %} gives a defensible, computable starting point that keeps every level of the hierarchy out of the retrograde region. It is a ceiling on {% katex() %}k{% end %}, and the bandwidth of a human merge authority, a working value of three to five concurrent sub-tasks, often sets it lower, which is why the catalog's trees branch by two or three.*

### Step 4: Choose the Merge Semantics

**If epistemic diversity has value**, as it does in any creative, analytical, or error-detection task, use CRDT merge. Each subtree produces a local output, and the merge authority combines those outputs using a join operation that preserves all contributions.

**If compliance or single-answer output is required**, as for a regulatory filing or a deterministic API response, use consensus within each subtree, but CRDT merge between subtrees at the orchestrator level. This preserves inter-subtree diversity while producing intra-subtree consensus.

### Step 5: Set the Coordination Threshold

{% katex(block=true) %}
\theta_{\text{coord}} = \max\!\left(\overline{\mathrm{\mathrm{CG}}} - \sigma_{\mathrm{\mathrm{CG}}},\; 0.3\right)
{% end %}

where {% katex() %}\sigma_{\mathrm{\mathrm{CG}}}{% end %} is the standard deviation of pairwise {% katex() %}\mathrm{\mathrm{CG}}{% end %} values. The 0.3 floor holds for every team, and a team with high common ground raises the bar to one standard deviation below its own mean. Because this threshold is a heuristic, adjust it to the coordination failure rates observed in your domain. Pairs below {% katex() %}\theta_{\text{coord}}{% end %} should share no coordination edge and need an intermediate node (a tech lead, a coordinator agent) that has sufficient common ground with both.

> Measure {% katex() %}\alpha{% end %}, {% katex() %}\kappa_{\text{base}}{% end %}, and {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %}, then compute {% katex() %}N_{\max}{% end %}. Whenever a team exceeds that ceiling, split it into subtrees of size {% katex() %}N_{\max}{% end %} under CRDT-merge authorities and verify that every coordination edge satisfies {% katex() %}\mathrm{\mathrm{CG}} \geq \theta_{\text{coord}}{% end %}. That procedure applies standard capacity planning directly to people and agents.

<style>
#tbl_topology + table th:first-of-type { width: 20%; }
#tbl_topology + table th:nth-of-type(2) { width: 40%; }
#tbl_topology + table th:nth-of-type(3) { width: 40%; }
</style>
**Topology Decision Matrix.** Rows show epistemic diversity value, and columns show team size relative to the ceiling. The matrix covers a homogeneous team. The day-to-day protocol later in this post adds staffing and role error cost for human-AI teams.

<div id="tbl_topology"></div>

| | **{% katex() %}N \leq N_{\max}{% end %}** (below ceiling) | **{% katex() %}N > N_{\max}{% end %}** (above ceiling) |
| :--- | :--- | :--- |
| **High diversity value** | **Flat with diversity investment.** Coordination stays viable. Invest in raising {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %} through pair rotation, shared docs, and calibration sets while monitoring {% katex() %}N{% end %} against the ceiling. | **CRDT-merge hierarchy.** Tree topology, CRDT merge semantics, branching factor {% katex() %}k = N_{\max}{% end %}. Pareto-dominant on all three axes: throughput, error containment, epistemic diversity. |
| **Low diversity value** | **Flat with consensus.** Consensus merge is acceptable with single-answer output and no diversity penalty. Monitor {% katex() %}N{% end %} against the ceiling as the team grows. | **Consensus hierarchy.** Consensus runs within subtrees and CRDT merge runs between subtrees at the orchestrator level, preserving orchestrator diversity while enforcing intra-subtree coherency. |

> **Cognitive Map: Decision Framework.** Five steps reduce the topology decision to arithmetic. Measure three coefficients: serial fraction, pairwise sync cost, and knowledge overlap. Compute the ceiling and compare team size against it. Above the ceiling, restructure into subtrees sized to {% katex() %}N_{\max}{% end %} with CRDT merge authorities and verify common ground on every edge. The same algorithm works whether the nodes are engineers or agents, with only the measurement instruments changing.

---

## Applied: Human-AI Hybrid Teams and the Epistemological Gap

The three-layer analysis traces a clean progression: hardware at {% katex() %}\tau = 0{% end %}, human teams at high {% katex() %}\tau{% end %}, and AI agents at tunable {% katex() %}\tau{% end %}. The primary engineering challenge sits at the hybrid team, where human engineers and LLM agents collaborate on the same task and a structural epistemological gap drives the coordination constant to its highest value.

Human engineers construct meaning through consequence. When a senior engineer reads "production-ready," their interpretation is shaped by the 3 AM outage they responded to last quarter, the implicit quality standard negotiated across hundreds of pull request reviews, and the architectural decision revised after a security audit. That is what Wittgenstein called a form of life: meaning embedded in shared practice, irreducible to the words that carry it.

An LLM agent constructs meaning through proximity. The same phrase activates a statistical distribution of tokens that co-occur with it in the training corpus. The agent lacks the memory of the outage and the context of the implicit standard. It holds only a high-fidelity statistical approximation of what humans write when discussing production readiness, an approximation that remains indistinguishable from genuine understanding until it fails.

That contrast between consequence-construction and proximity-construction defines the epistemological gap. Nobody miscommunicated. The gap is a structural property of the two knowledge architectures, and it enters the common ground coefficient directly:

{% katex(block=true) %}
\mathrm{\mathrm{CG}}(H, AI) = J(K_H, K_{AI}) \times \text{alignment}(\tau_H, \tau_{AI})
{% end %}

The Jaccard term {% katex() %}J(K_H, K_{AI}){% end %} appears deceptively high: both the engineer and the agent "know" the codebase, the API contracts, and the relevant libraries. The alignment term captures the gap. The human's interpretive stance is anchored in consequence (failure modes experienced, trade-offs negotiated, implicit constraints accumulated over time). The agent's stance is anchored in token frequency from training data. Those stances diverge when the task requires judgment on novel situations, edge cases, or implicit organizational constraints, where the agent traverses the vector while the human watches it head for the cliff.

### Dark Knowledge and the Compilation Problem

The Jaccard similarity {% katex() %}J(K_H, K_{AI}){% end %} depends on what the human has externalized as well as on what the agent was trained on. Human engineers carry operational knowledge that never gets written down: the reason behind an architectural decision, the failure mode a constraint prevents, and the working definition of "good enough" built through practice. That tacit substrate makes a brief spec clear to a human colleague while leaving an AI agent blind.

<span id="def-10"></span>

<details>
<summary>Definition 10 (Dark Knowledge Gap): the tacit knowledge component that reduces H2AI Jaccard similarity</summary>

**Definition 10** (Dark Knowledge Gap). Let {% katex() %}K_H^{\text{explicit}}{% end %} denote the subset of a human's knowledge base that is externalized: documented, expressed in prompts, or encoded in system context. Let {% katex() %}K_H^{\text{tacit}}{% end %} denote the complement: knowledge that is operationally active and never externalized. The effective Jaccard similarity in a human-AI interaction is:

{% katex(block=true) %}
J_{\text{eff}}(K_H, K_{AI}) = J(K_H^{\text{explicit}}, K_{AI})
{% end %}

The agent has zero access to {% katex() %}K_H^{\text{tacit}}{% end %}. Every unit of tacit knowledge that remains unexternalized reduces {% katex() %}J_{\text{eff}}{% end %}, increases {% katex() %}\kappa_{\text{eff}}{% end %}, and lowers the scalability ceiling for the H2AI team. *Note: an LLM's training corpus contains traces of general industry conventions, so it holds some implicit knowledge about terms like "production-ready." Treating unexternalized local knowledge as having zero intersection with the agent is a conservative assumption. General conventions are a poor substitute for team-specific constraints, so teams need to externalize local context and stop relying on training-data approximations.*

</details>

> The {% term(url="#def-10", def="Dark knowledge gap: tacit operational constraints held by humans that are absent from written specs or prompts, lowering effective human-AI knowledge overlap") %}dark knowledge gap{% end %} explains why "it worked when I described it in person" and "it failed when the agent tried it alone" are the same bug. The in-person description externalized tacit constraints: the context behind the requirement, the edge case to avoid, and the working definition of done. The agent-only attempt ran on the explicit spec, which sufficed for a human reader with shared context and failed for an agent without it. Externalizing tacit context through system prompts, architectural decision records, and {% term(url="https://en.wikipedia.org/wiki/Prompt_engineering", def="Chain-of-Thought: prompting an LLM to emit intermediate reasoning steps before its final answer, exposing assumptions before commitment") %}Chain-of-Thought{% end %} requirements moves {% katex() %}J_{\text{eff}}{% end %} toward {% katex() %}J(K_H, K_{AI}){% end %}.

Externalizing dark knowledge is deliberate work with a measurable outcome: every tacit constraint made explicit raises {% katex() %}J_{\text{eff}}{% end %} and lowers {% katex() %}\kappa_{\text{eff}}{% end %}. A system prompt that expresses only format preferences leaves most of {% katex() %}K_H^{\text{tacit}}{% end %} inaccessible. A system prompt that encodes failure modes, implicit constraints, quality standards, and the "why" behind requirements approaches the information density required for high {% katex() %}\mathrm{\mathrm{CG}}{% end %}.

*Context compilation heuristic:* if the prompt is substantially shorter than the desired output, {% katex() %}J_{\text{eff}}{% end %} is likely insufficient. The prompt must encode enough operational context that the agent's output satisfies unstated constraints without extensive human correction.

### H2AI Topology: Humans as Merge Authorities

The topology prescription follows directly from the multiplication condition and the Byzantine expected loss (Definition 8). AI agents satisfy condition (1), baseline competence, on a wide range of well-defined tasks. They frequently violate condition (3), coordination feasibility, because their interpretive stance diverges from the human's in high-stakes situations where alignment is most critical. When they violate condition (3), they fail as Byzantine nodes, emitting wrong outputs with high confidence and internal consistency.

The right topology places humans at the internal nodes of the coordination graph as CRDT-merge authorities, with AI agents at the leaf nodes (shown as Topology 5 in the catalog below). Three parallel AI agents can tackle one problem from separate epistemic stances, each calibrated to a different temperature below the AI {% katex() %}N_{\max}{% end %} ceiling. The human writes no primary draft and instead performs the CRDT merge: keeping valid signal from each agent, discarding hallucinations, and applying tacit constraints none of the agents carried.

This structure uses each node type for what it does best. AI agents enumerate candidates in parallel and match patterns across large corpora at speed, while human engineers apply tacit knowledge and consequence-awareness to separate a plausible draft from a safe system change. Pairing one human sequentially with one AI agent as if it were a peer discards both strengths: the human becomes a serial bottleneck, Byzantine faults propagate unchecked, and the epistemological gap stays open.

### Instrumenting the H2AI Interface

The Epistemic Conway Constraint applies directly to H2AI interfaces: the interface between a human and an AI agent must exceed {% katex() %}\theta_{\text{coord}}{% end %} in common ground, or the output is under-specified. That interface is the system prompt together with the operational context supplied at each turn, which yields two instrumentation disciplines.

**Chain-of-Thought as {% katex() %}\mathrm{\mathrm{CG}}{% end %} visibility.** Requiring AI agents to output their reasoning before their answer makes the agent's private world visible to the human merge authority. The chain-of-thought is the epistemic equivalent of a CRDT's state vector: it exposes the divergence between the agent's interpretation and the human's before the final output is committed. A merge authority who reads the chain-of-thought can catch epistemic divergence, the agent traversing the wrong vector, before it propagates into the final artifact. A stated chain of thought need not match the computation that produced the answer, so what it exposes is the agent's stated interpretation, which is still the part a merge authority can check.

**Role-weighted temperature calibration.** The Byzantine expected loss (Definition 8) depends on the error cost weight {% katex() %}c_i{% end %} and the hallucination probability. For H2AI teams, the human role determines the error cost, whatever the agent's role. A security engineer acting as merge authority on an authentication module has high {% katex() %}c_i{% end %} for any security-relevant output and must constrain agents in their subtree to low {% katex() %}\tau{% end %} (deterministic, conservative) and require consensus agreement before proposing output. A product designer acting as merge authority on a brainstorming session has low {% katex() %}c_i{% end %} for most outputs and benefits from high-{% katex() %}\tau{% end %} agents generating divergent proposals for human selection.

<style>
#tbl_h2ai + table th:first-of-type { width: 28%; }
#tbl_h2ai + table th:nth-of-type(2) { width: 12%; }
#tbl_h2ai + table th:nth-of-type(3) { width: 20%; }
#tbl_h2ai + table th:nth-of-type(4) { width: 40%; }
</style>
<div id="tbl_h2ai"></div>

| Task type | Error cost | Agent {% katex() %}\tau{% end %} | Merge protocol |
| :--- | :--- | :--- | :--- |
| Security rules, DB migrations, compliance | High | Low ({% katex() %}\tau \to 0{% end %}) | Consensus before human review |
| Architecture proposals, design options | Medium | Mixed (one low, one high) | Human reviews both outputs, CRDT merge |
| Brainstorming, draft generation, test coverage | Low | High (exploratory) | Human as loose filter |

> **Cognitive Map: H2AI Teams.** The epistemological gap between human and AI is structural: consequence-construction versus proximity-construction. It manifests as low {% katex() %}\mathrm{\mathrm{CG}}{% end %}, with low {% katex() %}J_{\text{eff}}{% end %} because dark knowledge remains unexternalized and low alignment because interpretive stances diverge at the decision points where divergence is costly. The design response has three parts: compile dark knowledge into context to raise {% katex() %}J_{\text{eff}}{% end %}, place humans as CRDT-merge authorities at internal nodes to apply consequence-awareness, and calibrate agent temperature to role error cost to bound Byzantine propagation. The goal is a topological structure where the AI's alien epistemology is safe to use, which asks nothing of the AI's resemblance to a human.

---

## Topology Catalog: Finding the Pareto Frontier in Practice

The topology choice is the primary Pareto design variable. Different structures occupy different positions on the three-axis surface: some maximize throughput at the cost of containment, others maximize containment at the cost of diversity. Knowing which topology maps to which objective priority makes the frontier actionable for day-to-day H2AI communication.

Seven canonical topologies cover the practical range. Each is described with its role assignments, its objective function scores, and its failure mode. In the diagrams, an arrow leaving a human or a coordinator routes work, every other solid arrow carries output to its next reader, and a dotted arrow marks a review gate.

---

### Topology 1. Oracle (1 human + 1 AI)

A single AI agent paired with a single human is the simplest H2AI structure, carrying zero coordination overhead and zero cross-contamination paths.

{% mermaid() %}
flowchart LR
    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef leaf fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    A[AI Agent]:::leaf -->|output| H[Human Reviewer]:::root
    H -->|correction| A
{% end %}

**Roles:** Human as terminal reviewer and correction loop. AI as single producer.

**Objective scores:** Single-agent capacity caps throughput serially. Having one agent keeps containment high because peer contamination paths equal zero, though faults still reach the human with no intermediate quarantine. A single {% katex() %}\tau{% end %} leaves diversity at its minimum.

**Failure mode:** Nothing checks a hallucination redundantly. A Byzantine fault propagates directly to the human with no intermediate quarantine. The human must detect every error alone.

**Best for:** Tasks with a single deterministic right answer where speed outweighs diversity, such as debugging a specific error message, formatting structured data, or generating a unit test for a known function signature.

---

### Topology 2. Flat Panel ({% katex() %}N{% end %} agents, no merge structure)

Multiple AI agents produce independent outputs. The human reads all outputs without a defined merge protocol.

{% mermaid() %}
flowchart LR
    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef leaf fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    A1[AI Agent 1]:::leaf --> H[Human: reads all]:::root
    A2[AI Agent 2]:::leaf --> H
    A3[AI Agent 3]:::leaf --> H
    A4[AI Agent 4]:::leaf --> H
{% end %}

**Roles:** Human as passive consumer. AI agents as independent producers with no shared coordination.

**Objective scores:** Throughput falls once the panel passes about six agents, because the human's attention bandwidth becomes a contention bottleneck ({% katex() %}\alpha{% end %} spikes). Containment stays low because every output reaches the human unfiltered and any hallucination consumes review time regardless of signal, while diversity stays high because every epistemic stance reaches the reader.

**Failure mode:** Human attention becomes the serial bottleneck Amdahl predicted. Past a small {% katex() %}N{% end %}, the panel delivers more noise than signal.

**Best for:** Early-stage exploration where seeing the full range of approaches beats any single answer, such as technology selection surveys and "what approaches exist for X" brainstorming. Avoid it when a single hallucination wastes substantial human time.

---

### Topology 3. Star (human hub, AI spokes)

The human coordinates actively, routing sub-tasks to specialized agents and receiving outputs per task.

{% mermaid() %}
flowchart LR
    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef leaf fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    H[Human Coordinator]:::root --> A1[Security agent]:::leaf
    H --> A2[Performance agent]:::leaf
    H --> A3[Style agent]:::leaf
    H --> A4[Test agent]:::leaf
{% end %}

**Roles:** Human as coordinator and merge authority. Each AI agent as a domain specialist receiving routed sub-tasks.

**Objective scores:** Throughput sits in the middle because the human hub processes one spoke at a time and reintroduces serial coordination cost. Routing every output through the hub before integration gives high containment, and observing all specialist outputs before merging preserves high diversity.

**Failure mode:** Hub bottleneck. Above {% katex() %}N = 4{% end %} to 5 spokes, the human coordinator's context-switching cost becomes the dominant {% katex() %}\alpha{% end %} term. The star degrades to oracle performance as the human can no longer maintain coherent oversight of all spokes simultaneously.

**Best for:** Tasks with clearly separable sub-domains where the human has enough context to route accurately, such as a code review mapping file types to specialist agents or a research task pairing subtopics with separate retrieval strategies.

---

### Topology 4. Pipeline (sequential chain)

Agents form a directed chain in which each transforms the previous agent's output before handing the terminal result to the human.

{% mermaid() %}
flowchart LR
    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef branch fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    A1[Draft agent]:::branch --> A2[Critique agent]:::branch
    A2 --> A3[Revise agent]:::branch
    A3 --> H[Human Final Review]:::root
{% end %}

**Roles:** Human as terminal quality gate. Intermediate agents as sequential transformers, each receiving the previous agent's output as ground truth.

**Objective scores:** Throughput stays medium because stages execute sequentially and each step waits on the previous one, even when dependencies are genuine. Containment is low because errors cascade as each stage treats the previous agent's hallucination as authoritative input and amplifies it. Diversity collapses because each step filters and narrows the output toward a single answer.

**Failure mode:** Error compounding. A hallucination at step 1 is revised at step 2, reformatted at step 3, and delivered to the human with high polish and low accuracy. The pipeline produces confident, well-formatted wrong answers.

**Best for:** Tasks with a strict sequential dependency structure where each step's output is independently verifiable, such as draft, fact-check, format, and human sign-off. Each intermediate verification gate must be explicit, because without it the pipeline amplifies hallucinations.

---

### Topology 5. Ensemble with CRDT Merge (parallel agents, human merge authority)

Multiple parallel AI agents produce divergent outputs. The human performs an explicit CRDT merge: preserving useful contributions, discarding hallucinations, combining the epistemic diversity into a coherent artifact.

{% mermaid() %}
flowchart LR
    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef leaf fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    A1[AI Agent: explorative]:::leaf --> H[Human CRDT Merge]:::root
    A2[AI Agent: conservative]:::leaf --> H
    A3[AI Agent: structured]:::leaf --> H
{% end %}

**Roles:** Human as CRDT-merge authority. AI agents as parallel producers with calibrated {% katex() %}\tau{% end %} diversity: at least one low-{% katex() %}\tau{% end %} anchor (conservative, low hallucination risk) and at least one high-{% katex() %}\tau{% end %} explorer (high diversity, higher hallucination risk). The human applies tacit knowledge and consequence-awareness to the merge.

**Objective scores:** Running agents in parallel below the AI {% katex() %}N_{\max}{% end %} ceiling keeps throughput high, quarantining Byzantine faults at the human merge step keeps containment high, and letting every agent's output reach the merge point keeps diversity high. No other single-human topology scores high on all three axes at once.

**Failure mode:** Human merge quality degrades if the human lacks the domain knowledge to separate a hallucination from an unconventional yet correct output. The CRDT merge is as good as the merge authority's contextual judgment.

**Best for:** Architecture proposals, security reviews, test generation with multiple strategies, any task where diversity of approach has value and the human has the domain knowledge to judge outputs. The default topology for high-value H2AI work.

---

### Topology 6. Hierarchical Tree (multi-level, large {% katex() %}N{% end %})

When {% katex() %}N{% end %} exceeds a single human merge authority's capacity, the tree extends to multiple levels. AI leaf agents produce outputs, intermediate merge authorities (AI coordinators or human team leads) perform sub-merges, and the human principal performs the root merge.

{% mermaid() %}
flowchart LR
    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef branch fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef leaf fill:#ffffff,stroke:#1f2937,stroke-width:1px;
    H[Human Principal]:::root --> S1[Security subtree]:::branch
    H --> S2[Performance subtree]:::branch
    H --> S3[Architecture subtree]:::branch
    S1 --> L1[AI leaf: auth]:::leaf
    S1 --> L2[AI leaf: crypto]:::leaf
    S2 --> L3[AI leaf: query]:::leaf
    S2 --> L4[AI leaf: cache]:::leaf
    S3 --> L5[AI leaf: design-A]:::leaf
    S3 --> L6[AI leaf: design-B]:::leaf
{% end %}

**Roles:** Human principal as root merge authority. Intermediate nodes (human team leads or trusted AI coordinators with low {% katex() %}\tau{% end %} and high {% katex() %}\mathrm{\mathrm{CG}}{% end %} with the principal) as sub-merge authorities. AI leaf agents as primary producers.

**Objective scores:** Throughput is very high, because coordination cost grows linearly with subtree count where a flat mesh's grows quadratically with agent count. Containment is very high, since multi-level quarantine keeps hallucinations inside their subtree. Diversity is medium, because intermediate merge steps may filter minority views before they reach the root.

**Failure mode:** Diversity collapse at intermediate levels. If sub-merge authorities apply consensus semantics where CRDT semantics belong, the root receives a pre-filtered output where the interesting outliers have already been discarded. The fix is explicit instruction to intermediate merge authorities to keep dissenting views as annotated items and leave them unresolved.

**Best for:** Large-{% katex() %}N{% end %} tasks exceeding any individual human's attention bandwidth, including codebase-wide audits, multi-domain research synthesis, and large-scale test generation campaigns.

---

### Topology 7. Team-Swarm Hybrid (multiple humans + specialized agent swarm)

The previous six topologies treat the human side as a single node. Real engineering teams have multiple humans with different roles, different knowledge bases, and their own internal coordination cost. When a human team meets an agent swarm, three types of coordination edges appear simultaneously, each with a different {% katex() %}\kappa_{\text{eff}}{% end %}.

The team-swarm hybrid is the topology that governs most real H2AI work. Getting it wrong means paying the coordination tax twice, once inside the human team and once at the human-AI interface.

{% mermaid() %}
flowchart LR
    classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef branch fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef leaf fill:#ffffff,stroke:#1f2937,stroke-width:1px;
    HP[Human Principal]:::root --> H1[Backend lead]:::branch
    HP --> H2[Product lead]:::branch
    H1 -->|swarm liaison| SC[Swarm Coordinator]:::branch
    SC --> A1[Coder agent]:::leaf
    SC --> A2[Test agent]:::leaf
    SC --> A3[Security agent]:::leaf
    SC --> A4[Docs agent]:::leaf
    A1 -.->|review gate| A3
{% end %}

> The human team runs its own hierarchy (Principal over two leads), while the backend lead, who holds the highest {% katex() %}\mathrm{\mathrm{CG}}{% end %} with the AI system, is the single swarm liaison. A low-{% katex() %}\tau{% end %}, deterministic coordinator routes sub-tasks to specialized leaf agents, and the security agent reviews coder output before it reaches the liaison to quarantine Byzantine faults inside the swarm.

The three edge types carry three different {% katex() %}\kappa_{\text{eff}}{% end %} values:

<style>
#tbl_edge_types + table th:first-of-type { width: 22%; }
#tbl_edge_types + table th:nth-of-type(2) { width: 20%; }
#tbl_edge_types + table th:nth-of-type(3) { width: 28%; }
#tbl_edge_types + table th:nth-of-type(4) { width: 30%; }
</style>
<div id="tbl_edge_types"></div>

| Edge type | Typical {% katex() %}\kappa_{\text{eff}}{% end %} | {% katex() %}\mathrm{\mathrm{CG}}{% end %} driver | Design lever |
| :--- | :--- | :--- | :--- |
| Human to human | Low to medium | Shared domain knowledge, interpretive alignment from shared practice | Pair rotation, shared ADRs, team rituals that raise {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %} |
| Human to swarm coordinator | Medium | Dark knowledge gap and liaison's familiarity with agent capabilities | System prompt quality, CoT requirements, liaison's calibration investment |
| Agent to agent (intra-swarm) | Low to high | Temperature alignment and knowledge overlap across the same base model | Role specialization: diverge temperatures deliberately, add review gates for high error-cost paths |

The liaison node is the critical bottleneck. In Amdahl's Law terms, the liaison is the serial fraction {% katex() %}\alpha{% end %} of the entire human-AI system: every task that requires human judgment must pass through this single node, and no amount of swarm parallelism can bypass it. The maximum system speedup is bounded by {% katex() %}1/\alpha_{\text{liaison}}{% end %} regardless of swarm size. The liaison's {% katex() %}\mathrm{\mathrm{CG}}{% end %} across both the human team and the swarm coordinator determines whether this bottleneck amplifies or suppresses the value each side creates. A liaison with low {% katex() %}\mathrm{\mathrm{CG}}{% end %} on the human side will mis-specify tasks to the swarm. A liaison with low {% katex() %}\mathrm{\mathrm{CG}}{% end %} on the AI side will fail to catch Byzantine outputs before they reach the human principal.

**Designating the liaison correctly.** The swarm liaison should be the team member with the highest joint {% katex() %}\mathrm{\mathrm{CG}}{% end %} across both the human team and the agent swarm. That person is rarely the most senior engineer by default or the teammate who just likes AI tools. The role fits the engineer who has invested in externalizing dark knowledge (high {% katex() %}J_{\text{eff}}{% end %} with the swarm) and understands the team's implicit constraints (high {% katex() %}\mathrm{\mathrm{CG}}{% end %} with the principal), often the tech lead who already bridges technical and organizational boundaries.

**Intra-swarm role specialization.** Agents in the swarm should differ by role. Different task types warrant different {% katex() %}\tau{% end %} calibrations, and different roles carry different error cost weights:

- **Coder agent**: medium {% katex() %}\tau{% end %}, high throughput, generates primary artifacts. High hallucination risk for edge cases.
- **Test agent**: low {% katex() %}\tau{% end %} ({% katex() %}\tau \to 0{% end %}), deterministic. Its job is to find failures in the coder agent's output, so it should have a *different* sampling distribution to maximize error decorrelation (condition 2 of the multiplication condition).
- **Security agent**: low {% katex() %}\tau{% end %}, high error cost weight {% katex() %}c_i{% end %}. Blocks coder output from reaching the human until approved, converting a flat review edge (propagation {% katex() %}N - 1{% end %}) into a quarantine gate (propagation 1).
- **Docs/synthesis agent**: high {% katex() %}\tau{% end %}, low error cost. Summarizes, explains, generates artifacts where diversity has value and errors are easily corrected by the human.

This role differentiation is temperature-calibrated error containment: the principle the dominance observation states for topology applies within the swarm to role assignment.

**The {% katex() %}N_{\max}{% end %} arithmetic for the hybrid.** The team-swarm hybrid has three separate scalability ceilings that must all hold simultaneously:

{% katex(block=true) %}
N_{\max}^{\text{human}} = \sqrt{\frac{(1 - \alpha_H) \cdot \overline{\mathrm{\mathrm{CG}}}_{HH}}{\kappa_{\text{base}}^H}} \approx 10
{% end %}

{% katex(block=true) %}
N_{\max}^{\text{swarm}} = \sqrt{\frac{(1 - \alpha_A) \cdot \overline{\mathrm{\mathrm{CG}}}_{AA}}{\kappa_{\text{base}}^A}} \approx 6
{% end %}

{% katex(block=true) %}
N_{\max}^{\text{interface}} = \sqrt{\frac{(1 - \alpha_{\text{liaison}}) \cdot \mathrm{\mathrm{CG}}(H_{\text{liaison}}, SC)}{\kappa_{\text{base}}^{\text{liaison}}}}
{% end %}

The interface ceiling {% katex() %}N_{\max}^{\text{interface}}{% end %} counts the number of concurrent swarm tasks the liaison can effectively coordinate, 3 to 5 as a working value. In most team-swarm deployments this ceiling binds before the intra-swarm and intra-human ones. The liaison is a single node, and single nodes have the lowest {% katex() %}N_{\max}{% end %} of any layer.

Adding liaisons to relieve a saturated one creates two coordination problems (inside the human team and between the swarm and multiple liaisons) where there was one. The solution is to raise {% katex() %}\mathrm{\mathrm{CG}}(H_{\text{liaison}}, SC){% end %} through better context compilation and swarm coordinator calibration, or to split the swarm into separate sub-swarms each with their own liaison (Hierarchical tree applied at the team level).

**Roles:** Human principal as root merge authority, domain leads coordinating the human side, one designated swarm liaison bridging team and swarm, a low-{% katex() %}\tau{% end %} swarm coordinator routing work, and temperature-differentiated leaf agents with internal review gates.

**Objective scores:** Parallel swarm and human team execution within their respective ceilings delivers high throughput. Intra-swarm review gates, liaison quarantine, and a human principal merge authority raise containment to very high, while combining swarm temperature spread with human experiential diversity raises diversity to very high. This topology is Pareto non-dominated for real engineering teams.

**Failure mode:** Liaison saturation or low joint {% katex() %}\mathrm{\mathrm{CG}}{% end %}. If the liaison cannot keep up with concurrent swarm tasks or lacks shared context with either side, tasks get mis-specified going in and Byzantine outputs slip through coming out.

**Best for:** Sustained H2AI collaboration across feature development, code review, system design, and incident investigation, replacing the "engineer with a chat window" habit at team scale.

---

### The Pareto Frontier Across Topologies

The three objective functions score each topology differently. The following table shows qualitative scores: ordinal relationships that guide topology selection, without precise numerical values.

<style>
#tbl_pareto + table th:first-of-type { width: 20%; }
#tbl_pareto + table th:nth-of-type(2) { width: 15%; }
#tbl_pareto + table th:nth-of-type(3) { width: 15%; }
#tbl_pareto + table th:nth-of-type(4) { width: 15%; }
#tbl_pareto + table th:nth-of-type(5) { width: 35%; }
</style>
<div id="tbl_pareto"></div>

| Topology | Throughput | Containment | Diversity | Pareto status |
| :--- | :--- | :--- | :--- | :--- |
| Oracle | Medium | High | Low | Dominated: Hierarchical tree and Team-Swarm Hybrid beat it on all three axes |
| Flat panel | Low (large {% katex() %}N{% end %}) | Low | High | Dominated: Ensemble beats it on both throughput and containment |
| Star | Medium | High | High | Dominated: Ensemble matches it on containment and diversity at higher throughput |
| Pipeline | Medium | Low | Low | Dominated: Ensemble beats it on all three axes |
| **Ensemble + CRDT** | **High** | **High** | **High** | **Non-dominated among single-human topologies (Pareto frontier for one human, dominated by Team-Swarm Hybrid when a human team is available)** |
| **Hierarchical tree** | **Very high** | **Very high** | **Medium** | **Non-dominated: Pareto frontier (large {% katex() %}N{% end %}, single human)** |
| **Team-Swarm Hybrid** | **High** | **Very high** | **Very high** | **Non-dominated: Pareto frontier (team scale, real-world)** |

The frontier depends on staffing, because the Team-Swarm Hybrid needs a human team. Across all seven topologies, two are non-dominated: Hierarchical tree and Team-Swarm Hybrid, which matches Ensemble on throughput and beats it on containment and diversity. With a single human, the Team-Swarm Hybrid falls outside the achievable region, and the frontier becomes Ensemble plus Hierarchical tree. Together the three frontier topologies cover the full practical range. Ensemble fits when a single human coordinates a small agent group, and Hierarchical tree extends to larger {% katex() %}N{% end %} within one human's bandwidth. Team-Swarm Hybrid fits when a human team and a specialized agent swarm run concurrently, combining multi-level review containment with both temperature spread and experiential diversity, while the remaining four topologies are dominated.

> In practice, two checks settle the choice. First, when multiple humans collaborate, Team-Swarm Hybrid sits on the frontier. Second, for a single human coordinator, compare {% katex() %}N{% end %} against ensemble capacity: use Ensemble with CRDT merge below it and Hierarchical tree above it. Oracle, Star, Panel, and Pipeline remain workable for simple or low-stakes tasks, though each leaves throughput, containment, or diversity on the table.

### Day-to-Day Protocol: Four Questions Before Every Task

Before deploying any H2AI workflow, four questions locate you on the Pareto surface.

**Question 0. Team task or solo task.**
Multiple humans working toward one output map to Team-Swarm Hybrid, and Questions 1 to 3 then configure it: where the review gates sit, how outputs merge, and whether the swarm needs subtrees. For the hybrid, designate a swarm liaison, assign role-differentiated temperatures, and place a review gate on the highest error-cost role. Because the liaison is the Amdahl serial fraction of the system, the liaison's coordination ceiling bounds {% katex() %}N_{\max}{% end %} regardless of swarm or team size. A single human coordinator answers the same three questions to choose among Oracle, Star, Ensemble, and Hierarchical tree.

**Question 1. Error cost.**
High error cost (security, compliance, production migrations) calls for containment first: low-{% katex() %}\tau{% end %} agents, consensus within subtrees, and mandatory human merge authority. Low error cost (brainstorming, drafts, exploratory analysis) relaxes containment to high-{% katex() %}\tau{% end %} agents with a human acting as a loose filter. When error cost is high for some roles only, the gates and low-{% katex() %}\tau{% end %} consensus apply to those roles or subtrees, and the exploratory branches keep CRDT merge and divergent temperatures (the dominance observation draws the same boundary).

**Question 2. Value of diverse approaches.**
When multiple approaches add signal (architecture decisions, design options, root-cause analysis), pick Ensemble or Hierarchical tree and pass all agent outputs to the merge point without intermediate resolution. When the task has one deterministic output (formatting, routine transforms, single-answer lookups), pick Oracle or Star so diversity does not add noise.

**Question 3. Required agent count.**
A single agent, the Oracle, suffices only when error cost is low. From two agents up to six (within the AI {% katex() %}N_{\max}{% end %} ceiling), Ensemble is the default single-human frontier topology, and it is preferred over a lone Oracle whenever error cost is medium or higher. Past {% katex() %}N > 6{% end %}, switch to a Hierarchical tree where every subtree stays under its own {% katex() %}N_{\max}{% end %} under a human or trusted low-{% katex() %}\tau{% end %} coordinator.

> **Cognitive Map: Topology Catalog.** Seven topologies reduce to three on the Pareto frontier, with Ensemble appearing only when a single human rules out Team-Swarm Hybrid. Pipeline cascades errors and collapses diversity at mediocre throughput, Oracle leaves hallucinations unchecked, and Ensemble dominates both Star and Panel. On the frontier, Ensemble covers solo work below AI {% katex() %}N_{\max}{% end %}, Hierarchical tree covers large-{% katex() %}N{% end %} solo work, and Team-Swarm Hybrid covers multi-human teams paired with specialized swarms, where the liaison's {% katex() %}\mathrm{\mathrm{CG}}{% end %} with both sides bounds system throughput. Checking staffing, error cost, diversity value, and agent count fixes the topology before spawning agents.

---

## Framework in Practice: Worked Example and the Pareto Map

### Worked Example: OAuth2 Authentication Service

A team of three engineers (a principal, a backend lead, and a security engineer) has one week to deliver a new OAuth2 authentication service with two-factor auth and OWASP compliance. Their deliverables cover implementation, security review, automated tests, and API documentation.

Applying the four-question protocol from the previous section resolves the topology in under two minutes:

- **Q0 (Team or solo):** Three engineers collaborate on the service, selecting the Team-Swarm Hybrid path.
- **Q1 (Error cost):** High, because an undetected auth or OWASP flaw ships a production security vulnerability.
- **Q2 (Diversity value):** High, because architecture, cryptographic choices, and test strategy benefit from comparing distinct approaches.
- **Q3 (Agent count):** Five specialized agents, one below the AI {% katex() %}N_{\max}{% end %} ceiling of roughly 6.

{% mermaid() %}
flowchart TD
    classDef entry fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef decide fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef ok fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px;
    classDef alt fill:#f8f6f4,stroke:#6b7280,stroke-width:1px,stroke-dasharray:4 4;
    START[OAuth2 auth service]:::entry --> D0{Q0: Multiple humans?}:::decide
    D0 -->|yes: 3 engineers| D1{Q1: Error cost?}:::decide
    D0 -->|no: single human| ALT0[Solo topology path]:::alt
    D1 -->|high: auth + security| D2{Q2: Diversity value?}:::decide
    D1 -->|low| ALT1[Hybrid with a loose human filter]:::alt
    D2 -->|yes: multiple strategies| D3{Q3: Agent count?}:::decide
    D2 -->|no| ALT2[Hybrid with consensus merge]:::alt
    D3 -->|5 agents below Nmax| RESULT[Team-Swarm Hybrid]:::ok
    D3 -->|above Nmax| ALT3[Hybrid with swarm subtrees]:::alt
{% end %}

Solid lines show the path taken for this task. Dashed gray nodes mark the branches not taken, which remain available if task characteristics change (single engineer, lower error cost, no diversity value, or larger swarm).

The topology is Team-Swarm Hybrid. Now configure it.

**Step 1. Compile dark knowledge into the swarm coordinator's context.**

The human team carries implicit constraints that the agent swarm cannot infer: bcrypt cost factor 12 (above the default of 10 in many bcrypt libraries), Redis for session token storage with no database fallback, the security engineer's veto on any cryptographic primitive choice, and a "production-ready" bar built around 3 AM on-call response. Every one of these belongs to {% katex() %}K_H^{\text{tacit}}{% end %} and must enter the coordinator's system prompt before the swarm starts.

A system prompt shorter than one page is almost certainly missing material constraints for a task of this complexity. The liaison drafts it, and the security engineer reviews it for omissions.

**Step 2. Assign agent roles with calibrated temperatures.**

| Agent role | {% katex() %}\tau{% end %} | Error cost {% katex() %}c_i{% end %} | Function | Edge constraint |
| :--- | :--- | :--- | :--- | :--- |
| Swarm coordinator | 0.05 | n/a | Routes sub-tasks to leaf agents, summarizes for liaison | Low {% katex() %}\tau{% end %}: must be deterministic and auditable |
| Coder agent | 0.4 | Medium | Implements auth logic, token handling, refresh flow | Gated by security agent before output reaches liaison |
| Security agent | 0.1 | **High** | OWASP check, cryptographic primitive review | **Review gate**: blocks coder output if OWASP violation found |
| Test agent | 0.0 | Low | Generates unit and integration tests | Writes tests from the spec, never from the coder's output, and samples differently, for error decorrelation. A different model family decorrelates further |
| Docs agent | 0.8 | Low | API documentation, inline comments | High {% katex() %}\tau{% end %}: diversity has value, errors easily corrected |

**Step 3. Verify the three {% katex() %}N_{\max}{% end %} ceilings.**

Human team: 3 engineers, {% katex() %}N_{\max}^{\text{human}} \approx 10{% end %}. (OK)

Agent swarm: 5 agents, {% katex() %}N_{\max}^{\text{swarm}} \approx 6{% end %}. (OK, one agent of headroom)

Interface: backend lead coordinates with swarm on 3 to 4 concurrent sub-tasks (implementation + security + tests active simultaneously). Within the liaison ceiling of ~5. (OK)

**Step 4. Set the coordination threshold.**

Compute {% katex() %}\mathrm{\mathrm{CG}}{% end %} across the human-swarm interface, the single edge between the liaison and the swarm coordinator. The liaison has invested in context compilation: {% katex() %}J_{\text{eff}} \approx 0.7{% end %} (good system prompt coverage of dark knowledge), {% katex() %}\text{alignment} \approx 0.6{% end %} (backend lead understands agent capabilities). {% katex() %}\mathrm{\mathrm{CG}}(H_{\text{liaison}}, SC) \approx 0.42{% end %}. The threshold {% katex() %}\theta_{\text{coord}} = 0.3{% end %} is met. If a liaison new to this agent configuration missed that threshold, the team would open with a calibration run: a small, verifiable sub-task to measure {% katex() %}\mathrm{\mathrm{CG}}{% end %} before committing the full swarm.

**What changes compared to "engineer with a chat window."**

The team uses no more AI than before, because the difference is structural:

- The security agent's review gate reduces a Byzantine fault (hallucinated OWASP compliance) from a propagation factor of 4 to a propagation factor of 1, quarantined before it reaches the liaison.
- The test agent's {% katex() %}\tau = 0{% end %} and different sampling distribution gives error decorrelation: it catches cases the coder agent missed because their output distributions diverge.
- The principal sees merged, pre-reviewed output in place of raw agent output, which preserves human bandwidth for the decisions that require consequence-awareness.

These effects come from *positioned* agents, with no increase in their number.

---

### The Pareto Map

Every topology in this catalog scores on the same three axes. Before reading the matrix, each axis needs a concrete definition tied directly to a mechanism developed earlier in this post.

**Throughput (T)** measures how much work the topology completes per unit time before coordination overhead dominates. The USL formula {% katex() %}X(N) = N / (1 + \alpha(N-1) + \kappa_{\text{eff}} N(N-1)){% end %} peaks at {% katex() %}N_{\max}{% end %} and falls on both sides, so a high T score reflects agents spending most of their budget on productive work while waiting little on coordination messages. The Hierarchical Tree scores T = 95% because the coordinator converts quadratic message overhead into linear overhead: each leaf reports to one parent and to no peer. At eight agents, a Flat Panel scores T = 18% because every agent's output reaches the human unfiltered, so human reading time becomes the serial bottleneck behind which parallel work queues.

**Containment (E)** measures how well the topology limits error propagation. From the Byzantine model, the propagation factor is {% katex() %}N-1{% end %} for a flat topology and {% katex() %}k{% end %} (the branching factor) for a hierarchy. A high E score keeps a hallucinated result, a miscalibrated confidence, or an OWASP violation quarantined inside its originating subtree so it cannot contaminate downstream agents. The Hierarchical Tree scores E = 96% because the coordinator walls off each subtree: a leaf agent's error reaches at most {% katex() %}k{% end %} peers before the coordinator intercepts it. A Pipeline scores E = 18% because each stage feeds directly into the next: an error in stage 2 is amplified by every downstream stage without any cross-subtree review gate.

**Diversity (D)** measures the entropy of the topology's temperature and knowledge distribution, {% katex() %}H(\tau) = -\sum p(\tau_i) \log p(\tau_i){% end %}. High D means agents hold meaningfully different world models, which is what Condorcet condition 2 requires for uncorrelated errors. A high-D topology catches failure classes that a low-D topology misses because the agents diverge in their sampling distributions. Ensemble + CRDT scores D = 90% because agents run independently at different temperatures and merge via CRDT, preserving epistemic diversity without calling consensus. Oracle scores D = 20% because a single agent at a single {% katex() %}\tau{% end %} produces a single epistemic stance.

D pulls against T, and in a tree it also pulls against E. More diversity means more divergent intermediate conclusions, more merge work, a higher {% katex() %}\kappa_{\text{eff}}{% end %} and lower T. Intermediate merges that contain errors also condense minority views, which is the tree's trade. The Team-Swarm Hybrid avoids most of it because its diversity sources reach the principal's merge intact. The three frontier topologies sit at different points on this tension curve. Hierarchical tree and Team-Swarm Hybrid do not dominate each other: the tree leads on T and E, the hybrid on D. Team-Swarm Hybrid dominates Ensemble (equal T, higher E and D), so Ensemble holds its frontier place only when a single human puts the hybrid out of reach.

**Reading a single row: Hierarchical Tree at T = 95%, E = 96%, D = 60%.**

The 95% T score comes from a USL computation calibrated to the five-agent OAuth2 swarm above: the interface common ground from Step 4 stands in for the swarm's mean, {% katex() %}\overline{\mathrm{\mathrm{CG}}} = 0.42{% end %}, low serial contention {% katex() %}\alpha = 0.05{% end %} for parallel leaf work, and review-heavy base coherency {% katex() %}\kappa_{\text{base}} = 0.016{% end %} (heavier per-pair sync than the generic AI baseline in the Three Curves table). Under those values, {% katex() %}\kappa_{\text{eff}} = \kappa_{\text{base}} / \overline{\mathrm{\mathrm{CG}}} \approx 0.038{% end %} puts {% katex() %}N_{\max} \approx 5{% end %} for a flat mesh. For the tree with branching factor 3, the calculation assumes {% katex() %}\kappa_{\text{eff}} \approx 0.003{% end %}, about a thirteenth of the flat value, because leaves synchronize only with their merge authority and the authority's review replaces the pairwise checks among its children. That figure is the macro-approximation in the dominance observation, an assumption with no derivation behind it, and it puts the tree's ceiling near 18. At {% katex() %}N = 5{% end %} agents, the flat mesh sits at its peak while the tree is still climbing. Measured against the contention-only ceiling {% katex() %}N / (1 + \alpha(N-1)) \approx 4.17{% end %}, the tree keeps 95% (3.97) while the flat mesh keeps 61% (2.55), placing the tree at the top of the throughput column.

The 96% E score follows from the propagation model. In the catalog's tree, a hallucinated result from the crypto leaf reaches only the Security subtree's merge authority, which quarantines it before it can touch the Performance or Architecture subtrees or the principal. That bounds propagation by the branching factor, where a flat mesh of the same six leaves exposes {% katex() %}N - 1 = 5{% end %} peers. More importantly, no output crosses a subtree boundary without clearing a sub-merge authority first. Pipeline carries no such gate: each stage sits downstream of the last, so propagation equals stages minus one with no interception.

The 60% D score is the topology's deliberate cost. Diversity exists at the leaf level, with design-A and design-B as competing proposals under the Architecture subtree, yet each intermediate merge authority condenses its children's outputs before the root sees them, filtering minority views along the way. The entropy reaching the principal is lower than the entropy at the leaves, so part of the inference-time error decorrelation is lost at the intermediate merges. Team-Swarm Hybrid scores D = 95% against the tree's 60% because both of its diversity sources, the swarm's temperature spread and the human team's experiential diversity, survive to the principal's merge. A tree recovers part of that gap when sub-merge authorities preserve dissenting views as annotated, unresolved items, the fix noted under Topology 6.

Each topology in the matrix below is scored the same way, from a mechanism.

<div style="margin:2rem 0 0.5rem;">
<canvas id="pareto-canvas" aria-label="Decision matrix heatmap of H2AI topologies across Throughput, Containment, and Diversity" style="width:100%;aspect-ratio:700/430;display:block;border-radius:6px;"></canvas>
<script>
(function(){
var canvas=document.getElementById('pareto-canvas');
if(!canvas)return;
var ctx=canvas.getContext('2d');
var pts=[
  {name:'Hierarchical tree',T:0.95,E:0.96,D:0.60,front:true},
  {name:'Team-Swarm Hybrid',T:0.84,E:0.91,D:0.95,front:true},
  {name:'Ensemble + CRDT',T:0.84,E:0.84,D:0.90,front:true,solo:true},
  {name:'Star',T:0.52,E:0.78,D:0.75,front:false},
  {name:'Oracle',T:0.50,E:0.88,D:0.20,front:false},
  {name:'Pipeline',T:0.48,E:0.18,D:0.20,front:false},
  {name:'Flat Panel',T:0.18,E:0.18,D:0.90,front:false}
];
var ANAMES=['T  Throughput','E  Containment','D  Diversity'];
var ACOLS=['#2860a8','#a05020','#169040'];
function cCol(v,dark){
  var r,g,b;
  if(v<0.5){var t=v*2;r=Math.round(217+(240-217)*t);g=Math.round(83+(173-83)*t);b=Math.round(79+(78-79)*t);}
  else{var t2=(v-0.5)*2;r=Math.round(240+(92-240)*t2);g=Math.round(173+(184-173)*t2);b=Math.round(78+(92-78)*t2);}
  if(dark){r=Math.round(r*0.70);g=Math.round(g*0.70);b=Math.round(b*0.70);}
  return 'rgb('+r+','+g+','+b+')';
}
function cTxt(v,dark){return dark?'#eee':((v>=0.38&&v<=0.76)?'#333':'#fff');}
function draw(){
  var r=canvas.getBoundingClientRect();
  var dpr=window.devicePixelRatio||1;
  canvas.width=r.width*dpr;canvas.height=r.height*dpr;
  ctx.scale(dpr,dpr);
  var W=r.width,H=r.height;
  var dark=window.matchMedia('(prefers-color-scheme: dark)').matches;
  var bg=dark?'#1e1e1e':'#fafafa';
  var tc=dark?'#ccc':'#222';
  var sc=dark?'#888':'#777';
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  var fsS=Math.max(9,W*0.014);
  var fsC=Math.max(11,W*0.018);
  var fsL=Math.max(10,W*0.016);
  var nameW=W<460?W*0.32:Math.min(W*0.26,190);
  var mkW=W<460?W*0.18:Math.min(W*0.13,95);
  var cZ=W-nameW-mkW;
  var cW=cZ/3;
  var hH=Math.max(40,fsL*2.8);
  var rH=(H-hH)/pts.length;
  for(var a=0;a<3;a++){
    ctx.font='bold '+fsL+'px system-ui,sans-serif';
    ctx.fillStyle=ACOLS[a];ctx.textAlign='center';
    ctx.fillText(W<460?ANAMES[a].charAt(0):ANAMES[a],nameW+(a+0.5)*cW,hH*0.64);
  }
  ctx.font=fsS+'px system-ui,sans-serif';ctx.fillStyle=sc;
  ctx.textAlign='right';ctx.fillText('topology',nameW-8,hH*0.64);
  ctx.textAlign='left';ctx.fillText('verdict',nameW+cZ+8,hH*0.64);
  ctx.strokeStyle=dark?'rgba(255,255,255,0.20)':'rgba(0,0,0,0.18)';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(0,hH);ctx.lineTo(W,hH);ctx.stroke();
  for(var i=0;i<pts.length;i++){
    var p=pts[i];
    var ry=hH+i*rH;
    if(i%2===0){ctx.fillStyle=dark?'rgba(255,255,255,0.025)':'rgba(0,0,0,0.025)';ctx.fillRect(0,ry,W,rH);}
    if(p.front){
      ctx.fillStyle=dark?'rgba(46,204,113,0.10)':'rgba(46,204,113,0.07)';
      ctx.fillRect(0,ry,W,rH);
      ctx.fillStyle='#2ecc71';ctx.fillRect(0,ry+rH*0.08,3,rH*0.84);
    }
    var vals=[p.T,p.E,p.D];
    for(var c=0;c<3;c++){
      var cx=nameW+c*cW;
      var pad=Math.max(4,rH*0.13);
      var cw=cW-pad*2;var ch=rH-pad*2;
      ctx.fillStyle=cCol(vals[c],dark);
      ctx.beginPath();
      if(ctx.roundRect){ctx.roundRect(cx+pad,ry+pad,cw,ch,4);}else{ctx.rect(cx+pad,ry+pad,cw,ch);}
      ctx.fill();
      ctx.font='bold '+fsC+'px system-ui,sans-serif';
      ctx.fillStyle=cTxt(vals[c],dark);ctx.textAlign='center';
      ctx.fillText(Math.round(vals[c]*100)+'%',cx+pad+cw/2,ry+pad+ch/2+fsC*0.38);
    }
    ctx.font=(p.front?'bold ':'')+fsS+'px system-ui,sans-serif';
    ctx.fillStyle=p.front?tc:sc;ctx.textAlign='right';
    ctx.fillText(p.name,nameW-8,ry+rH/2+fsS*0.38);
    ctx.font=(p.front?'bold ':'')+fsS+'px system-ui,sans-serif';
    ctx.fillStyle=p.front?'#2ecc71':sc;ctx.textAlign='left';
    ctx.fillText(p.solo?'solo only':(p.front?'frontier':'dominated'),nameW+cZ+8,ry+rH/2+fsS*0.38);
    ctx.strokeStyle=dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.07)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(0,ry+rH);ctx.lineTo(W,ry+rH);ctx.stroke();
  }
  ctx.strokeStyle=dark?'rgba(255,255,255,0.25)':'rgba(0,0,0,0.20)';ctx.lineWidth=1.5;
  ctx.setLineDash([5,4]);
  ctx.beginPath();ctx.moveTo(0,hH+3*rH);ctx.lineTo(W,hH+3*rH);ctx.stroke();
  ctx.setLineDash([]);
  for(var d=0;d<=3;d++){
    ctx.strokeStyle=dark?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.08)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(nameW+d*cW,hH);ctx.lineTo(nameW+d*cW,hH+pts.length*rH);ctx.stroke();
  }
}
function init(){draw();}
if('IntersectionObserver' in window){
  new IntersectionObserver(function(en,ob){
    if(en[0].isIntersecting){ob.disconnect();init();}
  },{threshold:0.1}).observe(canvas);
}else{init();}
window.addEventListener('resize',function(){draw();});
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){draw();});
}());
</script>
</div>
<figcaption>Figure: H2AI topology decision matrix. Cells are colored from green (high score) through amber to red (low score). The three Pareto frontier topologies (Ensemble on the single-human frontier) are shaded green and separated from dominated topologies by a dashed divider. The Pareto property is directly visible: no dominated topology is green across all three columns simultaneously.</figcaption>

A topology stays Pareto non-dominated under Definition 9 whenever no alternative matches it across all three columns while beating it on one. The three frontier topologies hold the green band at the top, each trading off a single column deliberately:

- **Hierarchical tree**: the only frontier topology with an amber cell, Diversity at 60%. It leads on T and E.
- **Team-Swarm Hybrid**: fully green, with the highest D (95%), high E (91%) and solid T (84%).
- **Ensemble + CRDT**: fully green, equal to Team-Swarm on T (84%) and slightly lower on E and D. Team-Swarm dominates it whenever a human team is available, while for a single human it is the low-overhead default when neither extreme is required.

Each dominated topology except Star carries at least one red cell, while Star is amber on throughput. Pipeline has red E and D because both containment and epistemic diversity collapse. Oracle has red D because strong containment comes with no diversity, and Flat Panel has red T and E because it keeps diversity without throughput or containment structure.

---

## Closing: The Same Tax, Paid in Different Currencies

The coordination constant {% katex() %}\kappa{% end %} is paid in nanoseconds on a memory bus, in meeting hours on an engineering team, and in tokens in a multi-agent system, under the same equation in all three settings.

Every system of interacting nodes, whether transistor-level state machines, neural networks trained on human language, or engineers on a product team, meets that quadratic wall. Mutual consistency creates the wall directly: private worlds must converge enough to coordinate action without collapsing into an echo chamber.

Gunther's equation captures the wall, and the epistemic extension explains why it arrives at such different scales. Effective coherency {% katex() %}\kappa_{\text{eff}}{% end %} divides the hardware floor by common ground, which falls from 1 for CPU cores to about 0.6 for human teams (a {% katex() %}1.67\times{% end %} penalty) and about 0.4 for AI agents (a {% katex() %}2.5\times{% end %} penalty). With each layer's base cost added, the ceiling falls from roughly 57 cores to 10 engineers to 6 agents.

The structural response repeats at every layer: convert quadratic coordination to linear coordination through hierarchy, and preserve epistemic diversity through merge semantics that keep every contribution. MESI uses a bus arbiter, engineering organizations use team leads and architecture review boards, and multi-agent systems use CRDT-merge coordinator agents.

The eight-agent swarm in the opening illustration fell back to the four-agent level with no defect in any individual agent. Both ran under the same ceiling: four agents stayed below {% katex() %}N_{\max} \approx 6{% end %} while eight crossed above it, far enough that the calibrated AI curve puts eight within 2% of four, a crossing computable from {% katex() %}\alpha{% end %}, {% katex() %}\kappa_{\text{base}}{% end %}, and {% katex() %}\overline{\mathrm{\mathrm{CG}}}{% end %} before generating the first token.

---

## Citations

1. Gunther, N. J. (1993). *A Simple Capacity Model of Massively Parallel Transaction Systems.* CMG Conference Proceedings.
2. Papamarcos, M. S. & Patel, J. H. (1984). *A Low-Overhead Coherence Solution for Multiprocessors with Private Cache Memories.* Proceedings of the 11th Annual International Symposium on Computer Architecture (ISCA '84), pp. 348–354. ACM. DOI: 10.1145/800015.808204.
3. Wittgenstein, L. (1953). *Philosophical Investigations.* Blackwell Publishing.
4. Dunbar, R. I. M. (1992). *Neocortex Size as a Constraint on Group Size in Primates.* Journal of Human Evolution, 22(6), 469–493.
5. Dunbar, R. I. M. (1993). *Coevolution of Neocortex Size, Group Size and Language in Humans.* Behavioral and Brain Sciences, 16(4), 681–694.
6. Lindenfors, P., Wartel, A., & Lind, J. (2021). *'Dunbar's number' deconstructed.* Biology Letters, 17(5), 20210158. DOI: 10.1098/rsbl.2021.0158.
7. Matsutani, S., Ohmori, S., Hiranabe, K., & Hanyuda, E. (2023). *Conway's law, revised from a mathematical viewpoint.* arXiv:2311.10475.
8. Kim, Y., Gu, K., Park, C., Park, C., Schmidgall, S., Heydari, A. A., Yan, Y., Zhang, Z., et al. (2025). *Towards a Science of Scaling Agent Systems.* arXiv:2512.08296 (v3, April 2026).
9. Wang, Y., Shen, X., Han, Y., Backes, M., Chen, P.-Y., & Ho, T.-Y. (2026). *OrgAgent: Organize Your Multi-Agent System like a Company.* arXiv:2604.01020.
10. Coshow, T. & Zamanian, K. (2025). *Multiagent Systems in Enterprise AI: Efficiency, Innovation and Vendor Advantage.* Gartner, December 18, 2025.
11. Condorcet, M. J. A. N. de (1785). *Essai sur l'Application de l'Analyse à la Probabilité des Décisions Rendues à la Pluralité des Voix.*
12. Hong, L. & Page, S. E. (2004). *Groups of Diverse Problem Solvers Can Outperform Groups of High-Ability Problem Solvers.* Proceedings of the National Academy of Sciences, 101(46), 16385–16389. DOI: 10.1073/pnas.0403723101.
13. Kim, E., Garg, A., Peng, K., & Garg, N. (2025). *Correlated Errors in Large Language Models.* Proceedings of the 42nd International Conference on Machine Learning (ICML 2025). arXiv:2506.07962.
14. List, C. & Pettit, P. (2002). *Aggregating Sets of Judgments: An Impossibility Result.* Economics and Philosophy, 18(1), 89–110. DOI: 10.1017/S0266267102001098.
