+++
authors = ["Yuriy Polyulya"]
title = "Why Edge Is Not Cloud Minus Bandwidth"
description = "At the edge, one radio packet can cost more energy than hundreds of local computations, and the network may stay unreachable for hours. This post builds the formal footing for contested connectivity, starting from Markov chains with heavy-tailed blackouts. It shows when local autonomy beats cloud control, what keeps autonomous healing loops stable when they cannot phone home, and which capabilities a node can still promise once the link is gone."
date = 2026-01-15
updated = 2026-12-22
slug = "autonomic-edge-part1-contested-connectivity"

[taxonomies]
tags = ["distributed-systems", "architecture", "optimization"]
series = ["autonomic-edge-architectures"]

[extra]
toc = false
series_order = 1
series_title = "Autonomic Edge Architectures: Self-Healing Systems in Contested Environments"
series_description = """Edge systems can't treat disconnection as an exceptional error, because it is the default condition. This series builds the formal foundations for systems that self-measure, self-heal, and improve under stress without human intervention, grounded in control theory, Markov models, and CRDT state reconciliation. Every quantitative claim comes with an explicit assumption set."""
info = """This series targets engineers building systems where connectivity cannot be guaranteed: tactical military platforms, remote industrial operations, autonomous mining fleets, smart grid substations, disaster response networks, and autonomous vehicle fleets. The mathematical frameworks (optimization theory, Markov processes, queueing theory, control systems) apply wherever systems must make autonomous decisions under uncertainty. Each part builds toward a unified theory of autonomic edge architecture: self-measuring, self-healing, self-optimizing systems that improve under stress instead of merely surviving it."""
+++

<span id="scenario-raven"></span>

The {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} swarm, forty-seven autonomous drones holding a 12-kilometer surveillance grid, loses backhaul without warning. One moment they are streaming 2.4 Gb/s *(illustrative value)* of sensor data to operations. The next, forty-seven nodes face a decision that cloud-native systems are never designed to answer:

> *What do we do when no one is listening?*

The behavioral envelope was designed for brief interruptions of thirty seconds, maybe sixty. Jamming shows no sign of clearing. The mission hasn't changed: maintain surveillance, detect threats, report findings.

Continue the patrol pattern? Contract formation? Break off a subset to seek connectivity at altitude? And critically, **who decides?** Leadership was an emergent property of connectivity. Now everyone reads link quality zero.

**Partition is the baseline operating condition, and the rare case is the connected one.** The rest of this series builds the formal machinery to architect systems that treat it that way.

---

## Overview

This article establishes the formal framework for contested connectivity. Each concept connects theory directly to a structural design consequence. A reader who understands the design consequence can implement the right architecture without working through every proof.

| Concept | What It Tells You | Design Consequence |
| :--- | :--- | :--- |
| **Inversion Thesis** | Once disconnection exceeds a threshold \\(\tau^\*\\), about 15% of operating time as a planning value, cloud-first architecture costs more than it saves | **Design for disconnection as the baseline condition**, with connectivity treated as the opportunity |
| **Connectivity Model** | A semi-Markov chain with Weibull sojourn times captures how long partitions actually last, including the heavy tail of very long blackouts | **Size buffers and timeouts from the partition-duration tail** (the Weibull P95), which a worst-case guess or an exponential fit understates or overstates |
| **Capability Coupling** | {% katex() %}\mathbb{E}[\text{Cap}] = \sum_i P(C \geq \theta_i) \cdot \Delta V_i{% end %}: capability gain accumulates only above connectivity thresholds | **Place feature-enable thresholds in the tail of the connectivity distribution**, so they activate reliably when connectivity exists |
| **Coordination Crossover** | Centralized coordination becomes impractical, as a heuristic boundary, when the fraction of time in Connected + Degraded regimes drops below 80% | **Pick the coordination mode from the regime distribution**, because peak-link figures overstate how often the coordinator is reachable |
| **Constraint Sequence** | Capabilities must be built in a strict prerequisite order: survival \\(\to\\) measurement \\(\to\\) healing \\(\to\\) coherence \\(\to\\) anti-fragility | **You cannot safely build fleet coordination before self-healing is stable** |

> The capability formula is a weighted sum. Each capability level (anomaly detection, fleet sync, anti-fragility learning) pays out only when connectivity is high enough to enable it. If connectivity almost never reaches a threshold, that capability contributes nothing to expected mission performance, however well it is implemented.

This framework builds on partition-tolerant systems {{ cites(ref="1", refs="1, 2", title="Brewer (2000). Towards Robust Distributed Systems. Gilbert & Lynch (2002). Brewer's Conjecture and CAP") }}, delay-tolerant networking {{ cite(ref="3", title="Fall (2003). A Delay-Tolerant Network Architecture") }}, and autonomic computing {{ cite(ref="4", title="Kephart & Chess (2003). The Vision of Autonomic Computing") }}. It targets contested environments where adversarial interference compounds natural connectivity challenges.

**Six constraints the framework must answer before it can claim practical validity.** They are introduced here as structural design constraints, because each shapes the formal machinery from the ground up:

1. **Clock drift.** A crystal-oscillator node at 50 ppm *(illustrative value)* drifts by about 0.2 seconds per hour and by about two minutes over a 30-day *(illustrative value)* partition. Last-Write-Wins conflict resolution silently inverts causal order when physical timestamps are untrustworthy. *Constraint: the framework must not assume NTP availability for correctness guarantees.* Any answer has to stop trusting physical timestamps once the partition accumulator {% katex() %}T_{\mathrm{acc}}{% end %} exceeds the drift tolerance, and this post leaves the mechanism open.

2. **Resource floor.** The full autonomic monitoring stack (EWMA, Merkle health tree, gossip table, EXP3-IX weight vector, event queue, vector clock) totals approximately 13 KB *(illustrative value)* of SRAM. A 4 KB *(illustrative value)* MCU has an autonomic ceiling of roughly 800 bytes *(theoretical bound)* once the mission workload claims its share of memory. That means the stack exceeds its own budget by \\(16\\times\\) before a single mission byte runs. *Constraint: the stack must have a zero-tax tier that fits within 200 bytes *(threshold)*.* This post does not build that tier.

3. **Stability under mode-switching.** The control-loop gain bound {% katex() %}K < 1/(1 + \tau/T_{\mathrm{tick}}){% end %} assumes linear, time-invariant plant dynamics. Power-shedding makes {% katex() %}T_{\mathrm{tick}}{% end %} a discrete function of capability level \\(q\\), turning the closed loop into a switched linear system. The LTI stability proof does not transfer across mode boundaries. *Constraint: the stability proof must remain valid under mode transitions, including transitions forced by the resource floor constraint above.* The switched-system proof is left open here.

4. **Health observability without central infrastructure.** This article defines the health vector \\(\mathbf{H}(t)\\) and the resource state \\(R(t)\\), but provides no mechanism for a node to populate those vectors without a central collector. During partition, there is no ground truth: a node can only observe its own sensors and neighbors it can reach. *Constraint: anomaly detection and health propagation must operate locally on partial information.* This post assumes the vectors are populated and leaves the local mechanism open.

5. **State divergence under partition: the reconciliation debt.** The state divergence metric \\(D(t)\\) grows during every partition but this article provides no mechanism for bounding or resolving that debt when connectivity resumes. Fleet-wide consistency requires concurrent writes on disconnected nodes to converge without centralized arbitration. *Constraint: merge must be deterministic, commutative, and correct regardless of partition duration.* This post measures the debt but does not settle it.

6. **Decision quality under sustained uncertainty.** The capability hierarchy from {% katex() %}\mathcal{L}_0{% end %} to {% katex() %}\mathcal{L}_4{% end %} specifies *what* to run at each connectivity level, but says nothing about *how* to improve decision quality over time. A system that degrades gracefully but never learns from partition events is structurally correct but operationally stagnant. *Constraint: after a stress event the system must make better decisions than before it.* How a node learns from stress is a question this post leaves open.

The six constraints interact. The resource floor (Constraint 2) directly tightens the mode-switching envelope (Constraint 3): a node that sheds to survival-only {% katex() %}\mathcal{L}_0{% end %} suspends MAPE-K, rendering the healing stability proof vacuously satisfied but also providing zero healing coverage. The clock drift (Constraint 1) interacts with mode-switching: an {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} crystal-oscillator node exceeds the drift tolerance on {% katex() %}T_{\mathrm{acc}}{% end %} in under three hours, so its physical timestamps stop being trustworthy before most fault scenarios escalate. Fixes for the first three constraints therefore have to be designed together, and all six share one gossip transport and one state-vector substrate.

> **Applicability note.** These solutions apply when the deployment satisfies the {% term(url="#prop-2", def="The connectivity level below which distributed autonomy outperforms cloud control") %}Inversion Threshold{% end %} condition ({% term(url="#prop-2", def="Inversion Threshold: partition-first architecture yields higher expected utility than cloud-native patterns when disconnection probability exceeds the threshold") %}Proposition 1{% end %}): \\(P(C(t) = 0) > \tau^\*\\). If partition probability is below \\(\tau^\*\\), cloud-connected diagnostics may be more cost-effective than the local autonomy stack developed across this series.

---

## Epistemic Positioning and Methodology

Before building any formal machinery, this section states what kind of claims the framework makes and which claims it leaves out. A common mistake is reading a theoretical bound as a measured benchmark. The two are structurally different and must be kept apart.

### What Kind of Claims Does This Framework Make?

<span id="def-0"></span>
**Definition 0** (Framework Scope). Every claim in this series is produced by exactly one of three operations:

{% katex(block=true) %}
\mathcal{S} = \{\text{formal reasoning},\ \text{constraint modeling},\ \text{engineering pattern synthesis}\}
{% end %}

**This framework is:**

- **Theoretical**: models are analytical constructs derived from first principles, with no fit to experimental data.
- **Architectural**: the output is design patterns and structural relationships, and it makes no performance predictions.
- **Deductive**: conclusions follow from stated assumptions by logical implication, so a changed assumption can void the conclusion.
- **Prescriptive**: given assumptions {% katex() %}\mathcal{A}{% end %}, the framework prescribes mechanisms {% katex() %}\mathcal{M}{% end %} such that {% katex() %}\mathcal{A} \Rightarrow \mathcal{M}{% end %} satisfies objectives {% katex() %}\mathcal{O}{% end %}

*(Notation: {% katex() %}\mathcal{A}{% end %} denotes the assumption set in this section. The authority tier is written \\(\mathcal{Q}_j\\) and the anti-fragility coefficient \\(\mathbb{A}\\), so the three never collide.)*

**This framework is not:**

- **Empirically validated**: no experimental measurements validate the quantitative claims.
- **Predictive**: specific numeric outcomes (latencies, success rates) are illustrations and carry no forecast.
- **Universal**: conclusions hold only within stated assumption sets {% katex() %}\mathcal{A}_i{% end %}, and outside those sets they carry no warranty.
- **One-size-fits-all**: applicability requires verifying that your deployment conditions satisfy {% katex() %}\mathcal{A}_i{% end %}

### Methodological Principles

Three principles govern how every mechanism in this series was derived:

**Principle 1** (Assumption Explicitness). Every mechanism \\(M\\) is paired with an assumption set {% katex() %}\mathcal{A}_M{% end %}. The validity of \\(M\\) is conditional on {% katex() %}\mathcal{A}_M{% end %} holding in the deployment context. If you skip verifying the assumptions, you've skipped the validity check.

**Principle 2** (Derivation from Constraints). Mechanisms are derived as logical consequences of constraints. If constraint \\(c\\) implies mechanism \\(m\\), the series writes \\(c \vdash m\\). The notation signals that the constraints *force* the mechanism.

**Principle 3** (Architectural Coherence over Empirical Benchmarking). The primary goal is internal consistency: mechanisms compose correctly and satisfy stated objectives. Comparison against measured baselines is a separate task. The framework succeeds if it is *coherent*, and proving it *fast* requires a separate empirical study.

### How to Read Quantitative Elements

Throughout this series, numbers appear in three distinct roles. Conflating them is the most common misreading:

| Element Type | What It Means | Example |
| :--- | :--- | :--- |
| **Bounds** | Theoretical limits derived from model structure: the system *cannot* exceed these | {% katex() %}O(\sqrt{T \ln T}){% end %} regret for the EXP3-IX bandit |
| **Thresholds** | Decision boundaries derived from cost analysis: *if* your costs match the model, use this value | {% katex() %}\theta^* = C_{FP}/(C_{FP} + C_{FN}){% end %} |
| **Illustrations** | Concrete numbers for pedagogical clarity only. They show *how* the framework applies and say nothing about *what will happen* on your hardware | "3–5 observations" for anomaly detection |

> Illustrations show the framework in action under specific parameter choices. Calibrate every illustration against your own hardware before relying on it.

### From Theory to Practice

This framework provides **architectural templates** and **reasoning patterns**. Putting it into production requires three steps that the framework itself cannot do for you:

1. **Assumption verification**: Does your deployment context satisfy {% katex() %}\mathcal{A}_i{% end %}? If not, which mechanisms need re-derivation?
2. **Parameter instantiation**: What are the concrete values for {% katex() %}\theta, \tau, \lambda, \ldots{% end %} in your system?
3. **Empirical validation**: Does the implemented system actually achieve acceptable performance?

### Reading Conditional Claims

Throughout the series, every conclusion is expressed in this form:

{% katex(block=true) %}
\mathcal{A} \vdash P \quad \text{means} \quad \text{"under assumptions } \mathcal{A} \text{, property } P \text{ holds"}
{% end %}

> **Plain English**: "{% katex() %}\mathcal{A} \vdash P{% end %}" reads as "if the listed assumptions hold, then property \\(P\\) is guaranteed." It says \\(P\\) holds conditionally and makes no general claim. Every time you see this notation, ask yourself: do my deployment conditions actually satisfy {% katex() %}\mathcal{A}{% end %}?

---

## Formal Foundations

An edge node is always doing one of two things: adapting to changing conditions, or failing to. Six state variables capture everything the node needs to know about itself to make that distinction precise.

### Core State Variables

Six quantities fully describe an edge node's operational state at any instant. Every other framework parameter derives from these six.

| Variable | Range | What It Measures | What Happens at the Limits |
| :--- | :--- | :--- | :--- |
| \\(C(t)\\): link quality | 0 = disconnected, 1 = full capacity | Fraction of nominal link capacity currently available | At \\(C=0\\): no bits flow, all cloud-dependent capabilities stop. At \\(C=1\\): full datarate available, all regimes enabled |
| \\(\Xi(t)\\): operating regime | \\(\mathcal{C}\\) (Connected), \\(\mathcal{D}\\) (Degraded), \\(\mathcal{I}\\) (Intermittent), \\(\mathcal{N}\\) (Denied) | Discrete behavioral label derived from \\(C(t)\\) thresholds: the RAVEN swarm runs four distinct behavioral envelopes based on this variable alone | At \\(\mathcal{C}\\): full consensus and fleet sync. At \\(\mathcal{N}\\): local autonomy only, no external coordination |
| \\(\mathcal{L}(t)\\): capability level | 0 = survival-only, 4 = full optimization | Integer tier of service the node currently delivers. \\(\mathcal{L}_0\\): basic sensing and local storage. \\(\mathcal{L}_4\\): full coordinated learning across the fleet | At \\(\mathcal{L}_0\\): the node survives but does nothing beyond staying alive. At \\(\mathcal{L}_4\\): every optimization layer is running |
| \\(\mathbf{H}(t)\\): health vector | One score per subsystem, each in \\([0,1]\\) | Per-subsystem health across \\(k\\) monitored components. For RAVEN with \\(k=6\\), a vector like \\([0.9, 0.3, 1.0, \ldots]\\) immediately flags the second subsystem as critically degraded | Any component at 0 = failed, which triggers self-healing. All at 1.0 = nominal, and no action is required |
| \\(D(t)\\): state divergence | 0 = in sync with fleet, 1 = fully isolated state | How far this node's local state has drifted from fleet consensus during disconnection: the debt the system accumulates by operating autonomously | At \\(D=0\\): zero reconciliation cost at reconnection. At \\(D=1\\): maximum reconciliation cost: the node may need to replay the entire partition period |
| \\(R(t)\\): resource availability | \\([0, 1]\\) | Normalized composite of battery SOC, free memory, and idle CPU. Critical threshold: {% katex() %}R_{\text{crit}} \approx 0.2{% end %}. Formal definition: [Definition 1](#def-1) below | At \\(R > 0.2\\): normal degraded operation. At \\(R < 0.2\\): emergency resource shedding, and capability steps down toward \\(\mathcal{L}_0\\) |

*(\\(\mathbf{H}(t)\\) here is a per-node vector of cardinality \\(k\\), one entry per monitored subsystem within a single node. A fleet-wide health vector \\(\mathbf{H} \in [0,1]^n\\) over all \\(n\\) nodes would collect one such per-node score \\(h_i\\) per node.)*

<span id="def-1"></span>
**Definition 1** (Resource State). *Let \\(R(t) \in [0, 1]\\) denote the normalized composite resource availability at time \\(t\\):*

{% katex(block=true) %}
R(t) = \frac{E_{\text{battery}}(t)}{E_{\text{total}}} \cdot w_E + \frac{M_{\text{free}}(t)}{M_{\text{total}}} \cdot w_M + \frac{\text{CPU}_{\text{idle}}(t)}{\text{CPU}_{\text{total}}} \cdot w_C
{% end %}

*with weights \\(w_E + w_M + w_C = 1\\). Critical threshold: {% katex() %}R_{\text{crit}} \approx 0.2{% end %}: 20% composite resource availability triggers survival mode regardless of connectivity state.*

Here \\(E_{\text{total}}\\) is the full battery capacity, so each term, and therefore \\(R(t)\\), stays in \\([0, 1]\\).

### Notation Legend

Several symbols carry different meanings depending on context. The table below lists every symbol with multiple roles in this article, and the subscript or context always resolves the ambiguity.

| Symbol | Primary Meaning | Other Roles (subscript disambiguates) |
| :--- | :--- | :--- |
| \\(\mathcal{A}_x\\) | Assumption set: subscript names the scenario | Distinct from the authority tier \\(\mathcal{Q}_j\\) and the anti-fragility coefficient \\(\mathbb{A}\\) |
| \\(\mathcal{Q}_j\\) | Authority tier: Node (0), Cluster (1), Fleet (2), Command (3) | Text variant {% katex() %}\mathcal{Q}_{\text{delegated}}{% end %} for delegated authority |
| \\(\mathbb{A}\\) | Anti-fragility coefficient \\((P_1 - P_0)/\sigma\\), a scalar | Distinct from assumption set \\(\mathcal{A}\\), as the double-struck A signals |
| \\(\mathcal{U}\\) | Action or control space in optimization | Domain of optimization: \\(a \in \mathcal{U}\\) |
| \\(\Gamma\\) | Constraint set of all deployment constraints | Appears as \\(c \in \Gamma\\) and {% katex() %}\sigma: \Gamma \to \mathbb{N}{% end %} |
| \\(\mathcal{C}\\) | Connected regime: highest connectivity state | Distinct from the constraint set \\(\Gamma\\). Regime tuple {% katex() %}\mathcal{C}, \mathcal{D}, \mathcal{I}, \mathcal{N}{% end %} |
| \\(E\\) | Edge-ness Score \\(\geq 0\\) classifying deployment type, about 1 at its reference values | Threshold comparisons: \\(E < 0.3\\) = cloud-viable, \\(E \geq 0.6\\) = full-edge |
| \\(T_d\\) | Energy per local compute decision: joules, range 10–100 \\(\mu\text{J}\\) | Subscript d = "decide", never a time value |
| \\(T_s\\) | Energy per radio packet transmission: joules, range 1–10 mJ | Subscript s = "send". The pairings used in this post give \\(T_s / T_d \approx 10^2\\) to \\(10^3\\), and the extreme ends of the two ranges allow 10 to 1000 |
| \\(\tau\\) | Loop delay {% katex() %}\tau_{\text{fb}}{% end %}, staleness {% katex() %}\tau_{\text{stale}}{% end %}, partition duration {% katex() %}\tau_{\text{partition}}{% end %}, burst duration {% katex() %}\tau_{\text{burst}}{% end %} | Subscript selects the role. Bare \\(\tau\\) = {% katex() %}\tau_{\text{fb}}{% end %}, and \\(\tau^\*\\) = Inversion Threshold |
| \\(\gamma\\) | Semantic convergence factor ([Definition 5b](#def-5b)), staleness-weight decay \\(\gamma_s\\), RBF kernel bandwidth \\(\gamma_{\text{rbf}}\\), Byzantine reputation rates {% katex() %}\gamma_{\text{decay}}, \gamma_{\text{recover}}{% end %} | Bare \\(\gamma\\) = Definition 5b in this article. Holt-Winters seasonal smoothing is \\(s_{\text{hw}}\\), and subscripts select the other roles |
| \\(k_i\\) | Weibull shape for regime \\(i\\): controls partition tail heaviness | \\(k_\mathcal{N} < 1\\) = heavy tail, \\(k=1\\) = exponential, \\(k>1\\) = light tail. Distinct from uppercase \\(K\\) (control loop gain), and \\(k_\mathcal{N}\\) is a Weibull parameter never used as a gain |
| \\(\lambda_i\\) | Weibull scale for regime \\(i\\): sets characteristic sojourn time | {% katex() %}\mathbb{E}[T_i] = \lambda_i\,\Gamma(1+1/k_i){% end %}, and at \\(k=1\\): \\(\lambda_i = 1/q_i\\) |
| {% katex() %}T_{\mathrm{acc}}{% end %} | Partition duration accumulator: contiguous time in \\(\mathcal{N}\\) | Reset to 0 on partition end. Input to the time-varying anomaly threshold \\(\theta^\*(t)\\) |
| {% katex() %}Q_{0.95}{% end %} | P95 partition duration planning threshold | {% katex() %}Q_{0.95} = \lambda_\mathcal{N}(\ln 20)^{1/k_\mathcal{N}}{% end %}. On an MCU it costs one `pow()` call |
| {% katex() %}\gamma_{\mathrm{FN}}{% end %} | False-negative cost escalation rate \\(\geq 0\\) | 0 = static threshold, 2.0 = OUTPOST calibration, bounded by \\([0, 5]\\) in practice |
| \\(\beta\\) | Reconciliation cost ([Proposition 1](#prop-2)), Holt-Winters trend coefficient, bandwidth asymmetry {% katex() %}\beta = B_{\text{backhaul}}/B_{\text{local}}{% end %}, Gamma prior rate \\(\beta_i^0\\) | Subscript or context selects the meaning |
| {% katex() %}\rho_{\text{energy}}{% end %} | Compute-to-transmit energy ratio {% katex() %}\rho_{\text{energy}} = T_d/T_s \approx 10^{-3}\text{–}10^{-2}{% end %}, used in the compute-transmit dominance threshold. The local-dominant compute-cycle ceiling is {% katex() %}1/\rho_{\text{energy}} = T_s/T_d \approx 10^2\text{–}10^3{% end %} | \\(\rho\\) (bare, without subscript) = retry-overhead multiplier in the inversion derivation: a distinct quantity |
| {% katex() %}\rho_J{% end %} | Spatial jamming correlation factor {% katex() %}\rho_J \in [0,1]{% end %}: scales how strongly a neighbor's denial state elevates a node's Denied transition rate (Definition 17) | Distinct from {% katex() %}\rho_{\text{energy}}{% end %} (compute-to-transmit ratio above). {% katex() %}\rho_J = 0{% end %} = independent fading, {% katex() %}\rho_J = 1{% end %} = full area-denial coupling |
| \\(f_g\\) | Gossip contact rate (events/s): fanout rate at which a node contacts random neighbors | Replaces former bare \\(\lambda\\) for gossip rate, distinct from Weibull scale \\(\lambda_i\\) |
| \\(\kappa_{\text{drift}}\\) | Kalman process noise rate (\\(s^{-1}\\)): controls how fast the adaptive baseline adjusts across capability levels | Replaces former \\(\lambda_{\text{drift}}\\), distinct from Weibull scale \\(\lambda_i\\), gossip contact rate \\(f_g\\), and information decay rate \\(\lambda_c\\) |

### Constraint Structure

Three hard constraints govern everything that follows. Violate any one of them and the architecture fails outright. \\(B(t)\\) is available bandwidth, \\(R(t)\\) is remaining resource budget (power, compute, memory combined), \\(K\\) is control loop gain throughout this article, and \\(\tau\\) is loop delay. Here \\(\tau\\) means {% katex() %}\tau_{\text{fb}}{% end %}, and the Notation Legend above lists the other roles \\(\tau\\) plays.

> **Scope (LTI assumption):** The following constraint is derived under Linear-Time-Invariant dynamics. When power-shedding makes \\(T_\text{tick}\\) mode-dependent, the system becomes a switched linear system and this bound must be tightened by a factor this post does not derive.

{% katex(block=true) %}
\begin{aligned}
&B(t) \leq B_{\max} \cdot C(t) && \text{(bandwidth scales with connectivity)} \\
&\mathcal{L}(t) \leq f(C(t), R(t)) && \text{(capability bounded by connectivity + resources)} \\
&K < \frac{1}{1 + \tau/T_{\text{tick}}} && \text{(control loop stability)}
\end{aligned}
{% end %}

This gain bound assumes linear time-invariant dynamics. Because {% term(url="#def-3", def="Hybrid Capability Automaton: models the edge node as a hybrid automaton with discrete capability modes and continuous error-state dynamics") %}Definition 3{% end %} introduces a switched system across capability modes {% katex() %}q \in \{L_0, L_1, L_2, L_3, L_4\}{% end %}, the loop delay \\(\tau\\) and sampling period {% katex() %}T_{\text{tick}}{% end %} both become mode-dependent. The bound is unsafe for production control tuning until a dwell-time analysis covers those mode switches, and this post leaves that analysis open.

> **Constraint 1**: The radio link is the ceiling. When \\(C(t)\\) drops, available bandwidth drops proportionally and at once. At \\(C=0\\), the ceiling is zero.
>
> **Constraint 2**: You cannot run capabilities you cannot power. If connectivity or resources fall below a threshold, the corresponding capability level must shut down.
>
> **Constraint 3**: If the control loop gain \\(K\\) is too high relative to the feedback delay \\(\tau\\), the healing loop oscillates and never converges. Driving is the analogy: the faster the road curves, the earlier you must steer.

A fourth constraint captures the energy asymmetry that distinguishes edge from cloud, and it forces every architectural choice from the ground up.

{% katex(block=true) %}
T_s / T_d \gg 1 \quad \text{(radio dominates the energy budget)}
{% end %}

> Transmitting one radio packet costs a hundred to a thousand times the energy of one local compute operation on the hardware classes below. A system that offloads decisions to the cloud to "save compute" burns orders of magnitude more energy on the radio link than it saves on silicon.

<span id="def-2"></span>
**Definition 2** (Energy-per-Decision Metric). *The total energy cost of decision \\(a\\) is:*

{% katex(block=true) %}
\mathcal{E}(a,\,C) = n_c(a)\cdot T_d \;+\; n_s(a,\,C)\cdot T_s
{% end %}

*where \\(n_c(a)\\) is the number of local compute cycles required, \\(n_s(a, C)\\) is the number of radio packets required (zero when \\(C = 0\\)), \\(T_d\\) is joules per compute operation, and \\(T_s\\) is joules per transmitted packet.*

This metric reframes every architectural choice as an energy budget problem. Sending one {% term(url="", def="Epidemic dissemination protocol where each node contacts random neighbors to propagate state. It converges in logarithmically many rounds") %}gossip{% end %} packet costs the same as running {% katex() %}T_s/T_d \approx 10^3{% end %} local inference cycles on the OUTPOST hardware below, and a hundred on RAVEN.

<span id="prop-1"></span>
**Compute-transmit dominance threshold.** Compare running a decision locally, at energy \\(n_c(a)\,T_d\\), with offloading it in a single radio packet at energy \\(T_s\\). Definition 2 makes local computation the cheaper side for any decision requiring fewer than {% katex() %}1/\rho_{\text{energy}}{% end %} compute cycles, where {% katex() %}\rho_{\text{energy}} = T_d/T_s{% end %} is the energy ratio. The comparison is a direct reading of the hardware ratio:

On {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %}, {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}, and {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} hardware, one radio packet costs as much energy as one hundred to one thousand local compute operations (table below), so any algorithm below that count runs locally.

{% katex(block=true) %}
\mathcal{E}(a,\,C = 0) < \mathcal{E}(a,\,C > 0) \iff n_c(a) < \frac{1}{\rho_{\text{energy}}} = \frac{T_s}{T_d}
{% end %}

> Running a decision locally is cheaper than transmitting it whenever the local compute footprint is less than \\(T_s/T_d\\), between 100 and 1000 cycles on the hardware below *(illustrative value)*. That ratio is a hardware constant that no policy can change.

The "send everything to the cloud" model carries a hidden energy penalty: on most edge hardware, running a local inference pass costs less than transmitting a single sensor packet. Any algorithm with fewer operations than the platform ratio \\(T_s/T_d\\) (100 on RAVEN and 1,000 on OUTPOST, *illustrative values*) should run locally, regardless of connectivity, because the radio link costs more energy than the silicon. The penalty shows up only when both sides of the comparison are instrumented.

> **Empirical status**: The threshold {% katex() %}1/\rho_{\text{energy}} \approx 100\text{–}1000{% end %} cycles *(illustrative value)* is derived from order-of-magnitude datasheet estimates for representative hardware classes. Actual \\(T_d\\) and \\(T_s\\) values vary by \\(2{-}5\\times\\) *(illustrative value)* across specific MCU and radio combinations and must be measured on the target platform before using this threshold for design decisions.

*For {% katex() %}\rho_{\text{energy}} = 10^{-3}{% end %} (tactical radio): any decision requiring fewer than 1,000 *(illustrative value)* local compute cycles is cheaper to run locally than to transmit, even when connectivity is available.*

**Design consequence**: The {% term(url="#term-inversion", def="Disconnection threshold above which partition-first architecture outperforms cloud-first, derived from the condition that edge utility equals cloud utility") %}inversion threshold{% end %} \\(\tau^\*\\) from {% term(url="#prop-2", def="Inversion Threshold: partition-first architecture yields higher expected utility than cloud-native patterns when disconnection probability exceeds the threshold") %}Proposition 1{% end %} has an energy analog. Even when \\(P(C(t)=0) < \tau^\*\\) and distributed autonomy does not strictly dominate cloud control on latency or capability grounds, it may still dominate on energy grounds if {% katex() %}n_c < 1/\rho_{\text{energy}}{% end %}. At the edge, physics mandates local compute as much as connectivity does.

\\(T_d\\) and \\(T_s\\) must be measured on the actual hardware at operating temperature. If \\(\rho_{\text{energy}}\\) is estimated from datasheets, thermal throttling at high CPU load can double \\(T_d\\), halving the dominance threshold and reclassifying algorithms from local-dominant to radio-optimal.

**Illustrative hardware parameters** (order-of-magnitude estimates consistent with representative datasheets for each platform class, unmeasured, so calibrate \\(T_d\\) and \\(T_s\\) for the target hardware):

<div class="illustrative">

| System | \\(T_d\\) | \\(T_s\\) | \\(\rho_{\text{energy}}\\) | Local-dominant threshold |
| :--- | :--- | :--- | :--- | :--- |
| RAVEN drone MCU | \\(50\\,\mu\text{J}\\) *(illustrative value)* | {% katex() %}5\,\text{mJ}{% end %} *(illustrative value)* | {% katex() %}10^{-2}{% end %} | \\(<100\\) compute cycles |
| CONVOY vehicle ECU | \\(20\\,\mu\text{J}\\) | {% katex() %}8\,\text{mJ}{% end %} | {% katex() %}2.5\times10^{-3}{% end %} | \\(<400\\) compute cycles |
| OUTPOST sensor node | \\(10\\,\mu\text{J}\\) | {% katex() %}10\,\text{mJ}{% end %} | {% katex() %}10^{-3}{% end %} | \\(<1000\\) compute cycles |

</div>

**Detection-value extension**: the {% term(url="#prop-1", def="Compute-transmit dominance threshold: local computation is energetically cheaper than radio offloading for decisions needing fewer compute cycles than one radio packet costs, about a hundred to a thousand") %}compute-transmit dominance threshold{% end %} assumes all local computation has equivalent value per unit energy. For decision processes that prevent high-cost downstream events (anomaly detection avoiding cascading failure, intrusion detection preventing node compromise), the effective dominance threshold extends. Let {% katex() %}U_{\text{detect}}{% end %} denote the energy-equivalent value of a correct detection (joules of downstream cost avoided). The extended dominance condition is:

{% katex(block=true) %}
n_c < \frac{T_s + U_{\text{detect}}}{T_d}
{% end %}

For {% katex() %}U_{\text{detect}} = k \cdot T_s{% end %}, the local-dominant region expands by factor \\((1 + k)\\):

<div class="illustrative">

| {% katex() %}U_{\text{detect}}{% end %} | RAVEN extended threshold | Design implication |
| :--- | :--- | :--- |
| \\(T_s\\) (one avoided spurious alert) | \\(n_c < 200\\) | Models up to 2x more complex are local-dominant |
| \\(5\\,T_s\\) (cluster-level false positive) | \\(n_c < 600\\) | Medium-complexity models (autoencoder, small TCN) justified |
| \\(10\\,T_s\\) (mission-abort cost) | \\(n_c < 1{,}100\\) | Full TCN ensemble remains energetically dominant |

</div>

Quantifying {% katex() %}U_{\text{detect}}{% end %} requires estimating the failure cost, the energy and mission consequence of missing an anomaly, which is system-specific. The same extended threshold governs the choice between EWMA, TCN, and ensemble anomaly models on resource-constrained edge nodes.

**The autonomic floor problem.** The energy analysis above assumes the autonomic management stack itself fits within the available headroom. Ultra-constrained MCUs carry 4–32 KB *(illustrative value)* of SRAM. On them, even a minimal EWMA baseline (80 B *(illustrative value)*) paired with a Merkle-tree health ledger (8 KB *(illustrative value)*) and a gossip table (1 KB *(illustrative value)*) can exceed the memory left for autonomic management before a single mission byte runs. This is the *autonomic floor problem*: the monitoring stack outweighs its subject. A stack that defers its own initialization until anomaly evidence accumulates could shrink the active footprint from 13 KB *(illustrative value)* toward 200 bytes *(threshold)*, but this post does not build one.

> **Memory Tier Summary**: The capability hierarchy maps directly to memory allocation. {% katex() %}\mathcal{L}_0{% end %} requires only volatile SRAM for heartbeat state, a few hundred bytes *(illustrative value)*. {% katex() %}\mathcal{L}_1{% end %} (anomaly detection) requires enough working memory for the adaptive baseline estimator, typically 4–8 KB *(illustrative value)* per sensor stream. {% katex() %}\mathcal{L}_2{% end %} (self-healing) requires persistent storage for the recovery plan DAG, typically 32–128 KB *(illustrative value)*. {% katex() %}\mathcal{L}_3{% end %} (fleet coherence) requires proportional CRDT state, growing with fleet size. {% katex() %}\mathcal{L}_4{% end %} (anti-fragility) requires reinforcement learning weight tables, typically 2–16 KB *(illustrative value)* depending on the arm count.

**Power-contingent operating modes and the switched-system regime.** The energy analysis above treats \\(T_d\\) and \\(T_s\\) as fixed hardware constants. In practice, thermal throttling and power-shedding make \\(T_d\\) a function of the current capability level \\(q\\). A node under 50% thermal throttle doubles compute time per operation, directly inflating {% katex() %}\mathcal{E}(a, C){% end %}:

<div class="illustrative">

| System | \\(T_d\\) (L3, full) | \\(T_d\\) (L1, 50% throttle) | \\(T_d\\) (L0, monitor only) |
| :--- | :--- | :--- | :--- |
| RAVEN drone MCU | \\(50\\,\mu\text{J}\\) | \\(100\\,\mu\text{J}\\) | \\(150\\,\mu\text{J}\\) |
| CONVOY vehicle ECU | \\(20\\,\mu\text{J}\\) | \\(40\\,\mu\text{J}\\) | \\(65\\,\mu\text{J}\\) |
| OUTPOST sensor node | \\(10\\,\mu\text{J}\\) | \\(22\\,\mu\text{J}\\) | \\(35\\,\mu\text{J}\\) |

</div>

This mode-dependence is the surface symptom of a deeper structural problem. A healing control loop assumes constant \\(A\\) and \\(B\\) matrices in \\(\dot{x} = Ax + Bu\\). Power-shedding changes {% katex() %}T_{\text{tick}}(q){% end %} (the MAPE-K sampling period) and \\(K(q)\\) (the control gain), and the system becomes a **switched linear system** that jumps between discrete stability envelopes as capability degrades. Two definitions frame the problem.

<span id="def-3"></span>

**Definition 3** (Hybrid Capability Automaton). *The edge node's closed-loop autonomic dynamics are modeled as a hybrid automaton:*

{% katex(block=true) %}
\mathcal{H} = \bigl(Q,\; X,\; f,\; \mathrm{Inv},\; \mathrm{Guard},\; \Pi\bigr)
{% end %}

*The discrete and continuous state components are:*

- *{% katex() %}Q = \{L_0, L_1, L_2, L_3, L_4\}{% end %} are the discrete capability modes.*
- *{% katex() %}X \subseteq \mathbb{R}^{d_{\max}+1}{% end %} is the continuous error-state space with {% katex() %}x = [e(t),\, e(t-1),\, \ldots,\, e(t - d_{\max})]^\top{% end %}, the MAPE-K anomaly-threshold error history.*

*The flow and invariant for each mode are:*

- *\\(f_q(x, u) = A_q x + B_q u\\) is the mode-\\(q\\) flow, where \\(A_q\\) is the delay-chain companion matrix and {% katex() %}B_q = [-K_q, 0, \ldots, 0]^\top{% end %} is the gain vector.*
- *{% katex() %}\mathrm{Inv}_q = \{R(t) \in [R_q^{\mathrm{lo}},\, R_q^{\mathrm{hi}})\}{% end %} is the mode-\\(q\\) invariant expressed via the composite resource state \\(R(t)\\) from {% term(url="#def-1", def="Resource State: normalized composite of battery charge, free memory, and idle CPU between zero and one. Falling below 0.2 triggers survival mode regardless of connectivity state") %}Definition 1{% end %}.*

*Transitions are governed by:*

- *{% katex() %}\mathrm{Guard}_{q \to q'}{% end %} fires when \\(R(t)\\) exits {% katex() %}\mathrm{Inv}_q{% end %}.*
- *\\(\Pi\\) is the semi-Markov transition matrix governed by the Weibull partition model ({% term(url="#def-13", def="Weibull Partition Duration Model: replaces the memoryless Markov model with Weibull-distributed sojourn times to capture the heavy tail of long blackouts") %}Definition 13{% end %}, below).*

> Think of this as a state machine where each mode has its own stability rules. The guard fires when the resource state \\(R(t)\\) drops out of a mode's valid range, like a thermostat tripping a relay. The error history \\(x\\) carries over across transitions with no reset, so every mode jump inherits the full consequence of what came before.

State resets are **absent**: the error history \\(x\\) is continuous across mode transitions. Every capability-level change is therefore a potential stability hazard that requires explicit verification, before the transition, that the current state lies inside the target mode's safe region.

<span id="def-4"></span>

**Definition 4** (Stability Region). *For capability level \\(q \in Q\\), the Stability Region {% katex() %}\mathcal{R}_q \subset X{% end %} is the maximal forward-invariant ellipsoidal set under mode-\\(q\\) dynamics: the set of error states from which the healing loop provably converges to equilibrium:*

{% katex(block=true) %}
\mathcal{R}_q = \bigl\{\, x \in X \;\big|\; x^\top P_q\, x \;<\; c_q \,\bigr\}
{% end %}

*where \\(P_q \succ 0\\) is the mode-\\(q\\) Lyapunov matrix computed offline via LMI and \\(c_q > 0\\) is the level-set radius. The stability margin at time \\(t\\) is:*

{% katex(block=true) %}
\rho_q(t) \;=\; 1 - \frac{x(t)^\top P_q\, x(t)}{c_q} \;\in\; (-\infty,\, 1]
{% end %}

> {% katex() %}\mathcal{R}_q{% end %} is the safety envelope for the healing loop at capability level \\(q\\). When the error state \\(x(t)\\) stays inside this ellipse, healing converges. When it exits, \\(\rho_q < 0\\), the loop diverges and must be suspended. The ellipse **shrinks** as the node degrades.

**The shrinking stability envelope.** The table below takes illustrative values for {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} parameters (nominal {% katex() %}\tau_{\text{fb}} = 5\,\text{s}{% end %}, P99 delay \\(= 25\\,\text{s}\\), and the CONVOY Weibull shape \\(k_N = 0.62\\) borrowed as a stand-in, see {% term(url="#def-13", def="Weibull Partition Duration Model: replaces the memoryless Markov model with Weibull-distributed sojourn times to capture the heavy tail of long blackouts") %}Definition 13{% end %}, below). Reduced sensing and thermal throttling also lengthen the observe-to-act path, so the loop delay is mode-dependent: {% katex() %}\tau_{\text{fb}}(q) = 5{% end %}, 13 and 20 s at L3, L2 and L1, all below the P99 delay. The {% katex() %}K_{\max}^{\mathrm{LTI}}{% end %} column is computed as {% katex() %}1/(1 + \tau_{\text{fb}}(q)/T_{\text{tick}}(q)){% end %}. L0 suspends the healing loop, so its gain is zero by design. The gain-scheduled gain {% katex() %}K_{\mathrm{gs}}{% end %} and the stability-region radius are illustrative values of the kind an offline LMI solution produces, with no solution reported here:

<div class="illustrative">

| Mode \\(q\\) | {% katex() %}T_{\text{tick}}(q){% end %} | {% katex() %}K_{\max}^{\mathrm{LTI}}(q){% end %} | {% katex() %}K_{\mathrm{gs}}{% end %} at \\(\rho = 0.5\\) | \\(\mathcal{R}_q\\) radius |
| :--- | :--- | :--- | :--- | :--- |
| L3 (nominal) | 5 s | 0.50 | 0.43 | \\(4.2\sigma\\) |
| L2 (reduced sensing) | 8 s | 0.38 | 0.32 | \\(3.5\sigma\\) |
| L1 (thermal throttle) | 10 s | 0.33 | 0.28 | \\(2.8\sigma\\) |
| L0 (monitoring only) | 60 s | 0 | n/a | n/a |

</div>

A fault at \\(3.2\sigma\\) lies safely inside {% katex() %}\mathcal{R}_{L3}{% end %} (radius \\(4.2\sigma\\)) and is correctable. The **identical fault** under L1 thermal throttle exceeds {% katex() %}\mathcal{R}_{L1}{% end %} (radius \\(2.8\sigma\\)), and the healing loop diverges without a prior gain reduction. A guardrail that checks the target region before each transition would catch this and derate the gain first.

### Prerequisite Ordering

Capabilities form a directed acyclic graph where \\(A \prec B\\) means "\\(A\\) must be validated before \\(B\\) is useful":

{% katex(block=true) %}
\text{Hardware Trust} \prec \mathcal{L}_0 \prec \text{Self-Measurement} \prec \text{Self-Healing} \prec \text{Fleet Coherence} \prec \text{Anti-Fragility}
{% end %}

**Design consequence**: Building {% term(url="", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters, so the system at day 30 outperforms the system at day 1") %}anti-fragility{% end %} before self-healing wastes effort. A node that learns from stress but cannot heal itself amplifies its own failures.

### Objective Hierarchy

The system optimizes four objectives in strict lexicographic order: each must be satisfied before the next is considered. This ordering is a correctness condition.

| Priority | Objective | Formula | Design Consequence |
| :---: | :--- | :--- | :--- |
| 1 | **Survival** | {% katex() %}\min P(\mathcal{L} \to 0){% end %} | Never sacrifice L0 for higher capability |
| 2 | **Autonomy** | {% katex() %}\max \mathbb{E}[\mathcal{L} \mid \Xi = \mathcal{N}]{% end %} | Capability under partition drives architecture |
| 3 | **Coherence** | {% katex() %}\min \mathbb{E}[\tau_{\text{reconcile}}]{% end %} | Design for fast merge at reconnection |
| 4 | **Anti-fragility** | \\(\max \mathbb{A}\\) | Learn from stress and improve under adversity |

**Primary metric**: Expected integrated capability {% katex() %}\mathbb{E}[\int_0^T \mathcal{L}(t)\, dt]{% end %}. This quantity drives threshold placement, resource allocation, and every protocol design trade-off throughout the series.

### System Boundaries

Decision scope determines protocol complexity and partition tolerance. Wider scope demands higher connectivity to execute, and narrower scope succeeds even in full partition.

| Boundary | Timescale | Protocol | What Happens at Partition |
| :--- | :--- | :--- | :--- |
| **Node** | Milliseconds | Local state only | Fully autonomous, so partition has no effect |
| **Cluster** | Seconds to minutes | Gossip | Cluster operates independently with no external coordination |
| **Fleet** | Minutes to hours | Hierarchical sync | Delegate to cluster leads with pre-authorized bounds |
| **Command** | Hours to days | Human-in-loop | Defer non-critical decisions and execute within the pre-authorized envelope |

Authority tier {% katex() %}\mathcal{Q}_j{% end %} for {% katex() %}j \in \{0,1,2,3\}{% end %} classifies decisions by scope: {% katex() %}\mathcal{Q}_0{% end %} (node), {% katex() %}\mathcal{Q}_1{% end %} (cluster), {% katex() %}\mathcal{Q}_2{% end %} (fleet), {% katex() %}\mathcal{Q}_3{% end %} (command). Higher authority requires higher connectivity, and partition triggers delegation to lower tiers with bounded autonomy.

---

<span id="term-inversion"></span>
## The Inversion Thesis

Fog computing {{ cite(ref="5", title="Bonomi et al. (2012). Fog Computing and Its Role in the IoT") }}, mobile edge computing {{ cite(ref="6", title="ETSI GS MEC 003 (2019). MEC Framework and Reference Architecture") }}, and the edge-cloud continuum share one foundational assumption: connectivity is the baseline state, and disconnection is an exception to recover from. This section inverts that assumption formally. **Partition is the baseline. Connectivity is the opportunity.** The derivation below establishes exactly where the crossover happens.

**Cloud architecture** assumes \\(P(C = 0) < 0.01\\) and {% katex() %}\mathbb{E}[T_{\text{partition}}] < 60{% end %} seconds. Partition handling exists but receives minimal optimization effort, as a fallback and never a design mode.

**Edge architecture** {{ cite(ref="7", title="Satyanarayanan (2017). The Emergence of Edge Computing") }}operates under \\(P(C = 0) > 0.15\\) and {% katex() %}\mathbb{E}[T_{\text{partition}}] > 1800{% end %} seconds. Under these conditions, designing for disconnection as baseline *provably* outperforms designing for connectivity as baseline once partition probability passes a computable threshold.

**Bounded claim**: The difference becomes categorical above threshold \\(\tau^\*\\). Below \\(\tau^\*\\), cloud patterns may suffice. Above it, they cannot.

**Assumption Set** {% katex() %}\mathcal{A}_{inv}{% end %}:
- \\(A_1\\): Mission continues during partition (no external abort trigger).
- \\(A_2\\): Decisions have bounded latency requirement \\(\delta_d < \infty\\) (\\(\delta_d\\) = decision latency in seconds, distinct from \\(T_d\\), the energy-per-decision metric in {% term(url="#def-2", def="Energy-per-Decision Metric: total energy cost combines compute and transmit costs. One radio packet costs about a hundred to a thousand local compute operations") %}Definition 2{% end %}).
- \\(A_3\\): Synchronization period \\(\delta_s\\) is finite and {% katex() %}\delta_s \geq \delta_d{% end %}.
- \\(A_4\\): Retry overhead {% katex() %}\rho(p) > 0{% end %} on failed coordination attempts, non-decreasing in \\(p\\), with its functional form underdetermined. The baseline planning calibration ({% katex() %}\tau^* \approx 0.40{% end %}) assumes constant {% katex() %}\rho = \rho_0{% end %} (fixed overhead, e.g., TDMA or polling MAC). The adjusted range (\\(\tau^\* \in [0.12, 0.18]\\)) instead assumes {% katex() %}\rho(p) = \rho_0\,p/p_{\text{ref}}{% end %} (TCP-like congestion growth). Model-agnostic bounds are developed in "Retry Model Sensitivity" within the {% term(url="#prop-2", def="Inversion Threshold: partition-first architecture yields higher expected utility than cloud-native patterns when disconnection probability exceeds the threshold") %}Proposition 1{% end %} proof.

<style>
#tbl_cloud_vs_edge + table th:first-of-type { width: 28%; }
#tbl_cloud_vs_edge + table th:nth-of-type(2) { width: 36%; }
#tbl_cloud_vs_edge + table th:nth-of-type(3) { width: 36%; }
</style>

The table below makes explicit the eight structural assumptions where cloud-native and tactical edge systems differ. Each row separates two **different architectural universes**, a gap much wider than a performance difference.

<div id="tbl_cloud_vs_edge"></div>

| Assumption | Cloud-Native Systems | Tactical Edge Systems |
| :--- | :--- | :--- |
| **Connectivity baseline** | Available, reliable, optimizable | Contested, intermittent, adversarial |
| **Partition frequency** | Exceptional (<0.1% of operating time)* | Normal (>10% of operating time) |
| **Latency character** | Variable but bounded | Unbounded (including \\(\infty\\)) |
| **Central coordination** | Always reachable (eventually) | May never be reachable |
| **Human operators** | Available for escalation | Cannot assume availability |
| **Decision authority** | Centralized, delegated on failure | Distributed, aggregated on connection |
| **State synchronization** | Continuous or near-continuous | Opportunistic, burst-oriented |
| **Trust model** | Network is trusted | Network is actively hostile |

*\*Based on major cloud provider SLAs (AWS, GCP, Azure) targeting 99.9%+ availability. Actual partition rates vary by region and service tier.*

<span id="def-5"></span>
**Definition 5** (Connectivity State). The {% term(url="#def-5", def="Continuous value between zero and one giving the current fraction of nominal bandwidth available. Zero means fully denied and one means full connectivity. Regime classification discretizes it into four operating modes") %}connectivity state{% end %} {% katex() %}C(t): \mathbb{R}^+ \rightarrow [0,1]{% end %} is a right-continuous stochastic process where \\(C(t) = 1\\) denotes full connectivity, \\(C(t) = 0\\) denotes complete partition, and intermediate values represent degraded connectivity as a fraction of nominal bandwidth.

> **Plain English**: \\(C(t)\\) is simply the fraction of your radio link that's working right now, a continuous dial from zero (blackout) to one (full capacity). "Right-continuous" means that when the link drops, it drops instantly, with no grace period. The regime \\(\Xi(t)\\) then maps this continuous signal to one of four discrete behaviors.

<span id="def-6"></span>
**Definition 6** (Connectivity Regime). A system operates in the **cloud regime** if {% katex() %}\mathbb{E}[C(t)] > 0.95{% end %} and \\(P(C(t) = 0) < 0.01\\). A system operates in the **contested edge regime** if {% katex() %}\mathbb{E}[C(t)] < 0.5{% end %} and \\(P(C(t) = 0) > 0.1\\) {{ cite(ref="7", title="Satyanarayanan (2017). The Emergence of Edge Computing") }}.

> **Plain English**: Cloud regime means connectivity is nearly always there, with less than 1% chance of full blackout. Contested edge means the link is below half-capacity on average and fully dark more than 10% of the time. Most tactical and industrial deployments measured in the field sit firmly in the edge regime before architecture is chosen.

*Note on terminology: "Partition" refers to a contiguous duration spent in the Denied regime (C(t) = 0). "Denied regime" (state {% katex() %}\mathcal{N}{% end %}) is the connectivity state itself, and "disconnection" is a generic informal term for either. "Partition duration" is always a time interval and never a state label.*

> **Analogy:** A ship's navigator switches from GPS to dead reckoning to compass-only as the signal degrades. Each mode makes a different accuracy and resource trade-off, with no guarantee of returning to the previous mode.

**Logic:** The regime process discretizes the continuous link-quality signal \\(C(t)\\) via fixed thresholds. The semi-Markov model ({% term(url="#def-12", def="Connectivity Semi-Markov Process: an embedded Markov chain governs which regime follows next. Weibull sojourn times govern how long each regime lasts, capturing heavy-tailed partition risk absent from the memoryless baseline") %}Definition 12{% end %}) governs how long the system stays in each regime and which regime follows next.

{% mermaid() %}
stateDiagram-v2
    [*] --> Connected
    Connected --> Degraded : RTT spike / partial loss
    Connected --> Denied : total link failure
    Degraded --> Connected : RTT < tau_low + sync complete
    Degraded --> Denied : loss_rate > L_max
    Denied --> Degraded : partial reconnect
    Denied --> Connected : full reconnect + sync complete
    Connected --> Connected : normal ops
    Degraded --> Degraded : adaptive throttling
    Denied --> Denied : local autonomy
{% end %}

<span id="prop-2"></span>
**Proposition 1** ({% term(url="#prop-2", def="The connectivity level below which distributed autonomy outperforms cloud control") %}Inversion Threshold{% end %}). Under assumption set {% katex() %}\mathcal{A}_{inv}{% end %}, there exists a threshold \\(\tau^\*\\) such that cloud-native coordination patterns yield lower expected utility than partition-first patterns when \\(P(C(t) = 0) > \tau^\*\\).

*When disconnection exceeds a critical fraction, roughly 15% *(illustrative value)* for {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}, building for partition beats assuming connectivity, because retry-storm latency grows faster than reconciliation cost.*

> **The Problem**: Cloud-native systems wait for connectivity to make decisions. When the link is down 15–40% *(illustrative value)* of the time, that wait compounds toward unbounded latency, because the expected wait grows as \\(1/(1-p)\\) and retry overhead adds to it as partition probability enters the retry-storm regime.
>
> **The Trade-off**: Partition-first architecture pays a reconciliation cost \\(\beta\\) every time connectivity resumes. You are trading per-reconnection overhead for freedom from coordination stalls during partition.

> **Analogy:** A field reporter decides whether to phone headquarters or make the editorial call on site. Above a certain call cost, the reporter decides locally. The threshold is the break-even point where the retry-queue overhead exceeds the reconciliation cost.

**Logic:** {% term(url="#prop-2", def="Inversion Threshold: the connectivity level below which distributed autonomy outperforms cloud control, derived by equating expected utility of both architectures") %}Proposition 1{% end %} derives \\(\tau^\*\\) by setting \\(U_{\text{cloud}}(p) = U_{\text{edge}}(p)\\) and solving for the crossover. Above \\(\tau^\*\\), the \\(1/(1-p)\\) latency blowup on the cloud side dominates the fixed reconciliation cost \\(\beta\\) on the edge side.

*Formal Derivation*:

*Note: throughout this derivation, \\(T_d\\) denotes decision latency (seconds) and \\(T_s\\) denotes synchronization period (seconds). Both are distinct from the energy-per-decision and energy-per-packet homonyms in the Notation Legend, which carry the explicit superscript {% katex() %}T_d^{(E)}{% end %} and {% katex() %}T_s^{(E)}{% end %} when disambiguation is needed.*

Let {% katex() %}U_{\text{cloud}}(p){% end %} denote expected utility under cloud-native patterns and {% katex() %}U_{\text{edge}}(p){% end %} under partition-first patterns, where \\(p = P(C(t) = 0)\\).

**Cloud-native utility**: coordination waits for connectivity. Expected decision latency grows with partition probability \\(p\\), where \\(T_s\\) is the synchronization period and \\(\rho\\) is the per-attempt retry overhead *(here \\(\rho\\) is the retry-overhead multiplier, distinct from the energy ratio {% katex() %}\rho_{\text{energy}} = T_d/T_s{% end %} of the {% term(url="#prop-1", def="Compute-transmit dominance threshold: local computation is energetically cheaper than radio offloading for decisions needing fewer compute cycles than one radio packet costs, about a hundred to a thousand") %}compute-transmit dominance threshold{% end %})*:

{% katex(block=true) %}
\mathbb{E}[T_{\text{cloud}}] = T_s \cdot \frac{1}{1-p} + \rho \cdot \frac{p}{1-p}
{% end %}

> The \\(1/(1-p)\\) factor is the geometric series of retry attempts. At \\(p = 0.5\\) *(illustrative value)*, expected latency doubles *(illustrative value)*. At \\(p = 0.9\\) *(illustrative value)*, it is \\(10\\times\\) nominal *(illustrative value)*: the system spends most of its time in the retry queue and little executing decisions.

{% katex(block=true) %}
U_{\text{cloud}}(p) = U_0 - \alpha \cdot \mathbb{E}[T_{\text{cloud}}] = U_0 - \alpha T_s \cdot \frac{1 + \rho/T_s \cdot p}{1-p}
{% end %}

**Partition-first utility**: decisions proceed locally, and the reconciliation cost \\(\beta\\) is paid at reconnection *(here \\(\beta\\) is the reconciliation cost, and the Notation Legend lists its other roles in this series)*:

{% katex(block=true) %}
U_{\text{edge}}(p) = U_0 - \alpha T_d - \beta \cdot (1-p)
{% end %}

> Edge utility has two costs: the fixed cost of a local decision (\\(\alpha T_d\\)) and the reconciliation cost at reconnection (\\(\beta(1-p)\\), which shrinks as \\(p\\) increases because reconnection happens less often). As \\(p \to 1\\), the edge pays almost no reconciliation cost because it never reconnects.

**Threshold derivation**: the gap {% katex() %}\Delta U(p) = U_{\text{edge}}(p) - U_{\text{cloud}}(p){% end %} is strictly increasing in \\(p\\), because the cloud latency term grows as \\(1/(1-p)\\) while the reconciliation term \\(\beta(1-p)\\) shrinks, and it diverges as \\(p \to 1\\). The crossover is therefore unique. When \\(\beta \leq \alpha(T_s - T_d)\\), partition-first already wins at \\(p = 0\\) and \\(\tau^\* = 0\\). Otherwise, setting {% katex() %}U_{\text{cloud}} = U_{\text{edge}}{% end %} gives \\(\tau^\*\\) as the root in \\((0, 1)\\) of:

{% katex(block=true) %}
T_s + \rho\,\tau^* = (1-\tau^*)\left(T_d + \frac{\beta}{\alpha}\,(1-\tau^*)\right)
{% end %}

> *Notation: In this formula, \\(T_s\\) denotes the synchronization period and \\(T_d\\) denotes decision latency, both time quantities in seconds. These are distinct from the energy symbols \\(T_d\\) (joules, energy per decision) and \\(T_s\\) (joules, energy per transmission) defined in {% term(url="#def-2", def="Energy-per-Decision Metric: total energy cost combines compute and transmit costs. One radio packet costs about a hundred to a thousand local compute operations") %}Definition 2{% end %}. To avoid ambiguity, the time quantities are also written \\(\delta_s\\) (synchronization period) and \\(\delta_d\\) (decision latency) elsewhere in this section.*

> \\(\tau^\*\\) is the break-even disconnection rate. Below it cloud coordination is cheaper, and above it local autonomy wins. Both sides are per-decision costs in seconds, multiplied by the connected fraction \\(1-p\\). The left side is the sync period plus the retry overhead. The right side is the local decision plus the reconciliation cost, converted to seconds through \\(\beta/\alpha\\). Plug in the field-measured \\(P(C=0)\\): if it exceeds \\(\tau^\*\\), cloud-native architecture is suboptimal for the deployment under this model.

The inversion threshold is the exact partition probability at which the expected-utility comparison switches sides. Below \\(\tau^\*\\), cloud coordination yields the higher expected utility, and above it the reverse holds. This single number determines the entire architectural regime for a given deployment: a system with \\(\tau^\* = 0.3\\) *(illustrative value)* is cloud-first under 30% *(illustrative value)* denial probability but must be edge-first above it.

For systems where \\(T_s = kT_d\\) with \\(k \geq 5\\) (synchronization slower than decisions) and \\(\beta < \alpha T_s\\) (the validity domain below), this root is small. It falls as \\(\rho\\) grows, so its largest value comes at \\(\rho \to 0\\) and \\(\beta \to \alpha T_s\\), where the condition reduces to {% katex() %}k x^2 + x - k = 0{% end %} with \\(x = 1 - \tau^\*\\). At \\(k = 5\\) that root is \\(\tau^\* \approx 0.095\\), and larger \\(k\\) gives a smaller one. The two utilities contain no term for what cloud coordination adds while the link is up, so the cloud can win only through \\(\beta\\). For planning, the series uses an illustrative calibration that sits above this exact root:

{% katex(block=true) %}
\tau^* \approx \frac{(k-1)T_d}{2kT_d} = \frac{k-1}{2k}
{% end %}

*(where \\(k = \delta_s/\delta_d\\) is the sync-to-decision time ratio)*

For \\(k = 5\\) *(illustrative value)*: \\(\tau^\* = 0.4\\) *(threshold: requires the assumption set 𝒜_inv to hold)*. Because \\(\Delta U\\) is increasing and the exact root lies below 0.1, partition-first has the higher utility at every \\(p\\) above this calibration. Including retry storms (\\(\rho\\) increases superlinearly with \\(p\\)), the effective threshold drops to \\(\tau^\* \in [0.12, 0.18]\\) *(threshold: requires TCP-like congestion backoff at the MAC layer)*.

The retry storm correction works as follows. Under TCP-like congestion collapse, each retry attempt contends with the other active retries, whose number grows in proportion to the partition rate: {% katex() %}\rho(p) \approx \rho_0\,p/p_{\text{ref}}{% end %}, where {% katex() %}p_{\text{ref}} = 0.10{% end %} is the light-jamming reference rate at which \\(\rho = \rho_0\\) (linear in partition rate).

The planning calibration with \\(k=5\\) *(illustrative value)* moves the threshold from \\(p = 0.40\\) *(illustrative value)* to \\(p \approx 0.17\\) *(illustrative value)* at \\(\rho_0 = T_s\\) (retry cost equals one sync period), and to \\(p \approx 0.13\\) *(illustrative value)* at \\(\rho_0 = 2T_s\\). These are planning values. They are not roots of the two utilities above, whose crossover stays below 0.095 for any non-negative retry overhead, so they too can only delay the switch to partition-first. The range \\([0.12, 0.18]\\) *(threshold: requires TCP-like congestion backoff at the MAC layer)* corresponds to \\(\rho_0 \in [T_s, 2T_s]\\), one to two sync periods of retry overhead, a working assumption with no measured backoff data behind it in this post.

**Uniqueness caveat**: The derivation assumes \\(\rho(p)\\) is non-decreasing, which keeps \\(\Delta U\\) strictly increasing and guarantees a unique \\(\tau^\*\\). A nonlinear but increasing \\(\rho(p)\\), such as load-dependent exponential backoff, keeps that uniqueness. It fails when \\(\rho(p)\\) falls fast enough over part of the range. A MAC with a saturation regime does this when heavy jamming briefly reduces contention (TDMA, for example, collapses cleanly without thrashing). Then two crossover points can appear: a lower {% katex() %}\tau^*_1{% end %} where partition-first becomes preferable, and an upper {% katex() %}\tau^*_2{% end %} where cheap retries hand the advantage back to the cloud, and a single-threshold model misses the upper one. In such cases, solve {% katex() %}U_{\text{cloud}} = U_{\text{edge}}{% end %} numerically and verify only one root exists in \\([0, 1]\\) before applying the threshold.

{% term(url="#def-retry-elasticity", def="Retry elasticity η_ρ(p): fractional change in retry cost per fractional change in partition rate. η_ρ=0 means fixed overhead and η_ρ=1 means linearly congestion-dependent") %}Retry elasticity{% end %} {% katex() %}\eta_\rho(p) \triangleq \frac{d \ln \rho}{d \ln p}{% end %} measures the fractional change in retry cost per fractional change in partition rate.

<span id="def-retry-elasticity"></span>
**Retry Model Sensitivity Analysis**: The threshold \\(\tau^\*\\) is sensitive to the functional form of \\(\rho(p)\\). {% term(url="#def-retry-elasticity", def="Retry elasticity η_ρ(p): fractional change in retry cost per fractional change in partition rate. η_ρ=0 means fixed overhead and η_ρ=1 means linearly congestion-dependent") %}Retry elasticity{% end %} {% katex() %}\eta_\rho(p) \triangleq \frac{d \ln \rho}{d \ln p}{% end %}. At \\(\eta_\rho = 0\\) retry cost does not grow with partition rate, and at \\(\eta_\rho = 1\\) it grows proportionally. Four representative models bracket the practical range (all entries assume \\(k = T_s/T_d = 5\\) and \\(\rho_0 = T_s\\), and the \\(\tau^\*\\) ranges are illustrative planning values):

<div class="illustrative">

| Retry Model | \\(\rho(p)\\) Form | Physical Mechanism | \\(\eta_\rho\\) | \\(\tau^\*\\) range |
| :--- | :--- | :--- | :--- | :--- |
| Fixed overhead | \\(\rho_0\\) | TDMA slot reservation, Link-16 fixed slot | 0 | ~0.40 |
| Soft exponential backoff | {% katex() %}\rho_0 e^{p}{% end %} | CSMA/CA at low-to-moderate channel load | 0 to 1 | ~0.25–0.38 |
| TCP-like linear congestion | {% katex() %}\rho_0\,p/p_{\text{ref}}{% end %} | AIMD, where each retry competes with concurrent retries | 1 | ~0.12–0.18 |
| Hard channel saturation | {% katex() %}\rho_0\,(p/p_{\text{ref}})/(1-p/p_{\max}){% end %}, {% katex() %}p_{\max} < 1{% end %} | Frequency-limited tactical net with no retry above {% katex() %}p_{\max}{% end %} | 1 to \\(\infty\\) near {% katex() %}p_{\max}{% end %} | Below 0.12 near {% katex() %}p_{\max}{% end %} |

</div>

**Model-agnostic bound**: For any \\(\rho(p)\\) with {% katex() %}\eta_\rho \geq 0{% end %}, retry overhead non-decreasing in \\(p\\), the threshold satisfies {% katex() %}\tau^* \leq \tau^*_{\text{fixed}} \approx 0.40{% end %} *(threshold: requires fixed-overhead MAC such as TDMA or Link-16)*. Within this model, no MAC protocol with non-negative congestion response can produce a \\(\tau^\*\\) above 0.40 *(threshold: requires fixed-overhead MAC such as TDMA or Link-16)*.

The MAC protocol drives most of the variation, more than the synchronization ratio \\(k\\) does: systems with identical \\(k\\) values but different protocols can differ in \\(\tau^\*\\) by a factor of 3–4 *(illustrative value)*.

Retry elasticity is estimated by measuring mean per-attempt retry cost at \\(p_1 = 0.10\\) (light jamming) and \\(p_2 = 0.30\\) (moderate jamming). The {% term(url="#def-retry-elasticity", def="Retry elasticity η_ρ(p): fractional change in retry cost per fractional change in partition rate. η_ρ=0 means fixed overhead and η_ρ=1 means linearly congestion-dependent") %}retry elasticity{% end %} estimate is:

{% katex(block=true) %}
\hat{\eta}_\rho = \frac{\ln\bigl(\hat{\rho}(0.30) / \hat{\rho}(0.10)\bigr)}{\ln 3}
{% end %}

The three regimes of retry elasticity determine the threshold range to use:

- {% katex() %}\hat{\eta}_\rho < 0.3{% end %} *(theoretical bound)*: use {% katex() %}\tau^* \in [0.35, 0.40]{% end %} *(threshold: requires fixed-overhead MAC such as TDMA or Link-16)*.
- {% katex() %}0.3 \leq \hat{\eta}_\rho \leq 1.2{% end %} *(theoretical bound)* (TCP-like congestion response): use {% katex() %}\tau^* \in [0.12, 0.30]{% end %} *(threshold: requires TCP-like congestion backoff at the MAC layer)*.
- {% katex() %}\hat{\eta}_\rho > 1.2{% end %} *(theoretical bound)* (super-linear congestion): solve {% katex() %}U_{\text{cloud}} = U_{\text{edge}}{% end %} numerically and use \\(\tau^* = 0.10\\) *(illustrative value)* as a conservative threshold pending that solution.

{% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} scenario takes a {% katex() %}\hat{\rho}{% end %} at two jamming intensities that places it in the {% katex() %}\hat{\eta}_\rho \in [0.9, 1.1]{% end %} *(illustrative value)* range, justifying the TCP-like model and the \\([0.12, 0.18]\\) *(threshold: requires TCP-like congestion backoff at the MAC layer)* threshold.

**Utility gain from switching to partition-first**:

{% katex(block=true) %}
\Delta U = U_{\text{edge}} - U_{\text{cloud}} = \alpha T_s \cdot \frac{p + \rho p / T_s}{1-p} + \alpha(T_s - T_d) - \beta(1-p)
{% end %}

{% katex() %}\text{sign}(\Delta U) > 0{% end %} when \\(p > \tau^\*\\) because the coordination delay term grows as \\(O(1/(1-p))\\) while reconciliation cost grows only as \\(O(1-p)\\).

**Validity domain**: this derivation holds when:
- \\(T_s / T_d \geq 5\\) *(theoretical bound)* (synchronization substantially slower than local decisions)
- \\(\rho > 0\\) (retries have non-zero cost)
- \\(\beta < \alpha T_s\\) (reconciliation cheaper than prolonged waiting)
- {% katex() %}|\text{conflicts}| / \tau_{\text{partition}} < \kappa{% end %} for some threshold \\(\kappa\\) (conflict rate bounded). When clusters make incompatible decisions, the actual reconciliation cost decomposes into data and semantic components:

{% katex(block=true) %}
\beta_{\text{actual}} = \beta(1-p) + \beta_c^{\text{data}} \cdot N_d^2 + \beta_c^{\text{sem}} \cdot (1-\gamma)^2 |S_{\text{merged}}|^2
{% end %}

  where \\(N_d\\) is the {% term(url="", def="Conflict-free Replicated Data Type. A data structure whose concurrent updates merge deterministically without coordination, so replicas converge under partition") %}CRDT{% end %}-resolvable data-conflict count and \\(\gamma\\) is the semantic convergence factor ({% term(url="#def-5b", def="Semantic Convergence Factor: fraction of merged state items with no policy violations. When this fraction is too low, violations accumulate faster than they can be resolved") %}Definition 5b{% end %}). The {% term(url="", def="Conflict-free Replicated Data Type. A data structure whose concurrent updates merge deterministically without coordination, so replicas converge under partition") %}CRDT{% end %} data-conflict term is bounded, and the semantic term has no bound.
- {% katex() %}\gamma \geq 1 - \varepsilon{% end %} (semantic convergence: policy-violation fraction below tolerance \\(\varepsilon\\), {% term(url="#def-5b", def="Semantic Convergence Factor: fraction of merged state items with no policy violations. When this fraction is too low, violations accumulate faster than they can be resolved") %}Definition 5b{% end %}). When this fails, the semantic conflict term can reverse the inversion advantage regardless of how fast data syncs.

**Heavy-tail correction**: Under the Weibull partition model ({% term(url="#def-13", def="Weibull Partition Duration Model: replaces the memoryless Markov model with Weibull-distributed sojourn times to capture the heavy tail of long blackouts") %}Definition 13{% end %}, below), individual partitions have {% katex() %}\mathrm{CV} > 1{% end %}, meaning the expected retry cost during a *specific ongoing* partition is higher than the time-average suggests, because long partitions generate disproportionate storm traffic. The effective threshold:

{% katex(block=true) %}
\tau^*_{\mathrm{HT}} \leq \tau^* \quad \text{with equality only when } k_\mathcal{N} = 1
{% end %}

For {% katex() %}k_\mathcal{N} = 0.62{% end %} *(illustrative value)* ({% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} calibration): {% katex() %}\tau^*_{\mathrm{HT}} \approx 0.85\,\tau^*{% end %} *(illustrative value)*. The inequality above and this factor are stated without derivation in this post, as a planning adjustment. Systems near \\(\tau^\*\\) under the exponential assumption should re-evaluate, since they may already be past the inversion point.

> **Empirical status**: The \\(\tau^\* \approx 0.15\\) *(illustrative value)* figure derives from TCP-like retry elasticity {% katex() %}\eta_\rho \in [0.9, 1.1]{% end %} *(illustrative value)* assumed for {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}'s contested link. Deployments with different MAC protocols (TDMA, CSMA/CA) may place \\(\tau^\*\\) anywhere in \\([0.10, 0.40]\\) *(theoretical bound)*, so measure retry elasticity at two jamming intensities before using a fixed threshold.

<span id="def-5b"></span>
**Definition 5b** (Semantic Convergence Factor). Let {% katex() %}S_{\text{merged}}{% end %} be the set of all state items produced by a reconciliation event, and {% katex() %}S_{\text{merged}}^{\text{consistent}} \subseteq S_{\text{merged}}{% end %} the subset with no policy violations after merge. The semantic convergence factor is:

{% katex(block=true) %}
\gamma = \frac{|S_{\text{merged}}^{\text{consistent}}|}{|S_{\text{merged}}|}
{% end %}

\\(\gamma = 1\\) means all merged state satisfies system policy. When \\(\gamma < 1 - \varepsilon\\), policy violations accumulate faster than they can be resolved. Nodes must re-negotiate conflicting decisions, driving the {% katex() %}\beta_c^{\text{sem}}{% end %} term into the storm regime regardless of {% term(url="", def="Conflict-free Replicated Data Type. A data structure whose concurrent updates merge deterministically without coordination, so replicas converge under partition") %}CRDT{% end %} sync speed.

> **Critical distinction**: {% term(url="", def="Conflict-free Replicated Data Type. A data structure whose concurrent updates merge deterministically without coordination, so replicas converge under partition") %}CRDTs{% end %} guarantee *data* convergence ({% katex() %}\gamma_{\text{data}} = 1{% end %}) but have no effect on \\(\gamma\\). CRDT merge is syntactic: it resolves which bytes win. Policy compliance is semantic: it resolves whether the merged state is *valid*. These are independent problems.

**Note**: Setting {% katex() %}U_{\text{cloud}} = U_{\text{edge}}{% end %} yields the quadratic crossover condition above, to be solved numerically once \\(\beta\\), \\(\rho\\) and \\(k\\) are measured. The calibration \\((k-1)/(2k)\\) and the retry-adjusted range sit above its root, so they never declare partition-first preferable where the two utilities say otherwise.

**When the inversion fails**: two counter-scenarios worth stress-testing against your deployment:

1. **Short partitions, tolerant latency**: A system with \\(P(C = 0) = 0.20\\) *(illustrative value)* but mean partition duration of 5 seconds *(illustrative value)* and \\(T_d > 30\\) seconds *(illustrative value)*. Store-and-forward suffices, and partition-first architecture adds unnecessary complexity. The inversion threshold assumes partitions are long enough to matter.

2. **Conflict cascade**: Two clusters independently allocate the same exclusive resource. Upon reconnection, one allocation must be revoked, which can cascade to dependent decisions. When {% katex() %}|\text{conflicts}| \cdot C_{\text{revoke}} > \beta_{\text{assumed}}{% end %}, partition-first yields *lower* utility than blocking. The \\(\beta\\) estimate must account for semantic conflict cost as well as data merge cost.

### Game-Theoretic Extension: Adversarial Inversion Threshold

{% term(url="#prop-2", def="Inversion Threshold: partition-first architecture yields higher expected utility than cloud-native patterns when disconnection probability exceeds the threshold") %}Proposition 1{% end %} treats partition probability \\(p\\) as a property of the environment: exogenous, stable, measurable. In contested deployments, \\(p\\) is set by an adversary who observes your architecture and responds to it. This changes the analysis fundamentally.

> **The Problem**: A cloud-native system with \\(p = 0.10\\) in peacetime may face \\(p = 0.80\\) when an adversary learns it depends on connectivity. The architecture that was "below the threshold" in design becomes catastrophically above it in operation.
>
> **The Solution**: Model the adversary as a rational actor in a Stackelberg game: the defender commits to an architecture first, then the adversary selects jamming intensity to minimize defender utility. The game reveals which architecture is *strategically dominant*, a stronger property than expected-value optimality.
>
> **The Trade-off**: Game-theoretic robustness requires committing to partition-first architecture even when current \\(p\\) is below \\(\tau^\*\\), accepting mild reconciliation overhead in exchange for removing the adversary's most effective lever.

**Stackelberg Game**: The defender commits to an architecture, and the adversary observes it and selects jamming intensity \\(p \in [0, \bar{p}]\\) to minimize defender utility.

Under **cloud-native** architecture, {% katex() %}U_D(\text{cloud}, p){% end %} is strictly decreasing and convex in \\(p\\) via the \\(1/(1-p)\\) term. The adversary's best response is trivial: apply maximum feasible jamming \\(p = \bar{p}\\). Every unit of jamming degrades the defender.

Under **partition-first** architecture, defender utility depends on \\(p\\) only through the reconciliation term:

{% katex(block=true) %}
U_D(\text{edge}, p) = U_0 - \alpha T_d - \beta(1-p)
{% end %}

> This expression is *increasing* in \\(p\\): more jamming means fewer reconnections, which means lower reconciliation overhead. The adversary facing a partition-first defender has no beneficial jamming strategy. Within this model, the adversary's rational response is to *restore* connectivity.

**Adversarially robust guarantee**: The worst-case utility under each architecture when the adversary applies maximum jamming \\(\bar{p}\\):

{% katex(block=true) %}
U_D^*(\text{edge}) = U_0 - \alpha T_d - \beta(1-\bar{p})
{% end %}

{% katex(block=true) %}
U_D^*(\text{cloud}) = U_0 - \alpha T_s \cdot \frac{1 + \rho\bar{p}/T_s}{1-\bar{p}}
{% end %}

> The partition-first guarantee is non-decreasing in how hard the adversary jams. The cloud-native guarantee collapses as {% katex() %}\bar{p} \to 1{% end %} and diverges to \\(-\infty\\) because the \\(1/(1-\bar{p})\\) term blows up. An adversary with access to heavy jamming can make cloud-native architecture arbitrarily bad, and the same adversary cannot push a partition-first system below its guarantee.

The game-theoretic threshold {% katex() %}\tau^*_{GT}{% end %} (where {% katex() %}U_D^*(\text{edge}) = U_D^*(\text{cloud}){% end %}) has the same crossover as \\(\tau^\*\\), because {% katex() %}U_D^*{% end %} are \\(U_{\text{edge}}\\) and \\(U_{\text{cloud}}\\) evaluated at \\(\bar{p}\\). The game changes which partition probability enters the comparison (\\(\bar{p}\\) in place of expected \\(p\\)). Systems in the hybrid zone \\(0.3 \leq E < 0.6\\) *(theoretical bound)* of the Edge-ness Score should be reassessed: an adversary can push them past \\(\tau^\*\\) at will, but cannot degrade a partition-first system below its adversarially-robust guarantee.

**Practical implication**: For contested deployments, evaluate the {% term(url="#prop-2", def="The connectivity level below which distributed autonomy outperforms cloud control") %}inversion threshold{% end %} using \\(\bar{p}\\), the maximum feasible jamming given the threat model. The expected \\(p\\) understates what an adversary can impose. Partition-first architecture is strategically dominant against jamming adversaries. This property does not appear in the expected-utility analysis of {% term(url="#prop-2", def="Inversion Threshold: partition-first architecture yields higher expected utility than cloud-native patterns when disconnection probability exceeds the threshold") %}Proposition 1{% end %} and only emerges from the game-theoretic formulation.

### Non-Linear Inversion Threshold: Age of Information and Tiered Value Decay

{% term(url="#prop-2", def="Inversion Threshold: partition-first architecture yields higher expected utility than cloud-native patterns when disconnection probability exceeds the threshold") %}Proposition 1{% end %} treats \\(\alpha\\) as a constant loss-cost slope: every second of waiting incurs the same \\(\alpha\\) utility penalty. This **linear \\(\alpha\\) assumption** holds in bulk data systems where a 10-second delay is mildly worse than a 5-second delay and both are tolerable. It fails completely for tactical, medical, and safety-critical operations where information has a **hard expiry**. A drone position fix that is 3 seconds old is useful, and the same fix 30 seconds old is operationally worthless. Between the two the value falls off a cliff that no single slope describes.

The formal framework for this distinction is **Age of Information (AoI)**: the elapsed time \\(\Delta(t) = t - u(t)\\) since the last update \\(u(t)\\) was generated. The value of an observation is a function of its AoI, which includes more than its transmission delay. Different data classes have fundamentally different value-versus-age shapes.

<span id="def-7"></span>

**Definition 7** (Tiered Value Decay Function). The *value decay function* \\(v_c : [0,\infty) \to [0,1]\\) for data class \\(c\\) maps AoI \\(\Delta\\) to residual information value as a fraction of maximum value \\(V_0(c)\\). Three operational tiers are distinguished:

{% katex(block=true) %}
v_c(\Delta) = \begin{cases}
\max\!\bigl(0,\; 1 - \Delta/D_c\bigr) & \text{Soft (linear decay to deadline } D_c\text{)} \\
e^{-\lambda_c \Delta} & \text{Tactical (exponential continuous decay)} \\
\mathbf{1}_{\Delta \leq D_c} & \text{Safety-critical (hard deadline, binary value)}
\end{cases}
{% end %}

- **Soft** (\\(\lambda_c \to 0\\)): diagnostic telemetry, audit logs, configuration hashes. Value degrades uniformly. The original {% term(url="#prop-2", def="Inversion Threshold: partition-first architecture yields higher expected utility than cloud-native patterns when disconnection probability exceeds the threshold") %}Proposition 1{% end %} model uses {% katex() %}v(\Delta) = 1 - \alpha\Delta/U_0{% end %}, which is the linear tier.
- **Tactical** ({% katex() %}\lambda_c \in [0.01, 1]\,\text{s}^{-1}{% end %} *(illustrative value)*): position fixes, sensor readings, threat alerts. Value decays continuously, and the half-life {% katex() %}\tau_{1/2} = \ln 2 / \lambda_c{% end %} characterizes urgency.
- **Safety-critical** (\\(D_c\\) in milliseconds to seconds): fire control solutions, collision avoidance vectors, defibrillator timing windows, weapon release authorization. Full value before \\(D_c\\) and zero value after, with no meaningful "slightly late" state.

*Note*: \\(\lambda_c\\) here is the per-class information decay rate in s{% katex() %}{}^{-1}{% end %}, distinct from the gossip contact rate \\(f_g\\) and from the Weibull scale \\(\lambda_i\\). Subscript \\(c\\) selects data class.

> A configuration update (soft tier, \\(\lambda_c \approx 0\\)) sent 10 minutes late *(illustrative value)* costs 10% *(illustrative value)* of baseline utility if the linear model fits. A drone position fix (tactical tier, {% katex() %}\lambda_c = 0.14\,\text{s}^{-1}{% end %} *(illustrative value)*) sent 10 seconds late *(illustrative value)* retains only {% katex() %}e^{-1.4} \approx 25\%{% end %} *(illustrative value)* of its value. The remaining 75% *(illustrative value)* is lost regardless of how efficiently it eventually arrives. A fire control solution (safety-critical tier, \\(D_c = 2\\,\text{s}\\) *(illustrative value)*) sent 3 seconds late *(illustrative value)* has zero utility. The linear model conflates all three into the same slope \\(\alpha\\), a structural misrepresentation far larger than any rounding error.

#### AoI-Corrected Utility Functions

Under exponential decay {% katex() %}v(\Delta) = e^{-\lambda_c\Delta}{% end %}, the value of a cloud decision depends on how long the system waited before connectivity was available. Let {% katex() %}r_c \equiv e^{-\lambda_c \delta_s}{% end %} denote the fraction of information value surviving one complete sync period \\(\delta_s\\) (the synchronization period in seconds, see Assumption \\(A_3\\), distinct from the energy-per-transmission \\(T_s\\) in {% term(url="#def-2", def="Energy-per-Decision Metric: total energy cost combines compute and transmit costs. One radio packet costs about a hundred to a thousand local compute operations") %}Definition 2{% end %}).

The cloud system makes retry attempts spaced \\(T_s\\) apart, and the number of attempts before success is geometrically distributed with success probability \\(1-p\\), so the waiting time is {% katex() %}T_{\text{cloud}} = T_s \cdot G{% end %} where {% katex() %}G \sim \mathrm{Geom}(1-p){% end %}. The expected residual value at the moment the decision executes is:

{% katex(block=true) %}
\mathbb{E}[v_c(T_{\text{cloud}})] = \mathbb{E}\!\left[r_c^G\right] = \frac{(1-p)\,r_c}{1 - p\,r_c}
{% end %}

using the probability generating function of the geometric distribution {% katex() %}\mathbb{E}[r^G] = (1-p)r/(1-pr){% end %}. The AoI-corrected cloud utility is:

{% katex(block=true) %}
U_{\text{cloud}}^{\mathrm{AoI}}(p) = U_0 \cdot \frac{(1-p)\,r_c}{1 - p\,r_c}
{% end %}

> As \\(p \to 1\\), {% katex() %}U_{\text{cloud}}^{\mathrm{AoI}} \to 0{% end %}: the information is worthless by the time connectivity is restored, regardless of how little reconciliation costs. At \\(r_c = 0.5\\) *(illustrative value)* (half-life equals one sync period), a 50% *(illustrative value)* partition probability reduces cloud utility to {% katex() %}U_0 \times (0.5\times0.5)/(1-0.5\times0.5) = U_0/3 \approx 0.33U_0{% end %} *(illustrative value)*, a 67% *(illustrative value)* utility reduction. Half of that loss is present even at \\(p = 0\\), where one sync period already cuts the value to \\(U_0 r_c = U_0/2\\). Partition then compounds it from \\(U_0/2\\) to \\(U_0/3\\), a geometric loss that a constant slope cannot represent.

The edge decision executes immediately at local latency \\(T_d\\), and the AoI-corrected edge utility becomes:

{% katex(block=true) %}
U_{\text{edge}}^{\mathrm{AoI}}(p) = U_0 \cdot e^{-\lambda_c T_d} - \beta\,(1-p)
{% end %}

Since \\(T_d \ll T_s\\) in practice (synchronization is at least \\(k = 5\\) times slower than a local decision), {% katex() %}e^{-\lambda_c T_d} \approx 1{% end %} and the edge retains essentially full information value.

#### Re-Deriving the Inversion Threshold

<span id="prop-3"></span>

**Proposition 2** (Non-Linear Inversion Threshold). *Under tiered value decay (Definition 7), the AoI-corrected inversion threshold {% katex() %}\tau^*_{\mathrm{NL}}{% end %} satisfies:*

*For fast-decaying data like {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} collision alerts, the inversion point is lower than the linear model suggests, and edge-first wins even when connectivity is nearly perfect.*

{% katex(block=true) %}
\tau^*_{\mathrm{NL}} < \tau^* \quad \text{whenever } 1 - r_c > \frac{\beta\,(1-\tau^*)^2}{U_0 - \beta\,\tau^*(1-\tau^*)}
{% end %}

*Slower decay reverses the order: as \\(\lambda_c \to 0\\) (\\(r_c \to 1\\)) the AoI utilities lose their latency penalty, the crossover condition below gives {% katex() %}\tau^*_{\mathrm{NL}} \to 1{% end %}, and the linear \\(\tau^\*\\) governs. For the exponential-decay tier, {% katex() %}\tau^*_{\mathrm{NL}}{% end %} solves:*

{% katex(block=true) %}
\frac{(1-p)\,r_c}{1-p\,r_c} = e^{-\lambda_c T_d} - \frac{\beta}{U_0}(1-p)
{% end %}

*Setting {% katex() %}U_{\text{cloud}}^{\mathrm{AoI}} = U_{\text{edge}}^{\mathrm{AoI}}{% end %} and rearranging yields the crossover condition, exact when local decision latency costs no value ({% katex() %}e^{-\lambda_c T_d} \approx 1{% end %}):*

{% katex(block=true) %}
U_0\,(1 - r_c) = \beta\,(1-p)\,(1 - p\,r_c)
{% end %}

*This quadratic in \\(p\\) admits a valid threshold {% katex() %}\tau^*_{\mathrm{NL}} \in [0,1]{% end %} only when the reconciliation cost exceeds the per-period value loss:*

{% katex(block=true) %}
\beta \;\geq\; U_0\,(1 - r_c) \quad \text{(threshold-existence condition)}
{% end %}

*When the condition fails, i.e., \\(\beta < U_0(1-r_c)\\), there is no crossover: edge-first is unconditionally preferred regardless of partition probability \\(p\\).*

*Cloud is preferred exactly when \\(\beta(1-p)(1-p\,r_c) > U_0(1-r_c)\\), and the left side falls as \\(p\\) grows. So {% katex() %}\tau^*_{\mathrm{NL}} < \tau^*{% end %} holds exactly when edge-first already wins at \\(p = \tau^\*\\), i.e. \\(U_0(1-r_c) > \beta(1-\tau^\*)(1-\tau^\* r_c)\\), which rearranges to the bound in the statement. For \\(\beta/U_0 = 0.05\\) and \\(\tau^\* = 0.40\\) the bound is \\(1 - r_c > 0.018\\), met by every data class in the table below except configuration and audit data.*

*The multiplicative structure, with \\(U_0\\) multiplied by residual value \\(r_c\\) where an additive model would subtract a connectivity penalty, is what makes this failure non-local: as information freshness tightens (\\(r_c \to 0\\)), the edge advantage \\(U_0(1-r_c) \to U_0\\) grows stronger. An additive cost model of the form \\(\alpha T + \beta E + \gamma C\\) cannot reproduce this behavior, because any such model produces a threshold that eases as connectivity improves, and the threshold here hardens as information value decays.*

*Two tractable special cases illustrate the boundary:*

**Case A, fast decay** (\\(r_c \ll 1\\), i.e., \\(\lambda_c T_s \gg 1\\)): Cloud utility collapses because information expires before connectivity resumes. The threshold-existence condition becomes \\(\beta \geq U_0\\): reconciliation cost must be at least as large as the total information value. For typical deployments with \\(\beta \ll U_0\\), no valid threshold exists:

{% katex(block=true) %}
\beta < U_0(1 - r_c) \;\Rightarrow\; \text{edge-first is always preferred regardless of } p
{% end %}

The edge advantage at \\(p = 0\\) (always connected), the cloud's best case, is:

{% katex(block=true) %}
\Delta U|_{p=0} = U_{\text{edge}}^{\mathrm{AoI}}(0) - U_{\text{cloud}}^{\mathrm{AoI}}(0) = (U_0 - \beta) - U_0\,r_c = U_0(1-r_c) - \beta
{% end %}

For \\(\beta/U_0 = 0.05\\) *(illustrative value)* and \\(r_c = 0.50\\) *(illustrative value)* ({% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} position): {% katex() %}\Delta U = U_0(0.50 - 0.05) = 0.45\,U_0{% end %} *(illustrative value)*. Edge-first delivers 45% *(illustrative value)* more utility even when cloud connectivity is perfect, because the data expires during the sync period itself.

**Case B, hard deadline** (safety-critical tier {% katex() %}v_c = \mathbf{1}_{\Delta \leq D_c}{% end %}): When the deadline \\(D_c < T_s\\) (deadline shorter than a single sync period), only the *first attempt* can succeed within the window. The cloud utility collapses to:

{% katex(block=true) %}
U_{\text{cloud}}^{\mathrm{hard}}(p) = U_0 \cdot (1-p)
{% end %}

Setting {% katex() %}U_{\text{cloud}}^{\mathrm{hard}} = U_{\text{edge}}^{\mathrm{hard}} = U_0 - \beta(1-p){% end %}:

{% katex(block=true) %}
\tau^*_{\mathrm{hard}} = \frac{\beta}{U_0 + \beta}
{% end %}

For \\(\beta/U_0 = 0.05\\) *(illustrative value)*: {% katex() %}\tau^*_{\mathrm{hard}} = 0.048{% end %} *(theoretical bound under illustrative parameters)*: the inversion crosses at less than 5% *(illustrative value)* partition probability.

*Proof sketch (Case B)*: From \\(U_0(1-p) = U_0 - \beta(1-p)\\): \\((1-p)(U_0 + \beta) = U_0\\), giving \\(p = \beta/(U_0+\beta)\\). For \\(n\\) sync periods available before deadline (\\(D_c = nT_s\\)), {% katex() %}U_{\text{cloud}}^{\mathrm{hard}} = U_0(1 - p^n){% end %}, and the threshold satisfies {% katex() %}\beta(1-p) = U_0 p^n{% end %}, which converges to 1 as \\(n \to \infty\\), confirming that only *tight* deadlines drive the threshold below the linear result. \\(\square\\)

**Threshold existence table**: The following shows whether a valid {% katex() %}\tau^*_{\mathrm{NL}}{% end %} exists by data class (\\(T_s = 5\\,\text{s}\\) *(illustrative value)*, \\(\beta/U_0 = 0.05\\) *(illustrative value)*). If none exists, the edge advantage at \\(p=0\\) (best-case cloud) quantifies how unconditionally edge-first wins.

<style>
#tbl_tau_nl + table th:first-of-type { width: 22%; }
#tbl_tau_nl + table th:nth-of-type(2) { width: 12%; }
#tbl_tau_nl + table th:nth-of-type(3) { width: 10%; }
#tbl_tau_nl + table th:nth-of-type(4) { width: 12%; }
#tbl_tau_nl + table th:nth-of-type(5) { width: 44%; }
</style>
<div class="illustrative">

<div id="tbl_tau_nl"></div>

| Data class | \\(\lambda_c\\) (s{% katex() %}{}^{-1}{% end %}) | \\(1 - r_c\\) | Threshold exists? | Implication |
| :--- | ---: | ---: | :--- | :--- |
| Config / audit log | \\(\approx 0\\) | \\(\approx 0\\) | Yes: {% katex() %}\tau^*_{\mathrm{NL}} \to 1{% end %} (no latency penalty in the AoI model) | Linear model valid, so use the linear \\(\tau^\* = 0.40\\) |
| {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} thermal reading | 0.01 | 0.05 | Marginal (\\(\beta/U_0 = 1-r_c\\)): {% katex() %}\tau^*_{\mathrm{NL}} \approx 0{% end %} | Edge preferred for any \\(p > 0\\), cloud viable only at \\(p=0\\) |
| {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} position fix | 0.07 | 0.30 | **No**: \\(U_0(1-r_c) > \beta\\) | Edge advantage at \\(p=0\\): \\(+25\\%\\,U_0\\). Always use edge-first |
| {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} position / collision | 0.14 | 0.50 | **No**: \\(U_0(1-r_c) \gg \beta\\) | Edge advantage at \\(p=0\\): \\(+45\\%\\,U_0\\). Always use edge-first |
| Threat alert / fire control | 1.00 | 0.993 | **No**: nearly all value lost per period | Edge advantage at \\(p=0\\): \\(+94\\%\\,U_0\\). Cloud-native is architecturally incoherent for this class |

</div>

> The first question is "does a threshold even exist for this data class?" Which threshold drives the switch to edge-first comes second. For {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} collision-avoidance data, cloud-native delivers 45% *(illustrative value)* less utility than local autonomy even when connectivity is perfect (\\(p=0\\)), because the data expires during the sync period itself. A system designer who uses the linear \\(\tau^\* = 0.40\\) *(threshold: requires fixed-overhead MAC such as TDMA or Link-16)* threshold to justify cloud-native coordination for position tracking is applying a threshold that does not exist for that data class. The inversion is unconditional for any data with \\(1 - r_c > \beta/U_0\\), which holds for every row of the table from CONVOY position fixes upward and fails only for the slow thermal reading.

**Revised validity condition**: The linear model's condition \\(\beta < \alpha T_s\\) ("reconciliation cheaper than prolonged waiting") generalizes under exponential decay to:

{% katex(block=true) %}
\beta < U_0 \cdot \left(1 - \frac{r_c}{1 + r_c}\right) = \frac{U_0}{1+r_c}
{% end %}

As \\(r_c \to 0\\): the bound approaches \\(U_0\\): almost any reconciliation cost is acceptable because the stale data being reconciled has negligible value anyway. As \\(r_c \to 1\\) (slow decay): the bound approaches {% katex() %}\beta < U_0/2 \approx \alpha T_s / 2{% end %} (the approximation is a working calibration that sets \\(U_0 \approx \alpha T_s\\)), stricter than the original condition by a factor of 2 in the slow-decay limit, due to the geometric compounding of sync latency.

> **Empirical status**: The decay rates \\(\lambda_c\\) (0.07 *(illustrative value)* for {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} position, 0.14 *(illustrative value)* for {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} collision) and the \\(\beta/U_0 = 0.05\\) *(illustrative value)* reconciliation ratio are illustrative scenario values. Actual values are system-dependent and should be measured from reconnection logs before concluding that a threshold exists or does not exist for a given data class.

\\(\lambda_c\\) must be calibrated from observed value loss in the field, because design specifications tend to understate it. If a data class is assigned a lower \\(\lambda_c\\) than its true decay rate warrants, the threshold-existence condition \\(\beta \geq U_0(1-r_c)\\) may be satisfied on paper. The actual AoI behavior then places the system in the unconditional edge-first regime, and the mistaken threshold will delay the switch past the true inversion point.

#### Value-Density Routing

<span id="def-8"></span>

**Definition 8** (Value-Density Metric). For a message \\(m\\) of data class \\(c\\) with current AoI \\(\Delta_m\\), the *value density* is:

{% katex(block=true) %}
\nu(m, \Delta_m) = \frac{V_0(m) \cdot \lambda_c \cdot e^{-\lambda_c \Delta_m}}{\mathrm{size}(m)}
{% end %}

where {% katex() %}\mathrm{size}(m){% end %} is the transmission size in bytes. At generation time (\\(\Delta_m = 0\\)): {% katex() %}\nu(m,0) = V_0(m)\lambda_c / \mathrm{size}(m){% end %}. Value density equals the marginal rate of value loss per byte of channel capacity consumed.

<span id="prop-4"></span>

**Proposition 3** (AoI-Optimal Routing Priority). *Among all non-preemptive transmission schedules with bounded channel capacity \\(B\\) bytes/s and a queue of \\(n\\) messages with independent exponential decay, each losing little value during its own transmission ({% katex() %}\lambda_c\, s_m / B \ll 1{% end %} for message size \\(s_m\\)), the schedule minimizing total value lost in \\([0, T]\\) is the greedy schedule that transmits messages in decreasing order of \\(\nu(m, \Delta_m)\\) at each decision epoch.*

*Always send the message losing value fastest per byte of bandwidth: a {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} collision alert should jump the queue over a large diagnostic bundle regardless of arrival order.*

*Proof sketch*: By exchange argument, swapping any two adjacent messages in the queue that are out of value-density order strictly increases total transmitted value, to first order in {% katex() %}\lambda_c\, s_m / B{% end %}. Without that condition the exact exchange criterion compares {% katex() %}1 - e^{-\lambda_c s_m/B}{% end %} terms, and value density is its first-order form. The greedy rule is therefore optimal among single-channel non-preemptive schedulers. \\(\square\\)

> Transmit the message that is losing value fastest *per byte of bandwidth it consumes*. A brief high-urgency alert (small, fast-decaying) should always preempt a large low-urgency diagnostic bundle. This is the operational implementation of the non-linear inversion insight: data classes with high \\(\lambda_c\\) must move first because their value-per-byte ratio deteriorates faster than any other resource cost.

**Multi-class implementation**: Partition messages into priority classes {% katex() %}\mathcal{C}_{\mathrm{hard}} \succ \mathcal{C}_{\mathrm{tactical}} \succ \mathcal{C}_{\mathrm{soft}}{% end %} using static \\(\lambda_c\\) thresholds. Within each class, sort by \\(\nu(m, \Delta_m)\\). Head-of-line blocking rules: {% katex() %}\mathcal{C}_{\mathrm{hard}}{% end %} messages with \\(\Delta_m > D_c/2\\) pre-empt any lower class unconditionally, because the deadline is approaching and no soft-class transmission can recover the lost value.

The proposition assumes independent value decay for each message. When messages form bundles where a correction or context packet has no value without its anchor (a position fix without its associated reference frame, for instance), greedy single-message ordering can transmit the high-\\(\lambda_c\\) correction while the low-\\(\lambda_c\\) anchor is deferred, delivering a useless message at the cost of a useful one.

#### Criticality-Aware TTL

<span id="def-9"></span>

**Definition 9** (Criticality-Aware TTL). For data class \\(c\\) with decay rate \\(\lambda_c\\) and a minimum value floor {% katex() %}V_{\min}/V_0{% end %} below which a message is operationally worthless, the *criticality-aware TTL* is the AoI at which the floor is crossed:

{% katex(block=true) %}
D_c^{\mathrm{TTL}} = \frac{\ln(V_0/V_{\min})}{\lambda_c}
{% end %}

A message that has not been reconciled (applied to state, forwarded, or acknowledged) by {% katex() %}\Delta_m = D_c^{\mathrm{TTL}}{% end %} is self-deleted from the queue. Delivery after this point consumes channel bandwidth without delivering operationally useful information.

> **Clock-drift correction**: In practice, onboard clocks drift at 10–100 ppm *(illustrative value)* relative to GPS time. After a partition of duration \\(T_p\\), the effective TTL should be reduced by {% katex() %}\delta_{\text{drift}} = \rho_{\text{drift}} \cdot T_p{% end %} where {% katex() %}\rho_{\text{drift}}{% end %} is the measured drift rate. For a 48-hour *(illustrative value)* partition at 100 ppm *(illustrative value)* drift, this adds a 17-second *(illustrative value)* correction, negligible for most applications but material for tight synchronization requirements.

<style>
#tbl_ttl_cal + table th:first-of-type { width: 26%; }
#tbl_ttl_cal + table th:nth-of-type(2) { width: 14%; }
#tbl_ttl_cal + table th:nth-of-type(3) { width: 14%; }
#tbl_ttl_cal + table th:nth-of-type(4) { width: 46%; }
</style>
<div class="illustrative">

<div id="tbl_ttl_cal"></div>

| Data class | \\(\lambda_c\\) (s{% katex() %}{}^{-1}{% end %}) | {% katex() %}D_c^{\mathrm{TTL}}{% end %} (1% floor) | Operational meaning |
| :--- | ---: | ---: | :--- |
| Config / policy | 0.001 | 77 min | Survives partitions shorter than 77 min, so transmit unless the partition ran longer |
| {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} perimeter reading | 0.01 | 7.7 min | Drop if still queued after 7 minutes |
| {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} position fix | 0.07 | 66 s | Drop if not delivered within 1 minute |
| {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} collision-avoidance | 0.14 | 33 s | Drop if not delivered within 33 seconds |
| Fire control solution | 1.00 | 4.6 s | Drop if not delivered within 5 seconds |
| Defibrillator timing | 10.0 | 0.46 s | Drop if not delivered within 0.5 seconds |

</div>

> The TTL is the inverse of urgency. A fire control solution generated 10 seconds ago is worse than sending nothing, because it consumes bandwidth needed for the current solution. The reconnection storm after a long partition should *not* retransmit every queued message: only messages with {% katex() %}\Delta_m < D_c^{\mathrm{TTL}}{% end %} carry residual value. Transmitting the rest is channel pollution.

**Reconnection storm TTL filter**: When connectivity resumes after a partition of duration {% katex() %}T_{\mathrm{acc}}{% end %}, apply a TTL pre-filter before reconciliation: discard all queued messages with {% katex() %}D_c^{\mathrm{TTL}} < T_{\mathrm{acc}}{% end %}. These messages have already expired by the time the reconnection window opens. For {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} with {% katex() %}T_{\mathrm{acc}} = 5\,\text{min}{% end %}: every position fix and collision-avoidance vector in the queue is discarded, and the fleet must re-acquire current position from fresh sensor readings.

For the {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} swarm (47 drones at 1 Hz position update rate and 48-byte message size), without value-density routing, position fixes ({% katex() %}\nu = 0.14 \times V_{\mathrm{pos}} / 48{% end %}) compete equally with diagnostic telemetry ({% katex() %}\nu = 0.001 \times V_{\mathrm{diag}} / 200{% end %}). With value-density routing, position fixes carry a \\(\nu\\) ratio about \\(580\times\\) higher per byte (for equal \\(V\\)), so they clear the queue first on every reconnection.

At a 250 kbps uplink, representative of {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}, with 15 stale position fixes queued ({% katex() %}T_{\mathrm{acc}} = 90\,\text{s} > D_{\mathrm{pos}}^{\mathrm{TTL}} = 66\,\text{s}{% end %}), the TTL filter discards all 15 before transmission, freeing the channel for the 3 messages with residual value (config updates, still within their 77-minute TTL).

**Causal Ordering Hazard in Physical-Time TTL Filtering**

The TTL filter above uses the physical timestamp embedded in each message to compute AoI. Physical timestamps are only as reliable as the generating node's local clock.

A node whose clock drifts forward by \\(\varepsilon\\) seconds produces timestamps that are \\(\varepsilon\\) seconds too large, so its messages appear artificially newer than they are. A node whose clock drifts backward by \\(\varepsilon\\) produces timestamps that are \\(\varepsilon\\) seconds too old, so its messages appear artificially staler, potentially crossing the TTL boundary and being discarded while causally later messages (with more accurate clocks) survive.

The consequence is **causal inversion**: effects arrive at the reconciling node without their causes, which the TTL filter has already discarded as stale.

*Example*: Node A (clock +500ms fast) detects a target at real time \\(t = 0\\) and stamps the detection \\(E_1\\) with physical time 500ms. Node B (accurate clock) receives \\(E_1\\), acts on it, and stamps "Target Neutralized" \\(E_2\\) with physical time 200ms. Node C, sorting by physical timestamp, orders {% katex() %}E_2(200\,\text{ms}) < E_1(500\,\text{ms}){% end %}: effects before cause. The TTL filter exacerbates this: if the TTL for fire control events is tight, \\(E_2\\) may be discarded as the older-looking event (stamped 200ms) while \\(E_1\\) survives (stamped 500ms), leaving the event log with a detection and no neutralization. With the drift reversed (node A's clock slow), \\(E_1\\) looks staler and is discarded first, leaving a neutralization with no detection.

<span id="def-10"></span>
**Definition 10** (HLC-Augmented Message Stamp with Dotted Version Vector). *Each message \\(m\\) in the queue carries a compound causality stamp:*

{% katex(block=true) %}
\mathrm{stamp}(m) \;=\; \bigl(\,\underbrace{(pt_m,\; c_m)}_{\text{HLC}},\;\; \underbrace{\{(i,\, n_i)\}}_{\text{DVV}}\bigr)
{% end %}

*where {% katex() %}(pt_m, c_m){% end %} is a Hybrid Logical Clock timestamp (physical time plus a logical counter) and {% katex() %}\{(i, n_i)\}{% end %} is a Dotted Version Vector (DVV), the set of dot pairs encoding every causal predecessor of \\(m\\). A dot {% katex() %}(i, n){% end %} means "I have seen all events from node \\(i\\) through sequence number \\(n\\)," which is version-vector semantics. The generating node assigns {% katex() %}n_{\mathrm{self}} \leftarrow n_{\mathrm{self}} + 1{% end %} and inherits all dots from the causal predecessors it observed before generating \\(m\\) (the dot-kernel model of delta-state CRDTs).*

*Causal precedence*: \\(m_1 \prec m_2\\) iff {% katex() %}(i_1, n_1) \in \mathrm{dvv}(m_2){% end %} for \\(m_1\\)'s self-dot. Under this relation, the reconciliation queue forms a partial order, not a linear sequence. Physical timestamps and HLC provide a total order for tie-breaking non-causally-related events, and DVV is the ground truth for causally-related events.

At send time, \\(pt_m\\) is set to {% katex() %}\max(pt_{\mathrm{local}}, pt_{\mathrm{max\,received}}){% end %}, and \\(c\\) is incremented if {% katex() %}pt_m = pt_{\mathrm{prev}}{% end %} (the HLC tie-break rule). The node appends self-dot {% katex() %}(\mathrm{self}, n_\mathrm{self}){% end %} and inherits all dots from incoming messages that causally precede \\(m\\). A stamp with only its self-dot costs 10 bytes: 5 bytes HLC (4-byte microsecond timestamp plus a 1-byte counter) and 5 bytes for the self-dot (1 origin ID byte plus a 4-byte sequence number). Each inherited predecessor dot adds 5 bytes. A 4-byte microsecond field wraps every 71.6 minutes, so the timestamp is read relative to an epoch refreshed at least that often.

<span id="def-11"></span>
**Definition 11** (Clock Uncertainty Window). *Given per-node maximum clock drift \\(\varepsilon\\) (seconds) relative to a reference, define the uncertainty window of message \\(m\\) as the interval:*

{% katex(block=true) %}
\mathcal{W}_\varepsilon(m) \;=\; [pt_m - \varepsilon,\;\; pt_m + \varepsilon]
{% end %}

*Two messages {% katex() %}m_1, m_2{% end %} are **uncertainty-concurrent** iff their windows overlap:*

{% katex(block=true) %}
\mathcal{W}_\varepsilon(m_1) \cap \mathcal{W}_\varepsilon(m_2) \neq \emptyset \;\iff\; |pt_{m_1} - pt_{m_2}| \leq 2\varepsilon
{% end %}

*When two messages are uncertainty-concurrent, physical-time ordering is unreliable, because either ordering is consistent with both clocks being within their drift bounds. The system must not act on the physical-time ordering alone. It enters the **Conflict Resolution Branch**:*

1. *Check DVV precedence: if {% katex() %}(i_1, n_1) \in \mathrm{dvv}(m_2){% end %}, then {% katex() %}m_1 \prec m_2{% end %} is definitive, so apply \\(m_1\\) first.*
2. *Check HLC ordering: if DVV does not resolve the order (concurrent events, neither is an ancestor of the other), use {% katex() %}(pt_{m_1}, c_{m_1}) < (pt_{m_2}, c_{m_2}){% end %} as the tiebreaker (lexicographic HLC comparison).*
3. *If \\(m_2\\)'s DVV references a dot that is not yet in the local event log (a missing predecessor), hold \\(m_2\\) in a **pending buffer** until the predecessor arrives or the causal dependency times out.*

<span id="prop-5"></span>
**Causal anti-inversion guarantee.** Under Definition 10 stamps and Definition 11 uncertainty windows, if event {% katex() %}E_1{% end %} (Target Detection) causally precedes event {% katex() %}E_2{% end %} (Target Neutralized), i.e., {% katex() %}\mathrm{dot}(E_1) \in \mathrm{dvv}(E_2){% end %}, then at every node in the fleet, {% katex() %}E_1{% end %} is applied to state before {% katex() %}E_2{% end %}, regardless of clock drift {% katex() %}\varepsilon \leq \varepsilon_{\max}{% end %}. The guarantee holds by construction of the stamp and the branch. Even with a 500 ms clock error at {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %}, causal vector tracking processes "Target Detected" before "Target Neutralized" at every node.

The mechanism is direct. Since {% katex() %}\mathrm{dot}(E_1) \in \mathrm{dvv}(E_2){% end %}, the DVV check in the Conflict Resolution Branch immediately resolves the order as {% katex() %}E_1 \prec E_2{% end %}. Physical-time ordering is overridden. If {% katex() %}E_1{% end %} has not yet arrived when {% katex() %}E_2{% end %} is received, \\(E_2\\) is held in the pending buffer until {% katex() %}E_1{% end %} arrives (bounded by its TTL). The pending buffer prevents \\(E_2\\) from being applied with a missing causal predecessor.

*Note on TTL interaction*: if {% katex() %}E_1{% end %} expires ({% katex() %}\Delta_{E_1} > D_c^{\mathrm{TTL}}{% end %}) before it arrives, \\(E_2\\) is also discarded from the pending buffer, since both events are stale. A neutralization without a detectable cause is operationally invalid, and discarding both is safer than applying \\(E_2\\) alone with an unresolvable causal gap. In the fast-clock example, the HLC rule also removes the opposite hazard: \\(E_2\\) inherits \\(pt = 500\\) ms from \\(E_1\\), so it can never look older than its cause.

> **Empirical status**: The \\(\varepsilon = 500\\) ms drift bound is calibrated to {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %}'s crystal oscillator (50 ppm over about 2.8 hours). Deployments using cheaper oscillators or longer partitions will see larger drift, requiring a proportionally wider uncertainty window and tighter TTL budget.

**Three-Node {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} Scenario: 500ms Drift**

Nodes A (sensor, +500ms fast clock), B (actuator, accurate clock), C (command, accurate clock). Drift bound {% katex() %}\varepsilon = 500\,\text{ms}{% end %}. Fire control TTL {% katex() %}D_{\mathrm{fire}}^{\mathrm{TTL}} = 4.6\,\text{s}{% end %}.

<div class="illustrative">

| Time | Event | Physical stamp | HLC stamp | DVV dot | Notes |
| ---: | :--- | ---: | :--- | :--- | :--- |
| real 0ms | A detects target, emitting \\(E_1\\) | 500ms (A fast) | (500ms, 0) | (A, 1) | A's clock is 500ms ahead |
| real 50ms | B receives \\(E_1\\) and B's HLC advances | n/a | (500ms, 0) | n/a | B inherits A's HLC on receipt |
| real 200ms | B neutralizes, emitting \\(E_2\\) | 200ms (B accurate) | (500ms, 1) | {(A,1),(B,1)} | HLC = max(200ms, 500ms prev) + counter, and DVV records causal dep on E_1 |
| real 600ms | C reconnects and receives \\(E_2\\) first, then \\(E_1\\) | n/a | n/a | n/a | Network may deliver in any order |

</div>

**Without HLC+DVV (physical-time only)**:
- C sorts by physical stamp: {% katex() %}E_2(200\,\text{ms}) < E_1(500\,\text{ms}){% end %}, a **causal inversion**: Target Neutralized processed before Target Detected.

**With HLC+DVV ({% term(url="#prop-5", def="Causal anti-inversion guarantee: causal event ordering is preserved at every node regardless of clock drift, provided DVV dependency tracking is used") %}causal anti-inversion guarantee{% end %})**:
1. C receives \\(E_2\\), notes {% katex() %}\mathrm{dvv}(E_2) = \{(A,1),(B,1)\}{% end %}, checks the local log for dot (A,1) and does not find it.
2. \\(E_2\\) enters the pending buffer with its pending timer set to {% katex() %}D_{\mathrm{fire}}^{\mathrm{TTL}} = 4.6\,\text{s}{% end %}.
3. C receives \\(E_1\\), and dot (A,1) satisfies pending dependency for \\(E_2\\).
4. Conflict Resolution Branch: {% katex() %}|pt_{E_1} - pt_{E_2}| = |500 - 200| = 300\,\text{ms} < 2\varepsilon = 1000\,\text{ms}{% end %}, so the events are uncertainty-concurrent and physical order is unreliable.
5. DVV check: {% katex() %}\mathrm{dot}(E_1) = (A,1) \in \mathrm{dvv}(E_2){% end %}, therefore \\(E_1 \prec E_2\\) definitively.
6. HLC order confirms: {% katex() %}(500\,\text{ms},\, 0) < (500\,\text{ms},\, 1){% end %}, which is consistent.
7. C applies \\(E_1\\) then \\(E_2\\): **Target Detected then Target Neutralized**. \\(\square\\)

The 500ms clock error on Node A is entirely absorbed by the HLC's {% katex() %}\max{% end %} rule: B's HLC advances to match A's, making \\(E_2\\)'s HLC timestamp strictly greater than \\(E_1\\)'s. Physical-time inversion is impossible under this construction. The working drift budget for fire control events is {% katex() %}\varepsilon \leq D_{\mathrm{fire}}^{\mathrm{TTL}}/2 = 2.3\,\text{s}{% end %}, a design bound chosen so that both events of a pair stay within their TTL, which gives over two seconds of tolerance where the window assumed 500 ms.

The guarantee requires the DVV dependency to be explicitly recorded at the time the causal event is generated. A concurrent-write optimization can break this. If it skips DVV population when the predecessor is "assumed delivered", and a node emits \\(E_2\\) before receiving acknowledgment that \\(E_1\\) was applied, the pending buffer has no entry to wait on and causal inversion goes unprevented.

### Architectural Response: Hierarchical Edge Tiers

Knowing *when* partition-first architecture wins is necessary but not sufficient. The inversion thesis requires a concrete structural response: **layered autonomy**, where each tier operates independently when partitioned and contributes to fleet objectives when connected. Tiers differ by compute capacity, connectivity probability, and decision authority, and the architecture is explicitly designed so that the tiers making safety-critical decisions are *never* connectivity-dependent.

> **Read the diagram carefully**: dashed links (T0 \\(\to\\) T1) represent opportunistic sync that may not exist. Solid links (T2 \\(\to\\) T3) represent local mesh, which is always available. The architecture guarantees mission continuity without any dashed link ever firing.

{% mermaid() %}
graph TB
    subgraph "Tier 0: Cloud/Regional"
        C1["Regional Command<br/>Full compute, persistent storage<br/>Global optimization"]
    end

    subgraph "Tier 1: Edge Gateway"
        G1["Gateway Alpha<br/>Local coordination<br/>Tier 2 aggregation"]
        G2["Gateway Beta<br/>Local coordination<br/>Tier 2 aggregation"]
    end

    subgraph "Tier 2: Edge Cluster"
        E1["Cluster Lead<br/>Intra-cluster consensus"]
        E2["Cluster Lead<br/>Intra-cluster consensus"]
        E3["Cluster Lead<br/>Intra-cluster consensus"]
    end

    subgraph "Tier 3: Edge Node"
        N1["Node"]
        N2["Node"]
        N3["Node"]
        N4["Node"]
        N5["Node"]
        N6["Node"]
    end

    C1 -.->|"Opportunistic<br/>sync"| G1
    C1 -.->|"Opportunistic<br/>sync"| G2
    G1 -->|"Cluster<br/>coordination"| E1
    G1 -->|"Cluster<br/>coordination"| E2
    G2 -->|"Cluster<br/>coordination"| E3
    E1 -->|"Local mesh"| N1
    E1 -->|"Local mesh"| N2
    E2 -->|"Local mesh"| N3
    E2 -->|"Local mesh"| N4
    E3 -->|"Local mesh"| N5
    E3 -->|"Local mesh"| N6

    style C1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style G1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style G2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style E1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style E2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style E3 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style N1 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style N2 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style N3 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style N4 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style N5 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style N6 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

<style>
#tbl_tier_characteristics + table th:first-of-type { width: 12%; }
#tbl_tier_characteristics + table th:nth-of-type(2) { width: 22%; }
#tbl_tier_characteristics + table th:nth-of-type(3) { width: 22%; }
#tbl_tier_characteristics + table th:nth-of-type(4) { width: 22%; }
#tbl_tier_characteristics + table th:nth-of-type(5) { width: 22%; }
</style>

Each tier has a different **partition survival requirement**. T0 assumes connectivity. T3 must survive indefinitely without it, because disconnection is its default operating condition.

<div id="tbl_tier_characteristics"></div>

| Tier | Compute | Storage | Authority Scope | Partition Tolerance |
| :--- | :--- | :--- | :--- | :--- |
| **T0** | Unlimited | Petabytes | Global policy, historical analysis | None required |
| **T1** | High (GPU clusters) | Terabytes | Regional coordination, model updates | Hours to days |
| **T2** | Moderate (edge servers) | Gigabytes | Cluster consensus, task allocation | Minutes to hours |
| **T3** | Limited (embedded) | Megabytes | Local action, immediate response | Indefinite |

**The design rule this forces**: never place a safety-critical decision at a tier that requires higher-tier contact to execute it. T3 nodes handling immediate threat response, collision avoidance, or power management cannot wait for T2 coordination, and the architecture must guarantee they never have to.

### Game-Theoretic Extension: Dynamic Coalition Formation Under Partition

The tier architecture pre-assigns nodes to fixed clusters. Partition breaks those assignments. When cluster communication is severed, nodes must form operating coalitions *without centralized coordination*. This is a **hedonic coalition formation game** where each node acts in its own interest and the architecture must guarantee the outcome is still collectively safe.

> **The Problem**: Pre-assigned clusters may be split by a partition into subgroups that can no longer communicate with each other. Each subgroup must decide independently: stay as-is, merge with another reachable subgroup, or operate alone? Making that decision incorrectly wastes resources (too large a coalition) or risks missing {% term(url="", def="Smallest set of components that must remain operational to sustain the mission-critical survival capability. It sets the priority boundary of the healing algorithm") %}MVS{% end %} (too small).
>
> **The Solution**: Model each node's preferences formally and find the Nash-stable coalition size, where no node has an incentive to defect. The optimal size is a function of *expected partition duration*: short partition \\(\to\\) larger coalition, long partition \\(\to\\) smaller self-sufficient unit.
>
> **The Trade-off**: Larger coalitions deliver more aggregate capability but accumulate more state divergence \\(D(t)\\) and create costlier reconciliation at reconnection. Smaller coalitions are cheap to reconcile but may fall below the {% term(url="", def="Smallest set of components that must remain operational to sustain the mission-critical survival capability. It sets the priority boundary of the healing algorithm") %}MVS{% end %} threshold and lose mission-critical function.

**Model**: Each node \\(i\\) has preferences over coalitions \\(S \ni i\\) based on three competing factors:
- Aggregate capability: {% katex() %}\sum_{j \in S} \mathcal{L}_j{% end %}
- Communication overhead: {% katex() %}|S| \cdot c_{\text{msg}}{% end %}
- {% term(url="", def="Smallest set of components that must remain operational to sustain the mission-critical survival capability. It sets the priority boundary of the healing algorithm") %}MVS{% end %} achievability: {% katex() %}P(\text{MVS achievable} \mid S){% end %}

A **Nash-stable partition** is one where no node prefers to join a different existing coalition or operate alone: no \\(i\\) with current coalition \\(S_i\\) prefers \\(S_j \cup \{i\}\\) for another coalition \\(S_j\\), or the singleton \\(\{i\}\\).

**Optimal coalition size**: the size \\(k\\) that maximizes the difference between {% term(url="", def="Smallest set of components that must remain operational to sustain the mission-critical survival capability. It sets the priority boundary of the healing algorithm") %}MVS{% end %} achievability and cumulative messaging cost scaled by expected partition duration:

{% katex(block=true) %}
|S^*| = \arg\max_{k} \left[ P(\text{MVS} \mid k) - k \cdot c_{\text{msg}} \cdot \mathbb{E}[T_{\text{partition}}] \right]
{% end %}

*This formula requires {% katex() %}\mathbb{E}[T_\text{partition}]{% end %} from the Weibull partition duration model, defined later in this article. The derivation here proceeds with {% katex() %}\mathbb{E}[T_\text{partition}]{% end %} as a parameter, and its computation comes with the model.*

> The optimal coalition size trades the MVS achievability that extra members buy against the messaging cost they add over the expected partition. Longer expected partitions favor smaller, self-sufficient coalitions: a {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} vehicle might cluster with only 1–2 neighbors for a 30-minute mountain blackout, but with 3–4 for a 5-minute tunnel pass *(illustrative values)*. The formula balances these costs at the crossover point.

**Practical implication**: When partition duration forecasts predict a short partition, preserve existing clusters. When they predict extended isolation, allow cluster fragmentation into smaller self-sufficient units. The formal fragmentation criterion: fragment if and only if any sub-coalition satisfies {% katex() %}v_i(S_{\text{sub}}) > v_i(S_{\text{full}}){% end %} for a majority of members.

### Capability Level Transition: Multi-Objective Decision Problem

Every connectivity change forces a decision: which {% term(url="#term-capability-level", def="Five-tier capability hierarchy from partition survival at the base tier to cloud-equivalent operation at the top tier") %}capability level{% end %} should the node target next? Three objectives compete and cannot all be maximized simultaneously, which is the core tension in every capability transition.

**Competing Objectives**: The node selects target level {% katex() %}\mathcal{L}_{k'}{% end %} by jointly optimizing:

{% katex(block=true) %}
\max_{\mathcal{L}_{k'}} \left( U_{\text{capability}}(\mathcal{L}_{k'}),\ U_{\text{stability}}(\mathcal{L}_{k'}),\ -C_{\text{transition}}(\mathcal{L}_{k'}) \right)
{% end %}

- {% katex() %}U_{\text{capability}}{% end %}: Mission value from operating at level {% katex() %}\mathcal{L}_{k'}{% end %}, where higher is better.
- {% katex() %}U_{\text{stability}}{% end %}: Probability of *sustaining* that level without forced downgrade, where higher is better.
- {% katex() %}C_{\text{transition}}{% end %}: Cost of transitioning (coordination overhead, state sync, stability risk), where lower is better.

> **The core tension**: {% katex() %}\mathcal{L}_4{% end %} maximizes mission value but is the least stable: one connectivity fluctuation below \\(C = 0.9\\) forces an immediate downgrade. {% katex() %}\mathcal{L}_1{% end %} is maximally stable (no connectivity required) but delivers minimal mission value. The optimal level sits between these extremes, weighted by how volatile the current connectivity regime is.

**Single-objective simplification** (when stability dominates): Select the {% term(url="#term-capability-level", def="Five-tier capability hierarchy from partition survival at the base tier to cloud-equivalent operation at the top tier") %}capability level{% end %} that maximizes expected accumulated value over a planning horizon \\(\tau\\), given the current system state \\(\Sigma_t\\) (connectivity estimate, health vector, resource levels):

{% katex(block=true) %}
\mathcal{L}^* = \arg\max_{\mathcal{L}_{k'} \in \{\mathcal{L}_0, \ldots, \mathcal{L}_4\}} \mathbb{E}\left[\int_t^{t+\tau} V(\mathcal{L}_{k'}, C(s)) \, ds \mid \Sigma_t\right]
{% end %}

where {% katex() %}V(\mathcal{L}, C) = \mathcal{L} \cdot \mathbb{1}[C \geq C_{\min}(\mathcal{L})]{% end %} awards capability value only when connectivity supports it.

> The integral accumulates value over the planning horizon only during intervals when \\(C(s)\\) stays above the level's minimum threshold. A level that nominally delivers value 4 but requires \\(C \geq 0.9\\) in a regime where connectivity drops frequently will accumulate *less expected value* than a level that delivers value 2 but requires only \\(C \geq 0.3\\). The Weibull connectivity model ({% term(url="#def-13", def="Weibull Partition Duration Model: replaces the memoryless Markov model with Weibull-distributed sojourn times to capture the heavy tail of long blackouts") %}Definition 13{% end %}, below) feeds the \\(C(s)\\) distribution directly into this integral.

**Constraint Set**: Three conditions gate every capability transition. All three must hold simultaneously for an upgrade. A violation of \\(g_1\\) or \\(g_2\\) at the current level triggers an automatic downgrade, and \\(g_3\\) only limits the size of each step.

{% katex(block=true) %}
\begin{aligned}
g_1: && C(t) &\geq C_{\min}(\mathcal{L}_{k'}) && \text{(connectivity threshold)} \\
g_2: && R(t) &\geq R_{\min}(\mathcal{L}_{k'}) && \text{(resource requirement)} \\
g_3: && |k' - k| &\leq 1 && \text{(single-step transitions only)}
\end{aligned}
{% end %}

> Single-step transitions prevent jumping from {% katex() %}\mathcal{L}_0{% end %} (survival) to {% katex() %}\mathcal{L}_4{% end %} (full optimization) in one move. Each step requires the previous level to be stable first, which enforces the prerequisite ordering from the Formal Foundations section.

**Capability Thresholds**: The minimum link quality and resource fraction required to *enter* each level. A deployment where \\(P(C \geq 0.9)\\) is small should not architect {% katex() %}\mathcal{L}_4{% end %} as a primary operating mode.

| Capability | {% katex() %}C_{\min}{% end %} | {% katex() %}R_{\min}{% end %} | Functions Enabled |
| :--- | :--- | :--- | :--- |
| \\(\mathcal{L}_0\\) | 0.0 | 5% | Survival, distress beacon |
| \\(\mathcal{L}_1\\) | 0.0 | 20% | Core mission, local autonomy |
| \\(\mathcal{L}_2\\) | 0.3 | 40% | Cluster coordination, gossip |
| \\(\mathcal{L}_3\\) | 0.8 | 60% | Fleet integration, hierarchical sync |
| \\(\mathcal{L}_4\\) | 0.9 | 80% | Full capability, streaming |

**State Transition Model**: Upgrades are deliberate and downgrades are automatic. This asymmetry is intentional: the system never hesitates to shed capability when constraints are violated, but requires explicit satisfaction of all three gates before assuming higher capability.

{% katex(block=true) %}
\mathcal{L}_{t+1} = \begin{cases}
\mathcal{L}_{k'} & \text{if } g_1, g_2, g_3 \text{ satisfied and } \mathcal{L}_{k'} > \mathcal{L}_k \\
\max(\mathcal{L}_0, \mathcal{L}_k - 1) & \text{if } C(t) < C_{\min}(\mathcal{L}_k) \lor R(t) < R_{\min}(\mathcal{L}_k) \\
\mathcal{L}_k & \text{otherwise}
\end{cases}
{% end %}

> (1) *All gates pass, upgrade requested* \\(\to\\) step up one level. (2) *Any gate fails for the current level* \\(\to\\) immediate single-step downgrade, never below {% katex() %}\mathcal{L}_0{% end %}. (3) *Gates pass, no upgrade requested* \\(\to\\) hold. The downgrade branch fires without delay, with no grace period when connectivity or resources fall below threshold.

<span id="scenario-autohauler"></span>

### Commercial Application: {% term(url="#scenario-autohauler", def="34 autonomous haul trucks in an open-pit copper mine with RF shadows and tunnel blackouts of 2 to 15 min. Collision avoidance runs on each truck") %}AUTOHAULER{% end %} Mining Fleet

The {% term(url="#scenario-autohauler", def="34 autonomous haul trucks in an open-pit copper mine with RF shadows and tunnel blackouts of 2 to 15 min. Collision avoidance runs on each truck") %}AUTOHAULER{% end %} fleet illustrates the inversion thesis in a commercial environment without jammers. Thirty-four autonomous haul trucks navigate an open-pit copper mine spanning 8 kilometers. The terrain (steep ramps, ore crusher canyons, underground ore passes) creates RF shadows and complete connectivity blackouts lasting 2–15 minutes per truck cycle, purely from physics. **No adversary required.** The environment itself exceeds \\(\tau^\*\\).

The tier architecture maps directly to the mine's operational structure. Dashed links from T0 to pit controllers carry only shift-level plans every 8 hours, and safety-critical decisions never depend on them. Solid links from T2 haul road segments to individual trucks carry real-time collision avoidance and route commands, always available via local mesh.

{% mermaid() %}
graph TB
    subgraph "T0: Mine Operations Center"
        MOC["Operations Center<br/>Fleet scheduling, shift planning<br/>Global optimization"]
    end

    subgraph "T1: Pit Controllers"
        PC1["North Pit Controller<br/>Zone coordination<br/>12 trucks"]
        PC2["South Pit Controller<br/>Zone coordination<br/>14 trucks"]
        PC3["Processing Controller<br/>Crusher queue management<br/>8 trucks in queue"]
    end

    subgraph "T2: Haul Road Segments"
        HR1["Segment Alpha<br/>Ramp traffic control"]
        HR2["Segment Beta<br/>Ore pass queuing"]
        HR3["Segment Gamma<br/>Dump coordination"]
    end

    subgraph "T3: Autonomous Trucks"
        T1["Truck 01"]
        T2["Truck 02"]
        T3["Truck 03"]
        T4["Truck 04"]
    end

    MOC -.->|"Shift plans<br/>every 8h"| PC1
    MOC -.->|"Shift plans<br/>every 8h"| PC2
    MOC -.->|"Demand signal"| PC3
    PC1 -->|"Route<br/>assignment"| HR1
    PC2 -->|"Route<br/>assignment"| HR2
    PC3 -->|"Queue<br/>position"| HR3
    HR1 -->|"Local<br/>mesh"| T1
    HR1 -->|"Local<br/>mesh"| T2
    HR2 -->|"Local<br/>mesh"| T3
    HR3 -->|"Local<br/>mesh"| T4

    style MOC fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style PC1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style PC2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style PC3 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style HR1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style HR2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style HR3 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style T1 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style T2 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style T3 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style T4 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

**T0 (Operations Center)** handles shift-level planning, which trucks service which loading points, maintenance scheduling, production targets. It works on an 8-hour decision horizon and tolerates hours of disconnection from the pit.

**T1 (Pit Controllers)** manage zone-level coordination: balancing truck allocation as ore grades vary, responding to equipment breakdowns, adjusting for weather. They work on a 15-minute horizon and operate autonomously when satellite links drop.

**T2 (Haul Road Segments)** coordinate local traffic: managing passing bays, controlling single-lane ramp traffic, sequencing trucks at dump points. They work on a 5-minute horizon and handle T1 disconnection routinely.

**T3 (Trucks)** make immediate decisions: collision avoidance, obstacle response, speed regulation, emergency stops. **Zero connectivity dependency.** The tier with the most safety-critical decisions has the least connectivity requirement.

Each tier exposes three interfaces: a **state interface** to its parent (position, load, estimated completion), a **command interface** from its parent (route, speed limits, destination), and a **peer interface** for same-tier coordination (precedence negotiation, passing). When parent connectivity fails, the tier activates **delegated authority**, bounded decision rights that enable continued operation without escalation.

**Connectivity Model**: from terrain geometry and RF propagation under assumption set {% katex() %}\mathcal{A}_{AH}{% end %}:
- \\(A_1\\): RF propagation follows free-space path loss with terrain shadowing.
- \\(A_2\\): Ore passes create complete RF occlusion (Faraday cage effect).
- \\(A_3\\): Truck cycle follows a fixed route graph with known segment lengths.

<div class="illustrative">

| Location | Connectivity \\(C\\) | Derivation |
| :--- | ---: | :--- |
| Open pit benches | \\(\geq 0.9\\) | Line-of-sight to base station |
| Haul road switchbacks | \\(\approx 0.7\\) | {% katex() %}P_{\text{shadow}} = 1 - \cos(\theta_{\text{wall}}){% end %} |
| Ore pass tunnel | \\(= 0\\) | Complete RF occlusion (\\(A_2\\)) |
| Crusher queue | \\(\approx 0.85\\) | Partial occlusion from equipment |

</div>

**Blackout duration**: Given tunnel segment length \\(L_t\\) and truck speed \\(v\\), blackout duration \\(T_b = L_t / v\\). For typical {% katex() %}L_t \in [400\text{m}, 600\text{m}]{% end %} and \\(v \approx 0.8\\) m/s (loaded through narrow ore pass): \\(T_b \in [8, 12]\\) minutes.

> **What this means**: A truck entering an ore pass tunnel at {% katex() %}\mathcal{L}_3{% end %} (fleet integration active) drops to \\(C = 0\\), immediately triggering a downgrade to {% katex() %}\mathcal{L}_1{% end %} (local autonomy). For 8–12 minutes it must handle collision avoidance, speed control, and ore pass queuing without any external input. This is the designed operating condition.

The tier architecture ensures {% katex() %}\Delta U_{\text{blackout}} \approx 0{% end %}: trucks maintain {% katex() %}\mathcal{L}_1{% end %} capability during blackouts, segment controllers maintain {% katex() %}\mathcal{L}_2{% end %} coordination, and reconciliation occurs at {% katex() %}\mathcal{L}_3{% end %} when connectivity restores.

**Tier Transition Protocol**: when a tier loses parent connectivity, it activates delegated authority in five steps:

1. **Detect**: no acknowledgment within {% katex() %}T_{\text{timeout}} = 3 \times T_{\text{RTT\_baseline}}{% end %}
2. **Broadcast**: partition event to siblings with timestamp and last-known parent state
3. **Assume authority**: inherit bounded decision rights from parent (T2 clusters make T1-level allocation decisions within pre-authorized bounds)
4. **Log**: all delegated-authority decisions with causality chain for later merge
5. **Reconnect**: exponential backoff {% katex() %}T_{\text{retry}}(k) = \min(T_{\text{base}} \cdot 2^k, T_{\text{max}}){% end %}

*Maximum retry interval cap: {% katex() %}k \leq k_\text{max} = \lfloor \log_2(T_\text{cap} / T_\text{base}) \rfloor{% end %} where \\(T_\text{cap} = 3600\\,\text{s}\\) (1 hour), beyond which the retry interval is held constant at \\(T_\text{cap}\\). At a Weibull P95 partition duration of approximately 27 hours (the CONVOY calibration), this limits the maximum inter-retry wait to 1 hour regardless of partition length.*

> **Why Step 4 matters**: Logging causality is what makes reconciliation cheap at reconnection. A truck that made 15 autonomous decisions during a 12-minute blackout produces a compact, ordered log that the T2 segment can replay and merge in seconds. Without it, reconciliation requires full state comparison, and the \\(D(t)\\) divergence cost grows quadratically.

### Quantifying Edge-ness

The inversion thesis tells you *whether* a system needs edge architecture. The Edge-ness Score tells you *how much*, as a single scalar that classifies any deployment and drives architectural regime selection.

The **Edge-ness Score** \\(E \geq 0\\) quantifies edge characteristics across four independently measurable dimensions. Each term equals its full weight at a reference value, so \\(E = 1\\) when all four dimensions sit at their references. A dimension past its reference pushes its term above its weight, and \\(E\\) can then exceed 1:

{% katex(block=true) %}
E = w_1 \cdot \frac{P(C=0)}{0.3} + w_2 \cdot \frac{1 - R_{\text{avg}}}{0.8} + w_3 \cdot \frac{T_{\text{decision}}}{T_{\text{sync}}} + w_4 \cdot \frac{f_{\text{adversarial}}}{0.5}
{% end %}

> **What each term measures**:
> \\(P(C=0)/0.3\\): how often the link is completely down, normalized to the 30% partition boundary. At \\(P(C=0) = 0.30\\), this term contributes its full weight.
>
> {% katex() %}(1 - R_{\text{avg}})/0.8{% end %}: decision irreversibility, inverted. Here {% katex() %}R_{\text{avg}}{% end %} is the mean reversibility of the node's decisions, distinct from the resource state \\(R(t)\\). Low reversibility (protective relay trips, route commitments) means high edge pressure. At {% katex() %}R_{\text{avg}} = 0.2{% end %}, this term reaches its full weight, and below 0.2 it exceeds it.
>
> {% katex() %}T_{\text{decision}}/T_{\text{sync}}{% end %}: the timing mismatch. When decisions must be made in milliseconds but sync takes seconds, the ratio approaches zero, but at {% katex() %}T_{\text{decision}} = T_{\text{sync}}{% end %}, it equals 1 and contributes its full weight.
>
> {% katex() %}f_{\text{adversarial}}/0.5{% end %}: the fraction of failures that are deliberate, normalized to a 50% ceiling. Adversarial failures require authentication and Byzantine-tolerant protocols that accidental failures do not.

**Weight derivation**: each weight \\(w_i\\) is proportional to the marginal impact of its dimension on system utility at the critical operating point:

{% katex(block=true) %}
w_i \propto \frac{\partial U_{\text{system}}}{\partial x_i} \bigg|_{x = x_{\text{critical}}}
{% end %}

The weights are working values, and the proportionality is a design heuristic. Partition probability \\(w_1 = 0.35\\) dominates because the achieved utility, the better of the two architectures, has a kink at \\(\tau^\*\\): its slope {% katex() %}\partial U / \partial P(C=0){% end %} jumps there as the preferred architecture switches. Reversibility \\(w_2 = 0.25\\) and timing ratio \\(w_3 = 0.25\\) contribute equally because both affect decision quality linearly. Adversarial fraction \\(w_4 = 0.15\\) has lower weight because adversarial scenarios are a subset of partition scenarios already captured by \\(w_1\\). Adjust weights for your deployment via: {% katex() %}w_i' = w_i \cdot (\text{Var}[x_i] / \text{Var}[x_i]_{\text{baseline}}){% end %}.

**Interpretation thresholds**:

| \\(E\\) range | Regime | Architectural implication |
| :--- | :--- | :--- |
| \\(E < 0.3\\) | Cloud-viable | Cloud-native patterns work, and edge patterns are optional |
| \\(0.3 \leq E < 0.6\\) | Hybrid | Edge patterns mandatory for safety-critical paths, cloud usable for coordination |
| \\(E \geq 0.6\\) | Full-edge | Cloud-native patterns will fail, and full edge architecture is required |

<span id="scenario-convoy"></span>

*{% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} calculation*: \\(P(C=0) = 0.21\\), {% katex() %}R_{\text{avg}} \approx 0.35{% end %}, {% katex() %}T_{\text{decision}}/T_{\text{sync}} = 0.8{% end %}, {% katex() %}f_{\text{adversarial}} = 0.4{% end %}:

{% katex(block=true) %}
E_{\text{CONVOY}} = 0.35 \cdot \frac{0.21}{0.3} + 0.25 \cdot \frac{0.65}{0.8} + 0.25 \cdot 0.8 + 0.15 \cdot \frac{0.4}{0.5} = 0.77
{% end %}

\\(E = 0.77\\), firmly full-edge. Active EW forces autonomous operation at every tier, and no cloud-first assumption survives contact with the threat model.

*{% term(url="#scenario-autohauler", def="34 autonomous haul trucks in an open-pit copper mine with RF shadows and tunnel blackouts of 2 to 15 min. Collision avoidance runs on each truck") %}AUTOHAULER{% end %} calculation*: \\(P(C=0) = 0.13\\), {% katex() %}R_{\text{avg}} \approx 0.25{% end %}, {% katex() %}T_{\text{decision}}/T_{\text{sync}} = 0.6{% end %}, {% katex() %}f_{\text{adversarial}} = 0.05{% end %}:

{% katex(block=true) %}
E_{\text{AUTOHAULER}} = 0.35 \cdot \frac{0.13}{0.3} + 0.25 \cdot \frac{0.75}{0.8} + 0.25 \cdot 0.6 + 0.15 \cdot \frac{0.05}{0.5} = 0.55
{% end %}

\\(E = 0.55\\), the hybrid zone. Edge patterns are mandatory for collision avoidance and tunnel operations, while pit-top coordination can still use reliable connectivity for non-safety functions.

<span id="scenario-gridedge"></span>

*{% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %} calculation*: \\(P(C=0) = 0.19\\), {% katex() %}R_{\text{avg}} \approx 0.1{% end %} (relay trips permanent until manual reset), {% katex() %}T_{\text{decision}}/T_{\text{sync}} = 0.02{% end %} (500ms fault response vs. 30s SCADA polling), {% katex() %}f_{\text{adversarial}} = 0.02{% end %}:

{% katex(block=true) %}
E_{\text{GRIDEDGE}} = 0.35 \cdot \frac{0.19}{0.3} + 0.25 \cdot \frac{0.9}{0.8} + 0.25 \cdot 0.02 + 0.15 \cdot \frac{0.02}{0.5} = 0.51
{% end %}

\\(E = 0.51\\), the hybrid zone, reached through an unusual combination. Partition probability alone would classify it cloud-viable, and irreversibility overrides that. Its reversibility term, {% katex() %}0.9/0.8 = 1.125{% end %}, is the one term in the three examples above its reference value. This is why all four dimensions must be evaluated: single-metric classification would misclassify {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %}.

---

*Detailed positioning against fog computing, edge-cloud continuum, and multi-agent system paradigms is in the [Reference section](#reference-paradigm-positioning) at the end of this article.*

The inversion thesis establishes *when* edge autonomy outperforms cloud coordination. Formalizing *how often* and *how long* connectivity fails requires a stochastic model of connectivity states. The Connectivity Spectrum introduces this model and grounds the analysis in measurable parameters.

## The Contested Connectivity Spectrum

Not all disconnection is equal. Reduced bandwidth demands different protocols than an adversary injecting false packets. The framework defines four {% term(url="#def-6", def="Classification of operating mode: Connected, Degraded, Intermittent, or Denied") %}connectivity regimes{% end %}, each with distinct characteristics and required countermeasures:

<style>
#tbl_connectivity_regimes + table th:first-of-type { width: 18%; }
#tbl_connectivity_regimes + table th:nth-of-type(2) { width: 27%; }
#tbl_connectivity_regimes + table th:nth-of-type(3) { width: 25%; }
#tbl_connectivity_regimes + table th:nth-of-type(4) { width: 30%; }
</style>
<span id="scenario-outpost"></span>

<div id="tbl_connectivity_regimes"></div>

| Regime | Characteristics | Example Scenario | Architectural Response |
| :--- | :--- | :--- | :--- |
| **Degraded** | Reduced bandwidth, elevated latency, increased packet loss | CONVOY in mountain terrain with intermittent line-of-sight | Prioritized sync, compressed protocols, delta encoding |
| **Intermittent** | Unpredictable connectivity windows, unknown duration | RAVEN beyond relay horizon, periodic satellite passes | Store-and-forward, opportunistic burst sync, prediction models |
| **Denied** | No connectivity for extended periods, possibly permanent | {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} under sustained jamming, cable cut | Full autonomy, local decision authority, self-contained operation |
| **Adversarial** | Connectivity exists but is compromised or manipulated | Man-in-the-middle, replay attacks, GPS spoofing | Authenticated channels, Byzantine fault tolerance, trust verification |

### Markov Model of Connectivity Transitions

The continuous {% term(url="#def-5", def="Continuous value between zero and one giving the current fraction of nominal bandwidth available. Zero means fully denied and one means full connectivity. Regime classification discretizes it into four operating modes") %}connectivity state{% end %} \\(C(t) \in [0,1]\\) ({% term(url="#def-5", def="Connectivity State: continuous stochastic process where full connectivity is one, complete partition is zero, and intermediate values represent a degraded fraction of nominal bandwidth") %}Definition 5{% end %}) is discretized into regimes via a state quantization mapping \\(q: [0,1] \rightarrow S\\) with thresholds {% katex() %}0 = \theta_N < \theta_I < \theta_D < \theta_F = 1{% end %}.

For {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}, the thresholds are \\(\theta_N = 0\\), \\(\theta_I = 0.1\\), \\(\theta_D = 0.3\\), \\(\theta_F = 0.8\\) *(illustrative calibration)*. Mesh connectivity below 10% is effectively Denied, below 30% it limits coordination, and below 80% it prevents synchronized maneuvers.

<span id="def-12"></span>
**Definition 12** (Connectivity Semi-Markov Process). Let {% katex() %}\Xi \in \{\mathcal{C}, \mathcal{D}, \mathcal{I}, \mathcal{N}\}{% end %} denote the {% term(url="#def-6", def="Classification of operating mode: Connected, Degraded, Intermittent, or Denied") %}connectivity regime{% end %} space. The regime process {% katex() %}\{\Xi(t)\}_{t \geq 0}{% end %} is modeled as a **semi-Markov process** with two components:

**1. Embedded {% term(url="#def-12", def="Semi-Markov connectivity model: an embedded Markov chain governs which regime follows next. Weibull sojourn times govern how long each regime lasts, capturing heavy-tailed partition risk absent from the memoryless baseline") %}Markov chain{% end %}** {% katex() %}P = [p_{ij}]{% end %}, where {% katex() %}p_{ij} \geq 0{% end %} is the probability of transitioning to regime \\(j\\) upon leaving regime \\(i\\), with {% katex() %}\sum_{j \neq i} p_{ij} = 1{% end %}. It is derived by normalizing each row of the rate matrix, estimated from connectivity telemetry: {% katex() %}p_{ij} = q_{ij}/q_i{% end %} where {% katex() %}q_i = \sum_{j \neq i} q_{ij}{% end %}.

**2. Sojourn distribution** {% katex() %}T_i \sim \text{Weibull}(k_i, \lambda_i){% end %} in regime \\(i\\), where \\(k_i > 0\\) is the shape parameter and \\(\lambda_i > 0\\) is the scale parameter:

{% katex(block=true) %}
\mathbb{E}[T_i] = \lambda_i\,\Gamma\!\left(1 + \tfrac{1}{k_i}\right), \qquad
\mathrm{Var}[T_i] = \lambda_i^2\!\left[\Gamma\!\left(1 + \tfrac{2}{k_i}\right) - \Gamma\!\left(1 + \tfrac{1}{k_i}\right)^{\!2}\right]
{% end %}

The stationary distribution of the semi-Markov process is:

{% katex(block=true) %}
\pi_i^{\mathrm{SM}} = \frac{\pi_i^{\mathrm{emb}}\,\mathbb{E}[T_i]}{\displaystyle\sum_{j} \pi_j^{\mathrm{emb}}\,\mathbb{E}[T_j]}
{% end %}

> **Plain English.** Each regime's share of total time equals its "frequency of visits" times its "average stay." A regime that is visited rarely but lasts a long time can still dominate the stationary distribution. This is why Denied, though not the most common destination, accounts for 21% of {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}'s operating time: partitions last much longer than transitions suggest.

where {% katex() %}\pi^{\mathrm{emb}}{% end %} satisfies {% katex() %}\pi^{\mathrm{emb}} P = \pi^{\mathrm{emb}}{% end %}. **Special case**: when \\(k_i = 1\\) for all \\(i\\), each {% katex() %}T_i \sim \text{Exp}(q_i){% end %}, {% katex() %}P_{ij} = q_{ij}/q_i{% end %}, and {% katex() %}\pi^{\mathrm{SM}} = \pi^{\mathrm{CTMC}}{% end %} exactly, which recovers the original continuous-time Markov chain.

The semi-Markov model separates *which regime comes next* (governed by \\(P\\)) from *how long the node stays there* (governed by Weibull). The original CTMC assumed both were memoryless exponentials, and the semi-Markov process gives each regime a separate sojourn distribution.

> **Why Weibull, not exponential?** Exponential sojourn times assume a constant hazard rate: the probability of recovery in the next minute is the same whether you've been Denied for 5 minutes or 5 hours. The model assumes tactical networks behave differently, with Denied periods showing **decreasing hazard rates**: the longer a partition has lasted, the less likely recovery becomes in the next instant. Weibull with \\(k < 1\\) captures exactly this behavior {{ cite(ref="8", title="Meeker & Escobar (1998). Statistical Methods for Reliability Data") }}. The exponential model (\\(k = 1\\)) systematically underestimates how long the worst partitions last.

For {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}, the illustrative rate matrix is:

{% katex(block=true) %}
Q_{\text{CONVOY}} = \begin{bmatrix}
-0.15 & 0.08 & 0.05 & 0.02 \\
0.12 & -0.22 & 0.07 & 0.03 \\
0.06 & 0.10 & -0.24 & 0.08 \\
0.02 & 0.04 & 0.09 & -0.15
\end{bmatrix} \text{ (transitions per hour)}
{% end %}

The embedded chain \\(P\\) is derived by row-normalizing the off-diagonal entries ({% katex() %}p_{ij} = q_{ij}/q_i{% end %}):

{% katex(block=true) %}
P_{\text{CONVOY}} = \begin{bmatrix}
0      & 0.533 & 0.333 & 0.133 \\
0.545  & 0     & 0.318 & 0.136 \\
0.250  & 0.417 & 0     & 0.333 \\
0.133  & 0.267 & 0.600 & 0
\end{bmatrix}
{% end %}

Illustrative Weibull parameters, of the kind a fit to partition telemetry would produce (regimes {% katex() %}\mathcal{C}{% end %}, {% katex() %}\mathcal{D}{% end %}, {% katex() %}\mathcal{I}{% end %} retain \\(k=1\\) on the assumption that their exponential fit is adequate, and only the Denied regime is given a heavy tail with \\(k < 1\\)):

<div class="illustrative">

| Regime | \\(k_i\\) | \\(\lambda_i\\) (hr) | \\(\mathbb{E}[T_i]\\) (hr) | Sojourn model |
| :--- | :---: | :---: | :---: | :--- |
| \\(\mathcal{C}\\) | 1.00 | 6.67 | 6.67 | Exponential (\\(k=1\\)) |
| \\(\mathcal{D}\\) | 1.00 | 4.55 | 4.55 | Exponential (\\(k=1\\)) |
| \\(\mathcal{I}\\) | 1.00 | 4.17 | 4.17 | Exponential (\\(k=1\\)) |
| \\(\mathcal{N}\\) | **0.62** | **4.62** | **6.67** | **Weibull heavy-tail** |

</div>

The Weibull model is calibrated to preserve the CTMC mean sojourn times exactly. The Denied-regime scale parameter {% katex() %}\lambda_\mathcal{N} = 4.62{% end %} hr with {% katex() %}k_\mathcal{N} = 0.62{% end %} gives {% katex() %}\mathbb{E}[T_\mathcal{N}] = \lambda_\mathcal{N}\,\Gamma(1+1/k_\mathcal{N}) = 4.62 \times 1.443 = 6.67{% end %} hr, matching {% katex() %}1/q_\mathcal{N} = 1/0.15 = 6.67{% end %} hr exactly. The other three regimes use \\(k=1\\), so their means also equal the CTMC inverses.

Because all {% katex() %}\mathbb{E}[T_i]{% end %} match the CTMC values, the stationary distribution {% katex() %}\pi^{\mathrm{SM}}{% end %} equals {% katex() %}\pi^{\mathrm{CTMC}}{% end %} exactly. The semi-Markov formula reduces to {% katex() %}\pi^{\mathrm{SM}}_i \propto \pi^{\mathrm{emb}}_i \cdot (1/q_i){% end %}, the standard CTMC result when the embedded chain is derived from row-normalizing \\(Q\\):

{% katex(block=true) %}
\pi^{\mathrm{SM}}_{\text{CONVOY}} = (\pi_\mathcal{C}, \pi_\mathcal{D}, \pi_\mathcal{I}, \pi_\mathcal{N}) = (0.32, 0.25, 0.22, 0.21)
{% end %}

For {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}, {% katex() %}\pi_\mathcal{C} = 0.32{% end %}: the system spends only 32% of operating time in the Connected regime. Any architecture assuming full connectivity as baseline fails to match operational reality more than two-thirds of the time.

**Why {% katex() %}\pi^{\mathrm{SM}} = \pi^{\mathrm{CTMC}}{% end %} yet the models differ.** The stationary fractions are identical by calibration, but individual partition durations are not. Under Weibull ({% katex() %}k_\mathcal{N} = 0.62{% end %}), the coefficient of variation is CV = 1.69 versus CV = 1.00 for the exponential, and the P95 extends from 20.0 hr (CTMC) to 27.1 hr (Weibull). An architecture sized for a 20-hour self-sufficiency window leaves 5% of partitions uncovered under the CTMC, but 8.4% under the Weibull model, and the Weibull model needs 27.1 hours to bring that back to 5%. The CTMC systematically underestimates the tail.

<div class="illustrative">

| Tail metric | CTMC (\\(k=1\\)) | Weibull (\\(k=0.62\\)) | Underestimate |
| :--- | :---: | :---: | :---: |
| \\(\mathbb{E}[T_\mathcal{N}]\\) | 6.67 hr | 6.67 hr | 0% |
| SD\\([T_\mathcal{N}]\\) | 6.67 hr | 11.26 hr | \\(-69\\%\\) |
| CV | 1.00 | 1.69 | n/a |
| P95 | 20.0 hr | 27.1 hr | \\(-36\\%\\) |

</div>

> The means match by calibration, but the tails diverge. The 7-hour gap between the two P95 values is the difference between a system that survives extended jamming and one that runs out of local state before connectivity returns.

**Regime Transition Rates and Recovery Paths** (rates per hour): The diagram shows all twelve regime-to-regime transition rates for {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}. The key pattern is that recovery from Denied (N) flows first through Intermittent and seldom directly back to Connected, while the Connected-to-Degraded edge carries the highest outbound rate.

{% mermaid() %}
stateDiagram-v2
    direction LR

    C: Connected (pi=0.32)
    D: Degraded (pi=0.25)
    I: Intermittent (pi=0.22)
    N: Denied (pi=0.21)

    C --> D: 0.08/hr
    C --> I: 0.05/hr
    C --> N: 0.02/hr

    D --> C: 0.12/hr
    D --> I: 0.07/hr
    D --> N: 0.03/hr

    I --> C: 0.06/hr
    I --> D: 0.10/hr
    I --> N: 0.08/hr

    N --> C: 0.02/hr
    N --> D: 0.04/hr
    N --> I: 0.09/hr

    note right of C
        Capability: L4
        Full coordination
    end note

    note right of D
        Capability: L2
        Priority queuing
    end note

    note right of I
        Capability: L1
        Store-and-forward
    end note

    note right of N
        Capability: L0-L1
        Full autonomy
    end note
{% end %}

**Interpreting the diagram**: {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} transitions most frequently between adjacent states (Connected-Degraded, Degraded-Intermittent, Intermittent-Denied), and direct jumps to Denied are rare (0.02-0.03/hr). Recovery from Denied follows a gradual path: the Denied-to-Intermittent rate (0.09/hr) exceeds Denied-to-Connected (0.02/hr). Partition recovery architectures must anticipate phased restoration, because full connectivity rarely returns at once.

**Partition Event Timeline**:

A typical 8-hour {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} operation might experience the following connectivity pattern:

{% mermaid() %}
gantt
    title CONVOY Connectivity Timeline (8-hour mission)
    dateFormat HH:mm
    axisFormat %H:%M
    tickInterval 1h

    section Connectivity
    Connected (L4)                :f1, 00:00, 01:30
    Degraded (L2)                  :d1, after f1, 45m
    Intermittent (L1)              :i1, after d1, 30m
    Denied - Partition (L0-L1)    :crit, n1, after i1, 75m
    Intermittent Recovery         :i2, after n1, 20m
    Degraded                      :d2, after i2, 40m
    Connected                     :f2, after d2, 60m
    Degraded                      :d3, after f2, 30m
    Denied - Jamming              :crit, n2, after d3, 45m
    Intermittent                  :i3, after n2, 25m
    Connected                     :f3, after i3, 20m

    section Authority
    Central Coordination          :active, a1, 00:00, 90m
    Delegated Authority           :a2, after a1, 75m
    Local Autonomy Active         :crit, a3, after a2, 75m
    Delegated Recovery            :a4, after a3, 60m
    Central Coordination          :active, a5, after a4, 60m
    Delegated Authority           :a6, after a5, 30m
    Local Autonomy Active         :crit, a7, after a6, 45m
    Delegated Recovery            :a8, after a7, 25m
    Central Coordination          :active, a9, after a8, 20m

    section State Sync
    Continuous Sync               :s1, 00:00, 90m
    Priority Sync                 :s2, after s1, 45m
    Buffering                     :s3, after s2, 30m
    Local State Only              :crit, s4, after s3, 75m
    Reconciliation                :done, r1, after s4, 20m
    Priority Sync                 :s5, after r1, 40m
    Continuous Sync               :s6, after s5, 60m
    Priority Sync                 :s7, after s6, 30m
    Local State Only              :crit, s8, after s7, 45m
    Reconciliation                :done, r2, after s8, 25m
    Continuous Sync               :s9, after r2, 20m
{% end %}

{% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} experiences two partition events totaling 120 minutes (25% of mission time in Denied state). The architecture handles authority transitions, state buffering, and reconciliation automatically, without human intervention.

> **Cognitive Map.** Connectivity regimes (Table) \\(\to\\) Semi-Markov model separating transition probabilities from sojourn durations ({% term(url="#def-12", def="Connectivity Markov Chain: semi-Markov model with Weibull sojourn times for each connectivity regime (Connected, Degraded, Intermittent, Denied)") %}Definition 12{% end %}) \\(\to\\) Weibull captures heavy tails that exponential misses \\(\to\\) Stationary distribution shows {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} is Denied 21% of the time \\(\to\\) P95 underestimate (20 hr vs. 27 hr) drives the self-sufficiency design target.


---

<span id="def-13"></span>
**Definition 13** (Weibull Partition Duration Model). *The sojourn time of the Denied regime {% katex() %}\mathcal{N}{% end %} in Definition 12 is modeled as {% katex() %}T_\mathcal{N} \sim \text{Weibull}(k_\mathcal{N}, \lambda_\mathcal{N}){% end %} {{ cite(ref="9", title="Weibull (1951). A Statistical Distribution Function of Wide Applicability") }} with shape {% katex() %}k_\mathcal{N} \in (0, 1){% end %} and scale {% katex() %}\lambda_\mathcal{N} > 0{% end %}. The expected partition duration, variance, and planning quantiles are:*

{% katex(block=true) %}
\mathbb{E}[T_\mathcal{N}] = \lambda_\mathcal{N}\,\Gamma\!\left(1 + \tfrac{1}{k_\mathcal{N}}\right)
{% end %}

{% katex(block=true) %}
\mathrm{Var}[T_\mathcal{N}] = \lambda_\mathcal{N}^2\!\left[\Gamma\!\left(1 + \tfrac{2}{k_\mathcal{N}}\right) - \Gamma\!\left(1 + \tfrac{1}{k_\mathcal{N}}\right)^{\!2}\right]
{% end %}

{% katex(block=true) %}
Q_p = \lambda_\mathcal{N}\,\bigl(-\ln(1-p)\bigr)^{1/k_\mathcal{N}}
\quad\Rightarrow\quad
Q_{0.95} = \lambda_\mathcal{N}\,(\ln 20)^{1/k_\mathcal{N}}
{% end %}

> The 95th-percentile partition duration is the length that 95 in 100 blackouts stay within. With Weibull shape k < 1 (heavy-tailed, typical in contested environments), this value is far larger than the mean duration. Exponential models underestimate it, and the Weibull shape parameter k is the difference between "probably back in 5 minutes" and "plan for 2 hours."

**MCU implementation**: \\(\Gamma(1 + 1/k)\\) and \\(\Gamma(1 + 2/k)\\) are pre-computed offline and stored in a static 8-entry look-up table (LUT) for {% katex() %}k \in \{0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0\}{% end %}, and values between table entries are linearly interpolated. The {% katex() %}Q_{0.95}{% end %} formula requires one `pow()` call on the constant \\(\ln 20 \approx 2.996\\), the only floating-point primitive needed at runtime.

| \\(k\\) | \\(\Gamma(1+1/k)\\) | \\(\Gamma(1+2/k)\\) | CV |
| :---: | :---: | :---: | :---: |
| 0.30 | 9.260 | 2.59 \\(\times 10^3\\) | 5.41 |
| 0.40 | 3.323 | 120.0 | 3.14 |
| 0.50 | 2.000 | 24.00 | 2.24 |
| 0.60 | 1.505 | 9.261 | 1.76 |
| 0.70 | 1.266 | 5.029 | 1.46 |
| 0.80 | 1.133 | 3.323 | 1.26 |
| 0.90 | 1.052 | 2.479 | 1.11 |
| 1.00 | 1.000 | 2.000 (exact: \\(\Gamma(3)=2\\)) | 1.00 |

*For \\(k < 0.30\\), {% katex() %}\mathrm{Var}[T_\mathcal{N}]{% end %} grows rapidly, so mission planning uses the median {% katex() %}Q_{0.50} = \lambda_\mathcal{N}(\ln 2)^{1/k_\mathcal{N}}{% end %} as its central estimate.*

---

<span id="def-14"></span>
**Definition 14** (Adaptive Weibull Shape Parameter). *The shape parameter {% katex() %}k_\mathcal{N}{% end %} is adaptive, maintained by an {% term(url="", def="Adversarial bandit algorithm with sub-linear regret even under adversarial reward sequences, used for action selection under non-stationary conditions") %}EXP3-IX{% end %} {{ cite(ref="10", title="Neu (2015). Explore No More") }} multi-armed bandit with arms indexed over {% katex() %}k \in \{0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0\}{% end %}. The deployment scores each partition episode with a weighted objective:*

{% katex(block=true) %}
J(t) = \omega_1 \cdot f_\text{mission}(t) + \omega_2 \cdot f_\text{stability}(t) + \omega_3 \cdot f_\text{efficiency}(t)
{% end %}

where \\(f_\text{mission}(t)\\) is mission-progress score, \\(f_\text{stability}(t)\\) is link-stability score, and \\(f_\text{efficiency}(t)\\) is energy-efficiency score, each normalized to \\([0,1]\\). The symbols \\(J\\) and \\(\omega_i\\) keep this score apart from the resource state \\(R(t)\\) and the Edge-ness weights \\(w_i\\). The bandit itself learns from a narrower signal, the per-arm normalized timing penalty at partition end:

{% katex(block=true) %}
r(k,\, t_{\mathrm{end}}) = -\max\!\left(0,\; T_{\mathrm{acc}}(t_{\mathrm{end}}) - \mathbb{E}[T_\mathcal{N} \mid k]\right) \Big/ Q_{0.95}(k)
{% end %}

> The episode score is a weighted scoreboard: mission progress, stability, and energy efficiency each contribute. Setting \\(\omega_3 = 0.5\\) for a power-constrained deployment tells the bandit that energy efficiency is worth as much as mission and stability combined, so the system will voluntarily accept slower mission progress to avoid running out of power.

*A partition shorter than {% katex() %}\mathbb{E}[T_\mathcal{N} | k]{% end %} gives \\(r = 0\\), and one longer than expected gives a negative reward proportional to the normalized excess. Arms with smaller \\(k\\) (heavier tails) are penalized less by unexpectedly long partitions, so the bandit shifts {% katex() %}k_\mathcal{N}{% end %} downward as the node accumulates evidence of heavy-tail behavior, **mathematically bracing itself for longer, deeper denied periods**. The penalty never charges an arm for expecting too long a partition, so on its own it can only move {% katex() %}k_\mathcal{N}{% end %} down. The lowest arm, 0.3, and the warm-up freeze bound that drift.*

*Prior: {% katex() %}k_\mathcal{N} = 0.7{% end %} for tactical environments ({% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %}, {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}, {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %}, and {% katex() %}k_\mathcal{N} = 1.0{% end %} for commercial environments ({% term(url="#scenario-autohauler", def="34 autonomous haul trucks in an open-pit copper mine with RF shadows and tunnel blackouts of 2 to 15 min. Collision avoidance runs on each truck") %}AUTOHAULER{% end %}, {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %}). The bandit needs about 18 *(illustrative value)* partition events to converge, and {% katex() %}k_\mathcal{N}{% end %} is frozen at the prior during warm-up.*

---

<span id="def-15"></span>
**Definition 15** (Partition Duration Accumulator). *The partition duration accumulator {% katex() %}T_{\mathrm{acc}}(t){% end %} tracks contiguous time in the Denied regime {% katex() %}\mathcal{N}{% end %}:*

{% katex(block=true) %}
T_{\mathrm{acc}}(t) = \int_0^t \mathbf{1}[\Xi(s) = \mathcal{N}]\,ds
{% end %}

*Updated at each {% term(url="", def="Monitor-Analyze-Plan-Execute with Knowledge Base, the four-phase autonomic control loop that enables self-healing without central coordination") %}MAPE-K{% end %} tick:*

{% katex(block=true) %}
T_{\mathrm{acc}}[n+1] = T_{\mathrm{acc}}[n] + T_{\mathrm{tick}} \cdot \mathbf{1}[\Xi[n] = \mathcal{N}]
{% end %}

*Reset condition: {% katex() %}T_{\mathrm{acc}} \leftarrow 0{% end %} when \\(\Xi\\) transitions out of {% katex() %}\mathcal{N}{% end %} (partition ends). The accumulator is the input to any time-varying anomaly threshold and to any partition-duration circuit breaker.*

> **Reset rule.** {% katex() %}T_{\mathrm{acc}}{% end %} runs only during partition ({% katex() %}\Xi = \mathcal{N}{% end %}). It resets to zero on partition end (first successful round-trip to any peer). It does NOT reset on capability-level transitions. A node degrading from L3 to L1 accumulates {% katex() %}T_{\mathrm{acc}}{% end %} continuously through all level changes until connectivity resumes. This keeps any threshold driven by the accumulator valid and monotonically tightening across mode changes during a single partition episode.

---

<span id="def-16"></span>
**Definition 16** (Gilbert-Elliott Bursty Channel Model). *A 2-state hidden Markov chain operating at packet timescale models bursty RF interference on each link {% katex() %}(i, j){% end %}.*

**Channel states**: {% katex() %}\mathcal{G}{% end %} (Good) and {% katex() %}\mathcal{B}{% end %} (Bad) with transition matrix:

{% katex(block=true) %}
P_{\mathrm{GE}} = \begin{pmatrix} 1-p_{\text{burst}} & p_{\text{burst}} \\ r & 1-r \end{pmatrix}
{% end %}

where {% katex() %}p_{\text{burst}} = P(\mathcal{G} \to \mathcal{B}){% end %} is the burst-onset rate and {% katex() %}r = P(\mathcal{B} \to \mathcal{G}){% end %} is the recovery rate.

**Packet error rates**: {% katex() %}\varepsilon_{\mathcal{G}} \ll 1{% end %} (near-zero in Good state) and {% katex() %}\varepsilon_{\mathcal{B}} \approx 1{% end %} (near-total loss in Bad state).

**Connectivity signal**: The regime-level connectivity metric \\(C(t)\\) is derived from the GE output via a sliding-window moving average over \\(W\\) packet slots:

{% katex(block=true) %}
C(t) = \frac{1}{W} \sum_{\tau=t-W+1}^{t} \bigl(1 - \mathrm{loss}(\tau)\bigr)
{% end %}

where {% katex() %}\mathrm{loss}(\tau) \in \{0, 1\}{% end %} is the packet loss indicator at slot \\(\tau\\). The GE model operates at millisecond-to-second packet timescale, and \\(C(t)\\) smoothed over \\(W\\) feeds into the regime-transition process of {% term(url="#def-12", def="Connectivity Markov Chain: semi-Markov model with Weibull sojourn times for each connectivity regime (Connected, Degraded, Intermittent, Denied)") %}Definition 12{% end %}, which operates at minutes-to-hours timescale. This two-timescale coupling preserves the semi-Markov structure of {% term(url="#def-12", def="Connectivity Markov Chain: semi-Markov model with Weibull sojourn times for each connectivity regime (Connected, Degraded, Intermittent, Denied)") %}Definition 12{% end %} while capturing bursty loss patterns that a memoryless Markov chain cannot represent.

> The Good state models a clear radio channel with occasional dropped packets. The Bad state models active jamming or severe multipath fading where almost nothing gets through. The transition rates between states are calibrated to the environment: {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %}'s contested airspace has more frequent Bad-state entry and shorter Good-state dwell than {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %}'s static mesh.

---

<span id="def-17"></span>
**Definition 17** (Spatial Jamming Correlation). *Let {% katex() %}\mathcal{N}_i{% end %} denote the set of neighbors of node \\(i\\) visible via gossip. The neighborhood denial fraction at time \\(t\\) counts the neighbors in the Degraded or Denied regime:*

{% katex(block=true) %}
f_N(t) = \frac{\bigl|\{j \in \mathcal{N}_i : \Xi_j(t) \in \{\mathcal{D},\, \mathcal{N}\}\}\bigr|}{|\mathcal{N}_i|}
{% end %}

*The spatial jamming correlation factor {% katex() %}\rho_J \in [0, 1]{% end %} modifies the transition rates of the embedded Markov chain in {% term(url="#def-12", def="Connectivity Markov Chain: semi-Markov model with Weibull sojourn times for each connectivity regime (Connected, Degraded, Intermittent, Denied)") %}Definition 12{% end %}. For any node \\(i\\) currently in a connected or degraded state, the rate toward the Denied regime is amplified and the recovery rate is suppressed:*

{% katex(block=true) %}
\tilde{q}_{i \to \mathcal{N}}(t) = q_{i \to \mathcal{N}} \cdot \bigl(1 + \rho_J \cdot f_N(t)\bigr)
{% end %}

{% katex(block=true) %}
\tilde{q}_{\mathcal{N} \to i}(t) = \frac{q_{\mathcal{N} \to i}}{1 + \rho_J \cdot f_N(t)}
{% end %}

*When {% katex() %}\rho_J = 0{% end %} the model reduces to the spatially independent case ({% term(url="#def-12", def="Connectivity Markov Chain: semi-Markov model with Weibull sojourn times for each connectivity regime (Connected, Degraded, Intermittent, Denied)") %}Definition 12{% end %}). {% katex() %}\rho_J = 0.5{% end %} models partial area denial, and {% katex() %}\rho_J = 1{% end %} models full coordinated jamming where a node's survival probability is strongly coupled to its neighbors' fates. At \\(\rho_J = 1\\) and {% katex() %}f_N = 1{% end %} the denial onset rate doubles and the recovery rate halves.*

The modified rates \\(\tilde{q}\\) replace the static \\(q\\) values in the embedded chain, making the semi-Markov process time-inhomogeneous. The Weibull sojourn distributions ({% term(url="#def-13", def="Weibull Partition Duration Model: replaces the memoryless Markov model with Weibull-distributed sojourn times to capture the heavy tail of long blackouts") %}Definition 13{% end %}) remain, and only the jump probabilities change with \\(f_N(t)\\).

---

<span id="prop-6"></span>
**Mode-switching hysteresis.** To prevent oscillation when the connectivity signal \\(C(t)\\) fluctuates at a regime boundary, each transition in the embedded chain of Definition 12 uses asymmetric Schmitt-trigger thresholds. This is a design rule. A {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} vehicle near the Connected/Degraded boundary does not thrash between architectural modes during a burst, because the dead band absorbs the flicker and the refractory lock caps the transition rate.

Let {% katex() %}\theta_k{% end %} be the nominal regime boundary between adjacent regimes \\(k\\) and \\(k+1\\), and let {% katex() %}\delta_h > 0{% end %} be the hysteresis half-width. The transition rule is:

{% katex(block=true) %}
\text{upward crossing: fire only if } C(t) > \theta_k + \delta_h
{% end %}

{% katex(block=true) %}
\text{downward crossing: fire only if } C(t) < \theta_k - \delta_h
{% end %}

Once a transition fires, the trigger is locked out for a refractory period {% katex() %}\tau_{\mathrm{ref}}{% end %} before the opposite threshold becomes active. A signal flickering within the dead band {% katex() %}[\theta_k - \delta_h,\, \theta_k + \delta_h]{% end %} produces at most one transition per refractory window.

**Sizing the dead band.** Under the Gilbert-Elliott model ({% term(url="#def-16", def="Gilbert-Elliott Bursty Channel Model: two-state hidden Markov chain at packet timescale that models bursty RF interference on a link") %}Definition 16{% end %}), a burst of duration {% katex() %}1/r{% end %} packets produces a transient dip in \\(C(t)\\) of expected magnitude {% katex() %}\pi_{\mathcal{B}}\,\varepsilon_{\mathcal{B}} + \pi_{\mathcal{G}}\,\varepsilon_{\mathcal{G}} \approx \pi_{\mathcal{B}}{% end %}. Setting {% katex() %}\delta_h \geq \pi_{\mathcal{B}}{% end %} keeps the expected dip inside the dead band. A single burst longer than {% katex() %}\delta_h W{% end %} packets can still cross the downward threshold, so the window \\(W\\) must be long relative to the mean burst of \\(1/r\\) packets.

The dead band absorbs transient \\(C(t)\\) dips without triggering architectural mode changes. The refractory lockout ensures that even a sustained boundary-straddling signal cannot produce unbounded transition chatter. Together these two mechanisms bound the switching rate independently of jamming intensity.

The Schmitt-trigger hysteresis here operates on regime-level \\(C(t)\\) at minutes timescale, while sensor-level MAPE-K thresholds work at a seconds timescale and need their own hysteresis.

> **Empirical status**: The hysteresis half-widths \\(\delta_h = 0.08\\) *(illustrative value)* and \\(\delta_h = 0.05\\) *(illustrative value)* and the burst fraction \\(\pi_B = 0.12\\) *(illustrative value)* are working values for {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}. Deployments with different burst statistics or regime boundary positions require recalibration, with \\(\delta_h \\geq\\) measured \\(\pi_B\\) at each boundary.

\\(\delta_h\\) is calibrated under the assumption that burst statistics are stationary. An adversary can shift from random jamming to correlated burst patterns. The \\(\pi_B\\) measured from peacetime telemetry then underestimates the effective burst fraction during attack, and transitions that the dead band should absorb will cross the downward threshold, producing mode-switching during the exact scenario the hysteresis was designed to prevent.

---

<span id="prop-7"></span>
**Architectural regime boundaries.** Under stated assumptions, the stationary distribution \\(\pi\\) provides heuristic guidance for architectural choices. {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}'s connectivity distribution places it past the first two thresholds, so centralized control is impractical and local authority is required. With {% katex() %}\pi_{\mathcal{I}} = 0.22{% end %} it sits just below the third, which makes opportunistic sync a close call.

(i) Centralized coordination may become impractical when {% katex() %}\pi_{\mathcal{C}} + \pi_{\mathcal{D}} < 0.8{% end %}.

(ii) Local decision authority becomes beneficial when {% katex() %}\pi_{\mathcal{N}} > 0.1{% end %}.

(iii) Opportunistic synchronization may outperform scheduled synchronization when {% katex() %}\pi_{\mathcal{I}} > 0.25{% end %}.

Boundary (i) follows from coordination message complexity analysis: centralized protocols require \\(O(n)\\) messages per decision, achievable only when coordinator reachability is high. Boundary (ii) follows from decision latency constraints: waiting for central authority when denial probability exceeds 10% increases expected decision delay. Boundary (iii) derives from sync window analysis: intermittent connectivity above 25% makes scheduled synchronization less reliable.

**Uncertainty note**: These boundaries are approximate. The actual transition points depend on specific system parameters (message complexity, latency tolerance, sync period). They serve as heuristics, and systems near boundaries warrant empirical evaluation. The specific fractions (0.8, 0.1 and 0.25, *illustrative values*) are working values set from {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}'s message-complexity profile and may shift by \\(\\pm 0.10{-}0.15\\) *(illustrative value)* for systems with different coordination overhead, so calibrate them from the deployment's connectivity telemetry.

For {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} with \\(\pi = (0.32, 0.25, 0.22, 0.21)\\) *(illustrative value)*, {% katex() %}\pi_{\mathcal{C}} + \pi_{\mathcal{D}} = 0.57 < 0.8{% end %} rules out centralized coordination, and {% katex() %}\pi_{\mathcal{N}} = 0.21 > 0.1{% end %} calls for local decision authority.

Under the Weibull semi-Markov model ({% term(url="#def-12", def="Connectivity Markov Chain: semi-Markov model with Weibull sojourn times for each connectivity regime (Connected, Degraded, Intermittent, Denied)") %}Definition 12{% end %}), {% katex() %}\pi^{\mathrm{SM}}{% end %} is computed via the stationary formula. For {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} with {% katex() %}k_\mathcal{N} = 0.62{% end %} *(illustrative value)* calibrated to preserve {% katex() %}\mathbb{E}[T_\mathcal{N}]{% end %}, the regime fractions are unchanged. However, the P95 self-sufficiency requirement extends from 20 hr *(illustrative value)* to 27.1 hr, computed from illustrative Weibull parameters ({% term(url="#def-13", def="Weibull Partition Duration Model: replaces the memoryless Markov model with Weibull-distributed sojourn times to capture the heavy tail of long blackouts") %}Definition 13{% end %}). Resource buffer sizing must reflect this even though the boundary conditions themselves remain satisfied.

\\(\pi\\) is estimated as the long-run stationary distribution, which requires the connectivity process to be ergodic over the observation window. If the environment has a diurnal or seasonal cycle (e.g., terrain masking that varies with convoy route), a short observation period will yield a biased \\(\pi\\) that overstates one regime and understates another, placing the architecture in the wrong tier.

### Architectural Response: Fog Computing Layers

The connectivity spectrum suggests a natural architectural pattern: **process data at the earliest viable point** given current connectivity. This fog computing model {{ cite(ref="5", title="Bonomi et al. (2012). Fog Computing and Its Role in the IoT") }} distributes computation along the data path, with each layer adapted to the {% term(url="#def-6", def="Classification of operating mode: Connected, Degraded, Intermittent, or Denied") %}connectivity regime{% end %} it typically experiences.

> **Problem**: Forwarding all raw sensor data to the cloud for processing requires a reliable uplink. When connectivity is Intermittent or Denied, unprocessed data queues until reconnection, creating dangerous decision lag precisely when decisions matter most.
>
> **Solution**: Place computation as close to the data source as hardware allows. Each layer processes and reduces data before forwarding. Higher layers receive structured insights in place of raw streams, so they can function even if lower-layer feeds are delayed.
>
> **Trade-off**: Each processing hop discards information. A fog node reducing 2.4 Gbps to 240 Mbps preserves detection events but loses raw pixels. If the classifier was wrong, there is no recovery path. Fog processing deliberately trades reversibility for connectivity resilience.

{% mermaid() %}
graph LR
    subgraph "Device Layer"
        D1["Sensor<br/>Raw data generation"]
        D2["Actuator<br/>Physical action"]
    end

    subgraph "Fog Layer"
        F1["Fog Node<br/>Filtering, aggregation<br/>Local inference"]
        F2["Fog Node<br/>Filtering, aggregation<br/>Local inference"]
    end

    subgraph "Edge Layer"
        E1["Edge Server<br/>Complex inference<br/>Multi-node correlation"]
    end

    subgraph "Cloud Layer"
        C1["Cloud<br/>Training, archival<br/>Global analytics"]
    end

    D1 -->|"100 kbps<br/>raw"| F1
    D2 <-->|"Commands"| F2
    F1 -->|"10 kbps<br/>filtered"| E1
    F2 -->|"10 kbps<br/>filtered"| E1
    E1 -.->|"1 kbps<br/>events"| C1
    C1 -.->|"Model<br/>updates"| E1
    E1 -->|"Policy<br/>updates"| F1
    E1 -->|"Policy<br/>updates"| F2

    style D1 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style D2 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style F1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style F2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style E1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style C1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
{% end %}

> **Read the diagram carefully.** Solid arrows carry data and commands that must always succeed, and dashed arrows carry model updates that flow down when connectivity permits. The architecture is designed so every solid-arrow path works independently, and cloud unavailability degrades precision but never stops operation.

The connection to the {% term(url="#def-12", def="Continuous-time stochastic model of how a node moves between connectivity regimes. Its steady-state probabilities, estimated from telemetry, predict partition exposure and architecture requirements") %}Markov model{% end %} is direct: each layer operates in a different {% term(url="#def-6", def="Classification of operating mode: Connected, Degraded, Intermittent, or Denied") %}connectivity regime{% end %}. The Device-to-Fog link typically experiences Connected or Degraded connectivity (local mesh). The Fog-to-Edge link experiences Intermittent connectivity (cluster boundaries). The Edge-to-Cloud link experiences the Denied regime, often adversarially induced, under contested conditions. The architecture matches processing capability to expected connectivity.

**Data Reduction Cascade**: Each layer applies transformations that reduce data volume while preserving decision-relevant information:

{% katex(block=true) %}
\text{Volume}_{\text{cloud}} = \text{Volume}_{\text{device}} \cdot \prod_{i} r_i
{% end %}

where \\(r_i < 1\\) is the reduction ratio at layer \\(i\\). For {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} with {% katex() %}r_{\text{fog}} = 0.1{% end %} and {% katex() %}r_{\text{edge}} = 0.1{% end %}:

{% katex(block=true) %}
\text{Volume}_{\text{cloud}} = 2.4 \text{ Gbps} \times 0.1 \times 0.1 = 24 \text{ Mbps}
{% end %}

A \\(100\times\\) reduction makes satellite backhaul feasible even during Degraded regime. But each reduction stage must preserve information sufficient for its downstream consumers. The fog layer discards raw pixels but preserves detection events. The edge layer discards individual detections but preserves track hypotheses.

> Multiply all the reduction ratios together to find what fraction of raw data reaches the cloud. {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %}'s two-stage \\(10\\times\\) reduction at fog and edge leaves 1% of source bandwidth (24 Mbps from 2.4 Gbps), which fits a satellite uplink. Losing a layer means losing the decisions that depended on it: if the fog node fails, 2.4 Gbps arrives at the edge with no preprocessing budget to absorb it.

**Fog processing pipeline**:

1. **Validate**: Check integrity, timestamp freshness, source authentication
2. **Filter**: Apply domain filters ({% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %}: motion detection, background subtraction, ROI extraction)
3. **Infer**: Run lightweight classifiers that turn raw imagery into structured detections
4. **Aggregate**: Combine across time windows, suppress duplicates, compute confidence
5. **Forward**: Transmit based on novelty, confidence threshold, or heartbeat interval

### Commercial Application: GRIDEDGE Power Distribution

{% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %} manages a power distribution network at a scale that makes cloud-dependent architecture immediately untenable: 180,000 customers, {% katex() %}12{,}000\,\text{km}^2{% end %}, with 847 transformers, 156 reclosers, 43 capacitor banks, and 12 substations. The 500 ms fault-isolation mandate is a physical constraint imposed by upstream breaker trip times, well beyond a performance goal. Fog processing is the only architecture that meets it.

Power distribution faces a unique connectivity challenge: the very events that require coordination (storms, equipment failures, vegetation contact) are the same events that damage communication infrastructure. A storm that causes a line fault likely also damages the cellular tower serving that feeder.

The Markov connectivity model for {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %} captures this correlation. Compared to {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}, note the elevated Intermittent-to-Denied rate {% katex() %}q_{IN}{% end %}, reflecting correlated storm-driven outages that are severe but finite in duration.

{% katex(block=true) %}
Q_{\text{GRIDEDGE}} = \begin{bmatrix}
-0.08 & 0.05 & 0.02 & 0.01 \\
0.15 & -0.25 & 0.07 & 0.03 \\
0.04 & 0.12 & -0.28 & 0.12 \\
0.01 & 0.03 & 0.11 & -0.15
\end{bmatrix} \text{ (transitions per hour)}
{% end %}

The elevated {% katex() %}q_{IN} = 0.12{% end %} rate reflects fault-communication correlation: grid disturbances that push connectivity from Connected to Degraded or Intermittent frequently cascade to Denied as the underlying cause affects both systems.

Solving \\(\pi Q = 0\\) for {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %} yields the long-run fraction of time spent in each regime. The result below shows that {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %} is predominantly connected but cannot rely on that: one in five hours is in Denied state.

{% katex(block=true) %}
\pi_{\text{GRIDEDGE}} = (0.46, 0.19, 0.16, 0.19)
{% end %}

{% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %} spends 46% of time in Connected, substantially better than tactical environments, but still insufficient for cloud-dependent architecture.

> **What this tells you.** {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %} looks connected on average. But the 19% Denied fraction coincides with the highest-consequence decisions: fault isolation, load shedding, and protective relay coordination. The fog architecture must be designed for the 19% of Denied time, even though the 46% of Connected time is the common case.

The fog computing architecture for {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %} implements hierarchical protection. The diagram below shows data and command flows between each layer. Dashed arrows indicate SCADA polling that may be unavailable during a storm, and solid arrows carry protection commands that must always succeed.

{% mermaid() %}
graph LR
    subgraph "Device Layer"
        S1["Smart Meter<br/>Voltage, current<br/>15-min intervals"]
        S2["Line Sensor<br/>Fault detection<br/>Sub-cycle response"]
        R1["Recloser<br/>Fault isolation<br/>60ms operation"]
    end

    subgraph "Fog Layer"
        F1["Feeder Controller<br/>Protection coordination<br/>Fault location"]
        F2["Feeder Controller<br/>Protection coordination<br/>Fault location"]
    end

    subgraph "Edge Layer"
        SUB["Substation<br/>SCADA integration<br/>Multi-feeder coordination"]
    end

    subgraph "Cloud Layer"
        RCC["Regional Control<br/>Load forecasting<br/>Outage management"]
    end

    S1 -->|"96 reads/day"| F1
    S2 -->|"Events only"| F1
    R1 <-->|"Trip/close<br/>commands"| F1
    F1 -->|"Feeder status"| SUB
    F2 -->|"Feeder status"| SUB
    SUB -.->|"SCADA<br/>polling"| RCC
    RCC -.->|"Settings<br/>updates"| SUB
    SUB -->|"Coordination<br/>settings"| F1
    SUB -->|"Coordination<br/>settings"| F2

    style S1 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style S2 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style R1 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style F1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style F2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style SUB fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style RCC fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
{% end %}

**Device Layer** sensors generate continuous telemetry but have minimal local intelligence. Smart meters report 15-minute interval data, line sensors report event-triggered fault signatures, and reclosers execute protection logic without coordinating with each other.

**Fog Layer** feeder controllers implement the critical protection coordination. When a fault occurs, the feeder controller must:
1. Detect fault location from sensor signatures (within 100ms)
2. Determine isolation strategy: which switches to open (within 200ms)
3. Coordinate with adjacent feeders to prevent upstream trips (within 300ms)
4. Execute switching sequence (within 500ms total)

This 500ms budget is the survival constraint: slower response causes upstream breaker trips, expanding outages from tens to thousands of customers. The fog controller cannot wait for substation or regional center involvement.

**Edge Layer** substations coordinate multi-feeder response: if Feeder A trips, can Feeder B absorb transferred load? This decision requires 2-5 seconds and can tolerate intermittent fog-to-edge connectivity.

**Cloud Layer** (Regional Control Center) handles non-time-critical functions: outage reporting, crew dispatch, load forecasting, rate optimization. These tolerate minutes to hours of disconnection.

**Data reduction through fog processing**: A single 12kV feeder with 1,200 smart meters, 45 line sensors, and 8 reclosers generates approximately 11 MB/day of raw telemetry. The fog layer reduces this to 400 KB/day of processed events and status summaries, a \\(27\times\\) reduction.

### Learning Transition Rates Online

Static estimates of \\(Q\\) are insufficient for systems that must adapt to changing environments. An {% term(url="", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters") %}anti-fragile{% end %} system learns its connectivity dynamics online, updating estimates as new transitions are observed.

Define {% katex() %}N_{ij}(t){% end %} as the count of observed transitions from state \\(i\\) to state \\(j\\) by time \\(t\\), and \\(T_i(t)\\) as total time spent in state \\(i\\). The maximum likelihood estimate of transition rates is:

{% katex(block=true) %}
\hat{q}_{ij}(t) = \frac{N_{ij}(t)}{T_i(t)}
{% end %}

But raw MLE is unstable with sparse observations. Placing a Gamma prior over each rate {% katex() %}q_{ij}{% end %}, parameterized by prior pseudo-count {% katex() %}\alpha_{ij}^0{% end %} and prior time {% katex() %}\beta_i^0{% end %}, and then updating with observed transition counts {% katex() %}N_{ij}{% end %} and dwell time \\(T_i\\) yields a posterior that shrinks toward the prior when data are sparse.

{% katex(block=true) %}
q_{ij} \sim \text{Gamma}(\alpha_{ij}^0, \beta_i^0) \quad \Rightarrow \quad q_{ij} \mid \text{data} \sim \text{Gamma}(\alpha_{ij}^0 + N_{ij}(t), \beta_i^0 + T_i(t))
{% end %}

The prior hyperparameters \\(\alpha^0, \beta^0\\) encode baseline expectations from similar environments. The posterior concentrates around observed rates as data accumulates.

**This is where models meet their limits.** The Bayesian update assumes transitions are Markovian: future connectivity depends only on current state and ignores history. Real adversaries learn and adapt. A jamming system that observes {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}'s movement patterns may *change its transition rates* to maximize disruption. The model provides a useful baseline, but engineering judgment must recognize when adversarial adaptation has invalidated the model's assumptions.

### Semi-Markov Extension for Realistic Dwell Times

The basic CTMC assumes exponentially distributed dwell times in each state. Real dwell times are often non-exponential: jamming may have a characteristic duration, or network recovery may follow a heavy-tailed distribution.

The **semi-Markov extension** replaces exponential dwell times with general distributions \\(F_i(t)\\) for each state \\(i\\):

{% katex(block=true) %}
P(\text{dwell in state } i > t) = 1 - F_i(t) = \bar{F}_i(t)
{% end %}

For {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}, one illustrative set of dwell distributions is:
The Connected regime follows an Exponential distribution with rate {% katex() %}q_{\mathcal{C}} = 0.15{% end %}/hour (memoryless), the Degraded regime follows Log-normal with \\(\mu = 0.5\\), \\(\sigma = 0.8\\) (terrain-dependent), the Intermittent regime follows Weibull with \\(k = 1.5\\), \\(\lambda = 2.0\\) (jamming burst patterns), and the Denied regime follows Pareto with \\(\alpha = 1.2\\), \\(x_m = 0.5\\) (heavy-tailed adversarial denial, where the heavy tail represents coordinated jamming events that run far past the base duration).

> *Note: The Pareto model here is an illustrative fit for adversarially-constrained denial scenarios (extended jamming). The authoritative analytical model for {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}'s Denied regime is Weibull(\\(k=0.62\\), \\(\lambda=4.62\\)) per {% term(url="#def-13", def="Weibull Partition Duration Model: replaces the memoryless Markov model with Weibull-distributed sojourn times to capture the heavy tail of long blackouts") %}Definition 13{% end %}. The Pareto model and the two-exponential mixture below serve as sensitivity examples for heavy-tailed conditions, and neither replaces {% term(url="#def-13", def="Weibull Partition Duration Model: replaces the memoryless Markov model with Weibull-distributed sojourn times to capture the heavy tail of long blackouts") %}Definition 13{% end %} as the canonical representation.*

The semi-Markov stationary distribution {% katex() %}\pi^{SM}{% end %} weights each state by how long the system actually stays there as well as how often it visits, through the stationary formula of Definition 12. A state visited rarely but for long periods gets more probability mass than a state visited often but briefly.

### Adversarial Adaptation Detection

When an adversary adapts to the fleet's connectivity patterns, the transition rates become non-stationary. **Change-point analysis** on the rate estimates detects this.

Define the CUSUM statistic for detecting rate increase in {% katex() %}q_{ij}{% end %}:

{% katex(block=true) %}
S_t = \max(0, S_{t-1} + (\hat{q}_{ij}(t) - q_{ij}^{baseline} - \Delta_{\text{shift}}))
{% end %}

where {% katex() %}\Delta_{\text{shift}}{% end %} is the minimum detectable shift. An alarm triggers when \\(S_t > h\\) for threshold \\(h\\).

**Adversarial indicators** (any one triggers investigation, and thresholds are configurable):
1. Transition rates to Denied ({% katex() %}\mathcal{N}{% end %}) state increase significantly from baseline (e.g., >50%)
2. Dwell time in Connected ({% katex() %}\mathcal{C}{% end %}) state decreases significantly (e.g., >30%)
3. Correlation between own actions and subsequent transitions is positive and significant
4. Recovery times from Denied state follow bimodal distribution (adversary sometimes releases, sometimes persists)

When adversarial adaptation is detected:
- Switch to pessimistic \\(Q\\) estimates (upper credible bounds)
- Reduce coordination attempts that reveal position or intent
- Increase randomization in timing and routing
- Alert operators if reachable

**Structural inconsistency with the adversarial game model.** The CTMC formulation above treats the generator matrix \\(Q\\) as stationary: the transition rates {% katex() %}q_{CN}{% end %}, {% katex() %}q_{NC}{% end %} are fixed properties of the environment, and the stationary distribution \\(\pi\\) is well-defined.

This assumption is incompatible with an adaptive adversary. In an adversarial Markov game, the adversary's strategy \\(\sigma_A\\) controls exactly these rates. Under an adaptive adversary, \\(Q\\) is a function of both the defender's and adversary's joint policy: {% katex() %}Q(t) = Q(\pi_D(t), \sigma_A(t)){% end %}. The stationary distribution \\(\pi_N \approx 0.21\\) derived from the CTMC is therefore invalid when an adversary is present, because the system never reaches stationarity.

**Correct interpretation**: The CTMC model applies in non-adversarial partitioned environments (physical obstacles, atmospheric conditions, hardware faults). For adversarially contested environments, the CTMC provides an optimistic baseline that bounds performance under no adversary. Actual performance under an adaptive adversary needs a game-theoretic analysis that this post does not attempt.

The adversarial indicators above are the operational bridge: they signal when to switch from the CTMC regime assumption to the adversarial game regime.

> **Cognitive Map.** Connectivity spectrum \\(\to\\) fog computing places computation at the earliest viable layer \\(\to\\) four-layer architecture with \\(100\\times\\) bandwidth reduction \\(\to\\) {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %} shows commercial fog: 500 ms budget forces fog-layer protection logic \\(\to\\) stationary distribution (19% Denied) drives design to the tail, not the mean \\(\to\\) Bayesian online learning updates Q as conditions change \\(\to\\) adversarial adaptation detection signals when to switch from CTMC to game-theoretic analysis.


---

## Illustrative Connectivity Profiles

The connectivity analysis so far has used {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} as the worked example. These profiles extend the same framework to commercial environments, which illustrates that the inversion thesis holds beyond tactical settings, and extract design rules that apply across environments.

### Representative Parameterizations by Environment

**Methodological note**: These profiles are illustrative examples showing plausible parameter ranges. Actual deployments would derive parameters from operational data.

**Industrial IoT**: Connectivity ranges from near-cloud (clean rooms: {% katex() %}\pi_{\mathcal{C}} \approx 0.94{% end %}) to contested-edge (underground mining: {% katex() %}\pi_{\mathcal{C}} \approx 0.31{% end %}), driven by EMI, physical obstacles, and environmental extremes.

**Drone Operations**: Terrain dominates. Flat terrain yields {% katex() %}\pi_{\mathcal{C}} \approx 0.89{% end %}, mountainous terrain drops to {% katex() %}\pi_{\mathcal{C}} \approx 0.41{% end %}. Combined adverse conditions approach tactical contested levels.

**Connected Vehicles**: Urban dense achieves {% katex() %}\pi_{\mathcal{C}} \approx 0.91{% end %}, but tunnels create deterministic denied states ({% katex() %}\pi_{\mathcal{N}} \approx 0.86{% end %}). Mountain passes and urban canyons degrade reliability despite cellular coverage.

### Latency Distribution Analysis

Beyond {% term(url="#def-5", def="Continuous value between zero and one giving the current fraction of nominal bandwidth available. Zero means fully denied and one means full connectivity. Regime classification discretizes it into four operating modes") %}connectivity state{% end %}, **latency distribution within each regime** determines operational viability. A raw "connectivity" percentage hides the tail: p99 latency in Degraded is already \\(13\\times\\) the median, and Intermittent p99 latency is \\(14\\times\\) its median. Designing for median or p95 latency fails for any capability where tail events matter.

**Representative Latency Distributions by Regime**: The diagram shows how median latency grows from 12 ms in the Connected regime to unbounded in the Denied regime. The critical pattern to observe is the extreme tail growth: p99 is already \\(10\times\\) the median in full connectivity and \\(13\times\\) in Degraded, making tail-based design mandatory.

{% mermaid() %}
graph LR
    subgraph "Full Connectivity"
        F_LAT["Median: 12ms<br/>p95: 45ms<br/>p99: 120ms"]
    end

    subgraph "Degraded"
        D_LAT["Median: 180ms<br/>p95: 850ms<br/>p99: 2.4s"]
    end

    subgraph "Intermittent"
        I_LAT["Median: 3.2s<br/>p95: 18s<br/>p99: 45s<br/>(when connected)"]
    end

    subgraph "Denied"
        N_LAT["Latency: unbounded<br/>Queue until<br/>reconnection"]
    end

    F_LAT --> D_LAT --> I_LAT --> N_LAT

    style F_LAT fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style D_LAT fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style I_LAT fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style N_LAT fill:#f8f6f4,stroke:#6b7280,stroke-width:1px
{% end %}

**Statistical characterization**: Latency in the Connected regime typically follows a log-normal distribution. Degraded follows gamma. Intermittent exhibits **heavy-tailed Pareto** behavior, with occasional latencies far above the median.

**Latency-Capability Mapping**:

Different capabilities have different latency tolerance. The **viability threshold** is \\(\tau_c\\) for capability \\(c\\):

{% katex(block=true) %}
P(\text{Latency} \leq \tau_c | \text{Regime}) \geq 0.95 \Rightarrow \text{Capability } c \text{ viable in regime}
{% end %}

> Capability \\(c\\) is viable in a regime only if at least 95% of requests in that regime complete within threshold \\(\tau_c\\). The capability table below shows where each function loses viability.

<style>
#tbl_latency_capability + table th:first-of-type { width: 35%; }
#tbl_latency_capability + table th:nth-of-type(2) { width: 13%; }
#tbl_latency_capability + table th:nth-of-type(3) { width: 13%; }
#tbl_latency_capability + table th:nth-of-type(4) { width: 13%; }
#tbl_latency_capability + table th:nth-of-type(5) { width: 13%; }
#tbl_latency_capability + table th:nth-of-type(6) { width: 13%; }
</style>

The table below applies the viability condition to five capability types: a "Yes" entry means the p95 latency in that regime falls within the capability's threshold \\(\tau_c\\), making it viable there, and "No" means latency exceeds the threshold more than 5% of the time.

<div class="illustrative">

<div id="tbl_latency_capability"></div>

| Capability | \\(\tau_c\\) | Full | Degraded | Intermittent | Denied |
| :--- | ---: | :---: | :---: | :---: | :---: |
| Real-time video streaming | 100ms | Yes | No | No | No |
| Synchronized coordination | 500ms | Yes | No | No | No |
| State reconciliation | 5s | Yes | Yes | No | No |
| Opportunistic sync | 60s | Yes | Yes | Yes | No |
| Store-and-forward | \\(\infty\\) | Yes | Yes | Yes | Yes |

</div>

This matrix determines which capabilities can be offered in each regime. An architecture that assumes synchronized coordination (500ms threshold) fails in the Intermittent regime even while the link is up, because the median latency of 3.2 s in the illustrative distribution already exceeds 500 ms.

### Probabilistic Partition Models

The {% term(url="#def-12", def="Continuous-time stochastic model of how a node moves between connectivity regimes. Its steady-state probabilities, estimated from telemetry, predict partition exposure and architecture requirements") %}Markov model{% end %} predicts long-run behavior but doesn't answer operational questions: *What is the probability of a partition lasting more than 1 hour? If the node is in the Degraded state now, how long until it likely enters Denied?*

**First Passage Time Analysis**:

The first passage time {% katex() %}T_{ij}{% end %} from state \\(i\\) to state \\(j\\) has distribution determined by the generator matrix \\(Q\\). For the absorbing case (time to first reach Denied):

{% katex(block=true) %}
E[T_{\mathcal{C} \rightarrow \mathcal{N}}] = \frac{1}{q_{F}} + \sum_{k \notin \{F,\,N\}} \frac{q_{Fk}}{q_F} E[T_{k \rightarrow N}]
{% end %}

For {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} with {% katex() %}Q_{\text{CONVOY}}{% end %}:

<div class="illustrative">

| Starting State | Mean Time to Denied | Std Dev | p95 |
| :--- | ---: | ---: | ---: |
| Full | 29.2 hours | 27.6 hours | 84.0 hours |
| Degraded | 27.8 hours | 27.4 hours | 82.4 hours |
| Intermittent | 23.0 hours | 26.4 hours | 76.4 hours |

</div>

The three starting states differ by only a few hours because the chain moves among the connected regimes faster than it enters Denied (at most 0.08 transitions per hour into Denied), so the time to Denied is close to exponential with a mean of about one day.

**Partition Duration Distribution**:

How long do partitions (Denied state) last? The formula below gives the survival function \\(P(T_N > t)\\), the probability that a partition lasts longer than \\(t\\) hours, modeled as a mixture of two exponentials with rates \\(\mu_1\\) (short bursts, 70% of partitions) and \\(\mu_2\\) (extended outages, 30% of partitions). This is a sensitivity model. Its mean of 2.33 hours sits well below the 6.67 hours of the canonical Weibull model in Definition 13, which governs the sizing in this post.

{% katex(block=true) %}
P(T_N > t) = \begin{cases}
e^{-\mu_1 t} \cdot 0.7 + e^{-\mu_2 t} \cdot 0.3 & \text{(mixture model)} \\
\mu_1 = 2.1/\text{hour}, \mu_2 = 0.15/\text{hour}
\end{cases}
{% end %}

The mixture captures two partition types: short partitions (70%) average 29 minutes from terrain shadowing or temporary interference, while long partitions (30%) average 6.7 hours from equipment failure or extended RF denial.

> Short partitions are terrain-driven transients, and store-and-forward buffering handles them. Long partitions are equipment failures or extended RF denial, and they require full local decision authority. Designing only for the short partition type leaves the system without a plan for 30% of events. The mixture model states mathematically that one architecture cannot serve both, so the design needs layers, each sized for the partition type it must survive.

**Conditional Partition Probability**: Longer dwell in degraded states increases partition probability. Semi-{% term(url="#def-12", def="Continuous-time stochastic model of how a node moves between connectivity regimes. Its steady-state probabilities, estimated from telemetry, predict partition exposure and architecture requirements") %}Markov model{% end %}s capture this non-Markovian behavior. When degraded dwell time exceeds a threshold, proactive measures (state sync, authority delegation) reduce reconciliation cost at reconnection.

### Module Placement Strategies

**Placement Optimization Formulation**:

Let \\(M\\) be the set of modules and \\(L\\) be the set of placement locations (device, fog, edge, cloud). For module \\(m\\) placed at location \\(l\\), the binary decision variable {% katex() %}x_{ml} = 1{% end %} if module \\(m\\) is assigned to location \\(l\\). The objective minimizes total expected latency across all modules.

{% katex(block=true) %}
\text{minimize} \sum_{m \in M} \sum_{l \in L} x_{ml} \cdot E[\text{Latency}(m, l)]
{% end %}

The three constraints below enforce that each module is placed exactly once, and that CPU and memory capacity at each location is not exceeded.

{% katex(block=true) %}
\begin{aligned}
\sum_{l \in L} x_{ml} &= 1 \quad \forall m && \text{(each module placed once)} \\
\sum_{m \in M} x_{ml} \cdot \text{CPU}(m) &\leq \text{CPU}(l) \quad \forall l && \text{(CPU constraint)} \\
\sum_{m \in M} x_{ml} \cdot \text{Mem}(m) &\leq \text{Mem}(l) \quad \forall l && \text{(memory constraint)} \\
x_{ml} &\in \{0, 1\}
\end{aligned}
{% end %}

**Expected latency** is the connectivity-weighted average of latency across all regimes, where the stationary probabilities \\(\pi_\Xi\\) serve as weights and cloud-dependent modules contribute infinite latency in the Denied regime.

{% katex(block=true) %}
E[\text{Latency}(m, l)] = \sum_{\Xi \in \{\mathcal{C},\mathcal{D},\mathcal{I},\mathcal{N}\}} \pi_{\Xi} \cdot \text{Latency}(m, l, \Xi)
{% end %}

where {% katex() %}\text{Latency}(m, l, \mathcal{N}) = L_{\max}{% end %} for cloud-dependent modules during Denied regime, with {% katex() %}L_{\max} = 10^6\,\text{ms}{% end %}.

*Cloud modules in Denied regime carry a prohibitive but finite latency penalty ({% katex() %}L_\text{max} = 10^6\,\text{ms}{% end %}) so that the solver finds the least-bad feasible placement and never declares infeasibility.*

**Placement Heuristics by Module Type**:

<style>
#tbl_placement_strategy + table th:first-of-type { width: 22%; }
#tbl_placement_strategy + table th:nth-of-type(2) { width: 20%; }
#tbl_placement_strategy + table th:nth-of-type(3) { width: 28%; }
#tbl_placement_strategy + table th:nth-of-type(4) { width: 30%; }
</style>
<div id="tbl_placement_strategy"></div>

| Module Type | Optimal Placement | Rationale | Example |
| :--- | :--- | :--- | :--- |
| Safety-critical | Device/Fog | Must function in Denied | Collision avoidance |
| Time-critical (<100ms) | Fog | Latency budget excludes cloud | Fault detection |
| Coordination | Edge | Needs multi-node visibility | Formation control |
| Learning/adaptation | Cloud (cached at edge) | Compute-intensive, tolerates delay | Model training |
| Archival/audit | Cloud | Not time-sensitive | Log storage |

**Connectivity-Aware Placement Algorithm**:

The placement proceeds in phases, respecting the constraint sequence:

**Phase 1 (Survival)**: Place all modules that must function in Denied regime at device or fog layer. These placements are non-negotiable: if \\(\pi_N > 0.05\\), any cloud-dependent safety function is an architectural defect.

**Phase 2 (Time-critical)**: For modules with latency threshold \\(\tau < 500\\)ms, verify that the placement meets the constraint below, which requires the total probability mass of regimes where the module can respond within \\(\tau\\) to be at least 95%.

{% katex(block=true) %}
\sum_{r: \text{Latency}(m,l,r) \leq \tau} \pi_r \geq 0.95
{% end %}

If cloud placement fails this test, move to edge. If edge fails, move to fog.

**Phase 3 (Optimization)**: Remaining modules placed to minimize cost subject to latency SLO. Cloud is preferred for compute cost, and edge or fog for latency.

**{% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %} Placement Example**:

<div class="illustrative">

| Module | Latency Requirement | Placement | Rationale |
| :--- | :--- | :--- | :--- |
| Fault detection | <100ms | Fog (feeder controller) | p95 latency to edge = 340ms |
| Protection coordination | <500ms | Fog | Must function during storm |
| Load balancing | <5s | Edge (substation) | Multi-feeder visibility needed |
| Demand forecasting | <1 hour | Cloud | Compute-intensive ML |
| Regulatory reporting | <24 hours | Cloud | Not time-sensitive |

</div>

### Redundancy Planning Framework

Connectivity regimes determine redundancy requirements. The goal: maintain capability despite connectivity loss and component failure.

**Redundancy Dimensions**:

1. **Compute redundancy**: Multiple nodes capable of running critical modules
2. **Data redundancy**: State replicated across connectivity boundaries
3. **Path redundancy**: Multiple communication paths to higher tiers
4. **Authority redundancy**: Backup decision-makers when primary unreachable

**Redundancy Factor Calculation**:

The required redundancy factor \\(R\\) for capability \\(c\\) with availability target \\(A_c\\):

{% katex(block=true) %}
R_c = \left\lceil \frac{\ln(1 - A_c)}{\ln(1 - a)} \right\rceil
{% end %}

where \\(a\\) is single-component availability. For \\(a = 0.95\\) and \\(A_c = 0.999\\):

{% katex(block=true) %}
R_c = \left\lceil \frac{\ln(0.001)}{\ln(0.05)} \right\rceil = \left\lceil \frac{-6.9}{-3.0} \right\rceil = 3
{% end %}

**Connectivity-Adjusted Redundancy**:

Component availability varies by {% term(url="#def-6", def="Classification of operating mode: Connected, Degraded, Intermittent, or Denied") %}connectivity regime{% end %}. The formula below computes effective availability {% katex() %}a_{\text{eff}}{% end %} as the regime-weighted average of per-regime availability \\(a_r\\), using the stationary distribution \\(\pi_r\\) as weights.

{% katex(block=true) %}
a_{\text{eff}} = \sum_{r \in \{F,D,I,N\}} \pi_r \cdot a_r
{% end %}

For a cloud-dependent component with {% katex() %}a_F = 0.99, a_D = 0.95, a_I = 0.7, a_N = 0{% end %}:

{% katex(block=true) %}
a_{\text{eff}} = 0.32 \cdot 0.99 + 0.25 \cdot 0.95 + 0.22 \cdot 0.7 + 0.21 \cdot 0 = 0.71
{% end %}

To achieve 99.9% availability with {% katex() %}a_{\text{eff}} = 0.71{% end %}:

{% katex(block=true) %}
R_c = \left\lceil \frac{\ln(0.001)}{\ln(0.29)} \right\rceil = 6
{% end %}

**Six redundant cloud instances** are needed, versus three if connectivity were reliable. The count assumes each replica fails independently, as if each had its own link. When every replica sits behind the node's one uplink, a Denied period takes them all down together, and cloud availability cannot exceed {% katex() %}1 - \pi_{\mathcal{N}} = 0.79{% end %} however many replicas are added.

> With reliable connectivity, three cloud replicas achieve 99.9% availability. Weight the component availability by the connectivity regimes (0.71 effective), and six independent replicas are needed for the same target. The three extra replicas are the direct cost of unreliable connectivity, a cost invisible to architects who treat connectivity as a baseline assumption. A shared uplink makes the cost unpayable, which is why cross-boundary replication below matters.

**Hierarchical Redundancy Architecture**: The diagram shows how redundancy factor increases from R=1 at the device layer to R=3 at the cloud layer, reflecting that cloud components depend on connectivity probability multiplied with component availability: the further from the device, the more replicas are needed to reach the same effective availability.

{% mermaid() %}
graph TD
    subgraph "Device Layer (R=1)"
        D1["Sensor"]
        D2["Sensor"]
    end

    subgraph "Fog Layer (R=2)"
        F1["Fog Node A<br/>(primary)"]
        F2["Fog Node B<br/>(standby)"]
    end

    subgraph "Edge Layer (R=2)"
        E1["Edge Server 1<br/>(active)"]
        E2["Edge Server 2<br/>(active)"]
    end

    subgraph "Cloud Layer (R=3)"
        C1["Region A"]
        C2["Region B"]
        C3["Region C"]
    end

    D1 --> F1
    D1 -.-> F2
    D2 --> F1
    D2 -.-> F2
    F1 --> E1
    F1 -.-> E2
    F2 --> E1
    F2 -.-> E2
    E1 -.-> C1
    E1 -.-> C2
    E2 -.-> C2
    E2 -.-> C3

    style F2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style E2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style C2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style C3 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
{% end %}

**Redundancy decreases toward device layer** because device-layer components must function independently (R=1 is acceptable if the device itself is the unit of survival). **Redundancy increases toward cloud layer** because cloud availability is multiplied by connectivity probability.

**State Replication Strategy**:

For {% term(url="", def="Conflict-free Replicated Data Type. A data structure whose concurrent updates merge deterministically without coordination, so replicas converge under partition") %}CRDT{% end %}-based state, replication factor determines reconciliation complexity:

| State Type | Replication | Rationale |
| :--- | :--- | :--- |
| Safety-critical | 3+ (fog layer) | Must survive any single failure |
| Coordination | 2 (edge layer) | Cluster-level redundancy |
| Archival | 3 (cloud, geo-distributed) | Durability over availability |

**Cross-Boundary Replication**:

State that must survive connectivity loss should be replicated *across* connectivity boundaries:

{% katex(block=true) %}
\text{Replication set} = \{l_1, l_2, ..., l_R\} \text{ where } \forall i,j: P(\text{simultaneous denial}) < \epsilon
{% end %}

For {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}, placing one replica at each vehicle (T3), one at platoon controller (T2), and one at convoy coordinator (T1) ensures state survives any single connectivity boundary failure.

> Replicas that fail together provide no redundancy. The constraint requires that each pair of replica locations has negligibly correlated failure probability. Jamming one vehicle does not guarantee jamming another. Placing all replicas in the cloud violates this constraint: a connectivity denial takes all cloud replicas simultaneously, regardless of how many there are.

**Redundancy Cost-Benefit Analysis**: The table below shows how effective availability and cost scale together as redundancy increases, using the {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} {% katex() %}a_{\text{eff}} = 0.71{% end %} baseline and the same independence assumption. The Break-even column gives the minimum per-hour downtime cost (in normalized cost units, c.u., calibrated to the actual downtime cost of the system) that justifies each additional replica.

<div class="illustrative">

| Redundancy Level | Compute Cost | Storage Cost | Availability | Break-even |
| :--- | :--- | :--- | :--- | :--- |
| R=1 | 1x | 1x | 71% | Baseline |
| R=2 | 2x | 2x | 92% | If downtime >50 c.u./hr |
| R=3 | 3x | 3x | 98% | If downtime >200 c.u./hr |
| R=4 | 4x | 4x | 99.3% | If downtime >800 c.u./hr |

</div>

The economic break-even depends on downtime cost. Safety-critical systems (infinite downtime cost) justify maximum redundancy, and informational systems may accept R=1.

### Synthesis: From Connectivity Analysis to Architecture

The illustrative profiles, latency distributions, and redundancy calculations converge on architectural guidance:

**For {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}-like environments** (\\(\pi_N > 0.2\\), partition duration potentially hours):
- Place all safety-critical modules at device layer
- Assume no cloud availability for operational decisions
- Design for 27+ hour autonomous operation (Weibull P95 partition duration)
- Redundancy factor 3+ for coordination state

**For {% term(url="#scenario-autohauler", def="34 autonomous haul trucks in an open-pit copper mine with RF shadows and tunnel blackouts of 2 to 15 min. Collision avoidance runs on each truck") %}AUTOHAULER{% end %}-like environments** (\\(\pi_N \approx 0.13\\), partitions short but frequent):
- Place time-critical modules at fog layer
- Design for rapid state reconciliation on reconnection
- Redundancy factor 2 for coordination state
- Exploit predictable partition patterns (tunnel schedules)

**For {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %}-like environments** (\\(\pi_N \approx 0.19\\), fault-connectivity correlation):
- Place protection logic at fog layer with zero cloud dependency
- Design for correlated failures (grid fault = communication fault)
- Redundancy factor 3 for protection state
- Pre-position restoration authority at fog layer

The {% term(url="#def-6", def="Classification of operating mode: Connected, Degraded, Intermittent, or Denied") %}connectivity regime{% end %} analysis transforms abstract architectural principles into quantified design decisions.

> **Cognitive Map.** Illustrative profiles calibrate the framework to real environments \\(\to\\) latency distributions show tail behavior is the actual constraint \\(\to\\) viability matrix converts latency to per-capability regime viability \\(\to\\) probabilistic partition models answer "how long until Denied?" \\(\to\\) placement optimization formalizes fog-vs-cloud decisions \\(\to\\) redundancy framework quantifies how unreliable connectivity multiplies replica count \\(\to\\) synthesis translates all of this into environment-specific design rules.


### Component Interactions: From Theory to Implementation

The theoretical framework (Markov connectivity, capability hierarchy, tiered architecture) manifests in concrete component interfaces. Understanding these interactions clarifies how autonomic behavior emerges from well-defined contracts between system layers.

**{% term(url="#scenario-autohauler", def="34 autonomous haul trucks in an open-pit copper mine with RF shadows and tunnel blackouts of 2 to 15 min. Collision avoidance runs on each truck") %}AUTOHAULER{% end %} Component Interfaces**

Each tier exposes three interface categories to adjacent tiers:

<style>
#tbl_autohauler_interfaces + table th:first-of-type { width: 15%; }
#tbl_autohauler_interfaces + table th:nth-of-type(2) { width: 20%; }
#tbl_autohauler_interfaces + table th:nth-of-type(3) { width: 30%; }
#tbl_autohauler_interfaces + table th:nth-of-type(4) { width: 35%; }
</style>

The table below enumerates every inter-tier message type in {% term(url="#scenario-autohauler", def="34 autonomous haul trucks in an open-pit copper mine with RF shadows and tunnel blackouts of 2 to 15 min. Collision avoidance runs on each truck") %}AUTOHAULER{% end %}, including the cadence (Message Pattern) and the information carried. The peer coordination row is the only one that operates without any parent involvement.

<div id="tbl_autohauler_interfaces"></div>

| Tier | Interface Type | Message Pattern | Content |
| :--- | :--- | :--- | :--- |
| **T3 to T2** | Status Report | Every 2s + on-event | Position, speed, load state, obstacle detections |
| **T2 to T3** | Route Command | On-change | Waypoint sequence, speed limits, priority |
| **T3 peer** | Peer Coordination | Ad-hoc | Precedence negotiation, passing intention |
| **T2 to T1** | Segment Status | Every 30s + on-event | Truck positions, queue lengths, incidents |
| **T1 to T2** | Zone Policy | Every 5min + on-change | Traffic rules, speed limits, restricted areas |
| **T1 to T0** | Production Data | Every 15min | Tonnes moved, cycle times, equipment status |
| **T0 to T1** | Shift Plan | Every 8h | Route assignments, maintenance windows |

The **delegated authority** model governs what happens when connectivity fails. The diagram below shows how each tier's responsibilities expand when its parent tier becomes unreachable. Reading left to right compares normal operation with the two partition cases.

{% mermaid() %}
flowchart LR
    subgraph "Normal Operation"
        T3N["Truck: Execute route<br/>Report status"]
        T2N["Segment: Coordinate traffic<br/>Forward commands"]
        T1N["Pit: Optimize allocation<br/>Handle exceptions"]
    end

    subgraph "T2 Disconnected from T1"
        T3D["Truck: No change<br/>Continue route"]
        T2D["Segment: ELEVATED<br/>+Route reassignment<br/>+Exception handling"]
    end

    subgraph "T3 Disconnected from T2"
        T3I["Truck: AUTONOMOUS<br/>+Obstacle response<br/>+Peer-only coord<br/>+Safe stop if needed"]
    end

    T3N --> T3D
    T2N --> T2D
    T3N --> T3I

    style T3N fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style T2N fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style T1N fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style T2D fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style T3D fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style T3I fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

When a truck enters an ore pass tunnel (T3 disconnected from T2), it activates autonomous mode:
- Maintain current route
- Use LIDAR for collision avoidance
- Broadcast position on short-range radio for peer coordination
- If blocked >90s: initiate safe stop, await reconnection or human intervention

**{% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %} Message Flows**

Protection coordination requires precise timing. The fog-layer feeder controller implements a state machine with strict timing bounds:

<style>
#tbl_gridedge_states + table th:first-of-type { width: 18%; }
#tbl_gridedge_states + table th:nth-of-type(2) { width: 15%; }
#tbl_gridedge_states + table th:nth-of-type(3) { width: 32%; }
#tbl_gridedge_states + table th:nth-of-type(4) { width: 35%; }
</style>

The table below defines the feeder controller state machine. The Max Duration column is the hard time budget for each state, and exceeding it causes upstream protection to operate and enlarges the outage.

<div id="tbl_gridedge_states"></div>

| State | Max Duration | Inputs | Outputs |
| :--- | :--- | :--- | :--- |
| **MONITORING** | Indefinite | Sensor telemetry at 4 samples/cycle | Aggregated status to substation |
| **FAULT_DETECTED** | 50ms | Fault signatures from line sensors | Block signal to upstream, location estimate |
| **ISOLATING** | 150ms | Confirmation from adjacent controllers | Trip commands to sectionalizing switches |
| **VERIFYING** | 200ms | Switch position feedback | Isolation complete message to substation |
| **RESTORATION** | 5s | Substation authorization (if available) | Reclose commands, load transfer requests |

The critical path from fault detection to isolation must complete within 200ms with zero upstream communication. The fog controller makes the isolation decision locally, using pre-configured coordination tables that define which switches to open for each fault location.

Inter-feeder coordination uses a simple protocol: when Feeder A detects a fault, it broadcasts a **block signal** containing fault location and estimated magnitude. Adjacent feeders receiving this signal suppress their own upstream trip for a coordination window (100ms), allowing Feeder A to isolate the fault before upstream protection operates. If Feeder A fails to isolate within the window, adjacent feeders proceed with their own protection logic.

This protocol is **connectivity-agnostic**: if the inter-feeder link is available, coordination improves selectivity (smaller outage scope). If it is unavailable, each feeder protects independently with wider isolation (larger outage scope but still safe). The system degrades gracefully.

**API Patterns Common to Both Systems**

Both {% term(url="#scenario-autohauler", def="34 autonomous haul trucks in an open-pit copper mine with RF shadows and tunnel blackouts of 2 to 15 min. Collision avoidance runs on each truck") %}AUTOHAULER{% end %} and {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %} implement three API patterns that emerge from the theoretical framework:

1. **Heartbeat with Capability**: Regular status messages include, alongside health indicators, the current {% term(url="#term-capability-level", def="Five-tier capability hierarchy from partition survival at the base tier to cloud-equivalent operation at the top tier") %}capability level{% end %}. A truck reporting "L1 capability" signals it can follow routes but cannot coordinate with peers. A feeder controller reporting "L2 capability" signals it can coordinate with adjacent feeders but cannot optimize with substation.

2. **Command with Deadline**: All commands include an expiration timestamp. A route command expiring in 30 seconds gives the truck time to request clarification, and a route command expiring in 3 seconds indicates urgency. Expired commands are discarded unexecuted, which prevents stale instructions from causing harm after connectivity restoration.

3. **State Merge on Reconnection**: When connectivity restores, components exchange state digests (compact representations of decisions made during disconnection). Conflicts are resolved using domain-specific rules: for {% term(url="#scenario-autohauler", def="34 autonomous haul trucks in an open-pit copper mine with RF shadows and tunnel blackouts of 2 to 15 min. Collision avoidance runs on each truck") %}AUTOHAULER{% end %}, completed actions are facts (a truck that already dumped cannot un-dump). For {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %}, switch positions are facts but restoration sequences can be adjusted.

---

## Why Mobile Offline-First Doesn't Transfer

Offline-first mobile apps and tactical edge systems share one surface feature: both operate without guaranteed connectivity. That surface similarity is a trap. Three structural differences make every mobile offline-first pattern either insufficient or dangerously misleading when applied to edge systems.

### Scale of Autonomous Decision Authority

The mobile offline model defers commitment: cache locally, sync when connected, let the user resolve conflicts. The app can show a spinner, display stale content, or prompt the user to retry later. This works because the user is in the loop, and no permanent decision is made without eventual confirmation.

Tactical edge systems must make **irrevocable decisions** without central coordination. The {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} swarm cannot display a spinner while waiting to confirm target classification. The {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} cannot defer route selection until connectivity resumes. The {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} cannot pause defensive response pending approval from headquarters.

Define decision reversibility \\(R(d)\\) as the probability that decision \\(d\\) can be undone given reconnection within time horizon \\(T\\):

{% katex(block=true) %}
R(d) = P(\text{can undo } d \mid \text{reconnection within } T)
{% end %}

For mobile applications, \\(R(d) \approx 1\\) for most decisions. Cached writes can be reconciled. Optimistic updates can be rolled back. Conflicts can be resolved by user intervention.

For tactical edge systems, \\(R(d) \ll 1\\) for critical decisions:

<style>
#tbl_decision_reversibility + table th:first-of-type { width: 30%; }
#tbl_decision_reversibility + table th:nth-of-type(2) { width: 20%; }
#tbl_decision_reversibility + table th:nth-of-type(3) { width: 50%; }
</style>

The table below ranks five tactical decision types by reversibility \\(R(d)\\). A value of 0.0 means the action cannot be undone under any reconnection scenario, while a value of 0.7 means a later central authority can usually correct the outcome.

<div class="illustrative">

<div id="tbl_decision_reversibility"></div>

| Decision Type | R(d) | Consequence of Error |
| :--- | :--- | :--- |
| Physical intervention | 0.0 | Physical actions cannot be recalled |
| Route commitment | 0.1 | Fuel consumed, position revealed, time lost |
| Resource expenditure | 0.2 | Power, fuel, consumables depleted |
| Formation change | 0.4 | Coordination state diverged, reconvergence costly |
| Priority adjustment | 0.7 | Opportunity cost, suboptimal allocation |

</div>

Irreversibility adds regret cost to the decision function. The formula below expresses total decision cost as the sum of the immediate cost and a regret term scaled by \\((1 - R(d))\\): decisions that cannot be undone carry their full worst-case loss, while reversible decisions carry none.

{% katex(block=true) %}
\text{Cost}(d) = \text{immediate\_cost}(d) + (1 - R(d)) \cdot \text{regret\_bound}(d)
{% end %}

where {% katex() %}\text{regret\_bound}(d){% end %} is the worst-case loss from decision \\(d\\) if it cannot be undone and proves incorrect.

> For a reversible decision (\\(R = 1\\)), regret cost disappears: if you're wrong, you can undo it. For an irreversible decision (\\(R = 0\\)), you carry the full worst-case loss regardless of outcome. A {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} drone committing to a target track (\\(R \approx 0.1\\)) cannot be given the same decision budget as a mobile app saving a draft (\\(R \approx 1\\)). The formula forces this asymmetry to be explicit in system design: high-regret decisions require higher confidence thresholds before acting.

### Adversarial Environment

Mobile offline-first assumes the network fails randomly. Contested edge must assume the network fails *intentionally*, with an adversary that selectively jams to disrupt coordination while monitoring the response, partitions strategically to isolate high-value nodes, injects false data to poison state during reconnection, and times attacks to trigger partition at maximum-consequence moments.

Every protocol must consider "what if the network is being used against us." {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} in mountain transit: vehicle 2's position updates conflict with vehicle 3's direct observation. Software bug? GPS multipath? Adversary spoofing?

Mobile apps trust platform identity infrastructure. Tactical edge must verify peer identity continuously, detect compromise anomalies, and isolate corrupted nodes without fragmenting the fleet.

### Fleet Coordination Requirements

Mobile devices operate independently, and state divergence between phones is tolerable. Edge fleets must maintain **coordinated behavior** across partitioned subgroups. When {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} fragments into three clusters, each must:

- Avoid duplicating surveillance coverage
- Maintain coherent operational policies
- Preserve formation geometry enabling rapid reconvergence
- Make decisions consistent when other clusters' decisions are revealed

> **The core challenge.** Coordination without communication is the defining problem of tactical edge architecture. Mobile offline-first never faces it: phones that diverge during partition simply show different cached content. Drones that diverge during partition may collide, break formation, or surveil the same area twice while leaving a gap elsewhere.

> **Cognitive Map.** Mobile offline-first and tactical edge share only the surface problem \\(\to\\) three structural breaks: irrevocable decisions, adversarial intent, fleet coordination requirements \\(\to\\) irreversibility adds regret cost to every decision function \\(\to\\) adversarial environment requires continuous peer identity verification, not just platform trust \\(\to\\) fleet coordination under partition is the problem mobile offline-first never solved.


---

## The Edge Constraint Triangle

Three fundamental constraints compete in every edge communication decision. The diagram below shows the triangle structure where each edge label names the mechanism by which improving one vertex degrades an adjacent one.

{% mermaid() %}
graph TD
    B["Bandwidth<br/>(bits per second)"] ---|"FEC overhead<br/>reduces throughput"| R["Reliability<br/>(delivery probability)"]
    R ---|"retransmissions<br/>add delay"| L["Latency<br/>(end-to-end delay)"]
    L ---|"faster = less<br/>error correction"| B

    style B fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style L fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style R fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
{% end %}

**The Edge Triangle Theorem** (informal): You cannot simultaneously maximize bandwidth, minimize latency, and ensure reliability in a contested communication environment. Improving any one dimension requires sacrificing at least one other.

> **Problem**: Every communication decision requires choosing between bandwidth (move more bits), reliability (lose fewer packets), and latency (deliver faster). No protocol can maximize all three simultaneously on a constrained physical channel.
>
> **Solution**: Parameterize the trade-off explicitly using \\(\alpha\\) (power allocation fraction). Different message classes operate at different points on the Pareto frontier: alerts at high reliability, sensor streams at high bandwidth, coordination at low latency.
>
> **Trade-off**: The \\(\alpha\\) parameter is not a dial you set once. Mission-critical messages may switch operating point within a single operation as conditions change. Proxy mesh infrastructure is what makes per-message-class switching feasible at runtime.

### Mathematical Formalization

Define the achievable operating point as a vector in {% katex() %}\mathbb{R}^3{% end %}: {% katex() %}(B, L^{-1}, R){% end %} where higher is better for all dimensions. The achievable region is bounded by fundamental constraints:

**Shannon-limited bandwidth-reliability tradeoff:**

For a channel with capacity {% katex() %}C_{\text{ch}}{% end %} bits/second and raw bit error rate {% katex() %}p_{\text{err}}{% end %}, the achievable information rate {% katex() %}I_{\text{ch}}{% end %} is bounded by:

{% katex(block=true) %}
I_{\text{ch}} \leq C_{\text{ch}} \cdot (1 - H(p_{\text{err}}))
{% end %}

where {% katex() %}H(p_{\text{err}}) = -p_{\text{err}} \log_2 p_{\text{err}} - (1-p_{\text{err}}) \log_2(1-p_{\text{err}}){% end %} is the binary entropy. A noisier channel (higher {% katex() %}p_{\text{err}}{% end %}) needs more redundancy for reliable delivery, which reduces effective throughput.

> Adding redundancy to correct bit errors reduces the information a channel can carry. A channel that delivers 9,600 bps raw at a 1% bit error rate can carry at most about 8,800 bps of useful data, because about 8% of capacity must go to error correction. A noisier channel costs more: at a 5% bit error rate the ceiling falls to about 6,850 bps. Reliable bits always cost bandwidth.

**Latency-reliability tradeoff (ARQ protocols):**

With per-packet success probability {% katex() %}p_{\text{succ}}{% end %}, the expected number of transmissions until success follows a geometric distribution:

{% katex(block=true) %}
E[L] = L_{\text{base}} + L_{\text{RTT}} \cdot \frac{1-p_{\text{succ}}}{p_{\text{succ}}}
{% end %}

To guarantee reliability {% katex() %}R_{\text{target}}{% end %} with bounded retries, the required attempt count {% katex() %}n_{\text{tx}}{% end %} satisfies {% katex() %}1-(1-p_{\text{succ}})^{n_{\text{tx}}} \geq R_{\text{target}}{% end %}, yielding:

{% katex(block=true) %}
n_{\text{tx}} \geq \left\lceil \frac{\ln(1 - R_{\text{target}})}{\ln(1 - p_{\text{succ}})} \right\rceil
{% end %}

The attempt count grows logarithmically in {% katex() %}1/(1 - R_{\text{target}}){% end %}, and without bound as {% katex() %}R_{\text{target}} \to 1{% end %}. At {% katex() %}p_{\text{succ}} = 0.7{% end %}, each additional nine of reliability costs about 1.9 more attempts.

> Each retransmission adds a full round-trip delay. At 70% per-packet success ({% katex() %}p_{\text{succ}} = 0.7{% end %}), you expect 0.43 extra round-trips on average. At 50% success under heavy jamming, you expect a full extra round-trip per packet, doubling base latency before the packet gets through. High reliability under bad channel conditions costs time as well as bandwidth.

**Power-constrained bandwidth**: The Shannon capacity bound below gives the maximum achievable bit rate as a function of transmit power \\(P\\), path gain \\(G\\), noise density \\(N_0\\), and channel width \\(W\\). Increasing transmit power yields diminishing returns due to the logarithmic relationship.

{% katex(block=true) %}
B \leq W \log_2\left(1 + \frac{P \cdot G}{N_0 \cdot W}\right)
{% end %}

where \\(P\\) is transmit power, \\(G\\) is path gain, \\(N_0\\) is noise spectral density, and \\(W\\) is channel bandwidth.

### The Pareto Frontier

These constraints define a Pareto frontier: the set of achievable operating points where no dimension can be improved without degrading another. The frontier surface can be parameterized by the power allocation \\(\alpha \in [0,1]\\) between error correction (improving \\(R\\)) and raw transmission (improving \\(B\\)):

{% katex(block=true) %}
\begin{aligned}
B(\alpha) &= (1-\alpha) \cdot C_{\text{ch}} \cdot (1 - H(p_{\text{err}})) \\
R(\alpha) &= 1 - (1-\alpha) \cdot p_{\text{err}}^{g_c(\alpha)} \\
L(\alpha) &= L_{\text{base}} + \alpha \cdot L_{\text{FEC}}
\end{aligned}
{% end %}

where \\(g_c(\alpha)\\) is the error correction coding gain and {% katex() %}L_{\text{FEC}}{% end %} is the latency overhead of forward error correction.

*Concrete example*: For {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} with {% katex() %}C_{\text{ch}} = 9600{% end %} bps, {% katex() %}p_{\text{err}} = 0.01{% end %}, {% katex() %}L_{\text{base}} = 50{% end %}ms, {% katex() %}L_{\text{FEC}} = 100{% end %}ms:
- At \\(\alpha = 0\\) (no FEC): \\(B = 8800\\) bps, \\(R = 0.99\\), \\(L = 50\\)ms
- At \\(\alpha = 0.5\\) (balanced): \\(B = 4400\\) bps, \\(R = 0.9999\\), \\(L = 100\\)ms
- At \\(\alpha = 1\\) (max reliability): \\(B = 0\\) bps, \\(R = 1.0\\), \\(L = 150\\)ms

The optimal operating point depends on mission requirements. For {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} alert distribution, reliability dominates (\\(\alpha\\) near 0.5). For {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} sensor streaming, bandwidth dominates (\\(\alpha \rightarrow 0\\)). For {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} coordination, latency dominates (minimize \\(L\\) subject to {% katex() %}R \geq R_{\min}{% end %}).

> At \\(\alpha = 0\\) (no FEC), {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} transmits at maximum rate but accepts 1% bit errors, fine for sensor telemetry where occasional bad readings are tolerable. At \\(\alpha = 1\\) (maximum reliability), {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} achieves near-perfect delivery but carries zero payload, useful only for presence beacons. The operational setting sits between: alerts near \\(\alpha = 0.5\\) (near-perfect delivery, acceptable latency), sensor streams near \\(\alpha = 0.1\\) (high throughput, tolerable error rate).

### Architectural Response: Distributed Proxy Mesh

The edge constraint triangle suggests that different message types require different operating points. A **distributed proxy mesh** pattern addresses this by placing intelligent intermediaries throughout the network that can dynamically select operating points per-message-class.

{% mermaid() %}
graph TB
    subgraph "Application Tier"
        A1["App Instance"]
        A2["App Instance"]
        A3["App Instance"]
    end

    subgraph "Proxy Mesh"
        P1["Proxy<br/>Local queue<br/>Protocol bridge"]
        P2["Proxy<br/>Local queue<br/>Protocol bridge"]
        P3["Proxy<br/>Local queue<br/>Protocol bridge"]
        P4["Proxy<br/>Local queue<br/>Protocol bridge"]
    end

    subgraph "Backend Services"
        S1["Service A"]
        S2["Service B"]
    end

    A1 --> P1
    A2 --> P2
    A3 --> P3
    P1 <--> P2
    P2 <--> P3
    P3 <--> P4
    P1 <--> P4
    P4 --> S1
    P4 --> S2
    P2 -.->|"Failover<br/>path"| S1

    style A1 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style A2 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style A3 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style P1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style P2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style P3 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style P4 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style S1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style S2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
{% end %}

> **Read the diagram.** Solid arrows carry primary traffic, and the dashed arrow is a failover path that activates only when P4's primary connection to Service A is unavailable. This is the proxy mesh absorbing a topology change without application involvement, which load balancing alone cannot do.

Each proxy navigates the constraint triangle via four responsibilities:

1. **Queue management**: Persistent outbound queue, accumulating when downstream unreachable
2. **Protocol translation**: Bridge between verbose protocols (gRPC, HTTP/2) on local links and compact protocols (CBOR over CoAP) on tactical links
3. **Route discovery**: Maintain topology, compute paths, shift to alternates when primary routes fail
4. **Load distribution**: Shed load by priority during congestion: critical messages proceed, bulk defers

**Message routing phases**:

1. **Resolve**: Look up destination in routing table, and flood discovery to neighbors (TTL-limited) if not found
2. **Select path**: Evaluate paths by cost {% katex() %}C_{\text{path}} = w_1 \cdot \text{latency} + w_2 \cdot \text{loss\_rate} + w_3 \cdot \text{congestion}{% end %}. Choose the minimum
3. **Transmit**: Send on selected path, start ack timer {% katex() %}T_{\text{ack}} = 2 \times \text{RTT}_{\text{estimated}}{% end %}
4. **Handle outcome**: On ack, complete. On timeout, retry or mark the path degraded and return to step 2

### OUTPOST Power Optimization Problem

The {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} remote monitoring station operates with severe power constraints. Solar panels and batteries provide 50W average for communications. The mesh network must support three mission-critical functions:

1. **Sensor fusion**: Aggregating data from 100+ perimeter sensors
2. **Command relay**: Maintaining contact with {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} and {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} when possible
3. **Alert distribution**: Ensuring threat warnings reach all defended positions

Three communication channels are available:

<style>
#tbl_outpost_channels + table th:first-of-type { width: 18%; }
#tbl_outpost_channels + table th:nth-of-type(2) { width: 18%; }
#tbl_outpost_channels + table th:nth-of-type(3) { width: 18%; }
#tbl_outpost_channels + table th:nth-of-type(4) { width: 18%; }
#tbl_outpost_channels + table th:nth-of-type(5) { width: 28%; }
</style>
<div class="illustrative">

<div id="tbl_outpost_channels"></div>

| Channel | Power | Bandwidth | Reliability | Vulnerability |
| :--- | ---: | ---: | ---: | :--- |
| HF Radio | 15W | 4.8 kbps | 0.92 | Low (beyond line-of-sight jamming) |
| SATCOM | 25W | 256 kbps | 0.75 | High (contested orbital environment) |
| Mesh WiFi | 8W | 54 Mbps | 0.98 | Medium (local jamming effective) |

</div>

Define decision variables \\(x_i \in [0,1]\\) as allocation fraction for channel \\(i\\), and let {% katex() %}a_i \in \{0,1\}{% end %} indicate whether channel \\(i\\) is designated for critical alerts. The optimization problem:

{% katex(block=true) %}
\begin{aligned}
\max_{x,a} \quad & U(x) = \sum_i w_i \cdot B_i \cdot R_i \cdot x_i \\
\text{s.t.} \quad & \sum_i P_i \cdot x_i \leq 50W & \text{(power budget)} \\
& 1 - \prod_i (1 - R_i)^{a_i} \geq 0.99 & \text{(alert reliability)} \\
& \min_{i: a_i=1} L_i \leq 2s & \text{(alert latency)} \\
& a_i \leq \mathbf{1}_{x_i > 0} \quad \forall i & \text{(can only alert on active channels)} \\
& x_i \geq 0 \quad \forall i
\end{aligned}
{% end %}

where \\(w_i\\) are importance weights and \\(L_i\\) is latency for channel \\(i\\). The alert reliability constraint requires sufficient channel diversity, and the latency constraint bounds worst-case alert delivery time.

**Solution structure**: All three channels fit the budget at once (15 + 25 + 8 = 48 W against 50 W), so the power constraint is slack and alert reliability binds. HF alone reaches only 0.92, so alerts must be designated on two channels. HF plus Mesh WiFi gives \\(1 - 0.08 \times 0.02 = 0.998\\), Mesh WiFi plus SATCOM gives 0.995, and HF plus SATCOM falls short at 0.98. At optimum, {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} allocates Mesh WiFi for bulk sensor fusion (high bandwidth, local reliability) and as one alert path, HF Radio as the second alert path (hard to jam beyond line of sight, acceptable latency), and SATCOM opportunistically for external coordination when available and not contested.

> This is the Pareto frontier applied operationally: each channel occupies a different corner of the triangle. Mesh WiFi wins on bandwidth (54 Mbps, low power per bit). HF Radio wins on survivability (hard to jam beyond line of sight). SATCOM wins on reach but loses on power cost and adversarial vulnerability. The optimization assigns each function to the channel, or pair of channels, whose position on the triangle best matches that function's requirements.

**Model limits**: Reliability estimates \\(R_i\\) assume steady-state. An adversary observing {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %}'s allocation can adapt, jamming relied-upon channels and backing off abandoned ones. The system must periodically *test* channel assumptions, because optimizing on stale estimates invites exactly that adaptation.

> **Cognitive Map.** Three constraints form a triangle: bandwidth \\(\leftrightarrow\\) reliability \\(\leftrightarrow\\) latency \\(\to\\) improving one degrades at least one other \\(\to\\) Shannon bound formalizes bandwidth-reliability \\(\to\\) ARQ formalizes latency-reliability \\(\to\\) Pareto frontier parameterized by \\(\alpha\\) lets each message class pick its optimal point \\(\to\\) proxy mesh makes per-class switching feasible at runtime \\(\to\\) {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} applies the full framework: three channels, three mission functions, optimization assigns each function to its best corner.


---

## Latency as Survival Constraint

In cloud systems, a slow response is a UX problem. In tactical edge systems, a slow response can be a mission-ending event. The adversary's decision loop keeps running while the system waits for network acknowledgment.

### Adversarial Decision Loop Model

Define the adversary's Observe-Decide-Act (ODA) loop time as \\(T_A\\), and the defending system's ODA loop time as \\(T_O\\). The **decision advantage** \\(\Delta\\) is:

{% katex(block=true) %}
\Delta = T_A - T_O
{% end %}

- If \\(\Delta > 0\\): The system completes its decision loop before the adversary can respond to its previous action
- If \\(\Delta < 0\\): The adversary has initiative, and the system is always reacting to completed adversary actions
- If {% katex() %}\Delta \approx 0{% end %}: Parity, so outcomes depend on decision quality more than on speed

For {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} conducting surveillance of a mobile threat:

{% katex(block=true) %}
T_O = T_{\text{sense}} + T_{\text{process}} + T_{\text{coordinate}} + T_{\text{act}}
{% end %}

> Sensor acquisition and local classification are fixed by hardware physics and cannot be optimized in software. Coordinated response time is fixed by formation geometry. **Only swarm notification is architecture-controllable.** The entire communication architecture of {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} exists to minimize a single variable: {% katex() %}T_{\text{coordinate}}{% end %}.

<style>
#tbl_raven_latency + table th:first-of-type { width: 25%; }
#tbl_raven_latency + table th:nth-of-type(2) { width: 20%; }
#tbl_raven_latency + table th:nth-of-type(3) { width: 55%; }
</style>
<div class="illustrative">

<div id="tbl_raven_latency"></div>

| Component | Time | Notes |
| :--- | ---: | :--- |
| Sensor acquisition | 50ms | Radar/optical capture, fixed by physics |
| Local classification | 100ms | On-node ML inference, hardware-limited |
| Swarm notification | Variable | Depends on connectivity regime |
| Coordinated response | 200ms | Formation adjustment, task allocation |

</div>

Total ODA: {% katex() %}T_O = 350\text{ms} + T_{\text{coordinate}}{% end %}

Take the adversary anti-drone system response as {% katex() %}T_A \approx 800\text{ms}{% end %} *(illustrative value)*. For {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} to maintain decision advantage:

{% katex(block=true) %}
T_{\text{coordinate}} < T_A - 350\text{ms} = 450\text{ms}
{% end %}

This 450ms coordination budget is the binding constraint on {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %}'s communication architecture.

### Latency Distribution Analysis

Mean latency tells only part of the story. For survival-critical systems, the **tail distribution** determines whether occasional slow responses become fatal delays.

Assume coordination latency follows an exponential distribution with rate \\(\mu\\) under normal conditions, but exhibits heavy tails under jamming. The composite distribution:

{% katex(block=true) %}
F(t) = (1-p) \cdot (1 - e^{-\mu t}) + p \cdot (1 - e^{-\mu_{\text{jammed}} t})
{% end %}

where \\(p\\) is the probability of encountering jamming conditions and {% katex() %}\mu_{\text{jammed}} \ll \mu{% end %}.

*For {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} with \\(\mu = 10/\text{s}\\) (mean 100ms), {% katex() %}\mu_{\text{jammed}} = 1/\text{s}{% end %} (mean 1000ms), and \\(p = 0.3\\):*
- **Mean latency**: {% katex() %}E[T] = 0.7 \times 100 + 0.3 \times 1000 = 370{% end %}ms.
- **95th percentile**: ~1800ms (far exceeds 450ms budget).
- **99th percentile**: ~3400ms (\\(9.2\times\\) mean).

The heavy tail means roughly 20% of coordination attempts will miss the 450ms deadline, potentially causing {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} to lose decision advantage during those windows.

> 30% jamming probability sounds manageable. But the heavy tail means 20% of coordination attempts miss the 450ms deadline entirely, by \\(4\\times\\) (1800ms vs 450ms at p95). In a 50-drone swarm running at 10 coordination cycles per minute, that is one missed deadline every 30 seconds. A test campaign that measures only mean latency never sees these misses.

Design implications: either reduce \\(p\\) through better anti-jamming, or accept frequent degraded-mode operation.

### Queueing Theory Application

Model swarm notification as a message distribution problem. When a node detects a threat, it must propagate this detection to \\(n-1\\) peer nodes. In contested environments, not all nodes are reachable directly.

Under full connectivity, epidemic ({% term(url="", def="Epidemic dissemination protocol where each node contacts random neighbors to propagate state. It converges in logarithmically many rounds") %}gossip{% end %}) protocols achieve logarithmic propagation time {% katex() %}T_{\text{gossip}} = O(\ln n / \ln k) \cdot T_{\text{round}}{% end %}, where \\(k\\) is fanout. This follows from the logistic dynamics of information spread: each informed node informs \\(k\\) peers per round, leading to exponential growth until saturation. For tactical parameters (\\(n = 50\\), \\(k = 6\\), {% katex() %}T_{\text{round}} = 20\text{ms}{% end %}), this yields {% katex() %}\approx 44\text{ms}{% end %}, within coordination budgets versus {% katex() %}1000\text{ms}{% end %} for linear broadcast.

> Gossip achieves 44ms because each round multiplies the informed set: a detection that reaches 6 nodes in round 1 reaches 36 in round 2, 216 in round 3. The logarithm in {% katex() %}O(\ln n / \ln k){% end %} is the mathematical signature of this exponential growth. Linear broadcast (one-by-one) takes 1000ms for the same 50 nodes. The \\(23\\times\\) speedup from gossip is what keeps swarm notification inside the 450ms coordination budget.

Under partition, the swarm fragments. If jamming divides {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} into three clusters of sizes \\(n_1 = 20\\), \\(n_2 = 18\\), \\(n_3 = 9\\), intra-cluster {% term(url="", def="Epidemic dissemination protocol where each node contacts random neighbors to propagate state. It converges in logarithmically many rounds") %}gossip{% end %} completes quickly, but inter-cluster propagation requires relay through connectivity bridges, if any exist.

Define {% katex() %}p_{\text{bridge}}{% end %} as the probability that at least one node maintains connectivity across cluster boundaries. If {% katex() %}p_{\text{bridge}} = 0{% end %}, clusters operate independently with no shared awareness. The coordination time becomes undefined (or infinite).

**The optimization problem**: Choose swarm geometry (inter-node distances, altitude distribution, relay positioning) to maximize {% katex() %}p_{\text{bridge}}{% end %} while maintaining surveillance coverage.

This is a multi-objective optimization with competing constraints. Spread for coverage implies larger inter-node distances, clustering for relay reliability implies smaller inter-node distances, and altitude variation for bridge probability increases power consumption. The Pareto frontier of this tradeoff is not analytically tractable. Numerical optimization with mission-specific parameters yields operational guidance. But once again, the model assumes a static adversary. An adaptive jammer that observes swarm geometry can target bridge nodes specifically. The {% term(url="", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters") %}anti-fragile{% end %} response: vary geometry stochastically, making bridge node identity unpredictable.

> **Cognitive Map.** Latency acts as a survival constraint at the edge \\(\to\\) adversary ODA loop sets the hard deadline (\\(T_A \approx 800\\)ms) \\(\to\\) \\(T_O\\) decomposition reveals that only {% katex() %}T_{\text{coordinate}}{% end %} is architecture-controllable \\(\to\\) heavy-tail jamming distribution pushes p95 to \\(4\\times\\) the 450ms budget \\(\to\\) gossip achieves \\(23\\times\\) speedup over linear broadcast \\(\to\\) partition fragments the swarm, making bridge node placement the critical architecture decision.


---

## Central Coordination Failure Modes

Cloud architectures assume central coordinators exist and are reachable. Load balancers, service meshes, and orchestrators all depend on some node having global visibility and authority. Tactical edge architectures cannot make this assumption {{ cites(ref="1", refs="1, 2", title="Brewer (2000). Towards Robust Distributed Systems. Gilbert & Lynch (2002). Brewer's Conjecture and CAP") }}, and the math confirms it: for a per-node fan-out of 3, distributed coordination becomes cheaper than centralized once coordinator reachability drops below 67%, independent of fleet size.

Coordination fails in three modes:

<style>
#tbl_coordination_failure + table th:first-of-type { width: 22%; }
#tbl_coordination_failure + table th:nth-of-type(2) { width: 26%; }
#tbl_coordination_failure + table th:nth-of-type(3) { width: 26%; }
#tbl_coordination_failure + table th:nth-of-type(4) { width: 26%; }
</style>
<div id="tbl_coordination_failure"></div>

| Failure Mode | Cause | Detection Challenge | Required Response |
| :--- | :--- | :--- | :--- |
| **Coordinator Unreachable** | Partition between coordinator and nodes | Distinguish coordinator failure from network failure | Elect local coordinator or operate autonomously |
| **Coordinator Compromised** | Adversary has taken control | Coordinator issues plausible but malicious instructions | Byzantine fault tolerance, instruction verification |
| **Coordinator Overloaded** | Too many nodes requesting coordination | Increased latency indistinguishable from degraded connectivity | Load shedding, priority queuing, hierarchical delegation |

### Distributed Coordination Cost Analysis

Compare the cost of centralized versus distributed coordination for achieving consistent state across \\(n\\) nodes.

**Centralized coordination cost**:
- Each node sends state to coordinator: \\(n\\) messages
- Coordinator computes consistent state
- Coordinator broadcasts result: \\(n\\) messages
- Total: \\(2n\\) messages, {% katex() %}2 \cdot L_{\text{coord}}{% end %} latency

In contested environments the cost must account for reachability probability \\(p_r\\). If the coordinator is unreachable, nodes retry. Expected message cost:

{% katex(block=true) %}
E[\text{messages}]_{\text{central}} = \frac{2n}{p_r}
{% end %}

**Distributed coordination cost** (consensus protocols):
- All-to-all communication: \\(O(n^2)\\) messages for basic Paxos
- Optimized protocols (e.g., EPaxos): \\(O(n \cdot m)\\), where the per-node fan-out \\(m\\) grows with the failure tolerance \\(f\\)
- Not affected by single-point reachability

The **crossover condition** determines when distributed coordination becomes more efficient:

{% katex(block=true) %}
\frac{2n}{p_r} > n \cdot m \quad \Rightarrow \quad p_r < \frac{2}{m}
{% end %}

The crossover is independent of fleet size \\(n\\) and depends only on reachability and fan-out. For {% term(url="", def="Node that deviates arbitrarily from the protocol: it sends false data, drops messages, or colludes with other compromised nodes to corrupt shared state") %}Byzantine{% end %} fault tolerance of \\(f = 1\\) failure, the \\(3f+1\\) bound requires a replica group of at least 4 nodes, so each node exchanges state with the \\(m = 3f = 3\\) other members of its group, and the threshold is {% katex() %}p_{r} < 2/3 \approx 67\%{% end %}. Thus distributed coordination dominates when coordinator reachability falls below \\(2/3\\). The Byzantine group serves only as an example of a fan-out, since EPaxos itself tolerates crash faults only.

> For fan-out 3, the crossover point is 67% reachability, independent of how many nodes are in the fleet. A 12-vehicle {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} and a 127-sensor {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} both switch to distributed coordination at the same threshold. In contested environments where \\(p_r\\) ranges 0.3–0.5, the system is already far below the crossover. **Design for distributed coordination as primary mode, with centralized coordination as an optimization when high reachability is sustained.**

### Hysteresis-Based Coordination Mode Selection

Naive mode switching at the crossover point causes oscillation: reachability briefly exceeds threshold, system switches to centralized, latency increases during transition, reachability appears to drop, system switches back. This thrashing wastes resources and creates inconsistent behavior.

**Hysteresis** sets distinct thresholds for mode transitions:

{% katex(block=true) %}
\begin{aligned}
\text{Switch to CENTRALIZED:} \quad & p_r > \theta_{\text{up}} = \frac{2}{m} + \epsilon_h \\
\text{Switch to DISTRIBUTED:} \quad & p_r < \theta_{\text{down}} = \frac{2}{m} - \epsilon_h
\end{aligned}
{% end %}

where \\(\epsilon_h\\) is the hysteresis margin (typically 0.1–0.15). The system remains in its current mode when {% katex() %}\theta_{\text{down}} \leq p_r \leq \theta_{\text{up}}{% end %}.

> Without hysteresis, a system at the crossover point (\\(p_r \approx 0.67\\)) oscillates: reachability briefly exceeds the threshold, triggering a costly transition to centralized mode, which increases coordination latency, which makes reachability appear to drop, which triggers a switch back. With \\(\epsilon_h = 0.1\\), the system only switches to centralized at \\(p_r > 0.77\\) and only switches back to distributed at \\(p_r < 0.57\\), creating a 20-point wide stable band that absorbs transient fluctuations.

**Coordination mode selection**:

1. **Compute smoothed reachability**: {% katex() %}\bar{p}_r = \text{EWMA}(\text{history}, \alpha = 0.2){% end %}
2. **Detect adversarial gaming**: If variance >0.04, fall back to distributed (high variance suggests connectivity manipulation)
3. **Apply hysteresis** with stability requirement:

| Current Mode | Condition | Action |
|:-------------|:----------|:-------|
| CENTRALIZED | {% katex() %}\bar{p}_{r} < \theta_{\text{down}} {% end %} | Switch to DISTRIBUTED |
| DISTRIBUTED | {% katex() %}\bar{p}_{r} > \theta_{\text{up}} {% end %} AND stable for 30s | Switch to CENTRALIZED |
| Either | Otherwise | Maintain current mode |

The stability check prevents switching on transient connectivity spikes: centralized mode is only entered after sustained high reachability.

**Mode transition costs** must also be considered. The formula below decomposes total transition cost into three components: the cost of synchronizing state between nodes, the cost of electing a new leader, and the cost of recovering a consistent view after the mode switch.

{% katex(block=true) %}
C_{\text{transition}} = C_{\text{state\_sync}} + C_{\text{leadership\_election}} + C_{\text{consistency\_recovery}}
{% end %}

For {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}, {% katex() %}C_{\text{transition}} \approx 8{% end %} seconds of reduced capability. The algorithm only switches when expected benefit exceeds this cost over a planning horizon (typically 5 minutes).

> **Cognitive Map.** Three failure modes for central coordinators (unreachable, compromised, overloaded) \\(\to\\) cost analysis shows centralized has \\(2n/p_r\\) expected message cost \\(\to\\) crossover at \\(p_r < 2/m\\) is fleet-size independent \\(\to\\) for Byzantine tolerance of \\(f = 1\\) (fan-out \\(m = 3\\)), threshold is 67%, well above typical contested \\(p_r\\) \\(\to\\) design primary mode as distributed \\(\to\\) hysteresis prevents oscillation at the crossover point \\(\to\\) transition cost (8s for {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}) further penalizes frequent mode switching.


---

## Degraded Operation as Primary Design Mode

The inversion thesis implies that architects should optimize explicitly for the partition case as a primary condition. When more than half of operating time is spent in Intermittent or Denied regimes, "degraded" is the primary operating mode and "connected" is the bonus state. The formal design objective follows: find the architecture policy \\(\pi\\) that maximizes expected {% term(url="#term-capability-level", def="Five-tier capability hierarchy from partition survival at the base tier to cloud-equivalent operation at the top tier") %}capability level{% end %} {% katex() %}\mathcal{L}(t){% end %} conditioned on the system being in the Denied regime, subject to maintaining at least basic-mission capability {% katex() %}\mathcal{L}_1{% end %}.

{% katex(block=true) %}
\max_{\pi} \mathbb{E}[\mathcal{L}(t) \mid \Xi(t) = \mathcal{N}] \quad \text{subject to} \quad \mathcal{L} \geq \mathcal{L}_1
{% end %}

> The objective goes beyond designing for failure and treats the Denied regime as a primary mode. {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} spends 43% of its operating time Intermittent or Denied, just under half of its time, and 21% in Denied alone. That share is large enough that the Denied regime must be optimized on its own terms. The objective maximizes what the node can do when disconnected, and graceful degradation is only the floor.

<span id="term-capability-level"></span>
### Capability Hierarchy Framework

Define {% term(url="#term-capability-level", def="Five-tier capability hierarchy from partition survival at the base tier to cloud-equivalent operation at the top tier") %}capability level{% end %}s from basic survival to full integration:

<style>
#tbl_capability_levels + table th:first-of-type { width: 10%; }
#tbl_capability_levels + table th:nth-of-type(2) { width: 22%; }
#tbl_capability_levels + table th:nth-of-type(3) { width: 28%; }
#tbl_capability_levels + table th:nth-of-type(4) { width: 18%; }
#tbl_capability_levels + table th:nth-of-type(5) { width: 22%; }
</style>
<div class="illustrative">

<div id="tbl_capability_levels"></div>

| Level | Name | Description | Threshold \\(\theta_i\\) | Marginal Value \\(\Delta V_i\\) |
| :--- | :--- | :--- | :--- | :--- |
| L0 | Survival | Avoid collision, maintain safe state | 0.0 | 1.0 (baseline) |
| L1 | Basic Mission | Continue patrol, maintain formation | 0.0 | 2.5 |
| L2 | Local Coordination | Synchronized maneuver within cluster | 0.3 | 4.0 |
| L3 | Fleet Coordination | Cross-cluster task allocation | 0.8 | 6.0 |
| L4 | Full Integration | Real-time coordination, full sensor streaming | 0.9 | 8.0 |

</div>

*Unit definition*: \\(\Delta V_i\\) values are dimensionless mission utility scores, normalized so that maximum full-integration performance = 21.5 points. For {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %}, each level's \\(\Delta V_i\\) follows an illustrative calibration: {% katex() %}P(\text{mission success} \mid \text{level achieved}) \times \text{expected coverage fraction} \times 10{% end %}. The coverage scores run from 0 at L0 to 8.0 at L4 and reflect the {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} mission structure. L0 alone provides no operational coverage, so the table's \\(\Delta V_0 = 1.0\\) is a survival credit, and L4 enables real-time cross-cluster coordination that saturates the coverage function. {% term(url="#scenario-autohauler", def="34 autonomous haul trucks in an open-pit copper mine with RF shadows and tunnel blackouts of 2 to 15 min. Collision avoidance runs on each truck") %}AUTOHAULER{% end %} uses its own scale (table below), where L3 pit optimization carries 4.5 of a 16.0 maximum because hauling throughput depends heavily on pit-level task allocation. These values are scenario-specific inputs, and no constant carries across systems.

> **Read this table as a design contract.** Each level's threshold \\(\theta_i\\) is a requirement, the minimum connectivity fraction at which that capability must become reliably available. Each \\(\Delta V_i\\) quantifies the marginal mission value gained by achieving that level. The entire column is an architecture budget: the architect decides which capabilities to invest in for which connectivity thresholds.

Each level requires minimum connectivity \\(\theta_i\\) and contributes marginal value \\(\Delta V_i\\). Total capability is the sum of achieved levels: a system at L3 achieves {% katex() %}\Delta V_0 + \Delta V_1 + \Delta V_2 + \Delta V_3 = 13.5{% end %} out of maximum 21.5.

**Capability level evaluation** (continuous, per-node):

1. **Measure**: Estimate \\(C(t)\\) via EWMA: {% katex() %}\hat{C}(t) = 0.3 \cdot C_{\text{observed}} + 0.7 \cdot \hat{C}(t-1){% end %}

   (The gain \\(\alpha = 0.3\\) is a working value. The optimal {% katex() %}\alpha = 1 - e^{-\nu_{\min} \cdot \Delta t}{% end %}, where {% katex() %}\nu_{\min}{% end %} is the fastest connectivity transition rate worth tracking and \\(\Delta t\\) is the measurement interval. At \\(\Delta t = 1\\)s and {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %}'s assumed transition rate of ~0.35 transitions/min \\(\approx 0.006\\)/s: {% katex() %}\alpha = 1 - e^{-0.006} \approx 0.006{% end %}, which means very slow adaptation. At 0.35 transitions/s: \\(\alpha \approx 0.30\\). The value 0.3 is calibrated to a system that transitions regimes roughly once every 3 seconds, and slower-changing environments should use smaller \\(\alpha\\).)

2. **Determine level**: Find highest \\(L_i\\) where {% katex() %}\hat{C}(t) \geq \theta_i{% end %}
3. **Check peer consensus**: For L2+, verify that peers report the same capability, and downgrade on a mismatch
4. **Apply hysteresis**: Maintain level unless threshold crossed for {% katex() %}T_{\text{stable}} = 10{% end %}s
5. **Execute**: Activate selected level's behaviors, deactivate higher levels

### Hardened Hierarchy: Dependency Isolation

The capability table above lists five levels. A critical implementation constraint governs
the relationship between them: no level may depend on any level above it at runtime. Without
this constraint, an L4 model-update service that L0 boot logic imports creates a circular
failure: when the autonomic stack degrades, it may take L0 survival with it.

<span id="def-18"></span>
**Definition 18** (Dependency Isolation Requirement). *A capability stack satisfies the
{% term(url="#def-18", def="Structural constraint requiring that each capability level's runtime dependencies are confined to equal or lower levels. The base level has zero dependencies on any higher level") %}dependency isolation requirement{% end %} if the runtime dependency set of each
level is confined to equal or lower levels:*

{% katex(block=true) %}
\forall\, i \in \{0,1,2,3,4\}:\quad \mathrm{deps}(L_i) \subseteq \bigcup_{j \leq i} L_j
{% end %}

*The L0 constraint is the binding one:*

{% katex(block=true) %}
\mathrm{deps}(L_0) \cap \bigcup_{i \geq 1} L_i = \emptyset
{% end %}

*Operationally, L0 code must:*
- *Be compiled as an independent firmware image with no shared-library dependencies on L1-L4*
- *Use only C or Rust: no garbage collector, no managed runtime, no dynamic dispatch into upper layers*
- *Pass a static symbol-dependency graph check: zero upward references*
- *Fit entirely in on-chip SRAM: no swap, no dynamic allocation requiring heap from upper layers*

<span id="prop-8"></span>
**Hardened hierarchy fail-down.** If a system satisfies Definition 18,
then failure of level \\(L_i\\) cannot cause failure of any level \\(L_j\\) with \\(j < i\\). The statement holds by construction, because Definition 18 removes every upward dependency. A crashed L3 analytics service cannot take down {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}'s L0 survival heartbeat, as long as every lower level has zero upward symbol dependencies, verified statically at link time:

{% katex(block=true) %}
\mathrm{failure}(L_i) \;\Rightarrow\; \forall\, j < i : L_j \text{ remains operational}
{% end %}

The reasoning is direct. By {% term(url="#def-18", def="Dependency Isolation Requirement: each capability level may depend only on equal or lower levels, so a failure cannot propagate down to lower levels") %}Definition 18{% end %}, every component at level \\(j < i\\) satisfies
{% katex() %}\mathrm{deps}(L_j) \subseteq \bigcup_{k \leq j} L_k{% end %}. Since \\(j < i\\),
{% katex() %}L_i \notin \mathrm{deps}(L_j){% end %}. Failure of \\(L_i\\) therefore creates no failed
dependency in \\(L_j\\). By induction over all \\(j < i\\), the entire stack below \\(L_i\\)
remains operational.

**Illustrative failure case.** In a hypothetical {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} build, L3 fleet analytics were built before L0 survival was validated, which violates {% term(url="#def-18", def="Dependency Isolation Requirement: each capability level may depend only on equal or lower levels, so a failure cannot propagate down to lower levels") %}Definition 18{% end %}. The
analytics service imported the health-monitoring framework (L1+), which in turn depended on
dynamic memory allocation not present in the bare-metal boot environment. When the stack
degraded, L0 could not re-initialize because its required allocator was in a crashed L1 process.
{% term(url="#def-18", def="Dependency Isolation Requirement: each capability level may depend only on equal or lower levels, so a failure cannot propagate down to lower levels") %}Definition 18{% end %}, verified statically before deployment, would have caught this at link time.

> L0 must boot and run on a bare microcontroller with no network, no allocator, and no runtime from upper layers. If a crashed L4 analytics service can prevent L0 from restarting, the survival layer fails at the one job it exists for. The dependency isolation requirement converts a design principle into a statically checkable property: zero upward symbol references at link time.

**Multi-failure note**: When power degradation (L0), connectivity partition ({% katex() %}\Xi = \mathcal{N}{% end %}), and clock drift coincide simultaneously, {% term(url="#prop-8", def="Hardened hierarchy fail-down: under dependency isolation, failure of a capability level cannot cause failure of any lower level") %}fail-down guarantee{% end %} applies in sequence: a hardware veto fires first and freezes all actuator commands, and the MAPE-K loop then operates in read-only diagnostic mode until power recovers above L1 threshold.

The fail-down guarantee requires static verification of dependency isolation at link time. If any L0 component uses dynamic dispatch (function pointers resolved at runtime, vtables, or plugin interfaces) the static symbol-dependency graph cannot confirm the absence of upward references, and the fail-down guarantee is unverifiable regardless of whether the code actually contains an upward dependency.

### Expected Capability Under Contested Connectivity

The expected capability under the stationary connectivity distribution takes the form:

{% katex(block=true) %}
E[\text{Capability}] = \sum_{i=0}^{n} P(C(t) \geq \theta_i) \cdot \Delta V_i
{% end %}

Expected capability combines the connectivity distribution \\(\pi\\) (environment-determined) with the capability thresholds \\(\theta_i\\) (design-determined) through the threshold probabilities. The architect controls \\(\theta_i\\) but not \\(\pi\\).

For {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %}'s stationary distribution \\(\pi = (0.32, 0.25, 0.22, 0.21)\\) *(illustrative value)*, expected capability follows from mapping states to connectivity thresholds. Connected (F) is counted above all thresholds, Degraded (D) exceeds \\(\theta_2 = 0.3\\) *(illustrative value)* but not \\(\theta_3 = 0.8\\) *(illustrative value)*, and Intermittent (I) and Denied (N) exceed only \\(\theta_0 = 0\\). The Connected regime starts at \\(C = 0.8\\), below \\(\theta_4 = 0.9\\), so counting all of it toward L4 makes the result an upper bound:

{% katex(block=true) %}
\begin{aligned}
E[\text{Capability}] &= 1.0 \cdot (1.0 + 2.5) + (\pi_F + \pi_D) \cdot 4.0 + \pi_F \cdot 6.0 + \pi_F \cdot 8.0 \\
&= 3.5 + 0.57 \cdot 4.0 + 0.32 \cdot 6.0 + 0.32 \cdot 8.0 \\
&= 3.5 + 2.28 + 1.92 + 2.56 = 10.26
\end{aligned}
{% end %}

> **What 48% means operationally.** {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} achieves L4 (full integration) only 32% *(illustrative value)* of the time, when in the Connected regime. L2 is available 57% *(illustrative value)* of the time (Connected + Degraded). L0 and L1 are always available. The capability gap is the mathematical consequence of a contested environment. The architect's job is to maximize mission effectiveness within that gap, which no design can eliminate.

**Commercial System Capability Hierarchies** (domain-specific instantiation of framework):

<div class="illustrative">

| System | Level | Capability | \\(\theta_i\\) | \\(\Delta V_i\\) |
| :--- | :--- | :--- | :--- | :--- |
| AUTOHAULER | L0-L1 | Collision avoidance, route following | 0.0 | 2.8 |
| | L2 | Segment coordination | 0.3 | 3.2 |
| | L3 | Pit optimization | 0.5 | 4.5 |
| | L4 | Fleet optimization | 0.8 | 5.5 |
| GRIDEDGE | L0-L1 | Local protection, feeder isolation | 0.0 | 3.2 |
| | L2 | Adjacent coordination | 0.25 | 3.8 |
| | L3 | Substation optimization | 0.5 | 4.2 |
| | L4 | System coordination | 0.85 | 5.0 |

</div>

**Expected capability** (applying the framework):
- {% term(url="#scenario-autohauler", def="34 autonomous haul trucks in an open-pit copper mine with RF shadows and tunnel blackouts of 2 to 15 min. Collision avoidance runs on each truck") %}AUTOHAULER{% end %}: \\(\pi = (0.42, 0.28, 0.17, 0.13)\\) yields {% katex() %}E[\text{Cap}] = 10.5{% end %} (**66%** of max 16.0)
- {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %}: \\(\pi = (0.46, 0.19, 0.16, 0.19)\\) yields {% katex() %}E[\text{Cap}] = 10.70{% end %} (**66%** of max 16.2)

Critical insight: L0-L1 capabilities require \\(\theta = 0\\): safety functions operate at zero connectivity because the local controllers (the trucks in AUTOHAULER, the feeder controllers in GRIDEDGE) have complete local authority.

**Capability variance**: \\(\sigma \approx 7.9\\) for {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} (\\(\pm 37\\%\\) of maximum capability) drives the graceful degradation requirement.

### Threshold Optimization Problem

The \\(\theta_i\\) thresholds are design variables, not fixed constants. The optimization problem balances capability against implementation cost:

{% katex(block=true) %}
\max_{\theta \in \Theta} \quad E_\pi\left[\sum_i \mathbf{1}_{C \geq \theta_i} \cdot V_i\right] - \sum_i c_i(\theta_i)
{% end %}

where \\(c_i(\theta_i)\\) captures the cost of achieving {% term(url="#term-capability-level", def="Five-tier capability hierarchy from partition survival at the base tier to cloud-equivalent operation at the top tier") %}capability level{% end %} \\(i\\) at connectivity threshold \\(\theta_i\\). Lower thresholds require more aggressive error correction protocols, weaker consistency guarantees, and more complex failure handling logic.

> Lowering \\(\theta_i\\) means the system attempts to provide that capability at lower connectivity, which requires more aggressive protocols, weaker consistency, and more complex failure handling. Each point of threshold reduction has an implementation cost. The optimization finds the thresholds where marginal capability gain (from the connectivity CDF) outweighs implementation cost. Place thresholds in the CDF's flat regions, where small threshold changes produce small probability changes, to get the most mission value per unit of implementation effort.

The cost function \\(c_i\\) is typically convex and increasing as {% katex() %}\theta_i \rightarrow 0{% end %}, reflecting the exponentially increasing difficulty of maintaining coordination at lower connectivity levels.

Optimal threshold placement depends on the connectivity CDF derivative. Place thresholds where \\(dF_C/d\theta\\) is small, in the distribution tails where small threshold changes cause small probability changes.

**{% term(url="", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters, so the system at day 30 outperforms the system at day 1") %}Anti-fragility{% end %} through threshold learning**: A system that learns to lower its thresholds under degraded connectivity becomes *more capable* under stress. Adapting \\(\theta_i\\) based on operational experience can yield capability gains, a manifestation of positive {% term(url="", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters, so the system at day 30 outperforms the system at day 1") %}anti-fragility{% end %} expressed as a *performance improvement ratio after stress exposure*.

> **Cognitive Map.** Partition is the primary mode \\(\to\\) capability hierarchy from L0 to L4 defines what's achievable at each connectivity threshold \\(\to\\) dependency isolation requirement ({% term(url="#def-18", def="Dependency Isolation Requirement: each capability level may depend only on equal or lower levels, so a failure cannot propagate down to lower levels") %}Definition 18{% end %}) guarantees lower levels survive upper-level failures and is statically verifiable \\(\to\\) expected capability formula combines environment (connectivity distribution) with design choices (thresholds) \\(\to\\) {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} achieves at most 48% of theoretical max, and the gap is the environment's cost \\(\to\\) threshold optimization balances capability gain against implementation cost \\(\to\\) anti-fragile systems lower thresholds through operational learning, improving under stress.


---

## The Edge Constraint Sequence

Which architectural problems do you solve first? Dependency structure forces the order, and taste plays no part. A team that builds fleet-wide coordination before individual node survival has inverted the sequence. When the stack degrades, nothing survives.

### Proposed Sequence for Edge Architecture

The diagram follows the dependency structure of edge capabilities. Each node is a prerequisite for the next, and the dashed annotations give the diagnostic question that verifies each level is satisfied before proceeding.

{% mermaid() %}
graph TD
    A["1\. Survival Under Partition"] --> B["2\. Local Cluster Coherence"]
    B --> C["3\. Fleet-Wide Consistency"]
    C --> D["4\. Optimized Connected Operation"]

    A -.- A1["Can each node operate independently?"]
    B -.- B1["Can nearby nodes coordinate?"]
    C -.- C1["Can partitioned groups reconcile?"]
    D -.- D1["Can we exploit full connectivity?"]

    style A fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style B fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style C fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style D fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style A1 fill:#ffffff,stroke:#1f2937,stroke-width:1px,stroke-dasharray: 5 5
    style B1 fill:#ffffff,stroke:#1f2937,stroke-width:1px,stroke-dasharray: 5 5
    style C1 fill:#ffffff,stroke:#1f2937,stroke-width:1px,stroke-dasharray: 5 5
    style D1 fill:#ffffff,stroke:#1f2937,stroke-width:1px,stroke-dasharray: 5 5
{% end %}

**Priority 1: Survival Under Partition**
Every node must be capable of safe, autonomous operation when completely disconnected. This is the foundation on which all other capabilities build. If a {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} drone cannot avoid collision, maintain safe altitude, and preserve itself when alone, no amount of coordination capability matters.

**Priority 2: Local Cluster Coherence**
When nodes can communicate with neighbors but not the broader fleet, they should be able to coordinate local actions. {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} vehicles in line-of-sight should synchronize movement even if the convoy commander is unreachable.

**Priority 3: Fleet-Wide Eventual Consistency**
When partitions heal, the system must reconcile divergent state. Actions taken by isolated clusters must be merged into a coherent fleet state. This is technically challenging but not survival-critical, because the fleet operated safely while partitioned.

**Priority 4: Optimized Connected Operation**
Only after the foundation is solid should the design optimize for the connected case. Centralized algorithms, global optimization, and real-time streaming enhance capability but depend on connectivity that may not exist.

### Mathematical Justification

Define the dependency graph \\(G = (V, E)\\) where {% katex() %}V = \{\text{capabilities}\}{% end %} and directed edge \\((A, B) \in E\\) means A is prerequisite for B.

The constraint sequence is a topological sort of \\(G\\), weighted by priority:

{% katex(block=true) %}
\text{Priority}(c) = P(c \text{ is binding constraint}) \cdot \text{Cost}(c \text{ violation})
{% end %}

- {% katex() %}P(c \text{ is binding}){% end %}: How often is this capability the limiting factor?
- {% katex() %}\text{Cost}(c \text{ violation}){% end %}: What happens if this capability fails?

For survival under partition:
- {% katex() %}P(\text{binding}) = \pi_N = 0.21{% end %} (from {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} stationary distribution)
- {% katex() %}\text{Cost}(\text{violation}) = \infty{% end %} (loss of platform)

{% katex(block=true) %}
\text{Priority}(\text{survival}) = 0.21 \cdot \infty = \infty
{% end %}

Survival is infinitely prioritized: solve it first regardless of frequency.

> Infinite priority is the literal mathematical statement that no finite capability benefit justifies deferring survival. A 10% improvement in fleet coordination efficiency does not compensate for a 0.001% probability of platform loss. Solve survival first, unconditionally.

For optimized connected operation, the binding probability is low and the cost is finite, yielding a modest priority score that confirms this problem should be addressed last:
- {% katex() %}P(\text{binding}) = P(C(t) > 0.9) \approx 0.14{% end %} *(illustrative value)*
- {% katex() %}\text{Cost}(\text{violation}) = \Delta V_4 = 8.0{% end %} (capability reduction, not failure)

{% katex(block=true) %}
\text{Priority}(\text{optimization}) = 0.14 \cdot 8.0 = 1.12
{% end %}

Finite and modest. Solve after higher priorities are addressed.

### Constraint Sequence Validation

**Constraint sequence validation checks**:

1. **Survival independence**: Disable all network interfaces on a single node and verify safe operation for \\(10\times\\) typical partition duration
2. **Cluster degradation**: Partition the fleet into isolated clusters, and each cluster must maintain coordinated operation at L2
3. **Reconvergence correctness**: Restore connectivity, and divergent state must merge with no lost updates or conflicts
4. **Connected enhancement**: With full connectivity, centralized optimizations activate and exceed cluster-only performance

---

## The Limits of Abstraction

Every model in this framework is an approximation. The {% term(url="#def-12", def="Continuous-time stochastic model of how a node moves between connectivity regimes. Its steady-state probabilities, estimated from telemetry, predict partition exposure and architecture requirements") %}Markov{% end %} connectivity model, the threshold optimization, and the queueing analysis are all useful precisely because they make assumptions. Recognizing when those assumptions break is part of the architect's core discipline.

### Model Validation Methodology

Before trusting model predictions, the system must continuously validate that model assumptions hold. The **Model Health Score** \\(H_M \in [0,1]\\) aggregates validation checks:

{% katex(block=true) %}
H_M = \frac{1}{4}\left( H_{\text{Markov}} + H_{\text{stationary}} + H_{\text{independence}} + H_{\text{coverage}} \right)
{% end %}

> A model health score below 0.5 means the connectivity model's predictions should be treated as advisory only. A {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} drone acting on a 0.3-score model is flying on a compass with a known deviation it has not corrected for: good enough for rough orientation, useless for precision maneuvering.

> Each component tests a different model assumption. {% katex() %}H_{\text{Markov}}{% end %} tests whether history still doesn't matter. {% katex() %}H_{\text{stationary}}{% end %} tests whether the environment is still the same. {% katex() %}H_{\text{independence}}{% end %} tests whether failures are still uncorrelated. {% katex() %}H_{\text{coverage}}{% end %} tests whether rare states are still being observed. When any component drops below threshold, the model's predictions in that dimension are unreliable. The system then falls back to conservative modes and stops trusting stale estimates.

**Markovianity test** ({% katex() %}H_{\text{Markov}}{% end %}): The future should depend only on present state. Compute the partial correlation of transition indicators two steps apart, given the intermediate state:

{% katex(block=true) %}
H_{\text{Markov}} = 1 - \left| \text{Corr}(X_t, X_{t-2} \mid X_{t-1}) \right|
{% end %}

If {% katex() %}H_{\text{Markov}} < 0.7{% end %}, history matters, so consider Hidden Markov or semi-{% term(url="#def-12", def="Continuous-time stochastic model of how a node moves between connectivity regimes. Its steady-state probabilities, estimated from telemetry, predict partition exposure and architecture requirements") %}Markov model{% end %}s.

**Stationarity test** ({% katex() %}H_{\text{stationary}}{% end %}): Transition rates should be stable over time. Apply Kolmogorov-Smirnov test between early and late observation windows:

{% katex(block=true) %}
H_{\text{stationary}} = 1 - D_{KS}(\hat{Q}_{\text{early}}, \hat{Q}_{\text{late}})
{% end %}

If {% katex() %}H_{\text{stationary}} < 0.6{% end %}, rates are drifting, so trigger model retraining or adversarial investigation.

**Independence test** ({% katex() %}H_{\text{independence}}{% end %}): Different nodes' transitions should be independent (or model correlation explicitly). Compute pairwise correlation of transition times:

{% katex(block=true) %}
H_{\text{independence}} = 1 - \max_{i \neq j} \left| \text{Corr}(T^{(i)}, T^{(j)}) \right|
{% end %}

If {% katex() %}H_{\text{independence}} < 0.5{% end %}, transitions are correlated, most likely by coordinated jamming affecting multiple nodes.

**Coverage test** ({% katex() %}H_{\text{coverage}}{% end %}): Observations should span the state space. Track time since last visit to each state:

{% katex(block=true) %}
H_{\text{coverage}} = \min_i \left( 1 - e^{-\nu_{\text{visit}} \cdot t_{\text{since\_visit}}(i)} \right)
{% end %}

If {% katex() %}H_{\text{coverage}} < 0.4{% end %}, rare states are under-observed, and confidence intervals on those transition rates are unreliable.

**Operational guidance** when \\(H_M < 0.5\\) (model unreliable):
- Widen confidence intervals by factor \\(1/(2H_M)\\)
- Increase validation check frequency
- Fall back to conservative operating modes
- Alert operators to model degradation

### When Models Fail

**Adversarial adaptation**: The Markov connectivity model assumes transition rates are stationary. An adaptive adversary changes rates in response to the system's behavior, which turns the stochastic process into a game.

**Novel environments**: The optimization for {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} power allocation assumed known channel characteristics. Deploy {% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} in a new RF environment with different propagation, and the optimized allocation may be catastrophically wrong.

**Emergent interactions**: The queueing model for {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} coordination analyzed message propagation in isolation. Real systems have interactions: high message load increases power consumption, which triggers power-saving modes, which reduce message transmission rates, which increases coordination latency beyond model predictions.

**Black swan events**: Capability hierarchies assign finite costs to failures. Some failures (complete fleet loss, mission compromise, cascading system destruction) have costs that no model adequately captures.

**Illustrative failure scenarios**, constructed to show model boundary violations:

1. *{% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} model failure*: Suppose transition rates estimated during summer operations prove wrong in winter. Ice-induced link failures occur \\(4\times\\) more often than modeled, and the healing time constants double. The fleet then operates in L1 (basic mission) for 6 hours against the designed 45 minutes before parameters can be retuned.

2. *{% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} coordination collapse*: Suppose a firmware bug causes {% term(url="", def="Epidemic dissemination protocol where each node contacts random neighbors to propagate state. It converges in logarithmically many rounds") %}gossip{% end %} messages to include stale timestamps. The staleness-confidence model interprets all peer data as unreliable, so each drone operates in isolation. Fleet coherence drops to zero despite 80% actual connectivity.

3. *{% term(url="#scenario-outpost", def="127-sensor perimeter mesh at a forward base under sustained jamming and denied external links. Threat detection runs locally") %}OUTPOST{% end %} cascade*: Suppose solar panel degradation follows an exponential curve after year 2, steeper than the linear one the model assumes. The power-aware scheduling model underestimates the nighttime power deficit by 40%, causing sensor brownouts that corrupt the anomaly detection baseline. The baseline then flags normal readings as anomalies, which triggers unnecessary alerts, which deplete batteries further.

Each scenario is a model boundary violation that operational testing should catch.

### The Engineering Judgment Protocol

When models reach their limits, the edge architect falls back to first principles:

1. **What is the worst case?** Set aside the expected and the likely case and take the worst case. What happens if every assumption fails simultaneously?

2. **Is the worst case survivable?** If not, redesign until it is. No optimization justifies catastrophic risk.

3. **What would falsify the model?** Identify the observations that would indicate model assumptions have been violated. Build monitoring for those observations.

4. **What is the recovery path?** When the model fails, as it eventually will, how does the system recover? Fallback behaviors, degradation paths, human intervention triggers.

5. **What did the failure teach?** Every model failure is data for the next model. The {% term(url="", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters") %}anti-fragile{% end %} system improves its models from operational stress.

> **Cognitive Map.** Dependency structure forces a build order: survival first, cluster coherence second, fleet consistency third, connected optimization last \\(\to\\) priority formula confirms this mathematically (survival has infinite priority) \\(\to\\) model health score monitors four model assumptions in parallel \\(\to\\) adversarial adaptation, novel environments, emergent interactions, and black swans are the four failure modes that break each assumption \\(\to\\) engineering judgment protocol provides the fallback when models reach their limits.


---

## Comparative Analysis: Edge vs. State-of-the-Art Frameworks

How do the principles developed here compare with established frameworks in edge and distributed systems?

<style>
#tbl_framework_comparison + table th:first-of-type { width: 20%; }
#tbl_framework_comparison + table th:nth-of-type(2) { width: 20%; }
#tbl_framework_comparison + table th:nth-of-type(3) { width: 20%; }
#tbl_framework_comparison + table th:nth-of-type(4) { width: 20%; }
#tbl_framework_comparison + table th:nth-of-type(5) { width: 20%; }
</style>
<div id="tbl_framework_comparison"></div>

| Framework | Partition Assumption | Decision Model | Coordination | Adversarial Handling |
| :--- | :--- | :--- | :--- | :--- |
| **Cloud-Native (K8s)** | Transient, recoverable | Central orchestrator | Service mesh | None (trusted network) |
| **DTN (RFC 4838)** {{ cites(ref="3", refs="3, 11", title="Fall (2003). A Delay-Tolerant Network Architecture. Cerf et al. (2007). Delay-Tolerant Networking Architecture (RFC 4838)") }}| Expected, store-forward | Per-hop decisions | Opportunistic contacts | Integrity checks |
| **MANET Protocols** | Dynamic topology | Distributed routing | Local broadcast | Limited (DoS resilience) |
| **This Framework** | Default state | Hierarchical autonomy | Capability-adaptive | Byzantine + adversarial {{ cite(ref="12", title="Avizienis et al. (2004). Taxonomy of Dependable and Secure Computing") }} |

> **How to use this table.** The comparison shows where each framework's design assumptions diverge. Cloud-Native (Kubernetes) excels when partition is transient and the network is trusted, the exact opposite of contested edge conditions. DTN handles store-and-forward but has no concept of capability levels or adversarial handling. MANET handles dynamic topology but lacks the authority delegation model. This framework occupies the intersection of contested partition, Byzantine tolerance, and graded capability, a quadrant the other three don't address.

**Key differentiators**:

1. **Capability hierarchy**: Unlike DTN's flat store-forward or MANET's routing-focused approach, this framework defines explicit {% term(url="#term-capability-level", def="Five-tier capability hierarchy from partition survival at the base tier to cloud-equivalent operation at the top tier") %}capability level{% end %}s tied to {% term(url="#def-6", def="Classification of operating mode: Connected, Degraded, Intermittent, or Denied") %}connectivity regimes{% end %}. This enables graceful degradation with quantified trade-offs.

2. **Adversarial modeling**: Most edge frameworks assume benign failures. This framework pairs its {% term(url="#def-12", def="Continuous-time stochastic model of how a node moves between connectivity regimes. Its steady-state probabilities, estimated from telemetry, predict partition exposure and architecture requirements") %}Markov model{% end %} with adaptation detection, which flags when an adaptive adversary has invalidated the stationary rates, a check essential for contested environments.

3. **Decision authority distribution**: Cloud-native assumes central authority with delegation on failure. MANET assumes peer equality. The hierarchical tier model here provides structured authority with bounded autonomy at each level.

4. **Reconvergence focus**: DTN optimizes for eventual delivery, and MANET optimizes for route discovery. This framework optimizes for *coherent state merge* after partition, ensuring that actions taken in isolation produce consistent combined outcomes.

---

## Self-Diagnosis: Is Your System Truly Edge?

Before applying edge architecture patterns, run this five-test diagnostic. Applying partition-first design to a system that doesn't need it adds coordination overhead, state management complexity, and Byzantine fault tolerance code with zero benefit. The diagnostic protects against over-engineering as much as under-engineering.

<style>
#tbl_edge_diagnosis + table th:first-of-type { width: 25%; }
#tbl_edge_diagnosis + table th:nth-of-type(2) { width: 35%; }
#tbl_edge_diagnosis + table th:nth-of-type(3) { width: 40%; }
</style>
<div id="tbl_edge_diagnosis"></div>

| Test | Edge System (PASS) | Distributed Cloud (FAIL) |
| :--- | :--- | :--- |
| **Partition frequency** | >10% of operating time disconnected | <1% disconnection, always eventually reachable |
| **Decision authority** | Must make irrevocable decisions locally | Can always defer to central authority |
| **Adversarial environment** | Active attempts to disrupt/deceive | Failures are accidental, not malicious |
| **Human escalation** | Operators may be unreachable for hours/days | Operators always reachable within minutes |
| **State reconciliation** | Complex merge of divergent actions | Simple last-writer-wins or conflict-free |

**Decision Rule**: If your system passes \\(\geq 3\\) of these tests, edge architecture patterns apply. If you pass \\(\leq 2\\), standard distributed systems patterns may suffice.

The distinction matters because edge patterns carry costs: increased local storage and compute for autonomous operation, complex reconciliation logic for partition recovery, {% term(url="", def="Node that deviates arbitrarily from the protocol: it sends false data, drops messages, or colludes with other compromised nodes to corrupt shared state") %}Byzantine{% end %} fault tolerance for adversarial resilience, and reduced optimization efficiency from distributed coordination.

These costs are justified only when the operating environment demands them. A retail IoT deployment with reliable cellular connectivity does not need {% term(url="", def="Node that deviates arbitrarily from the protocol: it sends false data, drops messages, or colludes with other compromised nodes to corrupt shared state") %}Byzantine{% end %} fault tolerance. A tactical drone swarm operating under jamming does.

---

## Model Scope and Failure Envelope

Each mechanism has bounded validity. When assumptions fail, so does the mechanism.

### Markov Connectivity Model

**Validity Domain**: The {% term(url="#def-12", def="Continuous-time stochastic model of how a node moves between connectivity regimes. Its steady-state probabilities, estimated from telemetry, predict partition exposure and architecture requirements") %}Markov model{% end %} applies to a deployment \\(S\\) only when all four conditions listed below hold simultaneously, and violation of any one makes the model's predictions unreliable.

{% katex(block=true) %}
\mathcal{D}_{\text{Markov}} = \{S \mid A_1 \land A_2 \land A_3 \land A_4\}
{% end %}

> The four conditions must all hold simultaneously. A contested environment where rates are stationary on average (A1 holds) but where the adversary causes correlated failures (A3 fails) still invalidates the model. Validity is a conjunction, so one violated assumption is enough to make predictions unreliable.

where:
- \\(A_1\\): Transition rates are approximately stationary over mission duration {% katex() %}T_{\text{mission}}{% end %}.
- \\(A_2\\): Connectivity states are distinguishable by measurement (thresholds {% katex() %}\theta_I, \theta_D, \theta_F{% end %} separate regimes).
- \\(A_3\\): Transitions are approximately memoryless (future state depends on current state alone).
- \\(A_4\\): Generator matrix \\(Q\\) is estimable from observation data with sufficient samples (\\(N > 100\\) transitions per rate).

**Failure Envelope**: The table below maps each assumption to the specific failure mode that results when it is violated, and provides the detection signal and recommended mitigation.

| Assumption Violation | Failure Mode | Detection | Mitigation |
| :--- | :--- | :--- | :--- |
| Non-stationary adversary | Transition rates drift and predictions degrade | CUSUM on rate estimates | Windowed estimation, pessimistic bounds |
| Correlated jamming | State dependencies violate memoryless | Lagged correlation > 0.3 | Semi-Markov extension |
| State indistinguishability | Misclassification and wrong policy | Confusion matrix analysis | Wider threshold margins |
| Sparse observations | High variance estimates | Confidence intervals | Bayesian priors, conservative defaults |

**Counter-scenario**: A sophisticated adversary observes {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} movement patterns and varies jamming to maximize disruption. Transition rates become time-dependent and correlated with {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} actions. The {% term(url="#def-12", def="Continuous-time stochastic model of how a node moves between connectivity regimes. Its steady-state probabilities, estimated from telemetry, predict partition exposure and architecture requirements") %}Markov model{% end %}'s predictions diverge from reality. Detection: correlation between {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} actions and subsequent transitions exceeds 0.4. Response: switch to pessimistic bounds, increase randomization.

### Capability Hierarchy ({% katex() %}\mathcal{L}_0{% end %}-{% katex() %}\mathcal{L}_4{% end %})

**Validity Domain**: The graded-degradation capability hierarchy applies to deployment \\(S\\) when three structural conditions hold. If any is violated, the hierarchy collapses and graceful degradation does not occur.

{% katex(block=true) %}
\mathcal{D}_{\text{hierarchy}} = \{S \mid B_1 \land B_2 \land B_3\}
{% end %}

where:
- \\(B_1\\): Capabilities are separable (can measure and control independently).
- \\(B_2\\): Degradation is approximately monotonic (losing {% katex() %}\mathcal{L}_k{% end %} leaves {% katex() %}\mathcal{L}_{k-1}{% end %} available, so performance falls level by level).
- \\(B_3\\): Resource allocation is divisible (can shed capabilities incrementally).

**Failure Envelope**: The table below maps each assumption to the failure mode and recommended mitigation.

| Assumption Violation | Failure Mode | Detection | Mitigation |
| :--- | :--- | :--- | :--- |
| Capability coupling | Cannot shed one without losing another | Dependency analysis shows cycles | Redesign interfaces or accept coupled shedding |
| Non-monotonic degradation | Intermediate states worse than extremes | Bimodal performance distribution | Skip intermediate levels |
| Indivisible resources | All-or-nothing transitions | Resource granularity > capability granularity | Pre-allocate at boundaries |

**Counter-scenario**: A system where coordination ({% katex() %}\mathcal{L}_2{% end %}) is required to achieve basic mission ({% katex() %}\mathcal{L}_1{% end %}) because sensors are distributed across nodes. Losing connectivity loses coordination, which loses mission capability entirely. The hierarchy collapses to binary: full operation or survival only. The graded degradation model does not apply.

### Inversion Threshold (\\(\tau^\* \approx 0.15\\))

**Validity Domain**: The {% term(url="#prop-2", def="The connectivity level below which distributed autonomy outperforms cloud control") %}inversion threshold{% end %} result holds for deployment \\(S\\) when the three conditions below are satisfied. The most commonly violated is \\(C_1\\): systems with external abort triggers never enter the long-partition operating mode the threshold assumes.

{% katex(block=true) %}
\mathcal{D}_{\text{threshold}} = \{S \mid C_1 \land C_2 \land C_3\}
{% end %}

where:
- \\(C_1\\): Mission continues during partition (no external abort trigger).
- \\(C_2\\): Decision latency requirements are bounded (\\(\delta_d < \infty\\)).
- \\(C_3\\): Partition events are distinguishable from transient delays.

**Uncertainty Bounds**:

The threshold \\(\tau^\* = 0.15\\) is an illustrative planning value for tactical deployments with specific characteristics. For different contexts (illustrative ranges):

<div class="illustrative">

| Context | \\(\tau^\*\\) Range | Basis |
| :--- | :--- | :--- |
| Tactical military | 0.12-0.18 | Decision latency constraints |
| Industrial IoT | 0.08-0.20 | Safety-criticality variation |
| Consumer applications | 0.05-0.15 | User tolerance for degradation |

</div>

**Counter-scenario**: Urban IoT deployment with fiber backhaul where partition probability is 0.005 and mean partition duration is 30 seconds. Cloud-native patterns perform well. Applying partition-first design adds coordination overhead (an illustrative 15-25% latency increase) and state management complexity without commensurate benefit. The inversion is not justified.

### Edge-ness Score Limitations

**Validity Domain**: The Edge-ness Score \\(E\\) assumes:
- Component metrics are independent (no interaction effects)
- Linear weighting captures importance
- Threshold boundaries (0.3, 0.6) apply across domains

**Known Limitations**: The three limitations below are structural. Parameter tuning can only mitigate them, by the guidance given in the right-hand column.

| Limitation | Impact | Guidance |
| :--- | :--- | :--- |
| Weight selection is domain-dependent | Score may misrank systems across domains | Calibrate weights to domain-specific deployments |
| Metric independence violated | Interaction effects ignored | Use as a heuristic classifier |
| Threshold sensitivity | Systems near boundaries may be misclassified | Add margin (\\(\pm 0.05\\)) to boundary decisions |

### Authority Delegation Model

**Validity Domain**: The authority delegation model is valid for deployment \\(S\\) when the three conditions below hold. \\(D_1\\) (scenario anticipatability) is the hardest to guarantee in practice, since novel operational situations cannot be fully predicted at design time.

{% katex(block=true) %}
\mathcal{D}_{\text{delegation}} = \{S \mid D_1 \land D_2 \land D_3\}
{% end %}

where:
- \\(D_1\\): Scenarios are anticipatable (delegation rules cover expected cases).
- \\(D_2\\): Delegation bounds are sufficient (autonomous authority matches required decisions).
- \\(D_3\\): Cluster leads are not {% term(url="", def="Node that deviates arbitrarily from the protocol: it sends false data, drops messages, or colludes with other compromised nodes to corrupt shared state") %}Byzantine{% end %} (trusted to execute delegation correctly).

**Failure Envelope**: The table below lists each condition's failure mode and mitigation.

| Assumption Violation | Failure Mode | Detection | Mitigation |
| :--- | :--- | :--- | :--- |
| Unanticipated scenario | System blocks or violates authority | Action blocked by policy | Conservative fallback, defer decision |
| Insufficient delegation | Required action exceeds authority | Authority check fails | Staged delegation, emergency override |
| Byzantine cluster lead | Delegation misused | Anomalous decision pattern | Multi-party delegation, audit trail |

**Counter-scenario**: Novel threat type emerges during partition, outside the delegation rules. The cluster lead faces a dilemma: take unauthorized action or accept mission degradation. Neither outcome is covered by the model. This is a fundamental limitation: delegation frameworks cannot anticipate all scenarios. Residual risk must be accepted or addressed through broader delegation bounds (with associated risk).

### Summary: Claim-Assumption-Failure Table

> **How to use this table.** For each claim you rely on in your architecture, find its row. Check whether your deployment matches the "Valid When" column. If it matches "Fails When" instead, the claim does not apply and the framework's recommendations in that area should not be followed without modification. This sets the framework's scope.

The table below consolidates the five major claims of this article, the key assumptions each depends on, the operational contexts where the claim holds, and the conditions that cause it to break down.

| Claim | Key Assumptions | Valid When | Fails When |
| :--- | :--- | :--- | :--- |
| Connectivity follows CTMC | Stationary rates, memoryless transitions | Adversary behavior stable, natural connectivity | Adversary adapts, correlated jamming |
| {% katex() %}\tau^* \approx 0.15{% end %} threshold | Mission continues, decisions bounded | Tactical, industrial contexts | Consumer IoT, always-connected scenarios |
| Capability hierarchy degrades gracefully | Capabilities separable, monotonic | Well-architected systems | Tightly coupled systems, binary capabilities |
| Authority delegation enables autonomy | Scenarios anticipated, cluster leads trusted | Known operational envelope | Novel scenarios, Byzantine compromise |
| Edge-ness Score classifies architecture need | Metrics independent, weights calibrated | Domain where weights derived | Cross-domain comparison, metric correlation |

> **Cognitive Map.** Framework comparison shows contested-partition + adversarial + graded-capability is a distinct quadrant \\(\to\\) self-diagnosis test determines whether edge patterns apply to your system \\(\to\\) each model has a validity domain: all conditions must hold simultaneously \\(\to\\) the summary table maps every major claim to its failure conditions \\(\to\\) use the table to verify your deployment before trusting the framework's recommendations.


---

## Irreducible Trade-offs

No design eliminates these tensions. The architect selects a point on each Pareto front.

> **How to use this section.** For each trade-off: (1) identify which objective your mission prioritizes, (2) find the table row matching your operating regime, (3) accept that you cannot do better than the Pareto frontier. These are physical and information-theoretic constraints that better engineering cannot remove.

### Trade-off 1: Autonomy vs. Coordination Efficiency

{% katex(block=true) %}
\max_{a \in \mathcal{U}_{\text{arch}}} \left( U_{\text{autonomy}}(a), U_{\text{coordination}}(a), -C_{\text{complexity}}(a) \right)
{% end %}

| Design Point | Autonomy | Coordination | Complexity | Optimal When |
| :--- | :---: | :---: | :---: | :--- |
| Cloud-native | Low | High | Low | \\(P(C=0) < 0.05\\) |
| Hybrid tier | Medium | Medium | Medium | \\(P(C=0) \in [0.05, 0.20]\\) |
| Full partition-first | High | Low | High | \\(P(C=0) > 0.20\\) |

Constraint surface: {% katex() %}U_{\text{coordination}} \leq f(1 - U_{\text{autonomy}}) - \alpha \cdot C_{\text{complexity}}{% end %}

> The table gives the crossover point: when \\(P(C=0) > 0.20\\), the coordination efficiency you sacrifice for autonomy is smaller than the coordination you would lose to connectivity failures anyway. {% term(url="#scenario-convoy", def="12-vehicle autonomous ground convoy under active electronic warfare in mountainous terrain. Every command level must act alone") %}CONVOY{% end %} at {% katex() %}\pi_\mathcal{N} = 0.21{% end %} sits just above the crossover, where partition-first is the correct choice.

### Trade-off 2: Responsiveness vs. Consistency (CAP)

Under partition: choose availability over consistency. {% term(url="", def="Conflict-free Replicated Data Type. A data structure whose concurrent updates merge deterministically without coordination, so replicas converge under partition") %}CRDTs{% end %} provide eventual consistency without coordination. As \\(C(t) \rightarrow 0\\), consistency approaches zero while responsiveness remains high.

### Trade-off 3: Capability Level vs. Resource Consumption

**Multi-objective formulation**: Raising {% term(url="#term-capability-level", def="Five-tier capability hierarchy from partition survival at the base tier to cloud-equivalent operation at the top tier") %}capability level{% end %} {% katex() %}\mathcal{L}{% end %} increases mission value but simultaneously increases compute, power, and bandwidth costs. The formula keeps all four dimensions visible, so no single objective is sacrificed unseen. Mission Value in the table below is the cumulative \\(\Delta V\\) of the capability hierarchy divided by its 21.5 maximum.

{% katex(block=true) %}
\max_{\mathcal{L}} \left( U_{\text{capability}}(\mathcal{L}), -C_{\text{compute}}(\mathcal{L}), -C_{\text{power}}(\mathcal{L}), -C_{\text{bandwidth}}(\mathcal{L}) \right)
{% end %}

<div class="illustrative">

| Capability | Compute (%) | Power (W) | Bandwidth (Kbps) | Mission Value |
| :--- | ---: | ---: | ---: | ---: |
| \\(\mathcal{L}_0\\) (Survival) | 5 | 2 | 0 | 0.05 |
| \\(\mathcal{L}_1\\) (Basic) | 20 | 8 | 1 | 0.16 |
| \\(\mathcal{L}_2\\) (Coordination) | 40 | 15 | 10 | 0.35 |
| \\(\mathcal{L}_3\\) (Fleet) | 60 | 25 | 50 | 0.63 |
| \\(\mathcal{L}_4\\) (Full) | 80 | 40 | 200 | 1.0 |

</div>

### Resource Shadow Prices

The shadow price {% katex() %}\zeta_i = \partial U^* / \partial g_i{% end %} quantifies the marginal value of relaxing constraint \\(g_i\\), where \\(U^\*\\) is the optimal objective value. The symbol \\(\zeta_i\\) avoids a collision with Weibull scale \\(\lambda_i\\), and \\(U^\*\\) avoids the capability level \\(\mathcal{L}\\):

<div class="illustrative">

| Resource | RAVEN \\(\zeta\\) (c.u.) | CONVOY \\(\zeta\\) (c.u.) | GRIDEDGE \\(\zeta\\) (c.u.) | Interpretation |
| :--- | ---: | ---: | ---: | :--- |
| Bandwidth | 3.20/Mbps-hr | 2.40/Mbps-hr | 0.30/Mbps-hr | Sync capacity value |
| Compute | 0.08/GFLOP | 0.12/GFLOP | 0.05/GFLOP | Local decision value |
| Battery/Power | 12.00/kWh | 4.50/kWh | N/A | Extended operation |
| Latency | 0.50/ms | 0.30/ms | 25.00/ms | Response speed |

</div>

*(Shadow prices in normalized cost units (c.u.), illustrative relative values. Units differ across rows, so only ratios within a row, across scenarios, are meaningful: RAVEN values bandwidth about ten times more than GRIDEDGE does, and GRIDEDGE values latency fifty times more than RAVEN. Calibrate to platform-specific costs.)*

**Investment implication**: High shadow price indicates binding constraint where investment yields highest returns. {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %}'s high bandwidth shadow price justifies compression and priority queuing investment. {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %}'s extreme latency shadow price justifies sub-cycle response hardware.

### Trade-off 4: Tier Depth vs. Coordination Overhead

{% katex(block=true) %}
\max_{k} \left( U_{\text{granularity}}(k), -C_{\text{overhead}}(k), -C_{\text{latency}}(k) \right)
{% end %}

| Tiers | Granularity | Overhead (msgs/decision) | Latency (hops) |
| :--- | :---: | ---: | ---: |
| 2 | Low | \\(O(n)\\) | 1 |
| 3 | Medium | \\(O(n \log n)\\) | 2 |
| 4 | High | \\(O(n \log^2 n)\\) | 3 |

### Cost Surface: Coordination Under Connectivity Regimes

{% katex(block=true) %}
C_{\text{coord}}(n, \Xi) = \begin{cases}
O(n) & \Xi = \mathcal{C} \\
O(n \log n) & \Xi = \mathcal{D} \\
O(n^2) & \Xi = \mathcal{I} \\
\infty & \Xi = \mathcal{N}
\end{cases}
{% end %}

> Coordination cost grows from \\(O(n)\\) in the Connected regime to \\(O(n^2)\\) in Intermittent, a quadratic penalty for designs that assume fleet-wide coordination under uncertain links. In Denied, coordination cost becomes infinite, because no node can coordinate with unreachable peers. Design for Denied means eliminating fleet-wide coordination dependencies at L0 and L1.

### Irreducible Trade-off Summary

| Trade-off | Objectives in Tension | Cannot Simultaneously Achieve |
| :--- | :--- | :--- |
| Autonomy-Coordination | Independent operation vs. fleet optimization | Both maximized under partition |
| Response-Consistency | Fast local decisions vs. fleet-wide agreement | Both under partition (CAP) |
| Capability-Resources | High capability vs. low consumption | High capability with low resources |
| Tier Depth-Overhead | Fine authority vs. low coordination cost | Both with large fleets |

These trade-offs are irreducible, and no design eliminates them. The operating environment (specifically the partition probability \\(p\\), mission criticality, and fleet size) determines which point on each Pareto front is correct. The framework's value is making those trade-offs explicit and quantifiable.

> **Cognitive Map.** Four irreducible trade-offs exist: autonomy vs. coordination efficiency, responsiveness vs. consistency (CAP), capability vs. resources, tier depth vs. overhead \\(\to\\) each has a Pareto frontier that cannot be escaped \\(\to\\) shadow prices quantify which resource is most binding for each scenario \\(\to\\) cost surface shows coordination grows quadratically in Intermittent and becomes infinite in Denied \\(\to\\) accept the trade-off and design for the Pareto point that matches the mission priority.


---

## Reference: Paradigm Positioning

How does this framework relate to fog computing, mobile edge computing, and distributed intelligence? Where do existing paradigms fail, and what gaps remain?

### Fog Computing: Overlaps and Divergences

**Fog computing** {{ cite(ref="5", title="Bonomi et al. (2012). Fog Computing and Its Role in the IoT") }} (Cisco 2012, IEEE 1934-2018) places compute closer to data sources to reduce latency and bandwidth. The comparison table shows the key structural difference: fog assumes cloud remains authoritative and reachable, while autonomic edge assumes cloud may be permanently unreachable.

<style>
#tbl_fog_comparison + table th:first-of-type { width: 25%; }
#tbl_fog_comparison + table th:nth-of-type(2) { width: 37%; }
#tbl_fog_comparison + table th:nth-of-type(3) { width: 38%; }
</style>
<div id="tbl_fog_comparison"></div>

| Dimension | Fog Computing | Autonomic Edge Architecture |
| :--- | :--- | :--- |
| **Primary motivation** | Latency reduction, bandwidth optimization | Operation under contested/denied connectivity |
| **Connectivity assumption** | Degraded but available, cloud reachable | Partition is normal, and cloud may be unreachable indefinitely |
| **Hierarchy purpose** | Computation offloading, data aggregation | Delegation of authority, autonomous operation |
| **Failure model** | Graceful degradation to cloud | Graceful promotion to local authority |
| **State management** | Cache/sync with authoritative cloud | CRDT-based eventual consistency, no authoritative source |
| **Decision authority** | Cloud-delegated, fog-executed | Locally originated, cloud-informed |

The unique contribution here is formalizing what fog leaves implicit: who decides when cloud is unreachable, how divergent state is merged after extended partition, and whether the system improves from disconnection events.

### Edge-Cloud Continuum: Shared Foundations, Different Emphases

The **edge-cloud continuum** (HORIZON Europe, GAIA-X, Linux Foundation Edge) treats compute resources as a spectrum from device to cloud. The table shows where the frameworks share assumptions and where they diverge structurally.

<style>
#tbl_continuum_comparison + table th:first-of-type { width: 25%; }
#tbl_continuum_comparison + table th:nth-of-type(2) { width: 37%; }
#tbl_continuum_comparison + table th:nth-of-type(3) { width: 38%; }
</style>
<div id="tbl_continuum_comparison"></div>

| Dimension | Edge-Cloud Continuum | Autonomic Edge Architecture |
| :--- | :--- | :--- |
| **Resource model** | Fluid placement along continuum | Fixed placement with partition tolerance |
| **Orchestration** | Centralized (Kubernetes, OpenStack) | Distributed with delegated authority |
| **Workload mobility** | Dynamic migration based on conditions | Static deployment with behavioral adaptation |
| **Network model** | Variable latency, generally available | Contested, intermittent, potentially adversarial |
| **Optimization target** | Resource efficiency, cost, latency | Mission completion, survival, coherence |
| **Failure recovery** | Restart elsewhere, stateless preferred | Local healing, stateful by necessity |

The continuum view of edge as a profile of capabilities, independent of location, aligns with the Edge-ness Score. The structural gap: continuum orchestrators (KubeEdge, Azure IoT Edge, AWS Greengrass) require connectivity to a control plane and favor stateless workloads. Neither assumption holds for tactical or industrial edge systems where physical deployment is fixed and state is mission-critical. This architecture layers partition protocols and {% term(url="", def="Conflict-free Replicated Data Type. A data structure whose concurrent updates merge deterministically without coordination, so replicas converge under partition") %}CRDT{% end %} coherence atop continuum stacks and leaves them in place.

### Distributed Intelligence Frameworks: Complementary Perspectives

**Distributed intelligence** encompasses frameworks for distributed AI/ML, multi-agent systems, and swarm intelligence. These paradigms share this framework's interest in decentralized decision-making but approach it from different angles.

#### Multi-Agent Systems (MAS)

MAS theory provides formal models for autonomous agents with local perception, communication, and action. Contract net protocols and BDI architectures are directly applicable to {% term(url="", def="Monitor-Analyze-Plan-Execute with Knowledge Base, the four-phase autonomic control loop that enables self-healing without central coordination") %}MAPE-K{% end %} knowledge base design and task allocation during partition.

<style>
#tbl_mas_comparison + table th:first-of-type { width: 25%; }
#tbl_mas_comparison + table th:nth-of-type(2) { width: 37%; }
#tbl_mas_comparison + table th:nth-of-type(3) { width: 38%; }
</style>
<div id="tbl_mas_comparison"></div>

| Dimension | Multi-Agent Systems | Autonomic Edge Architecture |
| :--- | :--- | :--- |
| **Agent model** | BDI, reactive, hybrid | MAPE-K autonomic loop |
| **Communication** | Message passing, assumed reliable | Gossip protocols, partition-tolerant |
| **Coordination** | Auctions, voting, negotiation | Hierarchical authority, CRDT merge |
| **Learning** | Reinforcement learning, imitation | Anti-fragile adaptation, bandit algorithms |
| **Failure model** | Agent crash/recovery | Byzantine tolerance, adversarial |

The gap: MAS assumes reliable message delivery and focuses on agent-level reasoning without system-level convergence guarantees. {% term(url="", def="Conflict-free Replicated Data Type. A data structure whose concurrent updates merge deterministically without coordination, so replicas converge under partition") %}CRDT{% end %}-based state reconciliation adds those guarantees for contested environments where MAS coordination mechanisms would otherwise produce divergent state.

#### Related Paradigms

**Federated learning** extends to contested environments through staleness-weighted aggregation and {% term(url="", def="Node that deviates arbitrarily from the protocol: it sends false data, drops messages, or colludes with other compromised nodes to corrupt shared state") %}Byzantine{% end %}-tolerant aggregation. **Swarm intelligence** inspires {% term(url="", def="Epidemic dissemination protocol where each node contacts random neighbors to propagate state. It converges in logarithmically many rounds") %}gossip{% end %} protocols and formation maintenance, but lacks the formal convergence bounds, authority hierarchies, and reconciliation protocols that constrained-connectivity systems require.

### Reference Architecture Comparison

How the architecture maps to major reference frameworks:

<style>
#tbl_reference_arch + table th:first-of-type { width: 20%; }
#tbl_reference_arch + table th:nth-of-type(2) { width: 18%; }
#tbl_reference_arch + table th:nth-of-type(3) { width: 18%; }
#tbl_reference_arch + table th:nth-of-type(4) { width: 22%; }
#tbl_reference_arch + table th:nth-of-type(5) { width: 22%; }
</style>
<div id="tbl_reference_arch"></div>

| Capability | OpenFog (IEEE 1934) | ETSI MEC {{ cite(ref="6", title="ETSI GS MEC 003 (2019). MEC Framework and Reference Architecture") }} | Industrial IoT (IIC) | Autonomic Edge |
| :--- | :--- | :--- | :--- | :--- |
| **Partition protocol** | Not specified | Not specified | Partial (OPC-UA redundancy) | Formal (Definition 12, Markov model) |
| **Authority delegation** | Implicit | Application-defined | Device profiles | Explicit tier hierarchy (Q0 to Q3) |
| **State reconciliation** | Sync to cloud | Stateless preferred | Historian-based | CRDT-based (conflict-free merge) |
| **Self-healing** | Platform restart | Orchestrator-driven | Redundancy failover | MAPE-K autonomic control loop |
| **Anti-fragility** | Not addressed | Not addressed | Not addressed | Core principle (learn from stress) |
| **Adversarial model** | Security perimeter | TLS/authentication | Defense-in-depth | Byzantine tolerance |

### Positioning Summary

The autonomic edge architecture occupies a specific niche among edge computing paradigms. The diagram maps connectivity assumptions to paradigms and decision authority.

{% mermaid() %}
graph TD
    subgraph "Connectivity Assumptions"
        CA1["Always Connected"]
        CA2["Usually Connected"]
        CA3["Intermittently Connected"]
        CA4["Usually Disconnected"]
    end

    subgraph "Paradigms"
        P1["Cloud Native"]
        P2["Edge-Cloud Continuum"]
        P3["Fog Computing"]
        P4["Autonomic Edge"]
    end

    subgraph "Decision Authority"
        DA1["Centralized"]
        DA2["Delegated"]
        DA3["Distributed"]
        DA4["Autonomous"]
    end

    CA1 --> P1
    CA2 --> P2
    CA2 --> P3
    CA3 --> P3
    CA3 --> P4
    CA4 --> P4

    P1 --> DA1
    P2 --> DA2
    P3 --> DA2
    P4 --> DA3
    P4 --> DA4

    style P4 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style CA4 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

The frameworks are complementary. KubeEdge or fog patterns handle orchestration and latency optimization when connected, and autonomic edge protocols layer partition tolerance and {% term(url="", def="Conflict-free Replicated Data Type. A data structure whose concurrent updates merge deterministically without coordination, so replicas converge under partition") %}CRDT{% end %} coherence on top. The unique contribution here is formal treatment of contested connectivity: the {% term(url="#def-12", def="Continuous-time stochastic model of how a node moves between connectivity regimes. Its steady-state probabilities, estimated from telemetry, predict partition exposure and architecture requirements") %}Markov model{% end %}s, authority hierarchies, convergence guarantees, and {% term(url="", def="System property where performance improves after stress exposure, beyond mere recovery. Each failure event yields better-calibrated parameters") %}anti-fragile{% end %} adaptation that other paradigms assume away or delegate to application developers.

> **Read the positioning diagram.** Arrows run from connectivity assumptions (top group) to paradigms (middle group) and on to decision authority (bottom group). The highlighted Autonomic Edge node is the only paradigm reached from both the intermittent and the usually-disconnected assumptions, and its arrows run to distributed and autonomous authority. The highlighted Usually Disconnected node marks the operating regime that no other paradigm covers.

> **Cognitive Map.** Fog computing overlaps in latency motivation but assumes cloud remains authoritative \\(\to\\) edge-cloud continuum handles resource fluid placement but requires control plane connectivity \\(\to\\) MAS provides agent models but lacks convergence guarantees under partition \\(\to\\) reference architecture table shows anti-fragility and formal partition protocol are unique contributions \\(\to\\) autonomic edge layers atop existing continuum stacks and leaves them in place.


## Related Work

Edge computing emerged as a paradigm to bring computation and storage closer to data sources, reducing latency and backhaul load {{ cite(ref="7", title="Satyanarayanan (2017). The Emergence of Edge Computing") }}. Its open problems were surveyed early by Shi and four coauthors {{ cite(ref="13", title="Shi et al. (2016). Edge Computing: Vision and Challenges") }}. Fog computing extended this model toward a distributed edge-cloud continuum {{ cite(ref="5", title="Bonomi et al. (2012). Fog Computing and Its Role in the IoT") }}, while ETSI MEC standardized low-latency compute at the radio access network {{ cite(ref="6", title="ETSI GS MEC 003 (2019). MEC Framework and Reference Architecture") }}.

The connectivity disruptions modeled here connect to the Delay-Tolerant Networking (DTN) literature {{ cite(ref="3", title="Fall (2003). A Delay-Tolerant Network Architecture") }}, which addresses store-and-forward operation under intermittent links. The CAP theorem {{ cites(ref="1", refs="1, 2", title="Brewer (2000). Towards Robust Distributed Systems. Gilbert & Lynch (2002). Brewer's Conjecture and CAP") }}establishes the fundamental consistency-availability trade-off that motivates partition-aware design. Eventual consistency under partition was articulated by Vogels {{ cite(ref="14", title="Vogels (2009). Eventually Consistent") }}.

Autonomic self-management, the broader context for the MAPE-K loops used throughout this series, was articulated by Kephart and Chess {{ cite(ref="4", title="Kephart & Chess (2003). The Vision of Autonomic Computing") }} and systematized in the IBM architectural blueprint {{ cite(ref="15", title="IBM Research (2006). Architectural Blueprint for Autonomic Computing") }}. Dependability and fault taxonomy follow Avizienis et al. {{ cite(ref="12", title="Avizienis et al. (2004). Taxonomy of Dependable and Secure Computing") }}. Partition duration modeling with heavy-tailed Weibull distributions draws on reliability statistics methods surveyed by Meeker and Escobar {{ cite(ref="8", title="Meeker & Escobar (1998). Statistical Methods for Reliability Data") }}.

---

## Closing

This article established three interlocking results. The **inversion thesis** ({% term(url="#prop-2", def="Inversion Threshold: partition-first architecture yields higher expected utility than cloud-native patterns when disconnection probability exceeds the threshold") %}Proposition 1{% end %}) showed that when partition probability exceeds \\(\tau^\* \approx 0.15\\), designing for disconnection as baseline outperforms designing for connectivity, with an advantage \\(\Delta U\\) that grows without bound as partition probability approaches one. The **Markov connectivity model** ({% term(url="#def-12", def="Connectivity Markov Chain: semi-Markov model with Weibull sojourn times for each connectivity regime (Connected, Degraded, Intermittent, Denied)") %}Definition 12{% end %}) provides a tractable quantitative framework: estimate transition rates from telemetry, compute the stationary distribution, derive architectural choices from that distribution. The **capability hierarchy** (from {% katex() %}\mathcal{L}_0{% end %} to {% katex() %}\mathcal{L}_4{% end %}) translates the stochastic connectivity picture into a graceful degradation contract: every {% term(url="#term-capability-level", def="Operational capability tier from heartbeat-only survival at the base level to full fleet integration at the top. Each level requires minimum connectivity and consumes more energy than the one below") %}capability level{% end %} has an explicit connectivity threshold and resource requirement, and transitions between levels are governed by well-defined rules.

Applied to {% term(url="#scenario-autohauler", def="34 autonomous haul trucks in an open-pit copper mine with RF shadows and tunnel blackouts of 2 to 15 min. Collision avoidance runs on each truck") %}AUTOHAULER{% end %}, the framework explains why ore-pass blackouts are non-events: the tier architecture places safety-critical decisions on the trucks themselves (T3), which never require upward connectivity. Applied to {% term(url="#scenario-gridedge", def="Power distribution grid with protective relays and a 500 ms fault-isolation mandate, 60 times faster than SCADA polling. Faults are isolated locally") %}GRIDEDGE{% end %}, it explains why fault isolation must complete within 500 ms with zero cloud dependency: the stationary distribution {% katex() %}\pi_{\mathcal{N}} = 0.19{% end %} means the highest-consequence decisions correlate with lost connectivity.

The framework specifies *what properties emerge under what assumptions*. Every model has a validity domain: the Markov assumptions, the capability separability conditions, the {% term(url="#term-inversion", def="Disconnection threshold above which partition-first architecture outperforms cloud-first, derived from the condition that edge utility equals cloud utility") %}inversion threshold{% end %}'s bounded-latency requirement, and the Model Scope section mapped each claim to its failure envelope. Operational deployment requires verifying that those assumptions hold before trusting the prescriptions.

The architecture so far addresses the structural question: *how should an edge system be organized?* But a correctly structured system can still fail silently if it cannot tell whether it is healthy. A {% term(url="#scenario-raven", def="47-drone surveillance swarm that loses backhaul mid-mission. It must coordinate without command authority") %}RAVEN{% end %} drone operating autonomously has no external reference point and cannot call home to check whether its sensor readings are anomalous, its battery model is drifting, or its peers' state has diverged beyond safe bounds. The open problem is therefore measurement: how does an edge node assess its own health and the health of its cluster without central observability infrastructure? This post leaves that question open.

## References

<span id="ref-1"></span>
[1] Brewer, E.A. (2000). "Towards Robust Distributed Systems." *Proc. PODC*. ACM. [[acm]](https://dl.acm.org/doi/10.1145/343477.343502)

<span id="ref-2"></span>
[2] Gilbert, S., Lynch, N. (2002). "Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services." *ACM SIGACT News*, 33(2), 51–59. [[doi]](https://doi.org/10.1145/564585.564601)

<span id="ref-3"></span>
[3] Fall, K. (2003). "A Delay-Tolerant Network Architecture for Challenged Internets." *Proc. SIGCOMM*, 27–34. ACM. [[doi]](https://doi.org/10.1145/863955.863960)

<span id="ref-4"></span>
[4] Kephart, J.O., Chess, D.M. (2003). "The Vision of Autonomic Computing." *IEEE Computer*, 36(1), 41–50. [[doi]](https://doi.org/10.1109/MC.2003.1160055)

<span id="ref-5"></span>
[5] Bonomi, F., Milito, R., Zhu, J., Addepalli, S. (2012). "Fog Computing and Its Role in the Internet of Things." *Proc. MCC Workshop on Mobile Cloud Computing*, 13–16. ACM. [[doi]](https://doi.org/10.1145/2342509.2342513)

<span id="ref-6"></span>
[6] ETSI GS MEC 003 V2.1.1 (2019). "Multi-access Edge Computing (MEC): Framework and Reference Architecture." ETSI. [[pdf]](https://www.etsi.org/deliver/etsi_gs/MEC/001_099/003/02.01.01_60/gs_MEC003v020101p.pdf)

<span id="ref-7"></span>
[7] Satyanarayanan, M. (2017). "The Emergence of Edge Computing." *IEEE Computer*, 50(1), 30–39. [[doi]](https://doi.org/10.1109/MC.2017.9)

<span id="ref-8"></span>
[8] Meeker, W.Q., Escobar, L.A. (1998). *Statistical Methods for Reliability Data*. Wiley-Interscience. [[wiley]](https://www.wiley.com/en-us/9780471143284)

<span id="ref-9"></span>
[9] Weibull, W. (1951). "A Statistical Distribution Function of Wide Applicability." *Journal of Applied Mechanics*, 18(3), 293–297. [[doi]](https://doi.org/10.1115/1.4010337)

<span id="ref-10"></span>
[10] Neu, G. (2015). "Explore No More: Improved High-Probability Regret Bounds for Non-Stochastic Bandits." *Advances in Neural Information Processing Systems (NeurIPS)*, 28. [[url]](https://papers.nips.cc/paper/2015/hash/82161242827b703e6acf9c726942a1e4-Abstract.html)

<span id="ref-11"></span>
[11] Cerf, V., Burleigh, S., Hooke, A., Torgerson, L., Durst, R., Scott, K., Fall, K., Weiss, H. (2007). "Delay-Tolerant Networking Architecture." RFC 4838, IETF. [[rfc]](https://www.rfc-editor.org/rfc/rfc4838)

<span id="ref-12"></span>
[12] Avizienis, A., Laprie, J.-C., Randell, B., Landwehr, C. (2004). "Basic Concepts and Taxonomy of Dependable and Secure Computing." *IEEE Transactions on Dependable and Secure Computing*, 1(1), 11–33. [[doi]](https://doi.org/10.1109/TDSC.2004.2)

<span id="ref-13"></span>
[13] Shi, W., Cao, J., Zhang, Q., Li, Y., Xu, L. (2016). "Edge Computing: Vision and Challenges." *IEEE Internet of Things Journal*, 3(5), 637–646. [[doi]](https://doi.org/10.1109/JIOT.2016.2579198)

<span id="ref-14"></span>
[14] Vogels, W. (2009). "Eventually Consistent." *CACM*, 52(1), 40–44. [[doi]](https://doi.org/10.1145/1435417.1435432)

<span id="ref-15"></span>
[15] IBM Research (2006). "An Architectural Blueprint for Autonomic Computing." IBM White Paper, 4th Ed.
