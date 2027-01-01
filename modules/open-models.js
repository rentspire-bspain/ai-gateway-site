/* The menu's "New open-weight models" group. The list is kept current by the daily model-watch job, so a new
   release shows up without a code change. The default writer is not affected. */
(function () {
  "use strict";
  /* global sb, MODEL_OVERRIDES */
  var sel = document.getElementById("modelSel");
  if (!sel || typeof sb === "undefined" || typeof MODEL_OVERRIDES === "undefined") return;
  var labels = {};
  // answers report ids with or without a dated suffix, so match the id or id plus "-<digits>"
  window.__openLabel = function (m) {
    var s = String(m);
    for (var id in labels) if (s === id || (s.indexOf(id + "-") === 0 && /^\d+$/.test(s.slice(id.length + 1)))) return labels[id];
    return "";
  };
  sb.from("open_models").select("id,label").eq("status", "active").order("aa_index", { ascending: false }).then(function (res) {
    var rows = (res && res.data) || [];
    if (!rows.length || sel.querySelector('optgroup[data-open]')) return;
    var group = document.createElement("optgroup");
    group.label = "New open-weight models";
    group.setAttribute("data-open", "1");
    rows.forEach(function (row) {
      var value = "om:" + row.id;
      labels[row.id] = row.label;
      MODEL_OVERRIDES[value] = row.id;
      var o = document.createElement("option");
      o.value = value;
      o.textContent = row.label;
      o.title = row.label + ", added automatically";
      group.appendChild(o);
    });
    sel.appendChild(group);
    // restore a saved choice from this group (it did not exist when the menu was first restored)
    try { var saved = localStorage.getItem("pplx-model"); if (saved && saved.indexOf("om:") === 0 && MODEL_OVERRIDES[saved]) sel.value = saved; } catch (e) {}
  });
})();
