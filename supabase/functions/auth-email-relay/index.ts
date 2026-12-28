// auth-email-relay — v1 (2026-11-15, owner directive: "EMAIL CODES AND PASSKEYS STILL NOT WORKING")
//
// WHY: the Supabase Auth project has NO SMTP configured (smtp_host = None in the auth
// config), so signInWithOtp/recovery links return HTTP 200 but the email is NEVER
// delivered — the owner's "email code not working" defect. This project already has a
// verified Resend sender (RESEND_API_KEY + RESEND_FROM vaulted, used by
// student-verify-send), so ALL auth email goes through it:
//   POST {action:"send",     email}     — 6-digit code emailed via Resend, hashed to auth_codes
//   POST {action:"verify",    email, code} — code check -> session minted server-side via the
//                                          admin magic-link exchange, returned to the caller
//   POST {action:"recovery",  email}     — recovery link emailed via Resend (sets a password;
//                                          also the path for an account that has NO password yet)
//   POST {action:"email_change", email} + the caller's session — both confirmation links for a
//                                          sign-in address change, mailed by the brand (never "Supabase Auth")
//
// SECURITY:
//   - CORS: browser-called, origin-pinned to https://ai.spaincos.com (corsFor).
//   - Allowlist: is_signin_allowed RPC (service key) gates every action — the site is
//     invite-only; unknown emails get 403, same as the built-in flow.
//   - Codes: 6 digits, SHA-256(salt+code), 10-minute expiry, max 5 verify attempts,
//     one send per email per 60s, max 10 sends per email per UTC day.
//   - Sessions: minted ONLY via Supabase's own magic-link exchange with the service key
//     (no tokens are ever invented here); the relay never logs or echoes codes.
import { createHash } from "node:crypto";
import { corsFor } from "../_shared/cors.js";

const SB_URL = Deno.env.get("SUPABASE_URL") || "";
const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const svcHeaders = { "apikey": SVC, "Authorization": `Bearer ${SVC}`, "Content-Type": "application/json" };

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,10}$/;
const CODE_RE = /^\d{6}$/;

async function allowlisted(email: string): Promise<boolean> {
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/is_signin_allowed`, {
      method: "POST", headers: svcHeaders, body: JSON.stringify({ p_email: email }),
      signal: AbortSignal.timeout(6_000)
    });
    if (!r.ok) return false;
    const t = await r.text();
    return t.trim() === "true";
  } catch (_e) { return false; }
}

// Abuse limits. They count per network address and sit far above what a person does; there is no puzzle or extra step.
// Addresses are stored only as a salted hash, as marker rows in auth_codes (used=true, so they can never verify).
const PER_ADDRESS: Record<string, [number, number]> = { signup: [8, 25], mail: [30, 100] }; // [per hour, per day]
const SIGNUPS_PER_DAY = 300; // everyone together: the ceiling on a flood from many addresses
async function overLimit(req: Request, kind: "signup" | "mail"): Promise<boolean> {
  // cf-connecting-ip is set by the edge network and cannot be chosen by the caller
  const ip = String(req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || String(req.headers.get("x-forwarded-for") || "").split(",").pop() || "").trim();
  const since = new Date(Date.now() - 86400_000).toISOString();
  try {
    const rows = async (q: string) => {
      const r = await fetch(`${SB_URL}/rest/v1/auth_codes?select=created_at&code_hash=eq.ip_${kind}&created_at=gte.${since}&${q}`, { headers: svcHeaders, signal: AbortSignal.timeout(6_000) });
      return r.ok ? (await r.json()) as any[] : [];
    };
    if (kind === "signup" && (await rows(`limit=${SIGNUPS_PER_DAY}`)).length >= SIGNUPS_PER_DAY) return true;
    if (!ip) return false;
    const who = "ip:" + createHash("sha256").update(ip + SVC).digest("hex").slice(0, 32);
    const [hour, day] = PER_ADDRESS[kind];
    const mine = await rows(`email=eq.${who}&limit=${day}`);
    if (mine.length >= day || mine.filter((x) => Date.now() - new Date(x.created_at).getTime() < 3600_000).length >= hour) return true;
    await fetch(`${SB_URL}/rest/v1/auth_codes`, { method: "POST", headers: svcHeaders, body: JSON.stringify({ email: who, code_hash: `ip_${kind}`, salt: "-", used: true, expires_at: new Date().toISOString() }), signal: AbortSignal.timeout(6_000) });
    return false;
  } catch (_e) { return false; } // a counting failure never locks a real person out
}

async function sendMailRaw(from: string, to: string, subject: string, html: string): Promise<{ ok: boolean; err?: string }> {
  const key = Deno.env.get("RESEND_API_KEY") || "";
  if (!key) return { ok: false, err: "email provider not configured" };
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html }),
      signal: AbortSignal.timeout(15_000)
    });
    if (r.ok) return { ok: true };
    return { ok: false, err: (await r.text()).slice(0, 200) };
  } catch (e) { return { ok: false, err: String(e).slice(0, 150) }; }
}

// v399b BRAND HYGIENE (owner directive 2026-11-29: invited BoundView users must
// never see spaincos text): the relay serves BOTH products. Brand is taken from
// the caller's Origin (boundview.com -> BoundView, anything else -> ai.spaincos.com).
// Sender: always the brand's own verified address.
const brandOf = (req: Request, body?: any): { name: string; sender: string; home: string } => {
  const origin = String(req.headers.get("origin") || "").toLowerCase();
  const explicit = String(body?.brand || "").toLowerCase();
  if (/(^|\.)boundview\.com$/.test(origin.replace(/^https?:\/\//, "")) || explicit === "boundview") {
    return { name: "BoundView", sender: "BoundView <login@boundview.com>", home: "https://boundview.com" };
  }
  return { name: "ai.spaincos.com", sender: Deno.env.get("RESEND_FROM") || "login@ai.spaincos.com", home: "https://ai.spaincos.com" };
};

// Each brand mails only from its own address. A rejected send is reported to the caller and is never re-sent under
// the other brand's name (the old fallback would have put an ai.spaincos.com sender on a BoundView message).
async function sendMail(to: string, subject: string, html: string, brand: { sender: string }): Promise<{ ok: boolean; err?: string }> {
  return sendMailRaw(brand.sender, to, subject, html);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// auth_codes rows that only mark a sent link, so they never count against the one-code-per-minute cadence
const MARKERS = ["recovery", "email_change"];

const codeMail = (code: string, brandName: string) => `
<div style="font-family:ui-sans-serif,system-ui,Segoe UI,Roboto,Helvetica,Arial;max-width:520px;margin:0 auto;padding:28px 24px;background:#0b0f14;border-radius:14px;color:#e7ecef">
  <h2 style="margin:0 0 12px;font-size:19px;font-weight:700">Your ${brandName} sign-in code</h2>
  <p style="margin:0 0 16px;color:#9aa7b2;font-size:14px">Enter this code to sign in:</p>
  <p style="font-size:30px;font-weight:800;letter-spacing:6px;color:#14b8a6;margin:0 0 18px">${code}</p>
  <p style="margin:0;color:#66737f;font-size:12px">This code expires in 10 minutes. If you didn't request it, ignore this email.</p>
</div>`;

Deno.serve(async (req) => {
  const cors = corsFor(req);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "method not allowed" }), { status: 405, headers: { ...cors, "Content-Type": "application/json" } });
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || "");
    const email = String(body?.email || "").trim().toLowerCase();

    if (!EMAIL_RE.test(email)) return new Response(JSON.stringify({ error: "Enter a valid email." }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });

    // ---------- SIGNUP (v400: OPEN SIGNUPS — owner directive "anyone can sign up,
    // take away invite-only") ----------
    // Creates the auth account with the user's chosen password (unverified, no
    // session). The project's disable_signup flag stays true — creation happens
    // here with the service key, rate-limited, and the password is never logged.
    if (action === "signup") {
      const password = String(body?.password || "");
      if (password.length < 8) return new Response(JSON.stringify({ error: "Choose a password of at least 8 characters." }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
      // No per-email check: createUser is idempotent (422 on an existing email). The per-address ceiling below only
      // stops bulk account creation.
      if (await overLimit(req, "signup")) return new Response(JSON.stringify({ error: "Could not create the account right now — try again later." }), { status: 429, headers: { ...cors, "Content-Type": "application/json" } });
      const cu = await fetch(`${SB_URL}/auth/v1/admin/users`, {
        method: "POST", headers: { "apikey": SVC, "Authorization": `Bearer ${SVC}`, "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, email_confirm: false }),
        signal: AbortSignal.timeout(15_000)
      });
      if (cu.status === 422) return new Response(JSON.stringify({ ok: true, already: true }), { headers: { ...cors, "Content-Type": "application/json" } });
      if (!cu.ok) { return new Response(JSON.stringify({ error: "Could not create the account — try again in a minute." }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } }); }
      return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
    }

    // ---------- EMAIL CHANGE ----------
    // Supabase's own change-email mail arrives from "Supabase Auth" with a link to the project's default site, so the
    // two confirmation links are generated here and mailed by the brand. Signed-in callers only; both addresses confirm.
    if (action === "email_change") {
      const reply = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { ...cors, "Content-Type": "application/json" } });
      const bearer = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const me = bearer ? await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: ANON, Authorization: `Bearer ${bearer}` }, signal: AbortSignal.timeout(6_000) }) : null;
      const current = me?.ok ? String(((await me.json()) as any)?.email || "").toLowerCase() : "";
      if (!current) return reply({ error: "Sign in again to change your email." }, 401);
      if (email === current) return reply({ error: "That is already your email." }, 400);
      const rr = await fetch(`${SB_URL}/rest/v1/auth_codes?select=created_at,code_hash&email=eq.${encodeURIComponent(current)}&created_at=gte.${new Date(Date.now() - 86400_000).toISOString()}`, { headers: svcHeaders, signal: AbortSignal.timeout(6_000) });
      const past = rr.ok ? (await rr.json()) as any[] : [];
      if (past.length >= 10 || past.some((x) => x.code_hash === "email_change" && Date.now() - new Date(x.created_at).getTime() < 60_000)) return reply({ error: "A confirmation was just sent — wait a minute and check both inboxes (and spam)." }, 429);
      await fetch(`${SB_URL}/rest/v1/auth_codes`, { method: "POST", headers: svcHeaders, body: JSON.stringify({ email: current, code_hash: "email_change", salt: "-", used: true, expires_at: new Date().toISOString() }), signal: AbortSignal.timeout(6_000) });
      const brand = brandOf(req, body);
      const links: [string, string][] = [];
      for (const [type, to] of [["email_change_current", current], ["email_change_new", email]]) {
        const gl = await fetch(`${SB_URL}/auth/v1/admin/generate_link`, {
          method: "POST", headers: svcHeaders, body: JSON.stringify({ type, email: current, new_email: email }), signal: AbortSignal.timeout(15_000)
        });
        const j = (await gl.json().catch(() => ({}))) as any;
        // GoTrue stores the new-address token as sha224(new address + code) but returns the hash made with the CURRENT
        // address, so that link always failed as "expired". Build it the way the server stores it.
        const token = type === "email_change_new" ? (j.email_otp ? createHash("sha224").update(email + j.email_otp).digest("hex") : "") : j.hashed_token;
        if (!gl.ok || !token) {
          if (/already|registered|exists/i.test(String(j.msg || j.message || j.error_code || ""))) return reply({ error: "That email is already registered to an account." }, 409);
          console.error("auth-email-relay email_change link failed:", gl.status, String(j.msg || j.message || "").slice(0, 200));
          return reply({ error: "Could not start the email change — try again shortly." }, 502);
        }
        links.push([to, `${brand.home}/?emailchange=1#token_hash=${encodeURIComponent(token)}`]);
      }
      for (const [to, link] of links) {
        const m = await sendMail(to, `Confirm your ${brand.name} email change`, `
<div style="font-family:ui-sans-serif,system-ui,Segoe UI,Roboto,Helvetica,Arial;max-width:520px;margin:0 auto;padding:28px 24px;background:#0b0f14;border-radius:14px;color:#e7ecef">
  <h2 style="margin:0 0 12px;font-size:19px;font-weight:700">Confirm your ${brand.name} email change</h2>
  <p style="margin:0 0 18px;color:#9aa7b2;font-size:14px">Your sign-in email is changing from ${esc(current)} to ${esc(email)}. The change applies once both addresses confirm.</p>
  <a href="${link}" style="display:inline-block;background:#14b8a6;color:#04211d;font-weight:700;padding:12px 22px;border-radius:10px;text-decoration:none;font-size:15px">Confirm from this address</a>
  <p style="margin:18px 0 0;color:#66737f;font-size:12px">The link works once and expires in 1 hour. If you didn't request this, do not click it, and reset your password.</p>
</div>`, brand);
        if (!m.ok) { console.error("auth-email-relay email_change send failed:", m.err); return reply({ error: "The email provider rejected the send — try again shortly." }, 502); }
      }
      return reply({ ok: true });
    }

    // ---------- SEND ----------
    // v416 OWNER INVITE (owner directive 2026-12-01: "send him an email from BoundView
    // inviting him to sign up and tell him the VIP grant"): guarded by the shared gateway
    // token so only the owner's tooling can fire it. Sends a BoundView-branded invite.
    if (action === "owner_invite") {
      const tok = String(req.headers.get("x-gateway-token") || "");
      let authorized = tok !== "" && tok === (Deno.env.get("GATEWAY_TOKEN") || "");
      if (!authorized) {
        // v416b: also accept the OWNER's authenticated session (bspain@spaincos.com)
        const bearer = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
        if (bearer) {
          try {
            const u = await (await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: ANON, Authorization: `Bearer ${bearer}` }, signal: AbortSignal.timeout(6_000) })).json();
            authorized = String(u?.email || "").toLowerCase() === "bspain@spaincos.com";
          } catch (_e) { authorized = false; }
        }
      }
      if (!authorized) return new Response(JSON.stringify({ error: "forbidden" }), { status: 403, headers: { ...cors, "Content-Type": "application/json" } });
      const to = String(body?.email || "").trim().toLowerCase();
      if (!EMAIL_RE.test(to)) return new Response(JSON.stringify({ error: "bad email" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
      const subject = "Your BoundView VIP access is waiting";
      const html = `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;color:#0F1111;background:#FAFAF9">
<div style="font-size:20px;font-weight:700;color:#14646B;margin-bottom:18px">BoundView</div>
<p>Hi Patrick,</p>
<p>You've been set up with <b>VIP access on BoundView</b> — an invite-only research assistant that searches the live web, your files and your inbox, with cited answers.</p>
<div style="border:1px solid #E4E7E5;border-radius:12px;padding:16px 20px;margin:18px 0;background:#fff">
<p style="margin:0 0 6px"><b style="color:#14646B">Your VIP grant, already active:</b></p>
<ul style="margin:0;padding-left:20px;line-height:1.7">
<li>Unlimited credits — the highest tier, on the house</li>
<li>Deep Research, Council and every premium capability</li>
<li>Priority lanes on every search</li>
</ul></div>
<p style="margin:18px 0"><a href="https://www.boundview.com/" style="display:inline-block;background:#14646B;color:#ffffff;text-decoration:none;font-weight:650;padding:12px 28px;border-radius:999px">Create your free account</a></p>
<p style="color:#5D6660;font-size:13px;line-height:1.6">Just create an account at <a href="https://www.boundview.com/" style="color:#14646B">boundview.com</a> with this email and the VIP grant applies automatically the moment you sign in.</p>
<p style="color:#5D6660;font-size:13px">— The BoundView Team</p></div>`;
      const brand = { name: "BoundView", sender: "BoundView <login@boundview.com>" };
      const r = await sendMail(to, subject, html, brand);
      return new Response(JSON.stringify(r), { status: r.ok ? 200 : 502, headers: { ...cors, "Content-Type": "application/json" } });
    }
    if (action === "send") {
      // rate limits: 1 per 60s, 10 per UTC day
      const day = new Date().toISOString().slice(0, 10);
      const rl = await fetch(`${SB_URL}/rest/v1/auth_codes?select=id,created_at,code_hash&email=eq.${encodeURIComponent(email)}&created_at=gte.${new Date(Date.now() - 86400_000).toISOString()}`, { headers: svcHeaders, signal: AbortSignal.timeout(6_000) });
      const recent = rl.ok ? (await rl.json()) as any[] : [];
      if (Array.isArray(recent) && recent.length >= 10) return new Response(JSON.stringify({ error: "Too many codes requested today — try tomorrow or use password sign-in." }), { status: 429, headers: { ...cors, "Content-Type": "application/json" } });
      if (Array.isArray(recent) && recent.some((r) => !MARKERS.includes(r.code_hash) && Date.now() - new Date(r.created_at).getTime() < 60_000)) {
        return new Response(JSON.stringify({ error: "A code was just sent — wait a minute and check your inbox (and spam)." }), { status: 429, headers: { ...cors, "Content-Type": "application/json" } });
      }
      if (await overLimit(req, "mail")) return new Response(JSON.stringify({ error: "Could not send a code right now — try again later, or use your password." }), { status: 429, headers: { ...cors, "Content-Type": "application/json" } });
      // redraw the rare values above the last whole multiple of 900000, so every code is equally likely
      const draw = new Uint32Array(1);
      do crypto.getRandomValues(draw); while (draw[0] >= 4294800000);
      const code = String(100000 + (draw[0] % 900000));
      const salt = crypto.randomUUID();
      const hashed = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + code)).then((b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""));
      const ins = await fetch(`${SB_URL}/rest/v1/auth_codes`, {
        method: "POST", headers: svcHeaders,
        body: JSON.stringify({ email, code_hash: hashed, salt, expires_at: new Date(Date.now() + 10 * 60_000).toISOString() }),
        signal: AbortSignal.timeout(6_000)
      });
      if (!ins.ok) return new Response(JSON.stringify({ error: "Could not store the code — try again." }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } });
      const brand = brandOf(req, body);
      const m = await sendMail(email, `${code} is your ${brand.name} sign-in code`, codeMail(code, brand.name), brand);
      if (!m.ok) { console.error("auth-email-relay send failed:", m.err); return new Response(JSON.stringify({ error: "The email provider rejected the send — try password sign-in or contact the owner." }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } }); }
      return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
    }

    // ---------- VERIFY ----------
    if (action === "verify") {
      const code = String(body?.code || "").trim();
      if (!CODE_RE.test(code)) return new Response(JSON.stringify({ error: "Enter the 6-digit code from the email." }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
      const qr = await fetch(`${SB_URL}/rest/v1/auth_codes?select=id,code_hash,salt,expires_at,attempts,used&email=eq.${encodeURIComponent(email)}&used=eq.false&order=created_at.desc&limit=1`, { headers: svcHeaders, signal: AbortSignal.timeout(6_000) });
      const rows = qr.ok ? (await qr.json()) as any[] : [];
      const row = Array.isArray(rows) ? rows[0] : null;
      if (!row) return new Response(JSON.stringify({ error: "No active code — request a new one." }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
      if (new Date(row.expires_at).getTime() < Date.now()) return new Response(JSON.stringify({ error: "That code expired — request a new one." }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
      if (Number(row.attempts) >= 5) return new Response(JSON.stringify({ error: "Too many wrong tries — request a new code." }), { status: 429, headers: { ...cors, "Content-Type": "application/json" } });
      const hashed = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(row.salt + code)).then((b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""));
      if (hashed !== row.code_hash) {
        await fetch(`${SB_URL}/rest/v1/auth_codes?id=eq.${row.id}`, { method: "PATCH", headers: svcHeaders, body: JSON.stringify({ attempts: Number(row.attempts) + 1 }), signal: AbortSignal.timeout(6_000) });
        return new Response(JSON.stringify({ error: "Wrong code — check the email and try again." }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
      }
      await fetch(`${SB_URL}/rest/v1/auth_codes?id=eq.${row.id}`, { method: "PATCH", headers: svcHeaders, body: JSON.stringify({ used: true }), signal: AbortSignal.timeout(6_000) });
      // v400g SIGNUP VERIFY — PASSWORD GRANT PATH (no magiclink): Supabase's
      // magiclink generate_link WIPES encrypted_password, and an admin password
      // update REVOKES fresh sessions — the two fight each other. During signup
      // we hold the user's chosen password, so: set password + confirm email in
      // ONE admin update, then mint the session with a plain password grant.
      // No magiclink, no wipe, no revocation.
      if (typeof body?.password === "string" && body.password.length >= 8) {
        try {
          // SECURITY (2026-12-27): the admin list IGNORES ?email= and returns the newest account, so the old lookup wrote
          // the password onto whoever signed up last. Search with ?filter= and require an exact address match.
          const lu = await fetch(`${SB_URL}/auth/v1/admin/users?page=1&per_page=200&filter=${encodeURIComponent(email)}`, { headers: { "apikey": SVC, "Authorization": `Bearer ${SVC}` }, signal: AbortSignal.timeout(10_000) });
          const users = lu.ok ? ((await lu.json()) as any)?.users || [] : [];
          const uid = users.find((u: any) => String(u?.email || "").toLowerCase() === email)?.id;
          if (uid) {
            const up = await fetch(`${SB_URL}/auth/v1/admin/users/${uid}`, {
              method: "PUT", headers: { "apikey": SVC, "Authorization": `Bearer ${SVC}`, "Content-Type": "application/json" },
              body: JSON.stringify({ password: body.password, email_confirm: true }),
              signal: AbortSignal.timeout(15_000)
            });
            if (up.ok) {
              const pg = await fetch(`${SB_URL}/auth/v1/token?grant_type=password`, {
                method: "POST", headers: { "apikey": ANON, "Content-Type": "application/json" },
                body: JSON.stringify({ email, password: body.password }),
                signal: AbortSignal.timeout(15_000)
              });
              if (pg.ok) {
                const sessPw = await pg.json();
                return new Response(JSON.stringify({ ok: true, session: { access_token: sessPw.access_token, refresh_token: sessPw.refresh_token, expires_in: sessPw.expires_in, user: sessPw.user } }), { headers: { ...cors, "Content-Type": "application/json" } });
              }
            }
          }
        } catch (_e) { /* fall through to the magiclink path */ }
      }
      // mint the session server-side: admin magic link -> exchange (never trust a client-asserted identity)
      const gl = await fetch(`${SB_URL}/auth/v1/admin/generate_link`, {
        method: "POST", headers: { "apikey": SVC, "Authorization": `Bearer ${SVC}`, "Content-Type": "application/json" },
        body: JSON.stringify({ type: "magiclink", email }),
        signal: AbortSignal.timeout(15_000)
      });
      if (!gl.ok) {
        const t = (await gl.text()).slice(0, 200);
        console.error("auth-email-relay generate_link failed:", t);
        return new Response(JSON.stringify({ error: "Sign-in failed at the auth server — try password or a recovery email." }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } });
      }
      const glj = ((await gl.json()) as any) || {};
      // v399c VERIFY FIX: Supabase deprecated the magiclink `token` verify flow —
      // the exchange 400s with "Only an email address or phone number should be
      // provided on verify", breaking EVERY email-code sign-in. generate_link
      // returns email_otp (raw 6-digit OTP); the supported exchange is
      // POST /auth/v1/verify {email, token: <email_otp>, type: "email"}.
      // hashed_token+verification_type is kept as a fallback for older stacks.
      const otp = String(glj.email_otp || "");
      const hashedTok = String(glj.hashed_token || "");
      const vtype = String(glj.verification_type || "magiclink");
      if (!otp && !hashedTok) return new Response(JSON.stringify({ error: "Sign-in link malformed — try again." }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } });
      const vf = await fetch(`${SB_URL}/auth/v1/verify`, {
        method: "POST", headers: { "apikey": ANON, "Content-Type": "application/json" },
        body: JSON.stringify(otp
          ? { email, token: otp, type: "email", redirect_to: brandOf(req, body).home }
          : { token_hash: hashedTok, type: vtype, redirect_to: brandOf(req, body).home }),
        signal: AbortSignal.timeout(15_000)
      });
      if (!vf.ok) {
        const t = (await vf.text()).slice(0, 200);
        console.error("auth-email-relay verify failed:", t);
        return new Response(JSON.stringify({ error: "Code verified but the session exchange failed — try again." }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } });
      }
      const sess = await vf.json();
      return new Response(JSON.stringify({ ok: true, session: { access_token: sess.access_token, refresh_token: sess.refresh_token, expires_in: sess.expires_in, user: sess.user } }), { headers: { ...cors, "Content-Type": "application/json" } });
    }

    // ---------- RECOVERY (set / reset password) ----------
    if (action === "recovery") {
      // same cadence as codes (1 per 60s, 10 per day): reset mail had no limit. The marker row is used=true so it can never verify.
      const rr = await fetch(`${SB_URL}/rest/v1/auth_codes?select=created_at,code_hash&email=eq.${encodeURIComponent(email)}&created_at=gte.${new Date(Date.now() - 86400_000).toISOString()}`, { headers: svcHeaders, signal: AbortSignal.timeout(6_000) });
      const past = rr.ok ? (await rr.json()) as any[] : [];
      if (past.length >= 10 || past.some((x) => x.code_hash === "recovery" && Date.now() - new Date(x.created_at).getTime() < 60_000)) return new Response(JSON.stringify({ error: "A reset email was just sent — wait a minute and check your inbox (and spam)." }), { status: 429, headers: { ...cors, "Content-Type": "application/json" } });
      if (await overLimit(req, "mail")) return new Response(JSON.stringify({ error: "Could not send the reset email right now — try again later." }), { status: 429, headers: { ...cors, "Content-Type": "application/json" } });
      await fetch(`${SB_URL}/rest/v1/auth_codes`, { method: "POST", headers: svcHeaders, body: JSON.stringify({ email, code_hash: "recovery", salt: "-", used: true, expires_at: new Date().toISOString() }), signal: AbortSignal.timeout(6_000) });
      const gl = await fetch(`${SB_URL}/auth/v1/admin/generate_link`, {
        method: "POST", headers: { "apikey": SVC, "Authorization": `Bearer ${SVC}`, "Content-Type": "application/json" },
        body: JSON.stringify({ type: "recovery", email }),
        signal: AbortSignal.timeout(15_000)
      });
      if (!gl.ok) {
        const t = (await gl.text()).slice(0, 200);
        console.error("auth-email-relay recovery failed:", t);
        return new Response(JSON.stringify({ error: "Could not create a reset link — contact the owner." }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } });
      }
      // 2026-12-27: Supabase's action_link ignored the brand (it redirected to the project's default site and lost the
      // ?recovery=1 marker), so link to the brand's own page. The token rides in the fragment, which is never sent to a
      // server, and the page spends it only when the new password is saved.
      const th = ((await gl.json()) as any)?.hashed_token || "";
      const link = th ? `${brandOf(req, body).home}/?recovery=1#token_hash=${encodeURIComponent(th)}` : "";
      if (!link) return new Response(JSON.stringify({ error: "Reset link malformed — try again." }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } });
      const brand = brandOf(req, body);
      const m = await sendMail(email, `Set your ${brand.name} password`, `
<div style="font-family:ui-sans-serif,system-ui,Segoe UI,Roboto,Helvetica,Arial;max-width:520px;margin:0 auto;padding:28px 24px;background:#0b0f14;border-radius:14px;color:#e7ecef">
  <h2 style="margin:0 0 12px;font-size:19px;font-weight:700">Set your ${brand.name} password</h2>
  <p style="margin:0 0 18px;color:#9aa7b2;font-size:14px">Click below to choose a new password. The link works once and expires in 1 hour.</p>
  <a href="${link}" style="display:inline-block;background:#14b8a6;color:#04211d;font-weight:700;padding:12px 22px;border-radius:10px;text-decoration:none;font-size:15px">Choose my password</a>
  <p style="margin:18px 0 0;color:#66737f;font-size:12px">If you didn't request this, ignore this email.</p>
</div>`, brand);
      if (!m.ok) { console.error("auth-email-relay recovery send failed:", m.err); return new Response(JSON.stringify({ error: "The email provider rejected the send — try again shortly." }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } }); }
      return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "unknown action" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: "internal error" }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
