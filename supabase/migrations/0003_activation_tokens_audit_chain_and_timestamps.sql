-- Additional production primitives: single-use activation tokens, immutable
-- hash-chained admin audit, and consistent updated_at timestamps.

update public.courses set name_en = case slug
  when 'ms-office' then 'MS OFFICE (Excel, Word, Power Point)'
  when 'youtube' then 'YouTube'
  when 'facebook' then 'Facebook'
  when 'ai-website-development' then 'AI Website Development'
  when 'android-app-development' then 'Android App Development'
  else name_en end;

update public.course_modules set name_en = 'Power Point'
where slug = 'powerpoint' and exists (
  select 1 from public.courses c where c.id = course_modules.course_id and c.slug = 'ms-office'
);

create table if not exists public.account_activation_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique,
  expected_portal text not null check (expected_portal in ('student', 'admin')),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.account_activation_tokens enable row level security;
revoke all privileges on public.account_activation_tokens from public, anon, authenticated;
grant all privileges on public.account_activation_tokens to service_role;

create policy account_activation_tokens_deny_browser
  on public.account_activation_tokens
  for all to anon, authenticated
  using (false) with check (false);

create or replace function public.record_admin_audit(
  p_actor_id uuid,
  p_actor_role public.app_role,
  p_action_type text,
  p_entity_table text default null,
  p_entity_id uuid default null,
  p_batch_id uuid default null,
  p_before_state jsonb default null,
  p_after_state jsonb default null,
  p_reason text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor public.profiles%rowtype;
  v_previous_hash text;
  v_entry_id uuid := pg_catalog.gen_random_uuid();
  v_timestamp timestamptz := pg_catalog.clock_timestamp();
  v_payload text;
  v_hash text;
begin
  select * into v_actor
  from public.profiles
  where id = p_actor_id and account_status = 'active';

  if not found or v_actor.role <> p_actor_role
     or p_actor_role not in ('super_admin', 'batch_admin') then
    raise exception 'Audit actor is not an active authorized administrator';
  end if;

  if p_actor_role = 'batch_admin'
     and p_batch_id is distinct from v_actor.assigned_batch_id then
    raise exception 'Batch Admin audit scope mismatch';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(741239871234::bigint);

  select entry_hash into v_previous_hash
  from public.admin_audit_logs
  order by server_timestamp desc, id desc
  limit 1;

  v_payload := pg_catalog.concat_ws('|',
    v_entry_id::text,
    p_actor_id::text,
    p_actor_role::text,
    p_action_type,
    coalesce(p_entity_table, ''),
    coalesce(p_entity_id::text, ''),
    coalesce(p_batch_id::text, ''),
    coalesce(p_before_state::text, ''),
    coalesce(p_after_state::text, ''),
    coalesce(p_reason, ''),
    v_timestamp::text,
    coalesce(v_previous_hash, '')
  );

  v_hash := pg_catalog.encode(
    extensions.digest(pg_catalog.convert_to(v_payload, 'UTF8'), 'sha256'),
    'hex'
  );

  insert into public.admin_audit_logs (
    id, actor_id, actor_role, action_type, entity_table, entity_id, batch_id,
    before_state, after_state, reason, server_timestamp, previous_hash, entry_hash
  ) values (
    v_entry_id, p_actor_id, p_actor_role, p_action_type, p_entity_table, p_entity_id, p_batch_id,
    p_before_state, p_after_state, p_reason, v_timestamp, v_previous_hash, v_hash
  );

  return v_entry_id;
end;
$$;

revoke all on function public.record_admin_audit(uuid, public.app_role, text, text, uuid, uuid, jsonb, jsonb, text)
  from public, anon, authenticated;
grant execute on function public.record_admin_audit(uuid, public.app_role, text, text, uuid, uuid, jsonb, jsonb, text)
  to service_role;

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function private.touch_updated_at() from public, anon, authenticated;
grant execute on function private.touch_updated_at() to service_role;

do $$
declare
  t record;
begin
  for t in
    select distinct table_name
    from information_schema.columns
    where table_schema = 'public'
      and column_name = 'updated_at'
      and table_name <> 'admin_audit_logs'
  loop
    execute pg_catalog.format('drop trigger if exists touch_updated_at on public.%I', t.table_name);
    execute pg_catalog.format(
      'create trigger touch_updated_at before update on public.%I for each row execute function private.touch_updated_at()',
      t.table_name
    );
  end loop;
end $$;
