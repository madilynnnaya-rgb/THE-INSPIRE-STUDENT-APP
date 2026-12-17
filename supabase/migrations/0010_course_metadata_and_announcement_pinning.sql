-- Extend admin-editable course presentation metadata and announcement pinning.
alter table public.courses
  add column if not exists metadata jsonb not null default '{}'::jsonb;
alter table public.announcements
  add column if not exists is_pinned boolean not null default false;
