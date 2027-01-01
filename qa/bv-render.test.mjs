// BoundView pages are rewritten on the server; the rewrite must never turn an address into a brand name.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const render = createRequire(import.meta.url)("../api/bv-render.js");

const page = async (host) => {
  let html = "";
  await render({ method: "GET", headers: { host }, url: "/", query: {} },
    { setHeader() {}, writeHead() {}, end(b) { html = String(b || ""); } });
  return html;
};

test("BoundView shows its own tagline and sub-line; the other site is unchanged", async () => {
  const bv = await page("boundview.com"), other = await page("ai.spaincos.com");
  assert.ok(bv.includes("<title>BoundView — Answers in the open.</title>"));
  assert.ok(bv.includes('<h1 class="landing-title">Answers in the <em>open.</em></h1>'));
  assert.equal(bv.match(/<p class="landing-subtitle"[^>]*>[^<]*<\/p>/g).join(""), '<p class="landing-subtitle">Written by open-weight models. Sources you can check.</p>');
  assert.ok(!/see the whole picture/i.test(bv));
  assert.ok(!other.includes("Answers in the"));
});

test("BoundView home keeps working addresses and no other brand in its link preview", async () => {
  const html = await page("boundview.com");
  assert.ok(html.length > 1000);
  assert.deepEqual(html.match(/https?:\/\/BoundView[^"' )<]*/g), null);
  const head = html.match(/<(meta|link)\b[^>]*>/g).join("\n");
  assert.ok(head.includes('content="https://boundview.com/icons/boundview-og-image.png"'));
  assert.ok(!/spaincos/i.test(head));
  assert.ok(!/private ai/i.test(head));
});
