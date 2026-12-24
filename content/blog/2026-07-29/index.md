+++
authors = ["Yuriy Polyulya"]
title = "The Iteration Trap"
description = "One more pass. That is the whole logic of a repair loop: whatever failed, better context and another attempt will fix it. For most failures the logic works, which is what makes it a trap for the rest. A recent complexity result proves that a specific class of task cannot be solved or verified within one bounded forward pass, and retrying the same pass changes nothing. Before paying for another pass, find out which of three ceilings the failure has hit."
date = 2026-07-29
updated = 2026-12-22
slug = "borrowed-guarantees-part4-ceiling-no-retry-clears"
draft = false

[taxonomies]
tags = ["distributed-systems", "ai", "formal-methods"]
series = ["borrowed-guarantees"]

[extra]
toc = false
series_order = 4
series_title = "Theorems Out of Warranty"
series_description = """<div class="series-lede">The most dangerous thing about an abstraction is that it never tells you when it stops covering what you assumed still held.</div><br/>Every multi-agent verification design runs on a theorem borrowed from somewhere else: the Condorcet Jury Theorem, Byzantine fault tolerance, the Universal Scalability Law, computational complexity bounds. Each one shipped with a warranty: conditions the proof depends on, fine print nobody reads until something breaks. Stochastic LLM committees operate outside several of those conditions by default, and a lapsed guarantee raises no error: it stops covering what it was never proven to cover. This series finds exactly where coverage runs out, and builds what replaces it."""
+++

Picture a distributed-systems liveness proof that exhausts a four-retry budget and returns nothing: zero usable characters on every attempt, with no near miss and no partial draft improving wave over wave.

*What if the fourth retry was never going to work, because no number of retries could?*

That's the iteration trap: a strategy that works often enough to feel universal, right up until it meets the one failure it was never built to solve.

Some repair loops are built on the working assumption that every failure is a grounding problem: better context, a sharper rubric, one more pass. Such a loop would treat this run like a task that was one clarifying fact away from passing. The two failures differ, and a retry budget spent on the wrong diagnosis is spent for nothing, however carefully each retry is executed.

[The Independence Illusion](@/blog/2026-07-08/index.md), [The Familiarity Bias](@/blog/2026-07-15/index.md) and [The Boolean Fallacy](@/blog/2026-07-22/index.md) each named a place where a borrowed guarantee stopped transferring cleanly to a stochastic committee: independence, unbiased judgment and complete verification coverage. Each was a clause assumed without notice and then found to fail under specific, checkable conditions. This one names a fourth, the most directly falsifiable of the four. It rests on a specific proof, posted as a preprint in 2025, that a specific class of task cannot be solved or verified within one bounded forward pass. Repeating that pass, in parallel or in sequence, does not change the outcome without decomposition.

## Framework Overview

The three rows below follow the order in which they were understood. The quality/grounding distinction was the first one a repair loop needed, because it is the most common case by volume: most failures are fixable with better context. The complexity ceiling was the second, harder-won distinction. A repair loop treating every exhausted budget as a grounding problem has no way to notice it's wrong until someone specifically goes looking for the signature that says otherwise. The MUS oscillation case was the third and most subtle, because it produces symptoms (an exhausted budget, no clean convergence) that look, from a sufficient distance, like either of the first two. Only a targeted check for a specific pair of trading-off constraint violations reveals what is happening.

| Failure mode | What's actually wrong | Correct intervention |
| :--- | :--- | :--- |
| **Quality ceiling** | Solvable, but poorly grounded: missing context, ambiguous spec, weak repair signal | Better grounding, repair context, synthesis over partial passes |
| **Complexity ceiling** | Beyond what a bounded number of forward passes can solve or verify at all | Decomposition: break the task into pieces a pass can carry |
| **MUS oscillation ceiling** | The constraint set itself contains a minimal unsatisfiable subset, so sequential repair cycles without ever converging | Parallel cluster-solve that decides jointly which constraint gives way, then an integration pass. The conflict is mutual and independent of task size, so neither sequential repair nor decomposition helps |

Three failure modes look alike from the outside. All three exhaust a retry budget without a passing output, and all three read identically on a dashboard that logs only a generic failed status once the budget runs out. Only one of them yields to the intervention most repair loops default to.

## The Theorem That Draws the Line

<span id="thm-1"></span>

<details>
<summary>Theorem 1 (Sikka & Sikka): a computational ceiling on what a bounded forward pass can solve or verify</summary>

**Theorem 1** (Sikka & Sikka, 2025). Given a prompt of length {% katex() %}N{% end %} containing a computational task of complexity {% katex() %}O(n^3){% end %} or higher, where {% katex() %}n < N{% end %}, a transformer-based language model will unavoidably hallucinate in its response, both when generating a solution and when verifying one {{ cite(ref="1", title="Sikka, V. & Sikka, V. (2025). Hallucination Stations: On Some Basic Limitations of Transformer-Based Language Models, arXiv:2507.07505") }}.

</details>

> Self-attention inside a single forward pass costs {% katex() %}O(N^2){% end %} for a prompt of length {% katex() %}N{% end %}. A task genuinely requiring {% katex() %}O(n^3){% end %} or more to solve or check has a computation bill the pass structurally cannot pay, regardless of how the prompt is worded. This holds for the model producing an answer and for a second model checking that answer, because the checker pays the same bill. That changes the calculus: a second, independent verification layer, the fix [The Familiarity Bias](@/blog/2026-07-15/index.md) and [The Boolean Fallacy](@/blog/2026-07-22/index.md) spent considerable space on, does nothing against this ceiling. A second reader bound by the same computational budget as the first reader cannot verify what the first reader cannot solve, no matter how independently the two are configured.

The theorem's reach goes past its statement: it makes multi-agent orchestration with external verification *structurally necessary* for a specific class of task. If one forward pass provably cannot solve or verify something above this bound, then any number of parallel attempts, each still bounded by the same per-pass budget, cannot get there either without decomposition. The theorem does not guarantee that iteration plus ensembling is *sufficient* once decomposition happens. It establishes the floor below which single-pass approaches always fail and says nothing about how far a properly decomposed approach can reach.

A repair loop past that floor without knowing it runs one more wave, then another, past the point any of them could help. That behavior has a well-studied name in organizational psychology. That field studied it for a different reason entirely. Human decision-makers facing a failing course of action tend to increase their commitment to it, especially once they're personally invested in having chosen it. They escalate resource commitment in a way that tracks sunk cost more than the odds of success {{ cite(ref="2", title="Staw (1976). Knee-Deep in the Big Muddy: A Study of Escalating Commitment to a Chosen Course of Action, Organizational Behavior and Human Performance 16, 27–44") }}. The mechanisms differ, since a repair loop has no ego and no sunk-cost bias, only a missing measurement. The resulting shape is identical: continued investment in a strategy whose success probability, past a specific and identifiable point, is exactly zero.

Rational-choice theory gives the exact benchmark this bias departs from. A decision-maker who has already spent a sunk cost {% katex() %}S{% end %} should continue only if the expected marginal benefit of the next unit of effort exceeds its marginal cost, {% katex() %}E[\Delta V] > C_{\text{marginal}}{% end %}. The sunk cost {% katex() %}S{% end %} appears nowhere in that inequality, because no future decision can recover money or effort already spent. The sunk-cost bias this post just borrowed as an analogy is the empirical, well-documented case of a decision-maker weighting {% katex() %}S{% end %} as though it belonged on the benefit side of that ledger anyway {{ cite(ref="3", title="Arkes, H.R. & Blumer, C. (1985). The Psychology of Sunk Cost, Organizational Behavior and Human Decision Processes 35, 124–140") }}. A repair loop avoids that specific error only because it has no ledger at all, and no term for {% katex() %}E[\Delta V]{% end %} on any wave past the first. That failure is worse in one specific sense: the loop never computes the one number the rational rule depends on.

## Measuring the Ceiling Before Retrying Against It

Theorem 1 says a ceiling exists. It does not, by itself, tell a running system where that ceiling sits for the task in front of it. That takes a measured, structural estimate computed before the first retry wave.

<span id="def-1"></span>

<details>
<summary>Definition 1 (Structural Task Complexity): a pre-loop estimate combining constraint softness, predicate-type diversity, and their interaction</summary>

**Definition 1** (Structural Task Complexity). Given a constraint corpus with soft-constraint fraction {% katex() %}s{% end %} (the share of constraints that are advisory, with no hard gate) and predicate-type diversity {% katex() %}d{% end %} (the count of distinct constraint-predicate kinds present, normalized against the total kinds the system recognizes):

{% katex(block=true) %}
TCC_{\text{structural}} = 1 + k_{\text{soft}} \cdot s + k_{\text{type}} \cdot d + k_{\text{cross}} \cdot (s \cdot d)
{% end %}

The cross term captures a compounding effect neither {% katex() %}s{% end %} nor {% katex() %}d{% end %} alone predicts. A corpus that is both heavily advisory *and* structurally diverse is harder to satisfy than either property alone suggests. Ambiguity in what's required (high {% katex() %}s{% end %}) compounds with variety in how it is checked (high {% katex() %}d{% end %}), beyond adding to it linearly.

</details>

> A task with ten hard, narrowly-typed constraints is more tractable than a task with ten mostly-advisory constraints spanning five different kinds of check, even at the same raw constraint count. The second task is more complex in a way a simple count misses, and the cross term keeps the estimate from missing it.

The routing decision blends this estimate with an empirical signal from a small probe of the pool's early behavior and takes whichever indicates higher difficulty. A penalty applies when the two disagree sharply enough to suggest the structural estimate is unreliable for this task. A pre-loop complexity signal this cheap to compute, run once before the first wave, turns "we noticed the ceiling after burning the budget" into "we routed around the ceiling before spending it". Stated as a design invariant, that is the practical difference this post argues for.

## Where the Cubic Bound Actually Comes From

The theorem's headline number deserves a derivation. Self-attention, the mechanism every transformer layer runs to let each token weigh every other token, computes a full pairwise attention matrix. For a sequence of length {% katex() %}N{% end %}, that is {% katex() %}O(N^2){% end %} pairwise comparisons, repeated across a fixed number of layers, which gives a *single forward pass* an {% katex() %}O(N^2){% end %} computational budget per layer stack. Some tasks genuinely require {% katex() %}O(n^3){% end %} or higher-order computation to solve: certain classes of combinatorial optimization, some multi-step constraint-satisfaction proofs, exhaustive case analysis over an unbounded branching factor. Such a task has a computation bill that a single bounded forward pass cannot pay. That holds no matter how the input is structured.

Illustrative constants, none of them measured, make the shape of that gap concrete. The chart sets a per-pass budget growing as {% katex() %}O(n^2){% end %} against a task requirement growing as {% katex() %}O(n^3){% end %} for the same {% katex() %}n{% end %}, with the task size set equal to the sequence length:

<div style="margin:1.5em 0;">
<canvas id="chart-complexity-ceiling" aria-label="Chart showing two growth curves against task size n. A blue curve, the per-pass compute budget, grows as n squared. A red curve, the computation a cubic-complexity task requires, grows as n cubed. The budget curve is higher for small n, but the two curves cross once, and past that crossing the requirement curve permanently and increasingly exceeds the budget curve, illustrating why a bounded forward pass cannot solve tasks whose complexity is cubic or higher once the task is large enough." style="width:100%; aspect-ratio:700/440; border:1px solid #e0e0e0; border-radius:4px; background:#fff; display:block;"></canvas>
<script>
(function () {
  const canvas = document.getElementById('chart-complexity-ceiling');
  const ctx = canvas.getContext('2d');
  let W, H, pw, ph, frame = 0;
  const L = 66, R = 40, T = 30, B = 50;
  const totalFrames = 180;
  const nMax = 70;
  const SIM = 200;
  const kBudget = 50;
  const nVals = [], budgetVals = [], reqVals = [];
  for (let i = 0; i <= SIM; i++) {
    const n = (i / SIM) * nMax;
    nVals.push(n);
    budgetVals.push(kBudget * n * n / 1000);
    reqVals.push(n * n * n / 1000);
  }
  const yMax = Math.max(budgetVals[SIM], reqVals[SIM]) * 1.05;
  const px = i => L + (nVals[i] / nMax) * pw;
  const py = v => T + (1 - v / yMax) * ph;
  function setupCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    W = rect.width; H = rect.height;
    pw = W - L - R; ph = H - T - B;
  }
  function drawAxes() {
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(L, T); ctx.lineTo(L, T + ph); ctx.lineTo(L + pw, T + ph); ctx.stroke();
    ctx.fillStyle = '#444'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('task size n', L + pw / 2, H - 10);
    ctx.save(); ctx.translate(16, T + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('compute units (thousands)', 0, 0); ctx.restore();
    ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
    for (let n = 0; n <= nMax; n += 10) {
      const x = L + (n / nMax) * pw;
      ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(x, T + ph); ctx.lineTo(x, T + ph + 5); ctx.stroke();
      ctx.fillText(n, x, T + ph + 18);
    }
    ctx.textAlign = 'right';
    for (let v = 0; v <= yMax; v += 50) {
      const y = py(v);
      ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(L, y); ctx.lineTo(L - 5, y); ctx.stroke();
      ctx.fillText(Math.round(v), L - 8, y + 4);
    }
  }
  function seg(arr, ds, color, lw) {
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
    ctx.moveTo(px(0), py(arr[0]));
    for (let i = 1; i <= ds; i++) ctx.lineTo(px(i), py(arr[i]));
    ctx.stroke();
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawAxes();
    const progress = Math.min(frame / totalFrames, 1);
    const ease = progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress;
    const ds = Math.max(1, Math.min(Math.floor(ease * SIM), SIM));
    seg(budgetVals, ds, '#2980b9', 2.5);
    seg(reqVals, ds, '#c0392b', 2.5);
    const crossIdx = Math.round((50 / nMax) * SIM);
    if (ds >= crossIdx) {
      ctx.beginPath(); ctx.arc(px(crossIdx), py(budgetVals[crossIdx]), 4, 0, Math.PI * 2);
      ctx.fillStyle = '#444'; ctx.fill();
      ctx.fillStyle = '#444'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('n = 50: requirement overtakes budget, permanently', px(crossIdx), py(budgetVals[crossIdx]) - 12);
    }
    if (progress >= 1) {
      ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
      ctx.fillStyle = '#2980b9'; ctx.fillText('budget ~ O(n^2)', px(Math.round(SIM * 0.15)), py(budgetVals[Math.round(SIM * 0.15)]) - 12);
      ctx.fillStyle = '#c0392b'; ctx.fillText('requirement ~ O(n^3)', px(Math.round(SIM * 0.78)), py(reqVals[Math.round(SIM * 0.78)]) - 12);
    }
    if (frame < totalFrames) { frame++; requestAnimationFrame(draw); }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries, observer) => {
      if (entries[0].isIntersecting) { observer.disconnect(); setupCanvas(); requestAnimationFrame(draw); }
    }, { threshold: 0.2 }).observe(canvas);
  } else { setupCanvas(); requestAnimationFrame(draw); }
  window.addEventListener('resize', () => { if (frame >= totalFrames) { setupCanvas(); draw(); } });
})();
</script>
</div>

Unlike the correlation-proxy curves in [The Independence Illusion](@/blog/2026-07-08/index.md), which swap dominance and then converge again, these two keep pulling apart after the crossing. Below the crossing point a generous quadratic budget comfortably covers the cubic requirement, because small tasks are cheap relative to what a pass can pay. Past it, the gap compounds, because a cubic term asymptotically outruns a quadratic one whatever constants are chosen. Different constants move where the crossing happens, and some crossing always happens.

Chain-of-thought deserves care here, because the easy version of this argument, that longer reasoning traces never change which complexity class is reachable, overstates what complexity theory has shown. That version fails. A transformer restricted to a single pass with no intermediate output is provably confined to a narrow circuit-complexity class. Given a *polynomial* number of chain-of-thought steps and a mild generalization of standard pre-norm, the same architecture recognizes exactly the class of polynomial-time solvable problems, {% katex() %}O(n^3){% end %} and beyond included {{ cite(ref="4", title="Merrill & Sabharwal (2024). The Expressive Power of Transformers with Chain of Thought, arXiv:2310.07923") }}. The ceiling this post is built around makes a narrower claim than "transformers can never reach {% katex() %}O(n^3){% end %} by any means", which would be false. It is a claim about *budget*. A retry loop spending a small, fixed number of waves, each capped at a practical context length, is nowhere near the chain-of-thought length the theory requires. No deployed repair loop scales reasoning length polynomially with a task's complexity, because nothing in the loop knows that complexity until the structural estimate from the previous section computes it. Decomposition, seen this way, is the practical version of what unbounded chain-of-thought does in principle: both convert one bounded pass into many smaller ones stitched together. The difference is that decomposition targets the added computation deliberately, at the structure the task actually has, where an undifferentiated pile of extra tokens can only hope to land in the right place.

The load-bearing distinction is between "the model didn't try hard enough" and "the model structurally cannot get there". Most retry loops do not measure it by default, including well-designed ones with sound repair logic and real grounding improvements between waves.

## Why the Two Failures Look Identical From Outside

Before this distinction is drawn explicitly, a retry loop treats every exhausted budget the same way. At any single wave boundary they are the same event from the loop's point of view. A wave ends with no passing proposal, the retry budget allotted for the task runs out, and the loop tries again with better context. That is the right response in exactly one case: the task is solvable and the previous attempts failed for lack of grounding. When the task is structurally beyond the current pass depth, it is the wrong response repeated at full cost, because every retry under that condition produces the same class of failure.

<span id="heuristic-1"></span>

<details>
<summary>Working Heuristic 1: Distinguishing a Complexity Ceiling From a Quality Ceiling, Mid-Loop</summary>

**Working Heuristic** (Ceiling Discrimination, neither derived nor validated). Three signals are real and independently motivated by the framework's design: failure-signature entropy (do successive failures cluster around the *same* structural gap, or wander), retry slope (is the verification score trending upward across waves, or flat), and the product {% katex() %}N_{\text{eff}} \times CG_{\text{mean}}{% end %} (does the pool's effective diversity collapse as retries accumulate). The combination rule stated here is this post's proposed reading of how the three signals compose, and it is unproven. A calibrated minimum count of the three signals (flat slope, clustered signature, collapsing diversity) must cross their thresholds, short of requiring all three. An improving slope with wandering signatures indicates a quality ceiling instead. The count itself is a tunable bar, calibrated like the separation threshold in [The Independence Illusion](@/blog/2026-07-08/index.md), and nobody has validated it against labeled outcomes. It carries the evidentiary weight of a motivated heuristic, far below Krum's breakdown-point proof or Rice's theorem elsewhere in this series.

</details>

> A quality-ceiling task's failures look different from each other, wave to wave, because each retry is genuinely exploring a different part of the problem. A complexity-ceiling task's failures start looking like each other almost immediately, because there is only one place to fail once the task is beyond the pass depth. Each attempt meets the same wall from a slightly different angle, however much the repair context varies.

{% mermaid() %}
flowchart TD
    classDef gate fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef alt fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    A[Retry exhausted:<br/>no passing proposal] --> B{Failure signature<br/>clustered + flat slope?}
    B -->|no: wandering, improving| C[Quality ceiling:<br/>better grounding, repair context]:::ok
    B -->|yes: same wall, repeated| D{MUS structure:<br/>isolable unsat subset?}
    D -->|yes| E[MUS oscillation:<br/>parallel cluster-solve + integration]:::alt
    D -->|no| F[Complexity ceiling:<br/>decompose, don't retry whole]:::alt
{% end %}

<figcaption>Figure 1: the routing decision a repair loop needs before spending the rest of its budget. Three failure modes call for three corrective actions and share one surface symptom.</figcaption>

## The Third Ceiling: When the Constraints Themselves Can't All Be Satisfied At Once

Neither the quality ceiling nor the complexity ceiling accounts for a third failure shape, which this post's framework table calls MUS oscillation. The name comes from constraint-satisfaction and SAT-solving theory. A minimal unsatisfiable subset is a set of constraints within a larger corpus that cannot all be satisfied simultaneously, regardless of how the rest of the corpus is handled, while removing any one of them makes the rest satisfiable. A repair loop chasing this failure sequentially (fix the failing constraint, re-verify, find that a *different* constraint now fails as a side effect, fix that one, watch the first break again) oscillates indefinitely. In the two-constraint case it is solving a conflict one constraint at a time, and every fix to one side of a mutual incompatibility reopens the other side. A retry budget spent this way looks from the outside like slow, noisy progress, with scores fluctuating and the failing constraint changing from wave to wave. Measured across waves, the signature is clustered and the slope is flat. Every failure lands on one of the same two constraints, and each gain on one side is paid back as a loss on the other, so the score has no trend. That puts it on the clustered, flat-slope branch of Figure 1, next to the complexity ceiling. The two stay confused until someone plots the specific pair of violations against each other and notices they've been trading places the entire time.

<span id="def-2"></span>

<details>
<summary>Definition 2 (MUS Oscillation): sequential repair against a genuinely conflicting constraint pair cannot converge</summary>

**Definition 2** (MUS Oscillation). Let constraints {% katex() %}A{% end %} and {% katex() %}B{% end %} form a minimal unsatisfiable subset: no assignment satisfies both simultaneously, and neither constraint alone is unsatisfiable. A sequential repair process that revises a proposal to satisfy whichever constraint most recently failed, without considering the pair jointly, produces an infinite oscillation. Satisfying {% katex() %}A{% end %} at wave {% katex() %}k{% end %} necessarily leaves {% katex() %}B{% end %} unsatisfied, satisfying {% katex() %}B{% end %} at wave {% katex() %}k+1{% end %} necessarily reopens {% katex() %}A{% end %}, with no fixed point reachable through this update rule regardless of how many waves the retry budget allows.

</details>

> Two doors, on opposite ends of a room, each needs to be closed for the room to count as secure, and closing one always requires walking through the other, which reopens it. A repair process that closes whichever door was open last, one at a time, will pace back and forth between them forever, and adding more time to pace does not change the outcome. The fix is noticing the two doors are connected and deciding both together, in one pass: which door stays closed, or whether the rule for the room has to change.

The corrective mechanism this failure shape needs is structurally different from the other two, more grounding (the quality-ceiling fix) and decomposition into smaller independent subtasks (the complexity-ceiling fix). It needs a parallel cluster-solve. First identify which constraints form the mutually conflicting cluster, then treat the whole cluster as one problem. A true minimal unsatisfiable subset has no assignment that satisfies every member. The joint solve therefore decides which member gives way, with the whole cluster in view, or reports to the corpus's author that the constraints conflict. An integration pass then reconciles that decision with the rest of the corpus. Sequential repair, however many waves it's given and however sophisticated the repair context supplied on each one, is the wrong shape of algorithm for this failure. It applies a technique built for independent, one-at-a-time constraint violations to a pair of constraints whose violations are coupled.

{% mermaid() %}
flowchart TD
    classDef gate fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef bad fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray:4 4;
    classDef ok fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    A["Wave k: fix A, B breaks"] --> B["Wave k+1: fix B, A breaks"]
    B -.->|sequential repair, no fixed point| A
    A -.-> C{"Detected: MUS<br/>isolation evidence?"}:::gate
    C -->|yes| D["Cluster A,B jointly<br/>solve as one problem"]:::ok
    D --> E["Integration pass:<br/>reconcile with rest of corpus"]:::ok
{% end %}

<figcaption>Figure 2: MUS oscillation, and the exit from it. Sequential repair (top loop, dashed) never converges by construction. The fix is to recognize the loop and solve jointly.</figcaption>

## What the Verifier Owes This Same Bound

The theorem's second half is easy to under-weight: a verifier checking a solution pays the same computational bill as a model producing one. For a task where *verifying* correctness requires reasoning of comparable depth to generating it (checking a distributed-systems liveness proof under partial synchrony is the canonical case), the verifier's scores become unreliable. They fail in exactly the way the theorem predicts. Unless it is named, that unreliability looks like ordinary verifier noise. Picture a verifier returning a confident 0.0 with a sophisticated, multi-paragraph explanation on a task's hardest instances. That is consistent with a verifier that understands the domain and still cannot produce a reliable verdict on the specific claim. Ordinary miscalibration would look different. The distinction has operational consequences: ordinary miscalibration is fixable by recalibrating against more observations of the same task class. A structural verification ceiling cannot be fixed that way: collecting more observations of tasks the verifier cannot reliably check just produces a larger, equally unreliable sample. Recalibrating against unreliable ground truth cannot recover a signal that was never there. [The Independence Illusion](@/blog/2026-07-08/index.md) opened the series with the same shape of failure, one signal over. A vote count was supposed to mean more independent confirmation until correlation broke that link invisibly. A confidence score is supposed to mean calibrated accuracy until a complexity ceiling breaks that link the same way. Neither breakdown shows in the number a dashboard displays.

## When the Verifier Itself Needs to Decompose the Question

The consequence of the verifier sharing the generator's computational ceiling goes beyond unreliable verifier scores. It also implies a specific, testable fix: if a single verification call can't reliably check a claim requiring {% katex() %}O(n^3){% end %}-class reasoning, decompose the *verification* the same way a well-designed generation pipeline decomposes the *generation*. A claim rated at or above a measured complexity threshold gets an explicit instruction appended to the verifier's prompt before the first wave runs. The verifier decomposes the claim into sub-claims, verifies each sub-claim's reasoning depth independently, and surfaces any sub-claim whose required reasoning exceeds what a single verification pass can reliably check as its own distinct signal. Folded into one aggregate score, the unreliable partial verdict would look as confident as every other check on the page.

That signal, a sub-claim marked as exceeding the verifier's reliable reasoning budget, is different in kind from an ordinary failed check. An ordinary failed check says "this claim is false". A budget-exceeded sub-claim says "no verdict here can be trusted regardless of which way it leans". Treating the two as interchangeable is the error this post's failure taxonomy prevents one layer up. Here it is made in the layer meant to catch the original error.

[The Boolean Fallacy](@/blog/2026-07-22/index.md) argued for the same discipline at the level of a single check's evidence. Collapsing "verified false" and "no reliable method exists to verify this" into one signal destroys exactly the information a repair loop needs to route correctly. Here it recurs one level up the stack. A verifier's aggregate score, produced without this decomposition, silently mixes "this sub-claim is genuinely wrong" with "this sub-claim exceeds what I can reliably check". The result is a single number that looks the same regardless of which is actually true underneath it.

## Calibration Drift as a Symptom

A separate diagnostic, unrelated on its face to task complexity, turns out to be entangled with it in a way that needs naming explicitly. A calibration-drift detector watches whether a system's stated confidence continues to track its actual accuracy over time, flagging a changepoint when the two diverge. The standard interpretation of a fired drift alert is distributional shift: the input population has changed, and the model's calibration, tuned against an earlier distribution, no longer applies.

The standard interpretation misses a second explanation that is harder to tell apart. Genuine distributional shift and a population of tasks pressing against a computational ceiling show the same symptom: stated confidence decoupling from actual accuracy over a tracked window of observations. A drift detector is, by design, agnostic to *why* the decoupling happened, and it only measures that it did. That agnosticism is a reasonable design choice for a general-purpose detector, and it means the detector alone cannot diagnose this failure mode. A model reasoning about a task beyond its computational budget need not produce confidence scores that track its poor accuracy on that task. Its confidence tokens can decouple statistically from correctness because the failure is structural. The model is not uncertain in the ordinary, well-calibrated sense. Take a suspiciously low pass rate on a task class *and* a fired calibration-drift changepoint on the same class, at the same time. Together they fit either genuine distributional shift or a population of tasks that has crossed the complexity ceiling. A drift detector built to answer "has the input distribution changed" cannot, on its own, distinguish the two causes. A complexity-estimated task-difficulty score, computed independently and cross-referenced against the drift signal, would disambiguate them. High estimated complexity on the tasks driving the drift alert points at the ceiling, and low estimated complexity points at genuine distributional shift.

## Framework in Practice: A Liveness Proof That Should Have Been Decomposed

The scenario below is a worked illustration, built to make the discrimination test legible against a concrete case. A liveness-proof task, of this general shape, exhausts its full retry budget and produces effectively zero usable proof content on every attempt. There is no partial derivation improving wave over wave, only a near-total absence of progress repeated across the whole budget. The diagnostic readings walked through below (signature clustering, retry slope, diversity collapse, measured against this post's discrimination test) show how that outcome would read under the framework just derived.

A committee is asked to design a Byzantine fault-tolerant consensus protocol and prove three properties jointly. They are safety under equivocation, a liveness bound under partial synchrony, and a leader-replacement mechanism terminating in a specific bounded number of rounds. That is a compound proof obligation. The run exhausts its full retry budget, each attempt starting fresh from a slightly different angle and arriving at the same wall regardless. Read through this post's discrimination signals, the illustration shows three things. The failure signature is tightly clustered across all four attempts, each stalling at about the same point in the liveness argument. The verification score shows no meaningful upward trend across waves. The pool's effective diversity, measured independently of the score, collapses as retries accumulate, as different explorers at different temperatures converge on the same incomplete shape of failure. It is the complexity-ceiling signature. It illustrates what it would mean for every one of the four retry waves to have been spent re-attempting a derivation whose required reasoning depth exceeded what a single pass, however well-grounded, could supply.

Without a ground-truth oracle for a task this hard, the diagnosis is underdetermined between two explanations: a complexity-ceiling failure, or a severe grounding failure that produces an identical signature. The task's correct terminal state keeps that uncertainty: escalation to a human reviewer, with the accumulated failure signature attached. A fifth automated retry would burn budget against a wall the first four attempts already mapped. The escalation decision is itself measured. The failure-signature clustering, retry-slope and diversity-collapse signals that identified the ceiling are the artifact a human reviewer needs to pick up the diagnosis where the automated loop stopped. Suppose complexity routing had been wired in ahead of time. The same task profile (a compound proof obligation, high estimated structural complexity) would have triggered decomposition or the same human escalation before any retry budget was spent. The diagnosis is cheap once you know what to measure, and the four exhausted waves in this scenario are the cost of not measuring first.

## Where This Sits Against "More Test-Time Compute Always Helps"

A broader industry narrative treats additional inference-time computation (longer chains of thought, more retries, larger committees) as a roughly monotonic lever. In that story, more compute spent at inference time reliably buys more capability, the same way more pretraining compute reliably bought more capability across the previous scaling era. This post qualifies that narrative without rejecting it. The qualification concerns *how* the compute is added: the complexity-theory result cited earlier says enough compute can help in principle, given chain-of-thought that scales with the problem's size. The gap is that "more test-time compute" in ordinary practice means a roughly fixed increment: a longer trace, one more retry wave, a bigger committee. Reasoning length is rarely scaled to a measured task complexity, which the loop does not otherwise know. Additional undifferentiated compute helps precisely up to the point where the task's required computation crosses what the available architecture, at whatever per-pass budget it operates under, can pay. Past that point the return on more compute flattens to zero, and from the outside the task looks merely difficult, when it is structurally unreachable at the undifferentiated compute on offer.

The distinction carries the series' recurring point. A monotonic-return assumption and a bounded-return-then-flat assumption give identical advice for the easy majority of tasks (add more compute, it helps) and opposite advice for the minority of tasks past the ceiling. The monotonic assumption says "add more" and the bounded assumption says "stop, decompose." Across a fleet of tasks, getting that minority wrong turns one task's wasted retry budget into a systematic, compounding cost. Nobody notices it until someone measures the failure-signature clustering described here, task class by task class.

## The Retry Budget as an Economic Decision

Every failure mode this post has named shares a common consequence, stated in the vocabulary the whole series opened with: an undiagnosed ceiling is a cost problem that looks like a quality problem. A four-wave retry budget spent entirely against a complexity ceiling is four waves of full generation, full verification, and full synthesis cost, purchasing zero marginal progress toward a passing output. This series has argued throughout that every additional unit of computation should be justified by a measured gain.

The correct operational posture treats a repair loop's retry budget as three resources for three corrective actions. Budget meant for decomposition spent on more grounding attempts, or budget meant for a parallel cluster-solve spent on sequential single-constraint patches, is waste with a specific, computable cost. A team that measures failure-signature entropy and retry slope before committing the remaining budget makes an economic decision. It brings the same rigor [The Independence Illusion](@/blog/2026-07-08/index.md) applied to ensemble sizing: how many more units of computation does the next retry buy, given what has already been observed?

## What This Series Has Not Shown: Four Guarantees Failing At Once

Each post in this series held three of the four borrowed guarantees fixed while examining the one that failed to transfer. [The Independence Illusion](@/blog/2026-07-08/index.md) used a correlated pool and never asked whether its verifier was also same-family-biased. [The Familiarity Bias](@/blog/2026-07-15/index.md) held the constraint corpus's coverage as given while examining judge bias. [The Boolean Fallacy](@/blog/2026-07-22/index.md) held pool-level aggregation and complexity constant while examining verification epistemics. This post held the other three constant while examining the complexity ceiling in isolation. That makes each mechanism legible on its own terms, and it leaves a real question open. A pool that is simultaneously correlated, judged by a same-family verifier, evaluated against a compound claim, and pressed near its complexity ceiling is not obviously the sum of four independent, additive risks. The combination is plausibly worse, possibly nonlinearly worse, than any single post's treatment predicts. Correlated agents pressed against a ceiling may fail in a *more* clustered way than either factor alone. A same-family verifier checking a compound claim near that same ceiling has less independent signal to catch it with than this series' separate treatments of bias and coverage each assumed. Nothing in these four posts measures that interaction, and saying so plainly is more useful than letting four separate, individually accurate treatments imply a completeness they don't have.

{% cognitive_map(root="The Iteration Trap") %}
{
  "groups": [
    {"theme": "A Proved Ceiling, Not a Vibe", "c": "mint", "points": [
      [1, "Theorem 1: A Ceiling on What One Pass Can Solve or Verify", "An O(n cubed) or higher task in a bounded forward pass causes unavoidable hallucination, and the bound hits the model generating a claim and the model verifying it equally. A second, independently-configured reader bound by the same per-pass budget cannot verify what the first reader cannot solve."],
      [2, "Necessary, Not Sufficient", "The theorem makes external, decomposed verification structurally necessary for tasks above the bound. It does not guarantee that iteration plus ensembling is sufficient once decomposition happens: it establishes the floor below which a single pass always fails and leaves open how far a properly decomposed approach can reach."],
      [3, "A Repair Loop With No Ledger At All", "The loop's escalating behavior resembles sunk-cost bias in outcome, but the mechanism is worse. It never computes the marginal-benefit term at all on any wave past the first. A biased human decision-maker at least miscounts it."],
      [4, "Measuring the Ceiling Before Retrying Against It", "Definition 1's structural complexity estimate, combining soft-constraint fraction, predicate-type diversity, and their cross term, is computed once before the first wave. That turns noticing the ceiling after burning the budget into routing around it before spending it."]
    ]},
    {"theme": "Where the Bound Comes From, and Where It Doesn't Apply", "c": "sky", "points": [
      [5, "The Crossing That Never Reverses", "A quadratic per-pass budget against a cubic task requirement crosses once and then keeps pulling apart, unlike this series' earlier correlation-proxy curves, which converge again, because a cubic term asymptotically outruns a quadratic one whatever constants illustrate it."],
      [6, "Chain-of-Thought Changes the Claim, Not the Conclusion", "Given a polynomial number of reasoning steps, the same architecture can in principle reach any polynomial-time-solvable problem. The ceiling this post is built around concerns a fixed, small retry budget, and decomposition is the practical, deliberate version of what unbounded chain-of-thought does in principle."],
      [7, "Three Failures, One Identical Symptom", "A quality ceiling, a complexity ceiling, and a MUS-oscillation failure all exhaust a retry budget the same way from a single wave's vantage point. Only signals measured across waves tell them apart, and a single wave cannot."],
      [8, "A Working Heuristic, Named as One", "Failure-signature clustering, flat retry slope, and collapsing effective diversity are this post's proposed, unproven reading of how three real signals compose. It carries the evidentiary weight of a motivated heuristic, below that of the theorems elsewhere in this series."]
    ]},
    {"theme": "The Third Ceiling, and the Verifier's Own Exposure", "c": "peach", "points": [
      [9, "MUS Oscillation, Definition 2", "Two constraints that cannot both be satisfied at once make sequential single-constraint repair oscillate forever, because fixing one necessarily reopens the other. The fix is a joint cluster-solve across the whole conflicting set at once, which for a true conflict decides which constraint gives way."],
      [10, "The Verifier Pays the Same Bill", "A confident, sophisticated-looking verdict on a task's hardest instances is consistent with a verifier that structurally cannot check that specific claim. Ordinary miscalibration looks different. No amount of recalibration against more observations recovers a signal that was never there to calibrate against."],
      [11, "Decomposing the Verification Itself", "A claim above a measured complexity threshold gets its own verifier instructed to decompose into sub-claims and flag any sub-claim exceeding its reliable reasoning budget as its own distinct signal, different in kind from an ordinary failed check."],
      [12, "Two Causes, One Statistical Signature", "A genuine distributional shift and a population of tasks pressing against the complexity ceiling produce the identical calibration-drift alert. A drift detector alone cannot tell them apart without an independent complexity estimate cross-referenced against it."]
    ]},
    {"theme": "The Economics of Not Measuring First", "c": "rose", "points": [
      [13, "The Liveness Proof That Should Have Been Decomposed", "A clustered failure signature, a flat score trend, and collapsing diversity across four exhausted waves is the complexity-ceiling signature. The correct terminal state is escalation to a human reviewer. A fifth automated retry would hit the wall the first four already mapped."],
      [14, "Not a Rejection of More Compute, a Bounded Qualification", "Additional undifferentiated compute helps up to the point a task's required computation crosses what the architecture can pay. Past that point the return doesn't degrade gracefully. It flattens into genuine zero marginal return."],
      [15, "Three Resources, Not One", "A retry budget is three different resources for three different corrective actions. Spending budget meant for decomposition on more grounding, or budget meant for cluster-solving on more sequential patches, has a specific, computable cost."],
      [16, "Four Guarantees, Never Tested Failing Together", "Each post in this series held three of the four borrowed guarantees fixed while examining the one it failed to transfer. Left open: whether a pool simultaneously correlated, same-family-judged, compound-claimed, and near its own complexity ceiling fails in a worse, possibly nonlinear way no single post's treatment predicts."],
      [17, "A Computational Ceiling and an Informational One Look the Same", "Decomposition fixes a genuinely computational ceiling, where the reasoning fits into pieces a bounded pass can carry. It does nothing for an informational ceiling needing a piece of context that was never in the token set to begin with, and the two present identically from outside the loop."]
    ]}
  ]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**A Proved Ceiling, Not a Vibe**

1. An O(n cubed) or higher task in a bounded forward pass causes unavoidable hallucination, and the bound hits the model generating a claim and the model verifying it equally. A second, independently-configured reader bound by the same per-pass budget cannot verify what the first reader cannot solve.
2. The theorem makes external, decomposed verification structurally necessary for tasks above the bound. It does not guarantee that iteration plus ensembling is sufficient once decomposition happens: it establishes the floor below which a single pass always fails and leaves open how far a properly decomposed approach can reach.
3. The loop's escalating behavior resembles sunk-cost bias in outcome, but the mechanism is worse. It never computes the marginal-benefit term at all on any wave past the first. A biased human decision-maker at least miscounts it.
4. Definition 1's structural complexity estimate, combining soft-constraint fraction, predicate-type diversity, and their cross term, is computed once before the first wave. That turns noticing the ceiling after burning the budget into routing around it before spending it.

**Where the Bound Comes From, and Where It Doesn't Apply**

5. A quadratic per-pass budget against a cubic task requirement crosses once and then keeps pulling apart, unlike this series' earlier correlation-proxy curves, which converge again, because a cubic term asymptotically outruns a quadratic one whatever constants illustrate it.
6. Given a polynomial number of reasoning steps, the same architecture can in principle reach any polynomial-time-solvable problem. The ceiling this post is built around concerns a fixed, small retry budget, and decomposition is the practical, deliberate version of what unbounded chain-of-thought does in principle.
7. A quality ceiling, a complexity ceiling, and a MUS-oscillation failure all exhaust a retry budget the same way from a single wave's vantage point. Only signals measured across waves tell them apart, and a single wave cannot.
8. Failure-signature clustering, flat retry slope, and collapsing effective diversity are this post's proposed, unproven reading of how three real signals compose. It carries the evidentiary weight of a motivated heuristic, below that of the theorems elsewhere in this series.

**The Third Ceiling, and the Verifier's Own Exposure**

9. Two constraints that cannot both be satisfied at once make sequential single-constraint repair oscillate forever, because fixing one necessarily reopens the other. The fix is a joint cluster-solve across the whole conflicting set at once, which for a true conflict decides which constraint gives way.
10. A confident, sophisticated-looking verdict on a task's hardest instances is consistent with a verifier that structurally cannot check that specific claim. Ordinary miscalibration looks different. No amount of recalibration against more observations recovers a signal that was never there to calibrate against.
11. A claim above a measured complexity threshold gets its own verifier instructed to decompose into sub-claims and flag any sub-claim exceeding its reliable reasoning budget as its own distinct signal, different in kind from an ordinary failed check.
12. A genuine distributional shift and a population of tasks pressing against the complexity ceiling produce the identical calibration-drift alert. A drift detector alone cannot tell them apart without an independent complexity estimate cross-referenced against it.

**The Economics of Not Measuring First**

13. A clustered failure signature, a flat score trend, and collapsing diversity across four exhausted waves is the complexity-ceiling signature. The correct terminal state is escalation to a human reviewer. A fifth automated retry would hit the wall the first four already mapped.
14. Additional undifferentiated compute helps up to the point a task's required computation crosses what the architecture can pay. Past that point the return doesn't degrade gracefully. It flattens into genuine zero marginal return.
15. A retry budget is three different resources for three different corrective actions. Spending budget meant for decomposition on more grounding, or budget meant for cluster-solving on more sequential patches, has a specific, computable cost.
16. Each post in this series held three of the four borrowed guarantees fixed while examining the one it failed to transfer. Left open: whether a pool simultaneously correlated, same-family-judged, compound-claimed, and near its own complexity ceiling fails in a worse, possibly nonlinear way no single post's treatment predicts.
17. Decomposition fixes a genuinely computational ceiling, where the reasoning fits into pieces a bounded pass can carry. It does nothing for an informational ceiling needing a piece of context that was never in the token set to begin with, and the two present identically from outside the loop.

</details>

Pull the failure signatures from your own exhausted retry loops, wave by wave, before writing off the run as a simple failure to converge. Suppose the same structural gap reappears wave after wave with a flat or declining score trend and does not isolate to a conflicting pair. That is a complexity-ceiling signature, and the fix is to decompose the task into smaller, independently solvable pieces. A better-worded prompt only buys another identical attempt. If the clustered failures resolve into two specific constraints that keep trading places, with satisfying one reliably reopening the other wave after wave, that is a MUS oscillation. No amount of single-constraint patching converges. The fix is to decide both together, in the same pass, which for a true conflict means choosing which one gives way. Neither diagnosis takes longer to compute than a single wasted retry costs, so measure before spending the next one.

"Decompose the task" is doing unstated work in that prescription. Decomposition fixes a ceiling that is computational: the reasoning, split correctly, fits into pieces each pass can carry. It does nothing for a ceiling that is informational. There the task needs a piece of context (a tacit constraint, the reason a past attempt at this exact thing failed, a consequence nobody wrote down), and no restructuring of the same closed token set supplies it, because that set never contained it. Definition 10 of [One Equation Governs CPU Caches, Human Teams, and AI Agent Systems](@/blog/2026-04-24/index.md#def-10), the Dark Knowledge Gap, names the second kind precisely. The two are indistinguishable from outside the loop: both present as the identical flat-slope, clustered-signature pattern this heuristic uses to flag a ceiling at all. A human merge authority in the room notices the second kind by supplying the missing context directly. A fully autonomous loop has no equivalent move. Nothing in it currently distinguishes "restructure this" from "stop retrying and escalate this", and building that distinction is a harder, separate problem this post has not solved.

## Epilogue: The Cost of the Hot Path

The four posts in this series treat multi-agent orchestration as a problem of theory first. The bounds described here (the independence illusion, the familiarity bias, the discursive dilemma, the {% katex() %}O(n^3){% end %} complexity ceiling) apply equally to any pipeline, regardless of the language it is written in or how it is deployed. The math does not care about your tech stack.

Applying some of the fixes, though, carries a heavy operational cost.

Rubric withholding and locus-and-mechanism classification are architecture and prompting discipline: what goes in which context, how a claim gets tagged before it's checked. Any pipeline can adopt both without touching its execution model. Computing eigenvalue participation ratios across cosine kernels, maintaining geometrically decaying violation feedback across waves, and evaluating structural task complexity before every routing decision are a different category. Those computations must sit on the hot path, on every wave, for every task. If a control plane has to measure before it commits compute, that measurement only works if it is nearly free. Otherwise, you have simply moved the latency from retrying blindly to calibrating slowly.

This is where portable theory gives way to systems engineering. An architecture requiring this level of continuous, per-wave observability stops being viable as a lightweight scripting layer once the measurement itself has to happen on every check. It demands an execution environment where the overhead of maintaining these abstractions is genuinely negligible relative to the network cost of the model call itself. It requires infrastructure built to carry that load reliably, without the framework's footprint drowning out the efficiency gains of the routing logic it provides.

That's also the argument for measuring before gating. Every calibrated quantity this series has named (a separation threshold, a complexity coefficient, a supermajority fraction) is held to the same standard. It earns the authority to route on its own only after being checked against real outcomes. This post's ceiling-discrimination heuristic has not cleared that bar yet. Shadow mode applies the same discipline one level up. The routing logic as a whole runs in parallel before it decides anything, and it gates behavior only once it has been validated against outcomes it had no hand in producing.

The theory is universal. The implementation required to actually survive running it at scale is not.

---
<sup>[1]</sup> Sikka, V. & Sikka, V. (2025). *Hallucination Stations: On Some Basic Limitations of Transformer-Based Language Models.* arXiv:2507.07505.

<sup>[2]</sup> Staw, B. M. (1976). *Knee-Deep in the Big Muddy: A Study of Escalating Commitment to a Chosen Course of Action.* Organizational Behavior and Human Performance, 16(1), 27–44.

<sup>[3]</sup> Arkes, H. R. & Blumer, C. (1985). *The Psychology of Sunk Cost.* Organizational Behavior and Human Decision Processes, 35(1), 124–140.

<sup>[4]</sup> Merrill, W. & Sabharwal, A. (2024). *The Expressive Power of Transformers with Chain of Thought.* ICLR 2024 / arXiv:2310.07923.
