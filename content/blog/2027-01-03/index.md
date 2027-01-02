+++
authors = ["Yuriy Polyulya"]
title = "Every Control Is a Party"
description = "Every incident review ends with a new control. Each one reads or moves something other services share, which seats it at the table it was hired to guard. Copies of an adaptive concurrency limit end up timing each other's queue, so more copies mean a longer wait. A rate limit divided over a gossip view cannot tell a partition from a scale-down, as Grafana Mimir found in production. The last principles give every shared medium an owner who sees its total and can move it."
date = 2027-01-03
slug = "seam-aware-architecture-part4-every-control-is-a-party"
draft = true

[taxonomies]
tags = ["distributed-systems", "architecture", "control-theory", "queueing-theory", "reliability"]
series = ["seam-aware-architecture"]

[extra]
toc = false
series_order = 4
series_title = "Seam-Aware Architecture: Why Correct Diagrams Miss What Fails, and Where to Draw the Seams"
series_repo = "https://github.com/immediatus/experiments/tree/main/seam-aware-architecture"
series_doi = "10.5281/zenodo.25880997"
repo = "https://github.com/immediatus/experiments/blob/main/seam-aware-architecture/docs/part4-every-control-is-a-party.md"
series_description = """<div class="series-lede">Every arrow on the diagram is true, and the failure is in the part with no arrow.</div>An architecture diagram draws components and the calls between them, and every arrow in it can be true. Running systems also couple through what they share, from a bucket several services write to a record that the copies of one service race to update. This series develops the principles and patterns of seam-aware architecture, one part at a time, and tests each on Grafana Mimir's deployment, chosen because it is carefully engineered, and on an original backend built to its pattern, version by version. The couplings come from each system's source code and from simulated runs."""
+++
At 14:09 UTC on March 16, 2022, GitHub "saw an increased load during peak hours" on `mysql1`, enough to bring the database proxy in front of it to "its maximum number of connections". The cluster began as the main MySQL database of GitHub.com, the code hosting site, where it housed "a large portion of the data used by core GitHub features, like user profiles, repositories, issues, and pull requests". GitHub had since moved parts of it to other clusters{{ cite(ref="1", title="Maurer, T. (2021). Partitioning GitHub's relational databases to handle scale, GitHub blog, September 27, 2021") }}. For five hours and thirty-six minutes, "All write operations were unable to function", and the list that follows in GitHub's account reads like a map of the product: git operations, webhooks, pull requests, API requests, issues, Packages, Codespaces, Actions and Pages. Git operations are on the list because they also write to that database. The cluster recovered when the team failed over to a healthy replica{{ cite(ref="1", title="Ballinger, K. (2022). An update on recent service disruptions, GitHub blog, March 23, 2022") }}.

The next day brought the same peak. The team had not yet pinned down the query performance problems, so it decided "to proactively failover before the issue escalated". The {% term(url="#a-control-is-a-party-of-its-medium", def="Moving a role, such as a database's primary, from a failing machine to a healthy replica, with every client redirected to the replica.") %}failover{% end %} "caused a new load pattern that introduced connectivity issues on the new failed-over primary", and applications could not connect for two hours and twenty-eight minutes. The team found the pattern during that incident and added an index for the worst of the queries. On March 22 client connections failed again, and another failover recovered them after two hours and fifty-three minutes. On March 23 the same load characteristics returned, client connections failed, and a fourth failover recovered them. Then the account adds: "In order to reduce load, we throttled webhook traffic and will continue to use that as a mitigation to prevent future recurrence during peak load times".

The account names its subject plainly: "This particular database is shared by multiple services and receives heavy read/write traffic." Every service that wrote to `mysql1` was a party of one medium, and the medium had a total that no party could see. The account names no single service as the cause. What crossed the limit was the sum at peak. The next steps in the account are the ones a careful team takes. It audits the load patterns at peak and moves traffic to other databases. It shards and scales the hardware, and it reviews its change management "particularly as it relates to monitoring and changes during high load".

Three protections appear in the account, and each one acted on the same medium. The proxy's connection limit protected the database from more connections than it could serve, and when it was reached, every service behind it lost its writes at once. The failover protected the cluster from a failing primary, and on March 17 it produced the load pattern that took the new primary down. The webhook throttle protected the cluster from peak load by holding back one product's traffic for the sake of all the others. None of the three was a mistake. Each changed what the medium did and who absorbed the cost, and none of them appeared in any drawing of the services that shared it.

The first three parts of this series built a view of systems in which the shared media come first. [What an Arrow Carries](@/blog/2026-12-13/index.md) proposed a register of every seam, [The Third Configuration](@/blog/2026-12-20/index.md) argued that the register must be reopened whenever a party changes. [A Latent Common Cause](@/blog/2026-12-27/index.md) measured how much of the register the running system's telemetry recovers. This post asks what happens when someone acts on a medium. The usual answer is that protection lowers risk: a limit, a breaker, a failover or an adaptive controller each guards against one failure, so adding them makes the system safer. The post measures what such controls do to the media they guard, on Cairn, the simulated backend built to Mimir's design, and on the published record of Mimir's deployment.

<div class="recap-box">
<span class="recap-label">In brief</span>
<ul>
<li><strong>The belief.</strong> Adding protection reduces risk, because each control guards against a failure the system would otherwise suffer.</li>
<li><strong>The mechanism.</strong> A control reads a medium or acts on it, and most controls do both. That makes it a party of the medium, with an incidence in the register like any component. Its reading passes through the medium the other parties load, and its action changes what the others see.</li>
<li><strong>The controllers.</strong> Copies of a component that each run an {% term(url="#copies-of-one-controller", def="A limit on the requests a client keeps outstanding that the client adjusts by itself, raising it while the round trip stays near a reference and lowering it when the round trip grows.") %}adaptive concurrency limit{% end %} measure their {% term(url="#prop-7", def="The smallest round trip an adaptive concurrency limit measures while its limit is pinned to the floor. The limit then aims for a delay above it by a fixed buffer.") %}reference delay{% end %} through the queue the other copies fill. On Cairn's query path, going from one frontend copy to eight more than doubled the median round trip with no setting changed. Pooling the controller left it about where it was, and a cap held by the queue's owner kept it at 0.144 seconds whatever the number of copies.</li>
<li><strong>The divided limit.</strong> A rate limit that each distributor enforces as a {% term(url="#def-11", def="A limit that each running copy of a component enforces as its share, the limit over a count of members the copy computes from its own view.") %}divided limit{% end %}, over the members it sees, admits the whole limit once on each side of a partition, because no local count can tell a partition from a scale-down. Every share of the limit a count keeps after a scale-down is paid for in over-admission during a split, and a count with a floor pays the least. On Cairn a cut of one distributor in three over-admitted by half, a count with a floor held the excess under its bound, and without a {% term(url="#a-limit-divided-over-a-view", def="A periodic attempt by a gossip member to contact the configured seed members again, which merges views that a partition split apart.") %}rejoin{% end %} the split outlived the heal.</li>
<li><strong>The principles.</strong> Bound every stock, nest the clocks, keep the loop gain below one, commute or carry order, declare interface conditions, and choose where each seam gives way, with a named owner for every medium's aggregate.</li>
</ul>
</div>

<details>
<summary>Notation used in this part</summary>

**Carried from the earlier parts**

- {% katex() %}C{% end %} and {% katex() %}M{% end %}: the components of a system and the media they share
- {% katex() %}P_m{% end %}: the parties of medium {% katex() %}m{% end %}
- {% katex() %}B{% end %} and {% katex() %}B^{(\text{c})}{% end %}: the incidence, which records who touches what, and its control rows, which record who reads or actuates a medium to keep it in bounds

**New in this part**

- {% katex() %}k{% end %}: the number of controllers that act on one medium independently
- {% katex() %}c, S{% end %}: the servers of a shared queue and the time one request holds a server
- {% katex() %}f, b{% end %}: an adaptive limit's floor and its buffer over the reference delay
- {% katex() %}Q, Q'{% end %}: one copy's adaptive limit on its requests outstanding, before and after a window
- {% katex() %}L, N{% end %}: a limit divided over a membership view, and the members configured
- {% katex() %}\hat{n}_i, \operatorname{seen}_i{% end %}: the count copy {% katex() %}i{% end %} divides by, and the live members its view shows
- {% katex() %}\gamma, q, t_g{% end %}: an inspection's coverage and catch, and the time a seam takes to open
- {% katex() %}X_\pi, \tau_\pi{% end %}: the requests a policy answers per second and its median round trip
- {% katex() %}\eta, \phi, \kappa, \sigma{% end %}: a count rule, the floor fraction of the bounded rule, the floor count it gives, and the sides of a split
- {% katex() %}\omega(v), \Omega{% end %}: the share of the limit a count rule admits after a scale-down to {% katex() %}v{% end %} members, and the most it admits during any split
- {% katex() %}A, J, s, H{% end %}: a medium's offered load in servers, the cells of a split, the share one cell's failure reaches, and the spare servers the cells hold
- {% katex() %}T_j, a_j, w_j{% end %}: a hop's timeout per attempt, its attempts and its total backoff
- {% katex() %}h, p, \psi{% end %}: the hops of a chain of retries, the probability an attempt at the last hop fails, and the retry budget's share at every hop
- {% katex() %}\lambda_u, K_u{% end %}: the load one side brings to a medium and the capacity the medium grants it
- {% katex() %}\ell(n){% end %}: the possible loops through a medium that {% katex() %}n{% end %} controls read and act on

**The tags**

- B · Bound, F · Fit, E · Estimate and M · Measured, with the meanings of [What an Arrow Carries](@/blog/2026-12-13/index.md): a proof or a cited fact, an argued reading, a number from this series' simulated backend, and a number read from a released system's source, manifests or published record

</details>

<details>
<summary>Results from earlier parts this part uses</summary>

- **Typed incidence and arity** ([What an Arrow Carries](@/blog/2026-12-13/index.md), Definition 1). Binary matrices, one per role, record which component touches which medium. A medium's logical arity counts its components, its instance arity their running copies.
- **The register and its coverage** ([What an Arrow Carries](@/blog/2026-12-13/index.md), Definition 4). Every medium with two or more parties gets an entry, and a drawing covers a party when it draws the medium as a node joined to that party.
- **Proposition 3** ([The Third Configuration](@/blog/2026-12-20/index.md)). A change that spans two parties of one medium passes through configurations that mix old and new values.
- **Proposition 5** ([A Latent Common Cause](@/blog/2026-12-27/index.md)). An unmeasured medium is a latent common cause of its parties' anomalies, and a ranking of components names one of its parties.
- **The Converter Loop Audit** ([A Latent Common Cause](@/blog/2026-12-27/index.md)). Every loop that crosses from one physical domain into another, such as a queue's depth turned into a decision about capacity, is listed with the product of its gains.

</details>

## The Belief: Adding Protection Reduces Risk

Every incident review ends with actions, and most of the actions add a control. A limit goes on the queue that overflowed. A {% term(url="#the-belief-adding-protection-reduces-risk", def="A switch in a client that stops sending calls to a dependency after a run of failures, and lets a trial call through after a pause.") %}circuit breaker{% end %} goes on the call that hung. A {% term(url="#keep-the-loop-gain-below-one", def="A cap on retries, as a share of requests or a count per interval, so that retries stop when failures are widespread.") %}retry budget{% end %} replaces the unbounded retries that amplified the outage, and an adaptive concurrency limit replaces the static one that was tuned for last year's traffic. Each control has a clear purpose, a test that shows it working, and an owner who can explain it. Adding one feels like progress. In the narrow sense it is, since the failure it guards against becomes less likely.

The tools of the last decade make controls cheap to add. A {% term(url="#the-belief-adding-protection-reduces-risk", def="A layer of proxies deployed beside every service to carry their calls to each other, with limits, retries and routing set centrally as configuration.") %}service mesh{% end %} turns adaptive concurrency limits and retry budgets into configuration. Client libraries ship retry throttling that backs off when a server fails. Distributed databases enforce per-tenant quotas, and observability backends enforce limits per tenant on every write path. A team can protect a service from its callers, and its callers from it, without writing code. Each of these controls is designed and tested one at a time, against the failure it was built to stop.

{{ layer(n=2, type="Fit", id="belief-why") }}The belief rests on a sound premise and draws a wider conclusion than the premise supports. A control lowers the risk of the failure it was designed against, measured where it was designed. It does so by reading some state and changing some behavior, and both the state and the behavior belong to a medium the control shares with other parties. That makes the control a party of the medium. The first three parts of this series showed what a medium does to its parties. This post applies the same lens to the controls themselves.

## A Control Is a Party of Its Medium

{{ layer(n=1, type="Bound", id="control-incidence") }}The incidence of [What an Arrow Carries](@/blog/2026-12-13/index.md) already has a row for controls. It records three roles of a component toward a medium: writing to it, reading from it, and acting on it to keep it within bounds. A rate limiter reads the rate of the requests that enter a medium and refuses some of them. An adaptive concurrency limit reads how long its requests take through a queue and changes how many it lets in. A failover reads the health of a primary and moves every client to a replica. Each of them is a control incidence on the medium it reads or actuates, so each is a party of that medium by the definition in [What an Arrow Carries](@/blog/2026-12-13/index.md). Everything the earlier parts showed about parties applies to it: it can be invisible in the drawing, it can change without the drawing, and its anomalies share the medium's latent cause.

{{ layer(n=2, type="Fit", id="control-two-paths") }}A control joins a medium through two paths, and each carries coupling in one direction. Through its sensing path the control reads state that the other parties produce, so its decisions depend on their load. Through its actuation path it changes the state the other parties read, so their behavior depends on its decisions. Both paths run through the medium, never through a call, which is why a control rarely appears as an arrow. GitHub's connection limit read the connections every service held and refused new ones to all of them. Its failover read the primary's health and moved every service's connections at the same moment. The webhook throttle read the cluster's load and moved one product's traffic out of the peak for everyone else.

<div style="margin:1.5em 0;">
<canvas id="diagram-controlparty" role="img" aria-label="One panel. On the left, four GitHub.com services, git operations, pull requests, issues and webhooks, each with an arrow to the medium mysql1, a MySQL cluster, in the middle. On the right, three controls joined to it by edges with arrowheads at both ends: the connection limit, which reads connections, the failover, which reads health, and the webhook throttle, which reads load." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-controlparty');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.36,"bp":10000,"cols":1,"nmax":560,"ph":450,"legend":[["comp","a party"],["med","a medium"],["arrow","writes the medium"],["both","senses the medium and acts on it"]],"panels":[{"title":"mysql1 and its parties","sub":"four GitHub.com services, three controls","nodes":[{"id":"g","k":"comp","label":"Git operations","x":0.14,"y":0.0},{"id":"a","k":"comp","label":"Pull requests","x":0.14,"y":0.33},{"id":"x","k":"comp","label":"Issues","x":0.14,"y":0.67},{"id":"w","k":"comp","label":"Webhooks","x":0.14,"y":1.0},{"id":"m","k":"med","label":"mysql1","x":0.5,"y":0.5,"l2":"MySQL cluster","w":0.32},{"id":"l","k":"comp","label":"Connection limit","x":0.84,"y":0.0,"l2":"reads connections","w":0.38},{"id":"f","k":"comp","label":"Failover","x":0.84,"y":0.5,"l2":"reads health","w":0.38},{"id":"t","k":"comp","label":"Webhook throttle","x":0.84,"y":1.0,"l2":"reads load","w":0.38}],"edges":[{"a":"g","b":"m","k":"arrow","label":""},{"a":"a","b":"m","k":"arrow","label":""},{"a":"x","b":"m","k":"arrow","label":""},{"a":"w","b":"m","k":"arrow","label":""},{"a":"l","b":"m","k":"both","label":""},{"a":"f","b":"m","k":"both","label":""},{"a":"t","b":"m","k":"both","label":""}],"result":"seven parties, three of them controls"}]};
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
<figcaption>A control reads a medium and acts on it, so it is a party like the services that write. mysql1 began as the main MySQL cluster of GitHub.com and held much of the site's data. In March 2022 several of the site's services still shared it. When it stopped taking writes, every service drawn on the left failed with it, git operations included. Three controls each read its state and changed what every writer saw. The connection limit refused new connections, the failover moved every connection at once, and the webhook throttle held back one service.</figcaption>
</div>

{{ layer(n=2, type="Fit", id="control-lineage") }}The observation is old in the fields that study control. {% term(url="#a-control-is-a-party-of-its-medium", def="A hazard analysis method that models a system as controllers acting on a process through control actions and feedback, and looks for control actions that become unsafe in context.") %}System-Theoretic Process Analysis{% end %} models a process with several controllers acting on it, and asks how each controller's actions reach the others through the process{{ cite(ref="2", title="Leveson, N. G. & Thomas, J. P. (2018). STPA Handbook, MIT Partnership for Systems Approaches to Safety and Security") }}. System dynamics names the effect {% term(url="#a-control-is-a-party-of-its-medium", def="The tendency of a corrective intervention to be defeated by the responses of the system it acts on.") %}policy resistance{% end %}: a corrective loop pushes back through the stocks and delays it shares with the loops it was meant to correct. What the series adds is the bookkeeping. A control is a typed incidence in the same register as every other party, so an audit of the register cannot skip it, and the measurements of the next two sections can be stated in the register's terms.

## Copies of One Controller

Adaptive concurrency limits are the modern answer to a static limit tuned for last year's traffic. Envoy's version, which a service mesh deploys as configuration, keeps a limit on the requests a proxy has outstanding toward a cluster and adjusts it from the delay it measures. Every short window it compares the window's median round trip with a reference, the minimum round trip it measured during its last calibration, and moves the limit by the ratio{{ cite(ref="3", title="Envoy Project. Adaptive Concurrency filter documentation, and the gradient controller's implementation in the Envoy repository, read December 25, 2026") }}:

{% katex(block=true) %}
\begin{aligned}
g &= \operatorname{clamp}_{[0.5,\,2]}\!\left(\frac{(1+b)\,\hat{m}}{R}\right) \\[6pt]
Q' &= \max\!\left(f,\ \left\lfloor gQ + \sqrt{gQ} \right\rfloor\right)
\end{aligned}
{% end %}

where:
- {% katex() %}g{% end %} is the gradient, the ratio clamped to between 0.5 and 2
- {% katex() %}Q, Q'{% end %} are the limit before and after the window
- {% katex() %}R{% end %} is the window's median round trip
- {% katex() %}\hat{m}{% end %} is the reference, the median round trip of 50 requests measured while the limit is pinned to the floor
- {% katex() %}b{% end %} is the buffer, 25% by default, and {% katex() %}f{% end %} the floor, 3 by default

{{ layer(n=1, type="Bound", id="gradient-calibration") }}The reference is measured every 60 seconds, plus a random delay of up to 15% of that interval, and during the measurement the limit drops to the floor until 50 requests sent after the measurement began have completed. The documentation states why the start is randomized: "to prevent all hosts in a cluster from being in a minRTT calculation window" at the same time. A proxy that measures alone measures through whatever the other proxies have outstanding.

{{ layer(n=3, type="Estimate", id="commons-setup") }}Cairn puts that controller in front of the query path's queue, where Mimir's query-frontends hand requests to the query-scheduler and a pool of querier workers takes them. The pool has 16 workers, each request holds a worker for 0.2 seconds on average, and clients send 1.5 times what the pool can serve, spread evenly over the frontend copies. Four policies act on the same queue at the same offered load. Mimir's default has no client limit, only the scheduler's cap of 100 queued requests per tenant. A second policy gives every frontend copy Envoy's controller, each acting alone. A third pools one controller over the copies: each runs the update on the pool's limit and keeps its share, so the pool probes with the headroom of one controller. The last leaves the frontends unlimited and lets the queue's owner cap a tenant's outstanding requests near what the workers can hold. The number of frontend copies runs from 1 to 8, and nothing else changes between runs.

<span id="def-10"></span>
<details>
<summary>Definition 10 (Achievable Region of a Shared Queue): the pairs of answered requests and median round trip that admission policies reach on one queue, and the frontier of pairs no policy improves on in both</summary>

**Definition 10** (Achievable Region of a Shared Queue). *For one queue with a fixed pool of servers and a fixed offered load, each admission policy reaches in steady state a pair of answered requests per second and median round trip. The achievable region is the set of those pairs. A policy dominates another when it answers at least as many requests with a median round trip no longer, and is better in one of the two. The frontier is the set of points no policy dominates:*

{% katex(block=true) %}
\begin{aligned}
\mathcal{R} &= \big\{ (X_\pi,\ \tau_\pi) : \pi \in \Pi \big\} \\[6pt]
\mathcal{F} &= \big\{ (X_\pi, \tau_\pi) \in \mathcal{R} : \nexists\, \pi' \in \Pi \text{ with } X_{\pi'} \ge X_\pi,\ \tau_{\pi'} \le \tau_\pi \text{ and one strict} \big\}
\end{aligned}
{% end %}

where:

* {% katex() %}\Pi{% end %}: the admission policies, from no limit at all to a limit per copy and a cap held by the queue's owner
* {% katex() %}X_\pi{% end %}: the requests answered per second in steady state under policy {% katex() %}\pi{% end %}
* {% katex() %}\tau_\pi{% end %}: the median round trip under the same policy

</details>

<div style="margin:1.5em 0;">
<canvas id="chart-commons" role="img" aria-label="Scatter chart with lines. The x axis is the median round trip in seconds from 0 to 1.5. The y axis is queries answered per second from 50 to 81. A green line joins the owner's caps from 16 to 32, from 72.2 answered per second at 0.144 seconds to 78.4 at 0.331. A gray dashed segment continues to Mimir's default, a cap of 100, at 78.4 per second and 1.418 seconds. A blue line joins the per-copy limits for k from 1 to 8, from 53.9 at 0.305 to 78.5 at 0.682, and an orange dashed line joins the pooled limits, ending at 78.5 and 0.636. Every blue and orange point lies below or to the right of the green line." style="width:100%;height:330px;display:block;"></canvas>
<figcaption>More copies of a controller answer more queries at a longer delay, and a cap held by the queue's owner answers as many at a shorter one. Each point is the mean of five seeds on Cairn's query path, 16 workers offered 1.5 times their capacity. In green, the owner caps outstanding requests at 16 to 32. In blue, every frontend copy runs Envoy's adaptive limit, for k from 1 to 8 copies. In orange, the copies pool one limit. Mimir's default, a cap of 100, answers about as many as any policy at the longest median, 1.42 seconds.</figcaption>
<script>
(function(){var S={"id":"chart-commons","h":330,"ml":[40,44],"mr":[12,18],"mt":24,"mb":48,"els":[{"t":"line","pts":[[0.144,72.2],[0.157,76.0],[0.178,77.5],[0.227,78.3],[0.331,78.4]],"c":"c","w":2},{"t":"line","pts":[[0.331,78.4],[1.418,78.4]],"c":"g","w":1.5,"dash":true},{"t":"pt","x":0.144,"y":72.2,"c":"c","r":4},{"t":"pt","x":0.157,"y":76.0,"c":"c","r":4},{"t":"pt","x":0.178,"y":77.5,"c":"c","r":4},{"t":"pt","x":0.227,"y":78.3,"c":"c","r":4},{"t":"pt","x":0.331,"y":78.4,"c":"c","r":4},{"t":"pt","x":1.418,"y":78.4,"c":"g","r":5},{"t":"txt","x":1.418,"y":78.4,"s":"Mimir's default, a cap of 100","n":"default, cap 100","al":"right","bl":"top","dx":-6,"dy":6,"c":"sub"},{"t":"txt","x":0.144,"y":72.2,"s":"cap 16","n":"16","al":"right","bl":"middle","dx":-7,"c":"c","b":true},{"t":"txt","x":0.331,"y":78.4,"s":"cap 32","n":"cap 32","al":"left","bl":"bottom","dx":6,"dy":-4,"c":"c"},{"t":"line","pts":[[0.305,53.9],[0.302,70.1],[0.417,76.9],[0.682,78.5]],"c":"b","w":2,"mk":3},{"t":"line","pts":[[0.305,53.9],[0.282,68.5],[0.362,76.7],[0.636,78.5]],"c":"d","w":1.5,"dash":true,"mk":3},{"t":"txt","x":0.305,"y":53.9,"s":"k=1","n":"1","al":"left","bl":"top","dx":6,"dy":2,"c":"b"},{"t":"txt","x":0.302,"y":70.1,"s":"k=2","n":"2","al":"left","bl":"top","dx":6,"dy":2,"c":"b"},{"t":"txt","x":0.417,"y":76.9,"s":"k=4","n":"4","al":"left","bl":"top","dx":6,"dy":2,"c":"b"},{"t":"txt","x":0.682,"y":78.5,"s":"k=8","n":"8","al":"left","bl":"top","dx":6,"dy":2,"c":"b"},{"t":"txt","x":1.5,"y":62,"s":"green: the owner caps outstanding requests","n":"green: owner cap","al":"right","c":"c","b":true},{"t":"txt","x":1.5,"y":58.5,"s":"blue: Envoy's limit on each of k frontend copies","n":"blue: limit per copy","al":"right","c":"b","b":true},{"t":"txt","x":1.5,"y":55,"s":"orange, dashed: one limit pooled over the k copies","n":"orange: pooled","al":"right","c":"d"}],"X":{"lo":0,"hi":1.5,"ticks":[[0,"0"],[0.25,"0.25"],[0.5,"0.5"],[0.75,"0.75"],[1.0,"1"],[1.25,"1.25"],[1.5,"1.5"]],"nticks":[[0,"0"],[0.5,"0.5"],[1.0,"1"],[1.5,"1.5"]],"title":"median round trip, seconds","ntitle":"median, s"},"Y":{"lo":50,"hi":81,"ticks":[[50,"50"],[55,"55"],[60,"60"],[65,"65"],[70,"70"],[75,"75"],[80,"80"]],"title":"queries answered per second","ntitle":"answered/s"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

<span id="commons-result"></span>

{{ layer(n=3, type="Estimate", id="commons-result") }}One copy with Envoy's controller answers 53.9 queries per second, against the 78.4 that Mimir's default answers, at a median round trip of 0.305 seconds against 1.418. Adding copies raises both numbers. Eight copies answer 78.5 per second at a median of 0.682 seconds, more than twice the delay of one copy, with no setting changed in any of them. Pooling the controller barely moves the result: eight pooled copies reach a median of 0.636 seconds. The owner's cap at the pool's 16 workers answers 72.2 per second at a median of 0.144 seconds, the same at every number of copies. Raising the cap traces the frontier: 77.5 per second at 0.178 seconds with a cap of 20, 78.3 at 0.227 with 24, and 78.4 at 0.331 with 32. A cap of 16 dominates the client policies at one and two copies, and a cap of 20 at four. At eight copies a cap of 32 answers 78.4 per second against 78.5, inside the spread of the five seeds, at half the median. The averages are over five seeds, and every client point sits away from the frontier the owner's cap traces.

<span id="prop-7"></span>
<details>
<summary>Proposition 7 (A Delay Floor Set by the Number of Controllers): copies of an adaptive limit keep the round trip at or above the delay of all their floors together, and above that by the buffer once any limit rises over its floor, while an owner's cap at the servers keeps it at one service time</summary>

**Proposition 7** (A Delay Floor Set by the Number of Controllers). *In a {% term(url="#prop-7", def="A model that treats requests as a continuous quantity and leaves out randomness, so that it gives averages and bounds and no spread.") %}fluid model{% end %} of one queue with {% katex() %}c{% end %} servers, where a request holds a server for {% katex() %}S{% end %} and the round trip with {% katex() %}x{% end %} requests outstanding is {% katex() %}D(x) = S \max(1, x/c){% end %}, let {% katex() %}k{% end %} copies each run the controller above with floor {% katex() %}f{% end %} and buffer {% katex() %}b{% end %}, every copy having requests waiting at its limit and calibrating at its floor, as Envoy's defaults set. At any steady state in which no limit sits at its ceiling:*

{% katex(block=true) %}
\begin{aligned}
D(x) &= S \max\!\left(1, \frac{x}{c}\right) \\[6pt]
R &\ge D(kf) \\[6pt]
\exists\, i : Q_i > f \;&\Longrightarrow\; R > (1+b)\, D(kf)
\end{aligned}
{% end %}

where:

* {% katex() %}D(x){% end %}: the round trip with {% katex() %}x{% end %} requests outstanding
* {% katex() %}R{% end %}: the median round trip of a window, the quantity each controller compares with its reference
* {% katex() %}Q_i{% end %}: the limit of copy {% katex() %}i{% end %}

1. *the round trip is at least {% katex() %}D(kf){% end %}*,
2. *if some copy's limit is above its floor, the round trip exceeds {% katex() %}(1+b)\,D(kf){% end %}*, and
3. *under an owner's cap of {% katex() %}c{% end %} outstanding requests and no client limit, the round trip is {% katex() %}S{% end %} for every {% katex() %}k{% end %}*.

*Proof.* **Item 1 (Aggregate floor delay).** Every copy holds at least {% katex() %}f{% end %} requests outstanding, since its limit never falls below the floor and requests wait at the limit. The total is therefore at least {% katex() %}kf{% end %}, and {% katex() %}D{% end %} increases with the total, which gives the first bound.

**Item 2 (Calibration through peer traffic).** Take a copy whose limit {% katex() %}Q{% end %} sits above the floor and below the ceiling. Because a steady-state update leaves {% katex() %}Q{% end %} unchanged:

{% katex(block=true) %}
gQ + \sqrt{gQ} < Q + 1
{% end %}

The limit is a whole number above the floor, so {% katex() %}Q \ge 1{% end %}. If {% katex() %}g \ge 1{% end %}, the left side is at least {% katex() %}Q + \sqrt{Q} \ge Q + 1{% end %}, a contradiction, so {% katex() %}g < 1{% end %}. Because the clamp's lower bound is 0.5, an output below one forces the unclamped ratio below one, giving {% katex() %}R > (1+b)\,\hat{m}{% end %}. Each copy measured {% katex() %}\hat{m}{% end %} during its own calibration while holding {% katex() %}f{% end %} requests and while the other {% katex() %}k-1{% end %} copies each held at least {% katex() %}f{% end %}, so {% katex() %}\hat{m} \ge D(kf){% end %}.

**Item 3 (Owner cap).** An owner's cap keeps total outstanding requests at or below {% katex() %}c{% end %}, so every request holds a server immediately and the round trip stays {% katex() %}S{% end %}. {% katex() %}\square{% end %}

</details>

> Eight households share one road into town. Each household times a reference trip once a week, while it sends only its three cars, and on other days it sends fewer cars whenever the trip runs more than a quarter slower than the reference. Each household always sends at least three cars. A household alone on the road times its reference on an empty road. With eight households, the reference trip is timed while the other seven send their cars too, so each household's idea of an empty road already holds 21 other cars, and it accepts a quarter more delay on top of that. Twenty-four cars travel even when every household sends its minimum. Every household follows its rule exactly. The road is the queue, the cars are the requests outstanding, the weekly trip is the calibration, and the three cars are the floor.

{{ layer(n=2, type="Fit", id="prop7-reading") }}The proposition says where the delay comes from. The floors give a queue as soon as the copies' floors together exceed the servers, whatever each copy aims for. The calibration gives more: each copy's reference includes the queue the others keep, and the controller then aims for a delay above that reference by its buffer. Pooling divides the probing among the copies and leaves both effects in place, since every copy still holds its floor and still calibrates through the others' queue. Only a cap on the total, held by the queue's owner, removes the dependence on how many controllers there are. In the run, the fluid bound for eight copies is 0.300 seconds from the floors and 0.375 seconds from the calibration, and the measured median round trip, the quantity the controllers compare, was 0.682 seconds with a controller per copy and 0.636 with the pooled one. The bound is loose, as a fluid bound on a random queue must be, and the measured round trip never fell below it.

{{ layer(n=2, type="Fit", id="prop7-gradient") }}The number of copies enters through the floors and the calibration. The gradient rule alone carries a weaker dependence. Take copies with no floor that time their reference on an empty queue. At a saturated queue holding {% katex() %}Q \approx cR/(kS){% end %} requests per copy with ratio {% katex() %}g = (1+b)\hat{m}/R{% end %}, a steady state of the update without rounding satisfies:

{% katex(block=true) %}
Q(1-g) = \sqrt{gQ} \implies R = (1+b)\,\hat{m}\,\biggl(1 + \frac{1}{\sqrt{gQ}}\biggr), \qquad gQ \approx \frac{c(1+b)\hat{m}}{kS}
{% end %}

The round trip cancels out of the product {% katex() %}gQ{% end %}, so the round trip exceeds its target by a term that grows like the square root of {% katex() %}k{% end %}. The floors add a term linear in {% katex() %}k{% end %} once together they fill the servers, and the calibration raises the target itself. In the run the copies answered 53.9, 70.1, 76.9 and 78.5 requests per second at one, two, four and eight copies, of the 80 the servers can serve, so the queue nears saturation only from four copies on. The median round trip was 0.305, 0.302, 0.417 and 0.682 seconds.

{{ layer(n=2, type="Fit", id="prop7-vegas") }}Latency-based congestion control met both effects in networks two decades ago. {% term(url="#copies-of-one-controller", def="A TCP congestion control algorithm that sets its sending window from the gap between the measured round trip and the smallest round trip it has seen.") %}TCP Vegas{% end %} keeps a few packets queued at the bottleneck for each connection and estimates its propagation delay as the smallest round trip it has seen. Low, Peterson and Wang's analysis names two sources of excess backlog. Each source "maintains some extra packets buffered in its path and hence backlog increases as the number of sources increases". And a source that starts behind existing traffic "overestimates its propagation delay" because "its observed round trip time includes queueing delay due to packets in its path from existing sources"{{ cite(ref="4", title="Low, S. H., Peterson, L. L. & Wang, L. (2002). Understanding TCP Vegas: A Duality Model, Journal of the ACM 49(2), and the technical report TR-616-00 (Princeton, updated November 2000), Sections 4 and 5") }}. Where connections come and go, the paper expects every source to measure "the propagation delay plus the average queuing delay". Proposition 7's two statements are those two effects, carried from a router's buffer to a service's queue, where every copy of every service runs the controller.

## A Limit Divided Over a View

{{ layer(n=4, type="Measured", id="divided-mimir") }}Mimir's distributors enforce each tenant's ingestion rate locally. Its documentation states the consequence: "each distributor must know how many healthy distributors are running in the Mimir cluster", which it learns from a {% term(url="#a-limit-divided-over-a-view", def="A shared record of the members of a component and the token ranges each owns, used to route work and to count healthy members.") %}hash ring{% end %} carried by the {% term(url="#a-limit-divided-over-a-view", def="The memberlist cluster through which Mimir's processes exchange the state of their hash rings, each process talking to a few random peers at a time.") %}gossip cluster{% end %}. The global strategy in release 3.2.7 divides the tenant's limit by the healthy distributors its ring shows, per zone when the ring is zone-aware, and returns the whole limit when the count is zero{{ cite(ref="5", title="Grafana Labs. Grafana Mimir 3.2.7 release, its distributor documentation, and issue #16254 with pull request #16332") }}. The rate limit is a control on the tenant's share of the write path. Its count is read from a second medium, the gossip cluster, that every component of the write path shares. So the limit has two media: the one it protects and the one it reads.

<span id="def-11"></span>
<details>
<summary>Definition 11 (Divided Limit): each running copy enforces the limit over a count of members it computes from its own view, and a count rule is local when that view and the configured count are all it uses</summary>

**Definition 11** (Divided Limit). *A limit {% katex() %}L{% end %} is divided when each of the running copies of a component admits at most {% katex() %}L/\hat{n}_i{% end %}, where {% katex() %}\hat{n}_i \ge 1{% end %} is a count of the component's members that copy {% katex() %}i{% end %} computes from its own view of a membership medium. A count rule is local when {% katex() %}\hat{n}_i{% end %} depends only on how many members copy {% katex() %}i{% end %} sees as live and on the configured replica count {% katex() %}N{% end %}. The admitted total is the sum over copies of what each admits.*

{% katex(block=true) %}
\begin{aligned}
\operatorname{admitted}_i &\le \frac{L}{\hat{n}_i}, \qquad \hat{n}_i \ge 1 \\[6pt]
\hat{n}_i &= \eta\bigl(\operatorname{seen}_i,\, N\bigr) \quad\text{(local rule)} \\[6pt]
\operatorname{total} &= \sum_i \operatorname{admitted}_i
\end{aligned}
{% end %}

where:

* {% katex() %}\operatorname{seen}_i{% end %}: the number of members copy {% katex() %}i{% end %} sees as live
* {% katex() %}\eta{% end %}: the count rule, the same function at every copy

*Under load above every copy's share, a local rule has two errors. After a scale-down to {% katex() %}v{% end %} members it admits {% katex() %}\omega(v){% end %} times the limit, and over every split of the {% katex() %}N{% end %} members the most it admits is {% katex() %}\Omega{% end %} times the limit. One rule dominates another when its {% katex() %}\Omega{% end %} is no larger and its {% katex() %}\omega(v){% end %} is no further from one at every {% katex() %}v{% end %}, with one of these strict. The frontier of divided limits is the set of local rules that no local rule dominates.*

{% katex(block=true) %}
\begin{aligned}
\omega(v) &= \frac{v}{\eta(v, N)}, \qquad v < N \\[6pt]
\Omega &= \max_{v_1 + \dots + v_\sigma = N,\ \sigma \ge 2}\ \sum_{j=1}^{\sigma} \omega(v_j)
\end{aligned}
{% end %}

where:

* {% katex() %}\omega(v){% end %}: the share of the limit that {% katex() %}v{% end %} members admit after a scale-down, one when the rule is exact there
* {% katex() %}\Omega{% end %}: the most the members admit during any split, as a multiple of the limit, one when no split over-admits
* {% katex() %}v_j{% end %}: the members on side {% katex() %}j{% end %} of a split

</details>

<span id="prop-8"></span>
<details>
<summary>Proposition 8 (The Price of a Divided Limit): every share of the limit a local count admits after a scale-down is paid for in over-admission during a split, and the counts with a floor pay the least, so each floor fraction is one point on the frontier of divided limits</summary>

**Proposition 8** (The Price of a Divided Limit). *Let {% katex() %}N \ge 2{% end %} members be configured, let the load on a divided limit be spread evenly over the running copies and exceed each copy's share, and let every copy's view be fresh within its side of any partition.*

{% katex(block=true) %}
\begin{aligned}
\Omega &\ge \left\lfloor \frac{N}{v} \right\rfloor \omega(v) \quad \text{for every local rule and every } v < N \\[6pt]
\hat{n}_i = \max\bigl(\lceil \phi N \rceil,\, \operatorname{seen}_i\bigr) &:\quad \Omega = \frac{N}{\lceil \phi N \rceil}, \qquad \omega(v) = \min\!\left(1,\, \frac{v}{\lceil \phi N \rceil}\right)
\end{aligned}
{% end %}

where:

* {% katex() %}\phi{% end %}: the floor fraction of the bounded rule, with {% katex() %}0 < \phi \le 1{% end %}
* {% katex() %}\lfloor N/v \rfloor{% end %}: the number of whole sides of {% katex() %}v{% end %} members that {% katex() %}N{% end %} members can be split into

1. *Every local rule pays for its share after a scale-down with over-admission during a split: {% katex() %}\Omega \ge \lfloor N/v \rfloor\, \omega(v){% end %} for every {% katex() %}v < N{% end %}. In particular no local rule admits exactly {% katex() %}L{% end %} after every scale-down and at most {% katex() %}L{% end %} during every split.*
2. *The bounded rule {% katex() %}\hat{n}_i = \max\bigl(\lceil \phi N \rceil, \operatorname{seen}_i\bigr){% end %} admits at most {% katex() %}LN/\lceil \phi N \rceil{% end %} during any split and {% katex() %}\min\bigl(L,\, Lv/\lceil \phi N \rceil\bigr){% end %} after a scale-down to {% katex() %}v{% end %} members, and it lies on the frontier of divided limits.*
3. *Mimir's rule, {% katex() %}\hat{n}_i{% end %} equal to the live members seen, is the bounded rule at {% katex() %}\lceil \phi N \rceil = 1{% end %}: exact after every scale-down, and {% katex() %}L{% end %} times the number of sides during a split, up to {% katex() %}NL{% end %} when every copy sees only itself. A rule that divides by the configured count is the bounded rule at {% katex() %}\phi = 1{% end %}: no split over-admits, and {% katex() %}v{% end %} members admit {% katex() %}vL/N{% end %}.*

*Proof.* **Item 1 (Indistinguishability across scale-down and split).** A copy whose fresh view shows {% katex() %}v{% end %} live members cannot separate a deployment of {% katex() %}v{% end %} members from a {% katex() %}v{% end %}-member side of a partition, so a local rule returns the same count {% katex() %}\eta(v, N){% end %} in both. Each saturated copy admits {% katex() %}L/\eta(v, N){% end %}, so a side of {% katex() %}v{% end %} members admits {% katex() %}\omega(v)\,L{% end %}, the same as {% katex() %}v{% end %} members after a scale-down. Split the {% katex() %}N{% end %} members into {% katex() %}\lfloor N/v \rfloor{% end %} sides of {% katex() %}v{% end %} and, when {% katex() %}v{% end %} does not divide {% katex() %}N{% end %}, one side with the rest. Since {% katex() %}v < N{% end %}, this split has at least two sides. The sides of {% katex() %}v{% end %} admit {% katex() %}\lfloor N/v \rfloor\, \omega(v)\, L{% end %} together and the last side admits a non-negative amount:

{% katex(block=true) %}
\Omega \;\ge\; \left\lfloor \frac{N}{v} \right\rfloor \omega(v)
{% end %}

A rule exact after every scale-down has {% katex() %}\omega(v) = 1{% end %} for every {% katex() %}v{% end %}, and for {% katex() %}v \le N/2{% end %} the bound then gives {% katex() %}\Omega \ge 2{% end %}.

**Item 2 (Bounded floor rule).** Write {% katex() %}\kappa = \lceil \phi N \rceil{% end %} for the floor count. Every bounded count is at least {% katex() %}\kappa{% end %}, and a side of {% katex() %}v_j{% end %} members counts {% katex() %}\max(\kappa, v_j){% end %}, so it admits {% katex() %}\min(1, v_j/\kappa)\,L{% end %}. Summed over the sides this is at most {% katex() %}\sum_j v_j L/\kappa = NL/\kappa{% end %}, with equality when no side holds more than {% katex() %}\kappa{% end %} members, as when every copy sits isolated, so {% katex() %}\Omega = N/\kappa{% end %}. After a scale-down to {% katex() %}v{% end %} members the same count gives {% katex() %}\omega(v) = \min(1, v/\kappa){% end %}.

For the frontier, take a local rule {% katex() %}\eta'{% end %} at least as good on both errors, so {% katex() %}\Omega' \le N/\kappa{% end %} and {% katex() %}|1 - \omega'(u)| \le 1 - \min(1, u/\kappa){% end %}, which gives {% katex() %}\omega'(u) \ge \min(1, u/\kappa){% end %} at every {% katex() %}u < N{% end %}. Where the bounded rule admits the whole limit, {% katex() %}\eta'{% end %} cannot come closer to it. At any {% katex() %}v < \kappa{% end %}, split the members into {% katex() %}\lfloor N/v \rfloor{% end %} sides of {% katex() %}v{% end %} and one side of the remaining {% katex() %}r < v{% end %}, if any. Under the bounded rule this split admits exactly {% katex() %}(\lfloor N/v \rfloor v + r)L/\kappa = NL/\kappa{% end %}. Under {% katex() %}\eta'{% end %} every side admits at least as much, so {% katex() %}\omega'(v) > v/\kappa{% end %} would give {% katex() %}\Omega' > N/\kappa{% end %}. Hence {% katex() %}\omega'(v) = v/\kappa{% end %} at every {% katex() %}v < \kappa{% end %}. The split into single members gives {% katex() %}\Omega' \ge N\,\omega'(1) \ge N/\kappa{% end %}, so {% katex() %}\Omega' = N/\kappa{% end %}, and no local rule dominates the bounded rule.

**Item 3 (The two ends).** At {% katex() %}\kappa = 1{% end %} the count is the live members seen, so {% katex() %}\omega(v) = 1{% end %}, and a split into {% katex() %}\sigma{% end %} sides admits {% katex() %}\sum_j v_j L / v_j = \sigma L{% end %}, reaching {% katex() %}NL{% end %} when every copy sits isolated. At {% katex() %}\kappa = N{% end %} every copy divides by the configured count, so a side of {% katex() %}v_j{% end %} admits {% katex() %}v_j L / N{% end %} and every split admits {% katex() %}L{% end %}. {% katex() %}\square{% end %}

</details>

> Three roommates share a grocery budget of 300 dollars a week, and each spends the budget divided by the roommates they have heard from that week. One roommate's phone dies on a trip, and the trip runs long. The two at home have heard only from each other, so each spends 150. The traveler has heard from no one and spends all 300, and the week costs 600. The traveler cannot tell a dead phone from roommates who moved out, and had the other two moved out, spending the whole budget would be right. A house rule that each counts at least two roommates holds the traveler to 150 and the week to 450, and it leaves a roommate who really lives alone 150 of the 300. The budget is the tenant's limit, the roommates heard from are the ring, and the phone is the gossip cluster.

{{ layer(n=2, type="Fit", id="prop8-reading") }}The impossibility in the first item is old. Raghavan and four coauthors built limiters that enforce one global rate from many sites and wrote in 2007 that "a distributed limiter cannot be simultaneously perfectly accurate and responsive". They also observed that a completely disconnected system "could over-subscribe the global limit by a factor of N", the over-admission of Mimir's rule. Their remedy, lowering the limit by one Nth for every peer a limiter cannot hear from, "drives the limiters toward a 1/N limiter", which is the bounded rule with a floor fraction of one{{ cite(ref="6", title="Raghavan, B. and four coauthors (2007). Cloud Control with Distributed Rate Limiting, SIGCOMM 2007") }}. Those are the two ends of the bounded family. What Proposition 8 adds is the curve between them and its price. Every share of the limit a count keeps after a scale-down costs over-admission during a split, at the rate the first item sets, and the bounded counts pay the least, so a floor fraction is a point on the frontier of divided limits. With {% katex() %}\phi = 1/2{% end %} and three distributors, the bounded count admits at most 1.5 times the limit during any split, and a deployment scaled down to one distributor admits half the limit until someone changes the configured replicas. Mimir's rule takes the end where none of the error falls on the scale-down an operator meets every day and all of it falls on the split. The right point depends on how often each case occurs and what each costs, which the register is the place to record. The proposition assumes fresh views. A copy whose view has stopped updating cannot tell a split from a scale-down at all, so the bounded count falls back to the configured count there, the closed end of the curve.

<span id="divided-run"></span>

{{ layer(n=3, type="Estimate", id="divided-run") }}Cairn runs the scenario on version 6's three distributors. One distributor loses its gossip peers for 20 minutes, with its network to clients and ingesters intact, while a tenant offers about twice its rate of 26 samples per second, spread evenly over the three. Each side divides the rate by what it sees. The two connected distributors count two and admit 13 each. The lone one counts itself and admits up to 26. Over five seeds, Mimir's count admitted 1.52 times the tenant's level before the cut, against 1.69 predicted from the counts on each side, and the split was in place within two minutes. The bounded count, with a floor of one half and a hold of two minutes, held the level at 1.07 through its hold and then admitted 1.34, under the bound of 1.5 that Proposition 8 sets. Both measured levels sit about a tenth under their predictions. A distributor admits whole pushes, and the arithmetic of the counts treats the rate as fluid.

<span id="divided-heal"></span>

{{ layer(n=3, type="Estimate", id="divided-heal") }}The heal surprised the run. When the cut ended, the lone distributor stayed apart. Each side had declared the other dead long before, and memberlist, the gossip library under Mimir's rings, keeps gossiping to a member it has declared dead for only 30 seconds. After that it reaches the member again only through a scheduled rejoin, and the interval of that schedule defaults to zero, which disables it. Release 3.2.7 leaves the default in place outside one multi-zone variant. The over-admission outlived the fault in all five seeds, at 1.53 times the level for Mimir's count and 1.23 for the bounded one, for the rest of the run. With a 60-second rejoin the views merged in every seed, and the admitted rate came back to 1.01 and 1.00 times its level.

<div style="margin:1.5em 0;">
<canvas id="chart-divided" role="img" aria-label="Grouped bar chart. The x axis has four windows: before the cut, early in the cut (minutes 2 to 3), later in the cut (minutes 4 to 20) and after the heal. The y axis is the admitted rate over its level before the cut, from 0 to 2. Four bars per window: Mimir's count and the bounded count, each without and with a 60 second rejoin. Black ticks over the later window mark each arm's prediction from the counts. During the cut Mimir's count admits 1.52 times its level and the bounded count 1.34. After the heal Mimir's count without a rejoin stays at 1.53, and with the rejoin returns to 1.01." style="width:100%;height:330px;display:block;"></canvas>
<figcaption>A limit divided over a split view admits more than the limit, and without a rejoin it keeps doing so after the network heals. Each bar is the mean of 5 seeds on Cairn, one of three distributors cut off from the gossip cluster for 20 minutes while a tenant offers about twice its rate. The bounded count holds the level for its hold time, then stays under its bound of one and a half times. Without a rejoin the split outlived the heal in 5 of 5 seeds.</figcaption>
<script>
(function(){var S={"id":"chart-divided","h":330,"ml":[40,44],"mr":[12,18],"mt":24,"mb":48,"els":[{"t":"hline","y":1.0,"c":"g","dash":true},{"t":"rect","x0":0.6544,"x1":0.8056,"y0":0,"y1":1.0,"c":"b","al":0.85},{"t":"rect","x0":1.6543999999999999,"x1":1.8056,"y0":0,"y1":1.53,"c":"b","al":0.85},{"t":"rect","x0":2.6544,"x1":2.8056,"y0":0,"y1":1.52,"c":"b","al":0.85},{"t":"rect","x0":3.6544,"x1":3.8056,"y0":0,"y1":1.53,"c":"b","al":0.85},{"t":"line","pts":[[2.64,1.69],[2.82,1.69]],"c":"ink","w":2},{"t":"txt","x":6.2,"y":1.95,"s":"Mimir's count","n":"Mimir's count","al":"right","c":"b","b":true},{"t":"rect","x0":0.8344,"x1":0.9856,"y0":0,"y1":1.0,"c":"e","al":0.85},{"t":"rect","x0":1.8344,"x1":1.9855999999999998,"y0":0,"y1":1.53,"c":"e","al":0.85},{"t":"rect","x0":2.8344,"x1":2.9856000000000003,"y0":0,"y1":1.52,"c":"e","al":0.85},{"t":"rect","x0":3.8344,"x1":3.9856000000000003,"y0":0,"y1":1.01,"c":"e","al":0.85},{"t":"line","pts":[[2.8200000000000003,1.69],[3.0,1.69]],"c":"ink","w":2},{"t":"txt","x":6.2,"y":1.8,"s":"Mimir's count, 60 s rejoin","n":"Mimir's count, rejoin","al":"right","c":"e","b":true},{"t":"rect","x0":1.0144000000000002,"x1":1.1656,"y0":0,"y1":1.0,"c":"c","al":0.85},{"t":"rect","x0":2.0143999999999997,"x1":2.1656,"y0":0,"y1":1.07,"c":"c","al":0.85},{"t":"rect","x0":3.0143999999999997,"x1":3.1656,"y0":0,"y1":1.34,"c":"c","al":0.85},{"t":"rect","x0":4.0144,"x1":4.1655999999999995,"y0":0,"y1":1.23,"c":"c","al":0.85},{"t":"line","pts":[[3.0,1.5],[3.1799999999999997,1.5]],"c":"ink","w":2},{"t":"txt","x":6.2,"y":1.65,"s":"bounded count","n":"bounded count","al":"right","c":"c","b":true},{"t":"rect","x0":1.1944,"x1":1.3456000000000001,"y0":0,"y1":1.0,"c":"d","al":0.85},{"t":"rect","x0":2.1944,"x1":2.3456,"y0":0,"y1":1.07,"c":"d","al":0.85},{"t":"rect","x0":3.1944,"x1":3.3456,"y0":0,"y1":1.34,"c":"d","al":0.85},{"t":"rect","x0":4.1944,"x1":4.345599999999999,"y0":0,"y1":1.0,"c":"d","al":0.85},{"t":"line","pts":[[3.18,1.5],[3.36,1.5]],"c":"ink","w":2},{"t":"txt","x":6.2,"y":1.5,"s":"bounded count, 60 s rejoin","n":"bounded count, rejoin","al":"right","c":"d","b":true},{"t":"txt","x":6.2,"y":1.35,"s":"black ticks: predicted","n":"ticks: predicted","al":"right","c":"ink"}],"X":{"lo":0.4,"hi":6.2,"ticks":[[1,"before the cut"],[2,"early in the cut"],[3,"later in the cut"],[4,"after the heal"]],"nticks":[[1,"before"],[2,"held"],[3,"cut"],[4,"after"]],"title":"window","ntitle":"window"},"Y":{"lo":0,"hi":2.0,"ticks":[[0,"0.0"],[0.5,"0.5"],[1.0,"1.0"],[1.5,"1.5"],[2.0,"2.0"]],"title":"admitted rate over its level before the cut","ntitle":"admitted / before"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=4, type="Measured", id="divided-16254") }}The same failure to rejoin was reported against Mimir in July 2026, with a different consequence. An operator running release 3.1.2 found that "a member evicted from the gossip cluster by a transient network fault never rejoins for the remaining life of the process", after a fault of about five minutes that evicted a distributor. Its copy of the ingester ring froze, and it failed every write for 11 hours. The rejoin interval "falls through to the dskit default of `0s`", and a maintainer quoted the reason it had been left off: it "was disabled by default because it's super expensive if you have many seed nodes". The fix set a 60-second rejoin in the Helm chart{{ cite(ref="5", title="Grafana Labs. Grafana Mimir 3.2.7 release, its distributor documentation, and issue #16254 with pull request #16332") }}. The rate limit, the ring and the gossip library each have an owner, and each default is reasonable where it was set. The divided limit sits where the three meet, and no one of the three owns the sum.

## The Owner Is a Party Too

{{ layer(n=2, type="Fit", id="owner-cliff") }}Both measurements point at an owner. The queue's frontier was reached only by a cap on the total, held where the total is visible, and the divided limit failed because no copy could see the total it was dividing. The register of [What an Arrow Carries](@/blog/2026-12-13/index.md) already asks for an owner per medium. The measurements add a condition the register has to keep: the owner is a control incidence on the medium like any other, an organizational row of {% katex() %}B^{(\text{c})}{% end %}, and everything this post showed about controls applies to it. Mimir's default policy on the query queue is an owner's cap, the scheduler's cap of 100 queued requests per tenant, and it gave the longest delay of every policy measured, 1.418 seconds against 0.144 for a cap at the workers. An owner with the wrong setting holds the total in the wrong place.

{{ layer(n=2, type="Fit", id="owner-needs") }}An owner needs three things to hold a medium's total, and each fails in a recognizable way.
- **Sight of the total.** The owner reads the medium's state through the gauge that the third principle, in [A Latent Common Cause](@/blog/2026-12-27/index.md#principle-3), asks for. A copy of the distributors that counts its peers through gossip has a view of the total, and a partition makes the view partial without saying so.
- **Authority over the total.** The owner can change the budget and the capacity, and can name the arbiter and the order rule. When GitHub's team throttled webhooks during the fourth incident, on March 23, it used authority over one product's load for the sake of the cluster.
- **A loop slower than its sensing.** The owner's interventions form a loop around the medium, so the time-scale and gain conditions apply to the owner as well. GitHub's failover of March 17 was made ahead of the peak to get in front of the load, and the move itself created the load pattern that took down the new primary.

{{ layer(n=1, type="Bound", id="inspection") }}The owner also inspects, and repetition has a limit that {% term(url="#the-owner-is-a-party-too", def="The practice of assuming that cracks exist in a structure and scheduling inspections so that a growing crack is found before it reaches a critical size.") %}damage-tolerance{% end %} practice in aircraft structures states plainly. Let {% katex() %}t_g{% end %} be the time a seam's gauge takes to move from its alert threshold to the point where its condition breaks, under the worst load growth the owner considers credible. One inspection detects an opening seam with a probability that has two factors. The coverage {% katex() %}\gamma{% end %} is the probability that the check can see this seam at all, and every repetition of the same check shares it. The catch {% katex() %}q{% end %} is the probability that one inspection detects the opening given coverage, independent across inspections. Then {% katex() %}\nu{% end %} inspections within {% katex() %}t_g{% end %} detect it with probability

{% katex(block=true) %}
\begin{aligned}
\gamma\,\bigl[1 - (1 - q)^{\nu}\bigr] &\le \gamma \\[6pt]
T_{\text{inspect}} &\le \frac{t_g}{\nu}
\end{aligned}
{% end %}

where:
- {% katex() %}T_{\text{inspect}}{% end %} is the time between two inspections of the seam's conditions
- {% katex() %}\nu{% end %} is the smallest number of inspections that meets the owner's required detection probability

> A writer rereads a draft for typos. Each pass catches most of the slips a reader would notice, and three passes catch nearly all of them. A word the writer believes is spelled correctly survives every pass, however many run, because every pass reads it with the same belief. A second reader catches it on the first pass. The passes are the inspections, the slips are the openings the check can see, the confident misspelling is an opening outside its coverage, and the second reader is an instrument whose coverage does not depend on the first.

{{ layer(n=2, type="Fit", id="inspection-reading") }}Repetition lifts detection toward the coverage and never past it. The service graph of [A Latent Common Cause](@/blog/2026-12-27/index.md) is a check with a coverage of zero for the gossip cluster, so no schedule of reviewing it finds a split view. A seam whose coverage is below the owner's requirement needs a second instrument whose coverage does not depend on the first, and the register is where the pairing is recorded.

<div style="margin:1.5em 0;">
<canvas id="chart-inspection" role="img" aria-label="Line chart. The x axis counts inspections before a seam opens, 1 to 8. The y axis is the probability the opening is caught. A dashed line at 0.8 marks the coverage. Three lines, for a catch per inspection of 0.9, 0.6 and 0.3, rise toward 0.8 and never cross it. At two inspections they stand at 0.79, 0.67 and 0.41." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>No number of inspections lifts a line past the dashed coverage. The check sees this seam at all with probability 0.8, and each inspection that can see it catches the opening with the probability on its line. At two inspections a catch of 0.3 gives 0.41, and the parameters are chosen to show the shape of the formula.</figcaption>
<script>
(function(){var S={"id":"chart-inspection","h":320,"ml":[34,40],"mr":[10,16],"mt":24,"mb":42,"els":[{"t":"hline","y":0.8,"c":"a","dash":true},{"t":"txt","x":8.4,"y":0.8,"s":"coverage 0.8: no schedule goes higher","n":"coverage 0.8","al":"right","bl":"bottom","dy":-4,"c":"sub"},{"t":"vline","x":2,"c":"g","dash":true},{"t":"txt","x":2,"y":0.04,"s":"two inspections","n":"two","al":"left","bl":"bottom","dx":4,"c":"sub"},{"t":"line","pts":[[1,0.7200000000000001],[2,0.792],[3,0.7992],[4,0.7999200000000001],[5,0.799992],[6,0.7999992],[7,0.7999999200000001],[8,0.799999992]],"c":"c","w":2,"mk":3},{"t":"line","pts":[[1,0.48],[2,0.672],[3,0.7488],[4,0.7795200000000001],[5,0.7918080000000001],[6,0.7967232000000001],[7,0.7986892800000001],[8,0.799475712]],"c":"b","w":2,"mk":3},{"t":"line","pts":[[1,0.24000000000000005],[2,0.40800000000000003],[3,0.5256000000000001],[4,0.60792],[5,0.6655440000000001],[6,0.7058808000000001],[7,0.73411656],[8,0.753881592]],"c":"e","w":2,"mk":3},{"t":"txt","x":8.4,"y":0.34,"s":"catch 0.9 per inspection","n":"catch 0.9","al":"right","bl":"middle","c":"c","b":true},{"t":"txt","x":8.4,"y":0.26,"s":"catch 0.6 per inspection","n":"catch 0.6","al":"right","bl":"middle","c":"b","b":true},{"t":"txt","x":8.4,"y":0.18000000000000002,"s":"catch 0.3 per inspection","n":"catch 0.3","al":"right","bl":"middle","c":"e","b":true}],"X":{"lo":0.6,"hi":8.4,"ticks":[[1,"1"],[2,"2"],[3,"3"],[4,"4"],[5,"5"],[6,"6"],[7,"7"],[8,"8"]],"nticks":[[1,"1"],[2,"2"],[4,"4"],[6,"6"],[8,"8"]],"title":"inspections before the seam opens","ntitle":"inspections"},"Y":{"lo":0,"hi":1.0,"ticks":[[0,"0.0"],[0.2,"0.2"],[0.4,"0.4"],[0.6,"0.6"],[0.8,"0.8"],[1.0,"1.0"]],"title":"probability the opening is caught","ntitle":"probability caught"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

## Three Levers and What Each Adds

{{ layer(n=2, type="Fit", id="levers") }}A medium that has cracked can be changed in three ways, from the most permanent to the most frequent. All three are established techniques. Every one of them adds or moves a party, so an audit of the loops it touches follows it.
- **Split the medium.** Partition it by party or by group: {% term(url="#three-levers-and-what-each-adds", def="Separate pools of threads, connections or servers for separate callers, so that one caller's overload cannot exhaust the others' share.") %}bulkheads{% end %}, a queue per tenant, {% term(url="#three-levers-and-what-each-adds", def="Complete, independent copies of a service, each serving a fixed part of the customers, so that a failure stays within one copy.") %}cells{% end %}, {% term(url="#three-levers-and-what-each-adds", def="Giving each customer a small random subset of the servers, so that two customers rarely share all of theirs and one customer's overload reaches few others.") %}shuffle sharding{% end %}. The split removes parties from each piece and gives up the pooling that made the medium worth sharing.
- **Give the medium a body.** Put a named mechanism on it that bounds the total: admission control at the medium, a single writer, a conditional write the store checks. The mechanism is a new party with gain on the medium, and the whole seam now depends on it.
- **Thin the inside.** Keep the parties and shrink what can go wrong between them: bound the stock, make work idempotent, make writes commute or carry their order, version the views. The medium performs the check on every write, so no party has to promise anything, and the risk moves into whichever mechanism enforces the bound.

<span id="def-12"></span>
<details>
<summary>Definition 12 (Splitting Frontier): a split into cells trades the share of the load one cell's failure reaches against the spare capacity the cells need together, and the frontier holds the splits no other split improves on in both</summary>

**Definition 12** (Splitting Frontier). *For a medium with offered load {% katex() %}A{% end %}, in units of one server's capacity, sized to a fixed probability that a request waits, a split into {% katex() %}J{% end %} cells has two coordinates: the share of the load one cell's failure reaches, and the headroom above {% katex() %}A{% end %} the cells need together. The achievable region is the set of such pairs over all splits, and the frontier is the set of pairs no split improves in both coordinates.*

{% katex(block=true) %}
\begin{aligned}
s &= \max_{j} \frac{A_j}{A}, \qquad \sum_{j=1}^{J} A_j = A \\[6pt]
H &= \sum_{j=1}^{J} \bigl( n(A_j) - A_j \bigr)
\end{aligned}
{% end %}

where:

* {% katex() %}A_j{% end %}: the load of cell {% katex() %}j{% end %}, and {% katex() %}s{% end %} the largest share one failure reaches
* {% katex() %}n(A_j){% end %}: the servers a cell with load {% katex() %}A_j{% end %} needs for the target probability of waiting
* {% katex() %}H{% end %}: the headroom, the servers the cells hold above their load

</details>

{{ layer(n=1, type="Bound", id="split-cost") }}{% term(url="#def-12", def="A rule for sizing a pool of servers: the load in servers plus a multiple of its square root, the multiple set by the target probability that a request waits.") %}Square-root staffing{% end %} comes from Halfin and Whitt's heavy-traffic analysis of many-server queues{{ cite(ref="7", title="Halfin, S. & Whitt, W. (1981). Heavy-Traffic Limits for Queues with Many Exponential Servers, Operations Research 29(3)") }}. Under it a pool with load {% katex() %}A{% end %} needs headroom of about {% katex() %}\beta\sqrt{A}{% end %}, where {% katex() %}\beta{% end %} is set by the target probability of waiting. An even split into {% katex() %}J{% end %} cells reaches a share {% katex() %}1/J{% end %} and needs {% katex() %}J\beta\sqrt{A/J} = \beta\sqrt{JA}{% end %}, so along the frontier

{% katex(block=true) %}
H(s) \;\approx\; \beta \sqrt{\frac{A}{s}}, \qquad s = \frac{1}{J}
{% end %}

where:

* {% katex() %}H(s){% end %}: the spare servers the cells hold together when one cell's failure reaches a share {% katex() %}s{% end %} of the load
* {% katex() %}A{% end %}: the offered load, in servers
* {% katex() %}J{% end %}: the number of cells in an even split
* {% katex() %}\beta{% end %}: the multiple of the square root that the target probability of waiting sets

The headroom grows as the inverse square root of the share. With {% katex() %}\beta = 1{% end %}, about a 22% chance of waiting, a load of 100 servers needs 10 spare in one pool, 20 in four cells and about 32 in ten. The conditions are an even split, independent arrivals across cells, light-tailed and similar service times, and a large load in every cell. Correlated peaks make splitting cheaper, heavy-tailed or mixed work can make pooling worse, and small cells hit minimums that make it dearer. A split into cells limits how much of the load one failure reaches, and the frontier says what that limit costs in capacity: every split chooses a point on it.

<div style="margin:1.5em 0;">
<canvas id="chart-frontier" role="img" aria-label="Scatter chart with lines. The x axis is the share of the load one cell's failure reaches, from 0 to 100 percent, and the y axis is the spare servers the cells need together, for a load of 100 servers staffed exactly to a 22 percent chance of waiting. Splits into 1 to 25 even cells: 1 cell 11 spare, 2 cells 16 spare, 3 cells 20 spare, 4 cells 24 spare, 5 cells 25 spare, 6 cells 32 spare, 7 cells 33 spare, 8 cells 36 spare, 9 cells 35 spare, 10 cells 40 spare, 11 cells 43 spare, 12 cells 44 spare, 13 cells 43 spare, 14 cells 54 spare, 15 cells 50 spare, 16 cells 60 spare, 17 cells 53 spare, 18 cells 62 spare, 19 cells 52 spare, 20 cells 60 spare, 21 cells 68 spare, 22 cells 76 spare, 23 cells 61 spare, 24 cells 68 spare, 25 cells 75 spare. Splits on the frontier are filled and joined, and 8, 11, 12, 14, 16, 17, 18, 21, 22 are dominated by a split into more cells that needs no more spare. A dashed line shows the square-root rule, from 10 spare for one pool to 50 for 25 cells." style="width:100%;height:330px;display:block;"></canvas>
<figcaption>Exact staffing makes the cost of a smaller blast radius higher than the square-root rule says, and makes some splits a waste. A load of 100 servers, each cell staffed by the Erlang C formula for a 22% chance that a request waits, needs 11 spare servers as one pool, 24 in four cells and 40 in ten, where the rule gives 10, 20 and 32. Servers come whole, so 9 of the 25 splits need at least as much spare as some split into more cells: eight cells need 36 spare and nine need 35. The filled points are the frontier of Definition 12.</figcaption>
<script>
(function(){var S={"id":"chart-frontier","h":330,"ml":[34,40],"mr":[10,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[4.0,50.0],[4.166666666666667,49.0],[4.3478260869565215,48.0],[4.545454545454546,46.9],[4.761904761904762,45.8],[5.0,44.7],[5.2631578947368425,43.6],[5.555555555555555,42.4],[5.882352941176471,41.2],[6.25,40.0],[6.666666666666667,38.7],[7.142857142857143,37.4],[7.6923076923076925,36.1],[8.333333333333334,34.6],[9.090909090909092,33.2],[10.0,31.6],[11.11111111111111,30.0],[12.5,28.3],[14.285714285714286,26.5],[16.666666666666668,24.5],[20.0,22.4],[25.0,20.0],[33.333333333333336,17.3],[50.0,14.1],[100.0,10.0]],"c":"sub","w":1.5,"dash":true},{"t":"line","pts":[[4.0,75.0],[4.166666666666667,68.0],[4.3478260869565215,61.0],[5.0,60.0],[5.2631578947368425,52.0],[6.666666666666667,50.0],[7.6923076923076925,43.0],[10.0,40.0],[11.11111111111111,35.0],[14.285714285714286,33.0],[16.666666666666668,32.0],[20.0,25.0],[25.0,24.0],[33.333333333333336,20.0],[50.0,16.0],[100.0,11.0]],"c":"b","w":2},{"t":"pt","x":100.0,"y":11.0,"r":4,"c":"b"},{"t":"pt","x":50.0,"y":16.0,"r":4,"c":"b"},{"t":"pt","x":33.333333333333336,"y":20.0,"r":4,"c":"b"},{"t":"pt","x":25.0,"y":24.0,"r":4,"c":"b"},{"t":"pt","x":20.0,"y":25.0,"r":4,"c":"b"},{"t":"pt","x":16.666666666666668,"y":32.0,"r":4,"c":"b"},{"t":"pt","x":14.285714285714286,"y":33.0,"r":4,"c":"b"},{"t":"pt","x":11.11111111111111,"y":35.0,"r":4,"c":"b"},{"t":"pt","x":10.0,"y":40.0,"r":4,"c":"b"},{"t":"pt","x":7.6923076923076925,"y":43.0,"r":4,"c":"b"},{"t":"pt","x":6.666666666666667,"y":50.0,"r":4,"c":"b"},{"t":"pt","x":5.2631578947368425,"y":52.0,"r":4,"c":"b"},{"t":"pt","x":5.0,"y":60.0,"r":4,"c":"b"},{"t":"pt","x":4.3478260869565215,"y":61.0,"r":4,"c":"b"},{"t":"pt","x":4.166666666666667,"y":68.0,"r":4,"c":"b"},{"t":"pt","x":4.0,"y":75.0,"r":4,"c":"b"},{"t":"pt","x":12.5,"y":36.0,"r":4,"c":"b","open":true},{"t":"pt","x":9.090909090909092,"y":43.0,"r":4,"c":"b","open":true},{"t":"pt","x":8.333333333333334,"y":44.0,"r":4,"c":"b","open":true},{"t":"pt","x":7.142857142857143,"y":54.0,"r":4,"c":"b","open":true},{"t":"pt","x":6.25,"y":60.0,"r":4,"c":"b","open":true},{"t":"pt","x":5.882352941176471,"y":53.0,"r":4,"c":"b","open":true},{"t":"pt","x":5.555555555555555,"y":62.0,"r":4,"c":"b","open":true},{"t":"pt","x":4.761904761904762,"y":68.0,"r":4,"c":"b","open":true},{"t":"pt","x":4.545454545454546,"y":76.0,"r":4,"c":"b","open":true},{"t":"txt","x":100.0,"y":11.0,"s":"one pool: 11 spare","n":"1: 11","al":"right","bl":"bottom","dx":-6,"dy":-6,"c":"ink"},{"t":"txt","x":25.0,"y":24.0,"s":"four cells: 24 spare","n":"4: 24","al":"left","bl":"bottom","dx":6,"dy":-6,"c":"ink"},{"t":"txt","x":10.0,"y":40.0,"s":"ten cells: 40 spare","n":"10: 40","al":"left","bl":"bottom","dx":6,"dy":-6,"c":"ink"},{"t":"txt","x":105,"y":86,"s":"filled: on the frontier; open: dominated; dashed: square-root rule","n":"open: dominated; dashed: rule","al":"right","bl":"top","dy":4,"c":"sub"}],"X":{"lo":0,"hi":105,"ticks":[[0,"0%"],[25,"25%"],[50,"50%"],[75,"75%"],[100,"100%"]],"nticks":[[0,"0%"],[50,"50%"],[100,"100%"]],"title":"share of the load one cell's failure reaches","ntitle":"share one failure reaches"},"Y":{"lo":0,"hi":86,"ticks":[[0,"0"],[20,"20"],[40,"40"],[60,"60"],[80,"80"]],"title":"spare servers the cells need together","ntitle":"spare servers"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

<span id="split-exact"></span>

{{ layer(n=1, type="Bound", id="split-exact") }}The square-root rule is a limit for large cells, and splitting is what makes cells small. The exact probability that a request waits in a queue with Poisson arrivals, {% katex() %}n{% end %} servers and exponential service is the {% term(url="#split-exact", def="The probability that an arriving request waits in a queue with Poisson arrivals, a given number of servers and exponential service, as a function of the load in servers.") %}Erlang C formula{% end %}, and each cell can be staffed with the fewest servers that meet the target:

{% katex(block=true) %}
\begin{aligned}
C(n, A) &= \frac{\dfrac{A^n}{n!}\,\dfrac{n}{n-A}}{\displaystyle\sum_{i=0}^{n-1} \frac{A^i}{i!} + \frac{A^n}{n!}\,\frac{n}{n-A}} \\[8pt]
n(A) &= \min\bigl\{ n > A : C(n, A) \le \alpha \bigr\}
\end{aligned}
{% end %}

where:

* {% katex() %}C(n, A){% end %}: the probability of waiting with {% katex() %}n{% end %} servers at load {% katex() %}A{% end %}
* {% katex() %}\alpha{% end %}: the target, here 0.2234, the probability the square-root rule meets at {% katex() %}\beta = 1{% end %}

<span id="split-exact-numbers"></span>

{{ layer(n=3, type="Estimate", id="split-exact-numbers") }}Staffed exactly, the load of 100 servers needs 11 spare as one pool, 24 in four cells, 40 in ten and 75 in twenty-five, where the rule gives 10, 20, 32 and 50. The rule understates the spare by a tenth for one pool and by a third for twenty-five cells. A seeded queue of 200,000 arrivals through one cell of each split reproduced the exact probability of waiting within two standard errors every time. With {% term(url="#split-exact-numbers", def="Service times whose logarithm is normally distributed: most requests are quick and a few take many times the mean.") %}lognormal{% end %} service of the same mean and a coefficient of variation of 2, over 20 seeds a cell, the share of requests that waited rose by 0.006 to 0.010 and the mean wait by a factor between 1.4 and 1.7 in every split, the single pool included. A single seed put that factor anywhere from 0.8 to 2.3, since the mean wait under such service is a heavy-tailed estimate. Heavy-tailed work leaves the staffing for a probability of waiting nearly as it was and makes each wait in a small cell longer.

{{ layer(n=2, type="Fit", id="split-dominated") }}Servers come whole, and the exact frontier shows it. Nine of the 25 even splits in the figure are dominated. They lie inside the achievable region of Definition 12, each matched or beaten on spare by a split with a smaller share, and a team that reads a cell count off the rule's smooth curve can land on one.

## Three Fixes That Add a Party

{{ layer(n=2, type="Fit", id="deadend-pool") }}**Pool the controllers.** The first fix keeps one controller's worth of probing for all the copies of a component, as a shared retry budget does for retries. On the query path it left the delay where the separate controllers had put it: eight pooled copies reached a median of 0.636 seconds against 0.682 without pooling. Proposition 7 says why: pooling divides the probing and leaves both the floors and the calibration in place. The pool is also a new party, since its share has to be divided among the copies by a count, which is the divided limit of the previous section.

<span id="deadend-pool-floor"></span>

{{ layer(n=1, type="Bound", id="deadend-pool-floor") }}The floors alone mark the limit of the fix. Eight pooled copies each keep a floor of three, so at least 24 requests stay outstanding against 16 workers, and the fluid round trip is at least {% katex() %}D(24) = 0.3{% end %} seconds whatever the pool decides.

{{ layer(n=2, type="Fit", id="deadend-more") }}**Add another control.** The second fix answers a control's failure with a control on that control: a breaker around the limiter, an alert on the breaker, a failover for the failover. Each addition is sound for the failure it targets, and each is a party of the same medium, with a sensing path through it and an action on it. GitHub's failover on March 17 was a protection against the failure of March 16, and it brought on the next outage. The register lists such controls as incidences, and the Converter Loop Audit of [A Latent Common Cause](@/blog/2026-12-27/index.md) follows each through the medium until it returns as an input.

{{ layer(n=1, type="Bound", id="deadend-more-count") }}The loops grow faster than the controls. When {% katex() %}n{% end %} controls each read a medium's state and act on it, each one's action can reach every other one's reading, so every cyclic order of any subset of them is a possible loop through the medium:

{% katex(block=true) %}
\ell(n) \;=\; \sum_{j=1}^{n} \binom{n}{j}\, (j-1)!
{% end %}

where:

* {% katex() %}\ell(n){% end %}: the possible loops, each a cycle of distinct controls taken in order and back to the first
* {% katex() %}\binom{n}{j}\,(j-1)!{% end %}: the cycles through exactly {% katex() %}j{% end %} of the {% katex() %}n{% end %} controls

Three controls give 3 loops through one control, 3 through a pair and 2 through all three, 8 in all. A fourth control raises the count to 24, and a fifth to 89.

{{ layer(n=2, type="Fit", id="deadend-more-github") }}GitHub's cluster carried three such controls, so the audit had up to eight loops to follow on one medium. Each control added after an incident adds more possible loops than the one before it did.

{{ layer(n=2, type="Fit", id="deadend-team") }}**Hand the seam to the team that runs the medium.** The third fix names the database team, or the queue team, as the owner of the seam. That team runs the medium's servers, and its view ends at their edge. It sees connections without the product that holds each one, and it can add capacity while the products' load stays theirs to set. The parties that fill the medium keep setting their own load by their own measures. Without sight of the total and authority over it, the team holds a title. Ownership needs both. The owner the measurements call for holds the total, wherever it sits in the organization.

{{ layer(n=2, type="Fit", id="deadend-team-github") }}GitHub's account shows the edge. The database's operators failed over on four of the eight days from March 16 to March 23, and the load returned each time, because the load belonged to the products. The mitigation the account keeps for peak times, the webhook throttle, acts on one product's traffic.

<div style="margin:1.5em 0;">
<canvas id="diagram-fixes4" role="img" aria-label="Three panels. First, pool the controllers: copies of one controller, each with a floor, joined both ways to a pooled limit, a new medium, and with an arrow to the shared queue, which still holds every floor. Second, add another control: a control in place and a new one added after an outage, each joined both ways to the medium, with a dashed line between them for the loop through it. Third, hand it to the medium's team: the team, which sees its servers, joined both ways to the medium, and the parties, which set their own load, with an arrow to it." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-fixes4');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.42,"bp":760,"cols":3,"nmax":380,"ph":280,"legend":[["comp","a party"],["med","a medium"],["both","senses the medium and acts on it"],["dash","a loop through another control"]],"panels":[{"title":"Pool the controllers","sub":"one limit shared by the copies","nodes":[{"id":"c","k":"comp","label":"Controller copies","x":0.15,"y":0.5,"l2":"a floor each","w":0.46},{"id":"p","k":"med","label":"Pooled limit","x":0.85,"y":0.0,"l2":"a new medium"},{"id":"q","k":"med","label":"Shared queue","x":0.85,"y":1.0,"l2":"holds every floor"}],"edges":[{"a":"c","b":"p","k":"both","label":""},{"a":"c","b":"q","k":"arrow","label":""}],"result":"a new medium, the floors in place"},{"title":"Add another control","sub":"a control on the control","nodes":[{"id":"l","k":"comp","label":"Control","x":0.15,"y":0.0,"l2":"in place"},{"id":"f","k":"comp","label":"New control","x":0.2,"y":1.0,"l2":"added after an outage","w":0.47},{"id":"m","k":"med","label":"Medium","x":0.85,"y":0.5}],"edges":[{"a":"l","b":"m","k":"both","label":""},{"a":"f","b":"m","k":"both","label":""},{"a":"l","b":"f","k":"dash","label":"a loop|through it"}],"result":"one more party, one more loop"},{"title":"Hand it to the medium's team","sub":"the team that runs the servers","nodes":[{"id":"d","k":"comp","label":"Medium's team","x":0.15,"y":0.0,"l2":"sees its servers"},{"id":"p","k":"comp","label":"Parties","x":0.15,"y":1.0,"l2":"set their own load"},{"id":"m","k":"med","label":"Medium","x":0.85,"y":0.5,"l2":"the load unseen"}],"edges":[{"a":"d","b":"m","k":"both","label":""},{"a":"p","b":"m","k":"arrow","label":""}],"result":"a title without the total"}]};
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
<figcaption>Each fix adds a party or names one, and the total on the medium stays where it was. A pooled limit is a new medium whose share each copy has to count, and every copy still holds its floor in the queue. A control added after an outage is one more party of the same medium, with a loop through every control already there. Handing the seam to the team that runs the medium gives it the servers, and the load stays with the products.</figcaption>
</div>

## Six Principles for the Inside of a Medium

The first four principles listed the seams, reopened them on change, observed them and tested them. The remaining six act on the inside of a medium, and each comes with the patterns that carry it out.

### Bound Every Stock

<div class="recap-box">
<span class="recap-label">Principle 5: Bound every stock</span>
<ul>
<li><strong>Statement.</strong> Every medium has an explicit capacity, and its behavior at capacity, whether it sheds or blocks, drops or degrades, is a recorded decision with an owner.</li>
<li><strong>Protects.</strong> The stock of each register entry, and the parties that lose when it fills.</li>
<li><strong>Why.</strong> A stock without a recorded bound fills until something else breaks, and the behavior at the limit is whatever a library chose.</li>
<li><strong>Check.</strong> Each register entry names its capacity and the action at capacity, with the owner who chose that action.</li>
<li><strong>Example.</strong> Cairn's query queue below, under Mimir's bound and under one at the workers' count.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle5-condition") }}For a queue the bound also sets the delay. With {% katex() %}K{% end %} requests allowed in the medium, queued and in service together, and the servers saturated, the fluid model of Proposition 7 gives a round trip of

{% katex(block=true) %}
D(K) = S \max\!\Big(1, \frac{K}{c}\Big)
{% end %}

where:

* {% katex() %}D(K){% end %}: the round trip with {% katex() %}K{% end %} requests in the medium
* {% katex() %}K{% end %}: the bound on requests in the medium, counting those waiting with those being served
* {% katex() %}S, c{% end %}: the time a request holds a server, and the servers

The bound therefore decides how long every admitted request takes, whatever the load beyond it.

<span id="principle5-cairn"></span>

{{ layer(n=3, type="Estimate", id="principle5-cairn") }}Cairn's query queue checks the formula. Mimir's scheduler counts only queued requests against its 100, so with 16 workers busy the queue holds up to 116, and the formula gives a mean of 1.45 seconds against the 1.456 measured, with a median of 1.418. The owner's cap counts queued and running requests together, so at 16 every admitted request starts at once and takes one service time, whose median for exponential service with a mean of 0.2 seconds is 0.139 seconds, against 0.144 measured.

{{ layer(n=2, type="Fit", id="pattern-overflow") }}The principle is carried by a pattern, the Overflow Decision.

<div class="recap-box">
<span class="recap-label">Pattern: Overflow Decision</span>
<ul>
<li><strong>Serves.</strong> Principle 5, bound every stock.</li>
<li><strong>Problem.</strong> Capacity limits exist, but their behavior at the limit is a default no one chose, and a dependency upgrade can change it.</li>
<li><strong>Solution.</strong> Record for each stock its capacity, counted in what the medium holds, the action taken at capacity, the parties that lose first, and the owner who decided. Where the stock is a queue, set the bound from the delay it allows, with the fluid round trip above as the first estimate.</li>
<li><strong>Resulting context.</strong> Overload becomes a designed state, and rejected work is visible as a decision with an owner. A bound set for delay refuses more work at peak than a bound set for throughput, and the owner carries that choice.</li>
<li><strong>Relatives.</strong> Bounded queues, backpressure, load shedding and admission control. The decision differs in its record: one entry per medium, with the losing parties named, where those mechanisms are configured per server or per client.</li>
<li><strong>Evidence.</strong> Cairn's query queue, where the bound alone moved the median round trip tenfold for about six more queries per second. GitHub's proxy, whose one bound refused every product at once.</li>
<li><strong>Status.</strong> The mechanisms are established. The entry per medium, with its named losers, is new.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle5-why") }}GitHub's database proxy had a bound, its maximum number of connections, and its behavior at the bound refused new connections to every service behind it at once. The bound protected the database. The decision about who loses at the bound had never been made for the services, so the proxy made it for all of them.

<div style="margin:1.5em 0;">
<canvas id="diagram-overflow" role="img" aria-label="One panel. Senders enqueue into a stock whose bound the owner picks, and c workers dequeue from it. A dashed line from the stock leads to the action taken when it is full: refuse, hold or shed. On Cairn's query path the queue refused with status 429 at its bound. At Mimir's default of 100 per tenant the median delay was 1.418 seconds with 78.4 queries answered per second, and at the workers' count of 16 it was 0.144 seconds with 72.2 answered per second." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-overflow');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.42,"bp":10000,"cols":1,"nmax":520,"ph":300,"legend":[["comp","a party, or the action when full"],["med","the stock"],["dash","taken when the stock is full"]],"panels":[{"title":"A stock with a chosen bound","sub":"the bound and the action at it are decisions","nodes":[{"id":"in","k":"comp","label":"Senders","x":0.27,"y":0.0},{"id":"q","k":"med","label":"Stock","x":0.26,"y":0.5,"l2":"a bound the owner picks","w":0.5},{"id":"w","k":"comp","label":"Workers","x":0.27,"y":1.0,"l2":"c of them"},{"id":"a","k":"comp","label":"When full","x":0.78,"y":0.5,"l2":"refuse, hold or shed","w":0.44}],"edges":[{"a":"in","b":"q","k":"arrow","label":"enqueue"},{"a":"q","b":"w","k":"arrow","label":"dequeue"},{"a":"q","b":"a","k":"dash","label":""}],"result":"the bound decides what overload looks like"}]};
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
<figcaption>The bound decides what overload looks like. A stock's bound and its action when full are both decisions. On Cairn's query path the queue refuses a tenant's query with status 429 at its bound. At Mimir's default of 100 per tenant it held work the 16 workers could not start, and the median delay was 1.418 seconds, against 0.144 seconds with the bound at the workers' count, which answered about six fewer queries per second. Means of five seeds.</figcaption>
</div>

### Nest the Clocks

<div class="recap-box">
<span class="recap-label">Principle 6: Nest the clocks</span>
<ul>
<li><strong>Statement.</strong> Time constants across a seam follow a stated order. Each outer deadline exceeds the inner work it waits for, retries and backoff included, and each controller acts more slowly than it can sense, by a margin the register records.</li>
<li><strong>Protects.</strong> The order of the clocks along every chain of calls and around every loop through a medium.</li>
<li><strong>Why.</strong> Timeouts set by separate teams form a chain nobody checks, and a controller that acts faster than it can see reacts to its own last action.</li>
<li><strong>Check.</strong> Every declared chain satisfies the nesting condition, and every controller's period exceeds its sensing delay by the recorded margin.</li>
<li><strong>Example.</strong> The adaptive limit of this post, whose calibration start Envoy randomizes so that the copies do not measure in one window.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle6-condition") }}Both orders can be written down. Along a chain where hop {% katex() %}j-1{% end %} calls hop {% katex() %}j{% end %}, and around a loop whose controller acts every {% katex() %}P{% end %},

{% katex(block=true) %}
\begin{aligned}
T_{j-1} &> a_j\, T_j + w_j \\[6pt]
P &\ge (1 + \mu)\, d
\end{aligned}
{% end %}

where:

* {% katex() %}T_j, a_j, w_j{% end %}: hop {% katex() %}j{% end %}'s timeout per attempt, its attempts and its total backoff
* {% katex() %}P{% end %}: the interval between two actions of the loop's controller
* {% katex() %}d{% end %}: the time the controller needs to see the effect of its last action
* {% katex() %}\mu{% end %}: the margin the register records

{{ layer(n=2, type="Fit", id="pattern-nesting") }}The principle is carried by a pattern, the Deadline Nesting Check.

<div class="recap-box">
<span class="recap-label">Pattern: Deadline Nesting Check</span>
<ul>
<li><strong>Serves.</strong> Principle 6, nest the clocks.</li>
<li><strong>Problem.</strong> Each team sets its own timeout, and the order across the chain is never checked.</li>
<li><strong>Solution.</strong> A static check over every declared or traced call chain, run on every configuration change, that tests the first inequality above at each hop. Controllers in the register carry their period and sensing delay, and the same check tests the second.</li>
<li><strong>Resulting context.</strong> Violations surface before deployment, along the chains someone declared or traced. A chain nobody declared stays unchecked, which ties the check to the register's completeness.</li>
<li><strong>Relatives.</strong> Deadline propagation, which passes the remaining time down a chain at run time, and end-to-end schedulability analysis in real-time systems. The check differs in when it runs: on every change of configuration, before any request carries a deadline.</li>
<li><strong>Evidence.</strong> None measured in this series. The timeline below shows the arithmetic of one hop.</li>
<li><strong>Status.</strong> Proposed. Schedulability analysis checks such chains inside one real-time system, and the register extends the check to chains that cross teams.</li>
</ul>
</div>

<div style="margin:1.5em 0;">
<canvas id="chart-nesting" role="img" aria-label="Timeline in two rows. Time runs from 0 to 4.6 units of one attempt's timeout. In each row three attempts of one unit, separated by a quarter unit of backoff, end at 3.5 units. Top row: the caller's timeout, a shaded band, lasts 4 units and covers all three attempts. Bottom row: the caller's timeout lasts 2.6 units, and the part of the third attempt after it is drawn in a second color as work after the caller gave up." style="width:100%;height:240px;display:block;"></canvas>
<figcaption>A deadline nests when the caller waits longer than every attempt of the call below it, backoff included. Three attempts of one timeout each, with a quarter timeout of backoff between them, need 3.5 timeouts. A caller that waits 4 covers them. A caller that waits 2.6 gives up during the third attempt, and the work after that point is spent on an answer nobody reads, which the Deadline Nesting Check catches by testing the inequality at every hop of a declared chain.</figcaption>
<script>
(function(){var S={"id":"chart-nesting","h":240,"ml":[14,20],"mr":[10,16],"mt":24,"mb":42,"els":[{"t":"rect","x0":0,"x1":4.0,"y0":0.6599999999999999,"y1":1.34,"c":"g","al":0.12},{"t":"txt","x":4.0,"y":1.34,"s":"caller's timeout","n":"caller","al":"right","bl":"bottom","dy":-2,"c":"sub"},{"t":"rect","x0":0.0,"x1":1.0,"y0":0.84,"y1":1.16,"c":"b","al":0.85},{"t":"rect","x0":1.25,"x1":2.25,"y0":0.84,"y1":1.16,"c":"b","al":0.85},{"t":"rect","x0":2.5,"x1":3.5,"y0":0.84,"y1":1.16,"c":"b","al":0.85},{"t":"txt","x":0,"y":1.58,"s":"caller waits longer than the attempts and their backoff","n":"nested","al":"left","bl":"middle","c":"ink","b":true},{"t":"rect","x0":0,"x1":2.6,"y0":-0.34,"y1":0.34,"c":"g","al":0.12},{"t":"txt","x":2.6,"y":0.34,"s":"caller's timeout","n":"caller","al":"right","bl":"bottom","dy":-2,"c":"sub"},{"t":"rect","x0":0.0,"x1":1.0,"y0":-0.16,"y1":0.16,"c":"b","al":0.85},{"t":"rect","x0":1.25,"x1":2.25,"y0":-0.16,"y1":0.16,"c":"b","al":0.85},{"t":"rect","x0":2.5,"x1":2.6,"y0":-0.16,"y1":0.16,"c":"b","al":0.85},{"t":"rect","x0":2.6,"x1":3.5,"y0":-0.16,"y1":0.16,"c":"e","al":0.85},{"t":"txt","x":0,"y":0.58,"s":"caller gives up in the third attempt","n":"broken","al":"left","bl":"middle","c":"ink","b":true},{"t":"txt","x":3.5,"y":-0.16,"s":"work after the caller gave up","n":"after it gave up","al":"right","bl":"top","dy":4,"c":"e"}],"X":{"lo":-0.1,"hi":4.6,"ticks":[[0,"0"],[1,"1"],[2,"2"],[3,"3"],[4,"4"]],"nticks":[[0,"0"],[1,"1"],[2,"2"],[3,"3"],[4,"4"]],"title":"time, in units of one attempt's timeout","ntitle":"time, in timeouts"},"Y":{"lo":-0.75,"hi":1.95,"ticks":[],"title":"","ntitle":""}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="principle6-why") }}The adaptive controller of this post carries its own clock condition. It samples a window of round trips and calibrates its reference every minute, and both readings pass through a queue whose state the other copies set on their own clocks. Envoy randomizes the calibration start for this reason, so that the copies do not all pin their limits in the same window. The register records the margin, and with it the assumption that the copies' clocks stay apart.

### Keep the Loop Gain Below One

<div class="recap-box">
<span class="recap-label">Principle 7: Keep the loop gain below one</span>
<ul>
<li><strong>Statement.</strong> Every multiplier across a seam, from retries and fan-out to an autoscaler's response, is budgeted for the medium as a whole. A signal that drives more than one control loop has one loop that decides, or the loops are separated in time by a recorded margin.</li>
<li><strong>Protects.</strong> The medium's load under failure, which the product of its parties' multipliers sets.</li>
<li><strong>Why.</strong> Each party's bound can be safe while their product is not, and two loops on one signal can push against each other through the medium.</li>
<li><strong>Check.</strong> The register holds one gain budget per medium and names the deciding loop for every shared signal.</li>
<li><strong>Example.</strong> Retry budgets kept per client channel, and the copies of an adaptive limit reading one queue.</li>
</ul>
</div>

{{ layer(n=1, type="Bound", id="principle7-condition") }}The budget has to cover a product and a sum. A request that passes through hops with {% katex() %}a_j{% end %} attempts each can reach the last hop as many times as the product of the attempts, and a medium shared by parties that each hold a separate budget receives the sum of their budgets:

{% katex(block=true) %}
\begin{aligned}
G_{\text{chain}} &= \prod_{j} a_j \le \bar{G}_m \\[6pt]
\sum_{i \in P_m} r_i &\le \bar{r}_m
\end{aligned}
{% end %}

where:

* {% katex() %}a_j{% end %}: the attempts hop {% katex() %}j{% end %} makes, the first try and its retries
* {% katex() %}r_i{% end %}: the retries per second that party {% katex() %}i{% end %}'s budget allows
* {% katex() %}\bar{G}_m, \bar{r}_m{% end %}: the medium's budgets, held by its owner

{{ layer(n=1, type="Bound", id="retries-chain") }}The product is a worst case, and the expected load shows when it arrives. A chain of retries is a set of nested parties on the last hop's medium, and the attempts that reach it depend on how often an attempt there fails.

<span id="prop-9"></span>
<details>
<summary>Proposition 9 (Nested Retries Act as One Hop): a chain of hops that each retry on failure sends the last hop as many attempts as one hop allowed the product of their attempts, which approaches the product only as the last hop stops answering, and a budget at every hop bounds it whatever the failure</summary>

**Proposition 9** (Nested Retries Act as One Hop). *Let a request pass {% katex() %}h{% end %} hops, hop {% katex() %}j{% end %} making up to {% katex() %}a_j{% end %} attempts on the hop below and retrying only when an attempt fails, and let each attempt at the last hop fail independently with probability {% katex() %}p{% end %}, with {% katex() %}G_{\text{chain}} = \prod_j a_j{% end %}.*

1. *The expected attempts at the last hop per request equal those of a single hop allowed {% katex() %}G_{\text{chain}}{% end %} attempts, and for {% katex() %}0 < p < 1{% end %} lie below {% katex() %}1/(1-p){% end %}, and below {% katex() %}G_{\text{chain}}{% end %} whenever {% katex() %}G_{\text{chain}} \ge 2{% end %}.*
2. *If every hop retries only while its retries stay within a share {% katex() %}\psi{% end %} of the calls it receives, the attempts at the last hop, averaged over the requests the budgets count, are at most {% katex() %}(1+\psi)^h{% end %} per request, whatever {% katex() %}p{% end %}.*

{% katex(block=true) %}
\begin{aligned}
\mathbb{E}[\operatorname{attempts}] &= \frac{1 - p^{G_{\text{chain}}}}{1 - p} = \sum_{i=0}^{G_{\text{chain}}-1} p^{\,i} \\[6pt]
\frac{\operatorname{attempts}}{\operatorname{requests}} &\le (1+\psi)^h
\end{aligned}
{% end %}

where:

* {% katex() %}a_j{% end %}: the attempts hop {% katex() %}j{% end %} makes, as in Principle 7's condition
* {% katex() %}p{% end %}: the probability that one attempt at the last hop fails
* {% katex() %}\psi{% end %}: the budget share, retries over calls received, at every hop

*Proof.* **Item 1 (Telescoping retry product).** Number hops upward with hop {% katex() %}0{% end %} calling the last hop directly, so {% katex() %}f_0 = p{% end %}. A call into hop {% katex() %}j{% end %} fails only when all {% katex() %}a_j{% end %} of its independent lower attempts fail, giving conditional failure probabilities:

{% katex(block=true) %}
f_{j+1} = f_j^{\,a_j}, \qquad f_j = p^{\,a_0 a_1 \cdots a_{j-1}}
{% end %}

Hop {% katex() %}j{% end %} makes {% katex() %}\sum_{i < a_j} f_j^{\,i} = (1 - f_{j+1}) / (1 - f_j){% end %} attempts per incoming call on average. Because each attempt at one hop triggers a call below using disjoint downstream attempts, {% term(url="#prop-9", def="The expected sum of a random number of independent, identically distributed terms equals the expected number of terms times the expected term, when the number does not depend on terms not yet drawn.") %}Wald's identity{% end %} multiplies those per-hop averages into a telescoping product:

{% katex(block=true) %}
\prod_{j=0}^{h-1} \frac{1 - f_{j+1}}{1 - f_j} = \frac{1 - f_h}{1 - f_0} = \frac{1 - p^{G_{\text{chain}}}}{1 - p}
{% end %}

This matches a single hop with {% katex() %}G_{\text{chain}}{% end %} attempts. Its first term is one and each later term {% katex() %}p^{\,i}{% end %} lies below one, so with {% katex() %}G_{\text{chain}} \ge 2{% end %} terms the sum lies below {% katex() %}G_{\text{chain}}{% end %}, and extending the geometric sum to infinity gives upper bound {% katex() %}1/(1 - p){% end %}.

**Item 2 (Per-hop budget cap).** A hop receiving {% katex() %}y{% end %} calls makes {% katex() %}y{% end %} initial attempts plus at most {% katex() %}\psi y{% end %} retries, forwarding at most {% katex() %}(1 + \psi)y{% end %} calls downward. Starting from the requests at the top and multiplying across {% katex() %}h{% end %} hops bounds the last hop's attempts by {% katex() %}(1 + \psi)^h{% end %} times the requests. The budget counts calls in aggregate, so a single request can exceed this while the average cannot. {% katex() %}\square{% end %}

</details>

{{ layer(n=2, type="Fit", id="retries-reading") }}Nesting is harmless while the last hop mostly answers. Three hops of four attempts each, the chain of the example in Google's book on site reliability engineering{{ cite(ref="8", title="Beyer, B. and three coeditors (eds.) (2016). Site Reliability Engineering: How Google Runs Production Systems, chapter Addressing Cascading Failures") }}, send the last hop 2 attempts per request when half its attempts fail, close to the 1.9 of a single hop of four. The product of 64 arrives only as success disappears: 10 attempts per request when one attempt in ten succeeds, 47 at one in a hundred. A medium that slows under load fails more of its attempts, so the chain multiplies its load most when the medium can least carry it, and the added load keeps the failures going.

<span id="retries-runs"></span>

{{ layer(n=3, type="Estimate", id="retries-runs") }}20,000 seeded requests through that chain at each of eight failure probabilities matched the closed form within about two standard errors, and every request at total failure reached all 64 attempts. A budget of a tenth at every hop held the last hop at 1.331 attempts per request at every failure probability from one half upward, the bound of item 2. The budget has a cost the bound does not show. When half the last hop's attempts failed, the budgeted chain served 66% of the seeded requests, where the unbudgeted chain served all of them and a single hop of four would serve 94%. A budget sized for an outage refuses retries that a partial failure would have rewarded, which is why the medium's owner, who sees both cases, is the one to set it. The budget here is the bare share. Deployed budgets add a floor so that a quiet client can still retry: Envoy allows 3 retries outstanding by default whatever the share, and Linkerd a configured number of retries a second. Above the traffic at which the share exceeds the floor the bound holds as stated, and below it the floor sets the most retries.

<div style="margin:1.5em 0;">
<canvas id="chart-retries" role="img" aria-label="Line chart with two log axes. The x axis is the share of attempts at the last hop that succeed, from 100 percent at the left to 0.06 percent at the right. The y axis is the attempts that reach the last hop per request. Three hops of four attempts each give a curve that stays near one hop of four while most attempts succeed and climbs toward 64 as they fail: 2.0 at half and 62.0 when one attempt in 1000 succeeds. One hop of four flattens at 4. A budget of 10 percent per hop holds the attempts at 1.331. Circles mark the means of 20,000 seeded requests per row." style="width:100%;height:330px;display:block;"></canvas>
<figcaption>Nested retries multiply only in an outage. Three hops that each make up to four attempts send the last hop 2.0 attempts per request when half its attempts fail, close to the 1.88 of one hop, and climb toward the product of 64 only as success disappears, 62.0 when one attempt in 1000 succeeds. A budget of a tenth at every hop holds the last hop at 1.331 attempts at every level of failure, and when half the attempts fail it serves 66% of requests where the unbudgeted chain serves all of them.</figcaption>
<script>
(function(){var S={"id":"chart-retries","h":330,"ml":[40,34],"mr":[12,16],"mt":24,"mb":42,"els":[{"t":"hline","y":64,"c":"g","dash":true},{"t":"line","pts":[[1.0,1.0],[0.749894,1.328],[0.562341,1.713],[0.421697,2.106],[0.316228,2.471],[0.237137,2.789],[0.177828,3.054],[0.133352,3.269],[0.1,3.439],[0.074989,3.572],[0.056234,3.675],[0.04217,3.754],[0.031623,3.814],[0.023714,3.86],[0.017783,3.895],[0.013335,3.921],[0.01,3.94],[0.007499,3.955],[0.005623,3.966],[0.004217,3.975],[0.003162,3.981],[0.002371,3.986],[0.001778,3.989],[0.001334,3.992],[0.001,3.994],[0.00075,3.996],[0.000562,3.997]],"c":"g","w":1.5,"dash":true},{"t":"line","pts":[[1.0,1.0],[0.749894,1.334],[0.562341,1.778],[0.421697,2.371],[0.316228,3.162],[0.237137,4.217],[0.177828,5.623],[0.133352,7.498],[0.1,9.988],[0.074989,13.244],[0.056234,17.345],[0.04217,22.209],[0.031623,27.578],[0.023714,33.093],[0.017783,38.399],[0.013335,43.231],[0.01,47.44],[0.007499,50.979],[0.005623,53.876],[0.004217,56.194],[0.003162,58.023],[0.002371,59.446],[0.001778,60.544],[0.001334,61.383],[0.001,62.025],[0.00075,62.511],[0.000562,62.88]],"c":"b","w":2},{"t":"hline","y":1.331,"c":"c","w":2},{"t":"pt","x":0.9,"y":1.114,"r":4,"c":"b","open":true},{"t":"pt","x":0.5,"y":2.005,"r":4,"c":"b","open":true},{"t":"pt","x":0.19999999999999996,"y":5.024,"r":4,"c":"b","open":true},{"t":"pt","x":0.09999999999999998,"y":9.924,"r":4,"c":"b","open":true},{"t":"pt","x":0.050000000000000044,"y":19.018,"r":4,"c":"b","open":true},{"t":"pt","x":0.010000000000000009,"y":47.37,"r":4,"c":"b","open":true},{"t":"pt","x":0.0010000000000000009,"y":62.063,"r":4,"c":"b","open":true},{"t":"pt","x":0.9,"y":1.114,"r":4,"c":"c","open":true},{"t":"pt","x":0.5,"y":1.331,"r":4,"c":"c","open":true},{"t":"pt","x":0.19999999999999996,"y":1.331,"r":4,"c":"c","open":true},{"t":"pt","x":0.09999999999999998,"y":1.331,"r":4,"c":"c","open":true},{"t":"pt","x":0.050000000000000044,"y":1.331,"r":4,"c":"c","open":true},{"t":"pt","x":0.010000000000000009,"y":1.331,"r":4,"c":"c","open":true},{"t":"pt","x":0.0010000000000000009,"y":1.331,"r":4,"c":"c","open":true},{"t":"txt","x":1,"y":64,"s":"the product, 64","n":"64","al":"left","bl":"bottom","dx":4,"dy":-3,"c":"sub"},{"t":"txt","x":0.1,"y":9.988,"s":"three hops of four","n":"3 hops of 4","al":"left","bl":"top","dx":10,"dy":6,"c":"b"},{"t":"txt","x":0.000562,"y":3.997,"s":"one hop of four","n":"1 hop of 4","al":"right","bl":"top","dx":-2,"dy":6,"c":"g"},{"t":"txt","x":0.000562,"y":1.331,"s":"budget of 10% per hop","n":"budget","al":"right","bl":"bottom","dx":-2,"dy":-3,"c":"c"}],"X":{"lo":1,"hi":0.000562,"log":true,"ticks":[[1,"100%"],[0.1,"10%"],[0.01,"1%"],[0.001,"0.1%"]],"nticks":[[1,"100%"],[0.01,"1%"],[0.001,"0.1%"]],"title":"share of last-hop attempts that succeed","ntitle":"attempts that succeed"},"Y":{"lo":0.8,"hi":100,"log":true,"ticks":[[1,"1"],[2,"2"],[4,"4"],[8,"8"],[16,"16"],[32,"32"],[64,"64"]],"title":"attempts at the last hop per request","ntitle":"attempts per request"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="pattern-gain") }}Two patterns carry the principle, the Gain Ledger for the multipliers and the Signal Arbiter for shared signals.

<div class="recap-box">
<span class="recap-label">Pattern: Gain Ledger</span>
<ul>
<li><strong>Serves.</strong> Principle 7, keep the loop gain below one.</li>
<li><strong>Problem.</strong> Each party bounds its own retries, and the product across parties is unbounded.</li>
<li><strong>Solution.</strong> One budget per medium, recorded in the register and drawn on by all its parties. The ledger reports the product of attempts along each chain and the gain around each traced loop, and the owner sets the budget.</li>
<li><strong>Resulting context.</strong> Parties give up some local freedom, and the owner can see and change the total. A shared budget is itself a medium, counted by the parties that draw on it, so its count needs the care of the divided limit.</li>
<li><strong>Relatives.</strong> Retry budgets, retry throttling, exponential backoff with jitter and circuit breakers. The ledger differs in where the budget lives: in the register entry of the medium, where those keep it per request, per client or per process.</li>
<li><strong>Evidence.</strong> gRPC's retry throttling, kept per client channel, and the copies of Envoy's controller on Cairn, each of which kept its own gain in bounds while the delay grew with the copies.</li>
<li><strong>Status.</strong> New as a register entry. The budgets it moves are established.</li>
</ul>
</div>

<div class="recap-box">
<span class="recap-label">Pattern: Signal Arbiter</span>
<ul>
<li><strong>Serves.</strong> Principle 7, for loops that share a signal.</li>
<li><strong>Problem.</strong> Two control loops read one signal and act against each other through the medium.</li>
<li><strong>Solution.</strong> The register names one loop as the one that decides for that signal. The other reads a different signal, or is slowed by a recorded margin.</li>
<li><strong>Resulting context.</strong> One loop loses authority, and the conflict becomes a design decision with an owner.</li>
<li><strong>Relatives.</strong> Supervisory, override and selector control in process control. The arbiter differs in its scope: one record per signal in the register, where those are designed into one controller.</li>
<li><strong>Evidence.</strong> On Cairn's query queue, naming the owner's cap as the control that decides held the median at 0.144 seconds whatever the number of copies, against 0.682 seconds with eight copies of the adaptive limit.</li>
<li><strong>Status.</strong> Established in process control, and new as a field of the register.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle7-why") }}Retries can hold a failure in place after its trigger is gone. They are a sustaining effect of {% term(url="@/blog/2026-12-27/index.md#where-this-sits-among-known-results", def="Failures that persist after their trigger is removed, held in place by a sustaining effect such as retries. Bronson and three coauthors named the class in 2021.") %}metastable failures{% end %}. The budgets that limit retries are set per party. gRPC's retry throttling keeps a token count per client channel, and its design states that "the throttling is done per server name"{{ cite(ref="9", title="gRPC (2017). A6: gRPC Retry Design, grpc/proposal repository") }}. Every copy of every client therefore holds a separate budget, and the medium's total gain is the sum of budgets that no one adds up. The adaptive limits of this post are the same case for concurrency. Each copy keeps its gain in bounds, and the total grows with the copies.

<div style="margin:1.5em 0;">
<canvas id="diagram-ledger" role="img" aria-label="One panel. Three copies of a client in a column, none with a budget of its own. Each sends its retries straight to the shared backend on the right, and each draws on one pooled retry budget on the left, a single count the owner sets, so the retries the backend takes stay within it." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-ledger');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.34,"bp":10000,"cols":1,"nmax":560,"ph":330,"legend":[["comp","a copy, or the budget"],["med","the shared medium"],["arrow","sends retries"],["line","draws on the budget"]],"panels":[{"title":"One budget for the medium","sub":"every copy draws on one count","nodes":[{"id":"c1","k":"comp","label":"Copy 1","x":0.5,"y":0.0},{"id":"c2","k":"comp","label":"Copy 2","x":0.5,"y":0.5},{"id":"c3","k":"comp","label":"Copy 3","x":0.5,"y":1.0},{"id":"b","k":"comp","label":"Retry budget","x":0.17,"y":0.5,"l2":"one pooled count","w":0.36},{"id":"s","k":"med","label":"Shared backend","x":0.82,"y":0.5,"l2":"takes the retries","w":0.38}],"edges":[{"a":"c1","b":"b","k":"line","label":"draws"},{"a":"c2","b":"b","k":"line","label":""},{"a":"c3","b":"b","k":"line","label":""},{"a":"c1","b":"s","k":"arrow","label":""},{"a":"c2","b":"s","k":"arrow","label":""},{"a":"c3","b":"s","k":"arrow","label":"retries"}],"result":"the owner sees the total and can change it"}]};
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
<figcaption>A retry budget per party bounds each party, and the medium receives their sum. gRPC keeps its token count per client channel, so a backend behind many copies of many clients takes as many budgets as there are channels, and no one adds them up. The Gain Ledger moves the budget to the medium: one count that every party draws on, recorded in the register with an owner who can see the total.</figcaption>
</div>

<div style="margin:1.5em 0;">
<canvas id="diagram-arbiter" role="img" aria-label="One panel. Three copies of one controller send into a shared queue whose one signal is its delay. They keep no local cap of their own and only enqueue. The queue owner's cap, joined to the queue both ways, is the one control that reads the delay and acts on it, at the workers' count, and the queue feeds the workers. In Cairn's runs eight frontend copies, each with its own adaptive limit, gave a median delay of 0.682 seconds, and the owner's cap gave 0.144 seconds at every number of copies." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-arbiter');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.3,"bp":10000,"cols":1,"nmax":560,"ph":330,"legend":[["comp","a copy of one controller, or the cap"],["med","the shared signal"],["both","reads the signal and acts on it"]],"panels":[{"title":"One signal, one decider","sub":"the register names who acts on the delay","nodes":[{"id":"f1","k":"comp","label":"Copy 1","x":0.12,"y":0.0},{"id":"f2","k":"comp","label":"Copy 2","x":0.4,"y":0.0},{"id":"f3","k":"comp","label":"Copy 3","x":0.68,"y":0.0},{"id":"q","k":"med","label":"Shared queue","x":0.3,"y":0.6,"l2":"one signal: its delay","w":0.48},{"id":"w","k":"comp","label":"Workers","x":0.3,"y":1.0},{"id":"o","k":"comp","label":"Owner's cap","x":0.8,"y":0.6,"l2":"at workers' count","w":0.4}],"edges":[{"a":"f1","b":"q","k":"arrow","label":""},{"a":"f2","b":"q","k":"arrow","label":"enqueue,|no local cap","t":0.35},{"a":"f3","b":"q","k":"arrow","label":""},{"a":"q","b":"w","k":"arrow","label":""},{"a":"o","b":"q","k":"both","label":""}],"result":"the copies send, and one control reads and acts"}]};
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
<figcaption>Copies of one controller read one signal and act on it, so each reads what the others set. On the query queue each frontend copy's adaptive limit timed a delay the other copies kept up, and with eight copies the median delay was 0.682 seconds. Naming one control as the one that decides, here the queue owner's cap at the workers' count, gave 0.144 seconds whatever the number of copies, and the Signal Arbiter records that choice in the register.</figcaption>
</div>

### Commute or Carry Order

<div class="recap-box">
<span class="recap-label">Principle 8: Commute or carry order</span>
<ul>
<li><strong>Statement.</strong> Writes to a shared medium either commute or carry what is needed to apply them in order. Where one party depends on another acting first, the medium enforces the dependency.</li>
<li><strong>Protects.</strong> The state of the medium against writes that land in an order no party chose.</li>
<li><strong>Why.</strong> A check made on one reading of a medium and a write that lands after the medium has moved on are the race that opens <a href="/blog/seam-aware-architecture-part1-what-an-arrow-carries/">What an Arrow Carries</a>.</li>
<li><strong>Check.</strong> Each register entry states whether its writes commute, and names the ordering mechanism and its place of enforcement when they do not.</li>
<li><strong>Example.</strong> The table below, entered for the media of this series.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle8-condition") }}Commuting has a precise meaning. Two writes commute when applying them in either order leaves the same state, and a medium's writes commute when every pair does:

{% katex(block=true) %}
w' \circ w = w \circ w' \quad \text{for all } w, w' \in W_m
{% end %}

where:

* {% katex() %}W_m{% end %}: the writes medium {% katex() %}m{% end %} accepts, from every party, controls included
* {% katex() %}w' \circ w{% end %}: the state after {% katex() %}w{% end %} and then {% katex() %}w'{% end %}

When the equation fails for some pair, the order of that pair travels with the writes, as a version, a token or a single writer, and the medium checks it where it applies them.

{{ layer(n=2, type="Fit", id="pattern-order") }}The principle is carried by a pattern, the Order Rule.

<div class="recap-box">
<span class="recap-label">Pattern: Order Rule</span>
<ul>
<li><strong>Serves.</strong> Principle 8, commute or carry order.</li>
<li><strong>Problem.</strong> Nobody knows whether a medium's writes commute.</li>
<li><strong>Solution.</strong> Each register entry states whether its writes commute. If they do not, it names the ordering mechanism and where the medium enforces it.</li>
<li><strong>Resulting context.</strong> Order seams become reviewable line by line. A mechanism that each writer enforces by its own check shows up in the entry as enforced nowhere in the medium.</li>
<li><strong>Relatives.</strong> Idempotency keys, {% term(url="#commute-or-carry-order", def="A number that grows with each grant of a lease and travels with every write, so that the store can reject writes from a holder whose lease has passed.") %}fencing tokens{% end %}, versioned writes and {% term(url="#commute-or-carry-order", def="Data types whose concurrent updates commute by construction, so that replicas that apply the same updates in any order reach the same state.") %}commutative replicated data types{% end %}. The rule differs in its scope: one statement per medium that covers every writer, where those mechanisms are chosen writer by writer.</li>
<li><strong>Evidence.</strong> The five media of the table below. Two of them, the endpoint record and the runtime overrides, take writes that do not commute and enforce their order nowhere in the medium.</li>
<li><strong>Status.</strong> New as a register field. The mechanisms are established.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle8-why") }}A control's actions are writes too. A clean-up that deletes old plans and an applier that writes a plan are two writers on one record, and their order matters as much as the order of two plans. The Order Rule covers the controls of a medium along with its other parties, which is the reason controls are entered in the register with the same roles.

Entered for the media of this series, the rule reads as follows.

| Medium | Do its writes commute? | What carries the order | Where it is enforced |
|---|---|---|---|
| Endpoint record of DynamoDB | No. An old plan applied after a new one, then a clean-up, leaves a different record | A freshness check on each Enactor's view, made before the write | Nowhere in the record. A conditional write would check inside it |
| Blocks bucket | New blocks do, since each gets a new name. Marks, deletions and the index do not | One writer, the compactor, with a delay between mark and deletion | The compactor, with the delay set against the readers' sync intervals |
| Log topic | No | The append order of each partition | The broker |
| Runtime overrides | No. The last edit wins | One writer, the operator | Nowhere among the readers, which reload on their own timers |
| Gossip rings | Yes, member by member | Each member's timestamp, the newest kept | The merge in every process |

### Declare Interface Conditions

<div class="recap-box">
<span class="recap-label">Principle 9: Declare interface conditions</span>
<ul>
<li><strong>Statement.</strong> Each party's assumptions about a medium are written where the other parties and the owner can read them, and checked at run time against the medium and against each other.</li>
<li><strong>Protects.</strong> The agreement between the parties' views of a medium, which drifts without a trace while each view lives in code.</li>
<li><strong>Why.</strong> Each party's view of a medium lives in its code, and two views can diverge for months before the medium shows it.</li>
<li><strong>Check.</strong> Each register entry lists its parties' declared views, with a run-time comparison.</li>
<li><strong>Example.</strong> The bounded count of Proposition 8, which turns a distributor's view of its peers into a checked condition.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle9-condition") }}For the divided limit the declared view is one inequality, checked at every copy against the configured count:

{% katex(block=true) %}
\operatorname{seen}_i \;\ge\; \lceil \phi N \rceil
{% end %}

A copy that fails it raises an alert, and the bounded count divides by the floor in place of the view.

{{ layer(n=2, type="Fit", id="pattern-assertion") }}The principle is carried by a pattern, the Assumption Assertion.

<div class="recap-box">
<span class="recap-label">Pattern: Assumption Assertion</span>
<ul>
<li><strong>Serves.</strong> Principle 9, declare interface conditions.</li>
<li><strong>Problem.</strong> Each party's view of a medium lives only in its code.</li>
<li><strong>Solution.</strong> Each party publishes its view, such as an expected schema range, a quota, an ordering or a latency envelope. A run-time check compares the declared views with each other and with the medium.</li>
<li><strong>Resulting context.</strong> Divergence shows up as an alert before it shows up as an incident. Each declaration is one more artifact to keep in step with the code that holds the view.</li>
<li><strong>Relatives.</strong> Design-by-contract preconditions, {% term(url="#declare-interface-conditions", def="Specifications that state what a component assumes about its environment and what it guarantees in return, so that components can be checked against each other's assumptions.") %}assume-guarantee contracts{% end %} and runtime verification. The assertion differs in its subject: the views several parties hold of one medium, where those check the inputs and outputs of one component.</li>
<li><strong>Evidence.</strong> The divided limit on Cairn, where the declared floor held the admitted rate at 1.34 times its level during the cut against 1.52 without it, under its bound of 1.5.</li>
<li><strong>Status.</strong> New for media. The contracts it borrows from are established.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle9-why") }}The divided limit is an assumption made visible. Each distributor assumes its count of peers is the true one, and the assumption is checkable: the configured replicas are known, and a copy whose count falls below a stated fraction of them has a view worth questioning. The bounded count of Proposition 8 is that check turned into a rule. The choice of fraction is the declared condition, and the register is where its owner writes it down.

<div style="margin:1.5em 0;">
<canvas id="diagram-assertion" role="img" aria-label="One panel. Three copies of one component divide a shared limit by the peers each sees through a membership medium. Copies 1 and 2 each see 2 of 3. Copy 3 is cut off, drawn as a dashed line, and sees only itself. A declared condition makes each copy count at least half the configured copies, so copy 3 counts 2, not 1. In the runs the three admitted 1.52 times the rate before the cut without the condition and 1.34 times with it, under its bound of 1.5." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-assertion');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.3,"bp":10000,"cols":1,"nmax":560,"ph":320,"legend":[["comp","a copy and its view, or the condition"],["med","the medium the views come from"],["both","reads its view and admits by it"],["dash","a view cut off from the medium"]],"panels":[{"title":"A declared condition on a view","sub":"each copy divides a limit by the peers it sees","nodes":[{"id":"d1","k":"comp","label":"Copy 1","x":0.12,"y":0.0,"l2":"sees 2 of 3"},{"id":"d2","k":"comp","label":"Copy 2","x":0.46,"y":0.0,"l2":"sees 2 of 3"},{"id":"d3","k":"comp","label":"Copy 3","x":0.86,"y":0.0,"l2":"sees only itself","w":0.37},{"id":"g","k":"med","label":"Membership","x":0.28,"y":1.0,"l2":"split: copy 3 cut off","w":0.47},{"id":"c","k":"comp","label":"Declared condition","x":0.88,"y":1.0,"l2":"counts at least half","w":0.44}],"edges":[{"a":"d1","b":"g","k":"both","label":""},{"a":"d2","b":"g","k":"both","label":""},{"a":"d3","b":"g","k":"dash","label":"cut off","t":0.7},{"a":"c","b":"d3","k":"arrow","label":"counts 2, not 1"}],"result":"the assumption becomes a checked condition"}]};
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
<figcaption>A view that lives in code cannot be questioned, and a declared one can. Each distributor divides the tenant's limit by the peers it sees, and the one cut off from gossip sees only itself and admits the whole limit. Declaring that a count below half the configured replicas is wrong, the bounded count of Proposition 8, turns that assumption into a checked condition. Without it the three distributors admitted 1.52 times the rate before the cut, and with it 1.34, under its bound of 1.5. Means of five seeds.</figcaption>
</div>

### Choose Where It Gives Way

<div class="recap-box">
<span class="recap-label">Principle 10: Choose where it gives way</span>
<ul>
<li><strong>Statement.</strong> The register states which side of each seam gives way first under overload, and that failure is cheap, local and visible.</li>
<li><strong>Protects.</strong> The parties of a seam that matter most when its total crosses capacity.</li>
<li><strong>Why.</strong> The weakest place in a seam is set by accident, and overload finds it before anyone has chosen it.</li>
<li><strong>Check.</strong> Each register entry names its weak point and the cost of the failure there.</li>
<li><strong>Example.</strong> GitHub's webhook throttle of March 23, a weak point chosen during an incident.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle10-condition") }}A side gives way first when it reaches its limit at a lower total than every other side. With the load split among the sides in fixed shares, the designed weak point {% katex() %}w{% end %} satisfies

{% katex(block=true) %}
\frac{\lambda_w}{K_w} \;>\; \frac{\lambda_u}{K_u} \quad \text{for every other side } u
{% end %}

where:

* {% katex() %}\lambda_u{% end %}: the load side {% katex() %}u{% end %} brings to the medium
* {% katex() %}K_u{% end %}: the capacity the medium grants side {% katex() %}u{% end %}, as a share, a quota or a throttle

As the total grows, side {% katex() %}w{% end %} reaches its limit first and sheds while the others keep working. A medium with one limit for all its sides has no such ordering, and every side reaches the limit at once.

{{ layer(n=2, type="Fit", id="pattern-weakpoint") }}The principle is carried by a pattern, the Designed Weak Point.

<div class="recap-box">
<span class="recap-label">Pattern: Designed Weak Point</span>
<ul>
<li><strong>Serves.</strong> Principle 10, choose where it gives way.</li>
<li><strong>Problem.</strong> Under overload the seam gives way wherever it happens to be weakest.</li>
<li><strong>Solution.</strong> The register states which side gives way first and why, and gives that side a separate capacity, set so that it reaches its limit first. That side sheds or degrades cheaply and locally, where the owner can see it.</li>
<li><strong>Resulting context.</strong> The failure is predictable, and its cost is chosen. The chosen side bears the cost, which makes the choice a negotiation among the medium's parties that the owner settles.</li>
<li><strong>Relatives.</strong> Fuses and shear pins in mechanical design, bulkheads and graceful degradation. The weak point differs in its record: one choice per medium, written in the register, where a fuse is designed into one circuit.</li>
<li><strong>Evidence.</strong> GitHub's proxy, where one limit shared by every product gave way for all of them at once, and the webhook throttle of March 23, which gave way for one.</li>
<li><strong>Status.</strong> Established in mechanical and electrical design, and new as a field of the register.</li>
</ul>
</div>

{{ layer(n=2, type="Fit", id="principle10-why") }}GitHub's account holds both kinds of weak point. The proxy's connection limit gave way for every product at once, which is the weak point nobody chose. The webhook throttle of March 23 gave way for one product, by choice, holding back its deliveries so that the other products could keep writing. The second is a designed weak point arrived at during an incident. This principle asks for the same choice before the incident, recorded in the register with its owner and its cost.

<div style="margin:1.5em 0;">
<canvas id="diagram-weakpoint" role="img" aria-label="One panel. Four parties write through a shared limit to a database. A throttle at peak stands in front of party D, which waits, and parties A, B and C keep writing through the limit. Without the throttle the limit, at its maximum, refuses every party." style="width:100%;display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('diagram-weakpoint');if(!cv)return;var ctx=cv.getContext('2d');var G={"nw":0.24,"bp":10000,"cols":1,"nmax":560,"ph":360,"legend":[["comp","a party writing, or the throttle"],["med","the shared limit"]],"panels":[{"title":"Where it gives way, chosen","sub":"a throttle in front of one party","nodes":[{"id":"a","k":"comp","label":"Party A","x":0.1,"y":0.0},{"id":"b","k":"comp","label":"Party B","x":0.37,"y":0.0},{"id":"c","k":"comp","label":"Party C","x":0.63,"y":0.0},{"id":"d","k":"comp","label":"Party D","x":0.9,"y":0.0,"l2":"waits"},{"id":"t","k":"comp","label":"Throttle","x":0.82,"y":0.42,"l2":"the chosen place","w":0.38},{"id":"p","k":"med","label":"Shared limit","x":0.42,"y":0.62,"l2":"at its maximum, refuses all","w":0.6},{"id":"s","k":"comp","label":"Database","x":0.42,"y":1.0}],"edges":[{"a":"a","b":"p","k":"arrow","label":""},{"a":"b","b":"p","k":"arrow","label":""},{"a":"c","b":"p","k":"arrow","label":""},{"a":"d","b":"t","k":"arrow","label":""},{"a":"t","b":"p","k":"arrow","label":""},{"a":"p","b":"s","k":"arrow","label":""}],"result":"one party waits, the others keep writing"}]};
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
<figcaption>A seam gives way where it is weakest unless someone chooses the place. At its maximum a shared limit refuses every party behind it, as GitHub's database proxy refused writes for every product when it reached its maximum number of connections. A throttle in front of one party chooses the place: on March 23, 2022 the team throttled webhooks at peak, a weak point chosen during the incident, and one product's deliveries waited while the others kept writing.</figcaption>
</div>

## Naming the Owner of a Medium You Run

{{ layer(n=2, type="Fit", id="signpost") }}Pick one medium from the register, preferably one with three or more parties and at least one control on it. Write down three names. The first is whoever can see the medium's total today, from a gauge they actually read. The second is whoever can change the total, by moving a party's load, changing a capacity or choosing which loop decides. The third is the list of controls that read or act on the medium, each with the team that set its defaults. When the first two names differ, the medium has an observer and an actor and no owner. When the third list has controls whose defaults were set by different teams, as Mimir's distributors showed, the medium has parties that nobody reviews together. Then ask whether the three answers will still hold next quarter, after the next scale-down, the next dependency upgrade and the next incident's added control.

{{ layer(n=2, type="Fit", id="signpost-steps") }}The three names come out of a short procedure on one register entry, in this order:

1. **List the controls as parties.** Write down every limit, breaker, retry policy, failover, throttle, autoscaler and admission rule that reads the medium or acts on it. For each, record what it senses, what it changes, its default, and the team that set the default.
2. **Count the copies of each control.** A control configured once and run in every copy of a component is as many controllers as there are copies, and Proposition 7 says what they do to a shared queue. A control that divides a limit by a count records where the count comes from, the configured replicas, and on which side its error falls, as Proposition 8 puts it.
3. **Find the total and who reads it.** Name the gauge that shows the medium's total, and the person who reads it. If none exists, the first name on the list is empty, and the condition of the third principle, in [A Latent Common Cause](@/blog/2026-12-27/index.md#principle-3), is the place to start.
4. **Find who can move the total.** Name who can change a party's load, the capacity, or which loop decides, and compare with the reader of the gauge.
5. **Count the loops.** With {% katex() %}n{% end %} controls on the medium, up to {% katex() %}\ell(n){% end %} loops run through it. Follow each one through the medium, and record its period against its sensing delay and its gain against the medium's budget.
6. **Name the weak point.** Say which side reaches its limit first as the total grows. A single limit shared by every side means all of them reach it together.

{{ layer(n=2, type="Fit", id="signpost-result") }}The result is one register entry with its controls in it, and on most media the list of controls is longer than expected. Its first use is to show whether the medium has an owner at all: a reader of the total and an actor on it who are the same person, with the loops and the weak point written where both can see them. Run on the medium behind a team's last incident, the procedure puts the control that incident added on the list beside the controls it now meets.

## The Binding Constraint, in Sequence

{{ layer(n=2, type="Fit", id="binding") }}[The Constraint Sequence Framework](@/blog/2025-12-27/index.md) orders work by the constraint that binds first. For controlling a medium, sight of the total binds first: until someone reads the total, no setting of any control can be chosen against it, and each control is tuned against what its own copy sees. Authority binds next, since a total that is seen and cannot be moved is a report. The stability of the owner's loop binds last, because only an owner who sees and acts can act too fast. Tuning individual controls serves none of the three, and the measurements of this post show tuning moving the delay in the wrong direction as copies multiply.

## Where the Model Stops

{{ layer(n=2, type="Fit", id="model-stops") }}The post's results hold inside stated limits.

- **Proposition 7's fluid model.** It treats the queue as deterministic, with every copy saturated and no limit at its ceiling. A random queue adds delay the fluid model omits, so the bounds are floors, and they are loose.
- **The controller.** The model follows Envoy's gradient controller as its source read on December 25, 2026, with default settings. Other adaptive limits use other references and other updates. The mechanism of the proposition needs only a reference measured through the shared queue and a floor per copy.
- **Proposition 8's conditions.** Load spread evenly over the copies and above every copy's share, and views fresh within each side. Zone-aware rings divide per zone, which changes the counts and leaves the argument in place.
- **The cells.** Each cell of Definition 12's exact form is a queue with random arrivals, staffed to one target probability of waiting. The split is even and the cells' loads are independent. Peaks that come together in every cell and work of mixed sizes change the price of a split.
- **Proposition 9's independence.** Each attempt at the last hop fails independently with one probability. Failures that rise with the attempts make that probability grow with the load, which the closed form leaves out. The budget's bound holds for any pattern of failures.
- **The inspection model.** Coverage and catch are fixed, catches are independent across inspections, and the parameters of its figure are chosen to show the shape of the formula.
- **The simulated backend.** Every Estimate comes from Cairn, with one tenant, exponential service times and offered load fixed at 1.5 times capacity on the query path, and one gossip cut on the write path. The levels are chosen for the experiment.

## Where This Sits Among Known Results

{{ layer(n=1, type="Bound", id="known-commons") }}The textbook case of an unowned medium is the commons. When {% katex() %}k{% end %} parties each choose a load {% katex() %}x_i{% end %}, gain {% katex() %}v{% end %} per unit and pay a delay {% katex() %}aX{% end %} on every unit, with {% katex() %}X{% end %} the total, each party's best response leads to an equilibrium:

{% katex(block=true) %}
\begin{aligned}
u_i &= x_i\,(v - aX), & \qquad X^{\text{eq}} &= \frac{kv}{(k+1)\,a} \\[6pt]
X^{*} &= \frac{v}{2a}, & \qquad \frac{U^{\text{eq}}}{U^{*}} &= \frac{4k}{(k+1)^2}
\end{aligned}
{% end %}

where:

* {% katex() %}u_i{% end %}: party {% katex() %}i{% end %}'s payoff, and {% katex() %}U{% end %} the sum of all payoffs
* {% katex() %}X^{\text{eq}}, X^{*}{% end %}: the total load at the equilibrium and the total that maximizes {% katex() %}U{% end %}

Party {% katex() %}i{% end %}'s best response solves {% katex() %}v - aX - a x_i = 0{% end %}. Summing over the {% katex() %}k{% end %} parties gives {% katex() %}X^{\text{eq}}{% end %}, and total payoff {% katex() %}U = X(v - aX){% end %} peaks at {% katex() %}X^{*}{% end %}:

{% katex(block=true) %}
U^{\text{eq}} = \frac{kv^2}{(k+1)^2 a}, \qquad U^{*} = \frac{v^2}{4a}
{% end %}

The equilibrium keeps all of the best payoff at one party, 0.56 of it at five and 0.19 at nineteen. The model predicts that pooling a component's copies helps, since it cuts the number of players from the copies to the components. The measurement of this post departs from it there: the controllers play no payoff game, their delay comes from floors and references, and pooling left it in place.

{{ layer(n=1, type="Bound", id="known-retries") }}Practice reached the product rule for retries early. Google's book on site reliability engineering warns that "a single request at the highest layer may produce a number of attempts as large as the product of the number of attempts at each layer to the lowest layer". Its example has three layers that each make four attempts, which "may create 64 attempts" on the database, and it advises "a server-wide retry budget", such as "only allow 60 retries per minute in a process"{{ cite(ref="8", title="Beyer, B. and three coeditors (eds.) (2016). Site Reliability Engineering: How Google Runs Production Systems, chapter Addressing Cascading Failures") }}.

{{ layer(n=2, type="Fit", id="known-retries-reading") }}The budget sits with one party. A server-wide budget bounds what one process sends, so the medium the processes share still receives the sum over them. The Gain Ledger keeps the product rule and moves the budget to the medium.

{{ layer(n=1, type="Bound", id="known-overload") }}Overload control for datacenter services already holds the bound at the server. Cho and five coauthors built Breakwater for microsecond-scale remote procedure calls (OSDI 2020). Its server measures its own queueing delay and issues credits, and a client sends only while it holds one. Xing and seven coauthors built Rajomon for latency-sensitive microservices (NSDI 2025). It coordinates rate limiting and load shedding across the services of a call graph. The owner's cap of this post belongs to that family. The register adds the record of which medium the cap guards and which parties it binds.

{{ layer(n=2, type="Fit", id="known-control") }}Several controllers on one process are the subject of STPA, and corrective loops that push back through shared stocks are system dynamics' policy resistance. The Vegas analysis traced persistent congestion to the two mechanisms of Proposition 7. Mimir's issue tracker holds the divided limit's partition in production. What this post adds is narrow. The controls are typed incidences in the register of [What an Arrow Carries](@/blog/2026-12-13/index.md), which the series has used throughout. The two propositions state what copies of a control do to a shared queue and to a divided limit, and the measurements put numbers on both for a backend built to a production design.

## The Opening, Replayed

{{ layer(n=2, type="Fit", id="replay") }}Put GitHub's March into the register. The cluster `mysql1` is a medium whose parties are every service that writes to it, with a capacity set by the proxy's connection limit. Three controls are parties of it. The connection limit reads the connections held and refuses new ones to all. The failover reads the primary's health and moves every connection at once. The webhook throttle reads the cluster's load and holds back one product. Each control protected the medium from one failure, and each changed what the medium did for everyone else. The total that crossed the limit at peak was visible to none of the services that produced it.

{{ layer(n=2, type="Fit", id="replay-close") }}GitHub's next steps line up with the principles. Auditing the load patterns at peak gives the medium a gauge. Moving traffic to other databases and sharding split it. The webhook throttle chose where it gives way. The review of change management during high load nests the owner's clock inside the medium's. None of these steps adds an arrow to a drawing of GitHub's services.

## The Series, Replayed

{{ layer(n=2, type="Fit", id="series-replay") }}[What an Arrow Carries](@/blog/2026-12-13/index.md) opened on a night in October 2025, when automation that maintains a DNS record for DynamoDB emptied it. Read with this post's lens, every mechanism in that account was a control. Three Enactors ran "redundantly and fully independently in three different Availability Zones" for resiliency{{ cite(ref="10", title="Amazon Web Services (2025). Summary of the Amazon DynamoDB Service Disruption in the Northern Virginia (US-EAST-1) Region") }}, which made three writers of one record. A freshness check guarded each write, and it was true when it was made and stale when the write landed. A clean-up kept the record's history bounded by deleting old plans, and it deleted the plan that had just been applied. Each was added to protect the record, each was a party of the record, and their meeting inside it was the failure. AWS's remediation disabled the automation and promised a fix to the inside of the medium and to how its writers meet there, the levers of this post. Neither adds an arrow to the drawing. When every part meets its contract, the contract stops describing the system.

## Falsification Criteria

Each criterion names an observation that would refute a claim of this post, with the prediction the post makes for it. The numbering continues from the earlier parts.

**F20 (delay grows with copies of an adaptive limit).**
- *Condition:* a service whose k proxies each run Envoy's adaptive concurrency filter with default settings in front of one shared pool of servers, offered more than the pool can serve, with k varied from 1 to 8 and nothing else changed. The pool serves fewer requests at once than eight floors add up to, {% katex() %}c < 8f{% end %}, since below {% katex() %}c/f{% end %} copies the floors fit inside the pool and the proposition's bound is the bare service time.
- *Prediction:* the median round trip at eight copies exceeds the median at one copy, and stays above {% katex() %}(1+b)D(kf){% end %} wherever a limit sits above its floor.
- *Refuted if:* the median round trip at eight copies is at or below the median at one copy, or falls below {% katex() %}(1+b)D(kf){% end %} while a limit sits above its floor.

**F21 (pooling leaves the delay in place).**
- *Condition:* the same deployment with one limit shared by the k proxies, each running the update on the pool's limit and keeping its share.
- *Prediction:* the median at four and eight copies stays above the median at one copy.
- *Refuted if:* the pooled median at four or more copies is at or below the one-copy median.

**F22 (a split divides the limit by what each side sees).**
- *Condition:* a Mimir 3.2.7 deployment with the global ingestion rate strategy, one distributor cut off from the gossip cluster while clients and ingesters can still reach it, and a tenant offering twice its rate evenly over the distributors.
- *Prediction:* during the cut, the admitted rate approaches the sum over distributors of the smaller of each one's offered rate and the limit divided by its count, above the tenant's rate.
- *Refuted if:* the admitted rate stays at the tenant's rate through the cut.

**F23 (the split outlasts the heal).**
- *Condition:* the same deployment with the rejoin interval at its default of zero, the cut lasting longer than the time to declare the cut distributor dead plus 30 seconds.
- *Prediction:* after the network heals, the cut distributor stays outside the other distributors' views, and the over-admission continues, until a restart or a rejoin.
- *Refuted if:* the distributors' views merge after the heal without a restart or a rejoin.

**F24 (nested retries multiply).**
- *Condition:* a chain of three services in which each client makes up to four attempts on failure, with no retry budget, a timeout per attempt and no deadline that cuts a request's retries short, and the last service failing each attempt independently with a probability {% katex() %}p{% end %} set by fault injection.
- *Prediction:* the last service receives {% katex() %}(1-p^{64})/(1-p){% end %} attempts per request, about 10 at {% katex() %}p{% end %} of 0.9 and 64 when every attempt fails. With a budget of a tenth at every hop it receives at most 1.331 per request at any {% katex() %}p{% end %}.
- *Refuted if:* over 10,000 requests the attempts per request differ from the formula by more than three standard errors, or exceed 1.331 with the budget.

## What This Post Did Not Claim

**Reversal condition.** The advice of this post is to enter every control in the register as a party of the media it reads and acts on, and to give each medium an owner who sees its total and can move it. It reverses for a medium with one party running one copy, where the only control belongs to that party and the total is what that party sends. There the owner and the party are the same, and the controls have no one else to meet.

### What Is Not Claimed

Adaptive concurrency limits are useful, and nothing here says to remove them. A single copy protects a server well, and the finding concerns what copies of the controller do together on a shared queue. Mimir's rate limiting is sound for the deployments it was designed for, and its documentation states the dependence on the ring. Nor is it claimed that an owner's cap is the right policy everywhere, since its setting trades delay against answered queries and the right point depends on what each costs.

The count of loops in the second fix is an upper bound, reached when every control's action reaches every other control's reading, and real media have fewer. Of the six principles' conditions, three were compared with a run, the fluid round trip of Principle 5, the retry product of Principle 7 and the declared floor of Principle 9, and the other three are design rules stated without a measurement. The readings of the book on site reliability engineering and of gRPC's retry design are this post's, and neither speaks of media.

### Where Each Claim Holds

Proposition 7 is a statement about the fluid model under its conditions. Proposition 8 covers local count rules under even load with fresh views within each side, and Proposition 9 covers independent failures at the last hop with every hop retrying only on failure, its budget's bound extending to any pattern of failures. The source reads describe Envoy's gradient controller as read on December 25, 2026, and Mimir 3.2.7. The Estimates measure the simulated backend under the settings stated with each. The fluid round trip of Principle 5 applies to a saturated queue whose bound counts queued and running requests together. The loop count assumes that every control both reads the medium's state and changes it, and the ordering of Principle 10 lasts while the sides' shares of the load stay fixed.

### What Is Left Open

How the delay floor behaves with mixed request sizes and several tenants is open, and so is whether a controller with a reference measured outside the shared queue escapes it. The choice of the floor fraction for a bounded count is left to each register's owner, with the two errors of Proposition 8 as its terms. Whether a recorded deciding loop, the Signal Arbiter's field, would have changed any incident above is open, and so is how a medium's owner should be chosen when its parties belong to different organizations.

{% cognitive_map(root="Seam-Aware Architecture") %}
{
  "groups": [
  {"theme": "Every Seam: Ends and Copies", "c": "mint", "points": [
    [1, "Seam Register", "Principle 1, List Every Seam. One entry for each shared medium, with its parties, their roles and copies, and an owner."],
    [2, "Seam Drift Check", "Principle 2, Reopen on Change. Each change lists the configurations it makes live, with a verdict on each, and waits out the lifetime of the data read next."],
    [3, "Seam Gauge", "Principle 3, Observe the Medium. A signal read from the medium's condition, with a threshold below its breaking point."],
    [4, "Seam Test Matrix", "Principle 4, Test the Coupling Paths. A whole-system test drives each of a seam's conditions past its limit."]
  ]},
  {"theme": "State Seam: A Stock That Fills", "c": "sky", "points": [
    [5, "Overflow Decision", "Principle 5, Bound Every Stock. Each stock records its capacity, what happens when it is full and who loses first."],
    [6, "Designed Weak Point", "Principle 10, Choose Where It Gives Way. The side meant to yield gets a separate capacity that fills first."]
  ]},
  {"theme": "Time-Scale Seam: Delays", "c": "peach", "points": [
    [7, "Deadline Nesting Check", "Principle 6, Nest the Clocks. Every outer deadline outlasts the work it waits for, and every controller acts more slowly than it senses."]
  ]},
  {"theme": "Signal Seam: Gains Around a Loop", "c": "rose", "points": [
    [8, "Gain Ledger", "Principle 7, Keep the Loop Gain Below One. One retry budget per medium, covering the product along a chain and the sum over its parties."],
    [9, "Signal Arbiter", "Principle 7. One loop decides for each shared signal."],
    [10, "Converter Loop Audit", "Principle 3. Every loop that crosses domains, such as latency turned into errors and errors into load, is listed with the product of its gains."]
  ]},
  {"theme": "Order Seam: Writes That Do Not Commute", "c": "mint", "points": [
    [11, "Order Rule", "Principle 8, Commute or Carry Order. Each medium records whether its writes commute, and what orders them where they do not."]
  ]},
  {"theme": "Assumption Seam: Views That Disagree", "c": "sky", "points": [
    [12, "Assumption Assertion", "Principle 9, Declare Interface Conditions. Each party publishes its view of the medium, and the views are compared at run time."]
  ]}
]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**Every Seam: Ends and Copies**

1. **Seam Register.** Principle 1, List Every Seam. One entry for each shared medium, with its parties, their roles and copies, and an owner.
2. **Seam Drift Check.** Principle 2, Reopen on Change. Each change lists the configurations it makes live, with a verdict on each, and waits out the lifetime of the data read next.
3. **Seam Gauge.** Principle 3, Observe the Medium. A signal read from the medium's condition, with a threshold below its breaking point.
4. **Seam Test Matrix.** Principle 4, Test the Coupling Paths. A whole-system test drives each of a seam's conditions past its limit.

**State Seam: A Stock That Fills**

5. **Overflow Decision.** Principle 5, Bound Every Stock. Each stock records its capacity, what happens when it is full and who loses first.
6. **Designed Weak Point.** Principle 10, Choose Where It Gives Way. The side meant to yield gets a separate capacity that fills first.

**Time-Scale Seam: Delays**

7. **Deadline Nesting Check.** Principle 6, Nest the Clocks. Every outer deadline outlasts the work it waits for, and every controller acts more slowly than it senses.

**Signal Seam: Gains Around a Loop**

8. **Gain Ledger.** Principle 7, Keep the Loop Gain Below One. One retry budget per medium, covering the product along a chain and the sum over its parties.
9. **Signal Arbiter.** Principle 7. One loop decides for each shared signal.
10. **Converter Loop Audit.** Principle 3. Every loop that crosses domains, such as latency turned into errors and errors into load, is listed with the product of its gains.

**Order Seam: Writes That Do Not Commute**

11. **Order Rule.** Principle 8, Commute or Carry Order. Each medium records whether its writes commute, and what orders them where they do not.

**Assumption Seam: Views That Disagree**

12. **Assumption Assertion.** Principle 9, Declare Interface Conditions. Each party publishes its view of the medium, and the views are compared at run time.

</details>

---

<sup>[1]</sup> GitHub blog. Ballinger, K. (2022). *An update on recent service disruptions.* 23 March 2022 (retrieved 2026-12-25). https://github.blog/news-insights/company-news/an-update-on-recent-service-disruptions/. Sections March 16 to March 23 and Next steps. Maurer, T. (2021). *Partitioning GitHub's relational databases to handle scale.* 27 September 2021, updated 2 March 2022 (retrieved 2026-12-25). https://github.blog/engineering/infrastructure/partitioning-githubs-relational-databases-scale/. Introduction.

<sup>[2]</sup> Leveson, N. G. & Thomas, J. P. (2018). *STPA Handbook.* MIT Partnership for Systems Approaches to Safety and Security. https://psas.scripts.mit.edu/home/get_file.php?name=STPA_handbook.pdf. Chapter 2.

<sup>[3]</sup> Envoy Project. *Adaptive Concurrency* filter documentation (retrieved 2026-12-25), https://www.envoyproxy.io/docs/envoy/latest/configuration/http/http_filters/adaptive_concurrency_filter, the retry budget of the circuit breaker reference (retrieved 2026-12-31), https://www.envoyproxy.io/docs/envoy/latest/api-v3/config/cluster/v3/circuit_breaker.proto, and the gradient controller it documents, read in the Envoy repository on 2026-12-25 at commit b12dbfaae98b, https://github.com/envoyproxy/envoy/tree/b12dbfaae98b.

<sup>[4]</sup> Low, S. H., Peterson, L. L. & Wang, L. (2002). *Understanding TCP Vegas: A Duality Model.* Journal of the ACM 49(2), 207 to 235. Technical report version: Princeton University TR-616-00, updated 17 November 2000, https://www.cs.princeton.edu/techreports/2000/628.pdf. Sections 4.1 to 4.3 and 5.

<sup>[5]</sup> Grafana Labs. *Grafana Mimir 3.2.7.* https://github.com/grafana/mimir/tree/mimir-3.2.7. The distributor documentation, section Distributor ring and rate limiting, and the distributor's global ingestion rate strategy as released. Issue #16254, opened 29 July 2026, https://github.com/grafana/mimir/issues/16254, and pull request #16332, merged 14 August 2026, https://github.com/grafana/mimir/pull/16332.

<sup>[6]</sup> Raghavan, B., Vishwanath, K., Ramabhadran, S., Yocum, K. & Snoeren, A. C. (2007). *Cloud Control with Distributed Rate Limiting.* Proceedings of ACM SIGCOMM 2007, 337 to 348. doi:10.1145/1282380.1282419. Section 1 (contributions) and Section 5.6.

<sup>[7]</sup> Halfin, S. & Whitt, W. (1981). *Heavy-Traffic Limits for Queues with Many Exponential Servers.* Operations Research 29(3), 567 to 588.

<sup>[8]</sup> Beyer, B., Jones, C., Petoff, J. & Murphy, N.R. (eds.) (2016). *Site Reliability Engineering: How Google Runs Production Systems.* O'Reilly Media. Chapter 22, Addressing Cascading Failures, by M. Ulrich, section Retries (retrieved 2026-12-25). https://sre.google/sre-book/addressing-cascading-failures/.

<sup>[9]</sup> gRPC (2017). *A6: gRPC Retry Design.* grpc/proposal repository. https://github.com/grpc/proposal/blob/master/A6-client-retries.md. Section Throttling Retry Attempts and Hedged RPCs.

<sup>[10]</sup> Amazon Web Services (2025). *Summary of the Amazon DynamoDB Service Disruption in the Northern Virginia (US-EAST-1) Region.* AWS Post-Event Summaries, October 2025. https://aws.amazon.com/message/101925/.
