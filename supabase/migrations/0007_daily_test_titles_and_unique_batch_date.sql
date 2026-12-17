-- Store the administrator-provided title and enforce one daily test per batch/day.
alter table public.daily_tests
  add column if not exists title_en text not null default 'Daily Lecture Test',
  add column if not exists title_ur text not null default 'روزانہ لیکچر ٹیسٹ';

create unique index if not exists daily_tests_one_per_batch_day_idx
  on public.daily_tests(batch_id, scheduled_for_date);
