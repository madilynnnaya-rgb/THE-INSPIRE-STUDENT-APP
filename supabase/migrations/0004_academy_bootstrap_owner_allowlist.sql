-- One-time owner-email allowlist for secure first Super Admin invitation.
-- The owner email is inserted only after the academy owner confirms it.
create table if not exists public.academy_bootstrap (
  singleton boolean primary key default true check (singleton),
  owner_email text not null,
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.academy_bootstrap enable row level security;
revoke all privileges on public.academy_bootstrap from public, anon, authenticated;
grant all privileges on public.academy_bootstrap to service_role;
create policy academy_bootstrap_deny_browser on public.academy_bootstrap
  for all to anon, authenticated using (false) with check (false);
