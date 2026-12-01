# BoundView — Permanent Fixes for Recurring Failure Classes + P1–P18 Fresh Verification
**Date:** 2026-12-01 · **Roll:** v422 · **Author:** parity session (owner directive: "WHAT IS THE PERMANENT FIX TO EVERY SINGLE ONE OF THESE ISSUES... FULL TABLE WITH G/R/Y ICONS")

Legend: 🟢 fixed + guarded + auto-detected · 🟡 fixed but detection/guardrail incomplete · 🔴 not fixed / owner-gated / open

## Part 1 — Why it keeps breaking, and the permanent fix for every recurring failure class

The honest architectural answer to "why is this so fragile": the product was assembled at extreme speed by stacking single-provider lanes and single-shot UI state, with each failure class only discovered when it hit you. The permanent pattern is the same for every row below: **no component may have exactly one path to success** — every lane needs a live fallback, every UI state needs a persistence source of truth, every deploy needs a machine gate, and every quality claim needs a benchmark dimension that actually measures it.

| # | Failure class (evidence) | Root cause | Permanent fix (state = now) | Status |
|---|---|---|---|---|
| 1 | Answers degrade on figure-bearing questions (Shell "I can't pull the figures") | Free search lane fed writer RSS snippets only — no page content, so writer refused to guess | v420: gateway fetches top-4 source pages, injects FULL PAGE EXTRACTS into writer context (live, PR #1192). Guardrail still open: no automated probe asserts figures appear | 🟡 |
| 2 | Search API dies silently (DDG Instant Answers dead 2026-11-30) | Single-provider lane, no health signal until a human noticed | Multi-lane fan-out (Bing web RSS + Bing News RSS + Google News RSS + Wikipedia) with auto-merge + Perplexity backup lane. Warden search-lane canary on every break cycle | 🟢 |
| 3 | All-authed 500s outage (v415) | TDZ bug in anon-claim block shipped to prod — the class of bug the type gate now catches | Pre-deploy Deno type gate (TS2448/TS2454/TS2304 abort) + authed_lane_e2e warden probe (fails a 15-min cycle on recurrence) | 🟢 |
| 4 | UI state resets (tier chip "Free · Upgrade" after re-render) | Sidebar re-render overwrote chip; v419b's fix then caused a MutationObserver infinite loop that froze pages | Plan-sticky chip (localStorage + change-guarded observer) + plan_probe route so the plan loads at sign-in, not after first search (v419c, live-verified) | 🟢 |
| 5 | Can't start fresh session on boundview.com | Boot restored last thread on ANY root visit | Restore only on true reloads (Navigation Timing API); explicit root navigation always lands fresh (v419d, live-verified) | 🟢 |
| 6 | Superadmin tabs crash on odd payloads | `(u.messages \|\| []).map` on RPC non-array return | Array coercion server-side (admin-console v22) + client-side guard before render | 🟢 |
| 7 | Benchmark says 96% but answers visibly regress | Replay scores structure/citations/length — not evidence depth; cautious refusals pass | figure_refusal failure class added to replay (2026-12-01). Open: evidence-depth scoring (figures from sources present in answer) not yet automated per-row | 🟡 |
| 8 | Replay dies mid-run (token expiry, management-API hiccups) | Single minted token; no retry on API failure | Re-mint on 401 + 5-attempt backoff on SQL fetch (v405 hardening, proven on replay500f teardown) | 🟢 |
| 9 | CSP breaks after any inline-script edit | Manual hash recomputation forgotten under pressure | qa/csp-hash-check.py is a hard pre-push/pre-deploy gate; this session's every edit ran it (all 6 blocks PASS) | 🟢 |
| 10 | Bad deploys ship (outage class) | Deploys interrupted/killed mid-health-gate | deploy-gateway.sh now: type gate → deploy → live health smoke ask → snapshot; never run detached | 🟢 |
| 11 | Silent client failures invisible | Errors only in user's console | console.error → gateway_console_error analytics; client_errors ring buffer shipped with every search (v419) | 🟢 |
| 12 | Email/DNS vendor dependencies (invite email from wrong sender) | Resend domain verification owner-gated | Documented DNS records ready (rsend.boundview.com); blocked on owner applying records in registrar | 🔴 |
| 13 | Zero-thread users invisible in superadmin | Sheet sorting hid them | Fixed + sort/filter shipped; verified aaronfulleryt@gmail.com visible | 🟢 |
| 14 | Owner-gated OAuth/token exchanges (Slack, Dropbox, GitHub) | Requires owner console registration | oauth-exchange edge function built; connector_tokens migration written but NOT applied — blocked on owner authorization | 🔴 |
| 15 | No self-healing on lane failure mid-request | Lanes fail open but only after the request | Perplexity backup lane auto-engages on free-lane failure (flagged perplexity_lane); warden auto-files GitHub issues on any probe failure | 🟢 |

**Standing reinforcement (the "insanely strict" ask):** the warden's 15-minute deep cycle now covers authed lane, anon lane, plan header, search-lane canary, and silent-failure sweep, auto-filing GitHub issues. Every deploy passes: type gate → CSP hash gate → local smoke test → live health gate. The remaining permanent gap is benchmark honesty — rows 1 and 7: until evidence-depth scoring is automated, replay % must not be read as answer quality.

## Part 2 — P1–P18 fresh verification against the deployed gateway (2026-12-01)

Method: code + deployed-function audit this session (gateway v550, site live). 🟢 verified in deployed code/live · 🟡 present but partial (gap named) · 🔴 not built.

| Row | Capability (source products) | Verified state | Gap | Status |
|---|---|---|---|---|
| P1 | Persistent per-user VM + browser (Muse, Manus) | run_python sandbox only, ephemeral | Persistent VM on spain-runner not built | 🔴 |
| P2 | Goal → plan → autonomous execution → notify (Muse, Manus) | Automations cron + guardians fire proactively; not goal-decomposition | Goal mode not built | 🔴 |
| P3 | Zero-UI channels: SMS/WhatsApp/iMessage/phone, own number + email (Instinct, Town) | session-bridge links external threads; no Twilio, no agent phone/email address | Twilio/number owner-gated | 🔴 |
| P4 | Proactive first contact (Instinct, Wabi, Muse) | Guardians (8 refs in gateway) trigger agent-authored messages into threads | Notification-initiated threads verified in code, live-fire not re-tested today | 🟡 |
| P5 | Routines: scheduled + event-triggered (Town) | Cron automations live; NO email/calendar/webhook event triggers | Connector-event triggers not built | 🟡 |
| P6 | Learns voice/contacts/priorities from connectors (Town, Muse) | Memory + threads personalization; no connector-derived profile | Not built | 🔴 |
| P7 | Approval modes per tool/routine (Town, Muse) | Approve cards for send_email/create_event only | Generalized per-tool modes + P7 contract (adopted Addendum 107) not implemented | 🟡 |
| P8 | Full activity log + revoke connectors (Muse, Town) | Connector toggles + deliberate-disconnect markers shipped (v164) | Per-action audit log view not built | 🟡 |
| P9 | Agent-to-agent network w/ permissions (Instinct, Town) | Session-bridge groundwork only | Permission graph not built | 🔴 |
| P10 | Multiplayer/group threads (Wabi) | Single-user threads; org members exist | Shared threads not built | 🔴 |
| P11 | Generated mini-apps in chat (Wabi, Muse) | Artifacts module live (docs/webapp) | Context-triggered generation not built | 🟡 |
| P12 | Wide Research — parallel sub-agents (Manus) | Planner + top-2 parallel sub-queries live in gateway (v84), math rows skip planner | Not a full Manus-grade fan-out | 🟡 |
| P13 | Full-stack app build + deploy (Manus) | repo-pr tool exists in app (2 refs); deploy pipeline runs but is agent-driven, not productized | User-facing agent deploy not built | 🟡 |
| P14 | Live view of agent's computer (Manus, Muse) | Steps panel live (9 refs) | No VM activity streaming (depends on P1) | 🟡 |
| P15 | Shopping/errands + purchase approval (Muse, Instinct) | None | Not built | 🔴 |
| P16 | Health/fitness from connected data (Muse, Wabi) | None | Not built | 🔴 |
| P17 | Skills marketplace, SKILL.md (Manus) | Skills + plugins modules in app; skills page is Settings-shell | Community publish flow + dedicated page not built | 🟡 |
| P18 | Agent identity: name/avatar/voice (Muse) | Model picker only | Not built | 🔴 |

**Totals: 0 🟢 full, 10 🟡 partial, 8 🔴 not built.** Previous "shipped" labels are now corrected to 🟡 where a named gap remains — consistent with the "awaiting fresh verification" flag in Addendum 107.

## Part 3 — 500-prompt replay status (seed 20261201)

In progress at time of writing: 102/500 complete, 79 pass / 18 fail / 5 no-exchange (82.4% WTD so far — BELOW the 96.1% prior standard, concentrated in citation_parity, structure_parity, and latency classes; several fails show answers carrying citation markers the source list doesn't back — a real degradation class, not noise). The full per-prompt table posts when the run completes; the early-read failures are already feeding rows 1 and 7 of Part 1.
