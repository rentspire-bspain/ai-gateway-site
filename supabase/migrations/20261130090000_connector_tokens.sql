create table if not exists public.connector_tokens (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  access_token text,
  refresh_token text,
  scope text,
  account text,
  expires_at timestamptz,
  status text not null default 'connected',
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);
alter table public.connector_tokens enable row level security;
-- no policies: only the service role (edge functions) may read or write tokens.
revoke all on public.connector_tokens from anon, authenticated;
