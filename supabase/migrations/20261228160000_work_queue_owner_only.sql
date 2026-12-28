-- Queued work is executed by the server, so only the owner and test accounts may add it, matching the other
-- scheduling tables.
drop policy if exists "gw allowlist only" on public.fleet_dispatch;
create policy "gw allowlist only" on public.fleet_dispatch as restrictive for all to authenticated
  using (public.gw_is_allowed_user()) with check (public.gw_is_allowed_user());
