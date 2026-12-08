#!/usr/bin/env python3
"""Build-stamp guardrail (2026-12-08 audit finding: the footer said "build v275" while the
product was at v428 — the stale-tab detector compares build.js to /build.json, and with
neither ever bumped, users were NEVER told "a newer version is available").

    python3 qa/stamp-build.py --bump     # v428 -> v429 in build.js AND build.json
    python3 qa/stamp-build.py --check    # CI: files agree, no brand leak, and a frontend change
                                         #     since the base commit MUST carry a bump

--check's bump rule uses `git diff HEAD^1 HEAD` (the PR merge commit's first parent is the base),
and is skipped when there is no parent (shallow clone) or the event isn't a PR (HEAD^2 absent).
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JS, JSON_F = ROOT / "build.js", ROOT / "build.json"
FRONTEND = ("index.html", "modules/", "sw.js", "style.css", "showcase.css")

def cur():
    m = re.search(r'window\.BUILD = "v(\d+)"', JS.read_text(encoding="utf-8"))
    return int(m.group(1)) if m else None

def write(n):
    JS.write_text(f'window.BUILD = "v{n}";\nconsole.log("[app] build " + window.BUILD);\n', encoding="utf-8")
    JSON_F.write_text(json.dumps({"build": f"v{n}", "version": f"v{n}"}, indent=2) + "\n", encoding="utf-8")

def git(*a):
    return subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True)

def main():
    if "--bump" in sys.argv:
        n = (cur() or 0) + 1; write(n); print(f"build stamp -> v{n}"); return 0
    n = cur(); fails = []
    if n is None: fails.append("build.js has no window.BUILD = \"vN\"")
    try:
        j = json.loads(JSON_F.read_text(encoding="utf-8"))
        if j.get("build") != f"v{n}": fails.append(f"build.json {j.get('build')} != build.js v{n}")
    except Exception as e: fails.append(f"build.json unreadable: {e}")
    if "spaincos" in JS.read_text(encoding="utf-8").lower(): fails.append("build.js leaks a spaincos string on the BoundView domain")
    # bump rule: PR merge commit only (two parents)
    if git("rev-parse", "--verify", "-q", "HEAD^2").returncode == 0 and git("rev-parse", "--verify", "-q", "HEAD^1").returncode == 0:
        changed = git("diff", "--name-only", "HEAD^1", "HEAD").stdout.split()
        fe = [f for f in changed if f.startswith(FRONTEND)]
        if fe and not ({"build.js", "build.json"} & set(changed)):
            fails.append("frontend changed (" + ", ".join(fe[:3]) + ") without a build stamp bump — run: python3 qa/stamp-build.py --bump")
    if fails:
        print("FAIL: " + "; ".join(fails)); return 1
    print(f"build-stamp: OK (v{n}, build.js == build.json)"); return 0

if __name__ == "__main__":
    sys.exit(main())
