-- The app re-saved history by deleting a thread's messages and writing back its local copy, which can be trimmed to
-- the last few turns. Signed-in clients may no longer delete single messages. Deleting a thread still removes its
-- messages (foreign key cascade), and account deletion runs with the service role.
drop policy if exists "no client message deletes" on public.thread_messages;
create policy "no client message deletes" on public.thread_messages as restrictive for delete to authenticated using (false);
