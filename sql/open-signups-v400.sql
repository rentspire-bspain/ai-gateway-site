-- v400 OPEN SIGNUPS (owner directive 2026-11-29: "anyone can sign up — take away
-- invite-only"). Applied to production via the management API at 2026-11-30T00:37Z.
-- The auth.users trigger gw_block_signup raised 'signup blocked: account not invited'
-- for any email not on org_allowlist. It is now a pass-through (kept, not dropped,
-- so a future re-tighten is a one-line body restore).
create or replace function public.gw_block_signup() returns trigger language plpgsql
security definer set search_path='public','auth' as $function$
begin
  return new;
end $function$;

-- Original invite-only body (restore to re-tighten):
-- begin
--   if new.email is null or lower(new.email) in ('bspain@spaincos.com','eval-bot@spaincos.com') then return new; end if;
--   if exists (select 1 from public.org_allowlist where lower(email) = lower(new.email)) then return new; end if;
--   raise exception 'signup blocked: account not invited';
-- end
