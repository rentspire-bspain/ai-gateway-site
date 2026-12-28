// The server may add a missing "FINAL ANSWER:" line only to calculations, never a second one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../supabase/functions/gateway-chat/index.ts", import.meta.url), "utf8");
const re = (name) => eval(src.match(new RegExp(`const ${name} = (/.*/i);`))[1]);
const calc = re("CALC_QUERY_RE"), line = re("HAS_FINAL_LINE_RE");
const ask = (q) => `Answer the question below. Be concise; do your research, then end your reply with a final line of exactly: FINAL ANSWER: <your answer>\n\n${q}`;

test("ordinary questions never get a value read out of the answer", () => {
  for (const q of ["Who was the 11th Prime Minister of India?", "What were Terry Kath's famously ironic last words?",
    "In 2015, in what exhibition was Henry Ossawa Tanner's work included?", "Which band toured 1996-1998?"])
    assert.equal(calc.test(ask(q)), false, q);
});
test("calculations still do", () => {
  for (const q of ["What is 17 * 23?", "Find the remainder when 11213141 is divided by 18.", "Compute the derivative of x^2.",
    "Let $N = a^2 + b$. Find N.", "How many positive integers satisfy the condition?"])
    assert.equal(calc.test(ask(q)), true, q);
});
test("an existing line is recognised wherever it sits, and the instruction text alone is not one", () => {
  assert.ok(line.test("Answer.\n\nFINAL ANSWER: *Represent*\n\n**Suggested Follow-ups**\n" + "- x\n".repeat(200)));
  assert.ok(line.test("**FINAL ANSWER:** 4"));
  assert.ok(!line.test("Please end with a line reading FINAL ANSWER later."));
});

test("ordinary questions get the line from the answer's own conclusion, not from a number scan", () => {
  assert.match(src, /!CALC_QUERY_RE\.test\(asked3\)[\s\S]{0,120}statedConclusion\(/);
});

test("a final line is never trimmed as a cut-off sentence", () => {
  const v = eval(src.match(/const FINAL_LINE_VALUE_RE = (\/.*\/i);/)[1]);
  for (const l of ["FINAL ANSWER: H. D. Deve Gowda", "**FINAL ANSWER:** St. Louis"]) assert.ok(v.test(l), l);
  assert.ok(!v.test("The team moved to St. Louis and"));
  assert.match(src, /!FINAL_LINE_VALUE_RE\.test\(lastTrim\) && \(!endsClean \|\| dangling\)/);
});
