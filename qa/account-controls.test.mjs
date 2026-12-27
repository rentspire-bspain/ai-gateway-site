#!/usr/bin/env -S deno run -A
// account-controls: deletion acts only on the signed-in account, removes files before the database erase,
// and stops with nothing erased if file removal fails. Runs the shipped function with fetch mocked.
// Run: deno run -A qa/account-controls.test.mjs
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import assert from "node:assert";
const file = new URL("../supabase/functions/account-controls/index.ts", import.meta.url).pathname;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "acct-"));
fs.writeFileSync(path.join(dir, "index.ts"), fs.readFileSync(file, "utf-8").replace(/\bDeno\./g, "__D."));
let handler, log = [], failStorage = false;
globalThis.__D = { env: { get: (k) => ({ SUPABASE_URL: "https://sb.test", SUPABASE_SERVICE_ROLE_KEY: "svc" })[k] }, serve: (h) => { handler = h; } };
const json = (v, s = 200) => new Response(JSON.stringify(v), { status: s });
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url)), b = init.body ? JSON.parse(init.body) : null;
  if (u.pathname === "/auth/v1/user") return init.headers.Authorization === "Bearer good" ? json({ id: "me", email: "me@example.com" }) : json({}, 401);
  log.push([init.method, u.pathname, b]);
  if (u.pathname === "/rest/v1/rpc/account_files") return json([{ bucket: "gateway-assets", name: "artifacts/a.txt" }]);
  if (u.pathname.startsWith("/storage/")) return failStorage ? json({ message: "down" }, 500) : json([]);
  if (u.pathname === "/rest/v1/rpc/account_erase") return json({ erased: {}, kept_without_identity: {} });
  return json({});
};
await import("file://" + path.join(dir, "index.ts"));
const call = async (body, tok = "good") => { log = []; const r = await handler(new Request("https://x", { method: "POST", headers: tok ? { authorization: "Bearer " + tok } : {}, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
let n = 0; const ok = (v, m) => { assert.ok(v, m); n++; };
ok((await call({ action: "delete_account", confirm: "DELETE" }, "")).status === 401 && !log.length, "signed-out caller refused");
ok((await call({ action: "delete_account", confirm: "DELETE" }, "bad")).status === 401 && !log.length, "bad token refused");
ok((await call({ action: "delete_account" })).status === 400 && !log.length, "needs the typed confirmation");
let r = await call({ action: "delete_account", confirm: "DELETE", p_user: "someone-else" });
ok(r.status === 200 && r.j.files_removed === 1, "deletes");
ok(log.map((x) => x[1]).join() === "/rest/v1/rpc/account_files,/storage/v1/object/gateway-assets,/rest/v1/rpc/account_erase", "files first, then erase");
ok(log.filter((x) => x[1].includes("/rpc/")).every((x) => x[2].p_user === "me"), "only the signed-in account");
failStorage = true; r = await call({ action: "delete_account", confirm: "DELETE" });
ok(r.status === 500 && !log.some((x) => x[1].endsWith("account_erase")), "file failure erases nothing");
console.log(`account-controls: ${n} checks PASS`);
