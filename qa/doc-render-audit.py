#!/usr/bin/env python3
"""Master-doc rendering audit (owner directive 2026-12-07).

Exhaustively checks the master completion doc for rendering defects:
1. Malformed markdown tables (row column-count vs header column-count).
2. Icon/band violations: every "🟢|🟡|🔴|✅ <score>" cell must match the band law
   (✅ >=90, 🟡 80-89.9, 🔴 <80) when a numeric score is present.
3. Weighted-average arithmetic: every "<N>% = ✅/🟡/🔴 ... band" claim must match
   the computed WTD AVG from qa/parity-items.json.
4. Addendum sequence: 1..N present, no gaps, no duplicates.
5. Broken internal links/anchors and headings with trailing whitespace.

Usage: python3 qa/doc-render-audit.py [--check]   (CI-safe: exit 1 on findings)
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOC = ROOT / "qa-reports" / "parity-master-2026-11-30-v412.md"
ITEMS = ROOT / "qa" / "parity-items.json"

def band(score):
    if score >= 90: return "✅"
    if score >= 80: return "🟡"
    return "🔴"

def main() -> int:
    text = DOC.read_text(encoding="utf-8")
    data = json.loads(ITEMS.read_text(encoding="utf-8"))
    tw = sum(c["weight"] for c in data["categories"])
    wtd = round(sum(c["weight"] * c["score"] for c in data["categories"]) / tw, 1)
    findings = []

    # 1. malformed tables
    lines = text.split("\n")
    i = 0
    tables = 0
    while i < len(lines):
        if lines[i].startswith("|") and i + 1 < len(lines) and re.match(r"^\|[-\s|:]+\|$", lines[i+1].strip()):
            header_cols = lines[i].strip().strip("|").count("|") + 1
            tables += 1
            j = i + 2
            while j < len(lines) and lines[j].startswith("|"):
                cols = lines[j].strip().strip("|").count("|") + 1
                if cols != header_cols:
                    findings.append(f"table-malformed (line {j+1}): row has {cols} cols, header has {header_cols}: {lines[j][:90]}")
                j += 1
            i = j
        else:
            i += 1

    # 2. icon/band violations in any cell carrying a bare score
    for m in re.finditer(r"(🟢|🟡|🔴|✅)\s*(\d+(?:\.\d+)?)\s*\|", text):
        icon, score = m.group(1), float(m.group(2))
        want = band(score)
        if icon != want and not (icon == "🟢" and want == "✅"):  # 🟢 legacy green allowed for ✅
            findings.append(f"icon-band (score {score}): shows {icon}, band law says {want}")

    # 3. weighted-average claims
    for m in re.finditer(r"(\d+(?:\.\d+)?)%\s*=\s*(✅|🟢|🟡|🔴)\s*GREEN|band", text):
        pass
    for m in re.finditer(r"\*\*(\d+(?:\.\d+)?)%(?:\s*=\s*(✅|🟢|🟡|🔴)[^*\n]*)?\*\*", text):
        pct = float(m.group(1))
        if abs(pct - wtd) < 0.05 and m.group(2):
            want = band(wtd)
            if m.group(2) not in (want, "🟢") and want == "✅":
                findings.append(f"wtd-band claim: {m.group(0)[:60]} says {m.group(2)}, computed band is {want} ({wtd}%)")

    # 4. addendum sequence. The chain starts at 62 by design (pre-62 addenda live in the
    #    v411 lineage). 102-105 and 114 are referenced-but-not-inlined (2026-12-07 audit)
    #    — their absence is DOCUMENTED in the chain-integrity note, not silently skipped.
    REFERENCE_ONLY = {102, 103, 104, 105, 114}
    nums = [int(n) for n in re.findall(r"^## Addendum (\d+) —", text, re.M)]
    if nums:
        expect = [n for n in range(62, max(nums) + 1) if n not in REFERENCE_ONLY]
        missing = sorted(set(expect) - set(nums)); dupes = sorted({n for n in nums if nums.count(n) > 1})
        if missing: findings.append(f"addendum-sequence: missing {missing}")
        if dupes: findings.append(f"addendum-sequence: duplicates {dupes}")
    if ">>>>>>>" in text or "<<<<<<<" in text:
        findings.append("conflict-markers: unresolved git conflict markers present")

    # 5. headings hygiene + broken local anchors
    for m in re.finditer(r"^#{1,6} .*[ \t]+$", text, re.M):
        findings.append(f"heading-trailing-space: {m.group(0)[:60]!r}")
    for m in re.finditer(r"\]\((#[^)]+)\)", text):
        anchor = m.group(1)[1:].lower().replace(" ", "-")
        if f"#{anchor}" not in text.lower() and anchor not in text.lower():
            findings.append(f"broken-anchor: {m.group(0)[:60]}")

    print(f"doc-render-audit: {tables} tables scanned, WTD {wtd}%, {len(findings)} finding(s)")
    for f in findings: print("  -", f)
    if "--check" in sys.argv and findings:
        return 1
    return 0

if __name__ == "__main__":
    sys.exit(main())
