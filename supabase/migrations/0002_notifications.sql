create table notifications(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null, body text, link text,
  read_at timestamptz, created_at timestamptz not null default now());
create index on notifications(user_id, created_at desc);
alter table notifications enable row level security;
create policy "own notifications read" on notifications for select using(user_id=auth.uid());
create policy "own notifications mark read" on notifications for update using(user_id=auth.uid()) with check(user_id=auth.uid());
-- Users can only change read_at. Rows are created by the API with the service role.
revoke update on notifications from authenticated;
grant update(read_at) on notifications to authenticated;
alter publication supabase_realtime add table notifications;
