+++
authors = ["Yuriy Polyulya"]
title = "The Trigger to Stop Simulating"
description = "When does more simulation stop paying, and building the fix become overdue? The decision can be read as a bounded premium paid once for the right to survive an open-ended, heavy-tailed cost, and the threshold follows from that. At the base discount rate every tail weight examined in the series clears it, though the lightest tail's margin depends on that rate in a way the heavier tails' margins do not."
date = 2026-09-27
updated = 2026-12-22
slug = "cost-of-knowing-part4-the-trigger-to-stop-simulating"
draft = false

[taxonomies]
tags = ["distributed-systems", "control-theory", "systems-thinking", "queueing-theory", "decision-making"]
series = ["cost-of-knowing"]

[extra]
toc = false
series_order = 4
series_title = "The Cost of Knowing: Dual Control, Bounded Probing, and the Limits of Forward Simulation"
series_description = """<div class="series-lede">More simulation says little about conditions nobody has simulated yet.</div>A simulator validated against history has never once been wrong about the past, which is why its clean result is so easy to mistake for evidence. This series asks when to stop simulating and start learning from live operation. Each part takes one step of that decision and ends by naming the condition under which its own recommendation reverses."""
+++

[Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) closed by naming the exact question this series has owed since its first page. Exploring costs less than not exploring. A probe engineered correctly costs less than one built to repeat the original mistake. A boundary drawn once costs less than review paid forever. Given all three, exactly when does the model stop being the cheaper choice and the probe become the required one? This post answers that question. The kind of question comes first, before the mathematics that answers it.

<div class="recap-box">
<span class="recap-label">Argument so far</span>
<ul>
<li><strong><a href="/blog/cost-of-knowing-part1-the-simulation-singularity/">The Simulation Singularity</a>'s Proposition 1.</strong> Refusing to explore an unknown environment leaves the cost of not knowing it in place, and that cost compounds silently until an incident collects the bill. This measured the cost of never exploring as a probability of eventually being wrong.</li>
<li><strong><a href="/blog/cost-of-knowing-part2-dual-control-and-the-weaponized-probe/">Dual Control and the Weaponized Probe</a>'s Proposition 2.</strong> When parameters are unknown and a control action also changes what can be learned about them, that action has to regulate and explore at once. Cyclic Adaptive Regulation makes that continuous, the shape TCP BBR already runs at internet scale, and buys the right to build a safe, perpetual probe.</li>
<li><strong><a href="/blog/cost-of-knowing-part3-safe-in-probability-not-in-size/">Safe in Probability, Not in Size</a>'s Definition 3 and Corollary 1.</strong> Once the probe exists, a discrete-time stochastic control barrier function bounds how often it can leave a declared safe region. A CVaR extension bounds how bad it can get when it does. That covered existence and severity.</li>
<li><strong>What this post asks next.</strong> Given that the mechanism exists and is bounded safely, exactly when does the case for building it flip from prudent patience into active negligence? This post is about timing, the one question the first three left open.</li>
</ul>
</div>

**Notation used in this post.** Where:

- {% katex() %}I{% end %} is the exercise cost, bound to {% katex() %}B{% end %} from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md)
- {% katex() %}V{% end %} is the present value of the avoided-cost flow, modeled as geometric Brownian motion, and {% katex() %}V^\ast{% end %} is the threshold this post derives
- {% katex() %}\mu{% end %} is {% katex() %}V{% end %}'s drift, renamed from the primary source's {% katex() %}\alpha{% end %} to avoid colliding with the two uses of that letter in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- {% katex() %}\sigma{% end %} is {% katex() %}V{% end %}'s volatility, derived from {% katex() %}\lambda{% end %} below, a different quantity from {% katex() %}\sigma{% end %} in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md), that post's Universal Scalability Law contention parameter
- {% katex() %}r{% end %} is the discount rate
- {% katex() %}\beta{% end %} is the characteristic equation's positive root, the elasticity parameter setting how far {% katex() %}V^\ast{% end %} sits above {% katex() %}I{% end %}
- {% katex() %}W(V){% end %} is the option-value function, deliberately not {% katex() %}F{% end %}, the safety-filter signature in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- {% katex() %}\lambda{% end %} is this series' locked annual regime-shift arrival rate, and {% katex() %}p{% end %} is the daily probability in [The Simulation Singularity](@/blog/2026-09-13/index.md) that {% katex() %}\lambda{% end %} converts from
- {% katex() %}c_{\text{maint}}{% end %} and {% katex() %}c_{\text{test}}{% end %} are the maintenance and one-shot-test costs from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), unchanged quantities carried under their series-wide names
- B · Bound, F · Fit and E · Estimate are the tags on claims: a proof or a cited fact, a judgment or approximation the text argues for, and a worked example computed from the model

## Timing, the Question Left Open

After [The Simulation Singularity](@/blog/2026-09-13/index.md), [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) and [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md), it would be easy to mistake this post for a fourth attempt at a case this series already made. The progression, stated once:

[The Simulation Singularity](@/blog/2026-09-13/index.md) computed the penalty of never exploring at all. A frozen policy, validated only against its history, pays an unbounded, compounding cost the moment the true environment departs from what was simulated. That cost is measured in the probability of eventually being wrong, regardless of how fast the wrongness arrives. [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) bounded the blast radius of a probe that is already running. Given that the mechanism exists and is safe by Definition 3's probability bound, the question became how bad one excursion can get. That is a magnitude bound layered on top of a probability bound that was never built to see it.

This post's question is timing, and it leaves existence and severity to the earlier parts. It asks for the threshold at which the case for building Cyclic Adaptive Regulation flips from prudent patience into active negligence. [The Simulation Singularity](@/blog/2026-09-13/index.md) already answered whether, and [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) already answered how safely. What is left is a when question. It is an optimal-stopping problem with an unusual shape. Here the acting is the investment itself, building the mechanism, and waiting is what a rational team keeps doing, correctly, until the threshold arrives.

The direction matters. This is the decision to build a safeguard that does not exist yet, and retiring one that already does is a separate decision. A team deciding when it becomes safe to switch off an already-running, already-safe probe is answering a different question, an abandonment option in place of an investment option. This post leaves that one open, and its machinery answers only the investment question.

## The Team That Read This Series and Did Nothing Yet

Take a version of the platform team that has read this series' advice and has not acted on it. That is a more common outcome than either extreme this series has compared so far. It has not shipped the Cyclic Adaptive Regulation policy from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md). It has also not suffered a second correlated-retry incident since the one [The Simulation Singularity](@/blog/2026-09-13/index.md) opened with. Six months have passed since that postmortem. The dashboard is green. The historical window, now half a year longer than the one that missed the regime the first time, still shows nothing resembling the burst that started this series.

A reasonable engineering leader looks at that record and asks the question every quiet system eventually earns. Why spend the locked estimate from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), 480 engineer-hours or three engineer-months, building a safeguard against a regime that does not appear to occur? This team's recent sample says it does not.

This series derived that question once already, under a different subject. It is the diagnosis of [The Simulation Singularity](@/blog/2026-09-13/index.md), recurring one level up. A quiet historical window was never evidence the regime could not occur. It was only evidence that a window too narrow to contain it had not yet ended, Definition 1's Modeling Tax, paid again. This time the payer is a team trusting its six months without the fix, where before it was a simulator trusting its history. Reading an absence of incidents as safety is congruence again, agreement with a track record that nothing has yet forced to disagree.

In a real quarterly planning cycle, this question rarely sounds like a statistics debate. It sounds like a roadmap review where three engineer-months against an admission-control layer that has not caused a visible problem in six months loses, politely, to two features. Those two features already have a customer's name attached to them. Nobody in that room is wrong about anything they can see. The customer's name is real. The three engineer-months are real.

What is missing from the room is the one thing a quiet dashboard cannot supply: a number for what the team is holding. That number has to be worked out the way the two competing features' were, in the same currency, against the same planning horizon. This post supplies that missing line item, which does more work than a moral argument that safety matters more than features. The line item sits inside a comparison that already happens every quarter, whether or not anyone writes the missing number down.

## The Right, Not the Obligation

Valuing this decision means stating it precisely.

Building Cyclic Adaptive Regulation costs a known, bounded amount up front, {% katex() %}B{% end %} from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md). In exchange, it buys the right, with no obligation, to detect and survive whatever the next correlated-retry regime turns out to cost. The severity table in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) already showed that cost is heavy-tailed. In the heaviest tail it modeled, the worst of two million sampled excursions ran to nearly two million times a typical one, and the tail has no fixed bound. The structure is a known, bounded premium, paid once, in exchange for an open-ended, asymmetric payoff realized only if a specific, uncertain event occurs. That is the structure of a financial call option, and real options theory, the machinery built to value it, applies here directly.

<div class="pull-quote">This is a call option, not an analogy to one.</div>

Two cases would make that claim false. The option framing would not apply if the payoff from having built the mechanism were bounded and certain. Nor would it apply if the cost of building it varied with when the team chose to act. That fixed cost is {% katex() %}B{% end %} from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md). In either case this post's machinery would have nothing to value. Neither condition holds in this series' running case, which is what makes the mapping exact.

Two nearby framings would each change the answer without saying so. Insurance, the framing the note below leans on for intuition, prices a *pooled* risk across many independent policyholders. There, the insurer's payout scales with how many claims arrive, unlike a single team's binary build-or-wait choice. It is a useful analogy for intuition and the wrong formal object for this post's single-team decision.

A simple decision tree, expected cost of building against expected cost of not building, computed once and compared, is naive net-present-value reasoning again. "Why the Bar Is Higher Than 'Does It Pay for Itself'" below shows that this comparison misses the option value of waiting entirely. Real options theory fits because the decision is an either-or, exercised at a time of the holder's choosing, and the payoff keeps moving while the choice is deferred. A decision tree assumes those properties away, and an insurance pool was never built to value them for one policyholder alone.

What remains is to state that object formally enough for a reviewer to check whether the team above holds an option worth exercising now. The alternative is an excuse to keep waiting, dressed up as an option. The numbers this series has already locked and verified then show where that team stands.

## The Object, Stated Formally

<span id="def-5"></span>

**Definition 5** (Real Option to Commit to Continuous Probing). The architectural value of holding the right, but not the obligation, to make the one-time engineering investment {% term(url="", def="I: the exercise cost of the option, the one-time investment that converts a passive, historically-validated policy into Cyclic Adaptive Regulation. Bound to B, the one-time cost of building the cyclic policy in Dual Control and the Weaponized Probe, in this series' running case.") %}{% katex() %}I{% end %}{% end %} that converts a passive, historically-validated policy into Cyclic Adaptive Regulation, given a known, bounded exercise cost. The payoff, from the regime shift that investment lets the system detect and survive, is open-ended and heavy-tailed.

<span id="prop-5"></span>

**Proposition 4** (Investment-Timing Trigger). Let the underlying value {% term(url="", def="V: the present value of the safety benefit from having Cyclic Adaptive Regulation already built, evaluated as a perpetuity on the net avoided-cost flow rate this series has already locked.") %}{% katex() %}V{% end %}{% end %} follow geometric Brownian motion, {% katex() %}dV = {% end %}{% term(url="", def="mu: the drift rate of V, this series' net avoided-cost flow trend. Collapses to zero under the stationarity assumption the section Binding the Variables to This Series' Own Locked Numbers states explicitly.") %}{% katex() %}\mu{% end %}{% end %}{% katex() %} V\,dt + {% end %}{% term(url="", def="sigma: the volatility of V, priced in this post from the diffusion approximation to the regime-shift arrival process, deliberately kept separate from Corollary 1's severity uncertainty.") %}{% katex() %}\sigma{% end %}{% end %}{% katex() %} V\,dz{% end %}, and let {% katex() %}I{% end %}, Definition 5's exercise cost, be fixed. The optimal exercise threshold is

{% katex(block=true) %}
V^\ast = \frac{\beta}{\beta - 1}\,I, \qquad \tfrac{1}{2}\sigma^2\beta(\beta-1) + \mu\beta - r = 0, \quad \beta > 1
{% end %}

where:

- {% term(url="", def="r: the discount rate applied to future cash flows, an ordinary finance input, outside what this series derives from its anchors.") %}{% katex() %}r{% end %}{% end %} is the discount rate
- {% term(url="", def="beta: the characteristic equation's positive root, the elasticity parameter that sets how far above the exercise cost the threshold V* sits.") %}{% katex() %}\beta{% end %}{% end %} is the equation's positive root

Waiting is individually rational below {% katex() %}V^\ast{% end %}, and investing is individually rational at or above it{{ cite(ref="1", title="McDonald, R. & Siegel, D. (1986). The Value of Waiting to Invest, Quarterly Journal of Economics, 101(4), 707-727") }}.

- {{ layer(n=1, type="Bound", id="the-characteristic-equation-a") }}The characteristic equation and the threshold's functional form are McDonald and Siegel's exact result. The NBER working-paper text states the same setup, using the primary source's symbol {% katex() %}\alpha{% end %} for the drift: {% katex() %}dV = \alpha V\,dt + \sigma V\,dz{% end %}, {% katex() %}\tfrac{1}{2}\sigma^2\beta(\beta-1)+\alpha\beta-r=0{% end %}, {% katex() %}V^\ast=[\beta/(\beta-1)]I{% end %}. Dixit and Pindyck's textbook treatment derives the same equation under different variable names{{ cite(ref="10", title="Dixit, A.K. & Pindyck, R.S. (1994). Investment under Uncertainty, Princeton University Press") }}.
  This post renames that drift term {% katex() %}\mu{% end %} in place of {% katex() %}\alpha{% end %}, because {% katex() %}\alpha{% end %} already names two different quantities in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md), the Pareto tail-weight and, as {% katex() %}\alpha_0{% end %}, a class-{% katex() %}\mathcal{K}{% end %} function. A third meaning for the same symbol is the kind of collision this series has caught and fixed before. Here it would sit inside a formula that reuses the tail-weight rows of [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) directly.
  The paper's abstract reports its headline finding as a factor. In simulations of a model where both the project's benefits and its cost are stochastic, for reasonable parameter values it is optimal to wait until benefits are twice the investment cost. As an illustration only, plugging {% katex() %}r=0.10{% end %}, {% katex() %}\sigma=0.20{% end %}, {% katex() %}\mu=0.05{% end %} into the fixed-cost equation above gives {% katex() %}\beta\approx1.61{% end %} and a trigger multiple of {% katex() %}2.64{% end %}, the same order as that factor. Those three values are this post's choice, not parameters quoted from the paper. Every number this post reports below is this post's computation from this series' locked anchors.
- {{ layer(n=2, type="Fit", id="the-drift-term-alpha-plays") }}The drift term {% katex() %}\mu{% end %} plays the role of {% katex() %}r - \delta{% end %} in the more familiar dividend-yield presentation of the same model. This post derives {% katex() %}\mu{% end %} for this series' running case explicitly below, with no dividend yield asserted by analogy.
- {{ layer(n=3, type="Estimate", id="mapping-a-rare-discrete-reg") }}Mapping a rare, discrete regime-shift arrival onto a continuously diffusing {% katex() %}V{% end %} is a judgment call with no proof of equivalence. "Binding the Variables to This Series' Own Locked Numbers" below states exactly which property of the real arrival process this mapping preserves and which it idealizes away.

> A homeowner deciding when to buy flood insurance does not buy the instant the insurer's payout would exceed this year's premium. A rational homeowner waits until the flood risk looks bad enough that paying the premium every year from now on, forgoing whatever the premium money could otherwise earn, is worth less than the protection. {% katex() %}V^\ast{% end %} is that same waiting bar, stated for engineering hours in place of premiums. The question is "does it pay for itself by enough margin to also cover the value of the freedom to wait for better information, which committing now gives up," a stricter test than "does the safeguard pay for itself on average."

## Where the Characteristic Equation Actually Comes From

A citation of McDonald and Siegel's formula leaves open why it has the shape it has. A reader checking this post's math needs the derivation's intuition as well as its citation.

{{ layer(n=2, type="Fit", id="the-option-to-invest-has-a") }}The option to invest has a value, call it {% term(url="", def="W(V): this post's option-value function, deliberately not F, since Safe in Probability, Not in Size already gives F a specific, different meaning (the safety filter's signature, F: X times A to A). A different letter for a different object.") %}{% katex() %}W(V){% end %}{% end %}, that itself depends on the current value {% katex() %}V{% end %}. Standard optimal-stopping theory pins that function down with two boundary conditions at the threshold {% katex() %}V^\ast{% end %}:

- **Value-matching.** The option is worth exactly its exercise payoff at the moment of exercise, {% katex() %}W(V^\ast) = V^\ast - I{% end %}. This is an accounting identity: the instant the option is exercised, it becomes the asset minus its cost.
- **Smooth-pasting.** The option's value function meets that payoff *tangentially*, {% katex() %}W'(V^\ast) = 1{% end %}. If the two curves crossed at an angle, a corner, the threshold could not be optimal. Standing just on either side of a kinked crossing, a rational holder could do strictly better by exercising a moment earlier or waiting a moment longer. An optimal boundary therefore has no corner.

**The governing equation.** Between the two conditions sits one differential equation for {% katex() %}W{% end %}, {% katex() %}\tfrac{1}{2}\sigma^2 V^2 W''(V) + \mu V W'(V) - rW(V) = 0{% end %}, a direct consequence of no-arbitrage valuation of a claim on a geometric-Brownian-motion asset. The pair of boundary conditions is exactly enough to solve for both {% katex() %}W{% end %} and {% katex() %}V^\ast{% end %} together.

{{ layer(n=1, type="Bound", id="name-what-the-smooth-pasting") }}**A hidden assumption.** The smooth-pasting argument above assumes something. "A rational holder could do strictly better by exercising a moment earlier or waiting a moment longer" works because a diffusion approaches its boundary continuously. Standing right at {% katex() %}V^\ast{% end %}, waiting one more instant moves {% katex() %}V{% end %} by an infinitesimal amount, never past the boundary in one step. A jump-driven process lacks that property, and this series' regime shifts, discrete arrivals with a heavy-tailed severity, are jumps.

**Where diffusion breaks down.** Mordecki solved optimal stopping in closed form for a diffusion with jumps{{ cite(ref="2", title="Mordecki, E. (1999). Optimal Stopping for a Diffusion with Jumps, Finance and Stochastics, 3(2), 227-236") }}. With jumps, the standard smooth-pasting principle needs modification, beyond a harder proof of the same result. The option's value function need not be twice differentiable at the threshold, the way a pure-diffusion solution's is. The ordinary verification argument has to be replaced by a generalized one built for that case.

This is the mechanism behind Falsification Criterion F20 below. This post's diffusion approximation to a discrete regime-shift arrival does more than make computing {% katex() %}\sigma{% end %} convenient. It is what lets this section use the ordinary smooth-pasting argument at all. A true jump-process version of this problem would need a threshold derived Mordecki's way. The jump appendix at the end of this post measures one jump model against the closed form. No closed-form Mordecki threshold has been derived for this series' locked severity distribution.

Falsification Criterion F28 below states this as a testable claim, distinct from F20. Even a perfectly memoryless arrival process, the condition F20 tests, leaves smooth-pasting exposed to the jump-versus-creep distinction named here.

**Solving the pair.** The differential equation's solutions have the form {% katex() %}KV^\beta{% end %}. Substituting that form back in turns the differential equation into the characteristic equation Proposition 4 states, {% katex() %}\tfrac{1}{2}\sigma^2\beta(\beta-1)+\mu\beta-r=0{% end %}. The equation becomes algebraic because the functional form of {% katex() %}W{% end %} is known before the boundary conditions are applied. That leaves two unknowns, {% katex() %}K{% end %} and {% katex() %}V^\ast{% end %}. Value-matching and smooth-pasting are two equations in exactly those two unknowns, with no free parameter left over. In that sense the threshold is derived, with no number chosen in advance.

{{ layer(n=3, type="Estimate", id="verify-the-tangency-conditi") }}**Checking the tangency.** The tangency condition has a checkable consequence. Because {% katex() %}W{% end %} meets its payoff tangentially at {% katex() %}V^\ast{% end %}, with no corner, the expected payoff from exercising near the true optimum should be nearly flat. That flatness holds in a small neighborhood around it, a first-order condition's signature. Near a maximum, small deviations cost second-order amounts.

<div style="margin:1.5em 0;">
<canvas id="chart-tangency" aria-label="A chart with one curve: how much better waiting is than building now, in engineer-hours, against V, what having the safeguard already built is worth today. The curve starts at 480 when V is zero, falls to 268 at V equals 480, the build cost, where the safeguard first pays for itself, and keeps falling to zero at the threshold V star, about 2,625 engineer-hours. It lands on zero smoothly, with no corner. Everything left of V star is marked wait and everything right of it is marked build." style="width:100%; height:340px; border:1px solid #e0e0e0; border-radius:4px; background:#fff; display:block;"></canvas>
<script>
(function(){
var cv=document.getElementById('chart-tangency');
if(!cv)return;
var ctx=cv.getContext('2d');
var I=480,beta=1.2237299763815301,Vstar=2625.4433945920987,K=0.14039003141168974;
var Vmax=3400,Ymax=520,N=240;
var INK='#263238',GREY='#607d8b',ORANGE='#e07b39',GREEN='#2e7d32';
var W=0,H=0,narrow=false,L=46,R=18,T=62,B=58,started=false;
function adv(v){return v<Vstar?K*Math.pow(v,beta)-(v-I):0;}
function px(v){return L+(v/Vmax)*(W-L-R);}
function py(y){return T+(1-y/Ymax)*(H-T-B);}
function txt(t,x,y){ctx.fillText(t,Math.round(x),Math.round(y));}
function fit(t,maxW,size,style){var s=size;ctx.font=style.replace('%',s);while(s>8&&ctx.measureText(t).width>maxW){s--;ctx.font=style.replace('%',s);}return s;}
function num(v){return Math.round(v).toLocaleString('en-US');}
function setup(){
W=cv.clientWidth;narrow=W<560;H=narrow?320:340;
cv.style.height=H+'px';
if(cv.clientHeight&&cv.clientHeight!==H){cv.style.height=(2*H-cv.clientHeight)+'px';}
var dpr=window.devicePixelRatio||1;
cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);
}
function draw(){
if(!started)return;
var i,x0=L,x1=W-R,y0=T,y1=H-B,xs=px(Vstar),xi=px(I);
ctx.clearRect(0,0,W,H);
ctx.fillStyle='rgba(46,125,50,0.10)';ctx.fillRect(xs,y0-22,x1-xs,y1-y0+22);
ctx.fillStyle=INK;ctx.textAlign='left';ctx.textBaseline='alphabetic';
var ttl=narrow?'HOW MUCH BETTER WAITING IS THAN BUILDING NOW':'HOW MUCH BETTER WAITING IS THAN BUILDING NOW  (engineer-hours)';
fit(ttl,W-L-R,11,'bold %px sans-serif');txt(ttl,L,20);
ctx.font='bold 14px sans-serif';
ctx.fillStyle=ORANGE;txt('WAIT',x0+8,y0-4);
ctx.fillStyle=GREEN;txt('BUILD',xs+8,y0-4);
var yt=[0,250,500];
ctx.font='11px sans-serif';ctx.lineWidth=1;
for(i=0;i<yt.length;i++){
ctx.strokeStyle=i===0?'#b0bec5':'#eceff1';ctx.beginPath();ctx.moveTo(x0,Math.round(py(yt[i]))+0.5);ctx.lineTo(x1,Math.round(py(yt[i]))+0.5);ctx.stroke();
ctx.fillStyle=GREY;ctx.textAlign='right';ctx.textBaseline='middle';txt(String(yt[i]),x0-8,py(yt[i]));
}
ctx.beginPath();ctx.moveTo(x0,y1);
for(i=0;i<=N;i++){var u=i/N*Vstar;ctx.lineTo(px(u),py(adv(u)));}
ctx.lineTo(xs,y1);ctx.closePath();ctx.fillStyle='rgba(224,123,57,0.20)';ctx.fill();
ctx.strokeStyle=ORANGE;ctx.lineWidth=3;ctx.lineJoin='round';ctx.beginPath();
for(i=0;i<=N;i++){var u2=i/N*Vstar;if(i===0)ctx.moveTo(px(u2),py(adv(u2)));else ctx.lineTo(px(u2),py(adv(u2)));}
ctx.stroke();
ctx.strokeStyle=GREEN;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(xs,y1);ctx.lineTo(x1,y1);ctx.stroke();
ctx.strokeStyle=GREY;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(xi,y1);ctx.lineTo(xi,y1+6);ctx.stroke();
ctx.strokeStyle=GREEN;ctx.beginPath();ctx.moveTo(xs,y1);ctx.lineTo(xs,y1+6);ctx.stroke();
ctx.textBaseline='top';ctx.font='bold 11px sans-serif';
ctx.fillStyle=GREY;ctx.textAlign='left';txt('480',xi-9,y1+9);
ctx.font='11px sans-serif';txt(narrow?'build cost':'build cost: it pays for itself from here',xi-9,y1+23);
ctx.fillStyle=GREEN;ctx.font='bold 11px sans-serif';ctx.textAlign=narrow?'right':'center';txt('2,625',narrow?xs+14:xs,y1+9);
ctx.font='11px sans-serif';txt(narrow?'threshold V*':'threshold V*: build from here',narrow?xs+14:xs,y1+23);
ctx.fillStyle=GREY;ctx.textAlign='left';txt('0',x0-3,y1+9);
if(!narrow){ctx.fillStyle=GREEN;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.font='11px sans-serif';
txt('lands on zero',xs+10,y1-30);txt('with no corner',xs+10,y1-15);}
var MARK=[[0,'480','if the safeguard were worth nothing'],[I,'268','when it first pays for itself'],[Vstar,'0','at the threshold']];
for(i=0;i<3;i++){
var X=px(MARK[i][0]),Y=py(adv(MARK[i][0]));
ctx.fillStyle='#fff';ctx.strokeStyle=i===2?GREEN:ORANGE;ctx.lineWidth=3;ctx.beginPath();ctx.arc(X,Y,6,0,6.2832);ctx.fill();ctx.stroke();
if(i===2)continue;
ctx.textAlign='left';ctx.textBaseline='alphabetic';
ctx.fillStyle='#b85c1e';ctx.font='bold 14px sans-serif';txt(MARK[i][1],X+12,Y+2);
var nw=ctx.measureText(MARK[i][1]).width;
ctx.fillStyle=GREY;fit(MARK[i][2],x1-X-22-nw,11,'%px sans-serif');txt(MARK[i][2],X+18+nw,Y+2);
}
}
function start(){if(cv.clientWidth<10){requestAnimationFrame(start);return;}started=true;setup();draw();}
if('IntersectionObserver' in window){
new IntersectionObserver(function(es,ob){if(es[0].isIntersecting){ob.disconnect();start();}},{threshold:0.1}).observe(cv);
}else{start();}
window.addEventListener('resize',function(){if(started){setup();draw();}});
})();
</script>
<figcaption>The advantage of waiting over building now shrinks as the safeguard becomes more valuable. It reaches zero at V* ≈ 2,625 engineer-hours, more than five times the 480-hour build cost, and it lands there smoothly, with no corner. That smooth landing is the tangency Proposition 4's derivation depends on, and the flatness the table below tests.</figcaption>
</div>

A Monte Carlo simulation of the actual stopping problem, independent of the closed-form solution, checks this directly. Simulate {% katex() %}V(t){% end %} as the geometric Brownian motion Proposition 4 assumes, using this series' locked {% katex() %}\sigma{% end %} and the zero-drift case. Compare the expected discounted payoff from exercising at several candidate thresholds bracketing the closed-form {% katex() %}V^\ast{% end %}. Every candidate uses the same simulated paths, which keeps the comparison low-noise.

<div class="illustrative">

| Candidate threshold ({% katex() %}\times V^\ast{% end %}) | Mean discounted payoff (1,000,000 paths, common random numbers) |
|---|---|
| 0.70x | 39.00 |
| 0.85x | 39.43 |
| 0.95x | 39.47 |
| **1.00x (closed-form {% katex() %}V^\ast{% end %})** | **39.42** |
| 1.05x | 39.41 |
| 1.15x | 39.44 |
| 1.30x | 39.08 |

</div>

The simulated maximum lands at 0.95x, about 0.15 percent above the closed-form value at 1.00x. The paired difference between those two candidates is 0.06 in mean discounted payoff, computed per path under common random numbers, against a standard error of 0.05. That is about 1.1 standard errors, at most a tiny edge, and within noise of the closed form. Monthly discrete monitoring is a plausible source of even that much. A path can cross a threshold mid-month and only get scored at the next check. That lets a slightly lower threshold catch a few extra paths a continuously monitored barrier would have caught anyway. Every candidate within 5 percent of {% katex() %}V^\ast{% end %} still scores within about two-tenths of one percent of the simulated best. None of 0.85x, 0.95x, or 1.05x differs from the closed-form row by more than about 1.1 paired standard errors, at 0.12, 1.09, and 0.13 standard errors respectively. The region is broad and gently sloped, close to flat across that whole band. Only the two extremes tested, 0.70x and 1.30x, fall significantly below the closed-form row, at 3.19 and 2.57 paired standard errors. The closed-form threshold sits well inside the flat band and never measurably below the measured peak, the tangency condition's signature. This conclusion was checked across several independently seeded runs, and only differences that held up across every seed are reported here.

The closed-form threshold sits inside the shallow, near-optimal region a real optimal-stopping problem should produce. For an optimum that is flat to first order by construction, that is the strongest confirmation this kind of simulation can give.

{{ layer(n=3, type="Estimate", id="name-this-simulation-s-own") }}This simulation has limits, stated the way every worked table in this series states them. The starting value, {% katex() %}V_0=100{% end %}, sits well below every candidate threshold on purpose, to force waiting behavior. A simulation started closer to {% katex() %}V^\ast{% end %} would need a shorter horizon and would say less about the shape of the value function far from the boundary.

The hit rate at the closed-form threshold, roughly 3.4 percent of paths crossing within the 60-year simulated horizon, is a direct consequence of {% katex() %}\mu=0{% end %}. A driftless process wanders with no upward trend, so most simulated paths never reach a high threshold at all within any finite horizon. Those paths are correctly scored as zero and kept in the comparison. The low hit rate is a property of the zero-drift simplification under test, and the test itself is sound. A positive-drift run would show a higher hit rate and, by the same tangency argument, the same qualitative peak. This post has not run that version, since the zero-drift case is the one this post's locked anchors specify.

<details>
<summary>Appendix: how far does the threshold move when the process jumps?</summary>

**A jump-process appendix: how far does the threshold actually move?**

F20 and F28 name a gap that is still open. Closing it fully would mean reproducing Mordecki's generalized verification argument for this series' locked severity distribution, work this post has not attempted. What follows is smaller: a direct numerical comparison, built the same way as the flatness check above, extended to a process that jumps toward its boundary.

Take the diffusion identification from "Binding the Variables to This Series' Own Locked Numbers" below literally. That section states that {% katex() %}\sigma^2=\lambda{% end %} treats each arrival as a jump of unit relative size. Taken literally, that describes one specific process. {% katex() %}\log V{% end %} jumps by exactly {% katex() %}\pm 1{% end %} at each Poisson arrival, rate {% katex() %}\lambda{% end %}. Every jump has equal probability in either direction, and nothing continuous happens between arrivals. Rare, large moves replace frequent, small ones. A jump lands on average every {% katex() %}1/\lambda \approx 2.7{% end %} years, and each one roughly triples {% katex() %}V{% end %} or cuts it to a third.

That asymmetry needs one correction before the comparison is fair. Equal-probability jumps push {% katex() %}V{% end %} upward on average, because {% katex() %}e^{+1}{% end %} gains more than {% katex() %}e^{-1}{% end %} loses. That is a pure convexity effect with nothing to do with real drift. A small constant markdown to {% katex() %}\log V{% end %} between jumps, {% katex() %}\lambda(E[e^{\pm1}]-1) \approx 0.198{% end %} per year, cancels exactly that effect. It restores the same driftless assumption Proposition 4 makes for {% katex() %}\mu{% end %}. Nothing else about the process is fitted. The arrival rate, the jump size, and now the drift correction all come from quantities this post already locked.

Five million shared paths start from {% katex() %}V_0 = I = 480{% end %}, a low starting point like the flatness check's above, with the same common-random-numbers discipline. They produce the discounted payoff at each candidate threshold below.

<div class="illustrative">

| Candidate threshold | vs. closed-form {% katex() %}V^\ast{% end %} | Mean discounted payoff (5,000,000 paths, common random numbers) |
|---|---|---|
| 1,500h | 57% | 285.95 ± 0.27 |
| 2,100h | 80% | 290.19 ± 0.32 |
| 2,300h | 88% | 290.29 ± 0.34 |
| 2,450h | 93% | 290.01 ± 0.35 |
| **2,625h (closed-form {% katex() %}V^\ast{% end %})** | **100%** | **289.23 ± 0.37** |
| 2,800h | 107% | 288.47 ± 0.39 |
| 3,300h | 126% | 285.21 ± 0.43 |
| 4,200h | 160% | 280.79 ± 0.47 |
| 5,000h | 190% | 276.26 ± 0.50 |
| 6,000h | 229% | 270.56 ± 0.55 |

</div>

The per-threshold standard errors printed with the table cannot say whether any candidate beats the closed-form row. Every path shares the same jump sequence across thresholds, so the right comparison is the paired difference against the 2,625h row, path by path. It gives a sharper picture than the table alone. The best candidate, 2,300h, sits significantly above the closed-form row. Its mean payoff is 1.06 higher, at a paired standard error of 0.15, about 7.0 paired standard errors, large enough at five million paths to call a real effect. Its upper neighbor, 2,450h, clears the same bar at 6.9 paired standard errors, and both hold above the closed form across independent seeds. The lower neighbor, 2,100h, sits above it too, at 5.1 here, but by as little as 1.8 on other seeds, so only its direction is stable. The significant region is a band around the peak, wider than one isolated candidate. Below that band, 1,500h sits 13.2 paired standard errors below the closed-form row, already a clear effect in the other direction. Just past the closed-form row, 2,800h is also significantly below it, at 6.6 paired standard errors, clearing the conventional two-standard-error line by a wide margin. From 3,300h onward the decline keeps growing, reaching about 43.7 paired standard errors below at 6,000h. The table's maximum lands at 2,300h, about 12 percent below the closed-form 2,625h. These differences were checked across several independently seeded runs, and only the ones that held up across every seed are reported here.

Read the threshold shift first. A diffusion approaches its boundary continuously, so waiting one more instant near the optimal point costs almost nothing. The tangency condition derived above depends on that mechanism. A jump process has no such cushion. It reaches a boundary by jumping straight past it, and the payoff collected is whatever value the jump landed on. The value also falls by a factor of about three in one down-jump, so waiting near the boundary carries a lumpy downside a diffusion lacks. The table's peak sits below the closed-form value, the direction that reasoning predicts.

This run shows no second hump. Past 2,800h the mean payoff falls monotonically all the way to 6,000h, with no local maximum near 4,200h or 5,000h. A single lucky up-jump early in a path can, in principle, still clear a high threshold before discounting erodes its value, a mechanism a diffusion has no analogue for. At five million paths, that effect does not surface as a distinct second peak in this run. A different seed or a longer horizon might still find one, and this appendix reports only what this run shows.

Neither finding proves what Mordecki's generalized verification argument would prove analytically. The jump process this post's {% katex() %}\sigma^2=\lambda{% end %} convention implies has its optimum measurably below the diffusion-derived {% katex() %}V^\ast{% end %}, across a band of candidates that holds up at five million paths. Its value function is single-peaked in this run, so a second hump, the other signal F28 watches for, does not appear. The run is partial evidence toward F28's disconfirming side on where the threshold sits, and none on the shape of the value function. It covers one literal jump translation of the stated convention. It has not shown that every jump process consistent with {% katex() %}\lambda{% end %} would behave the same way, or that Mordecki's closed-form threshold lands at 2,300h.

</details>

## Binding the Variables to This Series' Own Locked Numbers

Two variables in Proposition 4, {% katex() %}\sigma{% end %} and {% katex() %}\mu{% end %}, cannot be read off a balance sheet the way {% katex() %}I{% end %} can. Both get their exact meaning stated here, once.

**Volatility, {% katex() %}\sigma{% end %}, measures timing uncertainty, apart from severity.** Definition 3 and Corollary 1 already bound the probability and the magnitude of a safe-region excursion. Routing that same heavy-tailed severity into {% katex() %}\sigma{% end %} here would double-count a risk this series already counted. It would also fail outright under this post's running case, since the heavier rows of the severity table in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) have infinite variance.

So {% katex() %}\sigma{% end %} is derived from the diffusion approximation to the regime-shift arrival process itself. That standard technique approximates a compensated Poisson process by a Brownian motion with the same variance per unit time. It grows accurate as many arrivals fall within the horizon that matters. At one arrival every few years, that condition holds only loosely, which is what the jump appendix above measures. That gives {% katex() %}\sigma^2 = \lambda{% end %}, where {% term(url="", def="lambda: this series' locked annual regime-shift arrival rate, converted from the p approx 1/1000 per production-day anchor of The Simulation Singularity, with no fresh estimate.") %}{% katex() %}\lambda{% end %}{% end %} is this series' locked annual arrival rate. That rate falls out of the same {% katex() %}p \approx 1/1000{% end %} per production-day anchor [The Simulation Singularity](@/blog/2026-09-13/index.md) already locked.

The identification is a convention with a stated justification, and no derivation backs it. A compensated Poisson process's variance per unit time is {% katex() %}\lambda{% end %} times the mean squared jump size. Equating {% katex() %}\sigma^2{% end %} to {% katex() %}\lambda{% end %} alone, therefore, treats each arrival as a jump of unit relative size. That treatment is forced here. Routing the real, heavy-tailed jump sizes into {% katex() %}\sigma{% end %} would mean {% katex() %}\lambda \cdot E[\text{jump}^2]{% end %}, a quantity the heavier severity rows make infinite. Doing so would also double-count a risk Corollary 1 already counts. What remains is a {% katex() %}\sigma{% end %} whose order of magnitude comes from the arrival rate, with the jump-size factor normalized away by construction. Falsification Criterion F20 exists to test that convention, and no volatility was measured.

One check the resulting {% katex() %}\sigma \approx 60{% end %} percent might seem to invite should be refused. Converting {% katex() %}\lambda{% end %} back into "years of passive waiting needed for 95 percent confidence of having seen the regime" reproduces the locked 8.2-year figure from [The Simulation Singularity](@/blog/2026-09-13/index.md) exactly. That reproduction validates nothing about the diffusion mapping. The 8.2-year figure is a deterministic function of {% katex() %}\lambda{% end %} alone, so any {% katex() %}\sigma{% end %} derived from {% katex() %}\lambda{% end %} by any rule would pass it. It confirms only that {% katex() %}\lambda{% end %} crossed between posts intact, a transcription check. Reading it as a modeling check would repeat the error of a check sharing an ancestor with the thing it checks. The mapping itself is tested only by F20.

**Drift, {% katex() %}\mu{% end %}, is this series' net avoided-cost flow, with no invented growth rate.** Building Cyclic Adaptive Regulation avoids an expected cost flow of {% katex() %}\lambda \cdot E[L]{% end %} per year. That flow is the mean-severity multiplier of [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) applied to the {% katex() %}L{% end %} anchor of [The Simulation Singularity](@/blog/2026-09-13/index.md), net of the ongoing maintenance cost {% katex() %}c_{\text{maint}}{% end %} from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md). Under the stated simplifying assumption that this net flow has no systematic trend, {% katex() %}\mu{% end %} collapses to {% katex() %}0{% end %}. The standard perpetuity relation then computes {% katex() %}V{% end %} directly off the flow at rate {% katex() %}r{% end %}, {% katex() %}V = (\lambda E[L] - c_{\text{maint}})/r{% end %}, with no second free parameter.

Netting {% katex() %}c_{\text{maint}}{% end %} out of the flow carries an assumption that the history in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) calls into question. Treating {% katex() %}c_{\text{maint}}{% end %} as a smooth, constant deduction models maintenance as a fungible payment that preserves the assumed benefit level however it is spent. Pay the 2 engineer-hours a month, and the flow stays.

The account of BBR's tuning history in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) has a different shape. Each of its three versions fixed one failure mode while surfacing another, a fairness pathology traded for a different one. Skipped or imperfect tuning, on this series' evidence, can do worse than shrink the avoided-cost flow by {% katex() %}c_{\text{maint}}{% end %}'s worth. It can leave a specific, active failure mode running in a system a team believes is protecting it, a stale hazard this post's perpetuity treatment has no term for.

{% katex() %}V{% end %}'s formula stays as it is, and this post proposes no replacement. {% katex() %}c_{\text{maint}}{% end %} nets out of the flow the same way whether real maintenance is smooth or lumpy, because the formula only needs the expectation.

What the formula cannot see is the asymmetry. In the account of [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), an under-maintained Cyclic Adaptive Regulation policy is specifically broken, worse than a cheaper, slightly worse version of the fully maintained one this post values. This post's {% katex() %}V{% end %} assumes a maintenance discipline nobody has verified a team will sustain. Falsification Criterion F29 below states this as its testable claim.

<div class="illustrative">

| Tail weight in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) ({% katex() %}\alpha{% end %}) | {% katex() %}E[L]{% end %} | Net flow / year | {% katex() %}V{% end %} ({% katex() %}r=5\%{% end %}) | {% katex() %}V^\ast{% end %} | Verdict |
|---|---|---|---|---|---|
| 3.0 (moderate) | 480h | 151h | 3,026h | 2,625h | Invest now, 1.15x |
| 1.5 (heavy) | 760h | 254h | 5,072h | 2,625h | Invest now, 1.93x |
| 1.1 (very heavy) | 2,360h | 838h | 16,760h | 2,625h | Invest now, 6.38x |

</div>

At this series' base rate, {% katex() %}r=5\%{% end %}, every tail weight clears its threshold, so the verdict is invest now across the board. Whether that verdict holds at a higher discount rate depends on which tail weight is in force, the next section's question. For comparison, [The Simulation Singularity](@/blog/2026-09-13/index.md) and [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) each computed a crossover, a future date past which building the fix becomes worthwhile. Under this series' locked numbers, at the base rate, that date has already passed. The heavier the tail, the further past it the team already is.

## How Much of This Survives Being Wrong About the Inputs

A verdict this clean needs a stress test before it earns trust. It faces three questions. Does "invest now" survive a higher discount rate than this series' base case of 5 percent? Does it survive relaxing the zero-drift assumption? And does it survive an actual error in the volatility estimate?

**The discount rate first, since a reviewer will press on it hardest.** Every number in this post's main verdict table above uses this series' base rate, {% katex() %}r=5\%{% end %}. Recomputing {% katex() %}V^\ast{% end %} and every tail's margin at each whole point from 5 to 10 percent gives:

<div class="illustrative">

| {% katex() %}r{% end %} | {% katex() %}V^\ast{% end %} | Moderate | Heavy | Very heavy |
|---|---|---|---|---|
| 5% | 2,625h | 1.15x | 1.93x | 6.38x |
| 6% | 2,322h | 1.09x | 1.82x | 6.02x |
| 7% | 2,103h | 1.03x | 1.72x | 5.69x |
| 8% | 1,937h | 0.98x | 1.64x | 5.41x |
| 9% | 1,807h | 0.93x | 1.56x | 5.15x |
| 10% | 1,701h | 0.89x | 1.49x | 4.93x |

</div>

The heavy and very heavy rows stay above 1.0x across the whole range this post checked. A reviewer working either one need not litigate the discount rate. The moderate row lacks that margin. Its margin crosses below 1.0x between 7 and 8 percent, and solving the crossing directly puts it at {% katex() %}r \approx 7.5\%{% end %}. Above that rate, on this series' locked anchors, the moderate tail's recommendation flips from invest now to wait. That reversal is driven by the discount rate alone, with drift and volatility held at their base-case values.

{{ layer(n=3, type="Estimate", id="relaxing-the-zero-drift-assu") }}**Drift next, evaluated at {% katex() %}r=8\%{% end %}**, the rate at which the table above already put the moderate tail on the losing side. That point is more informative to stress-test than the comfortable {% katex() %}r=5\%{% end %} base case. Let the net avoided-cost flow grow or shrink at a rate {% katex() %}m{% end %} between negative 5 and positive 5 percent a year, a wide range for a flow this series has no evidence trends at all:

<div class="illustrative">

| {% katex() %}m{% end %} | {% katex() %}V^\ast{% end %} | Moderate | Heavy | Very heavy |
|---|---|---|---|---|
| -5% | 1,344h | 0.87x | 1.45x | 4.80x |
| -2.5% | 1,569h | 0.92x | 1.54x | 5.09x |
| 0% | 1,937h | 0.98x | 1.64x | 5.41x |
| +2.5% | 2,645h | 1.04x | 1.74x | 5.76x |
| +5% | 4,547h | 1.11x | 1.86x | 6.14x |

</div>

At {% katex() %}r=8\%{% end %}, the heavy and very heavy tails clear their threshold at every drift rate checked. That range runs from a 5 percent annual shrinkage to a 5 percent annual expansion of the underlying flow. The moderate tail clears it only with real growth. It needs upward drift somewhere between 0 and 2.5 percent a year to reach 1.0x at this discount rate. A flat or shrinking flow leaves it on the wait side of its threshold. Thirty-three combinations sit in these two tables: three tail weights against six discount rates, and three tail weights against five drift rates. Every heavy or very heavy combination says invest now. The moderate tail alone flips, at {% katex() %}r \geq 7.5\%{% end %} under zero drift, or at {% katex() %}r=8\%{% end %} with drift at or below zero.

The zero-drift assumption is a real simplification. This post ran its drift sweep at {% katex() %}r=8\%{% end %} only, the table above. At the base rate, {% katex() %}r=5\%{% end %}, it checked the margins at {% katex() %}m=0{% end %}, where the moderate tail holds 1.15x and the heavier tails hold more. At {% katex() %}r=8\%{% end %}, drift is load-bearing for the moderate tail specifically, in exactly the direction the discount-rate table above already predicted.

{{ layer(n=3, type="Estimate", id="the-volatility-estimate-is-a") }}The volatility estimate behaves differently. This series derived {% katex() %}\sigma{% end %} from its locked arrival rate without measuring it, so the question is what happens if that derivation is wrong by a real margin.

Doubling {% katex() %}\sigma^2{% end %} at {% katex() %}r=5\%{% end %}, equivalent to the true arrival rate running twice as hot as the anchor in [The Simulation Singularity](@/blog/2026-09-13/index.md) implies, raises {% katex() %}V^\ast{% end %} to 4,414 hours. That exceeds the moderate tail's {% katex() %}V{% end %} of 3,026 hours and flips that one row, and only that one row, from invest now to wait. The heavy row survives 2x and flips at 4x, where {% katex() %}V^\ast{% end %} reaches 7,944 hours against the heavy row's 5,072. The very heavy row's 16,760 hours survives both.

This is stated as a breakeven. At this series' base rate {% katex() %}r=5\%{% end %}, each tail weight's net flow would have to be overestimated by this much to flip its verdict:

<div class="illustrative">

| Tail weight | Overestimate needed to flip |
|---|---|
| Moderate | 15 percent |
| Heavy | 93 percent |
| Very heavy | 538 percent |

</div>

The pattern has a cause, and it is a different mechanism from the tail-weight finding behind Corollary 1. [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) found that a heavier tail makes a probability bound alone a worse proxy for actual severity, demanding more protection.

This post's finding runs the other way for a different reason. {% katex() %}E[L]{% end %} itself grows with the tail weight, per the mean-severity multipliers in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md). That is why a heavier tail raises {% katex() %}V{% end %} directly. A larger {% katex() %}V{% end %} sitting further above a {% katex() %}V^\ast{% end %} that does not itself depend on severity leaves more room for {% katex() %}V{% end %}'s inputs to be wrong before the comparison flips. The two findings point the same way, more caution warranted as the tail gets heavier and more margin available in this post's specific verdict, through different mechanisms.

The moderate-tail verdict stays less trustworthy than the very-heavy-tail one, on three separate findings. A 15 percent overestimate of the flow flips it at the base rate. It is the only row that crosses into wait territory within the 5-to-10-percent discount-rate range this post checked, at {% katex() %}r \geq 7.5\%{% end %}. At the higher end of that range, it needs strictly positive drift to hold. A reviewer working the moderate-tail case should treat this post's recommendation as sensitive to the discount rate and the arrival-rate estimate together. That reviewer should demand both a tighter estimate of {% katex() %}\lambda{% end %} and an explicit, defended discount rate before leaning on it, the caveat the Model Scope table below states.

The heavier the running case's tail turns out to be, the less this recommendation depends on getting {% katex() %}\sigma{% end %} exactly right. That claim is narrower and stronger than a general claim that the model holds up.

## Why the Bar Is Higher Than "Does It Pay for Itself"

A sharper question remains: why does {% katex() %}V^\ast{% end %} sit so far above {% katex() %}I{% end %} in the first place? Naive net-present-value reasoning says build the mechanism the moment its expected benefit clears its cost, {% katex() %}V \geq I{% end %}, full stop. Proposition 4 instead demands {% katex() %}V \geq [\beta/(\beta-1)] I{% end %}, a strictly higher bar, and the gap between the two is not an arbitrary safety margin this post added by hand.

{{ layer(n=1, type="Bound", id="the-gap-exists-because-the") }}The gap exists because the choice to invest is a convex payoff. Jensen's inequality, {% katex() %}E[f(x)] \geq f(E[x]){% end %} for any convex {% katex() %}f{% end %}, gives exactly what that convexity is worth. A team holding the *option* to invest captures the upside if {% katex() %}V{% end %} keeps rising, and simply does not exercise if it falls. That payoff is convex in {% katex() %}V{% end %} by construction, one-sided where a linear NPV comparison is symmetric.

Uncertainty in {% katex() %}V{% end %}, the same {% katex() %}\sigma{% end %} this post derived from the regime-shift arrival process, is a pure cost only to a team already committed. To a team holding this option it is an asset. More spread in future outcomes raises the expected value of a payoff that keeps only the good half of that spread. Naive NPV reasoning throws that asset away, comparing expected value against cost as though the decision, once made, could be unmade if new information arrived. Proposition 4's threshold builds in the exact value of preserving that flexibility.

{{ layer(n=3, type="Estimate", id="the-size-of-that-premium-in") }}The size of that premium, in this post's running case, is concrete. At {% katex() %}r=5\%{% end %}, {% katex() %}V^\ast/I \approx 5.47{% end %}, and at {% katex() %}r=10\%{% end %}, {% katex() %}V^\ast/I \approx 3.54{% end %}.

A naive analyst comparing {% katex() %}V{% end %} only against {% katex() %}I=480{% end %} engineer-hours would have called every row in this post's worked table an easy yes long before the option-corrected threshold did. That analyst would have been right about the direction for the wrong reason. It is the same shape of accidental correctness [The Simulation Singularity](@/blog/2026-09-13/index.md) warned against, in its account of a clean validation pass that never actually discriminated between hypotheses.

Proposition 4 leaves the verdict unchanged here, since every row also clears the higher, option-aware bar, the very heavy row by more than six times. What it adds is a test that holds even for a case naive NPV could not distinguish from noise. The option-aware threshold accounts for the volatility a naive comparison ignores.

This result compounds with the sensitivity finding in "How Much of This Survives Being Wrong About the Inputs" above. A heavier tail raises {% katex() %}V{% end %} directly, through {% katex() %}E[L]{% end %}. Jensen's inequality is the reason the bar {% katex() %}V{% end %} has to clear does not fall by the same proportion. Here, {% katex() %}\beta{% end %} depends on {% katex() %}\sigma{% end %}, independent of the severity distribution, so a heavier tail widens the gap between {% katex() %}V{% end %} and {% katex() %}I{% end %} without correspondingly widening {% katex() %}V^\ast{% end %}. That is the arithmetic reason the very heavy tail clears its threshold by 6.38x while the moderate tail clears it by only 1.15x. It follows from the structure of the formula, whatever numbers this post locked.

## Three Crossovers, Three Questions

This series has now computed a crossover three times, in three posts, and the three are different objects.

The crossover in [The Simulation Singularity](@/blog/2026-09-13/index.md), {% katex() %}c \log N = N \cdot p \cdot L{% end %}, solved at {% katex() %}N^\ast \approx 36{% end %} production-days. It compares a logarithmically growing statistical exploration cost against a linearly growing cost of staying ignorant. It answers whether probing is worth it at all, holding the mechanism's engineering cost at a small, per-round marginal cost, {% katex() %}c{% end %}, with no one-time capital cost.

The crossover in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) uses its one-shot-test cost, {% katex() %}c_{\text{test}}{% end %} there and here alike, a name chosen specifically to avoid colliding with this post's discount rate {% katex() %}r{% end %}. It is solved at {% katex() %}N^\ast \approx 26.7{% end %} months: {% katex() %}c_{\text{test}} \cdot N{% end %} against {% katex() %}B + c_{\text{maint}} \cdot N{% end %}. It compares two affine engineering-labor cost curves, a recurring one-shot-testing cost against a one-time build plus a smaller recurring maintenance cost. It answers whether building the infrastructure is cheaper than repeatedly testing without it, treating the regime-shift risk itself as a backdrop, outside the variable being valued.

Neither crossover has a volatility term, because neither is computing the value of *waiting under uncertainty*. Both are comparing two deterministic cost curves and finding where one dips below the other, an ordinary breakeven, with no option involved.

{{ layer(n=2, type="Fit", id="this-post-s-own-crossover-i") }}This post's crossover is a different kind of object because it has a {% katex() %}\sigma{% end %}. Proposition 4 computes the value of *retaining the choice* to invest later, against committing now, under uncertainty about when the payoff arrives. It also finds the threshold past which that retained choice is worth less than exercising it.

[The Simulation Singularity](@/blog/2026-09-13/index.md) and [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) each effectively ask which deterministic path costs less over a horizon. This post asks how much flexibility itself is worth, given that the future is not deterministic, and whether that value has already been exceeded. The three crossovers answer three different questions, so they never compete. This post is the only one of the three with a volatility term. That is why a real-options treatment fits this question and would have been the wrong tool for the questions in [The Simulation Singularity](@/blog/2026-09-13/index.md) or [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md).

All three do agree in one place. All three crossovers, run on this series' locked anchors, say the same qualitative thing from three independent directions: continuing to do nothing is the expensive choice. Concretely, [The Simulation Singularity](@/blog/2026-09-13/index.md) says so in expected statistical regret. [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) says so in engineering-labor cost. This post says so in option-adjusted present value.

The three formalisms come from different disciplines and converge on one verdict, a stronger confirmation than any one of them could produce alone. It is the same standard this series has held every one of its convergent findings to, since the six-discipline synthesis in [The Simulation Singularity](@/blog/2026-09-13/index.md).

## What Changes When More Than One Team Holds This Option

Everything above values one team's decision, in isolation, the scope Definition 5 and Proposition 4 were stated for. [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) already established that this series' running case is really a fleet of controllers sharing a downstream dependency. The fleet's incentives do not automatically match the single-agent ones, the entire subject of the Stag Hunt in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md).

The same question belongs here. If several teams each hold their version of Definition 5's option, does Proposition 4's threshold still describe what any one of them should rationally do? Or does the presence of the others change the answer?

Real options theory has a literature for this question, competitive option-exercise games, and its headline result points in a specific, checkable direction. When firms hold options over the same scarce opportunity, fear of a competitor exercising first erodes the value of waiting, sometimes down to zero{{ cite(ref="3", title="Grenadier, S.R. (2002). Option Exercise Games: An Application to the Equilibrium Investment Strategies of Firms, Review of Financial Studies, 15(3), 691-721") }}. That preemption dynamic pushes exercise earlier than any single firm would choose alone.

{{ layer(n=2, type="Fit", id="name-precisely-why-that-resu") }}That result does not transfer here by assumption. This series applied the same check in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md), when it found the published multi-agent control-barrier-function literature did not cleanly fit its running case either. Grenadier's preemption games model firms competing for one scarce, exclusive prize, a single plot of land, a single market window. There, the second mover gets a strictly worse outcome than the first. Nothing about this series' running case has that shape.

One team building Cyclic Adaptive Regulation does not consume a scarce opportunity another team also wants. Each team's regime-shift risk, {% katex() %}B{% end %}, and payoff are independent line items with no competing claims on one asset. Applying Grenadier's preemption result here anyway would cite a real theorem for a question it was never built to answer, the mistake this series' citation checks exist to catch.

The structurally correct question runs the other direction, and this post names it without answering it. Suppose peer teams within one organization share incident postmortems, the ordinary case inside a single company. Then one team's decision to build the mechanism and observe what it detects produces information the other teams can act on without paying {% katex() %}B{% end %} first. That is a free-rider incentive that would raise the value of waiting relative to the single-agent case of Proposition 4.

That is the opposite direction from Grenadier's preemption result, because an information-spillover game differs in kind from a scarce-resource contest. This series does not have a verified citation mapping this specific shape onto an exact threshold correction the way Proposition 4 has one for the single-agent case. Falsification Criterion F22 below states this as a testable claim.

Whatever direction the multi-team correction eventually points, Proposition 4's threshold answers the question it was posed for: one team acting alone, unable to observe or free-ride on any peer's decision. If shared postmortems do create a free-rider incentive, that incentive raises the value of waiting. A team in such an organization should read this post's {% katex() %}V^\ast{% end %} as a floor on the threshold, which leaves the precise number unknown. That reading holds only while spillover is the dominant multi-team effect, and F22 tests it.

## A Fleet Version of This Decision Is a Different Formal Object

[The Simulation Singularity](@/blog/2026-09-13/index.md) already generalized its crossover to a fleet. It noted that ignorance cost scales linearly in the number of services, while a shared probing capability's cost is a large fixed cost amortized across however many services use it. A fleet-wide crossover therefore arrives sooner than any single service's number implies. The equivalent move here needs care, since the same arithmetic may not carry over unchanged.

{{ layer(n=2, type="Fit", id="if-cyclic-adaptive-regulati") }}Suppose Cyclic Adaptive Regulation's {% katex() %}B{% end %} decomposes into a shared component, common tooling and ensemble machinery reusable across services, and a smaller, service-specific integration cost. Then a fleet's decision is a single option to build the shared platform. That single option then unlocks {% katex() %}M{% end %} cheaper, dependent options, one per service, that could not exist before the first was exercised. Valuing {% katex() %}M{% end %} independent copies of Definition 5's option {% katex() %}M{% end %} separate times misses that dependence.

That is a compound option, an option whose own payoff is itself the right to exercise further options. It is a different formal object than Definition 5's simple option, with its established pricing literature{{ cite(ref="4", title="Geske, R. (1979). The Valuation of Compound Options, Journal of Financial Economics, 7(1), 63-81") }}.

{{ layer(n=3, type="Estimate", id="this-post-does-not-derive") }}This post does not derive a fleet-wide threshold from Geske's compound-option formula, and the citation does no work beyond naming the object. The qualitative direction can be stated without that derivation, and it points one way. A team evaluating only its own {% katex() %}B{% end %}, {% katex() %}V{% end %}, and {% katex() %}V^\ast{% end %} in isolation values the smaller, simple option correctly. It has no way to see the larger, compound option underneath it, the option on the shared platform that every other service's future decision depends on.

Compound options are, generically, worth more than the sum of the simple options they unlock, because exercising the first buys the right to exercise the rest more cheaply. A fleet that lets each service run Proposition 4's single-agent calculation independently is pricing the compound option at the value of its cheapest single branch. That systematically undervalues the shared platform investment relative to what the fleet as a whole is actually holding.

This series found the mistake once already, under a different name. The fleet-scale point in [The Simulation Singularity](@/blog/2026-09-13/index.md), that a shared capability's cost gets amortized across every service that uses it, recurs here one formal layer up. The exercise cost {% katex() %}I{% end %} is shared, and the whole option structure is compound, a distinction a per-service NPV comparison was never built to see.

This connects to "What Changes When More Than One Team Holds This Option" above, and the two findings are related without being the same claim. That section named an information-spillover incentive, one team's decision revealing evidence the others can act on for free. This section names a cost-structure incentive, one team's decision building shared infrastructure the others can then exercise more cheaply.

Both point the same direction, toward fleet-wide under-investment when each service values only its own option: free-riding teams each wait, and per-service valuations miss the shared platform. Only the compound-option effect has a citation behind it. Geske names that object, and no verified citation maps the spillover game onto a threshold. A fleet holding this decision faces two separate reasons a per-service calculation understates what the fleet as a whole should be willing to pay, one named in each section.

## The Strange Loop of Deciding Whether to Keep Simulating

Deciding whether to keep simulating is modeling work in its own right, inside the model. [The Constraint Sequence Framework](@/blog/2025-12-27/index.md) already found this shape once: optimization has no completion state, because checking whether to keep optimizing is itself optimization overhead. That is the strange loop Hofstadter described, which [The Constraint Sequence Framework](@/blog/2025-12-27/index.md#the-strange-loop) named, recurring here one layer up, in the decision to keep simulating, one level above the thing the simulations were run to answer. A loop with no completion state has one exit: an explicit stopping criterion. That is how the meta-constraint of [The Constraint Sequence Framework](@/blog/2025-12-27/index.md#the-meta-constraint) answers when to stop paying for the loop itself.

That framework's static rule stops gathering information the instant its expected value turns negative, the ordinary value-of-information calculation{{ cite(ref="5", title="Howard, R.A. (1966). Information Value Theory, IEEE Transactions on Systems Science and Cybernetics, 2(1), 22-26") }}.

{{ layer(n=2, type="Fit", id="proposition-5-is-the-identic") }}Proposition 4 can be read as the same rule in dynamic form. The value of waiting is the value of information that has not yet arrived. {% katex() %}V^\ast{% end %} is the point where that value stops covering the cost of delay. A one-shot value-of-information calculation and a continuous-time optimal-stopping threshold are answering the same question on two different clocks.

## The Decision Is a Loop

The decision this post recommends is a loop. The two sections right after this one both live on its right edge: the number nobody has in real time, and trust in the signal that would trigger a different answer.

{% mermaid() %}
flowchart LR
    classDef term fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    A["Observe telemetry:<br/>current arrival-rate and<br/>severity estimates"]:::term
    B["Compute V from this<br/>series' locked flow,<br/>net of maintenance cost"]:::term
    C["Compare V against<br/>Proposition 4's V*"]:::term
    D["Exercise: build Cyclic<br/>Adaptive Regulation now"]:::term
    E["Wait: re-observe next<br/>period, no action taken"]:::term
    A --> B --> C
    C -->|"V >= V*"| D
    C -->|"V < V*"| E
    E --> A
{% end %}

<figcaption>Figure 1: the decision this post recommends, drawn as a loop. Box C is what this post's worked table answers today, and the right edge, re-observing before acting again, is where the POMDP and ensemble-trust caveats named below live.</figcaption>

Read the loop with its limits. The right edge, re-observing before acting again, is where two caveats live. One is "The Threshold Assumes a Number Nobody Actually Has in Real Time"'s POMDP caveat. The other is "Trusting the Signal That Would Trigger a Different Answer"'s ensemble-trust caveat. Both are named in full in the two sections immediately following this one. What enters box A is telemetry with a real latency floor. It is filtered through the same regime-detection ensemble whose false-alarm rate depends on the tail, as the second of those sections shows. It is never a clean, instantaneous reading of the true state. This post's worked table answers what box C returns today, under this series' locked numbers. It certifies that this pass returns invest now by a margin wide enough to survive the errors the next two sections name, and it certifies nothing about future passes.

## The Threshold Assumes a Number Nobody Actually Has in Real Time

Proposition 4 compares {% katex() %}V{% end %} against {% katex() %}V^\ast{% end %} as though {% katex() %}V{% end %} were a number sitting on a dashboard, known exactly and instantly. That assumption matters, because this series has met this kind of idealization twice already, under two different vocabularies.

{{ layer(n=1, type="Bound", id="a-decision-rule-comparing-a") }}A decision rule comparing a state variable against a threshold, computed from a fully and instantly observable state, is a Markov decision process. The moment that state variable is instead inferred from delayed, noisy, or incomplete signals, the correct formulation is a partially observable Markov decision process, a POMDP. The difference is more than notation. A POMDP's optimal policy is a function of a belief distribution over the true state, in place of the state itself{{ cite(ref="6", title="Kaelbling, L.P., Littman, M.L. & Cassandra, A.R. (1998). Planning and Acting in Partially Observable Stochastic Domains, Artificial Intelligence, 101(1-2), 99-134") }}. That policy can differ substantially from the fully observed policy evaluated at the belief's mean.

{{ layer(n=2, type="Fit", id="this-series-has-already-loc") }}This series located the mechanism that would corrupt {% katex() %}V{% end %}'s observability twice already. First, [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) noted that a shared coordination signal takes real network round trips, bounded below by network, consensus and telemetry aggregation time. No faster implementation erases that floor to zero. Second, [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) named the same floor as PACELC's "else" branch. Even absent a partition, a distributed system trades consistency against latency continuously. A controller acting on a shared signal is always acting on a view that is at best as fresh as that floor allows.

{% katex() %}V{% end %}, as this post has defined it, is computed from {% katex() %}\lambda{% end %} and {% katex() %}E[L]{% end %}, both themselves estimated from telemetry. That telemetry is aggregated across the kind of distributed measurement pipeline those two posts noted cannot be instantaneous. A team acting on this post's threshold is, in the full accounting, acting on a stale estimate of {% katex() %}V{% end %} in place of {% katex() %}V{% end %} itself.

{{ layer(n=3, type="Estimate", id="state-what-this-costs-with") }}The cost gets the treatment [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) gave its actuator-inversion gap. A probability-theoretic threshold never accounted for a distributed-systems constraint it was not built to see. A POMDP reformulation of Proposition 4 would replace the point comparison {% katex() %}V \geq V^\ast{% end %} with a comparison against the current belief's expectation, {% katex() %}E[V \mid \text{observations so far}] \geq V^\ast{% end %}. That belief lags the true {% katex() %}V{% end %} by however stale the underlying telemetry is.

Every row in this post's worked table clears {% katex() %}V^\ast{% end %} by a margin, 1.15x at the tightest. A staleness-induced belief lag would have to be large enough to pull the moderate tail's belief below {% katex() %}V^\ast{% end %}, to change that row's verdict. This post has not measured how large a real telemetry lag would need to be to do that. The Model Scope table below states the idealization explicitly. A fully observed model is used because it is what this post's locked anchors can support, and the observability gap may still matter.

The asymmetry has the shape [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) found for probability against magnitude. Getting {% katex() %}V{% end %} slightly stale narrows the margin between {% katex() %}V{% end %} and {% katex() %}V^\ast{% end %}, a quantitative cost. Getting the underlying arrival process qualitatively wrong is a sharper kind of error, addressed next. It is the same failure mode F12 in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) names for Definition 2's ensemble.

## Trusting the Signal That Would Trigger a Different Answer

Everything above treats {% katex() %}\lambda{% end %}, this series' locked regime-shift arrival rate, as a static, ex-ante base rate, a stated scope limit. Proposition 4 as this post has used it is a one-time calculation, with no continuous updating.

A team that actually operated this way in production would not compute {% katex() %}V^\ast{% end %} once and stop watching. It would keep refining {% katex() %}\lambda{% end %} as new signal arrives. Refining {% katex() %}\lambda{% end %} in real time means running exactly the regime-detection machinery [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) built and [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) stress-tested, Definition 2's interacting-multiple-model ensemble.

{{ layer(n=1, type="Bound", id="part-3-s-own-f12-quantified") }}The IMM table in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md), the evidence behind its F12, quantified this. The same ensemble, at the same mixing probability, verified once against light-tailed noise, produces a sustained false-alarm rate of 0.03 percent under Gaussian background noise. That rate rises to 3.08 percent under a heavy tail and 12.44 percent under a very heavy one, two to three orders of magnitude worse. The only cause is heavier background noise, with no regime shift ever occurring. This post's running case lives in the heavier end of that range, the same tail weights Proposition 4's worked table already uses.

{{ layer(n=2, type="Fit", id="translate-what-an-elevated") }}An elevated false-alarm rate has a specific effect on a team trying to keep {% katex() %}\lambda{% end %} current. A false alarm reads as a regime shift that never happened. That would push a live re-estimate of {% katex() %}\lambda{% end %} upward on evidence that was actually noise, an error that pushes toward investing sooner.

The sensitivity finding above says the moderate tail's verdict flips only if {% katex() %}\lambda E[L]{% end %} is overestimated. Upward false alarms are therefore the failure mode that matters, because they could produce a false invest-now signal for the tail weight already closest to its breakeven. That is a sharper failure than a false wait signal on a case with room to spare. A missed detection, the ensemble's other error type, understates {% katex() %}\lambda{% end %}, biasing every row toward wait, and every row this post has computed already says invest regardless.

{{ layer(n=3, type="Estimate", id="this-post-does-not-resolve") }}This post leaves the tension named by F12 in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) unresolved. Whether a live implementation should trust a rising {% katex() %}\lambda{% end %}-estimate enough to accelerate an already favorable investment decision is an open question. The same signal is measurably less reliable exactly where this series' severity model says the stakes are highest. Falsification Criterion F23 below states the testable form.

This dependency puts one thing at risk and leaves another alone. This post's worked verdict, invest now across every tail weight checked, needs no live, continuously updated {% katex() %}\lambda{% end %}. It is computed from this series' locked, static anchor, so F12's tension cannot touch it. What the tension threatens is the loop diagrammed above. That loop is the mechanism by which a real team would keep that verdict current once this post's worked table stops being the freshest estimate. A reader trusting today's answer needs no resolution of F12. A reader planning to trust next year's answer, produced by the loop, does.

## The Loop Has to Notice a Regime the Model Itself Has Never Seen

Structurally, the loop diagrammed above is a regulator, observing a disturbance, Box A, and adjusting a decision, Box C to Box D or E. This series built the formal machinery for that shape in a different subsystem, three parts ago.

{{ layer(n=1, type="Bound", id="ashby-s-law-of-requisite-va") }}Ashby's Law of Requisite Variety, already load-bearing in the cybernetic parallel of [The Simulation Singularity](@/blog/2026-09-13/index.md), states a bound{{ cite(ref="7", title="Ashby, W.R. (1956). An Introduction to Cybernetics, Chapman and Hall, Chapter 11") }}. A regulator cannot drive outcome variety below the gap between the disturbance variety it faces and the variety the regulator itself commands. Applied to this post's loop, the capacity to notice a change in {% katex() %}\lambda{% end %} large enough to matter is bounded by the variety Definition 2's ensemble can resolve. The IMM table in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) measured where that resolving power runs out: a heavy tail inflates the ensemble's false-alarm rate by two to three orders of magnitude.

The same law already explained, in [The Simulation Singularity](@/blog/2026-09-13/index.md), why a validated simulator cannot certify a regime it was never shown.

{{ layer(n=2, type="Fit", id="the-loop-s-own-blind-spot-i") }}The loop's blind spot is therefore the structural limit every regulator this series has built carries, restated at the layer where investment timing gets decided. A regime shift severe enough, or novel enough in shape, to exceed what the ensemble was tuned to resolve would not register as a change in the loop's {% katex() %}\lambda{% end %}-estimate. It would look, from inside the loop, exactly like the quiet track record the team at this post's opening already mistook for safety once.

The loop this post recommends improves on no monitoring at all, and the monitoring still has limited variety. This series has insisted on that distinction since its first page, and it holds when the object being regulated is an investment decision in place of an admission-control queue.

A second, independent limit comes from a different discipline, outside cybernetics. Who computes {% katex() %}\lambda{% end %} and {% katex() %}E[L]{% end %} for Box B matters as much as how accurately the ensemble resolves them.

{{ layer(n=1, type="Bound", id="a-check-s-error-and-the-thi") }}A check's error and the thing it checks must not share the same underlying mechanism, for the check to count as independent evidence. [The Shared Ancestor Problem](@/blog/2026-09-06/index.md) states that Independence condition, and [The Simulation Singularity](@/blog/2026-09-13/index.md) used it to explain a specific failure. A simulator built from the same historical corpus as the policy it validated was never in a position to catch what that policy's training data was already missing.

The same condition applies here without modification. A team that both estimates its own {% katex() %}\lambda{% end %} and {% katex() %}E[L]{% end %} and bears the immediate cost {% katex() %}I{% end %} of acting on a high estimate has a live incentive to lean on the low end of any uncertainty in those inputs. That incentive is independent of the present-bias account in "Three Converging Verdicts Do Not Make Three Teams Act" below. The team can act in good faith and still have the problem, because the estimator and the party who pays for the estimate's conclusion are the same party. That is the shared-ancestor structure Independence was named to catch.

{{ layer(n=3, type="Estimate", id="the-honest-fix-mirrors-part") }}The fix mirrors the one in [The Simulation Singularity](@/blog/2026-09-13/index.md). An estimate of {% katex() %}\lambda{% end %} or {% katex() %}E[L]{% end %} produced by the same team deciding whether to spend {% katex() %}I{% end %} is admissible, though short of independent evidence. A reviewer signing off on this post's threshold comparison should ask who produced the inputs before trusting the comparison's output. That is the same discipline the reviewer-approval framing in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) already demanded of a safety boundary.

This post's worked numbers come from this series' locked, publicly stated anchors, independent of any team's self-reported estimate, so they escape this problem. The concern is what changes the moment a real team runs this post's comparison on its own numbers.

## The Threshold Is Congruence-Proof Only Where Its Inputs Are

Every part in this series has had to find its version of congruence, a system agreeing with itself because nothing in its construction forces it to disagree. This post has to say where its version lives, beyond what the Independence discussion above implies.

{{ layer(n=2, type="Fit", id="proposition-5-itself-is-not") }}Proposition 4 is a fixed comparison, {% katex() %}V{% end %} against {% katex() %}V^\ast{% end %}, returning whatever answer the inputs produce, with nothing in the characteristic equation bending toward the answer a reader wants. Congruence, if it exists in this post's machinery, lives where the paragraph above located it: in who produces the {% katex() %}\lambda{% end %} and {% katex() %}E[L]{% end %} the formula is fed.

A team estimating its inputs, aware in advance that a high estimate obligates it to spend {% katex() %}I{% end %}, grades its own homework on a test whose outcome it has a stake in. [The Simulation Singularity](@/blog/2026-09-13/index.md) diagnosed the same shape in a simulator validated against the history its policy was trained on, and it recurs here one layer further from the original incident.

{{ layer(n=3, type="Estimate", id="state-precisely-why-this-po") }}This post's worked table, with its 1.15x to 6.38x margins, escapes this risk while a real team's use of the checklist below might not. This post's inputs are this series' locked, published anchors, fixed before this post's conclusion was known and closed to nudging toward a preferred answer. A real team running the checklist is, by construction, both the estimator and the party whose budget the estimate spends, the exact configuration Independence rules out as evidence-worthy.

When a real team uses the formula, the team's relationship to its inputs can become congruent while the formula stays sound. The formula has no way to see that difference from the outside, the same blind spot the simulator in [The Simulation Singularity](@/blog/2026-09-13/index.md) had toward the historical corpus it was built from.

The fix is the one [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) reached for at its boundary. It is an estimate produced, or at minimum reviewed, by a party without a stake in which way the comparison comes out. An independent reviewer already plays that role for the safety boundary, and here the role extends to a boundary drawn in engineer-hours.

A team is free to run its numbers through this post's checklist. Whether the resulting {% katex() %}V{% end %} is evidence or self-agreement depends on who was in the room when the estimate was made. This post can name that question and cannot verify it from the page.

## Three Converging Verdicts Do Not Make Three Teams Act

A result this well triangulated invites a question this series has not asked yet. If the math has agreed with itself three separate times, why does the team introduced at this post's opening still need to be told any of this? The answer lies outside mathematics.

{{ layer(n=1, type="Bound", id="present-biased-discounting-a") }}Present-biased discounting is a formally characterized departure from the exponential discounting Proposition 4 assumes throughout, more precise than saying people are impatient. A quasi-hyperbolic discounter applies an ordinary rate to costs and benefits once they are already in the future. It applies an extra, steep penalty specifically to anything that has to happen now{{ cite(ref="8", title="Laibson, D. (1997). Golden Eggs and Hyperbolic Discounting, Quarterly Journal of Economics, 112(2), 443-478") }}. A certain, immediate cost gets valued far more heavily than a rational exponential discounter would value it, relative to a benefit stream arriving later.

[Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) already found this series' instance of a closely related bias, Kahneman and Tversky's loss aversion. That bias drives resistance to abandoning a familiar one-shot testing process for a better cyclic one. Present bias is a separate, independently documented bias, with a separate literature, and it bites this post's decision shape.

{{ layer(n=2, type="Fit", id="translate-what-that-bias-do") }}The bias acts on the team from this post's opening. Building Cyclic Adaptive Regulation costs {% katex() %}B{% end %} now, a certain, immediate, visible line item an engineering leader has to justify in the current planning cycle. The benefit, avoiding whatever the next correlated-retry regime costs, arrives later, uncertainly. It would show up as an absence, an incident that never happened, the kind of outcome this series' opening pages named as invisible to a team's retrospective accounting.

A present-biased decision-maker can accept this post's arithmetic fully and still delay. The bias operates on how heavily the immediate cost is weighted, even when the expected-value comparison was done correctly.

{{ layer(n=3, type="Estimate", id="state-what-this-post-s-own") }}This post's machinery handles part of that. Proposition 4 already accounts for the *rational* value of waiting, the option value that uncertainty creates. Present bias is a further, separate discount on top of that, applied by the decision-maker on top of the underlying economics. Nothing in Definition 5 or Proposition 4 corrects for it, because both assume the standard exponential discounting real options theory is built on.

This post's sensitivity analysis already showed the invest-now verdict survives the entire 5-to-10-percent discount-rate range checked for the heavy and very heavy tails. For the moderate tail, it survives up to roughly 7.5 percent. That covers a wide band of plausible market discount rates. A present-biased team holding a heavy or very heavy tail would need to be applying a *behavioral* discount rate far outside what any rational cost of capital could justify. Only past that point could this post's math be blamed for the delay. A team holding the moderate tail, by contrast, has a narrower, still-real gap between a defensible market rate and the point this post's math flips.

A team that has read this section, accepted Proposition 4's arithmetic and still not acted is demonstrating the bias this post just named, with no disagreement with anything this post claims. Whether that reads as an illustration of Laibson's finding or as an excuse for inaction depends on which side of the decision the reader is standing on.

## What Would Actually Have to Be True for Waiting to Be Correct

This post has run seven checks: sensitivity, game theory, distributed systems, behavioral economics, cybernetics, verification theory, and a Monte Carlo simulation of the stopping problem itself. Each left the base-case verdict standing, though several found where it weakens. Stacked together, those fragility findings give the worst case as well as the best one.

{{ layer(n=3, type="Estimate", id="the-single-most-exposed-com") }}The most exposed case this post has identified is the moderate tail. A 15 percent overestimate of the underlying flow flips its verdict, the smallest margin of any row in this post's worked table, per "How Much of This Survives Being Wrong About the Inputs."

A second, independent source of downward bias can land on that same row. It is the Independence-violation risk "The Threshold Is Congruence-Proof Only Where Its Inputs Are" names, a team estimating its own {% katex() %}\lambda{% end %} and {% katex() %}E[L]{% end %} while also bearing {% katex() %}I{% end %}'s cost. Ordinary motivated optimism could close a 15 percent gap. Layer present-biased discounting on top of that, and a team could clear this post's threshold on paper and still not act, for reasons "Three Converging Verdicts Do Not Make Three Teams Act" already named.

None of these three findings alone reverses this post's recommendation. Compounded, they apply to a moderate tail estimated by an interested party under ordinary organizational time pressure. They describe the conditions under which a team could be right that Proposition 4's math says invest and still never act on it. That is the gap this post has named since its opening scene, now broken into three parts.

The heavy and very heavy tail rows keep their margins even in that worst case, wide enough to absorb all three compounding effects at once and still say invest. This section's warning is for a reader whose running case sits near the moderate tail. The one case where the arithmetic alone cannot guarantee action is also the case where the underlying risk looked smallest to begin with. That is the shape congruence takes when it finds a foothold.

## What to Derive, What to Measure, What to Simulate, and When to Stop

Stopping looks different for different kinds of requirement, so the first step is to sort them. [The Governance Tax](@/blog/2026-04-16/index.md#gate-4-are-safety-constraints-satisfied) already sorted safety constraints into three tiers by how each one earns its guarantee. The same sort applies to the questions a model can answer on its own, the ones a measurement settles, and the ones only a simulation can touch.

| Kind | Where it comes from | How to settle it | When to stop | When it expires |
|---|---|---|---|---|
| Derivable | A proof, like the characteristic equation behind Proposition 4 | Derive it, with no simulation needed | At the proof | Never |
| Measured | A fitted quantity, like this series' arrival rate or severity multiplier | Measure it to a stated precision, the kind of bound [The Simulation Singularity](@/blog/2026-09-13/index.md) computes in "How Many Simulations Would Have Been Enough?" | When the estimate meets that precision | With the measurement's staleness window |
| Emergent | A regime the model was never shown, like this series' correlated-retry shift | Simulate the questions you can pose | When one more run costs more than it can teach, this post's trigger | Never fully, so switch to the bounded live probing [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) and [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) built |

Read the three rows as a sequence. A requirement earns its row by the kind of guarantee it can carry, whichever row would be cheapest to claim.

## Compute Your Own V*, a Checklist

Every finding above covers this series' running case, using anchors this series already locked. What follows is how a reader values their own. The checklist in [The Simulation Singularity](@/blog/2026-09-13/index.md), "Compute Your Own N*," named an exit condition without saying what would replace it. If no reference class exists for {% katex() %}p{% end %}, point-probability reasoning has hit its floor, and that checklist stops applying. This checklist replaces it, in the same five-step shape, for a reader running it against a real system.

1. **Confirm the option framing actually applies**, per "The Right, Not the Obligation"'s falseness condition. If the payoff from building the mechanism is bounded and certain, or if the cost of building it changes depending on when the team acts, stop here. Proposition 4 has nothing to value.
2. **Estimate {% katex() %}I{% end %}**, the one-time exercise cost, in engineer-hours or an equivalent unit, the same way [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) estimated {% katex() %}B{% end %}.
3. **Estimate {% katex() %}\lambda{% end %} and {% katex() %}E[L]{% end %}** for the specific regime this decision is about, and name, out loud, whether the same team producing these estimates also bears {% katex() %}I{% end %}'s cost, per the Independence concern above, before trusting the comparison that follows.
4. **Compute {% katex() %}V = (\lambda E[L] - c_{\text{maint}})/r{% end %}** under the zero-drift simplification, or the full perpetuity-with-growth form if F21's condition applies to your flow.
5. **Solve the characteristic equation for {% katex() %}\beta{% end %}** at your own {% katex() %}\sigma{% end %}, {% katex() %}\mu{% end %}, and {% katex() %}r{% end %}, compute {% katex() %}V^\ast = [\beta/(\beta-1)]I{% end %}, and compare. If {% katex() %}V \geq V^\ast{% end %}, waiting is no longer the cheaper choice, whatever the dashboard has been reading.

This checklist does not remove the judgment calls in steps 2 and 3, the same caution the checklist in [The Simulation Singularity](@/blog/2026-09-13/index.md) offered about its steps 2 through 4. It fixes their shape, so what remains is a specific number to defend, firmer than a feeling about whether the question deserves asking.

## Model Scope and Failure Envelope

**Claim.** Proposition 4's threshold correctly times the investment decision.
- *Assumption:* {% katex() %}V{% end %} is read as a clean, instantaneous value, with no belief inferred from delayed telemetry.
- *Failure Mode:* Real telemetry carries the physical latency floor [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) and [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) noted. A live implementation therefore compares a stale belief against {% katex() %}V^\ast{% end %}, in place of {% katex() %}V{% end %} itself, per this post's POMDP treatment above.

**Claim.** {% katex() %}\sigma{% end %}, derived from the regime-shift arrival rate, correctly captures timing uncertainty.
- *Assumption:* A compensated Poisson process at this series' locked arrival rate is well-approximated by Brownian motion.
- *Failure Mode:* The approximation grows accurate as many arrivals fall within the horizon that matters, and at this series' low locked rate, one arrival every few years, it holds only loosely. The jump appendix above runs one literal jump translation and finds its optimum about 12 percent below the closed-form {% katex() %}V^\ast{% end %}, and this post makes no claim for other jump models.

**Claim.** Modeling {% katex() %}V{% end %} as geometric Brownian motion, with McDonald and Siegel's machinery built on top of it, correctly prices the option to invest.
- *Assumption:* The avoided-cost flow {% katex() %}V{% end %} can grow without an upper limit, the same assumption that lets an ordinary GBM-priced call option's payoff be unbounded.
- *Failure Mode:* A real distributed system's avoided-cost flow cannot exceed what its hardware and network can physically clear, the kind of ceiling the Universal Scalability Law derives for throughput{{ cite(ref="9", title="Gunther, N.J. (2008). A General Theory of Computational Scalability Based on Rational Functions, arXiv:0808.1431") }}. The option on {% katex() %}V{% end %} is therefore capped in the strict sense. This post's {% katex() %}V{% end %} and {% katex() %}V^\ast{% end %} values, in the thousands of engineer-hours, sit far enough below any real fleet's physical ceiling that the cap does not bind anywhere this post computes. A team operating close enough to that ceiling for the cap to matter would need a bounded-diffusion or reflected-process variant of Proposition 4, in place of the unbounded GBM form used here.

**Claim.** The smooth-pasting condition, {% katex() %}W'(V^\ast)=1{% end %}, correctly characterizes the optimal threshold.
- *Assumption:* The process can be treated as approaching {% katex() %}V^\ast{% end %} continuously, the diffusion's property, never as a discrete arrival that can jump past it.
- *Failure Mode:* Mordecki's results show the standard smooth-pasting argument needs modification under jumps. This post has not derived what this series' locked severity distribution implies for a jump-process-aware threshold, per Falsification Criterion F28.

**Claim.** {% katex() %}V=(\lambda E[L]-c_{\text{maint}})/r{% end %} correctly values the benefit of having built Cyclic Adaptive Regulation.
- *Assumption:* Maintenance below or irregular against {% katex() %}c_{\text{maint}}{% end %} degrades the flow smoothly, the same way underpaying any ordinary recurring cost would.
- *Failure Mode:* The BBR-tuning history in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) shows real maintenance trades one failure mode for another across versions, with no smooth degradation. An under-maintained policy can be actively, specifically broken, worse than merely cheaper, a risk {% katex() %}V{% end %}'s linear netting has no term for, per Falsification Criterion F29.

**Claim.** The zero-drift simplification, {% katex() %}\mu = 0{% end %}, does not change the verdict at this series' base rate.
- *Assumption:* The net avoided-cost flow has no strong systematic trend of its own.
- *Failure Mode:* The verdict is only partly immune. This post checked the base rate at {% katex() %}\mu=0{% end %} only and ran its drift sweep at {% katex() %}r=8\%{% end %}. There the heavy and very heavy tails hold for {% katex() %}\mu{% end %} between negative and positive 5 percent a year, while the moderate tail already needs positive drift to clear its threshold. The failure mode is therefore real for the moderate tail once the discount rate rises, even inside the checked range of trends.

**Claim.** The single-agent threshold applies to the team in this post's running case.
- *Assumption:* No peer team's investment decision is observable, and no information spillover exists between teams sharing the same organization.
- *Failure Mode:* Per the multi-team discussion above, a real information spillover between teams would raise the rational wait time. This post's {% katex() %}V^\ast{% end %} would then be a lower bound on the true multi-team threshold.

**Claim.** This post's recommendation holds under reasonable input error and across discount rates.
- *Assumption:* The moderate tail's margin, 1.15x at {% katex() %}r=5\%{% end %}, is treated the same as the very heavy tail's, 6.38x.
- *Failure Mode:* The two margins differ, as this post shows above. The moderate-tail verdict flips under a 15 percent overestimate of the underlying flow at the base rate, or under a discount rate at or above roughly 7.5 percent with no input error at all. The very-heavy-tail verdict survives a 538 percent overestimate and the entire 5-to-10-percent discount-rate range at once. Applying this post's confidence uniformly across tail weights would misstate the asymmetry the breakeven table shows.

**Claim.** A real team's {% katex() %}\lambda{% end %} and {% katex() %}E[L]{% end %} estimates carry the same evidentiary weight as this post's locked anchors.
- *Assumption:* The party estimating these inputs has no stake in which way the resulting comparison comes out.
- *Failure Mode:* Per the Independence and congruence discussions above, a team that both estimates its inputs and bears {% katex() %}I{% end %}'s cost violates Independence by construction. This post's worked table is exempt only because its inputs are this series' locked, published anchors, fixed before this post's conclusion was known.

**Reversal Condition.** This post's central recommendation, that this series' running case has already crossed its investment-timing threshold at the series' base rate, reverses in three independent ways. It reverses if the net avoided-cost flow this series has locked, {% katex() %}\lambda \cdot E[L] - c_{\text{maint}}{% end %}, is shown to be overestimated by the margin the row above states for the tail weight in force. Moderate tails are far more exposed to this reversal than heavy or very heavy ones. It reverses for the moderate tail alone, with no input error required, if the discount rate actually in force is {% katex() %}r \geq 7.5\%{% end %} with a flat flow, or the net flow's drift is at or below zero at {% katex() %}r=8\%{% end %}. It also reverses, independent of both the flow estimate and the discount rate, if the option framing itself fails, per "The Right, Not the Obligation"'s falseness condition. A bounded, certain payoff, or an exercise cost that varies with timing, would mean Definition 5 does not describe this decision, and Proposition 4 would have nothing to value.

## Falsification Criteria, Continued

This post continues the series' numbering, adding ten criteria to the nineteen that [The Simulation Singularity](@/blog/2026-09-13/index.md), [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) and [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) already stated. There is one for each independently researched extension this post adds on top of Proposition 4's core result. F28 and F29 were added last, after this post's derivation was checked against the jump-diffusion optimal-stopping literature and against the maintenance-history evidence in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) respectively.

The ten assertions these criteria test, one line each:

- **F20**, The diffusion approximation is not a reasonable proxy for timing uncertainty
- **F21**, The zero-drift assumption is not innocent
- **F22**, Information spillover does not raise the rational wait time
- **F23**, The ensemble's false-alarm rate does not corrupt a live re-estimate
- **F24**, A fleet-wide version is adequately valued service by service
- **F25**, Present-biased discounting does not explain observed delay
- **F26**, The loop's Requisite-Variety limit does not track the F12 boundary in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- **F27**, A team estimating its inputs does not systematically underweight them
- **F28**, Smooth-pasting survives the jump-versus-creep distinction
- **F29**, Netting {% katex() %}c_{\text{maint}}{% end %} out of the flow adequately captures maintenance risk

<details>
<summary>The ten criteria in full</summary>

**F20 (the diffusion approximation to the arrival process is not a reasonable proxy for timing uncertainty).**
- *Condition:* the regime-shift arrival process is shown to behave in a way a compensated-Poisson-to-Brownian-motion approximation systematically mischaracterizes at this series' locked arrival rate, for instance by exhibiting clustering or serial correlation the memoryless Poisson assumption rules out by construction.
- *If confirmed:* {% katex() %}\sigma{% end %} as this post derives it is the wrong proxy for timing uncertainty. Proposition 4 would then need a jump-diffusion or other point-process-aware real-options formulation in place of the geometric-Brownian-motion form this post uses.

**F21 (the zero-drift assumption is not innocent).**
- *Condition:* the net avoided-cost flow this series has locked is shown to carry a real, non-negligible trend outside the negative-5-to-positive-5-percent range this post's sensitivity check already covers, for the heavy or very heavy tail specifically. The moderate tail's sensitivity to drift and to the discount rate is already confirmed above and does not depend on this criterion.
- *If confirmed:* {% katex() %}\mu{% end %} cannot be collapsed to zero, {% katex() %}V{% end %} must be computed from the full perpetuity-with-growth formula, {% katex() %}V=(\lambda E[L]-c_{\text{maint}})/(r-\mu){% end %}, and the invest-now verdict for the heavy and very heavy tails would need rechecking.

**F22 (information spillover between teams does not raise the rational wait time).**
- *Condition:* a fleet of teams, each holding an independent version of Definition 5's option and sharing incident postmortems the way a single organization typically does, is shown not to exhibit a free-rider incentive. Alternatively, it is shown to exhibit Grenadier's preemption dynamic instead despite the absence of a scarce, exclusive resource.
- *If confirmed:* the direction this post names in "What Changes When More Than One Team Holds This Option," that a real spillover effect would raise the single-agent threshold, would need to be reversed or withdrawn. Proposition 4's threshold could no longer be read as a floor inside a shared-postmortem organization.

**F23 (the regime-detection ensemble's heavy-tail-dependent false-alarm rate does not corrupt a live re-estimate of the arrival rate).**
- *Condition:* Definition 2's ensemble runs at the false-alarm rates [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) measured for F12, three to twelve percent under a heavy to very heavy tail against a light-tailed baseline near zero. It is shown not to bias a continuously-updated estimate of {% katex() %}\lambda{% end %} in a live implementation of the loop diagrammed above.
- *If confirmed:* the tension this post names in "Trusting the Signal That Would Trigger a Different Answer," between an already favorable investment decision and a measurably unreliable trigger signal at the tail weights this series treats as realistic, does not exist in practice. A live implementation can then trust a rising {% katex() %}\lambda{% end %}-estimate without a separate argument for heavy tails, the same resolution F12 itself was left open to receive.

**F24 (a fleet-wide version of this decision is adequately valued service by service).**
- *Condition:* {% katex() %}B{% end %} is shown not to decompose into a shared, reusable component and a smaller service-specific one. Alternatively, the compound-option structure named in "A Fleet Version of This Decision Is a Different Formal Object" is shown to add no material value over valuing each service's option independently.
- *If confirmed:* the fleet-scale correction this post names is unnecessary, and the fleet-amortization point of [The Simulation Singularity](@/blog/2026-09-13/index.md) does not extend to this post's object. A per-service application of Proposition 4 is already the correct fleet-wide answer, beyond a convenient approximation to it.

**F25 (present-biased discounting does not explain observed delay in a decision of this shape).**
- *Condition:* take engineering teams facing a decision with this post's structure, a certain, immediate cost against an uncertain, later benefit. They are shown not to exhibit present-biased delay beyond what standard exponential discounting at a defensible market rate would already predict.
- *If confirmed:* the behavioral account this post gives for why a team might accept Proposition 4's arithmetic and still not act does not hold. An observed delay would need a different explanation, organizational friction or disagreement with this post's locked anchors being the two this series has already computed elsewhere.

**F26 (the decision loop's Requisite-Variety limit does not track the F12 boundary in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)).**
- *Condition:* a regime shift is shown to register correctly in the loop's {% katex() %}\lambda{% end %}-estimate at a tail weight, or noise level, where the F12 measurement in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) predicts the ensemble should already be struggling. Conversely, the ensemble may be shown to fail well inside the range F12 already certified as reliable.
- *If confirmed:* this post's claim that the loop's blind spot is inherited directly from the measured limit in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md), with no fresh, separate estimate, would need correcting. The two findings would need to be re-derived as independent.

**F27 (a team estimating its inputs does not systematically underweight them).**
- *Condition:* teams responsible for both producing an estimate of expected regime-shift cost and bearing the immediate cost of acting on that estimate are shown not to exhibit the direction of bias the Independence condition predicts. Alternatively, they are shown to correct for it reliably through existing review processes.
- *If confirmed:* the verification-theory concern this post raises about self-estimated inputs is unfounded in practice. A reviewer would not need to weight the source of {% katex() %}\lambda{% end %} and {% katex() %}E[L]{% end %} estimates any differently than any other input to this post's comparison.

**F28 (smooth-pasting survives the jump-versus-creep distinction for this series' severity distribution).**
- *Condition:* the true, discrete-arrival regime-shift process itself, beyond its diffusion approximation, is shown to admit an optimal threshold satisfying the ordinary first-order smooth-pasting condition, {% katex() %}W'(V^\ast)=1{% end %}, for this series' locked, heavy-tailed severity distribution. Mordecki's generalized verification argument is then unnecessary, or it produces no materially different threshold.
- *If confirmed:* the diffusion approximation this post uses is a convenient proxy for timing uncertainty, the condition F20 already tests. It is also a safe stand-in for the boundary condition the entire derivation in "Where the Characteristic Equation Actually Comes From" depends on, closing the gap this post names and does not resolve. If disconfirmed, {% katex() %}V^\ast{% end %} as this post derives it is the wrong threshold, a different failure than being merely an approximate one. A jump-process-aware re-derivation, following Mordecki's construction in place of McDonald and Siegel's, would be needed before this post's verdict could be trusted at the precision it claims.
- *Partial evidence:* The "Appendix: how far does the threshold move when the process jumps?" inside "Where the Characteristic Equation Actually Comes From" above runs one literal, clearly labeled jump translation of this post's {% katex() %}\sigma^2=\lambda{% end %} convention. Its best candidate, roughly 12 percent below 2,625h, sits significantly above the closed-form row by about 7.0 paired standard errors. Its upper neighbor joins it at 6.9 paired standard errors, and its lower neighbor by a seed-dependent margin, on a value function that is single-peaked in this run. That is evidence toward disconfirmation on the threshold-location question, statistically real at this sample size, without constituting Mordecki's generalized verification argument. It is no evidence at all toward the value function's shape, which this run finds ordinary.

**F29 (netting {% katex() %}c_{\text{maint}}{% end %} out of the flow adequately captures maintenance risk).**
- *Condition:* a Cyclic Adaptive Regulation policy maintained below its assumed {% katex() %}c_{\text{maint}}{% end %}, or maintained irregularly, is shown to degrade smoothly toward the unmaintained frozen-policy case. It shows no specific, actively worse failure mode of the kind the BBR-tuning history in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) documents across its three versions.
- *If confirmed:* the flow-netting treatment {% katex() %}V=(\lambda E[L]-c_{\text{maint}})/r{% end %} adequately captures maintenance risk after all. The asymmetry this post names between an under-maintained policy and a merely cheaper one does not hold for this series' running case. If disconfirmed, {% katex() %}V{% end %} as this post computes it rests on a maintenance discipline this post has not verified. A team's real, sustained tuning capacity, beyond its own {% katex() %}\lambda{% end %} and {% katex() %}E[L]{% end %} estimates, belongs in the Independence discussion "The Threshold Is Congruence-Proof Only Where Its Inputs Are" already opened.

</details>

<details>
<summary>All twenty-nine falsification criteria in the series</summary>

- **F1**, The regret floor itself, [The Simulation Singularity](@/blog/2026-09-13/index.md)
- **F2**, The regime was actually observable, [The Simulation Singularity](@/blog/2026-09-13/index.md)
- **F3**, Refusing to explore does not compound, [The Simulation Singularity](@/blog/2026-09-13/index.md)
- **F4**, The validation choice was congruence-biased, and it mattered, [The Simulation Singularity](@/blog/2026-09-13/index.md)
- **F5**, Intractability of the dual optimum, [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md)
- **F6**, Local excitation covers global regime discovery, [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md)
- **F7**, Heavy-tail sampling limits, [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md)
- **F8**, Multi-agent coordination necessity, [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md)
- **F9**, A probability-of-excursion bound also bounds excursion magnitude, [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md)
- **F10**, The magnitude bound is unnecessary, [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- **F11**, The drain phase never actually fails in practice, [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- **F12**, The ensemble is trustworthy under heavy tails without modification, [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- **F13**, Falling back is the safer single-agent default, [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- **F14**, Mutual freezing is the unique, self-enforcing equilibrium, [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- **F15**, The fleet's tipping point sits somewhere other than a one-in-eight defection fraction, [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- **F16**, Jointly enforcing both bounds costs nothing in practice, [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- **F17**, The joint safety filter never actually loses feasibility in practice, [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- **F18**, The bootstrap window is short enough not to matter, [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- **F19**, The 1/N tail shape is not structurally required, [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md)
- **F20**, The diffusion approximation is not a reasonable proxy for timing uncertainty, this post
- **F21**, The zero-drift assumption is not innocent, this post
- **F22**, Information spillover does not raise the rational wait time, this post
- **F23**, The ensemble's false-alarm rate does not corrupt a live re-estimate, this post
- **F24**, A fleet-wide version is adequately valued service by service, this post
- **F25**, Present-biased discounting does not explain observed delay, this post
- **F26**, The loop's Requisite-Variety limit does not track the F12 boundary in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md), this post
- **F27**, A team estimating its inputs does not systematically underweight them, this post
- **F28**, Smooth-pasting survives the jump-versus-creep distinction, this post
- **F29**, Netting {% katex() %}c_{\text{maint}}{% end %} out of the flow adequately captures maintenance risk, this post

</details>

## The Property Verdict Ledger, Continued

**Real Option to Commit to Continuous Probing**

*Formal Proposition:* Definition 5, Real Option to Commit to Continuous Probing, valued by Proposition 4, Investment-Timing Trigger.

*Production Instance:* the platform team introduced at this post's opening, six months past the incident that started this series. It has not built Cyclic Adaptive Regulation and has not suffered a second correlated-retry incident. It reads its quiet track record as evidence the investment is not yet justified, and the investment loses politely to two features with a customer's name already attached, with no specific technical objection.

*Exact vs. Approximate:* The Bound layer is exact for the characteristic equation and threshold formula, as McDonald and Siegel state them, and for the Jensen's-inequality explanation of why that threshold exceeds naive net-present-value reasoning. The Fit layer is approximate for renaming the primary source's drift symbol to avoid a three-way collision with {% katex() %}\alpha{% end %} in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md). It is also approximate for treating the regime-shift arrival process as well-approximated by a diffusion, and for the fully observed idealization named in "The Threshold Assumes a Number Nobody Actually Has in Real Time." The Estimate layer is approximate for every specific number in this post's worked table, computed from this series' locked anchors. It is also approximate for the sensitivity, game-theoretic and ensemble-trust extensions, this post's constructions on top of a cited formal result.

*Verdict:* the case for building Cyclic Adaptive Regulation has already cleared a threshold stricter than naive breakeven, by a margin this post has now shown grows as the underlying tail gets heavier. Real options theory adds to the crossovers in [The Simulation Singularity](@/blog/2026-09-13/index.md) and [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) the same answer at the precision an uncertain, irreversible investment decision requires. It also adds an account of which of this post's assumptions that precision depends on.

The one combination this post can name as fragile is a moderate tail estimated by an interested party under ordinary organizational time pressure, with a defensible discount rate toward the higher end of this post's checked range. That is also the case where the underlying risk already looked smallest. It is the congruence this series opened by diagnosing, found here at the decision to build the fix, one level before trusting the fix once built.

| Discipline | What it contributes | Where it appears above |
|---|---|---|
| Probability and decision theory | Supplies the geometric-Brownian-motion investment-timing model and its characteristic equation, the Jensen's-inequality explanation for why the resulting threshold exceeds naive net-present-value reasoning, and the sensitivity analysis distinguishing which of this post's simplifications are load-bearing for the verdict's direction and which are not | McDonald & Siegel, Definition 5, Proposition 4, "How Much of This Survives Being Wrong About the Inputs" and "Why the Bar Is Higher Than 'Does It Pay for Itself'" |
| Game theory and decision theory | Names the correct category for a multi-team version of this decision, an information-spillover game unlike a scarce-resource preemption contest, states why the published preemption-game literature does not transfer here despite a surface resemblance, and names the compound-option structure a fleet-wide version of this decision actually has, extending the fleet-amortization point of [The Simulation Singularity](@/blog/2026-09-13/index.md) one formal layer up | Grenadier, Geske, "What Changes When More Than One Team Holds This Option" and "A Fleet Version of This Decision Is a Different Formal Object" |
| Distributed systems engineering | Names the partially observable formulation this post's fully observed model idealizes away, ties the resulting staleness to the physical latency floor [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) and [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) noted, and states the margin by which this post's worked table absorbs that idealization | Kaelbling, Littman & Cassandra and "The Threshold Assumes a Number Nobody Actually Has in Real Time" |
| Control theory and cybernetics | Supplies the regime-detection ensemble whose heavy-tail-dependent false-alarm rate, already measured in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md), is shown here to bear directly on whether a live, continuously re-estimated version of this post's threshold can trust its input signal | Definition 2, reused from [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), Falsification Criterion F12, reused from [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md), and "Trusting the Signal That Would Trigger a Different Answer" |
| Behavioral economics | Names present-biased discounting as a formally distinct bias from the loss-aversion finding in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), explains why a team can accept this post's arithmetic in full and still delay, and states which part of that delay this post's machinery corrects for | Laibson and "Three Converging Verdicts Do Not Make Three Teams Act" |
| Cybernetics and verification theory | Names the decision loop's Requisite-Variety limit, tying its blind spot directly to the F12 measurement in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md), and applies the Independence condition of [The Simulation Singularity](@/blog/2026-09-13/index.md) to the team producing the loop's inputs, naming a live incentive to underestimate them that has nothing to do with present bias | Ashby, reused from [The Simulation Singularity](@/blog/2026-09-13/index.md), the Shared Ancestor Problem's Independence condition, reused from the same post, and "The Loop Has to Notice a Regime the Model Itself Has Never Seen" |

The ledger rows of [The Simulation Singularity](@/blog/2026-09-13/index.md), [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) and [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) each noted that none of their disciplines needed the others to reach its conclusion. This row breaks that pattern. Five of the six disciplines above exist to state a limit on the first's headline result. The limits are a mathematical limit on when Proposition 4 applies, a behavioral limit on whether its conclusion gets acted on, or a structural limit on how far the loop enforcing it can actually see. None of the five independently confirms it the way the disciplines of those three posts mostly did. A result whose supporting disciplines spend most of their effort finding its edges is the more falsifiable of the two shapes, and falsifiability has been this series' standard since [The Simulation Singularity](@/blog/2026-09-13/index.md).

## The Ledger, Assembled

[The Simulation Singularity](@/blog/2026-09-13/index.md) opened this ledger with its first row. Here it is in full, one row per post, read side by side.

| Part | Formal Proposition | Production Instance | Exact vs. Approximate | Verdict |
|---|---|---|---|---|
| Forward Simulation | Proposition 1, the Lai-Robbins regret floor: no uniformly good policy beats logarithmic regret against an unknown, stationary environment, extended to a linear-regret consequence under a regime shift. | A shadow-routing admission-control policy validated cleanly against roughly 180 production-days of history, then met a correlated-retry regime that window had under a one-in-five chance of ever producing, and its queue collapsed on first contact. | Exact for the regret floor over a stationary unknown environment, and approximate for extending it to a non-stationary regime shift, this post's reading, beyond Lai and Robbins' stated result. | Forward simulation alone carries unbounded exposure the moment the true environment can depart from validated history, because it assumes its ignorance away without measuring it. |
| Cyclic Adaptive Regulation | Proposition 2, the Feldbaum dual effect: when parameters are unknown and a control action also changes what can be learned about them, the optimal action has to regulate and explore at once, and certainty-equivalent control is optimal only when the control has no dual effect. Cyclic probing makes that exact result suboptimal but tractable. | Google's continuous revision of BBR congestion control, from the frozen 2016 model to BBRv3's 2023 public-internet deployment, showing a cyclic probing policy needs ongoing tuning against real, non-stationary traffic, more than a one-time proof. | Exact for the existence and intractability of the dual effect, and approximate for applying persistent-excitation reasoning to isolate heavy-tailed microservice traffic drift. | A cyclic adaptive policy pays the Lai-Robbins exploration cost continuously, forcing the system to measure its capacity as an ordinary part of operating. |
| Discrete-Time Stochastic CBF with Worst-Case CVaR Extension | Proposition 3, High-Probability Safety Filtration, extended by Corollary 1's Worst-Case CVaR Extension: a probability bound on leaving a declared safe region, plus a magnitude bound on how bad an excursion can get. | The reference admission queue enters a non-recovering state once traffic exceeds the executor pool's joint ceiling while downstream health is degraded, exactly the excursion whose severity a probability bound alone cannot show. | Exact for the discrete-time probability bound and the worst-case CVaR bound, each as proven in its cited setting, and approximate for applying either to an admission-control queue. | A probability-only filter gives a reviewer a boundary to approve once. Under a heavy tail, bounding how often the boundary is crossed is a weaker guarantee than bounding how bad a crossing can be, a gap that post's worked comparison shows can span four orders of magnitude. |
| Real Option to Commit to Continuous Probing | Definition 5 and Proposition 4, the Investment-Timing Trigger: the right, with no obligation, to make a one-time investment, valued as a real option on an open-ended, heavy-tailed avoided-cost flow. | The platform team introduced at this post's opening, six months past the incident that started this series, reading a quiet track record as evidence the investment is not yet justified, losing the argument politely to two features with a customer's name attached. | Exact for the characteristic equation and threshold formula, as McDonald and Siegel state them, and approximate for every specific number in this post's worked table, computed from this series' locked anchors. | At this series' base discount rate, the case for building Cyclic Adaptive Regulation has already cleared a threshold stricter than naive breakeven for every tail weight checked, though the moderate tail's margin is fragile to the discount rate in a way the heavier tails' margins are not. |

## The Four Questions This Series Opened With

[The Simulation Singularity](@/blog/2026-09-13/index.md) posed four questions in order and left three of them deliberately open, naming none of the parts that would eventually answer them. Here they are again, in the same order, each with its answer.

**When does refusing to explore cost more than exploring?** Proposition 1's regret floor answered this first, in expected statistical cost. Refusing to explore an unknown, non-stationary environment trades a bounded, logarithmically growing exploration cost for an unbounded, linearly growing one the moment the true environment departs from what was simulated. This post's three-crossover reconciliation, in "Three Crossovers, Three Questions" above, confirms the same answer survives translation into engineering-labor cost and option-adjusted present value.

**How do you explore without repeating the exact mistake you are trying to fix?** Proposition 2's dual control answered this with a control action that reads its ordinary operation as a continuous measurement. It is engineered to never fully agree with its current estimate, in place of a scheduled test shaped to confirm the one regime already suspected. "The Threshold Is Congruence-Proof Only Where Its Inputs Are" above found a residual version of that mistake in a different place. It sits in who estimates the inputs a decision like this one runs on, past the mechanism [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) already fixed.

**How do you let that exploration run without a human reviewing every experiment before it ships?** Proposition 3's discrete-time stochastic control barrier function, extended by Corollary 1's magnitude bound, answered this. A reviewer approves a boundary once, stated precisely enough to say what it certifies, in place of trusting a policy forever on the strength of a single sign-off. This post's "Compute Your Own V*" checklist above extends that same reviewer role to a different kind of boundary, drawn in engineer-hours. It names the same independence requirement [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) already demanded of a safety boundary.

**Once exploration is safe, exactly when should you stop simulating and start probing?** This is the question this series has owed since its first page. Proposition 4's threshold, computed from numbers this series had locked before this post began, gives an answer sharper than a future date. At this series' base discount rate, the threshold has already been crossed under every tail weight this post checked, and has been for a while. This post checked that verdict against a Monte Carlo simulation of the actual stopping problem, a game-theoretic multi-team correction, a distributed-systems observability gap and a documented behavioral bias against acting on it. It still stands for the heavy and very heavy tails at every discount rate checked. The moderate tail's margin is thinner. It flips to wait past roughly 7.5 percent, the one place in this post's worked table where the discount rate alone, with no input error, changes the answer. The question asked sets the count of simulations needed, the answer [The Simulation Singularity](@/blog/2026-09-13/index.md) gave to this series' first question. This post's trigger is the point past which asking for one more stops paying for itself.

This closes the spine [The Simulation Singularity](@/blog/2026-09-13/index.md) opened when it named three separating moves and left the third unattempted. Separating the two demands in time was the answer [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) gave. Separating them by subsystem was the answer [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) gave. This post computed exactly when a separated exploration subsystem is worth invoking at all.

<div class="pull-quote">At this series' base rate, the investment was already overdue before the question was asked, under every tail weight this series has used.</div>

## How the Pieces Actually Wire Together

[Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) and this post have each handed the platform team a runtime-relevant formal object. They are an ensemble that doubles as a probe, a filter that bounds two different kinds of harm, and a threshold that says when to build the first two at all. The diagram below shows a reviewer where each one sits in a running system.

Read it as two loops running at two different speeds. The Runtime Loop is the admission-control sidecar of [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) and [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), once built, running on every request, in milliseconds. The Planning Loop is this post's Definition 5 and Proposition 4, running on a planning cadence, in quarters. Its only job is to decide whether the Runtime Loop gets built and kept funded. The diagram keeps to eight boxes on purpose, and the formal object each box stands for is named in the paragraph underneath it.

{% mermaid() %}
%%{init: {'themeVariables': {'fontSize': '20px'}, 'flowchart': {'nodeSpacing': 60, 'rankSpacing': 70}}}%%
graph LR
  subgraph PLAN["Planning Loop"]
    direction TB
    TELE["Telemetry"]:::leaf
    PROP5{"V vs V*"}:::branch
    GATE{"Build or wait?"}:::branch
    TELE --> PROP5
    PROP5 --> GATE
  end

  subgraph RUNTIME["Runtime Loop"]
    direction TB
    CTRL["Controller"]:::leaf
    QP{"Safety filter"}:::branch
    ADMIT{"Admit?"}:::branch
    DOWN[("Downstream")]:::leaf
    REG["Probe + ensemble"]:::leaf
    CTRL --> QP
    QP --> ADMIT
    ADMIT --> DOWN
    ADMIT == probe ==> REG
    DOWN --> REG
    REG -. belief .-> QP
  end

  GATE -- build --> CTRL
  REG -. lambda-hat .-> TELE

  classDef root fill:#f8f6f4,stroke:#6b7280,stroke-width:1px
  classDef leaf fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
  classDef branch fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px
  classDef alt fill:#f8f6f4,stroke:#6b7280,stroke-width:1px,stroke-dasharray:4 4
{% end %}

<figcaption>The complete admission-control sidecar this series built, across all four posts, shown as two loops running at different speeds.</figcaption>

**Read the diagram.** Of the eight boxes, four are the diamond decision gates (`V vs V*`, `Build or wait?`, `Safety filter`, `Admit?`) that everything else feeds. Follow the solid edges left to right within each loop. Two dashed edges carry the regime belief, one within the Runtime Loop and one back across to the Planning Loop, and one thick edge is the diagram's single surprising line, where:

- **Telemetry** is the arrival-rate and severity estimate, {% katex() %}\hat\lambda{% end %} and {% katex() %}\hat{E[L]}{% end %}, the Planning Loop's input
- **V vs V*** is Proposition 4, this post's comparison, run once a planning cycle
- **Build or wait?** is the gate that comparison feeds, and crossing it starts the Runtime Loop
- **Controller** is the nominal policy, proposing accept, throttle, or reject before any safety check runs
- **Safety filter** is Definition 3's probability bound, Definition 4's rate constraint, and Corollary 1's CVaR constraint, jointly enforced in one per-step program, per Proposition 3
- **Admit?** is what that filter's output actually decides, on every single request
- **Downstream** is the dependency the whole loop exists to protect
- **Probe + ensemble** is Definition 2, Cyclic Adaptive Regulation, in both of its stated roles at once: the BBR-style cycle that regulates, and the IMM-style ensemble that turns what it observes into a regime belief

The thick edge is the surprising one: the admission decision itself, with no separate signal, is what feeds `Probe + ensemble`, because the whole argument of [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) was that a probe built from ordinary regulatory traffic needs no separate channel. The regime belief that edge produces feeds forward twice after that, dashed both times because neither is a hard sequential dependency. One feed goes into `Safety filter` immediately, tuning it at request speed. The other goes into `Telemetry` on a delay, re-estimating the next planning cycle's {% katex() %}\lambda{% end %}. That second feed is why "Trusting the Signal That Would Trigger a Different Answer" above matters to a decision that otherwise looks purely financial. Independent review, at both loops, has no box. It is a property of who is allowed to feed `V vs V*` and approve `Safety filter`'s boundary, named in "The Threshold Is Congruence-Proof Only Where Its Inputs Are" above, with no node drawn for it here.

The diagram leaves out two things, and neither is resolved. It does not show a fleet of these sidecars coordinating with each other. That is the open question "A Fleet Version of This Decision Is a Different Formal Object" names and declines to answer. And it does not show `Safety filter` failing to find a feasible action at all. That is the backup-policy gap Chen, Jankovic, Santillo, and Ames's construction addresses and this series has cited but not implemented. A single-sidecar, single-request diagram is the object this series built and verified, and both extensions stay open.

## What This Post Did Not Claim

Every specific number in this post, {% katex() %}\sigma \approx 60{% end %} percent, {% katex() %}V^\ast \approx 2{,}625{% end %} engineer-hours at {% katex() %}r=5\%{% end %}, the 1.15x-to-6.38x margins, is this post's computation from this series' locked anchors, with no independent measurement on any real system. Change the anchors, {% katex() %}p{% end %}, {% katex() %}L{% end %}, {% katex() %}B{% end %}, or {% katex() %}c_{\text{maint}}{% end %}, and every number changes with them. What does not change is the shape, and the shape is this post's claim. An investment-timing threshold exists and is computable from numbers this series had already locked before this post began. At this series' base discount rate, that threshold has already been crossed under every tail weight this post checked, with the moderate tail's crossing narrow enough to depend on the discount rate actually in force.

This post claims no reproduction of McDonald and Siegel's simulations. Their abstract reports a factor of two, from a model in which both value and cost are stochastic. This post's illustrative parameters give a trigger multiple of 2.64x in the fixed-cost equation, the same order, and those parameters are this post's choice. A reader wanting a fuller systematic treatment than one journal article, including the capped-option caveat in this post's Model Scope table, should reach for Dixit and Pindyck's textbook-length treatment of the same machinery{{ cite(ref="10", title="Dixit, A.K. & Pindyck, R.S. (1994). Investment under Uncertainty, Princeton University Press") }}. This post draws only the single threshold result it needs from a body of work the primary source itself is one early paper within.

The mapping from a rare, discrete regime-shift arrival to a continuously diffusing {% katex() %}V{% end %} is a stated modeling choice with no proof of equivalence. The implied years-to-95-percent-confidence figure reproduces the locked 8.2 years from [The Simulation Singularity](@/blog/2026-09-13/index.md), which confirms only that {% katex() %}\lambda{% end %} crossed between posts intact. Falsification Criterion F20 states the condition under which that choice would need replacing.

Nor is the smooth-pasting condition itself claimed to survive that choice automatically. Mordecki's results on optimal stopping for jump processes show the ordinary first-order condition this post's derivation leans on needs modification once a process can jump past its boundary. This post has not derived what a jump-process-aware version of {% katex() %}V^\ast{% end %} would be for this series' locked severity distribution, the open question Falsification Criterion F28 states.

This post does not answer the question a reader who has seen the phrase "real option" used elsewhere might expect it to answer. That question is when it becomes safe to stop an already-running, already-safe probe and reclaim its overhead. That question concerns an abandonment or disinvestment option, unlike the investment option Definition 5 defines. It is structurally closer to the literature on when to abandon a producing asset than to McDonald and Siegel's value-of-waiting-to-invest framework this post actually uses.

Nothing in this post's machinery answers it, because Proposition 4's threshold is a trigger for committing an investment not yet made. Retiring one already in service is a different object that would need a separate valuation. Naming this distinction at the start of this post kept the rest of it on the question this series had promised.

This post leaves open the multi-team question it names in "What Changes When More Than One Team Holds This Option" and the ensemble-trust tension it names in "Trusting the Signal That Would Trigger a Different Answer." Falsification Criteria F22 and F23 give each a testable form, the same discipline this series applied to the multi-agent composition question [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) named and declined to answer.

The Monte Carlo simulation of Proposition 4's threshold proves nothing formally. It is a numerical check, using this post's locked parameters at one starting value of {% katex() %}V{% end %}. It shows that the simulated optimum lands inside the flat region the smooth-pasting condition predicts around the closed-form answer, as a complement to McDonald and Siegel's analytical proof.

"What to Derive, What to Measure, What to Simulate, and When to Stop" above is a sorting aid, borrowed from the constraint tiers of [The Governance Tax](@/blog/2026-04-16/index.md#gate-4-are-safety-constraints-satisfied) and applied here to a different kind of object. It proves no new result.

The present-bias account in "Three Converging Verdicts Do Not Make Three Teams Act" is one possible reason a team might delay, with no claim that it is the only or the most common one. It is a formally documented bias this post's machinery does not correct for, offered because Proposition 4 assumes rational exponential discounting throughout. Organizational friction, skepticism of this post's anchors and ordinary competing priorities have not been ruled out as explanations.

The Independence concern in "The Loop Has to Notice a Regime the Model Itself Has Never Seen" makes no claim that any specific team's estimate is biased. It names a structural incentive that exists whenever the estimator and the payer are the same party, whether or not any particular estimate happens to be accurate. That is the same distinction [The Simulation Singularity](@/blog/2026-09-13/index.md) drew between a check's construction and any single instance of that check being run well.

This post's machinery is the same kind of object every part in this series has been, applied synthesis, the genre [The Simulation Singularity](@/blog/2026-09-13/index.md) names for the whole series. Every formal result is cited, and the composition and the worked checks are this post's contribution.

{% cognitive_map(root="The Trigger to Stop Simulating") %}
{
  "groups": [
  {"theme": "Framing the Question", "c": "mint", "points": [
    [1, "Pricing When, Not Whether", "This post answers a different question than <a href=\"/blog/cost-of-knowing-part1-the-simulation-singularity/\">The Simulation Singularity</a> and <a href=\"/blog/cost-of-knowing-part3-safe-in-probability-not-in-size/\">Safe in Probability, Not in Size</a> each already answered, which settled whether to explore and how safely. It asks exactly when the case for building the fix flips from patience to negligence, an optimal-stopping problem where the acting is the investment itself."],
    [2, "Investment, Not Disinvestment", "The direction is fixed: this is the decision to build a safeguard that does not yet exist, separate from retiring one that already does. The two are structurally different real-options objects, and this post answers only the first."],
    [3, "A Call Option, Not an Analogy", "A bounded, known premium paid once for an open-ended, heavy-tailed payoff realized only on an uncertain event is the same structural object as a financial call option, which is what lets real options theory apply directly."]
  ]},
  {"theme": "The Formal Machinery and What It Says", "c": "sky", "points": [
    [4, "McDonald-Siegel's Equation, Confirmed", "Proposition 4's characteristic equation and threshold formula are McDonald and Siegel's result, also derived in Dixit and Pindyck's textbook. The paper's abstract reports waiting until benefits are twice the investment cost, and illustrative parameters in the fixed-cost equation give 2.64, the same order."],
    [5, "Volatility Prices Timing, Not Severity", "Volatility in this post's model captures timing uncertainty about when a regime shift arrives, deliberately kept separate from the severity uncertainty Corollary 1 already counts. It is derived from a diffusion approximation to this series' locked arrival rate. The identification normalizes jump sizes away by construction, a stated convention F20 exists to test. This post refuses the internal cross-check that would seem to validate it, since reproducing <a href=\"/blog/cost-of-knowing-part1-the-simulation-singularity/\">The Simulation Singularity</a>'s 8.2-year figure verifies only that the arrival rate crossed between posts intact. Whether the mapping is right is a separate question."],
    [6, "Jumps Break Smooth-Pasting", "The smooth-pasting condition the whole threshold rests on assumes the process approaches its boundary continuously, a diffusion's property. Mordecki's results show this needs modification once the process can jump past the boundary, and this post has not derived what its locked severity distribution implies for a jump-process-aware threshold."],
    [7, "Drift Is the Avoided-Cost Flow", "Drift is this series' net avoided-cost flow, with no invented growth rate, and collapses to zero under an explicitly stated stationarity assumption whose effect on the verdict is checked separately, with no second free parameter smuggled into the model."],
    [8, "Every Tail Weight Clears the Bar at the Base Rate", "At this series' base discount rate, 5 percent, every one of <a href=\"/blog/cost-of-knowing-part3-safe-in-probability-not-in-size/\">Safe in Probability, Not in Size</a>'s three tail weights already clears its investment-timing threshold, by margins of 1.15x, 1.93x, and 6.38x. The heavy and very heavy margins stay above 1.0x across the entire 5-to-10-percent range this post checked."],
    [9, "The Moderate Tail's Fragile Margin", "The moderate tail's margin is the one exception. It is fragile to an error in the volatility estimate, to relaxing the zero-drift assumption at a higher discount rate, and to the discount rate itself, crossing below 1.0x past roughly 7.5 percent on this series' locked anchors. The heavier tails share none of these three fragilities."],
    [10, "Jensen's Inequality Raises the Bar", "Jensen's inequality is the direct reason a naive net-present-value breakeven understates this post's option-adjusted threshold, by a factor of roughly 3.5 to 5.5 depending on the discount rate. The factor follows from the option's convex payoff, far from an arbitrary safety margin."]
  ]},
  {"theme": "Testing and Extending the Result", "c": "peach", "points": [
    [11, "Multi-Team: A Spillover Game", "A multi-team version of this decision need not be Grenadier's competitive preemption game. This series' running case looks structurally closer to an information-spillover game, which would raise the rational wait time, an unresolved distinction this post states and leaves open."],
    [12, "V Arrives Through Delayed Telemetry", "This post's threshold assumes V is instantly and fully observable. A live implementation observes it through telemetry carrying the physical latency floor <a href=\"/blog/cost-of-knowing-part2-dual-control-and-the-weaponized-probe/\">Dual Control and the Weaponized Probe</a> and <a href=\"/blog/cost-of-knowing-part3-safe-in-probability-not-in-size/\">Safe in Probability, Not in Size</a> noted, so the correct formulation is a partially observable one this post approximates."],
    [13, "The Ensemble's Trigger Isn't Trustworthy Yet", "A live, continuously re-estimated version of this post's trigger would depend on Definition 2's ensemble, whose false-alarm rate <a href=\"/blog/cost-of-knowing-part3-safe-in-probability-not-in-size/\">Safe in Probability, Not in Size</a>'s IMM table already showed rises two to three orders of magnitude under a heavy tail. This post names that dependency and leaves it open."],
    [14, "Three Crossovers Agree", "This series has now computed three crossovers in three different formalisms, statistical regret, engineering-labor cost, and option-adjusted present value, and all three agree that continuing to do nothing is the expensive choice. That convergence is stronger than any one of the three could produce alone."],
    [15, "Fleet-Wide Is a Compound Option", "A fleet-wide version of this decision is a compound option, more than M copies of Definition 5's simple option, extending <a href=\"/blog/cost-of-knowing-part1-the-simulation-singularity/\">The Simulation Singularity</a>'s fleet-amortization point one formal layer up. This post names the correct category and its citation without deriving the fleet-wide threshold itself."],
    [16, "Present Bias Blocks Acting on It", "Accepting this post's arithmetic in full does not predict a team will act on it. Present-biased discounting, a formally distinct bias from <a href=\"/blog/cost-of-knowing-part2-dual-control-and-the-weaponized-probe/\">Dual Control and the Weaponized Probe</a>'s loss-aversion finding, weights the certain, immediate cost of building the mechanism far more heavily than the uncertain, later benefit of having built it. Nothing in Proposition 4 corrects for a bias operating on the decision-maker on top of the underlying economics."],
    [17, "Monte Carlo Confirms the Threshold, Not the Exact Point", "A Monte Carlo simulation of the actual stopping problem, run independently of the closed-form solution, confirms this post's threshold in the way a shallow, near-flat optimum can be confirmed. The simulated best candidate sits 5 percent below the closed-form V*, with a payoff about 0.15 percent higher, a paired difference of about 1.1 standard errors, at most a tiny edge. That is still the shallow-plateau signature smooth-pasting predicts, with no sharp, narrow peak at one exact point."]
  ]},
  {"theme": "Where the Risk Actually Lives", "c": "rose", "points": [
    [18, "Requisite Variety Bounds the Loop", "The decision loop's capacity to notice a regime shift is bounded by Requisite Variety, the same cybernetic law <a href=\"/blog/cost-of-knowing-part1-the-simulation-singularity/\">The Simulation Singularity</a> already used. Its blind spot adds no fresh limitation and is <a href=\"/blog/cost-of-knowing-part3-safe-in-probability-not-in-size/\">Safe in Probability, Not in Size</a>'s F12 measurement viewed from a different vantage point."],
    [19, "Self-Estimation Breaks Independence", "A team that both estimates its λ and E[L] and bears the cost of acting on that estimate violates the Independence condition <a href=\"/blog/cost-of-knowing-part1-the-simulation-singularity/\">The Simulation Singularity</a> already named, giving that team a live incentive to underestimate its inputs distinct from present bias."],
    [20, "Congruence Risk Lives in the Inputs", "Proposition 4's formula is neutral and returns whatever its inputs produce. This post's congruence risk lives entirely in who supplies those inputs, the same simulator-validated-against-its-own-history shape <a href=\"/blog/cost-of-knowing-part1-the-simulation-singularity/\">The Simulation Singularity</a> diagnosed, recurring one layer further from the original incident."],
    [21, "One Genuinely Fragile Combination", "The one combination this post can identify as fragile, beyond theoretically possible, is a moderate tail, estimated by an interested party, under ordinary organizational time pressure. Every heavier tail weight this post checked clears its threshold by a margin wide enough to absorb all three effects compounded and still say invest."],
    [22, "Maintenance Is Lumpy, Not Smooth", "Netting c_maint out of the avoided-cost flow treats maintenance as a smooth, fungible cost. <a href=\"/blog/cost-of-knowing-part2-dual-control-and-the-weaponized-probe/\">Dual Control and the Weaponized Probe</a>'s BBR-tuning history says real maintenance trades one failure mode for another, so an under-maintained policy risks being specifically broken, a different problem than being cheaper. This post's linear formula has no term for that asymmetry."],
    [23, "Deciding to Keep Simulating Is Itself the Loop", "Deciding whether to keep simulating is itself modeling work, <a href=\"/blog/microlearning-platform-part6-meta-framework/#the-strange-loop\">the strange loop</a> this post's checklist lives inside. Its only exit is an explicit stopping criterion, <a href=\"/blog/microlearning-platform-part6-meta-framework/#the-meta-constraint\">the meta-constraint</a>'s answer, with Proposition 4 as that rule's dynamic form. The derivable, measured, and emergent sort in \"What to Derive, What to Measure, What to Simulate, and When to Stop\" above borrows <a href=\"/blog/architecture-compromise-part6-deciding-deliberately/#gate-4-are-safety-constraints-satisfied\">The Governance Tax</a>'s tiering as a sorting aid."]
  ]}
]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**Framing the Question**

1. This post answers a different question than [The Simulation Singularity](@/blog/2026-09-13/index.md) and [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) each already answered, which settled whether to explore and how safely. It asks exactly when the case for building the fix flips from patience to negligence, an optimal-stopping problem where the acting is the investment itself.
2. The direction is fixed: this is the decision to build a safeguard that does not yet exist, separate from retiring one that already does. The two are structurally different real-options objects, and this post answers only the first.
3. A bounded, known premium paid once for an open-ended, heavy-tailed payoff realized only on an uncertain event is the same structural object as a financial call option, which is what lets real options theory apply directly.

**The Formal Machinery and What It Says**

4. Proposition 4's characteristic equation and threshold formula are McDonald and Siegel's result, also derived in Dixit and Pindyck's textbook. The paper's abstract reports waiting until benefits are twice the investment cost, and illustrative parameters in the fixed-cost equation give 2.64, the same order.
5. Volatility in this post's model captures timing uncertainty about when a regime shift arrives, deliberately kept separate from the severity uncertainty Corollary 1 already counts. It is derived from a diffusion approximation to this series' locked arrival rate. The identification normalizes jump sizes away by construction, a stated convention F20 exists to test. This post refuses the internal cross-check that would seem to validate it, since reproducing the 8.2-year figure from [The Simulation Singularity](@/blog/2026-09-13/index.md) verifies only that the arrival rate crossed between posts intact. Whether the mapping is right is a separate question.
6. The smooth-pasting condition the whole threshold rests on assumes the process approaches its boundary continuously, a diffusion's property. Mordecki's results show this needs modification once the process can jump past the boundary, and this post has not derived what its locked severity distribution implies for a jump-process-aware threshold.
7. Drift is this series' net avoided-cost flow, with no invented growth rate, and collapses to zero under an explicitly stated stationarity assumption whose effect on the verdict is checked separately, with no second free parameter smuggled into the model.
8. At this series' base discount rate, 5 percent, every one of the three tail weights in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) already clears its investment-timing threshold, by margins of 1.15x, 1.93x, and 6.38x. The heavy and very heavy margins stay above 1.0x across the entire 5-to-10-percent range this post checked.
9. The moderate tail's margin is the one exception. It is fragile to an error in the volatility estimate, to relaxing the zero-drift assumption at a higher discount rate, and to the discount rate itself, crossing below 1.0x past roughly 7.5 percent on this series' locked anchors. The heavier tails share none of these three fragilities.
10. Jensen's inequality is the direct reason a naive net-present-value breakeven understates this post's option-adjusted threshold, by a factor of roughly 3.5 to 5.5 depending on the discount rate. The factor follows from the option's convex payoff, far from an arbitrary safety margin.

**Testing and Extending the Result**

11. A multi-team version of this decision need not be Grenadier's competitive preemption game. This series' running case looks structurally closer to an information-spillover game, which would raise the rational wait time, an unresolved distinction this post states and leaves open.
12. This post's threshold assumes {% katex() %}V{% end %} is instantly and fully observable. A live implementation observes it through telemetry carrying the physical latency floor [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) and [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) noted, so the correct formulation is a partially observable one this post approximates.
13. A live, continuously re-estimated version of this post's trigger would depend on Definition 2's ensemble, whose false-alarm rate the IMM table in [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) already showed rises two to three orders of magnitude under a heavy tail. This post names that dependency and leaves it open.
14. This series has now computed three crossovers in three different formalisms, statistical regret, engineering-labor cost, and option-adjusted present value, and all three agree that continuing to do nothing is the expensive choice. That convergence is stronger than any one of the three could produce alone.
15. A fleet-wide version of this decision is a compound option, more than {% katex() %}M{% end %} copies of Definition 5's simple option, extending the fleet-amortization point of [The Simulation Singularity](@/blog/2026-09-13/index.md) one formal layer up. This post names the correct category and its citation without deriving the fleet-wide threshold itself.
16. Accepting this post's arithmetic in full does not predict a team will act on it. Present-biased discounting, a formally distinct bias from the loss-aversion finding in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md), weights the certain, immediate cost of building the mechanism far more heavily than the uncertain, later benefit of having built it. Nothing in Proposition 4 corrects for a bias operating on the decision-maker on top of the underlying economics.
17. A Monte Carlo simulation of the actual stopping problem, run independently of the closed-form solution, confirms this post's threshold in the way a shallow, near-flat optimum can be confirmed. The simulated best candidate sits 5 percent below the closed-form {% katex() %}V^\ast{% end %}, with a payoff about 0.15 percent higher, a paired difference of about 1.1 standard errors, at most a tiny edge. That is still the shallow-plateau signature smooth-pasting predicts, with no sharp, narrow peak at one exact point.

**Where the Risk Actually Lives**

18. The decision loop's capacity to notice a regime shift is bounded by Requisite Variety, the same cybernetic law [The Simulation Singularity](@/blog/2026-09-13/index.md) already used. Its blind spot adds no fresh limitation and is the F12 measurement of [Safe in Probability, Not in Size](@/blog/2026-09-24/index.md) viewed from a different vantage point.
19. A team that both estimates its {% katex() %}\lambda{% end %} and {% katex() %}E[L]{% end %} and bears the cost of acting on that estimate violates the Independence condition [The Simulation Singularity](@/blog/2026-09-13/index.md) already named, giving that team a live incentive to underestimate its inputs distinct from present bias.
20. Proposition 4's formula is neutral and returns whatever its inputs produce. This post's congruence risk lives entirely in who supplies those inputs, the same simulator-validated-against-its-own-history shape [The Simulation Singularity](@/blog/2026-09-13/index.md) diagnosed, recurring one layer further from the original incident.
21. The one combination this post can identify as fragile, beyond theoretically possible, is a moderate tail, estimated by an interested party, under ordinary organizational time pressure. Every heavier tail weight this post checked clears its threshold by a margin wide enough to absorb all three effects compounded and still say invest.
22. Netting {% katex() %}c_{\text{maint}}{% end %} out of the avoided-cost flow treats maintenance as a smooth, fungible cost. The BBR-tuning history in [Dual Control and the Weaponized Probe](@/blog/2026-09-20/index.md) says real maintenance trades one failure mode for another, so an under-maintained policy risks being specifically broken, a different problem than being cheaper. This post's linear formula has no term for that asymmetry.
23. Deciding whether to keep simulating is itself modeling work, the strange loop of [The Constraint Sequence Framework](@/blog/2025-12-27/index.md#the-strange-loop) that this post's checklist lives inside. Its only exit is an explicit stopping criterion, which is how the meta-constraint of [The Constraint Sequence Framework](@/blog/2025-12-27/index.md#the-meta-constraint) answers, with Proposition 4 as that rule's dynamic form. The derivable, measured, and emergent sort in "What to Derive, What to Measure, What to Simulate, and When to Stop" above borrows the tiering of [The Governance Tax](@/blog/2026-04-16/index.md#gate-4-are-safety-constraints-satisfied) as a sorting aid.

</details>

Before treating "we have not built the fix yet" as a neutral, low-cost default, value the alternative the way this post has. Take this series' already-locked {% katex() %}p{% end %}, {% katex() %}L{% end %}, {% katex() %}B{% end %}, and {% katex() %}c_{\text{maint}}{% end %}, compute {% katex() %}V{% end %} and {% katex() %}V^\ast{% end %} the way Proposition 4 states, and compare them directly. A quiet dashboard has not already answered the question. A team that has never run that comparison is repeating the congruence this series opened with, a track record mistaken for evidence and the delay mistaken for caution, one level further from the simulator where this series first found it. A system that has never disagreed with itself started this series looking safe for exactly the same reason a quiet six months looks safe here. Nothing in either one was ever built to notice the difference between agreement and proof, until the arithmetic in this post, or the incident in the first, forced the two apart.

<sup>[1]</sup> McDonald, R. & Siegel, D. (1986). *The Value of Waiting to Invest.* Quarterly Journal of Economics, 101(4), 707-727.

<sup>[2]</sup> Mordecki, E. (1999). *Optimal Stopping for a Diffusion with Jumps.* Finance and Stochastics, 3(2), 227-236.

<sup>[3]</sup> Grenadier, S.R. (2002). *Option Exercise Games: An Application to the Equilibrium Investment Strategies of Firms.* Review of Financial Studies, 15(3), 691-721.

<sup>[4]</sup> Geske, R. (1979). *The Valuation of Compound Options.* Journal of Financial Economics, 7(1), 63-81.

<sup>[5]</sup> Howard, R.A. (1966). *Information Value Theory.* IEEE Transactions on Systems Science and Cybernetics, 2(1), 22-26.

<sup>[6]</sup> Kaelbling, L.P., Littman, M.L. & Cassandra, A.R. (1998). *Planning and Acting in Partially Observable Stochastic Domains.* Artificial Intelligence, 101(1-2), 99-134.

<sup>[7]</sup> Ashby, W.R. (1956). *An Introduction to Cybernetics.* Chapman and Hall (Chapter 11, The Law of Requisite Variety).

<sup>[8]</sup> Laibson, D. (1997). *Golden Eggs and Hyperbolic Discounting.* Quarterly Journal of Economics, 112(2), 443-478.

<sup>[9]</sup> Gunther, N.J. (2008). *A General Theory of Computational Scalability Based on Rational Functions.* arXiv:0808.1431.

<sup>[10]</sup> Dixit, A.K. & Pindyck, R.S. (1994). *Investment under Uncertainty.* Princeton University Press.
