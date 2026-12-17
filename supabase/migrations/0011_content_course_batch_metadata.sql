-- Preserve course/category and batch context for admin-authored public content.
alter table public.blog_posts
  add column if not exists course_id uuid references public.courses(id) on delete set null,
  add column if not exists category text not null default 'Learning Resources';

alter table public.testimonials
  add column if not exists batch_id uuid references public.batches(id) on delete set null,
  add column if not exists course_id uuid references public.courses(id) on delete set null,
  add column if not exists course_title_en text not null default '';
