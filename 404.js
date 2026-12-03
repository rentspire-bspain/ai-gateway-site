// 404.js — known-path guard + host branding for the branded 404 page (U-STATE-07, batch 71).
// The old catch-all redirect-to-root is gone: unknown paths stay on this real 404 page
// (served with HTTP 404 by Vercel's 404.html convention). Only the known-good paths that
// the v262 audit showed can miss the Vercel rewrites are still redirected to their pages.
(function () {
  "use strict";
  var p = (location.pathname || "").replace(/\/+$/, "");
  var map = { "/verify": "/verify.html", "/privacy": "/privacy.html", "/terms": "/terms.html" };
  if (map[p]) { location.replace(map[p] + location.search); return; }

  // host branding: the same project serves boundview.com and ai.spaincos.com
  var bv = /(^|\.)boundview\.com$/i.test(location.hostname);
  var name = bv ? "BoundView" : "ai.spaincos.com";
  var brand = document.getElementById("brandLink");
  if (brand) { brand.textContent = name; brand.href = bv ? "https://boundview.com/" : "https://ai.spaincos.com/"; }
  var home = document.getElementById("homeLink");
  if (home) { home.href = bv ? "https://boundview.com/" : "https://ai.spaincos.com/"; }
  document.title = "Page not found — " + name;
})();
