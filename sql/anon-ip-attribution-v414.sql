-- v414 (owner authorization 2026-11-30 23:43 EST, explicit "Yes, apply it"):
-- anonymous threads are stored attributed to the originating IP, and silently roll into
-- the account later created from the same IP.
alter table public.threads add column if not exists anon_ip text;
create index if not exists threads_anon_ip_idx on public.threads (anon_ip) where anon_ip is not null;
