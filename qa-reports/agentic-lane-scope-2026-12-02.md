# BoundView Agentic Lane — P1 Persistent VM / P2 Goal Mode / P13 Agent Pipeline — Build Scope

Date: 2026-12-02. Trigger: owner directive (Webflow reverse-engineering disparity — BoundView's search lane honestly stopped at JS-hydrated pagination 🟡 while the Perplexity session ran a persistent agentic VM: browser, commands, API enumeration, 11,999-template inventory, DOCX/XLSX artifacts, 5m14s).

**This is the roadmap gap, not a search-lane bug.** Current verified state (fresh audit, permanent-fix-and-p1-p18-verification-2026-12-01.md): P1 🔴, P2 🔴, P13 🟡, P14 🟡 (steps panel live, no VM activity streaming). This document scopes the build that closes the Webflow-class gap.

## 1. Target capability (definition of done)

A user asks "reverse-engineer the Webflow marketplace inventory." BoundView:

1. Decomposes the goal into a plan (multi-step, visible as step chips — phases events already exist from v429b).
2. Spins up (or reuses) an isolated agent workspace — persistent across the whole task, not per-request.
3. Executes a loop: browse (headless browser with JS), fetch/curl, run code, parse APIs, enumerate paginated endpoints, write files.
4. Streams every action into the chat as it happens (P14: live view of the agent's computer).
5. Produces artifacts (XLSX/DOCX/CSV) attached to the thread.
6. Stops on goal completion or budget exhaustion; never fabricates; reports honestly when blocked (the current 🟡-OPEN behavior remains the fallback when no VM lane is available).

**Acceptance test (the Webflow replay):** the exact owner prompt, run through BoundView, must enumerate the Webflow template + app marketplaces with counts, verify a sample set, and deliver a downloadable inventory artifact. Scored as a new replay check class (`agentic_depth`) — gated to prompts that need execution, not search.

## 2. Existing infrastructure we build on (verified assets)

| Asset | State | Role in the build |
|---|---|---|
| spain-runner Fly daemon (weathered-star-8281) | live, health endpoint 200, 136 job files, job dispatch via fly-api | hosts the persistent agent workspaces as long-running jobs |
| runner_job / fly-api function (v5) | deployed, resolves canonical daemon | the dispatch API the gateway calls |
| gateway-chat phases events (v429b) | live — research/writer phases already render as step chips | extend to agent-action events; client already renders arbitrary {phases} |
| SSE stream-during-research (v428) | live, early-open `__cont` closure | same early-open pattern carries agent-action streaming |
| Artifacts module (P11 🟡) | live (docs/webapp in chat) | extended to XLSX/DOCX/CSV artifact types |
| run_python sandbox | ephemeral, per-request | superseded inside agent lane; kept for cheap non-agentic prompts |
| planner + parallel sub-queries (v84, P12 🟡) | live | becomes the goal-decomposition engine (P2 front half) |
| Warden + replay harness + deploy gates | hardened (v430 model matrix added today) | new probes: agent-lane canary, agentic_depth replay check |

## 3. Architecture

### P1 — Persistent agent workspace (the VM row)

- **New runner job type `agent-session`**: a Fly machine-per-session (2x256 shared-cpu, scale-to-zero after idle timeout, hard wall-clock cap e.g. 20 min/task) with: Node 22 runtime, Playwright headless Chromium, a writable `/workspace` dir (tmpfs, wiped on session end — no cross-session data persistence of user content), and outbound network through the existing net-guard allowlist (deny-by-default external, matching the P7 contract adopted in Addendum 107).
- **Session lifecycle API on fly-api**: `agent_session.create / list / append(action) / result / stop`. Sessions keyed by user + thread. Idle reaper stops machines automatically; warden gets a `stray_agent_sessions` check.
- **Action protocol (not a raw shell):** the gateway's agent loop emits structured actions — `browse(url, extract)`, `fetch(url)`, `run(code, lang)`, `write_file(name, bytes)`, `enumerate(endpoint, cursor)` — and the runner executes them and returns observations. This is a tool-call loop (the orchestrator model decides actions; the runner executes), NOT an unbounded code sandbox. Free models only for orchestration (owner rule); the loop itself is deterministic runner code.
- **Security gates (drill-sergeant tier):** per-session action budget (e.g. 60 actions), per-session egress domain budget, no secrets in the workspace, no write access outside /workspace, sessions owned by the invoking user's auth token, full action log persisted per session (feeds P8 activity log).

### P2 — Goal mode (the planning row)

- Gateway gains a `goal` request mode: instead of one research+write cycle, it runs `plan → act → observe → re-plan → … → synthesize`, with the existing planner generating the initial step list and the orchestrator re-planning after each observation batch.
- Termination: plan complete, budget exhausted, or stall detector (3 consecutive no-new-information observations → stop and report partial, honest 🟡).
- Notification path already exists (guardians/notification threads) — goal completion notifies the thread; long tasks run async like the existing research lane, with the thread streaming agent actions in real time (P14).

### P13/P14 — Productization + live view

- Steps panel extension: agent actions render as the same chip stream (browse ✓ 1.2s, fetch ✓, run ✓), plus a "watch" pane showing the current page title/URL and last command — no screenshots required for v1, action log only.
- Artifact attachments: XLSX/DOCX/CSV written by run actions land in the existing artifacts module as downloadable thread attachments.

## 4. Build phases (each independently shippable and gated)

| Phase | Deliverable | Gate |
|---|---|---|
| A1 (foundation) | runner `agent-session` job type + lifecycle API + net-guard + action budget | unit tests + stray-session warden check + forced-failure drill (kill mid-task) |
| A2 (loop) | gateway `goal` mode: planner → action loop → re-plan → synthesize, streaming actions via phases events | contract tests; Webflow prompt answered end-to-end in staging |
| A3 (product) | steps-chip rendering of actions, watch pane, artifact attachments | browser e2e added to prelaunch fleet |
| A4 (parity) | new replay check `agentic_depth` on an execution-needing prompt set (~20 prompts); warden agent-lane canary | 500-prompt replay re-run with new class green; no regression in existing 98.8% |

Free-model orchestration only (owner rule: free agents). The Perplexity backup lane stays off by default.

## 5. Risks / owner decisions needed

1. **Cost ceiling:** Fly machine-minutes for agent sessions. Proposal: hard cap concurrent sessions (e.g. 3 estate-wide), 20-min max per task, scale-to-zero. Owner can tighten.
2. **Egress scope:** net-guard deny-by-default external means the agent browses an allowlist at first (top-100 domains + user-specified). Widening = owner decision each time. The Webflow acceptance test requires webflow.com + templates.webflow.com allowlisted.
3. **Abuse surface:** anonymous users should NOT get the agent lane at launch (signed-in only, Creator-tier gated initially) — consistent with unlimited-VIP economics.
4. **P7 contract application:** browse/fetch are read-only (auto-approve); run/write_file inside workspace are auto-approve; anything writing outside the workspace or sending external traffic beyond the egress budget requires an approval card (ask_first default).

## 6. Sequencing

A1+A2 close the Webflow-class gap technically; A3 makes it a product; A4 makes it measured. This document is the scope of record; A1 branch work starts on owner go (or autonomously per standing directive, with the free-model rule and egress allowlist as stated).
