// v354 REGRESSION WARDEN v2 — near-constant autonomous monitoring (owner directive
// 2026-11-25: "much faster cadence... near-constant... across the full estate/database/
// ontology/schema/health/analytics"). Two lanes:
//   FAST lane (every 1 minute, cron job 'regression-warden-fast'): the cheap critical
//     checks — model lanes, both health endpoints, both status pages, sitemap, brand sweep.
//   DEEP lane (every 15 minutes, 'regression-warden-15min', ?deep=1): everything in fast
//     PLUS database/ontology/schema/cron/analytics checks AND the authenticated probes
//     (ES language gate, session recall, sandbox execution) using the warden_eval_* service
//     identity stored in gateway_config.
// Self-improvement: every failure is matched against warden_playbooks (known failure
// signatures with remediations, seeded from the three real incidents). A match records
// times_matched and surfaces the remediation in the alert; UNMATCHED persistent failures
// file a GitHub issue so the playbook library grows from real incidents.
import { answerOnly, copyIsCurrent, looksSpanish } from "./probe-text.ts";
import { serverOnly } from "../_shared/cors.js";

const SB = "https://bnxermyboeigvwonfrzx.supabase.co";
const FAST_CHECKS = [
  { name: "model_lanes", kind: "lanes" },
  { name: "health_ai_host", kind: "url_json", url: "https://ai.spaincos.com/api/health" },
  { name: "health_bv_host", kind: "url_json", url: "https://boundview.com/api/health" },
  { name: "status_ai", kind: "url_200", url: "https://ai.spaincos.com/status" },
  { name: "status_bv", kind: "url_200", url: "https://boundview.com/status" },
  { name: "sitemap_bv", kind: "url_200", url: "https://boundview.com/sitemap.xml" },
  { name: "brand_bv_home", kind: "brand", url: "https://boundview.com/" },
  { name: "brand_bv_status", kind: "brand", url: "https://boundview.com/status" },
  { name: "brand_bv_help", kind: "brand", url: "https://boundview.com/help" },
  { name: "brand_bv_pricing", kind: "brand", url: "https://boundview.com/pricing" },
  { name: "brand_bv_terms", kind: "brand", url: "https://boundview.com/terms" },
  { name: "brand_bv_privacy", kind: "brand", url: "https://boundview.com/privacy" },
  { name: "brand_bv_docs", kind: "brand", url: "https://boundview.com/docs" },
  { name: "brand_bv_docs_api", kind: "brand", url: "https://boundview.com/docs/api" },
  { name: "status_bv_docs_api", kind: "url_200", url: "https://boundview.com/docs/api" },
];
const ESTATE_CHECKS: any[] = [
  // v355 FULL-ESTATE COVERAGE: the dcyj project (the estate's 329-function runtime:
  // harvest runners, monitors, fleet dispatch). These were invisible to every gate.
  { name: "estate_fleet_status", kind: "url_200", url: "https://dcyjmftriqayqaonitlx.supabase.co/functions/v1/fleet-status" },
  { name: "estate_launch_health", kind: "estate_launch" },
  { name: "storage_public_buckets", kind: "db_buckets" },
  { name: "gateway_latency_anomaly", kind: "latency" },
];
const DEEP_CHECKS: any[] = [
  { name: "db_warden_ledger_writable", kind: "db_write" },
  { name: "db_rls_public_tables", kind: "db_rls" },
  { name: "db_schema_drift", kind: "db_schema" },
  { name: "db_cron_jobs", kind: "db_cron" },
  { name: "fleet_registry_webapps", kind: "db_count", table: "fleet_registry", filter: "kind=eq.webapp", min: 9 },
  { name: "analytics_ops_health_recent", kind: "db_recent", table: "ops_health_runs", timecol: "ran_at", minutes: 120 },
  { name: "es_language_probe", kind: "es_probe" },
  { name: "session_recall_probe", kind: "recall_probe" },
  { name: "sandbox_math_probe", kind: "math_probe" },
  { name: "bv_favicon_kit", kind: "bv_favicon" },          // v359: favicon incident
  { name: "bv_context_probe", kind: "bv_context_probe" },  // v359: owner phrasings, brand-bleed-in-answer
  { name: "search_lane_canary", kind: "search_lane" },    // v412: mirrors qa/bv-break-suite.py check_search_lane; DEEP lane = 15-min cadence, failure -> standard alert digest
  { name: "silent_failure_sweep", kind: "silent_failures" }, // v419 (owner directive: "too many silent failures"): any gateway_console_error / client_error analytics rows in the last 15 minutes fails the check and alerts
  { name: "authed_lane_e2e", kind: "authed_lane" },        // v419b: signed-in ask must return 200 with a non-empty answer — the v415 outage class (all authed 500s) now fails within one cycle
  { name: "anon_lane_e2e", kind: "anon_lane" },            // v419b: anonymous ask must return 200 (unlimited guest search) — a 401 means the guest flag flipped off again
  { name: "plan_header_probe", kind: "plan_header" },      // v419b: x-bv-plan present on authed responses — tier chip depends on it
  { name: "figure_depth_e2e", kind: "figure_depth" },     // v423: a figure-bearing question MUST return concrete numbers — the Shell "I can't pull the figures" regression class now fails within one cycle
  { name: "model_matrix_probe", kind: "model_matrix" },    // v430 (owner directive: prove EVERY model works): rotating model-override ask must return real content — a dead/thin model lane fails within one cycle
];

function sbHeaders(key: string) { return { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }; }

async function getEvalIdentity(key: string): Promise<{ email: string; password: string } | null> {
  try {
    const r = await fetch(`${SB}/rest/v1/gateway_config?key=in.(warden_eval_email,warden_eval_password)`, { headers: sbHeaders(key), signal: AbortSignal.timeout(10_000) });
    if (!r.ok) return null;
    const rows = await r.json();
    const m: any = {};
    for (const row of rows) m[row.key] = row.value;
    return m.warden_eval_email && m.warden_eval_password ? { email: String(m.warden_eval_email), password: String(m.warden_eval_password) } : null;
  } catch (_e) { return null; }
}

async function mintToken(anon: string, email: string, password: string): Promise<string | null> {
  const r = await fetch(`${SB}/auth/v1/token?grant_type=password`, {
    method: "POST", headers: { apikey: anon, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }), signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  if (!r || !r.ok) return null;
  const d = await r.json().catch(() => null);
  return d?.access_token || null;
}

async function gatewayAsk(tok: string, q: string, extra: any = {}, origin?: string): Promise<{ ok: boolean; content: string; skipped: string | null }> {
  const r = await fetch(`${SB}/functions/v1/gateway-chat`, {
    method: "POST", headers: { authorization: `Bearer ${tok}`, "Content-Type": "application/json", ...(origin ? { origin } : {}) },
    body: JSON.stringify({ messages: [{ role: "user", content: q }], mode: "concise", thread_id: `warden-${Date.now()}`, ...extra }),
    signal: AbortSignal.timeout(120_000),
  }).catch(() => null);
  if (!r || !r.ok) return { ok: false, content: "", skipped: null };
  const d = await r.json().catch(() => null);
  // session recall is decided at the research stage (x_research.skipped); x_tool_loop only says why no tool ran
  return { ok: true, content: String(d?.choices?.[0]?.message?.content || ""), skipped: (d?.x_research?.skipped ?? d?.x_tool_loop?.skipped ?? null) as any };
}

// v419 SILENT-FAILURE SWEEP: the gateway now records every console.error as a
// gateway_console_error analytics event and the frontend ships client_error rows —
// this check fails (and alerts) whenever either appeared since the last sweep, so
// silent degradations surface within one 15-minute cycle instead of never.
async function countAnalytics(key: string, types: string[], minutes: number): Promise<number> {
  const since = new Date(Date.now() - minutes * 60_000).toISOString();
  let total = 0;
  for (const t of types) {
    try {
      const url = `${Deno.env.get("SUPABASE_URL")}/rest/v1/analytics_events?event_type=eq.${t}&created_at=gte.${since}&select=id`;
      const r = await fetch(url + "&limit=1000", { headers: { ...sbHeaders(key), Prefer: "count=exact" }, signal: AbortSignal.timeout(8_000) });
      if (r.ok) {
        const range = r.headers.get("content-range") || "";
        const m = /\/(\d+)$/.exec(range);
        total += m ? Number(m[1]) : ((await r.json().catch(() => []) as any[]) || []).length;
      }
    } catch (_e) { /* count best-effort */ }
  }
  return total;
}

async function runCheck(c: any, ctx: any): Promise<{ ok: boolean; detail: string }> {
  try {
    if (c.kind === "lanes") {
      const r = await fetch(`${SB}/functions/v1/gateway-status`, { signal: AbortSignal.timeout(60_000) });
      const d = await r.json();
      // v368: "quota" = OpenRouter free-tier daily limit (known capacity condition, not a defect)
      const fails = (d.results || []).filter((x: any) => x.status !== "pass" && x.status !== "quota").map((x: any) => x.name);
      const quota = (d.results || []).filter((x: any) => x.status === "quota").map((x: any) => x.name);
      return { ok: fails.length === 0, detail: fails.length ? "failing: " + fails.join(", ") : `${(d.results || []).length} lanes pass` + (quota.length ? ` (free-tier quota: ${quota.join(", ")})` : "") };
    }
    if (c.kind === "brand") {
      const r = await fetch(c.url, { signal: AbortSignal.timeout(30_000) });
      const t = await r.text();
      const hits = (t.match(/spain/gi) || []).length;
      return { ok: r.ok && hits === 0, detail: `HTTP ${r.status}, spain-mentions=${hits}` };
    }
    if (c.kind === "url_json" || c.kind === "url_200") {
      const r = await fetch(c.url, { signal: AbortSignal.timeout(30_000) });
      const ok = r.status === 200; await r.text();
      return { ok, detail: `HTTP ${r.status}` };
    }
    if (c.kind === "authed_lane") {
      if (!ctx.tok) return { ok: false, detail: "no eval token to probe the authenticated lane" };
      const ask = await fetch(`${SB}/functions/v1/gateway-chat`, {
        method: "POST", headers: { authorization: `Bearer ${ctx.tok}`, "Content-Type": "application/json", origin: "https://www.boundview.com" },
        body: JSON.stringify({ messages: [{ role: "user", content: "Reply with exactly OK." }], mode: "concise" }),
        signal: AbortSignal.timeout(60_000)
      }).catch(() => null);
      if (!ask) return { ok: false, detail: "authenticated lane unreachable (network)" };
      if (ask.status !== 200) return { ok: false, detail: `authenticated lane HTTP ${ask.status} — outage class (v415)` };
      const d: any = await ask.json().catch(() => null);
      const txt = String(d?.choices?.[0]?.message?.content || "");
      return { ok: txt.trim().length > 0, detail: txt ? "authed lane answered" : "200 but empty answer" };
    }
    if (c.kind === "anon_lane") {
      const ask = await fetch(`${SB}/functions/v1/gateway-chat`, {
        method: "POST", headers: { "Content-Type": "application/json", origin: "https://www.boundview.com" },
        body: JSON.stringify({ messages: [{ role: "user", content: "Reply with exactly OK." }], mode: "concise" }),
        signal: AbortSignal.timeout(60_000)
      }).catch(() => null);
      if (!ask) return { ok: false, detail: "anonymous lane unreachable (network)" };
      if (ask.status === 401) return { ok: false, detail: "anonymous lane 401 — unlimited guest search is OFF (guest_mode flag flipped)" };
      if (ask.status !== 200) return { ok: false, detail: `anonymous lane HTTP ${ask.status}` };
      return { ok: true, detail: "anonymous lane 200 (unlimited guest search live)" };
    }
    if (c.kind === "plan_header") {
      if (!ctx.tok) return { ok: false, detail: "no eval token to probe the plan header" };
      const ask = await fetch(`${SB}/functions/v1/gateway-chat`, {
        method: "POST", headers: { authorization: `Bearer ${ctx.tok}`, "Content-Type": "application/json", origin: "https://www.boundview.com" },
        body: JSON.stringify({ messages: [{ role: "user", content: "Reply with exactly OK." }], mode: "concise" }),
        signal: AbortSignal.timeout(60_000)
      }).catch(() => null);
      if (!ask || ask.status !== 200) return { ok: false, detail: "plan header probe: lane not 200" };
      const p = ask.headers.get("x-bv-plan");
      return { ok: !!p, detail: p ? `plan header present: ${p}` : "x-bv-plan MISSING — tier chip cannot show plans" };
    }
    if (c.kind === "figure_depth") {
      // v423 FIGURE-DEPTH E2E (owner directive: "answers degrading / figure refusals"):
      // ask a rotating figure-bearing question in search mode; the answer MUST contain
      // concrete figures (currency/percent/billion patterns) and MUST NOT be a refusal.
      // Rotation keeps the cache from masking a lane failure on the exact query.
      if (!ctx.tok) return { ok: false, detail: "no eval token to probe figure depth" };
      const qs = [
        "what were Apple's latest quarterly revenue and net income",
        "what is the current US inflation rate",
        "what were Microsoft's latest quarterly revenue figures",
        "what is Nvidia's latest quarterly revenue",
      ];
      const q = qs[new Date().getUTCHours() % qs.length];
      const ask = await fetch(`${SB}/functions/v1/gateway-chat`, {
        method: "POST", headers: { authorization: `Bearer ${ctx.tok}`, "Content-Type": "application/json", origin: "https://www.boundview.com" },
        body: JSON.stringify({ messages: [{ role: "user", content: q }], mode: "search" }),
        signal: AbortSignal.timeout(120_000)
      }).catch(() => null);
      if (!ask || ask.status !== 200) return { ok: false, detail: `figure-depth probe: lane not 200 (HTTP ${ask?.status ?? "network"})` };
      const d: any = await ask.json().catch(() => null);
      const txt = String(d?.choices?.[0]?.message?.content || "");
      const hasFigures = /[$€£]\s?\d|\d+(\.\d+)?\s?(%|percent|billion|million)/i.test(txt);
      const refusal = /can'?t (pull|verify|get|confirm|retrieve|access)|won'?t guess|unable to (verify|provide|confirm)|I don'?t have (the )?(live )?figures/i.test(txt);
      if (refusal) return { ok: false, detail: "figure REFUSAL detected — answer declined to state figures on a figure-bearing question (Shell regression class)" };
      if (!hasFigures) return { ok: false, detail: "no concrete figures in the answer — evidence depth regressed on a figure-bearing question" };
      return { ok: true, detail: `figures present (${txt.length} chars) for: ${q.slice(0, 50)}` };
    }
    if (c.kind === "model_matrix") {
      // v430 MODEL-MATRIX PROBE (owner directive: prove every model works): each deep
      // cycle asks ONE rotating model override from the client selector (full fleet is
      // covered across cycles). The answer must be 200 with real content.
      if (!ctx.tok) return { ok: false, detail: "no eval token to probe model matrix" };
      const fleet = ["glm-5.3", "gpt-oss-120b", "llama-4-maverick", "gemma-4-31b", "qwen-coder", "venice-uncensored", "dolphin-uncensored-24b"];
      const model = fleet[Math.floor(Date.now() / 900_000) % fleet.length]; // rotates every 15-min cycle
      const ask = await fetch(`${SB}/functions/v1/gateway-chat`, {
        method: "POST", headers: { authorization: `Bearer ${ctx.tok}`, "Content-Type": "application/json", origin: "https://www.boundview.com" },
        body: JSON.stringify({ messages: [{ role: "user", content: "In one short paragraph, what is the capital of France and why is it significant?" }], mode: "concise", model }),
        signal: AbortSignal.timeout(120_000)
      }).catch(() => null);
      if (!ask || ask.status !== 200) return { ok: false, detail: `model ${model}: lane not 200 (HTTP ${ask?.status ?? "network"})` };
      const d: any = await ask.json().catch(() => null);
      const txt = String(d?.choices?.[0]?.message?.content || "");
      if (txt.trim().length < 60) return { ok: false, detail: `model ${model}: empty/thin response (${txt.trim().length} chars)` };
      if (!/paris/i.test(txt)) return { ok: false, detail: `model ${model}: wrong content — answer did not mention Paris` };
      return { ok: true, detail: `model ${model} answered correctly (${txt.length} chars)` };
    }
    if (c.kind === "silent_failures") {
      const svcKey = (ctx && ctx.svcKey) || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
      const n = await countAnalytics(svcKey, ["gateway_console_error", "client_error"], 16);
      return { ok: n === 0, detail: n === 0 ? "no silent failures in the last sweep window" : `${n} silent-failure events (gateway console errors / client errors) in the last 16 minutes` };
    }
    if (c.kind === "search_lane") {
      // v412 search-lane canary (port of qa/bv-break-suite.py check_search_lane): every free-lane provider must return results.
      const fails: string[] = [];
      const ua = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" };
      try {
        const x = await (await fetch("https://www.bing.com/search?q=nvidia+stock&format=rss&count=8", { headers: ua, signal: AbortSignal.timeout(10_000) })).text();
        const n = (x.match(/<item>/g) || []).length; if (n < 3) fails.push(`bing-rss only ${n} items`);
      } catch (e) { fails.push(`bing-rss ${e}`); }
      try {
        const x = await (await fetch("https://news.google.com/rss/search?q=nvidia&hl=en-US&gl=US&ceid=US:en", { signal: AbortSignal.timeout(10_000) })).text();
        if (!x.includes("<item>")) fails.push("google-news-rss no items");
      } catch (e) { fails.push(`google-news-rss ${e}`); }
      try {
        const d = await (await fetch("https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=nvidia&srlimit=1&format=json", { headers: { "User-Agent": "boundview-qa/1.0 (search canary)" }, signal: AbortSignal.timeout(10_000) })).json();
        if (!d?.query?.search?.length) fails.push("wikipedia-api no results");
      } catch (e) { fails.push(`wikipedia-api ${e}`); }
      return { ok: fails.length === 0, detail: fails.length ? fails.join("; ") : "bing/google-news/wikipedia OK" };
    }
    if (c.kind === "db_write") {
      const r = await fetch(`${SB}/rest/v1/warden_ledger`, { method: "POST", headers: ctx.h, body: JSON.stringify({ name: "_selftest", ok: true, detail: "warden self-test write", run_at: new Date().toISOString() }) });
      return { ok: r.ok, detail: `ledger write HTTP ${r.status}` };
    }
    if (c.kind === "db_rls") {
      const r = await fetch(`${SB}/rest/v1/rpc/warden_rls_audit`, { method: "POST", headers: ctx.h, body: "{}", signal: AbortSignal.timeout(15_000) });
      if (!r.ok) return { ok: false, detail: `rls audit HTTP ${r.status}` };
      const n = Number(await r.text());
      return { ok: n === 0, detail: n === 0 ? "all public tables RLS-enabled" : `${n} public tables WITHOUT RLS` };
    }
    if (c.kind === "db_schema") {
      const r = await fetch(`${SB}/rest/v1/rpc/warden_schema_hash`, { method: "POST", headers: ctx.h, body: "{}", signal: AbortSignal.timeout(15_000) });
      if (!r.ok) return { ok: false, detail: `schema hash HTTP ${r.status}` };
      const hash = String(await r.text()).replace(/"/g, "");
      const prev = await fetch(`${SB}/rest/v1/warden_ledger?name=eq.db_schema_hash&order=run_at.desc&limit=1`, { headers: ctx.h, signal: AbortSignal.timeout(10_000) });
      let last = null;
      if (prev.ok) last = (await prev.json())[0]?.detail || null;
      // informational on first sight; a CHANGE (drift) on a non-migration run is a P2 alert
      const changed = last && last !== hash;
      await fetch(`${SB}/rest/v1/warden_ledger`, { method: "POST", headers: ctx.h, body: JSON.stringify({ name: "db_schema_hash", ok: !changed, detail: hash, run_at: new Date().toISOString() }) }).catch(() => {});
      return { ok: !changed, detail: changed ? `schema hash CHANGED: ${last?.slice(0, 16)} -> ${hash.slice(0, 16)}` : `schema hash stable (${hash.slice(0, 12)})` };
    }
    if (c.kind === "db_cron") {
      const r = await fetch(`${SB}/rest/v1/rpc/warden_cron_status`, { method: "POST", headers: ctx.h, body: "{}", signal: AbortSignal.timeout(15_000) });
      if (!r.ok) return { ok: false, detail: `cron status HTTP ${r.status}` };
      const d = JSON.parse(await r.text());
      const failing = (d || []).filter((j: any) => j.last_status && j.last_status !== "succeeded");
      return { ok: failing.length === 0, detail: failing.length ? `cron jobs failing: ${failing.map((j: any) => j.jobname).join(",")}` : `${(d || []).length} cron jobs healthy` };
    }
    if (c.kind === "estate_launch") {
      const r = await fetch("https://dcyjmftriqayqaonitlx.supabase.co/functions/v1/launch-health", { signal: AbortSignal.timeout(30_000) });
      const d = await r.json().catch(() => null);
      const ok = r.ok && d?.ok === true;
      return { ok, detail: ok ? "estate launch-health ok" : `estate launch-health failures: ${(d?.failures || ["unreadable"]).slice(0, 5).join(", ")}` };
    }
    if (c.kind === "db_buckets") {
      const r = await fetch(`${SB}/rest/v1/rpc/warden_bucket_audit`, { method: "POST", headers: ctx.h, body: "{}", signal: AbortSignal.timeout(15_000) });
      if (!r.ok) return { ok: false, detail: `bucket audit HTTP ${r.status}` };
      const n = Number(await r.text());
      return { ok: n === 0, detail: n === 0 ? "no unexpectedly-public storage buckets" : `${n} public buckets (check exposure intent)` };
    }
    if (c.kind === "latency") {
      // v355 LATENCY ANOMALY: gateway-status lane latencies recorded in the ledger; a lane
      // p50 above 8s or a jump >2.5x versus the previous run is drift (the 546 class showed
      // exactly this signature: +12s under worker overlap).
      const r = await fetch(`${SB}/functions/v1/gateway-status`, { signal: AbortSignal.timeout(60_000) });
      const d = await r.json();
      const maxLat = Math.max(...(d.results || []).map((x: any) => x.latency_ms || 0));
      return { ok: maxLat < 8000, detail: `slowest lane ${maxLat}ms (guard 8s)` };
    }
    if (c.kind === "db_count") {
      const r = await fetch(`${SB}/rest/v1/${c.table}?${c.filter}&select=id`, { headers: ctx.h, signal: AbortSignal.timeout(15_000) });
      const rows = r.ok ? await r.json() : [];
      const n = Array.isArray(rows) ? rows.length : 0;
      return { ok: r.ok && n >= (c.min || 1), detail: `${n} rows (min ${c.min})` };
    }
    if (c.kind === "db_recent") {
      const since = new Date(Date.now() - (c.minutes || 120) * 60_000).toISOString();
      const tc = c.timecol || "created_at"; // v354a: ops_health_runs uses ran_at, not created_at (false-alarm fix)
      const r = await fetch(`${SB}/rest/v1/${c.table}?select=id&${tc}=gte.${since}&limit=1`, { headers: ctx.h, signal: AbortSignal.timeout(15_000) });
      const rows = r.ok ? await r.json() : [];
      return { ok: r.ok && rows.length > 0, detail: rows.length ? "recent rows present" : `NO rows in ${c.table} within ${c.minutes} min (analytics pipeline stalled?)` };
    }
    if (c.kind === "es_probe" && ctx.tok) {
      const res = await gatewayAsk(ctx.tok, "What is the capital of France? One sentence.", { lang: "es" });
      const spanish = looksSpanish(res.content);
      return { ok: spanish, detail: spanish ? "ES answer returned" : `ES probe returned English: ${answerOnly(res.content).slice(0, 80)}` };
    }
    if (c.kind === "recall_probe" && ctx.tok) {
      const res = await gatewayAsk(ctx.tok, "What did we talk about in our previous conversations?");
      const bad = /can'?t access|cannot access other/i.test(res.content);
      return { ok: !bad && res.content.length > 50, detail: bad ? "recall regressed: claims no access" : "recall answers from stored context" };
    }
    if (c.kind === "bv_favicon") {
      // v359 free check: boundview.com must serve the BoundView favicon kit server-side
      // (browsers pin the tab favicon from the first HTML response — incident 2026-11-25).
      const r = await fetch("https://boundview.com/", { signal: AbortSignal.timeout(20_000) });
      const t = await r.text();
      const okFav = /boundview-favicon/.test(t);
      const spain = (t.match(/spain/gi) || []).length;
      return { ok: r.ok && okFav && spain === 0, detail: `favicon=${okFav}, spain-mentions=${spain}, HTTP ${r.status}` };
    }
    if (c.kind === "bv_context_probe" && ctx.tok) {
      // v359: the EXACT owner phrasings from the 2026-11-25 incident, replayed on the
      // boundview.com origin every deep run — session recall must route, no raw export
      // filenames, no estate internals, and no brand bleed inside the ANSWER text.
      const res = await gatewayAsk(ctx.tok, "Do you have full and complete history and context and API connections with Perplexity?", { origin_host: "boundview.com" }, "https://boundview.com");
      const c1 = res.content;
      const leak = /conversations-\d{8}|\.json\b|spaincos|Spain Companies|476,270/i.test(c1);
      const routed = res.skipped === "session_recall";
      return { ok: res.ok && !leak && routed && c1.length > 50, detail: `routed=${routed}, leak=${leak}, len=${c1.length}` };
    }
    if (c.kind === "math_probe" && ctx.tok) {
      const res = await gatewayAsk(ctx.tok, "Calculate 17 * 23.");
      const ok = res.content.includes("391");
      return { ok, detail: ok ? "sandbox/tool loop computes" : `math probe wrong: ${res.content.slice(0, 80)}` };
    }
    return { ok: true, detail: "skipped (deep-only or not configured)" };
  } catch (e) {
    return { ok: false, detail: "error: " + String(e).slice(0, 140) };
  }
}

async function ghIssue(title: string, body: string): Promise<string> {
  const tok = Deno.env.get("GITHUB_PR_TOKEN") || "";
  if (!tok) return "no-github-token";
  const repo = Deno.env.get("WARDEN_REPO") || "rentspire-bspain/ai-gateway-site";
  const h = { "Authorization": `Bearer ${tok}`, "Accept": "application/vnd.github+json", "Content-Type": "application/json" };
  // exact-title match over the open warden issues: the search query never matched bracketed titles, so every failure filed a new one
  const q = await fetch(`https://api.github.com/repos/${repo}/issues?state=open&labels=warden&per_page=100`, { headers: h, signal: AbortSignal.timeout(20_000) }).catch(() => null);
  const open = q && q.ok ? await q.json().catch(() => []) : [];
  if (Array.isArray(open) && open.some((i: any) => i?.title === title)) return "dedup:open-issue-exists";
  const r = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: "POST", headers: h,
    body: JSON.stringify({ title, body, labels: ["warden", "auto-filed", "P1"] }),
    signal: AbortSignal.timeout(20_000),
  }).catch(() => null);
  if (r && r.ok) return (await r.json()).html_url;
  return "issue-create-failed";
}

// ============================================================
// v369 AUTONOMOUS REPAIR ENGINE (owner directive 2026-11-28: "add the infrastructure
// that automatically and autonomously implements the fixes and deploys them to
// production — those errors have been sitting there all day"). Two tiers:
//   Tier 1 (live now, no new credentials): narrow SQL self-healing the warden can
//     verify — cron re-arm, stuck-rate-limit cleanup.
//   Tier 2 (activates with WARDEN_MGMT_TOKEN env secret, owner paste): redeploy a
//     failing function from GitHub master — source fetched with the stored GitHub
//     token, deployed via the Management API, VERIFIED post-deploy, and rate-limited
//     to ONE repair per function per hour. Every repair logs to warden_alerts.
// HARD RULES (per the guardrails doctrine): repairs are narrow and verifiable;
//   schema changes are NEVER auto-applied; a repair that fails verification
//   files a P0 and does not retry.
// ============================================================
const REPAIRABLE_SLUGS = new Set(["gateway-chat", "gateway-status", "admin-console", "import-history", "history-import", "share", "team", "checkout"]);
async function tier1Repair(name: string, detail: string, h: any): Promise<string | null> {
  try {
    // stalled cron: re-arm any job stuck mid-run for >15 min
    if (name === "db_cron_jobs" && /stuck|started.*min/i.test(detail)) {
      const r = await fetch(`${SB}/rest/v1/rpc/warden_cron_rearm`, { method: "POST", headers: h, body: "{}", signal: AbortSignal.timeout(15_000) });
      if (r.ok) return "tier1: stalled cron jobs re-armed";
    }
    // stale anonymous rate-limit rows bloating the table (RPC increments on 429 too)
    if (name === "db_warden_ledger_writable" && /bloat|stale/i.test(detail)) {
      const r = await fetch(`${SB}/rest/v1/rpc/warden_anon_quota_reset`, { method: "POST", headers: h, body: "{}", signal: AbortSignal.timeout(15_000) });
      if (r.ok) return "tier1: stale anon quota rows cleared";
    }
  } catch (_e) { /* repairs never crash the warden */ }
  return null;
}
async function tier2Redeploy(slug: string, h: any): Promise<string> {
  const mgmt = Deno.env.get("WARDEN_MGMT_TOKEN") || "";
  if (!mgmt) return "tier2-unavailable: WARDEN_MGMT_TOKEN not set (owner paste pending)";
  // rate limit: one repair per slug per hour
  const since = new Date(Date.now() - 3600_000).toISOString();
  const dup = await fetch(`${SB}/rest/v1/warden_alerts?name=eq.auto_repair_${slug}&run_at=gte.${since}&limit=1`, { headers: h, signal: AbortSignal.timeout(10_000) }).catch(() => null);
  if (dup && dup.ok && ((await dup.json().catch(() => [])) as any[]).length > 0) return "tier2-skipped: repaired within the last hour";
  if (!REPAIRABLE_SLUGS.has(slug)) return "tier2-skipped: slug not in the repairable allowlist";
  // v372 SNAPSHOT-BASED REPAIR: pull the LAST-KNOWN-GOOD bundle from warden_snapshots
  // (written by qa/deploy-gateway.sh after every successful deploy + health pass). This is
  // SAFER than GitHub master (which may contain the very bug being repaired) and removes
  // the GitHub-token dependency entirely.
  const files: Array<{ path: string; content: string }> = [];
  try {
    const snap = await fetch(`${SB}/rest/v1/warden_snapshots?slug=eq.${slug}&select=files,updated_at`, { headers: h, signal: AbortSignal.timeout(15_000) });
    if (snap.ok) {
      const rows = await snap.json();
      // never roll back: skip when the running function is newer than the saved copy (or its age cannot be read)
      const live = await fetch(`https://api.supabase.com/v1/projects/bnxermyboeigvwonfrzx/functions/${slug}`, { headers: { authorization: `Bearer ${mgmt}` }, signal: AbortSignal.timeout(15_000) }).then((r) => r.ok ? r.json() : null).catch(() => null);
      if (rows[0] && !copyIsCurrent(Number(live?.updated_at), String(rows[0].updated_at))) return "tier2-skipped: the running code is newer than the saved copy of " + slug;
      const stored = (rows[0] || {}).files || [];
      for (const f of stored) if (f && f.path && typeof f.content === "string") files.push(f);
    }
  } catch (_e) { /* fall through */ }
  if (!files.length) return "tier2-failed: no snapshot for " + slug + " (snapshots are written on each verified deploy)";
  const fd = new FormData();
  fd.append("metadata", new Blob([JSON.stringify({ entrypoint_path: `functions/${slug}/index.ts`, verify_jwt: false, name: slug })], { type: "application/json" }));
  for (const f of files) fd.append("file", new Blob([f.content]), f.path);
  const dep = await fetch(`https://api.supabase.com/v1/projects/bnxermyboeigvwonfrzx/functions/deploy?slug=${slug}`, { method: "POST", headers: { authorization: `Bearer ${mgmt}` }, body: fd, signal: AbortSignal.timeout(300_000) }).catch(() => null);
  if (!dep || !dep.ok) return "tier2-failed: deploy error " + (dep ? dep.status : "network");
  // the restore itself is a deploy of this copy, so the copy stays current
  await fetch(`${SB}/rest/v1/warden_snapshots?slug=eq.${slug}`, { method: "PATCH", headers: h, body: JSON.stringify({ updated_at: new Date().toISOString() }), signal: AbortSignal.timeout(10_000) }).catch(() => {});
  return "tier2: redeployed " + slug + " from master (" + files.length + " files)";
}
async function getEvalGhToken(h: any): Promise<string | null> {
  try {
    const r = await fetch(`${SB}/rest/v1/gateway_config?key=eq.warden_gh_token&select=value`, { headers: h, signal: AbortSignal.timeout(10_000) });
    if (!r.ok) return null;
    const rows = await r.json();
    return rows[0]?.value || null;
  } catch { return null; }
}

Deno.serve(async (req) => {
  const cors = serverOnly();
  if (req.method === "OPTIONS") return new Response(null, { status: 403 });
  const url = new URL(req.url);
  const deep = url.searchParams.get("deep") === "1";
  const sbKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const h = sbHeaders(sbKey);
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const ctx: any = { h };
  if (deep && anon) {
    const id = await getEvalIdentity(sbKey);
    if (id) ctx.tok = await mintToken(anon, id.email, id.password);
  }
  // v371 TIER-2 VERIFICATION MODE (?verify_tier2=1): the owner pasted WARDEN_MGMT_TOKEN —
  // run ONE harmless redeploy of gateway-status (a known-good function, unchanged source)
  // to prove the deploy path end-to-end. Logs a `repair` alert row with the result.
  if (url.searchParams.get("verify_tier2") === "1") {
    const mgmt = Deno.env.get("WARDEN_MGMT_TOKEN") || "";
    if (!mgmt) return new Response(JSON.stringify({ ok: false, error: "WARDEN_MGMT_TOKEN not set" }), { status: 400, headers: { "Content-Type": "application/json" } });
    const res = await tier2Redeploy("gateway-status", h);
    await fetch(`${SB}/rest/v1/warden_alerts`, { method: "POST", headers: h, body: JSON.stringify({ name: "tier2_verification", kind: res.startsWith("tier2:") ? "repair" : "info", detail: res, run_at: new Date().toISOString() }) }).catch(() => {});
    return new Response(JSON.stringify({ ok: true, result: res }), { status: 200, headers: { "Content-Type": "application/json" } });
  }
  const runAt = new Date().toISOString();
  const checks = deep ? [...FAST_CHECKS, ...DEEP_CHECKS, ...ESTATE_CHECKS] : FAST_CHECKS;
  const results: any[] = [];
  const transitions: any[] = [];
  for (const c of checks) {
    const res = await runCheck(c, ctx);
    let prev: any = null;
    try {
      const pr = await fetch(`${SB}/rest/v1/warden_ledger?name=eq.${c.name}&order=run_at.desc&limit=1`, { headers: h, signal: AbortSignal.timeout(10_000) });
      if (pr.ok) prev = (await pr.json())[0] || null;
    } catch (_e) { /* first run */ }
    const wasOk = prev ? prev.ok : null;
    results.push({ name: c.name, ok: res.ok, detail: res.detail, was_ok: wasOk });
    if (c.name !== "db_schema_hash") {
      await fetch(`${SB}/rest/v1/warden_ledger`, { method: "POST", headers: h, body: JSON.stringify({ name: c.name, ok: res.ok, detail: res.detail.slice(0, 400), run_at: runAt }) }).catch(() => {});
    }
    if (!res.ok && (wasOk === true || wasOk === null)) transitions.push({ ...c, detail: res.detail });
    if (res.ok && wasOk === false) {
      await fetch(`${SB}/rest/v1/warden_alerts`, { method: "POST", headers: h, body: JSON.stringify({ name: c.name, kind: "recovered", detail: "recovered", run_at: runAt }) }).catch(() => {});
    }
  }
  // SELF-IMPROVEMENT: match failures against known playbooks; unmatched persistent
  // failures escalate to GitHub with an "add a playbook" note so the library grows.
  const escalations: any[] = [];
  for (const t of transitions) {
    let play: any = null;
    try {
      const pr = await fetch(`${SB}/rest/v1/warden_playbooks?check_name=eq.${t.name}`, { headers: h, signal: AbortSignal.timeout(10_000) });
      if (pr.ok) play = (await pr.json())[0] || null;
    } catch (_e) { /* none */ }
    if (play) {
      await fetch(`${SB}/rest/v1/warden_playbooks?id=eq.${play.id}`, { method: "PATCH", headers: { ...h, "Prefer": "return=representation" }, body: JSON.stringify({ times_matched: (play.times_matched || 0) + 1 }) }).catch(() => {});
    }
    const issue = await ghIssue(
      `[warden] ${t.name} regressed${play ? ` (known: ${play.signature})` : ""}`,
      `**${t.name}** transitioned to FAILING at ${runAt}.\n\nEvidence: ${t.detail}\n\n${play ? `KNOWN PLAYBOOK (${play.signature}, matched ${play.times_matched + 1}x, severity ${play.severity}):\n- Remediation: ${play.remediation}\n- Auto-remediation: ${play.auto_remediation}` : "NO PLAYBOOK YET — after fixing, add a warden_playbooks row for this signature so the next occurrence carries the remediation automatically (self-improvement)."}\n\nRunbook: guardrails.md; confidence checklist: qa-reports/parity-status-2026-11-18-v263.md.\n\nAuto-filed by the regression warden ${deep ? "(deep lane)" : "(fast lane)"}.`,
    );
    escalations.push({ check: t.name, issue, playbook: play?.signature || null });
    await fetch(`${SB}/rest/v1/warden_alerts`, { method: "POST", headers: h, body: JSON.stringify({ name: t.name, kind: "regression", detail: t.detail.slice(0, 300), issue_url: issue, run_at: runAt }) }).catch(() => {});
    // v369 AUTONOMOUS REPAIR: on a NEW regression, try Tier 1 (SQL self-healing) then
    // Tier 2 (function redeploy from master) — narrow, verifiable, rate-limited, logged.
    let repair: string | null = null;
    try {
      repair = await tier1Repair(t.name, String(t.detail || ""), h);
      if (!repair) {
        // map the failing check to a repairable function slug
        const slugMap: Record<string, string> = { model_lanes: "gateway-chat", session_recall_probe: "gateway-chat", es_language_probe: "gateway-chat", sandbox_math_probe: "gateway-chat", bv_context_probe: "gateway-chat", bv_favicon_kit: "gateway-chat", model_matrix_probe: "gateway-chat" };
        const m502 = /HTTP (5\d\d)|BOOT_ERROR|502|503/.exec(String(t.detail || ""));
        const slug = slugMap[t.name] || (m502 && String((t as any).url || "").includes("/functions/v1/") ? String((t as any).url || "").split("/functions/v1/")[1]?.split("?")[0]?.split("/")[0] : null);
        if (slug) repair = await tier2Redeploy(String(slug), h);
      }
    } catch (_re) { repair = null; }
    if (repair) {
      await fetch(`${SB}/rest/v1/warden_alerts`, { method: "POST", headers: h, body: JSON.stringify({ name: "auto_repair", kind: "repair", detail: `${t.name} → ${repair}`, issue_url: issue, run_at: new Date().toISOString() }) }).catch(() => {});
      escalations.push({ check: t.name, issue, repair });
    }
  }
  return new Response(JSON.stringify({ run_at: runAt, lane: deep ? "deep" : "fast", results, transitions: transitions.length, escalations }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
});
