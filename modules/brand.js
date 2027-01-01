// v269 BRAND SEPARATION (owner directive 2026-11-18): ai.spaincos.com and BoundView.com
// share the ENTIRE capability estate (gateway, tools, skills, benchmarks, performance) but
// the brands are COMPLETELY SEPARATE. Zero cross-mentions on BoundView: no ai.spaincos.com,
// no Spain Companies, no spaincos emails — nothing that shows affiliation.
//
// This module runs FIRST (before every other script). It defines window.BRAND from the
// hostname and installs a DOM scrub that guarantees the rendered BoundView UI never shows
// the other brand, no matter what a shared string in the codebase says.
// v323 F-32 part 3: shared first-interaction gate. Modules that insert composer
// pills post-paint shifted the landing (CLS 0.79); shifts within 500ms of USER input
// are excluded from CLS, so deferring insertion to pointerdown/keydown is correct.
// focusin is deliberately excluded (autofocus fires it). Defined here because brand.js
// is the first script in <head>, so every module can rely on it existing.
(function () {
  var q = [];
  window.__onFirstInteraction = window.__onFirstInteraction || function (fn) {
    if (window.__interactionHappened) { try { fn(); } catch (e) {} return; }
    q.push(fn);
  };
  window.__fireInteraction = function () {
    if (window.__interactionHappened) return;
    window.__interactionHappened = true;
    var run = q; q = [];
    for (var i = 0; i < run.length; i++) { try { run[i](); } catch (e) {} }
    window.removeEventListener("pointerdown", window.__fireInteraction, true);
    window.removeEventListener("keydown", window.__fireInteraction, true);
  };
  // The finished layout is put together as soon as the page is parsed, not on the first click: waiting for a click
  // showed the earlier layout until then. The parts that move stay hidden until they are in place.
  var root = document.documentElement;
  if (root && root.classList) {
    root.classList.add("composing");
    try { if (localStorage.getItem("sb-bnxermyboeigvwonfrzx-auth-token")) root.classList.add("has-session"); } catch (e) {}
    var shown = function () { root.classList.remove("composing"); };
    // For a signed-in visitor some of the buttons under the search box arrive with separately loaded files, so the row
    // is shown once, when the last of them is there, not as each one lands.
    var whenRowComplete = function () {
      var signedIn = false;
      try { signedIn = !!localStorage.getItem("sb-bnxermyboeigvwonfrzx-auth-token"); } catch (e) {}
      var since = Date.now();
      (function check() {
        var row = document.getElementById("landingPills");
        if (!signedIn || !row || row.querySelector(".ml-pill") || Date.now() - since > 4000) shown(); else setTimeout(check, 50);
      })();
    };
    // A visitor at the sign-in box cannot see the page yet: theirs is assembled by the click that leaves the box, which
    // also keeps late cards from counting as the page's largest paint.
    var gated = false;
    try { gated = /^\/(index\.html)?$/.test(location.pathname) && !location.search && !location.hash && !localStorage.getItem("sb-bnxermyboeigvwonfrzx-auth-token"); } catch (e) {}
    window.__onFirstInteraction(whenRowComplete);
    if (!gated) document.addEventListener("DOMContentLoaded", function () { setTimeout(window.__fireInteraction, 0); });
    if (!gated) setTimeout(shown, 12000); // only if the page never finishes parsing
  }
  window.addEventListener("pointerdown", window.__fireInteraction, { passive: true, capture: true });
  window.addEventListener("keydown", window.__fireInteraction, { passive: true, capture: true });
})();

(function () {
  var host = (location.hostname || "").toLowerCase();
  var isBV = host.indexOf("boundview") !== -1;
  window.BRAND = isBV
    ? { name: "BoundView", short: "BoundView", domain: "boundview.com", company: "BoundView",
        supportEmail: "support@boundview.com", title: "BoundView — Answers in the open.", tagline: "Answers in the open.",
        isBoundView: true }
    : { name: "ai.spaincos.com", short: "ai.spaincos", domain: "ai.spaincos.com", company: "Spain Companies",
        supportEmail: "bspain@spaincos.com", title: "ai.spaincos.com — Where knowledge begins", tagline: "Where knowledge begins",
        isBoundView: false };

  // ---- BoundView scrub: the rendered UI must carry ZERO other-brand strings ----
  // v333 (loop run 10, 2026-11-24) BUG FIX: this used to be a bare `if (!isBV) return;`
  // which aborted the ENTIRE module on the private workspace host — including the
  // seoHeads() noindex below (unreachable dead code). ai.spaincos.com was therefore
  // fully indexable. On non-BV hosts we skip only the scrub machinery and still run
  // the SEO head (noindex, nofollow) and the branded title.
  if (!isBV) {
    function bootAG() {
      try {
        document.title = window.BRAND.title;
        seoHeads();
      } catch (e) { /* never break the page over branding */ }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootAG);
    else bootAG();
    return;
  }
  var MAP = [
    // addresses first: a link must stay a link
    [/(https?:\/\/)ai\.spaincos\.com/gi, "$1boundview.com"],
    [/ai\.spaincos\.com/gi, "BoundView"],
    [/ai-spaincos/gi, "BoundView"],
    [/spaincos-icon\.svg/gi, "boundview-icon.svg"],
    [/Spain Companies/gi, "BoundView"],
    [/spaincos\.com/gi, "boundview.com"],
    [/@spaincos/gi, "@boundview"],
    [/you@boundview\.com/gi, "you@boundview.com"],
    [/\bspaincos\b/gi, "BoundView"],
    // cosmetic final pass: "ai.spaincos" -> "ai.BoundView" reads awkward; it's just "BoundView"
    [/ai\.BoundView\b/gi, "BoundView"]
  ];
  // Most text never mentions the other brand, so it is passed over without running any of the rewrites.
  var NEEDS_SCRUB = /spaincos|spain companies|ai\.boundview|you@/i;
  function scrubText(t) {
    if (!NEEDS_SCRUB.test(t)) return t;
    var out = t;
    // v299 CRITICAL FIX: never rewrite EMAIL ADDRESSES. The signed-in account's
    // real email (e.g. bspain@spaincos.com) is USER DATA, not brand copy — the
    // scrub was rewriting it to a fabricated boundview address, misrepresenting
    // which account is logged in (owner report 2026-11-21: "why is my login now
    // bspain@boundview.com?"). Brand copy never carries a @spaincos.com user
    // address; support email is set directly from BRAND.supportEmail. Tokenize
    // email-like tokens, apply the MAP around them, restore them verbatim.
    var emails = [];
    out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, function (m) {
      emails.push(m);
      return "\u0000E" + (emails.length - 1) + "\u0000";
    });
    for (var i = 0; i < MAP.length; i++) out = out.replace(MAP[i][0], MAP[i][1]);
    out = out.replace(/\u0000E(\d+)\u0000/g, function (_, n) { return emails[+n]; });
    // exception: the login placeholder is BRAND COPY, not a real address
    if (/^you@/.test(out) || out === "you@spaincos.com") out = "you@boundview.com";
    return out;
  }
  // v288 CRITICAL FIX: NEVER scrub text inside <script> (or <style>) elements. A script's
  // content is a text node, and this module runs synchronously in <head> with a
  // MutationObserver that fires in microtasks WHILE THE PARSER IS STILL STREAMING the
  // document. The observer rewrote the main inline script's source mid-parse
  // ("ai.spaincos.com" -> "BoundView" inside the JS), so the browser computed the CSP
  // sha256 from the MUTATED text -> hash mismatch -> the main script was blocked by
  // script-src-elem -> `sb` (the whole app) never defined -> login silently dead on
  // boundview.com (live-verified via securitypolicyviolation capture). ai.spaincos.com is
  // unaffected because the scrub only runs when the hostname contains "boundview".
  // Script text is never rendered, so scrubbing it was pointless AND fatal.
  function isProtectedText(node) {
    var p = node.parentElement;
    return !!p && (p.tagName === "SCRIPT" || p.tagName === "STYLE");
  }
  function scrubNode(node) {
    try {
      if (node.nodeType === 3) { // text node
        if (isProtectedText(node)) return;
        var s = scrubText(node.nodeValue || "");
        if (s !== node.nodeValue) node.nodeValue = s;
      } else if (node.nodeType === 1) { // element
        var attrs = node.attributes;
        for (var i = 0; i < attrs.length; i++) {
          var a = attrs[i];
          var v = a.nodeValue || "";
          var nv = scrubText(v);
          if (nv !== v) a.nodeValue = nv;
        }
        // swap the brand icon asset
        if (node.tagName === "IMG" && /spaincos-icon/i.test(node.getAttribute("src") || "")) {
          node.setAttribute("src", "/boundview-icon.svg");
        }
      }
    } catch (e) { /* never break the page over branding */ }
  }
  function scrubAll(root) {
    if (!root) return;
    // v274 FIX: the walker never visits the ROOT node itself — dynamically-set text
    // (modules writing textContent on existing elements) arrived as added TEXT-node
    // roots and escaped the scrub (live-verified: "Welcome to ai.spaincos" survived
    // on boundview.com). Scrub the root first, then its descendants.
    scrubNode(root);
    if (root.nodeType === 1) {
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null, false);
      while (walker.nextNode()) scrubNode(walker.currentNode);
    }
  }
  // ---- v281 BOUNDVIEW BRAND ASSETS: swap the static brand links (favicon set,
  // apple-touch-icon, PWA manifest, og:image) to the BoundView kit. Same runtime
  // pattern as the icon swap — the files ship in the repo; only boundview.com
  // requests them. Crawler note: social previews read og:image without JS, so
  // boundview.com's og:image also needs the Vercel headers pass (see doc §30h).
  function swapLinks() {
    try {
      var links = document.head ? document.head.getElementsByTagName("link") : [];
      for (var i = 0; i < links.length; i++) {
        var l = links[i];
        var rel = (l.getAttribute("rel") || "").toLowerCase();
        var href = l.getAttribute("href") || "";
        if (/icon|apple-touch|manifest/.test(rel)) {
          if (/(spaincos|favicon\.png|favicon\.webp|apple-touch-icon\.png|icons\/icon-|manifest\.webmanifest)/i.test(href)) {
            if (/apple-touch/.test(rel)) l.setAttribute("href", "/icons/boundview-apple-touch-icon.webp");
            else if (/manifest/.test(rel)) l.setAttribute("href", "/boundview-manifest.webmanifest");
            else if (/\.png/i.test(href)) l.setAttribute("href", "/icons/boundview-favicon-48.png");
            else l.setAttribute("href", "/boundview-icon.svg");
          }
        }
      }
      if (document.head) {
        var metas = document.head.getElementsByTagName("meta");
        for (var j = 0; j < metas.length; j++) {
          var mp = (metas[j].getAttribute("property") || "") + (metas[j].getAttribute("name") || "");
          if (/og:image|twitter:image/i.test(mp)) metas[j].setAttribute("content", "/icons/boundview-og-image.png");
        }
      }
    } catch (e) { /* never break the page over branding */ }
  }
  // v262 (UX debug-loop 2026-11-20): SEO heads. The private workspace host gets noindex
  // (it must not be indexed under the BoundView title); the public BoundView host gets
  // description/og/canonical/JSON-LD. Static per-host HTML heads are E11 owner item.
  function seoHeads() {
    var head = document.head;
    function meta(k, v, attr) {
      var el = document.createElement("meta");
      el.setAttribute(attr || (k.charAt(0) === "#" ? "itemprop" : "name"), k.replace(/^#/, ""));
      el.setAttribute("content", v);
      head.appendChild(el);
    }
    if (isBV) {
      if (!document.querySelector('meta[name="description"]')) meta("description", "BoundView: answers in the open. Written by open-weight models, with sources you can check.");
      meta("og:title", "BoundView");
      meta("og:description", "Answers in the open. Written by open-weight models. Sources you can check.");
      meta("og:type", "website");
      meta("og:url", "https://boundview.com/");
      meta("og:site_name", "BoundView");
      meta("twitter:card", "summary");
      // v351: bv-render now injects the canonical statically in the pre-JS HTML —
      // only add the runtime copy if the static one is missing (no duplicates).
      if (!document.querySelector('link[rel="canonical"]')) {
        var c = document.createElement("link"); c.setAttribute("rel", "canonical"); c.setAttribute("href", "https://boundview.com/"); head.appendChild(c);
      }
      var ld = document.createElement("script"); ld.setAttribute("type", "application/ld+json");
      if (!document.querySelector('script[type="application/ld+json"][data-bv]')) { // bv-render injects the same graph server-side
        ld.setAttribute("data-bv", "1");
        ld.textContent = JSON.stringify({"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"https://boundview.com/#org","name":"BoundView","url":"https://boundview.com/","logo":"https://boundview.com/icons/boundview-icon-512.png","contactPoint":{"@type":"ContactPoint","contactType":"customer support","email":"support@boundview.com"}},{"@type":"WebSite","@id":"https://boundview.com/#website","name":"BoundView","url":"https://boundview.com/","publisher":{"@id":"https://boundview.com/#org"}},{"@type":"WebApplication","@id":"https://boundview.com/#app","name":"BoundView","url":"https://boundview.com/","description":"AI research with sources, and Neurons rewards for verified activity.","applicationCategory":"BusinessApplication","operatingSystem":"Web","browserRequirements":"Requires JavaScript","publisher":{"@id":"https://boundview.com/#org"}},{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"BoundView","item":"https://boundview.com/"}]}]});
        head.appendChild(ld);
      }
    } else {
      meta("robots", "noindex, nofollow");
    }
  }

  function start() {
    scrubAll(document.documentElement);
    swapLinks();
    document.title = window.BRAND.title;
    seoHeads();
  }
  // v283 PRE-PAINT SCRUB: brand.js loads synchronously in <head> — the observer
  // starts IMMEDIATELY (not on DOMContentLoaded), so every node the parser or the
  // SPA adds is scrubbed in a microtask BEFORE the browser paints it. Combined with
  // the server-side transform (api/bv-render.js), the wrong brand never paints.
  if (window.MutationObserver) {
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.addedNodes && m.addedNodes.length) {
          for (var j = 0; j < m.addedNodes.length; j++) scrubAll(m.addedNodes[j]);
        }
        if (m.type === "characterData" && m.target) scrubNode(m.target);
      }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
