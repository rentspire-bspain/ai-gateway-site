/* connector-matrix.js — derives Live / Coming tags on the landing connector table from
   /api/oauth-config (a provider is Live when it has a clientId configured). */
(function (root) {
  "use strict";
  var doc = root && root.document;
  function apply(providers) {
    if (!doc) return 0;
    var n = 0;
    var items = doc.querySelectorAll("[data-conn-provider]");
    for (var i = 0; i < items.length; i++) {
      var it = items[i], id = it.getAttribute("data-conn-provider");
      var tag = it.querySelector(".conn-tag");
      if (!tag || !id) continue;
      var live = !!(providers && providers[id] && providers[id].clientId);
      var name = it.getAttribute("data-conn-name") || id;
      tag.className = "conn-tag " + (live ? "live" : "pending");
      tag.textContent = live ? name + " \u00b7 Live" : "Coming";
      it.setAttribute("data-conn-live", live ? "1" : "0");
      n++;
    }
    return n;
  }
  function load() {
    if (!root.fetch) return;
    root.fetch("/api/oauth-config", { headers: { Accept: "application/json" }, cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.providers) apply(d.providers); })
      .catch(function () {});
  }
  var api = { apply: apply, load: load };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ConnectorMatrix = api;
  if (doc) { if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", load); else load(); }
})(typeof window !== "undefined" ? window : this);
