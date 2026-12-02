#!/usr/bin/env python3
"""
bv-model-matrix.py — v430 FULL MODEL-FLEET VERIFICATION (owner directive 2026-12-02:
"PROVE every single model, routing, orchestrator is working, ironclad, reproducible").

Tests EVERY client-selectable model override PLUS the Auto router, through the LIVE
gateway, in streaming mode (the production code path), and asserts REAL content.
Also tests the routing purposes behind Auto (general/coding/reasoning) via free-text
probes. Any model returning empty/thin content, an error frame, or a dead stream
FAILS its row. Exit 1 on any failure — wired into the deploy smoke contract.
"""
import json, os, re, sys, time
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import prelaunch  # noqa: E402

GW = f"{prelaunch.SB}/functions/v1/gateway-chat"

# every <option value> in the client model selector (index.html), plus auto
MODELS = [
    ("auto (router)", None),
    ("glm-5.3", "glm-5.3"),
    ("gpt-oss-120b", "gpt-oss-120b"),
    ("llama-4-maverick", "llama-4-maverick"),
    ("gemma-4-31b", "gemma-4-31b"),
    ("qwen-coder", "qwen-coder"),
    ("venice-uncensored", "venice-uncensored"),
    ("dolphin-uncensored-24b", "dolphin-uncensored-24b"),
    ("deepseek-v4.1-flash (direct)", "deepseek/deepseek-v4.1-flash-1017"),
    ("kimi-k3.1-pro (direct)", "moonshotai/kimi-k3.1-pro"),
]

# routing probes: (label, prompt, must-contain regex)
ROUTING = [
    ("coding route (Auto)", "write a bash one-liner to find the largest file in a directory", r"find|du "),
    ("general route (Auto)", "who wrote the novel 1984", r"Orwell"),
    ("reasoning route (Auto)", "if a train travels 120 miles in 90 minutes what is its speed in mph", r"80"),
]


def ask_stream(tok, prompt, model=None, mode="concise", timeout=120):
    body = {"messages": [{"role": "user", "content": prompt}], "mode": mode, "stream": True}
    if model:
        body["model"] = model
    req = urllib.request.Request(GW, data=json.dumps(body).encode(), method="POST", headers={
        "Authorization": f"Bearer {tok}", "Content-Type": "application/json", "origin": "https://www.boundview.com"})
    t0 = time.time()
    r = urllib.request.urlopen(req, timeout=timeout)
    parts, err = [], None
    for line in r:
        if not line.startswith(b"data: "):
            continue
        p = line[6:].strip()
        if p == b"[DONE]":
            break
        try:
            d = json.loads(p)
            if d.get("error"):
                err = str(d["error"])[:120]
            c = (d.get("choices") or [{}])[0].get("delta", {}).get("content")
            if c:
                parts.append(c)
        except Exception:
            pass
    return "".join(parts), err, time.time() - t0


def main():
    tok = prelaunch.mint_token()
    fails = 0
    print(f"{'model':<30} {'chars':>6} {'secs':>6} status")
    print("-" * 60)
    for label, model in MODELS:
        try:
            txt, err, dt = ask_stream(tok, "In one short paragraph: what is the capital of France and its approximate population?", model)
            ok = len(txt.strip()) > 50 and not err
            mark = "PASS" if ok else "FAIL"
            if not ok:
                fails += 1
                print(f"{label:<30} {len(txt):>6} {dt:>5.1f}s FAIL — {err or 'empty/thin response'}")
            else:
                print(f"{label:<30} {len(txt):>6} {dt:>5.1f}s PASS")
        except Exception as e:
            fails += 1
            print(f"{label:<30} {'—':>6} {'—':>6} FAIL — {str(e)[:100]}")
    print("-" * 60)
    for label, prompt, pat in ROUTING:
        try:
            txt, err, dt = ask_stream(tok, prompt, None)
            ok = re.search(pat, txt, re.I) and not err
            mark = "PASS" if ok else "FAIL"
            if not ok:
                fails += 1
            print(f"{label:<30} {len(txt):>6} {dt:>5.1f} {'PASS' if ok else 'FAIL — pattern not found: ' + pat}")
        except Exception as e:
            fails += 1
            print(f"{label:<30} FAIL — {str(e)[:100]}")
    print("-" * 60)
    print(f"MODEL MATRIX: {'ALL PASS' if fails == 0 else f'{fails} FAILURE(S)'}")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
