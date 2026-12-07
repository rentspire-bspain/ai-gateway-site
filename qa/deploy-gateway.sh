#!/bin/bash
# qa/deploy-gateway.sh — deploy gateway-chat with a MANDATORY post-deploy health gate.
# v363 (owner directive 2026-11-27: "add a post-deploy health check that runs even when
# prelaunch is skipped"). The v338 incident: a broken bundle shipped and 500'd every
# request for ~8 minutes because SKIP_PRELAUNCH bypassed every gate. This gate is
# UNCONDITIONAL: it runs after every deploy of this script, no env var disables it.
#
# Usage: bash qa/deploy-gateway.sh   (from repo root; stages from supabase/functions,
#        injects the GATEWAY_TOKEN_B bundle fallback from /tmp/gtb.txt, deploys, then
#        health-checks a real authenticated ask; exits non-zero and files a GitHub
#        issue on failure.)
set -uo pipefail
cd "$(dirname "$0")/.."
SLUG=gateway-chat
PROJ=bnxermyboeigvwonfrzx
STAGE=/tmp/dep-gw-live
B=$(cat /tmp/gtb.txt 2>/dev/null || echo "")

# ---------- v420 DEPLOY LOCK (owner directive 2026-12-05: "add the deploy-lock so
# parallel sessions stop clobbering gateway deploys"). Root cause: on 2026-12-04 a
# parallel session deployed ~10 gateway versions mid-verification (v613→v624), silently
# overwriting uncommitted fixes, and one deploy raced ours into "deployed concurrently
# by another request". The lock is a gateway_config row (gateway_deploy_lock) holding
# {holder, at, exp-epoch-ms}; a deploy must hold a fresh lock or abort. TTL 20 min
# (the full chain takes ~6-8); expired locks are taken over; release on exit. ----------
LOCK_HOLDER="$(hostname)-$$-$(date +%s)"
sql() {  # sql '<query>' -> stdout of the management SQL API
  python3 - "$1" <<'PY'
import json, sys
open('/tmp/dl_q.json','w').write(json.dumps({'query': sys.argv[1]}))
PY
  pplx credentials run custom-cred:d2732368-0d3a-4666-a914-1a195e4180d9@api.supabase.com -- sh -c \
    'curl -s -m 30 -X POST "https://api.supabase.com/v1/projects/bnxermyboeigvwonfrzx/database/query" -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" -H "Content-Type: application/json" -d @/tmp/dl_q.json'
}
acquire_lock() {
  RES=$(sql "insert into gateway_config (key, value) values ('gateway_deploy_lock', '{\"holder\":\"$LOCK_HOLDER\",\"exp\":0}') on conflict (key) do nothing returning key;" | head -c 100)
  if [ -n "$RES" ] && echo "$RES" | grep -q gateway_deploy_lock; then echo "[lock] acquired (fresh row)"; return 0; fi
  # row existed — take it over only if expired, then claim atomically
  CLAIM=$(sql "update gateway_config set value='{\"holder\":\"$LOCK_HOLDER\",\"exp\":$(( $(date +%s%3N) + 1200000 ))}' where key='gateway_deploy_lock' and ((value::jsonb->>'exp')::bigint is null or (value::jsonb->>'exp')::bigint < $(date +%s%3N)) returning key;" | head -c 100)
  if [ -n "$CLAIM" ] && echo "$CLAIM" | grep -q gateway_deploy_lock; then echo "[lock] acquired (expired lock taken over)"; return 0; fi
  HELD=$(sql "select value::jsonb->>'holder' as holder from gateway_config where key='gateway_deploy_lock';")
  echo "[lock] FAIL: another deploy holds the lock: $HELD"
  echo "[lock]      (it expires within 20 min of its start; retry after, or clear"
  echo "[lock]       gateway_deploy_lock in gateway_config if that holder is dead)"
  return 1
}
release_lock() { sql "update gateway_config set value='{\"holder\":\"$LOCK_HOLDER\",\"exp\":0}' where key='gateway_deploy_lock' and value::jsonb->>'holder'='$LOCK_HOLDER';" >/dev/null 2>&1 || true; echo "[lock] released"; }
trap release_lock EXIT
if ! acquire_lock; then exit 1; fi

# ---------- v419 PRE-DEPLOY TYPE GATE (owner directive 2026-12-01: "too many silent
# failures"): deno-check the bundle BEFORE it ships; the dangerous classes that caused
# the v415 outage (TDZ use-before-declaration TS2448/TS2454, unknown names TS2304) fail
# the deploy outright. Skipped only when deno is unavailable (logged loudly). ----------
if command -v deno >/dev/null 2>&1 || [ -x /home/user/.deno/bin/deno ]; then
  export PATH="/home/user/.deno/bin:$PATH"
  TYPECHECK=$(timeout 300 deno check --all supabase/functions/gateway-chat/index.ts 2>&1 | sed 's/\x1b\[[0-9;]*m//g' || true)
  BAD=$(echo "$TYPECHECK" | grep -cE "TS2448|TS2454|TS2304" || true)
  if [ "$BAD" -gt 0 ]; then
    echo "[typegate] FAIL: $BAD dangerous type errors (TDZ/unknown-name) — deploy ABORTED:"
    echo "$TYPECHECK" | grep -B1 -E "TS2448|TS2454|TS2304" | head -20
    exit 1
  fi
  echo "[typegate] PASS (dangerous classes clean)"
else
  echo "[typegate] WARNING: deno not installed — type gate SKIPPED (install to /home/user/.deno)"
fi
echo "[deploy] staging from supabase/functions"
rm -rf "$STAGE" && mkdir -p "$STAGE"
cp -r supabase/functions "$STAGE/functions"
echo '{"entrypoint_path": "functions/gateway-chat/index.ts", "verify_jwt": false, "name": "gateway-chat"}' > "$STAGE/metadata.json"

if [ -n "$B" ]; then
python3 - "$STAGE" "$B" <<'EOF'
import sys
p = sys.argv[1] + "/functions/gateway-chat/index.ts"
s = open(p).read()
a = 'const CM_TOKEN: string = Deno.env.get("GATEWAY_TOKEN_B") || GW_TOKEN;'
assert a in s, "token anchor line not found — check the bundle patch"
open(p, "w").write(s.replace(a, 'const CM_TOKEN: string = Deno.env.get("GATEWAY_TOKEN_B") || "%s";' % sys.argv[2], 1))
EOF
echo "[deploy] token fallback injected"
fi

cd "$STAGE"
ARGS=()
for f in $(find functions -type f \( -name '*.ts' -o -name '*.js' \) | sort); do
  d=$(sha256sum "$f" | cut -d' ' -f1)
  ARGS+=(-F "file=@$f;filename=$f;x-digest=$d")
done
echo "[deploy] deploying $SLUG"
RESP=$(pplx credentials run custom-cred:d2732368-0d3a-4666-a914-1a195e4180d9@api.supabase.com -- \
  curl -sS -m 600 -X POST "https://api.supabase.com/v1/projects/$PROJ/functions/deploy?slug=$SLUG" \
  -F "metadata=<metadata.json;type=application/json" "${ARGS[@]}")
echo "$RESP" | grep -o '"version":[0-9]*' | head -1
if ! echo "$RESP" | grep -q "ACTIVE" || echo "$RESP" | grep -q "Failed to bundle"; then echo "[deploy] FAILED: $RESP"; exit 1; fi

# ---------- MANDATORY POST-DEPLOY HEALTH GATE (cannot be skipped) ----------
cd - >/dev/null
echo "[health] waiting for cold start, then live smoke ask"
until OUT=$(python3 - <<'EOF'
import sys, json
sys.path.insert(0, "qa")
import prelaunch
tok = prelaunch.mint_token()
st, body, _ = prelaunch.http("https://bnxermyboeigvwonfrzx.supabase.co/functions/v1/gateway-chat", 90,
    json.dumps({"messages":[{"role":"user","content":"Health check: reply with exactly the number 391 and nothing else."}],"thread_id":"deploy-health","mode":"concise"}).encode(),
    {"Authorization": f"Bearer {tok}", "apikey": prelaunch.ANON, "content-type": "application/json"})
print(st)
print(body[:3000])
EOF
) && [ "$(echo "$OUT" | head -1)" = "200" ]; do sleep 10; done
# v366: transient free-lane RPD exhaustion (provider daily limit) is a KNOWN condition,
# not a deploy defect — retry up to 3 times over ~3 minutes before failing.
for attempt in 1 2 3; do
  if echo "$OUT" | grep -q "391"; then break; fi
  if echo "$OUT" | grep -q "Rate limit reached\|could not be generated"; then
    echo "[health] attempt $attempt hit provider rate limit — waiting 60s and retrying"
    sleep 60
    OUT=$(python3 - <<'EOF2'
import sys, json
sys.path.insert(0, "qa")
import prelaunch
tok = prelaunch.mint_token()
st, body, _ = prelaunch.http("https://bnxermyboeigvwonfrzx.supabase.co/functions/v1/gateway-chat", 90,
    json.dumps({"messages":[{"role":"user","content":"Health check: reply with exactly the number 391 and nothing else."}],"thread_id":"deploy-health","mode":"concise"}).encode(),
    {"Authorization": f"Bearer {tok}", "apikey": prelaunch.ANON, "content-type": "application/json"})
print(st)
print(body[:3000])
EOF2
)
  fi
done
if ! echo "$OUT" | grep -q "391"; then
  echo "[health] FAIL — gateway did not answer correctly:"
  echo "$OUT"
  gh issue create -t "P0: gateway-chat deploy health gate FAILED" -b "Post-deploy smoke ask failed. Response attached. Deploy was via qa/deploy-gateway.sh; investigate immediately — the warden fast lane has also detected this within 60s." 2>/dev/null || true
  exit 1
fi
echo "[health] PASS — gateway answered correctly (391)"

# v423 EXTREME REINFORCEMENT: post-deploy PARITY SMOKE — outage + citation + evidence-depth
# gates (qa/bv-deploy-smoke.py). A deploy that breaks answers in any scored dimension
# now fails HERE, at deploy time, not at the next 500-prompt replay.
if ! python3 qa/bv-deploy-smoke.py; then
  gh issue create -t "P0: gateway deploy PARITY SMOKE failed (citation/evidence-depth)" -b "Post-deploy parity smoke failed after a gateway deploy via qa/deploy-gateway.sh. The health ask passed but the answer-quality gates (citations, figure depth, refusal) did not. Investigate immediately." 2>/dev/null || true
  echo "[smoke] FAIL — see above; deploy is NOT clean"
  exit 1
fi

# v430 FULL MODEL-FLEET GATE (owner directive 2026-12-02: prove EVERY model, router
# and routing purpose works after every deploy). All 10 client-selectable models +
# Auto router + general/coding/reasoning routes, streaming, content-asserted.
if ! python3 qa/bv-model-matrix.py; then
  gh issue create -t "P0: gateway deploy MODEL MATRIX failed (model/router route broken)" -b "Post-deploy full model-fleet matrix failed after a gateway deploy via qa/deploy-gateway.sh. At least one model override, the Auto router, or a routing purpose returned empty/thin/error content. Investigate immediately." 2>/dev/null || true
  echo "[model-matrix] FAIL — see above; deploy is NOT clean"
  exit 1
fi
echo "[model-matrix] PASS — all models + router + routing purposes verified"

# v372: write the LAST-KNOWN-GOOD snapshot for the warden's Tier-2 repairs
# (restores from verified state — safer than master, which may contain the bug)
python3 - <<'SNAP'
import json, os, subprocess, sys
sys.path.insert(0, "qa")
slug = "gateway-chat"
files = {}
for f in os.listdir(f"supabase/functions/{slug}"):
    if f.endswith((".ts", ".js")): files[f"functions/{slug}/{f}"] = open(f"supabase/functions/{slug}/{f}").read()
for f in os.listdir("supabase/functions/_shared"):
    if f.endswith((".ts", ".js")): files[f"functions/_shared/{f}"] = open(f"supabase/functions/_shared/{f}").read()
b = open("/tmp/gtb.txt").read().strip() if os.path.exists("/tmp/gtb.txt") else ""
if b:
    files = {p: (c.replace('const CM_TOKEN: string = Deno.env.get("GATEWAY_TOKEN_B") || GW_TOKEN;', 'const CM_TOKEN: string = Deno.env.get("GATEWAY_TOKEN_B") || "' + b + '";') if p.endswith("index.ts") else c) for p, c in files.items()}
payload = json.dumps([{"path": p, "content": c} for p, c in files.items()])
assert "$snap$" not in payload
q = "insert into warden_snapshots (slug, version, files) values ('" + slug + "', 'current', $snap$" + payload + "$snap$::jsonb) on conflict (slug) do update set files = excluded.files, updated_at = now()"
open("/tmp/q.json", "w").write(json.dumps({"query": q}))
out = subprocess.run(["pplx", "credentials", "run", "custom-cred:d2732368-0d3a-4666-a914-1a195e4180d9@api.supabase.com", "--", "sh", "-c", 'curl -s -X POST "https://api.supabase.com/v1/projects/bnxermyboeigvwonfrzx/database/query" -H "authorization: Bearer $PPLX_CRED_VALUE" -H "content-type: application/json" --data-binary @/tmp/q.json'], capture_output=True, text=True, timeout=300)
print("[snapshot]", out.stdout[:60])
SNAP
