// History sync only adds: it must never delete, re-upload threads the server already has, or swap a longer copy for a
// shorter one.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const win = {};
vm.runInNewContext(readFileSync(new URL("../modules/thread-sync.js", import.meta.url), "utf8"), { window: win });
const { localOnly, pushMessages, fullMessages } = win.ThreadSync;
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const calls = [];
const msgs = Array.from({ length: 6 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "m" + i }));
const sb = (serverRows, fail) => ({
  rpc: async (fn, a) => { calls.push([fn, a.p_rows.length]); return { data: a.p_rows.length }; },
  from: (table) => ({
    select: () => ({
      in: async (_c, ids) => fail ? { error: 1 } : { data: ids.filter((i) => i === id(1)).map((i) => ({ id: i })) },
      eq: () => ({ order: async () => ({ data: serverRows }) }),
    }),
    delete: () => assert.fail("history sync must never delete from " + table),
  }),
});
const threads = [{ id: id(1), messages: msgs }, { id: id(2), messages: msgs }, { id: id(3), messages: [] }, { id: id(4), incognito: true, messages: msgs }];
assert.deepEqual((await localOnly(sb([]), threads)).map((t) => t.id), [id(2)]);
assert.equal((await localOnly(sb([], true), threads)).length, 0, "unknown means push nothing");
assert.equal(await pushMessages(sb([]), { id: id(2), messages: Array.from({ length: 45 }, (_, i) => msgs[i % 6]) }), 45);
assert.deepEqual(calls.map((c) => c[1]), [20, 20, 5]);
assert.equal((await fullMessages(sb(msgs), { id: id(1), messages: msgs.slice(-4) })).length, 6, "a trimmed copy is replaced");
assert.equal(await fullMessages(sb(msgs.slice(0, 2)), { id: id(1), messages: msgs.slice(-4) }), null, "a shorter server copy never wins");
assert.equal(await fullMessages(sb(msgs), { id: id(1), messages: msgs }), null);
console.log("thread-sync: PASS");
