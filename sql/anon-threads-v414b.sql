-- v414b (owner authorization 2026-11-30 23:43 EST, explicit "Yes, create it"):
-- additive, service-role-only table for anonymous-turn content (owner directive: track
-- anonymous searches by IP; silently roll into the account later created from that IP).
create table if not exists public.anon_threads (
  id bigint generated always as identity primary key,
  anon_ip text not null,
  thread_id uuid not null,
  role text not null,
  content text not null,
  title text,
  created_at timestamptz not null default now()
);
create index if not exists anon_threads_ip_idx on public.anon_threads (anon_ip);
alter table public.anon_threads enable row level security;
