#!/usr/bin/env python3
"""Category-status table generator + drift guardrail (owner directive 2026-12-07).

The CATEGORY STATUS table in the master completion doc is REGENERATED from
qa/parity-items.json — never hand-edited — with icons derived STRICTLY from the
gospel band law (GREEN >= 90, YELLOW 80-89.9, RED < 80), plus a WTD AVG subtotal
row at the bottom carrying its own band icon.

Usage:
    python3 qa/refresh-category-table.py            # regenerate table in the doc
    python3 qa/refresh-category-table.py --check    # CI mode: exit 1 on drift

This closes the 2026-12-07 defect class: the table had hand-edited icons that
contradicted the band law (API 95 showing yellow), i.e. the "wiring" between
parity-items.json (source of truth) and the doc (frontend) had silently rotted.
The --check mode is wired into qa-gates.yml so it can never rot again.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ITEMS = ROOT / "qa" / "parity-items.json"
DOC = ROOT / "qa-reports" / "parity-master-2026-11-30-v412.md"

# Gospel band law (owner directive 2026-11-21). Icons follow SCORE, never opinion.
def icon_for(score: float) -> str:
    if score >= 90: return "✅"
    if score >= 80: return "🟡"
    return "🔴"

def band_name(score: float) -> str:
    if score >= 90: return "GREEN"
    if score >= 80: return "YELLOW"
    return "RED"

HEADER_RE = re.compile(
    r"(### 🏆 CATEGORY STATUS — G/R/Y ICONS[^\n]*\n\n\| Category \| Status \| Weight \|\n\|---\|---\|---\|\n)(.*?)(\n\n\*\*Icon law)",
    re.S,
)

def build_table(cats, wtd):
    rows = []
    for c in cats:
        rows.append(f"| {c['name']} | {icon_for(c['score'])} {c['score']} | {c['weight']} |")
    rows.append(f"| **WTD AVG** | **{icon_for(wtd)} {round(wtd, 1)}** | **{sum(c['weight'] for c in cats)}** |")
    return "\n".join(rows)

def main() -> int:
    data = json.loads(ITEMS.read_text(encoding="utf-8"))
    cats = data["categories"]
    tw = sum(c["weight"] for c in cats)
    wtd = sum(c["weight"] * c["score"] for c in cats) / tw
    table = build_table(cats, wtd)

    doc = DOC.read_text(encoding="utf-8")
    m = HEADER_RE.search(doc)
    if not m:
        print("FAIL: CATEGORY STATUS table block not found in the master doc")
        return 1
    new_doc = doc[:m.start(2)] + table + doc[m.end(2):]

    if "--check" in sys.argv:
        if m.group(2).strip() == table.strip():
            print("category-table: OK — doc table matches parity-items.json "
                  f"(WTD AVG {round(wtd,1)}%, {band_name(wtd)} band)")
            return 0
        print("FAIL: CATEGORY STATUS table in the master doc is stale vs parity-items.json "
              "(icons, scores, weights, or the WTD AVG subtotal row). "
              "Run: python3 qa/refresh-category-table.py")
        return 1

    # regenerate + self-verify the band law on every row before writing
    bad = [c["name"] for c in cats
           if not re.search(r"\| %s \| %s %d \|" % (re.escape(c["name"]), icon_for(c["score"]), c["score"]), table)]
    if bad:
        print(f"FAIL: band-law self-check failed for {bad}"); return 1
    DOC.write_text(new_doc, encoding="utf-8")
    print(f"category-table: regenerated {len(cats)} rows + WTD AVG subtotal "
          f"({round(wtd,1)}%, {band_name(wtd)} band) into {DOC.name}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
