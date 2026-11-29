# BoundView response-parity replay — 2026-11-29

- Corpus: imported Perplexity history (messages_archive, 6,071 threads)
- Sample: 5 first-prompts (seed 2026112902), replayed via gateway-chat on boundview.com origin
- **WTD pass-rate: 71.4%** (15/21 checks; 3 graded, 1 follow-up cold, 1 stub-original archive answers)

| # | Prompt | Ratio | s | Checks failed |
|---|---|---|---|---|
| 1 | master doc please | 12.28 | 28.0 | none |
| 2 | Show me the most affordable options to purchase 55-60 Gallon | 1.53 | 80.4 | citation_parity, latency_ok |
| 3 | Based on the attached insurance policies, what are claims I  | 11.91 | 13.5 | none |
| 4 | 10 year treasury yield | 0.23 | 14.7 | length_parity, structure_parity |
| 5 | For Chris Walker's email ("We need to see basic financial in | 4.45 | 66.4 | structure_parity, latency_ok |
