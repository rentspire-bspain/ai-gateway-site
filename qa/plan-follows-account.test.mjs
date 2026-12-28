#!/usr/bin/env -S deno run -A
// A member's plan must follow the account, not the address: every plan read in the gateway is by account ID.
// Run: deno run -A qa/plan-follows-account.test.mjs
import fs from "node:fs"; import assert from "node:assert";
const src = fs.readFileSync(new URL("../supabase/functions/gateway-chat/index.ts", import.meta.url), "utf-8");
const reads = [...src.matchAll(/rest\/v1\/user_plans\?(\w+)=eq\./g)].map((m) => m[1]);
assert.deepStrictEqual(reads, ["user_id", "user_id"], "plan reads: " + reads);
const keys = [...src.matchAll(/const key = String\((\w+) \|\| ""\)[^\n]*\n\s*if \(key && pc\.by\[key\]\)/g)].map((m) => m[1]);
assert.deepStrictEqual(keys, ["userId", "userId"], "the plan cache is keyed by account: " + keys);
console.log("plan-follows-account: PASS (2 lookups by account ID)");
