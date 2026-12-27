#!/usr/bin/env python3
"""Every public table that identifies a person must be handled by public.account_erase (or be on the keep list).
Run: pplx credentials run <supabase management handle> -- python3 qa/account-erase-coverage.py"""
import json, os, pathlib, re, subprocess, sys
sql = pathlib.Path(__file__).parent.parent.joinpath("supabase/migrations/20261227210000_account_erase.sql").read_text()
body = sql[sql.index("function public.account_erase"):sql.index("function public.admin_user_delete")]
handled = set(re.findall(r"(?:delete from|update) (?:public\.)?([a-z_]+)", body))
array = body[body.index("foreach t in array array["):body.index("loop", body.index("foreach t in array array["))]
handled |= set(re.findall(r"'([a-z_]+)'", array))
# Append-only security records, admin action logs and the owner's own configuration.
keep = {"audit_logs", "audit_events", "webapp_write_log"}
query = """select distinct c.table_name from information_schema.columns c
 join information_schema.tables t using (table_schema, table_name)
 where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
 and (c.column_name ~* '(^|_)(user_id|uid|owner_user_id|referrer_id|referred_id)$' or c.column_name ~* 'email$|^actor_email|anon_ip')"""
r = subprocess.run(["curl", "-s", "-X", "POST", "https://api.supabase.com/v1/projects/bnxermyboeigvwonfrzx/database/query",
                    "-H", "Content-Type: application/json", "-d", json.dumps({"query": query})], capture_output=True, text=True, env=os.environ)
rows = json.loads(r.stdout)
if not isinstance(rows, list): sys.exit(f"could not read the schema: {r.stdout[:200]}")
missing = sorted({x["table_name"] for x in rows} - handled - keep)
if missing: sys.exit("account-erase-coverage: FAIL, not handled: " + ", ".join(missing))
print(f"account-erase-coverage: PASS ({len(rows)} tables with personal columns, all handled or kept by design)")
