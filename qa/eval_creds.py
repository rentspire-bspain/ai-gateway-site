"""Sign-in for the QA test account. The password is never stored in this repository.

It is read from, in order: the EVAL_PASS environment variable, ~/.eval_pass, or the database
(gateway_config key 'warden_eval_password') when SUPABASE_ACCESS_TOKEN is set.
"""
import json
import os
import urllib.request

EVAL_EMAIL = "eval-bot@spaincos.com"
_PROJECT = "bnxermyboeigvwonfrzx"


def _password() -> str:
    if os.environ.get("EVAL_PASS"):
        return os.environ["EVAL_PASS"]
    path = os.path.expanduser("~/.eval_pass")
    if os.path.exists(path):
        with open(path) as f:
            return f.read().strip()
    token = os.environ.get("SUPABASE_ACCESS_TOKEN")
    if token:
        query = "select value from public.gateway_config where key = 'warden_eval_password'"
        req = urllib.request.Request(
            f"https://api.supabase.com/v1/projects/{_PROJECT}/database/query",
            data=json.dumps({"query": query}).encode(),
            headers={"Authorization": "Bearer " + token, "Content-Type": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)[0]["value"]
    print("eval_creds: no password found (set EVAL_PASS or SUPABASE_ACCESS_TOKEN)")
    return ""


EVAL_PASS = _password()
