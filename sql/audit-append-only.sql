-- v398b security hardening (fix #12 from the security audit, 2026-11-29):
-- audit tables are append-only in law, now enforced in the database.
-- Targets BOTH audit_logs (legacy) and audit_events (live admin-action audit
-- table written by admin-console's audit() helper — verified insert-only in
-- code before writing this migration; nothing in the repo updates or deletes
-- from either table).
-- NOTE: applied to production via the management API after owner sign-off.
begin;

revoke update, delete, truncate on public.audit_logs  from public, anon, authenticated;
revoke update, delete, truncate on public.audit_events from public, anon, authenticated;

create or replace function public.audit_no_modify() returns trigger language plpgsql as $f$
begin raise exception 'audit table is append-only'; end $f$;
create or replace function public.audit_no_trunc() returns trigger language plpgsql as $f$
begin raise exception 'audit table is append-only'; end $f$;

drop trigger if exists audit_logs_no_mod on public.audit_logs;
create trigger audit_logs_no_mod before update or delete on public.audit_logs
  for each row execute function public.audit_no_modify();
drop trigger if exists audit_logs_no_trunc on public.audit_logs;
create trigger audit_logs_no_trunc before truncate on public.audit_logs
  for each statement execute function public.audit_no_trunc();

drop trigger if exists audit_events_no_mod on public.audit_events;
create trigger audit_events_no_mod before update or delete on public.audit_events
  for each row execute function public.audit_no_modify();
drop trigger if exists audit_events_no_trunc on public.audit_events;
create trigger audit_events_no_trunc before truncate on public.audit_events
  for each statement execute function public.audit_no_trunc();

commit;
