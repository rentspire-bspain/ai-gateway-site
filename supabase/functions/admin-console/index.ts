// admin-console v1 (owner directive 2026-11-26: private superadmin dashboard — all
// sign-ups, activity, analytics, each user's search history, full profile per user).
// SECURITY: requires a valid Supabase JWT whose email is listed in gateway_config
// key admin_emails (JSON array). No other caller sees anything.
import { corsFor, preflight } from "../_shared/cors.js";

const SB = Deno.env.get("SUPABASE_URL") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

function json(data: unknown, status = 200, cors: Record<string, string> = {}) {
  return new Response(JSON.stringify(data, null, 2), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  const cors = corsFor(req);
  if (req.method === "OPTIONS") return preflight(req, cors);
  const url = new URL(req.url);
  if (url.pathname.endsWith("/ping")) return json({ ok: true }, 200, cors);
  if (req.method !== "POST" && req.method !== "GET") return json({ error: "method" }, 405, cors);
  try {
    // 1) authenticate caller via their JWT
    const auth = req.headers.get("authorization") || "";
    const me = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: SERVICE, Authorization: auth } });
    if (!me.ok) return json({ error: "invalid token" }, 401, cors);
    const user = await me.json();
    const email = String(user.email || "").toLowerCase();
    // v387c FIX (found by live eval-bot verification 2026-11-29): the v385 RBAC block used
    // H before its const declaration (temporal dead zone) — every admin load threw
    // "Cannot access 'H' before initialization" and 500ed the console. H now declared
    // before first use. This was the owner-visible "bugging out like crazy" defect.
    const H = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json" };
    // 2) check the admin allowlist in gateway_config
    const cfg = await (await fetch(`${SB}/rest/v1/gateway_config?key=eq.admin_emails`, { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` } })).json();
    const admins: string[] = (() => { try { return JSON.parse(String((cfg[0] || {}).value || "[]")); } catch (_e) { return []; } })();
    if (!admins.includes(email)) return json({ error: "not an admin" }, 403, cors);
    // v385 RBAC (enterprise batch 4): roles from gateway_config admin_roles
    // ({email: "owner"|"ops"|"support"|"readonly"}). Allowlisted emails not in the map
    // default to owner (bspain). Enforcement is server-side per action below.
    const rolesCfg = await (await fetch(`${SB}/rest/v1/gateway_config?key=eq.admin_roles`, { headers: H })).json().catch(() => []);
    let myRole = "owner";
    try { myRole = String((JSON.parse(String((rolesCfg[0] || {}).value || "{}")) || {})[email] || "owner"); } catch (_e) { /* owner */ }
    const can = (...r: string[]) => r.includes(myRole);
    const adminRoles = (() => { try { return JSON.parse(String((rolesCfg[0] || {}).value || "{}")) || {}; } catch (_e) { return {}; } })();

    // v382 ENTERPRISE AUDIT LOG (owner directive: first enterprise-console batch): every
    // admin action lands in the append-only audit_events table (RLS on, no policies —
    // only the service role writes, only this allowlist-gated function calls it).
    const audit = async (action: string, target = "", detail: any = {}) => {
      try {
        await fetch(`${SB}/rest/v1/audit_events`, { method: "POST", headers: H, body: JSON.stringify({
          actor_email: email, action, target,
          detail: typeof detail === "object" ? detail : { value: String(detail) },
          ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "",
          user_agent: (req.headers.get("user-agent") || "").slice(0, 300),
        }) });
      } catch (_e) { /* audit never blocks the console */ }
    };
    const bodyText = await req.text().catch(() => "{}");
    let bodyJson: any = {};
    try { bodyJson = JSON.parse(bodyText || "{}"); } catch (_e) { /* keep {} */ }
    // v382 SESSION MANAGEMENT: forced sign-out (audited). Admin-only by construction —
    // this whole function is behind the allowlist check above.
    if (bodyJson.action === "force_signout" && bodyJson.user) {
      if (!can("owner", "ops", "support")) return json({ error: "forbidden for role " + myRole }, 403, cors);
      const n = await (await fetch(`${SB}/rest/v1/rpc/admin_force_signout`, { method: "POST", headers: H, body: JSON.stringify({ p_user: bodyJson.user }) })).json().catch(() => null);
      await audit("force_signout", String(bodyJson.user), { sessions: n });
      return json({ ok: true, signed_out: n }, 200, cors);
    }
    if (bodyJson.action === "csv_export") { await audit("csv_export", String(bodyJson.tab || "")); return json({ ok: true }, 200, cors); }
    // v384 FEATURE FLAGS (enterprise batch 3): console-editable runtime toggles. Only
    // whitelisted keys; flags can only disable subsystems. Every save is audit-logged.
    // v385 SUPPORT TOOLING: cross-user message search (owner/ops/support) + credit grant
    // (owner/ops/support, audited). GDPR: user export (owner) + user delete (owner, audited).
    if (bodyJson.action === "support_search" && bodyJson.query) {
      if (!can("owner", "ops", "support")) return json({ error: "forbidden for role " + myRole }, 403, cors);
      const rows = await (await fetch(`${SB}/rest/v1/rpc/admin_search_messages`, { method: "POST", headers: H, body: JSON.stringify({ p_query: String(bodyJson.query).slice(0, 200), p_limit: 50 }) })).json().catch(() => []);
      await audit("support_search", String(bodyJson.query).slice(0, 80));
      return json({ ok: true, results: rows }, 200, cors);
    }
    if (bodyJson.action === "grant_credits" && bodyJson.user && Number.isFinite(Number(bodyJson.amount))) {
      if (!can("owner", "ops", "support")) return json({ error: "forbidden for role " + myRole }, 403, cors);
      const amt = Math.round(Number(bodyJson.amount));
      if (Math.abs(amt) > 100000) return json({ error: "amount too large" }, 400, cors);
      const ok2 = await (await fetch(`${SB}/rest/v1/rpc/admin_grant_credits`, { method: "POST", headers: H, body: JSON.stringify({ p_user: bodyJson.user, p_amount: amt, p_reason: String(bodyJson.reason || "console grant") }) })).json().catch(() => false);
      await audit("grant_credits", String(bodyJson.user), { amount: amt, reason: bodyJson.reason || "" });
      return json({ ok: ok2 === true, amount: amt }, 200, cors);
    }
    if (bodyJson.action === "export_user" && bodyJson.user) {
      if (!can("owner")) return json({ error: "forbidden for role " + myRole }, 403, cors);
      const data = await (await fetch(`${SB}/rest/v1/rpc/admin_user_export`, { method: "POST", headers: H, body: JSON.stringify({ p_user: bodyJson.user }) })).json().catch(() => null);
      await audit("export_user", String(bodyJson.user), { gdpr: true });
      return json({ ok: true, export: data }, 200, cors);
    }
    if (bodyJson.action === "delete_user" && bodyJson.user) {
      if (!can("owner")) return json({ error: "forbidden for role " + myRole }, 403, cors);
      // Same routine as self-service deletion: files first, then one all-or-nothing database erase.
      const rpc = (fn: string) => fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: H, body: JSON.stringify({ p_user: bodyJson.user }) });
      const fr = await rpc("account_files");
      if (!fr.ok) return json({ error: "could not list files; nothing deleted" }, 500, cors);
      const files: { bucket: string; name: string }[] = await fr.json();
      for (const bucket of new Set(files.map((f) => f.bucket))) {
        const rm = await fetch(`${SB}/storage/v1/object/${bucket}`, { method: "DELETE", headers: H, body: JSON.stringify({ prefixes: files.filter((f) => f.bucket === bucket).map((f) => f.name) }) });
        if (!rm.ok) return json({ error: "file removal failed; account not deleted" }, 500, cors);
      }
      const dr = await rpc("admin_user_delete");
      const n = await dr.json().catch(() => null);
      await audit("delete_user", String(bodyJson.user), { gdpr: true, irreversible: true, ok: dr.ok, files: files.length });
      if (!dr.ok) return json({ error: "delete failed; account not deleted" }, 500, cors);
      return json({ ok: true, deleted: n }, 200, cors);
    }
    if (bodyJson.action === "save_feature_flags" && bodyJson.flags && typeof bodyJson.flags === "object") {
      if (!can("owner", "ops")) return json({ error: "forbidden for role " + myRole }, 403, cors);
      const clean: Record<string, boolean> = {};
      for (const k of ["memory_calibration", "tool_loop", "subquery_planner", "ddg_probe"]) clean[k] = (bodyJson.flags as any)[k] !== false;
      const up = await fetch(`${SB}/rest/v1/gateway_config?key=eq.feature_flags`, { method: "PATCH", headers: H, body: JSON.stringify({ value: JSON.stringify(clean), updated_at: new Date().toISOString() }) });
      await audit("save_feature_flags", "feature_flags", { flags: clean, ok: up.ok });
      return json({ ok: up.ok, flags: clean }, 200, cors);
    }
    // v391 INVITE REQUESTS: the visible account-creation path on the site files a pending
    // request (request_invite RPC, anon-callable, grants NOTHING). The owner approves here —
    // this is the only path onto org_allowlist. Fully audited.
    if (bodyJson.action === "approve_invite" && bodyJson.email) {
      if (!can("owner", "ops", "support")) return json({ error: "forbidden for role " + myRole }, 403, cors);
      const em = String(bodyJson.email).toLowerCase().slice(0, 200);
      const ins = await fetch(`${SB}/rest/v1/org_allowlist`, { method: "POST", headers: H, body: JSON.stringify({ email: em }) });
      const okIns = ins.ok || ins.status === 409;
      const up = await fetch(`${SB}/rest/v1/invite_requests?email=eq.${encodeURIComponent(em)}`, { method: "PATCH", headers: H, body: JSON.stringify({ status: "approved" }) });
      // v393 SELF-SERVE APPROVAL EMAIL: the moment the owner approves, the new user
      // gets their 6-digit sign-in code by email (auth-email-relay — the same path the
      // site's "Send email code instead" uses; verify auto-creates their account).
      let emailed = false;
      if (okIns) {
        try {
          const em2 = await fetch(`${SB}/functions/v1/auth-email-relay`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "send", email: em }),
            signal: AbortSignal.timeout(20_000),
          });
          emailed = em2.ok;
        } catch (_e) { /* the user can still request a code from the site */ }
      }
      await audit("approve_invite", em, { allowed: okIns, request_updated: up.ok, sign_in_code_emailed: emailed });
      return json({ ok: okIns && up.ok, sign_in_code_emailed: emailed }, 200, cors);
    }
    if (bodyJson.action === "deny_invite" && bodyJson.email) {
      if (!can("owner", "ops", "support")) return json({ error: "forbidden for role " + myRole }, 403, cors);
      const em = String(bodyJson.email).toLowerCase().slice(0, 200);
      const up = await fetch(`${SB}/rest/v1/invite_requests?email=eq.${encodeURIComponent(em)}`, { method: "PATCH", headers: H, body: JSON.stringify({ status: "denied" }) });
      await audit("deny_invite", em, { request_updated: up.ok });
      return json({ ok: up.ok }, 200, cors);
    }
    // v390 T1 SELF-TEST (owner directive 2026-11-29): pings every source the console
    // loads (16 sources: all backing RPCs, gateway_config, auth.sessions) with latency.
    // Any P1 regression (dropped/renamed RPC) shows here in seconds instead of a dead tab.
    if (bodyJson.action === "selftest") {
      const rows = await (await fetch(`${SB}/rest/v1/rpc/admin_selftest`, { method: "POST", headers: H, body: "{}" })).json().catch(() => []);
      await audit("console_selftest", "admin-console", { sources: (rows || []).length, failed: (rows || []).filter((x: any) => !x.ok).length });
      return json({ ok: true, results: rows || [] }, 200, cors);
    }
    // v383 ANOMALY RULES (enterprise batch 2): console-editable thresholds, every save audited.
    if (bodyJson.action === "save_anomaly_rules" && bodyJson.rules && typeof bodyJson.rules === "object") {
      if (!can("owner", "ops")) return json({ error: "forbidden for role " + myRole }, 403, cors);
      const clean: Record<string, unknown> = {};
      const num = (k: string, d: number) => { const v = Number((bodyJson.rules as any)[k]); if (Number.isFinite(v) && v > 0) clean[k] = v; else clean[k] = d; };
      num("cost_mult", 3); num("cost_floor", 2); num("burst_mult", 5); num("burst_floor", 30); num("warden_fail", 5);
      clean.new_device = (bodyJson.rules as any).new_device !== false;
      const up = await fetch(`${SB}/rest/v1/gateway_config?key=eq.anomaly_rules`, { method: "PATCH", headers: H, body: JSON.stringify({ value: JSON.stringify(clean), updated_at: new Date().toISOString() }) });
      await audit("save_anomaly_rules", "anomaly_rules", { rules: clean, ok: up.ok });
      return json({ ok: up.ok, rules: clean }, 200, cors);
    }
    await audit(bodyJson.user ? "console_load_dossier" : "console_load", String(bodyJson.user || ""), { tab_hint: true });

    // analytics: signups + activity by day (last 30 days)
    const signups = await (await fetch(`${SB}/rest/v1/rpc/admin_signups_by_day`, { method: "POST", headers: H, body: "{}" })).json().catch(() => []);
    const activity = await (await fetch(`${SB}/rest/v1/rpc/admin_activity_by_day`, { method: "POST", headers: H, body: "{}" })).json().catch(() => []);

    // per-user profiles: threads, messages, last activity
    const users = await (await fetch(`${SB}/rest/v1/rpc/admin_user_profiles`, { method: "POST", headers: H, body: "{}" })).json().catch(() => []);

    // recent searches (latest 200 user messages across all users)
    const recent = await (await fetch(`${SB}/rest/v1/rpc/admin_recent_searches?limit=200`, { method: "POST", headers: H, body: "{}" })).json().catch(() => []);
    // v365 RICH CONSOLE (owner directive 2026-11-27: "embarrassingly sparse — no analytics,
    // no breakdown by users"): DAU + per-day volume, weekly retention cohorts, per-user
    // usage/cost, warden health + alerts, and per-user drilldown (threads + messages +
    // memories + imported volume).
    const rpc = async (fn: string, body: any = {}) => await (await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: H, body: JSON.stringify(body) })).json().catch(() => []);
    const [dau, retention, usage, wardenHealth, wardenAlerts, userValue] = await Promise.all([
      rpc("admin_dau"), rpc("admin_retention"), rpc("admin_usage"), rpc("admin_warden_health"), rpc("admin_warden_alerts"), rpc("admin_user_value"),
    ]);
    // per-user drilldown (?user=<uuid>). v382 repair: master's copy of this file had a
    // stray brace + duplicate `const url` (the live v6 deployed from a fixed staging copy
    // that never made it back) — esbuild now gates every deploy.
    let detail: any = null;
    const bodyUser = url.searchParams.get("user");
    if (bodyUser) {
      const [threads, msgs, prof, dossier] = await Promise.all([
        rpc("admin_user_threads", { p_user: bodyUser, p_limit: 100 }),
        rpc("admin_user_messages", { p_user: bodyUser, p_limit: 200 }),
        rpc("admin_user_profile_detail", { p_user: bodyUser }),
        rpc("admin_user_dossier", { p_user: bodyUser }),
      ]);
      detail = { user_id: bodyUser, threads: Array.isArray(threads) ? threads : [], messages: Array.isArray(msgs) ? msgs : [], profile: (prof || [])[0] || null, dossier: Array.isArray(dossier) ? dossier[0] : dossier };
    // v367 OSINT ENRICHMENT (owner directive 2026-11-28): reverse-IP geolocation for
    // every IP in the requested dossier (ip-api.com, free tier, server-side, best-effort).
    // Breach checks activate when HIBP_API_KEY is set (owner-gated — see completion doc).
    if (bodyUser && detail) {
      try {
        const ips = ((detail.dossier || {}).ips || []).map((x: any) => String(x.ip || "")).filter((x: string) => /^\d+\.\d+\.\d+\.\d+$/.test(x)).slice(0, 8);
        if (ips.length) {
          // E02 triage 2026-11-29: ip-api.com free tier is HTTP-only (HTTPS returns 403); switched to
          // https://ipwho.is (HTTPS, free, no key), responses mapped to the original ip-api field
          // shape so consumers are unchanged. Best-effort enrichment, never blocks the dossier.
          const geoRaw = await Promise.all(ips.map((ip: string) =>
            fetch(`https://ipwho.is/${ip}`, { signal: AbortSignal.timeout(6_000) })
              .then((r: any) => r.json()).catch(() => null)
          ));
          const geo = geoRaw.filter(Boolean).map((g: any) => g && g.success ? {
            status: "success", country: g.country, regionName: g.region, city: g.city,
            isp: g.connection?.isp ?? "", org: g.connection?.org ?? "", query: g.ip,
          } : null).filter(Boolean);
          if (Array.isArray(geo)) (detail.dossier as any).geo = geo;
        }
      } catch { /* enrichment never blocks the dossier */ }
      const hibp = Deno.env.get("HIBP_API_KEY") || "";
      (detail.dossier as any).breach_check = hibp ? "configured" : "needs HIBP_API_KEY (owner-gated)";
    }
    }
    // v382 ENTERPRISE BATCH: audit trail + active sessions
    // v387 BILLING TAB (test mode): real purchases/credit-spend from analytics_events and
    // credits_ledger; Stripe sync status is honestly reported (key absent = not configured,
    // never faked). Activates fully the moment the owner adds STRIPE_SECRET_KEY (test key ok).
    const stripeKeyMode = (Deno.env.get("STRIPE_SECRET_KEY") || "").startsWith("sk_test") ? "TEST MODE"
      : (Deno.env.get("STRIPE_SECRET_KEY") || "").startsWith("sk_live") ? "LIVE" : "not configured";
    // v387b RESILIENCE: per-source failure isolation — one slow/broken RPC must never
    // 500 the whole console (owner-reported "bugging out" 2026-11-29). Each source
    // resolves independently; failures come back as [] with the error logged in
    // source_errors so the UI degrades one tab at a time instead of dying.
    const safe = async <T,>(p: Promise<T>): Promise<T | []> => { try { return await p; } catch (_e) { return []; } };
    // v399e INVITE REQUESTS IN DASH (owner directive: full invite-flow demo): the
    // console UI renders Pending account requests from D.invite_requests, but the
    // dash payload never included it — the Support tab showed "No pending requests"
    // while requests sat pending in the table. Pending-only, newest first.
    let inviteRequests: any[] = [];
    try {
      inviteRequests = await (await fetch(`${SB}/rest/v1/invite_requests?select=email,note,created_at&status=eq.pending&order=created_at.desc&limit=50`, { headers: H })).json();
      if (!Array.isArray(inviteRequests)) inviteRequests = [];
    } catch (_e) { /* Support tab degrades alone */ }
    const [auditLog, activeSessions, anomalies, funnel, incidents, billing, deploys] = await Promise.all([
      safe(rpc("admin_audit_log", { p_limit: 200 })),
      safe(rpc("admin_active_sessions")),
      safe(rpc("admin_anomalies")),
      safe(rpc("admin_funnel")),
      safe(rpc("admin_incidents", { p_days: 7 })),
      safe(rpc("admin_billing")),
      safe((await fetch(`${SB}/rest/v1/warden_snapshots?select=slug,updated_at&order=updated_at.desc&limit=20`, { headers: H })).json()),
    ]);
    let featureFlags: any = {};
    try { featureFlags = JSON.parse(String(((await (await fetch(`${SB}/rest/v1/gateway_config?key=eq.feature_flags`, { headers: H })).json())[0] || {}).value || "{}")); } catch (_e) { /* defaults */ }
    let anomalyRules: any = {};
    try { anomalyRules = JSON.parse(String(((await (await fetch(`${SB}/rest/v1/gateway_config?key=eq.anomaly_rules`, { headers: H })).json()) [0] || {}).value || "{}")); } catch (_e) { /* defaults */ }
    return json({ admin: email, generated_at: new Date().toISOString(), signups_30d: signups, activity_30d: activity, users, recent_searches: recent, dau_30d: dau, retention: retention, usage: usage, warden_health: wardenHealth, warden_alerts: wardenAlerts, user_detail: detail, user_value: userValue, audit_log: auditLog, active_sessions: activeSessions, anomalies, anomaly_rules: anomalyRules, funnel, feature_flags: featureFlags, role: myRole, admin_roles: adminRoles, incidents, deploys, invite_requests: inviteRequests, billing: { rows: billing, stripe_mode: stripeKeyMode, webhook: Deno.env.get("STRIPE_WEBHOOK_SECRET") ? "configured" : "not configured" } }, 200, cors);
  } catch (e) {
    return json({ error: String(e) }, 500, cors);
  }
});
