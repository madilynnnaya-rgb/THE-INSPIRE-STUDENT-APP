create table if not exists public.academy_settings (
  setting_key text primary key,
  setting_value jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.academy_settings enable row level security;
revoke all privileges on public.academy_settings from public, anon, authenticated;
grant all privileges on public.academy_settings to service_role;
drop policy if exists academy_settings_deny_browser on public.academy_settings;
create policy academy_settings_deny_browser on public.academy_settings
  for all to anon, authenticated using (false) with check (false);
insert into public.academy_settings(setting_key,setting_value)
values ('schedule_mode','{"mode":"live_pkt"}'::jsonb)
on conflict (setting_key) do nothing;
