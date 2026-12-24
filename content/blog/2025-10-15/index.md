+++
authors = [ "Yuriy Polyulya" ]
title = "Real-Time Ads Platform: System Foundation & Latency Engineering"
description = "An ad request has to clear a real-time auction, a click prediction and a budget check before a mobile app gives up on it. This post lays the foundation for a platform built around that deadline. It turns requirements into a latency budget, runs internal scoring beside external bidding, and builds degradation ladders that trade a little revenue for staying online. It closes with the tail defenses that keep the slowest requests from timing out."
date = 2025-10-15
updated = 2026-12-22
slug = "ads-platform-part-1-foundation-architecture"
draft = false

[taxonomies]
tags = ["distributed-systems", "architecture", "capacity-planning"]
series = ["architecting-ads-platforms"]

[extra]
toc = false
disclaimer = ""
series_order = 1
series_title = "Architecting Real-Time Ads Platform"
series_description = "A series on the design and architecture of real-time advertising platforms that handle 1M+ QPS while holding sub-150ms latency at P95."

+++

## Introduction: The Challenge of Real-Time Ad Serving at Scale

Full disclosure: I've never built an ads platform before. This is a design exercise: a cognitive workout to keep engineering thinking sharp.

**Why Real-Time Ads?**

I chose this domain as a deliberate [cognitive workout](https://www.psychologytoday.com/us/blog/the-digital-self/202312/new-years-resolution-go-to-ais-cognitive-gym): a concept from Psychology Today about training engineering thinking as AI tools get more powerful. Real-time ads forces three disciplines. A 150ms latency budget trains decomposition, because you can't handwave "make it fast" when RTB takes 100ms alone. Financial accuracy demands consistency modeling: which data needs strong consistency and which can be eventual. Coordination at 1M QPS tests failure handling: when cache servers die, does the database melt down? These disciplines carry over to engineering decisions whatever the tooling.

Ad platforms are compelling because every click has a measurable value and every millisecond of latency has a quantifiable revenue impact. A user opens an app, sees a relevant ad in under 150ms, clicks it, and the advertiser gets billed. Simple? Not when you're coordinating real-time auctions across 50+ bidding partners with 100ms timeouts, running ML predictions in <40ms, and handling 1M+ queries per second.

**Target scale:**
- **400M+ daily active users** generating continuous ad requests.
- **1M+ queries per second** during peak traffic (with **1.5M QPS platform capacity**: 50% headroom for burst traffic and regional failover).
- **150ms p95 latency** for the entire request lifecycle.
- **Real-time ML inference** for click-through rate prediction.
- **Distributed auction mechanisms** coordinating with 50+ external bidding partners.
- **Multi-region deployment** with eventual consistency challenges.

**What this post covers:**

The foundation is a set of high-stakes decisions that cascade through every component. This post makes five of them:

- **Requirements and constraints**: Translating business goals (maximize revenue, minimize latency) into quantifiable system requirements with clear trade-offs.
- **High-level system architecture**: The dual-source architecture that enables 100% fill rates while maintaining strict latency budgets.
- **Latency budgeting**: Decomposing 150ms into per-component allocations across network, databases, ML inference, and external RTB calls.
- **Resilience patterns**: Circuit breakers, graceful degradation, and multi-level fallback strategies that trade modest revenue loss for high availability.
- **P99 tail latency defense**: How a GC pause requirement and a hard RTB cutoff keep 10,000 requests/second from timing out.

**Why this foundation is critical:**

Every architectural decision made here creates constraints and opportunities for the entire system:

- **Latency budgets** force parallel execution patterns and limit database round-trips: there's no room for sequential operations on the critical path.
- **Resilience requirements** allow aggressive optimization with safety nets: components can run near their limits because degradation paths exist.
- **Scale requirements** (1M QPS) drive infrastructure sizing, caching strategies, and force distributed architecture: a single instance can't handle this load.
- **Financial accuracy requirements** dictate consistency models: eventual consistency for user profiles, strong consistency for advertiser budgets.

Getting these wrong builds the wrong system. An underestimated latency budget shows up as SLO violations and lost revenue, and a misjudged resilience need shows up as cascading failures at peak traffic.

The ad tech industry uses specialized terminology, and the glossary below fixes that vocabulary before the architecture.

## Glossary: Ad Industry Terms

**Programmatic Advertising:** Automated buying and selling of ad inventory through real-time auctions. Contrasts with direct sales (guaranteed deals with fixed pricing).

**SSP (Supply-Side Platform):** Platform that publishers use to sell ad inventory. Runs auctions and connects to multiple DSPs to maximize revenue.

**DSP (Demand-Side Platform):** Platform that advertisers/agencies use to buy ad inventory across multiple publishers. Examples: Google DV360, The Trade Desk, Amazon DSP.

**RTB (Real-Time Bidding):** Programmatic auction protocol where ad impressions are auctioned in real-time (~100ms) as users load pages/apps. Each impression triggers a bid request to multiple DSPs.

**OpenRTB:** Industry standard protocol (maintained by IAB Tech Lab) defining the format for RTB communication. Current version: 2.6. Specifies JSON/HTTP format for bid requests and responses.

**IAB (Interactive Advertising Bureau):** Industry trade organization that develops technical standards (OpenRTB, VAST, VPAID) and provides viewability guidelines for digital advertising.

**Pricing Models:**
- **CPM (Cost Per Mille):** Cost per 1000 impressions. Most common model. Example: CPM of X = advertiser pays price X for every 1000 ad views.
- **CPC (Cost Per Click):** Advertiser pays only when users click the ad. Risk shifts to publisher (no clicks = no revenue).
- **CPA (Cost Per Action/Acquisition):** Advertiser pays only for conversions (app installs, purchases). Highest risk for publisher.

**eCPM (Effective Cost Per Mille):** Metric that normalizes different pricing models (CPM/CPC/CPA) to "revenue per 1000 impressions" for comparison. Formula: \\(eCPM = \frac{\text{Total Earnings}}{\text{Total Impressions}} \times 1000\\). Used to rank ads fairly in auctions.

**CTR (Click-Through Rate):** Percentage of ad impressions that result in clicks. Formula: \\(CTR = \frac{\text{Clicks}}{\text{Impressions}} \times 100\\). Typical range: 0.5-2% for display ads. Critical for converting CPC bids to eCPM.

With the terminology fixed, the system requirements follow.

## Requirements and Constraints

### Functional Requirements

The system must deliver four core capabilities:

**1. Multi-Format Ad Delivery**

The platform needs to support all standard ad formats: story ads, video ads, carousel ads, and AR-enabled ads across iOS, Android, and web. Creative assets are served from a CDN targeting sub-100ms first-byte time.

**2. Real-Time Bidding (RTB) Integration**

The platform implements OpenRTB 2.5+ to coordinate with 50+ demand-side platforms (DSPs) simultaneously. Industry standard RTB timeouts range from 100-200ms, with most platforms targeting 100ms to balance revenue and user experience.

The hard part is executing 50+ parallel network calls within 100ms when some DSPs are geographically distant (NY-Asia RTT: 200-300ms). The system must handle both programmatic and guaranteed inventory with different SLAs and business logic.

**3. ML-Powered Targeting and Optimization**

Machine learning drives revenue optimization through:
- Real-time CTR (click-through rate) prediction for ad ranking.
- Conversion rate optimization.
- Dynamic creative optimization.
- Budget pacing algorithms to distribute advertiser spend evenly over campaign duration.

**4. Campaign Management**

The system provides real-time performance metrics, A/B testing frameworks, frequency capping (limiting ad repetition), quality scoring, and policy compliance.

### Architectural Drivers: The Four Non-Negotiables

Four **immutable constraints** guide every design decision in this post, and the non-functional requirements below follow from them.

**Driver 1: Latency (150ms p95 end-to-end)**

**Why this matters:** Mobile apps time out after 150-200ms. Users expect ads to load instantly: if your ad is still loading when the page renders, you show a blank space and earn no revenue.

Amazon found that every 100ms of added latency cost about 1% of sales. The widely cited figure comes from Amazon's internal A/B testing, which Greg Linden described publicly in 2006. Kohavi and three coauthors repeat it in their 2009 survey, ["Controlled Experiments on the Web: Survey and Practical Guide"](https://ai.stanford.edu/~ronnyk/2009controlledExperimentsOnTheWebSurvey.pdf). In advertising the effect is direct: slower ads mean fewer impressions and less revenue.

At the target scale of 1M queries per second, a request that breaches the 150ms threshold is one the mobile app has stopped waiting for: a blank ad slot and no revenue on that request.

**The constraint:** Maintain 150ms p95 end-to-end latency for the complete request lifecycle, from when the user opens the app to when the ad displays.

**Driver 2: Financial Accuracy (Zero Tolerance)**

**Why this matters:** Advertising is a financial transaction. When an advertiser sets a campaign budget, they expect to spend that amount, and a 5% miss in either direction is a dispute.

Billing discrepancies above 2-5% are considered material in industry practice and can trigger lawsuits. Even 1% errors generate complaints and credit demands. Beyond legal risk, billing errors destroy advertiser trust.

The specific billing accuracy thresholds (≤1% target, <2% acceptable, >5% problematic) come from **industry best practices** and contractual SLAs, with no explicit regulation behind them. Regulators set the surrounding rules: the FTC on deceptive practices, the EU Digital Services Act on ad transparency.

**The constraint:** Achieve ≤1% billing accuracy for all advertiser spend. Under-delivery (spending less than budget) costs revenue, and over-delivery (spending more than budget) causes legal and trust issues.

**Driver 3: Availability (99.9%+ Uptime)**

**Why this matters:** Unlike many services where downtime is annoying but tolerable, ad platforms lose revenue for every second they're unavailable. No availability = no ads = no money.

A 99.9% uptime target means 43 minutes of allowed downtime per month. This error budget must cover all sources of unavailability. Zero-downtime deployment and migration practices remove **planned** downtime entirely, which reserves the full 43 minutes for **unplanned** failures.

**The constraint:** Maintain 99.9%+ availability with the system remaining operational even when individual components fail. All planned operations (deployments, schema changes, configuration updates) must be zero-downtime.

**Driver 4: Signal Availability (Privacy-First Reality)**

**Why this matters:** AdTech in 2024/2025 is defined by **signal loss**. Safari and Firefox block third-party tracking cookies by default, mobile identifiers are restricted (iOS ATT), and privacy regulations (GDPR, CCPA) limit data collection. The assumption that rich "User Profiles" are always available via stable `user_id` is increasingly false.

The traditional ad tech stack assumed: request arrives → look up user → personalize ad. This breaks when:
- **iOS (ATT)**: About [50% of users opt in](https://www.appsflyer.com/company/newsroom/pr/att-data-findings/) to tracking globally (AppsFlyer, Q1 2024), with country rates from 31% in Sweden to 53% in France. Attribution needs consent in both the advertiser's app and the publisher's app, so the usable share is lower still.
- **Chrome (Privacy Sandbox)**: Google planned to replace third-party cookies with the Topics API (coarse interest signals), kept the cookies in 2024 and retired Topics in October 2025. Chrome identity now depends on whether the user blocks cookies.
- **Safari/Firefox**: Safari has blocked third-party cookies by default since 2020. Firefox blocks known trackers by default and partitions the remaining cookies per site.
- **New users**: No historical data available regardless of consent.

**The constraint:** Design for **graceful signal degradation**. The system must serve relevant, revenue-generating ads across the full spectrum: from rich identity (logged-in users with full history) to zero identity (anonymous first-visit). By a working estimate, 40-60% of traffic on mobile inventory sits at the zero-identity end.

**Impact on architecture:** The User Profile Service becomes a **dual-mode system**, identity-based enrichment when available, contextual-only targeting as the primary fallback. ML models must be trained on contextual features (page content, device type, time of day, geo) as first-class signals from the start. Revenue expectations must account for lower CPMs on contextual-only inventory (a working range of 30-50% below behaviorally targeted inventory, though its cost per click can be lower).

**When These Constraints Conflict:**

These four drivers sometimes conflict with each other. For example, ensuring financial accuracy may require additional verification steps that add latency. Maximizing availability might mean accepting some data staleness that could affect billing precision. Signal availability constraints may force simpler models that reduce revenue optimization.

When trade-offs are necessary, the priority order is:

**Financial Accuracy > Availability > Signal Availability > Latency**

Rationale: legal and trust issues from billing errors last longer than temporary downtime, and downtime has more severe consequences than privacy-compliant degradation. Signal availability ranks above latency in its compliance sense: privacy rules are never traded for speed. Personalization depth is the part that gives way, since serving a slightly less personalized ad is better than timing out. Throughout this post, when you see architectural decisions that seem to sacrifice latency or personalization, they're usually protecting financial accuracy or privacy compliance.

### Non-Functional Requirements: Performance Modeling

Formalizing the performance constraints:

**Latency Distribution Constraint:**
$$P(\text{Latency} \leq 150\text{ms}) \geq 0.95$$

This constraint requires 95% of requests to complete within 150ms. Total latency is the sum of all services in the request path:

$$T_{total} = \sum_{i=1}^{n} T_i$$

where \\(T_i\\) is the latency of each service. With Real-Time Bidding (RTB) requiring 100-120ms for external DSP responses, plus internal services (ML inference, user profile, ad selection), the 150ms budget requires careful allocation.

Strict latency budgets are critical: incremental service calls ("only 10ms each") compound quickly. The 150ms SLO aligns with industry standard RTB timeout (100-120ms) while maintaining responsive user experience.

**Latency Budget Breakdown:**
- **Total end-to-end SLO:** 150ms p95.
- **Internal services budget:** ~50ms (network, gateway, user profile, integrity check, auction, response).
- **RTB external calls:** ~100ms (industry standard timeout).
- **ML inference:** ~40ms (CPU-based GBDT serving, in parallel with RTB).

Internal services are optimized for <50ms to leave budget for external DSP calls.

**RTB Latency Reality Check:** The 100ms RTB budget is aggressive given global network physics (NY-London: 60-80ms RTT, NY-Asia: 200-300ms RTT). Understanding RTB timeouts requires distinguishing between specification and operational practice:

- **100ms timeout (tmax)**: The OpenRTB specification timeout, the **failure deadline** after which the auction stops waiting for DSP responses. This is the maximum wait.
- **50-70ms operational target**: The **quality auction target**, the time by which most responses should be in. Waiting from 70ms to 100ms adds 30ms of latency for an estimated 2-3% more revenue.

Achieving practical 50-70ms operational targets while maintaining 100ms as fallback requires three optimizations:

1. **Geographic sharding**: Regional ad server clusters call geographically-local DSPs only (15-25ms RTT).
2. **Dynamic bidder health scoring**: De-prioritize or skip consistently slow/low-value DSPs.
3. **Adaptive early termination**: Progressive auction at 50ms, 70ms, 80ms cutoffs capturing an estimated 95-97% of revenue.

Without these optimizations, global DSP calls would routinely exceed 100ms. Geographic sharding of DSP calls and adaptive timeouts are the two levers that keep them inside the budget, and how to set them is still an open design question at this stage.

**Throughput Requirements:**

Target peak load:
$$Q_{peak} \geq 1.5 \times 10^6 \text{ QPS}$$

Little's Law relates throughput, latency and concurrency: the peak rate times the service time is the number of requests in service at once. With service time \\(S\\) and \\(N\\) servers, each handling one request at a time:
$$N = \frac{Q_{peak} \times S}{U_{target}}$$

where \\(U_{target}\\) is target utilization. Dividing by it leaves the headroom that keeps queues short and response times acceptable at peak.

**Availability Constraint:**

Target "three nines" (99.9% uptime):
$$A = \frac{\text{MTBF}}{\text{MTBF} + \text{MTTR}} \geq 0.999$$

where MTBF = Mean Time Between Failures, MTTR = Mean Time To Recovery.

This translates to **43 minutes** of allowed downtime per month, all of it reserved for **unplanned** failures once zero-downtime deployments remove planned downtime (Driver 3).

**Consistency Requirements:**

Different data types require different consistency guarantees. Treating everything as strongly consistent degrades performance, while treating everything as eventually consistent creates financial and correctness issues.

- **Financial data** (ad spend, billing): Strong consistency required.
  $$\forall t_1 < t_2: \text{Read}(t_2) \text{ observes } \text{Write}(t_1)$$

  Billing accuracy is non-negotiable, but engineering trade-offs create acceptable bounds. The system must prevent unbounded over-delivery from race conditions. **Bounded over-delivery ≤1% of budget** is acceptable due to practical constraints like server failures and network partitions.

  Under-delivery is worse (lost revenue plus advertiser complaints), so slight over-delivery is the lesser evil. The 2-5% materiality line from industry practice sits well above sub-1% technical variance.

- **User preferences and profiles**: Eventual consistency acceptable.
  $$\lim_{t \to \infty} P(\text{AllReplicas consistent}) = 1$$

  If a user updates their interests and sees old targeting for a few seconds, it's not critical.

  **Practical example:** User adds "fitness equipment" to their interests. If they see ads for electronics for the next 10-20 seconds while the update propagates across replicas, that's acceptable. The user doesn't even notice, and no revenue is lost.

- **Operational dashboards and reporting**: Eventual consistency acceptable.

  Real-time dashboards showing "impressions served so far today" can tolerate 10-30 second staleness. Advertisers checking campaign progress don't need millisecond-accurate counts.

**Key insight:** The challenge is reconciling strong consistency requirements for financial data with the latency constraints. Without proper atomic enforcement, race conditions could cause severe over-budget scenarios (e.g., multiple servers simultaneously allocating from the same budget). Distributed budget pacing with atomic counters is one way to rule this out, and its cost against the latency budget is still unknown at this point.

### Scale Analysis

**Data Volume Estimation:**

With 400M Daily Active Users (DAU), averaging 20 ad requests/user/day:
- Daily ad requests: **8B requests/day**.
- Daily log volume (at 1KB per log): **8TB/day**.

**Storage Requirements:**

- User profiles (10KB per user): **4TB**.
- Historical ad performance (30 days retention, 100B per impression): **~24TB**.

**Cache Requirements:**

To achieve acceptable response times, frequently accessed data needs to be cached. User access patterns follow a power law distribution where a small fraction of users generate the majority of traffic.

Estimated cache needs: **~800GB** of hot data (about 20% of the 4TB profile set) to serve most requests from memory.

*Note: This post sets the latency target for the cache tier. Cache sizing, hit rate and distribution strategy remain open here.*

---

## System Architecture Overview

This section sets the architectural principles and component structure that the detailed flows build on.

### Service Architecture and Component Boundaries

The diagram below is the logical view of the system: component boundaries and their relationships, drawn as a **conceptual overview**. Detailed request flows, protocols and integration patterns follow in later sections.

{% mermaid() %}
graph TB
    subgraph "Client Layer"
        CLIENT[Publishers & Users<br/>Mobile Apps, Websites]
    end

    subgraph "API Gateway Layer"
        GW[API Gateway<br/>Auth, Rate Limiting, Routing]
    end

    subgraph "Core Request Processing"
        ORCH[Ad Server Orchestrator<br/>Request Coordination & Auction]
    end

    subgraph "Profile & Security Services"
        PROFILE[User Profile Service<br/>Identity + Contextual Dual-Mode]
        INTEGRITY[Integrity Check Service<br/>Fraud Detection, Validation]
    end

    subgraph "Revenue Engine Services"
        FEATURE[Feature Store<br/>ML Features Cache]
        ML[ML Inference Service<br/>CTR Prediction, eCPM Scoring]
        RTB[RTB Gateway<br/>External DSP Coordination]
    end

    subgraph "Financial & Auction Services"
        AUCTION[Auction Service<br/>Unified eCPM Ranking]
        BUDGET[Budget Service<br/>Spend Control, Atomic Ops]
    end

    subgraph "Storage Layer"
        CACHE[(L1/L2 Cache<br/>Caffeine + Valkey)]
        DB[(Database<br/>Transactional Storage)]
        DATALAKE[(Data Lake<br/>Analytics & ML Training)]
    end

    CLIENT --> GW
    GW --> ORCH

    ORCH --> PROFILE
    ORCH --> INTEGRITY
    ORCH --> ML
    ORCH --> RTB
    ORCH --> AUCTION
    ORCH --> BUDGET

    PROFILE --> CACHE
    ML --> FEATURE
    FEATURE --> CACHE
    BUDGET --> CACHE

    PROFILE --> DB
    BUDGET --> DB
    AUCTION --> DB

    ML --> DATALAKE

    style ORCH fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style GW fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style CACHE fill:#f8f6f4,stroke:#6b7280,stroke-width:1px
    style DB fill:#f8f6f4,stroke:#6b7280,stroke-width:1px
    style DATALAKE fill:#f8f6f4,stroke:#6b7280,stroke-width:1px
{% end %}

**Note:** This diagram shows logical component boundaries. In production, services are distributed across multiple regions with complex networking, service mesh, and data replication, none of which this logical view shows.

**Component Overview**

The platform decomposes into focused, independently scalable services. Each service owns a specific domain with clear responsibilities:

**Ad Server Orchestrator**: The central coordinator that orchestrates the entire ad request lifecycle. Receives requests, coordinates parallel calls to all downstream services (User Profile, Integrity Check, ML Inference, RTB Gateway), manages timeouts, runs the unified auction, and returns the winning ad. Stateless and horizontally scaled to handle 1M+ QPS.

**User Profile Service**: Manages user targeting data through a **dual-mode architecture** designed for signal loss reality. When identity is available (stable user_id via login or device ID), enriches requests with demographics, interests, and behavioral history. When identity is unavailable (ATT opt-out, cookie-blocked browsers, new users), falls back to **contextual-only mode** using request-time signals: page URL/content, device type, geo-IP, time of day, and browser interest categories where a browser still offers them. Optimized for read-heavy workloads with aggressive caching (a high cache hit rate). Tolerates eventual consistency: profile updates can lag by seconds without business impact. The dual-mode design ensures 100% of requests receive targeting signals regardless of identity availability.

**Integrity Check Service**: Validates request authenticity, detects fraud patterns, enforces rate limits. First line of defense against bot traffic and malicious requests. Must be fast (5ms budget) because it sits on the critical path.

**Feature Store**: Serves pre-computed ML features for CTR prediction. Fed by batch and streaming pipelines that aggregate user engagement history, contextual signals, and temporal patterns. Caches features aggressively to meet 10ms latency budget.

**ML Inference Service**: Runs gradient boosted decision trees (GBDT) for click-through rate prediction. Converts advertiser bids (CPM/CPC/CPA) into comparable eCPM scores for fair auction ranking. CPU-based inference for cost efficiency at 1M QPS scale.

**RTB Gateway**: Broadcasts bid requests to 50+ external demand-side platforms (DSPs) via OpenRTB protocol. Handles connection pooling, timeout management, partial auction logic. Geographically distributed to minimize latency to DSP data centers.

**Auction Service**: Executes the unified auction that ranks all bids (internal ML-scored + external RTB) by eCPM. Applies quality scores, reserve prices, and selects the winner. Stateless computation: no data persistence.

**Budget Service**: Enforces advertiser campaign budgets through distributed atomic operations. Requires strong consistency: it cannot tolerate unbounded budget overspend. Uses distributed cache with atomic compare-and-swap operations and pre-allocation pattern to achieve 3ms latency.

**Why these boundaries:**

Service boundaries align with data access patterns, consistency requirements, and scaling characteristics:

- **Read-heavy vs write-heavy**: User Profile (read-heavy, aggressive cache) vs Budget Service (write-heavy, atomic ops).
- **Consistency needs**: Budget Service (strong consistency, atomic operations) vs User Profile (eventual consistency, cached).
- **Latency sensitivity**: Integrity Check (5ms, simple logic) vs ML Inference (40ms, complex computation).
- **External dependencies**: RTB Gateway (manages 50+ external DSPs) isolated from core services.
- **Technology fit**: ML Service (CPU-optimized) vs Ad Server Orchestrator (memory-optimized for object allocation).

### Stateless Design Philosophy

All request-handling services (Ad Server, Auction, ML Inference, RTB Gateway) are **stateless**: they hold no session state between requests. This enables:

- **Horizontal scaling**: Add instances without coordination or data migration.
- **Fault tolerance**: Failed instances replaced instantly without state recovery.
- **Load balancing**: Traffic distributes freely across instances.
- **Zero-downtime deployments**: Rolling updates with no session disruption.

State lives in dedicated storage layers (multi-tier cache hierarchy and strongly-consistent databases) accessed by stateless services. This separation of compute and storage is fundamental to the architecture.

### Service Independence and Failure Isolation

Services communicate synchronously (gRPC) but are designed to fail independently:

- **Ad Server Orchestrator** can timeout a slow service without blocking the entire request.
- **Feature Store** failure triggers fallback to cold-start features (10% revenue impact vs 100% if blocking).
- **RTB Gateway** timeout doesn't prevent internal ML auction from proceeding.
- **Circuit breakers** isolate failures, preventing cascades.

This failure isolation is critical at 1M QPS: any service failure must degrade gracefully and stay contained.

*This post fixes only the boundaries and latency budgets of the RTB Gateway and the ML Inference pipeline. Their internals (OpenRTB protocol, DSP coordination, timeout handling, feature store, model serving, feature engineering) are left open.*

## Data Architecture

State management drives many architectural decisions. The platform requires three distinct storage patterns, each with different consistency, latency, and access characteristics.

### Storage Pattern Requirements

**Pattern 1: Strongly Consistent Transactional Data**
- Campaign configurations, advertiser budgets, billing records.
- Requirement: Multi-region strong consistency with audit trails.
- Constraint: Must survive regional failures without data loss.
- Access pattern: Low-volume writes (1K-10K QPS), moderate reads.
- Technology category: Distributed SQL or strongly consistent NoSQL.

**Pattern 2: High-Throughput Atomic Operations**
- Budget counters, rate limiting state, idempotency keys.
- Requirement: Sub-millisecond atomic updates at 1M+ QPS.
- Constraint: Distributed coordination without locks.
- Access pattern: High-volume reads and writes (1M+ QPS).
- Technology category: In-memory distributed cache with atomic operations.

**Pattern 3: Read-Heavy Profile Data**
- User targeting profiles, engagement history.
- Requirement: 1M+ reads/sec with predictable single-digit ms latency.
- Constraint: Tolerates eventual consistency (seconds of lag acceptable).
- Access pattern: Extremely read-heavy (99%+ reads), global distribution.
- Technology category: Globally replicated NoSQL document store.

### Consistency Requirements by Data Type

Different data has different correctness requirements:

| Data Type | Consistency Need | Storage Pattern | Rationale |
|-----------|------------------|-----------------|-----------|
| **Advertiser budgets** | Strong (≤1% variance) | Pattern 2 + Pattern 1 ledger | Financial accuracy non-negotiable |
| **User profiles** | Eventual (seconds lag OK) | Pattern 3 | Profile updates don't need instant visibility |
| **Campaign configs** | Strong (immediate visibility) | Pattern 1 | Advertiser changes must take effect immediately |
| **ML features** | Eventual (minutes lag OK) | Pattern 2 cache | Stale features have minimal impact on CTR prediction |
| **Billing events** | Strong (linearizable) | Pattern 1 with ordering guarantees | Financial audit trails require total ordering |

This tiered approach optimizes for both performance (eventual consistency where acceptable) and correctness (strong consistency where required).

### Caching Strategy

To meet the 10ms latency budget for user profile and feature lookups at 1M+ QPS, aggressive caching is mandatory. A multi-tier cache hierarchy keeps most reads off the database:

- **L1 (In-Process)**: Sub-millisecond reads, limited by JVM heap size.
- **L2 (Distributed)**: 1-2ms reads, shared across all service instances.
- **L3 (Database)**: Fallback for cache misses.

*This post states the data layer's requirements only. Technology selection for strongly consistent transactional storage, distributed caching and user profile storage, and the cache architecture itself (hit rate, invalidation, clustering), remain open.*

## Communication Architecture

Services communicate synchronously using a binary RPC protocol for internal calls and REST for external integrations. This section explains why these choices align with latency requirements and operational constraints.

### Internal Service Communication: Binary RPC

All internal service-to-service calls (Ad Server → User Profile, Ad Server → ML Service, etc.) use a **binary RPC protocol over HTTP/2**.

**Why binary RPC:**
- **Performance**: Binary serialization is 3-10× smaller than JSON, reducing network overhead.
- **HTTP/2 multiplexing**: Multiple requests share single TCP connection, avoiding connection setup overhead.
- **Type safety**: Schema-based contracts provide compile-time validation between services.
- **Latency**: Sub-millisecond serialization overhead vs 2-5ms for JSON parsing.

**At 1M QPS scale**, JSON serialization would add 2-5ms per request: 1-3% of the 150ms latency budget on every hop. Binary protocols keep serialization overhead under 1ms.

### External Communication: REST/JSON

External integrations (RTB DSPs, client apps) use **REST with JSON** over HTTP/1.1 or HTTP/2.

**Why REST for external:**
- **Industry standard**: OpenRTB protocol mandates JSON over HTTP.
- **Compatibility**: External DSPs expect REST/JSON.
- **Debugging**: JSON is human-readable, simplifying integration debugging.
- **Flexibility**: REST doesn't require schema sharing with external parties.

**Trade-off accepted**: External REST calls (RTB) have higher serialization overhead, but they already spend 100ms on network round trips, so the 2-5ms JSON overhead is negligible by comparison.

### Why Not Asynchronous Messaging?

The critical path is **synchronous request/response**, with no event-driven messaging on it.

**Why synchronous:**
- **Latency requirements**: 150ms end-to-end budget doesn't allow time for message queue hops.
- **Request-scoped transactions**: Each ad request is independent, no shared state across requests.
- **Failure handling**: Immediate timeout/retry decisions vs delayed processing in queues.
- **Debugging**: Synchronous stack traces are easier to debug than distributed event traces.

**Async messaging exists** for non-critical-path workflows (billing events, analytics pipelines, ML feature computation), but the ad serving critical path is fully synchronous.

### Service Discovery

Services discover each other via **DNS-based service discovery** within the container orchestration platform.

- Service names resolve to cluster IPs.
- No external service registry: platform-native DNS handles discovery.
- Client-side load balancing via RPC framework built-in routing.

*Concrete technology selection and configuration (RPC framework, container orchestration, connection pooling, service mesh) is outside the scope of this post.*

## Deployment Architecture

The platform deploys as a distributed system across multiple regions. This section establishes the deployment model and scaling principles: specific instance counts, cluster sizing, and resource allocation are outside its scope.

### Horizontal Scaling Model

All request-handling services are **stateless** and scale horizontally by adding instances. This architectural choice enables:

**Elastic capacity management:**
- Add instances during traffic spikes (holidays, viral events, new publisher onboarding).
- Remove instances during off-peak hours to reduce costs.
- No coordination required between instances: each handles requests independently.

**Fault tolerance:**
- Failed instances are replaced automatically without state recovery.
- No session affinity required: any instance can handle any request.
- Graceful degradation: losing 10% of instances reduces capacity by 10%, with no catastrophic failure.

**Zero-downtime deployments:**
- Rolling updates across instance pool.
- New instances start serving traffic once healthy.
- Old instances drain connections gracefully.

**Scaling characteristics by service type:**
- **Request-path services** (Ad Server, ML Inference, User Profile): Scale based on QPS and CPU utilization.
- **Atomic operation services** (Budget Service): Scale based on write throughput and contention metrics.
- **External integration services** (RTB Gateway): Scale based on DSP fanout and connection pool saturation.

**Why stateless matters:** At 1M+ QPS, stateful services create operational nightmares: instance failures require state migration, deploys need session draining, and horizontal scaling requires data sharding. Stateless design eliminates these concerns by pushing state to dedicated storage layers (distributed cache, database) that are designed for consistency and durability.

### Multi-Region Deployment

The platform deploys across **multiple geographic regions** to satisfy availability, latency, and data sovereignty requirements.

**Why multi-region is mandatory:**
- **Availability target**: 99.9% uptime (43 min/month error budget) cannot survive single-region failures. Cloud providers have multi-hour regional outages multiple times per year.
- **Latency optimization**: Serving users from the nearest region reduces network RTT by 50-100ms. A US user reaching EU servers adds 80-120ms before processing even starts: violating the 150ms P95 budget.
- **Data residency**: GDPR requires EU user data stays in EU regions. Single-region deployment forces a choice between compliance violations and serving all traffic from the EU (unacceptable latency for US/APAC users).
- **Blast radius containment**: Regional isolation limits the impact of configuration errors, deployment bugs, or capacity exhaustion.

**Regional deployment model:**
- **Active-active architecture**: All regions serve production traffic simultaneously (no idle standby regions wasting capacity).
- **Over-provisioned capacity**: Each region sized to handle more than its baseline share to absorb failover traffic from another region.
- **GeoDNS routing**: Traffic directed to geographically nearest healthy region with automatic failover.

**Data layer considerations:**
- **Strongly-consistent data** (budgets, billing): Multi-region replication with consensus protocols for consistency.
- **Eventually-consistent data** (user profiles, features): Async replication with bounded lag acceptable.
- **Region-pinned data** (GDPR): EU user data never leaves EU region, even during failover.

**Failover behavior:** When a region fails health checks, GeoDNS redirects traffic to next-nearest healthy region within 2-5 minutes. The surviving regions absorb the additional load without user-visible degradation due to over-provisioned capacity.

*This section fixes the deployment model only. Failover operations (GeoDNS health checks, split-brain prevention, regional budget pacing, RTO/RPO targets) and regional sizing remain open.*

### Financial Integrity: Immutable Audit Log

**Compliance Requirement:**

The operational ledger (CockroachDB) is mutable by design: rows can be updated for budget corrections, deleted during cleanup, or modified by database administrators. That falls short of the non-repudiable financial records that SOX (Sarbanes-Oxley) controls and tax audits expect. Regulators and auditors require immutable, cryptographically verifiable transaction history that cannot be tampered with after the fact.

**Architectural Solution:**

Implement **dual-ledger architecture** separating concerns:
- **Operational Ledger** (CockroachDB): Mutable system optimized for real-time transactions (budget checks, billing writes) with 3ms latency.
- **Immutable Audit Log** (Kafka → ClickHouse): Append-only permanent record for compliance, storing every financial event (budget deductions, charges, refunds) with cryptographic hash chaining.

Every financial operation publishes an event to Kafka `financial-events` topic, which ClickHouse consumes into append-only MergeTree tables. ClickHouse retains records for 7 years (tax compliance requirement) with hash-based integrity verification preventing undetected tampering. Daily reconciliation job compares both systems to detect discrepancies.

**Trade-off:** Additional infrastructure complexity (Kafka cluster + ClickHouse deployment) and operational overhead (reconciliation monitoring) for regulatory compliance and audit confidence. The estimated cost is 15-20% of the database infrastructure budget. In return the compliance gap closes, and advertiser disputes get verifiable records.

This post states the requirement. The audit log's architecture and technology stack are left open here.

### Load Balancing and Traffic Distribution

Traffic flows through multiple load balancing layers, each serving a distinct purpose:

**1. GeoDNS (Global Traffic Distribution)**
- Routes users to nearest healthy region based on geographic location.
- DNS-based routing with health check integration.
- Failover latency: 2-5 minutes (DNS TTL propagation time).

**2. Regional Load Balancer (Availability Zone Distribution)**
- Distributes traffic across availability zones within a region.
- Protects against datacenter-level failures.
- Health checks at network layer (L4) and application layer (L7).

**3. Service Mesh (Service Instance Distribution)**
- Distributes traffic across service instances with fine-grained health checks.
- Enables circuit breakers, retries, and timeout enforcement.
- Provides observability (latency histograms, error rates per instance).

**4. Client-Side Load Balancing (RPC-Level Distribution)**
- Services use client-side load balancing for direct service-to-service calls.
- Avoids extra network hop through centralized load balancer.
- Round-robin or least-connections algorithms depending on workload.

**Why multi-tier load balancing:** Each layer optimizes for different failure domains and timescales. GeoDNS handles region failures (minutes), regional LB handles zone failures (seconds), service mesh handles instance failures (sub-second), and client-side LB handles request-level distribution (milliseconds).

This layered approach ensures traffic always reaches healthy capacity at every level of the infrastructure stack.

## High-Level Architecture

### System Components and Request Flow

{% mermaid() %}
graph TB
    subgraph "Client Layer"
        CLIENT[Mobile/Web Client<br/>iOS, Android, Browser]
    end

    subgraph "Edge Layer"
        CDN[Content Delivery Network<br/>Global PoPs<br/>Static assets]
        GLB[Global Load Balancer<br/>GeoDNS + Health Checks]
    end

    subgraph "Regional Service Layer - Primary Region"
        GW[API Gateway<br/>Rate Limiting: 1M QPS<br/>Auth: JWT/OAuth<br/>Service Mesh Integration]
        AS[Ad Server Orchestrator<br/>Stateless, Horizontally Scaled<br/>150ms latency budget]

        subgraph "Core Services"
            UP[User Profile Service<br/>Identity + Contextual<br/>Target: 10ms]
            INTEGRITY[Integrity Check Service<br/>Lightweight Fraud Filter<br/>Target: <5ms]
            AD_SEL[Ad Selection Service<br/>Candidate Retrieval<br/>Target: 15ms]
            ML[ML Inference Service<br/>CTR Prediction<br/>Target: 40ms]
            RTB[RTB Auction Service<br/>OpenRTB Protocol<br/>Target: 100ms]
            BUDGET[Atomic Pacing Service<br/>Pre-Allocation<br/>Strong Consistency]
            AUCTION[Auction Logic<br/>Combine Internal + RTB<br/>First-Price Auction]
        end

        subgraph "Data Layer"
            DISTRIBUTED_CACHE[(Distributed Cache<br/>Atomic Operations<br/>Budget Enforcement)]
            TRANSACTIONAL_DB[(Strongly Consistent DB<br/>Billing Ledger + User Profiles<br/>Logical Timestamps<br/>Multi-Region ACID)]
            FEATURE_STORE[(Feature Store<br/>ML Features<br/>Sub-10ms p99)]
        end
    end

    subgraph "Data Processing Pipeline - Background"
        EVENT_STREAM[Event Streaming<br/>5M events/sec]
        STREAM_PROC[Stream Processing<br/>Real-time Aggregation]
        BATCH_PROC[Batch Processing<br/>Feature Engineering]
        DATA_LAKE[(Object Storage<br/>Data Lake + Cold Archive<br/>~8TB/day logs + 7-year retention)]
    end

    subgraph "ML Training Pipeline - Offline"
        WORKFLOW[Workflow Orchestration]
        TRAIN[Training Cluster<br/>Daily CTR Model<br/>Retraining]
        REGISTRY[Model Registry<br/>Versioning<br/>A/B Testing]
    end

    subgraph "Observability"
        METRICS[Metrics Collection<br/>Time-series DB]
        TRACING[Distributed Tracing<br/>Span Collection]
        DASHBOARDS[Visualization<br/>Dashboards & Alerts]
    end

    CLIENT --> CDN
    CLIENT --> GLB
    GLB --> GW
    GW --> AS

    AS -->|Fetch User| UP
    AS -->|Check Fraud| INTEGRITY
    AS -->|Get Ads| AD_SEL
    AS -->|RTB Parallel| RTB
    AS -->|Score Ads| ML
    AS -->|Run Auction| AUCTION
    AS -->|Check Budget| BUDGET

    UP -->|Read| DISTRIBUTED_CACHE
    UP -->|Read| TRANSACTIONAL_DB

    INTEGRITY -->|Read Bloom Filter| DISTRIBUTED_CACHE
    INTEGRITY -->|Read Reputation| DISTRIBUTED_CACHE

    AD_SEL -->|Read| DISTRIBUTED_CACHE
    AD_SEL -->|Read| TRANSACTIONAL_DB

    ML -->|Read Features| FEATURE_STORE

    RTB -->|OpenRTB 2.x| EXTERNAL[50+ DSP Partners]

    BUDGET -->|Atomic Ops| DISTRIBUTED_CACHE
    BUDGET -->|Audit Trail| TRANSACTIONAL_DB

    AS -.->|Async Events| EVENT_STREAM
    EVENT_STREAM --> STREAM_PROC
    STREAM_PROC --> DISTRIBUTED_CACHE
    STREAM_PROC --> DATA_LAKE
    BATCH_PROC --> DATA_LAKE
    BATCH_PROC --> FEATURE_STORE

    TRANSACTIONAL_DB -.->|Nightly Archive<br/>90-day-old records| DATA_LAKE

    WORKFLOW --> TRAIN
    TRAIN --> REGISTRY
    REGISTRY --> ML

    AS -.-> METRICS
    AS -.-> TRACING

    classDef client fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef edge fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef service fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef data fill:#f8f6f4,stroke:#6b7280,stroke-width:1px
    classDef stream fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px

    class CLIENT client
    class CDN,GLB edge
    class GW,AS,UP,INTEGRITY,AD_SEL,ML,RTB,BUDGET,AUCTION service
    class DISTRIBUTED_CACHE,TRANSACTIONAL_DB,FEATURE_STORE,DATA_LAKE data
    class EVENT_STREAM,STREAM_PROC,BATCH_PROC stream
{% end %}

**Request Flow Sequence:**

The diagram above shows both the **critical request path** (solid lines) and **background processing** (dotted lines). Here's what happens during a single ad request:

**1. Request Ingress (15ms total)**
- Client sends ad request to Global Load Balancer.
- Load balancer routes to nearest regional gateway (10ms network latency).
- API Gateway performs authentication, rate limiting, request enrichment (5ms).

**2. Identity & Fraud Verification (15ms sequential)**
- **User Profile Service (10ms):** Fetches user demographics, interests, browsing history from multi-tier cache hierarchy (L1/L2/L3).
- **Integrity Check Service (<5ms):** Lightweight fraud detection, checks user against Bloom filter (known bad IPs), validates device fingerprint, applies basic behavioral rules. BLOCKS fraudulent requests BEFORE expensive RTB fan-out to 50+ DSPs. Critical placement prevents wasting bandwidth on bot traffic.

**3. Parallel Path Split (ML + RTB run simultaneously after fraud check)**

**Path A: Internal ML Path (65ms after split)**
- **Feature Store Service (10ms):** Retrieves pre-computed behavioral features (1-hour click rate, 7-day CTR, etc.) from feature serving layer.
- **Ad Selection Service (15ms):** Queries internal ad database for candidate ads from direct deals, guaranteed campaigns, and house ads. Filters by user interests and features.
  - *Note: Retrieves internal inventory only, RTB ads come from external DSPs in the parallel path*.
- **ML Inference Service (40ms):** Scores internal ad candidates using CTR prediction model, converts the negotiated base price (CPM or CPC) to eCPM.

**Path B: External RTB Auction (100ms after split, CRITICAL PATH)**
- **RTB Auction Service (100ms):** Broadcasts OpenRTB bid requests to 50+ external Demand-Side Platforms (DSPs). DSPs run their own ML and return bids. Runs in parallel with ML path because it only needs user context from User Profile, operates on independent ad inventory from external partners.

**4. Unified Auction and Response (13ms avg, 15ms p99)**
- **Auction Logic (8ms avg, 10ms p99):**
  - Combines ML-scored internal ads with external RTB bids.
  - Runs unified first-price auction to select highest eCPM across both sources (3ms).
  - Atomically checks and deducts from campaign budget via distributed cache atomic operations (3ms avg, 5ms p99).
  - Overhead around the budget call: 2ms.
- **Response Serialization (5ms):** Formats winning ad with tracking URLs, returns to client.

**Total: 143ms avg (145ms p99)** (15ms ingress + 10ms User Profile + 5ms Integrity Check + 100ms RTB + 13ms auction/budget/response, with ML path completing in parallel at 65ms after split).

**Background Processing (Asynchronous):**
- Ad Server publishes impression/click/conversion events to event stream (non-blocking).
- Stream processing layer aggregates events in real-time, updates distributed cache and Feature Store.
- Batch processing layer runs jobs for model training data preparation.
- Workflow orchestration system schedules daily CTR model retraining, publishes to Model Registry.
- Transactional database archives 90-day-old billing records to object storage nightly (7-year regulatory retention).

**Data Dependencies:**
- **Sequential:** User Profile → Feature Store → Ad Selection → ML Inference (cannot parallelize due to feature dependencies).
- **Parallel:** RTB Auction runs alongside Feature Store + Ad Selection + ML (only needs user context from User Profile).
- **Critical Path:** RTB Auction (100ms after User Profile) determines overall latency, dominating the ML path (65ms parallel portion).

### Latency Budget Decomposition

The 150ms budget decomposes along the request path:

$$T_{total} = T_{network} + T_{gateway} + T_{services} + T_{serialization}$$

**Network Overhead (Target: 10ms)**
- Client to edge: 5ms (CDN proximity).
- Edge to service: 5ms (regional deployment).

**API Gateway (Target: 5ms)**
- Authentication: 2ms
- Rate limiting: 1ms.
- Request enrichment: 2ms.

**Technology Selection: API Gateway**

**API Gateway Requirements:**

> **Architectural Driver: Latency**. The API gateway must operate within a 5ms latency budget while providing authentication, rate limiting, and traffic routing at 1M+ QPS scale.

**Key requirements:**
- **Sub-5ms latency overhead** for the entire gateway layer (TLS, auth, rate limiting, routing).
- **High throughput:** 150K+ requests/second per gateway node.
- **Service mesh integration:** Unified observability and mTLS with the underlying service mesh.
- **Authentication:** Support for JWT and OAuth 2.0 token validation.
- **Rate limiting:** Distributed token bucket algorithm with sub-millisecond token checks.
- **Operational simplicity:** Minimize the number of distinct proxy technologies in the stack.

**Latency budget breakdown:**
- TLS termination: ~1ms.
- Authentication (JWT validation): ~2ms.
- Rate limiting (token check): ~0.5ms.
- Request routing and enrichment: ~1.5ms.
- **Total target: <5ms**.

*Specific gateway products, configuration and deployment patterns are outside the scope of this post.*

**Service-Level SLA Summary**

Consolidated latency targets driving technology selection, deployment architecture, and monitoring:

| Service | Target Latency | Percentile | Critical Path | Notes |
|---------|---------------|------------|---------------|-------|
| **Overall Orchestrator** | **150ms** | **P95** | **Yes** | **End-to-end SLO** (143ms avg, 145ms p99 actual) |
| Network Overhead | 10ms | Average | Yes | Client→Edge (5ms) + Edge→Service (5ms) |
| API Gateway | 5ms | Average | Yes | Auth (2ms) + Rate Limit (1ms) + Routing (2ms) |
| User Profile Service | 10ms | Target | Yes | Identity + contextual data retrieval |
| Integrity Check | <5ms | Target | Yes | Fraud prevention (first defense layer) |
| Ad Selection Service | 15ms | Target | Parallel | Candidate retrieval from storage |
| Feature Store | 10ms | P99 | Parallel | ML feature lookup (degrades at >15ms) |
| ML Inference Service | 40ms | Budget | Parallel | CTR prediction for auction ranking (~20ms actual GBDT inference, 40ms budget includes overhead) |
| RTB Auction Service | 50-70ms | Operational | Yes | External DSP coordination (100ms p95, 120ms p99 hard) |
| Auction Logic | 3ms | Average | Yes | eCPM ranking + winner selection |
| Budget Check | 3ms (5ms p99) | Average | Yes | Atomic spend control with strong consistency |
| Response Serialization | 5ms | Average | Yes | Ad response formatting |

**Critical path:** Network (10ms) → Gateway (5ms) → User Profile (10ms) + Integrity (5ms) → **RTB dominates at 100ms** (ML completes at 65ms in parallel) → Auction (3ms) + Budget (3ms) + Overhead (2ms) + Serialization (5ms) = **143ms average, 145ms p99**.

### Rate Limiting: Volume-Based Traffic Control

Rate limiting protects infrastructure from overload while ensuring fair resource allocation across clients. This section covers the architectural pattern for distributed rate limiting at 1M+ QPS scale.

**Why Rate Limiting:**

1. **Infrastructure protection**: Prevents single client from overwhelming 1.5M QPS platform capacity.
2. **Cost control**: Limits outbound calls to external DSPs (50+ partners × 1M QPS = massive API costs without controls).
3. **Fair allocation**: Ensures large advertisers don't starve smaller ones.
4. **SLA enforcement**: API contracts specify tiered rate limits per advertiser.

**Rate Limiting vs Fraud Detection:**

These are complementary mechanisms:
- **Rate limiting**: Volume-based control, "Are you requesting too much?" → throttle with HTTP 429.
- **Fraud detection**: Pattern-based control, "Is your behavior malicious?" → permanent block.

*Pattern-based fraud detection beyond this inline check (device fingerprinting, behavioral analysis, bot detection) is left open here.*

**Multi-Tier Architecture:**

| Tier | Scope | Limit | Purpose |
|------|-------|-------|---------|
| **Global** | Entire platform | 1.5M QPS | Protect total capacity |
| **Per-IP** | Client IP | 10K QPS | Prevent single-source abuse |
| **Per-Advertiser** | API key | 1K-100K QPS (tiered) | SLA enforcement + fairness |
| **DSP outbound** | External calls | 50K QPS total | Control API costs |

**Distributed Rate Limiting Pattern:**

The core architectural challenge: enforcing global rate limits across 100+ distributed gateway nodes without centralizing every request.

**Approach:** Token bucket algorithm with distributed cache-backed state.

- **Each advertiser** gets a token bucket (capacity = rate limit).
- **Token consumption** happens via atomic cache operations.
- **Token refill** runs periodically (every 100ms to 10 seconds depending on smoothness requirements).
- **Distributed enforcement**: All gateway nodes share the same distributed token counters.

**Key trade-off:**
- **Centralized state** (distributed cache) adds 1-2ms latency per request.
- **Benefit**: Accurate global rate limiting across all nodes.
- **Acceptable**: 1-2ms fits within 5ms gateway latency budget.

**Latency Budget:**
- API Gateway total: 5ms (authentication 2ms + rate limiting 1ms + enrichment 2ms).
- Rate limiting: 1ms for distributed cache token bucket check.

**Complete Request Latency:**
- Network overhead + Gateway: 15ms.
- User Profile (shared): 10ms.
- Integrity Check (fraud filter): 5ms.
- Critical service path: 100ms (RTB dominates, runs in parallel with ML).
  - *Note: RTB phase includes 1ms DSP selection lookup (performance tier filtering for egress cost optimization) + 99ms DSP auction. The 1ms lookup reads a precomputed performance tier per DSP, so slow or low-value DSPs are skipped before any bytes leave the platform.*
- ML path (parallel): 65ms (completes before RTB).
- Auction logic + Budget check + Serialization: 13ms avg (15ms p99).
- **Total: 143ms avg (145ms p99)**, a buffer to the 150ms SLO of 5ms at p99 and 7ms on average.

### Critical Path and Dual-Source Architecture

The platform serves ads from **two independent inventory sources** that compete in a unified auction:

- **Source 1 (Internal)**: Direct deals, guaranteed campaigns stored in internal database with pre-negotiated pricing. ML scores these ads to predict user-specific CTR and convert to eCPM.
- **Source 2 (External)**: Real-time bids from 50+ external DSPs via OpenRTB protocol. DSPs score internally and return bid prices.

Both sources compete in final auction. Highest eCPM wins (internal or external). This dual-source model enables parallel execution: ML scores internal inventory while RTB collects external bids simultaneously.

> **Architectural Driver: Revenue Optimization**. Unified auction maximizes revenue per impression by ensuring best ad wins regardless of source. Industry standard: Google Ad Manager, Amazon Publisher Services, Prebid.js.

**Why parallel execution works:** ML and RTB operate on independent ad inventories. ML doesn't need RTB results (it scores internal ads from the platform's database). RTB doesn't need ML results (DSPs bid independently). Only synchronize at final auction when both paths complete.

*The ad inventory model, monetization strategy, and revenue optimization rationale sit outside this foundation post's scope.*

#### Request Flow and Timing

The critical path is determined by **RTB Auction (100ms)**, which dominates the latency budget. Internal ML processing runs in parallel and completes faster at 65ms:

{% mermaid() %}
graph TB
    A[Request Arrives] -->|5ms| B[Gateway Auth]
    B --> C[User Profile<br/>10ms<br/>Cache hierarchy]
    C --> IC[Integrity Check<br/>5ms CRITICAL<br/>Lightweight fraud filter<br/>Bloom filter + basic rules<br/>BLOCKS fraudulent requests]

    IC -->|PASS| FS[Feature Store Lookup<br/>10ms<br/>Behavioral features]
    IC -->|PASS| F[RTB Auction<br/>100ms CRITICAL PATH<br/>OpenRTB to 50+ external DSPs<br/>Source 2: External inventory]
    IC -->|BLOCK| REJECT[Reject Request<br/>Return house ad or error<br/>No RTB call made]

    FS --> D[Ad Selection<br/>15ms<br/>Query internal ad DB<br/>Direct deals + guaranteed<br/>Source 1: Internal inventory]

    D --> E[ML Inference<br/>40ms<br/>CTR prediction on internal ads<br/>Output: eCPM-scored ads]

    E --> G[Synchronization<br/>Wait for both sources<br/>Internal: ready at 85ms<br/>External RTB: at 120ms]
    F --> G

    G -->|8ms| H[Unified Auction<br/>Combine Source 1 + Source 2<br/>Select highest eCPM<br/>Winner: internal OR external]
    H -->|5ms| I[Response]

    style F fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style IC fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style C fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
    style FS fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style G fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style H fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    style REJECT fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px
{% end %}

**Critical Path (from diagram):** Gateway (5ms) → User Profile (10ms) → Integrity Check (5ms) → RTB Auction (100ms) → Sync → Final Auction (8ms avg, 10ms p99) → Response (5ms) = **133ms avg service layer (135ms p99)**.

**Parallel path (Internal ML):** Gateway (5ms) → User Profile (10ms) → Integrity Check (5ms) → Feature Store (10ms) → Ad Selection (15ms) → ML Inference (40ms) → Sync (waiting) = **85ms**.

**Note:** Diagram shows service layer only. Add 10ms network overhead at the start for **143ms avg total request latency (145ms p99)** with 5ms buffer to 150ms SLO.

> **Critical Design Decision: Integrity Check Placement**. The 5ms Integrity Check Service runs BEFORE the RTB fan-out to 50+ DSPs. This prevents wasting bandwidth and DSP processing time on fraudulent traffic. RTB requests to external DSPs incur data transfer charges, so blocking the 20-30% of traffic assumed to be bots before RTB removes that share of the egress bill. At 1M QPS, 50+ DSPs and 2-4KB payloads, that is roughly **20-60GB/s of outbound bid traffic** never sent, for a 5ms latency cost on every request.

**Component explanations** (referencing dual-source architecture above):
- **User Profile (10ms)**: L1/L2/L3 cache hierarchy retrieves user demographics, interests, browsing history. Shared by both paths. Uses hedge requests (Defense Strategy 3 below) for P99.9 tail latency protection against network jitter.
- **Integrity Check (5ms)**: Lightweight fraud detection using Bloom filter (known bad IPs), device fingerprint validation, and basic behavioral rules. Runs BEFORE expensive RTB calls to prevent wasting bandwidth on bot traffic. Blocks the 20-30% of requests flagged as fraudulent here. Fraud this check misses is left to slower, deeper analysis outside the request path.
- **Feature Store (10ms)**: Retrieves pre-computed behavioral features (1-hour click rate, 7-day CTR, etc.) from distributed feature cache. Used only by ML path.
- **Ad Selection (15ms)**: Queries **internal ad database** (transactional database) for top 100 candidates from direct deals, guaranteed campaigns, and house ads. Filters by user profile and features. Does NOT include RTB ads (those come from external DSPs).
- **ML Inference (40ms budget, ~20ms actual)**: GBDT model predicts CTR for internal ad candidates (~20ms inference). Converts CPC bids to eCPM using formula: `eCPM = predicted_CTR × CPC_bid × 1000`. Output: List of internal ads with eCPM scores. The 40ms budget allocation provides safety margin.
- **RTB Auction (100ms)**: Broadcasts OpenRTB request to 50+ external DSPs, collects bids. DSPs do their own ML internally. Output: List of external bids with prices.
- **Synchronization Point**: System waits here until BOTH paths complete. ML path (85ms total from start) finishes 35ms before RTB path (120ms total from start). Internal ads are cached while waiting for external RTB bids.
- **Final Auction (8ms avg, 10ms p99)**: Runs unified auction combining ML-scored internal ads (Source 1) with external RTB bids (Source 2). Selects winner with highest eCPM across both sources (3ms), then atomically checks and deducts campaign budget via atomic distributed cache operations (3ms avg, 5ms p99), plus overhead (2ms). Winner could be internal OR external ad.

#### Parallel Execution and Unified Auction

The two paths share no data (see the dual-source architecture above): ML scores internal inventory from the platform's database, RTB collects bids from external DSPs, and they merge only at the final auction.

**Synchronization Point timing:**
1. ML path completes at t=85ms: Internal ads scored and cached.
2. ML thread waits idle from t=85ms to t=120ms (35ms idle time).
3. RTB path completes at t=120ms: External DSP bids arrive.
4. Both results available → proceed to Final Auction at t=120ms.

**Unified Auction logic (8ms avg, 10ms p99: 3ms auction + 3ms avg budget check [5ms p99] + 2ms overhead):**
**Unified auction algorithm:**

1. **Calculate eCPM for internal ads:**
   - eCPM = predicted_CTR × CPC_bid × 1000.
   - Example: 0.05 CTR × CPC bid of 3 × 1000 = eCPM of 150.

2. **Use eCPM from RTB bids:**
   - DSP bids are already in eCPM format.
   - No conversion needed.

3. **Select winner:**
   - Choose candidate with highest eCPM across all sources.
   - Winner can be internal ad OR external RTB bid.

**Example outcome:**
**Auction results:**
- DSP_A (external): eCPM of 180 **← WINNER** (external RTB wins).
- DSP_B (external): eCPM of 160.
- Nike (internal): eCPM of 150.
- Adidas (internal): eCPM of 120.

Publisher earns highest bid for this impression. If an internal ad scored eCPM of 190 (highly personalized match), it would beat RTB: ensuring maximum revenue regardless of source.

**Latency comparison:**
- Sequential (ML after RTB): 100ms RTB + 65ms ML path = 165ms (exceeds budget).
- Parallel (independent sources): max(100ms RTB, 65ms ML) = 100ms (**65ms savings**).

**Why the auction can't start earlier:** It needs BOTH ML-scored ads AND RTB bids. Starting before RTB completes excludes external bidders and loses their revenue.

### Resilience: Graceful Degradation and Circuit Breaking

The critical path analysis above assumes all services operate within their latency budgets. But what happens when they don't? The 150ms SLO leaves only a 5ms buffer at p99: a critical service that overruns its budget by more than that pushes the request past the SLO.

> **Architectural Driver: Availability**. Serving a less-optimal ad quickly beats serving no ad at all. When services breach latency budgets, degrade gracefully through fallback layers before timing out.

**Example scenario:** ML inference allocated 40ms, but CPU load spikes push p99 latency to 80ms. Options:
- **Wait for slow ML response:** Violates 150ms SLA → mobile timeouts → blank ads → 100% revenue loss.
- **Skip ML entirely:** Serve an untargeted ad → a deeper revenue loss than any rung of the degradation ladder below.
- **Degrade gracefully:** Serve cached predictions → ~8% revenue loss, but ad still served.

The answer is **graceful degradation**: a less-optimal ad served on time.

#### Degradation Hierarchy: Per-Service Fallback Layers

Each critical-path service has a **latency budget** and a **degradation ladder** defining fallback behavior when budgets are exceeded. The table below shows all degradation levels across the three most critical services:

<style>
#tbl_degradation + table th:first-of-type  { width: 15%; }
#tbl_degradation + table th:nth-of-type(2) { width: 28%; }
#tbl_degradation + table th:nth-of-type(3) { width: 28%; }
#tbl_degradation + table th:nth-of-type(4) { width: 28%; }
</style>
<div class="illustrative">

<div id="tbl_degradation"></div>

| Level | ML Inference<br/>(40ms budget) | User Profile<br/>(10ms budget) | RTB Auction<br/>(100ms budget) |
|-------|---------------------------|---------------------------|--------------------------|
| **Level 0**<br/>Normal | GBDT on CPU<br/>Latency: 20ms<br/>Revenue: 100%<br/>*Trigger: p99 < 40ms* | Transactional DB + distributed cache<br/>Latency: 8ms<br/>Accuracy: 100%<br/>*Trigger: p99 < 10ms* | Query all 50 DSPs<br/>Latency: 85ms<br/>Revenue: 100%<br/>*Trigger: p95 < 100ms* |
| **Level 1**<br/>Light Degradation | **Cached predictions**<br/>Cached CTR predictions<br/>Latency: 5ms<br/>Revenue: 92% (-8%)<br/>*Trigger: p99 > 45ms for 60s* | **Stale cache**<br/>Extended TTL cache<br/>Latency: 2ms<br/>Accuracy: 95% (-5%)<br/>*Trigger: p99 > 15ms for 60s* | **Top 30 DSPs only**<br/>Highest-value DSPs<br/>Latency: 80ms<br/>Revenue: 95% (-5%)<br/>*Trigger: p95 > 105ms for 60s* |
| **Level 2**<br/>Moderate Degradation | **Heuristic model**<br/>Rule-based CTR<br/>Latency: 2ms<br/>Revenue: 85% (-15%)<br/>*Trigger: Cache miss > 30%* | **Segment defaults**<br/>Demographic avg<br/>Latency: 1ms<br/>Accuracy: 70% (-30%)<br/>*Trigger: DB unavailable* | **Top 10 DSPs only**<br/>Ultra-high-value only<br/>Latency: 75ms<br/>Revenue: 88% (-12%)<br/>*Trigger: p95 > 110ms for 60s* |
| **Level 3**<br/>Severe Degradation | **Global average**<br/>Category avg CTR<br/>Latency: 1ms<br/>Revenue: 75% (-25%)<br/>*Trigger: Still breaching SLA* | N/A | **Skip RTB entirely**<br/>Direct inventory only<br/>Latency: 0ms<br/>Revenue: 65% (-35%)<br/>*Trigger: All DSPs timeout* |

</div>

**Key observations:**

- **ML degradation is gradual**: 4 levels allow fine-grained fallback (100% → 92% → 85% → 75%).
- **User Profile degradation is binary**: Either fresh data or stale/default (fewer intermediate states needed).
- **RTB degradation is aggressive**: Each level significantly reduces scope to meet latency budget.
- **Latency improvements are substantial**: Level 1 degradations save 5-15ms of measured latency (35ms against the ML budget), buying time for recovery.
- **Triggers carry a tolerance**: each Level 1 trigger sits 5ms above the budget, the same rule as the circuit breaker thresholds and the hysteresis band below.

**Mathematical Model of Degradation Impact:**

Total revenue under degradation:

$$R_{degraded} = R_{baseline} \times (1 - \alpha) \times (1 + \beta \times \Delta L)$$

where:
- \\(\alpha\\) = revenue loss from less accurate targeting (8% for Level 1, 15% for Level 2).
- \\(\beta\\) = revenue gain from reduced latency (a working value of ~0.0002 per ms saved, or 0.02% per ms, twice the 1% per 100ms Amazon figure above).
- \\(\Delta L\\) = latency improvement (e.g., 40ms → 5ms = 35ms saved against the ML budget. End-to-end latency falls only while the ML path is the slower of the two paths).

**Example:** Level 1 degradation (cached predictions):
- Targeting accuracy loss: -8%.
- Latency improvement: 35ms × 0.0002/ms = +0.007 = +0.7% revenue gain (faster load = higher CTR).
- **Net impact: 0.92 × 1.007 ≈ 0.926, a 7.4% revenue loss**.

But compare to the alternative:
- Breaching 150ms SLA → 200ms+ total latency → mobile timeout → 100% revenue loss on timed-out requests.

#### Circuit Breakers: Automated Degradation Triggers

Degradation shouldn't require manual intervention. Implement **circuit breakers** that automatically detect when services exceed latency budgets and switch to fallback layers.

**Circuit breaker pattern:** Monitor service latency continuously. When a service consistently breaches its budget, "trip" the circuit and route traffic to the next degradation level until the service recovers.

**Three-state circuit breaker:**

**Goal:** Automatically detect service degradation and route around it, then carefully test recovery before fully restoring traffic.

**CLOSED (normal operation):**
- All traffic flows to primary service (e.g., ML inference).
- **Monitor continuously**: Track latency percentiles (p95, p99) over rolling time windows.
- **Trip condition**: When latency exceeds `budget + tolerance_margin` for sustained period.
  - **Tolerance margin**: Small buffer above budget to avoid false positives from transient spikes.
  - **Duration threshold**: How long the breach must persist before tripping (balance: too short = false positives, too long = prolonged degradation).

**OPEN (degraded mode):**
- All traffic routed to fallback (cached data, simplified logic, etc.).
- Primary service not called (prevents overwhelming already-struggling service).
- **Wait period**: Exponential backoff before testing recovery.
  - Start with base wait time, double on repeated failures.
  - Prevents rapid retry loops that could worsen the problem.

**HALF-OPEN (testing recovery):**
- **Send test traffic**: Route small percentage to primary service.
  - Too much test traffic = risks overwhelming recovering service.
  - Too little = takes too long to gain confidence in recovery.
- **Success criteria**: Define what "healthy" means.
  - Percentage of requests that must succeed.
  - Maximum acceptable latency for test requests.
  - Minimum sample size before declaring success.
- **On failure**: Return to OPEN with increased backoff (service not ready).
- **On success**: Restore to CLOSED (service recovered).

**Configuration approach:**
- Set trip threshold slightly above budget to tolerate brief spikes.
- Choose duration window based on your traffic volume (higher QPS = can detect issues faster).
- Size test traffic based on primary service capacity during recovery.
- Use exponential backoff to give struggling services time to recover.

**Per-service circuit breaker thresholds:**

<style>
#tbl_0 + table th:first-of-type  { width: 18%; }
#tbl_0 + table th:nth-of-type(2) { width: 12%; }
#tbl_0 + table th:nth-of-type(3) { width: 20%; }
#tbl_0 + table th:nth-of-type(4) { width: 32%; }
#tbl_0 + table th:nth-of-type(5) { width: 18%; }
</style>
<div class="illustrative">

<div id="tbl_0"></div>

| Service | Budget | Trip Threshold | Fallback | Revenue Impact |
|---------|--------|---------------|----------|----------------|
| **ML Inference** | 40ms | p99 > 45ms<br/>for 60s | Cached CTR predictions | -8% |
| **User Profile** | 10ms | p99 > 15ms<br/>for 60s | Stale cache (5min TTL) | -5% |
| **RTB Auction** | 100ms | p95 > 105ms<br/>for 60s | Top 30 DSPs only<br/>(Note: p99 protected by 120ms absolute cutoff*) | -5% |
| **Ad Selection** | 15ms | p99 > 20ms<br/>for 60s | Skip personalization, use category matching | -12% |

</div>

*\*RTB p99 protection: The 120ms absolute cutoff forces immediate fallback to internal inventory or House Ad when RTB exceeds the hard timeout, preventing P99 tail requests (10,000 req/sec at 1M QPS) from timing out at the mobile client. See [P99 Tail Latency Defense](#p99-tail-latency-defense-the-unacceptable-tail) for complete strategy.*

**Composite Degradation Impact:**

If **all four services trip to their first fallback at once** (for example during regional failover):

$$R_{total} = R_{baseline} \times (1 - 0.08) \times (1 - 0.05) \times (1 - 0.05) \times (1 - 0.12)$$
$$R_{total} \approx 0.92 \times 0.95 \times 0.95 \times 0.88 = 0.731 R_{baseline}$$

**Result:** ~27% revenue loss with every service on its first fallback, and the **system stays online**, where an outage loses 100%. Deeper rungs compound further: ML at Level 3 with RTB skipped leaves 0.75 × 0.65 ≈ 0.49 of baseline before the other two services degrade at all.

**Recovery Strategy:**

**Hysteresis prevents flapping:**

$$
\begin{aligned}
\text{Degrade if: } & L_{p99} > L_{budget} + 5ms \text{ for } 60s \\\\
\text{Recover if: } & L_{p99} < L_{budget} - 5ms \text{ for } 300s
\end{aligned}
$$

Asymmetric thresholds (5ms tolerance vs 5ms buffer, 60s vs 300s duration) prevent oscillation between states. Example: a CPU latency spike trips the circuit at t=60s and switches to cached predictions. After 5min of healthy p99<35ms latency, the circuit closes and normal GBDT inference resumes.

**Monitoring Degradation State:**

Track composite degradation score: \\(Score = \sum_{i \in \text{services}} w_i \times \text{Level}_i\\) where \\(w_i\\) reflects revenue impact (ML=0.4, RTB=0.3, Profile=0.2, AdSelection=0.1). Alert on: any service at Level 2+ for >10min (P2), composite score >2 (P1, cascading failure risk), revenue <85% forecast (P1), circuit flapping >3 transitions/5min.

**Testing Degradation Strategy:**

Validate via chaos engineering. (1) Inject 50ms latency into 10% of ML requests and verify that the circuit trips and the -8% revenue impact matches prediction. (2) Terminate 50% of ML inference pods and confirm graceful degradation within 60s. (3) Run quarterly regional failover drills that validate <30% revenue loss and measure recovery time.

**Trade-off Articulation:**

**Why degrade before scaling?**

You might ask: "Why not just auto-scale ML inference pods when latency spikes?".

**Problem:** Provisioning new CPU pods takes **15-30 seconds** with modern tooling (pre-warmed container images, model pre-loading): instance boot, model loading into memory and JVM warmup. During traffic spikes, the SLA is still breached for 15-30 seconds before new capacity comes online.

**Note:** Without optimization (cold container pulls, full model loading from object storage, cold JVM), cold start can take **60-90 seconds**. The 15-30s baseline assumes modern best practices: pre-warmed images, model streaming, and container image caching.

**Cost-benefit comparison:**

<style>
#tbl_degrade_strategy + table th:first-of-type  { width: 28%; }
#tbl_degrade_strategy + table th:nth-of-type(2) { width: 24%; }
#tbl_degrade_strategy + table th:nth-of-type(3) { width: 24%; }
#tbl_degrade_strategy + table th:nth-of-type(4) { width: 24%; }
</style>
<div class="illustrative">

<div id="tbl_degrade_strategy"></div>

| Strategy | Latency Impact | Revenue Impact | Cost |
|----------|---------------|----------------|------|
| **Wait for CPU**<br/>(no degradation) | 150ms<br/>total → timeout | -100%<br/>on timed-out requests | None |
| **Scale CPU instances** | 30s of 80ms<br/>latency → partial timeouts | -15%<br/>during scale-up window | +20-30% CPU baseline for burst capacity |
| **Degrade to cached predictions** | 5ms<br/>immediate | -8%<br/>targeting accuracy | None |

</div>

**Decision:** Degradation costs less (-8% vs -15%) and reacts faster (immediate vs 30s).

**Auto-scaling still runs.** Degradation buys time for it to provision capacity. Once the new CPU pods are healthy (30s later), the circuit closes and normal operation resumes.

**Degradation is the bridge to restored capacity.**

### P99 Tail Latency Defense: The Unacceptable Tail

At 1 million QPS, the **P99 tail represents 10,000 requests per second**: a volume too large to ignore. Without P99 protection, these requests risk timeout, resulting in blank ads and complete revenue loss on the tail.

> **Architectural Driver: Revenue Protection**. The P99 tail is dominated by garbage collection pauses and the slowest RTB bidder. Protecting these 10,000 req/sec requires infrastructure choices (low-pause GC) and operational discipline (hard timeouts with forced failure).

**Two Primary P99 Contributors:**

1. **Garbage Collection Pauses**: Traditional garbage collectors can produce 10-50ms stop-the-world pauses, consuming 7-33% of the 150ms latency budget.
2. **Slowest RTB Bidder**: With up to 50 DSPs per auction, a single slow bidder (110-120ms) can push total latency over the SLO.

**Defense Strategy 1: Low-Pause GC Technology**

**Requirement: Sub-2ms GC pause times at P99.9**

At 1M QPS, with each Ad Server instance serving thousands of requests per second (about 3,300 across 300 instances), managed runtime garbage collection becomes a critical latency contributor. Traditional stop-the-world collectors can pause application threads for 10-50ms, directly violating latency budgets.

**Why it matters:** Without low-pause GC, traditional collectors can add 41-55ms to P99.9 latency, violating the 150ms SLO and causing mobile client timeouts.

**Technology options:**
- **Low-pause JVM collectors**: Modern concurrent GC with <2ms pauses.
- **Low-pause runtimes**: Languages with sub-millisecond GC or no GC at all.
- **Trade-off**: Typically 10-15% throughput reduction for pause time predictability.

*This section sets the GC pause requirement. Choosing a collector and runtime (JVM, Go, Rust) that meets it, and validating that choice, remains open.*

**Defense Strategy 2: RTB 120ms Absolute Cutoff**

**Hard timeout at 120ms** forces the Ad Server to cancel all pending RTB requests and fail over to fallback inventory:

- **Fallback Level 1**: Internal inventory only (preserves ~65% of revenue vs complete loss, the Level 3 RTB row of the degradation table).
- **Fallback Level 2**: House Ad (0% ad revenue, but preserves user experience and prevents CTR degradation).

**Why 120ms?** It caps how late a request can end. When RTB hits the cutoff, the service layer ends at 153ms with average auction time (Gateway 5ms + User Profile 10ms + Integrity Check 5ms + RTB 120ms + Auction 8ms + Response 5ms = 153ms), or 163ms end to end with the 10ms network hop. That 13ms overrun on the slowest tail stays well short of a mobile timeout (>200ms).

**Trade-off Analysis:**

Better to serve a guaranteed ad at 120ms than wait for a perfect RTB bid that might never arrive. The P99 tail (1% of traffic) sacrifices about 35% of optimal revenue to prevent 100% loss from timeouts and the compounding UX damage of blank ads (which reduces CTR across ALL traffic by 0.5-1%).

*Request cancellation, fallback logic, monitoring and chaos testing for P99 defense are implementation questions this post leaves open.*

**Defense Strategy 3: Hedge Requests for Read Paths**

While a low-pause collector holds GC pauses under 2ms and hard timeouts handle slow RTB bidders, neither addresses **application logic stalls** or **network jitter** on internal read paths. A single slow User Profile or Feature Store lookup can push P99 over budget despite all other optimizations.

**The pattern:** A hedge request sends the same read to **two replicas**, takes the first response and discards the second. Dean and Barroso describe the technique in ["The Tail at Scale" (2013)](https://cseweb.ucsd.edu/classes/sp18/cse124-a/post/schedule/p74-dean.pdf). In their Google benchmark, which read 1,000 keys spread over 100 servers and sent the hedge after 10ms, 99.9th-percentile latency fell from 1,800ms to 74ms with 2% more requests.

**Where to apply hedge requests:**
- **User Profile Service (10ms budget)**: Read-heavy, idempotent, replicated across 3+ instances. **Primary application: Ad Server → User Profile gRPC client configuration for P99.9 protection against network jitter**.
- **Feature Store (10ms budget)**: Pre-computed features, read-only, easily replicated.

**Where NOT to apply:**

**CRITICAL: Never hedge write operations or non-idempotent methods**

Hedging executes requests multiple times on the server. gRPC documentation explicitly states: "Hedged RPCs may execute more than once on a server so only idempotent methods should be hedged.".

- **Budget Service**: Write operations cause double-spend (campaign charged $10 instead of $5 when both primary and hedge complete).
- **Any mutation operation**: INSERT, UPDATE, DELETE operations execute twice → data corruption.
- **RTB Gateway**: External calls are already expensive, and doubling them would double DSP costs and violate rate limits.
- **ML Inference**: Compute-bound with replicas equally loaded, so hedging wastes CPU cycles without benefit.

**Implementation safety:** Use explicit service allowlist in gRPC configuration to prevent accidental hedging. Only enable for services explicitly designed as read-only and idempotent (UserProfileService, FeatureStoreService).

**Trade-off analysis:**
- **Cost:** up to 2× read load on the hedged requests, about 5% overall with the P95 trigger below (reads are cheap, cache hits in <1ms).
- **Benefit:** P99.9 latency protection against network jitter, reduces tail latency by 30-40% on hedged paths, validated by production measurements:
  - [Google tied requests](https://cacm.acm.org/research/the-tail-at-scale/): 40% reduction at P99.9 in real production system.
  - [Global Payments with AWS DynamoDB](https://aws.amazon.com/blogs/database/how-global-payments-inc-improved-their-tail-latency-using-request-hedging-with-amazon-dynamodb/): 30% reduction at P99.
  - [Grafana Tempo distributed tracing](https://grafana.com/blog/2021/08/27/grafana-tempo-1.1-released-new-hedged-requests-reduce-latency-by-45/): 45% reduction in tail latency.

**Implementation approach:**

The pattern uses asynchronous request handling with timeout-based triggers. The primary request starts immediately to the first replica. If it doesn't complete within the P95 latency threshold, a secondary request fires to a different replica. Whichever response arrives first wins, and the slower one is discarded.

**Client-side configuration (Ad Server → User Profile gRPC):**
- Configure gRPC client with hedge policy enabled for read-only operations.
- Set hedge delay to P95 latency threshold (User Profile: ~3ms).
- Enable automatic replica selection from service discovery.
- Client-side only implementation: requires only client configuration, no server architecture changes (though servers must handle cancellation cooperatively for full benefit).

**When to trigger hedge:** Per the original paper, defer hedge requests until the primary has been outstanding longer than the **95th percentile latency** for that service. For User Profile (P95 ~3ms), trigger hedge at 3ms. This limits additional load to ~5% while substantially shortening the tail: only requests in the slow tail trigger the hedge.

**Monitoring:** Track `hedge_request_rate` and `hedge_win_rate`. If hedge requests win >20% of the time, investigate why primary is consistently slow.

**Advanced Optimizations and Safety Mechanisms:**

The baseline hedge implementation adds ~5% load (requests in the slow tail). Two production-validated optimizations improve effectiveness while one critical safety mechanism prevents cascading failures:

**1. Load-Aware Hedge Routing via Service Mesh**

Leverage service mesh built-in load balancing in place of random replica selection:
- **Linkerd approach:** EWMA (Exponentially Weighted Moving Average) algorithm automatically tracks per-replica latency and routes hedge requests to faster instances.
- **Istio approach:** Configure least-request load balancing policy, which routes to replicas with fewest active requests.
- **Why not custom logic:** A custom "choose lowest queue depth" algorithm creates oscillation risk: the least-loaded replica receives all hedges, becomes the most loaded, and the hedges shift to the next replica in an unstable pattern.
- **Benefit:** Service mesh naturally avoids slow replicas, increasing hedge win rate from 5% to 8-12% without custom code.
- **Benchmark evidence:** Linkerd has been measured as the fastest service mesh for low-latency workloads, with sub-millisecond median latencies, in a published benchmark at under 500 RPS (far below this platform's per-service load, so treat it as indicative).

**2. Request Cancellation on First Response**

Cancel the slower request immediately when first response arrives:
- **Mechanism:** gRPC supports request cancellation: the client sends an `RST_STREAM` frame to cancel the in-flight request.
- **Server handling requirement:** The server MUST detect cancellation and stop processing. In gRPC Java, the service implementation should periodically check whether the call has been cancelled and abort work when it has.
- **Critical caveat:** Cancellation is cooperative: a server that ignores the signal keeps processing to completion after the client has stopped listening. This wastes server resources (CPU, memory, DB connections).
- **Benefit (if properly implemented):** Reduces actual compute cost from 2× to ~1.05-1.1× (only requests in slow tail complete duplicate work).
- **Implementation:** Client-side cancellation via gRPC context is automatic. Server-side requires explicit cancellation handling in service code.

**3. Circuit Breaker for Hedge Safety (Critical)**

Prevent thundering herd during system degradation:

**The problem adaptive thresholds tried to solve, and why they fail:**

Initial intuition suggests: "During degradation, hedge more aggressively to maintain SLOs." This leads to adaptive thresholds that lower the hedge trigger (P95 → P90) when P50 latency increases, raising hedge rate from 5% to 10%. **The logic runs backwards.** When User Profile Service is degraded (e.g., Valkey partial outage slows L2 cache), ALL requests exceed the P95 threshold → hedge rate spikes to 100% → effective load doubles (2× every request) → replicas saturate → P50 increases further → more hedging → cascading failure.

The common production practice is a circuit breaker that disables hedging during overload.

**The Netflix/Hystrix pattern:**

Circuit breaker monitors hedge rate and **throttles immediately**, before the system breaks:
- **Monitor:** Track hedge request rate over rolling 60-second window.
- **Threshold:** If hedge rate exceeds 15-20% for sustained period (60 seconds).
- **Action:** Disable hedging entirely for 5 minutes (circuit open).
- **Resume:** Re-enable hedging and monitor (circuit half-open → closed if healthy).
- **Additional safety:** Disable hedging during multi-region failover (when more than 1 region down).

**Why 15-20% threshold:** Baseline hedge rate should be ~5% (only slow tail requests). If rate climbs to 15-20%, it indicates widespread degradation where hedging adds load without benefit: primary and hedge requests are both slow.

**Production precedent:** Netflix Hystrix emphasizes that "concurrency limits and timeouts are the proactive portion that prevent anything from going beyond limits and throttle immediately, rather than waiting for statistics or for the system to break." The circuit breaker is "icing on the cake" that provides the safety valve.

**Combined impact:**
- Service mesh load-aware routing: +60% hedge win rate (5% → 8%) without custom code.
- Request cancellation: compute on hedged requests falls from 2× to about 1.05× when servers honor it.
- Circuit breaker: Prevents cascading failures during degradation (essential safety mechanism).
- **Net result:** Maintain ~5% average hedge rate with protection against overload. Total capacity increase: an estimated +4-6 pods per region to handle hedge overhead.

**Production implementation guidance:**

Start with baseline (P95 threshold, no optimizations):
1. Enable hedging for User Profile Service only via gRPC service configuration.
2. Configure service mesh for hedging-eligible methods (read-only, idempotent operations).
3. Implement circuit breaker monitoring (track hedge rate, disable if >15% for 60s).
4. Require server-side cancellation handling (check cancellation token, abort work).

gRPC native hedging configuration specifies maximum attempts (primary plus one hedge), hedging delay (P95 latency threshold), and which error codes should trigger hedging versus failing fast. The client automatically cancels slower requests when first response arrives, but servers must cooperatively check cancellation status and stop processing.

**Trade-offs to accept:**

This approach adds three types of complexity worth the 30-40% P99.9 latency benefit:
- Monitoring complexity (requires hedge rate metric and circuit breaker logic).
- Idempotency requirement (services must be safe to execute multiple times).
- Cache coherence challenge (discussed below).

Only implement after validating baseline hedge requests prove effective in production.

**Cache Coherence Trade-off:**

Hedging requests to different replicas with L1 in-process caches introduces data consistency challenges:

**The scenario:**
- User Profile pods maintain L1 Caffeine caches with 60-second TTL.
- User updates profile at T=0, invalidating L2 Valkey cache immediately.
- Replica A: L1 cache entry still valid (won't expire until T=60).
- Replica B: L1 cache already expired, fetches fresh data from L2.
- Hedge request sent to both replicas → **whichever wins determines user experience**.

**Impact:**
- User may see inconsistent profile data across consecutive requests.
- Ad targeting uses stale interests (up to 60 seconds old) → reduced relevance.
- GDPR compliance concern: Opt-out signal may not reflect for up to 60 seconds.

**Why no simple fix exists:**

Two standard approaches, both with drawbacks:
1. **Reduce L1 TTL** (60s → 10s): Increases L2 Valkey load 6× (each key refreshes six times as often).
2. **Active invalidation** (publish cache eviction events): Adds latency (15ms Kafka publish + propagation), adds complexity (event streaming infrastructure), still has eventual consistency window (100ms instead of 60s).

**Recommended approach:**

Accept 60-second max staleness as trade-off for 30-40% P99.9 latency improvement. For critical updates requiring immediate consistency (GDPR opt-out, account suspension), implement active invalidation. Publish an eviction event that every User Profile pod applies to its L1 entry, and delete the L2 Valkey key, so the next read on any replica fetches fresh data from L3. Deleting the L2 key alone would leave the L1 copies serving stale data until their TTL expires.

**The trade-off belongs to distributed caching in general**: any multi-tier cache with an in-process L1 faces it. Hedging makes the inconsistency more visible because requests within a single user session can land on replicas in different cache states.

---

## External API Architecture

The platform exposes three distinct API surfaces for different user personas. Each API has different latency requirements, security models, and rate limiting strategies. These external interfaces are architectural concerns: they shape request flow, authentication overhead and operational complexity.

**Why APIs matter architecturally:** The API layer sits on the critical path (contributing 5ms to latency budget), enforces security boundaries (preventing unauthorized access to high-value revenue streams), and manages external load (rate limiting 1M+ QPS from thousands of publishers). Get API design wrong and you either violate latency SLOs, create security vulnerabilities, or waste engineering time debugging integration issues.

**Three API types overview:**
- **Publisher Ad Request API**: Critical path for ad serving (150ms P95 latency, 1M+ QPS).
- **Advertiser Campaign Management API**: Non-critical management operations (500ms latency acceptable, 10K req/min).
- **Event Tracking API**: High-volume async analytics (5M events/sec, best-effort delivery).

These APIs integrate with this post's system architecture (API Gateway → Ad Server Orchestrator). Budget updates must also propagate through the L1/L2/L3 cache tiers and run under a zero-trust security model with encryption at rest and in transit.

### Publisher Ad Request API: Critical Path

**Purpose and Requirements**

This API serves the core ad request flow: mobile apps and websites request ads in real-time. It's the highest-traffic, most latency-sensitive endpoint in the entire platform.

**Latency constraint:** P95 < 150ms (matches the internal SLO from [this post's latency budget decomposition](#latency-budget-decomposition)).
**Throughput:** 1M QPS baseline, 1.5M QPS burst capacity (from this post's scale requirements).
**Availability:** 99.9% uptime (43 min/month error budget, same as overall platform SLA).

**Why this is critical path:** Every millisecond counts. Mobile apps time out after 150-200ms. If this API breaches budget, users see blank ad slots and the platform earns nothing on those requests.

**Endpoint Design**

**HTTP Method:** POST.
**Path:** `/v1/ad/request`
**Authentication:** API Key via `X-Publisher-ID` header.

**Why an API key for publishers:** Latency. OAuth token validation requires JWT signature verification (RSA-2048: 2-3ms) plus potential token introspection calls (5-10ms if not cached). API keys validate via simple distributed cache lookup (0.5ms). At 1M QPS, this 2ms difference consumes 40% of the gateway's 5ms latency budget.

**Rate Limiting:** 10K QPS per publisher (tied to SLA tier).

Publishers are tiered (Bronze: 1K QPS, Silver: 5K, Gold: 10K, Platinum: 50K+). Rate limits enforce commercial agreements and prevent single publisher from overwhelming platform capacity.

**Request Schema**

The request payload contains four categories of data:

**User Identity Section (Optional, Signal Loss Reality):**
- `user_id` (hashed, **optional**): SHA-256 hash of device ID or email when available.
- `demographics`: Age range (18-24, 25-34, etc.), gender (inferred or declared).
- `interests`: Array of categories ([sports, technology, travel]) from behavioral signals.

**Why `user_id` is optional:** Because of ATT (about 50% opt-in on iOS) and default cookie blocking in Safari and Firefox, stable user identity is unavailable for an estimated 40-60% of mobile traffic. The system must serve ads without it. When present, `user_id` enables frequency capping and sequential retargeting. When absent, the system falls back to contextual targeting.

**Contextual Signals Section (Always Available):**
- `page_url`: Current page URL for content-based targeting (news.com/sports → sports advertisers).
- `page_categories`: Publisher-declared content categories (IAB taxonomy).
- `topics`: browser interest categories where a browser still provides them (Chrome retired its Topics API in October 2025).
- `referrer`: Traffic source for intent inference.
- `session_depth`: Pages viewed this session (engagement signal).

**Why contextual signals are first-class:** These signals are always available regardless of identity. Contextual inventory commands lower CPMs than behaviorally targeted inventory (a working range of 30-50% lower, though premium placements approach parity), and it can buy results more cheaply. [A GumGum and Dentsu study](https://gumgum.com/blog/landmark-study-proves-the-effectiveness-of-contextual-over-behavioral-targeting) of live campaigns for four brands (2020) found 48% lower cost per click and 41% lower cost per viewable impression than behavioral targeting. This makes contextual the economically viable fallback for the 40-60% of traffic without stable user_id.

**Placement Section:**
- `format`: banner, video, interstitial, native, rewarded-video.
- `dimensions`: 320x50 (mobile banner), 728x90 (leaderboard), 300x250 (medium rectangle).
- `position`: above_fold, below_fold, in_feed (affects viewability and CPM pricing).

**Device Section:**
- `type`: mobile, desktop, tablet, connected-tv.
- `os`: iOS 17.2, Android 14, Windows 11 (for creative compatibility).
- `ip`: Client IP address for fraud detection and geo-targeting.

**Why IP included:** It serves two critical functions. (1) Fraud detection: the Integrity Check Service correlates IP with device fingerprint to detect bot farms. (2) Geo-targeting: advertisers pay a premium for location-based campaigns (a NYC restaurant targets Manhattan users).

**Payload size constraint:** < 4KB.

Why limit size? At 1M QPS, 4KB requests = 4GB/sec network ingress = 32 Gbps. Keeping payloads compact reduces infrastructure costs and network latency (smaller payloads = faster transmission over TCP).

**Response Schema**

The response contains the winning ad plus tracking instrumentation:

**Ad Metadata:**
- `ad_id`: Unique identifier for this specific ad creative.
- `creative_url`: CDN-hosted asset (image, video, HTML5) served from global PoPs (sub-100ms first-byte time).
- `click_url`: Destination URL when user taps/clicks the ad.

**Tracking URLs:**
- `impression_url`: Pre-signed URL for impression event (fired when ad displays).
- `click_url`: Pre-signed URL for click event.
- `viewability_url`: Optional URL for viewability tracking (50%+ pixels visible for 1+ seconds).

**Why pre-signed URLs:** Prevents tracking pixel fraud. Without signatures, malicious publishers could forge impression events by repeatedly calling `/v1/events/impression` with fabricated data. Pre-signed URLs use HMAC-SHA256 with secret key and 5-minute expiry: only the Ad Server can generate valid tracking URLs.

**TTL (Time-To-Live):** 300 seconds default.

Advertisers want fresh targeting data (user's interests from 5 minutes ago), but excessive freshness increases server load. 300s (5min) balances these concerns: cache hit rate remains high (80%+) while targeting stays reasonably current.

**Integration with System Architecture**

Request flow: `Client → API Gateway (5ms) → Ad Server Orchestrator → [User Profile, ML, RTB, Auction] → Response`.

In [this post's request flow diagram](#system-components-and-request-flow), the Publisher API is the entry point to the entire ad serving critical path. The 5ms gateway latency budget includes API key validation (0.5ms), rate limiting (1ms), and request enrichment (3.5ms for adding geo-location from IP, parsing headers, sanitizing inputs).

**Why synchronous:** Publishers need immediate responses to render ad content. Asynchronous processing (accept request, return job ID, poll for result) would require publishers to implement complex retry logic and delays ad display by seconds: unacceptable for user experience.

### Advertiser Campaign Management API

**Purpose and Requirements**

Advertisers use this API to create campaigns, adjust budgets, query real-time stats, and manage targeting parameters. Unlike the Publisher API (critical path), these are management operations where 500ms latency is acceptable.

**Latency constraint:** P95 < 500ms (non-critical path, acceptable to be slower than ad serving).
**Throughput:** 10K req/min (far below the 1M QPS of ad serving, because advertisers make tens of API calls per campaign).
**Use cases:** Dashboard integrations, programmatic campaign optimization, bulk operations.

**Endpoint Catalog**

**POST `/v1/campaigns`**: Create campaign.
- Request: Campaign name, budget, targeting criteria (interests, demographics, geo), creative assets, pricing model (CPM/CPC/CPA).
- Response: Campaign ID, initial status (pending_review → advertiser must await approval before serving).

**GET `/v1/campaigns/{id}/stats`**: Query real-time performance.
- Request: Campaign ID, time range (last_hour, today, last_7_days), metrics (impressions, clicks, spend).
- Response: Aggregated stats with 10-30 second staleness (eventual consistency acceptable).

**PATCH `/v1/campaigns/{id}/budget`**: Adjust spending.
- Request: New budget amount, pacing strategy (even_distribution, frontloaded).
- Response: Updated budget, estimated time to depletion.

**DELETE `/v1/campaigns/{id}`**: Pause/stop campaign.
- Request: Campaign ID.
- Response: Confirmation, final spend report.

**Authentication Model**

**OAuth 2.0 Authorization Code Flow**

**Why OAuth for advertisers:** Long-lived sessions. Advertisers log into web dashboards for 30-60 minute sessions. OAuth provides:
- Access tokens (15 min expiry): prevents token replay attacks.
- Refresh tokens (rotation on use): enables long sessions without storing credentials.
- Scope-based permissions (read-only, billing-only, admin): granular access control.

OAuth's 2-3ms latency overhead is acceptable here because this API has a 500ms budget (vs 150ms for the Publisher API).

**Scope-based permissions:**
- `campaigns:read`: View campaigns and stats.
- `campaigns:write`: Create, update, pause campaigns.
- `billing:read`: View invoices and spend.
- `billing:write`: Update payment methods (admin only).

**Stats API Deep-Dive**

**The challenge:** Advertisers expect stats within tens of seconds, where batch processing takes hours, but querying billions of impression/click events in real-time would violate latency budget and overwhelm the transactional database.

**Solution:** Separate analytics path with pre-aggregated data.

Introduce a columnar analytics database (ClickHouse or Apache Druid) optimized for time-series aggregations:
- **Raw events:** Stream from Kafka to analytics database (not transactional database).
- **Pre-aggregation:** The stream processor keeps running per-minute aggregates of `SUM(impressions), SUM(clicks), SUM(spend)` grouped by campaign_id, and hourly rollups compact older data off the query path.
- **Query time:** Fetch pre-aggregated hourly data (1000× faster than scanning raw events).

**Trade-off:** 10-20 seconds staleness (eventual consistency). Events flow: User clicks ad → Kafka → Stream Processor (running aggregates) → Analytics DB → Stats API cache. Total pipeline latency: 10-20 seconds.

**Why acceptable:** Advertisers checking campaign progress don't need millisecond-accurate counts. Showing 99.6% budget utilization with 20-second lag is fine. Critical financial accuracy (budget enforcement) uses a separate strongly consistent path built on atomic operations.

**Budget Update Workflow**

Advertiser updates budget via `PATCH /v1/campaigns/{id}/budget`:

1. **Request validated:** Check authorization (OAuth scopes), validate new budget > current spend.
2. **Database write:** Update campaign budget in transactional database (strong consistency required).
3. **Cache invalidation cascade:** Propagate change through L1/L2/L3 cache hierarchy.

**Cache invalidation mechanics:**
- L1 (in-process Caffeine cache on 300 Ad Server instances): Pub/sub message triggers `cache.invalidate(campaign_id)`, propagation time 10-20 seconds, with the 60-second TTL as the backstop if a message is lost.
- L2 (distributed Valkey cache): `DEL campaign:{id}:budget`, immediate.
- L3 (transactional database): Already updated (source of truth).

**Propagation time:** 10-20 seconds for all instances to see new budget.

**Why this doesn't violate financial accuracy:** Budget enforcement uses pre-allocated windows with atomic pacing. Even if some servers see stale budget for 20 seconds, the atomic budget counter in distributed cache enforces spending limits with ≤1% variance. Worst case: slight over-delivery during propagation window, but bounded by pre-allocation limits.

### Event Tracking API

**Purpose and Requirements**

Track impressions (ad displayed), clicks (user tapped ad), and conversions (user installed app or made purchase). This API handles the highest volume: 5× the ad request rate due to retries, duplicates, and background analytics beacons.

**Volume:** 5M events/sec (5× ad request rate).
- 1M ad requests/sec → 1M impressions/sec (100% display rate).
- × 2-3% CTR = 20-30K clicks/sec.
- + Background analytics beacons (viewability, video quartiles, SDK heartbeats), assumed at about 1.5 per impression = 1.5M events/sec.
- Subtotal about 2.5M events/sec, × retry/duplicate multiplier (about 2×) = 5M events/sec total.

**Latency:** Best-effort (async processing acceptable).

Unlike ad serving (must complete in 150ms), event tracking can tolerate seconds of delay. Analytics dashboards update with 10-30 second lag, and that's fine.

**Endpoint Design**

**POST `/v1/events/impression`**: Ad displayed.
**POST `/v1/events/click`**: Ad clicked.
**POST `/v1/events/conversion`**: User converted (installed app, purchased product).

**Authentication:** Pre-signed URLs (embedded in ad response, no API key needed).

The ad response from Publisher API includes `impression_url: "/v1/events/impression?ad_id=123&sig=HMAC(...)"`. The client fires this URL when displaying the ad. HMAC signature validates request authenticity: only the Ad Server could have generated this URL with correct signature.

**Design Pattern**

**Client sends event → API Gateway → Kafka (async) → 200 OK immediately**

The API Gateway doesn't wait for Kafka acknowledgment or downstream processing. It accepts the event, publishes to Kafka, and returns success immediately. This non-blocking pattern achieves sub-10ms response times even at 5M events/sec.

**Idempotency via event_id:**

Mobile networks are unreliable. Clients retry failed requests, causing duplicate events. To prevent double-counting:
- Client generates unique `event_id` (UUID) per event.
- Stream processor maintains a 24-hour deduplication cache (distributed Bloom filter).
- Duplicate events (same `event_id`) are discarded before analytics/billing.

**Batching support:**

Mobile SDKs batch 10-50 events into single request to reduce network overhead:
```
POST /v1/events/batch
[
  {"type": "impression", "ad_id": 123, "timestamp": ...},
  {"type": "impression", "ad_id": 456, "timestamp": ...},
  {"type": "click", "ad_id": 123, "timestamp": ...}
]
```

Batching reduces request count by 10-50×, saving mobile battery and reducing server load.

**Why Async is Acceptable**

Events serve three purposes:
1. **Analytics dashboards:** Advertisers see campaign performance (eventual consistency acceptable, 10-30 sec lag).
2. **Billing reconciliation:** Monthly billing reports (eventual consistency acceptable, daily batch jobs).
3. **ML training data:** Historical click patterns feed CTR models (eventual consistency acceptable, model retrain daily).

None of these require real-time processing. Trading lower client latency (10ms, against 50ms when waiting for the Kafka ack) for eventual consistency (10-30 sec lag) is a clear win.

### API Gateway Configuration

**Technology Choice Rationale**

Requirements for this workload:
- **JWT validation:** 2ms overhead for OAuth tokens (Advertiser API).
- **API key validation:** 0.5ms overhead for distributed cache lookup (Publisher API).
- **Rate limiting:** 1ms overhead for distributed token bucket check.
- **Total overhead target:** 2-4ms (fits within the 5ms gateway budget from [this post's latency decomposition](#latency-budget-decomposition)).

**Why these requirements matter:** At 1M QPS, every millisecond of gateway overhead consumes 0.67% of the 150ms latency budget. Inefficient gateways (10-15ms overhead) would violate SLOs before requests even reach the Ad Server.

**Per-API Configuration**

**Publisher API:**
- Authentication: API key validation via distributed cache (0.5ms).
- Rate limiting: Distributed token bucket (1ms), enforces per-publisher QPS limits.
- TLS termination: Required for PII protection (GDPR/CCPA compliance).

**Advertiser API:**
- Authentication: JWT validation (2ms) + OAuth token introspection (cached, 1ms).
- Rate limiting: Per-user token bucket (less aggressive than Publisher, 1K req/min vs 10K QPS).
- CORS handling: Dashboard integrations require cross-origin support.

**Events API:**
- Authentication: Pre-signed URL HMAC verification (0.3ms, faster than API key).
- Rate limiting: Relaxed (clients batch requests, volume naturally throttled).
- Connection pooling: Persistent HTTP/2 connections reduce overhead for high-volume clients.

**Cross-Region Routing**

**Publisher API:** Route to nearest region (GeoDNS, minimize latency).
- Client in NYC → us-east-1 gateway (10ms RTT).
- Client in London → eu-west-1 gateway (15ms RTT).
- Why: Latency-sensitive critical path where every millisecond counts.

**Advertiser API:** Route to campaign's home region (data locality).
- Campaign created in us-east-1 → always route to us-east-1 (avoid cross-region data access).
- Why: 500ms latency budget allows cross-region routing if needed (80-120ms penalty acceptable).

**Events API:** Route to nearest Kafka cluster (minimize network hops).
- Event from mobile client in California → us-west-1 Kafka cluster.
- Why: Reduces event ingestion latency and network egress costs.

**Rate Limiting Architecture**

**Multi-tier limits** (from [this post's rate limiting section](#rate-limiting-volume-based-traffic-control)):
- **Global:** 1.5M QPS (platform capacity ceiling).
- **Per-publisher:** 10K QPS (enforce SLA tiers).
- **Per-IP:** 10K QPS (prevent DDoS from single source).

**Distributed cache-backed token bucket:**
- Each publisher has token bucket stored in distributed cache (Valkey/Redis).
- Bucket capacity = rate limit (e.g., 10K tokens for 10K QPS).
- Token consumption: Atomic `DECRBY bucket_key 1` operation (1ms latency).
- Token refill: Background job adds tokens every 100ms (smooth refill rate).

**Why distributed cache:** Centralized truth prevents "split-brain" scenarios where different gateway instances enforce different limits. Trade-off: 1ms cache lookup latency (acceptable within 5ms budget) for accurate global limits.

### API Versioning Strategy

**Versioning Approach**

**URL-based versioning:** `/v1/`, `/v2/`, `/v3/`.

**Why URL-based versioning:**
- **Simplicity:** Developers can test different versions by changing URL (no custom headers).
- **Caching:** CDNs and proxies cache by URL, so header-based versioning breaks HTTP caching.
- **Visibility:** Logs and metrics show version in URL path (easier debugging).

**Backward compatibility:** 12 months support for deprecated versions.

When `/v2/ad/request` ships, `/v1/ad/request` stays up for 12 months. Publishers have 1 year to migrate before forced cutoff.

**Deprecation Workflow**

1. **Announce 6 months in advance** (blog post, email, dashboard banner).
2. **Response headers warn clients:**
   - `X-API-Deprecated: true`
   - `Sunset: Thu, 01 Jan 2026 00:00:00 GMT` (the RFC 8594 Sunset header, which takes an HTTP date).
3. **Migration tools** for common patterns (SDK code generators, automated migration scripts).
4. **Forced cutoff** after 12 months: `/v1` returns HTTP 410 Gone.

**Breaking Change Examples**

**Requires new version:**
- Removing fields (breaks existing clients expecting those fields).
- Changing field types (`user_id` from integer to string).
- Stricter validation (rejecting previously-accepted invalid data could break clients).

**No new version needed:**
- Adding optional fields (clients ignore unknown fields).
- Deprecating fields (mark as deprecated but keep functioning).
- Looser validation (accepting more input variants).

**Why this matters:** Breaking changes frustrate developers and damage platform adoption. Clear versioning strategy builds trust: developers know migrations are manageable (12-month window) and predictable (semantic versioning).

### Security Model

**Authentication Methods**

**Publisher API: API Keys**
- Rotation: Quarterly mandatory, triggered rotation on suspected compromise.
- Storage: Keys hashed (SHA-256) in database, distributed cache stores hash for validation.
- Distribution: Dashboard allows publishers to generate/revoke keys (OAuth-protected admin panel).

**Key management:** Publishers can create multiple keys (dev, staging, production) with independent rate limits. Compromised key = revoke specific key without disrupting other environments.

**Advertiser API: OAuth 2.0**
- **Access token:** 15 min expiry (limits replay attack window).
- **Refresh token:** Rotation on use (prevents token theft long-term).
- **Authorization server:** Centralized OAuth provider handles token issuance, validation, revocation.

**Why 15 min expiry:** Balances security (short window for stolen token abuse) vs user experience (refresh tokens silently renew access without re-login).

**Events API: Pre-signed URLs**
- **HMAC-SHA256 signature:** Verifies URL wasn't tampered with.
- **5-minute expiry:** Prevents replay attacks (old impression URLs can't be reused days later to forge events).
- **Parameters signed:** `ad_id`, `campaign_id`, `timestamp` included in HMAC input, prevents parameter tampering.

**Authorization Granularity**

**Publisher: Domain allowlisting**
- Publishers register allowed domains/apps (`example.com`, `com.example.app`).
- Requests from origins outside the allowlist rejected (prevents API key theft and use on malicious sites).

**Advertiser: Tenant isolation**
- Advertisers can only access their own campaigns (row-level security in database).
- RBAC roles:
  - **Admin:** Full campaign management + billing access.
  - **Read-only:** View-only dashboard access.
  - **Billing-only:** Invoice and payment method access (no campaign creation).

**Why tenant isolation matters:** Shared infrastructure (multi-tenant platform) requires strict boundaries. Advertiser A must never see Advertiser B's campaign data, even through API exploits or SQL injection attempts. Defense-in-depth: API layer enforces authorization, database layer enforces row-level security.

**Threat Mitigation**

**API key leakage:**
- **Automatic rotation:** Quarterly forced rotation reduces long-term exposure.
- **Rate limit per key:** Leaked key limited to 10K QPS (can't overwhelm platform).
- **Anomaly detection:** Sudden traffic spike from single key triggers alert + automatic temporary suspension.

**Token theft (OAuth):**
- **Short-lived access tokens (15 min):** Limits abuse window.
- **Refresh token rotation:** Stolen refresh token invalidated on next legitimate refresh.
- **IP geofencing:** Suspicious IP changes (NYC → China in 5 minutes) trigger re-authentication.

**Replay attacks:**
- **Nonce-based idempotency:** `event_id` uniqueness enforced (duplicate events rejected).
- **Timestamp validation:** Requests with timestamps >5 min old rejected.
- **HMAC expiry:** Pre-signed URLs expire after 5 minutes (can't replay old tracking URLs).

### API Architecture Diagrams

**Diagram 1: API Request Flow**

This diagram shows how the three client types (mobile apps, web dashboards, tracking SDKs) connect through the API Gateway to backend services, each with distinct authentication and latency requirements.

{% mermaid() %}
graph TB
    subgraph "Client Applications"
        MOBILE[Mobile App<br/>Publisher API]
        WEB[Web Dashboard<br/>Advertiser API]
        SDK[Tracking SDK<br/>Events API]
    end

    subgraph "API Gateway Layer"
        GW[Envoy Gateway<br/>Auth + Rate Limiting<br/>2-4ms overhead]
    end

    subgraph "Backend Services"
        AS[Ad Server<br/>Critical Path<br/>150ms SLO]
        CAMPAIGN[Campaign Service<br/>Non-Critical<br/>500ms SLO]
        KAFKA[Kafka<br/>Event Streaming<br/>Async]
    end

    MOBILE -->|POST /v1/ad/request<br/>API Key| GW
    WEB -->|GET /v1/campaigns/stats<br/>OAuth 2.0| GW
    SDK -->|POST /v1/events/impression<br/>Pre-signed URL| GW

    GW -->|Sync| AS
    GW -->|Sync| CAMPAIGN
    GW -->|Async| KAFKA

    AS -->|Response<br/>ad_creative + tracking_urls| MOBILE
    CAMPAIGN -->|Response<br/>stats JSON| WEB
    KAFKA -->|200 OK<br/>Non-blocking| SDK

    classDef client fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef gateway fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef service fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef async fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px

    class MOBILE,WEB,SDK client
    class GW gateway
    class AS,CAMPAIGN service
    class KAFKA async
{% end %}

**Diagram 2: Authentication Flow Comparison**

This diagram illustrates the three authentication methods and their latency trade-offs: API keys for low latency (Publisher), OAuth for security (Advertiser), and pre-signed URLs for volume (Events).

{% mermaid(init='{ "flowchart": { "nodeSpacing": 50, "rankSpacing": 80, "curve": "basis", "useMaxWidth": true, "padding": 30 } }') %}
graph LR
    subgraph PUBLISHER ["Publisher API<br/>Low Latency Priority (0.5ms total)"]
        direction LR
        P1[Client Request<br/>X-API-Key header] --> P2[Gateway:<br/>Cache lookup<br/>for API key]
        P2 --> P3[Validation<br/>Key exists<br/>Not revoked<br/>0.5ms]
        P3 --> P4[Forward to<br/>Ad Server]
    end

    subgraph ADVERTISER ["Advertiser API<br/>Security Priority (2-3ms total)"]
        direction LR
        A1[Client Request<br/>OAuth Bearer token] --> A2[Gateway:<br/>JWT signature<br/>verification]
        A2 --> A3[Validation<br/>RSA-2048 signature<br/>Token not expired<br/>Scopes match]
        A3 --> A4[2ms<br/>validation] --> A5[Forward to<br/>Campaign Service]
    end

    subgraph EVENTS ["Events API<br/>Volume Priority (0.3ms total)"]
        direction LR
        E1[Client Request<br/>Pre-signed URL<br/>with HMAC] --> E2[Gateway:<br/>HMAC-SHA256<br/>verification]
        E2 --> E3[Validation<br/>Signature valid<br/>Not expired<br/>0.3ms]
        E3 --> E4[Forward to<br/>Kafka async]
    end

    classDef fast fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef medium fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
    classDef ultrafast fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px

    class P1,P2,P3,P4 fast
    class A1,A2,A3,A4,A5 medium
    class E1,E2,E3,E4 ultrafast
{% end %}

**Section Conclusion**

The three API surfaces, Publisher (critical path, 150ms latency), Advertiser (management, 500ms latency), Events (high volume, async), each have distinct requirements that shape authentication, rate limiting, and infrastructure choices.

**Key insights:**
- **Latency drives authentication:** Publisher API uses API keys (0.5ms) over OAuth (2-3ms) because every millisecond matters at 1M QPS.
- **Security models match threat profiles:** Pre-signed URLs prevent tracking fraud (billions of events/day), OAuth prevents account takeover (financial access).
- **Rate limiting protects revenue:** Without limits, single malicious publisher could consume 1.5M QPS capacity, DDoSing legitimate traffic.

**Open questions this section leaves:**
- How budget updates from Advertiser API calls propagate through the L1/L2/L3 cache tiers.
- Which zero-trust architecture, encryption at rest and in transit, and defense-in-depth patterns sit underneath these auth mechanisms.
- Which concrete gateway technology (Envoy, Kong or custom) and configuration meet these latency requirements.

With these API foundations established, the platform has clear external interfaces for publishers (ad serving), advertisers (campaign management), and analytics (event tracking).

---

## Summary: Building a Solid Foundation

This post established the architectural foundation for a real-time ads platform serving 1M+ QPS with 150ms latency targets. The key principles and decisions made here will ripple through all subsequent design choices.

**Core Requirements:**
- **Latency**: 150ms p95 end-to-end, with 143ms avg (145ms p99) leaving 5ms buffer.
- **Scale**: 1M QPS peak (1.5M capacity), 400M DAU, 8B requests/day.
- **Financial accuracy**: ≤1% billing variance (strong consistency for spend, eventual for profiles).
- **Availability**: 99.9% uptime (43 min/month error budget, zero planned downtime).

**Architectural Decisions:**

1. **Dual-Source Architecture**: Internal ML inventory + External RTB inventory compete in unified auction.
   - Parallel execution (ML: 65ms, RTB: 100ms) maximizes revenue within latency budget.
   - 100% fill rate through fallback hierarchy.

2. **Latency Budget Decomposition**: Every millisecond allocated and defended.
   - Network: 15ms | User Profile: 10ms | Integrity Check: 5ms.
   - Critical path: RTB (100ms) | Auction + Budget: 8ms | Response: 5ms.
   - Total: 143ms avg with 7ms safety margin.

3. **Resilience Through Degradation**: Multi-level fallback preserves availability.
   - Circuit breakers detect service degradation (p99 breaches for 60s).
   - Graceful degradation ladder: cached predictions → heuristics → global averages.
   - Trade modest revenue loss (8-25%) for staying online through component failures.

4. **P99 Tail Latency Defense**: Protecting 10,000 req/sec from timeouts.
   - **Infrastructure**: Low-pause GC runtime.
     - Sub-2ms pauses at P99.9, against the 41-55ms a traditional collector can add.
   - **Operational**: 120ms absolute RTB cutoff with forced failure.
     - Keeps the P99 tail from timing out at the mobile client.
     - Falls back to internal inventory (65% revenue) vs blank ads (0% revenue).

5. **Rate Limiting**: Infrastructure protection + cost control.
   - Distributed cache-backed token bucket (centralized truth).
   - Multi-tier limits: global (1.5M QPS), per-IP (10K), per-advertiser (1K-100K).
   - Avoids an estimated 20-30% of infrastructure overprovisioning for attack scenarios.

**Why This Foundation Matters:**

The architectural decisions made in this foundation phase create the constraints and opportunities that shape the entire system:

- **Latency budgets** force parallel execution patterns and limit database round-trips: sequential operations on the critical path are simply not viable.
- **Dual-source architecture** enables maximum revenue (combining internal ML and external RTB) but requires unified auction complexity to fairly compete bids.
- **Resilience patterns** allow aggressive optimization (tight latency budgets) with safety nets (graceful degradation): components can run near their limits because fallback paths exist.
- **The GC pause requirement** shows how infrastructure choices (the low-pause GC runtime) directly impact SLO compliance: preventing 10,000 requests/second from timing out.

**Core Insights from This Analysis:**

1. **Quantify everything**: Latency budgets, failure modes and trade-offs must be measured. Calculate actual GC pause times from allocation rates. Prove circuit breaker thresholds from P99 distributions.

2. **Design for degradation**: Perfect availability is impossible at scale. Build graceful degradation paths that trade modest revenue loss (8-25%) for continued operation vs complete outages.

3. **Infrastructure drives SLOs**: Language runtime choices (GC), heap sizing and thread pool configuration determine whether you meet or violate latency SLOs at P99.

4. **Parallel execution is mandatory**: With 150ms total budget and 100ms external dependencies, sequential operations violate SLOs. The dual-source architecture with parallel ML and RTB execution is a requirement of the budget.

5. **Financial accuracy shapes consistency models**: Advertiser budgets demand strong consistency (≤1% variance), while user profiles tolerate eventual consistency. Choose the right model for each data type based on business impact.