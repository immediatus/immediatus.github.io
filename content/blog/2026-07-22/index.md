+++
authors = ["Yuriy Polyulya"]
title = "The Boolean Fallacy"
description = "A single word, passed, sounds like a verdict. It does the work of several claims at once: checked and confirmed true, checked and confirmed false, and never checked at all because no method existed, rounded up to a pass anyway. Reading that boolean as if it always meant the same thing is the boolean fallacy. Rice's theorem explains why no execution-based check can fully cure it, so a trustworthy verdict has to say which of the three it is."
date = 2026-07-22
updated = 2026-12-22
slug = "borrowed-guarantees-part3-one-bit-of-trust"
draft = false

[taxonomies]
tags = ["distributed-systems", "ai", "formal-methods"]
series = ["borrowed-guarantees"]

[extra]
toc = false
series_order = 3
series_title = "Theorems Out of Warranty"
series_description = """<div class="series-lede">The most dangerous thing about an abstraction is that it never tells you when it stops covering what you assumed still held.</div><br/>Every multi-agent verification design runs on a theorem borrowed from somewhere else: the Condorcet Jury Theorem, Byzantine fault tolerance, the Universal Scalability Law, computational complexity bounds. Each one shipped with a warranty: conditions the proof depends on, fine print nobody reads until something breaks. Stochastic LLM committees operate outside several of those conditions by default, and a lapsed guarantee raises no error: it stops covering what it was never proven to cover. This series finds exactly where coverage runs out, and builds what replaces it."""
+++

A verifier returns a single true-or-false flag. That one bit is doing the work of three distinct claims, collapsed into one. It can mean the proposal was checked and found true, or checked and found false. It can also mean no method existed to check the claim at all, so the absence of an objection was silently counted as a pass.

*Which of those three did your last passing verdict actually mean?*

That's the boolean fallacy: treating three different claims as if a single bit could carry all of them equally.

The scenario [The Familiarity Bias](@/blog/2026-07-15/index.md) was built around is the concrete instance of the third case wearing the first case's clothing. There, every bias-mitigated layer approved a proposal with a defect none of those layers executed or statically analyzed. The fixes in [The Familiarity Bias](@/blog/2026-07-15/index.md) (rubric withholding, adversarial framing, cross-family panels) all make the *reader* of a proposal more trustworthy. None of them touch what's being read, or make the boolean a passing reader eventually outputs carry any more information than it did before the reading got more careful.

Fixing that distinction sounds straightforward. Classify what kind of claim a check is making, then route it to a method that can actually verify that kind of claim. It took two rejected designs, three adversarial reviews, and a research pass through a body of literature spanning library science, software testing theory, and AI-and-law formalisms. Only then did a version emerge that does not make things silently worse than the boolean it was meant to replace.

## Framework Overview

The three-row summary below compresses a real design iteration into a single table, which is convenient for a reader and slightly unfair to how the work happened. Nobody reasoned their way to row three in one sitting. Row two was believed workable when it was first proposed, and only failed once specifically adversarial review went looking for the counterexample that broke it. The table reads as a clean progression, and the process behind it was messier and iterative.

| Design | Structure | Why it was rejected |
| :--- | :--- | :--- |
| **Operator-curated tool allowlist** | Pre-register a verification tool per domain | Domains are unbounded, so it collapses to "hire a domain expert for every task type" |
| **Four-facet model** | Locus, mechanism, confidence ceiling, temporal stability as four coequal axes | Ceiling and stability turned out to be near-bijective *outputs* of (locus, mechanism). Its missing-data default also excluded checks it should have trusted, the unsafe polarity |
| **Two-facet model, additive-only** | Locus and mechanism only, with ceiling and stability computed and never independently estimated | Shipped. Closes the fatal finding by construction: nothing is ever excluded for lack of a tag or a wired tool |

The middle row deserves the most attention. A design that fails for a *specific, nameable* reason under adversarial review is more instructive than either the naively-simple version before it or the working version after it. Three independent specialists reviewed it separately: one in faceted classification theory, one running adversarial domain tests against the design's stated claims, one on implementation feasibility. Their findings converged on the same structural flaw from three directions, a stronger signal than any one reviewer's objection.

## The First Rejected Design, and Why Its Failure Shaped Everything After

The operator-curated allowlist, tried before the four-facet model and rejected for a blunter reason, comes first, because its failure mode set the constraint every later design had to satisfy. The idea: an operator pre-registers, per deployment, which verification tool handles which domain: a PL/pgSQL linter for database checks, a Terraform validator for infrastructure checks, and so on. Reasonable on its face, it fails on a plain counting argument: domains are unbounded. A general-purpose verification framework encountering a novel domain (the often-cited example is a tax-form compliance claim, arriving in a deployment nobody staffed a tax expert for) has no tool to route to. The allowlist model's only answer is "someone should have registered one in advance." No operational effort solves that. A framework meant to generalize across domains is paired with a mechanism that needs advance investment for every domain it will ever meet.

That failure mode, unscalable though correct, became the standing constraint every later design had to satisfy. Whatever ships has to work on a domain nobody anticipated, without requiring an operator to have registered anything for it in advance. The four-facet model satisfied that constraint and introduced a new failure mode of its own. The two-facet model that eventually shipped satisfies it differently. Mechanism resolves for free from structural predicate types wherever a trace exists, and free-text claims fall back to the narrative default, with no pre-registered tool required. Under the shipped design, an unregistered domain needs no advance planning: it gets the same narrative verdict it would have gotten before any of this classification machinery existed. The additive-only guarantee handles the exact case the first rejected design could not.

## Why the Middle Design Failed, Precisely

<span id="def-1"></span>

<details>
<summary>Definition 1 (Verdict Evidence): the three states a single boolean collapses</summary>

**Definition 1** (Verdict Evidence). A check's evidence is one of three states: verified true (a method exists and confirmed the claim), verified false (a method exists and refuted it), or unverified (no method exists to check this claim, and a narrative reader's silence is no evidence). A pipeline reporting only a single true-or-false flag has already discarded the distinction between the first and third states before the result ever reaches a dashboard.

</details>

> "No objection" and "confirmed correct" read identically on a boolean. They are different claims, and treating them the same is how a verification layer ends up more confident than the evidence it actually has.

The four-facet model's intent was reasonable. It would classify each claim by where its ground truth lives: internal-formal, external-empirical, authoritative-institutional or distributed-social. It would also classify it by what mechanism could check it, by how high a confidence that mechanism can support, and by how stable that confidence is over time. That made four coequal axes, matched against registered profiles. Adversarial review, run by independent specialists in faceted classification, domain testing, and implementation feasibility, found two structural problems, one of them fatal on its own.

The first: confidence ceiling and temporal stability depend on locus and mechanism. A counterexample showed them flipping in lockstep with mechanism, so they carry no information beyond what the other two facets already fix. Faceted classification theory has a rule for exactly this diagnosis. Ranganathan's canon of concomitance says no two characteristics in a scheme should be concomitant, and two of the four axes rise and fall with the other two {{ cite(ref="1", title="Ranganathan, S. R. Prolegomena to Library Classification, the canons for characteristics, including the canon of concomitance") }}. The fix is to keep the two facets that do the classifying work and compute the rest.

The second problem killed the design outright. Treating "no matching profile" as a reason to exclude the check inherits the *opposite* default polarity from the corpus's safe convention. That convention treats missing data as a reason to trust. As a corpus grows, "no profile yet" is the *normal* state for a newly added check. Excluding it, combined with a hard-gate threshold that recomputes as checks are filtered, means routine corpus growth would silently collapse the compliance bar toward zero. A design meant to make verification stricter would have made it trivially satisfiable, and it would have done so silently, which is worse than failing loudly.

## The Two-Facet Model, and What "Additive-Only" Actually Buys

<span id="prop-1"></span>

**Additive-only composition.** Let a check's narrative verdict be the default. A resolved locus-and-mechanism pair with a wired verification method adds a second, independent verdict *alongside* the narrative one, overriding it only when the mechanized method actually produces a result. An untagged check, or a tagged locus with no wired method yet, is judged narratively, exactly as before the classification existed. No check is ever excluded from the hard gate for lack of a tag or a tool. This is a composition rule, and it holds by construction.

> The fatal flaw in the rejected design was a subtraction rule disguised as a refinement. The fix is a strict addition rule: classification can only make a verdict *more* informed than the narrative default, never less informed than it. If nothing is known about a check beyond its text, nothing changes, and the corpus never gets easier to satisfy just by growing.

Stated as an invariant: for any check {% katex() %}c{% end %} in the corpus, the mechanized-augmented verdict's confidence can only be greater than or equal to the narrative-only verdict's confidence, never less. The property has a regression test written against it: a dedicated test asserts that an untagged check's verdict is byte-for-byte unchanged by the classification machinery elsewhere in the corpus. That test is the checkable form of "additive-only".

Mechanism itself resolves for free wherever a structural trace already exists. A check built from a typed predicate (an executable oracle, a regex match, a semantic presence gate) tells you its own mechanism without a classification call. Only free-text claims need a judgment call at all, and that call is made once, at corpus-load time, cached, never competing with a task's retry budget. Two recent, independent lines of work validate the shape of this design, though not its implementation. One is a verification-tool-selection system that routes by the claim's *reasoning type* over its subject domain {{ cite(ref="2", title="Han, Buntine & Shareghi (2025). VerifiAgent: a Unified Verification Agent in Language Model Reasoning, arXiv:2504.00406") }}. The other classifies every claim in an agent's response by its epistemic *source*, and checks claims of direct tool output against signed execution receipts the model cannot forge {{ cite(ref="3", title="Basu, A. (2026). Tool Receipts, Not Zero-Knowledge Proofs: Practical Hallucination Detection for AI Agents, arXiv:2603.10060") }}. Neither paper is the source of this design. Both converge on the same structural distinction, trace where a trace exists and judgment where it does not, which supports the shape more strongly than either paper alone.

## Composing Verdicts Is Its Own Problem, Even Once Each One Is Trustworthy

Getting a single check's evidence state right (verified-true, verified-false, or unverified) solves only the atomic case. A real constraint corpus often bundles several questions into one check. A Terraform-safety constraint might combine three claims. One is executable (does the plan apply cleanly), one concerns policy compliance (does it satisfy a named regulatory control), and one is about the future (will this remain compliant after a scheduled policy change). That is three loci and three mechanisms in one nominal "check". Classifying each atomic sub-claim correctly still says nothing about how their three verdicts should combine into the one verdict the constraint as a whole reports.

<span id="def-2"></span>

<details>
<summary>Definition 2 (The Discursive Dilemma): why locally correct sub-verdicts can compose into a conclusion no single evaluator would endorse</summary>

**Definition 2** (Discursive Dilemma). Suppose a group votes by majority on each logically connected premise of a compound claim and derives the conclusion mechanically from the premise votes. It can reach a conclusion that a majority voting directly on the whole claim would reject, even though each member's judgments are consistent and every premise vote is a well-formed majority {{ cite(ref="4", title="List, C. & Pettit, P. (2002). Aggregating Sets of Judgments: An Impossibility Result, Economics and Philosophy, 18(1)") }}. In the smallest example, every member rejects it.

</details>

> Three referees each rule on the same three facts about a play: was the ball caught, was the catch in bounds, was the receiver's control continuous. Each referee's set of calls is consistent on its own. Whether the *play* was a legal catch depends on how those facts compose under the rule. Majorities taken fact by fact can compose, mechanically, into a ruling that every referee watching the whole play would reject.

List and Pettit's formal result generalizes a real legal phenomenon identified more than a decade earlier. A multi-judge panel can rule one way when it votes issue-by-issue and applies the rule mechanically, and the opposite way when it votes on the case outcome directly. The same judges on the same case reach two different rulings by two internally consistent procedures {{ cite(ref="5", title="Kornhauser, L.A. & Sager, L.G. (1986). Unpacking the Court, Yale Law Journal 96(1), 82–117") }}. Collegial courts have faced this split in practice, so the dilemma is no thought experiment, and a verification pipeline that votes premise by premise inherits it.

List and Pettit's theorem shows why no cleverer voting rule closes this gap. No judgment-aggregation procedure can simultaneously satisfy four conditions, each the bare minimum for a rule worth using. It must accept any logically consistent input (universal domain), always output a logically consistent verdict (collective rationality), weight every voter equally (anonymity), and decide each proposition using only the votes cast on that same proposition (systematicity) {{ cite(ref="4", title="List, C. & Pettit, P. (2002). Aggregating Sets of Judgments: An Impossibility Result, Economics and Philosophy 18(1), 89–110") }}. Drop any one of the four and some procedure escapes the impossibility, and the fix this post ships drops one. The two-facet design classifies each sub-claim by locus and mechanism directly, so there is no vote on sub-claims to combine. The verdict on the whole claim is derived from the sub-claim verdicts. In the theorem's terms it gives up systematicity on purpose, the same relaxation the premise-based procedure makes.

The same three referees' votes, laid out for direct comparison:

<div style="margin:1.5em 0; overflow-x:auto;">
<table style="width:100%; border-collapse:collapse; font-size:0.92rem;">
<thead>
<tr style="background:#f3f0ff;">
<th style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:left;">Referee</th>
<th style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0;">Caught</th>
<th style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0;">In bounds</th>
<th style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0;">Continuous control</th>
<th style="padding:0.55rem 0.7rem; border:2px solid #2980b9; background:#eaf2fb;">Whole-claim verdict</th>
</tr>
</thead>
<tbody>
<tr>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; font-weight:600;">Referee 1</td>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:center; background:#eafaf1; color:#1e8449;">Yes</td>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:center; background:#eafaf1; color:#1e8449;">Yes</td>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:center; background:#fdedec; color:#a93226;">No</td>
<td style="padding:0.55rem 0.7rem; border:2px solid #2980b9; text-align:center; background:#fdedec; color:#a93226;">No</td>
</tr>
<tr>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; font-weight:600;">Referee 2</td>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:center; background:#eafaf1; color:#1e8449;">Yes</td>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:center; background:#fdedec; color:#a93226;">No</td>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:center; background:#eafaf1; color:#1e8449;">Yes</td>
<td style="padding:0.55rem 0.7rem; border:2px solid #2980b9; text-align:center; background:#fdedec; color:#a93226;">No</td>
</tr>
<tr>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; font-weight:600;">Referee 3</td>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:center; background:#fdedec; color:#a93226;">No</td>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:center; background:#eafaf1; color:#1e8449;">Yes</td>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:center; background:#eafaf1; color:#1e8449;">Yes</td>
<td style="padding:0.55rem 0.7rem; border:2px solid #2980b9; text-align:center; background:#fdedec; color:#a93226;">No</td>
</tr>
<tr style="background:#f8f6f4;">
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; font-weight:700;">Majority</td>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:center; font-weight:700; color:#1e8449;">Yes (2/3)</td>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:center; font-weight:700; color:#1e8449;">Yes (2/3)</td>
<td style="padding:0.55rem 0.7rem; border:1px solid #e0e0e0; text-align:center; font-weight:700; color:#1e8449;">Yes (2/3)</td>
<td style="padding:0.55rem 0.7rem; border:2px solid #2980b9; text-align:center; font-weight:700; color:#a93226;">No (3/3)</td>
</tr>
</tbody>
</table>
<div style="margin-top:1rem; padding:0.8rem 1rem; border-left:3px solid #e0e0e0; font-size:0.92rem; line-height:1.6;">
<strong>Premise-based ruling</strong>: AND the three premise majorities: Yes &and; Yes &and; Yes &rarr; <strong style="color:#1e8449;">Legal catch</strong>.<br/>
<strong>Conclusion-based ruling</strong>: majority of the verdict column directly: No, No, No &rarr; <strong style="color:#a93226;">NOT a legal catch</strong>.
</div>
</div>

The two readings disagree because they take the majority at different points in the computation, once per premise or once per referee. There is no procedural reason to prefer one point over the other. Nothing about this table needs to be watched happening. Every vote is sincere and every majority is a genuine 2-of-3 or 3-of-3. The contradiction is verifiable by eye in the time it takes to read the two rulings underneath it.

The corrected verification model answers with decomposition applied recursively. The corpus already uses the pattern one level up (a constraint decomposes into binary checks, composed via a hard-gate threshold), and here it goes one level deeper. A compound check decomposes into atomic sub-claims, each classified by locus and mechanism. They are composed conjunctively only where a locus gates the outcome, and a sub-claim that is not yet observable is reported without a forced verdict. That answers the *decomposition* problem, and it is no formal guarantee against the discursive dilemma itself. The residual risk is that a verdict built by requiring every sub-claim to hold can still be one no single evaluator reasoning about the whole claim at once would have endorsed. The reason is that the sub-claims are logically connected in ways a per-sub-claim classifier does not see. Decomposition reduces that risk and does not dissolve it.

The mitigation that does exist is empirical. It is a trust ramp tracking whether a given decomposition's composed verdict has, over repeated observations, tracked what a narrative judge reading the whole compound claim independently would have said. A decomposition starts in a provisional, unproven state, earns trusted status only once its track record supports it, and gets flagged for author attention on persistent disagreement. The corpus already uses this lifecycle to calibrate repair quality. It carries over because the question is the same in both places: has this mechanism's output tracked ground truth over enough observations to trust it?

## Where the Institutional Locus Needs a Different Kind of Solver Entirely

The authoritative-institutional locus, claims grounded in statute, regulation or contract, is the one place the two-facet model's "formalize-and-solve" mechanism cannot reuse an ordinary logic solver from formal software verification. Legal rules have a property most software verification tooling was never built to represent: they are *defeasible*. A rule holds unless a specific, nameable exception defeats it, and the exception itself can be defeated by a further exception. Classical monotonic logic, where adding true premises can only add conclusions and never retract one, cannot express that structure without distortion. Feeding a statute into a generic theorem prover and treating "no applicable exception found" as "the rule definitely applies" silently drops the defeasibility the rule actually has.

The correct tool for this locus is a defeasible argumentation framework. ASPIC+, ABA+ and DeLP are three well-developed instances in the AI-and-law literature. Their semantics are built for this shape of reasoning. Arguments constructed from rules and exceptions attack and defeat each other under a stated preference ordering and resolve to one of three outcomes, accepted, rejected or undecided. An unsettled question can stay undecided. That three-way output is the mechanism's confidence ceiling, computed directly from the argumentation semantics. A claim resolving against clean, codified statutory text with no live exception in play earns the model's default ceiling. A claim running into an open-textured term ("reasonable," "good faith," an unsettled point of case law) resolves to undecided. That is correct, because the unsettledness belongs to the text itself and no better solver would close it.

This mechanism is named in the design and not yet built: nothing in this section describes shipped code. What's real is the ceiling table's entry for this locus, which states the bound before the tool exists to hit it. That is the right order: know what the mechanism can claim before writing it. A ceiling discovered after the fact is far more likely to be ignored than one written down before the solver exists.

<span id="prop-2"></span>

**Execution ceiling.** For a claim whose mechanism is execution (does this code terminate, does this migration hold its lock only as long as claimed), a sandboxed run sees only the inputs it ran, for as long as it ran. It can report nothing stronger than "did not violate the property within observation bound {% katex() %}T{% end %}". No better analyzer removes that cap in general, because deciding the property for an arbitrary program is deciding a non-trivial semantic property, which Rice's theorem proves undecidable {{ cite(ref="6", title="Rice, H. G. (1953). Classes of Recursively Enumerable Sets and Their Decision Problems, Transactions of the American Mathematical Society") }}. This is a reading of Rice's theorem for execution checks, and Rice's theorem is its proof.

> A sandbox that lets the migration-loop code run for ten minutes without triggering the runaway-lock alarm has verified "did not misbehave within ten minutes". It has not verified "cannot misbehave". A verification layer that reports the second claim after earning only the first is more dangerous than one that reports nothing. It invites the trust the scenario in [The Familiarity Bias](@/blog/2026-07-15/index.md) showed was misplaced.

The design states this boundary about itself. The corrected model's ceiling table names these caps explicitly, with no promise that a future version removes them. Execution is capped by Rice's theorem. A legal-formalization mechanism is capped by the plain limits of what codified statute can resolve versus what open-textured terms like "reasonable" leave unsettled. An aggregation-based mechanism is capped by Arrow's impossibility theorem and must name its specific aggregation rule, since it recovers no single collective truth. None of these three ceilings measures the current implementation's quality. A better engineer with infinite time raises none of them, because each is a property of the underlying mathematics or, for statute, of the text itself. This distinction is the one most often lost between a research document and a product roadmap. "We haven't built this yet" and "this cannot be built past a certain point, ever" read identically in a backlog, yet only one of them is a scheduling problem.

## The Scope Claim

One caveat is easy to omit exactly where it counts. No production verification system found in a survey of the field made for this design verifies across domains through one shared mechanism-classification layer. Every real, shipped verification tool (code-review linters, regulatory-compliance pilots, static analyzers) is scoped to a single locus and built by people who know that locus deeply. None of them attempts the general case this design takes on. That makes the two-facet model an extrapolation from single-domain production precedent plus an academic taxonomy, with no established industry pattern or track record behind it.

That's a materially different risk posture than "this is how the industry already does it, we just formalized it". That is exactly why the additive-only, defaults-to-narrative-behavior composition rule carries as much weight as it does in this design. For a first-of-its-kind design, the load-bearing safety property has to be a fallback. It reads: "if this fails to generalize for some domain nobody has tested, it falls back to exactly what existed before." Confidence that it generalizes cannot carry that load. Stating the extrapolation as one is what makes the attempt responsible.

## The Fourth Locus, Deferred on Purpose

One locus in the taxonomy, the distributed-social locus of claims whose ground truth is aggregated collective judgment, has no mechanism assigned to it at all, by deliberate choice. Its natural approach, aggregating individual judgments and measuring how well they converge, runs into Arrow's impossibility theorem. The theorem proves that no aggregation rule can simultaneously satisfy a small set of independently reasonable fairness criteria over three or more options. A mechanism built for this locus cannot claim to have recovered "the group's true collective view". The ceiling it would have to report is narrower: which named aggregation rule was used, and what that rule's known failure modes are, with no rule-independent ground truth underneath.

That ceiling is harder to state than those of the other three loci, which is why this mechanism stays unbuilt until it can be stated. A mechanism that can't state its own ceiling correctly is worse than no mechanism at all. The same reasoning retired the four-facet design's independently estimated ceilings in favor of computed ones: an unearned confidence number misleads, and a stated "not yet implemented" does not.

## How the Mechanized-Override Dispatch Is Meant to Work

Whether the mechanized-override machinery fires as designed is a fair question for any design this layered, and the dispatch path has a concrete answer. A constraint check tagged with a named external tool routes to a real subprocess speaking JSON-RPC over stdio. The resulting verdict carries a mechanized result with an explicit confidence-ceiling field attached. No narrative verdict from the ordinary prose-reading path ever carries that field, so its presence shows that the mechanized dispatch path fired. The same subprocess tool, invoked directly, has to confirm both verdict directions, present and missing, and confirm that parameters written in the corpus's configuration reach the subprocess call. Structured configuration plumbing is prone to accepting such parameters and silently dropping them.

What such a dispatch path establishes deserves the same precision: wiring a mechanism through to a real subprocess call proves the mechanism is working code. It does not by itself prove the mechanism has closed the original motivating defect. A deliberately simple, throwaway validation tool falls far short of a production-grade static analyzer for the language a real defect would be written in. A shipped constraint corpus need not tag a check with this mechanism the moment it exists. Proving the wiring works and proving the wiring has been used to close a real gap are different claims, and only the first is cheap to earn.

## Framework in Practice: A Compliance Corpus, Locus by Locus

A single constraint corpus, reviewed through this lens, makes the taxonomy concrete, and the corpus below is constructed for that purpose. A financial-services compliance check bundles three claims in one nominal item. First, the system enforces a maximum transaction value. That is an executable claim, with internal-formal locus and execution mechanism, bounded by Rice's theorem to "did not violate the bound within the observed window." Second, the enforcement satisfies a named regulatory ceiling. That is an authoritative-institutional claim, with a formalize-and-solve mechanism, bounded by whatever the regulation's text leaves open to interpretation. Third, the mechanism will remain compliant after a scheduled rule change eighteen months out. That is a claim about the future that no mechanism available today can verify, which the corrected model reports as open and adds to the gap count.

Decomposed this way, the compound check gets a verdict per sub-claim. The original boolean model would have judged it as one bundled item, with either a narrative "looks compliant" or a false certainty across all three. It gets three separately tracked verdicts of three different qualities, composed by the additive rule described throughout. The execution sub-claim can be mechanically overridden once a real tool is wired in. The institutional sub-claim gets a defeasible-argumentation ceiling once that mechanism exists. The future-facing sub-claim stays open for good, because it concerns events that have not happened yet, and no tooling changes that. A team reading this corpus's output today knows exactly which of the three sub-claims they're trusting, on what basis, and which one stays open however much engineering effort goes into it.

{% cognitive_map(root="The Boolean Fallacy") %}
{
  "groups": [
    {"theme": "One Bit, Three Different Claims", "c": "mint", "points": [
      [1, "The Boolean Fallacy, Stated", "One true-or-false flag conflates three different claims: checked and confirmed true, checked and confirmed false, and never checked at all because no method existed, with the absence of an objection silently counted as a pass."],
      [2, "The First Design Failed on a Counting Argument", "An operator-curated tool allowlist requires per-domain advance investment, and domains are unbounded. A genuinely novel domain has no tool to route to, and the only answer the allowlist model has is that someone should have registered one in advance."],
      [3, "The Second Design Failed on a Polarity Argument", "The four-facet model treated a missing classification profile as a reason to exclude a check, inheriting the opposite default from the corpus's existing safe convention. As the corpus grew, ordinary growth would have silently eroded the compliance bar toward zero."],
      [4, "Two Facets Suffice", "Confidence ceiling and temporal stability turned out to be near-bijective outputs of locus and mechanism, carrying no information the other two facets did not already fix."]
    ]},
    {"theme": "Additive-Only, and What It Buys", "c": "sky", "points": [
      [5, "Additive-Only Composition", "A mechanized verdict can only add confidence to the narrative default, never subtract from it. An untagged check is judged exactly as it would have been before the classification machinery existed, a property confirmed by a dedicated regression test."],
      [6, "Mechanism Resolves for Free Where a Trace Exists", "A check built from a typed predicate already tells you its own mechanism without a classification call. Only free-text claims need a judgment call at all, made once at corpus-load time, a distinction two independently-motivated papers converge on separately."],
      [7, "The Discursive Dilemma", "Locally correct sub-verdicts, each individually majority-endorsed, can compose into a conclusion no single evaluator judging the whole claim at once would have endorsed. Three referees, three individually correct calls on three separate facts, and two opposite legal rulings depending only on where in the computation the majority gets taken."],
      [8, "Giving Up Systematicity on Purpose", "No judgment-aggregation rule can keep universal domain, collective rationality, anonymity, and systematicity all at once. The shipped design classifies each sub-claim directly, with no votes to combine, and drops systematicity by design."]
    ]},
    {"theme": "Ceilings Stated Before the Tool Exists", "c": "peach", "points": [
      [9, "Decomposition Is a Real Fix, Not a Formal Guarantee", "Recursive decomposition of a compound check closes the practical case while explicitly not closing the discursive dilemma itself. The residual risk is named directly, with an empirical trust ramp, tracking whether a decomposition's verdict matches a narrative judge over time, as the actual mitigation."],
      [10, "Legal Rules Need a Different Logic Entirely", "A defeasible argumentation framework resolves to accepted, rejected, or genuinely undecided, because legal rules can be defeated by exceptions in a way classical monotonic logic distorts. The three-way output is the mechanism's confidence ceiling, computed directly from the argumentation semantics."],
      [11, "Rice's Theorem Bounds Every Execution Check", "The execution ceiling: no sandboxed check can report stronger than did not violate the property within the observed window, because deciding the general property is equivalent to deciding an undecidable question about an arbitrary program."],
      [12, "Three Ceilings, None an Implementation Gap", "Rice's theorem bounds execution claims, Arrow's theorem bounds aggregation claims, and the plain limits of statutory text bound institutional claims. A better engineer given infinite time raises none of the three, because each is a property of the underlying mathematics or, for statute, of the text itself."]
    ]},
    {"theme": "Stated as an Extrapolation", "c": "rose", "points": [
      [13, "No Production Precedent Exists for This", "Every real, shipped verification tool found anywhere in a survey of the field is scoped to a single locus. This design is an extrapolation from single-domain precedent plus an academic taxonomy, and its load-bearing safety property has to be a stated fallback."],
      [14, "The Fourth Locus, Left Unbuilt on Purpose", "The distributed-social locus has no mechanism assigned to it at all, because Arrow's theorem rules out ever claiming to have recovered the group's true collective view. A ceiling here can only name which aggregation rule was used and what that rule's known failure modes are."],
      [15, "Proven Wiring, Unproven Coverage", "A mechanized dispatch routing to a real subprocess call proves the mechanism is working code. It does not by itself prove the mechanism has closed the original defect it was built to catch, and treating the two as the same claim overstates what wiring alone earns."],
      [16, "The Compliance Check, Decomposed", "One nominal check bundling an executable claim, a regulatory claim, and a claim about the future is tracked as three separately qualified verdicts. A reader knows exactly which of the three they're trusting and which one stays open regardless of engineering effort."]
    ]}
  ]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**One Bit, Three Different Claims**

1. One true-or-false flag conflates three different claims: checked and confirmed true, checked and confirmed false, and never checked at all because no method existed, with the absence of an objection silently counted as a pass.
2. An operator-curated tool allowlist requires per-domain advance investment, and domains are unbounded. A genuinely novel domain has no tool to route to, and the only answer the allowlist model has is that someone should have registered one in advance.
3. The four-facet model treated a missing classification profile as a reason to exclude a check, inheriting the opposite default from the corpus's existing safe convention. As the corpus grew, ordinary growth would have silently eroded the compliance bar toward zero.
4. Confidence ceiling and temporal stability turned out to be near-bijective outputs of locus and mechanism, carrying no information the other two facets did not already fix.

**Additive-Only, and What It Buys**

5. A mechanized verdict can only add confidence to the narrative default, never subtract from it. An untagged check is judged exactly as it would have been before the classification machinery existed, a property confirmed by a dedicated regression test.
6. A check built from a typed predicate already tells you its own mechanism without a classification call. Only free-text claims need a judgment call at all, made once at corpus-load time, a distinction two independently-motivated papers converge on separately.
7. Locally correct sub-verdicts, each individually majority-endorsed, can compose into a conclusion no single evaluator judging the whole claim at once would have endorsed. Three referees, three individually correct calls on three separate facts, and two opposite legal rulings depending only on where in the computation the majority gets taken.
8. No judgment-aggregation rule can keep universal domain, collective rationality, anonymity, and systematicity all at once. The shipped design classifies each sub-claim directly, with no votes to combine, and drops systematicity by design.

**Ceilings Stated Before the Tool Exists**

9. Recursive decomposition of a compound check closes the practical case while explicitly not closing the discursive dilemma itself. The residual risk is named directly, with an empirical trust ramp, tracking whether a decomposition's verdict matches a narrative judge over time, as the actual mitigation.
10. A defeasible argumentation framework resolves to accepted, rejected, or genuinely undecided, because legal rules can be defeated by exceptions in a way classical monotonic logic distorts. The three-way output is the mechanism's confidence ceiling, computed directly from the argumentation semantics.
11. The execution ceiling: no sandboxed check can report stronger than did not violate the property within the observed window, because deciding the general property is equivalent to deciding an undecidable question about an arbitrary program.
12. Rice's theorem bounds execution claims, Arrow's theorem bounds aggregation claims, and the plain limits of statutory text bound institutional claims. A better engineer given infinite time raises none of the three, because each is a property of the underlying mathematics or, for statute, of the text itself.

**Stated as an Extrapolation**

13. Every real, shipped verification tool found anywhere in a survey of the field is scoped to a single locus. This design is an extrapolation from single-domain precedent plus an academic taxonomy, and its load-bearing safety property has to be a stated fallback.
14. The distributed-social locus has no mechanism assigned to it at all, because Arrow's theorem rules out ever claiming to have recovered the group's true collective view. A ceiling here can only name which aggregation rule was used and what that rule's known failure modes are.
15. A mechanized dispatch routing to a real subprocess call proves the mechanism is working code. It does not by itself prove the mechanism has closed the original defect it was built to catch, and treating the two as the same claim overstates what wiring alone earns.
16. One nominal check bundling an executable claim, a regulatory claim, and a claim about the future is tracked as three separately qualified verdicts. A reader knows exactly which of the three they're trusting and which one stays open regardless of engineering effort.

</details>

Find one check in your own corpus tagged, implicitly or explicitly, as verifying an execution property. Ask what your pipeline's strongest defensible claim about it is: "ran for {% katex() %}T{% end %} without violating the property," or something stronger. If it's reporting something stronger than that, the report is overclaiming relative to what was actually tested, regardless of how confident the number looks. Then find one *compound* check, one nominal item bundling more than one kind of claim. Ask whether your pipeline reports one verdict for the bundle or tracks each sub-claim separately. If it is one verdict, the discursive dilemma is a live risk in your corpus today, and decomposing that single check into its actual sub-claims is the cheapest fix available. It is cheaper than building the next design in this space from scratch, without learning from the two that already failed here.

---
<sup>[1]</sup> Ranganathan, S. R. *Prolegomena to Library Classification* (1937, second edition 1957), the foundational statement of faceted classification theory and its canons for characteristics, among them the canon of concomitance. His scheme *Colon Classification* appeared in 1933.

<sup>[2]</sup> Han, J., Buntine, W. & Shareghi, E. (2025). *VerifiAgent: a Unified Verification Agent in Language Model Reasoning.* arXiv:2504.00406.

<sup>[3]</sup> Basu, A. (2026). *Tool Receipts, Not Zero-Knowledge Proofs: Practical Hallucination Detection for AI Agents.* arXiv:2603.10060.

<sup>[4]</sup> List, C. & Pettit, P. (2002). *Aggregating Sets of Judgments: An Impossibility Result.* Economics and Philosophy, 18(1), 89–110.

<sup>[5]</sup> Kornhauser, L. A. & Sager, L. G. (1986). *Unpacking the Court.* Yale Law Journal, 96(1), 82–117.

<sup>[6]</sup> Rice, H. G. (1953). *Classes of Recursively Enumerable Sets and Their Decision Problems.* Transactions of the American Mathematical Society, 74(2), 358–366.
