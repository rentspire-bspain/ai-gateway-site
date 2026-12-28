#!/usr/bin/env -S deno run -A
// Email-code verify must act on exactly the caller's account. Runs the shipped auth-email-relay with fetch mocked
// to behave like the live services: the admin user list IGNORES ?email= (returns newest first) and honours ?filter=.
// Run: deno run -A qa/auth-email-relay.test.mjs [path/to/index.ts]
import { createHash } from "node:crypto"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import assert from "node:assert";
const file = Deno.args[0] || new URL("../supabase/functions/auth-email-relay/index.ts", import.meta.url).pathname;
const root = new URL("../supabase/functions/", import.meta.url).pathname;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "relay-"));
fs.mkdirSync(path.join(dir, "_shared")); fs.mkdirSync(path.join(dir, "f"));
for (const f of fs.readdirSync(root + "_shared")) fs.copyFileSync(root + "_shared/" + f, path.join(dir, "_shared", f));
fs.writeFileSync(path.join(dir, "f", "index.ts"), fs.readFileSync(file, "utf-8").replace(/\bDeno\./g, "__D."));
const env = { SUPABASE_URL: "https://sb.test", SUPABASE_SERVICE_ROLE_KEY: "svc", SUPABASE_ANON_KEY: "anon", RESEND_API_KEY: "r" };
const sha224 = (s) => createHash("sha224").update(s).digest("hex"), stored = {};
let handler, codes = [], sent = [], updated = [], links = [], rejectSends = false;
globalThis.__D = { env: { get: (k) => env[k] }, serve: (h) => { handler = h; } };
const users = [{ id: "newest-victim", email: "victim@example.com" }, { id: "plus-user", email: "me+tag@example.com" }, { id: "attacker", email: "a@example.com" }, { id: "lookalike", email: "aa@example.com" }];
const json = (v, s = 200) => new Response(JSON.stringify(v), { status: s });
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url)), b = init.body ? JSON.parse(init.body) : null;
  if (u.host === "api.resend.com") { if (rejectSends) return json({ message: "domain not verified" }, 403); sent.push(b); return json({ id: "1" }); }
  if (u.pathname === "/auth/v1/user") return init.headers.Authorization === "Bearer good" ? json({ email: "a@example.com" }) : json({}, 401);
  if (u.pathname === "/rest/v1/auth_codes") {
    if (init.method === "POST") { codes.unshift({ id: codes.length + 1, attempts: 0, used: false, created_at: new Date().toISOString(), ...b }); return json([], 201); }
    if (init.method === "PATCH") { Object.assign(codes.find((c) => "eq." + c.id === u.searchParams.get("id")), b); return json([]); }
    const want = u.searchParams.get("email")?.replace(/^eq\./, ""); // URL decoding turns a raw + into a space, as PostgREST does
    const mark = u.searchParams.get("code_hash")?.replace(/^eq\./, "");
    return json(codes.filter((c) => (want === undefined || c.email === want) && (!mark || c.code_hash === mark) && (u.searchParams.get("used") !== "eq.false" || !c.used)));
  }
  if (u.pathname === "/auth/v1/admin/users") {
    const f = u.searchParams.get("filter"), per = Number(u.searchParams.get("per_page") || 50);
    return json({ users: users.filter((x) => !f || x.email.includes(f)).slice(0, per) });
  }
  if (u.pathname.startsWith("/auth/v1/admin/users/")) { updated.push(u.pathname.split("/").pop()); return json({}); }
  if (u.pathname === "/auth/v1/token") return json({ access_token: "t", refresh_token: "r", expires_in: 3600, user: { email: b.email } });
  if (u.pathname === "/auth/v1/admin/generate_link") links.push(b);
  if (u.pathname === "/auth/v1/admin/generate_link" && b.new_email === "taken@example.com") return json({ msg: "A user with this email address has already been registered" }, 422);
  if (u.pathname === "/auth/v1/admin/generate_link" && b.new_email) { // like the live server: stores one hash, returns another for the new address
    const otp = b.type === "email_change_new" ? "22222222" : "11111111";
    stored[b.type] = sha224((b.type === "email_change_new" ? b.new_email : b.email) + otp);
    return json({ email_otp: otp, hashed_token: sha224(b.email + otp) });
  }
  if (u.pathname === "/auth/v1/admin/generate_link") return json({ hashed_token: "abc123", action_link: "https://sb.test/verify?redirect_to=https://ai.spaincos.com" });
  return json({});
};
await import("file://" + path.join(dir, "f", "index.ts"));
const call = async (body, extra = {}) => { const r = await handler(new Request("https://x", { method: "POST", headers: { "content-type": "application/json", origin: "https://boundview.com", ...extra }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
const codeFor = () => sent.at(-1).subject.match(/^\d{6}/)[0];
let n = 0; const ok = (v, m) => { assert.ok(v, m); n++; };
for (const [email, id] of [["a@example.com", "attacker"], ["me+tag@example.com", "plus-user"]]) {
  ok((await call({ action: "send", email })).status === 200, "code sent to " + email);
  ok((await call({ action: "send", email })).status === 429, "second send inside a minute refused for " + email);
  ok((await call({ action: "verify", email, code: "000000" })).j.error.startsWith("Wrong code"), "wrong code is reported as wrong, not missing: " + email);
  updated = []; const r = await call({ action: "verify", email, code: codeFor(), password: "correct-horse-1" });
  ok(r.status === 200 && r.j.session, "right code signs in " + email);
  ok(updated.join() === id, `password written to ${id} only, got ${updated.join() || "nobody"}`);
}
sent = []; codes = [];
ok((await call({ action: "recovery", email: "a@example.com" })).status === 200 && sent.at(-1).html.includes("https://boundview.com/?recovery=1#token_hash=abc123") && !sent.at(-1).html.includes("spaincos"), "BoundView reset mail links to boundview.com only");
ok((await call({ action: "recovery", email: "a@example.com" })).status === 429 && sent.length === 1, "a second reset inside a minute is refused");
ok((await call({ action: "send", email: "a@example.com" })).status === 200, "a reset link does not block asking for a sign-in code");

// email change: both addresses get a BoundView message whose link stays on boundview.com
sent = []; codes = []; links = [];
const signedIn = { authorization: "Bearer good" };
ok((await call({ action: "email_change", email: "new@example.com" })).status === 401 && !sent.length, "email change needs a signed-in caller");
ok((await call({ action: "email_change", email: "a@example.com" }, signedIn)).status === 400, "same address refused");
const ch = await call({ action: "email_change", email: "new@example.com" }, signedIn);
ok(ch.status === 200 && sent.map((m) => m.to[0]).join() === "a@example.com,new@example.com", "both addresses are mailed");
ok(links.map((l) => l.type + ":" + l.email + ">" + l.new_email).join() === "email_change_current:a@example.com>new@example.com,email_change_new:a@example.com>new@example.com", "links are for the caller's own account");
ok(sent.every((m) => m.from === "BoundView <login@boundview.com>" && m.html.includes("https://boundview.com/?emailchange=1#token_hash=") && !/spaincos|supabase/i.test(JSON.stringify(m))), "BoundView sender and links only");
ok(["email_change_current", "email_change_new"].every((type, i) => sent[i].html.includes("token_hash=" + stored[type])), "each link carries the token the server stored for it");
ok((await call({ action: "email_change", email: "new@example.com" }, signedIn)).status === 429, "a second change inside a minute is refused");
codes = []; sent = [];
ok((await call({ action: "email_change", email: "taken@example.com" }, signedIn)).status === 409 && !sent.length, "a registered address is reported and nothing is sent");
codes = []; sent = []; rejectSends = true; env.RESEND_FROM = "login@ai.spaincos.com";
ok((await call({ action: "send", email: "a@example.com" })).status === 502 && !sent.length, "a rejected BoundView send is never re-sent from another brand");
// bulk sign-ups from one address are stopped; other people are not affected, and a forged forwarding header does not help
codes = [];
const from = (ip, extra = {}) => ({ "cf-connecting-ip": ip, ...extra });
for (let i = 0; i < 8; i++) ok((await call({ action: "signup", email: `n${i}@example.com`, password: "correct-horse-1" }, from("203.0.113.7"))).status === 200, "signup " + i + " from one address");
ok((await call({ action: "signup", email: "n8@example.com", password: "correct-horse-1" }, from("203.0.113.7", { "x-forwarded-for": "198.51.100.99" }))).status === 429, "ninth sign-up in an hour from one address is refused");
ok((await call({ action: "signup", email: "n9@example.com", password: "correct-horse-1" }, from("198.51.100.4"))).status === 200, "someone else can still sign up");
ok(!codes.some((c) => c.email.includes("203.0.113.7")), "network addresses are not stored in the clear");
console.log(`auth-email-relay: PASS (${n} assertions)`); Deno.exit(0);
