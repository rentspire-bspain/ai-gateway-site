// Every model the menu can send must be approved by the router, and shown under its own name.
// Run: node qa/picker-models.test.mjs
import fs from "node:fs"; import assert from "node:assert";
import { PAID_MODEL_ALLOWLIST, isFreeModel } from "../supabase/functions/_shared/call-model-policy.js";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf-8");
const gw = fs.readFileSync(new URL("../supabase/functions/gateway-chat/index.ts", import.meta.url), "utf-8");
const table = (src, name) => Object.fromEntries([...src.slice(src.indexOf(name), src.indexOf("};", src.indexOf(name))).matchAll(/["']?([\w-]+)["']?\s*:\s*"([^"]+\/[^"]+)"/g)].map((m) => [m[1], m[2]]));
const overrides = table(html, "const MODEL_OVERRIDES = {"), lanes = table(gw, "const FREE_LANE");
const select = html.slice(html.indexOf('id="modelSel"'), html.indexOf("</select>", html.indexOf('id="modelSel"')));
const options = [...select.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
const friendly = new Function("return " + html.slice(html.indexOf("const FRIENDLY_MODEL = ") + 23, html.indexOf('String(m).split("/").pop();', html.indexOf("const FRIENDLY_MODEL = "))) + '""')();
let n = 0; const ok = (v, msg) => { assert.ok(v, msg); n++; };
ok(options.length === 18, "menu parsed");
for (const v of options) {
  if (v === "general") continue;
  const sameModel = v === "venice"; // Venice and Dolphin are one model (Dolphin Mistral, Venice edition)
  const id = overrides[v] || lanes[v];
  ok(id, `menu choice "${v}" sends no model, so the default would silently answer`);
  ok(PAID_MODEL_ALLOWLIST.has(id) || isFreeModel(id), `menu choice "${v}" sends ${id}, which the router refuses`);
  const label = select.match(new RegExp(`<option value="${v}"[^>]*>([^<]+)<`))[1];
  const shown = friendly(id);
  ok(sameModel || shown && label.replace(/\./g, "").toLowerCase().includes(shown.split(/[ -]/)[0].replace(/\./g, "").toLowerCase()), `"${label}" is stamped "${shown}"`);
}
for (const [v, want] of Object.entries({ "llama4-scout": "Llama 4 Scout", "qwen-coder": "Qwen3 Coder", "kimi-flash": "Kimi K2.6", "glm-air": "GLM-5.3 Flash" })) ok(friendly(overrides[v]) === want, `${v} shows ${want}`);
// Settings -> Models lists the same models, under the same names, as the menu.
const pane = fs.readFileSync(new URL("../modules/settings-models.js", import.meta.url), "utf-8");
const listed = [...pane.matchAll(/\{ n: "([^"]+)"/g)].map((m) => m[1]).filter((x) => !x.startsWith("Auto"));
const labels = [...select.matchAll(/<option value="[^"]+"[^>]*>([^<]+)</g)].map((m) => m[1].split(" — ")[0].replace(" (free)", ""));
for (const name of listed) ok(labels.includes(name), `Settings lists "${name}", which is not in the menu`);
for (const label of labels) if (!label.startsWith("Auto")) ok(listed.includes(label), `menu choice "${label}" is missing from Settings`);
console.log(`picker-models: PASS (${n} assertions)`);
