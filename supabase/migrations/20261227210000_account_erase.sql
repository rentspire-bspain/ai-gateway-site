-- Account deletion (owner decision 2026-12-27): erase the person's data, keep usage and pay reports with identity removed.
-- One function, one transaction: it either erases everything or nothing. Used by the account-controls
-- function (self-service) and admin_user_delete (owner console).
-- Kept, with identity removed: api_usage_month, user_daily_spend (new random id), gig_pay_reports (new random id,
-- meta cleared), analytics_events (user id removed; payload cut to numeric/category fields).
-- Kept as is: audit_logs, audit_events (append-only security records).
-- These records are de-identified, not guaranteed anonymous. The privacy policy says so.
-- qa/account-erase-coverage.py fails when a new user-keyed table appears that this function does not handle.

alter table public.api_usage_month drop constraint if exists api_usage_month_user_id_fkey;
alter table public.gig_pay_reports drop constraint if exists gig_pay_reports_user_id_fkey;

create or replace function public.account_files(p_user uuid)
returns table(bucket text, name text)
language sql security definer set search_path = '' as $$
  select o.bucket_id::text, o.name::text from storage.objects o
  where o.owner_id = p_user::text or o.owner = p_user
$$;

create or replace function public.account_summary(p_user uuid)
returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object(
    'threads', (select count(*) from threads where user_id = p_user),
    'thread_messages', (select count(*) from thread_messages where thread_id in (select id from threads where user_id = p_user)),
    'memory_entries', (select count(*) from memory_items where user_id = p_user),
    'artifacts', (select count(*) from public.account_files(p_user)))
$$;

create or replace function public.account_erase(p_user uuid)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_email text;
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
  if v_email is not null then
    delete from auth_codes where lower(email) = v_email;
    delete from invite_requests where lower(email) = v_email;
    delete from org_allowlist where lower(email) = v_email;
    delete from org_members where lower(email) = v_email;
    delete from user_plans where lower(email) = v_email;
    delete from teammate_template_assignments where lower(member_email) = v_email;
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

create or replace function public.admin_user_delete(p_user uuid)
returns integer
language plpgsql security definer set search_path = public as $$
begin
  perform public.account_erase(p_user);
  return 1;
end $$;

revoke all on function public.account_files(uuid), public.account_summary(uuid), public.account_erase(uuid),
  public.admin_user_delete(uuid) from public, anon, authenticated;
grant execute on function public.account_files(uuid), public.account_summary(uuid), public.account_erase(uuid),
  public.admin_user_delete(uuid) to service_role;
