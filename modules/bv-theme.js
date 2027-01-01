/* BoundView home page behaviour. Loaded only on boundview.com (api/bv-render.js). */
(function () {
  "use strict";
  /* global sb */
  var $ = function (id) { return document.getElementById(id); };
  function openConnectors() {
    var signIn = function () { var o = $("authOverlay"); if (o) o.style.display = "flex"; };
    try {
      // the page's client is a top-level const, so it is `sb`, never window.sb
      sb.auth.getSession().then(function (r) {
        if (r && r.data && r.data.session && window.SettingsUI) window.SettingsUI.open("connectors"); else signIn();
      }).catch(signIn);
    } catch (e) { signIn(); }
  }
  function selectTab(tab) {
    var list = tab.parentNode.querySelectorAll('[role="tab"]');
    for (var i = 0; i < list.length; i++) {
      var on = list[i] === tab;
      list[i].setAttribute("aria-selected", on ? "true" : "false");
      list[i].tabIndex = on ? 0 : -1;
      var p = $(list[i].getAttribute("aria-controls"));
      if (p) p.hidden = !on;
    }
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target : null;
    if (!t) return;
    var app = t.closest("[data-bv]");
    if (app) { if (app.getAttribute("data-bv") === "files") $("landingAttach").click(); else openConnectors(); return; }
    var ex = t.closest(".bv-ex");
    if (ex) {
      var box = $("landingInput");
      box.value = ex.getAttribute("data-fill");
      box.dispatchEvent(new Event("input", { bubbles: true }));
      box.focus();
      box.setSelectionRange(box.value.length, box.value.length);
      if (ex.getAttribute("data-attach")) $("landingAttach").click();
      return;
    }
    if (t.closest(".bv-mode-search")) {
      ["councilToggle", "deepResearchToggle"].forEach(function (id) { var b = $(id); if (b && b.classList.contains("active")) b.click(); });
      return;
    }
    var tab = t.closest('.bv-tabs [role="tab"]');
    if (tab) { selectTab(tab); return; }
    if (t.closest("#bvHistory")) { try { localStorage.setItem("bv-rail", "open"); } catch (e) {} var x = $("expandSidebar"); if (x) x.click(); return; }
    if (t.closest("#collapseSidebar")) { try { localStorage.removeItem("bv-rail"); } catch (e) {} }
  });
  document.addEventListener("keydown", function (ev) {
    var tab = ev.target && ev.target.closest ? ev.target.closest('.bv-tabs [role="tab"]') : null;
    if (!tab || (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft")) return;
    var list = [].slice.call(tab.parentNode.querySelectorAll('[role="tab"]'));
    var next = list[(list.indexOf(tab) + (ev.key === "ArrowRight" ? 1 : list.length - 1)) % list.length];
    next.focus(); selectTab(next);
  });
})();
