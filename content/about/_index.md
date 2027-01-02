+++
title = "About"
description = "Yuriy Polyulya's personal engineering notebook: how large distributed systems behave under load, how the people and AI tools around them decide, and the models behind both, published so you can rerun them or prove them wrong."

[extra]
# ProfilePage dates: the page was first published 2024-04-17; update `updated` whenever the profile changes.
created = "2024-04-17"
updated = "2026-12-30"
tagline = "An engineering notebook on distributed systems and the engineering mindset, with models you can rerun or prove wrong."

[extra.person]
given_name = "Yuriy"
family_name = "Polyulya"
job_title = "Senior Principal Software Engineer"
image = "about/author-card.png"
same_as = ["https://orcid.org/0009-0000-3281-2191", "https://www.linkedin.com/in/polyulya/", "https://github.com/immediatus", "https://x.com/polyulya"]
knows_about = ["Engineering mindset", "Distributed systems", "Control planes", "Autonomic computing", "Capacity planning", "Autoscaling", "Queueing theory", "Control theory", "Reliability engineering", "Consensus protocols", "Edge computing", "Game theory", "Mechanism design", "Category theory", "Formal methods", "Functional programming", "Signal processing", "Simulation", "Human-AI decision making", "Rust", "Scala", "Haskell", "Java", "Python"]
+++

**Mindset Footprint** is my personal engineering notebook. It records how I reason about large distributed systems, and about the engineers and AI tools that design and run them. Everything here is one engineer's view, with the math and the simulations on the page.

This blog exists to explain my engineering judgment and make it explicit. The reasoning behind a good design decision rarely reaches a document, so the blog writes it down as models, with their assumptions in plain view and the observation that would prove them wrong. The goal is an account of how large systems behave that other engineers can check against their systems and correct. It is written in public because a model kept private is never tested on workloads its author has not seen, and readers bring those workloads.

---

## Who Is Behind This

<aside>
    <picture>
      <source srcset="/about/author.webp" type="image/webp">
      <img src="/about/author.png" alt="Yuriy Polyulya" width="250" height="334">
    </picture>
    <div style="display: flex; justify-content: space-between; margin: 10px 20px;">
        <a rel="me" href="https://orcid.org/0009-0000-3281-2191" aria-label="Yuriy Polyulya on ORCID"><svg class="ico" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="8.5" y1="10.5" x2="8.5" y2="16.5"/><line x1="8.5" y1="7.5" x2="8.5" y2="7.5"/><path d="M11.5 7.5h1.75a4.5 4.5 0 0 1 0 9H11.5z"/></svg></a>
        <a rel="me" href="https://www.linkedin.com/in/polyulya/" aria-label="Yuriy Polyulya on LinkedIn">{{ ico(name="linkedin") }}</a>
        <a rel="me" href="https://x.com/polyulya" aria-label="Yuriy Polyulya on X">{{ ico(name="twitter") }}</a>
        <a rel="me" href="https://github.com/immediatus" aria-label="Yuriy Polyulya on GitHub">{{ ico(name="github") }}</a>
    </div>
</aside>

My name is **Yuriy Polyulya**, and I am a Senior Principal Software Engineer. For about twenty years I have designed and operated large distributed systems. Most of that work sits in control planes, with autoscaling and capacity planning on one side and replication and consensus on the other. Lately it has turned to platforms that tune themselves from their own telemetry with statistical and machine learning models.

My first training was in electronic systems and signal processing, where feedback, delay and noise became quantities I could compute. Then came a long stretch of typed functional programming in Scala and Haskell, with category theory underneath, which produced the conference talks listed at the end of this page. Over the years I have written production systems in Java, Scala, Python, Rust and Haskell.

I have worked in product companies and in research and development groups across several countries. The work has moved between hands-on design and technical leadership across organizations, and the posts draw on both.

---

## How I Think About Systems

Most hard problems in production were studied long ago, by people who never saw a data center. Control engineers worked out feedback under delay. Queueing theorists worked out waiting under random load, and game theorists worked out what players do when they share one resource. I carry those results back to distributed systems. A borrowed result keeps the assumptions of the field it came from, so most of each post goes to finding where those assumptions stop holding in a real system and what the system does past that point.

I treat failure as arithmetic. A node that falls over under load and an engineer who misjudges a deadline are both working outside a bounded capacity, and I look for the bound before I look for someone to blame. Under heavy-tailed demand a fixed threshold is a bet that the next burst will be smaller than the largest one seen so far, so I prefer mechanisms that measure and adapt.

A system cannot certify its own correctness. A check is only as good as the mistake it cannot inherit, and a second reviewer trained on the same data adds confidence without adding coverage. I hold my own writing to the same rule. Each newer series states the observations that would prove it wrong, and older posts stay up after later work, or a reader, has overturned them.

---

## Four Directions

The posts follow four directions. The tags under each one collect its posts, every post lists its tags at the top, and the [topic index](/tags/) has them all.

**Structure and its limits.** What holds together when parts are combined, which impossibility results fence off part of the design space, and where a textbook guarantee stops applying to the system in front of you.
<span class="post-tags about-tags"><a class="tag" href="/tags/trade-offs/">#trade-offs</a><a class="tag" href="/tags/formal-methods/">#formal-methods</a><a class="tag" href="/tags/consistency/">#consistency</a><a class="tag" href="/tags/architecture/">#architecture</a></span>

**Dynamics under load.** What a running system does once delay and retries meet finite capacity. Autoscalers size an overload one step behind it, and controllers that each meet their contract fight over one shared metric.
<span class="post-tags about-tags"><a class="tag" href="/tags/queueing-theory/">#queueing-theory</a><a class="tag" href="/tags/control-theory/">#control-theory</a><a class="tag" href="/tags/capacity-planning/">#capacity-planning</a><a class="tag" href="/tags/reliability/">#reliability</a><a class="tag" href="/tags/kubernetes/">#kubernetes</a></span>

**Decisions under uncertainty.** What it costs to learn about a system before acting on it, and when more evidence stops paying for itself. The same arithmetic covers parties that share a resource while each one optimizes for itself.
<span class="post-tags about-tags"><a class="tag" href="/tags/optimization/">#optimization</a><a class="tag" href="/tags/game-theory/">#game-theory</a><a class="tag" href="/tags/decision-making/">#decision-making</a></span>

**Minds and machines.** The engineering mindset, and the places where people and AI tools misjudge together. It also asks where finite attention belongs when engineers work alongside AI tools and agents.
<span class="post-tags about-tags"><a class="tag" href="/tags/mindset/">#mindset</a><a class="tag" href="/tags/ai/">#ai</a><a class="tag" href="/tags/multi-agent/">#multi-agent</a><a class="tag" href="/tags/systems-thinking/">#systems-thinking</a></span>

All four meet in <a class="tag" href="/tags/distributed-systems/">#distributed-systems</a>, the tag that runs through most of the notebook.

---

## How to Read It

- **Start from a question you have.** With an incident on your desk, open <a class="tag" href="/tags/reliability/">#reliability</a> or <a class="tag" href="/tags/capacity-planning/">#capacity-planning</a>. With a design still on the whiteboard, open <a class="tag" href="/tags/trade-offs/">#trade-offs</a>. If AI tools are part of your daily work, open <a class="tag" href="/tags/ai/">#ai</a>.
- **Read a series in order.** The [series index](/series/) lists them all, and the parts of each one build on each other. Newer posts open with *In brief*, the findings in a few lines, and keep the full derivations below for readers who want the machinery.
- **Watch the right margin.** Newer posts mark each claim by how it is known: **B** for a bound (a proof or a cited fact), **F** for a fit (an argued reading), **E** for an estimate from a model or simulation, and **M** for a measurement read from real data. Hover or tap a letter for its meaning.
- **Rerun the numbers.** The code, data and simulations behind the newer series are in [immediatus/experiments](https://github.com/immediatus/experiments), released with DOIs, and each of those series ends with the criteria that would falsify it.
- **Push back.** If a model misses a constraint or breaks on your workload, open a thread in [Discussions](https://github.com/immediatus/immediatus.github.io/discussions).

---

## Earlier Work

<details>
<summary>Conference talks (2013–2016)</summary>

Before this notebook, my public work focused on type-driven design and algebraic refactoring in Scala.

- *JavaDays 2013*: [Functional refactoring in Scala](/presentations/items/scala-functional-refactoring/)
- *JavaDays 2013*: [How to be polymorphic in Scala](/presentations/items/scala-polymorphism/)
- *ScalaDays 2015*: [Functional programming with arrows](/presentations/items/scala-functional-programming-with-arrows/)
- *Scala Meetup 2016*: [Few words about Kleisli category](/presentations/items/scala-kleisli-category/)

</details>

*Personal voice only: everything on this site is written on my own time and represents only my own thinking, never any current or past employer or its architectures.*
