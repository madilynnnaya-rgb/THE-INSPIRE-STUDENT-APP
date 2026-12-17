alter table public.portfolio_items
  add column if not exists course_id uuid references public.courses(id) on delete set null;
create index if not exists portfolio_items_course_idx on public.portfolio_items(course_id);
