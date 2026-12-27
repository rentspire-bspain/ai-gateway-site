#!/usr/bin/env node
// v428 series-lane tests — the exact shipped supabase/functions/gateway-chat/series-lane.js
// (copied to a temp .mjs so Node can import the ESM). Includes a LIVE FRED check when reachable.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import assert from "node:assert";
const src = fs.readFileSync(new URL("../supabase/functions/gateway-chat/series-lane.js", import.meta.url), "utf-8");
const tmp = path.join(os.tmpdir(), "series-lane-" + process.pid + ".mjs"); fs.writeFileSync(tmp, src);
const L = await import("file://" + tmp); let n = 0; const ok = () => n++;

// matching (shape-based) -------------------------------------------------------------
let m = L.matchSeries("Show the 10-year Treasury yield trend over the past 12 months");
assert.strictEqual(m.series.id, "DGS10"); assert.strictEqual(m.months, 12); ok();
assert.strictEqual(L.matchSeries("What is the current 10-year Treasury yield? research live"), null); ok();   // spot ask -> NOT the series lane
assert.strictEqual(L.matchSeries("How has the 2-year treasury yield changed over the last 6 months").series.id, "DGS2"); ok();
assert.strictEqual(L.matchSeries("How has the 2-year treasury yield changed over the last 6 months").months, 6); ok();
assert.strictEqual(L.matchSeries("chart the 30-year mortgage rate history for the past 2 years").series.id, "MORTGAGE30US"); ok();   // mortgage wins over 30-year treasury
assert.strictEqual(L.matchSeries("chart the 30-year mortgage rate history for the past 2 years").months, 24); ok();
assert.strictEqual(L.matchSeries("fed funds rate trend last year").series.id, "DFF"); ok();
assert.strictEqual(L.matchSeries("trend in apartment rents in Austin"), null); ok();                          // unknown series -> no lane
assert.strictEqual(L.matchSeries("plot the ten-year treasury over the last three years").months, 36); ok();

// parsing + monthly downsample -------------------------------------------------------
const csv = "observation_date,DGS10\n2026-10-30,4.80\n2026-10-31,.\n2026-11-02,4.85\n2026-11-30,4.90\n2026-12-01,5.06\n2026-12-04,5.01\n";
const obs = L.parseCsv(csv);
assert.strictEqual(obs.length, 5); assert.ok(!obs.some((o) => !isFinite(o.v))); ok();                     // "." skipped
const pts = L.monthlyPoints(obs, 3);
assert.deepStrictEqual(pts.map((p) => p.label + "=" + p.v), ["Oct 2026=4.8", "Nov 2026=4.9", "Dec 2026=5.01"]); ok();   // last obs per month
assert.strictEqual(L.monthlyPoints(obs, 2).length, 2); ok();

// agent loop + python verify must stay off for deterministic series asks (v431 audit: red "2 failed" banner on a correct answer)
const gw = fs.readFileSync(new URL("../supabase/functions/gateway-chat/index.ts", import.meta.url), "utf-8");
assert.ok(/const seriesDet = !!matchSeries\(/.test(gw) && /toolLoopSkip = "series_lane"/.test(gw) && /needsComputation\(String\(userQuery\), intent\) && !apiKeyMode && !seriesDet/.test(gw), "series asks must skip the tool loop and python verify"); ok();

// exact descriptive stats come from the lane (v434)
{ const o2 = [{d:"2026-10-30",v:4},{d:"2026-11-30",v:5},{d:"2026-12-04",v:6}]; const p2 = L.monthlyPoints(o2, 3); const c2 = L.buildContext(L.SERIES[0], p2, o2);
  assert.ok(Math.abs(c2.mean - 5) < 1e-9 && Math.abs(c2.sd - 1) < 1e-9, "mean/sd"); assert.ok(/mean of the 3 points 5\.00/.test(c2.text) && /sample standard deviation 1\.00/.test(c2.text)); ok(); }
assert.ok(/!\/\\b\(python\|script/.test(fs.readFileSync(new URL("../supabase/functions/gateway-chat/index.ts", import.meta.url), "utf-8"))); ok();   // explicit python asks keep the agent loop

// chips on the writer's own CSV restatement are stripped (v438); table rows and prose elsewhere are untouched
{ const a = "Trend text [3].\n\nThe same data as CSV (month-end values, percent per year):[3][2]\n\n```csv\nmonth,yield_percent\n2025-01,4.58\n```\n\nThe peak was 5.29% in September [3].";
  const b = L.stripSeriesCsvChips(a);
  assert.ok(!/CSV[^\n]*\[\d+\]/.test(b) && /Trend text \[3\]\./.test(b) && /September \[3\]\./.test(b) && /```csv\nmonth,yield_percent/.test(b), "CSV lead-in chips removed, others kept"); ok();
  assert.strictEqual(L.stripSeriesCsvChips("| Jan 2026 | 4.26 [1] |\n"), "| Jan 2026 | 4.26 [1] |\n"); ok();
  assert.strictEqual(L.stripSeriesCsvChips("Plain prose with a chip [1]."), "Plain prose with a chip [1]."); ok(); }
// inline CSV block matches the Download CSV file (header + month labels)
{ const table = "| Month | 10-Year Treasury Yield (%) |\n|---|---|\n| Nov 2026 | 4.93 |\n| Dec 2026 | 4.84 |\n";
  const inline = table + "\nCSV of the same series:\n\n```csv\nmonth,yield_percent\n2026-11,4.93\n2026-12,4.84\n```\n";
  const out = L.stripSeriesCsvChips(inline);
  assert.ok(out.includes("```csv\nMonth,10-Year Treasury Yield (%)\nNov 2026,4.93\nDec 2026,4.84\n```"), out); ok();
  const other = table + "\n```python\nimport csv\nprint(1)\nx=2\n```\n"; assert.strictEqual(L.stripSeriesCsvChips(other), other); ok();
  const noTable = "```\nmonth,v\n2026-11,1\n2026-12,2\n```"; assert.strictEqual(L.stripSeriesCsvChips(noTable), noTable); ok(); }
assert.ok(/stripSeriesCsvChips\(finalText\)/.test(gw) && /stripSeriesCsvChips\(String\(finalResponse/.test(gw)); ok();

// context ----------------------------------------------------------------------------
const ctx = L.buildContext(L.SERIES[0], pts, obs);
assert.ok(/Do NOT attach \[N\] citation chips/.test(ctx.text), "writer must not mis-cite the series to other-window search results"); ok();   // v430 audit: 24-month table was cited to a 2026-only FRED URL
assert.ok(ctx.text.includes("| Dec 2026 | 5.01 |") && ctx.text.includes("high 5.01%") && ctx.text.includes("low 4.80%") && ctx.text.includes("+0.21 percentage points (21 basis points)")); ok();
const srcUrl = new URL(ctx.text.match(/\]\((https:\/\/[^)\s]+)\)/)[1]);
assert.strictEqual(srcUrl.hostname, "fred.stlouisfed.org"); assert.strictEqual(srcUrl.pathname, "/series/DGS10"); assert.ok(ctx.text.includes("VERBATIM")); ok();
assert.strictEqual(L.monthlyPoints([], 12).length, 0); ok();

// fetch failure is silent (null), never throws ---------------------------------------
assert.strictEqual(await L.fetchSeries("DGS10", 12, async () => { throw new Error("net down"); }), null); ok();
assert.strictEqual(await L.fetchSeries("DGS10", 12, async () => ({ ok: false })), null); ok();

// live FRED (skipped quietly when offline) ---------------------------------------------
let live = "skipped (offline)";
try {
  const o = await L.fetchSeries("DGS10", 12);
  if (o && o.length > 200) {
    const p = L.monthlyPoints(o, 12);
    assert.ok(p.length >= 12 && p.length <= 13, "12-13 month-end points, got " + p.length);
    assert.ok(p.every((x) => x.v > 0 && x.v < 15)); ok();
    live = p.length + " live points, " + p[0].label + " " + p[0].v + "% -> " + p[p.length - 1].label + " " + p[p.length - 1].v + "%";
  }
} catch (e) { if (e instanceof assert.AssertionError) throw e; }
fs.unlinkSync(tmp);
console.log(`series-lane: PASS (${n} assertions; live FRED: ${live})`);
