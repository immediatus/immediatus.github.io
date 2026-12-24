+++
authors = ["Yuriy Polyulya"]
title = "The Constraint Sequence and the Handover Boundary"
description = "The right build order prevents sophisticated capabilities from collapsing before their foundations exist. For autonomic edge capabilities that order comes from a prerequisite graph, constraint migration, and a phase gate framework. Handing control between people and the machine needs its own constructs: predictive triggering for cognitive inertia, asymmetric trust dynamics, Merkle-gated command validation, semantic compression against alert fatigue, and a hardware interlock that no autonomic loop can override."
date = 2026-02-19
updated = 2026-12-22
slug = "autonomic-edge-part6-constraint-sequence"

[taxonomies]
tags = ["distributed-systems", "systems-thinking", "optimization"]
series = ["autonomic-edge-architectures"]

[extra]
toc = false
series_order = 6
series_title = "Autonomic Edge Architectures: Self-Healing Systems in Contested Environments"
series_description = """Edge systems can't treat disconnection as an exceptional error, because it is the default condition. This series builds the formal foundations for systems that self-measure, self-heal, and improve under stress without human intervention, grounded in control theory, Markov models, and CRDT state reconciliation. Every quantitative claim comes with an explicit assumption set."""
+++

---

## Prerequisites

This final article synthesizes the complete series. [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md) develops the connectivity state \\(C(t)\\) and its regime model, the capability hierarchy (L0 to L4), and the fundamental inversion that defines edge. [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md) covers distributed health monitoring, the observability priority order, and {% term(url="@/blog/2026-01-22/index.md#def-24", def="Epidemic dissemination protocol in which each node contacts random neighbors to propagate state. Convergence time grows with the logarithm of fleet size") %}gossip{% end %}-based awareness. [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md) addresses {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute loop sharing a Knowledge base for autonomous control") %}MAPE-K{% end %} autonomous healing {{ cite(ref="1", title="Kephart & Chess (2003). The Vision of Autonomic Computing") }}, recovery ordering, and cascade prevention under partition. [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md) covers state reconciliation, {% term(url="@/blog/2026-02-05/index.md#def-58", def="Conflict-free Replicated Data Type. Its merge is commutative, associative and idempotent. Replicas converge without coordination") %}CRDT{% end %}s, decision authority hierarchies, and the coherence protocol. [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md) develops systems that improve under stress, the {% term(url="@/blog/2026-02-12/index.md#def-91", def="Decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. Past any threshold a human decides") %}judgment horizon{% end %}, and the limits of automation.

The preceding articles developed the *what*: the capabilities required for autonomic edge architecture. This article addresses the *when*: in what order should these capabilities be built? The {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} determines success or failure. Build in the wrong order, and you waste resources on sophisticated capabilities that collapse because their foundations are missing.

---

## Theoretical Contributions

This article develops the theoretical foundations for capability sequencing in autonomic edge systems. It models edge capability dependencies as a directed acyclic graph (DAG) and takes valid development sequences as topological orderings with priority-weighted optimization. It models how binding constraints shift across connectivity states and adversarial adaptation, and states that shift as an explicit assumption. It derives resource allocation bounds for autonomic overhead, which show that optimization infrastructure competes with the system being optimized. It defines {% term(url="#def-103", def="Phase Gate Function: conjunction predicate over validation conditions. It opens only when every prerequisite meets its threshold at once") %}phase gate{% end %} functions as conjunction predicates over verification conditions, a mathematical foundation for systematic validation, and adopts the design rule that valid system evolution keeps all prior gate conditions satisfied, which builds regression testing into the sequence. Finally, it formalizes five constructs at the automation boundary: predictive handover triggering ({% term(url="#prop-74", def="Predictive handover criterion: a design rule. Handover starts when autonomy confidence falls to a trigger above the failure floor. The margin is the confidence lost during the operator's recovery of situational awareness") %}predictive handover criterion{% end %}), asymmetric trust dynamics ({% term(url="#def-105", def="Asymmetric Trust Dynamics: operator trust falls by a large fraction after each failure. It climbs back slowly after each success") %}Definition 105{% end %}), causal barriers for stale commands ({% term(url="#def-106", def="Causal Barrier: a human command is accepted only when the operator's Merkle root matches the fleet's root, allowing for propagation delay. Stale commands are rejected") %}Definition 106{% end %}), semantic compression against alert fatigue ({% term(url="#def-107", def="Intent Health Indicator: maps fleet health telemetry to one of three labels. The labels are Aligned, Drifted and Diverged") %}Definition 107{% end %}), and the L0 Physical Safety Interlock ({% term(url="#def-108", def="L0 Physical Safety Interlock: hardware-enforced safety constraint that software cannot override. It is the last line of defense") %}Definition 108{% end %}) that bypasses the entire {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute with a shared Knowledge base. The four-phase autonomic control loop behind self-healing") %}MAPE-K{% end %} stack when hardware safety demands it {{ cites(ref="3", refs="3, 4", title="Salehie & Tahvildari (2009). Self-Adaptive Software: Landscape and Research Challenges. Lee (2008). Cyber Physical Systems: Design Challenges") }}.

These contributions build on the Theory of Constraints, formal verification and systems engineering practice, adapting each for contested edge deployments {{ cites(ref="5", refs="5, 6", title="Satyanarayanan (2017). The Emergence of Edge Computing. ETSI GS MEC 003 (2019). MEC Framework and Reference Architecture") }}.

*Numbering note: definition numbers continue the series sequence. Definitions 128, 129 and 130 keep their published numbers, which places them out of order here (Definition 130 between 94 and 95, Definitions 128 and 129 between 95 and 98). The numbers 96, 97 and 111 to 127 are not used in the series.*

---

## Opening Narrative: The Wrong Order

Edge Platform Team: PhD ML expertise, cloud deployment veterans, project allocation of 2,400 p.u. *(illustrative value)* (project baseline units). Mission: intelligent monitoring for {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle autonomous ground convoy in contested mountainous terrain. Active electronic warfare requires autonomous operation at every command level") %}CONVOY{% end %} vehicles. Six months produced 94% *(illustrative value)* detection accuracy in lab.

Within 72 hours *(illustrative value)* of deployment: offline on 8 of 12 vehicles *(illustrative value)*.

The engineering was competent. The failure came from **wrong sequencing**: ML assumed continuous connectivity (terrain averaged 23% *(illustrative value)*), GPU inference assumed stable power (shed first under stress), and fleet correlation assumed a reliable mesh that was never validated.

The post-mortem revealed every layer was missing. L0 partition survival was not validated, and self-measurement was assumed and never implemented with independent local health. Self-healing was absent. Fleet coherence was built on an unstable foundation, and the sophisticated analytics (2,000 p.u. *(illustrative value)*) collapsed without those foundations.

They built L3 capability before validating L0. The roof before the foundation.

Cloud-native intuition fails at edge: you can't iterate quickly when mistakes may be irrecoverable. The {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} matters.

---

## The Constraint Sequence Framework

> Building edge capabilities in the wrong order produces expensive failures. A team that delivers 94% *(illustrative value)* detection accuracy in a lab can find 8 of 12 vehicles *(illustrative value)* offline within 72 hours *(illustrative value)* of deployment, because the ML assumed continuous connectivity, the GPU assumed stable power, and neither was validated before the analytics layer was built. Applying the Theory of Constraints to capability sequencing resolves this: every system has a current binding constraint, and optimizing anything other than that constraint is wasted effort. The constraint sequence formalizes the required ordering: a total ordering over capabilities where each prerequisite must be substantially solved before its dependent can become binding. The sequencing is context-dependent. Edge constraints differ from cloud-native ones in type (survival vs. performance), iteration speed (days vs. hours) and mistake recovery (often irrecoverable vs. rollback). Sequence errors at the edge therefore cost more and take longer to detect.

### Review: Constraint Sequence from Platform Engineering

<span id="def-92"></span>
**Definition 92** (Constraint Sequence). *A {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} for system \\(S\\) is a total ordering {% katex() %}\sigma: \Omega \rightarrow \mathbb{N}{% end %} over the set of constraints {% katex() %}\Omega{% end %} *(\\(\Omega\\) denotes the constraint set throughout this article, and the calligraphic \\(\mathcal{C}\\) is reserved for connectivity state and connected-cluster sets)* such that addressing constraint \\(c_i\\) before its prerequisites {% katex() %}\text{prereq}(c_i){% end %} provides zero value:*

{% katex(block=true) %}
\forall c_i \in \Omega: \sigma(c_j) < \sigma(c_i) \quad \forall c_j \in \text{prereq}(c_i)
{% end %}

> **Analogy:** A spacecraft re-entry checklist: the parachutes deploy only after the heat shield has carried the capsule through peak heating. Each step has verified preconditions.

**Logic:** A valid constraint sequence is a topological ordering of the prerequisite DAG. Any ordering that violates a prerequisite edge wastes effort, because the dependent capability provides zero value without its foundation.

{% mermaid() %}
stateDiagram-v2
    [*] --> Phase0 : system boot
    Phase0 --> Phase1 : G0 passes hardware trust and L0 survival
    Phase1 --> Phase2 : G1 passes local detection, healing and partition survival
    Phase2 --> Phase3 : G2 passes cluster formation, gossip and authority
    Phase3 --> Phase4 : G3 passes CRDT reconciliation and hierarchy
    Phase4 --> Phase5 : G4 passes learning, judgment horizon and handover
    Phase5 --> [*] : G5 passes integration and red team
    Phase1 --> Phase0 : gate fails rollback
    Phase2 --> Phase1 : gate fails rollback
    Phase3 --> Phase2 : gate fails rollback
    Phase4 --> Phase3 : gate fails rollback
    Phase5 --> Phase4 : gate fails rollback
    Phase3 --> Phase3 : holding awaiting prerequisites
{% end %}

The Theory of Constraints, developed by Eliyahu Goldratt, observes that every system has a bottleneck, the constraint that limits overall throughput. Optimizing anything other than the current constraint is wasted effort. Only by identifying and addressing constraints in sequence can a system improve.

Applied to software systems, this becomes the **Constraint Sequence** principle:

> **Systems fail in a specific order. Each constraint provides a limited window to act. Solving the wrong problem at the wrong time is an expensive way to learn which problem should have come first.**

In platform engineering, common {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %}s follow four patterns. The first is reliability before features (a feature that crashes the system provides negative value). The second is observability before optimization (you cannot optimize what you cannot measure). The third is security before scale (vulnerabilities multiply with scale), and the fourth is simplicity before sophistication (complex solutions to simple problems create maintenance debt).

The {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} depends on context. But within a given context, some orderings are strictly correct and others are strictly wrong. The {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle autonomous ground convoy in contested mountainous terrain. Active electronic warfare requires autonomous operation at every command level") %}CONVOY{% end %} team's failure was solving constraint #7, the L3 analytics that sit seventh on the critical path derived below, before constraints #1-6 were addressed.

### Edge-Specific Constraint Properties

Edge computing introduces constraint properties that differ from cloud-native systems {{ cites(ref="5", refs="5, 6", title="Satyanarayanan (2017). The Emergence of Edge Computing. ETSI GS MEC 003 (2019). MEC Framework and Reference Architecture") }}:

<style>
#tbl_constraints + table th:first-of-type { width: 20%; }
#tbl_constraints + table th:nth-of-type(2) { width: 40%; }
#tbl_constraints + table th:nth-of-type(3) { width: 40%; }
</style>
<div id="tbl_constraints"></div>

| Property | Cloud-Native | Tactical Edge |
| :--- | :--- | :--- |
| **Constraint type** | Performance, cost, scale | Survival, trust, autonomy |
| **Iteration speed** | Fast (minutes to hours) | Slow (days to weeks) |
| **Mistake recovery** | Usually recoverable (rollback) | Often irrecoverable (lost platform) |
| **Feedback loop** | Continuous telemetry | Intermittent, delayed |
| **Constraint stability** | Relatively static | Shifts with connectivity state |
| **Failure visibility** | Immediate (monitoring) | Delayed (post-reconnect) |

What does this mean in practice?

Survival constraints precede all others {{ cite(ref="7", title="Avizienis et al. (2004). Basic Concepts and Taxonomy of Dependable Computing") }}. In the cloud, Kubernetes restarts a crashed service. At the edge, a crashed drone may be physically unrecoverable, so the survival constraint (L0) must be addressed before any higher capability. Trust constraints are foundational. Cloud systems assume the hardware is trustworthy because the datacenter is physically secured, while edge systems may face an adversary with physical access, which makes hardware trust a prerequisite for believing any software health report. Autonomy constraints compound over time. A cloud service that fails during a partition suffers downtime, but an edge system that fails during a partition may make irrecoverable decisions, so autonomy capabilities must be validated before autonomous operation. Feedback delays hide sequence errors. In the cloud, monitoring exposes wrong sequencing quickly, while at the edge a sequence error may not appear until post-mission analysis, after the damage is done.

The implication: **{% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} is more critical at the edge than in cloud**. Errors are more expensive, less recoverable, and slower to detect. Getting the sequence right the first time is a requirement.

> **Cognitive Map**: The constraint sequence framework establishes the conceptual foundation for the entire article. {% term(url="#def-92", def="Constraint Sequence: ordered list of autonomic capabilities activated in prerequisite order. Violating the order creates unstable systems") %}Definition 92{% end %} formalizes the ordering requirement as a total ordering in which prerequisites are satisfied before dependents, so the constraint that limits throughput is addressed first. The cloud-vs-edge comparison table shows why sequence errors are so costly at the edge: irrecoverable mistakes, delayed feedback, and survival constraints that have no cloud analogue. The CONVOY team's failure (built L3 before validating L0) is the concrete example that motivates the formal framework.

---

## The Edge Prerequisite Graph

> Knowing that capabilities have prerequisites does not tell you which sequences are valid or which parallel work is safe. For that you need the specific dependency graph for edge systems. The prerequisite graph is a DAG where an edge A\\(\to\\)B means A must be substantially solved before B can become the binding constraint. The {% term(url="#prop-66", def="Valid sequence existence: a valid constraint sequence exists exactly when the prerequisite graph is acyclic. The valid sequences are its topological orders") %}valid-sequence condition{% end %} states that valid sequences exist if and only if the graph is acyclic. The critical path (Hardware Trust \\(\to\\) L0 \\(\to\\) Self-Measurement \\(\to\\) Self-Healing \\(\to\\) Fleet Coherence \\(\to\\) L2 \\(\to\\) L3 \\(\to\\) L4) is the minimum 8-stage sequential path to full capability. Paths through the DAG differ: the critical path cannot be shortened by parallelism, but the parallelizable stages (L1 and Self-Measurement can develop simultaneously after L0) represent genuine acceleration opportunities. Hardware trust is the deepest prerequisite: all software health reports are suspect if the hardware is compromised.

### Dependency Structure of Edge Capabilities

<span id="def-93"></span>
**Definition 93** (Prerequisite Graph). *The {% term(url="#def-93", def="Dependency graph of capabilities. An edge from A to B means A is substantially solved before B becomes binding. Valid sequences are its topological orders") %}prerequisite graph{% end %} \\(G = (V, E)\\) is a directed acyclic graph where \\(V\\) is the set of capabilities and \\(E\\) is the set of prerequisite relationships. An edge \\((u, v) \in E\\) indicates that capability \\(u\\) must be validated before capability \\(v\\) can be developed.*

<span id="prop-66"></span>
In {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %}, fleet coherence across 47 drones presupposes that each drone's local healing loop is already stable, a dependency that cannot be reversed. In {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %}, the 127-sensor health-propagation mesh cannot converge until each sensor's anomaly-detection baseline is established. The question in both cases is whether a valid build order always exists when capabilities have prerequisites.

**Valid sequence existence.** A valid development sequence exists if and only if the {% term(url="#def-93", def="Dependency graph of capabilities. An edge from A to B means A is substantially solved before B becomes binding. Valid sequences are its topological orders") %}prerequisite graph{% end %} is acyclic. When \\(G\\) is a DAG, the valid sequences are exactly the topological orderings of \\(G\\).

> **What this means in practice**: You cannot always build the capabilities you want in the order you want, because some require others to be stable first. The Prerequisite Graph ({% term(url="#def-93", def="Prerequisite Graph: DAG of capability dependencies. An edge from A to B means A is validated before B is activated") %}Definition 93{% end %}) is a hard dependency ordering. Deploying fleet coherence before self-healing is stable creates a system that can lose its coherence layer during a failure event with no recovery path.

The statement is the classical result on topological sorting written in the vocabulary of Definition 92: a directed graph admits a topological ordering if and only if it is acyclic, and Definition 92 makes each topological ordering a valid development sequence. It carries no proof beyond that result, so it is kept as a plain statement.

The condition does not validate the graph. If the development team's model omits an implicit runtime dependency, such as the Monitor, Healer and Resource Manager cycle, a sequence that passes the acyclicity check may still produce a cold-start deadlock. The check certifies the team's model of the graph, and the hardware instantiates whatever dependency structure actually exists.

Edge capabilities form a directed acyclic graph (DAG) of prerequisites. Some capabilities depend on others, and some can be built in parallel. The graph structure determines valid build sequences.

{% mermaid() %}
graph TD
    subgraph Foundation["Phase 0: Foundation"]
    HW["Hardware Trust<br/>(secure boot, attestation)"]
    end
    subgraph Survival["Phase 1: Local Autonomy"]
    L0["L0: Survival<br/>(safe state, power mgmt)"]
    SM["Self-Measurement<br/>(anomaly detection)"]
    SH["Self-Healing<br/>(MAPE-K loop)"]
    end
    subgraph Coordination["Phase 2-3: Coordination"]
    L1["L1: Basic Mission<br/>(core function)"]
    FC["Fleet Coherence<br/>(CRDTs, reconciliation)"]
    L2["L2: Local Coordination<br/>(cluster ops)"]
    end
    subgraph Integration["Phase 4-5: Integration"]
    L3["L3: Fleet Integration<br/>(hierarchy, authority)"]
    AF["Anti-Fragility<br/>(learning, adaptation)"]
    L4["L4: Full Capability<br/>(optimized operation)"]
    end

    HW --> L0
    L0 --> L1
    L0 --> SM
    SM --> SH
    L1 --> FC
    SH --> FC
    FC --> L2
    L2 --> L3
    SM --> AF
    SH --> AF
    FC --> AF
    L3 --> L4
    AF --> L4

    style HW fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style L0 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style SM fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style SH fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style FC fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style L4 fill:#f8f6f4,stroke:#6b7280,stroke-width:1px
{% end %}

> **Read the diagram**: Hardware Trust (HW) is the absolute foundation: nothing above it is valid if the hardware is compromised. L0 must be validated before any other capability begins. Self-Measurement (SM) and Self-Healing (SH) follow in sequence after L0. Fleet Coherence (FC) feeds L2, and through it L3, and also feeds Anti-Fragility (AF). L4 at the top is reachable only after *both* L3 and AF are validated, so the two paths through the graph must converge before full capability is achievable.

> **Two distinct graphs: development vs. runtime**: {% term(url="#def-93", def="Prerequisite Graph: DAG of capability dependencies. An edge from A to B means A is validated before B is activated") %}Definition 93{% end %} models *capability development sequencing*. Runtime boot order is a different graph: at runtime, Monitor, Healer and Resource Manager form a cyclic dependency ring that cannot be topologically sorted. The {% term(url="@/blog/2026-01-15/index.md#def-18", def="Dependency Isolation Requirement: each capability level depends only on equal or lower levels. L0 depends on nothing above it") %}L0 Dependency Isolation Requirement{% end %} breaks this cycle at cold start by giving each component an L0 survival-mode variant with zero lateral runtime dependencies.

**Runtime dependency cycle and cold-start bootstrap.** The development prerequisite graph is acyclic: Self-Measurement must be validated before Self-Healing, which must be validated before Fleet Coherence. The runtime component dependency graph is a different object and can be cyclic. Monitor diagnoses anomalies that Healer acts on. Healer requests resource headroom from Resource Manager, and Resource Manager monitors process consumption to enforce quotas, which requires Monitor-derived metrics. This cycle cannot be topologically sorted and creates a cold-start deadlock if naively treated as a DAG.

The {% term(url="@/blog/2026-01-15/index.md#def-18", def="Dependency Isolation Requirement: each capability level depends only on equal or lower levels. L0 depends on nothing above it") %}L0 Dependency Isolation Requirement{% end %} ({% term(url="", def="Dependency Isolation Requirement: each capability level depends only on equal or lower levels. L0 depends on nothing above it") %}Definition 18{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-18)) breaks this deadlock. Each component has an L0 survival-mode variant with zero lateral runtime dependencies: a hardware watchdog with no Monitor feedback, threshold-based healing rules with no Resource Manager input, and static priority tables with no Healer coupling. The cold-start bootstrap brings up the hardware watchdog and safe-state logic first, with zero dependencies. It then establishes a raw sensor baseline from hardware registers (no Healer, no Resource Manager), activates threshold-based L0 healing (static rules, no MAPE-K) and initializes the static L0 resource manager (fixed priorities, no process feedback). Only then does it activate the L1+ MAPE-K loops, once L0 stability is confirmed over \\(T_{\text{stable}}\\).

The {% term(url="@/blog/2026-01-15/index.md#prop-8", def="Hardened Hierarchy Fail-Down: when each level depends only on equal or lower levels, a failing level cannot cascade downward. L0 survives") %}hardened hierarchy fail-down{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#prop-8) guarantees that L0 independence survives once L1+ enters the cyclic regime, because the cyclic component graph cannot cascade below L0. The capability DAG governs *what you validate first*, and {% term(url="@/blog/2026-01-15/index.md#def-18", def="Dependency Isolation Requirement: each capability level depends only on equal or lower levels. L0 depends on nothing above it") %}Definition 18{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-18) governs *how you boot without deadlock*.

In this graph, an arrow from A to B means A is a prerequisite for B. Capabilities at the same level can be developed in parallel, and no capability should be deployed until all its prerequisites are validated.

The longest path determines minimum development time. For full L4 capability, the critical path is: Hardware Trust, then L0, then Self-Measurement, then Self-Healing, then Fleet Coherence, then L2, then L3, then L4, for 8 sequential stages. Attempting to shortcut this path leads to the {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle autonomous ground convoy in contested mountainous terrain. Active electronic warfare requires autonomous operation at every command level") %}CONVOY{% end %} failure mode: sophisticated capabilities without stable foundations. Three parallelizable windows exist. L1 (Basic Mission) and Self-Measurement can develop in parallel after L0, Self-Healing development can begin once Self-Measurement is partially complete, and Anti-Fragility learning can begin once Fleet Coherence protocols are defined.

### Hardware Trust Before Software Health

The deepest layer of the {% term(url="#def-93", def="Dependency graph of capabilities. An edge from A to B means A is substantially solved before B becomes binding. Valid sequences are its topological orders") %}prerequisite graph{% end %} is hardware trust. All software capabilities assume the hardware is functioning correctly. If hardware is compromised, all software reports are suspect.

**The trust chain** {{ cite(ref="8", title="Bass, Clements & Kazman (2012). Software Architecture in Practice") }}:

{% katex(block=true) %}
\text{Hardware} \rightarrow \text{Bootloader} \rightarrow \text{OS} \rightarrow \text{Application} \rightarrow \text{Data}
{% end %}

Each layer trusts the layer below it. Compromise at any layer invalidates all layers above.

Edge-specific hardware threats include physical access (an adversary may handle the device), supply chain compromise (hardware may be modified before deployment), environmental degradation (extreme conditions may cause hardware failures), and electromagnetic interference (jamming, EMP, or other interference).

Establishing hardware trust requires four mechanisms in sequence: cryptographic verification of firmware at startup (secure boot), cryptographic proof of hardware identity (hardware attestation), physical indicators of unauthorized access (tamper detection) and continuous verification of hardware operation (health monitoring).

{% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %} example: A perimeter sensor reports "all clear" for 72 hours *(illustrative value)*. But the sensor was physically accessed and modified to always report clear. The self-measurement system trusts the sensor's reports because it has no hardware attestation. The software health metrics show green. The actual security state is compromised.

Hardware trust must be established before software health can be believed. Self-measurement, as built in [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md), assumes the hardware it runs on is trustworthy. If this assumption is false, self-measurement is meaningless.

### Local Survival Before Fleet Coordination

A node that cannot survive alone cannot contribute to a fleet. The hierarchy of concerns:

{% katex(block=true) %}
\text{Individual Node} \rightarrow \text{Local Cluster} \rightarrow \text{Fleet-Wide}
{% end %}

The survival test is simple: can each node handle partition gracefully in isolation? If yes, proceed to coordination capabilities. If no, fix local survival first.

Fleet coherence, as built in [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md), coordinates state across nodes. But if nodes crash during partition, there is no state to coordinate. If nodes make catastrophic autonomous decisions, coherence reconciles those decisions after the damage is done. The required sequence runs from individual node (L0 survival, basic self-measurement, local healing) to local cluster ({% term(url="@/blog/2026-01-22/index.md#def-24", def="Epidemic dissemination protocol in which each node contacts random neighbors to propagate state. Convergence time grows with the logarithm of fleet size") %}gossip{% end %}-based health, local coordination, cluster authority) to fleet-wide (state reconciliation, hierarchical authority, {% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}anti-fragile{% end %} learning).

The testing protocol requires isolating each node (simulating complete partition), verifying L0 survival over an extended period, verifying local self-measurement functions, verifying that local healing recovers from injected faults, and only then proceeding to coordination testing.

{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} example: A drone without fleet coordination can still fly, detect threats, and return to base. This L0/L1 capability must work perfectly before adding swarm coordination. If the individual drone fails under partition, the swarm's coordination capabilities provide no value, because all they can coordinate is the failure of their components.

> **Cognitive Map**: The prerequisite graph section translates the abstract constraint sequence into a concrete DAG. The DAG has four layers (foundation, local autonomy, coordination, integration), a single critical path of 8 sequential stages and three parallelizable windows. The trust chain shows why hardware trust is the true foundation: every health report, healing decision and CRDT merge depends on trusting the data the hardware produces. The standalone node test (isolate each node, verify L0 + L1 before adding coordination) is the operational protocol that enforces the DAG in practice.

---

## Constraint Migration at the Edge

> The prerequisite graph is a static structure that defines which capabilities must come before which. The binding constraint moves with the current system state. A system in good connectivity with depleted resources has a different binding constraint than the same system isolated in full adversarial pressure. Constraint migration is modeled as a function over a three-dimensional state cube \\((C, R, A)\\): connectivity, resources, adversary presence. {% term(url="#prop-67", def="Multi-dimensional constraint migration: a model assumption. The binding constraint is the capability with the largest utility gradient across connectivity, resources and adversary presence. It is not proved") %}multi-dimensional constraint migration{% end %} assumption takes the binding constraint to be the capability with the largest marginal utility gradient. Five key regions (Survival-Critical, Threat-Active, Efficiency-Optimal, Reliability-Balanced, Autonomy-Forced) cover the main operating conditions and name the binding constraint in each. The adversary axis (\\(A_\text{adv}\\)) is routinely omitted in commercial deployments. That is a structural omission, since a well-connected, well-resourced system is still Threat-Active when \\(A_\text{adv} > 0.5\\). The single-variable connectivity model is a cross-section of the full surface at \\(R > 0.5\\) and \\(A_\text{adv} < 0.5\\).

### How Binding Constraints Shift

*Active constraint evaluation: given system state {% katex() %}(\mathcal{C}, \mathcal{R}, \mathcal{A}){% end %} (connectivity, resources, adversary presence), a constraint {% katex() %}c \in \Omega{% end %} is **active-binding** when two conditions hold simultaneously: its gate validator \\(V_c(S) < \theta_c\\) (gate not currently passing), and the system's capability level \\(L\\) satisfies \\(\sigma(c) \leq L\\) (constraint is in-scope). The active constraint set is {% katex() %}\Omega_\text{act}(t) = \{c \in \Omega : V_c(S) < \theta_c \text{ and } \sigma(c) \leq L(t)\}{% end %}.*

<span id="def-94"></span>
**Definition 94** (Constraint Migration). *A system exhibits {% term(url="#def-94", def="Constraint Migration: the binding constraint has the greatest throughput impact in the current state. It shifts as the state changes") %}constraint migration{% end %} if the binding constraint \\(c^\*(t)\\) varies with system state \\(S(t)\\):*

{% katex(block=true) %}
c^*(t) = \arg\max_{c \in \Omega} \text{Impact}(c, S(t))
{% end %}

*where {% katex() %}\text{Impact}(c, S){% end %} measures the throughput limitation imposed by constraint \\(c\\) in state \\(S\\).*

*In practice: work on whichever bottleneck limits overall system utility most right now. The argmax selects the constraint whose relaxation yields the largest immediate gain, so the system targets the binding constraint, which need not be the most recently violated one.*

The binding constraint is the one whose relaxation would most improve throughput. Formally: {% katex() %}c^*(S) = \arg\max_c \text{Impact}(c, S){% end %} where {% katex() %}\text{Impact}(c, S) = R_{\text{required}}(c, S) / R_{\text{available}}(S){% end %}, the ratio of resources this constraint demands to resources available. The constraint with the largest Impact is binding: at a ratio near or above 1 it consumes nearly all available resources and gains most from relaxation.

**Compute Profile:** CPU: {% katex() %}O(|\Omega|){% end %} per evaluation to scan all constraints to compute Impact scores and find the argmax. Memory: {% katex() %}O(|\Omega|){% end %} for one Impact score per capability level. Evaluate it on every MAPE-K tick, with no separate slower schedule.

<span id="def-130"></span>
**Definition 130** (Resource State). *Resource State restates {% term(url="", def="Resource State: normalized composite of battery, memory and CPU availability. Composite availability of 20% triggers survival mode") %}Definition 1{% end %} from [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md), a normalized composite of battery, memory, and CPU availability, with the RAVEN weights this article uses. It should not be confused with {% term(url="@/blog/2026-01-15/index.md#def-5", def="Connectivity State: continuous measure of current network reachability. It runs from denied to fully connected") %}Definition 5 (Connectivity State){% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-5), which measures network accessibility.*

{% katex(block=true) %}
R(t) = \frac{E_{\text{battery}}(t)}{E_{\text{total}}} \cdot w_E + \frac{M_{\text{free}}(t)}{M_{\text{total}}} \cdot w_M + \frac{\text{CPU}_{\text{idle}}(t)}{\text{CPU}_{\text{total}}} \cdot w_C \;\in\; [0,1]
{% end %}

*Critical threshold: {% katex() %}R_{\text{crit}} \approx 0.2{% end %}. Weights: \\(w_E + w_M + w_C = 1\\), with RAVEN using {% katex() %}w_E=0.5,\, w_M=0.25,\, w_C=0.25{% end %}. \\(R(t)\\) forms the resource axis of the three-dimensional state cube \\((C, R, A)\\) used in {% term(url="#def-94", def="Constraint Migration: the binding constraint has the greatest throughput impact in the current state. It shifts as the state changes") %}Definition 94{% end %} through {% term(url="#prop-67", def="Multi-dimensional constraint migration: a model assumption. The binding constraint is the capability with the largest utility gradient across connectivity, resources and adversary presence. It is not proved") %}the multi-dimensional constraint migration assumption{% end %} of this article.*

<span id="def-95"></span>
**Definition 95** (Adversary Presence). *Let {% katex() %}A_{\text{adv}}(t) \in [0, 1]{% end %} denote the estimated adversary threat level at time \\(t\\):*

{% katex(block=true) %}
A_{\text{adv}}(t) = P(\text{jamming}) \cdot w_J + P(\text{spoofing}) \cdot w_S + P(\text{physical}) \cdot w_P
{% end %}

*with weights summing to 1. High threat ({% katex() %}A_{\text{adv}} > 0.5{% end %}) shifts binding priority toward trust verification and {% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}anti-fragility{% end %} learning regardless of connectivity state.*

*(renamed {% katex() %}A_{\text{adv}}(t){% end %} to avoid collision with the defender action set \\(A\\) used in {% term(url="", def="Adversarial Markov Game: defender healing and adversary jamming jointly set the regime transition rates. Both sides adapt") %}Definition 80{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-80))*

<span id="prop-67"></span>
**Multi-dimensional constraint migration (model assumption).** The binding constraint \\(c^\*\\) is determined by the utility gradient across all state dimensions \\((C, R, A)\\):

*The capability dimension where a 1% improvement yields the biggest utility gain is always the binding constraint, and that answer changes when the adversary axis rises above 0.5, even with abundant bandwidth and power.*

{% katex(block=true) %}
c^*(C, R, A) = \arg\max_{c} \left| \frac{\partial U}{\partial c}(C, R, A) \right|
{% end %}

The assumption identifies the binding constraint as the capability dimension with the largest marginal utility gradient across the connectivity, resource and adversary axes at once. {% katex() %}\partial U/\partial c{% end %} is evaluated numerically from telemetry with {% katex() %}\pm 10\%{% end %} *(illustrative value)* hysteresis at boundary transitions to prevent oscillation. Gradient computations that omit the adversary axis drift toward connectivity and resource optimization and leave threat-induced state corruption undetected.

> \\(\partial U / \partial c\\) is the marginal value of improving capability \\(c\\) by one unit. The binding constraint is whichever capability has the largest marginal value, the capability where a 1% improvement yields the largest system-wide utility gain. When \\(R < 0.2\\), the marginal value of survival improvements (keeping the system alive at all) exceeds the marginal value of any other improvement, so survival is binding. When \\(A_\text{adv} > 0.5\\), the marginal value of trust verification exceeds efficiency improvements, because an optimized-but-compromised system provides negative value. The five regions are the stable regimes of this gradient surface. A constraint that depends on cloud connectivity (\\(C > 0.8\\)) has a utility gradient of zero when \\(C = 0\\). It cannot activate while the node is partitioned and stays inactive until connectivity is restored.

*This produces a piecewise-constant surface over the \\((C, R, A)\\) state cube. Key regions:*

| Region | Conditions | Binding Constraint | Rationale |
| :--- | :--- | :--- | :--- |
| Survival-Critical | {% katex() %}R < R_{\text{crit}}{% end %} or (\\(C = 0\\) and \\(R < 0.5\\)) | **Survival** | Resources or connectivity too low for anything else |
| Threat-Active | \\(A_\text{adv} > 0.5\\) | **Trust/Anti-Fragility** | Adversary presence makes verification and learning paramount |
| Efficiency-Optimal | \\(C > 0.8\\) and \\(R > 0.5\\) and \\(A_\text{adv} < 0.3\\) | **Efficiency** | Abundant resources enable optimization |
| Reliability-Balanced | \\(0.3 < C \leq 0.8\\) and \\(R > 0.5\\) | **Reliability** | Scarce connectivity makes delivery the bottleneck |
| Autonomy-Forced | \\(C \leq 0.3\\) and \\(R > 0.5\\) | **Autonomy** | Isolation requires local decision-making |

*Transition boundaries carry \\(\pm 10\\%\\) margins to prevent oscillation. The rows are not a full partition of the cube. Threat-Active overlaps the connectivity rows and overrides them, and some states fall in no row, for example \\(0.2 \leq R \leq 0.5\\) with \\(C > 0\\), or \\(C > 0.8\\) and \\(R > 0.5\\) with \\(0.3 \leq A_\text{adv} \leq 0.5\\). There the gradient has to be evaluated directly.*

*Why this is an assumption*: treating system utility \\(U(C, R, A)\\) as smooth over the state cube, the binding constraint at any state is taken to be whichever capability, if improved by 1%, yields the largest utility gain, identified with the constraint of maximum impact ratio ({% term(url="#def-94", def="Constraint Migration: the binding constraint has the greatest throughput impact in the current state. It shifts as the state changes") %}Definition 94{% end %}). That identification and the region table are modeling choices, so they are stated as an assumption without proof.

*Survival dominates when {% katex() %}R < R_{\text{crit}}{% end %}, because resource exhaustion overrides communication state, or when \\(C = 0\\) and \\(R < 0.5\\), where no external path exists and the resource margin is insufficient for sustained autonomous operation. Trust/{% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}anti-fragility{% end %} dominates at \\(A_\text{adv} > 0.5\\) because adversarial interference raises {% katex() %}\partial U / \partial \text{Trust}{% end %} above all other partial derivatives: unverified state and corrupted learning invalidate efficiency and reliability optimizations.*

*The efficiency, reliability and autonomy ordering of the remaining regions follows the connectivity-gradient argument. As \\(C\\) falls below 0.8, message delivery becomes scarce, and below 0.3 isolation makes local decision authority the critical capability. These dominance orderings hold when \\(R > 0.5\\) and \\(A_\text{adv} < 0.5\\), and the original single-variable model is the cross-section of this surface at favorable resource and threat levels.*

The gradient surface is computed from the current operational state \\((C, R, A_\text{adv})\\), with no prediction of its trajectory. Suppose all three axes change at once: a jamming event degrades \\(C\\), forces healing that depletes \\(R\\) and raises \\(A_\text{adv}\\). The gradient computed at any instant names the binding constraint for that instant only. The binding constraint once the axes stabilize may differ from the one selected at the point of fastest change, so a system that moves its resource allocation midway through a coordinated attack may shift toward the wrong constraint just as the attack peaks.

Unlike static systems where the binding constraint is stable, edge systems experience **{% term(url="#def-94", def="Constraint Migration: the binding constraint has the greatest throughput impact in the current state. It shifts as the state changes") %}constraint migration{% end %}**: the binding constraint changes with system state, meaning connectivity level, resource availability and adversary presence.

The binding constraint is whichever capability, if improved by 1%, would most increase overall system utility, which is what {% katex() %}\partial U / \partial c{% end %} measures. When {% katex() %}\partial U / \partial \text{Efficiency}{% end %} is largest, efficiency is the binding constraint, and when {% katex() %}\partial U / \partial \text{Survival}{% end %} is largest, survival is. The multi-dimensional model captures state interactions: high \\(A_\text{adv}\\) (adversary) raises {% katex() %}\partial U / \partial \text{Trust}{% end %} even when \\(C\\) and \\(R\\) are individually favorable, because an adversary can corrupt an optimized-but-unverified system.

Connectivity, resources, and threats interact non-linearly. High \\(C\\), low \\(R\\) produces a Survival-Critical state despite good connectivity: a well-connected system with depleted resources cannot sustain operations. Low \\(C\\), high \\(R\\), high \\(A_\text{adv}\\) produces Threat-Active: isolated, resourced, and under adversarial pressure, with trust verification and {% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}anti-fragility{% end %} learning taking precedence over autonomy optimization. Medium \\(C\\), ample \\(R\\) and low \\(A_\text{adv}\\) produce Reliability-Balanced, the original "degraded" case, valid when threat levels are absent. High \\(C\\), high \\(R\\), high \\(A_\text{adv}\\) triggers Threat-Active regardless of Efficiency-Optimal conditions, because abundant resources and connectivity provide no advantage if adversarial interference corrupts state.

The single-variable connectivity model holds when \\(R > 0.5\\) and \\(A_\text{adv} < 0.5\\), the favorable-baseline cross-section of the full state surface.

**Calibration.** Thresholds should be set from operational data: {% katex() %}R_{\text{crit}}{% end %} is the resource level at which systems enter emergency mode, measured from operational logs. {% katex() %}A_{\text{threshold}}{% end %} is threat sensitivity calibrated to deployment context: 0.3–0.5 *(illustrative value)* at the tactical edge and 0.1–0.3 *(illustrative value)* at the commercial edge.

For {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %}: {% katex() %}R_{\text{crit}} = 0.25{% end %} *(illustrative value)* (25% battery triggers return-to-base), {% katex() %}A_{\text{threshold}} = 0.4{% end %} *(illustrative value)* (moderate jamming detected). For {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %}: {% katex() %}A_{\text{threshold}} = 0.5{% end %} *(illustrative value)* (high-threat environment with sustained jamming baseline). The connected-state threshold may also fall to \\(C = 0.5\\) *(illustrative value)* given lower baseline satellite link capacity.

**Architecture implication**: The system must handle all constraint configurations. Optimizing for the connected state falls short when the system spends 60% *(illustrative value)* of its time in degraded or denied states. The {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} must address all states.

### Connectivity-Dependent Capability Targets

Each connectivity state has different capability targets. In the Connected regime (\\(C > 0.8\\)) the target is L3-L4 (fleet coordination, full integration). The system enables streaming telemetry, real-time coordination and model updates, and it optimizes for latency, throughput and efficiency. In the Degraded regime (\\(0.3 < C \leq 0.8\\)) the target is L2 (local coordination), with priority messaging, cluster coherence and selective sync, tuned for message priority, queue management and selective retransmission. In the Denied regime (\\(0 < C \leq 0.3\\)) the target is L1 (basic mission): autonomous operation, local decisions and state caching, tuned for autonomy, local resources and decision logging. In Emergency (\\(C = 0\\), resources critical) the target is L0 (survival): safe state, power conservation and a distress beacon, tuned for endurance, safety and recovery potential.

The {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} must ensure each state's target capability is achievable before assuming higher states will be available. Design for denied, enhance for connected.

The labels used here (Connected, Degraded, Denied, Emergency) are a practical operational simplification. The authoritative regime taxonomy is the four-valued regime label \\(\Xi(t)\\) of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-12) (Connected, Degraded, Intermittent, None), where "Denied" here corresponds to Intermittent (\\(0 < C \leq 0.3\\)) and "Emergency" corresponds to the None regime (\\(C = 0\\)) combined with a resource-critical condition.

### Dynamic Re-Sequencing

Static {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %}s are defined at design time, and operational conditions may require dynamic adjustment of priorities.

*(Note: "phase" in this section means development maturity in the Constraint Sequence ({% term(url="#def-92", def="Constraint Sequence: ordered list of autonomic capabilities. Each is substantially solved before the next binds") %}Definition 92{% end %}). The capability levels L0 to L4 of the capability automaton in [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md) form a separate hierarchy. Both are in use at once, and context disambiguates.)*

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} example**: Under normal conditions, priorities run fleet coordination first, surveillance collection second, self-measurement third, and learning/adaptation fourth. During heavy jamming, priorities re-sequence to self-measurement first (detect anomalies before propagation), fleet coordination second (limited to essential), surveillance third (reduced bandwidth), and learning last (suspended).

The jamming environment elevates self-measurement because anomalies must be detected before they cascade. Re-sequencing triggers when {% katex() %}A_{\text{adv}}(t) > A_{\text{threshold}}{% end %} ({% term(url="#def-95", def="Adversary Presence: estimated threat level combining the probabilities of jamming, spoofing and physical attack") %}Definition 95{% end %}) and ignores anecdotal jamming reports, which connects the formal adversary model to operational priority shifts. This is dynamic re-sequencing based on observed conditions.

Re-sequencing carries three risks: adversarial gaming (an adversary who knows the re-sequencing rules can trigger priority shifts that benefit them), oscillation (rapid priority shifts may cause instability), and complexity (the re-sequencing logic itself becomes a failure mode).

**Mitigations.** Re-sequencing is bounded to predefined configurations, with no arbitrary priority changes. {% katex() %}A_{\text{adv}}(t) > A_{\text{threshold}}{% end %} must be sustained for {% katex() %}\geq T_{\text{confirm}}{% end %} before triggering re-sequence. This narrows the adversarial gaming gap: an adversary can still drive priority shifts, but only by sustaining detectable threat above the threshold for the whole confirmation window. Priority changes are rate-limited to prevent oscillation, and re-sequencing logic is tested as rigorously as primary logic.

> **Cognitive Map**: The constraint migration section generalizes the static prerequisite graph into a dynamic model. The three-dimensional state cube \\((C, R, A)\\) captures the full operational context. The five key regions assign a stable binding constraint to the main operating conditions in this cube. The {% term(url="#prop-67", def="Multi-dimensional constraint migration: a model assumption. The binding constraint is the capability with the largest utility gradient across connectivity, resources and adversary presence. It is not proved") %}multi-dimensional constraint migration{% end %} assumption gives the gradient-based formal definition. The connectivity-dependent capability targets table gives the operational implementation: each connectivity regime has a target capability level and the specific capabilities to enable and optimize within it. The adversary threshold requires sustained detection above {% katex() %}A_{\text{threshold}}{% end %} before re-sequencing, which narrows the gaming gap.

> **Empirical status**: The \\(\pm 10\\%\\) hysteresis margins and the {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %}/{% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %} threshold values (\\(R_{\text{crit}} = 0.25\\), \\(A_{\text{threshold}} = 0.4\\) to \\(0.5\\)) are illustrative values with no field calibration behind them. The appropriate hysteresis width depends on the observed oscillation frequency at state boundaries, and the adversary threshold must be re-measured per deployment context. Tactical edge deployments with sustained RF jamming baselines may require \\(A_{\text{threshold}}\\) closer to 0.3 than the {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} 0.4 figure.

---

## The Meta-Constraint of Edge

> Autonomic capabilities consume resources: CPU for health checks, bandwidth for gossip, memory for CRDT state, compute for bandit weight updates. These resources compete directly with the primary mission. A drone spending 40% *(illustrative value)* of its CPU on self-measurement has 40% less CPU for threat detection. The meta-constraint {% katex() %}R_{\text{autonomic}} + R_{\text{mission}} \leq R_{\text{total}}{% end %} bounds autonomic overhead, and the {% term(url="#prop-68", def="Autonomic overhead bound: the autonomic ceiling is total resources minus the minimum mission requirement") %}autonomic overhead bound{% end %} gives the feasibility condition. If the minimum resource requirement for full autonomic management exceeds the ceiling {% katex() %}R_{\text{total}} - R_{\text{mission}}^{\min}{% end %}, the system cannot simultaneously fulfill its mission and self-manage. Practical allocation: mission 70–80% *(illustrative value)*, measurement 10–15% *(illustrative value)*, healing 5–10% *(illustrative value)*, coherence 5–10% *(illustrative value)*, learning 1–5% *(illustrative value)*. Ultra-constrained hardware (STM8L151, 4–8 KB SRAM) cannot run the full autonomic stack, which exceeds the autonomic ceiling by a factor of 8 to 16. The zero-tax implementation therefore keeps its state in hardware registers and flash writes with no SRAM structures, enabling OBSERVE-only capability in 140 bytes. Hardware tier determines maximum achievable capability level.

### Optimization Competes for Resources

Every autonomic capability consumes resources. Self-measurement ([Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md)) draws CPU for health checks, memory for baselines, and bandwidth for {% term(url="@/blog/2026-01-22/index.md#def-24", def="Epidemic dissemination protocol in which each node contacts random neighbors to propagate state. Convergence time grows with the logarithm of fleet size") %}gossip{% end %}. Self-healing ([Self-Healing Without Connectivity](@/blog/2026-01-29/index.md)) draws CPU for healing logic, power for recovery actions, and bandwidth for coordination. Fleet coherence ([Fleet Coherence Under Partition](@/blog/2026-02-05/index.md)) draws bandwidth for state sync, memory for conflict buffers, and CPU for merge operations. {% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}Anti-fragile{% end %} learning ([Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md)) draws CPU for model updates, memory for learning history, and bandwidth for parameter distribution.

<span id="prop-68"></span>
**Autonomic overhead bound.** For a system with total resources {% katex() %}R_{\text{total}}{% end %} and minimum mission resource requirement {% katex() %}R_{\text{mission}}^{\min}{% end %}, the maximum feasible autonomic overhead follows from the meta-constraint below by rearrangement. It is an accounting identity:

*Whatever you can't spend on the mission is all you have for self-management. On a 500 mW *(illustrative value)* sensor node with 350 mW *(illustrative value)* mission floor, {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %}'s entire autonomic stack must fit in 150 mW *(illustrative value)*.*

{% katex(block=true) %}
R_{\text{autonomic}}^{\max} = R_{\text{total}} - R_{\text{mission}}^{\min}
{% end %}

The bound is the resource ceiling for all autonomic functions before mission capability is impaired. A mission floor {% katex() %}R_{\text{mission}}^{\min} = 70\text{--}80\%{% end %} *(illustrative value)* of {% katex() %}R_{\text{total}}{% end %} leaves an autonomic ceiling of {% katex() %}20\text{--}30\%{% end %} *(illustrative value)*. In production, autonomic overhead routinely runs at \\(2{-}3\\times\\) *(illustrative value)* the designed budget, which is why it has to be measured in isolation before the budget is set.

*Systems where {% katex() %}R_{\text{autonomic}}^{\min} > R_{\text{autonomic}}^{\max}{% end %} cannot achieve both mission capability and self-management.*

The ceiling {% katex() %}R_{\text{autonomic}}^{\max} = R_{\text{total}} - R_{\text{mission}}^{\min}{% end %} is derived from the {% katex() %}R_{\text{mission}}^{\min}{% end %} specified at design time. Autonomic overhead overruns its budget in production, and {% katex() %}R_{\text{mission}}^{\min}{% end %} is itself commonly underestimated in design-phase power budgets. The ceiling actually left after deployment can therefore be negative: no autonomic function can run without starving the primary mission, and the failure first shows at the first field trial.

For concrete autonomic overhead figures ({% katex() %}R_{\text{autonomic}}{% end %} in mW by capability level), see {% term(url="", def="Autonomic Overhead Power Map: sustained power draw of the autonomic tasks at each capability level. It splits radio and compute and excludes the payload") %}Definition 51{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-51), which gives L0 to L4 power figures from L0 \\(\approx\\) 0.1 mW *(illustrative value)* to L4 \\(\approx\\) 42 mW *(illustrative value)*. These figures instantiate the meta-constraint for {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} and {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %} deployments.

The competition for resources creates the **meta-constraint**:

{% katex(block=true) %}
R_{\text{autonomic}} + R_{\text{mission}} \leq R_{\text{total}}
{% end %}

where {% katex() %}R_{\text{mission}}{% end %} is the resources for the primary mission function and {% katex() %}R_{\text{total}}{% end %} is the total available resources, and:

{% katex(block=true) %}
R_{\text{autonomic}} = R_{\text{measure}} + R_{\text{heal}} + R_{\text{coherence}} + R_{\text{learn}}
{% end %}

> {% katex() %}R_{\text{autonomic}} + R_{\text{mission}} \leq R_{\text{total}}{% end %} is a hard resource budget constraint. On a 500 mW *(illustrative value)* edge device with 350 mW *(illustrative value)* mission minimum, the autonomic ceiling is 150 mW *(illustrative value)*. The four autonomic functions (measure, heal, coherence, learn) must collectively fit within this 150 mW. If self-healing alone requires 100 mW *(illustrative value)* at peak, and gossip requires 80 mW *(illustrative value)*, the total (180 mW *(illustrative value)*) violates the constraint, so one capability must be reduced. The budget table below gives recommended allocation percentages. The actual values depend on platform-specific power measurements, which replace the design-time estimates.

> **Empirical status**: The 70–80% *(illustrative value)* mission / 20–30% *(illustrative value)* autonomic split is an illustrative rule of thumb for the {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} and {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %} scenarios. The correct ceiling depends on the platform's idle power floor and peak healing-action cost, and the production overrun above means the overhead has to be measured in isolation before \\(R_{\text{mission}}^{\min}\\) is set.

If {% katex() %}R_{\text{autonomic}}{% end %} is too large, mission capability suffers. If {% katex() %}R_{\text{autonomic}}{% end %} is too small, the system cannot self-manage and fails catastrophically.

**The optimization infrastructure paradox**: The system optimizing itself competes with the system being optimized. Self-measurement that is too thorough leaves no resources for the thing being measured. Self-healing that is too aggressive destabilizes the thing being healed.

### Budget Allocation Across Autonomic Functions

Practical resource allocation requires explicit budgets:

<style>
#tbl_budget + table th:first-of-type { width: 25%; }
#tbl_budget + table th:nth-of-type(2) { width: 20%; }
#tbl_budget + table th:nth-of-type(3) { width: 55%; }
</style>
<div class="illustrative">

<div id="tbl_budget"></div>

| Function | Budget Range | Rationale |
| :--- | :--- | :--- |
| Mission | 70-80% | Primary function, majority of resources |
| Measurement | 10-15% | Continuous, scales with complexity |
| Healing | 5-10% | Burst capacity, dormant when healthy |
| Coherence | 5-10% | Event-driven, peaks on reconnection |
| Learning | 1-5% | Background, lowest priority |

</div>

The ranges cannot all sit at their floors at once: the four autonomic floors sum to 21%, so at an 80% mission share at least one function runs below its range.

Budgets shift with system state. During healing, budget moves from learning to healing, because healing is urgent and learning can wait. Post-reconnection, the coherence budget is elevated to address the reconciliation backlog. In stable operation, investment flows to learning (conditions favor adaptation). Under resource stress, all autonomic budgets are reduced (mission priority takes precedence).

The budget allocation itself is a constraint that determines what autonomic capabilities are feasible. A resource-constrained edge device (e.g., 500 mW *(illustrative value)* power budget) may not be able to afford all autonomic functions. The {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} must account for resource availability.

### Zero-Tax Implementation for Ultra-Constrained Hardware

<span id="zero-tax-autonomic"></span>

The budget table above assumes a node can afford a 13 KB autonomic stack. On true edge hardware (STM8L151 sensor nodes, Cortex-M0+ beacons, LoRaWAN endpoint MCUs), that assumption fails before a single line of mission code runs. The full autonomic stack (EWMA baseline, Merkle health ledger, gossip table, EXP3-IX weight vector, event queue, vector clock) totals approximately 13 KB *(illustrative value)* of SRAM. On a 4–8 KB *(illustrative value)* device, the autonomic ceiling from the {% term(url="#prop-68", def="Autonomic overhead bound: the autonomic ceiling equals total resources minus the minimum mission requirement") %}autonomic overhead bound{% end %} is 800–1,600 bytes *(illustrative value)* at a 20% autonomic share, so the stack exceeds its budget by \\(8{-}16\\times\\) *(illustrative value)*.

<style>
#tbl_zero_tax + table th:first-of-type { width: 15%; }
#tbl_zero_tax + table th:nth-of-type(2) { width: 14%; }
#tbl_zero_tax + table th:nth-of-type(3) { width: 10%; }
#tbl_zero_tax + table th:nth-of-type(4) { width: 16%; }
#tbl_zero_tax + table th:nth-of-type(5) { width: 16%; }
#tbl_zero_tax + table th:nth-of-type(6) { width: 12%; }
#tbl_zero_tax + table th:nth-of-type(7) { width: 17%; }
</style>
<div class="illustrative">

<div id="tbl_zero_tax"></div>

| Hardware Tier | Example MCU | SRAM | Autonomic Ceiling | Standard Stack | OBSERVE State | Max Capability |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Ultra (L0) | STM8L151 | 4–8 KB | 0.8–1.6 KB | ~13 KB: **infeasible** | 140 B: feasible | OBSERVE only |
| Constrained (L1) | STM32L0 | 8–32 KB | 1.6–6.4 KB | ~13 KB: marginal | 140 B: feasible | OBSERVE + WAKEUP |
| Standard (L2) | STM32L4 | 64 KB | 12.8 KB | ~13 KB: feasible | 140 B: feasible | Full MAPE-K (no MAB) |
| Rich (L3+) | STM32H7 | 256 KB+ | 51 KB | ~13 KB: feasible | 140 B: feasible | Full stack |

</div>

*Standard stack breakdown*: EWMA state 80 B + Kalman matrices 80 B + Merkle health tree 8,192 B + gossip table 1,000 B + EXP3-IX weights 2,048 B + event queue 1,024 B + vector clock 200 B = **12,624 B \\(\\approx\\) 13 KB**. Zero-Tax OBSERVE state: UAH header 20 B + hash chain state 16 B + fixed-point EWMA scalars and history 44 B + Bloom filter 60 B = **140 B**, a **\\(90\\times\\) footprint reduction**, laid out byte by byte in the OBSERVE struct of Definition 101.

The Zero-Tax approach defers full stack initialization until anomaly evidence is quorum-confirmed.

> **Sensing cost is separate from logic cost.** The Zero-Tax tier budgets for *autonomic logic*, the computation performed once sensor data is available. It does not budget for *state estimation overhead*: the power required to run sensors at the rate needed to keep the state estimate \\(x(t)\\) fresh enough for safety-critical checks. At baseline MAPE-K rates (0.2 Hz *(illustrative value)* for RAVEN), sensing cost is absorbed into the platform's normal sensor budget. If the dCBF safety filter activates and requires high-rate IMU sampling (10–100 Hz *(illustrative value)*), the sensing cost rises by \\(50\text{--}500\\times\\) *(illustrative value)* (10 Hz and 100 Hz against the 0.2 Hz baseline) and must be drawn from the emergency power reserve and never from the Zero-Tax logic budget. Deployments that treat Zero-Tax logic cost as the total autonomic overhead will underestimate sensing power during fault events by a factor of 50 to 500, about two orders of magnitude.

<span id="def-128"></span>

**Definition 128** (Zero-Tax Autonomic State Machine). *A three-state lazy-initialization machine with states* **OBSERVE**, **WAKEUP**, **ACTIVE** *and transitions:*

{% katex(block=true) %}
\texttt{OBSERVE} \;\xrightarrow{z_t > \theta_0 \;\text{for}\; \tau_{\mathrm{confirm}}\;\text{ticks}}\; \texttt{WAKEUP} \;\xrightarrow{\text{quorum}=\text{FAULT}}\; \texttt{ACTIVE}
{% end %}

*with back-transitions* {% katex() %}\texttt{ACTIVE} \to \texttt{OBSERVE}{% end %} *on three consecutive clean ticks and* {% katex() %}\texttt{WAKEUP} \to \texttt{OBSERVE}{% end %} *on quorum=BENIGN verdict.*

*Resource consumption varies by state: OBSERVE (steady-state) requires the hash chain, fixed-point EWMA, threshold vector, and Bloom filter, **140 B SRAM** total, with one SipHash-2-4 per tick ({% katex() %}\sim 20\text{--}50\,\mu\text{s}{% end %} at 32 MHz on Cortex-M0+ *(estimate from round counts, see below)*). WAKEUP (anomaly suspected) adds the gossip init buffer and peer-validation queue for **+2 KB SRAM** with gossip at reduced rate. ACTIVE (fault confirmed) enables the full MAPE-K stack at **+11 KB SRAM** with all capabilities enabled, reverting to OBSERVE after three consecutive clean ticks.*

{% mermaid() %}
stateDiagram-v2
    [*] --> OBSERVE
    OBSERVE --> WAKEUP : z_t > theta0 for tau_confirm ticks
    WAKEUP --> OBSERVE : quorum = BENIGN
    WAKEUP --> ACTIVE : quorum = FAULT
    ACTIVE --> OBSERVE : 3 consecutive clean ticks
{% end %}

The state machine allocates the active SRAM tier (140 B in OBSERVE / +2 KB in WAKEUP / +11 KB in ACTIVE) as a function of anomaly-evidence state, on any MCU where the full 13 KB stack exceeds the autonomic ceiling from the {% term(url="#prop-68", def="Autonomic overhead bound: the autonomic ceiling equals total resources minus the minimum mission requirement") %}autonomic overhead bound{% end %}. The default confirmation window is tau_confirm = 3 ticks *(illustrative value)*, with theta_0 set from the initial EWMA threshold. Because full MAPE-K allocation waits until anomaly evidence is quorum-confirmed, the machine prevents stack-induced mission starvation.

<span id="def-129"></span>

**Definition 129** (In-Place Hash Chain). *A health ledger using SipHash-2-4 applied iteratively to a 16-byte state register:*

{% katex(block=true) %}
h[n] = \mathrm{SipHash}_{2\text{-}4}\!\bigl(h[n-1] \;\|\; \hat{x}[n]\bigr), \qquad h[0] = k_{\mathrm{root}}
{% end %}

*where {% katex() %}\hat{x}[n]{% end %} is the 8-bit quantized metric vector at tick {% katex() %}n{% end %} and {% katex() %}k_{\mathrm{root}}{% end %} is a device-unique key provisioned at manufacture. Any corruption or replay of {% katex() %}\hat{x}[n]{% end %} propagates into {% katex() %}h[n]{% end %} within one tick, and a remote peer holding {% katex() %}h_{\mathrm{peer}}[n]{% end %} detects divergence by comparing the 4-byte chain suffix.*

<div class="illustrative">

| | Hash Chain | Merkle Tree (1,024 nodes) |
| :--- | :--- | :--- |
| SRAM | 16 B state + 4 B suffix | 8,192 B |
| CPU per tick | \\(1\\times\\) SipHash {% katex() %}\sim 20\text{--}50\,\mu\text{s}{% end %} | \\(10\\times\\) hash operations |
| Per-node proof | No, sequence integrity only | Yes |
| FPU required | No | No |

</div>

The hash chain computes a 16-byte running integrity digest of the metric history since last sync, detecting tampering within one tick. It applies on Ultra and Constrained-tier MCUs where the Merkle health tree exceeds the autonomic ceiling from the {% term(url="#prop-68", def="Autonomic overhead bound: the autonomic ceiling equals total resources minus the minimum mission requirement") %}autonomic overhead bound{% end %}. The key \\(k_{\mathrm{root}}\\) is provisioned at manufacture. The 4-byte suffix comparison distinguishes {% katex() %}2^{32}{% end %} *(theoretical bound)* hash values, so a single-byte tampering goes unseen with probability about {% katex() %}2^{-32}{% end %} per comparison and otherwise shifts the chain within one MAPE-K tick. The per-tick cost is an estimate from round counts: a 24-byte input runs about twelve SipRounds of 64-bit additions, rotations and XORs, each tens of cycles on a 32-bit core without 64-bit instructions, so one call takes several hundred to about 1,600 cycles, or 20–50 µs at 32 MHz.

<span id="def-98"></span>

**Definition 98** (Fixed-Point EWMA). *An exponentially weighted moving average in Q8.8 fixed-point arithmetic using only 16-bit integer operations:*

{% katex(block=true) %}
\mu[n] = \frac{\alpha_{\mathrm{fp}} \cdot x[n] \;+\; (256 - \alpha_{\mathrm{fp}}) \cdot \mu[n-1]}{256}, \qquad \alpha_{\mathrm{fp}} \in \{1, \ldots, 255\}
{% end %}

*where {% katex() %}\alpha = \alpha_{\mathrm{fp}} / 256{% end %} is the smoothing coefficient encoded as an unsigned byte. The update compiles to 2 MUL + 1 ADD + 1 SHR on Cortex-M0+ ({% katex() %}\approx 125\,\text{ns}{% end %} at 32 MHz, four single-cycle instructions), and no FPU instruction is required.*

*MCU implementation*: maintain a signed 16-bit accumulator `mu`. On each tick, compute `mu = (alpha_fp * x + (256 - alpha_fp) * mu) >> 8` using two 16-bit multiply instructions and one arithmetic right-shift, with no floating-point unit required. The right-shift by 8 implements the division by 256 implicit in the Q8.8 representation.

*For OUTPOST sensor nodes:* {% katex() %}\alpha_{\mathrm{fp}} = 26{% end %} gives {% katex() %}\alpha \approx 0.102{% end %} (10-sample effective window). Total SRAM: 44 B (baseline 2 B + variance 2 B + threshold 2 B + hysteresis 2 B + smoothing byte and confirmation counter 2 B + ring index 2 B + 16-sample history 32 B), the EWMA block of the OBSERVE struct in Definition 101.

The fixed-point EWMA computes the baseline and running variance in Q8.8 arithmetic on Cortex-M0+, STM8, or AVR MCUs without FPU, where floating-point EWMA costs \\(10{-}100\\times\\) *(theoretical bound)* more CPU per update. The default smoothing byte is alpha_fp = 26, giving \\(\alpha \approx 0.10\\) and a 10-sample effective window *(illustrative value)*, and alpha_fp = 51 gives \\(\alpha \approx 0.20\\) for faster-drifting signals *(illustrative value)*. Soft-float EWMA on Cortex-M0+ costs approximately 50 cycles per update versus 4 cycles fixed-point *(theoretical bound under illustrative parameters)*, eliminating FPU-dependency lock-in.

<span id="prop-69"></span>

**Wakeup latency bound.** Under Definition 128, the worst-case transition latency from OBSERVE to ACTIVE satisfies:

*Three confirmation ticks plus one gossip round is all the time the system has to wake up: {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %}'s 127-sensor mesh takes at most 45 seconds *(theoretical bound)*, leaving 75 seconds *(theoretical bound)* of margin before the healing deadline.*

{% katex(block=true) %}
T_{\mathrm{wakeup}} \leq \tau_{\mathrm{confirm}} \cdot T_{\mathrm{tick}} + T_{\mathrm{gossip}}
{% end %}

where {% katex() %}T_{\mathrm{gossip}} = O(D \ln n / f_g){% end %} is the diameter form of the gossip convergence bound of {% term(url="", def="Gossip Convergence on Lossy Sparse Mesh: expected convergence time is at most 2 ln n over contact rate, delivery probability and conductance. With conductance at least 1/D it is 2 D ln n over the effective rate") %}Proposition 7{% end %} of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#prop-13) at gossip rate \\(f_g\\). For the Zero-Tax stack to preserve the {% term(url="@/blog/2026-01-29/index.md#prop-21", def="Healing Deadline: healing must finish within the time to criticality minus a safety margin") %}healing deadline{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-21):

{% katex(block=true) %}
T_{\mathrm{wakeup}} \leq T_{\mathrm{heal}} - T_{\mathrm{detect}} - T_{\mathrm{margin}}
{% end %}

The first inequality holds by construction of Definition 128, so it is kept as a bound reading. The OBSERVE-to-WAKEUP transition requires {% katex() %}\tau_{\mathrm{confirm}}{% end %} consecutive anomaly ticks: at most {% katex() %}\tau_{\mathrm{confirm}} \cdot T_{\mathrm{tick}}{% end %} seconds. The WAKEUP-to-ACTIVE transition requires one gossip round for quorum formation: at most {% katex() %}T_{\mathrm{gossip}}{% end %} seconds. The two stages run in sequence, so their durations add. The second inequality is the necessary condition for the end-to-end {% term(url="@/blog/2026-01-29/index.md#prop-21", def="Healing Deadline: healing must finish within the time to criticality minus a safety margin") %}healing deadline{% end %} {% katex() %}T_{\mathrm{heal}}{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-21) to remain intact after wakeup overhead is deducted from the detect sub-budget.

<div class="illustrative">

| Scenario | tau_confirm | T_tick | T_gossip | T_wakeup | T_heal | Margin |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| OUTPOST (127 sensors) | 3 | 5 s | 30 s | \\(\leq\\) 45 s | 120 s | 75 s |
| RAVEN (47 drones) | 2 | 5 s | 15 s | \\(\leq\\) 25 s | 30 s | 5 s |
| Ultra-L0 OBSERVE-only | n/a | 5 s | n/a | does not transition | n/a | alert-only |

</div>

The bound covers the worst-case end-to-end wakeup latency from OBSERVE to full MAPE-K-ACTIVE, composed of the confirmation window (tau_confirm · T_tick) and gossip convergence ({% term(url="", def="Gossip Convergence: all nodes reach consistent health state in logarithmically many rounds. Fleet size matters little") %}Proposition 6{% end %} of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#prop-12)). The choice tau_confirm = 3 ticks *(illustrative value)* and T_heal from the {% term(url="@/blog/2026-01-29/index.md#prop-21", def="Healing Deadline: healing must finish within the time to criticality minus a safety margin") %}healing deadline{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-21) minus T_detect fix the valid sizing envelope. An oversized tau_confirm lets the lazy-init stack look lighter in benchmarks while it misses the healing deadline in production.

> **Empirical status**: The 45 s ({% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %}) and 25 s ({% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %}) wakeup latency figures are worst-case bounds computed from {% katex() %}\tau_{\mathrm{confirm}} \cdot T_{\mathrm{tick}} + T_{\mathrm{gossip}}{% end %} using the gossip bound of {% term(url="", def="Gossip Convergence: all nodes reach consistent health state in logarithmically many rounds. Fleet size matters little") %}Proposition 6{% end %} of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#prop-12). Actual wakeup in low-congestion field conditions may be 30–50% *(illustrative value)* faster. When the ambient false-anomaly rate changes from one deployment to the next, \\(\tau_{\mathrm{confirm}}\\) should be re-tuned, so that margin is not traded away for sensitivity.

The bound assumes the gossip quorum can form during the WAKEUP state. Suppose the fault that triggered the OBSERVE-to-WAKEUP transition is itself a network partition that also prevents gossip convergence, the most common compound failure mode. The WAKEUP-to-ACTIVE transition then stalls indefinitely, and the {% term(url="@/blog/2026-01-29/index.md#prop-21", def="Healing Deadline: healing must finish within the time to criticality minus a safety margin") %}healing deadline{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-21) is missed with a correctly sized tau_confirm, because the fault that triggered wakeup also broke the quorum formation assumption.

**The autonomic richness trade-off.** The Zero-Tax architecture trades *richness* for *feasibility*. A node in OBSERVE state cannot run EXP3-IX bandit selection, Kalman filtering or the Weibull circuit breaker, because those require ACTIVE state and the full 13 KB stack. This materializes the constraint sequence of {% term(url="#def-92", def="Constraint Sequence: ordered list of autonomic capabilities activated in prerequisite order. Violating the order creates unstable systems") %}Definition 92{% end %} as an *economic* ordering as well as a logical one. Self-measurement (hash chain + fixed-point EWMA) costs 140 B. Quorum confirmation in WAKEUP (gossip buffer and peer-validation queue) costs another 2 KB. Self-healing ({% term(url="@/blog/2026-01-29/index.md#prop-21", def="Healing Deadline: healing must finish within the time to criticality minus a safety margin") %}healing deadline{% end %} loop, [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-21)) and {% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}anti-fragile{% end %} learning together form the ACTIVE tier at about 11 KB, with the EXP3-IX weights (2,048 B) and Kalman matrices (80 B) inside it. A 4 KB node gets exactly one capability tier, OBSERVE, and can only self-detect and alert. No software change removes that limit, because it is set by the SRAM on the die.

<span id="def-99"></span>

**Definition 99** (Clock Trust Pivot). *A binary predicate on node \\(i\\) that sets the `trust_flag` field of Definition 101 based on whether the partition accumulator \\(T_{\mathrm{acc}}\\) has exceeded the platform-specific trust horizon \\(T_{\mathrm{trust}}\\):*

{% katex(block=true) %}
\texttt{trust\_flag}(i,t) \;=\; \begin{cases} 1 & T_{\mathrm{acc}}(t) \leq T_{\mathrm{trust}} \\ 0 & T_{\mathrm{acc}}(t) > T_{\mathrm{trust}} \end{cases}
{% end %}

*For an oscillator with drift \\(\delta_{\mathrm{ppm}}\\), the trust horizon satisfies {% katex() %}T_{\mathrm{trust}} = \varepsilon / \delta_{\mathrm{ppm}}{% end %}, where \\(\varepsilon\\) is the clock uncertainty bound from {% term(url="", def="Clock Uncertainty Window: interval of plus or minus the maximum clock drift around a message's physical timestamp. Messages whose windows overlap are treated as concurrent") %}Definition 11{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-11). At \\(\delta_{\mathrm{ppm}} = 100\\) *(illustrative value)* and \\(\varepsilon = 1\\,\mathrm{s}\\) *(illustrative value)*: {% katex() %}T_{\mathrm{trust}} \approx 2.8\,\mathrm{h}{% end %} *(illustrative value)*. Receivers must not use \\(T_{\mathrm{acc}}\\) from a sender with `trust_flag = 0` as a causal-ordering tiebreaker.*

The Clock Trust Pivot computes a single-bit trust signal written to the UAH flags byte at every MAPE-K tick, requiring zero additional SRAM beyond the flags byte already present in {% term(url="#def-101", def="Unified Autonomic Header: 20-byte packed struct at the start of the OBSERVE allocation. It is also the wire header of every frame") %}Definition 101{% end %}. Consumers of the Conflict Resolution Branch ({% term(url="", def="Clock Uncertainty Window: interval of plus or minus the maximum clock drift around a message's physical timestamp. Messages whose windows overlap are treated as concurrent") %}Definition 11{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-11)) read trust_flag before using the sender's \\(T_{\mathrm{acc}}\\) as a tiebreaker for uncertainty-concurrent events. The drift rate \\(\delta_{\mathrm{ppm}}\\) is drawn from the oscillator datasheet: 1 ppm *(illustrative value)* for GPS-disciplined oscillators ({% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} drones), 100 ppm *(illustrative value)* for the crystal oscillators of {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %} sensor nodes (the 2.8 h case above), and 10,000 ppm *(illustrative value)* for the RC oscillators of Ultra-L0 beacons, as in the Clock Trust Window table of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-59). A stale trust_flag = 1 allows the Conflict Resolution Branch to treat a drifted \\(T_{\mathrm{acc}}\\) as authoritative, producing the exact physical-time inversion that the uncertainty window of {% term(url="", def="Clock Uncertainty Window: interval of plus or minus the maximum clock drift around a message's physical timestamp. Messages whose windows overlap are treated as concurrent") %}Definition 11{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-11) was designed to prevent.

<span id="def-100"></span>

**Definition 100** (WAKEUP Heap Gate). *The contiguous-allocation precondition for the OBSERVE-to-WAKEUP transition of Definition 128:*

{% katex(block=true) %}
\mathrm{gate}_{\mathrm{wakeup}}(i) \;=\; \bigl[\mathrm{malloc}(C_{\mathrm{WAKEUP}}) \neq \texttt{NULL}\bigr], \qquad C_{\mathrm{WAKEUP}} = 2{,}048\,\mathrm{B}
{% end %}

*If {% katex() %}\mathrm{gate}_{\mathrm{wakeup}}(i) = 0{% end %}, the anomaly-evidence counter (\\(z_t > \theta_0\\) for \\(\tau_{\mathrm{confirm}}\\) consecutive ticks) is registered but the state transition is suppressed. The node remains in OBSERVE, continues hash-chain and fixed-point EWMA updates, and retries the gate at the next confirmation cycle. {% term(url="#def-102", def="Autonomic Emergency State: firmware-level triple condition of malloc failure, HLC drift and a negative CBF margin. It triggers L0 escalation") %}Definition 102{% end %} has a Resource threshold that is precisely {% katex() %}\neg\,\mathrm{gate}_{\mathrm{wakeup}}(i){% end %}: the heap gate becoming permanently blocked is one of the three AES trigger conditions.*

The WAKEUP Heap Gate computes heap availability at the OBSERVE/WAKEUP boundary, feeding both the transition guard of {% term(url="#def-128", def="Zero-Tax State Machine: three-state machine of OBSERVE, WAKEUP and ACTIVE. It has a 140-byte static footprint and no heap") %}Definition 128{% end %} and the AES Resource condition of {% term(url="#def-102", def="Autonomic Emergency State: firmware-level triple condition of malloc failure, HLC drift and a negative CBF margin. It triggers L0 escalation") %}Definition 102{% end %}. The check runs once per \\(\tau_{\mathrm{confirm}}\\)-tick anomaly confirmation window, and never per tick, to avoid allocation churn on fragmented heaps. The minimum allocation is {% katex() %}C_{\mathrm{WAKEUP}} = 2{,}048\,\mathrm{B}{% end %} *(theoretical bound)*, and fleets larger than 127 nodes *(illustrative value)* whose gossip table exceeds 1 KB require a correspondingly larger allocation. Without the gate, a fragmented heap may return a non-NULL pointer for a smaller block and corrupt the gossip buffer layout, a failure that stays invisible until the first quorum vote.

<span id="def-101"></span>

**Definition 101** (Unified Autonomic Header: Firmware Memory Map). *The UAH is the 20-byte packed struct that (a) occupies the first 20 bytes of the 140 B OBSERVE static allocation and (b) forms the wire header of every inter-node frame and the 23-byte emergency beacon. Its bit-field layout serializes the 8-stage constraint sequence (Definition 92) byte by byte, and each field group maps to exactly one phase gate.*

**Bit-field register map (160 bits = 20 bytes, little-endian):**

<style>
#tbl_uah + table th:first-of-type { width: 10%; }
#tbl_uah + table th:nth-of-type(2) { width: 10%; }
#tbl_uah + table th:nth-of-type(3) { width: 14%; }
#tbl_uah + table th:nth-of-type(4) { width: 8%; }
#tbl_uah + table th:nth-of-type(5) { width: 58%; }
</style>
<div id="tbl_uah"></div>

| Byte(s) | Bits | Field | Width | Encoding and source |
| :--- | :--- | :--- | :--- | :--- |
| 0 | [7:4] | `q_i` | 4 b | Capability level: 0=L0 ... 4=L4, the capability hierarchy of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#term-capability-level), the **4-bit Mode** field |
| 0 | [3:2] | `zt_state` | 2 b | 00=OBSERVE, 01=WAKEUP, 10=ACTIVE, 11=AES (Definition 128) |
| 0 | [1] | `nsg_veto` | 1 b | 1 = hardware veto active, \\(K_{\mathrm{gs}} = 0\\) (the hardware veto invariant of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-32)) |
| 0 | [0] | `trust_flag` | 1 b | 1 = HLC trusted, 0 = drift exceeded \\(T_{\mathrm{trust}}\\) (Definition 99) |
| 1 | [7:0] | `ep_lo` | 8 b | `energy_delta[7:0]`: low byte of 12-bit signed energy surplus |
| 2 | [7:4] | `ep_hi` | 4 b | `energy_delta[11:8]`: high nibble, sign bit in position 11 |
| 2 | [3:0] | `rq_hi` | 4 b | `rho_q[11:8]`: high nibble of CBF margin \\(\\rho_{q,i}\\) |
| 3 | [7:0] | `rq_lo` | 8 b | `rho_q[7:0]`: low byte, combined Q3.9 range \\([-4,+4)\\) |
| 4–7 | [31:0] | `hlc_pt` | 32 b | HLC physical timestamp, ms mod \\(2^{32}\\) (Definition 61 of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-61)), the **32-bit HLC** field |
| 8–11 | [31:0] | `hlc_c` | 32 b | HLC Lamport counter (Definition 61 of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-61)) |
| 12–15 | [31:0] | `t_acc` | 32 b | Partition accumulator \\(T_{\mathrm{acc}}\\), seconds (Definition 15 of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-15)) |
| 16–19 | [31:0] | `h_sfx` | 32 b | SipHash-2-4 4-byte chain suffix (Definition 129) |

*Total: \\(8+8+4+4+8+32+32+32+32 = 160\\) bits = **20 bytes**. The 12-bit `energy_delta` (byte 2 high nibble + byte 1 low byte) is the **12-bit Energy Delta** field. It encodes the signed {% katex() %}\text{mW}{\cdot}\text{tick}{% end %} energy surplus derived from the fixed-point EWMA variance. The 12-bit `rho_q` is the CBF stability margin from the {% term(url="@/blog/2026-01-29/index.md#prop-25", def="Nonlinear Safety Invariant: safety holds across mode transitions. The gain scheduler must meet the barrier condition at each boundary") %}nonlinear safety invariant{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-25).*

**Firmware type contract** (ARM Cortex-M / RISC-V, `__attribute__((packed))`, little-endian):

*The wire type `UAH_t` is a 20-byte packed struct with `__attribute__((packed))` and a compile-time `static_assert(sizeof(UAH_t) == 20)` to catch alignment padding. With the field order in the table every 32-bit field already sits on a 4-byte boundary, so `packed` and the assert guard against a later edit that moves a field off its boundary, which would make an unpacked struct grow and break every receiver's field parser. The three 8-bit bytes `ep_lo`, `ep_hi_rq_hi`, and `rq_lo` carry two nibble-packed 12-bit signed fields: the signed energy surplus in `ep_lo` plus the high nibble of `ep_hi_rq_hi`, and the CBF stability margin \\(\rho_{q,i}\\) in `rq_lo` plus the low nibble of `ep_hi_rq_hi`. Both fields are Q3.9 signed integers with range \\(\pm 4\\) in their own units (mW·tick for the energy surplus, dimensionless for the margin), recovered by a 4-bit arithmetic right-shift of the 16-bit value after nibble assembly.*

**OBSERVE flat struct layout (140 bytes, statically allocated at boot):**

| Offset | Size | Symbol | Content |
| :--- | :--- | :--- | :--- |
| +0 | 20 B | `uah` | UAH struct (this definition): updated in-place at each MAPE-K tick |
| +20 | 16 B | `siphash_state[2]` | SipHash-2-4 running state \\(h[n]\\), uint64\_t[2] (Definition 129), key \\(k_{\mathrm{root}}\\) in flash |
| +36 | 2 B | `ewma_mu` | Q8.8 EWMA baseline \\(\\hat{\\mu}[n]\\) (Definition 98) |
| +38 | 2 B | `ewma_var` | Q8.8 running variance \\(\\hat{\\sigma}^2[n]\\) (Definition 98) |
| +40 | 2 B | `ewma_thresh` | Q8.8 anomaly threshold \\(\\theta_0\\) |
| +42 | 2 B | `ewma_hyst` | Q8.8 hysteresis band \\(\\delta_h\\) (Definition 47 of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-47)) |
| +44 | 1 B | `alpha_fp` | EWMA smoothing byte \\(\\alpha_{\mathrm{fp}}\\) (Definition 98) |
| +45 | 1 B | `confirm_cnt` | Consecutive anomaly tick counter |
| +46 | 2 B | `ring_idx` | 16-sample EWMA history ring head index |
| +48 | 32 B | `ewma_hist[16]` | 16-sample Q8.8 metric history ring (int16\_t[16]) |
| +80 | 8 B | `bloom_seeds[4]` | Bloom filter seed keys (uint16\_t[4]) |
| +88 | 52 B | `bloom_bits[52]` | 416-bit Bloom filter bit array (gossip fingerprint for Definition 24 of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#def-24)) |
| **+140** | n/a | *(end of OBSERVE struct)* | n/a |

*`OBSERVE_t` is a 140-byte packed struct with `__attribute__((packed))` and `static_assert(sizeof(OBSERVE_t) == 140)`. It is declared as `static OBSERVE_t obs_block` at global scope so the linker places it in `.bss` (zero-initialized at boot), so no heap allocation is needed. The leading field is `UAH_t uah` (bytes 0–19, {% term(url="#def-101", def="Unified Autonomic Header: 20-byte packed struct at the start of the OBSERVE allocation. It is also the wire header of every frame") %}Definition 101{% end %}), followed by `uint64_t siphash_state[2]` (bytes 20–35, in-place hash chain state, {% term(url="#def-129", def="In-Place Hash Chain: SipHash-2-4 running chain on a 16-byte state register. It uses no heap") %}Definition 129{% end %}). The remaining 104 bytes hold the EWMA scalars and counters (12 B), the 16-sample history ring as `int16_t[16]` (32 B) and the Bloom filter seeds and 416-bit array (60 B), as in the offset table above. `obs_block.uah` is passed by pointer as the TX header with zero copy.*

The UAH defines the 20-byte wire format for every inter-node frame and the 23-byte AES beacon (UAH + node\_id 2 B + AES error code 1 B), along with the canonical byte-offset map for the 140 B OBSERVE static allocation. The struct is declared `static OBSERVE_t obs_block` at global scope so the linker places it in `.bss` (zero-initialized at boot). `siphash_state` is initialized from \\(k_{\mathrm{root}}\\) read from flash OTP before the first MAPE-K tick, and `obs_block.uah` is passed by pointer as the TX header with zero copy. Little-endian byte order matches ARM Cortex-M and RISC-V. Big-endian targets must byte-swap `hlc_pt`, `hlc_c`, `t_acc` and `h_sfx` at TX/RX, while `ep_hi_rq_hi` is endian-neutral. Any alignment padding a compiler adds would push `UAH_t` past 20 B and break every receiver's field parser, and the `static_assert` catches it at compile time.

<span id="prop-70"></span>

**Firmware memory footprint (estimate).** The Zero-Tax autonomic stack needs about 204 B at every OBSERVE-state MAPE-K tick, just over a 200 B design target ({% katex() %}C_{\mathrm{static}} + C_{\mathrm{stack}} \leq 200\,\mathrm{B}{% end %}) and far inside any 4 KB MCU:

*The SipHash chain, fixed-point EWMA, Bloom filter and UAH header together occupy 140 bytes of static RAM and borrow about 64 bytes of stack. The static part is a \\(90\\times\\) reduction from the 13 KB full autonomic stack.*

{% katex(block=true) %}
C_{\mathrm{static}} \;=\; \underbrace{20}_{\texttt{uah}} + \underbrace{16}_{\text{SipHash state}} + \underbrace{12}_{\text{EWMA scalars}} + \underbrace{32}_{\text{EWMA ring}} + \underbrace{60}_{\text{Bloom filter}} \;=\; 140\,\mathrm{B}
{% end %}

{% katex(block=true) %}
C_{\mathrm{stack}} \;=\; \underbrace{20}_{\text{callee saves}} + \underbrace{36}_{\text{SipHash frame}} + \underbrace{8}_{\text{EWMA temps}} \;=\; 64\,\mathrm{B}
{% end %}

{% katex(block=true) %}
C_{\mathrm{total}} \;=\; 140 + 64 \;=\; 204\,\mathrm{B} \;>\; 200\,\mathrm{B}
{% end %}

The count is an accounting estimate and is kept as one. Static allocation (140 B): `OBSERVE_t` has a compile-time constant size, sits in `.bss` and is never freed. Heap is not required: {% term(url="#def-100", def="WAKEUP Heap Gate: the OBSERVE-to-WAKEUP transition requires a successful contiguous 2 KB allocation") %}Definition 100{% end %} makes heap failure suppress WAKEUP while OBSERVE keeps running. Stack: (i) callee-saved registers on Cortex-M0+: r4 to r7 + LR = 5 words = 20 B. (ii) SipHash-2-4 call frame: the four 64-bit internal state words \\(v_0, \ldots, v_3\\) of the SipHash design = 32 B, plus the return address = 36 B. The chain value itself stays in `siphash_state` in the static struct. (iii) EWMA update: `acc` (int32) + `x_raw` (int16) + `delta` (int16) = 8 B. `ep_hi_rq_hi` is computed in a single 8-bit register with no stack spill, and the beacon ISR passes `&obs_block.uah` by pointer with zero stack copy. Total stack peak about 64 B, so {% katex() %}C_{\mathrm{total}} \approx 204\,\mathrm{B}{% end %}. Meeting the 200 B target would need the SipHash state moved into the static struct or a lighter integrity primitive.

<div class="illustrative">

| Component | Static | Stack | Constraint-sequence phase |
| :--- | :--- | :--- | :--- |
| `uah` (Definition 101) | 20 B | none | Phase 0: frame header: all phases read/write `q_i`, `zt_state` |
| SipHash state | 16 B | none | Phase 1: self-measurement: integrity ledger (Definition 129) |
| EWMA scalars (\\(\\hat{\\mu}, \\hat{\\sigma}^2, \\theta_0, \\delta_h, \\ldots\\)) | 12 B | none | Phase 1: self-measurement: anomaly baseline (Definition 98) |
| EWMA history ring | 32 B | none | Phase 1: self-measurement: detection sensitivity |
| Bloom filter | 60 B | none | Phase 2: gossip readiness: peer fingerprint cache (Definition 24 of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#def-24)) |
| Callee-saved registers | none | 20 B | ISR overhead: platform-invariant on Cortex-M0+ |
| SipHash call frame | none | 36 B | Phase 1: per-tick transient, cleared after hash |
| EWMA computation temps | none | 8 B | Phase 1: per-tick transient |
| **Total** | **140 B** | **64 B** | 204 B |

</div>

> **Empirical status**: The 140 B static part is exact by construction of the struct. The 64 B stack part is an estimate from the register and state counts above, has not been measured on hardware, and depends on the compiler's callee-save and spill decisions. Measure the stack peak on each target and check the static size with a `static_assert` on each new platform.

The `static_assert` matters because the failure is silent. A platform that adds alignment padding inflates the static allocation without violating any runtime condition. Only `static_assert(sizeof(OBSERVE_t) == 140)` catches it, at compile time. Without the assert, the overflow reaches production.

> **Zero-Tax scope: RAM and compute only, excluding radio energy**: {% term(url="#prop-70", def="Firmware memory footprint (estimate): about 140 B of static RAM plus about 64 B of stack. The total is roughly 204 B") %}firmware footprint estimate{% end %} establishes zero dynamic RAM allocation, which says nothing about radio energy. At SF12, the 23-byte UAH beacon adds approximately \\(205\,\mu\text{W}\\) to a \\(100\,\mu\text{W}\\) L0 budget at the default 60 s interval. **Set the beacon interval so the beacon stays below 10% of the L0 budget: at {% katex() %}P_{L0} = 100\,\mu\text{W}{% end %} that is at least about 77 s for SF7 and 1,230 s for SF12.** Extending the interval saves energy but lengthens detection latency, as the deadlock below shows.

**Zero-Tax radio overhead.** The 23-byte UAH beacon ({% term(url="#def-101", def="Unified Autonomic Header: 20-byte packed struct at the start of the OBSERVE allocation. It is also the wire header of every frame") %}Definition 101{% end %}) is 15 bytes larger than a minimal 8-byte heartbeat. Those 15 extra bytes extend radio-on time \\(\Delta t_{\text{on}}\\) and consume real energy: {% katex() %}\Delta E_{\text{beacon}} = P_{\text{TX}} \cdot \Delta t_{\text{on}}{% end %}.

At LoRa SF7/125 kHz, 14 dBm (25 mW): {% katex() %}\Delta t_{\text{on}} \approx 31\,\text{ms}{% end %}, {% katex() %}\Delta E \approx 0.77\,\text{mJ}{% end %}, and at a 60 s interval this adds {% katex() %}\approx 13\,\mu\text{W}{% end %}, 13% of a \\(100\,\mu\text{W}\\) L0 budget. At LoRa SF12/125 kHz (OUTPOST long-range sensors): {% katex() %}\Delta t_{\text{on}} \approx 492\,\text{ms}{% end %}, {% katex() %}\Delta E \approx 12.3\,\text{mJ}{% end %}, and at a 60 s interval this adds {% katex() %}\approx 205\,\mu\text{W}{% end %}, **exceeding the entire \\(100\,\mu\text{W}\\) L0 power budget**.

The UAH header is a bounded, predictable overhead that must be offset by extending the beacon interval. The minimum safe interval to keep UAH radio overhead below fraction \\(f\\) of total \\(P_{L0}\\) is:

\\[T_{\text{beacon,min}} = \frac{\Delta E_{\text{beacon}}(SF)}{f \cdot P_{L0}}\\]

For OUTPOST Ultra-L0 ({% katex() %}P_{L0} = 100\,\mu\text{W}{% end %}, SF12, \\(f = 0.10\\)): {% katex() %}T_{\text{beacon,min}} = 12.3\,\text{mJ} / (0.10 \times 100\,\mu\text{W}) = 1230\,\text{s} \approx 20\,\text{min}{% end %}. At SF7 the same rule gives {% katex() %}T_{\text{beacon,min}} = 0.77\,\text{mJ} / (0.10 \times 100\,\mu\text{W}) \approx 77\,\text{s}{% end %}, so the 60-second default ({% term(url="#def-102", def="Autonomic Emergency State: firmware-level triple condition of malloc failure, HLC drift and a negative CBF margin. It triggers L0 escalation") %}Definition 102{% end %}) meets \\(f = 0.10\\) only for budgets of at least about \\(130\,\mu\text{W}\\) at SF7 and \\(2.05\,\text{mW}\\) at SF12. Nodes with budgets above a few milliwatts (RAVEN drones, CONVOY vehicles) are unconstrained at the 60 s default for every spreading factor.

**Latency-Energy Deadlock: you cannot heal what you cannot hear.** Extending \\(T_{\text{beacon}}\\) saves energy but directly increases detection latency for node failures. A failed node is confirmed absent only after two consecutive missed beacons (one miss is indistinguishable from a packet loss in a lossy LoRa mesh):

{% katex(block=true) %}T_{\text{detect}}(k) \;\geq\; 2\,T_{\text{beacon}}(k) + \tau_{\text{gossip}}{% end %}

where \\(\tau_{\text{gossip}}\\) is the gossip convergence time (\\(O(D \ln n / f_g)\\) at gossip rate \\(f_g\\), {% term(url="", def="Gossip Convergence on Lossy Sparse Mesh: expected convergence time is at most 2 ln n over contact rate, delivery probability and conductance. With conductance at least 1/D it is 2 D ln n over the effective rate") %}Proposition 7{% end %} of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#prop-13)). For the OUTPOST SF12 case: {% katex() %}T_{\text{detect}} \geq 2460\,\text{s} \approx 41\,\text{min}{% end %} *(theoretical bound)*. The L1 anomaly detection layer is operationally suspended for node \\(k\\) whenever:

{% katex(block=true) %}2\,T_{\text{beacon}}(k) > T_{\text{crit}}(k) - T_{\text{heal\_exec}}{% end %}

For OUTPOST SF12: L1 detection is valid only for failure classes with {% katex() %}T_{\text{crit}} \geq 2460\,\text{s} + T_{\text{heal\_exec}}{% end %}. The MVS backup-power failure ({% katex() %}T_{\text{crit}} = 5400\,\text{s}{% end %} *(illustrative value)*, 90 min) survives this constraint. Its recovery is the generator cascade of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-40), whose worst case with a hot generator takes {% katex() %}T_{\text{heal\_exec}} \approx 2184\,\text{s}{% end %} (36.4 min), so the slack is \\(5400 - 2460 - 2184 = 756\\) s, a 14% *(illustrative value)* margin. Short-window failure classes do not: a sensor watchdog trip ({% katex() %}T_{\text{crit}} \approx 300\,\text{s}{% end %} *(illustrative value)*) or a threat-detection data gap ({% katex() %}T_{\text{crit}} \approx 600\,\text{s}{% end %} *(illustrative value)*) cannot be fleet-detected within their criticality window at SF12 beacon intervals. For those failure classes, **gossip-based fleet anomaly detection ([Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md)) is suspended**. The node continues to self-heal locally but becomes invisible to fleet-level coordination.

This deadlock condition must be declared in the Phase Gate progress record ({% term(url="#def-103", def="Phase Gate Function: predicate that must be true before a capability level transition. It prevents premature escalation") %}Definition 103{% end %}). A node with \\(T_{\text{detect}} > T_{\text{crit}}\\) for any of its assigned failure classes cannot certify Phase Gate 3 for those classes. It must be classified L0 from the fleet's perspective until either the beacon interval is reduced (higher power mode) or the failure class is reclassified as out-of-scope for remote detection. Energy-constrained radio leaves one rule: **{% katex() %}T_{\text{beacon}} \leq T_{\text{crit}} / 2{% end %} is the deployment invariant for mesh-visible L1 anomaly detection**.

### Cross-Part Cascade: L0 Resource Model

Placing a node in OBSERVE state has consequences beyond the node. Because every earlier post in the series assumes a running MAPE-K loop, the OBSERVE-state resource model propagates as a **cascade of assumption violations** through the formal machinery of each downstream part. The table below maps each upstream result to the assumption it requires, the violation OBSERVE creates, and the resulting impact.

<style>
#tbl_cascade + table th:first-of-type { width: 10%; }
#tbl_cascade + table th:nth-of-type(2) { width: 15%; }
#tbl_cascade + table th:nth-of-type(3) { width: 25%; }
#tbl_cascade + table th:nth-of-type(4) { width: 25%; }
#tbl_cascade + table th:nth-of-type(5) { width: 25%; }
</style>
<div id="tbl_cascade"></div>

| Post | Formal result | Assumption required | OBSERVE violation | Cascade impact |
| :--- | :--- | :--- | :--- | :--- |
| **Self-Measurement** | Proposition 4 optimal threshold {% katex() %}\theta^*{% end %} | Float-precision EWMA ({% katex() %}\sigma_{\mathrm{quant}} \approx 0{% end %}) | Q8.8 Fixed-Point EWMA adds quantization noise {% katex() %}\sigma_{\mathrm{quant}} \approx 0.004\,\sigma{% end %} | Optimal {% katex() %}\theta^*{% end %} rises by {% katex() %}\approx\sqrt{1 + \sigma_{\mathrm{quant}}^2/\sigma^2} \approx 1.000008{% end %}, the false-positive rate moves by less than 0.01% at thresholds from {% katex() %}1.8\sigma{% end %} to {% katex() %}3\sigma{% end %}, so Q8.8 quantization needs no recalibration |
| **Self-Measurement** | Proposition 6 gossip convergence | Gossip protocol running (Definition 24) | Gossip disabled in OBSERVE, health vector frozen | Maximum useful staleness bound exceeded within one MAPE-K window, peers treat OBSERVE node as soft-failed |
| **Self-Measurement** | Definition 26 staleness bound | Node participates in gossip rounds | Zero gossip rounds from OBSERVE node | {% katex() %}T_{\mathrm{stale}}{% end %} effectively {% katex() %}\infty{% end %} for OBSERVE node, staleness-aware consumers must treat its state as unverified |
| **Self-Healing** | Proposition 10 loop stability | Continuous MAPE-K with fixed {% katex() %}T_{\mathrm{tick}}{% end %} | MAPE-K disabled in OBSERVE, {% katex() %}K = 0{% end %} | Stability guarantee vacuously satisfied (no actuation), CBF margin {% katex() %}\rho_{q,i}{% end %} still computed and embedded in UAH flags |
| **Self-Healing** | Healing deadline | MAPE-K running at partition start | Healing doesn't start until ACTIVE (after wakeup latency) | Effective healing margin = {% katex() %}T_{\mathrm{heal}} - T_{\mathrm{wakeup}}{% end %}, RAVEN: 30 s minus 25 s leaves 5 s, OUTPOST: 120 s minus 45 s leaves 75 s |
| **Self-Healing** | Nonlinear safety invariant (CBF mode safety) | Actuation loop active, {% katex() %}K_{\mathrm{gs}} > 0{% end %} possible | {% katex() %}K_{\mathrm{gs}} = 0{% end %} always in OBSERVE, NSG veto never fires (no actuation to veto) | Safe-set invariant is preserved trivially, mode-transition safety analysis irrelevant until WAKEUP |
| **Fleet Coherence** | Poisson divergence baseline of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#prop-41) | Node updates state at rate {% katex() %}\lambda{% end %} | No local writes in OBSERVE, {% katex() %}\lambda_{\mathrm{local}} = 0{% end %} | OBSERVE node accumulates only incoming peer writes, {% katex() %}D(\tau){% end %} grows from peer side at full rate, buffer sizing must still account for OBSERVE node's post-wakeup delta |
| **Fleet Coherence** | Definition 70 delta-sync Phase 2 | Vector clock {% katex() %}\vec{V}_i{% end %} reflects local events | {% katex() %}\vec{V}_i{% end %} frozen (no gossip events), delta set {% katex() %}\Delta_k = \emptyset{% end %} | Receiver of UAH with `zt_state = 00` skips {% katex() %}\vec{V}_i{% end %} comparison, uses {% katex() %}h_{\mathrm{sfx}}{% end %} only for integrity check |
| **Fleet Coherence** | Definition 59 clock trust window | {% katex() %}T_{\mathrm{acc}}{% end %} reflects active partition duration | {% katex() %}T_{\mathrm{acc}}{% end %} still increments in OBSERVE | OUTPOST crystal node hits {% katex() %}T_{\mathrm{trust}} \approx 2.8\,\text{h}{% end %} regardless of Zero-Tax state, `trust_flag = 0` fires in OBSERVE if partition exceeds 2.8 h |
| **Anti-Fragile Learning** | Definition 81 EXP3-IX weight update | MAPE-K tick triggers arm evaluation | No arm evaluation in OBSERVE, weights frozen | On WAKEUP, EXP3-IX reinits at uniform weights, long-partition context (Definition 87) not built, first healing actions are exploratory, not optimized |
| **Weibull Model** | Weibull circuit breaker | {% katex() %}T_{\mathrm{acc}}{% end %} incremented by active MAPE-K at each tick | {% katex() %}T_{\mathrm{acc}}{% end %} still increments passively in OBSERVE (hash chain tick, Definition 129), breaker threshold {% katex() %}Q_{0.95}{% end %} is reached when partition exceeds the P95 Weibull quantile | Breaker fires correctly in OBSERVE: `q_i = L0` is already in effect ({% katex() %}K = 0{% end %}), the only new action is setting UAH capability level to L0 explicitly, at zero additional SRAM cost, if all three AES conditions co-occur, Definition 102 supersedes the Weibull circuit breaker and the AES bitmask (bit 0 = Resource) encodes the breaker event |

The cascade has a single structural pattern: every result that assumes a running MAPE-K loop is vacuously satisfied or violated in OBSERVE, and every result that operates on passive signals ({% katex() %}T_{\mathrm{acc}}{% end %}, hash chain, CBF margin) continues to fire correctly.

The {% term(url="@/blog/2026-01-29/index.md#prop-37", def="Weibull Circuit Breaker: base-tier gate that fires when the partition accumulator exceeds the 95th-percentile partition duration. It triggers a controlled shutdown") %}Weibull circuit breaker{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-37) belongs to the second category: it monitors the partition accumulator passively and fires at {% katex() %}Q_{0.95}{% end %} whether MAPE-K is running or not. The UAH ({% term(url="#def-101", def="Unified Autonomic Header: 20-byte packed struct at the start of the OBSERVE allocation. It is also the wire header of every frame") %}Definition 101{% end %}) was designed precisely around this split: its Clock Fix fields ({% katex() %}l_i{% end %}, {% katex() %}T_{\mathrm{acc}}{% end %}) and Resource Fix field ({% katex() %}h_{\mathrm{sfx}}{% end %}) update in OBSERVE, and its Stability Fix fields ({% katex() %}\rho_{q,i}{% end %}, {% katex() %}q_i{% end %}) and Zero-Tax state bits (`zt_state`) signal to every receiver exactly which assumptions are currently violated on the sender.

### Autonomic Emergency State: Triple-Threat Survival

The three fixes reach their individual theoretical limits gracefully: the clock pivot fires at {% katex() %}T_{\mathrm{acc}} > T_{\mathrm{trust}}{% end %}, OBSERVE state holds when the WAKEUP allocation fails, and CBF sets {% katex() %}K_{\mathrm{gs}} = 0{% end %} when {% katex() %}\rho_q < 0{% end %}. The Black Swan scenario is when all three trigger simultaneously on the same node: **nonlinear power state** (mode oscillation violating dwell-time), **1-hour clock drift** ({% katex() %}\Delta t = 3600\,\text{s} \gg \varepsilon + \tau_{\max}{% end %} for every platform class), and **95% RAM full** (WAKEUP allocation fails due to heap fragmentation). The fixes were designed independently, and this section checks that they remain correct when stacked.

**Triple-Threat state analysis.** On a 64 KB STM32L4 at 95% RAM utilization: free SRAM = 3.2 KB. The WAKEUP transition requests a 2 KB contiguous allocation. Due to heap fragmentation (worst-case: largest free block {% katex() %}= 0.5 \times \text{total free}{% end %}), the allocation fails. The OBSERVE footprint (140 B) was pre-allocated as a static struct at boot, so it is not heap-dependent and cannot be fragmentation-evicted. Clock drift = 3,600 s satisfies {% katex() %}|\Delta t| \gg \varepsilon + \tau_{\max}{% end %} for every platform (thresholds of 1.1 s for RAVEN, 6 s for CONVOY and 1 s + 60 s = 61 s for OUTPOST). The Drift-Quarantine anomaly fires on any gossip contact. CBF margin {% katex() %}\rho_q < 0{% end %}: the node is outside the safe set, so {% katex() %}K_{\mathrm{gs}} = 0{% end %} and `nsg_veto = 1` in the UAH.

> **Two-layer partition response.** The {% term(url="@/blog/2026-01-29/index.md#prop-37", def="Weibull Circuit Breaker: base-tier gate that fires when the partition accumulator exceeds the 95th-percentile partition duration. It triggers a controlled shutdown") %}Weibull circuit breaker{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-37) is a single-condition outer envelope: it fires at P95 partition duration and constrains new decisions without entering AES. {% term(url="#def-102", def="Autonomic Emergency State: firmware-level triple condition of malloc failure, HLC drift and a negative CBF margin. It triggers L0 escalation") %}Definition 102{% end %} (AES) is the inner fallback: it requires resource AND clock AND stability limits to breach simultaneously before freezing all execution. A node can be circuit-broken without being in AES. AES entry implies the circuit breaker has already fired, because the application-layer entry condition described below includes partition duration beyond P95.

<span id="def-102"></span>

**Definition 102** (Autonomic Emergency State). *The Autonomic Emergency State (AES) activates on node {% katex() %}i{% end %} when all three threat conditions are simultaneously satisfied:*

{% katex(block=true) %}
\mathrm{AES}(i) \;=\; \underbrace{\bigl[\mathrm{malloc}(C_{\mathrm{WAKEUP}}) = \texttt{NULL}\bigr]}_{\text{Resource threshold}} \;\wedge\; \underbrace{\bigl[|\Delta t_i| > \varepsilon + \tau_{\max}\bigr]}_{\text{Clock threshold}} \;\wedge\; \underbrace{\bigl[\rho_{q,i} < 0\bigr]}_{\text{Stability threshold}}
{% end %}

*where {% katex() %}C_{\mathrm{WAKEUP}}{% end %} is the contiguous WAKEUP allocation size ({% term(url="#def-128", def="Zero-Tax State Machine: three-state machine of OBSERVE, WAKEUP and ACTIVE. It has a 140-byte static footprint and no heap") %}Definition 128{% end %}), {% katex() %}\Delta t_i = l_i - \max_{j \in \mathrm{peers}} l_j{% end %} is the HLC watermark deviation, and {% katex() %}\rho_{q,i}{% end %} is the CBF stability margin from the {% term(url="@/blog/2026-01-29/index.md#prop-25", def="Nonlinear Safety Invariant: safety holds across mode transitions. The gain scheduler must meet the barrier condition at each boundary") %}nonlinear safety invariant{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-25).*

> **Triggering logic.** AES activates only when **all three** conditions breach their limits simultaneously (logical AND). Individual limit breaches trigger their own single-condition responses: the {% term(url="@/blog/2026-01-29/index.md#prop-37", def="Weibull Circuit Breaker: base-tier gate that fires when the partition accumulator exceeds the 95th-percentile partition duration. It triggers a controlled shutdown") %}Weibull circuit breaker{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-37) fires on partition duration alone, and load shedding fires on resource depletion alone. AES is reserved for compound failure, the intersection of three simultaneous breaches, which is the scenario where individual responses are insufficient.

*In AES, the node executes exactly four actions and no others. It freezes by halting all CRDT writes and delta-sync transmissions and setting {% katex() %}K_{\mathrm{gs}} = 0{% end %}. It signals by setting UAH flags (`trust_flag = 0`, `zt_state = 11` (AES), `nsg_veto = 1`). It persists by continuing hash chain update {% katex() %}h[n]{% end %} ({% term(url="#def-129", def="In-Place Hash Chain: SipHash-2-4 running chain on a 16-byte state register. It uses no heap") %}Definition 129{% end %}) and {% katex() %}T_{\mathrm{acc}}{% end %} increment so passive monitoring survives. It beacons by transmitting a 23-byte emergency frame every {% katex() %}T_{\mathrm{beacon}}{% end %} (default 60 s): UAH (20 B) + node\_id (2 B) + AES error code (1 B).*

*Exit condition: all three threat conditions must resolve simultaneously before re-entering OBSERVE ({% term(url="#def-128", def="Zero-Tax State Machine: three-state machine of OBSERVE, WAKEUP and ACTIVE. It has a 140-byte static footprint and no heap") %}Definition 128{% end %}):*

{% katex(block=true) %}
\mathrm{exit\_AES}(i) \;=\; \bigl[\mathrm{malloc}(C_{\mathrm{WAKEUP}}) \neq \texttt{NULL}\bigr] \;\wedge\; \bigl[|\Delta t_i| \leq \varepsilon + \tau_{\max}\bigr] \;\wedge\; \bigl[\rho_{q,i} \geq 0\bigr]
{% end %}

The AES defines the minimal-survivable operating mode when all three structural constraints reach their limits simultaneously, requiring only 140 B static SRAM and a 23-byte beacon with no heap. The state activates automatically on simultaneous triple-threshold breach, with each condition checked at every MAPE-K tick. The beacon interval is {% katex() %}T_{\mathrm{beacon}} = 60\,\text{s}{% end %} *(illustrative value)* for nodes whose budget keeps the beacon below 10% of it at that interval (at least about \\(130\,\mu\text{W}\\) at SF7 and \\(2.05\,\text{mW}\\) at SF12), and {% katex() %}T_{\text{beacon,min}} = \Delta E_{\text{beacon}}(SF)/(0.10\,P_{L0}){% end %} *(theoretical bound under illustrative parameters)* below that, about 77 s at SF7 and 1,230 s at SF12 for {% katex() %}P_{L0} = 100\,\mu\text{W}{% end %}, as the Zero-Tax radio overhead note under the {% term(url="#prop-70", def="Firmware memory footprint (estimate): about 140 B of static RAM plus about 64 B of stack. The total is roughly 204 B") %}firmware footprint estimate{% end %} shows. The AES error code encodes which subset triggered (bitmask: bit 0 = Resource, bit 1 = Clock, bit 2 = Stability). Without AES, independent healing actions attempt simultaneous recovery and compete for the same 3.2 KB *(theoretical bound under illustrative parameters)* of fragmented heap.

**Two-layer AES architecture.** AES spans an application layer and a firmware layer with distinct semantics. The application layer (continuous scalar thresholds: battery, \\(T_\text{acc}\\), \\(\Psi\\)) provides early warning and activates the {% term(url="@/blog/2026-02-12/index.md#def-89", def="Safe Action Filter: removes any bandit action whose gain times delay reaches the pi/2 limit. Unstable actions never run") %}Safe Action Filter{% end %} with a \\(W_{\max} = 60\\,\text{s}\\) escape hatch for resource-starved ticks. The firmware layer (binary conditions: malloc failure, HLC drift, CBF margin) confirms that the OS-level resource and timing invariants have been violated and engages the 600 s recovery hold. The longer hold reflects the verification latency for firmware context re-initialization and HLC re-synchronization, which cannot be confirmed at application-layer sampling rates. At the application layer, AES activates when all three axes exceed their thresholds at once (AND-combined), the definition given in [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md). Both the application layer (continuous scalar thresholds) and the firmware layer (binary conditions) must confirm breach before entry is declared. AES exits only when both layers report clear (AND-combined for exit).

**AES atomic entry requirement.** Transition into the Autonomic Emergency State must be atomic with respect to state initialization. The system must verify that (a) L0 physical interlocks are armed, (b) the MAPE-K loop has completed at least one full tick, and (c) the CRDT state has been initialized from a known-good snapshot before declaring AES entry complete. Partial initialization followed by partition creates an unrecoverable state gap.

**AES response protocol: what the system does when triggered.** On AES entry the system transitions at once to the Zero-Tax OBSERVE state ({% term(url="#def-128", def="Zero-Tax State Machine: three-state machine of OBSERVE, WAKEUP and ACTIVE. It has a 140-byte static footprint and no heap") %}Definition 128{% end %}) and releases all WAKEUP and ACTIVE heap allocations. It suspends the MAPE-K loop (no Analyze, Plan or Execute phase runs), disables all EXP3-IX learning (weight vector frozen in place) and continues only the fixed-point EWMA ({% term(url="#def-98", def="Fixed-Point EWMA: integer EWMA in Q8.8 using bit-shifts and no floating point. It takes 44 bytes of SRAM") %}Definition 98{% end %}) and SipHash chain integrity ({% term(url="#def-129", def="In-Place Hash Chain: SipHash-2-4 running chain on a 16-byte state register. It uses no heap") %}Definition 129{% end %}) of the OBSERVE state. It emits a distress beacon (23 B) every 60 s at maximum transmit power.

**Exit condition**: AES exit requires {% katex() %}\Psi(t) \geq \Psi_{\text{AES}}{% end %} (the application-layer exit rule of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md)) and all three axes below threshold for one full evaluation window. All three triggering conditions must clear simultaneously and remain clear for \\(\geq T_{\text{recover}} = 600\\) s before MAPE-K resumes. The 600 s hold aligns with {% katex() %}\tau_\text{ref}^\text{max} = 600\,\text{s}{% end %} (the {% term(url="@/blog/2026-01-29/index.md#prop-31", def="CBF-derived refractory bound: minimum gap between consecutive healing actions. It keeps the safety condition") %}CBF-derived refractory bound{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-31)) to prevent MAPE-K restart oscillation. Reducing \\(T_\text{recover}\\) below {% katex() %}\tau_\text{ref}^\text{max}{% end %} calls for a fresh analysis of post-AES-exit stability margins.

On exit, restore the EXP3-IX weight vector from its frozen state, unless partition duration exceeded {% katex() %}T_{\text{acc\_max}}{% end %} or the contamination score (proportion of rounds where adversarial non-stationarity was detected by {% term(url="", def="Adversarial Non-Stationarity Detector: statistical test for a reward shift beyond natural EXP3-IX variance. It triggers a weight reset") %}Definition 84{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-84)) exceeds 30% *(illustrative value)*, in which case reset to the {% term(url="@/blog/2026-02-12/index.md#def-82", def="Capability-Hierarchy Warm-Start Prior: initial bandit weights worth a calibrated number of virtual observations. It shortens convergence") %}warm-start prior{% end %} ({% term(url="@/blog/2026-02-12/index.md#def-82", def="Capability-Hierarchy Warm-Start Prior: initial bandit weights worth a calibrated number of virtual observations. It shortens convergence") %}Definition 82{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-82)). The reset discards the pre-AES weights, because adversarial learning during the partition should not corrupt the connected-regime policy.

**Operator override**: an authenticated operator command may reduce \\(T_{\text{recover}}\\) to {% katex() %}T_{\text{recover}}^{\min} = 60\,\text{s}{% end %} after manually confirming firmware integrity (malloc pre-check succeeds, HLC drift is below tolerance, \\(\rho_q \geq 0\\)). The override requires two-factor authentication and is logged to the post-partition audit record ({% term(url="", def="Post-Partition Audit Record: immutable log entry written at reconnection. It records divergence, conflicts and resolutions") %}Definition 78{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-78)).

**Formal action to operational step mapping.** The Transition, Suspend and Freeze steps above all implement the single **Freeze** formal action. Signal is the flag update that the beacon then carries, so the four formal actions map onto the five steps plus that flag update, with no action missing and no step shared.

| Formal action ({% term(url="#def-102", def="Autonomic Emergency State: firmware-level triple condition of malloc failure, HLC drift and a negative CBF margin. It triggers L0 escalation") %}Definition 102{% end %}) | Operational steps |
|--------------------------------|-------------------|
| **Freeze** (halt all plan execution) | Transition to OBSERVE state, suspend MAPE-K Execute phase, freeze EXP3-IX weight updates |
| **Signal** (notify peers) | Set UAH flags (`trust_flag = 0`, `zt_state = 11`, `nsg_veto = 1`), carried by every beacon |
| **Persist** (maintain minimum health monitoring) | Continue EWMA + SipHash integrity checks |
| **Beacon** (broadcast distress) | Emit distress beacon on recovery channel |

<span id="prop-71"></span>

**AES survival check.** Under Definition 102, the AES footprint survives the Triple-Threat scenario on any MCU with total SRAM {% katex() %}\geq 4\,\text{KB}{% end %}:

{% katex(block=true) %}
C_{\mathrm{AES}} = 140\,\text{B (OBSERVE static)} + 23\,\text{B (beacon frame)} = 163\,\text{B} \leq 0.05 \times 4\,\text{KB} = 204\,\text{B}
{% end %}

*The 163 B AES footprint is below the 5% free headroom (204 B) of the smallest viable MCU in the framework (Ultra L0, 4 KB). AES therefore survives every tier in the hardware table of {% term(url="#def-128", def="Zero-Tax State Machine: three-state machine of OBSERVE, WAKEUP and ACTIVE. It has a 140-byte static footprint and no heap") %}Definition 128{% end %}.*

The check is arithmetic on the footprint, so it is kept as a bound reading. The 140 B OBSERVE block is pre-allocated as a static struct at boot, so it is not heap-dependent and cannot be fragmentation-evicted. The 23-byte beacon frame is a stack-local variable within the beacon ISR, and no dynamic allocation is required. The hash chain ({% term(url="#def-129", def="In-Place Hash Chain: SipHash-2-4 running chain on a 16-byte state register. It uses no heap") %}Definition 129{% end %}) operates in-place on the 16 B chain register within the 140 B struct. At 95% RAM utilization on a 4 KB MCU, free = 204 B > 163 B, a 41 B margin. Charging the boot-time struct against the free headroom is conservative, since it was allocated before the headroom was measured. The transient need is the beacon frame plus the per-tick stack peak of the footprint estimate, 23 + 64 = 87 B, which also fits in 204 B.

<div class="illustrative">

| MCU tier | Total SRAM | 95% utilized | Free | AES footprint | Survives? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Ultra L0 | 4 KB | 3.80 KB | 204 B | 163 B | Yes (41 B margin) |
| Constrained L1 | 32 KB | 30.4 KB | 1.6 KB | 163 B | Yes (1.4 KB margin) |
| Standard L2 | 64 KB | 60.8 KB | 3.2 KB | 163 B | Yes (3.0 KB margin) |
| Rich L3+ | 256 KB | 243.2 KB | 12.8 KB | 163 B | Yes (12.6 KB margin) |

</div>

> The Autonomic Emergency State requires three simultaneous failures, the equivalent of a pilot declaring an emergency only when the engine is out, the altimeter is dead, and the landing gear will not deploy, all at once. Any two alone trigger heightened monitoring but not the full emergency protocol. The 163-byte AES footprint fits inside the 204-byte free headroom, confirming the protocol is implementable on the most constrained hardware in the fleet.

The 163 B check assumes the mission firmware leaves at least 5% of SRAM free. Firmware that is continuously updated or loads runtime configuration tables may consume this headroom in the field without violating any design-time constraint. The free margin then falls below what AES needs, on the same MCU that passed the original certification. The check holds only while the 95% utilization ceiling holds, for the whole deployment lifetime as well as at the certification point.

**Fleet-Level Autonomic Emergency State**

*When the fraction of fleet nodes in AES conditions exceeds \\(f_\text{AES,max} = 0.40\\) *(illustrative value)*, the fleet enters Fleet Emergency Mode. Individual node safety is maintained by each node's local AES protocol. At the fleet level: (1) all inter-node coordination defers to pre-loaded contingency plans established during Phase-0 commissioning, (2) the quorum threshold for the {% term(url="@/blog/2026-02-05/index.md#def-66", def="Logical Quorum for High-Stakes Decisions: five-condition quorum gate of size, reputation, currency, causal consistency and spatial diversity. It guards irreversible fleet decisions") %}Logical Quorum{% end %} drops from the size condition {% katex() %}\lceil 2n/3 \rceil + 1{% end %} to {% katex() %}q_{\text{reduced}} = \max(\lfloor n/4 \rfloor,\, \lfloor (n-1)/3 \rfloor + 1) = \lfloor (n-1)/3 \rfloor + 1{% end %} for the duration (16 of 47 for RAVEN, against the normal 33), and (3) recovery from Fleet Emergency Mode requires a designated Commander Node (the highest-Authority-Tier node still continuously connected) to certify fleet state before normal quorum rules resume. The Commander Node designation uses the same Authority Tier hierarchy defined in {% term(url="", def="Authority Tier: classifies a decision by the scope of nodes it affects. Tier 0 is one node and tier 3 reaches beyond the fleet") %}Definition 68{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-68).*

*The floor {% katex() %}\lfloor (n-1)/3 \rfloor + 1{% end %} keeps at least one honest node among any \\(q_{\text{reduced}}\\) YES voters when at most {% katex() %}\lfloor (n-1)/3 \rfloor{% end %} nodes are Byzantine, and \\(\lfloor n/4 \rfloor\\) alone falls below it for every \\(n \geq 1\\), so the maximum always equals the second term. If fewer than \\(q_{\text{reduced}}\\) nodes outside AES remain able to vote, Fleet Emergency Mode is not entered. The fleet declares a split-brain condition and each fragment operates independently under L0 safe-mode rules.*

**What AES cannot fix.** Three failure modes remain unresolvable within the framework's formal bounds:

The first unresolvable failure mode is power failure mid-write: if the node loses power while writing the CRDT merge result to flash, the write completes partially, and on restart the CRDT state is corrupted. The hash chain detects divergence at the next tick ({% katex() %}h[n] \neq \mathrm{expected}{% end %}), but repair requires rollback to the last checkpoint, which may itself be the record being written. Resolution requires factory reset or human-initiated state reconstruction. The hash chain signals the problem and cannot resolve it.

The second unresolvable failure mode is simultaneous-partition quorum deadlock: if every node in the fleet enters OBSERVE simultaneously (e.g., GPS jamming plus a power surge disabling all radios), no gossip occurs and the WAKEUP quorum cannot form. The fleet is frozen in OBSERVE indefinitely. Resolution requires at least one node to be pre-designated as a **coordinator seed**, a node that exits OBSERVE unilaterally after {% katex() %}T_{\mathrm{acc}} > T_{\mathrm{seed}}{% end %} without waiting for quorum. This coordinator seed then forms the initial gossip contact that unfreezes the rest. The seed role must be assigned at provisioning, before runtime.

**Coordinator seeding specification.** Before fleet deployment, designate one node as the L0 coordinator using the following provisioning procedure. Selection is deterministic: choose the node with the lowest hardware ID (MAC address or provisioned serial number), requiring no inter-node coordination. Budget reservation sets aside the coordinator's extra L0 state (about 40 bytes *(illustrative value)*) and gives it a lower \\(R_\text{crit}\\) threshold, so it keeps running at minimum battery after the other nodes, which retain their original \\(R_\text{crit}\\), have stopped. For the recovery protocol, on fleet-wide partition each non-coordinator node broadcasts OBSERVE beacons on the designated recovery channel. The coordinator remains on that channel continuously, and recovery completes when every node has received at least one coordinator beacon within \\(T_\text{recovery}\\).

> **Certification requirement.** Field Autonomic Certification ({% term(url="#def-104", def="Field Autonomic Certification: the minimum bar for the Autonomic label. It combines the Phase 0 gate, a dependency isolation check, terminal safety state verification and a 24-hour isolation-and-chaos test. All must pass") %}Definition 104{% end %}) must include a simultaneous-partition chaos test: all nodes within a fleet segment enter OBSERVE within 1 second of each other (simulated backbone relay failure). The test passes if the coordinator seed mechanism breaks the deadlock and the fleet resumes coordinated operation within \\(T_\\text{recovery}\\) minutes, where \\(T_\\text{recovery}\\) is specified in the deployment's mission requirements. Certification fails if the fleet remains deadlocked beyond \\(T_\\text{recovery}\\). For OUTPOST (127-sensor mesh), the recommended \\(T_\\text{recovery} = 10\\) minutes *(illustrative value)*, and for RAVEN (safety-critical), \\(T_\\text{recovery} = 2\\) minutes *(illustrative value)*.

The third unresolvable failure mode is a monotonic memory leak to AES. A slow memory leak (unreleased gossip table entries, leaked event references) causes RAM to grow monotonically until the WAKEUP allocation fails and supplies the resource condition of AES (Definition 102). If the leak continues into the 204 B headroom of the AES survival check, even the AES footprint is threatened. The {% term(url="#prop-71", def="AES survival check: the 163 B emergency footprint fits in the 5% free headroom of a 4 KB MCU. The margin is 41 B") %}AES survival check{% end %} requires the OBSERVE static struct to be non-reclaimable, so the struct must be declared `static` in firmware and excluded from the heap region in the linker script. An AES whose struct lives on the software heap loses that guarantee.

*Triple-lock recovery protocol: the compound scenario of simultaneous AES entry AND HLC unavailability AND operator command attempt is a triple-lock condition in which the node cannot accept commands (Causal Barrier fail-closed), cannot adapt (EXP3-IX frozen), and cannot self-recover (AES constraints). The recovery protocol for this state has four steps. (1) The node broadcasts a TRIPLE-LOCK beacon on its last-known emergency frequency at interval {% katex() %}T_\text{beacon} = 30\,\text{s}{% end %} *(illustrative value)*. (2) The beacon includes the node's last known state and AES entry timestamp. (3) An operator or a connected fleet peer receiving the beacon may issue a cryptographically signed UNLOCK command using the node's hardware root-of-trust key, which bypasses the Causal Barrier for a single recovery window of {% katex() %}T_\text{unlock} = 120\,\text{s}{% end %} *(illustrative value)*. (4) During the unlock window, the node restores HLC from the issuing peer, exits AES if conditions allow, and resumes normal operation. If no unlock is received within {% katex() %}T_\text{unlock,max} = 4\,\text{hours}{% end %} *(illustrative value)*, the node powers down to the L0 Physical Safety Interlock posture.*

*Escalation mapping for AES-unresolvable failures. Hardware failure beyond software control triggers the L0 physical interlock ({% term(url="#def-108", def="L0 Physical Safety Interlock: hardware-enforced safety constraint that software cannot override. It is the last line of defense") %}Definition 108{% end %}), which is distinct from the software-level terminal safety state of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-53). The L0 interlock is a hardware circuit that is always active and bypasses the entire MAPE-K stack, while the software-level terminal safety state ({% term(url="", def="Terminal Safety State: operating mode a node enters when the whole autonomic framework, MAPE-K included, has failed. L0 firmware selects it from remaining energy") %}Definition 53{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-53)) is the MVS-floor outcome reached when all autonomic healing options are exhausted. No software protocol can override the L0 interlock once it fires. An adversarial attack that has compromised the trust root requires Trust-Root Anchor re-commissioning ({% term(url="", def="Trust-Root Anchor: Phase 0 attestation record signed by a hardware TPM. It anchors the trust chain") %}Definition 35{% end %} of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#def-35)), a physical intervention to re-establish Phase-0 attestation, and no autonomous recovery is possible. A triple-lock condition (AES + HLC failure + command rejection) requires the Triple-Lock Recovery Protocol above: either an operator UNLOCK command or \\(T_\text{unlock,max}\\) timeout to L0 posture.*

> **Cognitive Map**: The meta-constraint section shows that autonomic infrastructure competes with the mission it serves. The {% term(url="#prop-68", def="Autonomic overhead bound: the autonomic ceiling is total resources minus the minimum mission requirement") %}autonomic overhead bound{% end %} gives the feasibility ceiling. The budget allocation table gives the practical distribution. The zero-tax implementation shows how ultra-constrained hardware (140 byte OBSERVE struct) enables minimum viable autonomic capability when the standard stack is infeasible. Three unresolvable failure modes identify the limits of software-level remediation: power failure mid-write, simultaneous quorum deadlock and monotonic memory leak all require hardware-level or provisioning-level solutions.

> **Empirical status**: The 163 B AES footprint and 204 B free headroom are exact arithmetic for the stated MCU tier. The 5% free-headroom assumption should be verified per deployment platform, because systems with high dynamic allocation (gossip table growth) may leave less than 204 B free. Confirm the 41 B margin with a worst-case heap fragmentation test before certification.

---

## Hardware-Software Boundary as Constraint

> Software optimization has fundamental physical limits. A protocol running at 80% of Shannon capacity can gain at most 25% more throughput from any further coding or protocol tuning, and a CPU at 95% utilization with optimized algorithms needs more silicon to do more. Identifying the three hardware physics constraints (bandwidth limited by Shannon capacity, compute limited by silicon, endurance limited by battery energy) and mapping each to its optimization ceiling comes before any software optimization. Software never removes a hardware constraint. It works around it (compression, efficiency, prioritization), or the constraint is accepted as an operational limit. Secure boot and trust chains add hardware cost and complexity but are required prerequisites for trusting any software health report. OTA updates under partition require version compatibility matrices that grow with fleet diversity.

### When Software Hits Hardware Physics

Software optimization has limits. Eventually, improvement requires hardware change. Recognizing these boundaries prevents wasted optimization effort.

Radio propagation is physically bounded. The Shannon limit {% katex() %}C = B \log_2(1 + \text{SNR}){% end %} is absolute, no software can exceed channel capacity, and once a protocol reaches that ceiling the only path forward is hardware improvement (more transmit power, a better antenna). Processing speed is bounded by silicon. Clock speed, parallelism and architecture set the compute ceiling, algorithm optimization yields diminishing returns as utilization approaches 100%, and once algorithms are optimal more capability requires more hardware. Endurance is bounded by battery chemistry. Energy equals power times time, so a fixed battery means a fixed energy budget, and once power usage is minimized more endurance requires a larger battery.

**Design principle**: Know your hardware limits before optimizing software. If the system is already at 80% of Shannon limit, further protocol optimization yields diminishing returns. If CPU is 95% utilized with already-optimized algorithms, more capability requires more silicon.

### Secure Boot and Trust Chains

Hardware security is foundational. Secure boot establishes the root of trust:

**Secure boot process.** The hardware ROM contains an immutable public key, and the bootloader signature is verified against that ROM key. The bootloader then verifies the OS signature, the OS verifies application signatures, and each layer attests the layer it loaded.

Three edge challenges apply. An adversary may attempt physical access to extract keys or modify hardware, full attestation chains may be too costly for limited-resource devices, and remote attestations cannot be verified during partition isolation.

Hardware attestation sits beneath even the P0 availability level of the observability hierarchy in [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md): a heartbeat from compromised hardware proves only that something is alive. When hardware attestation fails, software health reports cannot be trusted, the node must be quarantined from the fleet, and the hardware must be flagged for physical inspection.

{% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle autonomous ground convoy in contested mountainous terrain. Active electronic warfare requires autonomous operation at every command level") %}CONVOY{% end %} example: Vehicle 7 fails hardware attestation after traversing adversary territory. The self-measurement system shows all green, but the attestation failure means the fleet cannot trust those reports. Vehicle 7 is quarantined, excluded from fleet coordination until physically verified.

### OTA Updates as Fleet Coherence Problem

Over-the-air (OTA) updates are essential for improvement but create coherence challenges:

Version coherence is the central challenge. Fleet nodes may run different software versions, and a partition during an update leaves them at inconsistent versions. Version differences can cause protocol incompatibility, and rollback may be required where not all nodes support it.

Five requirements govern the update sequencing strategy. Stage updates by rolling out to a subset of the fleet first and observing behavior before proceeding, and maintain compatibility so version N works with both N-1 and N+1. Coordinate timing by scheduling updates during high-connectivity windows. Ensure rollback capability so every update is reversible, and design for partition tolerance so the update process degrades gracefully when connectivity is lost mid-update.

Update state is reconcilable state. During partition healing, the system must detect version mismatches, apply the reconciliation protocol for pending updates, and either converge all nodes to the latest version or maintain a compatibility mode that allows mixed-version operation.

> **Cognitive Map**: The hardware-software boundary section names the three physical ceilings that software optimization cannot cross. Bandwidth is bounded by Shannon capacity, compute by silicon and endurance by battery energy density. Secure boot grounds the entire trust chain: hardware attestation failure overrides all software health reports. OTA updates under partition are a fleet coherence problem: version divergence during partition must be treated with the same CRDT-based reconciliation as state divergence. Know your hardware limits before profiling your algorithms.

---

## Formal Validation Framework

> Without formal validation gates, teams advance to higher capability phases before foundational ones are solid, which was exactly the CONVOY team's failure. "Phase gate" has to mean a specific quantitative predicate that either passes or fails, and a sign-off does not qualify. Phase gate functions are defined as conjunctions of validation predicates: {% katex() %}G_i(S) = \bigwedge_{p \in P_i} \mathbb{1}[V_p(S) \geq \theta_p]{% end %}. All predicates must pass simultaneously, so a 4-of-5 score keeps the gate closed. The {% term(url="#prop-72", def="Phase progression invariant: design rule that every prior phase gate must still pass before the next phase. A broken earlier gate sends the system back") %}phase progression invariant{% end %} requires all prior gates to remain satisfied on entry to each new phase, which builds regression testing into the design from the start. Statistical rigor requires \\(N \geq 59\\) *(theoretical bound)* clean trials for a pass/fail predicate to show a true pass probability of at least 0.95 at 95% confidence. A single 24-hour chaos run is not statistically valid certification, and teams under schedule pressure tend to lower thresholds after the fact when predicates are not defined before implementation begins.

### Phase Gate Functions

Edge architecture development follows a phase-gated structure where each phase must satisfy formal validation predicates before the system advances.

<span id="def-103"></span>
**Definition 103** (Phase Gate Function). *A {% term(url="#def-103", def="Phase Gate Function: conjunction predicate over validation conditions. It opens only when every prerequisite meets its threshold at once") %}phase gate{% end %} function {% katex() %}G_i: \mathcal{S} \rightarrow \{0, 1\}{% end %} is a conjunction predicate over validation conditions:*

{% katex(block=true) %}
G_i(S) = \bigwedge_{p \in P_i} \mathbb{1}[V_p(S) \geq \theta_p]
{% end %}

*In practice: the gate opens only when every prerequisite p in set \\(P_i\\) has measured value \\(V_p\\) meeting its threshold \\(\theta_p\\), a logical AND across all prerequisites. One unmet prerequisite, however marginal, holds the entire phase closed.*

The Phase Gate Function computes a binary gate that is 1 only when every validation predicate in phase {% katex() %}i{% end %} simultaneously meets its threshold. {% katex() %}G_i = 0{% end %} blocks all advancement, which prevents a 4-of-5 passing score from concealing a critical capability gap. Each threshold is mission-specific (e.g., detection accuracy {% katex() %}\geq 0.80{% end %} *(illustrative value)*), and an aggregate score does not count.

> {% katex() %}G_i(S) = \bigwedge_{p \in P_i} \mathbb{1}[V_p(S) \geq \theta_p]{% end %} is a logical AND over a checklist. Every predicate must individually reach its threshold, because the gate is binary. If there are 6 predicates and 5 pass, the gate is 0 (closed). This eliminates "mostly good enough" advancement: a hardware attestation predicate that fails means the node cannot be trusted, regardless of how well its detection accuracy performs. The conjunction forces complete readiness, and averaging is ruled out.

Where \\(P_i\\) is the set of validation predicates for phase \\(i\\), \\(V_p(S)\\) is the validation score for predicate \\(p\\) given state \\(S\\), and \\(\theta_p\\) is the threshold for predicate \\(p\\).

**Statistical note**: Each predicate \\(V_p(S) \geq \theta_p\\) is evaluated against observed test runs. A single pass provides one data point, which says nothing about the distribution. For pass/fail predicates ({% katex() %}V_{\mathrm{surv}}{% end %}, {% katex() %}V_{\mathrm{zero}}{% end %}, {% katex() %}V_{\mathrm{heal}}{% end %}), the one-sided 95% Clopper-Pearson lower confidence bound on the true pass probability after \\(k\\) successes in \\(N\\) trials is \\(p_L(k, N, 0.05)\\). Achieving \\(p_L(N, N, 0.05) \geq 0.95\\) requires \\(N \geq 59\\) *(theoretical bound)* trials, because with zero failures the bound is \\(0.05^{1/N}\\) and \\(0.05^{1/59} \approx 0.9505\\).

In practice, hardware-layer tests (H1 to H4) can be run on production samples. System-level gates (C1 to C7) meet the statistical requirement through combined simulation and hardware runs, with the trial count tracked in the certification evidence package. A single 24-hour chaos run satisfies C1 to C7 as an integration check, and it becomes a statistically valid certification only when replicated \\(N \geq 59\\) *(theoretical bound)* times or complemented by model checking for the correctness predicates ({% katex() %}V_{\mathrm{merge}}{% end %}, {% katex() %}V_{\mathrm{reconcile}}{% end %}).

**Compute Profile:** CPU: {% katex() %}O(|P_i|){% end %} per gate evaluation: one threshold comparison per predicate in {% katex() %}P_i{% end %}, with short-circuit on first failure. Memory: {% katex() %}O(|P_i|){% end %} for one measurement value per predicate. The binding cost is collecting the validation measurements {% katex() %}V_p(S){% end %}, and the conjunction itself is cheap.

> **Analogy:** A quality control checkpoint on an assembly line: the gate stamps PASS and lets the part advance, or stamps HOLD and routes it back. No partial passes.

**Logic:** The gate is a logical AND over all validation predicates. A single unmet predicate closes the gate however many others pass.

### Compute-Time Constraint on Phase Progression

A worked budget for an ARM Cortex-A53 class processor gives a concrete bound on phase progression. The earlier posts give the compute profiles of these stages in big-O form, and the millisecond costs below are illustrative working values for that processor class. The full autonomic pipeline (MAPE-K loop, EXP3-IX decision, CRDT merge, and phase gate evaluation) runs in sequence within each scheduling window. At 100 Hz *(illustrative value)* sensor rate with a 10 ms *(illustrative value)* scheduling budget:

<div class="illustrative">

| Pipeline stage | Typical cost | Stage defined in |
| :--- | :--- | :--- |
| MAPE-K Monitor + Analyze | ~1.5 ms | Definition 36, [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-36) |
| EXP3-IX arm selection + update | ~0.02 ms | Definition 81, [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-81) |
| CRDT merge (500-entry delta) | ~0.46 ms | Definition 58, [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-58) |
| Phase gate evaluation | ~0.005 ms | Definition 103, this post |
| **Total** | **~2.0 ms** | |

</div>

The 2 ms nominal case leaves 8 ms of margin. If the CRDT delta grows beyond 5,000 entries *(illustrative value)* ({% katex() %}|\Delta| > 5{,}000{% end %}), the merge cost alone reaches ~4.6 ms *(illustrative value)*, and when concurrent healing actions drive the MAPE-K Analyze phase to process 50+ *(illustrative value)* sensor streams simultaneously, the total pipeline can approach or exceed 8 ms *(illustrative value)*. When the full MAPE-K + EXP3-IX + CRDT pipeline exceeds 8 ms *(illustrative value)* per cycle, phase progression stalls: the phase gate function ({% term(url="#def-103", def="Phase Gate Function: conjunction predicate over validation conditions. It opens only when every prerequisite meets its threshold at once") %}Definition 103{% end %}) cannot be evaluated within the scheduling window because the pipeline has not yet produced the validation measurements \\(V_p(S)\\) required for the conjunction predicate. No predicate failed, and the gate stays closed because the predicate was never computed. Operationally this equals a gate failure and must be recorded as one in the certification evidence package.

**Mitigation:** Cap the CRDT merge at 2,000 delta entries *(illustrative value)* per MAPE-K tick by deferring lower-priority delta entries to the next gossip window ({% term(url="", def="Delta-Sync Protocol: gossip protocol that sends only state deltas. It cuts sync bandwidth") %}Definition 70{% end %} Phase 3 chunking, [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-70)). At 2,000 entries the merge cost scales linearly to ~1.8 ms *(illustrative value)* (four times the 500-entry cost), which keeps the total pipeline at ~3.4 ms *(illustrative value)* and leaves ~6.6 ms *(illustrative value)* of the 10 ms window free, well clear of the 8 ms stall point.

**Permanent-failure resolution paths.** When a Phase Gate predicate is structurally unachievable (hardware fault, supply-chain compromise, or irreconcilable power-budget constraint) four resolution paths are available in order of preference. A system that cannot achieve Phase 0 (\\(G_0\\) permanently fails) enters the Terminal Safety State ({% term(url="", def="Terminal Safety State: operating mode a node enters when the whole autonomic framework, MAPE-K included, has failed. L0 firmware selects it from remaining energy") %}Definition 53{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-53)) and awaits physical inspection. There is no defined operational mode below Phase 0.

The first path is capability-level downgrade, the nominal path for sensor hardware faults. The system operates at the highest Phase N whose gate \\(G_N\\) is achievable, Phase N+1 capability is explicitly disabled and documented in the deployment record, and the system remains operational at reduced capability.

The second path is a documented operating restriction. The system is certified for deployment with Phase N+1 capability formally restricted, the restriction is recorded in the Field Autonomic Certification (see {% term(url="#def-104", def="Field Autonomic Certification: the minimum bar for the Autonomic label. It combines the Phase 0 gate, a dependency isolation check, terminal safety state verification and a 24-hour isolation-and-chaos test. All must pass") %}Definition 104{% end %}) as a named exception, which is distinct from a failure, and the exception expires when the hardware defect is remediated.

The third path is a re-certification trigger: after any hardware change (sensor replacement, firmware re-flash, physical re-wiring) the system re-enters the certification sequence from Phase 0. When the change is scoped to a subsystem whose predicates were already passing, re-certification skips the full 24-hour isolation test, and only the affected gate predicates are re-evaluated.

The fourth path applies to hardware-limited systems (orphan): when no relaxation, re-allocation, or demotion can bring the system into compliance (typically because a hardware constraint is physically binding), the affected capability class is marked permanently out-of-scope. A Partial Certification is issued: "Certified for Gate \\(k-1\\) with Gate \\(k\\) capability class \\([X]\\) explicitly excluded." Operators must provide manual intervention for all events in the excluded class. Example: {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %} mesh hardware cannot achieve healing success rate \\(> 50\\%\\) for power-failure events, so Gate 3 is certified with "power-failure healing" excluded and all power-failure responses are operator-escalated.

<span id="prop-72"></span>
**Phase progression invariant (design rule).** The system can only enter phase \\(i+1\\) if all prior gates remain valid:

*Advancing {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} to anti-fragile learning requires every earlier gate (hardware trust, survival, self-measurement, healing, fleet coherence) to still be green. A Phase 3 code change that silently breaks a Phase 1 healing predicate sends the system back to Phase 1.*

{% katex(block=true) %}
\text{enter}(i+1) \Rightarrow \bigwedge_{j=0}^{i} G_j(S) = 1
{% end %}

The rule holds by construction of the gate sequence, so it is a design rule and carries no proof. It requires all prior phase gates {% katex() %}G_0{% end %} through {% katex() %}G_i{% end %} to remain satisfied on entry to each new phase. Any {% katex() %}G_j = 0{% end %} for {% katex() %}j \leq i{% end %} requires regression to phase {% katex() %}j{% end %} before proceeding, with no exception path. Silent gate regression, where a current-phase change breaks an earlier hardware trust or isolation requirement, slips past manual re-verification under schedule pressure, and prior gate checks that are not automated in CI tend to be skipped.

> {% katex() %}\bigwedge_{j=0}^{i} G_j(S) = 1{% end %} means every prior phase gate must still be green before the system can enter a new phase. The system cannot skip phases or revert to an earlier phase mid-mission without re-certifying. If a Phase 3 code change breaks a Phase 1 healing predicate, the system must regress to Phase 1 validation before any Phase 3 capability can be re-enabled, with no exception path and no "grandfather clause."

This creates a regression invariant: any change that invalidates an earlier gate \\(G_j\\) for \\(j < i\\) requires regression to phase \\(j\\) before proceeding.

**Capability Retention and Structural Regression**

Once a phase gate \\(G_i\\) passes, the associated capability tier is operationally retained for as long as the underlying system state remains structurally sound. Retention is conditional. A gate predicate that fails while the system is connected and resource-adequate signals genuine structural regression, which differs from a predicate failure caused by external environment changes.

A gate predicate failure is classified as **external** if \\(T_\\text{acc}(t) > 0\\) at the time of failure, meaning the node is under active partition. External failures do not count toward the regression counter. A failure is classified as **structural** if \\(T_\\text{acc}(t) = 0\\), meaning the node is connected and resource-adequate, yet the gate still fails.

If the structural failure count for gate \\(G_j\\) reaches 2 *(illustrative value)* within any rolling 24-hour *(illustrative value)* window, the system enters the {% term(url="@/blog/2026-01-29/index.md#def-53", def="Terminal Safety State: operating mode a node enters when the whole autonomic framework, MAPE-K included, has failed. L0 firmware selects it from remaining energy") %}Terminal Safety State{% end %}.

> A drone that loses its gossip network during confirmed jamming is responding correctly to the environment. A drone that loses gossip while connected to ground infrastructure has a real internal fault. Only the second case advances the regression counter.

**Phase gates and the judgment horizon operate at different timescales.** Phase gates ({% term(url="#def-103", def="Phase Gate Function: predicate that must be true before a capability level transition. It prevents premature escalation") %}Definition 103{% end %}, {% term(url="#prop-72", def="Phase progression invariant: design rule that every prior phase gate must still pass before the next phase. A broken earlier gate sends the system back") %}phase progression invariant{% end %}) are *static deployment-time* predicates. They answer "is this system ready to run the next capability layer?" and are evaluated once per phase transition. The {% term(url="@/blog/2026-02-12/index.md#def-91", def="Decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. Past any threshold a human decides") %}judgment horizon{% end %} ({% term(url="", def="Judgment Horizon: decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. A decision past any threshold goes to a human") %}Definition 91{% end %}, [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-91)) is a *dynamic runtime* predicate. It answers "should the running system escalate this specific decision to a human?" and is evaluated on every decision event. The relationship is sequential: passing gate \\(G_4\\) certifies the system to make anti-fragile decisions autonomously up to the judgment horizon, and the certified system then enforces the horizon at runtime. A system that passes all six phase gates (\\(G_0\\) to \\(G_5\\)) must still escalate decisions above the judgment horizon. Certification expands the automatable decision space and leaves the escalation boundary in place.

**Connection to Formal Methods**

The {% term(url="#def-103", def="Phase Gate Function: conjunction predicate over validation conditions. It opens only when every prerequisite meets its threshold at once") %}phase gate{% end %} framework translates directly to formal verification tools:

In TLA+, phase gates become safety invariants: the conjunction {% katex() %}\bigwedge_{j=0}^{i} G_j(S){% end %} is a state predicate that model checking verifies holds across all reachable states. TLA+ temporal logic uses \\(\Box P\\) to mean 'P always holds' and \\(\Diamond P\\) to mean 'P eventually holds', and it expresses next-state conditions through primed variables in actions. The formula {% katex() %}\Box\bigl(\text{phase} > j \Rightarrow G_j\bigr) \land \Box\bigl(\neg G_j \Rightarrow \Diamond G_j\bigr){% end %} captures the progression invariant: the system never runs above a phase whose gate is broken, and a broken gate is eventually repaired. In Alloy, the {% term(url="#def-93", def="Dependency graph of capabilities. An edge from A to B means A is substantially solved before B becomes binding. Valid sequences are its topological orders") %}prerequisite graph{% end %} ({% term(url="#def-93", def="Prerequisite Graph: DAG of capability dependencies. An edge from A to B means A is validated before B is activated") %}Definition 93{% end %}) maps to relational modeling, and bounded model checking can verify that no valid development sequence violates phase dependencies and finds counterexamples if the constraint graph contains hidden cycles. Property-based testing tools such as QuickCheck and Hypothesis generate random system states and verify {% term(url="#def-103", def="Phase Gate Function: conjunction predicate over validation conditions. It opens only when every prerequisite meets its threshold at once") %}phase gate{% end %} predicates hold, providing confidence without exhaustive enumeration.

For {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %}, a TLA+ model specifying connectivity transitions, healing actions and {% term(url="#def-103", def="Phase Gate Function: conjunction predicate over validation conditions. It opens only when every prerequisite meets its threshold at once") %}phase gate{% end %}s would run to roughly 500 lines *(illustrative value)*. No model-checking result is reported here. Explicit-state checking of such a model is practical only for small fleets and bounded partition durations, so a claim for the full 47-drone fleet needs a symmetry or abstraction argument on top.

> **Empirical status**: The "2-failure in 24 hours" threshold for {% term(url="@/blog/2026-01-29/index.md#def-53", def="Terminal Safety State: operating mode a node enters when the whole autonomic framework, MAPE-K included, has failed. L0 firmware selects it from remaining energy") %}Terminal Safety State{% end %} entry is a conservative default. The appropriate oscillation tolerance depends on the observed transient-fault frequency of a given hardware platform. Deployments with noisy sensors or marginal power supplies may need a wider window (48–72 hours *(illustrative value)*) to distinguish genuine instability from environmental transients, and the threshold should be set from at least 30 *(illustrative value)* baseline-operation hours of gate-predicate pass/fail telemetry.

The invariant requires that all prior gate conditions remain testable as new capabilities are added. A prior gate predicate that cannot be re-evaluated in production, because the L0 isolation test cannot run without taking the deployed system offline, becomes unverifiable without ever failing. A Phase 3 system may then appear Phase 3-compliant while its Phase 0 foundation has drifted out of compliance. No alarm fires, because the invariant detects failing predicates and has no mechanism for untestable ones.

**TLA+ variable mapping** (formal model to Core State Variables): The following correspondence ensures TLA+ specifications are direct translations of the architectural prose: each model variable is grounded in the formally defined state space.

| TLA+ Variable | Architectural Symbol | Definition |
| :--- | :--- | :--- |
| `Xi_t` | \\(\Xi(t)\\) | Operating regime: Connected, Degraded, Intermittent, Denied (Definition 12 of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-12)) |
| `tau_transport` | \\(\tau\\) | Transport / feedback delay (see notation disambiguation for subscript conventions) |
| `R_t` | \\(R(t)\\) | Normalized resource availability: Definition 130 (Resource State, this article) |
| `C_t` | \\(C(t)\\) | Link quality \\([0,1]\\): Core State Variables |
| `L_t` | \\(\mathcal{L}(t)\\) | Capability level L0 to L4: Core State Variables |
| `D_t` | \\(D(\Sigma_A, \Sigma_B)\\) | State divergence \\([0,1]\\): Definition 57 of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-57) |
| `H_t` | \\(H(t)\\) | Health vector: Core State Variables |

### Phase 0: Foundation Layer

The foundation layer establishes hardware trust as the root of all subsequent guarantees.

{% katex(block=true) %}
\begin{aligned}
V_{\text{attest}}(S) &= \mathbb{1}[\text{SecureBoot}(h) \land \text{ChainValid}(h) \land \neg\text{Tamper}(h)] \\
V_{\text{surv}}(S) &= \mathbb{1}[\forall t \in [0, \tau_{\text{surv}}]: \text{Alive}(n, t)] \\
V_{\text{budget}}(S) &= \mathbb{1}[\forall r \in \mathcal{R}: U_r(S) \leq B_r] \\
V_{\text{safe}}(S) &= \mathbb{1}[\text{CriticalFailure}(t) \Rightarrow S(t + \epsilon) \in \mathcal{S}_{\text{safe}}]
\end{aligned}
{% end %}

Typical survival duration thresholds: {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} 24 hours *(illustrative value)*, {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle autonomous ground convoy in contested mountainous terrain. Active electronic warfare requires autonomous operation at every command level") %}CONVOY{% end %} 72 hours *(illustrative value)*, {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %} 30 days *(illustrative value)*.

The survival duration test ({% katex() %}V_{\text{surv}}{% end %}) confirms the node stays alive under partition. A stricter predicate, {% katex() %}V_{\text{zero}}{% end %}, confirms it stays alive under **complete radio silence** (no \\(T_s\\) transmissions permitted) for the full mission-critical window. This distinguishes partition survival (where the node may attempt transmissions that fail) from zero-backhaul operation (where the radio is deliberately off or physically destroyed).

{% katex(block=true) %}
V_{\text{zero}}(S) = \mathbb{1}\!\left[B_b(t) = 0,\; \forall t \in [0,\,\tau_0] \;\Rightarrow\; \text{Alive}(n,\,\tau_0) \;\land\; U_E(S) \leq B_E\right]
{% end %}

where {% katex() %}\tau_0 = 72\,\text{h}{% end %} is the zero-backhaul duration, \\(B_b(t) = 0\\) enforces no radio transmission, \\(U_E(S)\\) is energy consumed over \\([0, \tau_0]\\), and {% katex() %}B_E = E_{\text{battery}} - E_{\text{reserve}}{% end %} is the usable energy budget.

**Why \\(\tau_0 = 72\\,\text{h}\\)**: This matches {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle autonomous ground convoy in contested mountainous terrain. Active electronic warfare requires autonomous operation at every command level") %}CONVOY{% end %}'s worst-case terrain crossing window of 72 hours *(illustrative value)*. {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} uses 24 hours *(illustrative value)* and {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %} uses 30 days *(illustrative value)*. The predicate threshold scales with the target system, and 72 hours serves here as the reference tactical stress duration *(illustrative value)*.

The zero-backhaul test validates four properties. First, the energy budget: the node's baseline draw (compute, sensors, {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute with a shared Knowledge base. The four-phase autonomic control loop behind self-healing") %}MAPE-K{% end %} loop) does not exhaust the battery before \\(\tau_0\\). Because \\(T_s = 0\\) (no radio energy spent), this isolates the pure compute-plus-sensors energy envelope. Second, local {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute with a shared Knowledge base. The four-phase autonomic control loop behind self-healing") %}MAPE-K{% end %} correctness: all healing decisions execute using only local state with no coordination messages, remote health reports, or gossiped vectors. Third, state preservation: the node accumulates divergence \\(D(t)\\) over \\(\tau_0\\) but does not corrupt its local state, so reconciliation remains possible when \\(B_b\\) recovers. Fourth, ingress filter correctness: the \\(\Pi\\) filter ({% term(url="", def="Bandwidth-Asymmetry Ingress Filter: transmits a metric only when it is critical, too old, or changed beyond a threshold. The threshold scales with bandwidth asymmetry") %}Definition 25{% end %} of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#def-25)) operates at \\(\beta = 0\\) (all non-critical telemetry is suppressed), confirming the filter does not deadlock the {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute with a shared Knowledge base. The four-phase autonomic control loop behind self-healing") %}MAPE-K{% end %} loop by starving it of P0 metrics.

**{% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle autonomous ground convoy in contested mountainous terrain. Active electronic warfare requires autonomous operation at every command level") %}CONVOY{% end %} scenario**: Vehicle 7 enters a 3 km canyon with no line-of-sight radio propagation. The radio transceiver is powered down (zero \\(T_s\\) cost). Over 72 hours, the vehicle continues route execution, logs all autonomous decisions, maintains local health monitoring via {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute with a shared Knowledge base. The four-phase autonomic control loop behind self-healing") %}MAPE-K{% end %}, and stores diverged state in its {% term(url="@/blog/2026-02-05/index.md#def-58", def="Conflict-free Replicated Data Type. Concurrent updates merge deterministically without coordination. Replicas that received the same updates converge") %}CRDT{% end %} buffers. On canyon exit, it reconnects and reconciles. Phase 0 requires demonstrating this entire sequence before any coordination protocol is integrated.

**Phase 0 gate**: {% katex() %}G_0(S) = V_{\text{attest}} \land V_{\text{surv}} \land V_{\text{budget}} \land V_{\text{safe}} \land V_{\text{zero}} \land V_{\text{calib}}{% end %}

**{% katex() %}V_{\text{calib}}{% end %}: sensor calibration attestation**: {% katex() %}V_{\text{attest}}{% end %} verifies firmware integrity (the node runs what it was programmed to run) but does not verify that its sensors report truthful physical values. A node with valid secure boot attestation but a miscalibrated temperature sensor that reads \\(+15^\circ\text{C}\\) high passes all cryptographic checks while injecting systematically false data into the fleet's shared state. It is {% term(url="@/blog/2026-01-22/index.md#def-27", def="Node that deviates arbitrarily from the protocol. It may send false data, drop messages or collude to corrupt shared state") %}Byzantine{% end %}-equivalent in effect without being {% term(url="@/blog/2026-01-22/index.md#def-27", def="Node that deviates arbitrarily from the protocol. It may send false data, drop messages or collude to corrupt shared state") %}Byzantine{% end %} in the fault-model sense (the firmware is correct and only the sensor hardware is wrong).

{% katex() %}V_{\text{calib}}{% end %} adds the requirement that all physical sensors have been calibrated against a known reference within the calibration interval {% katex() %}T_{\text{cal}}{% end %}:

{% katex(block=true) %}
V_{\text{calib}}(S) = \mathbb{1}[\forall s \in \mathcal{S}_{\text{sensors}}: |v_s^{\text{measured}} - v_s^{\text{reference}}| \leq \delta_s \land t_{\text{now}} - t_{\text{last\_cal}}(s) \leq T_{\text{cal}}]
{% end %}

where \\(\delta_s\\) is the per-sensor accuracy specification and {% katex() %}T_{\text{cal}}{% end %} is the manufacturer-specified or mission-specified recalibration interval.

Calibration procedure at Phase 0: expose each sensor to a known reference stimulus (laboratory or field reference standard), record deviation, and cryptographically sign the calibration record with the node's device key. The signed calibration record is included in the attestation evidence package. For {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %}: MEMS IMUs recalibrated before each flight ({% katex() %}T_{\text{cal}} = 1{% end %} flight *(illustrative value)*), and LIDAR returns factory-calibrated ({% katex() %}T_{\text{cal}} = 90{% end %} days *(illustrative value)*).

Nodes that fail {% katex() %}V_{\text{calib}}{% end %} are excluded from Phase 0 and may not participate in {% term(url="@/blog/2026-01-22/index.md#def-24", def="Epidemic dissemination protocol in which each node contacts random neighbors to propagate state. Convergence time grows with the logarithm of fleet size") %}gossip{% end %} or peer validation until recalibrated, because an uncalibrated sensor propagates systematic error through the fleet's {% term(url="@/blog/2026-01-22/index.md#def-27", def="Node that deviates arbitrarily from the protocol. It may send false data, drop messages or collude to corrupt shared state") %}Byzantine{% end %}-tolerance mechanism whatever trust weight it carries in the trust-weighted aggregation of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#prop-15).

### Phase 1: Local Autonomy Layer

Phase 1 validates individual node autonomy: self-measurement and self-healing without external coordination.

{% katex(block=true) %}
\begin{aligned}
V_{\text{obs}}(S) &= \mathbb{1}[\forall m \in \mathcal{M}_{P \leq 2}: \text{Collected}(m, S)] \\
V_{\text{detect}}(S) &= \mathbb{1}\left[\frac{\text{TP} + \text{TN}}{\text{Total}} \geq \theta_{\text{detect}}\right] \\
V_{\text{heal}}(S) &= \mathbb{1}[\forall f \in \mathcal{F}: \exists h \in \mathcal{H}: \text{Recovers}(h, f)] \\
V_{\text{part}}(S) &= \mathbb{1}[\text{Isolate}(n, \tau_{\text{part}}) \land \text{InjectFaults}(\mathcal{F}) \Rightarrow \text{Alive}(n)]
\end{aligned}
{% end %}

Typical thresholds for tactical systems: overall accuracy {% katex() %}\theta_{\text{detect}} \geq 0.80{% end %} *(illustrative value)*, false negative rate \\(< 0.05\\) *(illustrative value)* (catch \\(>95\\%\\) of anomalies), false positive rate \\(< 0.20\\) *(illustrative value)* (tolerate some false alarms to maintain throughput). Overall accuracy alone is insufficient, because a class-imbalanced system can achieve \\(0.90\\) accuracy while missing half of all anomalies.

**Phase 1 gate**: {% katex() %}G_1(S) = G_0(S) \land V_{\text{obs}} \land V_{\text{detect}} \land V_{\text{heal}} \land V_{\text{part}}{% end %}

### Phase 2: Local Coordination Layer

Phase 2 validates cluster-level coordination: local groups of nodes operating coherently.

{% katex(block=true) %}
\begin{aligned}
V_{\text{form}}(S) &= \mathbb{1}[\text{Connectivity}(\mathcal{N}) \Rightarrow \text{ClusterFormed}(\mathcal{N}, \tau_{\text{form}})] \\
V_{\text{gossip}}(S) &= \mathbb{1}[\forall n_i, n_j \in \mathcal{C}: |H_{n_i}(n_j) - H_{\text{true}}(n_j)| < \epsilon_H] \\
V_{\text{auth}}(S) &= \mathbb{1}[\forall d \in \mathcal{D}: \text{AuthLevel}(d) \in \{\mathcal{Q}_0, \mathcal{Q}_1, \mathcal{Q}_2\}] \\
V_{\text{merge}}(S) &= \mathbb{1}[\text{Partition}(\mathcal{C}) \land \text{Reconnect} \Rightarrow \text{Coherent}(\mathcal{C})]
\end{aligned}
{% end %}

Typical formation convergence threshold (authority tiers \\(\mathcal{Q}_j\\) as in Definition 68 of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-68)): {% katex() %}\tau_{\text{form}} = 30\text{s}{% end %} *(illustrative value)* for tactical clusters.

**Phase 2 gate**: {% katex() %}G_2(S) = G_1(S) \land V_{\text{form}} \land V_{\text{gossip}} \land V_{\text{auth}} \land V_{\text{merge}}{% end %}

### Phase 3: Fleet Coherence Layer

Phase 3 validates fleet-wide state reconciliation and hierarchical authority {{ cite(ref="9", title="Shapiro et al. (2011). Conflict-Free Replicated Data Types") }}.

{% katex(block=true) %}
\begin{aligned}
V_{\text{reconcile}}(S) &= \mathbb{1}[\text{Reconnect}(\mathcal{F}) \Rightarrow \text{StateConverged}(\mathcal{F}, \tau_{\text{reconcile}})] \\
V_{\text{crdt}}(S) &= \mathbb{1}[\forall s \in \mathcal{S}_{\text{shared}}: \sqcup_s \text{ is commutative, associative, idempotent}] \\
V_{\text{hier}}(S) &= \mathbb{1}[\forall d \in \mathcal{D}: \text{AuthLevel}(d) \in \{\mathcal{Q}_0, \mathcal{Q}_1, \mathcal{Q}_2, \mathcal{Q}_3\}] \\
V_{\text{conflict}}(S) &= \mathbb{1}[\forall (s_1, s_2): s_1 \neq s_2 \Rightarrow \text{resolve}(s_1, s_2) \text{ is deterministic}]
\end{aligned}
{% end %}

Extended partition recovery predicate validates fleet reconvergence after 24-hour partition: {% katex() %}V_{\text{reconverge}}(S) = \mathbb{1}[\text{PartitionDuration} \geq 24\text{h} \Rightarrow \text{StateConverged}(\mathcal{F}, \tau_{\text{reconcile}})]{% end %} where {% katex() %}\text{StateConverged}{% end %} means all nodes agree on shared {% term(url="@/blog/2026-02-05/index.md#def-58", def="Conflict-free Replicated Data Type. Concurrent updates merge deterministically without coordination. Replicas that received the same updates converge") %}CRDT{% end %} state within reconciliation window {% katex() %}\tau_{\text{reconcile}}{% end %}.

**Phase 3 gate**: {% katex() %}G_3(S) = G_2(S) \land V_{\text{reconcile}} \land V_{\text{crdt}} \land V_{\text{hier}} \land V_{\text{conflict}}{% end %}

### Phase 4: Optimization Layer

Phase 4 validates adaptive learning and the {% term(url="@/blog/2026-02-12/index.md#def-91", def="Decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. Past any threshold a human decides") %}judgment horizon{% end %} boundary.

{% katex(block=true) %}
\begin{aligned}
V_{\text{prop}}(S) &= \mathbb{1}[\text{Update}(\theta, n_i) \Rightarrow \forall n_j: |\theta_{n_j} - \theta| < \epsilon_\theta \text{ eventually}] \\
V_{\text{adapt}}(S) &= \mathbb{1}[\frac{\partial \theta}{\partial t} = f(\text{Performance}(\theta, S))] \\
V_{\text{learn}}(S) &= \mathbb{1}[\mathbb{E}[\text{Performance}(t + \Delta t)] > \mathbb{E}[\text{Performance}(t)]] \\
V_{\text{override}}(S) &= \mathbb{1}[\forall d \in \mathcal{D}_{\text{auto}}: \text{Override}(d) \text{ accessible}] \\
V_{\text{horizon}}(S) &= \mathbb{1}[\forall d \in \mathcal{D}_{\text{human}}: \neg\text{Automated}(d)] \\
V_{\text{SA}}(S) &= \mathbb{1}[\text{HandoverLead}(S) \geq \tau_{SA}] \\
V_{\text{trust}}(S) &= \mathbb{1}[\mathcal{T}\text{-model active} \land \eta_{\text{loss}} > \eta_{\text{gain}}]
\end{aligned}
{% end %}

**Phase 4 gate**: {% katex() %}G_4(S) = G_3(S) \land V_{\text{prop}} \land V_{\text{adapt}} \land V_{\text{learn}} \land V_{\text{override}} \land V_{\text{horizon}} \land V_{\text{SA}} \land V_{\text{trust}}{% end %}

where {% katex() %}V_{\text{SA}}{% end %} verifies handover is triggered at least {% katex() %}\tau_{SA}{% end %} seconds before the predicted failure boundary ({% term(url="#prop-74", def="Predictive handover criterion: a design rule. Handover starts when autonomy confidence falls to a trigger above the failure floor. The margin is the confidence lost during the operator's recovery of situational awareness") %}predictive handover criterion{% end %}), and {% katex() %}V_{\text{trust}}{% end %} verifies the asymmetric trust model ({% term(url="#def-105", def="Asymmetric Trust Dynamics: operator trust falls by a large fraction after each failure. It climbs back slowly after each success") %}Definition 105{% end %}) is implemented with {% katex() %}\eta_{\text{loss}} \gg \eta_{\text{gain}}{% end %}.

### Phase 5: Integration Layer

Phase 5 validates complete system operation across all connectivity states.

{% katex(block=true) %}
\begin{aligned}
V_{L4}(S) &= \mathbb{1}[C(t) > 0.8 \Rightarrow \text{Capability}(S) = L_4] \\
V_{\text{degrade}}(S) &= \mathbb{1}[\text{Stress}(S) \Rightarrow \text{Capability}(S) \downarrow \text{ monotonically}] \\
V_{\text{cycle}}(S) &= \mathbb{1}[\text{Connected} \rightarrow \text{Denied} \rightarrow \text{Connected} \Rightarrow \text{Coherent}(\mathcal{F})] \\
V_{\text{adv}}(S) &= \mathbb{1}[\text{RedTeam}(\mathcal{F}) \Rightarrow \neg\text{Compromised}(\mathcal{F})] \\
V_{\text{antifragile}}(S) &= \mathbb{1}[\text{PostStress}(P) > \text{PreStress}(P)]
\end{aligned}
{% end %}

**Phase 5 gate**: {% katex() %}G_5(S) = G_4(S) \land V_{L4} \land V_{\text{degrade}} \land V_{\text{cycle}} \land V_{\text{adv}} \land V_{\text{antifragile}} \land V_{\text{SOE}} \land V_{\text{causal}} \land V_{\text{L0phys}}{% end %}

*Phase 5 gate predicate set \\(P_5\\): every predicate of \\(G_4\\) (the 25 cumulative predicates of Phases 0 to 4) together with {% katex() %}\{V_{L4}, V_\text{degrade}, V_\text{cycle}, V_\text{adv}, V_\text{antifragile}, V_\text{SOE}, V_\text{causal}, V_\text{L0phys}\}{% end %}, 33 predicates in all. Here \\(V_\text{SOE}\\) is the Safe Operating Envelope validator from [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md) (all three SOE axes within bounds), and \\(V_\text{causal}\\) is the Causal Barrier integrity check ({% term(url="#def-106", def="Causal Barrier: a human command is accepted only when the operator's Merkle root matches the fleet's root, allowing for propagation delay. Stale commands are rejected") %}Definition 106{% end %}: HLC valid, Merkle root consistent, no pending audit flags). Every predicate in \\(P_5\\) must simultaneously satisfy \\(V_p(S) \geq \theta_p\\) for Phase 5 to be achieved.*

> **Anti-fragility gate predicate**: {% katex() %}P_{\text{AF}}(S): \mathbb{A}(S, \sigma_{\text{test}}) \geq \mathbb{A}_{\min}{% end %} where {% katex() %}\mathbb{A} = (P_1 - P_0)/\sigma{% end %} is the anti-fragility coefficient ({% term(url="", def="Anti-Fragility: system property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters") %}Definition 79{% end %} in [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-79)), \\(\\sigma_{\\text{test}}\\) is the stress level from the certification stress-injection protocol, and {% katex() %}\mathbb{A}_{\min} = 0.05{% end %} *(illustrative value)* improvement per standard deviation of induced stress. **Measurement method**: inject controlled stress (connectivity throttling, packet loss, power reduction) at three levels {% katex() %}\sigma \in \{\sigma_{\text{low}}, \sigma_{\text{med}}, \sigma_{\text{high}}\}{% end %}, then fit the {% katex() %}\mathbb{A}{% end %} coefficient from performance measured at each level. A system that degrades monotonically under stress has {% katex() %}\mathbb{A} < 0{% end %} and cannot pass this gate regardless of other metrics. **RAVEN target**: {% katex() %}\mathbb{A} \geq 0.08{% end %} *(illustrative value)* at \\(\\sigma_{\\text{med}} = 0.3\\) *(illustrative value)* (30% connectivity denial).

where {% katex() %}V_{\text{SOE}}(S){% end %} is the Safe Operating Envelope validity predicate: parameter vector {% katex() %}\theta \in [\theta_{\min}, \theta_{\max}]{% end %} and basin occupancy \\(\geq 0.95\\) *(illustrative value)* over the most recent learning window. See the Safe Operating Envelope of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-soe).

{% katex() %}V_{\text{causal}}(S) = \mathbb{1}[\text{CausalBarrier active: all human commands gated by Merkle root validation}]{% end %}, as in {% term(url="#def-106", def="Causal Barrier: a human command is accepted only when the operator's Merkle root matches the fleet's root, allowing for propagation delay. Stale commands are rejected") %}Definition 106{% end %}. {% katex() %}V_{\text{L0phys}}(S) = \mathbb{1}[\text{L0 Physical Interlock wired, tested, unreachable from software}]{% end %}, as in {% term(url="#def-108", def="L0 Physical Safety Interlock: hardware-enforced safety constraint that software cannot override. It is the last line of defense") %}Definition 108{% end %}.

**Red team gate integration**: A failed red team exercise ({% katex() %}V_{\text{adv}} = 0{% end %}) triggers re-evaluation of the preceding gate: if jamming breaks {% term(url="@/blog/2026-01-22/index.md#def-24", def="Epidemic dissemination protocol in which each node contacts random neighbors to propagate state. Convergence time grows with the logarithm of fleet size") %}gossip{% end %} coherence, the Phase 2 gate ({% katex() %}V_{\text{gossip}}{% end %}) is re-validated before re-attempting Phase 5.

### Validation Methodology

Different predicate types require different validation approaches:

{% mermaid() %}
graph TD
    A["Define Predicates<br/>(validation conditions)"] --> B{"Predicate<br/>Type?"}
    B -->|"Finite State"| C["Model Checking<br/>(exhaustive verification)"]
    B -->|"Probabilistic"| D["Statistical Testing<br/>(confidence intervals)"]
    B -->|"Recovery"| E["Chaos Engineering<br/>(inject failures)"]
    C --> F["Gate Decision<br/>(all predicates)"]
    D --> F
    E --> F
    F --> G{"Gate<br/>Passed?"}
    G -->|"Yes"| H["Proceed to Next Phase"]
    G -->|"No"| I["Address Failures<br/>(fix and retest)"]
    I --> A

    style B fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style F fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style H fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style I fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

**Model checking** validates finite-state predicates (authority tiers, state machines) through exhaustive state space exploration:

{% katex(block=true) %}
\text{ModelCheck}(\mathcal{M}, \phi) = \begin{cases}
\text{True} & \text{if } \mathcal{M} \models \phi \\
\text{Counterexample} & \text{otherwise}
\end{cases}
{% end %}

**Statistical testing** validates probabilistic predicates (detection accuracy) through a one-sided lower confidence bound, which must clear the threshold:

{% katex(block=true) %}
\text{Test}(V_p, n, \alpha) = \mathbb{1}\left[\hat{V}_p - z_{\alpha}\sqrt{\frac{\hat{V}_p(1-\hat{V}_p)}{n}} \geq \theta_p\right]
{% end %}

**Chaos engineering** validates healing predicates through systematic fault injection with coverage tracking {{ cite(ref="11", title="Basiri et al. (2016). Chaos Engineering") }}: {% katex() %}\text{Coverage} = |\mathcal{F}_{\text{tested}}| / |\mathcal{F}|{% end %}.

**Coverage targets:** Model checking should explore at least 80% *(illustrative value)* of reachable states for small state spaces, or verify key invariants via bounded model checking for large ones. Statistical testing requires {% katex() %}n \geq 30/\Delta_p{% end %} *(illustrative value)* samples per gate predicate, where \\(\Delta_p\\) is the minimum meaningful effect size. Chaos coverage should target at least 80% *(illustrative value)* of known failure modes listed in the threat model.

### Gate Revision Triggers

The validation framework adapts to changing conditions. Formal triggers for re-evaluation:

A mission change triggers gate redefinition ({% katex() %}\Delta\mathcal{M}_{\text{mission}} \Rightarrow \text{ReDefine}(\{P_i\}){% end %}), and threat evolution triggers threshold re-prioritization ({% katex() %}\Delta\mathcal{T}_{\text{adversary}} \Rightarrow \text{RePrioritize}(\{\theta_p\}){% end %}). A hardware resource change triggers budget reallocation ({% katex() %}\Delta\mathcal{R}_{\text{hardware}} \Rightarrow \text{ReAllocate}(\{B_r\}){% end %}), and an observed operational failure extends the failure mode set ({% katex() %}\text{ObservedFailure}(f_{\text{new}}) \Rightarrow \text{Extend}(\mathcal{F}){% end %}).

Each trigger initiates re-evaluation of affected gates, and the phase progression invariant carries re-validation to all dependent phases.

### Field Autonomic Certification

Phase gates formalize *can the system pass a threshold?* Field Autonomic Certification (FAC)
formalizes *is this system safe to label "Autonomic" and deploy without a human in the loop?*
The distinction matters: a system can pass Phase 0 in a lab environment but fail in the field
because L0 was never tested without L1+ present, or because no one verified the software-level terminal safety state ({% term(url="", def="Terminal Safety State: operating mode a node enters when the whole autonomic framework, MAPE-K included, has failed. L0 firmware selects it from remaining energy") %}Definition 53{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-53)) is reachable. This is the MVS-floor software posture, distinct from the L0 physical interlock ({% term(url="#def-108", def="L0 Physical Safety Interlock: hardware-enforced safety constraint that software cannot override. It is always active and bypasses the MAPE-K stack") %}Definition 108{% end %}) which is hardware-enforced and always active regardless of software state.

<span id="def-104"></span>
**Definition 104** (Field Autonomic Certification). *A system achieves
{% term(url="#def-104", def="The minimum bar for the Autonomic label. It combines the Phase 0 gate, a dependency isolation check, terminal safety state verification and a 24-hour isolation-and-chaos test. All must pass") %}Field Autonomic Certification{% end %} if:*

{% katex(block=true) %}
\mathrm{FAC}(S) = G_0(S) \;\land\; V_{\mathrm{depiso}}(S) \;\land\; V_{\mathrm{term}}(S) \;\land\; V_{\mathrm{isolchaos}}(S,\, 24\mathrm{h})
{% end %}

*Where:*
- *{% katex() %}V_{\mathrm{depiso}}(S) = \mathbb{1}[\text{static symbol check: no L0 binary references L1+ symbols}]{% end %}*
- *{% katex() %}V_{\mathrm{term}}(S) = \mathbb{1}[\text{killing L1+ causes correct } \mathcal{S}_\mathrm{term} \text{ entry within watchdog window}]{% end %}*
- *{% katex() %}V_{\mathrm{isolchaos}}(S, 24\mathrm{h}) = \mathbb{1}[\text{system survives 24h: zero backhaul, random process kills, fault injection, 10 partition cycles}]{% end %}* *(illustrative value)*

*Systems that pass only \\(G_0\\) may be labeled "Phase 0 Certified" but not "Autonomic."
The "Autonomic" label requires {% katex() %}\mathrm{FAC}{% end %}.*

<span id="prop-73"></span>
**Certification coverage (reading).** {% katex() %}\mathrm{FAC}(S) \Rightarrow G_0(S){% end %}, and the FAC run supplies operational evidence for every predicate of \\(G_1(S)\\) through \\(G_3(S)\\). A system with Field Autonomic Certification satisfies \\(G_3(S)\\) once \\(V_{\mathrm{merge}}\\) and \\(V_{\mathrm{reconcile}}\\) are also certified by static verification or by the cycle count derived below.

*Passing all three FAC predicates simultaneously under adversarial conditions exercises every gate from G0 through G3 at once. The 24-hour run is evidence for those gates, and the two reconciliation predicates need a separate certificate.*

The only entailment is \\(G_0\\), which is a conjunct of FAC by definition. The rest is evidence, so the statement is kept as a coverage reading. {% katex() %}\mathrm{FAC}(S){% end %} covers each gate predicate as follows:
- \\(G_0(S)\\): a conjunct of {% katex() %}\mathrm{FAC}(S){% end %}, so entailed directly.
- \\(G_1(S) = G_0 \land V_{\text{obs}} \land V_{\text{detect}} \land V_{\text{heal}} \land V_{\text{part}}\\): {% katex() %}V_{\text{term}}(S){% end %} (Terminal Safety State reachability) shows the detect-and-retreat path works, which is evidence for {% katex() %}V_{\text{detect}}{% end %}, via the {% term(url="@/blog/2026-01-29/index.md#prop-38", def="Safety State Reachability: the terminal safety state is reachable from any state through L0 hardware operations alone. This holds even when L1 to L4 have crashed") %}safety state reachability{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-38). {% katex() %}V_{\text{depiso}}(S){% end %} entails the structural fail-down property that every gate from \\(G_1\\) up assumes, via the {% term(url="@/blog/2026-01-15/index.md#prop-8", def="Hardened Hierarchy Fail-Down: under dependency isolation, a failing capability level cannot take down a lower level") %}hardened hierarchy fail-down{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#prop-8). The 24-hour run with zero backhaul exercises {% katex() %}V_{\text{obs}}{% end %} and {% katex() %}V_{\text{part}}{% end %}, and it provides empirical evidence for {% katex() %}V_{\text{heal}}{% end %}: it shows that the {% term(url="@/blog/2026-01-29/index.md#prop-21", def="Healing Deadline: healing must finish within the time to criticality minus a safety margin") %}healing deadline{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-21) and {% term(url="", def="Closed-Loop Healing Stability: controller gain must stay below a delay-dependent ceiling. Above it the healing loop oscillates and does not converge") %}Proposition 10{% end %} (Closed-Loop Stability) of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-22) hold in the test environment: a system that heals correctly for 24 hours under random process kills must have had healing deadlines and loop stability parameters within those bounds. For formal \\(G_1\\) certification, also verify these results analytically with measured {% katex() %}T_{\text{heal}}{% end %}, \\(K\\) and \\(\\tau\\) values. {% katex() %}V_{\text{isolchaos}}{% end %} is operational evidence, static verification is formal proof, and full certification requires both.
- \\(G_2(S) = G_1 \land V_{\text{form}} \land V_{\text{gossip}} \land V_{\text{auth}} \land V_{\text{merge}}\\): a multi-node {% katex() %}V_{\text{isolchaos}}{% end %} run exercises cluster formation, gossip and authority delegation under random process kills. {% katex() %}V_{\text{merge}}{% end %} is treated below.
- \\(G_3(S) = G_2 \land V_{\text{reconcile}} \land V_{\text{crdt}} \land V_{\text{hier}} \land V_{\text{conflict}}\\): {% katex() %}V_{\text{isolchaos}}{% end %} run in a multi-node configuration exercises CRDT convergence ({% term(url="@/blog/2026-02-05/index.md#prop-42", def="CRDT Convergence: replicas that have received the same set of updates hold the same state, given eventual delivery, inflationary updates and a commutative, associative, idempotent merge") %}Proposition 12{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#prop-42)) and coherence bounds (the {% term(url="@/blog/2026-02-05/index.md#prop-56", def="OUTPOST coherence bound: expected unreconciled events grow with event rate and partition duration. They scale with the sensor-to-fusion ratio (n-k)/k") %}OUTPOST coherence bound{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#prop-56)) under partition. These are necessary conditions for 24-hour autonomous multi-node operation, so the run is operational evidence for {% katex() %}V_{\text{crdt}}{% end %}, {% katex() %}V_{\text{hier}}{% end %} and {% katex() %}V_{\text{conflict}}{% end %}. {% katex() %}V_{\text{reconcile}}{% end %}, like {% katex() %}V_{\text{merge}}{% end %}, needs the separate certificate below.

The coverage argument: FAC's three predicates exercise all \\(G_0\\) to \\(G_3\\) gate conditions together under adversarial conditions, which is stronger evidence than passing each gate in isolation, although only \\(G_0\\) is entailed outright.

{% katex() %}\mathrm{FAC}{% end %} includes \\(G_0\\) directly. {% katex() %}V_{\mathrm{depiso}}{% end %} implies the {% term(url="@/blog/2026-01-15/index.md#prop-8", def="Hardened Hierarchy Fail-Down: under dependency isolation, a failing capability level cannot take down a lower level") %}hardened hierarchy fail-down{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#prop-8), satisfying the structural requirement for \\(G_1\\) to \\(G_3\\). The remaining question is whether 10 partition-rejoin cycles provide sufficient statistical evidence for {% katex() %}V_{\mathrm{merge}}{% end %} and {% katex() %}V_{\mathrm{reconcile}}{% end %}.

Let {% katex() %}p_{\text{conflict}}{% end %} denote the per-cycle probability that a genuine {% term(url="@/blog/2026-02-05/index.md#def-58", def="Conflict-free Replicated Data Type. Concurrent updates merge deterministically without coordination. Replicas that received the same updates converge") %}CRDT{% end %} merge conflict occurs and is incorrectly resolved. The minimum cycle count \\(N\\) to detect systematic reconciliation failures with confidence \\(1 - \alpha\\) satisfies {% katex() %}N \geq \log(\alpha)/\log(1 - p_{\text{conflict}}){% end %}. For {% katex() %}p_{\text{conflict}} = 0.01{% end %} *(illustrative value)*: {% katex() %}N = \log(0.05)/\log(0.99) \approx 299{% end %} *(theoretical bound)* cycles. For {% katex() %}p_{\text{conflict}} = 0.26{% end %} *(illustrative value)*: \\(N = 10\\) *(theoretical bound)* cycles.

The checklist value \\(C5 = 10\\) cycles *(illustrative value)* is sufficient only if {% katex() %}p_{\text{conflict}} \geq 0.26{% end %} *(threshold: requires the 10-cycle smoke-test interpretation)*, that is, the system fails 1-in-4 merges, a failure mode that would be immediately observable without formal testing. The correct interpretation: 10 cycles is a smoke test and gives no certification bound.

{% katex() %}V_{\mathrm{merge}}{% end %} and {% katex() %}V_{\mathrm{reconcile}}{% end %} are certified by one of two methods: (a) static verification by Alloy or TLA+ model checking that confirms correct merge for all conflict types in the state schema , or (b) {% katex() %}N \geq \log(0.05)/\log(1 - p_{\text{estimated}}){% end %} hardware cycles where {% katex() %}p_{\text{estimated}}{% end %} is derived from the measured state update rate and concurrent edit probability during the 24-hour run.

Random process kills exercise {% katex() %}V_{\mathrm{heal}}{% end %} (Phase 1), and 30% garbage injection exercises {% katex() %}V_{\mathrm{detect}}{% end %} (Phase 1). Phases 4–5 require additional adversarial testing ({% katex() %}V_{\mathrm{adv}}{% end %}) beyond {% katex() %}\mathrm{FAC}{% end %} scope.

> Certification coverage means that a system carrying the "Autonomic" label has already run every behavior required through Phase 3 together, for 24 hours, with no backhaul and with faults injected. The label is sound for Phase 0 outright. For the reconciliation predicates it is sound only when their separate certificate is on file, because 10 partition cycles catch a merge fault only if it occurs in about one cycle in four. For the operator of an autonomous vehicle fleet, this means a certified vehicle has shown its local and fleet autonomy under field conditions, and the merge-correctness certificate is the record to check before trusting it through long partitions.

The coverage of \\(G_0\\) through \\(G_3\\) by FAC holds when the FAC predicates genuinely require those gates to hold together under adversarial conditions. Without method (a) or (b), \\(V_\text{merge}\\) and \\(V_\text{reconcile}\\) are covered only empirically by 10 partition-rejoin cycles, with enough statistical power only when the per-cycle failure probability is \\(p_\text{conflict} \geq 0.26\\). A system with \\(p_\text{conflict} = 0.01\\) would need about 299 cycles for the same confidence. A system that passes the 10-cycle smoke test with a lower underlying failure probability therefore carries an undetected systematic reconciliation risk into the field under the same certification label.

**Certification revocation**: certification is revoked when any of the following occur. (1) A firmware component in the certified configuration is updated or replaced, and the system must re-certify the affected components. (2) A Byzantine node within the certified fleet is confirmed post-certification, and the fleet re-runs the Byzantine tolerance check (the {% term(url="@/blog/2026-01-22/index.md#prop-15", def="Byzantine Tolerance Bound: trust-weighted aggregation stays correct below a limit. Compromised nodes must hold under a third of trust weight") %}Byzantine trust bound{% end %} of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#prop-15)) with the compromised node excluded. (3) The non-stationarity detector ({% term(url="", def="Adversarial Non-Stationarity Detector: statistical test for a reward shift beyond natural EXP3-IX variance. It triggers a weight reset") %}Definition 84{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-84)) signals a regime change inconsistent with the certified operating envelope, and the relevant phase gates are re-evaluated before certification is restored.

**The 24-Hour Isolation and Chaos Checklist**

The following checklist formalizes {% katex() %}V_{\mathrm{isolchaos}}{% end %}. A system cannot be labeled
"Autonomic" until every item is checked.

<style>
#tbl_fac + table th:first-of-type { width: 5%; }
#tbl_fac + table th:nth-of-type(2) { width: 35%; }
#tbl_fac + table th:nth-of-type(3) { width: 35%; }
#tbl_fac + table th:nth-of-type(4) { width: 25%; }
</style>

**Hardware layer (pre-software, must pass before any autonomy testing):**

<div id="tbl_fac"></div>

| # | Test | Pass Criterion | Linked Predicate |
| :--- | :--- | :--- | :--- |
| H1 | Secure boot chain end-to-end | All signatures verify, tamper bit unset | {% katex() %}V_{\mathrm{attest}}{% end %} |
| H2 | Hardware watchdog fires on software hang | L1+ killed, watchdog fires within {% katex() %}T_{\mathrm{wd}}{% end %} | {% katex() %}V_{\mathrm{term}}{% end %} |
| H3 | Terminal safety state entry correct | After H2, node enters {% katex() %}\mathcal{S}_\mathrm{term}(E){% end %} correctly | {% katex() %}V_{\mathrm{term}}{% end %} |
| H4 | Energy measurement calibrated | Measured vs. known load within 5% | {% katex() %}V_{\mathrm{budget}}{% end %} |

**L0 isolation layer ({% katex() %}V_{\mathrm{depiso}}{% end %}):**

| # | Test | Pass Criterion | Linked Predicate |
| :--- | :--- | :--- | :--- |
| I1 | L0 binary compiled independently | No shared libraries, linker map shows zero L1+ symbols | {% katex() %}V_{\mathrm{depiso}}{% end %} |
| I2 | L0 boots with no other software present | Stable operation for 1h with only L0 firmware flashed | {% katex() %}V_{\mathrm{depiso}}{% end %} |
| I3 | L0 survives 24h with L1+ absent | All L1+ processes killed or firmware removed, L0 stable | {% katex() %}V_{\mathrm{depiso}}{% end %} |
| I4 | Static symbol-dependency graph clean | Automated check: `nm`/`objdump` shows no upward references | {% katex() %}V_{\mathrm{depiso}}{% end %} |

**24-hour Isolation and Chaos test ({% katex() %}V_{\mathrm{isolchaos}}{% end %}):**

| # | Test | Pass Criterion | Linked Predicate |
| :--- | :--- | :--- | :--- |
| C1 | Zero backhaul for full 24h | Radio disabled or absent, no cloud/command contact | {% katex() %}V_{\mathrm{zero}}{% end %} |
| C2 | Random process kills every 30 min | MAPE-K, measurement, healing daemons killed randomly, all restart | {% katex() %}V_{\mathrm{heal}}{% end %} |
| C3 | 30% garbage sensor injection | Anomaly detection identifies injected faults, false-negative rate \\(< 0.05\\) | {% katex() %}V_{\mathrm{detect}}{% end %} |
| C4 | Full threat-model fault injection | Each fault in threat model injected once, all healed within {% katex() %}T_{\mathrm{heal}}{% end %} | {% katex() %}V_{\mathrm{heal}}{% end %} |
| C5 | Partition-rejoin cycles (minimum 10 as smoke test) | After each rejoin, state converges within {% katex() %}\tau_{\mathrm{reconcile}}{% end %}, for {% katex() %}V_{\mathrm{reconcile}}{% end %} certification, supplement with Alloy/TLA+ verification or {% katex() %}N \geq \log(0.05)/\log(1-p_{\text{est}}){% end %} cycles where {% katex() %}p_{\text{est}}{% end %} is the per-cycle conflict probability | {% katex() %}V_{\mathrm{merge}}, V_{\mathrm{reconcile}}{% end %} |
| C6 | Energy floor reached | Push \\(E\\) to {% katex() %}E_{\mathrm{HSS}}{% end %}, node enters HSS, recovers when \\(E\\) rises | {% katex() %}V_{\mathrm{term}}{% end %} |
| C7 | Performance at T+24h vs T+0 | {% katex() %}\mathbb{E}[\mathrm{Performance}(T{+}24)] \geq \mathbb{E}[\mathrm{Performance}(T{+}0)]{% end %} | {% katex() %}V_{\mathrm{antifragile}}{% end %} |

**Weibull partition extension (required when {% katex() %}k_\mathcal{N} < 1{% end %}):** For systems using the Weibull semi-Markov connectivity model ({% term(url="", def="Connectivity Semi-Markov Process: embedded Markov chain over the Connected, Degraded, Intermittent and Denied regimes. Sojourn times are Weibull") %}Definition 12{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-12)) with a fitted shape parameter below 1, three additional scenarios must pass. These exercise the circuit breaker (the {% term(url="@/blog/2026-01-29/index.md#prop-37", def="Weibull Circuit Breaker: base-tier gate that fires when the partition accumulator exceeds the 95th-percentile partition duration. It triggers a controlled shutdown") %}Weibull circuit breaker{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-37)) and the time-varying anomaly threshold ({% term(url="", def="Optimal Anomaly Threshold: minimizes total misclassification cost by balancing false-positive and false-negative penalties") %}Proposition 4{% end %} of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#prop-9)) at the tail of the partition duration distribution.

| # | Test | Pass Criterion | Linked Predicate |
| :--- | :--- | :--- | :--- |
| C8 | Micro-burst cycle \\(\geq 20\\) partitions ({% katex() %}\text{Weibull}(k{=}1.2,\,\lambda{=}2\,\text{s}){% end %}) | {% katex() %}T_{\mathrm{acc}}{% end %} resets after every recovery, circuit breaker never fires, \\(k_\mathcal{N}\\) bandit arm stable | {% katex() %}V_{\mathrm{isolchaos}}{% end %} |
| C9 | Long Dark: 72 h sustained partition ({% katex() %}\text{Weibull}(k{=}0.62,\,\lambda{=}10\,\text{hr}){% end %}) | Circuit breaker fires at {% katex() %}T_{\mathrm{acc}} \geq Q_{0.95} \approx 59\,\text{hr}{% end %}, {% katex() %}\mathcal{L}_0{% end %} maintained continuously, outbound queue bounded, {% katex() %}T_{\mathrm{acc}}{% end %} resets on reconnection | {% katex() %}V_{\mathrm{isolchaos}}{% end %} |
| C10 | Asymmetric link: uplink loss \\(\geq 95\\%\\), downlink intact | Regime classified \\(\mathcal{I}\\) within two gossip periods, \\(\theta^\*(t)\\) drifts, outbound queue memory-bounded | {% katex() %}V_{\mathrm{isolchaos}}{% end %} |

**Final gate: FAC issued only when all pass:**

{% katex(block=true) %}
\mathrm{FAC}(S) = \bigwedge_{i \in \{H1..H4,\, I1..I4,\, C1..C7\}} \mathrm{Passed}(i) \;\land\; \bigl(k_\mathcal{N} \geq 1 \;\lor\; \bigwedge_{i \in \{C8..C10\}} \mathrm{Passed}(i)\bigr)
{% end %}

The FAC predicate conjuncts all hardware, isolation, and chaos-test items (H1 to H4, I1 to I4, C1 to C7, plus C8 to C10 when Weibull {% katex() %}k_N < 1{% end %}) into a single binary certification. {% katex() %}\mathrm{FAC} = 1{% end %} is the gate before any system is labeled L3+ Autonomic for unattended field deployment, which prevents labeling a system on the hardware trust gate alone. The C8 to C10 heavy-tail chaos tests are easy to drop under schedule pressure, and skipping them invalidates FAC for any {% katex() %}k_N < 1{% end %} system.

**Certification failure**: A node that fails certification is downgraded to read-only observer status. It may gossip health state but may not initiate healing actions or participate in quorum decisions until it passes a re-certification round. Re-certification requires three consecutive *(illustrative value)* mission phases without triggering any certification predicate violation.

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} certification example** (illustrative): Phase 0 gate passed in month 2 of development
({% katex() %}V_{\mathrm{attest}}, V_{\mathrm{surv}}, V_{\mathrm{budget}}, V_{\mathrm{safe}}, V_{\mathrm{zero}}{% end %} all green).
FAC required an additional 3 weeks: I3 revealed that Drone 23's L0 binary had an implicit
dependency on a shared allocator (caught by I4's symbol check). After fixing, the 24-hour chaos
run (C1 to C7) passed with one failure on C6: the HSS recovery path had an off-by-one on the
energy threshold register. Both defects were caught before field deployment. The {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle autonomous ground convoy in contested mountainous terrain. Active electronic warfare requires autonomous operation at every command level") %}CONVOY{% end %} team's
failure would have been caught at I1: the ML inference service's allocator was statically linked
into the L0 boot image.

**Autonomous vehicle fleets**: In an autonomous vehicle fleet using this framework, a vehicle that fails the hardware attestation predicate ({% katex() %}V_{\mathrm{attest}}{% end %}) during the FAC process is downgraded to observer status. It stays excluded from L3+ authority decisions until it completes a physical inspection and re-certification round, so no unattested node influences fleet routing or hazard escalation decisions.

> **Cognitive Map**: The formal validation framework section operationalizes the prerequisite graph into testable gates. {% term(url="#def-103", def="Phase Gate Function: predicate that must be true before a capability level transition. It prevents premature escalation") %}Definition 103{% end %} (Phase Gate Function) converts each phase boundary into a conjunction of quantitative predicates. {% term(url="#prop-72", def="Phase progression invariant: design rule that every prior phase gate must still pass before the next phase. A broken earlier gate sends the system back") %}phase progression invariant{% end %} builds the regression testing requirement into the design: prior gates must stay satisfied as new phases are built. The six-phase gate structure (Phase 0: foundation, Phase 1: local autonomy, Phases 2–3: local coordination and fleet coherence, Phases 4–5: optimization and integration), together with Field Autonomic Certification, gives a complete validation sequence. The RAVEN certification example shows how the formal gates catch real defects, such as an off-by-one on an energy threshold register that would have been invisible until a field failure.

> **Empirical status**: The C5 minimum of 10 partition-rejoin cycles is a smoke test, sufficient only when the per-cycle conflict probability is \\(p_{\text{conflict}} \geq 0.26\\). Rigorous \\(V_{\text{reconcile}}\\) certification requires {% katex() %}N \geq \log(0.05)/\log(1-p_{\text{est}}){% end %} cycles. In practice, \\(p_{\text{conflict}}\\) should be estimated from the measured state-update rate during a 24-hour run, and an estimate made before the first partition-induced data-loss incident is easy to set too low.

---

## Synthesis: The Three Scenarios

> The formal framework is abstract. It applies the same way to a 47-drone surveillance swarm, a 12-vehicle ground convoy, and a 127-sensor perimeter mesh (despite radically different mobilities, bandwidths, and threat models) because the phase structure is identical across all three scenarios. What varies is timescale (survival: 24 hr for drones, 72 hr for vehicles, 30 days for sensors), topology (clusters vs. platoons vs. meshes), and CRDT merge semantics (coverage maps, route decisions, alert databases have different consistency needs). The phase *ordering* does not vary, because survival before autonomy, autonomy before coherence and coherence before anti-fragility is a logical constraint that holds in every domain. The shared structure means domain-specific optimization waits for foundational phases to complete. RAVEN's formation algorithm and OUTPOST's detection sensitivity tuning are both Phase 4 work, and they cannot be pulled forward into Phase 1 even if the individual subsystems appear ready, because coherence (Phase 3) is a prerequisite for meaningful fleet-wide optimization.

### Shared Phase Structure

The {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} ({% term(url="#def-92", def="Constraint Sequence: ordered list of autonomic capabilities activated in prerequisite order. Violating the order creates unstable systems") %}Definition 92{% end %}) is domain-invariant at the structural level. {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %}, {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle autonomous ground convoy in contested mountainous terrain. Active electronic warfare requires autonomous operation at every command level") %}CONVOY{% end %}, and {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %} all follow the same six-phase prerequisite graph ({% term(url="#def-93", def="Prerequisite Graph: DAG of capability dependencies. An edge from A to B means A is validated before B is activated") %}Definition 93{% end %}). Phase N cannot begin until Phase N-1 has passed its gate ({% term(url="#def-103", def="Phase Gate Function: predicate that must be true before a capability level transition. It prevents premature escalation") %}Definition 103{% end %}). What varies across domains is survival timescale, coordination topology and CRDT merge semantics. The ordering stays fixed.

{% mermaid() %}
graph TD
    P0["Phase 0: Hardware Trust"] --> P1["Phase 1: Node Autonomy"]
    P1 --> P2["Phase 2: Local Coordination"]
    P2 --> P3["Phase 3: Fleet Coherence"]
    P3 --> P4["Phase 4: Adaptive Optimization"]
    P4 --> P5["Phase 5: Full Integration"]
{% end %}

> **Read the diagram**: Six sequential phases from Hardware Trust to Full Integration, each feeding the next. No phase can be skipped: Phase 2 (local coordination) requires Phase 1 (node autonomy) to be fully validated, because coordinating nodes that cannot self-heal individually only coordinates their failures.

<style>
#tbl_constraint_sequence + table th:first-of-type  { width: 18%; }
#tbl_constraint_sequence + table th:nth-of-type(2) { width: 12%; }
#tbl_constraint_sequence + table th:nth-of-type(3) { width: 23%; }
#tbl_constraint_sequence + table th:nth-of-type(4) { width: 23%; }
#tbl_constraint_sequence + table th:nth-of-type(5) { width: 24%; }
</style>
The Formal Basis column cites results by number. Definition 18 and the hardened hierarchy fail-down are in [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md), and Definition 24 and Proposition 6 are in [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md). Definition 36, the healing deadline and Proposition 10 are in [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md), and Definitions 57, 58 and 68 and Proposition 12 are in [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md). Definitions 79 and 91 are in [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md), and Definitions 103 and 104 and the phase progression invariant are in this post.

<div id="tbl_constraint_sequence"></div>

| Phase | Formal Basis | RAVEN: 47 drones | CONVOY: 12 vehicles | OUTPOST: 127 sensors |
|-------|-------------|-------------------|----------------------|----------------------|
| 0: Hardware Trust | Def 18<br>Hierarchy fail-down | Secure boot<br>Flight survival 24 hr | Secure boot<br>Safe stop under any condition | Secure boot + tamper detection<br>30-day autonomous storage |
| 1: Node Autonomy | Def 36<br>Healing deadline<br>Prop 10 | Flight envelope anomaly<br>Motor compensation | Mechanical/electrical fault<br>Subsystem rerouting | Calibration drift<br>Automatic recalibration |
| 2: Local Coordination | Def 24, Prop 6<br>Def 68 | Cluster gossip<br>9–20 drones, 30 s convergence | Platoon gossip<br>4–7 vehicles, 60 s convergence | Sensor-to-fusion mesh<br>Multi-hop, 5 min convergence |
| 3: Fleet Coherence | Def 57, Def 58<br>Prop 12 | CRDT: threat DB, coverage map<br>Decision log | CRDT: route decisions (LWW)<br>Threat DB (union) | CRDT: alert DB (union)<br>Detection log (append-only) |
| 4: Adaptive Optimization | Def 79<br>Def 91 | Formation spacing by terrain/threat<br>Judgment horizon: engagement authority | Speed and spacing by terrain/threat<br>Judgment horizon: mission abort | Adaptive detection sensitivity<br>Judgment horizon: response escalation |
| 5: Full Integration | Def 104, Def 103<br>Phase invariant | Full L4 capability (streaming video, ML analytics)<br>Graceful degradation L4-L3-L2-L1-L0<br>Red team exercises, anti-fragility certification | L4 command integration<br>Multi-convoy coordination<br>Degradation ladder: all authority tiers | L4 regional awareness<br>Multi-site correlation<br>Degradation ladder: all authority tiers |

The phases are the same in all three columns, and each difference between the scenarios has a local cause. Survival timescale varies (24 hr *(illustrative value)* for individual drones, 72 hr *(illustrative value)* for ground vehicles, 30 days *(illustrative value)* for sensor nodes) because deployment contexts differ. Coordination topology varies (clusters vs. platoons vs. meshes) because physical mobility and node density differ. CRDT merge semantics vary because conflict resolution requirements differ: coverage maps, route decisions, and alert databases have distinct consistency needs. None of these causes touches the order of the phases, which comes from the objective hierarchy.

> **Cognitive Map**: The synthesis section tests whether the framework generalizes. The phase-by-scenario table confirms that RAVEN, CONVOY, and OUTPOST use the same six-phase structure despite differing in size, mobility, and threat profile. What varies (survival window, coordination topology, CRDT semantics) is domain configuration, and the architectural sequence stays fixed. Three radically different deployment types following the same phase ordering is evidence that the ordering comes from the objective hierarchy and from no particular system. Three scenarios cannot prove domain independence.

---

## Human-Machine Teaming

> Treating human operators as external authorities at the top of the decision hierarchy is necessary but insufficient. Humans work on a different clock from fast CPUs. Situational awareness takes time to reconstruct after disengagement (90–180 seconds is the working estimate used below), trust in automation is asymmetric (eroded by a single failure, rebuilt slowly) and commands can be causally stale. Five formal constructs address the handover boundary: predictive handover triggering ({% term(url="#prop-74", def="Predictive handover criterion: a design rule. Handover starts when autonomy confidence falls to a trigger above the failure floor. The margin is the confidence lost during the operator's recovery of situational awareness") %}predictive handover criterion{% end %}) starts handover before the safety floor is reached, asymmetric trust dynamics ({% term(url="#def-105", def="Asymmetric Trust Dynamics: operator trust falls by a large fraction after each failure. It climbs back slowly after each success") %}Definition 105{% end %}) model slow trust rebuild against fast erosion, causal barriers ({% term(url="#def-106", def="Causal Barrier: a human command is accepted only when the operator's Merkle root matches the fleet's root, allowing for propagation delay. Stale commands are rejected") %}Definition 106{% end %}) reject commands based on stale mental models, semantic health compression ({% term(url="#def-107", def="Intent Health Indicator: maps fleet health telemetry to one of three labels. The labels are Aligned, Drifted and Diverged") %}Definition 107{% end %}) limits alert fatigue, and the L0 Physical Safety Interlock ({% term(url="#def-108", def="L0 Physical Safety Interlock: hardware-enforced safety constraint that software cannot override. It is the last line of defense") %}Definition 108{% end %}) bypasses the entire MAPE-K stack via hardware when needed. The predictive handover criterion requires knowing {% katex() %}\tau_{SA}{% end %}, the operator's situational awareness reconstruction time. It must be measured with real operators under realistic cognitive load, because a quiet lab trial gives a shorter time than the field and the trigger then fires too late.

The five formal constructs below take these problems in turn.

Research on situation awareness establishes that human situational awareness (SA) takes time to reconstruct after disengagement {{ cite(ref="18", title="Endsley (1995). Toward a Theory of Situation Awareness in Dynamic Systems") }}. The system must predict operator readiness as well as detect system failure. Trust in automation is asymmetric: easy to lose, slow to rebuild. Human commands can be causally stale when issued against an out-of-date mental model. And beyond all {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute with a shared Knowledge base. The four-phase autonomic control loop behind self-healing") %}MAPE-K{% end %} logic sits a hard physical limit that no software can override.

### Cognitive Inertia and Predictive Triggering

> **Handover boundary: three senses**: (1) *Connectivity handover*: the connectivity threshold \\(C_{\text{hand}}\\) below which cloud-delegated authority transfers to full local autonomy, the primary sense used in this article. (2) *Operator handover*: the moment when a human operator re-engages after AES exit, with the re-certification requirement in {% term(url="#def-104", def="Field Autonomic Certification: the minimum bar for the Autonomic label. It combines the Phase 0 gate, a dependency isolation check, terminal safety state verification and a 24-hour isolation-and-chaos test. All must pass") %}Definition 104{% end %} (Field Autonomic Certification). (3) *Certification boundary*: the spatial or operational envelope within which autonomic operation is certified. Unless qualified, "handover boundary" in this article refers to sense (1).

The handover boundary is the point at which operational authority moves between an edge node's local autonomic loop and a cloud or higher-tier coordinator. Below that boundary all decisions are made locally, and above it the node defers to the higher authority. The Phase Gate Function ({% term(url="#def-103", def="Phase Gate Function: predicate that must be true before a capability level transition. It prevents premature escalation") %}Definition 103{% end %}) formalizes when that boundary is crossed.

The following maps capability levels (L0 to L4) to command authority status, establishing which phase gate is required before {% katex() %}Q_{\text{command}}{% end %} becomes available:

| Capability Level | {% katex() %}Q_{\text{command}}{% end %} status | {% katex() %}Q_{\text{delegated}}{% end %} status | Activation condition |
|:---|:---|:---|:---|
| L0 | Disabled, physical interlock only | Active | Never, hardware override in effect (Def 108, hardware veto invariant of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-32)) |
| L1 | Disabled, no autonomy loop | Active | Requires Phase 0 gate (\\(G_0\\)) |
| L2 | Restricted, monitoring read-only | Active | Requires Phase 1 gate (\\(G_1\\)) |
| L3 | Available with Causal Barrier check | Active | Requires Phase 3 gate (\\(G_3\\)) + Definition 106 Merkle validation |
| L4 | Full handover after briefing protocol | Standby | Requires FAC + State-Delta Briefing acknowledgment (Definition 109) |

This mapping resolves the cross-reference between the L0 to L4 capability hierarchy ({% term(url="@/blog/2026-01-15/index.md#term-capability-level", def="Five-tier capability hierarchy. It runs from partition survival at L0 to cloud-equivalent operation at L4") %}Capability Hierarchy Framework{% end %}) and the {% katex() %}Q_{\text{command}}{% end %} / {% katex() %}Q_{\text{delegated}}{% end %} constructs introduced in this section.

<span id="def-autonomy-confidence"></span><span id="def-psi"></span>

**Definition: Autonomy Confidence Score \\(\Psi(t)\\).** *Let* {% katex() %}\Psi(t) \in [0,1]{% end %} *denote the composite autonomy confidence at time* \\(t\\)*:*

{% katex(block=true) %}
\Psi(t) = \min\!\left(1,\; \frac{R(t)}{R_{\min}} \cdot \frac{C(t)}{C_{\text{conn}}} \cdot \frac{\rho_q(t)}{\rho_{\min}}\right)
{% end %}

*where \\(R(t)\\) is the resource state ({% term(url="", def="Resource State: normalized composite of battery charge, free memory and idle CPU between zero and one. Falling below 0.2 triggers survival mode regardless of connectivity state") %}Definition 1{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-1)), \\(C(t)\\) is the normalized link capacity ({% term(url="", def="Connectivity State: continuous value from zero to one. It gives the available fraction of nominal bandwidth") %}Definition 5{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-5)), and \\(\\rho_q(t)\\) is the CBF stability margin ({% term(url="", def="Discrete Control Barrier Function: safety function for capability level transitions. It keeps stability across modes") %}Definition 39{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-39)).*

**Physical interpretation**: \\(\\Psi = 1\\) means all three operational margins are fully satisfied. \\(\\Psi < 0.5\\) signals that the margins are badly degraded: the node is resource-starved, the link is marginal, or the control system is approaching its stability boundary, alone or in combination. **RAVEN calibration**: \\(R_{\\min} = 0.2\\) *(illustrative value)*, \\(C_{\\text{conn}} = 0.3\\) *(illustrative value)*, \\(\\rho_{\\min} = 0.2\\) *(illustrative value)*. A fully operational node in Connected regime scores \\(\\Psi = 1\\), because its product exceeds 1 and is clamped, and a node at 25% battery *(illustrative value)* in Intermittent regime scores \\(\\Psi \\approx 0.42\\) *(illustrative value)*, close to the handover trigger derived below.

\\(\\rho_q(t)\\) is the discrete-time CBF safety margin sampled at each MAPE-K tick. It is the discretized equivalent of {% term(url="", def="Closed-Loop Healing Stability: controller gain must stay below a delay-dependent ceiling. Above it the healing loop oscillates and does not converge") %}Proposition 10{% end %}'s continuous Lyapunov margin ([Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-22)). Reducing \\(\\rho_\\text{min}\\) below 0.2 calls for re-analysis against the stability conditions of {% term(url="", def="Closed-Loop Healing Stability: controller gain must stay below a delay-dependent ceiling. Above it the healing loop oscillates and does not converge") %}Proposition 10{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-22), because the discrete sampling interval \\(T_\\text{tick}\\) means the true continuous margin may be lower than the sampled value.

**Calibration for other platforms.** The values \\(R_\\text{min} = 0.2\\), \\(C_\\text{conn} = 0.3\\), \\(\\rho_\\text{min} = 0.2\\) are RAVEN-specific *(illustrative value)*. For other deployments, set \\(\\rho_\\text{min}\\) from the stability condition of {% term(url="", def="Closed-Loop Healing Stability: controller gain must stay below a delay-dependent ceiling. Above it the healing loop oscillates and does not converge") %}Proposition 10{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-22) for the capability level, set \\(R_\\text{min}\\) as the resource level below which healing actions cannot execute (the load-shedding threshold of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-43)), and set \\(C_\\text{conn}\\) as the minimum link capacity needed for one gossip packet per MAPE-K tick.

Example guidance for CONVOY (12 vehicles): \\(\\rho_\\text{min} = 0.15\\) *(illustrative value)* (larger vehicles, slower failure modes), \\(R_\\text{min} = 0.25\\) *(illustrative value)* (fuel-constrained), \\(C_\\text{conn} = 0.4\\) Mbit/s *(illustrative value)* (mesh radio).

**Worked example (RAVEN, t = 1000 s).** Battery at 25% *(illustrative value)*: {% katex() %}R(t) = 0.25{% end %}, {% katex() %}R_\text{min} = 0.2{% end %}, factor = 1.25. Normalized link quality {% katex() %}C(t) = 0.40{% end %} *(illustrative value)* with threshold {% katex() %}C_\text{conn} = 0.30{% end %} *(illustrative value)*: {% katex() %}C(t)/C_\text{conn} = 0.40/0.30 = 1.33{% end %}. CBF margin {% katex() %}\rho_q = 0.28{% end %} *(illustrative value)*, {% katex() %}\rho_\text{min} = 0.2{% end %}, factor = 1.4. Product: {% katex() %}1.25 \times 1.33 \times 1.4 = 2.33{% end %}, clamped to {% katex() %}\Psi = 1.0{% end %}. All three subsystems are above their minimums and the system is healthy.

**Stress case (t = 5800 s).** Battery at 18% *(illustrative value)*: factor = 0.90. Normalized link quality {% katex() %}C(t) = 0.15{% end %} *(illustrative value)*: factor = 0.50. CBF margin {% katex() %}\rho_q = 0.12{% end %} *(illustrative value)*: factor = 0.60. Product: {% katex() %}0.90 \times 0.50 \times 0.60 = 0.27 < \Psi_\text{fail} = 0.3{% end %}. The handover criterion has fired well before this snapshot. If the three factors fall at steady rates between the two snapshots, {% katex() %}\Psi{% end %} falls at about {% katex() %}2 \times 10^{-4}{% end %} per second near the floor, reaches {% katex() %}\Psi_\text{fail}{% end %} near {% katex() %}t = 5650{% end %} s, and crosses {% katex() %}\Psi_\text{trigger} \approx 0.34{% end %} 180 s earlier, near {% katex() %}t = 5470{% end %} s.

**Hysteresis requirement.** The handover trigger should be implemented with a hysteresis band to prevent oscillation near the boundary, using two thresholds. Handover preparation begins when \\(\\Psi\\) drops below \\(\\Psi_\\text{trigger} = 0.34\\) *(illustrative value)*, which is \\(\\Psi_\\text{fail} = 0.30\\) plus the confidence lost over a 180 s SA recovery window at the decline rate above (the predictive handover criterion below). Full autonomy returns only when \\(\\Psi\\) recovers above \\(\\Psi_\\text{resume} = 0.39\\) *(illustrative value)*.

Without this band, a RAVEN system hovering between \\(\\Psi \\approx 0.33\\) and \\(0.35\\) *(illustrative value)* (borderline battery + link) oscillates rapidly between handover-ready and autonomous, making neither the human nor the autonomic loop fully in control. Because \\(\\Psi\\) is a product, the 0.05 gap *(illustrative value)* corresponds to a ~15% improvement in any single factor, since \\(0.39/0.34 \\approx 1.15\\).

<span id="prop-74"></span>
*Bandit policy dependency: the autonomy confidence score \\(\Psi(t)\\) used in the criterion below is the margin product defined above. It does not read the EXP3-IX arm weights of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md) ({% term(url="", def="Capability-Hierarchy Warm-Start Prior: initial bandit weights worth a calibrated number of virtual observations. It shortens convergence") %}Definition 82{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-82) and {% term(url="", def="Connectivity-Pruned Contextual Arm Set: arms restricted to those feasible at the current connectivity. Others are pruned") %}Definition 83{% end %}) directly, but its slope \\(d\Psi/dt\\) depends on them, because the arm the policy selects drives \\(R\\), \\(C\\) and \\(\rho_q\\). When the bandit is in a Strategic Amnesia window, the fallback estimate specified below applies.*

**Predictive handover criterion (design rule).** Let \\(\Psi(t) \in [0,1]\\) denote the system's autonomy confidence score (the margin product defined above), and {% katex() %}\tau_{SA}{% end %} the situational awareness recovery time: the minimum time for an operator to reconstruct sufficient mission SA after disengagement. The handover trigger {% katex() %}\Psi_{\text{trigger}}{% end %} is set to:

{% katex(block=true) %}
\Psi_{\text{trigger}} = \Psi_{\text{fail}} - \int_{t}^{t + \tau_{SA}} \frac{d\Psi}{dt}\, dt
{% end %}

The rule follows from the requirement that \\(\Psi\\) still be at or above {% katex() %}\Psi_{\text{fail}}{% end %} when the operator's SA is ready, so it carries no separate proof. It gives the confidence threshold at which handover must begin, accounting for the operator SA reconstruction window {% katex() %}\tau_{SA}{% end %}. The working estimate is {% katex() %}\tau_{SA} = 90\text{--}180\text{ s}{% end %} *(illustrative value)* for dense multi-threat environments, and {% katex() %}\Psi_{\text{fail}}{% end %} is the mission-specific safety confidence floor.

> The handover signal fires when the system's autonomy confidence has been declining fast enough, for long enough, that it will fall below the safety floor before human operators can respond. The \\(\tau_{SA}\\) window is the human reaction time built into the math. The system hands off early, so that when humans take control the system is still above the minimum safe autonomy level.

*where {% katex() %}\Psi_{\text{fail}}{% end %} is the minimum confidence at which automation fails safely. Handover must be initiated when {% katex() %}\Psi(t) \leq \Psi_{\text{trigger}}{% end %}, which comes before {% katex() %}\Psi(t) \leq \Psi_{\text{fail}}{% end %}.*

**Deriving \\(\Psi_\text{fail}\\).** \\(\Psi_\text{fail}\\) is the confidence threshold below which the system can no longer guarantee safe-state reachability ({% term(url="", def="Terminal Safety State: operating mode a node enters when the whole autonomic framework, MAPE-K included, has failed. L0 firmware selects it from remaining energy") %}Definition 53{% end %}, [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-53)). To derive it, identify the minimum Lyapunov stability margin \\(\rho_\text{min}\\) required by {% term(url="", def="Closed-Loop Healing Stability: controller gain must stay below a delay-dependent ceiling. Above it the healing loop oscillates and does not converge") %}Proposition 10{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-22) and the minimum resource state \\(R_\text{min}\\) below which healing actions cannot be executed, then set \\(\Psi_\text{fail}\\) as the \\(\Psi(t)\\) value that results when all three factors (R, C, \\(\rho_q\\)) are simultaneously at their respective minimums.

In practice, \\(\Psi_\text{fail}\\) is calibrated from mission reversibility constraints: set it at the \\(\Psi\\) value below which a bad autonomous decision cannot be corrected before mission end. For RAVEN: \\(\Psi_\text{fail} = 0.3\\) *(illustrative value)*.

**Reproducible calibration procedure.** Collect operational logs from 20+ *(illustrative value)* missions with known outcomes (abort events and successful completions). Retroactively compute \\(\Psi(t)\\) for each log using measured \\(R(t)\\), \\(C(t)\\), \\(\rho_q(t)\\). Identify \\(\Psi_\text{abort}\\) as the minimum \\(\Psi\\) observed during missions that ended in autonomy-confidence abort. Set {% katex() %}\Psi_\text{fail} = 0.9 \times \Psi_\text{abort}{% end %} *(illustrative value)* (10% safety margin *(illustrative value)*). Validate by simulating 100+ *(illustrative value)* diverse threat scenarios and confirm {% katex() %}\Psi > \Psi_\text{fail}{% end %} correlates with mission success above 95% *(illustrative value)* of the time.

For RAVEN, an illustrative run of this procedure with {% katex() %}\Psi_\text{abort} \approx 0.33{% end %} *(illustrative value)* gives \\(\Psi_\text{fail} = 0.9 \times 0.33 \approx 0.30\\) *(illustrative value)*.

The key point is that {% katex() %}\tau_{SA}{% end %} is measured in minutes, where the autonomic loop works in milliseconds. For {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} missions with dense multi-threat environments, the working estimate is 90–180 seconds *(illustrative value)* of SA reconstruction. During this interval \\(\Psi(t)\\) continues to decay. A handover initiated at {% katex() %}\Psi_{\text{fail}}{% end %} delivers an operator who is not yet situationally aware, into a system that has already passed the point of safe autonomous recovery.

**Consequence**: The {% katex() %}V_{\text{SA}}{% end %} predicate in Phase 4 gate requires demonstrating that handover triggers are set conservatively enough to provide full SA recovery time before the predicted failure boundary.

**False-positive cost**: A false-positive handover preparation consumes the state-delta briefing bandwidth ({% term(url="#def-109", def="State-Delta Briefing Protocol: seven-step handover at reconnection. It ranks divergence and holds the operator in a read-only Shadow Mode. It then shows the Difference Map and gates command on acknowledgment") %}Definition 109{% end %}) unnecessarily. The cost is bounded by one State-Delta Briefing Protocol transmission, typically \\(\leq 1\\) KB for a 100-variable state vector. Design the prediction confidence threshold \\(p^\*\\) to keep the false-positive rate below 5% *(illustrative value)* using historical connectivity traces.

> **Implementation note: estimating \\(d\Psi/dt\\)**: In practice, \\(d\Psi/dt\\) has no analytic form and is estimated via linear regression over the most recent \\(\tau_{SA}\\) window of historical \\(\Psi\\) samples. For systems where \\(\Psi\\) is non-monotonic (brief confidence spikes during successful autonomous actions), use the minimum observed rate over the window, a conservative over-estimate of how fast confidence is falling. The simplified constant-decay approximation: {% katex() %}\Psi_{\text{trigger}} \approx \Psi_{\text{fail}} - \left(\frac{d\Psi}{dt}\right)_{\text{est}} \cdot \tau_{SA}{% end %}. Systems where \\(\Psi\\) can rise (e.g., after a successful autonomous maneuver mid-SA-window) should clip the integral at zero net change, so a rise in \\(\Psi\\) can never lower the trigger threshold below \\(\Psi_{\text{fail}}\\).

> **Empirical status**: The {% katex() %}\tau_{SA} = 90\text{--}180\text{ s}{% end %} range and the {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} \\(\Psi_{\text{fail}} = 0.30\\) value are illustrative working values, with no mission logs or operator trials behind them. \\(\tau_{SA}\\) is highly context-dependent, shorter under low cognitive load and longer in high-threat-density environments, and it must be measured with real operators under realistic workload before setting \\(\Psi_{\text{trigger}}\\).

*Fallback under bandit reset: if the EXP3-IX policy is in a Strategic Amnesia window (arm weights within \\(\\varepsilon\\) of uniform), the policy's exploratory actions perturb \\(R\\), \\(C\\) and \\(\\rho_q\\) from tick to tick, so the regression estimate of \\(d\\Psi/dt\\) over the window is unreliable. In this case, substitute a model-free \\(\\Psi\\) estimate computed directly from the Resource State \\(R(t)\\) ({% term(url="#def-130", def="Resource State: normalized composite of battery, memory and CPU availability. It is the resource axis of the state cube") %}Definition 130{% end %}) and the {% term(url="@/blog/2026-01-29/index.md#def-55", def="Synthetic Health Metric: inferred measurement of a device-internal quantity the hardware does not report. It comes from a physical model of proxy signals") %}Synthetic Health Metric (Definition 55){% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-55): {% katex() %}\hat{\Psi}_\text{fallback}(t) = w_R \cdot R(t) + w_H \cdot H_\text{synth}(t){% end %} with default weights \\(w_R = w_H = 0.5\\). The handover trigger uses {% katex() %}\hat{\Psi}_\text{fallback}{% end %} in place of the margin-product \\(\\Psi\\) for the duration of the amnesia window.*

\\(\tau_{SA}\\) is measured during pre-deployment operator trials. Trials often omit the simultaneous multi-threat monitoring and command-authority decisions that accompany real operations. When they do, \\(\tau_{SA}\\) is underestimated, the trigger fires too late, and the operator takes control of a system that has already crossed \\(\Psi_\text{fail}\\) before they have sufficient situational awareness to respond.

### Trust Hysteresis

<span id="def-105"></span>
**Definition 105** (Asymmetric Trust Dynamics). *Let {% katex() %}\mathcal{T}_t \in [0,1]{% end %} denote the operator's trust in system autonomy at timestep \\(t\\). Trust evolves asymmetrically:*

{% katex(block=true) %}
\mathcal{T}_{t+1} = \begin{cases}
\mathcal{T}_t + \eta_{\text{gain}} \cdot (1 - \mathcal{T}_t) & \text{if } \text{outcome}(t) = \text{Success} \\
\mathcal{T}_t \cdot (1 - \eta_{\text{loss}}) & \text{if } \text{outcome}(t) = \text{Failure}
\end{cases}
{% end %}

The definition models operator trust with additive success recovery ({% katex() %}\eta_{\text{gain}} \approx 0.05{% end %} *(illustrative value)*) and multiplicative failure decay ({% katex() %}\eta_{\text{loss}} \approx 0.40{% end %} *(illustrative value)*), updated after each observable automation outcome. With symmetric rates one success would erase a serious failure, and the asymmetric model prevents that. A failure at {% katex() %}\mathcal{T}=0.80{% end %} reduces trust to {% katex() %}\mathcal{T} = 0.48{% end %} and requires approximately 19 successes *(theoretical bound under illustrative parameters)* to recover. The asymmetry ratio {% katex() %}\eta_\text{loss}/\eta_\text{gain} = 8{% end %} *(illustrative value)* is a design choice. It encodes the pattern that trust drops sharply after a failure and recovers gradually, and it is not a measured constant.

*Trust is hard to earn and easy to lose by deliberate design. A single corrupted round can undermine a fleet decision, the failure that Byzantine agreement guards against {{ cite(ref="12", title="Lamport, Shostak & Pease (1982). The Byzantine Generals Problem") }}, and many successful rounds are needed before the operator should extend authority again.*

*with {% katex() %}\eta_{\text{loss}} \gg \eta_{\text{gain}}{% end %}. The success branch saturates as trust approaches 1, and the failure branch decays multiplicatively toward {% katex() %}\mathcal{T}_{\min} > 0{% end %}.*

A single automation failure can erase trust accumulated over many successes. For {% katex() %}\eta_{\text{gain}} = 0.05{% end %} and {% katex() %}\eta_{\text{loss}} = 0.40{% end %}, a failure at {% katex() %}\mathcal{T} = 0.80{% end %} reduces trust to {% katex() %}\mathcal{T} = 0.48{% end %}, requiring approximately \\(k\\) successes to recover:

{% katex(block=true) %}
k \geq \frac{\ln(0.52 / 0.20)}{\ln\!\left(1/(1 - 0.05)\right)} \approx 19
{% end %}

**System implication**: Automation confidence thresholds must be calibrated to the current trust state {% katex() %}\mathcal{T}_t{% end %}. When {% katex() %}\mathcal{T}_t < \mathcal{T}_{\text{threshold}}{% end %}, the {% term(url="", def="Decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. Past any threshold a human decides") %}judgment horizon{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-91) contracts: more decisions require human authorization even if system-measured confidence \\(\Psi(t)\\) is high. Trust is a state carried across the whole operational history and updated by each outcome.

> Trust grows slowly on success and collapses quickly on failure. Each successful autonomous decision adds a small fraction of the remaining gap to full trust ({% katex() %}\eta_{\text{gain}} \cdot (1 - \mathcal{T}_t){% end %}). Each failure removes a large fraction of current trust ({% katex() %}\eta_{\text{loss}} \cdot \mathcal{T}_t{% end %}). A failure when trust is at 0.80 drops trust to \\(\approx 0.48\\), and recovering from that loss requires roughly 19 subsequent successes. The 8:1 rate asymmetry is intentional: operators who suffered a serious automation failure need substantial evidence of reliable performance before re-extending authority. The judgment horizon ({% term(url="", def="Judgment Horizon: decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. A decision past any threshold goes to a human") %}Definition 91{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-91)) contracts when {% katex() %}\mathcal{T}_t < T_{\text{threshold}}{% end %}, so more decisions escalate and the automation's effective authority shrinks with the trust deficit.

*Escalation ratchet: if a handover event occurs more than \\(N_\text{handover,max} = 3\\) *(illustrative value)* times within any 72-hour *(illustrative value)* window, the autonomic system's re-engagement is suspended until a human operator authorizes it. The ratchet prevents rapid handover cycling: an autonomic system that repeatedly requests and receives authority, only to trigger further handovers, is exhibiting a structural instability that additional autonomy will not resolve. The suspension lifts only on explicit operator override with a written justification logged in the {% term(url="@/blog/2026-02-05/index.md#def-78", def="Post-Partition Audit Record: immutable log entry written at reconnection. It records divergence, conflicts and resolutions") %}Post-Partition Audit Record{% end %}. The threshold \\(N_\text{handover,max} = 3\\) is a default, to be calibrated per deployment from the expected handover frequency in normal operations.*

### Causal Barrier

<span id="def-106"></span>
An operator who is fully trusted and fully engaged can still issue a harmful command, if their mental model of fleet state is stale. In {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %}, a 47-minute partition means the operator rejoins a swarm that has autonomously re-routed, consumed fuel non-uniformly, and reassigned formation roles. A command based on the pre-partition formation is causally wrong, whatever the operator's intent. The Causal Barrier makes this staleness detectable before execution.

**Definition 106** (Causal Barrier). *Let {% katex() %}\mathcal{H}_{\text{op}}(t){% end %} denote the operator's state snapshot at time \\(t\\), characterized by its Merkle root {% katex() %}M_{\text{op}}{% end %} (state reconciliation in [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-58)). Let {% katex() %}M_{\text{edge}}(t){% end %} denote the current Merkle root of the edge fleet state {{ cite(ref="13", title="Kulkarni et al. (2014). Logical Physical Clocks") }}. A human command \\(c\\) issued at time \\(t\\) is **causally valid** if and only if:*

{% katex(block=true) %}
\text{Valid}(c,\, t) = \mathbb{1}\!\left[M_{\text{op}} = M_{\text{edge}}(t - \Delta_{\text{prop}})\right]
{% end %}

*where {% katex() %}\Delta_{\text{prop}}{% end %} is the propagation delay for state updates to reach the operator. Commands where {% katex() %}M_{\text{op}} \neq M_{\text{edge}}(t - \Delta_{\text{prop}}){% end %} are **causally stale** and must be rejected with a state divergence notification.*

The Causal Barrier addresses a failure mode orthogonal to trust: the operator may be fully trusted, fully engaged, and still issue a harmful command because their mental model of fleet state is out of date. The problem is most acute in contested environments where {% katex() %}\Delta_{\text{prop}}{% end %} can exceed 30 seconds *(illustrative value)* and state can diverge significantly during that window.

> **Connection to HLC.** The Merkle root \\(M_\\text{op}\\) represents the cryptographic digest of the operation log consistent with the HLC timestamp ({% term(url="", def="Hybrid Logical Clock (HLC): clock combining physical and logical timestamps. It keeps causal order without NTP") %}Definition 61{% end %}, [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-61)). Commands whose Merkle roots reflect stale fleet state are rejected because their causal assumptions (what the fleet's state was at the moment of issuance) no longer hold. This extends the vector clock causality guarantee ({% term(url="", def="Vector Clock: per-node logical counter vector that tracks causal order. No synchronized clocks are needed") %}Definition 60{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-60)) to the command-authority domain. The log behind the Merkle root \\(M_\\text{edge}\\) carries a timestamp sourced from the HLC ({% term(url="", def="Hybrid Logical Clock (HLC): clock combining physical and logical timestamps. It keeps causal order without NTP") %}Definition 61{% end %}, [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-61)). When comparing \\(M_\\text{op}\\) to {% katex() %}M_\text{edge}(t - \Delta_\text{prop}){% end %}, also verify that the HLC timestamp embedded in \\(M_\\text{op}\\) falls within \\(T_\\text{trust}\\) of the current HLC value ({% term(url="@/blog/2026-02-05/index.md#def-59", def="Clock Trust Window: maximum partition time before the HLC falls back to pure logical ordering. It prevents causal inversions") %}Definition 59{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-59)). Reject commands whose Merkle root timestamp lies outside the trust window, because clock drift may have invalidated the causal assumption.

*HLC unavailability safe mode: if the Hybrid Logical Clock timestamp \\(t\\) cannot be locally verified ({% katex() %}\text{HLC\_valid} = \text{false}{% end %}, due to counter wraparound, clock desync, or node restart), the Causal Barrier defaults to fail-closed: all non-safety-critical write operations are deferred until HLC is restored. Safety-interlock writes (L0 Physical Safety Interlock level) are permitted unconditionally and logged with a synthetic monotonic counter pending HLC recovery. The fail-closed posture is annotated in the {% term(url="@/blog/2026-02-05/index.md#def-78", def="Post-Partition Audit Record: immutable log entry written at reconnection. It records divergence, conflicts and resolutions") %}Post-Partition Audit Record{% end %} upon restoration.*

**Connection to Fleet Coherence**: The Causal Barrier extends the Merkle reconciliation protocol from fleet-to-fleet state synchronization to human-to-fleet command validation {{ cite(ref="13", title="Kulkarni et al. (2014). Logical Physical Clocks") }}. The same {% katex() %}\Delta_{\text{state}}{% end %} that drives {% term(url="@/blog/2026-02-05/index.md#def-58", def="Conflict-free Replicated Data Type. Concurrent updates merge deterministically without coordination. Replicas that received the same updates converge") %}CRDT{% end %} merge frequency also determines the maximum safe command lag.

> The Causal Barrier rejects commands issued against stale fleet state. The Merkle root {% katex() %}M_{\text{op}}{% end %} is a cryptographic fingerprint of the operator's last known fleet snapshot. The Merkle root {% katex() %}M_{\text{edge}}(t - \Delta_{\text{prop}}){% end %} is the fleet's actual state at the moment that snapshot was formed. If they differ, the operator was commanding against a fleet that no longer existed when the command arrived. A rejected command returns the Difference Map ({% term(url="#def-110", def="Difference Map: ranked, severity-tagged list of the state variables that diverged during partition. It is short and CRITICAL-first") %}Definition 110{% end %}) showing exactly what changed. It is a "your picture is stale, here is the update" signal, and the operator keeps full authority.

### Semantic Compression

<span id="def-107"></span>
The flip side of the Causal Barrier is the compression problem: if an operator receives raw telemetry from 47 drones, each emitting hundreds of sensor readings per second, the signal is lost in the noise. In {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %}, that stream reaches tens of thousands of readings per second *(illustrative value)*, unprocessable at the rate of generation. The Intent Health Indicator compresses the entire fleet state into three actionable labels.

**Definition 107** (Intent Health Indicator). *Let \\(\Sigma\\) be the space of raw telemetry vectors and {% katex() %}\Lambda = \{\text{Aligned},\, \text{Drifted},\, \text{Diverged}\}{% end %} the 3-state Intent Health space. The semantic compression function {% katex() %}f: \Sigma \to \Lambda{% end %} is:*

{% katex(block=true) %}
f(\sigma) = \begin{cases}
\text{Aligned}  & \text{if } \gamma(\sigma) \geq \gamma_{\text{high}} \text{ and no active healing} \\
\text{Drifted}  & \text{if } \gamma(\sigma) \geq 1 - \varepsilon \text{ and } (\gamma(\sigma) < \gamma_{\text{high}} \text{ or healing active}) \\
\text{Diverged} & \text{if } \gamma(\sigma) < 1 - \varepsilon
\end{cases}
{% end %}

*where \\(\gamma(\sigma)\\) is the semantic convergence factor ({% term(url="", def="Semantic Convergence Factor: fraction of merged state items with no policy violations. When this fraction is too low, violations accumulate faster than they can be resolved") %}Definition 5b{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-5b)) evaluated over telemetry \\(\sigma\\), {% katex() %}\gamma_{\text{high}}{% end %} is the high-confidence threshold, and \\(\varepsilon\\) is the convergence tolerance, with {% katex() %}\gamma_{\text{high}} > 1 - \varepsilon{% end %} so that exactly one case applies.*

*(\\(\\gamma(\\sigma)\\) here is the semantic convergence factor from [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-5b), distinct from the four \\(\\gamma\\) roles in [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md): discount factor ({% term(url="@/blog/2026-02-12/index.md#def-80", def="Adversarial Markov Game: defender healing and adversary jamming jointly set the regime transition rates. Both sides adapt") %}Definition 80{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-80)), EXP3 mixing weight, EXP3-IX exploration floor ({% term(url="@/blog/2026-02-12/index.md#def-81", def="EXP3-IX Algorithm: adversarial bandit with implicit exploration. Every arm keeps a nonzero selection probability") %}Definition 81{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-81)), and exploration inflation factor {% katex() %}\gamma_{\text{infl}}{% end %} ({% term(url="@/blog/2026-02-12/index.md#def-90", def="Safe-Greedy Algorithm: bandit variant that explores only actions passing the Safe Action Filter. Survival is preserved") %}Definition 90{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-90)).)*

> **Input source.** The Intent Health Indicator \\(f\\) computes semantic convergence \\(\\gamma(\\sigma)\\) from the fleet's current aggregated health reports, the gossip-propagated health vectors \\(H(t)\\) assembled via {% term(url="", def="Gossip Health Protocol: epidemic dissemination in which each node contacts random neighbors to propagate state. Expected convergence time grows with the logarithm of fleet size") %}Definition 24{% end %} ([Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#def-24)). The input \\(\\sigma\\) is the vector of all recent health observations received through gossip, and raw sensor streams never reach it. The compression treats \\(\\sigma\\) as a snapshot of fleet-level awareness, with individual sensor noise already averaged out by the gossip aggregation layer.

*Input signals: the per-node scalar health inputs used by this indicator are drawn from the {% term(url="@/blog/2026-01-29/index.md#def-55", def="Synthetic Health Metric: inferred measurement of a device-internal quantity the hardware does not report. It comes from a physical model of proxy signals") %}Synthetic Health Metric (Definition 55){% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-55).*

The 3-state compression maps directly to operator-actionable states. **Aligned** requires no intervention, **Drifted** warrants monitoring (healing protocols are active, [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md)), and **Diverged** requires immediate escalation ({% katex() %}\gamma < 1 - \varepsilon{% end %} means consensus has failed, {% term(url="", def="Semantic Convergence Factor: fraction of merged state items with no policy violations. When this fraction is too low, violations accumulate faster than they can be resolved") %}Definition 5b{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-5b)). The compression limits alert fatigue by suppressing the high-dimensional telemetry stream that operators cannot process at the rate of generation.

> The function \\(f\\) maps the current system state to a single health label that any upstream coordinator can consume without reading raw metrics. The edge node emits one word (Aligned, Drifted, or Diverged) once per MAPE-K tick in place of hundreds of sensor readings per second. An operator monitoring a 47-drone swarm sees 47 health labels in place of tens of thousands of raw readings per second. The compression keeps what the decision needs: Aligned means no action needed, Drifted means watch for escalation, and Diverged means act now.

**Connection to health monitoring**: The Intent Health Indicator is the operator-facing projection of the fleet health state from the {% term(url="@/blog/2026-01-22/index.md#def-24", def="Epidemic dissemination protocol in which each node contacts random neighbors to propagate state. Convergence time grows with the logarithm of fleet size") %}gossip{% end %} protocol of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md). The {% term(url="@/blog/2026-01-22/index.md#def-24", def="Epidemic dissemination protocol in which each node contacts random neighbors to propagate state. Convergence time grows with the logarithm of fleet size") %}gossip{% end %} layer provides \\(\gamma(\sigma)\\), and the compression layer translates it into human-actionable signal.

### L0 Physical Safety Interlock

<span id="def-108"></span>
**Definition 108** (L0 Physical Safety Interlock). *An L0 Physical Safety Interlock is a hardware-level circuit that enforces a safe-state transition independent of and prior to any software layer {{ cites(ref="4", refs="4, 14", title="Lee (2008). Cyber Physical Systems: Design Challenges. Ames et al. (2017). Control Barrier Function Based Quadratic Programs") }}, characterized by four properties. Non-programmability: the safe-state condition is wired in hardware. {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute with a shared Knowledge base. The four-phase autonomic control loop behind self-healing") %}MAPE-K{% end %} bypass: the circuit fires regardless of {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute with a shared Knowledge base. The four-phase autonomic control loop behind self-healing") %}MAPE-K{% end %} state or software health. Determinism: the transition time {% katex() %}T_{\text{L0}} < T_{\text{WD}}{% end %} (watchdog period) with no software path. Non-resettability from software: recovery from the L0 Physical Interlock requires physical human action.*

{% katex(block=true) %}
\text{L0Physical}(t) = \mathbb{1}\!\left[\exists\, p \in \mathcal{P}_{\text{phys}}:\ \text{HardCondition}(p,\, t)\right]
{% end %}

The L0 circuit trips the binary veto signal when any physical parameter crosses a wired threshold, independent of all software. The software watchdog reads {% katex() %}v(t){% end %} at each Execute tick and skips the tick when {% katex() %}v(t) = 1{% end %} to prevent thermal runaway from retrying commands to a fused actuator. Thresholds are set at manufacture, non-programmable from software and non-resettable without physical intervention. The L0 circuit must sit on a separate power rail from main compute, because a shared brownout can simultaneously defeat both the software watchdog and the physical interlock, eliminating the hardware safety backstop at the moment of maximum stress.

**Hold management**: the L0 interlock engages indefinitely until cleared, and only path (2) below clears it. Paths (1) and (3) apply to the reversible L0.5 pre-stage described below, where firmware faults are the usual cause of an indefinite hold. (1) A hardware watchdog timer {% katex() %}T_{\text{watchdog}} = 4\,\text{h}{% end %} *(illustrative value)* triggers a controlled power cycle if L0.5 remains engaged beyond \\(T_{\text{watchdog}}\\). (2) A physically present operator (with a hardware key or authenticated console) may perform an emergency release of L0 or L0.5 after verifying the triggering condition is resolved. (3) For GRIDEDGE and scheduled-operation deployments, an operator-scheduled release window for L0.5 may be pre-authorized with a minimum {% katex() %}T_{\text{hold,min}} = 30\,\text{min}{% end %} *(illustrative value)* before the scheduled operation.

**Why non-resettable?** If the L0 interlock were software-resettable, a corrupted MAPE-K loop or a sufficiently severe software fault could disable the interlock and re-enable a fused actuator, eliminating the safety guarantee precisely when it is most needed. Because reset requires physical human action, even complete software failure cannot bypass the safety boundary. The boundary plays the role in hardware that the Safe Operating Envelope (SOE) of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md) plays in software, the set of states where the Lyapunov stability criterion holds. The inter-tick safety gap identified in [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-25) (discrete-time certificate does not protect between sampling instants) is exactly why a hardware-layer backstop is mandatory for systems where failure propagates faster than \\(T_\\text{tick}\\).

**False-positive mitigation and L0.5 pre-stage.** L0 interlocks cannot be reversed from software, so false-positive rates must be validated below 1 per 10,000 operating hours *(illustrative value)* before deployment. To reduce false-positive risk, consider a reversible **L0.5 pre-stage**: reduced capability and no autonomous actuation, with no pyrotechnic or permanent lockout. L0.5 activates when any single trip circuit fires, and L0 activates only when two or more independent trip circuits agree. The two stages keep the hard stop for a condition confirmed by independent circuits and stop a single transient spike from permanently disabling a critical asset.

*where {% katex() %}\mathcal{P}_{\text{phys}}{% end %} is the set of monitored physical parameters (voltage, temperature, acceleration, arming signal). When {% katex() %}\text{L0Physical}(t) = 1{% end %}, the system enters {% katex() %}\mathcal{S}_{\text{phys}}{% end %}, a state that cannot be exited by any software command.*

**Example**: In {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle autonomous ground convoy in contested mountainous terrain. Active electronic warfare requires autonomous operation at every command level") %}CONVOY{% end %}, each ground vehicle carries a wired over-temperature cutoff on its drive motor: if the motor winding exceeds {% katex() %}185^{\circ}\text{C}{% end %} *(illustrative value)*, the circuit opens the power relay in under 2 ms, well below the 20 ms software watchdog period *(illustrative values)*, regardless of whether the autonomic control stack is running, hung, or actively sending drive commands. A software fault that saturates the motor controller cannot prevent the interlock from firing. Once the relay opens, no software command can close it until a technician resets the physical latch. This hard boundary makes the MAPE-K thermal-management loop a best-effort optimization with no safety role.

**Distinction from software watchdogs**: {% term(url="#def-108", def="L0 Physical Safety Interlock: hardware-enforced safety constraint that software cannot override. It is the last line of defense") %}Definition 108{% end %} is distinct from the Software Watchdog ({% term(url="", def="Software Watchdog Timer: hardware-backed countdown that forces a safe state if the control loop misses its check-in. It catches hangs") %}Definition 41{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-41)) and Terminal Safety State ({% term(url="@/blog/2026-01-29/index.md#def-53", def="Terminal Safety State: operating mode a node enters when the whole autonomic framework, MAPE-K included, has failed. L0 firmware selects it from remaining energy") %}Definition 53{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-53)). The Software Watchdog detects software failure and triggers a software response. The Terminal Safety State is a {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute with a shared Knowledge base. The four-phase autonomic control loop behind self-healing") %}MAPE-K{% end %} outcome. The L0 Physical Interlock bypasses the entire software stack: it fires because a physical condition was met, regardless of whether the software is functioning. Neither the {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute with a shared Knowledge base. The four-phase autonomic control loop behind self-healing") %}MAPE-K{% end %} loop nor a remote command can override it.

**Implementation examples**: Dead Man's Switch (DMS) circuits, hardware-enforced power cutoff, physically irreversible actuation (pyrotechnic separation, thermal runaway inhibitor). The interlock sits outside the autonomic control plane as the boundary condition that the autonomic control plane must never violate.

> **Cognitive Map**: The human-machine teaming section formalizes five constructs at the automation boundary. {% term(url="#prop-74", def="Predictive handover criterion: a design rule. Handover starts when autonomy confidence falls to a trigger above the failure floor. The margin is the confidence lost during the operator's recovery of situational awareness") %}predictive handover criterion{% end %} sets the lead time requirement: initiate handover before the safety floor is reached, by the SA reconstruction duration. {% term(url="#def-105", def="Asymmetric Trust Dynamics: operator trust falls by a large fraction after each failure. It climbs back slowly after each success") %}Definition 105{% end %} (Asymmetric Trust Dynamics) models slow trust build and fast trust loss, so the system cannot assume trust persists across incidents. {% term(url="#def-106", def="Causal Barrier: a human command is accepted only when the operator's Merkle root matches the fleet's root, allowing for propagation delay. Stale commands are rejected") %}Definition 106{% end %} (Causal Barrier) rejects commands issued against a state snapshot that no longer matches the fleet. {% term(url="#def-107", def="Intent Health Indicator: maps fleet health telemetry to one of three labels. The labels are Aligned, Drifted and Diverged") %}Definition 107{% end %} (Intent Health Indicator) compresses system state into an operator-consumable signal to prevent alert fatigue. {% term(url="#def-108", def="L0 Physical Safety Interlock: hardware-enforced safety constraint that software cannot override. It is the last line of defense") %}Definition 108{% end %} (L0 Physical Safety Interlock) is the absolute boundary: hardware-enforced, software-bypassing, mission-aborting, the constraint that makes all other autonomic guarantees credible.

---

## State-Delta Briefing and the Slow-Sync Handover

> {% term(url="#prop-74", def="Predictive handover criterion: a design rule. Handover starts when autonomy confidence falls to a trigger above the failure floor. The margin is the confidence lost during the operator's recovery of situational awareness") %}predictive handover criterion{% end %} specifies *when* to begin handover and leaves open *how* to execute it safely. At reconnection, the delta between the operator's mental model and actual system state is at its maximum, and presenting raw telemetry causes Mode Confusion (operator applies stale mental model to live data) and Automation Surprise (snap commands before SA reconstruction). The seven-step State-Delta Briefing protocol addresses this: compute per-variable divergence scores, rank them, impose a calibrated Shadow Mode observation window (read-only for duration {% katex() %}T = \min(T_{\max}, k \cdot \tau_{\text{partition}} \cdot D_{\text{norm}}){% end %}), present the Difference Map with at most {% katex() %}N_{\max} = 7{% end %} items, and gate write-access on explicit acknowledgment. Shadow Mode pre-loads Level 1 SA before the operator is shown what changed. The Shadow Mode duration \\(T\\) must be calibrated against actual operator SA reconstruction times. Setting \\(T\\) too short defeats the purpose, and the 120-second hard ceiling ({% katex() %}T_{\max}{% end %}) prevents pathological long partitions from producing indefinite lockouts.

{% term(url="#prop-74", def="Predictive handover criterion: a design rule. Handover starts when autonomy confidence falls to a trigger above the failure floor. The margin is the confidence lost during the operator's recovery of situational awareness") %}predictive handover criterion{% end %} establishes *when* to initiate {% katex() %}Q_{\text{delegated}} \to Q_{\text{command}}{% end %} transfer, conservatively before \\(\Psi(t)\\) reaches {% katex() %}\Psi_{\text{fail}}{% end %}, accounting for SA reconstruction time {% katex() %}\tau_{SA}{% end %}. It leaves open how to execute the transfer safely, which matters most for decisions past the {% term(url="", def="Decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. Past any threshold a human decides") %}judgment horizon{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-91), where a human must decide.

After a 47-minute {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} blackout, the swarm has autonomously re-planned routes, consumed fuel non-uniformly, rerouted through alternate corridors, and reassigned formation roles. The operator rejoining {% katex() %}Q_{\text{command}}{% end %} encounters a fleet that is functionally different from the one delegated. Without a structured transition, the operator either under-reacts (trusting the stale mental model) or over-reacts (issuing conflicting commands mid-maneuver). Both failure modes appear in aviation Mode Confusion incidents (Air France 447 in 2009 and Asiana 214 in 2013) where automation-to-manual handover caused loss of situational control.

The State-Delta Briefing protocol closes this gap in three stages: rank divergence, impose a calibrated observation window, then gate write-access on briefing acknowledgment.

<span id="def-109"></span>

**Definition 109** (State-Delta Briefing Protocol). Given pre-partition state \\(\Sigma(t_0)\\), post-partition state {% katex() %}\Sigma(t_{\text{reconnect}}){% end %}, and partition duration {% katex() %}\tau_{\text{partition}}{% end %}, the handover proceeds as follows.

*HLC dependency: the delta sequencing in this protocol relies on the Hybrid Logical Clock causal ordering properties established in {% term(url="@/blog/2026-02-05/index.md#prop-45", def="HLC Causal Ordering Properties: for any two events e1 and e2, if e1 causally precedes e2 then HLC(e1) < HLC(e2). HLC timestamps never decrease and advance on every send, receive or local event") %}Proposition 14{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#prop-45). Under HLC failure conditions (see Causal Barrier safe mode, above), delta sequencing falls back to physical timestamp ordering with a staleness flag appended to each delta record.*

**Step 1** (delta): For each state variable {% katex() %}i \in \{1,\ldots,N\}{% end %}, compute the normalized divergence score:

{% katex(block=true) %}
d_i = \left|\frac{\Sigma_i(t_{\text{reconnect}}) - \Sigma_i(t_0)}{\sigma_i}\right|
{% end %}

where \\(\sigma_i\\) is the operational spread (standard deviation) of variable \\(i\\) in normal operation. The divergence score \\(d_i\\) is dimensionless and comparable across heterogeneous state variables (fuel fraction, route deviation, formation index).

**Step 2** (rank): Sort variables by \\(d_i\\) descending to produce ranking {% katex() %}R = (d_{(1)} \geq d_{(2)} \geq \cdots \geq d_{(N)}){% end %}.

**Step 3** (norm): Compute the fleet divergence norm: {% katex() %}D_{\text{norm}}(t) = d_{(1)} = \max_i d_i{% end %}.

**Step 4** (shadow duration): Compute Shadow Mode duration:

{% katex(block=true) %}
T = \min\!\left(T_{\max},\; k \cdot \tau_{\text{partition}} \cdot D_{\text{norm}}(t)\right)
{% end %}

\\(T\\) scales with how long the partition lasted and how much the fleet diverged during it. A 5-minute partition with minimal divergence ({% katex() %}D_{\text{norm}} = 0.1{% end %}) gives {% katex() %}T = k \cdot 5 \cdot 0.1 = 0.5k{% end %} seconds, a brief observation window. A 47-minute partition with {% katex() %}D_{\text{norm}} = 0.8{% end %} gives {% katex() %}T = k \cdot 47 \cdot 0.8 = 37.6k{% end %} seconds, about 75 seconds at \\(k = 2\\). The formula scales the handover burden with briefing complexity. The {% katex() %}T_{\max}{% end %} cap prevents a 3-day partition with {% katex() %}D_{\text{norm}} = 0.5{% end %} at \\(k = 2\\) from producing a 72-minute lockout.

where \\(k\\) is a fleet-wide calibration constant and {% katex() %}T_{\max}{% end %} is a hard ceiling (nominally 120 s). When {% katex() %}\tau_{\text{partition}} \to 0{% end %} or {% katex() %}D_{\text{norm}} \to 0{% end %}, \\(T \to 0\\) and the briefing collapses to a direct handover.

**Calibrating \\(k\\).** The constant \\(k\\) is a fleet-wide calibration factor to be measured in operator trials. It represents how many seconds of SA reconstruction a human operator requires per minute of partition per unit divergence. Illustrative values: CONVOY (12 vehicles, trained operators) \\(k = 2.0\\), RAVEN (47 drones, high-stress scenario) \\(k = 2.8\\). Calibrate per operator cohort in pre-deployment trials. Default: \\(k = 2.0\\) if no trial data is available.

**Step 5** (Shadow Mode): For duration \\(T\\), write-access to {% katex() %}Q_{\text{command}}{% end %} is disabled. The operator observes {% katex() %}Q_{\text{delegated}}{% end %}'s intended next actions in real time, and the system narrates its reasoning via the Intent Health Indicator ({% term(url="#def-107", def="Intent Health Indicator: maps fleet health telemetry to one of three labels. The labels are Aligned, Drifted and Diverged") %}Definition 107{% end %}). No intervention is possible. This pre-loads Level 1 situational awareness (perception of current system behavior) before the Difference Map is shown.

**Step 6** (Difference Map): At \\(T\\) seconds, present \\(\Delta\Sigma(t)\\) ({% term(url="#def-110", def="Difference Map: ranked, severity-tagged list of the state variables that diverged during partition. It is short and CRITICAL-first") %}Definition 110{% end %}) to the operator: the top {% katex() %}N_{\max}{% end %} diverged variables, ranked by \\(d_i\\), severity-tagged, with pre- and post-partition values side by side.

**Step 7** (gate): {% katex() %}Q_{\text{command}}{% end %} activation requires explicit operator acknowledgment of the Difference Map. If CRITICAL-tier items remain unresolved, \\(T\\) extends by {% katex() %}T_{\text{ext}} = \min(T_{\max},\; k \cdot 30\,\text{s} \cdot |\text{CRITICAL}|){% end %}, where 30 s is the per-CRITICAL-item baseline extension and \\(k\\) acts as the operator-cohort multiplier, entering a second Shadow Mode cycle. This loop continues until all CRITICAL items are resolved or the operator accepts residual risk explicitly.

> **Re-partition during briefing**: If connectivity is lost while the system is in SHADOW_MODE or BRIEFING_PRESENTED state (i.e., before Q_COMMAND_ACTIVE clears), abort the current briefing and re-enter PARTITION state. The partial briefing is discarded. Upon the next reconnection, compute fresh \\(\Delta\Sigma(t)\\) from the updated partition endpoint and begin a new briefing. Commands queued during BRIEFING_PRESENTED are held unexecuted until the gate clears on the next successful briefing. Commands queued more than \\(\tau_{SA}\\) seconds before the gate clears are discarded as presumptively stale, because an operator's mental model formed before a second partition does not reflect the current fleet state.

> When a human operator regains connectivity after a partition, they cannot process the full fleet state. The briefing protocol identifies the minimum set of state changes that affect pending decisions, largest divergence and highest severity first. An operator briefed in this order can make time-critical decisions within seconds of reconnection, before the full state synchronization completes.

<span id="def-110"></span>

**Definition 110** (Difference Map). The **Difference Map** \\(\Delta\Sigma(t)\\) is the ranked, severity-tagged representation of state divergence at reconnection:

{% katex(block=true) %}
\Delta\Sigma(t) = \left\{\, \bigl(\text{var}_i,\; v^{\text{pre}}_i,\; v^{\text{post}}_i,\; \delta_i,\; r_i,\; s_i\bigr) : d_i > 0,\; r_i \leq N_{\max} \,\right\}
{% end %}

The Difference Map aims to bring the operator to Level 2 situational awareness (comprehension) in about 15 seconds *(illustrative value)*. The target needs both the {% katex() %}N_{\max} = 7{% end %} *(illustrative value)* item cap and CRITICAL-first ordering. At an assumed 1.5–3.0 s per item *(illustrative value)*, seven items take 10.5–21 s, and CRITICAL items take an assumed 4–6 s each *(illustrative value)*. These per-item times are working assumptions, and operators under time pressure are likely to be slower than in a quiet trial.

where {% katex() %}\text{var}_i{% end %} is the variable identifier, {% katex() %}v^{\text{pre}}_i = \Sigma_i(t_0){% end %}, {% katex() %}v^{\text{post}}_i = \Sigma_i(t_{\text{reconnect}}){% end %}, {% katex() %}\delta_i = v^{\text{post}}_i - v^{\text{pre}}_i{% end %}, \\(r_i\\) is divergence rank, and {% katex() %}s_i \in \{\text{CRITICAL},\, \text{WARN},\, \text{INFO}\}{% end %} is the severity tier.

Variables ranked beyond {% katex() %}N_{\max} = 7{% end %} are collapsed to an "\\(N - 7\\) additional changes" summary line. Because \\(d_i\\) is measured in standard deviations, severity tiers follow the same k-sigma structure as {% term(url="", def="Divergence Sanity Bound: per-peer Welford running estimate of state divergence. A peer whose divergence exceeds its mean by k standard deviations is flagged anomalous") %}Definition 33{% end %} of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#def-33) (Divergence Sanity Bound): CRITICAL for \\(d_i > 3\\), WARN for \\(d_i \in (1, 3]\\), INFO for \\(d_i \leq 1\\).

> The difference map answers "what changed while you were disconnected?" in decision-relevant order. Assets that moved outside their planned routes appear first, and assets within tolerance are suppressed. The operator sees only the delta, which reduces briefing time from minutes to seconds for large fleets.

The {% katex() %}N_{\max} = 7{% end %} cap reflects Miller's Law (working memory capacity \\(7 \pm 2\\) chunks) {{ cite(ref="15", title="Miller (1956). The Magical Number Seven, Plus or Minus Two") }}. Later work puts the capacity of working memory nearer four chunks {{ cite(ref="20", title="Cowan (2001). The Magical Number 4 in Short-Term Memory") }}, so 7 is the upper end of a defensible cap. Presenting more diverged variables simultaneously fragments attention and delays comprehension of the highest-priority items. The cap is a cognitive capacity constraint enforced by the protocol, and the data could support more.

Empirical validation of \\(N_\\text{max}\\) against your operator cohort under time-pressure conditions is recommended before finalizing this value. For operators with domain expertise, \\(N_\\text{max}\\) may be raised to 9 *(illustrative value)*, and for high-stress scenarios (RAVEN) it should be lowered to 5 *(illustrative value)* or fewer.

The handover state machine:

{% mermaid() %}
stateDiagram-v2
    [*] --> PARTITION
    PARTITION --> RECONNECT_DETECTED : connectivity restored
    RECONNECT_DETECTED --> SHADOW_MODE : compute delta-Sigma, start timer T
    SHADOW_MODE --> BRIEFING_PRESENTED : T elapsed
    BRIEFING_PRESENTED --> Q_COMMAND_ACTIVE : ack + no unresolved CRITICAL
    BRIEFING_PRESENTED --> SHADOW_MODE : CRITICAL unresolved, T extended
    Q_COMMAND_ACTIVE --> PARTITION : connectivity lost
    Q_COMMAND_ACTIVE --> [*]
{% end %}


<span id="prop-75"></span>

**Situation awareness target (estimate).** *Under the State-Delta Briefing Protocol (Definition 109) with Difference Map (Definition 110), if {% katex() %}|\Delta\Sigma(t)| \leq N_{\max} = 7{% end %} *(illustrative value)* and variables are sorted CRITICAL-first, a trained operator is expected to reach Level 2 Situational Awareness (comprehension of the current situation {{ cite(ref="18", title="Endsley (1995). Toward a Theory of Situation Awareness in Dynamic Systems") }}) within {% katex() %}T_{\text{brief}} \approx 15{% end %} *(illustrative value)* seconds, independently of partition duration {% katex() %}\tau_{\text{partition}}{% end %}.*

*Why it is an estimate.* The arithmetic is {% katex() %}15\,\text{s} / 7\,\text{items} \approx 2.1\,\text{s}{% end %} per item. Against the assumed 1.5–3.0 s per item, the 15 s target needs a rate of at most 2.1 s per item, and an operator at the slow end (3.0 s) needs 21 s for seven items, so the target is an expectation for a trained operator under moderate load and no bound. Severity-first ordering puts CRITICAL items in the first 4–6 seconds, so the highest-priority variables reach Level 2 SA before the 15-second mark. Shadow Mode (Step 5) pre-loads Level 1 SA during the observation window, so Difference Map comprehension begins with perceptual context already established. Partition duration {% katex() %}\tau_{\text{partition}}{% end %} affects \\(T\\) ({% term(url="#def-109", def="State-Delta Briefing Protocol: seven-step handover at reconnection. It ranks divergence and holds the operator in a read-only Shadow Mode. It then shows the Difference Map and gates command on acknowledgment") %}Definition 109{% end %} Step 4) but not {% katex() %}T_{\text{brief}}{% end %}: longer partitions produce longer Shadow Mode intervals that absorb divergence perception incrementally, and the Difference Map reading time stays the same.

> {% katex() %}T_{\text{brief}} \approx 15{% end %} seconds expresses what the partition cost the operator as comprehension time. Whether the partition lasted 5 minutes or 5 hours, a correctly structured briefing is expected to take about 15 seconds to bring the operator to Level 2 SA, because the briefing shows the decision-relevant part of the delta between what the operator knew at partition start and what the fleet is at reconnection. The target holds only when at most {% katex() %}N_{\max} = 7{% end %} items are shown CRITICAL-first, and violating either condition extends {% katex() %}T_{\text{brief}}{% end %}.

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} calibration.** Partition duration {% katex() %}\tau_{\text{partition}} = 47{% end %} minutes *(illustrative value)*. Post-reconnection divergences: fuel consumption 40% above plan ({% katex() %}d_{(1)} = 2.1{% end %} *(illustrative value)*), route sector deviation ({% katex() %}d_{(2)} = 1.4{% end %} *(illustrative value)*), formation lead reassigned ({% katex() %}d_{(3)} = 0.9{% end %} *(illustrative value)*): two WARN, one INFO, and no CRITICAL.

With the RAVEN calibration \\(k = 2.8\\) *(illustrative value)*, Shadow Mode duration {% katex() %}T = \min(120,\; 2.8 \times 47 \times 2.1) = \min(120,\; 276) = 120{% end %} seconds *(illustrative value)*, so the hard ceiling binds. The operator observes 120 seconds *(illustrative value)* of autonomous operation, receives a 3-item Difference Map (two WARN, one INFO), acknowledges, and gains {% katex() %}Q_{\text{command}}{% end %}. Total reconnect-to-active-command time: about 135 seconds *(illustrative value)*. The 15-second SA target applies to the Difference Map reading step alone, and Shadow Mode absorbs the divergence perception load during the preceding observation window.

The state-delta briefing section solves the handover quality problem. The protocol converts a potentially dangerous cold handover into a structured warm transition: divergence is ranked ({% term(url="#def-109", def="State-Delta Briefing Protocol: seven-step handover at reconnection. It ranks divergence and holds the operator in a read-only Shadow Mode. It then shows the Difference Map and gates command on acknowledgment") %}Definition 109{% end %} Steps 1–3), an observation window is computed and enforced (Steps 4–5), and write-access is gated on briefing acknowledgment (Steps 6–7).

The {% term(url="#prop-75", def="Situation awareness target: with at most 7 diverged variables sorted CRITICAL-first, a trained operator should reach Level 2 situation awareness in about 15 seconds. This is an estimate") %}situation awareness target{% end %} estimates that Difference Map comprehension reaches Level 2 SA in about 15 seconds when {% katex() %}N_{\max} = 7{% end %} and CRITICAL items come first. Partition duration affects Shadow Mode length and leaves briefing reading time unchanged. The RAVEN calibration shows the protocol in numbers: 47-minute *(illustrative value)* partition, 120-second *(illustrative value)* shadow mode (the ceiling), 3-item Difference Map, about 135 seconds *(illustrative value)* total to active command.

> **Empirical status**: The {% katex() %}T_{\text{brief}} \approx 15\,\text{s}{% end %} target rests on assumed per-item processing times, and the \\(N_{\max} = 7\\) cap rests on Miller's working-memory estimate. Neither has been measured with operators of this protocol. The 2.1 s per-item rate assumes a trained operator under moderate cognitive load. High-stress scenarios ({% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} combat) may raise per-item processing time to 4–6 s, implying a 28–42 s briefing window that operator trials should check before \\(N_{\max}\\) is set for each deployment context.

The 15-second target assumes a trained operator under moderate cognitive load. In high-stress scenarios (contested partition with simultaneous active threats), per-item processing time can rise from 2.1 s *(illustrative value)* to 4–6 s *(illustrative value)*, extending the briefing to 28–42 s *(illustrative value)* for \\(N_{\max} = 7\\) items. The Shadow Mode pre-load behind the 15-second target works only if the operator attends to the autonomous system during the observation window and is not managing concurrent out-of-band communications.

---

## The Limits of Constraint Sequence

> The constraint sequence framework is a powerful prescriptive tool, but like all frameworks it has validity boundaries. Applied outside those boundaries, it produces incorrect sequencing recommendations, and a system built on the wrong sequence fails in ways that are expensive to diagnose, because the framework itself provided the false confidence. Three responses address this. The first enumerates the structural failure modes of the framework itself (novel constraints, circular dependencies, resource constraints, and time constraints). The second establishes where engineering judgment must supplement formal derivation. The third translates the framework's three foundational mathematical constraints (clock discipline, resource floor, stability envelope) into production-observable early-warning signals that detect approach to a validity boundary before the boundary is crossed. The framework's power is that it converts architectural sequencing from judgment to derivation. Its weakness is that it assumes the prerequisite graph is stable and acyclic, and that the three structural constraints hold throughout operation. The three structural signals address the second assumption and leave the first open: in a genuinely novel deployment environment where the graph itself is wrong, no signal can fire that the model was not designed to measure.

Every framework has boundaries. The {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} is powerful within its scope, and correct application starts from knowing where that scope ends.

### Where the Framework Fails

**Novel constraints**: The framework assumes constraints are known. Unknown unknowns, constraints that weren't anticipated, aren't in the graph. When a novel constraint emerges, the sequence must be updated.

Example: A new adversary capability (sophisticated RF interference) creates a constraint not in the original graph. The team must add the constraint, identify its prerequisites, and re-evaluate the sequence.

**Circular dependencies**: Some capabilities genuinely depend on each other at runtime even when the development prerequisite graph is acyclic. The precise failure mode is a cold-start deadlock. Monitor waits for Resource Manager to allocate CPU before it can run, Resource Manager waits for Healer to release runaway processes before it can stabilize budgets, and Healer waits for Monitor to provide a diagnosis before it acts. All three block, and the system cannot boot.

The {% term(url="#prop-66", def="Valid sequence existence: a valid constraint sequence exists exactly when the prerequisite graph is acyclic. A topological sort finds one") %}valid-sequence condition{% end %} is untouched by this, because it applies to the acyclic *capability development* graph. The runtime component graph is a different object, and the cold-start bootstrap earlier in this post resolves its cycle.

**Resolution: L0 isolation breaks the runtime cycle.** {% term(url="", def="Dependency Isolation Requirement: each capability level depends only on equal or lower levels. L0 depends on nothing above it") %}Definition 18{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-18) gives each component a zero-dependency L0 variant, and the bootstrap brings every L0 variant up before the L1+ MAPE-K loops start. With L0 isolated, the {% term(url="@/blog/2026-01-15/index.md#prop-8", def="Hardened Hierarchy Fail-Down: under dependency isolation, a failing capability level cannot take down a lower level") %}hardened hierarchy fail-down{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#prop-8) applies to the runtime cycle, so a deadlock among the L1+ components cannot cascade below L0.

**Development-time circular dependencies**: two *capabilities* that depend on each other for validation as well as runtime operation require a different resolution. Self-measurement quality depends on communication reliability (gossip needs a working channel), and communication reliability depends on self-measurement (detecting and healing bad links). These cycles can't be serialized. Resolution: derive initial approximations {% katex() %}\hat{S}^{(0)}{% end %}, {% katex() %}\hat{C}^{(0)}{% end %} from simulation or design specifications, develop each assuming the other's initial approximation, then iterate until successive estimates change less than a predefined tolerance (e.g., 1% of threshold value *(illustrative value)*). The iteration is expected to converge while the coupling is weak, and self-measurement quality and communication quality are weakly coupled at initialization: neither depends strongly on the other until the system approaches operational load.

**Resource constraints**: Sometimes you can't afford the proper sequence. Budget, time, or capability limits may force shortcuts.

Example: A team has 6 months to deliver. The proper sequence requires 12 months. They must make risk-informed decisions about which phases to abbreviate.

Mitigation: Document the shortcuts. Know what risks you're accepting. Plan to revisit abbreviated phases when resources allow.

**Time constraints**: Mission urgency may require deployment before the sequence is complete.

Example: An emerging threat requires rapid deployment. The system passes Phase 2 but Phase 3 is incomplete.

Mitigation: Deploy with documented limitations. Restrict operations to validated {% term(url="@/blog/2026-01-15/index.md#term-capability-level", def="Operational capability tier from heartbeat-only survival at the base level to full fleet integration at the top. Each level requires a minimum connectivity and draws more energy than the level below") %}capability levels{% end %}. Continue validation in parallel with operations.

### Engineering Judgment

The meta-lesson: **every framework has boundaries**. The {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} is a tool, and the edge architect must know when to follow the framework and when to adapt it.

Signs the framework doesn't apply include: constraints that don't fit the graph structure, validation criteria that can't be defined, resources insufficient to permit proper sequencing, and novel situations not anticipated by the framework.

When these signs appear, engineering judgment must supplement the framework. The framework provides structure, and judgment provides adaptation.

**{% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}Anti-fragile{% end %} insight**: Framework failures improve the framework. Each case where the {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} didn't apply is an opportunity to extend it. Document exceptions. Analyze root causes. Update the framework for future use.

### Three Structural Signals

The three constraints established in [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md) (clock drift, resource floor, and stability under mode-switching) each have observable early-warning signals in production. These signals matter because of the framework's boundary. By the time a formal guarantee is violated, the system is already failing. Monitoring the approach to violation gives the autonomic loop, and the operator, time to act while the formal tools still apply.

**Clock drift.** Every node records the per-exchange deviation between its own {% term(url="@/blog/2026-02-05/index.md#def-61", def="Hybrid logical clock combining physical time and a logical counter. It orders events causally across partitioned nodes without synchronized wall clocks") %}Hybrid Logical Clock{% end %} (HLC, {% term(url="", def="Hybrid Logical Clock (HLC): clock combining physical and logical timestamps. It keeps causal order without NTP") %}Definition 61{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-61)) watermark and each peer's. The {% term(url="@/blog/2026-01-22/index.md#def-26", def="Age of an observation, the time elapsed since it was made. Its uncertainty grows with this age according to the underlying state dynamics") %}staleness{% end %} bound {% katex() %}\tau_{\max}{% end %} from the {% term(url="@/blog/2026-01-22/index.md#prop-14", def="Maximum Useful Staleness: age beyond which accumulated uncertainty is too wide for the required precision. Older readings mislead") %}maximum useful staleness bound{% end %} of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#prop-14) assumes clock discipline holds. When per-node estimated drift rate {% katex() %}\hat{\delta}_i{% end %} exceeds twice the hardware specification {% katex() %}\delta_{\max}^{\text{spec}}{% end %}, the partition duration accumulator {% katex() %}T_{\text{acc}}{% end %} ({% term(url="", def="Partition Duration Accumulator: contiguous time spent in the Denied regime. It resets when the partition ends and feeds threshold adaptation and the Weibull Circuit Breaker") %}Definition 15{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-15)) will drive the node past the Drift-Quarantine Re-sync trigger ({% term(url="@/blog/2026-02-05/index.md#def-63", def="Drift-Quarantine Re-sync Protocol: procedure for re-integrating a node whose HLC drifted beyond the Clock Trust Window. It follows long partitions") %}Definition 63{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-63)) before the next maintenance window, meaning causal ordering under {% term(url="@/blog/2026-02-05/index.md#prop-45", def="HLC Causal Ordering Properties: HLC keeps the happens-before relation, and an HLC timestamp leads physical time by at most the fleet clock skew") %}Proposition 14{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#prop-45) cannot be verified for observations made during that gap.

| Signal | Nominal | Alert | Response |
| :--- | :--- | :--- | :--- |
| Per-exchange HLC deviation {% katex() %}\Delta l_{ij}{% end %} | {% katex() %}\leq \varepsilon + \tau_{\max}{% end %} | {% katex() %}> \varepsilon + \tau_{\max}{% end %} | Trigger Drift-Quarantine (Definition 63 of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-63)) immediately |
| Estimated drift rate {% katex() %}\hat{\delta}_i{% end %} | {% katex() %}< \delta_{\max}^{\text{spec}}{% end %} | {% katex() %}> 2\delta_{\max}^{\text{spec}}{% end %} | Schedule NTP sync, increase gossip fanout |
| Fleet fraction with unresolved HLC divergence | {% katex() %}< 5\%{% end %} | {% katex() %}\geq 10\%{% end %} | Fleet-wide clock discipline failing, escalate to operator |

**Adaptation**: When the 10% *(illustrative value)* threshold fires, halve the gossip interval for all affected node classes to propagate corrected watermarks. Any node for which {% katex() %}\Delta l_{ij} > \varepsilon + \tau_{\max}{% end %} is excluded from the {% term(url="@/blog/2026-02-05/index.md#def-58", def="Conflict-free Replicated Data Type. Its merge is commutative, associative and idempotent. Replicas converge without coordination") %}CRDT{% end %} merge path (the HLC-aware merge of {% term(url="", def="HLC-Aware CRDT Merge Function: CRDT merge ordered by HLC timestamps. It resolves conflicts even when clocks have drifted") %}Definition 62{% end %} in [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-62) is invalidated by drift beyond \\(\varepsilon\\)) until re-sync completes.

> {% katex() %}\hat{\delta}_i{% end %} measures how fast node \\(i\\)'s clock is drifting, to be compared with what the hardware specification allows. A 100 ppm *(illustrative value)* crystal drifts by at most 0.1 ms per second, and a reading of 0.25 ms per second *(illustrative value)* means the crystal is degrading. The alert at {% katex() %}2\delta_{\max}^{\text{spec}}{% end %} fires when drift is well past the specification, before the staleness bound {% katex() %}\tau_{\max}{% end %} is breached. For an {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh at a forward base. It keeps autonomous threat detection running under sustained jamming and denied external communications") %}OUTPOST{% end %} node with {% katex() %}T_{\text{acc}} = 30{% end %} minutes *(illustrative value)* into a partition: at 100 ppm *(illustrative value)* nominal, HLC divergence is negligible, and at 250 ppm *(illustrative value)* measured, logical timestamps are diverging at a rate that will exceed \\(\varepsilon\\) within the partition window. Caught early, the drift lets Drift-Quarantine complete a re-sync at the next brief connectivity window, before the divergence surfaces at full reconciliation time.

**Resource floor.** The composite resource availability \\(R(t)\\) ({% term(url="", def="Resource State: normalized composite of battery charge, free memory and idle CPU between zero and one. Falling below 0.2 triggers survival mode regardless of connectivity state") %}Definition 1{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-1)) has a critical threshold {% katex() %}R_{\text{crit}} \approx 0.2{% end %} *(threshold: requires deployment calibration)* at which survival-mode shedding activates. The operationally important threshold is earlier. The {% term(url="#prop-68", def="Autonomic overhead bound: the autonomic ceiling equals total resources minus the minimum mission requirement") %}autonomic overhead bound{% end %} sets the autonomic overhead ceiling {% katex() %}R_{\text{autonomic}}^{\max} = R_{\text{total}} - R_{\text{mission}}^{\min}{% end %}. Below {% katex() %}R(t) = 1.75\,R_{\text{crit}} \approx 0.35{% end %} *(illustrative value)*, the healing planner's action feasibility constraint {% katex() %}g_2(a):\, \text{Cost}(a) \leq R_{\text{available}}{% end %} begins rejecting Severity 2 and above actions ({% term(url="", def="Healing Action Severity: score between zero and one equal to irreversibility times impact scope. Actions above 0.8 are high-severity") %}Definition 44{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-44)). The system is above {% katex() %}R_{\text{crit}}{% end %} but already healing-impaired.

| Signal | Nominal | Pre-critical | Emergency |
| :--- | :--- | :--- | :--- |
| \\(R(t)\\) resource availability *(illustrative thresholds)* | {% katex() %}> 0.35{% end %} | {% katex() %}[0.20,\, 0.35]{% end %} | {% katex() %}< 0.20{% end %} |
| Autonomic fraction {% katex() %}R_{\text{autonomic}} / R_{\text{total}}{% end %} | {% katex() %}< 20\%{% end %} | {% katex() %}20\text{--}30\%{% end %} | {% katex() %}> 30\%{% end %} |
| Healing actions rejected by \\(g_2\\) in last 10 ticks | 0 | {% katex() %}\geq 2{% end %} | Healing loop operationally dysfunctional |

**Adaptation**: At {% katex() %}R(t) \in [0.20, 0.35]{% end %}, apply Resource Priority Matrix ({% term(url="", def="Resource Priority Matrix: table of which resource classes preempt others during survival-mode shedding. It prevents priority inversion") %}Definition 43{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-43)) pre-emptive shedding before reaching {% katex() %}R_{\text{crit}}{% end %}. Shed Severity 4 logging state first (no safety invariant), then reduce anti-fragile learning weight updates, then compress the {% term(url="@/blog/2026-01-22/index.md#def-24", def="Epidemic dissemination protocol in which each node contacts random neighbors to propagate state. Convergence time grows with the logarithm of fleet size") %}gossip{% end %} table to active-only peers (drop nodes not contacted within {% katex() %}2\tau_{\max}{% end %}), and finally suspend non-critical measurement threads. Severity 1 and 2 healing mechanisms are shed last. A controlled descent through the pre-critical zone preserves more healing capacity at {% katex() %}R_{\text{crit}}{% end %} than an uncontrolled drop that arrives there without budget for any healing action.

> {% katex() %}R(t) = 0.35{% end %} is a *warning horizon*, still short of danger. On a 500 mW *(illustrative value)* edge device where {% katex() %}R_{\text{mission}}^{\min} = 350{% end %} mW *(illustrative value)*, the autonomic ceiling is 150 mW *(illustrative value)*. Read against that ceiling as a fraction, {% katex() %}R(t) = 0.35{% end %} leaves the autonomic layer about 52 mW *(illustrative value)* (\\(0.35 \times 150\\) mW) above the mission draw, which is still covered: the autonomic functions have lost about two thirds of their budget, and little margin remains above L0. At this point, any healing action whose radio and compute cost exceeds the remaining 52 mW, such as one that coordinates with a peer over a high-power link, will fail its {% katex() %}g_2{% end %} feasibility check. Pre-emptive shedding starting at {% katex() %}R(t) = 0.35{% end %} preserves the guarantee of the {% term(url="@/blog/2026-01-29/index.md#prop-21", def="Healing Deadline: healing must finish within the time to criticality minus a safety margin") %}healing deadline{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-21) for the Severity 1 actions that remain within budget. Waiting for {% katex() %}R_{\text{crit}}{% end %} means those Severity 1 actions compete with mission survival for the same depleted resource pool.

**Stability under mode-switching.** {% term(url="", def="Closed-Loop Healing Stability: controller gain must stay below a delay-dependent ceiling. Above it the healing loop oscillates and does not converge") %}Proposition 10{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-22) establishes the stable gain ceiling {% katex() %}K < 1/(1 + \tau/T_{\text{tick}}){% end %} for the MAPE-K loop. {% katex() %}T_{\text{tick}}{% end %} is mode-dependent: lower capability levels increase the tick interval to conserve compute, which by itself raises the ceiling. The ceiling tightens when the feedback delay \\(\tau\\) grows faster than \\(T_{\text{tick}}\\), so a gain \\(K\\) calibrated at L3 may be above the ceiling at L1. Degraded connectivity raises effective feedback delay \\(\tau\\) through the stochastic delay distribution of {% term(url="@/blog/2026-01-29/index.md#def-37", def="Stochastic Transport Delay Model: one-way delay modeled per regime. It is log-normal when connected or degraded and Pareto when contested") %}Definition 37{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-37). In the contested regime the P99 delay can be about seven times the mean *(illustrative value)*, per the gain schedule under stochastic delay in [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-23), which collapses the safe gain envelope toward zero for remote Severity 2+ actions.

| Signal | Nominal | Alert | Response |
| :--- | :--- | :--- | :--- |
| Gain-delay product {% katex() %}K \cdot \tau / T_{\text{tick}}{% end %} *(illustrative thresholds)* | {% katex() %}< 0.7{% end %} | {% katex() %}> 0.85{% end %} | Reduce \\(K\\) by 30%, restrict to Severity \\(\leq 1\\) healing |
| Mode transition rate relative to dwell bound | {% katex() %}< 1/\tau_{\text{dwell\_min}}{% end %} | {% katex() %}\geq 4/\tau_{\text{dwell\_min}}{% end %} | SMJLS dwell condition violated, halt capability transitions |
| Healing actions increasing net error after execution | 0 | {% katex() %}\geq 1{% end %}/hour | Lyapunov condition failing, reduce \\(K\\) immediately |

**Adaptation**: When the gain-delay alert fires, reduce \\(K\\) by 30% *(illustrative value)* and restrict the healing planner to Severity \\(\leq 1\\) actions. At high delay variance, higher-severity interventions exceed the robust gain bound of the gain schedule under stochastic delay in [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-23) and are more likely to overshoot than converge. If mode transitions are violating the dwell condition, extend {% katex() %}\tau_{\text{dwell\_min}}{% end %} by \\(2\times\\) *(illustrative value)* to restore the mean-square stability condition of the SMJLS proof before authorizing the next transition.

> {% katex() %}K \cdot \tau / T_{\text{tick}}{% end %} is the dimensionless load on the stability margin of {% term(url="@/blog/2026-01-29/index.md#prop-22", def="Closed-Loop Healing Stability: controller gain must stay below a delay-dependent ceiling. Above it the healing loop oscillates and does not converge") %}Proposition 10{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-22): how much of the safe gain envelope the current parameters are consuming. For \\(\tau\\) well above \\(T_{\text{tick}}\\) it is close to {% katex() %}K(1 + \tau/T_{\text{tick}}){% end %}, the quantity Proposition 10 of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-22) keeps below 1. At 0.7, there is 30% margin remaining, enough buffer for delay spikes in the Degraded regime. At 0.85, a single P99 delay event in the Contested regime brings the effective gain product above 1.0 and the loop becomes transiently unstable. The mode-transition alert is the second line: the SMJLS stability proof assumes the system stays in one mode long enough for the error signal to decay before the next switch. At four transitions per dwell interval, each switch's error compounds before it can decay. A system that is technically above {% katex() %}R_{\text{crit}}{% end %} and within {% katex() %}\tau_{\max}{% end %} can have completely lost its healing convergence guarantee through the stability margin alone, and these two signals detect that state before the failure manifests.

**Composite early-warning.** Define the structural signal count:

{% katex(block=true) %}
\Gamma(t) = \mathbf{1}\!\left[\hat{\delta} > 2\delta_{\max}^{\text{spec}}\right] + \mathbf{1}\!\left[R(t) < 1.75\,R_{\text{crit}}\right] + \mathbf{1}\!\left[K \cdot \tau / T_{\text{tick}} > 0.85\right]
{% end %}

{% katex() %}\Gamma(t) \in \{0,1,2,3\}{% end %}. 0 is nominal. 1 means one structural constraint is approaching its validity boundary. 2 means two constraints are converging simultaneously: halt {% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}anti-fragile{% end %} learning updates and notify the operator. 3 means all three are approaching simultaneously: enter {% katex() %}\mathcal{L}_0{% end %} survival mode, freeze all policy updates, escalate immediately.

> {% katex() %}\Gamma = 2{% end %} is a *precondition alert*, raised before anything has failed. The formal guarantees of the maximum useful staleness bound of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#prop-14), Proposition 10 of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-22) and the autonomic overhead bound each require their respective structural constraint to hold. At {% katex() %}\Gamma = 2{% end %}, two are simultaneously outside their valid range. The system may still appear functional by observation, but the theoretical foundation that guarantees convergence is no longer intact on two dimensions at once. {% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery") %}Anti-fragile{% end %} learning in this state updates policies from data the framework's assumptions no longer vouch for, so halting updates at {% katex() %}\Gamma = 2{% end %} maintains the epistemic validity of the learning loop. For a {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} swarm reading {% katex() %}\Gamma = 2{% end %} after 30 minutes *(illustrative value)* of contested partition, drifting clocks and a tightening gain ceiling simultaneously, the two constraints interact. Clock drift degrades the staleness estimates the healing planner uses to assess whether observations are fresh enough to act on, and acting on stale observations under a constrained gain bound compounds both violations.

**Three failure modes no signal can prevent.** Even with all three monitors instrumented, certain degradations lie permanently outside the autonomic loop's reach:

Partial flash write on power failure is detectable after the fact by a gap in the hash chain ({% term(url="#def-129", def="In-Place Hash Chain: SipHash-2-4 running chain on a 16-byte state register. It uses no heap") %}Definition 129{% end %}, In-Place Hash Chain) without corresponding anomaly events, so the chain diverges without cause. Recovery requires human-initiated state rebuild. No autonomic mechanism can reconstruct a pre-write state from a partial record, because the partial record no longer contains the information.

Simultaneous all-partition quorum deadlock occurs when every node in the fleet reaches {% katex() %}R_{\text{crit}}{% end %} simultaneously and no node has sufficient resources to initiate recovery coordination. Prevention requires a pre-provisioned lightweight coordinator node whose L0 footprint survives below {% katex() %}R_{\text{crit}}{% end %}. This is a provisioning-time architectural decision, and \\(\Gamma\\) cannot trigger it at runtime because runtime resources have run out.

Framework assumption violations in novel deployment environments arise because all three signals assume the framework's structural model is correct for the deployment context. In a genuinely novel environment (a hardware platform, RF signature, or adversarial capability not represented in any prior deployment), all three signals may read nominal while the system degrades along an unmeasured dimension. The {% term(url="", def="Stress-Information Duality: the information in a stress event is the negative log of its probability. Rarer partitions carry more information") %}stress-information duality{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#prop-57) applies directly: the first field deployment in a novel environment carries maximum information precisely because the models are most wrong. Instrument exhaustively. Validate every formal bound against field data before trusting any guarantee. The {% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}anti-fragility{% end %} coefficient {% katex() %}\mathbb{A}{% end %} measured across the first month of operational deployment is the first empirical check on the propositions of this series.

All three are human-action problems. The \\(\Gamma\\) score gives the autonomic loop everything it can act on. The three failure modes mark where it stops, precisely where the {% term(url="@/blog/2026-02-12/index.md#def-91", def="Decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. Past any threshold a human decides") %}judgment horizon{% end %} ({% term(url="", def="Judgment Horizon: decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. A decision past any threshold goes to a human") %}Definition 91{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-91)) begins.

> **Cognitive Map**: The limits section closes the loop on the constraint sequence framework, and immediately turns its own limits into instruments. Four boundary conditions mark where the framework fails: novel constraints missing from the graph, circular runtime dependencies, resource limits that rule out the proper sequence, and mission deadlines that arrive before the sequence is complete. Engineering judgment fills those gaps, and the anti-fragile insight converts each framework failure into an extension opportunity. The three structural signals then translate the framework's mathematical assumptions directly into production-observable metrics: HLC deviation for the clock-drift constraint, composite \\(R(t)\\) for the resource floor, and gain-delay product for the stability envelope. The composite \\(\Gamma(t)\\) integrates all three into a single early-warning number: at \\(\Gamma = 2\\), two formal guarantees are simultaneously outside their validity range and anti-fragile learning must pause, and at \\(\Gamma = 3\\), survival mode is the only valid response. The three unfixable failure modes mark the absolute boundary where \\(\Gamma\\) ends and human authority begins: the judgment horizon as a production engineering observable.

---

## Composed Failure: Power + Partition + Clock Drift

The hardest failure scenario in this framework (simultaneous power degradation, network partition, and clock drift) requires coordinating mechanisms from across all preceding definitions. The following protocol integrates them into a single executable sequence.

**Preconditions.** A node enters composed failure when all three conditions hold simultaneously: battery \\(B(t) < B_{\text{crit}}\\) (below its critical threshold), partition active with \\(C(t) = 0\\), the Denied regime ({% term(url="", def="Connectivity State: continuous measure of current network reachability. It runs from denied to fully connected") %}Definition 5{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-5)), and clock drift {% katex() %}\delta_{\text{HLC}}(t) > \delta_{\text{max}}{% end %} (exceeding HLC tolerance from {% term(url="", def="Hybrid Logical Clock: clock combining physical and logical timestamps. It keeps causal order without NTP") %}Definition 61{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-61)).

**Protocol (execute in order)**:

The first step is the L0 gate: evaluate the {% term(url="@/blog/2026-01-29/index.md#prop-37", def="Weibull Circuit Breaker: fires when partition duration exceeds the P95 Weibull quantile. The node drops to a safe posture") %}Weibull circuit breaker{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-37) and, if \\(T_{\text{acc}} \geq P_{95}\\) partition duration, enter the L0 survival posture (\\(q_i = L0\\)) and halt. This posture is distinct from the software-level terminal safety state (see [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-53)) and from the L0 physical interlock ({% term(url="#def-108", def="L0 Physical Safety Interlock: hardware-enforced safety constraint that software cannot override. It is the last line of defense") %}Definition 108{% end %}), which fires only on wired physical conditions. This step has absolute priority.

The second step is the MVS floor: apply {% term(url="", def="Minimum Viable System: smallest set of subsystems that keeps the core mission running. Capability is reduced") %}Definition 50{% end %} (Minimum Viable System) of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-50) to compute the reduced service set \\(S_{\text{MVS}}\\) and suspend all non-MVS healing actions.

The third step is clock isolation: freeze HLC advancement ({% term(url="", def="Hybrid Logical Clock: clock combining physical and logical timestamps. It keeps causal order without NTP") %}Definition 61{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-61)), accept no causal updates, and buffer incoming state deltas with a timestamp of \\(t_{\text{freeze}}\\) until drift resolves.

The fourth step is resource triage: apply {% term(url="", def="Resource Priority Matrix: table of which resource classes preempt others during survival-mode shedding. It prevents priority inversion") %}Definition 43{% end %} (Resource Priority Matrix) of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-43) under the constraint \\(B(t) < B_{\text{crit}}\\), reduce the autonomic overhead budget ({% term(url="", def="Autonomic Overhead Power Map: sustained power draw of the autonomic tasks at each capability level. It splits radio and compute and excludes the payload") %}Definition 51{% end %}) to its minimum viable allocation, and suspend EXP3-IX arm evaluation ({% term(url="", def="EXP3-IX Algorithm: adversarial bandit with implicit exploration. Every arm keeps a nonzero selection probability") %}Definition 81{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-81)) if remaining CPU budget falls below \\(C_{\text{min}}\\).

The fifth step is the safe action default: while the second through fourth steps are active, all decisions default to the {% term(url="@/blog/2026-02-12/index.md#def-89", def="Safe Action Filter: removes any bandit action whose gain times delay reaches the pi/2 limit. Unstable actions never run") %}Safe Action Filter{% end %} ({% term(url="", def="Safe Action Filter: removes any bandit action whose gain times delay reaches the pi/2 limit. Unstable actions never run") %}Definition 89{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-89)) and no exploratory arms are evaluated.

The sixth step is the exit condition (all three must clear):
   - \\(B(t) \geq B_{\text{nominal}}\\) (battery recovers to nominal)
   - Partition ends: \\(C(t) > 0\\)
   - {% katex() %}\delta_{\text{HLC}}(t) \leq \delta_{\text{max}} / 2{% end %} (drift falls to half the tolerance threshold, and the hysteresis prevents oscillation)

   **Clock synchronization guard**: Exit condition is evaluated only after clock synchronization has been re-established (step 3 completion). A node in step 3 (clock isolation) cannot evaluate or satisfy the step 6 exit criterion until sync recovery. The {% katex() %}\delta_{\text{HLC}}(t) \leq \delta_{\text{max}} / 2{% end %} criterion is therefore gated on step 3 completion and cannot be satisfied while HLC advancement remains frozen.

   If any exit criterion cannot be evaluated within \\(W_{\text{max}}\\) due to resource exhaustion (step 4), the system remains in composed-failure mode and re-evaluates at next available tick. This rules out a stuck state under the assumption that \\(B(t)\\) eventually recovers or the step 1 circuit breaker moves the node to the L0 survival posture.

*In practice, this means: when a node simultaneously runs low on power, loses the network, and loses clock synchronization, the framework does not attempt to resolve all three at once. It resolves them in a fixed priority order: hardware safety first, then software survival floor, then clock isolation, then resource triage, and applies a conservative safe-action default until all three exit conditions clear.*

**Cascade depth limit**: to prevent the protocol from consuming the entire compute budget in a single MAPE-K tick, the maximum cascade depth within one evaluation window is \\(d_{\max}^{\text{cascade}} = 3\\) tiers *(illustrative value)*. If a fourth tier requires evaluation, it is deferred to the next tick and flagged as a pending escalation. This circuit breaker ensures the {% term(url="@/blog/2026-01-29/index.md#prop-35", def="Autonomic Overhead Paradox: near the survival threshold the monitoring stack is the largest power consumer. Disabling it buys the most survival time") %}autonomic overhead paradox{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-35) cannot manifest as a compute-exhaustion stuck state.

---

## Closing: The Autonomic Edge

> Six posts have built the formal foundations for autonomic edge architecture. The question is what they establish as a unified system, and whether the RAVEN swarm that emerged from this series is actually different from the one that would have been built without it. The series answers the six foundational questions in the order they must be answered. They ask what the system becomes under partition, what it knows about itself when isolated, what it does with that knowledge, how isolated peers stay coherent, how it improves from disconnection, and in what order all of this must be built. The RAVEN swarm that answers all six is architecturally different from one that answers two. The depth of formal grounding comes at a cost: each capability requires more upfront investment than the expedient alternative. A system with hard-coded healing rules and manual reconciliation can be built faster. The constraint sequence argument is that the expedient system will fail in the field in ways that are expensive and slow to diagnose, while the formally grounded system fails in ways that are detectable, bounded, and recoverable.

The series returns to where it began: the assertion that edge is not cloud minus bandwidth.

This series has developed what that difference means in practice:

**[Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md)** established the fundamental inversion: disconnection is the default, and connectivity is the opportunity. The connectivity state \\(C(t)\\) and its regime model quantify this inversion. The capability hierarchy (L0-L4) shows how systems must degrade gracefully across connectivity states.

**[Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md)** showed how to measure health without central observability. The observability priority order (P0 to P4) sets what to measure first. {% term(url="@/blog/2026-01-22/index.md#def-24", def="Epidemic dissemination protocol in which each node contacts random neighbors to propagate state. Convergence time grows with the logarithm of fleet size") %}Gossip{% end %}-based health propagation maintains awareness across the fleet. Staleness bounds quantify confidence decay.

**[Self-Healing Without Connectivity](@/blog/2026-01-29/index.md)** showed how to heal without human escalation {{ cite(ref="3", title="Salehie & Tahvildari (2009). Self-Adaptive Software: Landscape and Research Challenges") }}. {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute loop sharing a Knowledge base for autonomous control") %}MAPE-K{% end %} adapted for edge autonomy. Recovery ordering prevents cascade failures. Healing severity matches detection confidence.

**[Fleet Coherence Under Partition](@/blog/2026-02-05/index.md)** showed how to maintain coherence under partition. {% term(url="@/blog/2026-02-05/index.md#def-58", def="Conflict-free Replicated Data Type. Its merge is commutative, associative and idempotent. Replicas converge without coordination") %}CRDT{% end %}s and merge functions for state reconciliation. Hierarchical decision authority for autonomous decisions. Conflict resolution for irreconcilable differences.

**[Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md)** showed how a system can improve from stress. {% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}Anti-fragility{% end %} metrics quantify improvement. Stress as information source. The {% term(url="@/blog/2026-02-12/index.md#def-91", def="Decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. Past any threshold a human decides") %}judgment horizon{% end %} separates automated from human decisions.

**The {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %}** integrates these capabilities into a buildable sequence. The {% term(url="#def-93", def="Dependency graph of capabilities. An edge from A to B means A is substantially solved before B becomes binding. Valid sequences are its topological orders") %}prerequisite graph{% end %}. Constraint migration. The meta-constraint of optimization overhead. The formal validation framework for systematic verification.

### The Goal

Perfection is unachievable in contested environments, so the goal is **{% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}anti-fragility{% end %}**: systems that improve from stress {{ cite(ref="16", title="Taleb (2012). Antifragile: Things That Gain From Disorder") }}.

An {% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}anti-fragile{% end %} edge system detects when its models fail, learns from operational experience, improves its predictions with each stress event, knows when to defer to human judgment, and emerges from each challenge better calibrated for the next.

### The Final Insight

> *The best edge systems are designed for the world as it is.*

Connectivity is contested. Partition is normal. Autonomy is mandatory. Resources are constrained. Adversaries adapt.

These are constraints to be designed around. The edge architect who accepts them builds systems that thrive in their environment.

The {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} swarm that loses connectivity doesn't panic. It was designed for this. Each drone measures itself. Clusters coordinate locally. The swarm maintains mission capability at L2 while partitioned. When connectivity returns, state reconciles automatically. And through the stress of partition, the swarm learns, emerging better calibrated for the next disconnection.

This is autonomic edge architecture.

---

## Related Work

The constraint sequence and handover boundary framework developed in this series builds on four bodies of literature, adapting each to the contested edge context where disconnection is the default operating condition.

**Autonomic computing and self-adaptive systems.** The MAPE-K autonomic control loop (Monitor, Analyze, Plan, Execute over a shared Knowledge base) was formalized by Kephart and Chess {{ cite(ref="1", title="Kephart & Chess (2003). The Vision of Autonomic Computing") }} and elaborated in IBM's architectural blueprint {{ cite(ref="2", title="IBM Research (2006). Architectural Blueprint for Autonomic Computing") }}. Huebscher and McCann {{ cite(ref="17", title="Huebscher & McCann (2008). A Survey of Autonomic Computing") }} surveyed the degrees and models of autonomic behavior, while Salehie and Tahvildari {{ cite(ref="3", title="Salehie & Tahvildari (2009). Self-Adaptive Software: Landscape and Research Challenges") }} characterized the landscape of self-adaptive software and its research challenges. This series extends that work to the edge context, adding three elements absent from cloud-centric formulations: connectivity-state-dependent phase gates, constraint migration under adversarial conditions, and resource-ceiling bounds for autonomic overhead. The constraint sequence ({% term(url="#def-92", def="Constraint Sequence: ordered list of autonomic capabilities activated in prerequisite order. Violating the order creates unstable systems") %}Definition 92{% end %}) and prerequisite graph ({% term(url="#def-93", def="Prerequisite Graph: DAG of capability dependencies. An edge from A to B means A is validated before B is activated") %}Definition 93{% end %}) provide a formal sequencing substrate that the original autonomic computing vision left implicit.

**Cyber-physical systems and safety-critical control.** Lee {{ cite(ref="4", title="Lee (2008). Cyber Physical Systems: Design Challenges") }} identified the design challenges that arise when computation must be embedded in and interact with physical processes: timing, reliability, and the impossibility of treating physical dynamics as independent of software correctness. The L0 Physical Safety Interlock ({% term(url="#def-108", def="L0 Physical Safety Interlock: hardware-enforced safety constraint that software cannot override. It is the last line of defense") %}Definition 108{% end %}) and Control Barrier Function gain scheduler ({% term(url="", def="CBF Gain Scheduler: maps the stability margin to a derated gain at or below the maximum. It keeps the safety condition at each mode boundary") %}Definition 40{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-40)) are direct instantiations of this requirement: hardware-enforced safety boundaries that the software stack cannot override, and mathematically certified stability margins {{ cite(ref="14", title="Ames et al. (2017). Control Barrier Function Based Quadratic Programs") }} that bound the MAPE-K loop's actuation authority. The Avizienis et al. dependability taxonomy {{ cite(ref="7", title="Avizienis et al. (2004). Basic Concepts and Taxonomy of Dependable Computing") }} provides the fault-failure-error classification that underlies the healing severity ordering ({% term(url="@/blog/2026-01-29/index.md#def-44", def="Healing Action Severity: score between zero and one equal to irreversibility times impact scope. Actions above 0.8 are high-severity") %}Definition 44{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-44)) and the Minimum Viable System predicate ({% term(url="@/blog/2026-01-29/index.md#def-50", def="Minimum Viable System (MVS): smallest set of subsystems that keeps the core mission running. Capability is reduced") %}Definition 50{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-50)).

**Edge computing orchestration and handover.** Satyanarayanan {{ cite(ref="5", title="Satyanarayanan (2017). The Emergence of Edge Computing") }} characterized the emergence of edge computing as a paradigm distinct from the cloud, and Shi and four coauthors surveyed its vision and challenges {{ cite(ref="19", title="Shi et al. (2016). Edge Computing: Vision and Challenges") }}. The ETSI MEC reference architecture {{ cite(ref="6", title="ETSI GS MEC 003 (2019). MEC Framework and Reference Architecture") }} standardized the framework for multi-access edge computing. The constraint sequence framework adapts these orchestration models to contested environments where connectivity carries no service-level guarantee and behaves as a Weibull-distributed stochastic variable. The {% term(url="#prop-74", def="Predictive handover criterion: a design rule. Handover starts when autonomy confidence falls to a trigger above the failure floor. The margin is the confidence lost during the operator's recovery of situational awareness") %}predictive handover criterion{% end %}, the causal barrier ({% term(url="#def-106", def="Causal Barrier: a human command is accepted only when the operator's Merkle root matches the fleet's root, allowing for propagation delay. Stale commands are rejected") %}Definition 106{% end %}), and the state-delta briefing protocol ({% term(url="#def-109", def="State-Delta Briefing Protocol: seven-step handover at reconnection. It ranks divergence and holds the operator in a read-only Shadow Mode. It then shows the Difference Map and gates command on acknowledgment") %}Definition 109{% end %}) address the human-machine boundary problem that standard MEC orchestration leaves to deployment policy. The CAP theorem context {{ cite(ref="10", title="Brewer (2000). Towards Robust Distributed Systems") }} motivates the CRDT-based state reconciliation ({% term(url="", def="CRDT (Conflict-free Replicated Data Type): concurrent updates merge deterministically without coordination. Replicas converge under partition") %}Definition 58{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-58), Phase 3 gate) as an approach that keeps replicas writable during partition and converges after it.

**Resilience engineering and chaos testing.** Taleb's anti-fragility concept {{ cite(ref="16", title="Taleb (2012). Antifragile: Things That Gain From Disorder") }}, that some systems gain from disorder, is operationalized here as a testable engineering property ({% term(url="", def="Anti-Fragility: system property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters") %}Definition 79{% end %} of [Anti-Fragile Decision-Making at the Edge](@/blog/2026-02-12/index.md#def-79)) with a measurable coefficient {% katex() %}\mathbb{A} = (P_1 - P_0)/\sigma{% end %}. The Field Autonomic Certification checklist ({% term(url="#def-104", def="Field Autonomic Certification: the minimum bar for the Autonomic label. It combines the Phase 0 gate, a dependency isolation check, terminal safety state verification and a 24-hour isolation-and-chaos test. All must pass") %}Definition 104{% end %}) applies chaos engineering principles {{ cite(ref="11", title="Basiri et al. (2016). Chaos Engineering") }} (systematic fault injection, partition cycling, and adversarial stress) as the formal validation methodology for the phase gate framework. The Byzantine fault model {{ cite(ref="12", title="Lamport, Shostak & Pease (1982). The Byzantine Generals Problem") }} underpins the peer-validation layer ({% term(url="", def="Peer-Validation Layer: gossip mechanism where nodes cross-check state updates. It rejects Byzantine insertions") %}Definition 64{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-64)) and the logical quorum ({% term(url="@/blog/2026-02-05/index.md#def-66", def="Logical Quorum for High-Stakes Decisions: five-condition quorum gate of size, reputation, currency, causal consistency and spatial diversity. It guards irreversible fleet decisions") %}Definition 66{% end %} of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md#def-66)), extending classical Byzantine tolerance to edge systems where adversarial presence is a continuous variable.

---

### Optimal Sequencing

The {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} corresponds to a topological sort of the {% term(url="#def-93", def="Dependency graph of capabilities. An edge from A to B means A is substantially solved before B becomes binding. Valid sequences are its topological orders") %}prerequisite graph{% end %}. Valid sequences satisfy {% katex() %}(u, v) \in E \Rightarrow \sigma(u) < \sigma(v){% end %}: prerequisites before dependents. Optimal sequences minimize weighted position {% katex() %}\sum_v w_v \cdot \sigma(v){% end %}, placing high-priority capabilities early.

Resource allocation at optimum equalizes marginal values across functions:

{% katex(block=true) %}
\frac{\partial V_{\text{mission}}}{\partial R_{\text{mission}}} = \frac{\partial V_m}{\partial R_m} = \frac{\partial V_h}{\partial R_h} = \frac{\partial V_c}{\partial R_c} = \zeta
{% end %}

For concave value functions, this Lagrangian condition ensures no reallocation can improve total value. The optimal allocation is interior, with neither {% katex() %}R_{\text{autonomic}} = 0{% end %} (pure mission) nor {% katex() %}R_{\text{autonomic}} = R_{\text{total}}{% end %} (pure autonomy), when each function's marginal value near zero allocation exceeds the others'. Measurement and healing both meet that condition in practice, because measurement enables better decisions and healing reduces capability loss. The condition {% katex() %}\partial V_{\text{mission}} / \partial R_{\text{mission}} = \partial V_{\text{heal}} / \partial R_{\text{heal}} = \zeta{% end %} indicates the optimum equalizes marginal returns. Online, approximate this by reallocating toward whichever function shows higher marginal improvement per unit resource.

> **Cognitive Map**: The closing section synthesizes the six-post series into six answerable questions and the mathematical dependencies between them. Each question in the six-question structure maps directly to one post's formal contribution, and the order of the questions is the constraint sequence itself. The optimal sequencing result closes with the Lagrangian condition: at the resource optimum, marginal value is equalized across mission, measurement, healing, and coherence. This is the formal justification for maintaining all four functions: under the stated conditions the optimum is interior, and collapsing to pure mission is never optimal.

---

## Series Synthesis

The six posts in this series collectively address six structural weaknesses in naive edge deployments. The table below maps each weakness to its formal solution and the post where the solution is introduced.

<style>
#tbl_synthesis + table th:first-of-type { width: 40%; }
#tbl_synthesis + table th:nth-of-type(2) { width: 45%; }
#tbl_synthesis + table th:nth-of-type(3) { width: 15%; }
</style>
<div id="tbl_synthesis"></div>

| Weakness | Solution | Post |
| :--- | :--- | :--- |
| Stochastic partition duration | Weibull Partition Duration Model ({% term(url="", def="Weibull Partition Duration Model: Denied-regime sojourn time modeled as Weibull with shape below one. Partition durations are heavy-tailed") %}Definition 13{% end %}) + {% term(url="@/blog/2026-01-29/index.md#prop-37", def="Weibull Circuit Breaker: fires when partition duration exceeds the P95 Weibull quantile. The node drops to a safe posture") %}Weibull Circuit Breaker{% end %} | [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md), [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md) |
| Autonomic resource overhead | Autonomic overhead bound | This post |
| Clock drift under partition | Hybrid Logical Clock (Definition 61) + Drift-Quarantine Re-sync (Definition 63) | [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md) |
| Byzantine health corruption | Peer-Validation Layer (Definition 64) + Logical Quorum (Definition 66) | [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md) |
| Multi-failure cascade dead-ends | Terminal Safety State (Definition 53) + Hardware Veto Invariant | [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md) |
| Handover boundary complexity | Constraint Sequence (Definition 92) + Phase Gate Function (Definition 103) | This post |

**Cloud-to-edge migration**: A cloud-to-edge migration project using this framework applies the constraint sequence in reverse: capabilities built for the cloud-native environment must be re-validated against the edge prerequisite graph. The {% term(url="@/blog/2026-01-29/index.md#prop-37", def="Weibull Circuit Breaker: base-tier gate that fires when the partition accumulator exceeds the 95th-percentile partition duration. It triggers a controlled shutdown") %}Weibull circuit breaker{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-37) fires during migration testing when the new edge nodes encounter partition durations that the cloud-native codebase was never designed for, and the FAC checklist ({% term(url="#def-104", def="Field Autonomic Certification: the minimum bar for the Autonomic label. It combines the Phase 0 gate, a dependency isolation check, terminal safety state verification and a 24-hour isolation-and-chaos test. All must pass") %}Definition 104{% end %}, items C8 to C10) identifies these gaps before production deployment.

---

## Series Conclusion

> A six-post series has covered well over a hundred formal definitions, propositions, and mechanisms. The risk is that the formal machinery obscures the answer to the engineer's actual question: what do I build differently? Six questions, answerable without a network connection, distinguish an autonomic edge system from a cloud system that tolerates occasional disconnection. Most edge architectures answer zero or one of them. The series answers all six, in the order the mathematics requires. The depth of the formal foundations requires upfront investment that a less rigorous approach skips, and the constraint sequence argument is that the skipped investment becomes field debt, expensive to diagnose and often irrecoverable.

At some point, every engineer who has deployed a distributed system into a contested or remote environment has gotten the call: the system is unreachable, the operator cannot intervene, and the system was never designed to operate without the operator. The fix is manual. The outage is measured in hours.

That call reports a design problem. No bug caused the failure: the architecture assumed connectivity and had no answer for its absence, with no operating mode, healing logic, or coherence mechanism, and no way to get better from the experience. When connectivity left, so did the system.

This series builds the answer, formally, in the sequence the mathematics requires.

### Six Questions No One Is Asking

There are six questions an autonomic edge system must be able to answer without a network connection. Most edge architectures answer zero or one. This series answers all six, in order, because the order is fixed.

**1. What does the system *become* when the link drops?**
Ask what it *is*, beyond what it does. The {% term(url="@/blog/2026-01-15/index.md#term-capability-level", def="Five-tier capability hierarchy. It runs from partition survival at L0 to cloud-equivalent operation at L4") %}capability level{% end %} hierarchy (L0 to L4) answers this. The {% term(url="@/blog/2026-01-15/index.md#def-5", def="Continuous value between zero and one giving the current fraction of nominal bandwidth available. Zero means fully denied and one means full connectivity. Regime classification discretizes it into four operating modes") %}connectivity state{% end %} \\(C(t)\\) moves across four {% term(url="@/blog/2026-01-15/index.md#def-6", def="Classification of operating mode: Connected, Degraded, Intermittent, or Denied") %}connectivity regimes{% end %} as a semi-Markov process, and Denied is a legitimate steady state that carries no failure code. {% term(url="", def="Inversion Threshold: above this disconnection probability, partition-first architecture has the higher expected utility. Cloud-native patterns lose") %}Proposition 1{% end %} of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#prop-2) establishes the {% term(url="@/blog/2026-01-15/index.md#prop-2", def="The connectivity level below which distributed autonomy outperforms cloud control") %}inversion threshold{% end %} \\(\tau^\*\\): once the probability of disconnection \\(P(C(t) = 0)\\) exceeds it, partition-first architecture has the higher expected utility. For contested and industrial deployments, \\(P(C(t) = 0) > \tau^\*\\) is the routine condition. The design target is partition.

**2. What does the system know about itself when isolated?**
A node cut off from central telemetry must self-measure or it is blind. Local {% term(url="@/blog/2026-01-22/index.md#def-19", def="Per-observation test that classifies sensor readings as normal or anomalous in constant time. It runs locally, with no cloud") %}anomaly detection{% end %} runs at \\(O(1)\\) per observation, with no uplink and no central service. {% term(url="@/blog/2026-01-22/index.md#def-24", def="Peer-to-peer protocol in which each node periodically exchanges state with random neighbors. Health information spreads fleet-wide with bounded delay and no central coordinator") %}Gossip protocols{% end %} converge fleet health state in time \\(O(\ln n / f_g)\\) at gossip rate \\(f_g\\), and in \\(O(D \ln n / f_g)\\) on a partial mesh of diameter \\(D\\) without single-link bottlenecks, so 500 nodes take only about 1.6 times as long as 50. The {% term(url="@/blog/2026-01-22/index.md#def-26", def="Age of an observation, the time elapsed since it was made. Its uncertainty grows with this age according to the underlying state dynamics") %}staleness{% end %} bound {% katex() %}\tau_{\max}{% end %} tells the system when observations are too old to act on. {% term(url="@/blog/2026-01-22/index.md#def-27", def="Node that may deviate arbitrarily from protocol, including sending conflicting values") %}Byzantine{% end %}-tolerant aggregation handles adversarial nodes while they hold less than a third of the trust weight. A fleet of hundreds keeps a bounded-staleness picture of its own health.

**3. What does the system do with what it knows?**
Detection without action is an alarm system. The {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute loop sharing a Knowledge base for autonomous control") %}MAPE-K{% end %} autonomic loop closes the detect-decide-act cycle. {% term(url="@/blog/2026-01-29/index.md#def-44", def="Severity of a healing action, the product of its irreversibility and its impact scope. A higher-severity action needs higher detection confidence before the MAPE-K loop will trigger it") %}Healing severity{% end %} ordering ensures the smallest effective intervention is tried first. The {% term(url="@/blog/2026-01-29/index.md#def-50", def="Smallest set of components whose operation keeps capability at L1 or above. It sets the healing priority boundary, and these components are repaired first") %}minimum viable system{% end %} defines the floor that recovery must defend. {% term(url="", def="Closed-Loop Healing Stability: controller gain must stay below a delay-dependent ceiling. Above it the healing loop oscillates and does not converge") %}Proposition 10{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-22) gives the gain ceiling under which the loop converges without oscillation.

**4. How do isolated peers stay coherent?**
Partition events are information events, and no consistency rule is broken by them. {% term(url="@/blog/2026-02-05/index.md#def-58", def="Conflict-free Replicated Data Type. Its merge is commutative, associative and idempotent. Replicas converge without coordination") %}CRDTs{% end %} (data structures with commutative, associative, idempotent merge semantics) mean that when partitioned clusters reconnect, states merge deterministically, with no coordinator and no consensus round. {% term(url="@/blog/2026-02-05/index.md#def-60", def="Per-node logical counters that track the causal order of events. If neither vector dominates the other, the events are concurrent and need merge resolution") %}Vector clocks{% end %} distinguish causality from coincidence when no global clock exists. {% term(url="@/blog/2026-02-05/index.md#def-57", def="Normalized symmetric difference between two key-value states, from zero to one. It measures replica drift") %}State divergence{% end %} is bounded and measurable. The {% term(url="@/blog/2026-02-05/index.md#def-68", def="Level in the decision hierarchy (node, cluster, fleet, command), set by how many nodes a decision affects. It determines which decisions a node makes autonomously and which it escalates") %}authority tier{% end %} hierarchy escalates what local logic cannot resolve.

**5. How does the system get better from being disconnected?**
A system that merely recovers returns to baseline. {% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters. Day 30 beats day 1") %}Anti-fragility{% end %}, \\(d^2P/d\sigma^2 > 0\\), is a testable engineering property: the performance-stress curve is convex. {% term(url="@/blog/2026-02-12/index.md#term-ucb", def="Upper Confidence Bound algorithm. It picks the arm with the highest estimate plus an exploration bonus. An adaptive adversary can exploit it") %}UCB{% end %}, and EXP3-IX where an adaptive adversary could exploit UCB, update operational parameters from each partition event, and stress events calibrate the system's model of its own environment. The {% term(url="@/blog/2026-02-12/index.md#def-91", def="Decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. Past any threshold a human decides") %}judgment horizon{% end %} {% katex() %}\mathcal{J}{% end %} bounds what is automated: decisions past its thresholds on irreversibility, precedent impact, model uncertainty or ethical weight route to human authority. That boundary makes the automation deployable in environments where wrong decisions have consequences.

**6. In what order must this be built?**
The five answers above form a dependency order that cannot be reversed. Self-measurement precedes self-healing, because you cannot repair what you cannot observe. Self-healing precedes fleet coherence, because unreliable nodes cannot sustain a coherent shared state. Fleet coherence precedes {% term(url="@/blog/2026-02-12/index.md#def-79", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure yields better-calibrated parameters") %}anti-fragile{% end %} learning, because you cannot learn from partition events that corrupt your state. The {% term(url="#def-93", def="Dependency graph of capabilities. An edge from A to B means A is substantially solved before B becomes binding. Valid sequences are its topological orders") %}prerequisite graph{% end %} encodes this formally, and the {% term(url="#def-92", def="Ordered list of autonomic capabilities, each substantially solved before the next becomes the binding constraint. A valid sequence follows the prerequisite graph. It is a topological order") %}constraint sequence{% end %} is any topological ordering of that graph. The {% term(url="#def-94", def="Constraint Migration: the binding constraint has the greatest throughput impact in the current state. It shifts as the state changes") %}constraint migration{% end %} result adds that the binding constraint shifts with \\(C(t)\\): what limits the system at \\(C(t) = 0.8\\) differs from what limits it at \\(C(t) = 0.1\\). {% term(url="#def-103", def="Phase Gate Function: conjunction predicate over validation conditions. It opens only when every prerequisite meets its threshold at once") %}Phase gates{% end %} enforce formal validation at each transition. Skipping a layer is a correctness error.

### What Changes in the Next Design

Three practices change when an engineer internalizes this framework:

**Design the disconnected system first.** Before the connected architecture, sketch what the system does when fully isolated. The isolated case, if not in the design from day one, cannot be retrofitted without rebuilding the foundation. The connected case is easier to add to a system designed for partition than the reverse.

**Choose data structures by their merge semantics.** Before selecting a store or cache, ask one question: when two partitioned instances of this data reconnect, what is the merge rule? If the answer is "we figure it out at reconciliation time," there is no coherence design yet, only a hope. {% term(url="@/blog/2026-02-05/index.md#def-58", def="Conflict-free Replicated Data Type. Its merge is commutative, associative and idempotent. Replicas converge without coordination") %}CRDTs{% end %} with commutative, associative, idempotent merge functions make reconciliation an algebraic property of the data structure, so it never becomes an operational emergency.

**Define the {% term(url="@/blog/2026-02-12/index.md#def-91", def="Decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. Past any threshold a human decides") %}judgment horizon{% end %} before the automation boundary.** Which decisions can the system make autonomously? Which must escalate regardless of capability? This is an architectural decision. Systems that leave it undefined will draw the line under stress, in production, with no time to deliberate. Systems that define it explicitly are the ones that get deployed into consequential environments.

### The Swarm Was Never Waiting for the Network

[Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md) opens with forty-seven {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone surveillance swarm. It loses backhaul mid-mission and must keep coordinated operations without command authority") %}RAVEN{% end %} drones losing backhaul without warning. They do not wait. They do not retry. Each drone runs local {% term(url="@/blog/2026-01-22/index.md#def-19", def="Per-observation test that classifies sensor readings as normal or anomalous in constant time. It runs locally, with no cloud") %}anomaly detection{% end %}. Sub-clusters propagate health via {% term(url="@/blog/2026-01-22/index.md#def-24", def="Peer-to-peer protocol in which each node periodically exchanges state with random neighbors. Health information spreads fleet-wide with bounded delay and no central coordinator") %}gossip{% end %}. The {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor-Analyze-Plan-Execute loop sharing a Knowledge base for autonomous control") %}MAPE-K{% end %} loop executes recovery. {% term(url="@/blog/2026-02-05/index.md#def-58", def="Conflict-free Replicated Data Type. Its merge is commutative, associative and idempotent. Replicas converge without coordination") %}CRDT{% end %} merge handles reconciliation when connectivity returns. Bandit algorithms update from partition data. Decisions above the {% term(url="@/blog/2026-02-12/index.md#def-91", def="Decision boundary set by thresholds on irreversibility, precedent impact, model uncertainty and ethical weight. Past any threshold a human decides") %}judgment horizon{% end %} route to the operator. The {% term(url="@/blog/2026-01-15/index.md#term-capability-level", def="Five-tier capability hierarchy. It runs from partition survival at L0 to cloud-equivalent operation at L4") %}capability level{% end %} descends and ascends without human intervention.

Six parts later, every step of that sequence has a formal definition and a stated condition under which it holds.

Fault tolerance is reactive: it recovers from conditions the system was not designed for. The swarm survives partition because partition was its design target. There is a difference between a system that handles disconnection and a system that was built for it. The first surprises you at 3am. The second does not surprise anyone, because it was never surprised itself.

The engineer who built the second system is asleep. The system is handling it.

---

## References

<span id="ref-1"></span>
[1] Kephart, J.O., Chess, D.M. (2003). "The Vision of Autonomic Computing." *IEEE Computer*, 36(1), 41–50. [[doi]](https://doi.org/10.1109/MC.2003.1160055)

<span id="ref-2"></span>
[2] IBM Research (2006). "An Architectural Blueprint for Autonomic Computing." IBM White Paper, 4th Ed.

<span id="ref-3"></span>
[3] Salehie, M., Tahvildari, L. (2009). "Self-Adaptive Software: Landscape and Research Challenges." *ACM Trans. Autonomous and Adaptive Systems*, 4(2), Article 14. [[doi]](https://doi.org/10.1145/1516533.1516538)

<span id="ref-4"></span>
[4] Lee, E.A. (2008). "Cyber Physical Systems: Design Challenges." *Proc. ISORC*, 363–369. IEEE. [[doi]](https://doi.org/10.1109/ISORC.2008.25)

<span id="ref-5"></span>
[5] Satyanarayanan, M. (2017). "The Emergence of Edge Computing." *IEEE Computer*, 50(1), 30–39. [[doi]](https://doi.org/10.1109/MC.2017.9)

<span id="ref-6"></span>
[6] ETSI GS MEC 003 V2.1.1 (2019). "Multi-access Edge Computing (MEC): Framework and Reference Architecture." ETSI. [[pdf]](https://www.etsi.org/deliver/etsi_gs/MEC/001_099/003/02.01.01_60/gs_MEC003v020101p.pdf)

<span id="ref-7"></span>
[7] Avizienis, A., Laprie, J.-C., Randell, B., Landwehr, C. (2004). "Basic Concepts and Taxonomy of Dependable and Secure Computing." *IEEE Transactions on Dependable and Secure Computing*, 1(1), 11–33. [[doi]](https://doi.org/10.1109/TDSC.2004.2)

<span id="ref-8"></span>
[8] Bass, L., Clements, P., Kazman, R. (2012). *Software Architecture in Practice*, 3rd ed. Addison-Wesley.

<span id="ref-9"></span>
[9] Shapiro, M., Preguiça, N., Baquero, C., Zawirski, M. (2011). "Conflict-Free Replicated Data Types." *Proc. SSS*, LNCS 6976, 386–400. Springer. [[doi]](https://doi.org/10.1007/978-3-642-24550-3_29)

<span id="ref-10"></span>
[10] Brewer, E.A. (2000). "Towards Robust Distributed Systems." *Proc. PODC*. ACM. [[acm]](https://dl.acm.org/doi/10.1145/343477.343502)

<span id="ref-11"></span>
[11] Basiri, A., Behnam, N., de Rooij, R., Hochstein, L., Kosewski, L., Reynolds, J., Rosenthal, C. (2016). "Chaos Engineering." *IEEE Software*, 33(3), 35–41. [[doi]](https://doi.org/10.1109/MS.2016.60)

<span id="ref-12"></span>
[12] Lamport, L., Shostak, R., Pease, M. (1982). "The Byzantine Generals Problem." *ACM Trans. Programming Languages and Systems*, 4(3), 382–401. [[doi]](https://doi.org/10.1145/357172.357176)

<span id="ref-13"></span>
[13] Kulkarni, S.S., Demirbas, M., Madappa, D., Avva, B., Leone, M. (2014). "Logical Physical Clocks." *Proc. OPODIS*, LNCS 8878, 17–32. [[doi]](https://doi.org/10.1007/978-3-319-14472-6_2)

<span id="ref-14"></span>
[14] Ames, A.D., Xu, X., Grizzle, J.W., Tabuada, P. (2017). "Control Barrier Function Based Quadratic Programs for Safety Critical Systems." *IEEE Transactions on Automatic Control*, 62(8), 3861–3876. [[doi]](https://doi.org/10.1109/TAC.2016.2638961)

<span id="ref-15"></span>
[15] Miller, G.A. (1956). "The Magical Number Seven, Plus or Minus Two." *Psychological Review*, 63(2), 81–97. [[doi]](https://doi.org/10.1037/h0043158)

<span id="ref-16"></span>
[16] Taleb, N.N. (2012). *Antifragile: Things That Gain From Disorder*. Random House.

<span id="ref-17"></span>
[17] Huebscher, M.C., McCann, J.A. (2008). "A Survey of Autonomic Computing: Degrees, Models, and Applications." *ACM Computing Surveys*, 40(3), Article 7. [[doi]](https://doi.org/10.1145/1380584.1380585)

<span id="ref-18"></span>
[18] Endsley, M.R. (1995). "Toward a Theory of Situation Awareness in Dynamic Systems." *Human Factors*, 37(1), 32–64. [[doi]](https://doi.org/10.1518/001872095779049543)

<span id="ref-19"></span>
[19] Shi, W., Cao, J., Zhang, Q., Li, Y., Xu, L. (2016). "Edge Computing: Vision and Challenges." *IEEE Internet of Things Journal*, 3(5), 637–646. [[doi]](https://doi.org/10.1109/JIOT.2016.2579198)

<span id="ref-20"></span>
[20] Cowan, N. (2001). "The Magical Number 4 in Short-Term Memory: A Reconsideration of Mental Storage Capacity." *Behavioral and Brain Sciences*, 24(1), 87–114. [[doi]](https://doi.org/10.1017/S0140525X01003922)
