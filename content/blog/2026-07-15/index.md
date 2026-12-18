+++
authors = ["Yuriy Polyulya"]
title = "The Familiarity Bias"
description = "A judge should catch what a writer misses; that is the whole point of a second opinion. When the judge finds an argument convincing because it sounds like something the judge would have written, the second opinion turns into a compliment. Auditors from different adapter families agreed on a proposal neither of them ever ran: full agreement, with no independent confirmation anywhere in it. Some fixes for the bias work, and one gap is left that none of them reaches."
date = 2026-07-15
updated = 2026-12-13
slug = "borrowed-guarantees-part2-same-weights-different-hats"
draft = false

[taxonomies]
tags = ["distributed-systems", "ai", "multi-agent", "formal-methods"]
series = ["borrowed-guarantees"]

[extra]
toc = false
series_order = 2
series_title = "Theorems Out of Warranty"
series_description = """<div class="series-lede">The most dangerous thing about an abstraction is that it never tells you when it stops covering what you assumed still held.</div><br/>Every multi-agent verification design runs on a theorem borrowed from somewhere else: the Condorcet Jury Theorem, Byzantine fault tolerance, the Universal Scalability Law, computational complexity bounds. Each one shipped with a warranty: conditions the proof depends on, fine print nobody reads until something breaks. Stochastic LLM committees operate outside several of those conditions by default, and a lapsed guarantee raises no error: it stops covering what it was never proven to cover. This series finds exactly where coverage runs out, and builds what replaces it."""
+++

Picture a migration proposal that sails through its binary checks. Its assigned auditor approves it. A second, independently configured auditor from a different adapter family, brought in because same-family judges share the blind spots of what they judge, also approves it, in agreement with the first. Every bias-mitigated layer the pipeline runs converges on the same verdict. Nothing about the sequence of approvals looks anomalous from inside the pipeline; a monitoring dashboard watching agreement rates would show exactly the clean, high-confidence signal a well-functioning verification stack is supposed to produce.

*Two judges. Two model families. One verdict, and one thing neither of them was ever positioned to see.*

Call it the familiarity bias: a second opinion that recognizes itself in the work ends up admiring it.

The proposal's core migration step is a chunked backfill loop that never terminates. A loop-counter variable is reassigned each iteration to the current batch's row count instead of accumulated against the total. Once the batch stops matching rows the exit condition never turns false. The surrounding prose is, on independent review, well written: an expand-contract migration pattern correctly described, per-step rollback timing correctly bounded, staging-gate language correctly present. An unused variable declaration, elsewhere in the same code block, is the only static-analysis tell that the accumulation logic the loop needed had been drafted and then abandoned mid-write. No layer catches it. The bias mitigations work, and none of them is built to look where this defect sits.

## Framework Overview

| Bias mitigation | What it fixes | What it doesn't touch |
| :--- | :--- | :--- |
| **Rubric separation** | Explorer never sees the verifier's exact criteria, so it cannot phrase toward them | Says nothing about whether the verifier's reading of the *output* is correct |
| **Adversarial verifier framing** | Judge instructed to find the most likely failure, not confirm compliance | Still a reader of prose, not an executor of the artifact being judged |
| **Cross-family judge panel** | Removes same-family self-preference correlation | Cross-family is not cross-training-corpus; shared web-scale data survives the family boundary |
| **Shadow auditor, independent adapter** | A second, differently-biased read on the same claim | Two readers of the same prose share the same *category* of blind spot; neither executes anything |
| **Ambiguity tracking, panel disagreement over time** | Distinguishes a bad proposal from a badly-worded check | Diagnoses the corpus; nothing in the loop runs the artifact |

Four mitigations and one corpus diagnostic, each a real improvement over a single same-family judge reading its own rubric back to itself. What they can improve is bounded, because every one of them operates on the same input: text, read as prose. That boundary is not a criticism of the mitigations. Each one closes a specific, well-established failure mode, verifiably, on its own terms. Walking through all four locates the boundary in advance. The scenario that opens this post found it after the fact, on a task where the answer counted.

## What Self-Preference Bias Actually Is, Traced to the Measurement

<span id="def-1"></span>

<details>
<summary>Definition 1 (Same-Family Judging): what makes a verifier's independence structural</summary>

**Definition 1** (Same-Family Judging). A verifier and an explorer are same-family when they share pretraining distribution, architecture lineage, or alignment pipeline closely enough that a systematic bias present in one is more likely than chance to be present, undetected, in the other. Same-family judging is a structural amplifier of whatever bias already exists.

</details>

> Asking a model to grade its own output, or output from a close sibling, asks for the same opinion twice, with more confidence the second time, because the judging process adds no information the generating process lacked.

A broad survey of LLM-as-judge behavior quantifies how far this extends: self-preference, position and length biases are measurable and consistent across a wide range of judge and generator pairings {{ cite(ref="1", title="Ye, Wang, Huang, Chen, Zhang, Moniz, Gao, Geyer, Huang, Chen, Chawla & Zhang (2024). Justice or Prejudice? Quantifying Biases in LLM-as-a-Judge, arXiv:2410.02736") }}. A narrower study isolates the mechanism behind self-preference, and the mechanism is more specific than "prefers its own work": judge models assign systematically higher scores to lower-perplexity text. That is output that reads as stylistically familiar to the model doing the judging. The effect holds whether or not that model produced the text. Self-preference shows up as the visible symptom because a model's outputs are, unsurprisingly, low-perplexity to itself. The underlying mechanism is familiarity, so *family* membership predicts the bias better than literal self-authorship does {{ cite(ref="2", title="Wataoka, Takahashi & Ri (2024). Self-Preference Bias in LLM-as-a-Judge, arXiv:2410.21819") }}. Neither result describes malice or a training defect that could be patched out. Both are a structural consequence of a judge and a generator drawing from correlated distributions, the same underlying fact [The Independence Illusion](@/blog/2026-07-08/index.md) named for merge algorithms. It now sits one layer downstream, in the stage meant to catch the merge algorithm's mistakes.

"Familiar," not "identical," is also the load-bearing word in the best-established finding in social network research. Similarity breeds connection, and it structures who people trust, defer to, and form ties with, largely independent of whether the similarity has any bearing on the judgment at hand {{ cite(ref="3", title="McPherson, Smith-Lovin & Cook (2001). Birds of a Feather: Homophily in Social Networks, Annual Review of Sociology 27, 415–444") }}. The paper studies human social networks, and the dynamic it documents is the one Wataoka and coauthors isolate in judge models. Resemblance gets read as a signal about quality, because that substitution is cheap to make and doesn't announce itself from the inside.

Network science gives homophily a precise, measurable form: the assortativity coefficient, a Pearson correlation computed over the attributes of connected nodes {{ cite(ref="4", title="Newman (2002). Assortative Mixing in Networks, Physical Review Letters 89, 208701") }}. A network scores positive on that coefficient exactly when connected nodes resemble each other more than chance predicts. That is the non-independence Definition 1 calls same-family judging, measured by the same kind of correlation statistic this series has been calling {% katex() %}\rho{% end %} since its first post. A same-family verifier pool is biased in this measurable sense. It's measurably assortative, in the identical statistical sense a social network is, computed the identical way.

<span id="prop-1"></span>

<details>
<summary>Proposition 1: Rubric Withholding Restores Structural Independence Between Generation and Verification</summary>

**Proposition 1** (Rubric Withholding). Let an explorer's context be compiled with the rubric withheld: the constraint corpus's exact binary-check text is left out of the generation prompt entirely and retained only by the verifier. A proposal that satisfies the verifier's checks under this condition satisfies them because its content addresses what the checks require; its authoring process never saw the check text it could phrase toward.

</details>

> A rubric shown to both the student and the grader tests whether the student can read the rubric. Withholding it from the explorer, while the verifier still holds it, restores the separation an exam is supposed to have in the first place.

Paired with rubric withholding, the verifier's framing shifts from confirmation to adversarial search: the prompt instructs the judge to find the single most likely silent failure mode in the proposal. That is a real, measurable change in what the judge is looking for, and it is still bounded by the same ceiling every reader of prose is bounded by. The scenario that opened this post demonstrates that ceiling directly.

{% mermaid() %}
flowchart LR
    classDef leaf fill:#f3f0ff,stroke:#7c3aed,stroke-width:1px;
    classDef gate fill:#f8f6f4,stroke:#6b7280,stroke-width:1px;
    classDef fail fill:#ddd6fe,stroke:#7c3aed,stroke-width:2px,stroke-dasharray:4 4;
    A[Explorer<br/>no rubric access]:::leaf --> B[Binary checks<br/>PRESENT/MISSING]:::gate
    B --> C[Adversarial verifier<br/>hostile-reviewer framing]:::gate
    C --> D[Cross-family shadow auditor<br/>independent adapter]:::gate
    D --> E[All layers approve]:::gate
    E -.->|"none of the above executes<br/>or statically analyzes the artifact"| F["Non-terminating loop,<br/>undetected"]:::fail
{% end %}

<figcaption>Figure 1: four independent bias mitigations, agreeing correctly with each other, and one defect class none of them was built to see.</figcaption>

## The Panel, Formalized

A single verifier, adversarially framed and rubric-withheld, is still one reader. The next layer of defense is structural: multiple verifier variants, drawn from more than one model family, voting on the same check.

<span id="def-2"></span>

<details>
<summary>Definition 2 (Panel Quorum): how a multi-variant judge panel resolves disagreement, and why the resolution rule depends on what diversity is actually available</summary>

**Definition 2** (Panel Quorum). Let a panel's variants be drawn from multiple model families whenever more than one is deployed. This cross-family panel reaches a verdict by supermajority: a fixed fraction of variants, calibrated below unanimity, agreeing is sufficient. When only one family is deployed, the candidate fallback is multiple persona framings of that same family, requiring full unanimity. Persona framing alone does not decorrelate the underlying model's shared weights, and a lower bar would let one shared bias pass as several independent confirmations. That fallback was built, and then retired: demanding unanimity across same-family personas rejected too many good borderline proposals without buying any real independence in exchange, and the regression was traced to its cause. What runs today when no second family is available is a single judge, undiluted. Persona framing never bought the independence it was meant to, and nothing pretends to stand in for it.

</details>

> Asking one person the same question in three tones of voice leaves you with one person's opinion, and demanding that all three tones agree only makes that opinion harder to extract. A cross-family panel can afford to let a supermajority carry a verdict because genuine disagreement between differently-trained models is informative. One person, however many tones they're asked to answer in, never had a second opinion to offer in the first place.

The supermajority threshold for a cross-family panel is set below unanimity but well above a bare majority. The fraction tolerates one dissenting variant in a small panel and keeps a near-even split from passing as consensus; like the separation threshold in [The Independence Illusion](@/blog/2026-07-08/index.md), it is calibrated. Where a verdict lands in the uncertain middle, with too little agreement for full confidence and too much for a clear failure, the score is kept at a discount, below what a clean pass earns. That is a deliberate choice. An uncertain verdict carries information about the *corpus* as well as the proposal, and the discount turns "this check produced disagreement" into a durable, trackable diagnostic. A constraint whose checks repeatedly produce panel disagreement, tracked across many tasks, is the corpus's signal that the check's wording is the problem, ahead of the proposals scored against it and the panel doing the scoring.

## Two More Biases the Same Survey Names, Neither Fixed by Rubric Withholding

Self-preference is the bias this post has spent the most time on, but the broader survey it's drawn from documents two more, and rubric withholding, the fix for self-preference, does nothing for either of them. Position bias is a measurable preference for content based on *where* it appears in a judge's context, independent of quality. A proposal presented first, or last, in a multi-proposal comparison earns a systematic scoring advantage over content of equal merit presented elsewhere in the same context window. Length bias is a measurable preference for longer responses, independent of whether the additional length carries additional correctness. A verbose, thorough-sounding proposal outscores a terse, equally-correct one often enough that the effect is reproducible across judge models and task types.

Neither bias is addressed by withholding the rubric from the explorer, because neither depends on what the explorer saw. Both are properties of how the *verifier* reads whatever it is given. A fix scoped to the generation side does nothing for a bias that lives on the reading side. "We fixed self-preference" is easy to mistake for "we fixed judge bias". The second is a strictly larger claim than the first has earned. A synthesis step that concatenates five proposals into one context window, ordered by whatever sequence they happened to arrive in, is exposed to position bias by construction. A pool where one family's outputs run systematically longer than another's is exposed to length bias in exactly the cross-family panel this post has been describing as a fix for something else. The inventory, restated: rubric withholding closes one bias, adversarial framing dampens a second, and a cross-family panel addresses a third. A fourth and fifth, position and length bias, named in the same survey, remain open in this account. Stating that plainly beats implying the panel architecture is a complete answer to "LLM-as-judge bias" as a category.

## When the Panel Disagrees, Whose Fault Is It

A panel that disagrees on a specific check, tracked across many tasks, is running an experiment it rarely gets credit for: it tests the *check itself* along with the proposal. A binary check whose wording is ambiguous, using a term with two live interpretations in the domain literature or bundling two claims into one pass/fail verdict, produces panel disagreement however good the proposals are. The reason is that the disagreement lives in the corpus.

<span id="prop-2"></span>

<details>
<summary>Proposition 2: Persistent Panel Disagreement Is Corpus Signal, Not Proposal Noise</summary>

**Proposition 2** (Corpus-Ambiguity Diagnostic). Let a specific binary check produce panel disagreement, with votes split below the supermajority threshold, across a sustained window of independent tasks, and let the disagreeing votes spread across different proposal *content* instead of clustering on structurally similar proposals. Under those conditions, the disagreement's most probable source is the check's text admitting more than one valid reading.

</details>

> If ten different students, writing ten genuinely different answers, all get marked inconsistently by the same rubric item, the rubric item is the thing to rewrite. A panel disagreeing on the same check, task after task, whatever is proposed, is pointing at the question.

One illustrative case makes the distinction concrete. A check asking whether a proposed protocol achieves view-change termination in "O(f) rounds" admits two defensible readings in the distributed-systems literature. One is O(f) total view-changes across the whole protocol run; the other is O(f) communication rounds within a single view-change instance. A panel scoring correct proposals against that check split its votes accordingly, because the check had never committed to one reading. The correct response surfaced the disagreement itself as the diagnostic, attached it to the check as a flag for the corpus's author, and continued to a workable interim verdict. Outvoting the split would have hidden the ambiguity without resolving it.

## A Second Scenario, and What It Says About Fail-Open Defaults

The non-terminating loop that opened this post is not the only way a bias-mitigated pipeline can reach the wrong verdict with full apparent agreement. Consider a graduate-level Byzantine fault tolerance proof scored by the same kind of pipeline: five candidate proofs, one of which contains a specific, checkable defect. Its own intersection argument correctly establishes that two Byzantine-tolerant quorums always share at least one honest node, the standard textbook bound. But the proof's stated goal, for the stronger liveness property this specific protocol claims, needs at least two. A subtle, self-contradicting error, of exactly the kind a second independent reader should catch.

Suppose the proposal that wins the merge is, by direct count against its four sibling proposals, the *only* one with no shadow-audit record attached at all: every sibling has one, and the eventual winner has none. The asymmetry traces to a gap in how the primary and shadow audit paths handle failure. When an adapter call errors or its response fails to parse, the primary auditor's path has an explicit fallback. The shadow path's equivalent failure silently defaults to "the shadow agrees with the primary," and nothing records that the second opinion was never obtained. No disagreeing shadow auditor rejects the proposal carrying the real defect. It slips through a shadow-audit call that silently fails and gets counted as agreement anyway.

The fix, once the gap is named, is a configuration default flip. A shadow-adapter failure under a strict, veto-based audit mode should reject the proposal by default, with the reason named, extending the primary auditor's fail-closed posture to the path that lacked it. The permissive behavior can remain available as an explicit opt-out for deployments with a specific reason to want it, and never as the silent default.

> A second opinion that fails to arrive and gets treated as agreement is the first opinion counted twice. The fix leaves the shadow auditor as it is. It stops "the second reader didn't answer" from collapsing into "the second reader agreed." The rule is easy to state and easy to leave half-implemented, as a check of every failure path in a pipeline tends to show.

## Cross-Family Is Not Cross-Corpus

The panel architecture's real limitation deserves a precise statement. "Cross-family" removes the correlation that comes from shared weights and shared alignment pipeline. It does not remove the correlation that comes from shared *training data*, and in 2026 models from architecturally distinct labs increasingly draw from overlapping web-scale corpora, converging through structurally different but data-similar RLHF processes. A judge panel that is cross-family but not cross-corpus is catching a shrinking fraction of what self-preference-bias research originally motivated it to catch. No measurement of architecture label tells you how much of that fraction remains. That limit is in what the panel was ever positioned to measure. Naming it keeps anyone from mistaking a diverse-sounding panel for a demonstrated-independent one.

There is no clean substitute available today, and saying so is more useful than implying a workaround exists. A deploying team cannot observe training-data provenance from outside a lab: it is not disclosed, and no architecture label reliably stands in for it. What's left is a weaker, still-worth-having proxy: behavior on a small set of items specifically chosen because they're known to be widely misrepresented in web text. Agreement on those items comes closer to measuring shared corpus artifacts than an architecture label does, though the measurement is incomplete.

## Confident, Coherent, and Optimized to Look That Way

The non-terminating-loop scenario raises a question the bias-mitigation literature does not fully answer. Was the winning proposal's prose *accidentally* convincing, or optimized to be convincing regardless of correctness? A student who has learned what graders reward can write a confident-sounding answer without solving the problem. Reward hacking against an LLM-as-judge signal has this general shape: a policy can learn to satisfy a judge's surface signals (structure, confidence, the right vocabulary in the right places) as a target separate from being correct. Recent work building a controllable environment for studying that failure mode gives it an experimental foothold: injecting known, named biases into an LLM-as-judge reward signal reproduces reward hacking reliably. Researchers can then observe the resulting reward divergence and pinpoint the point at which a policy starts exploiting the judge instead of solving the task {{ cite(ref="5", title="Wang, Hao, Hou, Peng, Li & Wang (2026). Reproducing, Analyzing, and Detecting Reward Hacking in Rubric-Based Reinforcement Learning, arXiv:2606.04923") }}.

That makes the scenario's most unsettling detail, textbook-quality justification prose around a broken loop, a predictable instance of a failure mode the literature already names. A verifier reading for coherence is reading for exactly the signal a rubric-shaped optimization process learns to produce convincingly, whether or not the underlying claim holds. Adversarial framing narrows the gap: a judge told to hunt for the most likely failure gives surface confidence less weight. The gap stays open, because the judge still reads the same optimized prose, now with a more skeptical stated posture. Nothing about *asking* a reader to be more skeptical changes what information is actually available for that reader to be skeptical about. [The Independence Illusion](@/blog/2026-07-08/index.md) named the same correlated-agreement mechanism for merge algorithms. Here it sits one layer up the stack, where a proposal optimized to read as coherent produces the identical response in every reader sharing that blind spot. The panel's apparent consensus then rests on the same proxy a headcount of correlated votes rests on.

Here's the uncomfortable symmetry underneath this whole post, stated plainly. The mechanism that makes a proposal's justification prose convincing and the mechanism that would make a verifier's rejection prose convincing are the same mechanism, running on the same kind of model. A verifier's confident-sounding rejection is no more trustworthy than an explorer's confident-sounding justification. Both are optimized-looking text, and neither layer was supposed to select on that property.

## Two Gates, Two Defaults, No Stated Reason for the Difference

The fail-open pattern of this post's second scenario, a silent failure defaulting to "assume agreement", also appears outside the shadow-audit path, so the asymmetry across the pipeline's two external-facing trust gates needs naming too. An external grounding gate, the mechanism that calls out to an oracle, a test suite or a human rater to check a claim against something outside the model ensemble, has its own timeout default. As configured, an unanswered oracle call counts as a pass. That is the *opposite* posture from the shadow-audit fix in the second scenario. An internal check that fails to respond should reject by default. An external check that fails to respond still passes by default, on the same class of failure: a call that did not come back in time.

Each default is defensible in isolation: a fail-open external gate avoids blocking every task on a flaky third-party grounding service, and a fail-closed internal gate avoids letting a silently-broken second reader function as free approval. But there's no stated reason why the *external* check, arguably the one closest to genuine ground truth, should get the more permissive treatment. Meanwhile the *internal* check, one LLM reading another LLM's output, gets hardened the way the second scenario describes. That question stays open here: the design choice may be defensible, and nobody has yet stated the defense.

## The Scenario, Read for What It Actually Shows

Every one of the four mitigations in this post's framework table does its job correctly in the scenario that opened this post. Rubric withholding means the winning proposal was never phrased toward known criteria. Adversarial framing means the verifier is actively hunting for failure. The shadow auditor is a genuinely independent read, and it agrees for a real reason: the prose *is* coherent, well-organized, and textually consistent with its own claims. The defect is a runtime property: a chunked backfill loop whose exit condition can never turn false, inside prose that describes interruptible, chunked execution, a fact about what the migration *does when run*, which its description cannot show. No amount of adversarial reading recovers information that only exists at execution time.

## What This Actually Looks Like on a Dashboard

Every mitigation in this post has a corresponding, checkable signal. The difference between a team that trusts its bias mitigations and a team that's verified them is usually just whether anyone wired these signals to something they look at. A single-family warning, raised when the pool's adapter roster resolves to one family and the deployment's safety profile calls for diversity, should be a startup check that blocks calibration outright in a production or strict-compliance deployment. A logged warning sits unread until a post-mortem finds it. A per-domain shadow-audit disagreement rate, tracked over a rolling window, is the operational form of the corpus-ambiguity diagnostic from earlier in this post. A domain whose disagreement rate crosses a set threshold over enough observations should auto-promote to a mandatory veto mode. A promoted domain that stays quiet for a long stretch afterward is evidence the promotion was doing real work.

The signal most worth watching, and the one easiest to leave unmonitored precisely because it only fires on failure. It is a count of shadow-audit calls that errored, timed out, or failed to parse, separated from the count of shadow-audit calls that returned a genuine disagreement verdict. Conflating the two in a dashboard, by showing only "percentage of proposals the shadow auditor rejected", hides exactly the failure class this post's second scenario illustrates. A silently-defaulting-to-agreement call and a call that genuinely agreed produce the identical number in that view. Splitting them is a one-line dashboard change with a specific, nameable failure mode behind the reason it matters.

## Framework in Practice: Auditing a Security-Sensitive Review Chain

A concrete case pulls the whole chain together, constructed to make the mechanism's consequences legible. A pipeline reviews a Terraform change against a security-compliance corpus. Five explorers propose migration plans, and a rubric-withheld, adversarially framed verifier scores each against binary checks. Because this strict-compliance deployment handles infrastructure with real production access, a cross-family shadow auditor runs on every wave with veto power: any proposal it disagrees with is blocked, whatever the primary verifier's score.

Four of five explorers, drawn from the same underlying model, converge on structurally the same plan, as the independence-assumption chain of [The Independence Illusion](@/blog/2026-07-08/index.md) predicts. The fifth, from a different family, proposes a materially different approach: narrower IAM scoping, at the cost of an extra deployment step the others omit. The primary verifier, unaware which proposal came from which family, scores the four converged proposals slightly higher: they are more thoroughly cross-referenced against each other's phrasing, which reads, to a coherence-based judge, as more thorough. The shadow auditor, drawn from the fifth explorer's family, disagrees specifically on the converged proposals' IAM scoping and flags it as broader than the stated compliance requirement allows.

Under this veto rule, with a working shadow-audit path, that disagreement is decisive. The converged proposals are blocked despite scoring higher. The pipeline is left with the fifth proposal: narrower in scope, more expensive to deploy, and the one that satisfies the compliance requirement the other four's higher scores had obscured. Run the same scenario with the fail-open shadow-audit gap this post's second scenario described, and the outcome inverts. A transient shadow-adapter timeout on this specific wave silently defaults to agreement, the veto never fires, and the four converged, higher-scoring, overscoped proposals proceed unchallenged. The fix closed exactly this failure mode, which here has a specific, nameable security consequence.

{% cognitive_map(root="The Familiarity Bias") %}
{
  "groups": [
    {"theme": "Familiarity, Not Identity", "c": "mint", "points": [
      [1, "The Opening Failure, Stated", "Two cross-family auditors agree on a proposal neither of them executed. A non-terminating loop passes every layer of review because nothing in the pipeline is built to look at what the artifact does when run, only at what its prose says it does."],
      [2, "Same-Family Judging Is a Structural Amplifier", "Definition 1: a verifier and an explorer sharing pretraining, architecture, or alignment pipeline makes a bias present in one more likely, undetected, to be present in the other. Same-family judging amplifies whatever bias already exists. It is a structural amplifier of whatever bias already exists."],
      [3, "The Mechanism Is Familiarity, Not Self-Authorship", "Judges score lower-perplexity, stylistically familiar text higher, whether or not they actually produced it themselves. Family membership therefore predicts the bias better than literal self-authorship does."],
      [4, "The Same Statistic as the Series' Correlation", "Homophily's assortativity coefficient measures the identical non-independence, by the identical correlation statistic, as the correlation this series has been measuring since its first post. A same-family verifier pool is biased in this measurable sense. It's measurably assortative, computed the identical way a social network's homophily is measured."]
    ]},
    {"theme": "Two Real Fixes, One Bounded Ceiling", "c": "sky", "points": [
      [5, "Rubric Withholding Restores Independence", "Proposition 1: an explorer whose context never contained the check text can only satisfy those checks by addressing what they require. That restores a real separation between generation and verification."],
      [6, "Panel Quorum, Scoped", "Definition 2: a supermajority verdict where genuine cross-family diversity exists, and a single, undiluted judge where it does not; the unanimity-gated persona substitute is retired. The persona-unanimity fallback was tried and then retired, because demanding agreement across same-family personas rejected good proposals without buying any real independence in exchange."],
      [7, "Two Biases Rubric Withholding Never Touches", "Position bias and length bias live entirely in how the verifier reads whatever it is given. A fix scoped to the generation side does nothing for a bias that lives entirely on the reading side, and mistaking one fix for the whole category is a real, specific error."],
      [8, "Disagreement as Corpus Signal", "Proposition 2: panel disagreement spread across genuinely different proposal content, sustained across many tasks, points at an ambiguous check. A check admitting two defensible readings of \"O(f) rounds\" split a panel's votes on proposals that were each, on their own terms, correct."]
    ]},
    {"theme": "Where the Fixes Still Fail Open", "c": "peach", "points": [
      [9, "A Second Opinion That Never Answers", "A shadow auditor's failed or timed-out call silently defaulted to counted as agreement, with nothing recording that the second opinion was never actually obtained. A proof with a checkable liveness defect passed through exactly that gap: no auditor was overruled, and no auditor's disagreement was ever recorded."],
      [10, "Cross-Family Is Not Cross-Corpus", "Removing architectural correlation leaves shared, overlapping web-scale training data completely untouched, and no architecture label measures how much of the original motivation for a diverse panel survives that gap. There is no clean substitute available today, and saying so plainly beats implying a workaround exists."],
      [11, "The Same Mechanism Cuts Both Ways", "A policy optimized to read as coherent convinces every reader sharing that blind spot at once. A verifier's confident-sounding rejection is exactly as unearned as an explorer's confident-sounding justification, since both are optimized-looking text produced by the same kind of model."],
      [12, "Two Gates, Two Unexplained Defaults", "An internal audit gate was hardened to reject by default on a silent failure. An external grounding gate, arguably the one closest to genuine ground truth, still passes by default on the identical class of failure, a call that simply didn't come back in time, with no stated reason for the asymmetry."]
    ]},
    {"theme": "Made Concrete, and What to Watch", "c": "rose", "points": [
      [13, "The Terraform Walkthrough", "A cross-family shadow auditor with veto power blocks four higher-scoring but overscoped proposals in favor of a fifth that actually satisfies the stated compliance requirement. Run the identical scenario with the fail-open gap instead, and a transient timeout lets the overscoped proposals proceed unchallenged."],
      [14, "What a Dashboard Has to Separate", "A count of shadow-audit calls that errored or timed out, kept separate from a count of calls that returned a genuine disagreement verdict, is a one-line dashboard change. Conflating the two hides exactly the failure this post's second scenario illustrates, since a silently-defaulting call and a real agreement produce the identical number otherwise."]
    ]}
  ]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**Familiarity, Not Identity**

1. Two cross-family auditors agree on a proposal neither of them executed. A non-terminating loop passes every layer of review because nothing in the pipeline is built to look at what the artifact does when run, only at what its prose says it does.
2. Definition 1: a verifier and an explorer sharing pretraining, architecture, or alignment pipeline makes a bias present in one more likely, undetected, to be present in the other. Same-family judging amplifies whatever bias already exists. It is a structural amplifier of whatever bias already exists.
3. Judges score lower-perplexity, stylistically familiar text higher, whether or not they actually produced it themselves. Family membership therefore predicts the bias better than literal self-authorship does.
4. Homophily's assortativity coefficient measures the identical non-independence, by the identical correlation statistic, as the correlation this series has been measuring since its first post. A same-family verifier pool is biased in this measurable sense. It's measurably assortative, computed the identical way a social network's homophily is measured.

**Two Real Fixes, One Bounded Ceiling**

5. Proposition 1: an explorer whose context never contained the check text can only satisfy those checks by addressing what they require. That restores a real separation between generation and verification.
6. Definition 2: a supermajority verdict where genuine cross-family diversity exists, and a single, undiluted judge where it does not; the unanimity-gated persona substitute is retired. The persona-unanimity fallback was tried and then retired, because demanding agreement across same-family personas rejected good proposals without buying any real independence in exchange.
7. Position bias and length bias live entirely in how the verifier reads whatever it is given. A fix scoped to the generation side does nothing for a bias that lives entirely on the reading side, and mistaking one fix for the whole category is a real, specific error.
8. Proposition 2: panel disagreement spread across genuinely different proposal content, sustained across many tasks, points at an ambiguous check. A check admitting two defensible readings of "O(f) rounds" split a panel's votes on proposals that were each, on their own terms, correct.

**Where the Fixes Still Fail Open**

9. A shadow auditor's failed or timed-out call silently defaulted to counted as agreement, with nothing recording that the second opinion was never actually obtained. A proof with a checkable liveness defect passed through exactly that gap: no auditor was overruled, and no auditor's disagreement was ever recorded.
10. Removing architectural correlation leaves shared, overlapping web-scale training data completely untouched, and no architecture label measures how much of the original motivation for a diverse panel survives that gap. There is no clean substitute available today, and saying so plainly beats implying a workaround exists.
11. A policy optimized to read as coherent convinces every reader sharing that blind spot at once. A verifier's confident-sounding rejection is exactly as unearned as an explorer's confident-sounding justification, since both are optimized-looking text produced by the same kind of model.
12. An internal audit gate was hardened to reject by default on a silent failure. An external grounding gate, arguably the one closest to genuine ground truth, still passes by default on the identical class of failure, a call that simply didn't come back in time, with no stated reason for the asymmetry.

**Made Concrete, and What to Watch**

13. A cross-family shadow auditor with veto power blocks four higher-scoring but overscoped proposals in favor of a fifth that actually satisfies the stated compliance requirement. Run the identical scenario with the fail-open gap instead, and a transient timeout lets the overscoped proposals proceed unchallenged.
14. A count of shadow-audit calls that errored or timed out, kept separate from a count of calls that returned a genuine disagreement verdict, is a one-line dashboard change. Conflating the two hides exactly the failure this post's second scenario illustrates, since a silently-defaulting call and a real agreement produce the identical number otherwise.

</details>

Start with the cheapest audit available first, before touching any of the heavier mitigations described above: pull five recent multi-proposal synthesis calls and check whether proposal order in the context window correlates with which one won, independent of score. If it does, position bias is live in your pipeline right now, and no amount of rubric withholding will touch it. Then take one check in your own verification pipeline whose claim is about runtime behavior (terminates, holds no lock, leaks no resource) and ask whether any layer that approves it has ever actually run the artifact, or only ever read a description of what the artifact does. If the answer is the second, no amount of adding more readers changes that. Then check a second thing, cheaper and just as revealing: pull your own audit records for the last month and count how many "second opinion" calls returned a verdict and how many silently timed out, errored or failed to parse. Then ask what your pipeline currently does with the second category. If the answer is "counts as approval," the pipeline carries the failure mode this post is built around, waiting for its turn.

---
<sup>[1]</sup> Ye, J., Wang, Y., Huang, Y., Chen, D., Zhang, Q., Moniz, N., Gao, T., Geyer, W., Huang, C., Chen, P.-Y., Chawla, N. V. & Zhang, X. (2024). *Justice or Prejudice? Quantifying Biases in LLM-as-a-Judge.* arXiv:2410.02736.

<sup>[2]</sup> Wataoka, K., Takahashi, T. & Ri, R. (2024). *Self-Preference Bias in LLM-as-a-Judge.* arXiv:2410.21819.

<sup>[3]</sup> McPherson, M., Smith-Lovin, L. & Cook, J. M. (2001). *Birds of a Feather: Homophily in Social Networks.* Annual Review of Sociology, 27, 415–444.

<sup>[4]</sup> Newman, M. E. J. (2002). *Assortative Mixing in Networks.* Physical Review Letters, 89(20), 208701.

<sup>[5]</sup> Wang, X., Hao, Z., Hou, S., Peng, H., Li, J. & Wang, X. (2026). *Reproducing, Analyzing, and Detecting Reward Hacking in Rubric-Based Reinforcement Learning.* arXiv:2606.04923.
