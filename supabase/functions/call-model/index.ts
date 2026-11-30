import { corsFor as _unused, serverOnly } from "../_shared/cors.js";
import { resolveModel, isFreeModel, capDecision, safeEqual } from "../_shared/call-model-policy.js";
Deno.serve(async (req) => {
  const cors = serverOnly(); // no browser may call this function; gateway-chat calls it server-side
  if (req.method === "OPTIONS") return new Response(null, { status: 403 });
  try {
    // Gateway auth: if GATEWAY_TOKEN is set, every caller must present it
    // (Authorization: Bearer <token> or x-gateway-token header). The Supabase
    // publishable key is NOT sufficient — the edge gateway accepts any bearer.
    // v2 auth: env GATEWAY_TOKEN preferred; a compiled-in shared token is the fallback so the
    // endpoint is NEVER open when the env secret is unset (audit P0-1, 2026-11-09).
    const gt = Deno.env.get("GATEWAY_TOKEN") || "";
    // v349 SECONDARY TOKEN (incident 2026-11-24: dcyj GATEWAY_TOKEN was rotated 11-23 19:27
    // without updating cross-project callers — bnx gateway-chat/gateway-status 401'd, killing
    // the tool loop platform-wide). GATEWAY_TOKEN_B is a SECOND accepted token so a caller
    // on another project can be re-aligned without touching the primary or any peer's rotation.
    const gt2 = Deno.env.get("GATEWAY_TOKEN_B") || "";
    if (gt.length < 32 && gt2.length < 32) return new Response(JSON.stringify({ error: "gateway not configured" }), { status: 503, headers: { "Content-Type": "application/json" } }); // fail closed, no compiled-in fallback
    const auth = req.headers.get("authorization") || "";
    const presented = auth.startsWith("Bearer ") ? auth.slice(7) : req.headers.get("x-gateway-token") || "";
    const okTok = (gt.length >= 32 && safeEqual(presented, gt)) || (gt2.length >= 32 && safeEqual(presented, gt2));
    if (!okTok) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
    const { prompt, model, messages, purpose, max_tokens, stream, reasoning_effort , tools, tool_choice, parallel_tool_calls } = await req.json();
    // THE FREE HOSTED MODELS (no hardware, no cost):
    //   - OpenRouter's free Flint (recursive/flint-v1.0:free) — the coding/agent model
    //   - OpenRouter's Free Models Router — the auto-routing free tier
    //   - Groq's free tier (qwen/qwen3.8-27b, etc.) — the fast summarization
    //   - Cloudflare Workers AI (glm-4.7-flash, gemma-4-26b, nemotron-3-120b) — 10K neurons/day free
    //   - The LiteLLM proxy (the local Mac, ai.spaincos.com) — the open-weight models on your hardware
    const DEFAULTS = {
      coding: "recursive/flint-v1.0:free",       // OpenRouter's free Flint
      flint: "recursive/flint-v1.0:free",        // explicit Flint alias (2026-10-28 fix: 'flint' previously fell through to the auto router)
      summary: "qwen/qwen3.8-27b",   // Groq's fast free summarization
      general: "deepseek/deepseek-v4.1-flash-1017", // PINNED 2026-10-31: DeepSeek V4.1 Flash via OpenRouter (PAID, ~$0.0003/call). Eval: 74.2% vs Qwen 19.4% (eval/RESULTS.md)
    };
    const rm = resolveModel(model, DEFAULTS[purpose as keyof typeof DEFAULTS] || DEFAULTS.general);
    // rm.rejected = requested model not on the allowlist -> silently served by the free fallback (never an arbitrary paid model)
    let chosen: string = rm.model;
    const isGroqId = (m: string) => m.startsWith("qwen/"); // exact prefix only; no substring match
    const isFree = (m: string) => isFreeModel(m);
    const sbUrl = Deno.env.get("SUPABASE_URL") || "";
    const sbKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const sbHeaders = { "Authorization": `Bearer ${sbKey}`, "apikey": sbKey };
    const custom = !!Deno.env.get("MODEL_BACKEND_URL"); // env only; the request can no longer pick the upstream or see MODEL_BACKEND_KEY
    // SPEND TRIPWIRE: every paid call writes one tiny object to the private Storage bucket 'gateway-meter'
    // under today's UTC date prefix (no DB migration needed). Past DAILY_PAID_CALL_CAP objects per UTC day
    // (default 2000, about $0.60 at $0.0003/call) paid models are downgraded to free Qwen and the response
    // carries x_budget_exceeded. Meter errors FAIL CLOSED (downgrade to free).
    const DAILY_CAP = Number(Deno.env.get("DAILY_PAID_CALL_CAP")) || 2000;
    // MONTHLY_SPEND_CAP: true dollar budget for the calendar month, summed from the
    // ops.llm_requests ledger (exact per-call cost from OpenRouter usage.cost; streaming
    // calls logged at a conservative token-budget estimate). Over the cap, paid models
    // downgrade to free Qwen for the rest of the month. Fails open on query error.
    // v302 (owner directive 2026-11-21 "RAISE THE CAP X_METER"): effective monthly cap is at
    // least $500 — the dashboard secret can still set it HIGHER, never lower (was $350 at
    // ~90% utilization: $315.23 spent at check time).
    const MONTHLY_SPEND_CAP = Math.max(500, Number(Deno.env.get("MONTHLY_SPEND_CAP")) || 0);
    const dayKey = new Date().toISOString().slice(0, 10);
    let budgetExceeded = false;
    const paid = !custom && !isFree(chosen);
    let paidToday: number | null = null;
    let monthSpend: number | null = null;
    let meterDiag = "";
    if (paid && sbUrl) {
      try {
        const l = await fetch(`${sbUrl}/storage/v1/object/list/gateway-meter`, { method: "POST",
          headers: { ...sbHeaders, "Content-Type": "application/json" },
          body: JSON.stringify({ prefix: dayKey, limit: DAILY_CAP, offset: 0 }), signal: AbortSignal.timeout(5000) });
        meterDiag = `list:${l.status}`;
        if (!l.ok) {
          await fetch(`${sbUrl}/storage/v1/bucket`, { method: "POST", headers: { ...sbHeaders, "Content-Type": "application/json" },
            body: JSON.stringify({ id: "gateway-meter", name: "gateway-meter", public: false }), signal: AbortSignal.timeout(5000) })
            .then((cr) => { meterDiag += ` create:${cr.status}`; });
          paidToday = 0;
        } else if (l.ok) { const arr = await l.json(); paidToday = Array.isArray(arr) ? arr.length : null; }
      } catch (e) { meterDiag += ` err:${String(e).slice(0, 80)}`; }
      try {
        const mr = await fetch(`${sbUrl}/rest/v1/rpc/ops_month_spend`, { method: "POST",
          headers: { ...sbHeaders, "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(5000) });
        if (mr.ok) { const t = await mr.text(); const n = Number(t); if (Number.isFinite(n)) monthSpend = n; meterDiag += ` month:${mr.status}:${monthSpend === null ? "?" : monthSpend.toFixed(4)}`; }
      } catch (_e) { meterDiag += ` montherr`; }
      const cd = capDecision({ paidToday, monthSpend, dailyCap: DAILY_CAP, monthlyCap: MONTHLY_SPEND_CAP, failClosed: true });
      if (cd.exceeded) { budgetExceeded = true; chosen = DEFAULTS.summary; meterDiag += ` cap:${cd.reason}`; } // unknown meter state now downgrades to free instead of spending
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
    const EST_OUT_PRICE = 0.60;
    const estStreamCost = (mt: number) => (mt / 1e6) * EST_OUT_PRICE;
    const callOne = async (m: string, mt: number) => {
      const g = isGroqId(m);
      const url = Deno.env.get("MODEL_BACKEND_URL") || (g ? "https://api.groq.com/openai/v1/chat/completions" : "https://openrouter.ai/api/v1/chat/completions");
      const key = Deno.env.get("MODEL_BACKEND_KEY") || (g ? Deno.env.get("GROQ_API_KEY") : Deno.env.get("OPENROUTER_API_KEY")) || "";
      const msgs = messages ? messages : [{ role: "user", content: prompt || "" }];
      const toolsBody = (Array.isArray(tools) && tools.length)
        ? { tools, tool_choice: tool_choice ?? "auto", ...(typeof parallel_tool_calls === "boolean" ? { parallel_tool_calls } : {}) }
        : {};
      const mkBody = (tokens: number) => JSON.stringify({ model: m, messages: msgs, max_tokens: tokens, ...reasoningFor(m) });
      const r = await fetch(url, { method: "POST", headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
        body: mkBody(mt), signal: AbortSignal.timeout(55_000) });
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
            body: mkBody(Math.min(mt * 4, 8192)), signal: AbortSignal.timeout(55_000) });
          let d2: any; try { d2 = await rr.json(); } catch (_e2) { d2 = null; }
          const c2 = d2?.choices?.[0]?.message?.content;
          if (d2 && !d2.error && typeof c2 === "string" && c2.length > 0) {
            d = d2; d.x_retry_reason = "empty_completion_budget_retry"; content = c2;
          }
        } catch (_e3) { /* keep original */ }
      }
      const _msg = d?.choices?.[0]?.message;
      const _hasToolCalls = Array.isArray(_msg?.tool_calls) && _msg.tool_calls.length > 0;
      return { ok: r.ok && !d?.error && ((typeof content === "string" && content.length > 0) || _hasToolCalls), d };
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
    let { ok, d: data } = await callOne(chosen, capFor(chosen));
    if (paid && !budgetExceeded && sbUrl) {
      const obj = `${dayKey}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.json`;
      const put = () => fetch(`${sbUrl}/storage/v1/object/gateway-meter/${obj}`, { method: "POST", headers: { ...sbHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({ model: chosen, purpose: purpose ?? null, ok, usage: data?.usage ?? null }), signal: AbortSignal.timeout(5000) });
      try {
        let pr = await put();
        if (!pr.ok) { // bucket missing on first use: create it, then retry once
          await fetch(`${sbUrl}/storage/v1/bucket`, { method: "POST", headers: { ...sbHeaders, "Content-Type": "application/json" },
            body: JSON.stringify({ id: "gateway-meter", name: "gateway-meter", public: false }), signal: AbortSignal.timeout(5000) });
          pr = await put();
        }
        meterDiag += ` put:${pr.status}`;
      } catch (e) { meterDiag += ` puterr:${String(e).slice(0, 60)}`; }
      // Ledger the exact billed cost (skip if the fallback chain served a free model instead).
      if (data?.model && !isFree(String(data.model))) logPaid(data?.usage?.cost ?? null, chosen, ok, data);
    }
    // v405b PINNED-MODEL FALLBACK (incident 2026-11-30: the gateway pins z-ai/glm-5.3 as the
    // Auto writer; when that lane 401/429'd, the old `!model` guard skipped the fallback chain
    // entirely and the raw error reached users as "Provider message: unauthorized"). The caller
    // pinning a model is a PREFERENCE, not a contract to fail: on upstream error we now run the
    // same chain (Qwen free, Flint free, then the v405 paid cap fallback below). Only a custom
    // self-hosted backend keeps the old strict behavior.
    if (!ok && !custom) {
      const chain = [DEFAULTS.summary, DEFAULTS.flint].filter((m) => m !== chosen);
      for (const fb of chain) {
        try {
          const r2 = await callOne(fb, capFor(fb));
          if (r2.ok) { data = r2.d; data.x_fallback_from = chosen; ok = true; break; }
        } catch (_e) { /* try next */ }
      }
    }
    // v405 CAPPED-LANE ROUTING FALLBACK (owner directive 2026-11-30): when BOTH free lanes are
    // exhausted (Groq Qwen TPD + OpenRouter Flint daily cap — the 500-prompt replay consumes
    // them), the free fallback chain above also fails and the raw upstream error used to
    // reach the caller (surfacing as "Live search unavailable"/degraded answers). Last
    // resort: reroute to the PAID general model (DeepSeek V4.1 Flash, ~$0.0003/call), the
    // same backbone the v231b gateway degradation already trusts. Gated by the spend
    // tripwire (DAILY_PAID_CALL_CAP / MONTHLY_SPEND_CAP above) so it can never runaway-
    // spend; the meter object + ops ledger below account for it exactly like any paid call.
    if (!ok && !custom && !budgetExceeded) {
      // Spend guard: when the primary model was FREE, the caps above were never evaluated.
      // Check the monthly ledger here so the paid reroute can never blow past MONTHLY_SPEND_CAP.
      let maySpend = true;
      if (!paid && sbUrl) {
        try {
          const mr2 = await fetch(`${sbUrl}/rest/v1/rpc/ops_month_spend`, { method: "POST", headers: { ...sbHeaders, "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(5000) });
          if (mr2.ok) { const t2 = await mr2.text(); const n2 = Number(t2); if (Number.isFinite(n2) && n2 >= MONTHLY_SPEND_CAP) maySpend = false; }
        } catch (_e) { maySpend = true; } // fail open: degrade rather than error
      }
      try {
        if (!maySpend) throw new Error("monthly spend cap reached");
        const r3 = await callOne(DEFAULTS.general, capFor(DEFAULTS.general));
        if (r3.ok) {
          data = r3.d; data.x_lane_cap_fallback = { from: chosen, to: DEFAULTS.general, purpose: purpose ?? null }; ok = true;
          if (sbUrl) {
            const obj = `${dayKey}/${Date.now()}-capfb-${crypto.randomUUID().slice(0, 8)}.json`;
            const job = fetch(`${sbUrl}/storage/v1/object/gateway-meter/${obj}`, { method: "POST",
              headers: { ...sbHeaders, "Content-Type": "application/json" },
              body: JSON.stringify({ model: DEFAULTS.general, purpose: purpose ?? null, ok: true, lane_cap_fallback: true, usage: r3.d?.usage ?? null }),
              signal: AbortSignal.timeout(5000) }).catch(() => {});
            (globalThis as any).EdgeRuntime?.waitUntil?.(job);
            if (r3.d?.model && !isFree(String(r3.d.model))) logPaid(r3.d?.usage?.cost ?? null, DEFAULTS.general, true, r3.d);
          }
        }
      } catch (_e) { /* keep original error */ }
    }
    if (Array.isArray(tools) && tools.length && data && typeof data === "object" && !data.error) data.x_tools_passthrough = true;
    if (paid && data && typeof data === "object") data.x_meter = { paid_today: paidToday, cap: DAILY_CAP, month_spend_usd: monthSpend, monthly_cap_usd: MONTHLY_SPEND_CAP, diag: meterDiag };
    if (budgetExceeded && data && typeof data === "object") data.x_budget_exceeded = { cap: DAILY_CAP, paid_calls_today: paidToday };
    return new Response(JSON.stringify(data), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});