-- Database permissions: server-only functions are no longer callable with the public key, internal tables are limited to
-- company staff, and per-user functions only act for the caller.

revoke execute on function admin_dau() from public, anon, authenticated;
grant execute on function admin_dau() to service_role;
revoke execute on function admin_retention() from public, anon, authenticated;
grant execute on function admin_retention() to service_role;
revoke execute on function admin_usage() from public, anon, authenticated;
grant execute on function admin_usage() to service_role;
revoke execute on function admin_user_messages(uuid,integer) from public, anon, authenticated;
grant execute on function admin_user_messages(uuid,integer) to service_role;
revoke execute on function admin_user_profile_detail(uuid) from public, anon, authenticated;
grant execute on function admin_user_profile_detail(uuid) to service_role;
revoke execute on function admin_user_threads(uuid,integer) from public, anon, authenticated;
grant execute on function admin_user_threads(uuid,integer) to service_role;
revoke execute on function admin_warden_health() from public, anon, authenticated;
grant execute on function admin_warden_health() to service_role;
revoke execute on function affiliate_event_ingest(text,text,text,uuid,numeric,uuid,text) from public, anon, authenticated;
grant execute on function affiliate_event_ingest(text,text,text,uuid,numeric,uuid,text) to service_role;
revoke execute on function brand_guard_check() from public, anon, authenticated;
grant execute on function brand_guard_check() to service_role;
revoke execute on function detect_heartbeat_gap() from public, anon, authenticated;
grant execute on function detect_heartbeat_gap() to service_role;
revoke execute on function get_offerwall_secret(text) from public, anon, authenticated;
grant execute on function get_offerwall_secret(text) to service_role;
revoke execute on function is_signin_allowed(text) from public, anon, authenticated;
grant execute on function is_signin_allowed(text) to service_role;
revoke execute on function notify_neuron_expiry() from public, anon, authenticated;
grant execute on function notify_neuron_expiry() to service_role;
revoke execute on function partner_offerwall_credit(text,text,uuid,numeric,jsonb) from public, anon, authenticated;
grant execute on function partner_offerwall_credit(text,text,uuid,numeric,jsonb) to service_role;
revoke execute on function referral_ensure_code(uuid) from public, anon, authenticated;
grant execute on function referral_ensure_code(uuid) to service_role;
revoke execute on function referral_get_code(uuid) from public, anon, authenticated;
grant execute on function referral_get_code(uuid) to service_role;
revoke execute on function student_bonus_grant(uuid,uuid) from public, anon, authenticated;
grant execute on function student_bonus_grant(uuid,uuid) to service_role;
revoke execute on function warden_bucket_audit() from public, anon, authenticated;
grant execute on function warden_bucket_audit() to service_role;
revoke execute on function warden_cron_status() from public, anon, authenticated;
grant execute on function warden_cron_status() to service_role;
revoke execute on function warden_rls_audit() from public, anon, authenticated;
grant execute on function warden_rls_audit() to service_role;
revoke execute on function warden_schema_hash() from public, anon, authenticated;
grant execute on function warden_schema_hash() to service_role;
revoke execute on function drops_create(text,integer,integer,timestamp with time zone,timestamp with time zone,numeric,numeric,integer,text) from public, anon;
grant execute on function drops_create(text,integer,integer,timestamp with time zone,timestamp with time zone,numeric,numeric,integer,text) to authenticated, service_role;
revoke execute on function gig_pay_report_submit(text,date,numeric,numeric,text,text) from public, anon;
grant execute on function gig_pay_report_submit(text,date,numeric,numeric,text,text) to authenticated, service_role;
revoke execute on function neuron_earn(text,text,integer,uuid,jsonb) from public, anon;
grant execute on function neuron_earn(text,text,integer,uuid,jsonb) to authenticated, service_role;
revoke execute on function neuron_redeem(text) from public, anon;
grant execute on function neuron_redeem(text) to authenticated, service_role;
revoke execute on function referral_claim(text) from public, anon;
grant execute on function referral_claim(text) to authenticated, service_role;
revoke execute on function streak_ping() from public, anon;
grant execute on function streak_ping() to authenticated, service_role;
revoke execute on function student_verification_confirm(text) from public, anon;
grant execute on function student_verification_confirm(text) to authenticated, service_role;
revoke execute on function student_verification_request(text) from public, anon;
grant execute on function student_verification_request(text) to authenticated, service_role;
revoke execute on function student_verification_status() from public, anon;
grant execute on function student_verification_status() to authenticated, service_role;

create or replace function public.is_platform_staff() returns boolean language sql stable set search_path = '' as
$$ select coalesce(lower(auth.jwt() ->> 'email') in ('bspain@spaincos.com', 'eval-bot@spaincos.com'), false) $$;
alter policy "guardians_select" on public.guardians using (public.is_platform_staff());
alter policy "fleet_registry_select" on public.fleet_registry using (public.is_platform_staff());
alter policy "webapp_catalog_select" on public.webapp_catalog using (public.is_platform_staff());
alter policy "webapp_write_log_select" on public.webapp_write_log using (public.is_platform_staff());
revoke all on public.owner_pnl_monthly from anon, authenticated;
revoke all on public.v_neuron_balance from anon;
alter view public.v_neuron_balance set (security_invoker = true);

CREATE OR REPLACE FUNCTION public.neuron_earn(p_action_type text, p_source_event_id text, p_amount_override integer DEFAULT NULL::integer, p_ref_user_id uuid DEFAULT NULL::uuid, p_meta jsonb DEFAULT '{}'::jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_action  earn_actions%ROWTYPE;
  v_award   integer;
  v_count   integer;
  v_balance integer;
  v_period_d text := to_char(now(), 'YYYY-MM-DD');
  v_period_m text := to_char(now(), 'YYYY-MM');
begin

  if current_setting('request.path', true) like '%/rpc/neuron_earn' and coalesce(auth.role(), '') <> 'service_role' then
    if p_action_type <> 'daily_login' then raise exception 'NEURONS_NOT_CLAIMABLE'; end if;
    p_amount_override := null;
    p_source_event_id := 'streak:' || auth.uid() || ':' || to_char(now() at time zone 'utc', 'YYYY-MM-DD');
    p_ref_user_id := null;
  end if;
  select * into v_action from public.earn_actions
    where action_type = p_action_type and active for update;

  if not found then
    raise exception 'NEURONS_UNKNOWN_ACTION: %', p_action_type;
  end if;

  -- idempotency: replay of the same source event is a no-op
  if exists (select 1 from public.neuron_ledger
             where source_event_id = p_source_event_id) then
    select coalesce(balance, 0) into v_balance from public.v_neuron_balance
      where user_id = auth.uid();
    return v_balance;
  end if;

  -- cooldown
  if v_action.cooldown_seconds > 0 then
    if exists (select 1 from public.neuron_ledger
                where user_id = auth.uid()
                  and action_type = p_action_type
                  and ts > now() - make_interval(secs => v_action.cooldown_seconds)) then
      raise exception 'NEURONS_COOLDOWN';
    end if;
  end if;

  -- daily cap
  if v_action.daily_cap is not null then
    insert into public.earn_caps (user_id, action_type, period_key, count)
      values (auth.uid(), p_action_type, v_period_d, 1)
      on conflict (user_id, action_type, period_key)
      do update set count = public.earn_caps.count + 1
      returning count into v_count;
    if v_count > v_action.daily_cap then
      raise exception 'NEURONS_CAP_DAILY';
    end if;
  end if;

  -- monthly cap
  if v_action.monthly_cap is not null then
    insert into public.earn_caps (user_id, action_type, period_key, count)
      values (auth.uid(), p_action_type, v_period_m, 1)
      on conflict (user_id, action_type, period_key)
      do update set count = public.earn_caps.count + 1
      returning count into v_count;
    if v_count > v_action.monthly_cap then
      raise exception 'NEURONS_CAP_MONTHLY';
    end if;
  end if;

  -- hard ceiling: 12,000 N/month across all sources
  if (select coalesce(sum(amount), 0) from public.neuron_ledger
       where user_id = auth.uid() and direction = 'earn'
         and ts >= date_trunc('month', now())) >= 12000 then
    raise exception 'NEURONS_MONTHLY_CEILING';
  end if;

  v_award := coalesce(p_amount_override, v_action.award_base);
  if v_award <= 0 then
    raise exception 'NEURONS_ZERO_AWARD';
  end if;

  insert into public.neuron_ledger
    (user_id, direction, amount, action_type, source_event_id, ref_user_id, expires_at, meta)
  values
    (auth.uid(), 'earn', v_award, p_action_type, p_source_event_id, p_ref_user_id,
     now() + interval '12 months', p_meta);

  select coalesce(balance, 0) into v_balance from public.v_neuron_balance
    where user_id = auth.uid();
  return v_balance;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.nearest_history_length(p_user uuid, p_query text)
 RETURNS double precision
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with asks as (
    select thread_id, content from (
      select m.thread_id, m.content, row_number() over (partition by m.thread_id order by m.created_at) rn
      from messages_archive m join threads t on t.id = m.thread_id
      where t.user_id = p_user and (p_user = auth.uid() or auth.role() = 'service_role') and m.role = 'user'
    ) x where rn = 1
  ),
  answers as (
    select thread_id, content from (
      select m.thread_id, m.content, row_number() over (partition by m.thread_id order by m.created_at) rn
      from messages_archive m join threads t on t.id = m.thread_id
      where t.user_id = p_user and (p_user = auth.uid() or auth.role() = 'service_role') and m.role = 'assistant'
    ) x where rn = 1
  )
  select avg(length(a.content))
  from (
    select a2.thread_id from asks a2
    where similarity(p_query, a2.content) > 0.25
    order by similarity(p_query, a2.content) desc limit 5
  ) top
  join answers a on a.thread_id = top.thread_id
$function$
;
CREATE OR REPLACE FUNCTION public.nearest_history_structure(p_user uuid, p_query text)
 RETURNS text
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with asks as (
    select thread_id, content from (
      select m.thread_id, m.content, row_number() over (partition by m.thread_id order by m.created_at) rn
      from messages_archive m join threads t on t.id = m.thread_id
      where t.user_id = p_user and (p_user = auth.uid() or auth.role() = 'service_role') and m.role = 'user'
    ) x where rn = 1
  ),
  answers as (
    select thread_id, content from (
      select m.thread_id, m.content, row_number() over (partition by m.thread_id order by m.created_at) rn
      from messages_archive m join threads t on t.id = m.thread_id
      where t.user_id = p_user and (p_user = auth.uid() or auth.role() = 'service_role') and m.role = 'assistant'
    ) x where rn = 1
  ),
  top as (
    select a2.thread_id, similarity(p_query, a2.content) as sim
    from asks a2
    where similarity(p_query, a2.content) > 0.4
    order by similarity(p_query, a2.content) desc limit 5
  ),
  votes as (
    select t.sim, (a.content ~ '^#[1-4] ' or a.content ~ '^\s*[-*] ') as st
    from top t join answers a on a.thread_id = t.thread_id
  )
  select case when count(*) = 0 then null
         when coalesce(sum(case when st then sim end), 0) >= coalesce(sum(case when not st then sim end), 0)
         then 'structured' else 'prose' end
  from votes
$function$
;
