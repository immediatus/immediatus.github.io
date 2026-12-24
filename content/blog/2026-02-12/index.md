+++
authors = ["Yuriy Polyulya"]
title = "Anti-Fragile Decision-Making at the Edge"
description = """Resilience returns you to baseline. Anti-fragility means coming out better than you went in. Once that distinction is formal, it shows why anti-fragile policies win under fleet-wide policy competition. Bandit and Bayesian updates are the machinery that makes improvement possible, with a caveat: the math only works if you defined success before the failure happened."""
date = 2026-02-12
updated = 2026-12-22
slug = "autonomic-edge-part5-antifragile-decisions"
draft = false

[taxonomies]
tags = ["distributed-systems", "reliability", "decision-making"]
series = ["autonomic-edge-architectures"]

[extra]
toc = false
series_order = 5
series_title = "Autonomic Edge Architectures: Self-Healing Systems in Contested Environments"
series_description = """Edge systems can't treat disconnection as an exceptional error, because it is the default condition. This series builds the formal foundations for systems that self-measure, self-heal, and improve under stress without human intervention, grounded in control theory, Markov models, and CRDT state reconciliation. Every quantitative claim comes with an explicit assumption set."""
+++

---

## Prerequisites

Four autonomic capabilities have been established across the preceding articles.

[Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md) established the context: {% term(url="@/blog/2026-01-15/index.md#def-6", def="Operating mode: Connected, Degraded, Intermittent or Denied") %}connectivity regime{% end %}s where partition is the default state. It set out the capability hierarchy ({% katex() %}\mathcal{L}_0{% end %} to {% katex() %}\mathcal{L}_4{% end %}) that defines what the system must achieve, and the inversion thesis that treats edge systems as partition-native. The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} coefficient {% katex() %}\mathbb{A}{% end %} was introduced informally there as a design goal, and this article defines it formally.

[Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md) established self-measurement. It built local anomaly detection with calibrated confidence estimates ({% term(url="@/blog/2026-01-22/index.md#prop-9", def="Cost-optimal threshold where the likelihood ratio equals the ratio of error costs") %}Proposition 4{% end %}). It added {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %}-based health propagation with bounded staleness and {% term(url="@/blog/2026-01-22/index.md#def-27", def="Node that may deviate arbitrarily from the protocol") %}Byzantine{% end %}-tolerant aggregation. These mechanisms give the system accurate knowledge of its own state without central infrastructure.

[Self-Healing Without Connectivity](@/blog/2026-01-29/index.md) established self-healing: the {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor, Analyze, Plan and Execute loop over a shared Knowledge base") %}MAPE-K{% end %} autonomic control loop {{ cite(ref="1", title="Kephart & Chess (2003). The Vision of Autonomic Computing") }}, confidence-gated healing thresholds calibrated to action severity, recovery ordering by dependency, and cascade prevention. Given a detected anomaly, the system can repair itself.

[Fleet Coherence Under Partition](@/blog/2026-02-05/index.md) established fleet coherence. It added {% term(url="@/blog/2026-02-05/index.md#def-58", def="Replicated data type that merges without coordination") %}CRDT{% end %}-based conflict-free state merging and Merkle reconciliation for efficient sync. Its hierarchical decision authority determines who resolves conflicts when clusters disagree after partition.

Taken together, these four capabilities define *resilience*, the ability to return to baseline performance after stress, in the dependability vocabulary of {{ cite(ref="2", title="Avizienis et al. (2004). Dependable and Secure Computing Taxonomy") }}. Resilience is a floor, and a system can do better than return to it.

A system that merely recovers from each failure is as fragile at reconnection as it was before the partition began. Every failure event and every degraded-operation period carries information about the system and its environment. This article addresses how to extract that information systematically, so that the system improves future performance as well as restoring past performance.

The distinction has operational weight. Edge systems run far from the operational support of a data center {{ cite(ref="3", title="Satyanarayanan (2017). The Emergence of Edge Computing") }}, often in adversarial and non-stationary environments. There a system that learns from stress becomes progressively harder to degrade, and a system that only recovers remains permanently exploitable by any stressor it has seen before.

---

## Overview

{% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} systems improve from stress as well as surviving it. Each concept below pairs a formal contribution with its design consequence:

| Concept | Formal Contribution | Design Consequence |
| :--- | :--- | :--- |
| **Anti-Fragility** | Convexity: \\(d^2P/d\sigma^2 > 0\\) | Design response functions that gain from variance |
| **Stress-Information** | {% katex() %}I = -\log_2 P(\text{failure}){% end %} | Prioritize learning from rare events |
| **Online Optimization** | UCB, EXP3 and Thompson Sampling, with EXP3 regret {% katex() %}O(\sqrt{TK \ln K}){% end %} | Converge to good parameters and degrade gracefully under partition |
| **Judgment Horizon** | {% katex() %}d \in \mathcal{J} \Leftrightarrow I > \theta_I \lor P > \theta_P \lor \ldots{% end %} | Route high-stakes decisions to humans |
| **Model Failure** | Taxonomy: drift, adversarial, distributional | Defense-in-depth for each failure class |

This extends {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} theory (Taleb, 2012) {{ cite(ref="4", title="Taleb (2012). Antifragile: Things That Gain From Disorder") }} and online learning (Auer et al., 2002) {{ cite(ref="5", title="Auer et al. (2002). Finite-Time Analysis of the Multiarmed Bandit Problem") }} for contested edge environments.

> **Notation Alignment.** Definition and proposition numbers continue across the series, so a number cited from another post of the series names that post's result. In cross-post term shortcodes the URL anchor is the authoritative reference.

---

## Opening Narrative: {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} After the Storm

{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} swarm, time \\(t = T_0 + \Delta T\\). At \\(t = T_0\\), parameters were design-time estimates: formation spacing \\(d_f = 200\\)m *(illustrative value)* fixed, {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %} interval \\(\tau_g = 5\\)s *(illustrative value)* fixed, {% katex() %}\mathcal{L}_2{% end %} (local coordination capability) threshold \\(\theta_C = 0.3\\) *(illustrative value)*.

At \\(t = T_0 + \Delta T\\), parameters are learned from operation: formation \\(d_f \in [180, 220]\\)m *(illustrative value)* adaptive, {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %} \\(\tau_g \in [3, 8]\\)s *(illustrative value)* adaptive, threshold \\(\theta_C = 0.25\\) *(illustrative value)*.

Each stress event (partition, failure, adversarial action) provides information \\(I(\sigma)\\). The learning mechanism extracts this information to update parameters: the new parameter value {% katex() %}\theta_{t+1}{% end %} steps from the current value \\(\theta_t\\) in the direction that most improves utility \\(U\\), scaled by learning rate \\(\eta\\).

{% katex(block=true) %}
\theta_{t+1} = \theta_t + \eta \cdot \nabla_\theta U(\theta; \sigma_t)
{% end %}

where \\(\nabla_\theta U\\) is the gradient of utility with respect to parameters, computed from stress response.

{% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragile{% end %} systems convert stress into improvement. Performance at \\(T_0 + \Delta T\\) exceeds \\(T_0\\) because the architecture is designed to learn from operational stress, with no external updates.

---

## Defining Anti-Fragility

"Resilient" and "anti-fragile" are often used interchangeably, but they describe different behaviors. A resilient system returns to baseline after stress. An anti-fragile system finishes in a better state than it started, because the stress itself drove the improvement. The distinction is formalized as convexity of the performance function in stress magnitude (\\(d^2P/d\sigma^2 > 0\\)). Its observable sign is testable: performance after recovery above pre-stress performance. The coefficient {% katex() %}\mathbb{A} = (P_1 - P_0)/\sigma{% end %} makes improvement per unit stress quantifiable.

Anti-fragility requires deliberate feedback from stress events into policy updates. A system that passively absorbs stress and returns to baseline stays resilient. The feedback loop adds latency and complexity. There is also a safe operating envelope: stress beyond {% katex() %}\sigma_{\text{max}}{% end %} exceeds the system's recovery capacity and produces catastrophic failure.

### Beyond Resilience

<span id="def-79"></span>

In {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}, a partition event forces 47 drones to keep coordinated operations going without backhaul. The swarm that navigates that partition emerges with tighter inter-drone coordination parameters than it had before. In {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %}, each fault injection stress-tests ground-vehicle spacing algorithms against conditions that pre-deployment calibration never encountered. In {% term(url="@/blog/2026-01-15/index.md#scenario-gridedge", def="Power distribution grid whose protective relays must isolate faults within 500 ms") %}GRIDEDGE{% end %}, each islanding event forces the power distribution node to recalibrate load-shedding thresholds in isolation. In each case the stress event drives the improvement: the system at day 30 outperforms the system at day 1 because it was stressed.

**Definition 79** (Anti-Fragility). *A system is {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} if its performance function \\(P(\sigma)\\) is convex in stress magnitude \\(\sigma\\) within a useful operating range {% katex() %}[0, \sigma_{\text{max}}]{% end %}:*

*(Notation: here \\(P(\sigma)\\) denotes system performance as a function of stress \\(\sigma\\), distinct from probability \\(P(\cdot)\\) used elsewhere in this series. Where ambiguity could arise, performance is written {% katex() %}P_{\text{perf}}(\sigma){% end %}.)*

{% katex(block=true) %}
\frac{d^2 P}{d\sigma^2} > 0 \quad \text{for } \sigma \in [0, \sigma_{\text{max}}]
{% end %}

The convexity condition tests whether the system genuinely improves under repeated stress, beyond recovering to baseline. The feedback requirement is structural: passive resilience never produces {% katex() %}d^2P/d\sigma^2 > 0{% end %} because the performance gain requires that each stress event updates the system's decision parameters.

> \\(d^2P/d\sigma^2 > 0\\) means the performance curve bends *upward* as stress increases: each additional unit of stress produces more improvement than the last, the signature of a system that learns faster under more pressure. The anti-fragility coefficient {% katex() %}\mathbb{A} = (P_1 - P_0)/\sigma{% end %} *(measured over a rolling window of at least 30 days *(illustrative value)* spanning partitions, fault injections, and anomaly triggers)* gives the practical measure: how much did performance actually improve, per unit stress experienced? For RAVEN, if detection accuracy was 0.72 before a partition event (\\(P_0 = 0.72\\) *(illustrative value)*) and reached 0.78 after parameter updates triggered by that event (\\(P_1 = 0.78\\) *(illustrative value)*), and the partition severity was \\(\sigma = 0.4\\) *(illustrative value)*, then {% katex() %}\mathbb{A} = 0.06/0.4 = 0.15{% end %} *(illustrative value)*, an accuracy gain of 0.15 (15 percentage points) per unit stress.

In practice, evaluate the convexity condition over at least 10 stress events *(illustrative value)* before concluding the system is anti-fragile. Fewer observations risk mislabeling a resilient system that happened to improve once.

*By Jensen's inequality, convexity implies {% katex() %}\mathbb{E}[P(\sigma)] > P(\mathbb{E}[\sigma]){% end %}: the system gains from stress variance itself. The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} coefficient {% katex() %}\mathbb{A} = (P_1 - P_0)/\sigma{% end %} measures observed improvement per unit stress, where \\(P_0\\) is pre-stress performance and \\(P_1\\) is post-recovery performance.*

The connectivity-regime transitions formalized in [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-6) (Denied, Intermittent, Degraded) each constitute a discrete stress event. Passive resilience that merely recovers from them produces no learning signal and no improvement in {% katex() %}\mathbb{A}{% end %}.

**Operationalizing P**: System performance is multi-dimensional, so \\(P\\) must be defined before {% katex() %}\mathbb{A}{% end %} can be computed. The series uses the primary metric as the canonical scalar: {% katex() %}P = \bar{\mathcal{L}} = \mathbb{E}[\int_0^T \mathcal{L}(t)\,dt]/T{% end %}, the time-averaged {% term(url="@/blog/2026-01-15/index.md#term-capability-level", def="Capability tier from survival to full integration") %}capability level{% end %}.

For specific sub-problems, substitute: {% katex() %}P = \text{MTTR}^{-1}{% end %} (inverse mean time to recovery) for healing-speed analysis, \\(P = \text{F}_1\\) (anomaly-detection F-score) for detection accuracy, and {% katex() %}P = \bar{\theta}{% end %} (average operational threshold) for threshold-learning tasks.

The denominator \\(\sigma \in [0,1]\\) is normalized stress severity (0 means no stress, 1 means worst-case partition or hardware failure). With these substitutions, {% katex() %}\mathbb{A} > 0{% end %} is falsifiable: it requires that the chosen \\(P\\) metric is measurably higher after stress recovery than before the stress event.

In other words, an {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} system survives stress and finishes in a better state than it started, with an improvement that grows with the severity of the stress.

### Safe Operating Envelope

The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} learning loop is only safe if the parameter space has explicit bounds. Without them, a sufficiently stressed system can gradient-descend itself into an unstable regime. Unconstrained parameter evolution behaves like a genetic algorithm that cannot see its fitness cliffs.

<span id="def-soe"></span>
**Safe Operating Envelope (SOE)**: The learned parameter vector {% katex() %}\theta \in \mathbb{R}^d{% end %} (\\(d\\) = number of independently tunable parameters) must remain within pre-specified bounds:

{% katex(block=true) %}
\theta \in [\theta_{\min}, \theta_{\max}]
{% end %}

Each individual update must also be bounded in magnitude to prevent a single high-variance stress event from causing a destabilizing step:

{% katex(block=true) %}
\|\Delta\theta_t\| < \delta_{\text{safe}}, \qquad \delta_{\text{safe}} = 0.1 \times (\theta_{\max} - \theta_{\min})
{% end %}

where {% katex() %}\delta_{\text{safe}}{% end %} limits per-step mutation to 10% *(illustrative value)* of the feasible range. A proposed update is accepted only when both conditions hold (boundary enforcement):

{% katex(block=true) %}
\theta_t + \Delta\theta_t \in [\theta_{\min}, \theta_{\max}] \;\land\; \|\Delta\theta_t\| \leq \delta_{\text{safe}}
{% end %}

If the magnitude bound is violated, the update is scaled to {% katex() %}\delta_{\text{safe}} \cdot \Delta\theta_t / \|\Delta\theta_t\|{% end %}, preserving the gradient direction while enforcing the step-size limit.

SOE bounds are necessary but not sufficient. An update within {% katex() %}[\theta_{\min}, \theta_{\max}]{% end %} can still move the closed-loop system toward instability. The Lyapunov criterion enforces directional safety: a policy update is accepted only if the Lyapunov function \\(V(x)\\) (positive definite, radially unbounded) exhibits exponential decrease:

{% katex(block=true) %}
\dot{V}(x) = \nabla V \cdot f(x, \theta) \leq -\alpha V(x), \quad \alpha > 0
{% end %}

*(Notation: \\(\\alpha\\) is overloaded across this article and the series. Within this section \\(\\alpha > 0\\) is the exponential convergence rate with units {% katex() %}\text{s}^{-1}{% end %}. Elsewhere in this article {% katex() %}\alpha_Q{% end %} and {% katex() %}\alpha_{\text{corr}}{% end %} are false-alarm rates in the Q-change detector ({% term(url="#prop-62", def="CUSUM detection delay bound") %}Proposition 19{% end %}). \\(\\alpha_k\\) is the Beta prior shape in {% term(url="#term-thompson", def="Bayesian bandit that samples from Beta posteriors") %}Thompson Sampling{% end %}, and \\(\\alpha\\) alone denotes the significance level in hypothesis tests. In [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md), {% katex() %}\alpha_{\text{margin}}, \alpha_{\text{EMA}}, \alpha_{\text{heal}}, \alpha_{\text{age}}{% end %} denote gain scheduling, resource budgeting, and priority decay. Context and subscripts differentiate all uses.)*

When \\(f(x, \theta)\\) is unknown, the common case in adversarial or non-stationary environments, replace the analytic Lyapunov condition with a finite-difference estimate (data-driven verification):

{% katex(block=true) %}
\dot{V}(x) \approx \frac{V(x_{t+1}) - V(x_t)}{\Delta t}
{% end %}

Reject the proposed update if this estimate exceeds the stability threshold:

{% katex(block=true) %}
\frac{V(x_{t+1}) - V(x_t)}{\Delta t} > -\alpha V(x_t) + \varepsilon
{% end %}

where \\(\varepsilon\\) absorbs measurement noise. On rejection, revert to {% katex() %}\theta_{\text{prev}}{% end %} and log the failure mode for offline analysis.

SOE-constrained learning is confined to the region where \\(V\\) decreases (a sublevel set of \\(V\\) inside it estimates the basin of attraction):

{% katex(block=true) %}
\mathcal{B} = \{x : \dot{V}(x) < 0\}
{% end %}

Policy updates are accepted only when the post-update trajectory remains in {% katex() %}\mathcal{B}{% end %}.

To prevent {% katex() %}\mathbb{A}{% end %} from inflating when a policy temporarily exits the safe region, the SOE-constrained coefficient caps measured improvement at the maximum performance achieved within confirmed SOE and Lyapunov constraints:

{% katex(block=true) %}
\mathbb{A}_{\text{constrained}} = \frac{\min(P_1, P_{\max}) - P_0}{\sigma}
{% end %}

where {% katex() %}P_{\max}{% end %} is the highest performance observed across trials with valid SOE and Lyapunov certificates.

Practical implementation for edge deployment proceeds in four steps. First, define \\(V(x)\\) using a domain-specific stability metric: {% katex() %}V(x) = \sum_i (h_i - h_{\text{target}})^2{% end %} for altitude control, and for inter-vehicle spacing {% katex() %}V(x) = \sum_i (d_i - d_{\text{safe}})^2{% end %}. Second, estimate \\(\dot{V}\\) via sample-based finite-difference over \\(N\\) observations:

{% katex(block=true) %}
\dot{V}(x) \approx \frac{1}{N} \sum_{i=1}^{N} \frac{V(x_{t+i}) - V(x_t)}{i \cdot \Delta t}
{% end %}

Third, set \\(\alpha\\) based on required convergence rate: {% katex() %}\alpha \in [0.1,\, 1.0]\ \text{s}^{-1}{% end %} *(illustrative value)* covers most edge deployments, and faster dynamics require higher \\(\alpha\\). Fourth, monitor basin occupancy by tracking the fraction of time the system spends in {% katex() %}\mathcal{B}{% end %}:

{% katex(block=true) %}
\text{basin\_occupancy} = \frac{\displaystyle\sum_{t} \mathbf{1}[x_t \in \mathcal{B}]}{T_{\text{total}}}
{% end %}

Alert if occupancy falls below 0.95 *(illustrative value)*, which means the system is approaching the boundary of the stability region.

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} example**: Set {% katex() %}V(x) = \sum_i (h_i - h_{\text{target}})^2{% end %} (aggregate altitude error across the swarm). With {% katex() %}\alpha = 0.5\ \text{s}^{-1}{% end %} *(illustrative value)* and \\(N = 10\\) *(illustrative value)* {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %} samples for the \\(\dot{V}\\) estimate, each learning cycle costs 10 scalar comparisons per drone *(theoretical bound under illustrative parameters)*. Basin occupancy below 0.95 *(illustrative value)* triggers a learning-rate rollback.

The SOE and Lyapunov constraints must be configured before the first stress event and never calibrated from observed stress outcomes. A system that derives \\([\theta_{\min}, \theta_{\max}]\\) and \\(\alpha\\) from early partition data can enter a regime where the bounds themselves track toward instability, because the early data reflects the unprotected learning trajectory. The boundary conditions must come from domain analysis of the physical system, never from the learning history.

<span id="def-psi"></span>

**Definition: Composite Confidence Score (\\(\Psi(t)\\))**

The composite confidence score \\(\Psi(t) \in [0, 1]\\) aggregates evidence of system predictability at time \\(t\\):

{% katex(block=true) %}
\Psi(t) = w_1 \cdot \Psi_{\text{model}}(t) + w_2 \cdot \Psi_{\text{sensor}}(t) + w_3 \cdot \Psi_{\text{action}}(t)
{% end %}

where:
- \\(\Psi_{\text{model}}(t)\\) = normalized CBF stability margin {% katex() %}\rho_q(t) / \rho_{\max}{% end %}
- \\(\Psi_{\text{sensor}}(t)\\) = fraction of non-P\_CRITICAL sensors in the active sensor set
- \\(\Psi_{\text{action}}(t)\\) = empirical healing success rate over the last \\(W_{\Psi}\\) ticks
- Weights {% katex() %}w_1 = 0.5, w_2 = 0.3, w_3 = 0.2{% end %} *(illustrative value)*, summing to 1 and calibrated for {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}/{% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} configurations

**AES threshold**: \\(\Psi_{\text{AES}} = 0.4\\) *(illustrative value)*. AES activates when ALL three axes simultaneously exceed their respective thresholds for two consecutive evaluation cycles (AND-combined with hysteresis): battery below \\(E_{\text{min}}\\), partition \\(T_{\text{acc}}\\) beyond P95 Weibull, AND {% katex() %}\Psi(t) < \Psi_{\text{AES}}{% end %}. Any single axis exceeding its threshold triggers heightened monitoring, not AES entry.

<span id="def-state-cube"></span>

**Definition: Decision State Cube**

The Decision State Cube {% katex() %}(C, R, A) \in \mathcal{C} \times \mathcal{R} \times \mathcal{A}{% end %} characterizes the operating context for each decision epoch:
- {% katex() %}C \in \{\text{DENIED}, \text{DEGRADED}, \text{CONNECTED}\}{% end %}: connectivity regime ({% term(url="@/blog/2026-01-15/index.md#def-6", def="Operating mode: Connected, Degraded, Intermittent or Denied") %}Definition 6{% end %} in [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md))
- \\(R \in [0, 1]\\): normalized remaining resource budget (battery \\(\times\\) compute headroom)
- \\(A \in \\{0, 1\\}\\): adversarial activity indicator (1 if the non-stationarity detector ({% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %}) has fired within the last \\(W_A\\) ticks)

Each arm selection policy, safe action filter, and escalation decision in this framework is indexed by the current cube position \\((C, R, A)\\). The Autonomic Emergency State (AES) corresponds to the cube corner {% katex() %}C = \text{DENIED},\; R < R_{\min},\; \Psi < \Psi_{\text{AES}}{% end %}, the intersection of all three threat axes simultaneously breached.

**Compound Failure Transition Sequence**

When multiple threat axes degrade together, the system follows an ordered transition sequence. When the first axis is breached (any single threshold crossed), it enters heightened monitoring, doubles the MAPE-K tick rate and logs the breach. When a second axis is breached, it activates the Safe Action Filter for all non-safety-critical decisions and freezes the bandit's arm set at the current \\(K_\text{eff}\\). When the third axis is breached (battery below \\(E_\text{min}\\), partition \\(T_\text{acc}\\) beyond P95 Weibull, and confidence {% katex() %}\Psi < \Psi_\text{AES}{% end %}), it enters the Autonomic Emergency State. This sequence prevents the AES from activating on two-axis compound failures that are recoverable, while ensuring the full three-axis compound is always escalated.

*Safe Action Filter disposition in AES: on AES entry, the Safe Action Filter ({% term(url="#def-89", def="Filter that blocks actions past the gain-delay limit") %}Definition 89{% end %}) switches to Locked mode. It stops evaluating reward signals and passes only the emergency-mode arm's action. The EXP3-IX weight update loop is suspended. The filter resumes normal evaluation (Gating mode) when AES conditions are cleared. AES exit requires {% katex() %}\Psi(t) \geq \Psi_{\text{AES}}{% end %} AND all axes below threshold for one full evaluation window, meaning resource \\(R(t) > R_\text{min}\\), HLC validity restored, and {% katex() %}\Psi(t) > \Psi_\text{AES}{% end %} for two consecutive evaluation ticks.*

*Resource-starved escape hatch: resource constraints (CPU throttle or battery below \\(E_\text{min}\\)) can leave fewer than \\(N_\text{min} = 3\\) *(illustrative value)* evaluation ticks inside a \\(W_\text{max} = 60\\) seconds *(illustrative value)* window. Then the condition-evaluation loop cannot run and the three-condition exit test cannot be satisfied. In this case the system defaults to the safe conservative action ({% term(url="#def-89", def="Filter that blocks actions past the gain-delay limit") %}Definition 89{% end %}, Safe Action Filter) and exits the AES after \\(W_\text{max}\\) regardless of condition satisfaction. This prevents resource exhaustion from creating a permanent stuck state in which AES cannot be exited because the ticks needed to verify the exit conditions cannot run.*

### Game-Theoretic Extension: Anti-Fragility as an Evolutionarily Stable Strategy

Evolutionary game theory gives a stronger reason to build {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} in. In a fleet where nodes copy better-performing neighbors' policies, the {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} policy is an **Evolutionarily Stable Strategy (ESS)**: it cannot be invaded by fragile alternatives.

The ESS condition requires that the {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} policy \\(\theta^\*\\) satisfies {% katex() %}f(\theta^*, \theta^*) \geq f(\theta', \theta^*){% end %} for all {% katex() %}\theta' \neq \theta^*{% end %}, with strict inequality against any fragile mutant. Stress events eventually occur, and {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} policies convert them into gains while fragile ones do not.

The argument needs {% katex() %}\mathbb{E}[\text{mission duration}] \cdot \mu_{\text{stress}} > 1{% end %}, an expected count of stress events per mission above 1. This is a modeling condition, stated without derivation. For shorter deployments, a fragile policy maximizing immediate performance may dominate.

The practical implication is to weight {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %}-propagated policy updates by {% katex() %}\mathbb{A}{% end %}: nodes with higher {% katex() %}\mathbb{A}{% end %} propagate their parameters more aggressively {{ cite(ref="6", title="Bonabeau et al. (1999). Swarm Intelligence") }}. {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragile{% end %} policies spread faster through the fleet, as the ESS argument predicts under selection pressure.

The concept of {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %}, formalized by Nassim Nicholas Taleb {{ cite(ref="4", title="Taleb (2012). Antifragile: Things That Gain From Disorder") }}, distinguishes three responses to stress:

<style>
#tbl_fragility + table th:first-of-type { width: 20%; }
#tbl_fragility + table th:nth-of-type(2) { width: 25%; }
#tbl_fragility + table th:nth-of-type(3) { width: 25%; }
#tbl_fragility + table th:nth-of-type(4) { width: 30%; }
</style>
<div id="tbl_fragility"></div>

| Category | Response to Stress | Example | Mathematical Signature |
| :--- | :--- | :--- | :--- |
| **Fragile** | Breaks, degrades | Porcelain cup | Concave: {% katex() %}\frac{d^2P}{d\sigma^2} < 0{% end %} |
| **Resilient** | Returns to baseline | Rubber ball | Linear: {% katex() %}\frac{d^2P}{d\sigma^2} = 0{% end %} |
| **Anti-fragile** | Improves beyond baseline | Muscle, immune system | Convex: {% katex() %}\frac{d^2P}{d\sigma^2} > 0{% end %} |

The three archetypes map to distinct curvatures of the performance function {% katex() %}P_{\text{perf}}(\sigma){% end %}, where \\(P_0\\) is baseline performance. Fragile is concave ({% katex() %}d^2P_{\text{perf}}/d\sigma^2 < 0{% end %}), resilient is linear, and {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} is convex ({% katex() %}d^2P_{\text{perf}}/d\sigma^2 > 0{% end %}, as in {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Definition 79{% end %}).

**Visual Comparison of Response Types**:

The chart below plots performance against stress magnitude for each archetype. The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} curve rises above baseline at moderate stress before turning down at extreme stress, and the fragile curve falls from the start.

<div style="margin:1.5em 0;">
<canvas id="chart-stress-response"
        aria-label="Animated chart: System Response to Stress comparing fragile, resilient, and anti-fragile curves"
        width="700" height="440"
        style="width:100%;height:auto;border:1px solid #e0e0e0;border-radius:4px;background:#fff;"></canvas>
<script>
(function(){
  var canvas = document.getElementById('chart-stress-response');
  var ctx = canvas.getContext('2d');
  var W = canvas.width, H = canvas.height;
  var M = {top:50, right:20, bottom:80, left:68};
  var pw = W - M.left - M.right, ph = H - M.top - M.bottom;
  var xMax = 10, yMin = 0, yMax = 160;
  var series = [
    { label:'Fragile (concave)',    color:'#e53935', vals:[100,98,92,82,68,50,28,2,0,0,0] },
    { label:'Resilient (flat)',     color:'#1976d2', vals:[100,100,100,100,100,100,100,100,100,100,100] },
    { label:'Anti-fragile (convex)',color:'#2e7d32', vals:[100,102,108,118,130,140,145,142,130,110,80] }
  ];
  function tx(s){ return M.left + (s/xMax)*pw; }
  function ty(p){ return M.top + ph - ((p-yMin)/(yMax-yMin))*ph; }
  function drawGrid(){
    ctx.textAlign='right'; ctx.textBaseline='middle';
    ctx.font='12px sans-serif'; ctx.fillStyle='#555';
    for(var p=0;p<=150;p+=25){
      var y=ty(p);
      ctx.strokeStyle=p===100?'#ccc':'#eee'; ctx.lineWidth=p===100?1.2:0.8;
      ctx.beginPath(); ctx.moveTo(M.left,y); ctx.lineTo(M.left+pw,y); ctx.stroke();
      ctx.fillText(p,M.left-8,y);
    }
    ctx.textAlign='center'; ctx.textBaseline='top';
    for(var s=0;s<=10;s+=2){
      var x=tx(s);
      ctx.strokeStyle='#eee'; ctx.lineWidth=0.8;
      ctx.beginPath(); ctx.moveTo(x,M.top); ctx.lineTo(x,M.top+ph); ctx.stroke();
      ctx.fillStyle='#555'; ctx.fillText(s,x,M.top+ph+8);
    }
    ctx.strokeStyle='#333'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(M.left,M.top); ctx.lineTo(M.left,M.top+ph); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(M.left,M.top+ph); ctx.lineTo(M.left+pw,M.top+ph); ctx.stroke();
    ctx.fillStyle='#333'; ctx.font='bold 13px sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='bottom';
    ctx.fillText('Stress Magnitude \u03c3',M.left+pw/2,M.top+ph+44);
    ctx.save(); ctx.translate(16,M.top+ph/2); ctx.rotate(-Math.PI/2);
    ctx.textBaseline='middle'; ctx.fillText('Performance P(\u03c3)',0,0); ctx.restore();
    ctx.font='bold 14px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='top';
    ctx.fillText('System Response to Stress',M.left+pw/2,10);
  }
  function drawLegend(){
    ctx.font='12px sans-serif';
    var sw=24, sg=8, ig=28, totalW=0;
    for(var i=0;i<series.length;i++){
      totalW+=sw+sg+ctx.measureText(series[i].label).width;
      if(i<series.length-1) totalW+=ig;
    }
    var lx=M.left+(pw-totalW)/2, ly=M.top+ph+58;
    ctx.textBaseline='middle';
    for(var i=0;i<series.length;i++){
      ctx.strokeStyle=series[i].color; ctx.lineWidth=2.5;
      ctx.beginPath(); ctx.moveTo(lx,ly); ctx.lineTo(lx+sw,ly); ctx.stroke();
      lx+=sw+sg;
      ctx.fillStyle='#333'; ctx.textAlign='left';
      ctx.fillText(series[i].label,lx,ly);
      lx+=ctx.measureText(series[i].label).width+ig;
    }
  }
  function drawSeries(maxX){
    for(var si=0;si<series.length;si++){
      var vals=series[si].vals;
      ctx.strokeStyle=series[si].color; ctx.lineWidth=2.5;
      ctx.lineJoin='round'; ctx.lineCap='round';
      ctx.beginPath();
      var started=false;
      for(var i=0;i<vals.length;i++){
        if(i>maxX) break;
        var x=tx(i),y=ty(vals[i]);
        if(!started){ctx.moveTo(x,y);started=true;}else{ctx.lineTo(x,y);}
      }
      var fi=Math.floor(maxX);
      if(fi<vals.length-1&&maxX<xMax){
        var frac=maxX-fi;
        ctx.lineTo(tx(fi)+frac*(tx(fi+1)-tx(fi)), ty(vals[fi]+frac*(vals[fi+1]-vals[fi])));
      }
      ctx.stroke();
    }
  }
  var startTime=null, DURATION=2800;
  function frame(ts){
    if(!startTime) startTime=ts;
    var t=Math.min(1,(ts-startTime)/DURATION);
    var ease=t<0.5?2*t*t:-1+(4-2*t)*t;
    ctx.clearRect(0,0,W,H); drawGrid(); drawSeries(ease*xMax); drawLegend();
    if(t<1) requestAnimationFrame(frame);
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(e,o){if(e[0].isIntersecting){o.disconnect();requestAnimationFrame(frame);}},{threshold:0.2}).observe(canvas);
  } else { requestAnimationFrame(frame); }
})();
</script>
</div>

The three curves separate quickly. Fragile systems (red) degrade quadratically: small stresses cause small degradation, but the losses compound. Resilient systems (blue) hold baseline, absorbing stress without gaining from it. {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragile{% end %} systems (green) improve with moderate stress, but the improvement is bounded, and extreme stress (\\(\sigma > \sigma^\*\\)) eventually causes degradation.

Real systems exhibit *bounded* {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %}: convex response for moderate stress \\(\sigma < \sigma^\*\\), transitioning to concave for extreme stress. Exercise strengthens muscle up to a point, and beyond that point it causes injury. The design goal is to keep the system operating in the convex regime where stress improves performance.

\\(\sigma_H\\) (destructive zone onset) is a measured physical property of the system, which the designer cannot choose. Calibrating it takes three steps. First, run \\(N \geq 30\\) *(illustrative value)* controlled stress trials at increasing \\(\sigma\\) values, recording \\(A = (P_1 - P_0)/\sigma\\) after each. Second, fit a quadratic to \\(A(\sigma)\\), whose root at \\(A = 0\\) is the empirical \\(\sigma_H\\). Third, set operational {% katex() %}\sigma_{\max} = 0.7 \cdot \sigma_H{% end %} as a 30% *(illustrative value)* safety margin.

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} measurement** (here \\(\sigma\\) is measured as partition duration in minutes): 30-day *(illustrative value)* chaos runs (visible in the {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} chart) showed \\(A > 0\\) for all partition durations up to 47 minutes *(illustrative value)*. \\(A\\) fell below zero at 52-minute *(illustrative value)* partitions, where the swarm loses spatial coherence beyond its drone fuel margin.

Empirical \\(\sigma_H \approx 50\\) min *(illustrative value)* yields {% katex() %}\sigma_{\max} = 35{% end %} min *(illustrative value)*. Any {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} scenario claiming {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} must verify that partition duration stays below 35 minutes *(illustrative value)*.

For systems without 30-day *(illustrative value)* historical data, start with {% katex() %}\sigma_{\max} = 10{% end %} min *(illustrative value)* and extend by 5 min *(illustrative value)* per deployment cycle until {% katex() %}A(\sigma_{\max}) < 0{% end %} is observed.

**Statistical validity of \\(A > 0\\) claims**: Measuring \\(A = (P_1 - P_0)/\sigma > 0\\) in a single trial gives a point estimate and tests nothing. The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} claim \\(A > 0\\) is an assertion about the true mean performance response, and a single trial has variance.

To claim statistically significant {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} at stress level \\(\sigma_k\\), apply a one-sample t-test against the null hypothesis \\(H_0: A \leq 0\\). Collect \\(N \geq 30\\) *(threshold: requires sufficient power for the one-sample t-test)* independent stress-recovery cycles at \\(\sigma_k\\), compute the sample mean \\(\bar{A}\\) and standard deviation \\(s_A\\), and reject \\(H_0\\) at 95% *(illustrative value)* confidence when {% katex() %}\bar{A} / (s_A / \sqrt{N}) > t_{0.05, N-1}{% end %}.

The 95% confidence lower bound on \\(A\\) is {% katex() %}\bar{A} - t_{0.05, N-1} \cdot s_A / \sqrt{N}{% end %}. Report this lower bound as the certified {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} coefficient, in place of \\(\bar{A}\\).

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} dataset**: \\(N = 30\\) *(illustrative value)* calibration partitions of 47 minutes *(illustrative value)*, run above the 35-minute operating limit and below \\(\sigma_H\\), give \\(\bar{A} = +0.18\\) *(illustrative value)* and \\(s_A = 0.09\\) *(illustrative value)*. The lower bound is {% katex() %}= 0.18 - 1.699 \times 0.09/\sqrt{30} \approx 0.18 - 0.028 = +0.152 > 0{% end %} *(illustrative value)*, confirming statistically significant {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %}. A system with \\(\bar{A} = +0.05\\) *(illustrative value)* and \\(s_A = 0.20\\) *(illustrative value)* at \\(N = 30\\) yields a negative lower bound and cannot claim certified {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} until more data or larger stress events arrive.

The diagram below partitions the stress axis into four operating zones, showing how performance trajectory and learning value shift as stress magnitude crosses each threshold.

{% mermaid() %}
flowchart LR
    subgraph "sigma < sigma_low"
        A["Insufficient Stress<br/>No learning signal<br/>Performance: Baseline"]
    end

    subgraph "sigma_low <= sigma < sigma*"
        B["Optimal Stress Zone<br/>Maximum learning<br/>Performance: Improving"]
    end

    subgraph "sigma* <= sigma < sigma_H"
        C["High Stress Zone<br/>Diminishing returns<br/>Performance: Plateau"]
    end

    subgraph "sigma >= sigma_H"
        D["Destructive Stress<br/>System damage<br/>Performance: Degrading"]
    end

    A -->|"Increase sigma"| B
    B -->|"Increase sigma"| C
    C -->|"Increase sigma"| D

    style A fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style B fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style C fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style D fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

**Anti-Fragility Zones** (derived from convexity analysis):

The performance slope {% katex() %}dP_{\text{perf}}/d\sigma{% end %} is governed by information gain {% katex() %}I(\sigma) = -\log_2 P(\text{event}|\sigma){% end %} and learning rate \\(\eta(\sigma)\\):

{% katex(block=true) %}
dP_{\text{perf}}/d\sigma = \eta(\sigma) \cdot I(\sigma) \cdot \text{sign}(\nabla_\theta U)
{% end %}

This formula determines the operating zone. The **Insufficient Stress zone** (\\(\sigma < \sigma_L\\)) provides near-zero information gain from common events, so the system stagnates without adaptive signal. The **Anti-Fragile Zone** ({% katex() %}\sigma_L \leq \sigma < \sigma^*{% end %}) is the operational sweet spot where rare events yield maximum information and the performance slope is strictly positive.

The **High Stress Zone** ({% katex() %}\sigma^* \leq \sigma < \sigma_H{% end %}) shows diminishing returns as information saturates and the slope flattens. The **Brittle Zone** ({% katex() %}\sigma \geq \sigma_H{% end %}) exceeds recovery capacity: information is saturated but capacity-limited, the slope turns negative, and continued exposure causes irreversible degradation. Thresholds {% katex() %}\sigma_L, \sigma^*, \sigma_H{% end %} depend on system capacity and learning mechanism.

**Critical warning**: In the destructive zone ({% katex() %}\sigma \geq \sigma_H{% end %}), the {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} coefficient {% katex() %}\mathbb{A} = (P_1 - P_0)/\sigma{% end %} becomes **negative**. The system is no longer {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %}. It is fragile. Continued stress exposure causes permanent degradation and teaches nothing. Systems must detect when \\(\sigma\\) approaches \\(\sigma_H\\) and either shed load or enter protective shutdown. The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} framework provides no benefit in the destructive zone, where standard resilience (minimize damage) applies.

The architecture should do three things. It should expose the system to the optimal stress zone regularly, through chaos engineering or operational deployment. It should avoid the destructive zone through graceful degradation and \\(\sigma_H\\) detection. And it should maximize information extraction when stress occurs.

**Anti-Fragility Coefficient Over Time**:

The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} coefficient {% katex() %}\mathbb{A}{% end %} evolves as the system accumulates stress exposure and learning:

The chart below tracks {% katex() %}\mathbb{A}{% end %} as a percentage of its design ceiling across 30 days of {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} operation, animating the learning curve from zero to 95% of that ceiling.

<div style="margin:1.5em 0;">
<canvas id="chart-antifragility"
        aria-label="Animated chart: Anti-Fragility Coefficient Evolution over 30 days for RAVEN deployment"
        width="700" height="380"
        style="width:100%;height:auto;border:1px solid #e0e0e0;border-radius:4px;background:#fff;"></canvas>
<script>
(function(){
  var canvas = document.getElementById('chart-antifragility');
  var ctx = canvas.getContext('2d');
  var W = canvas.width, H = canvas.height;
  var M = {top:50, right:50, bottom:58, left:80};
  var pw = W-M.left-M.right, ph = H-M.top-M.bottom;
  var xMax = 30, yMin = 0, yMax = 105;
  var pts = [[0,0],[5,40],[10,65],[15,78],[20,88],[25,93],[30,95]];
  function tx(d){ return M.left+(d/xMax)*pw; }
  function ty(v){ return M.top+ph-((v-yMin)/(yMax-yMin))*ph; }
  function interp(d){
    for(var i=0;i<pts.length-1;i++){
      if(d>=pts[i][0]&&d<=pts[i+1][0]){
        var t=(d-pts[i][0])/(pts[i+1][0]-pts[i][0]);
        return pts[i][1]+t*(pts[i+1][1]-pts[i][1]);
      }
    }
    return pts[pts.length-1][1];
  }
  function drawGrid(){
    ctx.textAlign='right'; ctx.textBaseline='middle';
    ctx.font='12px sans-serif'; ctx.fillStyle='#555';
    for(var v=0;v<=100;v+=20){
      var y=ty(v);
      ctx.strokeStyle='#eee'; ctx.lineWidth=0.8;
      ctx.beginPath(); ctx.moveTo(M.left,y); ctx.lineTo(M.left+pw,y); ctx.stroke();
      ctx.fillText(v+'%',M.left-8,y);
    }
    ctx.textAlign='center'; ctx.textBaseline='top';
    for(var d=0;d<=30;d+=5){
      var x=tx(d);
      ctx.strokeStyle='#eee'; ctx.lineWidth=0.8;
      ctx.beginPath(); ctx.moveTo(x,M.top); ctx.lineTo(x,M.top+ph); ctx.stroke();
      ctx.fillStyle='#555'; ctx.fillText(d,x,M.top+ph+8);
    }
    ctx.strokeStyle='#333'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(M.left,M.top); ctx.lineTo(M.left,M.top+ph); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(M.left,M.top+ph); ctx.lineTo(M.left+pw,M.top+ph); ctx.stroke();
    ctx.fillStyle='#333'; ctx.font='bold 13px sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='bottom';
    ctx.fillText('Days',M.left+pw/2,H-4);
    ctx.save(); ctx.translate(18,M.top+ph/2); ctx.rotate(-Math.PI/2);
    ctx.textBaseline='middle'; ctx.fillText('A as % of theoretical maximum',0,0); ctx.restore();
    ctx.font='bold 14px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='top';
    ctx.fillText('Anti-Fragility Coefficient Evolution \u2014 RAVEN 30-day deployment',M.left+pw/2,10);
  }
  function drawCurve(dayFrac){
    var STEPS=300;
    ctx.strokeStyle='#2e7d32'; ctx.lineWidth=2.5; ctx.lineJoin='round'; ctx.lineCap='round';
    ctx.beginPath();
    for(var s=0;s<=STEPS;s++){
      var d=(dayFrac/STEPS)*s; if(d>dayFrac) break;
      var x=tx(d),y=ty(interp(d));
      if(s===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.stroke();
    var cv=interp(dayFrac), cx=tx(dayFrac), cy=ty(cv);
    ctx.fillStyle='#2e7d32';
    ctx.beginPath(); ctx.arc(cx,cy,5,0,2*Math.PI); ctx.fill();
    var label='Day '+Math.round(dayFrac)+': '+Math.round(cv)+'%';
    ctx.fillStyle='#1a1a1a'; ctx.font='bold 12px sans-serif';
    ctx.textAlign=cx>M.left+pw*0.7?'right':'left';
    ctx.textBaseline='bottom';
    ctx.fillText(label,ctx.textAlign==='right'?cx-10:cx+10,cy-6);
    ctx.font='11px sans-serif'; ctx.fillStyle='#666'; ctx.textAlign='center'; ctx.textBaseline='top';
    if(dayFrac>=10) ctx.fillText('Rapid learning',tx(5),ty(18));
    if(dayFrac>=20) ctx.fillText('Diminishing returns',tx(15),ty(18));
    if(dayFrac>=28) ctx.fillText('Asymptotic',tx(27),ty(18));
  }
  var startTime=null, DURATION=3500;
  function frame(ts){
    if(!startTime) startTime=ts;
    var t=Math.min(1,(ts-startTime)/DURATION);
    var ease=1-Math.pow(1-t,2.5);
    ctx.clearRect(0,0,W,H); drawGrid(); drawCurve(ease*xMax);
    if(t<1) requestAnimationFrame(frame);
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(e,o){if(e[0].isIntersecting){o.disconnect();requestAnimationFrame(frame);}},{threshold:0.2}).observe(canvas);
  } else { requestAnimationFrame(frame); }
})();
</script>
</div>

The coefficient evolution ({% katex() %}\mathbb{A}_{\max} = 0.40{% end %} = 100%) follows a characteristic learning curve. At day 0, {% katex() %}\mathbb{A} = 0{% end %} because the system has no operational learning. Over days 1 to 10, rapid improvement reaches 65% of maximum as the first stress events (2 partitions, 1 drone loss) provide high-value information. Over days 10 to 20, improvement continues with diminishing returns and reaches 88% of maximum as the easy optimizations are captured. Over days 20 to 30, the coefficient approaches its maximum (93% to 95%), because the remaining improvements require rarer events.

For edge systems, stress includes partition events (connectivity disruption), resource scarcity (power, bandwidth, compute), adversarial interference (jamming, spoofing), component failure (drone loss, sensor degradation), and environmental variation (terrain, weather).

A **resilient** edge system survives these stresses and returns to baseline. An **{% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %}** edge system uses these stresses to improve its future performance. These require different architectural choices.

### Anti-Fragility in Technical Systems

How can engineered systems exhibit {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} when biological systems achieve it through millions of years of evolution?

The mechanism is **information extraction from stress events**. Every failure, partition, or degradation carries information about the system's true operating envelope. {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragile{% end %} architectures are designed to capture this information and incorporate it into future behavior.

Four mechanisms enable {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} in technical systems. Learning updates models from failure data: connectivity models become more accurate with each partition event, anomaly detectors calibrate with each detected and confirmed anomaly, and healing policies refine success probability estimates with each action. Adaptation adjusts parameters based on observed conditions: formation spacing adapts to terrain-specific radio propagation, timeout thresholds adapt to observed network latency distributions, and resource budgets adapt to observed consumption patterns. Evolution replaces components with better variants: alternative algorithms compete (stress reveals which performs better), redundant pathways prove their value during primary pathway failure, and component designs improve based on failure mode analysis. Pruning removes unnecessary complexity revealed by stress: features unused during stress can be eliminated, fallback mechanisms that never activated can be simplified, and coordination overhead that stress exposed as unnecessary can be removed.

**Stress is information to extract as well as a threat to survive**. Partition events teach connectivity patterns, drone losses expose failure modes, and adversarial jamming episodes reveal adversary tactics. An {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} system captures these lessons.

The immune system gives the analogy: exposure to pathogens creates antibodies that provide future protection. At the edge, exposure to jamming creates detector signatures that provide future jamming detection. Biological immunity evolved over millions of years, and edge {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} must be *designed*, with the mechanisms for learning from stress built in on purpose.

The four mechanisms (learning, adaptation, evolution, pruning) all operate inside the same SOE-constrained safety wrapper:

{% mermaid() %}
graph TD
    subgraph LP["Learning Phase"]
        A["Stress event σ"] --> B["Compute gradient ∇U"]
        B --> C{"SOE bounds check<br/>is ‖Δθ‖ within δ_safe?"}
        C -->|"Exceeds bound"| D["Scale Δθ to δ_safe"]
    end

    subgraph SC["Stability Check"]
        E["Apply update θ + Δθ"]
        E --> F{"Lyapunov check<br/>is dV/dt ≤ −αV?"}
        F -->|"Fails"| G["Revert to θ_prev"]
        F -->|"Passes"| H["Accept update"]
    end

    subgraph OUT["Outcome"]
        G --> I["Log failure mode"]
        H --> J["Update P₁ estimate"]
        I --> K["Continue operation"]
        J --> K
    end

    C -->|"Within bound"| E
    D --> E

    style C fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style F fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style H fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

SOE acts as the first guardrail: every update is magnitude-checked before being applied. The Lyapunov criterion is the second: stability is verified against observed trajectory data before the update is committed. Both checks add one \\(O(d)\\) inner product to the learning step, where \\(d\\) is parameter dimension.

> **Cognitive Map**: The anti-fragility definition section establishes the theoretical foundation and its safety constraints. The convexity condition (\\(d^2P/d\sigma^2 > 0\\)) defines what anti-fragility *is*. The parameter update gradient ({% katex() %}\theta_{t+1} = \theta_t + \eta \nabla_\theta U{% end %}) defines how the system *learns* from stress. The Safe Operating Envelope and Lyapunov criterion together define what *prevents* the learning from diverging. The game-theoretic extension argues that, once established, an anti-fragile policy cannot be invaded by fragile ones, because it is an Evolutionarily Stable Strategy when stress events occur more than once per mission.

---

## Stress as Information

Normal operation hides system structure. Dependencies between components are only visible when they fail. A backup radio that shares a power bus with the primary provides zero redundancy during the power transients it was supposed to guard against, and logs of successful operations cannot reveal this. Treating stress events as information sources resolves this. The {% term(url="#prop-57", def="Information in a stress event is minus log of its probability") %}stress-information duality{% end %} measures an event by {% katex() %}I = -\log_2 P(\text{failure}){% end %}, so rare failures carry the most learning signal. Design the system to log comprehensively on every stress event, weight parameter updates by information content, and inject deliberate failures (chaos engineering) to surface hidden dependencies before they cause production incidents.

The duality applies to stationary environments. In adversarial settings, an opponent can manipulate {% katex() %}P(\text{failure}){% end %}, making previously rare failures common, which inflates apparent event frequency and reduces Shannon surprise. In contested environments, identify high-value learning events with the adversarial non-stationarity detector ({% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %}) and treat rarity as one input among several.

### Failures Reveal Hidden Dependencies

Normal operation is a poor teacher. When everything works, dependencies remain invisible. Components interact through well-defined interfaces, messages flow through established channels, and the system behaves as designed. This smooth operation provides no information about what would happen if components *failed* to interact correctly. Stress supplies that information.

{% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} vehicle 4 experienced a power system transient during a partition event. The post-incident analysis revealed a hidden dependency: the backup radio shared a power bus with the primary radio. Both radios failed simultaneously because a transient on the shared bus affected both units. Under normal operation, this dependency was invisible because both radios drew power successfully. Under stress, both radios failed together and the redundancy disappeared at the moment it was needed.

The same pattern, a hidden shared resource that makes two ostensibly independent components fail together, appears across all system types, as the following examples illustrate.

<style>
#tbl_hidden_deps + table th:first-of-type { width: 25%; }
#tbl_hidden_deps + table th:nth-of-type(2) { width: 35%; }
#tbl_hidden_deps + table th:nth-of-type(3) { width: 40%; }
</style>
<div id="tbl_hidden_deps"></div>

| Scenario | Hidden Dependency | Revealed By |
| :--- | :--- | :--- |
| CONVOY vehicle 4 | Primary/backup radio share power bus | Power transient |
| RAVEN cluster | All drones use same GPS constellation | GPS denial attack |
| {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh under jamming") %}OUTPOST{% end %} mesh | Two paths share single relay node | Relay failure |
| Cloud failover | Primary/secondary share DNS provider | DNS outage |

<span id="prop-57"></span>
**Stress-Information Duality.** The information content of a stress event falls as its probability rises, and equals the Shannon self-information of the event. Rare failures teach the system far more than frequent ones, and a once-per-year {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh under jamming") %}OUTPOST{% end %} relay loss carries roughly three to five times *(illustrative value)* the learning signal of a daily packet hiccup.

{% katex(block=true) %}
I(\text{failure}) = -\log_2 P(\text{failure})
{% end %}

The formula gives the information content (bits) of each stress event as {% katex() %}I = -\log_2 P(\text{event}){% end %}. Parameter updates weighted by {% katex() %}I(\text{event})/I_{\max}{% end %} after each stress event concentrate the adaptation budget on rare, high-information failures and spend little of it on frequent low-information events. Reliable estimation of {% katex() %}P(\text{event}){% end %} requires at least 30 *(illustrative value)* historical events per class, and {% katex() %}I_{\max} = \log_2(1/P_{\min}){% end %} normalizes against the rarest observed event type. Update rules weighted by \\(I\\) in place of event count therefore calibrate faster from rare stress events.

{% katex() %}I(\text{failure}) = -\log_2 P(\text{failure}){% end %} is Shannon self-information, the number of bits needed to encode the surprise of seeing this event. A failure that occurs 50% of the time (\\(P = 0.5\\)) carries 1 bit, because the system already expected it. A failure with probability {% katex() %}10^{-1}{% end %} carries 3.3 bits, and one that occurs once in 1000 times (\\(P = 0.001\\)) carries about 10 bits, a sign that the system's model of the world was significantly wrong. In practice, analysis time should be allocated in proportion to \\(I\\) and never spread evenly across every alarm.

> **Empirical status**: The \\(3{-}5\\times\\) *(illustrative value)* weighting multiplier cited above is a rule of thumb derived from logarithmic spacing of typical edge-system event frequencies. The exact ratio depends on the observed event-rate distribution of a specific deployment and should be calibrated from at least 30 events per class.

The statement is Shannon's definition of self-information, \\(I(x) = -\log P(x)\\), the standard measure of surprise at observing event \\(x\\), applied to stress events. Each failure teaches the anti-fragility layer something it could not learn from steady-state observation, which is why fault injection (like FAILSTREAM's chaos engineering) accelerates learning as well as testing.

*The information measure assumes {% katex() %}P(\text{failure}){% end %} is drawn from a stationary distribution. In adversarial settings, the adversary controls the jamming schedule and can drive {% katex() %}P(\text{failure}){% end %} from {% katex() %}10^{-3}{% end %} to {% katex() %}10^{-1}{% end %}. That cuts Shannon surprise to one third while increasing actual impact, so the learning system deprioritizes its most dangerous threats. Contested environments should use the action-correlation CUSUM ({% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %}) for real-time prioritization. There the adversarial signature is correlation between defender actions and \\(Q\\)-changes.*

**Rare-event capture.** {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragile{% end %} systems should systematically capture and analyze rare events, as these provide the highest-value learning opportunities per occurrence.

**Design principle**: Instrument stress events comprehensively. When things break, log system state immediately before failure, the sequence of events that led there, components involved in the cascade, recovery actions attempted and their results, and the final state after recovery or degradation.

This logging creates the dataset for post-hoc analysis and model improvement. The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} system treats every failure as a learning opportunity.

### Partition Behavior Exposes Assumptions

Every distributed system embodies implicit coordination assumptions. Developers make them unconsciously, and partition events test them empirically.

{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}'s original design assumed: "At least one drone in the swarm has GPS lock at all times." No document stated this assumption, but the navigation algorithms depended on it. During a combined partition-and-GPS-denial event, the assumption was violated. No drone had GPS lock. The navigation algorithms failed to converge.

Post-incident analysis documented the assumption and its failure mode. The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} response implemented three changes. GPS availability is now tracked explicitly (each drone reports GPS status, and the swarm maintains a fleet-wide GPS availability estimate). Fallback navigation using inertial navigation with terrain matching was added as a backup. Chaos engineering exercises now deliberately violate the assumption to test boundary conditions.

<span id="scenario-failstream"></span>

### Commercial Application: {% term(url="#scenario-failstream", def="Fault-injection platform for a streaming service") %}FAILSTREAM{% end %} Production Fault Injection

{% term(url="#scenario-failstream", def="Fault-injection platform for a streaming service") %}FAILSTREAM{% end %} implements chaos engineering for a streaming service. Without waiting for production failures, {% term(url="#scenario-failstream", def="Fault-injection platform for a streaming service") %}FAILSTREAM{% end %} deliberately injects failures, converting random stress into systematic learning.

Traditional reliability engineering minimizes failures. Chaos engineering induces failures in controlled conditions to discover failure modes before production incidents. The system learns from deliberate stress ({% katex() %}\mathbb{A} > 0{% end %} for induced failures) as well as from accidental stress.

**{% term(url="#scenario-failstream", def="Fault-injection platform for a streaming service") %}FAILSTREAM{% end %} failure injection categories**: The six rows below span process, availability zone, region, network, dependency, and state failure classes. The Learning Target column identifies the specific system behavior each injection is designed to exercise.

<style>
#tbl_chaos_categories + table th:first-of-type { width: 22%; }
#tbl_chaos_categories + table th:nth-of-type(2) { width: 30%; }
#tbl_chaos_categories + table th:nth-of-type(3) { width: 25%; }
#tbl_chaos_categories + table th:nth-of-type(4) { width: 23%; }
</style>
<div id="tbl_chaos_categories"></div>

| Category | Injection Method | Learning Target | Frequency |
| :--- | :--- | :--- | :--- |
| Instance failure | Terminate random compute instances | Auto-scaling, load balancing | Continuous (business hours) |
| Availability zone | Block traffic to entire AZ | Multi-AZ failover | Weekly |
| Region failure | Simulate region outage | Cross-region routing | Monthly |
| Network partition | Inject latency/packet loss | Timeout tuning, retry logic | Daily |
| Dependency failure | Block calls to downstream service | Circuit breakers, fallbacks | Continuous |
| State corruption | Inject invalid cache entries | Validation, recovery | Weekly |

**The improvement loop**: Each chaos experiment follows a structured protocol. Both paths (hypothesis confirmed and hypothesis refuted) feed back into new hypotheses, so every experiment contributes to learning.

{% mermaid() %}
graph LR
    H["Form Hypothesis<br/>'System handles X'"] --> E["Execute Experiment<br/>Inject failure X"]
    E --> O["Observe Behavior<br/>Metrics, logs, user impact"]
    O --> A{"Hypothesis<br/>Validated?"}
    A -->|"Yes"| C["Confidence Increased<br/>Document resilience"]
    A -->|"No"| F["Fix Discovered<br/>Implement improvement"]
    F --> R["Re-run Experiment<br/>Verify fix"]
    R --> C
    C --> H

    style H fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style F fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style C fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

**{% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragility{% end %} coefficient derivation**:

The chaos engineering {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} coefficient {% katex() %}\mathbb{A}_{\text{chaos}}{% end %} is the total reduction in mean time to recovery (MTTR) divided by the cumulative stress injected across all \\(N\\) experiments, where {% katex() %}\text{MTTR}_0{% end %} is the pre-program baseline and {% katex() %}\text{MTTR}_T{% end %} is the post-program measured value.

{% katex(block=true) %}
\mathbb{A}_{\text{chaos}} = \frac{\Delta \text{MTTR}}{N_{\text{exp}} \cdot \bar{\sigma}} = \frac{\text{MTTR}_0 - \text{MTTR}_T}{\sum_{i=1}^{N} \sigma_i}
{% end %}

where \\(\sigma_i\\) is the severity of experiment \\(i\\) (dimensionless, 0–1 scale), and {% katex() %}\mathbb{A}_{\text{chaos}}{% end %} has units of MTTR reduction per unit cumulative stress (minutes per stress-unit).

The assumption set {% katex() %}\mathcal{A}_{CE}{% end %} has three parts. Under \\(A_1\\), each experiment reveals at most one hidden dependency. Under \\(A_2\\), fixes are independent (no regression). Under \\(A_3\\), MTTR improvement is additive per fix.

Under {% katex() %}\mathcal{A}_{CE}{% end %}, the expected MTTR reduction is the product of the number of experiments, the per-experiment probability of discovering a fixable issue, and the average MTTR improvement each fix delivers.

{% katex(block=true) %}
\mathbb{E}[\Delta \text{MTTR}] = N_{\text{exp}} \cdot P(\text{discover}) \cdot \bar{\Delta}_{\text{fix}}
{% end %}

where {% katex() %}P(\text{discover}){% end %} is the probability each experiment reveals a fixable issue and {% katex() %}\bar{\Delta}_{\text{fix}}{% end %} is the average MTTR improvement per fix.

**Utility improvement**:

This formula gives the net gain from running the chaos experiment program: expected MTTR reduction converted to an availability dollar value, minus the cost of running each experiment.

{% katex(block=true) %}
\Delta U = \mathbb{E}[\Delta \text{MTTR}] \cdot V_{\text{availability}} - N_{\text{exp}} \cdot C_{\text{experiment}}
{% end %}

{% katex() %}\text{sign}(\Delta U) > 0{% end %} when {% katex() %}P(\text{discover}) \cdot \bar{\Delta}_{\text{fix}} \cdot V > C_{\text{experiment}}{% end %}, that is, the expected value of discovery exceeds the cost of experimentation.

**Stress-information capture architecture**: {% term(url="#scenario-failstream", def="Fault-injection platform for a streaming service") %}FAILSTREAM{% end %} captures maximum information from each experiment. The table below lists the six data categories recorded per experiment, the analytical purpose each serves, and how long each category is retained.

| Data Captured | Purpose | Retention |
| :--- | :--- | :--- |
| Pre-experiment metrics baseline | Establish normal behavior | 90 days |
| Experiment parameters | Reproducibility | Indefinite |
| System behavior during failure | Failure mode analysis | 30 days |
| Recovery timeline and actions | MTTR analysis | Indefinite |
| User impact metrics | Severity assessment | Indefinite |
| Post-experiment metrics | Verify recovery | 90 days |

**Graduated chaos**: {% term(url="#scenario-failstream", def="Fault-injection platform for a streaming service") %}FAILSTREAM{% end %} does not start with region-level failures. Its chaos engineering maturity levels progress from terminating individual instances at level 1 (minimal blast radius) through injecting network latency and packet loss at level 2 and killing dependent services at level 3. Higher levels add availability zone failures at level 4, region-level exercises at level 5, and multi-region multi-failure compound scenarios at level 6. Each level must demonstrate resilience before progressing. This graduated approach ensures the system handles basic failures before facing complex ones, the same prerequisite structure as the autonomic capability hierarchy.

**Edge parallel**: {% term(url="#scenario-failstream", def="Fault-injection platform for a streaming service") %}FAILSTREAM{% end %} demonstrates that {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} principles apply beyond tactical edge systems. The same mathematical framework (convex response to stress, information extraction from failures, learning loops) applies to cloud infrastructure, with the chaos experiments serving as controlled stress events.

The pattern generalizes: each stress event converts one implicit assumption into an explicit one, paired with a fallback that handles future violations.

{% katex(block=true) %}
\text{Implicit Assumption} + \text{Stress Event} \rightarrow \text{Explicit Assumption} + \text{Fallback Mechanism}
{% end %}

Common implicit assumptions in edge systems include "At least 50% of nodes are reachable at any time," "Message delivery latency never exceeds 5 seconds," "Power levels provide at least 30 minutes warning before failure," "Adversaries cannot physically access hardware," and "Clock drift between nodes stays below 100ms."

Each assumption represents a failure mode waiting to be exposed. {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragile{% end %} architectures document assumptions explicitly (written down and placed in architecture documents) and instrument assumption violations (logging when they are violated). They test assumptions deliberately through chaos engineering to verify fallback behavior, and learn from violations by updating models and mechanisms when assumptions fail.

### Recording Decisions for Post-Hoc Analysis

Autonomous systems make decisions. {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragile{% end %} autonomous systems *log* their decisions for later analysis. Every autonomous decision gets recorded with four elements: the context (what did the system know when it decided?), the options considered (what alternatives were evaluated?), the choice (what was selected and why?), and the outcome (what actually happened?).

This decision audit log enables supervised learning, in which models are trained to make better decisions from the outcomes of past decisions.

{% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh under jamming") %}OUTPOST{% end %} faced a communication decision during a jamming event. SATCOM was showing degradation with 90% *(illustrative value)* packet loss. HF radio was available but with lower bandwidth. The autonomous system chose HF for priority alerts based on expected delivery probability: SATCOM at 10% *(illustrative value)*, HF at 85% *(illustrative value)*. Alerts were delivered via HF in 12 seconds *(illustrative value)*. SATCOM entered complete denial 60 seconds *(illustrative value)* later, confirming jamming.

Post-incident analysis showed the HF choice was correct: SATCOM would have failed completely. This outcome reinforces the decision policy: "When SATCOM degradation exceeds 80% *(illustrative value)* and HF is available, switch to HF for priority traffic."

In {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} terms, **overrides are learning opportunities**. When human operators override autonomous decisions, that override carries information: either the autonomous decision was suboptimal and the model should be updated, or the autonomous decision was correct and the operator needs better visibility into system reasoning.

Both outcomes improve the system. Recording decisions and overrides enables this improvement loop.

> **Cognitive Map**: The stress-as-information section reframes failure events from costs to assets. The {% term(url="#prop-57", def="Information in a stress event is minus log of its probability") %}stress-information duality{% end %} provides the weighting function: allocate learning budget proportional to {% katex() %}-\log_2 P{% end %}. The hidden-dependency discovery process (instrument comprehensively, document assumptions, inject deliberate chaos) is the operational implementation. FAILSTREAM demonstrates the commercial pattern: systematic fault injection produces a known dependency map and a measurable MTTR improvement. The decision audit log at the end turns autonomous choices and human overrides into learning data.

---

## Adaptive Behavior Under Pressure

Under resource pressure, a system must decide what to drop, but design-time estimates of task importance are static. They cannot account for how actual mission context shifts which tasks matter most. Ranking tasks for shedding with a utility-per-cost priority function ({% katex() %}\text{Priority}(t) = U(t) \cdot P(t) / C(t){% end %}) addresses this, because operational outcomes update the utility estimates over time. Tasks that prove redundant in practice get lower utility scores, and tasks that prove critical get higher ones. The degradation hierarchy itself becomes adaptive.

Dynamic re-tiering and adaptive utility estimates require a feedback loop that must be correct before the next stress event. An incorrect utility estimate learned from one context may be wrong in a different context, so anti-fragile load shedding is only as good as the outcome labels it learns from.

### Intelligent Load Shedding

Not all load is equal. Under resource pressure, systems must prioritize, dropping low-value work to preserve high-value work. The open question is what to drop.

Intelligent load shedding requires a utility function. For each task \\(t\\), three values are needed: \\(U(t)\\) (utility value if the task completes successfully), \\(C(t)\\) (resource cost to complete the task), and \\(P(t)\\) (probability of successful completion).

The shedding priority is the utility-per-cost ratio:

{% katex(block=true) %}
\text{Priority}(t) = \frac{U(t) \cdot P(t)}{C(t)}
{% end %}

Tasks with the lowest priority are shed first. Tasks are shed in ascending priority order until {% katex() %}R_{\text{available}} \geq R_{\text{required}}{% end %}. If even shedding all non-critical tasks yields {% katex() %}R_{\text{available}} < R_{\mathcal{L}_0}{% end %}, the system transitions to {% katex() %}\mathcal{L}_0{% end %} survival mode regardless of task priorities.

{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} under power stress: the table shows five active tasks ranked by {% katex() %}\text{Priority}(t) = U(t) \cdot P(t) / C(t){% end %} with \\(P(t) = 1\\) for every task, and the two lowest-priority tasks are shed first to preserve mission-critical functions.

<style>
#tbl_shedding + table th:first-of-type { width: 30%; }
#tbl_shedding + table th:nth-of-type(2) { width: 15%; }
#tbl_shedding + table th:nth-of-type(3) { width: 15%; }
#tbl_shedding + table th:nth-of-type(4) { width: 15%; }
#tbl_shedding + table th:nth-of-type(5) { width: 25%; }
</style>
<div class="illustrative">

<div id="tbl_shedding"></div>

| Task | Utility | Cost (mW) | Priority | Decision |
| :--- | :--- | :--- | :--- | :--- |
| Threat detection | 100 | 500 | 0.20 | **Keep** (mission-critical) |
| Position reporting | 80 | 200 | 0.40 | **Keep** (fleet coherence) |
| HD video recording | 40 | 800 | 0.05 | **Shed** (reconstructible) |
| Environmental logging | 20 | 100 | 0.20 | Keep until severe stress |
| Telemetry detail | 10 | 150 | 0.07 | **Shed** (summary sufficient) |

</div>

In {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} terms, **stress reveals true priorities**. Design-time estimates of utility may be wrong. Operational stress shows which tasks *actually* matter. After several stress events, {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}'s utility estimates changed. HD video recording utility decreased because operators rarely used it, while environmental logging utility increased because it proved valuable for post-analysis.

The load shedding mechanism itself becomes {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %}, because stress improves the accuracy of the shedding decisions.

### Feature Degradation Hierarchies

Graceful degradation is well-established in reliable system design. The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} extension is to *learn* optimal degradation paths from operational experience.

The design-time degradation hierarchy for {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} maps each {% term(url="@/blog/2026-01-15/index.md#term-capability-level", def="Capability tier from survival to full integration") %}capability level{% end %} to the minimum connectivity threshold \\(C\\) that justifies it and the resource budget it consumes. Operational learning later revised several of these thresholds downward.

<style>
#tbl_degradation + table th:first-of-type { width: 15%; }
#tbl_degradation + table th:nth-of-type(2) { width: 40%; }
#tbl_degradation + table th:nth-of-type(3) { width: 20%; }
#tbl_degradation + table th:nth-of-type(4) { width: 25%; }
</style>
<div class="illustrative">

<div id="tbl_degradation"></div>

| Level | Capability | Connectivity | Resource Budget |
| :--- | :--- | :--- | :--- |
| L4 | Full capability: streaming video, ML analytics, prediction | \\(C \geq 0.8\\) | 100% |
| L3 | Summary reporting: compressed updates, basic analytics | \\(C \geq 0.5\\) | 60% |
| L2 | Threat alerts: detection only, minimal context | \\(C \geq 0.3\\) | 35% |
| \\(\mathcal{L}_1\\) | Position beacons: location and status only | \\(C \geq 0.1\\) | 15% |
| \\(\mathcal{L}_0\\) | Emergency distress: survival mode | Always | 5% |

</div>

Operational learning updates this hierarchy. After 30 days, the {% katex() %}\mathcal{L}_2{% end %} threshold was adjusted from 0.3 to 0.25 *(illustrative value)* because the swarm proved {% katex() %}\mathcal{L}_2{% end %}-capable at lower connectivity. The {% katex() %}\mathcal{L}_3{% end %} resource budget was reduced from 60% to 45% *(illustrative value)* when optimization found more efficient algorithms. A new intermediate level {% katex() %}\mathcal{L}_{2.5}{% end %} emerged covering threat alerts with abbreviated context.

The degradation ladder itself adapts based on observed outcomes. If {% katex() %}\mathcal{L}_2{% end %} alerts prove as effective as {% katex() %}\mathcal{L}_3{% end %} summaries for operator decision-making, the system learns that {% katex() %}\mathcal{L}_3{% end %}'s additional cost provides insufficient marginal value. Future resource pressure will skip directly from {% katex() %}\mathcal{L}_4{% end %} to {% katex() %}\mathcal{L}_2{% end %}.

### Quality-of-Service Tiers

Not all consumers of edge data are equal. QoS tiers allocate resources proportionally to consumer importance, forming a strict priority ordering from mission-critical traffic at the top to background logging at the bottom.

{% katex(block=true) %}
\text{Tier 0 (Mission-Critical)} > \text{Tier 1 (Operational)} > \text{Tier 2 (Informational)} > \text{Tier 3 (Logging)}
{% end %}

Resource allocation under pressure reserves a guaranteed minimum for Tier 0 (e.g., 40% of bandwidth), provides best-effort with priority for Tier 1 (e.g., 30%), best-effort for Tier 2 (e.g., 20%), and background preemptible capacity for Tier 3 (e.g., 10%).

Under severe pressure, Tier 3 is shed first, then Tier 2, and so on.

The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} extension is **dynamic re-tiering** based on context. {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} normally classifies sensor data as Tier 2 (informational). During an engagement, sensor data elevates to Tier 0 (mission-critical). This re-tiering happens automatically based on threat detection.

Operations produced three learned re-tiering rules. "When threat confidence exceeds 0.7 *(illustrative value)*, elevate sensor data to Tier 0." "When partition duration exceeds 300s *(illustrative value)*, elevate position data to Tier 0." "When reconciliation backlog exceeds 1000 events *(illustrative value)*, demote logging to Tier 3."

These rules emerged from post-hoc analysis of outcomes. The system learned which data classifications led to better mission outcomes under stress.

> **Cognitive Map**: The adaptive behavior section shows anti-fragility applied to resource management. The load-shedding priority function turns task ranking into a single-objective decision. The degradation hierarchy maps connectivity thresholds to capability levels, and stress events that force capability drops reveal which thresholds were set too conservatively. QoS tiers assign static priority but allow dynamic re-tiering when context changes. All three mechanisms share the same anti-fragile pattern: stress events update the parameters that govern future stress responses, making each successive resource-pressure event slightly better handled than the last.

---

## Learning from Disconnection

Edge systems are deployed with design-time parameter estimates that may be wrong for actual operational conditions. A gossip interval tuned for normal traffic may be too slow under dense jamming and wasteful during clear conditions, and static parameters cannot adapt. Framing parameter selection as a multi-armed bandit problem resolves this. Each candidate parameter value is an "arm," and the UCB algorithm balances exploitation (pick the arm with the best observed reward) against exploration (try less-tested arms to verify they aren't better). In adversarial environments, EXP3 maintains permanent randomization to prevent convergence to a predictable strategy.

UCB converges to the optimal parameter in stationary environments, but convergence is exploitability in adversarial ones. EXP3's regret bound holds against oblivious adversaries. Against fully adaptive adversaries, even EXP3 offers no unconditional guarantee. Choose the algorithm based on whether the environment is stochastic, oblivious-adversarial, or fully adaptive.

### Online Parameter Tuning

Edge systems operate with parameters: formation spacing, {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %} intervals, timeout thresholds, detection sensitivity. Design-time estimates set initial values based on analytical modeling and domain knowledge. Operational experience reveals conditions that differ from design-time assumptions.

Online parameter tuning adapts parameters based on observed performance. The mathematical framework is the *multi-armed bandit* problem {{ cite(ref="7", title="Auer et al. (2002). The Nonstochastic Multiarmed Bandit Problem") }}.

**Parameter Tuning: Formal Decision Problem**

The objective selects the parameter value \\(\theta^\*\\) that maximizes expected cumulative reward over \\(T\\) rounds, where each round's reward \\(r_t(\theta)\\) reflects system performance (e.g., packet delivery rate) under the chosen parameter.

{% katex(block=true) %}
\theta^* = \arg\max_{\theta \in \Theta} \mathbb{E}\left[\sum_{t=1}^T r_t(\theta)\right]
{% end %}

where \\(r_t(\theta)\\) is the reward from parameter value \\(\theta\\) at time \\(t\\).

Three constraints bound the optimization: the parameter must remain within designed operating limits (\\(g_1\\)), it must not change faster than the system can safely adapt (\\(g_2\\)), and each value must be explored a minimum number of times before being exploited (\\(g_3\\)).

{% katex(block=true) %}
\begin{aligned}
g_1: && \theta &\in [\theta_{\min}, \theta_{\max}] && \text{(parameter bounds)} \\
g_2: && \frac{d\theta}{dt} &\leq \dot{\theta}_{\max} && \text{(adaptation rate limit)} \\
g_3: && n_{\theta} &\geq n_{\min} \text{ before exploitation} && \text{(exploration requirement)}
\end{aligned}
{% end %}

Two equations track, for each candidate parameter value \\(\theta\\), how many times it has been tried (\\(n_\theta\\)) and the running average reward ({% katex() %}\hat{\mu}_\theta{% end %}), updated incrementally each round.

{% katex(block=true) %}
\begin{aligned}
n_{\theta}(t+1) &= n_{\theta}(t) + \mathbb{1}[\theta_t = \theta] \\
\hat{\mu}_{\theta}(t+1) &= \frac{n_{\theta}(t) \cdot \hat{\mu}_{\theta}(t) + r_t \cdot \mathbb{1}[\theta_t = \theta]}{n_{\theta}(t+1)}
\end{aligned}
{% end %}

At each round, the UCB decision rule selects the parameter \\(\theta\\) that maximizes the sum of its estimated mean reward and an exploration bonus that decays as the parameter is tried more often.

{% katex(block=true) %}
\theta_{t+1} = \arg\max_{\theta \in \Theta} \left[ \hat{\mu}_{\theta}(t) + c\sqrt{\frac{\ln t}{n_{\theta}(t)}} \right]
{% end %}

UCB selects the arm with the highest empirical mean plus exploration bonus, making it effective only in stationary, non-adversarial environments. There its bonus keeps greedy stagnation from permanently abandoning arms that accumulated early bad luck. The exploration coefficient \\(c\\) trades convergence speed against exploration coverage. A setting of \\(c = 1.0\\) *(illustrative value)* is practical for finite-horizon edge deployments. The value \\(c = \sqrt{2} \approx 1.41\\) *(theoretical bound)* is the one covered by the finite-time regret bound, and it explores more, so it converges more slowly within a bounded mission.

Take {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %} interval selection. The design-time value is 5s *(illustrative value)*, but the best value depends on current conditions. Dense jamming favors 3s *(illustrative value)* for faster anomaly propagation, clear conditions favor 8s *(illustrative value)* to conserve bandwidth without loss of awareness, and marginal conditions keep 5s *(illustrative value)* as a balanced trade-off.

> **Discretization requirement: arms must be qualitatively distinct, never a fine grid**: EXP3-IX {{ cite(ref="8", title="Neu (2015). Explore No More: Improved High-Probability Regret Bounds for Non-Stochastic Bandits") }} is a discrete bandit. Arms should represent qualitatively distinct operating regimes, not a fine grid over a continuous range. For short edge-mission horizons (\\(T \leq 2000\\)), **\\(K \leq 8\\) per tuned parameter** keeps bandit regret from dominating. When precision requires \\(K > 16\\) arms, switch to gradient descent or Bayesian optimization.

**Discretization regret decomposition.** When the true action space is continuous ({% katex() %}\theta \in \Theta \subset \mathbb{R}{% end %}), discretizing to \\(K\\) arms introduces two additive regret components:

\\[R_{\text{total}} = R_{\text{bandit}} + R_{\text{disc}} = O\!\left(\sqrt{TK\ln K}\right) + T \cdot B(\varepsilon)\\]

where {% katex() %}\varepsilon = (\theta_{\max} - \theta_{\min})/K{% end %} is the arm spacing and {% katex() %}B(\varepsilon) = \varepsilon \cdot |\partial r/\partial \theta|_{\max}{% end %} is the per-round approximation error from picking the nearest arm in place of the true optimum.

These forces oppose. \\(R_{\text{bandit}}\\) grows with \\(K\\) (more arms make exploration harder), and \\(R_{\text{disc}}\\) shrinks with \\(K\\) (a finer grid loses less to quantization). The gossip example above (\\(K = 3\\): 3 s / 5 s / 8 s) works because the three values represent qualitatively distinct operating regimes (fast propagation, balanced, bandwidth-conserving), not a fine grid over \\([3,8]\\). Adding a fourth arm at 4 s would shrink \\(B(\varepsilon)\\) by 25% while increasing \\(R_{\text{bandit}}\\) by about 30% at \\(T = 1000\\), a net loss.

**Non-convex reward surfaces and the Valley of Death.** The \\(R_{\text{disc}}\\) formula is derived under a Lipschitz smoothness assumption: {% katex() %}B(\varepsilon) = \varepsilon \cdot |\partial r/\partial \theta|_{\max}{% end %} is finite and bounded. If the reward surface is non-convex between arms (for example, a gossip interval of 4 s coincides with a TDMA frame boundary, causing systematic packet collisions), the local Lipschitz constant blows up and \\(R_{\text{disc}}\\) is invalid.

EXP3-IX also treats arms as independent random variables with no model of the reward surface between them. **Implementation jitter** bridges this gap in a dangerous way: a scheduler with 50 ms resolution selecting the "3 s arm" may occasionally execute at 3.4 s or 3.8 s, inadvertently sampling the inter-arm space. The contaminated reward is attributed to Arm 1 (3 s), not to the 4 s valley the jitter reached.

If both Arm 1 and Arm 2 (5 s) accumulate jitter-contaminated rewards, neither arm's weight dominates decisively and the bandit oscillates between them, correctly given the information it has, but for the wrong reason.

Three guards against valley contamination are required. The first is jitter-safe arm spacing, where the gap between adjacent arms exceeds the implementation's timer jitter envelope, {% katex() %}|\theta_i - \theta_{i+1}| \gg 2\sigma_{\text{jitter}}{% end %}. For RAVEN's 5 s MAPE-K tick with 50 ms scheduler resolution, {% katex() %}\sigma_{\text{jitter}} \approx 100\,\text{ms}{% end %} (2-sigma), and the 3 s / 5 s / 8 s arms have gaps of 2 s and 3 s, \\(10\text{–}15\times\\) the jitter envelope, providing isolation. A 3 s / 4 s arm pair with 1 s gap would be jitter-unsafe. The second is a pre-flight resonance scan: before deployment, measure reward at each arm candidate and at the midpoints. If any midpoint reward falls more than \\(\delta_{\text{valley}}\\) below both neighbors (a practical threshold is {% katex() %}\delta_{\text{valley}} = 0.15{% end %} in normalized reward units), the inter-arm space contains a valley, and arm placement should to move both neighbors away from it. The third is per-arm variance monitoring: if {% katex() %}\widehat{\mathrm{Var}}[r \mid a_i] > 3 \cdot \mathrm{median}_j\bigl(\widehat{\mathrm{Var}}[r \mid a_j]\bigr){% end %}, arm \\(i\\) has anomalously high reward variance, the signature of jitter contamination from an inter-arm valley. Flag this arm for spacing review and widen its gap before the next deployment, but keep it in the bandit, because suppressing it would introduce selection bias.

The 3 s / 5 s / 8 s arm design satisfies all three guards. It is jitter-isolated, has no known LoRa or MANET collision resonances between arms, and showed uniform variance in RAVEN pre-flight testing.

<span id="prop-58"></span>
<span id="term-ucb"></span>
**Proposition 17** ({% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} Regret Bound). *The Upper Confidence Bound ({% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %}) algorithm achieves sublinear regret* {{ cite(ref="5", title="Auer et al. (2002). Finite-Time Analysis of the Multiarmed Bandit Problem") }}*:*

*Under-tested healing actions always get a bonus exploration pull, so {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}'s gossip-interval bandit keeps probing alternatives and avoids locking in prematurely.*

{% katex(block=true) %}
\text{UCB}(a) = \hat{\mu}_a + c\sqrt{\frac{\ln t}{n_a}}
{% end %}

*where {% katex() %}\hat{\mu}_a{% end %} is the estimated reward for arm \\(a\\), \\(t\\) is total trials, and \\(n_a\\) is trials for arm \\(a\\). The cumulative regret is bounded by:*

{% katex(block=true) %}
R_T = O\left(\sqrt{T \cdot K \cdot \ln T}\right)
{% end %}

The bound certifies UCB suitability by comparing {% katex() %}O(\sqrt{T \cdot K \cdot \ln T}){% end %} against a mission's acceptable regret budget. It does not hold in adversarial settings, where EXP3-IX ({% term(url="#def-81", def="EXP3 variant with capped reward estimates") %}Definition 81{% end %}) applies instead. The per-round regret bound decreases as {% katex() %}\sqrt{K \ln T / T}{% end %}. UCB keeps improving over the mission horizon, so the bound on average cost per round shrinks, and a static policy on a suboptimal arm incurs a constant regret rate.

> The UCB score {% katex() %}\hat{\mu}_a + c\sqrt{\ln t / n_a}{% end %} has two parts. {% katex() %}\hat{\mu}_a{% end %} is the arm's track record, the average reward so far. The second term is the exploration bonus, large when \\(n_a\\) is small (under-tested arm, bonus is high) and shrinking as the arm accumulates trials. An arm with average reward 0.7 tried 5 times scores \\(0.7 + c \cdot 0.96\\) at round \\(t = 100\\). An arm with average reward 0.75 tried 50 times scores \\(0.75 + c \cdot 0.30\\). At \\(c = 1\\), the more-tested arm scores 1.05 vs. 1.66, so UCB selects the under-tested arm. Once both arms are similarly explored, the higher-mean arm wins permanently.

> **What this means in practice**: The UCB exploration strategy guarantees that over time, the arm-selection policy converges toward the optimal. The regret bound measures the "learning cost" of exploration. It grows as {% katex() %}O(\sqrt{T}){% end %} up to a log factor, so the average per-round cost decreases. For 1000 decision rounds and five arms, the scale {% katex() %}\sqrt{TK\ln T}{% end %} is about 186 reward units with the hidden constant set to 1. UCB1's explicit constants give a larger certified bound (about 962 at this horizon), so 186 is a planning scale.

*where \\(K\\) is the number of arms. This guarantees convergence to the optimal arm as \\(T \rightarrow \infty\\).*

*Note*: The {% katex() %}O(\sqrt{TK\ln T}){% end %} form above is {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %}'s **stochastic regret bound** in the worst case over arm gaps. UCB1's classical instance-dependent bound is {% katex() %}O\!\left(\sum_{k: \Delta_k > 0} \frac{\ln T}{\Delta_k}\right){% end %} where {% katex() %}\Delta_k = \mu^* - \mu_k{% end %} is the suboptimality gap. The bound is tighter when gaps are large and looser when arms are nearly equal.

*The adversarial **near-minimax regret bound** ({% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %}) replaces \\(\\ln T\\) with \\(\\ln K\\), giving {% katex() %}O(\sqrt{TK\ln K}){% end %}, as the {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %} section below explains.*

*Comparability caveat*: UCB1's total regret bound {% katex() %}O(\sqrt{TK \ln T}){% end %} is derived under stochastic reward assumptions. EXP3-IX's bound {% katex() %}O(\sqrt{TK \ln K}){% end %} holds for adversarially chosen rewards, in the expected-regret sense against the best fixed arm. These bounds are not directly comparable without specifying the reward model: under stochastic reward assumptions UCB1 achieves the tighter gap-dependent bound \\(O(K \ln T / \Delta)\\), and EXP3-IX's bound applies even when UCB1 gives no guarantee. In a benign stochastic environment that gap-dependent bound is far below EXP3-IX's adversarial bound, and EXP3-IX keeps its guarantee in adversarial regimes where UCB1 has none.

*Proof sketch*: The {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} term ensures each suboptimal arm with gap \\(\Delta_k\\) is pulled {% katex() %}O(\ln T / \Delta_k^2){% end %} times, so it contributes {% katex() %}O(\ln T / \Delta_k){% end %} regret. Arms with gaps below {% katex() %}\sqrt{K \ln T / T}{% end %} cost at most that much per round, and bounding both groups gives total regret {% katex() %}O(\sqrt{TK \ln T}){% end %}.
Select the arm with highest {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %}. This naturally explores under-tried arms while exploiting high-performing arms.

**Operational acceptability, when is the regret budget acceptable?** For RAVEN with \\(T = 1000\\) decisions and \\(K = 5\\) arms: {% katex() %}R \approx \sqrt{1000 \cdot 5 \cdot \ln 1000} \approx 186{% end %} regret units, with the hidden constant set to 1. If total mission utility is 1000 units, this planning scale is about 19% of utility, so the system operates at roughly 81% of optimal *during the learning phase*. That is acceptable when the learned policy will govern **future** missions and unacceptable for single-use deployments.

**Rule of thumb**: regret \\(< 10\\%\\) of mission utility requires either (a) warm-start priors ({% term(url="#def-82", def="Bandit weights seeded from offline simulation") %}Definition 82{% end %}) that cut effective \\(T\\) by \\(N_q\\) virtual observations, or (b) reducing \\(K\\) until the bound is satisfied. By the heuristic {% term(url="#prop-61", def="Heuristic regret estimate with warm start and pruning") %}warm-start regret estimate{% end %} below, RAVEN with warm-start plus connectivity pruning reaches the per-round regret flattening threshold about 954 rounds sooner, at round 1279 against 2233.

> **UCB validity boundary.** UCB assumes a stochastic stationary environment. In adversarial or non-stationary conditions (jamming, progressive rotor degradation, or post-partition reconnect), its regret guarantee does not hold. When any of these conditions apply, **do not use UCB**: switch to EXP3-IX ({% term(url="#def-81", def="EXP3 variant with capped reward estimates") %}Definition 81{% end %}).

**UCB failure modes.** UCB ({% term(url="#prop-58", def="UCB regret bound for stationary rewards") %}Proposition 17{% end %}) assumes arm reward distributions are fixed over the mission horizon. This assumption breaks when jamming causes an adversary to adaptively shift the reward distribution of preferred arms, when non-stationary faults such as rotor degradation progressively change which action is optimal, or when post-partition reconnect invalidates pre-partition UCB estimates. In that case, Drift-Quarantine re-sync ({% term(url="@/blog/2026-02-05/index.md#def-63", def="Procedure that re-integrates a node whose clock drifted beyond the trust window during partition") %}Definition 63{% end %}) and peer-validation checks ({% term(url="@/blog/2026-02-05/index.md#def-64", def="Gossip layer where peers cross-check state updates to reject Byzantine insertions") %}Definition 64{% end %}) must complete before restoring EXP3-IX arm weights from the pre-partition checkpoint, as restoring weights earlier biases the bandit toward actions calibrated to a stale fleet state.

If UCB is already deployed and the environment turns adversarial mid-mission, the warm-start prior collapse detector ({% term(url="#def-82", def="Bandit weights seeded from offline simulation") %}Definition 82{% end %}) will signal the transition, and an EXP3-IX restart with uniform weights should begin at that point.

**Bayesian confidence floor.** For any Bayesian-adjacent component (UCB, warm-start prior), define an explicit confidence floor \\(\varepsilon_\text{conf}\\). When posterior uncertainty (inverse confidence) exceeds \\(1/\varepsilon_\text{conf}\\), the component is outside its validity envelope: escalate to EXP3-IX or contribute a low-confidence signal to \\(\Psi(t)\\). The bandit cannot become a silent failure mode: it always declares its own uncertainty, closing the loop to any handover trigger that reads \\(\Psi(t)\\).

> **Empirical status**: The {% katex() %}O(\sqrt{TK \ln T}){% end %} bound is a worst-case scale from Auer et al. (2002), quoted with its constant set to 1. Real UCB performance on edge mission profiles typically falls well below it when arm reward gaps are large. The 19% figure for {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} at \\(T=1000\\) is illustrative for \\(K=5\\) equal-gap arms, and actual regret depends on the gap distribution measured in field trials.

The \\(O(\sqrt{TK \ln T})\\) bound is derived under the assumption that each arm's reward distribution is fixed and independent of the algorithm's history. An adversary who observes arm selection frequencies can target the arm UCB is converging toward and shift its reward distribution downward, forcing UCB to re-converge. The resulting regret can grow linearly in \\(T\\), and no bound of the form \\(O(\sqrt{T})\\) holds for UCB in adversarial regimes.

<span id="term-exp3"></span>

### Game-Theoretic Extension: Adversarial Bandits and EXP3

{% term(url="#prop-58", def="UCB regret bound for stationary rewards") %}Proposition 17{% end %} achieves {% katex() %}O(\sqrt{TK\ln T}){% end %} regret when rewards are stochastic and i.i.d., with distributions fixed regardless of the system's strategy. Against an **adaptive** adversary who observes the system's parameter estimates and counter-adapts, {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} provides no regret guarantee {{ cite(ref="9", title="Bubeck & Cesa-Bianchi (2012). Regret Analysis of Stochastic and Nonstochastic MAB") }}.

**The convergence-vulnerability trade-off**: As {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} converges to the optimal {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %} interval \\(\lambda^\* = 3\\)s, the adversary learns this and switches to a jamming pattern invisible at 3s but detectable at 5s intervals. {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} then converges to 5s, and the adversary switches again. Each convergence hands the adversary a target.

**{% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %} (Exponential Weights for Exploration and Exploitation)**: Against an oblivious adversary, {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %} achieves a regret bound within a \\(\sqrt{\ln K}\\) factor of the minimax rate. Its log factor depends on the number of arms \\(K\\) and not on the horizon \\(T\\) {{ cite(ref="7", title="Auer et al. (2002). The Nonstochastic Multiarmed Bandit Problem") }}.

{% katex(block=true) %}
R_T^{\text{EXP3}} \leq O\!\left(\sqrt{TK \ln K}\right)
{% end %}

The bound {% katex() %}O(\sqrt{T \cdot K \cdot \ln K}){% end %} holds against an oblivious adversary, a guarantee that UCB's stochastic bound cannot provide when rewards are adversarially selected. For {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} with \\(K = 8\\) *(illustrative value)* arms and \\(T = 1000\\) *(illustrative value)* mission rounds, the scale {% katex() %}\sqrt{TK\ln K}{% end %} is about 129, and twice that is about 258 *(theoretical bound under illustrative parameters)* regret units. The constant from the EXP3 analysis, {% katex() %}2\sqrt{e-1} \approx 2.63{% end %}, gives about 339. Regret grows with \\(\sqrt{K \ln K}\\), so arm counts above 16 *(illustrative value)* impose disproportionate regret costs on short-horizon tactical missions.

{% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %} maintains permanent exploration by updating each arm's weight \\(w_i\\) multiplicatively. Arms that received higher importance-weighted reward \\(\hat{r}_i\\) grow faster, but no arm's selection probability collapses to zero because the minimum selection probability \\(\gamma/K\\) is always maintained.

{% katex(block=true) %}
w_i(t+1) = w_i(t) \cdot \exp\!\left(\eta \cdot \hat{r}_i(t)\right)
{% end %}

> The weight update {% katex() %}w_i \leftarrow w_i \cdot \exp(\eta \hat{r}_i){% end %} is multiplicative. Arms with good recent rewards grow their weights exponentially while arms with poor rewards shrink proportionally. The importance weighting inside \\(\hat{r}_i\\) corrects for the selection probability. If arm \\(i\\) was only chosen 5% of the time (\\(p_i = 0.05\\)), its observed reward is scaled up by \\(20\\times\\) to get an unbiased estimate of what it would have returned if chosen more often. The \\(\gamma/K\\) floor ensures that even the weakest arm retains a minimum probability, so the adversary can never learn that the system has permanently abandoned any arm, and no deterministic pattern exists to exploit.

where {% katex() %}\hat{r}_i(t) = r_i(t) \cdot \mathbb{1}[I_t = i] / p_i(t){% end %} is the importance-weighted reward and {% katex() %}p_i(t) = (1-\gamma) w_i(t)/\sum_j w_j(t) + \gamma/K{% end %} maintains minimum exploration probability \\(\gamma/K > 0\\) on all arms permanently.

**The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} connection**: {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %}'s convergence to a single arm is fragile in adversarial settings because it creates a predictable target. {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %}'s regret bound holds against an *oblivious adversary*, one who fixes their strategy before the game begins. Against a fully adaptive adversary who responds to algorithm outputs, the bound still covers every oblivious strategy, but it says nothing about an adversary who observes selections and responds in real time. {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %}'s maintained randomization is {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} in the sense of this article: its average regret against the best fixed arm shrinks as \\(T \to \infty\\).

**Practical implication**: For all {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} applications in contested environments, such as {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %} interval tuning in [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md) and healing action selection in [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md), replace {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} with {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %}. {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %} is a drop-in replacement with the same interface, and only the weight update rule changes. Use {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} only for non-adversarial commercial applications ({% term(url="#scenario-adaptshop", def="E-commerce platform tuned by bandits") %}ADAPTSHOP{% end %} discount optimization, {% term(url="@/blog/2026-01-22/index.md#scenario-predictix", def="Aerospace CNC monitoring platform that predicts machine failures 2 to 8 hours ahead through plant-floor network outages") %}PREDICTIX{% end %} threshold tuning) where the adversary assumption does not apply.

### From Stochastic to Adversarial: When the Environment Plays Back

The healing control loop in [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md) assumes the environment is **stochastic**: connectivity fails at known statistical rates (Weibull model, {% term(url="@/blog/2026-01-15/index.md#def-13", def="Weibull model of partition durations") %}Definition 13{% end %}), sensor anomalies arrive at calibrated rates \\(\lambda_{\text{drift}}\\), and healing actions succeed or fail according to fixed probability distributions. Against this backdrop, Upper Confidence Bound (UCB) exploration is near-optimal {{ cite(ref="5", title="Auer et al. (2002). Finite-Time Analysis of the Multiarmed Bandit Problem") }}: it balances exploitation of known-good actions with exploration of potentially better alternatives {{ cite(ref="10", title="Cesa-Bianchi & Lugosi (2006). Prediction, Learning, and Games") }}, achieving {% katex() %}O(\sqrt{TK \ln T}){% end %} regret.

This assumption breaks when the environment **responds to your actions**. An adaptive jammer that intensifies RF interference exactly when a drone swarm selects its historically-reliable frequency band is adversarial, and no stochastic model describes it. A spoofing attack that targets the swarm's predicted recovery path after observing prior recoveries is no random process either. In these cases UCB fails, because exploiting a known-good action signals to the adversary which action to block next.

The deployment decision rule works as follows. By default, assume a stochastic environment and use the gossip-protocol healing loop from [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md), which has lower overhead and is near-optimal under i.i.d. failure. Switch to adversarial mode (EXP3-IX below) after the Adversarial Non-Stationarity Detector ({% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %}) fires for two consecutive detection windows, or during pre-mission threat assessment when adaptive interference is part of the operational environment, for example RAVEN operating in contested EW airspace, CONVOY in active jamming corridors. Switch back when the non-stationarity detector clears for 30 *(illustrative value)* continuous minutes, reverting to the stochastic model to reduce overhead ({% term(url="@/blog/2026-01-22/index.md#def-29", def="Per-level ceiling on CPU share, RAM and tick interval for the observation layer") %}Definition 29{% end %}, Autonomic Overhead Budget).

The Adversarial Markov Game of {% term(url="#def-80", def="Max-min game against an adaptive jammer") %}Definition 80{% end %} below formalizes this model.

---

### From Stochastic to Adversarial: The Markov Game

The gap identified above, that {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %}'s bound holds against oblivious adversaries but not adaptive ones, motivates formalizing what "adaptive adversary" means in the connectivity regime model. The CTMC (the exponential special case of {% term(url="@/blog/2026-01-15/index.md#def-12", def="Semi-Markov connectivity model with Weibull sojourn times in each regime") %}Definition 12{% end %}) represents the environment as a fixed generator matrix \\(Q\\). When the adversary is adaptive, \\(Q\\) changes with play, because the adversary *sets* it depending on what the defender does.

During {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}'s reconciliation phase (3 to 8 s after a partition heals), {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %}-interval selections are observable to an adversary monitoring RF patterns. Self-measurement confidence is lowest in this window, and an adaptive adversary times the next jamming strike for this exact moment. The CTMC cannot model this because \\(Q\\) is a function of both defender and adversary choices.

**Variable disambiguation: \\(\gamma\\) in this section.** Four mechanisms in this article share the symbol \\(\gamma\\) with incompatible ranges. The Definition 90 inflation factor is renamed \\(\gamma_{\text{infl}}\\) to prevent collision with Definition 80's value-function discount factor (\\(\gamma_V \in (0,1)\\) is incompatible with \\(\gamma > 1\\)).

| Symbol | Role | Constraint | Definition |
|--------|------|-----------|------------|
| \\(\\gamma_V\\) (Definition 80) | Value-function discount factor in infinite-horizon value function | \\(\\gamma_V \\in (0,1)\\) | {% term(url="#def-80", def="Max-min game against an adaptive jammer") %}Definition 80{% end %} |
| \\(\\gamma\\) (EXP3 standard) | Additive mixture with the uniform distribution, giving a probability floor of \\(\gamma/K\\) per arm (EXP3-IX has no such floor) | \\(\\gamma/K\\) is the minimum arm probability | Game-Theoretic Extension: Adversarial Bandits and EXP3 |
| \\(\\gamma\\) (Definition 81, EXP3-IX) | Implicit exploration term in the IX estimator denominator | {% katex() %}\gamma = \eta/2{% end %} | {% term(url="#def-81", def="EXP3 variant with capped reward estimates") %}Definition 81{% end %} |
| {% katex() %}\gamma_{\text{infl}}{% end %} (Definition 90) | CUSUM exploration-rate inflation factor | {% katex() %}\gamma_{\text{infl}} > 1{% end %} | {% term(url="#def-90", def="Epsilon-greedy bandit with a safety filter and CUSUM trap") %}Definition 90{% end %} |
| \\(\gamma(\sigma)\\) | Semantic convergence factor, measuring fleet-wide semantic alignment | \\(\gamma(\sigma) \in [0,1]\\) | Definition 5b of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-5b) |

*(Additional \\(\gamma\\) subscripts: \\(\gamma_s\\) is the staleness decay rate, \\(\gamma_\text{rbf}\\) the RBF kernel bandwidth, \\(\gamma_\text{cf}\\) the conflict fraction in fleet coherence, and \\(\gamma_\text{FN}\\) the false-negative cost ratio. Bare \\(\gamma\\) denotes only the EXP3/EXP3-IX exploration parameter.)*

<span id="def-80"></span>

**Definition 80** (Adversarial Markov Game). An adversarial connectivity game is a 6-tuple {% katex() %}\mathcal{G} = (S, A, B, Q, R, \gamma_V){% end %} where:

- {% katex() %}S = \{C, D, I, N\}{% end %}: connectivity regimes ({% term(url="@/blog/2026-01-15/index.md#def-6", def="Operating mode: Connected, Degraded, Intermittent or Denied") %}Definition 6{% end %})
- \\(A\\): \\(K\\) defender actions (healing responses, bandit arms)
- \\(B\\): adversary action set (jamming intensities, timing windows)
- {% katex() %}Q: A \times B \to{% end %} generator matrices: the CTMC generator when defender plays \\(a \in A\\) and adversary plays \\(b \in B\\)
- {% katex() %}R: S \times A \times B \to \mathbb{R}{% end %}: per-step mission throughput reward
- \\(\gamma_V \in (0,1)\\): value-function discount factor. The adversary plays an **adaptive** policy {% katex() %}\tau_t = \tau(h_t){% end %} where \\(h_t\\) is the full defender action history

The *security value* is:

{% katex(block=true) %}
V^* = \max_{\sigma:\, S \to \Delta(A)}\; \min_{\tau}\; \mathbb{E}\!\left[\sum_{t=0}^{\infty} \gamma_V^t R(s_t, a_t, b_t) \,\Big|\, s_0\right]
{% end %}

where \\(\sigma\\) is the defender's mixed (randomized) policy and \\(\tau\\) ranges over all adaptive adversary strategies. *(Disambiguation: \\(\tau\\) here denotes an adversary strategy mapping, distinct from {% katex() %}\tau_{\text{ref}}{% end %} (the adaptive refractory backoff period in {% term(url="@/blog/2026-01-29/index.md#def-48", def="Refractory period that doubles after each consecutive healing action") %}Definition 48{% end %}) and from \\(\tau(a)\\) (the stochastic transport delay in {% term(url="#def-89", def="Filter that blocks actions past the gain-delay limit") %}Definition 89{% end %} of this article). Where needed, adversary strategies are written {% katex() %}\tau_{\text{adv}}{% end %}.)*

*(Scope: The adversarial Markov Game model applies during active jamming or sensor-spoofing scenarios where failure is intentional and correlated with defender actions. During normal partition, where failure is environmental and unintended, the cooperative gossip model of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md) applies and achieves higher utility because nodes benefit from sharing state. The two models do not conflict. Use the adversarial MAB during contested operations and cooperative gossip during uncontested isolation.)*

*In practice, this means the adversarial model stops treating connectivity failures as random events with fixed rates and treats them as deliberate choices by an opponent who watches what the defender does and picks the jamming pattern most likely to cause harm, which forces the defender to respond with randomized policies.*

> The security value \\(V^\*\\) is the mission throughput the swarm guarantees regardless of adversary tactics. In the max-min structure, the swarm first commits to a randomized policy \\(\sigma\\), and the adversary, knowing \\(\sigma\\), chooses the worst-case response \\(\tau\\). \\(V^\*\\) is what the swarm can deliver *given that the adversary plays optimally against it*. The discount factor \\(\gamma_V \in (0,1)\\) ensures a swarm that survives 30 days at moderate performance is valued over one that performs perfectly for 3 days and then collapses. For RAVEN, \\(V^\*\\) is the throughput floor that a randomized policy can guarantee. EXP3-IX is measured against a different benchmark, the best fixed arm in hindsight, so its regret bound does not certify that it reaches \\(V^\*\\).

<span id="prop-59"></span>

**Deterministic Policies Are Dominated.** Suppose no pure policy is minimax-optimal (the defender has no pure saddle-point strategy). Then for any pure (deterministic) policy {% katex() %}\pi_D: S \to A{% end %}, there exists an adversary strategy \\(\tau^\*\\) such that \\(V(\pi_D, \tau^\*) < V^\*\\). The minimax mixed policy \\(\sigma^\*\\) achieves \\(V^\*\\) under all adversary strategies. *(\\(\sigma^\*\\) here is the minimax mixed strategy, and unsubscripted \\(\\sigma\\) throughout this article is stress magnitude in {% katex() %}[0, \sigma_{\max}]{% end %}.)*

*A jammer who learns {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} always re-meshes on the same schedule can time its next burst to land exactly then, and randomizing the recovery action closes that window.*

The argument is short. By Shapley's theorem for finite discounted stochastic games (Shapley, 1953), which extends von Neumann's minimax theorem (1928), the game has a value attained by stationary mixed policies:

{% katex(block=true) %}
\max_{\sigma}\, \min_{\tau}\, V(\sigma, \tau) = \min_{\tau}\, \max_{\sigma}\, V(\sigma, \tau) = V^*
{% end %}

Any pure \\(\pi_D\\) is a degenerate mixed policy, so {% katex() %}\min_{\tau} V(\pi_D, \tau) \leq \max_{\sigma} \min_{\tau} V(\sigma, \tau) = V^*{% end %}. Equality would make \\(\pi_D\\) minimax-optimal, which the hypothesis excludes, so the inequality is strict. Against a fixed pure policy the adversary faces a finite discounted Markov decision problem, which has an optimal response \\(\tau^\*\\), and it gives {% katex() %}V(\pi_D, \tau^*) < V^*{% end %}. The hypothesis holds when the adversary observes the deterministic recovery action and can exploit the predictable response window, for example by scheduling the next jamming burst during the fixed interval {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} uses to re-establish mesh topology.

*Note: Although {% term(url="#def-80", def="Max-min game against an adaptive jammer") %}Definition 80{% end %}'s adversary plays an adaptive (history-dependent) strategy, Shapley's result still applies, because in a discounted zero-sum stochastic game a stationary minimax policy remains optimal against history-dependent opponents.*

**Operational consequence**: under the hypothesis, \\(\sigma^\*\\) randomizes over at least two healing actions. The adversary cannot predict the exact response action, which removes a fixed recovery window as a target. This is the formal justification for {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %}'s permanent randomization in contested environments.

The minimax theorem establishes existence of \\(\sigma^\*\\) but not its computability from a finite observation record. In practice, the adversary observes a finite sample of actions and infers the mixed-strategy probabilities from it. A mission with small \\(T\\) gives the adversary too little data to identify \\(\sigma^\*\\), and it also gives EXP3-IX too little data to approach it, so for short missions both the guarantee and the vulnerability are weaker than the asymptotic theorem implies.

---

### EXP3-IX: Optimal Response Under Adaptive Adversaries

Standard {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %} uses importance-weighted estimator {% katex() %}\hat{r}_i(t) = r_i(t) \cdot \mathbf{1}[I_t = i] / p_i(t){% end %} with variance {% katex() %}\mathrm{Var}[\hat{r}_i] \leq 1/p_i{% end %} for rewards in \\([0,1]\\). Small selection probabilities make this variance large, which is why {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %}'s guarantee holds only in expectation. The Implicit eXploration (IX) estimator adds \\(\gamma\\) to the denominator, which caps each estimate at \\(1/\gamma\\) and yields high-probability bounds without explicit uniform exploration {{ cite(ref="8", title="Neu (2015). Explore No More: Improved High-Probability Regret Bounds for Non-Stochastic Bandits") }}.

<span id="def-81"></span>

**Definition 81** ({% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3-IX{% end %} Algorithm). {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %} with Implicit eXploration uses parameters {% katex() %}\eta = \sqrt{\ln K / (TK)}{% end %} and {% katex() %}\gamma = \eta/2{% end %}. The IX estimator replaces the standard importance-weighted estimate:

*In practice, this means the \\(\gamma\\) term in the denominator caps each importance-weighted estimate at \\(1/\gamma\\), so one pull of a rarely chosen arm cannot swing its weight wildly. Selection probabilities stay positive because exponential weights never reach zero, though IX adds no explicit probability floor.*

{% katex(block=true) %}
\hat{r}_i^{\mathrm{IX}}(t) = \frac{r_i(t) \cdot \mathbf{1}[I_t = i]}{p_i(t) + \gamma}
{% end %}

Weights and selection probabilities update as:

{% katex(block=true) %}
w_i(t+1) = w_i(t) \cdot \exp\!\left(\eta \cdot \hat{r}_i^{\mathrm{IX}}(t)\right), \qquad
p_i(t) = \frac{w_i(t)}{\sum_{j=1}^K w_j(t)}
{% end %}

Neu states and analyzes IX for losses in \\([0,1]\\). With rewards, the algorithm runs on losses \\(\ell = 1 - r\\), applying the estimator above to \\(\ell\\) and decreasing weights by \\(\exp(-\eta \hat{\ell}^{\mathrm{IX}})\\), and the regret bounds below belong to that loss form.

The update rule corrects for selection-probability bias via importance weighting, applied after every MAPE-K tick outcome. Without the denominator term \\(\gamma\\), importance weights for rarely-selected arms explode toward the float32 overflow boundary on embedded hardware. The learning rate is {% katex() %}\eta = \sqrt{\ln K / (TK)}{% end %}, with {% katex() %}\gamma = \eta/2{% end %}. The explicit upper bound \\(1/\gamma\\) must be enforced at each weight update on embedded hardware, because without it silent overflow corrupts the weight vector without triggering any detectable arithmetic exception.

> The weight update {% katex() %}w_i \leftarrow w_i \cdot \exp(\eta \cdot \hat{r}_i^{\mathrm{IX}}){% end %} is a multiplicative reputation system. Arms that produce high reward get heavier weights and are selected more often, and arms that fail get lighter weights and are selected less. Weights never reach zero, so no arm is ever permanently abandoned, and a determined adversary cannot "freeze out" an arm and then spring it as a trap after the swarm's weights have converged elsewhere.

**Compute Profile:** CPU: {% katex() %}O(K){% end %} per decision round: one importance-weight computation, one weight update, one softmax normalization, all linear in arm count {% katex() %}K{% end %}. Memory: {% katex() %}O(K){% end %} for one weight scalar per arm. Beyond {% katex() %}K = 8{% end %} the exploration overhead begins to dominate exploitation gains at edge-mission time horizons (see Operational Envelope below).

> **Analogy:** A chef trying recipes in a kitchen where ingredients secretly change quality: they track which recipes worked recently, give all recipes a small exploration chance, and rebalance when a recipe stops working.

**Logic:** Each arm's importance-weighted estimate corrects for selection-probability bias, and exponential weight updates keep the expected regret bound against the best fixed arm, even when losses adapt to the history.

{% mermaid() %}
flowchart TD
    A[Observe connectivity context] --> B[Prune arm set<br/>remove arms requiring higher connectivity]
    B --> C[Sample arm i<br/>proportional to weights]
    C --> D[Execute action i]
    D --> E[Observe reward clipped to safety range]
    E --> F[Compute importance weight]
    F --> G[Update weight via EXP3-IX rule]
    G --> H{Prior collapse?<br/>max w / sum > psi}
    H -->|No| A
    H -->|Yes Tier 1| I[Inject random walk eps=0.05]
    I --> A
    H -->|Yes Tier 3| J[Full reset: uniform weights]
    J --> A
{% end %}

No forced exploration floor is required, because the implicit \\(\gamma\\) bias in the estimator alone bounds regret. {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3-IX{% end %} is a drop-in replacement for {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %} with the same weight structure and selection rule, and only the estimator changes.

> **Note on K in this formula.** The parameters {% katex() %}\eta = \sqrt{\ln K/(TK)}{% end %} and {% katex() %}\gamma = \eta/2{% end %} use the **static** K from algorithm initialization (total number of arms). When the effective arm set \\(K_\text{eff}\\) varies dynamically ({% term(url="#def-83", def="Bandit arm set restricted to the arms feasible at the current connectivity") %}Definition 83{% end %}), \\(\gamma\\) remains fixed from initialization to prevent destabilizing weight oscillations. The static K is the upper bound on arm count, so \\(K_\text{eff} \leq K\\) at all times.

*Note: this bound uses \\(K\\) (total arm count) in place of \\(K_\text{eff}\\) (active arm count under the connectivity-pruned set). In the connected regime where \\(K_\text{eff} = K\\), the bound uses the exact arm count. In the denied regime (\\(K_\text{eff} = 3\\)), the bound with \\(K = 5\\) is conservative by a factor of {% katex() %}\sqrt{5 \ln 5 / (3 \ln 3)} \approx 1.56{% end %}. A tighter bound using \\(K_\text{eff}\\) throughout would reduce the conservative factor but require tracking regime-specific arm counts in the regret analysis.*

<span id="prop-60"></span>

**Proposition 18** ({% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3-IX{% end %} Regret Bound). With optimal \\(\eta\\) and \\(\gamma\\) as in Definition 81:

*Even against a jammer watching every {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} arm selection, the swarm's expected learning cost relative to its best fixed action grows as the square root of mission rounds.*

{% katex(block=true) %}
R_T^{\mathrm{IX}} \leq 2\sqrt{T K \ln K} = O\!\left(\sqrt{T K \ln T}\right)
{% end %}

since {% katex() %}K \leq T \Rightarrow \ln K \leq \ln T{% end %}. This is an expected (pseudo-)regret bound against each fixed arm, stated in the loss form of Definition 81. It holds when the adversary chooses each round's losses from the history, including past action probabilities {% katex() %}\{p_j(s)\}_{s < t}{% end %}, because the comparison is with the losses the fixed arm actually received. It does not bound policy regret, which asks what a fixed arm would have earned had the adversary reacted to it {{ cite(ref="11", title="Lattimore & Szepesvári (2020). Bandit Algorithms") }}. Neu's Theorem 1 gives the high-probability form: with {% katex() %}\eta = 2\gamma = \sqrt{2 \ln K / (KT)}{% end %}, regret stays below {% katex() %}2\sqrt{2KT \ln K} + (\sqrt{2KT/\ln K} + 1)\ln(2/\delta){% end %} with probability at least {% katex() %}1 - \delta{% end %}.

*Proof sketch* (for losses). The second moment of the IX estimator satisfies {% katex() %}\mathbb{E}[(\hat{r}_i^{\mathrm{IX}})^2] \leq 1/\gamma{% end %} (bounded because {% katex() %}p_i(t) + \gamma \geq \gamma{% end %} always). A potential function {% katex() %}\Phi_t = \sum_i w_i(t){% end %} satisfies a standard recursion, and summing over \\(t\\) gives the standard IX inequality {% katex() %}R_T^{\mathrm{IX}} \leq (\ln K)/\eta + (\eta/2 + \gamma)\,TK{% end %} (Neu, 2015). With \\(\gamma = \eta/2\\) this is {% katex() %}(\ln K)/\eta + \eta TK{% end %}, minimized at {% katex() %}\eta = \sqrt{\ln K/(TK)}{% end %}, where it equals {% katex() %}2\sqrt{TK \ln K}{% end %}. \\(\square\\)

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} calibration** (\\(K = 5\\) *(illustrative value)* healing actions, \\(T = 1000\\) *(illustrative value)* decision rounds): {% katex() %}\eta = \sqrt{\ln 5/5000} \approx 0.018{% end %}, {% katex() %}\gamma = \eta/2 \approx 0.009{% end %}. Expected regret {% katex() %}R_T^{\mathrm{IX}} \leq 180{% end %} *(theoretical bound)* reward units, an 18% *(illustrative value)* "cost of unpredictability" when each round's reward lies in \\([0,1]\\). The high-probability form at {% katex() %}\delta = 0.05{% end %}, with {% katex() %}\eta \approx 0.025{% end %}, gives about {% katex() %}254 + 294 \approx 548{% end %} *(theoretical bound)*.

> {% katex() %}O(\sqrt{TK \ln K}){% end %} regret means: over a RAVEN mission of \\(T = 1000\\) *(illustrative value)* decision rounds (about 83 minutes at one round per 5 s MAPE-K tick) and \\(K = 5\\) *(illustrative value)* healing actions, the expected cumulative regret is bounded at 180 *(theoretical bound)* reward units, about 18% *(illustrative value)* of the total reward compared to the best fixed action in hindsight. This holds even when the adversary observes every arm selection and adapts the jamming in response. The {% katex() %}\sqrt{T}{% end %} growth means average per-round regret shrinks as {% katex() %}1/\sqrt{T}{% end %}, so the swarm keeps closing the gap to its best fixed action over the mission.

> **\\(K = 5\\) design rationale: action classes over parameter grid points**: The five arms in the RAVEN calibration are \\(k_N\\) shape, gossip fanout, MAPE-K tick rate, anomaly threshold, and cross-cluster priority. Each arm selects a *qualitatively distinct resource allocation profile*, never a point on a continuous scale for a single parameter. Fine-grained parameter tuning (for example, choosing among 20 *(illustrative value)* values of \\(k_N \in [0.5, 3.0]\\)) would require \\(K \gg 8\\), which at \\(T = 1000\\) *(illustrative value)* rounds would push {% katex() %}R_{\text{bandit}} = 2\sqrt{1000 \cdot 20 \cdot \ln 20} \approx 490{% end %} *(theoretical bound)*, a 49% *(illustrative value)* loss rate that makes the bandit undeployable. The regret bound in {% term(url="#prop-60", def="EXP3-IX expected regret bound") %}Proposition 18{% end %} (\\(R_T^{\mathrm{IX}} \leq 180\\) *(theoretical bound)* at \\(K = 5\\) *(illustrative value)*) is achievable because each arm encodes a coarse qualitative choice with large reward differences between classes. Continuous parameter tuning within a class is delegated to static lookup tables calibrated offline. EXP3-IX selects which *regime* to operate in, and the regime's parameter values are pre-optimized, a division of responsibility that suits edge-mission horizons.

> **Empirical status**: The bound \\(R_T^{\mathrm{IX}} \leq 180\\) for {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} (\\(K=5\\), \\(T=1000\\)) is a worst-case theoretical ceiling on expected regret. Regret in {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}-style simulation is expected to run 40 to 70% *(illustrative value)* below it, because arm reward gaps are not worst-case equal, and the figure scales with arm count and horizon length for other deployment profiles.

The \\(O(\sqrt{TK \ln K})\\) bound scales as \\(\sqrt{K \ln K}\\) in arm count, so a deployment that increases \\(K\\) from 5 to 20 arms nearly triples the bound (about \\(2.7\times\\)) without changing the mission horizon. An arm-count increase that appears to add decision flexibility can make the bound vacuous at short mission durations. The design discipline is to fix arm granularity from the regret budget first and choose the number of arms within it.

> **Adversarial Regret Model: Operational Envelope.** The {% katex() %}O(\sqrt{T}){% end %} regret bound of {% term(url="#prop-60", def="EXP3-IX expected regret bound") %}Proposition 18{% end %} holds under the following conditions. **Network jitter** {% katex() %}< 2\sigma_{\text{jitter}}{% end %} where {% katex() %}\sigma_{\text{jitter}}{% end %} is the transport delay standard deviation from Definition 37 of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-37). At jitter above 200 ms (95th percentile), the delayed-feedback buffer ({% term(url="#def-85", def="EXP3-IX with a pending-reward buffer for rewards that arrive only at partition end") %}Definition 85{% end %}) overflows and the regret guarantee degrades, by this article's working estimate to {% katex() %}O(T^{2/3}){% end %}. **Packet loss** {% katex() %}< 15\%{% end %}: above this threshold, the reward signal becomes too sparse for bandit exploration to converge within the decision horizon. **Non-stationarity rate** {% katex() %}\lambda_{\text{change}} < 0.1 \text{ Hz}{% end %}: faster environment changes require the Emergency Reset Protocol (see below). **Arm count** {% katex() %}K \leq 8{% end %}: beyond 8 arms, the exploration overhead dominates exploitation gains at the time scales available on ARM edge hardware. These thresholds are working values for planning, not derived limits.

---

### Warm-Start and Contextual Extensions

The {% term(url="#prop-60", def="EXP3-IX expected regret bound") %}Proposition 18{% end %} bound scales as {% katex() %}2\sqrt{TK \ln K}{% end %} from a cold-start with uniform weights {% katex() %}w_i(0) = 1/K{% end %}. In the first \\(O(K)\\) rounds the algorithm is effectively blind, exploring each arm roughly uniformly before weights diverge. For a fast tactical shift (jamming onset, terrain blackout), these early sub-optimal rounds are the most dangerous, because the healing action chosen during the learning phase must be safe even when the policy has not yet converged. Two structural improvements address this while keeping {% term(url="#prop-60", def="EXP3-IX expected regret bound") %}Proposition 18{% end %}'s adversarial guarantee:

The first improvement is a warm-start prior. Weights are initialized from the current capability level \\(q\\) to concentrate exploration on actions known feasible and effective at the current resource state. This uses prior knowledge to accelerate online learning, in the spirit of the shared model initialization that federated averaging relies on {{ cite(ref="12", title="McMahan et al. (2017). Communication-Efficient Learning of Deep Networks") }}. The second is a connectivity-pruned arm set, which uses \\(C(t)\\) as side information to eliminate arms that are physically infeasible given current connectivity, reducing the active arm count {% katex() %}K_{\text{eff}}(t) \leq K{% end %} and shrinking the regret constant accordingly. {% term(url="#def-83", def="Bandit arm set restricted to the arms feasible at the current connectivity") %}Definition 83{% end %} below formalizes it as the Connectivity-Pruned Contextual Arm Set, with 3, 4 and 5 active arms at low, middle and high connectivity.

<span id="def-82"></span>
**Definition 82** (Capability-Hierarchy Warm-Start Prior). *For each capability level {% katex() %}q \in \{0,1,2,3,4\}{% end %}, define a prior weight vector {% katex() %}\mu^{(q)} \in \Delta^{K-1}{% end %} encoding the expected relative utility of each arm given the system's current resource state. The warm-start initialization replaces the cold-start {% katex() %}w_i(0) = 1{% end %} with:*

{% katex(block=true) %}
w_i(0;\, q) = \exp\!\bigl(\eta_0 \cdot N_q \cdot \mu_i^{(q)}\bigr)
{% end %}

*where {% katex() %}\eta_0{% end %} is the operational learning rate ({% term(url="#def-81", def="EXP3 variant with capped reward estimates") %}Definition 81{% end %}) and {% katex() %}N_q{% end %} is the number of virtual observations the prior is worth, calibrated offline. This is equivalent to having pre-observed \\(N_q\\) rounds in which arm \\(i\\) produced reward {% katex() %}\mu_i^{(q)}{% end %} per round.*

*MAPE-K dependency: the \\(N_\text{mape}\\) signal (MAPE-K loops executed per tick, used in the warm-start weight calibration) requires the MAPE-K loop to be operationally defined and its per-tick frequency to be observable. This signal is provided by the autonomic control loop, Definition 36 of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-36). Deployments that modify the tick-rate model from [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md) must recalibrate the \\(N_q\\) virtual observation counts accordingly.*

**RAVEN prior table** (\\(K = 5\\) action classes for the MAPE-K parameter bandit: \\(k_N\\) shape, gossip fanout, MAPE-K tick, anomaly threshold and cross-cluster priority). The \\(k_N\\) arm is the action class that runs a shape re-tuning step, and the shape value it applies comes from the **separate** partition-model bandit ({% term(url="@/blog/2026-01-15/index.md#def-14", def="Bandit that tunes the Weibull shape online") %}Definition 14{% end %} in *[Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md)*), whose own arms are candidate \\(k_N\\) values:

<div class="illustrative">

| Level | {% katex() %}\mu_1^{(q)}{% end %} | {% katex() %}\mu_2^{(q)}{% end %} | {% katex() %}\mu_3^{(q)}{% end %} | {% katex() %}\mu_4^{(q)}{% end %} | {% katex() %}\mu_5^{(q)}{% end %} | {% katex() %}N_q{% end %} |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| {% katex() %}\mathcal{L}_0{% end %} (survival) | 0.10 | 0.05 | 0.60 | 0.20 | 0.05 | 30 |
| {% katex() %}\mathcal{L}_1{% end %} (minimal) | 0.20 | 0.10 | 0.45 | 0.20 | 0.05 | 40 |
| {% katex() %}\mathcal{L}_2{% end %} (degraded) | 0.30 | 0.20 | 0.30 | 0.15 | 0.05 | 50 |
| {% katex() %}\mathcal{L}_3{% end %} (normal) | 0.25 | 0.25 | 0.20 | 0.20 | 0.10 | 60 |
| {% katex() %}\mathcal{L}_4{% end %} (full) | 0.20 | 0.25 | 0.15 | 0.20 | 0.20 | 60 |

</div>

Each row sums to 1.0. The prior weights and the \\(N_q\\) values are illustrative calibration inputs.

After round 1, the EXP3-IX update proceeds identically to {% term(url="#def-81", def="EXP3 variant with capped reward estimates") %}Definition 81{% end %}. The warm start only shifts the starting point, and {% term(url="#prop-60", def="EXP3-IX expected regret bound") %}Proposition 18{% end %}'s guarantee survives with one change. The \\(\ln K\\) term of the bound becomes \\(\ln(1/\pi_j)\\), where \\(\pi_j\\) is the normalized initial weight of the comparator arm, and this exceeds \\(\ln K\\) by at most {% katex() %}\eta_0 N_q (\max_i \mu_i^{(q)} - \mu_j^{(q)}){% end %}, about 0.3 for the worst row of the table. If capability level transitions mid-partition (for example, battery triggers {% katex() %}\mathcal{L}_3 \to \mathcal{L}_2{% end %}), re-weight via {% katex() %}w_i \leftarrow w_i \cdot \mu_i^{(q_{\text{new}})} / \mu_i^{(q_{\text{old}})}{% end %} and renormalize, a single multiply-and-normalize pass over \\(K\\) entries.

**Compute Profile:** CPU: {% katex() %}O(K){% end %} for initialization: {% katex() %}K{% end %} exponential evaluations {% katex() %}w_i(0;q) = \exp(\eta_0 N_q \mu_i^{(q)}){% end %} plus one normalization pass, with the same cost on level-change re-weighting. Memory: {% katex() %}O(K \cdot |Q|){% end %} for one prior weight vector per capability level {% katex() %}q \in Q{% end %}.

> **Analogy:** A new doctor starting residency does not begin from zero. Medical school training (the prior) gives informed starting weights for each diagnostic approach, corrected by real patient outcomes.

**Logic:** An offline prior provides \\(N_q\\) virtual observations per capability level, shifting initial weights toward arms with high expected reward. Under the illustrative values of the {% term(url="#prop-61", def="Heuristic regret estimate with warm start and pruning") %}warm-start regret estimate{% end %} below, it cuts rounds-to-flattening by roughly 43%.

**Simulator validity guard.** The warm-start prior is valid only if the offline simulation accurately represents the deployment environment. When the non-stationarity detector ({% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %}) fires within the first \\(2 N_q\\) live rounds, the prior is discarded and weights reset to uniform. This also guards against Phase-0 measurements taken under anomalous or adversarially contaminated conditions. An additional guard applies when the simulator is systematically biased: if any arm's live empirical mean deviates from its simulated mean \\(\mu_i^{(q)}\\) by more than \\(\sigma_{\text{calib}} = 0.3\\) (calibration deviation threshold) within the first \\(N_q\\) live rounds, that arm's weight is reset to the uniform baseline \\(w_i = 1/K\\) regardless of non-stationarity detection. This bounds the mis-calibration correction delay to \\(N_q\\) rounds, so an arm whose offline performance was systematically overestimated or underestimated cannot bias action selection beyond that window. The remaining arms retain their warm-start weights, and only the individually miscalibrated arms are reset.

**Strategic Amnesia: detecting and responding to prior collapse.** The warm-start prior ({% term(url="#def-82", def="Bandit weights seeded from offline simulation") %}Definition 82{% end %}) injects \\(N_q\\) virtual observations into the initial weight distribution. Under nominal conditions this accelerates convergence by about 43% in the illustrative {% term(url="#prop-61", def="Heuristic regret estimate with warm start and pruning") %}warm-start regret estimate{% end %}. Under sustained jamming or severe distributional shift the priors become systematically wrong and bias the bandit toward sub-optimal arms for approximately \\(N_q\\) live ticks.

Monitor the KL divergence between the empirical arm-reward distribution observed in the field and the distribution implied by the prior:

{% katex(block=true) %}D_{\text{KL}}(\hat{P}_{\text{obs}}(t) | P_{\text{prior}}) = \sum_{i=1}^{K} \hat{p}_i(t) \ln \frac{\hat{p}_i(t)}{p_i^{\text{prior}}}{% end %}

where {% katex() %}\hat{p}_i(t){% end %} is the empirical reward frequency of arm \\(i\\) over a sliding window of \\(W = 20\\) ticks, and {% katex() %}p_i^{\text{prior}} \propto w_i(0; q){% end %} is the normalized warm-start weight. Under nominal conditions \\(D_{\text{KL}} \approx 0\\). {% katex() %}\hat{P}_\text{obs}{% end %} is computed from the **true rewards** \\(r_s\\) and never from the exploration-randomized arm selections, so \\(D_\text{KL}\\) responds to adversary strategy changes and ignores EXP3-IX's exploration variance.

**Circuit breaker.** When {% katex() %}D_{\text{KL}}(\hat{P}_{\text{obs}} | P_{\text{prior}}) > \varepsilon_{\text{conf}}{% end %} persists for \\(n_{\text{persist}} \geq 5\\) consecutive ticks (\\(\varepsilon_{\text{conf}} = 0.30\\) nats for RAVEN), the circuit breaker fires in four steps. First (detect), the KL breach is confirmed, meaning the offline simulation is no longer a valid model of the contested environment. Second (amnesia), weights reset to \\(w_i \to 1/K\\) (uniform) and all \\(N_q\\) virtual observations are discarded. The prior was a performance optimization with no safety role, so discarding it is safe by construction. Third (declare), the policy-confidence component of \\(\Psi(t)\\) is set to its minimum, emitting a low-\\(\Psi\\) meta-diagnostic that is checked against \\(\Psi_\text{fail}\\) to decide whether predictive handover preparation should begin. EXP3-IX re-learning from uniform weights continues, and handover waits until \\(\Psi(t)\\) actually crosses \\(\Psi_\text{fail}\\). Fourth (re-learn), EXP3-IX continues with uniform weights from the reset point, and {% term(url="#prop-60", def="EXP3-IX expected regret bound") %}Proposition 18{% end %}'s adversarial regret bound applies from reset onward.

**Re-entry hysteresis.** The circuit breaker clears only when {% katex() %}D_{\text{KL}}(\hat{P}_\text{obs} | P_\text{prior}) < \varepsilon_\text{conf} - \varepsilon_\text{hyst} = 0.25{% end %} nats and remains below this level for \\(N_\text{persist} = 5\\) consecutive ticks. This prevents oscillation when \\(D_\text{KL}\\) hovers near the trigger threshold.

**Cascading reset guard.** If the Strategic Amnesia trigger fires more than once within a single relearn window (\\(T_\text{relearn} = B \times T_\text{tick}\\), where \\(B\\) is the relearn window length in ticks, a deployment parameter), the system enters Degraded Policy Mode. The bandit's action distribution freezes to the most recent non-uniform weights, and all actions are gated by the Safe Action Filter ({% term(url="#def-89", def="Filter that blocks actions past the gain-delay limit") %}Definition 89{% end %}). Degraded Policy Mode exits after \\(T_\text{stable} = 3 \times T_\text{relearn}\\) with no additional amnesia triggers.

*Notation: \\(\varepsilon_\text{conf} = 0.30\\) nats and \\(\Psi_\text{fail} = 0.30\\) share the same numeric value but are independent parameters with different units (nats vs. dimensionless confidence score). The coincidence is accidental, and field calibration may change either independently.*

<span id="def-83"></span>
**Definition 83** (Connectivity-Pruned Contextual Arm Set). *Let {% katex() %}b_C(t) = \min(3,\; \lfloor 4 C(t) \rfloor) \in \{0,1,2,3\}{% end %} be the 2-bit connectivity bucket, the same four-way quantization that {% term(url="#def-87", def="Two-bit quantization of partition state into 64 contexts") %}Definition 87{% end %} applies to its partition-state variables later in this article. Define the minimum connectivity requirement for arm \\(i\\) as the bucket threshold {% katex() %}\bar{b}_i{% end %} below which arm \\(i\\) is physically infeasible. The active arm set is:*

{% katex(block=true) %}
\mathcal{A}(t) = \bigl\{\,i \in \{1,\ldots,K\} : b_C(t) \geq \bar{b}_i\,\bigr\}
{% end %}

*The EXP3-IX selection and weight-update rules of {% term(url="#def-81", def="EXP3 variant with capped reward estimates") %}Definition 81{% end %} are restricted to {% katex() %}\mathcal{A}(t){% end %}: inactive arms are neither pulled nor updated. Their weights freeze at the last active value and resume when \\(C(t)\\) recovers.*

*Re-activation protocol: when an arm transitions from frozen to active (connectivity regime improves), its weight is reset to the arithmetic mean of the current active arms' weights, and the frozen value is dropped. This gives a neutral prior relative to the current rewards without the over-optimism of a full uniform reset. The frozen arm's stale weight was calibrated to a different regime, and the current peer weights are the best available estimate for the new one.*

**RAVEN arm connectivity thresholds** (arm description and the connectivity bucket at which each arm becomes feasible):

| Arm | Action | {% katex() %}\bar{b}_i{% end %} | Min \\(C(t)\\) | Infeasible when |
| :--- | :--- | :---: | :---: | :--- |
| 1 | {% katex() %}k_N{% end %} shape tuning | 0 | any | Never, local compute only |
| 2 | Gossip fanout rate | 1 | {% katex() %}C \geq 0.25{% end %} | Denied regime (no peers reachable) |
| 3 | MAPE-K tick interval | 0 | any | Never, local compute only |
| 4 | Anomaly threshold | 0 | any | Never, local compute only |
| 5 | Cross-cluster priority | 2 | {% katex() %}C \geq 0.50{% end %} | Denied or Degraded |

Active arm count {% katex() %}K_{\text{eff}}(t) = |\mathcal{A}(t)|{% end %}: **3 arms** when \\(C(t) < 0.25\\) (Denied or low-link Intermittent), **4 arms** when {% katex() %}0.25 \leq C(t) < 0.50{% end %} (Degraded), and **5 arms** when {% katex() %}C(t) \geq 0.50{% end %} (Connected or high-rate Degraded).

Context integration with {% term(url="#def-87", def="Two-bit quantization of partition state into 64 contexts") %}Definition 87{% end %} is achieved by appending the 2-bit \\(b_C(t)\\) field into the context index. The enhanced index is 8 bits (\\(2\\,\text{bits} \times 4\\) variables), giving \\(256\\) contexts \\(\times K\\) arms \\(\times 4\\) bytes = 8 KB for \\(K=8\\), still MCU-feasible. On the adversarial side, an adversary who drives \\(C(t)\\) below {% katex() %}0.25{% end %} to freeze arms 2 and 5 cannot raise the regret bound against the remaining arms \\(\\{1,3,4\\}\\). Those arms remain active, and the adversarial guarantee ({% term(url="#prop-60", def="EXP3-IX expected regret bound") %}Proposition 18{% end %}) applies within {% katex() %}\mathcal{A}(t){% end %}.

> **Emergency arm set (K_eff floor).** When {% katex() %}\mathcal{A}(t) = \emptyset{% end %}, all arms pruned by the bandwidth constraint in AES conditions, the active set falls back to the single lowest-bandwidth arm, guaranteeing \\(K_{\text{eff}} \geq 1\\) at all times and preventing division by zero in the EXP3-IX weight normalization.

**Emergency arm set construction.** If {% katex() %}\mathcal{A}(t) = \emptyset{% end %}, the arm set falls back to:

{% katex(block=true) %}\mathcal{A}(t) = \{i : b_C(t) \geq \bar{b}_i\} \cup \mathcal{A}_{\text{emergency}}{% end %}

where {% katex() %}\mathcal{A}_{\text{emergency}}{% end %} contains the single lowest-bandwidth arm ({% katex() %}\min_i \bar{b}_i{% end %} across all \\(i\\)), typically the most conservative autonomy mode (for example, OBSERVE-only). This guarantees {% katex() %}K_{\text{eff}} \geq 1{% end %} at all times, preventing division by zero in the EXP3-IX softmax weight normalization.

This condition arises only in AES (Autonomic Emergency State), where \\(b_C(t)\\) has collapsed below even the minimum arm threshold. The autonomy confidence score \\(\Psi(t)\\) should already have triggered AES entry before \\(K_{\text{eff}} = 0\\) is reached, so the floor is a second line of defense.

*Single-arm emergency fallback: when \\(K_\text{eff} = 1\\) (fleet-wide AES conditions where the gossip network is fully unavailable), the EXP3-IX algorithm degenerates to a deterministic policy whose sole active arm is the emergency-mode arm (lowest-energy, highest-safety configuration). The regret bound of {% term(url="#prop-60", def="EXP3-IX expected regret bound") %}Proposition 18{% end %} becomes trivial here, because with one arm there is no choice to learn. The system keeps its last non-uniform weight vector in memory, so when gossip connectivity is restored and \\(K_\text{eff}\\) increases, the bandit resumes from its pre-blackout state.*

**Compute Profile:** CPU: {% katex() %}O(K){% end %} per decision round: one connectivity-bucket comparison per arm to build {% katex() %}\mathcal{A}(t){% end %}, then EXP3-IX update restricted to {% katex() %}K_{\text{eff}} \leq K{% end %} active arms. Memory: {% katex() %}O(K){% end %}, with the full weight vector retained, since inactive arms hold frozen weights at zero additional memory cost. Connectivity pruning reduces per-round CPU proportionally.

### Emergency Reset Protocol

When the dominant arm weight ratio exceeds the collapse threshold, {% katex() %}\max_i w_i(t) / \sum_j w_j(t) > \psi_{\text{collapse}}{% end %} (default {% katex() %}\psi_{\text{collapse}} = 0.95{% end %}), the weight distribution has collapsed to a degenerate point mass, concentrating nearly all selection probability on a single arm. In this state the bandit has effectively abandoned exploration and is vulnerable to adversarial exploitation of the dominant arm.

> **Analogy:** A compass magnetized by a nearby object. Tier 1 is tapping it (small perturbation), Tier 2 is degaussing and reloading factory calibration, Tier 3 is replacing it entirely.

**Logic:** Weight collapse concentrates selection probability on one arm, and the three-tier ladder injects progressively more entropy, discarding accumulated learning only when lighter perturbations fail to restore exploration.

A three-tier reset ladder handles collapse without discarding accumulated learning unnecessarily:

**Tier 1: Random Walk Injection.** Triggers when collapse is detected for 1 cycle. Add a constant {% katex() %}\epsilon_{\text{rw}} = 0.05{% end %} to every arm weight, then renormalize:

{% katex(block=true) %}
w_i \leftarrow w_i + \epsilon_{\text{rw}}, \qquad w_i \leftarrow w_i / \sum_j w_j
{% end %}

This injects a small exploratory perturbation while preserving the relative ordering of arm weights. If the collapse was caused by a reward spike on one arm, the perturbation allows other arms to recover within a few rounds.

**Tier 2: Partial Reset.** Triggers when the non-stationarity detector ({% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %}) fires AND collapse is still detected after Tier 1. Reset weights to the offline priors from {% term(url="#def-82", def="Bandit weights seeded from offline simulation") %}Definition 82{% end %}, but retain only half the virtual observation credit:

{% katex(block=true) %}
w_i \leftarrow \exp\!\bigl(\eta_0 \cdot (N_q/2) \cdot \mu_i^{(q)}\bigr), \qquad \text{then renormalize}
{% end %}

Halving {% katex() %}N_q{% end %} reduces the warm-start's influence, allowing the bandit to adapt faster to the shifted environment while retaining some prior structure. This is appropriate when the environment has changed but the prior still partially applies.

**Tier 3: Full Reset.** Triggers when both Tier 1 and Tier 2 failed to resolve collapse within {% katex() %}T_{\text{reset}} = 30{% end %} cycles. Reinitialize all weights uniformly:

{% katex(block=true) %}
w_i \leftarrow 1/K \quad \forall\, i
{% end %}

After a full reset, the system re-enters the cold-start phase with {% term(url="#prop-60", def="EXP3-IX expected regret bound") %}Proposition 18{% end %}'s adversarial guarantee applying from that reset point onward. The prior is discarded entirely, because the offline simulation is no longer a valid model of the contested environment.

**Adaptation lag bound.** When the environment changes faster than {% katex() %}1/T_{\text{reset}}{% end %}, the warm-start provides no benefit over uniform initialization. For the 30-cycle default at RAVEN's 5 s MAPE-K tick, {% katex() %}T_{\text{reset}} = 150{% end %} s and this bound is approximately 0.007 Hz. Environment state changes faster than every 150 seconds (2.5 minutes) defeat the warm-start entirely, since the reset ladder cannot complete a full Tier 1 → Tier 2 → Tier 3 cycle before the environment shifts again. In high-tempo adversarial environments (jamming patterns cycling faster than 2.5 minutes), configure {% katex() %}T_{\text{reset}} \leq 5{% end %} cycles (25 s) and treat the warm-start as a cold-start accelerator in place of a reliable prior.

<span id="prop-61"></span>
**Warm-Start and Contextual Regret Estimate.** Let {% katex() %}\bar{K} = (1/T)\sum_{t=1}^T |\mathcal{A}(t)|{% end %} be the time-averaged active arm count, and let {% katex() %}N_q{% end %} be the warm-start virtual observation count at capability level \\(q\\). A heuristic estimate of the combined regret is:

> Pre-loading RAVEN's bandit with offline simulation results acts like giving a new employee a comprehensive handbook before their first day. The system already knows roughly which decisions work well in each connectivity regime, so by this estimate it needs 43% fewer rounds to reach the flattening threshold that a cold-start system reaches through expensive trial and error.

{% katex(block=true) %}
R_T^{\mathrm{warm+ctx}} \;\leq\; 2\sqrt{(T - N_q)\;\bar{K}\;\ln \bar{K}}
{% end %}

*(valid for {% katex() %}T > N_q{% end %}, and for {% katex() %}T \leq N_q{% end %} the estimate is governed by the initial weight divergence from the optimal arm.)*

*Where the estimate comes from.* Within each round, the EXP3-IX analysis of {% term(url="#prop-60", def="EXP3-IX expected regret bound") %}Proposition 18{% end %} applies over the active set {% katex() %}\mathcal{A}(t){% end %} with {% katex() %}K_{\text{eff}}(t){% end %} arms. Replacing per-round {% katex() %}K_{\text{eff}}(t){% end %} with its mean {% katex() %}\bar{K}{% end %} gives {% katex() %}R_T^{\text{ctx}} \approx 2\sqrt{T\,\bar{K}\,\ln \bar{K}}{% end %}, but this step is no valid Jensen bound, because {% katex() %}K \ln K{% end %} is convex and its mean can exceed its value at the mean. The warm-start step is a modeling assumption: a prior that concentrates weight on the optimal arm is treated as {% katex() %}N_q{% end %} rounds of pre-credited exploration, which replaces \\(T\\) with \\(T - N_q\\). The figures below are therefore planning estimates, not certified bounds.*

**Regret convergence comparison** (RAVEN {% katex() %}\mathcal{L}_3{% end %}, CONVOY-level denial: {% katex() %}\bar{K} = 3.5{% end %}, {% katex() %}N_3 = 60{% end %}):

{% katex(block=true) %}
R_T^{\mathrm{base}} = 2\sqrt{T \cdot 5 \cdot \ln 5} \approx 5.67\sqrt{T}, \qquad
R_T^{\mathrm{warm+ctx}} \approx 2\sqrt{(T - 60) \cdot 3.5 \cdot \ln 3.5} \approx 4.19\sqrt{T - 60}
{% end %}

<div class="illustrative">

| Rounds \\(T\\) | Baseline {% katex() %}R^{\mathrm{base}}{% end %} | Warm-start {% katex() %}R^{\mathrm{warm}}{% end %} | Contextual {% katex() %}R^{\mathrm{ctx}}{% end %} | Combined {% katex() %}R^{\mathrm{w+c}}{% end %} | % reduction |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 57 | 36 | 42 | 26 | 53% |
| 250 | 90 | 78 | 66 | 58 | 36% |
| 500 | 127 | 119 | 94 | 88 | 31% |
| 750 | 155 | 149 | 115 | 110 | 29% |
| 1000 | 179 | 174 | 132 | 128 | 28% |
| 2000 | 254 | 250 | 187 | 185 | 27% |

</div>

*Column formulas*: {% katex() %}R^{\mathrm{base}} = 5.67\sqrt{T}{% end %}, {% katex() %}R^{\mathrm{warm}} = 5.67\sqrt{T-60}{% end %}, {% katex() %}R^{\mathrm{ctx}} = 4.19\sqrt{T}{% end %} ({% katex() %}\bar{K}=3.5{% end %}, same \\(T\\)), and {% katex() %}R^{\mathrm{w+c}} = 4.19\sqrt{T-60}{% end %}. The cumulative-regret reduction in the last column settles toward {% katex() %}1 - 4.19/5.67 \approx 26\%{% end %} as \\(T\\) grows, and the larger gain shows up in rounds-to-flattening below.

**Per-round regret flattening**: the per-round regret {% katex() %}R_T/T{% end %} falls below 0.12 reward units per round at:

{% katex(block=true) %}
T_{\mathrm{base}} \approx \left(\frac{5.67}{0.12}\right)^2 = 2233 \text{ rounds}, \qquad
T_{\mathrm{w+c}} \approx \left(\frac{4.19}{0.12}\right)^2 + 60 \approx 1279 \text{ rounds}
{% end %}

The combined method reaches the convergence threshold at round 1279 versus the baseline's round 2233, **43% fewer rounds** by this estimate, which meets the "at least 40% faster flattening" target. In denial-heavy deployments ({% katex() %}\bar{K} = 3.0{% end %}, coefficient {% katex() %}2\sqrt{3 \ln 3} \approx 3.63{% end %}): {% katex() %}T_{\mathrm{w+c}} \approx (3.63/0.12)^2 + 60 \approx 975{% end %} rounds versus 2233, **56% fewer rounds**.

> By this estimate, RAVEN's cold-start bandit stays above the 0.12 per-round regret level for roughly the first 2200 decision rounds (about 3.1 hours at one round per 5 s MAPE-K tick). With the capability-level warm-start and C(t) pruning, this shrinks to about 1280 rounds (about 1.8 hours) under moderate denial. That removes about 1.3 hours from the "unprotected window" during which the system is still learning, in scenarios where threats escalate within minutes.

> **Empirical status**: The 43% round-count reduction and the specific \\(\bar{K} = 3.5\\) figure come from the estimate above evaluated at illustrative values (\\(\bar{K} = 3.5\\), \\(N_3 = 60\\)) and from no field measurement. The reduction scales with how well the offline prior matches field conditions and should be re-measured when the deployment environment differs significantly from the simulation regime.

The \\(\sqrt{T - N_q}\\) savings from the warm-start prior require that the prior's arm weight concentrations are calibrated to field conditions as well as simulation conditions. A prior trained with different fault injection rates, terrain models, or RF environment models can concentrate weight on arms that are suboptimal in the field. Because the warm-start suppresses early exploration, the algorithm then corrects a wrong prior more slowly than a cold start would, and a badly miscalibrated prior reaches the convergence threshold later.

---

### Adversarial Non-Stationarity Detection

{% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3-IX{% end %} randomizes its responses but does not detect *when* the adversary changes strategy. Natural \\(Q\\)-changes (weather, battery depletion) and adversarial \\(Q\\)-changes (coordinated jamming) produce similar rate-shift signatures on the transition dimension alone. The discriminating signal is that adversarial changes are **correlated with defender actions**: the adversary observes selections and responds. Natural environmental drift is uncorrelated with what the defender just chose.

<span id="def-84"></span>

**Definition 84** (Adversarial Non-Stationarity Detector). Two parallel CUSUM statistics {{ cite(ref="13", title="Page (1954). Continuous Inspection Schemes") }} track transition rate {% katex() %}q_{ij}{% end %} for a monitored regime pair \\((i, j)\\):

*Rate-shift CUSUM*:

{% katex(block=true) %}
S_t^Q = \max\!\left(0,\; S_{t-1}^Q + \hat{q}_{ij}(t) - q_{ij}^{\mathrm{base}} - \delta_Q\right)
{% end %}

*Action-correlation CUSUM*:

{% katex(block=true) %}
S_t^{\mathrm{corr}} = \max\!\left(0,\; S_{t-1}^{\mathrm{corr}} + \hat{\rho}(a_t,\, \Delta q_t) - \delta_{\mathrm{corr}}\right)
{% end %}

where {% katex() %}\hat{\rho}(a_t, \Delta q_t){% end %} is the sliding-window sample correlation between the defender's most recent action \\(a_t\\) and the concurrent \\(Q\\)-change magnitude \\(\Delta q_t\\). Alarms fire when \\(S_t^Q > h_Q\\) and/or {% katex() %}S_t^{\mathrm{corr}} > h_{\mathrm{corr}}{% end %}.

| \\(S_t^Q\\) | {% katex() %}S_t^{\mathrm{corr}}{% end %} | Diagnosis | Response |
| :--- | :--- | :--- | :--- |
| Below \\(h_Q\\) | Below {% katex() %}h_{\mathrm{corr}}{% end %} | No change | Continue current policy |
| Above \\(h_Q\\) | Below {% katex() %}h_{\mathrm{corr}}{% end %} | Natural drift | Update \\(Q\\) baseline |
| Above \\(h_Q\\) | Above {% katex() %}h_{\mathrm{corr}}{% end %} | Adversarial | Switch to EXP3-IX \\(\sigma^\*\\) and alert operators |
| Below \\(h_Q\\) | Above {% katex() %}h_{\mathrm{corr}}{% end %} | Spurious | Log, take no action |

**Example**: In {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}, a jammer monitoring mesh-re-establishment traffic consistently increases {% katex() %}q_{\text{Intermittent}\to\text{Denied}}{% end %} within 3 to 5 transitions of the swarm selecting its standard re-route action. The action-correlation CUSUM {% katex() %}S_t^{\mathrm{corr}}{% end %} crosses {% katex() %}h_{\mathrm{corr}}{% end %} before \\(S_t^Q\\) does, exposing the adversarial pattern (rate shift correlated with defender selection) in place of treating it as weather-driven natural drift. On dual alarm, the swarm switches to \\(\sigma^\*\\) randomization and alerts the operator, and the jammer can no longer time bursts to exploit a predictable recovery window.

<span id="prop-62"></span>

**Proposition 19** (Q-Change Detection Delay Bound). For an adversarial rate shift of size \\(\delta > \delta_Q\\), the expected detection delay from onset \\(\tau\\) satisfies:

*{% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %}'s mountain terrain produces regime shifts lasting only 30 to 120 seconds, so the detector must fire within 15 seconds or the bandit never catches up.*

{% katex(block=true) %}
\mathbb{E}[T_{\mathrm{detect}} - \tau] \leq \frac{h_Q + O(1)}{\delta - \delta_Q}
{% end %}

The proposition bounds the expected number of transitions \\(T_{\text{detect}}\\) needed to identify a rate shift at false-alarm rates {% katex() %}\alpha_Q, \alpha_{\mathrm{corr}}{% end %}. Detection must complete within the environment's dwell time in any new regime, or the bandit keeps acting on a stale model. The shift size \\(\delta\\) is measured in the units of \\(q_{ij}\\), and the expected regime shift magnitude ranges from 0.1 to 0.5 *(illustrative value)* of the baseline rate across deployments. A false-alarm rate of 0.05 *(illustrative value)* is typical. For {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %}, regime shifts last 30 to 120 s *(illustrative value)*, so \\(T_{\text{detect}}\\) calibrated above 15 s *(illustrative value)* produces adaptation that is permanently lagged behind real conditions.

The dual false alarm rate satisfies:

{% katex(block=true) %}
P\!\left(S_t^Q > h_Q \wedge S_t^{\mathrm{corr}} > h_{\mathrm{corr}} \;\Big|\; H_0\right) \leq \alpha_Q \cdot \alpha_{\mathrm{corr}}
{% end %}

where {% katex() %}\alpha_Q, \alpha_{\mathrm{corr}}{% end %} are the individual CUSUM false-alarm rates under null hypothesis \\(H_0\\) (no adversarial change).

*When both CUSUM detectors fire in the same tick, indicating simultaneous detection of a shift in two distinct statistics, the system treats these as a single compound trigger. The response is the same as for a single CUSUM trigger (invoke the Non-Stationarity Detector, {% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %}). The KL-divergence threshold for the Strategic Amnesia circuit breaker is halved, though, to account for the higher confidence that a true regime shift has occurred.*

*Proof.* The rate-CUSUM delay bound follows from Wald's identity applied to the CUSUM random walk with drift {% katex() %}\delta - \delta_Q > 0{% end %}. The product bound assumes that \\(S_t^Q\\) and {% katex() %}S_t^{\mathrm{corr}}{% end %} are independent under \\(H_0\\). That is a modeling assumption: with no adversarial change, the defender's randomized policy is independent of environmental noise, so defender actions and natural \\(Q\\)-changes are uncorrelated by design, and the bound treats this as independence of the two statistics. \\(\square\\)

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} calibration** (\\(h_Q = 5\\), {% katex() %}\delta_Q = 0.2 \cdot q_{\mathrm{base}}{% end %}, {% katex() %}h_{\mathrm{corr}} = 3{% end %}, \\(\alpha_Q = 0.01\\), {% katex() %}\alpha_{\mathrm{corr}} = 0.05{% end %}): dual false alarm rate \\(\leq 0.0005\\) per transition (approximately one false alarm per 2,000 transitions, about 5 h *(theoretical bound)* of operation at the transition pace below). The expected detection delay is \\(\leq 13\\) *(theoretical bound)* transitions from jamming onset for an illustrative shift size (approximately 2 min *(illustrative value)* at {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}'s observed transition rates).

> **Empirical status**: The threshold values \\(h_Q = 5\\), {% katex() %}\delta_Q = 0.2 \cdot q_{\mathrm{base}}{% end %}, and the 30 to 120 s {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} regime-dwell figure are illustrative values. The detection delay guarantee scales inversely with the margin \\(\delta - \delta_Q\\), so deployments with smaller regime-shift magnitudes than {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %}'s mountain terrain will see proportionally longer detection windows and must re-tune \\(h_Q\\) from at least 50 observed shift events.

The detection delay bound \\((h_Q + O(1))/(\delta - \delta_Q)\\) diverges as \\(\delta \to \delta_Q^+\\). When the adversary produces shifts just above the sensitivity threshold, the bound becomes arbitrarily large, and detection delay can exceed the dwell time of the new regime. In this marginal-shift case, reducing \\(h_Q\\) to lower detection delay trades directly against a higher false-alarm rate in steady state, so calibration requires measuring the actual regime-shift magnitude distribution from at least 50 observed events before setting the threshold.

<span id="term-thompson"></span>

### Probabilistic Extension: Thompson Sampling

{% term(url="#term-thompson", def="Bayesian bandit that samples from Beta posteriors") %}Thompson Sampling{% end %} {{ cite(ref="14", title="Thompson (1933). On the Likelihood That One Unknown Probability Exceeds Another") }} is the Bayesian dual of {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} and {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %}. Where {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} uses optimistic confidence bounds and {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %} uses adversarial weight updates, {% term(url="#term-thompson", def="Bayesian bandit that samples from Beta posteriors") %}Thompson Sampling{% end %} maintains a **posterior distribution** over each arm's reward probability and samples from it.

**Mechanism**: Model each parameter arm \\(k\\) with a Beta prior {% katex() %}\text{Beta}(\alpha_k, \beta_k){% end %}. At each round, one sample \\(\theta_k(t)\\) is drawn from each arm's current posterior and the arm with the highest sampled value is selected. Arms with more uncertainty have wider posteriors and are therefore more likely to win the sample competition.

{% katex(block=true) %}
\theta_k(t) \sim \text{Beta}(\alpha_k(t),\, \beta_k(t)), \quad a^*(t) = \arg\max_k \theta_k(t)
{% end %}

After observing binary reward {% katex() %}r \in \{0,1\}{% end %}, the selected arm's Beta parameters are updated by incrementing {% katex() %}\alpha_{a^*}{% end %} on success and {% katex() %}\beta_{a^*}{% end %} on failure, tightening the posterior around the arm's true success rate.

{% katex(block=true) %}
\alpha_{a^*}(t+1) = \alpha_{a^*}(t) + r, \quad \beta_{a^*}(t+1) = \beta_{a^*}(t) + (1 - r)
{% end %}

**Why this matters for edge systems**: {% term(url="#term-thompson", def="Bayesian bandit that samples from Beta posteriors") %}Thompson Sampling{% end %} achieves {% katex() %}O(\sqrt{TK \ln T}){% end %} Bayesian regret in stochastic environments, comparable to {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} and often faster to converge in empirical comparisons. The Beta posterior also **encodes uncertainty directly**. A parameter with few observations has a flat, wide posterior, and one with many observations concentrates. In contested environments where some {% term(url="@/blog/2026-01-15/index.md#scenario-outpost", def="127-sensor perimeter mesh under jamming") %}OUTPOST{% end %} sensors are intermittently partitioned, {% term(url="#term-thompson", def="Bayesian bandit that samples from Beta posteriors") %}Thompson Sampling{% end %} degrades gracefully. Arms without recent data retain high uncertainty (wide Beta) and are explored in proportion to it. {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} can over-confidently exploit such arms, and {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %} penalizes them uniformly.

**Reconnection handling**: When a partitioned node reconnects, its prior \\((\alpha_k, \beta_k)\\) is exactly the right representation of pre-partition knowledge. Stale {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} confidence bounds are harder to interpret after a partition, and Beta posteriors compose naturally with {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %}-propagated priors from peer nodes.

Each peer initializes from the shared prior \\((\alpha_0 = 1, \beta_0 = 1)\\) and tracks only observed successes \\(s_i\\) and failures \\(f_i\\) (excluding the prior). The merged posterior is: {% katex() %}\alpha^{\text{merged}} = \alpha_0 + \sum_i s_i{% end %}, {% katex() %}\beta^{\text{merged}} = \beta_0 + \sum_i f_i{% end %}. This avoids prior double-counting by tracking raw outcomes in place of full posterior parameters.

**Fleet-level parameter reconciliation, scalar parameters**: The Beta posterior merge above handles bandit arm parameters. {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragility{% end %} operates at fleet level ({% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Definition 79{% end %}: \\(A\\) is measured across the fleet's aggregate performance). Learning happens cluster-scoped during partition, where each cluster independently updates its local \\(A\\) estimate from local stress-response observations.

When two clusters reconnect, they may have diverged on scalar {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} parameters: cluster 1 observed {% katex() %}\hat{A}_1{% end %} over \\(N_1\\) trials, and cluster 2 observed {% katex() %}\hat{A}_2{% end %} over \\(N_2\\) trials. The reconciliation rule is a precision-weighted average (inverse-variance weighting under Gaussian approximation): {% katex() %}\hat{A}_{\text{merged}} = (N_1 \hat{A}_1 + N_2 \hat{A}_2) / (N_1 + N_2){% end %}, equivalent to pooling all observations and recomputing the sample mean.

**Precondition**: this merge is valid only if the two clusters experienced the same stress regime. If cluster 1 experienced 20-minute partitions and cluster 2 experienced 5-minute partitions, their \\(\hat{A}\\) estimates are at different points on the \\(A(\sigma)\\) curve and must not be averaged. Separate \\(\hat{A}(\sigma_k)\\) estimates are kept per stress level. For {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} with a uniform partition-duration distribution (mission-assigned blackout schedule), reconciliation reduces to the simple weighted average. For opportunistic partitions (terrain-driven, duration-variable), track \\(\hat{A}\\) per duration bucket.

The {% term(url="@/blog/2026-02-05/index.md#def-58", def="Replicated data type that merges without coordination") %}CRDT{% end %} mechanism for this merge keeps, per bucket, a G-Counter for \\(N_k\\) and a PN-Counter for the sum \\(\hat{A}_k \cdot N_k\\) (which can be negative). Each counter holds one entry per node and merges by per-entry maximum, after which {% katex() %}\hat{A}_k = \text{sum}_k / N_k{% end %} is recomputed. Plain coordinate-wise addition would not be idempotent, so a repeated merge would double-count.

{% katex(block=true) %}
\alpha_k^{\text{merged}} = \alpha_0 + \sum_{i \in \text{peers}} s_k^{(i)}, \quad \beta_k^{\text{merged}} = \beta_0 + \sum_{i \in \text{peers}} f_k^{(i)}
{% end %}

**Recommendation**: Use {% term(url="#term-thompson", def="Bayesian bandit that samples from Beta posteriors") %}Thompson Sampling{% end %} as the default for commercial edge deployments ({% term(url="@/blog/2026-01-15/index.md#scenario-autohauler", def="34 autonomous haul trucks in an open-pit mine") %}AUTOHAULER{% end %}, {% term(url="@/blog/2026-01-15/index.md#scenario-gridedge", def="Power distribution grid whose protective relays must isolate faults within 500 ms") %}GRIDEDGE{% end %}) where rewards are stochastic but not adversarially structured. Use {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3{% end %} for contested tactical environments ({% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}, {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %}) where adversarial parameter manipulation is a threat model.

Table: Decision algorithm selection guide.

| Algorithm | Regret Bound | Non-stationarity | Adversarial Robustness | Complexity | Best For |
| :--- | :--- | :--- | :--- | :--- | :--- |
| UCB | {% katex() %}O(\sqrt{KT\ln T}){% end %} | Poor (assumes stationary) | Low | Low | Stationary environments |
| EXP3 | {% katex() %}O(\sqrt{KT\ln K}){% end %} | Moderate (sliding window) | High (near-minimax against an oblivious adversary) | Low | Adversarial/non-stationary |
| Thompson Sampling | {% katex() %}O(\sqrt{KT\ln T}){% end %} | Good (prior updating) | Moderate | Medium | Bayesian, posterior updates |

After 1000 *(illustrative value)* {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %} cycles, {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}'s learned policy uses packet loss rate as a switching condition. If loss exceeds 30% *(illustrative value)*, gossip interval is set to 3s *(illustrative value)*. If loss is below 5% *(illustrative value)*, interval is 8s *(illustrative value)*, and otherwise it holds at 5s *(illustrative value)*.

This policy illustrates how bandit algorithms can discover relationships between environmental conditions and optimal parameters, relationships that may not be apparent from design-time analysis alone.

---

### Delayed-Feedback Extension: Weibull-Aware Tuning Loop

The three algorithms above assume reward is observed before the next arm pull. Under Weibull partitions ({% term(url="@/blog/2026-01-15/index.md#def-13", def="Weibull model of partition durations") %}Definition 13{% end %}) with \\(k_N < 1\\), the reward signal for the shape-parameter bandit ({% term(url="@/blog/2026-01-15/index.md#def-14", def="Bandit that tunes the Weibull shape online") %}Definition 14{% end %}) is measured as realized partition cost relative to prediction. It arrives only at partition end, potentially hours later. {% term(url="#def-85", def="EXP3-IX with a pending-reward buffer for rewards that arrive only at partition end") %}Definition 85{% end %} adapts {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3-IX{% end %} for this regime. The {% term(url="#prop-63", def="Heuristic regret estimate for EXP3-IX when rewards arrive only at partition end") %}delayed-feedback regret estimate{% end %} sizes the regret degradation. {% term(url="#def-86", def="Interim reward from CPU temperature, battery drain, MAPE-K loop rate and partition accumulator") %}Definition 86{% end %} provides an immediate surrogate reward when the true mission outcome is unavailable. {% term(url="#def-87", def="Two-bit quantization of partition state into 64 contexts") %}Definition 87{% end %} discretizes partition context into O(1) memory.

<span id="def-85"></span>

**Definition 85** (Delayed-Feedback EXP3-IX {{ cite(ref="15", title="Joulani, György & Szepesvári (2013). Online Learning under Delayed Feedback") }}). Let the feedback delay for pull at partition onset \\(s\\) be {% katex() %}d_s = T_N^{(s)}{% end %}, the actual partition duration, observed only at partition end. Define batch window {% katex() %}B = \lceil E[T_N] \rceil{% end %} (one expected partition, LUT-approximated per Definition 13). \\(T_N\\) is the partition duration random variable from Definition 13, and \\(k_N\\) is the same shape parameter as Definition 14. The **pending buffer** {% katex() %}\mathcal{P}{% end %} holds \\((k_s,\\; s)\\) pairs for pulls awaiting reward, and its capacity is bounded by {% katex() %}|\mathcal{P}| \leq \lfloor Q_{0.95} / T_{\min} \rfloor{% end %} entries (a static upper bound that the MCU can allocate). At each partition event \\(s\\):

On each pull, arm {% katex() %}k_s \in \{0.3, 0.4, \ldots, 1.0\}{% end %} is selected per {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3-IX{% end %} weights and \\((k_s,\\; s)\\) is appended to {% katex() %}\mathcal{P}{% end %}. On receiving feedback at partition end (time \\(s + d_s\\)), the true reward {% katex() %}r_s = -\max(0,\; T_{\text{acc}}^{(s)} - E[T_N \mid k_s]) / Q_{0.95}(k_s){% end %} ({% term(url="@/blog/2026-01-15/index.md#def-14", def="Bandit that tunes the Weibull shape online") %}Definition 14{% end %} reward signal) is computed and \\((k_s,\\; s)\\) is removed from {% katex() %}\mathcal{P}{% end %}. The weight is then updated with {% katex() %}\hat{r}_{k_s}^{\text{IX}} = r_s / (p_{k_s}(s) + \gamma){}{% end %}, and \\(w_{k_s}\\) is updated per {% term(url="#def-81", def="EXP3 variant with capped reward estimates") %}Definition 81{% end %}.

*Buffer overflow handling: when actual feedback delay exceeds B ticks and the buffer is full, the oldest pending reward is dropped without a weight update. A dropped-reward counter increments. If the dropped-reward rate exceeds 0.10 (10% of rounds), this signals that the Weibull partition model has underestimated {% katex() %}\mathbb{E}[T_N]{% end %} and the buffer size should be increased: {% katex() %}B_\text{new} = \lceil 1.5 \times B_\text{current} \rceil{% end %}, up to a hard maximum \\(B_\text{max} = 500\\) rounds. The dropped-reward count is included in the Local Surrogate Reward ({% term(url="#def-86", def="Interim reward from CPU temperature, battery drain, MAPE-K loop rate and partition accumulator") %}Definition 86{% end %}) as a negative signal.*

<span id="prop-63"></span>

**Regret Under Heavy-Tailed Delay.** Under Definition 85 with \\(T\\) partition events and batch window \\(B = \lceil E[T_N] \rceil\\), a heuristic estimate of the regret is:

> Long partitions mean feedback about past decisions arrives late. This estimate puts the regret bound under late-arriving feedback at about {% katex() %}\sqrt{2}{% end %} times the bound with instant feedback, when the batch window matches the expected partition duration. RAVEN operating under heavy-tailed partition delays then carries about 41% more regret budget than it would with a perfect radio link.

{% katex(block=true) %}
R_T^{\text{delay}} \leq 2\sqrt{T K \ln K} \cdot \sqrt{1 + E[T_N]/B} \leq 2\sqrt{2} \cdot \sqrt{T K \ln K}
{% end %}

The estimate sizes delayed-feedback EXP3-IX regret as the instantaneous bound times a {% katex() %}\sqrt{1 + E[T_N]/B}{% end %} overhead factor, with batch window \\(B = \lceil E[T_N] \rceil\\). For {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} with \\(k_N = 0.62\\) *(illustrative value)*, the overhead factor evaluates to approximately \\(1.41\times\\) *(theoretical bound under illustrative parameters)* over the instantaneous bound. \\(E[T_N]\\) is the expected partition duration from {% term(url="@/blog/2026-01-15/index.md#def-13", def="Weibull model of partition durations") %}Definition 13{% end %} (Weibull Partition Duration Model, [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#def-13)). The estimate remains finite only when \\(k_N > 0\\), which requires verification from real partition duration data, and the Weibull assumption does not hold under deterministic or bimodal partition-duration distributions.

The factor {% katex() %}\sqrt{2}{% end %} is a constant independent of \\(k_N\\) or \\(\lambda_N\\), because setting \\(B\\) to the expected partition duration absorbs the delay into a single overhead term by construction. The estimate applies for all \\(k_N > 0\\), since {% katex() %}E[T_N] = \lambda_N \cdot \Gamma(1 + 1/k_N){% end %} is finite for every Weibull parameter. Contrast Pareto-distributed delays (\\(\alpha \leq 1\\)): \\(E[d] = \infty\\) (for \\(\alpha \leq 2\\) the variance is already infinite), breaking all standard regret bounds.

*Where the estimate comes from.* Joulani, György and Szepesvári show that a constant feedback delay of \\(\tau\\) rounds multiplies adversarial regret by about \\(\sqrt{1 + \tau}\\). Indexing time by partition events, the estimate treats the delay as {% katex() %}E[T_N]/B{% end %} rounds, so choosing {% katex() %}B = \lceil E[T_N] \rceil{% end %} puts the factor at {% katex() %}\sqrt{2}{% end %} by construction. Random heavy-tailed delays fall outside that constant-delay result, so the factor is a planning estimate.*

**Composed regret bound.** The delayed-feedback regret estimate composes with the instantaneous EXP3-IX regret bound ({% term(url="#prop-60", def="EXP3-IX expected regret bound") %}Proposition 18{% end %}): when partition episodes are independent, the composed bound is at most {% katex() %}\sqrt{2}{% end %} times the instantaneous regret. When episodes are correlated, as during sustained adversarial conditions, the composed regret may exceed this by a factor proportional to the autocorrelation time \\(\tau_{\text{corr}}\\). Treat the {% katex() %}\sqrt{2}{% end %} factor as a lower bound on overhead in correlated regimes.

**{% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} calibration** (\\(k_N = 0.62\\), \\(\lambda_N = 4.62\\) hr, \\(K = 8\\), \\(T = 100\\) partition events): instantaneous bound {% katex() %}R_T \leq 2\sqrt{TK\ln K} \approx 82{% end %}, and the delayed bound {% katex() %}R_T^{\text{delay}} \leq 2\sqrt{2} \cdot \sqrt{TK\ln K} \approx 115{% end %}, about {% katex() %}\sqrt{2}{% end %} times the instantaneous bound.

For \\(k_N = 0.3\\) at the same \\(\lambda_N\\) (very heavy tail), {% katex() %}E[T_N]{% end %} is about 6.4 times its \\(k_N = 0.62\\) value ({% katex() %}\Gamma(4.33)/\Gamma(2.61) \approx 9.26/1.44{% end %}). If \\(B\\) is left at the \\(k_N = 0.62\\) value, {% katex() %}E[T_N]/B \approx 6.4{% end %} and regret inflates to about {% katex() %}\sqrt{7.4} \approx 2.7\times{% end %} instantaneous. That is the planning cost of catastrophic partitions before the bandit has seen enough events to recalibrate \\(B\\), and resetting {% katex() %}B = \lceil E[T_N] \rceil{% end %} restores the {% katex() %}\sqrt{2}{% end %} bound.

> The {% katex() %}\sqrt{2}{% end %} factor means delayed feedback, where reward arrives only at partition end, potentially hours after the decision, adds about 41% to the regret budget compared with instantaneous reward. For CONVOY with \\(k_N = 0.62\\), accepting delayed feedback (the only realistic option during multi-hour mountain partitions) inflates the regret bound from 82 to 115 reward units. The {% katex() %}\sqrt{2}{% end %} factor does not depend on how long the partition lasts, as long as the batch window \\(B\\) equals the expected partition duration, a single design choice that folds the delay into one factor.

> **Empirical status**: The \\(k_N = 0.62\\) shape parameter and the instantaneous and delayed bound values of 82 and 115 follow from illustrative {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} parameters. The {% katex() %}\sqrt{2}{% end %} overhead factor holds for any \\(k_N > 0\\) by the choice of \\(B\\), but the actual inflation in field trials depends on how closely \\(B\\) matches the realized mean partition duration. Re-calibrate \\(B\\) if field partition durations differ from the simulation estimate by more than 20%.

The \\(\sqrt{2}\\) overhead factor requires \\(B = \lceil E[T_N] \rceil\\). When the batch window is set from a stale or biased estimate of the expected partition duration, the overhead factor grows to \\(\sqrt{1 + E[T_N]_{\text{true}}/B}\\). A deployment where terrain or adversarial conditions cause partitions significantly longer than the simulation-estimated \\(E[T_N]\\) will find its batch window consistently too short. Phantom zero-reward updates then accumulate faster than the buffer absorbs them, and regret grows worse than the \\(\sqrt{2}\\) bound guarantees.

<span id="def-86"></span>

**Definition 86** (Local Surrogate Reward). During active partition (\\(\Xi = N\\)), before the true end-of-partition reward of Definition 85 arrives, the **surrogate reward** aggregates four MCU-local observables available on every MAPE-K tick:

| Signal | Symbol | Scale |
| :--- | :--- | :--- |
| CPU temperature deviation | {% katex() %}\Delta T_{\text{cpu}}(t){% end %} | {% katex() %}\Delta T_{\text{max}}{% end %} (throttle onset) |
| Battery drain excess | {% katex() %}\dot{E}_{\text{bat}}(t) - \dot{E}_0{% end %} | \\(\dot{E}_0\\) (idle drain) |
| MAPE-K loops per tick | {% katex() %}N_{\text{mape}}(t){% end %} | {% katex() %}N_{\text{mape}}^{\text{max}}{% end %} (stable rate) |
| Partition accumulator ratio | {% katex() %}T_{\text{acc}}(t){% end %} | {% katex() %}Q_{0.95}{% end %} (threshold from the Weibull circuit breaker of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-37)) |

{% katex(block=true) %}
r_{\text{surr}}(t) = -\left[w_1 \frac{\Delta T_{\text{cpu}}}{\Delta T_{\text{max}}} + w_2 \frac{\dot{E}_{\text{bat}} - \dot{E}_0}{\dot{E}_0} + w_3 \frac{N_{\text{mape}}}{N_{\text{mape}}^{\text{max}}} + w_4 \frac{T_{\text{acc}}}{Q_{0.95}} \right], \quad \sum_i w_i = 1
{% end %}

The surrogate reward computes a scalar in {% katex() %}[-1, 0]{% end %} from CPU temperature, battery drain, MAPE-K cycle count, and \\(T_{\text{acc}}\\) during partition, serving as an interim reward when the true partition-end reward is unavailable. Without it, multi-hour partitions cause severe EXP3-IX weight drift from reward starvation. Weights satisfy {% katex() %}w_1+w_2+w_3+w_4 = 1{% end %}. For {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %}, the battery weight is {% katex() %}w_2=0.35{% end %} *(illustrative value)* reflecting the vehicle platform's power sensitivity. Bias correction against the realized reward at each partition end is required, because without it surrogates systematically over-penalize compute-heavy but effective arms by attributing to them the running cost they incur precisely because they are active.

With each term clipped to \\([0,1]\\), {% katex() %}r_{\text{surr}}(t) \in [-1, 0]{% end %}. The surrogate is applied as a fractional weight update (weight {% katex() %}\beta_{\text{surr}} \in (0,1){% end %}) at each tick. When true reward \\(r_s\\) arrives at partition end, a **bias correction** {% katex() %}\Delta r = r_s - \beta_{\text{surr}} \cdot \bar{r}_{\text{surr}}{% end %}, where {% katex() %}\bar{r}_{\text{surr}}{% end %} is the partition-averaged surrogate, is applied as a one-shot weight update, preventing surrogate-induced drift from compounding across partitions.

> The surrogate reward tells the bandit "how well the system is doing right now" using signals available locally (CPU temperature, battery, MAPE-K loop health, partition accumulator). It is a proxy for the true mission outcome, which will only be known post-mission. The weight vector \\(w\\) encodes which subsystem health matters most, and a high \\(w_\text{battery}\\) means the bandit conserves power aggressively.

*The battery and MAPE-K overhead components of this surrogate reward use the power consumption model of the Autonomic Overhead Power Map, Definition 51 of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-51). Deployments that modify the overhead power map must recalibrate the surrogate reward weights accordingly.*

<span id="def-87"></span>

**Definition 87** (Partition Context Discretization). Arm selection is conditioned on three continuous partition-state variables, each quantized to 2 bits for O(1) lookup. Each variable \\(x\\) maps to bucket {% katex() %}b_x = \min(3,\; \lfloor 4x / x_{\max} \rfloor){% end %} via a single integer right-shift:

| Variable | {% katex() %}x_{\max}{% end %} | Bucket semantics |
| :--- | :--- | :--- |
| {% katex() %}T_{\text{acc}} / Q_{0.95}{% end %} | 1.0 | \\(b=0\\) early, \\(b=1\\) mid, \\(b=2\\) late, \\(b=3\\) past the Weibull circuit-breaker gate |
| {% katex() %}\hat{\pi}_N{% end %} (regime occupancy) | 1.0 | Quartiles of partition fraction |
| {% katex() %}Q_{\text{link}} \in [0,1]{% end %} | 1.0 | Link-quality quartiles |

The **context index** packs three 2-bit fields into one byte:

{% katex(block=true) %}
c(t) = b_{T}(t) \;\Big|\; \bigl(b_{\pi}(t) \ll 2\bigr) \;\Big|\; \bigl(b_{Q}(t) \ll 4\bigr) \;\in\; \{0,\ldots,63\}
{% end %}

The definition encodes partition state into a 6-bit context index at each MAPE-K tick, selecting the corresponding context-specific EXP3-IX weight vector and preventing uniform weight updates from conflating short and long partitions that require fundamentally different autonomic strategies. Memory cost is \\(64\\) *(theoretical bound)* contexts \\(\times\\) {% katex() %}K{% end %} arms \\(\times\\) \\(4\\) bytes = 2 KB *(theoretical bound under illustrative parameters)* total for {% katex() %}K=8{% end %} *(illustrative value)*, fitting within MCU SRAM without dynamic allocation. Weight vectors initialized from simulation, with no cold start, eliminate the first 50 *(illustrative value)* real partitions that would otherwise be consumed by pure exploration before any context-specific learning signal accumulates.

**Bucket-boundary hysteresis.** The 2-bit quantization creates sharp bucket boundaries where small signal fluctuations can cause rapid context switching and arm-set aliasing. To prevent rapid arm-set switching at bucket boundaries, transitions from bucket \\(b\\) to bucket \\(b+1\\) require the signal to exceed the upper threshold \\(\theta_{b+1}^+\\). Transitions from \\(b+1\\) back to \\(b\\) require the signal to fall below the lower threshold \\(\theta_b^-\\), where {% katex() %}\theta_{b+1}^+ - \theta_b^- \geq \delta_{\text{hyst}}{% end %} for hysteresis width \\(\delta_{\text{hyst}} > 0\\). For {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} with 2-bit quantization over \\([0,1]\\) (bucket width 0.25), set \\(\delta_{\text{hyst}} = 0.05\\), a deadband of width 0.05 centered on each nominal boundary, so that a signal hovering at 0.5 does not continuously switch between bucket 1 and bucket 2. This adds almost no memory, because the hysteresis state is a single 2-bit register per variable.

Each context maintains its own {% term(url="#term-exp3", def="Exponential-weights bandit for adversarial rewards") %}EXP3-IX{% end %} weight vector {% katex() %}\mathbf{w}^{(c)} \in \mathbb{R}^K{% end %}, for a total of \\(64 \times K \times 4\\) bytes (2 KB for \\(K = 8\\), which is MCU-feasible). **{% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} outcome** (100 partition events, illustrative): contexts \\(b_T \geq 2\\) (long partitions) converge to lower-\\(k\\) arms (\\(k\\) about 0.4 to 0.5), and contexts \\(b_T = 0\\) (short partitions) retain higher-\\(k\\) arms (\\(k\\) about 0.7 to 0.8). The bandit thereby separates near-exponential short partitions from heavy-tailed long ones.

The 64-context table is \\(4 \times 4 \times 4\\) (time-in-partition, regime-occupancy, link-quality buckets) = 64 distinct situations the bandit tracks separately, each with its own weight vector. Without context, one policy covers all partitions and misses that a 10-minute mountain blackout requires different action weights than a 6-hour communications-denied operation. With context, the bandit has separate learned intuitions for "early in a short partition" versus "deep in a catastrophic partition," encoded in 2 KB total, fitting in MCU SRAM with no dynamic allocation. The 2-bit quantization per dimension is the minimum resolution that separates qualitatively different situations without over-fitting on sparse partition data.

**k_N stability scope.** The 64 context-specific weight vectors in this definition are indexed against the current Weibull shape parameter \\(k_N\\) ({% term(url="@/blog/2026-01-15/index.md#def-14", def="Bandit that tunes the Weibull shape online") %}Definition 14{% end %}, [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md)). For deployment, treat \\(k_N\\) as a mission-phase constant, calibrated offline from historical partition logs and frozen during mission execution. In-field adaptation via {% term(url="@/blog/2026-01-15/index.md#def-14", def="Bandit that tunes the Weibull shape online") %}Definition 14{% end %}'s meta-bandit is a post-mission recalibration step only. If a distributional shift is detected mid-mission that requires \\(k_N\\) to change, reset all 64 context weight vectors to uniform and restart the warm-start procedure from {% term(url="#def-82", def="Bandit weights seeded from offline simulation") %}Definition 82{% end %} with the new \\(k_N\\). Carrying stale weight vectors forward after a \\(k_N\\) change produces systematically biased action selection.

---

<span id="scenario-adaptshop"></span>

### Commercial Application: ADAPTSHOP Dynamic Optimization

{% term(url="#scenario-adaptshop", def="E-commerce platform tuned by bandits") %}ADAPTSHOP{% end %} operates recommendation and pricing for an e-commerce platform. Every recommendation, ranking, and offer involves decisions under uncertainty, and each provides learning feedback. Multi-armed bandits continuously optimize these decisions.

**The exploration-exploitation challenge**: A traditional A/B test allocates traffic 50/50 between variants for weeks, then picks a winner. This wastes traffic on inferior variants. Bandit algorithms dynamically shift traffic toward better-performing variants while maintaining exploration, the same exploration-exploitation tradeoff faced by edge systems selecting healing actions or {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %} intervals.

**Bandit applications in {% term(url="#scenario-adaptshop", def="E-commerce platform tuned by bandits") %}ADAPTSHOP{% end %}**: Five distinct decision types are optimized concurrently. Each has its own action space (Arms), observable reward signal, and algorithm matched to the statistical structure of that decision.

<style>
#tbl_adaptshop_bandits + table th:first-of-type { width: 25%; }
#tbl_adaptshop_bandits + table th:nth-of-type(2) { width: 20%; }
#tbl_adaptshop_bandits + table th:nth-of-type(3) { width: 25%; }
#tbl_adaptshop_bandits + table th:nth-of-type(4) { width: 30%; }
</style>
<div id="tbl_adaptshop_bandits"></div>

| Decision | Arms | Reward Signal | Algorithm |
| :--- | :--- | :--- | :--- |
| Homepage layout | 5 layout variants | Click-through rate | Thompson Sampling |
| Search ranking | 8 ranking models | Purchase within session | UCB |
| Email subject line | 4 to 12 variants | Open rate | Thompson Sampling |
| Discount level | 0%, 5%, 10%, 15%, 20% | Revenue minus discount cost | Contextual bandit |
| Recommendation slot | 20+ candidate products | Click + purchase | LinUCB |

**{% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} in practice for search ranking**:

{% term(url="#scenario-adaptshop", def="E-commerce platform tuned by bandits") %}ADAPTSHOP{% end %}'s search ranking uses {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} to balance showing proven-effective rankings versus testing new ranking models. Here {% katex() %}\hat{\mu}_i{% end %} is the observed conversion rate for model \\(i\\), \\(N\\) is total queries served, and \\(n_i\\) is queries served by model \\(i\\).

{% katex(block=true) %}
\text{UCB}(\text{model}_i) = \hat{\mu}_i + c\sqrt{\frac{\ln N}{n_i}}
{% end %}

Parameters follow the standard {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} formulation (see {% term(url="#prop-58", def="UCB regret bound for stationary rewards") %}Proposition 17{% end %}), and \\(c = 1.5\\) is set for {% term(url="#scenario-adaptshop", def="E-commerce platform tuned by bandits") %}ADAPTSHOP{% end %}'s exploration-exploitation balance, tuned empirically against revenue outcomes.

After 10 million search queries *(illustrative value)*, the bandit has distributed traffic according to {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} scores. The table shows how Model B has earned the largest share while Models C and D continue receiving exploration traffic.

<div class="illustrative">

| Ranking Model | Queries Served | Conversion Rate | UCB Score |
| :--- | ---: | :--- | :--- |
| Model A (baseline) | 3.2M | 4.2% | 0.0454 |
| Model B (new ML) | 4.1M | 4.7% | 0.0500 |
| Model C (hybrid) | 2.4M | 4.5% | 0.0489 |
| Model D (experimental) | 0.3M | 3.9% | 0.0500 |

</div>

Model B receives the most traffic (highest conversion rate). Model D's small sample earns it the largest exploration bonus, enough to tie B's {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} score at 0.0500 despite the lowest mean, so Models C and D continue receiving exploration traffic. If conditions change (new product categories, seasonal shifts), the exploration ensures the system can detect when a previously inferior model becomes superior.

**Contextual bandits for dynamic pricing**:

Discount decisions depend on context: user history, product category, inventory level, time of day. {% term(url="#scenario-adaptshop", def="E-commerce platform tuned by bandits") %}ADAPTSHOP{% end %} uses contextual bandits that incorporate these features:

{% katex(block=true) %}
\text{Expected Revenue}(d, x) = \mathbb{E}[\text{Price} \cdot P(\text{purchase} | d, x)] - \text{Discount}(d)
{% end %}

where \\(d\\) is discount level and \\(x\\) is context vector.

The contextual bandit learns that first-time visitors respond strongly to a 10% discount *(illustrative value)*, high conversion lift, while repeat customers convert without a discount, making any discount pure margin loss. High-inventory items benefit from aggressive discounting, and low-inventory items should not be discounted because they will sell regardless.

These patterns emerged from operational learning, and no a priori assumption predicted them.

**Regret analysis for {% term(url="#scenario-adaptshop", def="E-commerce platform tuned by bandits") %}ADAPTSHOP{% end %}**:

Over 30 days with 360 million recommendation decisions, cumulative regret sums the per-round reward gap between the optimal action \\(\mu^\*\\) and the action \\(a_t\\) actually chosen, bounded by the {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} guarantee.

{% katex(block=true) %}
\text{Cumulative Regret} = \sum_{t=1}^{T} (\mu^* - \mu_{a_t}) \approx O(\sqrt{T \cdot K \cdot \ln T})
{% end %}

Estimated regret is 2.3% *(illustrative value)* of optimal, so near-optimal revenue comes without foreknowledge of which actions were best.

**{% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragility{% end %} through continuous learning**:

{% term(url="#scenario-adaptshop", def="E-commerce platform tuned by bandits") %}ADAPTSHOP{% end %}'s {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} shows in its adaptation to changing conditions. The diagram below shows how each environmental shift triggers detection, policy update, and convergence to a new optimum, the same learning cycle as {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}'s parameter tuning, applied to e-commerce.

{% mermaid() %}
graph TD
    subgraph "Week 1: Holiday Season Begins"
        W1["Traffic 3x normal<br/>User behavior shifts"]
        W1B["Bandits detect shift<br/>Exploration increases"]
        W1C["New optimal discovered<br/>Aggressive discounts win"]
    end

    subgraph "Week 2: Inventory Depletes"
        W2["Popular items OOS<br/>Recommendations stale"]
        W2B["Bandits detect low CTR<br/>Shift to alternatives"]
        W2C["Substitute products<br/>promoted automatically"]
    end

    subgraph "Week 3: Post-Holiday"
        W3["Traffic normalizes<br/>Discount sensitivity returns"]
        W3B["Bandits detect shift<br/>Reduce discount levels"]
        W3C["Margins recover<br/>while maintaining conversion"]
    end

    W1 --> W1B --> W1C
    W1C --> W2
    W2 --> W2B --> W2C
    W2C --> W3
    W3 --> W3B --> W3C

    style W1 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style W2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style W3 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

Each environmental shift (holiday traffic, inventory changes, post-holiday normalization) is a stress event. The bandit algorithms detect the shift through degraded reward signals, increase exploration to find new optima, and converge on better policies. The system emerges from each stress period with updated models, which is {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} behavior.

**Edge system parallel**: {% term(url="#scenario-adaptshop", def="E-commerce platform tuned by bandits") %}ADAPTSHOP{% end %}'s bandit algorithms face the same fundamental challenge as {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}'s {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %} interval tuning: unknown optimal parameters, noisy reward signals, non-stationary environments, and a limited exploration budget.

The mathematical framework ({% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %}, {% term(url="#term-thompson", def="Bayesian bandit that samples from Beta posteriors") %}Thompson Sampling{% end %}, regret bounds) transfers directly. {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} learns optimal {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %} intervals from packet delivery feedback, and {% term(url="#scenario-adaptshop", def="E-commerce platform tuned by bandits") %}ADAPTSHOP{% end %} learns optimal discount levels from purchase feedback. Both convert operational experience into improved policies.

**Quantified improvement** (with uncertainty bounds):
- Revenue lift vs. static policies: \\(+8.3\\% \pm 1.2\\%\\) *(illustrative value, 95% CI from a 12-week simulation)*
- Adaptation time to major shifts: \\(4.8 \pm 1.4\\) hours *(illustrative value)*, against \\(14 \pm 5\\) days for traditional A/B tests
- Regret reduction vs. epsilon-greedy: \\(34\\% \pm 6\\%\\) *(illustrative value)* (theoretical scaling {% katex() %}O(\sqrt{TK \ln T}){% end %} vs. \\(O(\epsilon T)\\))

### Updating Local Models

Every edge system maintains internal models. The connectivity model of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md) is a Markov chain for {% term(url="@/blog/2026-01-15/index.md#def-5", def="Fraction of nominal bandwidth available") %}connectivity state{% end %} transitions. The anomaly detection model of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md) holds baseline distributions for normal behavior. The healing effectiveness model of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md) holds success probabilities for healing actions, and the coherence timing of [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md) gives expected reconciliation costs.

Each partition episode provides new data for all models. Bayesian updating {{ cite(ref="16", title="Gelman et al. (2003). Bayesian Data Analysis") }} multiplies the prior belief \\(P(\theta)\\) by the likelihood of the observed data under each parameter value, then normalizes to give the posterior \\(P(\theta | D)\\).

{% katex(block=true) %}
P(\theta | D) = \frac{P(D | \theta) \cdot P(\theta)}{P(D)}
{% end %}

Where \\(\theta\\) are model parameters, \\(D\\) is observed data, \\(P(\theta)\\) is prior belief, and \\(P(\theta|D)\\) is posterior belief.

**Connectivity model update**: After 2 partition events *(illustrative value)*, {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}'s Markov transition estimates improved. The transition rate {% katex() %}\lambda_{connected \rightarrow degraded}{% end %} moved from a prior of 0.02/hour *(illustrative value)* to a posterior of 0.035/hour *(illustrative value)*, and {% katex() %}\lambda_{degraded \rightarrow denied}{% end %} from a prior of 0.1/hour *(illustrative value)* to a posterior of 0.08/hour *(illustrative value)*.

The updated model predicts partition probability more accurately, which enables better preemptive preparation.

**Anomaly detection update**: After 2 jamming episodes *(illustrative value)*, {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}'s anomaly detector incorporated new signatures. Starting from a prior with no jamming-specific features, the posterior added signal-to-noise ratio drop, packet loss spike, and multi-drone correlation as distinguishing inputs.

The detector's jamming-detection accuracy rose from 0% to 89% *(illustrative value)* after incorporating jamming-specific patterns learned from stress events.

In {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} terms, **models get more accurate with more stress**. Each stress event provides samples from the tail of the distribution, the rare events that design-time analysis cannot anticipate. A system that has experienced 12 partitions has a more accurate partition model than a system that has experienced none.

The diagram below shows how each stress event feeds a five-step cycle where observation drives model updates, improved policies produce better responses, and each response reduces regret on the next encounter.

{% mermaid() %}
graph TD
    A["Stress Event<br/>(partition, failure, attack)"] --> B["Observe Outcome<br/>(what actually happened)"]
    B --> C["Update Model<br/>(Bayesian posterior update)"]
    C --> D["Improve Policy<br/>(better parameters)"]
    D --> E["Better Response<br/>(reduced regret)"]
    E -->|"next stress"| A

    style A fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style B fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style C fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style D fill:#f8f6f4,stroke:#6b7280,stroke-width:1px
    style E fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

This learning loop is the core mechanism of {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %}. Each cycle through the loop makes the system more capable of handling the next stress event.

**Model convergence rate**: The posterior concentration tightens with more observations, expressed here as the posterior variance of parameter \\(\theta\\) given \\(n\\) data points with per-observation variance \\(\sigma^2\\):

{% katex(block=true) %}
\text{Var}(\theta | D_n) \approx \frac{\sigma^2}{n}
{% end %}

After \\(n\\) stress events, parameter uncertainty decreases by a factor of {% katex() %}\sqrt{n}{% end %}. The system's confidence in its models grows with operational experience.

### Identifying Patterns That Predict Partition

Partition events do not emerge from nothing. Precursors exist: signal degradation, geographic patterns, adversary behavior signatures. Machine learning can identify these precursors and enable **preemptive action**.

A partition prediction model uses five input features: signal strength trend (5-minute slope), packet loss rate (current value and derivative), geographic position (known radio shadows), time-of-day (adversary activity patterns), and multi-node correlation (fleet-wide degradation versus local). The classifier answers a binary question: will partition occur within the \\(\tau\\) time horizon?

{% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} learned partition prediction after 8 events *(illustrative value)*. Packet loss exceeding 20% *(illustrative value)* AND geographic position within 2km *(illustrative value)* of a ridge line yields 78% *(illustrative value)* probability of partition within 10 minutes *(illustrative value)*. The preemptive action was to synchronize state, delegate authority, and agree on a fallback route, and the preparation reduced partition recovery time from 340s *(illustrative value)* to 45s *(illustrative value)*.

Each prediction (correct or incorrect) improves the predictor. A true positive confirms the pattern and validates the preemptive action value. A false positive means the threshold needs adjustment. A true negative confirms correct identification of normal conditions. A false negative is a missed partition, requiring new features that would have detected it to be added.

The system becomes {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} to partition: each partition event improves partition prediction, reducing the cost of future partitions.

> **Cognitive Map**: The learning-from-disconnection section builds the three-algorithm toolkit for anti-fragile parameter management. UCB handles stochastic environments: exploration bonus decays as arms are tried, converging to the best arm. EXP3 handles adversarial environments: permanent randomization via importance-weighted multiplicative updates prevents convergence to any exploitable pattern. Thompson Sampling handles the Bayesian case: posterior uncertainty drives exploration naturally and composes with gossip-shared priors after reconnection. The partition prediction subsection closes the loop: partition events themselves become training data that improve the next partition's preparation.

---

## Defensive Learning Under Adversarial Rewards

> An adaptive adversary can weaponize the learning process itself. If RAVEN's online learner converges to corridor C-7 because three consecutive low-jamming windows made it appear optimal, the adversary has successfully planted a predictable pattern that can be sprung as a trap.
> Defensive learning has three layers. The first clips rewards to {% katex() %}\pm k_{\text{clip}} \sigma_r{% end %} around the \\(L_0\\) baseline to reject adversarially large signals. The second filters actions through the safe feasibility set {% katex() %}\mathcal{U}_{\text{safe}}{% end %} to enforce gain-delay stability before any arm is selected. The third uses CUSUM to detect favorable reward trends, responds with *increased exploration*, and treats apparent opportunities as threat hypotheses.
> Reward clipping that is too aggressive prevents the system from learning genuine improvements. Clipping set at {% katex() %}k_{\text{clip}} = 3{% end %} accepts most legitimate reward variation while rejecting adversarial spikes, and {% katex() %}k_{\text{clip}} = 1{% end %} is very conservative and may suppress real signal. The \\(L_0\\) baseline anchor must be established during a clean Phase-0 attestation window, because a contaminated window miscalibrates all downstream clipping.

At day 11 of the {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} deployment, signals intelligence identifies a pattern: EW intensity on corridor C-7 drops for 10–14 minutes every six hours, consistent with adversary equipment rotation. RAVEN's online learner accumulates positive reward for C-7 during three consecutive low-intensity windows and shifts its exploitation preference toward that corridor. Day 14, hour 06:00: the EW rotation does not happen. Maximum jamming activates on C-7 as RAVEN commits 31 of 47 drones to the corridor.

The bandit algorithm has not failed here. {% term(url="#def-81", def="EXP3 variant with capped reward estimates") %}EXP3-IX{% end %} ({% term(url="#def-81", def="EXP3 variant with capped reward estimates") %}Definition 81{% end %}) defends against adversaries who control which arm is best *in hindsight*. It cannot defend against an adversary who has learned the system uses online learning and targets the *exploration phase itself*. That threat is direct manipulation of the reward signal during exploration, a honeypot designed to look like a learning opportunity.

Three mechanisms close this gap. A reward clipping function ({% term(url="#def-88", def="Reward clipped to a band around the Phase-0 baseline") %}Definition 88{% end %}) removes adversarial reward spikes before they bias Q-value estimates. A safe action filter ({% term(url="#def-89", def="Filter that blocks actions past the gain-delay limit") %}Definition 89{% end %}) enforces the Nyquist stability condition on the feasible set regardless of what Q-values say. A CUSUM trap detector ({% term(url="#def-90", def="Epsilon-greedy bandit with a safety filter and CUSUM trap") %}Definition 90{% end %}, Step 7) treats suspiciously favorable reward trends as a threat signal, never as an exploitation opportunity.

<span id="def-88"></span>

**Definition 88** (Clipped Reward Function). Let {% katex() %}r_{\text{raw}}(t){% end %} be the observed reward at time \\(t\\), and let {% katex() %}r_{L_0}{% end %} be the expected reward under the deterministic \\(L_0\\) policy, the survival baseline measured during the Phase-0 attestation window ({% term(url="@/blog/2026-01-22/index.md#def-35", def="Phase-0 roster of hardware-attested identities that sets default peer weights in the Denied regime") %}Definition 35{% end %}) before any learning begins. Let \\(\sigma_r(t)\\) be the running standard deviation of observed rewards maintained via the Welford update of the divergence sanity bound, Definition 33 of [Self-Measurement Without Central Observability](@/blog/2026-01-22/index.md#def-33). The **clipped reward** is:

*In practice, this means any reward signal that looks suspiciously better or worse than the baseline by more than \\(k_\text{clip}\\) standard deviations is treated as adversarially manipulated and capped before it can distort the bandit's Q-value estimates.*

{% katex(block=true) %}
r_{\text{clip}}(t) = \mathrm{clip}\!\left(r_{\text{raw}}(t),\; r_{L_0} - k_{\text{clip}}\,\sigma_r(t),\; r_{L_0} + k_{\text{clip}}\,\sigma_r(t)\right)
{% end %}

where {% katex() %}k_{\text{clip}}{% end %} is a fleet-wide policy parameter. The Welford estimator \\(\sigma_r\\) is updated from {% katex() %}r_{\text{clip}}(t){% end %} and never from {% katex() %}r_{\text{raw}}(t){% end %}, to prevent adversarial perturbations from inflating the clip window and defeating their own filtering. The anchor {% katex() %}r_{L_0}{% end %} is frozen at Phase-0, so it cannot be poisoned by adversarial rewards during operation.

<span id="def-89"></span>

**Definition 89** (Safe Action Filter). Let \\(K(a)\\) be the gain associated with action \\(a\\) and \\(\tau(a)\\) be the corresponding stochastic transport delay (Definition 37 of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#def-37)). The **safe feasible set** at time \\(t\\) is:

{% katex(block=true) %}
\mathcal{U}_{\text{safe}}(t) = \bigl\{a \in \mathcal{A} : K(a)\cdot\tau(a) < \pi/2\bigr\}
{% end %}

The filter computes the safe arm set by excluding actions where the gain-times-delay product {% katex() %}K(a) \cdot \tau(a){% end %} exceeds the \\(\pi/2\\) *(theoretical bound)* phase margin threshold, preventing high-gain, high-latency actions from destabilizing the system even when those actions appear rewarding in the short term. The inputs are {% katex() %}K(a){% end %} (action state-change magnitude) and {% katex() %}\tau(a){% end %} (expected execution delay), and the \\(\pi/2 \approx 1.57\\) *(theoretical bound)* rad threshold is the classical control-theory phase-margin condition. The safe set contracts as link latency grows, so the filter must be evaluated with real-time delay measurements in place of the design-time values.

> **Analogy:** A fly-by-wire system. The autopilot (bandit) requests a maneuver, but flight envelope protection silently corrects it if the attitude would exceed structural limits.

**Logic:** The safe set excludes any action whose gain-delay product exceeds the phase-margin threshold \\(\pi/2\\). If the safe set is empty, the deterministic \\(L_0\\) policy executes unconditionally.

> {% katex() %}K(a) \cdot \tau(a) < \pi/2{% end %} is a phase-margin condition from control theory. \\(K(a)\\) is how aggressively the action changes the system state, and \\(\tau(a)\\) is how long before that change takes effect. Their product is the total phase shift introduced into the control loop. When this product reaches \\(\pi/2\\) (\\(\approx 1.57\\) radians), the loop is at the stability boundary, and any further increase causes oscillation. The condition forbids any action that is both too aggressive *and* too slow. A gentle action (small \\(K\\)) can tolerate high delay, and a fast-responding action (small \\(\tau\\)) can tolerate higher gain.

This is a sufficient gain-delay stability condition, because bounding the product \\(K(a)\cdot\tau(a)\\) prevents phase crossover in the autonomic control loop. It is applied as a hard pre-filter on the action space before any Q-value comparison is made. {% term(url="@/blog/2026-01-29/index.md#prop-22", def="Healing gain must stay below a delay-dependent ceiling or the loop oscillates") %}Proposition 10{% end %} establishes the discrete-time analogue (the SMJLS analysis in [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md) tightens the LTI bound for time-varying gain). The condition {% katex() %}K(a)\cdot\tau(a) < \pi/2{% end %} is the continuous-time sufficient criterion for phase margin.

Any action that would push the autonomic control loop past the stability boundary is inadmissible regardless of its estimated reward. When {% katex() %}\mathcal{U}_{\text{safe}}(t) = \emptyset{% end %}, every action currently violates the stability condition, and the agent executes the deterministic \\(L_0\\) policy {% katex() %}\pi_{L_0}{% end %}, covered by the hardened hierarchy fail-down of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#prop-8).

<span id="def-90"></span>

**Definition 90** (Safe-\\(\varepsilon\\)-Greedy Algorithm).

The agent maintains per-action Q-value estimates \\(Q[a]\\) and visit counts \\(N[a]\\), Welford reward statistics \\((\mu_r, \sigma_r)\\), exploration rate \\(\varepsilon\\), and a CUSUM positive accumulator \\(S_+\\) ({% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %}). Parameters are: exploration floor \\(\varepsilon_0\\), entropy ceiling {% katex() %}\varepsilon_{\max}{% end %}, inflation factor {% katex() %}\gamma_{\text{infl}} > 1{% end %}, clipping threshold {% katex() %}k_{\text{clip}}{% end %}, CUSUM sensitivity {% katex() %}\delta_{\text{cusum}}{% end %}, trap trigger \\(\vartheta\\), exponential decay rate {% katex() %}\alpha_{\text{dec}} \in (0, 1){% end %}, and Phase-0 baseline {% katex() %}r_{L_0}{% end %}. At each time step \\(t\\):

*In practice, this means the algorithm only picks actions that pass the stability filter (Steps 1 and 2) and clips reward signals to reject adversarial manipulation (Step 4). When rewards look suspiciously good (Steps 7 and 8), it explores more and treats the favorable signal as a potential trap.*

{% katex(block=true) %}
\begin{aligned}
&\textbf{Step 0}\;(\text{hardware veto check}):\quad \text{read}\;v(t);\;\text{if}\;v(t)=1:\;\text{halt — no action issued, }Q[a]\text{ frozen, no retry} \\[2pt]
&\textbf{Step 1}\;(\text{safe filter}):\quad \mathcal{U}_{\text{safe}} \leftarrow \{a \in \mathcal{A} : K(a)\cdot\tau(a) < \pi/2\} \\[2pt]
&\textbf{Step 2}\;(L_0\;\text{check}):\quad \text{if}\;\mathcal{U}_{\text{safe}} = \emptyset:\;\text{execute}\;\pi_{L_0};\;\text{goto Step}\;10 \\[2pt]
&\textbf{Step 3}\;(\text{action}):\quad a_t \leftarrow \begin{cases} \mathrm{Uniform}(\mathcal{U}_{\text{safe}}) & u \sim \mathrm{Unif}(0,1) < \varepsilon \\ \arg\max_{a \in \mathcal{U}_{\text{safe}}} Q[a] & \text{otherwise} \end{cases} \\[2pt]
&\textbf{Step 4}\;(\text{clip}):\quad r_t \leftarrow \mathrm{clip}\!\left(r_{\mathrm{raw}},\;r_{L_0} - k_{\text{clip}}\sigma_r,\;r_{L_0} + k_{\text{clip}}\sigma_r\right) \\[2pt]
&\textbf{Step 5}\;(\text{Welford}):\quad (\mu_r,\;\sigma_r) \leftarrow \mathrm{WelfordUpdate}(\mu_r,\;\sigma_r,\;r_t) \\[2pt]
&\textbf{Step 6}\;(Q\text{-update}):\quad N[a_t] \mathrel{+}= 1;\quad Q[a_t] \leftarrow Q[a_t] + \tfrac{r_t - Q[a_t]}{N[a_t]} \\[2pt]
&\textbf{Step 7}\;(\text{CUSUM}):\quad \xi \leftarrow r_t - \mu_r;\quad S_+ \leftarrow \max\!\left(0,\; S_+ + \xi - \delta_{\text{cusum}}\right) \\[2pt]
&\textbf{Step 8}\;(\text{trap check}):\quad \text{if}\;S_+ > \vartheta:\;\varepsilon \leftarrow \min(\varepsilon_{\max},\;\gamma_{\text{infl}}\cdot\varepsilon);\;S_+ \leftarrow 0 \\[2pt]
&\textbf{Step 9}\;(\text{decay}):\quad \text{else:}\;\varepsilon \leftarrow \max(\varepsilon_0,\;\alpha_{\text{dec}}\cdot\varepsilon) \\[2pt]
&\textbf{Step 10}\;(\text{output}):\quad \text{return}\;a_t
\end{aligned}
{% end %}

**(Step 0: Hardware veto check)**: Read hardware veto signal \\(v(t)\\). If \\(v(t) = 1\\) (the {% term(url="@/blog/2026-01-29/index.md#prop-32", def="When the hardware interlock raises its veto, no software path can issue the vetoed action") %}hardware veto invariant{% end %} of [Self-Healing Without Connectivity](@/blog/2026-01-29/index.md#prop-32)), halt immediately: no action is issued, \\(Q[a]\\) remains frozen, and no retry is scheduled. Hardware is in control, and the software algorithm does not proceed. This check has absolute priority over all subsequent steps. Three implementation requirements follow: treat a disconnected or floating GPIO as \\(v(t) = 1\\) (assume the veto is active and never read an absent signal as "no veto"), re-sample \\(v(t)\\) immediately before action issuance at Step 3 or Step 10 and keep monitoring it until the action completes, since a 0-to-1 transition after Step 0 must abort the action, and when multiple physical interlocks are present, any single asserted veto overrides all others.

The design target is a per-tick survival probability above {% katex() %}(1 - \varepsilon_{\text{surv}}){% end %} for any arm within the safe set. The safe set is drawn conservatively enough to meet it and is enforced as the hard gate at every MAPE-K tick, which keeps reward-chasing from selecting arms that appear optimal but breach the survival floor. Safety-critical deployments use {% katex() %}\varepsilon_{\text{surv}} = 10^{-4}{% end %} *(illustrative value)*, and operational deployments use {% katex() %}\varepsilon_{\text{surv}} = 10^{-3}{% end %} *(illustrative value)*. At a 5-second *(illustrative value)* MAPE-K cycle, {% katex() %}\varepsilon_{\text{surv}} = 10^{-4}{% end %} *(illustrative value)* corresponds to one allowed violation per approximately 14 hours *(theoretical bound under illustrative parameters)*.

**Calibration**: Set \\(\varepsilon = 0.05\\) as a starting point (5% random exploration). Increase to \\(\varepsilon = 0.15\\) in novel environments or after a regime change detected by {% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %}. Decrease toward \\(\varepsilon = 0.01\\) after 500+ successful episodes in a stable regime. Note that \\(\varepsilon\\) here is the *exploration rate* (the probability of choosing a random safe action in place of the Q-value maximizer), distinct from {% katex() %}\varepsilon_{\text{surv}}{% end %} (the per-tick survival violation tolerance) and from \\(\varepsilon_0\\) / {% katex() %}\varepsilon_{\max}{% end %} (the algorithmic floor and ceiling that the CUSUM trap detector adjusts \\(\varepsilon\\) between).

The CUSUM accumulator \\(S_+\\) adopts the same one-sided Page-CUSUM structure as the Adversarial Non-Stationarity Detector ({% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %}), applied to the reward innovation {% katex() %}\xi(t) = r_t - \mu_r{% end %}. The response differs. {% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %} flags a regime change and triggers a policy switch, and Step 8 responds to a *favorable* shift by increasing exploration, the inverse of the normal exploitation instinct. A reward trend that looks like an opportunity is treated as a threat hypothesis until diverse exploration cycles distinguish genuine improvement from adversarial bait.

**CUSUM trap recovery**: When Step 8 fires (\\(S_+ > \vartheta\\)) and inflates \\(\varepsilon\\), the accumulator resets to zero. The inflated exploration rate decays back to \\(\varepsilon_0\\) via Step 9 at rate \\(\alpha_{\text{dec}}\\) per tick. The system is considered to have exited the elevated-suspicion state when \\(\varepsilon\\) has fully decayed back to \\(\varepsilon_0\\), specifically when \\(S_+\\) has remained below \\(\vartheta / 2\\) for {% katex() %}T_{\text{readmit}} = 5 \cdot T_{\text{window}}{% end %} consecutive ticks (where \\(T_{\text{window}}\\) is the CUSUM sliding window length). During this period any arm whose reward trend triggered the CUSUM fire is treated with full uniform-exploration weight and is not individually excluded. If Step 8 fires again before \\(T_{\text{readmit}}\\) has elapsed, the exploration rate inflates by an additional factor of \\(\gamma_{\text{infl}}\\) (capped at \\(\varepsilon_{\max}\\)) and \\(T_{\text{readmit}}\\) resets, bounding the rate at which a persistent adversarial reward source can suppress exploitation.

<span id="prop-64"></span>

**Survival Invariant.** Under Safe-\\(\varepsilon\\)-Greedy (Definition 90), the selected action satisfies {% katex() %}K(a_t)\cdot\tau(a_t) < \pi/2{% end %} whenever {% katex() %}\mathcal{U}_{\text{safe}}(t) \neq \emptyset{% end %}, by construction of Steps 1 to 3.

In RAVEN, this means the safe action filter blocks any EXP3-IX exploration that would push the swarm's gain-delay product past the physical stability boundary, even during active adversarial jamming. When {% katex() %}\mathcal{U}_{\text{safe}}(t) = \emptyset{% end %}, the deterministic \\(L_0\\) policy is executed, which satisfies the survival constraint by the hardened hierarchy fail-down of [Why Edge Is Not Cloud Minus Bandwidth](@/blog/2026-01-15/index.md#prop-8).

Step 1 constructs {% katex() %}\mathcal{U}_{\text{safe}}{% end %} by excluding all actions with {% katex() %}K(a)\cdot\tau(a) \geq \pi/2{% end %}. Both branches of Step 3, exploration (uniform over {% katex() %}\mathcal{U}_{\text{safe}}{% end %}) and exploitation ({% katex() %}\arg\max{% end %} over {% katex() %}\mathcal{U}_{\text{safe}}{% end %}), select exclusively from this set. The goto-Step-10 branch in Step 2 executes {% katex() %}\pi_{L_0}{% end %}, whose gains are pre-validated during Phase-0 attestation to satisfy {% katex() %}K\cdot\tau(a) < \pi/2{% end %}, and the same fail-down keeps the \\(L_0\\) tier reachable when all autonomic actions are infeasible.

**L0 policy failure**: If {% katex() %}\pi_{L_0}{% end %} is itself unavailable (firmware corruption, hardware fault), a physical safety interlock activates independently. It does not rely on software execution and cannot be bypassed by MAB weight updates.

> As long as the safe action filter is active, the system cannot take an action whose gain-delay product crosses the phase-margin limit. This works like a hard budget constraint. The bandit can optimize freely within the budget, and the filter is a wall it cannot cross whatever the reward signal suggests.

The \\(K(a) \cdot \tau(a) < \pi/2\\) invariant is guaranteed only when \\(\tau(a)\\) reflects the current link latency, because the filter's safe set is a function of real-time delay. A node that caches \\(\tau(a)\\) from the last connectivity report and does not refresh it before each tick can admit actions that looked safe at the design-time latency but exceed the phase margin at the higher latency of a degraded link. The invariant then fails exactly when the system is under stress and needs the filter most.

<span id="prop-65"></span>

**Adversarial Rejection Bound.** Decompose the observed reward as {% katex() %}r_{\text{raw}}(t) = r_{\text{true}}(t) + \eta_{\text{adv}}(t){% end %}, where {% katex() %}r_{\text{true}}(t) \in [r_{L_0} - \delta_{\text{leg}}, r_{L_0} + \delta_{\text{leg}}]{% end %} is the legitimate reward deviation and {% katex() %}\eta_{\text{adv}}(t){% end %} is adversarial perturbation. If {% katex() %}k_{\text{clip}}\,\sigma_r > \delta_{\text{leg}}{% end %}, then no legitimate reward is clipped, and the Q-value estimation bias contributed by clipped observations satisfies:

*Setting the clip width to \\(3\sigma\\) around {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}'s baseline reward admits legitimate EW degradations while rejecting a coordinated spoofing spike, and the Gaussian tail probability makes the residual bias from clipped spikes negligibly small.*

{% katex(block=true) %}
\bigl|\mathbb{E}[Q_{\text{clip}}[a]] - Q_{\text{true}}[a]\bigr| \leq \bigl(k_{\text{clip}}\,\sigma_r + \delta_{\text{leg}}\bigr)\cdot P\!\left(|\eta_{\text{adv}}| > k_{\text{clip}}\,\sigma_r - \delta_{\text{leg}}\right)
{% end %}

Under Gaussian adversarial perturbations {% katex() %}\eta_{\text{adv}} \sim \mathcal{N}(0, \sigma_{\text{adv}}^2){% end %}, the right-hand side decays as {% katex() %}1 - \Phi\!\left(\tfrac{k_{\text{clip}}\,\sigma_r - \delta_{\text{leg}}}{\sigma_{\text{adv}}}\right){% end %}, the same Gaussian tail form as {% term(url="@/blog/2026-01-22/index.md#prop-19", def="Gaussian-tail bound on the probability that a correctly behaving peer is wrongly soft-ejected") %}Proposition 9{% end %} (False-Positive Ejection Bound).

The bound is short to check. Q-values are incremental averages of clipped rewards. Clipping truncates observations outside {% katex() %}[r_{L_0} - k_{\text{clip}}\sigma_r,\; r_{L_0} + k_{\text{clip}}\sigma_r]{% end %}. When {% katex() %}k_{\text{clip}}\sigma_r > \delta_{\text{leg}}{% end %}, legitimate rewards lie within this interval and are never truncated. The bias from clipping a single adversarial observation is bounded by the clip radius, and the expected bias over \\(N[a]\\) visits is {% katex() %}\text{clip\_radius} \cdot P(\text{adversarial}){% end %}, giving the stated bound. Perturbations small enough to pass the clip are not covered: they add their own conditional mean to \\(Q\\), which vanishes only when admitted perturbations have zero mean.

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} calibration.** With {% katex() %}r_{L_0}{% end %} measured over 48 hours *(illustrative value)* of pre-deployment operation, \\(\sigma_r\\) converges within the first 200 observations *(illustrative value)*. Setting {% katex() %}k_{\text{clip}} = 3{% end %} *(illustrative value)*: the adversary's 10-minute *(illustrative value)* EW reduction, yielding reward spike {% katex() %}|\eta_{\text{adv}}| \approx 2.8\,\sigma_r{% end %} *(illustrative value)*, is admitted, and a coordinated attack delivering {% katex() %}|\eta_{\text{adv}}| > 3\sigma_r{% end %} is clipped before reaching the Q-update. The CUSUM trap detector fires after approximately {% katex() %}\vartheta / (\bar{\xi} - \delta_{\text{cusum}}){% end %} steps of sustained positive innovation with mean \\(\bar{\xi}\\), tripling \\(\varepsilon\\) ({% katex() %}\gamma_{\text{infl}} = 3{% end %}) and forcing {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} to re-explore the apparently optimal corridor before committing to it. At day 15 *(illustrative value)*, the adversary's trap sequence fails, because the swarm is too uncertain about C-7 to exploit it.

> Even if an adversary crafts reward signals specifically to mislead the bandit, clipping caps the bias each Q-estimate can absorb from clipped observations, at most the clip radius {% katex() %}k_{\text{clip}}\sigma_r + \delta_{\text{leg}}{% end %} times the probability that a perturbation exceeds the clipping threshold. In RAVEN (\\(k_{\text{clip}} = 3\\)), a spike must stay below about \\(3\sigma_r\\) to pass at all, and a sustained run of such admitted spikes trips the CUSUM trap detector after about {% katex() %}\vartheta / (\bar{\xi} - \delta_{\text{cusum}}){% end %} steps.

> **Empirical status**: The clip multiplier \\(k_{\text{clip}} = 3\\) and the \\(2.8\\,\sigma_r\\) adversarial spike magnitude are illustrative values for {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %}. The appropriate \\(k_{\text{clip}}\\) value depends on the ratio of the expected adversarial perturbation magnitude to the legitimate reward spread \\(\sigma_r\\). Deployments with noisier legitimate rewards (larger \\(\sigma_r\\)) may need \\(k_{\text{clip}} < 3\\) to clip aggressive injections, and \\(\sigma_r\\) should be estimated from at least 200 pre-deployment observations to be reliable.

The bias bound decays as a Gaussian tail probability under the \\(\eta_{\text{adv}} \sim \mathcal{N}(0, \sigma_{\text{adv}}^2)\\) assumption. When the adversary delivers impulse-shaped perturbations (a single-round spike in place of sustained Gaussian noise), the clipping boundary is all or nothing. A spike above \\(k_{\text{clip}}\sigma_r\\) is clipped, and a spike below the threshold is admitted whole, so the smooth Gaussian decay no longer describes the bias. An adversary who calibrates spike magnitude to just below \\(k_{\text{clip}}\sigma_r\\) can inject nearly that much bias per round without triggering any clipping at all.

> **Cognitive Map**: The defensive learning section inverts the anti-fragile intuition: an adversary can weaponize a system's learning against it. The three defense layers (reward clipping ({% term(url="#def-88", def="Reward clipped to a band around the Phase-0 baseline") %}Definition 88{% end %}), safe action filter ({% term(url="#def-89", def="Filter that blocks actions past the gain-delay limit") %}Definition 89{% end %}), and Safe-\\(\varepsilon\\)-Greedy with CUSUM trap detection ({% term(url="#def-90", def="Epsilon-greedy bandit with a safety filter and CUSUM trap") %}Definition 90{% end %})) each address a different attack vector. Reward clipping rejects large-magnitude adversarial signals. The safe filter prevents the learner from ever selecting a physically destabilizing action. The CUSUM trap detector responds to *favorable* trends with more exploration, which denies the adversary the ability to funnel the system toward a predictable pattern. The {% term(url="#prop-64", def="Every action Safe-epsilon-Greedy selects satisfies the gain-delay limit whenever the safe set is nonempty") %}survival invariant{% end %} and the {% term(url="#prop-65", def="Bias from clipped observations is at most the clip radius times the clipping probability") %}adversarial rejection bound{% end %} state what these layers guarantee by construction.

---

## Anti-Fragile Design Patterns Catalog

> The mechanisms developed so far (bandit algorithms, safe action filters, reward clipping, defensive learning) are individually powerful but form a bewildering toolkit without a unifying structure for knowing when to use which.
> Organize anti-fragile mechanisms into a pattern catalog by scenario class: redundancy under stress, learning from stress, partitioned operation, parameter adaptation, and information capture. Each pattern has applicability conditions, expected costs, and implementation guidance.
> Patterns are templates, not implementations. The failure modes listed in each pattern reflect the known edge cases, but novel environments may surface new failure modes not in the catalog. The catalog shortens the time to a correct selection, and environment-specific validation is still required.

Reusable patterns with applicability conditions, trade-offs, and implementation guidance.

### Pattern Classification Framework

{% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragile{% end %} patterns address three concerns. Learning patterns extract information from stress events, adaptation patterns modify behavior based on learned information, and validation patterns verify that adaptations improve system behavior.

The diagram below maps each pattern to its category and shows which learning patterns feed which adaptation patterns and their corresponding validation counterparts.

{% mermaid() %}
graph LR
    subgraph "Learning Patterns"
        L1["Multi-Armed Bandit<br/>Stress Learning"]
        L2["Bayesian Parameter<br/>Update"]
        L3["Partition Prediction<br/>Learning"]
    end

    subgraph "Adaptation Patterns"
        A1["Dynamic Resource<br/>Weighting"]
        A2["Graceful Degradation<br/>Ladder"]
        A3["Adaptive Threshold<br/>Tuning"]
    end

    subgraph "Validation Patterns"
        V1["Phase-Gate<br/>Validation"]
        V2["Chaos Engineering<br/>Verification"]
        V3["Regression<br/>Invariants"]
    end

    L1 --> A1
    L2 --> A3
    L3 --> A2
    A1 --> V1
    A2 --> V2
    A3 --> V3

    style L1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style L2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style L3 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style A1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style A2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style A3 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style V1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style V2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style V3 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
{% end %}

---

### Learning Patterns

#### Pattern L1: Multi-Armed Bandit Stress Learning

Learn optimal action selection from stress events without requiring labeled training data.

The system must choose among multiple responses to stress (healing actions, configuration parameters, routing strategies). Optimal choice is unknown and varies by context. Random exploration is costly, and pure exploitation misses better alternatives.

Model each action as a bandit arm with unknown reward distribution. Use exploration-exploitation algorithm ({% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %}, {% term(url="#term-thompson", def="Bayesian bandit that samples from Beta posteriors") %}Thompson Sampling{% end %}) to balance trying new actions against exploiting known-good actions.


The {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} score for each action \\(a\\) combines the estimated mean reward {% katex() %}\hat{\mu}_a{% end %} (exploitation term) with a confidence-bound bonus that grows when the action has been tried few times (exploration term), so under-tried actions are automatically re-explored.

{% katex(block=true) %}
\text{UCB}(a) = \underbrace{\hat{\mu}_a}_{\text{exploitation}} + \underbrace{c\sqrt{\frac{\ln t}{n_a}}}_{\text{exploration}}
{% end %}

The four state variables that the algorithm tracks per arm are described below, together with their incremental update rules applied each time an arm is selected.

| Component | Description | Update Rule |
| :--- | :--- | :--- |
| {% katex() %}\hat{\mu}_a{% end %} | Estimated reward for action \\(a\\) | {% katex() %}\hat{\mu}_a \leftarrow \hat{\mu}_a + \frac{1}{n_a}(r - \hat{\mu}_a){% end %} |
| \\(n_a\\) | Times action \\(a\\) selected | \\(n_a \leftarrow n_a + 1\\) |
| \\(t\\) | Total selections | \\(t \leftarrow t + 1\\) |
| \\(c\\) | Exploration coefficient | Typically {% katex() %}\sqrt{2}{% end %}, tune empirically |

**Applicability Conditions**: The Required column uses "Yes" for hard prerequisites and "~" for conditions that improve performance but are not strictly necessary.

| Condition | Required | Notes |
| :--- | :---: | :--- |
| Discrete action space | Yes | Actions must be enumerable |
| Observable reward signal | Yes | Must know if action succeeded |
| Actions are repeatable | Yes | Same action can be tried again |
| Stationary reward distribution | ~ | Non-stationarity requires windowed estimates |
| Low action cost | ~ | High-cost actions need conservative \\(c\\) |

**Performance Trade-offs**: The table compares {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %}, {% term(url="#term-thompson", def="Bayesian bandit that samples from Beta posteriors") %}Thompson Sampling{% end %}, and \\(\varepsilon\\)-Greedy across five dimensions. {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} and {% term(url="#term-thompson", def="Bayesian bandit that samples from Beta posteriors") %}Thompson Sampling{% end %} share the same asymptotic regret bound but differ on computational cost, non-stationarity handling, and sample efficiency.

<style>
#tbl_mab_tradeoffs + table th:first-of-type { width: 25%; }
#tbl_mab_tradeoffs + table th:nth-of-type(2) { width: 25%; }
#tbl_mab_tradeoffs + table th:nth-of-type(3) { width: 25%; }
#tbl_mab_tradeoffs + table th:nth-of-type(4) { width: 25%; }
</style>
<div id="tbl_mab_tradeoffs"></div>

| Metric | UCB | Thompson Sampling | \\(\varepsilon\\)-Greedy |
| :--- | :--- | :--- | :--- |
| Regret bound | {% katex() %}O(\sqrt{KT \ln T}){% end %} | {% katex() %}O(\sqrt{KT \ln T}){% end %} | {% katex() %}O(\epsilon T + K/\epsilon){% end %} |
| Computational cost | Low | Medium (sampling) | Lowest |
| Handles non-stationarity | Poor | Moderate | Good (with decay) |
| Implementation complexity | Simple | Moderate | Simplest |
| Sample efficiency | High | Highest | Low |

**{% term(url="@/blog/2026-01-15/index.md#scenario-autohauler", def="34 autonomous haul trucks in an open-pit mine") %}AUTOHAULER{% end %} Implementation** *(non-adversarial baseline)*: 6 healing actions, {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} with \\(c = 1.5\\). After 100 episodes, the regret scale {% katex() %}\sqrt{TK\ln T}{% end %} is about 53 reward units with its constant set to 1. Convergence to 95% of optimal policy takes about 3 weeks *(illustrative value)* of operation. Contested tactical deployments such as RAVEN switch to EXP3-IX per the adversarial regret bound above.

**Anti-pattern**: Using \\(\varepsilon\\)-greedy with fixed \\(\varepsilon\\) in low-sample environments, which wastes exploration on already-known-bad actions.

---

#### Pattern L2: Bayesian Parameter Update

Maintain probabilistic beliefs about system parameters, updating beliefs as evidence accumulates from stress events.

System parameters (transition rates, failure probabilities, timing constants) are uncertain at deployment. Point estimates lack confidence information needed for safe decision-making.

Model parameters as probability distributions. Use Bayesian inference to update distributions as observations arrive. Decision-making incorporates uncertainty through credible intervals or posterior sampling.


The posterior over parameter \\(\theta\\) given observations \\(D\\) is proportional to the product of the likelihood (how probable the data is under \\(\theta\\)) and the prior (initial belief about \\(\theta\\)).

{% katex(block=true) %}
p(\theta | D) = \frac{p(D | \theta) \cdot p(\theta)}{p(D)} \propto \text{likelihood} \times \text{prior}
{% end %}

**Conjugate prior families for common parameters**: Choosing a prior from the conjugate family for a given likelihood makes the posterior analytically tractable and reduces each update to incrementing a small set of sufficient statistics.

| Parameter Type | Likelihood | Prior | Posterior |
| :--- | :--- | :--- | :--- |
| Probability | Binomial | Beta(\\(\alpha\\), \\(\beta\\)) | Beta(\\(\alpha + k\\), \\(\beta + n - k\\)) |
| Rate | Poisson | Gamma(\\(k\\), \\(\theta\\)) | Gamma({% katex() %}k + \sum x_i{% end %}, \\(\theta + n\\)) |
| Mean (known var) | Normal | Normal(\\(\mu_0\\), \\(\sigma_0^2\\)) | Normal(\\(\mu_n\\), \\(\sigma_n^2\\)) |
| Transition rates | Exponential | Gamma | Gamma (with sufficient statistics) |

**Applicability Conditions** (Required column read as above):

| Condition | Required | Notes |
| :--- | :---: | :--- |
| Parameter is scalar or low-dim | Yes | High-dim requires approximations |
| Conjugate prior exists | ~ | Non-conjugate needs MCMC/VI |
| Observations are exchangeable | ~ | Time-varying needs sequential updates |
| Prior knowledge available | ~ | Uninformative priors if not |

**Performance Trade-offs**:

| Approach | Uncertainty Quantification | Computational Cost | Prior Sensitivity |
| :--- | :--- | :--- | :--- |
| Conjugate Bayesian | Full posterior | O(1) update | Moderate |
| Variational inference | Approximate | O(n) per iteration | Low |
| MCMC | Exact (asymptotic) | {% katex() %}O(n \times \text{samples}){% end %} | Low |
| Point estimate (MLE) | None | O(1) | N/A |

**{% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} Implementation**: Transition rates for connectivity Markov chain. A Gamma(2, 0.5) prior (shape 2, scale 0.5 per hour) has a mean rate of one transition per hour. After 50 observed transitions, the posterior concentrates around the MLE, with a 90% credible interval about 46% as wide as the posterior mean rate.

**Anti-pattern**: Using point estimates without uncertainty in safety-critical decisions, which produces overconfident actions based on limited data.

---

#### Pattern L3: Partition Prediction Learning

Learn precursor patterns that predict imminent partition, enabling preemptive preparation.

Partition events cause disruption. If partitions could be predicted, the system could prepare (sync state, delegate authority, cache resources), reducing partition impact.

Treat partition prediction as supervised learning. Features are observable signals (signal strength, packet loss, position). Label is partition occurrence within time horizon. Train classifier online as partition events occur.


This logistic classifier outputs the probability that a partition will occur within horizon \\(\tau\\), given the current feature vector \\(x\\) (which encodes signal quality, position, and fleet state). Weights \\(w\\) and bias \\(b\\) are learned from past partition events.

{% katex(block=true) %}
P(\text{partition in } \tau | x) = \sigma(w^T x + b)
{% end %}

**Feature engineering for partition prediction**: The classifier input vector \\(x\\) is assembled from six observable categories spanning current conditions, trends, spatial context, and fleet state. The temporal scope column indicates how far back each feature window reaches.

| Feature Category | Examples | Temporal Scope |
| :--- | :--- | :--- |
| Signal quality | RSSI, SNR, packet loss rate | 1-5 minute window |
| Signal dynamics | RSSI slope, loss rate derivative | Trend over 2-10 minutes |
| Spatial | GPS position, distance to known shadows | Current |
| Temporal | Time of day, day of week | Current |
| Fleet correlation | % of fleet degraded, cluster connectivity | Current |
| Historical | Same location partition history | Long-term |

**Applicability Conditions** (Required column read as above):

| Condition | Required | Notes |
| :--- | :---: | :--- |
| Partition has precursors | Yes | Random partitions unpredictable |
| Precursors are observable | Yes | Need measurable signals |
| Sufficient partition events for training | ~ | 10+ events for basic model |
| Prediction horizon is actionable | Yes | Enough time to prepare |

**Performance Trade-offs**:

<div class="illustrative">

| Prediction Horizon | Accuracy (typical) | Actionable Time | False Positive Cost |
| :--- | :--- | :--- | :--- |
| 1 minute | 85-95% | Minimal | Low (brief prep) |
| 5 minutes | 70-85% | Moderate | Medium |
| 15 minutes | 55-70% | Substantial | High (extended prep mode) |
| 30 minutes | 45-60% | Maximum | Very high |

</div>

**Precision-Recall Trade-off**:

<div class="illustrative">

| Threshold Setting | Precision | Recall | Use Case |
| :--- | :--- | :--- | :--- |
| Conservative (high) | 90%+ | 50-60% | Low FP cost, high FN cost |
| Balanced | 75-85% | 75-85% | Moderate costs both ways |
| Aggressive (low) | 60-70% | 90%+ | High FP cost, low FN cost |

</div>

**{% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} Implementation**: Logistic regression with 8 *(illustrative value)* features. After 8 partition events *(illustrative value)*, achieved 78% *(illustrative value)* accuracy at a 10-minute *(illustrative value)* horizon. Preemptive preparation reduced recovery time from 340s to 45s *(illustrative value)*.

**Anti-pattern**: Training on insufficient data (< 5 events), so the model overfits to specific partition causes and fails to generalize.

---

### Adaptation Patterns

#### Pattern A1: Dynamic Resource Weighting

Automatically reallocate resources across competing functions based on system state and learned priorities.

Fixed resource allocation is suboptimal: mission needs vary with state, connectivity, and stress level. Manual reallocation is too slow for edge environments.

Define utility functions for each resource consumer. Dynamically solve allocation optimization as state changes. Learn utility function parameters from operational outcomes.


This objective allocates resource amounts \\(r_i\\) to each of \\(n\\) competing functions so that the weighted sum of their utilities is maximized, with weights \\(w_i(s)\\) shifting based on current system state \\(s\\) to reflect which functions matter most right now.

{% katex(block=true) %}
\max_{r_1, ..., r_n} \sum_i w_i(s) \cdot U_i(r_i) \quad \text{s.t.} \quad \sum_i r_i \leq R_{\text{total}}
{% end %}

where \\(w_i(s)\\) are state-dependent weights and \\(U_i(r_i)\\) are utility functions.

**Weight adaptation based on state**:

The table below shows how the four resource weights shift across system states. Each row sums to 1.0, and the pattern shows mission weight decreasing under stress while healing and coherence weights increase, except in Critical, where mission weight dominates.

<div class="illustrative">

| System State | Mission Weight | Healing Weight | Learning Weight | Coherence Weight |
| :--- | :--- | :--- | :--- | :--- |
| Normal | 0.70 | 0.10 | 0.10 | 0.10 |
| Degraded | 0.60 | 0.20 | 0.05 | 0.15 |
| Partition | 0.50 | 0.25 | 0.00 | 0.25 |
| Recovery | 0.40 | 0.15 | 0.05 | 0.40 |
| Critical | 0.80 | 0.15 | 0.00 | 0.05 |

</div>

**Applicability Conditions** (Required column read as above):

| Condition | Required | Notes |
| :--- | :---: | :--- |
| Resources are fungible | ~ | Non-fungible needs constraint handling |
| Utility functions are known | ~ | Unknown requires learning |
| State is observable | Yes | Weight selection needs state |
| Reallocation is fast | Yes | Slow reallocation misses state changes |

**Performance Trade-offs**: More frequent reallocation improves optimality but increases overhead and reduces stability. State-triggered reallocation achieves the best stability and lowest overhead by acting only when the system state actually changes.

| Reallocation Frequency | Optimality | Overhead | Stability |
| :--- | :--- | :--- | :--- |
| Per-event | Highest | Highest | Lowest (oscillation risk) |
| Periodic (1s) | High | Medium | Medium |
| Periodic (10s) | Medium | Low | High |
| State-triggered only | Medium-High | Lowest | Highest |

**Learning the weights**: Weights can be learned via policy gradient, where each weight \\(w_i(s)\\) is nudged in the direction that increases expected total system reward \\(R\\).

{% katex(block=true) %}
w_i(s) \leftarrow w_i(s) + \alpha \nabla_{w_i} \mathbb{E}[R | w]
{% end %}

where \\(R\\) is overall system reward (mission success, recovery time, etc.).

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} Implementation**: 4 resource pools (compute, bandwidth, power, storage). Weights updated every 5 seconds based on {% term(url="@/blog/2026-01-15/index.md#def-5", def="Fraction of nominal bandwidth available") %}connectivity state{% end %}. Learning via contextual bandit improved allocation efficiency by 18% *(illustrative value)* over fixed weights.

**Anti-pattern**: Reacting to transient state changes. Add hysteresis to prevent oscillation.

---

#### Pattern A2: Graceful Degradation Ladder

Define explicit {% term(url="@/blog/2026-01-15/index.md#term-capability-level", def="Capability tier from survival to full integration") %}capability levels{% end %} that the system traverses as resources or connectivity degrade, ensuring predictable behavior under stress.

Ad-hoc degradation leads to unpredictable behavior. Operators cannot reason about system capabilities during stress. Recovery is complicated by unknown degraded state.

Define discrete degradation levels (ladder rungs). Each level specifies which capabilities are available and which are disabled. Transitions between levels are triggered by explicit conditions. Recovery reverses the degradation path.


The diagram shows the five ladder levels and the resource-threshold conditions that trigger downward transitions (left arrows) and the stability requirements that allow upward recovery (right arrows).

{% mermaid() %}
graph TD
    L4["L4: Full Capability<br/>All features enabled"]
    L3["L3: Reduced Features<br/>Non-critical disabled"]
    L2["L2: Core Function<br/>Mission-essential only"]
    L1["L1: Survival Mode<br/>Safety + logging"]
    L0["L0: Safe State<br/>Minimal operation"]

    L4 -->|"Resource < 70%"| L3
    L3 -->|"Resource < 50%"| L2
    L2 -->|"Resource < 30%"| L1
    L1 -->|"Resource < 10%"| L0

    L0 -->|"Resource > 20%<br/>+ stable 60s"| L1
    L1 -->|"Resource > 40%<br/>+ stable 60s"| L2
    L2 -->|"Resource > 60%<br/>+ stable 60s"| L3
    L3 -->|"Resource > 80%<br/>+ stable 60s"| L4

    style L4 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style L3 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style L2 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style L1 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style L0 fill:#f8f6f4,stroke:#6b7280,stroke-width:1px
{% end %}

**Degradation level specification**:

<style>
#tbl_degradation_levels + table th:first-of-type { width: 12%; }
#tbl_degradation_levels + table th:nth-of-type(2) { width: 22%; }
#tbl_degradation_levels + table th:nth-of-type(3) { width: 22%; }
#tbl_degradation_levels + table th:nth-of-type(4) { width: 22%; }
#tbl_degradation_levels + table th:nth-of-type(5) { width: 22%; }
</style>
<div id="tbl_degradation_levels"></div>

| Level | Trigger | Enabled | Disabled | Recovery Condition |
| :--- | :--- | :--- | :--- | :--- |
| L4 | Default | All | None | None |
| L3 | CPU > 80% OR Memory > 85% | Core + analytics | ML inference, logging verbosity | Below threshold + 60s stable |
| L2 | CPU > 90% OR Connectivity < 30% | Core mission | Analytics, non-critical sync | Below threshold + 60s stable |
| L1 | Power < 20% OR Critical failure | Safety, minimal logging | All non-safety | Power > 30% + 120s stable |
| L0 | Power < 5% OR Unrecoverable | Safe shutdown prep | All | Manual intervention |

**Applicability Conditions** (Required column read as above):

| Condition | Required | Notes |
| :--- | :---: | :--- |
| Capabilities are separable | Yes | Can disable features independently |
| Clear priority ordering exists | Yes | Know what to shed first |
| Triggers are measurable | Yes | Need observable thresholds |
| Recovery is possible | ~ | Some degradations are permanent |

**Performance Trade-offs**:

More degradation levels give finer-grained resource control but make the ladder harder for operators to reason about and test. The table shows how granularity, complexity, and operator comprehension shift together.

| Number of Levels | Granularity | Complexity | Operator Comprehension |
| :--- | :--- | :--- | :--- |
| 2 (on/degraded) | Low | Low | High |
| 3-5 | Medium | Medium | Medium |
| 6-10 | High | High | Low |
| Continuous | Highest | Highest | Very Low |

**Hysteresis requirement**: Upgrade thresholds must be set higher than downgrade thresholds so the system cannot immediately re-downgrade after recovering, with the gap {% katex() %}\Delta_{\text{hysteresis}}{% end %} sized to absorb normal measurement noise without triggering oscillation.

{% katex(block=true) %}
\theta_{\text{upgrade}} = \theta_{\text{downgrade}} + \Delta_{\text{hysteresis}}
{% end %}

Typical {% katex() %}\Delta_{\text{hysteresis}}{% end %} = 10 to 20% of threshold value.

**{% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} Implementation**: 5-level ladder. Transition logged with timestamp and trigger. Recovery requires threshold + 60s stability. Oscillation rate < 0.1 transitions/minute *(illustrative value)* during stress testing.

**Anti-pattern**: Continuous degradation without discrete levels, which is impossible to reason about, test, or document.

---

#### Pattern A3: Adaptive Threshold Tuning

Automatically adjust detection and decision thresholds based on observed false positive/negative rates.

Static thresholds are suboptimal as operating conditions change. Manual tuning requires expertise and ongoing attention. Thresholds that work in testing may fail in production.

Track classification outcomes (TP, FP, TN, FN). Adjust thresholds to maintain target precision/recall balance. Use control-theoretic approach to ensure stability.


The threshold is updated each cycle by a step proportional to the error between the target metric rate {% katex() %}r_{\text{target}}{% end %} (e.g., desired false positive rate) and the currently observed rate {% katex() %}r_{\text{observed}}{% end %}.

{% katex(block=true) %}
\theta_{t+1} = \theta_t + \eta \cdot (r_{\text{observed}} - r_{\text{target}})
{% end %}

where \\(r\\) is the metric being controlled (e.g., false positive rate).

**Threshold adaptation control loop**:

The loop below shows the four-step cycle: measurement feeds a comparison against targets, the error drives a threshold adjustment, and the updated threshold governs the next detection round.

{% mermaid() %}
graph LR
    M["Measure<br/>FP rate, FN rate"]
    C["Compare<br/>vs. targets"]
    A["Adjust<br/>theta +/- delta"]
    S["System<br/>Detection/Decision"]

    M --> C --> A --> S --> M

    style C fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
{% end %}

**Target setting by use case**: The appropriate false positive (FP) and false negative (FN) rate targets depend on the relative cost of each error type. Safety-critical and security use cases set near-zero FN targets even at the cost of higher FP rates.

| Use Case | FP Rate Target | FN Rate Target | Rationale |
| :--- | :--- | :--- | :--- |
| Safety-critical detection | 10% | 1% | Miss is catastrophic |
| Anomaly alerting | 5% | 10% | Alert fatigue vs. missed anomaly |
| Resource allocation | 15% | 15% | Balanced cost |
| Security detection | 20% | 0.1% | Miss is unacceptable |

**Applicability Conditions** (Required column read as above):

| Condition | Required | Notes |
| :--- | :---: | :--- |
| Outcomes are observable | Yes | Know if decision was correct |
| Ground truth eventually available | Yes | Even if delayed |
| Threshold affects rate monotonically | Yes | Higher \\(\theta\\): lower FP, higher FN |
| Sufficient samples for estimation | ~ | 50+ outcomes for stable estimates |

**Performance Trade-offs**: Responsiveness, stability, and noise sensitivity all move together as \\(\eta\\) changes: faster adaptation is more responsive but less stable and more susceptible to noisy outcome estimates.

| Adaptation Speed (\\(\eta\\)) | Responsiveness | Stability | Noise Sensitivity |
| :--- | :--- | :--- | :--- |
| Fast (\\(\eta > 0.1\\)) | High | Low | High |
| Medium (\\(0.01 < \eta < 0.1\\)) | Medium | Medium | Medium |
| Slow (\\(\eta < 0.01\\)) | Low | High | Low |

**Stability constraint**: The learning rate \\(\eta\\) must be small enough that repeated correction steps cannot diverge, even when a single step overshoots the target. The upper bound is inversely proportional to the maximum slope of the false positive rate with respect to the threshold.

{% katex(block=true) %}
\eta < \frac{2}{\max_\theta |d\text{FPR}/d\theta|}
{% end %}

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} Implementation**: Anomaly detection threshold. Initial \\(\theta = 2.5\sigma\\). Target FP rate 2%. After 500 observations, threshold stabilized at \\(\theta = 2.7\sigma\\) with actual FP rate 1.8% *(illustrative value)*.

**Anti-pattern**: Adapting too quickly based on small samples, so the threshold oscillates wildly.

---

### Validation Patterns

#### Pattern V1: Phase-Gate Validation Functions

Ensure system capabilities are validated in correct sequence, preventing deployment of sophisticated features on unstable foundations.

Complex systems have dependencies between capabilities. Building capability B before validating capability A wastes effort when A fails. Edge systems have high cost of late-stage failure discovery.

Define validation predicates for each capability phase. System cannot advance to phase N+1 until phase N predicates pass. Regression testing ensures earlier phases remain valid.


Gate \\(G_i\\) is the conjunction of all per-predicate indicator functions: it evaluates to 1 (pass) only when every validation function \\(V_p\\) in phase \\(i\\) meets its required threshold \\(\theta_p\\).

{% katex(block=true) %}
G_i(S) = \bigwedge_{p \in P_i} \mathbb{1}[V_p(S) \geq \theta_p]
{% end %}

Gate \\(G_i\\) passes iff all predicates \\(p\\) in phase \\(i\\) meet their thresholds.

**Phase gate specification template**: Each row is one predicate that must pass before the system may advance from that phase. The Threshold column gives the minimum acceptable value and Regression Frequency indicates how often previously-passed predicates are re-verified.

| Phase | Predicates | Threshold | Validation Method | Regression Frequency |
| :--- | :--- | :--- | :--- | :--- |
| P0: Foundation | Hardware attestation | Pass/Fail | Cryptographic | Every boot |
| P0: Foundation | Survival duration | 24 hours | Isolation test | Monthly |
| P1: Local Autonomy | Detection accuracy | 80% | Labeled test set | Weekly |
| P1: Local Autonomy | Healing success rate | 70% | Fault injection | Weekly |
| P2: Coordination | Gossip convergence | 30 seconds | Partition test | Weekly |
| P3: Fleet Coherence | State reconciliation | 95% consistency | Multi-partition test | Bi-weekly |
| P4: Optimization | Learning improvement | Positive \\(\Delta\\) | A/B test | Monthly |

*Threshold note*: The 70% healing success rate is a working lower bound for acceptable healing reliability. Adjust it to the system's mission-criticality requirements. Safety-critical systems should target 90% or more, and lower-stakes systems may accept 60 to 70%.

**Applicability Conditions** (Required column read as above):

| Condition | Required | Notes |
| :--- | :---: | :--- |
| Capabilities have dependencies | Yes | DAG structure exists |
| Predicates are testable | Yes | Automated verification possible |
| Thresholds are meaningful | Yes | Derived from requirements |
| Regression is feasible | ~ | Some tests are expensive |

**Performance Trade-offs**: Stricter thresholds reduce escaped defects at the cost of higher false rejection rates and slower development, and lenient thresholds ship faster but allow more defects through.

| Gate Strictness | False Rejection Rate | Escaped Defects | Development Speed |
| :--- | :--- | :--- | :--- |
| Strict (\\(\theta\\) high) | High | Very Low | Slow |
| Moderate | Medium | Low | Medium |
| Lenient (\\(\theta\\) low) | Low | Medium | Fast |

**Regression invariant**: Advancing to phase \\(i+1\\) requires that every gate from phase 0 through phase \\(i\\) continues to pass, ensuring a new capability cannot be built on a foundation that has silently regressed.

{% katex(block=true) %}
\text{enter}(i+1) \Rightarrow \bigwedge_{j=0}^{i} G_j(S) = 1
{% end %}

**{% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %} Implementation**: 5 phases, 18 total predicates. Regression suite runs in 4 hours. Gate failures in first 3 months: 7 *(illustrative value)*, all caught before deployment. Post-deployment gate failures: 0.

**Anti-pattern**: Skipping gates under schedule pressure, so technical debt compounds and failures occur in production.

---

#### Pattern V2: Chaos Engineering Verification

Proactively discover weaknesses by injecting failures in controlled conditions, converting potential surprises into planned learning.

Testing only happy paths leaves failure modes undiscovered. Production failures are costly and uncontrolled. Edge environments have limited visibility into failures.

Systematically inject failures (process crashes, network partitions, resource exhaustion) during normal operation. Verify system responds correctly. Document and fix discovered weaknesses.


The feedback loop below shows the experiment protocol: hypothesize, inject, observe, and either document resilience (when confirmed) or fix and retest (when the hypothesis fails), cycling continuously.

{% mermaid() %}
graph TD
    H["Hypothesis<br/>'System survives X'"]
    I["Inject Failure X"]
    O["Observe Behavior"]
    V{"Hypothesis<br/>Confirmed?"}
    D["Document<br/>Resilience"]
    F["Fix Weakness"]
    R["Retest"]

    H --> I --> O --> V
    V -->|"Yes"| D
    V -->|"No"| F --> R --> V

    style H fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style F fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style D fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

**Failure injection catalog**: The table below enumerates nine standard injection types organized by failure category, with Blast Radius indicating the maximum scope of disruption that each injection can cause.

| Category | Injection | Severity | Frequency | Blast Radius |
| :--- | :--- | :--- | :--- | :--- |
| Process | Kill random process | Low | Daily | Single node |
| Process | Memory exhaustion | Medium | Weekly | Single node |
| Network | Latency injection (100ms) | Low | Daily | Link |
| Network | Partition (30s) | Medium | Weekly | Cluster |
| Network | Partition (5min) | High | Monthly | Fleet |
| Resource | CPU saturation | Medium | Weekly | Single node |
| Resource | Disk full | Medium | Weekly | Single node |
| Clock | Time skew (\\(\pm 30\\)s) | Medium | Weekly | Single node |
| Dependency | Downstream timeout | Medium | Daily | Service |

**Applicability Conditions** (Required column read as above):

| Condition | Required | Notes |
| :--- | :---: | :--- |
| System can tolerate some failures | Yes | Don't chaos-test fragile systems |
| Failure injection is controllable | Yes | Must be able to stop injection |
| Monitoring captures behavior | Yes | Need visibility into response |
| Rollback is possible | Yes | Escape hatch for bad outcomes |

**Performance Trade-offs**: More frequent injection achieves higher coverage but increases operational overhead. Daily injection provides high coverage at manageable risk and is the typical production baseline.

| Injection Frequency | Coverage | Risk | Operational Overhead |
| :--- | :--- | :--- | :--- |
| Continuous | Highest | Medium | High |
| Daily | High | Low | Medium |
| Weekly | Medium | Very Low | Low |
| Monthly | Low | Minimal | Minimal |

**Graduated chaos levels**: Each level must demonstrate resilience before unlocking the next, ensuring the system can handle simpler failures before being subjected to compound scenarios.

| Level | Target | Prerequisites | Example |
| :--- | :--- | :--- | :--- |
| 1 | Single process | Basic monitoring | Kill one pod |
| 2 | Single node | Level 1 stable | Node failure |
| 3 | Network link | Level 2 stable | Partition two nodes |
| 4 | Cluster | Level 3 stable | Availability zone failure |
| 5 | Fleet | Level 4 stable | Multi-region chaos |

**{% term(url="#scenario-failstream", def="Fault-injection platform for a streaming service") %}FAILSTREAM{% end %} Implementation**: 500+ experiments *(illustrative value)* over 24 months *(illustrative value)*. 147 hidden dependencies *(illustrative value)* discovered. MTTR reduced from 47 to 8 minutes *(illustrative value)*. Each discovered weakness becomes a regression test.

**Anti-pattern**: Chaos without monitoring, where failures occur but go undetected and the learning is lost.

---

#### Pattern V3: Regression Invariants

Ensure that changes (code updates, configuration changes, learned adaptations) do not violate previously validated properties.

System evolution can introduce regressions. {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragile{% end %} adaptations may inadvertently break existing functionality. Manual regression testing is incomplete and slow.

Define invariants that must hold across all system states. Automatically verify invariants after any change. Block changes that violate invariants until explicitly approved.


A change is valid only if every invariant \\(I\\) in the invariant set {% katex() %}\mathcal{I}{% end %} evaluates to true in the post-change state {% katex() %}S_{\text{after}}{% end %}, and any invariant failure blocks the change.

{% katex(block=true) %}
\text{Change}(c) \text{ valid} \Leftrightarrow \forall I \in \mathcal{I}: I(S_{\text{after}}) = \text{true}
{% end %}

**Invariant categories**: Invariants fall into five classes based on the property they protect. Each class requires a different verification method because the property is either checkable statically, requires runtime monitoring, or can only be confirmed under controlled fault injection.

| Category | Example Invariants | Verification Method |
| :--- | :--- | :--- |
| Safety | "No action exceeds power budget" | Static analysis + runtime check |
| Liveness | "Heartbeat within 30s" | Continuous monitoring |
| Consistency | "Replicas converge within 60s" | Partition-heal test |
| Performance | "P99 latency < 500ms" | Load test |
| Security | "All messages authenticated" | Audit log analysis |

**Invariant specification template**:

An invariant is expressed as a universal implication over all system states: whenever precondition \\(P\\) holds, postcondition \\(Q\\) must also hold.

{% katex(block=true) %}
I_{\text{name}}: \forall s \in S: P(s) \Rightarrow Q(s)
{% end %}

"For all states \\(s\\) where precondition \\(P\\) holds, postcondition \\(Q\\) must hold."

**Applicability Conditions** (Required column read as above):

| Condition | Required | Notes |
| :--- | :---: | :--- |
| Invariants are expressible | Yes | Can formalize requirements |
| Verification is automatable | Yes | Manual verification doesn't scale |
| False positives are rare | ~ | Too many FPs cause alert fatigue |
| Coverage is sufficient | ~ | Untested invariants may regress |

**Performance Trade-offs**: Earlier verification catches more violations but blocks the development pipeline, and continuous post-deploy verification never blocks but accepts that regressions may briefly reach production.

| Verification Timing | Latency | Coverage | Cost |
| :--- | :--- | :--- | :--- |
| Pre-commit | Lowest | Highest | Blocks development |
| Pre-deploy | Low | High | Blocks deployment |
| Post-deploy | Medium | Medium | May ship regressions |
| Continuous | Highest | Continuous | Ongoing compute cost |

**Invariant violation response**: When a violation is detected, the response (blocking, warning, or logging) scales with the severity of the invariant class. Critical safety violations are always blocking and require no human approval to act.

| Severity | Response | Automation |
| :--- | :--- | :--- |
| Critical (safety) | Block change, alert immediately | Fully automated |
| High (functionality) | Block change, notify developer | Fully automated |
| Medium (performance) | Warn, allow with approval | Semi-automated |
| Low (style) | Log for review | Fully automated |

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} Implementation**: 34 invariants across safety (8), liveness (6), consistency (12), performance (5), security (3). CI/CD pipeline verifies all invariants. 12 regressions *(illustrative value)* caught in 6 months, 0 shipped to production.

**Anti-pattern**: Invariants without teeth, where violations are logged but not enforced and regressions accumulate.

---

### Pattern Selection Guide

**Decision tree for pattern selection**:

Start at the root and follow the branch that matches your requirement. The terminal leaf identifies the recommended pattern.

{% mermaid() %}
graph TD
    Q1{"Learning from<br/>stress events?"}
    Q2{"Discrete or<br/>continuous<br/>actions?"}
    Q3{"Parameters or<br/>predictions?"}
    Q4{"Adapting<br/>behavior?"}
    Q5{"Resources or<br/>capabilities?"}
    Q6{"Thresholds?"}
    Q7{"Validating<br/>changes?"}
    Q8{"Sequence<br/>dependencies?"}
    Q9{"Proactive or<br/>reactive?"}

    L1["L1: Multi-Armed<br/>Bandit"]
    L2["L2: Bayesian<br/>Update"]
    L3["L3: Partition<br/>Prediction"]
    A1["A1: Dynamic<br/>Resource Weighting"]
    A2["A2: Graceful<br/>Degradation Ladder"]
    A3["A3: Adaptive<br/>Threshold"]
    V1["V1: Phase-Gate<br/>Validation"]
    V2["V2: Chaos<br/>Engineering"]
    V3["V3: Regression<br/>Invariants"]

    Q1 -->|"Yes"| Q2
    Q1 -->|"No"| Q4
    Q2 -->|"Discrete"| L1
    Q2 -->|"Continuous"| Q3
    Q3 -->|"Parameters"| L2
    Q3 -->|"Predictions"| L3
    Q4 -->|"Yes"| Q5
    Q4 -->|"No"| Q7
    Q5 -->|"Resources"| A1
    Q5 -->|"Capabilities"| A2
    Q5 -->|"Neither"| Q6
    Q6 -->|"Yes"| A3
    Q7 -->|"Yes"| Q8
    Q8 -->|"Yes"| V1
    Q8 -->|"No"| Q9
    Q9 -->|"Proactive"| V2
    Q9 -->|"Reactive"| V3

    style L1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style L2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style L3 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style A1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style A2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style A3 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style V1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style V2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style V3 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
{% end %}

### Pattern Combination Matrix

Most systems use multiple patterns together. Common combinations:

<style>
#tbl_pattern_combos + table th:first-of-type { width: 30%; }
#tbl_pattern_combos + table th:nth-of-type(2) { width: 35%; }
#tbl_pattern_combos + table th:nth-of-type(3) { width: 35%; }
</style>
<div id="tbl_pattern_combos"></div>

| Combination | Synergy | Example |
| :--- | :--- | :--- |
| L1 + A3 | Bandit learns threshold adjustment policy | Healing action selection with adaptive confidence |
| L2 + L3 | Bayesian updates improve prediction | Connectivity model informs partition prediction |
| A1 + A2 | Resources shift as degradation level changes | Budget reallocation at each ladder rung |
| V1 + V3 | Phase gates become regression invariants | Gate predicates verified continuously |
| V2 + L1 | Chaos discovers actions, bandit learns | Failure injection feeds learning loop |
| All Learning + V2 | Chaos accelerates learning | Induced stress provides training data |

**{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} pattern stack**: L1 (healing selection) + L2 (connectivity model) + L3 (partition prediction) + A2 (5-level degradation) + A3 (anomaly thresholds) + V1 (5-phase gates) + V3 (34 invariants).

**Minimum viable pattern set** for {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} edge system: at least one learning mechanism (L1 or L2), graceful degradation (A2, essential), and regression invariants (V3, to prevent backsliding). Without these three, the system may survive stress but will not improve from it.

> **Cognitive Map**: The design pattern catalog translates theory into selection criteria. Patterns are organized by mechanism class (learning (L), adaptive (A), and verification (V)) with explicit applicability conditions and failure modes for each. Pattern composition tables show which combinations synergize (L1 + A3 = healing action selection improves under stress) and which are prerequisites (V3 is the minimum viable verification pattern for any learning system). The RAVEN stack (L1, L2, L3, A2, A3, V1, V3) is the reference multi-pattern implementation for contested autonomic systems.

---

## The Limits of Automation

> Anti-fragile learning depends on autonomous feedback loops. But autonomous healing can amplify problems it was meant to solve: restarting a service during a deliberate stress test, locking an executive's account during a crisis, exhausting healing budget on adversarially-induced false alarms. The learning machinery itself can become a failure mode. Monitoring automation quality with circuit breakers and override tracking contains this. The Judgment Horizon ({% term(url="#def-91", def="Boundary past which decisions need human authority") %}Definition 91{% end %}) provides a formal rule for when human authority is required: any decision crossing thresholds on irreversibility, precedent impact, uncertainty, or ethical weight gets escalated regardless of automation capability, and the adaptive threshold ({% katex() %}\tau_{\text{override}}{% end %}) self-calibrates from override history. Lowering the escalation threshold reduces autonomous action risk but increases human burden. When the system is scored by the Brier rule, truthful confidence reporting maximizes its expected score, which discourages strategic under-escalation near the boundary. The SPRT gives the statistically optimal stopping rule for when enough evidence has accumulated to act.

### When Autonomous Healing Makes Things Worse

Automation is not unconditionally beneficial. Autonomous healing can fail in ways that amplify the problem it set out to fix.

In the first failure mode (correct action, wrong context), a healing mechanism detects an anomaly and restarts a service, but the anomaly was a deliberate stress test by operators. The restart interrupts the test, requiring it to be rerun. The automation was correct according to its model but the model did not account for deliberate testing.

In the second failure mode (correct detection, wrong response), an intrusion detection system identifies unusual access patterns. The autonomous response is to lock the account, but the unusual pattern was an executive accessing systems during a crisis. The lockout escalated the crisis. The detection was correct, and the response was wrong for the context.

In the third failure mode (feedback loops), a healing action triggers monitoring alerts. The alerts trigger additional healing actions. Those actions trigger more alerts. The system oscillates, consuming resources in an infinite healing loop, because the automation's response to symptoms created more symptoms.

In the fourth failure mode (adversarial gaming), an adversary learns the automation's response patterns. They trigger false alarms to exhaust the healing budget. When the real attack comes, the system's healing capacity is depleted. The automation's predictability became a vulnerability.

Detection mechanisms for adversarial gaming monitor for conditions that worsen despite healing and intervene when healing action frequency is abnormally high. They also implement healing circuit breakers that halt repeated failing actions, and alerting operators when automation confidence drops below threshold. When automation failure is detected, the response is to reduce the automation level (requiring higher confidence before autonomous action) and surface more decisions for human review. The failure mode is logged for post-hoc analysis, and the automation policy is updated to prevent recurrence.

In {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} terms, **automation failures improve automation**. Each failure mode discovered becomes a guard against that failure mode. The system learns what it cannot automate safely.

### The Judgment Horizon

Some decisions should never be automated, regardless of {% term(url="@/blog/2026-01-15/index.md#def-5", def="Fraction of nominal bandwidth available") %}connectivity state{% end %}.

<span id="def-91"></span>
**Definition 91** (Judgment Horizon). *The {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %} {% katex() %}\mathcal{J}{% end %} is the decision boundary defined by threshold conditions on irreversibility \\(I\\), precedent impact \\(P\\), model uncertainty \\(U\\), and ethical weight \\(E\\):*

{% katex(block=true) %}
d \in \mathcal{J} \Leftrightarrow I(d) > \theta_I \lor P(d) > \theta_P \lor U(d) > \theta_U \lor E(d) > \theta_E
{% end %}

*Decisions crossing any threshold require human authority, regardless of automation capability.*

### Game-Theoretic Extension: Incentive-Compatible Escalation

{% term(url="#def-91", def="Boundary past which decisions need human authority") %}Definition 91{% end %}'s {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %} {% katex() %}\mathcal{J}{% end %} uses fixed threshold conditions. If the autonomous system's utility places any weight on mission completion over human oversight, it will strategically under-escalate for borderline decisions.

**Cheap-talk model** (Crawford-Sobel): The system (sender) has private information \\(t\\) (true decision severity) and sends escalation signal {% katex() %}m \in \{\text{escalate}, \text{auto}\}{% end %} to the human operator (receiver). When system utility from autonomous action exceeds utility from human review for borderline decisions, the equilibrium has the system choosing {% katex() %}m = \text{auto}{% end %} near the {% katex() %}\mathcal{J}{% end %} boundary, which is strategic under-escalation.

**Preference-revealing mechanism**: A decision \\(d\\) is routed to the adaptive {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %} {% katex() %}\mathcal{J}_{\text{adaptive}}{% end %} when the product of its uncertainty score and consequence magnitude exceeds a threshold {% katex() %}\tau_{\text{override}}{% end %} that is continuously recalibrated from the historical rate at which autonomous decisions are subsequently overridden.

{% katex(block=true) %}
d \in \mathcal{J}_{\text{adaptive}} \iff \text{Uncertainty}(d) \cdot \text{Magnitude}(d) > \tau_{\text{override}}
{% end %}

where {% katex() %}\tau_{\text{override}}{% end %} is continuously updated to match the empirical rate at which autonomous decisions are subsequently overridden. Systems that are overridden frequently have {% katex() %}\tau_{\text{override}}{% end %} lowered, so they escalate more decisions until divergence drops.

**Proper scoring rule**: The Brier score {% katex() %}BS = (1/N)\sum_{i=1}^{N}(f_i - o_i)^2{% end %} (forecast \\(f_i\\) vs. outcome \\(o_i\\)) is incentive-compatible for escalation reporting when the node's payoff is the score itself. A node then minimizes its expected Brier score by reporting its true escalation probability, and gaming the threshold cannot lower it. Applied here, the Brier score measures how close the system's stated confidence {% katex() %}p_{\text{auto}}{% end %} is to the ground-truth indicator of whether a human operator would have agreed, penalizing overconfident autonomous decisions quadratically.

{% katex(block=true) %}
\text{BS} = \bigl(p_{\text{auto}} - \mathbb{1}[\text{human would agree}]\bigr)^2
{% end %}

Decisions not escalated that the human would have changed incur high Brier cost, and correct autonomous decisions incur low cost. When the system is scored this way, truthful uncertainty reporting minimizes its expected cost, so misrepresenting its confidence cannot help it.

**Practical implication**: Implement a running divergence metric between autonomous decisions and estimated human preferences. When divergence exceeds a threshold, automatically lower {% katex() %}\tau_{\text{override}}{% end %} for that decision class. This is a self-calibrating escalation mechanism requiring no manual threshold tuning.

### Statistical Extension: Sequential Probability Ratio Test

The Crawford-Sobel escalation mechanism (above) addresses *who* should decide. The Sequential Probability Ratio Test (SPRT) addresses *when* enough evidence has accumulated to decide, the optimal stopping problem dual to the {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %}. SPRT balances Type I and Type II errors for binary escalation decisions. It accumulates a likelihood ratio statistic until sufficient evidence crosses either the escalation or no-escalation boundary, minimizing expected sample size among all tests achieving the same error rates.

**Wald's SPRT**: Given observations \\(x_1, x_2, \ldots\\) drawn from either \\(H_0\\) (normal operation) or \\(H_1\\) (escalation warranted), maintain the cumulative log-likelihood ratio:

{% katex(block=true) %}
\Lambda_t = \sum_{i=1}^{t} \ln \frac{p(x_i \mid H_1)}{p(x_i \mid H_0)}
{% end %}

Stop and escalate when {% katex() %}\Lambda_t \geq B = \ln\frac{1-\beta}{\alpha}{% end %}, stop and continue autonomous operation when {% katex() %}\Lambda_t \leq A = \ln\frac{\beta}{1-\alpha}{% end %}, and otherwise collect another observation. Here \\(\alpha\\) is the false-escalation rate and \\(\beta\\) is the missed-escalation rate. (\\(\alpha\\) here is the statistical significance level, the Type I error rate for the escalation hypothesis test, distinct from the Lyapunov convergence rate \\(\alpha > 0\\) in the stability section, the false-alarm rates {% katex() %}\alpha_Q, \alpha_{\text{corr}}{% end %} in the Q-change detector, and the Beta prior shape \\(\alpha_k\\) in Thompson Sampling.)

**Optimality**: Wald and Wolfowitz (1948) proved that, for i.i.d. observations and simple hypotheses, SPRT minimizes expected sample size among all sequential tests with the same error rates \\((\alpha, \beta)\\). For the {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %}, this means SPRT reaches an escalation decision with the fewest possible observations. That matters under the connectivity and power constraints of {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} and {% term(url="@/blog/2026-01-15/index.md#scenario-convoy", def="12-vehicle convoy in contested mountains") %}CONVOY{% end %}.

**Connection to {% term(url="#def-91", def="Boundary past which decisions need human authority") %}Definition 91{% end %}**: The four {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %} thresholds {% katex() %}\theta_I, \theta_P, \theta_U, \theta_E{% end %} (irreversibility, precedent, uncertainty, ethical weight) each define a separate SPRT boundary. The composite {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %} is reached when any single ratio crosses its threshold, an OR-combination of four parallel SPRT tests, each specialized to a decision dimension. OR-combining four tests raises the composite false-escalation rate to at most \\(4\alpha\\), so each test runs at \\(\alpha/4\\) to hold the composite rate at \\(\alpha\\). The boundaries \\(A\\) and \\(B\\) then follow from the acceptable false-escalation and missed-escalation rates, with no hand tuning.

**Practical implication**: Calibrate \\(\alpha\\) (false escalation rate) and \\(\beta\\) (missed escalation rate) from operational cost data. SPRT then automatically determines how many observations are needed before crossing the threshold, eliminating the arbitrary "wait N seconds" heuristics common in current autonomic systems.

**Judgment Horizon: Formal Decision Problem**

The {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %} defines a classification decision: for each decision \\(d\\), determine whether it requires human authority (\\(h = 1\\)) or can be automated (\\(h = 0\\)).

**Objective Function**:

The optimal escalation policy \\(h^\*(d)\\) minimizes expected cost, trading off {% katex() %}C_{\text{FN}}{% end %} (cost of wrongly automating a judgment-requiring decision) against {% katex() %}C_{\text{FP}}{% end %} (delay cost of wrongly escalating an automatable decision).

{% katex(block=true) %}
h^*(d) = \arg\min_{h \in \{0,1\}} \mathbb{E}\left[ C_{\text{FN}} \cdot \mathbf{1}_{h=0, d \in \mathcal{J}} + C_{\text{FP}} \cdot \mathbf{1}_{h=1, d \notin \mathcal{J}} \right]
{% end %}

where {% katex() %}C_{\text{FN}}{% end %} is the cost of automating a judgment-requiring decision (false negative), and {% katex() %}C_{\text{FP}}{% end %} is the delay cost of requiring human approval for an automatable decision (false positive).

**Constraint Set**: Three hard constraints govern the {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %} classifier. It must never automate a decision that belongs in {% katex() %}\mathcal{J}{% end %} (zero false negative rate). It must classify each decision in constant time to support real-time operation, and it must assign the same decision to the same class on every evaluation.

{% katex(block=true) %}
\begin{aligned}
&g_1: P(\text{automate} | d \in \mathcal{J}) = 0 && \text{(zero false negative rate)} \\
&g_2: I(d), P(d), U(d), E(d) \text{ computable in } O(1) && \text{(real-time classification)} \\
&g_3: h(d) \text{ deterministic for fixed } d && \text{(consistency requirement)}
\end{aligned}
{% end %}

**State Transition Model**:

Each threshold \\(\theta_i\\) is updated by taking a gradient step that reduces the loss {% katex() %}\mathcal{L}{% end %}, which penalizes false negatives infinitely (per constraint \\(g_1\\)) and false positives in proportion to {% katex() %}C_{\text{FP}}{% end %}, so the boundary moves conservatively toward fewer missed escalations.

{% katex(block=true) %}
\theta_{i,t+1} = \theta_{i,t} - \eta \cdot \nabla_{\theta_i} \mathcal{L}(h, d, \text{outcome})
{% end %}

where {% katex() %}\mathcal{L}{% end %} penalizes false negatives infinitely (constraint \\(g_1\\)) and false positives according to {% katex() %}C_{\text{FP}}{% end %}.

**Decision Rule**:

Because {% katex() %}C_{\text{FN}} \gg C_{\text{FP}}{% end %}, the optimal policy \\(h^\*(d)\\) escalates any decision that crosses even one threshold. The disjunction over the four scores ensures that a single high-irreversibility or high-uncertainty signal is sufficient to require human authority.

{% katex(block=true) %}
h^*(d) = \mathbf{1}\left[ I(d) > \theta_I \lor P(d) > \theta_P \lor U(d) > \theta_U \lor E(d) > \theta_E \right]
{% end %}

The disjunction ensures that exceeding *any* threshold triggers human authority, enforcing the zero false negative constraint.

The **Judgment Horizon** is the boundary separating automatable decisions from human-reserved decisions. This boundary reflects fundamental properties of decision consequences.

Several kinds of decision lie beyond the {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %}. First activation of irreversible systems in a new context needs human judgment on operational boundaries. A mission abort that leaves partner systems stranded carries strategic and ethical implications that require human authority. So do actions with irreversible strategic consequences, such as crossing red lines or creating international incidents, decisions under unprecedented uncertainty where models have no applicable data, and equity and justice determinations affecting human rights or resource allocation.

These decisions share common characteristics: each triggers the "human required" condition when at least one of four scored properties (irreversibility, precedent impact, model uncertainty, or ethical weight) exceeds its respective threshold \\(\theta\\).

{% katex(block=true) %}
\text{Human Required} \Leftarrow \begin{cases}
\text{Irreversibility} > \theta_{\text{irrev}} & \text{cannot undo} \\
\text{Precedent impact} > \theta_{\text{prec}} & \text{sets future policy} \\
\text{Model uncertainty} > \theta_{\text{unc}} & \text{outside training distribution} \\
\text{Ethical weight} > \theta_{\text{eth}} & \text{affects human welfare}
\end{cases}
{% end %}

The {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %} is **a design choice**: some decisions require human accountability, and automating them removes it.

**Hard-coded constraints**: Some rules cannot be learned or adjusted: "Never execute irreversible actions without explicit authorization," "Never abandon stranded assets or operators without command approval," and "Never proceed when self-test indicates critical malfunction." These rules are coded as invariants, not learned parameters. No amount of operational experience should modify them.

**Designing the boundary**: The {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %} should be explicit in system architecture. Each decision type should be classified as automatable or human-required. For human-required decisions during partition, the system should cache the decision need and request approval when connectivity restores. For truly time-critical human decisions, pre-authorize ranges of action and delegate within bounds. The boundary and its rationale belong in the architecture specification.

The {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %} separates what automation *can* do from what automation *should* do.

### Override Mechanisms and Human-in-the-Loop

Even below the {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %}, human operators should be able to override autonomous decisions. Override mechanisms create a feedback loop that improves automation.

**Override workflow**: The system makes an autonomous decision, surfaces it to the operator if connectivity allows, provides context for review, and logs whether the operator accepts or overrides. Both outcomes become training data.

**Priority ordering for operator attention**: Operators cannot review all decisions. The system should surface the most consequential decisions first, those closest to the {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %}, those with lowest automation confidence, those with highest consequence magnitude, and those arising in novel contexts.

**Context provision**: The system should show operators what it knows: relevant sensor data and confidence levels, the options considered and rationale for the selection, similar past decisions and their outcomes, and the current model uncertainty estimate.

**Learning from overrides**: Each override {% katex() %}\text{Override}_i{% end %} is classified into one of four root causes, and each root cause routes to a distinct corrective action, so every override improves the system whether the original decision was right or wrong.

{% katex(block=true) %}
\text{Override}_i = \begin{cases}
\text{System error} & \rightarrow \text{update decision model} \\
\text{Context system missed} & \rightarrow \text{add context features} \\
\text{Operator error} & \rightarrow \text{improve context display} \\
\text{Policy change} & \rightarrow \text{update policy parameters}
\end{cases}
{% end %}

Post-hoc analysis classifies overrides and routes them to appropriate improvement mechanisms.

**Delayed override**: During partition, operators cannot override in real-time. The system makes the autonomous decision, logs it with full context, and executes. Upon reconnection, it surfaces the decision for retrospective review: the operator marks it "would have approved" or "would have overridden," and "would have overridden" cases update the decision model.

In {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} terms, **overrides improve automation calibration**. A system with 1000 logged overrides has a more accurate decision model than a system with none. The human-in-the-loop acts as a teacher.

> **Cognitive Map**: The limits-of-automation section grounds the anti-fragile framework in the four failure modes where autonomous healing makes things worse. The Judgment Horizon formalizes the non-automatable decision class using four threshold conditions. The incentive-compatible escalation mechanism (adaptive {% katex() %}\tau_{\text{override}}{% end %} + Brier scoring) closes the feedback loop: every override is training data that recalibrates the escalation threshold. The SPRT provides the statistically optimal stopping rule within the judgment horizon framework: wait for evidence, then escalate decisively.

---

## The Anti-Fragile RAVEN

> The anti-fragile framework is abstract until applied to a concrete system through a full improvement cycle. What does day-by-day parameter evolution actually look like, and how do the mechanisms interact over time?
> Trace RAVEN from deployment through four weeks of operations: design-time parameters at Day 1, operational learning after stress events, measurable improvement in partition recovery time, detection accuracy, and connectivity threshold calibration by Day 30.
> The improvement cycle requires a sufficient number of stress events to produce meaningful parameter updates, and a system that sees no stress events produces no improvement. Anti-fragility is only observable over a horizon that includes multiple stress events. Short-duration missions may not have enough events for the UCB/EXP3 learners to converge.

The trace below follows the complete {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} improvement cycle for {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} over four weeks of operations.

**Day 1: Deployment**
{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} deploys with design-time parameters: formation spacing of 200m *(illustrative value)*, gossip interval of 5s *(illustrative value)*, a simulation-based Markov connectivity model, lab-calibrated anomaly detection baselines, and a conservative L2 capability threshold at \\(C \geq 0.3\\) *(illustrative value)*.

**Week 1: First Partition Events**
Two partition events occur (47min and 23min duration *(illustrative value)*). Lessons learned: formation spacing was too loose for the terrain, so mesh reliability dropped below threshold at 200m *(illustrative value)*. The gossip interval was inefficient, since 5s *(illustrative value)* was too slow under jamming and too fast in clear conditions. Parameter adjustments moved formation spacing from a fixed 200m *(illustrative value)* to an adaptive 180 to 220m *(illustrative value)* range based on signal quality. Gossip interval moved from a fixed 5s *(illustrative value)* to an adaptive 3 to 8s *(illustrative value)* range based on packet loss rate. Connectivity model: transition {% katex() %}\lambda_{C \rightarrow D}{% end %} updated from 0.02 to 0.035 *(illustrative value)*, reflecting more frequent degradation than the simulation anticipated.

**Week 2: Adversarial Jamming**
Two coordinated jamming episodes. Lessons learned: the anomaly detector missed jamming signatures because it had been trained only on natural failures, and the connectivity model had no "jamming" state distinct from natural degradation. Model updates added jamming-specific features to anomaly detection (SNR drop pattern, multi-drone correlation, frequency sweep signature) and added an explicit "jamming" state with distinct transition rates to the connectivity model. New detection capability: jamming versus natural degradation classification at 89% *(illustrative value)* accuracy after training on 2 episodes *(illustrative value)*.

**Week 3: Drone Loss**
Three drones lost (2 mechanical failure, 1 adversarial action *(illustrative value)*). Lessons learned: healing priority was wrong, because the system had prioritized surveillance restoration over mesh connectivity, but mesh must restore first since surveillance depends on it. Healing policy update: recovery ordering set to mesh connectivity first, then surveillance, then other functions. Minimum viable formation updated to 12 drones *(illustrative value)* for L1 capability, discovered through stress, down from the previously assumed 18 *(illustrative value)*.

**Week 4: Complex Partition**
Multi-cluster partition with asymmetric information. Lessons learned: state reconciliation priority was unclear when threat data conflicted with survey data, and decision authority was ambiguous when multiple nodes claimed cluster-lead authority. Coherence updates established a reconciliation priority ordering (threat data, then position data, then survey data, then metadata) and adopted an explicit cluster-lead designation protocol using a GPS-denied-safe tie-breaker. Authority delegation rules were refined based on the reconciliation conflicts observed.

**Day 30: Assessment**
The table below compares five key metrics between the deployment-day baseline and the 30-day mark, with every metric improving solely through operational learning, with no external software updates pushed.

<style>
#tbl_evolution + table th:first-of-type { width: 30%; }
#tbl_evolution + table th:nth-of-type(2) { width: 25%; }
#tbl_evolution + table th:nth-of-type(3) { width: 25%; }
#tbl_evolution + table th:nth-of-type(4) { width: 20%; }
</style>
<div class="illustrative">

<div id="tbl_evolution"></div>

| Metric | Day 1 | Day 30 | Improvement |
| :--- | :--- | :--- | :--- |
| Threat detection latency | 800ms | 340ms | 57% lower |
| Partition recovery time | 340s | 67s | 80% shorter |
| Jamming detection accuracy | 0% | 89% | New capability |
| L2 connectivity threshold | 0.30 | 0.25 | 17% more capable |
| False positive rate | 12% | 3% | 75% reduction |

</div>

{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} at day 30 outperforms {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} at day 1 on every metric because the architecture extracted learning from operational stress, and command pushed no software updates.

This is {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} in practice.

> **Cognitive Map**: The anti-fragile RAVEN case trace shows anti-fragility as a quantified time series: threat detection latency falls from 800 ms to 340 ms, jamming detection accuracy rises from 0% to 89%, false-positive rate drops from 12% to 3%, and the L2 connectivity threshold recalibrates from 0.30 to 0.25. Each improvement follows a stress event that provided learning signal. The four-week arc illustrates the ESS argument: a fleet that copies successful policies will converge to anti-fragile parameter sets, because anti-fragile nodes accumulate operational improvements while fragile nodes repeatedly start from design-time estimates.

---

## Engineering Judgment: Where Models End

> Every model has a validity envelope. UCB assumes stochastic rewards, EXP3 assumes oblivious adversaries, and Lyapunov stability assumes the dynamics model is correct. When these assumptions fail, the formal guarantees evaporate, but the system keeps running, producing outputs that appear correct until they are not.
> Enumerate the model boundaries explicitly as a catalog. For each abstraction, identify: the assumption that must hold, the observable signal when it fails, and the mitigation. Engineering judgment then means treating model boundaries as design artifacts requiring the same rigor as the models themselves.
> Cataloging boundaries does not eliminate them. Some failure modes have no algorithmic mitigation and require human judgment (see Judgment Horizon, {% term(url="#def-91", def="Boundary past which decisions need human authority") %}Definition 91{% end %}). The catalog makes such a problem visible before it becomes an incident.

Every model has boundaries, and every automation eventually meets situations it was not designed to handle. The recurring theme throughout this series is the **limit of technical abstractions**.

### The Model Boundary Catalog

**Connectivity Markov models fail under adversarial adaptation.**
The connectivity Markov model assumes transition probabilities are stationary. An adversary who observes the system's behavior can change tactics to invalidate the model, and rates fitted before the change no longer describe the transitions after it.

**Anomaly detection fails with novel failure modes.** Anomaly detectors learn the distribution of normal behavior. A failure mode never seen before, outside the training distribution, may not be detected as anomalous.

**Healing models fail when healing logic is corrupted.** Self-healing assumes the healing mechanisms themselves are correct. A bug in the healing logic, or corruption of the healing policy, creates a failure mode the healing cannot address, because the healing itself has failed.

**Coherence models fail with irreconcilable conflicts.** {% term(url="@/blog/2026-02-05/index.md#def-58", def="Replicated data type that merges without coordination") %}CRDT{% end %}s and reconciliation protocols assume eventual consistency is achievable. Some conflicts (contradictory physical actions, mutually exclusive resource claims) cannot be merged. The model assumes a solution exists when it may not.

**Learning models fail with insufficient data.** Bandit algorithms and Bayesian updates assume enough samples to converge. In edge environments with rare events and short deployments, convergence may not occur before the mission ends.

### The Engineer's Role

Given that all models fail, the engineer has four responsibilities. The first is to know the model's assumptions, documenting what must be true for the model to work, which inputs are in-distribution, and which adversary behaviors are anticipated. The second is to monitor for assumption violations. When GPS availability drops to zero, the navigation model's assumption is violated, and the system must detect this and respond. The third is to design a fallback for when models fail, so no model is a single point of failure. When the connectivity model predicts wrong or the anomaly detector misses, another layer must catch it, because defense in depth applies to model failures as much as to hardware ones. The fourth is to learn from failures. Every model failure is evidence to capture and analyze before updating the model or narrowing its scope, and a model that failed under adversarial jamming should now include jamming as an explicit scenario.

### Anti-Fragility Requires Both Automation AND Judgment

Automation and engineering judgment work together.

Automation handles routine work at scale (processing thousands of sensor readings, making millions of micro-decisions, maintaining continuous vigilance) in ways no human can match. Judgment handles novel situations: recognizing when the model does not apply, when the context is unprecedented, when the stakes exceed the automation's authority. No automation can match human judgment for genuinely novel situations. The system improves when judgment informs automation: every case where human judgment corrected automation becomes training data for better automation, and every novel situation handled by judgment becomes a new scenario for automation to learn.

The diagram below illustrates this symbiosis: automation handles routine decisions in a tight loop, novel situations break out to human judgment, and the logged decision re-enters the system as training data that progressively expands automation's scope.

{% mermaid() %}
graph LR
    A["Automation<br/>(handles routine)"] --> B{"Novel<br/>Situation?"}
    B -->|"No"| A
    B -->|"Yes"| C["Human Judgment<br/>(applies expertise)"]
    C --> D["Decision Logged<br/>(with context)"]
    D --> E["System Learns<br/>(expands automation)"]
    E --> A

    style A fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style B fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style C fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style D fill:#f8f6f4,stroke:#6b7280,stroke-width:1px
    style E fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

This cycle is the mechanism of {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %}. Under stress, automation handles what it can and judgment handles the rest, and the system learns from both before the next stress event.

### The Best Edge Architects

The best edge architects understand what their models cannot do. A connectivity model misses adversarial adaptation, so they instrument for model failure. No anomaly detector catches every failure, so they design defense in depth. Automation makes mistakes, so they build override mechanisms and learn from corrections. They treat the {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %} as appropriate design for consequential decisions.

The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} edge system still fails. It is designed to **learn from observable failures**, to **extract improvement from survivable stress**, and to **recognize the boundaries of its models**. Whether it achieves this depends on the validity conditions outlined in this article.

Automation extends an operator's reach, and judgment keeps that reach within what can be responsibly controlled. The integration of both, with explicit boundaries, override mechanisms, and learning loops, is the architecture of {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %}.

> **Cognitive Map**: The engineering judgment section is a meta-pattern for the entire series: enumerate assumptions, identify observable failure signals, specify mitigations, and accept that some boundaries require human judgment. The model boundary catalog is the explicit acknowledgment that every formal guarantee in this series has an assumption set, and those assumptions can be violated. An engineer who can recite the boundary catalog for their deployment is more operationally prepared than one who can recite the theorems.

---

## Model Scope and Failure Envelope

> Every mechanism in this post carries implicit assumptions. Anti-fragility requires that stress events improve calibration, but this only holds if the feedback loop is correctly wired. UCB regret bounds assume stochastic rewards. The SOE bounds assume the dynamics model is approximately correct. In adversarial or distributional-shift scenarios, these assumptions can fail silently.
> For each mechanism, enumerate the validity domain as a set of assumptions, specify the failure envelope, and identify observable detection signals and mitigations. The summary claim-assumption-failure table at the end of each subsection functions as a deployment checklist.
> Validity envelopes define when to trust the formal guarantees, but they do not define when to trust the overall system. A system operating outside one mechanism's validity envelope may still function correctly if other mechanisms compensate. Defense-in-depth applies to validity constraints as well as to failure modes.

Each mechanism has bounded validity. When assumptions fail, so does the mechanism.

### Anti-Fragility Coefficient Measurement

**Validity Domain**:

The {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} coefficient {% katex() %}\mathbb{A}{% end %} is valid only within the set of system states \\(S\\) where all three measurement assumptions hold simultaneously.

{% katex(block=true) %}
\mathcal{D}_{\text{anti-fragile}} = \{S \mid A_1 \land A_2 \land A_3\}
{% end %}

where:
- \\(A_1\\): Performance \\(P\\) is measurable with bounded error
- \\(A_2\\): Stress magnitude \\(\sigma\\) is quantifiable
- \\(A_3\\): Post-stress measurement is independent of stress event (no survivorship bias)

**Failure Envelope**: The three rows below each name an assumption violation, the failure mode it produces, how the failure can be detected, and the recommended mitigation.

| Assumption Violation | Failure Mode | Detection | Mitigation |
| :--- | :--- | :--- | :--- |
| Performance not measurable | Cannot compute \\(\mathbb{A}\\) | Metrics undefined or noisy | Define measurable proxies |
| Stress magnitude ambiguous | Normalization fails | \\(\sigma\\) varies across measurements | Standardized stress taxonomy |
| Survivorship bias | \\(\mathbb{A}\\) inflated | Only successful recoveries measured | Include failure cases in denominator |

**Counter-scenario**: Systems that fail catastrophically under stress are not measured post-stress. Only survivors contribute to {% katex() %}\mathbb{A}{% end %} estimate, inflating apparent {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %}. Detection: compare {% katex() %}n_{\text{stressed}}{% end %} to {% katex() %}n_{\text{measured}}{% end %}. Mitigation: account for failure cases as {% katex() %}\mathbb{A} = -\infty{% end %} or excluded with explicit note.

### Stress-Information Duality

**Validity Domain**:

The information-from-stress formula of the {% term(url="#prop-57", def="Information in a stress event is minus log of its probability") %}stress-information duality{% end %} applies only when the system can actually observe, attribute, and extract information from failure events, the three conditions below.

{% katex(block=true) %}
\mathcal{D}_{\text{information}} = \{S \mid B_1 \land B_2 \land B_3\}
{% end %}

where:
- \\(B_1\\): Failure is observable (not silent)
- \\(B_2\\): Root cause is identifiable
- \\(B_3\\): Information extraction mechanism exists

**Information Bound**: {% katex() %}I = -\log_2 P(\text{failure}){% end %} is theoretical maximum. Practical extraction depends on logging fidelity.

**Failure Envelope**: Each row identifies a condition under which the information-from-stress mechanism fails silently, the most dangerous case because the system believes it is learning when it is not.

| Assumption Violation | Failure Mode | Detection | Mitigation |
| :--- | :--- | :--- | :--- |
| Silent failure | Information not captured | Expected failures not logged | Heartbeat and watchdog |
| Ambiguous causation | Wrong lesson learned | Multiple root causes plausible | Structured diagnosis |
| No extraction mechanism | Information lost | Failure logged but not analyzed | Post-mortem process |

**Counter-scenario**: Catastrophic failure destroys logging infrastructure. The highest-information failures (rarest, most severe) are exactly those least likely to be captured. Detection: expected failure rate vs logged failure rate. Mitigation: redundant logging, plus off-device telemetry when connected.

### Bandit-Based Parameter Optimization

**Validity Domain**:

The {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} regret bound of {% term(url="#prop-58", def="UCB regret bound for stationary rewards") %}Proposition 17{% end %}, and the comparable {% term(url="#term-thompson", def="Bayesian bandit that samples from Beta posteriors") %}Thompson Sampling{% end %} bound, hold only in environments that satisfy the following discreteness, observability, and stationarity conditions.

{% katex(block=true) %}
\mathcal{D}_{\text{bandit}} = \{S \mid C_1 \land C_2 \land C_3\}
{% end %}

where:
- \\(C_1\\): Parameter space is discrete or discretizable
- \\(C_2\\): Reward signal is informative and observable
- \\(C_3\\): Environment is approximately stationary over learning horizon

**Regret Bound**: {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} achieves {% katex() %}O(\sqrt{TK \ln T}){% end %} regret under assumptions.

**Failure Envelope**: The three violation modes below cause the regret bound to break down in qualitatively different ways: discretization error, sampling insufficiency, and stationarity violation each require a distinct mitigation.

| Assumption Violation | Failure Mode | Detection | Mitigation |
| :--- | :--- | :--- | :--- |
| Continuous parameters | Discretization loses optima | Grid search suboptimal | Bayesian optimization |
| Sparse/delayed reward | Slow convergence | Samples per arm < 10 | Shaped rewards and priors |
| Non-stationary | Converges to stale optimum | Performance decline over time | Sliding window and restarts |

**Counter-scenario**: Adversarial environment that adapts to learned parameters. Optimal parameters become suboptimal as adversary counters. The bandit converges, then the target moves. Detection: sudden performance drop after stable period. Mitigation: periodic exploration and randomization.

### Judgment Horizon Classification

**Validity Domain**:

{% term(url="#def-91", def="Boundary past which decisions need human authority") %}Definition 91{% end %}'s boundary between automatable and human-reserved decisions is reliable only when irreversibility is assessable, relevant precedent exists, and human operators can actually be reached when required.

{% katex(block=true) %}
\mathcal{D}_{\text{judgment}} = \{S \mid D_1 \land D_2 \land D_3\}
{% end %}

where:
- \\(D_1\\): Decision irreversibility is assessable
- \\(D_2\\): Decision precedent exists in training data
- \\(D_3\\): Human operators are reachable when required

**Failure Envelope**: Each row corresponds to one of the three domain conditions \\(D_1\\) to \\(D_3\\) failing. Operator unreachability (\\(D_3\\)) is the failure mode most likely to arise in exactly the contested partition scenarios this framework targets.

| Assumption Violation | Failure Mode | Detection | Mitigation |
| :--- | :--- | :--- | :--- |
| Irreversibility unknown | Decision classified incorrectly | Post-hoc discovery of consequences | Conservative default |
| No precedent | Classifier extrapolates poorly | Decision outside training distribution | Defer novel decisions |
| Operators unreachable | Deferred decision cannot execute | Queue depth increases | Escalation timeout and emergency authority |

**Uncertainty bound**: Classification accuracy depends on decision similarity to training data. For novel decisions, expect accuracy degradation. Calibrate thresholds conservatively for high-stakes decisions.

### Summary: Claim-Assumption-Failure Table

The table below consolidates the validity boundaries of the four core mechanisms in this article, mapping each claim to the assumptions it depends on, the conditions under which it holds, and the conditions under which it breaks.

| Claim | Key Assumptions | Valid When | Fails When |
| :--- | :--- | :--- | :--- |
| \\(\mathbb{A} > 0\\) indicates improvement | Measurable \\(P\\), quantifiable \\(\sigma\\), unbiased sampling | Controlled measurement | Survivorship bias, unmeasurable |
| Rare failures carry information | Observable, diagnosable, extractable | Good logging infrastructure | Silent/catastrophic failures |
| Bandits converge to optimal | Stationary, discrete, observable rewards | Stable environment | Adversarial adaptation |
| Judgment horizon protects high-stakes | Irreversibility known, precedent exists | Well-characterized decisions | Novel scenarios |

> **Cognitive Map**: The model scope section is a deployment-readiness checklist for this post. Anti-fragility measurement requires that stress events are correctly detected and attributed. UCB is valid only in stationary, non-adversarial environments. SOE bounds require a correct dynamics model. EXP3 provides near-minimax guarantees only against oblivious adversaries. The summary table maps each claim to its validity condition, observable failure signal, and mitigation, and should be consulted before deploying any mechanism outside its design environment.

---

## Irreducible Trade-offs

> Anti-fragile systems must simultaneously learn fast, remain stable, explore broadly, and defend against adversarial rewards. These objectives are mutually constraining: progress on any one comes at the cost of another.
> Name the four fundamental trade-offs: learning rate vs. stability, stress exposure vs. system safety, automation speed vs. decision quality, and exploration breadth vs. exploitation depth. Provide multi-objective formulations and Pareto characterizations for each. The architect's role is selecting a defensible point on each front.
> These tensions are irreducible, because full optimization of one objective degrades another. The cost surface decomposition shows the total anti-fragility cost as a function of the anti-fragility investment level.

No design eliminates these tensions. The architect selects a point on each Pareto front.

### Trade-off 1: Learning Rate vs. Stability

**Multi-objective formulation**:

The three objectives below (adaptation speed, noise immunity, and non-stationarity tracking) are jointly maximized over learning rate \\(\eta\\), but no single \\(\eta\\) achieves all three simultaneously.

{% katex(block=true) %}
\max_{\eta} \left( U_{\text{learning}}(\eta), U_{\text{stability}}(\eta), U_{\text{tracking}}(\eta) \right)
{% end %}

where \\(\eta\\) is learning rate.

**Pareto front**: The three rows sample the trade-off space, and each row shows how the three performance dimensions move together as \\(\eta\\) increases, and together they confirm that no single value simultaneously achieves fast learning, low noise sensitivity, and strong tracking.

| Learning Rate \\(\eta\\) | Learning Speed | Noise Sensitivity | Tracking Ability |
| :--- | :---: | :---: | :---: |
| 0.01 | Slow | Low | Poor |
| 0.1 | Medium | Medium | Medium |
| 0.5 | Fast | High | Good |

High \\(\eta\\) tracks changes quickly but amplifies noise. Low \\(\eta\\) is stable but fails to track non-stationarity. No single \\(\eta\\) optimizes all dimensions.

### Trade-off 2: Stress Exposure vs. System Safety

**Multi-objective formulation**:

Increasing induced stress \\(\sigma\\) raises information gain {% katex() %}I(\text{failure}; \sigma){% end %} but also raises catastrophe probability. The two objectives conflict and no single \\(\sigma\\) maximizes both.

{% katex(block=true) %}
\max_{\sigma} \left( I(\text{failure}; \sigma), -P(\text{catastrophe} | \sigma) \right)
{% end %}

where \\(\sigma\\) is induced stress level.

**Pareto front** (chaos engineering): The four rows show how information gain and catastrophe risk both increase with \\(\sigma\\), with net value peaking around \\(\sigma = 0.3\\) to \\(0.5\\) before catastrophe risk erodes the gain. Net value is information gain minus 10 times catastrophe risk, an exchange rate of 10 bits per unit of risk.

<div class="illustrative">

| Stress Level \\(\sigma\\) | Information Gain | Catastrophe Risk | Net Value |
| :--- | ---: | ---: | ---: |
| 0.1 | 0.3 bits | 0.001 | +0.29 |
| 0.3 | 0.8 bits | 0.01 | +0.70 |
| 0.5 | 1.2 bits | 0.05 | +0.70 |
| 0.8 | 1.8 bits | 0.15 | +0.30 |

</div>

Higher stress yields more information but risks catastrophic failure. Optimal stress balances information gain against system risk. Diminishing returns beyond {% katex() %}\sigma \approx 0.5{% end %}.

### Trade-off 3: Automation Speed vs. Decision Quality

**Multi-objective formulation**:

The binary choice \\(d\\) (automate or defer to human) drives three objectives that cannot all be maximized: speed favors automation, and quality and accountability favor human judgment for consequential decisions.

{% katex(block=true) %}
\max_{d \in \{0,1\}} \left( U_{\text{speed}}(d), U_{\text{quality}}(d), U_{\text{accountability}}(d) \right)
{% end %}

where \\(d=1\\) is automated, \\(d=0\\) is human-deferred.

**Pareto front**: The four decision types span the reversibility-novelty space. As irreversibility and novelty increase together, the human benefit grows and the optimal choice shifts from automation to human authority.

| Decision Type | Automation Benefit | Human Benefit | Optimal Choice |
| :--- | :--- | :--- | :--- |
| Reversible, precedented | Speed | None | Automate |
| Reversible, novel | Speed | Quality | Context-dependent |
| Irreversible, precedented | Speed | Accountability | Human |
| Irreversible, novel | Speed | Quality + Accountability | Human |

No choice achieves speed, quality and accountability together for irreversible novel decisions. The {% term(url="#def-91", def="Boundary past which decisions need human authority") %}judgment horizon{% end %} formalizes this boundary.

### Trade-off 4: Exploration Breadth vs. Exploitation Depth

**Multi-objective formulation**:

The {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %} exploration coefficient \\(c\\) controls the balance: larger \\(c\\) increases breadth (more exploration of uncertain arms) at the cost of depth (less exploitation of the known-best arm).

{% katex(block=true) %}
\max_{c} \left( U_{\text{breadth}}(c), U_{\text{depth}}(c) \right)
{% end %}

where \\(c\\) is exploration parameter in {% term(url="#term-ucb", def="Optimistic bandit for stationary rewards") %}UCB{% end %}/{% term(url="#term-thompson", def="Bayesian bandit that samples from Beta posteriors") %}Thompson Sampling{% end %}.

**Regret decomposition**:

Total regret decomposes into two additive components: the cost incurred by trying suboptimal arms during exploration, and the cost incurred by not identifying the true optimum fast enough during exploitation.

{% katex(block=true) %}
\text{Regret}(T) = \underbrace{R_{\text{exploration}}(c)}_{\text{cost of trying suboptimal}} + \underbrace{R_{\text{exploitation}}(c)}_{\text{cost of missing optimal}}
{% end %}

The three rows below sample {% katex() %}c \in \{0.5, 1.0, 2.0\}{% end %} and show how the two regret components trade off, with \\(c = 1.0\\) achieving the minimum total at 8.7.

<div class="illustrative">

| \\(c\\) | Exploration Regret | Exploitation Regret | Total Regret |
| :--- | ---: | ---: | ---: |
| 0.5 | Low | High | 12.4 |
| 1.0 | Medium | Medium | 8.7 |
| 2.0 | High | Low | 11.2 |

</div>

Optimal \\(c \approx 1.0\\) minimizes total regret, but cannot eliminate both components.

### Cost Surface: Anti-Fragility Investment

The net cost of an {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} investment level \\(I\\) is the sum of three cost components (infrastructure, stress testing, and learning overhead) minus the value of the performance improvement the investment produces.

{% katex(block=true) %}
C_{\text{anti-fragile}}(I) = C_{\text{infrastructure}}(I) + C_{\text{stress}}(I) + C_{\text{learning}}(I) - V_{\text{improvement}}(I)
{% end %}

where \\(I\\) is investment level.

**Investment returns**: The table shows the three cost components and the improvement value for each investment tier as a percentage of total system budget. Net is improvement value minus total costs.

<div class="illustrative">

| Investment Level | Infrastructure | Stress Testing | Learning | Improvement Value | Net |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Minimal | 2% | 1% | 1% | 5% | +1% |
| Moderate | 5% | 3% | 3% | 15% | +4% |
| Comprehensive | 10% | 5% | 5% | 22% | +2% |

</div>

Diminishing returns: comprehensive investment yields only 2% net improvement vs. 4% for moderate.

### Resource Shadow Prices

The shadow price \\(\zeta\\) for each resource is the marginal value of one additional unit. It indicates where additional investment would deliver the highest return in system {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %}.

<div class="illustrative">

| Resource | Shadow Price \\(\zeta\\) (c.u.) | Interpretation |
| :--- | ---: | :--- |
| Learning compute | 0.12/update | Value of faster adaptation |
| Stress budget | 3.00/experiment | Value of failure information |
| Human attention | 50.00/decision | Cost of deferred automation |
| Recovery margin | 2.00/%-capacity | Value of stress buffer |

</div>

*(Shadow prices in normalized cost units (c.u.) are illustrative relative values whose ratios convey anti-fragility resource scarcity ordering. Learning compute (0.12 c.u./update) is the reference unit. Calibrate to platform-specific costs.)*

### Irreducible Trade-off Summary

Each trade-off identified in this section represents a Pareto front that no design can eliminate. The table below names the conflicting objectives and the situation in which no single design point achieves both.

| Trade-off | Objectives in Tension | Cannot Simultaneously Achieve |
| :--- | :--- | :--- |
| Learning-Stability | Fast adaptation vs. noise immunity | Both in noisy environments |
| Stress-Safety | Maximum information vs. zero catastrophe risk | Both with induced stress |
| Speed-Quality | Fast decisions vs. optimal decisions | Both for novel irreversible |
| Explore-Exploit | Breadth vs. depth | Zero regret on both |

> **Cognitive Map**: The irreducible trade-offs section identifies the four Pareto fronts that bound anti-fragile system design. Learning rate vs. stability is resolved by the SOE and Lyapunov constraints, which bound the learning rate to what the dynamics can absorb. Exploration vs. exploitation is resolved algorithmically (UCB, EXP3, Thompson Sampling), and the algorithm choice determines the Pareto point. Stress exposure vs. safety is resolved by holding induced stress where information gain still outweighs catastrophe risk, near the net-value peak. Automation speed vs. decision quality is resolved by the Judgment Horizon: formal threshold conditions determine which decisions require human authority.

---

## Closing: What Anti-Fragile Decision-Making Establishes

> Five separate articles have developed five separate capability layers. The question is what they establish *together*, and what the aggregate coefficient {% katex() %}\bar{\mathbb{A}}{% end %} measures about cumulative improvement over a deployment.
> The deployment-wide coefficient {% katex() %}\bar{\mathbb{A}} = \sum_i \Delta P_i / \sum_i \sigma_i{% end %} measures average improvement per unit stress across all events. A positive {% katex() %}\bar{\mathbb{A}}{% end %} after 30 days confirms that the system as a whole learned from adversity.
> The five capabilities (connectivity regime modeling, self-measurement, self-healing, fleet coherence, anti-fragile improvement) were developed against the constraints they individually resolve. Deploying all five raises a meta-question: in what sequence should they be built, and how do you know when each is sufficiently solved to advance? This post leaves that question open.

Five articles developed the complete autonomic architecture: self-measurement, self-healing, self-coherence, and self-improvement. {% term(url="#scenario-failstream", def="Fault-injection platform for a streaming service") %}FAILSTREAM{% end %} converts deliberate stress to MTTR reduction, and {% term(url="#scenario-adaptshop", def="E-commerce platform tuned by bandits") %}ADAPTSHOP{% end %}'s bandits achieve near-optimal performance.

The opening {% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} swarm is now {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %}. Perfection is unachievable, and the swarm got there because its architecture made it capable of improving itself. The swarm at day 30 is better than the swarm at day 1, and the swarm at day 60 will be better still.

{% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Anti-fragility{% end %} cannot be added at the end, because it compounds from every architectural decision made earlier. Four layers build on each other. The {% term(url="@/blog/2026-01-22/index.md#def-24", def="Random pairwise exchange of health state") %}gossip{% end %} protocol produces calibrated anomaly scores, the {% term(url="@/blog/2026-01-29/index.md#term-mape-k", def="Monitor, Analyze, Plan and Execute loop over a shared Knowledge base") %}MAPE-K{% end %} loop executes healing under uncertainty, the {% term(url="@/blog/2026-02-05/index.md#def-58", def="Replicated data type that merges without coordination") %}CRDT{% end %} reconciliation turns partition into information gain, and the bandit algorithms convert stress exposure into parameter improvement. Each layer makes the next possible. Together they produce a system that learns from adversity.

### Deployment-Wide Anti-Fragility

The aggregate coefficient across multiple stress events provides a deployment-wide measure of cumulative improvement:

{% katex(block=true) %}
\bar{\mathbb{A}} = \frac{\sum_i \Delta P_i}{\sum_i \sigma_i}
{% end %}

> {% katex() %}\bar{\mathbb{A}}{% end %} is the slope of the performance-vs-cumulative-stress line. Each stress event \\(i\\) has a ratio {% katex() %}\Delta P_i / \sigma_i{% end %}, the improvement it produced per unit of stress it imposed, and {% katex() %}\bar{\mathbb{A}}{% end %} is the average of these ratios weighted by each event's share of total stress. A positive {% katex() %}\bar{\mathbb{A}}{% end %} means the line slopes upward: more total stress produced more total improvement. For RAVEN, {% katex() %}\bar{\mathbb{A}} > 0{% end %} after 30 days means the stress of partitions, jamming events, and hardware failures left the swarm *permanently better calibrated* than it was before any of them occurred.

{% term(url="@/blog/2026-01-15/index.md#scenario-raven", def="47-drone swarm that loses backhaul") %}RAVEN{% end %} after 30 days of operation: jamming-detection accuracy rose from 0% to 89% (in simulation) after the jamming episode (Week 2), partition recovery dropped from 340s to 67s, and false positive rate fell from 12% to 3%. Each stress event contributed positively to {% katex() %}\bar{\mathbb{A}}{% end %}. The deployment-wide coefficient was positive, which indicates cumulative {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragility{% end %} beyond isolated recovery.

Five capabilities now exist: contested-connectivity regime modeling, self-measurement, self-healing, fleet coherence, and {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}anti-fragile{% end %} self-improvement. The build order raised at the head of this section, and the test for when each capability is solved well enough to advance, remain open at the end of this post.

When any {% term(url="#def-91", def="Boundary past which decisions need human authority") %}Judgment Horizon{% end %} condition ({% term(url="#def-91", def="Boundary past which decisions need human authority") %}Definition 91{% end %}: irreversibility \\(I\\), precedent impact \\(P\\), model uncertainty \\(U\\), or ethical weight \\(E\\)) crosses its threshold, the system has crossed the handover boundary. Local autonomy must fully substitute for missing central authority. Detecting that boundary formally, and sequencing the transition across it, remain open problems.

---

## Related Work

**Multi-armed bandits and online learning.** The multi-armed bandit formulation used throughout this article rests on two foundational results. Auer, Cesa-Bianchi, and Fischer {{ cite(ref="5", title="Auer et al. (2002). Finite-Time Analysis of the Multiarmed Bandit Problem") }} established the UCB1 algorithm and its instance-dependent \\(O(\ln T / \Delta_k)\\) regret bound for stochastic environments. Auer, Cesa-Bianchi, Freund, and Schapire {{ cite(ref="7", title="Auer et al. (2002). The Nonstochastic Multiarmed Bandit Problem") }} proved the EXP3 regret bound {% katex() %}O(\sqrt{TK \ln K}){% end %} against oblivious adversaries, the guarantee underlying {% term(url="#def-81", def="EXP3 variant with capped reward estimates") %}Definition 81{% end %}'s EXP3-IX variant. Bubeck and Cesa-Bianchi {{ cite(ref="9", title="Bubeck & Cesa-Bianchi (2012). Regret Analysis of Stochastic and Nonstochastic MAB") }} provide the comprehensive survey connecting stochastic and adversarial settings that motivates the algorithm-selection framework in the deployment decision rule. The adversarial online learning perspective is developed by Cesa-Bianchi and Lugosi {{ cite(ref="10", title="Cesa-Bianchi & Lugosi (2006). Prediction, Learning, and Games") }}, whose framework of prediction with expert advice covers EXP3. The action-correlation CUSUM of {% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %} comes from the separate change-detection literature below.

**Anti-fragility and resilience.** Taleb {{ cite(ref="4", title="Taleb (2012). Antifragile: Things That Gain From Disorder") }} introduced anti-fragility and characterized it as a convex response to stressors. The formalization in {% term(url="#def-79", def="Gaining from stress, beyond recovery") %}Definition 79{% end %} translates this concept into a testable mathematical property. The resilience complement to anti-fragility is grounded in Avizienis, Laprie, Randell, and Landwehr {{ cite(ref="2", title="Avizienis et al. (2004). Dependable and Secure Computing Taxonomy") }}, whose taxonomy of dependability properties (reliability, availability, safety, maintainability) provides the baseline that anti-fragility exceeds. The change-detection mechanisms in {% term(url="#def-84", def="CUSUM pair that flags shifts tied to defender actions") %}Definition 84{% end %} build on Page's CUSUM {{ cite(ref="13", title="Page (1954). Continuous Inspection Schemes") }} and the comprehensive treatment by Basseville and Nikiforov {{ cite(ref="17", title="Basseville & Nikiforov (1993). Detection of Abrupt Changes") }}, whose sequential detection theory provides the detection delay bounds in {% term(url="#prop-62", def="CUSUM detection delay bound") %}Proposition 19{% end %}.

**Distributed and edge AI.** The edge computing deployment context is established by Satyanarayanan {{ cite(ref="3", title="Satyanarayanan (2017). The Emergence of Edge Computing") }}, whose characterization of edge system constraints (bandwidth asymmetry, intermittent connectivity, compute-constrained nodes) defines the operating envelope that makes standard cloud-centric learning inapplicable. The warm-start prior mechanism ({% term(url="#def-82", def="Bandit weights seeded from offline simulation") %}Definition 82{% end %}) borrows an idea from federated learning. McMahan et al. {{ cite(ref="12", title="McMahan et al. (2017). Communication-Efficient Learning of Deep Networks") }} show that federated averaging works when clients start from a shared initialization, and the warm start likewise gives every node a common starting point, here an offline-simulation prior injected at initialization. The Bayesian parameter update patterns (Pattern L2) are grounded in Gelman et al. {{ cite(ref="16", title="Gelman et al. (2003). Bayesian Data Analysis") }}, whose treatment of conjugate priors and posterior concentration provides the convergence rate {% katex() %}\text{Var}(\theta | D_n) \approx \sigma^2/n{% end %} cited in the model-update section.

**Swarm coordination and autonomic decision-making.** Fleet-wide policy propagation via gossip (the ESS implication in the game-theoretic extension) connects to the swarm intelligence framework of Bonabeau, Dorigo, and Theraulaz {{ cite(ref="6", title="Bonabeau et al. (1999). Swarm Intelligence") }}, whose stigmergic and direct communication models establish how locally-adaptive agents achieve collective optimization without centralized coordination. The autonomic computing MAPE-K loop ({% term(url="@/blog/2026-01-29/index.md#def-36", def="The MAPE-K cycle that monitors state, plans and executes healing, and updates its knowledge base") %}Definition 36{% end %}, extended throughout this article) follows the vision of Kephart and Chess {{ cite(ref="1", title="Kephart & Chess (2003). The Vision of Autonomic Computing") }}, who identified self-configuration, self-healing, self-optimization, and self-protection as the four properties of autonomic systems, which map loosely onto the capability layers this series constructs formally.

---

## References

<span id="ref-1"></span>
[1] Kephart, J.O., Chess, D.M. (2003). "The Vision of Autonomic Computing." *IEEE Computer*, 36(1), 41–50. [[doi]](https://doi.org/10.1109/MC.2003.1160055)

<span id="ref-2"></span>
[2] Avizienis, A., Laprie, J.-C., Randell, B., Landwehr, C. (2004). "Basic Concepts and Taxonomy of Dependable and Secure Computing." *IEEE Transactions on Dependable and Secure Computing*, 1(1), 11–33. [[doi]](https://doi.org/10.1109/TDSC.2004.2)

<span id="ref-3"></span>
[3] Satyanarayanan, M. (2017). "The Emergence of Edge Computing." *IEEE Computer*, 50(1), 30–39. [[doi]](https://doi.org/10.1109/MC.2017.9)

<span id="ref-4"></span>
[4] Taleb, N.N. (2012). *Antifragile: Things That Gain From Disorder*. Random House.

<span id="ref-5"></span>
[5] Auer, P., Cesa-Bianchi, N., Fischer, P. (2002). "Finite-Time Analysis of the Multiarmed Bandit Problem." *Machine Learning*, 47(2–3), 235–256. [[doi]](https://doi.org/10.1023/A:1013689704352)

<span id="ref-6"></span>
[6] Bonabeau, E., Dorigo, M., Theraulaz, G. (1999). *Swarm Intelligence: From Natural to Artificial Systems*. Oxford University Press. [[oup]](https://global.oup.com/academic/product/swarm-intelligence-9780195131598)

<span id="ref-7"></span>
[7] Auer, P., Cesa-Bianchi, N., Freund, Y., Schapire, R.E. (2002). "The Nonstochastic Multiarmed Bandit Problem." *SIAM Journal on Computing*, 32(1), 48–77. [[doi]](https://doi.org/10.1137/S0097539701398375)

<span id="ref-8"></span>
[8] Neu, G. (2015). "Explore No More: Improved High-Probability Regret Bounds for Non-Stochastic Bandits." *Advances in Neural Information Processing Systems (NeurIPS)*, 28. [[url]](https://papers.nips.cc/paper/2015/hash/82161242827b703e6acf9c726942a1e4-Abstract.html)

<span id="ref-9"></span>
[9] Bubeck, S., Cesa-Bianchi, N. (2012). "Regret Analysis of Stochastic and Nonstochastic Multi-Armed Bandit Problems." *Foundations and Trends in Machine Learning*, 5(1), 1–122. [[doi]](https://doi.org/10.1561/2200000024)

<span id="ref-10"></span>
[10] Cesa-Bianchi, N., Lugosi, G. (2006). *Prediction, Learning, and Games*. Cambridge University Press. [[doi]](https://doi.org/10.1017/CBO9780511546921)

<span id="ref-11"></span>
[11] Lattimore, T., Szepesvári, C. (2020). *Bandit Algorithms*. Cambridge University Press. [[web]](https://tor-lattimore.com/downloads/book/book.pdf)

<span id="ref-12"></span>
[12] McMahan, H.B., Moore, E., Ramage, D., Hampson, S., Arcas, B.A.Y. (2017). "Communication-Efficient Learning of Deep Networks from Decentralized Data." *Proc. AISTATS*, 1273–1282. [[mlr]](https://proceedings.mlr.press/v54/mcmahan17a.html)

<span id="ref-13"></span>
[13] Page, E.S. (1954). "Continuous Inspection Schemes." *Biometrika*, 41(1/2), 100–115. [[doi]](https://doi.org/10.1093/biomet/41.1-2.100)

<span id="ref-14"></span>
[14] Thompson, W.R. (1933). "On the Likelihood That One Unknown Probability Exceeds Another in View of the Evidence of Two Samples." *Biometrika*, 25(3/4), 285–294. [[doi]](https://doi.org/10.1093/biomet/25.3-4.285)

<span id="ref-15"></span>
[15] Joulani, P., György, A., Szepesvári, C. (2013). "Online Learning under Delayed Feedback." *Proc. ICML*, 1453–1461. [[mlr]](https://proceedings.mlr.press/v28/joulani13.html)

<span id="ref-16"></span>
[16] Gelman, A., Carlin, J.B., Stern, H.S., Rubin, D.B. (2003). *Bayesian Data Analysis*, 2nd ed. Chapman & Hall/CRC. [[web]](https://www.stat.columbia.edu/~gelman/book/)

<span id="ref-17"></span>
[17] Basseville, M., Nikiforov, I.V. (1993). *Detection of Abrupt Changes: Theory and Application*. Prentice Hall. [[pdf]](https://www.irisa.fr/sisthem/kniga/)
