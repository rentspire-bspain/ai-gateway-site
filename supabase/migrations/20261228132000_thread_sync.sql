-- Add-only merge of a client's copy of a thread. A turn counts as present when its role and first 200 characters
-- (whitespace collapsed) match, so the server's own copy of an answer is not duplicated by the client's rendering.
-- Runs as the caller: row security still limits it to the caller's own threads.
create or replace function public.thread_sync(p_thread uuid, p_rows jsonb) returns integer
language plpgsql security invoker set search_path = public as $$
declare n integer;
begin
  insert into thread_messages (thread_id, role, content, sources, related, created_at)
  select p_thread, r->>'role', r->>'content', nullif(r->'sources', 'null'::jsonb), nullif(r->'related', 'null'::jsonb),
         now() + i * interval '1 microsecond'
  from jsonb_array_elements(p_rows) with ordinality as x(r, i)
  where not exists (select 1 from thread_messages m where m.thread_id = p_thread and m.role = r->>'role'
    and left(regexp_replace(m.content, '\s+', ' ', 'g'), 200) = left(regexp_replace(r->>'content', '\s+', ' ', 'g'), 200))
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.thread_sync(uuid, jsonb) from public, anon;
grant execute on function public.thread_sync(uuid, jsonb) to authenticated;
