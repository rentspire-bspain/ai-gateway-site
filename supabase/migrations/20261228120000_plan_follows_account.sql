-- A plan belongs to the account. The gateway now reads it by account ID; this keeps the address stored on the
-- plan row current too, so nothing is left under an address the member no longer uses.
create or replace function public.account_remember_email()
returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if old.email is not null and lower(old.email) is distinct from lower(coalesce(new.email, '')) then
    insert into public.account_previous_emails (user_id, email) values (old.id, lower(old.email)) on conflict do nothing;
    if new.email is not null then
      update public.user_plans set email = lower(new.email), updated_at = now() where user_id = old.id;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.account_remember_email() from public, anon, authenticated;
