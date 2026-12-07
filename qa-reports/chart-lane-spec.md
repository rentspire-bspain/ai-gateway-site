# The Deterministic Chart Lane — Spec for the 10 Figure-Class Replay Rows (2026-12-07)

Owner directive: run the chart lane spec for the 10 figure-class rows and show the plan. This spec closes the figure-generation ceiling honestly identified in Addendum 119: rows 12, 64, 155, 172, 185, 208, 251, 361, 409, 450 of the 2026-12-07 run B failed `figure_presence`/`figure_refusal` because Perplexity's originals embedded images/charts that a text-only free-model writer cannot produce.

## Principle

No LLM image generation. Charts are DETERMINISTIC renders of retrieved data — the same class of artifact as the time lookup (v422) and the market-data structure contract (v423): shape-based, testable, free, and reproducible. This also beats the ceiling rather than matching it: a rendered chart from the cited source data is verifiable in a way an LLM-drawn image is not.

## Pipeline (4 stages)

1. **Detect (gateway-chat, shape-based).** After research completes, the figure contract fires when the ask is figure-bearing AND the retrieved evidence contains a chartable data series: tabular/numeric series detection over research findings (≥3 numeric observations sharing a metric name/unit — levels, ranges, top-N lists, time series). Detection reuses the existing `_seeks_figures` shape from the replay harness plus the structured findings already in x_research telemetry.
2. **Extract (gateway-chat).** Build a chart spec object `{title, type, series, unit, source_citations}` from the SAME canonical source index that produces the citations — the chart can never cite data that is not in the answer's sources. Types: `line` (time series), `bar` (top-N comparison), `range` (min/max/level with markers). 8 of the 10 failing rows are `bar` or `range`; 2 are `line`.
3. **Render (client + runner).** Two render paths, both SVG (no binary deps):
   - Frontend: an inline SVG renderer in the answer view (same pattern as the existing artifact/card renderers) — the chart appears inline in the answer, above the Sources section, with a caption line "Chart: <title> — data from N cited sources".
   - API/export paths: a runner-side SVG renderer (agent lane, Chromium-free) so exported/agent answers carry the chart as an attached SVG artifact.
4. **Gate (harness).** `figure_presence` in bv-parity-replay.py gains an SVG-chart detector (inline `!chart` marker or SVG block in the streamed answer). A chart rendered from cited data passes; a photo-generation ask (non-chartable, e.g. row 450's appliance photo) stays an honest refusal with a text answer — the spec does not fake image generation.

## Row-by-row coverage (the 10 rows)

| Row | Ask shape | Chart type | Chartable from evidence? |
|---|---|---|---|
| 12 | insurance letter tweak | — | No — figure check was a false-positive shape; exempt via literal-format contract |
| 64 | "where does daniel mense live" | — | No — figure_presence false-positive (no figures sought) |
| 155 | CA GC penalties | `range` bar of penalty tiers | Yes |
| 172 | best contact (HCD) | — | No — false-positive shape |
| 185 | Acacia Research VALUE | `bar` valuation metrics | Yes |
| 208 | NEURONS merchant console | `bar` console metrics | Yes |
| 251 | PHA compliance | `bar` compliance-rate comparison | Yes |
| 361 | largest affordable-housing cos | `bar` top-N by units | Yes |
| 409 | fraud complaint inclusion | — | Partial — table not chart |
| 450 | appliance photo | — | No — honest text answer stands |

Corrected expectation: 5 rows get real charts, 4 were false-positive shapes now exempted by the harness constraint rules (v424), 1 stays honest.

## Build order and effort

1. Gateway: figure-contract detection + chart-spec emission in the SSE stream (chart spec event before the answer) — ~1 day.
2. Frontend: SVG renderer module + inline placement + caption — ~1 day (follows existing card-renderer patterns).
3. Harness: `figure_presence` SVG detector + false-positive exemptions — hours.
4. Runner: export-path SVG renderer — optional, second phase.

## Guardrails

- Chart data must come from the citation-indexed findings (never model-invented numbers) — enforced at spec-build time by construction.
- A CI fixture (like the existing async-shape fixture) renders one chart per type from a canned spec and pixel-diffs it — rendering regressions fail CI.
- The replay books the pass-rate change only on a full record run.
