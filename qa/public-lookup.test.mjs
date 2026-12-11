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
// comparison asks are research-grade by shape (v441): the analyst model skipped search on one of fifteen identical asks
for (const q of ["Give me a numbered list of the main differences between LIHTC and Section 8", "Explain the difference between a REIT and a real estate syndication", "Compare Zillow and Redfin for multifamily listings", "pros and cons of electric cars", "LIHTC versus Section 8 for small landlords"]) { assert.strictEqual(P.isCompareShape(q), true, q); ok(); }
for (const q of ["What is the positive difference between 5 and 7?", "Compare 2+2 and 3+1", "compare my imported threads about Mense", "compare the files I uploaded", "hi", "Write a poem about the sea", "What is the capital of France?", "Find the difference between $x^2$ and $y$"]) { assert.strictEqual(P.isCompareShape(q), false, q); ok(); }
// multi-turn follow-ups are anchored to the nearest message that names its own subject (v442)
assert.strictEqual(P.followUpAnchor(["Who is the CEO of Airbnb?", "How long has he been in that role?", "What is the company's market cap?"]), "Who is the CEO of Airbnb?"); ok();
assert.strictEqual(P.followUpAnchor(["What is LIHTC?", "How is the 9 percent credit different from the 4 percent credit?", "Which one is better for a 100-unit rehab?"]), "How is the 9 percent credit different from the 4 percent credit?"); ok();
assert.strictEqual(P.followUpAnchor(["What is the capital of Australia?", "What is its population?", "Compare it to Sydney"]), "What is the capital of Australia?"); ok();
assert.strictEqual(P.followUpAnchor(["Tell me about Dominium", "Where are they headquartered?", "What was their most recent deal?"]), "Tell me about Dominium"); ok();
assert.strictEqual(P.followUpAnchor(["What is the current federal funds rate range?", "why?"]), "What is the current federal funds rate range?"); ok();
assert.strictEqual(P.followUpAnchor(["only message"]), ""); ok();
assert.strictEqual(P.followUpAnchor(["hello there friend", "ok"]), "hello there friend"); ok();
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
assert.ok(!gw.includes('|SECTION \\d|') && gw.includes('isVerbatimFormat(uqV, strictFormat, intent.format_constrained === true, faDelimiterOnly)'), 'verbatim mode must not fire on bare lookups or statute names'); ok();
assert.ok(/\|\| isPublicLookup\(String\(userQuery\)\) \|\| isCompareShape\(String\(userQuery\)\)\) && !personalAdvice/.test(gw), "public lookups and comparison asks must force retrieval"); ok();
assert.ok(/followUpAnchor\(priorUserMsgs\.map/.test(gw), "follow-up research queries must use the anchor"); ok();
const tl = fs.readFileSync(new URL("../supabase/functions/gateway-chat/tool-loop.ts", import.meta.url), "utf-8");
assert.ok(/who\/what-is question about a named person[^`]*PUBLIC lookup/.test(tl), "tool guidance must scope the imported-history mandate"); ok();

// ---- v438: soft list shapes in informational asks keep research; hard cues and writing tasks stay verbatim ----
{
  const gwSrc = fs.readFileSync(new URL("../supabase/functions/gateway-chat/index.ts", import.meta.url), "utf-8");
  const line = gwSrc.split("\n").find((l) => l.includes("const strictFormat = /"));
  const strictRe = eval(line.match(/const strictFormat = (\/.*\/i);/)[1]);          // the SHIPPED regex, not a copy
  for (const q of ["Explain how Section 8 vouchers work in 5 bullet points", "Give me a numbered list of the main differences between LIHTC and Section 8",
    "Summarize the Fair Housing Act in 3 paragraphs", "List 5 bullet points on how heat pumps work", "What are the main risks of a 1031 exchange? Use bullet points.",
    "Give me the pros and cons of buying vs renting in a numbered list", "What is HUD Section 8", "Explain how HUD's Section 3 program works in 2 paragraphs", "What are the 4 sections of a typical commercial lease and what does each cover?", "Describe the 3 paragraphs of the statute"]) {
    assert.strictEqual(P.isVerbatimFormat(q, strictRe), false, "must research: " + q); ok();
  }
  for (const q of ["Write a poem about rent with 3 bullet points", "Explain taxes. Do not use commas in your response.", "What is rent control? Answer in all lowercase letters with 3 bullet points.",
    "Explain rent control in exactly 3 paragraphs", "Your response must have 3 sections. Mark the beginning of each section with Section X, such as: Section 1"]) {
    assert.strictEqual(P.isVerbatimFormat(q, strictRe), true, "must stay verbatim: " + q); ok();
  }
  assert.strictEqual(P.isVerbatimFormat("What is the capital of France", strictRe, true, false), false); ok();            // bare lookup exempt even when the analyst flags it
  assert.strictEqual(P.isVerbatimFormat("Answer only in French about the weather", strictRe, true, false), true); ok();    // analyst-only constraint stays strict
  // benchmark neutrality: the 100 stored instruction-following prompts classify exactly as before v437 (SECTION marker + no soft exemptions)
  const prompts = new Set();
  const root = "/tmp/aigw/qa-private/bench";
  if (fs.existsSync(root)) {
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
    for (const f of walk(root).filter((f) => /ifeval.*\.jsonl$/.test(f))) for (const l of fs.readFileSync(f, "utf-8").split("\n")) { try { const j = JSON.parse(l); if (j.prompt) prompts.add(j.prompt); } catch {} }
    const oldRe = new RegExp(strictRe.source.replace("section spliter|", "section spliter|SECTION \\d|"), "i");
    let diff = 0; for (const p of prompts) if ((p.length < 3000 && oldRe.test(p)) !== P.isVerbatimFormat(p, strictRe, false, false)) diff++;
    assert.strictEqual(diff, 0, diff + " stored instruction-following prompts changed classification"); ok();
    // v441: a comparison-shaped instruction-following prompt must already be verbatim (the verbatim decision outranks forced retrieval)
    const leak = [...prompts].filter((p) => P.isCompareShape(p) && !P.isVerbatimFormat(p, strictRe, false, false));
    assert.strictEqual(leak.length, 0, leak.length + " stored instruction-following prompts would newly retrieve: " + (leak[0] || "").slice(0, 80)); ok();
    console.log("  benchmark neutrality: " + prompts.size + " stored prompts, 0 changed");
  } else console.log("  (benchmark fixtures not present on this machine — neutrality check skipped; run locally before changing the detector)");
}
console.log(`public-lookup: PASS (${n} assertions)`);
