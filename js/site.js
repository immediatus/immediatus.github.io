/* =============================================================
   site.js — sitewide JavaScript
   Referenced by: templates/footer.html
   ============================================================= */

/* ---------------------------------------------------------------
   feather-icons initialisation
   Used by: templates/nav.html (icon elements), sitewide
   --------------------------------------------------------------- */
feather.replace();

/* ---------------------------------------------------------------
   Tooltip nudge — keeps term and citation tooltips inside the viewport
   Used by: templates/shortcodes/term.html (.defined-term), cite.html (.cite-ref)
   CSS counterpart: sass/css/main.scss (.defined-term::after / --tip-nudge)
   --------------------------------------------------------------- */
(function () {
  var MARGIN = 10;   /* min px from viewport edge */
  var TIP_W  = 310;  /* matches max-width in CSS  */

  function nudge(term) {
    var r  = term.getBoundingClientRect();
    var vw = document.documentElement.clientWidth;
    var w  = Math.min(TIP_W, vw - MARGIN * 2);
    var ideal   = r.left + r.width / 2 - w / 2;
    var clamped = Math.max(MARGIN, Math.min(ideal, vw - w - MARGIN));
    var shift   = clamped - ideal;
    term.style.setProperty('--tip-nudge', shift + 'px');
  }

  document.addEventListener('mouseover', function (e) {
    var t = e.target && e.target.closest && e.target.closest('.defined-term, .cite-ref');
    if (t) nudge(t);
  }, true);

  document.addEventListener('focusin', function (e) {
    var t = e.target && e.target.closest && e.target.closest('.defined-term, .cite-ref');
    if (t) nudge(t);
  }, true);
}());

/* ---------------------------------------------------------------
   Touch tooltip — bottom-sheet for mobile (hover: none) devices
   CSS counterpart: sass/css/main.scss (#tip-popup)
   First tap on a .defined-term shows its definition in a panel
   that slides up from the bottom of the screen; second tap on
   the same term (or any tap outside) dismisses it.  For <a>
   terms the second tap also allows the browser to follow the link.
   --------------------------------------------------------------- */
(function () {
  if (!window.matchMedia('(hover: none)').matches) return;

  var popup  = null;   /* created lazily on first use */
  var active = null;   /* the .defined-term currently shown */

  function getPopup() {
    if (popup) return popup;
    popup = document.createElement('div');
    popup.id = 'tip-popup';
    popup.setAttribute('role', 'tooltip');
    popup.setAttribute('aria-live', 'polite');
    document.body.appendChild(popup);
    return popup;
  }

  function show(term) {
    var def = term.getAttribute('data-def');
    if (!def) return;
    var p = getPopup();
    p.textContent = def;
    p.classList.add('visible');
    active = term;
  }

  function hide() {
    if (popup) popup.classList.remove('visible');
    active = null;
  }

  document.addEventListener('touchend', function (e) {
    var term = e.target && e.target.closest && e.target.closest('.defined-term');
    if (term) {
      if (active === term) {
        /* Second tap on the same term: dismiss and let <a> links navigate */
        hide();
        return;
      }
      /* First tap: show tooltip; suppress default action (focus jump, link nav) */
      e.preventDefault();
      show(term);
      return;
    }
    /* Tap outside any .defined-term: dismiss */
    if (popup && popup.classList.contains('visible')) {
      hide();
    }
  }, false);
}());
/* Reading aids on post pages. Desktop: a ruler on the bottom edge of the site nav that fills with reading
   progress, with a major tick at each section heading, and a square back-to-top control after one screen.
   Phone: a dock in the thumb zone with the previous part, the same ruler, the next part and back to top;
   it hides while scrolling down, returns on scroll up, and stays out of the way in the last screen, where
   the footer carries the same controls. Everything is read from the footer's data attributes. */
(function () {
  var chrome = document.querySelector('nav.post-chrome');
  var nav = document.getElementById('site-nav');
  var main = document.getElementById('main');
  if (!chrome || !nav || !main) { return; }
  var part = chrome.getAttribute('data-part');
  var parts = chrome.getAttribute('data-parts');
  var phone = window.matchMedia('(max-width: 768px)');
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text) { e.textContent = text; }
    return e;
  }
  function control(url, glyph, label) {
    var c;
    if (url) {
      c = el('a', 'rd-arrow', glyph);
      c.setAttribute('href', url);
      c.setAttribute('aria-label', label);
      c.setAttribute('title', label);
    } else {
      c = el('span', 'rd-arrow is-off', glyph);
      c.setAttribute('aria-hidden', 'true');
    }
    return c;
  }
  var ruler = el('div', 'read-ruler');
  ruler.setAttribute('aria-hidden', 'true');
  ruler.appendChild(el('i', 'read-fill'));
  nav.appendChild(ruler);
  var toTop = el('a', 'to-top', '↑');
  toTop.setAttribute('href', '#top');
  toTop.setAttribute('aria-label', 'Back to top');
  toTop.setAttribute('title', 'Back to top');
  document.body.appendChild(toTop);
  var dock = el('nav', 'read-dock');
  dock.setAttribute('aria-label', 'Reading controls');
  dock.appendChild(control(chrome.getAttribute('data-prev'), '←', part ? 'Previous part' : 'Older'));
  var mid = el('div', 'rd-mid');
  var status = el('span', 'rd-s');
  var where = el('span');
  if (part) {
    where.appendChild(el('b', '', 'Part ' + part));
    where.appendChild(document.createTextNode('/' + parts));
  }
  var pct = el('span', 'rd-pct', '0%');
  status.appendChild(where);
  status.appendChild(pct);
  var bar = el('span', 'rd-bar');
  bar.appendChild(el('i', 'read-fill'));
  mid.appendChild(status);
  mid.appendChild(bar);
  dock.appendChild(mid);
  dock.appendChild(control(chrome.getAttribute('data-next'), '→', part ? 'Next part' : 'Newer'));
  var dockTop = el('a', 'rd-top', '↑');
  dockTop.setAttribute('href', '#top');
  dockTop.setAttribute('aria-label', 'Back to top');
  dock.appendChild(dockTop);
  document.body.appendChild(dock);
  var fills = [ruler.firstChild, bar.firstChild];
  var end = 1;
  function measure() {
    var y = window.pageYOffset;
    end = Math.max(1, chrome.getBoundingClientRect().top + y - window.innerHeight);
    var heads = main.querySelectorAll('h2[id]');
    [ruler, bar].forEach(function (host) {
      var old = host.querySelectorAll('b');
      for (var i = 0; i < old.length; i++) { host.removeChild(old[i]); }
      for (var j = 0; j < heads.length; j++) {
        var f = Math.min(1, Math.max(0, (heads[j].getBoundingClientRect().top + y) / end));
        var t = el('b');
        t.style.left = (f * 100).toFixed(2) + '%';
        host.appendChild(t);
      }
    });
  }
  var lastY = window.pageYOffset;
  var ticking = false;
  var typing = false;
  function update() {
    ticking = false;
    var y = window.pageYOffset;
    var p = Math.min(1, Math.max(0, y / end));
    fills[0].style.width = fills[1].style.width = (p * 100).toFixed(1) + '%';
    pct.textContent = Math.round(p * 100) + '%';
    toTop.classList.toggle('is-on', y > window.innerHeight);
    if (phone.matches) {
      var doc = document.documentElement.scrollHeight;
      var lastScreen = y + window.innerHeight > doc - window.innerHeight;
      var down = y > lastY + 4;
      var up = y < lastY - 4;
      if (lastScreen || typing || down) {
        dock.classList.add('is-hidden');
      } else if (up || y < window.innerHeight) {
        dock.classList.remove('is-hidden');
      }
    }
    lastY = y;
  }
  function request() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', function () { measure(); request(); });
  window.addEventListener('load', function () { measure(); request(); });
  document.addEventListener('focusin', function (e) {
    if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable]')) { typing = true; request(); }
  });
  document.addEventListener('focusout', function () { typing = false; request(); });
  measure();
  update();
}());

/* ---- Reference anchors ----------------------------------------------------
   Citation markers link to #ref-N. Reference entries are written as
   paragraphs that start with <sup>[N]</sup>; give each the matching id
   (the last such paragraph wins, which is the reference list) so the
   marker jumps to its source. Existing ids are never overwritten. */
(function () {
  var main = document.getElementById('main') || document.body;
  var marks = main.querySelectorAll('p > sup:first-child');
  var found = {};
  for (var i = 0; i < marks.length; i++) {
    var sup = marks[i];
    var p = sup.parentNode;
    var m = /^\[(\d+)\]$/.exec(sup.textContent.trim());
    if (!m || p.firstChild !== sup && p.firstChild.textContent.trim() !== '') continue;
    found[m[1]] = p;
  }
  Object.keys(found).forEach(function (n) {
    if (!document.getElementById('ref-' + n)) {
      found[n].id = 'ref-' + n;
      found[n].classList.add('ref-entry');
    }
  });
  /* Older posts mark an entry with an empty <span id="ref-N"> at the start of
     its paragraph: move the id onto the paragraph so the whole entry is the target. */
  var spans = main.querySelectorAll('span[id^="ref-"]');
  for (var k = 0; k < spans.length; k++) {
    var sp = spans[k];
    if (sp.textContent.trim() === '' && sp.parentNode && sp.parentNode.tagName === 'P') {
      var par = sp.parentNode, rid = sp.id;
      sp.removeAttribute('id');
      par.id = rid;
      par.classList.add('ref-entry');
    }
  }
  /* Others write the reference list as a numbered list at the end of the post:
     when citations are still unresolved, number the items of the last ordered
     list that is long enough to hold every cited entry. */
  var cited = [], maxN = 0;
  main.querySelectorAll('a.cite-ref[href^="#ref-"]').forEach(function (a) {
    var h = a.getAttribute('href').slice(1);
    if (!document.getElementById(h)) { cited.push(h); maxN = Math.max(maxN, +h.slice(4)); }
  });
  if (cited.length) {
    var ols = main.querySelectorAll('ol');
    for (var q = ols.length - 1; q >= 0; q--) {
      var ol = ols[q], start = parseInt(ol.getAttribute('start') || '1', 10);
      var items = Array.prototype.filter.call(ol.children, function (c) { return c.tagName === 'LI'; });
      if (start + items.length - 1 < maxN) continue;
      items.forEach(function (li, idx) {
        var rid = 'ref-' + (start + idx);
        if (!document.getElementById(rid)) { li.id = rid; li.classList.add('ref-entry'); }
      });
      break;
    }
  }
  if (location.hash && /^#ref-\d+$/.test(location.hash)) {
    var t = document.getElementById(location.hash.slice(1));
    if (t) t.scrollIntoView();
  }
}());

/* ---------------------------------------------------------------
   Restless lettering — the accent word of a drawn title drifts slowly,
   every letter in a direction of its own.
   Used by: templates/posts.html, templates/section.html (.bb-t-beyond)
   CSS counterpart: sass/css/main.scss (.bb-letter / @keyframes bb-drift)
   CSS cannot move one letter of an SVG text, so the word is split into one
   text per letter, each placed where the browser had drawn it.
   --------------------------------------------------------------- */
(function () {
  var words = document.querySelectorAll('.bb-t-beyond');
  if (!words.length || !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function split(word) {
    var text = word.textContent, n = word.getNumberOfChars();
    if (!n || n !== text.length) return;
    var group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    for (var i = 0; i < n; i++) {
      var at = word.getStartPositionOfChar(i);
      var letter = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      letter.setAttribute('class', 'bb-t bb-t-beyond bb-letter');
      letter.setAttribute('font-size', word.getAttribute('font-size'));
      letter.setAttribute('x', at.x);
      letter.setAttribute('y', at.y);
      letter.setAttribute('rotate', word.getRotationOfChar(i));
      letter.textContent = text.charAt(i);
      group.appendChild(letter);
    }
    word.parentNode.replaceChild(group, word);
  }

  var fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  fonts.then(function () { words.forEach(split); });
}());

/* ---------------------------------------------------------------
   Layer stamps: printed the first time a layer appears under an h2.
   Later paragraphs of that layer get .layer-quiet: their stamp turns
   into a transparent strip over the bracket, still explained on hover,
   tap or focus and still read by screen readers.
   CSS counterpart: sass/css/main.scss (Layer runs)
   --------------------------------------------------------------- */
(function () {
  var nodes = document.querySelectorAll('h2, .layer-tag');
  var seen = {};
  for (var i = 0; i < nodes.length; i++) {
    var n = nodes[i];
    if (n.tagName === 'H2') { seen = {}; continue; }
    var host = n.parentElement;
    if (!host || host.firstElementChild !== n || (host.tagName !== 'P' && host.tagName !== 'LI')) continue;
    var m = /\blayer-(bound|fit|estimate|measured)\b/.exec(n.className);
    if (!m) continue;
    if (seen[m[1]]) host.classList.add('layer-quiet');
    else seen[m[1]] = true;
  }
}());
