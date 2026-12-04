+++
authors = ["Yuriy Polyulya"]
title = "The Second Pass Is the Last"
description = "Every mutating webhook is idempotent, as the documentation asks, and each is promised a second call if another edits the object after it. That second pass is also the last. This post works out which chains of correct webhooks it repairs and which it never can, why the outcome can hinge on how configurations are named, and how a second admission exposes the rest. Add more webhooks and the contract settles almost no orders, a count Euler worked out long before admission controllers."
date = 2026-11-29
updated = 2026-12-06
slug = "correct-in-isolation-part5-the-second-pass-is-the-last"
draft = false

[taxonomies]
tags = ["distributed-systems", "kubernetes", "control-theory", "formal-methods", "systems-thinking"]
series = ["correct-in-isolation"]

[extra]
update_note = "Census and scale data refreshed for the full series release"
toc = false
series_order = 5
series_title = "Correct in Isolation: Why Correct Parts Fail Together, and How to Find the Seams"
series_repo = "https://github.com/immediatus/experiments/tree/main/correct-in-isolation"
series_doi = "10.5281/zenodo.24808324"
repo = "https://github.com/immediatus/experiments/blob/main/correct-in-isolation/docs/part5-the-second-pass-is-the-last.md"
series_description = """<div class="series-lede">When every part meets its contract, the contract stops describing the system.</div>The most dangerous sentence in a design review is "every component is correct", because it is usually true. Every mechanism in a control plane passes its own tests, and its documentation warns about the pairings its authors thought of. This series is about the rest: the signal, the clock, the queue, the assumption and the order that correct parts share and nobody owns. Each part finds where the whole fails while every part keeps its word, and prices the patch the documentation offers. The last shows why a review of pairs finds the cause but not the blast radius, and what to test instead. Behind it is an open archived experiment: Kubernetes' documented rules simulated against exact math and formal models, measured on public cloud traces and the most starred Helm charts. Its admission failures are replayed, and sustained re-listing observed, on Kubernetes' own API server. Its models and simulations rerun byte for byte, and every part names the cluster observation that would prove it wrong."""
+++

Istio's sidecar injector is among the most widely installed mutating admission webhooks, and Istio documents its limit in the note on the setting that controls it. "Mutations that occur after the sidecar injector are not handled by default, as the Istio sidecar injector is only run once. For example, an OPA sidecar injected after the Istio sidecar will not have it's [sic] liveness/readiness probes rewritten." The same note names the remedy, a setting under which the injector is "run again if additional mutations occur", and Istio ships with that setting off{{ cite(ref="1", title="Istio Authors (2026) -- Istio sidecar injector defaults and Ambient mode overview") }}.

The injector rewrites the probes, the health checks, of the containers it finds so that they keep working behind its proxy. A second webhook adds a container of its own. When the second webhook's turn comes after the injector's, the new container is admitted with the probes it brought. Neither webhook has a bug: each did what it promised to the object it was given, and each would give the same answer twice. The outcome is decided by the order, which neither of them chose, and which on a running cluster is set by the names of their configurations.

For a reader new to Kubernetes, a few terms carry the post. Before the API server stores a new pod it passes the pod through admission: mutating admission webhooks, services that may edit the pod, and then validating ones that may only accept or reject it. Each webhook belongs to a configuration, a named object that also holds its match rules, the conditions under which it is called, such as a label on the pod or its namespace. A sidecar is a helper container added beside the application's own, and an injector is a webhook that adds one. A webhook opts in to a second call by setting its reinvocation policy to IfNeeded; the default, Never, calls it once. The API server also runs built-in mutating plugins of its own, ahead of every webhook.

Most webhooks are in that position by default. Of thirteen widely installed projects, ten leave their webhooks without the second call that would let them see what a later webhook added.

This post works through that second pass on the series' specimen, a set of admission webhooks that mutate one pod, using the admission rules as they are documented. The numbers come from a model that applies the documented rules to every order the webhooks could run in. The conditions the propositions state do not depend on the model.

The title is about the guarantee. The documentation promises at least one more call to a webhook that opts in, and says that further calls are not guaranteed. The current API server makes exactly that one call, so in practice the second pass is also the last one made.

Every webhook's guarantee holds in each order, and the composite is still decided by the order. As a cluster installs more mutating webhooks, the chains its objects pass through grow longer. The share of orders the contract's two passes bring to a fixed point, an object no webhook would change further, then falls faster than exponentially. An orchestrator outside the contract repeats a dry-run admission, a trial submission the server checks but does not store, until the object stops changing. It reaches the fixed point in every order the model runs, at about three times the webhook calls at seven webhooks. It stops, and must, where two webhooks have no fixed point in common.

<div class="recap-box">
<span class="recap-label">In brief</span>
<ul>
<li><strong>The belief.</strong> Every mutating webhook is idempotent, as documented, so admission produces the same object in any order.</li>
<li><strong>The mechanism.</strong> Webhooks run in an order nobody promises, and most run only once, 33 of 41 pod mutators in a census of published Helm charts; a webhook skipped on the first pass is never called.</li>
<li><strong>The size.</strong> The fewest webhooks that fail together: two when a webhook runs once; three for opted-in webhooks whose chain has two links out of order, though each pair of them converges.</li>
<li><strong>The law.</strong> A chain with {% katex() %}d{% end %} links out of order needs {% katex() %}d + 1{% end %} passes against the contract's two, and no number of passes repairs a webhook that is called only once another adds the label it selects on.</li>
<li><strong>The bill.</strong> Modelled, an image-digest pin and a signer behind a sidecar injector admit a stale signature in one order of six; a label webhook and the injector its label enables drop the sidecar in half the orders, those where the label comes too late.</li>
<li><strong>The gap.</strong> Two passes reach the common fixed point in 83% of orders at three webhooks and 2.4% at seven, though the average work needed grows slowly.</li>
<li><strong>The intervention.</strong> Repeating dry-run admission reaches the fixed point in every order, at 43.4 webhook calls against 14.0 at seven webhooks; two webhooks that keep overwriting each other defeat it.</li>
<li><strong>Where you stand.</strong> A second pass that reports no change certifies only links through values; a webhook skipped for want of a label leaves no trace, so read the match rules too.</li>
</ul>
</div>

<details>
<summary>Results from earlier series this part uses</summary>

- Definition 2 of [The Iteration Trap](@/blog/2026-07-29/index.md#def-2), MUS Oscillation, named for a minimal unsatisfiable set of constraints: sequential repair against a pair of constraints that genuinely conflict cannot converge.

</details>

<details>
<summary>Notation used in this part</summary>

Each part's symbols are its own: a letter that appears in another part, such as {% katex() %}\lambda{% end %} or {% katex() %}r{% end %}, means there only what that part's list says.

**A shared order**

- {% katex() %}x{% end %} and {% katex() %}w_i(x){% end %} - the object being admitted, and mutating webhook {% katex() %}i{% end %} as a function of it
- {% katex() %}n_c{% end %} and {% katex() %}d = n_c - 1{% end %} - the webhooks in an enabling chain, and its depth
- {% katex() %}P{% end %} - the passes an admission runs over its mutating webhooks, two under the reinvocation contract
- {% katex() %}A(n_c, j){% end %} - the Eulerian number: the orders of {% katex() %}n_c{% end %} items with exactly {% katex() %}j{% end %} descents, places where the next item is smaller
- {% katex() %}n{% end %} - the webhooks in a chain that ends in a built-in plugin, which makes {% katex() %}n + 1{% end %} members in all
- {% katex() %}\eta{% end %} - the position in a chain of the last member whose incoming link no extra pass repairs, either because it is called only once its enabler has acted or because it runs once, counting the first member as zero
- {% katex() %}r{% end %}, {% katex() %}\lambda{% end %} and {% katex() %}H{% end %} - the rate at which pods are replaced, the rate at which an image tag moves, and the horizon a probability is read over; here {% katex() %}r{% end %} is not the CPU request of earlier parts

**The tags**

- L1 · Bound, L2 · Fit, L3 · Estimate and L4 · Measured - the tag on each paragraph: a proof or a cited fact, a judgment or approximation the text argues for, a worked example computed from the model, and a number read from real data, such as a public trace, the census of published charts or a run of released Kubernetes binaries
- *The numbers in full* - a drawer after a result holds every figure behind it; the body is the authority, and In brief, the map, the ledger and the claim drawer summarize it

</details>

## Two Webhooks That Edit One Object

{{ layer(n=2, type="Fit", id="what-they-share") }}The earlier parts of this series followed a signal, a time scale, state and an assumption that two mechanisms share. Here the shared thing is an order. Mutating admission webhooks each receive a pod, change it, and hand it on, and the next webhook receives what the last one wrote. Each is written and tested against the pod a user submits. None of them is told what the others will do, or when.

<details>
<summary>Series terms used below: seam, binding, history statistic, specimen</summary>

A seam is something two correct mechanisms share and neither owns: a signal, a time scale, state, an assumption or an order. A seam binds when its failure condition first comes true in a running system. A seam's history statistic, after Definition 5 of [Two Setpoints for One Number](@/blog/2026-11-01/index.md#def-5), is the least summary of the past that, added to what a dashboard shows, predicts what the composite does next. Each part works one specimen, a small modeled cluster whose numbers the text carries throughout.

</details>

{{ layer(n=2, type="Fit", id="functions-in-sequence") }}A webhook is a function from an object to an object, and admission composes those functions in some order. Two functions composed in sequence are a different thing from two states merged. A merge sees both inputs at once and can be built so that the order of merging does not matter. A function in sequence sees only what came before it, and what comes after can undo it, extend it, or make it stale.

{{ layer(n=1, type="Bound", id="lineage") }}The corpus has treated the merge before. [Fleet Coherence Under Partition](@/blog/2026-02-05/index.md) built state merges whose order and repetition do not matter, which guarantees "that any merge order produces the same final state once all updates are exchanged". [Why Consistency Bugs Destroy Trust Faster Than Latency](@/blog/2025-12-20/index.md) showed what breaks that guarantee: an operation such as a reset "is non-monotonic and violates the semilattice requirement". [The Boolean Fallacy](@/blog/2026-07-22/index.md) showed a static case of correct parts composing wrong, in which sub-verdicts that are each correct combine into a verdict no evaluator would endorse. [The Iteration Trap](@/blog/2026-07-29/index.md) named the sequential case for two constraints that cannot both hold, MUS Oscillation, in which repair alternates forever.

{{ layer(n=2, type="Fit", id="what-is-added") }}This post takes those results as given and adds what admission changes. Its functions run in sequence with a bounded number of passes, set by a documented contract. Some of them are selected by the object they are about to change, so a function that would act may never be called. The questions are which compositions the bounded schedule repairs and which it cannot repair at any number of passes. A third is how an operator can tell from outside which one a given pod went through.

## The Belief: Idempotent Webhooks Make Admission Deterministic

{{ layer(n=1, type="Bound", id="the-belief") }}The belief is that each webhook is idempotent, so admission is deterministic. The documentation asks for the first half: "Mutating webhooks must be idempotent, able to successfully process an object they have already admitted and potentially modified"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. Each webhook's tests can check it. Run the webhook on a pod, run it again on the result, and compare.

{{ layer(n=1, type="Bound", id="the-set") }}The good-practices page asks for more, and says so in one line: "Ensure that the set of mutating webhooks is idempotent, not just the individual webhooks." It spells the stronger demand out: "After the mutation phase of admission control ends, every individual mutating webhook should be able to run on an object without making additional changes to the object"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. A webhook's own tests cannot check that demand, because it is a property of the object the others leave behind.

{{ layer(n=2, type="Fit", id="the-gap") }}The distance between those two sentences is the subject of this post. The first is a property of one webhook, and its owner can test it. The second is a property of the set, and nobody owns the set. The page states the requirement and gives practices that help. It does not say which sets of idempotent webhooks satisfy it.

## The Rules, as Documented

{{ layer(n=1, type="Bound", id="no-order") }}The first rule is that there is no order to rely on. "Mutating admission webhooks don't run in a consistent order. Various factors might change when a specific webhook is called. Don't rely on your webhook running at a specific point in the admission process"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. The same page repeats it under validation: "There is no stable order in which mutations are applied to objects."

{{ layer(n=1, type="Bound", id="reinvocation-contract") }}The second rule is the reinvocation policy, and the API reference states it most precisely. A webhook set to `IfNeeded` "will be called at least one additional time as part of the admission evaluation if the object being admitted is modified by other admission plugins after the initial webhook call". Nothing is promised beyond that one call: "If additional invocations result in further modifications to the object, webhooks are not guaranteed to be invoked again." The default, `Never`, calls a webhook once{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}.

{{ layer(n=1, type="Bound", id="two-wordings") }}The guarantee comes in two wordings. The API reference says "will be called at least one additional time"{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. The admission guide says "may be called again"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. This post states its results under the stronger of the two, two passes, and under the weaker, one. A result that fails with two passes fails a fortiori with one.

{{ layer(n=1, type="Bound", id="the-implementation") }}The API server's implementation matches the stronger wording and goes no further. Its reinvoker runs the mutating chain, and if any plugin asked for reinvocation it runs the chain once more and returns. The second run calls every built-in plugin again, together with the webhooks whose policy asks for it{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. On that second pass, a webhook is called only if it opted in and the object changed after its last call. A webhook author can rely only on the contract, and the implementation's two passes are the contract's minimum, so the results below hold for it.

{{ layer(n=1, type="Bound", id="the-design-bound") }}The bound was chosen, and the design proposal says why. Its purpose was "To allow mutating admission plugins to observe changes made by other plugins, regardless of order", and its means was to "re-run mutating plugins (including webhooks) a single time if there is any change made by a mutating webhook on the first pass." The proposal saw that the problem "can go deeper than two levels" and set it aside: "a single re-run is sufficient for the current set of in-tree plugins and webhook use-cases"{{ cite(ref="4", title="The Kubernetes Authors (2026) -- KEP-492: Admission Webhooks and KEP-5793: Manifest Based Admission Control Config") }}. Its example of the shallow case is the one this post keeps meeting, a webhook that adds a container and a plugin that sets the pull policy of every container, whether a node fetches an image again before starting it.

{{ layer(n=1, type="Bound", id="match-rules") }}The third rule decides which webhooks are called at all. A webhook's object selector is tested against the labels of the object, and its match conditions are expressions over the object that "must evaluate to true for the webhook to be called"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. The API server tests both against the object as it stands when that webhook's turn comes, after the webhooks before it have changed it.

{{ layer(n=1, type="Bound", id="no-first-call") }}The contract's promise has a precondition that is easy to read past. A further call is promised "if the object being admitted is modified by other admission plugins after the initial webhook call"{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. A webhook its match rules skipped on the first pass has no initial call. So a webhook skipped on the first pass is never called on a later one, even after another webhook's change makes its labels match. The API server does this on purpose{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}.

{{ layer(n=1, type="Bound", id="what-the-order-is") }}The last rule is the order itself, and the documentation leaves it open on purpose. The current implementation sorts webhook configurations by name, so that the order is deterministic, and runs the webhooks of each configuration in the order they are listed{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. On any one cluster, then, the order is fixed until someone adds, removes or renames a configuration. It is fixed by names that were chosen for other reasons.

> **Physical translation.** Three editors work on one manuscript, passing it along a desk in whatever order they happen to sit. One adds a chapter, one corrects the spelling of every chapter they see, and one writes the table of contents. Each does good work, and each would change nothing if handed its own output again. The publisher's rule is that after the first round, every editor who worked on the manuscript before someone later changed it gets it back once. If the speller sits before the chapter writer, the second round fixes it. The contents copy each chapter's title. If the contents writer sits first and the chapter writer last, the second round rewrites the contents before the speller has corrected the new chapter, and nobody sees the manuscript a third time.


<span id="the-model"></span>
<details>
<summary>The model and its sources: what every result of this post assumes, and where each assumption comes from</summary>

- *Order* runs the built-in plugins, then the mutating admission policies, in-process mutations explained in [Where the Policies Run](#where-the-policies-run), then webhooks by their configurations' names. Source: the API server's admission chain, since the documentation leaves the order open.
- *Reinvocation* calls an opted-in webhook once more if the object changed after its call, guarantees nothing further, and never calls a webhook skipped on the first pass. Source: the admission control documentation and the webhooks' design proposal.
- *Webhooks* are idempotent, as the documentation requires, and none removes what another wrote: each writes only its own part of the object, most by adding to it, the inflationary case. The model of a chain; conflicts are treated apart.
- *Facts* are written by one webhook each, once the facts they need are present. A modeling choice.
- *Defaults* are the reinvocation policies and configuration names thirteen widely installed projects ship. Source: each project's installation documentation.

</details>

## When Every Webhook Is Idempotent

{{ layer(n=2, type="Fit", id="what-idempotence-means") }}Idempotence of one webhook says that applying it twice in a row is the same as applying it once. It says nothing about applying it, then another webhook, then the first again. The documented requirement on the set is the second kind of property, and it needs a name before a result can use it.

<span id="def-16"></span>
<details>
<summary>Definition 16 -- Common Fixed Point: an object every webhook that matches it would leave unchanged; the documented requirement on the set is that admission ends at one</summary>

**Definition 16** (Common Fixed Point). *Let {% katex() %}w_1, \ldots, w_{n_c}{% end %} be the mutating webhooks of an admission chain, each a function of the object {% katex() %}x{% end %}. An object {% katex() %}x^\ast{% end %} is a* common fixed point *when {% katex() %}w_i(x^\ast) = x^\ast{% end %} for every webhook {% katex() %}w_i{% end %} whose match rules select {% katex() %}x^\ast{% end %}. The set of webhooks is* idempotent on an object *when the admission of that object, in the order the API server uses and over its {% katex() %}P{% end %} passes, ends at a common fixed point.*

</details>

{{ layer(n=2, type="Fit", id="why-matching") }}The definition counts only the webhooks that match the final object. A webhook that does not select a pod has no claim on it, and asking it to leave the pod unchanged would be asking nothing. A webhook that does select the final pod, and would still change it, is exactly the case the good-practices page asks the set to rule out.

The examples below use six webhooks, each named for what it does. A sidecar injector adds a proxy container. A digest pin replaces each container's image tag with the immutable digest the tag points to now. An image signer signs the image references it sees. A pull-policy webhook sets whether a container's image is fetched again before it starts, a stand-in for the built-in plugin with that job, which a later section treats on its own. A capability-dropping webhook removes extra privileges from every container, and the mesh's init container, added by its injector, needs one of those privileges to set up networking.

<span id="prop-27"></span>
<details>
<summary>Proposition 27 -- Idempotence Is the Weakest: for idempotent webhooks that match every object, commuting implies that every order ends at a common fixed point within P passes, which implies that one exists; neither converse holds, and idempotence implies neither</summary>

**Proposition 27** (Idempotence Is the Weakest). *Let every webhook in a chain be idempotent and match every object. Consider three properties of the chain: (a) the webhooks commute; (b) every order ends at a common fixed point within {% katex() %}P{% end %} passes; (c) a common fixed point exists. Then (a) implies (b) for any {% katex() %}P \ge 1{% end %}, and (b) implies (c). Neither converse holds, and idempotence of every webhook implies none of the three.*

*Proof.* If the webhooks commute and each is idempotent, the result of one pass in any order is {% katex() %}y = w_1(\cdots w_{n_c}(x)){% end %}. Commuting lets any {% katex() %}w_i{% end %} applied to it move next to its own copy, and idempotence removes the copy. So {% katex() %}w_i(y) = y{% end %} after one pass, and later passes change nothing. The step from (b) to (c) holds because an order that ends at a common fixed point exhibits one. Each gap is witnessed by a scenario in the model, all webhooks idempotent. A sidecar injector and a pull-policy setter have (b) with two passes and do not commute. A sidecar injector, a digest pin and an image signer have a common fixed point that one order of six does not reach in two passes. For any {% katex() %}P{% end %}, a chain of {% katex() %}P + 1{% end %} webhooks, each acting on what the one before it wrote, has a common fixed point, and its reversed order needs {% katex() %}P + 1{% end %} passes, as Proposition 28 below counts, so (c) implies (b) for no {% katex() %}P{% end %}. A capability policy and a mesh init container that needs a capability have no common fixed point.

</details>

{{ layer(n=3, type="Estimate", id="the-four-scenarios") }}The model runs each scenario over every order of its webhooks, with every webhook running once and with every webhook opted in, and with one, two and three passes. A label webhook and a sidecar injector touch different fields and commute: one admitted object in every order, under every setting. Take a sidecar injector and a webhook that sets a pull policy on containers that have none. Run once each, they admit two distinct objects, one of them a common fixed point; under the contract's two passes they admit one. A sidecar injector, a digest pin and an image signer admit six distinct objects when all run once, two under the contract, and one only with a third pass. A capability policy and a mesh init container admit two objects at every setting, and neither is a common fixed point.

{{ layer(n=1, type="Bound", id="halperin") }}Even when a common fixed point exists, idempotent functions in alternation need not reach it in any finite number of passes. The cleanest case is geometric. Orthogonal projections are idempotent, and Halperin proved that the repeated product of projections onto closed subspaces converges to the projection onto their intersection{{ cite(ref="5", title="Halperin, I. (1962) -- The product of projection operators, Acta Scientiarum Mathematicarum (Szeged) 23, 96-99") }}. Converging is all the theorem gives. Two lines through the origin of the plane, meeting at an angle that is not a right angle, share one point. Alternating projections onto them approach it by a constant factor each pass and never land on it.

{{ layer(n=2, type="Fit", id="what-the-ladder-says") }}The documented requirement, then, sits at the bottom of a ladder of four rungs: idempotence, a common fixed point, convergence within the contract, commuting. The guarantee an operator wants is the third rung. Commuting webhooks are safe, and most pairs in a cluster commute, since most webhooks write fields no other reads. Two that set one field to different values, or where one reads what the other writes, do not, and a chain is made of exactly such pairs. Everything above idempotence is a property of the set, which no webhook's owner can test alone.

## When One Webhook Enables Another

{{ layer(n=2, type="Fit", id="enabling") }}The common failure is milder than a conflict. One webhook adds something, and another webhook has an opinion about it. The injector adds a container, and the pull-policy webhook would set its pull policy. The digest pin rewrites image tags to digests, and the signer would sign the digests. Each later webhook is idempotent and inflationary: it only adds, and it would add the right thing if it ran after its enabler. The question is how many passes it takes to make sure it does.

<span id="def-17"></span>
<details>
<summary>Definition 17 -- Enabling Link and Chain: a value link acts on what another webhook wrote, a match link selects the object only after another wrote it; a chain of depth d is d links in a row</summary>

**Definition 17** (Enabling Link and Chain). *Webhook {% katex() %}w_j{% end %} has an* enabling link *from {% katex() %}w_i{% end %} when {% katex() %}w_j{% end %} changes the object only after {% katex() %}w_i{% end %} has. The link is a* value link *when {% katex() %}w_j{% end %} is called either way and acts on a field {% katex() %}w_i{% end %} wrote. It is a* match link *when {% katex() %}w_j{% end %}'s object selector or match conditions select the object only once {% katex() %}w_i{% end %} has written it. An* enabling chain of depth {% katex() %}d{% end %} *is {% katex() %}n_c = d + 1{% end %} webhooks in which each after the first has an enabling link from the one before it.*

</details>

{{ layer(n=2, type="Fit", id="the-two-links") }}The two kinds of link look the same from inside a webhook. In both, the webhook would do the right thing if the object reached it in the right state. They differ in what the API server does with the webhook when the object is not yet in that state. A value link leaves the webhook in the chain, called and doing nothing; a match link takes it out. The reinvocation contract treats the two very differently, and value links come first because they are the case the contract was written for.

{{ layer(n=2, type="Fit", id="descents") }}In a chain of value links, a webhook placed after its enabler acts in the same pass as the enabler. A webhook placed before its enabler does nothing on that pass. It sees the change at its next call, one pass later, if it opted in. Each such inversion, a place in the order where a webhook stands before the one that enables it, costs one pass. To count them, write an order as the list of each webhook's position, taken in chain order: for a chain A, B, C run in the order C, A, B the list is 2, 3, 1. A link out of order is a place where that list goes down, which combinatorics calls a descent. They are fewer than a permutation's inversions, which count every pair out of order, and in this series the word inversion always means a link out of order.

<span id="prop-28"></span>
<details>
<summary>Proposition 28 -- One Pass per Inversion: a value chain's order needs one pass plus one per webhook placed before its enabler; the worst order of depth d needs d + 1, so two passes cover depth one</summary>

**Proposition 28** (One Pass per Inversion). *Let an enabling chain of value links have depth {% katex() %}d{% end %}, every webhook idempotent and opted in, each writing only its own part of the object, computed from what its enabler wrote, so that its write changes whenever its enabler's does. Inflationary webhooks, which only add, are one case; a signer that rewrites its signature over the images it sees is another. Let every pass after the first call again each webhook the object changed after. An order reaches the common fixed point within one pass plus the number of its inversions, the links whose dependent stands before its enabler, and needs exactly that many when the object arrives without the chain's writes, as one submitted for the first time does. The worst order, the chain reversed, has {% katex() %}d{% end %} inversions and needs {% katex() %}d + 1{% end %} passes; every order reaches the fixed point within {% katex() %}d + 1{% end %}. With {% katex() %}P = 2{% end %}, every order converges only for {% katex() %}d \le 1{% end %}.*

*Proof.* By induction along the chain on the pass in which each webhook writes its final value. The first webhook writes it in pass one. If the webhook after it stands later in the order, it reads that value in the same pass and writes its own final value in it. If it stands earlier, it has already run in that pass on the old value, but the object changed after its call, so the contract calls it in the next pass, where it writes its final value; since its write changes with its enabler's, not before, unless the object arrived already carrying it. Each webhook therefore settles at most one pass after its enabler on an inversion and in the same pass otherwise, with equality on an object that arrives without the chain's writes. The last settles by pass one plus the number of inversions, and no webhook changes the object after that, so it is a common fixed point. The model checks every order to depth four.

</details>

{{ layer(n=3, type="Estimate", id="stale-signature") }}The digest pin and the signer behind the sidecar injector form a chain of depth two, and one of its six orders inverts both links. Take the order signer, digest pin, injector. On the first pass the signer signs the application's tag, the digest pin pins it, and the injector adds a proxy container with an unpinned tag. On the second pass the signer and the digest pin are called again, because the object changed after both. The signer signs what it sees, a pinned application and an unpinned proxy, and the digest pin then pins the proxy. The admitted pod carries a signature over an image reference it no longer has. The signer rewrites its signature on every call from the images it sees, the case Proposition 28 covers beside inflationary webhooks, so the count holds: five of the six orders converge in two passes, and the order that inverts both links needs three, one more than the contract gives.

{% mermaid(class="blueprint") %}
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    participant S as Signer
    participant P as Digest pin
    participant I as Sidecar injector
    participant O as The pod
    rect rgba(0, 0, 0, 0)
    Note over S,O: Pass 1
    S->>O: signs the application's tag
    P->>O: pins the application's tag to a digest
    I->>O: adds a proxy container with an unpinned tag
    end
    rect rgba(0, 0, 0, 0)
    Note over S,O: Pass 2, for the webhooks the object changed after
    S->>O: signs a pinned application and an unpinned proxy
    P->>O: pins the proxy's tag
    end
    rect rgba(220, 38, 38, 0.07)
    Note over S,O: Admitted: the signature covers a tag the pod no longer has
    end
{% end %}

<figcaption>The one order of six that inverts both links of the chain. Every call does exactly its job. The pin's second call changes the object after the signer's last one. The contract has no third pass to call the signer again, so the pod is admitted with a signature over a reference it no longer carries.</figcaption>

{{ layer(n=2, type="Fit", id="silent-stale") }}No webhook in that order made a mistake, and none reported one. The signer was idempotent and signed exactly what it was given, twice. The object it was given last was not the object admitted, and the contract had no third pass to tell it. A validating check that recomputes the signature would catch it. A mutating chain that ran one more pass would never have produced it.

{{ layer(n=2, type="Fit", id="counting-orders") }}How often that happens depends on how the order is chosen, and the documentation chooses not to say. If every order were equally likely, the share of orders that converge within the contract would follow from counting those link inversions, the descents. Counting orders by descents is an old problem, and its answer has a name.

<span id="prop-29"></span>
<details>
<summary>Proposition 29 -- The Share That Converges: with every order equally likely, the share of a value chain's orders that converge within P passes is a sum of Eulerian numbers; under the contract it is (2^n_c - n_c) / n_c!</summary>

**Proposition 29** (The Share That Converges). *Let every order of an enabling chain of {% katex() %}n_c{% end %} webhooks with value links be equally likely, all opted in. The share of orders that reach the common fixed point within {% katex() %}P{% end %} passes is*

{% katex(block=true) %}
\Pr[\text{converged}] = \frac{1}{n_c!} \sum_{j=0}^{P-1} A(n_c, j), \qquad \Pr[\text{converged} \mid P = 2] = \frac{2^{n_c} - n_c}{n_c!}
{% end %}

*where {% katex() %}A(n_c, j){% end %} is the Eulerian number, the count of orders of {% katex() %}n_c{% end %} items with exactly {% katex() %}j{% end %} descents.*

*Proof.* By Proposition 28 an order needs one pass plus its inversions. Write an order as the list of each webhook's position, taken in chain order. An inversion is a place where that list goes down, which is a descent of the list. Writing orders this way is a one-to-one correspondence. The orders with fewer than {% katex() %}P{% end %} inversions are therefore as many as the lists with fewer than {% katex() %}P{% end %} descents, which the Eulerian numbers count{{ cite(ref="6", title="Graham, R.L., Knuth, D.E. & Patashnik, O. (1994) -- Concrete Mathematics, 2nd ed., Section 6.2, Addison-Wesley") }}. For {% katex() %}P = 2{% end %} the sum is {% katex() %}A(n_c, 0) + A(n_c, 1) = 1 + (2^{n_c} - n_c - 1){% end %}.

</details>

{{ layer(n=3, type="Estimate", id="shares") }}Under the contract a chain of two webhooks converges in every order. A chain of three converges in 0.8333 of orders and a chain of four in 0.5000. Five give 0.2250 and six give 0.0806. Enumerating every order in the model gives the same five shares, and in each case the reversed order needs one pass per webhook. Past four webhooks, each one added more than halves the share the contract covers.

{{ layer(n=2, type="Fit", id="not-random") }}The shares assume something the cluster does not do. On one cluster the order is fixed by configuration names, so a given chain is not converged in 0.8333 of its admissions. It either converges in all of them or in none. The shares price the decision instead: they are the chance that a cluster built without regard to names ends up with a working order. They are also the chance that a renamed or newly installed configuration breaks one that worked. That second reading is the dangerous one. A webhook installed with a name that sorts early changes the order for every pod it matches, and nothing about the new webhook is wrong.

> **Physical translation.** A relay of runners must hand a baton forward in a fixed sequence, but they line up on the track in whatever order they arrive. Each pass along the line lets the baton move forward past every runner standing in the right place, and stops at the first runner standing too early. Two passes get the baton through any line that steps backward at most once. With six runners, fewer than one line-up in twelve does.

## What Each Pass Buys

{{ layer(n=3, type="Estimate", id="passes-frontier") }}Proposition 29 prices any number of passes. With three webhooks, one pass converges a sixth of the orders, two passes 83% and three all of them. With seven, one pass converges 0.02%, two 2.4%, three 26.0%, four 74.0% and five 97.6%. A pass is needed for each descent of the order, plus one. A random order of {% katex() %}n_c{% end %} webhooks has {% katex() %}(n_c - 1)/2{% end %} descents on average, so the mean is 2 passes at three webhooks and 4 at seven.

<div style="margin:1.5em 0;">
<canvas id="chart-passes-frontier" role="img" aria-label="Share of orders of an enabling chain of value links that reach the common fixed point within P passes. 3 webhooks: 1 pass 0.1667, 2 passes 0.8333, 3 passes 1. 4: 0.0417, 0.5, 0.9583, 1. 5: 0.0083, 0.225, 0.775, 0.9917, 1. 6: 0.0014, 0.0806, 0.5, 0.9194, 0.9986, 1. 7: 0.0002, 0.024, 0.2603, 0.7397, 0.976, 0.9998, 1." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Two passes settle less as chains grow. Share of orders of an enabling chain that converge within a number of passes, for chains of three to seven webhooks. Each line rises from almost none to all as the passes grow, and the rise moves right by half a pass for each webhook added. The contract fixes the passes at two, where the share falls from 83% at three webhooks to 2.4% at seven.</figcaption>
<script>
(function(){var S={"h":320,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"vline","x":2,"c":"g"},{"t":"txt","x":2,"y":1.06,"s":"the contract's two passes","n":"two passes","al":"left","bl":"middle","dx":4,"c":"g"},{"t":"line","pts":[[1,0.1667],[2,0.8333],[3,1.0]],"c":"g","mk":3},{"t":"line","pts":[[1,0.0417],[2,0.5],[3,0.9583],[4,1.0]],"c":"c","mk":3},{"t":"line","pts":[[1,0.0083],[2,0.225],[3,0.775],[4,0.9917],[5,1.0]],"c":"b","mk":3},{"t":"line","pts":[[1,0.0014],[2,0.0806],[3,0.5],[4,0.9194],[5,0.9986],[6,1.0]],"c":"d","mk":3},{"t":"line","pts":[[1,0.0002],[2,0.024],[3,0.2603],[4,0.7397],[5,0.976],[6,0.9998],[7,1.0]],"c":"a","mk":3},{"t":"txt","x":5.3,"y":0.62,"s":"3 webhooks","n":"3 webhooks","al":"left","bl":"middle","c":"g","b":false},{"t":"txt","x":5.3,"y":0.52,"s":"4 webhooks","n":"4","al":"left","bl":"middle","c":"c","b":false},{"t":"txt","x":5.3,"y":0.42,"s":"5 webhooks","n":"5","al":"left","bl":"middle","c":"b","b":false},{"t":"txt","x":5.3,"y":0.32,"s":"6 webhooks","n":"6","al":"left","bl":"middle","c":"d","b":false},{"t":"txt","x":4.6,"y":0.22,"s":"7 webhooks, 2.4% at two passes","n":"7: 2.4%","al":"left","bl":"middle","c":"a","b":true}],"X":{"lo":0.8,"hi":7.2,"ticks":[[1,"1"],[2,"2"],[3,"3"],[4,"4"],[5,"5"],[6,"6"],[7,"7"]],"title":"passes allowed","ntitle":"passes"},"Y":{"lo":-0.03,"hi":1.1,"ticks":[[0,"0%"],[0.25,"25%"],[0.5,"50%"],[0.75,"75%"],[1.0,"100%"]],"title":"share of orders that converge","ntitle":"converged"},"id":"chart-passes-frontier"};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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


{{ layer(n=2, type="Fit", id="frontier-reading") }}The curve shows where the collapse comes from. The work a chain needs grows by half a pass per webhook, which is mild. The contract does not let the work grow, because it fixes the passes at two. At a fixed number of passes the share that converges falls faster than exponentially in the chain's length. [The Constraint Sequence Framework](@/blog/2025-12-27/index.md), which orders constraints by which binds first, orders what binds as webhooks are added. For a chain of two the order never binds, and for a chain of three it binds in one order of six. Past five, the fixed number of passes binds in nearly every order, and the binding constraint is the contract itself.

## When an Enabler Changes Who Is Called

{{ layer(n=2, type="Fit", id="match-link-case") }}A match link removes the repair entirely. Take a webhook that sets a label on pods, and an injector selected by that label, as an injector selected through an object selector is. If the label webhook runs first, the injector's selector matches and the pod gets its sidecar. If the injector's turn comes first, its selector does not match, and it is skipped. The label is set a moment later, and the object has changed after a webhook was called, so the contract arranges a second pass. The injector is not on it, because it was never called on the first.

<span id="prop-30"></span>
<details>
<summary>Proposition 30 -- A Match Link Is Never Repaired: a webhook skipped in the first pass is never called, so members up to the last match link must stand in chain order, and with passes enough 1 / (eta + 1)! of orders converge</summary>

**Proposition 30** (A Match Link Is Never Repaired). *Let an enabling chain contain match links, the last of them leading into the member at position {% katex() %}\eta{% end %}, counting the first member as zero. Whatever the reinvocation policy and the number of passes, an order reaches the common fixed point only if members {% katex() %}0{% end %} to {% katex() %}\eta{% end %} stand in chain order. With every order equally likely, all webhooks opted in and passes enough for the value links after {% katex() %}\eta{% end %}, the share that converges is*

{% katex(block=true) %}
\Pr[\text{converged}] = \frac{1}{(\eta + 1)!}
{% end %}

*Proof.* A webhook not called on the first pass is never called. The member at a match link is called on the first pass only if its enabler has acted before its turn, in that same pass. Its enabler acts on the first pass only if every link before it is satisfied on the first pass. For a value link, by Proposition 28, that requires no inversion; for a match link, the same argument again. So members {% katex() %}0{% end %} to {% katex() %}\eta{% end %} must stand in chain order, which one order of their {% katex() %}(\eta + 1)!{% end %} does. After {% katex() %}\eta{% end %}, value links converge from any order given passes enough, by Proposition 28. The model checks the share against enumeration for every mixture of value and match links up to six webhooks.

</details>

{{ layer(n=3, type="Estimate", id="match-numbers") }}The label webhook and its injector admit two distinct pods in every setting the model runs: one pass or six, running once or opted in. One has the sidecar and is a common fixed point. The other carries the label that selects the injector and has no sidecar. Add the pull-policy webhook after the injector, a match link and then a value link, and the contract leaves two outcomes from six orders. Three orders give the full pod. Three give a pod with neither the sidecar nor its pull policy, because the container the pull policy was for never arrived.

{{ layer(n=3, type="Estimate", id="position-matters") }}Where the match link sits matters more than how many there are. A chain of three webhooks whose only match link comes first converges in half of all orders, with passes enough. With the same three and the match link last, it converges in one order of six, which is the share for a chain of nothing but match links. A chain of four with its match link last converges in one order of twenty-four. One match link deep in a chain fixes the order of every webhook before it, value links included. A chain of value links whose members run once fares exactly as badly at any length. With one call each, only the order with every enabler first converges, one in {% katex() %}n_c!{% end %}.

<div style="margin:1.5em 0;">
<canvas id="chart-chain-share" role="img" aria-label="Share of orders of an enabling chain of n_c webhooks that reach the common fixed point. Value links, opted in, two passes: 2: 1.0000, 3: 0.8333, 4: 0.5000, 5: 0.2250, 6: 0.0806. Value links whose members run once, and match links at any number of passes: 2: 0.5000, 3: 0.1667, 4: 0.0417, 5: 0.0083, 6: 0.0014." style="width:100%;height:300px;display:block;"></canvas>
<figcaption>What the second pass buys and what a match link takes away. With every webhook opted in, two passes keep a chain of value links converging in a share of orders that falls slowly at first. When they run once, only the order with every enabler first converges, one in n_c!. A chain of match links falls to that same curve at any number of passes, because a webhook skipped in the first pass is never called.</figcaption>
<script>
(function(){var S={"id":"chart-chain-share","h":300,"ml":[46,54],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[2.0,1.0],[3.0,0.8333],[4.0,0.5],[5.0,0.225],[6.0,0.0806]],"c":"b","w":2,"mk":3},{"t":"line","pts":[[2.0,0.5],[3.0,0.1667],[4.0,0.0417],[5.0,0.0083],[6.0,0.0014]],"c":"a","w":2,"mk":3},{"t":"txt","x":4.1,"y":0.62,"s":"value links, opted in, two passes","n":"opted in, 2 passes","al":"left","bl":"bottom","c":"b","b":true},{"t":"txt","x":3.6,"y":0.025,"s":"run once, or match links: 1/n!","n":"run once, or match links","al":"right","bl":"top","c":"a","b":true}],"X":{"lo":1.8,"hi":6.2,"ticks":[[2,"2"],[3,"3"],[4,"4"],[5,"5"],[6,"6"]],"title":"webhooks in an enabling chain","ntitle":"chain length"},"Y":{"lo":0.001,"hi":1.2,"log":true,"ticks":[[1,"100%"],[0.1,"10%"],[0.01,"1%"],[0.001,"0.1%"]],"title":"share of orders that reach the common fixed point (log scale)","ntitle":"share converging (log)"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="why-the-rule-exists") }}The rule that causes this is a reasonable one. The second pass exists to let webhooks that already ran see what later plugins did. Calling a new webhook on the second pass would make that pass a first pass for it, with its own later plugins to see. Bounding the work that way is defensible. The price is that any dependency expressed through a selector, rather than through the object's fields, gets the strength of a single pass in a single order.

{{ layer(n=2, type="Fit", id="order-memory") }}The hidden memory of Definition 5 of [Two Setpoints for One Number](@/blog/2026-11-01/index.md#def-5), state a mechanism keeps that the system's visible state does not show, lives in two places on this seam. Within an admission, a webhook that opts in is called again only if the object changed after its last call. So the second pass depends on what each webhook last saw. Across admissions, the order itself is the history of how the configurations were named. Neither shows in the object being admitted, and two clusters with the same webhooks admit the same pod differently because of a rename.

{{ layer(n=2, type="Fit", id="history-statistic") }}The history statistic of this seam also has two parts: which webhooks were called in the first pass, and the names their configurations were given. The first decides whether a webhook can act at all in the second pass, by Proposition 30. The second fixes the order, and with it the inversions Proposition 28 counts.

## Where the Policies Run

{{ layer(n=1, type="Bound", id="policy-same-contract") }}A mutation moved into a mutating admission policy keeps the results of this post so far, because its documented contract is the same or weaker. Such policies "offer a declarative, in-process alternative to mutating admission webhooks"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. Opted in, their mutations "may be invoked more than once per binding for a single admission request", with "no guarantee of order with respect to other admission plugins, admission webhooks, bindings of this policy and admission policies"{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. That is the webhook contract with "may" in place of "will", and every failure above holds for one pass as well as two.

{{ layer(n=2, type="Fit", id="what-moving-buys") }}Moving a check into the API server was one of the fixes in [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md), where it removed a webhook's need for pods that had to be running before anything could be admitted. For an order the move removes nothing. An in-process mutation still runs in an order no one promises, and is still reinvoked only after it has run. It shares the chain with every webhook that remains. Mutating admission policies have been generally available, and enabled by default, since Kubernetes 1.36{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. That makes the move an ordinary choice on a current cluster, and an ordinary way into the same seam.

{{ layer(n=1, type="Bound", id="plugin-order") }}That reading rests on the contract, which promises no order between policies and webhooks. The implementation has one, fixed inside the API server{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. Within one pass, every built-in mutation runs first, every mutating policy second and every mutating webhook last, the webhooks in the order of their configuration names.

{{ layer(n=1, type="Bound", id="builtins-rerun") }}The second pass treats them differently too. "To allow mutating admission plugins to observe changes made by other plugins, built-in mutating admission plugins are re-run if a mutating webhook modifies an object, and mutating webhooks can specify a `reinvocationPolicy` to control whether they are reinvoked as well"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. For the built-in AlwaysPullImages it means that a container an injector adds is seen on the second pass. The built-in runs before the webhooks, and again after any of them changes the pod.

{{ layer(n=3, type="Estimate", id="policy-direction") }}In that order the direction of a link decides what it costs. When a policy writes what a webhook reads, the policy runs first and the link converges in one pass, even when the policy runs once. When a webhook writes what a policy reads, the policy has already run, and the link needs the second pass, which the policy gets only if it opts in. The contract allows either order, so in the worst case either direction needs two passes.

{{ layer(n=2, type="Fit", id="policy-placement") }}That refines the reading without overturning it. Moving an enabler from a webhook into a policy removes its link's dependence on configuration names in the current implementation, because policies run ahead of every webhook. Moving a dependent into a policy does the opposite. The policy now always runs before its enabler, so it has to opt in to see the enabler's work at all. Neither move is promised to keep working, since the order is the implementation's and the contract disclaims it. A team that relies on it should say so where the next reader of the configuration will see it.

{{ layer(n=1, type="Bound", id="static-webhooks") }}A current feature adds a layer to that order. Since Kubernetes 1.37 the API server can load webhook and policy configurations from files on disk at startup, a beta feature on by default{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }}. Its design document is explicit about order: mutating webhooks run "in order of the name of the `MutatingWebhookConfiguration` that contains them, and this ordering is documented and relied upon". Webhooks loaded from files run before every webhook configured through the API, and the document proposes a setting for the next release to run them last instead. For a webhook that should have "the final say after REST-based webhooks", it prescribes running last and opting in{{ cite(ref="4", title="The Kubernetes Authors (2026) -- KEP-492: Admission Webhooks and KEP-5793: Manifest Based Admission Control Config") }}.

## When a Chain Ends in a Built-In Plugin

{{ layer(n=2, type="Fit", id="builtins-in-the-chain") }}[Where the Policies Run](#where-the-policies-run) placed the built-in mutating plugins first in every pass, and quoted the rule that runs them again after a webhook changes the object. AlwaysPullImages with an injector is the shortest chain that ends in one: the injector adds a container, and the built-in sets the pull policy of every container it sees. The model now runs the built-ins as the server does, first in each pass, with a second pass whenever a webhook changed the object. With one pass the injected container keeps no pull policy from the built-in. With the second pass its pull policy becomes Always.

{{ layer(n=1, type="Bound", id="builtin-always-inverted") }}A built-in that acts on what a webhook writes always stands before that webhook, because built-ins run first. Its link is therefore always an inversion, and by Proposition 28 it always costs the second pass. The webhooks that feed it have no pass left to spare. Take a chain of {% katex() %}n{% end %} webhooks that ends in a built-in, {% katex() %}n_c = n + 1{% end %} members in all. It converges within the contract's two passes only if those {% katex() %}n{% end %} webhooks stand in chain order, which one order of their {% katex() %}n!{% end %} does. A built-in that writes what a webhook reads is the opposite case: it stands first, the link is in order, and it costs nothing.

{{ layer(n=3, type="Estimate", id="builtin-shares") }}The model enumerates every order. For one to four webhooks ending in a built-in, the share that converges is 1, 0.5000, 0.1667 and 0.0417, which is {% katex() %}1/n!{% end %}. Chains of the same length, two to five members, made of webhooks only converge in 1, 0.8333, 0.5000 and 0.2250 of orders. A label webhook, an injector selected by its label and AlwaysPullImages converge in one order of two, the one the match link already required.

{{ layer(n=2, type="Fit", id="builtin-reading") }}The built-ins' fixed place is a help and a cost. It makes the one-step case that the rule was written for work every time: an injector that feeds a built-in needs nothing else. It also means a built-in at the end of a chain has used the second pass before any webhook could. A chain that ends in one is therefore as fragile as a chain of match links among the same {% katex() %}n{% end %} webhooks, which also converges in one order of {% katex() %}n!{% end %}. In the current implementation the same holds for a mutating admission policy that reads what a webhook writes, since it too runs before every webhook.

## When Two Webhooks Disagree

{{ layer(n=2, type="Fit", id="conflict-is-mus") }}The capability policy and the mesh init container are the structure [The Iteration Trap](@/blog/2026-07-29/index.md) named MUS Oscillation. The policy removes every capability from every container. The init container needs the NET_ADMIN capability, and its injector adds the capability back if it is missing. Each is idempotent, and no object satisfies both, so there is no common fixed point. The earlier post showed that sequential repair of such a pair alternates "with no fixed point reachable through this update rule regardless of how many waves the retry budget allows."

{{ layer(n=2, type="Fit", id="conflict-is-silent") }}Admission adds one thing to that result, and it is the dangerous part. A repair loop that alternates exhausts its budget, and an exhausted budget is a signal someone can see. Admission has no budget to exhaust. It stops after its passes and admits whatever the last writer left. In the model the pair admits two different pods, one per order, and both are admitted without an error. Under one order the init container keeps its capability and the policy is violated. Under the other the policy holds and the init container cannot do its job. Which of the two a cluster gets is decided by the order in which they run, which their configuration names and reinvocation settings set.

{{ layer(n=2, type="Fit", id="what-a-conflict-needs") }}A conflict needs two webhooks whose owners disagree about one field, so it starts in the organization. A security team owns the capability policy. A platform team owns the mesh. Each is right about its own requirement, each tests its own webhook, and the only place both requirements meet is the admitted pod.

{{ layer(n=2, type="Fit", id="who-wins") }}Which of the two pods a cluster gets is not decided by the names alone. The reinvocation policy has a say, and where the owners chose different policies it overrides the names.

<span id="prop-31"></span>
<details>
<summary>Proposition 31 -- The Writer Called Again Wins: for webhooks that write one field, two passes admit the value of the last writer in the order that opts in, or of the last writer if none does</summary>

**Proposition 31** (The Writer Called Again Wins). *Let {% katex() %}c{% end %} webhooks each set one field to a value of its own, so that each call changes the field unless it already holds that webhook's value. Under the contract's two passes the admitted value is that of the last writer in the order among those that opt in. If none opts in, it is that of the last writer in the order.*

*Proof.* If no writer opts in, each is called once and the last writer's value stands. Otherwise let {% katex() %}L{% end %} be the last writer in the order that opts in; every writer after it runs once. If such a writer stands after {% katex() %}L{% end %}, it changes the field after {% katex() %}L{% end %}'s first call, so the second pass calls {% katex() %}L{% end %}, and no writer after {% katex() %}L{% end %} is called in that pass. If none does, {% katex() %}L{% end %} wrote last in the first pass, and the field keeps its value unless an opted-in writer before it writes in the second pass. That write changes the field after {% katex() %}L{% end %}'s call, so {% katex() %}L{% end %} is called again at its later turn. Either way {% katex() %}L{% end %} writes last.

</details>

{{ layer(n=3, type="Estimate", id="who-wins-numbers") }}The model enumerates every order. Two writers that both opt in, or both keep the default, each win half of the orders, and the winner is always the one standing last. A writer that opts in against one that does not wins every order, although it stands last in only half of them. Against two writers that keep the default it again wins all six orders. Two writers that opt in against one that does not split the orders between them, and the third never wins.

{{ layer(n=2, type="Fit", id="the-setting-is-a-priority") }}The reinvocation policy, documented as a repair, therefore works as a priority as well. A webhook that opts in beats every webhook that does not, on any field they both write, in every order. The capability policy of this section, written as a mutating webhook that keeps the default, loses to an injector that opts in, whatever their names. A security mutation that keeps it too competes with them on names, and loses outright to any that opts in. When every writer opts in, the advantage is gone and the names decide again. The setting is a lead that lasts until the other owner reads the same documentation. That is one more reason the documentation's advice for a requirement that must hold is a validating check.

{{ layer(n=1, type="Bound", id="policies-merge") }}A mutating admission policy can write differently. Its mutations "can be defined either with an *apply configuration* that is merged using the server side apply merge strategy, or a JSON patch"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. Merged into a list keyed by name, two policies that each add a container of their own both keep it, and neither wins because neither overwrote the other. Written to one scalar field, the last write stands, as for webhooks. Proposition 31 is the scalar case, and a merged list is the case where two owners can both be satisfied.

> **Physical translation.** Two painters disagree about the color of a door. One paints it and leaves. The other paints it, and on the way out checks every door they painted and repaints any that changed. Whoever arrives first, the door ends in the second painter's color. Two painters who both check on the way out leave it in the color of whichever leaves last.

## How Thirteen Projects Ship Their Mutating Webhooks

{{ layer(n=2, type="Fit", id="four-projects") }}The scenarios so far are patterns. Thirteen widely installed projects that ship mutating webhooks show which patterns a real cluster is likely to have. Five are sidecar injectors for service meshes, which route a pod's traffic through a proxy, and for application runtimes, and three inject secrets or cloud identity. Two are policy engines, and the rest are an observability operator, a load-balancer controller and the vertical autoscaler's admission controller. Their default installations fix the two settings this post depends on: the reinvocation policy, and the selectors that decide whether a webhook is called at all.

{{ layer(n=1, type="Bound", id="istio-never") }}Istio's sidecar injector fails closed, so a pod that cannot reach it is rejected, where one that fails open lets the pod through unchanged, and runs once, and the warning that opened this post is Istio's own note on that setting. The note also names the switch: "Setting this to `IfNeeded` will result in the sidecar injector being run again if additional mutations occur". Whether the injector is called at all depends on labels on the pod{{ cite(ref="1", title="Istio Authors (2026) -- Istio sidecar injector defaults and Ambient mode overview") }}.

{{ layer(n=1, type="Bound", id="survey-table") }}The other twelve, as their projects install them by default{{ cite(ref="7", title="Linkerd Authors (2026) -- Linkerd, proxy injector defaults") }}{{ cite(ref="8", title="HashiCorp (2026) -- Vault on Kubernetes, agent injector defaults") }}{{ cite(ref="9", title="Open Policy Agent Gatekeeper Authors (2026) -- Gatekeeper, default installation") }}{{ cite(ref="10", title="Project authors (2026) -- default installations of nine further webhooks") }}{{ cite(ref="11", title="Kyverno Authors (2026) -- ImageValidatingPolicy, Kyverno v1.19 and the auto-gen documentation") }}, with Istio for comparison. A webhook that runs once keeps the default reinvocation policy, and one that runs again opts in. A webhook that fails closed rejects every pod it matches while it is down.

| Project | What it adds | Runs | When it is down | Which pods it is called for |
|---|---|---|---|---|
| Istio | mesh sidecar | once | fails closed | pods carrying its injection labels |
| Linkerd | mesh sidecar | once | fails open | pods in labeled namespaces, not its own |
| Consul | mesh sidecar | once | fails closed | every pod outside the system namespaces and its own |
| Kuma | mesh sidecar, two webhooks | once | fails closed | pods in labeled namespaces, or with a pod label |
| Dapr | runtime sidecar | again | fails open | every pod |
| Vault | secrets agent | once | fails open | every pod but its own |
| Azure Workload Identity | cloud identity | again | fails closed | pods with its label |
| EKS identity webhook (IAM roles for service accounts, not the newer Pod Identity agent) | cloud identity | once | fails open | every pod not labeled to skip it |
| AWS Load Balancer Controller | readiness gates | once | fails open | pods in labeled namespaces |
| OpenTelemetry Operator | instrumentation | once | fails open | every pod |
| Gatekeeper | policy mutations | once | fails open | every namespace but its own |
| Kyverno | policy mutations | again; image pins once | per policy | per policy |
| Vertical autoscaler | resource requests | once | fails open, unless a flag sets closed | pods in selected namespaces |

{{ layer(n=2, type="Fit", id="never-is-the-default-world") }}Most of the table runs once. For a webhook that runs once, the repair of Proposition 28 is not available at all: a value link converges only when the enabler's configuration name sorts first. Istio's note names the case itself, a sidecar added after the injector's single run, and gives the fix this post found for depth one, opting in. Its selection by pod labels is where a match link of Proposition 30 would come from. Another webhook that sets Istio's injection label on a pod after Istio's turn changes whether Istio should have run, and Istio is not called again.

{{ layer(n=3, type="Estimate", id="release-name") }}The order the two injectors run in is set by names chosen for other reasons. Istio's configuration name begins with "istio", and Vault's begins with the name of its Helm release, the install name chosen when the Helm package manager installs it. With a release named "vault", Istio sorts first. It needs a second pass to see the agent container Vault adds, gets none while it runs once, and gets it once it opts in. With a release named "hashicorp-vault", Vault sorts first and Istio sees the container in its single pass. The same two projects, installed with the same settings, behave differently because of the name someone typed when installing one of them.

{{ layer(n=2, type="Fit", id="what-the-charts-say") }}None of this is hidden. Istio's installation states the limitation and the switch in plain words, and the reinvocation policy is a documented field. What no project can state is the order its webhook will run in, because that depends on every other configuration in the cluster. The lesson for an operator is narrow and practical: for each webhook that adds containers, list the webhooks that have an opinion about containers, and check which sorts first.

{{ layer(n=2, type="Fit", id="ten-of-thirteen") }}Of the thirteen, ten run once, two opt in, and Kyverno does both. None of this is careless. Running once is the default, and most of these webhooks write fields that no other webhook reads, which is the case where one call is enough. The count matters for the webhooks that read what others write: an injector that rewrites the containers it finds, or a pin that resolves the image of every container. Those are the dependents of value links.

{{ layer(n=2, type="Fit", id="premise-today") }}The design proposal judged one re-run "sufficient for the current set of in-tree plugins and webhook use-cases"{{ cite(ref="4", title="The Kubernetes Authors (2026) -- KEP-492: Admission Webhooks and KEP-5793: Manifest Based Admission Control Config") }}. The survey shows how today's set has grown past that premise. Kyverno's digest pin depends on the injectors whose containers it pins. Any webhook that signs or attests the pinned images depends on the pin, which makes a chain of depth two. Each identity webhook that acts on every container depends on every injector in the cluster. The pin, the injectors and the identity webhooks are all shipped by widely installed projects.

{{ layer(n=4, type="Measured", id="census-mutating") }}The thirteen were chosen by hand. A census counts without choosing: the experiment renders the thousand most starred Helm charts on Artifact Hub at their defaults{{ cite(ref="12", title="The Artifact Hub Authors (2026) -- Artifact Hub, Helm charts ranked by stars") }}. Of the 841 that render, 30 install mutating webhooks that intercept Pod creation, 41 webhooks in all. 33 of them keep the default and run once, and 8 opt in to run again. Some charts repackage one project, and some configurations hold several webhooks. Counted once per webhook name, 25 of 32 run once. Counted once per project, joining charts that ship a webhook of the same name, 17 of 24 do. 22 of them, one in each of 22 charts, are called for a pod in a namespace that carries nothing but its name. A workload installed with no labels meets every one of them that its cluster runs.

{{ layer(n=2, type="Fit", id="census-mutating-reading") }}Seven to eight in ten run once, however the copies are counted, close to the ten of the hand-picked thirteen. In a cluster that installs several of these charts, a pod in an unlabeled namespace passes through them in the order of their configuration names. In the census a chain means that sequence, the mutating webhooks one pod meets, whether or not any of them reads what another writes; an enabling chain in the sense of Definition 17 is a sequence whose neighbours are linked. Most of the webhooks in such a sequence get one call.

{{ layer(n=4, type="Measured", id="census-chains") }}Whether a pod meets a chain depends on which charts a cluster installs. Of the 841 charts that render, 22 install a mutating webhook that is called for a pod with no labels, and 15 of those run only once. A cluster of 40 charts drawn at random gives such a pod two or more of them with probability 28%, and a cluster of 80 with probability 64%. Nearly always one of them runs once: in 26.5% of clusters of 40 and 59.9% of clusters of 80, the red line of the chart below. Drawn in proportion to their stars, clusters of 40 and 80 charts give two or more such webhooks in 30% and 70%, so the chain does not depend on unpopular charts. Counting charts that ship the same webhook as one project barely moves it: two or more projects with one that runs once meet in 25% of clusters of 40 and 59% of clusters of 80. The 300 most starred charts, installed together, put eight in one chain, and six of those run once.

<div style="margin:1.5em 0;">
<canvas id="chart-census-chain" role="img" aria-label="Probability that a pod in an unlabeled namespace meets two or more mutating webhooks, counted, and that one of them runs once, sampled, in clusters of a given number of charts drawn from the census. 10 charts: 2.6% and 2.4%; 20 charts: 9.3% and 8.0%; 40 charts: 28.2% and 26.5%; 80 charts: 63.6% and 59.9%; 160 charts: 94.3% and 93.2%; 320 charts: 99.97% and 99.9%." style="width:100%;height:300px;display:block;"></canvas>
<figcaption>Chains form early. The share of clusters assembled from n published charts in which a pod with no labels meets two or more mutating webhooks (blue), and in which one of those runs once (red). At 80 charts it is 64% and 60%.</figcaption>
<script>
(function(){var S={"id":"chart-census-chain","h":300,"ml":[40,48],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[10,0.0259],[20,0.0934],[40,0.2816],[80,0.6362],[160,0.9429],[320,0.9997]],"c":"b","w":2.5},{"t":"line","pts":[[10,0.0235],[20,0.0795],[40,0.2645],[80,0.5985],[160,0.9325],[320,0.999]],"c":"a","w":2,"mk":3,"dash":true},{"t":"txt","x":10,"y":0.9,"s":"blue: two or more mutators call on the pod","n":"blue: 2+ mutators","al":"left","c":"b","b":true},{"t":"txt","x":10,"y":0.8,"s":"red, dashed: and one of them runs once","n":"red: one runs once","al":"left","c":"a"}],"X":{"lo":8,"hi":400,"log":true,"ticks":[[10,"10"],[20,"20"],[40,"40"],[80,"80"],[160,"160"],[320,"320"]],"title":"charts installed, drawn from the census","ntitle":"charts"},"Y":{"lo":0,"hi":1.0,"ticks":[[0,"0%"],[0.25,"25%"],[0.5,"50%"],[0.75,"75%"],[1.0,"100%"]],"title":"a pod's chain of two or more mutators","ntitle":"chain of 2+"}};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="census-chains-reading") }}A chain in the census sense is the precondition, not the failure. Proposition 28 needs a value link between two members, and whether one exists depends on what each writes and reads, which no rendering shows. The census bounds how often the order seam can bind in a cluster built from defaults, not how often it does.

## When the Defaults Run Once

{{ layer(n=2, type="Fit", id="defaults-run-once") }}Proposition 28 assumed that every member of a chain opts in. The survey says that most do not, so a real chain mixes the two settings. A label webhook keeps the default, an injector keeps it too, and a pin opts in or does not. A member that runs once cannot be repaired by the second pass. The question is what one such member does to the share of orders that converge, and the answer depends only on where in the chain it stands.

<span id="prop-32"></span>
<details>
<summary>Proposition 32 -- Once Is a Match Link: a value-chain member left at the default runs once, so its incoming link fails as a match link does; under two passes, fewer orders converge the later that member stands</summary>

**Proposition 32** (Once Is a Match Link). *Let an enabling chain of value links have {% katex() %}n_c{% end %} webhooks, each idempotent and inflationary, and let the member at position {% katex() %}\eta \ge 0{% end %} be the last that runs once, every member after it opted in. An order reaches the common fixed point only if members {% katex() %}0{% end %} to {% katex() %}\eta{% end %} stand in chain order. With every order equally likely and the contract's two passes, the share of orders that converge is*

{% katex(block=true) %}
\Pr[\text{converged}] = \frac{1}{n_c!}\Big(1 + \sum_{k=\eta+1}^{n_c-1} \big(\tbinom{n_c}{k} - 1\big)\Big)
{% end %}

*Proof.* A webhook that runs once is called once, at its turn in the first pass, and acts there only if its enabler has already acted earlier in the same pass. Its enabler acts in the first pass only if every link before it is satisfied there, which by the argument of Proposition 30 needs members {% katex() %}0{% end %} to {% katex() %}\eta{% end %} in chain order. For the count, write an order as each member's position, taken in chain order, so that an inversion is a descent of that list. The order converges within two passes exactly when the list has at most one descent and none among its first {% katex() %}\eta + 1{% end %} entries. One list has no descent. A list whose only descent follows its first {% katex() %}k{% end %} entries is fixed by choosing which {% katex() %}k{% end %} positions those entries take, less the one choice with no descent, so there are {% katex() %}\binom{n_c}{k} - 1{% end %} of them. Summing over {% katex() %}k{% end %} from {% katex() %}\eta + 1{% end %} to {% katex() %}n_c - 1{% end %} gives the count. With {% katex() %}\eta = 0{% end %} the sum is Proposition 29's, and with {% katex() %}\eta = n_c - 1{% end %} only the identity is left. The model checks the formula against enumeration for every position up to five webhooks.

</details>

{{ layer(n=1, type="Bound", id="match-and-once") }}The same count prices a match link under the contract's two passes. A match link and a member that runs once fail in the same way, so a chain whose last match link leads into position {% katex() %}\eta{% end %}, with value links after it, converges in the share of Proposition 32. That share equals Proposition 30's {% katex() %}1/(\eta + 1)!{% end %} when {% katex() %}\eta \ge n_c - 2{% end %} and is smaller when more value links follow, because the contract's two passes then repair only one of their inversions.

{{ layer(n=3, type="Estimate", id="once-numbers") }}A chain of two whose dependent runs once converges in half of all orders. That is the case Istio's note describes, a container added after an injector that runs once. Three webhooks with the last running once converge in one order of six, against five of six when it opts in. In a chain of four, a member that runs once at position 1 leaves 0.375 of orders converging, against 0.5 when every member opts in. At position 2 it leaves 0.1667, and at position 3 it leaves 0.0417. A member at position 0, the head of the chain, can keep the default at no cost, because it waits for no one. Enumerating every order in the model gives the same shares as the formula at every position.

<div style="margin:1.5em 0;">
<canvas id="chart-position-share" role="img" aria-label="Share of orders of a chain of value links that converge under two passes, against the position of the last member that runs once, counting the first as 0. 4 webhooks: 0: 0.5000, 1: 0.3750, 2: 0.1667, 3: 0.0417; 5 webhooks: 0: 0.2250, 1: 0.1917, 2: 0.1167, 3: 0.0417, 4: 0.0083; 6 webhooks: 0: 0.0806, 1: 0.0736, 2: 0.0542, 3: 0.0278, 4: 0.0083, 5: 0.0014. With passes enough: 0: 1.0000, 1: 0.5000, 2: 0.1667, 3: 0.0417, 4: 0.0083, 5: 0.0014." style="width:100%;height:320px;display:block;"></canvas>
<figcaption>Where in the chain the default does its damage. A member that runs once fails as a match link fails, so every member up to it must stand in chain order. The later it sits, the fewer orders converge, and under the contract's two passes a long chain falls below the dashed share that passes enough would give. The two meet once at most one value link follows the member.</figcaption>
<script>
(function(){var S={"h":320,"ml":[46,54],"mr":[14,16],"mt":24,"mb":42,"els":[{"t":"line","pts":[[0,1.0],[1,0.5],[2,0.1667],[3,0.0417],[4,0.0083],[5,0.0014]],"c":"g","w":1.5,"dash":true},{"t":"line","pts":[[0,0.5],[1,0.375],[2,0.1667],[3,0.0417]],"c":"c","mk":3},{"t":"line","pts":[[0,0.225],[1,0.1917],[2,0.1167],[3,0.0417],[4,0.0083]],"c":"b","mk":3},{"t":"line","pts":[[0,0.0806],[1,0.0736],[2,0.0542],[3,0.0278],[4,0.0083],[5,0.0014]],"c":"a","mk":3},{"t":"txt","x":3.1,"y":0.72,"s":"dashed: passes enough, 1 / (position + 1)!","n":"dashed: enough","al":"left","bl":"middle","c":"g"},{"t":"txt","x":3.1,"y":0.42,"s":"4 webhooks, two passes","n":"4 webhooks","al":"left","bl":"middle","c":"c","b":false},{"t":"txt","x":3.1,"y":0.25,"s":"5 webhooks, two passes","n":"5 webhooks","al":"left","bl":"middle","c":"b","b":false},{"t":"txt","x":3.1,"y":0.15,"s":"6 webhooks, two passes","n":"6 webhooks","al":"left","bl":"middle","c":"a","b":true}],"X":{"lo":-0.25,"hi":5.25,"ticks":[[0,"0"],[1,"1"],[2,"2"],[3,"3"],[4,"4"],[5,"5"]],"title":"position of the last webhook that runs once, or of the last match link","ntitle":"position of the last once member"},"Y":{"lo":0.001,"hi":1.3,"log":true,"ticks":[[1,"100%"],[0.1,"10%"],[0.01,"1%"],[0.001,"0.1%"]],"title":"share of orders that converge (log scale)","ntitle":"converging (log)"},"id":"chart-position-share"};var cv=document.getElementById(S.id);if(!cv)return;var ctx=cv.getContext('2d');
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

{{ layer(n=2, type="Fit", id="where-the-setting-belongs") }}The proposition puts the reinvocation policy where it does its work, on the reader rather than the writer. A webhook that only writes fields others read heads its links, and one call is all it needs. A webhook that reads what others write is a dependent, and keeping the default makes each of its incoming links as fragile as a selector. Among the thirteen, the readers that run once are the injectors that rewrite what they find, Istio's among them, and Kyverno's digest pin. Istio names its own case and the switch that repairs it. The proposition prices the switch. For a dependent at the end of a chain of two it takes the share from one half to one, and deeper chains gain the difference between the formula and the Eulerian share.

{{ layer(n=3, type="Estimate", id="survey-mix") }}The survey gives a rate at which members keep the default: ten of the thirteen projects. Let each member after the first keep it independently at that rate. The expected share of orders that converge under the contract then falls from 1 to 0.6154 for a chain of two. For a chain of three it falls from 0.8333 to 0.2613, and for a chain of four from 0.5000 to 0.0831. At even odds it is 0.7500, 0.4167 and 0.1719. The repair the contract offers is real, and at the rate the survey observed most chains do not take it.

> **Physical translation.** A relay in which one runner takes the baton only once. If the baton has not reached them when their single turn comes, they step aside for good, and the runners after them never see it. Everyone before that runner has to stand in the right order. Everyone after them can stand anywhere the ordinary rules allow, because they will look again.

## What the Default Names Decide

{{ layer(n=1, type="Bound", id="readers-of-every-container") }}Four of the surveyed webhooks act on every container they find, which makes each of them a dependent of every injector. Istio's injector rewrites the probes of the containers it finds, as Istio's note on the setting says. Kyverno's image policies pin the images their rules match, in whatever container they stand. The EKS identity webhook adds its credentials to every container, unless the pod names containers in an annotation, a free-form note in the pod's metadata, "to skip adding volumes and environment variables". Azure Workload Identity's webhook does the same for its token: "By default, the projected service account token volume will be added to all containers"{{ cite(ref="10", title="Project authors (2026) -- default installations of nine further webhooks") }}. Three of the four run once, and Azure's opts in.

{{ layer(n=2, type="Fit", id="names-sorted") }}With each project's default names, and release names that match the project's, the configurations sort in this order: Azure Workload Identity, Consul, Dapr, Istio, Kuma, Kyverno, Linkerd, the OpenTelemetry Operator, the EKS identity webhook, whose configuration is named pod-identity-webhook, and Vault. By Proposition 32, a reader that runs once can act on an injected container only if the injector that adds it sorts first. No cluster runs all ten. A cluster holds some of them, and each row of the table below reads only the pairs it actually holds.

| Reader of every container | Runs | Containers it can act on | Containers it misses |
|---|---|---|---|
| Istio injector | once | Consul, Dapr | Kuma, Linkerd, OpenTelemetry, Vault |
| Kyverno image policies | once | Consul, Dapr, Istio, Kuma | Linkerd, OpenTelemetry, Vault |
| EKS identity webhook | once | Consul, Dapr, Istio, Kuma, Linkerd, OpenTelemetry | Vault |
| Azure Workload Identity | again | all seven | none |

*Which injected containers each reader of every container can act on, at the default names; an injector that sorts after a reader that runs once adds its container after the reader's only call.*

{{ layer(n=2, type="Fit", id="names-reading") }}Three readers draw three different lines through the same seven injectors, and the alphabet draws each one. Vault's agent is missed by every reader that runs once, because its configuration's name begins late. Whether a pod's Vault agent gets the cloud credentials the other containers get on EKS is decided by the letter v. The one reader that opted in needs no luck with names: Azure's webhook is called again after any injector changes the pod, and the second pass hands it every container. Whether a missed container matters depends on what it needed. An agent that never calls the cloud loses nothing, and a proxy that needed its probes rewritten loses its health checks.

{{ layer(n=2, type="Fit", id="static-reading") }}The manifest-based webhooks of [Where the Policies Run](#where-the-policies-run) meet Propositions 31 and 32 head on, and their design document states both halves in its own words. The order is the names, and operators rely on it, although "Ordering dependencies are not recommended". The final say goes to a webhook that stands last and is called again, which is the condition of Proposition 31 for a conflict between writers that both opt in. Under the default, a platform mutation shipped as a file on disk stands before every injector in the cluster. If it reads what injectors write, every one of its incoming links is an inversion. By Proposition 32 it then sees no injected container at all unless it opts in, so the reinvocation field matters most for exactly the webhooks a platform team trusts most.

## The Autoscaler's Own Webhook

{{ layer(n=1, type="Bound", id="vpa-observed") }}One project documents this seam in its own words. The vertical autoscaler's admission controller sets resources for the containers it sees, and its page on sidecars explains how it decides which those are. "VPA uses a special annotation to track which containers were present in the pod before any webhook injections", and "Only containers listed in this annotation will be managed by VPA". The page states the condition for that default plainly: "The annotation must be added before sidecar injection for the default behavior to work"{{ cite(ref="13", title="The Kubernetes Authors (2026) -- Vertical Pod Autoscaler documentation and AEP-8905") }}.

{{ layer(n=1, type="Bound", id="vpa-loop") }}The same page names what goes wrong otherwise. In an eviction loop, the autoscaler sets the resources of every container, a sidecar webhook sets its own container's resources back, and "The process repeats, creating an endless loop". It offers two fixes, which are the two of this post. One is to name the configurations so that the autoscaler's webhook sorts last. The other is to opt it in, so that it "Ensures resource recommendations are applied after all sidecars are injected"{{ cite(ref="13", title="The Kubernetes Authors (2026) -- Vertical Pod Autoscaler documentation and AEP-8905") }}.

{{ layer(n=2, type="Fit", id="vpa-names") }}Two details sharpen the page's advice. It says "The order of webhook execution is determined alphabetically by webhook names". The server sorts configurations by name and runs the webhooks of one configuration in the order they are listed, so the name that decides is the configuration's. And the autoscaler's admission controller names its configuration with the prefix "vpa", which sorts after the configuration of every injector this post surveyed. At the shipped names the autoscaler always runs after the injectors, and always sees their containers. The default the page describes, ignoring sidecars, needs an order the shipped names never produce. What a cluster gets instead is the page's first option, reached by accident. The page offers that option only "If you know that you only use sidecar injecting webhooks which _don't_ reconcile Container resources", and a cluster that reached it by its names never made that check.

{{ layer(n=1, type="Bound", id="native-sidecars") }}A current change moves one injected container out of reach altogether. Native sidecar containers became stable in Kubernetes 1.33, and they are init containers that keep running. Istio's injector uses them automatically when the kubelets are 1.33 or newer: the pod's own node if it has one, and otherwise, as at admission, every node in the cluster, so one older node turns them off for every new pod{{ cite(ref="1", title="Istio Authors (2026) -- Istio sidecar injector defaults and Ambient mode overview") }}. The autoscaler's proposal for native sidecars is explicit about its default: "When the feature gate `NativeSidecar` is false VPA components will not modify native sidecars", and the gate, a switch for an early feature, is alpha and off by default{{ cite(ref="13", title="The Kubernetes Authors (2026) -- Vertical Pod Autoscaler documentation and AEP-8905") }}.

{{ layer(n=2, type="Fit", id="native-reading") }}On a current cluster, then, Istio's proxy is placed where the autoscaler does not look, and no order of names changes that. The reader seam has a second hiding place besides the order: a field the reader does not read. A webhook written to act on every container in the pod's container list misses every native sidecar, which sits in the list of init containers. The injectors that moved there did so for good reasons of their own. The audit of readers has to list the fields each one reads, as well as when it runs.

## What Each Fix Costs

<span id="def-18"></span>
<details>
<summary>Definition 18 -- Order Fix Region: each documented or available way of handling an order dependency, placed by which links it leaves unrepaired and which owners it requires to coordinate</summary>

**Definition 18** (Order Fix Region). *For a chain of mutating webhooks, the order fix region is the set of pairs (links left unrepaired, owners required to coordinate) that the available fixes produce. A fix is on the frontier when no other fix leaves fewer links unrepaired while requiring no more owners to coordinate.*

</details>

{{ layer(n=1, type="Bound", id="fix-ifneeded") }}Opting every webhook in costs nothing in coordination. Each owner sets a field in their own configuration. By Propositions 28 and 30 it repairs value links of depth one and nothing else: deeper value chains still depend on the order, match links are untouched, and conflicts remain. Its price in work is at most one extra call to each webhook in the current implementation, paid only on the admissions where something changed after that webhook ran.

{{ layer(n=1, type="Bound", id="fix-validate") }}Validating the final object is what the documentation recommends for anything that must hold. "To validate an object after all mutations are guaranteed complete, use a validating admission webhook instead"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}, and the good-practices page adds "Validate mutations before admission"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. A validating check sees the admitted object, so it catches every failure in this post that its rule describes. Those are the stale signature, the missing sidecar and the capability that should not be there. It repairs none of them. It turns a silent wrong admission into a visible rejection. That is the right trade for a requirement that must hold, and a loss of availability where some order would have met the requirement.

{{ layer(n=2, type="Fit", id="fix-namespace-selector") }}A match link can often be removed by selecting on something no mutation writes. A pod's labels can be set by a webhook in the same chain. A namespace's labels cannot, because the pod's admission does not change its namespace. An injector selected through a namespace selector is called or skipped on the first pass for a reason fixed before admission began. It has no match link to any webhook in the chain. The price is granularity: every pod in the namespace is selected alike, and a team that wanted to choose pod by pod has to choose namespace by namespace.

{{ layer(n=2, type="Fit", id="fix-self-sufficient") }}A value link can be removed by making the later webhook's work part of the earlier one. An injector that sets the pull policy on the containers it adds, as the policy webhook would, no longer depends on the policy webhook seeing them. The price is duplicated logic in two webhooks with two owners, which can drift apart, and a new coordination problem: the two must agree on the policy forever.

{{ layer(n=2, type="Fit", id="fix-one-owner") }}A chain can be removed altogether by merging it into one webhook, which applies its steps in an order its owner chose and tests. Every link inside the merged webhook is repaired by construction. The price is the largest in coordination: every team whose mutation joins it gives up its own release cycle, and the merged webhook becomes a component every team depends on. One project in the survey takes this route for the mutations written in its own language. Gatekeeper's documentation says it designs mutation so that "global idempotence" is "an emergent property of all mutators, no matter how they are configured", in a language that "always converges on a stable result"{{ cite(ref="9", title="Open Policy Agent Gatekeeper Authors (2026) -- Gatekeeper, default installation") }}. Webhooks outside it still meet the contract's two passes.

{{ layer(n=1, type="Bound", id="ambient") }}Istio also offers a mesh with no injector in it. In ambient mode, "workload pods no longer require proxies running in sidecars in order to participate in the mesh". A per-node proxy carries the secure overlay, and the layer-7 proxies, where they are needed, "run outside of application pods". The two modes "can co-exist within the same mesh"{{ cite(ref="1", title="Istio Authors (2026) -- Istio sidecar injector defaults and Ambient mode overview") }}.

{{ layer(n=2, type="Fit", id="ambient-reading") }}For a pod in an ambient namespace no webhook adds the proxy, and the order seam between the injector and the other webhooks has nothing to act on. Taking the mutation out of admission altogether is the plainest fix this post meets. Its price is a different data plane, with its own components to run and its own failure modes, and it covers only the mesh. A cluster that runs both modes has both kinds of pod, and the audit of this post still applies to every namespace that uses sidecars.

{{ layer(n=2, type="Fit", id="frontier") }}The fixes lie along one axis of coordination. Reinvocation needs none and repairs least. A namespace selector or a self-sufficient webhook needs the owners of one link to agree, and removes that link. A merged webhook needs everyone and removes every link. Validation sits off the axis, because it repairs nothing and detects everything it is told to look for. In the pairs of Definition 18, for a chain of {% katex() %}n_c{% end %} webhooks owned by as many teams: opting in leaves every match link and every inversion past the first along a chain, with no owners to coordinate; a namespace selector or a self-sufficient webhook leaves one link fewer for two owners; a merged webhook leaves none for all {% katex() %}n_c{% end %}; validation leaves every link and adds one owner, the validating check's. A team choosing among them is choosing how much of the order it will own, since the alternative is leaving the order to configuration names.

## A Fix That Reopens an Earlier Seam

{{ layer(n=2, type="Fit", id="validation-has-an-edge") }}Validation is the fix the documentation recommends, and it is a component of its own. [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) priced it as one. A validating webhook that fails closed, the default, rejects every request it matches while it cannot be reached, which is an availability edge in that post's terms, a dependency whose outage blocks admission. Built to catch a missing sidecar on every pod, it becomes a webhook that every pod waits on, the pods of the injector it checks among them.

{{ layer(n=1, type="Bound", id="validation-in-process") }}The in-process alternative removes that edge for the checks it can state. "Validating admission policies offer a declarative, in-process alternative to validating admission webhooks"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}, and their expressions see the request and the object, a parameter resource, the namespace and an authorizer. Two of this post's three failures can be stated in those terms. A pod that carries the label selecting the injector must contain the injector's container, and no container except the mesh's init container may hold NET_ADMIN. The third cannot be. A stale signature is found by recomputing the signature, which needs the signer's key or its service, and that check stays a webhook.

{{ layer(n=2, type="Fit", id="validation-reading") }}The recommended fix for the order seam therefore moves part of the problem to the assumption seam, and the part it moves is the checks that need an outside input. Those are the checks for webhooks that read outside the object, the case [A Webhook That Reads Outside the Object](#a-webhook-that-reads-outside-the-object) below takes up. A policy is free of pods, but it carries the edge the earlier post found to its parameters, a parameter object that must exist before the policy can admit anything. The cheapest complete answer is to check in-process whatever can be checked there. The one webhook that must call out then keeps a failure policy chosen for what it blocks.

## On a Real API Server

{{ layer(n=4, type="Measured", id="real-server-setup") }}Everything above rests on a model of the admission chain, so the experiment also runs the chain itself. It starts the released Kubernetes 1.37.3 API server{{ cite(ref="3", title="The Kubernetes Authors (2026) -- Kubernetes 1.37") }} as an ordinary process and registers three small webhooks. One is an injector that adds a sidecar, one a reader that stamps every container it is shown, and one an enabler that labels the pod. Each case creates one pod and reads back what the server admitted.

{{ layer(n=4, type="Measured", id="real-server-value") }}The value link behaves as Proposition 28 says. With the reader's configuration named to sort first and left to run once, the admitted pod has a stamped application and an unstamped sidecar. The reader was called once, before the sidecar existed. Opted in, the reader is called twice and stamps both. Named to sort after the injector, it stamps both in its single call.

{{ layer(n=4, type="Measured", id="real-server-match") }}The match link behaves as Proposition 30 says. A reader selected by the enabler's label and sorted first is never called, although both webhooks opt in to run again. The admitted pod carries the label and no stamp. The server calls a webhook again only if it was called once, and a webhook its selector skipped was not.

{{ layer(n=2, type="Fit", id="real-server-reading") }}These are the server's own decisions, not the model's. What the run does not test is everything a cluster adds around admission: real injectors, their timeouts and the controllers that create pods. Its job is narrower, to show that the rule the model encodes is the rule the server follows.

{{ layer(n=1, type="Bound", id="tlc-check") }}TLC, the model checker for TLA+{{ cite(ref="14", title="Yu, Y., Manolios, P. & Lamport, L. (1999) -- Model Checking TLA+ Specifications, CHARME 1999, LNCS 1703") }}, checks both sides on a specification of a value chain, with the order chosen from every permutation. Under the contract's two passes, two webhooks end at the common fixed point in every order, and three do not. In the reversed order admission stops with the last fact never added. With an orchestrator that repeats admission, the one [An Orchestrator That Iterates to the Fixed Point](#an-orchestrator-that-iterates-to-the-fixed-point) below describes, five webhooks reach the common fixed point in all 120 orders, within five admissions, over 2,688 states.

{{ layer(n=1, type="Bound", id="p-check") }}A model in the P language, a language of communicating state machines{{ cite(ref="15", title="Desai, A., Gupta, V., Jackson, E., Qadeer, S., Rajamani, S. & Zufferey, D. (2013) -- P: Safe Asynchronous Event-Driven Programming, PLDI 2013") }}, checks the mechanism behind Proposition 30. It keeps a label webhook and the injector its label selects. Both passes are in it. The first runs over every webhook whose selector matches the object at its turn. The second calls a webhook only if the first called it and the object changed after the call. The order is left to the checker. Over 2,000 schedules no webhook skipped in the first pass was called in the second. In the second schedule it explored, the checker found the pod admitted with the label and no sidecar.

## Reading the Seam in a Cluster

{{ layer(n=1, type="Bound", id="audit-annotations") }}The API server records every mutating call, and the record says which pass it was on. At the metadata audit level or higher, each call leaves an annotation with its pass, its webhook and whether it "mutated the object or not"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. An admission whose second-pass calls all say they mutated nothing ended with a pass in which no webhook changed anything.

<span id="prop-33"></span>
<details>
<summary>Proposition 33 -- A Clean Last Pass: with idempotent, opted-in webhooks and a second pass that mutates nothing, the object is a fixed point of every webhook called; it certifies nothing about one its match rules skipped</summary>

**Proposition 33** (A Clean Last Pass). *Let every webhook be idempotent and opted in, let admission run the contract's two passes, and let no call in the second pass mutate the object. Then every webhook called in the first pass that still matches the admitted object leaves it unchanged. A webhook skipped by its match rules in the first pass is not covered.*

*Proof.* Take a webhook called in the first pass, and its last call. If nothing changed the object after that call, the admitted object is the webhook's own output, and idempotence says the webhook leaves it unchanged. If something changed it afterwards, the change was made in the first pass, since the second made none. The contract then called the webhook again in the second pass, on the admitted object itself, and it did not change it. A webhook never called made no call to reason from.

</details>

{{ layer(n=3, type="Estimate", id="clean-pass-numbers") }}The model reads the audit trail of every order of every scenario under the contract. The clean last pass is a certificate in one direction only, and it fails in both of the ways a certificate can. The digest-pin chain ends at a common fixed point in five of its six orders, and only one of those five has a clean last pass. The other four are false alarms: the last pass mutated the object and finished the job. The label webhook and its injector have a clean last pass in both orders, and one of the two admitted pods is missing its sidecar. With the pull-policy webhook added, four of six orders pass clean, and three of those four pods have no sidecar.

{{ layer(n=2, type="Fit", id="what-the-trail-shows") }}The audit trail sees the calls that happened, and a match link fails by a call that did not happen. No annotation records a webhook that was skipped. The clean last pass is the best signal the trail offers for value links. For match links it gives exactly the wrong answer, because a skipped injector leaves the last pass with less to do.

{{ layer(n=1, type="Bound", id="patch-annotations") }}One level up, the trail records more than a flag. "At `Request` audit level or higher, an annotation with key `patch.webhook.admission.k8s.io/round_{round idx}_index_{order idx}` gets logged with JSON payload indicating a webhook gets invoked for given request and what patch gets applied to the request object"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. Each call's patch names the fields it wrote, by path, and the round it wrote them in.

<span id="cor-5"></span>
<details>
<summary>Corollary 5 -- What the Patch Trail Shows: a field two webhooks patch marks a conflict or override; a second-pass patch on a webhook's own fields, a link out of order; neither mark on a non-fixed point, an unrepairable link</summary>

**Corollary 5** (What the Patch Trail Shows, of Proposition 33). *Let every webhook be idempotent, take a field to be a path a patch names, so that a patch inside a container another webhook added writes a field of its own, and let each field have one writer unless two webhooks conflict or override. Read the patches of one admission under the contract's two passes. A field patched by two webhooks marks a conflict or an override. A webhook that patches in the second pass only fields no other webhook wrote acted on input written after its first call, which is an enabling link in the wrong order. An admission with neither mark whose object is not a common fixed point went through a match link, or through a dependent that runs once.*

*Proof.* A conflict or an override needs two writers of one field, which is the first mark. A dependent standing after its enabler acts in the first pass and writes its own fields there. A dependent standing before it acts in the second pass, on fields nobody else writes, which is the second mark. Without either mark, every webhook called wrote only its own fields and wrote them in the first pass, so the second pass changed nothing. By Proposition 33 every webhook called and opted in then leaves the object unchanged. A webhook that would still change it was either never called, which is Proposition 30, or called once before its enabler had acted, which is Proposition 32.

</details>

{{ layer(n=2, type="Fit", id="patch-trail-example") }}A trail of two webhooks shows the marks as an operator reads them. Let the digest pin sort before the sidecar injector, both opted in. In the first pass the pin patches `/spec/containers/0/image`, the application's tag, and the injector adds `/spec/containers/1`, the proxy. In the second pass the pin is called again and patches `/spec/containers/1/image`. That path lies inside the container the injector added, so by the corollary's reading it is the pin's own field, written only in the second pass: the mark of an enabling link in the wrong order. Swap the names and the pin patches both images in the first pass, and the second pass patches nothing. The paths name containers by index, as JSON patches do, and the reading ties index 1 to the proxy because the injector's patch added it there. A webhook that inserts a container before it shifts every later index, so a trail read across such an insertion has to match containers by name, as the model does.

{{ layer(n=3, type="Estimate", id="patch-trail-numbers") }}The model reads the patch trail of every order of every scenario. The capability policy and the mesh init container leave a contested field in both orders: the capabilities of the init container, patched by both. The digest-pin chain shows late input in five of its six orders, and four of those five converge, because late input is the second pass doing its job. The one stale signature is among them, so late input warns without deciding. The label webhook and its injector have no mark in either order, and one of the two pods is missing its sidecar. With the pull-policy webhook added, three of six orders leave no mark and no sidecar.

{{ layer(n=2, type="Fit", id="what-the-patches-add") }}The patches sort the seams this post has named into three kinds. A conflict announces itself as a contested field, and the two owners can be found from the configurations in the annotation. An enabling link in the wrong order shows as late input, which is benign when the chain is short enough for the contract and a warning when it is not. A match link leaves no mark at all, here as in the flags. The trail is the cheap check for the first two, and a second admission, described next, remains the only check for the third.

{{ layer(n=1, type="Bound", id="dry-run-again") }}The test that does see a match link is a second admission. [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) used a dry-run creation to test a webhook's own pods. The same request tests an order, if it creates a copy of a pod that was already admitted. A dry run passes through admission without being persisted, and it reaches every webhook whose configuration declares no side effects, or none on dry runs{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}.

<span id="prop-34"></span>
<details>
<summary>Proposition 34 -- A Second Admission Decides: a second admission of the admitted object, in any order, is patched exactly when the object is not a common fixed point; the object it returns shows that only for inflationary webhooks</summary>

**Proposition 34** (A Second Admission Decides). *Admit an object, and then submit the admitted object for admission again, through the same webhooks in any order. Some webhook patches the object during the second admission if and only if the admitted object is not a common fixed point. If the webhooks are inflationary, the object the second admission returns differs from the admitted one exactly then. Otherwise it need not, since a later writer can restore what an earlier one changed.*

*Proof.* If it is a common fixed point, the first webhook of the second admission either does not match it or leaves it unchanged. By induction so does every webhook after it, since each sees the same object. If it is not, some webhook that matches it would change it. Either an earlier webhook in the second admission has already changed the object, or that webhook's turn comes with the object unchanged. In the second case its match rules select it, and it changes it. One pass decides it, so the reinvocation policy plays no part. If the webhooks are inflationary, a patch only adds, and nothing removes what another wrote, so whatever the second admission adds is still there when it returns. Two webhooks that set one field to values of their own show that the condition is needed. The admitted object holds the later writer's value, the earlier writer changes it in the second admission, and the later writer changes it back.

</details>

{{ layer(n=3, type="Estimate", id="readmission-numbers") }}In the model the second admission's patches agree with the fixed-point verdict in every order of every scenario, whatever order the second admission itself runs in. Its one-pass argument makes that a proof, and the enumeration only confirms it. The returned object is a weaker witness, and two pairs show it: the capability policy with mesh init, and two webhooks that each write the same annotation. A second admission in the cluster's own order returns each admitted object unchanged, in both orders, though neither is a common fixed point. In both pairs one webhook removes what the other wrote. For the label webhook and its injector, the second admission of the pod without a sidecar sees the label already set. The injector matches it on the first pass of the second admission and adds the sidecar.

{{ layer(n=2, type="Fit", id="running-the-test") }}On a cluster the test is a dry-run creation of a copy of an admitted pod, with server-set fields removed, read in the audit record this section began with. Any call marked as having mutated the object is a webhook that would still change the pod. Comparing the returned spec field by field with the original is a cheaper reading, and it is exact only when the webhooks are inflationary. The first admission's patch trail says where they are not: a field written by two webhooks, Corollary 5's contested field, is where a comparison can come back clean while the patches do not. It is the documented requirement on the set, "every individual mutating webhook should be able to run on an object without making additional changes", turned into a request an operator can send. Repeated across the workloads that matter, after each change to the set of webhook configurations, it is the check the set has no owner to run.

{{ layer(n=1, type="Bound", id="dry-run-reaches") }}The test can reach every webhook in the survey. Each of the thirteen declares no side effects, or none on dry runs for Kyverno's, as the v1 API requires of every webhook. A dry run then goes to all of them rather than failing for want of a webhook that cannot be dry-run{{ cite(ref="10", title="Project authors (2026) -- default installations of nine further webhooks") }}{{ cite(ref="1", title="Istio Authors (2026) -- Istio sidecar injector defaults and Ambient mode overview") }}{{ cite(ref="7", title="Linkerd Authors (2026) -- Linkerd, proxy injector defaults") }}{{ cite(ref="8", title="HashiCorp (2026) -- Vault on Kubernetes, agent injector defaults") }}{{ cite(ref="9", title="Open Policy Agent Gatekeeper Authors (2026) -- Gatekeeper, default installation") }}. A cluster built from these projects can run the documented requirement on the set as an ordinary request.

## An Orchestrator That Iterates to the Fixed Point

{{ layer(n=2, type="Fit", id="orchestrator-idea") }}A loop outside admission can supply the passes the contract does not. That is the kind of controller the autonomic computing program proposed. Kephart and Chess described systems that manage themselves toward objectives an administrator sets{{ cite(ref="16", title="Kephart, J.O. & Chess, D.M. (2003) -- The Vision of Autonomic Computing, IEEE Computer 36(1)") }}, as [Two Setpoints for One Number](@/blog/2026-11-01/index.md) quoted them. Here the objective is an object every webhook agrees with.

{{ layer(n=1, type="Bound", id="dry-run") }}The documented mechanism for it is the dry run described above. A dry-run request runs admission and persists nothing. A webhook "must explicitly indicate that it will not have side-effects when run with `dryRun`, or the dry-run request will not be sent to the webhook and the API request will fail instead"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. An orchestrator can submit an object as a dry run, take the admitted object, and submit that again, until admission no longer changes it, and then create it for real.

<span id="prop-35"></span>
<details>
<summary>Proposition 35 -- Iteration Reaches the Fixed Point: with idempotent, inflationary webhooks, repeated admission reaches a common fixed point within as many admissions as there are things the webhooks add</summary>

**Proposition 35** (Iteration Reaches the Fixed Point). *Let every webhook be idempotent and inflationary, adding to the object and never removing, with value or match links whose conditions are the presence of what an earlier webhook added. Iterate admission, each admission the contract's passes, feeding each admitted object into the next. Every admission that does not end at a common fixed point adds to the object. A common fixed point is reached within as many admissions as there are things the webhooks can add, {% katex() %}n_c{% end %} when each adds one.*

*Proof.* If an admitted object is not a common fixed point, some webhook that matches it changes it. Its match condition is the presence of something already added, which no later call removes. It therefore matches throughout the next admission's first pass, where it is called and adds to the object. The object only grows, and it can grow at most once for each thing the webhooks can add; in the terms of lattice theory, it climbs a finite lattice whose height is the number of such things. The growth therefore stops within that many admissions, at an object no webhook changes. Tarski showed that monotone maps on a complete lattice have fixed points{{ cite(ref="17", title="Tarski, A. (1955) -- A lattice-theoretical fixpoint theorem and its applications, Pacific Journal of Mathematics 5(2)") }}, and the iteration climbs to one.

</details>

{{ layer(n=3, type="Estimate", id="orchestrator-numbers") }}The model runs the orchestrator over every order of value chains of three to seven webhooks. It reaches the fixed point in every order, at 2.1 times the webhook calls of a single admission for three webhooks and 3.1 times for seven, the creation included.

<details>
<summary>The numbers in full</summary>

{{ layer(n=3, type="Estimate", id="orchestrator-numbers-full") }}The object reaches the fixed point in every order, after 1.17 admissions on average at three webhooks and 2.24 at seven, with at most four. The orchestrator cannot see that moment. It learns it only when a dry run returns the object unchanged, and then it still has to create the object for real. Counting that confirming dry run and the creation, it makes 3.17 admissions on average at three webhooks and 4.24 at seven. At seven webhooks that is 43.4 webhook calls on average, against 14.0 for one admission. A chain of four match links reaches the fixed point in one admission in one order of 24. There the object needs 2.5 admissions on average and at most 4, and the orchestrator makes 4.5.

</details>

{{ layer(n=2, type="Fit", id="orchestrator-stop") }}The stopping rule is exact under Proposition 35's conditions. When webhooks only add, an unchanged object is a common fixed point, because every webhook that matches it was called on it and added nothing. Two webhooks that write one field differently break the rule. The second dry run hands their object back unchanged, since the second writer restores what the first one changed. The orchestrator then creates an object that one of them would change. Only the audit record of that dry run shows the difference, with both calls marked as having mutated the object.

{{ layer(n=2, type="Fit", id="orchestrator-price") }}Its price is latency and a step outside the contract. Each admission is a request through every webhook, so at seven webhooks the orchestrator costs about three times the calls of one admission. The dry runs also come before the object exists, so the request waits for every one of them before anything is stored. It also needs every webhook to be dry-run safe, which the contract requires already, since a webhook that is not fails the request.

{{ layer(n=2, type="Fit", id="orchestrator-seams") }}The orchestrator has seams of its own. It reads what admission returns, which the webhooks' order shapes, and where conflicting writers meet there is no fixed point to reach. There it can only report, and only if it reads the audit record. It acts on the objects it submits, and a pod a ReplicaSet, the controller that creates a Deployment's pods, creates never passes through it. It has to act on the template instead, which a deployment tool then sees as drift. And it runs on the time scale of client requests, outside the API server's own two passes, where the contract leaves the work. Kephart and Chess named the requirement: knowing how local behavior maps to global behavior is necessary for designing such a system, and not sufficient{{ cite(ref="16", title="Kephart, J.O. & Chess, D.M. (2003) -- The Vision of Autonomic Computing, IEEE Computer 36(1)") }}. Here the mapping is the chain the webhooks form, which no single configuration records.

## A Webhook That Reads Outside the Object

{{ layer(n=2, type="Fit", id="outside-lead") }}A digest pin asks the registry what a tag points to now, so one template admitted at different times can run two images under one ReplicaSet. With ten replicas and a tag that moves weekly, that happens within 30 days with probability 0.976. No second admission of a pod can see the mix. The check that finds it compares the digests running under one ReplicaSet.

<details>
<summary>The section in full</summary>

{{ layer(n=2, type="Fit", id="outside-input") }}Every result so far treats a webhook as a function of the object it is given. A digest pin is the common exception. To replace an image tag with a digest it asks the registry what the tag points to now, and the answer depends on when it asks.

{{ layer(n=1, type="Bound", id="images-mix") }}The Kubernetes documentation names the problem a digest solves. "When using image tags, if the image registry were to change the code that the tag on that image represents, you might end up with a mix of Pods running the old and new code." It then names the tool this post has modeled: "There are third-party admission controllers that mutate Pods (and PodTemplates) when they are created, so that the running workload is defined based on an image digest rather than a tag"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, images and in-place resize, kubernetes.io") }}.

{{ layer(n=2, type="Fit", id="pods-or-templates") }}The parenthesis carries a seam. Pinned in the pod template, once, when the Deployment is admitted, every pod the ReplicaSet makes runs the same digest until the next rollout. Pinned in each Pod as it is created, every pod resolves the tag at its own creation. A ReplicaSet creates pods at different times, to replace pods lost with their nodes and to scale up. After the tag moves, the next replacement resolves a new digest, and the mix of versions the pin was meant to prevent comes back through the pin. The same template, admitted at two times, gives two objects.

{{ layer(n=1, type="Bound", id="mix-law") }}With pods replaced at rate {% katex() %}r{% end %} and the tag moving at rate {% katex() %}\lambda{% end %}, both at random, the ReplicaSet runs two images once a replacement follows a tag move. The wait is the sum of two exponential times, with mean {% katex() %}1/\lambda + 1/r{% end %}, and the probability that it has happened within a horizon {% katex() %}H{% end %} is {% katex() %}1 - (r e^{-\lambda H} - \lambda e^{-r H})/(r - \lambda){% end %}. When the two rates are equal the limit of the same expression is {% katex() %}1 - (1 + rH)\,e^{-rH}{% end %}.

{{ layer(n=3, type="Estimate", id="mix-numbers") }}Take ten replicas whose nodes fail every 30 days on average, the rate [The Guarantee Nobody Breaks](@/blog/2026-11-22/index.md) used, so that a pod is replaced every three days. With a tag that moves weekly the ReplicaSet runs two images after 10 days on average, and within 30 days with probability 0.976. With a tag that moves monthly it takes 33 days, and 0.591 within 30.

{{ layer(n=3, type="Estimate", id="mix-numbers-slow") }}Even a tag that moves every 90 days gives 0.259 within 30 days and 0.619 within 90. Three replicas, replaced less often, take 17 days with a weekly tag and reach 0.866 within 30.

{{ layer(n=1, type="Bound", id="kyverno-autogen") }}Kyverno, whose image rules are a common way to pin, makes the choice between the two by default. Its policy type for images can rewrite tags to digests, which its documentation recommends "to avoid mutable tags"{{ cite(ref="11", title="Kyverno Authors (2026) -- ImageValidatingPolicy, Kyverno v1.19 and the auto-gen documentation") }}. A policy written for pods is also generated for every pod controller Kyverno supports, so that it reaches the controllers' templates. The generator gives up when the policy selects objects by label, excludes anything, or names particular resources. The policy then applies to pods alone{{ cite(ref="11", title="Kyverno Authors (2026) -- ImageValidatingPolicy, Kyverno v1.19 and the auto-gen documentation") }}.

{{ layer(n=2, type="Fit", id="selector-brings-mix") }}So whether a digest rule pins templates or pods turns on whether its match block uses an object selector, the same field that makes a match link in this post. A rule narrowed to labeled pods, a reasonable way to roll a policy out carefully, falls back to pinning pods one at a time. The ReplicaSets it covers then drift into the mix the rule was written to prevent, at the rates above, and every admission along the way is correct.

{{ layer(n=2, type="Fit", id="readmission-and-registry") }}A second admission of the pod cannot see this drift. A pin leaves an image that already carries a digest alone. A dry-run admission of any admitted pod therefore changes nothing, and every pod is a common fixed point on its own. The mix lives between pods: in what one ReplicaSet made at different times, from one template and two answers from the registry. A check of one admitted object, however exact, passes on each of them. The check that finds it compares the digests running under one ReplicaSet.

</details>

## A Writer Outside the Chain

{{ layer(n=2, type="Fit", id="resize-lead") }}A mutating webhook that watches pods sees their creation and their updates, and not their in-place resizes, which go through the resize subresource, a separate API path for changing a running pod's resources. A ceiling a webhook enforces at creation therefore does not hold for the pod as it runs unless its rules name that subresource.

<details>
<summary>The section in full</summary>

{{ layer(n=1, type="Bound", id="resize-subresource") }}Admission settles the object at creation, and some writers change it later through a door the chain does not watch. A webhook's rule that names a resource does not cover its subresources: a rule that matches everything "matches all resources, but not subresources"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. An in-place resize of a running pod is a write "targeting the Pod's `resize` subresource"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, images and in-place resize, kubernetes.io") }}. A mutating webhook that watches pods sees their creation and every update, and none of their resizes.

{{ layer(n=2, type="Fit", id="resize-reading") }}That matters most for the writer [Two Setpoints for One Number](@/blog/2026-11-01/index.md) followed, the vertical autoscaler, whose in-place modes resize running pods. A webhook that enforces a ceiling on container resources at creation is a reader of what the autoscaler writes, and a resize reaches the pod without passing it. The ceiling holds for the pod as admitted and not for the pod as it runs. The fix is one more entry in the rules, the resize subresource of pods, which Gatekeeper's validating configuration already lists. The general lesson is narrower than the order seam and older than it: a webhook guards the requests its rules name, and a subresource is a different request.

</details>

## Where This Sits Among Known Results

{{ layer(n=2, type="Fit", id="new-and-borrowed") }}Sorted by origin, Proposition 35 is Tarski's fixed point reached by iteration on a finite lattice{{ cite(ref="17", title="Tarski, A. (1955) -- A lattice-theoretical fixpoint theorem and its applications, Pacific Journal of Mathematics 5(2)") }}, and Proposition 29 counts with the Eulerian numbers{{ cite(ref="6", title="Graham, R.L., Knuth, D.E. & Patashnik, O. (1994) -- Concrete Mathematics, 2nd ed., Section 6.2, Addison-Wesley") }}. Proposition 27 carries over to webhooks what earlier posts of this series found for merges and repairs. Proposition 28 is the bound of iterative data-flow analysis read for webhooks: Kam and Ullman showed that passes over the nodes in a fixed order reach the fixed point in one pass more than the most back edges on any path, and an inversion here is such a back edge{{ cite(ref="18", title="Kam, J.B. & Ullman, J.D. (1976) -- Global Data Flow Analysis and Iterative Algorithms, Journal of the ACM 23(1); and Kulkarni, P.A., Whalley, D.B., Tyson, G.S. & Davidson, J.W. (2009) -- Practical exhaustive optimization phase order exploration and evaluation, ACM TACO 6(1)") }}. Propositions 30, 31, 32, 33 and 34, with Corollary 5, are new as far as the search went. They count passes, name the link no pass repairs, settle conflicts and give the tests a single request can run.

## The Same Seam in Another Domain

{{ layer(n=1, type="Bound", id="rewriting") }}Term rewriting asked the same question long before admission did: when rules apply in any order, is the result the same? Newman's lemma gives the classical answer for systems that always terminate. If every pair of one-step rewrites from a common term can be brought back together, so can any two rewrite sequences, and every term has a single normal form{{ cite(ref="19", title="Newman, M.H.A. (1942) -- On theories with a combinatorial definition of 'equivalence', Annals of Mathematics 43(2), 223-243") }}. Admission departs from that setting in two places. Its rewriting stops after a fixed number of passes, whether or not anything is left to rewrite. A rule can also be removed from the system by the term it would rewrite.

{{ layer(n=1, type="Bound", id="garg") }}The nearest recent result is a paper by Garg and Garg. It computes the least fixed point of several monotone inflationary functions that overwrite one another's output, and proves convergence under three relaxations of synchronization, the first being interleaving with fair scheduling. The paper sets itself against chaotic iteration, which merges with joins, and against asynchronous methods that assume contractions{{ cite(ref="20", title="Garg, V.K. & Garg, R. (2026) -- Computing Least Fixed Points with Overwrite Semantics in Parallel and Distributed Systems, arXiv 2602.10486") }}. Both of the paper's conditions, a fair schedule and functions that only add, fail in admission, in different scenarios. The reinvocation contract is a bounded schedule rather than a fair one, which is why a chain of depth two fails. The capability policy removes what another webhook adds, so it is not inflationary, which is why that pair has no fixed point.

{{ layer(n=1, type="Bound", id="phase-ordering") }}Compilers have met the sequential case for decades, as the phase ordering problem. Kulkarni and three coauthors enumerated every order of the fifteen optional optimization phases of one compiler. Their framing is this post's in another vocabulary: optimization phases "interact with each other by enabling and disabling opportunities for other phases to be applied". They call phases "active when they produce changes to the program representation", and a phase "dormant if it could not find any opportunities to be successful when applied"{{ cite(ref="18", title="Kam, J.B. & Ullman, J.D. (1976) -- Global Data Flow Analysis and Iterative Algorithms, Journal of the ACM 23(1); and Kulkarni, P.A., Whalley, D.B., Tyson, G.S. & Davidson, J.W. (2009) -- Practical exhaustive optimization phase order exploration and evaluation, ACM TACO 6(1)") }}.

{{ layer(n=1, type="Bound", id="vpo-iterates") }}Three of their observations mark where admission departs. Their compiler "iteratively applies optimization phases until there are no additional changes made to the program by any phase", so it always ends at a fixed point. Its space of orders "is acyclic since no phase in VPO undoes the effect of another", VPO being the compiler they studied, so it has no conflicts. And "some optimization phases are inherently independent", which is the commuting case. In their table of the benchmark functions that were executed, the longest sequence of active phases any one function needs is 44 long{{ cite(ref="18", title="Kam, J.B. & Ullman, J.D. (1976) -- Global Data Flow Analysis and Iterative Algorithms, Journal of the ACM 23(1); and Kulkarni, P.A., Whalley, D.B., Tyson, G.S. & Davidson, J.W. (2009) -- Practical exhaustive optimization phase order exploration and evaluation, ACM TACO 6(1)") }}.

{{ layer(n=2, type="Fit", id="phase-ordering-reading") }}In this post's terms an audit annotation's mutated flag is the active or dormant mark, and a conflict is a phase that undoes another. The compiler's loop is admission with as many passes as the chain needs: 44 for that function, two for a pod. The difference that matters most is the selector. A dormant phase stays in the compiler's schedule and is tried again after the code changes, since "not all optimization phases are successful at all levels and in all positions". A webhook its selector skipped in the first pass leaves the schedule for good. The compiler's question was which order gives the best code. Admission's is which orders give a correct object, and its answer is bounded by two passes and by who is called at all.

{{ layer(n=2, type="Fit", id="what-is-new-here") }}What this post adds to that line is narrow, and specific to a contract in wide use. It counts the passes an order needs, and from that the share of orders a two-pass contract covers. A second result names a kind of link that no number of passes repairs, because the schedule decides who is called from the object being scheduled. The last turns the documented requirement on the set into a test that one request can run.

## What the Documentation Could Say

{{ layer(n=2, type="Fit", id="what-docs-could-say") }}The reinvocation section could say what a second pass is for and where it stops. It repairs a webhook that has an opinion about what one later plugin added. It does not repair two such steps in a row, or a webhook whose selector matches only after another webhook's change. One sentence would cover the second case: a webhook skipped by its match rules on the first pass is not called on any later one. The API server behaves this way on purpose, and only the documentation is silent about it.

{{ layer(n=1, type="Bound", id="vpa-line") }}The vertical autoscaler's documentation has the right warning and one sentence that is out of date. "The VPA admission controller is an admission webhook. If you add other admission webhooks to your cluster, it is important to analyze how they interact and whether they may conflict with each other. The order of admission controllers is defined by a flag on API server"{{ cite(ref="13", title="The Kubernetes Authors (2026) -- Vertical Pod Autoscaler documentation and AEP-8905") }}.

{{ layer(n=1, type="Bound", id="the-flag") }}The flag no longer sets an order: the admission controllers reference says that additional plugins are enabled with a command-line flag of the API server and that "order doesn't matter"{{ cite(ref="2", title="The Kubernetes Authors (2026) -- Kubernetes documentation: admission control, kubernetes.io") }}. Webhooks run in no order the documentation promises, and in the order of their configuration names in the current implementation. The analysis it asks for is the one in this post, and a pointer to the second-admission test would let a reader run it.

## The Binding Constraint, in Sequence

[The Constraint Sequence Framework](@/blog/2025-12-27/index.md) orders constraints by which one binds first, so that work goes first to the constraint that limits the system now. A shared order binds at the first admission after a change to the set of webhooks, with no load, failure or maintenance needed. It binds silently, so it is found by whoever needs the field that is wrong. Check the match links first, once per webhook selected by a pod label, since no setting repairs them. Then the readers that run once, which fail as match links fail and are repaired by one field in their own configuration. Then the conflicts, once per pair of owners who write the same field, remembering that the one that opts in wins. Then the value chains deeper than one.

## Falsification Criteria

Each criterion names an observation on a real cluster that would refute this post, with the prediction the model makes for it. The order of webhooks can be changed on a test cluster by renaming their configurations, which is how the current implementation sorts them.

**F47 (idempotence is the weakest).**
- *Condition:* two idempotent mutating webhooks with a conflict on one field, such as a policy that removes every capability and an injector that adds one to its own container, admitted under both orders.
- *Prediction:* the admitted pod differs between the two orders and each order admits without an error. A second admission of either pod returns it unchanged, while its audit record marks both webhooks as having mutated it.
- *Refuted if:* both orders admit the same pod, or the admitted pod is one neither webhook would change.

**F48 (one pass per inversion).**
- *Condition:* an enabling chain of depth two through value links, all opted in, with the chain reversed in the order.
- *Prediction:* the admitted object is not a common fixed point; with the chain in order, it is.
- *Refuted if:* the reversed chain is admitted at a common fixed point with no change to the webhooks.

**F49 (a match link is never repaired).**
- *Condition:* a webhook that sets a pod label and a webhook selected by that label through its object selector, both opted in, with the selected webhook first in the order.
- *Prediction:* the selected webhook is not called, no audit annotation records it, and the admitted pod carries the label without the selected webhook's change.
- *Refuted if:* the selected webhook is called during the same admission.

**F50 (a clean last pass misses a match link).**
- *Condition:* the cluster of F49, with audit at the Metadata level.
- *Prediction:* the audit trail of the admission records no call to the selected webhook, and no annotation for round 1, the second pass, since rounds count from 0, reports a mutation, yet a second admission of the admitted pod is patched, so the pod is not a common fixed point.
- *Refuted if:* the audit trail records a call to the selected webhook or a round-1 mutation, or the second admission leaves the pod unchanged.

**F51 (a second admission decides).**
- *Condition:* a dry-run creation of a copy of an admitted pod, in a namespace and under an identity the webhooks treat as they treated the original. Every webhook declares no side effects, or none on dry runs.
- *Prediction:* the dry run's audit record marks some call as having mutated the object exactly when some matching webhook would change the admitted pod; when no field is written by two webhooks, the returned spec differs from the original exactly then too.
- *Refuted if:* no call is marked for a pod a webhook would still change, a call is marked for a common fixed point, or, with no contested field, the returned spec disagrees with the audit record.

**F52 (once is a match link).**
- *Condition:* an enabling chain of two through a value link, the dependent left to run once, and its configuration name sorting before its enabler's.
- *Prediction:* the dependent is called once, before its enabler acts, and the admitted object is not a common fixed point; opted in, the same order converges.
- *Refuted if:* the dependent that runs once is called again in the same admission, or the object is admitted at a common fixed point.

**F53 (the writer called again wins).**
- *Condition:* two mutating webhooks that set one annotation to different values, one opted in and one running once, admitted under both orders of their configuration names.
- *Prediction:* the opted-in webhook's value is admitted in both orders.
- *Refuted if:* the admitted value follows the order, with the value of the webhook that runs once admitted when it sorts last.

**F54 (what the patch trail shows).**
- *Condition:* the clusters of F47, F48 and F49 with audit at the Request level.
- *Prediction:* the conflict leaves one field patched by both webhooks; the reversed value chain leaves a round-1 patch on its dependent's own fields; the match link leaves no round-1 patch and no annotation for the selected webhook.
- *Refuted if:* the match-link admission records a patch by the selected webhook, or the conflict leaves no field patched by two webhooks.

**F55 (a writer outside the chain).**
- *Condition:* a mutating webhook whose rules cover pod creations and updates and which caps the CPU each container requests, and an in-place resize of a running pod above the cap through the resize subresource.
- *Prediction:* the webhook is not called, no audit annotation records it, and the resize is applied above the cap.
- *Refuted if:* the webhook is called for the resize.

**F56 (the autoscaler's own webhook).**
- *Condition:* the vertical autoscaler's admission controller and Istio's injector at their shipped names, in a cluster whose every kubelet is 1.33 or newer, with a VerticalPodAutoscaler for an injected workload.
- *Prediction:* the autoscaler's annotation of observed containers omits the proxy, which sits among the init containers, and the proxy's resources stay as Istio set them.
- *Refuted if:* the autoscaler sets the proxy's resources with its native-sidecar feature gate off.

**F57 (iteration reaches the fixed point).**
- *Condition:* a test cluster with a chain of mutating webhooks known to be idempotent and inflationary, in an order a single admission does not complete. An object is submitted repeatedly as a dry run.
- *Prediction:* each dry run that is not at a common fixed point adds to the object, and within as many dry runs as there are things the webhooks add the object stops changing.
- *Refuted if:* repeated dry runs keep changing the object past that count, or stop at an object that one of the webhooks still changes.

**F58 (published webhooks run once).**
- *Condition:* the mutating webhooks on Pod creation that published Helm charts install at their defaults.
- *Prediction:* most keep the default reinvocation policy and run once: 33 of 41 in the thousand most starred charts, and ten of the thirteen surveyed by hand.
- *Refuted if:* a census of widely installed charts finds most mutating webhooks on Pod creation opting in to run again.

## The Ledger of What Correct Parts Share, Continued

**A shared order**

*Seam:* one object, which every webhook that matches it must leave unchanged after admission, and whose final state an order nobody chose decides.

*Belief:* every mutating webhook is idempotent, so admission produces the same object in any order.

*Mechanism:* webhooks run in an order nobody promises; a webhook that opts in gets one more call if the object changes after it; a webhook its match rules skip on the first pass is never called.

*Size:* two for a webhook that runs once. A reader left at the default and an injector named after it miss the sidecar together, and neither does alone. For webhooks that opt in, two passes repair a single inversion, so by Proposition 28 the failure needs a chain of depth two inverted at both links. That is three webhooks, and each pair of them, in the order it inherits, converges.

*Law:* Proposition 27: idempotence implies none of commuting, convergence or a common fixed point. Proposition 28: an order of a value chain needs one pass plus its inversions, so two passes cover depth one. Proposition 29: the share of orders that converge is {% katex() %}(2^{n_c} - n_c)/n_c!{% end %} under the contract. Proposition 30: a match link is never repaired, and the share is at most {% katex() %}1/(\eta + 1)!{% end %}, reached with passes enough; a mutating admission policy has the same contract, read from its documentation. Proposition 31: in a conflict the last opted-in writer wins. Proposition 32: a member that runs once fails as a match link fails. Proposition 33: a clean last pass certifies only webhooks that were called. Corollary 5: the patch trail marks conflicts and late input and stays silent on match links. Proposition 34: a second admission's patches decide, and its returned object does only for inflationary webhooks. Each is tagged L1 · Bound.

*Gap:* Proposition 27: idempotence holds in every order and implies no agreement between orders. Proposition 29: at the contract's two passes the share of orders that converge falls from 83% at three webhooks to 2.4% at seven. The mean passes needed grows by half a pass per webhook.

*Intervention:* typed claims and twelve falsification criteria; the binding constraint sequenced as webhooks are added. Proposition 35: an orchestrator that iterates dry-run admission reaches a common fixed point within as many admissions as there are things the webhooks add. Here that is one per webhook, at about three times the calls of one admission at seven webhooks. It can only detect conflicting writers, and it cannot reach pods a controller creates.

*Bill:* a signed pod admitted with a stale signature in one order of six. A pod admitted with its injection label and no sidecar in half of all orders, with a clean audit trail. A capability policy that holds or fails by the names of two configurations. At their default settings, Istio's injector missing the container Vault's injector adds whenever Vault's release name sorts after it. A Kyverno digest pin that pins Istio's proxy and leaves Linkerd's tag at the projects' default names. And a security mutation that keeps the default and loses, in every order, to any injector that opts in.

## What This Post Did Not Claim

**Reversal condition.** The advice of this post is to find every link and conflict in a chain and remove the ones the contract cannot repair. It reverses where an order dependency is deliberate, as for a final webhook meant to override every other on one field. There the dependency is a design, and the price is that it holds only while that webhook's configuration name keeps it last.

### What Is Not Claimed

The scenario counts, the shares and the audit-trail counts come from a model of one set of webhooks. Propositions 27 to 34 do not depend on those numbers. It is not claimed that admission webhooks, the reinvocation policy or mutating admission policies are badly designed. Each does what its documentation says, and the documentation tells webhook authors not to rely on order. Nor is it claimed that any particular product uses a label-selected injector together with a webhook that sets its label. The pairing is the structure, and the model is not a survey. The survey of thirteen projects reads their shipped defaults, which operators often change, and it is not a census of clusters.

One question is left open on purpose. [A Webhook That Reads Outside the Object](#a-webhook-that-reads-outside-the-object) treats one webhook that asks the registry, the digest pin. Other webhooks that call a service, such as a signer that asks a key service, add inputs of their own, and the model does not compute them. [When a Chain Ends in a Built-In Plugin](#when-a-chain-ends-in-a-built-in-plugin) computes the built-ins for the plugins the model writes as facts. Other built-ins enter the same way, as members placed first in every pass.

### Where Each Claim Holds

The claims of this post leave their conditions in four recurring ways, and each is listed in full in the drawer below with its assumption and failure mode.

**Webhooks that are not functions of the object.** A webhook that reads the time, a registry or the requesting user can admit different objects even in one order. One that removes or rewrites what another added breaks the monotone climb toward a fixed point, and writers that merge lists can leave a value no single writer chose.

**Names and settings that move the order.** On a real cluster the order is fixed by configuration names, so one cluster admits a given chain correctly every time or never. A renamed release, a reader that opts in, or a rule that skips a container moves which containers a reader sees. Istio's native sidecars and the autoscaler's gate decide whether the autoscaler sees the proxy.

**A contract that may change.** The contract promises no order between policies and webhooks, and the ordering setting proposed for the next release can put manifest-based webhooks last or sort them by name. Either change moves every link this post counts.

**What the record and the dry run miss.** A JSON patch addresses list items by index, so an inserted container shifts the paths in the patch trail. A webhook that branches on the operation or the user can treat a dry-run copy differently, and objects created by controllers bypass a dry-run orchestrator.

<details>
<summary>Every claim, with its assumption and failure mode, in the order the post derives them</summary>

**Claim.** Idempotence of each webhook implies none of the properties the set needs.
- *Assumption:* the webhooks are deterministic functions of the object.
- *Failure mode:* a webhook that reads anything outside the object, such as the time, a registry or the requesting user, is not a function of the object. Its admitted output can differ even in one order.

**Claim.** An order needs one pass plus its inversions.
- *Assumption:* each webhook in the chain writes only its own part, computed from what its enabler wrote, settling once its enabler has and never undoing it, and every webhook opts in.
- *Failure mode:* a webhook that runs once cannot be repaired by a later pass at all, so its link needs the enabler to stand first, as for a match link.

**Claim.** The share of orders that converge.
- *Assumption:* every order equally likely.
- *Failure mode:* on a real cluster the order is fixed by configuration names, so the share prices how names are chosen; one cluster admits a given chain correctly every time or never.

**Claim.** A match link is never repaired.
- *Assumption:* the contract as documented, which promises a further call only after an initial one, and the current implementation, which never makes a first call on the second pass.
- *Failure mode:* a future implementation that called newly matching webhooks on a later pass would repair a match link once, as reinvocation repairs a value link; it is not documented.

**Claim.** On the released API server, a reader that runs once misses a sidecar added after it, opted in it does not, and a reader its selector skipped is never called again.
- *Assumption:* Kubernetes 1.37.3's own API server with three local webhooks, configuration names chosen to set the order.
- *Failure mode:* no real injector, timeout or controller; the run checks the server's rules, not a cluster's mix of webhooks.

**Claim.** In the current implementation a mutating admission policy that enables a webhook converges in one pass, and a webhook that enables such a policy needs the policy to opt in.
- *Assumption:* the plugin order of the current API server: built-in plugins, then mutating policies, then mutating webhooks.
- *Failure mode:* the contract promises no order between policies and webhooks, so a later implementation may change it; the worst case the contract allows needs two passes in either direction.

**Claim.** A manifest-based mutating webhook under the default order runs before every webhook configured through the API.
- *Assumption:* the feature as its design document describes it for 1.36 and 1.37, beta and on by default since 1.37, and an operator who has placed configurations in files on disk.
- *Failure mode:* the ordering setting the design proposes for the next release can put such webhooks last or sort them by name, which moves every link this post counts.

**Claim.** A chain of n webhooks that ends in a built-in plugin converges within two passes in one order of n!.
- *Assumption:* the current implementation, which runs the built-in mutating plugins first in every pass and runs a second pass after any webhook change; every webhook opted in; value links.
- *Failure mode:* a built-in that writes what a webhook reads stands in order and costs nothing; a contract that ran built-ins after the webhooks would reverse both cases.

**Claim.** In a conflict on one field, the last writer in the order among those that opt in wins.
- *Assumption:* each writer sets the field to one value of its own and changes it on every call that finds another value; the contract's two passes, as the current implementation runs them.
- *Failure mode:* a writer whose value depends on what it finds, such as one that merges lists instead of replacing them, can leave a value no single writer chose. A contract that ran a third pass would hand the field back to whichever writer the third pass called last.

**Claim.** At their default settings, Istio's injector does not see a container Vault's injector adds when Vault's release name sorts after Istio's configuration.
- *Assumption:* the default installations (Istio runs once, Vault sets no reinvocation policy) and the current implementation's sort by configuration name; "seeing" stands for whatever Istio's single run does to the containers it finds, which Istio documents for probes.
- *Failure mode:* whether a missed container matters depends on what Istio would have done to it; a release name that sorts first, or Istio's documented opt-in, removes the gap.

**Claim.** A member of a value chain that runs once fails as a match link fails. The share of orders that converge under two passes follows the formula of Proposition 32.
- *Assumption:* every webhook idempotent and inflationary, value links, every member after the last one that runs once opted in, every order equally likely.
- *Failure mode:* a member that runs once but acts on its first call whatever it finds, rewriting what it later sees again, is not a dependent in this sense. On one cluster the order is fixed by names, so the share prices the choice of names, as for Proposition 29.

**Claim.** A reader of every container that runs once can act only on the containers of injectors whose configurations sort before its own.
- *Assumption:* the projects' default configuration and release names, the reinvocation policies the survey read, and readers that act on every container the pod has when they are called, as their documentation describes.
- *Failure mode:* a renamed release or configuration moves the line; a reader whose rule or annotation skips a container leaves it alone in either order; and a missed container matters only if it needed what the reader adds.

**Claim.** Seven to eight in ten mutating webhooks on Pod creation in published charts run once.
- *Assumption:* the thousand most starred Helm charts on Artifact Hub rendered at their defaults.
- *Failure mode:* webhooks registered at run time, Kyverno's among them, are not seen, and an operator can opt any webhook in.

**Claim.** At the shipped names the vertical autoscaler's webhook runs after every surveyed injector, so it manages injected containers, and it does not touch Istio's native sidecars.
- *Assumption:* the configuration names of the survey's defaults, the server's sort by configuration name, Istio's automatic native sidecars when every kubelet is 1.33 or newer, and the autoscaler's native-sidecar feature gate off.
- *Failure mode:* a renamed configuration or release moves the autoscaler before an injector; Istio with native sidecars disabled puts its proxy back among the regular containers; and the autoscaler's gate, once on, takes native sidecars in.

**Claim.** A digest pin applied to each Pod brings back the mix of versions it was meant to prevent.
- *Assumption:* pods replaced and the tag moved at random, at constant rates; the pin resolves the tag when each pod is admitted and leaves pinned images alone.
- *Failure mode:* a pin applied to the pod template, as Kyverno's generated rules do when the match block names no selector, keeps one digest until the next rollout.

**Claim.** A mutating webhook whose rules name only pods does not see an in-place resize.
- *Assumption:* the rule language as documented, in which a resource name does not cover its subresources, and resizes written to the resize subresource, as the resize documentation and the vertical autoscaler's in-place modes do.
- *Failure mode:* a webhook whose rules name every pod subresource, or the resize subresource, sees resizes; a client that resizes by updating the pod object itself, where that is allowed, passes through the webhook.

**Claim.** An in-process policy can check two of this post's three failures, and the stale signature needs a webhook.
- *Assumption:* the expressions see what the validating admission policy documentation lists: the request, the object, a parameter resource, the namespace and an authorizer.
- *Failure mode:* a signature scheme whose verification needs only the object and a public key held in a parameter resource could move in-process, at the price of the parameter edge.

**Claim.** Iterating dry-run admission reaches a common fixed point.
- *Assumption:* idempotent, inflationary webhooks whose match conditions are the presence of what others add, all dry-run safe.
- *Failure mode:* a webhook that removes or rewrites what another added breaks the monotone climb; conflicting writers have no common fixed point, and an orchestrator that stops on an unchanged object creates an object one of them would change; objects created by controllers bypass the orchestrator.

**Claim.** A clean last pass certifies every webhook that was called.
- *Assumption:* every webhook idempotent and opted in, and audit at the Metadata level or higher.
- *Failure mode:* a webhook that runs once and ran before a later change is not called again, so a clean last pass says nothing about it.

**Claim.** The patch trail separates a conflict, an enabling link in the wrong order, and a link no pass repairs.
- *Assumption:* every webhook idempotent, audit at the Request level or higher, and patch paths that name each field as the model does, by container name.
- *Failure mode:* a JSON patch addresses list items by index. A webhook that inserts a container before others shifts their paths, and can make one field look like two, or two fields look like one. A contested field is a deliberate override as often as a conflict.

**Claim.** The patches of a second admission decide whether the admitted object is a common fixed point; the returned object decides it only for inflationary webhooks.
- *Assumption:* the webhooks see the second admission as they saw the first: the same namespace, the same identity, a creation, and side effects that allow a dry run.
- *Failure mode:* a webhook that acts only on some operations, or decides on the requesting user, can treat the copy differently; and a webhook with other side effects fails the dry run without being called.

</details>

### What Is Left Open

The mechanisms in this series have so far been taken two at a time, and each seam was found between a pair. A pair can pass every check two mechanisms can be given, and that leaves open what a check of every pair says about three. This post does not answer it.

{% cognitive_map(root="The Second Pass Is the Last") %}
{
  "intro": "Mutating admission webhooks each transform the same object in an order nobody promises, and a webhook that opts in gets one more call if the object changes after it. This post derives which chains of correct, idempotent webhooks that second pass repairs, which no number of passes repairs, and two checks that tell, on a real cluster, whether an admitted object is one every webhook would leave alone.",
  "groups": [
  {"theme": "The Contract", "c": "mint", "points": [
    [1, "No Order, One More Call", "Webhooks run in no promised order. A webhook that opts in is called at least once more if the object changes after it, and further calls are not guaranteed; the current API server makes exactly one."],
    [2, "A Bound by Design", "The design proposal re-runs mutating plugins once, regardless of order, and set the deeper case aside because a single re-run was sufficient for the use cases of its time."],
    [3, "No First Call on the Second Pass", "A webhook skipped by its match rules on the first pass is never called on the second, even if a later change makes it match."],
    [4, "Idempotence Is the Weakest", "Each webhook idempotent implies neither that they commute, nor that every order converges, nor that a common fixed point exists; the documented requirement on the set asks for convergence."]
  ]},
  {"theme": "Value Links", "c": "sky", "points": [
    [5, "One Pass per Inversion", "In a chain where each webhook acts on what the one before wrote, an order needs one pass plus one for every webhook placed before its enabler. Two passes cover depth one."],
    [6, "The Share That Converges", "With every order equally likely, a chain of n webhooks converges under the contract in (2^n - n)/n! of orders: 0.8333, 0.5000, 0.2250 and 0.0806 for three to six."],
    [7, "A Stale Signature", "A sidecar injector, a digest pin and a signer admit a pod whose signature covers an image reference it no longer has, in one order of six."],
    [8, "What Each Pass Buys", "The mean passes a chain needs grows by half a pass per webhook, 2 at three webhooks and 4 at seven. At the contract's fixed two passes the share of orders that converge falls from 83% to 2.4%, so the contract, not the work, is what binds."]
  ]},
  {"theme": "Match Links and Conflicts", "c": "peach", "points": [
    [9, "Never Repaired", "A link through a selector is not repaired at any number of passes; members up to the last match link must stand in chain order, one order in (eta + 1)!."],
    [10, "A Policy Changes Nothing", "A mutating admission policy has the same reinvocation contract, with the order open across webhooks and policies alike."],
    [11, "Where the Policies Run", "The current API server runs built-in mutations, then mutating policies, then webhooks: a policy that enables a webhook converges in one pass, a webhook that enables a policy needs the policy to opt in; the contract promises neither."],
    [12, "Webhooks That Run Before the API", "Since 1.37 manifest-based mutating webhooks run before every webhook configured through the API; their design document calls the name order relied upon and gives the final say to a webhook that stands last and opts in."],
    [13, "When a Chain Ends in a Built-In", "Built-in plugins run first in every pass, so a link from a webhook to one is always an inversion and spends the second pass. A chain of n webhooks ending in a built-in converges in 1/n! of orders, as fragile as a chain of match links among the same n webhooks."],
    [14, "A Silent Conflict", "Two webhooks that undo each other have no fixed point; admission stops after its passes and admits whatever the last writer left, without an error."],
    [15, "The Writer Called Again Wins", "In a conflict on one field the last opted-in writer in the order wins; a writer that opts in beats every writer that does not, in every order, so the repair setting is also a priority."]
  ]},
  {"theme": "What Ships", "c": "rose", "points": [
    [16, "Thirteen Projects, One Default", "Of thirteen widely installed mutating webhooks, ten run once, two opt in, and Kyverno does both; Istio's own note names the cost, and with a release named vault, Istio runs first and never sees Vault's agent container."],
    [17, "Once Is a Match Link", "A member of a value chain that keeps the default is called once, so its incoming link fails as a match link fails. Under two passes the share that converges falls toward 1/n! as that member moves down the chain, and the setting matters on the reader."],
    [18, "What the Default Names Decide", "Four surveyed webhooks act on every container. At default names Istio's injector misses the containers of Kuma, Linkerd, OpenTelemetry and Vault. Kyverno's pin misses those of Linkerd, OpenTelemetry and Vault, EKS identity webhook only Vault's, and Azure Workload Identity, which opts in, misses none."],
    [19, "The Autoscaler's Own Webhook", "The vertical autoscaler's sidecar page names the order seam and both fixes. Its default of ignoring sidecars needs its webhook to run first, which its shipped name never gives. Istio's native sidecars sit among the init containers, where the autoscaler does not look."]
  ]},
  {"theme": "Fixes and Checks", "c": "mint", "points": [
    [20, "Fixes Priced in Coordination", "Opting in needs no coordination and repairs depth one; a namespace selector or a self-sufficient webhook needs one link's owners; a merged webhook needs everyone; validation detects without repairing."],
    [21, "A Mesh With No Injector", "Istio's ambient mode adds no proxy at admission, so for its pods the order seam has nothing to act on; its price is a different data plane, and sidecar namespaces in the same mesh keep the seam."],
    [22, "A Fix That Reopens an Earlier Seam", "A validating webhook adds an availability edge; an in-process policy can check the missing sidecar and the stray capability, but not the stale signature, which needs the signer."],
    [23, "Two Checks", "A clean last pass in the audit trail certifies the webhooks that were called and misses a skipped injector; a dry-run second admission of the admitted pod is patched exactly when some webhook still would, and returns it changed only if no webhook removes what another wrote."],
    [24, "What the Patch Trail Shows", "At the Request audit level each call's patch names its fields: a contested field marks a conflict, late input marks an enabling link in the wrong order, and a match link still leaves nothing."],
    [25, "An Orchestrator That Iterates", "Repeating dry-run admission until the object stops changing reaches a common fixed point. It needs as many admissions as there are things the webhooks add, one per webhook here and at most four in the runs. With the confirming dry run and the creation it costs 43.4 calls against 14.0 for seven webhooks. It repairs match links, sees conflicting writers only in the audit record, and never sees pods a controller creates."],
    [26, "A Webhook That Reads Outside the Object", "A digest pin asks the registry, so pinned per Pod it resolves the tag at each pod's creation. Ten replicas run two images within 30 days with probability 0.976 for a weekly tag, and Kyverno falls back to per-Pod pinning when a rule's match names a selector."],
    [27, "A Writer Outside the Chain", "A webhook whose rules name only pods never sees a resize, which targets the resize subresource. A resource ceiling enforced at creation therefore does not hold for the vertical autoscaler's in-place changes."]
  ]}
]
}
{% end %}

<details>
<summary>Read the Cognitive Map as plain text</summary>

**The Contract**

1. Webhooks run in no promised order. A webhook that opts in is called at least once more if the object changes after it, and further calls are not guaranteed; the current API server makes exactly one.
2. The design proposal re-runs mutating plugins once, regardless of order, and set the deeper case aside because a single re-run was sufficient for the use cases of its time.
3. A webhook skipped by its match rules on the first pass is never called on the second, even if a later change makes it match.
4. Each webhook idempotent implies neither that they commute, nor that every order converges, nor that a common fixed point exists; the documented requirement on the set asks for convergence.

**Value Links**

5. In a chain where each webhook acts on what the one before wrote, an order needs one pass plus one for every webhook placed before its enabler. Two passes cover depth one.
6. With every order equally likely, a chain of {% katex() %}n_c{% end %} webhooks converges under the contract in {% katex() %}(2^{n_c} - n_c)/n_c!{% end %} of orders: 0.8333, 0.5000, 0.2250 and 0.0806 for three to six.
7. A sidecar injector, a digest pin and a signer admit a pod whose signature covers an image reference it no longer has, in one order of six.
8. The mean passes a chain needs grows by half a pass per webhook, 2 at three webhooks and 4 at seven. At the contract's fixed two passes the share of orders that converge falls from 83% to 2.4%, so the contract, not the work, is what binds.

**Match Links and Conflicts**

9. A link through a selector is not repaired at any number of passes; members up to the last match link must stand in chain order, one order in {% katex() %}(\eta + 1)!{% end %}.
10. A mutating admission policy has the same reinvocation contract, with the order open across webhooks and policies alike.
11. The current API server runs built-in mutations, then mutating policies, then webhooks: a policy that enables a webhook converges in one pass, a webhook that enables a policy needs the policy to opt in; the contract promises neither.
12. Since 1.37 manifest-based mutating webhooks run before every webhook configured through the API; their design document calls the name order relied upon and gives the final say to a webhook that stands last and opts in.
13. Built-in plugins run first in every pass, so a link from a webhook to one is always an inversion and spends the second pass. A chain of n webhooks ending in a built-in converges in 1/n! of orders, as fragile as a chain of match links among the same n webhooks.
14. Two webhooks that undo each other have no fixed point; admission stops after its passes and admits whatever the last writer left, without an error.
15. In a conflict on one field the last opted-in writer in the order wins; a writer that opts in beats every writer that does not, in every order, so the repair setting is also a priority.

**What Ships**

16. Of thirteen widely installed mutating webhooks, ten run once, two opt in, and Kyverno does both; Istio's own note names the cost, and with a release named vault, Istio runs first and never sees Vault's agent container.
17. A member of a value chain that keeps the default is called once, so its incoming link fails as a match link fails. Under two passes the share that converges falls toward {% katex() %}1/n_c!{% end %} as that member moves down the chain, and the setting matters on the reader.
18. Four surveyed webhooks act on every container. At default names Istio's injector misses the containers of Kuma, Linkerd, OpenTelemetry and Vault. Kyverno's pin misses those of Linkerd, OpenTelemetry and Vault, EKS identity webhook only Vault's, and Azure Workload Identity, which opts in, misses none.
19. The vertical autoscaler's sidecar page names the order seam and both fixes. Its default of ignoring sidecars needs its webhook to run first, which its shipped name never gives. Istio's native sidecars sit among the init containers, where the autoscaler does not look.

**Fixes and Checks**

20. Opting in needs no coordination and repairs depth one; a namespace selector or a self-sufficient webhook needs one link's owners; a merged webhook needs everyone; validation detects without repairing.
21. Istio's ambient mode adds no proxy at admission, so for its pods the order seam has nothing to act on; its price is a different data plane, and sidecar namespaces in the same mesh keep the seam.
22. A validating webhook adds an availability edge; an in-process policy can check the missing sidecar and the stray capability, but not the stale signature, which needs the signer.
23. A clean last pass in the audit trail certifies the webhooks that were called and misses a skipped injector; a dry-run second admission of the admitted pod is patched exactly when some webhook still would, and returns it changed only if no webhook removes what another wrote.
24. At the Request audit level each call's patch names its fields: a contested field marks a conflict, late input marks an enabling link in the wrong order, and a match link still leaves nothing.
25. Repeating dry-run admission until the object stops changing reaches a common fixed point. It needs as many admissions as there are things the webhooks add, one per webhook here and at most four in the runs. With the confirming dry run and the creation it costs 43.4 calls against 14.0 for seven webhooks. It repairs match links, sees conflicting writers only in the audit record, and never sees pods a controller creates.
26. A digest pin asks the registry, so pinned per Pod it resolves the tag at each pod's creation. Ten replicas run two images within 30 days with probability 0.976 for a weekly tag, and Kyverno falls back to per-Pod pinning when a rule's match names a selector.
27. A webhook whose rules name only pods never sees a resize, which targets the resize subresource. A resource ceiling enforced at creation therefore does not hold for the vertical autoscaler's in-place changes.

</details>

**Compute it.** List the mutating webhook configurations in the order their names sort. For each webhook, write down the fields it reads, the fields it writes and the labels its selectors test. A webhook that writes a label another webhook's object selector tests is a match link: move that selector to the namespace, or merge the two. A webhook that writes a field another webhook reads is a value link. Opt the reader in and count how many such links run in a row; if more than one, the order matters. Two webhooks that write one field in opposite directions are a conflict, and their owners have to decide which of them is right. Then pick a pod from each workload that matters, dry-run a copy of it, and compare.

Each webhook leaves its own work alone. The pod keeps whatever the last one wrote.

---
<sup>[1]</sup> Istio Authors (2026). *Istio,* default installation of the sidecar injector, istio.io; and *Ambient mode: overview,* istio.io.

<sup>[2]</sup> The Kubernetes Authors (2026). *Kubernetes documentation: admission control, images and in-place resize.* kubernetes.io, pages *Admission Control in Kubernetes*, *Dynamic Admission Control*, *Admission Webhook Good Practices*, *Mutating Admission Policy*, *Images* and *Resize CPU and Memory Resources assigned to Containers*.

<sup>[3]</sup> The Kubernetes Authors (2026). *Kubernetes 1.37.* The Kubernetes project: the API server's admission chain, with the *Kubernetes API* and *Feature Gates* references on kubernetes.io.

<sup>[4]</sup> The Kubernetes Authors (2026). *Kubernetes enhancement proposals* KEP-492, *Admission Webhooks* (implemented and stable), section *Mutating Plugin ordering*; and KEP-5793, *Manifest Based Admission Control Config* (alpha in 1.36, beta in 1.37, latest milestone v1.38), section *Mutating Webhook Merge Order*.

<sup>[5]</sup> Halperin, I. (1962). *The product of projection operators.* Acta Scientiarum Mathematicarum (Szeged) 23, 96-99.

<sup>[6]</sup> Graham, R.L., Knuth, D.E. & Patashnik, O. (1994). *Concrete Mathematics: A Foundation for Computer Science,* 2nd ed., Section 6.2, Eulerian Numbers. Addison-Wesley.

<sup>[7]</sup> Linkerd Authors (2026). *Linkerd,* default installation of the proxy injector. linkerd.io.

<sup>[8]</sup> HashiCorp (2026). *Vault on Kubernetes,* default installation of the agent injector. developer.hashicorp.com.

<sup>[9]</sup> Open Policy Agent Gatekeeper Authors (2026). *Gatekeeper,* default installation, and the documentation pages *Mutation* and *Mutation Background.* open-policy-agent.github.io/gatekeeper.

<sup>[10]</sup> Project authors (2026). *Default installations* of Dapr, Azure Workload Identity, Consul on Kubernetes, Kuma, the OpenTelemetry Operator, the AWS Load Balancer Controller, the Amazon EKS Pod Identity Webhook and the Vertical Pod Autoscaler's admission controller, with the Azure Workload Identity and EKS identity webhook documentation.

<sup>[11]</sup> Kyverno Authors (2026). *ImageValidatingPolicy* and *Migration to CEL policies* (deprecation of ClusterPolicy in v1.19), kyverno.io; *Kyverno v1.19,* kyverno.io; and *Auto-Gen Rules for Pod Controllers,* Kyverno 1.18 documentation.

<sup>[12]</sup> The Artifact Hub Authors (2026). *Artifact Hub.* A Cloud Native Computing Foundation project indexing Kubernetes packages; its packages API, Helm charts sorted by stars, retrieved 30 November 2026. The experiment renders the 1,000 most starred charts at their default values with Helm v3.16.4.

<sup>[13]</sup> The Kubernetes Authors (2026). *Vertical Pod Autoscaler documentation,* pages *Known limitations* and *Sidecar containers*, and AEP-8905, *Native Sidecar Support*. Kubernetes SIG Autoscaling.

<sup>[14]</sup> Yu, Y., Manolios, P. & Lamport, L. (1999). *Model Checking TLA+ Specifications.* Correct Hardware Design and Verification Methods (CHARME 1999), Lecture Notes in Computer Science 1703, 54-66. doi:10.1007/3-540-48153-2_6.

<sup>[15]</sup> Desai, A., Gupta, V., Jackson, E., Qadeer, S., Rajamani, S. & Zufferey, D. (2013). *P: Safe Asynchronous Event-Driven Programming.* Proceedings of the 34th ACM SIGPLAN Conference on Programming Language Design and Implementation (PLDI 2013), 321-332. doi:10.1145/2491956.2462184.

<sup>[16]</sup> Kephart, J.O. & Chess, D.M. (2003). *The Vision of Autonomic Computing.* IEEE Computer 36(1), 41-50. doi:10.1109/MC.2003.1160055.

<sup>[17]</sup> Tarski, A. (1955). *A Lattice-Theoretical Fixpoint Theorem and Its Applications.* Pacific Journal of Mathematics 5(2), 285-309. doi:10.2140/pjm.1955.5.285.

<sup>[18]</sup> Two works on ordering in compilers. Kam, J.B. & Ullman, J.D. (1976). *Global Data Flow Analysis and Iterative Algorithms.* Journal of the ACM 23(1), 158-171. doi:10.1145/321921.321938. Kulkarni, P.A., Whalley, D.B., Tyson, G.S. & Davidson, J.W. (2009). *Practical exhaustive optimization phase order exploration and evaluation.* ACM Transactions on Architecture and Code Optimization 6(1), 1-36. doi:10.1145/1509864.1509865. Quoted from the authors' version.

<sup>[19]</sup> Newman, M.H.A. (1942). *On theories with a combinatorial definition of "equivalence".* Annals of Mathematics 43(2), 223-243.

<sup>[20]</sup> Garg, V.K. & Garg, R. (2026). *Computing Least Fixed Points with Overwrite Semantics in Parallel and Distributed Systems.* arXiv 2602.10486.
