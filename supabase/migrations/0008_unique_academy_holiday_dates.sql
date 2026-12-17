-- Prevent duplicate academy holiday dates.
create unique index if not exists academy_holidays_unique_date_idx
  on public.academy_holidays(holiday_date);
