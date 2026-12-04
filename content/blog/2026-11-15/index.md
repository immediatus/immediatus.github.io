+++
authors = ["Yuriy Polyulya"]
title = "A Watch Delayed Becomes a List"
description = "The API server protects itself by making requests wait. A client whose watch comes back too late protects itself by reading everything again. Each safeguard is documented and correct, and together they turn the cheapest request into the most expensive kind, then keep doing it: what research calls a metastable failure. This post finds where the storm starts and why it feeds itself, and why the safeguards keep a spotless record the whole way through."
date = 2026-11-15
updated = 2026-12-06
slug = "correct-in-isolation-part3-a-watch-delayed-becomes-a-list"
draft = false

[taxonomies]
tags = ["distributed-systems", "kubernetes", "control-theory", "formal-methods", "systems-thinking"]
series = ["correct-in-isolation"]

[extra]
update_note = "Census and scale data refreshed for the full series release"
toc = false
series_order = 3
series_title = "Correct in Isolation: Why Correct Parts Fail Together, and How to Find the Seams"
series_repo = "https://github.com/immediatus/experiments/tree/main/correct-in-isolation"
series_doi = "10.5281/zenodo.24808324"
repo = "https://github.com/immediatus/experiments/blob/main/correct-in-isolation/docs/part3-a-watch-delayed-becomes-a-list.md"
series_description = """<div class="series-lede">When every part meets its contract, the contract stops describing the system.</div>The most dangerous sentence in a design review is "every component is correct", because it is usually true. Every mechanism in a control plane passes its own tests, and its documentation warns about the pairings its authors thought of. This series is about the rest: the signal, the clock, the queue, the assumption and the order that correct parts share and nobody owns. Each part finds where the whole fails while every part keeps its word, and prices the patch the documentation offers. The last shows why a review of pairs finds the cause but not the blast radius, and what to test instead. Behind it is an open archived experiment: Kubernetes' documented rules simulated against exact math and formal models, measured on public cloud traces and the most starred Helm charts. Its admission failures are replayed, and sustained re-listing observed, on Kubernetes' own API server. Its models and simulations rerun byte for byte, and every part names the cluster observation that would prove it wrong."""
+++

A control plane comes back after an outage longer than its API server keeps history. Every informer in the cluster has lost its place, so every informer asks for a full list of the objects it follows. The server's overload protection does what it was built for: it makes the lists wait their turn. Five minutes later the first informers to be served reach the end of their watches and ask to resume. Their requests are tiny, and they wait behind the lists still in the queue. When the server finally answers, the history those informers wanted to resume from is gone. The answer is 410 Gone, and the client's documented response is to list again.

Each list makes the queue longer, and a longer queue sends more resumed watches past the history. The cluster can stay in that loop long after the outage that started it has ended.

For a reader new to Kubernetes, a few terms carry the post. The API server is the front door every component talks to, and it keeps the cluster's objects in a database called etcd. An informer is a client that keeps a local copy of a collection of objects: it lists the collection once, then watches it for changes, and a watch that ends resumes from the version of the last change it saw. The server keeps the history of changes for a limited time, and a watch that asks to resume from before that history is answered 410 Gone. The server's overload protection counts capacity in seats: a request holds one or more seats while it runs, and a seat-second is one seat held for one second.

In the model the line between the two outcomes is sharp. With lists costing 100 seat-seconds, a full trigger, every informer forced to list at once, leaves no list running by the eighth hour. At 114 the server is still running 3,156 lists then.

The Kubernetes project has named the outcome. Its design proposal for streaming lists warns that "recovery of large clusters with therefore many kubelets and hence informers for pods, secrets, configmap can lead to a very expensive storm of LISTs"{{ cite(ref="1", title="The Kubernetes Authors (2022) -- KEP-3157: Allow informers for getting a stream of data instead of chunking") }}. This post derives the condition behind that sentence from the two safeguards' documented rules. It uses a model of this part's specimen: 2,000 informers and a server that can do 100 seat-seconds of work per second. The server keeps five minutes of history, and watches last between five and ten minutes. A re-watch costs 0.05 seat-seconds; the cost of a list is the variable.

Neither safeguard has a flaw. The overload protection keeps the server alive, and the re-list rule keeps every client's cache correct. The storm comes from one quantity they share: how long a request waits. To the overload protection a delay is protection. To the re-list rule a delay past the history is a reason to do the most expensive thing a client can do.

Each safeguard's contract also survives the storm. The wait limit is never broken and no cache is ever rebuilt across a gap, so a verifier that checked each contract would pass the composite, the two safeguards together. What fails is a property neither contract states: how much of the server goes to work the clients would not need if their watches had resumed. The onset that decides it is set by the cluster's total list work. In a cluster whose collections have a heavy tail, that makes the onset a matter of which collections the cluster happens to hold.

<div class="recap-box">
<span class="recap-label">In brief</span>
<ul>
<li><strong>The belief.</strong> Each safeguard is stable alone, so a server with both is stable: the queue protects the server, the re-list protects correctness.</li>
<li><strong>The mechanism.</strong> Overload protection delays requests; a watch delayed past the history is answered <code>410 Gone</code> and turns into a full list thousands of times costlier, which lengthens the delay.</li>
<li><strong>The size.</strong> Counted in clients: hundreds of ordinary informers listing together for a second wave and thousands for a storm, fewer beside one list so large that it keeps its seats busy for hours; one ordinary client against the server passes.</li>
<li><strong>The law.</strong> A storm that keeps the server busy needs the lists forced at once to take longer to drain than a watch plus the history; under the server's wait limit, delay builds only through rejected requests.</li>
<li><strong>The bill.</strong> In the specimen, with five minutes of history and one request served at a time, a storm sustains itself from a list cost of 113 after a sudden trigger and from 114 after any: 3,156 lists an hour, indefinitely, after a trigger lasting seconds. On the server's own seats it starts at 120.</li>
<li><strong>The gap.</strong> Both safety contracts hold in the storm, and neither bounds the time to a client's next list. Lists measured in 5,000-node clusters run long enough to meet the storm's necessary condition on a default server.</li>
<li><strong>The intervention.</strong> A controller moving lists to their own priority level ends storms at list costs from 114 to 200 within 53.6 to 133.3 minutes; without a minimum time in the split it switches back and forth.</li>
<li><strong>Where you stand.</strong> Multiply seats per list by a list's run time and by the informers listing at once, then divide by capacity: past the mean watch plus the history, a storm can hold.</li>
</ul>
</div>

<details>
<summary>Results from earlier series this part uses</summary>

- Proposition 6 of [Demand Is Not Debt](@/blog/2026-10-18/index.md#prop-6): once a trigger has pushed waits past the client's timeout, the failed state is permanent if and only if the retry amplification times the utilization is at least one.
- Proposition 10 of [The Barrier the Scaler Cannot Hold](@/blog/2026-10-25/index.md#prop-10): an admission bound shorter than the client's timeout leaves no retry debt, so that trap cannot hold.

</details>

<details>
<summary>Notation used in this part</summary>

Each part's symbols are its own: a letter that appears in another part, such as {% katex() %}\lambda{% end %} or {% katex() %}r{% end %}, means there only what that part's list says.

**A shared state**

- {% katex() %}N_I{% end %} - the informers, each holding one watch
- {% katex() %}\omega{% end %} and {% katex() %}\omega_0{% end %} - the server work of one list and of one re-watch, in seat-seconds
- {% katex() %}\omega_i{% end %} - the list cost of informer {% katex() %}i{% end %}, where informers differ
- {% katex() %}\kappa{% end %} and {% katex() %}B = N_I\,\omega/\kappa{% end %} - the server's capacity in seat-seconds of work per second, and the backlog a trigger forcing every informer to list builds
- {% katex() %}T_h{% end %} - the retained history: how long after a change a watch can still resume from it
- {% katex() %}T_{\min}{% end %} and {% katex() %}\bar{T}{% end %} - the shortest and the mean watch period
- {% katex() %}T_q{% end %} and {% katex() %}T_b{% end %} - the server's queue wait limit and the cap on the client's backoff
- {% katex() %}T_w{% end %} - the delay every queued request waits in a saturated storm
- {% katex() %}n^\ast{% end %} and {% katex() %}n_f{% end %} - the fewest consecutive rejections that can end a watch in a 410, over every pattern of jitter, and the run a client starting fresh needs at the mean jitter
- {% katex() %}p_r{% end %}, {% katex() %}\varphi{% end %}, {% katex() %}b_i{% end %} and {% katex() %}E{% end %} - in a saturated storm, the probability an attempt is rejected, the share of cycles that end in a list, the backoff after the {% katex() %}(i+1){% end %}-th rejection in a row, and the time a turned-away client spends trying
- {% katex() %}\lambda{% end %} - the rate at which events matching a watch's selector arrive
- {% katex() %}A{% end %} - the age of the version a re-watch resumes from
- {% katex() %}t{% end %} and {% katex() %}CL{% end %} - a list's execution time on the server, and a priority level's concurrency limit in seats

**The tags**

- L1 · Bound, L2 · Fit, L3 · Estimate and L4 · Measured - the tag on each paragraph: a proof or a cited fact, a judgment or approximation the text argues for, a worked example computed from the model, and a number read from real data, such as a public trace, the census of published charts or a run of released Kubernetes binaries
- *The numbers in full* - a drawer after a result holds every figure behind it; the body is the authority, and In brief, the map, the ledger and the claim drawer summarize it

</details>

## Two Safeguards and One Queue

{{ layer(n=2, type="Fit", id="the-pair") }}The two parts of this post's specimen sit on either side of the API server's front door. On the server side, API Priority and Fairness decides which requests run now and which wait. On the client side, the informer, through the client library's Reflector, the component that runs the list-then-watch loop, keeps a local copy of a collection by listing it once and then watching it for changes. Every controller, every kubelet and most operators run informers, so a large cluster has thousands of them, and the server sees their watches renew all day long.

{{ layer(n=2, type="Fit", id="what-they-share") }}The earlier parts of this series followed a shared signal in [Two Setpoints for One Number](@/blog/2026-11-01/index.md) and a shared time scale in [Headroom Bought by the Round](@/blog/2026-11-08/index.md). Here the shared thing is state: the queue in front of the server, and the delay it gives each request. The overload protection writes that state, by deciding how long each request waits. The re-list rule reads it, by checking whether the answer came back within the history. Neither safeguard owns the state, and neither has a reason to look at what the other does with it.

<details>
<summary>Series terms used below: seam, binding, history statistic, specimen</summary>

A seam is something two correct mechanisms share and neither owns: a signal, a time scale, state, an assumption or an order. A seam binds when its failure condition first comes true in a running system. A seam's history statistic, after Definition 5 of [Two Setpoints for One Number](@/blog/2026-11-01/index.md#def-5), is the least summary of the past that, added to what a dashboard shows, predicts what the composite does next. Each part works one specimen, a small modeled cluster whose numbers the text carries throughout.

</details>

## The Belief: Stable Safeguards Make a Stable Server

{{ layer(n=2, type="Fit", id="the-belief") }}The belief is the natural one for safeguards: each is stable, so a stack of them is stable. Overload protection is a stabilizer by design. It caps how much work runs at once, so a burst cannot push the server past its capacity. The re-list rule is a correctness guard by design. It guarantees that a client which has fallen too far behind starts again from a consistent snapshot rather than from a gap. Each of them, tested alone, does exactly what it promises.

{{ layer(n=1, type="Bound", id="kep-belief-refuted") }}The design proposal for streaming lists states the limit of the first safeguard in Kubernetes' own words. Lists are the expensive requests, and "Neither priority and fairness nor Golang garbage collection is able to protect the system from exhausting memory"{{ cite(ref="1", title="The Kubernetes Authors (2022) -- KEP-3157: Allow informers for getting a stream of data instead of chunking") }}. The proposal treated the storm as a memory problem, and its answer, a list streamed over a watch, is now how informers fill their caches by default. This post looks at the path into the storm, which runs through the queue rather than through memory. It also looks at the condition under which the queue keeps the storm going.

## The Two Rules, as Documented

{{ layer(n=1, type="Bound", id="history-rule") }}The re-list rule is the API's own. The server keeps a limited history of changes, and "Clusters using etcd 3 preserve changes in the last 5 minutes by default". A watch that asks to resume from a version older than that is answered 410 Gone. The client must then clear its cache, list the collection again and watch from the version the list returned{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}. The client library implements this list-then-watch logic once, in the Reflector, and every informer uses it.

{{ layer(n=1, type="Bound", id="reflector-flow") }}Since Kubernetes 1.34 in the server and 1.35 in the client library, an informer fills its cache with a single watch that streams the current state first and then carries on as a watch{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}. When a resumed watch finds its version expired, the Reflector starts over the same way, from a consistent snapshot of the server's watch cache, the copy of each collection the API server keeps in memory to serve watches. The older path, a list followed by a watch, remains as the fallback for servers that do not stream.

{{ layer(n=1, type="Bound", id="apf-rule") }}The overload protection is API Priority and Fairness. Requests beyond a priority level's concurrency, the seats set aside for one class of requests, wait in its queues, or are rejected with 429 Too Many Requests{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}. It counts concurrency in seats. A level has a number of seats, a request holds one or more of them while it runs, and a seat-second is one seat held for one second, so a level of 100 seats serves 100 seat-seconds every second. It prices requests unequally. A list that "the server estimates will return a large number of objects" takes "a number of seats that is proportional to that estimated number". A resumed watch has no initial state to send, so it holds a seat only briefly. Since Kubernetes 1.34 the estimator also counts the objects' size in bytes{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. Either way the seats grow with the collection, which is all the model asks. A list of large objects is a larger list cost, and the boundaries below are stated in that cost.

{{ layer(n=2, type="Fit", id="stream-or-list") }}This post calls both of them a list, because the server charges them alike. The priority-and-fairness page charges a streaming list as many seats as the list it replaces, for as long as the collection takes to send. The model's list cost stands for either.

{{ layer(n=2, type="Fit", id="the-price-ratio") }}The two rules together set a price ratio. A resumed watch costs the server almost nothing; a list of a large collection costs seats in proportion to its size. Write {% katex() %}\omega{% end %} for the server work of one list and {% katex() %}\omega_0{% end %} for one re-watch, both in seat-seconds. In the specimen {% katex() %}\omega_0{% end %} is 0.05, so the ratio {% katex() %}\omega/\omega_0{% end %} is 2,000 at a list cost of 100 seat-seconds. The re-list rule converts a request at one end of that ratio into a request at the other. What triggers the conversion is a delay the overload protection imposes.

> **Physical translation.** A deli counter hands out numbered tickets. A customer who steps out can come back and keep their place, as long as the ticket is less than five minutes old. With an expired ticket they must fill in a full order form at the counter, which takes the staff a minute instead of the five seconds a returning customer needs. On a quiet day no ticket expires. After a rush, the line is long enough that tickets expire while people wait. Each expired ticket adds a minute of work, the line grows, and more tickets expire. The staff and the ticket rule are both sensible. The line is what they share.

<span id="the-model"></span>
<details>
<summary>The model and its sources: what every result of this post assumes, and where each assumption comes from</summary>

- *History* lets a watch resume within five minutes of a change, the documented default with etcd; the watch cache may keep less. Source: the API concepts documentation.
- *The queue* admits a request that can start within 15 seconds and rejects it otherwise, and a list served from the watch cache takes at most ten seats. Source: the flow-control documentation for the queue, and the API server's own queuing for the wait limit, which the documentation leaves out.
- *The model's service* runs one request at a time at the level's whole rate. It spends work exactly as the level does, so every proposition of this post holds either way, but it lets one list hold the whole level. [On the Seats the Server Runs](#on-the-seats-the-server-runs) below reruns the specimen with each list on ten seats: the onset moves up by about 6%, from a list cost of 113 to 120, so every number taken one request at a time is the earlier, more cautious reading.
- *Clients* back off from 0.8 seconds, doubling to 30 with jitter and resetting after two minutes, and list again after a 410. Each watch asks the server to end it after five minutes times a uniform factor from 1 to 2, so it lasts 300 to 600 seconds. Source: the client library's reflector.
- *The specimen* is 2,000 informers on a server of 100 seat-seconds per second. Specimen parameters.
- *The trigger* forces every informer to list at once, a sudden trigger; three spread triggers force the same lists over 450, 900 or 1,800 seconds instead. A modeling choice; partial and repeated triggers are treated in the text.
- *A storm* is sustained when lists are still running in the eighth hour after the trigger, the window every run covers. The propositions' saturated storm, one that keeps the queue full, is a stronger notion than this window. A modeling choice.
- *A resumed watch* resumes from a version as fresh as the watch's end, which the server's bookmarks provide; [What Bookmarks Hold Up](#what-bookmarks-hold-up) takes up the worst case. A modeling choice.

</details>

## Delay Is the Shared State

<span id="def-11"></span>
<details>
<summary>Definition 11 -- Delay-Coupled Safeguards: one safeguard protects a resource by delaying requests, and the other chooses its next request by how long the last one took</summary>

**Definition 11** (Delay-Coupled Safeguards). *Two safeguards are delay-coupled when one protects a shared resource by delaying the requests it admits, and the other chooses the work of its next request by the delay its last request met. Here the first is the server's overload protection and the second is the client's re-list rule. A re-watch answered within the retained history {% katex() %}T_h{% end %} costs {% katex() %}\omega_0{% end %}, and one answered later is followed by a list that costs {% katex() %}\omega{% end %}.*

</details>

{{ layer(n=2, type="Fit", id="why-a-definition") }}The definition names the structure that makes this pair different from the pairs of the earlier parts. Nothing here reads a signal another loop writes, and no loop waits for another's actuator. Each safeguard acts on requests. One of them decides when a request runs; the other decides what the next request will be. The coupling is the delay, which is state of the queue, and it is owned by neither.

{{ layer(n=1, type="Bound", id="each-alone") }}Each safeguard alone lists only what a trigger forced. A re-watch is answered 410 Gone only if it is served more than {% katex() %}T_h{% end %} after the watch it resumes ended. With capacity enough that nothing waits, a re-watch is served within its own service time, far below {% katex() %}T_h{% end %}, and with history that never expires no delay exceeds it. Either way no re-watch is answered 410, and the only lists are the forced ones. This is the rule read directly, and it is the check each safeguard passes on its own.

{{ layer(n=3, type="Estimate", id="alone-specimen") }}In the specimen every informer is forced to list at a cost of 100 seat-seconds. A server with a hundred times the capacity runs 2,000 lists in eight hours, one per informer, and none after the first. A server with history that never expires runs the same 2,000. Together, in a queue with no limit on how long a request may wait, the two safeguards run 28,782 lists in the same eight hours, and 3,597 in the eighth hour alone. The server as implemented removes a request that has waited too long, and at this cost the limit wins: 5,078 lists, none of them in the eighth hour. [The Composite with the Wait Limit](#the-composite-with-the-wait-limit) below shows that the limit holds only up to a list cost of 112, below the onset.

## The Idealized Queue

{{ layer(n=2, type="Fit", id="idealized-first") }}The cleanest version of the composite has one queue, first in first out, and no limit on how long a request may wait. The server as implemented differs from it, and it still comes first here: in it the delay is exactly the backlog, and the conditions can be read off without simulation.

{{ layer(n=2, type="Fit", id="instance-of-the-trap") }}In this queue the composite is the failed state of [Demand Is Not Debt](@/blog/2026-10-18/index.md) in new terms. That post's failed state is a queue whose clients time out and retry, so that the retries keep it full after the load that caused it has gone. Here the retained history plays the client's timeout, and the list a failed cycle adds plays the retried work. That post's trap condition, amplified load at least equal to capacity, becomes the storm condition here, and its trigger size becomes the second-wave condition. What is new is where the amplification comes from. No client here retries a request, and neither safeguard alone amplifies anything, as [Delay Is the Shared State](#delay-is-the-shared-state) showed; the ratio {% katex() %}\omega/\omega_0{% end %} exists only in the composition.

{% mermaid(class="blueprint") %}
%%{init: {'theme': 'neutral'}}%%
flowchart LR
    classDef root fill:none,stroke:#333,stroke-width:3px;
    classDef branch fill:none,stroke:#ca8a04,stroke-width:2px;
    classDef leaf fill:none,stroke:#4a90d9,stroke-width:1.5px;
    T["A trigger<br/>every informer must list"]:::root
    L["List<br/>waits behind the backlog"]:::leaf
    W["Watch<br/>lasts 300 to 600 seconds"]:::leaf
    R["Re-watch<br/>waits behind the backlog"]:::leaf
    H{"Did it wait past<br/>the history?"}:::branch
    T --> L
    L -->|"served"| W
    W -->|"ends"| R
    R --> H
    H -->|"no: the watch resumes"| W
    H -->|"yes: 410 Gone"| L
{% end %}

<figcaption>The cycle each informer runs in the idealized queue. A watch ends after five to ten minutes, and its re-watch waits behind whatever lists are queued. If the wait outlasts the history the server keeps, the answer is 410 Gone and the informer lists again, adding to the backlog that made it wait. Proposition 19 reads the second wave and the storm off this loop: the first comes when the backlog outlasts the shortest watch plus the history, the second when enough informers keep taking the lower branch to keep the queue full.</figcaption>

<span id="prop-19"></span>
<details>
<summary>Proposition 19 -- The Idealized Thresholds: a second wave if and only if the backlog outlasts the shortest watch plus the history; a storm only past the mean watch plus twice the history</summary>

**Proposition 19** (The Idealized Thresholds). *Let one first-in-first-out queue with no wait limit serve {% katex() %}\kappa{% end %} seat-seconds per second, and let a trigger force all {% katex() %}N_I{% end %} informers to list at once, building the backlog {% katex() %}B = N_I\,\omega/\kappa{% end %}. Then, up to one list's service time, and with the shortest watch among the informers served first taken as {% katex() %}T_{\min}{% end %}, as it nearly is when many are served first:*

- *a second wave of lists starts if and only if {% katex() %}B > T_{\min} + T_h{% end %};*
- *a steady storm that keeps the queue saturated, every request waiting the same delay, can sustain itself only if {% katex() %}B > \bar{T} + 2\,T_h{% end %};*
- *in such a storm the server runs {% katex() %}\kappa/\omega{% end %} lists per second.*

*Proof.* The informers served first finish their lists almost at once, and the one with the shortest watch, {% katex() %}T_{\min}{% end %}, re-watches first. Its re-watch then joins the back of the queue, behind every forced list not yet served, and is served when the backlog clears at {% katex() %}B{% end %}. Its delay is {% katex() %}B - T_{\min}{% end %}, which exceeds {% katex() %}T_h{% end %} exactly when {% katex() %}B > T_{\min} + T_h{% end %}; any informer served later resumes later and waits less. In a saturated storm every informer cycles through a watch, a queued re-watch and a queued list, both waiting the same delay {% katex() %}T_w{% end %}, so {% katex() %}N_I/(\bar{T} + 2T_w){% end %} lists per second fill {% katex() %}\kappa/\omega{% end %}. That gives {% katex() %}T_w = (B - \bar{T})/2{% end %}, and the storm sustains only if re-watches keep failing, {% katex() %}T_w > T_h{% end %}. All capacity then goes to lists, {% katex() %}\kappa/\omega{% end %} per second, apart from the re-watches' small share.

</details>

{{ layer(n=3, type="Estimate", id="idealized-specimen") }}In the specimen the backlog is {% katex() %}B = 20\,\omega{% end %} seconds.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="idealized-specimen-full") }}The second-wave threshold is a backlog of 600 seconds, a list cost of 30. At 30 the trigger produces exactly the 2,000 forced lists, and at 31 the first extra list appears. The storm condition is a backlog of 1,050 seconds, a list cost of 52.5, and it is necessary, not sufficient. Whether a trigger reaches the storm depends on how it arrives. With every informer forced at the same instant, a storm sustains itself from a list cost of 90. With the trigger spread over 900 seconds, from 70. With it spread over 1,800 seconds, not at all up to 100. Sustained storms appeared at 1.33 to 1.71 times the necessary backlog.

</details>

{{ layer(n=2, type="Fit", id="necessary-not-sufficient") }}The gap between the necessary condition and what the traces show is the trigger's job. A storm needs a large enough share of informers to be in the failed cycle at once. A trigger that spreads its lists over time lets the early ones resume before the late ones arrive, and the queue never builds the delay the cycle needs. In the idealized queue, then, the same cluster can recover from one outage and lock into a storm after another, depending only on how the outage ended.

## What the Server Actually Does with a Queue

{{ layer(n=1, type="Bound", id="wait-limit") }}The flow-control documentation says requests are queued, and leaves out how long they may wait. The server fixes it. A queued request may wait one fourth of its remaining deadline, capped at one minute, and is then removed from its queue and rejected{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. With the default request timeout of 60 seconds, that is {% katex() %}T_q = 15{% end %} seconds, after which the request is answered 429.

{{ layer(n=1, type="Bound", id="reflector-backoff") }}The client's side of a 429 is just as fixed, and just as undocumented. The Reflector treats a 429 on a watch as retriable and backs off before trying again, and a failed list sends it back through the same loop. One delay function serves all of these. It starts at 0.8 seconds and doubles to a cap of {% katex() %}T_b = 30{% end %} seconds. Each delay is jittered to between one and two times its value, and the sequence resets when more than two minutes have passed since its last reset. A client that keeps failing therefore settles at one attempt every 30 to 60 seconds{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}.

{{ layer(n=2, type="Fit", id="what-the-limit-changes") }}Together the two change what the shared state is. With a wait limit, no request ever waits in the queue longer than 15 seconds. A re-watch can still be delayed past five minutes, but only by being turned away again and again, each time waiting out the queue's limit and then the client's backoff. The delay that matters is no longer the length of the queue. It is the length of a run of rejections.

<span id="prop-20"></span>
<details>
<summary>Proposition 20 -- Rejections, Not Queues: with a queue wait limit and a capped backoff, a re-watch is answered 410 only after a run of consecutive rejections</summary>

**Proposition 20** (Rejections, Not Queues). *Let the server reject any request that has waited {% katex() %}T_q{% end %} in its queue, and let the client back off after each rejection by at most twice a cap {% katex() %}T_b{% end %}. Then a re-watch is answered 410 Gone only after at least*

{% katex(block=true) %}
n^\ast = \left\lceil \frac{T_h - T_q}{T_q + 2\,T_b} \right\rceil
{% end %}

*consecutive rejections, whatever the state of the client's backoff.*

*Proof.* The attempt that is finally served waited at most {% katex() %}T_q{% end %} in the queue. Each rejection before it cost the client at most {% katex() %}T_q{% end %} of waiting and one backoff of at most {% katex() %}2\,T_b{% end %}. After {% katex() %}n{% end %} rejections the re-watch is therefore served at most {% katex() %}n(T_q + 2T_b) + T_q{% end %} after it was first sent, and that exceeds {% katex() %}T_h{% end %} only if {% katex() %}n \ge n^\ast{% end %}. When {% katex() %}(T_h - T_q)/(T_q + 2T_b){% end %} is a whole number the run must be one longer, so there the bound holds with one rejection to spare.

</details>

{{ layer(n=3, type="Estimate", id="rejection-runs") }}With five minutes of history, a 15-second wait limit and a 30-second cap, {% katex() %}n^\ast = \lceil 285/75 \rceil = 4{% end %}. The bound allows for a client whose backoff is already at its cap. A client whose backoff starts fresh, with the two-minute reset working in its favor, needs more: a 410 is possible only after 11 consecutive rejections and certain after 15, whatever the jitter. The bound is taken over every pattern of jitter, because a shorter delay early postpones the two-minute reset and lets the capped delays run longer. In the simulations no re-watch was answered 410 after fewer than 11, at any list cost run, which is the fresh bound reached.

> **Physical translation.** The deli now turns away anyone who has waited fifteen seconds without being served, and asks them to come back later; each time they are turned away they wait a little longer before trying again. Nobody stands in line for long any more. A ticket can still expire, but only for a customer who is turned away a dozen times in a row. That happens only when the counter is so busy that nearly every attempt finds the line full.

## The Admission Bound, Revisited

{{ layer(n=2, type="Fit", id="bound-revisited") }}The wait limit is an admission bound. [The Barrier the Scaler Cannot Hold](@/blog/2026-10-25/index.md) proved that an admission bound shorter than the client's timeout leaves no retry debt, no timed-out request that is owed a retry, so the trap cannot hold. Here the bound is 15 seconds and the history is 300, and the storm still holds. The guarantee holds, for a different interval. It promises that every admitted request is served soon, and here it is kept: every re-watch that gets in is served within 15 seconds.

{{ layer(n=2, type="Fit", id="clock-before-admission") }}The storm accumulates its delay before admission, where that guarantee says nothing. A refused request in the earlier post was gone. A refused re-watch here comes back after its backoff, and the clock it is measured against started when its watch ended, not when it was admitted. Refusing it at the door does not reset that clock. The bound stops waiting inside the server, and the storm moves its waiting outside, into the run of rejections Proposition 20 counts.

## The Composite with the Wait Limit

<span id="prop-21"></span>
<details>
<summary>Proposition 21 -- Saturation Needs a Long Cycle: under any order of service, a storm that keeps the server saturated with lists needs the backlog to pass the mean watch plus the history</summary>

**Proposition 21** (Saturation Needs a Long Cycle). *Whatever the order in which the server serves waiting requests, a steady storm that keeps it saturated with lists needs, with the re-watches' own work set aside,*

{% katex(block=true) %}
B = \frac{N_I\,\omega}{\kappa} > \bar{T} + T_h
{% end %}

*Counting that work, {% katex() %}B_0 = N_I\,\omega_0/\kappa{% end %}, the condition is {% katex() %}B + B_0 > \bar{T} + T_h{% end %}; in the specimen {% katex() %}B_0{% end %} is 1 second.*

*Proof.* Let a fraction {% katex() %}\varphi{% end %} of the informers' cycles end in a list. Saturation makes the work served per second, {% katex() %}(\varphi\,\omega + \omega_0) N_I / \mathbb{E}[\text{cycle}]{% end %}, equal to {% katex() %}\kappa{% end %}, so {% katex() %}\mathbb{E}[\text{cycle}] = \varphi B + B_0{% end %}. Every cycle contains a watch, {% katex() %}\bar{T}{% end %} on average, and every cycle that ends in a list contains a re-watch delayed past {% katex() %}T_h{% end %}. A storm has {% katex() %}\varphi > 0{% end %}, and a re-watch is answered 410 only after waiting longer than {% katex() %}T_h{% end %}, so {% katex() %}\mathbb{E}[\text{cycle}] > \bar{T} + \varphi\,T_h{% end %}. Together {% katex() %}\varphi B + B_0 > \bar{T} + \varphi\,T_h{% end %}. The left side minus the right, {% katex() %}\varphi (B - T_h) + B_0 - \bar{T}{% end %}, is largest at {% katex() %}\varphi = 1{% end %} when {% katex() %}B > T_h{% end %}, and negative for every {% katex() %}\varphi{% end %} otherwise as long as {% katex() %}B_0 < \bar{T}{% end %}, the re-watches alone filling less than a watch, 1 second against 450 in the specimen; so {% katex() %}B + B_0 > \bar{T} + T_h{% end %}, and with {% katex() %}\omega_0 = 0{% end %} the stated form.

</details>

{{ layer(n=2, type="Fit", id="what-prop-21-drops") }}The idealized queue's condition carried a second {% katex() %}T_h{% end %} because, in one first-in-first-out queue, the list waits as long as the re-watch did. Without that assumption only the re-watch has to be late, and the necessary backlog falls by one history. In the specimen that moves the necessary list cost from 52.5 to 37.5. The condition is weaker, and it holds for the server as implemented, for fair queuing, and for any other order of service.

### Fair Queuing

{{ layer(n=3, type="Estimate", id="fair-queuing") }}The server's queue is not one queue. API Priority and Fairness spreads flows over many queues by shuffle sharding, which deals each flow a small hand of queues and puts each of its requests in the shortest, and serves the queues fairly. The defaults of the priority level that the kubelets, the agents on each node, use are 64 queues, a hand of 6 and at most 50 requests per queue{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. A model with each informer as its own flow, those defaults, the wait limit and the backoff gives nearly the same results as one queue, so the charts below draw the two side by side. It answers 3,138 re-watches with 410 at a list cost of 100 against 3,078 for one queue, and the onsets the next two subsections find for one queue hold for it too. Fair queuing protects light flows from heavy ones. Here every flow is the same mix of cheap re-watches and expensive lists, so there is little for it to separate.

### The Second Wave

{{ layer(n=3, type="Estimate", id="limited-second-wave") }}With the wait limit and the client's backoff in the model, the second wave starts where the idealized queue said it would, give or take. The first re-watches answered 410 appear at a list cost of 31 with fair queuing and 33 with one queue. Their number grows from there, to 15 to 24 at a cost of 40.

<div style="margin:1.5em 0;">
<canvas id="chart-second-wave" role="img" aria-label="Re-watches answered 410 in the three hours after a trigger, mean of three runs, against list cost. One queue with the wait limit: 30: 0.0, 31: 0.0, 32: 0.0, 33: 0.3, 34: 1.3, 35: 1.7, 36: 2.7, 37: 6.3, 38: 10.0, 39: 13.3, 40: 18.7. Fair queuing: 30: 0.0, 31: 0.7, 32: 0.7, 33: 1.3, 34: 2.0, 35: 3.0, 36: 5.3, 37: 7.3, 38: 10.7, 39: 14.0, 40: 17.3. The idealized queue starts a second wave exactly above 30." style="width:100%;height:300px;display:block;"></canvas>
<figcaption>Where the second wave starts. The idealized queue answers its first re-watch with 410 exactly above a list cost of 30, where the forced backlog outlasts the shortest watch plus the history. With the wait limit and the client's backoff the first 410s appear at 31 to 33 and grow from there, with fair queuing and with one queue alike.</figcaption>
<script>
(function(){var S={"id":"chart-second-wave","h":300,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"vline","x":30.0,"c":"a","dash":true},{"t":"txt","x":30.0,"y":22,"s":"idealized threshold: above 30","n":"idealized: 30","al":"left","bl":"top","dx":4,"dy":4,"c":"a"},{"t":"line","pts":[[30.0,0.0],[31.0,0.0],[32.0,0.0],[33.0,0.3333333333333333],[34.0,1.3333333333333333],[35.0,1.6666666666666667],[36.0,2.6666666666666665],[37.0,6.333333333333333],[38.0,10.0],[39.0,13.333333333333334],[40.0,18.666666666666668]],"c":"b","w":2,"mk":3},{"t":"line","pts":[[30.0,0.0],[31.0,0.6666666666666666],[32.0,0.6666666666666666],[33.0,1.3333333333333333],[34.0,2.0],[35.0,3.0],[36.0,5.333333333333333],[37.0,7.333333333333333],[38.0,10.666666666666666],[39.0,14.0],[40.0,17.333333333333332]],"c":"c","w":2,"mk":3,"dash":true},{"t":"txt","x":31,"y":10,"s":"one queue, wait limit","n":"one queue","al":"left","bl":"bottom","c":"b","b":true},{"t":"txt","x":31,"y":8.5,"s":"fair queuing (dashed)","n":"fair (dashed)","al":"left","bl":"bottom","c":"c"}],"X":{"lo":29.5,"hi":40.5,"ticks":[[30,"30"],[32,"32"],[34,"34"],[36,"36"],[38,"38"],[40,"40"]],"title":"List cost, seat-seconds","ntitle":"List cost"},"Y":{"lo":0,"hi":22,"ticks":[[0,"0"],[5,"5"],[10,"10"],[15,"15"],[20,"20"]],"title":"re-watches answered 410, mean of three runs","ntitle":"410s (mean)"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
function draw(){var W=cv.clientWidth,H=S.h;var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.clearRect(0,0,W,H);
var dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
var P=dark?{ink:'#ddd',sub:'#aaa',grid:'#444',a:'#ef9a9a',b:'#8ab4f8',c:'#81c784',d:'#ffcc80',e:'#ce93d8',g:'#bbb'}:{ink:'#333',sub:'#555',grid:'#d6d6d6',a:'#b71c1c',b:'#1565c0',c:'#2e7d32',d:'#e65100',e:'#6a1b9a',g:'#777'};
if(dark){ctx.fillStyle='#1e1e1e';ctx.fillRect(0,0,W,H);}
var nar=W<560,fs=nar?9:11,L=nar?S.ml[0]:S.ml[1],R=nar?S.mr[0]:S.mr[1],T=S.mt,B=S.mb,pw=W-L-R,ph=H-T-B;
function sc(a,v){return a.log?(Math.log(v)-Math.log(a.lo))/(Math.log(a.hi)-Math.log(a.lo)):(v-a.lo)/(a.hi-a.lo);}
function X(v){return L+pw*sc(S.X,v);}function Y(v,k){return T+ph*(1-sc(k==='R'?S.R:S.Y,v));}
function tx(s,x,y,al,bl,col,bold){ctx.font=(bold?'bold ':'')+fs+'px sans-serif';ctx.textAlign=al||'left';ctx.textBaseline=bl||'middle';ctx.fillStyle=P[col]||P.ink;ctx.fillText(s,Math.round(x),Math.round(y));}
ctx.lineWidth=1;S.Y.ticks.forEach(function(t){var y=Math.round(Y(t[0],'L'))+0.5;ctx.strokeStyle=P.grid;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(L+pw,y);ctx.stroke();tx(t[1],L-5,y,'right','middle',S.Y.col||'sub');});
if(S.R){S.R.ticks.forEach(function(t){tx(t[1],L+pw+5,Y(t[0],'R'),'left','middle',S.R.col||'sub');});}
var xt=nar&&S.X.nticks?S.X.nticks:S.X.ticks;xt.forEach(function(t,i){var al=(sc(S.X,t[0])<0.01)?'left':(sc(S.X,t[0])>0.99?'right':'center');tx(t[1],X(t[0]),T+ph+6,al,'top','sub');});
ctx.strokeStyle=P.sub;ctx.beginPath();ctx.moveTo(L,T+ph+0.5);ctx.lineTo(L+pw,T+ph+0.5);ctx.stroke();
tx(nar&&S.Y.ntitle?S.Y.ntitle:S.Y.title,L,4,'left','top',S.Y.col||'ink');if(S.R){tx(nar&&S.R.ntitle?S.R.ntitle:S.R.title,L+pw,4,'right','top',S.R.col||'ink');}
tx(nar&&S.X.ntitle?S.X.ntitle:S.X.title,L+pw,H-2,'right','bottom','ink');
S.els.forEach(function(e){var k=e.ax||'L',c=P[e.c]||P.ink;ctx.setLineDash(e.dash?[5,4]:[]);ctx.globalAlpha=1;
if(e.t==='hband'){ctx.globalAlpha=('al' in e)?e.al:0.12;ctx.fillStyle=c;var y0=Y(e.y0,k),y1=Y(e.y1,k);ctx.fillRect(L,Math.min(y0,y1),pw,Math.abs(y1-y0));}
else if(e.t==='rect'){ctx.globalAlpha=('al' in e)?e.al:1;ctx.fillStyle=c;var rx0=X(e.x0),rx1=X(e.x1),ry0=Y(e.y0,k),ry1=Y(e.y1,k);ctx.fillRect(Math.min(rx0,rx1),Math.min(ry0,ry1),Math.abs(rx1-rx0),Math.abs(ry1-ry0));}
else if(e.t==='vline'){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(X(e.x))+0.5,T);ctx.lineTo(Math.round(X(e.x))+0.5,T+ph);ctx.stroke();}
else if(e.t==='hline'){ctx.strokeStyle=c;ctx.lineWidth=e.w||1;ctx.beginPath();ctx.moveTo(L,Math.round(Y(e.y,k))+0.5);ctx.lineTo(L+pw,Math.round(Y(e.y,k))+0.5);ctx.stroke();}
else if(e.t==='band'){ctx.globalAlpha=('al' in e)?e.al:0.18;ctx.fillStyle=c;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[2],k)):ctx.moveTo(X(p[0]),Y(p[2],k));});for(var i=e.pts.length-1;i>=0;i--){ctx.lineTo(X(e.pts[i][0]),Y(e.pts[i][1],k));}ctx.closePath();ctx.fill();if(e.edge){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;[1,2].forEach(function(j){ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[j],k)):ctx.moveTo(X(p[0]),Y(p[j],k));});ctx.stroke();});}}
else if(e.t==='line'){ctx.strokeStyle=c;ctx.lineWidth=e.w||2;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[1],k)):ctx.moveTo(X(p[0]),Y(p[1],k));});ctx.stroke();ctx.setLineDash([]);if(e.mk){e.pts.forEach(function(p){ctx.beginPath();ctx.arc(X(p[0]),Y(p[1],k),e.mk,0,6.2832);if(e.open){ctx.fillStyle=dark?'#1e1e1e':'#fff';ctx.fill();ctx.lineWidth=1.5;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}});}}
else if(e.t==='pt'){ctx.setLineDash([]);ctx.beginPath();ctx.arc(X(e.x),Y(e.y,k),e.r||4,0,6.2832);if(e.open){ctx.strokeStyle=c;ctx.lineWidth=1.8;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}}
else if(e.t==='txt'){var s=nar&&('n' in e)?e.n:e.s;if(s){tx(s,X(e.x)+(e.dx||0),Y(e.y,k)+(e.dy||0),e.al,e.bl,e.c,e.b);}}
ctx.setLineDash([]);ctx.globalAlpha=1;});}
draw();window.addEventListener('resize',draw);var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
</div>

{{ layer(n=2, type="Fit", id="second-wave-survives") }}The second wave hardly moves, and the reason is that during the forced backlog the server is saturated whatever its queue does. The forced lists hold {% katex() %}B{% end %} seconds of work, and capacity drains them at the same rate in any order. A re-watch that resumes during that time finds the queue at its limit on nearly every attempt. Its delay runs until the saturation ends, as it did in the idealized queue. The one difference is when it gets in. With the wait limit a re-watch is admitted once the work ahead of it is under {% katex() %}T_q{% end %}, not once the queue is empty, which moves the condition to roughly {% katex() %}B > T_{\min} + T_h + T_q{% end %}. In the specimen that is a backlog of 615 seconds, a list cost of about 31, where the first 410s appeared.

### The Storm

{{ layer(n=3, type="Estimate", id="limited-storm") }}The storm is another matter. Here, as throughout this post, a storm is sustained when it is still running in the eighth hour after the trigger, the window the runs cover. A sudden trigger sustains it from a list cost of 113, and every trigger the model ran sustains it from 114, against 90 in the idealized queue. This post calls 113 the onset and 114 the cost from which a storm follows whatever the trigger. In it the server runs 3,156 lists an hour, all its capacity. At 112 the trigger produces 14,146 re-watches answered 410 over eight hours and still dies out; at 114, with 23,656, it does not.

<div style="margin:1.5em 0;">
<canvas id="chart-storm" role="img" aria-label="Lists completed in the eighth hour after a trigger forcing all 2000 informers to list, against list cost. Idealized queue: 30: 0, 31: 0, 35: 0, 40: 0, 50: 0, 70: 0, 90: 3998, 100: 3597, 110: 3271, 112: 3213, 114: 3156, 116: 3102, 120: 2999, 150: 2399, 200: 1800. With the wait limit and the Reflector backoff: 30: 0, 31: 0, 35: 0, 40: 0, 50: 0, 70: 0, 90: 0, 100: 0, 110: 0, 112: 0, 114: 3156, 116: 3101, 120: 2998, 150: 2399, 200: 1800. A saturated storm is impossible below a cost of 37.5." style="width:100%;height:330px;display:block;"></canvas>
<figcaption>Past a threshold cost, the storm keeps itself going. Lists completed in the eighth hour after a trigger, against the cost of one list. A storm that holds spends all capacity on lists, the gray band both storms sit on. The idealized queue storms from a cost of 90, the real server, with its wait limit and the client's backoff, from 114 after any trigger (113 after a sudden one), and each line breaks where the count jumps. Below 37.5 no order of service can sustain a storm.</figcaption>
<script>
(function(){var S={"id":"chart-storm","h":330,"ml":[46,54],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"band","pts":[[90,3910.0,4090.0],[100,3510.0,3690.0],[110,3182.7272727272725,3362.7272727272725],[120,2910.0,3090.0],[135,2576.6666666666665,2756.6666666666665],[150,2310.0,2490.0],[175,1967.1428571428573,2147.1428571428573],[200,1710.0,1890.0]],"c":"g","al":0.28},{"t":"txt","x":200,"y":1800,"s":"gray band: all capacity on lists","n":"all capacity","al":"right","bl":"top","dx":-4,"dy":12,"c":"g"},{"t":"vline","x":37.5,"c":"g","dash":true},{"t":"txt","x":37.5,"y":4500,"s":"necessary: 37.5","n":"37.5","al":"left","bl":"top","dx":4,"dy":4,"c":"g"},{"t":"line","pts":[[30.0,0.0],[31.0,0.0],[35.0,0.0],[40.0,0.0],[50.0,0.0],[70.0,0.0]],"c":"a","w":2,"mk":3},{"t":"line","pts":[[90.0,3998.0],[100.0,3597.0],[110.0,3271.0],[112.0,3213.0],[114.0,3156.0],[116.0,3102.0],[120.0,2999.0],[150.0,2399.0],[200.0,1800.0]],"c":"a","w":2,"mk":3},{"t":"line","pts":[[30.0,0.0],[31.0,0.0],[35.0,0.0],[40.0,0.0],[50.0,0.0],[70.0,0.0],[90.0,0.0],[100.0,0.0],[110.0,0.0],[112.0,0.0]],"c":"b","w":2,"mk":3},{"t":"line","pts":[[114.0,3156.0],[116.0,3101.0],[120.0,2998.0],[150.0,2399.0],[200.0,1800.0]],"c":"b","w":2,"mk":3},{"t":"txt","x":90.0,"y":3998.0,"s":"idealized: 90","n":"90","al":"right","bl":"bottom","dx":-6,"dy":-4,"c":"a","b":true},{"t":"txt","x":114.0,"y":0,"s":"server: 114","n":"114","al":"left","bl":"bottom","dx":4,"dy":-6,"c":"b","b":true}],"X":{"lo":25,"hi":210,"log":true,"ticks":[[30,"30"],[50,"50"],[90,"90"],[114,"114"],[200,"200"]],"title":"List cost, seat-seconds, log scale","ntitle":"List cost (log)"},"Y":{"lo":0,"hi":4500,"ticks":[[0,"0"],[1000,"1000"],[2000,"2000"],[3000,"3000"],[4000,"4000"]],"title":"Lists in hour 8 after the trigger","ntitle":"Lists, hour 8"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
function draw(){var W=cv.clientWidth,H=S.h;var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.clearRect(0,0,W,H);
var dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
var P=dark?{ink:'#ddd',sub:'#aaa',grid:'#444',a:'#ef9a9a',b:'#8ab4f8',c:'#81c784',d:'#ffcc80',e:'#ce93d8',g:'#bbb'}:{ink:'#333',sub:'#555',grid:'#d6d6d6',a:'#b71c1c',b:'#1565c0',c:'#2e7d32',d:'#e65100',e:'#6a1b9a',g:'#777'};
if(dark){ctx.fillStyle='#1e1e1e';ctx.fillRect(0,0,W,H);}
var nar=W<560,fs=nar?9:11,L=nar?S.ml[0]:S.ml[1],R=nar?S.mr[0]:S.mr[1],T=S.mt,B=S.mb,pw=W-L-R,ph=H-T-B;
function sc(a,v){return a.log?(Math.log(v)-Math.log(a.lo))/(Math.log(a.hi)-Math.log(a.lo)):(v-a.lo)/(a.hi-a.lo);}
function X(v){return L+pw*sc(S.X,v);}function Y(v,k){return T+ph*(1-sc(k==='R'?S.R:S.Y,v));}
function tx(s,x,y,al,bl,col,bold){ctx.font=(bold?'bold ':'')+fs+'px sans-serif';ctx.textAlign=al||'left';ctx.textBaseline=bl||'middle';ctx.fillStyle=P[col]||P.ink;ctx.fillText(s,Math.round(x),Math.round(y));}
ctx.lineWidth=1;S.Y.ticks.forEach(function(t){var y=Math.round(Y(t[0],'L'))+0.5;ctx.strokeStyle=P.grid;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(L+pw,y);ctx.stroke();tx(t[1],L-5,y,'right','middle',S.Y.col||'sub');});
if(S.R){S.R.ticks.forEach(function(t){tx(t[1],L+pw+5,Y(t[0],'R'),'left','middle',S.R.col||'sub');});}
var xt=nar&&S.X.nticks?S.X.nticks:S.X.ticks;xt.forEach(function(t,i){var al=(sc(S.X,t[0])<0.01)?'left':(sc(S.X,t[0])>0.99?'right':'center');tx(t[1],X(t[0]),T+ph+6,al,'top','sub');});
ctx.strokeStyle=P.sub;ctx.beginPath();ctx.moveTo(L,T+ph+0.5);ctx.lineTo(L+pw,T+ph+0.5);ctx.stroke();
tx(nar&&S.Y.ntitle?S.Y.ntitle:S.Y.title,L,4,'left','top',S.Y.col||'ink');if(S.R){tx(nar&&S.R.ntitle?S.R.ntitle:S.R.title,L+pw,4,'right','top',S.R.col||'ink');}
tx(nar&&S.X.ntitle?S.X.ntitle:S.X.title,L+pw,H-2,'right','bottom','ink');
S.els.forEach(function(e){var k=e.ax||'L',c=P[e.c]||P.ink;ctx.setLineDash(e.dash?[5,4]:[]);ctx.globalAlpha=1;
if(e.t==='hband'){ctx.globalAlpha=('al' in e)?e.al:0.12;ctx.fillStyle=c;var y0=Y(e.y0,k),y1=Y(e.y1,k);ctx.fillRect(L,Math.min(y0,y1),pw,Math.abs(y1-y0));}
else if(e.t==='rect'){ctx.globalAlpha=('al' in e)?e.al:1;ctx.fillStyle=c;var rx0=X(e.x0),rx1=X(e.x1),ry0=Y(e.y0,k),ry1=Y(e.y1,k);ctx.fillRect(Math.min(rx0,rx1),Math.min(ry0,ry1),Math.abs(rx1-rx0),Math.abs(ry1-ry0));}
else if(e.t==='vline'){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(X(e.x))+0.5,T);ctx.lineTo(Math.round(X(e.x))+0.5,T+ph);ctx.stroke();}
else if(e.t==='hline'){ctx.strokeStyle=c;ctx.lineWidth=e.w||1;ctx.beginPath();ctx.moveTo(L,Math.round(Y(e.y,k))+0.5);ctx.lineTo(L+pw,Math.round(Y(e.y,k))+0.5);ctx.stroke();}
else if(e.t==='band'){ctx.globalAlpha=('al' in e)?e.al:0.18;ctx.fillStyle=c;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[2],k)):ctx.moveTo(X(p[0]),Y(p[2],k));});for(var i=e.pts.length-1;i>=0;i--){ctx.lineTo(X(e.pts[i][0]),Y(e.pts[i][1],k));}ctx.closePath();ctx.fill();if(e.edge){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;[1,2].forEach(function(j){ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[j],k)):ctx.moveTo(X(p[0]),Y(p[j],k));});ctx.stroke();});}}
else if(e.t==='line'){ctx.strokeStyle=c;ctx.lineWidth=e.w||2;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[1],k)):ctx.moveTo(X(p[0]),Y(p[1],k));});ctx.stroke();ctx.setLineDash([]);if(e.mk){e.pts.forEach(function(p){ctx.beginPath();ctx.arc(X(p[0]),Y(p[1],k),e.mk,0,6.2832);if(e.open){ctx.fillStyle=dark?'#1e1e1e':'#fff';ctx.fill();ctx.lineWidth=1.5;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}});}}
else if(e.t==='pt'){ctx.setLineDash([]);ctx.beginPath();ctx.arc(X(e.x),Y(e.y,k),e.r||4,0,6.2832);if(e.open){ctx.strokeStyle=c;ctx.lineWidth=1.8;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}}
else if(e.t==='txt'){var s=nar&&('n' in e)?e.n:e.s;if(s){tx(s,X(e.x)+(e.dx||0),Y(e.y,k)+(e.dy||0),e.al,e.bl,e.c,e.b);}}
ctx.setLineDash([]);ctx.globalAlpha=1;});}
draw();window.addEventListener('resize',draw);var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
</div>

{{ layer(n=3, type="Estimate", id="trigger-independent") }}The wait limit also changes what decides the storm.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="trigger-independent-full") }}In the idealized queue, a trigger spread over 1,800 seconds recovers at list costs of 90 and 100, where a sudden one does not. With the wait limit no trigger sustains a storm up to 112, and from 114 every trigger does, sudden or spread over half an hour, in every run. At 113, three of the four triggers do. Partial triggers show the same shift. At a list cost of 120 the idealized queue locks into a storm when 30% of informers are forced to list, and the server with its wait limit needs 50%. At 150 the idealized queue needs 25% and the server 30%.

</details>

{{ layer(n=2, type="Fit", id="storm-needs-more") }}The storm moves much further, because sustaining it asks more of the wait limit than starting it does. In the idealized queue a failed cycle charges every informer two waits of the same length, and the length is set by the backlog. With the wait limit a re-watch fails only if it is turned away a dozen times in a row. Each attempt is turned away with some probability {% katex() %}p_r{% end %}, the chance that the queue is at its limit when the attempt arrives. The storm survives only if enough re-watches lose that many draws in a row to keep the queue full.

{{ layer(n=3, type="Estimate", id="sharp-onset") }}The simulation measures {% katex() %}p_r{% end %} directly. Take the hours after the first, in a storm at a list cost of 114. Over them, 94.6% of re-watch attempts and 94.6% of list attempts are rejected: the queue is at its limit, and an arriving request cannot tell what is ahead of it. A run of 11 rejections then has probability 0.54 and a run of 15 probability 0.43. About half of all resumptions end in a 410, and the storm runs 2,957 of them an hour.

{{ layer(n=3, type="Estimate", id="sharp-onset-below") }}At 112 the share of rejected re-watches over the same hours is 83.5%.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="sharp-onset-below-full") }}A run of 11 then has probability 0.14 and a run of 15 has 0.07, and the storm is dying. At 110 the share is 67.4%, and at 100 it is 20.5%.

</details>

{{ layer(n=2, type="Fit", id="two-fixed-points") }}Each side of the threshold reinforces itself. More rejections send more re-watches past the history, more 410s mean more lists, and more lists keep the queue at its limit. Fewer rejections let re-watches through, fewer lists follow, and the queue drains further. The loop has two stable states, a healthy one and the storm, and the list cost decides which of them a full trigger lands in. That is why the onset is a step between 112 and 114 rather than a slope, and why above it the shape of the trigger no longer matters.

{{ layer(n=3, type="Estimate", id="meanfield-fold") }}The two stable states can be read off one equation. Treat every attempt in a saturated storm as rejected with the same probability {% katex() %}p_r{% end %}. A re-watch is answered 410 when it loses a run of {% katex() %}n_f{% end %} rejections, the run a client actually needs at the mean jitter; it is larger than Proposition 20's worst-case {% katex() %}n^\ast{% end %}, so a share {% katex() %}\varphi = p_r^{\,n_f}{% end %} of cycles ends in a list. Across all cycles a re-watch spends {% katex() %}E = \sum_{i \ge 0} p_r^{\,i+1}(T_q + b_i){% end %} trying on average, with {% katex() %}b_i{% end %} the backoff after its {% katex() %}(i+1){% end %}-th rejection in a row, so that {% katex() %}b_0{% end %} is the first step of a backoff that starts fresh. The sum runs until the attempt is served, because the client keeps trying; the run of {% katex() %}n_f{% end %} rejections decides only whether the answer it gets is a 410. A raised backoff is taken up below. In the share {% katex() %}\varphi{% end %} of cycles that outlive the history, the list that follows spends {% katex() %}b_0 + E{% end %} again. The unconditional average is exact for the re-watch, by total expectation. A re-watch that has outlived the history keeps trying until it is served, and only then is answered 410. Its tries therefore follow the same law whichever way the cycle ends. Saturation, by the argument of Proposition 21, then needs

{% katex(block=true) %}
\varphi\,B = \bar{T} + E + \varphi\,(b_0 + E), \qquad \varphi = p_r^{\,n_f}
{% end %}

For each {% katex() %}p_r{% end %} the equation fixes the backlog {% katex() %}B{% end %}, and its least value over {% katex() %}p_r{% end %} is a fold, the point where a stable and an unstable fixed point meet and vanish. Below the fold no saturated state exists: it is the saddle-node bifurcation the slowing-down law below points to.

{{ layer(n=3, type="Estimate", id="meanfield-numbers") }}On the Reflector's backoff, starting fresh, a re-watch must lose 12 rejections at the mean jitter.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="meanfield-numbers-full") }}The fold then sits at a backlog of 2,161 seconds, a list cost of 108.1, 4% below the simulated onset of 113. The equation leaves out the queue wait of the attempt that is finally served, which lies between zero and the 15-second wait limit. Counting it for the re-watch and for the list moves the fold to 109.2 at half the limit and 110.4 at all of it, 2% below the onset. The rejection probability at the fold, 0.940, matches the 94.6% the simulation measured inside the storm. Proposition 21 keeps only what every failed cycle must contain, a watch and a re-watch delayed past the history, which is why its bound sits much lower, at 37.5. The fold adds what the wait limit costs: a run of rejections, at a probability the storm itself sets. The equation contains the watch periods, the history, the wait limit and the backoff, and neither the number of informers nor the capacity. So the fold is a backlog, 2,161 seconds for any cluster with these clients and this history, and only its translation into a list cost depends on the cluster's size.

</details>

### How Long the Second Wave Lasts

{{ layer(n=2, type="Fit", id="recovery-is-not-quick") }}Below the storm's threshold the server recovers, and the counts of re-watches answered 410 say how much work the recovery costs. They do not say how long it takes. Near the threshold the answer is the part an operator feels. The server is saturated with lists for as long as the second wave lasts, whether or not it eventually ends.

{{ layer(n=3, type="Estimate", id="wave-durations") }}The model records the time of the last 410 after a sudden trigger. The second wave lasts longer the nearer the list cost is to the onset, from minutes to hours.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="wave-durations-full") }}At a list cost of 40 it comes after 13.3 minutes, at 70 after 30.4, and at 90 after 56.1. At 100 it comes after 84.7 minutes, and the server is still listing in the second hour. At 110 it comes after 187.6 minutes, with the server running 3,265, 3,270 and 3,269 lists in the first three hours, all of its capacity. At 112 it comes after 302.1 minutes: five hours of a storm that ends by itself.

</details>

{{ layer(n=1, type="Bound", id="bottleneck") }}The way the duration grows has a known form. Near a saddle-node bifurcation, a stable state is about to appear or vanish, and a system passing through that region passes slowly. The time it spends there grows as the inverse square root of its distance from the bifurcation{{ cite(ref="4", title="Strogatz, S.H. (2015) -- Nonlinear Dynamics and Chaos, 2nd ed., Westview Press") }}.

{{ layer(n=3, type="Estimate", id="bottleneck-check") }}The model follows that law near the threshold.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="bottleneck-check-full") }}Multiply the minutes until the last 410 by the square root of the distance from the onset of 113. The product is 269 at a list cost of 90, 306 at 100, 325 at 110 and 302 at 112. Further from the threshold the law no longer applies, and the product falls, to 114 at a list cost of 40. These are four runs of one seed each, and their products lie within about a tenth of their mean: consistent with the law, not a fit of it.

</details>

{{ layer(n=2, type="Fit", id="slowing-down-reading") }}For an operator this changes what "below the threshold" buys. A cluster at 97 percent of the onset cost recovers from a full trigger, and spends three hours at full list capacity doing it. Every other request on the level waits behind the lists. At 88 percent the wave lasts about an hour and a half. The safety margin that keeps a cluster out of the storm also has to keep its recovery short. By the square-root law, the last tenth of the margin costs most of the time.

### How Long a Storm Lasts

{{ layer(n=2, type="Fit", id="metastable") }}Two stable states with a sharp boundary between them is the picture an eight-hour run gives. A longer run shows that near the boundary the storm is stable only for a while. Every hour, the rejections that sustain it are drawn afresh. A run of hours in which slightly more re-watches get through drains the queue enough for the healthy state to take over. Close to the onset that happens sooner or later. Further from it, it stops happening on any time scale that matters.

{{ layer(n=3, type="Estimate", id="storm-lifetimes") }}The model runs a sudden trigger for 72 hours, ten times at each list cost near the onset.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="storm-lifetimes-full") }}At a list cost of 113, eight of the ten storms are still running in the eighth hour. All ten end within 72 hours, in the 7th to the 23rd hour. At 114 every storm is still running in the eighth hour; six end, in the 11th to the 56th hour, and four are still running at the 72nd. At 115 none of the ten ends within 72 hours.

</details>

{{ layer(n=2, type="Fit", id="lifetime-reading") }}Two seat-seconds of list cost move the storm's typical life from about half a day to beyond three days. That steepness is the signature of a metastable storm: it sustains itself, and leaving it needs an unlikely run of luck, and every step away from the boundary makes the run much less likely. For an operator it means two things. Just above the threshold a storm can end by itself, after hours of lost capacity, and the end proves nothing about whether the next one will. A little further above, waiting is not a plan: the storm outlasts any reasonable wait, and only a change to the parameters ends it.

### Memory the Queue Does Not Show

{{ layer(n=1, type="Bound", id="backoff-is-memory") }}The storm's rejections carry the memory of Definition 5. The Reflector's backoff doubles with each rejection and resets only after two minutes. How many more rejections a re-watch can take before its version expires therefore depends on how often its client was turned away recently. Proposition 20 counted it: a backoff held at its cap would need only 4 consecutive rejections. One that starts a run at its cap and is reset two minutes later can reach a 410 after 8, and a fresh one after 11. The queue's length, which every dashboard shows, does not carry that history.

{{ layer(n=3, type="Estimate", id="backoff-memory-numbers") }}Near the onset chance decides more than memory does. Run the same sudden trigger at a list cost of 113 two hundred times, with different seeds, and 77.5% of the runs still storm in the eighth hour. At 112 the share is 0.5%, and at 114 every run storms. Starting every client's backoff at its cap changes no share measurably: 77.5% at 113 again, and 1.5% at 112. Two clusters with the same queue, the same trigger and the same settings can still end differently there. What separates them is the draw of two thousand watch periods and backoff jitters, which no metric of the queue records.

{{ layer(n=3, type="Estimate", id="memory-moves-the-fold") }}The same equation shows what that memory would do if it lasted. A client whose run starts with its backoff at the cap can reach a 410 after 8 rejections, where a fresh one needs at least 11, and with that shorter run the fold drops to a list cost of 98.9. The threshold is a function of the backoff state the runs start in, which is this seam's history statistic.

{{ layer(n=3, type="Estimate", id="memory-is-short") }}It does not last. The Reflector resets its delay two minutes after the last reset, and a watch cycle runs 450 seconds on average. By the time the next run begins, the raised state is gone, and the model confirms it. Take a storm entered at a list cost of 116 and lowered after an hour to 100, 106, 110 or 111. It ends in all four seeds, as a sudden trigger at those costs does. At 112 one of the four keeps going, against 0.5% of sudden triggers there, a trace of hysteresis within the noise of four seeds; at 113 three of the four entered from above keep going, and all four triggered there do. Beyond that trace the onset has no hysteresis worth the name, no gap between the cost at which a rising load starts a storm and the cost at which a falling one lets it end. The mean-field equation has two stable states between its fold and the onset, which would give a narrow window of it; in the simulation the window does not appear, because the memory that would hold a cluster on the storm's side is erased first. 

{{ layer(n=1, type="Bound", id="p-check") }}A model in the P language, a language of communicating state machines{{ cite(ref="5", title="Desai, A., Gupta, V., Jackson, E., Qadeer, S., Rajamani, S. & Zufferey, D. (2013) -- P: Safe Asynchronous Event-Driven Programming, PLDI 2013") }}, checks the run directly. It keeps the Reflector's documented backoff, the wait limit and the history. It replaces the server with a choice of how many times in a row it turns the client away, which covers any server. Over 20,000 schedules from each starting state, no re-watch was answered 410 after fewer than 11 rejections from a fresh backoff or 8 from a raised one. The checker found a 410 at exactly 11 and at exactly 8. The largest jitter at every rejection is not the fastest way to a 410: a shorter delay early postpones the two-minute reset and lets the capped delays run longer. A search over a fine grid of jitter values gives the same 11 and 8, so exploring only the two extremes loses nothing.

### Informers of Different Sizes

{{ layer(n=2, type="Fit", id="mixed-question") }}The specimen gives every informer the same collection. A real cluster does not: each kubelet lists the pods of its own node, and a controller lists all of them. Fair queuing charges a flow for the work it receives. It is natural to expect it to protect the small listers from the large ones, and the threshold to blur when the two share a level.

{{ layer(n=3, type="Estimate", id="mixed-numbers") }}The model mixes 1,900 small informers with 100 large ones and keeps the total forced work equal to the specimen's.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="mixed-numbers-full") }}The onset can then be read as the uniform list cost of the same work. With each large list 20 times a small one, the storm starts at 113 with one queue and at 112 with fair queuing, against 113 for identical informers. Small and large informers lose alike: 11.87 and 11.82 re-watches answered 410 each with one queue, 11.88 and 12.12 with fair queuing. With each large list 100 times a small one the onset moves to 116 with one queue and to 123 with fair queuing, and the two groups still lose alike.

</details>

{{ layer(n=2, type="Fit", id="mixed-reading") }}With one request served at a time, the total work decides, and the split of it barely matters, up to a point the numbers locate. At a ratio of 20 one large list holds the whole level for 11.6 seconds, less than the 15-second wait limit. At a ratio of 100 it holds it for 19.5 or more, longer than the limit. Only then does the mix move the threshold, because a request queued behind one large list is turned away by the wait limit alone, whatever else is waiting. The server does not let one list hold the whole level, and on its seats large lists raise the threshold sooner, as [On the Seats the Server Runs](#on-the-seats-the-server-runs) below shows. Fair queuing does not separate small listers from large ones. The rejections that drive the storm come from the queue's length, which every flow sees, and not from any flow's own share.

## Each Contract as a Property

{{ layer(n=2, type="Fit", id="formal-side") }}[Delay Is the Shared State](#delay-is-the-shared-state) tested each safeguard in a world without the other, which is how each one's contract is checked. The contracts are properties of runs, and formal methods sort such properties into two kinds. The kind decides which of them a storm can break.

{{ layer(n=1, type="Bound", id="safety-liveness") }}Alpern and Schneider showed that every property of a system's runs is the intersection of a safety property and a liveness property{{ cite(ref="6", title="Alpern, B. & Schneider, F.B. (1985) -- Defining liveness, Information Processing Letters 21(4)") }}. A safety property says that something bad never happens, and a finite run can violate it. A liveness property says that something good eventually happens, and no finite run can.

<span id="def-12"></span>
<details>
<summary>Definition 12 -- Safeguard Contracts: the overload protection's bounded wait, the re-list rule's consistent cache, and the re-list rule's eventual list</summary>

**Definition 12** (Safeguard Contracts). *The overload protection's contract is the safety property that every admitted request starts within {% katex() %}T_q{% end %} of its arrival. The re-list rule's contract is the safety property that a cache is rebuilt only from a consistent snapshot, never across a gap in the history, together with the liveness property that every informer answered 410 eventually completes a list.*

</details>

{{ layer(n=1, type="Bound", id="contracts-hold") }}Both safety properties of Definition 12 hold in every run of the composite, the storm included, and they hold by construction. The wait limit removes every queued request that would start more than {% katex() %}T_q{% end %} after it arrived, so no admitted request does. The re-list rule answers every expired version with 410 and starts the cache over from a list, or a stream, that begins at a consistent snapshot. No cache is built across a gap. The liveness property has no bound in either rule. A list rejected with 429 is retried after a backoff capped at {% katex() %}2T_b{% end %}, with no limit on the number of attempts. The server admits each attempt by the work ahead of it, with no regard to how often the same client was turned away.

{{ layer(n=3, type="Estimate", id="contracts-check") }}The model shows what that leaves in the storm. At a list cost of 114 no admitted request waits more than 15.000 seconds, as the wait limit guarantees by construction, and every informer completes at least seven lists in eight hours. Higher list costs strain the liveness property that neither rule bounds. At 130, five informers answered 410 more than an hour before the run ends have no list since. At 150 there are twenty, and at 200 sixty-eight, while the server runs 1,800 lists an hour.

{{ layer(n=1, type="Bound", id="tlc-check") }}TLC, the model checker for TLA+, explores every state of a finite specification and returns a counterexample when a property fails{{ cite(ref="7", title="Yu, Y., Manolios, P. & Lamport, L. (1999) -- Model Checking TLA+ Specifications, CHARME 1999, LNCS 1703") }}. On a specification of four informers, one queue and a trigger that forces every informer to list, it confirms both halves of the argument. With the server serving every request at once, or with history long enough that no re-watch expires, the lists stop: the property that the composite eventually calms holds. With the queue and two ticks of history, the specification's unit of time, it fails, on a run of 93 states that cycles through lists forever. A single informer behind the same queue calms, the trigger too small to start the cycle.

{{ layer(n=2, type="Fit", id="formal-composite") }}A verifier that checked both contracts against the storm would pass it. Every request it admitted started in time, and every cache it rebuilt was consistent. What the storm violates is a property neither contract states. The server's capacity should go mostly to work the clients need, rather than to lists they would not need if their watches had resumed. That is a statement about rates over time, and it is the one this post's thresholds are about.

## The Wait Limit Protects in a Band

{{ layer(n=2, type="Fit", id="protection-band") }}The wait limit is a better safeguard than the idealized queue in a precise range. Between list costs of about 90 and 112, the idealized queue locks into a storm after a sudden trigger and the server as implemented recovers. At moderate costs it also needs a larger trigger. Above about 150 the two behave alike. Once the server is saturated with lists, nearly every attempt by a re-watch finds the queue full, the runs of rejections are long, and the storm is the same.

{{ layer(n=2, type="Fit", id="limit-turns-trigger-into-parameter") }}The more interesting change is qualitative. In the idealized queue the storm is a property of the trigger: two outages of the same size can end differently. With the wait limit it is a property of the parameters: below the threshold the cluster recovers from any trigger the model ran, and above it from none. For an operator this is the better kind of failure, because it can be predicted from the cluster's configuration rather than from the shape of an outage. It is also the kind that will happen every time once the cluster has grown past the threshold.

{{ layer(n=2, type="Fit", id="gain-along-the-path") }}The loop has a precise control-theoretic reading. Zames' small-gain theorem certifies a feedback loop as stable when the product of its gains stays below one{{ cite(ref="8", title="Zames, G. (1966) -- On the Input-Output Stability of Time-Varying Nonlinear Feedback Systems, Part I, IEEE Transactions on Automatic Control 11(2)") }}. Read the loop here as delay producing work and work producing delay. At the healthy operating point no re-watch is delayed past the history, and the work does not depend on the delay at all. The local gain is zero, so a check linearized there passes. The small-gain theorem itself is global: it asks for the gain over every input the loop can see. Along the path a trigger takes, the delay crosses {% katex() %}T_h{% end %}, and the work per resumed watch jumps from {% katex() %}\omega_0{% end %} to {% katex() %}\omega_0 + \omega{% end %}, a factor of 2,000 in the specimen. Applied with that gain the theorem refuses to certify the loop, and correctly so. A test evaluated only at the equilibrium cannot see a gain that exists only away from it.

## When Collections Have a Tail

{{ layer(n=2, type="Fit", id="tail-question") }}[Informers of Different Sizes](#informers-of-different-sizes) mixed two sizes. A real cluster holds collections of every size, from the one Secret a kubelet watches to every pod in the cluster. A law with a heavy tail, whose largest values are far larger than its typical ones, is a natural model for sizes that span that range. This section asks what such a tail does to the onset, and the answer has two parts.

<span id="prop-22"></span>
<details>
<summary>Proposition 22 -- Total Work Bounds: a saturated storm needs the summed list work of a full trigger to pass the mean watch plus the history, however the work is split</summary>

**Proposition 22** (Total Work Bounds). *Let informer {% katex() %}i{% end %} list at cost {% katex() %}\omega_i{% end %}, and let every informer's watches last {% katex() %}\bar{T}{% end %} on average, as they do when each draws its timeout from the same range. Whatever the order in which the server serves waiting requests, a steady storm that keeps it saturated with lists needs*

{% katex(block=true) %}
\frac{1}{\kappa} \sum_i \omega_i > \bar{T} + T_h
{% end %}

*however the work is split among the informers, with the re-watches' own work set aside; counting it, the sum gains {% katex() %}B_0{% end %} as in Proposition 21.*

*Proof.* Let a share {% katex() %}\varphi_i{% end %} of informer {% katex() %}i{% end %}'s cycles end in a list. Saturation makes {% katex() %}\sum_i (\varphi_i\,\omega_i + \omega_0)/\mathbb{E}[\text{cycle}_i] = \kappa{% end %}, and as in Proposition 21 a cycle of informer {% katex() %}i{% end %} lasts more than {% katex() %}\bar{T} + \varphi_i T_h{% end %} on average whenever {% katex() %}\varphi_i > 0{% end %}. The term {% katex() %}(\varphi\,\omega_i + \omega_0)/(\bar{T} + \varphi\,T_h){% end %} grows with {% katex() %}\varphi{% end %} exactly when {% katex() %}\omega_i \bar{T} \ge \omega_0 T_h{% end %}, that is when a list outweighs a re-watch by more than {% katex() %}T_h/\bar{T}{% end %}: two thousand times in the specimen, against a ratio of 0.67 at its five minutes of history and 2.2 at the longest a watch cache keeps above, 990 seconds, and is then largest at {% katex() %}\varphi = 1{% end %}, so {% katex() %}\kappa < \sum_i (\omega_i + \omega_0)/(\bar{T} + T_h){% end %}, which is the stated form with {% katex() %}\omega_0 = 0{% end %}. With watch means {% katex() %}\bar{T}_i{% end %} that differ, the same steps give {% katex() %}\sum_i \omega_i/(\bar{T}_i + T_h) > \kappa{% end %}.

</details>

{{ layer(n=3, type="Estimate", id="tail-boundary") }}Served one request at a time, the simulated onset sits at the same backlog whatever the split.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="tail-boundary-full") }}Give 2,000 informers list costs drawn from one Pareto law, forty clusters at each exponent, with a mean that puts the average backlog at the onset of identical informers. At an exponent of 3 the stormy and calm clusters meet between backlogs of 2,245 and 2,264 seconds. At 2 the two sides meet between 2,251 and 2,258, and at 1.5 between 2,236 and 2,255. At 1.2 two clusters stayed calm at 2,477 and 2,593 seconds. Each held one collection whose list costs 52,380 or 86,843 seat-seconds, enough, served one request at a time, to hold the whole level for more than eight minutes. Lists that long would exceed the server's one-minute request timeout, so these clusters describe the model and not a server.

</details>

{{ layer(n=2, type="Fit", id="tail-split") }}The proposition only bounds the onset from below. The simulation says more: in the model that serves one request at a time the total work also decides where the onset sits, and the split matters only once one list holds the level longer than the wait limit, the point [Informers of Different Sizes](#informers-of-different-sizes) located at a ratio of 100. On the server's seats the same holds down to an exponent of 2 and fails below it, as [On the Seats the Server Runs](#on-the-seats-the-server-runs) below shows. The tail decides something else: which clusters cross. A cluster's backlog is a sum of its collections' costs. With a light tail the sum of 2,000 costs stays close to its mean, and every cluster of a given size lands on the same side of the boundary. With a heavy tail the sum is dominated by its largest few terms, and clusters of the same size scatter across it.

{{ layer(n=3, type="Estimate", id="tail-share") }}Take 2,000 clusters at each size, with costs whose mean puts 2,000 informers at the boundary on average. At an exponent of 3 no cluster of 1,800 informers storms, and every cluster of 2,200 does. At 2 the share runs from 1.1% at 1,800 to all of them at 2,200.

{{ layer(n=3, type="Estimate", id="tail-share-heavier") }}At 1.5 it runs from 0.4% at 1,000 to 85.5% at 2,200. At 1.2, 2.2% of clusters of 1,000 informers storm, half the specimen's size, and only 54.8% of clusters of 2,500.

<div style="margin:1.5em 0;">
<canvas id="chart-tail-share" role="img" aria-label="Share of clusters whose full-trigger backlog passes the storm boundary, against the number of informers, for list costs Pareto with exponents 3, 2, 1.5 and 1.2 and a mean that puts 2,000 informers at the boundary on average. Exponent 3: 0 up to 1800, 0.498 at 2000, 1 from 2200. Exponent 2: 0 up to 1500, 0.011 at 1800, 0.451 at 2000, 1 from 2200. Exponent 1.5: 0.004 at 1000, 0.029 at 1500, 0.110 at 1800, 0.335 at 2000, 0.855 at 2200, 1 from 2500. Exponent 1.2: 0.022 at 1000, 0.065 at 1500, 0.120 at 1800, 0.177 at 2000, 0.278 at 2200, 0.548 at 2500, 0.976 at 3000." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>A heavy tail scatters clusters across the boundary. Share of clusters that storm after a full trigger, against their number of informers, with list costs drawn from a Pareto law. With a light tail the share is a step at the boundary. With a heavy one a cluster's few largest collections decide: at an exponent of 1.2, 2.2% of half-size clusters storm, and nearly half of those a quarter larger do not. The share counts backlog, as one request served at a time does; on the server's ten-seat lists the boundary holds at the same backlog only down to an exponent of 2.</figcaption>
<script>
(function(){var S={"h":320,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"vline","x":2000,"c":"g"},{"t":"txt","x":2000,"y":1.04,"s":"backlog at the boundary on average","n":"boundary","al":"left","bl":"bottom","dx":4,"c":"g"},{"t":"line","pts":[[1000,0.0],[1500,0.0],[1800,0.0],[2000,0.498],[2200,1.0],[2500,1.0],[3000,1.0]],"c":"g","mk":3},{"t":"line","pts":[[1000,0.0],[1500,0.0],[1800,0.011],[2000,0.451],[2200,1.0],[2500,1.0],[3000,1.0]],"c":"b","mk":3},{"t":"line","pts":[[1000,0.004],[1500,0.029],[1800,0.11],[2000,0.335],[2200,0.855],[2500,1.0],[3000,1.0]],"c":"d","mk":3},{"t":"line","pts":[[1000,0.022],[1500,0.065],[1800,0.12],[2000,0.177],[2200,0.278],[2500,0.548],[3000,0.976]],"c":"a","mk":3},{"t":"txt","x":1000,"y":0.95,"s":"exponent 3, light tail","n":"exponent 3","al":"left","bl":"middle","c":"g","b":false},{"t":"txt","x":1000,"y":0.87,"s":"exponent 2","n":"exponent 2","al":"left","bl":"middle","c":"b","b":false},{"t":"txt","x":1000,"y":0.79,"s":"exponent 1.5","n":"exponent 1.5","al":"left","bl":"middle","c":"d","b":false},{"t":"txt","x":1000,"y":0.71,"s":"exponent 1.2, heavy tail","n":"exponent 1.2","al":"left","bl":"middle","c":"a","b":true},{"t":"txt","x":1000,"y":0.022,"s":"2.2% at half size","n":"","al":"left","bl":"bottom","dx":4,"dy":-6,"c":"a"}],"X":{"lo":900,"hi":3100,"ticks":[[1000,"1000"],[1500,"1500"],[2000,"2000"],[2500,"2500"],[3000,"3000"]],"title":"informers in the cluster","ntitle":"informers"},"Y":{"lo":-0.03,"hi":1.08,"ticks":[[0,"0%"],[0.25,"25%"],[0.5,"50%"],[0.75,"75%"],[1.0,"100%"]],"title":"share of clusters that storm","ntitle":"share storming"},"id":"chart-tail-share"};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
function draw(){var W=cv.clientWidth,H=S.h;var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.clearRect(0,0,W,H);
var dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
var P=dark?{ink:'#ddd',sub:'#aaa',grid:'#444',a:'#ef9a9a',b:'#8ab4f8',c:'#81c784',d:'#ffcc80',e:'#ce93d8',g:'#bbb'}:{ink:'#333',sub:'#555',grid:'#d6d6d6',a:'#b71c1c',b:'#1565c0',c:'#2e7d32',d:'#e65100',e:'#6a1b9a',g:'#777'};
if(dark){ctx.fillStyle='#1e1e1e';ctx.fillRect(0,0,W,H);}
var nar=W<560,fs=nar?9:11,L=nar?S.ml[0]:S.ml[1],R=nar?S.mr[0]:S.mr[1],T=S.mt,B=S.mb,pw=W-L-R,ph=H-T-B;
function sc(a,v){return a.log?(Math.log(v)-Math.log(a.lo))/(Math.log(a.hi)-Math.log(a.lo)):(v-a.lo)/(a.hi-a.lo);}
function X(v){return L+pw*sc(S.X,v);}function Y(v,k){return T+ph*(1-sc(k==='R'?S.R:S.Y,v));}
function tx(s,x,y,al,bl,col,bold){ctx.font=(bold?'bold ':'')+fs+'px sans-serif';ctx.textAlign=al||'left';ctx.textBaseline=bl||'middle';ctx.fillStyle=P[col]||P.ink;ctx.fillText(s,Math.round(x),Math.round(y));}
ctx.lineWidth=1;S.Y.ticks.forEach(function(t){var y=Math.round(Y(t[0],'L'))+0.5;ctx.strokeStyle=P.grid;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(L+pw,y);ctx.stroke();tx(t[1],L-5,y,'right','middle',S.Y.col||'sub');});
if(S.R){S.R.ticks.forEach(function(t){tx(t[1],L+pw+5,Y(t[0],'R'),'left','middle',S.R.col||'sub');});}
var xt=nar&&S.X.nticks?S.X.nticks:S.X.ticks;xt.forEach(function(t,i){var al=(sc(S.X,t[0])<0.01)?'left':(sc(S.X,t[0])>0.99?'right':'center');tx(t[1],X(t[0]),T+ph+6,al,'top','sub');});
ctx.strokeStyle=P.sub;ctx.beginPath();ctx.moveTo(L,T+ph+0.5);ctx.lineTo(L+pw,T+ph+0.5);ctx.stroke();
tx(nar&&S.Y.ntitle?S.Y.ntitle:S.Y.title,L,4,'left','top',S.Y.col||'ink');if(S.R){tx(nar&&S.R.ntitle?S.R.ntitle:S.R.title,L+pw,4,'right','top',S.R.col||'ink');}
tx(nar&&S.X.ntitle?S.X.ntitle:S.X.title,L+pw,H-2,'right','bottom','ink');
S.els.forEach(function(e){var k=e.ax||'L',c=P[e.c]||P.ink;ctx.setLineDash(e.dash?[5,4]:[]);ctx.globalAlpha=1;
if(e.t==='hband'){ctx.globalAlpha=('al' in e)?e.al:0.12;ctx.fillStyle=c;var y0=Y(e.y0,k),y1=Y(e.y1,k);ctx.fillRect(L,Math.min(y0,y1),pw,Math.abs(y1-y0));}
else if(e.t==='rect'){ctx.globalAlpha=('al' in e)?e.al:1;ctx.fillStyle=c;var rx0=X(e.x0),rx1=X(e.x1),ry0=Y(e.y0,k),ry1=Y(e.y1,k);ctx.fillRect(Math.min(rx0,rx1),Math.min(ry0,ry1),Math.abs(rx1-rx0),Math.abs(ry1-ry0));}
else if(e.t==='vline'){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(X(e.x))+0.5,T);ctx.lineTo(Math.round(X(e.x))+0.5,T+ph);ctx.stroke();}
else if(e.t==='hline'){ctx.strokeStyle=c;ctx.lineWidth=e.w||1;ctx.beginPath();ctx.moveTo(L,Math.round(Y(e.y,k))+0.5);ctx.lineTo(L+pw,Math.round(Y(e.y,k))+0.5);ctx.stroke();}
else if(e.t==='band'){ctx.globalAlpha=('al' in e)?e.al:0.18;ctx.fillStyle=c;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[2],k)):ctx.moveTo(X(p[0]),Y(p[2],k));});for(var i=e.pts.length-1;i>=0;i--){ctx.lineTo(X(e.pts[i][0]),Y(e.pts[i][1],k));}ctx.closePath();ctx.fill();if(e.edge){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;[1,2].forEach(function(j){ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[j],k)):ctx.moveTo(X(p[0]),Y(p[j],k));});ctx.stroke();});}}
else if(e.t==='line'){ctx.strokeStyle=c;ctx.lineWidth=e.w||2;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[1],k)):ctx.moveTo(X(p[0]),Y(p[1],k));});ctx.stroke();ctx.setLineDash([]);if(e.mk){e.pts.forEach(function(p){ctx.beginPath();ctx.arc(X(p[0]),Y(p[1],k),e.mk,0,6.2832);if(e.open){ctx.fillStyle=dark?'#1e1e1e':'#fff';ctx.fill();ctx.lineWidth=1.5;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}});}}
else if(e.t==='pt'){ctx.setLineDash([]);ctx.beginPath();ctx.arc(X(e.x),Y(e.y,k),e.r||4,0,6.2832);if(e.open){ctx.strokeStyle=c;ctx.lineWidth=1.8;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}}
else if(e.t==='txt'){var s=nar&&('n' in e)?e.n:e.s;if(s){tx(s,X(e.x)+(e.dx||0),Y(e.y,k)+(e.dy||0),e.al,e.bl,e.c,e.b);}}
ctx.setLineDash([]);ctx.globalAlpha=1;});}
draw();window.addEventListener('resize',draw);var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
</div>

{{ layer(n=2, type="Fit", id="tail-reading") }}With a heavy tail the onset stops being a cluster size and becomes a probability over cluster sizes, set by which collections a cluster happens to hold. A staging cluster of half the size can storm, and a production cluster a quarter larger can stay calm, with the same software and the same settings. The statement that survives is about the sum itself. Compute the backlog from the collections a cluster actually has, and the boundary holds to within about 1% for every tail run down to an exponent of 1.5 one request at a time, and down to 2 on the server's seats. The heaviest draws include lists the server would not finish: ten seats run at most 600 seat-seconds within the default one-minute request timeout, and every cluster drawn holds some past that, about 4 at an exponent of 3 and 31 at 1.5. Those lists would fail and be retried, a load the model leaves out.

> **Physical translation.** A lift rated for a total weight does not care how the weight is split among its passengers: twenty people of average weight and fifteen with a piano reach the limit alike. What the piano changes is the forecast. Knowing how many people will step in tells you the load only when nobody brings a piano.

## On the Seats the Server Runs

{{ layer(n=2, type="Fit", id="seats-question") }}The model so far serves one request at a time at the level's whole rate. The server runs seats instead. A level of 100 seats serves each seat at one seat-second per second, a list from the watch cache holds at most ten of them, and a watch holds one. Each request starts in arrival order once enough seats are free. Both ways of serving spend the same work, so Propositions 19 to 22 hold under either. What differs is how long one request holds the level, and what can run beside it.

{{ layer(n=3, type="Estimate", id="seats-onset") }}On ten seats per list the specimen storms from a list cost of 120, against 113 one request at a time.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="seats-onset-full") }}Over ten seeds, one request at a time storms from 113 in eight and from 114 in two. On ten seats per list it storms from 120 in nine and from 119 in one. Mixed sizes as in [Informers of Different Sizes](#informers-of-different-sizes), on seats, meet the onset between 121 and 123 at a ratio of 20, storming at 121, not at 122, and again from 123, and storm from 128 at a ratio of 100, against 120 for identical informers. With Pareto costs of mean 120, stormy and calm clusters meet between backlogs of 2,380 and 2,413 seconds at an exponent of 3 and between 2,372 and 2,422 at 2, where identical informers storm from 2,380 to 2,400. At 1.5 only four clusters of forty storm, the lowest at 2,547. At 1.2 none does, up to a backlog of 3,935 seconds, in a cluster holding one list of 156,472 seat-seconds. One informer listing 52,380 seat-seconds beside 1,999 that list 110 leaves them calm. One listing 86,843 starts a storm.

</details>

{{ layer(n=2, type="Fit", id="seats-reading") }}The onset moves up by about 6%, from 113 one request at a time to 120 on seats, so the one-at-a-time specimen gives the lower and more cautious reading. The bigger change is what a large list does. On seats it runs ten times longer, at ten seats, and leaves the other ninety to everyone else. A request behind it no longer waits for it to finish, only for seats to free. Larger lists therefore raise the threshold, and below an exponent of 2 a heavy tail needs more total work.

{{ layer(n=2, type="Fit", id="seats-heavy") }}A giant list still matters, through the seats it keeps busy. A list of 86,843 seat-seconds holds ten seats for about two and a half hours. For that time the other informers have ninety seats, and 110 is past nine tenths of the onset of 120. A list of 52,380 holds them for under an hour and a half and leaves the cluster calm. So a heavy collection moves the boundary by the share of the level it occupies and for how long, not by outlasting the history alone.

> **Physical translation.** A shop with ten tills serves one huge order at one till. The order takes all afternoon there, and the queue moves through the other nine. The shop overflows only when that till is gone for long enough that nine tills no longer keep up with the crowd.

## How Much History a Watch Has

{{ layer(n=1, type="Bound", id="documented-history") }}Every threshold in this post is set by the retained history {% katex() %}T_h{% end %}, and the documentation gives it one number. "A given Kubernetes server will only preserve a historical record of changes for a limited time. Clusters using etcd 3 preserve changes in the last 5 minutes by default"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}. The specimen's five minutes is that number. The contract itself promises only a limited time.

{{ layer(n=1, type="Bound", id="the-watch-cache") }}An informer's watch is not served by etcd but by the API server's watch cache. The cache keeps a history of its own and answers a version older than its oldest event with a 410. How much history it keeps is set by a resize rule inside the server, not by the documented five minutes{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. The cache doubles while all its events are newer than a minute and fifteen seconds, the interval at which the server sends bookmarks, empty events that carry a fresh version, plus a margin, and halves once its newest quarter is older than that. The contract leaves the window open, so this rule is what actually sets it.

{{ layer(n=3, type="Estimate", id="cache-window") }}Replaying that rule event by event at a steady event rate gives the history a re-watch through the cache has. From one event every two seconds to a thousand a second, the rule keeps the cache between 75 seconds and 300, because it grows until its oldest event is 75 seconds old and halves once its newest quarter is. Five minutes is the top of that band, not its middle. Only at the extremes does the cache leave it: at one event every ten seconds it sits at its smallest size and keeps 990.0 seconds, and at five thousand a second it sits at its largest and keeps 20.5.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="cache-window-full") }}At one event every two seconds the cache holds 198.0 seconds and at one a second 99.0. At three a second it holds 133.0, at ten 79.9, at fifty 128.0, at 300 85.3 and at a thousand 102.4.

</details>

{{ layer(n=3, type="Estimate", id="less-history") }}With less history every threshold moves.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="less-history-full") }}At 150 seconds the idealized second wave starts at a list cost of 22.50, and a storm under any order of service needs 30.00. A 410 needs only 2 consecutive rejections, against 4 with five minutes, and a sudden trigger sustains a storm from a list cost of 79. At 75 seconds the numbers are 18.75, 26.25, a single rejection, and 66. The specimen's list cost of 100 sits above both. With five minutes of history it ends in a second wave; with two and a half minutes the server is still running 3,598 lists in the eighth hour.

</details>

{{ layer(n=2, type="Fit", id="history-is-a-rate") }}The history a watch has is therefore set by how fast its collection changes, through a rule that no documentation states. A collection that changes once a second keeps a third of the five minutes, and so does one that changes a thousand times faster. The band of protection the wait limit gives, between list costs of about 90 and 112, belongs to the documented five minutes. On a cluster whose watch cache keeps a minute and a half, the same server and the same informers start a storm where this post's specimen recovers.

{{ layer(n=1, type="Bound", id="bookmarks") }}The version a re-watch resumes from must be fresh as well, and bookmarks are what keep it fresh. A bookmark tells the client that every change up to a version has been sent, so it can resume from there, and they exist "To mitigate the impact of short history window". The contract does not promise them: a client "shouldn't assume bookmarks are returned at any specific interval"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}. The implementation sends one roughly every minute and another just before a watch times out{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}.

{{ layer(n=2, type="Fit", id="what-the-model-assumed") }}This post's model takes the resumed version to be as fresh as the watch's end, which is what the implementation's last bookmark provides for a watch that ends at its timeout. The contract's worst case is a version as old as the last event the watch delivered, and for a quiet collection that may already be older than the history. A version that is {% katex() %}A{% end %} seconds old at the watch's end leaves {% katex() %}T_h - A{% end %} seconds for the delay, so every condition in this post holds with {% katex() %}T_h - A{% end %} in place of {% katex() %}T_h{% end %}.

> **Physical translation.** The deli says its tickets are good for five minutes. Behind the counter it keeps a box of the most recent stubs, and a ticket is honored only if its stub is still in the box. On a slow afternoon the box holds the last five minutes; on a busy one the clerk empties it more often, and the oldest stub is a minute and a half old. A customer who left with a ticket printed some time before they stepped out has even less margin. The sign on the door has not changed.

## What Bookmarks Hold Up

{{ layer(n=1, type="Bound", id="bookmark-motivation") }}Bookmarks were added to Kubernetes to fix a cost that this post's model has so far assumed away. Their design proposal records what scalability tests showed: "restarting watches may cause significant load on kube-apiserver when watcher is observing a small percentage of changes (due to field or label selector)". In extreme cases, "reestablishing such watcher may even lead to falling out of history window", and the error that follows "requires full relist for that watcher"{{ cite(ref="9", title="The Kubernetes Authors (2019, 2020, 2024) -- Kubernetes enhancement proposals KEP-956, KEP-1904 and KEP-4568") }}. A watch with a narrow selector receives few events. The version it would resume from is the version of the last event it saw, which can be old even when the watch itself is not.

{{ layer(n=1, type="Bound", id="no-bookmark-probability") }}Without bookmarks the arithmetic is exact. Let the events that match a watch's selector arrive at random at rate {% katex() %}\lambda{% end %}, and let every watch last at least the history {% katex() %}T_h{% end %}, as the specimen's five to ten minutes do. A re-watch then resumes from a version older than the history exactly when no matching event arrived in its last {% katex() %}T_h{% end %} seconds, which happens with probability {% katex() %}e^{-\lambda T_h}{% end %}. Each such re-watch is answered 410 and lists, with no trigger and no queue at all.

{{ layer(n=2, type="Fit", id="steady-load") }}Each watch ends after a mean watch period {% katex() %}\bar{T}{% end %} on average, so the lists this adds keep a share of the server busy equal to the forced backlog {% katex() %}B{% end %} times {% katex() %}e^{-\lambda T_h}{% end %}, over {% katex() %}\bar{T}{% end %}. The server is overloaded by the steady state alone when {% katex() %}B\,e^{-\lambda T_h} > \bar{T}{% end %}. That is when the backlog a full trigger would build, discounted by the share of watches that saw nothing in the history, exceeds one watch period.

{{ layer(n=3, type="Estimate", id="bookmark-numbers") }}With the specimen's backlog of 2,000 seconds and mean watch of 450, the condition holds for any selector that sees fewer than 17.9 matching events an hour.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="bookmark-numbers-full") }}At one event an hour, 0.920 of re-watches are answered 410 and the steady load is 4.09 times capacity; at 12 an hour, 0.368 and 1.64 times; at 30 an hour, 0.082 and 0.37. The model's simulation of the watches gives the same shares to within 0.005. With 150 seconds of history, half the documented five minutes, the critical rate doubles, to 35.8 events an hour.

</details>

{{ layer(n=2, type="Fit", id="load-bearing") }}Bookmarks are therefore load-bearing, not an optimization. They hold the resume version of a quiet watch within a minute of the present, and the condition above never arises. The contract does not promise them: a client "shouldn't assume bookmarks are returned at any specific interval, nor can clients assume that the API server will send any `BOOKMARK` event even when requested"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}. A server that sends none, which the contract permits, turns every narrow selector on a large collection into a steady stream of lists. A cluster with enough of them storms without any trigger. The specimen's numbers stand in for any collection here: the condition is the same with a smaller backlog, at a correspondingly lower rate of events.

{{ layer(n=1, type="Bound", id="kubelet-object-watches") }}The quietest watches in a cluster are the kubelets' own. By default a kubelet watches each Secret and ConfigMap its pods mount, one watch per object selected by the object's name, and stops watching once the object is marked immutable{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}.

{{ layer(n=2, type="Fit", id="kubelet-object-reading") }}Each of those watches sees the changes of one object, so its rate of matching events is as close to zero as a watch gets. Without bookmarks nearly every one of its re-watches would be answered 410. They are numerous, one per node for every mutable object its pods mount, and each of their lists is cheap: one object, charged a single seat. That makes them the plainest case of bookmarks deciding how often a watch lists, though their lists are too cheap to start a storm, and the plainest case of a cheap fix. A Secret or ConfigMap marked immutable takes its watch out of the cluster altogether, and the backlog with it.

## When a List Comes in Pages

{{ layer(n=2, type="Fit", id="pages-lead") }}On the default path a list is one request, streamed from the watch cache. On the fallback path a list comes in pages, and a list that outlives its history comes back as one unpaginated request for the whole collection. That is the largest request an informer can make, and it arrives when the server can least afford it. It matters only where the server or its clients do not stream lists.

<details>
<summary>The section in full</summary>

{{ layer(n=2, type="Fit", id="lists-are-one-request") }}This post has treated a list as one request with one cost. On the default path, a stream from the watch cache, that is what it is. The fallback path can turn a list into many requests, each of which waits in the same queue, and the client library decides when.

{{ layer(n=1, type="Bound", id="reflector-no-pages") }}When the Reflector falls back to the list path after a watch expires, it lists again at the last version it saw, and it turns paging off on purpose. An unpaged list is served from the watch cache, so a crowd of clients relisting at once does not reach etcd{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. That fallback list is still one request, served from the cache, at the cost the model assumes.

{{ layer(n=1, type="Bound", id="when-pages") }}Two paths within the fallback bring pages back. If the version the Reflector lists at is itself gone, it lists at the most recent version instead, in pages of 500 objects. Before Kubernetes 1.34 those pages always skipped the cache{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. And an operator can switch a resource's watch cache off entirely{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}, which sends every list of that resource to storage.

{{ layer(n=1, type="Bound", id="snapshots") }}Since 1.34 the server keeps snapshots of its cache and serves the pages of a list from them when it can. It falls back to storage once etcd has compacted, discarding old versions, past a snapshot or the cache holds only events older than 75 seconds{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}. A list of the current state is served from the cache too. The pages of a list now mostly come from memory, while the compaction that ends a page's continuation still comes every five minutes by default.

{{ layer(n=1, type="Bound", id="snapshot-price") }}The estimator that prices those pages has not followed. It assumes that every request carrying a continue token, and every list at an exact version, is a read from storage{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. A page is therefore charged as if it reached etcd. It costs one seat per 100,000 bytes of the objects it asks for, with no cap at a megabyte, up to its level's maximum. A page of 500 objects averaging 2.4 kilobytes or more is charged the full twelve seats the level "system" allows. That is more than the ten the full list from the cache is charged.

{{ layer(n=1, type="Bound", id="pages-kep") }}The design proposal for resilient watch-cache initialization describes what happens when a list does reach storage, as it does while a cache is still being built. A list of the kind informers send is served from the cache when it can be. When it reaches storage instead, "the LIMIT parameter is honored, so for large collections we end-up paging the response (which for large collections and limit=500 of reflector/informer frameworks can result in hundreds of consecutive requests for next pages)"{{ cite(ref="9", title="The Kubernetes Authors (2019, 2020, 2024) -- Kubernetes enhancement proposals KEP-956, KEP-1904 and KEP-4568") }}.

{{ layer(n=1, type="Bound", id="continuation-expires") }}Every page after the first carries a continue token, and the token expires with the history: a token whose version is gone is answered 410 Gone{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}. The pager answers that, on the second page or later, by falling back to a full list, every object of the collection in one response{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}.

{{ layer(n=3, type="Estimate", id="pages-numbers") }}In a saturated queue each page is a separate request, and the best it can do is to be admitted after waiting the full 15-second wait limit. With five minutes of history the list then has room for 20 pages before its first page's version may be gone, which is 10,000 objects at 500 a page. A collection larger than that cannot finish its pages within the history even in the best case. The many pages that are rejected and retried in a storm leave it far less room.

{{ layer(n=2, type="Fit", id="pages-amplify") }}A list that runs out of history comes back as one unpaginated request for the whole collection. On a current server with a recent etcd that request is served from the cache. It is the largest the informer can make, and it arrives at the moment the server is least able to afford it. Pagination exists to keep a large list from holding the server for long. In a storm it turns into a timer that, when it expires, asks for exactly the request it was meant to prevent. The clusters that meet this are the ones whose server or clients do not stream lists. Among them it is those with a resource whose watch cache was switched off, or a large collection whose informers have fallen behind the cache. On a current server the pages themselves are the costlier part in seats, priced as storage reads while memory serves them. On the default path, a stream, the list is never paginated, and this section does not change the model's numbers.

</details>

## What a Restart Resets

{{ layer(n=1, type="Bound", id="restart-history") }}This post opened with a control plane coming back after an outage, and a restart is a full trigger. A restarted server builds each watch cache by listing from storage, and its history then begins at that list. Until the cache drops its first event, the oldest version it can serve is the one right after the list. A watch asking for anything older is answered "too old resource version", the 410 of this post{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. A re-watch from before the restart asks for exactly that.

{{ layer(n=1, type="Bound", id="restart-kep") }}Building a cache has its own cost, which the design proposal for resilient initialization measured. A watch that arrives while its cache is built hangs, for large collections for "tens of seconds or even above a minute", holding seats all the while. A few tens of such watches "can effectively completely starve a given PriorityLevel"{{ cite(ref="9", title="The Kubernetes Authors (2019, 2020, 2024) -- Kubernetes enhancement proposals KEP-956, KEP-1904 and KEP-4568") }}. The remedy keeps a restarted server unready until its built-in caches exist, and rejects requests that reach a cache still being built with 429. Its readiness hook has been generally available since Kubernetes 1.37{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. The API concepts page now says that during initialization only paginated, unfiltered lists go to etcd, while the rest are rejected{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}.

{{ layer(n=2, type="Fit", id="restart-reading") }}Read together, the two make a restart a trigger with a precise edge. Every informer that resumes against a restarted server, with a version from before the restart, is answered 410 and lists. The server is not ready until its history has started over. Restarting every server at once, as a control plane does after an outage, or the only server of a control plane that has one, forces every informer in the cluster. A rolling restart behind a load balancer that respects readiness is gentler. An informer cut off by one server's restart can resume against a peer whose cache is warm and still holds its version. Since Kubernetes 1.24 a server shutting down gracefully sends its watchers a bookmark at a fresh version, with the stated goal to "avoid tons of relists during kube-apiservers rolling upgrades"{{ cite(ref="9", title="The Kubernetes Authors (2019, 2020, 2024) -- Kubernetes enhancement proposals KEP-956, KEP-1904 and KEP-4568") }}. A server that crashes sends none, and a control plane restarted whole after an outage has no warm peer, so the full trigger this post opened with stands.

{{ layer(n=2, type="Fit", id="restart-rejections") }}The proposal's second remedy changes the shape of the trigger rather than its size. An informer rejected while a cache is still being built backs off and returns. Its returns spread over the backoff's growing intervals, at most seven attempts in the first minute from a fresh start. The restarted server answers each of them 410 once it is ready, as it would have answered them anyway. The trigger therefore arrives spread over a minute or more instead of at once. [The Composite with the Wait Limit](#the-composite-with-the-wait-limit) found that with the server's wait limit the storm no longer depends on the trigger's shape. So the remedy protects the server's queues during initialization and leaves this post's thresholds where they were.

### One Server of Several

{{ layer(n=3, type="Estimate", id="restart-shares") }}A control plane with several servers restarts them one at a time, and the model can follow that. A smaller forced share needs dearer lists, while its own backlog at the onset stays close to the 750 seconds Proposition 21 needs.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="restart-shares-full") }}A restart forces the informers that resume against the restarted server, so the question is what share of the cluster a restart forces and how the shares add up. One sudden wave forcing a third of the informers sustains a storm from a list cost of 132 in some runs and 142 in all four, against 114 for every informer. Half of them storm from 114 to 116, like the whole cluster. Smaller shares need dearer lists: a quarter from 165 to 175, a sixth from 230 to 255, a ninth from 305 to 350. Measured by the forced share's own backlog, the onsets for a third of the informers or fewer lie between 678 and 947 seconds. That is close to the 750 that Proposition 21 needs from the whole cluster. A partial trigger seems to storm once its own backlog nears the mean watch plus the history, and the storm then draws in the informers it did not force.

</details>

{{ layer(n=3, type="Estimate", id="rolling-restart") }}A rolling restart of three servers, with every informer of each resuming against it, is three waves of a third. With the waves one, five or ten minutes apart, the storm starts at a list cost of 114, the cost for a restart of every server at once. With half an hour between them it starts at 130 to 134, a little below a single third's onset. Each wave arrives while the last one's second wave is still running.

{{ layer(n=2, type="Fit", id="rolling-reading") }}A rolling restart therefore protects the cluster only when two things hold. The informers cut by each restart have to resume against peers whose caches still hold their versions, which a load balancer that respects readiness arranges. And the restarts have to be spaced by more than the second wave lasts, which near the onset is hours, as [How Long the Second Wave Lasts](#how-long-the-second-wave-lasts) found. A routine upgrade that restarts the servers a few minutes apart, with informers that reconnect to the server they used before, is a full trigger for this post's purposes.

## When the Network Is Not Bounded

{{ layer(n=2, type="Fit", id="network-assumption") }}The formal side of this post, like most verification, assumes a network whose delays are bounded and known. What rests on it is that a watch resumes without a list: one that reconnects within the history does. The assumption is the one the network breaks most often.

{{ layer(n=1, type="Bound", id="partition-evidence") }}Alquraan and three coauthors studied network-partitioning failures in cloud systems. They summarized the field data that motivated them: "network-partitioning faults occur as frequently as once a week and take from tens of minutes to hours to repair"{{ cite(ref="10", title="Alquraan, A., Takruri, H., Alfatafta, M. & Al-Kiswany, S. (2018) -- An Analysis of Network-Partitioning Failures in Cloud Systems, OSDI 2018") }}. A partition of tens of minutes outlasts five minutes of history several times over, and outlasts the 75 to 300 seconds the watch cache keeps by more.

{{ layer(n=1, type="Bound", id="tlc-network") }}TLC makes the dependence exact on the same specification, with the queue removed so that only the network can delay a re-watch. Let a partition cut any watching informer off for up to the history, two ticks. Then no informer is ever answered 410, over all 4,097 states of three informers. Let the partition last one tick longer, and TLC finds a 410 within six states, with no load at all.

{{ layer(n=2, type="Fit", id="partition-is-a-trigger") }}A partition that outlasts the history is therefore a trigger, and its size is the share of informers behind it. When it heals, every informer it cut off resumes with an expired version and lists. [One Server of Several](#one-server-of-several) measured what such shares do. A wave forcing a third of the informers sustains a storm from a list cost of 132 in some runs and 142 in all four, and half of them from 114. A zone cut off for half an hour, a third of a three-zone cluster, is the first of those. The study reports such faults up to weekly across the systems it covers, which makes them a trigger to plan for, not a rarity, though it gives no rate for one cluster.

{{ layer(n=3, type="Estimate", id="cascade-numbers") }}The storm such a trigger starts does not stay with the informers it forced.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="cascade-numbers-full") }}Take a wave that forces each informer with probability one third, which drew 684 of 2,000, at a list cost of 150. In the first hour it answers 692 of their re-watches with 410, and 1,664 of the re-watches of the 1,316 it never touched. By then 1,197 of those had been answered 410 at least once, and by the fourth hour all 1,316 had. Below the onset, at a list cost of 100, the same wave reaches 29 of them, once each, and stops.

</details>

{{ layer(n=2, type="Fit", id="cascade-reading") }}This is how the shared state spreads from the informers cut off to the rest, and the spread has a threshold of its own. The informers a trigger forces start it. Their lists fill the queue, the queue sends the re-watches of informers that were never cut off past the history, and those informers list in turn. Below the onset the spread dies out at a few dozen informers. Above it, it takes the whole cluster within hours, whichever third the network happened to cut off.

> **Physical translation.** The deli's tickets are good for five minutes, and the street outside floods now and then. A customer who steps out and is kept away by the water for ten minutes comes back with an expired ticket, however short the line inside. A flood that cuts off a third of the town sends a third of the customers back at once, each with a full order form.

## Moving the Boundary

<span id="def-13"></span>
<details>
<summary>Definition 13 -- Storm Region: the settings of history, list cost and capacity for which a trigger can lock the server into a saturated storm</summary>

**Definition 13** (Storm Region). *For {% katex() %}N_I{% end %} informers with given watch periods, the storm region is the set of settings {% katex() %}(T_h, \omega, \kappa){% end %} under which some trigger can lead to a storm that keeps the server saturated with lists. Each setting has a price: history costs memory in the store and the watch cache, a cheaper list costs work on the client and the server, and capacity costs servers. The boundary of the region separates it from the settings outside it, and along the boundary one setting trades for another at the rates the conditions of the sections above give.*

</details>

{{ layer(n=1, type="Bound", id="history-is-linear") }}Every condition above is linear in the history: {% katex() %}B > \bar{T} + T_h{% end %}, {% katex() %}B > T_{\min} + T_h{% end %} and {% katex() %}B > \bar{T} + 2T_h{% end %}, with {% katex() %}B = N_I\,\omega/\kappa{% end %}. Each second of history therefore moves the necessary condition of Proposition 21 by one second of backlog, which admits a list {% katex() %}\kappa/N_I{% end %} seat-seconds more expensive. In the idealized queue the second-wave threshold of Proposition 19 moves by the same amount, and its storm condition by twice that.

{{ layer(n=3, type="Estimate", id="history-price") }}In the specimen, {% katex() %}\kappa/N_I = 0.05{% end %} seat-seconds per informer, so a minute more history admits lists 3 seat-seconds more expensive.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="history-price-full") }}Doubling the history to ten minutes moves the necessary list cost of Proposition 21 from 37.5 to 52.5, and the idealized queue's second-wave threshold from 30 to 45. These are closed-form numbers. The threshold the simulation found is not, and it moves further. With 150 and 75 seconds of history the cost at which a sudden trigger sustains a storm falls from 113 to 79 and 66. Each shorter history also shortens the run of rejections a 410 needs.

</details>

{{ layer(n=2, type="Fit", id="the-documented-patch") }}Every condition here is a condition on {% katex() %}N_I\,\omega/\kappa{% end %}. Anything that halves the cost of a list halves the backlog, which is the same as halving the number of informers or doubling the capacity. No mitigation removes the loop: a cluster that grows its number of informers grows its backlog in proportion, and walks back toward the boundary that any mitigation moved it away from.

## What Each Mitigation Moves

{{ layer(n=3, type="Estimate", id="onset-is-a-backlog") }}The model gives the boundary a simple shape. Give the informers' priority level half the server's capacity and the storm starts at a list cost of 56; give it a quarter and it starts at 29, against 113 with all of it. The backlog at each onset is 2,240, 2,320 and 2,260 seconds. Wherever the capacity comes from, the wait-limited storm starts at a forced backlog of a little over 2,200 seconds of work. That is why every mitigation can be priced by what it does to {% katex() %}B = N_I\,\omega/\kappa{% end %}.

{{ layer(n=1, type="Bound", id="streaming-seats") }}Streaming lists were the mitigation the design proposal offered, and they are now the default, so what they cost in seats decides whether the default moved the boundary. The priority-and-fairness documentation says what they cost. A watch "will not hold any seats after this initial phase". Its initial phase is the expensive part. With streaming lists, watch requests "will occupy the same number of seats as a list request for its initial burst of notifications", because the whole collection has to be sent{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}.

{{ layer(n=2, type="Fit", id="streaming-moves-memory") }}In this post's units that is the same {% katex() %}\omega{% end %}. A streaming list holds the same seats as the list it replaces, for as long as the collection takes to send. The backlog a trigger builds is therefore unchanged, and so is the boundary. What streaming lists move is a different boundary, the one the proposal was written about: the server's memory, which "Neither priority and fairness nor Golang garbage collection is able to protect"{{ cite(ref="1", title="The Kubernetes Authors (2022) -- KEP-3157: Allow informers for getting a stream of data instead of chunking") }}. A cluster past this post's boundary still storms with streaming lists. The difference is that its storm spends seats instead of exhausting memory, and a storm that does not crash the server can at least be seen and waited out.

{{ layer(n=1, type="Bound", id="isolation-lends") }}Isolation is the mitigation that the priority-and-fairness design invites. It gives the informers' lists a priority level of their own, so that a storm among them cannot take the seats other traffic needs. The levels' limits are not fixed. They "are periodically adjusted, allowing under-utilized priority levels to temporarily lend concurrency to heavily-utilized levels"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}.

{{ layer(n=2, type="Fit", id="isolation-price") }}Isolation protects everything except the informers, and compared with informers that may use the whole server it makes their storm easier to start. A level holding a quarter of the server's seats storms from a list cost of 29 rather than 113. The same forced backlog now drains through a quarter of the capacity. Borrowing narrows the gap only while the other levels are idle, which in a recovery, the moment that triggers a storm, they rarely are. The rest of the cluster keeps working, and the informers that were meant to be protected from it are left inside a storm they would not have had. The default configuration already isolates the kubelets this way. Requests from nodes go to the level "system", which holds 30 of the 245 nominal shares, and their heartbeats to a level of their own{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. In the specimen's terms that level storms from a list cost of 14.

{{ layer(n=2, type="Fit", id="what-moves-the-boundary") }}The mitigations that do move this boundary are the plain ones. Fewer informers per collection lower {% katex() %}N_I{% end %}, which a selector or a shared informer does. Smaller lists lower {% katex() %}\omega{% end %}, which narrower selectors and fewer fields do. More capacity for the level raises {% katex() %}\kappa{% end %}. More history raises the threshold itself, a second of backlog per second of history, as long as the watch cache actually keeps it. Each of them has a price, which is the region of Definition 13, and none of them is the patch the documentation points to.

## A Controller That Splits the Queue

{{ layer(n=2, type="Fit", id="controller-idea") }}The storm lives in the state the two safeguards share, the delay, and the delay is shared because re-watches and lists wait in one queue. A controller that gives lists a queue of their own while a storm lasts removes the sharing. That is the kind of loop the autonomic computing program proposed. Kephart and Chess described systems that manage themselves toward objectives an administrator sets{{ cite(ref="11", title="Kephart, J.O. & Chess, D.M. (2003) -- The Vision of Autonomic Computing, IEEE Computer 36(1)") }}, as [Two Setpoints for One Number](@/blog/2026-11-01/index.md) quoted them. Here the objective is a server that recovers from a trigger.

{{ layer(n=1, type="Bound", id="controller-actuator") }}API Priority and Fairness can express the split. A FlowSchema selects requests by rules whose fields are verbs, API groups, resources and namespaces, and a rule's "verbs is a list of matching verbs and may not be empty"{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. Among the FlowSchemas that match a request, the one chosen has "the numerically lowest (which we take to be logically highest) MatchingPrecedence"{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. Give a FlowSchema that matches list requests from the informers' identities a lower precedence number than the schema that serves them now. Point it at a priority level of its own. Their lists then leave the queue their re-watches wait in.

{{ layer(n=3, type="Estimate", id="controller-numbers") }}The model runs a controller that counts the 410s of the last minute every ten seconds, and splits when they exceed one every ten seconds. Splitting the queue ends storms that otherwise run indefinitely and shortens the recoveries below the onset. It can act only where informers list rather than stream, since a streaming list, the default, is classified like a watch, as the section's last paragraphs show.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="controller-numbers-full") }}Lists then get half the capacity and watches the rest, and the two merge again after half an hour with no 410. At a list cost of 114 the storm that ran indefinitely ends: the last 410 comes after 53.6 minutes, 232 of them in all against 23,656. At 150 the last comes after 91.4 minutes and at 200 after 133.3. Below the onset it shortens the recovery. At 100 the second wave's last 410 comes after 16.4 minutes instead of 84.7, and there are 145 of them instead of 3,078.

</details>

{{ layer(n=2, type="Fit", id="controller-price") }}Its price is the share. While it holds, the lists of a recovery drain through half the capacity, and with a quarter the last 410 at 114 comes after 90.2 minutes, and at 200 after 286.0. A legitimate burst of lists during the hold, a rollout or a rebuilt cache, drains through the same share.

{{ layer(n=3, type="Estimate", id="controller-hunting") }}The controller reads a signal its own action suppresses. Split, the 410s stop; released at once, the queue fills with lists again and they return. With no hold the controller switches 26 times at a list cost of 114 and 48 times at 150, and at 200 it switches 274 times and never ends the storm. The hold, the time the controller keeps the split after the last 410, is its own time scale, the seam of [Headroom Bought by the Round](@/blog/2026-11-08/index.md) inside the cure for this one.

{{ layer(n=3, type="Estimate", id="hold-frontier") }}The hold sets a frontier of its own, between minutes spent split and re-watches answered 410.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="hold-frontier-full") }}At a list cost of 150 a hold of 60 seconds splits the queue for 14.7 minutes and loses 842 re-watches. A hold of ten minutes splits it for 55.5 minutes and loses 687, and a hold of an hour 122.2 and 199. Holds of two and five minutes lie off the frontier: the five-minute hold splits for 55.0 minutes and loses 1,709, more than holding for a minute.

</details>

{{ layer(n=3, type="Estimate", id="hold-frontier-200") }}At 200 the five-minute hold keeps the storm, 10,008 re-watches lost over 215.3 minutes split. Across three runs at 200, every hold from 150 to 300 seconds keeps the storm. Holds of 60 seconds and of 450 or more end it, and the holds between are mixed.

<div style="margin:1.5em 0;">
<canvas id="chart-hold-frontier" role="img" aria-label="Re-watches answered 410 against minutes the controller keeps lists split off, for holds of 0, 60, 120, 300, 600, 1200, 1800 and 3600 seconds. List cost 150: 14.0 min 1164, 14.7 min 842, 22.2 min 967, 55.0 min 1709, 55.5 min 687, 63.5 min 466, 93.2 min 442, 122.2 min 199. List cost 200: 79.0 min 11836 (storm kept), 38.7 min 3574, 85.3 min 6050, 215.3 min 10008 (storm kept), 100.3 min 1885, 105.7 min 1037, 124.5 min 810, 122.3 min 369." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Holding the split longer trades minutes for re-watches. Each point is one hold, the time the controller keeps lists on their own level after the last 410, at list costs of 150 (blue) and 200 (red). The dashed lines join the holds no other hold beats on both counts, the controller's frontier between time spent split and re-watches lost. Holds of a few minutes are dominated, and at 200 a hold of 300 seconds, the length of the history, keeps the storm (open points).</figcaption>
<script>
(function(){var S={"h":320,"ml":[48,56],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"pt","x":14.0,"y":1164,"r":4,"c":"b"},{"t":"pt","x":14.7,"y":842,"r":4,"c":"b"},{"t":"pt","x":22.2,"y":967,"r":4,"c":"b"},{"t":"pt","x":55.0,"y":1709,"r":4,"c":"b"},{"t":"pt","x":55.5,"y":687,"r":4,"c":"b"},{"t":"pt","x":63.5,"y":466,"r":4,"c":"b"},{"t":"pt","x":93.2,"y":442,"r":4,"c":"b"},{"t":"pt","x":122.2,"y":199,"r":4,"c":"b"},{"t":"pt","x":79.0,"y":11836,"r":5,"c":"a","open":true},{"t":"pt","x":38.7,"y":3574,"r":4,"c":"a","open":false},{"t":"pt","x":85.3,"y":6050,"r":4,"c":"a","open":false},{"t":"pt","x":215.3,"y":10008,"r":5,"c":"a","open":true},{"t":"pt","x":100.3,"y":1885,"r":4,"c":"a","open":false},{"t":"pt","x":105.7,"y":1037,"r":4,"c":"a","open":false},{"t":"pt","x":124.5,"y":810,"r":4,"c":"a","open":false},{"t":"pt","x":122.3,"y":369,"r":4,"c":"a","open":false},{"t":"line","pts":[[14.0,1164],[14.7,842],[55.5,687],[63.5,466],[93.2,442],[122.2,199]],"c":"b","w":1,"dash":true},{"t":"line","pts":[[38.7,3574],[100.3,1885],[105.7,1037],[122.3,369]],"c":"a","w":1,"dash":true},{"t":"txt","x":3,"y":12500,"s":"blue: list cost 150","n":"blue: 150","al":"left","bl":"middle","c":"b"},{"t":"txt","x":3,"y":8800,"s":"red: list cost 200","n":"red: 200","al":"left","bl":"middle","c":"a"},{"t":"txt","x":228,"y":300,"s":"dashed: holds nothing beats on both counts","n":"dashed: best holds","al":"right","bl":"middle","c":"sub"},{"t":"txt","x":55.0,"y":1709,"s":"150: hold 300 s, dominated","n":"300 s","al":"left","bl":"top","dx":6,"dy":2,"c":"b"},{"t":"txt","x":215.3,"y":10008,"s":"200: hold 300 s, storm kept","n":"300 s: storm","al":"right","bl":"bottom","dx":-6,"dy":-4,"c":"a","b":true},{"t":"txt","x":79.0,"y":11836,"s":"no hold, storm kept","n":"no hold","al":"left","bl":"middle","dx":8,"c":"a"},{"t":"txt","x":122.3,"y":369,"s":"hold 1 h","n":"1 h","al":"left","bl":"middle","dx":6,"c":"a"}],"X":{"lo":0,"hi":230,"ticks":[[0,"0"],[60,"60"],[120,"120"],[180,"180"]],"title":"minutes the lists stay split off","ntitle":"minutes split"},"Y":{"lo":150,"hi":15000,"log":true,"ticks":[[200,"200"],[1000,"1,000"],[5000,"5,000"]],"title":"re-watches answered 410","ntitle":"410s"},"id":"chart-hold-frontier"};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
function draw(){var W=cv.clientWidth,H=S.h;var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.clearRect(0,0,W,H);
var dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
var P=dark?{ink:'#ddd',sub:'#aaa',grid:'#444',a:'#ef9a9a',b:'#8ab4f8',c:'#81c784',d:'#ffcc80',e:'#ce93d8',g:'#bbb'}:{ink:'#333',sub:'#555',grid:'#d6d6d6',a:'#b71c1c',b:'#1565c0',c:'#2e7d32',d:'#e65100',e:'#6a1b9a',g:'#777'};
if(dark){ctx.fillStyle='#1e1e1e';ctx.fillRect(0,0,W,H);}
var nar=W<560,fs=nar?9:11,L=nar?S.ml[0]:S.ml[1],R=nar?S.mr[0]:S.mr[1],T=S.mt,B=S.mb,pw=W-L-R,ph=H-T-B;
function sc(a,v){return a.log?(Math.log(v)-Math.log(a.lo))/(Math.log(a.hi)-Math.log(a.lo)):(v-a.lo)/(a.hi-a.lo);}
function X(v){return L+pw*sc(S.X,v);}function Y(v,k){return T+ph*(1-sc(k==='R'?S.R:S.Y,v));}
function tx(s,x,y,al,bl,col,bold){ctx.font=(bold?'bold ':'')+fs+'px sans-serif';ctx.textAlign=al||'left';ctx.textBaseline=bl||'middle';ctx.fillStyle=P[col]||P.ink;ctx.fillText(s,Math.round(x),Math.round(y));}
ctx.lineWidth=1;S.Y.ticks.forEach(function(t){var y=Math.round(Y(t[0],'L'))+0.5;ctx.strokeStyle=P.grid;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(L+pw,y);ctx.stroke();tx(t[1],L-5,y,'right','middle',S.Y.col||'sub');});
if(S.R){S.R.ticks.forEach(function(t){tx(t[1],L+pw+5,Y(t[0],'R'),'left','middle',S.R.col||'sub');});}
var xt=nar&&S.X.nticks?S.X.nticks:S.X.ticks;xt.forEach(function(t,i){var al=(sc(S.X,t[0])<0.01)?'left':(sc(S.X,t[0])>0.99?'right':'center');tx(t[1],X(t[0]),T+ph+6,al,'top','sub');});
ctx.strokeStyle=P.sub;ctx.beginPath();ctx.moveTo(L,T+ph+0.5);ctx.lineTo(L+pw,T+ph+0.5);ctx.stroke();
tx(nar&&S.Y.ntitle?S.Y.ntitle:S.Y.title,L,4,'left','top',S.Y.col||'ink');if(S.R){tx(nar&&S.R.ntitle?S.R.ntitle:S.R.title,L+pw,4,'right','top',S.R.col||'ink');}
tx(nar&&S.X.ntitle?S.X.ntitle:S.X.title,L+pw,H-2,'right','bottom','ink');
S.els.forEach(function(e){var k=e.ax||'L',c=P[e.c]||P.ink;ctx.setLineDash(e.dash?[5,4]:[]);ctx.globalAlpha=1;
if(e.t==='hband'){ctx.globalAlpha=('al' in e)?e.al:0.12;ctx.fillStyle=c;var y0=Y(e.y0,k),y1=Y(e.y1,k);ctx.fillRect(L,Math.min(y0,y1),pw,Math.abs(y1-y0));}
else if(e.t==='rect'){ctx.globalAlpha=('al' in e)?e.al:1;ctx.fillStyle=c;var rx0=X(e.x0),rx1=X(e.x1),ry0=Y(e.y0,k),ry1=Y(e.y1,k);ctx.fillRect(Math.min(rx0,rx1),Math.min(ry0,ry1),Math.abs(rx1-rx0),Math.abs(ry1-ry0));}
else if(e.t==='vline'){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(X(e.x))+0.5,T);ctx.lineTo(Math.round(X(e.x))+0.5,T+ph);ctx.stroke();}
else if(e.t==='hline'){ctx.strokeStyle=c;ctx.lineWidth=e.w||1;ctx.beginPath();ctx.moveTo(L,Math.round(Y(e.y,k))+0.5);ctx.lineTo(L+pw,Math.round(Y(e.y,k))+0.5);ctx.stroke();}
else if(e.t==='band'){ctx.globalAlpha=('al' in e)?e.al:0.18;ctx.fillStyle=c;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[2],k)):ctx.moveTo(X(p[0]),Y(p[2],k));});for(var i=e.pts.length-1;i>=0;i--){ctx.lineTo(X(e.pts[i][0]),Y(e.pts[i][1],k));}ctx.closePath();ctx.fill();if(e.edge){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;[1,2].forEach(function(j){ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[j],k)):ctx.moveTo(X(p[0]),Y(p[j],k));});ctx.stroke();});}}
else if(e.t==='line'){ctx.strokeStyle=c;ctx.lineWidth=e.w||2;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[1],k)):ctx.moveTo(X(p[0]),Y(p[1],k));});ctx.stroke();ctx.setLineDash([]);if(e.mk){e.pts.forEach(function(p){ctx.beginPath();ctx.arc(X(p[0]),Y(p[1],k),e.mk,0,6.2832);if(e.open){ctx.fillStyle=dark?'#1e1e1e':'#fff';ctx.fill();ctx.lineWidth=1.5;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}});}}
else if(e.t==='pt'){ctx.setLineDash([]);ctx.beginPath();ctx.arc(X(e.x),Y(e.y,k),e.r||4,0,6.2832);if(e.open){ctx.strokeStyle=c;ctx.lineWidth=1.8;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}}
else if(e.t==='txt'){var s=nar&&('n' in e)?e.n:e.s;if(s){tx(s,X(e.x)+(e.dx||0),Y(e.y,k)+(e.dy||0),e.al,e.bl,e.c,e.b);}}
ctx.setLineDash([]);ctx.globalAlpha=1;});}
draw();window.addEventListener('resize',draw);var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
</div>

{{ layer(n=2, type="Fit", id="hold-reading") }}The failing band contains the five minutes of history, and its cause is not derived here. What it shows is enough for the controller's designer. Its own setting has a region that a sweep of its two ends would miss, and the region sits at the time scale of the seam it repairs.

{{ layer(n=1, type="Bound", id="verb-seam") }}On the default path the actuator is missing. A streaming list is a watch request that asks for the initial state. The server classifies a request by its options: a request that sets the watch option is classified as a watch, and only one that does not as a list{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. A FlowSchema rule matches a verb, a group, a resource and a namespace, and nothing else about the request. It cannot tell a resumed watch, 0.05 seat-seconds in the specimen, from a streaming list that costs as much as a list. The estimator that prices the stream sees the difference, and the classifier that routes it does not. The controller of this section can be built today only where informers list rather than stream. On the default path it needs a matching rule on the request for initial events, which API Priority and Fairness does not have.

{{ layer(n=1, type="Bound", id="requisite-variety") }}Its reach has a limit no setting removes. A split moves capacity between two kinds of request and adds none. When the lists a cluster needs exceed the capacity it can give them, the list level stays saturated whatever the controller does. The steady lists of bookmark-free narrow watches in [What Bookmarks Hold Up](#what-bookmarks-hold-up) are such a case. Ashby's law of requisite variety, quoted in [Two Setpoints for One Number](@/blog/2026-11-01/index.md), states the general limit: a regulator can absorb only as much variety in the disturbance as it has responses of its own{{ cite(ref="12", title="Ashby, W.R. (1956) -- An Introduction to Cybernetics, Chapman & Hall") }}. The answer to steady overload is on the demand side, in bookmarks and narrower watches.

{{ layer(n=2, type="Fit", id="controller-is-a-mechanism") }}The controller is a mechanism with the seams this series counts. It reads a signal its action shapes, it runs on a time scale set by its hold, and its actuator, the classifier, does not see the difference the controller acts on. Kephart and Chess named the requirement: knowing how local behavior maps to global behavior is necessary for designing such a system, and not sufficient{{ cite(ref="11", title="Kephart, J.O. & Chess, D.M. (2003) -- The Vision of Autonomic Computing, IEEE Computer 36(1)") }}. Here the mapping runs through one query parameter, the one that asks the server to send a collection's current state as watch events.

## From Seats to Seconds

{{ layer(n=1, type="Bound", id="server-limit") }}The specimen's capacity, 100 seat-seconds a second, is a number for the model. A real server's comes from two flags. "With APF enabled, the concurrency limits defined by these flags are summed and then the sum is divided up among a configurable set of _priority levels_"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}. One flag limits all requests in flight and the other limits mutating ones, 400 and 200 by default, so a server has 600 seats{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}. The server divides them by each level's nominal shares and rounds up. One request may take at most 15% of its level's seats, or the level's seats over its hand size if that is fewer{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}.

{{ layer(n=3, type="Estimate", id="levels-in-seats") }}At the defaults, the level "system", where the kubelets' requests go, has 74 seats and lets one request take 12. The level "workload-low", where requests from ordinary service accounts go, has 245 seats and lets one request take 37. "global-default" has 49 and 8. The 245 shares of all levels, the two mandatory ones included, decide these numbers, so a cluster that adds a level of its own shrinks every other.

{{ layer(n=1, type="Bound", id="estimator-seats") }}A list is charged seats by the size of what it reads. With the size-based estimate on, the estimator charges one seat per 100,000 bytes. For a list served from the watch cache it counts at most 1,000,000 bytes, so such a list takes at most ten seats however large the collection. A list that reaches storage is capped only at 100 seats or at the level's limit, whichever is lower. For a list from the cache the bytes are those of every stored object of the type, because the estimator does not discount a selector there{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. A kubelet's list of its own node's pods is charged as if it read them all.

{{ layer(n=2, type="Fit", id="seconds-not-seats") }}On the default path, then, a list's cost {% katex() %}\omega{% end %} is ten seats times the seconds the list takes to run, and the seconds carry the collection's size. The conditions of this post become conditions on that time. With {% katex() %}t{% end %} a list's execution time and {% katex() %}CL{% end %} the level's concurrency limit in seats, a full trigger's backlog is {% katex() %}N_I \cdot 10 \cdot t / CL{% end %} for informers on one level, and the execution time at which it reaches a given backlog is that backlog times {% katex() %}CL/(10\,N_I){% end %}. Every server already reports that time for each priority level.

{{ layer(n=3, type="Estimate", id="seconds-numbers") }}With the specimen's watch periods and five minutes of history, Proposition 21 needs a backlog of 750 seconds, and the simulation found the onset near 2,260.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="seconds-numbers-full") }}For the kubelets of a 5,000-node cluster on the level "system", those are reached by lists that run 1.11 and 3.34 seconds; on 15,000 nodes, 0.37 and 1.11 seconds. A DaemonSet whose copy on every node runs an informer over every pod, on "workload-low", reaches them at 3.67 and 11.07 seconds on 5,000 nodes, and at 1.23 and 3.69 seconds on 15,000. The first number of each pair holds for any number of informers, because Proposition 21 does. The second carries the specimen's onset, found with 2,000 informers, and is a guide rather than a bound for clusters of other sizes.

</details>

{{ layer(n=2, type="Fit", id="seconds-reading") }}The kubelets are safer than their seat price suggests. The watch cache indexes pods by node name, so a kubelet's list reads one node's pods even when it is charged for all of them, and it finishes quickly{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. A list holds its seats only while it executes, so a list that finishes quickly gives them back quickly, whatever it was charged. The informer on every pod is the dangerous client. The number of its informers grows with the number of nodes, and the time of each list grows, roughly, with the number of pods. So its backlog grows with the square of the cluster. A cluster that doubles has four times the backlog, so a test run on a cluster half the size sees a quarter of it.

{{ layer(n=4, type="Measured", id="scale-lists") }}The Kubernetes project measures these times itself. Its scalability tests run a load test on 5,000 nodes every few days and publish the latency of every kind of request{{ cite(ref="13", title="The Kubernetes Authors (2026) -- SIG Scalability, ClusterLoader2 load test on 5,000 nodes, public results") }}. In the 31 runs stored, from October and November 2026, the cluster held about 170,000 pods. The median cluster-wide list of pods took from 10 to 60 seconds, and 14.2 in the median run of the main job. Flow control held requests on the ordinary workload levels for under a second at the 99th percentile, so the time is execution, not waiting.

{{ layer(n=4, type="Measured", id="scale-against") }}Every run lies above 3.67 seconds, the list time at which a DaemonSet watching every pod reaches the backlog Proposition 21 needs on a default server. 84% lie above 11.07 seconds, the specimen's onset. The server reports these times from histogram buckets, so 10, 37.5 and 60 are bucket edges, and the test cluster runs with more seats than the default. Neither moves a median of 14 seconds below a threshold of 3.67.

<div style="margin:1.5em 0;">
<canvas id="chart-scale-lists" role="img" aria-label="Seconds per cluster-wide list of pods in 31 runs of the Kubernetes 5,000-node load test, median and 99th percentile, against 3.67 seconds, the list time at which a DaemonSet watching every pod reaches the backlog a storm needs, and 11.07 seconds, the specimen's onset. Medians: 10.00, 10.00, 15.00, 14.17, 16.30, 17.50, 15.83, 16.35, 10.00, 13.75, 10.00, 37.50, 18.55, 37.50, 13.57, 14.26, 37.50, 14.17, 10.00, 60.00, 17.50, 14.17, 14.17, 37.50, 17.85, 23.32, 30.00, 30.00, 12.50, 13.21, 14.53." style="width:100%;height:300px;display:block;"></canvas>
<figcaption>Measured lists already take long enough. Each cluster-wide list of pods in the Kubernetes project's 5,000-node load test, median (blue) and 99th percentile (gray) per run, against the list times at which a DaemonSet watching every pod reaches the backlog a storm needs (3.67 s) and the specimen's onset (11.07 s) on a default server. Every run lies above the first, 84% above the second.</figcaption>
<script>
(function(){var S={"id":"chart-scale-lists","h":300,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"hband","y0":3.67,"y1":11.07,"c":"a","al":0.08},{"t":"hline","y":3.67,"c":"a","w":1},{"t":"hline","y":11.07,"c":"a","w":1},{"t":"txt","x":31,"y":3.67,"s":"3.67 s: the backlog a storm needs","n":"needed","al":"right","bl":"bottom","dy":-4,"c":"a"},{"t":"txt","x":31,"y":11.07,"s":"11.07 s: the specimen's onset","n":"onset","al":"right","bl":"top","dy":4,"c":"a"},{"t":"pt","x":1,"y":14.9,"r":3,"c":"g","open":true},{"t":"pt","x":1,"y":10.0,"r":4,"c":"b"},{"t":"pt","x":2,"y":14.9,"r":3,"c":"g","open":true},{"t":"pt","x":2,"y":10.0,"r":4,"c":"b"},{"t":"pt","x":3,"y":24.84,"r":3,"c":"g","open":true},{"t":"pt","x":3,"y":15.0,"r":4,"c":"b"},{"t":"pt","x":4,"y":29.59,"r":3,"c":"g","open":true},{"t":"pt","x":4,"y":14.17,"r":4,"c":"b"},{"t":"pt","x":5,"y":44.52,"r":3,"c":"g","open":true},{"t":"pt","x":5,"y":16.3,"r":4,"c":"b"},{"t":"pt","x":6,"y":59.72,"r":3,"c":"g","open":true},{"t":"pt","x":6,"y":17.5,"r":4,"c":"b"},{"t":"pt","x":7,"y":51.75,"r":3,"c":"g","open":true},{"t":"pt","x":7,"y":15.83,"r":4,"c":"b"},{"t":"pt","x":8,"y":52.57,"r":3,"c":"g","open":true},{"t":"pt","x":8,"y":16.35,"r":4,"c":"b"},{"t":"pt","x":9,"y":14.9,"r":3,"c":"g","open":true},{"t":"pt","x":9,"y":10.0,"r":4,"c":"b"},{"t":"pt","x":10,"y":44.27,"r":3,"c":"g","open":true},{"t":"pt","x":10,"y":13.75,"r":4,"c":"b"},{"t":"pt","x":11,"y":14.9,"r":3,"c":"g","open":true},{"t":"pt","x":11,"y":10.0,"r":4,"c":"b"},{"t":"pt","x":12,"y":60.0,"r":3,"c":"g","open":true},{"t":"pt","x":12,"y":37.5,"r":4,"c":"b"},{"t":"pt","x":13,"y":52.19,"r":3,"c":"g","open":true},{"t":"pt","x":13,"y":18.55,"r":4,"c":"b"},{"t":"pt","x":14,"y":44.85,"r":3,"c":"g","open":true},{"t":"pt","x":14,"y":37.5,"r":4,"c":"b"},{"t":"pt","x":15,"y":44.27,"r":3,"c":"g","open":true},{"t":"pt","x":15,"y":13.57,"r":4,"c":"b"},{"t":"pt","x":16,"y":29.44,"r":3,"c":"g","open":true},{"t":"pt","x":16,"y":14.26,"r":4,"c":"b"},{"t":"pt","x":17,"y":44.85,"r":3,"c":"g","open":true},{"t":"pt","x":17,"y":37.5,"r":4,"c":"b"},{"t":"pt","x":18,"y":36.35,"r":3,"c":"g","open":true},{"t":"pt","x":18,"y":14.17,"r":4,"c":"b"},{"t":"pt","x":19,"y":19.89,"r":3,"c":"g","open":true},{"t":"pt","x":19,"y":10.0,"r":4,"c":"b"},{"t":"pt","x":20,"y":60.0,"r":3,"c":"g","open":true},{"t":"pt","x":20,"y":60.0,"r":4,"c":"b"},{"t":"pt","x":21,"y":60.0,"r":3,"c":"g","open":true},{"t":"pt","x":21,"y":17.5,"r":4,"c":"b"},{"t":"pt","x":22,"y":29.75,"r":3,"c":"g","open":true},{"t":"pt","x":22,"y":14.17,"r":4,"c":"b"},{"t":"pt","x":23,"y":29.72,"r":3,"c":"g","open":true},{"t":"pt","x":23,"y":14.17,"r":4,"c":"b"},{"t":"pt","x":24,"y":44.85,"r":3,"c":"g","open":true},{"t":"pt","x":24,"y":37.5,"r":4,"c":"b"},{"t":"pt","x":25,"y":50.77,"r":3,"c":"g","open":true},{"t":"pt","x":25,"y":17.85,"r":4,"c":"b"},{"t":"pt","x":26,"y":29.87,"r":3,"c":"g","open":true},{"t":"pt","x":26,"y":23.32,"r":4,"c":"b"},{"t":"pt","x":27,"y":51.13,"r":3,"c":"g","open":true},{"t":"pt","x":27,"y":30.0,"r":4,"c":"b"},{"t":"pt","x":28,"y":59.83,"r":3,"c":"g","open":true},{"t":"pt","x":28,"y":30.0,"r":4,"c":"b"},{"t":"pt","x":29,"y":19.86,"r":3,"c":"g","open":true},{"t":"pt","x":29,"y":12.5,"r":4,"c":"b"},{"t":"pt","x":30,"y":19.77,"r":3,"c":"g","open":true},{"t":"pt","x":30,"y":13.21,"r":4,"c":"b"},{"t":"pt","x":31,"y":19.89,"r":3,"c":"g","open":true},{"t":"pt","x":31,"y":14.53,"r":4,"c":"b"},{"t":"txt","x":31,"y":80,"s":"blue: median list; gray: 99th percentile","n":"blue: median","al":"right","c":"b","b":true}],"X":{"lo":0,"hi":32,"ticks":[[1,"2026-10-17"],[31,"2026-11-29"]],"title":"runs of the 5,000-node test, by start date","ntitle":"runs"},"Y":{"lo":1,"hi":100,"log":true,"ticks":[[1,"1 s"],[3.67,"3.67 s"],[11.07,"11.07 s"],[30,"30 s"],[100,"100 s"]],"title":"seconds per cluster-wide list of pods","ntitle":"s per list"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
function draw(){var W=cv.clientWidth,H=S.h;var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.clearRect(0,0,W,H);
var dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
var P=dark?{ink:'#ddd',sub:'#aaa',grid:'#444',a:'#ef9a9a',b:'#8ab4f8',c:'#81c784',d:'#ffcc80',e:'#ce93d8',g:'#bbb'}:{ink:'#333',sub:'#555',grid:'#d6d6d6',a:'#b71c1c',b:'#1565c0',c:'#2e7d32',d:'#e65100',e:'#6a1b9a',g:'#777'};
if(dark){ctx.fillStyle='#1e1e1e';ctx.fillRect(0,0,W,H);}
var nar=W<560,fs=nar?9:11,L=nar?S.ml[0]:S.ml[1],R=nar?S.mr[0]:S.mr[1],T=S.mt,B=S.mb,pw=W-L-R,ph=H-T-B;
function sc(a,v){return a.log?(Math.log(v)-Math.log(a.lo))/(Math.log(a.hi)-Math.log(a.lo)):(v-a.lo)/(a.hi-a.lo);}
function X(v){return L+pw*sc(S.X,v);}function Y(v,k){return T+ph*(1-sc(k==='R'?S.R:S.Y,v));}
function tx(s,x,y,al,bl,col,bold){ctx.font=(bold?'bold ':'')+fs+'px sans-serif';ctx.textAlign=al||'left';ctx.textBaseline=bl||'middle';ctx.fillStyle=P[col]||P.ink;ctx.fillText(s,Math.round(x),Math.round(y));}
ctx.lineWidth=1;S.Y.ticks.forEach(function(t){var y=Math.round(Y(t[0],'L'))+0.5;ctx.strokeStyle=P.grid;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(L+pw,y);ctx.stroke();tx(t[1],L-5,y,'right','middle',S.Y.col||'sub');});
if(S.R){S.R.ticks.forEach(function(t){tx(t[1],L+pw+5,Y(t[0],'R'),'left','middle',S.R.col||'sub');});}
var xt=nar&&S.X.nticks?S.X.nticks:S.X.ticks;xt.forEach(function(t,i){var al=(sc(S.X,t[0])<0.01)?'left':(sc(S.X,t[0])>0.99?'right':'center');tx(t[1],X(t[0]),T+ph+6,al,'top','sub');});
ctx.strokeStyle=P.sub;ctx.beginPath();ctx.moveTo(L,T+ph+0.5);ctx.lineTo(L+pw,T+ph+0.5);ctx.stroke();
tx(nar&&S.Y.ntitle?S.Y.ntitle:S.Y.title,L,4,'left','top',S.Y.col||'ink');if(S.R){tx(nar&&S.R.ntitle?S.R.ntitle:S.R.title,L+pw,4,'right','top',S.R.col||'ink');}
tx(nar&&S.X.ntitle?S.X.ntitle:S.X.title,L+pw,H-2,'right','bottom','ink');
S.els.forEach(function(e){var k=e.ax||'L',c=P[e.c]||P.ink;ctx.setLineDash(e.dash?[5,4]:[]);ctx.globalAlpha=1;
if(e.t==='hband'){ctx.globalAlpha=('al' in e)?e.al:0.12;ctx.fillStyle=c;var y0=Y(e.y0,k),y1=Y(e.y1,k);ctx.fillRect(L,Math.min(y0,y1),pw,Math.abs(y1-y0));}
else if(e.t==='rect'){ctx.globalAlpha=('al' in e)?e.al:1;ctx.fillStyle=c;var rx0=X(e.x0),rx1=X(e.x1),ry0=Y(e.y0,k),ry1=Y(e.y1,k);ctx.fillRect(Math.min(rx0,rx1),Math.min(ry0,ry1),Math.abs(rx1-rx0),Math.abs(ry1-ry0));}
else if(e.t==='vline'){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(X(e.x))+0.5,T);ctx.lineTo(Math.round(X(e.x))+0.5,T+ph);ctx.stroke();}
else if(e.t==='hline'){ctx.strokeStyle=c;ctx.lineWidth=e.w||1;ctx.beginPath();ctx.moveTo(L,Math.round(Y(e.y,k))+0.5);ctx.lineTo(L+pw,Math.round(Y(e.y,k))+0.5);ctx.stroke();}
else if(e.t==='band'){ctx.globalAlpha=('al' in e)?e.al:0.18;ctx.fillStyle=c;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[2],k)):ctx.moveTo(X(p[0]),Y(p[2],k));});for(var i=e.pts.length-1;i>=0;i--){ctx.lineTo(X(e.pts[i][0]),Y(e.pts[i][1],k));}ctx.closePath();ctx.fill();if(e.edge){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;[1,2].forEach(function(j){ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[j],k)):ctx.moveTo(X(p[0]),Y(p[j],k));});ctx.stroke();});}}
else if(e.t==='line'){ctx.strokeStyle=c;ctx.lineWidth=e.w||2;ctx.beginPath();e.pts.forEach(function(p,i){i?ctx.lineTo(X(p[0]),Y(p[1],k)):ctx.moveTo(X(p[0]),Y(p[1],k));});ctx.stroke();ctx.setLineDash([]);if(e.mk){e.pts.forEach(function(p){ctx.beginPath();ctx.arc(X(p[0]),Y(p[1],k),e.mk,0,6.2832);if(e.open){ctx.fillStyle=dark?'#1e1e1e':'#fff';ctx.fill();ctx.lineWidth=1.5;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}});}}
else if(e.t==='pt'){ctx.setLineDash([]);ctx.beginPath();ctx.arc(X(e.x),Y(e.y,k),e.r||4,0,6.2832);if(e.open){ctx.strokeStyle=c;ctx.lineWidth=1.8;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}}
else if(e.t==='txt'){var s=nar&&('n' in e)?e.n:e.s;if(s){tx(s,X(e.x)+(e.dx||0),Y(e.y,k)+(e.dy||0),e.al,e.bl,e.c,e.b);}}
ctx.setLineDash([]);ctx.globalAlpha=1;});}
draw();window.addEventListener('resize',draw);var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
</div>

{{ layer(n=4, type="Measured", id="census-listers") }}How many informers a cluster carries over its largest collections can be bounded from what it installs. The experiment renders the thousand most starred Helm charts on Artifact Hub at their defaults{{ cite(ref="14", title="The Artifact Hub Authors (2026) -- Artifact Hub, Helm charts ranked by stars") }}. Of the 841 that render, 227 grant 333 workloads the right to list and watch pods, secrets or configmaps in every namespace. 250 of those workloads may list pods, and 35 of them are DaemonSets, which run one copy per node. A cluster that installs the hundred most starred charts carries 33 workloads that may list every pod.

{{ layer(n=2, type="Fit", id="census-listers-reading") }}A right is not an informer, and a controller with the right may list less than it could, so these counts bound the listers from above. The DaemonSets are the part that grows with the cluster. Each copy usually lists only its own node's pods, a small list, but there is one per node. The right overstates the risk for them in particular: RBAC cannot narrow a list to one node's pods, so a DaemonSet that lists only its own node must still hold the right to list every pod. Total work, not the size of any one list, decides the onset.

{{ layer(n=2, type="Fit", id="scale-reading") }}The test does not storm, because nothing in it forces a DaemonSet with one informer per node to list every pod at once. The census of published charts above found 35 DaemonSets with the right to do so, a right RBAC forces even on those that list only their own node. One that uses it, on a cluster of this size, meets the necessary condition of Proposition 21 the first time a trigger forces it to list.

## On a Real API Server

{{ layer(n=4, type="Measured", id="real-storm-setup") }}The storm above comes from a model of flow control and the client's re-list rule, so the experiment also runs the server. It starts the released Kubernetes 1.37.3 API server{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }} with a concurrency limit of six seats. etcd is compacted every 15 seconds, so a watch has 15 to 30 seconds of history. Watch caching is off for the one resource the informers watch, a namespace of 6,000 configmaps, so each watch reads etcd directly. Up to 300 informers, each a service account on the level ordinary workloads get, list the namespace and watch it. Each re-watches when a watch times out after 20 to 40 seconds, and lists again on 410 Gone. A writer moves the resource version five times a second, and a restart of the server drops every watch at once.

{{ layer(n=4, type="Measured", id="real-storm-results") }}The lists keep themselves going once the informers are many enough, and the runs fall into two regimes. Over the last five of ten minutes after the restart, 50 informers list 4 times a minute between them, 0.08 each. From 100 informers on, each lists about once every two minutes or more often: 100 list 51 times, 150 list 94, 200 list 103, and 300 list 220, 0.73 each. The rate per informer does not rise steadily inside the second regime, 0.63 at 150 against 0.51 at 200, because one machine runs the server and every client. Every list after the restart but a few follows a 410. A list that took 0.29 seconds at 50 informers takes 2.35 at 300. With the server's default concurrency limit, the same 300 informers, the same history and the same restart list not once in ten minutes.

{{ layer(n=2, type="Fit", id="real-storm-reading") }}The run shows sustained re-listing on the server's own code, in the two regimes the conditions separate, reached by a different path than the one this post derives. It is not a storm that a trigger starts: above 50 informers the clients already list steadily in the minute before the restart, 59 lists at 100 and 141 at 200. Its 410s come in the middle of a watch, when etcd drops a watch that has fallen behind the compacted history. They are not answers to a re-watch the queue delayed. Most 410s in the run follow no refused request at all, and none follows four or more. The delay that crosses the history is in delivering a watch rather than in starting one, a sibling of Proposition 20's path. The default concurrency limit removes it. The run shows the mechanism and its two regimes on one machine whose processor the server, etcd and every client share. It does not measure the threshold's value at production scale, which [the 5,000-node lists](#from-seats-to-seconds) bound from the other side.

## Reading the Seam in a Cluster

{{ layer(n=1, type="Bound", id="the-metrics") }}The quantities in this post can be read from metrics the server already exports for each priority level{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}:

- its concurrency limit in seats, and the seats it estimated for each request, which give the server's capacity and a list's price;
- how long requests ran and how long they waited in queues, which give a list's execution time and the shared delay;
- the requests it rejected, split into those turned away by a full queue and those still waiting when their time ran out, which are the storm's 429s;
- every request by verb, resource and response code, which counts the lists and the 410s.

{{ layer(n=2, type="Fit", id="reading-the-backlog") }}The backlog of a full trigger then takes three numbers. The cost of one list of a watched collection is roughly its estimated seats times its execution time. The number of informers that would list it after an outage is the number of components that watch it, which for pods includes every kubelet. The capacity is the nominal seat limit of the priority level those informers fall into. Their product and ratio give {% katex() %}B{% end %}, to be compared with the shortest watch period plus the retained history, and with the mean watch period plus the history.

{{ layer(n=2, type="Fit", id="the-signature") }}A storm in progress has a signature that a single overload does not. Long after the trigger has ended, the rate of list requests for the collection stays flat at about the level's capacity divided by the cost of one list. Rejections for queue time-outs stay high for the same level, and the wait-duration histogram sits at the queue's limit. An overload that is recovering shows all three falling. A flat list rate at capacity with no change in the number of informers is the post's prediction for a cluster past its boundary.

{{ layer(n=2, type="Fit", id="reading-the-history") }}The history itself takes one more number, and the watch cache counts it: the "Counter of events received in watch cache broken by resource type"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: API concepts, flow control and the API server, kubernetes.io") }}. Its rate for the watched collection, put through the cache's resize rule, gives the window a re-watch has. A collection receiving between one and a thousand events a second keeps between 79.9 and 133.0 seconds at the six rates the model ran in that range. The thresholds of this post should be computed with that, not with the documented five minutes.

## A Reported Case

{{ layer(n=1, type="Bound", id="openai-cause") }}On 11 December 2024 OpenAI's services were down or degraded for more than four hours, and the company's write-up names a cause in this post's terms. A new telemetry service "unintentionally caused every node in each cluster to execute resource-intensive Kubernetes API operations whose cost scaled with the size of the cluster. With thousands of nodes performing these operations simultaneously, the Kubernetes API servers became overwhelmed, taking down the Kubernetes control plane in most of our large clusters"{{ cite(ref="15", title="OpenAI (2024) -- API, ChatGPT & Sora Facing Issues, incident write-up, 11 December 2024, status.openai.com") }}.

{{ layer(n=2, type="Fit", id="openai-not-relist") }}That was not the storm of this post. Nothing in the write-up says that delayed watches turned into lists, and the overload came from a new client rather than from the re-list rule. It is the same quantity, though. The forced work was a number of clients times the cost of each client's requests over the server's capacity, the backlog {% katex() %}B = N_I\,\omega/\kappa{% end %} of this post. And it had a property the specimen does not. Each node's cost "scaled with the size of the cluster", so both {% katex() %}N_I{% end %} and {% katex() %}\omega{% end %} grew with the number of nodes, and the backlog with its square.

{{ layer(n=1, type="Bound", id="openai-staging") }}The square explains the next sentence of the write-up. "The change was tested in a staging cluster, where no issues were observed. The impact was specific to clusters exceeding a certain size, and our DNS cache on each node delayed visible failures long enough for the rollout to continue"{{ cite(ref="15", title="OpenAI (2024) -- API, ChatGPT & Sora Facing Issues, incident write-up, 11 December 2024, status.openai.com") }}.

{{ layer(n=2, type="Fit", id="square-and-threshold") }}A threshold on a quantity that grows with the square of cluster size is the hardest kind to test for. A staging cluster half the size of production carries a quarter of the backlog. If production sits just past the boundary, staging sits far inside it, and the test passes for the same reason the production cluster fails. This post's thresholds are statements about the whole cluster's backlog, and no test on a smaller cluster with the same server can show where the larger one stands. The arithmetic can, given the client count and the cost per client, and so can a test whose server capacity shrinks with its backlog.

{{ layer(n=1, type="Bound", id="openai-recovery") }}The recovery went through the same three numbers. "Scaling down cluster size: Reduced the aggregate Kubernetes API load." "Blocking network access to Kubernetes admin APIs: Prevented new expensive requests, giving the API servers time to recover." "Scaling up Kubernetes API servers: Increased available resources to handle pending requests, allowing us to apply the fix"{{ cite(ref="15", title="OpenAI (2024) -- API, ChatGPT & Sora Facing Issues, incident write-up, 11 December 2024, status.openai.com") }}. Fewer clients, no new forced work, more capacity: each lowers the backlog, and the write-up's engineers pursued all three because none alone was enough.

{{ layer(n=1, type="Bound", id="openai-repair-path") }}The write-up also records why the fix was slow. To remove the service, the engineers "needed to access the Kubernetes control plane", which they "could not do due to the increased load to the Kubernetes API servers"{{ cite(ref="15", title="OpenAI (2024) -- API, ChatGPT & Sora Facing Issues, incident write-up, 11 December 2024, status.openai.com") }}. The server that was overloaded was also the only way to remove the load. A storm of the kind this post describes has the same property. The requests that would stop it, a change to the informers' configuration or to the server's flags, travel through the queue that the storm is filling.

## Where This Sits Among Known Results

{{ layer(n=2, type="Fit", id="new-and-borrowed") }}All four propositions are new in this setting, and their tools are textbook. Propositions 19, 21 and 22 rest on the conservation of a queue's work. Proposition 20 rests on counting the rejections a capped backoff allows. The fold that follows them is a saddle-node bifurcation{{ cite(ref="4", title="Strogatz, S.H. (2015) -- Nonlinear Dynamics and Chaos, 2nd ed., Westview Press") }}.

## The Same Seam in Another Domain

{{ layer(n=1, type="Bound", id="congestion-collapse") }}The loop was described for networks forty years ago. Nagle's memo on congestion control explained what happens in a loaded network with end-to-end retransmission. As round-trip times rise, packets not yet delivered are sent again, until "Hosts are sending each packet several times, and eventually some copy of each packet arrives at its destination. This is congestion collapse." The end state is the one this post's storm shares: "This condition is stable"{{ cite(ref="16", title="Nagle, J. (1984) -- Congestion Control in IP/TCP Internetworks, RFC 896") }}.

{{ layer(n=2, type="Fit", id="same-structure-network") }}The structure is the same, and so is the irony of fairness. A retransmission timer is a correctness safeguard, as the re-list rule is. Queues in the switches are an overload safeguard, as the server's queues are. A packet delayed past the timer becomes a second copy, as a re-watch delayed past the history becomes a list. And in both cases a fair scheduler keeps the collapsed state going, because it serves the extra copies as faithfully as the originals.

{{ layer(n=1, type="Bound", id="metastable-prior") }}The failure also has a name in distributed systems: metastable failure. [Demand Is Not Debt](@/blog/2026-10-18/index.md) set out the work that named it{{ cite(ref="17", title="Bronson, N., Aghayev, A., Charapko, A. & Zhu, T. (2021) -- Metastable Failures in Distributed Systems, HotOS 2021") }} and measured it{{ cite(ref="18", title="Huang, L., Magnusson, M., Bangalore Muralikrishna, A., Estyak, S., Isaacs, R., Aghayev, A., Zhu, T. & Charapko, A. (2022) -- Metastable Failures in the Wild, OSDI 22") }}: a trigger, a bad state that persists after the trigger is gone, and a sustaining effect, most often a retry policy. The field has since turned to models. Alvaro and five coauthors defined metastability formally in 2025, through continuous-time Markov chains calibrated from data, with algorithms that predict recovery times{{ cite(ref="19", title="Alvaro, P. and five coauthors (2025) -- Formal Analysis of Metastable Failures in Software Systems, arXiv 2510.03551") }}. Farahbakhsh and five coauthors modeled work flowing through queues to predict which systems have metastable states, and saw in it "a connection to dynamical systems". Their follow-up traces metastable failures to "structural destabilizing cycles of interaction among systems components that, in isolation, are stabilizing", which is this series' seam in their vocabulary{{ cite(ref="20", title="Farahbakhsh, A. and coauthors (2025, 2026) -- Modeling Metastability, HotNets 2025; Characterizing Metastable Faults and Failures, arXiv 2606.00942") }}.

{{ layer(n=2, type="Fit", id="what-is-added") }}This post adds to that work rather than discovering it. [Demand Is Not Debt](@/blog/2026-10-18/index.md) treated the retry loop of one mechanism, where the amplification is a property of that mechanism's own retries. The storm here has no retry loop in either safeguard taken alone, as [Delay Is the Shared State](#delay-is-the-shared-state) showed. Its amplification, the ratio {% katex() %}\omega/\omega_0{% end %}, exists only in the composition: the overload protection supplies the delay and the re-list rule supplies the price. What is new is the pair of conditions on that composition. So are the run of rejections the server's own wait limit requires and the band in which that limit protects. Where the 2025 models are general, the fold of this post is specific: a closed-form onset for one sustaining mechanism, a history that expires while requests wait.

## What the Documentation Could Say

{{ layer(n=2, type="Fit", id="what-docs-could-say") }}Each page states its own safeguard correctly. The API concepts page says a watch that comes back too late must list again, and the flow-control page says excess requests wait or are rejected. Neither says that the second causes the first. One sentence on the flow-control page would close the gap. A request delayed by the server can return to its client after the history it depended on has expired. The client's documented response then costs far more than the request it replaces. The flow-control page could also state the wait limit. Today the documentation does not give it, and it is the reason the storm needs the cost it does.

{{ layer(n=2, type="Fit", id="docs-could-say-more") }}Three further sentences would follow from the sections above. The API concepts page could say that bookmarks are what keep narrow watches inside the history, so that a server or a client without them pays for it in lists. The streaming-list documentation could say, next to its memory savings, that a streaming list holds the same seats as the list it replaces, as the priority-and-fairness page already does. And the description of the watch cache could state the history it actually keeps, between 75 seconds and five minutes for most event rates. Readers will otherwise assume the five minutes of etcd.

## The Binding Constraint, in Sequence

[The Constraint Sequence Framework](@/blog/2025-12-27/index.md) orders constraints by which one binds first, so that work goes first to the constraint that limits the system now. A shared state binds after the shared signal and the shared time scale of the previous parts, because it needs an event the other two do not: a trigger that pushes the delay past the history. It is the third seam to check, once per pair of safeguards that share a queue. Compute the backlog a full trigger would build, {% katex() %}N_I\,\omega/\kappa{% end %}. Compare it with the shortest watch plus the history for the second wave, and with the mean watch plus the history for the storm. Within the seam the binding constraint moves with the tail of the cluster's collections. With a light tail it is the backlog against the boundary, a step in cluster size. With a heavy tail it is the largest collections a cluster holds, and the step becomes a probability.

## Falsification Criteria

Each criterion names an observation on a real cluster that would refute this post, with the prediction the model makes for it.

**F23 (each safeguard alone).**
- *Condition:* a trigger that forces every informer to list, on a server with capacity enough that no request waits, or with history long enough that no re-watch expires.
- *Prediction:* each forced informer lists once and no informer lists again.
- *Refuted if:* lists continue after the forced ones have been served, with no request delayed past the history.

**F24 (the second wave).**
- *Condition:* a trigger forcing every informer to list, with a backlog {% katex() %}N_I\,\omega/\kappa{% end %} below and then above the shortest watch period plus the history.
- *Prediction:* re-watches answered 410 appear only above it, give or take a few seat-seconds of list cost.
- *Refuted if:* re-watches are answered 410 in numbers with the backlog well below the shortest watch plus the history and no other cause of delay.

**F25 (rejections, not queues).**
- *Condition:* a server with its default 15-second wait limit, clients using the Reflector, and re-watches answered 410 during an overload.
- *Prediction:* every such re-watch was preceded by at least four consecutive 429 responses to the same client.
- *Refuted if:* re-watches are answered 410 after fewer rejections with no other source of delay.

**F26 (saturation needs a long cycle).**
- *Condition:* a sustained storm of lists that keeps the server saturated.
- *Prediction:* the backlog exceeds the mean watch period plus the history.
- *Refuted if:* such a storm sustains itself with the backlog below that.

**F27 (a sharp onset).**
- *Condition:* clusters or replays that differ only in the cost of one list, each hit by a trigger forcing every informer to list, on a server with its default wait limit.
- *Prediction:* a narrow band of list cost separates recovery from a storm that keeps the server saturated; inside the storm, re-watches and lists are rejected in nearly equal shares. A storm whose list cost is lowered below the band ends there, as a fresh trigger at that cost does.
- *Refuted if:* the rate of lists after the trigger grows gradually with list cost, or re-watches inside a storm are rejected much less often than lists.

**F28 (what a restart resets).**
- *Condition:* an informer watching through one API server, which is then restarted, after which the informer resumes against it with its last version.
- *Prediction:* the re-watch is answered 410 Gone with "too old resource version", and the informer lists.
- *Refuted if:* the restarted server serves the re-watch from the informer's version.

**F29 (from seats to seconds).**
- *Condition:* a list of a collection larger than a megabyte served from the watch cache on a server with the default priority levels and the size-based estimate on.
- *Prediction:* the flow-control metric of estimated seats records ten seats for it, and the same list from storage records more, up to its level's maximum.
- *Refuted if:* a list from the cache is charged more than ten seats, or a narrow list of one node's pods is charged less than a list of all of them.

**F30 (a rolling restart).**
- *Condition:* a control plane of three API servers restarted one at a time a few minutes apart, with informers that resume against the server they used. The forced backlog per third is above the mean watch plus the history.
- *Prediction:* the list rate stays at the level's capacity after the last restart, as after a restart of all three at once.
- *Refuted if:* the cluster recovers from the rolling restart at a list cost where a restart of all three sustains a storm.

**F31 (contracts that hold in a storm).**
- *Condition:* a sustained storm on a test cluster, at a list cost well above the onset.
- *Prediction:* no admitted request waits longer than the queue's wait limit and no informer's cache is rebuilt across a gap. Some informers still go more than an hour between a 410 and their next completed list.
- *Refuted if:* an admitted request waits past the limit, or every informer completes a list within minutes of each 410 throughout a sustained storm.

**F32 (total work decides).**
- *Condition:* runs with the same total list work split differently among informers, none with a list whose run, on the whole level or on the seats it holds, outlasts the history.
- *Prediction:* the onset falls at the same full-trigger backlog, within a few percent, for every split.
- *Refuted if:* two such splits differ in the backlog at onset by more than about 10%.

**F33 (a split that ends a storm).**
- *Condition:* a storm on the list path, then a FlowSchema that routes the informers' list requests to a priority level of their own with half the seats. The schema is removed again half an hour after the last 410.
- *Prediction:* the 410s stop within one to two hours; removed as soon as they stop, the split lets the storm return.
- *Refuted if:* the storm continues with lists routed away from the re-watches, or the immediate removal leaves the server calm at a list cost well above the onset.

**F34 (a partition that outlasts the history).**
- *Condition:* a test cluster with no load beyond its informers, and a network partition that cuts some nodes off from the API servers. It runs once for less than the watch cache's history and once for several times longer.
- *Prediction:* the short partition ends with every cut-off informer resuming its watch, and the long one with each of them answered 410 and listing.
- *Refuted if:* informers cut off for several times the history resume without listing.

**F35 (a storm that spreads).**
- *Condition:* a partial trigger forcing about a third of the informers to list, at a list cost above the onset, with each informer's 410s counted.
- *Prediction:* within hours most informers the trigger never forced are answered 410; below the onset only a few dozen are.
- *Refuted if:* above the onset the 410s stay with the informers the trigger forced.

**F36 (measured list times).**
- *Condition:* cluster-wide lists of pods on a cluster of 5,000 nodes under load, served to a DaemonSet that watches every pod from the level workload-low of a default server.
- *Prediction:* each list runs longer than the 3.67 seconds at which a full trigger reaches the backlog Proposition 21 needs. In the Kubernetes project's own 5,000-node load test all 31 stored runs did, and 84% ran longer than the specimen's onset of 11.07 seconds.
- *Refuted if:* lists of every pod on clusters of this size run in less than 3.67 seconds at the median.

## The Ledger of What Correct Parts Share, Continued

**A shared state**

*Seam:* one delay, which overload protection needs long enough to shed load and the re-list rule needs shorter than the history.

*Belief:* each safeguard is stable alone, so a server with both is stable.

*Mechanism:* overload protection delays requests; a re-watch delayed past the retained history is answered 410 Gone and becomes a list costing thousands of times more; lists lengthen the delay.

*Size:* counted in clients, not contracts. Two contracts make the seam, but its condition is a sum over every informer listing at once, so the failure needs enough informers listing at once. In the specimen one list adds about a second of backlog against five minutes of history, so it takes hundreds of lists for a second wave and thousands for a storm. On the server's seats one giant list counts through the seats it keeps busy: a list of 86,843 seat-seconds lets 1,999 ordinary informers storm, and one of 52,380 does not. A check of one ordinary client against the server passes.

*Law:* Proposition 19: for the idealized queue a second wave if and only if {% katex() %}B > T_{\min} + T_h{% end %} and a storm only if {% katex() %}B > \bar{T} + 2T_h{% end %}. Proposition 20: with a wait limit a 410 needs at least {% katex() %}\lceil (T_h - T_q)/(T_q + 2T_b) \rceil{% end %} consecutive rejections. Proposition 21: under any order of service a saturated storm needs {% katex() %}B > \bar{T} + T_h{% end %}. Each is tagged L1 · Bound. Each safeguard alone lists only what the trigger forced, and a second of history moves the boundary by a second of backlog, read directly from the rules.

*Gap:* both safeguards keep their safety contracts in the storm, by construction, and neither bounds the time from a 410 to the next list. At a list cost of 200, sixty-eight informers go more than an hour without one. Proposition 22: a saturated storm needs the total list work to pass the mean watch plus the history, however it is split. The simulated onset sits at the same backlog for tail exponents from 3 to 1.5 one request at a time, and from 3 to 2 on the server's seats, so with a heavy tail the onset becomes a probability over cluster sizes. On those seats the specimen storms from 120 instead of 113. A mean-field fold of the one-at-a-time model puts the onset at 108.1, 2% to 4% below its simulated 113, and the backoff's memory is reset too fast to give it hysteresis. The bounded network the formal side assumes fails once a partition outlasts the history. The storm a partial trigger starts then cascades to every informer above the onset, and to 29 below it.

*Intervention:* typed claims and fourteen falsification criteria; the binding constraint sequenced as the tail grows. A controller that splits lists from re-watches while 410s persist ends storms from list costs of 114 to 200, and hunts without a hold. On the default path its actuator is missing, because a streaming list carries the verb of a watch. It also cannot add capacity against steady overload, as the law of requisite variety says. Its hold sets a frontier between minutes split and re-watches lost, with a failing band around the history.

*Bill:* in the specimen, a second wave from a list cost of about 31 seat-seconds, a storm from 114 that spends all capacity on lists indefinitely, and a wait limit that protects only between about 90 and 112. With the watch cache's two and a half minutes of history, a storm from 79. Near the onset, storms that end by themselves only after hours, up to 56 hours in the runs; and without bookmarks, narrow watches that list steadily with no trigger at all.

## What This Post Did Not Claim

**Reversal condition.** The advice of this post is to compute the backlog a full trigger would build and to keep it below the mean watch plus the history. It reverses where re-watches are not cheap, as for watches that must resend their initial state. A delayed re-watch then already costs what a list costs, and there is no ratio for the delay to multiply.

### What Is Not Claimed

The thresholds of 31 and 114, the counts of lists and the share of a trigger that locks a cluster into a storm come from a model of one specimen. The conditions of Propositions 19 to 21 do not depend on those numbers. It is not claimed that API Priority and Fairness or the Reflector is badly designed. Each does what it promises, and the wait limit is the reason the specimen's storm needs a list cost of 114 rather than 90. Nor is it claimed that the storm the design proposal describes arose by this path in any particular cluster; the proposal describes the storm and its memory cost, and this post describes one path into it.

Two questions are left open on purpose. The first is how a cluster behaves when some of its lists keep their seats busy for hours, as a tail exponent near 1 produces: [Informers of Different Sizes](#informers-of-different-sizes), [When Collections Have a Tail](#when-collections-have-a-tail) and [On the Seats the Server Runs](#on-the-seats-the-server-runs) sample such clusters but do not map them. The second is how often a storm leaks out near its onset, through dips in the delay that let some clients resume: [How Long a Storm Lasts](#how-long-a-storm-lasts) measures the rate, and nothing here derives it.

### Where Each Claim Holds

The claims of this post leave their conditions in four recurring ways, and each is listed in full in the drawer below with its assumption and failure mode.

**Clients and capacity unlike the model's.** Clients other than the Reflector back off differently, which changes the run of rejections a 410 needs. Borrowing between priority levels raises a level's capacity while the others are idle, and a cluster with its own levels or flags has its own limits.

**How the history is kept.** Bursts of events, a configured watch-cache size or a different fresh duration change the window a re-watch has. Current servers send bookmarks and serve the relist from the cache in one request. The bookmark failure then needs a server that sends none or a client that does not ask, and the pagination failure arises only off the default path.

**What a restart actually forces.** Informers behind a load balancer that respects readiness resume against warm peers and are not forced at all. Restarts spaced by more than the second wave lasts act as separate small triggers.

**Where the onset is approximate.** Rejections that cluster in time lengthen the runs, which is why the fold sits 2% to 4% below the simulated onset. Near the onset a storm is only metastable. The model serves one request at a time; on the server's seats the onset is 119 to 120, and a giant list moves the boundary by the seats it keeps busy. On the default streaming path no FlowSchema separates lists from re-watches, so the splitting controller cannot tell them apart.

<details>
<summary>Every claim, with its assumption and failure mode, in the order the post derives them</summary>

**Claim.** Each safeguard alone lists only what the trigger forced.
- *Assumption:* re-watches are answered 410 only when served after the retained history.
- *Failure mode:* other causes of a 410, such as a watch cache that loses its window, add lists the trigger did not force.

**Claim.** Both safeguards keep their safety contracts in a storm, and neither bounds the time to the next list.
- *Assumption:* the wait limit and the Reflector's capped backoff as Kubernetes 1.37 implements them; a cache rebuilt only from a list or a stream.
- *Failure mode:* the model's informers keep a stale cache while they wait, as client-go's do; a client that served nothing until its list completed would turn the unbounded wait into unavailability, which neither contract mentions.

**Claim.** The idealized queue's thresholds.
- *Assumption:* one first-in-first-out queue with no wait limit, clients that resume from a current version, watch periods uniform between five and ten minutes.
- *Failure mode:* the server has a wait limit and fair queuing, so these are thresholds of an idealization, kept because they can be read without simulation; the second-wave threshold survives them nearly unchanged and the storm threshold does not.

**Claim.** With a wait limit, a 410 needs a run of rejections.
- *Assumption:* the server's wait limit of one fourth of the request deadline, capped at a minute, and the Reflector's backoff, both as Kubernetes 1.37 implements them.
- *Failure mode:* other clients back off differently; the bound changes with their cap, and clients with no backoff would make the runs shorter.

**Claim.** With the wait limit the second wave starts near {% katex() %}B > T_{\min} + T_h + T_q{% end %}.
- *Assumption:* the server stays saturated for as long as the forced lists last, and a re-watch is admitted once the work ahead of it is under the wait limit.
- *Failure mode:* the condition is a reading of the mechanism, not a proposition. The backoff left over from earlier rejections adds a delay the condition ignores, which is why the first 410s appear between 31 and 33 rather than at one cost.

**Claim.** A mean-field fold puts the storm's onset at a list cost of 108.1, and the backoff's memory gives it no hysteresis.
- *Assumption:* every attempt in a saturated storm rejected independently with one probability, mean jitter, and the Reflector's documented backoff with its two-minute reset.
- *Failure mode:* rejections that cluster in time make runs longer than the independent model allows, and the wait of the two attempts that are admitted accounts for at most half the gap; together they are why the fold sits 2% to 4% below the simulated onset.

**Claim.** Near the onset the second wave lasts hours, and its length grows consistently with the inverse square root of the distance from the onset.
- *Assumption:* the specimen's model, a sudden trigger, the onset at 113; the square-root form is the known behavior near a saddle-node bifurcation, checked here, not proved for this system.
- *Failure mode:* the law holds only near the onset, between list costs of about 90 and 112 in the model; durations are single runs and vary with the seed.

**Claim.** The storm sustains itself from a list cost of 114 with the wait limit.
- *Assumption:* 2,000 identical informers, capacity of 100 seat-seconds per second, five minutes of history, a fixed list cost, and a model of fair queuing with one flow per informer.
- *Failure mode:* the number is a property of these trace inputs. List cost grows with the collection, informers differ, and the history is set by the watch cache as well as by the store; the conditions of Propositions 19 to 21 hold for any of them, the threshold does not.

**Claim.** Above the onset the storm sustains itself, metastably near it, and the list cost decides whether a full trigger reaches it.
- *Assumption:* identical informers, so that every arriving request sees the same chance of finding the queue at its limit.
- *Failure mode:* informers of different sizes share that chance evenly in the mixes the model ran, and served one request at a time the threshold moves only when one list holds the level longer than the wait limit, while on ten seats per list larger lists raise it sooner, to 128 at a ratio of 100; different watch periods are not computed. Near the onset the storm is only metastable: at 113 every storm the model ran ended within 23 hours, at 114 six of ten within 56.

**Claim.** The onset is set by total list work, and a heavy tail of collection sizes turns it into a probability over cluster sizes.
- *Assumption:* list costs Pareto and independent across informers; one request served at a time; the boundary at the simulated backlog of about 2,250 seconds.
- *Failure mode:* on the server's seats the same backlog holds only down to an exponent of 2, and below it a heavy tail needs more work: at 1.2 no cluster of forty stormed up to a backlog of 3,935 seconds; every cluster drawn holds lists past 600 seat-seconds, the most ten seats run within the default one-minute request timeout, about 4 per cluster at an exponent of 3 and 31 at 1.5 and 1.2, which the server would time out and the client retry, and the model does not; real collection sizes are bounded and correlated with cluster size, which narrows the spread.

**Claim.** Published charts grant cluster-wide list rights to hundreds of workloads, a tenth of them DaemonSets.
- *Assumption:* the thousand most starred Helm charts on Artifact Hub rendered at their defaults, a workload counted when a ClusterRoleBinding gives its service account list and watch on pods, secrets or configmaps.
- *Failure mode:* a right is not an informer, so the counts bound the listers from above; a DaemonSet usually lists only its own node's pods.

**Claim.** On 5,000 nodes a list of every pod runs longer than the time at which a DaemonSet watching every pod reaches the backlog a storm needs.
- *Assumption:* the latencies of cluster-wide pod lists in the Kubernetes project's 5,000-node load test, whose flow-control waits are small, read against the default server's seats.
- *Failure mode:* the test server has more seats than the default and reports from histogram buckets; a DaemonSet that lists only its own node's pods is served from an index and runs fast.

**Claim.** On the released API server, under a small concurrency limit and a short history, lists keep themselves going after a restart once the informers are many enough, at half a list per informer a minute or more against 0.08 below that, and the default limit removes them.
- *Assumption:* Kubernetes 1.37.3's own API server on one machine, the watch cache off for the watched resource, etcd compacted every 15 seconds, and 50 to 300 informers that list again on 410.
- *Failure mode:* the run's 410s end watches that fell behind rather than answer delayed re-watches, and the machine's processor is shared with every client, so the threshold's value is not measured.

**Claim.** The history a watch through the watch cache has lies between 75 and 300 seconds at a steady event rate.
- *Assumption:* the cache's resize rule as Kubernetes 1.37 implements it, events arriving at a steady rate, the default event-fresh duration.
- *Failure mode:* bursts of events, a configured watch cache size or a different fresh duration change the window; the documented contract promises only "a limited time".

**Claim.** Without bookmarks a re-watch on a quiet selector lists with probability {% katex() %}e^{-\lambda T_h}{% end %}, and enough such informers overload the server with no trigger.
- *Assumption:* matching events arrive at random at a constant rate; every watch lasts at least the history; the steady load ignores queueing, which only adds delay and makes re-watches older.
- *Failure mode:* the current implementation sends bookmarks and the condition does not arise; it describes a server that sends none, which the contract permits, or a client that does not ask for them.

**Claim.** A paginated list in a storm can run out of history and fall back to one full list.
- *Assumption:* the list takes the paginated path, which the Reflector uses only when its version is unavailable or the resource has no watch cache; each page is admitted after the full wait limit; five minutes of history.
- *Failure mode:* on the default path the relist is one unpaginated request from the cache, and this does not arise. Pages rejected and retried leave less room than the bound gives. Since 1.34 a page served from a snapshot outlives its snapshot only by falling back to etcd, whose compaction still sets the bound.

**Claim.** A restart of every API server forces every informer to list.
- *Assumption:* the watch cache's rule that its history begins one version after its initial list, and the post-start hook that keeps a restarted server out of service until its built-in caches are built.
- *Failure mode:* an informer holding a version newer than the restarted cache's first list, which a peer server's bookmark gives it, resumes without a 410; since Kubernetes 1.24 a server shutting down gracefully sends its watchers such a bookmark. A rolling restart behind a load balancer that respects readiness lets informers resume against warm peers.

**Claim.** A rolling restart of three servers spaced up to ten minutes apart storms from the list cost of a full trigger.
- *Assumption:* the informers cut by each restart resume against the restarted server, one third of the cluster per restart; the specimen otherwise.
- *Failure mode:* informers that resume against warm peers are not forced at all, and a load balancer that spreads them leaves each restart a smaller share, whose onset is higher. Restarts spaced by more than the second wave lasts act as separate small triggers.

**Claim.** Streaming lists leave this post's boundary where it is.
- *Assumption:* the documented seat accounting: a streaming list holds the same seats as the list it replaces for its initial burst.
- *Failure mode:* a streaming list that sends faster than a list is served holds its seats for less time; the documentation does not say it does.

**Claim.** The storm starts at a forced backlog of a little over 2,200 seconds, whatever the level's share of capacity.
- *Assumption:* the specimen's model with the level's capacity scaled; no borrowing from other levels.
- *Failure mode:* borrowing raises the level's effective capacity while other levels are idle; the wait limit and backoff are fixed in seconds, so the scaling is close but not exact.

**Claim.** A controller that splits lists from re-watches ends a storm.
- *Assumption:* informers that list rather than stream; a FlowSchema applied within seconds; the model's one queue per level.
- *Failure mode:* on the default streaming path no FlowSchema can separate the two; borrowing between levels returns idle seats to the list level and narrows the split; a hold too short lets the storm return.

**Claim.** On the default path a list's cost is ten seats times its execution time, and the thresholds of this post become thresholds on that time.
- *Assumption:* the default concurrency flags and priority levels, the size-based estimate on, lists served from the watch cache, and a collection of at least a megabyte.
- *Failure mode:* a list that reaches storage takes up to 100 seats or its level's maximum. A cluster with its own levels or flags has its own limits, and the thresholds use the specimen's watch periods, which a cluster's own informers may not share.

**Claim.** OpenAI's December 2024 outage had this post's backlog, growing with the square of cluster size.
- *Assumption:* the write-up's description: every node ran API operations whose cost scaled with the cluster's size.
- *Failure mode:* the write-up gives no costs or capacities, so no threshold is computed for it, and its overload was not the re-list storm this post models.

</details>

### What Is Left Open

The safeguards in this post share state, and each one's documentation describes it from its own side. Another seam has nothing to observe at all: two components that each assume the other is already running. Whether they can both start is a question about an assumption rather than about a queue, and this post does not answer it.

{% cognitive_map(root="A Watch Delayed Becomes a List") %}
{
  "intro": "An API server's overload protection delays requests, and a client re-lists when its watch comes back too late to resume. This post derives when the two, each safe alone, lock into a storm of lists through the delay they share, and what the server's own wait limit changes.",
  "groups": [
  {"theme": "Two Safeguards, One Delay", "c": "mint", "points": [
    [1, "Each Rule, as Documented", "History is kept for a limited time, 5 minutes by default with etcd 3, and a watch that comes back too late must list again. Overload protection queues or rejects excess requests, and lists take seats in proportion to their size."],
    [2, "Delay Is the Shared State", "The overload protection writes the delay; the re-list rule reads it. A re-watch costs 0.05 seat-seconds and a list 100, so a delay past the history multiplies a request's cost by 2,000."],
    [3, "Each Safeguard Alone Is Safe", "With no waiting, or with history that never expires, a trigger's forced clients list once and no client lists again: 2,000 lists in eight hours against 28,782 with both safeguards in a queue with no wait limit."]
  ]},
  {"theme": "The Idealized Queue", "c": "sky", "points": [
    [4, "The Second Wave", "With one queue and no wait limit, a second wave of lists starts if and only if the backlog outlasts the shortest watch plus the history. In the specimen that is a list cost of 30."],
    [5, "The Storm and Its Trigger", "A storm can sustain itself only past the mean watch plus twice the history. Whether it does depends on how the trigger arrived: from 90 for a sudden trigger, never up to 100 for one spread over half an hour."]
  ]},
  {"theme": "The Server as Implemented", "c": "peach", "points": [
    [6, "Rejections, Not Queues", "A queued request waits at most 15 seconds, then gets a 429, and the client backs off. A re-watch reaches a 410 only after at least four consecutive rejections; a fresh client needs at least 11."],
    [7, "The Admission Bound, Revisited", "The wait limit is an admission bound shorter than the history, which the earlier series showed leaves no retry debt. It still holds, for admitted requests; the storm accumulates its delay before admission, against a clock that started when the watch ended."],
    [8, "Saturation Needs a Long Cycle", "Under any order of service, a saturated storm needs the backlog to pass the mean watch plus the history: one history less than the idealized queue needs."],
    [9, "A Storm Set by the Parameters", "With the wait limit the second wave still starts near 31, and the storm sustains itself from 114, for every trigger shape. Fair queuing gives nearly the same numbers."],
    [10, "How Long the Second Wave Lasts", "Near the onset recovery slows down, consistently with the inverse square root of the distance from it. At a list cost of 110 the second wave lasts 187.6 minutes at full list capacity, and at 112 about five hours."],
    [11, "How Long a Storm Lasts", "Near the onset the storm is metastable. At a list cost of 113 all ten storms end within 23 hours, at 114 six of ten within 56, and at 115 none within 72 hours."],
    [12, "Memory the Queue Does Not Show", "The Reflector's backoff remembers recent rejections, which the queue does not show. A backoff that starts a run at its cap can reach a 410 after 8 rejections, a fresh one after 11. Near the onset chance decides runs: at a list cost of 113, 77.5% of 200 runs storm, whether the backoffs start fresh or raised. A mean-field fold puts the onset at 108.1 for fresh backoffs and 98.9 for raised ones. The two-minute reset erases the raised state within a cycle, though, and the onset shows no hysteresis."],
    [13, "Informers of Different Sizes", "With the total forced work fixed, 1,900 small and 100 large informers storm at the same cost and lose alike. The threshold moves, to 116 or 123, only when one large list, served one request at a time, holds the level longer than the 15-second wait limit. On ten seats per list it moves sooner, to 121 or more at a ratio of 20 and 128 at 100."],
    [14, "Every Contract Holds in the Storm", "Both safety contracts hold in every run, the storm included: no admitted request waits past the 15-second limit, and no cache is rebuilt across a gap. Neither bounds the time from a 410 to the next list, and at a list cost of 200, sixty-eight informers go more than an hour without one. What the storm breaks is a rate neither contract states."],
    [15, "Protection in a Band", "The wait limit prevents the storm between list costs of about 90 and 112 and against smaller triggers; for a full trigger the two servers behave alike from 114, and for partial triggers from about 150."],
    [16, "Total Work Bounds", "A saturated storm needs the summed list work of a full trigger to pass the mean watch plus the history, however it is split. With Pareto list costs the simulated onset sits at the same backlog, 2,236 to 2,264 seconds, for exponents from 3 to 1.5 served one request at a time, and on the server's seats down to 2; below that, ten-seat lists need more work."],
    [17, "A Tail Turns the Onset into a Probability", "With a heavy tail a cluster's backlog is set by its largest collections, so clusters of one size scatter across the boundary. At an exponent of 1.2, 2.2% of clusters half the specimen's size storm and only 54.8% of clusters a quarter larger, where at 3 the share is a step."]
  ]},
  {"theme": "Boundaries and Patches", "c": "rose", "points": [
    [18, "How Much History a Watch Has", "The watch cache, not etcd, serves a re-watch; its resize rule keeps 75 to 300 seconds at a steady rate, and with 150 seconds the specimen's storm starts from a list cost of 79 instead of 113."],
    [19, "What Bookmarks Hold Up", "Without bookmarks a re-watch on a narrow selector fails with probability exp(-lam T_h). With the specimen's backlog the steady lists overload the server below 17.9 matching events an hour, with no trigger at all. The kubelets' watches of single Secrets and ConfigMaps are the quietest of all, and an object marked immutable takes its watch away."],
    [20, "When a List Comes in Pages", "On the default path a re-list is a stream from the watch cache. When the Reflector falls back to a list it turns paging off, and paged lists come back only when its version is gone or a resource has no watch cache. With every page waiting 15 s, only 20 pages fit in five minutes before the pager falls back to one full list. Since 1.34 snapshots of the cache serve the pages, while the estimator still prices each page as a read from storage."],
    [21, "What a Restart Resets", "A restarted server's watch cache begins its history at its first list, so every informer that resumes against it from before the restart is answered 410 and lists. Restarting three servers a few minutes apart, with informers that return to their own server, storms from the cost of restarting all at once."],
    [22, "When the Network Is Not Bounded", "The formal side assumes a bounded network. TLC shows no 410 while every partition is shorter than the history and one as soon as a partition outlasts it. Partitions take tens of minutes to hours to repair, so a healed partition is a trigger the size of the share it cut off. A third of the informers storms from a list cost of 132 to 142. Within four hours the storm spreads to every informer it never forced, to 29 below the onset."],
    [23, "The Price of History and of Lists", "A second of history moves the boundary by a second of backlog. Cheaper lists move it by their own factor, and a growing number of informers moves it back."],
    [24, "What Each Mitigation Moves", "The onset is a forced backlog of about 2,200 seconds: a level with a quarter of the seats storms from a list cost of 29; streaming lists hold the same seats and move the memory boundary, not this one."],
    [25, "A Controller That Splits the Queue", "Moving lists to a priority level of their own while 410s persist ends storms at list costs from 114 to 200 within 53.6 to 133.3 minutes. It also cuts the recovery at 100 from 85 minutes to 16. Released without a hold it hunts, 26 to 274 switches, and fails at 200. Its hold sets a frontier, with a failing band from about 150 to 300 seconds, around the history."],
    [26, "The Classifier Cannot See a Stream", "A streaming list is classified with the verb watch, and a FlowSchema matches only verbs, groups, resources and namespaces, so on the default path the split cannot be expressed. A split also moves capacity without adding any, so steady overload from bookmark-free watches stays."],
    [27, "From Seats to Seconds", "A list from the watch cache takes at most ten seats, so its cost is ten times its execution time. On default levels the kubelets of 5,000 nodes reach the necessary backlog at lists of 1.11 s, and a DaemonSet watching every pod at 3.67 s. Its backlog grows as the square of the cluster."],
    [28, "A Reported Case", "OpenAI's December 2024 outage had the same backlog with a cost per node that grew with cluster size, so the backlog grew with its square. Staging passed, the largest clusters fell, and the fix needed the overloaded server."]
  ]}
]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**Two Safeguards, One Delay**

1. History is kept for a limited time, 5 minutes by default with etcd 3, and a watch that comes back too late must list again. Overload protection queues or rejects excess requests, and lists take seats in proportion to their size.
2. The overload protection writes the delay; the re-list rule reads it. A re-watch costs 0.05 seat-seconds and a list 100, so a delay past the history multiplies a request's cost by 2,000.
3. With no waiting, or with history that never expires, a trigger's forced clients list once and no client lists again: 2,000 lists in eight hours against 28,782 with both safeguards in a queue with no wait limit.

**The Idealized Queue**

4. With one queue and no wait limit, a second wave of lists starts if and only if the backlog outlasts the shortest watch plus the history. In the specimen that is a list cost of 30.
5. A storm can sustain itself only past the mean watch plus twice the history. Whether it does depends on how the trigger arrived: from 90 for a sudden trigger, never up to 100 for one spread over half an hour.

**The Server as Implemented**

6. A queued request waits at most 15 seconds, then gets a 429, and the client backs off. A re-watch reaches a 410 only after at least four consecutive rejections; a fresh client needs at least 11.
7. The wait limit is an admission bound shorter than the history, which the earlier series showed leaves no retry debt. It still holds, for admitted requests; the storm accumulates its delay before admission, against a clock that started when the watch ended.
8. Under any order of service, a saturated storm needs the backlog to pass the mean watch plus the history: one history less than the idealized queue needs.
9. With the wait limit the second wave still starts near 31, and the storm sustains itself from 114, for every trigger shape. Fair queuing gives nearly the same numbers.
10. Near the onset recovery slows down, consistently with the inverse square root of the distance from it. At a list cost of 110 the second wave lasts 187.6 minutes at full list capacity, and at 112 about five hours.
11. Near the onset the storm is metastable. At a list cost of 113 all ten storms end within 23 hours, at 114 six of ten within 56, and at 115 none within 72 hours.
12. The Reflector's backoff remembers recent rejections, which the queue does not show. A backoff that starts a run at its cap can reach a 410 after 8 rejections, a fresh one after 11. Near the onset chance decides runs: at a list cost of 113, 77.5% of 200 runs storm, whether the backoffs start fresh or raised. A mean-field fold puts the onset at 108.1 for fresh backoffs and 98.9 for raised ones. The two-minute reset erases the raised state within a cycle, though, and the onset shows no hysteresis.
13. With the total forced work fixed, 1,900 small and 100 large informers storm at the same cost and lose alike. The threshold moves, to 116 or 123, only when one large list, served one request at a time, holds the level longer than the 15-second wait limit. On ten seats per list it moves sooner, to 121 or more at a ratio of 20 and 128 at 100.
14. Both safety contracts hold in every run, the storm included: no admitted request waits past the 15-second limit, and no cache is rebuilt across a gap. Neither bounds the time from a 410 to the next list, and at a list cost of 200, sixty-eight informers go more than an hour without one. What the storm breaks is a rate neither contract states.
15. The wait limit prevents the storm between list costs of about 90 and 112 and against smaller triggers; for a full trigger the two servers behave alike from 114, and for partial triggers from about 150.
16. A saturated storm needs the summed list work of a full trigger to pass the mean watch plus the history, however it is split. With Pareto list costs the simulated onset sits at the same backlog, 2,236 to 2,264 seconds, for exponents from 3 to 1.5 served one request at a time, and on the server's seats down to 2; below that, ten-seat lists need more work.
17. With a heavy tail a cluster's backlog is set by its largest collections, so clusters of one size scatter across the boundary. At an exponent of 1.2, 2.2% of clusters half the specimen's size storm and only 54.8% of clusters a quarter larger, where at 3 the share is a step.

**Boundaries and Patches**

18. The watch cache, not etcd, serves a re-watch; its resize rule keeps 75 to 300 seconds at a steady rate, and with 150 seconds the specimen's storm starts from a list cost of 79 instead of 113.
19. Without bookmarks a re-watch on a narrow selector fails with probability {% katex() %}e^{-\lambda T_h}{% end %}. With the specimen's backlog the steady lists overload the server below 17.9 matching events an hour, with no trigger at all. The kubelets' watches of single Secrets and ConfigMaps are the quietest of all, and an object marked immutable takes its watch away.
20. On the default path a re-list is a stream from the watch cache. When the Reflector falls back to a list it turns paging off, and paged lists come back only when its version is gone or a resource has no watch cache. With every page waiting 15 s, only 20 pages fit in five minutes before the pager falls back to one full list. Since 1.34 snapshots of the cache serve the pages, while the estimator still prices each page as a read from storage.
21. A restarted server's watch cache begins its history at its first list, so every informer that resumes against it from before the restart is answered 410 and lists. Restarting three servers a few minutes apart, with informers that return to their own server, storms from the cost of restarting all at once.
22. The formal side assumes a bounded network. TLC shows no 410 while every partition is shorter than the history and one as soon as a partition outlasts it. Partitions take tens of minutes to hours to repair, so a healed partition is a trigger the size of the share it cut off. A third of the informers storms from a list cost of 132 to 142. Within four hours the storm spreads to every informer it never forced, to 29 below the onset.
23. A second of history moves the boundary by a second of backlog. Cheaper lists move it by their own factor, and a growing number of informers moves it back.
24. The onset is a forced backlog of about 2,200 seconds: a level with a quarter of the seats storms from a list cost of 29; streaming lists hold the same seats and move the memory boundary, not this one.
25. Moving lists to a priority level of their own while 410s persist ends storms at list costs from 114 to 200 within 53.6 to 133.3 minutes. It also cuts the recovery at 100 from 85 minutes to 16. Released without a hold it hunts, 26 to 274 switches, and fails at 200. Its hold sets a frontier, with a failing band from about 150 to 300 seconds, around the history.
26. A streaming list is classified with the verb watch, and a FlowSchema matches only verbs, groups, resources and namespaces, so on the default path the split cannot be expressed. A split also moves capacity without adding any, so steady overload from bookmark-free watches stays.
27. A list from the watch cache takes at most ten seats, so its cost is ten times its execution time. On default levels the kubelets of 5,000 nodes reach the necessary backlog at lists of 1.11 s, and a DaemonSet watching every pod at 3.67 s. Its backlog grows as the square of the cluster.
28. OpenAI's December 2024 outage had the same backlog with a cost per node that grew with cluster size, so the backlog grew with its square. Staging passed, the largest clusters fell, and the fix needed the overloaded server.

</details>

**Compute it.** For every collection a large number of informers watch, estimate the cost of one list. Multiply it by the number of informers and divide by the server's capacity: that is the backlog a full trigger would build. Compare it with the shortest watch period plus the retained history; above it, an outage longer than the history will produce a second wave. Compare it with the mean watch period plus the history; below it, no storm can keep the server saturated. If the backlog is above both, the cluster's configuration, not its luck, decides whether the next outage ends.

Each safeguard keeps its promise. The delay one of them adds is the reason the other is called.

---
<sup>[1]</sup> The Kubernetes Authors (2022). *KEP-3157: Allow informers for getting a stream of data instead of chunking.* Kubernetes enhancement proposal.

<sup>[2]</sup> The Kubernetes Authors (2026). *Kubernetes documentation: API concepts, flow control and the API server.* kubernetes.io, pages *Kubernetes API Concepts*, *API Priority and Fairness*, the *kube-apiserver* command-line reference (watch cache sizes and etcd compaction interval) and *Kubernetes Metrics Reference*.

<sup>[3]</sup> The Kubernetes Authors (2026). *Kubernetes 1.37.* The Kubernetes project: the API server, the kubelet and the client library of that release, with the *Feature Gates* reference on kubernetes.io.

<sup>[4]</sup> Strogatz, S.H. (2015). *Nonlinear Dynamics and Chaos: With Applications to Physics, Biology, Chemistry, and Engineering,* 2nd ed. Westview Press.

<sup>[5]</sup> Desai, A., Gupta, V., Jackson, E., Qadeer, S., Rajamani, S. & Zufferey, D. (2013). *P: Safe Asynchronous Event-Driven Programming.* Proceedings of the 34th ACM SIGPLAN Conference on Programming Language Design and Implementation (PLDI 2013), 321-332. doi:10.1145/2491956.2462184.

<sup>[6]</sup> Alpern, B. & Schneider, F.B. (1985). *Defining Liveness.* Information Processing Letters 21(4), 181-185. doi:10.1016/0020-0190(85)90056-0.

<sup>[7]</sup> Yu, Y., Manolios, P. & Lamport, L. (1999). *Model Checking TLA+ Specifications.* Correct Hardware Design and Verification Methods (CHARME 1999), Lecture Notes in Computer Science 1703, 54-66. doi:10.1007/3-540-48153-2_6.

<sup>[8]</sup> Zames, G. (1966). *On the Input-Output Stability of Time-Varying Nonlinear Feedback Systems, Part I: Conditions Derived Using Concepts of Loop Gain, Conicity, and Positivity.* IEEE Transactions on Automatic Control 11(2), 228-238.

<sup>[9]</sup> The Kubernetes Authors (2019, 2020, 2024). *Kubernetes enhancement proposals KEP-956: Watch bookmark, KEP-1904: Efficient watch resumption after kube-apiserver reboot, and KEP-4568: Resilient watchcache initialization.* KEP-956 opened in 2019; KEP-1904 opened in 2020 and stable in 1.24; KEP-4568 opened in 2024 and stable in 1.37.

<sup>[10]</sup> Alquraan, A., Takruri, H., Alfatafta, M. & Al-Kiswany, S. (2018). *An Analysis of Network-Partitioning Failures in Cloud Systems.* 13th USENIX Symposium on Operating Systems Design and Implementation (OSDI 2018), 51-68.

<sup>[11]</sup> Kephart, J.O. & Chess, D.M. (2003). *The Vision of Autonomic Computing.* IEEE Computer 36(1), 41-50. doi:10.1109/MC.2003.1160055.

<sup>[12]</sup> Ashby, W.R. (1956). *An Introduction to Cybernetics.* Chapman & Hall, London; chapter 11, Requisite Variety, section 11/7. Quoted from the electronic edition of Principia Cybernetica.

<sup>[13]</sup> The Kubernetes Authors (2026). *SIG Scalability: ClusterLoader2 load test on 5,000 nodes.* Results of the jobs ci-kubernetes-e2e-gce-scale-performance-5000 and its experimental variant, the API responsiveness summaries of every run in the public bucket kubernetes-ci-logs, October and November 2026.

<sup>[14]</sup> The Artifact Hub Authors (2026). *Artifact Hub.* A Cloud Native Computing Foundation project indexing Kubernetes packages; its packages API, Helm charts sorted by stars, retrieved 30 November 2026. The experiment renders the 1,000 most starred charts at their default values with Helm v3.16.4.

<sup>[15]</sup> OpenAI (2024). *API, ChatGPT & Sora Facing Issues,* incident write-up, 11 December 2024. status.openai.com.

<sup>[16]</sup> Nagle, J. (1984). *Congestion Control in IP/TCP Internetworks.* RFC 896.

<sup>[17]</sup> Bronson, N., Aghayev, A., Charapko, A. & Zhu, T. (2021). *Metastable Failures in Distributed Systems.* HotOS 2021 (Workshop on Hot Topics in Operating Systems).

<sup>[18]</sup> Huang, L., Magnusson, M., Bangalore Muralikrishna, A., Estyak, S., Isaacs, R., Aghayev, A., Zhu, T. & Charapko, A. (2022). *Metastable Failures in the Wild.* 16th USENIX Symposium on Operating Systems Design and Implementation (OSDI 22).

<sup>[19]</sup> Alvaro, P., Isaacs, R., Majumdar, R., Muniswamy-Reddy, K.-K., Salamati, M. & Soudjani, S. (2025). *Formal Analysis of Metastable Failures in Software Systems.* arXiv 2510.03551.

<sup>[20]</sup> Farahbakhsh, A. and coauthors. Farahbakhsh, A., Haeberlen, A., Lu, Q., Alvisi, L., van Renesse, R. & Cohen, S. (2025). *Modeling Metastability.* The 24th ACM Workshop on Hot Topics in Networks (HotNets 25). doi:10.1145/3772356.3772426. And Farahbakhsh, A., Lu, Q., Alvisi, L., Haeberlen, A. & van Renesse, R. (2026). *Characterizing Metastable Faults and Failures.* arXiv 2606.00942.
