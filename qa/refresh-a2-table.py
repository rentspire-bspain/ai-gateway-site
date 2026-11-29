#!/usr/bin/env python3
"""A2 benchmark-table refresh (Gospel rules 1, 6, 7 — owner directive 2026-11-28).

Computes the A2 table STRICTLY from the archived row-by-row round JSONLs:
score = count(verdict == "correct") / n, per file, classified in-request vs async
by the row `mode` field. Never hand-summed; emits the markdown for the doc.

Usage: python3 qa/refresh-a2-table.py
"""
import json, glob, os, sys

ROOT = os.path.join(os.path.dirname(__file__), "..")
CONFIRM = os.path.join(ROOT, "qa-private", "bench", "results-v282-confirm")

GOSPEL_BENCHES = ["simpleqa", "frames", "dsqa", "browsecomp"]
# Noise floors as codified in qa/BENCHMARK_GOSPEL.md (95% binomial, strict grading)
NOISE = {"simpleqa": "±2% (n=100)", "frames": "±4.3% (n=100)", "dsqa": "±5% (n=100)", "browsecomp": "±4.7% (n=100)"}

def score(path):
    rows = [json.loads(l) for l in open(path)]
    n = len(rows)
    c = sum(1 for r in rows if r.get("verdict") == "correct")
    return c, n, round(100.0 * c / n, 1) if n else 0.0

def main():
    out = {}
    for b in GOSPEL_BENCHES:
        sync = os.path.join(CONFIRM, f"{b}-v282.jsonl")
        asy = os.path.join(CONFIRM, f"{b}-v282-async.jsonl")
        entry = {}
        if os.path.exists(sync):
            c, n, s = score(sync); entry["sync"] = (c, n, s)
        if os.path.exists(asy):
            c, n, s = score(asy); entry["async"] = (c, n, s)
        # verify async rows are actually async-tagged
        if "async" in entry:
            rows = [json.loads(l) for l in open(asy)]
            assert all(r.get("mode") == "async-deep" for r in rows), f"{b}: async file has non-async rows"
        out[b] = entry
    for b, e in out.items():
        line = f"{b}:"
        for k in ("sync", "async"):
            if k in e:
                c, n, s = e[k]; line += f"  {k} {c}/{n} = {s}%"
        print(line)

    def cell(b):
        e = out[b]
        s = e.get("sync"); a = e.get("async")
        if a and s and a[2] != s[2]:
            return f"{s[2]} in-request · **{a[2]} async**", f"n={s[1]}; noise {NOISE[b]}; async-deep mode"
        val = (s or a)
        return f"**{val[2]}**", f"n={val[1]}; noise {NOISE[b]}"

    rows = []
    for b in GOSPEL_BENCHES:
        sc, note = cell(b)
        rows.append((b.capitalize() if b != "dsqa" else "DSQA", sc, note))
    print("\n| Benchmark | Score (v282, strict) | Note |")
    print("|---|---|---|")
    for name, sc, note in rows:
        print(f"| {name} | {sc} | {note} |")

if __name__ == "__main__":
    main()
