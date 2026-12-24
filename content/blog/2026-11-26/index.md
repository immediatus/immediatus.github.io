+++
authors = ["Yuriy Polyulya"]
title = "The Machine Speaks Last"
description = "Teams now bring AI into design reviews, and the easiest place for a machine that never tires of agreeing is the first word. Heard first, it becomes the room's only opinion. The Residual Protocol gives AI a job in the review. Machines carry everything that can be written down and speak last. People answer the few questions only they hold, alone and first, and add the ones the machine missed, because a machine's list of blind spots tends to miss its own."
date = 2026-11-26
updated = 2026-12-22
slug = "adoption-mechanics-part3-the-machine-gets-the-first-word"
draft = false

[taxonomies]
tags = ["systems-thinking", "game-theory", "ai", "decision-making"]
series = ["adoption-mechanics"]

[extra]
toc = false
series_order = 3
series_title = "Adoption Mechanics: Why Correct Designs Die, and Where Human Attention Belongs"
series_repo = "https://github.com/immediatus/experiments/tree/main/adoption-mechanics"
series_doi = "10.5281/zenodo.24702863"
repo = "https://github.com/immediatus/experiments/blob/main/adoption-mechanics/docs/part3-the-machine-gets-the-first-word.md"
series_description = """<div class="series-lede">Agreement is the cheapest state any system can reach. Consensus is the most expensive way to get there.</div> A review has a human energy budget, and correct designs die where it goes. This series builds one model of a review that people and AI agents share, differing only in a few parameters, several of them measured. Every stage is simulated and checked against exact math, then measured on public AI benchmark answers, standards-board ballots and software design proposals."""
+++

The two earlier posts reached an uncomfortable pair of results. The first, [Correct, and Rejected](@/blog/2026-11-14/index.md), found that a review can reject a correct design without anyone behaving badly, because the stages of the review do the rejecting. The second, [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md), found that replacing the reviewers with models keeps most of those stages. The career pressure goes. The shared blind spots, the trained pull toward agreement and the gates all stay.

Teams have started without a theory. Three kinds of AI tool are already entering design reviews: long-context models handed the whole design and asked for a verdict, AI mediators that summarize a discussion and draft the statement everyone can sign, and critic models tuned to find faults and set to argue with the author or with each other. Each tool is sold as the fix for one human failure: limited attention, slow reconciliation and too little dissent, in that order.

This post proposes a framework for using them, the Residual Protocol, for a review that spends two budgets, human energy and the machine's, and for reviewers whose job is already changing under them. It builds on the model of [Correct, and Rejected](@/blog/2026-11-14/index.md) and [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md), on published measurements of the tools, and on recent research on human and AI teams. The answers differ from what the tools promise. The machine should read less at a time and say what it cannot settle. Long-context measurements set that direction, while the size of the gain from reading in parts rests on an assumed shape and is an upper bound. Its consensus should be a reference, weighed with the room's recorded answers after they are in. People should answer only the questions they hold, each with evidence of their own.

The organizing claim is that an instrument should preserve the difference between independent judgments until the decision, and sharpen each judgment without making them alike. It should be pooled with the panel's recorded answers, at the weight its record earns, once those answers are in. Each step of the framework below puts that claim into practice.

<div class="recap-box">
<span class="recap-label">In brief</span>
<ul>
<li><strong>The belief.</strong> AI fixes the meeting: a model can read the whole design, a mediator can find common ground, and a critic can supply the dissent people withhold.</li>
<li><strong>The mechanism.</strong> A review spends two budgets that differ in kind: machine work is cheap and fast with errors shared across models, while people's attention is scarce and slow and each person errs independently. With all the levers of <a href="/blog/adoption-mechanics-part1-correct-and-rejected/">Correct, and Rejected</a> in place, the review stalls near seven in ten better designs against seven in a hundred worse, because combining adds no information.</li>
<li><strong>The law.</strong> A shared input heard before the vote captures every member it outweighs by more than the probing weight (Proposition 7). Roles of one model err together at their source's floor however many there are (Corollary 2). Past combining, only accuracy and independence move the review, and accuracy moves it more.</li>
<li><strong>The gap.</strong> A machine's doubt does not see a fact missing from everything it learned from, so in the model the list it hands to people misses the decisive question unless people add it. Long inputs lose what decides a design: at 32,000 tokens, eleven of thirteen models measured in 2025 fell below half their short-input score. Reading in parts recovers local facts, and no arrangement of independent calls reliably connects two distant passages.</li>
<li><strong>The intervention.</strong> The Residual Protocol: budget, exhaust, route, probe, diff, carry, own. Machines settle what can be written and list what they cannot. Each listed or added question goes to the people who hold its fact, who answer alone with evidence of their own. Only departures that could change the decision are settled, against the running system, and each answer has a named owner.</li>
<li><strong>The bill.</strong> In four pieces the meeting needs 134 settlements and almost never decides. Routed to two holders of each fact, the protocol needs under one on a sound design and adopts 93% of better designs against 10% of worse ones. Routed at random instead, it adopts worse designs far more often.</li>
<li><strong>Where you stand.</strong> Set an attention budget before the review, have the machines list what they cannot settle, route each question to the people who hold its fact, and let them add what the list missed. Then watch your departure rate: near zero means your people echo the machine.</li>
</ul>
</div>

<details>
<summary>Notation used in this part</summary>

**Reading**

- {% katex() %}x{% end %} and {% katex() %}f{% end %}: a fact's relative position in a document, from 0 at the start to 1 at the end, and the share of the model's effective context window the document fills
- {% katex() %}r(x, f){% end %}: the probability the model uses a fact at position {% katex() %}x{% end %}, Definition 7
- {% katex() %}\ell{% end %}: the number of overlapping parts a document is read in, each in a separate call
- {% katex() %}k{% end %}: the number of instruments from one source, Corollary 2
- use of a document: the share of the gain over answering without it that a reading keeps: (accuracy minus the no-document accuracy) over (the accuracy with only the right document minus the no-document accuracy)

**Combining**

- {% katex() %}q{% end %} and {% katex() %}L = \ln(q/(1-q)){% end %}: a member's precision, the probability their signal is right, and the log-odds one signal carries
- {% katex() %}\pi{% end %} and {% katex() %}L_\pi = \ln(\pi/(1-\pi)){% end %}: the accuracy of a shared input such as a debate's verdict, and its log-odds
- {% katex() %}w{% end %}: the probing weight of Definition 1 of [Correct, and Rejected](@/blog/2026-11-14/index.md), the log-odds by which a lead must exceed a member's signal before the member follows it
- {% katex() %}P_{\text{maj}}{% end %}: the probability that the panel's majority errs
- {% katex() %}A_+{% end %} and {% katex() %}A_-{% end %}: the probability that a review adopts a better design, and a worse one
- verified share: the share of a critic's false flags that people check and remove before the review hears them
- residual: the questions the machines could not settle, routed to the people who hold their facts, Definition 5
- budget: the human attention a decision may spend, fixed before the review, counted in settlements or owner-hours
- departure rate: the share of routed answers that depart from the machines' reference, the health gauge of the Residual Protocol, Definition 5
- {% katex() %}\rho_s{% end %} and {% katex() %}\rho_x{% end %}: the latent correlation of the errors of two instruments from one source, and of two from different model sources, Definition 6

**The tags**

- B · Bound, F · Fit and E · Estimate: the tag on each paragraph, marking a proof or a cited fact, a judgment or approximation the text argues for, or a worked example computed from the model or measured

</details>

<details>
<summary>Results from earlier posts this part uses</summary>

- Definition 1 of [Correct, and Rejected](@/blog/2026-11-14/index.md): a member holds a bounded binary signal, acts in order, and is paid for accuracy, minus conformity, plus reputation over a horizon, with loss aversion and a career position. People and agents differ only in the values.
- Definitions 2 and 3 of [Correct, and Rejected](@/blog/2026-11-14/index.md#def-2): adoption is a spatial test times the probability that the relayed evidence clears the gates' thresholds, and a review's operating point is its pair {% katex() %}(A_+, A_-){% end %}.
- Proposition 1 of [Correct, and Rejected](@/blog/2026-11-14/index.md#prop-1): as the panel grows, the probability that a majority errs tends to {% katex() %}\Phi(\Phi^{-1}(p)/\sqrt{\rho}){% end %}.
- Definition 1 and Proposition 2 of [Correct, and Rejected](@/blog/2026-11-14/index.md#prop-2): a member follows a public lead against their own signal once the lead exceeds that signal by more than their probing weight. With independent signals of precision {% katex() %}q{% end %}, a long sequence ends in a wrong cascade with probability {% katex() %}(1-q)^2/(1 - 2q(1-q)){% end %}. Members who choose by logit, with any noise, correct a cascade in the end.
- Proposition 3 of [Correct, and Rejected](@/blog/2026-11-14/index.md#prop-3): with Euclidean preferences, some change is preferred by every gate if and only if the status quo lies outside the convex hull of their ideal points.
- Proposition 4 of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md#prop-4): learning from recorded reasons as causes converges to a mixture of the true driver and the story's bias, and no test on the records alone can tell that belief from the truth.
- Proposition 6 of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md#prop-6): upgrading every member from error {% katex() %}p_0{% end %} and correlation {% katex() %}\rho_0{% end %} to {% katex() %}p_1{% end %} and {% katex() %}\rho_1{% end %} lowers the large-panel floor exactly when the relative rise in {% katex() %}|\Phi^{-1}(p)|{% end %} exceeds half the relative rise in {% katex() %}\rho{% end %}.
- The hand-off of [Correct, and Rejected](@/blog/2026-11-14/index.md): a relay that keeps a share {% katex() %}a{% end %} of a signal's amplitude keeps {% katex() %}a^2{% end %} of its signal-to-noise ratio.
- The law of triviality of [Correct, and Rejected](@/blog/2026-11-14/index.md): a design reviewed whole passes about three times in four, and split into four simple pieces almost never, because each simple piece draws an opinion from nearly everyone.
- Definitions 1 and 2 of [The Familiarity Bias](@/blog/2026-07-15/index.md): a verifier and the work it checks are same-family when they share pretraining, architecture lineage or alignment closely enough that a bias in one is likely in the other, and a panel draws its variants from several families because "persona framing alone does not decorrelate the underlying model's shared weights".
- Definitions 7 and 8 of [The Shared Ancestor Problem](@/blog/2026-09-06/index.md): a check is valid only to the degree its errors do not share the mechanism that produces the error it checks for, and only if its true-positive rate exceeds its false-positive rate. The layers that can be diversified between a check and its object run from prompt to model weights to training corpus to the ground-truth channel, cheapest first.
- [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md): strong models miss the same hard questions and the strongest share blind spots beyond difficulty, so an average of their votes holds about two independent opinions. Blind-spotted agents in an unweighted vote dilute the people who hold a local fact, and by its Proposition 5, in a large panel the agents' shared factor alone sets the chance of adopting a worse design.

</details>

The argument runs in prose, and each proof folds away under its statement. Every claim carries a tag: Bound for a proof or a fact read from a source, Fit for a reading, Estimate for a number from the model or a measurement. A reader short of time can take the opening, [The Residual Protocol: Machines Carry What Can Be Written](#the-residual-protocol-machines-carry-what-can-be-written), [Step 3: Route](#step-3-route) and [Reading Your Own Instruments](#reading-your-own-instruments), under a fifth of the post, and then the claims listed at its end.

## The Belief: AI Fixes the Meeting

{{ layer(n=2, type="Fit", id="belief-stated") }}The belief has three parts, one per tool. A model with a long context window can hold the whole design at once, so nothing gets lost the way it does when people skim. A mediator can find the statement every group accepts, so the review stops stalling on reconciliation. A critic tuned to disagree can supply the dissent people withhold for their careers.

{{ layer(n=2, type="Fit", id="belief-what-it-misses") }}In practice the three tools are often one model given three sets of instructions. Each part names a real human failure from [Correct, and Rejected](@/blog/2026-11-14/index.md) and [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md), and each assumes the tool is free of a failure neither post tested: that reading is even across the document, that agreement is the goal, and that dissent adds information wherever it comes from. The sections below check each assumption against measurements of the tools and against the review model.

{{ layer(n=2, type="Fit", id="what-an-instrument-must-do") }}[Correct, and Rejected](@/blog/2026-11-14/index.md) and [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) already set four tests for a good instrument. It adds no correlated voices, since a panel of strong models holds about two opinions however many vote, the scale Kohli measured for nine frontier judges{{ cite(ref="1", title="Kohli, G. (2026). Nine Judges, Two Effective Votes: Correlated Errors Undermine LLM Evaluation Panels, arXiv:2605.29800") }}. It starts no cascade, because the first voices in a sequence decide what the rest will say. People who hold a local fact keep their weight, because they carry the only information the models lack. And no instrument can open a closed gate, because no evidence moves a status quo that already suits every approver. A tool that fails any of the four is one more voter.

## What the Model Leaves So Far

{{ layer(n=2, type="Fit", id="foundation-people") }}[Correct, and Rejected](@/blog/2026-11-14/index.md) and [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) describe one problem with two budgets. People who learned from the same incidents carry the information of a few, and the first voices settle the rest. Splitting a design multiplies the pairs to reconcile, and a status quo inside the gates' priorities blocks every change. Agents drop the careers and keep the shared blind spots, and a machine's opinion costs the machine nothing and the people who reconcile it a great deal. Human energy is scarce and slow, and each person errs independently. The machine's budget is cheap and fast, and its errors are shared across models. A review spends both in the wrong places, and this post proposes where to spend each.

{{ layer(n=3, type="Estimate", id="aggregation-spent") }}The levers of [Correct, and Rejected](@/blog/2026-11-14/index.md) also have a ceiling, and the model locates it. With all six in place, a better design is adopted 71% of the time and a worse one 7%. Making every reviewer's errors fully independent moves that only to 73% and 4%. Raising each reviewer's accuracy from 70% to 80%, at the same correlation of 0.1, moves it to 86% and 2%. Every lever of [Correct, and Rejected](@/blog/2026-11-14/index.md) changes how judgments are combined, carried or gated. None of them adds information, and the ceiling is where combining runs out of it.

{{ layer(n=1, type="Bound", id="complementarity-sources") }}The gains that remain must come from sharper judgments, and research on human and AI teams says where those can come from. Hemmer and four coauthors traced the cases where a team beats both of its members to two sources: information one side holds and the other lacks, and capabilities one side has and the other lacks{{ cite(ref="2", title="Hemmer, P. and four coauthors (2024). Complementarity in Human-AI Collaboration: Concept, Sources, and Evidence, arXiv:2404.00029") }}.

{{ layer(n=2, type="Fit", id="residual-named") }}[Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) found the first kind in the review. A machine that shares a blind spot adds nothing on the fact it cannot see, and the people who hold that fact are the only source of it. This post calls the facts nobody wrote down the residual, and builds the review around spending people's attention on it.

## From Author to Residual Owner

{{ layer(n=1, type="Bound", id="ironies-measured") }}The reviewer's job is already changing. Simkute and five coauthors traced the productivity losses of generative AI to four causes{{ cite(ref="3", title="Simkute, A., Tankelevitch, L., Kewenig, V., Scott, A.E., Sellen, A. and Rintel, S. (2024). Ironies of Generative AI: Understanding and Mitigating Productivity Loss in Human-AI Interaction, International Journal of Human-Computer Interaction") }}. The first is a shift in the user's role from producing work to evaluating it. The others are workflows restructured badly, interruptions, and automation that makes easy tasks easier and hard ones harder. They read these as the ironies of automation that human-factors research has followed for three decades in aviation and driving: the more the machine does, the more depends on the person left to check it.

{{ layer(n=1, type="Bound", id="crumple-zone") }}Elish named what happens to responsibility in that role. Studying accidents in automated systems, she found the blame landing on the nearest human operator, who had little real control over the outcome{{ cite(ref="4", title="Elish, M.C. (2019). Moral Crumple Zones: Cautionary Tales in Human-Robot Interaction, Engaging Science, Technology, and Society 5") }}. She called that person a moral crumple zone, the part that absorbs the impact so that the system's integrity is protected. A review that adds a human sign-off to a machine's verdict builds one.

{{ layer(n=2, type="Fit", id="rungs") }}Together, the evidence describes three rungs of responsibility, and the series' results say which one a review should stand on.

| Rung | The person | The machine | How it fails |
| :--- | :--- | :--- | :--- |
| Author | Does the work and reviews it with peers | Assists | The meeting of [Correct, and Rejected](@/blog/2026-11-14/index.md): echoes, trivia and closed gates |
| Reviewer | Checks the machine's work | Does the work | Capture by whatever is heard first, and blame without control |
| Residual owner | Holds what no text holds, and answers for exactly that | Does what can be written down, and says what it cannot settle | The subject of this post |

{{ layer(n=2, type="Fit", id="rungs-direction") }}Most teams are moving from the first rung to the second, and the second is the trap the ironies describe. The meta-analysis of Vaccaro, Almaatouq and Malone, discussed under Step 5, finds that on decision tasks the average human and AI combination does worse than the better of the two alone. The third rung is where the series points. Responsibility moves to what only a person can supply, and each person answers for what they actually decided. The framework below is the protocol for that rung.

## The Residual Protocol: Machines Carry What Can Be Written

{{ layer(n=2, type="Fit", id="rp-thesis") }}The framework this post proposes is called the Residual Protocol, and its idea fits in one line: machines settle what is written down, and named people own the rest. Machine work is cheap, so the machines take everything a document, a test or the running system can settle, and what they cannot settle is the residual. People, the scarce budget, each answer only the part of the residual they hold, alone and with evidence of their own, and each answers for that part. Human attention is a budget, set before the review starts and spent only where people can see what the machines cannot.

<span id="def-5"></span>
<details>
<summary>Definition 5 (Residual Protocol): machines settle what can be written, and a fixed human budget goes to the questions they cannot settle, routed to the people who hold them</summary>

**Definition 5** (Residual Protocol). *A review is run under the Residual Protocol when it takes seven steps in order.*

- *(1) Budget: it fixes the human attention the decision may spend before the review starts.*
- *(2) Exhaust: the machines read the design in parts and check what they can against the running system. They find the nearest version every approver prefers to the status quo, and list the questions they cannot settle, counted by source.*
- *(3) Route: each listed question, and any question a person adds, goes only to the people who hold its fact, within the budget.*
- *(4) Probe: each holder gets grounded evidence of their own and records an answer before hearing the machines or anyone else. The machines' verdicts are then pooled with the recorded answers, the room weighed by its measured error and correlation. Hearing an instrument first is the fallback for a review that cannot pool, and only for one measured as more accurate than the panel's majority.*
- *(5) Diff: answers that agree with the machines' reference close without discussion. Each departure that could change the decision is settled against the design or the running system.*
- *(6) Carry: the decision reaches the approvers with its margin and its dissent as recorded.*
- *(7) Own: every answer has a named owner, and the record keeps each departure and the outcome observed afterward.*

*Its* residual *is the set of questions routed to people, and its* departure rate *is the share of their answers that depart from the reference.*

</details>

{{ layer(n=2, type="Fit", id="rp-estimator") }}The design follows from the series' results, and it has an exact counterpart in estimation theory. The machines' reference is a prediction, and people's answers are measurements. The departures are what a filter calls the innovation, the only part of a measurement that carries information the prediction lacked. A filter keeps its measurements independent of its prediction, or it learns from its echo, so answers are recorded before the reference is heard. Measurements go where the prediction is uncertain, which is why questions are routed. Updates use only the innovation, which is why only departures are settled. The filter must stay observable, so every departure and its outcome are recorded.

| Step | What happens | Budget | Failure signal | Series basis |
| :--- | :--- | :--- | :--- | :--- |
| 1. Budget | Fix the human attention before the review starts | Human, fixed | Review time set by whoever attends | The energy bill and decision window of [Correct, and Rejected](@/blog/2026-11-14/index.md) |
| 2. Exhaust | Read in parts, check against the system, find the version every approver accepts, list what cannot be settled | Machine | Ten prompts counted as ten opinions, or a design no change can pass | Proposition 3, Definitions 6 and 7, Corollary 2 |
| 3. Route | Each question goes only to the holders of its fact, and holders may add questions | Human, linear | Everyone reviews everything | The informed minority of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) |
| 4. Probe | Each holder answers alone, with evidence of their own | Human, fixed per question | Answers cluster on whatever was heard first | Proposition 7, Definition 8, Corollary 3 |
| 5. Diff | Agreement closes, and departures that could change the decision are settled against reality | Human, linear | Every pair reconciled, or flags nobody checked | The energy bill of [Correct, and Rejected](@/blog/2026-11-14/index.md) |
| 6. Carry | The decision reaches the approvers as recorded | None | A verdict weakened in relay | The hand-off of [Correct, and Rejected](@/blog/2026-11-14/index.md) |
| 7. Own | Named owners, with every departure and its outcome recorded | Human, small | Blame without control, or an organization that learns from its stories | Proposition 4 of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md#prop-4) |

{{ layer(n=2, type="Fit", id="rp-prior-art") }}Each step has neighbors in earlier work, and none of them combines the steps. Recording answers before anyone is heard is the silent writing of the nominal group technique and the simultaneous reveal of planning poker. Settling only the departures that could change the decision is the value of information applied to a meeting. Routing questions to the people who can answer them, within a fixed capacity, is what learning-to-defer research does for a classifier and a pool of experts. Spending people where they depart from the machines inverts query by committee, which spends them where models disagree with each other. A fixed attention budget borrows the error budget of reliability engineering, where an overrun changes what gets built and leaves working hours alone. None of them has the accounting this post supplies: what routing saves, where accuracy and correlation move a review, and when people start to echo the machine.

## Step 1: Budget

{{ layer(n=2, type="Fit", id="budget-why") }}The first step sets the scarce budget before anything spends it. A review with no budget spends whatever its attendees bring, and [Correct, and Rejected](@/blog/2026-11-14/index.md) found where that goes: into trivia every pair must reconcile, and into echoes that cost nothing to repeat. The Residual Protocol fixes the human attention a decision may use, in owner-hours. An overrun is read as a fault in the machines' exhaust step and sends the work back there.

{{ layer(n=2, type="Fit", id="budget-unit") }}The unit is the one [Correct, and Rejected](@/blog/2026-11-14/index.md) used, a settlement: one owner reconciling one disagreement inside the decision window. A meeting's settlements grow with the square of its opinion holders, so no fixed budget survives a design split into pieces. The protocol's settlements grow with the number of routed answers that depart. Its budget can be set from the number of questions and the holders each one needs.

{{ layer(n=3, type="Estimate", id="budget-numbers") }}The model puts sizes on it. Reviewed in four pieces, the meeting needs 134 settlements in expectation, 34 owner-weeks against a 13-week window, and almost never decides. On a sound design the protocol with two holders of the fact on each piece needs 0.8 settlements, a fifth of an owner-week, and adopts a better design 93% of the time. The counts differ because of what each settles. The meeting settles every pair of people holding an opinion on a piece, as in the law of triviality of [Correct, and Rejected](@/blog/2026-11-14/index.md), so its bill grows with the square of the holders. The protocol settles once with each routed holder who departs from the machines' reference, a tenth of them on a sound piece.

## Step 2: Exhaust

{{ layer(n=2, type="Fit", id="exhaust-why") }}The machines' budget is cheap, so the second step spends it first and spends it fully. It has three jobs. The first is to check whether any version of the design can pass every approver, since no other work counts while none can. The second is to read the design and check it against the running system, so that whatever can be settled without people is settled. The third is to list what it could not settle, which is the work it hands to people.

{{ layer(n=1, type="Bound", id="gates-first-still") }}None of the instruments touches the gates. Proposition 3 of [Correct, and Rejected](@/blog/2026-11-14/index.md#prop-3) says that while the status quo sits inside the gates' hull, no change improves on it for every gate, and no evidence changes that. A better reading, a better mediator and a better debate all improve the evidence. They are worth nothing while the spatial test is at zero. [The Constraint Sequence Framework](@/blog/2025-12-27/index.md) orders constraints by which binds first, and the gates still bind first.

{{ layer(n=2, type="Fit", id="amend-why") }}Where some change can pass, the machines can find the nearest one. The approvers' stated priorities place their ideal points. The changes every approver prefers to the status quo form a region, and the version of a design nearest to it inside that region is a projection a solver computes quickly. That turns a stalled negotiation into a stated trade: here is what the design must give up to pass.

{{ layer(n=3, type="Estimate", id="amend-numbers") }}The late-arriving approvers of [Correct, and Rejected](@/blog/2026-11-14/index.md) give the sizes. With one approver added late, the running design passes as it stands about 57% of the time, and an amended version exists 98% of the time. The amendment keeps a median 57% of the design's advance over the status quo. With four approvers added late, the design passes as it stands 10% of the time and an amendment exists 86% of the time, keeping a median 39% of the advance.

{{ layer(n=2, type="Fit", id="amend-meaning") }}An amendment states what passing would cost. It shows how much of a design the gates will let through, and that number is often the most useful thing a stalled review can learn. Whether to accept the cost is the owners' decision, and the protocol carries it to them with the rest of the record.

{{ layer(n=2, type="Fit", id="exhaust-reading") }}Two results set how to spend the machines' reading. Instruments from one source are one instrument, however many roles they play. And a model reads a long design unevenly.

{{ layer(n=2, type="Fit", id="roles-in-practice") }}The instruments of this post are usually built the cheap way. One model is prompted as a skeptical reviewer, another as an advocate, a third as a critic, and their outputs are treated as several opinions. [The Familiarity Bias](@/blog/2026-07-15/index.md) drew its panels' variants from several model families, because "persona framing alone does not decorrelate the underlying model's shared weights". [The Shared Ancestor Problem](@/blog/2026-09-06/index.md) ordered the layers a check can diversify, from prompt to weights to training corpus to the ground-truth channel, the cheapest and weakest first.

{{ layer(n=1, type="Bound", id="personas-measured") }}Outside measurements agree. Panickssery, Bowman and Feng found that a model judging text prefers what it wrote, in proportion to how well it recognizes its writing{{ cite(ref="5", title="Panickssery, A., Bowman, S.R. and Feng, S. (2024). LLM Evaluators Recognize and Favor Their Own Generations, NeurIPS 2024") }}. A critic from the family that wrote a design is the weakest check on it.

{{ layer(n=1, type="Bound", id="sources-measured") }}The size of the shared error has been measured too. [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) reported error correlations of 0.36 to 0.39 between two judges trained from one model and differing only in training seed, and of 0.42 between frontier judges of different providers. Changing the provider left them correlated. [The Familiarity Bias](@/blog/2026-07-15/index.md) said why: models from different families still train on overlapping text, and so share blind spots whoever built them.
<span id="def-6"></span>
<details>
<summary>Definition 6 (Instrument Source): instruments built from one model err together, however they are prompted</summary>

**Definition 6** (Instrument Source). *Every instrument has a source: a model family, however it is prompted, or a check against a ground-truth channel such as tests, telemetry, static analysis or the running system, whether a person or an agent runs it. The errors of two instruments from one source share a latent factor with correlation {% katex() %}\rho_s{% end %}, two instruments from different model sources share one with correlation {% katex() %}\rho_x \le \rho_s{% end %}, and an instrument grounded in such a check errs through the check's coverage, independently of the models' shared factor. Each instrument has its accuracy. Members weigh every instrument by that accuracy, as if the instruments were independent.*

where:

- {% katex() %}\rho_s{% end %}: within one source, because a prompt changes the role and leaves the weights, so roles of one model share it
- {% katex() %}\rho_x{% end %}: across model sources, which share training text even when their weights differ

</details>

<span id="cor-2"></span>
<details>
<summary>Corollary 2 (The Floor of One Source): roles of one model, heard first, err at Proposition 1's floor however many there are</summary>

**Corollary 2** (The Floor of One Source). *Let {% katex() %}k{% end %} instruments from one source, each right with probability {% katex() %}\pi > 1/2{% end %} and correlated at {% katex() %}\rho_s \in (0, 1){% end %}, be heard first and weighed equally. As {% katex() %}k{% end %} grows, the probability that their combined verdict is wrong tends to*

{% katex(block=true) %}
\Phi\big(\Phi^{-1}(1 - \pi)/\sqrt{\rho_s}\big),
{% end %}

*the floor of Proposition 1 at an error of {% katex() %}1 - \pi{% end %}. For any {% katex() %}k{% end %}, whenever their combined log-odds exceed one member's by more than the probing weight, the review's verdict is their verdict. No number of roles moves the limit. Only a lower {% katex() %}\rho_s{% end %}, which needs a deeper layer than the prompt, or an instrument from another source moves it.*

*Proof.* Weighed equally, the members' summed log-odds has the sign of the majority of the {% katex() %}k{% end %} verdicts. The verdicts are {% katex() %}k{% end %} binary signals with common error {% katex() %}1 - \pi{% end %} sharing one latent factor at {% katex() %}\rho_s{% end %}, which is the setting of Proposition 1, so the probability that their majority errs tends to its floor. Under the stated condition the combined lead outweighs every member's signal by more than the probing weight, so every member follows it, by the rule of Definition 1 of [Correct, and Rejected](@/blog/2026-11-14/index.md), and the review's verdict is the instruments'. The floor depends on {% katex() %}\pi{% end %} and {% katex() %}\rho_s{% end %} alone, and {% katex() %}k{% end %} does not enter it. ∎

</details>

{{ layer(n=3, type="Estimate", id="roles-numbers") }}The limit arrives quickly. Take roles of one model, each right 75% of the time. If their errors were independent, nine roles together would be wrong 5% of the time and forty-one almost never. A latent correlation of 0.6 matches the measured judge correlations. At that level nine roles are wrong 20% of the time and forty-one also 20%, against a floor of 19% and a single role's 25%. At 0.9, forty-one roles are wrong 24% of the time: the forty extra prompts bought one point.

{{ layer(n=3, type="Estimate", id="roles-in-the-review") }}In the review, a stack of shared instruments mostly lets worse designs through. The leading combination of the region of instruments computed below, the reader in parts, the debate first and the verified critic, adopts a worse design 2% of the time when its instruments are independent. With all three from one model at a latent correlation of 0.6, it adopts one 4.5% of the time, and at 0.9, 6.4%. Instruments from separate providers whose errors correlate at 0.6, about the level measured between frontier judges of different providers, also adopt one 4.5% of the time. They do no better than one model at 0.6. Adoption of better designs barely moves, between 92% and 94% throughout. The stack is overconfident exactly when its shared blind spot points the wrong way.

{{ layer(n=3, type="Estimate", id="verified-critic-survives") }}One instrument keeps its full value whatever its source: the verified critic. Heard alone, it lifts adoption of a better design to 94% while a worse one stays near 14% to 15%, in every condition tried. Its value comes from the people who check its flags against the design, the ground-truth layer of the Shared Ancestor ordering. Nothing about the critic's source reaches that layer. The stack's rise in worse designs therefore comes from the instruments the review hears unverified, the reader and the debate, which still carry the shared source to the vote.

{{ layer(n=2, type="Fit", id="roles-rule") }}The rule that follows concerns sources: count instruments by source, so that every role of one model counts once. A second role of the same model adds a voice and almost no evidence. A second provider adds less than its name suggests, because models trained on overlapping text err together. What adds evidence is a channel the model does not have. People check flags against the design, debaters run the code, and someone verifies the reader's report against the system. The Shared Ancestor ordering, applied to a review, gives the same advice: diversify the deepest layer the budget allows, and treat everything above it as one instrument.

{{ layer(n=2, type="Fit", id="agent-review-instruments") }}[Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) ended with a review held entirely by agents, and the instruments change it less than a human one. A reader, a mediator and a debate built from the same models share the panel's blind spots. The debate's accuracy and the panel's majority then fail on the same questions, so capture rarely moves the verdict on the questions that decide it. Two instruments keep their value. The verified critic keeps it because people, who fail on different questions, do the verifying. Pooling by record keeps it because a record kept question by question is the within-difficulty test of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) turned into a weight. An organization whose reviews are held by agents should spend its people on checking the flags and holding the facts no model was trained on.

{{ layer(n=1, type="Bound", id="lost-in-the-middle") }}The promise of a whole reading rests on a measurable claim: that a model uses everything in its context. Liu and six coauthors placed the answer to a question at different positions in a long input{{ cite(ref="6", title="Liu, N.F. and coauthors (2024). Lost in the Middle: How Language Models Use Long Contexts, Transactions of the ACL 12") }}. Accuracy was highest at the beginning and the end and lowest in the middle. Veseli and three coauthors found the shape shifting as inputs approach the window's limit{{ cite(ref="7", title="Veseli, B., Chibane, J., Toneva, M. and Koller, A. (2025). Positional Biases Shift as Inputs Approach Context Window Limits, COLM 2025") }}. Past about half the window, the beginning's advantage weakens while the end's stays. A long design read near the edge of the window is read mostly from its end.

{{ layer(n=1, type="Bound", id="effective-window") }}The window itself is smaller than advertised. Modarressi and six coauthors tested thirteen models claiming at least 128,000 tokens, on questions whose answers share almost no wording with them{{ cite(ref="8", title="Modarressi, A. and six coauthors (2025). NoLiMa: Long-Context Evaluation Beyond Literal Matching, ICML 2025") }}. At 32,000 tokens, eleven of the thirteen fell below half their short-input score, and GPT-4o dropped from 99.3% to 69.7%. The fact that decides a design rarely uses the words of the question that needs it.

<span id="def-7"></span>
<details>
<summary>Definition 7 (Positional Recall): the probability a model uses a fact, by the fact's position and how much of the effective window the document fills</summary>

**Definition 7** (Positional Recall). *A model reading a document that fills a share {% katex() %}f{% end %} of its effective context window uses a fact at relative position {% katex() %}x \in [0, 1]{% end %} with probability*

{% katex(block=true) %}
r(x, f) = r_0 - D f \,\Big(1 - h(f)\, e^{-x/\omega} - e^{-(1-x)/\omega}\Big)
{% end %}

*clipped to {% katex() %}[0, 1]{% end %}, where {% katex() %}h(f) = 1{% end %} for {% katex() %}f \le 1/2{% end %} and falls linearly to 0 at {% katex() %}f = 1{% end %}. A document read in {% katex() %}\ell{% end %} overlapping parts is read, for {% katex() %}\ell \ge 2{% end %}, in {% katex() %}\ell{% end %} separate calls, each covering {% katex() %}1.25/\ell{% end %} of it at fill {% katex() %}1.25 f/\ell{% end %}. The parts are evenly spaced from the start of the document to its end, and each call is independent, so a fact covered by several parts is used unless every part that holds it misses it. A local fact sits at one position. A relational fact sits at two, and a part uses it only if it holds both, with the product of their recalls.*

where:

- {% katex() %}r_0{% end %}: the recall of a fact in a short document, 0.9
- {% katex() %}D{% end %}: the depth of the dip at a full window, swept from 0.2 to 0.4
- {% katex() %}\omega{% end %}: how far the advantage of each end reaches into the document, 0.1
- {% katex() %}h(f){% end %}: the weight of the beginning, which fades as the document approaches the window

At the very first position of a short document the bracket dips below zero by {% katex() %}e^{-1/\omega}{% end %}, so recall there exceeds {% katex() %}r_0{% end %} by at most {% katex() %}Df e^{-1/\omega}{% end %}, under 0.0001 at the values used.

</details>

{{ layer(n=2, type="Fit", id="reading-is-a-handoff") }}The definition reads a model as one more hand-off, a relay whose candor depends on where the signal sits. Facts near the ends keep most of their strength, and facts in the middle less. Near the window's edge the beginning fades too. The constants are a stated choice and are swept, and a calibration against measured curves follows below.

{{ layer(n=3, type="Estimate", id="local-facts") }}Take a design whose decisive fact sits in one place, such as a failover rule that only holds for one region. Under the assumed shape of Definition 7, reading in four overlapping parts, each in a separate call, beats reading whole at every length, and most at a full window:

<div class="illustrative">

| The document fills | Read whole | Read in four parts |
| :--- | :--- | :--- |
| A quarter of the window | 84% | 91% |
| Half the window | 78% | 89% |
| The full window | 63% | 85% |

</div>

The parts keep each fact near an end of some call and far from the window's limit. The 91% is above the 90% a short read reaches, and that excess is the definition's doing. It treats the two calls that both cover an overlap as independent, so a fact there gets two chances. A model that misses a fact in one call likely misses it in the next, which makes these figures upper bounds.

{{ layer(n=3, type="Estimate", id="relational-facts") }}A fact that needs two passages read together behaves the other way. Suppose the failover rule is decisive only because of a retry limit stated forty pages later. Read whole at a quarter of the window, the model connects the two 71% of the time. In four parts it does so 29% of the time, and in eight parts 15%, because the two passages rarely land in the same call. Near a full window the whole document manages only 40%, and no number of parts does much better. Many review tools now do something else: they extract structured notes, index the design's symbols, or call tools to follow a reference from one passage to another. Such a pipeline can connect what independent calls cannot, and the model does not include it. Its two arrangements bound what reading alone gives, and a pipeline that links passages should be measured against them.

{{ layer(n=2, type="Fit", id="robust-reading") }}Both directions survive the sweep. With the middle dip from 0.2 to 0.4 deep, parts raise the use of a local fact at every fill tried, and eight parts cut a relational fact to 14% or 15%. The size of the gain depends on the dip's depth, and its sign does not.

<div style="margin:1.5em 0;">
<canvas id="chart-reading" role="img" aria-label="The chance a model uses the decisive fact of a design document that fills its context window, read whole or in 2, 4 or 8 overlapping parts. A fact in one place: 63%, 79%, 85%, 89%. A fact that needs two distant passages: 40%, 42%, 25%, 14%." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Reading in parts helps local facts and loses facts that span the document. Read in more parts, a model uses a fact in one place more often, 63% whole and 89% in eight parts, and a fact that spans two distant passages less often, 40% and 14%, because the two passages rarely land in the same part. The same holds at every document length and recall curve tried.</figcaption>
<script>
(function(){var S={"id":"chart-reading","h":320,"ml":[40,48],"mr":[110,170],"mt":24,"mb":42,"els":[{"t":"line","pts":[[1,0.6302],[2,0.7915],[3,0.8544],[4,0.8885]],"c":"b","w":2.5,"mk":3.5},{"t":"line","pts":[[1,0.3974],[2,0.4158],[3,0.253],[4,0.1415]],"c":"a","w":2.5,"mk":3.5},{"t":"txt","x":4,"y":0.8885,"s":"a fact in one place","n":"one place","al":"left","bl":"middle","dx":8,"c":"b","b":true},{"t":"txt","x":4,"y":0.1415,"s":"a fact across two passages","n":"two passages","al":"left","bl":"middle","dx":8,"c":"a","b":true}],"X":{"lo":0.7,"hi":4.3,"ticks":[[1,"whole"],[2,"2 parts"],[3,"4 parts"],[4,"8 parts"]],"title":"how the document is read, each part in its own call","ntitle":"read in"},"Y":{"lo":0.0,"hi":1.0,"ticks":[[0.0,"0%"],[0.25,"25%"],[0.5,"50%"],[0.75,"75%"],[1.0,"100%"]],"title":"chance the model uses the decisive fact","ntitle":"fact used"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="opposite-partitions") }}This result meets the law of triviality from the other side. People review a design best whole: split into simple pieces, it draws an opinion from everyone on every piece and almost never passes. A model reviews local facts best in parts, and loses relational facts in parts, at a quarter more tokens for the overlap. So people and models need opposite partitions of the same design, and the review splits the reading while it keeps the design whole. The model reads in parts and reports where each local fact sits. People hold the whole, and spend their attention on the relational core, which no reading recovers well.

{{ layer(n=2, type="Fit", id="why-calibrate") }}Definition 7's constants follow the published curves' shape, and the reader deserves the calibration [Correct, and Rejected](@/blog/2026-11-14/index.md) and [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) gave reviewers and agents. Liu and coauthors printed, for six models, the accuracy with the answer at each position among 10, 20 or 30 documents{{ cite(ref="6", title="Liu, N.F. and coauthors (2024). Lost in the Middle: How Language Models Use Long Contexts, Transactions of the ACL 12") }}. They also printed two baselines: no documents, and only the right one. The use of a document at a position is the share of the gain over the no-document baseline that the reading keeps, counted as zero below it.

{{ layer(n=3, type="Estimate", id="measured-use") }}The measured curves span every shape. With 20 documents GPT-3.5-Turbo keeps 61% of the gain at the first position and nothing in the middle, while MPT-30B-Instruct stays nearly flat at 40% to 49%. Definition 7 fits all six once each end gets a free weight, with a root-mean-square error below 0.04. The fitted parameters are not separately identified, though the curve is.

{{ layer(n=3, type="Estimate", id="measured-use-facts") }}Under the fitted curves, the six models use a local fact 6% to 44% of the time read whole and 46% to 76% in four parts. A relational fact fares badly in every arrangement, used 0.4% to 19% of the time whole. Parts raise it for some models and lower it for others, MPT-30B-Instruct falling from 15% to 4% in eight parts.

{{ layer(n=2, type="Fit", id="calibration-revises") }}The calibration revises one claim and strengthens the other. Parts help local facts for every measured model, by more than the stated shape suggested, and relational facts are lost whole or in parts. The gain from parts extrapolates each fitted curve to shorter inputs. The data support that rule for GPT-3.5-Turbo and barely constrain it for the others, so the gain's size is loosely pinned while its direction holds. The models are from 2023, and newer ones read long inputs better. The argument therefore rests on the shape, which every later study cited above has kept, while the level has moved since. An agent that searches the design finds most local facts without reading in parts. What search misses is the link between passages that share no words, the case NoLiMa measured and the relational question this post leaves with people. Multi-document question answering stands in for reading a design, and that transfer is a Fit.

{{ layer(n=2, type="Fit", id="grounded-instruments") }}Two kinds of instrument need telling apart. An opinion instrument answers from what its weights remember: a reviewer persona, an advocate, a critic reading the design as text. It inherits the model's blind spots, and Corollary 2 counts it with every other role of that model. A grounded instrument answers from a check it runs: a test suite, a telemetry query, a static analyzer, a formal model of the protocol. Whoever runs it, its report comes from the system. It can be more accurate than any opinion about the same question, and its errors follow the check's coverage, independent of the model's shared factor.

{{ layer(n=3, type="Estimate", id="debate-with-evidence") }}A debate is worth more when its debaters can reach evidence the room cannot, which is what Khan and coauthors' debaters had. Take the review with a reader and an unverified critic from one model. A debate that is a third role of the same model leaves a gap between better and worse designs of 0.82 to 0.85, falling as the correlation rises. Suppose instead the debaters can run the tests or read the telemetry, so the debate is right 90% of the time and independent of the model's blind spots. Then the gap is 0.85 to 0.89, three to four points wider at every correlation.

{{ layer(n=2, type="Fit", id="exhaust-list") }}The last job is the list. For each question the machines could not settle, it names why, who is likely to know, what evidence would settle it, and whether the answer could change the decision. The list is the machines' view of the residual, and Step 3 decides who answers it. For the integrator, the one person who holds the whole design, it adds a map the parts cannot give: which interfaces, shared state and invariants tie distant parts together, so the relational questions arrive with names.

## Step 3: Route

{{ layer(n=2, type="Fit", id="route-why") }}Routing spends human attention where the residual needs it, and only there. The intervention of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) said it for one question: when a decision turns on a local fact, let the people who hold the fact decide. The protocol applies that to every listed question. Each goes to the few people who hold its fact, such as the engineer who handled the outage or the team that owns the caller, and to nobody else.

{{ layer(n=3, type="Estimate", id="route-numbers") }}Routing is only as good as the choice of holders. The numbers below assume that holders of a piece's fact catch its flaw nine times in ten and other holders four in ten, that a holder objects to a sound piece one time in ten, that a disputed piece is resolved correctly nine times in ten, and that the machines miss the flaw. For a design in four pieces:

<div class="illustrative">

| Who answers each piece | Better design adopted | Worse design adopted | Settlements on a sound design |
| :--- | :--- | :--- | :--- |
| Two holders of its fact | 93% | 10% | 0.8 |
| Everyone with an opinion, unrouted | 79% | 9% | 3.4 |
| Two holders chosen at random | 93% | 34% | 0.8 |

</div>

{{ layer(n=3, type="Estimate", id="route-wrong") }}Holders chosen at random spend as little as the right ones and let a worse design through 34% of the time, because they rarely know the fact. Routing to the wrong people saves energy by spending the decision. A worse design costs more to review than a sound one, because its holders dispute the flaw. In four pieces it takes 2.4 settlements with the holders of the fact and 6.5 unrouted. Holders chosen at random need only 1.5, because they mostly miss the flaw.

{{ layer(n=3, type="Estimate", id="route-eyes") }}Fewer eyes also cost something at the far end. Split into eight pieces, the routed review still adopts better designs 86% of the time for 1.6 settlements, where the unrouted protocol adopts 52% for 11.4. It adopts a worse design 9% of the time against 6%, because more people looking at each piece catch a little more. The budget buys that difference or declines it, and the protocol makes the choice explicit.

{{ layer(n=2, type="Fit", id="blind-list") }}The list has a weakness [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) predicts. A machine that shares a blind spot does not know it has one. Its doubt about a piece is no evidence that the piece hides the fact it cannot see, so the flawed piece is no more likely to be listed than a sound one. A protocol that routes only what the machines list routes the residual they can imagine. The facts nobody wrote down are exactly the ones they cannot.

{{ layer(n=3, type="Estimate", id="blind-numbers") }}The model separates the two sources of questions. With the flaw a local fact the machines cannot see, machines that list half the pieces at random leave a worse design adopted 54% of the time. People who hold the fact and add it when the list missed it, three times in four, bring that to 33% with no machine list at all. Only listing every piece reaches 10%, at twice the settlements of listing half. The machines' list decides how much the review spends. People adding what the list missed is what keeps a blind spot from deciding the review.

{{ layer(n=2, type="Fit", id="route-rule") }}So routing has two inputs and one rule. The machines' list goes to the holders it names. Every holder may add a question the list missed, and an added question is routed like any other. A protocol that forbids additions inherits the machines' blind spots in full.

{{ layer(n=2, type="Fit", id="route-who") }}Someone has to name the holders, and the protocol takes them from the record. The record says who owns the code a question touches, who was on call for the incidents it resembles, and who answered the last question like it. A fact nobody knows they hold is the hardest case. The open list catches some of it, because a person reading a question may recognize a fact they never thought mattered, and the integrator catches some more. Neither catches the question nobody asks, so prediction F22 judges the protocol by the facts that decided outcomes, whatever questions it chose to ask. Two holders help only when their mistakes differ. The correlation of [Correct, and Rejected](@/blog/2026-11-14/index.md) applies to people too, and two engineers who lived through the same outage share its lessons and its blind spots. The protocol prefers holders who saw the system from different places: the team that owns the caller and the team that owns the callee, the on-call engineer and the author.

## Step 4: Probe

{{ layer(n=2, type="Fit", id="probe-why") }}Probing protects the one thing people bring, and then tries to sharpen it. Whatever is heard first takes the decision for every person it outweighs, and the review loses the independent answers it routed questions to collect. The results below say when that capture happens, why pooling answers recorded alone keeps them independent, and what lever is left once combining runs out.

{{ layer(n=1, type="Bound", id="debate-measured") }}Independence is lost to whatever speaks first, and the tools built to speak first supply dissent. The cleanest measurement comes from debate. Khan and coauthors had two models argue opposite answers to a reading question before a judge without the text{{ cite(ref="9", title="Khan, A. and coauthors (2024). Debating with More Persuasive LLMs Leads to More Truthful Answers, ICML 2024") }}. Human judges reached 88% with debate, 60% with no help and 78% with one model arguing one side, called consultancy. More persuasive debaters made judges more accurate, and more persuasive consultants made them less. What the debate gave the judges was access to evidence they lacked, and two debaters reading the same text are still one source of it.

{{ layer(n=2, type="Fit", id="debate-in-the-model") }}The review model holds both settings. A single advocate is the champion of [Correct, and Rejected](@/blog/2026-11-14/index.md), an argument for the design heard first whatever its merit, made more or less persuasive by the lead it gives. A two-sided debate is a shared input every member hears before voting: a verdict for one side that is right with some accuracy. Each member treats the verdict as one more piece of evidence, weighted by its log-odds, and decides by the rule of [Correct, and Rejected](@/blog/2026-11-14/index.md).

<span id="prop-7"></span>
<details>
<summary>Proposition 7 (The Captured Panel): a shared input more accurate than one member's judgment, heard first, becomes the panel's only opinion</summary>

**Proposition 7** (The Captured Panel). *Let each member hold a binary signal of precision {% katex() %}q > 1/2{% end %}, carrying log-odds {% katex() %}L = \ln(q/(1-q)){% end %}, and act by the rule of Definition 1 of [Correct, and Rejected](@/blog/2026-11-14/index.md) with probing weight {% katex() %}w \ge 0{% end %}, treating every input as independent evidence. Let every member hear, before acting, a shared verdict of accuracy {% katex() %}\pi > 1/2{% end %}, carrying {% katex() %}L_\pi = \ln(\pi/(1-\pi)){% end %}.*

*If {% katex() %}L_\pi - L > w{% end %}, every member acts on the verdict whatever their own signal, in any order and in a blind vote alike. The panel's verdict is the shared verdict, and its accuracy is {% katex() %}\pi{% end %} however many members it has.*

*Proof.* By the rule of Definition 1, a member facing public evidence of {% katex() %}\Lambda{% end %} log-odds for one side acts against a contrary signal when {% katex() %}\Lambda - L > w{% end %}, and acts with an agreeing signal in any case. Before anyone acts, the public evidence is the verdict's, {% katex() %}\Lambda = L_\pi{% end %}, so under {% katex() %}L_\pi - L > w{% end %} every member acts with the verdict. In a sequence, an action taken under that condition reveals nothing about the member's signal, so the public evidence stays {% katex() %}L_\pi{% end %} for every later member, and the same holds for each of them. In a blind vote each member faces only the verdict. Either way every action agrees with the verdict, so the panel's verdict is the shared verdict, right with probability {% katex() %}\pi{% end %}. ∎

</details>

{{ layer(n=2, type="Fit", id="capture-cost") }}What capture costs follows at once. A panel whose own majority errs with probability {% katex() %}P_{\text{maj}}{% end %} is right with probability {% katex() %}1 - P_{\text{maj}}{% end %} without the verdict and {% katex() %}\pi{% end %} with it, so hearing the verdict first lowers its accuracy exactly when {% katex() %}\pi < 1 - P_{\text{maj}}{% end %}: when the input is less accurate than the panel's majority.

{{ layer(n=3, type="Estimate", id="capture-band") }}The proposition draws a band. A shared input captures the panel once it is more accurate than one member, and it helps only if it is also more accurate than the panel's majority. In the running case a member right 70% of the time carries log-odds of {% katex() %}\ln(0.7/0.3) \approx 0.85{% end %}, and fifteen of them, correlated at 0.25, are right as a majority 82.1% of the time.

{{ layer(n=3, type="Estimate", id="capture-band-cases") }}Two debates show both sides of the band. A debate right 75% of the time carries 1.10, captures the panel and costs it about seven points. A debate right 90% of the time carries 2.20, also captures, and gains about eight. Between 70% and about 82%, hearing the input first makes the panel worse. The comparison holds whatever the dependence between the input's errors and the panel's, because a captured panel's verdict is the input's.

{{ layer(n=2, type="Fit", id="band-and-probing") }}The probing weight moves the lower edge of the band. Members who put weight on informing those after them, the effect [Correct, and Rejected](@/blog/2026-11-14/index.md) measured in people, need a stronger input before they follow it. With a probing weight equal to one signal's log-odds, 0.85, a debate must carry more than two signals' worth, an accuracy above about 84.5% at this precision, before it captures anyone. Tuning a model to stop agreeing raises the same weight in an agent panel. A panel that resists capture loses less to a mediocre debate and gains less from an excellent one.

{{ layer(n=3, type="Estimate", id="capture-under-noise") }}Capture survives noisy members. Let each member act against the better-supported side one time in ten, or three in ten, at a margin of one signal, as the noisy members of [Correct, and Rejected](@/blog/2026-11-14/index.md) do. A verdict right 90% of the time, heard first, still leaves a review of fifteen wrong 10% of the time, in order or blind, at every noise level tried. Noise scatters single votes, and the verdict still carries the majority. A verdict right 60% of the time, weaker than one member, does not capture a review that votes in order, which ends wrong 19% to 27% of the time against the 40% a captured one would show.

<div style="margin:1.5em 0;">
<canvas id="chart-capture" role="img" aria-label="How often a review of 15 members, each right 70% of the time with errors correlated at 0.25, is right, against how often an AI verdict is right. Heard first, the verdict is ignored up to 70%, where the review is right 82.1% of the time. Above it every member follows the verdict and the review is right exactly as often as the verdict, which is worse than the room between 70% and 82.1%. With answers recorded first and the verdict pooled after them at the room's true weight, the review is at least as good as both, and better unless one of them is strong enough to decide alone, which here means any verdict right between about 56% and 99% of the time: right 85.6% with a verdict right 75% of the time and 92.1% with one right 90%." style="width:100%;height:230px;display:block;"></canvas>
<figcaption>Who speaks first (Proposition 7). Heard first, an AI verdict is ignored by a blind vote until it is surer than one reviewer, though in a vote taken in order even a weaker one gives the first voice a head start (Corollary 3). Above one reviewer, everyone copies it, and the review becomes exactly as good as the AI: worse than the room between 70% and 82.1%, better above. With answers recorded first and the AI pooled after them at the room's true weight, the review does at least as well as both, and better unless one of them is strong enough to decide alone, which here means any AI right between about 56% and 99% of the time: 85.6% with an AI right 75% of the time, 92.1% with one right 90%.</figcaption>
<script>
(function(){var S={"id":"chart-capture","h":230,"ml":[10,14],"mr":[10,14],"mt":10,"mb":42,"els":[{"t":"rect","x0":0.5,"x1":0.7,"y0":1.1,"y1":1.7,"c":"g","al":0.15},{"t":"rect","x0":0.7,"x1":0.8207,"y0":1.1,"y1":1.7,"c":"a","al":0.25},{"t":"rect","x0":0.8207,"x1":1.0,"y0":1.1,"y1":1.7,"c":"b","al":0.18},{"t":"rect","x0":0.5,"x1":1.0,"y0":0.1,"y1":0.7,"c":"b","al":0.18},{"t":"line","pts":[[0.7,1.1],[0.7,2.4]],"c":"sub","w":1,"dash":true},{"t":"line","pts":[[0.8207,1.1],[0.8207,2.4]],"c":"sub","w":1,"dash":true},{"t":"txt","x":0.7,"y":2.25,"s":"one reviewer: 70%","n":"70%","al":"right","bl":"middle","dx":-5,"c":"sub"},{"t":"txt","x":0.8207,"y":2.25,"s":"the room alone: 82.1%","n":"82.1%","al":"left","bl":"middle","dx":5,"c":"sub"},{"t":"txt","x":0.5,"y":1.9,"s":"AI heard first","al":"left","bl":"middle","dx":2,"b":true},{"t":"txt","x":0.5,"y":0.9,"s":"Answers recorded first, AI pooled after","n":"Recorded first, pooled","al":"left","bl":"middle","dx":2,"b":true},{"t":"txt","x":0.6,"y":1.4,"s":"ignored in a blind vote: right 82.1%","n":"ignored","al":"center","bl":"middle","c":"ink"},{"t":"txt","x":0.76035,"y":1.4,"s":"copied: worse","n":"worse","al":"center","bl":"middle","c":"a","b":true},{"t":"txt","x":0.91035,"y":1.4,"s":"copied: as good as the AI","n":"= AI","al":"center","bl":"middle","c":"b","b":true},{"t":"txt","x":0.75,"y":0.4,"s":"at least as good as either: right 85.6% with an AI at 75%, 92.1% at 90%","n":"85.6%, 92.1%","al":"center","bl":"middle","c":"b","b":true}],"X":{"lo":0.5,"hi":1.0,"ticks":[[0.5,"50%"],[0.6,"60%"],[0.7,"70%"],[0.8,"80%"],[0.9,"90%"],[1.0,"100%"]],"title":"how often the AI verdict is right","ntitle":"AI right"},"Y":{"lo":0.0,"hi":2.4,"ticks":[],"title":"","ntitle":""}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

> A debate everyone hears before voting replaces the room's judgment with the debate's whenever it sounds more convincing than any one reviewer. The trade pays only when the debate beats the room as a whole, a higher bar than beating any one person in it.

{{ layer(n=3, type="Estimate", id="debate-numbers") }}The simulation of the running case shows the band. Voting blind with no debate, the review adopts a better design 43% of the time and a worse one 4%. A debate right 75% of the time, heard first, captures the panel: every member votes with it, and the review adopts the better design 73% of the time and the worse one 24%. A debate right 90% of the time, heard first, adopts the better design 88% of the time and the worse one 10%, the widest gap of any setting tried.

{{ layer(n=3, type="Estimate", id="advocate-numbers") }}A single advocate gives the opposite picture, as consultancy did. With a lead of one signal it behaves like the champion of [Correct, and Rejected](@/blog/2026-11-14/index.md), raising adoption of a worse design from 20% to 38% in a sequence. With a lead of two it captures the review, which then adopts better and worse designs alike, 97% of the time. Its fixed lead is right only when the design happens to be better, and capture in Proposition 7 depends only on the lead a member hears, whatever its accuracy.

{{ layer(n=3, type="Estimate", id="debate-after") }}Hearing the debate after the vote avoids capture, and how much it buys depends on how the votes are counted. Measured as the verdict's accuracy before the gates, the room alone is right 82.1% of the time. A debate right 90% of the time, with errors independent of the room's, gives:

<div class="illustrative">

| How the debate enters | Verdict right |
| :--- | :--- |
| Heard first, capturing the room | 90% |
| Added after the vote, every vote counted as independent | 86.5% |
| Added after the vote, weighed by the tally's exact likelihood | 92.1% |

</div>

Counting every vote as independent is the over-counting that made fifteen reviewers worth three to five opinions in [Correct, and Rejected](@/blog/2026-11-14/index.md). Through the gates the model computes only the naive count, which moves the blind review's gap between better and worse designs from 0.40 to 0.46, against 0.79 heard first. Even a debate right 75% of the time, inside the capture band, lifts the room to 85.6% when pooled this way.

{{ layer(n=2, type="Fit", id="debate-rule") }}The rule that follows rests on a measurement. Record the answers first, then pool the debate with them, weighing the room's tally by what its correlated votes are actually worth. The pool does at least as well as both the room and the debate, and better unless one of them is strong enough to decide alone. In the running case the room's narrowest tally, eight votes to seven, carries 0.24 of log-odds and a unanimous one 4.37, so a debate right less than about 56% of the time changes no verdict and one right more than about 99% decides alone. Pooling needs the room's error rate and correlation, measured on past questions with known answers. Where those cannot be measured, the fallback is Proposition 7: hear a debate first only if it beats the panel's majority on those questions, and otherwise after, or not at all. A debate between roles of the model that wrote the design shares the blind spots of every other instrument from that model, so measure it as one of them.

{{ layer(n=1, type="Bound", id="habermas-machine") }}The mediator is the other tool that decides who hears what first. The strongest published example is the AI mediator of Tessler and coauthors, trained to draft group statements on divisive political questions{{ cite(ref="10", title="Tessler, M.H. and coauthors (2024). AI Can Help Humans Find Common Ground in Democratic Deliberation, Science 386") }}. It took each participant's opinion and critique and iterated toward a statement the group would endorse. Across several thousand participants, its statements were preferred to those of human mediators 56% of the time, and groups ended less divided than they began.

{{ layer(n=1, type="Bound", id="multiagent-agreement") }}Models are built to agree with each other as well. In multi-agent debate, several instances of a model read each other's answers and revise until they converge on a shared one. Choi, Zhu and Li tested the procedure on seven benchmarks and found that a plain majority vote of the same instances accounts for most of the gain usually credited to the debate{{ cite(ref="11", title="Choi, H.K., Zhu, X. and Li, S. (2025). Debate or Vote: Which Yields Better Decisions in Multi-Agent Large Language Models?, NeurIPS 2025") }}. Wynn, Satija and Hadfield found that debate can leave a group worse than one agent, as models switch from right answers to wrong ones to agree with their peers{{ cite(ref="11", title="Wynn, A., Satija, H. and Hadfield, G. (2025). Talk Isn't Always Cheap: Understanding Failure Modes in Multi-Agent Debate, ICML 2025 Workshop on Multi-Agent Systems") }}. An agreement mediator built from models inherits both results.

{{ layer(n=1, type="Bound", id="order-measured") }}With an AI in the loop, the order has been measured directly. Fogliato and coauthors had 19 veterinary radiologists read X-ray cases with an AI's findings shown either at the start or only after they had recorded provisional findings{{ cite(ref="12", title="Fogliato, R. and coauthors (2022). Who Goes First? Influences of Human-AI Workflow on Decision Making in Clinical Imaging, FAccT 2022") }}. Those who recorded first agreed with the AI less often, whether or not it was right. The study was small, and its direction is the one the model predicts: a judgment recorded before the machine is heard stays the reviewer's.

{{ layer(n=1, type="Bound", id="facilitation-measured") }}An AI facilitator has now been measured in a live group decision. Parisi and four coauthors had 879 people in groups of three divide a real donation among charities, some with a language model facilitating their discussion{{ cite(ref="13", title="Parisi, A., Thain, N., Hallak, A., Tsai, V. and Qian, C. (2026). Real-Time Group Dynamics with LLM Facilitation: Evidence from a Charity Allocation Task, FAccT 2026") }}. Facilitation did not improve consensus, and participants preferred it anyway. The facilitators shifted some allocations by up to 5.5 points, and trust in the process was highest where they steered. The task had no correct answer, so what was measured is a mediator moving a group's decision while the group feels better about the process.

{{ layer(n=2, type="Fit", id="agreement-is-the-failure") }}For political deliberation, a statement more people can endorse is the goal. A design review has a different goal: to adopt the better design and refuse the worse one. [Correct, and Rejected](@/blog/2026-11-14/index.md) found that agreement is how reviews fail. A sequence reaches agreement after its first few voices, and from then on its votes carry no information. Discussion made real review panels more certain of their verdicts without making the verdicts more alike between panels. A tool that produces agreement faster speeds up the failure the series diagnosed.

<span id="def-8"></span>
<details>
<summary>Definition 8 (Mediator): a rule that turns the judgments of groups deciding apart into the review's verdict</summary>

**Definition 8** (Mediator). *A review is held by groups with unequal shares of the evidence. A mediator is a rule that turns their members' judgments into the review's verdict. An* agreement mediator *passes each group's conclusion to the next group before it votes, as a public lead of {% katex() %}H{% end %} signals toward that conclusion. A* difference mediator *has every member judge blind, then pools all the judgments into one tally, counting each member once or by the log-odds {% katex() %}\ln(q_g/(1-q_g)){% end %} of their group's precision {% katex() %}q_g{% end %}.*

where:

- {% katex() %}H{% end %}: the weight of a carried conclusion, 1 or 2 signals
- {% katex() %}q_g{% end %}: the precision of group {% katex() %}g{% end %}, the chance its members' signals are right, its share of the evidence

</details>

{{ layer(n=3, type="Estimate", id="agreement-rescues") }}The review of [Correct, and Rejected](@/blog/2026-11-14/index.md) is held by three groups of five that decide apart, a pilot team whose members are right 80% of the time and two groups right 65% of the time. Deciding apart, the review adopts a better design 40% of the time and a worse one 2%, and more than half its reviews of a better design end in the team review. An agreement mediator that carries each conclusion as two signals rescues them: the review adopts a better design 79% of the time. It also adopts a worse one 8% of the time, more than four times as often as before.

{{ layer(n=3, type="Estimate", id="order-decides") }}That result depends on who speaks first. In it, the pilot team happened to vote first, so its conclusion was the one carried forward. Move the pilot team to the last position and the same mediator carries the two weaker groups' conclusions instead. With the evidence concentrated further, in a team right 90% of the time and two groups right 60%, carried conclusions adopt a better design 90% of the time and a worse one 3% when the informed team goes first. When it goes last, they adopt 52% and 27%.

{{ layer(n=2, type="Fit", id="cascade-between-groups") }}The cascade of [Correct, and Rejected](@/blog/2026-11-14/index.md) reappears one level up: between groups, the first conclusions set the direction and the later groups follow, as the first voices do inside a group. A mediator that builds agreement group by group inherits the order of the agenda, and the agenda rarely knows which group holds the evidence. The quality of the review then depends on an accident of scheduling.

{{ layer(n=1, type="Bound", id="hidden-profiles") }}Group psychology has measured the opposite problem. Lu, Yuan and McLeod pooled 65 studies in which the facts favoring the best option were spread across members, each holding a few that nobody else had{{ cite(ref="14", title="Lu, L., Yuan, Y.C. and McLeod, P.L. (2012). Twenty-Five Years of Hidden Profiles in Group Decision Making: A Meta-Analysis, Personality and Social Psychology Review 16(1)") }}. Discussion dwelt on the facts everyone already shared, far more than on the unshared ones. Groups whose decisive facts were spread this way were about eight times less likely to find the best option than groups given every fact.

{{ layer(n=2, type="Fit", id="difference-mediator") }}A difference mediator is built against both failures. It collects every member's judgment before anyone hears anyone else, so no early voice sets the direction. It then pools the judgments with weights that reflect each group's evidence, so a small group holding the decisive facts keeps its weight against larger groups holding less. Pooling with those weights is what an informed decision maker would do, counting each group for the evidence it holds. The result does not depend on the order of the agenda, because a sum does not.

{{ layer(n=3, type="Estimate", id="difference-numbers") }}The difference mediator changes where reviews die. Under the pilot-team review, the share of reviews of a better design that end in the team review falls from 54% to 13% with reliability weights. With the evidence concentrated in a team right 90% of the time, weighted pooling adopts a better design 63% to 67% of the time, and a worse one under 1%, in every speaking order. Deciding apart, the same review adopts the better design 34% to 37% of the time.

{{ layer(n=3, type="Estimate", id="equal-weights-are-not-enough") }}The weights do the work. Pooling every member's blind judgment with equal weight ends fewer reviews in the team review, and still adopts a better design about as often as deciding apart, 37% to 41%. An equal count lets the two weaker groups outnumber the team that holds the evidence. The weights restore the team's share of the decision.

{{ layer(n=2, type="Fit", id="why-agreement-looks-better") }}Under the pilot-team review the agreement mediator still adopts more better designs than weighted pooling, 79% against 45%. The reason is the one [Correct, and Rejected](@/blog/2026-11-14/index.md) found: the gates read the tally at face value, and carried conclusions inflate it. The fair comparison is the pair. Agreement buys better designs at a fourfold rise in worse ones that depends on the agenda, and weighted pooling keeps worse designs near 2% in every order.

{{ layer(n=3, type="Estimate", id="faster-settling") }}A mediator can also help with time. The decision window of [Correct, and Rejected](@/blog/2026-11-14/index.md) assumed one owner settling every pair of groups' disagreements one at a time, each taking a week on average and drawn independently from an exponential distribution, within a quarter. Six groups then decide in time 32% of the time. A mediator that sharpens each disagreement into the one question that would settle it, halving the time per pair, lifts that to 99%. At a quarter of the time, eight groups fit.

{{ layer(n=3, type="Estimate", id="faster-settling-cannot-fix-triviality") }}Faster settling does not rescue a design split into simple pieces. In the model of [Correct, and Rejected](@/blog/2026-11-14/index.md) for the law of triviality, four pieces passed almost never, at 0.03%. Quartering the settling time raises that only to 3%. The pieces still draw an opinion from nearly everyone, and every opinion holder still has to accept their piece. The binding constraint is the number of opinion holders, and only keeping the design whole for people changes it.

<span id="cor-3"></span>
<details>
<summary>Corollary 3 (Capture Removes the Agenda): capture of every member makes the combining rule and the order irrelevant, and below capture they decide again</summary>

**Corollary 3** (Capture Removes the Agenda). *Let a review be held by groups that decide apart, carry conclusions from group to group, or pool blind judgments, in any speaking order, and let every member hear the same shared inputs, of combined log-odds {% katex() %}\Lambda{% end %}, before acting.*

*(i) If {% katex() %}\Lambda{% end %} exceeds the log-odds of every member's signal by more than the probing weight, every member of every group acts on the inputs' combined verdict, and the review's verdict is that verdict under every combining rule and every order.*

*(ii) A member whose own signal carries log-odds {% katex() %}L{% end %} with {% katex() %}\Lambda - L \le w{% end %} is not captured. Judging blind, that member acts on their own signal, so the inputs leave a blind vote or a blind pool as it would be without them. Acting in order, the member faces the inputs as a head start of {% katex() %}\Lambda/L{% end %} signals: a cascade toward the inputs' verdict begins once revealed signals on its side outnumber the others by more than {% katex() %}1 + (w - \Lambda)/L{% end %}, and a cascade against it once the others lead by more than {% katex() %}1 + (w + \Lambda)/L{% end %}.*

*Proof.* (i) By Proposition 7, a member facing public evidence for one side of more than {% katex() %}L + w{% end %} log-odds acts on that side whatever their own signal. Every member hears the shared inputs first, so every member of the first group faces at least that evidence, and acts on the inputs' verdict. A carried conclusion is a lead toward the conclusion of an earlier group, which is that same verdict, so it adds to the evidence each later group faces and never subtracts from it. Every member of every group therefore acts on the verdict, in any order. Pooled blind judgments are each made facing the shared inputs alone, so each is the verdict too. Every tally then has the verdict's sign, under every rule. (ii) By the rule of Definition 1, a member acts against their own signal only when the public evidence against it exceeds {% katex() %}L + w{% end %}. Judging blind, the only public evidence is {% katex() %}\Lambda \le L + w{% end %}, so no member is moved. Acting in order, every action outside a cascade reveals a signal, so after a net {% katex() %}m{% end %} revealed signals toward the verdict the public evidence is {% katex() %}\Lambda + mL{% end %}. A cascade toward the verdict starts when {% katex() %}\Lambda + mL - L > w{% end %}, that is when {% katex() %}m > 1 + (w - \Lambda)/L{% end %}, and against it when {% katex() %}-(\Lambda + mL) - L > w{% end %}, that is when {% katex() %}-m > 1 + (w + \Lambda)/L{% end %}. ∎

</details>

{{ layer(n=3, type="Estimate", id="head-start") }}Part (ii) has a practical edge. With no probing weight, a debate right 65% of the time carries 0.62 log-odds against a member's 0.85. That is too little to capture anyone, so a blind vote is untouched by it. In a meeting that speaks in order, the first member who agrees with it starts a cascade, where two agreeing voices are needed without it. An instrument too weak to sway a blind vote can still decide an ordered meeting, which is one more reason to record judgments before anyone hears it.

{{ layer(n=2, type="Fit", id="corollary-reading") }}Once accurate instruments are heard first, they take the decision and the meeting's procedure stops mattering, as the region below shows. An instrument heard first is a voter with every vote, and by Proposition 7 it earns that place only by measurement.

{{ layer(n=3, type="Estimate", id="probe-plane") }}Once combining has run out, the gains that remain lie on two axes: how often each person's answer is right, and how alike their errors are. Accuracy moves the review more. At an accuracy of 70%, even errors with no correlation at all leave a worse design adopted almost 4% of the time. At a correlation of 0.1, raising accuracy to 90% adopts 97% of better designs and 0.2% of worse ones. The first section's ceiling lies across the correlation axis, and the way past it lies along the accuracy axis.

{{ layer(n=3, type="Estimate", id="probe-briefing") }}The obvious way to raise accuracy is to give everyone the same briefing, one model's summary of the design. That raises correlation too, because every answer now leans on one source. A briefing that lifts accuracy from 70% to 80% widens the gap between better and worse designs by less the more correlation it brings:

<div class="illustrative">

| Correlation after the briefing | The gap widens by |
| :--- | :--- |
| 0.1, unchanged | 0.21 |
| 0.3 | 0.13 |
| 0.5 | 0.07 |

</div>

A briefing that lifts accuracy only to 75% while correlation reaches 0.5 narrows the gap by 0.04. Shared evidence keeps about two thirds of its value at a correlation of 0.3 and about a third at 0.5.

{{ layer(n=2, type="Fit", id="probe-upgrade") }}The upgrade condition of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) applies here to people. Its large-panel test is stricter than a fifteen-member review needs: it calls every briefing that raises correlation a loss, while the review still gains from most of them. The direction is the same in both: evidence that makes people alike returns less than the same accuracy earned independently.

{{ layer(n=2, type="Fit", id="probe-design") }}That makes the probe the design choice of this step. Each holder gets evidence of their own. It can be a log query, a test of the path they know, the trace of an incident they remember, or a counterexample the machines generated for their part. Evidence of that kind can raise each person's accuracy while their errors stay their own, because each answer leans on a different check. The model treats accuracy and correlation as separate settings, and prediction F21 states the measurement that would show whether real probes move one without the other. Evidence counts as grounded only when its output comes from the system itself, pinned to a commit and a configuration. A model's reading of the system does not qualify.

## Step 5: Diff

{{ layer(n=2, type="Fit", id="diff-why") }}A diff is only as useful as its reference, and only as cheap as the agreement it lets the review skip. It needs a reference worth diffing against, and people whose errors differ from it. Two findings on combining people with machines say when both hold.

{{ layer(n=1, type="Bound", id="complementarity") }}Whether people and models do better together depends on how their errors relate. The two sources of complementarity that Hemmer and coauthors identified say when a team can win at all{{ cite(ref="2", title="Hemmer, P. and four coauthors (2024). Complementarity in Human-AI Collaboration: Concept, Sources, and Evidence, arXiv:2404.00029") }}. Vaccaro, Almaatouq and Malone pooled 106 experiments and found that on average the team loses: combinations did worse than the better of the two alone, most clearly on decision tasks{{ cite(ref="15", title="Vaccaro, M., Almaatouq, A. and Malone, T. (2024). When Combinations of Humans and AI Are Useful, Nature Human Behaviour 8") }}.

{{ layer(n=2, type="Fit", id="complementarity-reconciled") }}The two findings agree once the combining rule is named. A combination helps when it weighs each source by what it knows and the sources err in different places. It hurts when it gives a confident source more say than its record earns, or counts correlated sources as independent. [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) found models erring together, and the steps above found three tools that either add correlated voices or let one input silence the rest. The combining rule decides which of the two published results a team gets.

{{ layer(n=1, type="Bound", id="vaccaro-moderators") }}The meta-analysis also found which way the losses run. When people alone outperformed the AI alone, combining them gained. When the AI alone outperformed people, combining them lost, a pattern consistent with people overriding an AI that was right more often than they were.

{{ layer(n=2, type="Fit", id="moderators-in-the-model") }}The review model reproduces that asymmetry and offers a mechanism for it. A debate right 90% of the time is more accurate than the panel. Heard first, it captures the panel and the review gains. Heard after the vote, it is weighed against fifteen votes counted as independent, and the panel overrides it: the gap moves from 0.40 to only 0.46, against 0.79 when the debate decides. People who override a better instrument are counting their own correlated judgments as more evidence than they are. The fix is to count the room's votes at their true weight and pool them with the instrument, which does at least as well as either alone. Where that is not possible, Proposition 7 says to let whichever is more accurate decide.

{{ layer(n=2, type="Fit", id="division-of-labor") }}Together, the instruments leave people a clear place. Models read in parts and report local facts with their locations. A difference mediator pools blind judgments by record and sharpens each disagreement into the question that would settle it. People check every critic's flag, and a debate is pooled with their recorded answers after those are in. People hold the whole design, the relational questions, the unwritten facts and the decision.

{{ layer(n=2, type="Fit", id="residual-idea") }}The steps so far point to one use of the models not yet named. Models trained on overlapping text agree for shared reasons, and roles of one model agree even more (Corollary 2). As voters, their shared answer counts once however many repeat it. As a reference, that stability is useful, because it is the written world's view of the design.

{{ layer(n=2, type="Fit", id="residual-protocol") }}The protocol therefore keeps the consensus as a reference and hears it last. The machines' verdicts are pooled with the recorded answers afterward, the room weighed by its measured correlation, which does at least as well as either. Hearing an instrument first is the fallback for a review that cannot pool, and then only for one measured as more accurate than the panel's majority. The region below shows that fallback, with a measured debate and a verified critic heard first. Otherwise, each routed holder answers alone, and the models' consensus is computed separately. Nothing reaches the room before the answers are recorded, so the consensus cannot capture anyone (Proposition 7). The diff then closes every answer that agrees with the reference, because agreement with the written world carries nothing the room cannot already get, and leaves the departures open.

{{ layer(n=2, type="Fit", id="residual-meaning") }}Each departure means one of two things: the person is wrong, or they hold something never written down, such as the outage last spring or a quirk of this system. Telling the two apart is the review's job, and it is where the informed minority of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) lives and where hidden-profile research says groups fail.

{{ layer(n=2, type="Fit", id="residual-boundary") }}The protocol narrows what people discuss, and everyone can still read the whole design. One person holds the whole design, because the law of triviality stalls a design split into pieces, and because relational facts need two distant passages read together. That person is the integrator, and the relational questions are routed to them. A protocol read as "review only the flagged lines" would lose those facts, so holders may add questions. It also inherits the gate: while the status quo sits inside the approvers' hull, no residual moves the decision.

{{ layer(n=2, type="Fit", id="residual-status") }}Its parts are tested in the model: answers recorded alone against capture, sources against roles, verified flags against unverified ones and routed holders against random ones. What no computation reaches is whether the departures it discusses surface facts nobody wrote down, and that is the prediction F20 states.

### Settling a Departure

{{ layer(n=2, type="Fit", id="settle-why") }}Settling spends the human budget, so it spends it only where the outcome can move. A departure on a piece that cannot change the decision, a naming quarrel on a design everyone accepts, is recorded and left. A departure that could change it is resolved against the design or the running system, without a vote. The critic results below show why verification decides what a disputed flag is worth.

{{ layer(n=1, type="Bound", id="critic-measured") }}A model can also be tuned to criticize. McAleese and coauthors trained critic models to point out bugs in code{{ cite(ref="16", title="McAleese, N. and coauthors (2024). LLM Critics Help Catch LLM Bugs, arXiv:2407.00215") }}. The critics caught more bugs than paid human reviewers. They also produced more false complaints, both trivial nitpicks and bugs that were not there. People working with a critic caught about as many bugs as the critic alone and invented fewer.

{{ layer(n=2, type="Fit", id="critic-in-the-model") }}A critic raises both numbers at once, more true objections and more false ones, so whether it helps depends on what happens to its false flags. The model holds three critics, each a shared input every member hears. A contrarian critic argues against every design with a fixed weight, a single advocate for rejection. A working critic flags a worse design's flaw 85% of the time and raises a false flag on a better design 30% of the time. McAleese and coauthors measured that direction. A verified critic is the working critic with a share of its false flags checked away before the review hears them. Members weigh each flag by what the critic's flags have been worth.

{{ layer(n=3, type="Estimate", id="critic-numbers") }}Heard before an ordered vote, the unverified critic barely changes the review: a better design is adopted 68% of the time and a worse one 14%, against 72% and 20% without it. With half its false flags verified away, the better design rises to 83%. With nine in ten verified away, it rises to 94%, while the worse design stays at 14% throughout, because verification touches only the false flags. The gap between better and worse designs grows from 0.52 to 0.80, wider than any single instrument in the post.

{{ layer(n=3, type="Estimate", id="contrarian-numbers") }}The contrarian critic mirrors the persuasive advocate. With a weight of one signal it lowers adoption of both designs, the better to 54% and the worse to 10%, which narrows the gap. With a weight of two it captures the review in the other direction: nothing is adopted, better or worse. A critic tuned to disagree more is the same kind of input pointed at rejection: a fixed lead against the design, right only when the design is worse.

{{ layer(n=1, type="Bound", id="authentic-dissent") }}People show the same difference. Nemeth and two coauthors set groups to solve a problem with a dissenter who held the minority view or with a devil's advocate assigned to argue it, with the advocate's real position known or not. The authentic minority produced better solutions than every form of the assigned one{{ cite(ref="16", title="Nemeth, C., Brown, K. and Rogers, J. (2001). Devil's Advocate versus Authentic Dissent: Stimulating Quantity and Quality, European Journal of Social Psychology 31(6)") }}. A contrarian critic is an assigned devil's advocate by construction. Its objection says nothing about the design, and a review should weigh it as such.

{{ layer(n=2, type="Fit", id="verification-is-the-value") }}The result locates the critic's value in the people who check its flags. An unverified critic adds false flags as fast as true ones, and the review reads both as evidence. A flag that survives checking carries information about the design, and so does the silence of a thorough critic. That is McAleese and coauthors' human-plus-critic result read through the review: the team beat the critic alone because people removed what the critic invented.

{{ layer(n=1, type="Bound", id="sycophancy-tuned") }}The opposite tuning has been measured as well. Wei and four coauthors found that models agree with a user's stated opinion more as they grow larger, and that a light fine-tuning step on synthetic data reduces the tendency{{ cite(ref="17", title="Wei, J., Huang, D., Lu, Y., Zhou, D. and Le, Q.V. (2023). Simple Synthetic Data Reduces Sycophancy in Large Language Models, arXiv:2308.03958") }}. [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) traced the tendency to preference data that rewards agreement, and found it among agents as well: in one study of agent debate, 29% of the answers that stayed stable without peers adopted a peer's answer once the peers' stances were shown, a mix of corrections and new errors{{ cite(ref="18", title="Hao, X. and six coauthors (2026). Not All Flips Are Conformity: Decomposing Stance Convergence in Multi-Agent LLM Debate, arXiv:2606.00820") }}.

{{ layer(n=3, type="Estimate", id="tuning-numbers") }}In the review model, tuning away agreement raises the probing weight of [Correct, and Rejected](@/blog/2026-11-14/index.md): the log-odds a member puts on acting on their own signal before following a lead. A weight of 0.5 log-odds changes nothing, because a lead of two signals already exceeds a member's signal by 0.85. At a weight of 1.0, the worse design falls from 20% to 13% and the better from 72% to 67%, and the gap widens slightly, from 0.52 to 0.54. At 2.0 the review grows cautious, and the gap returns to 0.52. Tuning away agreement helps a little, and only in a band.

{{ layer(n=2, type="Fit", id="tuning-on-records") }}One tuning is a trap [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) predicts. A team can tune a model on its postmortems and design history, so the model knows the local facts. Proposition 4 of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md#prop-4) says recorded reasons are partly stories, and that no audit of the records alone can tell the story from the cause. A model tuned on them learns the stories and repeats them fluently. Tuning on telemetry and outcomes avoids that. Tuning on recorded reasons imports the organization's write-back loop.

## The Instruments Together

{{ layer(n=2, type="Fit", id="why-a-region") }}Each instrument so far was tested alone. [Correct, and Rejected](@/blog/2026-11-14/index.md) showed why testing one at a time misleads: the stages of a review compose, and the cost of one force can depend on another being present. Its answer was the achievable region, every combination of six levers run on better and worse designs. The instruments get the same treatment, and the region crosses four choices. A model may read the design whole, in parts or not at all. The groups may be combined apart, through an agreement mediator, or by pooling blind judgments by reliability. A debate may come before the vote, after it or not at all, and the critic may be absent, contrarian or verified. Heard after, the debate is added with the naive count, so the region maps the fallback for a room that cannot pool by its measured correlation.

{{ layer(n=3, type="Estimate", id="region-numbers") }}All 81 combinations were run on the pilot-team review of [Correct, and Rejected](@/blog/2026-11-14/index.md). Without instruments, groups deciding apart adopt a better design 40% of the time and a worse one 2%. The widest gaps all combine a verified critic with a debate heard first, and mostly with the design read in parts. Read in parts, with the critic and the debate, the review adopts a better design 93% to 94% of the time and a worse one about 2%. That holds whichever of the three combining rules it uses.

{{ layer(n=3, type="Estimate", id="partial-capture") }}The region shows part (ii) of Corollary 3 as well. The groups hold unequal evidence, so one instrument can capture some of them and not others. A debate right 75% of the time carries 1.10 log-odds. That outweighs a member of the groups right 65% of the time, who carries 0.62. It does not outweigh a member of the pilot team, right 80% of the time, who carries 1.39.

{{ layer(n=3, type="Estimate", id="partial-capture-numbers") }}Heard first and alone, the debate captures the two weaker groups and leaves the pilot team to judge alone, so the combining rule still decides. Each cell gives how often a better and a worse design are adopted.

<div class="illustrative">

| Combining rule | Debate heard first | Plus the reader in parts |
| :--- | :--- | :--- |
| Groups deciding apart | 65% / 6% | 89% / 5% |
| Agreement mediator | 80% / 9% | 91% / 6% |
| Pooling by reliability | 61% / 5% | 88% / 5% |

</div>

{{ layer(n=3, type="Estimate", id="partial-capture-close") }}The reader brings the three rules within three points of each other. Add the verified critic and the combined evidence outweighs every member in most reviews, so the three rules land within two points of each other.

{{ layer(n=2, type="Fit", id="region-assumes-independence") }}The region treats every instrument as an independent source, the way the members weigh them, which is the best case. Step 2 measured what happens when the reader, the debaters and the critic are one model given different instructions.

{{ layer(n=3, type="Estimate", id="region-order") }}The speaking order shows Corollary 3 at work. The agreement mediator alone lost badly when the pilot team spoke last, adopting a worse design 27% of the time under the concentrated split. With the verified critic, the debate and the reading heard first, the pilot team's place on the agenda changes little. Speaking last, the three combining rules adopt a better design 93% to 95% of the time and a worse one 2% to 5%.

<div style="margin:1.5em 0;">
<canvas id="chart-instruments" role="img" aria-label="How often a better and a worse design are adopted as instruments heard before the vote are added one at a time, for each of three ways the groups combine their views. Meeting alone: better designs 40%, 79% and 45%, and worse 2%, 8% and 2%. With a debate heard first, better 61% to 80% and worse 5% to 9%. With a reader added, better 88% to 91% and worse 5% to 6%. With a verified critic, better 93% to 94% and worse 2%." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Instruments take over the meeting, one group at a time. Without instruments, how the groups combine their views moves adoption of a better design from 40% to 79%. A debate heard first outweighs the two weaker groups but not the pilot team, so the rules still differ, 61% to 80%. The reader and the verified critic add evidence until it outweighs every member, and the three rules converge on 93% to 94% better against 2% worse. Every instrument here is heard before the vote, the protocol's fallback. With answers recorded first and the instrument pooled by the tally's exact likelihood, a review is right at least as often as either alone.</figcaption>
<script>
(function(){var S={"id":"chart-instruments","h":320,"ml":[40,46],"mr":[16,24],"mt":24,"mb":42,"els":[{"t":"line","pts":[[0,0.018],[1,0.0559],[2,0.0513],[3,0.0199]],"c":"a","w":1,"mk":2,"dash":true},{"t":"line","pts":[[0,0.4032],[1,0.6548],[2,0.8875],[3,0.9354]],"c":"g","w":2.5,"mk":3.5},{"t":"line","pts":[[0,0.0838],[1,0.0872],[2,0.0561],[3,0.0249]],"c":"a","w":1,"mk":2,"dash":true},{"t":"line","pts":[[0,0.7866],[1,0.7994],[2,0.9073],[3,0.9449]],"c":"d","w":2.5,"mk":3.5},{"t":"line","pts":[[0,0.0208],[1,0.0457],[2,0.0503],[3,0.0169]],"c":"a","w":1,"mk":2,"dash":true},{"t":"line","pts":[[0,0.4492],[1,0.6112],[2,0.8813],[3,0.9297]],"c":"b","w":2.5,"mk":3.5},{"t":"txt","x":0,"y":0.4032,"s":"apart","al":"left","bl":"middle","dx":8,"dy":12,"c":"g","b":true},{"t":"txt","x":0,"y":0.7866,"s":"agreement","al":"left","bl":"middle","dx":8,"dy":-12,"c":"d","b":true},{"t":"txt","x":0,"y":0.4492,"s":"reliability","al":"left","bl":"middle","dx":8,"dy":-12,"c":"b","b":true},{"t":"txt","x":3,"y":0.9449,"s":"better designs: the three rules meet","n":"better: rules meet","al":"right","bl":"bottom","dy":-8,"c":"ink"},{"t":"txt","x":0,"y":0.0838,"s":"worse designs, all three rules (red, dashed)","n":"worse, dashed","al":"left","bl":"bottom","dx":8,"dy":-10,"c":"a"}],"X":{"lo":0.0,"hi":3.0,"ticks":[[0,"meeting alone"],[1,"+ debate"],[2,"+ reader"],[3,"+ verified critic"]],"title":"instruments heard before the vote, added one at a time","ntitle":"instruments added"},"Y":{"lo":0.0,"hi":1.0,"ticks":[[0.0,"0%"],[0.25,"25%"],[0.5,"50%"],[0.75,"75%"],[1.0,"100%"]],"title":"designs adopted","ntitle":"adopted"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="instruments-stack") }}One feature of the region looks like a contradiction. A debate right 75% of the time lowered the running review's accuracy when heard first alone, yet every widest gap includes it heard first. Members add independent inputs' log-odds, so the debate's 1.10, the verified critic's flag or silence and the reader's report together carry far more than any one of them. Their combined verdict beats the panel's majority, and the band of Proposition 7 applies to the whole set of instruments heard first.

{{ layer(n=2, type="Fit", id="stacking-has-a-price") }}Stacking has a cost the region does not show. The inputs add only if they err independently. A debate between two copies of the model that also wrote the critic's flags and the reader's report is one source counted three times. Members who add its log-odds three times are more certain than its record earns, and Step 2 measured the cost.

{{ layer(n=3, type="Estimate", id="region-robust") }}The region's main feature survives each constant changed alone. With the model's report of the decisive fact right 75% of the time, down from 95%, the widest gap still combines the verified critic and the debate heard first, at 94% against 7%. A debate right 90% of the time takes the widest gap to 96% against 2%, and verifying away only half the critic's false flags leaves it at 94% against 3%. A verified critic heard first is in the widest gap in every case tried.

{{ layer(n=2, type="Fit", id="region-not-a-license") }}The region is no license to hand the review to machines. Each instrument in the widest gap has a person in it: people verify the critic's flags, measure the debate before it speaks first, and hold whole the design the reading reports on. Without them the same instruments are a contrarian critic, an unmeasured debate and a model reading from the end of its context.

{{ layer(n=3, type="Estimate", id="instrument-checks") }}The published studies also check the instruments' direction, if not their sizes. Khan and coauthors' judges did better with more persuasive debaters, and in the model a more accurate debate heard first widens the gap, from 0.49 at 75% to 0.79 at 90%. Their consultants hurt more as they grew more persuasive, and in the model a single advocate's lead moves the review away from the truth. McAleese and coauthors' people with a critic invented fewer bugs, and in the model verification lifts the better design from 68% to 94% while the worse stays at 14%. None of the studies ran a design review, so these checks of direction are a Fit.

## Scaling the Instruments

{{ layer(n=2, type="Fit", id="scaling-reading") }}Each instrument scales differently as a review grows. Reading scales by parts. A design twice as long, read whole, fills twice the share of the window and sinks deeper into the middle dip. Read in parts, it keeps each part's fill fixed and costs only the overlap, a quarter more reading at the overlap modeled here. The cost that does not scale is the relational question, which no arrangement of calls answers well and which grows with the number of interacting parts of the design.

{{ layer(n=2, type="Fit", id="scaling-critics") }}Critics scale against the people who verify them. A critic's false flags grow with the size of the design, and each flag costs a person time to check. A review that adds critics without adding checking time drifts toward the unverified critic of the model, whose flags the review reads as evidence whether or not they are true. The quantity to protect is the verified share, whatever the number of critics.

{{ layer(n=1, type="Bound", id="monoculture") }}Instruments also scale across reviews, and there they correlate. Kleinberg and Raghavan showed that when many decision makers adopt the same algorithm, collective decisions can get worse, even when the algorithm is more accurate for each decision maker alone, because their errors now coincide{{ cite(ref="19", title="Kleinberg, J. and Raghavan, M. (2021). Algorithmic Monoculture and Social Welfare, PNAS 118(22)") }}.

{{ layer(n=2, type="Fit", id="monoculture-in-reviews") }}For reviews this is the first stage of the series at the scale of an organization. A single critic or debate deployed across every team's reviews is a shared component of judgment, like the shared incidents behind the correlation in [Correct, and Rejected](@/blog/2026-11-14/index.md). Heard first everywhere, it captures every panel the same way, and the organization's decisions err together where it errs. Corollary 3 makes that concrete: the reviews' procedures no longer differ in outcome, so their errors are the instrument's errors. Keeping instruments measured per domain, and keeping the people who verify them independent, is how an organization keeps its reviews from becoming one review.

## Reading Your Own Instruments

{{ layer(n=2, type="Fit", id="read-the-gates") }}The checks follow the steps of the Residual Protocol. Before any of them, ask whether any change could pass every approver. If none could, stop here and work on the gates.

{{ layer(n=2, type="Fit", id="read-the-debate") }}First, measure the debate and your panel's blind majority on past questions whose answers are known, and measure how often your reviewers err together. With those numbers, pool the debate with the recorded answers. Without them, only a debate that beats the majority earns the first word.

{{ layer(n=2, type="Fit", id="read-the-mediator") }}Then check the mediator, the other tool that decides who hears what first. Ask whether it carries conclusions from one group to the next, or collects every judgment before anyone hears another. If it carries conclusions, look at who speaks first and whether that group holds the most evidence. If it pools, ask how it weighs each group, and whether the weights come from a record of being right.

{{ layer(n=2, type="Fit", id="read-the-sources") }}Then list the instruments' sources before counting them. Run each on the same past questions with known answers and measure how often they are wrong together, as [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) measured panels. Instruments whose errors move together are one instrument with several voices, whatever their prompts say.

{{ layer(n=2, type="Fit", id="read-the-budget") }}Then count your energy. For one past review, list each piece and the people who held an opinion on it, and count the pairs that had to be reconciled: that count is the meeting's bill. The protocol's bill counts only the opinions that departed from the machines' consensus on the same pieces. If the first is many times the second and your reviews keep moving to next quarter, the review is short of energy, which no extra evidence supplies. Spend the difference on checking the critic's flags and settling the departures that could change the decision.

{{ layer(n=2, type="Fit", id="read-the-routing") }}Then check the routing. For a past decision whose outcome is known, list the facts that turned out to matter and who held each one. Ask whether those people were asked, and whether anyone was asked who held none of them. Then ask your machines for their list of unsettled questions on that design, and see whether the facts that mattered were on it.

{{ layer(n=2, type="Fit", id="read-the-critic") }}Then measure the critic on both numbers: how many real problems it raised, and how many it invented. Then measure what share of its inventions your people catch before the review hears them. That share, more than the critic's catch rate, decides whether the critic widens the review's gap or only moves it along its curve.

{{ layer(n=2, type="Fit", id="read-the-reader") }}Last, test the reader. Take a few of your design documents, plant one checkable fact at the start, the middle and the end, and ask the model about each, whole and in parts. Do the same with a pair of facts that only matter together. If the middle fact goes missing in whole readings, read in parts. If the paired facts go missing in parts, keep those questions for the people who hold the whole design.

## Where This Sits Among Known Results

{{ layer(n=1, type="Bound", id="known-pieces") }}Each input is known. Position effects in long contexts and the shrinking effective window come from long-context evaluation. AI mediation and multiagent debate come from work that optimizes for agreement among people or models. Debate as oversight, and its measurement against consultancy, come from AI safety research. Critic models and sycophancy tuning come from alignment work, hidden profiles and social influence from group psychology, weighting by record from forecasting, and monoculture from economics. The cascade rule, the hand-off, the gates and the law of triviality come from [Correct, and Rejected](@/blog/2026-11-14/index.md) and [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md). Complementarity between people and machines, the ironies of automation and the moral crumple zone come from human-factors research and the study of automated systems.

{{ layer(n=2, type="Fit", id="what-the-literatures-miss") }}Each literature studies one instrument against one baseline. The long-context work measures recall, the mediation and debate work measures agreement or a judge's accuracy, and the critic work counts bugs caught and invented, and none of them follows its measure to the designs a review adopts. None puts its instrument into a review with correlated members, ordered votes, hand-offs and gates, or compares the instruments with each other.

{{ layer(n=2, type="Fit", id="what-is-new") }}This post adds five things. It reads each tool as an input to one review model, so the tools can be compared on the same two numbers, and calibrates the reader against measured curves. It finds that people and models need opposite partitions of one design, which reverses the instruction to hand the model everything. Proposition 7 states when a shared input captures a panel and when that capture costs accuracy, which turns the debate and consultancy measurements into a rule a review can apply. Corollary 3, with the region behind it, says that once accurate instruments are heard first the meeting's procedure stops deciding. And the post assembles the results into the Residual Protocol, a framework a team can run inside the review it already holds. Most work on human oversight of AI schedules attention case by case. The protocol decides what a group spends it on, and in what order relative to the machine. The order dependence of agreement mediation, the value of verifying a critic, routing and probing are estimates in this series' model.

## Falsification Criteria

Each criterion names an observation that would refute this post, with the prediction the model makes for it.

**F14 (a debate heard first captures the panel).**
- *Condition:* panels that hear a two-sided debate between models before voting, and panels that hear it after, on questions with known answers, with the debate's accuracy measured.
- *Prediction:* when the debate is more accurate than one member, members who hear it first vote with its verdict and the panel's accuracy moves to the debate's. Hearing it first lowers accuracy whenever the debate is less accurate than the panel's majority. Heard after the vote and pooled by the tally's measured likelihood, the debate does at least as well as both the room alone and the debate heard first, and better unless one of them decides alone.
- *Refuted if:* members who heard a more accurate debate first keep voting independently of its verdict, hearing first a debate less accurate than the panel's majority leaves the panel's accuracy unchanged, or the pooled verdict does no better than the better of the room and the debate.
- *Ground truth and null:* the known answers. The null is member votes uncorrelated with the debate's verdict and, for pooling, accuracy no higher than the better of the room and the debate alone.

**F15 (a persuasive single advocate captures the review).**
- *Condition:* reviews in which one model argues for the design whatever its merit, at controlled persuasiveness, against reviews that hear a two-sided debate.
- *Prediction:* the adoption of worse designs rises with the single advocate's persuasiveness until the review adopts both kinds of design alike, and does not rise under a two-sided debate.
- *Refuted if:* worse designs are adopted no more often as the single advocate grows more persuasive.
- *Ground truth and null:* merit judged after the decision. The null is adoption that does not depend on the advocate.

**F16 (agreement mediation depends on who speaks first).**
- *Condition:* reviews of designs whose merit is later known, held by groups with unequal evidence, mediated by carrying conclusions from group to group, or by pooling blind judgments weighted by each group's record.
- *Prediction:* under carried conclusions the adoption of worse designs rises when the best-informed group speaks last. Under weighted pooling it does not depend on the order.
- *Refuted if:* the order makes no difference to carried conclusions, or weighted pooling adopts worse designs more often than carried conclusions in every order.
- *Ground truth and null:* merit judged after the decision from outcomes. The null is outcomes that do not depend on the order of speaking.

**F17 (roles of one model are one instrument).**
- *Condition:* instruments built from one model with different system prompts (reviewer, advocate, critic), and instruments from different providers, run on questions or past decisions with known answers.
- *Prediction:* roles of one model err together far more than chance, adding roles lowers the combined verdict's error only to a floor well above zero, and instruments from different providers decorrelate less than their separate origins suggest. Heard first, such a stack raises adoption of worse designs above what independent instruments give.
- *Refuted if:* the combined error of a growing number of roles of one model keeps falling toward zero, or roles of one model err no more together than instruments checked against a ground-truth channel.
- *Ground truth and null:* the known answers. The null is independent errors across roles.

**F18 (a critic helps only through its verification).**
- *Condition:* reviews that hear a critic model's flags before voting, with a measured share of its false flags checked and removed by people, on designs whose merit is later known.
- *Prediction:* an unverified critic barely changes the gap between adopting better and worse designs. As the verified share grows, adoption of better designs rises while adoption of worse designs stays put. The widest gaps among combinations of instruments include a verified critic heard first.
- *Refuted if:* verifying the critic's flags leaves the gap unchanged, or combinations without a verified critic match the widest gaps.
- *Ground truth and null:* merit judged after the decision. The null is a gap that does not depend on verification.

**F19 (a long document loses its middle).**
- *Condition:* a model reviewing design documents into which one decisive fact is planted at controlled positions, either at one place or split between two places that must be read together, at several fills of its effective window, read whole and in parts.
- *Prediction:* read whole, the model uses a local fact least often in the middle and less often the fuller the window. Reading in parts raises its use of local facts and lowers its use of the paired ones.
- *Refuted if:* reading in parts fails to raise the use of local facts near a full window, or fails to lower the use of paired facts at eight parts.
- *Ground truth and null:* the planted facts and their positions. The null is use that does not depend on position or on parts.

**F20 (the residual surfaces unwritten facts).**
- *Condition:* comparable designs reviewed two ways: people reading the whole design after hearing model summaries and critics first, against the Residual Protocol, with the machines' list extended by holders, each question answered alone by its routed holders, and the meeting confined to departures.
- *Prediction:* the protocol surfaces more facts that only one reviewer held, adopts worse designs less often, detects no fewer defects that span distant parts of the design, and spends less owner-time, the more so the more pieces the design is reviewed in.
- *Refuted if:* the protocol adopts worse designs as often or more, surfaces no more single-holder facts, misses more defects that span distant parts of the design, or spends as much owner-time as the review it replaces.
- *Ground truth and null:* incidents, rollbacks and defects traced to the reviewed designs over the following quarters. The null is no difference between the two ways.

**F21 (probes sharpen without aligning).**
- *Condition:* holders answering the same residual questions three ways: alone with no machine evidence, with one shared machine summary, and with probes of their own (a query, test or trace different for each holder), on questions whose answers are later known.
- *Prediction:* both the summary and the probes raise each holder's accuracy. The summary raises the correlation of holders' errors and the probes do not, so at equal accuracy the probes widen the gap between adopting better and worse designs more than the summary.
- *Refuted if:* the probes raise the correlation of errors as much as the shared summary, or raise accuracy no more than answering alone.
- *Ground truth and null:* the known answers. The null is equal accuracy and equal error correlation under all three conditions.

**F22 (holders find what the list misses).**
- *Condition:* decisions run under the Residual Protocol with holders allowed to add questions, each question's origin recorded, and outcomes traced to the questions that decided them.
- *Prediction:* when the deciding question turned on a local fact, the machines' list contains it no more often than a question picked at random from the design, and questions holders added decide outcomes more often than their share of all questions.
- *Refuted if:* the machines' list contains the deciding local-fact question far more often than chance, or added questions decide outcomes no more often than listed ones.
- *Ground truth and null:* outcomes traced to the questions that decided them. The null is listing and adding equally likely to hold the deciding question.

## The Ledger of a Rejected Design

The series' ledger gains its instrument rows. Each names a tool, the law it meets, the lever and the bill.

**Combining, with a mediator**

*Belief:* a mediator that finds common ground ends the stall.

*Law:* carried conclusions are a cascade between groups, and the review inherits the order of the agenda. Blind judgments pooled by reliability do not depend on it.

*Lever:* collect judgments blind, pool them by each group's record, and spend the mediator's effort on sharpening disagreements.

*Bill:* with the best-informed group speaking last, carried conclusions adopt a worse design 27% of the time, against under 1% for weighted pooling.

**Dissent, with a debate or a critic**

*Belief:* a machine can supply the dissent people withhold.

*Law:* Proposition 7: a shared input that outweighs a member's judgment by more than the probing weight captures that member, and a captured panel gains only when the input is more accurate than the panel's majority.

*Lever:* record the answers first and pool the debate with them by the room's measured error and correlation, hearing it first only where that is impossible. Tune critics to stop agreeing and to point at evidence.

*Bill:* a persuasive single advocate captures the review, which then adopts better and worse designs alike, 97% of the time. An unverified critic moves the review along its curve, and a verified one widens the gap from 0.52 to 0.80.


**Reading, with a model**

*Belief:* a model with a long window reads the whole design.

*Law:* use of a fact falls in the middle of a long input, and near the window the beginning fades too. Reading in parts recovers local facts and loses facts that need two distant passages.

*Lever:* split the reading and keep the design whole: the model reads overlapping parts, and people hold the whole.

*Bill:* near a full window a whole reading uses a local fact 63% of the time and a pair of distant facts 40% of the time.

**The instruments together**

*Belief:* better meeting procedure is the lever.

*Law:* Corollary 3: once shared inputs heard first capture every member, neither the combining rule nor the order of speaking changes the verdict. Below capture, a blind vote ignores them and a sequence takes them as a head start.

*Lever:* measure every instrument that will be heard first, count instruments by source, with every role of one model counted once, and verify the critic's flags.

*Bill:* without instruments the pilot-team review adopts a better design 40% of the time. With the critic verified, the debate first and the reading in parts, 93% to 94%, against about 2% for a worse one when the instruments are independent, and about 4.5% when they are roles of one model at the measured correlation.


**Blind spots, with a machine's list**

*Belief:* the machines can tell people what to look at.

*Law:* a machine's doubt is blind to its own blind spot, so the flawed piece is listed no more often than a sound one.

*Lever:* let every holder add a question the list missed, and route it like any other.

*Bill:* listing half the pieces at random leaves a worse design adopted 54% of the time. With holders adding three in four missed flaws and no list, 33%. Listing everything, 10% at twice the settlements.

## The Review, Run With Instruments

The design review of [Correct, and Rejected](@/blog/2026-11-14/index.md) took ninety minutes and ended with a decision to revisit next quarter. [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) replaced its reviewers with agents and got the same result for different reasons. Run it a third time, under the Residual Protocol.

The owner set the budget first: about a day of owner-time across the whole decision, and one meeting only if the departures needed it. The machines then checked the gates. The incumbent still sat inside the priorities of the architecture board, the engineering manager, security and product, so no evidence would have moved it. One gate's priorities were rewritten after the outage, and only then did an amended version exist that every approver preferred, at a stated price to the design.

The machines read the design in overlapping parts and checked what they could against the running system. They listed five questions they could not settle. The failover rule buried on page thirty was among them. Under the stated shape, a whole reading near the edge of the window would have missed it more than one time in three. The list did not include how that rule meets the retry limit forty pages later. The two engineers who remember the outage added that question themselves.

Each question went to the two or three people who held its fact. Each of them answered alone, with a probe of their own. The on-call engineer ran a log query, the platform team a failover test, and the engineers who added the retry question read the incident trace, all before anyone saw the machines' answers.

## What This Post Did Not Claim

**Reversal condition.** The advice of this post is to read designs in parts with models, pool blind judgments by reliability, and pool a debate with the recorded answers, hearing it first only when pooling is not possible and it beats the panel's majority. It reverses for a model whose recall does not depend on position, and for groups whose evidence is equal, where weighting changes nothing.

### What Is Not Claimed

The positional recall of Definition 7 is a shape chosen to follow published measurements, and the calibration fits it to six models of 2023 on multi-document question answering. No model was run on design documents. Calls over overlapping parts are treated as independent. A model that misses a link in one part likely misses it in the next, so the gain from parts is an upper bound. The parts' reports are also merged without loss, where a real synthesis of eight reports is one more hand-off. The critic's rates and the region's report and debate accuracies are illustrative and changed one at a time. The shared-source correlations are chosen to match measured judge correlations. None was measured on reviews.

The mediation and debate results are estimates in the series' review model. The agreement mediator is read as carried conclusions, which is how such a tool combines groups when it builds a statement group by group. A real mediator may weigh groups in other ways, and then it sits between the two rules modeled here. Proposition 7 assumes members who treat every input as independent evidence. Members who discount a shared input are captured only by a more accurate one. The form of the band stays and its edges move.

The Residual Protocol is a framework assembled from these results, and nobody has tested it whole. Routing assumes the holders of each fact are known, and holders chosen at random fare far worse, as Step 3 shows. The integrator who answers the relational questions is not modeled, and the machines' list is modeled as blind to the flaw, the hardest case. The probe step assumes, without deriving it, that evidence separate for each holder can raise accuracy without raising correlation. The amendment assumes stated priorities and distances in a plane. F20 to F22 state what a field trial would have to show.

Three open questions are named on purpose. How a mediator would learn each group's precision without a record of outcomes is not modeled. How much an AI mediator actually shortens the time to settle a disagreement has not been measured, so the window results show what a given speed-up would buy, and what a real tool delivers is unknown. And whether models reading in parts with a shared index recover relational facts is not modeled. The post treats each part as read alone.

Every simulated share in this post comes from 4,000 independent draws or more, most from 20,000. Its standard error is therefore under 0.8 points, and under 0.4 for most. The exact computations carry no sampling error.

### Where Each Claim Holds

The claims of this post leave their conditions in eight recurring ways, and each is listed in full in the drawer below with its assumption and failure mode.

**Models without a position effect.** A model whose recall is flat across its context gains nothing from reading in parts, and still loses relational facts to them.

**Groups with equal evidence.** When every group holds the same share of the evidence, weighted and equal pooling agree, and the order of the agenda moves carried conclusions less.

**Members who discount shared inputs.** Reviewers who know a debate is one source among many need a more accurate debate before they follow it, which moves the edges of the capture band.

**Critics nobody checks.** A critic whose flags reach the review unverified moves it along its curve, raising rejections of better designs as fast as of worse ones. The critic's value in this post assumes people verify its flags.

**Critics that cite evidence.** A critic whose objections each point at a checkable fact is scored objection by objection, and stops being a single advocate for rejection.

**Holders nobody can name.** Routing assumes the holders of each fact can be named. Where they cannot, the protocol routes at random and adopts worse designs far more often.

**Shared evidence.** Probes that all lean on one source raise correlation along with accuracy, and return less than the same accuracy earned independently.

**Closed gates.** While the status quo sits inside the gates' hull, every instrument in this post is worth nothing, as Proposition 3 says.

<details>
<summary>Every claim, with its assumption and failure mode, in the order the post derives them</summary>

**Claim.** Read whole near a full window, a model uses a local fact far less often than in parts, and in parts it loses facts that need two distant passages.
- *Assumption:* Definition 7's shape, with each part read in a separate call.
- *Failure mode:* models with flat recall, or parts read with a shared index of the whole.

**Claim.** People and models need opposite partitions of one design.
- *Assumption:* the law of triviality of [Correct, and Rejected](@/blog/2026-11-14/index.md) and the reading results here.
- *Failure mode:* reviewers who keep their opinions on simple pieces to themselves, or models with flat recall.

**Claim.** An agreement mediator rescues stalled reviews and adopts worse designs more often, by an amount that depends on which group speaks first.
- *Assumption:* the mediator modeled as carried conclusions of one or two signals.
- *Failure mode:* mediators that weigh groups by their evidence.

**Claim.** Blind judgments pooled by reliability keep worse designs rare in every order, and with concentrated evidence adopt better designs more often than deciding apart.
- *Assumption:* weights equal to the log-odds of each group's precision.
- *Failure mode:* weights learned with error, or evidence spread evenly.

**Claim.** Faster settling keeps more groups inside the decision window, and does not rescue a design split into simple pieces.
- *Assumption:* the window and triviality models of [Correct, and Rejected](@/blog/2026-11-14/index.md), with the settling time halved or quartered.
- *Failure mode:* mediation that also reduces the number of opinion holders.

**Claim.** A critic widens the gap only through the share of its false flags people verify away. A contrarian critic captures the review toward rejection.
- *Assumption:* the critic's illustrative catch and false-flag rates, and members who weigh flags by their record.
- *Failure mode:* reviewers who discount flags they have not checked, or critics whose false flags are rare to begin with.

**Claim.** A shared input that outweighs a member's judgment by more than the probing weight captures that member, and a captured panel loses accuracy when the input is less accurate than the panel's majority (Proposition 7).
- *Assumption:* members who treat inputs as independent evidence, by the rule of Definition 1 of [Correct, and Rejected](@/blog/2026-11-14/index.md).
- *Failure mode:* members who discount shared inputs.

**Claim.** Fitted to six measured models, reading in parts raises the use of a local fact for every model, and no arrangement uses a relational fact reliably.
- *Assumption:* use as the share of the oracle's gain over the no-document baseline, and Definition 7 with free end weights, extrapolated to shorter inputs.
- *Failure mode:* models whose dip does not shrink with shorter inputs, or newer models whose curve is flat.

**Claim.** Once shared inputs heard first capture every member, neither the combining rule nor the order of speaking changes the verdict, and below capture both decide how much the inputs weigh (Corollary 3). The widest gaps in the region combine a verified critic and a debate heard first.
- *Assumption:* Proposition 7's members, and the region's illustrative instrument accuracies.
- *Failure mode:* members who discount shared inputs, or instruments less accurate than the panel's majority.

**Claim.** Roles of one model err together, so a stack of them heard first errs at the floor of their shared source however many there are (Corollary 2), and raises adoption of worse designs.
- *Assumption:* Definition 6's latent correlations, set to match measured judge correlations, with instruments weighed as if independent.
- *Failure mode:* roles that reach different evidence, such as debaters who run tests, which makes them separate sources.

**Claim.** A persuasive single advocate captures the review. A debate heard after the vote moves it little when the votes are counted as independent, and pooled by the tally's exact likelihood it does at least as well as both the room and the debate heard first.
- *Assumption:* the advocate as a public lead toward the design, the debate independent of the room and, for the pool, the room's error and correlation known.
- *Failure mode:* a room whose error and correlation cannot be measured, where the fallback of Proposition 7 applies.

**Claim.** Routed to the holders of each fact, the protocol adopts worse designs about as rarely as the unrouted protocol at a fraction of its settlements. Routed at random, it adopts worse designs far more often.
- *Assumption:* holders of the fact catch the flaw 0.9 of the time, others at the informed share of [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md), and the constants of [Correct, and Rejected](@/blog/2026-11-14/index.md), [Smarter Agents, Fewer Opinions](@/blog/2026-11-21/index.md) and this post.
- *Failure mode:* holders who cannot be named, or a fact held by nobody asked.

**Claim.** A machine blind to a fact lists the piece that hides it no more often than a sound one, so the questions holders add decide how often a blind spot reaches the decision.
- *Assumption:* listing independent of the flaw, and questions added only by holders of the fact.
- *Failure mode:* machines whose doubt does track their blind spots, or holders who add questions at random.

**Claim.** When no design passes every approver as it stands, the nearest version that does usually exists and keeps part of the design's advance, less as approvers are added.
- *Assumption:* stated priorities as ideal points in a plane, with Euclidean preferences, and late approvers placed as in [Correct, and Rejected](@/blog/2026-11-14/index.md).
- *Failure mode:* approvers whose priorities are unstated, or not expressible as distances.

</details>

### What Is Left Open

This post gave the instruments their jobs and settled the departures against the design. The decision still has to be carried to the approvers and owned, and every one of those steps spends the scarce input the series has counted since [Correct, and Rejected](@/blog/2026-11-14/index.md): people's attention. How much of it a review can afford, and what it buys, is a question this post does not answer.

{% cognitive_map(root="The Machine Speaks Last") %}
{
"groups": [
  {"theme": "Budget and Exhaust", "c": "mint", "points": [
    [1, "Combining Runs Out", "With all six levers of <a href=\"/blog/adoption-mechanics-part1-correct-and-rejected/\">Correct, and Rejected</a> a better design is adopted 71% of the time and a worse one 7%. Fully independent errors move that only to 73% and 4%, so the gains left must come from sharper judgments."],
    [2, "From Author to Residual Owner", "Reviewers are moving from producing work to checking a machine's, the role the ironies of automation warn about. The third rung holds what no text holds and answers for exactly that."],
    [3, "The Residual Protocol", "Definition 5: budget, exhaust, route, probe, diff, carry, own. Machines carry what can be written, and a fixed human budget goes to the questions they cannot settle, routed to the people who hold them."],
    [4, "A Price List for the Gates", "With four approvers added late a design passes as it stands 10% of the time. The nearest version every approver prefers exists 86% of the time and keeps a median 39% of the design's advance."],
    [5, "One Model Is One Voice", "Roles of one model err together: at the measured correlation nine prompts are wrong 20% of the time and forty-one also 20%, against a floor of 19% (Corollary 2). Count instruments by source, and add evidence only through a channel the model lacks."],
    [6, "Split the Reading, Not the Design", "Fitted to six models measured in 2023, a whole reading uses a local fact 6% to 44% of the time and four parts 46% to 76%. No arrangement uses a fact that needs two distant passages more than about a fifth of the time."]
  ]},
  {"theme": "Route and Probe", "c": "sky", "points": [
    [7, "Route to the Holders", "In four pieces, two holders of each piece's fact adopt a better design 93% of the time and a worse one 10% for 0.8 settlements on a sound design. Two holders chosen at random let a worse design through 34% of the time."],
    [8, "Blind Spots Do Not List Themselves", "A machine blind to the flaw lists its piece no more often than a sound one: listing half the pieces leaves a worse design adopted 54% of the time, and holders adding what the list missed carry the review."],
    [9, "The Captured Panel", "Proposition 7: a shared input heard first captures every member whose judgment it outweighs by more than the probing weight, and a captured panel loses accuracy when the input falls short of the panel's majority. In the running case any debate between 70% and about 82% accurate does both. Heard after the vote and pooled by the tally's exact likelihood, the same debate helps unless the room or the debate is strong enough to decide alone, which here leaves it helping at any accuracy between about 56% and 99%. A debate right 90% of the time makes the verdict right 92.1% of the time."],
    [10, "Agreement Inherits the Agenda", "A mediator that carries each group's conclusion to the next rescues stalled reviews, and with the best-informed group speaking last adopts a worse design 27% of the time, against 1% for groups deciding apart."],
    [11, "Pool Blind, Weigh by Record", "Blind judgments pooled by each group's precision keep worse designs near 1% to 2% in every order, and with concentrated evidence adopt better designs 63% to 67% of the time against 34% to 37% for groups deciding apart."],
    [12, "Capture Removes the Agenda", "Corollary 3: once shared inputs heard first capture every member, neither the combining rule nor the order of speaking changes the verdict, so the instruments' accuracy becomes the review's. Below capture, the rule and the order decide again."],
    [13, "Sharper, Not More Alike", "Raising each person's accuracy from 70% to 80% moves adoption to 86% and 2%. A shared briefing that also raises correlation to 0.5 keeps about a third of that gain, so each holder gets evidence of their own."],
    [14, "Verification Is the Value", "An unverified critic barely moves the review. With nine in ten of its false flags checked away, adoption of a better design rises from 68% to 94% while a worse one stays at 14%."]
  ]},
  {"theme": "Across Reviews", "c": "rose", "points": [
    [15, "One Instrument, Every Review", "The same critic or debate deployed across every review becomes a shared component of judgment, so the organization's decisions err together where it errs."]
  ]}
]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**Budget and Exhaust**

1. With all six levers of [Correct, and Rejected](@/blog/2026-11-14/index.md) a better design is adopted 71% of the time and a worse one 7%. Fully independent errors move that only to 73% and 4%, so the gains left must come from sharper judgments.
2. Reviewers are moving from producing work to checking a machine's, the role the ironies of automation warn about. The third rung holds what no text holds and answers for exactly that.
3. Definition 5: budget, exhaust, route, probe, diff, carry, own. Machines carry what can be written, and a fixed human budget goes to the questions they cannot settle, routed to the people who hold them.
4. With four approvers added late a design passes as it stands 10% of the time. The nearest version every approver prefers exists 86% of the time and keeps a median 39% of the design's advance.
5. Roles of one model err together: at the measured correlation nine prompts are wrong 20% of the time and forty-one also 20%, against a floor of 19% (Corollary 2). Count instruments by source, and add evidence only through a channel the model lacks.
6. Fitted to six models measured in 2023, a whole reading uses a local fact 6% to 44% of the time and four parts 46% to 76%. No arrangement uses a fact that needs two distant passages more than about a fifth of the time.

**Route and Probe**

7. In four pieces, two holders of each piece's fact adopt a better design 93% of the time and a worse one 10% for 0.8 settlements on a sound design. Two holders chosen at random let a worse design through 34% of the time.
8. A machine blind to the flaw lists its piece no more often than a sound one: listing half the pieces leaves a worse design adopted 54% of the time, and holders adding what the list missed carry the review.
9. Proposition 7: a shared input heard first captures every member whose judgment it outweighs by more than the probing weight, and a captured panel loses accuracy when the input falls short of the panel's majority. In the running case any debate between 70% and about 82% accurate does both. Heard after the vote and pooled by the tally's exact likelihood, the same debate helps unless the room or the debate is strong enough to decide alone, which here leaves it helping at any accuracy between about 56% and 99%. A debate right 90% of the time makes the verdict right 92.1% of the time.
10. A mediator that carries each group's conclusion to the next rescues stalled reviews, and with the best-informed group speaking last adopts a worse design 27% of the time, against 1% for groups deciding apart.
11. Blind judgments pooled by each group's precision keep worse designs near 1% to 2% in every order, and with concentrated evidence adopt better designs 63% to 67% of the time against 34% to 37% for groups deciding apart.
12. Corollary 3: once shared inputs heard first capture every member, neither the combining rule nor the order of speaking changes the verdict, so the instruments' accuracy becomes the review's. Below capture, the rule and the order decide again.
13. Raising each person's accuracy from 70% to 80% moves adoption to 86% and 2%. A shared briefing that also raises correlation to 0.5 keeps about a third of that gain, so each holder gets evidence of their own.
14. An unverified critic barely moves the review. With nine in ten of its false flags checked away, adoption of a better design rises from 68% to 94% while a worse one stays at 14%.

**Across Reviews**

15. The same critic or debate deployed across every review becomes a shared component of judgment, so the organization's decisions err together where it errs.

</details>

Take one past decision whose outcome you know. Ask your machines for the questions they could not settle on it, and check whether the fact that decided the outcome was on the list. Then list who held that fact and whether they were asked. Plant one checkable fact at the start, the middle and the end of three of your own design documents, and ask your model about each, whole and in four parts. Run your reviewer, critic and debater prompts on twenty past decisions and see how often they are wrong together. The first check tells you whether your machines can find your residual, the second whether you route it to the right people, the third how to feed the model, and the fourth how many instruments you actually have.

A machine heard first gets the only word. Let it speak last, after the room has answered and weighed by its record, and leave the decision with the people who hold the whole design.

---

<sup>[1]</sup> Kohli, G. (2026). *Nine Judges, Two Effective Votes: Correlated Errors Undermine LLM Evaluation Panels.* arXiv:2605.29800.

<sup>[2]</sup> Hemmer, P., Schemmer, M., Kühl, N., Vössing, M. and Satzger, G. (2024). *Complementarity in Human-AI Collaboration: Concept, Sources, and Evidence.* arXiv:2404.00029.

<sup>[3]</sup> Simkute, A., Tankelevitch, L., Kewenig, V., Scott, A.E., Sellen, A. and Rintel, S. (2024). *Ironies of Generative AI: Understanding and Mitigating Productivity Loss in Human-AI Interaction.* International Journal of Human-Computer Interaction. arXiv:2402.11364.

<sup>[4]</sup> Elish, M.C. (2019). *Moral Crumple Zones: Cautionary Tales in Human-Robot Interaction.* Engaging Science, Technology, and Society 5, 40-60.

<sup>[5]</sup> Panickssery, A., Bowman, S.R. and Feng, S. (2024). *LLM Evaluators Recognize and Favor Their Own Generations.* Advances in Neural Information Processing Systems 37 (NeurIPS 2024).

<sup>[6]</sup> Liu, N.F., Lin, K., Hewitt, J., Paranjape, A., Bevilacqua, M., Petroni, F. and Liang, P. (2024). *Lost in the Middle: How Language Models Use Long Contexts.* Transactions of the Association for Computational Linguistics 12, 157-173.

<sup>[7]</sup> Veseli, B., Chibane, J., Toneva, M. and Koller, A. (2025). *Positional Biases Shift as Inputs Approach Context Window Limits.* Conference on Language Modeling (COLM 2025). arXiv:2508.07479.

<sup>[8]</sup> Modarressi, A., Deilamsalehy, H., Dernoncourt, F., Bui, T., Rossi, R.A., Yoon, S. and Schütze, H. (2025). *NoLiMa: Long-Context Evaluation Beyond Literal Matching.* Proceedings of the 42nd International Conference on Machine Learning (ICML 2025), PMLR 267. arXiv:2502.05167.

<sup>[9]</sup> Khan, A. and coauthors (2024). *Debating with More Persuasive LLMs Leads to More Truthful Answers.* Proceedings of the 41st International Conference on Machine Learning, PMLR 235, 23662-23733.

<sup>[10]</sup> Tessler, M.H. and coauthors (2024). *AI Can Help Humans Find Common Ground in Democratic Deliberation.* Science 386(6719), eadq2852.

<sup>[11]</sup> Multi-agent debate: Choi, H.K., Zhu, X. and Li, S. (2025). *Debate or Vote: Which Yields Better Decisions in Multi-Agent Large Language Models?* Advances in Neural Information Processing Systems (NeurIPS 2025). arXiv:2508.17536. And Wynn, A., Satija, H. and Hadfield, G. (2025). *Talk Isn't Always Cheap: Understanding Failure Modes in Multi-Agent Debate.* ICML 2025 Workshop on Multi-Agent Systems. arXiv:2509.05396.

<sup>[12]</sup> Fogliato, R. and coauthors (2022). *Who Goes First? Influences of Human-AI Workflow on Decision Making in Clinical Imaging.* Proceedings of the 2022 ACM Conference on Fairness, Accountability, and Transparency (FAccT 2022). arXiv:2205.09696.

<sup>[13]</sup> Parisi, A., Thain, N., Hallak, A., Tsai, V. and Qian, C. (2026). *Real-Time Group Dynamics with LLM Facilitation: Evidence from a Charity Allocation Task.* ACM Conference on Fairness, Accountability, and Transparency (FAccT 2026). doi:10.1145/3805689.3812253.

<sup>[14]</sup> Lu, L., Yuan, Y.C. and McLeod, P.L. (2012). *Twenty-Five Years of Hidden Profiles in Group Decision Making: A Meta-Analysis.* Personality and Social Psychology Review 16(1), 54-75.

<sup>[15]</sup> Vaccaro, M., Almaatouq, A. and Malone, T. (2024). *When Combinations of Humans and AI Are Useful: A Systematic Review and Meta-Analysis.* Nature Human Behaviour 8, 2293-2303.

<sup>[16]</sup> Critics and dissent: McAleese, N. and coauthors (2024). *LLM Critics Help Catch LLM Bugs.* arXiv:2407.00215. And Nemeth, C., Brown, K. and Rogers, J. (2001). *Devil's Advocate versus Authentic Dissent: Stimulating Quantity and Quality.* European Journal of Social Psychology 31(6), 707-720.

<sup>[17]</sup> Wei, J., Huang, D., Lu, Y., Zhou, D. and Le, Q.V. (2023). *Simple Synthetic Data Reduces Sycophancy in Large Language Models.* arXiv:2308.03958.

<sup>[18]</sup> Hao, X. and six coauthors (2026). *Not All Flips Are Conformity: Decomposing Stance Convergence in Multi-Agent LLM Debate.* arXiv:2606.00820.

<sup>[19]</sup> Kleinberg, J. and Raghavan, M. (2021). *Algorithmic Monoculture and Social Welfare.* Proceedings of the National Academy of Sciences 118(22), e2018340118.
