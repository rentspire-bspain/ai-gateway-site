/* answer-tables.js — v428: deterministic table tooling for answers (owner directive 2026-12-08).
   1. CSV export + copy on every answer table (RFC 4180 quoting, citation chips stripped).
   2. Chart lane: a table with a label column + numeric column (3-14 rows) auto-renders an
      inline SVG chart beneath it. DATED label column (>=4 rows, every label parses as a date,
      month-year, quarter or ISO date) renders a LINE chart, otherwise a horizontal BAR chart.
   Data comes ONLY from the answer's own cited table cells — never model-invented numbers.
   Responsive: charts use a viewBox + width:100% so phones never clip labels or values.
   Pure helpers are exported (module.exports / root.AnswerTables) so qa/answer-tables.test.js
   can run the exact shipped source. Spec: qa-reports/chart-lane-spec.md. */
(function (root) {
  "use strict";

  var NUM_RE = /^[$€£]?\s*-?[\d,.]+\s*(?:[%\u2013\u2014\-\s]*[\d,.]+\s*)?(?:\s*(?:billion|million|thousand|units?|bps?|basis points|B|M|K))?\s*%?$/;
  function isNumCell(s) { var x = String(s == null ? "" : s).trim(); return NUM_RE.test(x) && /\d/.test(x); }
  function num(s) {
    var m = String(s == null ? "" : s).replace(/[$,%\s]/g, "").match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  }

  var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  // Returns a sortable timestamp for date-like labels, else null.
  function parseDateLabel(s) {
    var x = String(s == null ? "" : s).replace(/\[\d+\]/g, "").trim();
    var m;
    if ((m = x.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/))) return Date.UTC(+m[1], +m[2] - 1, m[3] ? +m[3] : 1);
    if ((m = x.match(/^([A-Za-z]{3,9})\.?\s+(?:(\d{1,2}),?\s+)?(\d{4})$/)) && MONTHS[m[1].slice(0, 3).toLowerCase()] !== undefined) {
      return Date.UTC(+m[3], MONTHS[m[1].slice(0, 3).toLowerCase()], m[2] ? +m[2] : 1);
    }
    if ((m = x.match(/^Q([1-4])\s*['’]?\s*(\d{4}|\d{2})$/i))) { var yy = +m[2] < 100 ? 2000 + +m[2] : +m[2]; return Date.UTC(yy, (+m[1] - 1) * 3, 1); }
    if ((m = x.match(/^(\d{4})\s*Q([1-4])$/i))) return Date.UTC(+m[1], (+m[2] - 1) * 3, 1);
    if ((m = x.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) return Date.UTC(+m[3], +m[1] - 1, +m[2]);
    return null;
  }

  function cleanCell(text) {
    return String(text == null ? "" : text).replace(/\s*\[\d+\]/g, "").replace(/\s+/g, " ").trim();
  }

  function csvField(v) {
    var s = String(v == null ? "" : v);
    // neutralise spreadsheet formula injection (CSV injection) — prefix a quote
    if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(?:[.,]\d+)*%?$/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCsv(head, rows) {
    var lines = [];
    if (head && head.length) lines.push(head.map(csvField).join(","));
    rows.forEach(function (r) { lines.push(r.map(csvField).join(",")); });
    return lines.join("\r\n") + "\r\n";
  }

  // Chart spec from a parsed table. Returns null when the table isn't chartable.
  function chartSpec(head, rows) {
    if (rows.length < 3 || rows.length > 60) return null;
    var cols = rows[0].length, valCol = -1, labCol = -1, c;
    for (c = 1; c < Math.min(cols, 4) && valCol < 0; c++) {
      if (rows.every(function (r) { return r[c] != null && isNumCell(r[c]); })) valCol = c;
    }
    if (valCol < 0) return null;
    for (c = 0; c < valCol; c++) {
      if (rows.every(function (r) { return r[c] != null && r[c] !== "" && !isNumCell(r[c]); })) { labCol = c; break; }
    }
    if (labCol < 0) return null;
    var pts = rows.map(function (r) { return { label: r[labCol], value: num(r[valCol]), t: parseDateLabel(r[labCol]) }; })
      .filter(function (d) { return d.label && isFinite(d.value); });
    if (pts.length < 3) return null;
    var dated = pts.length >= 4 && pts.every(function (d) { return d.t !== null; });
    if (dated) pts.sort(function (a, b) { return a.t - b.t; });
    if (!dated && pts.length > 14) return null;
    var unit = /%/.test(rows[0][valCol]) || /\b(rate|yield|percent|%)\b/i.test(head && head[valCol] || "") ? "%" : "";
    return { kind: dated ? "line" : "bar", points: pts, unit: unit, title: (head && head[valCol]) || "" };
  }

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function fmt(v) { return Math.abs(v) >= 1000 ? Math.round(v).toLocaleString("en-US") : String(Math.round(v * 100) / 100); }

  function barSvg(spec) {
    var d = spec.points, rowH = 26, pad = 8;
    var labelW = Math.min(350, Math.max(130, Math.ceil(Math.max.apply(null, d.map(function (p) { return p.label.length; })) * 6.2)));
    var barW = 300, W = labelW + barW + 70, H = d.length * rowH + pad * 2 + 6;
    var max = Math.max.apply(null, d.map(function (p) { return Math.abs(p.value); })) || 1, y = pad + 4, g = "";
    d.forEach(function (p) {
      var w = Math.max(2, Math.round(Math.abs(p.value) / max * barW));
      g += '<text x="' + (labelW - 6) + '" y="' + (y + 13) + '" text-anchor="end" font-size="11" fill="currentColor" opacity="0.85">' + esc(p.label.slice(0, 56)) + "</text>" +
        '<rect x="' + labelW + '" y="' + y + '" width="' + w + '" height="16" rx="3" fill="var(--accent, #3b82f6)" opacity="' + (p.value < 0 ? 0.55 : 0.9) + '"/>' +
        '<text x="' + (labelW + w + 6) + '" y="' + (y + 13) + '" font-size="11" fill="currentColor">' + fmt(p.value) + "</text>";
      y += rowH;
    });
    return '<svg role="img" aria-label="Bar chart of the table above" viewBox="0 0 ' + W + " " + H + '" width="100%" style="max-width:' + W + 'px;height:auto" preserveAspectRatio="xMinYMin meet">' + g + "</svg>";
  }

  function lineSvg(spec) {
    var d = spec.points, W = 640, H = 240, L = 46, R = 18, T = 16, B = 36;
    var vals = d.map(function (p) { return p.value; });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    var padv = (hi - lo) * 0.12 || Math.abs(hi) * 0.05 || 1; lo -= padv; hi += padv;
    var t0 = d[0].t, t1 = d[d.length - 1].t, span = (t1 - t0) || 1;
    function X(p) { return L + (p.t - t0) / span * (W - L - R); }
    function Y(v) { return T + (hi - v) / (hi - lo) * (H - T - B); }
    var g = "", i, gridN = 4;
    for (i = 0; i <= gridN; i++) {
      var gv = lo + (hi - lo) * i / gridN, gy = Y(gv);
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '" stroke="currentColor" opacity="0.12"/>' +
        '<text x="' + (L - 6) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="currentColor" opacity="0.7">' + fmt(gv) + spec.unit + "</text>";
    }
    var path = d.map(function (p, k) { return (k ? "L" : "M") + X(p).toFixed(1) + " " + Y(p.value).toFixed(1); }).join(" ");
    var area = path + " L" + X(d[d.length - 1]).toFixed(1) + " " + (H - B) + " L" + X(d[0]).toFixed(1) + " " + (H - B) + " Z";
    g += '<path d="' + area + '" fill="var(--accent, #3b82f6)" opacity="0.10"/>' +
      '<path d="' + path + '" fill="none" stroke="var(--accent, #3b82f6)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>';
    d.forEach(function (p) { g += '<circle cx="' + X(p).toFixed(1) + '" cy="' + Y(p.value).toFixed(1) + '" r="3" fill="var(--accent, #3b82f6)"><title>' + esc(p.label) + ": " + fmt(p.value) + spec.unit + "</title></circle>"; });
    // x labels: first and last always; intermediate labels every `step` points but only when they keep
    // >= 78 viewBox units clear of the last label and of the previously drawn label (live audit
    // 2026-12-08: "Nov 2026" and "Dec 2026" overprinted each other).
    var step = Math.max(1, Math.ceil(d.length / 6)), lastX = X(d[d.length - 1]), prevX = -1e9, MINGAP = 78;
    d.forEach(function (p, k) {
      var x = X(p), isLast = k === d.length - 1;
      if (!(k === 0 || isLast || (k % step === 0 && lastX - x >= MINGAP && x - prevX >= MINGAP))) return;
      prevX = x;
      var anchor = k === 0 ? "start" : (isLast ? "end" : "middle");
      g += '<text x="' + x.toFixed(1) + '" y="' + (H - B + 16) + '" text-anchor="' + anchor + '" font-size="10.5" fill="currentColor" opacity="0.75">' + esc(p.label.slice(0, 12)) + "</text>";
    });
    // callouts: latest value, high, low
    var last = d[d.length - 1], imax = vals.indexOf(Math.max.apply(null, vals)), imin = vals.indexOf(Math.min.apply(null, vals));
    g += '<text x="' + (X(last) - 6).toFixed(1) + '" y="' + (Y(last.value) - 8).toFixed(1) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="currentColor">' + fmt(last.value) + spec.unit + "</text>";
    // v430: callouts stay inside the plot box. A peak/trough at the first or last point used to centre its label on
    // the point, overprinting the y-axis tick labels (live audit, 24-month ask). Anchor start/end near the edges.
    function callout(pt, txt, dy) {
      var half = txt.length * 3.1, x = X(pt), anchor = "middle";
      if (x - half < L + 2) { anchor = "start"; x = x + 6; }
      else if (x + half > W - R) { anchor = "end"; x = x - 6; }
      return '<text x="' + x.toFixed(1) + '" y="' + (Y(pt.value) + dy).toFixed(1) + '" text-anchor="' + anchor + '" font-size="10.5" fill="currentColor" opacity="0.8">' + txt + "</text>";
    }
    if (imax !== d.length - 1) g += callout(d[imax], "high " + fmt(d[imax].value), -8);
    if (imin !== d.length - 1 && imin !== imax) g += callout(d[imin], "low " + fmt(d[imin].value), 16);
    return '<svg role="img" aria-label="Line chart of the table above: ' + esc(spec.title) + '" viewBox="0 0 ' + W + " " + H + '" width="100%" style="max-width:' + W + 'px;height:auto" preserveAspectRatio="xMinYMin meet">' + g + "</svg>";
  }

  // ---- DOM layer -------------------------------------------------------------------------
  function readTable(tbl) {
    var trs = Array.prototype.slice.call(tbl.querySelectorAll("tr"));
    function cells(tr) {
      return Array.prototype.slice.call(tr.querySelectorAll("th,td")).map(function (td) {
        var clone = td.cloneNode ? td.cloneNode(true) : td;
        if (clone.querySelectorAll) Array.prototype.slice.call(clone.querySelectorAll(".cite-chip, sup")).forEach(function (n) { n.parentNode && n.parentNode.removeChild(n); });
        return cleanCell(clone.textContent);
      });
    }
    var all = trs.map(cells).filter(function (r) { return r.length; });
    return { head: all[0] || [], rows: all.slice(1) };
  }

  function download(name, text, doc) {
    var blob = new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = (doc || document).createElement("a");
    a.href = url; a.download = name; a.style.display = "none";
    (doc || document).body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.parentNode && a.parentNode.removeChild(a); }, 1500);
  }

  function addToolbar(tbl, idx) {
    var bar = document.createElement("div");
    bar.className = "table-tools"; bar.setAttribute("data-table-tools", "1");
    bar.style.cssText = "display:flex;gap:6px;justify-content:flex-end;margin:6px 0 4px";
    function mk(label, aria, fn) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "table-tools-btn"; b.textContent = label; b.setAttribute("aria-label", aria);
      b.style.cssText = "font:600 11.5px/1 var(--font-sans,sans-serif);padding:7px 11px;min-height:30px;border:1px solid var(--border,#d6d3d1);border-radius:8px;background:var(--bg-elevated,#fff);color:var(--text-muted,#555);cursor:pointer";
      b.addEventListener("click", function () { fn(b); });
      return b;
    }
    bar.appendChild(mk("Download CSV", "Download this table as a CSV file", function (b) {
      var t = readTable(tbl);
      var title = (document.title || "table").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 40).toLowerCase() || "table";
      download(title + "-table-" + (idx + 1) + ".csv", toCsv(t.head, t.rows));
      var o = b.textContent; b.textContent = "Downloaded"; setTimeout(function () { b.textContent = o; }, 1500);
    }));
    bar.appendChild(mk("Copy", "Copy this table as tab-separated text", function (b) {
      var t = readTable(tbl);
      var tsv = [t.head].concat(t.rows).map(function (r) { return r.join("\t"); }).join("\n");
      var done = function () { var o = b.textContent; b.textContent = "Copied"; setTimeout(function () { b.textContent = o; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tsv).then(done, done); else done();
    }));
    tbl.parentNode.insertBefore(bar, tbl);
  }

  function enhance(rootEl) {
    try {
      var tables = rootEl.querySelectorAll("table");
      Array.prototype.forEach.call(tables, function (tbl, idx) {
        if (tbl.dataset && tbl.dataset.charted) return;
        if (tbl.dataset) tbl.dataset.charted = "1";
        var t = readTable(tbl);
        if (!t.rows.length) return;
        try { addToolbar(tbl, idx); } catch (e) { /* toolbar must never break the answer */ }
        var spec = chartSpec(t.head, t.rows);
        if (!spec) return;
        var wrap = document.createElement("div");
        wrap.className = "chart-lane"; wrap.setAttribute("data-chart-lane", spec.kind);
        wrap.style.cssText = "margin:8px 0 16px;overflow-x:auto;border:1px solid var(--border,#e5e7eb);border-radius:10px;padding:8px;background:var(--bg-surface,transparent)";
        wrap.innerHTML = (spec.kind === "line" ? lineSvg(spec) : barSvg(spec)) +
          '<div style="font-size:10.5px;opacity:.65;margin-top:2px">Chart rendered from the table above \u2014 values as cited in the answer.</div>';
        tbl.insertAdjacentElement("afterend", wrap);
      });
    } catch (e) { /* the chart lane must never break the answer */ }
  }

  var api = { enhance: enhance, chartSpec: chartSpec, toCsv: toCsv, csvField: csvField, parseDateLabel: parseDateLabel,
    isNumCell: isNumCell, num: num, lineSvg: lineSvg, barSvg: barSvg, readTable: readTable };
  root.AnswerTables = api;
  root.renderTableCharts = enhance;   // back-compat with the v427 call site
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root.BUILD && root.BUILD.modules) root.BUILD.modules.push({ id: "answer-tables", init: function () {} });
})(typeof window !== "undefined" ? window : globalThis);
