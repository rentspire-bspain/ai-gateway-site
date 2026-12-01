# BoundView parity replay 2026-12-01 — PARTIAL (partial run, exited at 127/500)

Postmortem: rows 128-500 were silently skipped (non-200 and empty rows `continue`d without output; token minted once at start, likely expired). Fixed in this branch. Full run: /tmp/replay500g.log.

| # | Result | Ratio | Failed checks / note |
|---|---|---|---|
| 1 | PASS | 0.82 | [] |
| 2 | PASS | 1.32 | [] |
| 3 | PASS | 1.06 | [] |
| 4 | PASS | 0.63 | [] |
| 5 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): master doc please |
| 6 | PASS | 0.04 | [] |
| 7 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): master doc please |
| 8 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): master doc please |
| 9 | PASS | 1.17 | [] |
| 10 | PASS | 0.97 | [] |
| 11 | PASS | 2.02 | [] |
| 12 | FAIL | 1.57 | ['structure_parity'] |
| 13 | PASS | 1.22 | [] |
| 14 | FAIL | 2.84 | ['citation_parity'] |
| 15 | FAIL | 1.62 | ['structure_parity'] |
| 16 | PASS | 0.35 | [] |
| 17 | FAIL | 4.76 | ['structure_parity'] |
| 18 | STUB-ORIGINAL |  | STUB-ORIGINAL (archive answer is a stub — not gradeable): 'W |
| 20 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): ARE THERE ANY OTTOMANS F |
| 21 | PASS | 0.88 | [] |
| 22 | PASS | 0.36 | [] |
| 23 | PASS | 1.11 | [] |
| 26 | PASS | 1.02 | [] |
| 27 | PASS | 1.32 | [] |
| 28 | PASS | 1.8 | [] |
| 29 | PASS | 0.73 | [] |
| 30 | PASS | 0.87 | [] |
| 31 | FAIL | 1.76 | ['citation_parity'] |
| 32 | PASS | 1.25 | [] |
| 33 | FAIL | 0.75 | ['structure_parity'] |
| 35 | FAIL | 6.94 | ['structure_parity'] |
| 37 | FAIL | 2.85 | ['structure_parity'] |
| 38 | PASS | 1.66 | [] |
| 39 | PASS | 0.57 | [] |
| 40 | PASS | 0.77 | [] |
| 41 | PASS | 1.05 | [] |
| 42 | PASS | 1.47 | [] |
| 43 | PASS | 1.73 | [] |
| 44 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): master doc please |
| 45 | PASS | 0.43 | [] |
| 46 | PASS | 0.52 | [] |
| 48 | PASS | 0.98 | [] |
| 49 | PASS | 0.42 | [] |
| 50 | PASS | 0.68 | [] |
| 51 | PASS | 0.94 | [] |
| 52 | PASS | 2.27 | [] |
| 53 | PASS | 0.43 | [] |
| 54 | PASS | 0.39 | [] |
| 55 | PASS | 0.31 | [] |
| 56 | PASS | 0.68 | [] |
| 57 | PASS | 1.01 | [] |
| 58 | PASS | 1.12 | [] |
| 59 | PASS | 1.05 | [] |
| 60 | PASS | 0.83 | [] |
| 61 | PASS | 0.79 | [] |
| 62 | FAIL | 2.35 | ['structure_parity'] |
| 63 | PASS | 0.91 | [] |
| 64 | FAIL | 1.41 | ['structure_parity'] |
| 65 | PASS | 0.68 | [] |
| 66 | FAIL | 0.55 | ['structure_parity'] |
| 67 | PASS | 1.1 | [] |
| 68 | PASS | 0.62 | [] |
| 69 | PASS | 1.15 | [] |
| 70 | PASS | 1.8 | [] |
| 71 | FAIL | 4.55 | ['citation_parity', 'structure_parity'] |
| 72 | STUB-ORIGINAL |  | STUB-ORIGINAL (archive answer is a stub — not gradeable): 'T |
| 73 | PASS | 0.96 | [] |
| 74 | PASS | 0.5 | [] |
| 75 | FAIL | 0.41 | ['latency_ok'] |
| 76 | FAIL | 5.8 | ['citation_parity', 'structure_parity'] |
| 77 | PASS | 0.94 | [] |
| 78 | PASS | 0.88 | [] |
| 79 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): master doc please |
| 80 | PASS | 1.67 | [] |
| 81 | PASS | 0.52 | [] |
| 82 | PASS | 0.41 | [] |
| 83 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): master doc please |
| 84 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): master doc please |
| 86 | FAIL | 7.61 | ['structure_parity'] |
| 88 | PASS | 0.63 | [] |
| 90 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): master doc please |
| 91 | PASS | 0.62 | [] |
| 92 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): master doc please |
| 93 | FAIL | 0.61 | ['brand_hygiene', 'structure_parity'] |
| 94 | STUB-ORIGINAL |  | STUB-ORIGINAL (archive answer is a stub — not gradeable): '1 |
| 95 | PASS | 0.68 | [] |
| 96 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): master doc please |
| 97 | PASS | 0.85 | [] |
| 98 | FAIL | 0.82 | ['brand_hygiene', 'citation_parity', 'latency_ok'] |
| 99 | PASS | 1.08 | [] |
| 100 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): master doc please |
| 101 | PASS | 0.75 | [] |
| 103 | PASS | 0.94 | [] |
| 104 | PASS | 1.36 | [] |
| 105 | PASS | 1.26 | [] |
| 106 | PASS | 1.56 | [] |
| 107 | STUB-ORIGINAL |  | STUB-ORIGINAL (archive answer is a stub — not gradeable): 'T |
| 108 | PASS | 0.77 | [] |
| 109 | PASS | 0.35 | [] |
| 110 | PASS | 0.89 | [] |
| 111 | FAIL | 0.89 | ['citation_parity'] |
| 112 | FAIL | 12.74 | ['brand_hygiene', 'structure_parity'] |
| 113 | STUB-ORIGINAL |  | STUB-ORIGINAL (archive answer is a stub — not gradeable): 'W |
| 114 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): remove the circle from t |
| 115 | PASS | 0.93 | [] |
| 116 | PASS | 0.49 | [] |
| 117 | PASS | 0.99 | [] |
| 118 | FAIL | 1.59 | ['structure_parity'] |
| 119 | FAIL | 3.84 | ['latency_ok', 'structure_parity'] |
| 120 | FOLLOWUP-COLD |  | FOLLOWUP-COLD (not gradeable cold): master doc please |
| 121 | PASS | 0.49 | [] |
| 122 | PASS | 3.14 | [] |
| 123 | PASS | 0.92 | [] |
| 124 | STUB-ORIGINAL |  | STUB-ORIGINAL (archive answer is a stub — not gradeable): "M |
| 125 | PASS | 0.59 | [] |
| 126 | PASS | 0.85 | [] |
| 127 | FAIL | 4.05 | ['latency_ok', 'structure_parity'] |
