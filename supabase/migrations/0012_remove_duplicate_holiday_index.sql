-- The UNIQUE constraint already owns a unique index for holiday_date.
-- Remove the duplicate standalone index without changing uniqueness semantics.
drop index if exists public.academy_holidays_unique_date_idx;
