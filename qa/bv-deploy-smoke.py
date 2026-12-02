#!/usr/bin/env python3
"""
bv-deploy-smoke.py — v423 POST-DEPLOY PARITY SMOKE (extreme-reinforcement layer).

Runs after every gateway deploy (wired into qa/deploy-gateway.sh). Three asks through
the LIVE gateway; the deploy is only considered clean if every gate passes:

  1. concise lane   — 200 + non-empty answer                (outage class)
  2. search lane    — 200 + citations present in the answer  (citation class)
  3. figure-bearing — 200 + concrete figures + no refusal    (evidence-depth class,
                     the Shell "I can't pull the figures" regression)

Exit code 0 = pass, 1 = fail (deploy script surfaces the failure).
"""
import json, os, re, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import prelaunch  # noqa: E402

SB = prelaunch.SB
GW = f"{SB}/functions/v1/gateway-chat"


def ask(tok, content, mode):
    import urllib.request
    body = json.dumps({"messages": [{"role": "user", "content": content}], "mode": mode}).encode()
    req = urllib.request.Request(GW, data=body, method="POST", headers={
        "Authorization": f"Bearer {tok}", "Content-Type": "application/json",
        "origin": "https://www.boundview.com"})
    t0 = time.time()
    with urllib.request.urlopen(req, timeout=120) as r:
        d = json.loads(r.read().decode())
    return d, time.time() - t0


def main():
    tok = prelaunch.mint_token()
    fails = []

    d, _ = ask(tok, "Reply with exactly OK.", "concise")
    txt = str((d.get("choices") or [{}])[0].get("message", {}).get("content", ""))
    if not txt.strip():
        fails.append("concise lane: empty answer")

    d, _ = ask(tok, "what is the latest news on the Federal Reserve interest rate decision", "search")
    txt = str((d.get("choices") or [{}])[0].get("message", {}).get("content", ""))
    if not re.search(r"\[\[?\d+\]?\]?\(https?://|\[\d+\]|\[web:", txt) and "http" not in txt:
        fails.append("search lane: no citations in answer (citation class)")

    d, _ = ask(tok, "what were Apple's latest quarterly revenue and net income", "search")
    txt = str((d.get("choices") or [{}])[0].get("message", {}).get("content", ""))
    if re.search(r"can'?t (pull|verify|get|confirm|retrieve|access)|won'?t guess|unable to (verify|provide)", txt, re.I):
        fails.append("figure probe: REFUSAL detected (evidence-depth class)")
    elif not re.search(r"[$€£]\s?\d|\d+(\.\d+)?\s?(%|percent|billion|million)", txt, re.I):
        fails.append("figure probe: no concrete figures (evidence-depth class)")

    # v429 MODEL-OVERRIDE GATE (owner incident: Qwen3 Coder returned empty responses —
    # the JSON-fallback path broke under stream-during-research). Every deploy now asks
    # with the qwen-coder override and requires real content.
    d, _ = ask(tok, "Reply with exactly OK.", "concise") if False else ({}, 0)
    try:
        import urllib.request as _u
        body = json.dumps({"messages": [{"role": "user", "content": "write a python one-liner to reverse a string"}], "mode": "concise", "stream": True, "model": "qwen-coder"}).encode()
        req = _u.Request(GW, data=body, method="POST", headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json", "origin": "https://www.boundview.com"})
        with _u.urlopen(req, timeout=120) as r:
            txt = b""
            for line in r:
                if line.startswith(b"data: ") and b"[DONE]" not in line:
                    try:
                        dd = json.loads(line[6:])
                        c = (dd.get("choices") or [{}])[0].get("delta", {}).get("content")
                        if c: txt += c.encode()
                    except Exception: pass
        if len(txt.strip()) < 30:
            fails.append("qwen-coder override: empty/thin response (model-override class)")
    except Exception as e:
        fails.append(f"qwen-coder override: {str(e)[:80]}")

    if fails:
        print("[smoke] FAIL — " + "; ".join(fails))
        sys.exit(1)
    print("[smoke] PASS — outage/citation/evidence-depth gates all clean")


if __name__ == "__main__":
    main()
