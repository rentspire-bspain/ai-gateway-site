/* favicon-live.js — v179 Perplexity-style dynamic favicon.
   - While a response is streaming: a scanning arc animates over the favicon
     (visual "session is working" signal in the tab bar).
   - When the response completes: a large green checkmark badge (about 60% of the
     icon) in the top-right corner.
   - The checkmark clears when the user returns to the tab, or after 3 seconds if they never left.
   v179: renders at 64px so the badge downsamples crisply at 16/32px tab sizes,
   and rewrites EVERY icon link (SVG + PNG) so the animated PNG always wins.
   Driven by window.__isSearching() polling (set in index.html) — zero changes
   to the search flow itself. Same-origin image => canvas stays untainted. */
(function () {
  "use strict";
  if (window.FaviconLive && window.FaviconLive._loaded) return;
  var SIZE = 64;
  // v429 FAVICON-REGRESSION FIX (owner incident 2026-12-02: "favicon regresses mid-search"):
  // the base image was HARDCODED to /favicon.webp — but production (bv-render host branding)
  // serves the real icon at /icons/boundview-favicon-48.webp, so the scanning animation swapped
  // the correct BoundView favicon for the generic one on every search. Draw from the page's
  // ACTUAL icon href, whatever the host branding served.
  var ICON = (function () {
    try {
      var el = document.querySelector('link[rel~="icon"], link[rel="shortcut icon"]');
      var h = el && el.getAttribute("href");
      if (h && h.indexOf("data:") !== 0) return h;
    } catch (e) {}
    return "/favicon.webp";
  })();
  var canvas = document.createElement("canvas");
  canvas.width = SIZE; canvas.height = SIZE;
  var ctx = canvas.getContext("2d");
  // v179: manage ALL icon links — index.html ships both an SVG link and a PNG
  // link; a single querySelector grabbed the SVG one and Chrome kept preferring
  // it, so the animation/checkmark never showed in the tab.
  var links = Array.prototype.slice.call(document.querySelectorAll('link[rel~="icon"], link[rel="shortcut icon"]'));
  if (!links.length) {
    var l = document.createElement("link"); l.rel = "icon"; document.head.appendChild(l); links = [l];
  }
  var originals = links.map(function (l) { return l.getAttribute("href") || ICON; });
  var base = new Image();
  var baseReady = false;
  base.onload = function () { baseReady = true; drawPlain(); };
  base.src = ICON;

  var state = "idle";          // idle | scanning | done
  var animTimer = null, angle = 0;

  function drawBase() {
    ctx.clearRect(0, 0, SIZE, SIZE);
    if (baseReady) {
      // cover-fit the square favicon
      ctx.drawImage(base, 0, 0, SIZE, SIZE);
    } else {
      ctx.fillStyle = "#0e2a47"; ctx.fillRect(0, 0, SIZE, SIZE);
    }
  }
  function setLink() {
    var url;
    try { url = canvas.toDataURL("image/png"); } catch (e) { return; }
    links.forEach(function (l) { try { l.setAttribute("href", url); } catch (e) {} });
  }
  function restoreLinks() {
    links.forEach(function (l, i) { try { l.setAttribute("href", originals[i]); } catch (e) {} });
  }

  function drawPlain() {
    state = "idle"; stopAnim(); restoreLinks();
  }
  function drawScanning() {
    drawBase();
    // scan ring: dark track + bright rotating arc (cyan→green gradient feel)
    var cx = SIZE / 2, cy = SIZE / 2, r = SIZE / 2 - 3;
    ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    var g = ctx.createLinearGradient(0, 0, SIZE, SIZE);
    g.addColorStop(0, "#22d3ee"); g.addColorStop(1, "#34d399");
    ctx.strokeStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, angle, angle + Math.PI * 0.75); ctx.stroke();
    setLink();
  }
  function drawDone() {
    drawBase();
    // Check badge at about 60% of the icon, top right, ringed in white so it stands off any icon or tab colour.
    var br = 19, cx = SIZE - br - 1.5, cy = br + 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, br, 0, Math.PI * 2);
    ctx.fillStyle = "#0fa958"; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.lineWidth = 6.5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(cx - 9.5, cy + 0.5); ctx.lineTo(cx - 3, cy + 7); ctx.lineTo(cx + 10, cy - 6.5); ctx.stroke();
    setLink();
  }
  function stopAnim() { if (animTimer) { clearInterval(animTimer); animTimer = null; } }
  function start() {
    if (state === "scanning") return;
    state = "scanning"; angle = 0;
    stopAnim();
    animTimer = setInterval(function () {
      angle += 0.55; if (angle > Math.PI * 2) angle -= Math.PI * 2;
      drawScanning();
    }, 90);
    drawScanning();
  }
  function done() {
    if (state === "done") return;
    stopAnim(); state = "done"; drawDone();
    // already looking at the page: show it briefly, then settle back
    if (!document.hidden && document.hasFocus()) setTimeout(function () { if (state === "done") drawPlain(); }, 3000);
  }

  // checkmark clears when the user comes back to the tab
  function onFocus() { if (state === "done") drawPlain(); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) onFocus(); });
  window.addEventListener("focus", onFocus);

  // driver: poll the search state (cheap, self-contained)
  var last = false;
  setInterval(function () {
    var busy = false;
    try { busy = window.__isSearching ? !!window.__isSearching() : false; } catch (e) {}
    if (busy && !last) start();
    else if (!busy && last) done();      // finished while away: show the check
    else if (!busy && state === "scanning") done();
    last = busy;
  }, 400);

  window.FaviconLive = { start: start, done: done, reset: drawPlain, _loaded: true };
})();
