import { corsFor as _unused, serverOnly } from "../_shared/cors.js";
import { resolveModel, isFreeModel, capDecision, safeEqual, PAID_MODEL_ALLOWLIST } from "../_shared/call-model-policy.js";
// v68 (2026-12-27): MONTH-SPEND METER, cached. ops_month_spend() takes ~0.2s warm but 24s on a cold read, and the old inline read
// (5s timeout, fail closed) would have pushed every paid request to the free model. The value is now refreshed in the
// background at most once a minute and the last good reading is used; an unreadable meter does NOT downgrade traffic.
let spendCache: { value: number | null; at: number; month: string } = { value: null, at: 0, month: "" };
let spendRefresh: Promise<void> | null = null;
async function monthSpendCached(sbUrl: string, headers: Record<string, string>): Promise<number | null> {
  const month = new Date().toISOString().slice(0, 7);
  if (spendCache.month !== month) spendCache = { value: null, at: 0, month };
  if (Date.now() - spendCache.at > 60_000 && !spendRefresh) {
    spendRefresh = (async () => {
      try {
        const r = await fetch(`${sbUrl}/rest/v1/rpc/ops_month_spend`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(30_000) });
        const n = r.ok ? Number(await r.text()) : NaN;
        if (Number.isFinite(n)) spendCache = { value: n, at: Date.now(), month };
        else console.warn("call-model spend meter unreadable", r.status);
      } catch (e) { console.warn("call-model spend meter error", String(e).slice(0, 120)); }
    })().finally(() => { spendRefresh = null; });
    (globalThis as any).EdgeRuntime?.waitUntil?.(spendRefresh);
  }
  // only a cold isolate with no reading yet waits, and only briefly
  if (spendCache.value === null && spendRefresh) await Promise.race([spendRefresh, new Promise((res) => setTimeout(res, 1500))]);
  return spendCache.value;
}
// New open-weight models are added daily by BoundView's model-watch, not by editing the allowlist. Its GET is a
// public list (ids and output price) of the models on trial or live, so no key is needed here.
const OPEN_MODELS_URL = "https://bnxermyboeigvwonfrzx.supabase.co/functions/v1/model-watch";
let openCache: { at: number; prices: Record<string, number> } = { at: 0, prices: {} };
async function openModelPrices(maxAgeMs: number): Promise<Record<string, number>> {
  if (Date.now() - openCache.at < maxAgeMs) return openCache.prices;
  try {
    const r = await fetch(OPEN_MODELS_URL, { signal: AbortSignal.timeout(2500) });
    if (r.ok) {
      const rows = await r.json();
      openCache = { at: Date.now(), prices: Object.fromEntries(rows.filter((x: any) => Number(x.out_price) > 0 && Number(x.out_price) <= 5).map((x: any) => [x.id, Number(x.out_price)])) };
    }
  } catch (_e) { /* keep the last good list */ }
  return openCache.prices;
}
Deno.serve(async (req) => {
  const cors = serverOnly(); // no browser may call this function; gateway-chat calls it server-side
  if (req.method === "OPTIONS") return new Response(null, { status: 403 });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "method not allowed" }), { status: 405, headers: { "Content-Type": "application/json" } });
  try {
    // Gateway auth: if GATEWAY_TOKEN is set, every caller must present it
    // (Authorization: Bearer <token> or x-gateway-token header). The Supabase
    // publishable key is NOT sufficient — the edge gateway accepts any bearer.
    // v2 auth: env GATEWAY_TOKEN preferred; a compiled-in shared token is the fallback so the
    // endpoint is NEVER open when the env secret is unset (audit P0-1, 2026-11-09).
    const gt = Deno.env.get("GATEWAY_TOKEN") || ""; // env only — owner re-set the secret via the dashboard 2026-12-03; the compiled outage fallback is removed now that the env answers.
    if (gt.length < 32) return new Response(JSON.stringify({ error: "gateway not configured" }), { status: 503, headers: { "Content-Type": "application/json" } }); // fail closed
    const auth = req.headers.get("authorization") || "";
    const presented = auth.startsWith("Bearer ") ? auth.slice(7) : req.headers.get("x-gateway-token") || "";
    if (!safeEqual(presented, gt)) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
    let body: any;
    try { body = await req.json(); } catch (_e) { return new Response(JSON.stringify({ error: "malformed JSON body" }), { status: 400, headers: { "Content-Type": "application/json" } }); }
    const { prompt, model, messages, purpose, max_tokens, stream, reasoning_effort , tools, tool_choice, parallel_tool_calls } = body;
    // input-size validation BEFORE any upstream call: an oversized prompt is a 400,
    // never an upstream error (which would surface as a 502)
    {
      const sizeOf = (m: any) => String(m?.content ?? "").length;
      const total = messages ? messages.reduce((n: number, m: any) => n + sizeOf(m), 0) : String(prompt ?? "").length;
      if (total > 150_000) return new Response(JSON.stringify({ error: "prompt too long", max_chars: 150000, got: total }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
    }
    // the backend param is rejected outright (never ignored): a caller must not be able to
    // pin the upstream — even a no-op pin is a probe worth failing loudly
    if (body && typeof body === "object" && "backend" in body) {
      return new Response(JSON.stringify({ error: "backend param not allowed" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
    }
    // THE FREE HOSTED MODELS (no hardware, no cost):
    //   - OpenRouter's free Flint (recursive/flint-v1.0:free) — the coding/agent model
    //   - OpenRouter's Free Models Router — the auto-routing free tier
    //   - Groq's free tier (qwen/qwen3.8-27b, etc.) — the fast summarization
    //   - Cloudflare Workers AI (glm-4.7-flash, gemma-4-26b, nemotron-3-120b) — 10K neurons/day free
    //   - The LiteLLM proxy (the local Mac, ai.spaincos.com) — the open-weight models on your hardware
    const DEFAULTS = {
      coding: "recursive/flint-v1.1:free",       // OpenRouter's free Flint (v1.0 was removed upstream)
      flint: "recursive/flint-v1.1:free",        // explicit Flint alias (2026-10-28 fix: 'flint' previously fell through to the auto router)
      summary: "qwen/qwen3.8-27b",   // Groq's fast free summarization
      general: "deepseek/deepseek-v4.1-flash-1017", // PINNED 2026-10-31: DeepSeek V4.1 Flash via OpenRouter (PAID, ~$0.0003/call). Eval: 74.2% vs Qwen 19.4% (eval/RESULTS.md)
    };
    const builtIn = !model || isFreeModel(model) || PAID_MODEL_ALLOWLIST.has(model);
    // an id we have not seen yet forces a fresh read (at most every 30s), so a model added today works today
    const openPrices = builtIn ? {} : await openModelPrices(openCache.prices[model] ? 600_000 : 30_000);
    const rm = resolveModel(model, DEFAULTS[purpose as keyof typeof DEFAULTS] || DEFAULTS.general, Object.keys(openPrices));
    // allowlist is explicit now: every legit id (picker, auto-route, council, defaults) is on it,
    // so an unknown id is a bug or a probe -> 400 loud, never a silent fallback
    if (rm.rejected) return new Response(JSON.stringify({ error: "model not allowed", requested: String(model).slice(0, 80) }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
    // callers still pin the retired id; serve its successor
    let chosen: string = rm.model === "recursive/flint-v1.0:free" ? "recursive/flint-v1.1:free" : rm.model;
    // The free Groq lane serves Qwen3.8; Qwen3 Coder is a different, paid model on OpenRouter.
    // x-exact-model (set by the gateway when the user picked Qwen3.8 in the menu) sends it to OpenRouter too, because
    // the free Groq quota is usually spent by background summaries and the pick was silently answered by another model.
    let viaOpenRouter = req.headers.get("x-exact-model") === "1" && chosen === "qwen/qwen3.8-27b";
    const isGroqId = (m: string) => m.startsWith("qwen/") && m !== "qwen/qwen3-coder" && !(viaOpenRouter && m === "qwen/qwen3.8-27b"); // exact ids only; no substring match
    const isFree = (m: string) => isFreeModel(m);
    const sbUrl = Deno.env.get("SUPABASE_URL") || "";
    const sbKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const sbHeaders = { "Authorization": `Bearer ${sbKey}`, "apikey": sbKey };
    const custom = !!Deno.env.get("MODEL_BACKEND_URL"); // env only; the request can no longer pick the upstream or see MODEL_BACKEND_KEY
    // SPEND TRIPWIRE: every paid call writes one tiny object to the private Storage bucket 'gateway-meter'
    // under today's UTC date prefix (no DB migration needed). Past DAILY_PAID_CALL_CAP objects per UTC day
    // (default 2000, about $0.60 at $0.0003/call) paid models are downgraded to free Qwen and the response
    // carries x_budget_exceeded. Meter errors FAIL CLOSED (downgrade to free).
    // 2026-11-10 (owner): spend tripwires REMOVED — the owner runs this as a personal
    // private site at massive savings vs Perplexity and does not want caps. Caps are now
    // OPT-IN: set DAILY_PAID_CALL_CAP / MONTHLY_SPEND_CAP env to enable; unset (or 0) = unlimited.
    const DAILY_CAP = Number(Deno.env.get("DAILY_PAID_CALL_CAP")) || 0;
    // MONTHLY_SPEND_CAP: true dollar budget for the calendar month, summed from the
    // ops.llm_requests ledger (exact per-call cost from OpenRouter usage.cost; streaming
    // calls logged at a conservative token-budget estimate). Over the cap, paid models
    // downgrade to free Qwen for the rest of the month. Fails open on query error.
    // 2026-12-27 (owner): $1,000 a month, router-wide. Env MONTHLY_SPEND_CAP overrides (0 = off).
    const MONTHLY_SPEND_CAP = Number(Deno.env.get("MONTHLY_SPEND_CAP") ?? "1000") || 0;
    const dayKey = new Date().toISOString().slice(0, 10);
    let budgetExceeded = false;
    const paid = !custom && (viaOpenRouter || !isFree(chosen));
    let paidToday: number | null = null;
    let monthSpend: number | null = null;
    let meterDiag = "";
    // SPEED: with both caps off (the default since 2026-11-10) capDecision() always returns "not exceeded"
    // regardless of the meter values, so the two pre-flight meter reads (a storage list + an RPC, sequential,
    // each up to 5s) were pure added latency on EVERY paid request. They now run only when a cap is enabled,
    // and when enabled they run in parallel. Cap enforcement semantics are unchanged.
    if (paid && sbUrl && (DAILY_CAP > 0 || MONTHLY_SPEND_CAP > 0)) {
      const dailyRead = async () => {
        try {
          const l = await fetch(`${sbUrl}/storage/v1/object/list/gateway-meter`, { method: "POST",
            headers: { ...sbHeaders, "Content-Type": "application/json" },
            body: JSON.stringify({ prefix: dayKey, limit: DAILY_CAP, offset: 0 }), signal: AbortSignal.timeout(5000) });
          meterDiag += ` list:${l.status}`;
          if (!l.ok) {
            await fetch(`${sbUrl}/storage/v1/bucket`, { method: "POST", headers: { ...sbHeaders, "Content-Type": "application/json" },
              body: JSON.stringify({ id: "gateway-meter", name: "gateway-meter", public: false }), signal: AbortSignal.timeout(5000) })
              .then((cr) => { meterDiag += ` create:${cr.status}`; });
            paidToday = 0;
          } else if (l.ok) { const arr = await l.json(); paidToday = Array.isArray(arr) ? arr.length : null; }
        } catch (e) { meterDiag += ` err:${String(e).slice(0, 80)}`; }
      };
      const monthRead = async () => { monthSpend = await monthSpendCached(sbUrl, sbHeaders); meterDiag += ` month:${monthSpend === null ? "?" : monthSpend.toFixed(2)}`; };
      await Promise.all([DAILY_CAP > 0 ? dailyRead() : Promise.resolve(), MONTHLY_SPEND_CAP > 0 ? monthRead() : Promise.resolve()]);
      const cd = DAILY_CAP > 0 && paidToday === null ? { exceeded: true, reason: "meter_unavailable" }
        : capDecision({ paidToday, monthSpend, dailyCap: DAILY_CAP, monthlyCap: MONTHLY_SPEND_CAP, failClosed: false });
      if (cd.exceeded) { budgetExceeded = true; viaOpenRouter = false; chosen = DEFAULTS.summary; meterDiag += ` cap:${cd.reason}`; } // monthly meter unknown = keep serving (see monthSpendCached)
    }
    // Ledger every paid call with its cost (single writer for cap accounting: caller='call-model').
    // Non-streaming: exact cost from OpenRouter usage.cost. Streaming: conservative estimate
    // (max token budget x output price) logged at stream start in the streaming path below.
    const logPaid = (cost: number | null, mt: string | null, okFlag: boolean, d: any) => {
      if (!sbUrl) return;
      const job = fetch(`${sbUrl}/rest/v1/rpc/ops_log_llm_request`, { method: "POST",
        headers: { ...sbHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({ p: { caller: "call-model", product: "ai.spaincos.com", alias: purpose ?? null,
          resolved_model: (d?.model ?? mt ?? null), served_by: okFlag ? "hosted" : "error",
          prompt_tokens: d?.usage?.prompt_tokens ?? null, completion_tokens: d?.usage?.completion_tokens ?? null,
          latency_ms: null, status: okFlag ? "ok" : "error", request_id: d?.id ?? null, cost_usd: cost } }),
        signal: AbortSignal.timeout(5000) }).catch(() => {});
      (globalThis as any).EdgeRuntime?.waitUntil?.(job);
    };
    // Conservative per-stream cost estimate: full output token budget at the worst-case
    // paid output price ($0.60/Mtok for deepseek-v4.1-flash). Overestimates; the cap errs safe.
    // Picker models that cost more per output token carry their own price so the cap does not undercount them.
    const EST_OUT_PRICE = 0.60;
    const OUT_PRICE: Record<string, number> = { "deepseek/deepseek-r1-0528": 2.15, "qwen/qwen3-coder": 1.0, "minimax/minimax-m2.7": 1.8, "moonshotai/kimi-k2.6": 3.41, "moonshotai/kimi-k3.1-pro": 8.0, "qwen/qwen3.8-27b": 1.96 };
    const estStreamCost = (mt: number) => (mt / 1e6) * (OUT_PRICE[chosen] ?? openCache.prices[chosen] ?? EST_OUT_PRICE);
    // v69: the free Flint lane can hang until the timeout (measured: 122s answers). Give it 20s, not 55s.
    const waitFor = (m: string) => (m.startsWith("recursive/") ? 20_000 : 55_000);
    const callOne = async (m: string, mt: number) => {
      const g = isGroqId(m);
      const url = Deno.env.get("MODEL_BACKEND_URL") || (g ? "https://api.groq.com/openai/v1/chat/completions" : "https://openrouter.ai/api/v1/chat/completions");
      const key = Deno.env.get("MODEL_BACKEND_KEY") || (g ? Deno.env.get("GROQ_API_KEY") : Deno.env.get("OPENROUTER_API_KEY")) || "";
      const msgs = messages ? messages : [{ role: "user", content: prompt || "" }];
      const toolsBody = (Array.isArray(tools) && tools.length)
        ? { tools, tool_choice: tool_choice ?? "auto", ...(typeof parallel_tool_calls === "boolean" ? { parallel_tool_calls } : {}) }
        : {};
      // A2 FIX (2026-12-03, owner E2E: "prove the agent lane works"): toolsBody was computed
      // above but NEVER included in the request body — every model silently received NO tools,
      // so tool_choice was ignored and the models narrated ("I don't have that tool") instead of
      // emitting structured tool_calls. Spread it into every call (initial + empty-completion retry).
      const mkBody = (tokens: number) => JSON.stringify({ model: m, messages: msgs, max_tokens: tokens, ...toolsBody, ...reasoningFor(m) });
      const r = await fetch(url, { method: "POST", headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
        body: mkBody(mt), signal: AbortSignal.timeout(waitFor(m)) });
      let d: any; try { d = await r.json(); } catch (_e) { d = { error: "bad upstream response" }; }
      let content = d?.choices?.[0]?.message?.content;
      // EMPTY-COMPLETION RETRY (the Flint/DeepSeek class): reasoning-first models can
      // burn the entire token budget on hidden reasoning and return content:null with
      // finish_reason "length" — the user gets an empty answer. Retry once with 4x
      // budget so the reasoning fits and real content follows. Only for OpenRouter
      // models (Groq models are not reasoning-first in this deployment).
      if (r.ok && !d?.error && d?.choices?.[0]?.finish_reason === "length" &&
          (content === null || String(content ?? "").trim() === "") && !g) {
        try {
          const rr = await fetch(url, { method: "POST", headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
            body: mkBody(Math.min(mt * 4, 8192)), signal: AbortSignal.timeout(waitFor(m)) });
          let d2: any; try { d2 = await rr.json(); } catch (_e2) { d2 = null; }
          const c2 = d2?.choices?.[0]?.message?.content;
          if (d2 && !d2.error && typeof c2 === "string" && c2.length > 0) {
            d = d2; d.x_retry_reason = "empty_completion_budget_retry"; content = c2;
          }
        } catch (_e3) { /* keep original */ }
      }
      const _msg = d?.choices?.[0]?.message;
      const _hasToolCalls = Array.isArray(_msg?.tool_calls) && _msg.tool_calls.length > 0;
      const good = r.ok && !d?.error && ((typeof content === "string" && content.length > 0) || _hasToolCalls);
      if (!good) console.warn("call-model upstream fail", m, r.status, String(d?.error?.code ?? "").slice(0, 40), String(d?.error?.message ?? d?.error ?? "empty completion").slice(0, 200));
      return { ok: good, d };
    };
    // max_tokens: Groq free tier enforces OTPM 1000 (cap 1024). Non-Groq (OpenRouter) cap raised
    // v84: 2048 clipped long streamed answers mid-sentence; default 4096, ceiling 8192. The empty-
    // completion retry already scaled to 8192, so this only removes the silent clamp.
    const effort = ["minimal", "low", "medium", "high"].includes(String(reasoning_effort)) ? String(reasoning_effort) : (Deno.env.get("REASONING_EFFORT") || "");
    const reasoningFor = (m: string) => (effort && !isGroqId(m) ? { reasoning: { effort } } : {});
    const capFor = (m: string) => Math.min(Number(max_tokens) > 0 ? Number(max_tokens) : 4096, isGroqId(m) ? 1024 : 8192);
    // STREAMING (opt-in, stream:true): pass the upstream SSE body straight through for the primary model.
    // If the upstream is not OK we fall through to the normal non-streaming path (with its fallback chain).
    if (stream === true && Array.isArray(messages)) {
      try {
        const g = isGroqId(chosen);
        const surl = Deno.env.get("MODEL_BACKEND_URL") || (g ? "https://api.groq.com/openai/v1/chat/completions" : "https://openrouter.ai/api/v1/chat/completions");
        const skey = Deno.env.get("MODEL_BACKEND_KEY") || (g ? Deno.env.get("GROQ_API_KEY") : Deno.env.get("OPENROUTER_API_KEY")) || "";
        const sr = await fetch(surl, { method: "POST", headers: { "Authorization": `Bearer ${skey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model: chosen, messages, max_tokens: capFor(chosen), stream: true, stream_options: { include_usage: true }, ...reasoningFor(chosen) }), signal: AbortSignal.timeout(55_000) });
        if (sr.ok && sr.body && (sr.headers.get("content-type") || "").includes("text/event-stream")) {
          if (paid && !budgetExceeded && sbUrl) {
            const obj = `${dayKey}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.json`;
            const job = fetch(`${sbUrl}/storage/v1/object/gateway-meter/${obj}`, { method: "POST", headers: { ...sbHeaders, "Content-Type": "application/json" },
              body: JSON.stringify({ model: chosen, purpose: purpose ?? null, ok: true, stream: true }), signal: AbortSignal.timeout(5000) }).catch(() => {});
            (globalThis as any).EdgeRuntime?.waitUntil?.(job);
            // Streaming cost is unknown at stream start: ledger the conservative token-budget estimate.
            logPaid(estStreamCost(capFor(chosen)), chosen, true, { model: chosen });
          }
          return new Response(sr.body, { headers: { ...cors, "Content-Type": "text/event-stream", "Cache-Control": "no-cache", "x-model": chosen, "x-budget-exceeded": budgetExceeded ? "1" : "0" } });
        }
        try { await sr.body?.cancel(); } catch (_e) { /* ignore */ }
      } catch (_e) { /* fall through to non-streaming */ }
    }
    let ok = false; let data: any;
    try { ({ ok, d: data } = await callOne(chosen, capFor(chosen))); }
    catch (e) { console.warn("call-model upstream throw", chosen, String(e).slice(0, 160)); data = { error: "upstream timeout" }; }
    if (paid && !budgetExceeded && sbUrl) {
      const obj = `${dayKey}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.json`;
      const put = () => fetch(`${sbUrl}/storage/v1/object/gateway-meter/${obj}`, { method: "POST", headers: { ...sbHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({ model: chosen, purpose: purpose ?? null, ok, usage: data?.usage ?? null }), signal: AbortSignal.timeout(5000) });
      // SPEED: the meter write (1-2 storage round trips) used to be awaited BEFORE the response was returned.
      // It is bookkeeping only, so hand it to the runtime's background queue (same pattern logPaid already uses).
      // If waitUntil is unavailable we await it, exactly as before.
      const meterJob = (async () => {
        try {
          let pr = await put();
          if (!pr.ok) { // bucket missing on first use: create it, then retry once
            await fetch(`${sbUrl}/storage/v1/bucket`, { method: "POST", headers: { ...sbHeaders, "Content-Type": "application/json" },
              body: JSON.stringify({ id: "gateway-meter", name: "gateway-meter", public: false }), signal: AbortSignal.timeout(5000) });
            pr = await put();
          }
          meterDiag += ` put:${pr.status}`;
        } catch (e) { meterDiag += ` puterr:${String(e).slice(0, 60)}`; }
      })();
      const wu = (globalThis as any).EdgeRuntime?.waitUntil;
      if (typeof wu === "function") wu.call((globalThis as any).EdgeRuntime, meterJob); else await meterJob;
      // Ledger the exact billed cost (skip if the fallback chain served a free model instead).
      if (data?.model && (!isFree(String(data.model)) || viaOpenRouter)) logPaid(data?.usage?.cost ?? null, chosen, ok, data);
    }
    // FAILOVER (v69): a pinned model is a preference, not a reason to fail. Order: free Qwen (fast to refuse when its
    // daily quota is gone), then the cheap paid general model (never at or past a spend cap), then free Flint last
    // because it is slow and often returns nothing.
    if (!ok && !custom) {
      const tryModel = async (m: string) => {
        if (m === chosen) return false;
        try { const r2 = await callOne(m, capFor(m)); if (!r2.ok) return false; data = r2.d; return true; } catch (_e) { return false; }
      };
      const overCap = async () => budgetExceeded || (MONTHLY_SPEND_CAP > 0 && !!sbUrl && (await monthSpendCached(sbUrl, sbHeaders) ?? 0) >= MONTHLY_SPEND_CAP);
      // The default writer backs up to the previous default first: same quality tier, billed and ledgered.
      if (chosen === "deepseek/deepseek-v4.1-flash-1214" && !(await overCap()) && await tryModel("z-ai/glm-5.3")) {
        data.x_lane_cap_fallback = { from: chosen, to: "z-ai/glm-5.3", purpose: purpose ?? null }; ok = true;
        logPaid(data?.usage?.cost ?? null, "z-ai/glm-5.3", true, data);
      }
      else if (await tryModel(DEFAULTS.summary)) { data.x_fallback_from = chosen; ok = true; }
      else if (chosen !== DEFAULTS.general && !(await overCap()) && await tryModel(DEFAULTS.general)) {
        data.x_lane_cap_fallback = { from: chosen, to: DEFAULTS.general, purpose: purpose ?? null }; ok = true;
        logPaid(data?.usage?.cost ?? null, DEFAULTS.general, true, data);
      }
      else if (await tryModel(DEFAULTS.flint)) { data.x_fallback_from = chosen; ok = true; }
    }
    if (Array.isArray(tools) && tools.length && data && typeof data === "object" && !data.error) data.x_tools_passthrough = true;
    if (paid && data && typeof data === "object") data.x_meter = { paid_today: paidToday, cap: DAILY_CAP, month_spend_usd: monthSpend, monthly_cap_usd: MONTHLY_SPEND_CAP, diag: meterDiag };
    if (budgetExceeded && data && typeof data === "object") data.x_budget_exceeded = { cap: DAILY_CAP, paid_calls_today: paidToday };
    // upstream error bodies are never echoed verbatim (they can carry provider text
    // like "error sending request") — fail loud with a generic message and 502
    if (data && typeof data === "object" && data.error) {
      return new Response(JSON.stringify({ error: "upstream model error", retryable: true }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify(data), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});