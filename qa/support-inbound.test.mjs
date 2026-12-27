#!/usr/bin/env -S deno run -A
// support@ forwarder: the forwarded copy must be addressed to support@ (owner hidden), so replies go out as support@,
// and the copy that loops back to support@ must be dropped. Runs the shipped function with fetch mocked.
// Run: deno run -A qa/support-inbound.test.mjs [path/to/index.ts]
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import assert from "node:assert";
const file = Deno.args[0] || new URL("../supabase/functions/support-inbound/index.ts", import.meta.url).pathname;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "inbound-"));
fs.writeFileSync(path.join(dir, "index.ts"), fs.readFileSync(file, "utf-8").replace(/\bDeno\./g, "__D."));
const secretBytes = new TextEncoder().encode("test-secret"), secret = "whsec_" + btoa(String.fromCharCode(...secretBytes));
const env = { SUPABASE_URL: "https://sb.test", SUPABASE_SERVICE_ROLE_KEY: "svc", RESEND_INBOUND_SECRET: secret, SUPPORT_FORWARD_TO: "owner@example.org", RESEND_INBOUND_KEY: "r" };
let handler, sent = [], stored;
globalThis.__D = { env: { get: (k) => env[k] }, serve: (h) => { handler = h; } };
const json = (v, s = 200) => new Response(JSON.stringify(v), { status: s });
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url));
  if (u.host === "sb.test") return json([]);
  if (init.method === "POST") { sent.push(JSON.parse(init.body)); return json({ id: "1" }); }
  return json(stored);
};
await import("file://" + path.join(dir, "index.ts"));
const key = await crypto.subtle.importKey("raw", secretBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
const deliver = async (message) => {
  stored = message; sent = [];
  const body = JSON.stringify({ type: "email.received", data: { email_id: "00000000-0000-4000-8000-000000000000" } });
  const id = "msg_1", ts = String(Math.floor(Date.now() / 1000));
  const sig = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${ts}.${body}`)))));
  const r = await handler(new Request("https://x", { method: "POST", headers: { "svix-id": id, "svix-timestamp": ts, "svix-signature": "v1," + sig }, body }));
  return { status: r.status, text: await r.text() };
};
let n = 0; const ok = (v, m) => { assert.ok(v, m); n++; };
let r = await deliver({ to: ["support@boundview.com"], from: "Jo <jo@example.com>", headers: { from: "Jo <jo@example.com>" }, subject: "Help", text: "hi" });
ok(r.text === "forwarded" && sent.length === 1, "customer mail forwarded");
ok(sent[0].to.join() === "support@boundview.com", "visible recipient is support@");
ok(sent[0].bcc.join() === "owner@example.org", "owner receives a hidden copy");
ok(String(sent[0].reply_to) === "jo@example.com", "reply goes to the customer");
ok(!/owner@example\.org/.test(JSON.stringify({ ...sent[0], bcc: undefined })), "owner address appears nowhere else");
r = await deliver({ to: ["support@boundview.com"], from: sent[0].from, headers: { from: sent[0].from }, subject: "Help", text: "loop" });
ok(r.text === "loop guard" && sent.length === 0, "the self-delivered copy is dropped");
r = await deliver({ to: ["other@boundview.com"], from: "jo@example.com", headers: {}, subject: "x", text: "x" });
ok(r.text === "not for support" && sent.length === 0, "other addresses are not forwarded");
console.log(`support-inbound: ${n} checks PASS`);
