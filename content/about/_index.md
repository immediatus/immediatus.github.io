+++
title = "About"
description = "Yuriy Polyulya, senior principal software engineer: two decades in large-scale distributed systems, and an open notebook of models you can rerun or prove wrong."

[extra]
tagline = "An engineering notebook on distributed systems, formal bounds, and models you can rerun or prove wrong."

[extra.person]
given_name = "Yuriy"
family_name = "Polyulya"
job_title = "Senior Principal Software Engineer"
image = "about/author-card.png"
same_as = ["https://www.linkedin.com/in/polyulya/", "https://github.com/immediatus", "https://x.com/polyulya"]
knows_about = ["Distributed systems", "Control planes", "Autonomic computing", "Capacity planning", "Autoscaling", "Queueing theory", "Control theory", "Reliability engineering", "Consensus protocols", "Edge computing", "Game theory", "Mechanism design", "Category theory", "Formal methods", "Functional programming", "Signal processing", "Simulation", "Human-AI decision making", "Rust", "Scala", "Haskell", "Java", "Python"]
+++

Writing code is the visible part of engineering. This site is about the part behind it: *how you think* once a system is large enough that its constraints conflict, its guarantees are leased, and its trade‑offs are permanent.

Most technical writing either proves clean theorems under assumptions production violates, or tells war stories too local to generalize. **e‑mindset.space** ("engineering mindset") lives in the gap between them, forcing engineering intuition through formalism and simulations.

---

## Who Is Behind This

<aside>
    <picture>
      <source srcset="/about/author.webp" type="image/webp">
      <img src="/about/author.png" alt="Yuriy Polyulya" width="250" height="334">
    </picture>
    <div style="display: flex; justify-content: space-between; margin: 10px 20px;">
        <a rel="me" href="https://www.linkedin.com/in/polyulya/" aria-label="Yuriy Polyulya on LinkedIn">{{ ico(name="linkedin") }}</a>
        <a rel="me" href="https://x.com/polyulya" aria-label="Yuriy Polyulya on X">{{ ico(name="twitter") }}</a>
        <a rel="me" href="https://github.com/immediatus" aria-label="Yuriy Polyulya on GitHub">{{ ico(name="github") }}</a>
    </div>
</aside>

My name is **Yuriy Polyulya**. I am a senior principal software engineer with over two decades in large-scale distributed systems, building autonomic control planes designed to stay stable with fewer humans in the loop.

I trained in electronic systems and signal processing, spent time in resource-constrained R&D, and picked up functional programming and category theory along the way. The habit that stuck is asking **what composes** before asking **what is fast**. Then I landed in distributed production, where clocks drift, queues diverge, and reality treats commutative diagrams as a rumor.

Writing this site is its own contradiction. Sharing engineering judgment requires turning it into a model, and every model eventually runs past its assumptions. Mine keeps evolving through production failures, arguments with sharp engineers, and stress-testing ideas alongside AI, watching where new tools extend formal reasoning and where they automate old blind spots.

---

## The Lenses, and What Gets Built Here

Most costly system failures come from answering one question well and assuming the others away. The [multi-part series](/series/) here are organized around four questions I ask in order:

1. **Structure and boundaries**: What holds together when pieces combine, what invariants survive across layers, and where do hard impossibility bounds sit? ([*Theorems Out of Warranty*](/series/borrowed-guarantees/)) <span class="post-tags about-tags"><a class="tag" href="/tags/trade-offs/">#trade-offs</a><a class="tag" href="/tags/formal-methods/">#formal-methods</a><a class="tag" href="/tags/architecture/">#architecture</a></span>
2. **Dynamics and control seams**: What happens once that structure moves under delay, feedback, heavy tails, retry debt, and finite capacity? ([*Asymptotically Ruined*](/series/no-safe-number/), [*Capacity in Arrears*](/series/capacity-in-arrears/), [*Correct in Isolation*](/series/correct-in-isolation/)) <span class="post-tags about-tags"><a class="tag" href="/tags/queueing-theory/">#queueing-theory</a><a class="tag" href="/tags/capacity-planning/">#capacity-planning</a><a class="tag" href="/tags/reliability/">#reliability</a></span>
3. **Information and optimal stopping**: What does it cost to measure, probe, or simulate a system before acting? ([*The Cost of Knowing*](/series/cost-of-knowing/)) <span class="post-tags about-tags"><a class="tag" href="/tags/control-theory/">#control-theory</a><a class="tag" href="/tags/game-theory/">#game-theory</a><a class="tag" href="/tags/optimization/">#optimization</a></span>
4. **Agency and human–AI judgment**: What are the people and tools inside the system optimizing for, where do review errors correlate, and how do attention budgets shape decisions? ([*The Portable Mind*](/series/portable-mind/), [*Adoption Mechanics*](/series/adoption-mechanics/)) <span class="post-tags about-tags"><a class="tag" href="/tags/decision-making/">#decision-making</a><a class="tag" href="/tags/ai/">#ai</a><a class="tag" href="/tags/mindset/">#mindset</a></span>

**Start here**: read [*Correct in Isolation*](/series/correct-in-isolation/) for distributed systems mechanics, [*The Portable Mind*](/series/portable-mind/) for human–AI judgment, or browse [all tags](/tags/).

---

## How to Use This Notebook

- **Follow a whole series**: posts build on each other. Newer series put the conclusions up front, with the formal derivations behind them for readers who want the machinery.
- **Check the claim tier**: those newer series separate cited theorems, simulated dynamics, illustrative estimates, and engineering judgment, so intuition never disguises itself as proof.
- **Break the math**: their companion scripts, models, and data live in [immediatus/experiments](https://github.com/immediatus/experiments), and each part tries to name the observation that would falsify it.
- **Push back**: disagreement separates cheap agreement from earned consensus. If a framing misses a constraint, breaks in your system, or has a sharper bound, open a thread in [Discussions](https://github.com/immediatus/immediatus.github.io/discussions). Earlier posts remain visible even when later work, or a reader, overturns them.

If you want models you can argue with before traffic argues with you, welcome.

---

## Earlier Work

<details>
<summary>Conference talks (2013–2016)</summary>

Before this notebook, my public work focused on Scala, type-driven design, and algebraic refactoring, across a career writing Java, Scala, Python, Rust, and Haskell.

- *JavaDays 2013*: [Functional refactoring in Scala](/presentations/items/scala-functional-refactoring/)
- *JavaDays 2013*: [How to be polymorphic in Scala](/presentations/items/scala-polymorphism/)
- *ScalaDays 2015*: [Functional programming with arrows](/presentations/items/scala-functional-programming-with-arrows/)
- *Scala Meetup 2016*: [Few words about Kleisli category](/presentations/items/scala-kleisli-category/)

</details>

*Personal voice only: everything on this site is written on my own time and represents only my own thinking, never my current or past employers, their architectures, or their views.*
