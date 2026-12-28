#!/usr/bin/env python3
"""Two ordinary accounts: each can save its own history, neither can see or touch the other's, and no client can delete
single messages. Creates the accounts, checks, deletes them. Exit 0 only if every check holds."""
import json, secrets, subprocess, sys, urllib.error, urllib.request, uuid
sys.path.insert(0, "qa"); import prelaunch

REF = "bnxermyboeigvwonfrzx"; SB = f"https://{REF}.supabase.co"
CRED = "custom-cred:d2732368-0d3a-4666-a914-1a195e4180d9@api.supabase.com"


def svc_key():
    out = subprocess.run(["pplx", "credentials", "run", CRED, "--", "sh", "-c",
        f'curl -s -m 60 "https://api.supabase.com/v1/projects/{REF}/api-keys?reveal=true" -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN"'],
        capture_output=True, text=True, timeout=90).stdout
    return next(k["api_key"] for k in json.loads(out) if k.get("name") == "service_role")


def req(method, path, token, data=None, key=None):
    h = {"Authorization": f"Bearer {token}", "apikey": key or prelaunch.ANON, "content-type": "application/json", "Prefer": "return=representation"}
    r = urllib.request.Request(SB + path, None if data is None else json.dumps(data).encode(), h, method=method)
    try:
        with urllib.request.urlopen(r, timeout=60) as res:
            return res.status, json.loads(res.read() or b"null")
    except urllib.error.HTTPError as e:
        return e.code, None


K = svc_key()
users, fails = [], 0


def check(name, ok):
    global fails
    fails += not ok
    print(f"[isolation] {'PASS' if ok else 'FAIL'} {name}")


try:
    for _ in range(2):
        email, pw = f"bv-iso-{secrets.token_hex(4)}@boundview.com", secrets.token_urlsafe(18)
        _, u = req("POST", "/auth/v1/admin/users", K, {"email": email, "password": pw, "email_confirm": True}, K)
        users.append({"id": u["id"]})
        _, s = req("POST", "/auth/v1/token?grant_type=password", prelaunch.ANON, {"email": email, "password": pw})
        users[-1]["token"] = s["access_token"]
    a, b = users
    tid = str(uuid.uuid4())
    st, _ = req("POST", "/rest/v1/threads", a["token"], {"id": tid, "user_id": a["id"], "title": "private to A"})
    check("A saves a thread", st == 201)
    st, n = req("POST", "/rest/v1/rpc/thread_sync", a["token"], {"p_thread": tid, "p_rows": [{"role": "user", "content": "secret of A"}, {"role": "assistant", "content": "reply"}]})
    check("A saves its messages", st == 200 and n == 2)
    _, rows = req("GET", f"/rest/v1/thread_messages?thread_id=eq.{tid}", a["token"])
    check("A reads them back", len(rows or []) == 2)
    req("DELETE", f"/rest/v1/thread_messages?thread_id=eq.{tid}", a["token"])
    _, rows = req("GET", f"/rest/v1/thread_messages?thread_id=eq.{tid}", a["token"])
    check("a client cannot delete messages", len(rows or []) == 2)
    for table in ("threads", "thread_messages", "spaces", "context_documents", "user_assets", "user_connections", "user_consents", "skills"):
        st, rows = req("GET", f"/rest/v1/{table}?select=*&limit=5", b["token"])
        check(f"B sees nothing of others in {table}", st == 200 and rows == [])
    st, _ = req("POST", "/rest/v1/thread_messages", b["token"], {"thread_id": tid, "role": "user", "content": "intrusion"})
    check("B cannot write into A's thread", st in (401, 403))
    st, _ = req("POST", "/rest/v1/threads", b["token"], {"id": str(uuid.uuid4()), "user_id": a["id"], "title": "forged"})
    check("B cannot create a thread as A", st in (401, 403))
    req("PATCH", f"/rest/v1/threads?id=eq.{tid}", b["token"], {"title": "defaced"})
    req("DELETE", f"/rest/v1/threads?id=eq.{tid}", b["token"])
    _, rows = req("GET", f"/rest/v1/threads?id=eq.{tid}&select=title", a["token"])
    check("B cannot change or delete A's thread", rows == [{"title": "private to A"}])
    # server-only functions and company tables stay closed to visitors and customers
    for fn, body in (("admin_user_threads", {"p_user": a["id"]}), ("admin_user_messages", {"p_user": a["id"]}), ("admin_usage", {}), ("get_offerwall_secret", {"p_provider": "none"}), ("partner_offerwall_credit", {})):
        for who, tok in (("visitor", prelaunch.ANON), ("customer", b["token"])):
            st, _ = req("POST", f"/rest/v1/rpc/{fn}", tok, body)
            check(f"{who} cannot call {fn}", st in (401, 403, 404))
    for table in ("owner_pnl_monthly", "fleet_registry", "guardians", "webapp_stack"):
        st, rows = req("GET", f"/rest/v1/{table}?select=*&limit=5", b["token"])
        check(f"customer reads nothing from {table}", st in (401, 403) or rows == [])
    st, _ = req("POST", "/rest/v1/rpc/neuron_earn", b["token"], {"p_action_type": "gig_milestone_payout_5", "p_source_event_id": secrets.token_hex(6), "p_amount_override": 9999})
    check("customer cannot award themselves points", st >= 400)
    st, _ = req("POST", "/rest/v1/fleet_dispatch", b["token"], {"user_id": b["id"], "instruction": "isolation probe: do nothing", "status": "done"})
    check("customer cannot queue server work", st in (401, 403))
    for table, row in (("automations", {"name": "probe", "instruction": "do nothing", "schedule": "daily", "enabled": False}),
                       ("research_jobs", {}), ("monitors", {})):
        st, _ = req("POST", f"/rest/v1/{table}", b["token"], {"user_id": b["id"], **row})
        check(f"customer cannot add to {table}", st in (400, 401, 403))
finally:
    for u in users:
        st, _ = req("POST", "/functions/v1/account-controls", u.get("token") or prelaunch.ANON, {"action": "delete_account", "confirm": "DELETE"})
        check("test account deleted", st == 200)
sys.exit(1 if fails else 0)
