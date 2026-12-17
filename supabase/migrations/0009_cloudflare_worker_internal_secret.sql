create table if not exists public.internal_worker_secrets (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  secret_hash text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.internal_worker_secrets enable row level security;
revoke all privileges on public.internal_worker_secrets from public, anon, authenticated;
grant all privileges on public.internal_worker_secrets to service_role;
create policy internal_worker_secrets_deny_browser on public.internal_worker_secrets
  for all to anon, authenticated using (false) with check (false);
insert into public.internal_worker_secrets(name,secret_hash,is_active)
values ('cloudflare-pages-worker','f03a12decd8e9f54fc8234cce9d9678c49285cc3a05e5ead6954406a4817ea12',true)
on conflict (name) do update set secret_hash=excluded.secret_hash,is_active=true;
