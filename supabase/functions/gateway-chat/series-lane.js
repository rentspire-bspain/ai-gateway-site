// series-lane.js — v428 DETERMINISTIC TIME-SERIES LANE (owner directive 2026-12-08:
// "Build the line chart for 10-year Treasury yield trends over 12 months").
//
// A trend ask for a known public series must never depend on search luck or writer
// arithmetic. The gateway fetches the series server-side from FRED's public CSV (no key),
// downsamples it to month-end observations, computes the high/low/change facts itself, and
// hands the writer a ready-made markdown table. The frontend (modules/answer-tables.js) turns
// any dated table into a line chart — so the chart is drawn from the SAME cited numbers.
//
// Pure functions + one fetch wrapper; unit-tested in qa/series-lane.test.js.

export const SERIES = [
  { id: "DGS10", name: "10-Year Treasury Yield", unit: "%", re: /\b(?:10|ten)[\s-]?(?:yr|year)s?\b[^.?!]{0,40}\b(?:treasury|yield|note|rate)|\b(?:treasury|t-?note)[^.?!]{0,20}\b(?:10|ten)[\s-]?(?:yr|year)|\b10y(?:r)?\b/i },
  { id: "DGS2", name: "2-Year Treasury Yield", unit: "%", re: /\b(?:2|two)[\s-]?(?:yr|year)s?\b[^.?!]{0,40}\b(?:treasury|yield|note|rate)|\b(?:treasury|t-?note)[^.?!]{0,20}\b(?:2|two)[\s-]?(?:yr|year)/i },
  { id: "DGS30", name: "30-Year Treasury Yield", unit: "%", re: /\b(?:30|thirty)[\s-]?(?:yr|year)s?\b[^.?!]{0,40}\b(?:treasury|bond)\b|\b(?:treasury|bond)[^.?!]{0,20}\b(?:30|thirty)[\s-]?(?:yr|year)/i },
  { id: "DGS5", name: "5-Year Treasury Yield", unit: "%", re: /\b(?:5|five)[\s-]?(?:yr|year)s?\b[^.?!]{0,40}\b(?:treasury|yield|note)|\b(?:treasury|t-?note)[^.?!]{0,20}\b(?:5|five)[\s-]?(?:yr|year)/i },
  { id: "DFF", name: "Effective Federal Funds Rate", unit: "%", re: /\b(?:fed(?:eral)? funds|fed funds rate|effective fed)/i },
  { id: "MORTGAGE30US", name: "30-Year Fixed Mortgage Rate (Freddie Mac)", unit: "%", re: /\b(?:30|thirty)[\s-]?(?:yr|year)s?\b[^.?!]{0,30}\bmortgage|\bmortgage rates?\b/i },
];

// trend / history / chart shaped asks (shape-based, never question text)
export const TREND_RE = /\b(?:trend(?:s|ed|ing)?|histor(?:y|ical)|over (?:the )?(?:past|last|previous) (?:\d+|a|one|two|three|six|twelve) ?(?:months?|years?|weeks?)|(?:past|last|previous) (?:\d+ ?)?(?:year|months?|years?|12 months)|12[\s-]?month|year[\s-]over[\s-]year|year[\s-]to[\s-]date|ytd|chart|graph|plot|line chart|how has|moved|changed)\b/i;

const WORDS = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, nine: 9, twelve: 12 };

// -> { series, months } | null
export function matchSeries(query) {
  const q = String(query || "");
  if (!TREND_RE.test(q)) return null;
  // most specific first (30-year mortgage must win over 30-year treasury when "mortgage" is present)
  const order = /mortgage/i.test(q) ? ["MORTGAGE30US"] : [];
  const hit = (order.map((id) => SERIES.find((s) => s.id === id)).concat(SERIES)).find((s) => s && s.re.test(q));
  if (!hit) return null;
  let months = 12;
  // The window must be anchored by a lookback word ("over the past 6 months", "last 2 years") or be an
  // explicit N-month phrase ("12-month trend"). A bare "10-year" is the SERIES (10-year Treasury), never the window.
  const w = q.match(/\b(?:past|last|previous|over|for|within)\s+(?:the\s+)?(\d+|a|one|two|three|four|five|six|nine|twelve)[\s-]?(month|year|week)s?\b/i)
    || q.match(/\b(\d+)[\s-]?(month)s?\s+(?:trend|history|chart|graph|view|window|period)\b/i);
  if (w) {
    const n = /^\d+$/.test(w[1]) ? parseInt(w[1], 10) : (WORDS[w[1].toLowerCase()] || 1);
    const u = w[2].toLowerCase();
    months = u === "year" ? n * 12 : u === "week" ? Math.max(3, Math.ceil(n / 4.3)) : n;
  } else if (/\b(?:past|last|previous)\s+year\b/i.test(q)) {
    months = 12;
  } else if (/\bytd\b|year[\s-]to[\s-]date/i.test(q)) {
    months = new Date().getUTCMonth() + 1;
  }
  months = Math.min(60, Math.max(3, months));
  return { series: hit, months };
}

// FRED CSV -> [{d:"YYYY-MM-DD", v:number}] (skips "." / blank observations)
export function parseCsv(text) {
  const out = [];
  String(text || "").split(/\r?\n/).slice(1).forEach((line) => {
    const [d, v] = line.split(",");
    const x = parseFloat(v);
    if (/^\d{4}-\d{2}-\d{2}$/.test(d || "") && isFinite(x)) out.push({ d, v: x });
  });
  return out;
}

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const lab = (d) => MON[parseInt(d.slice(5, 7), 10) - 1] + " " + d.slice(0, 4);

// month-end (last observation in each calendar month); quarter-end when the window > 36 months.
export function monthlyPoints(obs, months) {
  if (!obs.length) return [];
  const last = obs[obs.length - 1].d;
  const ly = parseInt(last.slice(0, 4), 10), lm = parseInt(last.slice(5, 7), 10);
  const startIdx = ly * 12 + (lm - 1) - (months - 1);
  const buckets = new Map();
  obs.forEach((o) => {
    const idx = parseInt(o.d.slice(0, 4), 10) * 12 + (parseInt(o.d.slice(5, 7), 10) - 1);
    if (idx < startIdx) return;
    const key = months > 36 ? Math.floor(idx / 3) : idx;
    buckets.set(key, o);        // later observations overwrite -> last-in-bucket
  });
  return Array.from(buckets.values()).map((o) => ({ d: o.d, v: o.v, label: lab(o.d) }));
}

const r2 = (x) => Math.round(x * 100) / 100;

export function buildContext(series, points, obs) {
  const latest = obs[obs.length - 1];
  const vals = points.map((p) => p.v);
  const hi = points.reduce((a, p) => (p.v > a.v ? p : a), points[0]);
  const lo = points.reduce((a, p) => (p.v < a.v ? p : a), points[0]);
  const first = points[0];
  const chg = r2(latest.v - first.v);
  // v434: computed here so "average / standard deviation" asks are exact, not writer arithmetic (audit 4: an answer said 0.44 and 0.43 for the same stdev).
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const sd = vals.length > 1 ? Math.sqrt(vals.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (vals.length - 1)) : 0;
  const table = ["| Month | " + series.name + " (" + series.unit + ") |", "|---|---:|"]
    .concat(points.map((p, i) => "| " + p.label + " | " + p.v.toFixed(2) + " |")).join("\n");
  return {
    text:
      "DETERMINISTIC TIME SERIES (fetched server-side by the gateway from FRED series " + series.id + " just now — authoritative, overrides any other figure in the search results and any other structure contract). " +
      "Latest observation: " + latest.v.toFixed(2) + series.unit + " on " + latest.d + ". Over this window (" + points.length + " month-end points, " + first.label + " to " + points[points.length - 1].label + "): " +
      "mean of the " + points.length + " points " + mean.toFixed(2) + series.unit + ", sample standard deviation " + sd.toFixed(2) + ", " + "high " + hi.v.toFixed(2) + series.unit + " (" + hi.label + "), low " + lo.v.toFixed(2) + series.unit + " (" + lo.label + "), net change " + (chg >= 0 ? "+" : "") + chg.toFixed(2) + " percentage points (" + Math.round(chg * 100) + " basis points) from " + first.label + ". " +
      "RULES: (1) Open with one sentence stating the latest value, its date and the net change. (2) Then output this table VERBATIM, character for character, as a markdown table — do not re-sort, round, drop or add rows:\n\n" + table + "\n\n" +
      "(3) After the table add 2-3 sentences of context using ONLY the facts above (high, low, direction, net change); do not invent drivers you cannot cite. (4) End with the line: Source: [FRED " + series.id + "](https://fred.stlouisfed.org/series/" + series.id + "). (5) Do not state any other number for this series (the mean and standard deviation above are exact — quote them if asked for an average, spread or volatility; never recompute them). (6) Do NOT attach [N] citation chips to any figure from this series: the search results below cover different date windows than this table, so a chip would mis-attribute the data; the closing Source line above is its only citation.",
    table, latest, hi, lo, chg, mean, sd,
  };
}

export async function fetchSeries(id, months, fetchFn = fetch) {
  const end = new Date();
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - months - 1, 1));
  const iso = (d) => d.toISOString().slice(0, 10);
  const url = "https://fred.stlouisfed.org/graph/fredgraph.csv?id=" + encodeURIComponent(id) + "&cosd=" + iso(start) + "&coed=" + iso(end);
  try {
    const r = await fetchFn(url, { signal: AbortSignal.timeout(12_000), headers: { "User-Agent": "BoundView/1.0 (series lane)" } });
    if (!r.ok) return null;
    return parseCsv(await r.text());
  } catch (_e) { return null; }
}

// 2026-12-27 (Treasury rerun audit): when asked "with the CSV" the writer also typed its own block (month,yield_percent / 2025-01)
// that did not match the Download CSV file (Month,<label> / Jan 2025). Rewrite that block to the table's header and month labels.
export function normalizeSeriesCsvBlock(text) {
  const s = String(text || "");
  const th = s.match(/^\s*\|\s*Month\s*\|\s*([^|\n]+?)\s*\|\s*$/m);
  if (!th) return s;
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const cell = (v) => (/[",]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);
  return s.replace(/```([a-z]*)[ \t]*\n([\s\S]*?)```/gi, (all, lang, body) => {
    const rows = body.trim().split(/\r?\n/);
    if (rows.length < 3 || !/^"?(month|date)"?\s*,/i.test(rows[0])) return all;
    const out = [];
    for (const r of rows.slice(1)) {
      const m = r.trim().match(/^(\d{4})-(0[1-9]|1[0-2])(?:-\d{2})?\s*,\s*(-?\d+(?:\.\d+)?)$/);
      if (!m) return all;
      out.push(names[Number(m[2]) - 1] + " " + m[1] + "," + m[3]);
    }
    return "```" + lang + "\nMonth," + cell(th[1]) + "\n" + out.join("\n") + "\n```";
  });
}

// v438: the writer sometimes restates the series as its own CSV block and hangs search-result chips on the lead-in line
// ("The same data as CSV (month-end values):[3][2]"). Those chips cover other date windows than the gateway-fetched table
// they describe, so they are removed deterministically (live audit 2026-12-10). Only CSV lead-ins / lines that introduce a code fence.
export function stripSeriesCsvChips(text) {
  const lines = String(text || "").split("\n");
  let changed = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^\s*\|/.test(l) || /^\s*```/.test(l)) continue;
    let next = ""; for (let j = i + 1; j < lines.length; j++) { if (lines[j].trim()) { next = lines[j]; break; } }
    const introducesFence = /:\s*(?:\[\d{1,2}\])*\s*$/.test(l) && /^\s*```/.test(next);
    if ((/\bCSV\b/i.test(l) || introducesFence) && /\[\d{1,2}\]/.test(l)) {
      const n = l.replace(/\s*(?:\[\d{1,2}\])+/g, "");
      if (n !== l) { lines[i] = n; changed = true; }
    }
  }
  return normalizeSeriesCsvBlock(changed ? lines.join("\n") : String(text || ""));
}
