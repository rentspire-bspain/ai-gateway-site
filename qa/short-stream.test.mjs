// A one-line streamed answer must arrive once: no "empty answer" rescue in front of it.
// Runs the shipped command-leak filter and empty-stream guard from gateway-chat/index.ts. Run: node qa/short-stream.test.mjs
import fs from "node:fs"; import assert from "node:assert";
const src = fs.readFileSync(new URL("../supabase/functions/gateway-chat/index.ts", import.meta.url), "utf-8");
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, "found " + from); return src.slice(a, b); };
const js = (ts) => ts.replace(/: ReadableStream<Uint8Array>/g, "").replace(/: TransformStreamDefaultController<Uint8Array>/g, "").replace(/<Uint8Array, Uint8Array>/g, "")
  .replace(/: \(\) => Promise<string>/g, "").replace(/: Record<string, unknown>/g, "").replace(/: string\[\]/g, "").replace(/: string \| null/g, "").replace(/\b(text|line): string\b/g, "$1").replace(/: boolean\)/g, ")");
const { scrub, guard } = new Function(js(cut("function guardEmptyStream(", "// v84 MEMBER PROFILE")) + js(cut("const scrubCommandLeakSSE = ", "const guarded = guardEmptyStream(")) + "return { scrub: scrubCommandLeakSSE, guard: guardEmptyStream };")();
const enc = new TextEncoder();
const ev = (delta, finish = null) => `data: ${JSON.stringify({ choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
async function run(chunks) {
  const body = new ReadableStream({ start(c) { for (const x of chunks) c.enqueue(enc.encode(x)); c.close(); } });
  let rescued = 0;
  const out = await new Response(guard(scrub(body), async () => { rescued++; return "RESCUE"; })).text();
  const lines = out.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim());
  const text = lines.filter((l) => l !== "[DONE]").map((l) => JSON.parse(l).choices?.[0]?.delta?.content || "").join("");
  return { text, rescued, done: lines.filter((l) => l === "[DONE]").length, last: lines.at(-1) };
}
let n = 0; const ok = (v, m) => { assert.ok(v, m); n++; };
const one = [ev({ role: "assistant", content: "Paris is " }), ev({ content: "the capital." }, "stop"), "data: [DONE]\n\n"];
for (const [name, chunks] of [["separate chunks", one], ["one chunk", [one.join("")]]]) {
  const r = await run(chunks);
  ok(r.text === "Paris is the capital." && r.rescued === 0, `${name}: ${JSON.stringify(r)}`);
  ok(r.done === 1 && r.last === "[DONE]", `${name}: [DONE] comes once and last`);
}
let r = await run([ev({}, "stop"), "data: [DONE]\n\n"]);
ok(r.text === "RESCUE" && r.rescued === 1 && r.last === "[DONE]", "a truly empty stream is still rescued: " + JSON.stringify(r));
r = await run([ev({ content: "**Command: do it**\n" }), ev({ content: "Answer." }, "stop"), "data: [DONE]\n\n"]);
ok(r.text === "Answer." && r.rescued === 0, "command narration is still stripped: " + JSON.stringify(r));
console.log(`short-stream: PASS (${n} assertions)`);
