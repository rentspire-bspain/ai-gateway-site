#!/usr/bin/env python3
"""
visual-compare.py — A5 visual comparison suite (BoundView vs Perplexity, side by side).

For each prompt: (a) streams the ask through gateway-chat (waits for [DONE]; honours the
`revision` event like bv-parity-replay.py), (b) renders the final answer as a standalone
HTML page and screenshots it with a LOCAL headless Chromium (Playwright), and
(c) writes qa-reports/visual/<date>/ with per-prompt files and a side-by-side index.html
whose right-hand slot is a drop-in for owner-recorded Perplexity captures.

HONEST LIMITS
  * The screenshot is of a faithful RENDER of the answer markdown + source list in a neutral
    reader template — NOT of the live ai.spaincos.com chat UI (no login flow is automated).
    browser-service/ is text-only (README: "no screenshots are ever returned") so it is not used.
  * Perplexity is never contacted. Drop captures into <outdir>/perplexity/<id>.(png|jpg|jpeg|webp|pdf);
    run `--reindex <outdir>` to rebuild index.html (and pixel-diff stats when both are PNG/JPG).

PROMPT SOURCES (--prompts)
  eval        eval/questions.json (40 public Q/A, default)
  <file.json> list of strings or {id, q|prompt}; e.g. an export of the 100-prompt parity set
              (the parity-replay sample itself lives in messages_archive and needs DB access;
               this script deliberately does not touch the management API).

Usage:
  python3 qa/visual-compare.py --n 10 [--seed 1] [--prompts eval|file.json] [--out DIR]
  python3 qa/visual-compare.py --reindex qa-reports/visual/2026-12-04
"""
import argparse, datetime, html, json, os, random, sys, time, urllib.request, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import prelaunch  # noqa: E402

SB = prelaunch.SB
WALL_CAP, BYTE_CAP = 300, 5 * 1024 * 1024
PX_EXT = (".png", ".jpg", ".jpeg", ".webp")

# ---------------- prompts ----------------
def load_prompts(spec):
    if spec == "eval":
        path = os.path.join(REPO, "eval", "questions.json")
    else:
        path = spec
    raw = json.load(open(path))
    out = []
    for i, r in enumerate(raw):
        if isinstance(r, str):
            out.append({"id": f"P{i+1:03d}", "q": r})
        else:
            q = r.get("q") or r.get("prompt") or r.get("content")
            if q:
                out.append({"id": str(r.get("id") or f"P{i+1:03d}"), "q": q})
    return out

# ---------------- BoundView ask ----------------
def ask(tok, prompt):
    t0 = time.time()
    body = json.dumps({"messages": [{"role": "user", "content": prompt}], "purpose": "general",
                       "mode": "concise", "stream": True, "origin_host": "boundview.com"}).encode()
    req = urllib.request.Request(f"{SB}/functions/v1/gateway-chat", body,
        {"Authorization": f"Bearer {tok}", "Origin": "https://boundview.com",
         "apikey": prelaunch.ANON, "content-type": "application/json"})
    res = {"answer": "", "sources": [], "ttfb": None, "dt": None, "done": False, "error": None}
    try:
        r = urllib.request.urlopen(req, timeout=240)
    except urllib.error.HTTPError as e:
        res.update(error=f"HTTP {e.code}", dt=round(time.time() - t0, 1)); return res
    except Exception as e:
        res.update(error=str(e)[:120], dt=round(time.time() - t0, 1)); return res
    parts, seen = [], 0
    try:
        for line in r:
            seen += len(line)
            if seen > BYTE_CAP or time.time() - t0 > WALL_CAP:
                res["error"] = "stream_overrun"; r.close(); break
            if not line.startswith(b"data: "):
                continue
            p = line[6:].strip()
            if p == b"[DONE]":
                res["done"] = True; break
            try:
                d = json.loads(p)
            except Exception:
                continue
            if isinstance(d.get("revision"), str) and d["revision"]:
                parts = [d["revision"]]; continue
            c = ((d.get("choices") or [{}])[0].get("delta") or {}).get("content") or ""
            if c:
                if res["ttfb"] is None: res["ttfb"] = round(time.time() - t0, 1)
                parts.append(c)
            sl = d.get("sources") or d.get("search_results")
            if isinstance(sl, list) and len(sl) >= len(res["sources"]):
                res["sources"] = sl
    except Exception as e:
        res["error"] = f"stream: {str(e)[:100]}"
    res["answer"] = "".join(parts); res["dt"] = round(time.time() - t0, 1)
    if not res["done"] and not res["error"]:
        res["error"] = "no [DONE]"
    return res

# ---------------- render ----------------
CSS = """body{margin:0;background:#fff;color:#1b1b1b;font:16px/1.6 -apple-system,Segoe UI,Helvetica,Arial,sans-serif}
.w{max-width:760px;margin:0 auto;padding:28px 24px 40px}h1.q{font-size:22px;line-height:1.3;margin:0 0 18px;font-weight:600}
.lab{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#6b7280;margin-bottom:6px}
h1,h2,h3{line-height:1.3}table{border-collapse:collapse;margin:12px 0}td,th{border:1px solid #d1d5db;padding:5px 9px}
code{background:#f3f4f6;padding:1px 4px;border-radius:3px}pre{background:#f3f4f6;padding:10px;overflow:auto;border-radius:6px}
pre code{background:none}.src{margin-top:22px;border-top:1px solid #e5e7eb;padding-top:12px;font-size:13px;color:#374151}
.src li{margin:2px 0;word-break:break-all}.meta{font-size:12px;color:#6b7280;margin-top:18px}a{color:#0b5cad}"""

def md_html(text):
    try:
        from markdown_it import MarkdownIt
        return MarkdownIt("commonmark", {"html": False}).enable("table").render(text)
    except Exception:
        return "<pre>" + html.escape(text) + "</pre>"

def page(item, res):
    srcs = ""
    if res["sources"]:
        li = []
        for i, s in enumerate(res["sources"], 1):
            u = s.get("url") if isinstance(s, dict) else str(s)
            t = (s.get("title") if isinstance(s, dict) else "") or u
            li.append(f'<li>[{i}] {html.escape(str(t))[:110]} &mdash; {html.escape(str(u))[:120]}</li>')
        srcs = f'<div class="src"><div class="lab">Sources ({len(li)})</div><ol style="list-style:none;padding:0">{"".join(li)}</ol></div>'
    meta = f'BoundView &middot; ttfb {res["ttfb"]}s &middot; total {res["dt"]}s &middot; {len(res["answer"])} chars'
    if res["error"]: meta += f' &middot; <b>{html.escape(res["error"])}</b>'
    return (f'<!doctype html><meta charset="utf-8"><style>{CSS}</style><div class="w">'
            f'<div class="lab">{html.escape(item["id"])}</div><h1 class="q">{html.escape(item["q"])}</h1>'
            f'{md_html(res["answer"] or "_(empty answer)_")}{srcs}<div class="meta">{meta}</div></div>')

def screenshots(jobs):
    """jobs: [(html_path, png_path)] -> {png_path: error|None}"""
    out = {}
    try:
        from playwright.sync_api import sync_playwright
    except Exception as e:
        return {p: f"playwright unavailable: {e}" for _, p in jobs}
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={"width": 900, "height": 1000})
        for h, p in jobs:
            try:
                pg.goto("file://" + os.path.abspath(h)); pg.screenshot(path=p, full_page=True); out[p] = None
            except Exception as e:
                out[p] = str(e)[:150]
        b.close()
    return out

# ---------------- index + diff ----------------
def find_pplx(outdir, pid):
    for ext in PX_EXT + (".pdf",):
        f = os.path.join(outdir, "perplexity", pid + ext)
        if os.path.exists(f): return f
    return None

def pixel_diff(a, b):
    """Coarse structural diff (needs Pillow): % differing pixels after resizing b to a's width, over the shared height."""
    try:
        from PIL import Image, ImageChops
        A = Image.open(a).convert("L"); B = Image.open(b).convert("L")
        B = B.resize((A.width, max(1, int(B.height * A.width / B.width))))
        h = min(A.height, B.height); d = ImageChops.difference(A.crop((0, 0, A.width, h)), B.crop((0, 0, A.width, h)))
        px = d.point(lambda v: 255 if v > 40 else 0).histogram()[255]
        return round(100 * px / (A.width * h), 1), round(B.height / A.height, 2)
    except Exception:
        return None

def write_index(outdir, items, meta):
    rows, got = [], 0
    for it in items:
        pid = it["id"]; bv = it.get("png")
        pf = find_pplx(outdir, pid)
        if pf: got += 1
        if pf and pf.endswith(".pdf"):
            pcell = f'<a href="perplexity/{os.path.basename(pf)}">PDF capture</a> (open to compare)'
        elif pf:
            pcell = f'<a href="perplexity/{os.path.basename(pf)}"><img src="perplexity/{os.path.basename(pf)}"></a>'
        else:
            pcell = f'<div class="slot">Drop Perplexity capture here:<br><code>perplexity/{pid}.png</code></div>'
        dstat = ""
        if pf and bv and not pf.endswith(".pdf"):
            pd = pixel_diff(os.path.join(outdir, bv), pf)
            if pd: dstat = f'<div class="d">diff: {pd[0]}% px differ &middot; height ratio (PPLX/BV) {pd[1]}</div>'
        bcell = (f'<a href="{bv}"><img src="{bv}"></a>' if bv else '<div class="slot">no screenshot</div>')
        st = it.get("error") or "ok"
        rows.append(f'<tr><td colspan="2" class="q"><b>{html.escape(pid)}</b> {html.escape(it["q"][:300])}'
                    f' <span class="s {"bad" if st!="ok" else ""}">[{html.escape(st)}; {it.get("chars",0)} chars, {it.get("srcs",0)} src, {it.get("dt")}s]</span> {dstat}</td></tr>'
                    f'<tr><td>{bcell}</td><td>{pcell}</td></tr>')
    doc = (f'<!doctype html><meta charset="utf-8"><title>Visual compare {meta["date"]}</title><style>'
           'body{font:14px system-ui;margin:16px;background:#f5f5f5}table{width:100%;table-layout:fixed;border-collapse:collapse;background:#fff}'
           'td{vertical-align:top;border:1px solid #ddd;padding:6px;width:50%}td.q{background:#eef2f7}img{width:100%;border:1px solid #eee}'
           '.slot{border:2px dashed #bbb;padding:40px 10px;text-align:center;color:#777}.s{color:#555;font-size:12px}.bad{color:#b00}.d{font-size:12px;color:#046}'
           f'</style><h2>BoundView vs Perplexity &mdash; {meta["date"]}</h2>'
           f'<p>{len(items)} prompts &middot; Perplexity captures supplied: {got}/{len(items)} &middot; BoundView render = answer markdown in a neutral template (not the live chat UI). '
           f'Header columns: left BoundView, right Perplexity.</p>'
           f'<table><tr><th>BoundView (auto)</th><th>Perplexity (owner drop-in)</th></tr>{"".join(rows)}</table>')
    open(os.path.join(outdir, "index.html"), "w").write(doc)
    return got

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--n", type=int, default=10); ap.add_argument("--seed", type=int, default=20261204)
    ap.add_argument("--prompts", default="eval"); ap.add_argument("--only", default="")
    ap.add_argument("--out", default=""); ap.add_argument("--reindex", default="")
    a = ap.parse_args()
    if a.reindex:
        d = a.reindex; m = json.load(open(os.path.join(d, "results.json")))
        print("perplexity captures:", write_index(d, m["items"], m)); return 0
    date = datetime.date.today().isoformat()
    outdir = a.out or os.path.join(REPO, "qa-reports", "visual", date)
    os.makedirs(os.path.join(outdir, "perplexity"), exist_ok=True)
    ps = load_prompts(a.prompts)
    if a.only: ps = [p for p in ps if p["id"] in a.only.split(",")]
    else: random.Random(a.seed).shuffle(ps); ps = ps[:a.n]
    tok = prelaunch.mint_token()
    if not tok: print("cannot mint eval-bot token"); return 2
    items, jobs = [], []
    for p in ps:
        print(f"[{p['id']}] asking…", flush=True)
        res = ask(tok, p["q"])
        base = os.path.join(outdir, p["id"])
        open(base + ".md", "w").write(res["answer"])
        json.dump(res, open(base + ".json", "w"), indent=1)
        open(base + ".html", "w").write(page(p, res))
        jobs.append((base + ".html", base + ".png"))
        items.append({**p, "error": res["error"], "chars": len(res["answer"]), "srcs": len(res["sources"]),
                      "dt": res["dt"], "ttfb": res["ttfb"], "png": p["id"] + ".png"})
        print(f"   {res['error'] or 'ok'} {res['dt']}s {len(res['answer'])}ch {len(res['sources'])}src", flush=True)
    errs = screenshots(jobs)
    for it in items:
        e = errs.get(os.path.join(outdir, it["png"]))
        if e: it["png"] = None; it["error"] = (it["error"] or "") + f" screenshot: {e}"
    meta = {"date": date, "prompts": a.prompts, "seed": a.seed, "items": items}
    json.dump(meta, open(os.path.join(outdir, "results.json"), "w"), indent=1)
    write_index(outdir, items, meta)
    print("index:", os.path.join(outdir, "index.html"))
    return 0 if all(not i["error"] for i in items) else 1

if __name__ == "__main__":
    sys.exit(main())
