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
  var types = links.map(function (l) { return l.getAttribute("type"); });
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
    links.forEach(function (l) { try { l.setAttribute("type", "image/png"); l.setAttribute("href", url); } catch (e) {} });
  }
  function restoreLinks() {
    links.forEach(function (l, i) {
      try { l.setAttribute("href", originals[i]); if (types[i]) l.setAttribute("type", types[i]); else l.removeAttribute("type"); } catch (e) {}
    });
  }

  function drawPlain() {
    state = "idle"; stopAnim(); restoreLinks();
  }
  /* BoundView: while working, the three outer colours of the open cube travel around it and the core glows.
     Same geometry as boundview-icon.svg (64px box). */
  var BV = document.documentElement.classList.contains("bvx");
  var HUE = [["#7cffe4", "#12e3bc"], ["#6e52ff", "#3a17e8"], ["#ff5fa2", "#f5146b"]];
  var turn = 0;
  function mix(a, b, f) {
    return "#" + [1, 3, 5].map(function (i) {
      return ("0" + Math.round(parseInt(a.substr(i, 2), 16) * (1 - f) + parseInt(b.substr(i, 2), 16) * f).toString(16)).slice(-2);
    }).join("");
  }
  function face(pts, from, to) {
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    var g = ctx.createLinearGradient(Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys));
    g.addColorStop(0, from); g.addColorStop(1, to);
    ctx.fillStyle = g; ctx.strokeStyle = to; ctx.lineWidth = 0.7; ctx.lineJoin = "round";
    ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  function drawCube(t) {
    var spin = (t % 1) * 3, n = Math.floor(spin), f = spin - n, glow = 0.5 - 0.5 * Math.cos(t * Math.PI * 4);
    function side(i) { var p = HUE[(i + n) % 3], q = HUE[(i + n + 1) % 3]; return [mix(p[0], q[0], f), mix(p[1], q[1], f)]; }
    var c0 = side(0), c1 = side(1), c2 = side(2);
    ctx.clearRect(0, 0, SIZE, SIZE);
    face([[32, 32], [5, 16.5], [32, 1], [59, 16.5]], c0[0], c0[1]);
    face([[32, 32], [5, 16.5], [5, 47.5], [32, 63]], c1[0], c1[1]);
    face([[32, 32], [59, 16.5], [59, 47.5], [32, 63]], c2[0], c2[1]);
    face([[32, 50.6], [15.8, 41.3], [32, 32], [48.2, 41.3]], mix("#fff6b0", "#ffffff", glow), mix("#ffd400", "#fff08a", glow));
    face([[15.8, 22.7], [32, 13.4], [32, 32], [15.8, 41.3]], mix("#ffc400", "#ffe45c", glow), mix("#ff9e00", "#ffc933", glow));
    face([[48.2, 22.7], [32, 13.4], [32, 32], [48.2, 41.3]], mix("#ff9e00", "#ffc933", glow), mix("#ff6a00", "#ff9e1f", glow));
  }
  function drawScanning() {
    if (BV) { drawCube(turn); setLink(); return; }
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
    turn = 0;
    animTimer = setInterval(function () {
      angle += 0.55; if (angle > Math.PI * 2) angle -= Math.PI * 2;
      turn = (turn + 0.055) % 1; // one trip round the cube in about 1.6 s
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
