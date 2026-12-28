// A short correct answer must never be swapped for search snippets (monitor saw this for "Calculate 17 * 23.").
import assert from "node:assert/strict";
import { rescueDraft } from "../supabase/functions/gateway-chat/thin-answer.js";

const digest = "- **Online Calculator** — Welcome to Online Calculator! We have a range of free calculators [1]";
const live = "17 multiplied by 23 equals 391, computed by standard long multiplication [1].";
let calls = 0;
const model = (out) => async () => { calls++; return out; };
const run = (draft, o = {}) => rescueDraft(draft, { minLen: 40, live: "", digest, model: model("391"), ...o });

assert.equal(await run("391"), null);
assert.equal(await run("391", { live }), null);
assert.equal(await run("Paris."), null);
assert.equal(calls, 0);
assert.deepEqual(await run(""), { text: "391", source: "reliable_model" });
assert.deepEqual(await run("", { live }), { text: live, source: "live_search_text" });
assert.deepEqual(await run("[1]", { live }), { text: live, source: "live_search_text" });
assert.deepEqual(await run("", { model: model("") }), { text: digest, source: "findings_digest" });
assert.equal(await run("", { model: model(""), digest: "" }), null);
console.log("thin-answer: PASS");
