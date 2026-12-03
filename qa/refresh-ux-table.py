#!/usr/bin/env python3
"""Regenerate the Part E item-table rows in the master completion doc from
qa/ux-items.json (single source of truth). Rewrites the 7 per-app status icon
cells and the evidence cell of every `| U-... |` row. Computed, never hand-edited:
python3 qa/refresh-ux-table.py
"""
import json, re, sys

REG = "qa/ux-items.json"
DOC = "qa-reports/parity-master-completion-2026-11-17.md"
APPS = ["BV", "TT", "AG", "GH", "ST", "CT", "DG"]
ICON = {"G": "✅", "Y": "🟡", "R": "🔴", "U": "⚪", "-": "—"}


def latest_notes(item, k=2):
    """Return up to k (app, batch, text) tuples, newest batches first."""
    out = []
    for app, txt in (item.get("notes") or {}).items():
        if not isinstance(txt, str):
            continue
        m = re.search(r"\[batch (\d+)", txt)
        b = int(m.group(1)) if m else 0
        out.append((b, app, txt))
    out.sort(reverse=True)
    return [(a, b, t) for b, a, t in out[:k]]


def evidence_rollup(item, orig):
    nts = latest_notes(item)
    if not nts:
        return orig
    parts = []
    for app, b, t in nts:
        t = re.sub(r"^\[batch \d+(, [0-9-]+)?\]\s*", "", t)
        t = t[0:220].rstrip() + ("…" if len(t) > 220 else "")
        parts.append(f"{app} [b{b}]: {t}")
    return " · ".join(parts)


def main():
    reg = json.load(open(REG))
    byid = {it["id"]: it for it in reg["items"]}
    doc = open(DOC).read().split("\n")
    changed = 0
    for i, line in enumerate(doc):
        m = re.match(r"^\| ((?:U-[A-Z]+-\d+)|[A-Z]{2}[A-Z0-9-]*\d+) \|", line)
        if not m:
            continue
        it = byid.get(m.group(1))
        if not it:
            continue
        cells = line.split(" | ")
        # Two row layouts:
        # portfolio (U-*): | ID | check | benchmark | W·IRCM | 7 app icons | evidence | fix |
        # app-specific:     | ID | app | check | benchmark | W·IRCM | icon | evidence | fix |
        def strike(text, on):
            """Owner standing directive: fully-green rows are struck through (done at a glance)."""
            t = text.strip()
            core = t[2:-2] if t.startswith("~~") and t.endswith("~~") else t
            return ("~~" + core + "~~") if on else core

        if len(cells) >= 13 and it["id"].startswith("U-"):
            for j, app in enumerate(APPS):
                st = it["status"].get(app, "-")
                cells[4 + j] = ICON.get(st, "—")
            cells[11] = evidence_rollup(it, cells[11])
            all_green = all(it["status"].get(a, "-") in ("G", "-") for a in APPS)
            cells[1] = strike(cells[1], all_green)
        elif len(cells) >= 8:
            app = next(iter(it["status"]))
            st = it["status"].get(app, "-")
            cells[5] = ICON.get(st, "—")
            if it.get("notes"):
                cells[6] = evidence_rollup(it, cells[6])
            all_green = all(v in ("G", "-") for v in it["status"].values())
            cells[2] = strike(cells[2], all_green)
        else:
            continue
        new = " | ".join(cells)
        if new != line:
            changed += 1
        doc[i] = new
    open(DOC, "w").write("\n".join(doc))
    print(f"refresh-ux-table: {changed} rows updated from register v{reg['version']}")


if __name__ == "__main__":
    main()
