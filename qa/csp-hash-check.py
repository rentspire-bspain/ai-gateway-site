#!/usr/bin/env python3
"""csp-hash-check — v241 permanent guard.

ROOT CAUSE this closes (owner incident 2026-11-15 night #7, "login broken, dark
theme, buttons dead"): the site's CSP pins a sha256 hash of EVERY inline
<script> block. Any edit to an inline script (auth fixes, features, anything)
silently invalidates the hash, and every browser then refuses to execute the
ENTIRE app script — login dead, theme defaults dark, buttons dead. The page
still loads (HTML renders), so grep-style checks pass while the app is broken.

This check recomputes the hash of every inline script block in index.html and
fails (exit 1) unless every one matches the CSP. Run it in CI on every PR and
after every deploy. It needs no network access.
"""
import base64
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HTML = ROOT / "index.html"


def syntax_gate(blocks) -> bool:
    """v413 REGRESSION GATE (incident 2026-11-30: a v412 edit ate a closing brace and
    shipped a syntax error to production, killing every button on the site). Hash
    equality alone proved nothing — the hash was recomputed over the BROKEN script.
    Every inline block must also pass node --check."""
    import subprocess, tempfile, os
    for i, block in enumerate(blocks):
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as tf:
            tf.write(block)
            path = tf.name
        try:
            r = subprocess.run(["node", "--check", path], capture_output=True, text=True)
            if r.returncode != 0:
                print(f"inline block {i}: SYNTAX ERROR")
                print(r.stderr[:400])
                print("FAIL: inline script has a syntax error — the app is JS-dead in every browser.")
                return False
            print(f"inline block {i}: syntax OK")
        finally:
            os.unlink(path)
    return True


def modules_syntax_gate() -> bool:
    """Every modules/*.js must pass node --check (any syntax error fails the gate)."""
    import subprocess
    files = sorted((ROOT / "modules").glob("*.js"))
    bad = 0
    for f in files:
        r = subprocess.run(["node", "--check", str(f)], capture_output=True, text=True)
        if r.returncode != 0:
            bad += 1
            print(f"module {f.name}: SYNTAX ERROR")
            print(r.stderr[:400])
    if bad:
        print(f"FAIL: {bad} modules/*.js file(s) have syntax errors.")
        return False
    print(f"modules: {len(files)} files syntax OK")
    return True


def main() -> int:
    html = HTML.read_text(encoding="utf-8")
    csp_m = re.search(r'Content-Security-Policy" content="([^"]+)"', html)
    if not csp_m:
        print("FAIL: no CSP meta tag found")
        return 1
    # v391 HARDENING (post-incident 2026-11-29: a hash appended to the wrong CSP directive
    # — form-action instead of script-src — passed the old "anywhere in the policy" check
    # and JS-killed the app in production for ~40 minutes). The gate now checks the
    # script-src directive specifically.
    script_src_m = re.search(r"script-src ([^;]+)", csp_m.group(1))
    if not script_src_m:
        print("FAIL: no script-src directive in CSP")
        return 1
    hashes = set(re.findall(r"'sha256-([^']+)'", script_src_m.group(1)))
    blocks = re.findall(r"<script>(.*?)</script>", html, re.S)
    if not syntax_gate(blocks):
        return 1
    if not modules_syntax_gate():
        return 1
    if not blocks:
        print("FAIL: no inline script blocks found")
        return 1
    bad = 0
    for i, b in enumerate(blocks):
        h = base64.b64encode(hashlib.sha256(b.encode()).digest()).decode()
        ok = h in hashes
        print(f"inline block {i}: {'OK' if ok else 'HASH MISMATCH'} (len={len(b)}, sha256={h[:16]}...)")
        if not ok:
            bad += 1
    if bad:
        print(f"FAIL: {bad} inline script block(s) do not match the CSP — the app is JS-dead in every browser.")
        print("     Fix: recompute the hash and update the CSP meta tag (see qa/csp-hash-check.py docstring).")
        return 1
    print(f"PASS: all {len(blocks)} inline script blocks match the CSP hashes.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
