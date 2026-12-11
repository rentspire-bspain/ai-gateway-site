#!/usr/bin/env node
// v440 compute-gate + memory-rule tests (verify loop 2026-12-10): lookups that merely contain a finance word must not force the
// Python lane (it invented inputs and presented them as a "cross-check"); requests that carry numbers still do.
import fs from "node:fs"; import assert from "node:assert";
const tl = fs.readFileSync(new URL("../supabase/functions/gateway-chat/tool-loop.ts", import.meta.url), "utf-8");
const ix = fs.readFileSync(new URL("../supabase/functions/gateway-chat/index.ts", import.meta.url), "utf-8");
const MATH = eval(tl.match(/export const MATH_INTENT = (\/.*\/i);/)[1]);
const VERB = eval(tl.match(/const COMPUTE_VERB = (\/.*\/i);/)[1]);
const LATEX = eval(tl.match(/COMPUTE_VERB\.test\(q\) \|\| (\/.*\/)\.test\(q\)\) return true;/)[1]);
const has = (q) => VERB.test(q) || LATEX.test(q) || /\d/.test(q.replace(/\b(19|20)\d\d\b/g, " "));
const fires = (q) => MATH.test(q) && has(q);
let n = 0;
for (const q of ["How much does it cost to build an apartment per unit in 2026?", "What are typical cap rates for Class B multifamily in the Southeast?", "What is the median rent in Columbia SC?", "what is NOI", "What is the average cap rate in 2026?"]) { assert.strictEqual(fires(q), false, q); n++; }
for (const q of ["Calculate the NOI for a building with $500,000 rent and $200,000 expenses", "What is the DSCR if NOI is 240000 and debt service is 180000?", "compute the mortgage payment on a $400,000 loan at 7.2% for 30 years", "What is 15% of 80?", "Plot the cap rate trend and give me the csv", "Find the median of $3, 5, 8$", "run a regression of rent on sqft"]) { assert.strictEqual(fires(q), true, q); n++; }
assert.ok(/needs_code \|\| \(MATH_INTENT\.test/.test(tl)); n++;
assert.ok(/Use ONLY numbers that appear in the request/.test(ix) && /#\\s\*NO INPUTS/.test(ix)); n++;
assert.ok(/MEMORY USE RULES \(v440\)/.test(ix) && /do not tie the answer back to the member's properties/.test(ix) && /Never invent figures, rates, timelines or advice about the member's own holdings/.test(ix)); n++;
console.log(`compute-gate: PASS (${n} assertions)`);
