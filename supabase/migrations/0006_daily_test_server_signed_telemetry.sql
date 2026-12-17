-- Server-signed event telemetry for server-authoritative Daily Lecture Tests.
create table if not exists public.daily_test_telemetry (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.daily_test_attempts(id) on delete cascade,
  sequence_no bigint not null check (sequence_no > 0),
  event_type text not null check (event_type in ('tab_away','disconnect')),
  duration_seconds integer not null default 0 check (duration_seconds between 0 and 600),
  payload_hash text not null,
  signature text not null,
  received_at timestamptz not null default now(),
  unique(attempt_id, sequence_no)
);
create index if not exists idx_daily_test_telemetry_attempt on public.daily_test_telemetry(attempt_id, sequence_no);
alter table public.daily_test_telemetry enable row level security;
revoke all privileges on public.daily_test_telemetry from public, anon, authenticated;
grant all privileges on public.daily_test_telemetry to service_role;
create policy daily_test_telemetry_deny_browser on public.daily_test_telemetry
  for all to anon, authenticated using (false) with check (false);
