#!/usr/bin/env node
// v435 public-lookup guard tests (owner incident 2026-12-08: "who is aaron fuller" -> "no hits in your imported threads")
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import assert from "node:assert";
const src = fs.readFileSync(new URL("../supabase/functions/gateway-chat/public-lookup.js", import.meta.url), "utf-8");
const tmp = path.join(os.tmpdir(), "public-lookup-" + process.pid + ".mjs"); fs.writeFileSync(tmp, src);
const P = await import("file://" + tmp); let n = 0; const ok = () => n++;

for (const q of ["who is aaron fuller", "Who is Satya Nadella?", "who was Marie Curie", "what is a cap rate", "tell me about Starwood Capital", "who's the CEO of Microsoft"]) {
  assert.strictEqual(P.isPublicLookup(q), true, q); ok();
}
for (const q of ["what is 2+2", "what is 15% of 80", "what is the square root of 144", "who is on my calendar today", "what did we discuss about patents", "what is in my imported history", "who is my landlord", "what is in my documents",
  "compare 5 apartment REITs and write a memo", "what is the current 10-year Treasury yield? research live and build a table with sources for every year since 1990 and explain each move in detail please and thank you very much"]) {
  assert.strictEqual(P.isPublicLookup(q), false, q); ok();
}
// retrieval is forced for these (v436): definitional asks must never be answered from memory with zero sources
for (const q of ["what is HUD Section 8", "tell me about Dominium", "what is a 1031 exchange", "define escrow", "definition of amortization", "meaning of HAP contract"]) { assert.strictEqual(P.isPublicLookup(q), true, q); ok(); }
// "Section 8" is a statute, not a format marker (v437) — but the real IFEval instruction still is one
for (const q of ["what is HUD Section 8", "explain Section 42 tax credits and how they work", "how does Section 504 apply to landlords", "what changed in Section 8 voucher rules this year"]) { assert.strictEqual(P.sectionFormatCue(q), false, q); ok(); }
for (const q of ["Your response must have 3 sections. Mark the beginning of each section with Section X, such as: Section 1", "Write a casual summary of the U.S. maternity leave policy with two sections (Section 1 and Section 2) and at least 25 sentences", "Write a poem. Divide your answer into parts, each section labeled SECTION 1, SECTION 2"]) { assert.strictEqual(P.sectionFormatCue(q), true, q); ok(); }
// the exact defect text and its siblings
const defect = "That search returned no hits in your imported threads or memories, so the honest answer is: I don't have a record of anyone named Aaron Fuller in your context.";
assert.ok(P.isNoRecordRefusal(defect)); ok();
for (const t of ["I don't have a record of anyone named Jane Roe in your context.", "No results in your imported history for that name.", "The name does not appear in your imported Perplexity history, so ... ", "Nothing in your saved memories mentions him."]) {
  assert.ok(P.isNoRecordRefusal(t), t); ok();
}
// real answers are never flagged
for (const t of ["\"Aaron Fuller\" most commonly refers to an American TikTok creator and model [1][2]; others include an NFL wide receiver [3].", "Satya Nadella is the chairman and CEO of Microsoft [3].", "There were no results for that exact spelling, but Wikipedia lists three people with the name [1]."]) {
  assert.ok(!P.isNoRecordRefusal(t), t); ok();
}
assert.ok(/NEVER answer with/.test(P.PUBLIC_LOOKUP_RULE) && /ONLY the SOURCES/.test(P.PUBLIC_LOOKUP_REWRITE_SYSTEM)); ok();

// wiring: the gateway imports the guard and applies it to both the stream and the non-stream path
const gw = fs.readFileSync(new URL("../supabase/functions/gateway-chat/index.ts", import.meta.url), "utf-8");
assert.ok(/from "\.\/public-lookup\.js"/.test(gw) && /const publicLookup = isPublicLookup\(/.test(gw)); ok();
assert.ok((gw.match(/publicLookupRewrite\(/g) || []).length >= 2, "rewrite must be wired into stream and non-stream paths"); ok();
assert.ok(/PUBLIC_LOOKUP_RULE/.test(gw)); ok();
assert.ok(!gw.includes('|SECTION \\d|') && gw.includes('!isPublicLookup(uqV) && (strictFormat.test(uqV) || sectionFormatCue(uqV))'), 'verbatim mode must not fire on bare lookups or statute names'); ok();
assert.ok(/\|\| isPublicLookup\(String\(userQuery\)\)\) && !personalAdvice/.test(gw), "public lookups must force retrieval"); ok();
const tl = fs.readFileSync(new URL("../supabase/functions/gateway-chat/tool-loop.ts", import.meta.url), "utf-8");
assert.ok(/who\/what-is question about a named person[^`]*PUBLIC lookup/.test(tl), "tool guidance must scope the imported-history mandate"); ok();
console.log(`public-lookup: PASS (${n} assertions)`);
