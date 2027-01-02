-- The QA account's password had been committed to this public repository. It was rotated; it also stops being staff:
-- no staff tables, no allowlisted tables (which were readable across all users), no admin console.
create or replace function public.is_platform_staff() returns boolean language sql stable set search_path = '' as
$$ select coalesce(lower(auth.jwt() ->> 'email') = 'bspain@spaincos.com', false) $$;
create or replace function public.gw_is_allowed_user() returns boolean language sql stable set search_path = '' as
$$ select coalesce(lower(auth.jwt() ->> 'email') = 'bspain@spaincos.com', false) $$;
