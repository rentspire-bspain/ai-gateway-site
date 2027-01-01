#!/usr/bin/env -S deno run -A
// Router failover + spend-cap behaviour, run against the shipped supabase/functions/call-model/index.ts with fetch mocked.
// Run: deno run -A qa/call-model-failover.test.mjs
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import assert from "node:assert"; import { execFileSync } from "node:child_process";
const root = new URL("../supabase/functions/", import.meta.url).pathname;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "router-"));
fs.mkdirSync(path.join(dir, "_shared")); fs.mkdirSync(path.join(dir, "call-model"));
for (const f of ["cors.js", "call-model-policy.js"]) fs.copyFileSync(root + "_shared/" + f, path.join(dir, "_shared", f.replace(".js", ".mjs")));
let src = fs.readFileSync(root + "call-model/index.ts", "utf-8").replace(/_shared\/(cors|call-model-policy)\.js/g, "_shared/$1.mjs");
fs.writeFileSync(path.join(dir, "call-model", "index.ts"), src.replace(/\bDeno\./g, "__D."));
const env = { GATEWAY_TOKEN: "t".repeat(40), SUPABASE_URL: "https://sb.test", SUPABASE_SERVICE_ROLE_KEY: "k" };
let handler, urls = [], calls = [], down = new Set(), spend = 10, meterFails = false, throwOn = new Set();
globalThis.__D = { env: { get: (k) => env[k] }, serve: (h) => { handler = h; } };
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.includes("ops_month_spend")) return meterFails ? new Response("x", { status: 500 }) : new Response(String(spend));
  if (new URL(u).host === "sb.test") return new Response("[]");
  const b = JSON.parse(init.body); calls.push(b.model); urls.push(new URL(u).host);
  if (throwOn.has(b.model)) throw new Error("timeout");
  if (down.has(b.model)) return new Response(JSON.stringify({ error: { code: 429, message: "down" } }), { status: 429 });
  return new Response(JSON.stringify({ model: b.model, choices: [{ message: { content: "hi" } }], usage: { cost: 0.001 } }));
};
console.warn = () => {};
let n = 0;
const load = async (cap) => { if (cap === undefined) delete env.MONTHLY_SPEND_CAP; else env.MONTHLY_SPEND_CAP = String(cap); await import("file://" + path.join(dir, "call-model", "index.ts") + "?c=" + (n++)); };
const ask = async (body, extra = {}) => { calls = []; urls = []; const r = await handler(new Request("https://x", { method: "POST", headers: { authorization: "Bearer " + env.GATEWAY_TOKEN, ...extra }, body: JSON.stringify({ messages: [{ role: "user", content: "q" }], ...body }) })); return { status: r.status, j: await r.json(), calls }; };
const GLM = "z-ai/glm-5.3", QW = "qwen/qwen3.8-27b", FL = "recursive/flint-v1.1:free", DS = "deepseek/deepseek-v4.1-flash-1017";
let c = 0; const ok = (v, m) => { assert.ok(v, m); c++; };

await load(0); down = new Set(); let r = await ask({ model: GLM }); ok(r.status === 200 && r.calls.join() === GLM, "healthy pinned model is called once");
down = new Set([GLM]); r = await ask({ model: GLM }); ok(r.status === 200 && r.calls.join() === [GLM, QW].join() && r.j.x_fallback_from === GLM, "pinned model fails over to free Qwen");
down = new Set([GLM, QW]); r = await ask({ model: GLM }); ok(r.status === 200 && r.calls.join() === [GLM, QW, DS].join() && r.j.x_lane_cap_fallback, "then the cheap paid model");
down = new Set([GLM, QW, DS]); r = await ask({ model: GLM }); ok(r.status === 200 && r.calls.join() === [GLM, QW, DS, FL].join(), "free Flint is the last resort");
down = new Set([GLM, QW, FL, DS]); r = await ask({ model: GLM }); ok(r.status === 502 && r.j.error === "upstream model error" && !JSON.stringify(r.j).includes("down"), "all down -> generic 502");
down = new Set(); throwOn = new Set([GLM]); r = await ask({ model: GLM }); ok(r.status === 200 && r.j.x_fallback_from === GLM, "a timeout on the first model also fails over"); throwOn = new Set();
r = await ask({ model: "recursive/flint-v1.0:free" }); ok(r.calls.join() === FL, "retired Flint id is served by v1.1");
r = await ask({ purpose: "flint" }); ok(r.calls.join() === FL, "flint purpose uses v1.1");
r = await ask({ model: "evil/paid-model" }); ok(r.status === 400 && r.calls.length === 0, "unknown model still refused");

await load(1000); spend = 999; r = await ask({ model: GLM }); ok(r.calls.join() === GLM && !r.j.x_budget_exceeded, "under the cap the paid model is used");
await load(1000); spend = 1000; r = await ask({ model: GLM }); ok(r.calls.join() === QW && r.j.x_budget_exceeded, "at the cap the free model is used");
down = new Set([QW, FL]); r = await ask({ model: GLM }); ok(r.status === 502 && !r.calls.includes(DS) && !r.calls.includes(GLM), "at the cap, free lanes down -> no paid call at all");
await load(1000); down = new Set([QW, FL]); r = await ask({ purpose: "summary" }); ok(r.status === 502 && !r.calls.includes(DS), "a free request never spends once the cap is reached");
down = new Set(); await load(1000); meterFails = true; r = await ask({ model: GLM }); ok(r.calls.join() === GLM, "an unreadable meter does not downgrade traffic"); meterFails = false;
await load(); spend = 999; r = await ask({ model: GLM }); ok(r.calls.join() === GLM && r.j.x_meter.monthly_cap_usd === 1000, "the built-in cap is $1,000");
await load(); spend = 1000; r = await ask({ model: GLM }); ok(r.calls.join() === QW && r.j.x_budget_exceeded, "and it applies with no env setting");
// picker models (2027-01-01)
await load(0); down = new Set(); throwOn = new Set(); spend = 10;
r = await ask({ model: "qwen/qwen3-coder" }); ok(r.status === 200 && urls.join() === "openrouter.ai", "Qwen3 Coder is not sent to the free Groq lane");
r = await ask({ model: QW }); ok(urls.join() === "api.groq.com", "background Qwen3.8 stays on Groq");
r = await ask({ model: QW }, { "x-exact-model": "1" }); ok(r.status === 200 && urls.join() === "openrouter.ai" && r.j.x_meter, "a Qwen3.8 the user picked goes to OpenRouter and is metered");
down = new Set([QW]); r = await ask({ model: QW }, { "x-exact-model": "1" }); ok(r.status === 200 && r.calls.join() === [QW, DS].join(), "and still fails over if that is down"); down = new Set();
await load(1000); spend = 1000; r = await ask({ model: QW }, { "x-exact-model": "1" }); ok(urls.join() === "api.groq.com", "at the spend cap it returns to the free lane");
r = await ask({ model: "moonshotai/kimi-k2.6" }); ok(!r.calls.includes("moonshotai/kimi-k2.6"), "at the spend cap a paid pick is not called");
console.log(`call-model-failover: PASS (${c} assertions)`); process.exit(0);
