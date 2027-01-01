-- New open-weight models, kept current by the model-watch function (daily). The menu and the router read it.
create table if not exists public.open_models (
  id text primary key check (id ~ '^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$'),
  maker text not null,
  label text not null,
  aa_index numeric,
  in_price numeric,
  out_price numeric check (out_price <= 5),
  hf_id text,
  license text,
  status text not null default 'testing' check (status in ('testing', 'active', 'rejected', 'retired')),
  note text,
  first_seen timestamptz not null default now(),
  checked_at timestamptz not null default now()
);
alter table public.open_models enable row level security;
revoke all on public.open_models from anon, authenticated;
grant select on public.open_models to anon, authenticated;
drop policy if exists open_models_read on public.open_models;
create policy open_models_read on public.open_models for select to anon, authenticated using (status in ('testing', 'active'));

select cron.unschedule(jobid) from cron.job where jobname = 'model-watch-daily';
select cron.schedule('model-watch-daily', '23 11 * * *', $$
  select net.http_post(url := 'https://bnxermyboeigvwonfrzx.supabase.co/functions/v1/model-watch',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', (select value from public.gateway_config where key = 'cron_key')),
    body := '{}'::jsonb, timeout_milliseconds := 120000);
$$);
