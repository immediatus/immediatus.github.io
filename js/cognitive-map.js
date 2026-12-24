(function () {
  "use strict";

  function el(tag, attrs) {
    const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  function wrapWords(text, maxChars) {
    const words = text.split(" ");
    const lines = [];
    let cur = "";
    words.forEach((w) => {
      const test = cur ? cur + " " + w : w;
      if (test.length > maxChars && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function addMultiline(parent, lines, x, yFirst, lineHeight, extraAttrs) {
    const t = el("text", Object.assign({ x: x, y: yFirst, "text-anchor": "middle" }, extraAttrs || {}));
    lines.forEach((line, i) => {
      const tspan = el("tspan", { x: x, dy: i === 0 ? 0 : lineHeight });
      tspan.textContent = line;
      t.appendChild(tspan);
    });
    parent.appendChild(t);
    return t;
  }

  // Draws a line that reveals itself via stroke-dashoffset, so it looks
  // drawn rather than faded. Caller decides when to reveal it (immediately
  // for root links, on branch-open via a CSS state class for leaf links).
  function drawLine(parent, x1, y1, x2, y2, cls, delayMs) {
    const path = el("path", { class: cls, d: "M" + x1 + "," + y1 + " L" + x2 + "," + y2 });
    parent.appendChild(path);
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    path.style.strokeDashoffset = len;
    if (delayMs) path.style.transitionDelay = delayMs + "ms";
    return path;
  }

  function initCognitiveMap(widget) {
    const dataScript = widget.querySelector(".cm-data");
    if (!dataScript) return;
    let RAW;
    try {
      RAW = JSON.parse(dataScript.textContent);
    } catch (e) {
      console.error("cognitive-map: invalid JSON data", e);
      return;
    }
    // Body is either the older bare array of groups, or {intro, groups};
    // support both so no existing post's data needs touching to keep working.
    const DATA = Array.isArray(RAW) ? RAW : RAW.groups;
    const INTRO = Array.isArray(RAW) ? "" : (RAW.intro || "");
    const ROOT_TOPIC = widget.dataset.root || "Cognitive Map";
    const svg = widget.querySelector(".cm-svg");
    const deck = widget.querySelector(".cm-deck");
    if (!svg || !deck || !DATA.length) return;

    // Points are either the current [n, topic, text] triples, or an even
    // older format of bare strings, one per point, predating the numbered
    // card/detail-deck split. Normalize once, here, rather than requiring
    // every point-access site below to branch on shape, and rather than
    // editing every older post's own data to match: derive a short topic
    // from the string's own first clause, keep the full string as the body
    // text, and number sequentially within the group.
    function deriveTopic(str) {
      const clause = (str.match(/^[^,;:.]+/) || [str])[0].trim();
      const words = clause.split(/\s+/);
      return words.length > 8 ? words.slice(0, 8).join(" ") + "..." : clause;
    }
    DATA.forEach((group) => {
      group.points = group.points.map((p, i) => (Array.isArray(p) ? p : [i + 1, deriveTopic(p), p]));
    });


    // Labels are readable on the sheet itself; the full text stays available
    // to screen readers as the node's accessible name.
    function attachTooltip(nodeEl, text) {
      nodeEl.setAttribute("aria-label", text);
    }

    // Schematic sheet. Wide screens read left to right: subject, themes, then the
    // open theme's points, joined by right-angle bus lines with square terminals.
    // Narrow screens stack the same three sections top to bottom at full width,
    // so the drawing stays close to 1:1 on a phone instead of shrinking.
    const NARROW_BELOW = 600;
    const holderEl = widget.querySelector(".cm-canvas-holder");
    let branches = [], leafByKey = {}, rootLinks = [];
    let themeEls = [], leafLinkGroups = [];
    let narrowMode = null;
    function busPath(x1, y1, xb, x2, y2) {
      return "M" + x1 + "," + y1 + " H" + xb + " V" + y2 + " H" + x2;
    }
    function drawBus(parent, d, cls, delayMs) {
      const path = el("path", { class: cls, d: d });
      parent.appendChild(path);
      const len = path.getTotalLength();
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      if (delayMs) path.style.transitionDelay = delayMs + "ms";
      return path;
    }
    function isNarrow() {
      const w = (holderEl || widget).clientWidth || window.innerWidth;
      return w < NARROW_BELOW;
    }
    function showTheme(gi) {
      branches.forEach((b, i) => b.classList.toggle("collapsed", i !== gi));
      leafLinkGroups.forEach((g, i) => g.classList.toggle("open", i === gi));
      themeEls.forEach((t, i) => {
        t.classList.toggle("open", i === gi);
        t.classList.toggle("dimmed", i !== gi);
      });
      rootLinks.forEach((l, i) => l.classList.toggle("dimmed", i !== gi));
    }
    function resetSheet() {
      branches.forEach((b) => b.classList.add("collapsed"));
      leafLinkGroups.forEach((g) => g.classList.remove("open"));
      themeEls.forEach((t) => t.classList.remove("open", "dimmed"));
      rootLinks.forEach((l) => l.classList.remove("dimmed"));
    }
    function buildSheet(narrow) {
      narrowMode = narrow;
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      branches = []; leafByKey = {}; rootLinks = []; themeEls = []; leafLinkGroups = [];
      const G = narrow
        ? { W: 360, HUB_X: 12, HUB_W: 336, TH_X: 40, TH_W: 300, LF_X: 40, LF_W: 300, hubWrap: 32, themeWrap: 32, leafWrap: 32, GAP: 12 }
        : { W: 900, HUB_X: 30, HUB_W: 190, TH_X: 300, TH_W: 250, LF_X: 630, LF_W: 240, hubWrap: 19, themeWrap: 26, leafWrap: 24, GAP: 16 };
      const W = G.W, GAP = G.GAP, PAD = 40, LF_H = 40, LF_PITCH = 50;
      const themeBoxes = DATA.map((group) => {
        const lines = wrapWords(group.theme, G.themeWrap);
        return { lines: lines, h: lines.length * 17 + 34 };
      });
      const themesH = themeBoxes.reduce((t, b) => t + b.h, 0) + GAP * (DATA.length - 1);
      const maxPoints = Math.max.apply(null, DATA.map((g) => g.points.length));
      const leavesH = maxPoints * LF_PITCH - (LF_PITCH - LF_H);
      const hubLines = wrapWords(ROOT_TOPIC, G.hubWrap);
      const hubH = hubLines.length * 18 + 40;
      // Vertical placement of the three sections.
      let H, hubY, themesY, leavesY, CY, heads;
      if (narrow) {
        hubY = 42;
        const themesHead = hubY + hubH + 32;
        themesY = themesHead + 18;
        const pointsHead = themesY + themesH + 32;
        leavesY = pointsHead + 18;
        H = leavesY + leavesH + 40;
        heads = [["SUBJECT", 22], ["THEMES", themesHead], ["POINTS", pointsHead]];
      } else {
        H = Math.max(themesH, leavesH, 200) + 2 * PAD + 28;
        CY = PAD + (H - 2 * PAD - 28) / 2;
        hubY = CY - hubH / 2;
        themesY = CY - themesH / 2;
        heads = [["SUBJECT", G.HUB_X], ["THEMES", G.TH_X], ["POINTS", G.LF_X]];
      }
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      if (holderEl) holderEl.style.aspectRatio = W + " / " + H;
      // 45-degree section hatch, the site's own device, marks the idea being read.
      const hatchId = "mm-hatch-" + Math.random().toString(36).slice(2, 8);
      const defs = el("defs", {});
      const pat = el("pattern", { id: hatchId, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" });
      pat.appendChild(el("line", { x1: 0, y1: 0, x2: 0, y2: 6, class: "mm-hatch-line" }));
      defs.appendChild(pat);
      svg.appendChild(defs);
      const HATCH = "url(#" + hatchId + ")";
      const frameLayer = el("g", { class: "mm-frame" });
      const linkLayer = el("g", {});
      const nodeLayer = el("g", {});
      svg.appendChild(frameLayer);
      svg.appendChild(linkLayer);
      svg.appendChild(nodeLayer);
      // Sheet furniture: section heads and a title block, in the site's drafting labels.
      if (narrow) {
        heads.forEach(([label, y]) => {
          const t = el("text", { x: G.HUB_X, y: y, class: "mm-colhead" });
          t.textContent = label;
          frameLayer.appendChild(t);
          frameLayer.appendChild(el("path", { class: "mm-rule", d: "M" + G.HUB_X + "," + (y + 8) + " H" + (W - 12) }));
        });
      } else {
        heads.forEach(([label, x]) => {
          const t = el("text", { x: x, y: 22, class: "mm-colhead" });
          t.textContent = label;
          frameLayer.appendChild(t);
        });
        frameLayer.appendChild(el("path", { class: "mm-rule", d: "M" + G.HUB_X + ",30 H" + (G.LF_X + G.LF_W) }));
      }
      const totalPoints = DATA.reduce((t, g) => t + g.points.length, 0);
      const tb = el("text", { x: narrow ? W - 12 : G.LF_X + G.LF_W, y: H - 14, "text-anchor": "end", class: "mm-titleblock" });
      tb.textContent = "MAP · " + DATA.length + " THEMES · " + totalPoints + " POINTS";
      frameLayer.appendChild(tb);
      const hubG = el("g", { class: "mm-node-g mm-node hub", transform: "translate(" + G.HUB_X + "," + hubY + ")", tabindex: "0" });
      hubG.appendChild(el("rect", { class: "body", x: 0, y: 0, width: G.HUB_W, height: hubH }));
      hubG.appendChild(el("rect", { class: "hatch", x: 0, y: 0, width: G.HUB_W, height: hubH, fill: HATCH }));
      const hubCap = el("text", { x: 12, y: 18, class: "mm-cap" });
      hubCap.textContent = "ROOT";
      hubG.appendChild(hubCap);
      addMultiline(hubG, hubLines, 12, 38, 18, { class: "hub-label", "text-anchor": "start" });
      nodeLayer.appendChild(hubG);
      attachTooltip(hubG, ROOT_TOPIC);
      // Bus routes: wide uses two vertical buses between columns; narrow uses a
      // left spine from the subject to the themes and a right spine down to the points.
      const BUS1 = (G.HUB_X + G.HUB_W + G.TH_X) / 2, BUS2 = (G.TH_X + G.TH_W + G.LF_X) / 2;
      const SPINE_L = 26, SPINE_R = W - 10;
      let ty = themesY;
      DATA.forEach((group, gi) => {
        const box = themeBoxes[gi];
        const tcy = ty + box.h / 2;
        const rootD = narrow
          ? "M" + SPINE_L + "," + (hubY + hubH) + " V" + tcy + " H" + G.TH_X
          : busPath(G.HUB_X + G.HUB_W, CY, BUS1, G.TH_X, tcy);
        rootLinks.push(drawBus(linkLayer, rootD, "mm-link root-link", gi * 90));
        const leafLinks = el("g", { class: "mm-leaf-links", "data-c": group.c });
        linkLayer.appendChild(leafLinks);
        leafLinkGroups.push(leafLinks);
        const branchG = el("g", { class: "branch collapsed", "data-idx": gi });
        const themeG = el("g", { class: "mm-node-g mm-node theme", "data-c": group.c, transform: "translate(" + G.TH_X + "," + ty + ")", tabindex: "0" });
        const themeInner = el("g", { class: "theme-inner" });
        themeInner.appendChild(el("rect", { class: "body", x: 0, y: 0, width: G.TH_W, height: box.h }));
        themeInner.appendChild(el("rect", { class: "hatch", x: 0, y: 0, width: G.TH_W, height: box.h, fill: HATCH }));
        const cap = el("text", { x: 12, y: 17, class: "mm-cap theme-sub" });
        cap.textContent = "THEME " + String(gi + 1).padStart(2, "0") + " · " + group.points.length + " POINTS";
        themeInner.appendChild(cap);
        themeInner.appendChild(el("rect", { class: "mm-terminal", x: -3, y: box.h / 2 - 3, width: 6, height: 6 }));
        addMultiline(themeInner, box.lines, 12, 36, 17, { class: "theme-label", "text-anchor": "start" });
        themeG.appendChild(themeInner);
        branchG.appendChild(themeG);
        themeEls.push(themeG);
        attachTooltip(themeG, group.theme);
        const leafWrap = el("g", { class: "mm-leaf-wrap" });
        const n = group.points.length;
        const ly0 = narrow ? leavesY : CY - (n * LF_PITCH - (LF_PITCH - LF_H)) / 2;
        group.points.forEach((point, li) => {
          const num = point[0], topic = point[1];
          const ly = ly0 + li * LF_PITCH;
          const lcy = ly + LF_H / 2;
          const leafD = narrow
            ? busPath(G.TH_X + G.TH_W, tcy, SPINE_R, G.LF_X + G.LF_W, lcy)
            : busPath(G.TH_X + G.TH_W, tcy, BUS2, G.LF_X, lcy);
          drawBus(leafLinks, leafD, "mm-link leaf-link", li * 45);
          const leafG = el("g", {
            class: "mm-node-g mm-node leaf", "data-c": group.c, "data-gi": gi, "data-li": li,
            transform: "translate(" + G.LF_X + "," + ly + ")", tabindex: "0"
          });
          const leafInner = el("g", { class: "leaf-inner" });
          leafInner.style.transitionDelay = (120 + li * 45) + "ms";
          leafInner.appendChild(el("rect", { class: "mm-terminal", x: (narrow ? G.LF_W : 0) - 3, y: LF_H / 2 - 3, width: 6, height: 6 }));
          leafInner.appendChild(el("rect", { class: "body", x: 0, y: 0, width: G.LF_W, height: LF_H }));
          leafInner.appendChild(el("rect", { class: "hatch", x: 30, y: 0, width: G.LF_W - 30, height: LF_H, fill: HATCH }));
          const badge = el("g", { class: "num-badge" });
          badge.appendChild(el("rect", { x: 0, y: 0, width: 30, height: LF_H }));
          const badgeText = el("text", { x: 15, y: LF_H / 2 + 4, "text-anchor": "middle" });
          badgeText.textContent = String(num).padStart(2, "0");
          badge.appendChild(badgeText);
          leafInner.appendChild(badge);
          const allLines = wrapWords(topic, G.leafWrap);
          const topicLines = allLines.slice(0, 2);
          if (allLines.length > 2) topicLines[1] = topicLines[1].replace(/\W*$/, "") + "…";
          addMultiline(leafInner, topicLines, 40, topicLines.length > 1 ? 16 : 24, 15, { class: "card-topic", "text-anchor": "start" });
          leafG.appendChild(leafInner);
          leafWrap.appendChild(leafG);
          leafByKey[gi + "-" + li] = leafG;
          attachTooltip(leafG, num + ". " + topic);
          leafG.addEventListener("click", (e) => {
            e.stopPropagation();
            openDeck(gi, li);
          });
        });
        branchG.appendChild(leafWrap);
        nodeLayer.appendChild(branchG);
        branches.push(branchG);
        ty += box.h + GAP;
        themeG.addEventListener("click", () => {
          showTheme(gi);
          openDeck(gi, 0);
        });
      });
      hubG.addEventListener("click", () => {
        resetSheet();
        curGi = null;
        renderIntro();
      });
    }

    function markSelectedLeaf(gi, li) {
      Object.values(leafByKey).forEach((l) => {
        const isSelected = l.dataset.gi == gi && l.dataset.li == li;
        l.classList.toggle("selected", isSelected);
        l.classList.toggle("dimmed", !isSelected);
      });
    }

    let curGi = null, curLi = 0;

    function renderIntro() {
      deck.removeAttribute("data-c");
      const text = INTRO || "Click a theme above to start reading.";
      deck.innerHTML =
        '<div class="crumb"><span class="seg current">' + ROOT_TOPIC + "</span></div>" +
        '<div class="hy-body-holder"><div class="hy-body"><p>' + text + "</p></div></div>";
      const holder = deck.querySelector(".hy-body-holder");
      const body = holder.querySelector(".hy-body");
      holder.style.height = body.scrollHeight + "px";
      requestAnimationFrame(() => body.classList.add("active"));
    }

    function renderDeck() {
      const group = DATA[curGi];
      deck.dataset.c = group.c;
      const bodies = group.points.map((point) => {
        const n = point[0], topic = point[1], text = point[2];
        return '<div class="hy-body"><p><strong>' + n + ". " + topic + '.</strong> ' + text + "</p></div>";
      }).join("");
      const dots = group.points.map((_, li) =>
        '<span class="hy-dot' + (li === curLi ? " current" : "") + '" data-li="' + li + '"></span>'
      ).join("");
      const currentTopic = group.points[curLi][1];
      const crumb =
        '<div class="crumb"><span class="seg">' + ROOT_TOPIC + '</span><span class="sep">&rsaquo;</span>' +
        '<span class="seg">' + group.theme + '</span><span class="sep">&rsaquo;</span>' +
        '<span class="seg current">' + currentTopic + "</span></div>";
      deck.innerHTML =
        crumb +
        '<div class="hy-deck-head"><span class="hy-tag">' + group.theme + '</span><div class="hy-dots">' + dots + "</div></div>" +
        '<div class="hy-body-holder">' + bodies + "</div>" +
        '<div class="hy-nav">' +
        '<button class="hy-navbtn" id="hy-prev" ' + (curLi === 0 ? "disabled" : "") + ">&larr; Prev</button>" +
        '<span class="hy-counter">' + (curLi + 1) + " / " + group.points.length + " in this theme</span>" +
        '<button class="hy-navbtn" id="hy-next" ' + (curLi === group.points.length - 1 ? "disabled" : "") + ">Next &rarr;</button>" +
        "</div>";
      deck.querySelectorAll(".hy-dot").forEach((d) => {
        d.addEventListener("click", () => {
          curLi = +d.dataset.li;
          markSelectedLeaf(curGi, curLi);
          renderDeck();
        });
      });
      const prevBtn = deck.querySelector("#hy-prev");
      const nextBtn = deck.querySelector("#hy-next");
      if (prevBtn) prevBtn.addEventListener("click", () => {
        curLi = Math.max(0, curLi - 1);
        markSelectedLeaf(curGi, curLi);
        renderDeck();
      });
      if (nextBtn) nextBtn.addEventListener("click", () => {
        curLi = Math.min(group.points.length - 1, curLi + 1);
        markSelectedLeaf(curGi, curLi);
        renderDeck();
      });

      // Size the holder to fit the tallest point in *this* theme at the
      // page's actual current width, measured directly rather than guessed,
      // so nothing ever needs to scroll and the height stays constant while
      // stepping through this theme's own points (no nav-button jump).
      const holder = deck.querySelector(".hy-body-holder");
      let maxH = 0;
      holder.querySelectorAll(".hy-body").forEach((b) => {
        maxH = Math.max(maxH, b.scrollHeight);
      });
      holder.style.height = maxH + "px";

      requestAnimationFrame(() => {
        const target = holder.children[curLi];
        if (target) target.classList.add("active");
      });
    }

    function openDeck(gi, li) {
      curGi = gi;
      curLi = li;
      markSelectedLeaf(gi, li);
      renderDeck();
    }

    widget.addEventListener("keydown", (e) => {
      if (curGi === null) return;
      const group = DATA[curGi];
      if (e.key === "ArrowRight" && curLi < group.points.length - 1) {
        curLi++;
        markSelectedLeaf(curGi, curLi);
        renderDeck();
      }
      if (e.key === "ArrowLeft" && curLi > 0) {
        curLi--;
        markSelectedLeaf(curGi, curLi);
        renderDeck();
      }
    });
    widget.setAttribute("tabindex", "0");

    // Re-measure on resize: a viewport width change reflows the same text
    // into a different number of lines, so a height measured at the old
    // width could now be too short (forcing a scrollbar) or too tall.
    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        // Crossing the phone breakpoint redraws the sheet in the other layout,
        // keeping the open theme and selected point.
        if (isNarrow() !== narrowMode) {
          buildSheet(isNarrow());
          rootLinks.forEach((l) => { l.style.transitionDelay = "0ms"; l.style.strokeDashoffset = 0; });
          if (curGi !== null) {
            showTheme(curGi);
            markSelectedLeaf(curGi, curLi);
          }
        }
        curGi === null ? renderIntro() : renderDeck();
      }, 150);
    });

    buildSheet(isNarrow());
    renderIntro();

    requestAnimationFrame(() => requestAnimationFrame(() => {
      rootLinks.forEach((l) => { l.style.strokeDashoffset = 0; });
    }));
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".cognitive-map-widget").forEach(initCognitiveMap);
  });
})();
