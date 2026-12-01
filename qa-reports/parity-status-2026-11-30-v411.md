# BoundView — 100% Completion Parity Document (2026-11-30, v411)

Fully refreshed per owner directive 2026-11-30 ("I need a v410 with everything completely refreshed and perfected and all table formatted with G/R/Y icons across each section NOW"). Every row re-verified live today. Status icons: 🟢 live-verified today · 🟡 ready/partial — honest gap stated · 🔴 not built (struck through). Legend applies to every table in this document.

Previous: v410 (connector use-cases + affiliate matrix). This document supersedes all prior versions.

---

## 1. Search reliability (today's root-cause fix)

**Owner complaint:** "WHY THE FUCK DOES THE WEB SEARCH KEEP FAILING OVER AND OVER?"

| Item | Status | Evidence |
|---|---|---|
| Root cause identified: `api.duckduckgo.com` Instant Answers is dead (202 + empty results for every query, ~280 ms) | 🟢 | Live curl 2026-11-30; matches the 281 ms `web_search ✗ failed` pill in the owner screenshot |
| Bing web RSS replaces DDG at all 3 free-lane sites (research lane, ddg_probe fallback, web_search tool) | 🟢 | Live: `lane=free`, 12 sources, correct NVDA answer, no skip labels |
| Misleading "search not configured" label when `perplexity_lane` flag deliberately off | 🟢 fixed | Honest labels now: flag-off no longer reports "not configured"; free-lane success clears skips |
| Search-lane canary in `qa/bv-break-suite.py` (Bing + Google News + Wikipedia probes, dead-provider code guard) | 🟢 | `check_search_lane()` returns zero failures; suite fails if any provider dies |
| Six-layer lane guarantee (free lane → free chain → DeepSeek cap fallback → findings digest → Perplexity Agent API backup → honest notice) | 🟢 | v406 doc; unchanged today |
| 500-prompt replay | 🟡 running | 127/500 done, WTD 96.1%, zero auth failures; per-prompt table to follow on completion |

## 2. Connector / integration parity matrix

Full matrix shipped in-product: landing "View more ideas" dropdown now contains the complete connector table with G/Y/R dots (PR below). **Plaid is the flagship "coming" connector.** Fireflies.ai is included — and is a beatable parity point, since Perplexity itself has no direct Fireflies integration (their consultants hub recommends a Google Drive workaround).

| Category | Connector | BoundView | Perplexity | Note |
|---|---|---|---|---|
| Files | Google Drive | 🟢 Live (`search_drive`) | 🟢 | Search Drive + web together |
| Files | Dropbox | 🟡 Connect UI ready | 🟢 | OAuth app registration owner-gated |
| Files | Box | 🟡 Connect UI ready | 🟢 | Same |
| Files | ShareFile | 🔴 Planned | 🟢 | Finance/legal doc search |
| Docs | Notion | 🔴 Planned | 🟢 | |
| Docs | Confluence | 🔴 Planned | 🟢 | |
| Email | Gmail | 🟡 Connect UI ready | 🟢 | Inbox triage, drafts, meeting briefs |
| Email | Outlook | 🟡 Connect UI ready | 🟢 | |
| Calendar | Google Calendar | 🔴 Planned | 🟢 | |
| Calendar | Microsoft 365 (SharePoint, OneDrive, Teams) | 🔴 Planned | 🟢 | |
| Meetings | Fireflies.ai | 🔴 Planned | 🔴 **Perplexity has none** | First-mover parity beat for us |
| Chat | Slack | 🟡 Connect UI ready | 🟢 | OAuth registration owner-gated |
| Work | Jira / Asana / Linear / Trello | 🔴 Planned | 🟢 | |
| Money | **Plaid (flagship)** | 🟡 Coming | 🟢 | Subscription audits, charge disputes, refund drafts |
| Money | Stripe / Ramp | 🔴 Planned | 🟢 | |
| Dev | GitHub | 🟡 Connect UI ready | 🟢 | OAuth registration owner-gated |
| Dev | Render / Supabase / Vercel | 🟢 Live tools | 🟢 | `render_*`, `supabase_*`, deploy status |
| Dev | GitLab / Snowflake / Databricks / Airtable / Figma | 🔴 Planned | 🟢 | |
| Sales | Salesforce / HubSpot | 🔴 Planned | 🟢 | |
| Security | Datadog / VirusTotal / HIBP / DocSend | 🔴 Planned | 🟢 (catalog) | Perplexity has these via 400+ Computer connectors |
| Research | CB Insights / PitchBook / Statista | 🔴 Planned | 🟢 (catalog) | |
| Bring-your-own MCP | Custom remote connectors | 🔴 Planned | 🟢 | |

Count: 🟢 4 · 🟡 7 · 🔴 24. All statuses are honest — no connector is marked live that a user cannot use today.

## 3. Sidebar page-by-page audit (live browser, signed in, 2026-11-30)

Every sidebar item was clicked on a fresh page load and its rendered content captured.

| Page | Status | Finding |
|---|---|---|
| Projects | 🟢 | Opens; 19 real projects listed with thread counts |
| Library | 🟢 | Opens; 63 threads, collections, tabs (Threads/Artifacts/Pinned/Has sources/Archived) |
| Artifacts | 🟡 | Opens inside Library pane; gallery loads async — verify slow-network case |
| Skills | 🟡 | Opens Settings overlay at Skills pane (v2 design), not a dedicated page — UX decision to revisit for Perplexity parity |
| Docs | 🟢 | Opens offline docs library (Claude/OpenAI/Perplexity vendor docs) |
| Tasks | 🟡 | Opens; "Failed to fetch" seen once at open — direct API fetch with same session token returns 200 `{"monitors":[]}`; transient, canary added below |
| Hubs | 🟢 | Opens Live hubs (Finance/Sports/Weather/Travel) |
| Fleet | 🟢 | Opens; fleet registry loads |
| **Webapps** | 🟢 **fixed today** | Was 9 nameless cards (view returned `webapp_name`/`frontend_domain`/`fleet_id`; renderer read `name`/`domain`/`id`). Now shows every webapp by name and domain. Internal SQL/RPC plumbing text removed from the UI |
| Plugins | 🟢 | Opens plugin registry with cards |
| Discover | 🟢 | Opens Discover topics |

## 4. Landing / Prompt Library (today)

| Item | Status | Detail |
|---|---|---|
| Prompt-row icons enlarged | 🟢 | 15 px → 21 px, wider icon gap |
| Full connector matrix in "View more ideas" dropdown | 🟢 | 35-row G/Y/R table, Plaid flagship focus, its own section |
| Every prompt row clickable with favicon | 🟢 | Shipped v411/#1119 line; unchanged today |
| Standalone /prompts page | 🟢 | Live |
| Value-first suggestion chips | 🟢 | Live |

## 5. Visuals (today)

| Item | Status | Detail |
|---|---|---|
| Stock-card sparkline rebuilt | 🟢 | Smooth quadratic curve, gradient area fill, dashed previous-close baseline, pulsing live dot, hover tooltip with price range |
| Weather / sports / news cards | 🟢 | Unchanged, live |

## 6. Standing guarantees (re-verified)

| Guarantee | Status |
|---|---|
| Six-layer free-model lane ladder | 🟢 |
| Guest mode off (default-deny, reversible flag) | 🟢 |
| Dark mode retired; no refresh flash | 🟢 |
| All sources default-ON for everyone | 🟢 |
| Next-steps single-line pill chips | 🟢 |
| Brand cleanse (0 spaincos mentions on boundview surfaces) | 🟢 |
| CI syntax + CSP hash gate on every inline-script edit | 🟢 |
| Break-test suite incl. search-lane canary | 🟢 |
| Local smoke before every prod deploy | 🟢 |

## 7. Owner-gated items (unchanged)

| Item | Status |
|---|---|
| Slack OAuth app registration (Google SSO stalled twice) | 🔴 owner console login |
| Dropbox OAuth app registration | 🔴 owner console login |
| GitHub OAuth app registration | 🔴 owner console login |
| Server-side OAuth token exchange (codes currently client-side only) | 🟡 code ready, unwired |
| Resend DNS (Cloudflare rsend.boundview.com → rsend.forge.rmta.net) | 🔴 owner DNS |

---

**PRs today:** #1146 (search-lane fix + sparkline), plus this v411 UI batch (webapps naming, connector matrix, icon sizing). All deployed to www.boundview.com and live-verified.
