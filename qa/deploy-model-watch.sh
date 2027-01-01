#!/bin/bash
# Deploy model-watch to the BoundView project. Like qa/deploy-gateway.sh, it fills the router token from
# /tmp/gtb.txt at deploy time (never committed), then checks the public list answers.
set -euo pipefail
cd "$(dirname "$0")/.."
PROJ=bnxermyboeigvwonfrzx
B=$(cat /tmp/gtb.txt)
[ ${#B} -ge 32 ] || { echo "router token missing in /tmp/gtb.txt"; exit 1; }
STAGE=$(mktemp -d); trap 'rm -rf "$STAGE"' EXIT
mkdir -p "$STAGE/functions"; cp -r supabase/functions/model-watch supabase/functions/_shared "$STAGE/functions/"
python3 - "$STAGE/functions/model-watch/index.ts" "$B" <<'PY'
import sys
p, token = sys.argv[1], sys.argv[2]
s = open(p).read(); a = 'Deno.env.get("GATEWAY_TOKEN_B") || Deno.env.get("GATEWAY_TOKEN") || "";'
assert a in s, "token anchor line not found"
open(p, "w").write(s.replace(a, 'Deno.env.get("GATEWAY_TOKEN_B") || "%s";' % token, 1))
PY
cd "$STAGE"
echo '{"entrypoint_path":"functions/model-watch/index.ts","verify_jwt":false,"name":"model-watch"}' > metadata.json
args=""; for f in $(find functions -type f \( -name '*.ts' -o -name '*.js' \) ! -name '*.test.*' | sort); do args="$args -F file=@$f;filename=$f"; done
pplx credentials run custom-cred:d2732368-0d3a-4666-a914-1a195e4180d9@api.supabase.com -- curl -sS -m 300 -X POST "https://api.supabase.com/v1/projects/$PROJ/functions/deploy?slug=model-watch" -F "metadata=<metadata.json;type=application/json" $args | grep -o '"status":"[A-Z]*","version":[0-9]*'
curl -sS -f -m 60 -o /dev/null -w "public list %{http_code}\n" "https://$PROJ.supabase.co/functions/v1/model-watch"
