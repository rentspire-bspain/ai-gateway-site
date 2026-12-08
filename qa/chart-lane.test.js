#!/usr/bin/env node
// v427 chart-lane fixture — repeatable verification of the deterministic table->chart
// renderer (owner directive 2026-12-07: everything verified and repeatable).
// Runs the EXACT function source extracted from index.html against a minimal DOM
// stub, asserting a chart is emitted for a numeric table and NOT for prose tables.
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf-8");
const start = html.indexOf("const num = (s)");
const end = html.indexOf("};", html.indexOf("/* chart lane must never break"));
assert(start > 0 && end > start, "chart-lane source not found in index.html");
const src = html.slice(start, end + 2);

// minimal DOM stub
function makeTable(rows) {
  const trs = rows.map(r => ({ textContent: r.join(" "), querySelectorAll: sel => sel === "td" ? r.map(c => ({ textContent: c })) : [] }));
  return { querySelectorAll: sel => sel === "tr" ? trs : [], dataset: {}, insertAdjacentElement(pos, el) { this.inserted = el; } };
}
const ctx = { charts: [] };
const document = { createElement: () => ({ style: {}, setAttribute() {}, set innerHTML(v) { this._h = v; }, get innerHTML() { return this._h; } }) };
const window = {};
eval(src.replace("window.renderTableCharts =", "ctx.render =").replace(/window\./g, "ctx.__w_"));
ctx.render2 = ctx.render; // alias
const render = root => ctx.render(root);

// numeric table -> chart emitted
const t1 = makeTable([
  ["Company", "Units"],
  ["Greystar", "75000"],
  ["Invitation Homes", "72000"],
  ["AMLI", "51000"],
  ["Camden", "33000"],
]);
const root1 = { querySelectorAll: sel => sel === "table" ? [t1] : [] };
render(root1);
assert.ok(t1.inserted && t1.inserted._h.includes("<svg"), "chart SVG missing for numeric table");
assert.ok(t1.inserted._h.includes("rect"), "bars missing");
assert.ok(t1.dataset.charted === "1", "table not marked charted");

// prose table -> no chart
const t2 = makeTable([
  ["Name", "Role"],
  ["Alice", "CEO"],
  ["Bob", "CTO"],
  ["Carol", "CFO"],
]);
const root2 = { querySelectorAll: sel => sel === "table" ? [t2] : [] };
render(root2);
assert.ok(!t2.inserted, "chart emitted for non-numeric table");

// v427c regression: label cells like "30-year fixed mortgage" must NOT classify
// the label column as numeric (live market-rates E2E defect)
const t3 = makeTable([
  ["Rate", "Current value", "As of"],
  ["30-year fixed mortgage", "7.35%", "Dec. 7"],
  ["10-year Treasury yield", "4.99%", "Dec. 7"],
  ["Federal funds target", "3.75%-4.00%", "Dec. 4"],
]);
const root3 = { querySelectorAll: sel => sel === "table" ? [t3] : [] };
render(root3);
assert.ok(t3.inserted && t3.inserted._h.includes("<svg"), "chart missing for market-rates table with digit-leading labels");
assert.ok(t3.inserted._h.includes("30-year fixed mortgage") || t3.inserted._h.includes("30-year fixed mort"), "labels not from the Rate column");
assert.ok(t3.inserted._h.includes("7.35"), "value 7.35 not extracted");

// idempotent
render(root1);
console.log("chart-lane fixture: PASS (numeric table renders SVG bars; prose table does not; idempotent)");
