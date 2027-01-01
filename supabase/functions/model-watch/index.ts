// model-watch — once a day, keep the menu's "New open-weight models" current without anyone editing code.
// A model is shown only after it (1) passes the rules in _shared/open-models.js, (2) has downloadable weights
// on Hugging Face, and (3) answers a test question through the same router users go through.
// The default writer never changes here; promoting a default needs benchmark evidence (qa/BENCHMARK_GOSPEL.md).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { pickOpenModels } from "../_shared/open-models.js";
import { PAID_MODEL_ALLOWLIST, safeEqual } from "../_shared/call-model-policy.js";

const ROUTER = "https://dcyjmftriqayqaonitlx.supabase.co/functions/v1/call-model";
// Same convention as gateway-chat: the env secret wins; qa/deploy-model-watch.sh fills the fallback at deploy time.
const ROUTER_TOKEN: string = Deno.env.get("GATEWAY_TOKEN_B") || Deno.env.get("GATEWAY_TOKEN") || "";
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

// "ok", "wrong or empty answer" (the model's fault: wait a week) or anything else (ours or the host's: retry next run).
async function smokeTest(id: string, retry = true): Promise<string> {
  try {
    const r = await fetch(ROUTER, {
      method: "POST", headers: { "Content-Type": "application/json", "x-gateway-token": ROUTER_TOKEN },
      body: JSON.stringify({ model: id, purpose: "general", max_tokens: 2000, messages: [{ role: "user", content: "What is 17 + 25? Reply with the number only." }] }),
      signal: AbortSignal.timeout(60_000),
    });
    const d = await r.json().catch(() => null);
    // the router caches the model list for up to 30 seconds
    if (r.status === 400 && retry) { await new Promise((res) => setTimeout(res, 31_000)); return smokeTest(id, false); }
    if (!r.ok) return `router ${r.status}`;
    if (d?.x_fallback_from || d?.x_lane_cap_fallback || d?.x_budget_exceeded) return "answered by another model";
    return /\b42\b/.test(String(d?.choices?.[0]?.message?.content ?? "")) ? "ok" : "wrong or empty answer";
  } catch (e) { return `error ${String(e).slice(0, 80)}`; }
}

Deno.serve(async (req) => {
  if (req.method !== "POST" && req.method !== "GET") return json({ error: "method not allowed" }, 405);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  // GET is public: the ids and prices the router may serve (the same rows anyone can read on the menu).
  if (req.method === "GET") {
    const { data, error } = await db.from("open_models").select("id,out_price").in("status", ["testing", "active"]);
    return error ? json({ error: "unavailable" }, 503) : json(data ?? []);
  }
  const { data: key } = await db.from("gateway_config").select("value").eq("key", "cron_key").maybeSingle();
  if (!safeEqual(req.headers.get("x-cron-key") ?? "", String(key?.value ?? ""))) return json({ error: "unauthorized" }, 401);

  const res = await fetch("https://openrouter.ai/api/v1/models", { signal: AbortSignal.timeout(30_000) });
  const catalog = res.ok ? (await res.json())?.data : null;
  // A partial or failed catalog must not retire anything.
  if (!Array.isArray(catalog) || catalog.length < 100) return json({ ok: false, error: "catalog unavailable", status: res.status }, 502);

  const picks = pickOpenModels(catalog, PAID_MODEL_ALLOWLIST);
  const { data: existing, error } = await db.from("open_models").select("id,status,checked_at");
  if (error) return json({ ok: false, error: error.message }, 500);
  const had = new Map((existing ?? []).map((r: any) => [r.id, r]));
  const report: Record<string, string> = {};
  const trial: string[] = [];
  for (const p of picks) {
    const old: any = had.get(p.id);
    const row: Record<string, unknown> = { id: p.id, maker: p.maker, label: p.label, aa_index: p.aa_index, in_price: p.in_price, out_price: p.out_price, hf_id: p.hf_id };
    if (old?.status === "active") { await db.from("open_models").upsert(row); report[p.id] = "active"; continue; }
    if (old?.status === "rejected" && Date.now() - Date.parse(old.checked_at) < 7 * 86400000) { report[p.id] = "rejected (waiting a week)"; continue; }
    const hf = await fetch(`https://huggingface.co/api/models/${p.hf_id}`, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
    if (!hf?.ok) {
      await db.from("open_models").upsert({ ...row, status: "rejected", note: "weights not downloadable", checked_at: new Date().toISOString() });
      report[p.id] = "weights not downloadable"; continue;
    }
    const card = await hf.json().catch(() => ({}));
    await db.from("open_models").upsert({ ...row, license: card?.cardData?.license ?? null, status: "testing", checked_at: new Date().toISOString() });
    trial.push(p.id);
  }
  // All candidates are listed before the first test, so the router's next refresh sees every one of them.
  await Promise.all(trial.map(async (id) => {
    const result = await smokeTest(id);
    const wait = result === "ok" || result === "wrong or empty answer";
    await db.from("open_models").update({ status: result === "ok" ? "active" : "rejected", note: result, checked_at: new Date(wait ? Date.now() : 0).toISOString() }).eq("id", id);
    report[id] = result;
  }));
  const keep = new Set(picks.map((p) => p.id));
  for (const r of existing ?? []) {
    if (!keep.has((r as any).id) && (r as any).status !== "retired") {
      await db.from("open_models").update({ status: "retired", note: "left the catalog, expiring, or replaced", checked_at: new Date().toISOString() }).eq("id", (r as any).id);
      report[(r as any).id] = "retired";
    }
  }
  return json({ ok: true, picked: picks.length, report });
});
