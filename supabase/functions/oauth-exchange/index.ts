// oauth-exchange: server-side OAuth code -> token exchange (Slack / Dropbox / GitHub).
// Client sends {provider, code, code_verifier?, redirect_uri?}; client secrets and the
// resulting refresh/access tokens live ONLY server-side (table connector_tokens, service role).
// Response never contains tokens: {ok, provider, account?, expires_at?}.
import { corsFor, preflight } from "../_shared/cors.js";

const SB = Deno.env.get("SUPABASE_URL") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const PROVIDERS: Record<string, { url: string; id: string; secret: string; basic?: boolean }> = {
  slack: { url: "https://slack.com/api/oauth.v2.access", id: "SLACK_OAUTH_CLIENT_ID", secret: "SLACK_OAUTH_CLIENT_SECRET" },
  dropbox: { url: "https://api.dropboxapi.com/oauth2/token", id: "DROPBOX_OAUTH_CLIENT_ID", secret: "DROPBOX_OAUTH_CLIENT_SECRET" },
  github: { url: "https://github.com/login/oauth/access_token", id: "GITHUB_OAUTH_CLIENT_ID", secret: "GITHUB_OAUTH_CLIENT_SECRET" },
};

Deno.serve(async (req) => {
  const cors = corsFor(req);
  const J = { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" };
  const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: J });
  if (req.method === "OPTIONS") return preflight(req, cors);
  if (req.method !== "POST") return out({ error: "POST only" }, 405);

  const auth = req.headers.get("authorization") || "";
  const me = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: SERVICE, Authorization: auth } });
  if (!me.ok) return out({ error: "Not signed in" }, 401);
  const userId = (await me.json()).id;

  let b: any; try { b = await req.json(); } catch { return out({ error: "bad json" }, 400); }
  const provider = String(b.provider || "").toLowerCase();
  const P = PROVIDERS[provider];
  if (!P) return out({ error: "unsupported provider" }, 400);
  const code = String(b.code || ""), verifier = String(b.code_verifier || "");
  if (!code || code.length > 2048 || verifier.length > 256) return out({ error: "invalid code" }, 400);
  const clientId = Deno.env.get(P.id) || "", secret = Deno.env.get(P.secret) || "";
  if (!clientId || !secret) return out({ error: "provider_not_configured" }, 503);
  const redirect = String(b.redirect_uri || "");
  if (redirect && !/^https:\/\/(ai\.spaincos\.com|boundview\.com|www\.boundview\.com)\/api\/oauth-callback$/.test(redirect)) return out({ error: "bad redirect_uri" }, 400);

  const form = new URLSearchParams({ grant_type: "authorization_code", code, client_id: clientId, client_secret: secret });
  if (redirect) form.set("redirect_uri", redirect);
  if (verifier) form.set("code_verifier", verifier);
  let tok: any;
  try {
    const r = await fetch(P.url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: form, signal: AbortSignal.timeout(15_000) });
    tok = await r.json();
  } catch { return out({ error: "provider_unreachable" }, 502); }
  if (!tok || tok.error || tok.ok === false || !(tok.access_token || tok.authed_user?.access_token)) {
    return out({ error: "exchange_failed", detail: String(tok?.error || "no token").slice(0, 80) }, 400);
  }
  const access = tok.access_token || tok.authed_user?.access_token;
  const expiresAt = tok.expires_in ? new Date(Date.now() + Number(tok.expires_in) * 1000).toISOString() : null;
  const row = {
    user_id: userId, provider, access_token: access, refresh_token: tok.refresh_token || null,
    scope: tok.scope || null, expires_at: expiresAt, account: tok.team?.name || tok.account_id || null,
    status: "connected", updated_at: new Date().toISOString(),
  };
  const s = await fetch(`${SB}/rest/v1/connector_tokens?on_conflict=user_id,provider`, {
    method: "POST",
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify(row),
  });
  if (!s.ok) return out({ error: "store_failed" }, 500);
  return out({ ok: true, provider, account: row.account, expires_at: expiresAt });
});
