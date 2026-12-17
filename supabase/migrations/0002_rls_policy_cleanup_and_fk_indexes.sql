-- RLS policy cleanup and FK index coverage for the initial academy schema.
-- Public can only read published syllabus rows; private helper returns NULL
-- for anonymous requests. Admins can additionally read drafts.
grant usage on schema private to anon;
grant execute on function private.current_app_role() to anon;

drop policy if exists syllabus_published_read on public.syllabus_items;
drop policy if exists syllabus_admin_draft_read on public.syllabus_items;
create policy syllabus_published_or_admin_read on public.syllabus_items
  for select to anon, authenticated using (
    status = 'published'
    or (select private.current_app_role()) in ('super_admin', 'batch_admin')
  );

-- Explicit deny policies document that answer keys are server-only and remove
-- ambiguous "RLS enabled without policy" warnings. service_role bypasses RLS.
create policy daily_test_answer_keys_deny_browser on public.daily_test_answer_keys
  for select to anon, authenticated using (false);
create policy typing_course_answer_keys_deny_browser on public.typing_course_answer_keys
  for select to anon, authenticated using (false);

-- Add a covering index to every public-schema FK that currently lacks one.
-- Index names are deterministic; existing suitable indexes are preserved.
do $$
declare
  fk record;
  cols text;
  idx_name text;
begin
  for fk in
    select c.conrelid, c.conkey, c.conname, tbl.relname as table_name
    from pg_constraint c
    join pg_class tbl on tbl.oid = c.conrelid
    join pg_namespace ns on ns.oid = tbl.relnamespace
    where c.contype = 'f'
      and ns.nspname = 'public'
  loop
    if not exists (
      select 1
      from pg_index i
      where i.indrelid = fk.conrelid
        and i.indisvalid
        and i.indpred is null
        and (
          select array_agg(k.attnum::smallint order by k.ordinality)
          from unnest(i.indkey) with ordinality as k(attnum, ordinality)
          where k.ordinality <= cardinality(fk.conkey)
            and k.ordinality <= i.indnkeyatts
        ) = fk.conkey
    ) then
      select string_agg(format('%I', a.attname), ', ' order by u.ordinality)
        into cols
      from unnest(fk.conkey) with ordinality as u(attnum, ordinality)
      join pg_attribute a
        on a.attrelid = fk.conrelid and a.attnum = u.attnum;

      idx_name := left('idx_fk_' || fk.table_name || '_' || fk.conname, 63);
      execute format(
        'create index if not exists %I on %s (%s)',
        idx_name, fk.conrelid::regclass, cols
      );
    end if;
  end loop;
end $$;
