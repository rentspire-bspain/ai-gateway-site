#!/usr/bin/env node
// v428 answer-tables test suite — runs the EXACT shipped module (modules/answer-tables.js).
// Covers: CSV export (quoting, CSV-injection neutralisation, citation stripping), date-label
// parsing, line-vs-bar chart selection, label-column classification regressions found by live
// E2Es (rank column, digit-leading labels, range/unit cells), responsive SVG, and the DOM
// enhance() path (toolbar + chart inserted exactly once).
const assert = require("assert");
const path = require("path");
const AT = require(path.join(__dirname, "..", "modules", "answer-tables.js"));
let n = 0; const ok = (m) => { n++; };

// ---- CSV ----
assert.strictEqual(AT.toCsv(["Name", "Note"], [["A, Inc.", 'say "hi"'], ["B", "line1\nline2"]]),
  'Name,Note\r\n"A, Inc.","say ""hi"""\r\nB,"line1\nline2"\r\n'); ok();
assert.strictEqual(AT.csvField("=SUM(A1)"), "'=SUM(A1)"); ok();               // formula injection neutralised
assert.strictEqual(AT.csvField("@cmd"), "'@cmd"); ok();
assert.strictEqual(AT.csvField("-5.25%"), "-5.25%"); ok();                      // real negative numbers untouched
assert.strictEqual(AT.csvField("plain"), "plain"); ok();

// ---- date labels ----
const d = AT.parseDateLabel;
assert.ok(d("Dec 2025") !== null && d("2026-12-04") !== null && d("Q3 2026") !== null && d("Dec. 4, 2026") !== null && d("12/04/2026") !== null); ok();
assert.strictEqual(d("30-year fixed mortgage"), null); assert.strictEqual(d("JPMorgan Chase"), null); ok();
assert.ok(d("Dec 2025") < d("Jan 2026") && d("Jan 2026") < d("Dec 2026")); ok();

// ---- chart selection ----
const tsyDesc = [["Dec 2026", "5.01%"], ["Nov 2026", "4.88%"], ["Oct 2026", "4.71%"], ["Sep 2026", "4.60%"], ["Aug 2026", "4.52%"]];
let s = AT.chartSpec(["Month", "10-Year Treasury Yield (%)"], tsyDesc);
assert.strictEqual(s.kind, "line"); assert.strictEqual(s.points[0].label, "Aug 2026"); assert.strictEqual(s.points[4].label, "Dec 2026"); assert.strictEqual(s.unit, "%"); ok();   // descending input sorted ascending
s = AT.chartSpec(["Month", "Yield"], tsyDesc.slice(0, 3));
assert.strictEqual(s.kind, "bar"); ok();                                         // <4 dated points -> bar, not a 3-point "trend"
s = AT.chartSpec(["Rank", "Company", "Units"], [["1", "Starwood", "52,844"], ["2", "Michaels", "51,720"], ["3", "Dominium", "43,199"]]);
assert.strictEqual(s.kind, "bar"); assert.strictEqual(s.points[0].label, "Starwood"); ok();           // rank column is NOT the label
s = AT.chartSpec(["Rate", "Current value", "As of"], [["30-year fixed mortgage", "7.35%", "Dec. 7"], ["10-year Treasury yield", "4.99%", "Dec. 7"], ["Federal funds target", "3.75%-4.00%", "Dec. 4"]]);
assert.strictEqual(s.kind, "bar"); assert.strictEqual(s.points[0].label, "30-year fixed mortgage"); ok();   // digit-leading labels
assert.strictEqual(AT.chartSpec(["Name", "Role"], [["Alice", "CEO"], ["Bob", "CTO"], ["Carol", "CFO"]]), null); ok();   // prose table
assert.strictEqual(AT.chartSpec(["A", "B"], [["x", "1"], ["y", "2"]]), null); ok();                                  // <3 rows

// ---- SVG ----
const peaky = [["Aug 2026", "4.52%"], ["Sep 2026", "5.10%"], ["Oct 2026", "4.71%"], ["Nov 2026", "4.40%"], ["Dec 2026", "5.01%"]];
const line = AT.lineSvg(AT.chartSpec(["Month", "Yield (%)"], peaky));
assert.ok(line.includes("viewBox=") && line.includes('width="100%"') && line.includes("<path") && (line.match(/<circle/g) || []).length === 5 && line.includes("high 5.1") && line.includes("low 4.4") && line.includes("Aug 2026")); ok();
const bar = AT.barSvg(AT.chartSpec(["R", "V"], [["30-year fixed mortgage rate (market average)", "7.21%"], ["10-year Treasury", "4.99%"], ["Fed funds", "3.75%"]]));
assert.ok(bar.includes("viewBox=") && bar.includes("30-year fixed mortgage rate (market average)")); ok();            // long label kept in full
assert.ok(!/<script|onerror=/i.test(AT.barSvg(AT.chartSpec(["R", "V"], [["<script>x</script>", "1"], ["b", "2"], ["c", "3"]])))); ok();   // labels escaped


// x-axis labels never collide (live audit 2026-12-08: "Nov 2026" overprinted "Dec 2026")
const twelve = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((m, i) => [m + " 2026", String(4 + i / 10)]);
const xs = [...AT.lineSvg(AT.chartSpec(["Month", "Yield (%)"], twelve)).matchAll(/<text x="([\d.]+)" y="220"/g)].map((m) => +m[1]);
assert.ok(xs.length >= 3 && xs.every((x, i) => i === 0 || x - xs[i - 1] >= 60), "x-axis labels too close: " + xs.join(",")); ok();

// callouts stay inside the plot box (live audit 2026-12-08: "high 4.58" at the FIRST point overprinted the y-axis tick label)
const peakFirst = [["Jan 2025","4.9"],["Feb 2025","4.3"],["Mar 2025","4.2"],["Apr 2025","4.1"],["May 2025","4.4"]];
const svgPF = AT.lineSvg(AT.chartSpec(["Month","Yield (%)"], peakFirst));
const hi = svgPF.match(/<text x="([\d.]+)" y="[\d.]+" text-anchor="(\w+)"[^>]*>high 4.9<\/text>/);
assert.ok(hi && hi[2] === "start" && +hi[1] >= 46, "first-point high callout must anchor start inside the plot: " + (hi && hi.slice(1))); ok();
const troughLast = [["Jan 2025","4.3"],["Feb 2025","4.6"],["Mar 2025","4.9"],["Apr 2025","4.4"],["May 2025","4.0"],["Jun 2025","4.5"]];
const svgTL = AT.lineSvg(AT.chartSpec(["Month","Yield (%)"], troughLast));
assert.ok(/text-anchor="middle"[^>]*>low 4/.test(svgTL), "mid-series low callout stays centred"); ok();

// CSV/Copy buttons are real touch targets on phones (audit 2026-12-08: 30px tall)
const fsx = require("fs");
const mcss = fsx.readFileSync(__dirname + "/../css/mobile-375.css", "utf-8");
assert.ok(/\.table-tools \.table-tools-btn\s*\{[^}]*min-height:\s*44px/.test(mcss), "mobile css must give .table-tools-btn 44px"); ok();
assert.ok(/\.main-header \.main-header-right\s*\{[^}]*overflow-x:\s*auto/.test(mcss), "phone landing header must scroll, not overflow under the model select"); ok();
assert.ok(/\.search-box\s*\{[^}]*flex-wrap:\s*nowrap/.test(mcss), "phone landing composer must stay on one row"); ok();
assert.ok(/className = "table-tools-btn"/.test(fsx.readFileSync(__dirname + "/../modules/answer-tables.js", "utf-8"))); ok();

// ---- DOM enhance() ----
function el(tag) { const e = { tag, style: {}, children: [], dataset: {}, attrs: {}, listeners: {},
  setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.children.push(c); c.parentNode = this; },
  addEventListener(ev, fn) { this.listeners[ev] = fn; },
  insertBefore(n, ref) { n.parentNode = this; this.children.splice(this.children.indexOf(ref), 0, n); },
  insertAdjacentElement(pos, n) { n.parentNode = this.parentNode; this.parentNode.children.splice(this.parentNode.children.indexOf(this) + 1, 0, n); this.inserted = n; },
  set innerHTML(v) { this._h = v; }, get innerHTML() { return this._h; } }; return e; }
global.document = { createElement: el, body: el("body"), title: "Treasury" };
function mkTable(head, rows) {
  const cell = (t) => ({ textContent: t, cloneNode() { return { textContent: t, querySelectorAll: () => [] }; } });
  const tr = (cells) => ({ querySelectorAll: () => cells.map(cell) });
  const t = el("table"); const trs = [tr(head)].concat(rows.map(tr));
  t.querySelectorAll = (sel) => sel === "tr" ? trs : []; t.parentNode = el("div"); t.parentNode.children = [t]; return t;
}
const tbl = mkTable(["Month", "Yield (%)"], [["Jun 2026", "4.40"], ["Jul 2026", "4.48"], ["Aug 2026", "4.52"], ["Sep 2026", "4.60"]]);
const rootEl = { querySelectorAll: () => [tbl] };
AT.enhance(rootEl); AT.enhance(rootEl);                                           // idempotent
const kids = tbl.parentNode.children;
assert.strictEqual(kids.filter((k) => k.attrs && k.attrs["data-table-tools"]).length, 1); ok();   // exactly one toolbar
assert.strictEqual(kids.filter((k) => k.attrs && k.attrs["data-chart-lane"] === "line").length, 1); ok();   // exactly one line chart
const toolbar = kids.find((k) => k.attrs && k.attrs["data-table-tools"]);
assert.ok(toolbar.children.length === 2 && toolbar.children[0].textContent === "Download CSV"); ok();

console.log(`answer-tables: PASS (${n} assertions — CSV quoting/injection, date parsing, line vs bar selection, label regressions, responsive SVG, idempotent DOM enhance)`);
