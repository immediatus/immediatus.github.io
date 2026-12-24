+++
authors = ["Yuriy Polyulya"]
title = "The Newsvendor Problem Under a Heavy Tail"
description = "Operations courses teach the newsvendor problem in the first weeks: one formula says how much to stock, and it works. Feed it a long tail and the formula still works, while the habit of fitting a polite curve to a short sample gets expensive. After working out the cost of that mistake, the analysis reaches a workload where even the right number fails, because tasks hide their cost and cannot be stopped or moved. No scheduler saves it, however clever."
date = 2026-08-02
updated = 2026-12-22
slug = "no-safe-number-part1-blood-oath"
draft = false

[taxonomies]
tags = ["distributed-systems", "queueing-theory", "capacity-planning", "optimization"]
series = ["no-safe-number"]

[extra]
toc = false
series_order = 1
series_title = "Asymptotically Ruined: Capacity Planning Beyond the Light-Tailed Assumption"
series_description = """<div class="series-lede">The paradox this series follows: the simplest answer capacity planning offers, one safe number computed from a fitted demand distribution, is the answer heavy-tailed demand breaks.</div>Capacity planning under heavy-tailed demand differs in structure from planning under light-tailed demand, and this series proves exactly where that difference breaks a standard capacity number. It then builds what survives it, and asks what that machinery itself costs to run before recommending any of it."""
+++

## The Provisioning Problem

A number nobody has tested and a number that is actually safe look identical until the day demand tests them.

Every system that commits to a capacity figure before it knows real demand eventually meets the demand that tests it, because that is what committing in advance means.

**Case Study: A Pool Sized by What Usually Happens.** Picture a model-serving node with thirty-two concurrent generation slots. GPU memory fixes that number: every request in flight needs its own slice of VRAM for its KV cache, and the card has only so much of it. Most traffic is cheap: a classification, a short rewrite, a few hundred tokens, done in under a second. About one call in two thousand is different. It is an open-ended reasoning trace with no natural stopping point, and it looks like the cheap case until it either finishes fast or keeps going. Thirty-two slots handle the ordinary traffic with room to spare, and have for months. Every load test that mattered passed, because every load test ran the traffic that was easy to generate: the ordinary case, repeated.

That is the trap a long tail sets. The rare event's absence from the sample so far shows only that it has not happened *yet*. When it lands, the overrun scales with whatever "ordinary" already was and runs far past it. A process whose typical call finishes in milliseconds can have a tail that runs minutes, and a batch system whose typical job takes hours can have one that runs days. The units change and the shape stays: very rare, and very long relative to its median.

On some unremarkable day, three or four reasoning traces land close together. Slots are not preempted mid-generation. Evicting one means discarding its KV cache, and resuming later costs exactly what starting over costs, so nothing pauses the long ones to let the short ones through. Occupancy drifts upward. A short completion cycles through its slot in under a second while a long reasoning trace holds its slot for minutes, so the pool skews further toward slow traffic than the arriving mix would suggest. Every other node is running the same traffic mix through its own full pool, so there's nowhere to send the overflow. The short, cheap, everyday calls (the actual bulk of the traffic) start queuing behind generations that are each, individually, doing exactly what they were asked to do.

No request was malformed and no bug shipped. The pool filled correctly, one legitimate admission at a time, until nothing else could get in. Call it **provisioning by precedent**: trusting a number because it has always worked. That track record stops being informative the day the traffic finally tests the assumption underneath it.

Provisioning by precedent is what happens when nobody runs the actual computation. That computation has a name and a complete textbook answer, the **newsvendor problem** {{ cite(ref="1", title="Arrow, K.J., Harris, T. & Marschak, J. (1951). Optimal Inventory Policy") }}. It is more than seventy years old, closed-form, and taught in the first weeks of any operations course. Given a demand distribution {% katex() %}F{% end %}, choose a capacity {% katex() %}Q{% end %} that balances two costs: underage {% katex() %}C_u{% end %} (provisioning too little) against overage {% katex() %}C_o{% end %} (provisioning too much). The optimal {% katex() %}Q^*{% end %} is a single closed-form quantile:

{% katex(block=true) %}
Q^* = F^{-1}\!\left(\frac{C_u}{C_u + C_o}\right)
{% end %}

where:

* {% katex() %}Q^*{% end %}: the optimal capacity to provision
* {% katex() %}F{% end %}: the true demand distribution, with inverse (quantile function) {% katex() %}F^{-1}{% end %}
* {% katex() %}C_u{% end %}: the underage cost of one unit of unmet demand
* {% katex() %}C_o{% end %}: the overage cost of one unit of unused capacity

The folklore version stops there: compute {% katex() %}Q^*{% end %}, deploy it, remeasure occasionally. That version fails for a specific and checkable class of demand, and the 32-slot pool above shows what the failure looks like when it arrives. Proposition 0, below, locates where the stability the folklore version leans on stops holding.

<details class="proof">
<summary>Mathematical proof: how the fractile formula actually falls out</summary>

Arrow, Harris & Marschak's derivation is a single first-order condition, short enough to check by hand. Expected total cost at capacity {% katex() %}Q{% end %} is {% katex() %}C_u \cdot E[(D-Q)^+] + C_o \cdot E[(Q-D)^+]{% end %}, where {% katex() %}D{% end %} is the random demand. Differentiate with respect to {% katex() %}Q{% end %} and set the result to zero:

{% katex(block=true) %}
-C_u \cdot (1 - F(Q)) + C_o \cdot F(Q) = 0 \;\Longrightarrow\; F(Q) \cdot (C_u + C_o) = C_u \;\Longrightarrow\; F(Q^*) = \frac{C_u}{C_u + C_o}
{% end %}

Inverting {% katex() %}F{% end %} gives the formula above. The whole result rests on one property. The second derivative of expected cost is {% katex() %}(C_u+C_o) \cdot f(Q) \geq 0{% end %} wherever a density {% katex() %}f{% end %} exists, so expected cost is convex and the first-order condition characterizes an actual minimum. Convexity does not even need a density, because both {% katex() %}(D-Q)^+{% end %} and {% katex() %}(Q-D)^+{% end %} are convex in {% katex() %}Q{% end %} for every realization of demand. The result therefore holds for light- and heavy-tailed demand alike, as long as demand has a finite mean.

</details>

**The formula itself never assumed light tails.** What breaks under heavy tails, per Proposition 0, is the habit of plugging in an {% katex() %}F{% end %} estimated from a finite sample as if it were the true one.

<span id="def-0"></span>

<details>
<summary>Definition 0 (The Provisioning Achievable Region): every capacity choice is a point in a two-cost tradeoff space, and only one point is optimal for a given cost ratio</summary>

**Definition 0** (Provisioning Achievable Region). Given a true demand distribution {% katex() %}F{% end %}, every choice of capacity {% katex() %}Q{% end %} maps to a point {% katex() %}(E[\text{underage} \mid Q, F],\ E[\text{overage} \mid Q, F]){% end %}: the expected units of demand left unserved and the expected units of capacity left idle at that {% katex() %}Q{% end %}. Varying {% katex() %}Q{% end %} traces a Pareto frontier: lowering {% katex() %}Q{% end %} decreases expected overage and increases expected underage, and no choice of {% katex() %}Q{% end %} improves one without worsening the other. Given a fixed cost ratio {% katex() %}C_u/C_o{% end %}, exactly one point on that frontier minimizes the weighted objective {% katex() %}C_u \cdot E[\text{underage}] + C_o \cdot E[\text{overage}]{% end %}. That point is {% katex() %}Q^*{% end %}, the critical fractile.

</details>

> The newsvendor formula computes one point on this object. A whole curve of feasible tradeoffs runs between under-provisioning and over-provisioning, and {% katex() %}Q^*{% end %} is the point on that curve that matches how much you care about each kind of failure, expressed as a ratio.

<div style="margin:1.5em 0;">
<canvas id="graph-achievable-region" aria-label="A curve in a plane with expected cost of provisioning too little on the horizontal axis and expected cost of provisioning too much on the vertical axis. Every point on the curve is reachable by some choice of capacity. Q-star is marked where the curve's tradeoff rate matches a four-to-one cost ratio. A second point further down the same curve is marked to show it is equally reachable, on the same frontier, but costs more overall at that same ratio: the wrong point on the curve, not an unreachable one." style="width:100%; aspect-ratio:700/400; border:1px solid #e0e0e0; border-radius:4px; background:#fff; display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('graph-achievable-region');
if(!cv)return;
var ctx=cv.getContext('2d');
var W,H;
var SCALE=20;
var CU=4,CO=1;
function underage(Q){return SCALE*Math.exp(-Q/SCALE);}
function overage(Q){return Q-SCALE+SCALE*Math.exp(-Q/SCALE);}
function weighted(Q){return CU*underage(Q)+CO*overage(Q);}
function setup(){var r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;ctx.scale(d,d);W=r.width;H=r.height;}
function draw(){
ctx.clearRect(0,0,W,H);
var fg='#333',grid='#eee',sub='#777';
var PL=58,PR=24,PT=40,PB=48,AW=W-PL-PR,AH=H-PT-PB;
var XMAX=21,YMAX=35;
function SX(u){return PL+(u/XMAX)*AW;}
function SY(o){return PT+AH-(Math.min(o,YMAX)/YMAX)*AH;}
ctx.fillStyle=fg;ctx.font='bold 13px sans-serif';ctx.textAlign='center';
ctx.fillText('Every Point on This Curve Is Reachable. Only One Is Worth It.',W/2,18);
var i,x,y;
for(i=0;i<=XMAX;i+=5){x=SX(i);ctx.strokeStyle=grid;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,PT);ctx.lineTo(x,PT+AH);ctx.stroke();ctx.fillStyle=sub;ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText(i,x,PT+AH+14);}
for(i=0;i<=YMAX;i+=5){y=SY(i);ctx.strokeStyle=grid;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(PL,y);ctx.lineTo(PL+AW,y);ctx.stroke();ctx.fillStyle=sub;ctx.font='10px sans-serif';ctx.textAlign='right';ctx.fillText(i,PL-6,y+3);}
ctx.strokeStyle=sub;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(PL,PT+AH);ctx.lineTo(PL+AW,PT+AH);ctx.moveTo(PL,PT);ctx.lineTo(PL,PT+AH);ctx.stroke();
ctx.fillStyle=sub;ctx.font='11px sans-serif';ctx.textAlign='center';
ctx.fillText('cost of provisioning too little (underage)',PL+AW/2,PT+AH+32);
ctx.save();ctx.translate(16,PT+AH/2);ctx.rotate(-Math.PI/2);ctx.fillText('cost of provisioning too much (overage)',0,0);ctx.restore();
ctx.strokeStyle='#2980b9';ctx.lineWidth=2;ctx.beginPath();
var Q,first=true;
for(Q=0;Q<=120;Q+=1){var u=underage(Q),o=overage(Q);if(o>YMAX)break;var px=SX(u),py=SY(o);if(first){ctx.moveTo(px,py);first=false;}else{ctx.lineTo(px,py);}}
ctx.stroke();
var ratio=CU/(CU+CO);
var Qstar=-SCALE*Math.log(1-ratio);
var uStar=underage(Qstar),oStar=overage(Qstar);
var Qdom=Qstar-20,uDom=underage(Qdom),oDom=overage(Qdom);
function point(u,o,color,r){var px=SX(u),py=SY(o);ctx.fillStyle=color;ctx.beginPath();ctx.arc(px,py,r,0,6.2832);ctx.fill();return [px,py];}
var pDom=point(uDom,oDom,'#c0392b',5);
ctx.fillStyle='#c0392b';ctx.font='bold 11px sans-serif';ctx.textAlign='left';
ctx.fillText('reachable, but worse here',pDom[0]+8,pDom[1]-6);
ctx.fillStyle='#c0392b';ctx.font='10px sans-serif';
ctx.fillText('total cost 46.6 at this ratio',pDom[0]+8,pDom[1]+10);
var pStar=point(uStar,oStar,'#27ae60',6);
ctx.fillStyle='#27ae60';ctx.font='bold 11px sans-serif';ctx.textAlign='left';
ctx.fillText('Q*: optimal for a 4:1 ratio',pStar[0]+8,pStar[1]-6);
ctx.fillStyle='#27ae60';ctx.font='10px sans-serif';
ctx.fillText('total cost 32.2 at this ratio',pStar[0]+8,pStar[1]+10);
}
if('IntersectionObserver' in window){
new IntersectionObserver(function(es,ob){if(es[0].isIntersecting){ob.disconnect();setup();draw();}},{threshold:0.2}).observe(cv);
}else{setup();draw();}
window.addEventListener('resize',function(){setup();draw();});
})();
</script>
<figcaption>The blue curve is every capacity choice's cost, traced as {% katex() %}Q{% end %} sweeps from 0 to large: each point is a reachable {% katex() %}(\text{underage cost}, \text{overage cost}){% end %} pair. For an underage-to-overage cost ratio of 4:1, {% katex() %}Q^*{% end %} (green) is the one point on the curve where its local tradeoff rate matches that ratio, giving the lowest weighted total cost: 32.2. A point further down the same curve (red) is equally reachable and costs 46.6 at the same ratio: the wrong point on the curve for what you care about.</figcaption>
</div>

The chart above uses a single exponential demand to show what an achievable region *is* and what it means to sit at the wrong point on it. Definition 0 holds for any {% katex() %}F{% end %}, so a clean illustrative distribution is enough there. What follows is a sharper exercise, a comparison between two distributions, built to make Proposition 0's claim checkable.

> **Trace example A. The capacity number.** This example runs on illustrative units ({% katex() %}x_m=5{% end %}), deliberately apart from the case study's seconds. It exists to make Proposition 0's dominance claim checkable in isolation, before Trace Example B (below) applies the same machinery to the case study's real numbers.

**Proposition 0's claim, made concrete.** Let the true demand be Pareto-distributed: {% katex() %}F(x) = 1-(x_m/x)^\alpha{% end %} for {% katex() %}x \geq x_m{% end %}, with {% katex() %}x_m=5{% end %} and {% katex() %}\alpha=2.2{% end %}. That is a real and unexotic heavy tail with finite mean {% katex() %}E[D] = \alpha x_m/(\alpha-1) = 9.17{% end %}. An operator who has only ever seen the ordinary case fits a light-tailed exponential model, using the *correct* mean. That is the most generous version of the mistake, since even a perfectly estimated mean leaves the shape wrong. Set the underage-to-overage cost ratio at 999:1, {% katex() %}r = C_u/(C_u+C_o) = 0.999{% end %}. The case study's outage had the same asymmetry, because a sedimented pool refusing every admission costs far more than one idle slot ever would. The correctly specified Pareto model gives {% katex() %}Q^*_{\text{true}} = x_m(1-r)^{-1/\alpha}{% end %} = **115.5**. The exponential model, with the same mean and the same ratio, gives only {% katex() %}Q_{\text{wrong}} = -E[D]\ln(1-r){% end %} = **63.3**, a 45% capacity shortfall from the shape mistake alone. Now evaluate {% katex() %}Q_{\text{wrong}}{% end %} against the *true* Pareto cost function, using the Pareto mean-residual-life identity {% katex() %}E[(D-Q)^+] = x_m^\alpha Q^{1-\alpha}/(\alpha-1){% end %} for the underage term. Its weighted cost comes out **24.5%** higher than what {% katex() %}Q^*_{\text{true}}{% end %} achieves. {% katex() %}Q_{\text{wrong}}{% end %} is the exact optimum for the exponential world it was computed against. On the frontier of the real one it is still a reachable point, and the wrong one for this ratio. The 24.5% is the cost of sitting there in place of {% katex() %}Q^*_{\text{true}}{% end %}. That is Proposition 0's claim, checked with numbers.

<div class="illustrative">

| Quantity | Value | What it means |
| :--- | :--- | :--- |
| {% katex() %}E[D]{% end %} | 9.17 | the true mean, used identically by both models |
| {% katex() %}Q^*_{\text{true}}{% end %} | 115.5 | optimal capacity under the correctly-specified Pareto |
| {% katex() %}Q_{\text{wrong}}{% end %} | 63.3 | optimal capacity under the misspecified exponential, same mean |
| Capacity shortfall | 45% | how much smaller the wrong answer is |
| Weighted-cost overpayment | 24.5% | the actual cost of the shape mistake, evaluated against the true cost function |

</div>

*The computed cost of fitting an exponential to Pareto-distributed demand: a 45% capacity shortfall and a 24.5% weighted-cost overpayment against the true optimum.*

Light-tailed workloads are often far from exponential. The exponential is chosen here because it is the maximum-entropy distribution on {% katex() %}[0,\infty){% end %} given only a known mean. It is the least structure anyone can assume beyond "I know the average." An operator who measures the mean correctly and adds no further assumption lands on exactly this distribution, knowingly or not. That is why the *correct* mean above makes this the most generous version of the mistake. The estimation was careful, and the most information-conservative distribution consistent with the measurement is still the wrong one whenever what was measured is a mean and nothing about the shape.

Scheduling has its own version of the same problem, one layer down: which arriving *units of work* to admit into a shared, finite pool. Each unit's true cost, how long it will actually run, stays unknown until it finishes or reveals itself in flight. Where the newsvendor problem asks "how much capacity," this version asks "admit or hold," repeatedly, under the same underage and overage cost structure. It inherits every fragility Proposition 0 describes for the parent problem, plus a second one: **a capacity number can be recomputed after a bad day. A concurrency pool cannot un-admit a task already running inside it.**

<span id="prop-0"></span>

<details>
<summary>Proposition 0 (Fragility of Misspecified Capacity Targets): a correct answer exists under heavy tails, and the habitual light-tailed fit computes a different one</summary>

**Proposition 0** (Fragility of Misspecified Capacity Targets). Das, Dhara & Natarajan {{ cite(ref="2", title="Das, B., Dhara, A. & Natarajan, K. (2021). On the Heavy-Tail Behavior of the Distributionally Robust Newsvendor") }} study the distributionally robust newsvendor. Its order quantity minimizes the worst-case expected cost over every demand distribution that shares a known mean and a known higher moment of order {% katex() %}\alpha > 1{% end %}. They prove that this robust quantity is also the classical optimal quantity for a regularly varying demand distribution, a power-law tail with index {% katex() %}\alpha{% end %}. A correct answer exists under heavy tails, and the fractile concept survives. Their numerical experiments show where the fragility lives. When a light-tailed demand (exponential or lognormal) is contaminated with a small heavy-tailed component, at high service levels, the robust quantity outperforms the quantity optimized for the light-tailed model alone. Computing the robust alternative requires moment information tied to the tail, the index itself included, and that is the information a finite history estimates least reliably.

</details>

> Given the *true* demand distribution, the fractile formula's closed form is exactly correct, whatever the shape of demand. What breaks is an ordinary, easy-to-miss habit: fitting a light-tailed family to historical data because it is the default, without checking whether the tail was estimated or merely assumed. That habit costs nothing when the assumption happens to be right. When it is wrong, the worked example above puts a number on the damage, a checkable overpayment where the folklore would only say "instability."

*How the robust order quantity is built.* The method defines an ambiguity set: every distribution consistent with a small amount of known information, the mean and one higher moment tied to tail weight. It then solves for the order quantity that minimizes the *worst-case* expected cost over that entire set, a minimax problem in place of a point estimate. The worst case itself is a discrete distribution with a few support points, which is why the model is sometimes criticized as conservative. The paper's result concerns the quantity the model prescribes. That quantity coincides with the classical fractile of a regularly varying, heavy-tailed distribution with the same tail index. A quantity built to survive the worst case in the ambiguity set is therefore heavy-tail optimal as well, with no separate robustness property bolted on.

That is a narrower, more defensible claim than "fractiles are unstable under heavy tails," and Definition 0 makes it precise. A capacity computed under a misspecified light-tailed {% katex() %}F'{% end %} fails to minimize {% katex() %}C_u \cdot E[\text{underage} \mid F] + C_o \cdot E[\text{overage} \mid F]{% end %}, the operator's actual weighted objective evaluated against the true distribution {% katex() %}F{% end %}. It fails even though it is the exact optimum for the distribution it was computed against. It still lies on the true frontier, because every {% katex() %}Q{% end %} does, but at the point that matches a preference weighting nobody actually holds. The habitual solution, a fractile fit to recent observed demand under a light-tailed assumption nobody examined, is a light-tailed guess wearing the robust answer's clothing. The two look the same until the tail event the guess was never built for.

**Back to the pool from the opening.** Its 32 generation slots are exactly {% katex() %}Q{% end %}: a capacity number, computed once, from a demand distribution nobody re-examined for tail weight. The generation-length cost that produced the pileup is heavy-tailed, dominated by rare, long reasoning traces, while the pool was sized against the sub-second completions. {% katex() %}Q{% end %} was computed correctly against the distribution its owners believed in the day it was set. The pool filling until nothing else could get in is the misspecification Proposition 0 describes, played out on a real pool. A capacity number fit without the tail, failing in the expensive direction.

## Where the Scheduling Version Gets Strictly Harder

The capacity version can always be fixed after the fact: remeasure {% katex() %}F{% end %}, recompute {% katex() %}Q^*{% end %}, redeploy. The scheduling version cannot. Once a long generation is admitted into a slot, nothing in the story so far takes that slot back. Recomputing {% katex() %}Q{% end %} more carefully, or picking a better fractile, does not touch that, because the binding constraint has moved from the capacity number to a structurally different one sitting downstream of it. This is the {% term(url="@/blog/2025-12-27/index.md#the-constraint-sequence-framework", def="A candidate constraint cannot be resolved by re-optimizing at the level of abstraction that revealed it. The dependency graph determines which constraint must be secured before the next one becomes binding") %}Constraint Sequence Framework{% end %}'s core invariant: you cannot solve a downstream constraint by working harder on the upstream one that exposed it. Whether that downstream constraint is fixable at all, and what secures it if a better {% katex() %}Q^*{% end %} cannot, is the question the rest of this post answers formally.

> A capacity number lives at the level of "how many," and every failure at that level has the same fix: measure again, recompute, redeploy. A running task lives at a different level entirely ("which one, right now, holding what"), and no amount of skill at the first level reaches the second. An operator who responds to a sedimented pool by tuning {% katex() %}Q^*{% end %} again, more carefully this time, has the math right and the layer wrong, the way re-tuning a thermostat does nothing for a stuck valve.

<span id="def-1"></span>

<details>
<summary>Definition 1 (The Blood Oath Constraint): a workload that denies visibility, denies preemption, and denies horizontal escape simultaneously</summary>

**Definition 1** (Blood Oath Constraint). A workload exhibits the Blood Oath Constraint when three properties hold simultaneously:

1. **Ingress blindness.** Task cost (its true execution duration) is unknown at admission and remains formally unknown until the task completes. What is available in flight is a probabilistic signal. Task duration is modeled as Pareto-shaped, one genuinely heavy-tailed population (Model Scope, below, checks the single-population assumption), so a task's expected remaining duration grows the longer it has already run. That decreasing-hazard-rate property is real for this specific shape, and many heavy-tailed distributions lack it. Harchol-Balter & Downey {{ cite(ref="3", title="Harchol-Balter, M. & Downey, A. (1997). Exploiting Process Lifetime Distributions for Dynamic Load Balancing") }} established it for UNIX processes, whose measured lifetimes they found to be Pareto-shaped. Elapsed runtime alone predicts remaining runtime well enough to schedule on, without ever needing a job's true size in advance. Elapsed time is therefore an increasingly reliable, never certain, heavy-task signal. It is a physical quantity a system can act on directly, unlike the true cost itself, which stays unknown until completion. (Acting on it means adjusting the task's resource-accounting class for the system's capacity math and leaving the task itself alone, as Property 2 already requires.)
2. **Execution immortality.** Once admitted, a task cannot be preempted, yielded, or retried. It runs to completion or the node dies with it.
3. **Locality lock.** The workload requires shared-memory cache locality, which forecloses the standard escape hatch of horizontal sharding: you cannot route the problem away from a single node's boundary. In the case study's terms: a generation's KV cache lives in the accelerator's high-bandwidth memory, built incrementally, one token at a time, as the reasoning trace grows. Moving it means moving the entire accumulated cache across a network link that is, categorically, slower than the memory bus that built it. That's true for standard networking. It stays true in kind even as RDMA and CXL memory-pooling fabrics narrow the bandwidth gap inside a tightly coupled rack, because moving accumulated state across any inter-device link costs strictly more than never having moved it at all. That relocation cost grows with the same elapsed time that made the task worth relocating in the first place. Horizontal sharding is the standard answer to "one node is out of room" because most workloads carry no state worth the move. A stateless request retried against a different replica costs nothing beyond the retry itself. A Blood Oath task inverts that economics by construction. The longer it runs, the more expensive relocating it becomes, at exactly the moment its duration would make relocation most tempting. This describes a real, non-empty category of systems, genuinely locked to a single node's memory bus with no swap or checkpoint infrastructure behind it. It's the category this series is built around, and many LLM-serving deployments fall outside it. Real serving engines increasingly ship infrastructure specifically to make mid-generation relocation survivable, swapping paged KV-cache blocks to host memory or recomputing them on resumption {{ cite(ref="4", title="Kwon, W., Li, Z., Zhuang, S., Sheng, Y., Zheng, L., Yu, C.H., Gonzalez, J.E., Zhang, H. & Stoica, I. (2023). Efficient Memory Management for Large Language Model Serving with PagedAttention") }}. The cost is real, non-trivial and finite, far below the effectively infinite one property 3 describes. A workload running on that kind of infrastructure falls outside Blood Oath, and the two should not be computed with the same formula. Relocation that costs real money is a different economic object from relocation that's ruled out by construction.

Any one of these alone is a familiar, solvable scheduling problem. Together, they remove every lever a scheduler normally has. Admission control on cost is out, because the cost stays unknown until completion. A bad admission cannot be corrected after the fact, since nothing can be evicted. And the data doesn't move, so the risk cannot be spread across more machines. *"Immortal task" is this post's term for property 2, a name the scheduling literature does not use. The formal name for the underlying model is non-clairvoyant, non-preemptive scheduling, addressed directly below.*

A natural follow-up: if locality lock somehow didn't hold (if the KV cache could move for free) would spreading the same traffic across more nodes fix the sedimentation problem? No, and the arithmetic shows why. The heavy-occupancy fraction, {% katex() %}p/(1-p) \cdot (W_h/W_l){% end %} normalized to a share, has no arrival-rate term in it at all. Here {% katex() %}p{% end %} is the fraction of arrivals that are heavy and {% katex() %}W_h, W_l{% end %} their respective mean holding times, and it is the same Little's-Law occupancy ratio this post computes with real numbers later on. Double the number of nodes while splitting the identical traffic mix proportionally across them, and every node still faces the same {% katex() %}p{% end %}, the same {% katex() %}W_h{% end %}, the same {% katex() %}W_l{% end %}. That's the same expected occupancy fraction, independently, on every single node. Horizontal scaling multiplies the number of pools sedimenting to roughly 23% heavy occupancy and leaves that 23% unchanged on each of them. This is the quantitative version of what property 3 already rules out by fiat. So even where locality lock does not hold, adding capacity in the wrong shape (more nodes, same per-node traffic ratio) pulls a different lever from adding it in the right shape (more slots per node, fewer heavy tasks per node). Blood Oath's fragility lives specifically in the second shape, the one horizontal scaling never touches.

</details>

**What Harchol-Balter & Downey actually measured.** The decreasing-hazard-rate claim in property 1 is an empirical finding about real systems. Their study measured UNIX process lifetimes on networks of workstations and found that the lifetime distribution follows a Pareto shape, where classical M/M/1-style queueing models assume an exponential one by default. The consequence is exactly the property Definition 1 leans on. Because the distribution is heavy-tailed, a process's *expected remaining* lifetime, given that it has survived this long, grows with elapsed time, the opposite of the memoryless behavior an exponential assumption predicts. The paper's load-balancing result rests on that asymmetry, because the processes worth migrating are the ones that have already run long, and Definition 1b's crossover time formalizes the same asymmetry below. It is also why shortest-remaining-processing-time intuitions carry over from the classical, fully clairvoyant literature to a world with no true job sizes at all. SRPT wants to run whatever finishes soonest. Under a decreasing-hazard-rate distribution, elapsed time alone already tells you which class a task is drawing from, even with the actual remaining time still unknown. The intuition survives losing clairvoyance because the *ranking* it needs (which task is more likely to finish first) requires only the direction the posterior is moving, without the exact number. Property 1 hands it that for free.

**What a 1997 measurement can and can't carry into a 2026 claim.** Harchol-Balter & Downey measured UNIX process lifetimes: a different generative mechanism entirely from autoregressive token generation. A matching shape, by itself, leaves the underlying cause open. What the citation earns is the general scheduling argument. For *any* decreasing-hazard-rate distribution, however it arises, elapsed time predicts remaining time well enough to schedule on, and that argument holds whatever domain the distribution came from. On its own, it leaves unearned the empirical claim that LLM reasoning-trace duration specifically is heavy-tailed. That claim needs its own, more recent evidence, and it exists. A 2025 study fit extreme value theory directly to 14,301 GPT-4o responses, cross-validated against Qwen and DeepSeek. It found that response-length tails follow a Weibull-type generalized extreme value distribution, heavier under stochastic decoding {{ cite(ref="5", title="Jiao, L., Gao, C., Yang, Y., Zhou, C., Huang, Y., Chen, X. & Li, Y. (2025). Analyzing and Modeling LLM Response Lengths with Extreme Value Theory: Anchoring Effects and Hybrid Distributions") }}. Weibull-type is the *bounded* domain in extreme value theory, with a finite upper endpoint, while an unbounded Pareto tail belongs to the Fréchet-type domain. So the study leaves open whether this series' untruncated Pareto{% katex() %}(x_m, \alpha){% end %} is the right functional form, and its fitted family suggests the tail ends at a ceiling. What it does confirm, from model-diverse 2025 data in place of a 1997 analogy, is that LLM response lengths carry a long upper tail that a light-tailed default would miss. The untruncated Pareto is this series' modeling choice for that tail, and a deployment with a hard generation limit has a bounded tail in fact.

| Property removed | What it normally lets a scheduler do | Why Blood Oath removes it |
| :--- | :--- | :--- |
| Admission control on cost | Reject expensive work before it starts | Cost is unknown until completion (property 1) |
| Mid-flight correction | Kill or reschedule a bad admission | Nothing can be preempted or evicted (property 2) |
| Horizontal escape | Shard risk across more machines | Shared-memory locality forecloses sharding (property 3) |

*The three scheduling levers Blood Oath removes simultaneously, and which of Definition 1's three properties removes each one.*

> Most scheduling problems leave at least one of three levers to pull: reject expensive work at the door, kill it mid-flight if it turns out expensive, or shard it away from anything else that matters. The Blood Oath Constraint is what is left when a workload takes all three off the table at once, a different problem that looks identical to a normal scheduling problem from the outside.

Two out of three is not most of the way there. The three properties intersect the achievable region, so their effects never add up gradually. A workload with ingress blindness and locality lock still has an escape hatch if preemption *is* available: evict the task that turns out heavy, eat the sunk cost, let something else through. One with ingress blindness and non-preemption still has an escape hatch if its tasks *can* move: relocate the heavy ones to nodes with room, so a burst on one node is absorbed across many. Removing any two of the three still leaves a lever. Proposition A, below, is a claim about all three at once. It says nothing about workloads that satisfy only two, which is exactly why the checklist at the end of this post asks which of the three actually hold for your system.

<span id="def-1b"></span>

<details>
<summary>Definition 1b (Prior Confidence and the Crossover Time): pre-classification is a fixed signal, elapsed time is not</summary>

**Definition 1b** (Prior Confidence and the Crossover Time). Suppose ingress is partly sighted after all. A pre-admission classifier exists, using whatever features are available before execution starts (endpoint, payload shape, caller identity), producing a fixed confidence {% katex() %}\pi_0{% end %} that a given task is heavy. This refines Definition 1's blindness property without contradicting it. Two signals are now available, and they behave differently over time:

- {% katex() %}\pi_0{% end %} is **fixed at admission.** It cannot improve by waiting. It is whatever it is the instant the task is accepted, and no amount of elapsed execution time makes it a better classifier than it already was.
- The elapsed-time posterior {% katex() %}P(\text{heavy} \mid \text{still running at } t){% end %} is **monotonically increasing in {% katex() %}t{% end %}** whenever the heavy class's hazard rate stays below the light class's at every elapsed time. Definition 1's decreasing hazard rate makes that true once heavy tasks run long relative to light ones, and the posterior then approaches certainty as {% katex() %}t{% end %} grows relative to the light-task timescale.

Because one signal is fixed and the other rises monotonically toward certainty, there exists a crossover time {% katex() %}t^*{% end %} such that for all {% katex() %}t > t^*{% end %}, the elapsed-time-only posterior exceeds {% katex() %}\pi_0{% end %}, however good the pre-classifier is. This holds for any fixed {% katex() %}\pi_0 < 1{% end %}.

</details>

This is a claim about what happens eventually. Near {% katex() %}t = 0{% end %}, right after admission, the elapsed-time signal carries almost no information. A well-built pre-classifier with strong admission-time features (a reliable payload-size header, a caller known to only submit heavy jobs) can and should beat it outright. The correct reading is "elapsed time is the *only* signal that keeps improving toward certainty, so no fixed pre-classifier, however good, stays the better one forever," which is weaker than "elapsed time is always the better signal."

> **Trace example B. The reasoning trace.** This is the case study's workload, followed through the rest of this post in real seconds. A heavy task drawn from Pareto{% katex() %}(x_m\approx164, \alpha=2.2){% end %}, competing against light calls that finish in about half a second. Proposition A's worked example, further below, resumes exactly this trace.

**Worked example.** The elapsed-time posterior falls out of Bayes' rule applied to the two task classes already in use throughout this post. Let heavy tasks be the same Pareto{% katex() %}(x_m=5, \alpha=2.2){% end %} used in Proposition 0, and let light tasks be exponential with mean {% katex() %}\mu_L=1{% end %}: fast and memoryless, the *wrong* model for heavy tasks and the right one for light ones. Let {% katex() %}p{% end %} be the population base rate of heavy tasks among all arrivals. This example uses a deliberately less extreme {% katex() %}p=0.02{% end %} in place of the case study's one in two thousand, so the crossover shows up on a readable timescale. {% katex() %}x_m=5{% end %} is the same kind of convenience, reused from Proposition 0's demand example for continuity and left uncalibrated against the case study's heavy-task duration. The case study's real numbers are worked separately below. The mechanism is identical either way, and only the numbers on the axis change. Then:

{% katex(block=true) %}
P(\text{heavy} \mid T>t) = \frac{p \cdot S_h(t)}{p \cdot S_h(t) + (1-p) \cdot S_l(t)}
{% end %}

where {% katex() %}S_l(t) = e^{-t/\mu_L}{% end %}, and {% katex() %}S_h(t){% end %} is piecewise to respect the Pareto minimum: a survival probability can't exceed 1, so it can't be {% katex() %}(x_m/t)^\alpha{% end %} for {% katex() %}t{% end %} below {% katex() %}x_m{% end %}:

{% katex(block=true) %}
S_h(t) = \begin{cases} 1 & t < x_m \\ (x_m/t)^\alpha & t \geq x_m \end{cases}
{% end %}

where:

* {% katex() %}P(\text{heavy}\mid T>t){% end %}: the probability a task is heavy given it's still running at {% katex() %}t{% end %}
* {% katex() %}p{% end %}: the population base rate of heavy tasks among all arrivals
* {% katex() %}\mu_L{% end %}: the mean duration of a light task
* {% katex() %}x_m{% end %}, {% katex() %}\alpha{% end %}: the Pareto minimum and tail index of the heavy class

The posterior is not exponential-shaped, and an exponential shape would smuggle a light-tailed assumption into the one signal this post is building to survive heavy tails. Because {% katex() %}S_l{% end %} decays exponentially and {% katex() %}S_h{% end %} decays only polynomially, the posterior swings sharply. It stays near its base rate while light tasks are still plausibly running, then moves fast toward certainty once the light-task timescale is behind it. Solving {% katex() %}P(\text{heavy}\mid T>t^*) = \pi_0{% end %} numerically for {% katex() %}\pi_0=0.3{% end %} gives {% katex() %}t^* \approx 3.05{% end %}. A few points along the way:

<div class="illustrative">

| Elapsed time {% katex() %}t{% end %} | Elapsed-time posterior | Fixed {% katex() %}\pi_0{% end %} | Which one's ahead |
| :--- | :--- | :--- | :--- |
| 0 | 0.020 | 0.30 | {% katex() %}\pi_0{% end %}: no elapsed-time signal yet |
| 1 | 0.053 | 0.30 | {% katex() %}\pi_0{% end %}: still well ahead |
| 2 | 0.131 | 0.30 | {% katex() %}\pi_0{% end %}: closing fast |
| 3 | 0.291 | 0.30 | {% katex() %}\pi_0{% end %}: barely ahead, crossover imminent |
| 4 | 0.527 | 0.30 | elapsed time, decisively (crossover was at {% katex() %}t^* \approx 3.05{% end %}) |
| 8 | 0.956 | 0.30 | elapsed time, nearly certain |

</div>

*The elapsed-time posterior overtaking a fixed {% katex() %}\pi_0=0.3{% end %} pre-classifier at {% katex() %}t^*\approx3.05{% end %}: the worked numbers behind the crossover graph below.*

A moderate {% katex() %}\pi_0{% end %} buys three time units of lead before the clock alone would have flagged anything. That value arrives faster than a smooth exponential curve would suggest, because the true transition is a sharp one. Push {% katex() %}\pi_0{% end %} to 0.6 and {% katex() %}t^*{% end %} moves out to about 4.3, and at 0.9 it moves to about 6.75. Lead time grows with classifier quality and stays finite.

> Past the crossover point a pre-classifier cannot out-predict the clock, so its real value is *lead time*: it lets the system act before {% katex() %}t^*{% end %}, during the window where elapsed time has not yet said anything useful. The right design combines the two by Bayes' rule: start from {% katex() %}\pi_0{% end %} at admission, update continuously as elapsed time accrues, and let the elapsed-time term take over the posterior on its own schedule as it strengthens. Trusting only {% katex() %}\pi_0{% end %} forever throws away the one signal in this problem guaranteed to become arbitrarily reliable, while ignoring {% katex() %}\pi_0{% end %} gives up free, immediate signal during the window where it would have mattered most.

<div style="margin:1.5em 0;">
<canvas id="graph-crossover" aria-label="Three flat lines at pi-zero equals 0.3, 0.6, and 0.9, the fixed pre-classification confidence at three levels, against a single monotonically increasing curve, the elapsed-time posterior derived from a genuine Bayesian mixture of a Pareto heavy-task class and an exponential light-task class. The curve is a sharp sigmoid, not a smooth exponential approach. Each line crosses the curve exactly once, at t-star values 3.05, 4.30, and 6.75 respectively -- higher confidence buys a longer lead time, but every line eventually crosses." style="width:100%; aspect-ratio:700/340; border:1px solid #e0e0e0; border-radius:4px; background:#fff; display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('graph-crossover');
if(!cv)return;
var ctx=cv.getContext('2d');
var W,H;
var XM=5,ALPHA=2.2,MU_L=1,P_POP=0.02;
var PRIORS=[0.3,0.6,0.9];
function Sheavy(t){if(t<XM)return 1;return Math.pow(XM/t,ALPHA);}
function Slight(t){return Math.exp(-t/MU_L);}
function posterior(t){var h=P_POP*Sheavy(t),l=(1-P_POP)*Slight(t);return h/(h+l);}
function crossoverT(p0){var lo=0,hi=200;for(var i=0;i<100;i++){var mid=(lo+hi)/2;if(posterior(mid)<p0){lo=mid;}else{hi=mid;}}return (lo+hi)/2;}
function setup(){var r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;ctx.scale(d,d);W=r.width;H=r.height;}
function draw(){
ctx.clearRect(0,0,W,H);
var fg='#333',grid='#eee',sub='#777';
var PL=48,PR=20,PT=36,PB=36,AW=W-PL-PR,AH=H-PT-PB;
var TMAX=8;
function SX(t){return PL+(Math.min(t,TMAX)/TMAX)*AW;}
function SY(p){return PT+AH-(p*AH);}
ctx.fillStyle=fg;ctx.font='bold 13px sans-serif';ctx.textAlign='center';
ctx.fillText('However Confident the Guess, Waiting Eventually Beats It',W/2,17);
var yt,y;
for(yt=0;yt<=1.0001;yt+=0.25){
y=SY(yt);ctx.strokeStyle=grid;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(PL,y);ctx.lineTo(PL+AW,y);ctx.stroke();
ctx.fillStyle=sub;ctx.font='10px sans-serif';ctx.textAlign='right';ctx.fillText(yt.toFixed(2),PL-6,y+3);
}
ctx.strokeStyle=sub;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(PL,PT+AH);ctx.lineTo(PL+AW,PT+AH);ctx.stroke();
ctx.fillStyle=sub;ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText('elapsed time t',PL+AW/2,PT+AH+16);
ctx.strokeStyle='#27ae60';ctx.lineWidth=2;ctx.beginPath();
var t,first=true;
for(t=0;t<=TMAX;t+=1){var px=SX(t),py=SY(posterior(t));if(first){ctx.moveTo(px,py);first=false;}else{ctx.lineTo(px,py);}}
ctx.stroke();
ctx.fillStyle='#27ae60';ctx.font='11px sans-serif';ctx.textAlign='left';
ctx.fillText('elapsed-time posterior',PL+8,PT+14);
var shades=['#e67e22','#c0530f','#8a3a0a'];
for(var i=0;i<PRIORS.length;i++){
var p0=PRIORS[i],col=shades[i];
ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.setLineDash([5,3]);
ctx.beginPath();ctx.moveTo(PL,SY(p0));ctx.lineTo(PL+AW,SY(p0));ctx.stroke();ctx.setLineDash([]);
var tStar=crossoverT(p0);
var cx=SX(tStar),cy=SY(p0);
ctx.fillStyle=fg;ctx.beginPath();ctx.arc(cx,cy,3.5,0,6.2832);ctx.fill();
ctx.fillStyle=col;ctx.font='bold 10px sans-serif';ctx.textAlign='left';
ctx.fillText('π₀='+p0.toFixed(1)+', t*='+tStar.toFixed(1),Math.min(cx+6,PL+AW-110),cy-6);
}
}
if('IntersectionObserver' in window){
new IntersectionObserver(function(es,ob){if(es[0].isIntersecting){ob.disconnect();setup();draw();}},{threshold:0.2}).observe(cv);
}else{setup();draw();}
window.addEventListener('resize',function(){setup();draw();});
})();
</script>
<figcaption>Three fixed values of {% katex() %}\pi_0{% end %} against the same rising elapsed-time posterior, derived from a Bayes mixture of a Pareto heavy class and an exponential light class. Every line crosses exactly once. A higher prior confidence buys more lead time before elapsed time takes over ({% katex() %}t^* \approx{% end %} 3.05, 4.30, 6.75 for {% katex() %}\pi_0{% end %} = 0.3, 0.6, 0.9), and every one of them still crosses. The curve sits near its base rate early, then swings past {% katex() %}t\approx4{% end %} to near-certainty, the sharp, non-exponential transition the text describes.</figcaption>
</div>

**In real terms.** The graph above uses illustrative parameters chosen for readability, so its {% katex() %}t^*{% end %} values are not real seconds. Recompute against the case study's actual numbers. Heavy tasks arrive at one in two thousand and light calls average {% katex() %}\mu_L\approx0.5{% end %}s. The same {% katex() %}\alpha=2.2{% end %} applies to a heavy-task duration with mean {% katex() %}E[S_h]=300{% end %}s (implying {% katex() %}x_m = E[S_h](\alpha-1)/\alpha \approx 164{% end %}s, this series' real scale, in place of the {% katex() %}x_m=5{% end %} borrowed above for the graph). The crossover lands at {% katex() %}t^*\approx3.4{% end %}s for {% katex() %}\pi_0=0.3{% end %}, {% katex() %}4.0{% end %}s for {% katex() %}\pi_0=0.6{% end %}, {% katex() %}4.9{% end %}s for {% katex() %}\pi_0=0.9{% end %}. All three land well below {% katex() %}x_m\approx164{% end %}s. The heavy-task Pareto's tail shape has yet to do any work, since {% katex() %}S_h(t)=1{% end %} identically for {% katex() %}t<x_m{% end %}. The crossover here is driven entirely by how fast the light-task exponential decays away. It is still a fast trigger next to a five-minute heavy task or any conventional dashboard latency alert. Within single-digit seconds of execution, the bare fact that a call has not finished yet becomes a more reliable heavy-task signal than a decent pre-admission classifier. The request's eventual duration will be measured in minutes.

This crossover argument sits inside a broader, active research area. *Learning-augmented non-clairvoyant scheduling* studies exactly this shape of problem formally: a fixed or partial prediction combined with an online algorithm that falls back on classical worst-case guarantees when the prediction turns out wrong {{ cite(ref="6", title="Lindermayr, A. & Megow, N. (2022). Permutation Predictions for Non-Clairvoyant Scheduling") }}. That line of work develops the consistency-robustness tradeoff (how much a good prediction helps, how little a bad one costs) with more formal machinery than the worked Bayesian crossover above. In that context, the argument above is a concretely numbered instance of a known pattern, useful for grounding this series' specimen, and it claims no new territory in the scheduling-theory literature. Proposition A below stands as it is, because it targets the strictly *non-preemptive* case, which this predictions literature, as far as this post is aware, makes no claim to rescue.

<span id="prop-a"></span>

<details>
<summary>Proposition A (No Competitive Algorithm Exists Without Preemption): without preemption, no algorithm has a bounded competitive ratio against an adaptive adversary</summary>

**Proposition A** (Non-Clairvoyant Impossibility). This is a published theorem. Motwani, Phillips & Torng {{ cite(ref="7", title="Motwani, R., Phillips, S. & Torng, E. (1994). Nonclairvoyant scheduling") }} formalize exactly Definition 1's first two properties. In their model an algorithm learns a job's processing time only when the job completes. Under a no-preemption constraint, **no algorithm can achieve any non-trivial competitive-ratio guarantee**: the ratio grows with the number of jobs. Allow preemption and the picture changes completely. Round-robin is 2-competitive for total completion time, a result the same paper establishes. When jobs arrive over time, the same paper bounds every deterministic algorithm below by a polynomial in the number of jobs, and randomized preemptive algorithms from the line of work it opened reach {% katex() %}\Theta(\log n){% end %}-competitiveness. Every constant or logarithmic guarantee in this literature depends on preemption, and Definition 1 explicitly removes it.

**Proof sketch (adversary argument).** The impossibility is shown by constructing a single adaptive adversary that defeats *any* deterministic non-preemptive algorithm, whatever it does. The adversary fixes no job sequence in advance. It watches which job the algorithm is currently running and continuously extends *that* job's true length, withholding the information that it's still growing, for as long as the algorithm keeps running it. Because the algorithm cannot preempt, it has no way to abandon a job that turns out to be a bad bet. Every job the adversary chooses to extend is a commitment the algorithm made and cannot revoke. The optimal clairvoyant schedule, by contrast, would have run the genuinely short jobs first and deferred the one the adversary is inflating. The gap between the two grows without bound as the adversary extends the job and lengthens the queue behind it. That is what "no non-trivial competitive ratio" means: arbitrarily worse, for any fixed algorithm the adversary is built to target.

</details>

This is the reasoning trace from the case study, run to its logical extreme. The adversary needs no attacker behind it. It is what "no natural stopping point" means when nothing bounds how much longer a running task can keep going and nothing exists to cut it off. The slot the algorithm committed to is exactly the slot in the opening's pool that filled and stayed filled.

**Why 32 slots give no safety in numbers.** The single-server construction carries over to the pool directly. The adversary inflates every job the algorithm starts, so all 32 slots end up holding an extending job, and it queues ten short jobs behind each one, 320 in all. Spare slots offer no escape, because whatever the algorithm puts into a slot becomes the next job to inflate. As the extension {% katex() %}L{% end %} grows, the algorithm's total completion time approaches {% katex() %}32 \cdot 11L{% end %} while the clairvoyant optimum, which runs the short jobs first, approaches {% katex() %}32L{% end %}. The ratio converges to the same 11 the single-slot example below reaches, and it grows without bound with the length of the queue. This is a standard move in competitive analysis: replicate a hard instance of a smaller problem inside a larger one to inherit its lower bound. It is why the pool's concurrency buys no protection here.

> **Trace example B, continued.** The adversary below is inflating the reasoning trace from Definition 1b. The "job the algorithm has already committed to running" is a heavy task the pool cannot preempt, and the ten short jobs behind it are the ordinary, sub-second calls from the same case study.

<details class="proof">
<summary>Mathematical proof: the adversary's construction, in numbers</summary>

Put numbers on the adversary's construction, so "grows without bound" need not be taken on trust. Ten short jobs, true length 1 each, sit queued behind a job the algorithm has already committed to running: non-preemptively, because Definition 1 rules out anything else. The adversary keeps that job from finishing and extends its true length to {% katex() %}L{% end %}. Unable to abandon it, the algorithm finishes it at time {% katex() %}L{% end %}, then runs the ten short jobs in sequence, completing at {% katex() %}L+1, L+2, \ldots, L+10{% end %}:

{% katex(block=true) %}
\text{Algorithm's total completion time} = L + \sum_{i=1}^{10}(L+i) = 11L + 55
{% end %}

The clairvoyant optimum, seeing the true length in advance, runs the short jobs first (provably the total-completion-time-minimizing order on a single server, by a standard exchange argument) then the long one last:

{% katex(block=true) %}
\text{Optimal's total completion time} = \sum_{i=1}^{10} i + (10+L) = L + 65
{% end %}

| {% katex() %}L{% end %} | Algorithm | Optimal | Ratio |
| :--- | :--- | :--- | :--- |
| 1,000 | 11,055 | 1,065 | 10.4 |
| 10,000 | 110,055 | 10,065 | 10.9 |
| {% katex() %}\to\infty{% end %} | n/a | n/a | 11 (exactly {% katex() %}N{+}1{% end %} for {% katex() %}N=10{% end %} waiting jobs) |

*The adversary's competitive-ratio gap against ten waiting jobs, rising as the inflated job length {% katex() %}L{% end %} increases and converging to exactly 11, which is {% katex() %}N{+}1{% end %}, so the ceiling grows only with {% katex() %}N{% end %}.*

</details>

**Ten isn't special.** Queue twenty short jobs behind the same trick and the ceiling moves to 21. Fifty, and it moves to 51. Whatever competitive ratio {% katex() %}c{% end %} an algorithm claims to guarantee, the adversary picks a number of waiting jobs greater than {% katex() %}c-1{% end %} and an extension {% katex() %}L{% end %} large enough to realize it. In numbers, "no non-trivial competitive ratio" means a ratio with no ceiling, because the adversary picks the queue length after seeing what the algorithm promises.

**Why preemption changes the bound itself.** The worked example's trick has one specific mechanical requirement: the algorithm must be unable to interrupt whatever job it's currently running. Round-robin defeats that requirement directly. Give every active job a small time slice and cycle through all of them. No single job, however long the adversary makes it, can then hold the server for more than its fair share of any window. The ten short jobs above share the server with the extended one and finish after a bounded number of slices each, never after its *full* length. That is the mechanism that caps round-robin's competitive ratio at 2 for total completion time, however large {% katex() %}L{% end %} gets. Randomization earns its place in the harder setting where jobs arrive over time. There, deterministic algorithms face a polynomial lower bound, and randomized ones reach {% katex() %}\Theta(\log n){% end %}-competitiveness by spreading their choices across possible job orderings, which makes it harder for an adaptive adversary to target whatever the algorithm does next. Both results depend on the one ingredient Definition 1 rules out: the ability to stop running a job before it finishes.

> No clever admission policy is waiting to be discovered here, because the theory that would house it proves none exists. Removing preemption removes an entire face from the achievable region, the way CAP and FLP remove faces where a threshold would only cut. Without preemption, every point corresponding to a non-trivial competitive-ratio guarantee lies outside the achievable region. That is why the fix has to be structural: change what you are allowed to do to a running task, or what backpressure is allowed to look at. An algorithmic fix, a smarter rule for which tasks to admit, cannot work.

## Where This Sits Against Familiar Mitigations

Three tools get reached for before anyone accepts that Proposition 0 and Proposition A actually apply. Each one misses for a different reason.

> All three assume a failure can be caught before it's expensive, or undone after. Blood Oath removes both assumptions by construction, so none of the three ever had traction here.

| Mitigation | What it actually does | Why it misses |
| :--- | :--- | :--- |
| Circuit breaker | Rejects *new* admissions once tripped | Detects the pool filling, and cannot evict what is already running |
| Rate limiter | Throttles *all* traffic by a fraction {% katex() %}r{% end %} | Can't selectively throttle heavy traffic: cost is unknown at ingress |
| Retry budget | Counts *failed* attempts | Blood Oath tasks never fail and retry: the counter never moves |

*Why the three most-reached-for mitigations each fail against a Blood Oath workload, despite working correctly on their own terms.*

**Circuit breakers** classically trip on an *error* signal: a rising failure rate past a threshold. Production systems worth trusting also trip on latency degradation and queue dwell time, through CoDel-style active queue management or p99-based load shedding. That distinction matters here. A 32-slot pool pinned by reasoning traces degrades admission latency, and a well-instrumented latency-based breaker would trip on it sooner than an error-based one ever could. At the case study's ordinary baseline, the roughly 23% heavy occupancy this post derives from Little's Law {{ cite(ref="8", title="Little, J.D.C. (1961). A Proof for the Queuing Formula: L = λW") }} later on, a latency-based breaker watching admission wait times has a standing signal to calibrate against. An error-based one has nothing to see until the pool is already saturated. What tripping buys is narrower than it sounds. Tripping means rejecting *new* admissions and failing fast in place of queueing silently, and it frees no slot. Nothing in Definition 1 gives a breaker, however well instrumented, a way to evict a reasoning trace already running, so the pool stays pinned until those traces finish on their own. "The queue just absorbs the load" was never an escape either. Physical resources bound queue depth whether or not anyone declares a limit. The failure a breaker exists to catch happens somewhere regardless, cleanly at the breaker or one layer down once the queue exhausts file descriptors, ephemeral ports or physical memory. The accurate claim is narrower than "no failure is ever observable": detecting the problem, however early, leaves the admission that caused it in place. Thirty-two successful, entirely healthy admissions are still holding a resource nothing can take back.

**Rate limiters** cap arrival rate, on the theory that slowing admission protects whatever's downstream. But the case study's problem was never about arrival volume: 99.95% of what arrived was cheap and harmless. A rate limiter admits at ingress, before cost is known (Definition 1, property 1). It can only throttle *all* traffic uniformly, by some admitted fraction {% katex() %}r{% end %}, with no way to single out the heavy part. Suppose heavy-task arrivals surge by a factor {% katex() %}S{% end %} (the case study's "three or four reasoning traces landing close together," generalized) while light-task arrivals hold steady. To keep heavy occupancy at its pre-surge baseline, the limiter needs {% katex() %}r \cdot S \leq 1{% end %}, i.e. {% katex() %}r \leq 1/S{% end %}. At a 10x heavy surge, that means admitting only 10% of *all* offered traffic and rejecting 90%, almost all of it harmless load the pool was never in danger from. At a 20x surge: admit 5%, reject 95%. The limiter can hold the line, but only by treating nearly everything as guilty to catch the rare guilty party it can't actually identify. Loosened enough to let the healthy majority through, it only delays the moment the pool sediments, because the underlying dynamic depends on offered heavy load against capacity and the volume of light traffic never enters it. And a rate limit is, structurally, just another {% katex() %}Q{% end %}. It inherits Proposition 0's exact fragility, computed against a distribution nobody re-examined for tail weight.

**Retry budgets** cap how many times a *failed* request gets retried, to stop retry storms from amplifying an outage. A budget might reject the 11th retry in a rolling window, so that clients stop hammering a struggling downstream. Blood Oath's tasks never fail and get retried, because Property 2 rules retry out entirely. A task runs once, to completion, or the node goes down with it, and there's no failed attempt for a budget to count against. Point a retry budget at the case study's incident and watch what it does. The thirty-two reasoning traces holding their slots never fail, so the counter never increments and the budget never trips. The mitigation is configured correctly, and the event it watches for cannot occur here. A retry budget solves a real problem, a different one. Applied here it stays silent, which is worse than an error, because nothing signals that the tool never had traction. An on-call engineer checking dashboards mid-incident sees a healthy, zero-triggered retry budget and reasonably concludes that layer is fine. A layer that cannot see the problem says nothing about whether there is one.

Better tuning does not rescue any of the three, because each one needs an assumption Definition 1 removes by construction.

## Would a Centralized Scheduler Change Any of This?

The question comes before any mechanism, because the answer draws a line the rest of the series has to respect. Give the admission decision to one logically-central authority, with a perfect, real-time, zero-staleness view of every task and every node: does Proposition A's impossibility bound move?

It cannot, and the reason matters. Proposition A's adversary exploits a specific fact, Definition 1's first property: a task's true execution duration is unknown at admission and stays unknown until completion. That's an information problem about the *future*. A centralized scheduler, however perfectly it knows *current* state (every queue depth, every slot, every headroom fraction, zero lag), still cannot know how long a task about to be admitted will actually run. The adversary's construction extends whichever job the algorithm is currently running, since the algorithm can't abandon it. It works identically whether the algorithm computing "which job is currently running" lives on one central machine with a global view or is smeared across a fleet with stale local views. Centralizing the *observation* of present state does nothing to the *prediction* of future state. Proposition A's bound is a statement about prediction.

Centralized-versus-decentralized architecture is worth comparing for exactly the class of problem where the distinction matters. Most of what this series builds *is* an observation problem. How much headroom does a node have right now? Which of N nodes is closest to its limit? Has a redline been crossed? Those are staleness problems, and architecture genuinely changes the answer to them. Proposition A lies outside that set, and no such comparison should be read as bearing on it. The two failure modes this series calls "imperfect information" are distinct. Conflating them is the single easiest way to overclaim what any architectural fix (centralized, decentralized, or hybrid) actually buys.

## Model Scope and Failure Envelope

Five assumptions are doing work in this post, and each deserves a name.

| Assumption | What could break it | Status |
| :--- | :--- | :--- |
| Cost is a single scalar (duration) | A task cheap in duration but expensive on a different, uninstrumented resource | Named gap: the vector-valued generalization this would need isn't built here |
| The true demand distribution {% katex() %}F{% end %} is stationary | A regime change, a seasonal shift, a genuine drift in the workload | A different failure mode than the one this post proves, left open |
| Proposition A rules out the worst case | The statistically ordinary case that reaches saturation without any adversary | Real: 23% baseline occupancy. Where it tips into an incident is a distinct, unresolved question |
| Arrivals are independent enough for rate-and-duration quantities to be well-defined | A correlated upstream trigger driving many arrivals at once | Named gap, unresolved |
| The heavy class is one clean Pareto population | A real mixture of distinct workload types, each with its own characteristic duration | Checked directly: the crossover claim survives, the finer-grained machinery downstream of it does not |

*Five assumption boundaries this post depends on, in the order the paragraphs below name them.*

**Cost is treated as a single scalar.** Definition 1's "true cost" is duration, and Proposition 0's newsvendor framing collapses underage/overage into two dollar figures. Real workloads often spend multiple resources at once (CPU time, memory, network) and a task cheap on one axis can be expensive on another. The case study's 32-slot pool is already a mild simplification here. What actually binds is VRAM, and duration is a *proxy* for VRAM occupancy. The proxy is accurate in this case because a generation never releases any of its KV cache early, so time in slot and time holding memory are the same clock. That proxy relationship holds for this workload and may fail for others. A task could be short in duration but memory-hungry throughout, or long-running but nearly idle on the resource that's actually scarce, and Definition 1's single scalar has no vocabulary for that mismatch. This post's model is the single-resource simplification on purpose. A task cheap in duration but expensive on a different, uninstrumented resource is invisible to everything this post builds. The vector-valued generalization that vocabulary would need ("heavy" as more than a scalar, the binding resource shifting depending on what else runs concurrently) is a real gap.

**Proposition 0 assumes a stationary true distribution, misspecified or not.** It says nothing about {% katex() %}F{% end %} itself drifting over time: a regime change, a seasonal shift, a genuine change in the underlying workload. A capacity number can be exactly right for a stationary {% katex() %}F{% end %} and still go stale the moment the world it was fit to stops holding still. That's a different failure mode from the one this post proves. Proposition 0 and Proposition A both reason about a fixed {% katex() %}F{% end %}, and neither re-checks whether {% katex() %}F{% end %} is still the distribution actually in effect. A capacity number computed once and defended forever inherits that blind spot by construction.

**Proposition A rules out worst-case guarantees and says nothing about average-case ones.** Easy to blur, and it matters. No non-preemptive algorithm can guarantee good performance against an adversary free to construct the worst possible input: a contrived, per-task adaptive construction, more extreme than anything the case study needed. That is weaker than "every non-preemptive system fails on every real workload." But the case study's failure owes nothing to luck either. Once offered load from heavy tasks alone (arrival rate times mean holding time) approaches the pool's capacity, sedimentation is the expected steady-state outcome of Little's Law. Put numbers to the case study's description: heavy tasks arrive at roughly one in two thousand, light tasks finish in about half a second, and heavy ones hold a slot for about five minutes. Little's Law then gives an expected steady-state heavy share of about 23% of occupied slots, whatever the arrival rate. That is real, persistent sedimentation, and it is no incident on its own. What turns an ordinary day into an incident is a surge in heavy arrivals pushing heavy occupancy toward the pool's capacity, with no adversary and no bad luck involved. Proposition A explains why no algorithm can promise safety in the worst case. Formalizing exactly where that threshold sits (for the statistically ordinary case that gets there anyway, leaving the adversarial one aside) is a distinct, narrower question this post leaves open.

**Task arrivals are treated as regular enough for the underlying rate-and-duration quantities to be well-defined.** Nothing here examines whether a surge like the case study's is itself correlated with something upstream. One upstream trigger (a new agentic workflow rollout, a batch of related requests) driving many correlated reasoning traces at once may be a different statistical object from independent arrivals at an elevated rate. This post makes no distinction between them. The gap is real and named here.

**The heavy class is treated as a single Pareto population, and a real fleet's "heavy" traffic is rarely that clean.** Harchol-Balter & Downey's finding, which grounds property 1, is real and specific to what they measured: UNIX process lifetimes, one population, Pareto-shaped. A production fleet's heavy traffic is more often a mixture of distinct workload types stacked together (a different tenant's batch job, an automated report generator, a multi-step agentic loop). Each has its own comparatively narrow characteristic duration, where a single population would give one smooth tail. That matters because a mixture of well-separated, low-variance sub-populations does not, in general, inherit a single population's clean decreasing-hazard shape. Take three quasi-deterministic sub-populations with characteristic lifetimes of 200s, 800s and 2000s, weighted 0.5, 0.3 and 0.2, each with a modest 15% coefficient of variation around its mean. Mixing them produces a population hazard rate that rises, falls, rises, falls and rises again: four reversals, where a pure Pareto gives a single smooth decline.

> Definition 1b's crossover claim survives this intact. The finer-grained machinery built downstream of it does not.

**Why the crossover claim survives.** {% katex() %}P(\text{heavy}\mid\text{survived to }t){% end %} only has to resolve a coarse, two-class distinction (heavy versus light). Light decays on a sub-second timescale here, so the posterior saturates toward certainty well before any internal structure in the heavy class's hazard has a chance to matter. Checked directly against the three-component mixture above, at this post's {% katex() %}p=0.02{% end %}, {% katex() %}\mu_L=1{% end %} worked-example parameters: the posterior crosses {% katex() %}\pi_0=0.3{% end %} exactly once, at {% katex() %}t\approx3.05{% end %}, the same point as the pure-Pareto case because the mixture's survival is still 1 there. It stays above that level at every elapsed time where heavy tasks still run, whatever the heavy class's internal wiggling three hundred seconds later.

**What does *not* survive.** Computing how much longer a task already known to be heavy is expected to run operates *inside* the heavy class. That quantity is exactly what a mixture's internal structure can make genuinely non-monotonic:

<div class="illustrative">

| Elapsed time {% katex() %}t{% end %} | Mean residual life |
| :--- | :--- |
| 50s | ≈690s |
| 150s | ≈605s |
| 300s | ≈980s |
| 700s | ≈669s |
| 1,000s | ≈937s |

</div>

*Mean residual life at five elapsed times under the three-component mixture. The dense curve below shows the four reversals, which a single Pareto tail never produces.*

<div style="margin:1.5em 0;">
<canvas id="graph-mixture-reversals" aria-label="A chart plotting mean residual life against elapsed time from 0 to 2,200 seconds. A dashed line shows what a single, clean Pareto population produces: a simple V shape, falling in a straight line from 300 seconds at zero elapsed time down to a minimum around 136 seconds at the Pareto minimum near 164 seconds, then rising in a straight line forever after. A solid line shows the three-component mixture instead: it falls to a local minimum near 605 seconds at 150 seconds elapsed, rises to a local maximum near 1000 seconds at 268 seconds elapsed, falls again to a local minimum near 669 seconds at 692 seconds elapsed, rises again to a local maximum near 937 seconds at 1006 seconds elapsed, then finally settles into a decline. Four reversals, clearly visible as a genuinely wiggling curve, next to the clean single population's simple, boring V." style="width:100%; aspect-ratio:760/420; border:1px solid #e0e0e0; border-radius:4px; background:#fff; display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('graph-mixture-reversals');
if(!cv)return;
var ctx=cv.getContext('2d');
var W,H;
function setup(){var r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;ctx.scale(d,d);W=r.width;H=r.height;}
function erf(x){var s=x<0?-1:1;x=Math.abs(x);var a1=0.254829592,a2=-0.284496736,a3=1.421413741,a4=-1.453152027,a5=1.061405429,p=0.3275911;var t=1/(1+p*x);var y=1-(((((a5*t+a4)*t)+a3)*t+a2)*t+a1)*t*Math.exp(-x*x);return s*y;}
function Phi(x){return 0.5*(1+erf(x/Math.SQRT2));}
function phiD(x){return Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);}
var POPS=[[200,0.5],[800,0.3],[2000,0.2]];
function mMix(t){var S=0,num=0,i,mu,w,sig,z;for(i=0;i<POPS.length;i++){mu=POPS[i][0];w=POPS[i][1];sig=0.15*mu;z=(t-mu)/sig;S+=w*(1-Phi(z));num+=w*(sig*phiD(z)-(t-mu)*(1-Phi(z)));}if(S<1e-9)return null;return num/S;}
var ALPHA=2.2,XM=163.6,ESH=300;
function mClean(t){if(t<XM)return ESH-t;return t/(ALPHA-1);}
var XMAX=2200,YMAX=1050;
function draw(){
ctx.clearRect(0,0,W,H);
var fg='#333',grid='#eee',sub='#777';
var mixColor='#b45309',cleanColor='#1d4ed8';
var PL=56,PR=20,PT=36,PB=44,AW=W-PL-PR,AH=H-PT-PB;
function SX(t){return PL+(t/XMAX)*AW;}
function SY(v){return PT+AH-(Math.max(0,Math.min(v,YMAX))/YMAX)*AH;}
var i;
for(i=0;i<=8;i++){var gx=PL+i*AW/8;ctx.strokeStyle=grid;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(gx,PT);ctx.lineTo(gx,PT+AH);ctx.stroke();}
for(i=0;i<=6;i++){var gy=PT+i*AH/6;ctx.strokeStyle=grid;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(PL,gy);ctx.lineTo(PL+AW,gy);ctx.stroke();ctx.fillStyle=sub;ctx.font='9px sans-serif';ctx.textAlign='right';ctx.fillText(Math.round(YMAX-i*YMAX/6),PL-6,gy+3);}
ctx.strokeStyle=sub;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(PL,PT+AH);ctx.lineTo(PL+AW,PT+AH);ctx.moveTo(PL,PT);ctx.lineTo(PL,PT+AH);ctx.stroke();
ctx.fillStyle=sub;ctx.font='9px sans-serif';ctx.textAlign='center';
for(i=0;i<=8;i++){var xv=Math.round(i*XMAX/8);ctx.fillText(xv,SX(xv),PT+AH+14);}
ctx.fillText('elapsed time t (seconds)',PL+AW/2,PT+AH+30);
ctx.save();ctx.translate(16,PT+AH/2);ctx.rotate(-Math.PI/2);ctx.fillText('mean residual life (seconds)',0,0);ctx.restore();
ctx.fillStyle=fg;ctx.font='bold 12px sans-serif';ctx.textAlign='center';
ctx.fillText('A Clean Pareto V, Next to a Mixture That Wiggles Four Times',PL+AW/2,16);
ctx.save();ctx.beginPath();ctx.rect(PL,PT,AW,AH);ctx.clip();
ctx.strokeStyle=cleanColor;ctx.setLineDash([5,3]);ctx.lineWidth=2;ctx.beginPath();
var t,first=true,px,py;
for(t=0;t<=XMAX;t+=10){px=SX(t);py=SY(mClean(t));if(first){ctx.moveTo(px,py);first=false;}else{ctx.lineTo(px,py);}}
ctx.stroke();ctx.setLineDash([]);
ctx.strokeStyle=mixColor;ctx.lineWidth=2.4;ctx.beginPath();
first=true;
for(t=0;t<=XMAX;t+=4){var v=mMix(t);if(v===null)continue;px=SX(t);py=SY(v);if(first){ctx.moveTo(px,py);first=false;}else{ctx.lineTo(px,py);}}
ctx.stroke();
ctx.restore();
var revs=[[150,604.7],[268,1000.4],[692,669.1],[1006,937.2]];
for(i=0;i<revs.length;i++){var rx=SX(revs[i][0]),ry=SY(revs[i][1]);ctx.fillStyle=mixColor;ctx.beginPath();ctx.arc(rx,ry,3.5,0,6.2832);ctx.fill();}
ctx.fillStyle=cleanColor;ctx.font='10px sans-serif';ctx.textAlign='left';
ctx.fillText('single clean Pareto: simple V',SX(1250),SY(mClean(1250))-8);
ctx.fillStyle=mixColor;ctx.font='bold 10px sans-serif';ctx.textAlign='left';
ctx.fillText('three-component mixture: four reversals',SX(80),SY(mMix(80))+16);
}
if('IntersectionObserver' in window){
new IntersectionObserver(function(es,ob){if(es[0].isIntersecting){ob.disconnect();setup();draw();}},{threshold:0.2}).observe(cv);
}else{setup();draw();}
window.addEventListener('resize',function(){setup();draw();});
})();
</script>
<figcaption>Dashed: a single, clean Pareto population's mean residual life, the simple V-shape a naive model assumes, falling to a minimum at the Pareto minimum and rising forever after. Solid: the same quantity under the three-component mixture worked above, computed densely at every elapsed time. It shows the shape the five-point table only hints at: four reversals, marked, before the curve finally settles into decline. The two curves share the same axes and units, and only the population underneath differs.</figcaption>
</div>

Four reversals in a quantity a real system would use to decide whether a task is still worth waiting on. This post's property 1 rests on an assumption named here and left open: that a real fleet's heavy traffic is close enough to unimodal for that kind of machinery to apply as stated. A fleet splintered enough to break it needs measuring, with a multimodal check on the empirical duration distribution beyond a tail-index estimate.

{% mermaid() %}
flowchart TD
    A["Does the workload have<br/>ingress blindness?<br/>(cost unknown until completion)"] -->|No| Z1["Ordinary scheduling problem:<br/>admission control on cost works"]
    A -->|Yes| B["Can a running task<br/>be preempted or evicted?"]
    B -->|Yes| Z2["Ingress blindness alone:<br/>known mitigations apply, no need<br/>for this series' machinery"]
    B -->|No| C["Does the workload need<br/>shared-memory locality?<br/>(no horizontal escape)"]
    C -->|No| Z3["Ingress blindness + non-preemption:<br/>Proposition A's territory,<br/>but sharding can spread the risk"]
    C -->|Yes| D["All three Blood Oath properties hold."]
    D --> E["Proposition A applies: no admission<br/>algorithm can bound the loss.<br/>Stop looking for a smarter rule.<br/>The fix has to be structural."]
{% end %}
*Three questions to check against a real workload: whether it hits all three Blood Oath properties at once, or drops out early into a cheaper, conventional fix.*

The checks below follow from the two results. Proposition 0 is about capacity: a better-tuned number helps only when the tail behind it was estimated. Proposition A is about algorithms, and it rules out a cleverer admission rule altogether. Before trusting either instinct on a real system, run the checks this post derived.

* **Was {% katex() %}Q{% end %} fit against the real tail?** Pull the distribution your current {% katex() %}Q{% end %} was fit against. Was tail weight ever estimated, beyond mean and variance, or was {% katex() %}Q{% end %} implicitly fit under a light-tailed assumption nobody stated out loud? If nobody can answer that, assume the light-tailed case and treat the current {% katex() %}Q{% end %} as a guess wearing the robust answer's clothing.
* **Does the workload actually have all three Blood Oath properties, or only some?** Ingress blindness alone is an ordinary scheduling problem with known mitigations. Ingress blindness plus non-preemption is Proposition A's territory. All three together, including the locality lock ruling out horizontal escape, is the specific combination this post's entire argument turns on.
* **If all three hold:** stop looking for a smarter admission rule. Proposition A already proved none exists, so a structural fix, changing what is allowed to happen to a running task, is the only category left.
* **If only one or two hold:** the fix may be cheaper than this series' full machinery. A workload with ingress blindness, but where preemption is available *and* the task's accumulated state can genuinely be relocated instead of only discarded, needs none of Proposition A's response. Computing that cheaper fix properly is a different, strictly easier problem than the one this post's non-preemptive machinery solves.

Exactly where this post's case study crossed from ordinary sedimentation into an incident, and what a structural response actually costs to run, are questions this post leaves open. Which of these checks your own system fails is worth settling before those questions matter.

## What This Post Actually Proved

Two separate theorems, and they have to stay separate. Proposition 0 is about a number. Given a demand distribution, however it behaves, there is a single correct capacity, and the classical machinery for finding it has never been broken. What breaks is the finite-sample habit of fitting the wrong family to the data, a mistake ordinary sampling noise makes for free and heavy tails punish specifically. The fractile itself is old: Arrow, Harris & Marschak derived it in 1951, and Das, Dhara & Natarajan showed in 2021 that its robust version is heavy-tail optimal. What this post adds is a worked measure of how much a light-tailed guess costs when the world underneath it is heavier than assumed. In the worked example the answer is 24.5% over the true optimum, checkable, from a shape error with the mean exactly right. A perfectly estimated mean cannot save you from it.

Proposition A is about something the first theorem cannot see. Once "how much capacity" becomes "which arriving task gets the capacity," a workload can acquire three properties (ingress blindness, execution immortality, locality lock) that together make a different problem. In it, no admission algorithm, however clever, can promise a bounded loss against the worst case. There is no guarantee at all, weak or strong. The gap is unbounded, verified above with an adversary that needs nothing but the freedom to keep extending whichever job is currently running.

The Constraint Sequence Framework is why both theorems had to be proven. A team that only knew Proposition 0 would respond to the case study's incident by re-fitting {% katex() %}Q{% end %}, watch the pool sediment again on the next reasoning-trace surge, and conclude the fractile needs even more margin. It would be chasing a capacity number that was never the binding constraint once a task got admitted. A team that only knew Proposition A would conclude no algorithm can help and stop looking for structural responses too. It would miss that Definition 1b's crossover time is itself a real, physical signal a non-algorithmic response could act on. Both theorems are required before "add backpressure in place of a smarter admission rule" is a conclusion. That sequencing is the Constraint Sequence Framework's point: neither result alone leads to the fix.

What this post proves is where the number stops being enough, and where no algorithm can rescue what's left. No safe number exists for a workload with all three Blood Oath properties. The adversary construction proves that claim for algorithms, and the worked fractile shows what a number fit without the tail costs, both checked with real numbers.

{% cognitive_map(root="The Newsvendor Problem Under a Heavy Tail") %}
{
  "groups": [
    {
      "theme": "Provisioning by Precedent: Where the Number Breaks",
      "c": "mint",
      "points": [
        "Provisioning by precedent, trusting a capacity number because it has always worked, is exactly the property that stops being informative the day a heavy tail finally tests it.",
        "The newsvendor formula itself was never the problem. Its closed-form optimum is correct for any demand distribution, heavy-tailed or not, given the true distribution to plug in.",
        "What actually breaks is the ordinary habit of fitting a light-tailed family to historical data, a mistake that costs nothing when the assumption happens to hold and produces a specific, checkable overpayment when it does not.",
        "Fitting an exponential to demand that is really Pareto-shaped, even using the correct mean, produces a 45 percent capacity shortfall and a 24.5 percent weighted-cost overpayment against the true optimum."
      ]
    },
    {
      "theme": "Blood Oath: Three Properties That Remove Every Lever",
      "c": "sky",
      "points": [
        "A workload exhibits the Blood Oath Constraint when three properties hold together: its true cost is unknown until completion, a running task cannot be preempted or evicted, and shared-memory locality forecloses spreading the risk across more machines.",
        "Any one or two of these properties alone still leaves a scheduler a lever. All three together remove admission control, mid-flight correction, and horizontal escape simultaneously, because the properties intersect the achievable region, which does more than shrink it.",
        "Because task duration is genuinely heavy-tailed, a task's expected remaining duration grows the longer it has already run, which makes elapsed time itself a physical signal a system can act on even while the task's true cost stays unknown.",
        "A fixed pre-admission classifier buys real, valuable lead time, but elapsed time is the only signal that keeps improving without bound, so it eventually overtakes any fixed confidence, however good that confidence started out."
      ]
    },
    {
      "theme": "No Competitive Algorithm Exists",
      "c": "peach",
      "points": [
        "Once ingress blindness and non-preemption hold together, no algorithm, however clever, can guarantee any non-trivial bound on its worst-case loss, proved by an adversary that simply keeps extending whichever job the algorithm is currently, irrevocably running.",
        "The gap between the trapped algorithm and the clairvoyant optimum grows without bound as the adversary extends the job and lengthens the queue behind it, which is exactly what having no competitive ratio means: an unbounded ratio, worse than a bad one.",
        "A pool with many slots does not dilute this result. The adversary inflates every job the algorithm starts, so each slot reproduces the single-slot instance and the ratio still grows without bound with the queue.",
        "Centralizing admission decisions with a perfect, real-time view of every node does not move this bound, because the adversary exploits not knowing a task's future duration, an information problem no amount of present-state visibility touches."
      ]
    },
    {
      "theme": "What Survives, What's Open, and Why Both Theorems Were Needed",
      "c": "rose",
      "points": [
        "Circuit breakers, rate limiters, and retry budgets each fail against this workload for a different, specific reason: none of them can undo an admission already made, only reject, throttle, or count failures this workload does not produce.",
        "A real fleet's heavy traffic is rarely one clean population. A three-component mixture can make the expected remaining duration of an already-heavy task swing through four genuine reversals, even though the coarse two-class crossover signal survives that mixture intact.",
        "Two separate theorems were both required, and <a href=\"/blog/microlearning-platform-part6-meta-framework/\">The Constraint Sequence Framework</a> is why: a team that only proves the capacity theorem keeps re-fitting a number that was never the binding constraint, while a team that only proves the impossibility theorem stops looking for the structural response elapsed time actually makes available.",
        "No safe number exists for a workload carrying all three Blood Oath properties, and what replaces the number is a structural change to what is allowed to happen to a running task, in place of a smarter admission rule computed once and defended forever."
      ]
    }
  ]
}
{% end %}
<details>
<summary>Read the Cognitive Map as plain text</summary>

**Provisioning by Precedent: Where the Number Breaks**

1. Provisioning by precedent, trusting a capacity number because it has always worked, is exactly the property that stops being informative the day a heavy tail finally tests it.
2. The newsvendor formula itself was never the problem. Its closed-form optimum is correct for any demand distribution, heavy-tailed or not, given the true distribution to plug in.
3. What actually breaks is the ordinary habit of fitting a light-tailed family to historical data, a mistake that costs nothing when the assumption happens to hold and produces a specific, checkable overpayment when it does not.
4. Fitting an exponential to demand that is really Pareto-shaped, even using the correct mean, produces a 45 percent capacity shortfall and a 24.5 percent weighted-cost overpayment against the true optimum.

**Blood Oath: Three Properties That Remove Every Lever**

5. A workload exhibits the Blood Oath Constraint when three properties hold together: its true cost is unknown until completion, a running task cannot be preempted or evicted, and shared-memory locality forecloses spreading the risk across more machines.
6. Any one or two of these properties alone still leaves a scheduler a lever. All three together remove admission control, mid-flight correction, and horizontal escape simultaneously, because the properties intersect the achievable region, which does more than shrink it.
7. Because task duration is genuinely heavy-tailed, a task's expected remaining duration grows the longer it has already run, which makes elapsed time itself a physical signal a system can act on even while the task's true cost stays unknown.
8. A fixed pre-admission classifier buys real, valuable lead time, but elapsed time is the only signal that keeps improving without bound, so it eventually overtakes any fixed confidence, however good that confidence started out.

**No Competitive Algorithm Exists**

9. Once ingress blindness and non-preemption hold together, no algorithm, however clever, can guarantee any non-trivial bound on its worst-case loss, proved by an adversary that simply keeps extending whichever job the algorithm is currently, irrevocably running.
10. The gap between the trapped algorithm and the clairvoyant optimum grows without bound as the adversary extends the job and lengthens the queue behind it, which is exactly what having no competitive ratio means: an unbounded ratio, worse than a bad one.
11. A pool with many slots does not dilute this result. The adversary inflates every job the algorithm starts, so each slot reproduces the single-slot instance and the ratio still grows without bound with the queue.
12. Centralizing admission decisions with a perfect, real-time view of every node does not move this bound, because the adversary exploits not knowing a task's future duration, an information problem no amount of present-state visibility touches.

**What Survives, What's Open, and Why Both Theorems Were Needed**

13. Circuit breakers, rate limiters, and retry budgets each fail against this workload for a different, specific reason: none of them can undo an admission already made, only reject, throttle, or count failures this workload does not produce.
14. A real fleet's heavy traffic is rarely one clean population. A three-component mixture can make the expected remaining duration of an already-heavy task swing through four genuine reversals, even though the coarse two-class crossover signal survives that mixture intact.
15. Two separate theorems were both required, and The Constraint Sequence Framework is why: a team that only proves the capacity theorem keeps re-fitting a number that was never the binding constraint, while a team that only proves the impossibility theorem stops looking for the structural response elapsed time actually makes available.
16. No safe number exists for a workload carrying all three Blood Oath properties, and what replaces the number is a structural change to what is allowed to happen to a running task, in place of a smarter admission rule computed once and defended forever.

</details>

---
<sup>[1]</sup> Arrow, K.J., Harris, T. & Marschak, J. (1951). *Optimal Inventory Policy.* Econometrica, 19(3), 250–272.

<sup>[2]</sup> Das, B., Dhara, A. & Natarajan, K. (2021). *On the Heavy-Tail Behavior of the Distributionally Robust Newsvendor.* Operations Research, 69(4), 1077–1099.

<sup>[3]</sup> Harchol-Balter, M. & Downey, A.B. (1997). *Exploiting Process Lifetime Distributions for Dynamic Load Balancing.* ACM Transactions on Computer Systems, 15(3), 253–285.

<sup>[4]</sup> Kwon, W., Li, Z., Zhuang, S., Sheng, Y., Zheng, L., Yu, C.H., Gonzalez, J.E., Zhang, H. & Stoica, I. (2023). *Efficient Memory Management for Large Language Model Serving with PagedAttention.* Proceedings of the 29th Symposium on Operating Systems Principles (SOSP 2023).

<sup>[5]</sup> Jiao, L., Gao, C., Yang, Y., Zhou, C., Huang, Y., Chen, X. & Li, Y. (2025). *Analyzing and Modeling LLM Response Lengths with Extreme Value Theory: Anchoring Effects and Hybrid Distributions.* Proceedings of the 2025 Conference on Empirical Methods in Natural Language Processing (EMNLP), 32992–33002.

<sup>[6]</sup> Lindermayr, A. & Megow, N. (2022). *Permutation Predictions for Non-Clairvoyant Scheduling.* Proceedings of the 34th ACM Symposium on Parallelism in Algorithms and Architectures (SPAA 2022), 357–368.

<sup>[7]</sup> Motwani, R., Phillips, S. & Torng, E. (1994). *Nonclairvoyant scheduling.* Theoretical Computer Science, 130(1), 17–47.

<sup>[8]</sup> Little, J.D.C. (1961). *A Proof for the Queuing Formula: L = λW.* Operations Research, 9(3), 383–387.

