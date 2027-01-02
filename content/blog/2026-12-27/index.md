+++
authors = ["Yuriy Polyulya"]
title = "A Latent Common Cause"
description = "Telemetry records what the running system does, and its service graph draws the architecture as the calls describe it. Grafana Mimir's spans show almost none of the media its components share, and network instruments stop where gossip, files and shared CPUs begin. When a medium fails, the telemetry can at best point at a group of its parties, and rankers of components dutifully blame one of them. Naming the medium takes a gauge on the medium and a test that drives its conditions."
date = 2026-12-27
slug = "seam-aware-architecture-part3-a-latent-common-cause"
draft = true

[taxonomies]
tags = ["distributed-systems", "architecture", "systems-thinking", "reliability"]
series = ["seam-aware-architecture"]

[extra]
toc = false
series_order = 3
series_title = "Seam-Aware Architecture: Why Correct Diagrams Miss What Fails, and Where to Draw the Seams"
series_repo = "https://github.com/immediatus/experiments/tree/main/seam-aware-architecture"
series_doi = "10.5281/zenodo.25880997"
repo = "https://github.com/immediatus/experiments/blob/main/seam-aware-architecture/docs/part3-a-latent-common-cause.md"
series_description = """<div class="series-lede">Every arrow on the diagram is true, and the failure is in the part with no arrow.</div>An architecture diagram draws components and the calls between them, and every arrow in it can be true. Running systems also couple through what they share, from a bucket several services write to a record that the copies of one service race to update. This series develops the principles and patterns of seam-aware architecture, one part at a time, and tests each on Grafana Mimir's deployment, chosen because it is carefully engineered, and on an original backend built to its pattern, version by version. The couplings come from each system's source code and from simulated runs."""
+++
At 11:20 UTC on November 18, 2025, Cloudflare's network "began experiencing significant failures to deliver core network traffic". For the next three hours the proxies that carry most of its customers' requests answered with errors, recovered a few minutes later and then failed again, in a rhythm that kept repeating. Turnstile stopped loading, so most users could not log in to the dashboard. Workers KV returned errors from its front end. Access failed authentication for most users. Core traffic was largely flowing again by 14:30, and every service was back by 17:06{{ cite(ref="1", title="Cloudflare (2025). Cloudflare outage on November 18, 2025, Cloudflare blog") }}.

The rhythm was the first clue, and it pointed the wrong way. Engineers watching their dashboards saw a global system fail and recover on its own, which is what a large attack looks like. The incident report says "we initially wrongly suspected the symptoms we were seeing were caused by a hyper-scale DDoS attack". Cloudflare's status page, hosted outside Cloudflare's infrastructure, went down at the same time by coincidence, which made an attack look more likely.

The cause was a file. Cloudflare's bot detection reads a feature file that a job regenerates every five minutes from a query against a ClickHouse cluster. At 11:05 a change to the cluster's access control made a metadata query, one that "does not filter for the database name", return the columns of a second set of underlying tables as well, "more than doubling the rows in the response". The feature file doubled in size. The proxy preallocates memory for the features it loads, and "Currently that limit is set to 200, well above our current use of ~60 features". The newer proxy panicked on the oversized file and returned errors, and the older one gave every request a bot score of zero. The access change was rolling out across the cluster node by node, so "every five minutes there was a chance of either a good or a bad set of configuration files being generated". That was the rhythm. It stopped when every node had the change and every file was bad.

Everything that failed had telemetry. The proxies logged their panics and exported their error counts and latency. The trouble sat in what the telemetry did not hold. The feature file joined a database cluster's permissions, a generation job and every proxy in the fleet. None of them called another to use it, so no request trace crossed it, and no service map drew it. Engineers saw every proxy fail together with no call between them, which is the mark of a shared cause, and the shared cause appeared nowhere in the tools they were reading. The observability systems even joined the trouble: the report notes "large amounts of CPU being consumed by our debugging and observability systems, which automatically enhance uncaught errors with additional debugging information".

The first two parts of this series argued that a system couples through {% term(url="@/blog/2026-12-13/index.md#medium", def="Anything with state that running copies of components change or sense outside any interface between them: a bucket, a ring, a cache, a queue, a configuration file, a record.") %}media{% end %} its drawings leave out, and that those media change while the drawing stays as it was. [What an Arrow Carries](@/blog/2026-12-13/index.md) proposed a {% term(url="@/blog/2026-12-13/index.md#def-4", def="A list with one entry per seam: its parties with their roles and copies, where each touch was found, how its writes are ordered, how its readers see it, and who owns it.") %}register{% end %} of every seam as the remedy, and [The Third Configuration](@/blog/2026-12-20/index.md) argued that the register has to be reopened whenever a {% term(url="@/blog/2026-12-13/index.md#def-1", def="A component that touches a medium in some role: it reads it, writes it, or controls it.") %}party{% end %} of a seam changes. Both assumed someone can find the media. This post asks where they are found. The obvious answer is the running system's telemetry, which records what actually happens and needs no drawing. It measures how much of a system's media that telemetry recovers, instrument by instrument, and where root-cause analysis puts the blame when the fault sits in a medium.

<div class="recap-box">
<span class="recap-label">In brief</span>
<ul>
<li><strong>The belief.</strong> Telemetry shows the architecture as it is, because it records what the running system does.</li>
<li><strong>The mechanism.</strong> A {% term(url="#service-graph", def="The graph tracing tools build from pairs of spans: a node per service, an edge per paired client and server or producer and consumer, and a node for a database a span names.") %}service graph{% end %} is built from pairs of {% term(url="#service-graph", def="The record of one operation in a distributed trace, with its timing, its outcome and its kind: client, server, producer, consumer or internal.") %}spans{% end %}, a client with a server or a producer with a consumer, with a node for a database a span names. A medium appears only where a party calls a server of it. A file every copy rereads, a gossip cluster and a shared CPU are touched without a call, and they never appear.</li>
<li><strong>The measurement.</strong> Read from Mimir 3.2.7's released source, its own instrumentation draws no shared medium as a node except the two query-schedulers' queues, which sit inside the processes that serve them. The bucket's spans are internal, the rings and the runtime overrides have no spans, and the Kafka topic becomes an edge from writer to reader. Such a graph joins 4 of the 63 parties of Mimir's seams to a node for their medium, against 5 for the official diagrams, and instrumentation that reads the network raises it to 24. On Cairn, the simulated backend, the same instruments join 4 and 18 of 50, and its configuration joins all 50.</li>
<li><strong>The blame.</strong> An unmeasured medium is a {% term(url="#latent-common-cause", def="A variable that causes two or more measured variables and is not measured itself. The variables it drives stay dependent whatever measured set an analysis conditions on.") %}latent common cause{% end %} of its parties' anomalies. Under stated conditions, and given 30 to 783 incidents on the medium by how much of the anomaly it drives, {% term(url="#latent-common-cause", def="Methods that infer a causal graph from the dependencies among measured variables. FCI is one that allows causes outside the data.") %}causal discovery{% end %} recovers it as a group of parties, and a method that ranks single services names one of its parties. On Cairn, under faults in three media, two rankers of components put a party of the faulty medium first in all 30 of their picks, and a rule that ranks media by their parties' anomalies never put the faulty medium first.</li>
<li><strong>The principles.</strong> Observe the medium, with one {% term(url="#principle-3", def="One signal per registered medium, computed from its condition, such as depth over capacity, shown to the medium's owner with a threshold below the point where the condition breaks.") %}gauge{% end %} per registered seam, and test the coupling paths, with every registered seam's condition driven to violation in a whole-system test.</li>
</ul>
</div>

<details>
<summary>Notation used in this part</summary>

**Carried from the earlier parts**

- {% katex() %}C{% end %} and {% katex() %}M{% end %}: the components of a system and the media they share
- {% katex() %}P_m{% end %}: the parties of medium {% katex() %}m{% end %}
- {% katex() %}B{% end %}: the incidence, which records who touches what
- {% katex() %}\Phi_m{% end %}: the condition medium {% katex() %}m{% end %} needs among its parties' values

**New in this part**

- {% katex() %}a_c{% end %}: the anomaly of component {% katex() %}c{% end %}, a number its telemetry shows
- {% katex() %}x_m{% end %}: the state of medium {% katex() %}m{% end %}, unmeasured
- {% katex() %}L_c{% end %}: a measured cause of component {% katex() %}c{% end %}'s anomaly that acts on {% katex() %}c{% end %} alone, such as its offered load
- {% katex() %}\xi_c{% end %}: the noise of component {% katex() %}c{% end %}'s anomaly, which acts on it alone
- {% katex() %}u, \epsilon{% end %}: the amplitude of a probe and the risk it carries
- {% katex() %}s{% end %}: the share of each party's anomaly variance that a medium drives, in the linear model of the episodes
- {% katex() %}\bar{a}_m{% end %}: the score a rule built on the register gives medium {% katex() %}m{% end %}, the mean anomaly of its parties
- {% katex() %}G{% end %}: the gain around a loop of converters, the product of their slopes
- {% katex() %}g_m, \kappa_m, \theta_m{% end %}: a gauge on medium {% katex() %}m{% end %}, the value at which its condition fails, and the threshold that alerts its owner

**The tags**

- B · Bound, F · Fit, E · Estimate and M · Measured, with the meanings of [What an Arrow Carries](@/blog/2026-12-13/index.md): a proof or a cited fact, an argued reading, a number from this series' simulated backend, and a number read from a released system's source, manifests or published record

</details>

<details>
<summary>Results from earlier parts this part uses</summary>

- **Typed incidence and arity** ([What an Arrow Carries](@/blog/2026-12-13/index.md), Definition 1). Three binary matrices, one per role, record which component touches which medium. A medium's logical arity counts its components, its instance arity their running copies.
- **The projection and masked media** ([What an Arrow Carries](@/blog/2026-12-13/index.md)). Joining every two components that share a medium gives the graph most drawings and dependency tools show. Many sets of media draw the same graph, and a medium whose parties are all joined by other media leaves no mark on it.
- **The register and its coverage** ([What an Arrow Carries](@/blog/2026-12-13/index.md), Definition 4). A drawing covers a party of a medium when it draws a node for the medium joined to that party. Coverage is the share of all parties of all seams it covers.
- **Proposition 3** ([The Third Configuration](@/blog/2026-12-20/index.md)). A change that spans two parties of one medium passes through configurations that mix old and new values, and the medium's lifetime sets how long the mixed data stays.

</details>

## The Belief: Telemetry Shows the Architecture as It Is

A drawing is what someone intended. Telemetry is what happened. That contrast is the reason most teams trust a service map over an architecture diagram, and the reason is sound. Distributed tracing follows a request through every service it touches and records each hop as a span, with its timing, its outcome and the service on each end. Aggregate enough traces and the call graph of the running system falls out: who calls whom, how often, how slowly. Tools build that graph continuously and redraw it when the system changes. No one has to remember to update it, and no one can draw a call that does not happen.

Three developments have made the belief stronger in the last few years. OpenTelemetry gave the field one vocabulary for spans, with standard attributes for each kind of call, so a graph built from one service's spans joins cleanly with another's. Collectors and tracing backends build service graphs from those spans as a standard feature. And instrumentation no longer needs code changes: {% term(url="#instruments", def="Programs loaded into the Linux kernel that observe a process's system calls and network traffic. Instrumentation built on them emits spans without changes to the application.") %}eBPF{% end %} programs in the kernel watch a process's network traffic, parse the protocols it speaks, and emit spans for calls the application never instrumented. OpenTelemetry's eBPF instrumentation reached its first stable release covering most of the protocols services use to call each other{{ cite(ref="2", title="OpenTelemetry. OpenTelemetry eBPF Instrumentation documentation, and the service graph connector of the OpenTelemetry Collector") }}. A senior engineer who wants to know how a system is coupled today reaches for that graph, and expects it to be more complete each year.

{{ layer(n=2, type="Fit", id="belief-why") }}The belief rests on a sound premise and draws a wider conclusion than the premise supports. Telemetry records what the running system does through the channels it instruments. A service graph is accurate about the calls it draws. What it draws is a choice made by the instrumentation: which interactions produce spans, and how the graph builder turns spans into nodes and edges. That choice is a drawing convention like any other, and the question of [What an Arrow Carries](@/blog/2026-12-13/index.md) applies to it: how much of the media the system shares the drawing keeps, and how much it loses.

## What a Service Graph Draws

<span id="service-graph"></span>

{{ layer(n=1, type="Bound", id="graph-rules") }}Service graphs come from pairs of spans. The OpenTelemetry Collector's service graph connector, and the processor in Grafana Tempo it derives from, draw an edge when a client span is paired with the server span of the same call, or a producer span with the consumer span of the same message. When a client span carries a database attribute, they draw an edge to that database. A span whose peer was never instrumented can still become a node: the builders create a virtual node for a client span whose peer is named by an attribute such as `peer.service`, `db.name` or `db.system`. A client span with no pair and no such attribute draws nothing, and neither does an internal span, whatever it records. All spans of a request must reach one collector instance, or the graph is incomplete.

{{ layer(n=2, type="Fit", id="graph-reading") }}Read against the register, those rules decide which media a service graph can show. A medium becomes a node only when some party calls a server of it with a span that names it. Its parties are then the callers, and the graph joins each caller's service name to the node, so copies collapse into one name. The roles survive only as client and server, which tells a read from a write when the operation is named and not otherwise. A message system becomes an edge from producer to consumer, the arrow that [What an Arrow Carries](@/blog/2026-12-13/index.md) showed losing a medium's identity. And a medium touched without a call is absent, whatever happens inside it: a configuration file every copy rereads, a gossip cluster that carries rings, a host's CPU that several processes share, a kernel table.

<span id="mimir-spans-method"></span>

{{ layer(n=4, type="Measured", id="mimir-spans-method") }}Mimir is instrumented with care, and its own spans show where those rules leave its media. The source of release 3.2.7, read at the versions of dskit and objstore its module file names, and at franz-go's Kafka tracing plugin, settles each medium of the register in [What an Arrow Carries](@/blog/2026-12-13/index.md){{ cite(ref="3", title="Grafana Labs. Grafana Mimir 3.2.7 release, with the dskit and objstore versions it pins, and Grafana Tempo's documentation of service graphs") }}.
- **The buckets.** The bucket client is wrapped in objstore's tracing wrapper, which opens a span per operation, such as `bucket_get`, with the object's name as an attribute and no span kind, so every span is internal. Beneath it the S3 client builds its transport with no tracing wrapper, so no client span names the store's address either.
- **The Kafka topic.** The Kafka client uses the franz-go tracing hooks, wrapped so that only sampled traces produce spans. They are producer and consumer spans, and each records where its record sits in the topic. A service graph pairs them into an edge from each writer to each reader. The topic is never a node, and the query-frontends' lookups of the newest offsets produce or fetch no record, so they draw nothing.
- **The rings and the runtime overrides.** The gossip key-value store opens no span, and neither does the reader of the runtime overrides, a file each process rereads every ten seconds.
- **The caches.** The memcached clients open no spans. The caching bucket writes log lines into the caller's span.
- **The query-scheduler's queue.** Calls between frontends, schedulers and queriers carry client and server spans, so the scheduler appears as a service with the queue inside it. When [What an Arrow Carries](@/blog/2026-12-13/index.md) scored Cairn's diagrams, a box for the process that hosts a queue counted as the queue's node, and the same rule applies here: the frontends and queriers that call the scheduler are joined to its queue. The scheduler, a party that dispatches, is the node itself and is joined to nothing.

{{ layer(n=2, type="Fit", id="mimir-spans-reading") }}In a service graph built from the spans Mimir 3.2.7 emits, the two queues are the only media of its register drawn as nodes, and only because each sits inside the process that serves it. The components appear, joined by their remote calls and by messaging edges, and the graph is accurate about every one of them. By Definition 4 of [What an Arrow Carries](@/blog/2026-12-13/index.md#def-4) it joins 4 of the register's 63 parties to a node for their medium, a coverage of 6%, below the 8% the official diagrams reach. Mimir's instrumentation records what its maintainers need to debug a slow query, and it does that well. The graph-building rules turn a well-instrumented system whose media sit behind in-process clients and files into a graph of its components.

## What Each Instrument Can See

<span id="instruments"></span>

{{ layer(n=2, type="Fit", id="instruments-intro") }}A service graph is one instrument among several, and each reads a different trace of the media. Seven of them matter here, each an established technique retargeted from components to media. Their blind spots differ, which is the reason to use them together.

| Instrument | Reads | Recovers | Misses |
|---|---|---|---|
| Configuration | connection strings, bucket and topic names, ring stores, flags, quotas, file paths | declared ends and roles, down to the table or topic | the inside, and media nobody configured explicitly |
| Traces | client, server, producer and consumer spans | ends used at run time, with latency | media touched without a call, and views |
| eBPF instrumentation | the protocols a process speaks on the network | calls the application never instrumented, with the server address | files, gossip on its own protocol, in-process state |
| Placement | hosts, cgroups, scheduler decisions, kernel counters | substrate media: shared CPU, memory bandwidth, disks, connection tables | which logical medium a counter belongs to |
| Perturbation | a small injected signal on one party | sensitivity at the current operating point, and its lag | the gain at the cliff |
| Change history | components that change together across releases | shared assumptions | state, gain and order |
| Incident archaeology | post-incident reports coded by seam | seams that have already cracked | seams that have not cracked yet |

{{ layer(n=2, type="Fit", id="instruments-config-first") }}Configuration is the one instrument that names media directly. A bucket name, a memcached address, a topic, a ring's key-value store and a runtime-config path each appear in the flags a component starts with, which is how [What an Arrow Carries](@/blog/2026-12-13/index.md) extracted Mimir's register from its deployment configuration. Configuration misses what nobody configured: a host's CPU shared by whatever the scheduler places there, a kernel table, a default endpoint a library chooses for itself. Placement covers the substrate half of that gap. Traces and eBPF add what runs, which configuration can only declare.

<span id="t13-cairn"></span>

{{ layer(n=3, type="Estimate", id="t13-cairn") }}Cairn, the series' simulated backend built to Mimir's design, gives each instrument a register to be scored against, with the truth taken from the calls the run records. Version 6 ran for 16 simulated hours in a small deployment, long enough for queries to reach blocks in the bucket through the store-gateways. Its register holds 17 media, 16 of them seams with 50 parties among them. A service graph built with the spans Mimir emits joins 4 of the 50 to a node, the two query queues' callers, and draws the topic as an edge from writers to readers. An eBPF instrument joins 18, adding every process that reaches the bucket, a cache or the brokers over the network. The run-time instruments together join the same 18, since placement adds nothing where every process has a host to itself. Configuration joins all 50. That last figure says as much about the simulator as about the instrument: every medium in Cairn is declared in some component's flags, and a production deployment also shares media nobody declared.

<div style="margin:1.5em 0;">
<canvas id="chart-coverage" role="img" aria-label="Bar chart in two groups. The y axis is the share of the parties of all seams that a drawing joins to a node for their medium. Cairn v6, 50 parties: configuration 50, a service graph from the spans Mimir emits 4, eBPF 18, placement 0, all run-time instruments together 18. Mimir 3.2.7, 63 parties: the service graph from its traces 4, eBPF 24." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>What runs shows the network half of a system's media, and in Cairn configuration named the rest. Each bar is one instrument's coverage by Definition 4 of What an Arrow Carries, on Cairn after 16 simulated hours and on Mimir's register from that post. In Cairn every run-time instrument missed the same 7 media, the runtime overrides, the gossip cluster and the rings that cluster carries, which hold 32 of the 50 parties.</figcaption>
<script>
(function(){var S={"id":"chart-coverage","h":320,"ml":[40,44],"mr":[10,16],"mt":30,"mb":48,"els":[{"t":"rect","x0":0.64,"x1":1.3599999999999999,"y0":0,"y1":100.0,"c":"b","al":0.85},{"t":"txt","x":1,"y":100.0,"s":"50 of 50","n":"50","al":"center","bl":"bottom","dy":-3,"c":"ink"},{"t":"rect","x0":1.6400000000000001,"x1":2.36,"y0":0,"y1":8.0,"c":"b","al":0.85},{"t":"txt","x":2,"y":8.0,"s":"4 of 50","n":"4","al":"center","bl":"bottom","dy":-3,"c":"ink"},{"t":"rect","x0":2.64,"x1":3.36,"y0":0,"y1":36.0,"c":"b","al":0.85},{"t":"txt","x":3,"y":36.0,"s":"18 of 50","n":"18","al":"center","bl":"bottom","dy":-3,"c":"ink"},{"t":"rect","x0":3.64,"x1":4.36,"y0":0,"y1":0.0,"c":"b","al":0.85},{"t":"txt","x":4,"y":0.0,"s":"0 of 50","n":"0","al":"center","bl":"bottom","dy":-3,"c":"ink"},{"t":"rect","x0":4.64,"x1":5.36,"y0":0,"y1":36.0,"c":"b","al":0.85},{"t":"txt","x":5,"y":36.0,"s":"18 of 50","n":"18","al":"center","bl":"bottom","dy":-3,"c":"ink"},{"t":"rect","x0":6.64,"x1":7.36,"y0":0,"y1":6.349206349206349,"c":"d","al":0.85},{"t":"txt","x":7,"y":6.349206349206349,"s":"4 of 63","n":"4","al":"center","bl":"bottom","dy":-3,"c":"ink"},{"t":"rect","x0":7.64,"x1":8.36,"y0":0,"y1":38.095238095238095,"c":"d","al":0.85},{"t":"txt","x":8,"y":38.095238095238095,"s":"24 of 63","n":"24","al":"center","bl":"bottom","dy":-3,"c":"ink"},{"t":"txt","x":3,"y":108,"s":"Cairn v6, 50 parties","n":"Cairn, 50","al":"center","c":"b","b":true},{"t":"txt","x":7.5,"y":108,"s":"Mimir 3.2.7, 63 parties","n":"Mimir, 63","al":"center","c":"d","b":true}],"X":{"lo":0.3,"hi":8.7,"ticks":[[1,"configuration"],[2,"traces"],[3,"eBPF"],[4,"placement"],[5,"run time"],[7,"traces"],[8,"eBPF"]],"nticks":[[1,"config"],[2,"traces"],[3,"eBPF"],[4,"hosts"],[5,"all"],[7,"traces"],[8,"eBPF"]],"title":"instrument","ntitle":"instrument"},"Y":{"lo":0,"hi":112,"ticks":[[0,"0%"],[25,"25%"],[50,"50%"],[75,"75%"],[100,"100%"]],"title":"parties joined to a node for their medium","ntitle":"parties covered"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="t13-misses") }}The media every run-time instrument missed are of the same kinds in both systems: the runtime overrides file, the gossip cluster, and the five rings it carries, for the ingesters, their partitions, the distributors, the store-gateways and the rulers. Those seven of Cairn's seventeen media hold 32 of its 50 parties, and none of them is reached by a call any of the instruments parses. Read from Mimir's register, the two trace profiles give 4 of 63 parties and 24 of 63, the same pattern at production scale. The network-facing half of the media is recoverable from what runs, and the half reached through files and gossip is recoverable from what was declared.

{{ layer(n=2, type="Fit", id="ebpf-reading") }}An eBPF instrument draws more media than a service graph from application spans, because it sees the network side of calls the application never traced. A bucket's server address, a memcached cluster and the Kafka brokers become nodes joined to the processes that reach them. Applied to Mimir's register, those rules join the parties of its three buckets, its four memcached clusters and its topic, and the coverage rises from 4 parties of 63 to 24, a little over a third. The gain stops at the network. A gossip cluster speaks its own protocol, which the instrument does not parse. A file reread from a volume is no network call. And a shared CPU leaves no packet at all.

<div style="margin:1.5em 0;">
<canvas id="diagram-servicegraph" role="img" aria-label="Two panels. First, a service graph from Mimir's spans: the distributor and the querier above the ingester, with an arrow from the distributor to the ingester labeled the topic, as a call, because the spans draw the topic between them as a call, and an arrow from the querier to the ingester for its queries. No medium is drawn. Second, the register for the same three components and three media, by instrument: the Kafka topic, drawn as its brokers, joined to the distributor and the ingester, and the blocks bucket, drawn as its endpoint, joined to the ingester and the querier, by solid lines that eBPF instrumentation draws. The overrides file, reread by every process from a volume, is crossed out and joined to all three by dashed lines that no instrument draws." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-servicegraph');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.42,"bp":600,"cols":2,"nmax":400,"ph":280,"legend":[["comp","a component"],["med","a medium"],["off","a medium no instrument draws"],["dash","a touch no instrument records"]],"panels":[{"title":"Mimir's spans","sub":"a service graph: the calls only","nodes":[{"id":"d","k":"comp","label":"Distributor","x":0.14,"y":0.0},{"id":"q","k":"comp","label":"Querier","x":0.86,"y":0.0},{"id":"i","k":"comp","label":"Ingester","x":0.5,"y":1.0}],"edges":[{"a":"d","b":"i","k":"arrow","label":"the topic,|as a call"},{"a":"q","b":"i","k":"arrow","label":"queries"}],"result":"no medium is a node"},{"title":"The register, by instrument","sub":"solid: eBPF draws it, dashed: nothing does","nodes":[{"id":"d","k":"comp","label":"Distributor","x":0.12,"y":0.5},{"id":"i","k":"comp","label":"Ingester","x":0.5,"y":0.5},{"id":"q","k":"comp","label":"Querier","x":0.88,"y":0.5},{"id":"t","k":"med","label":"Kafka topic","x":0.31,"y":1.0,"l2":"its brokers"},{"id":"b","k":"med","label":"Blocks bucket","x":0.69,"y":1.0,"l2":"its endpoint"},{"id":"o","k":"med","label":"Overrides file","x":0.5,"y":0.0,"l2":"reread from a volume","w":0.5,"off":true}],"edges":[{"a":"d","b":"t","k":"line","label":""},{"a":"i","b":"t","k":"line","label":""},{"a":"i","b":"b","k":"line","label":""},{"a":"q","b":"b","k":"line","label":""},{"a":"d","b":"o","k":"dash","label":""},{"a":"i","b":"o","k":"dash","label":""},{"a":"q","b":"o","k":"dash","label":""}],"result":"four of seven parties seen, the file by none"}]};
var dark=function(){return window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;};
function pal(){return dark()?{bg:'#1e1e1e',ink:'#e6e6e6',sub:'#a9b1b6',comp:'#d4d1cc',compFill:'#262626',med:'#c4b5fd',medFill:'#2e2650',edge:'#b0bec5',rule:'#33383a'}:{bg:'#ffffff',ink:'#1f2937',sub:'#5f6b73',comp:'#1f2937',compFill:'#ffffff',med:'#7c3aed',medFill:'#f3f0ff',edge:'#6b7280',rule:'#e8e5e1'};}
function F(size,bold){return (bold?'bold ':'')+size+'px sans-serif';}
function fit(s,maxW,size,bold){var f=size;while(f>8){ctx.font=F(f,bold);if(ctx.measureText(s).width<=maxW)break;f--;}return F(f,bold);}
function T(s,x,y,al,col,font){ctx.font=font;ctx.fillStyle=col;ctx.textAlign=al;ctx.textBaseline='middle';ctx.fillText(s,Math.round(x),Math.round(y));}
function rr(x,y,w,h,r){r=Math.min(r,h/2,w/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.arc(x+w-r,y+r,r,-Math.PI/2,0);ctx.lineTo(x+w,y+h-r);ctx.arc(x+w-r,y+h-r,r,0,Math.PI/2);ctx.lineTo(x+r,y+h);ctx.arc(x+r,y+h-r,r,Math.PI/2,Math.PI);ctx.lineTo(x,y+r);ctx.arc(x+r,y+r,r,Math.PI,1.5*Math.PI);ctx.closePath();}
function head(x,y,a,col){var s=8;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-s*Math.cos(a-0.42),y-s*Math.sin(a-0.42));ctx.lineTo(x-s*Math.cos(a+0.42),y-s*Math.sin(a+0.42));ctx.closePath();ctx.fill();}
function exit(b,dx,dy){var m=3,t;if(b.n.k==='med'){var r=b.h/2,a=Math.max(0,b.w/2-r),ty=dy?r/Math.abs(dy):1e9;if(Math.abs(dx*ty)<=a){t=ty;}else{var cx=dx>0?a:-a,dc=dx*cx;t=dc+Math.sqrt(Math.max(0,dc*dc-cx*cx+r*r));}t+=m;}else{var tx=dx?(b.w/2+m)/Math.abs(dx):1e9,tz=dy?(b.h/2+m)/Math.abs(dy):1e9;t=Math.min(tx,tz);}return [b.cx+dx*t,b.cy+dy*t];}
function boxes(p,px,py,pw,ph,P){var top=50,bot=30,inset=21,dh=ph-top-bot-2*inset,B={};p.nodes.forEach(function(n){var maxW=(n.w||G.nw)*pw,f1=fit(n.label,maxW-14,12,true);ctx.font=f1;var w=ctx.measureText(n.label).width;var f2=null;if(n.l2){f2=fit(n.l2,maxW-14,11,false);ctx.font=f2;w=Math.max(w,ctx.measureText(n.l2).width);}w=Math.min(maxW,w+18);var h=n.l2?38:26;B[n.id]={cx:Math.max(px+w/2+1,Math.min(px+pw-w/2-1,px+n.x*pw)),cy:py+top+inset+n.y*dh,w:w,h:h,n:n,f1:f1,f2:f2};});return B;}
function panel(i,px,py,pw,ph,P){var p=G.panels[i],B=boxes(p,px,py,pw,ph,P);
T(p.title,px+pw/2,py+12,'center',P.ink,fit(p.title,pw-8,13,true));T(p.sub,px+pw/2,py+30,'center',P.sub,fit(p.sub,pw-8,11,false));
var labels=[];p.edges.forEach(function(e){var a=B[e.a],b=B[e.b],dx=b.cx-a.cx,dy=b.cy-a.cy,d=Math.sqrt(dx*dx+dy*dy);dx/=d;dy/=d;var s=exit(a,dx,dy),t=exit(b,-dx,-dy);
ctx.strokeStyle=P.edge;ctx.lineWidth=1.6;ctx.setLineDash(e.k==='dash'?[5,4]:[]);ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(t[0],t[1]);ctx.stroke();ctx.setLineDash([]);
var ang=Math.atan2(t[1]-s[1],t[0]-s[0]);if(e.k==='arrow'||e.k==='both'){head(t[0],t[1],ang,P.edge);}if(e.k==='both'){head(s[0],s[1],ang+Math.PI,P.edge);}
if(e.label){var f=e.t===undefined?0.5:e.t;labels.push([e.label,s[0]+(t[0]-s[0])*f,s[1]+(t[1]-s[1])*f]);}});
p.nodes.forEach(function(n){var b=B[n.id],med=n.k==='med';rr(b.cx-b.w/2,b.cy-b.h/2,b.w,b.h,med?b.h/2:6);ctx.fillStyle=med?P.medFill:P.compFill;ctx.fill();ctx.lineWidth=med?2.2:1.6;ctx.strokeStyle=med?P.med:(n.off?P.sub:P.comp);ctx.setLineDash(n.off?[4,3]:[]);ctx.stroke();ctx.setLineDash([]);
if(n.l2){T(n.label,b.cx,b.cy-8,'center',P.ink,b.f1);T(n.l2,b.cx,b.cy+9,'center',P.sub,b.f2);}else{T(n.label,b.cx,b.cy,'center',P.ink,b.f1);}if(n.off){ctx.strokeStyle=P.sub;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(b.cx-b.w/2+5,b.cy+b.h/2-5);ctx.lineTo(b.cx+b.w/2-5,b.cy-b.h/2+5);ctx.stroke();}});
labels.forEach(function(l){var lines=l[0].split('|'),f=F(11,false);ctx.font=f;var w=0;lines.forEach(function(s){w=Math.max(w,ctx.measureText(s).width);});var h=14*lines.length;ctx.fillStyle=P.bg;ctx.fillRect(l[1]-w/2-3,l[2]-h/2-1,w+6,h+2);lines.forEach(function(s,k){T(s,l[1],l[2]-h/2+7+14*k,'center',P.sub,f);});});
T(p.result,px+pw/2,py+ph-10,'center',P.ink,fit(p.result,pw-8,12,true));}
function legend(y,W,pad,P,dry){var x=pad,rows=1;G.legend.forEach(function(it){var f=F(11,false);ctx.font=f;var tw=ctx.measureText(it[1]).width;if(x>pad&&x+28+tw>W-pad){x=pad;y+=20;rows++;}if(!dry){var ek={line:1,dash:1,arrow:1,both:1}[it[0]]?it[0]:null;if(ek){ctx.strokeStyle=P.edge;ctx.lineWidth=1.6;ctx.setLineDash(ek==='dash'?[5,4]:[]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+22,y);ctx.stroke();ctx.setLineDash([]);if(ek==='arrow'||ek==='both'){head(x+22,y,0,P.edge);}if(ek==='both'){head(x,y,Math.PI,P.edge);}}else{var med=it[0]==='med',off=it[0]==='off';rr(x,y-7,22,14,med?7:3);ctx.fillStyle=med?P.medFill:P.compFill;ctx.fill();ctx.lineWidth=med?2:1.4;ctx.strokeStyle=med?P.med:(off?P.sub:P.comp);ctx.setLineDash(off?[4,3]:[]);ctx.stroke();ctx.setLineDash([]);if(off){ctx.beginPath();ctx.moveTo(x+4,y+5);ctx.lineTo(x+18,y-5);ctx.stroke();}}T(it[1],x+28,y,'left',P.sub,f);}x+=28+tw+18;});return rows;}
function draw(){var W=cv.clientWidth;if(W<10)return;var P=pal(),pad=8,gap=18,n=G.panels.length,cols=W>=G.bp?Math.min(n,G.cols):1,rows=Math.ceil(n/cols);
var pw=cols>1?(W-2*pad-(cols-1)*gap)/cols:Math.min(W-2*pad,G.nmax),ph=G.ph;
var lh=20*legend(0,W,pad,P,true);var H=rows*ph+(rows-1)*gap+lh+14;cv.style.height=H+'px';if(cv.clientHeight&&cv.clientHeight!==H){cv.style.height=(2*H-cv.clientHeight)+'px';}
var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.fillStyle=P.bg;ctx.fillRect(0,0,W,H);
for(var i=0;i<n;i++){var c=i%cols,r=Math.floor(i/cols),px=cols>1?pad+c*(pw+gap):(W-pw)/2,py=r*(ph+gap);
if(i>0){ctx.fillStyle=P.rule;if(c>0)ctx.fillRect(Math.round(px-gap/2),py+8,1,ph-8);else ctx.fillRect(pad,Math.round(py-gap/2),W-2*pad,1);}panel(i,px,py,pw,ph,P);}
legend(rows*ph+(rows-1)*gap+12,W,pad,P,false);}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',draw);}else{draw();}
window.addEventListener('load',draw);window.addEventListener('resize',draw);
var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
<figcaption>A service graph keeps the components and their calls and drops the media between them. In the register these three media join seven parties. Mimir's spans draw the topic as an arrow from writer to reader and the bucket and the overrides not at all. eBPF instrumentation brings back the media behind network calls, the topic's brokers and the bucket's endpoint, and the overrides file, which every process rereads from a volume, stays absent from every instrument.</figcaption>
</div>

## A Medium Is a Latent Common Cause

The instruments above recover structure. Root-cause analysis uses telemetry for a narrower question: when something goes wrong, which part is to blame. A method for microservices ranks services, or their metrics, by how likely each is to be the origin of the anomalies an operator sees. The candidates are the nodes of the service graph. When the fault sits in a medium, the right answer lies outside that set.

<span id="latent-common-cause"></span>

{{ layer(n=1, type="Bound", id="latent-why") }}Causal discovery has a vocabulary for that situation. A variable that causes two others and is not measured is a latent common cause, and the two variables it drives stay dependent whatever measured set an analysis conditions on. The {% term(url="#latent-common-cause", def="Fast Causal Inference, a causal discovery algorithm that allows latent common causes and marks an adjacency it attributes to one with an arrowhead at each end.") %}FCI{% end %} algorithm, from Spirtes, Glymour and Scheines, was built for exactly this case{{ cite(ref="4", title="Spirtes, P., Glymour, C. & Scheines, R. (2000). Causation, Prediction, and Search, 2nd edition, MIT Press") }}. It allows latent common causes, and it marks an adjacency it can attribute to one with an arrowhead at each end. A medium whose state nobody measures is such a cause for the anomalies of its parties.

<span id="def-7"></span>
<details>
<summary>Definition 7 (Anomaly Model of a Medium): each component's anomaly has three kinds of cause, its own measured load, the state of every medium it touches and the anomalies of the components it calls, plus a noise that reaches no other component, and no medium's state is measured</summary>

**Definition 7** (Anomaly Model of a Medium). *Each component {% katex() %}c{% end %} has an anomaly {% katex() %}a_c{% end %}, the deviation its telemetry shows, and a measured cause {% katex() %}L_c{% end %}, such as its offered load, that acts on {% katex() %}a_c{% end %} alone. Each medium {% katex() %}m{% end %} has a state {% katex() %}x_m{% end %} that acts on the anomalies of its parties {% katex() %}P_m{% end %}. A call from {% katex() %}c{% end %} to {% katex() %}d{% end %} adds the effect of {% katex() %}a_d{% end %} on {% katex() %}a_c{% end %}, and a noise {% katex() %}\xi_c{% end %} acts on {% katex() %}a_c{% end %} alone. The measured variables are every {% katex() %}a_c{% end %} and {% katex() %}L_c{% end %}, and no {% katex() %}x_m{% end %}. The calls form no cycle, and the measured causes, the medium states and the noises have no causes in the model and are mutually independent, so the model is a causal graph without cycles whose distribution factors along it.*

{% katex(block=true) %}
\begin{aligned}
a_c &= f_c\Bigl(L_c,\ \bigl(x_m\bigr)_{m \,:\, c \in P_m},\ \bigl(a_d\bigr)_{d \,:\, c \to d},\ \xi_c\Bigr) \\[6pt]
\mathcal{V} &= \bigl\{ a_c,\, L_c : c \in C \bigr\}
\end{aligned}
{% end %}

where:

* {% katex() %}a_c{% end %}: what an operator's dashboard shows for {% katex() %}c{% end %}, such as the deviation of its error rate or tail latency from normal
* {% katex() %}L_c{% end %}: a cause measured for {% katex() %}c{% end %} that reaches no other component except through {% katex() %}a_c{% end %}
* {% katex() %}x_m{% end %}: the medium's state in the sense of Definition 3 of [What an Arrow Carries](@/blog/2026-12-13/index.md#def-3), unmeasured
* {% katex() %}\xi_c{% end %}: the part of {% katex() %}a_c{% end %} no other variable explains, unmeasured
* {% katex() %}f_c{% end %}: how the causes combine into {% katex() %}a_c{% end %}, left unspecified
* {% katex() %}c \to d{% end %}: component {% katex() %}c{% end %} calls component {% katex() %}d{% end %}
* {% katex() %}\mathcal{V}{% end %}: the measured variables, which hold no {% katex() %}x_m{% end %}

</details>

<span id="prop-5"></span>
<details>
<summary>Proposition 5 (A Medium Is a Latent Common Cause): two parties of an unmeasured medium that do not call each other stay joined in what causal discovery returns, marked as sharing a cause outside the data, so the medium comes back as a group of its parties and never by its name</summary>

**Proposition 5** (A Medium Is a Latent Common Cause). *Take a medium {% katex() %}m{% end %} under Definition 7 and two of its parties {% katex() %}c, d{% end %} with no directed path between {% katex() %}a_c{% end %} and {% katex() %}a_d{% end %}: neither calls the other, directly or through other components. Assume the joint distribution is {% term(url="#prop-5", def="The assumption that every independence in the data comes from the structure of the causal graph, so that no two effects cancel exactly.") %}faithful{% end %} to the causal graph, and FCI is given a correct test of conditional independence. Then FCI keeps {% katex() %}a_c{% end %} and {% katex() %}a_d{% end %} adjacent and marks the edge {% katex() %}a_c \leftrightarrow a_d{% end %}, its mark for a latent common cause. Every pair of parties of {% katex() %}m{% end %} with no directed path between them is marked the same way, so the medium appears as a group of parties joined by such edges.*

{% katex(block=true) %}
\begin{aligned}
c, d \in P_m &\text{ and no directed path between } a_c \text{ and } a_d \\[4pt]
&\Longrightarrow\;\; a_c \leftrightarrow a_d \ \text{ in the graph FCI returns}
\end{aligned}
{% end %}

where:

* {% katex() %}a_c \leftrightarrow a_d{% end %}: an edge with an arrowhead at each end, which says that neither variable is an ancestor of the other

*Proof.* **Adjacency.** The path {% katex() %}a_c \leftarrow x_m \rightarrow a_d{% end %} has no {% term(url="#prop-5", def="A variable on a path into which both of its neighbors on the path point. A path through a collider is blocked unless the collider or something it causes is conditioned on.") %}collider{% end %}, and its middle variable {% katex() %}x_m{% end %} is unmeasured, so no set of measured variables blocks it. By faithfulness, {% katex() %}a_c{% end %} and {% katex() %}a_d{% end %} stay dependent given every measured set, so FCI keeps them adjacent.

**Unshielded non-adjacency.** Load {% katex() %}L_c{% end %} directly causes {% katex() %}a_c{% end %}, so the two are adjacent. Every path from {% katex() %}L_c{% end %} to {% katex() %}a_d{% end %} enters {% katex() %}a_c{% end %} first, its only child. From there, the path either turns back through a parent of {% katex() %}a_c{% end %}, making {% katex() %}a_c{% end %} a collider, or follows children of {% katex() %}a_c{% end %} and turns back before reaching {% katex() %}a_d{% end %}, creating a later collider because {% katex() %}a_c{% end %} has no directed path to {% katex() %}a_d{% end %}. The empty set therefore blocks every path between {% katex() %}L_c{% end %} and {% katex() %}a_d{% end %} and separates them.

**Double orientation.** Conditioning on {% katex() %}a_c{% end %} opens the collider on {% katex() %}L_c \rightarrow a_c \leftarrow x_m \rightarrow a_d{% end %}, so no separating set for {% katex() %}(L_c, a_d){% end %} contains {% katex() %}a_c{% end %}. Because the triple {% katex() %}L_c, a_c, a_d{% end %} is unshielded with {% katex() %}a_c{% end %} outside the separating set, FCI orients an arrowhead at {% katex() %}a_c{% end %} on the edge from {% katex() %}a_d{% end %}. Applying the symmetric argument to {% katex() %}L_d{% end %} places an arrowhead at {% katex() %}a_d{% end %}, yielding {% katex() %}a_c \leftrightarrow a_d{% end %}. FCI is sound under faithfulness and correct conditional independence tests, and applying the argument to every non-ancestral pair in {% katex() %}P_m{% end %} yields the claim. {% katex() %}\square{% end %}

</details>

<div style="margin:1.5em 0;">
<canvas id="diagram-latent" role="img" aria-label="Two panels with every variable in the same place. First, the system of Definition 7: a measured load on each of three components, c, d and e, points to that component's anomaly, and the medium state in the middle, which nobody measures, points to all three anomalies. No arrow joins two anomalies. Second, what FCI returns: the same loads point to the same anomalies, the medium state is crossed out as absent from the data, and every two anomalies are joined by one edge with an arrowhead at each end." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-latent');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.3,"bp":700,"cols":2,"nmax":400,"ph":400,"legend":[["comp","a measured variable"],["med","the medium's state"],["off","a variable the data lacks"],["arrow","a cause"],["both","FCI's mark: a cause outside the data"]],"panels":[{"title":"The system","sub":"Definition 7: one state, three parties","nodes":[{"id":"lc","k":"comp","label":"Load on c","x":0.15,"y":0.0},{"id":"le","k":"comp","label":"Load on e","x":0.85,"y":0.0},{"id":"ld","k":"comp","label":"Load on d","x":0.12,"y":1.0},{"id":"ac","k":"comp","label":"Anomaly of c","x":0.15,"y":0.36},{"id":"ae","k":"comp","label":"Anomaly of e","x":0.85,"y":0.36},{"id":"ad","k":"comp","label":"Anomaly of d","x":0.5,"y":1.0},{"id":"x","k":"med","label":"Medium state","x":0.5,"y":0.48,"l2":"unmeasured","w":0.4}],"edges":[{"a":"lc","b":"ac","k":"arrow","label":""},{"a":"le","b":"ae","k":"arrow","label":""},{"a":"ld","b":"ad","k":"arrow","label":""},{"a":"x","b":"ac","k":"arrow","label":""},{"a":"x","b":"ae","k":"arrow","label":""},{"a":"x","b":"ad","k":"arrow","label":""}],"result":"no call joins two parties"},{"title":"What FCI returns","sub":"Proposition 5: both ends of every pair marked","nodes":[{"id":"lc","k":"comp","label":"Load on c","x":0.15,"y":0.0},{"id":"le","k":"comp","label":"Load on e","x":0.85,"y":0.0},{"id":"ld","k":"comp","label":"Load on d","x":0.12,"y":1.0},{"id":"ac","k":"comp","label":"Anomaly of c","x":0.15,"y":0.36},{"id":"ae","k":"comp","label":"Anomaly of e","x":0.85,"y":0.36},{"id":"ad","k":"comp","label":"Anomaly of d","x":0.5,"y":1.0},{"id":"x","k":"comp","label":"Medium state","x":0.5,"y":0.48,"l2":"not in the data","w":0.4,"off":true}],"edges":[{"a":"lc","b":"ac","k":"arrow","label":""},{"a":"le","b":"ae","k":"arrow","label":""},{"a":"ld","b":"ad","k":"arrow","label":""},{"a":"ac","b":"ae","k":"both","label":""},{"a":"ae","b":"ad","k":"both","label":""},{"a":"ad","b":"ac","k":"both","label":""}],"result":"a group of parties, never a name"}]};
var dark=function(){return window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;};
function pal(){return dark()?{bg:'#1e1e1e',ink:'#e6e6e6',sub:'#a9b1b6',comp:'#d4d1cc',compFill:'#262626',med:'#c4b5fd',medFill:'#2e2650',edge:'#b0bec5',rule:'#33383a'}:{bg:'#ffffff',ink:'#1f2937',sub:'#5f6b73',comp:'#1f2937',compFill:'#ffffff',med:'#7c3aed',medFill:'#f3f0ff',edge:'#6b7280',rule:'#e8e5e1'};}
function F(size,bold){return (bold?'bold ':'')+size+'px sans-serif';}
function fit(s,maxW,size,bold){var f=size;while(f>8){ctx.font=F(f,bold);if(ctx.measureText(s).width<=maxW)break;f--;}return F(f,bold);}
function T(s,x,y,al,col,font){ctx.font=font;ctx.fillStyle=col;ctx.textAlign=al;ctx.textBaseline='middle';ctx.fillText(s,Math.round(x),Math.round(y));}
function rr(x,y,w,h,r){r=Math.min(r,h/2,w/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.arc(x+w-r,y+r,r,-Math.PI/2,0);ctx.lineTo(x+w,y+h-r);ctx.arc(x+w-r,y+h-r,r,0,Math.PI/2);ctx.lineTo(x+r,y+h);ctx.arc(x+r,y+h-r,r,Math.PI/2,Math.PI);ctx.lineTo(x,y+r);ctx.arc(x+r,y+r,r,Math.PI,1.5*Math.PI);ctx.closePath();}
function head(x,y,a,col){var s=8;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-s*Math.cos(a-0.42),y-s*Math.sin(a-0.42));ctx.lineTo(x-s*Math.cos(a+0.42),y-s*Math.sin(a+0.42));ctx.closePath();ctx.fill();}
function exit(b,dx,dy){var m=3,t;if(b.n.k==='med'){var r=b.h/2,a=Math.max(0,b.w/2-r),ty=dy?r/Math.abs(dy):1e9;if(Math.abs(dx*ty)<=a){t=ty;}else{var cx=dx>0?a:-a,dc=dx*cx;t=dc+Math.sqrt(Math.max(0,dc*dc-cx*cx+r*r));}t+=m;}else{var tx=dx?(b.w/2+m)/Math.abs(dx):1e9,tz=dy?(b.h/2+m)/Math.abs(dy):1e9;t=Math.min(tx,tz);}return [b.cx+dx*t,b.cy+dy*t];}
function boxes(p,px,py,pw,ph,P){var top=50,bot=30,inset=21,dh=ph-top-bot-2*inset,B={};p.nodes.forEach(function(n){var maxW=(n.w||G.nw)*pw,f1=fit(n.label,maxW-14,12,true);ctx.font=f1;var w=ctx.measureText(n.label).width;var f2=null;if(n.l2){f2=fit(n.l2,maxW-14,11,false);ctx.font=f2;w=Math.max(w,ctx.measureText(n.l2).width);}w=Math.min(maxW,w+18);var h=n.l2?38:26;B[n.id]={cx:Math.max(px+w/2+1,Math.min(px+pw-w/2-1,px+n.x*pw)),cy:py+top+inset+n.y*dh,w:w,h:h,n:n,f1:f1,f2:f2};});return B;}
function panel(i,px,py,pw,ph,P){var p=G.panels[i],B=boxes(p,px,py,pw,ph,P);
T(p.title,px+pw/2,py+12,'center',P.ink,fit(p.title,pw-8,13,true));T(p.sub,px+pw/2,py+30,'center',P.sub,fit(p.sub,pw-8,11,false));
var labels=[];p.edges.forEach(function(e){var a=B[e.a],b=B[e.b],dx=b.cx-a.cx,dy=b.cy-a.cy,d=Math.sqrt(dx*dx+dy*dy);dx/=d;dy/=d;var s=exit(a,dx,dy),t=exit(b,-dx,-dy);
ctx.strokeStyle=P.edge;ctx.lineWidth=1.6;ctx.setLineDash(e.k==='dash'?[5,4]:[]);ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(t[0],t[1]);ctx.stroke();ctx.setLineDash([]);
var ang=Math.atan2(t[1]-s[1],t[0]-s[0]);if(e.k==='arrow'||e.k==='both'){head(t[0],t[1],ang,P.edge);}if(e.k==='both'){head(s[0],s[1],ang+Math.PI,P.edge);}
if(e.label){var f=e.t===undefined?0.5:e.t;labels.push([e.label,s[0]+(t[0]-s[0])*f,s[1]+(t[1]-s[1])*f]);}});
p.nodes.forEach(function(n){var b=B[n.id],med=n.k==='med';rr(b.cx-b.w/2,b.cy-b.h/2,b.w,b.h,med?b.h/2:6);ctx.fillStyle=med?P.medFill:P.compFill;ctx.fill();ctx.lineWidth=med?2.2:1.6;ctx.strokeStyle=med?P.med:(n.off?P.sub:P.comp);ctx.setLineDash(n.off?[4,3]:[]);ctx.stroke();ctx.setLineDash([]);
if(n.l2){T(n.label,b.cx,b.cy-8,'center',P.ink,b.f1);T(n.l2,b.cx,b.cy+9,'center',P.sub,b.f2);}else{T(n.label,b.cx,b.cy,'center',P.ink,b.f1);}if(n.off){ctx.strokeStyle=P.sub;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(b.cx-b.w/2+5,b.cy+b.h/2-5);ctx.lineTo(b.cx+b.w/2-5,b.cy-b.h/2+5);ctx.stroke();}});
labels.forEach(function(l){var lines=l[0].split('|'),f=F(11,false);ctx.font=f;var w=0;lines.forEach(function(s){w=Math.max(w,ctx.measureText(s).width);});var h=14*lines.length;ctx.fillStyle=P.bg;ctx.fillRect(l[1]-w/2-3,l[2]-h/2-1,w+6,h+2);lines.forEach(function(s,k){T(s,l[1],l[2]-h/2+7+14*k,'center',P.sub,f);});});
T(p.result,px+pw/2,py+ph-10,'center',P.ink,fit(p.result,pw-8,12,true));}
function legend(y,W,pad,P,dry){var x=pad,rows=1;G.legend.forEach(function(it){var f=F(11,false);ctx.font=f;var tw=ctx.measureText(it[1]).width;if(x>pad&&x+28+tw>W-pad){x=pad;y+=20;rows++;}if(!dry){var ek={line:1,dash:1,arrow:1,both:1}[it[0]]?it[0]:null;if(ek){ctx.strokeStyle=P.edge;ctx.lineWidth=1.6;ctx.setLineDash(ek==='dash'?[5,4]:[]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+22,y);ctx.stroke();ctx.setLineDash([]);if(ek==='arrow'||ek==='both'){head(x+22,y,0,P.edge);}if(ek==='both'){head(x,y,Math.PI,P.edge);}}else{var med=it[0]==='med',off=it[0]==='off';rr(x,y-7,22,14,med?7:3);ctx.fillStyle=med?P.medFill:P.compFill;ctx.fill();ctx.lineWidth=med?2:1.4;ctx.strokeStyle=med?P.med:(off?P.sub:P.comp);ctx.setLineDash(off?[4,3]:[]);ctx.stroke();ctx.setLineDash([]);if(off){ctx.beginPath();ctx.moveTo(x+4,y+5);ctx.lineTo(x+18,y-5);ctx.stroke();}}T(it[1],x+28,y,'left',P.sub,f);}x+=28+tw+18;});return rows;}
function draw(){var W=cv.clientWidth;if(W<10)return;var P=pal(),pad=8,gap=18,n=G.panels.length,cols=W>=G.bp?Math.min(n,G.cols):1,rows=Math.ceil(n/cols);
var pw=cols>1?(W-2*pad-(cols-1)*gap)/cols:Math.min(W-2*pad,G.nmax),ph=G.ph;
var lh=20*legend(0,W,pad,P,true);var H=rows*ph+(rows-1)*gap+lh+14;cv.style.height=H+'px';if(cv.clientHeight&&cv.clientHeight!==H){cv.style.height=(2*H-cv.clientHeight)+'px';}
var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.fillStyle=P.bg;ctx.fillRect(0,0,W,H);
for(var i=0;i<n;i++){var c=i%cols,r=Math.floor(i/cols),px=cols>1?pad+c*(pw+gap):(W-pw)/2,py=r*(ph+gap);
if(i>0){ctx.fillStyle=P.rule;if(c>0)ctx.fillRect(Math.round(px-gap/2),py+8,1,ph-8);else ctx.fillRect(pad,Math.round(py-gap/2),W-2*pad,1);}panel(i,px,py,pw,ph,P);}
legend(rows*ph+(rows-1)*gap+12,W,pad,P,false);}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',draw);}else{draw();}
window.addEventListener('load',draw);window.addEventListener('resize',draw);
var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
<figcaption>A medium nobody measures is a latent common cause of its parties' anomalies. In the first panel the medium's state acts on three parties that never call each other, and a measured load acts on each party alone. FCI sees the loads and the anomalies and never the state. By Proposition 5 it keeps every two anomalies adjacent and puts an arrowhead at each end, its mark for a cause outside the data, so the medium comes back as a group of components and never as a name.</figcaption>
</div>

> Two neighbors lose hot water on the same mornings. Neither house is connected to the other, and a plumber who checks each one finds its heater sound. Set side by side, the two records of cold mornings say the houses share a cause, and they cannot say what it is, because the pressure in the town's water main is metered in neither house. A plumber who ranks the houses by how often they ran cold will name one of them. The water main is the medium, the cold mornings are the anomalies, and a gauge on the main is the only record that names it.

{{ layer(n=1, type="Bound", id="prop5-conditions") }}The conditions carry the result, and each can fail in practice. Faithfulness fails when two effects cancel. A correct test of independence needs enough samples, and incidents are rare. A party that calls another party of the same medium has a directed path to it, and the edge between them loses the arrowhead on the caller's side. In Mimir that is common: queriers call ingesters and share the overrides with them. And the measured cause of each party must reach no other component, which offered load does only when tenants' traffic is independent across components.

{{ layer(n=2, type="Fit", id="prop5-content") }}The proposition says what a good analysis of telemetry can return for a medium it does not measure: a group of components, joined by marks that say their anomalies share a cause none of them is. It cannot return the medium's name, since no measured variable stands for it, and it cannot return one component. A method that ranks components returns one by construction. When the fault sits in a medium its best possible answer is one of the medium's parties. Which party depends on its scoring. A method that walks the service graph favors components central in that graph, and the graph it walks is the {% term(url="@/blog/2026-12-13/index.md#the-projection-every-arrow-makes", def="The graph that joins every two components sharing a medium. Many different sets of media draw the same projection.") %}projection{% end %}.

{{ layer(n=2, type="Fit", id="prop5-register") }}The register can turn the group into a name. Every registered medium can enter the candidate set of root-cause analysis, scored by the joint anomaly of its parties. A medium whose parties are all anomalous while the components that share no medium with them are quiet scores high, and the register supplies the name the telemetry lacks. The register's rule for blame needs no causal discovery, only the list of parties that the register of [What an Arrow Carries](@/blog/2026-12-13/index.md) already keeps. Whether a score on the parties' symptoms is enough to pick the right medium is what the runs below test.

<span id="episodes"></span>

{{ layer(n=3, type="Estimate", id="episodes") }}How many incidents count as enough has a closed form in the simplest version of Definition 7. Let each anomaly be a linear sum of Gaussian causes, with the medium's state a share {% katex() %}s{% end %} of each party's variance, the load measured for that party a share 0.3 and independent noise the rest, and take two parties that do not call each other. FCI keeps the pair joined only if every test of their independence rejects, given nothing, given either load and given both. On these four variables those four tests decide whether FCI keeps the pair adjacent, so the seeded runs below apply them directly and leave orientation aside. The loads explain part of each anomaly, so conditioning on them raises the correlation, from 0.10 to 0.12 and 0.14 at {% katex() %}s = 0.1{% end %}. The test given nothing sees the weakest correlation, {% katex() %}s{% end %} itself, and it is the one that fails first. With {% term(url="#episodes", def="The transform artanh r of a sample correlation r, which makes its sampling distribution close to normal, with a variance of one over three less than the number of samples.") %}Fisher's z-transform{% end %} of the sample correlation, the test Kalisch and Bühlmann analyze for the PC algorithm{{ cite(ref="5", title="Kalisch, M. & Bühlmann, P. (2007). Estimating High-Dimensional Directed Acyclic Graphs with the PC-Algorithm, Journal of Machine Learning Research 8, Section 2.2.2") }}, that test reaches a {% term(url="#episodes", def="The chance that a test of independence rejects when the dependence it tests is really there.") %}power{% end %} of 0.8 at level 0.05 after

{% katex(block=true) %}
n = \left\lceil \left( \frac{z_{0.975} + z_{0.8}}{\operatorname{artanh} s} \right)^2 + 3 \right\rceil
{% end %}

where:

* {% katex() %}n{% end %}: episodes, each an incident with the medium in a new state, rounded up to a whole count
* {% katex() %}s{% end %}: the share of each party's anomaly variance that the medium drives, which is also the correlation of the two anomalies
* {% katex() %}z_{0.975}, z_{0.8}{% end %}: standard normal quantiles, 1.96 and 0.84
* {% katex() %}\operatorname{artanh}{% end %}: Fisher's z-transform

A medium that drives a tenth of its parties' anomalies needs 783 episodes, a fifth needs 194, a share of 0.3 needs 85 and half needs 30. Seeded draws agree with the formula. In 2,000 samples at each of those counts, every test rejected and FCI kept the pair in 78% to 81% of them, a little under the power because a conditional test can miss as well. At a quarter of each count the share fell to between 11% and 20%.

<div style="margin:1.5em 0;">
<canvas id="chart-episodes" role="img" aria-label="Line chart with a log x axis. The x axis is the number of episodes, from 5 to 3,200. The y axis is the share of samples in which an independence test finds the dependence between two parties of a medium, from 0 to 100 percent. One curve per share of the parties' anomaly that the medium drives, from 0.1 to 0.5, gives the power of the test given nothing, and a dashed line marks a power of 0.8. The curves cross it at 30, 85, 194 and 783 episodes. Circles mark the shares of 2,000 seeded samples in which every test of the skeleton search rejected, so that FCI kept the pair, and they sit under the curves where the episodes are few and on them where they are many." style="width:100%;height:330px;display:block;"></canvas>
<figcaption>A medium that drives a small share of its parties' anomalies needs hundreds of incidents before causal discovery can see it. Each curve is the closed-form power of the test given nothing, which sees the weakest correlation, for one share of the anomaly the medium drives. At a power of 0.8, a share of 0.1 needs 783 episodes and a share of 0.5 needs 30. Circles are the shares of 2,000 seeded samples in which every test rejected and FCI kept the parties joined, 78% to 81% at the count.</figcaption>
<script>
(function(){var S={"id":"chart-episodes","h":330,"ml":[40,34],"mr":[12,16],"mt":24,"mb":42,"els":[{"t":"hline","y":0.8,"c":"g","dash":true},{"t":"line","pts":[[6,0.053],[7,0.055],[10,0.058],[13,0.062],[18,0.067],[24,0.075],[32,0.084],[42,0.096],[56,0.113],[75,0.136],[100,0.167],[133,0.208],[178,0.264],[237,0.336],[316,0.427],[422,0.537],[562,0.66],[750,0.783],[1000,0.887],[1334,0.955],[1778,0.988],[2371,0.998],[3162,1.0]],"c":"a","w":2},{"t":"line","pts":[[6,0.064],[7,0.069],[10,0.084],[13,0.098],[18,0.123],[24,0.153],[32,0.194],[42,0.245],[56,0.314],[75,0.405],[100,0.515],[133,0.637],[178,0.765],[237,0.873],[316,0.948],[422,0.986],[562,0.998],[750,1.0],[1000,1.0],[1334,1.0],[1778,1.0],[2371,1.0],[3162,1.0]],"c":"e","w":2},{"t":"line","pts":[[6,0.084],[7,0.095],[10,0.13],[13,0.165],[18,0.224],[24,0.294],[32,0.385],[42,0.489],[56,0.615],[75,0.747],[100,0.862],[133,0.942],[178,0.984],[237,0.997],[316,1.0],[422,1.0],[562,1.0],[750,1.0],[1000,1.0],[1334,1.0],[1778,1.0],[2371,1.0],[3162,1.0]],"c":"c","w":2},{"t":"line","pts":[[6,0.158],[7,0.196],[10,0.307],[13,0.412],[18,0.567],[24,0.711],[32,0.841],[42,0.929],[56,0.979],[75,0.997],[100,1.0],[133,1.0],[178,1.0],[237,1.0],[316,1.0],[422,1.0],[562,1.0],[750,1.0],[1000,1.0],[1334,1.0],[1778,1.0],[2371,1.0],[3162,1.0]],"c":"b","w":2},{"t":"pt","x":196,"y":0.204,"r":4,"c":"a","open":true},{"t":"pt","x":392,"y":0.472,"r":4,"c":"a","open":true},{"t":"pt","x":783,"y":0.785,"r":4,"c":"a","open":true},{"t":"pt","x":1174,"y":0.923,"r":4,"c":"a","open":true},{"t":"pt","x":1566,"y":0.978,"r":4,"c":"a","open":true},{"t":"pt","x":48,"y":0.198,"r":4,"c":"e","open":true},{"t":"pt","x":97,"y":0.435,"r":4,"c":"e","open":true},{"t":"pt","x":194,"y":0.786,"r":4,"c":"e","open":true},{"t":"pt","x":291,"y":0.925,"r":4,"c":"e","open":true},{"t":"pt","x":388,"y":0.972,"r":4,"c":"e","open":true},{"t":"pt","x":21,"y":0.176,"r":4,"c":"c","open":true},{"t":"pt","x":42,"y":0.434,"r":4,"c":"c","open":true},{"t":"pt","x":85,"y":0.784,"r":4,"c":"c","open":true},{"t":"pt","x":128,"y":0.936,"r":4,"c":"c","open":true},{"t":"pt","x":170,"y":0.986,"r":4,"c":"c","open":true},{"t":"pt","x":8,"y":0.113,"r":4,"c":"b","open":true},{"t":"pt","x":15,"y":0.405,"r":4,"c":"b","open":true},{"t":"pt","x":30,"y":0.809,"r":4,"c":"b","open":true},{"t":"pt","x":45,"y":0.947,"r":4,"c":"b","open":true},{"t":"pt","x":60,"y":0.985,"r":4,"c":"b","open":true},{"t":"txt","x":783,"y":0.8,"s":"s = 0.1, 783","n":"0.1","al":"right","bl":"bottom","dx":-9,"dy":-4,"c":"a"},{"t":"txt","x":194,"y":0.8,"s":"s = 0.2, 194","n":"0.2","al":"right","bl":"bottom","dx":-9,"dy":-4,"c":"e"},{"t":"txt","x":85,"y":0.8,"s":"s = 0.3, 85","n":"0.3","al":"right","bl":"bottom","dx":-9,"dy":-4,"c":"c"},{"t":"txt","x":30,"y":0.8,"s":"s = 0.5, 30","n":"0.5","al":"right","bl":"bottom","dx":-9,"dy":-4,"c":"b"},{"t":"txt","x":5,"y":0.8,"s":"power 0.8","n":"0.8","al":"left","bl":"bottom","dx":4,"dy":-3,"c":"sub"}],"X":{"lo":5,"hi":3200,"log":true,"ticks":[[10,"10"],[30,"30"],[100,"100"],[300,"300"],[1000,"1000"],[3000,"3000"]],"nticks":[[10,"10"],[100,"100"],[1000,"1000"]],"title":"episodes, each with the medium in a new state","ntitle":"episodes"},"Y":{"lo":0,"hi":1.0,"ticks":[[0.0,"0%"],[0.2,"20%"],[0.4,"40%"],[0.6,"60%"],[0.8,"80%"],[1.0,"100%"]],"title":"share of samples in which the pair stays joined","ntitle":"pair stays joined"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="episodes-reading") }}An incident counts as an episode only when the medium's state is drawn afresh, so each count is a count of incidents on one medium. A team that sees one incident a month on a medium waits two and a half years for 30 and 65 years for 783. Records of a few years can show a medium that drives half of its parties' anomalies, and a medium that drives a tenth stays out of reach of any record a team keeps. The linear Gaussian case is the one the test is built for. Other noise needs another test, and these counts are not claimed for it. The register's rule above needs none of these episodes, since it takes the parties from the register.

## Blame Under Media Faults

{{ layer(n=2, type="Fit", id="blame-setup") }}Ranking is weak even before media enter the question. A 2026 re-evaluation with realistic fault propagation ran 11 published methods on 1,430 validated failure cases, and their top-1 accuracy averaged 0.21, with the best at 0.37{{ cite(ref="6", title="Fang, A. and nine coauthors (2026). Rethinking the Evaluation of Microservice RCA with a Fault Propagation-Aware Benchmark, FSE 2026") }}. Its benchmark labels each failure with a cause that runs from a service down to the code inside it. A fault inside a shared medium, where the correct answer is no service, has no place in that scoring.

{{ layer(n=3, type="Estimate", id="blame-design") }}Cairn, this series' simulated backend built to Mimir's design, supplies such faults, with the right answer known. Each run injects one fault into one medium of version 6: every bucket request delayed by 0.4 seconds, twenty times its median first-byte latency, the metadata cache cut off from every process, one tenant's ingestion limit cut to a tenth in the runtime overrides, one zone cut off from the gossip cluster, and two of the log's three brokers lost. A CPU hog on one ingester's host is the control, a fault inside a component, and a run with no fault checks the threshold. The anomaly of each component is what its dashboard would show: the tail duration and failure count of the requests it serves and sends, each against the ten minutes before the fault. Three rankers read those anomalies. A random walk on the trace graph starts from the anomalous components and drifts toward the services they depend on. A magnitude ranking orders components by anomaly. The register's rule orders media by the mean anomaly of their parties.

{% katex(block=true) %}
\bar{a}_m = \frac{1}{|P_m|} \sum_{c \in P_m} a_c
{% end %}

where:

* {% katex() %}\bar{a}_m{% end %}: the score of medium {% katex() %}m{% end %}, and the rule ranks media by it
* {% katex() %}a_c{% end %}: the anomaly of party {% katex() %}c{% end %}, as in Definition 7

<span id="blame-results"></span>

{{ layer(n=3, type="Estimate", id="blame-results") }}The quiet run stayed under the threshold in every seed, its largest anomaly 2.5 against a threshold of 3. Four faults crossed it in all five seeds: the slow bucket, the cut-off cache, the lost brokers and the CPU hog. The limit cut and the zone cut left every component inside the quiet run's range. A push over the cut limit is refused with status 429, and the spans record that refusal as an answer. For the three media faults that showed, both node rankers put a party of the faulty medium first in every seed, 30 picks of 30. Under Proposition 5 that is the best a ranking of components can return, and on these faults the rankers returned it.

<div style="margin:1.5em 0;">
<canvas id="chart-blame" role="img" aria-label="Grouped bar chart. The x axis lists the faults: no fault, bucket slow, cache cut off, limit cut, zone cut, brokers lost, CPU hog. The y axis counts seeds out of 5. For each fault, four bars: seeds where some component crossed the anomaly threshold, seeds where the random walk put the fault's target first, a party of the faulty medium or the hogged component, seeds where the magnitude ranking did, and seeds where the register rule had the faulty medium among its first three. no fault: 0, 0, 0, 0. bucket slow: 5, 5, 5, 1. cache cut off: 5, 5, 5, 5. limit cut: 0, 0, 0, 0. zone cut: 0, 0, 0, 0. brokers lost: 5, 5, 5, 0. CPU hog: 5, 0, 0, 0." style="width:100%;height:330px;display:block;"></canvas>
<figcaption>Rankers of components named a party of every medium fault they saw, and missed the fault inside a component. Each group is one fault injected into Cairn in steady state, 5 seeds each, with a quiet run as the control and a CPU hog on one ingester's host as the fault inside a component. The register's rule put the faulty medium first in 0 of the 15 detected media faults and among its first three in 6. Of the 30 first picks the two node rankers made on those faults, 14 fell on the party of the faulty medium that touches the most media.</figcaption>
<script>
(function(){var S={"id":"chart-blame","h":330,"ml":[34,40],"mr":[10,16],"mt":28,"mb":48,"els":[{"t":"rect","x0":0.6352,"x1":0.7948,"y0":0,"y1":0.06,"c":"g","al":0.5},{"t":"rect","x0":0.8252,"x1":0.9848,"y0":0,"y1":0.06,"c":"b","al":0.5},{"t":"rect","x0":1.0151999999999999,"x1":1.1748,"y0":0,"y1":0.06,"c":"e","al":0.5},{"t":"rect","x0":1.2052,"x1":1.3648000000000002,"y0":0,"y1":0.06,"c":"c","al":0.5},{"t":"rect","x0":1.6351999999999998,"x1":1.7948,"y0":0,"y1":5,"c":"g","al":0.85},{"t":"rect","x0":1.8252,"x1":1.9848000000000001,"y0":0,"y1":5,"c":"b","al":0.85},{"t":"rect","x0":2.0152,"x1":2.1748000000000003,"y0":0,"y1":5,"c":"e","al":0.85},{"t":"rect","x0":2.2052,"x1":2.3648000000000002,"y0":0,"y1":1,"c":"c","al":0.85},{"t":"rect","x0":2.6351999999999998,"x1":2.7948,"y0":0,"y1":5,"c":"g","al":0.85},{"t":"rect","x0":2.8251999999999997,"x1":2.9848,"y0":0,"y1":5,"c":"b","al":0.85},{"t":"rect","x0":3.0152,"x1":3.1748000000000003,"y0":0,"y1":5,"c":"e","al":0.85},{"t":"rect","x0":3.2052,"x1":3.3648000000000002,"y0":0,"y1":5,"c":"c","al":0.85},{"t":"rect","x0":3.6351999999999998,"x1":3.7948,"y0":0,"y1":0.06,"c":"g","al":0.5},{"t":"rect","x0":3.8251999999999997,"x1":3.9848,"y0":0,"y1":0.06,"c":"b","al":0.5},{"t":"rect","x0":4.0152,"x1":4.174799999999999,"y0":0,"y1":0.06,"c":"e","al":0.5},{"t":"rect","x0":4.2052000000000005,"x1":4.3648,"y0":0,"y1":0.06,"c":"c","al":0.5},{"t":"rect","x0":4.6352,"x1":4.7947999999999995,"y0":0,"y1":0.06,"c":"g","al":0.5},{"t":"rect","x0":4.825200000000001,"x1":4.9848,"y0":0,"y1":0.06,"c":"b","al":0.5},{"t":"rect","x0":5.0152,"x1":5.174799999999999,"y0":0,"y1":0.06,"c":"e","al":0.5},{"t":"rect","x0":5.2052000000000005,"x1":5.3648,"y0":0,"y1":0.06,"c":"c","al":0.5},{"t":"rect","x0":5.6352,"x1":5.7947999999999995,"y0":0,"y1":5,"c":"g","al":0.85},{"t":"rect","x0":5.825200000000001,"x1":5.9848,"y0":0,"y1":5,"c":"b","al":0.85},{"t":"rect","x0":6.0152,"x1":6.174799999999999,"y0":0,"y1":5,"c":"e","al":0.85},{"t":"rect","x0":6.2052000000000005,"x1":6.3648,"y0":0,"y1":0.06,"c":"c","al":0.5},{"t":"rect","x0":6.6352,"x1":6.7947999999999995,"y0":0,"y1":5,"c":"g","al":0.85},{"t":"rect","x0":6.825200000000001,"x1":6.9848,"y0":0,"y1":0.06,"c":"b","al":0.5},{"t":"rect","x0":7.0152,"x1":7.174799999999999,"y0":0,"y1":0.06,"c":"e","al":0.5},{"t":"rect","x0":7.2052000000000005,"x1":7.3648,"y0":0,"y1":0.06,"c":"c","al":0.5},{"t":"txt","x":0.5,"y":6.95,"s":"detected","n":"detected","al":"left","c":"g","b":false},{"t":"txt","x":4.0,"y":6.95,"s":"walk: first pick on target","n":"walk","al":"left","c":"b","b":true},{"t":"txt","x":0.5,"y":6.4,"s":"magnitude: first pick on target","n":"magnitude","al":"left","c":"e","b":true},{"t":"txt","x":4.0,"y":6.4,"s":"register: medium in top three","n":"register","al":"left","c":"c","b":true}],"X":{"lo":0.4,"hi":7.6,"ticks":[[1,"no fault"],[2,"bucket slow"],[3,"cache cut off"],[4,"limit cut"],[5,"zone cut"],[6,"brokers lost"],[7,"CPU hog"]],"nticks":[[1,"none"],[2,"bucket"],[3,"cache"],[4,"limit"],[5,"zone"],[6,"log"],[7,"CPU"]],"title":"fault injected","ntitle":"fault"},"Y":{"lo":0,"hi":7.3,"ticks":[[0,"0"],[1,"1"],[2,"2"],[3,"3"],[4,"4"],[5,"5"]],"title":"seeds, of 5","ntitle":"seeds"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

<span id="blame-which-party"></span>

{{ layer(n=3, type="Estimate", id="blame-which-party") }}Which party came first depended on the fault. The cache's fault went to the ruler in every seed and the log's to the distributor. The bucket's went to the querier in two seeds and to the store-gateway in three. The prediction under test was that node rankers favor the party that touches the most media, and 14 of the 30 picks went to that party. All ten picks for the cache went to the ruler, which touches nine media, and four for the bucket went to the querier, which touches eight. None of the log's picks went to its busiest party, the ruler. They went to the distributor, whose pushes the one remaining broker could not acknowledge. In Cairn the prediction held for the cache and failed for the log, with the bucket in between. F18 below keeps it as a prediction for Mimir, where the querier and the rule path's querier touch nine media each.

<span id="blame-control"></span>

{{ layer(n=3, type="Estimate", id="blame-control") }}The CPU hog, the fault inside a component, went to the wrong component in every seed. Its largest anomalies, between 4.0 and 5.4, sat on the rule path, whose queries reach the hogged ingester, and neither ranker put the ingester first in any seed. The same rankers that found a party for every medium fault missed the one fault whose answer was a component.

<span id="blame-register"></span>

{{ layer(n=3, type="Estimate", id="blame-register") }}The register's rule never put the faulty medium first in any of the fifteen detected media faults, and it had the medium among its first three in six. In 13 of the 15 its first pick was a medium with a single component among its parties. For the cache fault that was the ruler's bucket of rules, for the log fault the distributors' ring, and for three of the bucket runs the store-gateways' chunks cache. Such a medium inherits its component's anomaly whole, since with {% katex() %}P_m = \{c\}{% end %} the score is {% katex() %}\bar{a}_m = a_c{% end %}. Whenever that component deviates most, the rule ranks the medium first. On these media a rule built on the parties' symptoms is a node ranking under another name. The rule was fixed before the runs and is reported as it scored. What it lacks is a signal from the medium itself, the gauge the third principle below asks for.

## What Symptoms Can Tell Apart

<span id="isolable-why"></span>

{{ layer(n=1, type="Bound", id="isolable-why") }}The register's rule failed in a particular way, and no better score on symptoms removes the cause. Fault diagnosis in control engineering met the same limit with sensors. Each fault there has a {% term(url="#isolable-why", def="The set of measured signals a fault moves, written as a column of zeros and ones with one row per signal.") %}signature{% end %}, the set of residual signals it moves, and the condition for telling faults apart reads that "for the unequivocal isolation of the j-th fault, the corresponding j-th column of S must be different from all other columns"{{ cite(ref="7", title="Varga, A. (2018). Fault Detection and Isolation Tools (FDITOOLS) User's Guide, arXiv:1703.08480") }}. In Definition 7 the components' anomalies play the residuals, and a medium's signature is its set of parties.

<span id="def-8"></span>
<details>
<summary>Definition 8 (Reach of a Cause): a cause is a medium or a fault inside one component, its reach is the set of components whose anomalies its state acts on, and causes with equal reach form a class</summary>

**Definition 8** (Reach of a Cause). *Extend Definition 7 with an unmeasured state {% katex() %}y_c{% end %} for each component {% katex() %}c{% end %}, its own condition, which acts on {% katex() %}a_c{% end %} alone. A cause {% katex() %}\alpha{% end %} is a medium {% katex() %}m{% end %}, with state {% katex() %}z_\alpha = x_m{% end %}, or a component {% katex() %}c{% end %}, with state {% katex() %}z_\alpha = y_c{% end %}. Its reach is the set of components whose anomalies {% katex() %}z_\alpha{% end %} enters directly. Causes with equal reach belong to one class.*

{% katex(block=true) %}
\begin{aligned}
R(m) &= P_m, \qquad R(c) = \{c\} \\[6pt]
\alpha \sim \beta \;&\Longleftrightarrow\; R(\alpha) = R(\beta)
\end{aligned}
{% end %}

where:

* {% katex() %}z_\alpha{% end %}: the state a fault at {% katex() %}\alpha{% end %} changes, unmeasured in both kinds of cause
* {% katex() %}R(\alpha){% end %}: the reach of {% katex() %}\alpha{% end %}, its signature over the components' anomalies
* {% katex() %}\alpha \sim \beta{% end %}: {% katex() %}\alpha{% end %} and {% katex() %}\beta{% end %} have one reach and lie in one class

</details>

<span id="prop-6"></span>
<details>
<summary>Proposition 6 (Causes With One Reach Cannot Be Told Apart): two causes with equal reach leave every measured variable with the same distribution in some pair of models, so a rule on the anomalies and the parties names at most one cause of each class in every model</summary>

**Proposition 6** (Causes With One Reach Cannot Be Told Apart). *Take two causes {% katex() %}\alpha \ne \beta{% end %} under Definition 8 with {% katex() %}R(\alpha) = R(\beta){% end %}. For every model in which a fault changes {% katex() %}z_\alpha{% end %}, there is a model with the same causal graph in which a fault changes {% katex() %}z_\beta{% end %} and the measured variables {% katex() %}\mathcal{V}{% end %} have the same joint distribution. A rule that returns a cause from the distribution of {% katex() %}\mathcal{V}{% end %} and the register's party sets therefore names correctly, in every model, at most one cause of each class, and of a set {% katex() %}U{% end %} of causes at most*

{% katex(block=true) %}
\frac{\big|\,U/\!\sim\,\big|}{|U|}
{% end %}

where:

* {% katex() %}U/\!\sim{% end %}: the classes of {% katex() %}U{% end %}, so the numerator counts classes and the denominator causes

*Proof.* **Exogenous swap.** States {% katex() %}z_\alpha{% end %} and {% katex() %}z_\beta{% end %} share the same reach {% katex() %}R(\alpha) = R(\beta){% end %}, so both enter the exact same component functions {% katex() %}f_c{% end %} with {% katex() %}c \in R(\alpha){% end %} and no others. Under Definition 7, neither state has a parent in the model, so both are exogenous. Construct the paired model by swapping their arguments in every {% katex() %}f_c{% end %} for {% katex() %}c \in R(\alpha){% end %}, setting the joint law of {% katex() %}(z_\beta, z_\alpha){% end %} equal to the original law of {% katex() %}(z_\alpha, z_\beta){% end %} (fault included, so the fault moves to {% katex() %}\beta{% end %}), and keeping all other functions and distributions unchanged.

**Observational equivalence.** Each anomaly remains the exact same function of exogenous variables, leaving the joint distribution of measured variables {% katex() %}\mathcal{V}{% end %} unchanged. Both states still point into the exact same anomalies and the register party sets match.

**Class identification bound.** Any rule reading only the distribution of {% katex() %}\mathcal{V}{% end %} and the party sets returns the same cause for both models, missing the true cause in one of them. Across each equivalence class, at most one cause can be named correctly across every model, and summing over classes yields {% katex() %}|U/\!\sim| / |U|{% end %}. {% katex() %}\square{% end %}

</details>

{{ layer(n=1, type="Bound", id="isolable-scope") }}The proposition asks nothing of the functions {% katex() %}f_c{% end %} and needs no faithfulness, since it concerns what the data cannot separate. Its scope is the rule that knows only the anomalies and the parties. A rule tuned to one system's response, a learned model of how a cache's state enters each party's latency, can separate twins on that system, and it carries that knowledge in addition to the register. Calls keep every class whole, since a cause moves the callers of its reach through their calls and two causes with one reach move the same callers. Whether calls also make causes with different reaches hard to separate is left open here.

<span id="isolable-mimir"></span>

{{ layer(n=4, type="Measured", id="isolable-mimir") }}Mimir 3.2.7's rendered deployment has 22 media and 12 components, 34 causes. They fall into 22 classes, and 20 of the causes share a class with another. A rule on symptoms and parties can name at most 22 of the 34 in every model, a share of 0.65. Seven of the eight shared classes join a component to the media that only it reads or writes: the alertmanager with its bucket and its ring, the ruler with its bucket of rules and its ring, the store-gateway with its two caches, the distributor with its ring and the high-availability tracker's key, and the compactor, the querier and the ruler-querier each with the one ring it alone joins. The eighth joins the two keys of the partition ring, which the same five components read.

<div style="margin:1.5em 0;">
<canvas id="chart-reach" role="img" aria-label="Matrix chart. Each column is one cause, grouped into 8 classes. Each row is a component, and a filled cell means the cause acts on that component's anomaly. Within a class every column is identical. Class 1, reach alertmanager: alerts-bucket, alertmanager itself, alertmanagers/alertmanager. Class 2, reach ruler: rules-bucket, ruler itself, rulers/ring. Class 3, reach store-gateway: memcached, memcached-index-queries, store-gateway itself. Class 4, reach compactor: compactor itself, compactor. Class 5, reach distributor: distributor itself, prom_ha/, distributor. Class 6, reach querier: querier itself, collectors/querier. Class 7, reach ruler-querier: ruler-querier itself, ruler-querier/querier. Class 8, reach distributor, ingester, querier, ruler, ruler-querier: ingester-partitions, partition-ingesters/ring." style="width:100%;height:360px;display:block;"></canvas>
<figcaption>Mimir 3.2.7 has 34 causes a fault can sit in, its media and its components, and 20 of them share a signature with another. Each column is one cause and each filled cell a component whose anomaly its state moves. Columns in one group are identical, so no rule on the components' symptoms can tell them apart, and 22 classes leave at most 22 of the 34 causes named in every model. Seven groups join a component to media only it touches. The eighth holds the two keys of the partition ring.</figcaption>
<script>
(function(){var S={"id":"chart-reach","h":360,"ml":[96,96],"mr":[12,8],"mt":30,"mb":30,"els":[{"t":"rect","x0":0.62,"x1":1.38,"y0":7.62,"y1":8.38,"c":"b","al":0.9},{"t":"rect","x0":1.62,"x1":2.38,"y0":7.62,"y1":8.38,"c":"e","al":0.9},{"t":"rect","x0":2.62,"x1":3.38,"y0":7.62,"y1":8.38,"c":"b","al":0.9},{"t":"rect","x0":4.42,"x1":5.18,"y0":2.62,"y1":3.38,"c":"b","al":0.9},{"t":"rect","x0":5.42,"x1":6.18,"y0":2.62,"y1":3.38,"c":"e","al":0.9},{"t":"rect","x0":6.42,"x1":7.18,"y0":2.62,"y1":3.38,"c":"b","al":0.9},{"t":"rect","x0":8.219999999999999,"x1":8.98,"y0":0.62,"y1":1.38,"c":"b","al":0.9},{"t":"rect","x0":9.219999999999999,"x1":9.98,"y0":0.62,"y1":1.38,"c":"b","al":0.9},{"t":"rect","x0":10.219999999999999,"x1":10.98,"y0":0.62,"y1":1.38,"c":"e","al":0.9},{"t":"rect","x0":12.02,"x1":12.780000000000001,"y0":6.62,"y1":7.38,"c":"e","al":0.9},{"t":"rect","x0":13.02,"x1":13.780000000000001,"y0":6.62,"y1":7.38,"c":"b","al":0.9},{"t":"rect","x0":14.82,"x1":15.580000000000002,"y0":5.62,"y1":6.38,"c":"e","al":0.9},{"t":"rect","x0":15.820000000000002,"x1":16.580000000000002,"y0":5.62,"y1":6.38,"c":"b","al":0.9},{"t":"rect","x0":16.820000000000004,"x1":17.580000000000002,"y0":5.62,"y1":6.38,"c":"b","al":0.9},{"t":"rect","x0":18.620000000000005,"x1":19.380000000000003,"y0":3.62,"y1":4.38,"c":"e","al":0.9},{"t":"rect","x0":19.620000000000005,"x1":20.380000000000003,"y0":3.62,"y1":4.38,"c":"b","al":0.9},{"t":"rect","x0":21.420000000000005,"x1":22.180000000000003,"y0":1.62,"y1":2.38,"c":"e","al":0.9},{"t":"rect","x0":22.420000000000005,"x1":23.180000000000003,"y0":1.62,"y1":2.38,"c":"b","al":0.9},{"t":"rect","x0":24.220000000000006,"x1":24.980000000000004,"y0":5.62,"y1":6.38,"c":"b","al":0.9},{"t":"rect","x0":24.220000000000006,"x1":24.980000000000004,"y0":4.62,"y1":5.38,"c":"b","al":0.9},{"t":"rect","x0":24.220000000000006,"x1":24.980000000000004,"y0":3.62,"y1":4.38,"c":"b","al":0.9},{"t":"rect","x0":24.220000000000006,"x1":24.980000000000004,"y0":2.62,"y1":3.38,"c":"b","al":0.9},{"t":"rect","x0":24.220000000000006,"x1":24.980000000000004,"y0":1.62,"y1":2.38,"c":"b","al":0.9},{"t":"rect","x0":25.220000000000006,"x1":25.980000000000004,"y0":5.62,"y1":6.38,"c":"b","al":0.9},{"t":"rect","x0":25.220000000000006,"x1":25.980000000000004,"y0":4.62,"y1":5.38,"c":"b","al":0.9},{"t":"rect","x0":25.220000000000006,"x1":25.980000000000004,"y0":3.62,"y1":4.38,"c":"b","al":0.9},{"t":"rect","x0":25.220000000000006,"x1":25.980000000000004,"y0":2.62,"y1":3.38,"c":"b","al":0.9},{"t":"rect","x0":25.220000000000006,"x1":25.980000000000004,"y0":1.62,"y1":2.38,"c":"b","al":0.9},{"t":"txt","x":2.0,"y":-0.35,"s":"alertmanager","n":"alertmgr","al":"center","c":"ink"},{"t":"txt","x":5.8,"y":-1.15,"s":"ruler","n":"ruler","al":"center","c":"ink"},{"t":"txt","x":9.6,"y":-0.35,"s":"store-gateway","n":"store-gw","al":"center","c":"ink"},{"t":"txt","x":12.9,"y":-1.15,"s":"compactor","n":"compactor","al":"center","c":"ink"},{"t":"txt","x":16.200000000000003,"y":-0.35,"s":"distributor","n":"distrib","al":"center","c":"ink"},{"t":"txt","x":19.500000000000004,"y":-1.15,"s":"querier","n":"querier","al":"center","c":"ink"},{"t":"txt","x":22.300000000000004,"y":-0.35,"s":"ruler-querier","n":"ruler-q","al":"center","c":"ink"},{"t":"txt","x":25.100000000000005,"y":-1.15,"s":"partition ring","n":"partition","al":"center","c":"ink"},{"t":"txt","x":0.5,"y":8.95,"s":"a medium","n":"medium","al":"left","c":"b","b":true},{"t":"txt","x":6.352000000000001,"y":8.95,"s":"a component's own fault","n":"own fault","al":"left","c":"e","b":true}],"X":{"lo":0.4,"hi":27.200000000000006,"ticks":[],"title":"causes, grouped by class","ntitle":"causes by class"},"Y":{"lo":-1.9,"hi":9.4,"ticks":[[8,"alertmanager"],[7,"compactor"],[6,"distributor"],[5,"ingester"],[4,"querier"],[3,"ruler"],[2,"ruler-querier"],[1,"store-gateway"]],"title":"components whose anomaly it moves","ntitle":"anomaly moved"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="isolable-reading") }}An operator who sees the store-gateways' latency rise and nothing else cannot learn from that symptom whether the store-gateways or one of their caches is at fault, and no ranking method can either. The register's rule ran into this class first. A medium of one party scores its party's anomaly exactly, and every other medium scores at most the largest anomaly among its parties:

{% katex(block=true) %}
\begin{aligned}
\bar{a}_m &= \frac{1}{|P_m|} \sum_{c \in P_m} a_c \le \max_{c \in P_m} a_c \le a_{c^*} \\[6pt]
c^* &= \arg\max_c a_c
\end{aligned}
{% end %}

where:

* {% katex() %}c^*{% end %}: the most anomalous component, and the equalities hold together only when every party of {% katex() %}m{% end %} deviates as much as {% katex() %}c^*{% end %}

<span id="isolable-cairn"></span>

{{ layer(n=3, type="Estimate", id="isolable-cairn") }}The inequality is a prediction about the runs above, written before they were scored against it. Whenever the most anomalous component is the only party of some registered medium, the rule's first pick is a medium of one party, unless a medium of several parties ties it, which takes every one of its parties deviating as much as that component. In 15 of the 20 detected runs the most anomalous component was the only party of a registered medium, and in all 15 the rule's first pick was such a medium, scored as anomalous as that component. Cairn's register, read from the quiet run, holds 27 causes in 20 classes of one reach, the same in every seed. Four of its five shared classes join a component to media only it touches. The ruler shares a class with its rule bucket and its ring, the store-gateway with the chunks and index caches, the query frontend with the results cache, and the distributor with its ring. The fifth holds the keys of the ingester ring and the partition ring.

{{ layer(n=2, type="Fit", id="isolable-gauge") }}The register cannot split a class with symptoms. It can split one with a signal only the medium moves. A gauge on a medium, the measurement the third principle below asks for, adds a row to the signature that the medium's column has and its component's column lacks, so the two columns differ. Distinct columns are necessary for telling causes apart and remove the obstruction the proposition names, and they do not by themselves make every cause identifiable. A probe, the next section's subject, adds such a row on demand.

## Probing a Medium

{{ layer(n=1, type="Bound", id="probe-why") }}Passive telemetry waits for something to happen. Perturbation makes something happen: inject a small, known signal on one party of a suspected medium and watch the others. A response where no declared path exists is evidence of a hidden medium, and its lag measures the medium's delay. Control engineers identify plants this way. The method carries its standard caveat: under feedback, the controllers correlate their inputs with the disturbances, so the estimate needs an injected reference signal and closed-loop identification methods{{ cite(ref="8", title="Forssell, U. & Ljung, L. (1999). Closed-loop identification revisited, Automatica 35(7)") }}.

{{ layer(n=1, type="Bound", id="probe-region") }}Probing trades information against risk, and the trade has a shape worth defining before any choice is made along it. A shared medium is sharply nonlinear near saturation, where queueing delay grows like {% katex() %}1/(1-\rho){% end %} as utilization {% katex() %}\rho{% end %} approaches one.

<span id="def-9"></span>
<details>
<summary>Definition 9 (Probe Region): what a probe of each size can teach about a medium, against the chance that it pushes the medium past its knee, and the sizes that no other size beats on both</summary>

**Definition 9** (Probe Region). *For a medium at utilization {% katex() %}\rho_0{% end %}, a probe of amplitude {% katex() %}u{% end %} raises the utilization to {% katex() %}\rho_0 + u{% end %} for its duration. Let {% katex() %}I(u){% end %} be the precision of the response estimate it yields and {% katex() %}\epsilon(u){% end %} the probability that the medium crosses its knee {% katex() %}\rho_k{% end %} during the probe. The achievable region is the set of pairs {% katex() %}(I(u), \epsilon(u)){% end %} over amplitudes, and a probe is on the frontier when no other amplitude gives more precision for no more risk.*

{% katex(block=true) %}
\begin{aligned}
\mathcal{R} &= \bigl\{ \bigl(I(u),\, \epsilon(u)\bigr) : 0 < u < 1 - \rho_0 \bigr\} \\[6pt]
u \in \mathcal{F} &\iff \nexists\, u' : I(u') \ge I(u),\; \epsilon(u') \le \epsilon(u),\; \bigl(I(u'), \epsilon(u')\bigr) \ne \bigl(I(u), \epsilon(u)\bigr)
\end{aligned}
{% end %}

where:

* {% katex() %}\rho_0{% end %}: the medium's utilization without the probe
* {% katex() %}u{% end %}: the probe's amplitude, as a share of capacity
* {% katex() %}\rho_k{% end %}: the knee, the utilization past which delay rises faster than the medium's conditions allow
* {% katex() %}I(u), \epsilon(u){% end %}: the precision gained and the risk taken
* {% katex() %}\mathcal{R}, \mathcal{F}{% end %}: the achievable region and the amplitudes on its frontier

</details>

> A cardiologist can learn about a heart in two ways. A brisk walk on a treadmill shows how the pulse answers a small rise in effort, and it is safe anywhere. A full stress test pushes the heart to its limit and shows where the limit is, and it carries a small risk, so it runs in a clinic with the equipment to handle a bad turn. No single test is both safe and complete. The walk is the small probe that reads the local slope, the limit is the knee, and the clinic is the staging system.

{{ layer(n=2, type="Fit", id="probe-reading") }}When the goal is to detect a medium, both coordinates rise with amplitude. The frontier then runs from small, safe probes that measure only the local slope to large ones that would show the knee and can push the medium over it. Two consequences follow without further assumptions. A probe safe enough for production reads the local slope, and through a model of the medium the distance to the knee, {% katex() %}\rho_k - \rho_0{% end %}. It never reads the gain at the cliff. And the cliff itself belongs in a staging system, where a crossing costs nothing. Perturbation answers the question telemetry cannot, whether a hidden medium joins two parties, and leaves the question of how the medium fails to tests.

{{ layer(n=1, type="Bound", id="probe-slope") }}Detecting a hidden medium and measuring the one already found are two different goals, and only the second bends the frontier. Take a medium that serves requests one at a time, with Poisson arrivals and exponential service of mean one, at utilization {% katex() %}\rho_0{% end %}. Its mean delay is {% katex() %}1/(1-\rho){% end %}, and a square-wave probe that adds load {% katex() %}u{% end %} for half of every period raises the mean delay of the requests arriving in that half. Divided by {% katex() %}u{% end %}, the rise estimates the local slope. A probe long enough to reach the steady state of each half overstates that slope by

{% katex(block=true) %}
\frac{1}{u}\left(\frac{1}{1-\rho_0-u} - \frac{1}{1-\rho_0}\right) - \frac{1}{(1-\rho_0)^2} \;=\; \frac{u}{(1-\rho_0)^2\,(1-\rho_0-u)}
{% end %}

where:

* {% katex() %}\rho_0{% end %}: the utilization without the probe, so {% katex() %}1/(1-\rho_0)^2{% end %} is the local slope
* {% katex() %}u{% end %}: the probe's amplitude, which keeps {% katex() %}\rho_0 + u < 1{% end %}

The bias grows with the amplitude and has no bound as {% katex() %}\rho_0 + u{% end %} approaches one. The noise in the estimate falls with the amplitude, since dividing a larger rise by a larger amplitude shrinks the medium's fluctuations against it. The error of the estimate therefore has a least value at an amplitude short of saturation, and every larger probe has both more error and, with the risk rising in the amplitude, more risk. Those probes lie off the frontier of Definition 9. Detection has no such turn: the larger the probe, the more often its response clears the noise.

<span id="probe-runs"></span>

{{ layer(n=3, type="Estimate", id="probe-runs") }}A seeded medium at utilization 0.6, whose condition caps mean delay at 10 service times and so puts the knee at 0.9, was probed 1,000 times at each of 14 amplitudes, each probe 10 periods of 400 service times. The root mean squared error of the implied slope, against a local slope of 6.25, fell from 37 at amplitude 0.01 to its least, about 4.3, between 0.14 and 0.16, and rose to 8.6 at 0.34. The share of probe halves past the delay cap rose all the way, from 0.05% to 27%. The share of probes whose rise cleared two standard errors rose from 3.5% to 55% at 0.14 and 98% at 0.34. Past 0.16 a probe gained detection only by taking risk, and lost precision on the slope while doing it.

<div style="margin:1.5em 0;">
<canvas id="chart-probe" role="img" aria-label="Line chart with two log axes. The x axis is the amplitude of a square-wave probe on a single-server medium at utilization 0.6 with its knee at 0.90. The left axis is the root mean squared error of the slope the probe implies, against a local slope of 6.25. It falls from 37.1 at amplitude 0.01 to 4.27 at 0.16 and rises to 8.6 at 0.34. The right axis is the share of probe halves whose mean delay passed the cap, rising from 0.05 percent to 27.4 percent. The 5 probes above 0.16 are drawn open: each has more error and more risk than the probe at 0.16." style="width:100%;height:330px;display:block;"></canvas>
<figcaption>Past a point, a larger probe teaches less about the medium and risks more. A square wave of amplitude u on a single-server medium at utilization 0.6, with its knee at 0.90, implies a slope whose error falls as the response rises out of the noise, reaches its least, 4.27, near u = 0.16, and grows again as the curvature toward the knee bends the response. The share of halves past the delay cap rises all the way, from 0.05% to 27.4%. The open points are dominated, and the frontier of Definition 9 for reading the slope ends at u = 0.16, 53% of the way to the knee.</figcaption>
<script>
(function(){var S={"id":"chart-probe","h":330,"ml":[46,40],"mr":[46,40],"mt":24,"mb":42,"els":[{"t":"vline","x":0.16,"c":"g","dash":true},{"t":"line","pts":[[0.01,37.07],[0.02,19.31],[0.04,10.38],[0.06,6.89],[0.08,5.74],[0.1,4.87],[0.12,4.85],[0.14,4.3],[0.16,4.27],[0.18,4.67],[0.22,5.14],[0.26,6.07],[0.3,7.52],[0.34,8.61]],"c":"b","w":2},{"t":"line","pts":[[0.01,0.0005],[0.02,0.0005],[0.04,0.0006],[0.06,0.0016],[0.08,0.0029],[0.1,0.0042],[0.12,0.0078],[0.14,0.0089],[0.16,0.0151],[0.18,0.0245],[0.22,0.0453],[0.26,0.0954],[0.3,0.172],[0.34,0.2741]],"c":"a","w":2,"ax":"R"},{"t":"pt","x":0.01,"y":37.07,"r":4,"c":"b","open":false},{"t":"pt","x":0.01,"y":0.0005,"r":4,"c":"a","ax":"R","open":false},{"t":"pt","x":0.02,"y":19.31,"r":4,"c":"b","open":false},{"t":"pt","x":0.02,"y":0.0005,"r":4,"c":"a","ax":"R","open":false},{"t":"pt","x":0.04,"y":10.38,"r":4,"c":"b","open":false},{"t":"pt","x":0.04,"y":0.0006,"r":4,"c":"a","ax":"R","open":false},{"t":"pt","x":0.06,"y":6.89,"r":4,"c":"b","open":false},{"t":"pt","x":0.06,"y":0.0016,"r":4,"c":"a","ax":"R","open":false},{"t":"pt","x":0.08,"y":5.74,"r":4,"c":"b","open":false},{"t":"pt","x":0.08,"y":0.0029,"r":4,"c":"a","ax":"R","open":false},{"t":"pt","x":0.1,"y":4.87,"r":4,"c":"b","open":false},{"t":"pt","x":0.1,"y":0.0042,"r":4,"c":"a","ax":"R","open":false},{"t":"pt","x":0.12,"y":4.85,"r":4,"c":"b","open":false},{"t":"pt","x":0.12,"y":0.0078,"r":4,"c":"a","ax":"R","open":false},{"t":"pt","x":0.14,"y":4.3,"r":4,"c":"b","open":false},{"t":"pt","x":0.14,"y":0.0089,"r":4,"c":"a","ax":"R","open":false},{"t":"pt","x":0.16,"y":4.27,"r":4,"c":"b","open":false},{"t":"pt","x":0.16,"y":0.0151,"r":4,"c":"a","ax":"R","open":false},{"t":"pt","x":0.18,"y":4.67,"r":4,"c":"b","open":true},{"t":"pt","x":0.18,"y":0.0245,"r":4,"c":"a","ax":"R","open":true},{"t":"pt","x":0.22,"y":5.14,"r":4,"c":"b","open":true},{"t":"pt","x":0.22,"y":0.0453,"r":4,"c":"a","ax":"R","open":true},{"t":"pt","x":0.26,"y":6.07,"r":4,"c":"b","open":true},{"t":"pt","x":0.26,"y":0.0954,"r":4,"c":"a","ax":"R","open":true},{"t":"pt","x":0.3,"y":7.52,"r":4,"c":"b","open":true},{"t":"pt","x":0.3,"y":0.172,"r":4,"c":"a","ax":"R","open":true},{"t":"pt","x":0.34,"y":8.61,"r":4,"c":"b","open":true},{"t":"pt","x":0.34,"y":0.2741,"r":4,"c":"a","ax":"R","open":true},{"t":"txt","x":0.16,"y":60,"s":"least error: u = 0.16","n":"least error","al":"left","bl":"top","dx":6,"dy":4,"c":"sub"},{"t":"txt","x":0.01,"y":37.07,"s":"slope error","n":"error","al":"left","bl":"bottom","dx":8,"dy":-2,"c":"b"},{"t":"txt","x":0.01,"y":0.0005,"s":"risk","n":"risk","al":"left","bl":"top","dx":8,"dy":6,"c":"a","ax":"R"}],"X":{"lo":0,"hi":0.36,"ticks":[[0.0,"0.0"],[0.1,"0.1"],[0.2,"0.2"],[0.3,"0.3"]],"nticks":[[0.0,"0.0"],[0.2,"0.2"]],"title":"probe amplitude, share of capacity","ntitle":"amplitude"},"Y":{"lo":2,"hi":60,"log":true,"ticks":[[2,"2"],[5,"5"],[10,"10"],[20,"20"],[50,"50"]],"title":"error of the implied slope","ntitle":"slope error","col":"b"},"R":{"lo":0.0002,"hi":0.6,"log":true,"ticks":[[0.001,"0.1%"],[0.01,"1%"],[0.1,"10%"]],"title":"halves past the delay cap","ntitle":"risk","col":"a"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="probe-runs-reading") }}The finite probes raised the mean delay less than the steady state predicts, by 1.1 service times against 1.3 at amplitude 0.14 and by 4.7 against 14.2 at 0.34. Near the knee the queue does not settle within a half period. Their bias on the slope was therefore smaller than the formula's, 1.4 against 3.4 at amplitude 0.14, and the turn still came at about half the distance to the knee. A production probe sized for the slope stays near that turn. A probe sized to show a hidden medium can stop where detection reaches the level a team needs.

## Loops That Cross Domains

{{ layer(n=2, type="Fit", id="loops-why") }}Some media are only visible as loops. In a retry storm, latency becomes error at a timeout, error becomes load at a retry policy, and load becomes latency again at a queue. Each converter is correct where it sits, and a component owns each one. The loop crosses all three domains, and no component owns it. Its gain is the product of the three conversion gains, which no single owner sees. [The Third Configuration](@/blog/2026-12-20/index.md) measured a chain of such converters in Cairn. The log's outage turned errors into a backlog at the writers' retry policy, and when the brokers returned, the distributors' rate limiter turned the backlog's load into refusals, which the writers dropped. The chain stopped short of a loop only because the writers do not retry a refusal. A retry policy that did would close it.

{{ layer(n=1, type="Bound", id="loops-gain") }}Near an operating point each converter scales a small change. A timeout turns a rise in latency into a rise in errors, a retry policy turns errors into extra load, and a queue turns load into latency. A small disturbance that goes once around the loop returns multiplied by the product of the three slopes, the loop gain,

{% katex(block=true) %}
G = g_e \, g_L \, g_\ell
{% end %}

where:

* {% katex() %}g_e{% end %}: the errors added per unit of latency at the timeout
* {% katex() %}g_L{% end %}: the load added per error at the retry policy
* {% katex() %}g_\ell{% end %}: the latency added per unit of load at the queue

The disturbance dies out when {% katex() %}G < 1{% end %} and grows when {% katex() %}G > 1{% end %}. A queue's mean delay grows like {% katex() %}1/(1-\rho){% end %} with its utilization, so its slope grows like {% katex() %}1/(1-\rho)^2{% end %}, and a loop that damps disturbances at moderate load can pass a gain of one as the queue fills.

> A microphone near a speaker makes a loop. Sound reaches the microphone, the amplifier raises it, the speaker plays it, and part of it reaches the microphone again. Each device does its job, and the room is quiet as long as the sound that comes back is weaker than the sound that went out. Move the microphone closer or turn up the amplifier and the returning sound grows on every pass until the speaker howls. The howl belongs to none of the devices, and turning down any one of them stops it. The gain around that loop is the product of the three devices' gains, and the howl starts where it passes one.

{{ layer(n=2, type="Fit", id="loops-cloudflare") }}Cloudflare's incident report records a loop of the same kind through its telemetry. The proxies' uncaught errors went to debugging and observability systems that "automatically enhance uncaught errors with additional debugging information", and those systems consumed "large amounts of CPU". Errors became work, and the work landed on a shared resource. The report ties the period's slower responses to that CPU, and a response slow enough to cross a timeout returns as an error, which closes the loop. One of the report's follow-ups addresses that loop directly: "Eliminating the ability for core dumps or other error reports to overwhelm system resources". The tools that observe a system are parties of its media too.

{{ layer(n=2, type="Fit", id="pattern-loop-audit") }}Finding such loops is the work of a pattern, the Converter Loop Audit.

<div class="recap-box">
<span class="recap-label">Pattern: Converter Loop Audit</span>
<ul>
<li><strong>Serves.</strong> Principle 3, observe the medium, for the loops that run through media.</li>
<li><strong>Problem.</strong> Loops that cross domains belong to no component, and each new protective mechanism adds one.</li>
<li><strong>Solution.</strong> List every converter between domains: timeouts, retry policies, queues, autoscalers, admission controllers and error reporters. For each, follow its output until it re-enters as input, and record the loop and the product of its gains in the register. Run the audit again whenever a control is added.</li>
<li><strong>Resulting context.</strong> Loops become register entries with owners, and a loop whose gain can pass one as a queue fills gets a gauge on that queue.</li>
<li><strong>Relatives.</strong> Causal loop diagrams in system dynamics, and the {% term(url="#where-this-sits-among-known-results", def="Failures that persist after their trigger is removed, held in place by a sustaining effect such as retries. Bronson and three coauthors named the class in 2021.") %}metastable failures{% end %} that Bronson and three coauthors named in 2021, whose sustaining effect is often such a loop.</li>
<li><strong>Evidence.</strong> The chain from the writers' backlog to the distributors' rate limiter in the runs of <a href="/blog/seam-aware-architecture-part2-the-third-configuration/">The Third Configuration</a>, which a retry of refused writes would close, and the error reporters in Cloudflare's report.</li>
<li><strong>Status.</strong> New, and applied so far to one open chain and one loop.</li>
</ul>
</div>

<div style="margin:1.5em 0;">
<canvas id="diagram-loops" role="img" aria-label="One panel, four converters in a diamond. A shared stock at the bottom turns load into latency, and a timeout at the top turns latency into error. On the left a retry policy turns error into requests, and on the right error reporting turns error into CPU work. Both feed the shared stock, which closes two loops through it." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-loops');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.38,"bp":10000,"cols":1,"nmax":560,"ph":340,"legend":[["comp","a converter, owned by one component"],["med","the shared stock"]],"panels":[{"title":"Two loops through one stock","sub":"each converter is correct where it sits","nodes":[{"id":"t","k":"comp","label":"Timeout","x":0.5,"y":0.0,"l2":"latency to error"},{"id":"r","k":"comp","label":"Retry policy","x":0.12,"y":0.5,"l2":"error to requests"},{"id":"e","k":"comp","label":"Error reporting","x":0.88,"y":0.5,"l2":"error to CPU work"},{"id":"s","k":"med","label":"Shared stock","x":0.5,"y":1.0,"l2":"load to latency"}],"edges":[{"a":"s","b":"t","k":"arrow","label":"latency"},{"a":"t","b":"r","k":"arrow","label":"error"},{"a":"r","b":"s","k":"arrow","label":"requests"},{"a":"t","b":"e","k":"arrow","label":"error"},{"a":"e","b":"s","k":"arrow","label":"CPU work"}],"result":"the gain around a loop multiplies its gains"}]};
var dark=function(){return window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;};
function pal(){return dark()?{bg:'#1e1e1e',ink:'#e6e6e6',sub:'#a9b1b6',comp:'#d4d1cc',compFill:'#262626',med:'#c4b5fd',medFill:'#2e2650',edge:'#b0bec5',rule:'#33383a'}:{bg:'#ffffff',ink:'#1f2937',sub:'#5f6b73',comp:'#1f2937',compFill:'#ffffff',med:'#7c3aed',medFill:'#f3f0ff',edge:'#6b7280',rule:'#e8e5e1'};}
function F(size,bold){return (bold?'bold ':'')+size+'px sans-serif';}
function fit(s,maxW,size,bold){var f=size;while(f>8){ctx.font=F(f,bold);if(ctx.measureText(s).width<=maxW)break;f--;}return F(f,bold);}
function T(s,x,y,al,col,font){ctx.font=font;ctx.fillStyle=col;ctx.textAlign=al;ctx.textBaseline='middle';ctx.fillText(s,Math.round(x),Math.round(y));}
function rr(x,y,w,h,r){r=Math.min(r,h/2,w/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.arc(x+w-r,y+r,r,-Math.PI/2,0);ctx.lineTo(x+w,y+h-r);ctx.arc(x+w-r,y+h-r,r,0,Math.PI/2);ctx.lineTo(x+r,y+h);ctx.arc(x+r,y+h-r,r,Math.PI/2,Math.PI);ctx.lineTo(x,y+r);ctx.arc(x+r,y+r,r,Math.PI,1.5*Math.PI);ctx.closePath();}
function head(x,y,a,col){var s=8;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-s*Math.cos(a-0.42),y-s*Math.sin(a-0.42));ctx.lineTo(x-s*Math.cos(a+0.42),y-s*Math.sin(a+0.42));ctx.closePath();ctx.fill();}
function exit(b,dx,dy){var m=3,t;if(b.n.k==='med'){var r=b.h/2,a=Math.max(0,b.w/2-r),ty=dy?r/Math.abs(dy):1e9;if(Math.abs(dx*ty)<=a){t=ty;}else{var cx=dx>0?a:-a,dc=dx*cx;t=dc+Math.sqrt(Math.max(0,dc*dc-cx*cx+r*r));}t+=m;}else{var tx=dx?(b.w/2+m)/Math.abs(dx):1e9,tz=dy?(b.h/2+m)/Math.abs(dy):1e9;t=Math.min(tx,tz);}return [b.cx+dx*t,b.cy+dy*t];}
function boxes(p,px,py,pw,ph,P){var top=50,bot=30,inset=21,dh=ph-top-bot-2*inset,B={};p.nodes.forEach(function(n){var maxW=(n.w||G.nw)*pw,f1=fit(n.label,maxW-14,12,true);ctx.font=f1;var w=ctx.measureText(n.label).width;var f2=null;if(n.l2){f2=fit(n.l2,maxW-14,11,false);ctx.font=f2;w=Math.max(w,ctx.measureText(n.l2).width);}w=Math.min(maxW,w+18);var h=n.l2?38:26;B[n.id]={cx:Math.max(px+w/2+1,Math.min(px+pw-w/2-1,px+n.x*pw)),cy:py+top+inset+n.y*dh,w:w,h:h,n:n,f1:f1,f2:f2};});return B;}
function panel(i,px,py,pw,ph,P){var p=G.panels[i],B=boxes(p,px,py,pw,ph,P);
T(p.title,px+pw/2,py+12,'center',P.ink,fit(p.title,pw-8,13,true));T(p.sub,px+pw/2,py+30,'center',P.sub,fit(p.sub,pw-8,11,false));
var labels=[];p.edges.forEach(function(e){var a=B[e.a],b=B[e.b],dx=b.cx-a.cx,dy=b.cy-a.cy,d=Math.sqrt(dx*dx+dy*dy);dx/=d;dy/=d;var s=exit(a,dx,dy),t=exit(b,-dx,-dy);
ctx.strokeStyle=P.edge;ctx.lineWidth=1.6;ctx.setLineDash(e.k==='dash'?[5,4]:[]);ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(t[0],t[1]);ctx.stroke();ctx.setLineDash([]);
var ang=Math.atan2(t[1]-s[1],t[0]-s[0]);if(e.k==='arrow'||e.k==='both'){head(t[0],t[1],ang,P.edge);}if(e.k==='both'){head(s[0],s[1],ang+Math.PI,P.edge);}
if(e.label){var f=e.t===undefined?0.5:e.t;labels.push([e.label,s[0]+(t[0]-s[0])*f,s[1]+(t[1]-s[1])*f]);}});
p.nodes.forEach(function(n){var b=B[n.id],med=n.k==='med';rr(b.cx-b.w/2,b.cy-b.h/2,b.w,b.h,med?b.h/2:6);ctx.fillStyle=med?P.medFill:P.compFill;ctx.fill();ctx.lineWidth=med?2.2:1.6;ctx.strokeStyle=med?P.med:(n.off?P.sub:P.comp);ctx.setLineDash(n.off?[4,3]:[]);ctx.stroke();ctx.setLineDash([]);
if(n.l2){T(n.label,b.cx,b.cy-8,'center',P.ink,b.f1);T(n.l2,b.cx,b.cy+9,'center',P.sub,b.f2);}else{T(n.label,b.cx,b.cy,'center',P.ink,b.f1);}if(n.off){ctx.strokeStyle=P.sub;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(b.cx-b.w/2+5,b.cy+b.h/2-5);ctx.lineTo(b.cx+b.w/2-5,b.cy-b.h/2+5);ctx.stroke();}});
labels.forEach(function(l){var lines=l[0].split('|'),f=F(11,false);ctx.font=f;var w=0;lines.forEach(function(s){w=Math.max(w,ctx.measureText(s).width);});var h=14*lines.length;ctx.fillStyle=P.bg;ctx.fillRect(l[1]-w/2-3,l[2]-h/2-1,w+6,h+2);lines.forEach(function(s,k){T(s,l[1],l[2]-h/2+7+14*k,'center',P.sub,f);});});
T(p.result,px+pw/2,py+ph-10,'center',P.ink,fit(p.result,pw-8,12,true));}
function legend(y,W,pad,P,dry){var x=pad,rows=1;G.legend.forEach(function(it){var f=F(11,false);ctx.font=f;var tw=ctx.measureText(it[1]).width;if(x>pad&&x+28+tw>W-pad){x=pad;y+=20;rows++;}if(!dry){var ek={line:1,dash:1,arrow:1,both:1}[it[0]]?it[0]:null;if(ek){ctx.strokeStyle=P.edge;ctx.lineWidth=1.6;ctx.setLineDash(ek==='dash'?[5,4]:[]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+22,y);ctx.stroke();ctx.setLineDash([]);if(ek==='arrow'||ek==='both'){head(x+22,y,0,P.edge);}if(ek==='both'){head(x,y,Math.PI,P.edge);}}else{var med=it[0]==='med',off=it[0]==='off';rr(x,y-7,22,14,med?7:3);ctx.fillStyle=med?P.medFill:P.compFill;ctx.fill();ctx.lineWidth=med?2:1.4;ctx.strokeStyle=med?P.med:(off?P.sub:P.comp);ctx.setLineDash(off?[4,3]:[]);ctx.stroke();ctx.setLineDash([]);if(off){ctx.beginPath();ctx.moveTo(x+4,y+5);ctx.lineTo(x+18,y-5);ctx.stroke();}}T(it[1],x+28,y,'left',P.sub,f);}x+=28+tw+18;});return rows;}
function draw(){var W=cv.clientWidth;if(W<10)return;var P=pal(),pad=8,gap=18,n=G.panels.length,cols=W>=G.bp?Math.min(n,G.cols):1,rows=Math.ceil(n/cols);
var pw=cols>1?(W-2*pad-(cols-1)*gap)/cols:Math.min(W-2*pad,G.nmax),ph=G.ph;
var lh=20*legend(0,W,pad,P,true);var H=rows*ph+(rows-1)*gap+lh+14;cv.style.height=H+'px';if(cv.clientHeight&&cv.clientHeight!==H){cv.style.height=(2*H-cv.clientHeight)+'px';}
var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.fillStyle=P.bg;ctx.fillRect(0,0,W,H);
for(var i=0;i<n;i++){var c=i%cols,r=Math.floor(i/cols),px=cols>1?pad+c*(pw+gap):(W-pw)/2,py=r*(ph+gap);
if(i>0){ctx.fillStyle=P.rule;if(c>0)ctx.fillRect(Math.round(px-gap/2),py+8,1,ph-8);else ctx.fillRect(pad,Math.round(py-gap/2),W-2*pad,1);}panel(i,px,py,pw,ph,P);}
legend(rows*ph+(rows-1)*gap+12,W,pad,P,false);}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',draw);}else{draw();}
window.addEventListener('load',draw);window.addEventListener('resize',draw);
var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
<figcaption>A loop that crosses domains belongs to no component. Each converter is correct where it sits, and each has an owner, while the gain around a loop is the product of gains no one of them sees. A retry storm closes the loop through the retry policy. Cloudflare's report records most of the other loop: the systems that enrich uncaught errors consumed large amounts of CPU, and the report traces the slower responses of the period to it. A response slow enough to cross a timeout closes it. The Converter Loop Audit follows each converter's output until it comes back as an input and records the loop in the register.</figcaption>
</div>

## Three Fixes That Leave the Media Unseen

{{ layer(n=2, type="Fit", id="deadend-tracing") }}**Trace more.** The first fix instruments everything: every service, every client library, every protocol the kernel can parse. Each step adds real visibility, and the earlier sections located its limit. A service graph draws a medium as a node only when a party reaches it through a call its span names, and eBPF instrumentation extends that to every call on the network. Media reached through files, gossip on its own protocol, in-process state or a shared host never produce a call, so no amount of tracing draws them. The fix is sound for what it targets, the calls, and leaves the rest of the register where it was.

<span id="deadend-tracing-ceiling"></span>

{{ layer(n=3, type="Estimate", id="deadend-tracing-ceiling") }}Cairn puts a ceiling on the fix. Every run-time instrument together joined 18 of its 50 parties, and the other 32 belong to the overrides, the gossip cluster and the rings it carries, which no call reaches. The eBPF instrument alone already joined the 18, so tracing more of the same kinds of call adds no party.

{{ layer(n=2, type="Fit", id="deadend-chaos") }}**Kill components.** The second fix tests resilience by failing components: terminate a pod, drain a node, partition a service from its callers. Chaos experiments of this kind find real weaknesses, and their unit is the component. A fault in a medium is a different experiment. The cache cluster that every store-gateway reads, slowed while each store-gateway stays healthy, tests the seam, and only a list of seams says which experiments exist. A chaos program that iterates over components never reaches a medium no component owns.

{{ layer(n=1, type="Bound", id="deadend-chaos-count") }}The set of experiments makes the limit exact. A program over components draws its experiments from the components, one per component and kind of failure, or one per subset of components for combined failures. Each experiment changes a medium's state only through the parties it fails. A fault that drives a medium past its condition with every party up, such as a slow bucket or a cut limit, lies outside that set whatever its size. The register indexes those experiments by its entries and their conditions.

<span id="deadend-chaos-cairn"></span>

{{ layer(n=3, type="Estimate", id="deadend-chaos-cairn") }}Two of Cairn's five media faults, the cut limit and the zone cut off from the gossip cluster, left every component inside the quiet run's range. An experiment judged by the components' telemetry would have recorded no effect at all.

{{ layer(n=2, type="Fit", id="deadend-rca") }}**Rank the services.** The third fix improves root-cause analysis over the service graph, with better anomaly scores, causal models of the call graph and learned rankings. By Proposition 5 and the text after it, a ranking of components can at best name a party of a faulty medium, and a walk over the service graph walks the projection. The fix is sound for faults inside components, which are many. For faults inside media, the candidate set itself has to change, and only the register changes it.

{{ layer(n=2, type="Fit", id="deadend-rca-signal") }}Changing the candidate set is the easy half. With media scored beside components, a ranking can put a medium first only when some signal separates the medium from its parties, and the runs above showed that the parties' symptoms do not. The missing signal is the medium's state.

<div style="margin:1.5em 0;">
<canvas id="diagram-fixes3" role="img" aria-label="One panel. Three components in a column, the first calling the second. Each carries one fix: the first has its calls traced, the second is killed in a chaos test, and the third is ranked first. Each is joined by a dashed line to a shared medium, crossed out because none of the three fixes sees it." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-fixes3');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.4,"bp":10000,"cols":1,"nmax":560,"ph":300,"legend":[["comp","a component"],["med","a medium"],["off","a medium no fix reaches"],["dash","a touch no fix looks at"]],"panels":[{"title":"Three fixes, one unit","sub":"each fix counts components","nodes":[{"id":"a","k":"comp","label":"Component 1","x":0.18,"y":0.0,"l2":"its calls traced"},{"id":"b","k":"comp","label":"Component 2","x":0.18,"y":0.5,"l2":"killed in a test"},{"id":"c","k":"comp","label":"Component 3","x":0.18,"y":1.0,"l2":"ranked first"},{"id":"m","k":"med","label":"Shared medium","x":0.78,"y":0.5,"l2":"unseen by all three","w":0.44,"off":true}],"edges":[{"a":"a","b":"b","k":"arrow","label":"a call"},{"a":"a","b":"m","k":"dash","label":""},{"a":"b","b":"m","k":"dash","label":""},{"a":"c","b":"m","k":"dash","label":""}],"result":"each fix sees components, never the medium"}]};
var dark=function(){return window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;};
function pal(){return dark()?{bg:'#1e1e1e',ink:'#e6e6e6',sub:'#a9b1b6',comp:'#d4d1cc',compFill:'#262626',med:'#c4b5fd',medFill:'#2e2650',edge:'#b0bec5',rule:'#33383a'}:{bg:'#ffffff',ink:'#1f2937',sub:'#5f6b73',comp:'#1f2937',compFill:'#ffffff',med:'#7c3aed',medFill:'#f3f0ff',edge:'#6b7280',rule:'#e8e5e1'};}
function F(size,bold){return (bold?'bold ':'')+size+'px sans-serif';}
function fit(s,maxW,size,bold){var f=size;while(f>8){ctx.font=F(f,bold);if(ctx.measureText(s).width<=maxW)break;f--;}return F(f,bold);}
function T(s,x,y,al,col,font){ctx.font=font;ctx.fillStyle=col;ctx.textAlign=al;ctx.textBaseline='middle';ctx.fillText(s,Math.round(x),Math.round(y));}
function rr(x,y,w,h,r){r=Math.min(r,h/2,w/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.arc(x+w-r,y+r,r,-Math.PI/2,0);ctx.lineTo(x+w,y+h-r);ctx.arc(x+w-r,y+h-r,r,0,Math.PI/2);ctx.lineTo(x+r,y+h);ctx.arc(x+r,y+h-r,r,Math.PI/2,Math.PI);ctx.lineTo(x,y+r);ctx.arc(x+r,y+r,r,Math.PI,1.5*Math.PI);ctx.closePath();}
function head(x,y,a,col){var s=8;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-s*Math.cos(a-0.42),y-s*Math.sin(a-0.42));ctx.lineTo(x-s*Math.cos(a+0.42),y-s*Math.sin(a+0.42));ctx.closePath();ctx.fill();}
function exit(b,dx,dy){var m=3,t;if(b.n.k==='med'){var r=b.h/2,a=Math.max(0,b.w/2-r),ty=dy?r/Math.abs(dy):1e9;if(Math.abs(dx*ty)<=a){t=ty;}else{var cx=dx>0?a:-a,dc=dx*cx;t=dc+Math.sqrt(Math.max(0,dc*dc-cx*cx+r*r));}t+=m;}else{var tx=dx?(b.w/2+m)/Math.abs(dx):1e9,tz=dy?(b.h/2+m)/Math.abs(dy):1e9;t=Math.min(tx,tz);}return [b.cx+dx*t,b.cy+dy*t];}
function boxes(p,px,py,pw,ph,P){var top=50,bot=30,inset=21,dh=ph-top-bot-2*inset,B={};p.nodes.forEach(function(n){var maxW=(n.w||G.nw)*pw,f1=fit(n.label,maxW-14,12,true);ctx.font=f1;var w=ctx.measureText(n.label).width;var f2=null;if(n.l2){f2=fit(n.l2,maxW-14,11,false);ctx.font=f2;w=Math.max(w,ctx.measureText(n.l2).width);}w=Math.min(maxW,w+18);var h=n.l2?38:26;B[n.id]={cx:Math.max(px+w/2+1,Math.min(px+pw-w/2-1,px+n.x*pw)),cy:py+top+inset+n.y*dh,w:w,h:h,n:n,f1:f1,f2:f2};});return B;}
function panel(i,px,py,pw,ph,P){var p=G.panels[i],B=boxes(p,px,py,pw,ph,P);
T(p.title,px+pw/2,py+12,'center',P.ink,fit(p.title,pw-8,13,true));T(p.sub,px+pw/2,py+30,'center',P.sub,fit(p.sub,pw-8,11,false));
var labels=[];p.edges.forEach(function(e){var a=B[e.a],b=B[e.b],dx=b.cx-a.cx,dy=b.cy-a.cy,d=Math.sqrt(dx*dx+dy*dy);dx/=d;dy/=d;var s=exit(a,dx,dy),t=exit(b,-dx,-dy);
ctx.strokeStyle=P.edge;ctx.lineWidth=1.6;ctx.setLineDash(e.k==='dash'?[5,4]:[]);ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(t[0],t[1]);ctx.stroke();ctx.setLineDash([]);
var ang=Math.atan2(t[1]-s[1],t[0]-s[0]);if(e.k==='arrow'||e.k==='both'){head(t[0],t[1],ang,P.edge);}if(e.k==='both'){head(s[0],s[1],ang+Math.PI,P.edge);}
if(e.label){var f=e.t===undefined?0.5:e.t;labels.push([e.label,s[0]+(t[0]-s[0])*f,s[1]+(t[1]-s[1])*f]);}});
p.nodes.forEach(function(n){var b=B[n.id],med=n.k==='med';rr(b.cx-b.w/2,b.cy-b.h/2,b.w,b.h,med?b.h/2:6);ctx.fillStyle=med?P.medFill:P.compFill;ctx.fill();ctx.lineWidth=med?2.2:1.6;ctx.strokeStyle=med?P.med:(n.off?P.sub:P.comp);ctx.setLineDash(n.off?[4,3]:[]);ctx.stroke();ctx.setLineDash([]);
if(n.l2){T(n.label,b.cx,b.cy-8,'center',P.ink,b.f1);T(n.l2,b.cx,b.cy+9,'center',P.sub,b.f2);}else{T(n.label,b.cx,b.cy,'center',P.ink,b.f1);}if(n.off){ctx.strokeStyle=P.sub;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(b.cx-b.w/2+5,b.cy+b.h/2-5);ctx.lineTo(b.cx+b.w/2-5,b.cy-b.h/2+5);ctx.stroke();}});
labels.forEach(function(l){var lines=l[0].split('|'),f=F(11,false);ctx.font=f;var w=0;lines.forEach(function(s){w=Math.max(w,ctx.measureText(s).width);});var h=14*lines.length;ctx.fillStyle=P.bg;ctx.fillRect(l[1]-w/2-3,l[2]-h/2-1,w+6,h+2);lines.forEach(function(s,k){T(s,l[1],l[2]-h/2+7+14*k,'center',P.sub,f);});});
T(p.result,px+pw/2,py+ph-10,'center',P.ink,fit(p.result,pw-8,12,true));}
function legend(y,W,pad,P,dry){var x=pad,rows=1;G.legend.forEach(function(it){var f=F(11,false);ctx.font=f;var tw=ctx.measureText(it[1]).width;if(x>pad&&x+28+tw>W-pad){x=pad;y+=20;rows++;}if(!dry){var ek={line:1,dash:1,arrow:1,both:1}[it[0]]?it[0]:null;if(ek){ctx.strokeStyle=P.edge;ctx.lineWidth=1.6;ctx.setLineDash(ek==='dash'?[5,4]:[]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+22,y);ctx.stroke();ctx.setLineDash([]);if(ek==='arrow'||ek==='both'){head(x+22,y,0,P.edge);}if(ek==='both'){head(x,y,Math.PI,P.edge);}}else{var med=it[0]==='med',off=it[0]==='off';rr(x,y-7,22,14,med?7:3);ctx.fillStyle=med?P.medFill:P.compFill;ctx.fill();ctx.lineWidth=med?2:1.4;ctx.strokeStyle=med?P.med:(off?P.sub:P.comp);ctx.setLineDash(off?[4,3]:[]);ctx.stroke();ctx.setLineDash([]);if(off){ctx.beginPath();ctx.moveTo(x+4,y+5);ctx.lineTo(x+18,y-5);ctx.stroke();}}T(it[1],x+28,y,'left',P.sub,f);}x+=28+tw+18;});return rows;}
function draw(){var W=cv.clientWidth;if(W<10)return;var P=pal(),pad=8,gap=18,n=G.panels.length,cols=W>=G.bp?Math.min(n,G.cols):1,rows=Math.ceil(n/cols);
var pw=cols>1?(W-2*pad-(cols-1)*gap)/cols:Math.min(W-2*pad,G.nmax),ph=G.ph;
var lh=20*legend(0,W,pad,P,true);var H=rows*ph+(rows-1)*gap+lh+14;cv.style.height=H+'px';if(cv.clientHeight&&cv.clientHeight!==H){cv.style.height=(2*H-cv.clientHeight)+'px';}
var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.fillStyle=P.bg;ctx.fillRect(0,0,W,H);
for(var i=0;i<n;i++){var c=i%cols,r=Math.floor(i/cols),px=cols>1?pad+c*(pw+gap):(W-pw)/2,py=r*(ph+gap);
if(i>0){ctx.fillStyle=P.rule;if(c>0)ctx.fillRect(Math.round(px-gap/2),py+8,1,ph-8);else ctx.fillRect(pad,Math.round(py-gap/2),W-2*pad,1);}panel(i,px,py,pw,ph,P);}
legend(rows*ph+(rows-1)*gap+12,W,pad,P,false);}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',draw);}else{draw();}
window.addEventListener('load',draw);window.addEventListener('resize',draw);
var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
<figcaption>Each fix reaches the components and leaves the medium between them unseen. Tracing gives every call a span, chaos experiments fail one component at a time, and a ranking orders components, so all three iterate over components and a shared medium is never one of them. No call reaches a file every copy rereads, none of the experiments slows the cache its parties share, and a ranking of components picks one of the cache's parties, the ruler in every seed of Cairn's cache fault.</figcaption>
</div>

## The Third Principle: Observe the Medium

<span id="principle-3"></span>

<div class="recap-box">
<span class="recap-label">Principle 3: Observe the medium</span>
<ul>
<li><strong>Statement.</strong> The state of each registered medium is measured directly and made visible to its owner: a queue's depth, a retry share, the time left before a deadline, the divergence between views. Each measurement has a threshold below the point where the medium's condition breaks, with a margin wider than the gauge can move in the time the owner needs to act.</li>
<li><strong>Protects.</strong> The variable Proposition 5 says the telemetry lacks, the state of the medium itself, without which an analysis can return a group of parties and never the medium.</li>
<li><strong>Why.</strong> Component health checks do not see seams. Failures that appear together with no call between them are explained by the medium they share, and telemetry built from calls does not show that medium. In Cairn, the rule that scored media by their parties' anomalies never put the faulty medium first.</li>
<li><strong>Check.</strong> Each registered seam has a gauge with a threshold below the point where its condition breaks.</li>
<li><strong>Example.</strong> The feature count of Cloudflare's file below, and the gauges the rows of Cairn's test matrix call for.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle3-why") }}The principle follows from the measurement. Telemetry built from calls returns components and their calls, and an analysis of it can return, at best, a group of components whose anomalies share a cause. A gauge on the medium supplies the variable Proposition 5 says is missing. With the medium's state measured, the latent common cause becomes a measured one, and both a dashboard and a causal analysis can name it.

{{ layer(n=2, type="Fit", id="principle3-condition") }}Written as a condition, each registered medium {% katex() %}m{% end %} carries a gauge {% katex() %}g_m{% end %} computed from its state, a crack point {% katex() %}\kappa_m{% end %} at which its condition fails, and a threshold {% katex() %}\theta_m{% end %} below it,

{% katex(block=true) %}
\begin{aligned}
\theta_m &< \kappa_m \\[6pt]
\kappa_m - \theta_m &\ge \dot{g}_m^{\max}\, t_{\text{act}}
\end{aligned}
{% end %}

where:

* {% katex() %}g_m(t){% end %}: the gauge, such as depth over capacity, with an alert when {% katex() %}g_m(t) \ge \theta_m{% end %}
* {% katex() %}\kappa_m, \theta_m{% end %}: the value at which the medium's condition fails, and the threshold
* {% katex() %}\dot{g}_m^{\max}{% end %}: the fastest the gauge can rise
* {% katex() %}t_{\text{act}}{% end %}: the time the owner needs to act on an alert

{{ layer(n=2, type="Fit", id="principle3-margin") }}The second inequality decides where a gauge can sit. A gauge that can jump past its crack point in one step leaves no threshold with time to act, wherever the threshold is set. The check then has to run where the medium is written, before the new state reaches any reader, so that the action, withholding the write, takes no time.

{{ layer(n=2, type="Fit", id="pattern-seam-gauge") }}The principle is carried by a pattern, the Seam Gauge.

<div class="recap-box">
<span class="recap-label">Pattern: Seam Gauge</span>
<ul>
<li><strong>Serves.</strong> Principle 3, observe the medium.</li>
<li><strong>Problem.</strong> Health checks report each component as healthy while the medium between them fills.</li>
<li><strong>Solution.</strong> One signal per registered medium, computed from its condition: depth over capacity, attempts over budget, time remaining over deadline, divergence between views. It is visible to the owner, with a threshold below the crack point and a margin wider than the gauge can move while the owner acts. Where the gauge can jump past the crack point in one step, the check runs where the medium is written.</li>
<li><strong>Resulting context.</strong> The owner sees the seam before it cracks, and the medium becomes a measured variable that a dashboard and a causal analysis can name. Each gauge is one more signal to keep correct, and a register of many media needs its gauges chosen by what each condition puts at risk.</li>
<li><strong>Relatives.</strong> Saturation signals, leading indicators, and {% term(url="#principle-3", def="A failure that some observers see and others do not, such as a component its health check reports healthy while its clients see errors.") %}gray failure{% end %} as differential observability. The gauge differs in its key: one signal per medium, read by the medium's owner, where those are kept per component or per service.</li>
<li><strong>Evidence.</strong> In Cairn, the rankers of components named a party in all 30 of their picks on media faults and never the medium, and the register's rule on symptoms never put the medium first, which is the gap a gauge fills. Cloudflare's feature file shows a gauge that would have read the fault at the generation job.</li>
<li><strong>Status.</strong> Proposed. Cairn's runs measured what is missing without it, and no run measured a gauge.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="gauge-cloudflare") }}For Cloudflare's feature file the gauge is one number: the count of features in the newest file against the 200 the proxy preallocates. The proxies used about 60, and the bad file carried more than 200. The count was visible at the generation job, before any proxy loaded the file. The report's first follow-up, "Hardening ingestion of Cloudflare-generated configuration files in the same way we would for user-generated input", puts the check on the reading side. A gauge on the medium puts it where the file is written, where one reading covers every proxy at once.

{{ layer(n=2, type="Fit", id="gauge-cloudflare-margin") }}The margin condition says why the writing side is the place. The count crossed the limit within one five-minute cycle, so on the proxies' side no threshold below 200 gave anyone time to act before the next file arrived. At the generation job the check can run before the file ships, and withholding the file takes no time.

<div style="margin:1.5em 0;">
<canvas id="diagram-gauge" role="img" aria-label="One panel. A ClickHouse cluster feeds a generation job, the job writes the feature file, which went from about 60 to over 200 features, and every proxy loads the file into space preallocated for 200. The cluster and the job each report themselves healthy, and the job rewrites the file every five minutes. An owner reads the file's feature count through a dashed gauge line and alerts before the count reaches 200." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-gauge');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.5,"bp":10000,"cols":1,"nmax":520,"ph":400,"legend":[["comp","a component, or the owner"],["med","the feature file"],["dash","reads the gauge"]],"panels":[{"title":"A gauge on the medium","sub":"every component reports itself healthy","nodes":[{"id":"ch","k":"comp","label":"ClickHouse cluster","x":0.66,"y":0.0,"l2":"health check passes"},{"id":"job","k":"comp","label":"Generation job","x":0.66,"y":0.36,"l2":"healthy, five-minute cycle","w":0.6},{"id":"f","k":"med","label":"Feature file","x":0.66,"y":0.7,"l2":"about 60, then over 200 features","w":0.7},{"id":"px","k":"comp","label":"Every proxy","x":0.66,"y":1.0,"l2":"preallocates 200"},{"id":"o","k":"comp","label":"Owner","x":0.19,"y":1.0,"l2":"alerts before 200","w":0.38}],"edges":[{"a":"ch","b":"job","k":"arrow","label":""},{"a":"job","b":"f","k":"arrow","label":"writes"},{"a":"f","b":"px","k":"arrow","label":"loads"},{"a":"f","b":"o","k":"dash","label":"gauge"}],"result":"one reading on the file covers every proxy"}]};
var dark=function(){return window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;};
function pal(){return dark()?{bg:'#1e1e1e',ink:'#e6e6e6',sub:'#a9b1b6',comp:'#d4d1cc',compFill:'#262626',med:'#c4b5fd',medFill:'#2e2650',edge:'#b0bec5',rule:'#33383a'}:{bg:'#ffffff',ink:'#1f2937',sub:'#5f6b73',comp:'#1f2937',compFill:'#ffffff',med:'#7c3aed',medFill:'#f3f0ff',edge:'#6b7280',rule:'#e8e5e1'};}
function F(size,bold){return (bold?'bold ':'')+size+'px sans-serif';}
function fit(s,maxW,size,bold){var f=size;while(f>8){ctx.font=F(f,bold);if(ctx.measureText(s).width<=maxW)break;f--;}return F(f,bold);}
function T(s,x,y,al,col,font){ctx.font=font;ctx.fillStyle=col;ctx.textAlign=al;ctx.textBaseline='middle';ctx.fillText(s,Math.round(x),Math.round(y));}
function rr(x,y,w,h,r){r=Math.min(r,h/2,w/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.arc(x+w-r,y+r,r,-Math.PI/2,0);ctx.lineTo(x+w,y+h-r);ctx.arc(x+w-r,y+h-r,r,0,Math.PI/2);ctx.lineTo(x+r,y+h);ctx.arc(x+r,y+h-r,r,Math.PI/2,Math.PI);ctx.lineTo(x,y+r);ctx.arc(x+r,y+r,r,Math.PI,1.5*Math.PI);ctx.closePath();}
function head(x,y,a,col){var s=8;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-s*Math.cos(a-0.42),y-s*Math.sin(a-0.42));ctx.lineTo(x-s*Math.cos(a+0.42),y-s*Math.sin(a+0.42));ctx.closePath();ctx.fill();}
function exit(b,dx,dy){var m=3,t;if(b.n.k==='med'){var r=b.h/2,a=Math.max(0,b.w/2-r),ty=dy?r/Math.abs(dy):1e9;if(Math.abs(dx*ty)<=a){t=ty;}else{var cx=dx>0?a:-a,dc=dx*cx;t=dc+Math.sqrt(Math.max(0,dc*dc-cx*cx+r*r));}t+=m;}else{var tx=dx?(b.w/2+m)/Math.abs(dx):1e9,tz=dy?(b.h/2+m)/Math.abs(dy):1e9;t=Math.min(tx,tz);}return [b.cx+dx*t,b.cy+dy*t];}
function boxes(p,px,py,pw,ph,P){var top=50,bot=30,inset=21,dh=ph-top-bot-2*inset,B={};p.nodes.forEach(function(n){var maxW=(n.w||G.nw)*pw,f1=fit(n.label,maxW-14,12,true);ctx.font=f1;var w=ctx.measureText(n.label).width;var f2=null;if(n.l2){f2=fit(n.l2,maxW-14,11,false);ctx.font=f2;w=Math.max(w,ctx.measureText(n.l2).width);}w=Math.min(maxW,w+18);var h=n.l2?38:26;B[n.id]={cx:Math.max(px+w/2+1,Math.min(px+pw-w/2-1,px+n.x*pw)),cy:py+top+inset+n.y*dh,w:w,h:h,n:n,f1:f1,f2:f2};});return B;}
function panel(i,px,py,pw,ph,P){var p=G.panels[i],B=boxes(p,px,py,pw,ph,P);
T(p.title,px+pw/2,py+12,'center',P.ink,fit(p.title,pw-8,13,true));T(p.sub,px+pw/2,py+30,'center',P.sub,fit(p.sub,pw-8,11,false));
var labels=[];p.edges.forEach(function(e){var a=B[e.a],b=B[e.b],dx=b.cx-a.cx,dy=b.cy-a.cy,d=Math.sqrt(dx*dx+dy*dy);dx/=d;dy/=d;var s=exit(a,dx,dy),t=exit(b,-dx,-dy);
ctx.strokeStyle=P.edge;ctx.lineWidth=1.6;ctx.setLineDash(e.k==='dash'?[5,4]:[]);ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(t[0],t[1]);ctx.stroke();ctx.setLineDash([]);
var ang=Math.atan2(t[1]-s[1],t[0]-s[0]);if(e.k==='arrow'||e.k==='both'){head(t[0],t[1],ang,P.edge);}if(e.k==='both'){head(s[0],s[1],ang+Math.PI,P.edge);}
if(e.label){var f=e.t===undefined?0.5:e.t;labels.push([e.label,s[0]+(t[0]-s[0])*f,s[1]+(t[1]-s[1])*f]);}});
p.nodes.forEach(function(n){var b=B[n.id],med=n.k==='med';rr(b.cx-b.w/2,b.cy-b.h/2,b.w,b.h,med?b.h/2:6);ctx.fillStyle=med?P.medFill:P.compFill;ctx.fill();ctx.lineWidth=med?2.2:1.6;ctx.strokeStyle=med?P.med:(n.off?P.sub:P.comp);ctx.setLineDash(n.off?[4,3]:[]);ctx.stroke();ctx.setLineDash([]);
if(n.l2){T(n.label,b.cx,b.cy-8,'center',P.ink,b.f1);T(n.l2,b.cx,b.cy+9,'center',P.sub,b.f2);}else{T(n.label,b.cx,b.cy,'center',P.ink,b.f1);}if(n.off){ctx.strokeStyle=P.sub;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(b.cx-b.w/2+5,b.cy+b.h/2-5);ctx.lineTo(b.cx+b.w/2-5,b.cy-b.h/2+5);ctx.stroke();}});
labels.forEach(function(l){var lines=l[0].split('|'),f=F(11,false);ctx.font=f;var w=0;lines.forEach(function(s){w=Math.max(w,ctx.measureText(s).width);});var h=14*lines.length;ctx.fillStyle=P.bg;ctx.fillRect(l[1]-w/2-3,l[2]-h/2-1,w+6,h+2);lines.forEach(function(s,k){T(s,l[1],l[2]-h/2+7+14*k,'center',P.sub,f);});});
T(p.result,px+pw/2,py+ph-10,'center',P.ink,fit(p.result,pw-8,12,true));}
function legend(y,W,pad,P,dry){var x=pad,rows=1;G.legend.forEach(function(it){var f=F(11,false);ctx.font=f;var tw=ctx.measureText(it[1]).width;if(x>pad&&x+28+tw>W-pad){x=pad;y+=20;rows++;}if(!dry){var ek={line:1,dash:1,arrow:1,both:1}[it[0]]?it[0]:null;if(ek){ctx.strokeStyle=P.edge;ctx.lineWidth=1.6;ctx.setLineDash(ek==='dash'?[5,4]:[]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+22,y);ctx.stroke();ctx.setLineDash([]);if(ek==='arrow'||ek==='both'){head(x+22,y,0,P.edge);}if(ek==='both'){head(x,y,Math.PI,P.edge);}}else{var med=it[0]==='med',off=it[0]==='off';rr(x,y-7,22,14,med?7:3);ctx.fillStyle=med?P.medFill:P.compFill;ctx.fill();ctx.lineWidth=med?2:1.4;ctx.strokeStyle=med?P.med:(off?P.sub:P.comp);ctx.setLineDash(off?[4,3]:[]);ctx.stroke();ctx.setLineDash([]);if(off){ctx.beginPath();ctx.moveTo(x+4,y+5);ctx.lineTo(x+18,y-5);ctx.stroke();}}T(it[1],x+28,y,'left',P.sub,f);}x+=28+tw+18;});return rows;}
function draw(){var W=cv.clientWidth;if(W<10)return;var P=pal(),pad=8,gap=18,n=G.panels.length,cols=W>=G.bp?Math.min(n,G.cols):1,rows=Math.ceil(n/cols);
var pw=cols>1?(W-2*pad-(cols-1)*gap)/cols:Math.min(W-2*pad,G.nmax),ph=G.ph;
var lh=20*legend(0,W,pad,P,true);var H=rows*ph+(rows-1)*gap+lh+14;cv.style.height=H+'px';if(cv.clientHeight&&cv.clientHeight!==H){cv.style.height=(2*H-cv.clientHeight)+'px';}
var dpr=window.devicePixelRatio||1;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);ctx.fillStyle=P.bg;ctx.fillRect(0,0,W,H);
for(var i=0;i<n;i++){var c=i%cols,r=Math.floor(i/cols),px=cols>1?pad+c*(pw+gap):(W-pw)/2,py=r*(ph+gap);
if(i>0){ctx.fillStyle=P.rule;if(c>0)ctx.fillRect(Math.round(px-gap/2),py+8,1,ph-8);else ctx.fillRect(pad,Math.round(py-gap/2),W-2*pad,1);}panel(i,px,py,pw,ph,P);}
legend(rows*ph+(rows-1)*gap+12,W,pad,P,false);}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',draw);}else{draw();}
window.addEventListener('load',draw);window.addEventListener('resize',draw);
var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');if(mq&&mq.addEventListener){mq.addEventListener('change',draw);}
})();
</script>
<figcaption>Health checks see components, and the gauge sees the medium. Every component of Cloudflare's chain could report itself healthy while the feature file grew past what the proxies preallocate. A gauge on the file, its feature count against the 200 the proxies allow, reads the medium where it is written, before any proxy loads it, and one reading there covers the whole fleet.</figcaption>
</div>

## The Fourth Principle: Test the Coupling Paths

<span id="principle-4"></span>

<div class="recap-box">
<span class="recap-label">Principle 4: Test the coupling paths</span>
<ul>
<li><strong>Statement.</strong> Verification drives the composed system through the limits of each registered seam, including seams with more than two parties, with every component up.</li>
<li><strong>Protects.</strong> The conditions of every register entry, which a test of components or of pairs reaches only when the seam has two parties.</li>
<li><strong>Why.</strong> A seam's failure modes belong to the coupled system, and a review of pairs finds a seam only when it has two parties. Two of Cairn's five media faults left every component inside its quiet range, so only a test aimed at the medium shows them.</li>
<li><strong>Check.</strong> Each register entry has at least one whole-system test for each of its conditions.</li>
<li><strong>Example.</strong> Cairn's first column below, one fault per kind of medium.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle4-condition") }}With {% katex() %}\Phi_m{% end %} the condition of register entry {% katex() %}m{% end %}, the condition of [The Third Configuration](@/blog/2026-12-20/index.md) taken as the set of its clauses {% katex() %}\varphi{% end %}, all of which must hold, the check and the size of the work it asks for are

{% katex(block=true) %}
\begin{aligned}
\#\operatorname{tests}(m, \varphi) &\ge 1 \qquad \forall\, m,\; \forall\, \varphi \in \Phi_m \\[6pt]
\operatorname{cells} &= \sum_{m} |\Phi_m|
\end{aligned}
{% end %}

where:

* {% katex() %}\#\operatorname{tests}(m, \varphi){% end %}: the whole-system tests that drive clause {% katex() %}\varphi{% end %} of medium {% katex() %}m{% end %}'s condition past its limit
* {% katex() %}\operatorname{cells}{% end %}: the size of the matrix, which grows with the register and with no count of component pairs

{{ layer(n=2, type="Fit", id="pattern-test-matrix") }}The principle is carried by a pattern, the Seam Test Matrix.

<div class="recap-box">
<span class="recap-label">Pattern: Seam Test Matrix</span>
<ul>
<li><strong>Serves.</strong> Principle 4, test the coupling paths.</li>
<li><strong>Problem.</strong> Tests cover components, and their pairs at most.</li>
<li><strong>Solution.</strong> Each register entry has its conditions driven to violation at least once in a whole-system test, including seams with more than two parties. The matrix has a row per seam and a column per condition, and a cell is filled when a test drives that condition past its limit with every component up.</li>
<li><strong>Resulting context.</strong> The cost of testing grows with the register, while the number of component pairs plays no part. A condition that no test can drive safely in production moves to staging, where the probe region puts the cliff.</li>
<li><strong>Relatives.</strong> The {% term(url="#principle-4", def="A systems engineering table that maps each requirement to the test, analysis or inspection that verifies it.") %}verification cross-reference matrix{% end %}, {% term(url="#principle-4", def="Test design that covers every combination of values within each small set of parameters, such as every pair, with far fewer tests than all combinations.") %}combinatorial interaction testing{% end %} and chaos engineering. The matrix differs in its rows: one per seam, where those keep one per requirement, per parameter or per component.</li>
<li><strong>Evidence.</strong> Cairn's first column, five media faults injected with every component up, two of which no component's telemetry showed.</li>
<li><strong>Status.</strong> New, and filled so far for one column of one backend.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle4-why") }}The media faults of the previous sections are the matrix's first column for Cairn: one fault per medium kind, each driving the medium past a condition while every component stays up. The register makes the matrix finite. Without it, the space of whole-system experiments is every combination of components and faults, and the experiments inside media are a small and unlabeled part of it.

Cairn's first column, from the runs of this post, has one row per medium kind.

| Seam | Condition driven past | Fault in the run | Seen in the components' telemetry |
|---|---|---|---|
| Blocks bucket | Reads within their usual latency | Every request delayed by 0.4 seconds | In all five seeds |
| Metadata cache | Reachable from every process | Cut off from every process | In all five seeds |
| Runtime overrides | A tenant's limit above its load | One tenant's limit cut to a tenth | In no seed |
| Gossip cluster | One membership view for all | One zone cut off | In no seed |
| Log topic | Enough brokers to acknowledge | Two of three brokers lost | In all five seeds |

## Building the Register From What Runs

{{ layer(n=2, type="Fit", id="extraction") }}The first principle, in [What an Arrow Carries](@/blog/2026-12-13/index.md#the-first-principle-list-every-seam), asked for a register of every seam, and the instruments say how to build one from a running system. The order matters, and it follows from what each instrument names.

1. **Start from configuration.** Read every component's flags and manifests for buckets, topics, caches, ring stores, file paths and quotas. Each is a medium, with the component as a party. This names media directly, so it comes first.
2. **Add placement.** Read which processes share a host or a disk, and enter each shared resource as a substrate medium.
3. **Add run-time telemetry.** Diff the service graph and any eBPF map against the list so far. A call to a server not on the list is an undeclared medium or interface. A medium on the list with no calls is reached some other way, and its parties come from configuration alone.
4. **Write the conditions.** For each entry, ask what its parties need from each other: a capacity, a timer or deadline, an action taken on what a party reads, writes that must commute, a belief a party hard-codes.
5. **Probe and test.** Measure the distance to the knee on the media that matter, and drive each condition to violation in a whole-system test.

{{ layer(n=2, type="Fit", id="extraction-signpost") }}The first pass takes a day, and its most useful output is the diff in step 3. Put the service map of a system you run beside the list of media its configuration names. Every configured medium the map does not draw as a node is a seam the telemetry will never show, and every such medium with three or more parties is one no pairwise review will find either.

## The Binding Constraint, in Sequence

{{ layer(n=2, type="Fit", id="binding") }}[The Constraint Sequence Framework](@/blog/2025-12-27/index.md) orders work by the constraint that binds first. For finding media, the first binding constraint is naming: until a medium has a name, no gauge can be attached to it and no test can target it, and configuration is the instrument that names. Visibility binds next, the gauges of the third principle, since a named medium with no measured state is still a latent cause. Verification binds last, because a test of a seam's condition needs both the name and the gauge to tell whether the condition held. Telemetry from calls serves all three steps without completing any of them.

## Where the Model Stops

{{ layer(n=2, type="Fit", id="model-stops") }}The post's results hold inside stated limits.

- **Proposition 5's conditions.** Faithfulness, a correct independence test and a measured cause per party are assumptions, and incident data rarely gives a test enough samples: 30 to 783 episodes in the linear model above, by the medium's share. The proposition says what is identifiable in principle. It does not claim that an analysis of one incident recovers the group.
- **A test from co-degradation alone.** A medium with three or more parties could in principle be found from its parties degrading together, with no register, by a test that guards against the false positives a common surge produces. Most systems see too few incidents a year for such a test to have power, and the post runs none.
- **The Mimir source read.** It settles which spans Mimir 3.2.7 emits at its pinned versions. A deployment that adds its own instrumentation, such as an HTTP tracing transport under the bucket client, draws more.
- **The rankers.** The random walk and the magnitude ranking are simple members of their families, and the published methods were not run on Cairn.
- **The simulated backend.** Every Estimate comes from Cairn, whose instruments read only the spans, metrics, configuration and placement a production system exports, and whose faults are levels chosen for the experiment.

## Where This Sits Among Known Results

{{ layer(n=1, type="Bound", id="known-causal") }}Latent common causes are the setting FCI was built for. The root-cause methods of the re-evaluation above rank services or their metrics, so their candidates are services. The closest recent work, TORAI, addresses blind spots, services that emit no traces, by ranking services from their other telemetry without the call graph{{ cite(ref="9", title="Pham, L. and three coauthors (2026). TORAI: Multi-source Root Cause Analysis for Blind Spots in Microservice Service Call Graph, FSE 2026") }}. Its candidates are still services. What changes here is the candidate set: a medium enters it as a group of parties, named by the register.

{{ layer(n=1, type="Bound", id="known-gray") }}Operators of a large cloud met the same gap from the side of detection. Huang and six coauthors found that the major breakdowns they saw in Azure tend to come from subtle faults, which they call gray failure. Instances of it, they found, share one feature: they "are perceived differently by different entities; we call this differential observability". In their words, "one entity is negatively affected by the failure and another entity does not perceive the failure", and the second is the one responsible for detection and recovery{{ cite(ref="10", title="Huang, P. and six coauthors (2017). Gray Failure: The Achilles' Heel of Cloud-Scale Systems, HotOS 2017") }}.

{{ layer(n=2, type="Fit", id="known-gray-reading") }}A fault in a medium is differential observability across every party at once. Each party is affected, each party's health check looks at the party, and the medium that holds the fault has no detector. The Seam Gauge is the detector for that entity.

{{ layer(n=2, type="Fit", id="known-metastable-reading") }}A metastable failure stays after its trigger is gone because something sustains it. In the terms of this post, that sustaining effect is a converter loop whose gain passed one, with each converter owned by a different team. The trigger is whatever pushed the queue toward saturation, where the gain rises. The audit lists such loops before a trigger finds them. A program of chaos experiments reaches the same loops when its list of experiments includes the media they run through, which is what the Seam Test Matrix adds to it.

{{ layer(n=2, type="Fit", id="known-added") }}What this post adds is narrow. It reads, from a released system's source, which of its media its instrumentation can draw, and finds only the two queues inside the query-schedulers. It states when a medium is identifiable from its parties' telemetry, as a group. And it scores instruments and rankers against a backend whose media are known, including a rule for blame built on the register, which failed where a medium's only parties are copies of one component.

## The Opening, Replayed

{{ layer(n=2, type="Fit", id="replay") }}Put Cloudflare's morning into the register. The feature file is a medium with three kinds of party: the ClickHouse cluster whose metadata it is generated from, the job that generates it every five minutes, and every proxy in the fleet, each holding a copy. Its inside includes a capacity, the 200 features each proxy preallocates, and its writer's view of the cluster changed with each node the access change reached. The access change was a change to one party of the medium, the cluster, made by a team for its own reasons, which is the subject of [The Third Configuration](@/blog/2026-12-20/index.md). The file crossed no call. No trace drew it, and the proxies' simultaneous failures had the shape of a latent common cause, which an analysis of the proxies' telemetry could recover as a group of anomalous proxies and could not name. A gauge on the medium, the feature count against the limit, would have named it at the generation job.

{{ layer(n=2, type="Fit", id="replay-close") }}Cloudflare's follow-ups line up with the principles. Hardening the ingestion of generated configuration files puts the medium's condition into every reader. Global kill switches give an owner a control over the medium's effect. Keeping error reports from overwhelming system resources removes a loop that ran through the observability tools. Each addresses a medium or a loop, and none of them adds a call that a trace could follow.

## Falsification Criteria

Each criterion names an observation that would refute a claim of this post, with the prediction the post makes for it. The numbering continues from the earlier parts.

**F15 (only the queues in the service graph of Mimir's spans).**
- *Condition:* a Mimir 3.2.7 deployment with tracing on and no instrumentation added, its spans fed to the OpenTelemetry Collector's service graph connector or to Tempo's metrics-generator with default settings.
- *Prediction:* the graph has no node for any medium of the register in [What an Arrow Carries](@/blog/2026-12-13/index.md) except the query-schedulers, each drawn as a service with its queue inside. The Kafka topic appears as edges from the components that write to it to those that read it.
- *Refuted if:* a node stands for a bucket, a cache, a ring, the gossip cluster, the runtime overrides or the topic.

**F16 (what eBPF instrumentation adds).**
- *Condition:* the same deployment with OpenTelemetry eBPF Instrumentation 1.x on every node.
- *Prediction:* nodes appear for the object store's endpoint, the memcached clusters and the Kafka brokers, joined to the processes that call them. No node appears for the gossip cluster or the runtime overrides.
- *Refuted if:* the gossip cluster or the overrides appear as a node, or the object store and the memcached clusters do not.

**F17 (a medium as a group of parties).**
- *Condition:* repeated faults injected into a shared medium whose parties do not call each other, with each party's offered load measured, enough episodes for the independence test to detect the medium's effect (783 at a share of 0.1 and 30 at 0.5 in the linear model with independent normal noise, more with heavier tails or episodes that depend on each other), the whole experiment repeated over many runs, and FCI run on each run's anomalies and loads.
- *Prediction:* every pair of the medium's parties is adjacent with an arrowhead at each end in about four runs of five at that count, the share at which the drawn samples kept the pair, and in more runs as the episodes grow.
- *Refuted if:* the share of runs that keep a pair adjacent falls below 0.75 by more than three standard errors, or most of the adjacencies kept carry a tail.

**F18 (where node ranking puts the blame).**
- *Condition:* faults injected into Mimir 3.2.7's shared media in a staging deployment, ranked over the service graph by the implementations of the 11 methods that the re-evaluation above releases.
- *Prediction:* top-1 picks concentrate on the components that touch the most media, the querier and the rule path's querier, nine media each.
- *Refuted if:* the picks spread evenly over the faulty medium's parties, or concentrate on parties that touch fewer media.

**F19 (one reach, one answer).**
- *Condition:* faults injected many times into a Mimir 3.2.7 staging deployment, half inside the store-gateways' processes and half into the cache of index queries that only the store-gateways use, at levels that give the store-gateways' anomalies one mean and one spread under both, ranked by any method that reads the components' request rates, errors and durations and the register's party sets.
- *Prediction:* the method's first pick is right in at most half of the episodes of the two kinds together, and the queriers, which call the store-gateways, move alike under both.
- *Refuted if:* a method names the right cause in more than half of the episodes by more than three standard errors, with the anomalies matched as the condition states.

## What This Post Did Not Claim

**Reversal condition.** The advice of this post is to name media from configuration first, gauge each registered medium and test each seam's conditions, with telemetry from calls as a diff against that list. It reverses for a system whose media are all reached by calls to instrumented servers, every one of them behind a traced client with a peer attribute, and nothing shared through files or hosts. There a service graph draws every medium as a node, and the diff is empty.

### What Is Not Claimed

Tracing keeps its value, as the best record of what calls do, and every step of the procedure uses it. Mimir's instrumentation is not called poor either, since it records what its maintainers need, and the finding concerns what the graph-building rules make of it. It is not claimed that FCI recovers a medium from one incident, since its conditions need many. Nor is it claimed that the register's rule locates a faulty medium from its parties' symptoms, since in Cairn it never did. Cairn's faults are one backend's, with levels chosen for the experiment.

The probe region was computed on a model of one server with random arrivals and service, and no probe was run on Cairn or on Mimir. The bias of the implied slope holds for any long probe on that model, and the turn of the error before the knee is shown for one utilization and one condition. No gauge was run either. The third principle rests on Proposition 5 and on what the runs show missing, and its margin condition is a design rule untested here. The reading of gray failure is this post's, and its paper does not speak of media.

### Where Each Claim Holds

The source read holds for Mimir 3.2.7 at the dskit, objstore and franz-go versions it pins, with no instrumentation added. The rules of service graphs hold for the OpenTelemetry Collector's connector and Tempo's metrics-generator as documented. Proposition 5 holds under Definition 7, faithfulness and a correct independence test, for pairs of parties with no directed path between them. Proposition 6 holds for any rule that knows only the anomalies and the party sets, under Definition 8's reading of reach, and its count for Mimir holds for the deployment rendered in [What an Arrow Carries](@/blog/2026-12-13/index.md). The Estimates hold for the simulated backend under the settings stated with each.

The loop gain is a small-signal result, true near an operating point, and a loop driven far from one can behave differently. The slope of the queue's delay uses the mean delay of a single queue with random arrivals and service. The service graph figure draws three media of Mimir's register, chosen to show one medium of each kind, and the counts in its panels count those media alone.

### What Is Left Open

How many incidents a real system needs before FCI can mark a medium, outside the linear model above, is open, and so is how a test from co-degradation alone performs on a corpus with known media. Whether eBPF instrumentation could parse a gossip protocol, and what it would then draw, is not addressed. Which party of a seam should own its gauge is open. How a threshold should be set when the crack point moves with load is open too. Whether a rule that weighs each medium's gauge beside its parties' anomalies puts the faulty medium first is a run this post did not make.

---

<sup>[1]</sup> Cloudflare (2025). *Cloudflare outage on November 18, 2025.* Cloudflare blog, published 18 November 2025, updated 17 July 2026 (retrieved 2026-12-24). https://blog.cloudflare.com/18-november-2025-outage/. Sections The outage, Memory preallocation and Remediation and follow-up steps.

<sup>[2]</sup> OpenTelemetry. *OpenTelemetry eBPF Instrumentation* documentation (v1.0.0, retrieved 2026-12-24), https://opentelemetry.io/docs/zero-code/obi/, and the OpenTelemetry Collector Contrib *service graph connector* README, https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/connector/servicegraphconnector.

<sup>[3]</sup> Grafana Labs. The Grafana Mimir 3.2.7 release, its bucket client and ingest storage, and the dskit and objstore versions its module file pins (key-value stores, runtime configuration, caches, instrumentation, tracing wrappers), with franz-go's kotel plugin v1.6.0, and Grafana Tempo's documentation, *Service graphs* (retrieved 2026-12-24). https://github.com/grafana/mimir/tree/mimir-3.2.7 and https://grafana.com/docs/tempo/latest/metrics-from-traces/service_graphs/.

<sup>[4]</sup> Spirtes, P., Glymour, C. & Scheines, R. (2000). *Causation, Prediction, and Search,* 2nd edition. MIT Press.

<sup>[5]</sup> Kalisch, M. & Bühlmann, P. (2007). *Estimating High-Dimensional Directed Acyclic Graphs with the PC-Algorithm.* Journal of Machine Learning Research 8, 613-636. Section 2.2.2 and equation 3, the Fisher z test of a partial correlation.

<sup>[6]</sup> Fang, A., Zhang, S., Yang, Y., Wu, H., Xu, J., Wang, X., Wang, R., Wang, M., Lu, Q. & He, P. (2026). *Rethinking the Evaluation of Microservice RCA with a Fault Propagation-Aware Benchmark.* Proceedings of the ACM on Software Engineering 3 (FSE), 1605-1627. doi:10.1145/3797100.

<sup>[7]</sup> Varga, A. (2018). *Fault Detection and Isolation Tools (FDITOOLS) User's Guide*, version 1.0, November 30, 2018. arXiv:1703.08480. Section 2.5.

<sup>[8]</sup> Forssell, U. & Ljung, L. (1999). *Closed-loop identification revisited.* Automatica 35(7), 1215-1241. doi:10.1016/S0005-1098(99)00022-9.

<sup>[9]</sup> Pham, L., Ha, H., Zhang, X. & Zhang, H. (2026). *TORAI: Multi-source Root Cause Analysis for Blind Spots in Microservice Service Call Graph.* Proceedings of the ACM on Software Engineering 3 (FSE), 2928-2951. doi:10.1145/3808137.

<sup>[10]</sup> Huang, P., Guo, C., Zhou, L., Lorch, J.R., Dang, Y., Chintalapati, M. & Yao, R. (2017). *Gray Failure: The Achilles' Heel of Cloud-Scale Systems.* Proceedings of the 16th Workshop on Hot Topics in Operating Systems (HotOS XVI), 150-155. doi:10.1145/3102980.3103005. Abstract and Section 1.
