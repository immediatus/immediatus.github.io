+++
authors = ["Yuriy Polyulya"]
title = "The Third Configuration"
description = "A seam can change while every box and arrow stays put. An operating system update once cut a fleet off the network, and the diagram never noticed. Seams change through sound moves: a new reader, a migration, an inherited default. Change both parties of a medium and sometimes no order is safe, so a third configuration and a wait sized to the medium's memory are needed. Grafana Mimir's migrations show the shape. A principle follows: reopen a seam whenever one of its parties changes."
date = 2026-12-20
slug = "seam-aware-architecture-part2-the-third-configuration"
draft = true

[taxonomies]
tags = ["distributed-systems", "architecture", "systems-thinking", "reliability"]
series = ["seam-aware-architecture"]

[extra]
toc = false
series_order = 2
series_title = "Seam-Aware Architecture: Why Correct Diagrams Miss What Fails, and Where to Draw the Seams"
series_repo = "https://github.com/immediatus/experiments/tree/main/seam-aware-architecture"
series_doi = "10.5281/zenodo.25880997"
repo = "https://github.com/immediatus/experiments/blob/main/seam-aware-architecture/docs/part2-the-third-configuration.md"
series_description = """<div class="series-lede">Every arrow on the diagram is true, and the failure is in the part with no arrow.</div>An architecture diagram draws components and the calls between them, and every arrow in it can be true. Running systems also couple through what they share, from a bucket several services write to a record that the copies of one service race to update. This series develops the principles and patterns of seam-aware architecture, one part at a time, and tests each on Grafana Mimir's deployment, chosen because it is carefully engineered, and on an original backend built to its pattern, version by version. The couplings come from each system's source code and from simulated runs."""
+++

At 06:00 UTC on March 8, 2023, a security update to systemd was applied automatically to a number of virtual machines in Datadog's fleet. Three minutes later Datadog's US1, EU1, US3, US4 and US5 regions began an outage that touched every service. The update "affected tens of thousands of nodes in our fleet between 06:00 and 07:00". All services were declared operational the next day at 08:58 UTC, and the incident was closed on March 10, after historical data had been backfilled{{ cite(ref="1", title="Lê-Quôc, A. (2023). 2023-03-08 Incident: Infrastructure connectivity issue affecting multiple regions") }}.

The mechanism was small. The base image Datadog used for its Kubernetes nodes "had a legacy security update channel enabled", so the update installed itself. When systemd-networkd restarted on those nodes, it "forcibly deleted the routes managed by the Container Network Interface (CNI) plugin" that carried traffic between containers. The timing made it simultaneous. In the postmortem's words, "the time at which the automatic update happens is set by default in the OS to a window between 06:00 and 07:00 UTC", so the routes went at once in five regions, "even though the regions have no direct network connection or coupling between them".

Datadog had built those regions to be independent, and by every drawing of the system they were. No call crossed between them, no store was shared, and no team had decided to join them. What joined them was a setting nobody at Datadog had chosen: a schedule shipped as the operating system's default, read by every node of every region. The remediation names it exactly. Datadog disabled the update channel, "changed the configuration of systemd-networkd so that it leaves the routing table unchanged upon restart", and "audited our infrastructure for potential similar legacy update channels".

[What an Arrow Carries](@/blog/2026-12-13/index.md) counted the {% term(url="@/blog/2026-12-13/index.md#medium", def="Anything with state that running copies of components change or sense outside any interface between them: a bucket, a ring, a cache, a queue, a configuration file, a record.") %}media{% end %} of a running system and showed how little of them a drawing keeps. It took the media as given. This post asks how they come to be. A seam, in this series, is a coupling through something running copies of components share, and a seam has {% term(url="@/blog/2026-12-13/index.md#def-1", def="A component that touches a medium in some role: it reads it, writes it, or controls it.") %}parties{% end %}, {% term(url="@/blog/2026-12-13/index.md#def-1", def="One running process of a component. A component deployed with three replicas has three copies.") %}copies{% end %} and an {% term(url="@/blog/2026-12-13/index.md#def-3", def="What a medium holds that no arrow does: its state, the views its copies read, its delays and the order of its writes.") %}inside{% end %}. Each of the three can change. Some changes are design decisions that someone records and reviews. Others arrive with an upgrade or a migration, and change the seam while every box and arrow stays where it was. The Datadog morning is the second kind twice over. The update channel joined five regions through a schedule nobody had drawn. The routing table of each node had two writers, the CNI plugin and networkd, whose order on restart was set by a configuration shipped with the operating system.

The post measures both kinds. It counts the changes Grafana Mimir's builders made to defaults across twenty-one minor releases, and how many of them changed what a shared medium does without changing which components share it. It derives what a change needs while it is running, when old and new values meet in one medium, and checks the result against Mimir's three documented migrations. And it replays the history of Cairn, the original backend this series builds to Mimir's pattern, to measure what each move did to the seams it touched.

<div class="recap-box">
<span class="recap-label">In brief</span>
<ul>
<li><strong>The belief.</strong> Coupling is added by decisions someone makes and can review, and decoupling removes it.</li>
<li><strong>The mechanism.</strong> Eight {% term(url="#genesis-moves", def="The design moves through which seams arise: pooling, accretion, indirection, control, substrate, replication, coexistence and inherited defaults. Each adds parties, copies or an inside, and none removes them.") %}genesis moves{% end %} create seams, and one of them, an {% term(url="#inherited-defaults", def="A default changed by a library, driver, operating system, managed service or upstream project. It changes what a shared medium does while the components that share it stay the same.") %}inherited default{% end %}, changes a seam's inside while the drawing and the {% term(url="@/blog/2026-12-13/index.md#def-1", def="The record of which component touches which medium, and in which role: reading, writing or controlling.") %}incidence{% end %} stay the same. Every change runs in flight for a while: its copies switch at different moments, and data written under the old value stays in the medium for its {% term(url="#def-5", def="How long a medium keeps data written under one configuration, so that the configuration stays live for that long after its last writer switched.") %}lifetime{% end %}. When both {% term(url="#def-6", def="A configuration in which one party of a change already runs its new value and the other still runs its old one.") %}mixed configurations{% end %} of a change that spans two components break the medium's condition, no order of the two switches is safe, and a {% term(url="#prop-3", def="A configuration outside the four combinations of old and new values: one component runs a value compatible with both values of the other, as a dual write or a mirror does.") %}third configuration{% end %} is necessary. A step that needs the old data gone waits at least its lifetime.</li>
<li><strong>The measurement.</strong> Of 165 changes to defaults that Mimir's builders recorded from release 2.0.0 to 3.2.7, 75 set the inside of a shared medium, and 62 of those left the drawing as it was. Six of the 165 state a condition across components. Mimir's three documented migrations each have the shape the proposition predicts. The one procedure that states no wait hides every sample written before its {% term(url="#ingest-migration", def="The third value of the in-place migration to ingest storage: distributors write to both the classic ingesters and the log, and a write succeeds only when both paths take it.") %}dual write{% end %} began, until the samples age into the store. Raising one {% term(url="#one-lookback-seven-settings", def="How far back the queriers ask the ingesters for a tenant's data, 13 hours by default in Mimir. Anything older they ask the store for.") %}lookback{% end %} in Mimir moves seven settings across three places, and its deployment configuration moves two of them.</li>
<li><strong>Decoupling.</strong> Replacing the push from distributors to ingesters with a log removes an interface and adds conditions that span owners. Heavy queries that slowed every write in the backend without the log slowed the {% term(url="#cairn-v6", def="Reads that wait until the ingesters have consumed the log up to the offsets the log reported.") %}strongly consistent reads{% end %} in the backend with it, and the writes stayed flat.</li>
<li><strong>The principle.</strong> Reopen on change. Every genesis move that touches a medium, a dependency upgrade that changes a default included, reopens that medium's checks.</li>
</ul>
</div>

<details>
<summary>Notation used in this part</summary>

**Carried from [What an Arrow Carries](@/blog/2026-12-13/index.md)**

- {% katex() %}C{% end %} and {% katex() %}M{% end %}: the components of a system and the media they share
- {% katex() %}P_m{% end %}: the parties of medium {% katex() %}m{% end %}
- {% katex() %}r_c{% end %}: the running copies of component {% katex() %}c{% end %}
- {% katex() %}B{% end %}: the incidence, which records who touches what

**New in this part**

- {% katex() %}\theta{% end %}: a configuration, the values of the settings the medium's parties run
- {% katex() %}\Phi_m{% end %}: the condition medium {% katex() %}m{% end %} needs among those values
- {% katex() %}\Lambda(t){% end %}: the live set, every configuration present in the medium at time {% katex() %}t{% end %}
- {% katex() %}\ell_m{% end %}: the lifetime of data in the medium
- {% katex() %}x, x'{% end %} and {% katex() %}y, y'{% end %}: the old and new values of two components, and {% katex() %}x''{% end %}: a value outside both

**The tags**

- B · Bound, F · Fit, E · Estimate and M · Measured, with the meanings of [What an Arrow Carries](@/blog/2026-12-13/index.md): a proof or a cited fact, an argued reading, a number from this series' simulated backend, and a number read from a released system's source, manifests or published record

</details>

<details>
<summary>Results from earlier parts this part uses</summary>

- **Typed incidence and arity** ([What an Arrow Carries](@/blog/2026-12-13/index.md), Definition 1). Three binary matrices, one per role, record which component touches which medium. A medium's logical arity counts its components, its instance arity their running copies.
- **Seam** (Definition 2). A medium that two or more running copies touch. It exceeds an interface by more ends, by an inside, or by more copies.
- **A medium's dynamics** (Definition 3). Each copy sees the medium through its own view after a delay and acts through its policy. Where the medium's state is a stock, it fills and drains within a capacity.
- **The register** (Definition 4). It holds one entry per seam, with the seam's parties, their roles and copies, the order of its writes, the views of its readers and its owner.
- **View skew** (the inside of a medium). Copies that reread a medium on independent timers of period {% katex() %}T{% end %} disagree, on average, for {% katex() %}T(n-1)/(n+1){% end %} after a change. A change stamped with the moment it takes effect narrows the disagreement to the spread of the copies' clocks.

</details>

## The Belief: Coupling Is Added by Decisions, and Decoupling Removes It

Coupling has an author in most engineering practice. A design review decides that two services will share a database, or that a third will read a topic two others write. Architecture decision records keep the reasons. Dependency graphs are generated from build files, and a pull request that adds an import or a client shows up in review. When coupling hurts, the standard move is to decouple: put a queue between producer and consumer, so that neither waits for the other or needs to know where the other runs.

{{ layer(n=2, type="Fit", id="why-reasonable") }}The belief is well founded where it applies. Every coupling a team creates through code passes through review, and most couplings worth worrying about were created that way. A queue does remove what its advocates say it removes. The producer no longer blocks on the consumer, and neither addresses the other. A team that reviews every change and decouples where it hurts can reasonably believe its coupling is under control.

{{ layer(n=2, type="Fit", id="where-it-fails") }}The belief fails at two places. Some coupling arrives without a decision anyone in the team makes: a library raises a connection pool's default, a managed service changes a retention, an operating system ships an update window. And some decisions change a seam's inside while leaving its parties alone, so a review that reads only who talks to whom sees nothing. The Datadog morning had both. The regions acquired a shared schedule from the base image, and the routing table acquired a second writer with every networkd restart. Neither appears in a dependency graph, and no review of Datadog's code could have caught them.

## Eight Ways a Seam Arises

<span id="genesis-moves"></span>

[What an Arrow Carries](@/blog/2026-12-13/index.md) defined a medium by its incidence, the roles its parties play and the copies each of them runs. A seam changes when any of that changes, or when its inside does. Collecting the documented ways this happens gives eight moves. Each is a local decision that is usually sound, and most are recommended practice.

| Move | What it does | What it adds to a seam | A documented instance |
|---|---|---|---|
| Pooling | shares one resource among several parties to save capacity | more ends | one database cluster shared by several services |
| Accretion | adds a party to an existing medium, one change at a time | more ends, gradually | a new consumer on an existing topic |
| Indirection | puts a queue, cache or log between two parties | an inside, and later more ends | a distributor writing to a log that ingesters consume |
| Control | adds a loop that reads a shared signal and acts on it | an inside with gain | a limit divided by the number of members a ring reports |
| Substrate | relies on a shared environment taken as given | more ends and views, usually unrecorded | an update channel every node reads |
| Replication | runs more copies of a component, or more views of a medium | more copies, divergent views | three copies of one writer on one record |
| Coexistence | runs two versions side by side during a rollout or migration | two views of one medium | a dual write to an old and a new store |
| Inherited default | an upstream project changes a default | a changed inside, the incidence unchanged | a schedule set by default in an operating system |

{{ layer(n=1, type="Bound", id="moves-bookkeeping") }}The table has one property that holds by inspection. Every move in the table adds something to a seam or creates a new one, and none of the eight takes anything away. A medium loses parties only through deliberate acts the moves do not include: retiring a party, splitting the medium into several, or giving it to one owner.

<div style="margin:1.5em 0;">
<canvas id="diagram-genesis" role="img" aria-label="Eight panels, one per genesis move, each drawing the incidence after the move. Pooling: services A and B share one database, and their two stores are crossed out. Accretion: a producer and a consumer on a topic, joined by a new consumer. Indirection: a writer writes a log that a reader consumes, and the push between them is crossed out. Control: each copy counts the members of a membership medium and admits its share of a shared limit. Substrate: nodes of two regions both read one update schedule, an operating system default. Replication: three copies of one writer on one record. Coexistence: an old and a new version write one store. Inherited default: services A and B share a cache whose default size an upstream release changed, drawn as a dashed line from the release." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-genesis');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.4,"bp":600,"cols":2,"nmax":380,"ph":210,"legend":[["comp","a component, or a copy"],["med","a medium"],["off","what the move replaced"],["dash","a value read or set, with no request"]],"panels":[{"title":"Pooling","sub":"two stores become one","nodes":[{"id":"a","k":"comp","label":"Service A","x":0.25,"y":0.0},{"id":"b","k":"comp","label":"Service B","x":0.75,"y":0.0},{"id":"sa","k":"med","label":"Store of A","x":0.08,"y":0.52,"off":true},{"id":"sb","k":"med","label":"Store of B","x":0.92,"y":0.52,"off":true},{"id":"db","k":"med","label":"Shared database","x":0.5,"y":1.0,"w":0.5}],"edges":[{"a":"a","b":"db","k":"line","label":""},{"a":"b","b":"db","k":"line","label":""}],"result":"more ends"},{"title":"Accretion","sub":"a party joins, one change at a time","nodes":[{"id":"p","k":"comp","label":"Producer","x":0.12,"y":0.0},{"id":"c1","k":"comp","label":"Consumer","x":0.5,"y":0.0},{"id":"c2","k":"comp","label":"New consumer","x":0.88,"y":0.0},{"id":"t","k":"med","label":"Topic","x":0.5,"y":1.0}],"edges":[{"a":"p","b":"t","k":"arrow","label":""},{"a":"t","b":"c1","k":"arrow","label":""},{"a":"t","b":"c2","k":"arrow","label":""}],"result":"more ends, gradually"},{"title":"Indirection","sub":"a log replaces the push","nodes":[{"id":"d","k":"comp","label":"Writer","x":0.12,"y":0.0},{"id":"i","k":"comp","label":"Reader","x":0.88,"y":0.0},{"id":"push","k":"comp","label":"Push","x":0.5,"y":0.0,"off":true},{"id":"l","k":"med","label":"Log","x":0.5,"y":1.0}],"edges":[{"a":"d","b":"l","k":"arrow","label":"writes"},{"a":"l","b":"i","k":"arrow","label":"consumes"}],"result":"an inside, and later more ends"},{"title":"Control","sub":"a loop reads a shared signal and acts","nodes":[{"id":"d","k":"comp","label":"Each copy","x":0.5,"y":0.0,"w":0.5},{"id":"r","k":"med","label":"Membership","x":0.12,"y":1.0,"w":0.44},{"id":"t","k":"med","label":"Shared limit","x":0.88,"y":1.0,"w":0.44}],"edges":[{"a":"r","b":"d","k":"dash","label":"counts members"},{"a":"d","b":"t","k":"arrow","label":"admits its share"}],"result":"an inside with gain"},{"title":"Substrate","sub":"a shared environment taken as given","nodes":[{"id":"r1","k":"comp","label":"Region 1 nodes","x":0.12,"y":0.0,"w":0.44},{"id":"r2","k":"comp","label":"Region 2 nodes","x":0.88,"y":0.0,"w":0.44},{"id":"os","k":"med","label":"Update schedule","x":0.5,"y":1.0,"l2":"an operating system default","w":0.6}],"edges":[{"a":"os","b":"r1","k":"arrow","label":""},{"a":"os","b":"r2","k":"arrow","label":""}],"result":"more ends, usually unrecorded"},{"title":"Replication","sub":"one writer becomes three copies","nodes":[{"id":"w1","k":"comp","label":"Copy 1","x":0.12,"y":0.0,"w":0.3},{"id":"w2","k":"comp","label":"Copy 2","x":0.5,"y":0.0,"w":0.3},{"id":"w3","k":"comp","label":"Copy 3","x":0.88,"y":0.0,"w":0.3},{"id":"rec","k":"med","label":"Record","x":0.5,"y":1.0}],"edges":[{"a":"w1","b":"rec","k":"line","label":""},{"a":"w2","b":"rec","k":"line","label":""},{"a":"w3","b":"rec","k":"line","label":""}],"result":"more copies, divergent views"},{"title":"Coexistence","sub":"two versions run side by side","nodes":[{"id":"o","k":"comp","label":"Old version","x":0.12,"y":0.0},{"id":"n","k":"comp","label":"New version","x":0.88,"y":0.0},{"id":"st","k":"med","label":"One store","x":0.5,"y":1.0,"l2":"written by both"}],"edges":[{"a":"o","b":"st","k":"line","label":""},{"a":"n","b":"st","k":"line","label":""}],"result":"two views of one medium"},{"title":"Inherited default","sub":"the same parties, a new inside","nodes":[{"id":"a","k":"comp","label":"Service A","x":0.12,"y":0.0},{"id":"b","k":"comp","label":"Service B","x":0.45,"y":0.0,"w":0.3},{"id":"up","k":"comp","label":"Upstream release","x":0.81,"y":0.0,"w":0.39},{"id":"c","k":"med","label":"Cache","x":0.31,"y":1.0,"l2":"default size changed","w":0.56}],"edges":[{"a":"a","b":"c","k":"line","label":""},{"a":"b","b":"c","k":"line","label":""},{"a":"up","b":"c","k":"dash","label":"default"}],"result":"a changed inside, no new end"}]};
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
<figcaption>Every genesis move adds to a seam, and none takes anything away. Each panel is the incidence after one move, with what the move replaced crossed out. Seven moves add ends, copies or an inside. The eighth, an inherited default, leaves every line where it was and changes what the medium does, so a review that reads the incidence sees no change.</figcaption>
</div>

<span id="inherited-defaults"></span>

{{ layer(n=2, type="Fit", id="inherited-default-distinct") }}Seven of the moves change the incidence itself. The eighth leaves the incidence as it was and changes the inside alone, so inherited defaults stand as a separate move, apart from coexistence and substrate. After an inherited default changes, every party touches the same medium in the same roles, and the medium behaves differently. A review of the incidence, or of any drawing made from it, reports no change, because there is none to report there.

{{ layer(n=2, type="Fit", id="moves-misfiled") }}Some instances combine moves and are easy to misfile. An observability pipeline is accretion, control and substrate at once: log shippers and scrapers draw on shared host and backend capacity, and an error storm produces more logs, which closes a loop. A merger of two systems is pooling with coexistence: tenant identifiers and authentication realms collide. Platform consolidation is pooling done below the application, with no commit in any application's repository.

## Cairn, Version by Version

Cairn is the original metrics backend this series builds to the pattern of Mimir, one version at a time, each with a frozen diagram and a design note. The versions follow the order in which Mimir's family acquired its features, so the history of Cairn replays a dated history. Cairn's versions are designed, and their rising number of seams cannot show that seams rise in general. What each version can show is what one move did to the seams it touched, measured in the simulation with the release's settings. Each finding below is a property of the simulated backend, tagged as an Estimate, and the design note of each version lists the seeds behind every count.

<span id="cairn-v1"></span>

{{ layer(n=3, type="Estimate", id="cairn-v1") }}**Version 1: pooling.** Every tenant writes to one ring of ingesters, and each ingester holds the recent series of every tenant whose series hash to it. Series churn from many tenants arrives at every ingester at once. When a rollout replaced every writer pod, live memory doubled on all six ingesters at the same moment, and all six were killed within 30 minutes, 16 kills in all, since each restart replayed both generations of series. Two unhealthy ingesters of six fail every recent read, since a read needs a quorum of each sample's replicas: in the ten minutes after two hosts were lost, 44 reads failed and none succeeded. Both are counts from one seeded run.

<span id="cairn-v2"></span>

{{ layer(n=3, type="Estimate", id="cairn-v2") }}**Version 2: indirection through a bucket.** Blocks move to object storage, and a compactor maintains an index of them that queriers read. The bucket gains a writer that deletes. A compactor that stays down fails every query that needs the store: all 77 in the hour after the index passed its age limit failed, though the bucket and every store-gateway were healthy. A deletion delay shorter than the store-gateways' keep window fails queries with nothing to reject the setting. At 30 minutes, queries failed in two of seven seeds, one in the first and three in the fifth.

<span id="cairn-v3"></span>

{{ layer(n=3, type="Estimate", id="cairn-v3") }}**Version 3: indirection through caches and a queue.** A results cache and a query-frontend with a fair queue are added. Splitting a heavy query by day let the frontend answer queries that the chunk limit had refused whole, and the dashboards that shared the queriers saw their 99th percentile rise from 0.12 seconds in version 2 to a median of 9.2 seconds over 30 seeds. A scheduler crash stranded the requests it held until their callers' 30-second timeout.

<span id="cairn-v4"></span>

{{ layer(n=3, type="Estimate", id="cairn-v4") }}**Version 4: accretion.** A ruler joins the ingester ring as a fourth party and adds its own ring and rule storage. A rule changed through the bucket reached its ruler within one poll interval without the rule cache and within two with it. A new tenant's first rule group set through the API stopped in 7 of 30 seeds for 600 to 720 seconds, reproducing a fault Mimir's tracker records.

<span id="cairn-v5"></span>

{{ layer(n=3, type="Estimate", id="cairn-v5") }}**Version 5: substrate, control and coexistence.** Every ring moves from a consensus store to gossip by Mimir's documented migration. Limits become global, divided by the number of members a ring reports. Tenants get shuffle shards. A ring that grew from six ingesters to twelve halved each ingester's share of a tenant's series limit at once. After a rollout of the tenant's pods, 2% to 6% of its current series could not be queried, though the tenant had never passed 70% of its limit. A rate limit divided by the distributors' count admitted 1.20 to 1.28 times the tenant's rate for 40 seconds after a distributor joined, and 0.75 to 0.78 for about a minute after one was lost.

<span id="cairn-v6"></span>

{{ layer(n=3, type="Estimate", id="cairn-v6") }}**Version 6: indirection through a log.** Distributors write to a partitioned log, and ingesters consume their partitions. Strongly consistent reads wait until the ingesters have consumed up to the offsets the log reported. The in-place migration runs both write paths side by side. The findings of this version carry the rest of the post.

{{ layer(n=2, type="Fit", id="cairn-reading") }}Each version's main finding sits at a seam the version's move created or changed, and none sits in a component. A reader can take the list as a map from moves to the failures they make possible, at the grain of one backend. Whether real systems fail at these seams as often as the simulation does is a question about workloads the simulation does not answer.

## A Change in Flight

Most of the moves reach a running system as a change: a new value of a setting, a new version of a component, a new store. Such a change cannot happen at one instant. A component runs as copies, and each copy switches when it restarts or rereads its configuration. A medium keeps data, and what was written before the switch remains after every copy has moved on. For a while the medium holds old and new values at once, and whatever condition its parties need must hold for every combination it holds.

{{ layer(n=1, type="Bound", id="raft-joint") }}Consensus protocols met this problem first, for the set of servers itself. Ongaro and Ousterhout's Raft paper puts it in one sentence: "It isn't possible to atomically switch all of the servers at once, so the cluster can potentially split into two independent majorities during the transition." Raft's answer is to pass through a configuration that is neither the old nor the new: "the cluster first switches to a transitional configuration we call joint consensus", in which agreement needs a majority of each{{ cite(ref="2", title="Ongaro, D. & Ousterhout, J. (2014). In Search of an Understandable Consensus Algorithm, USENIX ATC 2014, extended version") }}. The definitions below lift that argument from a set of servers to any condition among the settings of a medium's parties.

<span id="def-5"></span>
<details>
<summary>Definition 5 (Configuration and Live Set): the values a medium's parties run, the condition the medium needs among them, and every combination the medium holds during a change</summary>

**Definition 5** (Configuration and Live Set). *Let {% katex() %}m{% end %} be a medium with parties {% katex() %}P_m{% end %}. Each party {% katex() %}c{% end %} runs a value {% katex() %}\theta_c{% end %} of the settings that the medium's inside reads, and a configuration {% katex() %}\theta = (\theta_c)_{c \in P_m}{% end %} assigns one value to every party. The condition {% katex() %}\Phi_m(\theta){% end %} holds when the medium keeps its contract under {% katex() %}\theta{% end %}. Data written into {% katex() %}m{% end %} carries the value of the copy that wrote it, and the medium serves it to its readers for a lifetime {% katex() %}\ell_m{% end %}. At time {% katex() %}t{% end %} the live set is*

{% katex(block=true) %}
\Lambda(t) = \Big\{ \theta : \theta_c \in V_c(t) \ \text{for every } c \in P_m \Big\}
{% end %}

where:

* {% katex() %}V_c(t){% end %}: the values of party {% katex() %}c{% end %} present in {% katex() %}m{% end %} at {% katex() %}t{% end %}: the value each running copy of {% katex() %}c{% end %} holds, and, for a writer, every value under which data still kept in {% katex() %}m{% end %} was written
* {% katex() %}\ell_m{% end %}: the lifetime, so a writer's value stays in {% katex() %}V_c{% end %} for {% katex() %}\ell_m{% end %} after its last copy stops writing under it

*A change is safe when {% katex() %}\Phi_m{% end %} holds on every configuration in {% katex() %}\Lambda(t){% end %} at every moment of the change.*

</details>

{{ layer(n=2, type="Fit", id="def5-why-product") }}The live set takes every combination of the values present, one per party, because copies of different parties meet through the medium in every pairing. An old reader reads what a new writer wrote, and a new reader reads what an old writer left. A medium does not hold its data grouped by configuration, so a reader cannot ask only the matching writers.

<span id="def-6"></span>
<details>
<summary>Definition 6 (Step Graph and Schedule): the configurations a change can pass through, joined where one component switches</summary>

**Definition 6** (Step Graph and Schedule). *A change moves a set {% katex() %}S \subseteq P_m{% end %} of components from configuration {% katex() %}\theta{% end %} to {% katex() %}\theta'{% end %}. Each component {% katex() %}c \in S{% end %} can run values from a set {% katex() %}A_c{% end %} that holds its old value {% katex() %}\theta_c{% end %} and its new value {% katex() %}\theta'_c{% end %} and may hold others. The step graph has a vertex for each configuration whose components outside {% katex() %}S{% end %} keep their values and whose components in {% katex() %}S{% end %} take values from their {% katex() %}A_c{% end %}. An edge joins two vertices that differ in the value of one component, and a rolling change of that component traverses it. While it does, both of its endpoints are in the live set. A schedule is a path from {% katex() %}\theta{% end %} to {% katex() %}\theta'{% end %}.*

{% katex(block=true) %}
\begin{aligned}
V &= \Bigl\{ \vartheta : \vartheta_c = \theta_c \ \text{for } c \notin S, \ \ \vartheta_c \in A_c \ \text{for } c \in S \Bigr\} \\[6pt]
E &= \Bigl\{ \{\vartheta, \vartheta^{*}\} \subseteq V : \bigl|\{ c : \vartheta_c \ne \vartheta^{*}_c \}\bigr| = 1 \Bigr\}
\end{aligned}
{% end %}

where:

* {% katex() %}V{% end %}: the vertices, every configuration the change can pass through
* {% katex() %}E{% end %}: the edges, pairs of configurations that differ in the value of exactly one component
* {% katex() %}\vartheta, \vartheta^{*}{% end %}: two configurations of the graph

</details>

{{ layer(n=2, type="Fit", id="def6-simultaneous") }}Changing two components "at once" is no edge of the step graph. With copies switching at different moments, a simultaneous change of two components interleaves both edges. The first copy to switch makes one intermediate configuration live, and while both rollouts are under way both are live together. The measure of view skew in [What an Arrow Carries](@/blog/2026-12-13/index.md) gives the length of that window: copies rereading on independent timers of period {% katex() %}T{% end %} disagree for {% katex() %}T(n-1)/(n+1){% end %} on average. Stamping the change with the moment it takes effect narrows the window to the spread of the copies' clocks, and no clock spread is zero.

<span id="prop-3"></span>
<details>
<summary>Proposition 3 (The Third Configuration): when both mixed configurations of a change across two parties break the medium's condition, every schedule over the old and new values fails, the simultaneous change included, and a value outside both is necessary. Where a party writes data the other reads, the second switch waits at least the data's lifetime</summary>

**Proposition 3** (The Third Configuration). *Let a change move two parties {% katex() %}a{% end %} and {% katex() %}b{% end %} of a medium {% katex() %}m{% end %} from {% katex() %}(x, y){% end %} to {% katex() %}(x', y'){% end %}, with {% katex() %}\Phi_m{% end %} holding at both. The parties are two components, or two groups of copies of one component, each group then taken as a party of Definition 5, and no two copies, of one party or of both, switch at the same moment.*

1. *If {% katex() %}\Phi_m{% end %} fails at {% katex() %}(x', y){% end %} and at {% katex() %}(x, y'){% end %}, every schedule whose values stay within {% katex() %}\{x, x'\} \times \{y, y'\}{% end %} has a failing configuration in its live set, and so does the change of both parties at once. A safe schedule passes through a configuration in which {% katex() %}a{% end %} or {% katex() %}b{% end %} runs a third value.*
2. *If {% katex() %}b{% end %} reads data that {% katex() %}a{% end %} writes into {% katex() %}m{% end %}, and {% katex() %}\Phi_m{% end %} fails between data written under {% katex() %}x{% end %} and the value {% katex() %}y'{% end %}, then {% katex() %}b{% end %}'s switch to {% katex() %}y'{% end %} cannot begin until {% katex() %}\ell_m{% end %} after the last copy of {% katex() %}a{% end %} stopped writing under {% katex() %}x{% end %}.*
3. *One value {% katex() %}x''{% end %} of {% katex() %}a{% end %} with {% katex() %}\Phi_m(x'', y){% end %} and {% katex() %}\Phi_m(x'', y'){% end %} suffices for item 1, through the schedule {% katex() %}(x, y) \to (x'', y) \to (x'', y') \to (x', y'){% end %}, with the second step begun at least {% katex() %}\ell_m{% end %} after the first one ends when item 2's hypothesis holds, and the third begun at least {% katex() %}\ell_m{% end %} after the second one ends when it holds with the roles of {% katex() %}a{% end %} and {% katex() %}b{% end %} exchanged.*

*Under item 2's hypothesis, with* {% katex() %}t_a{% end %} *the moment the last copy of* {% katex() %}a{% end %} *stops writing under* {% katex() %}x{% end %} *and* {% katex() %}t_b{% end %} *the moment the first copy of* {% katex() %}b{% end %} *switches to* {% katex() %}y'{% end %},*

{% katex(block=true) %}
t_b \;\ge\; t_a + \ell_m .
{% end %}

*When each party also reads what the other writes, item 2 holds in each direction, with the roles of* {% katex() %}a{% end %} *and* {% katex() %}b{% end %} *exchanged.*

*Proof.* **Item 1 (Paths over the old and new values).** A schedule restricted to {% katex() %}\{x, x'\} \times \{y, y'\}{% end %} is a path from {% katex() %}(x, y){% end %} to {% katex() %}(x', y'){% end %} on a square, since each edge switches one party. Its first edge enters either {% katex() %}(x', y){% end %} or {% katex() %}(x, y'){% end %}, putting a failing configuration into the live set. Changing both parties at once does not escape this. No two copies switch at the same moment, so the first copy to switch, of either party, puts {% katex() %}(x', y){% end %} or {% katex() %}(x, y'){% end %} into {% katex() %}\Lambda(t){% end %} while every other copy still runs its old value, and both fail. While the two rollouts overlap, both are in {% katex() %}\Lambda(t){% end %} together. Avoiding both mixed corners forces at least one party outside {% katex() %}\{x, x'\}{% end %} or {% katex() %}\{y, y'\}{% end %}.

**Item 2 (Data lifetime wait).** Take a datum written under {% katex() %}x{% end %} just as the last copy of {% katex() %}a{% end %} switches. By Definition 5 it remains live for {% katex() %}\ell_m{% end %} after that switch, keeping {% katex() %}x \in V_a(t){% end %} throughout {% katex() %}[t_a, t_a + \ell_m){% end %}. Any copy of {% katex() %}b{% end %} running {% katex() %}y'{% end %} during that interval puts {% katex() %}(x, y'){% end %} into {% katex() %}\Lambda(t){% end %}, breaking {% katex() %}\Phi_m{% end %}.

**Item 3 (Safe three-step schedule).** Along the first edge {% katex() %}(x, y) \to (x'', y){% end %}, live pairs lie in {% katex() %}\{x, x''\} \times \{y\}{% end %}. Waiting {% katex() %}\ell_m{% end %} lets data from {% katex() %}x{% end %} expire before the second edge, leaving live pairs in {% katex() %}\{x''\} \times \{y, y'\}{% end %}. Where {% katex() %}a{% end %} also reads data that {% katex() %}b{% end %} writes, data written under {% katex() %}y{% end %} keeps {% katex() %}y \in V_b(t){% end %} for {% katex() %}\ell_m{% end %} after the second edge ends, and a copy of {% katex() %}a{% end %} running {% katex() %}x'{% end %} in that time would put the failing {% katex() %}(x', y){% end %} into {% katex() %}\Lambda(t){% end %}, so the third edge waits for it, as item 2 with the roles exchanged requires. On the final edge, live pairs then sit inside {% katex() %}\{x'', x'\} \times \{y'\}{% end %}. By hypothesis, {% katex() %}\Phi_m{% end %} holds on every live configuration throughout all three edges. {% katex() %}\square{% end %}

</details>

> Moving house with friends who write letters. If the family moves first, letters keep arriving at an empty house. If the friends change their address books first, letters go to a house the family has no key to yet. No order of the two works, and changing both on one day still leaves letters in the post. Mail forwarding is the third configuration: for a while the old address delivers to the new one. It has to run as long as a letter can take to arrive, so stopping it on the day the last friend updates the address book loses the letters already on their way.

{{ layer(n=2, type="Fit", id="prop3-content") }}The first item is the one with content a definition does not supply. Its conclusion is that a correct change can require a configuration that is neither the starting point nor the goal, and that no amount of care with order or timing replaces it. The second puts a floor under a wait, and the floor comes from the medium's stock, which neither component holds. Where one mixed configuration holds and the other fails, the step graph gives the rest directly: switching first the party whose new value is compatible with the other's old one is safe, and the reverse order fails. The consequence follows from the definitions alone, so the post states it as text.

{{ layer(n=1, type="Bound", id="prop3-instances") }}Each part of the statement has a well-known instance. Raft's joint consensus is the third configuration for a set of servers. Parallel change, as Sato documented it, splits a change of an interface into "three distinct phases: expand, migrate, and contract", and its first phase is a third value: "In the expand phase you augment the interface to support both the old and the new versions"{{ cite(ref="3", title="Sato, D. (2014). Parallel Change, martinfowler.com bliki") }}. The Kubernetes version skew policy is the case where one mixed configuration holds. The kubelet "must not be newer than kube-apiserver" and "may be up to three minor versions older", and the policy draws the conclusion itself: "The supported version skew between components has implications on the order in which components must be upgraded"{{ cite(ref="4", title="The Kubernetes Authors. Version Skew Policy, kubernetes.io") }}.

{{ layer(n=1, type="Bound", id="prop3-failures") }}The failures the proposition describes are common. Zhang and six coauthors studied 123 upgrade failures in 8 distributed systems. "About two thirds of software upgrade failures are caused by incompatible interaction between two software versions. The interaction occurs through either persistent data (60%) or network messages (40%), with the latter being a particular concern during rolling upgrades"{{ cite(ref="5", title="Zhang, Y. and six coauthors (2021). Understanding and Detecting Software Upgrade Failures in Distributed Systems, SOSP 2021") }}. In the terms of this post, persistent data is a medium with a lifetime, the case of the second item. Network messages between versions are the mixed configurations a rolling change makes live, the case of the first.

{{ layer(n=2, type="Fit", id="prop3-what-new") }}The proposition claims no new mechanism. What it states generally is where the instances come from: a condition among the settings of different parties of one medium, a live set that takes every combination of the values present, and a wait set by the medium's lifetime. That generality is what lets it be checked against procedures written by people who never framed them this way.

## The Window of a Change

{{ layer(n=1, type="Bound", id="window-why") }}Proposition 3 says which configurations a change makes live. How long a failing configuration stays live, its {% term(url="#the-window-of-a-change", def="The time during which at least one failing configuration of a change is live, from the first copy that switches until no mixed configuration remains.") %}exposure{% end %}, decides how many requests meet it. [What an Arrow Carries](@/blog/2026-12-13/index.md) measured the time copies of one component disagree after a change, when each rereads its configuration on an independent timer: {% katex() %}T(n-1)/(n+1){% end %} on average for {% katex() %}n{% end %} copies and a period {% katex() %}T{% end %}. A change across two parties has two sets of copies, and the medium between them holds data that outlives the switch.

<span id="prop-4"></span>
<details>
<summary>Proposition 4 (The Window of a Change): a simultaneous change of two parties keeps a failing configuration live from the first copy's switch until the readers have all switched and the old data has outlived the writers' last switch, and keeps both mixed configurations live together for a share of that time fixed by the copy counts</summary>

**Proposition 4** (The Window of a Change). *Take item 1 of Proposition 3, with party {% katex() %}a{% end %} running {% katex() %}n_a{% end %} copies that write data of lifetime {% katex() %}\ell{% end %} into the medium and party {% katex() %}b{% end %} running {% katex() %}n_b{% end %} copies that read it. Let every copy switch at its own moment, uniform over a period {% katex() %}T{% end %} and independent of the others, and let {% katex() %}n = n_a + n_b{% end %}.*

1. *A failing configuration is live from the first switch of any copy until the later of {% katex() %}b{% end %}'s last switch and {% katex() %}\ell{% end %} after {% katex() %}a{% end %}'s last switch. Without a lifetime that is the span of all {% katex() %}n{% end %} moments, and its expected length {% katex() %}W{% end %} is the view skew of {% katex() %}n{% end %} copies.*
2. *Without a lifetime, both mixed configurations are live together for an expected {% katex() %}W_2{% end %}.*
3. *With {% katex() %}\ell \ge T{% end %}, the expected exposure is {% katex() %}W_\ell{% end %}, which grows one for one with the lifetime.*

{% katex(block=true) %}
\begin{aligned}
W &= T\,\frac{n-1}{n+1} \\[6pt]
W_2 &= T\left[1 - \frac{2}{n_a+1} - \frac{2}{n_b+1} + \frac{2}{n+1} + \frac{2\, n_a!\, n_b!}{(n+1)!}\right] \\[6pt]
W_\ell &= \ell + T\left[\frac{n_a}{n_a+1} - \frac{1}{n+1}\right]
\end{aligned}
{% end %}

where:

* {% katex() %}n_a, n_b{% end %}: the copies of the writing and the reading party
* {% katex() %}T{% end %}: the period over which each copy's moment of switching falls, a reload period or the length of a rollout
* {% katex() %}\ell{% end %}: the lifetime of data in the medium, Definition 5's {% katex() %}\ell_m{% end %} written without its subscript

*Proof.* **Item 1 (Exposure union).** Write {% katex() %}f_a, l_a{% end %} for the first and last switches among {% katex() %}a{% end %}'s copies and {% katex() %}f_b, l_b{% end %} for {% katex() %}b{% end %}'s. Mixed configuration {% katex() %}(x', y){% end %} is live on {% katex() %}(f_a, l_b){% end %}, while {% katex() %}(x, y'){% end %} is live on {% katex() %}(f_b, l_a + \ell){% end %} by Definition 5. Because {% katex() %}f_a \le l_a + \ell{% end %} and {% katex() %}f_b \le l_b{% end %}, an empty interval leaves the other running from {% katex() %}\min(f_a, f_b){% end %} to {% katex() %}\max(l_b, l_a + \ell){% end %}, and two nonempty ones each begin before the other ends, so they overlap. Either way their union spans {% katex() %}\bigl(\min(f_a, f_b),\, \max(l_b, l_a + \ell)\bigr){% end %}. At {% katex() %}\ell = 0{% end %}, this is the range of {% katex() %}n{% end %} independent uniform variables, with expected length {% katex() %}W = T(n-1)/(n+1){% end %}.

**Item 2 (Joint mixed window).** At {% katex() %}\ell = 0{% end %}, both mixed configurations are live together on {% katex() %}(f_a, l_a) \cap (f_b, l_b){% end %}. With {% katex() %}u = t/T{% end %}, the span of {% katex() %}k{% end %} uniform switches covers {% katex() %}u{% end %} with probability {% katex() %}p_k(u) = 1 - (1-u)^k - u^k{% end %}. By independence across parties:

{% katex(block=true) %}
W_2 = T \int_0^1 p_{n_a}(u)\, p_{n_b}(u)\, du
{% end %}

Expanding the product and applying the Beta integral {% katex() %}\int_0^1 u^p (1-u)^q\, du = p!\, q! / (p + q + 1)!{% end %} gives the closed form for {% katex() %}W_2{% end %}.

**Item 3 (Persistent data regime).** When {% katex() %}\ell \ge T{% end %}, we have {% katex() %}l_a + \ell \ge \ell \ge T \ge l_b{% end %}, so the exposure ends at {% katex() %}l_a + \ell{% end %} (mean {% katex() %}\ell + T n_a / (n_a + 1){% end %}) and begins at {% katex() %}\min(f_a, f_b){% end %} (mean {% katex() %}T / (n + 1){% end %}), giving {% katex() %}W_\ell{% end %}. {% katex() %}\square{% end %}

</details>

<span id="window-check"></span>

{{ layer(n=3, type="Estimate", id="window-check") }}Each closed form was checked against 20,000 seeded draws of the copies' moments, for equal copy counts from 1 to 24, for three unequal pairs and for three lifetimes. Every drawn mean fell within about two standard errors of its exact value. Three copies of each party keep a failing configuration live for 0.71 of the period and both mixed configurations for 0.30, and 24 copies each raise the shares to 0.96 and 0.88. A party of one copy has no span. The two mixed configurations are never live together, and the exposure is still the span of the other party's copies and the one moment.

<div style="margin:1.5em 0;">
<canvas id="chart-window" role="img" aria-label="Line chart. The x axis is the number of copies of each of the two parties, from 1 to 24. The y axis is a share of the period over which the copies switch. The upper line is the expected time some mixed configuration is live, the lower line the expected time both are live together. Circles are the means of seeded draws. 1 copy: 0.33 and 0.00. 2 copies: 0.60 and 0.13. 3 copies: 0.71 and 0.30. 4 copies: 0.78 and 0.43. 6 copies: 0.85 and 0.58. 8 copies: 0.88 and 0.67. 12 copies: 0.92 and 0.77. 16 copies: 0.94 and 0.83. 24 copies: 0.96 and 0.88." style="width:100%;height:330px;display:block;"></canvas>
<figcaption>A simultaneous change keeps a failing configuration live for most of the period its copies switch over, and the share grows with the copies. Each party has the same number of copies, each switching at an independent uniform moment. The upper line is the view skew of What an Arrow Carries for both parties' copies together, 0.71 of the period with three copies each. The lower line is the time both mixed configurations are live at once, zero with one copy each and 0.30 with three. A writer whose data outlives the change adds the data's lifetime: with three writers, eight readers and a lifetime of 4 periods the expected exposure is 4.67 periods.</figcaption>
<script>
(function(){var S={"id":"chart-window","h":330,"ml":[40,40],"mr":[12,12],"mt":28,"mb":40,"els":[{"t":"line","pts":[[1,0.3333],[2,0.6],[3,0.7143],[4,0.7778],[5,0.8182],[6,0.8462],[7,0.8667],[8,0.8824],[9,0.8947],[10,0.9048],[11,0.913],[12,0.92],[13,0.9259],[14,0.931],[15,0.9355],[16,0.9394],[17,0.9429],[18,0.9459],[19,0.9487],[20,0.9512],[21,0.9535],[22,0.9556],[23,0.9574],[24,0.9592]],"c":"b","w":2},{"t":"line","pts":[[1,0.0],[2,0.1333],[3,0.3],[4,0.4254],[5,0.5159],[6,0.5826],[7,0.6334],[8,0.6732],[9,0.7053],[10,0.7316],[11,0.7536],[12,0.7723],[13,0.7884],[14,0.8023],[15,0.8145],[16,0.8253],[17,0.8349],[18,0.8435],[19,0.8513],[20,0.8583],[21,0.8647],[22,0.8705],[23,0.8759],[24,0.8808]],"c":"e","w":2},{"t":"pt","x":1,"y":0.3353,"c":"b","r":3.5,"open":true},{"t":"pt","x":1,"y":0.0,"c":"e","r":3.5,"open":true},{"t":"pt","x":2,"y":0.5991,"c":"b","r":3.5,"open":true},{"t":"pt","x":2,"y":0.1313,"c":"e","r":3.5,"open":true},{"t":"pt","x":3,"y":0.7126,"c":"b","r":3.5,"open":true},{"t":"pt","x":3,"y":0.2999,"c":"e","r":3.5,"open":true},{"t":"pt","x":4,"y":0.7783,"c":"b","r":3.5,"open":true},{"t":"pt","x":4,"y":0.4252,"c":"e","r":3.5,"open":true},{"t":"pt","x":6,"y":0.8464,"c":"b","r":3.5,"open":true},{"t":"pt","x":6,"y":0.5818,"c":"e","r":3.5,"open":true},{"t":"pt","x":8,"y":0.8822,"c":"b","r":3.5,"open":true},{"t":"pt","x":8,"y":0.6718,"c":"e","r":3.5,"open":true},{"t":"pt","x":12,"y":0.9202,"c":"b","r":3.5,"open":true},{"t":"pt","x":12,"y":0.773,"c":"e","r":3.5,"open":true},{"t":"pt","x":16,"y":0.9395,"c":"b","r":3.5,"open":true},{"t":"pt","x":16,"y":0.8254,"c":"e","r":3.5,"open":true},{"t":"pt","x":24,"y":0.959,"c":"b","r":3.5,"open":true},{"t":"pt","x":24,"y":0.881,"c":"e","r":3.5,"open":true},{"t":"txt","x":24.6,"y":1.0292000000000001,"s":"a failing configuration live","n":"some live","al":"right","c":"b","b":true},{"t":"txt","x":24.6,"y":0.8008000000000001,"s":"both mixed configurations live","n":"both live","al":"right","c":"e","b":true},{"t":"txt","x":0.4,"y":1.07,"s":"lines exact, circles from seeded draws","n":"circles: seeded draws","al":"left","c":"sub"}],"X":{"lo":0.0,"hi":25.0,"ticks":[[1,"1"],[4,"4"],[8,"8"],[12,"12"],[16,"16"],[20,"20"],[24,"24"]],"title":"copies of each party","ntitle":"copies each"},"Y":{"lo":0.0,"hi":1.12,"ticks":[[0.0,"0.00"],[0.25,"0.25"],[0.5,"0.50"],[0.75,"0.75"],[1.0,"1.00"]],"title":"share of the period T","ntitle":"share of T"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="window-reading") }}A change of both parties at once leaves the exposure as long as the time every copy of both takes to switch, which approaches the whole period as the copies grow. Adding copies to a party widens the window, and a faster rollout narrows it only by narrowing {% katex() %}T{% end %}. The lifetime enters whole. With three writers, eight readers and data that lives four periods, the expected exposure is 4.67 periods. A medium that keeps data for hours under a rollout of minutes is exposed for hours whatever the order of the switches. The third configuration of Proposition 3 leaves the window as long and makes every configuration live in it a working one.

## Three Migrations, One Shape

{{ layer(n=2, type="Fit", id="check-prediction") }}Mimir's documentation and deployment configuration describe three migrations of a running cluster. If Proposition 3 is right, each must have a third configuration exactly where both mixed configurations fail, an order where one of them holds, and a wait at least as long as the lifetime of the data the condition reads. A step a procedure contains that the proposition does not require is either an observation step or a finding about the procedure. A step the proposition requires that a procedure lacks is a finding the other way. The prediction was written before the procedures were read against it, and the three readings follow.

<div style="margin:1.5em 0;">
<canvas id="diagram-migrations" role="img" aria-label="Two panels, each a square of four configurations of two parties, old values at the top left and new values at the bottom right, with the procedure drawn as arrows. First, both mixed configurations break, as when the rings move from Consul to gossip and when ingest storage is enabled in place: both mixed corners are crossed out, and the path runs through a third value outside old and new, first with the old value leading and then with the new, and ends with the third value switched off. Second, one mixed configuration holds, as when shuffle sharding is enabled: only new readers with old writers is crossed out, and the path switches the writers first and the readers after the lifetime of the data they read." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-migrations');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.42,"bp":700,"cols":2,"nmax":400,"ph":340,"legend":[["comp","a configuration the condition holds on"],["off","a mixed configuration that breaks it"],["med","a third value, outside old and new"]],"panels":[{"title":"Both mixed configurations break","sub":"rings to gossip, ingest storage in place","nodes":[{"id":"oo","k":"comp","label":"A: old","x":0.0,"y":0.0,"l2":"B: old"},{"id":"no","k":"comp","label":"A: new","x":1.0,"y":0.0,"l2":"B: old","off":true},{"id":"on","k":"comp","label":"A: old","x":0.0,"y":1.0,"l2":"B: new","off":true},{"id":"nn","k":"comp","label":"A: new","x":1.0,"y":1.0,"l2":"B: new"},{"id":"m1","k":"med","label":"Third value","x":0.5,"y":0.36,"l2":"the old value leads"},{"id":"m2","k":"med","label":"Third value","x":0.5,"y":0.68,"l2":"the new value leads"}],"edges":[{"a":"oo","b":"m1","k":"arrow","label":"switch on"},{"a":"m1","b":"m2","k":"arrow","label":"switch the lead"},{"a":"m2","b":"nn","k":"arrow","label":"switch off"}],"result":"a third value, outside old and new"},{"title":"One mixed configuration holds","sub":"shuffle sharding: writers, then readers","nodes":[{"id":"oo","k":"comp","label":"writers: old","x":0.0,"y":0.0,"l2":"readers: old"},{"id":"no","k":"comp","label":"writers: new","x":1.0,"y":0.0,"l2":"readers: old"},{"id":"on","k":"comp","label":"writers: old","x":0.0,"y":1.0,"l2":"readers: new","off":true},{"id":"nn","k":"comp","label":"writers: new","x":1.0,"y":1.0,"l2":"readers: new"}],"edges":[{"a":"oo","b":"no","k":"arrow","label":"writers|first"},{"a":"no","b":"nn","k":"arrow","label":"readers after|the data's|lifetime"}],"result":"an order, and a wait"}]};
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
<figcaption>Mimir's three documented migrations take one of two shapes. Each panel is a change of two parties, drawn as the four configurations of their old and new values, with a mixed configuration crossed out where it breaks the condition the medium needs. Where both mixed configurations break, the procedure passes through a third value outside old and new: the mirror of the ring stores when the rings move from Consul to gossip, and the dual write when ingest storage is enabled in place. Where one holds, as when shuffle sharding is enabled, the procedure is an order, writers first, and a wait as long as the data the readers need, 13 hours in the documentation. The in-place migration to ingest storage states its switches and leaves out the 12-hour wait its data needs.</figcaption>
</div>

| Migration | Mixed configurations | What the procedure does | Wait the proposition requires |
|---|---|---|---|
| Rings from a consensus store to gossip | both fail: two processes on different stores see different rings | a third value, the multi store, with writes mirrored | until every entry is rewritten in the new store, one heartbeat |
| Shuffle sharding of ingesters, enabled | writers first holds, readers first fails | an order, with a wait | the ingesters' retention, 13 hours, stated |
| Ingest storage, in place | both fail: readers ask ingesters that receive nothing, or that hold nothing yet | a third value, the dual write | the queriers' store cut-off, 12 hours, not stated |

<span id="kv-migration"></span>

{{ layer(n=4, type="Measured", id="kv-migration") }}**Rings, from a consensus store to gossip.** Every component that uses a ring reads and writes it, so the parties of the change are the copies of every ring client. A distributor reading the consensus store and an ingester registered only in gossip do not see each other, and the same holds the other way, so both mixed configurations fail. The documented procedure has six steps. The first and fifth roll out every component, and the three between change only the runtime configuration: mirroring on, the primary store switched, mirroring off{{ cite(ref="6", title="Grafana Labs. Grafana Mimir documentation and the Grafana Mimir 3.2.7 release") }}. The {% term(url="#kv-migration", def="A ring store that sends every call to a primary store and, with mirroring on, copies every write to a secondary store as well.") %}multi store{% end %} with mirroring is the third value. Each owner rewrites its ring entry with every heartbeat, so once mirroring has run for one heartbeat the new store holds every entry, and the procedure needs no longer wait than that.

<span id="kv-measured"></span>

{{ layer(n=3, type="Estimate", id="kv-measured") }}Cairn's version 5 runs the six steps on a running cluster. None of ten runs dropped a sample or failed a read, and mirroring reported no error. At the switch of the primary the processes disagreed about which store was primary for 64.5 to 89 seconds, with a median of 77, because each rereads the runtime configuration on its own schedule. Mirroring covered the whole interval, which is what the third value is for.

{{ layer(n=4, type="Measured", id="shuffle-migration") }}**Shuffle sharding, enabled on a running cluster.** The parties are the writers, which place each tenant's samples on its shard of ingesters, and the queriers, which read them. Writers on shards with queriers reading every ingester is safe, since the queriers ask a superset. Queriers reading only the shard while samples still sit on every ingester is not. One mixed configuration holds, so an order suffices, and the order is forced: writers first. The data the condition reads is the samples written before the writers switched, which stay on ingesters outside the shard for the ingesters' retention, 13 hours. Mimir's documented procedure is exactly that: turn off the queriers' sharding, enable the writers', wait at least the retention period, and turn the queriers' sharding back on.

{{ layer(n=2, type="Fit", id="shuffle-decrease") }}The same four steps serve for making a tenant's shard smaller, and there they hold a third value. Distributors and queriers read one per-tenant setting for the shard size, so neither can switch without the other. Turning the queriers' sharding off gives the readers a value outside both sizes, compatible with either. The documentation states the condition behind it: without the steps, "the queriers and rulers can't determine the previous shard size", and results can be "inaccurate or incomplete".

<span id="shuffle-measured"></span>

{{ layer(n=3, type="Estimate", id="shuffle-measured") }}Cairn's version 5 measured the difference. A tenant's shard went from six ingesters to three in a cluster older than the 13-hour lookback, while a query every ten minutes asked for everything written so far. Over three seeds, without the procedure, 71 of 90 queries came back short, from 0.2 to 12.0 hours after the change, and the worst lacked 19% to 22% of the acknowledged samples. Nothing was dropped and no query failed: the samples sat in ingesters the queriers no longer asked. With the queriers' sharding switched off first and back on 13.2 hours later, no query was short. Making the shard larger hid nothing, because the readers' lookback keeps newly registered ingesters, which is the mixed configuration that holds.

<span id="ingest-migration"></span>

{{ layer(n=4, type="Measured", id="ingest-migration") }}**Ingest storage, in place.** Mimir's deployment configuration carries a migration from classic ingesters to {% term(url="#cairn-v6", def="The write path in which distributors write to a partitioned log and ingesters consume their partitions from it.") %}ingest storage{% end %} inside one cluster, as a sequence of switches tested step by step. The parties are the writers, distributors and rulers, which send to classic ingesters or to the log, and the queriers, which ask classic ingesters or the ingesters that consume the log. Writers on the log with queriers on classic ingesters fails, because the classic ingesters receive nothing new. Writers on classic ingesters with queriers on the partition ingesters fails, because those hold nothing yet. Both mixed configurations fail, and the procedure has the third value: for the migration, distributors write to both, and a write succeeds only when both paths take it. The data the condition reads is every sample written before the dual write began. It lives only in the classic ingesters, and after the switch the queriers ask the store only for data older than their store cut-off, 12 hours by default. Item 2 of the proposition therefore requires the queriers' switch to begin at least 12 hours after the dual write does. The configuration's steps state switches and say nothing about how long to wait between them.

<span id="ingest-measured"></span>

{{ layer(n=3, type="Estimate", id="ingest-measured") }}Cairn's version 6 runs the steps on a running cluster with 600 seconds of dual write before the switch, and asks a querier for each tenant's whole history 60 seconds after it. Every sample acknowledged before the dual write began was missing, in each of ten seeded runs: 10,000 to 10,200 samples, all that the run had acknowledged. Each sample came back when it aged past 12 hours and the store answered for it. Nothing was lost. It was hidden for the length of the wait the procedure leaves out.

{{ layer(n=4, type="Measured", id="ingest-published") }}Mimir's documentation also publishes a second route to the same architecture, through a new cluster on the same bucket, and that procedure states the wait. Ingesters hold about 12 to 13 hours of recent data, the page explains, so the operator should "continue double writing for at least that duration". The two procedures were written by the same builders for the same move, and the one that states the wait is the one whose dual write runs between two whole clusters.

<span id="ingest-dual-write"></span>

{{ layer(n=3, type="Estimate", id="ingest-dual-write") }}The third value carries a condition too. Proposition 3 needs {% katex() %}\Phi_m(x'', y'){% end %}: what the dual write produces must be readable by the queriers' new value, which means every acknowledged sample must reach the log. Mimir offers a switch that logs errors from the log during the migration and acknowledges the write anyway. With both followers of every partition lost for 120 seconds during the dual write and that switch on, 1,329 to 1,394 samples were acknowledged by the classic ingesters alone, and were missing after the switch. With the default, which fails the write, none was missing and the writers retried 26 to 28 times. When the log returned, their backlog met the rate limiter. Up to 1,382 samples were dropped on a 429, which the Prometheus release Mimir vendors does not retry by default.

{{ layer(n=4, type="Measured", id="handover") }}A step can also need a new value present before the old one's data expires, the reverse of the wait. The published procedure moves the compactors from the old cluster to the new one: the old ones to zero, then the new ones scaled out "ideally within 15 minutes. If the bucket index isn’t updated by the new cluster’s compactors within about an hour of stopping the old compactors, read queries can fail." Only the compactor writes the bucket index, and queriers refuse an index older than their maximum stale period, one hour by default. The index the queriers hold is the old value, and its lifetime in the medium is the stale period counted from when it was written.

<span id="handover-measured"></span>

{{ layer(n=3, type="Estimate", id="handover-measured") }}In Cairn's version 6, with the queriers reading the store from 10 minutes back so that a cluster four and a half hours old reaches the bucket index, a compactor gone for 15 minutes failed nothing. With it gone for 75 minutes, 139 to 166 probes failed in each of three seeded runs, every tenant's. The first failed 2,720 to 2,740 seconds after the compactor left, when the index passed the hour. It had been 886 to 893 seconds old when the compactor left. The compactor rewrites the index every 15 minutes. The index can therefore be up to 15 minutes old when it stops, and the handover has 45 minutes in the worst case and 60 at best. Failures went on for 400 to 980 seconds after the new compactor started. It writes a fresh index once it sees itself in its ring and finishes its first cleanup, and a querier rereads an index it loaded without error only every 15 minutes. The procedure's 15 minutes leaves room. The limit itself lives in three settings on two components, the compactor's cleanup interval and the queriers' stale period and sync interval, and the procedure names none of them.

{{ layer(n=2, type="Fit", id="check-result") }}The prediction held on all three migrations. The third value appears where both mixed configurations fail and nowhere else. The order appears where one holds. Every stated wait is at least the lifetime the proposition names. The one place no wait is stated is the one place a measurement finds samples hidden. A procedure written as a list of switches carries the configurations and leaves the waits to the operator, and the waits are where the medium's stock enters.

## One Lookback, Seven Settings

The migrations change a setting once and wait. Some settings are never meant to change at all. When an operator raises one, the condition behind it reaches across components that never call each other. Mimir's queriers ask the ingesters for the last 13 hours of a tenant's data and the store for anything older than 12. The overlap of an hour, in which either source can answer, is deliberate.

<span id="lookback-settings"></span>

{{ layer(n=4, type="Measured", id="lookback-settings") }}Raising that lookback touches more than the queriers. Every source that holds the recent data has to keep it at least as long as the queriers ask for it, and the queriers have to keep asking every source that holds it. Read from Mimir 3.2.7's source, the condition spans seven settings in three places. On the queriers sit the lookback itself, `-querier.query-ingesters-within`, and the store cut-off, `-querier.query-store-after`. The third querier setting is easy to miss. A querier stops asking a partition that has been inactive for longer than the smaller of its lookback and its own copy of `-blocks-storage.tsdb.retention-period`, a flag that belongs to the ingesters' storage and that every process parses. The code carries the reason in a comment: past that window "a partition's data isn't queried from ingesters, and its owners may be gone", and a partition with no owner would fail the query. On the ingesters sit their retention, the timeout after which an idle tenant's database is closed and deleted, and the delay before an inactive partition is deleted. The seventh setting lives in the deployment tooling: how long a scaled-down partition's ingesters are kept before they are removed.

{{ layer(n=4, type="Measured", id="lookback-copied") }}Mimir's deployment configuration encodes part of the condition by copying. It sets the partition deletion delay and the downscale delays from the queriers' lookback, so raising the lookback in that configuration moves those two with it. The ingesters' retention and idle timeout keep their defaults of 13 hours, as does the queriers' copy of the retention, which the configuration sets for no process. The flag's help text for the idle timeout states the condition in words: the value "should be equal or higher than -querier.query-ingesters-within flag to make sure that TSDB is not closed prematurely, which could cause partial query results". No component checks the two values against each other.

<span id="lookback-condition"></span>

{{ layer(n=1, type="Bound", id="lookback-condition") }}Written as one condition, a querier returns every sample of an hour only if the store answers for that hour before the last of the recent sources stops holding it or stops being asked. The store answers for data older than the cut-off. Each of the other six settings ends a window in which some source still holds the data and the queriers still reach it. With every value in hours,

{% katex(block=true) %}
q_s \;\le\; \min\big(q_i,\ r_q,\ r_i,\ \tau_i,\ d_p,\ d_s\big)
{% end %}

where:

* {% katex() %}q_s{% end %}: the queriers' store cut-off, 12 hours by default
* {% katex() %}q_i{% end %}: the queriers' lookback into the ingesters, 13 hours
* {% katex() %}r_q{% end %}: the queriers' copy of the ingesters' retention, which ends their asking of an inactive partition, 13 hours
* {% katex() %}r_i{% end %}: the ingesters' retention, 13 hours
* {% katex() %}\tau_i{% end %}: the ingesters' idle timeout, after which a tenant's database is closed, 13 hours
* {% katex() %}d_p{% end %}: the delay before an inactive partition is deleted, 13 hours
* {% katex() %}d_s{% end %}: how long the deployment tooling keeps a scaled-down partition's ingesters, 13 hours as Mimir's configuration sets it from the lookback

{{ layer(n=2, type="Fit", id="lookback-condition-reading") }}At the defaults the left side is 12 hours and the right 13, and the hour between them is the deliberate overlap. The settings live in three places, and the deployment configuration ties two of the six terms on the right to the lookback. Raising the cut-off to 24 hours makes the condition fail until every term on the right reaches 24. Each term left behind opens a window of hours in which a sample is held by nobody the queriers ask.

> A household keeps recent receipts in a kitchen drawer and files older ones in a box in the basement. To find every receipt of a month, someone searches the drawer for the last fortnight and the box for anything older than thirteen days, so one day is searched twice. The drawer is cleared every fourteen days by whoever cleans the kitchen, a rule the searcher never sees. If the searcher decides to start the box search at twenty days, the receipts between fourteen and twenty days old sit in the box where nobody looks, and they are gone from the drawer. Nothing was thrown away that should have been kept, and a week of receipts cannot be found. The start of the box search is the store cut-off, and the clearing of the drawer is one of the six windows it must not pass.

<div style="margin:1.5em 0;">
<canvas id="diagram-lookback_places" role="img" aria-label="Two panels. First, one condition in three places: the queriers, holding the store cut-off, the lookback and their copy of the retention, ask for the recent samples, which the ingesters hold under three windows, their retention, idle timeout and partition deletion delay, and which the deployment tooling keeps through one, its downscale delay. The queriers ask the store for anything older than the cut-off. Second, what the deployment configuration copies: the lookback is copied to the partition deletion delay and the downscale delay. The ingesters' retention, the idle timeout and the queriers' copy of the retention copy nothing and stay at 13 hours." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-lookback_places');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.42,"bp":600,"cols":2,"nmax":400,"ph":330,"legend":[["comp","a component, or a setting"],["med","where the samples are held"]],"panels":[{"title":"One condition, three places","sub":"every term must cover the cut-off","nodes":[{"id":"q","k":"comp","label":"Queriers","x":0.14,"y":0.0,"l2":"cut-off, two windows","w":0.46},{"id":"i","k":"comp","label":"Ingesters","x":0.84,"y":0.0,"l2":"three windows"},{"id":"t","k":"comp","label":"Deployment tooling","x":0.84,"y":1.0,"l2":"one window","w":0.42},{"id":"h","k":"med","label":"Recent samples","x":0.58,"y":0.5,"w":0.42},{"id":"s","k":"med","label":"Store","x":0.14,"y":1.0,"l2":"past the cut-off","w":0.42}],"edges":[{"a":"q","b":"h","k":"arrow","label":"asks"},{"a":"i","b":"h","k":"line","label":"holds"},{"a":"t","b":"h","k":"line","label":"keeps"},{"a":"q","b":"s","k":"arrow","label":""}],"result":"no component checks one value against another"},{"title":"What the configuration copies","sub":"raising the lookback moves two terms","nodes":[{"id":"l","k":"comp","label":"Lookback","x":0.5,"y":0.0,"l2":"set by the operator"},{"id":"dp","k":"comp","label":"Partition deletion","x":0.15,"y":0.42,"w":0.44},{"id":"ds","k":"comp","label":"Downscale delay","x":0.85,"y":0.42,"w":0.44},{"id":"ri","k":"comp","label":"Ingesters' retention","x":0.2,"y":1.0,"l2":"stays 13 hours","w":0.55},{"id":"ti","k":"comp","label":"Idle timeout","x":0.5,"y":0.74,"l2":"stays 13 hours","w":0.36},{"id":"rq","k":"comp","label":"Queriers' copy","x":0.85,"y":1.0,"l2":"stays 13 hours","w":0.44}],"edges":[{"a":"l","b":"dp","k":"arrow","label":"copied"},{"a":"l","b":"ds","k":"arrow","label":"copied"}],"result":"three terms stay at 13 hours"}]};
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
<figcaption>One condition spans seven settings, and the configuration ties two of them to the lookback. The store cut-off must not exceed any of the six windows in which a source still holds the recent samples and the queriers still reach it. Mimir's deployment configuration copies the lookback into the partition deletion and downscale delays, and the other three terms keep their 13 hours whatever the lookback.</figcaption>
</div>

<span id="lookback-measured"></span>

{{ layer(n=3, type="Estimate", id="lookback-measured") }}Cairn's version 6 measures each step of the condition. One partition of four was set inactive an hour into a run, and its ingesters were removed after the downscale delay. Every hour from 10 to 26 hours after that, a querier was asked for the hour before the partition went inactive, which held 23,500 acknowledged samples, 5,399 of them on that partition. The run uses Mimir's real time constants for 27 simulated hours, one seed for each setting of the values. At the defaults, nothing was missing at any hour. Raising the lookback to 25 hours alone changed nothing, because the store still answered for everything older than 12 hours. Raising the store cut-off to 24 hours with it began the losses. The removed partition's samples were missing from hour 13, when its ingesters went, and all 23,500 were missing from hour 17 to hour 23, after every ingester had deleted the blocks past its 13-hour retention. From hour 24 on, the store answered for the whole hour again.

<span id="lookback-steps"></span>

{{ layer(n=3, type="Estimate", id="lookback-steps") }}Each further setting moved a step of that staircase and none removed the loss alone. With the copied delays at 25 hours the partition and its ingesters stayed, and its samples were still missing from hour 14, because the queriers stopped asking it 13 hours after it went inactive. Raising the ingesters' retention to 25 hours kept the other partitions whole, and the inactive partition's 5,399 samples stayed missing from hour 14 to hour 23. Raising the idle timeout as well left exactly the same loss, because the queriers' copy of the retention was still 13 hours. With all seven raised, nothing was missing at any hour. Leaving only the idle timeout at its default brought the inactive partition's loss back, 5,399 samples from hour 14 to hour 23. Its ingesters closed the tenant's database after 13 idle hours while the queriers still asked them for it.

<div style="margin:1.5em 0;">
<canvas id="chart-lookback" role="img" aria-label="Strip chart. The x axis is hours after one partition of four went inactive, 10 to 26. Six rows, one per group of raised settings, each marking the hours when a querier asked for the hour before failed to return the partition's 5,399 samples, in blue, or all 23,500, in red. Defaults, or the lookback alone at 25 h, nothing missing. With it the store cut-off at 24 h, the partition missing from hour 13 to 16, all missing from hour 17 to 23. And the two delays the configuration copies, the partition missing from hour 14 to 16, all missing from hour 17 to 23. And the ingesters' retention, with or without the idle timeout, the partition missing from hour 14 to 23. All seven at 25 h, nothing missing. All seven but the idle timeout, the partition missing from hour 14 to 23. Dashed lines mark 13 and 24 hours." style="width:100%;height:360px;display:block;"></canvas>
<figcaption>Each raised setting moves a step of the loss, and only all seven together remove it. One partition of four went inactive an hour into the run, and every hour from 10 to 26 hours later a querier was asked for the hour before, 23,500 acknowledged samples with 5,399 of them on that partition. The rows raise the settings in the order of the text, and arms with the same outcome share a row. One seed for each setting, with Mimir's real time constants.</figcaption>
<script>
(function(){var S={"id":"chart-lookback","h":360,"ml":[14,20],"mr":[10,16],"mt":24,"mb":42,"els":[{"t":"vline","x":13,"c":"g","dash":true},{"t":"txt","x":13,"y":-0.75,"s":"13 h, the defaults","n":"13 h","al":"left","bl":"bottom","dx":4,"dy":-2,"c":"sub"},{"t":"vline","x":24,"c":"g","dash":true},{"t":"txt","x":24,"y":-0.75,"s":"24 h, the store cut-off","n":"24 h","al":"right","bl":"bottom","dx":-4,"dy":-2,"c":"sub"},{"t":"txt","x":9.5,"y":6.35,"s":"blue: the partition's 5,399 samples missing","n":"blue: the partition","al":"left","bl":"top","c":"b","b":true},{"t":"txt","x":26.5,"y":6.35,"s":"red: all 23,500 missing","n":"red: all","al":"right","bl":"top","c":"a","b":true},{"t":"txt","x":9.5,"y":5.22,"s":"defaults, or the lookback alone at 25 h: nothing missing","n":"defaults: nothing missing","al":"left","bl":"bottom","c":"ink","row":1},{"t":"rect","x0":12.5,"x1":16.5,"y0":3.83,"y1":4.17,"c":"b","al":0.85},{"t":"rect","x0":16.5,"x1":23.5,"y0":3.83,"y1":4.17,"c":"a","al":0.85},{"t":"txt","x":9.5,"y":4.22,"s":"with it the store cut-off at 24 h","n":"+ store cut-off","al":"left","bl":"bottom","c":"ink","row":1},{"t":"rect","x0":13.5,"x1":16.5,"y0":2.83,"y1":3.17,"c":"b","al":0.85},{"t":"rect","x0":16.5,"x1":23.5,"y0":2.83,"y1":3.17,"c":"a","al":0.85},{"t":"txt","x":9.5,"y":3.22,"s":"and the two delays the configuration copies","n":"+ copied delays","al":"left","bl":"bottom","c":"ink","row":1},{"t":"rect","x0":13.5,"x1":23.5,"y0":1.83,"y1":2.17,"c":"b","al":0.85},{"t":"txt","x":9.5,"y":2.22,"s":"and the ingesters' retention, with or without the idle timeout","n":"+ retention","al":"left","bl":"bottom","c":"ink","row":1},{"t":"txt","x":9.5,"y":1.22,"s":"all seven at 25 h: nothing missing","n":"all seven: nothing missing","al":"left","bl":"bottom","c":"ink","row":1},{"t":"rect","x0":13.5,"x1":23.5,"y0":-0.17,"y1":0.17,"c":"b","al":0.85},{"t":"txt","x":9.5,"y":0.22,"s":"all seven but the idle timeout","n":"all but idle timeout","al":"left","bl":"bottom","c":"ink","row":1}],"X":{"lo":9.5,"hi":26.5,"ticks":[[10,"10"],[12,"12"],[14,"14"],[16,"16"],[18,"18"],[20,"20"],[22,"22"],[24,"24"],[26,"26"]],"nticks":[[10,"10"],[14,"14"],[18,"18"],[22,"22"],[26,"26"]],"title":"hours after the partition went inactive","ntitle":"hours after"},"Y":{"lo":-0.75,"hi":6.35,"ticks":[],"title":"","ntitle":""}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="lookback-reading") }}The copy is a sound device and it does half the work. A copied default moves a value. It cannot carry the condition the value takes part in. That condition also involves values that are copied nowhere, and one of them sits on a different component under a flag that belongs to a third. Proposition 3's wait appears here in a quieter form. Every inactive partition's data has a lifetime in each of the places that hold it, and the queriers' read path is safe only while all of those lifetimes cover what the queriers ask for.

## Defaults Nobody Changed

The lookback is changed by an operator. The more common case is a default changed by the builders, and it reaches every deployment that upgrades.

{{ layer(n=4, type="Measured", id="census-method") }}Mimir's changelog records every change that alters behavior under a `[CHANGE]` heading, in a section for the binary and a section for the deployment configuration. Between release 2.0.0 and release 3.2.7 there are 165 such entries that mention a default. Each was classified by hand against a rubric fixed before the reading. An entry counts for a shared medium only when the parameter it changes appears in that medium's dynamics, the equation of Definition 3, so the count of media is a lower bound. Each entry was also marked for whether it changes the incidence, whether it states a condition across components, and whether it states an order of rollout.

<span id="census-result"></span>

{{ layer(n=4, type="Measured", id="census-result") }}Of the 165 entries, 75 set the inside of a shared medium. Of those, 62 left the incidence unchanged, which makes them inherited defaults for every operator who upgrades. The other 13 changed it, among them the moves of every ring to gossip, the bucket index, the query-scheduler deployed by default and the switch to global limits. The other entries change an interface between two components (28), stay inside one component (46), or concern tooling (16). The bucket and the runtime overrides lead with 14 entries each, followed by the gossip cluster with 13 and the caches with 10. Six of the 165 entries state a condition across components, two of them on a medium's inside, and two state a rollout order. Of the 62 entries that change a medium's inside with the incidence fixed, one states a condition: the store-gateways' window for ignoring recent blocks, set against the queriers' store cut-off.

<div style="margin:1.5em 0;">
<canvas id="chart-census" role="img" aria-label="Bar chart. The x axis lists Mimir's 22 release groups from 2.0.0 to 3.2.7: 2.0.0, the 20 minor releases after it and one group of patch releases. The y axis counts [CHANGE] entries that mention a default. Gray bars count every such entry, 165 in all. Blue bars count those that set a shared medium's inside, 75 in all. 2.0.0 has 41 entries, 22 of them on a medium. After it, blue bars range from 0 to 6, and a dashed line marks their mean over the 20 minor releases, 2.65." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Mimir's builders changed the inside of a shared medium in most releases, a few entries at a time. Each bar is one release group from 2.0.0 to 3.2.7: in gray, the [CHANGE] entries of its changelog that mention a default, and in blue, those that set a shared medium's inside, such as a cache's size or a bucket's timing. 2.0.0, the first release after the fork from Cortex, set 22. The 20 minor releases after it set 53 between them, 2.65 each on average, the dashed line, and 3 set none.</figcaption>
<script>
(function(){var S={"id":"chart-census","h":320,"ml":[34,40],"mr":[10,16],"mt":24,"mb":48,"els":[{"t":"rect","x0":0.62,"x1":1.38,"y0":0,"y1":41,"c":"g","al":0.3},{"t":"rect","x0":0.62,"x1":1.38,"y0":0,"y1":22,"c":"b","al":0.85},{"t":"rect","x0":1.62,"x1":2.38,"y0":0,"y1":3,"c":"g","al":0.3},{"t":"rect","x0":2.62,"x1":3.38,"y0":0,"y1":7,"c":"g","al":0.3},{"t":"rect","x0":2.62,"x1":3.38,"y0":0,"y1":5,"c":"b","al":0.85},{"t":"rect","x0":3.62,"x1":4.38,"y0":0,"y1":7,"c":"g","al":0.3},{"t":"rect","x0":3.62,"x1":4.38,"y0":0,"y1":5,"c":"b","al":0.85},{"t":"rect","x0":4.62,"x1":5.38,"y0":0,"y1":5,"c":"g","al":0.3},{"t":"rect","x0":4.62,"x1":5.38,"y0":0,"y1":3,"c":"b","al":0.85},{"t":"rect","x0":5.62,"x1":6.38,"y0":0,"y1":2,"c":"g","al":0.3},{"t":"rect","x0":5.62,"x1":6.38,"y0":0,"y1":1,"c":"b","al":0.85},{"t":"rect","x0":6.62,"x1":7.38,"y0":0,"y1":3,"c":"g","al":0.3},{"t":"rect","x0":6.62,"x1":7.38,"y0":0,"y1":1,"c":"b","al":0.85},{"t":"rect","x0":7.62,"x1":8.38,"y0":0,"y1":4,"c":"g","al":0.3},{"t":"rect","x0":7.62,"x1":8.38,"y0":0,"y1":2,"c":"b","al":0.85},{"t":"rect","x0":8.62,"x1":9.38,"y0":0,"y1":2,"c":"g","al":0.3},{"t":"rect","x0":9.62,"x1":10.38,"y0":0,"y1":8,"c":"g","al":0.3},{"t":"rect","x0":9.62,"x1":10.38,"y0":0,"y1":6,"c":"b","al":0.85},{"t":"rect","x0":10.62,"x1":11.38,"y0":0,"y1":2,"c":"g","al":0.3},{"t":"rect","x0":11.62,"x1":12.38,"y0":0,"y1":10,"c":"g","al":0.3},{"t":"rect","x0":11.62,"x1":12.38,"y0":0,"y1":3,"c":"b","al":0.85},{"t":"rect","x0":12.62,"x1":13.38,"y0":0,"y1":18,"c":"g","al":0.3},{"t":"rect","x0":12.62,"x1":13.38,"y0":0,"y1":4,"c":"b","al":0.85},{"t":"rect","x0":13.62,"x1":14.38,"y0":0,"y1":4,"c":"g","al":0.3},{"t":"rect","x0":13.62,"x1":14.38,"y0":0,"y1":1,"c":"b","al":0.85},{"t":"rect","x0":14.62,"x1":15.38,"y0":0,"y1":11,"c":"g","al":0.3},{"t":"rect","x0":14.62,"x1":15.38,"y0":0,"y1":1,"c":"b","al":0.85},{"t":"rect","x0":15.62,"x1":16.38,"y0":0,"y1":1,"c":"g","al":0.3},{"t":"rect","x0":15.62,"x1":16.38,"y0":0,"y1":1,"c":"b","al":0.85},{"t":"rect","x0":16.62,"x1":17.38,"y0":0,"y1":4,"c":"g","al":0.3},{"t":"rect","x0":16.62,"x1":17.38,"y0":0,"y1":2,"c":"b","al":0.85},{"t":"rect","x0":17.62,"x1":18.38,"y0":0,"y1":7,"c":"g","al":0.3},{"t":"rect","x0":17.62,"x1":18.38,"y0":0,"y1":3,"c":"b","al":0.85},{"t":"rect","x0":18.62,"x1":19.38,"y0":0,"y1":6,"c":"g","al":0.3},{"t":"rect","x0":18.62,"x1":19.38,"y0":0,"y1":4,"c":"b","al":0.85},{"t":"rect","x0":19.62,"x1":20.38,"y0":0,"y1":9,"c":"g","al":0.3},{"t":"rect","x0":19.62,"x1":20.38,"y0":0,"y1":6,"c":"b","al":0.85},{"t":"rect","x0":20.62,"x1":21.38,"y0":0,"y1":10,"c":"g","al":0.3},{"t":"rect","x0":20.62,"x1":21.38,"y0":0,"y1":5,"c":"b","al":0.85},{"t":"rect","x0":21.62,"x1":22.38,"y0":0,"y1":1,"c":"g","al":0.3},{"t":"hline","y":2.65,"c":"b","dash":true},{"t":"txt","x":22.7,"y":26,"s":"dashed: their mean after 2.0.0, 2.65 a minor release","n":"dashed: 2.65 after 2.0.0","al":"right","c":"b"},{"t":"txt","x":1.6,"y":41,"s":"2.0.0, the first release after the fork: 22 of 41 set a medium","n":"2.0.0: 22 of 41","al":"left","bl":"top","dx":4,"dy":2,"c":"ink"},{"t":"txt","x":22.7,"y":36,"s":"gray: every entry that mentions a default","n":"gray: every entry","al":"right","c":"sub"},{"t":"txt","x":22.7,"y":31,"s":"blue: those that set a shared medium's inside","n":"blue: a medium","al":"right","c":"b","b":true}],"X":{"lo":0.3,"hi":22.7,"ticks":[[1,"2.0"],[5,"2.4"],[9,"2.8"],[13,"2.12"],[17,"2.16"],[19,"3.0"],[21,"3.2"]],"nticks":[[1,"2.0"],[9,"2.8"],[17,"2.16"],[21,"3.2"]],"title":"Mimir release, 2.0.0 to 3.2.7","ntitle":"release"},"Y":{"lo":0,"hi":45,"ticks":[[0,"0"],[10,"10"],[20,"20"],[30,"30"],[40,"40"]],"title":"[CHANGE] entries that mention a default","ntitle":"entries"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

<span id="census-rater"></span>

{{ layer(n=4, type="Measured", id="census-rater") }}One reader classified the entries. The classification was therefore checked against a mechanical rule fixed before the reading: map each flag to a medium by its prefix. Of the 165 entries, 104 name a flag. The rule and the reading agreed on whether an entry sets a shared medium in 79% of them, a Cohen's kappa of 0.57, and named the same medium in 25 of their 32 joint calls. Reading every disagreement corrected two classifications, both per-tenant limits at the release that introduced them. The rest traced to the rule's coarseness, which reads every flag of the store-gateways' bucket store as the bucket and every move of a ring's store as the ring.

<span id="census-uncertainty"></span>

{{ layer(n=4, type="Measured", id="census-uncertainty") }}The census is one reading of one changelog, so each share it reports carries the uncertainty of a count. Treating the 165 entries as draws from the builders' practice, the exact 95% intervals of {% term(url="#census-uncertainty", def="An interval for a share computed from the binomial distribution itself, with each end chosen so that the observed count would fall that far out only 2.5% of the time.") %}Clopper and Pearson{% end %} put the share that sets a shared medium's inside between 0.38 and 0.53. The share of those that leave the drawing unchanged lies between 0.72 and 0.90. One inherited default in 62 states its condition. The interval for that share runs from below 0.001 to 0.087: even the upper end leaves more than nine in ten inherited defaults silent on what they mean for the other parties. The 53 changes over 20 minor releases give an exact Poisson interval of 1.99 to 3.47 a release, and their variance is 1.56 times their mean, so the changes come in mild bursts around the rate. Resampling the 104 entries that name a flag 10,000 times puts the prefix rule's kappa between 0.40 and 0.72, too wide for the rule to settle any single classification, which is why every disagreement was read.

{{ layer(n=2, type="Fit", id="census-reading") }}The census makes the second failure of the belief concrete. The builders changed the inside of a shared medium 22 times in release 2.0.0, the first after the fork from Cortex, and 2.65 times per minor release on average after it. The drawing was left as it was in five of six cases, and the changelog states what the change means for the other parties of the medium once in 62 times. That is no criticism of the changelog, which summarizes changes and links each to its pull request, where conditions may be stated. A changelog entry is what an operator reads at upgrade time. The census reads it from the medium's point of view. A default is a value in a condition its owner may never have written down, and the other parties of the condition sit in other components.

## Decoupling Converts

Indirection is the move engineers reach for on purpose, and it does what it promises. Version 6 of Cairn puts a partitioned log between the distributors and the ingesters, as Mimir's ingest storage does. A write is acknowledged once the log has it. Writers no longer wait on ingesters, and the interface from distributor to ingester disappears from the drawing.

<div style="margin:1.5em 0;">
<canvas id="diagram-decouple" role="img" aria-label="One panel. Distributors write to a log that acknowledges them, the ingesters consume the log, and queriers send strong reads that wait at the ingesters for the offset the log reported. Consuming and serving reads both run on the ingesters' cores. Not drawn: in version 5, before the log, the distributors pushed to the ingesters and waited on the same cores." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-decouple');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.38,"bp":10000,"cols":1,"nmax":560,"ph":320,"legend":[["comp","a component"],["med","a medium"]],"panels":[{"title":"A log between writers and ingesters","sub":"the push left the drawing, and the cores did not","nodes":[{"id":"d","k":"comp","label":"Distributors","x":0.2,"y":0.0,"l2":"the log acknowledges","w":0.44},{"id":"q","k":"comp","label":"Queriers","x":0.82,"y":0.0,"l2":"strong reads wait","w":0.39},{"id":"l","k":"med","label":"Log","x":0.12,"y":0.62,"w":0.24},{"id":"i","k":"comp","label":"Ingesters","x":0.66,"y":0.62,"l2":"consume, serve reads","w":0.44},{"id":"c","k":"med","label":"Ingesters' cores","x":0.64,"y":1.0,"w":0.46}],"edges":[{"a":"d","b":"l","k":"arrow","label":"writes"},{"a":"l","b":"i","k":"arrow","label":"consume"},{"a":"q","b":"i","k":"arrow","label":"wait for the offset"},{"a":"i","b":"c","k":"line","label":""}],"result":"heavy reads now slow strong reads, not writes"}]};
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
<figcaption>Decoupling moves the shared medium, and the cost follows it. In version 5 a push waited on the ingesters, whose cores also serve heavy reads, so the reads slowed every write. In version 6, drawn here, the log acknowledges the push, and the reads that must see the latest writes wait for the ingesters to consume them on the same cores. The interface left the drawing, and the cores stayed shared.</figcaption>
</div>

<span id="decouple-measured"></span>

{{ layer(n=3, type="Estimate", id="decouple-measured") }}The measurement asks where the cost of a heavy query goes. In a cluster where a request costs what a real one does, 32 tenants wrote steadily. From 600 seconds, 32 or 64 extra readers asked every second for the last hour of one tenant whose series span every ingester. A probe read a second tenant every 2 seconds, strongly in version 6. With no extra readers the busiest ingester ran at 54% to 59% of its cores in version 5 and 53% in version 6. In version 5, the ingesters serve writes and reads alike, and the busiest one saturated at both loads. The writers' 99th-percentile push latency rose from a median of 0.17 seconds over five seeds to 0.58 at 32 readers and 0.59 at 64, and at 64 readers it more than doubled in every seed. In version 6 every push took 8 milliseconds at every load, because the log acknowledges it. The cost moved to the reads that wait for the ingesters to consume: the probe's 99th-percentile wait at the ingesters rose from a median of 2.6 seconds to 3.0 and then 4.6. It rose at each step in four of five seeds.

<div style="margin:1.5em 0;">
<canvas id="chart-decoupling" role="img" aria-label="Line chart with a logarithmic y axis in seconds, from 4 milliseconds to 10 seconds, against extra readers 0, 32, 64. Medians over five seeds, each with a vertical line from the lowest seed to the highest. Version 5's writers' 99th-percentile push latency: 0.17, 0.58, 0.59 seconds. Version 6's: 0.008 seconds at every load. Version 6's 99th-percentile strong-read wait at the ingesters: 2.6, 3.0, 4.6 seconds." style="width:100%;height:340px;display:block;"></canvas>
<figcaption>Decoupling moved the cost of heavy reads from the writers to the strong reads. In version 5 the ingesters serve writes and reads alike, and the writers' push tail rose from 0.17 to 0.59 seconds when extra readers arrived. In version 6 the log acknowledges every write in 8 milliseconds whatever the load. The reads that wait for the ingesters to consume took the cost, their tail rising from 2.6 to 4.6 seconds. Medians over five seeds, with the spread of the seeds as vertical lines.</figcaption>
<script>
(function(){var S={"id":"chart-decoupling","h":340,"ml":[40,44],"mr":[10,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[0,0.1113],[0,0.2532]],"c":"a","w":1},{"t":"line","pts":[[32,0.4126],[32,0.9441]],"c":"a","w":1},{"t":"line","pts":[[64,0.4103],[64,0.948]],"c":"a","w":1},{"t":"line","pts":[[0,0.1743],[32,0.5751],[64,0.5876]],"c":"a","w":2,"mk":3},{"t":"txt","x":64,"y":0.4103,"s":"version 5: writers' push, 99th percentile","n":"v5 push","al":"right","bl":"top","dy":8,"c":"a","b":true},{"t":"line","pts":[[0,0.0081],[0,0.0081]],"c":"b","w":1},{"t":"line","pts":[[32,0.0081],[32,0.0081]],"c":"b","w":1},{"t":"line","pts":[[64,0.0081],[64,0.0081]],"c":"b","w":1},{"t":"line","pts":[[0,0.0081],[32,0.0081],[64,0.0081]],"c":"b","w":2,"mk":3},{"t":"txt","x":64,"y":0.0081,"s":"version 6: writers' push, 99th percentile","n":"v6 push","al":"right","bl":"bottom","dy":-8,"c":"b","b":true},{"t":"line","pts":[[0,2.043],[0,2.724]],"c":"e","w":1},{"t":"line","pts":[[32,2.703],[32,3.445]],"c":"e","w":1},{"t":"line","pts":[[64,4.376],[64,6.091]],"c":"e","w":1},{"t":"line","pts":[[0,2.61],[32,2.999],[64,4.574]],"c":"e","w":2,"mk":3},{"t":"txt","x":0,"y":2.61,"s":"version 6: strong-read wait, 99th percentile","n":"v6 wait","al":"left","bl":"bottom","dx":-4,"dy":-10,"c":"e","b":true}],"X":{"lo":-6,"hi":70,"ticks":[[0,"0"],[32,"32"],[64,"64"]],"title":"extra readers asking every second","ntitle":"extra readers"},"Y":{"lo":0.004,"hi":10,"log":true,"ticks":[[0.01,"10 ms"],[0.1,"0.1 s"],[1,"1 s"],[10,"10 s"]],"title":"seconds, logarithmic","ntitle":"seconds, log"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

<span id="decouple-reads-cheaper"></span>

{{ layer(n=3, type="Estimate", id="decouple-reads-cheaper") }}The two versions also read differently, and version 6 reads more cheaply. A query in version 6 asks one zone, one ingester per partition. In version 5 it asks nearly every ingester of the tenant's replication set, since all but one of each sample's replicas must answer. The same heavy query costs version 6's ingesters 60 series scans against version 5's 165, about 36%. Version 6 therefore answered almost every heavy query at 32 readers while version 5 answered 5,471 to 8,179 of them in 300 seconds. With no extra load, version 6's strongly consistent probe took a median of 1.08 to 1.39 seconds against 0.05 seconds for version 5's reads, which wait for nothing.

{{ layer(n=3, type="Estimate", id="decouple-conditions") }}The log removed one interface and added conditions that span owners. Each of the following is a finding of version 6, at a seam the log created, with its ranges over ten seeds, or three for the restart and the added partition:
- **Strong reads and the ring.** [What an Arrow Carries](@/blog/2026-12-13/index.md) read from the source that strongly consistent queries through a frontend outside the gossip cluster reach the ingesters without offsets. Version 6 measures what that costs. Each ingester then waits for its own next lookup of the newest offset, up to its half-second interval, where a request with offsets found the ingesters already past them. A group of rules that read each other took 0.50 to 0.77 seconds against 0.07 to 0.40 with frontends that join, and no request failed in either arm.
- **A restart and the ring.** A crashed ingester's ring entry stays healthy until its heartbeat times out, so queriers sent 3 to 6 queries to an ingester still catching up on its partition after a 10-second outage. It refused them and another zone answered.
- **A limit and the log.** A fifth partition, added while a tenant on every partition kept writing, divided that tenant's series limit at once. The old partitions refused 906 to 1,011 samples of series new to them, and the writers dropped none, because a write is acknowledged when the log takes it and refused only when an ingester consumes it. No writer was told.
- **The log and the rate limiter.** With two of the log's brokers lost, no write succeeded for 300 seconds and the writers held about 32,000 samples. When the brokers returned, the writers sent the backlog as fast as it was acknowledged, and the distributors' rate limiter refused 54% to 59% of it, which the writers dropped.

{{ layer(n=2, type="Fit", id="decouple-reading") }}Decoupling converts coupling. It removes the temporal coupling it targets and creates a medium with an inside that more parties can later join. The drawing records the removed interface and has no symbol for the inside. Each condition in the list spans two owners: the team that runs the log and the team that runs the ingesters, or the frontends and the gossip cluster, or the limiter and the writers. None of them is visible from either side alone.

> A post office where the same clerks take in parcels and answer questions. A crowd of questions slows everyone who came to post a parcel, because both wait in one line. A drop box by the door changes that: a parcel dropped in the box counts as posted at once, and the clerks sort the box when they can. A rush of questions no longer slows the posting. It slows the customer who asks whether a parcel just dropped has been sorted, who has to wait until the clerks, busy with the questions, have sorted the box down to that parcel. The drop box is the log. It removed the line at the counter and added a stock that the clerks and the people who maintain the box both depend on.

## Two Fixes That Leave the Seam Open

{{ layer(n=2, type="Fit", id="deadend-queue") }}**Decouple with a queue.** The first fix reads decoupling as subtraction. A team whose services are coupled through calls puts a queue between them and records less coupling, which is true of the calls. The queue is a medium with a stock, a delay and an order, and its parties are every producer and consumer that will ever use it, a set that grows by accretion with no further design decision. The previous section measured what the conversion moves. Writes stopped waiting on ingesters, strongly consistent reads started waiting on consumption, and four conditions appeared between owners who had shared nothing before. The fix is sound when its new medium enters the register with its parties, its lifetime and an owner. Read as subtraction, it removes the coupling from the drawing and leaves it in the system.

{{ layer(n=1, type="Bound", id="deadend-queue-count") }}The conversion has a count. Calls from {% katex() %}k{% end %} producers to {% katex() %}j{% end %} consumers are at most {% katex() %}kj{% end %} interfaces, each with two ends. A queue between them replaces those with one medium of {% katex() %}k + j{% end %} parties, whose instance arity is the sum of their copies, and gives it a stock. A party added later joins the same medium, so its arity only grows under accretion, while the interfaces removed stay removed. A read that must see the latest write waits for that write to leave the stock. Little's law states, for any stock in steady state, that the mean number of items held equals their arrival rate times the mean time each spends there. Applied to the log,

{% katex(block=true) %}
W = \frac{L}{\lambda}
{% end %}

where:

* {% katex() %}W{% end %}: the mean time a write waits in the log before the consumers apply it, which a read that must see it waits as well
* {% katex() %}L{% end %}: the mean number of writes held, the consumers' lag
* {% katex() %}\lambda{% end %}: the rate of writes

{{ layer(n=2, type="Fit", id="deadend-queue-law") }}With the write rate fixed, anything that slows the consumers raises the lag and the wait together, and the writers' wait does not move. The rise measured in the previous section is that law at work. The heavy reads took the ingesters' cores from consumption, the lag grew at the same write rate, and the strongly consistent probe's wait grew with it while every push stayed at 8 milliseconds.

<span id="deadend-queue-mimir"></span>

{{ layer(n=4, type="Measured", id="deadend-queue-mimir") }}Mimir's log shows the accretion already done. The Kafka topic took the place of the push from distributors to ingesters. In release 3.2.7 it has five parties: the distributors and the ruler append, the ingesters consume and commit their offsets, and the query-frontend and its counterpart on the rule path read the newest offset of each partition. The official diagrams draw two of the five.

{{ layer(n=2, type="Fit", id="deadend-test-alone") }}**Test the new version alone.** The second fix tests each component's new version thoroughly before it ships. Proposition 3 locates the failures this misses. A mixed configuration involves two versions, or two components, at once, and a test of either alone never contains it. The upgrade study quoted above found two thirds of upgrade failures in exactly that interaction. The data half of the proposition adds a second gap: a test that starts from an empty medium never meets the data an old version left behind, which is how the in-place ingest migration hides its samples. Testing a change in flight means testing the step graph's edges, with the medium holding data from the old configuration.

{{ layer(n=1, type="Bound", id="deadend-test-count") }}Definition 5 counts what the test leaves out. A test of a new version alone runs one configuration: every copy holds the new value, and the medium starts empty, so no data written under an old value is present. A change that rolls {% katex() %}k{% end %} parties of one medium from an old value to a new one, with their rollouts overlapping, takes each party's values from two, and its live set is every combination of them,

{% katex(block=true) %}
|\Lambda(t)| \;\le\; 2^{k}
{% end %}

with the bound reached while every rollout is under way, or while the medium still holds data from every old value. Two of those configurations are the old and new ones that tests run. The other {% katex() %}2^{k} - 2{% end %} pair an old value with a new one, and for two parties they are the two mixed configurations of Proposition 3.

{{ layer(n=2, type="Fit", id="deadend-test-data") }}Cairn's in-place migration shows the gap from the side of the data. The samples it hid were exactly those acknowledged before the dual write began, so the same steps run on a cluster that starts empty would hide nothing and pass. Each run hid all 10,000 to 10,200 samples acknowledged before the dual write, and differed from such a test only in what the medium held when the steps began.

{{ layer(n=2, type="Fit", id="deadend-common") }}Both fixes are sound for what they target. Each is judged at one party. The queue is judged by the interface it removes, and the test by the component it holds. The conditions that fail sit in the medium between the parties, which is where the second principle sends the review.

<div style="margin:1.5em 0;">
<canvas id="diagram-fixes2" role="img" aria-label="Two panels. First, decouple with a queue: k producers and j consumers, with the direct calls between them, one per pair, crossed out. The producers write a queue that has a stock, a delay and an order, the consumers read it, and a later party joins the same queue by accretion. Second, test the new version alone: the rollout runs old and new copies on one store that holds the old version's data. The old copies are crossed out and joined to the store by a dashed line, absent from a test of the new version alone, and the store's old data is marked absent from the test too." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-fixes2');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.4,"bp":700,"cols":2,"nmax":480,"ph":280,"legend":[["comp","a party, or its copies"],["med","a medium"],["off","removed, or absent from the test"],["dash","a party the test leaves out"]],"panels":[{"title":"Decouple with a queue","sub":"the calls go, a medium of k + j parties comes","nodes":[{"id":"pr","k":"comp","label":"Producers","x":0.15,"y":0.0,"l2":"k of them"},{"id":"calls","k":"comp","label":"Direct calls","x":0.5,"y":0.0,"l2":"one per pair","off":true},{"id":"co","k":"comp","label":"Consumers","x":0.85,"y":0.0,"l2":"j of them"},{"id":"q","k":"med","label":"Queue","x":0.5,"y":0.62,"l2":"stock, delay, order","w":0.5},{"id":"later","k":"comp","label":"Later party","x":0.85,"y":1.0,"l2":"by accretion"}],"edges":[{"a":"pr","b":"q","k":"arrow","label":""},{"a":"q","b":"co","k":"arrow","label":""},{"a":"later","b":"q","k":"line","label":"joins"}],"result":"fewer interfaces, one medium that keeps growing"},{"title":"Test the new version alone","sub":"the rollout's live set, and what the test lacks","nodes":[{"id":"o","k":"comp","label":"Old copies","x":0.15,"y":0.0,"off":true},{"id":"n","k":"comp","label":"New copies","x":0.85,"y":0.0},{"id":"st","k":"med","label":"One store","x":0.5,"y":1.0,"l2":"old data, absent from the test","w":0.65}],"edges":[{"a":"o","b":"st","k":"dash","label":""},{"a":"n","b":"st","k":"line","label":""}],"result":"the mixed configuration never runs in the test"}]};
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
<figcaption>Both fixes are sound for what they target and are judged at one party. A queue removes the calls from the drawing and adds one medium whose parties are every producer and consumer, with more joining later. A test of the new version alone leaves the medium unchecked: the rollout runs the old and new copies on one store that holds the old version's data, and the test holds neither the old copies nor that data, so the mixed configuration the rollout runs never runs in the test.</figcaption>
</div>

## The Second Principle: Reopen on Change

{{ layer(n=2, type="Fit", id="principle-why") }}Everything measured so far points at the second principle of seam-aware architecture. The first keeps a register of every seam as it stands. A register that is never reopened describes the system on the day someone wrote it. The census says how fast that day recedes: 2.65 changes to a shared medium's inside per minor release after the fork, in one well-run project, with the drawing unchanged in five of six. The migrations add the other half. Where a change spans two parties of one medium, the configurations it passes through and the waits it needs follow from the medium, and the waits are what a list of switches leaves out.

<div class="recap-box">
<span class="recap-label">Principle 2: Reopen on change</span>
<ul>
<li><strong>Statement.</strong> Every genesis move that touches a medium reopens that medium's register entry and the checks on it. A dependency upgrade that changes a default counts as one, and so do a migration, a new party and a change in a party's copies. For a change that spans two parties of one medium, the review lists the configurations the change will pass through, evaluates the medium's condition on each, and sets every wait from the lifetime of the data the condition reads.</li>
<li><strong>Protects.</strong> The condition each medium needs among its parties' settings, through every configuration a change makes live, which no review of the incidence sees.</li>
<li><strong>Why.</strong> Seams change through locally sound moves, and an inherited default changes a seam with the incidence fixed. Proposition 3 adds that a correct change across two parties can need a configuration that is neither its start nor its goal, and a wait that neither component holds.</li>
<li><strong>Check.</strong> Before release, each change is linked to the register entries of the media it touches. Each linked entry states its condition, the change lists its live set with the condition's verdict on each configuration, and every wait in its schedule is at least the lifetime of the data the next configuration reads.</li>
<li><strong>Example.</strong> The entry for Mimir's in-place migration to ingest storage below, whose missing wait hid every sample written before the dual write, and the entry for the Datadog morning that closes this section.</li>
</ul>
</div>

{{ layer(n=4, type="Measured", id="principle-mimir") }}Mimir's record shows where the check bites. Of the 62 changelog entries that changed a medium's inside with the incidence fixed, one states the condition the change touches, and 2 of all 165 entries state an order of rollout. The three documented migrations each list their configurations in full, which is the half that a procedure written as switches carries. Of the waits, the shuffle-sharding procedure states its 13 hours, and the in-place ingest migration states none of its 12. The compactor handover states 15 minutes and names none of the three settings that set its limit.

{{ layer(n=2, type="Fit", id="principle-cairn") }}Each Estimate of this post sits at a step of the check that the move's review skipped. The ring that grew from six ingesters to twelve changed a party's copies and halved each ingester's share of a tenant's series limit, which listing the parties before and after catches. The lookback's condition was written nowhere until the seven settings were read together. The in-place migration's missing wait hid all 10,000 to 10,200 samples acknowledged before the dual write, which finding the lifetime catches. The switch that acknowledges writes despite errors from the log broke the condition on the third value itself, which checking each configuration in flight catches.

{{ layer(n=2, type="Fit", id="pattern-drift-check") }}The principle is carried by a pattern, the Seam Drift Check.

<div class="recap-box">
<span class="recap-label">Pattern: Seam Drift Check</span>
<ul>
<li><strong>Serves.</strong> Principle 2, reopen on change.</li>
<li><strong>Problem.</strong> A change to one party silently invalidates a condition the medium depends on, and a review that reads the incidence sees no change. While the change runs, old and new values meet in the medium in every pairing.</li>
<li><strong>Solution.</strong> Tie each change that matches a genesis move to the register entries of every medium it reaches. Diff upgrades for changed defaults and place each in the medium whose dynamics read it. For a change across two parties, list the four configurations of old and new values, check each mixed one, and choose a third configuration or a forced order from the result. Set each wait from the lifetime of the data the next configuration reads, and record the live set and the waits in the change's entry.</li>
<li><strong>Resulting context.</strong> A seam is rechecked whenever one of its parties changes, and a migration's waits come from its media. The check costs review time on every upgrade, including the many whose entries show no condition touched, and a team that keeps it reads changelogs it used to skim.</li>
<li><strong>Relatives.</strong> Management of change in process safety, change impact analysis, configuration testing, parallel change, Raft's joint consensus, the Kubernetes version skew policy and the intermediate schema states of Google's F1 database. The check differs in its key: it is tied to the medium a change touches and to the configurations the change makes live, where those are tied to one interface, one version history or one system.</li>
<li><strong>Evidence.</strong> The census of 165 changed defaults in Mimir, the three documented migrations read against Proposition 3, and Cairn's runs of each migration's steps, which measured the samples a missing wait hides and the order a shrinking shard needs.</li>
<li><strong>Status.</strong> New, and tested so far on Mimir's record and Cairn's six versions.</li>
</ul>
</div>

{{ layer(n=4, type="Measured", id="change-full-entry") }}One entry written out field by field shows what the pattern asks for. The change is Mimir's in-place migration from classic ingesters to ingest storage.

- *Change and moves:* indirection, a log placed between the writers and the ingesters, and coexistence, both write paths running side by side for the length of the migration.
- *Media it touches:* the recent data the queriers read, held first by the classic ingesters and then by the ingesters that consume the log, and the log itself, which enters the register as a new medium.
- *Parties before and after:* before, distributors and rulers write to the classic ingesters and the queriers read them. After, the writers append to the log, the partition ingesters consume it, and the queriers read the partition ingesters. The log gains every writer and every consumer at once.
- *Condition:* every acknowledged sample is held, for every hour the queriers ask about, by a source they ask: the ingesters for the last 13 hours, the store for anything older than 12.
- *Configurations in flight:* both mixed configurations fail. Writers on the log leave the classic ingesters with nothing new, and queriers on the partition ingesters find nothing there yet. The third value is the dual write, and its condition holds only while every acknowledged sample reaches the log, which the switch that acknowledges writes despite errors from the log breaks when it is on.
- *Lifetime and waits:* a sample written before the dual write began lives only in the classic ingesters until it ages past the store cut-off, so the queriers' switch waits for at least 12 hours of dual write. The in-place procedure states no wait. The published route through a new cluster states it: "continue double writing for at least that duration".
- *Owner:* left empty, as in the entry of [What an Arrow Carries](@/blog/2026-12-13/index.md). The condition spans the writers, both groups of ingesters and the queriers, and the one document that holds all of them is the procedure that moves them.

{{ layer(n=2, type="Fit", id="change-fields") }}The entry keeps the register's fields for the media and adds what only a change has: its moves, its configurations in flight with the condition's verdict on each, and its waits with the lifetime each is set from. The move tells a reviewer where to look. An inherited default sends the review to the medium's dynamics, since the incidence will show nothing, and coexistence sends it to the live set, since two values will meet there.

{{ layer(n=1, type="Bound", id="change-moc") }}Process safety has regulated this review for more than three decades. The United States standard for processes that handle highly hazardous chemicals requires written procedures to manage changes to process chemicals, technology, equipment and procedures. Before a change, the procedures must address its technical basis, its effect on safety and health, the changes it makes to operating procedures, the "necessary time period for the change" and who authorizes it. One kind of change is exempt, "replacements in kind", defined as "a replacement which satisfies the design specification"{{ cite(ref="7", title="Occupational Safety and Health Administration. 29 CFR 1910.119, Process safety management of highly hazardous chemicals, paragraphs (b) and (l)") }}.

{{ layer(n=2, type="Fit", id="change-moc-reading") }}The exemption is where an inherited default enters. A dependency upgrade within a supported range reads as a replacement in kind, since every interface it touches still meets its specification. The exemption holds only as far as the specification names the values that matter. A default no specification mentions changes without leaving it, and the census found the condition behind such a change stated once in 62. Principle 2 narrows the exemption to fit media. An upgrade is a replacement in kind for a medium when it changes no value that the medium's dynamics read. The standard's time period is the wait of Proposition 3, set there by judgment and here by the medium's lifetime.

{{ layer(n=2, type="Fit", id="change-datadog") }}Written for the Datadog morning, an entry would read as follows. The change is a security update to systemd, delivered through a legacy channel the base image had enabled, an inherited default and a substrate move at once. It touches two media. The first is each node's routing table, whose parties are the network plugin, which writes the routes between containers, and systemd-networkd, which deleted them on restart. Its condition is that a restart of networkd leaves the plugin's routes in place. The second is the update schedule, which every node of all five regions reads and which the operating system sets by default to one window, 06:00 to 07:00 UTC. That medium is why the failure arrived everywhere within the hour: the schedule placed every node's switch in one window, so the change had no rollout to halt. Datadog's three remediations fill the entry's fields after the fact. Disabling the channel removes the change, configuring networkd to leave the routing table unchanged restores the condition, and the audit for similar legacy channels is the search for the other entries of the same move.

## Auditing Your Own Changes

{{ layer(n=2, type="Fit", id="audit-intro") }}The check needs no new tooling, and the first pass takes an afternoon. Take the last three design changes and the last three dependency upgrades of a system you run, and work through each.

1. **Name the move.** Place the change among the eight. A change can be several: a new consumer on an existing topic is accretion, and a new client library with a different pool size is also an inherited default.
2. **Find the media it touches.** For each, write down the parties before and after the change, with their copies. A party gained or a copy count raised is a change to the seam even when no code in the seam's other parties changed.
3. **Diff the defaults.** For an upgrade, read the changelog for changed defaults and place each in the medium whose behavior it sets. Expect most of them to be silent about the other parties.
4. **Write the condition.** For each medium, state what its parties need from each other's settings: a timeout above a delay, a retention above a lookback, a share that adds up to a total.
5. **List the configurations in flight.** For a change across two parties, write the four combinations of old and new values and check each mixed one. Both failing calls for a third configuration, and one failing forces an order.
6. **Find the lifetime.** For any medium that holds data written under the old value, find how long its readers will still see that data, and make every step that needs the data gone wait at least that long.

{{ layer(n=2, type="Fit", id="audit-two-sources") }}Read the defaults from two sources and keep both. The changelog lists the changes the builders chose to record. A project that publishes a reference of its settings with their defaults, as Mimir's configuration reference does for every parameter, allows a mechanical diff of two releases. That diff lists every changed default of a documented setting, the ones the changelog names and the ones it leaves out. Where the two disagree, the diff says what changed and the changelog says why. The same holds below the application. A base image, a driver or a managed service changes defaults too, and its release notes are the changelog of the substrate.

{{ layer(n=2, type="Fit", id="audit-lifetimes") }}Lifetimes are usually settings, and they come from a few families: retentions and deletion delays, cache expiries, sync, rescan and stale periods, heartbeat timeouts, and any lookback a reader uses to decide where to ask. Every wait Mimir's migrations needed came from one of them: the ingesters' 13-hour retention, the queriers' 12-hour store cut-off, one ring heartbeat, and the queriers' one-hour stale period for the bucket index.

{{ layer(n=2, type="Fit", id="audit-result") }}The output is a short list of the media whose conditions a change touched, with the configurations and waits of each change in flight. Where a step of a documented procedure has no wait and the medium has a lifetime, that step is the first place to look.

## The Binding Constraint, in Sequence

{{ layer(n=2, type="Fit", id="binding") }}[The Constraint Sequence Framework](@/blog/2025-12-27/index.md) orders work by the constraint that binds first. For a change in flight the first binding constraint is the configuration set: until the mixed configurations are listed and checked, no order and no wait can be chosen. The lifetime binds next, since it sets the waits once the configurations are known. Ownership binds last. A condition that spans two owners needs someone who answers for it, and that someone can act only on a condition that has been written down. The sequence in [What an Arrow Carries](@/blog/2026-12-13/index.md) put the list of media before everything else. This one runs inside each entry of that list whenever a party of the entry changes.

## Where the Model Stops

{{ layer(n=2, type="Fit", id="model-stops") }}The model is a choice of scope, and its edges are stated so that nothing outside them is read as covered.

- **A condition per medium.** Definition 5 attaches one condition to one medium. Conditions that join two media, such as a retry policy on one queue that depends on the timeout of another, are compositions the post does not derive.
- **Values only.** A configuration is a list of values. A new version of a component changes behavior in ways no list of settings captures, and the proposition covers those only where the change can be named as a value that the condition reads.
- **A lifetime without a distribution.** The lifetime is taken as a bound. Media that serve old data with a probability that falls over time, such as caches with eviction, need the wait set from a tail of that distribution, which the post does not compute.
- **The simulated backend.** Every Estimate comes from Cairn with Mimir's settings. Cairn models the mechanisms its scenarios exercise and leaves the rest out, so a finding is a statement about the design under those mechanisms.

## Where This Sits Among Known Results

{{ layer(n=1, type="Bound", id="known-reconfig") }}Reconfiguration of a running system has a long literature. Raft's joint consensus passes a cluster through a configuration that needs both majorities, and the reason Ongaro and Ousterhout give is the one Definition 6 formalizes: servers cannot switch at once. Parallel change carries the same move into interface design, and the Kubernetes skew policy states which mixed versions of its components are allowed and derives the order of upgrade from that. The upgrade study by Zhang and six coauthors measured how often the mixed configurations fail in practice.

{{ layer(n=1, type="Bound", id="known-schema") }}Databases met the same shape in schema change. Rae and four coauthors describe how F1, Google's distributed database, changes its schema while its servers move to the new schema at different times. They prove that a change adding or removing a public element in one step can leave the data inconsistent, so every such change passes through intermediate states, delete-only and write-only, in which an element is maintained and never read. The protocol keeps at most two schema versions in use at any moment by writing at most one schema per lease period, and a typical change with no reorganization takes 10 to 20 minutes{{ cite(ref="8", title="Rae, I. and four coauthors (2013). Online, Asynchronous Schema Change in F1, PVLDB 6(11)") }}.

{{ layer(n=2, type="Fit", id="known-schema-reading") }}In this post's terms, the intermediate states are third values for one element, and the limit of two schemas bounds the live set. The lease period is the wait: after it, every server that has not read the new schema has stopped committing. The database enforces the wait with a lease because it cannot ask its servers which schema they run. Mimir's migrations carry no lease, and their waits are left to the operator.

{{ layer(n=1, type="Bound", id="known-config") }}Configuration research has studied how settings interact and change. The census here differs in its unit. It reads the record a project keeps of its default changes and classifies each by the shared medium whose dynamics read the changed value.

{{ layer(n=1, type="Bound", id="known-config-change") }}Two lines of work treat a change of configuration as a change of code. Tang and seven coauthors describe Facebook's configuration management, where configuration is compiled from source with its dependencies extracted automatically. A change to a shared value recompiles every configuration that includes it in one commit, and validators check stated invariants before a change ships. In a three-month review of high-impact incidents, 16% were related to configuration management, and 22% of those were valid changes that exposed bugs in code{{ cite(ref="9", title="Tang, C. and seven coauthors (2015). Holistic Configuration Management at Facebook, SOSP 2015") }}. Sun and five coauthors test a configuration change in the context of the code it affects. Their ctests, 7,974 of them generated from the existing tests of five cloud systems, run that code with the changed values and catch changes that violate constraints nobody wrote down{{ cite(ref="10", title="Sun, X. and five coauthors (2020). Testing Configuration Changes in Context to Prevent Production Failures, OSDI 2020") }}.

{{ layer(n=2, type="Fit", id="known-config-reading") }}These tools reach the conditions of this post from the code. A copied value, in Facebook's compiler as in Mimir's deployment configuration, moves with its source, and a validator or a ctest checks a condition someone has stated or a test already exercises. The lookback condition spans three places and a flag that belongs to another component, and the census found 6 of 165 recorded changes that state any condition across components at all. The second principle asks for the check at the moment a change touches a medium, which is when a ctest runs, and asks that it cover the medium's other parties.

{{ layer(n=2, type="Fit", id="known-added") }}What this post adds is narrow. It states the instances above, from consensus to schema change, as one result about the parties of a medium, with the live set taking every combination of values present and the wait set by the medium's lifetime. It checks the result against the three documented migrations of a production system, one of which lacks a wait the result requires, and measures what the missing wait hides. And it counts, in one project's record, how often defaults change the inside of a shared medium with the drawing fixed, and how rarely the record states the condition the change touches.

## The Opening, Replayed

{{ layer(n=2, type="Fit", id="replay") }}Put the Datadog morning into the register. The update channel is a medium whose parties are every node of every region, tens of thousands of copies of one component, the operating system. Its inside is a schedule, and the schedule's value came from the operating system's default. No team chose it, and adding the channel to a drawing would have joined five regions that the architecture kept apart. The routing table of each node is a second medium, with two writers, the CNI plugin and networkd, and an order on restart that the operating system's configuration decided. Both seams arrived with the base image, which is the inherited default move twice. Nothing in either seam changed the incidence on the morning of the outage, so no review of the incidence could have flagged it.

{{ layer(n=2, type="Fit", id="replay-close") }}Datadog's three remediations line up with the principle. Disabling the update channel removed a medium. Configuring networkd to leave the routing table alone on restart fixed the order between the table's two writers. Auditing the fleet for similar channels was a search for media nobody had listed, the register of [What an Arrow Carries](@/blog/2026-12-13/index.md), made after the fact. None of the three adds or removes an arrow on any drawing of Datadog's regions.

## Falsification Criteria

Each criterion names an observation that would refute a claim of this post, with the prediction the post makes for it. The numbering continues from [What an Arrow Carries](@/blog/2026-12-13/index.md).

**F8 (the third configuration).**
- *Condition:* the documented procedures for migrating a running distributed system across two components, in any project with a public procedure, where the procedure itself states that both mixed configurations break a condition.
- *Prediction:* each such procedure passes through a configuration outside the four combinations of old and new values, a dual write, a mirror, a joint configuration or a reader that accepts both.
- *Refuted if:* such a procedure switches the two components directly, with copies switching at different moments, and its project reports no failure in the window.

**F9 (the missing wait).**
- *Condition:* Mimir 3.2.7 migrated in place to ingest storage by the steps of its deployment configuration, with the queriers switched less than 12 hours after the dual write began, at the default store cut-off.
- *Prediction:* a query for a tenant's history, made just after the switch, lacks the samples acknowledged before the dual write began, and each returns once it is older than the store cut-off.
- *Refuted if:* the queriers return those samples before they age past the cut-off.

**F10 (the queriers' copy of the retention).**
- *Condition:* Mimir 3.2.7 with ingest storage, the queriers' lookback raised to 25 hours and the store cut-off to 24 hours, every ingester setting of the lookback condition raised to match, and `-blocks-storage.tsdb.retention-period` left at its default on the queriers. A partition is scaled down and its ingesters kept.
- *Prediction:* queries for that partition's data return it until about 13 hours after the partition went inactive, and miss it from then until the data is older than the store cut-off.
- *Refuted if:* the queriers return the partition's data throughout.

**F11 (defaults without conditions).**
- *Condition:* the `[CHANGE]` entries of Mimir's releases after 3.2.7 that mention a default, classified by the rubric of the census.
- *Prediction:* fewer than one in five of the entries that set a shared medium's inside with the incidence unchanged state a condition across components.
- *Refuted if:* one in five or more do.

**F12 (the cost changes places).**
- *Condition:* a Mimir 3.2.7 cluster run in both architectures at the same write load, with extra queries for a tenant whose series span every ingester raising the busiest ingester's CPU use above 90%.
- *Prediction:* with classic ingesters the writers' 99th-percentile push latency at least doubles, and with ingest storage it stays within 20% of its value without the extra queries while strongly consistent reads slow.
- *Refuted if:* with ingest storage the push latency rises by more than 20%, or with classic ingesters it does not rise.

**F13 (the compactor handover).**
- *Condition:* Mimir 3.2.7 at its default compactor cleanup interval, querier sync interval and bucket-index stale period, in a cluster older than the 12-hour store cut-off, with every compactor stopped and none started for 75 minutes, while queries that need the store run steadily.
- *Prediction:* the first query to fail on the bucket index comes between 45 and 60 minutes after the last compactor stopped, according to how old the index was at that moment, and failures go on for up to 15 minutes after a compactor starts again.
- *Refuted if:* queries fail within 45 minutes of the stop, or none fails before a compactor starts.

**F14 (a smaller shard without the procedure).**
- *Condition:* Mimir 3.2.7 with shuffle sharding of ingesters, in a cluster older than the queriers' 13-hour lookback, with one tenant's shard size lowered in the runtime overrides in one step, and queries for everything the tenant wrote run every ten minutes afterwards.
- *Prediction:* some queries in the 12 hours after the change return fewer samples than were acknowledged, with no query failing and no sample dropped, and every query is complete once the hidden samples are older than the queriers' 12-hour store cut-off.
- *Refuted if:* every query in those 12 hours is complete, or a query is still short 13 hours after the change, past both the cut-off and the lookback.

## What This Post Did Not Claim

**Reversal condition.** The advice of this post is to list a change's configurations in flight and to derive its waits from the media it touches. It reverses where a change is atomic across all copies of all parties and the medium holds no data from before it, as in a system that is stopped, changed and then restarted with nothing in it. There the live set holds only the old and then the new configuration, and Proposition 3 has nothing to add.

### What Is Not Claimed

It is not claimed that Mimir's procedures are wrong. Each of the three has the configuration the proposition requires, and the in-place migration's missing wait hides samples without losing them. It is not claimed that Mimir's changelog should state every condition. A changelog summarizes, and the census measures what an operator reading it at upgrade time is told. Nor is it claimed that seams rise in number in general. Cairn's versions are designed, and the table of moves states a property of the moves, with whether real systems accumulate seams left to evidence the post does not have.

It is not claimed that the eight moves are complete. They were collected from documented instances, and the table's property holds for these eight by inspection. A ninth move that takes parties away without one of the deliberate acts named there would break the property, and the post does not rule one out. Nor is it claimed that the second principle costs little. The post measures what a missing check hides, and what the check costs a team in review time is left unmeasured.

The readings of known results are this post's. The schema protocol of Google's F1 database, Facebook's configuration compiler and ctests are read in the terms of media and live sets, and each paper states its scope in its terms. The process safety standard is cited for the shape of its review and for its exemption, with no claim that it applies to software. The entry for the Datadog morning rests on the public postmortem, and its two media, the routing table and the update schedule, are this post's reading of it.

### Where Each Claim Holds

Proposition 3 holds for any medium whose condition can be written over the values of its parties, under the definitions' assumption that copies switch at different moments and that data carries the value it was written under. Proposition 4 holds when every copy switches at an independent moment, uniform over one period, and data in the medium lives for a fixed time. Its first item is the view window of [What an Arrow Carries](@/blog/2026-12-13/index.md), whose law F6 tests on Mimir's overrides. The check of the three migrations holds for the procedures as published with Mimir 3.2.7. The census holds for one reader's classification of one project's changelog, with the mechanical rule as its check. Its intervals treat the entries as independent draws, and releases that bunch their changes make them too narrow. The Estimates hold for the simulated backend under the settings stated with each. Little's law holds for the log in steady state, and the wait it gives is a mean. The 99th percentiles measured in Cairn move with it there, and the law says nothing about tails. The bound on the live set assumes two values per party. A party that passes through a third value adds configurations, and the bound becomes the product of the number of values each party holds. The worked entry for the in-place migration holds for the procedure in release 3.2.7's deployment configuration, and F13 and F14 restate measurements of the simulated backend as predictions for the released system at its defaults.

### What Is Left Open

How a condition that spans two media composes is open, as is how to set a wait when a medium's lifetime is a distribution. Whether the share of default changes that state a condition is similar in other projects needs a census of their changelogs, and F11 tests only the next releases of this one. Which party should own a condition that spans two teams is not addressed here. Whether the drift check pays for itself needs data from teams that keep one, its review time set against the failures it prevents. How the check reaches a change of code that names no setting, a new version whose behavior changes, is open beyond the cases where the change can be written as a value the condition reads.

---

<sup>[1]</sup> Lê-Quôc, A. (2023). *2023-03-08 Incident: Infrastructure connectivity issue affecting multiple regions.* Datadog blog, 16 May 2023 (retrieved 2026-12-24). https://www.datadoghq.com/blog/2023-03-08-multiregion-infrastructure-connectivity-issue/. Sections Incident and impact, Root cause and Chronology.

<sup>[2]</sup> Ongaro, D. & Ousterhout, J. (2014). *In Search of an Understandable Consensus Algorithm.* 2014 USENIX Annual Technical Conference (USENIX ATC 14). Extended version, Section 6 and Figures 10 and 11. https://raft.github.io/raft.pdf.

<sup>[3]</sup> Sato, D. (2014). *Parallel Change.* martinfowler.com bliki, 13 May 2014 (retrieved 2026-12-24). https://martinfowler.com/bliki/ParallelChange.html.

<sup>[4]</sup> The Kubernetes Authors. *Version Skew Policy* (page last modified 14 April 2026, retrieved 2026-12-24). https://kubernetes.io/releases/version-skew-policy/. Sections kubelet and Supported component upgrade order.

<sup>[5]</sup> Zhang, Y., Yang, J., Jin, Z., Sethi, U., Rodrigues, K., Lu, S. & Yuan, D. (2021). *Understanding and Detecting Software Upgrade Failures in Distributed Systems.* Proceedings of the ACM SIGOPS 28th Symposium on Operating Systems Principles (SOSP 21), 116-131. doi:10.1145/3477132.3483577. Section 1.

<sup>[6]</sup> Grafana Labs. *Grafana Mimir documentation,* pages *Migrate from Consul to memberlist KV store for hash rings*, *Configure Grafana Mimir shuffle sharding* and *Migrate from classic to ingest storage architecture* (version 3.2.x), and the Grafana Mimir 3.2.7 release: the CHANGELOG from 2.0.0 to 3.2.7, the flag help, the querier's lookback over inactive partitions and its wiring, the deployment configuration in jsonnet with its ingest-storage migration and its tests, and the Prometheus release it vendors (remote-write retry defaults). https://grafana.com/docs/mimir/ and https://github.com/grafana/mimir/tree/mimir-3.2.7.

<sup>[7]</sup> Occupational Safety and Health Administration (1992). *29 CFR 1910.119, Process safety management of highly hazardous chemicals.* 57 FR 23060, as amended through 78 FR 9313 (2013), paragraphs (b) Definitions and (l) Management of change (retrieved 2026-12-25). https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.119.

<sup>[8]</sup> Rae, I., Rollins, E., Shute, J., Sodhi, S. & Vingralek, R. (2013). *Online, Asynchronous Schema Change in F1.* Proceedings of the VLDB Endowment 6(11), 1045-1056. doi:10.14778/2536222.2536230. Sections 3 and 4.3.

<sup>[9]</sup> Tang, C., Kooburat, T., Venkatachalam, P., Chander, A., Wen, Z., Narayanan, A., Dowell, P. & Karl, R. (2015). *Holistic Configuration Management at Facebook.* Proceedings of the 25th Symposium on Operating Systems Principles (SOSP 2015), 328-343. doi:10.1145/2815400.2815401. Section 6.4.

<sup>[10]</sup> Sun, X., Cheng, R., Chen, J., Ang, E., Legunsen, O. & Xu, T. (2020). *Testing Configuration Changes in Context to Prevent Production Failures.* 14th USENIX Symposium on Operating Systems Design and Implementation (OSDI 20), 735-751. https://www.usenix.org/conference/osdi20/presentation/sun.
