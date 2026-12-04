#!/usr/bin/env python3
"""csp-header-generate.py — hash-based CSP *header* generator + drift gate for ai.spaincos.com.

The workspace (index.html) already enforces the BV hash-based meta CSP
(qa/csp-hash-check.py gates it). This script covers the OTHER half: the
Content-Security-Policy HEADER served by vercel.json on every route of
ai.spaincos.com, which must pin a sha256 hash of EVERY inline <script> block
and (via 'unsafe-hashes') every inline event-handler attribute in EVERY
served HTML surface (marketing pages, docs, auth interstitial, admin, 404),
with no 'unsafe-inline' in script-src.

The header policy is the union envelope: it must allow everything the
workspace's own (stricter) meta CSP allows, so the two policies can stack on
index.html without breaking the app. Directives mirror the meta CSP; script-src
adds https://cdn.jsdelivr.net (marketing pages load supabase-js statically)
and the full hash set.

Run:
  python3 qa/csp-header-generate.py            # CI gate: exit 1 on drift
  python3 qa/csp-header-generate.py --write    # regenerate into vercel.json

A stale hash means a JS-dead page in every browser, so drift fails the build
instead of production.
"""
import base64, glob, hashlib, json, re, sys

NON_EXEC_TYPES = {"application/json", "application/ld+json", "importmap",
                  "text/template", "text/x-template"}

def sha(code):
    return "'sha256-" + base64.b64encode(hashlib.sha256(code.encode("utf-8")).digest()).decode() + "'"

def collect():
    files = sorted(set(glob.glob("*.html") + glob.glob("*.boundview.html") + glob.glob("*.es.html")))
    blocks, handlers, problems = set(), set(), []
    for f in files:
        h = open(f, encoding="utf-8", errors="replace").read()
        for m in re.finditer(r'<script>([\s\S]*?)</script>', h):
            blocks.add(sha(m.group(1)))
        for m in re.finditer(r'<script([^>]*)>', h):
            attrs = m.group(1)
            if 'src=' in attrs:
                continue
            t = re.search(r'type="([^"]+)"', attrs)
            if attrs and not (t and t.group(1).lower() in NON_EXEC_TYPES):
                problems.append(f"{f}: inline <script> tag with attributes escapes the hash pass: <script{attrs[:60]}>")
        for m in re.finditer(r'\son[a-z]+="([^"]*)"', h):
            handlers.add(sha(m.group(1)))
        for m in re.finditer(r"\son[a-z]+='([^']*)'", h):
            handlers.add(sha(m.group(1)))
        if re.search(r'href="javascript:', h) or re.search(r"href='javascript:", h):
            problems.append(f"{f}: javascript: URL — unhashable under the no-unsafe-inline policy")
    return files, blocks, handlers, problems

def build_csp(blocks, handlers):
    return ("default-src 'self'; "
        "script-src 'self' https://cdn.jsdelivr.net 'unsafe-hashes' " + " ".join(sorted(blocks | handlers)) + "; "
        "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
        "font-src 'self' data: https://frontend-cdn.perplexity.ai https://cdn.jsdelivr.net; "
        "img-src 'self' data: blob: https:; "
        "connect-src 'self' https://bnxermyboeigvwonfrzx.supabase.co "
        "https://geocoding-api.open-meteo.com https://api.open-meteo.com https://www.google.com; "
        "worker-src 'self' blob: https://cdn.jsdelivr.net; "
        "media-src 'self' blob: data: https:; "
        "frame-src https://adscendmedia.com https://*.adscendmedia.com https://ayetstudios.com https://*.ayetstudios.com; "
        "object-src 'none'; base-uri 'none'; form-action 'self'; "
        "frame-ancestors 'none'; upgrade-insecure-requests")

def served_csp():
    v = json.load(open("vercel.json"))
    for r in v.get("routes", []):
        for k, val in (r.get("headers") or {}).items():
            if k == "Content-Security-Policy":
                return val
    sys.exit("FAIL: vercel.json serves no Content-Security-Policy header")

def main():
    files, blocks, handlers, problems = collect()
    if problems:
        for p in problems:
            print("FAIL:", p)
        sys.exit(1)
    want = build_csp(blocks, handlers)
    if "--write" in sys.argv:
        v = json.load(open("vercel.json"))
        done = False
        for r in v.get("routes", []):
            for k in (r.get("headers") or {}):
                if k == "Content-Security-Policy":
                    r["headers"][k] = want
                    done = True
        if not done:
            sys.exit("FAIL: no Content-Security-Policy header found to update")
        json.dump(v, open("vercel.json", "w"), indent=2)
        print(f"wrote CSP header ({len(blocks)} block hashes, {len(handlers)} handler hashes, {len(want)} bytes)")
        return
    served = served_csp()
    if served != want:
        print("FAIL: vercel.json CSP header has drifted from the repo's served HTML.")
        print("      Run:  python3 qa/csp-header-generate.py --write")
        sys.exit(1)
    ss = re.search(r"script-src ([^;]+);", served).group(1)
    assert "unsafe-inline" not in ss, "script-src must not contain 'unsafe-inline'"
    print(f"PASS: header CSP pins {len(blocks)} inline script hash(es) and {len(handlers)} handler hash(es) "
          f"across {len(files)} served HTML surfaces; no unsafe-inline in script-src.")

if __name__ == "__main__":
    main()
