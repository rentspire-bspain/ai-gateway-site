// BoundView pages are rewritten on the server; the rewrite must never turn an address into a brand name.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const render = createRequire(import.meta.url)("../api/bv-render.js");

test("BoundView home keeps working addresses and no other brand in its link preview", async () => {
  let html = "";
  await render({ method: "GET", headers: { host: "boundview.com" }, url: "/", query: {} },
    { setHeader() {}, writeHead() {}, end(b) { html = String(b || ""); } });
  assert.ok(html.length > 1000);
  assert.deepEqual(html.match(/https?:\/\/BoundView[^"' )<]*/g), null);
  const head = html.match(/<(meta|link)\b[^>]*>/g).join("\n");
  assert.ok(head.includes('content="https://boundview.com/icons/social-card.png"'));
  assert.ok(!/spaincos/i.test(head));
  assert.ok(!/private ai/i.test(head));
});
