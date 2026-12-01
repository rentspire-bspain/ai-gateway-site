-- v418 (owner authorization 2026-12-01 1:00 AM EST, explicit "Yes, create it"):
-- first plan store. Additive, RLS-enabled, service-role managed.
create table if not exists public.user_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  plan text not null default 'free',
  label text,
  updated_at timestamptz not null default now()
);
alter table public.user_plans enable row level security;
create index if not exists user_plans_email_idx on public.user_plans (email);
insert into public.user_plans (user_id, email, plan, label)
select id, email, 'unlimited', case when email = 'bspain@spaincos.com' then 'Creator' else 'VIP' end
from auth.users where email in ('bspain@spaincos.com', 'patrickbelmont11@gmail.com')
on conflict (user_id) do update set plan = 'unlimited', label = excluded.label;
