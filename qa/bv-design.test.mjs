// The boundview.com design is applied at render time. If index.html changes so that a hook is missing, fail here.
// Run: node qa/bv-design.test.mjs
import assert from "node:assert"; import fs from "node:fs"; import { createRequire } from "node:module";
const render = createRequire(import.meta.url)("../api/bv-render.js");
async function page(host) {
  let body = "";
  await render({ method: "GET", url: "/?ws=1", headers: { host } }, { writeHead() {}, end(b) { body = b || ""; } });
  return body;
}
const bv = await page("boundview.com"), ai = await page("ai.spaincos.com");
let n = 0; const ok = (v, msg) => { assert.ok(v, msg); n++; };
for (const s of ['class="bvx"', "/modules/bv-theme.css", "/modules/bv-theme.js", "/modules/bv-rail.js", 'class="sidebar collapsed"', 'class="bv-name"', "bv-mode-search",
  'class="bv-connect"', 'class="bv-try"', 'class="bv-show"', "mailto:support@boundview.com", 'id="bvHistory"', "Answers in the <em>open.</em>"]) ok(bv.includes(s), `boundview page is missing ${s}`);
ok(!bv.includes("PPLX-Sans-Beta-R6-VF.woff2\" crossorigin"), "boundview still preloads the old font");
ok(!/spaincos/i.test(bv.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<!--[\s\S]*?-->/g, "").match(/class="bv-[\s\S]{0,400}/g).join("")), "brand leak in the new sections");
for (const s of ["bvx", "bv-theme", "bv-connect"]) ok(!ai.includes(s), `ai.spaincos.com must be unchanged, found ${s}`);
for (const f of ["fonts/bricolage-grotesque-latin.woff2", "fonts/onest-latin.woff2", "icons/boundview-maskable-512.png", "modules/bv-theme.css"]) ok(fs.existsSync(new URL("../" + f, import.meta.url)), `missing ${f}`);
console.log(`bv-design: PASS (${n} assertions)`);
