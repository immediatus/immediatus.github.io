+++
authors = [ "Yuriy Polyulya" ]
title = "The Engineering Mindset in the Age of Distributed Intelligence"
description = "What changes in an engineer's thinking when an AI model takes part in the work: the five properties of the engineering mindset read across two very different kinds of reasoning, and a small model of when working with the model pays for itself and when working alone is cheaper."
date = 2025-04-18
updated = 2026-12-22

draft = false
slug = "engineering-mindset-distributed-intelligence"

[taxonomies]
tags = ["mindset", "ai", "decision-making"]

[extra]
toc = false
disclaimer = """
This post builds on the ideas in <a href="/blog/2024-03-12/">Ideas about definition of mindset</a>, and asks how that mindset changes when an AI model takes part in the reasoning.
"""
+++

The engineering mindset, as [Ideas about definition of mindset](@/blog/2024-03-12/index.md) set it out, has five cognitive properties: Simulation, Abstraction, Rationality, Awareness and Optimization, all serving one goal, changing reality. That framework was written for a single human reasoner. Many engineers now reason with an AI model in the loop, and this post asks what that does to each property.

A 2023 systematic review of 105 studies on {% term(url="https://en.wikipedia.org/wiki/Artificial_intelligence", def="Artificial Intelligence: computational systems designed to perform tasks that typically require human-level reasoning, perception, or language understanding") %}AI{% end %}-assisted decision-making found that "Human-AI collaboration is not very collaborative yet". Simple paradigms dominated. In the most common pattern, about half of the interaction sequences analyzed, the model gave its advice first and the person accepted or disregarded it, with little support for the two reasoning together<sup>[1]</sup>. Working with a model turns problem-solving into translation between two reasoning systems built very differently, and the engineering mindset has to account for that translation.

My answer is a division of labor. The engineer keeps the intent and the causal model, the AI contributes breadth, and much of the engineering work moves to the interface between the two.

## A Cognitive Impedance Mismatch

Most current research is about dividing tasks and arranging workflows. It says less about a more basic difficulty: human and AI reasoning are built differently. I call this a **cognitive impedance mismatch**, after the electrical case, where a source and a load that do not match reflect part of the signal and lose power in transmission.

The two approach the same engineering problem with different strengths.

**Human Cognitive Architecture:**
- Sequential reasoning building context over time
- Value-based decisions incorporating ethical constraints
- Causal mental models with temporal understanding
- Learning through analogies and limited examples
- Goal-driven thinking with meaningful intentions

**AI Cognitive Architecture:**
- Parallel pattern matching across vast datasets
- Optimization focused on explicit mathematical objectives
- Statistical correlation detection without causal understanding
- Performance dependent on training data patterns
- Utility maximization without intrinsic purpose

The engineer's main competency becomes **cognitive translation**: designing the interface between these two architectures so that the human intent survives and the model's breadth is put to use.

## The Five Properties in the Age of AI

Each of the five properties changes when part of the reasoning runs on a model.

### Simulation: The Engineer Supplies the Causes

Simulation, in [Ideas about definition of mindset](@/blog/2024-03-12/index.md), means building a mental model, running it forward in time and checking whether reality matches the prediction. With a model in the loop, you supply the causal model, with the invariants it must keep, and use the AI to widen the set of states you consider.

When I design a distributed coordination mechanism, I ask the AI to list failure scenarios I might have missed: races, lost messages, a partition during commit, a subscriber that crashes at the worst moment. My mental model decides which of them would cascade and which would break a safety property. The AI contributes coverage, drawn from patterns across many similar systems. My job shifts from running the simulation to choosing what it should explore, and the useful question becomes whether I am asking for the right scenarios.

### Abstraction: Statistical Patterns Need a Context Check

AI models abstract well in one sense: they find structure that recurs across large bodies of code. What they find is statistically common, and they cannot tell whether that structure carries load in your particular system.

When an AI suggests exponential backoff for distributed retries, it is right in the statistical sense, since the pattern is common in similar systems. It cannot check whether the backoff curve fits your upstream circuit breakers and your downstream timeout budgets. I take the suggestion as a starting hypothesis and test it against the system's constraints: its invariants, its {% term(url="https://en.wikipedia.org/wiki/Service-level_agreement", def="Service-Level Agreement: a contractual commitment specifying availability, latency, and error-rate thresholds that a system must meet") %}SLA{% end %}s and the uneven costs of its failures, none of which a pattern match can see.

### Rationality: The Pre-Mortem

The adversarial technique I find most useful is the pre-mortem. Give the AI your design and ask it for a plausible incident report from 18 months in the future, describing how the design failed in production.

The AI has no causal model of why systems fail. It matches the surface structure of your design to failure modes it has seen, and that is often a good starting point for a person's causal reasoning. The workflow has three steps: the AI writes a plausible failure story, you judge which causal paths behind it could really happen, and you change the design. The AI generates hypotheses and the engineer checks their causes, which works only if every output is handled as a hypothesis to verify.

### Awareness: Two Sets of Knowledge Boundaries

With a model in the loop, awareness has two targets, the limits of your own knowledge and the limits of the model's. The dangerous case is where the thin areas overlap. When your domain knowledge is thin and the model's training coverage is thin too, both can sound confident while the output is wrong.

This happens most often in two places. One is past the model's training cutoff: recent architectural patterns, new libraries, security vulnerabilities disclosed after release. The other is where your system's specific constraints meet general patterns. The skill is noticing that you are in this zone before you commit to the output. One heuristic helps: if the AI can say that something works in similar contexts but cannot explain why it works under your constraints, you are at the edge of what it covers reliably. Track your uncertainty and the model's together, and do not let a fluent answer stand in for confidence the model does not have.

### Optimization: Stating What Would Make the Output Wrong

Optimization with an AI partner is mostly about the interaction loop. The task is to converge on a better solution over several exchanges and to keep the model from meeting the letter of a request while missing its point.

AI systems optimize for what they can evaluate: coherent text, apparent logical consistency, a match with the surface of the stated requirement. They cannot check the output against invariants you never stated, so an output can satisfy the prompt and violate your intent. The counter is to make the intent explicit, stating along with what you want what would make the output wrong. "Here is the function signature I need. Here is an example where a naive implementation would be correct but would fail our SLA under load." The real constraints then become part of what the model optimizes. How well you turn implicit requirements into explicit, testable constraints decides how much of that optimization serves you.

## Cognitive Translation

**Encoding failure**, a low translation fidelity \\(\tau_{enc}\\) (the share of your constraints that survive into the prompt, defined below), usually stays invisible until deployment. Asked for retry logic for a distributed service, with exponential backoff and jitter, the AI produces a textbook-correct implementation. It fails in production because your upstream load balancer has a 5-second global timeout. By the third retry, which alone waits 4.8 seconds, the request has already outlived that timeout, a constraint you never encoded because you assumed "retry logic for distributed services" implied it. The failure looks like an AI error, but the mistake was in the translation.

**Decoding failure** is as hard to see and runs the other way. An architecture proposal looks coherent and internally consistent, and you accept it. Three weeks into implementation you find that it assumed stateless services, while your system uses sticky sessions. The proposal agreed with itself, and you had read "internally consistent" as "correct for my context." The skill being trained is telling those two apart, and it develops only when such failures are caught and recorded as failures of decoding.

Translation is asymmetric. Encoding asks you to state constraints you may not know you hold, and decoding asks you to check outputs against invariants the AI cannot see. Both improve with deliberate practice, and both degrade under time pressure, which is when the stakes are usually highest.

A third limit sits outside both skills: the interaction protocol. When collaboration runs one way, with a prompt, a response and an accept or reject, \\(\tau_{enc}\\) is bounded by what one pass can carry, however good the prompt. A protocol in which the AI asks clarifying questions before it answers raises that ceiling. The limit belongs to the protocol, so changing the protocol changes what can be reached, and better prompting inside the same protocol does not.

## A Framework for Collaboration Efficiency

Three observable parameters govern whether working with a model adds value or destroys it. The framework is mine, and it borrows the idea of calibrated reliance from the trust-in-automation literature<sup>[2,3]</sup>.

**Translation fidelity** \\(\tau_{enc} \in [0,1]\\): the fraction of your intended constraints that survive encoding into a prompt. Low fidelity means the AI is optimizing a slightly different problem from the one you meant. A rough proxy, with a working threshold of my own: if you routinely need three reformulations before the AI engages with your actual constraint, treat your translation fidelity on that task type as below 0.5.

**Model competence** \\(\rho(T) \in [0,1]\\): estimated reliability on task type \\(T\\). It varies sharply by domain. The same model that reliably generates correct authentication middleware can invent security properties for a novel cryptographic construction. Calibration comes from keeping a record of failure cases, and each failure updates your estimate of \\(\rho(T)\\) for that task type.

**Overhead cost** \\(C_t\\): time spent on reformulation and verification for the task, measured in the same units as its value, which I call the collaboration tax. The ratio \\(C_t/V\\) is the tax per unit of value.

The net collaboration value for a task of value \\(V\\) is

{% katex(block=true) %}
V_{collab} = \tau_{enc} \cdot \rho(T) \cdot V - C_t
{% end %}

and working alone is better when

{% katex(block=true) %}
\tau_{enc} \cdot \rho(T) < \frac{C_t}{V}
{% end %}

<div style="margin:1.5em 0;">
<canvas id="anim-vcollab-breakeven" aria-label="Animated chart showing the collaboration breakeven condition. X axis is model competence rho(T), Y axis is translation fidelity tau_enc. The red hyperbolic curve tau times rho equals C_t over V separates the green region (collaboration adds value) from the red region (better to work alone). The curve shifts upward and rightward away from the origin as overhead increases, shrinking the viable collaboration zone." style="width:100%; aspect-ratio:700/330; border:1px solid #e0e0e0; border-radius:4px; background:#fff; display:block;"></canvas>
<script>
(function(){
  const cv=document.getElementById('anim-vcollab-breakeven'),cx=cv.getContext('2d');
  let W,H,fr=0;
  const LEVELS=[0.12,0.30,0.50,0.30,0.12]; // C_t/V values to cycle through
  const HOLD=70,TRANS=50,PER=120;
  const TOTAL=PER*LEVELS.length;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const ease=t=>t<0.5?2*t*t:-1+(4-2*t)*t;
  function setup(){
    const r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1;
    cv.width=r.width*d;cv.height=r.height*d;cx.scale(d,d);W=r.width;H=r.height;
  }
  function currentC(){
    const idx=Math.floor(fr/PER)%LEVELS.length,ip=fr%PER;
    const next=(idx+1)%LEVELS.length;
    if(ip<HOLD)return LEVELS[idx];
    return lerp(LEVELS[idx],LEVELS[next],ease((ip-HOLD)/TRANS));
  }
  function draw(){
    cx.clearRect(0,0,W,H);
    const PL=55,PR=20,PT=34,PB=38,pw=W-PL-PR,ph=H-PT-PB;
    const TX=v=>PL+v*pw,TY=v=>PT+(1-v)*ph;
    const c=currentC();
    // Background gradient
    const grad=cx.createLinearGradient(PL,PT+ph,PL+pw,PT);
    grad.addColorStop(0,'rgba(235,235,255,0.5)');grad.addColorStop(1,'rgba(210,245,225,0.5)');
    cx.fillStyle=grad;cx.fillRect(PL,PT,pw,ph);
    // Fill regions via hyperbola path
    cx.beginPath();
    cx.moveTo(TX(0.01),TY(Math.min(c/0.01,1)));
    for(let r=0.01;r<=1;r+=0.005){const t=Math.min(c/r,1);cx.lineTo(TX(r),TY(t));}
    cx.lineTo(TX(1),PT+ph);cx.lineTo(TX(0.01),PT+ph);cx.closePath();
    cx.fillStyle='rgba(192,57,43,0.10)';cx.fill();
    cx.beginPath();
    for(let r=0.01;r<=1;r+=0.005){const t=Math.min(c/r,1);cx.lineTo(TX(r),TY(t));}
    cx.lineTo(TX(1),PT);cx.lineTo(TX(0.01),PT);cx.closePath();
    cx.fillStyle='rgba(39,174,96,0.10)';cx.fill();
    // Grid
    cx.strokeStyle='#e8e8e8';cx.lineWidth=0.8;
    for(let v=0;v<=1;v+=0.2){
      cx.beginPath();cx.moveTo(PL,TY(v));cx.lineTo(PL+pw,TY(v));cx.stroke();
      cx.beginPath();cx.moveTo(TX(v),PT);cx.lineTo(TX(v),PT+ph);cx.stroke();
    }
    // Axes
    cx.strokeStyle='#888';cx.lineWidth=1.5;
    cx.beginPath();cx.moveTo(PL,PT);cx.lineTo(PL,PT+ph);cx.lineTo(PL+pw,PT+ph);cx.stroke();
    cx.fillStyle='#666';cx.font='10px sans-serif';
    cx.textAlign='center';
    for(let v=0;v<=1;v+=0.2){
      cx.fillText(v.toFixed(1),TX(v),PT+ph+14);
      cx.textAlign='right';cx.fillText(v.toFixed(1),PL-5,TY(v)+4);cx.textAlign='center';
    }
    cx.fillText('Model Competence rho(T)',PL+pw/2,H-6);
    cx.save();cx.translate(14,PT+ph/2);cx.rotate(-Math.PI/2);
    cx.fillStyle='#555';cx.font='11px sans-serif';cx.textAlign='center';
    cx.fillText('Translation Fidelity tau_enc',0,0);cx.restore();
    // Breakeven curve
    cx.strokeStyle='#c0392b';cx.lineWidth=2.5;
    cx.beginPath();let first=true;
    for(let r=0.02;r<=1;r+=0.005){
      const t=c/r;if(t>1.02)continue;
      const x=TX(r),y=TY(Math.min(t,1));
      first?cx.moveTo(x,y):cx.lineTo(x,y);first=false;
    }
    cx.stroke();
    // Curve label
    const mr=Math.sqrt(c),mt=c/mr;
    if(mr>0.05&&mr<0.95&&mt<=0.95){
      cx.fillStyle='#c0392b';cx.font='bold 10px sans-serif';cx.textAlign='left';
      cx.fillText('C_t/V='+c.toFixed(2),TX(mr)+6,TY(mt)-5);
    }
    // Region labels
    cx.font='12px sans-serif';cx.textAlign='center';
    cx.fillStyle='rgba(39,130,80,0.85)';cx.fillText('Collaboration adds value',TX(0.78),TY(0.82));
    cx.fillStyle='rgba(160,50,40,0.85)';cx.fillText('Work alone',TX(0.22),TY(0.12));
    // Title
    cx.fillStyle='#333';cx.font='bold 13px sans-serif';cx.textAlign='center';
    cx.fillText('Breakeven: tau_enc x rho(T) = C_t/V  (as overhead rises, viable zone shrinks)',W/2,20);
    if(fr<TOTAL){fr++;requestAnimationFrame(draw);}
    else{fr=0;requestAnimationFrame(draw);}
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver((es,ob)=>{if(es[0].isIntersecting){ob.disconnect();setup();requestAnimationFrame(draw);}},{threshold:0.2}).observe(cv);
  }else{setup();requestAnimationFrame(draw);}
  window.addEventListener('resize',setup);
})();
</script>
</div>

The condition gives a decision rule. When reformulation overhead is high and your competence estimate for the task type is low, collaboration costs more than it returns. You can lower the overhead by prompting more precisely, or improve the competence estimate by collecting failure cases until you know where the model is reliable. Both \\(\tau_{enc}\\) and \\(\rho(T)\\) improve with deliberate practice:

{% katex(block=true) %}
\tau_{enc}(t+1) = \tau_{enc}(t) + \alpha_{enc} \cdot \mathcal{L}_{prompt}(t)
{% end %}
{% katex(block=true) %}
\rho(T,\, t+1) = \rho(T,\, t) + \alpha_{cal} \cdot \mathcal{L}_{failure}(t)
{% end %}

where \\(\mathcal{L}_{prompt}\\) captures the implicit constraint you had to make explicit, and \\(\mathcal{L}_{failure}\\) is the update from a failure case: where the competence estimate was wrong, and in which direction. Both \\(\tau_{enc}\\) and \\(\rho(T)\\) are clamped to \\([0,1]\\) after each update, and the step sizes \\(\alpha_{enc}\\) and \\(\alpha_{cal}\\) should be small enough that a single event moves neither abruptly toward the boundary.

**Scope of this model.** These equations are a mental model for decisions, and nobody will compute \\(\tau_{enc}\\) to three decimal places. Their use is in naming the variables that decide whether collaboration adds value, and in giving a way to improve them. A feel for each develops with practice, and it is better calibrated each time a failure is analyzed and recorded.

## When the Model Breaks Down

The framework has three levers, \\(\tau_{enc}\\), \\(\rho(T)\\) and \\(C_t\\), and each fails in its own way.

**When \\(\tau_{enc}\\) is low**, you cycle through several reformulations before the AI engages with your actual constraint. The diagnosis is in the reformulation itself: what did the second prompt add to the first? That addition is an implicit constraint your encoding missed, so write it down and encode it next time. A running list of what you had to add on the second prompt is the most direct way to improve translation fidelity. It records what your mental model treats as obvious and your prompts never said.

**When \\(\rho(T)\\) is miscalibrated**, you discover errors late, after you have built on the output or after it has reached production. The remedy is a failure case library: for each task type where the AI's output was wrong, record the nature of the error and the direction of the miss. A statement such as "this model has \\(\rho \approx 0.6\\) on security-critical authentication flows and \\(\rho \approx 0.9\\) on test fixtures for pure functions" is then evidence from, say, 20 recorded interactions. Without the record, trust moves with the last few runs, good or bad.

**When \\(C_t\\) is high**, the collaboration takes more time than it is worth, and the first step is to ask why. High \\(C_t\\) almost always traces to one of two sources. One is low \\(\tau_{enc}\\): you reformulate repeatedly, so encoding is the bottleneck. The other is low \\(\rho(T)\\) in a domain with no calibration data yet, where you verify everything because you cannot yet trust the output. Both can be diagnosed, and both improve with deliberate effort.

## What the Framework Implies in Practice

**Both directions need practice.** Encoding intent into a prompt and decoding a response are different skills with different failure modes, and a weakness in either limits the collaboration. A precise, well-constrained prompter still gets little from a model if they accept its outputs uncritically and cannot tell confident nonsense from a sound answer.

**Trust spirals in both directions.** A run of good outputs builds trust and leads to more effective collaboration, and a run of failures erodes it and leads to underuse. The failure case library keeps \\(\rho(T)\\) tied to evidence: it turns a reaction such as "this model keeps failing me" into a per-task estimate of the kind shown above.

**The best pattern depends on the task.** By the breakeven condition \\(\tau_{enc} \cdot \rho(T) < C_t / V\\), the right strategy changes with the task. Highly decomposable work, such as test fixtures and documentation scaffolds, suits batch prompting, where encoding precision counts most. Novel design problems need fast iteration, where the latency of the whole loop of encoding, generating and decoding counts for more than the quality of any single prompt.

**Risk raises the overhead.** For safety-critical work the expected cost of an undetected error enters \\(C_t\\) as verification: review, testing and adversarial questioning. That overhead is the right cost for a high-stakes task, and lower throughput in exchange for far fewer propagated errors is the accurate accounting for such work.

**Task type decides whether collaboration adds value at all.** A 2024 meta-analysis of 106 experimental studies found that human-AI combinations performed significantly worse than the best of either alone on decision tasks, where people chose among a fixed set of options. Tasks that involved creating content showed significantly greater gains, with a positive but not statistically significant edge over the best of either alone<sup>[4]</sup>. The breakeven formula assumes the combination is worth optimizing. Where one party alone already does best, choose that party, since improving \\(\tau_{enc}\\) cannot make \\(V_{collab}\\) positive there. Check the task type before applying the breakeven analysis.

**Repeated delegation weakens the capacity to verify.** The model describes a single session. Over many sessions, repeated delegation of a cognitive task erodes the ability to do it alone, and with it the ability to catch the AI's errors on it. An engineer who hands every security review to an AI for six months may find their own security reasoning weaker just when a suspicious output needs it. The model has no term for this decay, so it optimizes each session and leaves the cost across sessions out. In practice, keep some high-stakes tasks that you do yourself, so that you can still verify the AI's work on the tasks next to them.

## Conclusion: The Engineer as Cognitive Director

The five properties of the engineering mindset still apply, and each now works across a boundary between two very different reasoning architectures. Translating across that boundary has become part of the engineering problem.

The levers are \\(\tau_{enc}\\), \\(\rho(T)\\) and \\(C_t\\), and all three improve with deliberate practice. The practice that moves them fastest is treating each failure as a calibration event, an update to what the AI does reliably on that task type.

I call the resulting role a cognitive director: an engineer who keeps the causal understanding of the problem, uses the AI to widen coverage and surface patterns, and checks every output against the invariants the AI cannot see.

---

### References

[1] Gomez, C., Cho, S. M., Ke, S., Huang, C.-M., & Unberath, M. (2023). Human-AI collaboration is not very collaborative yet: A taxonomy of interaction patterns in AI-assisted decision making from a systematic review. *arXiv preprint arXiv:2310.19778* ([link](https://arxiv.org/abs/2310.19778)).

[2] Lee, J. D., & See, K. A. (2004). Trust in Automation: Designing for Appropriate Reliance. *Human Factors*, 46(1), 50–80 ([link](https://doi.org/10.1518/hfes.46.1.50_30392)).

[3] Parasuraman, R., & Manzey, D. H. (2010). Complacency and Bias in Human Use of Automation: An Attentional-Information-Processing Framework. *Human Factors*, 52(3), 381–410 ([link](https://api-depositonce.tu-berlin.de/server/api/core/bitstreams/cafd2873-814b-4c59-bab1-addd42e249d2/content)).

[4] Vaccaro, M., Almaatouq, A., & Malone, T. (2024). When combinations of humans and AI are useful: A systematic review and meta-analysis. *Nature Human Behaviour*, 8, 2293–2303 ([link](https://doi.org/10.1038/s41562-024-02024-1)).

