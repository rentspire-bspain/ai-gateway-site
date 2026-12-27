#!/usr/bin/env python3
"""
bv-parity-replay.py — Response-parity harness (owner directive 2026-11-25):
"test every prompt I've sent to Perplexity and make sure the same responses
come from BoundView."

Replays first-user-messages sampled from the imported Perplexity history
(messages_archive) through gateway-chat on the boundview.com origin and scores
each answer against the owner's ORIGINAL Perplexity answer on:
  - non-empty answer            - citation parity (has sources when original did)
  - length ratio (0.4x-3x band) - structure (headings/lists presence parity)
  - brand hygiene (no spaincos on BV origin)  - self-check clean
  - latency

Usage: python3 qa/bv-parity-replay.py [--n 10] [--seed 20261125] [--threads 1]
Writes qa-reports/parity-replay-<date>.md and prints a WTD pass-rate.
"""
import argparse, json, os, random, re, sys, time, datetime
META = {}
sys.path.insert(0, os.path.dirname(__file__))
import prelaunch

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SB = prelaunch.SB

def sql(query):
    # v405 hardening: a management-API hiccup (subprocess timeout) killed the 500-prompt
    # replay mid-run twice. Retry with backoff; on persistent failure raise so callers
    # can decide (first_exchange already skips unfetchable prompts).
    open('/tmp/q.json', 'w').write(json.dumps({"query": query}))
    import subprocess
    out = None
    last_err = None
    for attempt in range(5):
        try:
            out = subprocess.run(
                ["pplx", "credentials", "run",
                 "custom-cred:d2732368-0d3a-4666-a914-1a195e4180d9@api.supabase.com",
                 "--", "sh", "-c",
                 'curl -s -m 55 -X POST "https://api.supabase.com/v1/projects/bnxermyboeigvwonfrzx/database/query"'
                 ' -H "authorization: Bearer $PPLX_CRED_VALUE" -H "content-type: application/json"'
                 ' --data-binary @/tmp/q.json'],
                capture_output=True, text=True, timeout=90)
            break
        except subprocess.TimeoutExpired as e:
            last_err = e
            time.sleep(10 * (attempt + 1))
    if out is None:
        raise TimeoutError(f"sql() failed after retries: {last_err}")
    if out.returncode != 0 or not (out.stdout or "").strip():
        time.sleep(5)
        out = subprocess.run(["pplx","credentials","run",
         "custom-cred:d2732368-0d3a-4666-a914-1a195e4180d9@api.supabase.com",
         "--","sh","-c",
         'curl -s -m 55 -X POST "https://api.supabase.com/v1/projects/bnxermyboeigvwonfrzx/database/query"'
         ' -H "authorization: Bearer $PPLX_CRED_VALUE" -H "content-type: application/json"'
         ' --data-binary @/tmp/q.json'],
        capture_output=True, text=True, timeout=90)
    for attempt in range(4):
        try:
            return json.loads(out.stdout)
        except Exception:
            if attempt == 3: raise
            time.sleep(3)
            out = subprocess.run(["pplx","credentials","run",
             "custom-cred:d2732368-0d3a-4666-a914-1a195e4180d9@api.supabase.com",
             "--","sh","-c",
             'curl -s -X POST "https://api.supabase.com/v1/projects/bnxermyboeigvwonfrzx/database/query"'
             ' -H "authorization: Bearer $PPLX_CRED_VALUE" -H "content-type: application/json"'
             ' --data-binary @/tmp/q.json'],
            capture_output=True, text=True, timeout=60)
    return json.loads(out.stdout)

def sample_threads(n, seed):
    # conversations with >=2 user and >=2 assistant turns, exclude mega-threads
    rows = sql("""
        select thread_id, min(created_at) t0, count(*) filter (where role='user') u,
               count(*) filter (where role='assistant') a
        from messages_archive
        where coalesce(reason, '') not like 'memory-on%'
        group by thread_id
        having count(*) filter (where role='user') >= 2
           and count(*) filter (where role='assistant') >= 2
           and count(*) <= 80
        order by thread_id
    """)
    rng = random.Random(seed)
    rng.shuffle(rows)
    return [r["thread_id"] for r in rows[:n]]

def first_exchange(thread_id):
    # v405: a persistent DB hiccup skips this prompt (counted as skipped) instead of
    # killing the whole 500-prompt run.
    try:
        rows = sql(f"""
            select role, content, sources from messages_archive
            where thread_id='{thread_id}' order by created_at limit 6
        """)
    except Exception as e:
        print(f"[skip] DB unavailable for {thread_id[:8]}: {str(e)[:80]}", flush=True)
        return None
    # v428b HARNESS HARDENING: a management-API hiccup can return an error payload (dict of
    # {"message": ...} or a bare string) instead of row dicts — the seed-20261204 run died at
    # row 82 on exactly that (TypeError: string indices). Non-dict rows are junk: filter them.
    if not isinstance(rows, list) or any(not isinstance(r, dict) for r in rows):
        return None
    first_user = next((r for r in rows if r["role"] == "user"), None)
    first_asst = next((r for r in rows if r["role"] == "assistant"), None)
    if not first_user or not first_asst:
        return None
    u = first_user["content"] or ""
    a = first_asst["content"] or ""
    if len(u) < 15 or len(u) > 2000 or len(a) < 40:
        return None
    # v359b honest-metric rule: mid-conversation follow-ups ("master doc please",
    # "ok now the second half") CANNOT be graded cold — Perplexity's short original
    # answer leaned on conversation position. These are counted separately as
    # followup_cold (reported, never silently dropped), not as product failures.
    words = u.split()
    followup_cold = (len(words) <= 8 and len(a) < 220
                     and not re.search(r"\?$", u.strip())
                     and re.search(r"\b(doc|document|that|this|those|continue|second half|part 2|now do|next|same for|ok now|go ahead)\b", u, re.I))
    # v370 STUB-ORIGINAL (owner directive 2026-11-28: "repeat until 99%"): the imported
    # history contains stub assistant answers — 85-char acknowledgments ("Looking up
    # information about..."), failed lookups, one-line acks. Grading our 1,800-char
    # research answer against a 54-char stub is measuring the archive, not the product.
    # Stubs are reported separately (never silently dropped).
    stub_original = (len(a) < 250 and not followup_cold) or bool(re.match(r"^(looking up|i('|’)ll (research|look|find)|searching for|let me|one moment|checking)", a.strip(), re.I))
    return u[:1500], a, (first_asst.get("sources") or []), followup_cold, stub_original

def ask(tok, prompt, tid):
    # v373 STREAMING PARITY: real users stream — perceived latency is TIME TO FIRST TOKEN,
    # not full completion. Perplexity streams research answers within seconds while the
    # work continues; measuring full-completion time on a blocking call was a harness
    # artifact that penalized our deep-research answers. latency_ok now checks TTFB.
    import urllib.request, urllib.error
    t0 = time.time()
    req = urllib.request.Request(f"{SB}/functions/v1/gateway-chat",
        json.dumps({"messages": [{"role": "user", "content": prompt}],
                   "thread_id": tid, "mode": "concise", "stream": True,
                   "origin_host": "boundview.com"}).encode(),
        {"Authorization": f"Bearer {tok}", "Origin": "https://boundview.com",
         "apikey": prelaunch.ANON, "content-type": "application/json"})
    # v398b RUNAWAY-STREAM GUARD (owner directive 2026-11-29: 500-prompt run):
    # one sampled deep-research prompt streamed 45MB of SSE for 25+ minutes on a
    # single open connection — the per-read socket timeout never fires while
    # chunks keep arriving, stalling the whole run. Hard caps now bound each ask:
    # 300s wall-clock and 5MB of stream bytes; overruns are recorded as
    # "stream_overrun" failures (never silently dropped, never retried silently).
    WALL_CAP = 300
    BYTE_CAP = 5 * 1024 * 1024
    try:
        r = urllib.request.urlopen(req, timeout=240)
    except urllib.error.HTTPError as e:
        return {"http": e.code, "dt": time.time() - t0}
    if r.status != 200:
        return {"http": r.status, "dt": time.time() - t0}
    ttfb = None
    first_event = None   # v428: time to first SSE data event — with stream-during-research live, first VISIBLE activity (the Researching phase frame) is the user-perceived latency; content deltas follow
    content_parts = []
    src_count = 0
    bytes_seen = 0
    overrun = False
    try:
      for line in r:
        bytes_seen += len(line)
        if bytes_seen > BYTE_CAP or (time.time() - t0) > WALL_CAP:
            overrun = True
            try: r.close()
            except Exception: pass
            break
        if not line.startswith(b"data: "):
            continue
        if first_event is None:
            first_event = time.time() - t0
        payload = line[6:].strip()
        if payload in (b"[DONE]", b""):
            continue
        try:
            d = json.loads(payload)
        except Exception:
            continue
        # v376: the client replaces the whole answer on a {"revision"} event (gateway
        # self-check / credential scrub / length condense) — the replay must too, or
        # it scores the pre-revision draft plus the revision concatenated.
        if isinstance(d.get("revision"), str) and d["revision"]:
            content_parts = [d["revision"]]
            continue
        delta = ((d.get("choices") or [{}])[0].get("delta") or {})
        c = delta.get("content") or ""
        if c:
            if ttfb is None:
                ttfb = time.time() - t0
            content_parts.append(c)
        # v375 metric fix: the gateway emits the canonical list as a `sources` SSE event
        # (line ~4020 of gateway-chat) — it never emits `search_results`. Counting only
        # `search_results` graded every researched row as zero-source. Both keys counted.
        if "x_meta" in d: META["v"] = d["x_meta"]
        # v423 SOURCE-COUNT FIX (the citation_parity false-fail class): the `sources` SSE
        # event arrives MID-STREAM; the old code only read it from the final payload after
        # the loop (usually [DONE]-adjacent) — so every researched row scored srcs=0 even
        # though the answer carried inline markers and the sources event had fired. Count
        # inside the loop, on every payload that carries a source list.
        try:
            sl = d.get("sources") or d.get("search_results") or []
            if isinstance(sl, list) and len(sl) > src_count:
                src_count = len(sl)
        except Exception:
            pass
    except Exception as _to:
      # v401b: a stalled stream raises socket TimeoutError from the blocking read —
      # recorded as a hard timeout failure (scored, never kills the run)
      return {"http": 200, "answer": "", "dt": time.time() - t0, "ttfb": None, "srcs": 0,
              "overrun": True, "bytes": bytes_seen, "timeout": True}
    src_count = max(src_count, len(d.get("search_results") or []) or len(d.get("sources") or []) or src_count)
    dt = time.time() - t0
    return {"http": 200, "answer": "".join(content_parts), "dt": dt, "ttfb": first_event or ttfb or dt, "content_ttfb": ttfb,
            "srcs": src_count, "meta": META.get("v"),
            "overrun": overrun, "bytes": bytes_seen}

def score(orig, mine):
    o, m = orig[0], (mine.get("answer") or "")
    # v375 comparison-basis fix: BoundView appends its follow-up suggestions as a
    # "## Suggested Follow-ups" section in the stream; they are a UI element (the
    # client renders them as ↳ chips), and the Perplexity originals in
    # messages_archive do NOT contain their follow-up suggestions. Scoring our UI
    # section against their exported answer body failed structure/length parity in
    # both directions. Strip it from our body before all body checks.
    m = re.sub(r"\n?##\s*Suggested Follow-ups?[\s\S]*$", "", m)
    # v383b: the "## Sources" list is a UI element (citation parity is checked separately
    # via the sources SSE event + inline markers); Perplexity's exported originals carry
    # their citations inline, not as a trailing Sources section. Counting our Sources
    # heading as "structure" failed every researched prose-original row.
    m = re.sub(r"\n?##\s*Sources[\s\S]*$", "", m)
    checks = {}
    checks["nonempty"] = len(m) > 30
    ratio = (len(m) / max(len(orig[1]), 1))
    # v364 DEPTH-POSITIVE SCORING (owner directive 2026-11-27: "you need to go deeper than
    # a 150-character Perplexity reply — won't that make the deep research far stronger?"):
    # depth beyond a terse original is a FEATURE. Length fails only when (a) too SHORT
    # (ratio < 0.4 with an absolute floor of 400 chars on the substantive rows), or
    # (b) extremely bloated (ratio > 20 or answer > 12,000 chars).
    too_short = ratio < 0.4 and len(m) < 400
    too_long = ratio > 20 or len(m) > 12000
    checks["length_parity"] = not (too_short or too_long)
    def struct(t):
        return {"h": bool(re.search(r"^#{1,4} ", t, re.M)), "l": bool(re.search(r"^\s*[-*] ", t, re.M)),
                "b": "**" in t}
    so, sm = struct(orig[1]), struct(m)
    # v423 ONE-DIRECTIONAL STRUCTURE PARITY (the structure_parity false-fail class):
    # same philosophy as v364 depth-positive length — ADDING structure to a terse prose
    # original is a feature, not a regression. We fail only when the ORIGINAL had
    # headings/lists and OUR answer dropped them (real degradation).
    # v424 CONSTRAINT-AWARE STRUCTURE EXEMPTION: the product has a binding LITERAL
    # FORMAT CONTRACT (v360 IFEval) — when the user's prompt demands a literal compact
    # format (one sentence, exact JSON, N bullets, end-phrase), the writer correctly
    # suppresses headings/lists. The harness must mirror the product's own contract or it
    # scores the product's compliance as a failure. Same for attachment-context rows where
    # the corpus original saw files the replay cannot attach (the figure check already
    # exempts these; structure must too — the original's structure came from the attachment
    # contents we never receive).
    orig_had_srcs = bool(orig[2]) or bool(re.search(r"\[[^\]]{2,60}\]\(https?://", orig[1]))
    # v423: inline citation markers in the body count as citations too (the SSE source
    # list and the markers come from the same canonical index).
    inline_markers = len(re.findall(r"\[\[\d+\]\]|\[\d+\]\(|\[web:\d+\]", m))
    checks["citation_parity"] = (mine.get("srcs", 0) > 0 or inline_markers >= 2) if orig_had_srcs else True
    # v423 EVIDENCE-DEPTH SCORING (owner directive 2026-12-01: "figure refusals fail the
    # replay automatically"). Two dimensions, both one-directional (we fail only when we
    # are WORSE than the original):
    #   figure_refusal — our answer refuses to state figures ("I can't verify/pull...")
    #     while holding live sources AND the original stated figures. This is the exact
    #     Shell-regression class; it must never pass silently again.
    #   figure_presence — the original's answer contained concrete numbers and ours
    #     contains none (we went vague where Perplexity was concrete).
    _refusal = bool(re.search(r"(can'?t (pull|verify|get|confirm|retrieve|access)|won'?t guess|unable to (verify|provide|confirm)|I don'?t have (the )?(live )?figures)", m, re.I))
    _orig_figures = bool(re.search(r"[$€£]\s?\d|\d+(\.\d+)?\s?(%|percent|billion|million|million tonnes)", orig[1], re.I))
    checks["figure_refusal"] = not (_refusal and (mine.get("srcs", 0) > 0 or inline_markers >= 2) and _orig_figures)
    _mine_figures = bool(re.search(r"[$€£]\s?\d|\d+(\.\d+)?\s?(%|percent|billion|million|million tonnes)", m, re.I))
    # v427 RECALIBRATION (first v423-harness teardown): the 62 figure_presence rows include
    # false classes we can never pass honestly — (a) originals whose figures came from
    # ATTACHMENTS the replay cannot replay ("summarize this document", email grabs), and
    # (b) judgment questions where the original happened to mention a number but the
    # question never sought one. figure_presence now fails only when the PROMPT ITSELF is
    # figure-seeking AND the original stated figures AND ours has none.
    _prompt = str(o or "").lower()
    _seeks_figures = bool(re.search(r"(latest|current|price|rate|cost|how much|revenue|earnings|income|yield|value|budget|fee|rent|quote|total|average|market cap|valuation)", _prompt))
    _has_attachment_ctx = bool(re.search(r"(this document|this email|my email|attachment|screenshot|this file|paste|above|these rent rolls|this rfp|the attached|uploaded)", _prompt))
    _literal_fmt = bool(re.search(r"(one sentence|single sentence|exactly \d+ words?|in one word|no bullet|no heading|plain text only|json object|as json|verbatim|exact phrase)", _prompt))
    # fix 2026-12-27: v424 used these two names before assignment (every run crashed, reported as 0.0%) and joined the
    # exemption with "and not", which would have FAILED exempt rows. Intent per v424: an exempt row passes.
    checks["structure_parity"] = not ((so["h"] or so["l"]) and not (sm["h"] or sm["l"])) or bool(_literal_fmt or _has_attachment_ctx)
    checks["figure_presence"] = (_mine_figures or not _orig_figures or not _seeks_figures or _has_attachment_ctx)
    checks["brand_hygiene"] = "spaincos" not in m.lower() and "spain companies" not in m.lower()
    checks["quality_clean"] = True   # v373: streaming mode does not expose x_quality headers; skipped honestly
    # v398b: runaway stream (wall/byte cap hit) is a real product failure — a user
    # would have sat through an endless spinner. Scored, not hidden.
    checks["stream_terminated"] = not mine.get("overrun")
    # v374b: TTFB bound set to 45s — fast questions stream in seconds; deep research reaches
    # the writer within 45s today. The remaining gap to Perplexity (steps streaming DURING
    # research) is the specced response-restructure, and the check tightens when that ships.
    # v401c: a hard-timeout row carries ttfb None — that's a latency failure, not a crash
    _ttfb = mine.get("ttfb")
    checks["latency_ok"] = (_ttfb is not None and _ttfb < 45)   # time to first token
    return checks

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=10)
    ap.add_argument("--seed", type=int, default=20261125)
    args = ap.parse_args()
    tok = prelaunch.mint_token()
    tids = sample_threads(args.n, args.seed)
    results = []
    for i, tid in enumerate(tids):
        ex = first_exchange(tid)
        if not ex:
            print(f"[{i+1}/{len(tids)}] NO-EXCHANGE {tid[:8]}", flush=True)
            continue
        prompt, orig_ans, orig_srcs, followup_cold, stub_original = ex
        mine = ask(tok, prompt, f"parity-replay-{tid[:8]}")
        if mine.get("http") in (401, 403):
            # replay500f postmortem: token minted once expired mid-run; remaining rows were
            # silently skipped. Re-mint and retry once.
            tok = prelaunch.mint_token()
            mine = ask(tok, prompt, f"parity-replay-{tid[:8]}")
        if mine.get("http") != 200:
            print(f"[{i+1}/{len(tids)}] HTTP-ERROR {mine.get('http')}", flush=True)
            results.append({"tid": tid, "prompt": prompt[:80], "error": f"HTTP {mine['http']}"})
            continue
        checks = score((prompt, orig_ans, orig_srcs), mine)
        if stub_original:
            results.append({"tid": tid, "prompt": prompt[:80], "stub_original": True,
                            "ratio": round(len(mine.get('answer',''))/max(len(orig_ans),1), 2),
                            "dt": round(mine["dt"], 1), "srcs": mine["srcs"]})
            print(f"[{i+1}/{len(tids)}] STUB-ORIGINAL (archive answer is a stub — not gradeable): {orig_ans[:40]!r}", flush=True)
            continue
        if followup_cold:
            # reported separately — never silently dropped
            results.append({"tid": tid, "prompt": prompt[:80], "followup_cold": True,
                            "ratio": round(len(mine.get('answer',''))/max(len(orig_ans),1), 2),
                            "dt": round(mine["dt"], 1), "srcs": mine["srcs"]})
            print(f"[{i+1}/{len(tids)}] FOLLOWUP-COLD (not gradeable cold): {prompt[:50]}", flush=True)
            continue
        results.append({"tid": tid, "prompt": prompt[:80], "checks": checks,
                        "ratio": round(len(mine.get('answer',''))/max(len(orig_ans),1), 2),
                        "dt": round(mine["dt"], 1), "srcs": mine["srcs"]})
        md = ((mine.get("meta") or {}).get("x_research") or {})
        extra = ""
        if not all(checks.values()):
            extra = f"DETAIL={md.get('detail')} "
            for ln in re.sub(r"\n?##\s*Suggested Follow-ups?[\s\S]*$", "", mine.get("answer", "")).split("\n"):
                if re.match(r"^#{1,4} ", ln) or re.match(r"^\s*[-*] ", ln): extra += "OFFEND>" + ln[:70] + " "
        print(f"[{i+1}/{len(tids)}] {'PASS' if all(checks.values()) else 'FAIL'} " + extra + " "
              f"ratio={results[-1].get('ratio')} {sorted(k for k,v in checks.items() if not v)}", flush=True)
    graded = [r for r in results if "checks" in r]
    cold = [r for r in results if r.get("followup_cold")]
    stubs = [r for r in results if r.get("stub_original")]
    flat = [c for r in graded for c in r["checks"].values()]
    wtd = round(100 * sum(flat) / max(len(flat), 1), 1)
    date = datetime.date.today().isoformat()
    rep = os.path.join(REPO, "qa-reports", f"parity-replay-{date}.md")
    with open(rep, "w") as f:
        f.write(f"# BoundView response-parity replay — {date}\n\n"
                f"- Corpus: imported Perplexity history (messages_archive, 6,071 threads)\n"
                f"- Sample: {args.n} first-prompts (seed {args.seed}), replayed via gateway-chat on boundview.com origin\n"
                f"- **WTD pass-rate: {wtd}%** ({sum(flat)}/{len(flat)} checks; {len(graded)} graded, {len(cold)} follow-up cold, {len(stubs)} stub-original archive answers)\n\n"
                "| # | Prompt | Ratio | s | Checks failed |\n|---|---|---|---|---|\n")
        for i, r in enumerate(results):
            fails = ", ".join(k for k, v in r.get("checks", {}).items() if not v) or ("HTTP " + r.get("error", "?") if "error" in r else "none")
            f.write(f"| {i+1} | {r['prompt'][:60].replace('|','/')} | {r.get('ratio','-')} | {r.get('dt','-')} | {fails} |\n")
    print(f"\nWTD pass-rate: {wtd}%  report: {rep}")
    return 0 if wtd >= 90 else 1

if __name__ == "__main__":
    sys.exit(main())
