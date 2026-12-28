-- Invite-only leftover: a restrictive policy allowed only two addresses to read or write anything, so no other account's
-- history, spaces, files, connections or consent records could be saved. Each table keeps its own-rows-only policy.
-- Tables that drive paid background work (api_keys, api_usage_month, automations, monitors, monitor_events,
-- scheduled_tasks, research_jobs) stay restricted until opening them is decided.
do $$ declare t text; begin
  foreach t in array array['threads','thread_messages','spaces','context_documents','context_embeddings','user_assets','user_connections','user_consents','skills'] loop
    execute format('drop policy if exists "gw allowlist only" on public.%I', t);
  end loop;
end $$;
