// account-controls — self-service account management for boundview.com.
// POST { action } with the signed-in user's JWT.
//   { action: "delete_account", confirm: "DELETE" } — removes the user's files, then runs public.account_erase:
//     one transaction that erases their data and keeps usage and pay reports with identity removed.
//   { action: "stats" } — counts shown next to the delete button.
// Everything is keyed to the verified JWT; the caller cannot name another account.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, x-client-info, apikey",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  let b: any = {};
  try { b = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "Sign in required." }, 401);
  const SB = Deno.env.get("SUPABASE_URL") || "", SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!SB || !SVC) return json({ error: "Server not configured." }, 500);
  const H = { apikey: SVC, Authorization: `Bearer ${SVC}`, "Content-Type": "application/json" };
  const call = async (path: string, init: RequestInit) => {
    const r = await fetch(SB + path, { ...init, signal: AbortSignal.timeout(60_000) });
    const text = await r.text();
    if (!r.ok) throw new Error(`${path} ${r.status} ${text.slice(0, 200)}`);
    return text ? JSON.parse(text) : null;
  };
  const rpc = (fn: string, args: unknown) => call(`/rest/v1/rpc/${fn}`, { method: "POST", headers: H, body: JSON.stringify(args) });

  try {
    const who = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: SVC, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15_000) });
    const user = who.ok ? await who.json() : null;
    if (!user?.id) return json({ error: "Sign in required (session expired)." }, 401);

    if (b.action === "stats") {
      return json({ ok: true, uid: user.id, email: user.email || "", counts: await rpc("account_summary", { p_user: user.id }) });
    }
    if (b.action === "delete_account") {
      if (String(b.confirm ?? "") !== "DELETE") return json({ error: "Type DELETE to confirm." }, 400);
      // Files first: if this fails, nothing else has been touched and the person can try again.
      const files: { bucket: string; name: string }[] = await rpc("account_files", { p_user: user.id });
      for (const bucket of new Set(files.map((f) => f.bucket))) {
        const names = files.filter((f) => f.bucket === bucket).map((f) => f.name);
        for (let i = 0; i < names.length; i += 100) {
          await call(`/storage/v1/object/${bucket}`, { method: "DELETE", headers: H, body: JSON.stringify({ prefixes: names.slice(i, i + 100) }) });
        }
      }
      const result = await rpc("account_erase", { p_user: user.id });
      return json({ ok: true, email: user.email || "", files_removed: files.length, ...result });
    }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    console.warn("account-controls", String((e as Error)?.message ?? e).slice(0, 400));
    return json({ error: "Your account was not deleted. Try again, or email support@boundview.com." }, 500);
  }
});
