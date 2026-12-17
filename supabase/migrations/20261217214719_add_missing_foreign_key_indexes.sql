-- Add covering indexes for foreign keys introduced after the initial FK-index cleanup.
-- Safe additive indexes; no table data is changed.
create index if not exists idx_fk_academy_settings_updated_by
  on public.academy_settings (updated_by);
create index if not exists idx_fk_account_activation_tokens_created_by
  on public.account_activation_tokens (created_by);
create index if not exists idx_fk_account_activation_tokens_user_id
  on public.account_activation_tokens (user_id);
create index if not exists idx_fk_blog_posts_course_id
  on public.blog_posts (course_id);
create index if not exists idx_fk_testimonials_batch_id
  on public.testimonials (batch_id);
create index if not exists idx_fk_testimonials_course_id
  on public.testimonials (course_id);
