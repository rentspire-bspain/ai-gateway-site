// Customer chats must never be offered a tool that reaches the company's own systems.
import fs from "node:fs";
import { allowedTools, STAFF_TOOLS } from "../supabase/functions/_shared/egress.js";
let bad = 0;
const ok = (name, c) => { if (!c) { bad++; console.log("FAIL", name); } };
const all = { isAdmin: true, isFleet: true, repoPrEnabled: true, connectorTools: true, connectorTools2: true, fleetTools: true, dispatchTools: true, mcpTools: true };
const customer = allowedTools(all), staff = allowedTools({ ...all, isStaff: true });
for (const n of STAFF_TOOLS) { ok(`customer is not offered ${n}`, !customer.has(n)); ok(`staff keeps ${n}`, staff.has(n)); }
for (const n of ["web_search", "fetch_page", "run_python", "ask_user", "search_my_context"]) ok(`customer keeps ${n}`, customer.has(n));
// the server-side shortcuts that run a company tool for the user must be behind the same switch
const src = fs.readFileSync(new URL("../supabase/functions/gateway-chat/index.ts", import.meta.url), "utf8");
ok("fleet, dispatch, capability and webapp intents are staff-gated", !/(?<!isStaff && )\b(FLEET_INTENT|DISPATCH_INTENT|CAPABILITY_ASK|WEBAPP_ASK)\.test\(String\(userQuery\)\)/.test(src));
for (const n of ["cometAsk", "runnerAsk", "agentAsk", "ghWriteAsk", "completionDocIntent"]) ok(`${n} is staff-gated`, new RegExp(`const ${n} = isStaff && `).test(src));
ok("owner system prompt is staff-gated", src.includes("const isSystemQuestion = isStaff && "));
ok("thread ids are checked for ownership", src.includes("await threadWritable(threadIdRaw, userId)"));
console.log(bad ? `${bad} failed` : "staff-tools: all checks passed");
process.exit(bad ? 1 : 0);
