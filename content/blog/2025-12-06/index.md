+++
authors = ["Yuriy Polyulya"]
title = "Why GPU Quotas Kill Creators Before Content Flows"
description = "While demand-side latency is being solved, supply infrastructure has to be ready, because fast delivery of nothing is still nothing. GPU quotas decide whether a creator waits seconds or hours for a video to go live, and raw GPU speed matters far less. This constraint needs investment before it binds, so the creator pipeline is ready on the day the protocol migration completes."
date = 2025-12-06
updated = 2026-12-22
slug = "microlearning-platform-part3-creator-pipeline"

[taxonomies]
tags = ["capacity-planning", "optimization", "trade-offs"]
series = ["engineering-platforms-at-scale"]

[extra]
toc = false
series_order = 3
series_title = "Engineering Platforms at Scale: The Constraint Sequence"
series_description = "In distributed systems, solving the right problem at the wrong time is an expensive way to die. Most teams have been to the optimization buffet, tuning whatever looks tasty until things feel 'good enough'. Systems fail in a specific order, and each constraint gives a platform a limited window to act. A well-built system reveals its own bottleneck. If yours does not, that is the first constraint to solve."

+++

You've fixed the demand side: videos load in under 300ms and users swipe without waiting, yet creators are still leaving.

A platform that streams instantly still has nothing to show if the upload pipeline drives creators away before their content exists.

Marcus uploads his tutorial and waits two minutes, then five, then opens YouTube in another tab. Without creators there is no content, and without content latency optimization is irrelevant. [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md) and [Why Protocol Choice Locks Physics For Years](@/blog/2025-11-29/index.md) solved how fast Kira gets her video. This post solves whether Marcus sticks around to make it.

"But wait," says the careful engineer, "Theory of Constraints says focus on the active bottleneck. Demand is still active, so why discuss supply now?" GPU quota provisioning takes weeks, and that settles it. If you wait until demand is solved to start supply-side infrastructure, creators experience delays during the transition. The investment is strategic preparation, made ahead of need because the lead time demands it.

---

## Prerequisites: When This Analysis Applies

This creator pipeline analysis matters in two scenarios:

**Scenario A: Preparing the next constraint** (recommended at 3M DAU)
- **Demand-side actively being solved**: Protocol migration underway, p95 <300ms achievable after migration completes
- **Supply will become the constraint**: When demand improves, creator churn becomes the limiting factor
- **Lead time required**: GPU quota provisioning takes 4-8 weeks, so start now and the infrastructure is ready in time
- **Capital available**: Can invest $38K/month without slowing protocol migration

**Scenario B: Supply is already the active constraint** (applies at higher scale)
- **Demand-side latency solved**: Protocol choice made, p95 <300ms achieved
- **Supply is the active constraint**: Creator churn >5%/year from upload experience, encoding queue >30s p95
- **Volume justifies complexity**: >10M DAU where supply-side ROI approaches 3x threshold

Common requirements for both scenarios:
- **Creator ratio meaningful**: >0.5% of users create content (>5,000 active creators at 1M DAU)
- **Budget exists**: Infrastructure budget can absorb $38K/month creator pipeline costs

If ANY of these holds, skip this analysis:

- **Demand-side unsolved AND not in progress**: If p95 latency >300ms and no migration planned, users abandon before seeing creator content. Fix protocol first.
- **Supply not constrained AND won't be soon**: If creator churn <3%/year and encoding queue <15s, and you're not scaling rapidly, defer this investment.
- **Early-stage (<500K DAU)**: Simple encoding (CPU-based, 2-minute queue) is sufficient for PMF validation
- **Low creator ratio (<0.3%)**: Platform is focused on consumption more than on creators. Different economics apply.
- **Limited budget (<$20K/month)**: Accept slower encoding, defer real-time analytics

### Pre-Flight Diagnostic

**The Diagnostic Question:** "If encoding completed in <30 seconds tomorrow (magic wand), would creator churn drop below 3%?"

If you can't confidently answer YES, encoding latency is NOT your constraint. Three scenarios where creator pipeline optimization wastes capital:

**1. Monetization drives churn more than encoding does**
- Signal: Creators leave for platforms with better revenue share, whatever the encoding speed
- Reality check: YouTube pays $3-5 CPM, your platform pays $1.29/1K views. Speed won't fix economics.
- Example: Vine had instant publishing but died because creators couldn't monetize. TikTok learned this, and its Creator Fund launched within 2 years of US expansion.

**2. Content quality is the constraint**
- Signal: Top 10% of creators have <2% churn; bottom 50% have >15% churn
- Reality check: Fast encoding of bad content is still bad content. The algorithm surfaces quality over recency.
- Action: Invest in creator education and content tools before encoding infrastructure.

**3. Audience discovery is broken**
- Signal: New creator videos get <100 views in first week regardless of encoding speed
- Reality check: If the recommendation system doesn't surface new creators, they leave. Twitch streamers quit because nobody watches, and encoding rarely enters into it.
- Action: Fix cold-start recommendation before optimizing upload pipeline.

### Applying the Four Laws Framework

<style>
#tbl_four_laws_creator + table th:first-of-type { width: 15%; }
#tbl_four_laws_creator + table th:nth-of-type(2) { width: 50%; }
#tbl_four_laws_creator + table th:nth-of-type(3) { width: 35%; }
</style>
<div class="illustrative">

<div id="tbl_four_laws_creator"></div>

| Law | Application to Creator Pipeline | Result |
| :--- | :--- | :--- |
| **1. Universal Revenue** | \\(\Delta R = \text{Creators Lost} \times \text{Content Multiplier} \times \text{ARPU}\\). At 3M DAU: 1,500 creators x 10K views x $0.0573 = $859K/year | $859K/year protected @3M DAU (scales to $14.3M @50M DAU) |
| **2. Weibull Model** | Creator patience follows different curve than viewer patience. Encoding >30s triggers "broken" perception, and >2min triggers platform abandonment. | 5% annual creator churn from poor upload experience |
| **3. Theory of Constraints** | Supply becomes binding AFTER demand-side latency solved. At 3M DAU, latency (Mode 1) is still the active constraint per [Why Protocol Choice Locks Physics For Years](@/blog/2025-11-29/index.md). GPU quotas (Mode 3) investment **prepares the next constraint** while the current one is being solved. | Sequence: Latency to Protocol to **GPU Quotas** to Cold Start. Invest in Mode 3 infrastructure while Mode 1/2 migration is underway. |
| **4. ROI Threshold** | Pipeline cost $38.6K/month vs $859K/year protected = 1.9x ROI @3M DAU. Becomes 2.3x @10M DAU, 2.8x @50M DAU. | Below 3x threshold at all scales at the budgeted design-point cost, so this is a strategic investment that the 3x rule alone does not justify. |

</div>

**Scale-dependent insight:** At 3M DAU, creator pipeline ROI is 1.9x (below 3x threshold). Why invest when latency is still the active constraint?

Theory of Constraints allows **preparing** the next constraint while solving the current one when:
1. **Current constraint is being addressed**: Protocol migration (Mode 2) is underway, so demand-side will be solved
2. **Lead time exists**: GPU quota provisioning takes 4-8 weeks, and supply-side infrastructure must be ready BEFORE demand-side completes, or creators experience delays the moment demand improves
3. **Capital is not diverted**: $38K/month pipeline cost ($0.46M/year) is 16% of the $2.90M protocol investment, a manageable parallel spend that doesn't slow protocol migration

**Solving** a non-binding constraint destroys capital. **Preparing** the next constraint prevents it from becoming a bottleneck when the current constraint clears.

- If capital-constrained: Defer, and focus 100% on protocol migration. Accept that creators will experience delays when demand-side clears until supply-side catches up.
- If capital-available: Proceed, so creator infrastructure is ready when protocol migration completes. No gap between demand improvement and supply capability.

---

**Scale context from [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md):**
- 3M DAU baseline, scaling to 50M DAU target
- $0.0573/day ARPU (blended freemium)
- Creator ratio: 1.0% at 3M DAU = 30,000 creators
- Creator ratio: 1.0% at 50M DAU = 500,000 creators
- 5% annual creator churn from poor upload experience (hypothesized: no platform publicly reports encoding-attributed churn, and the actual rate requires instrumentation)
- 1 creator = 10,000 views of content consumption per year. Derivation: an average creator produces 50 videos/year x 200 views/video = 10,000 views. The 200 views/video reflects a microlearning niche platform, far below YouTube scale, where mid-tier creators average 5K-20K views per video.

**The creator experience problem:**

Marcus finishes recording a tutorial and hits upload. How long until his video is live and discoverable? On YouTube, the answer is "minutes to hours." For a platform competing for creator attention, every second matters. If Marcus waits 10 minutes for encoding while his competitor's video goes live in 30 seconds, he learns where to upload next.

**The goal:** Sub-30-second Upload-to-Live Latency (supply-side). This is distinct from the 300ms Video Start Latency (demand-side) analyzed in [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md) and [Why Protocol Choice Locks Physics For Years](@/blog/2025-11-29/index.md). The terminology distinction matters:

| Metric | Target | Perspective | Measured From | Measured To |
| :--- | :--- | :--- | :--- | :--- |
| Video Start Latency | <300ms p95 | Viewer (demand) | User taps play | First frame rendered |
| Upload-to-Live Latency | <30s p95 | Creator (supply) | Upload completes | Video discoverable |

The rest of this post derives what sub-30-second Upload-to-Live Latency requires:

1. **Direct-to-S3 uploads**: Bypass app servers with presigned URLs
2. **GPU transcoding**: Hardware-accelerated encoding for ABR (Adaptive Bitrate) quality variants
3. **Cache warming**: Pre-position content at edge locations before first view
4. **ASR captions**: Automatic Speech Recognition for accessibility and SEO
5. **Real-time analytics**: Creator feedback loop under 30 seconds

### Creator Patience Model (Adapted Weibull)

The viewer Weibull model from [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md) doesn't apply to creators, who operate on different timescales with different tolerance thresholds. This section derives a creator-specific patience model.

Creator patience differs fundamentally from viewer patience. Viewers abandon in milliseconds (Weibull \\(\lambda=3.39\\)s, \\(k=2.28\\) from [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md#weibull-survival-analysis)). Creators tolerate longer delays but have hard thresholds:

{% katex(block=true) %}
\begin{aligned}
F_{\text{creator}}(t) &= \begin{cases}
0 & t < 30\text{s (acceptable)} \\
0.05 & 30\text{s} \leq t < 60\text{s (minor frustration)} \\
0.15 & 60\text{s} \leq t < 120\text{s (frustrated)} \\
0.65 & 120\text{s} \leq t < 300\text{s (likely to abandon)} \\
0.95 & t \geq 300\text{s (platform comparison triggered)}
\end{cases}
\end{aligned}
{% end %}

**Threshold derivation:**
- **<30s**: YouTube typically makes SD quality available in 1-3 minutes, and full HD processing takes 5-15 minutes. A sub-30s target for a 60s microlearning video at initial quality is ambitious but achievable, because the videos are short-form.
- **30-60s**: Creator notices delay but continues. 5% open competitor tab.
- **60-120s**: "This is slow" perception. 15% actively comparing alternatives.
- **120-300s**: "Something is wrong" perception. 65% search alternatives.
- **>300s**: Platform comparison triggered. 95% will try competitor for next upload.

**Mathematical connection to viewer Weibull:**

The step function above is a simplification. The working hypothesis is that creators exhibit modified Weibull behavior with much higher \\(\lambda\\) (tolerance) but sharper \\(k\\) (threshold effect):

{% katex(block=true) %}
F_{\text{creator}}(t; \lambda_c, k_c) = 1 - \exp\left[-\left(\frac{t}{\lambda_c}\right)^{k_c}\right], \quad \lambda_c = 90\text{s}, \; k_c = 4.5
{% end %}

**These parameters are hypothesized. No data has been fitted to them.** The high \\(k_c = 4.5\\) (vs viewer \\(k_v = 2.28\\)) models the "cliff" behavior: creators tolerate delays up to a threshold and then abandon rapidly, while viewers decay gradually. The actual values require instrumentation of creator upload flows. The step function thresholds (0%/5%/15%/65%/95%) are UX heuristics and were never measured.

### Technical Bridge: Viewer vs Creator Patience Distributions

The series uses two Weibull models: the viewer model (\\(\lambda_v = 3.39\\)s, \\(k_v = 2.28\\)) derived in [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md#the-math-framework), and the creator model introduced above. This section clarifies why the parameters differ.

**Notation (subscripts distinguish cohorts):**

<div class="illustrative">

| Symbol | Viewer (Demand-Side) | Creator (Supply-Side) |
| :--- | :--- | :--- |
| \\(\lambda\\) (scale) | \\(\lambda_v = 3.39\\)s | \\(\lambda_c = 90\\)s |
| \\(k\\) (shape) | \\(k_v = 2.28\\) | \\(k_c = 4.5\\) |
| Latency type | Video Start (100ms to 1s) | Upload-to-Live (30s to 300s) |
| Behavior | Gradual decay | Cliff at threshold |

</div>

**Why Different Shape Parameters (\\(k_v\\) vs \\(k_c\\))?**

The shape parameter \\(k\\) in the Weibull distribution controls how the hazard rate evolves over time:

{% katex(block=true) %}
h(t; \lambda, k) = \frac{k}{\lambda}\left(\frac{t}{\lambda}\right)^{k-1}
{% end %}

- \\(k = 1\\): Constant hazard (exponential distribution, memoryless)
- \\(1 < k < 3\\): **Gradual acceleration** (viewers: \\(k_v = 2.28\\))
- \\(k > 3\\): **Cliff behavior** (creators: \\(k_c = 4.5\\))

The behavioral mechanism behind the divergence is that viewers make *repeated, low-stakes* decisions. Each video start is one of ~20 a day, and a slow load costs seconds. Impatience accumulates gradually because the cost of waiting scales linearly with time. Creators face the opposite structure, because uploading is *infrequent and high-investment*: producing a 60-second video involves recording, editing, and uploading, so the sunk cost is already significant before the wait begins. Creators tolerate substantial delay because they've committed effort, but they maintain a mental reference point (typically set by competing platforms) beyond which the delay signals infrastructure inadequacy. Once that reference point is crossed, the decision flips from "wait" to "evaluate alternatives", producing the sharp hazard acceleration that \\(k_c = 4.5\\) captures. In survival analysis terms, the viewer process has moderate positive duration dependence (hazard rises as \\(t^{1.28}\\)). The creator process has strong positive duration dependence (hazard rises as \\(t^{3.5}\\)), because the underlying decision fires at a threshold.

**Hazard Rate Comparison:**

{% katex(block=true) %}
\begin{aligned}
h_v(t) &= \frac{2.28}{3.39}\left(\frac{t}{3.39}\right)^{1.28} \quad \text{(viewers: gradual acceleration)} \\[8pt]
h_c(t) &= \frac{4.5}{90}\left(\frac{t}{90}\right)^{3.5} \quad \text{(creators: cliff at threshold)}
\end{aligned}
{% end %}

<div class="illustrative">

| Time Point | Viewer \\(h_v(t)\\) | Creator \\(h_c(t)\\) | Interpretation |
| :--- | :--- | :--- | :--- |
| \\(t = 0.3\lambda\\) | 0.14/s | 0.0007/s | Viewers already at risk, creators safe |
| \\(t = 0.7\lambda\\) | 0.43/s | 0.014/s | Viewers accelerating, creators still safe |
| \\(t = 1.0\lambda\\) | 0.67/s | 0.05/s | Viewers in danger zone, creators notice |
| \\(t = 1.3\lambda\\) | 0.94/s | 0.13/s | Viewers abandoning, creators frustrated |
| \\(t = 1.5\lambda\\) | 1.13/s | 0.21/s | **Cliff**: Creator hazard now rising rapidly |

</div>

At \\(t = \lambda\\) (characteristic tolerance), viewers have already accumulated significant risk (\\(F_v(\lambda_v) = 63.2\\%\\)), while creator hazard is still low in absolute terms because their tolerance threshold is 90s against the viewers' 3.4s. Both CDFs equal 63.2% at their respective \\(\lambda\\) by definition, but the high \\(k_c = 4.5\\) shape means creator hazard stays near zero until approaching 90s, then spikes rapidly.

**Connecting Logistic Regression (\\(\hat{\beta}\\)) to Weibull (\\(k\\))**

The viewer analysis in [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md) establishes causality via within-user fixed-effects logistic regression (\\(\hat{\beta} = 0.73\\)). How does this relate to the Weibull shape parameter?

The logistic coefficient \\(\hat{\beta}\\) measures the log-odds increase in abandonment when latency exceeds a threshold (300ms). The Weibull \\(k\\) parameter measures how rapidly hazard accelerates with time. They capture related but distinct phenomena. At abandonment probabilities under 1%, the odds ratio and the probability ratio nearly coincide, which is why the logistic line below is written as a ratio of probabilities:

{% katex(block=true) %}
\begin{aligned}
\text{Logistic (threshold effect):} \quad & \log\left(\frac{P(\text{abandon}|t > 300\text{ms})}{P(\text{abandon}|t < 300\text{ms})}\right) = \hat{\beta} = 0.73 \\[8pt]
\text{Weibull (continuous hazard):} \quad & \frac{h(t_2)}{h(t_1)} = \left(\frac{t_2}{t_1}\right)^{k-1}
\end{aligned}
{% end %}

**Approximate relationship:** For viewers at the 300ms threshold:

{% katex(block=true) %}
\exp(\hat{\beta}) = 2.1 \approx \left(\frac{F_v(0.35\text{s})}{F_v(0.25\text{s})}\right) = \frac{0.00563}{0.00262} = 2.15 \quad \checkmark
{% end %}

The logistic \\(\hat{\beta}\\) is consistent with Weibull \\(k_v = 2.28\\) at the 300ms decision boundary. Both models agree: viewers are approximately 2x more likely to abandon above threshold.

**Revenue at Risk Profiles: Viewer vs Creator**

The different patience distributions create fundamentally different revenue risk profiles:

| Dimension | Viewer (Demand-Side) | Creator (Supply-Side) |
| :--- | :--- | :--- |
| **Frequency** | High (every video start, ~20/day) | Low (per upload, ~1.5/week for active creators) |
| **Threshold** | Low (300ms feels slow) | High (30s is acceptable, 120s triggers comparison) |
| **Hazard profile** | Gradual acceleration (\\(k_v = 2.28\\)) | Cliff behavior (\\(k_c = 4.5\\)) |
| **Time scale** | Milliseconds (100ms to 1,000ms) | Minutes (30s to 300s) |
| **Revenue mechanism** | Direct: \\(\Delta R_v = N \cdot \Delta F_v \cdot r \cdot T\\) | Indirect: \\(\Delta R_c = C_{\text{lost}} \cdot M \cdot r \cdot T\\) |
| **Multiplier** | 1x (one user = one user) | 10,000x (one creator = 10K views/year) |
| **Sensitivity** | Every 100ms compounds | Binary: <30s OK, >120s triggers churn |
| **Recovery** | Next session (high frequency) | Platform switch (low frequency, high switching cost) |

**Revenue at Risk Formula Comparison:**

{% katex(block=true) %}
\begin{aligned}
R_{\text{at-risk}}^{\text{viewer}} &= \underbrace{N}_{\text{DAU}} \cdot \underbrace{T}_{\text{365 days}} \cdot \underbrace{\int_{t_1}^{t_2} f_v(t) \, dt}_{\text{abandonment mass}} \cdot \underbrace{r}_{\text{ARPU/day}} \\[12pt]
R_{\text{at-risk}}^{\text{creator}} &= \underbrace{N \cdot \rho}_{\text{creators}} \cdot \underbrace{T}_{\text{365 days}} \cdot \underbrace{\int_{t_1}^{t_2} f_c(t) \, dt}_{\text{churn mass}} \cdot \underbrace{M \cdot r}_{\text{content multiplier × ARPU}}
\end{aligned}
{% end %}

where \\(\rho = 0.01\\) (1% creator ratio) and \\(M = 10{,}000\\) views/creator/year.

**Worked Example: 100ms Viewer Improvement vs 30s Creator Improvement**

*Viewer optimization (370ms → 270ms):*
{% katex(block=true) %}
\Delta R_v = 3\text{M} \times 365 \times [F_v(0.37) - F_v(0.27)] \times \$0.0573 = 3\text{M} \times 365 \times 0.00327 \times 0.0573 = \$205\text{K/year}
{% end %}

*Creator optimization (90s → 60s):*

Moving from 90s encoding (Tier 3: 60-120s) to just under 60s (Tier 2: 30-60s) reduces incremental creator loss from 225 to 75 creators per year. That saves 150 creators x 10K views x $0.0573 = **$86K/year** (see tier table below).

**Interpretation:** A 100ms viewer improvement ($205K/year) has approximately 2.4x the revenue impact of a 30s creator improvement ($86K/year). Creator improvements have asymmetric upside, though: crossing the 120s cliff (Tier 4) saves $559K/year, more than double the viewer optimization value. Viewer optimization is about compounding small gains across billions of sessions. Creator optimization is about preventing cliff-edge churn events that cascade through the content multiplier.

Viewer patience (\\(k_v = 2.28\\)) and creator patience (\\(k_c = 4.5\\)) require different optimization strategies:

**Viewers:** Optimize continuously. Every 100ms matters because hazard accelerates gradually. Invest in protocol optimization, edge caching, and prefetching, because the gains compound across high-frequency sessions.

**Creators:** Optimize to threshold. Sub-30s encoding is parity, and >120s is catastrophic. Binary investment decision: either meet the 30s bar or accept 5%+ annual churn. Improvements inside one band (90s → 70s) have no value under the step-function tiers, because both times fall in the same 15% band. The worked example above pays only because it crosses the 60s edge.

The viewer analysis's within-user \\(\hat{\beta} = 0.73\\) validates viewer latency as causal. The creator model in this post requires separate causality validation (within-creator odds ratio). Don't assume viewer causality transfers to creators: the populations, mechanisms and confounders all differ.

**Revenue impact per encoding delay tier:**

<div class="illustrative">

| Encoding Time | \\(F_{\text{creator}}\\) | Creators Lost @3M DAU | Content Lost | Annual Revenue Impact |
| :--- | :--- | :--- | :--- | :--- |
| <30s (target) | 0% (baseline) | 0 | 0 views | Baseline: no incremental churn at target encoding speed |
| 30-60s | 5% | 75 | 750K views | $43K/year |
| 60-120s | 15% | 225 | 2.25M views | $129K/year |
| >120s | 65% | 975 | 9.75M views | $559K/year |

</div>

### The Double-Weibull Trap: When Supply Cliff Triggers Demand Decay

The table above quantifies **direct** creator loss. But creator loss has a second-order effect: reduced content catalog degrades viewer experience, triggering the *viewer* Weibull curve. This compounding failure mode, where the output of one Weibull becomes the input to another, is the "Double-Weibull Trap."

**Stage 1: Creator Cliff (\\(k_c = 4.5\\))**

At 120s encoding delay, the creator cliff activates:

{% katex(block=true) %}
F_c(120\text{s}) = 1 - \exp\left[-\left(\frac{120}{90}\right)^{4.5}\right] = 1 - \exp(-3.65) = 0.974 \quad (97.4\% \text{ abandon})
{% end %}

The loss arrives as a phase transition, with no gradual bleed beforehand. At 60s encoding: \\(F_c = 14.9\\%\\). At 90s: \\(F_c = 63.2\\%\\). At 120s: \\(F_c = 97.4\\%\\). A 33% increase in encoding time from \\(\lambda_c\\) to 120s causes abandonment to jump from 63% to 97%. The \\(k_c = 4.5\\) shape produces this binary behavior: safe or catastrophic, with a narrow transition band around \\(\lambda_c = 90\\)s.

**Stage 2: Content Gap**

Each lost creator eliminates 10,000 views/year of content. At 3M DAU, a queue spike to 120s hits the 1,500 creators at risk from upload experience (5% of 30,000, the base of the tier table above). The calculation uses the step function's 65% rate, and the Weibull form above would put it at 97.4%:

{% katex(block=true) %}
\begin{aligned}
\text{Creators lost (annual churn)} &= 1{,}500 \times 0.65 = 975 \text{ creators} \\
\text{Content gap} &= 975 \times 10{,}000 = 9{,}750{,}000 \text{ views/year removed}
\end{aligned}
{% end %}

The Content Gap builds up over weeks as lost creators stop uploading. But because GPU quota provisioning takes 4-8 weeks (see "GPU Quota Management" below), the gap persists for at least one provisioning cycle.

**Stage 3: Viewer Cold Start Cascade (\\(k_v = 2.28\\))**

Reduced content catalog pushes more viewers into cold start territory (Check #4, Product-Market Fit, in [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md#platform-death-decision-logic)). New users in content-depleted categories get generic recommendations where returning users get personalized paths:

{% katex(block=true) %}
\begin{aligned}
\text{Affected sessions} &= 9{,}750{,}000 \text{ views} \times 0.40 \text{ (cold start churn rate)} \\
&= 3{,}900{,}000 \text{ sessions with degraded experience} \\[8pt]
\text{Revenue lost (indirect)} &= 3{,}900{,}000 \times \$0.0573 = \$223{,}470\text{/year (per churn cycle)}
\end{aligned}
{% end %}

At 3M DAU, the indirect effect adds $223K to the $559K direct loss. Both terms scale with DAU, so the amplification stays at 1.40x:

<div class="illustrative">

| Scale | Direct Creator Loss | Indirect Viewer Loss | Compound Total | Amplification |
| :--- | ---: | ---: | ---: | ---: |
| 3M DAU | $559K | $223K | $782K | 1.40x |
| 10M DAU | $1.86M | $745K | $2.61M | 1.40x |
| 50M DAU | $9.32M | $3.72M | $13.04M | 1.40x |

</div>

**Why even the 1.40x amplification understates the risk:**

Two mechanisms push the real loss above it:

1. **The cliff makes it correlated.** Independent failures average out. But a GPU quota exhaustion event hits *all* creators simultaneously, converting a year of churn into a burst event. If 975 creators churn in one week, where the table above spreads them across a year, the Content Gap concentrates into a 4-week hole. The cold start penalty then hits new users during a period with no fresh content in affected categories.

2. **The provisioning lag creates hysteresis.** GPU provisioning takes 4-8 weeks. Creator churn triggers in days. The gap between "creator leaves" and "capacity restored" means the Content Gap persists even after encoding times recover, because the *creators* don't come back: they've switched platforms (high switching cost, low return probability).

**Risk Heat Map: Joint Failure Surface**

{% mermaid() %}
graph TD
    subgraph "The Double-Weibull Trap"
        C["Creator Churn<br/>(Supply Cliff)<br/>k=4.5"] -->|Reduced Catalog| G["Content Gap<br/>(Missing Videos)"]
        G -->|Cache Misses| V["Viewer Churn<br/>(Demand Gradient)<br/>k=2.28"]
    end

    subgraph "Failure Zones"
        Z1["Operating Target<br/>(<60s Encode, <200ms Load)"]
        Z2["Demand Gradient<br/>(Slow Load, Fast Encode)"]
        Z3["Supply Cliff<br/>(Fast Load, Slow Encode)"]
        Z4["Compound Failure<br/>(Slow Load, Slow Encode)"]
    end

    Z3 -.->|Triggers| G
    Z4 -.->|Accelerates| V

    style C fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style V fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style Z4 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

{{ risk_matrix(
    title="Double-Weibull Risk Surface",
    x_axis="Encoding Latency: Safe (30s) <──────> Cliff (120s+)",
    y_axis="Video Start Latency: Safe (100ms) <──────> Degraded (400ms+)",
    q1_title="COMPOUND FAILURE",
    q1_body="Both curves active.<br>Creator cliff + viewer degradation.<br>Non-linear loss.",
    q2_title="SUPPLY CLIFF",
    q2_body="Creator k=4.5 dominates.<br>Binary risk, no graceful degradation.",
    q3_title="OPERATING TARGET",
    q3_body="Both below threshold.<br>Under 0.16M/year at risk.",
    q4_title="DEMAND GRADIENT",
    q4_body="Viewer k=2.28 active.<br>Gradual, optimizable, predictable ROI."
) }}

Revenue at risk adds the two curves at 3M DAU. The creator part is the tier table above times the 1.40x Double-Weibull amplification: $60K for 30-60s, $180K for 60-120s and $782K above 120s. The viewer part is 3M x 365 x \\(F_v(t)\\) x $0.0573 at the video start latency: $99K at 200ms and $478K at 400ms.

<div class="illustrative">

| Zone | Encoding | Video Start | Revenue at Risk @3M | Dominant Curve | Optimization Strategy |
| :--- | :--- | :--- | ---: | :--- | :--- |
| **Operating Target** | <60s | <200ms | <$0.16M | Neither | Maintain and monitor |
| **Demand Gradient** | <60s | 200-400ms | $0.10M-$0.54M | Viewer \\(k_v=2.28\\) | Protocol optimization ([Why Protocol Choice Locks Physics For Years](@/blog/2025-11-29/index.md)), smooth ROI curve |
| **Supply Cliff** | 60-120s | <200ms | $0.18M-$0.28M | Creator \\(k_c=4.5\\) | GPU provisioning (binary: meet 30s or lose creators) |
| **Compound Failure** | >120s | >200ms | >$0.88M ($1.26M at 400ms) | Both (correlated) | Emergency: fix supply first (cliff > gradient) |

</div>

**The Volatility Asymmetry**

Once the 300ms viewer floor is achieved (Modes 1-2 from [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md) complete), the **remaining risk surface is dominated by the creator cliff**:

{% katex(block=true) %}
\begin{aligned}
\text{Viewer: } 30\% \text{ latency increase (100ms} \to \text{130ms):} \quad & \frac{F_v(0.13)}{F_v(0.10)} = \frac{0.00059}{0.00032} = 1.8\times \\[8pt]
\text{Creator: } 30\% \text{ encoding increase (90s} \to \text{117s):} \quad & \frac{F_c(117)}{F_c(90)} = \frac{0.961}{0.632} = 1.5\times
\end{aligned}
{% end %}

The ratios look similar, but the **absolute levels** are radically different. Viewer abandonment goes from 0.032% to 0.059%, negligible in both cases. Creator abandonment goes from 63.2% to 96.1%, from "characteristic tolerance" to "near-total loss." The \\(k_c = 4.5\\) shape means the operating point at \\(t = \lambda_c\\) is already on the cliff face.

**Architectural implication:** Teams that successfully solve demand-side latency often deprioritize supply infrastructure without realizing the risk surface has rotated 90°. On the risk surface above, the volatile axis is now the horizontal one (encoding latency), where it used to be the vertical one (video start latency). Monitor encoding p95 with the same urgency as video start p95, but with tighter alerting thresholds, because the creator cliff gives no warning.

### Self-Diagnosis: Is Encoding Latency Causal in YOUR Platform?

The causality test pattern of [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md#self-diagnosis-is-latency-causal-in-your-platform) applies here with encoding-specific tests. Each test evaluates a distinct dimension: attribution (stated reason), survival (retention curve), behavior (observed actions), dose-response (gradient effect) and within-creator comparison (paired outcomes).

<style>
#tbl_self_diagnosis_encoding + table th:first-of-type { width: 18%; }
#tbl_self_diagnosis_encoding + table th:nth-of-type(2) { width: 41%; }
#tbl_self_diagnosis_encoding + table th:nth-of-type(3) { width: 41%; }
</style>
<div id="tbl_self_diagnosis_encoding"></div>

| Test | PASS (Encoding is Constraint) | FAIL (Encoding is Proxy) |
| :--- | :--- | :--- |
| **1. Stated attribution** | Exit surveys: "slow upload" ranks in top 3 churn reasons with >15% mention rate | "Slow upload" mention rate <5% OR ranks below monetization, audience, tools |
| **2. Survival analysis (encoding stratification)** | Cox proportional hazards model: fast-encoding cohort (p50 <30s) shows HR < 0.80 vs slow cohort (p50 >120s) for 90-day churn, with 95% CI excluding 1.0 and log-rank test p<0.05 | HR confidence interval includes 1.0 (no significant survival difference) OR log-rank p>0.10 |
| **3. Behavioral signal** | >5% of uploads abandoned mid-process (before completion) AND abandoners have >3x churn rate vs completers | <2% mid-process abandonment OR abandonment rate uncorrelated with subsequent churn |
| **4. Dose-response gradient** | Monotonic relationship: 90-day retention decreases with each encoding tier (<30s > 30-60s > 60-120s > >120s), Spearman rho < -0.7, p<0.05 | Non-monotonic pattern (middle tier has lowest retention) OR rho > -0.5 |
| **5. Within-creator analysis** | Same creator's return probability after slow upload (<50%) vs fast upload (>80%): odds ratio >2.0, McNemar test p<0.05 | Within-creator odds ratio <1.5 OR McNemar p>0.10 (return rate independent of encoding speed) |

**Statistical methodology notes:**

- **Test 2 (Survival analysis)**: Use Cox proportional hazards regression with encoding speed as the exposure variable. The hazard ratio (HR) compares the churn hazard of fast-encoding creators with that of slow-encoding creators. HR < 0.80 means fast-encoding creators have at least 20% lower churn hazard. Verify proportional hazards assumption with Schoenfeld residuals.

- **Test 4 (Dose-response)**: Spearman rank correlation tests monotonicity without assuming linearity. A strong negative correlation (rho < -0.7) indicates that worse encoding consistently predicts worse retention across all tiers.

- **Test 5 (Within-creator)**: Paired analysis controls for creator quality (same creator, different experiences). McNemar's test is appropriate for paired binary outcomes (returned/did not return).

**Decision Rule:**
- **4-5 PASS:** Strong causal evidence. Encoding latency directly drives creator churn. Proceed with GPU pipeline optimization.
- **3 PASS:** Moderate evidence. Encoding is likely causal, but confounders remain possible. Validate with natural experiment (e.g., GPU outage) before major investment.
- **2 or fewer PASS:** Weak or no evidence. Encoding is proxy for other issues (monetization, discovery, content quality). Fix root causes BEFORE investing $38K/month in encoding infrastructure.

**The constraint:** AWS documents a default quota of 0 vCPUs for On-Demand G and VT instances, raised automatically only as an account builds usage. This post plans from a working starting quota of 8 vCPUs (2 g4dn.xlarge instances) per region. How many does the platform actually need? That depends on upload volume, encoding speed, and peak patterns, all derived in the sections that follow.

---

## Upload Architecture

Marcus records a 60-second tutorial on his phone. The file is 87MB, 1080p at 30fps, H.264 encoded by the device (typical bitrate: ~11 Mbps). Between hitting "upload" and seeing "processing complete," every second of delay erodes his confidence in the platform.

**The goal:** Direct-to-S3 upload bypassing app servers, with chunked resumability for unreliable mobile networks.

### Presigned URL Flow

Traditional upload flow routes bytes through the application server, which consumes bandwidth, blocks connections and adds latency. Presigned URLs eliminate this entirely:

{% mermaid() %}
sequenceDiagram
    participant Client
    participant API
    participant S3
    participant Lambda

    Client->>API: POST /uploads/initiate { filename, size, contentType }
    API->>API: Validate (size <500MB, format MP4/MOV)
    API->>S3: CreateMultipartUpload
    S3-->>API: { UploadId: "abc123" }
    API->>API: Generate presigned URLs for parts (15-min expiry each)
    API-->>Client: { uploadId: "abc123", partUrls: [...], partSize: 5MB }

    loop For each 5MB chunk
        Client->>S3: PUT presigned partUrl[i]
        S3-->>Client: { ETag: "etag-i" }
    end
    Note over Client,S3: Direct upload - no app server

    Client->>API: POST /uploads/complete { uploadId, parts: [{partNum, ETag}...] }
    API->>S3: CompleteMultipartUpload
    S3->>Lambda: S3 Event Notification (ObjectCreated)
    Lambda->>Lambda: Validate, create encoding job
    Lambda-->>Client: WebSocket: "Processing started"
{% end %}

**Presigned URL mechanics:**

{% katex(block=true) %}
\begin{aligned}
\text{URL} &= \text{S3\_endpoint} + \text{object\_key} + \text{signature} \\
\text{signature} &= \text{HMAC-SHA256}(\text{secret\_key}, \text{string\_to\_sign}) \\
\text{expiry} &= 15\,\text{minutes (security vs UX balance)}
\end{aligned}
{% end %}

**Benefits:**
- **No app server bandwidth**: 87MB goes directly to S3 and never touches your $0.50/hour instances
- **Client-side progress**: Native upload progress tracking (23% to 45% to 78% to 100%)
- **Horizontal scaling**: S3 handles unlimited concurrent uploads without load balancer changes

### Chunked Upload with Resumability

Mobile networks drop out. Marcus is uploading from a coffee shop with spotty WiFi. At 60% complete (52MB transferred), the connection drops.

**The problem:** Without resumability, Marcus restarts from 0%. Three failed attempts, and he tries YouTube instead.

**The solution:** S3 Multipart Upload breaks the 87MB file into 5MB chunks (17 full chunks + 1 partial = 18 total):

<div class="illustrative">

| Chunks | Count | Size Each | Cumulative | Status | Retry Count |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1-10 | 10 | 5MB | 50MB | Completed | 0 |
| 11 | 1 | 5MB | 55MB | Completed | 2 (network retry) |
| 12-17 | 6 | 5MB | 85MB | Completed | 0 |
| 18 | 1 | 2MB | 87MB | Completed | 0 |

</div>

**Implementation:**

| Parameter | Value | Rationale |
| :--- | :--- | :--- |
| Chunk size | 5MB | S3 minimum, balances retry cost vs overhead |
| Max retries per chunk | 3 | Limits total retry time |
| Retry backoff | Exponential (1s, 2s, 4s) | Prevents thundering herd |
| Resume window | 24 hours | Lifecycle rule aborts incomplete multipart uploads after 1 day (S3 keeps them until aborted) |

**State tracking (client-side):**

{% katex(block=true) %}
\begin{aligned}
\text{progress} &= \frac{\sum_{i=1}^{n} \text{completed}_i}{\text{total\_chunks}} \\
\text{ETA} &= \frac{\text{remaining\_bytes}}{\text{avg\_throughput}_{30s}}
\end{aligned}
{% end %}

Marcus sees: "Uploading... 67% (58MB of 87MB), 3 seconds remaining"

**Alternative: TUS Protocol**

For teams wanting a standard resumable upload protocol, [TUS](https://tus.io/) provides:
- Protocol-level resumability (not S3-specific)
- Cross-platform client libraries
- Server implementation flexibility

Trade-off: TUS requires server-side storage before S3 transfer, adding one hop. For direct-to-cloud, S3 multipart is more efficient.

### Content Deduplication

Marcus accidentally uploads the same video twice. Without deduplication, the platform:
- Wastes upload bandwidth (87MB x 2)
- Pays for encoding twice (GPU cost per video derived in next section)
- Stores duplicate files (S3 Standard: $0.023/GB/month x 2)

**Solution:** Content-addressable storage using SHA-256 hash:

{% mermaid() %}
sequenceDiagram
    participant Client
    participant API
    participant S3

    Client->>Client: Calculate SHA-256(file) [client-side]
    Client->>API: POST /uploads/check { hash: "a1b2c3d4e5f6..." }

    alt Hash exists in content-addressable store
        API-->>Client: { exists: true, videoId: "v_abc123" }
        Note over Client: Skip upload, link to existing video
    else Hash not found
        API-->>Client: { exists: false }
        Note over Client: Proceed with /uploads/initiate flow
    end
{% end %}

**Hash calculation cost:**

{% katex(block=true) %}
\begin{aligned}
\text{SHA-256 throughput} &\approx 500\,\text{MB/s (modern mobile CPU)} \\
\text{87MB hash time} &= \frac{87}{500} = 0.17\,\text{seconds}
\end{aligned}
{% end %}

The client-side cost is negligible. It saves bandwidth and encoding for the duplicate share of uploads, a working estimate of 3-5% (accidental duplicates, re-uploads after perceived failures, cross-device re-uploads).

### File Validation

Before spending GPU cycles on encoding, validate the upload:

| Check | Threshold | Failure Action |
| :--- | :--- | :--- |
| **File size** | <500MB | Reject with "File too large" |
| **Duration** | <5 minutes | Reject with "Video exceeds 5-minute limit" |
| **Format** | MP4, MOV, WebM | Reject with "Unsupported format" |
| **Codec** | H.264, H.265, VP9 | Transcode if needed (adds latency) |
| **Resolution** | 720p or higher | Warn "Low quality, consider re-recording" |

**Validation timing:**
- Client-side: Format, size (instant feedback)
- Server-side: Duration, codec (after upload, before encoding)

Rejecting a 600MB file after upload wastes bandwidth. Rejecting it client-side saves everyone time.

Upload infrastructure has hidden complexity that breaks at scale:

**Presigned URL expiration:** 15-minute validity per part URL balances security vs UX. Slow connections need a URL refresh mid-upload: the client requests fresh part URLs for the same `uploadId` if the old ones expire.

**Chunked upload complexity:** Client must track chunk state (localStorage or IndexedDB) including `uploadId`, `partNum`, and `ETag` per completed part. Server must handle out-of-order arrival, and `CompleteMultipartUpload` requires all `{partNum, ETag}` pairs.

**Deduplication hash collision:** Even across {% katex() %}2^{64}{% end %} stored videos, far more than any platform will hold, the birthday bound keeps the chance that any two share a SHA-256 hash below {% katex() %}2^{-128}{% end %}. False positive risk is zero in practice.

---

## Parallel Encoding Pipeline

Marcus's 60-second 1080p video needs to play smoothly on Kira's iPhone over 5G, Sarah's Android on hospital WiFi, and a viewer in rural India on 3G. This requires Adaptive Bitrate (ABR) streaming: multiple quality variants that the player switches between based on network conditions.

**The performance target:** Encode 60s 1080p video to 4-quality ABR ladder in <20 seconds (P50) and <30 seconds (P95). With NVENC time-slicing 4 concurrent ABR sessions on a single T4 (the driver allows unlimited sessions, and 4 matches the ABR ladder), expect 18-25 seconds typical.

### CPU vs GPU Encoding

The economics run against intuition, because GPU instances cost less AND encode faster (hourly costs are on-demand list prices, and encoding speeds are working estimates):

<div class="illustrative">

| Instance | Type | Hourly Cost | Encoding Speed | 60s Video Time | Cost per Video |
| :--- | :--- | :--- | :--- | :--- | :--- |
| c5.4xlarge | CPU (16 vCPU) | $0.68 | 0.5x realtime | 120 seconds | $0.023 |
| g4dn.xlarge | GPU (T4) | $0.526 | 3-4x realtime | 15-20 seconds | $0.003 |

</div>

**Why GPUs win:**

{% katex(block=true) %}
\begin{aligned}
\text{CPU cost per video} &= \frac{\$0.68/\text{hr}}{3600\,\text{s}} \times 120\,\text{s} = \$0.023 \\
\text{GPU cost per video} &= \frac{\$0.526/\text{hr}}{3600\,\text{s}} \times 18\,\text{s} = \$0.003 \\
\text{GPU savings} &= 88\% \text{ cost reduction, } 6.7\times \text{ faster}
\end{aligned}
{% end %}

NVIDIA's NVENC hardware encoder on the T4 GPU handles video encoding in dedicated silicon, leaving CUDA cores free for other work. The T4 has one NVENC engine, and NVIDIA places no session limit on its datacenter GPUs, so concurrent sessions share that engine by time-slicing. The four ABR variants take turns on it, and the hardware scheduling keeps throughput near-linear for this workload.

### ABR Ladder Configuration

Four quality variants cover the network spectrum:

| Quality | Resolution | Bitrate | Target Network | Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **1080p** | 1920x1080 | 5 Mbps | WiFi, 5G | Kira at home, full quality |
| **720p** | 1280x720 | 2.5 Mbps | 4G LTE | Marcus on commute |
| **480p** | 854x480 | 1 Mbps | 3G, congested 4G | Sarah in hospital basement |
| **360p** | 640x360 | 500 Kbps | 2G, satellite | Rural India fallback |

**Encoding parameters (H.264 for compatibility):**

| Parameter | Value | Rationale |
| :--- | :--- | :--- |
| Codec | H.264 (libx264 / NVENC) | Universal playback support |
| Profile | High | Better compression efficiency |
| Preset | Medium | Quality/speed balance |
| Keyframe interval | 2 seconds | Enables fast seeking |
| B-frames | 2 | Compression efficiency |

**Why H.264 over H.265:**
- H.265 offers 30-40% better compression
- But: 50-100% longer encoding time with hardware NVENC, 2-3x with software, and limited older device support
- Decision: H.264 for uploads (broad compatibility), consider H.265 for high-traffic videos where bandwidth savings justify re-encoding

### Parallel Encoding Architecture

A single GPU instance encodes all 4 qualities concurrently via NVENC time-slicing (working figure: the T4's single NVENC engine handles up to 24 simultaneous 1080p30 sessions):

{% mermaid() %}
graph TD
    subgraph "GPU Encoder Instance"
        Source[Source: 1080p 60s] --> Split[FFmpeg Demux + Scale]
        Split --> E1[NVENC Session 1<br/>1080p @ 5Mbps]
        Split --> E2[NVENC Session 2<br/>720p @ 2.5Mbps]
        Split --> E3[NVENC Session 3<br/>480p @ 1Mbps]
        Split --> E4[NVENC Session 4<br/>360p @ 500Kbps]

        E1 --> Mux[HLS Muxer]
        E2 --> Mux
        E3 --> Mux
        E4 --> Mux

        Mux --> Output[ABR Ladder<br/>master.m3u8]
    end

    Output --> S3[Object Storage Upload]
    S3 --> CDN[CDN Distribution]
{% end %}

**Timeline breakdown:**

<div class="illustrative">

| Phase | Duration | Cumulative |
| :--- | :--- | :--- |
| Source download from S3 | 2s | 2s |
| Parallel 4-quality encode | 15s | 17s |
| HLS segment packaging | 1s | 18s |
| S3 upload (all variants) | 2s | 20s |

</div>

**Total: 20 seconds** (within <30s budget, leaving 10s margin for queue wait)

### Throughput Calculation

**Per-instance capacity:**

{% katex(block=true) %}
\begin{aligned}
\text{Videos per hour} &= \frac{3600\,\text{s}}{18\,\text{s/video}} = 200\,\text{videos/instance/hour} \\
\text{Daily capacity (1 instance)} &= 200 \times 24 = 4{,}800\,\text{videos/day}
\end{aligned}
{% end %}

**Fleet sizing for 50K uploads/day** (target scale at ~20M DAU. At the 3M DAU baseline, expect ~7K uploads/day, which needs only 2-3 instances):

{% katex(block=true) %}
\begin{aligned}
\text{Baseline instances} &= \frac{50{,}000}{4{,}800} = 10.4 \approx 11\,\text{instances} \\
\text{Saturday peak rate} &= \frac{15{,}000\,\text{videos}}{4\,\text{hours}} = 3{,}750/\text{hr} \\
\text{Peak instances needed} &= \frac{3{,}750}{200} = 19\,\text{instances}
\end{aligned}
{% end %}

With a 2.5x buffer for queue management, quota requests, and operational margin: **50 g4dn.xlarge instances** at peak capacity. Buffer derivation: 19 peak instances x 2.5 = 47.5, rounded to 50. The 2.5x multiplies three working factors, queue smoothing (1.3x), AWS quota headroom (1.2x) and instance failure tolerance (1.6x): 1.3 x 1.2 x 1.6 = 2.496.

### GPU Instance Comparison

The same split holds here: list prices per hour, working estimates for the realtime multiples.

<div class="illustrative">

| GPU | Instance | Hourly Cost | NVENC Sessions | Encoding Speed | Best For |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **NVIDIA T4** | g4dn.xlarge | $0.526 | Unlimited (1 NVENC engine, time-sliced) | 3-4x realtime | Cost-optimized batch |
| **NVIDIA L4** | g6.xlarge | $0.80 | Unlimited (2 NVENC engines) | 4-5x realtime | Next-gen cost-optimized |
| **NVIDIA A10G** | g5.xlarge | $1.006 | Unlimited (1 NVENC engine) | 4-5x realtime | High-throughput |

</div>

**Decision: T4 (g4dn.xlarge)**: Best cost/performance ratio for encoding-only workloads. A10G justified only if combining with ML inference. V100 (p3.2xlarge) is a poor fit even though it carries three NVENC engines: it was built for ML training and HPC and costs about $3.06 per hour on demand. The A100 and H100 have no NVENC engine at all.

### Cloud Provider Comparison

| Provider | Instance | GPU | Hourly Cost | Availability |
| :--- | :--- | :--- | :--- | :--- |
| **AWS** | g4dn.xlarge | T4 | $0.526 | High (most regions) |
| **GCP** | n1-standard-4 + T4 | T4 | $0.55 | Medium |
| **Azure** | NC4as_T4_v3 | T4 | $0.526 | Medium |

**Decision: AWS**: Ecosystem integration (S3, ECS, CloudFront), consistent pricing, best availability. Multi-cloud adds complexity without proportional benefit at this scale.

GPU quotas kill the creator experience, and encoding speed is the smaller problem.

**Starting quotas are 6-25x under-provisioned:** the working 8 vCPUs per region covers neither the 44 vCPUs of the 11-instance baseline nor the 200 (50 instances) of the buffered Saturday peak. Start quota requests 4-8 weeks before launch, in multiple regions, with a fallback plan if denied.

**Saturday peak math:** 30% of daily uploads (15K) arrive in 4 hours. Baseline capacity handles 2,200/hour. Queue grows at 1,550/hour, creating 6,200 video backlog and 2.8-hour wait times. Marcus uploads at 5:30 PM, sees "Processing in ~2 hours," and opens YouTube.

**Quota request timeline:** a single request takes 3-5 business days if straightforward and 5-10 days if justification is required (working values). The series budgets 4-8 weeks end to end, because an increase of this size across several regions can take staged requests, justifications and a denial or two before the capacity is in place.

---

## Cache Warming for New Uploads

Marcus uploads his video at 2:10 PM. Within 5 minutes, 50 followers start watching. The video exists only at the origin (us-west-2). The first viewer in Tokyo triggers a cold cache miss.

**CDN shield.** A shield is a regional caching layer between edge PoPs (Points of Presence, the 200+ locations closest to end users) and the origin. With shields in place, 4-6 of them aggregate the requests that 200 edges would otherwise send to the origin. The request path flows from Edge to Shield to Origin. This reduces origin load and improves cache efficiency.

First-viewer latency breakdown:

{% katex(block=true) %}
\begin{aligned}
\text{Latency}_{\text{cold}} &= \text{Tokyo edge (miss)} + \text{ap-northeast-1 shield (miss)} + \text{us-west-2 origin} \\
&= 10\,\text{ms} + 80\,\text{ms} + 150\,\text{ms} \\
&= 240\,\text{ms} \text{ (cross-Pacific RTT)}
\end{aligned}
{% end %}

By viewer 50, the video is cached at Tokyo edge. But viewers 1-10 paid the cold-start penalty. For a creator with global followers, this first-viewer experience matters.

### Three Cache Warming Strategies

**Option A: Global Push-Based Warming**

Push new video to all 200+ edge PoPs immediately upon encoding completion.

{% katex(block=true) %}
\begin{aligned}
\text{Egress per upload} &= 200\,\text{PoPs} \times 2\,\text{MB (avg video)} = 400\,\text{MB} \\
\text{Daily egress} &= 50\text{K uploads} \times 400\,\text{MB} = 20\,\text{TB/day} \\
\text{Monthly cost} &= 20\,\text{TB} \times 30\,\text{days} \times \$0.08/\text{GB} = \$48\text{K/month} = \$576\text{K/year}
\end{aligned}
{% end %}

**Benefit:** Zero cold-start penalty. All viewers get <50ms edge latency.

**Problem:** 90% of bandwidth is wasted. The average video is watched in 10-20 PoPs out of 200.

---

**Option B: Lazy Pull-Based Caching**

Do nothing. First viewer in each region triggers cache-miss-and-fill.

{% katex(block=true) %}
\begin{aligned}
\text{CDN cache hit rate} &\approx 98.3\% \text{ (varies with catalog size and popularity distribution)} \\
\text{Origin hit rate} &= 1.7\% \\
\text{Daily origin fetches} &= 60\text{M views} \times 1.7\% = 1.02\text{M fetches} \\
\text{Monthly egress} &= 1.02\text{M} \times 2\,\text{MB} \times 30 = 61.2\,\text{TB} \\
\text{Monthly cost} &= 61.2\,\text{TB} \times \$0.08/\text{GB} = \$4.9\text{K/month} = \$59\text{K/year}
\end{aligned}
{% end %}

**Benefit:** Minimal egress cost. Only actual views trigger caching.

**Problem:** First 10 viewers per region pay 200-280ms cold-start latency. For creators with engaged audiences, this violates the <300ms SLO.

---

**Option C: Geo-Aware Selective Warming (DECISION)**

Predict where Marcus's followers concentrate based on historical view data. Pre-warm only the regional shields serving those followers.

{% mermaid() %}
graph LR
    subgraph "Encoding Complete"
        Video[New Video] --> Analyze[Analyze Creator's<br/>Follower Geography]
    end

    subgraph "Historical Data"
        Analyze --> Data[Marcus: 80% US<br/>15% EU, 5% APAC]
    end

    subgraph "Selective Warming"
        Data --> Shield1[us-east-1 shield<br/>Pre-warm]
        Data --> Shield2[us-west-2 shield<br/>Pre-warm]
        Data --> Shield3[eu-west-1 shield<br/>Pre-warm]
        Data -.-> Shield4[ap-northeast-1<br/>Lazy fill]
    end

    style Shield1 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style Shield2 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style Shield3 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style Shield4 fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

**Cost calculation:**

{% katex(block=true) %}
\begin{aligned}
\text{Shields warmed} &= 3 \text{ (top regions by follower \%)} \\
\text{Egress per upload} &= 3 \times 2\,\text{MB} = 6\,\text{MB} \\
\text{Daily egress} &= 50\text{K} \times 6\,\text{MB} = 300\,\text{GB/day} \\
\text{Monthly cost} &= 300\,\text{GB} \times 30 \times \$0.08 = \$720/\text{month} = \$8.6\text{K/year}
\end{aligned}
{% end %}

**Coverage:** 80-90% of viewers get instant edge cache hit (via warmed shields). 10-20% trigger lazy fill from shields to local edge.

### ROI Analysis

<div class="illustrative">

| Strategy | Annual Cost | Cold-Start Penalty | Revenue Impact |
| :--- | :--- | :--- | :--- |
| **A: Global Push** | $576K | None (all edges warm) | No revenue loss |
| **B: Lazy Pull** | $59K | 1.7% of views (origin fetches) | ~$51K loss* |
| **C: Geo-Aware** | $8.6K | 0.3% of views (non-warmed regions) | ~$9K loss* |

</div>

*Revenue loss derivation: Cold-start views x F(240ms) abandonment (0.24%) x $0.0573 ARPU x 365 days. Example for Option B: 60M x 1.7% x 0.24% x $0.0573 x 365 = $51K/year.*

**Net benefit calculation (C vs A):**

{% katex(block=true) %}
\begin{aligned}
\text{Cost savings} &= \$576\text{K} - \$8.6\text{K} = \$567\text{K/year} \\
\text{Additional revenue loss (C vs A)} &= \$9\text{K/year} \\
\text{Net benefit} &= \$567\text{K} - \$9\text{K} = \$558\text{K/year}
\end{aligned}
{% end %}

**Decision:** Option C (Geo-Aware Selective Warming). It is Pareto optimal among the three options: it keeps 99.7% of views warm (Option A keeps 100%) for 1.5% of Option A's cost. Two-way door (reversible in 1 week). ROI: $558K net benefit divided by $8.6K cost = **65x return**.

### Implementation

**Follower geography analysis:**

The system queries the last 30 days of view data for each creator, grouping by region to calculate percentage distribution. For each creator, it returns the top 3 regions by view count. Marcus's query might return: US-East (45%), US-West (35%), EU-West (15%). These percentages drive the shield warming priority order.

**Warm-on-encode Lambda trigger:**

{% mermaid() %}
sequenceDiagram
    participant S3
    participant Lambda
    participant Analytics
    participant CDN

    S3->>Lambda: Encoding complete event
    Lambda->>Analytics: Get creator follower regions
    Analytics-->>Lambda: [us-east-1: 45%, us-west-2: 35%, eu-west-1: 15%]

    par Parallel shield warming
        Lambda->>CDN: Warm us-east-1 shield
        Lambda->>CDN: Warm us-west-2 shield
        Lambda->>CDN: Warm eu-west-1 shield
    end

    CDN-->>Lambda: Warming complete (3 shields)
{% end %}

Both extremes of cache warming fail at scale:

**Global push fails:** 90% of bandwidth wasted on PoPs that never serve the video. New creators with 10 followers don't need 200-PoP distribution. Cost scales with uploads when it should scale with views (wrong unit economics).

**Lazy pull fails:** First-viewer latency penalty violates <300ms SLO. High-profile creators trigger simultaneous cache misses across 50+ PoPs, causing origin thundering herd.

**Geo-aware wins:** New creators get origin + 2 nearest shields. Viral detection (10x views in 5 minutes) triggers global push. Time-zone awareness weights recent views higher.

---

## Caption Generation (ASR Integration)

Marcus's VLOOKUP tutorial includes spoken explanation: "Select the cell where you want the result, then type equals VLOOKUP, open parenthesis..."

Captions serve three purposes:
1. **Accessibility:** Required for deaf/hard-of-hearing users (WCAG 2.1 AA compliance)
2. **Comprehension:** Studies report comprehension gains when captions are available. This post uses 12-40% as a working range, because the effect varies by audience and is strongest for non-native speakers and noisy environments.
3. **SEO:** Google indexes caption text, improving video discoverability

**Requirements:**
- 95%+ accuracy (specialized terminology: "VLOOKUP", "pivot table", "CONCATENATE")
- <30s generation time (in parallel with encoding)
- Creator review workflow for flagged low-confidence terms

### ASR Provider Comparison

Costs are list prices per minute of audio, and accuracy and latency are working estimates.

<div class="illustrative">

| Provider | Cost/Minute | Accuracy | Custom Vocabulary | Latency |
| :--- | :--- | :--- | :--- | :--- |
| **AWS Transcribe** | $0.024 | 95-97% | Yes | 10-20s for 60s |
| **Google Speech-to-Text** | $0.024 | 95-97% | Yes | 10-20s for 60s |
| **Deepgram** | $0.0043-$0.0125 | 93-95% | Yes | 5-10s for 60s |
| **Whisper (self-hosted)** | GPU cost | 95-98% | Fine-tuning required | 30-60s for 60s |

</div>

### Cost Optimization Analysis

**Target:** <$0.005/video (at 50K uploads/day = $250/day budget)

**Current reality:**

{% katex(block=true) %}
\begin{aligned}
\text{AWS Transcribe} &= \$0.024/\text{min} \times 1\,\text{min avg} = \$0.024/\text{video} \\
\text{Daily cost} &= 50\text{K} \times \$0.024 = \$1{,}200/\text{day} \\
\text{Budget gap} &= \$1{,}200 - \$250 = \$950/\text{day over budget}
\end{aligned}
{% end %}

**Options:**

<div class="illustrative">

| Option | Cost/Video | Daily Cost | vs Budget | Trade-off |
| :--- | :--- | :--- | :--- | :--- |
| **AWS Transcribe** | $0.024 | $1,200 | 4.8x over | Highest accuracy |
| **Deepgram** | $0.0043-$0.0125 | $215-$625 | 0.86x (under) to 2.5x over | 2-3% lower accuracy, low end is the current list rate |
| **Self-hosted Whisper** | $0.009 | $442 | 1.8x over | GPU fleet management |
| **Deepgram + Sampling** | $0.00625 | $313 | 1.25x over | Only transcribe 50% (at the $0.0125 rate) |

</div>

**Decision:** Deepgram for all videos. At $0.0043/min, the current pay-as-you-go list rate for its Nova-3 model, cost is $215/day, within budget. The cost model below budgets an older $0.0125/min rate, $625/day, as a conservative ceiling, so negotiate volume pricing before launching at scale. The alternative (reducing caption coverage) violates accessibility requirements.

**Self-hosted Whisper economics:**

{% katex(block=true) %}
\begin{aligned}
\text{Whisper processing} &= 1\times \text{ realtime on g4dn.xlarge} \\
\text{Videos/hour/instance} &= 60 \\
\text{Instances for 50K/day} &= \frac{50{,}000}{60 \times 24} = 35\,\text{instances} \\
\text{Daily GPU cost} &= 35 \times 24 \times \$0.526 = \$442/\text{day}
\end{aligned}
{% end %}

Under the conservative working assumption of 1x realtime, self-hosted Whisper costs $442/day against Deepgram's $625/day budget rate, a 29% saving. Against the current $0.0043/min list rate the comparison reverses, and Whisper costs about twice as much, so the savings below exist only at the budget rate. Even there:
- Requires dedicated GPU fleet management
- Competes with encoding workload for GPU quota
- Custom vocabulary requires fine-tuning infrastructure

**Conclusion:** Self-hosted becomes cost-effective at >100K uploads/day. At 50K, operational complexity outweighs 29% savings.

**Scale-dependent decision:**

<div class="illustrative">

| Scale | Deepgram | Whisper | Whisper Savings | Decision |
| :--- | :--- | :--- | :--- | :--- |
| 50K/day | $625/day | $442/day | $67K/year | **Deepgram** (ops complexity > savings) |
| 100K/day | $1,250/day | $884/day | $133K/year | Break-even (evaluate ops capacity) |
| 200K/day | $2,500/day | $1,768/day | $267K/year | **Whisper** (savings justify complexity) |

</div>

**Decision:** Deepgram at 50K/day. Two-way door (switch providers in 2 weeks). Revisit Whisper at 100K+ when ROI exceeds 3x threshold.

### Custom Vocabulary

ASR models struggle with domain-specific terminology:

| Spoken | Default Transcription | With Custom Vocabulary |
| :--- | :--- | :--- |
| "VLOOKUP" | "V lookup" or "V look up" | "VLOOKUP" |
| "eggbeater kick" | "egg beater kick" | "eggbeater kick" |
| "sepsis protocol" | "sepsis protocol" | "sepsis protocol" (correct) |
| "CONCATENATE" | "concatenate" | "CONCATENATE" |

**Vocabulary management:**
- Platform-level: Excel functions, common athletic terms, medical terminology
- Creator-level: Creator uploads custom terms for their domain
- Accuracy improvement: 95% to 97% for specialized content

### Creator Review Workflow

Even with 95% accuracy, 5% of terms are wrong. For a 60-second video with 150 words, that's 7-8 errors.

**Confidence-based flagging:**

{% mermaid() %}
graph TD
    ASR[ASR Processing] --> Confidence{Word Confidence?}

    Confidence -->|≥80%| Accept[Auto-accept]
    Confidence -->|<80%| Flag[Flag for Review]

    Accept --> VTT[Generate VTT]
    Flag --> Review[Creator Review UI]

    Review --> Edit[Creator edits 2-3 terms]
    Edit --> VTT

    VTT --> Publish[Publish with captions]
{% end %}

**Review UI design:**
- Show video with auto-generated captions
- Highlight low-confidence words in yellow
- Inline editing (click word to type correction)
- Marcus reviews 2-3 flagged terms in 15 seconds

**Target:** <30 seconds creator time for caption review (most videos need 0-3 corrections)

### WebVTT Output Format

The ASR output is formatted as WebVTT (Web Video Text Tracks), the standard caption format for web video. Each caption segment includes a timestamp range and the corresponding text. For Marcus's VLOOKUP tutorial, the first three segments might span 0:00-0:03 ("Select the cell where you want the result"), 0:03-0:07 ("then type equals VLOOKUP, open parenthesis"), and 0:07-0:11 ("The first argument is the lookup value").

**Storage and delivery:**
- VTT file stored in S3 alongside video segments
- CDN-cached (small file, high cache hit rate)
- Fetched in parallel with first video segment
- Player renders captions synchronized with playback

### Transcript Generation for SEO

Beyond time-coded captions, the system generates a plain text transcript by concatenating all caption segments without timestamps. This creates a searchable document: "Select the cell where you want the result, then type equals VLOOKUP, open parenthesis. The first argument is the lookup value..." and so on for the entire video.

**SEO benefits:**
- Google indexes transcript text
- Improves search ranking for "VLOOKUP tutorial"
- Screen reader accessibility (full text available)

### Caption Pipeline Timing

{% katex(block=true) %}
\begin{aligned}
\text{Audio extraction} &= 2\,\text{s} \\
\text{ASR processing} &= 10\,\text{s (Deepgram, parallel with encoding)} \\
\text{VTT generation} &= 1\,\text{s} \\
\text{S3 upload} &= 1\,\text{s} \\
\text{Total} &= 14\,\text{s (overlapped with 18s encoding)}
\end{aligned}
{% end %}

Captions complete 4 seconds before encoding. Zero added latency to publish pipeline.

ASR accuracy varies with audio quality. Clear audio achieves 97%+, while background noise or multiple speakers drops to 80-90%. The creator review workflow (confidence-based flagging) is the accuracy backstop, since 10-15% of videos need correction.

---

## Real-Time Analytics Pipeline

Marcus uploads at 2:10 PM. Within hours, real-time analytics drive his content decisions. The retention curve shows where viewers drop off: he spots a steep decline during his pivot table walkthrough and plans to restructure that segment. An A/B thumbnail test begins accumulating impressions toward the ~14,000 needed for statistical significance. The engagement heatmap highlights which segments viewers replay most, which shows where the core teaching value lives.

**Requirement:** <30s latency from view event to dashboard update.

### Event Streaming Architecture

{% mermaid() %}
graph LR
    subgraph "Client"
        Player[Video Player] --> Event[View Event]
    end

    subgraph "Ingestion"
        Event --> Kafka[Kafka<br/>600M events/day]
    end

    subgraph "Processing"
        Kafka --> Flink[Apache Flink<br/>Stream Processing]
        Flink --> Agg[Real-time<br/>Aggregation]
    end

    subgraph "Storage"
        Agg --> Redis[Redis<br/>Hot metrics]
        Agg --> ClickHouse[ClickHouse<br/>Analytics DB]
    end

    subgraph "Serving"
        Redis --> Dashboard[Creator Dashboard]
        ClickHouse --> Dashboard
    end
{% end %}

Each view emits events (`start`, `progress` x 8, `complete`) carrying standard fields (`video_id`, `user_id`, `session_id`, `playback_position_ms`, device/network context). The architecturally significant field is `event_id`, a deterministic SHA-256 hash of immutable event properties, so replayed QUIC 0-RTT packets ([Why Protocol Choice Locks Physics For Years](@/blog/2025-11-29/index.md#0-rtt-security-trade-offs-performance-vs-safety)) produce identical keys that the server deduplicates. Without this, the analytics pipeline would corrupt retention curves by double-counting replayed views. Full derivation in "Event Deduplication" below.

**Event volume:**

{% katex(block=true) %}
\begin{aligned}
\text{Daily views} &= 60\text{M} \\
\text{Events per view} &= 10 \text{ (start, progress×8, complete)} \\
\text{Daily events} &= 600\text{M} \\
\text{Events/second (avg)} &= \frac{600\text{M}}{86{,}400} = 6{,}944/\text{s} \\
\text{Events/second (peak)} &= 20{,}000/\text{s} \text{ (3× avg)}
\end{aligned}
{% end %}

### Retention Curve Calculation

Flink groups progress events into 5-second buckets, counts distinct viewers per bucket, and writes retention percentages to ClickHouse. The creator dashboard queries the last hour of data, so Marcus sees his retention curve update within 30 seconds of a viewer watching.

The curve tells Marcus where viewers lose interest. If his 60-second accounting tutorial shows 71% retention at 0:30 but drops to 48% by 0:45, Marcus knows the pivot table walkthrough at the 30-second mark is losing viewers. He can re-record that segment or restructure the explanation. Feedback this specific lets creators improve their content without guessing.

### Event Deduplication and 0-RTT Replay Protection

**The Problem:** QUIC 0-RTT resumption ([Why Protocol Choice Locks Physics For Years](@/blog/2025-11-29/index.md#0-rtt-security-trade-offs-performance-vs-safety)) sends encrypted application data in the first packet, saving 50ms. However, attackers can replay intercepted packets, potentially causing the same "view" event to be counted multiple times, corrupting retention curves and inflating view counts.

**Why This Matters for Retention Curves:**

A replayed 0-RTT packet generates a duplicate `progress` event, inflating viewer counts for specific retention buckets. A single duplicate is invisible, but at scale (600M events/day), even a 0.1% replay rate injects 600K false events daily, enough to shift retention percentages by several points and make A/B test results statistically meaningless.

**The Solution: Deterministic Event IDs**

The `event_id` is a deterministic hash derived from immutable event properties:

{% katex(block=true) %}
\text{event\_id} = \text{SHA-256}(\text{session\_id} \| \text{video\_id} \| \text{event\_type} \| \text{playback\_position\_ms})
{% end %}

**Why this works:**
1. **Deterministic**: Same event always produces the same `event_id`
2. **Collision-resistant**: across far more events than the platform will ever log, the chance of any SHA-256 collision stays below \\(2^{-128}\\)
3. **Replay-proof**: Replayed 0-RTT packets regenerate identical `event_id`, which deduplicates

**Deduplication Flow:**

{% mermaid() %}
sequenceDiagram
    participant C as Client (0-RTT)
    participant G as API Gateway
    participant R as Redis (Dedup)
    participant K as Kafka
    participant F as Flink

    Note over C,F: Normal Event Flow
    C->>G: POST /events { event_id: "a1b2c3...", ... }
    G->>R: SETNX event_id TTL=600s
    R-->>G: OK (new key)
    G->>K: Publish event
    K->>F: Process event
    F->>F: Update retention curve

    Note over C,F: Replayed 0-RTT Packet (Attack or Retransmit)
    C->>G: POST /events { event_id: "a1b2c3...", ... }
    G->>R: SETNX event_id TTL=600s
    R-->>G: EXISTS (duplicate)
    G-->>C: 200 OK (idempotent response)
    Note over G,F: Event NOT forwarded to Kafka
{% end %}

**Implementation Details:**

| Component | Mechanism | TTL | Cost |
| :--- | :--- | :--- | :--- |
| Redis dedup layer | `SETNX event_id` (atomic) | 600 seconds | 5ms latency, $50/month |
| Kafka exactly-once | Idempotent producer + transactional consumer | N/A | Built-in |
| Flink watermarks | Late events beyond 10-minute window are dropped | 600 seconds | Built-in |

**Why 600-second TTL:**
- 0-RTT replay attacks must occur within the PSK (Pre-Shared Key) validity window
- QUIC PSK typically valid for 7 days, but practical replay window is <10 minutes (network caching)
- 600s covers the realistic replay window

**Linking to Protocol Layer:**

The 0-RTT security analysis in [Why Protocol Choice Locks Physics For Years](@/blog/2025-11-29/index.md#0-rtt-security-trade-offs-performance-vs-safety) classifies analytics events as "idempotent, replay-safe." This classification depends on the deduplication mechanism described here. Without deterministic `event_id` generation, analytics events would be non-idempotent, and 0-RTT would need to be disabled for the entire analytics path, adding 50ms to every event submission.

**Validation:**

{% katex(block=true) %}
\begin{aligned}
\text{Dedup rate (observed)} &= \frac{\text{SETNX failures}}{\text{Total events}} = 0.02\% \\
\text{Expected (network retransmits)} &\approx 0.01\text{-}0.05\% \\
\text{Anomaly threshold} &> 0.1\% \text{ (triggers security alert)}
\end{aligned}
{% end %}

If dedup rate exceeds 0.1%, it indicates either a replay attack or a client bug generating non-deterministic event_ids, and both require investigation.

### Batch vs Stream Processing

<div class="illustrative">

| Approach | Latency | Cost | Complexity |
| :--- | :--- | :--- | :--- |
| **Batch (hourly)** | 30-60 minutes | $5K/month | Low |
| **Batch (15-min)** | 15-30 minutes | $8K/month | Low |
| **Stream (Flink)** | 10-30 seconds | $15K/month | High |

</div>

**Why stream processing despite 3x cost:**

The <30s latency requirement is non-negotiable for creator retention. Marcus iterates on content in a 4-hour Saturday window. Hourly batch means he sees analytics for Video 1 only after uploading Video 4.

**Cost justification:**

{% katex(block=true) %}
\begin{aligned}
\text{Stream processing cost} &= \$15\text{K/month} = \$180\text{K/year} \\
\text{Creator annual value} &= 10\text{K views/year} \times \$0.0573 = \$573\text{/year} \\
\text{Creator value} &= 30\text{K creators} \times \$573 = \$17.2\text{M/year} \\
\text{Churn prevented by real-time analytics} &= 2\% \text{ (creators who iterate faster retain longer)} \\
\text{Revenue protected} &= \$17.2\text{M} \times 2\% = \$344\text{K/year} \\
\text{ROI} &= \frac{\$344\text{K}}{\$180\text{K}} = 1.9\times
\end{aligned}
{% end %}

*Note: Real-time analytics ROI is harder to quantify than encoding latency. The primary justification is creator experience parity with YouTube Studio, and standalone ROI is secondary.*

### A/B Testing Framework

Marcus uploads two versions of his thumbnail. Platform splits traffic:

{% mermaid() %}
graph TD
    Upload[Marcus uploads<br/>2 thumbnails] --> Split[Traffic Split<br/>50/50]

    Split --> A[Thumbnail A<br/>Formula result]
    Split --> B[Thumbnail B<br/>Formula bar]

    A --> MetricsA[CTR: 4.2%<br/>1,500 impressions]
    B --> MetricsB[CTR: 5.2%<br/>1,500 impressions]

    MetricsA --> Stats[Statistical Test]
    MetricsB --> Stats

    Stats --> Result[Trending: B +24%<br/>p = 0.20<br/>Need more data]
{% end %}

**Statistical significance calculation:**

{% katex(block=true) %}
\begin{aligned}
\text{CTR}_A &= 4.2\% \text{ (n=1,500)} \\
\text{CTR}_B &= 5.2\% \text{ (n=1,500)} \\
\Delta &= 1.0\% \text{ absolute} = 23.8\% \text{ relative} \\
\chi^2 &= 1.67,\; p = 0.20 \text{ (not significant with n=1,500)}
\end{aligned}
{% end %}

*With only 1,500 impressions per variant, a 1% absolute CTR difference falls short of statistical significance. Marcus needs more traffic or a larger effect.*

**Minimum sample size for detecting 1% absolute CTR difference (80% power, 95% confidence):**

{% katex(block=true) %}
n \approx \frac{16 \times p(1-p)}{(\text{MDE})^2} = \frac{16 \times 0.045 \times 0.955}{0.01^2} \approx 6{,}900\text{ per variant}
{% end %}

**Practical implication:** Marcus's video needs ~14,000 total impressions before A/B test results become reliable. For smaller creators, thumbnail optimization requires either larger effect sizes (>30% relative difference) or longer test durations.

### Engagement Heatmap

Beyond retention curves, the pipeline tracks which segments get replayed. When a 5-second bucket shows replay rate >2x the video's baseline (typically 3-7% for educational content, so >6-14% triggers), it signals a segment where viewers are re-watching to follow along, usually a hands-on demonstration or formula entry.

Marcus can act on this: if a specific segment draws heavy replays, he can extract it as a standalone "Quick Tip" video, add a visual callout at that moment, or slow down the pacing in future tutorials covering similar material.

### Dashboard Metrics Summary

| Metric | Definition | Update Latency |
| :--- | :--- | :--- |
| **Views** | Unique video starts | <30s |
| **Retention curve** | % viewers at each timestamp | <30s |
| **Completion rate** | % viewers reaching 95% | <30s |
| **Replay segments** | Timestamps with >2x avg replays | <30s |
| **A/B test results** | CTR/completion by variant | <30s |
| **Estimated earnings** | Views x $1.29/1K | <30s |

Stream processing costs $15K/month (Kafka $3K + Flink $8K + ClickHouse $4K) and delivers the 10-30 seconds of latency in the table above, inside the 30s requirement, with the upper end of that range covering processing spikes. Batch processing would save $10K/month but deliver 30-60 minute latency, breaking Marcus's iteration workflow.

---

## Encoding Orchestration and Capacity Planning

When Marcus hits upload, a chain of events fires:

{% mermaid() %}
sequenceDiagram
    participant S3
    participant Lambda
    participant SQS
    participant ECS
    participant CDN

    S3->>Lambda: ObjectCreated event
    Lambda->>Lambda: Validate file, extract metadata
    Lambda->>SQS: Create encoding job message

    SQS->>ECS: ECS task pulls job
    ECS->>ECS: GPU encoding (18s)
    ECS->>S3: Upload encoded segments
    ECS->>SQS: Completion message

    SQS->>Lambda: Trigger post-processing
    Lambda->>CDN: Invalidate cache, trigger warming
    Lambda-->>Client: WebSocket: "Video live!"
{% end %}

### Event-Driven Architecture Benefits

**Why event-driven beats API polling:**

| Approach | Coupling | Scalability | Resilience |
| :--- | :--- | :--- | :--- |
| **API polling** | Tight (upload waits for encoding) | Limited (connection held) | Poor (timeout = failure) |
| **Event-driven** | Loose (fire and forget) | Unlimited (queue buffers) | High (retry built-in) |

**Decoupling:** Upload service completes immediately. Marcus sees "Processing..." and can start recording his next video.

**Buffering:** Saturday 2 PM spike of 1,000 uploads in 10 minutes? SQS absorbs the burst, and ECS tasks drain the queue at their own pace.

**Resilience:** GPU task crashes mid-encode? The message returns to the queue and another task retries, while the idempotency key prevents duplicate processing.

### ECS Auto-Scaling Configuration

**Scaling metric:** SQS `ApproximateNumberOfMessages`

| Queue Depth | Action | Target State |
| :--- | :--- | :--- |
| <50 | Scale in (if >10 tasks) | Baseline |
| 50-100 | Maintain | Normal |
| >100 | Scale out (+10 tasks) | Burst |
| >500 | Scale out (+20 tasks) | Emergency |

**Scaling math:** Using the 200 videos/task/hour throughput from the capacity calculation:

{% katex(block=true) %}
\begin{aligned}
\text{Queue depth target} &= 100 \text{ (ensures <5 min wait)} \\
\text{Tasks needed} &= \frac{\text{queue depth} \times 18\,\text{s}}{300\,\text{s target}} = \frac{100 \times 18}{300} = 6\,\text{tasks minimum}
\end{aligned}
{% end %}

**Scale-out trigger:**

{% katex(block=true) %}
\text{If } \frac{\text{queue\_depth}}{\text{current\_tasks}} > 15 \text{ videos/task} \Rightarrow \text{add 10 tasks}
{% end %}

### Reserved vs On-Demand Capacity

<div class="illustrative">

| Capacity Type | Instances | Utilization | Monthly Cost | Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **Reserved** | 10 | 60% avg | $2,307 (40% discount) | Baseline weekday traffic |
| **On-Demand** | 0-40 | Burst only | $19-84/peak day | Saturday/Sunday peaks |

</div>

**Reserved instance calculation:**

{% katex(block=true) %}
\begin{aligned}
\text{Reserved hourly} &= \$0.526 \times 0.6 = \$0.316/\text{hr} \\
\text{Monthly (10 instances)} &= 10 \times \$0.316 \times 730 = \$2{,}307/\text{month}
\end{aligned}
{% end %}

**On-demand burst calculation:**

{% katex(block=true) %}
\begin{aligned}
\text{Saturday peak} &= 15\text{K videos in 4 hours} \\
\text{Total tasks needed} &= \frac{15{,}000}{200 \times 4} = 19\,\text{tasks} \\
\text{On-demand tasks} &= 19 - 10\,\text{reserved} = 9\,\text{tasks} \\
\text{Cost per Saturday} &= 9 \times 4 \times \$0.526 = \$19/\text{Saturday}
\end{aligned}
{% end %}

### GPU Quota Management

AWS quotas by region, starting from the working 8 vCPUs per region:

<div class="illustrative">

| Region | Starting Quota | Required | Request Lead Time |
| :--- | :--- | :--- | :--- |
| us-east-1 | 8 vCPUs (2 g4dn.xlarge) | 200 vCPUs (50 instances) | 3-5 business days |
| us-west-2 | 8 vCPUs | 100 vCPUs (backup region) | 3-5 business days |
| eu-west-1 | 8 vCPUs | 50 vCPUs (EU creators) | 5-7 business days |

</div>

Apply the mitigation strategy from the architectural section: request 4-8 weeks before launch, request 2x expected need, and have fallback regions approved.

### Graceful Degradation

When GPU quota is exhausted (queue depth >1,000):

<div class="illustrative">

| Option | Queue trigger | Creator impact | GDPR safe | Monthly cost |
|--------|---------------|----------------|-----------|--------------|
| CPU fallback encoding | >80% CPU | +2-4 min delay | Yes | No additional |
| Rate limiting | >500 uploads/hr | Queue position shown | Yes | No additional |
| Multi-region same-jurisdiction | Cross-AZ latency >50ms | None | Yes | +$8K |
| Region-pinned pools | GDPR Article 44 applies | None | Yes | +$3.8K |

</div>

CPU fallback and rate limiting cost nothing incremental but degrade creator experience: CPU fallback pushes encoding to 120s (beyond the \\(k_c = 4.5\\) cliff's safe zone), while rate limiting introduces visible queuing. Both are zero-cost stopgaps that cannot be sustained. Same-jurisdiction overflow (+$8K/month) preserves the <30s SLO without GDPR exposure. Region-pinned pools (+$3.8K/month) eliminate the failure mode entirely by pre-provisioning capacity per data residency zone, making overflow within a jurisdiction unnecessary. The fallback priority order is: rate limiting (immediate, zero cost) then same-jurisdiction GPU overflow (GDPR-safe, ~20s) then CPU fallback (same-region, GDPR-safe, 120s). Cross-jurisdiction routing is a one-way door, so it cannot serve as a fallback.

**Option C: Multi-Region Encoding**

Multi-region encoding with cross-jurisdiction overflow is reclassified from a two-way to a one-way door by GDPR Article 44. The Ingress Latency Penalty and Reclassification sections below derive the $13.4M exposure.

If us-east-1 queue >500, route overflow to us-west-2:

{% mermaid() %}
graph TD
    Job[Encoding Job] --> Router{Queue Depth?}

    Router -->|<500| East[us-east-1<br/>Primary]
    Router -->|≥500| West[us-west-2<br/>Overflow]

    East --> S3East[S3 us-east-1]
    West --> S3West[S3 us-west-2]

    S3East --> Replicate[Cross-region<br/>replication]
    S3West --> Replicate

    Replicate --> CDN[CloudFront<br/>Origin failover]
{% end %}

**This diagram is incomplete.** It omits the critical constraint: GDPR data residency. Routing an EU creator's upload to a US GPU instance constitutes cross-border data transfer under GDPR Article 44. The following analysis quantifies the latency penalty and reclassifies multi-region encoding from a two-way door to a one-way door.

#### Ingress Latency Penalty: EU Creator to US GPU

When eu-west-1 quota is exhausted and Marcus (Frankfurt) is routed to us-east-1:

{% katex(block=true) %}
\begin{aligned}
\text{Cross-region upload:} \quad & \frac{87\text{MB} \times 8}{50\,\text{Mbps (cross-Atlantic)}} = 13.9\text{s} \\[4pt]
\text{Same-region upload:} \quad & \frac{87\text{MB} \times 8}{500\,\text{Mbps (intra-region)}} = 1.4\text{s} \\[4pt]
\text{Upload penalty:} \quad & +12.5\text{s}
\end{aligned}
{% end %}

The 50 Mbps cross-Atlantic estimate is conservative: it reflects S3 Transfer Acceleration with CloudFront edge routing (without acceleration, raw cross-Atlantic throughput for large uploads is 30-80 Mbps depending on TCP window scaling and path congestion). Intra-region S3 throughput reaches 500+ Mbps due to co-located availability zones.

**Full pipeline comparison:**

<div class="illustrative">

| Stage | Same-Region | Cross-Region (EU to US) | Delta |
| :--- | ---: | ---: | ---: |
| S3 upload | 1.4s | 13.9s | +12.5s |
| GPU encoding | 18.0s | 18.0s | 0s |
| S3 replication back to EU | 0s | 8.0s | +8.0s |
| **Total pipeline** | **19.4s** | **39.9s** | **+20.5s** |

</div>

Cross-region encoding is **2.1x slower**: the GPU doesn't care where the bits came from, but network physics adds 20.5 seconds of overhead.

#### Creator Patience Threshold Violation

Applying the creator Weibull model (\\(\lambda_c = 90\\)s, \\(k_c = 4.5\\)) to both pipeline times:

{% katex(block=true) %}
\begin{aligned}
F_c(19.4\text{s}) &= 1 - \exp\left[-\left(\frac{19.4}{90}\right)^{4.5}\right] = 0.001 \quad (0.1\% \text{ - deep in safe zone}) \\[6pt]
F_c(39.9\text{s}) &= 1 - \exp\left[-\left(\frac{39.9}{90}\right)^{4.5}\right] = 0.025 \quad (2.5\% \text{ - entering ramp}) \\[6pt]
F_c(60\text{s}) &= 1 - \exp\left[-\left(\frac{60}{90}\right)^{4.5}\right] = 0.149 \quad (14.9\% \text{ - danger zone})
\end{aligned}
{% end %}

Cross-region routing doesn't hit the \\(k_c = 4.5\\) cliff (that's at ~90-120s), but it exits the safe zone. At 39.9s, creator abandonment is **25x higher** than same-region (2.5% vs 0.1%). And this is the *best case*: any additional delay from network congestion, S3 throttling, or replication backlog pushes toward 60s where \\(F_c = 14.9\\%\\).

The 30s creator patience threshold from the Creator Patience Model section maps directly:

<div class="illustrative">

| Pipeline Time | Perception | \\(F_c\\) | Cross-Region Risk |
| :--- | :--- | ---: | :--- |
| **<30s** | Acceptable (YouTube parity) | <0.7% | Same-region achieves this |
| **30-60s** | Creator notices delay, 5% open competitor tab | 0.7%-14.9% | Cross-region lands here |
| **60-120s** | "This is slow", 15% comparing | 14.9%-97.4% | Cross-region + any delay |
| **>120s** | "Something is wrong" / platform comparison | >97.4% | CPU fallback |

</div>

**Verdict:** Cross-region encoding violates the <30s SLO. Same-region encoding (19.4s) is safely under threshold. The 20.5s penalty is survivable on its own, but it moves the operating point from "safe" to "degraded". For a supply-side constraint with \\(k_c = 4.5\\) cliff behavior, the degraded zone leaves no margin for variance.

#### GDPR: Physics Meets Regulation

[Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md) establishes region-pinned storage for GDPR compliance (EU data stored in EU infrastructure). [Why Protocol Choice Locks Physics For Years](@/blog/2025-11-29/index.md) shows that GDPR fine exposure ($13M) exceeds QUIC protocol benefit ($0.38M @3M DAU), so compliance always takes precedence.

Cross-region GPU routing for EU creators creates a direct conflict with both principles:

**Legal exposure:** Creator video content contains personal data: faces, voices, location metadata, device identifiers. Processing in us-east-1 constitutes cross-border data transfer under GDPR Article 44. AWS provides Standard Contractual Clauses (SCCs) for US processing. After Schrems II (CJEU C-311/18, 2020), these require:
- Transfer impact assessments per destination country
- Supplementary technical measures (encryption in transit is necessary but may not be sufficient)
- Documentation that US surveillance laws don't undermine protections

The EU-US Data Privacy Framework, adopted in July 2023, adds a route for transfers to certified US recipients. It rests on an adequacy decision that has been challenged in court, so a routing rule built on it inherits that legal risk.

**The regulatory asymmetry:**

{% katex(block=true) %}
\begin{aligned}
\text{Cross-region benefit:} \quad & \text{Avoid 120s CPU fallback during peak} \\
&\approx 975 \text{ videos/Saturday × \$0.02 GPU savings} = \$19.5\text{/week} \\[6pt]
\text{GDPR fine exposure:} \quad & \text{Up to } 4\% \text{ of annual turnover or €20M} \\
&\text{At 3M DAU: } \$13\text{M (from the protocol analysis)} \\[6pt]
\text{Risk ratio:} \quad & \frac{\$13\text{M fine}}{\$1.0\text{K/year savings}} \approx 12{,}800\times
\end{aligned}
{% end %}

No engineering optimization justifies 12,800x regulatory risk. The cross-region overflow path is a regulatory one-way door disguised as an operational two-way door.

#### Reclassification: Two-Way Door to One-Way Door

The blast radius comparison table below currently classifies multi-region encoding as:

<div class="illustrative">

| Decision | Blast Radius | T_recovery | Review Scope |
| :--- | ---: | :--- | :--- |
| Multi-region Encoding (current) | $0.43M | 3 months | Senior Engineer + Tech Lead |

</div>

This assumes operational blast radius only. With GDPR constraint:

<div class="illustrative">

| Decision | Blast Radius | T_recovery | Review Scope |
| :--- | ---: | :--- | :--- |
| Multi-region Encoding **(GDPR-constrained)** | **$13.4M** | **12-18 months** | **Cross-functional / ARB + Legal** |

</div>

The reclassification is driven by three irreversibility factors:

1. **Legal irreversibility.** Once personal data has been processed in a non-EU jurisdiction without a valid transfer mechanism, the GDPR violation has occurred. You cannot "un-process" the data. Even if you immediately revert routing, the transfer is on record.

2. **Contractual lock-in.** DPA (Data Processing Agreement) amendments, transfer impact assessments, and SCC supplements create 6-12 month legal procurement cycles. Engineering cannot make these decisions alone, because they require Legal, Privacy, and Compliance review.

3. **Architecture lock-in.** Per-region GPU quota management, per-region S3 buckets, and region-aware routing logic create infrastructure that is 6+ months to restructure. The "3-month recovery" estimate assumed changing a routing rule, while the actual recovery requires unwinding legal agreements and infrastructure simultaneously.

#### The Correct Architecture: Region-Pinned GPU Pools

Deploy dedicated GPU capacity per data residency zone, so overflow never crosses a jurisdiction:

{% mermaid() %}
graph TD
    Job[Encoding Job] --> GeoRouter{Creator<br/>Region?}

    GeoRouter -->|EU creator| EURouter{eu-west-1<br/>Queue?}
    GeoRouter -->|US creator| USRouter{us-east-1<br/>Queue?}
    GeoRouter -->|APAC creator| APACRouter{ap-southeast-1<br/>Queue?}

    EURouter -->|<500| EU1[eu-west-1<br/>GPU Pool]
    EURouter -->|≥500| EU2[eu-central-1<br/>EU Overflow]

    USRouter -->|<500| US1[us-east-1<br/>GPU Pool]
    USRouter -->|≥500| US2[us-west-2<br/>US Overflow]

    APACRouter -->|<500| AP1[ap-southeast-1<br/>GPU Pool]
    APACRouter -->|≥500| AP2[ap-northeast-1<br/>APAC Overflow]

    EU1 --> S3EU[S3 eu-west-1]
    EU2 --> S3EU
    US1 --> S3US[S3 us-east-1]
    US2 --> S3US
    AP1 --> S3AP[S3 ap-southeast-1]
    AP2 --> S3AP

    S3EU --> CDN[CloudFront<br/>Multi-origin]
    S3US --> CDN
    S3AP --> CDN
{% end %}

**Overflow rules:**
- **US overflow:** us-east-1 → us-west-2 (same jurisdiction, so no GDPR issue)
- **EU overflow:** eu-west-1 → eu-central-1 (same jurisdiction: Frankfurt stays in the EU)
- **APAC overflow:** ap-southeast-1 → ap-northeast-1 (subject to local data protection laws)
- **NEVER:** eu-west-1 → us-east-1 (GDPR Article 44 violation)

**Cost impact:**

<div class="illustrative">

| Architecture | GPU Capacity | Monthly Cost | Pipeline % |
| :--- | :--- | ---: | ---: |
| Single-region + overflow | 200 vCPUs (1 region) | $4,380 | 11% |
| Region-pinned pools | 375 vCPUs (3 regions) | $8,210 | 21% |
| **Delta** | +175 vCPUs | **+$3,830/mo** | +10pp |

</div>

The +$3,830/month ($46K/year) cost is 0.35% of the GDPR fine exposure ($13M). Spending $46K to avoid a $13M exposure is asymmetric risk in its plainest form.

**Decision:** Region-pinned GPU pools as primary strategy. Same-jurisdiction overflow (eu-west-1 → eu-central-1) maintains <30s SLO without GDPR exposure. CPU fallback remains the last-resort degradation, and it is always same-region, making it GDPR-safe by default.

### Peak Traffic Patterns

<div class="illustrative">

| Time Window | % Daily Uploads | Strategy |
| :--- | :--- | :--- |
| **Saturday 2-6 PM** | 30% | Full burst capacity, same-jurisdiction overflow |
| **Sunday 10 AM-2 PM** | 15% | 50% burst capacity |
| **Weekday 6-9 PM** | 10% | Baseline + 20% buffer |
| **Weekday 2-6 AM** | 2% | Minimum (scale-in) |

</div>

**Predictive scaling:** Schedule scale-out 30 minutes before expected peaks. Don't wait for queue to grow.

GPU quotas are the real bottleneck, more than encoding speed. The working starting quota (8 vCPUs = 2 instances = 400 videos/hour) cannot handle Saturday peak (3,750/hour). For extreme spikes (viral creator uploads 100 videos): queue fairly, show accurate ETA, don't promise what you can't deliver.

---

## Cost Analysis: Creator Pipeline Infrastructure

The previous sections detailed what to build. This section answers whether you can afford it and whether the investment pays back.

**Target:** Creator pipeline (encoding + captions + analytics) within infrastructure budget.

### Cost Components at 50K Uploads/Day

The cost model is built at the 50K uploads/day design point, which the expected upload rate reaches at about 20M DAU. The series budgets this full design-point cost from the 3M DAU baseline and keeps the same 50K/day-per-3M-DAU rate at every scale below. That is about 7 times the ~7K uploads/day expected at 3M DAU, so the cost per DAU, the Constraint Tax and every pipeline ROI in this post are conservative. Billed at the expected ~7K uploads/day (encoding, captions, storage and orchestration scale with uploads, and the analytics cluster does not), the same unit costs give about $18.3K/month ($0.22M/year) at 3M DAU.

<div class="illustrative">

| Component | Daily Cost | Monthly Cost | % of Pipeline |
| :--- | :--- | :--- | :--- |
| **GPU encoding** | $146 | $4,380 | 11% |
| **ASR captions** | $625 | $18,750 | 49% |
| **Analytics (Kafka+Flink+CH)** | $500 | $15,000 | 39% |
| **S3 storage** | $2.30 | $69 | <1% |
| **Lambda/orchestration** | $15 | $450 | 1% |
| **TOTAL** | **$1,288** | **$38,649** | 100% |

</div>

### Cost Per DAU

{% katex(block=true) %}
\begin{aligned}
\text{Monthly pipeline cost} &= \$38{,}649 \\
\text{DAU} &= 3\text{M} \\
\text{Cost per DAU} &= \frac{\$38{,}649}{3{,}000{,}000} = \$0.0129/\text{DAU}
\end{aligned}
{% end %}

**Budget check:**
- Total infrastructure target: <$0.20/DAU (the cost driver in [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md))
- Creator pipeline: $0.0129/DAU (6.5% of total budget)
- Remaining for CDN, compute, ML, etc.: $0.187/DAU

**Constraint Tax Check (Check #1 Economics):** This \\(\\$0.46\\)M/year pipeline cost is the second component of the series' cumulative Constraint Tax (\\(\\$2.90\\)M dual-stack from [Why Protocol Choice Locks Physics For Years](@/blog/2025-11-29/index.md) + \\(\\$0.46\\)M pipeline = \\(\\$3.36\\)M/year). At 10% operating margin, the Constraint Tax requires **1.61M DAU to break even** and **4.82M DAU to clear the 3x threshold**, which supports the series' 3M DAU baseline as approaching the minimum scale for these recommendations. See the Constraint Tax breakeven in [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md#applying-check-1-economics-the-constraint-tax-breakeven) for the full derivation and sensitivity analysis. Platforms below 1.6M DAU cannot afford this pipeline and should use CPU encoding and batch analytics instead.

### ROI Threshold Validation (Law 4)

Using the Universal Revenue Formula (Law 1) and 3x ROI threshold (Law 4):

{% katex(block=true) %}
\text{ROI} = \frac{\Delta R_{\text{annual}}}{C_{\text{annual}}} = \frac{\text{Creator Churn Prevented} \times \text{Content Multiplier} \times \text{ARPU}}{\text{Pipeline Cost}} \geq 3.0
{% end %}

<div class="illustrative">

| Scale | Creators | 5% Churn Loss | Revenue Protected | Pipeline Cost | ROI | Threshold |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| **3M DAU** | 30,000 | 1,500 | $859K/year | $464K/year | **1.9x** | Below 3x |
| **10M DAU** | 100,000 | 5,000 | $2.87M/year | $1.26M/year | **2.3x** | Below 3x |
| **50M DAU** | 500,000 | 25,000 | $14.3M/year | $5.04M/year | **2.8x** | Below 3x |

</div>

At the budgeted design-point cost, creator pipeline ROI never exceeds the 3x threshold at any scale analyzed. Billed at the expected ~7K uploads/day, the 3M DAU ROI would be about 3.9x ($859K / $0.22M). The sub-3x result is therefore a property of the conservative budget, and the investment case below does not depend on it.

**Why This Differs from Strategic Headroom:**

The Strategic Headroom framework of [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md#strategic-headroom-investments) justifies sub-threshold investments when ROI scales super-linearly (fixed costs, linear revenue). Creator Pipeline does NOT qualify:

<div class="illustrative">

| Criterion | Protocol Migration | Creator Pipeline | Assessment |
| :--- | :--- | :--- | :--- |
| ROI @3M DAU | 0.60x | 1.9x | Both below threshold |
| ROI @10M DAU | 2.0x | 2.3x | Protocol scales, Pipeline doesn't |
| Scale factor | 3.3x | 1.2x | **Pipeline costs scale with creators** |
| Cost structure | Fixed ($2.90M) | Variable ($0.0129/DAU) | Near-linear scaling (fixed analytics amortize slightly) |

</div>

Creator Pipeline ROI scales only 1.2x (from 1.9x to 2.3x) because **both revenue and costs scale linearly with creator count**. More creators = more encoding = more costs. The fixed-cost leverage that enables Strategic Headroom doesn't apply.

**Existence Constraint Classification:**

Creator Pipeline requires a different justification: **Existence Constraints**. The 3x ROI threshold (Law 4) assumes the platform continues to exist whether or not the optimization is made. For creator infrastructure, that assumption fails.

**System-Dependency Graph:**

The platform's value chain has a strict dependency ordering. If any node's output goes to zero, every downstream node also goes to zero, however well optimized it is.

{% mermaid() %}
graph LR
    A["Creators<br/>(supply)"] --> B["Content Catalog<br/>(50K videos)"]
    B --> C["Recommendation Engine<br/>(ML personalization)"]
    C --> D["Viewer Engagement<br/>(session depth)"]
    D --> E["Revenue<br/>($62.7M/year @3M DAU)"]

    B --> F["Prefetch Model<br/>(cache hit rate)"]
    F --> D

    style A fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style E fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

Every revenue dollar flows through the Creator node. The partial derivative formalizes this:

{% katex(block=true) %}
\frac{\partial \text{Revenue}}{\partial \text{Creators}} \neq 0 \quad \text{(creators contribute to revenue)}
{% end %}

But the existence constraint is stronger than "creators contribute." It's that creator count has a **minimum viable threshold** below which the platform cannot sustain viewer engagement:

{% katex(block=true) %}
\exists \; C_{\min} \text{ such that } C < C_{\min} \implies \frac{\partial \text{Platform}}{\partial \text{Optimization}_i} = 0 \quad \forall \; i
{% end %}

Below \\(C_{\min}\\), no optimization matters. Latency improvements, protocol migration and ML personalization all produce zero marginal revenue because the content catalog is too thin to retain viewers. The ROI formula divides revenue-protected by cost, but if revenue-protected is zero (because the platform doesn't exist), ROI is undefined, which is worse than sub-threshold.

**Why this renders Law 4 secondary:**

Law 4 asks: "Does this investment return 3x its cost?" That question presupposes the platform survives either way. For creator infrastructure, the counterfactual is a "platform with insufficient content leading to viewer churn, then revenue collapse, then platform death," far worse than a "platform with slower encoding." The ROI framework compares two operating states. An existence constraint compares an operating state to a non-operating state.

| Framework | Assumes | Applies When | Creator Pipeline |
| :--- | :--- | :--- | :--- |
| **Law 4 (3x ROI)** | Platform survives either way | Optimizations within a viable system | Fails: 1.9x at 3M DAU |
| **Strategic Headroom** | ROI scales super-linearly | Fixed costs, scaling revenue | Fails: costs scale linearly with creators |
| **Existence Constraint** | Platform dies without investment | Supply-side minimum viable threshold | Applies: no creators = no platform |

**The distinction matters:**
- **Strategic Headroom** (Protocol): Sub-threshold ROI justified by super-linear scaling at achievable scale
- **Existence Constraint** (Creator Pipeline): Sub-threshold ROI justified because the counterfactual is platform non-existence

**Decision:** Proceed with the creator pipeline despite sub-3x ROI, because existence constraints override optimization thresholds. This is a stricter exception than Strategic Headroom: here the ROI denominator (cost) is finite, while the penalty for not investing is the whole revenue stream ($62.7M/year at 3M DAU).

**But existence constraints are dangerous.** Any team can claim their project is "existential." Without falsification criteria, the existence constraint becomes a blank check for inefficient engineering spend. The next section defines what evidence would disprove the claim.

### Falsification Criteria: When Encoding Speed Is NOT an Existence Constraint

The existence constraint argument for creator pipeline rests on a causal chain: encoding speed → creator retention → content supply → platform viability. Each link in the chain is an empirical claim that can be tested and falsified.

**The causal chain:**

{% mermaid() %}
graph LR
    A["Encoding Speed<br/>(<30s target)"] -->|"Claim: causes"| B["Creator Retention<br/>(5% annual churn)"]
    B -->|"Claim: causes"| C["Content Supply<br/>(50K videos)"]
    C -->|"Claim: causes"| D["Platform Viability<br/>(revenue > costs)"]

    E["Monetization<br/>($/1K views)"] -->|"Alternative cause"| B
    F["Audience Size<br/>(views/video)"] -->|"Alternative cause"| B
    G["Competing Platforms<br/>(TikTok, YouTube)"] -->|"Alternative cause"| B
{% end %}

**Falsification tests (any ONE of these weakens the existence constraint for encoding speed, and F1 and F2 together disprove it):**

| # | Test | Falsification Threshold | Data Required | Interpretation if Falsified |
| :--- | :--- | :--- | :--- | :--- |
| F1 | Correlation between encoding speed and creator 90-day retention | \\(r < 0.10\\) (encoding) while \\(r > 0.50\\) (monetization) | Creator cohort analysis: retention ~ encoding_p95 + revenue_per_1K + audience_size | Encoding is hygiene, and something else drives retention. Invest in creator monetization. |
| F2 | Within-creator encoding speed variation vs churn | \\(\hat{\beta}_{\text{encoding}} < 0.05\\) in fixed-effects logistic regression | Panel data: same creator experiences different encoding times across uploads | No causal effect. Encoding correlation is confounded by platform quality perception. |
| F3 | Natural experiment: encoding queue spike (>120s) with no creator churn increase | Churn rate during spike at most 1.1x baseline | Queue spike incident data (planned maintenance, GPU quota exhaustion) | Creators tolerate encoding delays. The \\(k_c = 4.5\\) cliff model is wrong. |
| F4 | Creator exit survey: encoding speed ranked below top-3 churn reasons | <10% cite encoding speed | Structured exit surveys (n>200, forced-rank of 8+ factors) | Other factors dominate. Encoding investment has lower priority. |
| F5 | Platform comparison: competitors with slower encoding retain creators equally | No significant retention difference (p>0.05) | Cross-platform creator cohort (creators active on multiple platforms) | Encoding speed is not a competitive differentiator at current quality levels. |
| F6 | Content catalog below \\(C_{\min}\\) but platform survives via licensed/curated content | Platform retains >50% of DAU with <1,000 active creators | Historical data or A/B test with content substitution | Creator supply is substitutable. Existence constraint doesn't apply. |

**Pre-Investment Pilot (2 weeks, 100 creators):** Before committing $464K/year, run F2's within-creator fixed-effects logistic regression on a short outcome window: encoding time versus return-to-upload within 2 weeks (a 2-week pilot cannot observe 90-day churn). If the encoding coefficient stays below F2's 0.05 threshold, the encoding-to-retention causal claim is not supported, and the money goes to creator revenue share improvements. This 2-week pilot costs approximately $8K in engineering time, cheap insurance against a $464K/year commitment.

**What "falsified" means operationally:**

If F1 and F2 both hold (encoding speed has negligible correlation AND no causal effect on retention), encoding speed is a **hygiene factor**. It needs to be "good enough" (say, <120s), and that does not justify paying for <30s. Captions stay either way (accessibility requires them), and GPU encoding remains the cheaper encoder per video, so the premium that hygiene status removes is the speed machinery. The rational response:

1. Size the GPU fleet for a ~120s target without burst headroom, and replace stream analytics with hourly batch ($120K/year saved, $15K against $5K a month)
2. Redirect the savings to the actual retention driver (likely monetization: higher revenue share, creator fund, or audience growth tools)
3. Reclassify creator pipeline from "existence constraint" to "hygiene factor" in the constraint sequence

**What "not falsified" means operationally:**

If F1 shows \\(r > 0.30\\) for encoding speed AND F2 shows \\(\hat{\beta}_{\text{encoding}} > 0.20\\) AND F3 shows churn spikes during encoding delays, the existence constraint is validated. Proceed with the GPU pipeline investment, but instrument the causal chain continuously, because existence constraints can become hygiene factors as the platform matures and creators build switching costs (audience, revenue, community).

**Current status:** The existence constraint is **hypothesized and still unvalidated.** The UX threshold tiers (0%/5%/15%/65%/95% churn at encoding delays) are heuristics from the [creator patience analysis](#creator-patience-model-adapted-weibull) above and were never measured. The \\(k_c = 4.5\\) Weibull shape parameter is hypothesized. Proceeding with the $464K/year investment is a bet on the causal chain being correct. The bet is defensible given the asymmetric risk (platform death if wrong about encoding not mattering, against roughly $120K/year of overspend if wrong about encoding mattering), but it is still a bet.

**Required instrumentation (before first renewal of GPU commitments):**

1. Add `encoding_complete_timestamp` to creator upload events
2. Run F2 (within-creator fixed-effects regression) on first 6 months of data
3. Deploy exit survey (F4) for all creators who go inactive >30 days
4. If F1+F2 falsify the encoding→retention link, move to the hygiene configuration (smaller GPU fleet, batch analytics) at the next GPU commitment renewal

### Cost Derivations

**GPU encoding:** 50K videos x 18s = 250 GPU-hours/day x $0.526/hr = $131.50, plus about 11% overhead = **$146/day** (11% of pipeline)

**ASR captions:** 50K videos x 1 min x $0.0125/min = **$625/day** (49% of pipeline, the dominant cost)

### Sensitivity Analysis

<div class="illustrative">

| Scenario | Variable | Pipeline Cost | Impact |
| :--- | :--- | :--- | :--- |
| **Baseline** | 50K uploads, Deepgram | $38.6K/month | 0% |
| **Upload 2x** | 100K uploads | $67.4K/month | +75% |
| **ASR +20%** | Deepgram price increase | $42.4K/month | +10% |
| **GPU +50%** | Instance price increase | $40.8K/month | +6% |
| **Self-hosted Whisper** | At 100K uploads | $52.1K/month | +35% (but scales better) |

</div>

Caption cost dominates: a 20% Deepgram price increase has more impact than a 50% GPU price increase.

### Cost Optimization Opportunities

<div class="illustrative">

| Optimization | Savings | Trade-off |
| :--- | :--- | :--- |
| **Batch caption API calls** | 10-15% | Adds 5-10s latency |
| **Off-peak GPU scheduling** | 20% (spot instances) | Risk of interruption |
| **Caption only >30s videos** | 40% | Short videos lose accessibility |
| **Self-hosted Whisper at scale** | 29% at 100K+/day | Operational complexity (see ASR Provider Comparison) |

</div>

Two costs are non-negotiable:

**Captions ($78K-$228K/year):** WCAG compliance requires captions. Cannot reduce coverage without legal/accessibility risk.

**Analytics ($180K/year):** <30s latency requires stream processing. Batch would save $10K/month but break creator iteration workflow. Creator retention ($344K/year protected by real-time analytics, derived above, a 1.9x return on its own) and creator experience parity justify the spend.

Pipeline cost per DAU decreases with scale ($0.0129 at 3M → $0.0084 at 50M) as fixed analytics costs amortize.

---

### Anti-Pattern: GPU Infrastructure Before Creator Economics

In this scenario, a 200K DAU platform invests $38K/month in GPU encoding infrastructure before validating that encoding speed drives creator retention.

<div class="illustrative">

| Decision Stage | Local Optimum (Engineering) | Global Impact (Platform) | Constraint Analysis |
| :--- | :--- | :--- | :--- |
| Initial state | 2-minute encoding queue, 8% creator churn | 2,000 creators, $1.29/1K view payout | Unknown root cause |
| Infrastructure investment | Encoding reduced to 30s (75% improvement) | Creator churn unchanged at 8% | Metric: Encoding optimized |
| Cost increases | Pipeline added: $38.6K/month (+$464K/year) | Burn rate increases, runway shrinks | Wrong constraint optimized |
| Reality check | Creators leave for YouTube's $3-5 CPM | Should have improved revenue share | Encoding wasn't the constraint |
| Terminal state | Fast encoding, no creators left | Platform dies with excellent infrastructure | Local optimum, wrong problem |

</div>

**Vine:** Vine achieved instant video publishing in 2013 and was technically superior to its competitors. Creators still left because they couldn't monetize 6-second videos. TikTok launched its Creator Fund ($200M, 2020) within 2 years of its US expansion. Infrastructure follows economics, and the reverse does not hold.

**Twitch:** Processing of uploaded Twitch videos has a reputation for being slow, and creators stay anyway because of subscriber revenue, bits, and established audiences. There, encoding speed is a hygiene factor that does not set the platform apart.

**Correct sequence:** Validate encoding causes churn (instrumented funnel, exit surveys, cohort analysis), THEN invest in GPU infrastructure. Skipping validation gambles $464K/year on an unverified assumption.

---

## When NOT to Optimize Creator Pipeline

Six scenarios where the math says "optimize" but reality says "wait":

| Scenario | Signal | Why Defer | Action |
| :--- | :--- | :--- | :--- |
| **Demand unsolved** | p95 >400ms, no protocol migration | Users abandon before seeing content | Fix latency first |
| **Churn not measured** | No upload-to-retention attribution | May churn for other reasons | Instrument funnel, prove causality |
| **Volume <500K DAU** | <5K creators, <10K uploads/day | ROI = 0.4x (fails threshold) | Use CPU encoding for PMF |
| **GPU quota not secured** | Launch <2 weeks, no request | Working starting quota of 8 vCPUs (2 instances), and even an 11-instance baseline gives a 2.8hr queue | Submit immediately, have CPU fallback |
| **Caption budget rejected** | Finance denies $625/day | WCAG non-negotiable (accessibility lawsuit exposure) | Escalate as compliance |
| **Analytics team unavailable** | No Kafka/Flink expertise | Real-time requires specialists | Use batch ($5K/mo, 30-60min latency) |

The creator pipeline is the THIRD constraint, and solving supply before demand destroys capital.

---

### One-Way Door Analysis: Pipeline Infrastructure Decisions

<div class="illustrative">

| Decision | Reversibility | Blast Radius (\\(R_{\text{blast}}\\)) | Recovery Time | Analysis Depth |
| :--- | :--- | ---: | :--- | :--- |
| **GPU instance type (T4 vs A10G)** | Two-way | $50K | 1 week | Ship & iterate |
| **ASR provider (Deepgram vs Whisper)** | Two-way | $180K | 2 weeks | A/B test first |
| **Analytics architecture (Batch vs Stream)** | One-way | **$859K** | 6 months | 100x rigor |
| **Multi-region encoding** (same-jurisdiction) | Two-way | $429K | 3 months | Ship & iterate |
| **Multi-region encoding** (cross-jurisdiction/GDPR) | **One-way** | **$13.4M** | 12-18 months | **Cross-functional / ARB + Legal** |

</div>

**Blast radius derivations** (using the formula from [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md#one-way-doors-when-you-can-t-turn-back)):

<div class="illustrative">

| Decision | Calculation | Result |
| :--- | :--- | ---: |
| GPU instance type | $50K/year delta x 1 week recovery (approximately $1K actual, rounded to annual delta) | $50K |
| ASR provider | $180K/year delta x 2 weeks recovery (approximately $7K actual, rounded to annual delta) | $180K |
| Analytics architecture | 30K creators x $573 LTV x 0.10 P(wrong) x 0.5 years | **$859K** |
| Multi-region encoding (operational only) | 30K creators x $573 LTV x 0.10 P(wrong) x 0.25 years | **$429K** |
| Multi-region encoding (GDPR-constrained) | $429K operational + $13M GDPR fine exposure | **$13.4M** |

</div>

**Architecture Decision Priority (blast radius comparison across series):**

<div class="illustrative">

| Decision | Blast Radius | T_recovery | Series Reference | Review Scope |
| :--- | ---: | :--- | :--- | :--- |
| **Protocol Migration** (QUIC+MoQ) | $18.82M | 3 years | [Why Protocol Choice Locks Physics For Years](@/blog/2025-11-29/index.md) | **Cross-functional / ARB** |
| **Multi-region Encoding** (GDPR) | **$13.4M** | 12-18 months | This document | **Cross-functional / ARB + Legal** |
| **Database Sharding** | $9.41M | 18 months | [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md) | **Cross-functional / ARB** |
| Analytics Architecture | $0.86M | 6 months | This document | Staff Engineer + Team Lead |
| Multi-region Encoding (same-jurisdiction) | $0.43M | 3 months | This document | Senior Engineer + Tech Lead |
| ASR Provider | $0.18M | 2 weeks | This document | Tech Lead |
| GPU Instance Type | $0.05M | 1 week | This document | Engineer |

</div>

Protocol Migration blast radius ($18.82M) exceeds Analytics Architecture ($0.86M) by **21.9x**. But Multi-region Encoding *with GDPR exposure* ($13.4M) is now the second-highest blast radius in the series, up from the third-lowest. This reclassification is why the "Ingress Latency Penalty" analysis in the Graceful Degradation section above replaces naive cross-region overflow with region-pinned GPU pools. The operational blast radius ($0.43M for same-jurisdiction overflow) remains a two-way door, and only cross-jurisdiction routing triggers the one-way door classification.

**Blast Radius Formula:**

The supply-side blast radius derives from the universal formula of [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md#converting-milliseconds-to-dollars), adapted for creator economics:

{% katex(block=true) %}
R_{\text{blast}} = \text{DAU}_{\text{affected}} \times \text{LTV} \times P(\text{failure}) \times T_{\text{recovery}}
{% end %}

For creator pipeline decisions, the LTV term becomes a creator LTV, built from the content multiplier and the daily ARPU of [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md):

{% katex(block=true) %}
\begin{aligned}
\text{Creator LTV}_{\text{annual}} &= \text{Content Multiplier} \times \text{Daily ARPU} \\
&= 10{,}000\,\text{views/year} \times \$0.0573/\text{view} \\
&= \$573/\text{creator/year} \quad \text{(upper bound)}
\end{aligned}
{% end %}

> **Assumption note:** This uses daily ARPU ($0.0573) per view, which implicitly assumes each view represents a unique daily engagement that wouldn't have occurred without this creator's content. This is an upper bound: if users would have watched other content instead, the per-view impact is lower ($0.0573/20, approximately $0.003 per view, since each DAU watches approximately 20 videos). The true value depends on content substitutability. For niche educational content with few alternatives, the upper bound is more appropriate, and for commoditized topics, divide by 5-10x.

**Example: Analytics Architecture Decision at 3M DAU**

Decision: Choose batch processing (saves $120K/year) vs stream processing ($180K/year).

If batch is wrong (creators need real-time feedback for iteration workflow), the recovery requires 6-month migration back to stream processing. During recovery, creator churn accelerates due to broken feedback loop.

{% katex(block=true) %}
\begin{aligned}
\text{Batch savings during recovery} &= \$120\text{K/year} \times 0.5\,\text{years} = \$60\text{K} \\[0.5em]
\text{Blast radius calculation:} \\
R_{\text{blast}} &= \text{Creators} \times \text{Creator LTV} \times P(\text{batch wrong}) \times T_{\text{recovery}} \\
&= 30{,}000 \times \$573/\text{year} \times 0.10 \times 0.5\,\text{years} \\
&= \$859\text{K}
\end{aligned}
{% end %}

**Decision analysis:**

<div class="illustrative">

| Component | Value | Derivation |
| :--- | :--- | :--- |
| Batch annual savings | $120K/year | $10K/month (stream $15K minus batch $5K) |
| Savings during T_recovery | $60K | $120K x 0.5 years |
| Creator LTV (annual) | $573/creator | 10K views x $0.0573 ARPU |
| P(batch wrong) | 10% | Estimated: creator workflow dependency on real-time feedback |
| T_recovery | 6 months | Migration from batch to stream architecture |
| Total creators at risk | 30,000 | 1% of 3M DAU |
| **Blast radius** | **$859K** | 30K x $573 x 0.10 x 0.5 |
| **Downside leverage** | **14.3x** | $859K blast / $60K saved during recovery |

</div>

The 14.3x downside leverage means: for every $1 saved by choosing batch, you risk $14.30 if batch turns out to be wrong. This asymmetry demands the 100x analysis rigor applied to one-way doors. The $120K/year savings only justifies batch if P(batch wrong) < 7% ($60K ÷ $859K), which requires high confidence that creators do not need real-time feedback.

**Check Impact Matrix (from [Why Latency Kills Demand When You Have Supply](@/blog/2025-11-22/index.md#one-way-doors-and-platform-death-checks-the-systems-interaction)):**

The analytics architecture decision illustrates the **Check 2 (Supply) ↔ Check 1 (Economics)** tension:

<div class="illustrative">

| Choice | Satisfies | Stresses | Net Economic Impact |
| :--- | :--- | :--- | :--- |
| **Stream** | Check 2 (Supply: real-time feedback) | Check 1 (Economics: +$120K/year) | Prevents $859K blast radius |
| **Batch** | Check 1 (Economics: saves $120K/year) | Check 2 (Supply: delayed feedback) | Risks $859K if creators need real-time |

</div>

The "cheaper" batch option can make Check 1 fail worse than stream if creator churn materializes. One-way doors require multi-check analysis, because optimizing one check while ignoring second-order effects on other checks is how platforms die while hitting local KPIs.

---

## Summary: Achieving Sub-30s Creator Experience

Marcus uploads at 2:10:00 PM. At 2:10:28 PM, his video is live with captions, cached at regional shields, and visible in his analytics dashboard, twenty-eight seconds end to end. Upload-to-Live Latency, counted from upload completion, is twenty seconds.

### The Five Technical Pillars

<div class="illustrative">

| Pillar | Implementation | Latency Contribution |
| :--- | :--- | :--- |
| **1. Presigned S3 uploads** | Direct-to-cloud, chunked resumability | 8s (87MB at ~87 Mbps on the creator's connection, while the regional comparison's 1.4s assumes a 500 Mbps in-region path) |
| **2. GPU transcoding** | NVIDIA T4, 4-quality parallel ABR | 18s (encoding) |
| **3. Geo-aware cache warming** | 3-shield selective pre-warming | 2s (after encode) |
| **4. ASR captions** | Deepgram parallel processing | 14s (parallel with encode) |
| **5. Real-time analytics** | Kafka to Flink to ClickHouse | 10-30s (after publish) |

</div>

**Total critical path:** 8s upload + 18s encode + 2s publish = **28 seconds** end to end. Upload-to-Live Latency starts when the upload completes: 18s encode + 2s publish = **20 seconds**, within the <30s p95 target.

### Quantified Impact

<div class="illustrative">

| Metric | Value | Derivation |
| :--- | :--- | :--- |
| **Median encoding time** | 20s | 18s encode + 2s overhead |
| **P95 encoding time** | 28s | Queue wait during normal load |
| **P99 encoding time** | 45s | Saturday peak queue backlog |
| **Creator retention protected** | $859K/year @3M DAU | 1,500 creators x 10K views x $0.0573 |
| **Pipeline cost** | $0.0129/DAU | $38.6K/month design-point budget ÷ 3M DAU |

</div>

### Uncertainty Quantification

**Point estimate:** $859K/year @3M DAU (conservative, using 1% active uploaders)

**Uncertainty inputs (one standard deviation each), combined by first-order variance decomposition with independent errors:**
- Creator churn rate: 5% plus or minus 2% (measurement uncertainty)
- Content multiplier: 10K plus or minus 3K views (engagement variance)
- ARPU: $0.0573 plus or minus $0.005 (Duolingo actual, market variance)

{% katex(block=true) %}
\begin{aligned}
\sigma_R^2 &= R^2 \left[ \left(\frac{\sigma_{\text{churn}}}{\text{churn}}\right)^2 + \left(\frac{\sigma_{\text{mult}}}{\text{mult}}\right)^2 + \left(\frac{\sigma_{\text{ARPU}}}{\text{ARPU}}\right)^2 \right] \\
&= (\$859\text{K})^2 \times \left[ (0.4)^2 + (0.3)^2 + (0.087)^2 \right] \\
&= (\$859\text{K})^2 \times 0.258 \\
\sigma_R &= \$436\text{K}
\end{aligned}
{% end %}

**95% Confidence Interval:** $859K plus or minus 1.96 x $436K = **[$0K, $1.71M]**

The wide confidence interval reflects high uncertainty in creator churn attribution. The lower bound of $0 indicates that if creator churn is due to factors OTHER than encoding latency (monetization, audience, competition), the intervention has zero value.

**Conditional on:**
- **[C1] Encoding latency causes churn** (beyond correlation): requires creator funnel instrumentation
- **[C2] Demand-side latency solved**: viewer p95 <300ms, otherwise creators churn due to viewer abandonment
- **[C3] Content quality sufficient**: bad content encoded fast is still bad content

**Falsified if:** A/B test (fast encoding vs slow encoding) shows creator retention delta <$423K/year (below 1 standard deviation threshold: $859K minus $436K).

### The Supply Side Is Flowing

Marcus uploads at 2:10:00 PM. At 2:10:28 PM, his video is live with captions, cached at regional shields and visible in his analytics dashboard, twenty-eight seconds end to end. He checks the real-time view counter, sees 47 views in the first minute, and starts planning his next tutorial.

The creator pipeline is working: GPU quotas are secured, ASR captions are automated, and analytics are streaming. The supply side of the platform equation is solved.

Sarah opens the app for the first time.

She has no watch history, no quiz results and no engagement signals, so the prefetch model has nothing to learn from. It guesses, and it guesses wrong. The first three videos are basic content she already knows. She swipes impatiently, encounters a fourth irrelevant video, and closes the app. She never returns.

The platform delivers videos in 80ms. Marcus's tutorials are excellent, and the infrastructure runs smoothly. Yet 40% of new users abandon early in their first session, because the recommendation engine can't distinguish a beginner from an expert without data that doesn't exist yet.

The bottleneck was GPU quotas more than GPU speed, caption cost dominates pipeline economics, and the creator pipeline protects $859K/year in creator retention.

The cold start problem remains. Users the system knows well get fast, personalized content, while users it is meeting for the first time get generic delivery, and growth dies in the gap between the two.
