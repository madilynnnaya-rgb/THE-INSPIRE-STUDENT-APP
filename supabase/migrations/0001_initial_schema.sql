-- The Inspire Business Academy Sadiqabad — Initial Supabase PostgreSQL Migration
-- Derived strictly from 05_Backend_Schema.md.
-- Timezone policy: Store UTC timestamps (timestamptz); business scheduling in Asia/Karachi (PKT).
-- Security: No plaintext passwords stored; Supabase Auth owns credentials.

create extension if not exists "pgcrypto";

-- 1. Enumerated types
do $$ begin
  create type app_role as enum ('super_admin', 'batch_admin', 'student');
exception when duplicate_object then null; end $$;

do $$ begin
  create type account_status as enum ('pending_activation', 'active', 'inactive', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type batch_group as enum ('girls', 'boys');
exception when duplicate_object then null; end $$;

do $$ begin
  create type attendance_status as enum ('present', 'late', 'absent', 'leave');
exception when duplicate_object then null; end $$;

do $$ begin
  create type typing_language as enum ('en', 'ur');
exception when duplicate_object then null; end $$;

do $$ begin
  create type typing_session_status as enum ('locked_late_arrival', 'in_progress', 'completed', 'invalidated', 'flagged', 'missed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type content_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type inquiry_status as enum ('new', 'contacted', 'converted', 'closed', 'spam');
exception when duplicate_object then null; end $$;

do $$ begin
  create type portfolio_visibility as enum ('private', 'share_link', 'public_showcase');
exception when duplicate_object then null; end $$;

do $$ begin
  create type approval_status as enum ('pending', 'approved', 'rejected', 'revoked');
exception when duplicate_object then null; end $$;

do $$ begin
  create type test_status as enum ('draft', 'scheduled', 'active', 'closed', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type attempt_status as enum ('in_progress', 'submitted', 'auto_finalized', 'flagged', 'invalidated');
exception when duplicate_object then null; end $$;

do $$ begin
  create type fee_record_status as enum ('pending', 'partial', 'paid', 'overdue', 'voided');
exception when duplicate_object then null; end $$;

do $$ begin
  create type certificate_status as enum ('active', 'revoked', 'expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type badge_kind as enum ('overall_mastery', 'typing_level', 'milestone');
exception when duplicate_object then null; end $$;

do $$ begin
  create type period_kind as enum ('weekly', 'monthly', 'course_cycle');
exception when duplicate_object then null; end $$;

-- 2. Batches (4 fixed PKT batches)
create table if not exists batches (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  group_label batch_group not null,
  start_time time not null,
  end_time time not null,
  sort_order smallint unique not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Profiles (staged without avatar_media_id FK first to avoid circular dependency with media_objects)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role app_role not null,
  account_status account_status not null default 'pending_activation',
  full_name text not null,
  student_code text unique null,
  phone text null,
  father_name text null,
  father_phone text null,
  assigned_batch_id uuid null references batches(id) on delete restrict,
  admission_date date null,
  course_duration_months integer null check (course_duration_months is null or course_duration_months > 0),
  avatar_media_id uuid null,
  created_by uuid null references profiles(id) on delete set null,
  updated_by uuid null references profiles(id) on delete set null,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_batch_admin_scope check (role <> 'batch_admin' or assigned_batch_id is not null),
  constraint chk_student_scope check (role <> 'student' or assigned_batch_id is not null)
);

-- 4. Media Objects (Cloudflare R2 metadata only)
create table if not exists media_objects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid null references profiles(id) on delete set null,
  bucket_scope text not null check (bucket_scope in ('private', 'public')),
  object_key text unique not null,
  original_filename text null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0),
  checksum_sha256 text null,
  purpose text not null,
  visibility text not null,
  processing_status text not null default 'ready',
  created_at timestamptz not null default now(),
  deleted_at timestamptz null
);

-- Add deferred FK from profiles.avatar_media_id -> media_objects.id
do $$ begin
  alter table profiles
    add constraint fk_profiles_avatar_media
    foreign key (avatar_media_id) references media_objects(id) on delete set null;
exception when duplicate_object then null; end $$;

-- 5. Courses, Modules, Enrolments, Syllabus, Lectures
create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name_en text not null,
  name_ur text not null,
  description_en text null,
  description_ur text null,
  category text not null default 'category_a',
  sort_order smallint unique not null check (sort_order between 1 and 10),
  is_active boolean not null default true,
  created_by uuid null references profiles(id) on delete set null,
  updated_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  slug text not null,
  name_en text not null,
  name_ur text not null,
  sort_order smallint not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, slug)
);

create table if not exists student_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  course_id uuid not null references courses(id) on delete restrict,
  module_id uuid null references course_modules(id) on delete restrict,
  start_date date not null default current_date,
  end_date date null,
  status text not null default 'active',
  assigned_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists idx_unique_active_enrollment
  on student_enrollments (student_id, course_id, coalesce(module_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where status = 'active';

create table if not exists syllabus_items (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  module_id uuid null references course_modules(id) on delete cascade,
  parent_id uuid null references syllabus_items(id) on delete cascade,
  title_en text not null,
  title_ur text not null,
  description_en text null,
  description_ur text null,
  item_type text not null default 'module',
  sort_order integer not null default 1,
  status content_status not null default 'published',
  created_by uuid null references profiles(id) on delete set null,
  updated_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists lectures (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references batches(id) on delete restrict,
  course_id uuid not null references courses(id) on delete restrict,
  module_id uuid null references course_modules(id) on delete restrict,
  syllabus_item_id uuid null references syllabus_items(id) on delete set null,
  instructional_date date not null,
  title_en text not null,
  title_ur text not null,
  body_en text null,
  body_ur text null,
  external_video_url text null,
  status content_status not null default 'published',
  created_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Public Content, Announcements, Sources, Inquiries
create table if not exists site_pages (
  id uuid primary key default gen_random_uuid(),
  page_key text not null,
  locale text not null check (locale in ('en', 'ur')),
  title text not null,
  content_json jsonb not null default '{}'::jsonb,
  status content_status not null default 'published',
  published_at timestamptz null,
  updated_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (page_key, locale)
);

create table if not exists social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  display_name text not null,
  url text not null,
  is_active boolean not null default true,
  sort_order smallint not null default 1,
  updated_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title_en text not null,
  title_ur text not null,
  excerpt_en text null,
  excerpt_ur text null,
  body_en text not null,
  body_ur text not null,
  cover_media_id uuid null references media_objects(id) on delete set null,
  status content_status not null default 'published',
  published_at timestamptz null,
  author_label text null,
  created_by uuid null references profiles(id) on delete set null,
  updated_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  quote_en text not null,
  quote_ur text null,
  student_id uuid null references profiles(id) on delete set null,
  consent_recorded_at timestamptz null,
  consent_media_id uuid null references media_objects(id) on delete set null,
  status approval_status not null default 'pending',
  published_at timestamptz null,
  created_by uuid null references profiles(id) on delete set null,
  approved_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_ur text not null,
  body_en text not null,
  body_ur text not null,
  audience text not null default 'students',
  batch_id uuid null references batches(id) on delete cascade,
  status content_status not null default 'published',
  publish_at timestamptz null,
  published_at timestamptz null,
  created_by uuid null references profiles(id) on delete set null,
  updated_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists inquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  course_id uuid null references courses(id) on delete set null,
  module_id uuid null references course_modules(id) on delete set null,
  preferred_batch_id uuid null references batches(id) on delete set null,
  message text null,
  privacy_consent boolean not null default true,
  status inquiry_status not null default 'new',
  source_ip_hash text null,
  handled_by uuid null references profiles(id) on delete set null,
  internal_notes text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists source_resources (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_ur text null,
  description_en text null,
  description_ur text null,
  resource_type text not null check (resource_type in ('document', 'pdf', 'prompt_file', 'video_link', 'external_link')),
  course_id uuid null references courses(id) on delete set null,
  module_id uuid null references course_modules(id) on delete set null,
  batch_id uuid null references batches(id) on delete set null,
  media_object_id uuid null references media_objects(id) on delete set null,
  external_url text null,
  status content_status not null default 'published',
  published_at timestamptz null,
  created_by uuid null references profiles(id) on delete set null,
  updated_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Attendance, Holidays, Category B Typing, Diary
create table if not exists academy_holidays (
  id uuid primary key default gen_random_uuid(),
  holiday_date date unique not null,
  title_en text not null,
  title_ur text not null,
  notes text null,
  is_active boolean not null default true,
  created_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists attendance_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  batch_id uuid not null references batches(id) on delete restrict,
  instructional_date date not null,
  status attendance_status not null,
  clock_in_at timestamptz null,
  clock_out_at timestamptz null,
  late_minutes integer not null default 0 check (late_minutes >= 0),
  admin_note text null,
  marked_by uuid null references profiles(id) on delete set null,
  updated_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, instructional_date)
);

create table if not exists typing_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  instructional_date date not null,
  language typing_language not null,
  slot_start_at timestamptz not null,
  slot_end_at timestamptz not null,
  started_at timestamptz null,
  completed_at timestamptz null,
  active_seconds integer not null default 0 check (active_seconds >= 0),
  official_wpm numeric(8,2) null,
  official_accuracy numeric(5,2) null check (official_accuracy is null or (official_accuracy >= 0 and official_accuracy <= 100)),
  status typing_session_status not null,
  disconnect_count smallint not null default 0 check (disconnect_count >= 0),
  disconnect_total_seconds integer not null default 0 check (disconnect_total_seconds >= 0),
  integrity_flags jsonb not null default '[]'::jsonb,
  server_session_nonce_hash text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, instructional_date)
);

create table if not exists typing_telemetry_batches (
  id uuid primary key default gen_random_uuid(),
  typing_session_id uuid not null references typing_sessions(id) on delete cascade,
  sequence_no bigint not null,
  payload jsonb not null,
  signature text not null,
  payload_hash text not null,
  received_at timestamptz not null default now(),
  focus_state_valid boolean not null default true,
  unique (typing_session_id, sequence_no)
);

create table if not exists daily_diary_entries (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  instructional_date date not null,
  summary text not null,
  media_object_id uuid not null references media_objects(id) on delete restrict,
  status text not null default 'submitted' check (status in ('submitted', 'valid', 'invalid', 'deleted')),
  moderation_note text null,
  reviewed_by uuid null references profiles(id) on delete set null,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, instructional_date)
);

-- 8. Category A Bilingual Typing Course (separate from Category B)
create table if not exists typing_course_rounds (
  id uuid primary key default gen_random_uuid(),
  round_number smallint unique not null check (round_number between 1 and 10),
  title_en text not null,
  title_ur text not null,
  description_en text null,
  description_ur text null,
  pass_percent numeric(5,2) not null default 70.00,
  is_active boolean not null default true,
  created_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists typing_course_questions (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references typing_course_rounds(id) on delete cascade,
  question_number smallint not null check (question_number between 1 and 10),
  question_type text not null check (question_type in ('mcq', 'short_typed', 'long_typed', 'typing_task')),
  prompt_en text not null,
  prompt_ur text null,
  options_json jsonb null,
  points numeric(6,2) not null default 1.00,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (round_id, question_number)
);

create table if not exists typing_course_answer_keys (
  question_id uuid primary key references typing_course_questions(id) on delete cascade,
  answer_key_json jsonb not null,
  explanation_en text null,
  explanation_ur text null,
  updated_by uuid null references profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists typing_course_attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  round_id uuid not null references typing_course_rounds(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz null,
  score_percent numeric(5,2) null,
  status attempt_status not null default 'in_progress',
  passed boolean null,
  graded_by uuid null references profiles(id) on delete set null,
  integrity_flags jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists typing_course_responses (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references typing_course_attempts(id) on delete cascade,
  question_id uuid not null references typing_course_questions(id) on delete cascade,
  response_json jsonb not null,
  awarded_points numeric(6,2) null,
  is_correct boolean null,
  graded_at timestamptz null,
  unique (attempt_id, question_id)
);

create table if not exists typing_lessons (
  id uuid primary key default gen_random_uuid(),
  lesson_number integer unique not null,
  title_en text not null,
  title_ur text not null,
  target_wpm numeric(8,2) null,
  target_accuracy numeric(5,2) null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists typing_lesson_completions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  lesson_id uuid not null references typing_lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  official_wpm numeric(8,2) not null,
  official_accuracy numeric(5,2) not null,
  valid_session boolean not null default true,
  source_typing_session_id uuid null references typing_sessions(id) on delete set null,
  unique (student_id, lesson_id)
);

-- 9. Daily Lecture Tests (20-40 MCQs, 25m window, post-7 PM PKT answer release)
create table if not exists daily_tests (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references batches(id) on delete restrict,
  course_id uuid not null references courses(id) on delete restrict,
  module_id uuid null references course_modules(id) on delete restrict,
  lecture_id uuid not null references lectures(id) on delete restrict,
  scheduled_for_date date not null,
  window_start_at timestamptz not null,
  window_end_at timestamptz not null,
  duration_minutes smallint not null default 25 check (duration_minutes = 25),
  question_count smallint not null check (question_count between 20 and 40),
  status test_status not null default 'scheduled',
  answer_release_at timestamptz not null,
  created_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists daily_test_questions (
  id uuid primary key default gen_random_uuid(),
  daily_test_id uuid not null references daily_tests(id) on delete cascade,
  question_number smallint not null,
  prompt_en text not null,
  prompt_ur text null,
  points numeric(6,2) not null default 1.00,
  created_at timestamptz not null default now(),
  unique (daily_test_id, question_number)
);

create table if not exists daily_test_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references daily_test_questions(id) on delete cascade,
  option_key text not null,
  option_text_en text not null,
  option_text_ur text null,
  sort_order smallint not null,
  unique (question_id, option_key)
);

create table if not exists daily_test_answer_keys (
  question_id uuid primary key references daily_test_questions(id) on delete cascade,
  correct_option_id uuid not null references daily_test_options(id) on delete restrict,
  explanation_en text null,
  explanation_ur text null,
  updated_by uuid null references profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists daily_test_attempts (
  id uuid primary key default gen_random_uuid(),
  daily_test_id uuid not null references daily_tests(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  hard_deadline timestamptz not null,
  submitted_at timestamptz null,
  score_percent numeric(5,2) null check (score_percent is null or (score_percent >= 0 and score_percent <= 100)),
  correct_count smallint null,
  total_questions smallint not null,
  status attempt_status not null default 'in_progress',
  disconnect_count smallint not null default 0,
  disconnect_total_seconds integer not null default 0,
  tab_away_count integer not null default 0,
  integrity_flags jsonb not null default '[]'::jsonb,
  rank_eligible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (daily_test_id, student_id)
);

create table if not exists daily_test_responses (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references daily_test_attempts(id) on delete cascade,
  question_id uuid not null references daily_test_questions(id) on delete cascade,
  selected_option_id uuid null references daily_test_options(id) on delete set null,
  is_correct boolean null,
  awarded_points numeric(6,2) null,
  answered_at timestamptz null,
  unique (attempt_id, question_id)
);

-- 10. Fees & Payments (PKR only)
create table if not exists fee_plans (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  currency text not null default 'PKR' check (currency = 'PKR'),
  total_fee numeric(12,2) not null check (total_fee >= 0),
  discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0),
  adjustment_amount numeric(12,2) not null default 0,
  notes text null,
  status text not null default 'active',
  effective_from date not null default current_date,
  created_by uuid null references profiles(id) on delete set null,
  updated_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists fee_installments (
  id uuid primary key default gen_random_uuid(),
  fee_plan_id uuid not null references fee_plans(id) on delete cascade,
  sequence_no smallint not null,
  period_label text not null,
  due_date date null,
  amount_due numeric(12,2) not null check (amount_due >= 0),
  status fee_record_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (fee_plan_id, sequence_no)
);

create table if not exists fee_payments (
  id uuid primary key default gen_random_uuid(),
  fee_plan_id uuid not null references fee_plans(id) on delete restrict,
  installment_id uuid null references fee_installments(id) on delete set null,
  student_id uuid not null references profiles(id) on delete restrict,
  amount_paid numeric(12,2) not null check (amount_paid > 0),
  currency text not null default 'PKR' check (currency = 'PKR'),
  paid_at timestamptz not null default now(),
  period_covered text null,
  payment_method text null,
  reference text null,
  receipt_number text unique null,
  receipt_media_id uuid null references media_objects(id) on delete set null,
  notes text null,
  status fee_record_status not null default 'paid',
  voided_at timestamptz null,
  void_reason text null,
  recorded_by uuid null references profiles(id) on delete set null,
  updated_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 11. Portfolio, Badges, Certificates, Ranking, Showcase
create table if not exists portfolio_items (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  description text null,
  item_type text not null check (item_type in ('file', 'external_link')),
  media_object_id uuid null references media_objects(id) on delete set null,
  external_url text null,
  visibility portfolio_visibility not null default 'private',
  consent_status approval_status not null default 'pending',
  consent_recorded_at timestamptz null,
  approved_by uuid null references profiles(id) on delete set null,
  approved_at timestamptz null,
  share_token_hash text null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists student_badges (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  badge_kind badge_kind not null,
  badge_code text not null,
  title_en text not null,
  title_ur text not null,
  level_number integer null,
  tier text null,
  awarded_at timestamptz not null default now(),
  period_start date null,
  period_end date null,
  evidence_json jsonb not null default '{}'::jsonb,
  awarded_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists certificates (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete restrict,
  certificate_type text not null default 'completion',
  credential_title text not null,
  issue_date date not null default current_date,
  signatory_name text not null default 'Mr. Adeel Bhatti',
  signatory_role text null,
  pdf_media_id uuid null references media_objects(id) on delete set null,
  verification_nonce_hash text unique not null,
  status certificate_status not null default 'active',
  revoked_at timestamptz null,
  revocation_reason text null,
  issued_by uuid null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists ranking_snapshots (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  batch_id uuid not null references batches(id) on delete restrict,
  period_kind period_kind not null,
  period_start date not null,
  period_end date not null,
  typing_score numeric(6,2) not null,
  english_typing_component numeric(6,2) not null,
  urdu_typing_component numeric(6,2) not null,
  tests_score numeric(6,2) not null,
  diary_score numeric(6,2) not null,
  attendance_score numeric(6,2) not null,
  punctuality_score numeric(6,2) not null,
  composite_score numeric(6,2) not null check (composite_score >= 0 and composite_score <= 100),
  rank_in_batch integer null,
  rank_academy integer null,
  computed_at timestamptz not null default now(),
  unique (student_id, period_kind, period_start, period_end)
);

create table if not exists showcase_awards (
  id uuid primary key default gen_random_uuid(),
  award_type text not null check (award_type in ('student_of_week', 'student_of_month')),
  student_id uuid not null references profiles(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  ranking_snapshot_id uuid null references ranking_snapshots(id) on delete set null,
  status approval_status not null default 'approved',
  override_reason text null,
  approved_by uuid null references profiles(id) on delete set null,
  published_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 12. Governance, Audit Log (append-only hash chain), and AI Action Proposals
create table if not exists admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid null references profiles(id) on delete set null,
  actor_role app_role not null,
  action_type text not null,
  entity_table text not null,
  entity_id uuid null,
  batch_id uuid null references batches(id) on delete set null,
  before_state jsonb null,
  after_state jsonb null,
  reason text null,
  server_timestamp timestamptz not null default now(),
  previous_hash text null,
  entry_hash text unique not null
);

create table if not exists ai_action_proposals (
  id uuid primary key default gen_random_uuid(),
  requested_by uuid not null references profiles(id) on delete cascade,
  batch_id uuid null references batches(id) on delete set null,
  action_type text not null,
  tool_name text not null,
  target_summary text not null,
  proposed_payload jsonb not null,
  preview_before jsonb null,
  preview_after jsonb null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'executed', 'failed', 'expired')),
  approved_by uuid null references profiles(id) on delete set null,
  approved_at timestamptz null,
  executed_at timestamptz null,
  execution_result jsonb null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 13. Canonical Indexes
create index if not exists idx_profiles_role_batch on profiles (role, assigned_batch_id);
create index if not exists idx_attendance_batch_date on attendance_records (batch_id, instructional_date, status);
create index if not exists idx_typing_status_date on typing_sessions (status, instructional_date);
create index if not exists idx_daily_tests_batch_date on daily_tests (batch_id, scheduled_for_date, status);
create index if not exists idx_fee_payments_student_paid on fee_payments (student_id, paid_at desc);
create index if not exists idx_ranking_composite on ranking_snapshots (period_kind, period_start, period_end, composite_score desc);
create index if not exists idx_audit_logs_ts on admin_audit_logs (server_timestamp desc);
create index if not exists idx_ai_proposals_actor on ai_action_proposals (requested_by, status);

-- 14. Security Helper Functions & Row-Level Security
create or replace function current_app_role() returns app_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid();
$$;

create or replace function current_batch_id() returns uuid
language sql stable security definer set search_path = public as $$
  select assigned_batch_id from profiles where id = auth.uid();
$$;

create or replace function is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'super_admin' from profiles where id = auth.uid()), false);
$$;

create or replace function can_access_batch(target_batch_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select is_super_admin() or (current_app_role() = 'batch_admin' and current_batch_id() = target_batch_id);
$$;

-- Enable RLS across all operational and private tables
alter table profiles enable row level security;
alter table student_enrollments enable row level security;
alter table attendance_records enable row level security;
alter table typing_sessions enable row level security;
alter table typing_telemetry_batches enable row level security;
alter table daily_diary_entries enable row level security;
alter table daily_test_answer_keys enable row level security;
alter table daily_test_attempts enable row level security;
alter table daily_test_responses enable row level security;
alter table typing_course_answer_keys enable row level security;
alter table typing_course_attempts enable row level security;
alter table fee_plans enable row level security;
alter table fee_installments enable row level security;
alter table fee_payments enable row level security;
alter table media_objects enable row level security;
alter table portfolio_items enable row level security;
alter table certificates enable row level security;
alter table inquiries enable row level security;
alter table admin_audit_logs enable row level security;
alter table ai_action_proposals enable row level security;

-- Core RLS Policies
create policy "profiles_select_scoped" on profiles for select using (
  id = auth.uid() or is_super_admin() or (current_app_role() = 'batch_admin' and assigned_batch_id = current_batch_id())
);

create policy "attendance_select_scoped" on attendance_records for select using (
  student_id = auth.uid() or can_access_batch(batch_id)
);

create policy "attendance_admin_write" on attendance_records for all using (
  can_access_batch(batch_id)
) with check (can_access_batch(batch_id));

create policy "fees_select_scoped" on fee_payments for select using (
  student_id = auth.uid()
  or exists (select 1 from profiles p where p.id = fee_payments.student_id and can_access_batch(p.assigned_batch_id))
);

create policy "answer_keys_admin_only" on daily_test_answer_keys for select using (
  current_app_role() in ('super_admin', 'batch_admin')
);

create policy "typing_course_keys_admin_only" on typing_course_answer_keys for select using (
  current_app_role() in ('super_admin', 'batch_admin')
);

create policy "audit_logs_read_scoped" on admin_audit_logs for select using (
  is_super_admin() or (current_app_role() = 'batch_admin' and batch_id = current_batch_id())
);

create policy "ai_proposals_admin_scoped" on ai_action_proposals for all using (
  is_super_admin() or (current_app_role() = 'batch_admin' and requested_by = auth.uid() and batch_id = current_batch_id())
) with check (
  is_super_admin() or (current_app_role() = 'batch_admin' and batch_id = current_batch_id())
);

-- 15. Seed 4 Fixed PKT Batches & 10 Approved Category A Tracks (plus 3 MS Office modules)
insert into batches (code, group_label, start_time, end_time, sort_order) values
  ('BATCH_1', 'girls', '10:00', '12:00', 1),
  ('BATCH_2', 'boys',  '12:00', '14:00', 2),
  ('BATCH_3', 'girls', '14:00', '16:00', 3),
  ('BATCH_4', 'boys',  '17:00', '19:00', 4)
on conflict (code) do nothing;

insert into courses (slug, name_en, name_ur, sort_order) values
  ('computer-basics', 'Computer Basics', 'کمپیوٹر بیسکس', 1),
  ('ms-office', 'MS Office (Excel, Word, PowerPoint)', 'ایم ایس آفس (ایکسل، ورڈ، پاورپوائنٹ)', 2),
  ('graphic-design', 'Graphic Design', 'گرافک ڈیزائننگ', 3),
  ('video-editing', 'Video Editing', 'ویڈیو ایڈیٹنگ', 4),
  ('web-development', 'Web Development', 'ویب ڈویلپمنٹ', 5),
  ('bilingual-typing-office-automation', 'Bilingual Typing & Office Automation', 'انگریزی و اردو ٹائپنگ اور آفس آٹومیشن', 6),
  ('youtube', 'YouTube Content & Channel Systems', 'یوٹیوب چینل و کانٹینٹ سسٹمز', 7),
  ('facebook', 'Facebook Page & Digital Publishing', 'فیس بک پیج و ڈیجیٹل پبلشنگ', 8),
  ('ai-website-development', 'AI Website Development', 'اے آئی ویب سائٹ ڈویلپمنٹ', 9),
  ('android-app-development', 'Android App Development', 'اینڈرائیڈ ایپ ڈویلپمنٹ', 10)
on conflict (slug) do nothing;

insert into course_modules (course_id, slug, name_en, name_ur, sort_order)
select id, m.slug, m.name_en, m.name_ur, m.sort_order
from courses, (values
  ('excel', 'MS Excel', 'ایم ایس ایکسل', 1),
  ('word', 'MS Word', 'ایم ایس ورڈ', 2),
  ('powerpoint', 'MS PowerPoint', 'ایم ایس پاورپوائنٹ', 3)
) as m(slug, name_en, name_ur, sort_order)
where courses.slug = 'ms-office'
on conflict (course_id, slug) do nothing;
