#!/usr/bin/env python3
"""A brand-new, ordinary account must get an answer. Every other check signs in as an exempt company account, which hid
that new accounts were refused as "out of credits". Creates an account, asks, deletes it. Exit 0 only on an answer."""
import json, secrets, sys, subprocess, urllib.request
sys.path.insert(0, "qa"); import prelaunch
REF = "bnxermyboeigvwonfrzx"; SB = f"https://{REF}.supabase.co"
def svc_key():
    out = subprocess.run(["pplx","credentials","run","custom-cred:d2732368-0d3a-4666-a914-1a195e4180d9@api.supabase.com","--","sh","-c",
        f'curl -s -m 60 "https://api.supabase.com/v1/projects/{REF}/api-keys?reveal=true" -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN"'],capture_output=True,text=True,timeout=90).stdout
    return next(k["api_key"] for k in json.loads(out) if k.get("name")=="service_role")
def call(url, data=None, h={}):
    st, body, _ = prelaunch.http(url, 90, None if data is None else json.dumps(data).encode(), h)
    return st, body
K = svc_key(); email = f"bv-free-{secrets.token_hex(4)}@boundview.com"; pw = secrets.token_urlsafe(18)
adm = {"Authorization": f"Bearer {K}", "apikey": K, "content-type": "application/json"}
st, body = call(f"{SB}/auth/v1/admin/users", {"email": email, "password": pw, "email_confirm": True}, adm)
uid = json.loads(body)["id"]; print("created", st)
ok, h = True, None
try:
    st, body = call(f"{SB}/auth/v1/token?grant_type=password", {"email": email, "password": pw}, {"apikey": prelaunch.ANON, "content-type": "application/json"})
    tok = json.loads(body)["access_token"]; h = {"Authorization": f"Bearer {tok}", "apikey": prelaunch.ANON, "content-type": "application/json"}
    for mode in (None, "search"):
        d = {"messages": [{"role":"user","content":"What is the capital of Australia?"}], "thread_id": "free-check"}
        if mode: d["mode"] = mode
        st, body = call(f"{SB}/functions/v1/gateway-chat", d, h)
        good = st == 200 and b"Canberra" in body
        ok = ok and good
        print(f"[new-account] ask (mode={mode}): HTTP {st} {'PASS' if good else 'FAIL ' + str(body[:300])}")
finally:
    st, body = call(f"{SB}/functions/v1/account-controls", {"action":"delete_account","confirm":"DELETE"}, h) if h else (0, b"")
    ok = ok and st == 200
    print(f"[new-account] delete: HTTP {st}")
sys.exit(0 if ok else 1)
