+++
authors = ["Yuriy Polyulya"]
title = "Building What Six Posts Only Proved"
description = "A proof says a mechanism is correct. Who owns it, what it costs and what to build first are left for whoever is on call. This post turns the series into a build: an engineering answer and a runbook entry for each problem, and the order that keeps them from working against each other. Then it takes on the choice underneath them all, deciding locally on a stale view, compares it with real schedulers such as Borg and Sparrow, and states when a central one wins."
date = 2026-08-23
updated = 2026-12-22
slug = "asymptotically-ruined-part7-building-the-proof"
draft = false

[taxonomies]
tags = ["distributed-systems", "capacity-planning", "trade-offs"]
series = ["no-safe-number"]

[extra]
toc = false
series_order = 7
series_title = "Asymptotically Ruined: Capacity Planning Beyond the Light-Tailed Assumption"
series_description = """<div class="series-lede">The paradox this series follows: the simplest answer capacity planning offers, one safe number computed from a fitted demand distribution, is the answer heavy-tailed demand breaks.</div>Capacity planning under heavy-tailed demand differs in structure from planning under light-tailed demand, and this series proves exactly where that difference breaks a standard capacity number. It then builds what survives it, and asks what that machinery itself costs to run before recommending any of it."""
+++

## Six Posts Aren't a Design

Every post so far proved something and then, correctly, stopped: a Definition, a Proposition, and a Model Scope section naming exactly where the proof stops applying. That discipline makes the results trustworthy. By itself, though, it gives a team nothing to hand an engineer with the words "build this." A proof says a mechanism is correct under stated conditions. It leaves open which component owns the check, what it reads, what it costs to run, and in what order to build six of them when a real system needs more than one at once.

This post is the other half: six real problems, proved across six posts, each with a real engineering answer below it. No checkbox marks a best option, because the best one depends on what a specific team already has. What follows is what gets built, where it sits, what it costs and what it costs to get wrong, so the choice is a real engineering tradeoff.

Read the wrong way, this post could look like a retreat from everything the rest of this series proved, as if those posts were a warm-up and the "real" content was always going to be a checklist. The relationship runs the other way. The impossibility result of Proposition A in [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md#prop-a) is why the first entry below has only three real responses, with no open-ended search for a cleverer one. The square-root-staffing result behind fleet pooling in [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md#prop-6) is why the fleet-pooling entry can state a specific saving where a vague "pooling probably helps" would otherwise sit. Every engineering answer in this post is as narrow, and as trustworthy, as the proof underneath it. This post spends that trust and leaves the proofs to carry it.

## Blood Oath's Impossibility

Proposition A proved that no admission algorithm can save a workload with all three Blood Oath properties at once. No cleverer algorithm will open that door. There are exactly three ways to respond: accept it and pay for the accommodation, or remove one of the two properties that can be removed, the locality lock or immortality.

**Accept it: provision the buffer.** The cheapest real answer, in engineering terms, is the margin of Definition 2a in [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md#def-2a), enforced where admission happens. It is an atomic counter with a reserved floor: {% katex() %}H_{\min}{% end %} slots held back from ordinary admission and checked at intake before a task is accepted. This is small, with one counter, one comparison, no new service and no failure mode beyond those the admission path already has. What it costs is the margin itself, permanently, far more than engineering time. The figure from [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) for this series' specimen, {% katex() %}9.7\%{% end %} of decode memory, stays the same as the system matures. It is the cost of the door staying closed, paid every hour the system runs.

**Remove the locality-lock property: add checkpointing.** The population of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) escapes Blood Oath by making state relocatable at a real, finite cost, where Blood Oath's relocation was architecturally prohibitive. Engineering this is a real build, well beyond a config flag. It needs a state-serialization path, with vLLM's PagedAttention swap-to-host mechanism as the reference implementation already cited in [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md). It needs a relocation API between nodes that can move a task's accumulated KV cache and resume it correctly. And it needs the crossover check of Proposition 3 in [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md#prop-5) running as a periodic background scan, comparing each running task's {% katex() %}c_{\text{opp}} + \tfrac{d}{dt}C_{\text{evict}}(S(t)){% end %} against {% katex() %}h(t)\cdot C_{\text{evict}}(S(t)){% end %}. None of that is exotic, and serving engines already ship pieces of it. Still, "the infrastructure exists elsewhere" and "this specific system has tested a real eviction-and-resume cycle" are different claims. The closing checklist of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) says exactly that: treat every number as conditional on infrastructure that has actually been tested.

**Remove the immortality property: bare preemption, with no state transfer.** This is the cheapest escape of the three, when it is available at all. It needs a kill signal and a retry queue, with no serialization and no relocation API, and nothing to test beyond whether the retry produces the same result. It only works when the caller truly tolerates a full restart: a batch job, an idempotent request, something with no human waiting on a specific in-flight computation. Most of this series' specimen, a reasoning trace a user is actively waiting on, fails that test by construction. That is why [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md) built Blood Oath around a workload where this option is unavailable.

**What each of the three looks like in a real admission path, concretely enough to estimate.** The buffer is a single guarded decrement on the counter that already tracks occupancy. A single engineer ships and reviews that kind of change in an afternoon, and the only real risk is an off-by-one in the reserved-floor comparison. Checkpointing is a different scope of project. It needs a serialization format for accumulated state and a transport that moves it between nodes fast enough for Proposition 3's crossover math to hold. It needs a resumption path whose output is indistinguishable from an uninterrupted run, and a test suite proving that path works under real failure conditions as well as the happy path. Bare preemption sits between the two. A kill signal and a retry queue are each simple. Wiring them correctly into whatever upstream system waits on the result, so a killed task's caller gets a clean retry signal and never a silent hang, is where the engineering time goes.

**The decision, stated as an engineering one.** If a caller can tolerate a restart, bare preemption is almost always the right first build, because it is cheap and everything else costs more to build for a smaller marginal gain. If it can't, the choice is between the buffer's permanent tax and checkpointing's one-time engineering cost, which is real and real to test. Make that choice by comparing the buffer's ongoing cost, computable today from Definition 2a's numbers, against a real estimate of the checkpointing build's engineering time. This series never had the inputs to supply that estimate, and a real team does.

| Response | Engineering lift | Ongoing cost | Use when |
| :--- | :--- | :--- | :--- |
| Accept (provision the buffer) | One counter, one comparison, ships in an afternoon | Permanent: {% katex() %}9.7\%{% end %} of decode memory, every hour, forever | Caller can't tolerate a restart *and* checkpointing isn't worth building yet |
| Remove locality lock: checkpoint | Serialization format, relocation API, tested resume path: a real project | Per relocation only, set by the {% katex() %}C_{\text{evict}}(S){% end %} of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md), with no standing cost | State is genuinely relocatable and the buffer's tax exceeds the build cost |
| Remove immortality: bare preemption | Kill signal + retry queue, simple pieces with real integration work | Near zero once wired correctly | Caller genuinely tolerates a full restart |

*Engineering lift, ongoing cost, and applicability of the three real responses to Blood Oath's closed door.*

{% mermaid() %}
graph TD
    A["Task admitted"] --> B{"Tolerates<br/>restart?"}
    B -->|"Yes"| C["Bare preemption<br/>(SIGTERM → SIGKILL)"]
    B -->|"No"| D{"State<br/>relocatable?"}
    D -->|"Yes"| E["Checkpoint<br/>and resume"]
    D -->|"No"| F["Accept buffer<br/>(permanent tax)"]

    style A fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style B fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style C fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style D fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style E fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style F fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}
*Decision tree for which of the three responses applies to a given task, by restart tolerance and state relocatability.*

**Real-world precedent for each of the three responses, so none of them is invented from scratch.** Bare preemption's kill-then-retry shape is how Google's Borg cluster manager preempts lower-priority work. A SIGTERM notice comes before the SIGKILL, giving the victim task a chance to exit cleanly before it is cut off {{ cite(ref="1", title="Verma, A., Pedrosa, L., Korupolu, M., Oppenheimer, D., Tune, E. & Wilkes, J. (2015). Large-Scale Cluster Management at Google with Borg") }}. The Kubernetes eviction API follows the same pattern: graceful termination within a configured grace period, then a forced kill once that period expires {{ cite(ref="2", title="The Kubernetes Authors. Disruptions, Kubernetes Documentation") }}. Checkpointing has a real, general-purpose foundation, so no team starts from a blank serialization format. CRIU (Checkpoint/Restore In Userspace) already freezes Linux container processes to disk and resumes them, capturing memory, open files and process state as a portable image {{ cite(ref="3", title="CRIU Project. Checkpoint/Restore In Userspace") }}. Native, production-grade checkpoint and restore at the cluster-scheduling layer is still an emerging capability as of this writing, and no mature, drop-in option exists. That maturity gap is why the closing checklist of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) treats every checkpointing number as conditional on infrastructure that has actually been tested, beyond merely existing somewhere in the ecosystem.

## Sedimentation With No Physical Signal

The Physical Redline of Definition 2 in [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md#def-2) answers a specific engineering failure that [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md) demonstrated with real numbers. Circuit breakers, rate limiters and retry budgets each fail this workload for a structural reason, so re-tuning any of them leaves the failure in place. Circuit breakers detect degradation but can't free a slot. Rate limiters can't tell the rare expensive request from the common cheap one, so holding the line against a 10x heavy-task surge means rejecting 90% of all traffic, most of it harmless. Retry budgets watch for a failure event that cannot occur in a workload that never fails and only runs long. All three were well configured and still the wrong category of tool, and no amount of tuning closes that gap.

| Mechanism | What it watches | Can it free a slot? | Why it fails here |
| :--- | :--- | :--- | :--- |
| Circuit breaker | Error rate | No | Detects degradation, and has no lever on a task that is running long without failing |
| Rate limiter | Arrival volume | No | Can't tell the rare heavy request from the common cheap one, so it holds the line by rejecting mostly harmless traffic |
| Retry budget | Failed attempts | No | Watches for a failure event a non-preemptible, never-erroring workload structurally can't produce |
| Client-side adaptive throttling | Local accept/reject ratio | No | Reacts to a backend's rejection after the fact. Closer than error rate, and still a proxy one step removed from the requester's remaining headroom |
| Physical Redline | Real headroom and its derivative | N/A: reprioritizes without evicting | Watches the physical quantity at risk directly, with no proxy |

*Why circuit breakers, rate limiters, retry budgets and client-side throttling all fail to free a slot, and what the Physical Redline watches.*

{% mermaid() %}
graph LR
    A["Raw headroom"] --> B["EWMA smooth:<br/>H-hat(t)"]
    B --> C{"Below H_min,<br/>or trending there?"}
    C -->|"No"| A
    C -->|"Yes"| D["Demote<br/>(reprioritize only)"]

    style A fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style B fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style C fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style D fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}
*The Physical Redline's control loop: smooth raw headroom, check it against the margin and its trend, demote on breach.*

**The build.** It has three pieces, listed by how much they cost to get working. The first is a telemetry read of real headroom, which usually already exists, since something already tracks free memory or slot count. The second is an EWMA smoother, {% katex() %}\hat{H}(t) = \eta H_{\text{raw}}(t) + (1-\eta)\hat{H}(t-1){% end %}, one multiply and one add per observation, and [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) already established that this arithmetic is negligible. The third is a demotion hook that writes into whatever priority or resource-accounting field the scheduler already reads. The hook, more than the arithmetic, is the part to take seriously as an integration cost. It has to reach into the scheduler's admission and priority logic without gaining standing privilege to touch tasks it doesn't own, the scoping constraint [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md) named as a design requirement. The telemetry read has a build requirement from the same post, and this runbook keeps it. The control loop's tick rate for {% katex() %}H(t){% end %} and {% katex() %}\dot{H}(t){% end %} has to be bound to the metrics exporter's scrape interval, independent of whatever the loop's clock happens to run at. A loop ticking faster than its telemetry source refreshes reproduces the GC-pause-style flapping {% katex() %}\eta{% end %} exists to prevent, from a different cause {% katex() %}\eta{% end %} can't fix. Check the real exporter's scrape interval before deploying any {% katex() %}\eta{% end %} this series recommends. Then either cap the loop's tick rate to match it, or have the loop skip the derivative update on ticks that see no fresh sample.

That fix covers a stale or duplicate sample. Jitter in an otherwise fresh sample needs a separate fix, and a real exporter has both. A scrape nominally every 15s that lands at 14.8s, then 15.2s, produces two new samples, so the skip-on-no-fresh-sample rule never fires. Computing {% katex() %}\dot{H}(t){% end %} as {% katex() %}\Delta H{% end %} over an assumed nominal 15s, when each pair of samples spanned a slightly different interval, reproduces the sawtooth risk {% katex() %}\eta{% end %} was built to damp, from timing noise where the earlier case had a stale reading. The build has to compute the derivative from the telemetry payload's timestamp delta, {% katex() %}\dot{H}(t) \approx \Delta H / \Delta t_{\text{real}}{% end %}, with no hardcoded or assumed scrape period. It is a small addition to the stale-sample check, since the two failure modes differ and both are real on any exporter running outside a lab.

**What the demotion hook has to get right, beyond existing.** [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md) named a scoping constraint: ownership established once at admission and never re-granted on each demotion decision. It separates a small, auditable change to the scheduler's priority logic from a standing capability broad enough to touch any task on the node. A real implementation should be checked in one specific way before it ships. Can the redline's demotion path reach a task the admission path never granted it authority over? If so, the mechanism has a larger blast radius than Definition 2 was ever designed to have, whether or not {% katex() %}\eta{% end %} and the telemetry pipeline are correct.

**The one real tuning decision, and how to make it without guessing.** {% katex() %}\eta{% end %} trades false-trigger risk against detection lag. [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md) already ran the simulation a team would otherwise have to run. False-trigger probability stays at zero from {% katex() %}\eta=0.05{% end %} to {% katex() %}\eta\approx0.25{% end %}, with lag falling the whole way, then climbs sharply past that point while lag keeps falling more slowly. The engineering answer goes beyond "pick {% katex() %}\eta=0.25{% end %}." Run the same false-trigger-versus-lag simulation against your system's actual glitch duration and noise profile before trusting any specific value, since the optimality of {% katex() %}0.25{% end %} is a property of this series' specimen.

**Production systems at scale already watch something structurally close.** Netflix's concurrency-limits library and Uber's Cinnamon auto-tuner both replace a static concurrency cap with a live signal derived from TCP Vegas congestion-control logic {{ cite(ref="4", title="Netflix Technology Blog (2018). Performance Under Load") }}{{ cite(ref="5", title="Uber Engineering (2023). Cinnamon Auto-Tuner: Adaptive Concurrency in the Wild") }}. They infer queue buildup from the gap between a request's observed and minimum latency, then raise or lower the accepted concurrency continuously, in production, across a wide range of services. That is the category move Definition 2 makes: trade a fixed threshold or an error-rate proxy for a live estimate of the resource actually under contention.

| Approach | How it reads headroom |
| :--- | :--- |
| Vegas-style (Netflix, Uber) | Indirectly, from latency, since the underlying resource usually isn't observable to the caller |
| Definition 2 | Directly. This series' specimen makes the measurement available server-side |
| Google SRE client-side throttling {{ cite(ref="6", title="Beyer, B., Jones, C., Petoff, J. & Murphy, N.R. (eds.) (2016). Site Reliability Engineering: How Google Runs Production Systems") }} | Neither. It rejects locally once a client's rolling accept/reject ratio crosses a threshold |

*How three production concurrency-control approaches read headroom: directly, inferred from latency, or not at all.*

Where direct measurement isn't available, latency-gradient inference is the production-proven fallback. The SRE playbook's client-side throttling is closer to a rate limiter's arrival-side view than to either Vegas congestion inference or Definition 2's direct headroom read. It is a useful reminder that "watch some signal" and "watch the right signal" are different fixes.

## Single-Resource Blindness

Definition 4 of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md#def-4) exists because Definition 2, watching one gauge, cannot see pressure building on a resource that gauge was never wired to. [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) demonstrated it concretely. A real disaggregated fleet's memory margin sits far closer to baseline, and is lost far sooner to ordinary load growth, than a slot-based redline would ever show.

**Build it: a small control-plane sidecar, less than a scheduler.** Per-resource telemetry (GPU utilization, memory bytes, network Mbps) is normalized to a headroom fraction {% katex() %}h_r(t) = H_r(t)/C_r{% end %} per resource and compared continuously, with demotion triggered on {% katex() %}\arg\min_r h_r(t){% end %}. This is small infrastructure. It reads telemetry that mostly already exists, computes a handful of ratios and writes one signal. The engineering discipline that matters is keeping the boundary [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) drew. The sidecar borrows the dominant-share *normalization* of Dominant Resource Fairness {{ cite(ref="7", title="Ghodsi, A., Zaharia, M., Hindman, B., Konwinski, A., Shenker, S. & Stoica, I. (2011). Dominant Resource Fairness: Fair Allocation of Multiple Resource Types") }} and leaves its strategy-proofness *proof* behind. Building it as a fairness-guaranteeing allocator, when it is a monitoring comparison, is the easiest way to overclaim what it does.

**One demand this sidecar has to see, which the symbolic model never fed back into it.** The emergency-eviction transfers of the emergency eviction priority in [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md#prop-5c) consume the same network resource {% katex() %}h_{\text{I/O}}(t){% end %} is built to watch. The {% katex() %}k{% end %} concurrent relocations of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) share the relocation link and are real Mbps demand on the fabric a prefill handoff competes for. That post's contention analysis (the {% katex() %}B/k{% end %} fair-share model, the PFC-incast risk) was a self-contained calculation, never wired into this sidecar's continuous {% katex() %}h_{\text{I/O}}(t){% end %}. A production build should end that separation. Eviction traffic needs to register against the same network headroom fraction every other admission decision reads, with no parallel accounting a real deployment has to reconcile by hand. Skipping this is the easy failure mode. An eviction storm starves prefill's network headroom while {% katex() %}h_{\text{I/O}}(t){% end %} keeps reporting comfortable, because the sidecar was never told the eviction channel spends from the same budget.

**Adopt or build: real systems already do a version of this.** NVIDIA Dynamo and the vLLM Router both exist in production, solving a related but different problem: continuously choosing which worker serves a given request under a latency SLO. The finding of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) implies an engineering decision. Adopting Dynamo leaves the need for Definition 4's mechanism in place, because Dynamo is a scheduler and Definition 4 is a safety backstop underneath one, the relationship CoDel has to a full traffic-engineering stack. A team already running Dynamo still needs an answer to "what happens when Dynamo's assumptions about available headroom break." That answer is Definition 4, built alongside the adopted scheduler.

**What the strategy-proofness boundary means for a deployment decision.** The scope note of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md), that the mechanism borrows DRF's normalization and leaves its strategy-proofness proof behind, has a concrete engineering consequence. Suppose the pool serves several tenants with any incentive to avoid demotion. Definition 4 then has no defense against a tenant that games the classifier by shaping requests to stay under whatever signature it keys on. So check, before building, whether the deployment is single-tenant or cooperative multi-tenant, which is this mechanism's scope, or adversarial multi-tenant, a different problem this series never solved. Building Definition 4 for the adversarial case and trusting it as though it were built for the cooperative one is the overclaim the Model Scope of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) warned against.

**Where this gets more expensive than the mechanism alone suggests.** Chunked-prefill interleaving and elastic role reassignment (Arrow, HeteroScale) are real, deployed answers to a different problem: reclaiming idle compute and moving capacity to where load is. Both break the separable-regions assumption of Definition 4a in [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md#def-4a) on purpose, coupling resources a fixed-topology deployment would keep apart. A team adopting either needs Definition 4a's frontier re-derived against a joint cost structure before trusting Definition 4's mechanism as stated, a second engineering task in its own right.

| Option | Engineering lift | What it doesn't cover | Use when |
| :--- | :--- | :--- | :--- |
| Build the sidecar | Small: reads existing telemetry, computes ratios, writes one signal | Adversarial multi-tenant gaming of the classifier | Single-tenant or cooperative multi-tenant pool |
| Adopt Dynamo or the vLLM Router | None: already deployed for scheduling | Gives no safety backstop. It solves a different problem, and this gap still sits underneath it | Team already running one, which still needs Definition 4 alongside it |
| Neither | None | Blind to whichever resource the redline wasn't wired to, the margin erosion found in [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) | Indefensible once the gap is known |

*Build-versus-adopt-versus-skip tradeoff for closing single-resource blindness, and what each option still leaves uncovered.*

The sidecar runs the loop diagrammed above for Definition 2, generalized in exactly one place. It normalizes each resource to {% katex() %}h_r(t) = H_r(t)/C_r{% end %}, checks {% katex() %}\arg\min_r h_r(t){% end %}, and demotes on whichever resource is closest to its limit, where Definition 2 read a single raw headroom value.

## Eviction and Its Limit-Cycle Risk

Proposition 3's crossover rule and the emergency eviction priority are the mechanism this series built for the population that can afford eviction. Building it is a real, moderate engineering lift, and the size of that lift comes before any comparison with the cheap alternative.

**Build it: two components.** The first is a background job, running per task, that compares {% katex() %}c_{\text{opp}} + \tfrac{d}{dt}C_{\text{evict}}(S(t)){% end %} against {% katex() %}h(t)\cdot C_{\text{evict}}(S(t)){% end %}. The comparison is cheap. The real cost is instrumenting {% katex() %}S(t){% end %} (accumulated state size) and {% katex() %}h(t){% end %} (the hazard rate of the task's duration, which itself needs a measured {% katex() %}\alpha{% end %} and {% katex() %}x_m{% end %}) accurately enough to trust. The second is a structurally different component for the emergency channel: a priority queue keyed on descending {% katex() %}S(t){% end %}, largest accumulated state first, since fixed per-eviction overhead makes relief rate strictly increase with what is evicted. The queue is floored at the confidence crossover of Definition 1b in [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md#def-1b) and capped by the {% katex() %}T_{\text{OOM}}(t){% end %} deadline of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md). So it never hands the control loop a candidate whose transfer would land after the node fails outright. It also carries the credited-headroom projection {% katex() %}\hat{H}_{\text{mem}}(t){% end %}, which [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) built to stop the control loop from issuing redundant eviction commands before the first transfer completes. That projection is the piece most likely to be skipped under time pressure and the most load-bearing when it is. The numbers of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) show it accounting for real, multi-hundred-megabyte swings the naive version misses. A production implementation also needs the deadline check running against a real, measured {% katex() %}\delta_0{% end %}, in place of the illustrative figure that post used. The ceiling protects the node only if the number it is checked against is the control plane's real per-eviction overhead.

**What "instrumenting {% katex() %}S(t){% end %} and {% katex() %}h(t){% end %} accurately enough to trust" requires.** {% katex() %}S(t){% end %} needs a real, per-task accounting of accumulated state size, updated as generation proceeds, because an estimate computed once at admission goes stale. Proposition 3's whole crossover argument depends on {% katex() %}S(t){% end %} tracking actual elapsed accumulation. {% katex() %}h(t){% end %} needs a measured {% katex() %}\alpha{% end %} and {% katex() %}x_m{% end %}. That means the Hill-estimator groundwork of [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md), on the order of the 25 most extreme observed durations out of many more, has to exist before Proposition 3's crossover time means anything more precise than a guess borrowed from this series' illustrative numbers.

**The cheap alternative and its cost.** LRU or size-based eviction is already built into most schedulers and caching layers and is close to free to enable. What it lacks is any argument for why it is safe to run as a standing policy. The argument behind the eviction stability condition in [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md#prop-5b) says this series' heavy-tailed duration distribution structurally desynchronizes voluntary-channel completions, avoiding the mass-simultaneous-eviction resonance a cited paper proves possible. That argument fails to transfer to a rule built without reference to the duration distribution. So the tradeoff is subtler than "correct versus incorrect." It is real engineering lift with a structural safety argument short of proof, against near-zero lift with none.

**No eviction at all.** This stays a legitimate engineering answer for a team that can afford neither build yet. Accept Blood Oath's cost structure for the population that would otherwise be evicted, provision Definition 2a's buffer against it, and revisit once the buffer's ongoing cost can be compared with what building eviction would take.

**The two-tier structure above, a voluntary crossover check plus a separate emergency channel, matches how production node-pressure eviction already works.** The Kubernetes kubelet distinguishes the same two regimes {{ cite(ref="8", title="The Kubernetes Authors. Node-pressure Eviction, Kubernetes Documentation") }}. Soft eviction thresholds trigger only after a configured grace period, giving a task room to finish or checkpoint voluntarily before it is touched. Hard thresholds evict immediately, with no grace period, once a resource crosses a harder line. Proposition 3's crossover rule plays the soft-threshold role here. The emergency channel plays the hard-threshold role, ranked by descending {% katex() %}S(t){% end %}. That is the priority-ordered reclaim Borg already uses when preempting lower-priority work under real contention, with no arbitrary or first-come ordering {{ cite(ref="1", title="Verma, A., Pedrosa, L., Korupolu, M., Oppenheimer, D., Tune, E. & Wilkes, J. (2015). Large-Scale Cluster Management at Google with Borg") }}.

**The build spec needs a third piece.** The Model Scope of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) names it, and this section has so far left it as a caveat. Something at the host has to bound how many relocations hit the fabric concurrently. That post already showed why a naive priority queue cannot be trusted to do that alone. Issuing every ranked eviction command as soon as the redline fires reproduces the {% katex() %}k=32{% end %} many-to-one pattern that a real RoCEv2 fabric's Priority Flow Control can turn into a pause-frame storm, far from the graceful {% katex() %}B/k{% end %} slowdown this series' arithmetic assumes.

| Mechanism | Cost | Effect |
| :--- | :--- | :--- |
| Egress traffic shaper: a token bucket capping outbound relocation bandwidth per host | more to build | bounds effective {% katex() %}k{% end %} without slowing individual waves |
| Strict sequential execution of the emergency queue | cheaper, the more conservative default | trades the 1.27-second full-wave bound of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) for a slower but fabric-safe worst case |

*Two ways to bound concurrent relocations hitting the fabric, trading build cost against how conservative the resulting worst case is.*

Either one bounds the effective {% katex() %}k{% end %} the fabric sees at any instant to a number a real deployment has tested. Without one, {% katex() %}k{% end %} equals however many candidates {% katex() %}T_{\text{OOM}}(t){% end %} allows the ranking to select at once. Skipping this piece fails open, unlike a missing floor or ceiling on the ranking rule. The first time a real breach needs more than a couple of concurrent relocations to clear, it hands the fabric the traffic pattern [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) already named as dangerous.

**Strict sequential execution can conflict with the deadline.** Presented above as the cheaper and more conservative default, it can still miss the {% katex() %}T_{\text{OOM}}(t){% end %} deadline of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md). The build has to check both constraints, and choosing the fabric-safe option does not make the physical one come free. Serializing trades the 1.27-second full-wave bound for a slower worst case on purpose. "Slower" still has a hard ceiling it can't be allowed to cross.

**The real deadline is cumulative.** Suppose a breach needs {% katex() %}k{% end %} evictions off the top of the ranked list before projected headroom recovers, and each runs to completion before the next starts. The real deadline is then the *cumulative* serialized time, roughly {% katex() %}k \cdot \delta_0{% end %} since transfer time stays negligible at this specimen's numbers. It has to beat {% katex() %}T_{\text{OOM}}(t) = H_{\text{mem}}(t)/(\sigma \cdot N_{\text{survivors}}(t)){% end %}, a stricter test than the single-candidate check the ranking rule of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) already applies. A breach deep enough to need several evictions, on a control plane with a real, nontrivial {% katex() %}\delta_0{% end %}, can serialize its way past {% katex() %}T_{\text{OOM}}(t){% end %}. That can happen even when every candidate would have cleared its per-candidate deadline in isolation. Full serialization is the conservative choice for the fabric and can be the fatal choice for the node, and "pick either mechanism" says nothing about which risk a given deployment accepts.

**The build requirement.** Before defaulting to full serialization, compute {% katex() %}k \cdot \delta_0{% end %} against {% katex() %}T_{\text{OOM}}(t){% end %} for the worst breach depth the redline is sized to survive. If that check fails, the token-bucket shaper is the only option that keeps both constraints. It bounds {% katex() %}k{% end %} below the fabric's incast threshold while keeping it above one, wide enough that {% katex() %}\lceil k/k_{\text{parallel}}\rceil \cdot \delta_0{% end %} stays below {% katex() %}T_{\text{OOM}}(t){% end %}. The fabric then still sees fewer concurrent flows than the danger threshold named by the incast citation of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md).

| Option | Engineering lift | Safety argument | Use when |
| :--- | :--- | :--- | :--- |
| Build crossover + emergency ranking | Real: two components, plus instrumenting {% katex() %}S(t){% end %} and {% katex() %}h(t){% end %} accurately | Structural: heavy-tailed durations desynchronize voluntary completions (the eviction stability condition). The emergency channel's descending-{% katex() %}S(t){% end %} ranking draws from close to the same population, by correlation with no proof | Population is genuinely evictable and worth the instrumentation cost |
| LRU or size-based (cheap alternative) | Near zero (already built into most schedulers) | None: never derived against this series' duration distribution | Buffer's ongoing cost hasn't yet justified the real build |
| No eviction | None | N/A: accepts Blood Oath's buffer cost | Neither build is affordable yet |

*Build-versus-cheap-alternative-versus-skip tradeoff for eviction, and the safety argument, if any, behind each option.*

{% mermaid() %}
graph TD
    subgraph "Voluntary"
        A["S(t) grows"] --> B{"Crossover?<br/>m·c_opp ≥ C_evict"}
        B -->|"No"| A
        B -->|"Yes"| C["Voluntary evict"]
    end

    subgraph "Emergency"
        D["H_mem below floor"] --> E{"Already<br/>credited?"}
        E -->|"No"| G["Evict largest<br/>S(t) first"]
        E -->|"Yes"| F["Skip:<br/>already in flight"]
    end

    C -.->|"credits headroom"| E
    G -.->|"credits headroom"| E

    style A fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style B fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style C fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style D fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style E fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style F fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style G fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}
*The two eviction channels running side by side. Voluntary crossover checks feed the same credited-headroom state the emergency ranking reads before selecting its next candidate.*

## Fleet-Scale Margin

The fleet pooling computation of [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) showed that a fleet's bridging-window reserve, pooled behind a shared routing layer, needs a smaller fraction of aggregate capacity than siloed per-node reserves at every fleet size it sampled. The saving is real and computed. The math leaves out what the routing layer itself costs to build and keep available, since measuring that was never its job.

**Build it: a real, new piece of infrastructure, specifically the sampled version, which the arithmetic does not supply.** A fleet-wide control-plane component needs cross-node headroom visibility, aggregating what Definition 4's per-node sidecars already produce, and a routing rule for new admissions. The naive rule computes a single fleet-wide argmax and routes every admission to whichever node currently looks best. It has a real, checkable defect. Every admission decided against the same observation of fleet state computes the same argmax and routes to the same node. That is correct for one admission at a time and a herding failure the moment more than one is decided concurrently, the ordinary case for any real control plane. The fix of Definition 6 in [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md#def-6) is the build target: sample a small number of nodes per decision (two captures nearly all the benefit) and route to the better of the sample. That routing logic is small and well understood, no heavier to build than the naive version. The real engineering cost sits elsewhere. The router is a coordination point, and coordination points need availability engineering for when they are slow, partitioned or down. The pooling math treats routing decisions as instantaneous and free. A real implementation needs an answer for what the fleet does when the router can't answer in time, and the Model Scope of [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) names this gap without closing it. Building this component means building that fallback too, along with the happy path the math describes.

Two refinements [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) makes to Definition 6 have to land in this build as well.

**Refinement 1: which signal triggers the routing decision.** It has to be Definition 1b's {% katex() %}\pi_0{% end %}, read at admission, ahead of the elapsed-time posterior that "newly detected" suggests. A task confirmed heavy by the stronger, elapsed-time signal is already running somewhere. Routing it elsewhere at that point is Proposition 3's relocation machinery, which costs money where pooling is free. Suppose the routing hook is built against a "heavy task detected" event sourced from the elapsed-time classifier, with no {% katex() %}\pi_0{% end %} at admission. Every routing decision then silently becomes a relocation and reintroduces the fixed overhead of {% katex() %}C_{\text{evict}}(S){% end %} on every one. This specimen sees roughly 2,800 fleet-wide detections an hour, the figure from [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md), and the fixed relocation cost of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) is {% katex() %}\approx\$0.50{% end %}. In the fully degenerate case, where every detection becomes a relocation, that runs to roughly {% katex() %}\$12{% end %}M a year. The figure is this post's worst-case sanity check, and [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) computed no such number. It is no realistic estimate either, since the real exposure depends on the misroute fraction [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) says it has no data for. It is still large enough to show the bug is far from a rounding error against the {% katex() %}49.7{% end %}GB the mechanism is supposed to save for free.

**Refinement 2: the sampled comparison itself, for multi-model fleets.** It needs the multi-resource, projected form, {% katex() %}\arg\max_{i \in d}\left(\min_r\left(h_{r,i}(t) - m_{r,i}/C_{r,i}\right)\right){% end %}, in place of the single-resource {% katex() %}h_i(t){% end %} comparison this section describes for the single-model case. Here {% katex() %}m_{r,i}{% end %} is built from the {% katex() %}E[M_r]{% end %} of Proposition 2 in [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md#prop-4), the average draw over a task's residency. At this specimen's numbers that is about 2.77GB, larger than the 1.824GB mean-duration footprint this series otherwise reuses. A single-model fleet can build the simpler version stated above. A multi-model fleet that builds it anyway ships the single-resource blindness Definition 4 exists to close, one layer up.

**This routing rule is a standard load-balancing algorithm in a widely deployed production proxy.** Envoy's least-request load balancer samples a small, configurable number of random healthy hosts per request, two by default, and routes to whichever has fewer active requests {{ cite(ref="9", title="Envoy Proxy Documentation. Supported Load Balancers: Least Request") }}. It is the same sample-then-compare shape Definition 6 uses, with the same guarantee: the host carrying the most load never receives a new request until it drains relative to the rest of the fleet. A team building Definition 6's routing layer from scratch is re-deriving well-tested production infrastructure. The engineering task is wiring the sampling logic to this series' headroom signal and building the fallback path underneath it, since the sampling algorithm already exists.

**What the coordination component needs to survive, concretely.** A router that is slow, partitioned or restarting must never silently degrade the fleet to an unsafe state. It should degrade to the *siloed* behavior every node already knows, with Definition 4's per-node redline running underneath whether or not the fleet-level router is reachable. Pooling does lower each node's floor, and that is where the pooling saving comes from. Siloed, every node holds back {% katex() %}3.08{% end %}GB, {% katex() %}9.7\%{% end %} of its {% katex() %}31.80{% end %}GB budget. Pooled at {% katex() %}N=32{% end %}, the fleet holds back {% katex() %}48.90{% end %}GB in total, about {% katex() %}1.53{% end %}GB a node on average, or {% katex() %}4.8\%{% end %}. The {% katex() %}49.7{% end %}GB difference is the {% katex() %}1.55{% end %}GB each node no longer reserves alone. The router, by steering new admissions away from nodes near their floor, is what makes the thinner per-node reserve safe. A node that loses the router loses exactly that protection, so the fallback carries a requirement. When the router is unreachable, each node restores its local redline to the siloed {% katex() %}3.08{% end %}GB sizing. A node holding less headroom than that refuses new admissions until it has drained back above it. A partitioned router degrading to local admission then produces a spike in throughput-limiting refusals: Definition 4 fires more often at the restored floor, with no routing layer to steer around it. It produces no memory incident, because each node is back on the reserve [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) sized for a node standing alone, and the {% katex() %}49.7{% end %}GB saving is given up for the duration of the outage. The unsafe version is a fallback that keeps the pooled {% katex() %}1.53{% end %}GB floor while routing locally. Every node then carries half the reserve its bridging window needs, with nothing steering pressure away from it. The pooling math never had to state this requirement, because it assumed the router always answers. The fallback is essential, because it keeps a router outage a temporarily more expensive event and stops it from becoming a fleet-wide memory incident. In the terms the Model Scope of [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) uses, this is a CAP choice, availability over consistency during a partition, and it is the only defensible one here. The alternative is blocking new admissions until the router recovers. That turns a coordinator outage into a fleet-wide admission outage over what was still a memory-pressure problem with a working local answer on every node. Building Definition 6 without the fallback path builds a system whose safety net has a single point of failure sitting on top of it.

**Don't build it: siloed reserves.** This option needs no new infrastructure and carries no coordination risk, with no single component whose downtime becomes the fleet's problem. It costs the full {% katex() %}9.7\%{% end %} margin, permanently, the same tradeoff Blood Oath's "accept it" option makes one level up. The {% katex() %}N=8{% end %} figure of [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) shows the *fractional* saving arrives fast, while the *absolute* saving stays modest at small {% katex() %}N{% end %}. For a fleet small enough that the absolute savings don't justify a new coordination service, siloed reserves are often the right engineering answer.

**Adopt or build.** Chiron, QLM and inference-fleet-sim each already solve a piece of the fleet-scale problem, as research systems or planning tools. None of them is Definition 6 exactly: Chiron scales instance count, QLM optimizes per-request SLO attainment, and inference-fleet-sim plans capacity offline. A team already running one should ask what Definition 6 adds before building it from scratch, the question [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) asked about Dynamo. None of the three is a safety backstop in Definition 6's sense, the same gap [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) found between Dynamo's scheduling and Definition 4's monitoring. A team running any of them still needs Definition 6's mechanism for a question none of the three is built to answer. Is any single node's headroom about to run out, whatever the adopted scheduler's objective function prefers?

| Option | Engineering lift | Failure mode it must handle | Use when |
| :--- | :--- | :--- | :--- |
| Build router + fallback | Real: the sampling logic is small, and the availability engineering around it is the real cost | Router slow, partitioned or down. It must degrade to siloed operation with each node's floor restored to the siloed sizing, and must never block admissions | Fleet large enough that the absolute saving justifies a coordination service |
| Siloed reserves (don't build) | None | N/A: no coordination point to fail | Fleet small enough that the absolute saving is still modest at that {% katex() %}N{% end %} |
| Adopt Chiron, QLM or inference-fleet-sim | None: already deployed for scheduling or planning | Gives no safety backstop, so Definition 6 is still needed underneath | Team already running one, which still needs the redline question answered |

*Build-versus-skip-versus-adopt tradeoff for fleet-wide routing, and which failure mode each option still leaves the fleet exposed to.*

{% mermaid() %}
graph TD
    subgraph "Naive: fleet-wide argmax"
        N1["Concurrent<br/>admissions"] --> N2["Same argmax<br/>every time"]
        N2 --> N3["Herding:<br/>one node overloads"]
    end

    subgraph "Fix: sampled routing"
        A["New admission"] --> B{"Router up?"}
        B -->|"No"| C["Fallback:<br/>siloed, local redline"]
        B -->|"Yes"| D["Sample 2 nodes<br/>(P2C pattern)"]
        D --> E["Route to<br/>lesser-loaded"]
    end

    style N1 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style N2 fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style N3 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style A fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style B fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style C fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style D fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style E fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}
*Why a naive fleet-wide argmax herds every concurrent admission onto the same node, and how sampled routing with a siloed fallback avoids it.*

## The Meta-Constraint Itself

The Meta-Constraint ROI finding of [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md#prop-7) showed that this series has a real, computed numerator for the case that adaptive machinery pays for itself, and no denominator. {% katex() %}C_{\text{workflow}}{% end %} has never been measured, here or anywhere else in the series. That is a reason to build Knowledge's machinery in an order that produces the missing number before committing to the expensive version.

The formula is short enough to keep on hand while making this decision: {% katex() %}\text{ROI}_{\text{workflow}} = (\sum_i \Delta O_i - C_{\text{workflow}})/C_{\text{workflow}}{% end %}. Nothing in the engineering answer below changes the formula's terms. It changes how a real team gets real numbers into it.

**The staged engineering answer.** Build full automation last. Start with the static or semi-manual version of whatever mechanism is in question: a fixed {% katex() %}H_{\min}{% end %}, a fixed {% katex() %}\alpha{% end %}, a manually triggered recalibration. Instrument what [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) asks a team to measure. How often does the fixed parameter turn out wrong, by how much, and what does that wrongness cost when it happens? That is the numerator side, and this series has shown three separate times that it is cheap to compute once the discipline exists. Then track the second number the series never tracked for itself: how much engineering time goes into building, debugging and maintaining the adaptive version, once it exists. Only once both numbers are real does the ROI test mean anything for a specific deployment. Only then is committing to the full build a decision made on evidence, free of the untested assumption the series carried since [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md).

**What the instrumentation phase requires, concretely, since "measure it first" is easy to say and easy to skip.** It takes three specific commitments, sharper than a vague monitoring initiative. First, every time a fixed parameter turns out wrong enough to matter, log what it cost. That covers a static {% katex() %}H_{\min}{% end %}, an unmeasured {% katex() %}\alpha{% end %} and an assumed-independent arrival process. Log them the way [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md), [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md), [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) and [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) computed their drift-cost figures after the fact. Second, log every hour of engineering time spent on Knowledge's machinery against a real ticket or time-tracking system as it happens: building it, debugging a convergence issue, chasing down why a routing decision was stale. Third, calendar a fixed review date in advance, at which both logs are read together and the ROI test runs with real numbers. Skipping any of the three turns "measure it first" back into the untested assumption [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) named.

**Where this differs from "just try it and see."** A staged rollout with explicit instrumentation is a specific engineering commitment with a deadline. It needs a stopping criterion, the gap [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) named in the series' Knowledge phase. A stated point ends the static-plus-measurement phase, and the full build then either proceeds or stops, so the pilot always resolves.

**Canary analysis already works this way.** Companies running this kind of adaptive-machinery risk at scale use staged, measurement-gated rollout. Google and Netflix jointly built Kayenta to answer the same shape of question, one deployment at a time, where this section asks it one architectural decision at a time {{ cite(ref="10", title="Google Cloud Blog & Netflix Technology Blog (2018). Introducing Kayenta: An Open Automated Canary Analysis Tool from Google and Netflix") }}. It automatically compares a canary's real metrics against a baseline and gates promotion on the result, so a new mechanism's author never judges alone whether it is safe. The staged answer above applies the same discipline one level up. It gates the decision to keep building Knowledge's machinery on the kind of measured evidence Kayenta already demands before shipping any single change.

| Option | Engineering lift | What it produces | Use when |
| :--- | :--- | :--- | :--- |
| Full automation first | Highest: the expensive version, built on an assumption | An adaptive system with an unmeasured ROI denominator | Never. This is the untested assumption [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) named |
| Staged: static, then measure, then decide | Real but bounded: a fixed parameter plus two logs and a calendared review date | Real numerator and denominator for the Meta-Constraint ROI test | Default answer for any of the six mechanisms above |
| Never adapt | None beyond the static parameter itself | A parameter wrong by an unknown, unmeasured amount, indefinitely | Defensible only if the instrumentation cost itself is judged not worth paying |

*Three ways to approach adaptive machinery: build it on faith, stage it behind real measurement, or never adapt at all. Only the staged path produces both terms the Meta-Constraint ROI test needs.*

{% mermaid() %}
graph TD
    A["Fixed parameter<br/>(static H_min, alpha)"] --> B["Log: wrong how<br/>often, what it cost"]
    A --> C["Log: engineering<br/>hours if built"]
    B --> D["Review date"]
    C --> D
    D --> E{"ROI positive?"}
    E -->|"Yes"| F["Commit to<br/>full build"]
    E -->|"No"| G["Stay static,<br/>re-review"]

    style A fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style B fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style C fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style D fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style E fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style F fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style G fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}
*The staged rollout. Log both the cost of not adapting and the cost of building the adaptation, then let a calendared review decide on real numbers whether to commit.*

## Building More Than One At Once

Every mechanism above has been described in isolation, the way each post that proved it treated it. A real system rarely needs exactly one. A production disaggregated fleet plausibly needs Definition 4's per-resource redline, Proposition 3's eviction machinery and Definition 6's fleet-level pooling simultaneously, on top of whatever Blood Oath population it still carries. [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) named this composition question and left it open. Nothing in the series has verified that these mechanisms stay individually correct once they all run against each other's side effects. This section leaves that verification gap open too, since no post in the series has done the work to close it. It can still give the one thing a real build needs regardless: an order.

**Build in dependency order, the way this series was proven in dependency order.** The core move of the Constraint Sequence Framework, cited at every major transition since [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md), applies to construction order as well as proof order. A downstream mechanism can't be built correctly on an upstream one that isn't in place yet, because its inputs depend on the upstream one's outputs. Concretely, Definition 2's single-resource redline comes before Definition 4's multi-resource generalization, since Definition 4 reuses Definition 2's per-resource logic. Definition 4 comes before Proposition 3's eviction machinery, since the emergency channel fires *off* Definition 4's redline signal. Building eviction before the redline exists means building it against a trigger that doesn't yet fire correctly. Proposition 3 comes before Definition 6's fleet pooling, because of the admission boundary in [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md#prop-6b): pooling covers admissions, and relocation still needs Proposition 3. A fleet built without working eviction has no answer for an already-diverged node, the gap that boundary names. Knowledge's adaptive machinery comes last, layered onto whichever of the above a team has built and measured, since the ROI test needs real mechanisms already running to have real drift costs to measure against.

{% mermaid() %}
graph TD
    subgraph "Admission Layer"
        A["Definition 2a<br/>reserved buffer"]
    end

    subgraph "Signal Layer"
        B["Definition 2<br/>Physical Redline"]
    end

    subgraph "Resource Layer"
        C["Definition 4<br/>per-resource redline"]
    end

    subgraph "Reclaim Layer"
        D["Proposition 3 and the<br/>emergency channel"]
    end

    subgraph "Fleet Layer"
        E["Fleet pooling /<br/>Definition 6"]
    end

    subgraph "Meta Layer"
        F["Knowledge's<br/>adaptive machinery"]
    end

    A -->|"margin logic"| B
    B -->|"telemetry pattern"| C
    C -->|"is eviction's trigger"| D
    D -->|"needs relocation"| E
    A -.->|"needs drift-cost data"| F
    B -.-> F
    C -.-> F
    D -.-> F
    E -.-> F

    style A fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style B fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style C fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style D fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style E fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style F fill:#f8f6f4,stroke:#6b7280,stroke-width:1px
{% end %}

Solid arrows are hard dependencies: build the upstream one first, or the downstream one fires against a signal or mechanism that doesn't exist yet. The dashed arrows into Knowledge mark a weaker kind of dependency, and they are the reason it comes last regardless of team size or urgency. The ROI test needs real, measured drift costs to compare against a real, measured {% katex() %}C_{\text{workflow}}{% end %}, and neither number exists until something has run long enough to be measured.

**What that order looks like as a build sequence.** A team starting from nothing, running this series' specimen, has a concrete first several builds. First comes the admission-time buffer, Definition 2a's reserved margin: a config value and a counter, live in days. It is the one piece every later mechanism assumes is already there, since the buffer fractile of [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md#prop-3) is the critical fractile every downstream margin calculation reuses. Second comes the Physical Redline itself, Definition 2: the EWMA sampler and demotion hook, real but bounded engineering, closed out once the {% katex() %}\eta{% end %} simulation has run against real telemetry. Third, once the fleet's topology is multi-resource, comes Definition 4's per-resource sidecar, reusing the redline's telemetry pattern. Eviction becomes buildable only after that redline is live and trusted, since the emergency channel needs a real trigger to fire off. Building it earlier means building it against a signal that doesn't exist yet. Fleet pooling comes after eviction is working, for the reason the admission boundary gives. Knowledge's adaptive layer comes last on every one of these. It has nothing real to adapt until the mechanisms underneath have run long enough to produce the drift-cost numbers the ROI test needs before it can even ask whether adapting is worth it.

**What building in the wrong order costs, concretely.** A team that builds Definition 6's fleet pooling before Proposition 3's eviction machinery gets the admission boundary's named failure mode in production. A redline breach lands on an already-diverged node with no relocation lever, and the node falls back on Definition 4's admission refusal alone, which [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) showed does little once the pressure comes from work already in flight. [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) and [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) already named that gap, and here it becomes a build-order consequence. The same logic runs backward. A team that builds eviction before the redline exists has a mechanism with nothing correct to trigger it, since the emergency channel is defined against a redline breach that has no formal meaning until Definition 4 is live.

## One Decision Function, Six Mechanisms

Every "build it, don't build it, adopt instead" table above answered its question in isolation, the way each post that proved the underlying mechanism worked in isolation. The full apparatus this series has cited at every major transition goes further. The Constraint Sequence Framework {{ cite(ref="11", title="Polyulya, Y. (2025). The Constraint Sequence Framework") }} reduces to one decision function, applied uniformly to any candidate constraint, where six separate rules of thumb would otherwise sit. The build-order dependency graph above is already one term of it, stated informally. Made formal:

{% katex(block=true) %}
D(c, \mathcal{S}) = \begin{cases}
\text{build} & \text{if } V(c) \land B(c) \land [R(c) \geq \theta \lor E(c)] \land P(c) = \emptyset \\
\text{defer} & \text{if } P(c) \neq \emptyset \\
\text{don't build} & \text{if } R(c) < \theta \land \neg E(c)
\end{cases}
{% end %}

The cases aren't mutually exclusive as written, since a candidate can have a binding predecessor *and* fail the ROI bar at once, so the evaluation order matters. The flowchart below states it precisely: {% katex() %}R(c){% end %} and its exceptions are checked first, the predecessor gate second. A mechanism that fails the ROI bar on its merits is "don't build" whether or not its predecessor happens to be built yet. Checking dependency readiness is pointless for a mechanism that wouldn't be worth building even with the dependency satisfied. The predecessor check matters, and fires, only for a candidate that has already cleared {% katex() %}R(c) \geq \theta{% end %} or an exception.

where:

* {% katex() %}V(c){% end %}: causal validation, a Proposition and its proof, or a result explicitly marked as short of one
* {% katex() %}B(c){% end %}: binding status, whether *this* deployment actually has the problem
* {% katex() %}R(c){% end %}: ROI against the framework's reservation threshold {% katex() %}\theta = 3.0{% end %}, the bar [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) calls {% katex() %}\tau{% end %}. This {% katex() %}\theta{% end %} is unrelated to the sophistication parameter {% katex() %}\theta{% end %} of the same post
* {% katex() %}E(c){% end %}: exception status under the framework's three named categories
* {% katex() %}P(c){% end %}: set of binding predecessors, the dependency graph as a formal gate

<style>
#tbl_decision_function + table th:first-of-type { width: 16%; }
#tbl_decision_function + table th:nth-of-type(2) { width: 20%; }
#tbl_decision_function + table th:nth-of-type(3) { width: 18%; }
#tbl_decision_function + table th:nth-of-type(4) { width: 26%; }
#tbl_decision_function + table th:nth-of-type(5) { width: 20%; }
</style>
<div id="tbl_decision_function"></div>

| Mechanism | V(c): validated by | B(c): binding when | R(c) or exception | D(c, S) |
| :--- | :--- | :--- | :--- | :--- |
| Definition 2a buffer | Proposition A's impossibility proof, formal and beyond empirical | Any Blood Oath property is present | **Existence Constraint**: below {% katex() %}H_{\min}{% end %} the system fails outright on the next admission, with no gradual degradation | build, unconditionally |
| Definition 2 redline | Proposition A plus the demonstrated failure of circuit breakers, rate limiters and retry budgets | Workload has real bridging windows | Standard, {% katex() %}R \geq 3{% end %}x‡: cheap arithmetic against the 24.5% overpayment of [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md) avoided | build |
| Definition 4 per-resource redline | The margin-erosion finding of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) | Deployment is genuinely multi-resource | Standard, {% katex() %}R \geq 3{% end %}x when binding | build if binding, else don't build |
| Proposition 3 and the emergency eviction priority | The eviction stability condition: explicitly structural, short of full proof | Population is genuinely checkpointable | Fragile-evidence pattern† raises the bar to {% katex() %}5{% end %}x, above the standard {% katex() %}3{% end %}x | build only above the raised bar |
| Fleet pooling and Definition 6 | The exact Poisson-sum computation of fleet pooling in [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md#prop-6) | Fleet has more than one node | Strategic-Headroom-*shaped*†: margin savings grow with {% katex() %}N{% end %}, cost side never measured | build once the scale trajectory is clear |
| Knowledge layer | The Meta-Constraint ROI finding of [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md#prop-7) itself, which is the gate and so never passes through it | Some parameter is always fixed somewhere | Genuinely undetermined: numerator computed three times (a fourth named and unmeasured), denominator never measured | defer until {% katex() %}C_{\text{workflow}}{% end %} is real |

† Neither exception's numeric preconditions have been computed for these two rows, as explained below.

‡ The benefit side of this row's {% katex() %}R \geq 3{% end %}x check borrows Proposition 0's 24.5% figure as an illustrative anchor, and the match is loose. That 24.5% belongs to a different mechanism, misspecifying demand's distributional shape when computing {% katex() %}Q^*{% end %} at Proposition 0's 999:1 ratio, separate from what the redline itself avoids. What the redline prevents is the existential failure the row above names: a bridging window with no live signal to act on. Read strictly, this row's benefit case belongs closer to Definition 2a's Existence Constraint than to a standard ROI ratio. The cost side, an EWMA update and a threshold check, is cheap enough that the distinction is unlikely to change the build decision. It would change it if someone reused this row's citation as a template for a case where the answer is less obvious.

*The Constraint Sequence Framework's formal decision function applied to the five mechanisms this post builds, plus the Knowledge layer that evaluates the others.*

Two entries are worth reading against each other, because they fall short of the same threshold for structurally different reasons. On close inspection, both fit their named category more loosely than the table alone suggests.

Fleet pooling's Strategic Headroom label has the same gap as eviction's fragile-evidence label, for a different reason. The framework's criteria are three specific numbers: current ROI between 0.5x and 3.0x, a scale multiplier past 2.5x, and projected ROI past 5.0x. Each is a ratio of *benefit to cost*, in both the current and the future case. This series has only computed the benefit side: the margin-savings percentage falling from 9.7% toward a 3.89% floor as {% katex() %}N{% end %} grows. The cost side, what the routing layer and its availability engineering cost to build and run, is explicitly unmeasured, as stated earlier in this post. A shrinking required-margin percentage and a growing ROI ratio are different claims. The first is a real, computed trend. The second is what the Strategic Headroom label formally requires, and this post computed the first while borrowing the label built for the second.

Collapsing either row into a flat "not yet" would still erase a real distinction the framework was built to preserve. Eviction and fleet pooling fail the standard bar for different reasons, one evidentiary and one about scale timing. Neither row can claim more than this: its named exception has been invoked for its qualitative shape and remains unverified against the framework's numeric preconditions.

Eviction's row is a looser fit. The framework's fragile-evidence rule is formal. It raises the bar to 5x specifically when a Rosenbaum-bounds sensitivity value {% katex() %}\Gamma{% end %} falls below 1.5, a number computed with a specific causal-inference technique. This post has computed no {% katex() %}\Gamma{% end %} for the eviction stability condition, and doing so would need the kind of confounder-sensitivity data this series never collected. What it has is a qualitative status the series has stated consistently since [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md): the eviction stability condition's desynchronization argument is structural, short of proof. That is a real, if informal, proxy for "this evidence would not survive much scrutiny," in the spirit the formal {% katex() %}\Gamma{% end %} threshold exists to serve. Using the raised 5x bar here applies the framework's intent reasonably without being a rigorous instance of its stated procedure. It is the distinction the series has drawn everywhere between a structural argument and a proof, applied to the gate itself.

The sixth row is the one this decision function can't fully close. The Meta-Constraint ROI finding *is* the gate, turned on this series' machinery, more than a constraint the gate evaluates. Every other row asks whether a mechanism clears {% katex() %}\theta{% end %}. Knowledge's row asks whether the framework's meta-constraint has been computed for the series' Knowledge phase. That meta-constraint is the fact that running this analysis consumes the engineering hours the analysis is trying to allocate, and [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) already answered that it remains unmeasured. {% katex() %}D(\text{Knowledge}, \mathcal{S}) = \text{defer}{% end %} is as strong a conclusion as the other five rows reach. It is the framework working correctly on a case where the inputs don't exist yet.

{% mermaid() %}
graph TD
    C["Candidate c"] --> V{"Causal?"}
    V -->|"No"| INVESTIGATE["Strengthen<br/>proof first"]
    V -->|"Yes"| B{"Binding?"}
    B -->|"No"| SKIP["Not applicable<br/>here"]
    B -->|"Yes"| R{"R(c) ≥ θ?"}
    R -->|"No"| EXCEPT{"Exception<br/>applies?"}
    R -->|"Yes"| SEQ{"Predecessor<br/>binding?"}
    EXCEPT -->|"Yes"| SEQ
    EXCEPT -->|"No"| DEFER["Don't build yet"]
    SEQ -->|"Yes"| PRED["Defer"]
    SEQ -->|"No"| BUILD["Build →<br/>next mechanism in order"]

    style C fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style V fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style B fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style R fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style EXCEPT fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style SEQ fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style BUILD fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style DEFER fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style PRED fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style SKIP fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style INVESTIGATE fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}
*The decision function as an evaluation order: causal validation and binding status first, then the ROI bar and its exceptions, then the predecessor gate last.*

## Six Runbook Entries

A reader arriving here mid-incident wants the fastest path to the right entry and can skip the full argument above. That path is short. Identify which of the six mechanisms is firing (the alert names below are deliberately literal), read only that entry, and come back to the build-time sections once the incident is over. The entries assume the mechanism they describe is already built and running.

Everything above is what gets built. A runbook is what a specific on-call engineer sees and does when one of these mechanisms fires. Every earlier post left that part implicit, proving the mechanism correct without describing how to operate it. There are six entries, one per mechanism, in the order of the sections above.

| Alert | First check | Action |
| :--- | :--- | :--- |
| Blood Oath's buffer occupied | Real load, or a {% katex() %}\pi_0{% end %} classifier bug? | Confirm scale-out is in flight, because there is no other lever |
| Burst of demotion events | Does {% katex() %}H(t){% end %} itself fall too, or only {% katex() %}\dot{H}(t){% end %} spike? | Real surge: let it run. Noise: re-tune {% katex() %}\eta{% end %} |
| Multi-resource redline on GPU/I-O | First time this has fired on this resource? | Re-run the throughput-ceiling check against current traffic |
| Emergency eviction channel firing | One firing, or two-plus inside one {% katex() %}T_{\text{wait}}{% end %} window? | One: normal. Repeating: fall back to admission-refusal alone |
| Fleet pooling saving degraded | Is the router itself fresh and reachable? | Router health is the real alert here, ahead of the arithmetic |

*Five alerts, one per mechanism that fires one, each with the single fastest diagnostic check to run before reacting. The sixth, the meta-constraint, has no alert by design.*

**Blood Oath's buffer.**

* **Alert:** reserved-margin slots ({% katex() %}H_{\min}{% end %}) are occupied.
* **Diagnostic:** there is nothing to free. Every task holding one of those slots is immortal by property 2 of Definition 1 in [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md#def-1), so the action is diagnostic only. Check whether the heavy-task arrival rate has genuinely moved, or whether Definition 1b's pre-classifier is misclassifying light tasks as heavy. Compare {% katex() %}\pi_0{% end %} against recent admissions the elapsed-time posterior later disagreed with.
* **Action:** for a classifier bug, fix {% katex() %}\pi_0{% end %} and leave the margin alone. For real load, confirm that the scale-out trigger of the Provisioning Window in [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md#prop-2) is in flight. It already fires on the same signal, and there is no manual alternative to invent. If it is not in flight and headroom is still shrinking, escalate for capacity. Nothing in this series' machinery has a lever here beyond "wait for scale-out" or "the buffer holds".

**The Physical Redline.**

* **Alert:** a burst of demotion events in a short window.
* **Diagnostic:** two structurally different causes produce the same alert. Look at {% katex() %}H(t){% end %} itself over the window, as well as the derivative. A real surge shows {% katex() %}H(t){% end %} and {% katex() %}\dot{H}(t){% end %} falling together. Noise-driven flapping, such as a single GC pause or an allocation burst, shows the derivative spiking while the raw level barely moves. A third, subtler pattern has demotions firing correctly, one at a time, and never resolving: headroom recovers and dips again on a period shorter than {% katex() %}T_{\text{scale}}{% end %}.
* **Action:** for a real surge, let it run, because that is the mechanism working. For noise, re-tune {% katex() %}\eta{% end %}, and only after the {% katex() %}H(t){% end %} check confirms it. For the third pattern, check the Provisioning Window's viability condition against the currently measured {% katex() %}\alpha{% end %}. The scale-out trigger is underperforming, and the redline needs no retuning.

**Multi-resource redline.**

* **Alert:** Definition 4 fires on GPU or I/O pressure for the first time, where memory was always the trigger before. Or it fires on memory with {% katex() %}\arg\min_r h_r(t){% end %} landing on memory every time, never GPU or I/O, across many separate incidents.
* **Diagnostic:** a first-time GPU or I/O trip is a leading indicator that the traffic mix has shifted (longer contexts, a different prompt-to-output ratio), more than an ordinary blip, since this specimen's numbers keep those two resources comfortably clear at ordinary traffic. A persistent memory-only pattern is the structural finding of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) confirming itself in production.
* **Action:** do not restart the node. Re-run the throughput check of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md#prop-4b) against current traffic before assuming the old margins still hold. The Model Scope of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) showed that a longer-context mix can move the real exhaustion rate by tens of percentage points. In the persistent-memory case, trust Definition 4's signal and stop searching for a rotating cause that was never going to appear.

**Eviction and the emergency channel.**

* **Alert:** the emergency eviction channel fires.
* **Diagnostic:** one firing is unremarkable, since it is what the mechanism is for. Page a human for two or more emergency waves inside one {% katex() %}T_{\text{wait}}{% end %} window. That is the concrete, checkable signature of the resonance risk [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) names as open and unproven in the eviction stability condition.
* **Action:** a single firing resolves itself, and no action is needed. For a repeating pattern, fall back temporarily to Definition 4's admission refusal alone, accepting reduced throughput. Hold that until someone checks whether the cause is the mixture-hazard risk the Model Scope of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) names as the series' single highest-priority gap. Don't tune the ranking rule live.

**Fleet pooling.**

* **Alert:** the pooling saving looks degraded, or {% katex() %}h_i(t){% end %} distribution looks off.
* **Diagnostic:** the real alert sits outside the pooling math, in routing-layer health. A degraded or partitioned router fails silently, reverting the fleet toward siloed behavior. Three signals are checkable. First, router freshness and availability directly. Second, any single node whose {% katex() %}h_i(t){% end %} stays low for an extended stretch while the fleet's aggregate margin looks comfortable, the "apparently idle fleet is actually broken" pattern named in the fleet-planning research [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) cites. Third, a disproportionate share of recent admissions landing on one or two nodes, which means Definition 6's sampled routing is behaving like the naive argmax version it was built to avoid.
* **Action:** make router freshness and availability first-class alerts, so they are never just an assumption baked into the pooling arithmetic. For the low-{% katex() %}h_i(t){% end %} signal, check that node specifically, since the aggregate may have missed it. For the routing-skew signal, check whether the router's sampling step is running before reading the imbalance as real per-node demand differences.

**A cross-cutting note before the sixth entry, since it spans several mechanisms.** More than one of the first five entries firing in the same incident window is itself a signal to escalate past whatever the individual entries recommend. This series has never proven that the mechanisms interact badly, and it has explicitly never proven that they interact safely either. "Building More Than One At Once," above, names this as open. An incident with the redline, the multi-resource check and the eviction emergency channel all active at once is the untested composition [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) flagged, live. The correct on-call posture is careful manual observation, with no trust that each mechanism's individually proven correctness composes automatically.

**The meta-constraint.**

* **Alert:** none, and that is the entry. No threshold-crossing event exists for "the adaptive machinery might not be worth what it costs," which is why [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) found that this gap survived five posts unnoticed.
* **Diagnostic:** not applicable. The absence of an alert is the finding.
* **Action:** hold a recurring review on a fixed cadence, in place of an alert. How often has a live-adapted parameter been caught wrong, and what has the machinery cost to build and debug since the last review? Treat a review that never happens as the real failure mode, since no monitor will fire for it.

Six mechanisms, six engineering answers, and one closing note before the boundaries of this post's advice: all of the above rests on the proofs underneath it. A team that builds Definition 2's redline without reading why Proposition A ruled out an algorithmic fix has built a mechanism it can't reason about. That gap shows once the mechanism needs tuning past what this post's numbers cover. The engineering answer is downstream of the proof and still requires having understood it.

## The Question None of the Six Mechanisms Asked Out Loud

Every mechanism this post has walked through shares one architectural choice that none of the six posts building them ever argued for. Decisions are made locally, by whichever node or dispatcher is closest to the data, against whatever view of the world it currently has. Definition 4's redline reads its node's telemetry. Definition 6 samples a handful of other nodes and pushes. Nowhere in this series does a single authority hold a complete, current picture of the whole fleet. That was deliberate, and the Model Scope of [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) names the staleness it buys as a real, unresolved cost. The choice was still never compared against the alternative on equal terms. This section makes that comparison, the one [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) opened and deferred.

### Finding the Right Row Before Reading All of Them

A team arriving here usually has a specific system in mind, more than an abstract interest in scheduling theory: a duration budget, a placement-error cost, a control plane that either exists or doesn't. The full comparison below answers in detail what each point trades, for every entry. Before that, here is the faster path to the one or two entries that apply:

{% mermaid() %}
flowchart TD
    Q1{"Task duration sub-100ms,<br/>fixed overhead a real fraction of it?"}
    Q1 -->|"Yes"| Sparrow["Late Binding<br/>(Sparrow)"]
    Q1 -->|"No"| Q2{"Does a bad placement cost more<br/>than the delay needed to avoid one?"}
    Q2 -->|"Yes"| Q3{"Does more than raw headroom matter:<br/>cache locality, adapter affinity?"}
    Q3 -->|"Yes"| RichPush["Rich-Metric Push<br/>(Gateway API Inference Extension)"]
    Q3 -->|"No"| LazyPull["Lazy Pull<br/>(shared backlog)"]
    Q2 -->|"No"| Q4{"Is centralized control<br/>already justified for other reasons?"}
    Q4 -->|"No"| ThisSeries["Sampled Push<br/>(Definition 4 + 6 / Ray Serve)"]
    Q4 -->|"Yes"| Q5{"What does that centralization<br/>actually need to buy?"}
    Q5 -->|"Heterogeneous frameworks,<br/>one shared pool"| Mesos["Two-Level (Mesos)"]
    Q5 -->|"Tight bin-packing,<br/>strict priority preemption"| Borg["Monolithic (Borg)"]
    Q5 -->|"Many concurrent schedulers,<br/>extreme scale"| Omega["Shared State (Omega)"]
{% end %}
*A decision path through the seven points the comparison below covers in full, built from each row's "optimal regime" with no new criterion added for this diagram. Every leaf is a place to start.*

**Reading the tree as a guide.** Real systems rarely land cleanly on one branch. A fleet with sub-100ms tasks and a bad-placement cost worth avoiding is a real, plausible combination, and this tree resolves it in favor of whichever question comes first. The second question still matters. This series has no data on how the two failure modes compound when both hold at once, the same kind of unfinished composition question [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) named for the series' machinery. Use the tree to find a starting row. Then read that row's pros and cons below against every constraint your system has, beyond the one that got you there.

**Seven real points in the design space.** "Centralized versus decentralized" understates how many different answers production systems give to the same problem. What separates them is what they trade for what, more than how centralized they are.

A wide comparison table survives a narrow screen about as well as a stale routing decision survives a correlated burst. So here it is as seven entries, each answering the same five questions in the same order.

**This series (Definition 4 + 6).** Ray Serve, real production LLM serving, runs the same core algorithm by default {{ cite(ref="12", title="Anyscale (2025). Ray Serve: Advancing Flexibility with Async Inference, Custom Request Routing, and Custom Autoscaling") }}.

* **Information model:** sampled, deliberately stale.
* **Concurrency strategy:** decentralized, no coordination between decisions.
* **Placement latency:** none. Admission is immediate, and the risk is staleness, with no delay.
* **Optimal regime:** heavy-tailed task durations, latency-sensitive admission, no existing central control plane.
* **Failure mode to protect against:** herding under a correlated burst arriving faster than telemetry refreshes.

**Late Binding.** Sparrow {{ cite(ref="13", title="Ousterhout, K., Wendell, P., Zaharia, M. & Stoica, I. (2013). Sparrow: Distributed, Low Latency Scheduling") }}.

* **Information model:** sampled, resolved just-in-time at the worker.
* **Concurrency strategy:** decentralized, pull at claim time.
* **Placement latency:** measured. The paper reports a median queueing delay under 9ms on its TPC-H workload.
* **Optimal regime:** very short tasks, where a centralized scheduler's queueing delay would be a larger fraction of runtime than Sparrow's fixed probe, claim and cancel cost.
* **Failure mode to protect against:** reservation-queue buildup at a worker under sustained overload.

**Lazy Pull (shared backlog).** The closest production instance is the AWS ALB Target Optimizer {{ cite(ref="14", title="Amazon Web Services (2025). Application Load Balancer Target Optimizer") }}.

* **Information model:** exact locally, lagging in aggregate. A node's readiness is current the instant it checks, and the backlog's state is only as fresh as the last claim to clear it.
* **Concurrency strategy:** decentralized claim against a centralized backlog.
* **Placement latency:** measured nowhere in this series and unpublished by AWS. It depends on backlog depth and index-lookup cost, neither measured.
* **Optimal regime:** multi-resource admission where a bad placement costs more than the queueing delay needed to avoid one. AWS's launch names a matching regime: low-concurrency, compute-intensive targets, with AI inference by name.
* **Failure mode to protect against:** lock contention on the shared index under a thundering herd of simultaneous claims, and timeout burn while a task waits to be claimed.

**Rich-Metric Push.** Kubernetes Gateway API Inference Extension {{ cite(ref="15", title="Kubernetes (2025). Introducing Gateway API Inference Extension") }}.

* **Information model:** several signals per backend. The project's announcement names queue lengths, memory usage and loaded adapters.
* **Concurrency strategy:** decentralized backends, centralized cost-function evaluation at the gateway.
* **Placement latency:** no single figure appears in the announcement.
* **Optimal regime:** multi-signal admission, where headroom alone (this series' single fraction) is only part of what matters. KV-cache reuse and adapter affinity change which node is cheapest to route to.
* **Failure mode to protect against:** cost-function staleness under the same telemetry lag this series models, now across several signals, a compounding this series has never checked.

**Monolithic.** Borg {{ cite(ref="1", title="Verma, A., Pedrosa, L., Korupolu, M., Oppenheimer, D., Tune, E. & Wilkes, J. (2015). Large-Scale Cluster Management at Google with Borg") }}.

* **Information model:** fully centralized at the active primary.
* **Concurrency strategy:** pessimistic: one decider, full knowledge per decision.
* **Placement latency:** unreported as a single figure in the cited paper. The paper measures thread wait time under load in place of per-decision placement latency.
* **Optimal regime:** tight bin-packing, strict priority preemption, placement errors that are expensive to reverse.
* **Failure mode to protect against:** USL's β coordination penalty at scale, and a full decision outage during leader failover.

**Two-Level.** Mesos {{ cite(ref="16", title="Hindman, B., Konwinski, A., Zaharia, M., Ghodsi, A., Joseph, A.D., Katz, R., Shenker, S. & Stoica, I. (2011). Mesos: A Platform for Fine-Grained Resource Sharing in the Data Center") }}.

* **Information model:** resource offers. The center deliberately knows less.
* **Concurrency strategy:** pessimistic, delegated to frameworks.
* **Placement latency:** not reported as a comparable figure in the cited paper.
* **Optimal regime:** heterogeneous frameworks sharing one physical pool.
* **Failure mode to protect against:** offer hoarding and framework starvation, the risks an offer model invites. This post has not checked how the paper's evaluation treats them.

**Shared State.** Omega {{ cite(ref="17", title="Schwarzkopf, M., Konwinski, A., Abd-El-Malek, M. & Wilkes, J. (2013). Omega: Flexible, Scalable Schedulers for Large Compute Clusters") }}.

* **Information model:** centralized state, distributed decision logic.
* **Concurrency strategy:** optimistic: conflict detected, then retried.
* **Placement latency:** relative only. The paper reports average job wait time comparable to an optimized monolithic scheduler, with conflicts staying rare under real contention.
* **Optimal regime:** high-scale, many concurrent schedulers against one cell.
* **Failure mode to protect against:** transaction-conflict thrashing as contention rises, the paper's named cost.

*Seven points in the centralization design space, including this series', each optimal for a different workload shape and each protecting against a different failure mode. Latency is real, verified and comparable for exactly two entries. The rest spend latency differently or were measured in another unit by their source paper, and are stated as such with no invented number.*

None of the six real systems in that comparison made the choice this series made, and no two of them made the same choice. The literature this series cites has no consensus answer, so the right answer is a function of the workload.

**This series' row has a production confirmation too, at one specific layer.** Ray itself has a head node and a global control store, a real centralized component. Citing Ray Serve without saying so would blur this comparison's "no existing central control plane" claim. That centralized layer manages cluster membership and actor placement. The choice of which replica serves an incoming request happens elsewhere. Ray Serve makes that decision locally, per request, and that routing layer, separate from Ray's cluster manager, uses power-of-two-choices as its default router. It is the algorithm Definition 6 builds on, chosen independently for the same workload class, at the layer this comparison's entry is about. Ray Serve thus confirms this series' choice the way the ALB Target Optimizer confirms Lazy Pull below: a real production LLM-serving system reached the same mechanism through an independent engineering process. Ray Serve goes further. It also supports custom routing that exploits vLLM's prefix cache, sending a request to whichever replica already holds the matching prompt prefix when that is known. This series has never measured that refinement. Definition 6 samples on headroom alone, blind to whether a sampled node already holds reusable KV-cache state for the request being routed, and this post leaves that gap open.

**Sparrow's paper already examined what a placement constraint like that costs a sampling-based router, in a different domain.** Batch sampling pools load information across every task in a job before placing any of them. Its advantage depends on every sampled node being an equally valid candidate for every task. A per-task constraint breaks that (Sparrow's example is a task that must run where its input data already lives). Each constrained task has a separate, smaller candidate set, so Sparrow falls back to probing per task and loses the pooling advantage for exactly the tasks that carry the constraint {{ cite(ref="13", title="Ousterhout, K., Wendell, P., Zaharia, M. & Stoica, I. (2013). Sparrow: Distributed, Low Latency Scheduling") }}. The paper reports the cost of that fallback as real and bounded, and this post has not verified its exact figures, so it quotes none. A KV-cache-aware version of Definition 6 would carry the same shape of cost. Whatever pooling advantage {% katex() %}d=2{% end %} sampling gets from treating every sampled node as interchangeable narrows the moment cache locality makes some nodes better candidates than others for a specific request. That cost need not transfer unchanged from Sparrow's domain to this one, and this series has never measured its version of it.

**A production system now confirms this post's Lazy Pull row, up to a point.** AWS announced the ALB Target Optimizer on November 20, 2025. An agent on each target signals the load balancer when the target is ready for another request, under a configured maximum concurrency, so work reaches a target only after it has declared itself ready. AWS's announcement names compute-intensive workloads, inference among them. That is an independent validation of the architectural move this post's Lazy Pull row makes. A target that receives work only after declaring itself ready removes the retry-storm risk push-based sampling creates, by the construction this post already argued for.

**What that validates.** The shape is confirmed: a readiness signal from the target, decentralized to the target, avoiding a router's stale view. The workload match is confirmed too, since AWS's launch materials target the regime this series studies, well beyond a generic web-service load-balancing case. Both are real, and neither was obvious before a major cloud vendor shipped the same answer independently.

**What isn't confirmed, and shouldn't be assumed because a real vendor shipped it.** Every academic system above (Borg, Omega, Mesos, Sparrow) earned its place from a peer-reviewed paper with an independent evaluation. Those papers report failure modes too: Borg's failover gap, Omega's conflict-thrashing cost, Sparrow's measured 9ms and its reservation-queue risk. The ALB Target Optimizer has a launch announcement and documentation, both vendor-authored, neither structured as an independent evaluation. No published number shows how its control-channel coordination cost scales with target-group size. Nothing shows whether it degrades under a correlated burst the way this post's Model Scope flags for Lazy Pull generally, or what its analogue to Sparrow's reservation-queue failure mode is. "A major cloud vendor built and shipped this" is real evidence that the architecture works well enough for production traffic at the scale AWS's target groups typically run. It is a weaker claim than "this architecture's coordination cost is linear," and nothing published supports the stronger one.

**Compared against the other six points, pros and cons.**

* **Against this series' push design (Definition 4 + 6):** it trades staleness risk for a different cost. This series' herding failure mode, routing to a node whose headroom looked comfortable a moment ago, cannot happen under a readiness model by construction, the property this post's Lazy Pull row already claims. The cost is a per-target agent and a control channel, which neither this series' push design nor AWS's classic round-robin and least-outstanding-requests algorithms need.
* **Against Sparrow's late binding:** both are pull-shaped. Sparrow's probe, claim and cancel cycle happens per admission, at a published, measured cost under 9ms. The ALB Target Optimizer's signal is closer to a standing readiness declaration than a per-task probe, cheaper in principle and unmeasured in practice.
* **Against Borg's monolithic decider:** it avoids Borg's single-decider bottleneck and its failover gap entirely, since no single primary exists whose crash opens a window where a retry can't be told apart from a fresh request. It lacks Borg's decade-plus of published operational experience at extreme scale, including the failure modes Borg reports. A feature under a year old at this writing has not had the same adversarial real-world testing.
* **Against Omega's optimistic concurrency:** it avoids Omega's conflict-thrashing cost, since a target claims once and, by construction, has no second claimant to conflict with. Omega's published number, job wait time comparable to an optimized monolithic scheduler, has no published analogue here to compare against.
* **Against Mesos's resource offers:** the two are similar in spirit, since both invert control toward the resource holder and away from a central decider. Mesos's offers are resource slices a framework accepts or rejects. The ALB Target Optimizer's signals are binary readiness under a concurrency cap, a narrower vocabulary that needs no DRF-based offer allocation underneath it.
* **Against the Gateway API Inference Extension's rich-metric push:** both are push, and both decentralize the underlying state to the backend. Definition 6 routes on one signal, and the Kubernetes project routes on several. The simpler signal buys this series a smaller staleness surface that is easier to reason about, with one number to go stale where the other has several compounding.

> A real vendor shipping the architecture this post argued for is a meaningfully stronger signal than the post's reasoning alone. It still falls short of the independent, adversarial evaluation every academic system in this comparison has behind it. Citing the ALB Target Optimizer as confirmation that Lazy Pull is a viable design is fair. Citing it as proof that the design scales for free would overreach, and this post declines to make that claim on AWS's behalf.

**A third real system names a gap this comparison covers nowhere else.** The gap is what happens once a router has more than one signal to route on. The Kubernetes Gateway API Inference Extension is an open-source project under kubernetes-sigs {{ cite(ref="15", title="Kubernetes (2025). Introducing Gateway API Inference Extension") }}. It extends push routing with an "endpoint picker" that weighs signals from each model server, which the announcement lists as queue lengths, memory usage and loaded adapters, and routes to whichever backend they favor. This is still push, because the router decides. It is a richer push than Definition 6's single headroom fraction, with several signals where Definition 6 has one.

**What's confirmed.** The project is real and open source, and its primary source, the official kubernetes.io announcement, reports a benchmark. In its words, the extension delivers significantly lower p90 latency at higher request rates (500+ QPS), with throughput roughly on par with a standard Kubernetes Service. This post cites that claim as stated.

**What isn't confirmed.** The sources this post checked do not say whether the endpoint picker evaluates every backend exactly or samples a subset, the way Definition 6 does. That gap matters, because it is the question this post's {% katex() %}d{% end %}-sampling design turns on. Without an answer, this row's coordination cost at large fleet sizes is as unverified as the ALB Target Optimizer's.

**The gap it names, carried back into this series' machinery.** Definition 6 routes on one number, aggregate headroom. A real fleet serving disaggregated prefill and decode, the architecture [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) built the series around, has KV-cache locality as a second, independent signal. Routing a request to a node that lacks its prompt's cached prefix costs a real, avoidable recompute, the class of cost Ray Serve's prefix-cache routing (named above) exists to avoid. This series has never measured that gap. A production system built for the same architecture already has, and its answer is to route on more than headroom.

**Two real dimensions this comparison leaves out.** The first is fairness and priority policy. This comparison is about *where* a placement decision is made and *how stale* the information behind it is. It leaves aside *what order* competing tasks get served in once several are ready at once. A deadline-aware policy, earliest due time first as many batch schedulers work, is orthogonal to every entry above. Borg's priority and preemption tiers, or a proportional-share policy like DRF, could in principle sit on top of any of these architectures, centralized or not. This series has never checked whether a due-time policy composes with a decentralized, sampled information model as cleanly as it does with Borg's centralized queue. The second is transport. Every entry's latency, where a real number exists, already includes whatever RPC mechanism the source paper used, with no choice or optimization by this series. A faster transport, such as an async, zero-copy RPC path in place of a general-purpose framework, might move Sparrow's 9ms meaningfully, or scheduling logic might dominate the wire. That is a question about the implementation, apart from the architecture this comparison covers. Both questions stay open, because answering them needs inputs this post lacks: a specific fairness policy and a specific transport stack.

### Single Point of Execution

A design with exactly one authority deciding (Borg's active primary, or a hypothetical fully centralized version of Definition 6) buys something real and provable. It buys zero *decision staleness* by construction, since no second, concurrently computed decision exists for any one decision to have diverged from. That is the failure mode Definition 6's sampled routing can only bound. It leaves *state staleness* in place. The primary's knowledge of a node's real headroom is still exactly as old as the propagation delay from that node to the primary, the same physical quantity this series has called {% katex() %}\Delta{% end %} everywhere else. Centralizing removes the herding a stale *shared* snapshot creates when several decisions race off it concurrently. The primary's view of physical reality arrives no faster. Centralizing also buys a throughput ceiling. [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) quoted the Universal Scalability Law for its router: coordination cost that grows quadratically in {% katex() %}N{% end %}, where contention grows only linearly. The law applies with full force to a single decider handling *every* admission and every redline check fleet-wide, beyond routing alone. A design that serializes every decision through one process has a bottleneck whose cost grows faster than the fleet it coordinates, which is USL's prediction. Past some fleet size, the marginal node makes the system slower to decide.

### The Sharing Problem

A single authority is only as good as its view of the fleet, and getting that view costs something this series has computed once, for a smaller version of the same question, and has yet to pay. The telemetry-transport paragraph of [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) established that fine-grained per-task state ({% katex() %}h(t){% end %}, {% katex() %}S(t){% end %}) stays node-local by design in this series' architecture, with one aggregate number per node leaving it. A single central authority making placement decisions needs more than that aggregate. Borg's primary needs enough detail to bin-pack correctly, so the {% katex() %}O(N){% end %} channel this series has falls short. It needs something closer to the {% katex() %}O(N \cdot M){% end %} channel [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) explicitly avoided, paid continuously as an operating cost. Omega's answer (shared state, no single reader, optimistic retry with no serialized queue) sidesteps the single-decider bottleneck above but leaves this cost intact. It only removes the requirement that one process ingest it all sequentially. Mesos's answer is different in kind. Its center deliberately never sees enough to need the full picture. It offers coarse resource slices and lets frameworks decide with their better-informed views, trading placement optimality for a smaller sharing problem.

**What Omega's optimism is, and an eighth point it leaves open.** Omega's concurrency strategy is optimistic *concurrency control*. A scheduler computes a placement against a snapshot of shared state, then attempts to commit. A conflicting concurrent commit is detected, and the loser retries. That mechanism differs from a *conflict-free* replicated data type {{ cite(ref="18", title="Shapiro, M., Preguiça, N., Baquero, C. & Zawirski, M. (2011). Conflict-Free Replicated Data Types") }}, where updates are built so that any two replicas' states merge to the same result regardless of order. A CRDT needs no detection and no retry, because the operations of the underlying data structure commute by construction. For state that fits that shape (a monotonically growing set of claimed slots, a grow-only counter of admitted tasks), a CRDT-backed shared state pays no conflict cost at all, at the cost of supporting only operations that commute. A real "two schedulers both want this exact GPU" conflict doesn't commute, whatever data type holds it, and it still needs Omega's retry or a real consensus round underneath. That leaves an eighth, distinct point Omega's architecture does not occupy. It is coordination-free for the fraction of scheduling state that is commutative, and it falls back to Omega-style optimistic retry or Borg-style consensus only for the fraction that fails to commute. Whether a real fleet's scheduling state splits cleanly enough along that line to justify building two coordination mechanisms is the kind of question this post's Meta-Constraint discipline says to answer only with a real deployment's state-access pattern in hand.

### Primary-Secondary, for Scheduling and for Queuing Separately

These are two different problems this series has never had to distinguish, because it has no central scheduler and no queue today. **Scheduling** is the placement decision (which node runs this task), which Definition 6 already makes locally. **Queuing** is holding admitted work that is not yet placed until a decision can be made. This series' architecture has never needed such a backlog, because Definition 6 places every admission immediately, at arrival, against whichever {% katex() %}d{% end %} nodes it sampled. A centralized redesign reintroduces both, and each has a separate primary-secondary failure shape.

For **scheduling**, a single active decider needs replicas for availability, and Borg's Paxos-replicated primary is the standard answer. That buys survivability at the cost of a real gap during failover, since no scheduling decisions happen at all while a new leader is being elected. The CAP-theorem paragraph of [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) named this tradeoff for the *router*: block admissions during a partition, or fall back to local, possibly stale decisions. A fully centralized scheduler inherits the same choice, now for every admission fleet-wide, beyond the routing layer's slice of it.

The failure that matters here isn't the crash itself. Quorum replication already handles a clean crash: whatever was durably committed survives, and a new leader can resume from it. The gap sits one step later, in the narrow window *after* replication reaches quorum but *before* the client receives the acknowledgment:

{% mermaid() %}
sequenceDiagram
    participant N as Node (client)
    participant L as Leader
    participant Q as Quorum
    N->>L: Admission request
    L->>Q: Replicate decision
    Q-->>L: Quorum ack: decision is durable
    Note over L: Leader crashes here,<br/>before the ack reaches N
    Note over N: Request times out.<br/>Decision is durable, but N has no way to know that.
    N->>L: Retry, against the new leader
    Note over N,L: New leader cannot tell a fresh<br/>request from a retry of one already committed
    alt Treated as new
        Note over N: Double-scheduled: same task placed on two nodes
    else Treated as a duplicate
        Note over N: Silently dropped: the committed decision is never delivered
    end
{% end %}
*The decision is durable before the client is told so. A retry across that gap cannot be told apart from a fresh request, so it resolves to one of two silent failures: the same task placed twice, or a completed decision never delivered.*

The decision is durable, but the client doesn't know that. From its side, the request timed out, indistinguishable from never having landed at all. A reasonable retry against the new leader creates the risk, with no protocol bug involved. The new leader cannot tell "this is a fresh request" from "this is a retry of something that already committed." Retry, and the task may be double-scheduled, placed on two nodes, each unaware of the other. That is an at-least-once outcome this series has never needed, because it has no single decider whose acknowledgment a client can miss. Skip the retry, treating the timeout as a failure, and a request that succeeded gets abandoned. That is an at-most-once outcome with the same silent signature: a client that believes nothing started, and no entry anywhere saying otherwise. Each of this series' six mechanisms avoids this problem by construction, the same way Definition 4 avoids the eviction instability that Ao and coauthors prove for a different mechanism. No acknowledgment boundary exists to lose a client's certainty across, because no single decider issues one.

For **queuing**, the primary-secondary problem has a different shape. A centralized redesign would need a backlog of admitted work waiting for placement whenever the single decider can't keep up with the arrival rate. The question then becomes whether the *queue itself* survived with its ordering and contents intact, which is harder than asking whether a decision survived. A replicated queue's standby has to agree with the leader on exactly what is queued and in what order. The queue's state changes on every enqueue and dequeue, as well as on committed outcomes, which makes this a harder consistency problem than replicating a stream of decisions already made. Kafka's partition-leader model solves it in production. With acknowledgment only after the in-sync replicas confirm the write, it pays a real write-latency cost for durability before acknowledging an enqueue, the queuing equivalent of Borg's pre-commit replication cost for a scheduling decision.

> Every mechanism in this series sidesteps both problems by never having a single log to lose. Definition 4's redline is per node and stateless across nodes. Definition 6's routing decision, once made, is never revisited by a second authority. This was deliberate, and it is the reason the decentralized design was defensible from [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) onward. Centralizing buys staleness immunity at the cost of a failure mode, the gap during failover with the double-scheduling or silent-drop risk at its boundary. A design with no single decider cannot have that failure mode, because nothing plays the single decider's role for a failure to catch mid-decision.

### Where This Actually Lands

The answer is conditional, and the condition is checkable against two axes. The first axis is the comparison's: how expensive a suboptimal placement is, and how much the decision's overhead matters relative to how often it is made. Architectures built for high-throughput regimes with low stakes per decision (this series' design, Sparrow) trade placement optimality for near-zero coordination cost. Architectures built for decisions that are expensive to reverse (Borg, Omega) pay real coordination cost to avoid a bad placement in the first place. That is the generic version of the tradeoff. A generic axis alone would let this post land on "it depends" and never commit to a checkable claim, an evasion this series has refused everywhere else. The second axis is this series' specimen, and it resolves the generic tradeoff to a specific answer.

The workload this series defines has admission-time decisions on tasks that lock to a node once running, latency-sensitive at the moment of admission, with no existing centralized coordination infrastructure to amortize the cost against. For that workload, the decentralized design this series built, or Sparrow's late-binding refinement of it, dominates a fully centralized alternative. The staleness a centralized design would remove is bounded and already partly mitigated ({% katex() %}d=2{% end %} sampling, {% katex() %}\eta{% end %}-smoothed telemetry). The failover gap and the sharing cost a centralized design would introduce are real, nonzero costs this series has no machinery to absorb. The verdict flips cleanly under two conditions together. Correlated, fast-arriving bursts must be frequent enough that the staleness-driven herding named in the Model Scope of [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) is a recurring, measured incident cost. The same deployment must already run centralized coordination infrastructure for other reasons, such as a Borg-style or Kubernetes-style control plane managing the rest of the fleet. Then the marginal cost of adding scheduling to it is close to zero, far below the cost of building it from nothing. That second condition pulls this specimen toward the "expensive to reverse" regime named above, although each of its placement errors is cheap. Once a control plane exists for other reasons, the verdict flips on the *amortized* infrastructure cost dropping to near zero, more than on the cost of one bad placement.

The Meta-Constraint ROI test of [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) needs exactly the two numbers that condition turns on, incident frequency and marginal infrastructure cost. This post cannot supply either one for a reader's deployment, for the same reason it couldn't supply {% katex() %}C_{\text{workflow}}{% end %} for Knowledge. It can supply the condition, stated precisely enough to check.

## Model Scope and Failure Envelope

| Assumption | What it doesn't cover | What to check instead |
| :--- | :--- | :--- |
| A team is starting close to a clean slate | Migrating an existing system with ad hoc eviction already in place | Reconcile or replace what's already there before inserting Definition 4 underneath it |
| Every real system cited (Dynamo, Chiron, QLM, Arrow, HeteroScale...) works as described | None re-verified here, only inherited from the posts that first cited them | Check each project's current state directly before a build-vs-adopt decision |
| The build order avoids the composition gap of [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) | Only the one concrete failure mode this post could name, not "compose safely in general" | Treat the composition question as open, not closed |
| The dependency order is also a pacing guide | How long each stage takes, or how much can run in parallel | Sequence is a real constraint, and timing is a team-specific unknown |
| This post's reused cost figures transfer | A different model, different hardware, a different traffic mix | Re-derive each number against real measurements before trusting the comparison |

*Five assumption boundaries this post's engineering answers depend on, matching the five paragraphs below.*

**Most teams do not start from a clean slate.** This post's build order assumes one. A system that already has ad hoc eviction (LRU, size-based, something built years before this series existed) can't insert Definition 4's redline underneath it for free. The existing eviction logic needs to be reconciled with, or replaced by, Proposition 3's trigger before the emergency channel means what this post says it means. This post's dependency graph describes what a new build needs, in what order. Migrating an existing system is a different, harder problem this post doesn't address, and treating the two as the same task is the likeliest way this post's guidance gets misapplied.

**These answers are only as good as their sources.** The engineering answers here rest on citations and numbers. Beyond what [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md), [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md), [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) and [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) already checked, this post has independently verified none of the real systems named above. Dynamo, the vLLM Router, Chiron, QLM, inference-fleet-sim, Arrow, HeteroScale: every claim about what these systems do or cost is inherited from the post that first cited them, with no re-verification here. A team evaluating any of them for a build-or-adopt decision should check the current state of each project directly, because this post's summary cannot substitute for that check.

**This build order is unverified.** It restates the composition-safety gap named in [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md). An order that avoids the one concrete failure mode this post could name (the already-diverged-node gap at the admission boundary) makes a much narrower claim than a promise that these mechanisms compose safely in general. Whether the fleet pooling math, Proposition 3's eviction crossover and Definition 4's per-resource redline stay individually correct once running together, under real production load, is exactly as open after this post as it was before.

**The build order is a dependency ordering.** The order in "Building More Than One At Once" is unvalidated as a timeline against real engineering throughput. It states correctly that eviction needs the redline live before it can fire against a real trigger, and that fleet pooling needs eviction live before the admission boundary is survivable. It says nothing about how long each stage takes for a specific team or how much can run in parallel once a dependency is satisfied. Nor does it say whether a team with an existing system already has some stages half-built in an order this clean sequence never anticipated. The ordering is a real constraint, and the pacing belongs to each team.

**Every reused cost figure belongs to its original specimen.** None has been recomputed for a different one. A team with a different model, different hardware or a different traffic mix should re-derive the underlying numbers against its measurements. They include the {% katex() %}9.7\%{% end %} of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) and the {% katex() %}\$0.50{% end %} relocation cost of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md). They also include the {% katex() %}\beta\approx1.9{% end %} of [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md). Only then should it trust this post's engineering-cost comparisons, the same instruction every earlier post in this series gave about its numbers.

Before building any of the six mechanisms above, check which failure this series proved your system has. Some of the six problems may not apply.

* **Does your workload have all three Blood Oath properties, or only some?** The closing checklist of [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md) answers this.
* **Is a single resource the binding one, or does the multi-resource check of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) apply?**
* **Does your population include anything checkpointable, or is the eviction machinery of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) solving a problem you don't have?**
* **Do you run more than one node, and if so, does a real routing layer already exist** to make the fleet pooling saving real?
* **Before building any adaptive version of the above, has anyone measured what the static version gets wrong**, and what building and running the adaptive version would cost to find out? If the answer is no, that measurement, more than the adaptive machinery, is the next engineering task.

None of these questions has a universal right answer, which is why they work as a checklist. A team running a single node with light traffic has no business building Definition 6's fleet-pooling coordination layer, whatever this post's worked numbers say about its savings at scale, because it has no fleet to pool. A team running Blood Oath's exact workload, with no checkpointing infrastructure anywhere in reach, has no business skipping straight to Proposition 3's eviction machinery, because it has no relocatable state to evict. The six mechanisms in this post form no stack every deployment climbs in order. They are six independent answers to six independent questions. The one mistake this post warns against is building one of them without first checking that its question is the one a given system has.

## Nomenclature, Assembled Across This Series

This series accumulated more than forty symbols across six prior posts, reused on different clocks for different mechanisms. This table is for the moment a symbol looks familiar from an earlier post but its exact scale doesn't, a reference to check against now that everything in it has been defined.

<details>
<summary>Full symbol reference, grouped by domain, with the post that defines each one</summary>

**Capacity and demand**

| Symbol | Meaning | Defined in |
| :--- | :--- | :--- |
| {% katex() %}Q{% end %} | a provisioned capacity number | [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md) |
| {% katex() %}Q^*{% end %} | the true, correctly-specified optimal capacity | [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md) |
| {% katex() %}C_u, C_o{% end %} | underage cost, overage cost | [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md) |

**Workload shape**

| Symbol | Meaning | Defined in |
| :--- | :--- | :--- |
| {% katex() %}\alpha{% end %} | Pareto tail index (lower is heavier) | [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md) |
| {% katex() %}x_m{% end %} | Pareto minimum (scale parameter) | [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md) |
| {% katex() %}\lambda_h{% end %} | heavy-task arrival rate | [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md) |
| {% katex() %}E[S_h]{% end %}, {% katex() %}S_h{% end %} | mean heavy-task holding time, and the duration random variable itself | [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md) |
| {% katex() %}t^*{% end %} | crossover time: when the elapsed-time posterior overtakes a fixed classifier. [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) reuses the letter for its optimal eviction time, {% katex() %}\approx1{,}584{% end %}s for this specimen | [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md), Definition 1b, and [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) |
| {% katex() %}\sigma{% end %} | per-second growth rate of an accumulating resource (KV-cache, memory) | [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) |
| {% katex() %}L{% end %} (Proposition A's worked example) | the adversary's inflated job length, made arbitrarily large to prove no competitive ratio exists | [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md) |
| {% katex() %}L{% end %} (truncation ceiling) | a hard, enforced upper bound on task duration {% katex() %}S_r{% end %}, the opposite role from the {% katex() %}L{% end %} of [The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md): a bound, not an unbounded construct | [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md), [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) |
| {% katex() %}L{% end %} (attention-cost ratio) | transformer layer count (80, for this specimen's model): unrelated to either duration use above | [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md), Model Scope |

*{% katex() %}L{% end %} carries three unrelated meanings across this series: an adversarial construct that grows without bound ([The Newsvendor Problem Under a Heavy Tail](@/blog/2026-08-02/index.md)), and a real system's hard ceiling on how large a duration may get ([Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) and [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md), nearly the opposite role). The third is a model-architecture layer count with no time dimension at all, in the attention formula of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md). Each is used correctly in its context, and none transfers to another.*

**The physical control loop**

| Symbol | Meaning | Defined in |
| :--- | :--- | :--- |
| {% katex() %}H(t), \dot{H}(t){% end %} | physical headroom, and its derivative | Definition 2 of [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md#def-2) |
| {% katex() %}\hat{H}(t){% end %} | EWMA-smoothed headroom | [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md) |
| {% katex() %}\eta{% end %} | the redline's EWMA smoothing constant | [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md) |
| {% katex() %}H_{\min}{% end %} | reserved margin / redline threshold | [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md) |
| {% katex() %}T_{\text{scale}}{% end %} | autoscaling bridging window (cold-boot latency) | [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md) |
| {% katex() %}G{% end %} | bridging-window heavy-arrival count | Definition 2a of [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md#def-2a) |
| {% katex() %}\hat{\lambda}, \beta{% end %} | Knowledge phase's EWMA estimate of arrival rate, and its learning rate: distinct clock from {% katex() %}\eta{% end %} | [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md) |
| {% katex() %}\beta{% end %} (unrelated second use) | [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) reuses {% katex() %}\beta{% end %} for the square-root staffing law's excess-reserve coefficient (see Fleet and routing below), which is neither a learning rate nor this row group's {% katex() %}\beta{% end %} | [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) |
| {% katex() %}\tau(\eta){% end %} | the redline's EWMA settling time, {% katex() %}\approx-1/\ln(1-\eta){% end %} | [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md) |
| {% katex() %}\tau_\beta{% end %} | Knowledge phase's settling time, same formula applied to {% katex() %}\beta{% end %}, measured in bridging windows where {% katex() %}\tau(\eta){% end %} counts seconds | [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md) |
| {% katex() %}k{% end %} (Hill estimator) | number of extreme order statistics the tail-index estimate is fit against, not a sample size | [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md), Model Scope |

*Three different {% katex() %}\tau{% end %} symbols appear in this series, each a different quantity. {% katex() %}\tau(\eta){% end %} and {% katex() %}\tau_\beta{% end %} above are settling times, on two different clocks, for two different EWMAs. The unsubscripted {% katex() %}\tau{% end %} under Meta-constraint below is unrelated to either, a return-on-investment floor. Check which post a given {% katex() %}\tau{% end %} came from before assuming it is one of the other two. {% katex() %}k{% end %} has a second, unrelated meaning under Eviction below, a count of concurrent relocations, separate from the count of extreme observations.*

**Multi-resource**

| Symbol | Meaning | Defined in |
| :--- | :--- | :--- |
| {% katex() %}C_r{% end %} | capacity of resource {% katex() %}r{% end %} (GPU, memory, I/O) | Definition 4 of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md#def-4) |
| {% katex() %}h_r(t){% end %} | normalized headroom fraction for resource {% katex() %}r{% end %} | [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md), Definition 4 |
| {% katex() %}P{% end %} (in {% katex() %}M(A) = P + \sigma A{% end %}) | the fixed prompt-cache memory component, in GB | Proposition 2 of [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md#prop-4) |
| {% katex() %}P{% end %} (in the attention-cost ratio) | prompt length, in tokens: the same letter, a different quantity, used in a separate part of the same post | [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md), Model Scope |
| {% katex() %}N{% end %} (in the attention-cost ratio) | parameter count, 70 billion for this specimen's model, unrelated to fleet size {% katex() %}N{% end %} in [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md), a small integer | [Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md), Model Scope |

*[Multi-Resource Capacity and the Price of Anarchy](@/blog/2026-08-09/index.md) uses {% katex() %}P{% end %} for two different quantities in two separate sections, a memory size in one and a token count in the other. It also uses {% katex() %}N{% end %}, claimed below by [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) for fleet size, for a parameter count. Neither usage is wrong in its context. Check which post and which formula a given {% katex() %}P{% end %} or {% katex() %}N{% end %} sits inside before assuming it carries meaning from elsewhere.*

**Eviction**

| Symbol | Meaning | Defined in |
| :--- | :--- | :--- |
| {% katex() %}S(t){% end %} | a task's accumulated state (footprint) at elapsed time {% katex() %}t{% end %} | [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) |
| {% katex() %}V(t){% end %} | eviction value: the gain from evicting now over waiting one more instant, {% katex() %}c_{\text{opp}} + \tfrac{d}{dt}C_{\text{evict}} - h(t)C_{\text{evict}}{% end %} | Proposition 3 of [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md#prop-5) |
| {% katex() %}h(t){% end %} | hazard rate of a task's duration, {% katex() %}\alpha/t{% end %} on the Pareto branch {% katex() %}t\geq x_m{% end %} | [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md), Proposition 3 |
| {% katex() %}c_{\text{opp}}, c_0{% end %} | opportunity-cost rate, fixed relocation overhead | [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) |
| {% katex() %}\delta_0, B{% end %} | control-plane overhead per eviction, transfer bandwidth | [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) |
| {% katex() %}T_{\text{OOM}}(t), T_{\text{wait}}(t){% end %} | time until out-of-memory, time until the slowest pending transfer completes | the emergency eviction priority in [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md#prop-5c) |
| {% katex() %}k{% end %} (concurrent evictions) | number of relocations sharing the link bandwidth at once, unrelated to the {% katex() %}k{% end %} of [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md), a count of extreme observations | [Optimal Stopping at the Edge of a Limit Cycle](@/blog/2026-08-12/index.md) |

**Fleet and routing**

| Symbol | Meaning | Defined in |
| :--- | :--- | :--- |
| {% katex() %}N{% end %} | fleet size (node count) | [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) |
| {% katex() %}\beta{% end %} (square-root staffing) | the excess-reserve coefficient in {% katex() %}\beta\sqrt{\text{offered load}}{% end %}, converging to {% katex() %}\approx1.9{% end %}, unrelated to the Knowledge learning rate {% katex() %}\beta{% end %} of [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md) | [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) |
| {% katex() %}G_N{% end %} | fleet-wide bridging-window arrival count | fleet pooling in [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md#prop-6) |
| {% katex() %}H_{\min}^{\text{fleet}}{% end %} | pooled fleet-wide reserve | [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md), fleet pooling |
| {% katex() %}d{% end %} | nodes sampled per routing decision | Definition 6 of [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md#def-6) |
| {% katex() %}\Delta{% end %} | router's reaction latency / staleness interval | [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) |
| {% katex() %}\alpha{% end %} (Universal Scalability Law) | USL's contention coefficient in {% katex() %}C(N) = N/(1+\alpha(N-1)+\beta N(N-1)){% end %}, unrelated to this series' Pareto tail index, also {% katex() %}\alpha{% end %}, also used on the same page | [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) |
| {% katex() %}\beta{% end %} (Universal Scalability Law, third use) | USL's coherency-cost coefficient in the same formula, growing quadratically in {% katex() %}N{% end %}: a third, distinct {% katex() %}\beta{% end %}, neither the learning rate of [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md) nor the square-root-staffing coefficient of [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) above | [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) |

*[The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) is the one page in this series where {% katex() %}\alpha{% end %} carries two live meanings at once: this specimen's Pareto tail index, {% katex() %}2.2{% end %} throughout, and USL's contention coefficient, an unrelated quantity from an unrelated formula that reuses the letter. {% katex() %}\beta{% end %} reaches a third meaning on the same page, on top of the two disambiguated above: the Knowledge-phase learning rate of [The Phase MAPE-K Usually Skips](@/blog/2026-08-05/index.md), the square-root-staffing coefficient of [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md), and USL's coherency-cost term. Check which formula a given {% katex() %}\alpha{% end %} or {% katex() %}\beta{% end %} sits inside before assuming it carries meaning from elsewhere on the same page, let alone a different post.*

**Meta-constraint**

| Symbol | Meaning | Defined in |
| :--- | :--- | :--- |
| {% katex() %}C_{\text{workflow}}{% end %} | cost of running the adaptation machinery itself | [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) |
| {% katex() %}\Delta O{% end %} | drift cost avoided by adapting | [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) |
| {% katex() %}\tau{% end %} | the ROI floor a mechanism has to clear to be worth its cost | [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md) |
| {% katex() %}\theta{% end %} | how much sophistication a team buys into Knowledge's machinery, the free parameter Definition 7a's frontier is traced against | Definition 7a of [The Meta-Constraint This Series Never Priced](@/blog/2026-08-19/index.md#def-7a) |

</details>

{% cognitive_map(root="Building What Six Posts Only Proved") %}
{
  "groups": [
    {
      "theme": "From Proof to Build",
      "c": "mint",
      "points": [
        "A proof that a mechanism is correct under stated conditions does not say which component owns the check, what it costs to run, or in what order to build several of them. This post is the other half of six posts of proof.",
        "A closed door, proven closed, still has exactly three real engineering responses: accept the permanent cost of working around it, remove the property that closed it, or take the cheapest escape when the caller can tolerate it.",
        "The Physical Redline's arithmetic is negligible. The real engineering cost sits in the telemetry pipeline's timing and in scoping the demotion hook so it can never reach a task it was never granted authority over.",
        "A per-resource sidecar is a small, real build meant to sit alongside an adopted production scheduler, and its separable-resources assumption has to be re-derived the moment a real deployment couples resources on purpose for efficiency."
      ]
    },
    {
      "theme": "Eviction, Pooling, and the Missing Denominator",
      "c": "sky",
      "points": [
        "Eviction is a real, moderate engineering lift with a structural, short-of-proof safety argument behind it, set against a near-free alternative with no safety argument at all. The credited-headroom projection term is the piece most often skipped under time pressure and the most costly to skip.",
        "A breach deep enough to need several evictions has a cumulative deadline as well as per-candidate ones, and a control plane has to check that cumulative bound before defaulting to the fabric-safe but slower choice of running them one at a time.",
        "Fleet pooling's saving is real and computed, but the coordination component that realizes it is a new piece of infrastructure that needs availability engineering, a cost the underlying queueing math was never built to measure.",
        "The right response to an adaptive system's unmeasured overhead is to stage a fixed version behind two real logs and a calendared review date, so the return-on-investment test has both of the numbers it needs before anything expensive is built on faith."
      ]
    },
    {
      "theme": "Building in the Right Order",
      "c": "peach",
      "points": [
        "A downstream mechanism cannot be built correctly on top of an upstream one that is not yet in place, because its inputs depend on the upstream one's outputs. Every dependency in this series' machinery follows that rule on the construction side as well as the proof side.",
        "Building fleet pooling before eviction exists reproduces the gap <a href=\"/blog/asymptotically-ruined-part5-square-root-routing/\">The Square Root That Doesn't Cover Routing</a> named at the admission boundary: a redline breach on an already-diverged node with no lever left to pull, leaving admission refusal as the only response.",
        "Six build-or-don't-build questions collapse into one formal decision function: validate the mechanism causally, check whether the deployment actually has the problem, clear a real return-on-investment bar or a named exception, then check that nothing upstream is still missing.",
        "Two of the six mechanisms qualify for an exception to the standard bar only by a looser fit than the framework's numeric criteria require, and naming that looseness matters more than the exception."
      ]
    },
    {
      "theme": "The Centralization Question, Finally Asked",
      "c": "rose",
      "points": [
        "Every mechanism this series built decides locally, on a stale view, by construction, an architectural choice never argued for against the alternative until this post runs that comparison.",
        "Seven points in the same design space, six of them real, independently developed systems, run from a single authority holding a complete fleet-wide picture to a design that deliberately knows less so it never has to reconcile one. None of the six made the same choice as this series, and no two made the same choice as each other.",
        "A single decider buys zero decision staleness by construction but does nothing about physical propagation delay, and its coordination overhead grows faster than the fleet it coordinates, the scaling law <a href=\"/blog/asymptotically-ruined-part5-square-root-routing/\">The Square Root That Doesn't Cover Routing</a> quoted for its router.",
        "For the workload this series defines, the decentralized design already built dominates a fully centralized alternative. The verdict flips cleanly only under one stated, checkable condition: frequent correlated bursts as a measured incident cost, alongside centralized infrastructure that already exists for other reasons."
      ]
    }
  ]
}
{% end %}
<details>
<summary>Read the Cognitive Map as plain text</summary>

**From Proof to Build**

1. A proof that a mechanism is correct under stated conditions does not say which component owns the check, what it costs to run, or in what order to build several of them. This post is the other half of six posts of proof.
2. A closed door, proven closed, still has exactly three real engineering responses: accept the permanent cost of working around it, remove the property that closed it, or take the cheapest escape when the caller can tolerate it.
3. The Physical Redline's arithmetic is negligible. The real engineering cost sits in the telemetry pipeline's timing and in scoping the demotion hook so it can never reach a task it was never granted authority over.
4. A per-resource sidecar is a small, real build meant to sit alongside an adopted production scheduler, and its separable-resources assumption has to be re-derived the moment a real deployment couples resources on purpose for efficiency.

**Eviction, Pooling, and the Missing Denominator**

5. Eviction is a real, moderate engineering lift with a structural, short-of-proof safety argument behind it, set against a near-free alternative with no safety argument at all. The credited-headroom projection term is the piece most often skipped under time pressure and the most costly to skip.
6. A breach deep enough to need several evictions has a cumulative deadline as well as per-candidate ones, and a control plane has to check that cumulative bound before defaulting to the fabric-safe but slower choice of running them one at a time.
7. Fleet pooling's saving is real and computed, but the coordination component that realizes it is a new piece of infrastructure that needs availability engineering, a cost the underlying queueing math was never built to measure.
8. The right response to an adaptive system's unmeasured overhead is to stage a fixed version behind two real logs and a calendared review date, so the return-on-investment test has both of the numbers it needs before anything expensive is built on faith.

**Building in the Right Order**

9. A downstream mechanism cannot be built correctly on top of an upstream one that is not yet in place, because its inputs depend on the upstream one's outputs. Every dependency in this series' machinery follows that rule on the construction side as well as the proof side.
10. Building fleet pooling before eviction exists reproduces the gap [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) named at the admission boundary: a redline breach on an already-diverged node with no lever left to pull, leaving admission refusal as the only response.
11. Six build-or-don't-build questions collapse into one formal decision function: validate the mechanism causally, check whether the deployment actually has the problem, clear a real return-on-investment bar or a named exception, then check that nothing upstream is still missing.
12. Two of the six mechanisms qualify for an exception to the standard bar only by a looser fit than the framework's numeric criteria require, and naming that looseness matters more than the exception.

**The Centralization Question, Finally Asked**

13. Every mechanism this series built decides locally, on a stale view, by construction, an architectural choice never argued for against the alternative until this post runs that comparison.
14. Seven points in the same design space, six of them real, independently developed systems, run from a single authority holding a complete fleet-wide picture to a design that deliberately knows less so it never has to reconcile one. None of the six made the same choice as this series, and no two made the same choice as each other.
15. A single decider buys zero decision staleness by construction but does nothing about physical propagation delay, and its coordination overhead grows faster than the fleet it coordinates, the scaling law [The Square Root That Doesn't Cover Routing](@/blog/2026-08-16/index.md) quoted for its router.
16. For the workload this series defines, the decentralized design already built dominates a fully centralized alternative. The verdict flips cleanly only under one stated, checkable condition: frequent correlated bursts as a measured incident cost, alongside centralized infrastructure that already exists for other reasons.

</details>

---
<sup>[1]</sup> Verma, A., Pedrosa, L., Korupolu, M., Oppenheimer, D., Tune, E. & Wilkes, J. (2015). *Large-Scale Cluster Management at Google with Borg.* Proceedings of the Tenth European Conference on Computer Systems (EuroSys '15).

<sup>[2]</sup> The Kubernetes Authors. *Disruptions.* Kubernetes Documentation.

<sup>[3]</sup> CRIU Project. *Checkpoint/Restore In Userspace.*

<sup>[4]</sup> Netflix Technology Blog (2018). *Performance Under Load.*

<sup>[5]</sup> Uber Engineering (2023). *Cinnamon Auto-Tuner: Adaptive Concurrency in the Wild.* Uber Engineering Blog.

<sup>[6]</sup> Beyer, B., Jones, C., Petoff, J. & Murphy, N.R. (eds.) (2016). *Site Reliability Engineering: How Google Runs Production Systems*: "Handling Overload." O'Reilly Media.

<sup>[7]</sup> Ghodsi, A., Zaharia, M., Hindman, B., Konwinski, A., Shenker, S. & Stoica, I. (2011). *Dominant Resource Fairness: Fair Allocation of Multiple Resource Types.* Proceedings of the 8th USENIX Symposium on Networked Systems Design and Implementation (NSDI '11).

<sup>[8]</sup> The Kubernetes Authors. *Node-pressure Eviction.* Kubernetes Documentation.

<sup>[9]</sup> Envoy Proxy Documentation. *Supported Load Balancers: Least Request.*

<sup>[10]</sup> Google Cloud Blog & Netflix Technology Blog (2018). *Introducing Kayenta: An Open Automated Canary Analysis Tool from Google and Netflix.*

<sup>[11]</sup> Polyulya, Y. (2025). *The Constraint Sequence Framework.* e-mindset.space, 2025-12-27.

<sup>[12]</sup> Anyscale (2025). *Ray Serve: Advancing Flexibility with Async Inference, Custom Request Routing, and Custom Autoscaling.* Anyscale Blog.

<sup>[13]</sup> Ousterhout, K., Wendell, P., Zaharia, M. & Stoica, I. (2013). *Sparrow: Distributed, Low Latency Scheduling.* Proceedings of the 24th ACM Symposium on Operating Systems Principles (SOSP '13).

<sup>[14]</sup> Amazon Web Services (2025). *Application Load Balancer Target Optimizer.* AWS What's New, November 20, 2025. AWS re:Invent 2025 session NET336, "Load Balancing Evolved: ALB Target Optimizer."

<sup>[15]</sup> Kubernetes (2025). *Introducing Gateway API Inference Extension.* Kubernetes Blog, June 5, 2025.

<sup>[16]</sup> Hindman, B., Konwinski, A., Zaharia, M., Ghodsi, A., Joseph, A.D., Katz, R., Shenker, S. & Stoica, I. (2011). *Mesos: A Platform for Fine-Grained Resource Sharing in the Data Center.* Proceedings of the 8th USENIX Symposium on Networked Systems Design and Implementation (NSDI '11).

<sup>[17]</sup> Schwarzkopf, M., Konwinski, A., Abd-El-Malek, M. & Wilkes, J. (2013). *Omega: Flexible, Scalable Schedulers for Large Compute Clusters.* Proceedings of the 8th ACM European Conference on Computer Systems (EuroSys '13).

<sup>[18]</sup> Shapiro, M., Preguiça, N., Baquero, C. & Zawirski, M. (2011). *Conflict-Free Replicated Data Types.* Proceedings of the 13th International Symposium on Stabilization, Safety, and Security of Distributed Systems (SSS '11).

