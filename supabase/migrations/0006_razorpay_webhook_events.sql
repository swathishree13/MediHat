-- Store verified Razorpay webhook deliveries without exposing payment payloads to app users.
create table if not exists razorpay_webhook_events (
  id bigint generated always as identity primary key,
  provider_event_id text not null unique,
  event_type text not null,
  entity_id text,
  summary jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now()
);

alter table razorpay_webhook_events enable row level security;
revoke all on table razorpay_webhook_events from anon, authenticated;
grant all on table razorpay_webhook_events to service_role;
