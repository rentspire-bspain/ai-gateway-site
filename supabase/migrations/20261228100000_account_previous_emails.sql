-- Changing the sign-in email left rows filed under the old address, which account deletion then missed.
-- Earlier addresses are remembered (service role only) and account_erase clears them too.

create table if not exists public.account_previous_emails (
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  changed_at timestamptz not null default now(),
  primary key (user_id, email)
);
alter table public.account_previous_emails enable row level security;
revoke all on public.account_previous_emails from anon, authenticated;

create or replace function public.account_remember_email()
returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if old.email is not null and lower(old.email) is distinct from lower(coalesce(new.email, '')) then
    insert into public.account_previous_emails (user_id, email) values (old.id, lower(old.email)) on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function public.account_remember_email() from public, anon, authenticated;

drop trigger if exists account_remember_email on auth.users;
create trigger account_remember_email after update of email on auth.users
  for each row execute function public.account_remember_email();

create or replace function public.account_erase(p_user uuid)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_email text;
  v_emails text[];
  v_threads uuid[];
  v_usage_id uuid := gen_random_uuid();
  v_pay_id uuid := gen_random_uuid();
  t text;
  n bigint;
  erased jsonb := '{}';
  kept jsonb := '{}';
begin
  select lower(email) into v_email from auth.users where id = p_user;
  if not found then raise exception 'ACCOUNT_NOT_FOUND'; end if;

  select coalesce(array_agg(id), '{}') into v_threads from threads where user_id = p_user;

  -- Deleting a message copies it into two archive tables (triggers), so the archives are cleared afterwards.
  delete from thread_messages where thread_id = any(v_threads);
  get diagnostics n = row_count; erased := erased || jsonb_build_object('thread_messages', n);
  delete from messages_archive where thread_id = any(v_threads);
  delete from thread_messages_archive where thread_id = any(v_threads::text[]);
  delete from thread_ledger where thread_id = any(v_threads::text[]);
  delete from anon_threads where thread_id = any(v_threads);

  -- Every table keyed by user_id that is erased outright.
  foreach t in array array[
    'affiliate_conversions','agent_jobs','api_keys','automations','context_embeddings','context_documents',
    'credits_ledger','drop_claims','earn_caps','fleet_dispatch','gw_rate_limits','harvest_jobs','hub_prefs',
    'mcp_servers','memory_items','monitor_events','monitors','neuron_ledger','node_sparks','notification_prefs',
    'notifications','offerwall_postbacks','org_members','owner_owners','push_subscriptions','redemptions',
    'referral_clicks','referral_codes','research_jobs','scheduled_tasks','shared_threads','site_changes','skills',
    'streaks','student_verifications','training_consent_audit','user_assets','user_connection_tokens',
    'user_connections','user_consents','user_cred_keys','user_credentials','user_devices','user_events',
    'user_plans','user_plugins','user_profiles_enriched','user_training_settings','watchlist','workflow_runs',
    'workflows','threads','spaces']
  loop
    execute format('delete from public.%I where user_id = %L', t, p_user);
    get diagnostics n = row_count;
    if n > 0 then erased := erased || jsonb_build_object(t, n); end if;
  end loop;

  delete from referral_claims where referred_id = p_user or referrer_id = p_user;
  delete from merchants where owner_user_id = p_user;
  delete from profiles where id = p_user;
  delete from api_rate_limits where identity like '%' || p_user::text || '%';

  -- Rows keyed by email address.
  -- The current address and any earlier one, unless somebody else signs in with it now.
  select coalesce(array_agg(x.e), '{}') into v_emails from (
    select v_email as e union select email from account_previous_emails where user_id = p_user) x
  where x.e is not null and not exists (select 1 from auth.users u where lower(u.email) = x.e and u.id <> p_user);
  delete from account_previous_emails where user_id = p_user;
  if cardinality(v_emails) > 0 then
    delete from auth_codes where lower(email) = any(v_emails);
    delete from invite_requests where lower(email) = any(v_emails);
    delete from org_allowlist where lower(email) = any(v_emails);
    delete from org_members where lower(email) = any(v_emails);
    delete from user_plans where lower(email) = any(v_emails);
    delete from teammate_template_assignments where lower(member_email) = any(v_emails);
  end if;

  -- Kept with identity removed.
  update api_usage_month set user_id = v_usage_id where user_id = p_user;
  get diagnostics n = row_count; kept := kept || jsonb_build_object('api_usage_month', n);
  update user_daily_spend set user_id = v_usage_id where user_id = p_user;
  get diagnostics n = row_count; kept := kept || jsonb_build_object('user_daily_spend', n);
  update gig_pay_reports set user_id = v_pay_id, meta = '{}'::jsonb where user_id = p_user;
  get diagnostics n = row_count; kept := kept || jsonb_build_object('gig_pay_reports', n);
  update analytics_events e set user_id = null, payload = coalesce((
      select jsonb_object_agg(p.key, p.value) from jsonb_each(e.payload) p
      where p.key = any (array['amount_usd','complexity','in_tokens','out_tokens','mode','ok','outcome','plan',
                               'purpose','skipped','source','sources','tool_loop_rounds','words'])), '{}'::jsonb)
    where e.user_id = p_user;
  get diagnostics n = row_count; kept := kept || jsonb_build_object('analytics_events', n);

  -- Login, identities, sessions, passkeys and any remaining cascading rows.
  delete from auth.users where id = p_user;
  insert into audit_logs (user_id, action, detail)
  values (p_user, 'account_deleted', 'data erased; usage and pay reports kept without identity');

  return jsonb_build_object('erased', erased, 'kept_without_identity', kept);
end $$;
