#!/usr/bin/env python3
"""Free launch gate (owner, 2026-12-28): nothing is sold, so no BoundView surface may show a price, a plan to buy,
a trial or an upgrade prompt. When paid plans return, replace this with a single-source price check against pricing.json."""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = ["index.html", "pricing", "billing-guide", "refund", "compare", "features", "help", "quickstart", "support", "changelog"]
SELLING = re.compile(r"\$\s?\d+(\.\d+)?\s*(/|per )\s*(mo\b|month|seat)|Subscribe</|data-plan=|free trial|\bUpgrade</|· Upgrade|unlocks Council", re.I)


def main():
    data = json.loads((ROOT / "pricing.json").read_text())
    bad = [] if data.get("free_launch") is True and data.get("plans") == [] else ["pricing.json does not say free launch"]
    files = [ROOT / (p if "." in p else f"{p}.boundview.html") for p in PAGES]
    for f in files + sorted((ROOT / "modules").glob("*.js")):
        if f.name.endswith(".test.js"):
            continue
        for n, line in enumerate(f.read_text().splitlines(), 1):
            m = SELLING.search(line)
            # compare.boundview.html lists what other products charge
            if m and not (f.name == "compare.boundview.html" and "Free–$20" in line and "$8" not in line):
                bad.append(f"{f.name}:{n}: {line.strip()[max(0, m.start() - 40):][:100]}")
    for b in bad:
        print("FAIL:", b)
    print("free-launch gate:", "FAIL" if bad else "PASS")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
