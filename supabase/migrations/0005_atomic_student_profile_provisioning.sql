-- Atomic account profile provisioning helpers. Only service_role may execute;
-- the Edge Function validates the requesting admin before calling these.
create unique index if not exists profiles_one_batch_admin_per_batch_idx
  on public.profiles (assigned_batch_id)
  where role = 'batch_admin';

create or replace function public.create_student_profile(
  p_user_id uuid,
  p_full_name text,
  p_batch_id uuid,
  p_phone text default null,
  p_father_name text default null,
  p_father_phone text default null,
  p_admission_date date default current_date,
  p_course_duration_months integer default null,
  p_created_by uuid default null
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_batch_order integer;
  v_next integer;
  v_code text;
  v_profile public.profiles%rowtype;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('iba-student-code:' || p_batch_id::text, 0)
  );

  select sort_order into v_batch_order
  from public.batches
  where id = p_batch_id and is_active = true;

  if not found then
    raise exception 'The selected batch does not exist or is inactive';
  end if;

  select coalesce(max((pg_catalog.regexp_match(student_code, '([0-9]+)$'))[1]::integer), 0) + 1
    into v_next
  from public.profiles
  where assigned_batch_id = p_batch_id
    and role = 'student'
    and student_code ~ '^IBA-B[1-4]-[0-9]+$';

  v_code := pg_catalog.format('IBA-B%s-%s', v_batch_order, pg_catalog.lpad(v_next::text, 3, '0'));

  insert into public.profiles (
    id, role, account_status, full_name, student_code, phone, father_name,
    father_phone, assigned_batch_id, admission_date, course_duration_months,
    created_by, must_change_password
  ) values (
    p_user_id, 'student', 'pending_activation', p_full_name, v_code, p_phone,
    p_father_name, p_father_phone, p_batch_id, p_admission_date,
    p_course_duration_months, p_created_by, true
  )
  returning * into v_profile;

  return v_profile;
end;
$$;

revoke all on function public.create_student_profile(uuid, text, uuid, text, text, text, date, integer, uuid)
  from public, anon, authenticated;
grant execute on function public.create_student_profile(uuid, text, uuid, text, text, text, date, integer, uuid)
  to service_role;
