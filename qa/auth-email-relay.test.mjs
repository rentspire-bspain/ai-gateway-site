#!/usr/bin/env -S deno run -A
// Email-code verify must act on exactly the caller's account. Runs the shipped auth-email-relay with fetch mocked
// to behave like the live services: the admin user list IGNORES ?email= (returns newest first) and honours ?filter=.
// Run: deno run -A qa/auth-email-relay.test.mjs [path/to/index.ts]
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import assert from "node:assert";
const file = Deno.args[0] || new URL("../supabase/functions/auth-email-relay/index.ts", import.meta.url).pathname;
const root = new URL("../supabase/functions/", import.meta.url).pathname;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "relay-"));
fs.mkdirSync(path.join(dir, "_shared")); fs.mkdirSync(path.join(dir, "f"));
for (const f of fs.readdirSync(root + "_shared")) fs.copyFileSync(root + "_shared/" + f, path.join(dir, "_shared", f));
fs.writeFileSync(path.join(dir, "f", "index.ts"), fs.readFileSync(file, "utf-8").replace(/\bDeno\./g, "__D."));
const env = { SUPABASE_URL: "https://sb.test", SUPABASE_SERVICE_ROLE_KEY: "svc", SUPABASE_ANON_KEY: "anon", RESEND_API_KEY: "r" };
let handler, codes = [], sent = [], updated = [];
globalThis.__D = { env: { get: (k) => env[k] }, serve: (h) => { handler = h; } };
const users = [{ id: "newest-victim", email: "victim@example.com" }, { id: "plus-user", email: "me+tag@example.com" }, { id: "attacker", email: "a@example.com" }, { id: "lookalike", email: "aa@example.com" }];
const json = (v, s = 200) => new Response(JSON.stringify(v), { status: s });
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url)), b = init.body ? JSON.parse(init.body) : null;
  if (u.host === "api.resend.com") { sent.push(b); return json({ id: "1" }); }
  if (u.pathname === "/rest/v1/auth_codes") {
    if (init.method === "POST") { codes.unshift({ id: codes.length + 1, attempts: 0, used: false, created_at: new Date().toISOString(), ...b }); return json([], 201); }
    if (init.method === "PATCH") { Object.assign(codes.find((c) => "eq." + c.id === u.searchParams.get("id")), b); return json([]); }
    const want = u.searchParams.get("email").replace(/^eq\./, ""); // URL decoding turns a raw + into a space, as PostgREST does
    return json(codes.filter((c) => c.email === want && (u.searchParams.get("used") !== "eq.false" || !c.used)));
  }
  if (u.pathname === "/auth/v1/admin/users") {
    const f = u.searchParams.get("filter"), per = Number(u.searchParams.get("per_page") || 50);
    return json({ users: users.filter((x) => !f || x.email.includes(f)).slice(0, per) });
  }
  if (u.pathname.startsWith("/auth/v1/admin/users/")) { updated.push(u.pathname.split("/").pop()); return json({}); }
  if (u.pathname === "/auth/v1/token") return json({ access_token: "t", refresh_token: "r", expires_in: 3600, user: { email: b.email } });
  if (u.pathname === "/auth/v1/admin/generate_link") return json({ hashed_token: "abc123", action_link: "https://sb.test/verify?redirect_to=https://ai.spaincos.com" });
  return json({});
};
await import("file://" + path.join(dir, "f", "index.ts"));
const call = async (body) => { const r = await handler(new Request("https://x", { method: "POST", headers: { "content-type": "application/json", origin: "https://boundview.com" }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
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
console.log(`auth-email-relay: PASS (${n} assertions)`); Deno.exit(0);
