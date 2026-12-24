+++
authors = ["Yuriy Polyulya"]
title = "Listen Less, Hear More"
description = "Every review spends one currency nobody budgets: the attention of the people in the room. A standards board's ballots show each objection taking the same small toll, and a software project's records show most failed designs closing with no decision. Judgment takes attention, and a room that listens to its first speaker stops spending it. Listen less and the review hears more: record each answer first, then settle, carry and own it, ready for Monday."
date = 2026-11-28
updated = 2026-12-22
slug = "adoption-mechanics-part4-attention-is-the-scarce-input"
draft = false

[taxonomies]
tags = ["systems-thinking", "game-theory", "ai", "decision-making"]
series = ["adoption-mechanics"]

[extra]
toc = false
series_order = 4
series_title = "Adoption Mechanics: Why Correct Designs Die, and Where Human Attention Belongs"
series_repo = "https://github.com/immediatus/experiments/tree/main/adoption-mechanics"
series_doi = "10.5281/zenodo.24702863"
repo = "https://github.com/immediatus/experiments/blob/main/adoption-mechanics/docs/part4-attention-is-the-scarce-input.md"
series_description = """<div class="series-lede">Agreement is the cheapest state any system can reach. Consensus is the most expensive way to get there.</div> A review has a human energy budget, and correct designs die where it goes. This series builds one model of a review that people and AI agents share, differing only in a few parameters, several of them measured. Every stage is simulated and checked against exact math, then measured on public AI benchmark answers, standards-board ballots and software design proposals."""
+++

The three earlier posts built one model of a review and then gave the machines a job. [Correct, and Rejected](@/blog/2026-11-14/index.md) found that a competent review can reject a correct design at stages nobody chose to fail. [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) found that agents agree for free and err together. [The Machine Speaks Last](@/blog/2026-11-26/index.md) gave AI a job and kept its verdict out of the room until people's answers were recorded, and carried the Residual Protocol as far as settling each departure.

Every step of that protocol spends one input the posts have counted without pricing: the attention of the people in the review. An owner's time goes into settling each departure and an approver's reading into carrying the verdict, and a review that runs long loses its sponsor. This post asks how much attention a review can afford, what it buys, and what happens when it runs out.

Attention has three prices, and the post takes them in turn. Time comes first, because every disagreement spends some of a review's clock. The clock comes in two kinds with different arithmetic, checked here against the public ballots of the board that reviews every Internet standard. Energy is the second price, since every pair of views a review reconciles costs a settlement, and settling against a reference instead makes the bill linear, which lets the Residual Protocol finish. The third price is judgment itself: a reviewer's precision is the attention they spend, so attention spread thin or spent listening buys less. The post then turns the protocol into a Monday morning, and closes the series with the evidence behind it and the psychology it carries.

The organizing claim is that judgment is spent: a reviewer has as much of it as the attention they give the question, and a review that spends that attention on echoes and trivia has none left for the fact that decides the design.

<div class="recap-box">
<span class="recap-label">In brief</span>
<ul>
<li><strong>The belief.</strong> More eyes catch more: a longer review, a larger panel and one more meeting make a decision safer.</li>
<li><strong>The mechanism.</strong> A review spends people's attention against a clock. Each disagreement costs a settlement, each reviewer's judgment is the attention they spend, and a review either meets a date or runs out of patience.</li>
<li><strong>The law.</strong> Against patience every disagreement keeps the same share of reviews, while a deadline with regular settlements spares the first few and then collapses (Proposition 8). Settling against a reference makes the energy linear in its opinion holders (Proposition 9). Precision is attention spent, and a room that pays for judgment, rewards each answer alone and hears each other repeats its first speaker (Proposition 10).</li>
<li><strong>The gap.</strong> Spread attention thins judgment: a reviewer right 70% of the time on the whole design is right 60% of the time on each of four pieces. With social loafing a panel has a best size, and past it more reviewers make it worse.</li>
<li><strong>The intervention.</strong> Finish the Residual Protocol: settle each departure against the design or the running system, carry the decision with its margin and dissent as recorded, give every answer a named owner, and watch the departure rate.</li>
<li><strong>The bill.</strong> On the IESG's ballots each blocking objection keeps 99.1% of drafts, and a settlement takes a median of 19 days. On a sound design in four pieces, the meeting needs 134 settlements, the unrouted protocol under four, and the protocol routed to two holders of each fact under one. Settling only its real disagreements, the meeting needs 24 and its vetoes still stop it. The protocol keeps its lead whichever clock runs.</li>
<li><strong>Where you stand.</strong> Set the budget and read your clock: count the groups whose agreement you need, and ask whether the review ends on a date or when someone stops waiting. Record each answer before anyone is heard, then watch the departure rate.</li>
</ul>
</div>

<details>
<summary>Notation used in this part</summary>

**Clocks**

- {% katex() %}K{% end %}, {% katex() %}X_i{% end %} and {% katex() %}S_K{% end %}: the disagreements one owner settles in turn, the time each takes, and their total, as in Proposition 8
- {% katex() %}m{% end %} and {% katex() %}\psi(\xi){% end %}: the mean time of one settlement, and the Laplace transform of its law, {% katex() %}\mathbb{E}[e^{-\xi X}]{% end %}
- {% katex() %}W{% end %} and {% katex() %}\bar{W}{% end %}: a review's patience, memoryless and random, and its mean
- {% katex() %}x{% end %}: a hard deadline
- {% katex() %}\Lambda{% end %}: the public belief in log-odds, in Proposition 10

**Energy**

- {% katex() %}n{% end %}, {% katex() %}s{% end %} and {% katex() %}d{% end %}: the reviewers, the chance one of them holds an opinion on a piece, and the chance a holder departs from the machines' reference, Proposition 9
- {% katex() %}P{% end %} and {% katex() %}\beta{% end %}: the number of pieces a design is reviewed in, and how fast the share of opinion holders grows with it
- {% katex() %}K{% end %}: the number of settlements a review needs

**Attention**

- {% katex() %}\tau{% end %}: the price of attention, in units of the payoff per nat learned
- {% katex() %}q{% end %} and {% katex() %}I(q) = \ln 2 - h(q){% end %}: a reviewer's precision and the nats of information it takes
- {% katex() %}J{% end %}: the number of questions one reviewer's attention is spread over, Proposition 10
- departure rate: the share of routed answers that depart from the machines' reference, the health gauge of the Residual Protocol

**The tags**

- B · Bound, F · Fit and E · Estimate: the tag on each paragraph, marking a proof or a cited fact, a judgment or approximation the text argues for, or a worked example computed from the model or measured

</details>

<details>
<summary>Results from earlier posts this part uses</summary>

- Proposition 1 of [Correct, and Rejected](@/blog/2026-11-14/index.md#prop-1): as the panel grows, the probability that a majority errs tends to {% katex() %}\Phi(\Phi^{-1}(p)/\sqrt{\rho}){% end %}.
- Proposition 2 of [Correct, and Rejected](@/blog/2026-11-14/index.md#prop-2): a long sequence ends in a wrong cascade with probability {% katex() %}(1-q)^2/(1 - 2q(1-q)){% end %}, and members who choose by logit, with any noise, correct a cascade in the end.
- The window, the law of triviality and the energy bill of [Correct, and Rejected](@/blog/2026-11-14/index.md#too-many-conversations-death-without-a-no): with {% katex() %}g{% end %} groups there are {% katex() %}g(g-1)/2{% end %} pairs to reconcile, and a piece held by {% katex() %}h{% end %} people costs {% katex() %}h(h-1)/2{% end %} settlements.
- Proposition 4 of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md#prop-4): learning from recorded reasons as causes converges to {% katex() %}\varphi\theta + (1-\varphi)b{% end %}, and no test on the records alone can tell that belief from the truth.
- Definition 5 of [The Machine Speaks Last](@/blog/2026-11-26/index.md): the Residual Protocol, budget, exhaust, route, probe, diff, carry and own.
- Proposition 3 of [Correct, and Rejected](@/blog/2026-11-14/index.md#prop-3): with Euclidean preferences, some change is preferred by every gate if and only if the status quo lies outside the convex hull of their ideal points.
- Proposition 5 of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md#prop-5): in a large unweighted panel, agents that share a blind spot shrink the gap the people can open, and under a threshold pegged to the worse world set the chance of adopting a worse design whatever the people know.
- Proposition 6 and Corollary 1 of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md#prop-6): upgrading every member improves a large panel exactly when the margin is positive, and correlation may rise only slower than a critical elasticity that shrinks as members improve.
- Definition 7 of [The Machine Speaks Last](@/blog/2026-11-26/index.md#def-7): a model uses a fact with a probability set by its position and by how much of the effective window the document fills.
- Corollary 2 of [The Machine Speaks Last](@/blog/2026-11-26/index.md#cor-2): roles of one model, heard first, err at the floor of their shared source however many there are.
- Proposition 7 of [The Machine Speaks Last](@/blog/2026-11-26/index.md#prop-7): a shared input heard first captures every member it outweighs by more than the probing weight.
- Corollary 3 of [The Machine Speaks Last](@/blog/2026-11-26/index.md#cor-3): once shared inputs heard first capture every member, neither the combining rule nor the order of speaking changes the verdict. Below capture, a blind vote ignores them and a sequence takes them as a head start.

</details>

The argument runs in prose, and each proof folds away under its statement. Every claim carries a tag: Bound for a proof or a fact read from a source, Fit for a reading, Estimate for a number from the model or a measurement. A reader short of time can take the opening, [Two Clocks](#two-clocks), [Attention Is the Scarce Input](#attention-is-the-scarce-input) and [Monday Morning: Running the Protocol](#monday-morning-running-the-protocol), under a third of the post, and then the claims listed at its end.


## The Belief: More Eyes Make a Safer Decision

{{ layer(n=2, type="Fit", id="belief-more-eyes") }}The belief behind most review processes is that scrutiny adds up. A longer review catches more, a larger panel sees more, and one more meeting makes the decision safer. When a design fails in production, the usual remedy is more review, in the form of an extra reviewer, sign-off or round. The cost of each addition is counted in hours, and hours look cheap against an outage.

{{ layer(n=2, type="Fit", id="belief-what-it-misses") }}[Correct, and Rejected](@/blog/2026-11-14/index.md), [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) and [The Machine Speaks Last](@/blog/2026-11-26/index.md) already strain the belief. Fifteen correlated reviewers carry the information of three to five, early voices settle the rest, and machines heard first capture the room. This post prices the resource every addition draws on. Attention spent on one question is unavailable for another, and a reviewer who hears a confident room stops paying for an independent judgment. A review that runs long also loses the patience that was keeping it alive.


## Two Clocks

{{ layer(n=3, type="Estimate", id="clock-recap") }}The first price is time. [Correct, and Rejected](@/blog/2026-11-14/index.md#too-many-conversations-death-without-a-no) timed a review against a quarter. With {% katex() %}g{% end %} groups consulted, one owner reconciles {% katex() %}g(g-1)/2{% end %} pairs of conclusions one at a time, each taking a week on average. Four groups then decide in time 99% of the time, five 83%, six 32% and seven under 3%, and the design is never rejected. The quarter is a deadline with a date.

{{ layer(n=2, type="Fit", id="two-clocks") }}Many reviews end another way: the sponsor moves on, the team is reassigned, or the problem changes under the design, and no date is set in advance. Model that ending as patience that can run out in any week with the same chance, whatever has happened so far, and the arithmetic changes shape.

<span id="prop-8"></span>
<details>
<summary>Proposition 8 (Two Clocks): under memoryless patience every disagreement costs the same share of reviews, and under a hard deadline the chance eventually falls faster than any fixed share per disagreement</summary>

**Proposition 8** (Two Clocks). *Let one owner settle {% katex() %}K{% end %} disagreements one at a time, in independent settlement times {% katex() %}X_1, \dots, X_K{% end %} with a common law of mean {% katex() %}m{% end %} and Laplace transform {% katex() %}\psi(\xi) = \mathbb{E}[e^{-\xi X}]{% end %}, and let {% katex() %}S_K = X_1 + \dots + X_K{% end %}.*

*(i) If the review's patience {% katex() %}W{% end %} is exponential with mean {% katex() %}\bar{W}{% end %} and independent of the settlements, the review decides in time with probability*

{% katex(block=true) %}
\Pr(S_K < W) = \psi(1/\bar{W})^{K}
{% end %}

*so each disagreement keeps the same share {% katex() %}\psi(1/\bar{W}){% end %} of the reviews, whatever the count before it. Among settlement laws of mean {% katex() %}m{% end %}, that share is at least {% katex() %}e^{-m/\bar{W}}{% end %}, with equality only when every settlement takes exactly {% katex() %}m{% end %}.*

*(ii) If instead the review has a hard deadline {% katex() %}x{% end %} and the settlements are exponential, then {% katex() %}\Pr(S_K \le x) \le \lambda^{K}/K!{% end %} with {% katex() %}\lambda = x/m{% end %}, so the chance falls faster than {% katex() %}c^{K}{% end %} for every {% katex() %}c > 0{% end %}.*

*Proof.* (i) Conditioning on the settlements, {% katex() %}\Pr(W > S_K \mid S_K) = e^{-S_K/\bar{W}}{% end %}, so {% katex() %}\Pr(S_K < W) = \mathbb{E}[e^{-S_K/\bar{W}}]{% end %}. The settlements are independent, so the expectation of the product {% katex() %}\prod_i e^{-X_i/\bar{W}}{% end %} is the product of the expectations, {% katex() %}\psi(1/\bar{W})^K{% end %}. The function {% katex() %}e^{-t}{% end %} is strictly convex, so Jensen's inequality gives {% katex() %}\mathbb{E}[e^{-X/\bar{W}}] \ge e^{-m/\bar{W}}{% end %}, with equality only for a constant {% katex() %}X{% end %}. (ii) A sum of {% katex() %}K{% end %} exponential times is at most {% katex() %}x{% end %} exactly when a Poisson stream of rate {% katex() %}1/m{% end %} has at least {% katex() %}K{% end %} arrivals by {% katex() %}x{% end %}. Their number {% katex() %}N{% end %} is Poisson with mean {% katex() %}\lambda{% end %}, and since {% katex() %}j! \ge K!\,(j-K)!{% end %},

{% katex(block=true) %}
\Pr(N \ge K) = \sum_{j \ge K} e^{-\lambda}\frac{\lambda^{j}}{j!} \le \frac{\lambda^{K}}{K!}\sum_{j \ge K} e^{-\lambda}\frac{\lambda^{j-K}}{(j-K)!} = \frac{\lambda^{K}}{K!}
{% end %}

For any {% katex() %}c > 0{% end %} the ratio {% katex() %}\lambda^{K}/(K!\,c^{K}){% end %} tends to zero. ∎

</details>

{{ layer(n=3, type="Estimate", id="patience-numbers") }}Give the patience the quarter's mean of 13 weeks and keep the week per settlement. Each pair now keeps 93% of the reviews, so four groups decide 64% of the time, five 48%, six 33% and seven 21%. Patience kills sooner and the deadline kills harder. Fewer than half of the reviews decide from five groups under patience and from six under the deadline. A settlement law spread as wide as the real board's below, rescaled to the same mean, lifts four groups only to 66%.

<div style="margin:1.5em 0;">
<canvas id="chart-clocks" role="img" aria-label="The chance a review consulting 2 to 10 groups decides in time, one owner settling each pair in a week on average. Against a hard 13-week deadline: 100%, 100%, 99%, 83%, 32%, 2%, 0%, 0%, 0%. Against patience that runs out at a random moment, 13 weeks on average: 93%, 80%, 64%, 48%, 33%, 21%, 13%, 7%, 4%." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Patience kills sooner and the deadline kills harder. Against a hard quarter, a review with four groups nearly always decides and one with seven almost never does. Patience of the same mean takes a share at every pair, so fewer than half of the reviews decide from 5 groups, against 6 under the deadline.</figcaption>
<script>
(function(){var S={"id":"chart-clocks","h":320,"ml":[40,48],"mr":[72,160],"mt":24,"mb":42,"els":[{"t":"line","pts":[[2,1.0],[3,0.9998],[4,0.9893],[5,0.8342],[6,0.3249],[7,0.025],[8,0.0002],[9,0.0],[10,0.0]],"c":"sub","w":2,"dash":true,"mk":3},{"t":"line","pts":[[2,0.9286],[3,0.8007],[4,0.641],[5,0.4766],[6,0.329],[7,0.2109],[8,0.1256],[9,0.0694],[10,0.0356]],"c":"a","w":2.5,"mk":3.5},{"t":"txt","x":10,"y":0.0356,"s":"patience, mean 13 weeks","n":"patience","al":"left","bl":"bottom","dx":8,"dy":-2,"c":"a","b":true},{"t":"txt","x":10,"y":0.0,"s":"hard 13-week deadline","n":"deadline","al":"left","bl":"top","dx":8,"dy":2,"c":"sub","b":true}],"X":{"lo":1.7,"hi":10.3,"ticks":[[2,"2"],[3,"3"],[4,"4"],[5,"5"],[6,"6"],[7,"7"],[8,"8"],[9,"9"],[10,"10"]],"title":"groups consulted, each pair to be settled","ntitle":"groups"},"Y":{"lo":0.0,"hi":1.0,"ticks":[[0,"0%"],[0.25,"25%"],[0.5,"50%"],[0.75,"75%"],[1.0,"100%"]],"title":"chance the review decides in time","ntitle":"decides"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="both-clocks") }}A company review usually runs against both clocks at once: the quarter ends, and patience can run out first. It then decides only if it beats the earlier of the two, so its chance lies below both curves. Patience also has a twin. A disagreement that ends the review with a small fixed chance, however long it takes, as a veto never lifted does, gives the same constant share per disagreement. A deadline can mimic it too. Every one of the settlements must finish, so the chance of beating a deadline {% katex() %}x{% end %} is at most {% katex() %}F(x)^K{% end %}, with {% katex() %}F{% end %} the settlement's distribution. Exponential settlements fall far below that bound, which gives the cliff of part (ii). Settlements spread much wider than an exponential stay close to it over the counts a review meets, and then a deadline also loses a nearly constant share. A constant share rules out a deadline only when settlements are about as regular as an exponential. Only the time the dead reviews took can tell patience from fatal disagreements. A week per settlement is an assumption. On the real review board of [A Real Board and Its Clock](#a-real-board-and-its-clock) a settlement takes weeks, which moves every threshold lower.

{{ layer(n=3, type="Estimate", id="bikeshed-under-patience") }}The law of triviality of [Correct, and Rejected](@/blog/2026-11-14/index.md) survives the change of clock. With patience of the quarter's mean in place of the quarter, a design reviewed whole passes 69% of the time, in two pieces 25%, and in four under 1%. The cliff comes from the opinions, whichever clock runs.

{{ layer(n=2, type="Fit", id="read-the-clock") }}To read your review's clock, count the conversations first. List the groups whose agreement the decision needs, and ask whether the review ends on a date or when someone stops waiting. Against a date, the first few groups are nearly free and the review falls off a cliff after them, so keep the count below the cliff. Against patience, every group costs a share from the first, so the cheapest group is the one never added. A board that records its objections can sometimes tell whether it runs against a date. A cliff confirms one. A fixed share lost per objection rules one out only if settlements are about as regular as an exponential, and the IESG's are not. How long the dead decisions took to settle then tells exhausted patience from objections that were never going to be lifted.


## A Real Board and Its Clock

{{ layer(n=2, type="Fit", id="why-a-real-board") }}Most design reviews leave no public record of who objected, when, or how long the objection took to settle. One body of engineering design review keeps such a record, and it can test which clock a real board runs.

{{ layer(n=1, type="Bound", id="iesg-board") }}The engineering record belongs to the Internet Engineering Steering Group (IESG), which reviews every Internet standard before it is published. Each of its Area Directors records a ballot position. A DISCUSS blocks the document until the director who holds it is satisfied, and no position rejects a document outright{{ cite(ref="1", title="IETF (2026). the IESG's ballot records in the Datatracker, its statements on DISCUSS, and the IETF's open-records policy") }}. The Datatracker of the Internet Engineering Task Force (IETF) keeps every position change with its time, and the IETF publishes such records by policy.

{{ layer(n=3, type="Estimate", id="iesg-settling") }}Between 2008 and 2024 the IESG balloted 4,276 drafts. A blocking DISCUSS took a median of 19 days to clear, half of them between 3 and 62 days, and the mean was 52. The window of [Correct, and Rejected](@/blog/2026-11-14/index.md#too-many-conversations-death-without-a-no) assumed a settlement takes a week. The board's take weeks, and they are spread far wider than the exponential the model drew: the mean is 2.7 times the median, where an exponential gives 1.44.

{{ layer(n=3, type="Estimate", id="iesg-deaths") }}Approval held at 98% with no objection and fell to 87% with seven or more. Of the 128 ballots that never led to approval, 83 ended with an objection still open, and the board has no vote against to record. The median wait for approval rose from 26 days to 253, faster than in proportion to the objections.

{{ layer(n=3, type="Estimate", id="iesg-clocks") }}The board sets no deadline, and Proposition 8 says what that predicts: no cliff, and the same share lost at every objection. Fitted to every ballot by maximum likelihood, a constant share keeps 99.1% of the ballots per objection. A hard deadline was fitted the same way, once with exponential settlements and once with the board's clearing times, where the best deadline is about 620 days. Few ballots carry many objections, so each fit was judged by redrawing the ballots from it. The table gives how often a fit as poor arises by chance, and a small chance rejects the law:

| Law fitted to the ballots | 2008 to 2024 | 2008 to 2015 | 2016 to 2024 |
| :--- | :--- | :--- | :--- |
| The same share lost per objection | 14% | 17% | 23% |
| A deadline, exponential settlements | 0.5% | 48% | 2% |
| A deadline, the board's settlement times | 51% | 69% | 43% |

The exponential deadline spares the first few objections and then collapses, and the ballots reject it except in the earlier half. Drawn with the board's settlement times, a deadline fits in every period, slightly better on likelihood than the constant share. The ballots cannot tell a deadline from patience, because their settlements are spread so wide. F23 below asks for settlements about as regular as an exponential before a deadline's better fit refutes it. On this record it is silent about the clock, while the constant share itself stands.

{{ layer(n=3, type="Estimate", id="iesg-timing") }}A constant share does not say why the ballots die. Memoryless patience produces it, and so do objections that each prove fatal with a small chance, however long they take. Only time tells the two apart: under patience, a ballot that took longer to clear its objections should die more often. Pair each ballot that died with approved ballots that carried as many objections. Under patience the dead one cleared its objections more slowly in more than half of the pairs, and under fatal objections in half. Only 53 ballots died with an objection cleared, so each share comes with a resampled interval:

| Objections on the ballot | Dead ballots | Slower than the approved | Interval |
| :--- | :--- | :--- | :--- |
| Any | 53 | 42% | 29% to 54% |
| One to three | 28 | 39% | 24% to 54% |
| Four or more | 25 | 55% | 38% to 72% |

Every interval holds one half. The test is also censored. An objection still open when its ballot died has no clearing time, so 47 more dead ballots are left out, which makes the dead look faster. Counted instead as slower than any other, they lift the share to 82%. The truth lies between the two bounds, a range that holds both one half and patience, so the timing separates neither cause from the other. The record also holds 142 objections cleared by an abstention, which lifts the block and may keep the disagreement.

{{ layer(n=3, type="Estimate", id="iesg-one-owner") }}The clearing times are consistent with one owner settling the objections. A ballot with one blocking DISCUSS clears it in a median of 7 days, with two in 13, with four in 23 and with six in 42. Each objection takes about a week for every objection the document carries, and the growth exponent is 1.01. Objections settled independently, each by a different owner, would take the same time however many there were. One owner dividing time among them makes each wait grow in proportion, as a document's authors must when every objection asks for a change to the same text. A harder document would also draw more objections and slower ones, and the record holds no measure of difficulty to separate the two.

<div style="margin:1.5em 0;">
<canvas id="chart-iesg" role="img" aria-label="IESG Approve ballots on drafts, 2008 to 2024, 4,276 ballots, by the number of directors holding a blocking DISCUSS. Share approved: 98.0% at 0, 98.3% at 1, 96.9% at 2, 96.6% at 3, 93.4% at 4, 91.2% at 5, 95.2% at 6, 87.3% at 7+. The same share kept per objection, fitted, predicts: 98.4%, 97.5%, 96.6%, 95.8%, 94.9%, 94.0%, 93.2%, 91.9%. A hard deadline with exponential settlements, fitted, predicts: 97.5%, 97.5%, 97.5%, 97.3%, 96.5%, 94.7%, 91.0%, 79.0%. Median days from ballot to approval: 26, 38, 52, 69, 90, 121, 138, 253." style="width:100%;height:360px;display:block;"></canvas>
<figcaption>Each objection costs time first and the design later. On 4,276 IESG ballots from 2008 to 2024, approval falls from 98% with no blocking DISCUSS to 87% with seven or more. The median wait for approval rises from 26 to 253 days. The same small share lost at every objection (solid), the law of memoryless patience and of objections fatal one by one, fits. A hard deadline with exponential settlements (dashed) spares the first few objections and then collapses, and the ballots reject it. Drawn with the board's wide settlement times, a deadline fits as well. The approval axis starts at 75%.</figcaption>
<script>
(function(){var S={"id":"chart-iesg","h":360,"ml":[44,52],"mr":[48,56],"mt":24,"mb":42,"els":[{"t":"line","pts":[[0,0.984],[1,0.9752],[2,0.9664],[3,0.9577],[4,0.9491],[5,0.9405],[6,0.9321],[7,0.9187]],"c":"c","w":2},{"t":"line","pts":[[0,0.9754],[1,0.9753],[2,0.9749],[3,0.9727],[4,0.9653],[5,0.9468],[6,0.9099],[7,0.7902]],"c":"sub","w":1.5,"dash":true},{"t":"line","pts":[[0,0.9718],[0,0.9874]],"c":"a","w":1.5},{"t":"pt","x":0,"y":0.9796,"r":4,"c":"a"},{"t":"line","pts":[[1,0.9757],[1,0.9909]],"c":"a","w":1.5},{"t":"pt","x":1,"y":0.9833,"r":4,"c":"a"},{"t":"line","pts":[[2,0.9569],[2,0.9813]],"c":"a","w":1.5},{"t":"pt","x":2,"y":0.9691,"r":4,"c":"a"},{"t":"line","pts":[[3,0.949],[3,0.9826]],"c":"a","w":1.5},{"t":"pt","x":3,"y":0.9658,"r":4,"c":"a"},{"t":"line","pts":[[4,0.9034],[4,0.9638]],"c":"a","w":1.5},{"t":"pt","x":4,"y":0.9336,"r":4,"c":"a"},{"t":"line","pts":[[5,0.8656],[5,0.9588]],"c":"a","w":1.5},{"t":"pt","x":5,"y":0.9122,"r":4,"c":"a"},{"t":"line","pts":[[6,0.897],[6,1.0]],"c":"a","w":1.5},{"t":"pt","x":6,"y":0.9516,"r":4,"c":"a"},{"t":"line","pts":[[7,0.7829],[7,0.9625]],"c":"a","w":1.5},{"t":"pt","x":7,"y":0.8727,"r":4,"c":"a"},{"t":"line","pts":[[0,26.0],[1,38.0],[2,52.0],[3,69.0],[4,90.0],[5,121.0],[6,138.0],[7,253.0]],"c":"b","w":2.5,"mk":3,"ax":"R"},{"t":"txt","x":-0.2,"y":0.905,"s":"dots: approved, with two standard errors","n":"dots: approved","al":"left","bl":"middle","c":"a","b":true},{"t":"txt","x":-0.2,"y":0.89,"s":"solid: the same share per objection, 99.1% kept","n":"solid: same share","al":"left","bl":"middle","c":"c","b":true},{"t":"txt","x":-0.2,"y":0.875,"s":"dashed: a deadline, exponential settlements","n":"dashed: deadline","al":"left","bl":"middle","c":"sub"},{"t":"txt","x":7,"y":253.0,"s":"days to approval","n":"days","al":"right","bl":"bottom","dx":-8,"dy":-6,"c":"b","b":true,"ax":"R"}],"X":{"lo":-0.4,"hi":7.4,"ticks":[[0,"0"],[1,"1"],[2,"2"],[3,"3"],[4,"4"],[5,"5"],[6,"6"],[7,"7+"]],"title":"directors holding a blocking DISCUSS on the ballot","ntitle":"blocking objections"},"Y":{"lo":0.75,"hi":1.0,"ticks":[[0.75,"75%"],[0.8,"80%"],[0.85,"85%"],[0.9,"90%"],[0.95,"95%"],[1.0,"100%"]],"title":"ballots approved (axis from 75%)","ntitle":"approved","col":"a"},"R":{"lo":0,"hi":300,"ticks":[[0,"0 d"],[100,"100 d"],[200,"200 d"],[300,"300 d"]],"title":"median days to approval","ntitle":"days","col":"b"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="iesg-reading") }}The record confirms the model's mechanism and corrects its constants. The board has no way to record a no, so its ballots cannot show that designs die without one, though they do show how the deaths end: most hold an open block, a conversation nobody finished. The waits grow as one owner settling the objections would make them grow, both the wait for approval and each objection's wait, though harder documents could do the same. Where no date is set, each objection costs a fixed share. That law fits memoryless patience and objections fatal one by one alike, and the timing of the deaths is too sparse to choose between them. Either way, each objection that is raised costs the design a share of its chance. The record does correct the speed: a settlement takes weeks, and its spread is far wider than the model drew.

{{ layer(n=2, type="Fit", id="iesg-limits") }}The transfer is a Fit, and the record is a calibration more than a test. It checks the shape of the law on a board known to set no date. What it measures is how long a settlement takes and what each objection costs. It cannot show whether the drafts that died were correct, and 97% of all ballots were approved. The IESG reviews protocol specifications for a standards body, and its objections double as its quality check. A ballot with many objections is often a harder document, which lengthens each settlement as well as adding to their count. Simcoe traced an earlier slowdown in IETF standards to conflict among participants as the Internet commercialized{{ cite(ref="1", title="Simcoe, T. (2012). Standard Setting Committees: Consensus Governance for Shared Technology Platforms, American Economic Review 102(1)") }}. The records stop at the ballot, and they say nothing about how good the approved designs proved.


## A Second Record: Software Design Proposals

{{ layer(n=1, type="Bound", id="rfc-process") }}The IESG reviews protocols for a standards body. A closer record of software design comes from the Rust project, which decides changes to its language, libraries and tools through public Requests for Comments{{ cite(ref="2", title="The Rust project (2026). the rust-lang/rfcs repository on GitHub and its README on the RFC process and the final comment period") }}. Each proposal is a pull request that the responsible teams review in the open. A final comment period records a decision to merge, close or postpone, and a proposal can also close with no decision at all.

{{ layer(n=3, type="Estimate", id="rfc-fates") }}From 2017 to 2024 the teams decided 663 proposals routed to at least one of them. They accepted 48%. Of the 344 that failed, 201 closed with no recorded decision, 83 were rejected after a final comment period, and 60 were postponed. Most failures, 58%, ended without a no. The share was 51% for proposals opened through 2020 and 77% for those opened since, though the later ones have had less time to reach a decision. Proposals that died stayed open a median of 127 days, and those rejected about 160.

{{ layer(n=2, type="Fit", id="rfc-reading") }}The second record agrees with the first on the main point: most designs that fail do so without anyone saying no. It does not test the clock. The record counts the teams a proposal is routed to, and acceptance does not fall with the teams: 48% with one, 49% with two and 58% with three or more, from only 88 proposals that reached two teams or more. Teams are assigned to the proposals that matter most, so the count measures importance as much as conversation. The model's quantity is the disagreements to settle, and no public field of this record holds it.

## The Cost of the Diff

{{ layer(n=2, type="Fit", id="energy-question") }}The second price is energy. A protocol that asks people to do more has to say what it costs them. [Correct, and Rejected](@/blog/2026-11-14/index.md) counted the cost of a review in settlements: one owner reconciling one pair of views, one at a time, inside a window. In the meeting, every pair of opinion holders on a piece must be reconciled, so the bill grows with the square of the holders. The protocol reconciles something else. Each person's judgment is compared with one reference, the machines' consensus, and only a departure from it needs settling, once. The computation below runs the protocol unrouted, with every opinion holder answering, so that it meets the meeting on the meeting's terms.

{{ layer(n=1, type="Bound", id="mesh-and-star") }}Distributed systems know the two shapes. Reconciling every node with every other is a mesh, and its messages grow with the square of the nodes. Reconciling each node with one leader is a star, one exchange per node, and the leader becomes the node everyone must trust.

<span id="prop-9"></span>
<details>
<summary>Proposition 9 (Mesh and Star): settling disagreements against a reference turns the review's quadratic human energy into linear</summary>

**Proposition 9** (Mesh and Star). *Let each of {% katex() %}n{% end %} members hold an opinion on a piece of a design independently with probability {% katex() %}s{% end %}, and let each holder depart from a reference independently with probability {% katex() %}d{% end %}.*

*(i) If every pair of holders settles its disagreement once, the expected number of settlements is {% katex() %}\binom{n}{2}s^2{% end %}. If each holder who departs from the reference settles once against it, the expected number is {% katex() %}nsd{% end %}. The second is smaller exactly when {% katex() %}d < (n-1)s/2{% end %}.*

*(ii) If a design reviewed in {% katex() %}P{% end %} pieces gives each member an opinion on each piece with probability {% katex() %}s = cP^{\beta} < 1{% end %}, the expected total settlements grow as {% katex() %}P^{1+2\beta}{% end %} in the mesh and as {% katex() %}P^{1+\beta}{% end %} in the star.*

*(iii) Let one owner settle the {% katex() %}K{% end %} disagreements one at a time, each taking a time of mean {% katex() %}m{% end %}, independent of each other and of {% katex() %}K{% end %}. Against a hard deadline {% katex() %}x{% end %}, the review decides in time with probability at least {% katex() %}1 - m\,\mathbb{E}[K]/x{% end %}, a bound that says something only while {% katex() %}m\,\mathbb{E}[K] < x{% end %}. Against memoryless patience of mean {% katex() %}\bar{W}{% end %}, as in Proposition 8, it decides with probability at least {% katex() %}e^{-m\,\mathbb{E}[K]/\bar{W}}{% end %}, which is never empty and, when the patience has the deadline's mean, {% katex() %}\bar{W} = x{% end %}, is the larger bound.*

*Proof.* (i) The number of holders {% katex() %}h{% end %} is binomial with parameters {% katex() %}n{% end %} and {% katex() %}s{% end %}, so {% katex() %}\mathbb{E}[h(h-1)] = n(n-1)s^2{% end %} and the mesh expects {% katex() %}\binom{n}{2}s^2{% end %} settlements. Each member is a departing holder with probability {% katex() %}sd{% end %}, independently, so the star expects {% katex() %}nsd{% end %}. Then {% katex() %}nsd < n(n-1)s^2/2{% end %} exactly when {% katex() %}d < (n-1)s/2{% end %}. (ii) Multiply each by {% katex() %}P{% end %} pieces and substitute {% katex() %}s = cP^{\beta}{% end %}: the mesh expects {% katex() %}P\binom{n}{2}c^2P^{2\beta}{% end %} and the star {% katex() %}Pncd\,P^{\beta}{% end %}. (iii) The total settling time {% katex() %}T{% end %} is a sum of {% katex() %}K{% end %} times of mean {% katex() %}m{% end %} that do not depend on {% katex() %}K{% end %}, so conditioning on {% katex() %}K{% end %} gives {% katex() %}\mathbb{E}[T] = m\,\mathbb{E}[K]{% end %}. Against the deadline, Markov's inequality gives {% katex() %}\Pr(T > x) \le m\,\mathbb{E}[K]/x{% end %}. Against patience, as in the proof of Proposition 8, the chance of deciding is {% katex() %}\mathbb{E}[e^{-T/\bar{W}}]{% end %}, at least {% katex() %}e^{-\mathbb{E}[T]/\bar{W}}{% end %} by Jensen's inequality. With {% katex() %}\bar{W} = x{% end %} and {% katex() %}y = m\,\mathbb{E}[K]/x{% end %}, it exceeds the deadline's bound because {% katex() %}e^{-y} \ge 1 - y{% end %}. ∎

</details>

{{ layer(n=1, type="Bound", id="conflicting-departures") }}The star assumes each departure is settled against the design or the running system, by a check that decides it. A departure that is a design preference can instead be contested by another holder's departure on the same piece, and then the two must be reconciled with each other. Each member departs with probability {% katex() %}sd{% end %}, independently, so reconciling every pair of departing holders costs at most {% katex() %}\binom{n}{2}s^2d^2{% end %}, the meeting's mesh shrunk by {% katex() %}d^2{% end %}. Conflicting departures bring back a small mesh, and departures a check can settle keep the star.

{{ layer(n=3, type="Estimate", id="energy-numbers") }}In the review of [Correct, and Rejected](@/blog/2026-11-14/index.md), with every constant from that post, [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) and [The Machine Speaks Last](@/blog/2026-11-26/index.md), the difference is large. Each cell gives how often a better and a worse design are adopted, then the settlements the review needs on a sound design. A flawed design costs the protocols more, because its holders dispute the flaw: in four pieces 6.5 settlements unrouted and 2.4 routed. The meeting's bill is the same for both. The meeting here is the law of triviality of [Correct, and Rejected](@/blog/2026-11-14/index.md), so its whole-design figures differ slightly from the running case's 72% and 20%.

<div class="illustrative">

| Review | Whole | Two pieces | Four pieces | Eight pieces |
| :--- | :--- | :--- | :--- | :--- |
| The meeting | 74% / 24%, 4.2 | 35% / 5%, 24 | 0% / 0%, 134 | 0% / 0%, 758 |
| The protocol, unrouted | 97% / 31%, 0.3 | 92% / 17%, 1.0 | 79% / 9%, 3.4 | 52% / 6%, 11.4 |
| The protocol, two holders of each fact | 98% / 11%, 0.2 | 96% / 11%, 0.4 | 93% / 10%, 0.8 | 86% / 9%, 1.6 |

</div>

{{ layer(n=3, type="Estimate", id="energy-split") }}Split the design and the meeting collapses: in four pieces it needs 134 settlements for a 13-week window and almost never decides. Both protocols keep deciding at a fraction of the energy, and routing keeps worse designs near one in ten at every split. The machine heard first spends nothing and adopts every design, because the flaw is a local fact no training text holds.

{{ layer(n=3, type="Estimate", id="energy-two-savings") }}The star saves in two ways, and the two need separating. One is its shape: each holder settles once, against the reference. The other is what counts as a settlement. The meeting bills every pair of holders, the triviality of [Correct, and Rejected](@/blog/2026-11-14/index.md), where everyone with an opinion discusses it with everyone. The star bills only the holders who depart, a tenth of them on a sound piece. A meeting that settled only the pairs that actually disagree, one holder accepting and one rejecting, needs 24 settlements in four pieces, against the meeting's 134. It decides in time 96% of the time and still adopts a better design only 3% of the time, because every holder's objection remains a veto. In eight pieces it needs 136 settlements and runs out of time as well. Against the unrouted protocol's 3.4 and 11.4, the shape alone still costs that meeting seven to twelve times the energy, and in four pieces it is stopped by the veto, with the clock to spare.

{{ layer(n=3, type="Estimate", id="energy-patience") }}The comparison does not depend on the clock. Run the same reviews against patience of the quarter's mean in place of the deadline. In two pieces the meeting's gap between better and worse designs falls from 30.3 points to 21.1, and the unrouted protocol's moves from 75.6 to 74.5. In four pieces the meeting's gap is under one point under either clock, and the unrouted protocol keeps 66. Patience bills the protocol a little for its small settlements, and the meeting a great deal for its many.

The figure below shows the routed protocol, the version Step 3 recommends, beside the meeting.

<div id="anim-energy-fig" style="margin:1.75em auto;max-width:720px;">
<style>
#anim-energy-fig{--en-acc:#1565c0;--en-sub:#5b6270;--en-track:#e8ebef;--en-bad:#c62828;--en-mute:#8a919c;--en-line:#e3e6eb}
#anim-energy-fig .en-grid{display:grid;grid-template-columns:auto 1fr 1fr;border-top:1px solid var(--en-line)}
#anim-energy-fig .en-grid>div{padding:9px 10px;border-bottom:1px solid var(--en-line)}
#anim-energy-fig .en-h{font-weight:600;font-size:0.9em}
#anim-energy-fig .en-h small{display:block;font-weight:400;font-size:0.82em;color:var(--en-sub)}
#anim-energy-fig .en-row{font-size:0.85em;color:var(--en-sub);white-space:nowrap}
#anim-energy-fig .en-right{font-size:1.15em;font-weight:700;font-variant-numeric:tabular-nums}
#anim-energy-fig .en-dots{display:grid;grid-template-columns:repeat(13,7px);gap:2px;margin:6px 0 4px 0}
#anim-energy-fig .en-dots i{display:block;width:7px;height:7px;border-radius:50%;background:var(--en-track)}
#anim-energy-fig .en-time{font-size:0.78em;color:var(--en-sub);font-variant-numeric:tabular-nums}
#anim-energy-fig .en-key{font-size:0.78em;color:var(--en-sub);margin:8px 0 0 0}
</style>
<div class="en-grid" id="anim-energy-grid" role="img" aria-label="How often a review adopts a better and a worse design, and how many disagreements people must settle on a sound design, as the design is split into 1, 2, 4 or 8 pieces. A 13-week quarter fits 52. The meeting: adopts 74% better, 24% worse, adopts 35% better, 5% worse, stalls: adopts nothing and stalls: adopts nothing, with 4, 24, 134 and 758 disagreements. The Residual Protocol: adopts 98% better, 11% worse, adopts 96% better, 11% worse, adopts 93% better, 10% worse and adopts 86% better, 9% worse, with at most 1.6."></div>
<p class="en-key" id="anim-energy-key"></p>
<figcaption style="font-size:0.85em;margin:10px auto 0 auto;max-width:70ch;">What the review costs (Proposition 9). Each dot is a disagreement someone must settle, and each box holds one quarter. Split a design, and the meeting must settle every pair of opinions until it overflows the quarter and stalls, adopting nothing. The Residual Protocol asks only the people who hold the facts: a dot or two, and it still tells better from worse.</figcaption>
<script>
(function(){
var S={"grid":{"window":13.0,"fits":52,"rows":[{"label":"Whole design","meeting":{"say":"adopts 74% better, 24% worse","settle":4.2},"protocol":{"say":"adopts 98% better, 11% worse","settle":0.2}},{"label":"2 pieces","meeting":{"say":"adopts 35% better, 5% worse","settle":23.76},"protocol":{"say":"adopts 96% better, 11% worse","settle":0.4}},{"label":"4 pieces","meeting":{"say":"stalls: adopts nothing","settle":134.4},"protocol":{"say":"adopts 93% better, 10% worse","settle":0.8}},{"label":"8 pieces","meeting":{"say":"stalls: adopts nothing","settle":758.1},"protocol":{"say":"adopts 86% better, 9% worse","settle":1.6}}]}};var G=S.grid;
var root=document.getElementById('anim-energy-fig');if(!root)return;
function $(id){return document.getElementById('anim-energy-'+id);}
var Pal;function pal(){var e=root,dark=false;while(e&&e.nodeType===1){var c=getComputedStyle(e).backgroundColor,m=c.match(/[0-9.]+/g);if(m&&m.length>=3&&(m.length<4||+m[3]>0.5)){dark=(0.299*m[0]+0.587*m[1]+0.114*m[2])<110;break;}e=e.parentElement;}
Pal=dark?{acc:'#8ab4f8',sub:'#a4abb6',track:'#353a42',bad:'#ef9a9a',mute:'#8a919c',line:'#353a42'}:{acc:'#1565c0',sub:'#5b6270',track:'#e8ebef',bad:'#c62828',mute:'#8a919c',line:'#e3e6eb'};
['acc','sub','track','bad','mute','line'].forEach(function(k){root.style.setProperty('--en-'+k,Pal[k]);});}
function el(tag,cls,txt){var d=document.createElement(tag);if(cls)d.className=cls;if(txt!==undefined)d.textContent=txt;return d;}
function cell(v){var d=el('div'),stalled=v.say.indexOf('stalls')===0,over=v.settle>G.fits;
var r=el('div','en-right',v.say);r.style.color=stalled?Pal.mute:Pal.acc;d.appendChild(r);
var n=v.settle,shown=Math.min(G.fits,Math.round(n)),dots=el('div','en-dots');for(var i=0;i<G.fits;i++){var x=el('i');if(i<shown)x.style.background=over?Pal.bad:Pal.acc;dots.appendChild(x);}d.appendChild(dots);
var txt=n<1?'under 1 disagreement':Math.round(n)+(Math.round(n)===1?' disagreement':' disagreements');if(over)txt+=', '+Math.round(n-G.fits)+' more than a quarter holds';
var tm=el('div','en-time',txt);if(over){tm.style.color=Pal.bad;tm.style.fontWeight='600';}d.appendChild(tm);return d;}
function draw(){pal();var g=$('grid');g.textContent='';g.appendChild(el('div'));
var h1=el('div','en-h','The meeting');h1.appendChild(el('small','','everyone settles with everyone'));g.appendChild(h1);
var h2=el('div','en-h','The Residual Protocol');h2.appendChild(el('small','','two people who hold the fact'));g.appendChild(h2);
G.rows.forEach(function(r){g.appendChild(el('div','en-row',r.label));g.appendChild(cell(r.meeting));g.appendChild(cell(r.protocol));});
$('key').textContent='Adopts: how often a better and a worse design pass. Dots are disagreements on a sound design; each box is one quarter: '+G.fits+' disagreements settled at a quarter of a week each.';}
if(window.MutationObserver){new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme']});}
draw();})();
</script>
</div>

{{ layer(n=3, type="Estimate", id="energy-joint") }}The comparison also survives every constant moving at once. Draw 2,000 reviews, each with a separately drawn share of opinion holders, rate at which opinions spread to simpler pieces, acceptance, settling time, share of holders who know the flaw, share of disputes resolved correctly and clock. The protocol needs fewer settlements in every one of them. Its gap between better and worse designs is wider in 92% of the reviews of a whole design, in all but four of the two-piece reviews, and in every review of four or eight pieces. Almost all the exceptions are whole designs, where every objection in the meeting is a veto and the meeting is the more cautious review.

{{ layer(n=2, type="Fit", id="energy-reverses-triviality") }}The protocol reverses the law of triviality of [Correct, and Rejected](@/blog/2026-11-14/index.md), and the unrouted protocol shows how. In the meeting, splitting a design is fatal, because every new opinion holder must be reconciled with every other. Against a reference, a holder who agrees costs nothing, so splitting costs only the departures. More eyes on each piece then catch the flawed one more often: adoption of the worse design falls from 31% reviewed whole to 6% in eight pieces. The cost is verification. Every disputed piece is a chance to resolve the dispute wrongly, so adoption of the better design falls as the pieces multiply, and its widest gap is at two pieces. Reviewed whole, the unrouted protocol even adopts the worse design a little more often than the meeting, whose every objection is a veto. Routed to the holders of the fact, it does not.

{{ layer(n=3, type="Estimate", id="energy-verification") }}Verification is the lever. With every dispute resolved correctly, the unrouted four-piece review adopts every better design and 1% of worse ones. With four disputes in five resolved correctly, it adopts 61% and 14%. The machines' share of the work costs no human energy at all: twenty agents held in the reference add nothing to the bill, where the same twenty voting in the meeting would multiply its settlements more than fivefold.

{{ layer(n=2, type="Fit", id="energy-leader") }}The star has the leader's weakness, and Proposition 7 names it. A reference heard first captures every member it outweighs, and then the review spends no energy because it has stopped judging. So the protocol records the people's judgments before the reference is read. It takes the star's economy without its leader.

> A room where everyone must agree with everyone pays for every handshake. A room that checks each answer against one shared answer key pays only for the answers that differ, as long as nobody reads the key before writing an answer.

## Step 6: Carry

{{ layer(n=2, type="Fit", id="carry-why") }}A decision that survives the review can still die on its way to the approvers. The hand-off result of [Correct, and Rejected](@/blog/2026-11-14/index.md) says a relay that keeps a share of a signal's amplitude keeps the square of that share of its signal-to-noise ratio. Each layer of managers is such a relay. The protocol carries the decision as recorded: the margin, the departures and how each was settled, and the dissent in its owner's words. Approvers read the record itself, with no manager retelling it.

{{ layer(n=3, type="Estimate", id="carry-numbers") }}At the corner of all six levers, carrying the verdict unweakened raises adoption of a better design. So do approvers who read a record, modeled as half the noise in their judgment. Both let slightly more of a worse design through, because a stronger signal reaches the gates in both directions. Judged at the gates' unchanged bar and at each case's best bar, as [Correct, and Rejected](@/blog/2026-11-14/index.md) judges each candor:

<div class="illustrative">

| At the corner | Better, worse adopted, unchanged bar | Widest gap, at each row's best bar |
| :--- | :--- | :--- |
| As it is | 71%, 7% | 0.69 |
| Verdict carried unweakened | 78%, 8% | 0.72 |
| Approvers read the record | 83%, 9% | 0.74 |

</div>

About half of what the unchanged bar shows is real, and the other half is the bar. Together with probes that lift each person's accuracy to 80%, the review adopts a better design 96% of the time and a worse one 3%.


## Step 7: Own

{{ layer(n=2, type="Fit", id="own-why") }}The last step ties responsibility to control. Every routed answer has a named owner, who answers for that answer and nothing else. It reverses the moral crumple zone: the person who signs is the person who decided, about the part they could see. Ownership is split three ways, with the holder answering for what they knew, the decision owner for the decision, and the approvers for their vetoes. The record keeps the three apart, so an incident that spans them does not blur back into one name.

{{ layer(n=2, type="Fit", id="record-why") }}The record keeps the loop observable. The write-back result of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) says that reasons recorded after a decision converge to a mixture of driver and story, and that nothing in the records can reveal it (Proposition 4). A review that records only its conclusion teaches the next review its stories. The protocol records the departures instead: each answer that differed from the reference, whether or not it was discussed, and what happened afterward.

{{ layer(n=2, type="Fit", id="record-gating") }}Estimation theory gives the reason to record the undiscussed departures. A filter that gates its measurements and judges itself only on the ones it accepted looks better calibrated than it is. The gate removed the evidence of its mistakes. A review that judges itself only on the departures it discussed flatters itself the same way. The outcome a quarter later, for every departure, is the outside sensor [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) said the records cannot supply.

{{ layer(n=2, type="Fit", id="own-calibration") }}Over time the record does a second job. Outcomes show whose departures turn out right on which questions, and that calibration feeds the next routing. Questions whose departures stop being right move to the machines, and questions the machines keep missing stay with people. The residual migrates as the machines learn what people taught them. Human responsibility moves with it, to the new local facts, the consequences and the values no text yet holds. The protocol is built around budgets, the order of hearing, ground truth and ownership, and no step depends on a particular model, so it survives the many replacements models will see. The residual will narrow toward novelty, values and accountability, and the same steps will still decide where people look.

{{ layer(n=2, type="Fit", id="own-manual") }}One more practice keeps the skill alive. Pilots fly some legs by hand so that the skill is there when the automation fails. A team can run some reviews with the machines off, to keep the habit of reading whole designs and to measure how often its people depart when nothing has been heard first. That rate is the baseline the health gauge is read against.


## Attention Is the Scarce Input

{{ layer(n=1, type="Bound", id="attention-theory") }}The third price is judgment itself. The Residual Protocol's first step fixes a budget of human attention, and [Correct, and Rejected](@/blog/2026-11-14/index.md), [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) and [The Machine Speaks Last](@/blog/2026-11-26/index.md) counted it in settlements. Economics has a sharper account of what attention buys. In rational inattention, a person pays for information by the amount they learn, measured in nats, and chooses how much to learn. Matějka and McKay showed that this cost alone makes choices logit, the same logistic form the noisy members of [Correct, and Rejected](@/blog/2026-11-14/index.md) follow{{ cite(ref="3", title="Rational inattention: Matějka, F. and McKay, A. (2015). Rational Inattention to Discrete Choices, American Economic Review 105(1). Dessein, W., Galeotti, A. and Santos, T. (2016). Rational Inattention and Organizational Focus, American Economic Review 106(6)") }}. The same theory says what a reviewer's precision is: the attention spent on the question.

<span id="prop-10"></span>
<details>
<summary>Proposition 10 (Attention and Precision): precision is attention spent, a reviewer stops attending once the room is as sure as that attention could make them, and thin attention buys less</summary>

**Proposition 10** (Attention and Precision). *Let a member answer a binary question with an even prior, paid 1 for a right answer, and buy information about it at a cost {% katex() %}\tau{% end %} per nat of mutual information between the truth and the answer.*

*(i) The member answers right with probability {% katex() %}q = \sigma(1/\tau){% end %} and holds {% katex() %}I(q) = \ln 2 - h(q){% end %} nats about the question.*

*(ii) Facing a public belief of log-odds {% katex() %}\Lambda{% end %} for one answer, the member buys no information and gives that answer exactly when {% katex() %}|\Lambda| \ge \ln(q/(1-q)){% end %}.*

*(iii) Precision is a strictly increasing, strictly concave function of information, with infinite slope at zero information. A fixed amount of information {% katex() %}A{% end %} spread evenly over {% katex() %}J{% end %} such questions answers each right with probability {% katex() %}q(A/J){% end %}, which falls strictly toward one half as {% katex() %}J{% end %} grows.*

*(iv) In a sequence of such members, each hearing the earlier answers and reading their exact likelihood, from an even start, the first answer moves the public log-odds to exactly {% katex() %}\ln(q/(1-q)){% end %}. Every later member then buys nothing and repeats it, so the review is right with probability {% katex() %}q{% end %} however many members it has.*

*(v) If members differ in their price of attention, a later member with {% katex() %}\tau_j < \tau_1{% end %} still attends after the first answer: its threshold {% katex() %}\ln(q_j/(1-q_j)){% end %} exceeds the public log-odds {% katex() %}\ln(q_1/(1-q_1)){% end %} the first answer leaves. An attending member's answer moves the public log-odds to {% katex() %}\pm\ln(q_j/(1-q_j)){% end %}, whatever they were, so a sequence ends at the precision of its most attentive member.*

where:

- {% katex() %}\sigma{% end %}: the logistic function, {% katex() %}1/(1+e^{-z}){% end %}
- {% katex() %}h(q){% end %}: the binary entropy in nats, {% katex() %}-q\ln q - (1-q)\ln(1-q){% end %}
- {% katex() %}\tau{% end %}: the price of attention, in units of the payoff per nat learned

*Proof.* (i) Under this cost the member answers {% katex() %}a{% end %} in state {% katex() %}\theta{% end %} with probability {% katex() %}P_0(a)e^{u(a,\theta)/\tau} / \sum_b P_0(b)e^{u(b,\theta)/\tau}{% end %}, where {% katex() %}P_0{% end %} is the answer's unconditional distribution, by the theorem of Matějka and McKay. With an even prior and symmetric payoffs, symmetry gives {% katex() %}P_0 = 1/2{% end %}, so the member is right with probability {% katex() %}e^{1/\tau}/(1 + e^{1/\tau}) = \sigma(1/\tau){% end %}. The answer is then a binary symmetric channel of the truth with accuracy {% katex() %}q{% end %}, whose mutual information with an even input is {% katex() %}\ln 2 - h(q){% end %}. (ii) The same theorem says an answer {% katex() %}b{% end %} is never given exactly when {% katex() %}\sum_\theta g(\theta)\,e^{u(b,\theta)/\tau} / \sum_a P_0(a)e^{u(a,\theta)/\tau} \le 1{% end %}, with {% katex() %}g{% end %} the prior. The problem is concave, so this condition is also sufficient. Let {% katex() %}p{% end %} be the public probability of the first answer and {% katex() %}k = 1/\tau{% end %}. At the corner where the member always gives the first answer, the condition for the second reads {% katex() %}p\,e^{-k} + (1-p)\,e^{k} \le 1{% end %}, which holds exactly when {% katex() %}p \ge e^{k}/(1+e^{k}) = q{% end %}, that is when {% katex() %}\Lambda = \ln(p/(1-p)) \ge \ln(q/(1-q)){% end %}. The other answer is symmetric. (iii) Differentiating, {% katex() %}dI/dq = \ln(q/(1-q)){% end %}, which is zero at one half and positive and increasing above it. So {% katex() %}q(I){% end %} increases strictly, with slope {% katex() %}1/\ln(q/(1-q)){% end %} that is infinite at {% katex() %}I = 0{% end %} and falls as {% katex() %}q{% end %} rises: {% katex() %}q{% end %} is strictly concave. Then {% katex() %}q(A/J){% end %} falls strictly in {% katex() %}J{% end %} and tends to {% katex() %}q(0) = 1/2{% end %}. (iv) By (i) the first member, at an even belief, answers right with probability {% katex() %}q{% end %} in either state, so the answer's likelihood ratio is {% katex() %}q/(1-q){% end %} and it moves the public log-odds by exactly {% katex() %}\ln(q/(1-q)){% end %}. By (ii) the second member then buys nothing and gives that answer whatever the truth. At the threshold itself buying nothing is the unique optimum: the objective is strictly concave in the unconditional choice probability, whose interior solution {% katex() %}(p(e^{k}+1)-1)/(e^{k}-1){% end %} reaches one exactly at {% katex() %}p = q{% end %}, so the answer carries no information and the belief does not move. The same holds for every member after, by induction. (v) By (i), {% katex() %}q_j = \sigma(1/\tau_j){% end %} rises as {% katex() %}\tau_j{% end %} falls, so {% katex() %}\tau_j < \tau_1{% end %} gives {% katex() %}\ln(q_j/(1-q_j)) > \ln(q_1/(1-q_1)){% end %}, and by (ii) member {% katex() %}j{% end %} still buys information at that public belief. At public probability {% katex() %}p{% end %}, write {% katex() %}k_j = 1/\tau_j{% end %}: the member answers the first way with unconditional probability {% katex() %}P_0 = (p(e^{k_j}+1)-1)/(e^{k_j}-1){% end %}, and in the first state with probability {% katex() %}P_0 e^{k_j}/(1 + P_0(e^{k_j}-1)){% end %}. The denominator equals {% katex() %}p(e^{k_j}+1){% end %}, so Bayes' rule gives the state's posterior after that answer as {% katex() %}p e^{k_j}/(p(e^{k_j}+1)) = q_j{% end %}, and symmetrically after the other answer. A later member attends only while its threshold exceeds the current belief, so the last to attend is the most attentive member, and the review is right with that member's precision. ∎

</details>

{{ layer(n=3, type="Estimate", id="attention-numbers") }}A reviewer right 70% of the time, the precision peer review measures, holds only 0.082 nats about the design, about an eighth of a bit. Spread the same attention over two pieces of equal difficulty and each is judged right 64% of the time, over four 60%, and over eight 57%. The law of triviality of [Correct, and Rejected](@/blog/2026-11-14/index.md) counted the conversations a split design adds. The other half of its bill is that every reviewer judges each piece worse. Pieces made simpler need less attention, which softens the loss without removing it.

<div style="margin:1.5em 0;">
<canvas id="chart-spread" role="img" aria-label="Precision on each piece when a fixed attention is spread over 1 to 16 pieces. A reviewer right 80% of the time on the whole design: 72%, 65%, 61%, 58% on 2, 4, 8 and 16 pieces. Right 70%: 64%, 60%, 57%, 55%. Right 60%: 57%, 55%, 54%, 53%." style="width:100%;height:300px;display:block;"></canvas>
<figcaption>Attention spread thin buys less judgment, and most of the loss comes early (Proposition 10 (iii)). Take a reviewer right 70% of the time on a whole design. The same attention makes them right 60% on each of four pieces and 55% on each of sixteen.</figcaption>
<script>
(function(){var S={"id":"chart-spread","h":300,"ml":[40,48],"mr":[96,170],"mt":24,"mb":42,"els":[{"t":"hline","y":0.6,"c":"grid"},{"t":"hline","y":0.7,"c":"grid"},{"t":"hline","y":0.8,"c":"grid"},{"t":"line","pts":[[1,0.8],[2,0.7159],[3,0.6773],[4,0.654],[5,0.6379],[6,0.6261],[7,0.6168],[8,0.6093],[9,0.6031],[10,0.5979],[11,0.5933],[12,0.5894],[13,0.5859],[14,0.5828],[15,0.58],[16,0.5775]],"c":"a","w":2,"mk":2.5},{"t":"txt","x":16,"y":0.5775,"s":"80% on the whole design","n":"80% whole","al":"left","bl":"middle","dx":8,"c":"a","b":false},{"t":"line","pts":[[1,0.7],[2,0.6424],[3,0.6166],[4,0.6011],[5,0.5905],[6,0.5826],[7,0.5765],[8,0.5716],[9,0.5675],[10,0.5641],[11,0.5611],[12,0.5585],[13,0.5562],[14,0.5542],[15,0.5523],[16,0.5507]],"c":"b","w":2.5,"mk":2.5},{"t":"txt","x":16,"y":0.5507,"s":"70% on the whole design","n":"70% whole","al":"left","bl":"middle","dx":8,"c":"b","b":true},{"t":"line","pts":[[1,0.6],[2,0.5708],[3,0.5579],[4,0.5501],[5,0.5448],[6,0.5409],[7,0.5379],[8,0.5355],[9,0.5334],[10,0.5317],[11,0.5302],[12,0.529],[13,0.5278],[14,0.5268],[15,0.5259],[16,0.5251]],"c":"sub","w":2,"mk":2.5},{"t":"txt","x":16,"y":0.5251,"s":"60% on the whole design","n":"60% whole","al":"left","bl":"middle","dx":8,"c":"sub","b":false}],"X":{"lo":0.5,"hi":16.5,"ticks":[[1,"1"],[2,"2"],[4,"4"],[8,"8"],[12,"12"],[16,"16"]],"title":"pieces the same attention is spread over","ntitle":"pieces"},"Y":{"lo":0.5,"hi":0.85,"ticks":[[0.5,"50%"],[0.6,"60%"],[0.7,"70%"],[0.8,"80%"]],"title":"right on each piece","ntitle":"right"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="attention-cascade") }}The second part reads the cascade of [Correct, and Rejected](@/blog/2026-11-14/index.md) as a saving of attention. The threshold is one signal's log-odds, 0.85 at a precision of 0.7. A reviewer whose judgment costs attention follows the room once it leads by one confident voice, where the classic model's member, whose signal arrives free, waits for two. Past that point, forming a separate judgment no longer pays, and following one confident colleague is the rational choice, the principle Ali proved for herding when information has a cost{{ cite(ref="3", title="Rational inattention and costly information: Ali, S.N. (2018). Herding with Costly Information, Journal of Economic Theory 175") }}. When judgment costs attention, the cascade starts one voice earlier. The proposition pays each reviewer for their own answer. A reviewer paid for the group's verdict, or credited for a flaw found, has reason to attend past that threshold. Recording each answer before anyone speaks builds that reason into the protocol. The simulations of [Correct, and Rejected](@/blog/2026-11-14/index.md), [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) and [The Machine Speaks Last](@/blog/2026-11-26/index.md) keep the classic rule, a lead of two, so where judgment costs attention they understate how early a room locks in.

{{ layer(n=3, type="Estimate", id="first-speaker") }}The fourth part concerns a room that hears earlier answers. A room of reviewers right 70% of the time, each paying for their own judgment and hearing the earlier answers, is right 70% of the time whatever its size. In 20,000 simulated rooms of thirty, the belief ended on the wrong side 29.7% of the time, and in each room exactly one member bought any information. Fifteen such reviewers answering blind, with errors correlated at 0.25, are wrong 17.9% of the time.

{{ layer(n=2, type="Fit", id="routing-breaks-the-echo") }}Part (v) is the attention reading of routing. A holder of the fact answers the question at a lower price of attention than the room, because the fact is already theirs. Heard after a first speaker, that holder still attends, where everyone else repeats. Routing each question to its holders is what keeps a room of rational listeners from echoing whoever spoke first. Recording their answers before anyone speaks spares even the holders that choice. By part (v) an attending member leaves the public belief at their precision, so a room of members with different prices of attention ends as good as its most attentive member and never pools their judgments. That an answer leaves the same posterior whatever belief it was given is the locally invariant posterior property, which Caplin, Dean and Leahy show belongs to Shannon's cost of attention{{ cite(ref="3", title="Caplin, A., Dean, M. and Leahy, J. (2022). Rationally Inattentive Behavior: Characterizing and Generalizing Shannon Entropy") }}. Under other costs the sequence need not end exactly at its most attentive member.

{{ layer(n=2, type="Fit", id="two-numbers") }}The fourth step therefore records each holder's answer before anything is heard, and the proposition also says what a reviewer is. Cascades in the laboratory break, and attention alone cannot break one: once attention stops, nothing more is learned. Real reviewers must also err in choosing, the noise of the second part of Proposition 2 of [Correct, and Rejected](@/blog/2026-11-14/index.md#prop-2). A reviewer is two numbers that do different work. The price of attention sets their precision and the point where they stop listening to themselves. The tremble in their choices lets a room that has stopped recover, slowly.

{{ layer(n=3, type="Estimate", id="attention-loafing") }}Social loafing adds the size of the room. Across 78 studies, people put in less effort working in a group than alone{{ cite(ref="4", title="Group psychology meta-analyses: Lu, Yuan and McLeod (2012) on hidden profiles, Karau and Williams (1993) on social loafing, and Frazier and four coauthors (2017) on psychological safety") }}. Let a reviewer's attention fall with the size of the room as a power of it, against a reviewer working alone at 70%. With no loafing, more reviewers always help, approaching the floor of [Correct, and Rejected](@/blog/2026-11-14/index.md). With an exponent of 0.1 the best panel has about 39 members, at 0.25 about 13, and at 0.5 a single reviewer working alone beats every panel. At 0.25, fifteen reviewers are wrong 26.0% of the time and sixty-one 27.7%. No study measures the exponent for design reviews, so the shape carries the finding: past some size, adding reviewers costs judgment.

<div style="margin:1.5em 0;">
<canvas id="chart-loafing" role="img" aria-label="The chance the majority of a panel is wrong against its size, 1 to 61 reviewers each right 70% of the time alone with errors correlated at 0.25, when each attends less in a larger room. Without loafing the error falls with every reviewer added, to 15.6% at 61. At loafing 0.1 the best size is 39 reviewers, wrong 20.7% of the time. At loafing 0.25 the best size is 13 reviewers, wrong 25.9% of the time. At loafing 0.5 the best size is 1 reviewer, wrong 30.0% of the time." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>A panel has a best size once its members slack off (Proposition 10 (iii)), and dots mark it. Without loafing the majority keeps improving, to 16% wrong at 61 reviewers. When attention falls as the panel to the power of minus 0.1, the best panel has 39 reviewers, and at 0.25 it has 13. At 0.5 one reviewer alone, wrong 30% of the time, beats every panel.</figcaption>
<script>
(function(){var S={"id":"chart-loafing","h":320,"ml":[40,48],"mr":[96,170],"mt":24,"mb":42,"els":[{"t":"hline","y":0.2,"c":"grid"},{"t":"hline","y":0.3,"c":"grid"},{"t":"line","pts":[[1,0.3],[3,0.2465],[5,0.2208],[7,0.2057],[9,0.1957],[11,0.1886],[13,0.1834],[15,0.1793],[17,0.176],[19,0.1734],[21,0.1711],[23,0.1693],[25,0.1677],[27,0.1663],[29,0.1651],[31,0.164],[33,0.1631],[35,0.1622],[37,0.1615],[39,0.1608],[41,0.1602],[43,0.1596],[45,0.1591],[47,0.1586],[49,0.1581],[51,0.1577],[53,0.1574],[55,0.157],[57,0.1567],[59,0.1564],[61,0.1561]],"c":"b","w":2},{"t":"txt","x":61,"y":0.1561,"s":"no loafing","n":"no loafing","al":"left","bl":"middle","dx":8,"c":"b","b":true},{"t":"line","pts":[[1,0.3],[3,0.2589],[5,0.2399],[7,0.2293],[9,0.2227],[11,0.2183],[13,0.2153],[15,0.2131],[17,0.2115],[19,0.2103],[21,0.2093],[23,0.2086],[25,0.2081],[27,0.2077],[29,0.2074],[31,0.2072],[33,0.2071],[35,0.207],[37,0.2069],[39,0.2069],[41,0.2069],[43,0.2069],[45,0.207],[47,0.207],[49,0.2071],[51,0.2072],[53,0.2073],[55,0.2074],[57,0.2075],[59,0.2077],[61,0.2078]],"c":"c","w":2},{"t":"pt","x":39,"y":0.2069,"r":4.5,"c":"c"},{"t":"txt","x":61,"y":0.2078,"s":"loafing 0.1","n":"loafing 0.1","al":"left","bl":"middle","dx":8,"c":"c","b":true},{"t":"line","pts":[[1,0.3],[3,0.2766],[5,0.2668],[7,0.2623],[9,0.2603],[11,0.2595],[13,0.2594],[15,0.2597],[17,0.2602],[19,0.2609],[21,0.2617],[23,0.2625],[25,0.2633],[27,0.2642],[29,0.2651],[31,0.2659],[33,0.2668],[35,0.2676],[37,0.2684],[39,0.2692],[41,0.27],[43,0.2707],[45,0.2715],[47,0.2722],[49,0.2729],[51,0.2736],[53,0.2742],[55,0.2749],[57,0.2755],[59,0.2761],[61,0.2768]],"c":"d","w":2},{"t":"pt","x":13,"y":0.2594,"r":4.5,"c":"d"},{"t":"txt","x":61,"y":0.2768,"s":"loafing 0.25","n":"loafing 0.25","al":"left","bl":"middle","dx":8,"c":"d","b":true},{"t":"line","pts":[[1,0.3],[3,0.3036],[5,0.3065],[7,0.3102],[9,0.314],[11,0.3176],[13,0.3211],[15,0.3243],[17,0.3272],[19,0.33],[21,0.3325],[23,0.3349],[25,0.3372],[27,0.3393],[29,0.3412],[31,0.3431],[33,0.3449],[35,0.3465],[37,0.3481],[39,0.3496],[41,0.351],[43,0.3524],[45,0.3537],[47,0.3549],[49,0.3561],[51,0.3573],[53,0.3584],[55,0.3595],[57,0.3605],[59,0.3615],[61,0.3624]],"c":"a","w":2},{"t":"pt","x":1,"y":0.3,"r":4.5,"c":"a"},{"t":"txt","x":61,"y":0.3624,"s":"loafing 0.5","n":"loafing 0.5","al":"left","bl":"middle","dx":8,"c":"a","b":true}],"X":{"lo":-1.0,"hi":63.0,"ticks":[[1,"1"],[15,"15"],[31,"31"],[45,"45"],[61,"61"]],"title":"reviewers on the panel","ntitle":"reviewers"},"Y":{"lo":0.1,"hi":0.4,"ticks":[[0.1,"10%"],[0.2,"20%"],[0.3,"30%"],[0.4,"40%"]],"title":"the majority is wrong","ntitle":"wrong"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="attention-focus") }}Dessein and two coauthors showed that when attention is scarce, an organization does best to coordinate a few tasks closely and leave the rest to fixed plans{{ cite(ref="3", title="Rational inattention: Matějka, F. and McKay, A. (2015). Rational Inattention to Discrete Choices, American Economic Review 105(1). Dessein, W., Galeotti, A. and Santos, T. (2016). Rational Inattention and Organizational Focus, American Economic Review 106(6)") }}. The protocol's budget is that focus, applied to one review. Routing gives each residual question the whole of a holder's attention, asked before the room is sure. The meeting spreads everyone's attention over every piece, in a room large enough to loaf in. The budget is also a theory of where judgment comes from.


## Health: The Departure Rate

{{ layer(n=2, type="Fit", id="health-why") }}A protocol that depends on independent people needs a gauge that shows when they stop being independent. The departure rate is that gauge. If holders read the machine before answering, or copy its summary into their answers, they stop departing from it. The rate falls toward zero, the capture of Proposition 7 made visible. If the rate stays high and the departures keep resolving in the machine's favor, the reference is sound and the reviewers are noisy. If they keep resolving against it, the machines are reading the design badly.

{{ layer(n=3, type="Estimate", id="health-numbers") }}In the model, a holder who answers alone departs from an accurate reference on a sound piece about one time in ten. It matches the rate at which the reviewers of [Correct, and Rejected](@/blog/2026-11-14/index.md) object to a piece with nothing wrong in it. On the piece that hides a local flaw, 46% of the opinion holders depart: the four in ten who know the fact, plus the stray objections of the rest. A room that reads the machine first departs on neither, because it has nothing left to diff. A departure rate near zero more often signals a review that has stopped measuring than an excellent reference.

{{ layer(n=2, type="Fit", id="health-control") }}Tracked across reviews, the rate behaves like a control chart. Its usual level is common-cause noise and needs no action. A sustained drop is a special cause, usually a change in the workflow that lets people see the machine first. It calls for restoring the order, answers before the reference, before anything else is tuned.

{{ layer(n=2, type="Fit", id="health-more") }}Two more gauges complete the panel. The share of departures that outcomes prove right says whether routing reaches the people who know, and a falling share calls for re-routing the questions. The size of the residual says whether the machines are learning. It should shrink slowly and never reach zero, because a residual of zero means nobody is looking. No gauge here is a target. A team rewarded for a high departure rate will manufacture departures, and one rewarded for a low residual will stop listing. Each gauge is read against outcomes: the departure rate beside the share of departures that proved right and how much each could have changed.


## Improve: The Binding Constraint

{{ layer(n=2, type="Fit", id="instrument-sequence") }}When the protocol underperforms, its repairs follow the steps. The gates come first, because nothing moves while they are closed. The machines' exhaust is next, since a residual the machines could have settled wastes the scarcest budget. Routing follows: answers from people who do not hold the fact add settlements and no evidence, and Corollary 2 and Proposition 5 say the same of voices from one source. The order of hearing comes fourth, because Corollary 3 says an input heard first takes the decision and nothing downstream recovers an answer that was never recorded alone. The diff is fifth, since Proposition 9 says a mesh of settlements stalls a split design and a star does not, and the verification of disputes, the accuracy each probe buys and the hand-off close the sequence. The model computes which of them binds.

{{ layer(n=3, type="Estimate", id="binding-computed") }}The model can compute what the framework estimates by hand. For a design in two pieces, each cell gives the points of gap between better and worse designs that one step of each lever adds.

<div class="illustrative">

| Review | Better verification | A quarter more machine checks | Settling twice as fast | One more piece |
| :--- | :--- | :--- | :--- | :--- |
| The unrouted protocol | +16 | +2 | 0 | -1 |
| The same, every dispute resolved correctly | 0 | +2 | 0 | +5 |
| The meeting | 0 | 0 | +0.7 | -26 |

</div>

{{ layer(n=3, type="Estimate", id="binding-reading") }}Verification binds the protocol, and in four pieces its step is worth 29 points. Once every dispute is resolved correctly the binding constraint moves to the number of pieces, because more eyes catch the flawed piece at linear cost. The meeting's constraint is the mesh itself, and only the change of protocol relaxes it.

{{ layer(n=2, type="Fit", id="framework-stop") }}The framework also says when to stop: when no relaxation clears the threshold that would justify its cost. Here that is when no single step adds a point of gap, or when what remains is the gates. The figure of what the review costs, above, shows for each split of the design what each kind of review spends and what it buys, so a team can see its bill before it spends anything.

## Monday Morning: Running the Protocol

{{ layer(n=2, type="Fit", id="mm-intro") }}The protocol needs five roles, five artifacts and one schedule. Everything in this section is a starting point to tune on a team's records, outside what the model computes, and the thresholds especially are first guesses.

| Role | Who | Owns |
| :--- | :--- | :--- |
| Decision owner | The design's author or technical lead | The attention budget and the decision record |
| Machine bench | Agents with access to the design, the code and the running system | Everything that can be settled from text and checks, and the list of what cannot |
| Integrator | One engineer who reads the whole design, often the decision owner | The relational questions: facts that span distant parts, which no part and no reading in parts holds |
| Residual owners | The one to three people who hold each unwritten fact | Their answers, and nothing else |
| Approvers | The existing gates | Reading the decision as carried, margin and dissent included |

{{ layer(n=2, type="Fit", id="mm-no-reviewers") }}Nobody holds the general role of reviewer. That role is the one that turns people into monitors of the machine. One person holds the whole design for the questions that span its parts, and everyone else answers only what they hold.

| Artifact | Written by | Holds |
| :--- | :--- | :--- |
| Decision brief | Decision owner | The question, the options, the attention budget and the deadline, on one page |
| Residual sheet | Machine bench, extended by residual owners | One row per unsettled question: why it is unsettled, who likely knows, what evidence would settle it, whether it could change the decision |
| Probe card | Machine bench | One per holder and question: a query, test or trace different for each holder, with no machine answer attached |
| Departure log | Decision owner | Every answer that differed from the reference, how it was settled and by what evidence |
| Decision record | Decision owner | The decision, its margin, dissent in its owners' words, the owner of each answer, and a date to check the outcome |

{{ layer(n=2, type="Fit", id="mm-schedule") }}A single decision runs in about a week. On the first day the owner writes the brief and sets the budget, and the machine bench reads, checks, amends and lists. The owner then cuts the list to the questions that could change the decision and fit the budget. Over the next two days each residual owner answers their probe cards alone, and adds any question the list missed. The diff closes matching answers without a meeting. On the fourth day one short meeting takes only the departures and their holders, each settled by running the evidence. An empty agenda means no meeting. The record goes to the approvers as written, and the outcome is checked a quarter later.

{{ layer(n=2, type="Fit", id="mm-prompts") }}Three prompts carry the machine bench. The exhaust prompt asks it to read the design in overlapping parts and say, for each claim, whether a document or a check settles it. For each one it cannot settle, it says why, who would likely know, what evidence would settle it, and whether the answer could reverse the decision. The approver prompt gives it each approver's stated priorities and asks for the smallest change every approver prefers to the current system, with its cost to the design. The probe prompt asks, for each question and each named holder, for a different, independently checkable probe that contains none of the bench's answers.

| Gauge | Starting healthy range | Alarm | Action |
| :--- | :--- | :--- | :--- |
| Attention spent against budget | At or under budget | Well over budget, repeatedly | Improve the exhaust step and leave the meeting alone |
| Departure rate | Steady, well above zero | Near zero across several decisions | Check that answers are recorded before the reference is read |
| Departures proven right | About half or more | A falling share | Re-route the questions |
| Residual size | Slowly shrinking | Zero, or growing | Zero means nobody looks, and growth means the machines are not learning |
| Outcome surprises | Rare, and traced to a question | Traced to no question | Add the missing question to the exhaust prompt |

{{ layer(n=2, type="Fit", id="mm-rollout") }}Roll it out in shadow first. Run the protocol beside the existing review on a handful of decisions and compare what each found and what each cost. Switch one kind of decision, such as migrations, once the residual sheets and probes find what the meetings found in less owner-time. Keep some reviews with the machines off, as the manual practice of Step 7.

{{ layer(n=2, type="Fit", id="mm-anti-patterns") }}Four habits undo the protocol, and each maps to a result in this series. A shared summary read before answering is the captured panel. Asking everyone to review everything is the mesh. Settling a departure by vote throws away the verification that binds. And naming an owner for an answer they never gave builds the crumple zone.


## The Evidence So Far

{{ layer(n=2, type="Fit", id="evidence-intro") }}This section and the next close the series as a whole. The series rests on one model of a review, and the model rests on measurements of four kinds. Each was made by someone else, on records kept for other reasons. This section gathers them by the stage of the review they test. It says what each confirms, what each corrects, and what no measurement has reached yet.

{{ layer(n=1, type="Bound", id="evidence-judgments") }}The people's judgments were checked against scientific peer review in [Correct, and Rejected](@/blog/2026-11-14/index.md#checking-the-model-against-real-panels). Across 48 studies, reviewers of the same proposal agreed at an intraclass correlation of 0.34, which implies a reviewer right 70% of the time on a yes-or-no call. Two NeurIPS committees reviewing the same papers disagreed on 23% of them. That gap implies a shared error inside each committee, a latent correlation between 0.23 and 0.32, against the 0.25 the running case assumed. Panels at the NIH grew more alike inside and less alike with each other as they talked, and the model reproduces that pattern without being fitted to it. In a field experiment, 47% of medical faculty revised their scores toward fabricated ones from other reviewers.

{{ layer(n=3, type="Estimate", id="evidence-judgments-verdict") }}Those measurements confirm the sensors and the vote, and correct two details. Reviewers judge worse work more sharply than better work, and they follow critical leads more readily than favorable ones. The calibrated review adopts a better design 61% of the time and a worse one 12%, more cautious than the running case. Every conclusion of [Correct, and Rejected](@/blog/2026-11-14/index.md) held at the calibrated constants.

{{ layer(n=1, type="Bound", id="evidence-clock") }}The review's clock was checked against the IESG, the board that reviews every Internet standard, in [A Real Board and Its Clock](#a-real-board-and-its-clock) above. Its public ballots from 2008 to 2024 cover 4,276 drafts. No position rejects a draft, and 83 of the 128 ballots that never led to approval ended with an objection still open. A blocking objection took a median of 19 days to clear, and the mean was 52.

{{ layer(n=3, type="Estimate", id="evidence-clock-verdict") }}The ballots show designs dying with an objection still open and no decision recorded. The board's rules allow no rejection, so the Rust record below is the test of death without a no. One objection's wait grows in proportion to the objections on the ballot, as it does when one owner settles them in turn, or when harder documents draw more objections. The records correct two things in the model, the clock and its speed. Each objection costs a constant share, about 1% of the ballots. A deadline drawn with the board's wide settlement times fits as well, so the record does not say which clock runs. The timing of the deaths is too sparse to tell patience from objections that were never lifted. If one owner is what the waits show, that owner is also an opening for the protocol. Departures settled against the running system by their named owners need not queue behind one author, a gain the energy model, which keeps one owner, does not count. A settlement takes weeks, where the model assumed a week, or a quarter of one for the pieces of a split design. Neither correction weakens the protocol. Under patience, in four pieces, the protocol keeps a gap of 66 points between better and worse designs, and the meeting under one. At a week per settlement, the meeting adopts a better design in two pieces 11% of the time, down from 35%, and the protocol still 92%.

{{ layer(n=3, type="Estimate", id="evidence-rfcs") }}A second engineering record, the Rust project's design proposals, is that test, because its process can record a no. Of 344 routed proposals that failed from 2017 to 2024, 58% closed with no recorded decision. The record does not say whether an author walked away or a review stalled. It cannot test the clock, because it does not count disagreements, and acceptance did not fall with the number of teams a proposal reached.

{{ layer(n=1, type="Bound", id="evidence-machines") }}The machines' dependence was measured on public benchmark results in [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md#correlation-measured). On MMLU, GPQA and MMLU-Pro, the odds that two models share a mistake rise with capability, to 13, 9 and 19 times the odds of independent errors. An average of the strongest fifth's votes holds about two independent opinions at most. In one study of agent debate, conformity was about 29%, and 37% of answers changed under self-reflection alone.

{{ layer(n=3, type="Estimate", id="evidence-machines-verdict") }}That confirms the shared blind spot and corrects its source. Within groups of questions of similar difficulty, most pairs of models err nearly independently. Much of their agreement in error is the same hard questions, and only the strongest models keep a residual beyond it, clearly on GPQA and MMLU-Pro. That residual is what the protocol routes to people, because the models that share it cannot see past it.

{{ layer(n=1, type="Bound", id="evidence-reading") }}The machines' reading was set from published recall curves in [The Machine Speaks Last](@/blog/2026-11-26/index.md). Models use a fact less often in the middle of a long document than near its ends, and the shape shifts as inputs approach the window. At 32,000 tokens, well inside its advertised window, even GPT-4o fell from 99.3% to 69.7% on facts that do not repeat the question's words. Definition 7 follows that shape, with its constants stated and swept.

{{ layer(n=2, type="Fit", id="evidence-net") }}No direct measurement reversed a conclusion. The one proxy that moved against the model, the count of teams a Rust proposal reached, measures importance as much as conversation, and the IESG's ballots cannot name their clock. Beyond the calibrated details, three corrected its mechanics: the form of the clock, the speed of a settlement, and the source of the machines' shared errors. What no measurement has reached is the protocol itself. No company's design reviews have been scored, and no team has run the seven steps and recorded its departure rate. The verification rate, the share of the residual and the cost of routing remain stated choices, swept in this post. The falsification criteria below say what such a record would have to show. Every number in the series, with the code and the data behind it, is archived as release adoption-mechanics-v1.1, [doi:10.5281/zenodo.24702864](https://doi.org/10.5281/zenodo.24702864), and reruns byte for byte.


## The Psychology the Model Carries

{{ layer(n=2, type="Fit", id="coverage-intro") }}A model of a review is only as good as the psychology it leaves out. This section sorts what the series carries into three groups. Some mechanisms are modeled outright, some ride on another term, and some are left out. A reader can then see where a finding would move if a left-out part mattered.

{{ layer(n=2, type="Fit", id="coverage-modelled") }}Sixteen mechanisms are modeled outright. Informational herding is the cascade of [Correct, and Rejected](@/blog/2026-11-14/index.md). It carries the measured reluctance to override one's reading and, through the noisy members, the laboratory's slow self-correction. Conformity to the room is its immediate cost, from the replicated Asch experiment. Career concerns, sunk endorsement, loss aversion and the status quo are terms of the member's payoff, each from a meta-analysis or a classic study. Correlated judgment is the shared factor, measured in people by the NeurIPS committees and in models by the benchmarks of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md). Reasons that do not track their causes are the faithfulness term, and learning from them across many reviews is the write-back run cohort by cohort, where a belief that stops adopting is never corrected. Strategic voting at unanimous gates is computed beside sincere voting, and vote trading across decisions is the package of Proposition 3 (ii). The facts only one person holds are the residual the protocol routes. Triviality, capture by an input heard first, limited attention and social loafing complete the list.

{{ layer(n=2, type="Fit", id="coverage-mapped") }}Seven more ride on another term and have no separate term. Psychological safety is the belief that one can speak up without being punished. Across 136 samples it predicts task performance and citizenship behavior{{ cite(ref="4", title="Group psychology meta-analyses: Lu, Yuan and McLeod (2012) on hidden profiles, Karau and Williams (1993) on social loafing, and Frazier and four coauthors (2017) on psychological safety") }}. Here it lives in the conformity cost and the career plane, and an anonymous channel is its lever. Pluralistic ignorance, where each member privately doubts what all appear to accept, is a cascade seen from inside, and the blind poll is its remedy. Group polarization, where discussion pushes a group further than its members began, appears only as carried conclusions moving later groups. The model does not move the members' beliefs. Over-reliance on machine advice is capture, and its opposite, discounting advice after seeing the machine err, is a probing weight against the machine. Authentic dissent beats an assigned devil's advocate in the laboratory, and the model carries the difference as a member's signal against a fixed lead whatever the merit. Hierarchy, on net, lowers team effectiveness slightly, through conflict, across 54 studies{{ cite(ref="4", title="Greer, L.L., de Jong, B.A., Schouten, M.E. and Dannals, J.E. (2018). Why and When Hierarchy Impacts Team Effectiveness: A Meta-Analytic Integration, Journal of Applied Psychology 103(6)") }}. The model carries deference as the order of speaking and the career plane, so a senior who speaks first is a champion. And a team that stays together for years talks less with outsiders and performs worse, the pattern Katz and Allen named the not-invented-here syndrome{{ cite(ref="4", title="Katz, R. and Allen, T.J. (1982). Investigating the Not Invented Here (NIH) Syndrome, R&D Management 12(1)") }}. The model carries it as a shared factor that grows with tenure, and the decorrelated panel is its lever.

{{ layer(n=2, type="Fit", id="coverage-left-out") }}Four are left out, and each would change a finding in a known direction. Coalitions, gates that form blocs and trade their vetoes as a unit, need a repeated game, and they would loosen the cliff for some designs and harden it for others. Team identity, the preference for one's team's work, is absent. It would move each gate's priorities toward its team's designs and widen the hull. A senior owner who overrides the review is absent, and would bypass every stage at once. Emotion and fatigue within a meeting are absent, and both would add noise late in long reviews.

{{ layer(n=2, type="Fit", id="coverage-net") }}Three of the four act on a stage the model already has, so they change sizes and, in two cases, the shape of the cliff. The senior override is the exception: it replaces the review as a whole, and the model says nothing about a decision taken outside it. The prescriptions rest on three things: the count of disagreements, the independence of judgments and the order of hearing. Whether a left-out mechanism could reverse one of them is open, and the falsification criteria below are built to find out.


## Where This Sits Among Known Results

{{ layer(n=1, type="Bound", id="known-budget") }}Each piece is known. Proposition 8 uses the standard device of a memoryless deadline, under which the chance of finishing first is a Laplace transform. Rational inattention comes from economics, and so does the view of attention as the input that forces an organization to focus. Social loafing, hidden profiles and psychological safety come from group psychology. The delay of standards committees was measured by Simcoe, and the IETF's records are public by policy. The counting of settlements, and the triviality it rests on, come from [Correct, and Rejected](@/blog/2026-11-14/index.md), [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) and [The Machine Speaks Last](@/blog/2026-11-26/index.md).

{{ layer(n=2, type="Fit", id="what-is-new-budget") }}This post adds three things. Proposition 8 is elementary probability, and what it adds is a test with a stated limit. A constant share kept per objection rules out a hard deadline when settlements are about as regular as an exponential. The IESG's ballots show the limit: their settlements are spread so wide that a deadline fits them as well. Telling patience from objections fatal one by one takes the timing as well. Proposition 9 counts the human energy of a review, which turns a fixed attention budget from advice into arithmetic. Proposition 10 restates rational inattention for a review's binary questions. Its second part is an instance of the principle Ali proved for herding with costly information, that a person buys information only when it can change their choice. What this post adds is the threshold in nats and the comparison with the classic cascade: a reviewer who pays for judgment stops attending one voice earlier, which makes the budget a theory of where judgment comes from. Its fourth part follows from the first two: a room whose members pay for judgment, are paid for their own answers and hear each other is only as good as its first speaker. Its fifth says who breaks the echo: a member whose attention is cheaper than the first speaker's, which is what routing to the holders of a fact supplies. One result is carried over unchanged from [The Machine Speaks Last](@/blog/2026-11-26/index.md): its plane of accuracy and correlation shows that once combining runs out, accuracy moves a review more than independence does, and that shared evidence buys less of it than evidence each holder gathers separately.


## Falsification Criteria

Each criterion names an observation that would refute this post, with the prediction the model makes for it.

**F23 (the clock: a constant share or a cliff).**
- *Condition:* decisions recorded with the disagreements each raised and whether it ended in a verdict or stalled, in an organization that sets no fixed deadline.
- *Prediction:* each added disagreement costs the same share of decisions (Proposition 8). If patience is what runs out, the decisions that stall settled their disagreements more slowly than those that decide.
- *Refuted if:* the share kept per added disagreement changes steadily with how many came before, or, with settlements about as regular as an exponential, a hard deadline fits the decisions better than a constant share. Where settlements are spread much wider, a deadline loses a nearly constant share too, and the records cannot name the clock.
- *Ground truth and null:* decision outcomes against the count of disagreements. The null is a share decided that does not depend on that count.

**F24 (attention spread thin buys less judgment).**
- *Condition:* reviewers judging pieces of designs whose later outcomes are known, each assigned one piece or several at the same total time, in rooms of different sizes.
- *Prediction:* a reviewer's accuracy on a piece falls as the same attention is spread over more pieces of comparable difficulty (Proposition 10), and beyond some size, adding reviewers lowers the accuracy of the room's majority.
- *Refuted if:* accuracy per piece does not fall with the number of pieces at equal total time, or the majority's accuracy keeps rising with the size of the room at every size tried.
- *Ground truth and null:* later outcomes for each piece. The null is accuracy that depends on neither the number of pieces judged nor the size of the room.

**F25 (the departure rate shows capture).**
- *Condition:* comparable design reviews run two ways: holders recording their answers before any AI summary, and holders recording answers after seeing one.
- *Prediction:* holders who answer first depart from the AI's answer at a steady rate well above zero, more often on pieces that later turn out to hide a local flaw. Holders who saw the AI first depart much less often, whether or not it was right.
- *Refuted if:* the departure rate does not differ between the two orders, or departures recorded first are no more frequent on flawed pieces than on sound ones.
- *Ground truth and null:* defects and incidents traced to the reviewed pieces. The null is the same departure rate under both orders.

## The Ledger of a Rejected Design

The series' ledger gains its budget rows. Each names a cost, the law it meets, the lever and the bill.

**The clock**

*Belief:* a review without a deadline can take the time it needs.

*Law:* Proposition 8: under patience every disagreement keeps the same share of reviews, while under a deadline with regular settlements the first few are nearly free and the rest collapse.

*Lever:* count the disagreements a decision needs, and cut the ones that add no fact.

*Bill:* on the IESG's ballots, each blocking objection keeps 99.1% of drafts, and a settlement takes a median of 19 days.

**Human energy**

*Belief:* more review is more safety, and the machines make review free.

*Law:* Proposition 9, settling every pair of opinion holders costs a review the square of its holders, and settling only departures from a reference costs it their number.

*Lever:* the Residual Protocol, with answers recorded before the reference is read, each question routed to the holders of its fact, and every dispute verified.

*Bill:* in four pieces, settlements counted on a sound design, 134 and almost no decision for the meeting, against 3.4 settlements, 79% of better designs and 9% of worse ones unrouted, and 0.8 settlements, 93% and 10% routed to two holders of each fact. The machine heard first spends nothing and adopts every design.

**Accuracy, once combining runs out**

*Belief:* better meeting procedure is the lever.

*Law:* carried from [The Machine Speaks Last](@/blog/2026-11-26/index.md): past the levers of [Correct, and Rejected](@/blog/2026-11-14/index.md), only each person's accuracy and the independence of their errors move the review, and accuracy moves it more. Evidence that makes people alike returns less than the same accuracy earned independently.

*Lever:* route each question to the holders of its fact, give each holder evidence of their own, and carry the decision as recorded.

*Bill:* with all six levers, 71% of better designs adopted against 7% of worse. With accuracy at 80%, it is 86% against 2%, and with the verdict carried unweakened and approvers reading the record as well, 96% against 3%.

**Attention**

*Belief:* more reviewers, more judgment.

*Law:* Proposition 10: precision is attention spent, and a room that pays for judgment, rewards each answer alone and hears each other repeats its first speaker.

*Lever:* record each answer before anyone is heard, and give each question the whole of a holder's attention.

*Bill:* a reviewer right 70% of the time on the whole design is right 60% of the time on each of four pieces, and thirty reviewers who hear each other, each paid for their own answer, are as good as one.


## The Review, Settled Within Its Budget

The review of [The Machine Speaks Last](@/blog/2026-11-26/index.md) ended with every holder's answer recorded and nothing yet settled. The budget decides the rest.

The diff closed most answers without a word. Three departed. Two were settled that week by running the probes again against the running system, and neither changed the decision. The third, the retry question, changed the design. The meeting took twenty minutes, with only the holders of those three answers in the room.

The decision went to the approvers as recorded: its margin, the three departures and how each was settled, and the remaining dissent in its owner's words. Every answer carried a name, and the record held a date a quarter out to check what happened. Across the year's reviews the departure rate stayed steadily above zero, and the residual shrank a little each quarter without reaching zero.


## What This Post Did Not Claim

**Reversal condition.** The advice of this post is to fix an attention budget, record each answer before anyone is heard, route each question to the holders of its fact, and settle only the departures. It reverses for a decision cheap enough to reverse that adopting and watching costs less than any review, and for a review run against a hard date with few groups, where the first disagreements are nearly free and a short meeting of everyone spends less than routing does.

### What Is Not Claimed

The two clocks are idealizations. A real review may run against both, against patience that wears thin with time, or against a deadline that moves. The IESG is the board of a standards body. Its objections double as its quality check, and its records stop at the ballot. A constant share lost per objection fits there, and so does a deadline drawn with the board's settlement times. The record names neither the clock nor why the ballots died.

Proposition 10 prices attention per nat of information on binary questions of equal difficulty. Questions of unequal difficulty need unequal attention, and pieces made simpler need less. The loafing exponent is swept because no study measures it for design reviews, so the finding is the shape, a best panel size.

The rate's healthy level depends on how often a team's reviewers object to sound work, which the model takes from the calibration of [Correct, and Rejected](@/blog/2026-11-14/index.md) and a real team would measure for itself. The settlement count assumes one owner reconciling disputes one at a time. A team that settles in parallel spends the same settlements in less time.

The evidence has gaps, gathered in [The Evidence So Far](#the-evidence-so-far): one real review board has tested the decision window, no company's design reviews have been measured, and no team has run the protocol. The series' experiment, linked from this post's header, holds a record format for real reviews and a scorer that computes the criteria's statistics as these posts do. Organizations do not yet measure reviews in a common way. Teams that keep such records produce the missing field data and replications, and the format is a starting point for a common measure.

Every simulated share in this post comes from 4,000 independent draws or more, most from 20,000. Its standard error is therefore under 0.8 points, and under 0.4 for most. The exact computations and the measured records carry no simulation error.

### Where Each Claim Holds

The claims of this post leave their conditions in two recurring ways, and each is listed in full in the drawer below with its assumption and failure mode.

**Reviews that run against a date.** Where a hard deadline binds, the first few disagreements are nearly free and the losses arrive at once. The constant share describes reviews that end when patience does.

**Attention that grows with the stakes.** A larger room can raise the stakes each reviewer feels, and with them the attention each gives. The best panel size then grows, and may vanish.

<details>
<summary>Every claim, with its assumption and failure mode, in the order the post derives or carries them</summary>

**Claim.** Under memoryless patience each disagreement keeps the same share of reviews, and a hard deadline eventually loses faster than any fixed share (Proposition 8). The IESG's ballots lose a constant share per objection, a deadline drawn with their settlement times fits as well, and their waits grow as one owner settling the objections would make them grow.
- *Assumption:* independent settlement times with a common law, patience independent of them and, for the ballots, a DISCUSS as one disagreement and approval before the next ballot as deciding in time.
- *Failure mode:* patience that wears thin as a review drags on, settlements that speed up or slow down with their number, or harder documents that draw both more objections and slower ones. A constant share alone cannot tell patience from objections fatal one by one.

**Claim.** Settling disagreements against the machines' reference makes a review's human energy linear in its opinion holders, where the meeting's is quadratic, and the protocol decides in time where the meeting stalls (Proposition 9). Departures that conflict as design preferences bring back a mesh shrunk by the square of the departure rate.
- *Assumption:* one owner settling disputes one at a time against a hard deadline or memoryless patience, the constants of [Correct, and Rejected](@/blog/2026-11-14/index.md), [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) and [The Machine Speaks Last](@/blog/2026-11-26/index.md), and judgments recorded before the reference is read.
- *Failure mode:* disputes resolved unreliably, which cost better designs, or a reference read first, which captures the room and stops the judging the protocol depends on.

**Claim.** Carrying the verdict as recorded, and approvers reading the record, both raise the adoption of a better design and let slightly more of a worse one through.
- *Assumption:* the hand-off and gate noise of [Correct, and Rejected](@/blog/2026-11-14/index.md), with nothing lost in relay and the noise halved.
- *Failure mode:* records the approvers do not read.

**Claim.** Under the Residual Protocol a holder who answers alone departs from a sound reference at the rate of stray objections, and more often on a piece that hides a local flaw, while a room that reads the machine first departs on nothing (Definition 5).
- *Assumption:* holders who answer before reading the machine, and the objection and catch rates of [Correct, and Rejected](@/blog/2026-11-14/index.md) and [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md).
- *Failure mode:* holders who copy the machine into their answers, which drives the rate toward zero without anyone seeing the machine first.

**Claim.** Carried from [The Machine Speaks Last](@/blog/2026-11-26/index.md), where the plane of accuracy and correlation is derived: past the six levers of [Correct, and Rejected](@/blog/2026-11-14/index.md), only each person's accuracy and the independence of their errors move the review, and accuracy moves it more. A shared briefing that raises correlation returns less than the same accuracy earned independently.
- *Assumption:* accuracy and correlation as separate settings of the one-factor model, at the corner of the levers of [Correct, and Rejected](@/blog/2026-11-14/index.md).
- *Failure mode:* evidence that raises accuracy only by aligning people, which the model would count as independent.

**Claim.** A reviewer's precision is the attention they spend, and they stop attending once the room is as sure as that attention could make them. Attention spread over more pieces, or thinned by a larger room, buys less judgment, so a panel has a best size, and a room paid for each answer alone that hears each other repeats its first speaker unless a later member's attention is cheaper (Proposition 10).
- *Assumption:* information priced per nat learned, binary questions of equal difficulty, and loafing as a power of the room's size, swept because no study measures it for design reviews.
- *Failure mode:* pieces made simpler than the whole, which need less attention, or reviewers whose attention grows with the stakes of a larger room.

**Claim.** No direct measurement behind the series reversed a conclusion. Three corrected its mechanics: the form of the clock, the speed of a settlement and the source of the machines' shared errors. Two could not test what they were checked against: the IESG's ballots cannot tell the clocks apart, and the Rust record's team counts measure importance as much as conversation.
- *Assumption:* peer review, a standards board's ballots, benchmark results and published recall curves stand in for company design reviews and the models in them.
- *Failure mode:* company reviews whose power, overrides by a senior owner or hard compliance floors differ from the analogues, or a protocol that behaves differently run whole than its parts do measured apart.

**Claim.** Sixteen psycho-social mechanisms are modeled, seven more ride on another term, and four are left out, each acting on a stage the model already has except a senior override, which replaces the review.
- *Assumption:* the mechanisms named by the meta-analyses and classic studies the series cites.
- *Failure mode:* a mechanism outside these lists that reverses the count of disagreements, the independence of judgments or the order of hearing as levers.

</details>

### Results This Series Exports

Each result below keeps its number, so it can be cited by number outside this series.

- Proposition 1: the large-panel floor of a correlated majority, {% katex() %}\Phi(\Phi^{-1}(p)/\sqrt{\rho}){% end %}.
- Proposition 2 (ii): members who choose by logit, with any noise and independent signals, correct every cascade in the end, though too slowly to matter at the size of a review and not past a shared factor.
- Proposition 3: the veto cliff, no change preferred by every gate when the status quo lies in the hull of their ideal points, with Euclidean preferences, and, for issues decided together, a package that passes every gate whenever the gates number at most twice the issues.
- Proposition 4: learning from recorded reasons as causes converges to {% katex() %}\varphi\theta + (1-\varphi)b{% end %}, and the records alone cannot reveal it. With telemetry only for adopted designs, a wrong belief sustains itself while the share of reversible pilots stays below the stories' mean over the driver, with its sign reversed.
- Proposition 5: in a large unweighted panel, agents that share a blind spot shrink the gap the people can open, under a threshold pegged to the worse world and under a midpoint threshold alike, until the informed people per agent reach the agents' lean.
- Proposition 6 and Corollary 1: the upgrade condition and the critical elasticity that shrinks as members improve.
- Definition 5: the Residual Protocol, budget, exhaust, route, probe, diff, carry and own: machines settle what can be written, and a fixed human budget goes to the questions they cannot settle, routed to the people who hold them. Its departure rate is the share of routed answers that depart from the machines' reference.
- Corollary 2: roles of one source, heard first, err at Proposition 1's floor for that source however many there are.
- Proposition 7: a shared input heard first captures a panel once its log-odds exceed one member's by more than the probing weight, and costs accuracy when it is less accurate than the panel's majority.
- Corollary 3: once shared inputs heard first capture every member, neither the combining rule nor the order of speaking changes the verdict. Below capture, a blind vote ignores them and a sequence takes them as a head start.
- Proposition 8: under memoryless patience of mean {% katex() %}\bar{W}{% end %}, each disagreement settled in turn keeps the same share {% katex() %}\psi(1/\bar{W}){% end %} of the reviews, while under a hard deadline the chance falls faster than any fixed share. On the IESG's ballots a constant share fits, and so does a deadline drawn with their wide settlement times.
- Proposition 9: settling disagreements against a reference costs the review {% katex() %}nsd{% end %} settlements per piece against the mesh's {% katex() %}\binom{n}{2}s^2{% end %}, so its human energy grows linearly in the opinion holders where the mesh's grows quadratically, and it decides in time with probability at least {% katex() %}1 - m\,\mathbb{E}[K]/x{% end %} against a deadline {% katex() %}x{% end %} and {% katex() %}e^{-m\,\mathbb{E}[K]/\bar{W}}{% end %} against patience of mean {% katex() %}\bar{W}{% end %}.
- Proposition 10: a reviewer's precision is the attention spent, {% katex() %}q = \sigma(1/\tau){% end %} with {% katex() %}\ln 2 - h(q){% end %} nats learned. Attending stops once the room's log-odds reach {% katex() %}\ln(q/(1-q)){% end %}, attention spread thin buys less on each question, and a room whose members pay for judgment, are paid for each answer alone and hear each other repeats its first speaker, unless a later member's attention is cheaper than the first speaker's.
- A proposal, untested as a whole: the Residual Protocol's routing, open list and probes, stated as predictions F20 to F22 and F25, with the clock's prediction F23 and the attention budget's F24.
- Definitions 2 and 3: adoption as a spatial test times the chance that relayed evidence clears the bar, and a review's operating point.
- Definitions 6, 7 and 8: the instrument's source, positional recall, and the agreement and difference mediators.

{% cognitive_map(root="Listen Less, Hear More") %}
{
"groups": [
  {"theme": "The Clock", "c": "mint", "points": [
    [1, "Two Clocks", "Proposition 8: against patience every disagreement keeps the same share of reviews, while against a hard deadline the first few are nearly free and the rest collapse faster than any fixed share."],
    [2, "A Real Board's Clock", "On 4,276 IESG ballots each blocking objection keeps 99.1% of drafts, a deadline with the board's settlement times fits as well, the waits grow as one owner settling them would make them grow, and a settlement takes a median of 19 days."],
    [3, "A Second Record", "Of 344 Rust design proposals that failed from 2017 to 2024, 58% closed with no recorded decision. Acceptance did not fall with the teams a proposal reached, which counts importance as much as conversation."]
  ]},
  {"theme": "Diff and Carry", "c": "sky", "points": [
    [4, "The Energy Budget", "Proposition 9: settling against the machines' reference makes the review's human energy linear in its opinion holders, where settling every pair makes it quadratic. In four pieces the meeting needs forty times the settlements and almost never decides, and a meeting that settles only its real disagreements is still stopped by its vetoes."],
    [5, "Carry the Record", "At the gates' unchanged bar, a verdict carried unweakened lifts adoption of a better design from 71% to 78%, and approvers reading the record to 83%. With probes that lift accuracy to 80%, the review reaches 96% against 3%."]
  ]},
  {"theme": "Own and Improve", "c": "peach", "points": [
    [6, "Owners, Not Crumple Zones", "Each answer has a named owner who answers for it alone. Outcomes recorded for every departure feed the next routing, and the residual migrates as the machines learn."],
    [7, "The Departure Rate", "A holder who answers alone departs from a sound reference about one time in ten, and on a piece that hides a local flaw nearly half do. A room that reads the machine first departs on nothing, so a rate near zero means the review has stopped measuring."],
    [8, "Gates, Then the Steps", "Repairs follow the steps: the gates, the exhaust, the routing, the order of hearing, the diff, then verification, which binds at the series' operating point, then the accuracy each probe buys and the hand-off."],
    [9, "The Evidence So Far", "No direct measurement reversed a conclusion: peer review calibrates the judgments, the IESG's ballots show a constant share lost per objection, waits that grow as one owner would make them grow and weeks per settlement, the Rust record shows most failed designs closing with no decision, and benchmarks show models sharing hard questions. The ballots cannot name their clock, and the protocol itself is still unmeasured."],
    [10, "Attention Is the Scarce Input", "Proposition 10: precision is attention spent, about an eighth of a bit for a reviewer right 70% of the time. Attending stops once the room is as sure as that attention could make one, so a room paid for each answer alone that hears each other repeats its first speaker unless a later member's attention is cheaper, the attention reading of routing. With social loafing a panel has a best size."],
    [11, "The Psychology Carried", "Sixteen psycho-social mechanisms are modeled, seven ride on another term, and four are left out, each acting on an existing stage except a senior override that replaces the review."]
  ]}
]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**The Clock**

1. Proposition 8: against patience every disagreement keeps the same share of reviews, while against a hard deadline the first few are nearly free and the rest collapse faster than any fixed share.
2. On 4,276 IESG ballots each blocking objection keeps 99.1% of drafts, a deadline with the board's settlement times fits as well, the waits grow as one owner settling them would make them grow, and a settlement takes a median of 19 days.
3. Of 344 Rust design proposals that failed from 2017 to 2024, 58% closed with no recorded decision. Acceptance did not fall with the teams a proposal reached, which counts importance as much as conversation.

**Diff and Carry**

4. Proposition 9: settling against the machines' reference makes the review's human energy linear in its opinion holders, where settling every pair makes it quadratic. In four pieces the meeting needs forty times the settlements and almost never decides, and a meeting that settles only its real disagreements is still stopped by its vetoes.
5. At the gates' unchanged bar, a verdict carried unweakened lifts adoption of a better design from 71% to 78%, and approvers reading the record to 83%. With probes that lift accuracy to 80%, the review reaches 96% against 3%.

**Own and Improve**

6. Each answer has a named owner who answers for it alone. Outcomes recorded for every departure feed the next routing, and the residual migrates as the machines learn.
7. A holder who answers alone departs from a sound reference about one time in ten, and on a piece that hides a local flaw nearly half do. A room that reads the machine first departs on nothing, so a rate near zero means the review has stopped measuring.
8. Repairs follow the steps: the gates, the exhaust, the routing, the order of hearing, the diff, then verification, which binds at the series' operating point, then the accuracy each probe buys and the hand-off.
9. No direct measurement reversed a conclusion: peer review calibrates the judgments, the IESG's ballots show a constant share lost per objection, waits that grow as one owner would make them grow and weeks per settlement, the Rust record shows most failed designs closing with no decision, and benchmarks show models sharing hard questions. The ballots cannot name their clock, and the protocol itself is still unmeasured.
10. Proposition 10: precision is attention spent, about an eighth of a bit for a reviewer right 70% of the time. Attending stops once the room is as sure as that attention could make one, so a room paid for each answer alone that hears each other repeats its first speaker unless a later member's attention is cheaper, the attention reading of routing. With social loafing a panel has a best size.
11. Sixteen psycho-social mechanisms are modeled, seven ride on another term, and four are left out, each acting on an existing stage except a senior override that replaces the review.

</details>

Echoes are free, which is why a room fills with them. Listen less to hear more: record each answer before anyone is heard, count the conversations before you hold them, and the attention a review spends becomes the judgment it gets.

---

<sup>[1]</sup> The IETF's review records: the IESG's ballot positions in the IETF Datatracker (datatracker.ietf.org/api/v1, resources doc/ballotdocevent, doc/ballotpositiondocevent and doc/docevent, retrieved November 2026), the IESG's statements *Handling Ballot Positions* (2022) and *DISCUSS Criteria in IESG Review* (2014), and the IETF's *Open Records* page and the IETF/IRTF/IAB *Privacy Statement*, which make such records public. With Simcoe, T. (2012). *Standard Setting Committees: Consensus Governance for Shared Technology Platforms.* American Economic Review 102(1), 305-336. doi:10.1257/aer.102.1.305.

<sup>[2]</sup> The Rust project's design records: the rust-lang/rfcs repository on GitHub (github.com/rust-lang/rfcs, with pull requests, labels and dates through the GitHub REST API, retrieved November 2026) and its README, which describes the RFC process and the final comment period.

<sup>[3]</sup> Rational inattention and costly information: Matějka, F. and McKay, A. (2015). *Rational Inattention to Discrete Choices: A New Foundation for the Multinomial Logit Model.* American Economic Review 105(1), 272-298. doi:10.1257/aer.20130047. Dessein, W., Galeotti, A. and Santos, T. (2016). *Rational Inattention and Organizational Focus.* American Economic Review 106(6), 1522-1536. doi:10.1257/aer.20140741. Ali, S.N. (2018). *Herding with Costly Information.* Journal of Economic Theory 175, 713-729. doi:10.1016/j.jet.2018.02.009. Caplin, A., Dean, M. and Leahy, J. (2022). *Rationally Inattentive Behavior: Characterizing and Generalizing Shannon Entropy.* Journal of Political Economy 130(6), 1676-1715. doi:10.1086/719276.

<sup>[4]</sup> Group psychology: Lu, L., Yuan, Y.C. and McLeod, P.L. (2012). *Twenty-Five Years of Hidden Profiles in Group Decision Making: A Meta-Analysis.* Personality and Social Psychology Review 16(1), 54-75. Karau, S.J. and Williams, K.D. (1993). *Social Loafing: A Meta-Analytic Review and Theoretical Integration.* Journal of Personality and Social Psychology 65(4), 681-706. Frazier, M.L., Fainshmidt, S., Klinger, R.L., Pezeshkan, A. and Vracheva, V. (2017). *Psychological Safety: A Meta-Analytic Review and Extension.* Personnel Psychology 70(1), 113-165. Greer, L.L., de Jong, B.A., Schouten, M.E. and Dannals, J.E. (2018). *Why and When Hierarchy Impacts Team Effectiveness: A Meta-Analytic Integration.* Journal of Applied Psychology 103(6), 591-613. Katz, R. and Allen, T.J. (1982). *Investigating the Not Invented Here (NIH) Syndrome: A Look at the Performance, Tenure, and Communication Patterns of 50 R&D Project Groups.* R&D Management 12(1), 7-20.
