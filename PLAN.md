# THE INSPIRE STUDENT APP — Master Delivery Plan

Last reviewed: 2026-12-18 (UTC)
Repository: https://github.com/madilynnnaya-rgb/THE-INSPIRE-STUDENT-APP
Supabase project: THE INSPIRE STUDENT APP (`dtdlnwfztuwciqoxdimn`)

> Status labels are evidence-based. A code change or deployment command is not considered complete until the deployed feature is tested against the real application. Do not mark production acceptance from source inspection alone.

## Overall status

- [x] GitHub repository connected and current source inspected.
- [x] Supabase project confirmed `ACTIVE_HEALTHY`.
- [x] Initial database migrations are applied (through migration 0012 at last check).
- [x] Supabase Edge Function `iba-api` exists and is ACTIVE (version 34 at last check).
- [ ] Full application build, type-check and automated test suite verified.
- [ ] Production Cloudflare deployment verified against current GitHub commit.
- [ ] R2 buckets and upload/download lifecycle verified.
- [ ] Supabase and Cloudflare environment/secrets audited and wired end-to-end.
- [ ] End-to-end acceptance tests completed for Super Admin, Batch Admin and Student.
- [ ] Public launch acceptance completed.

## 1. Repository and release engineering

- [x] Inspect existing React + TypeScript + Vite application and project configuration.
- [ ] Verify package install, TypeScript lint, production build and domain unit tests.
- [ ] Add/verify CI workflow that runs lint, tests and build on every push.
- [ ] Confirm Cloudflare build command, output directory, deployment target and current live commit.
- [ ] Ensure no secrets or service-role credentials are committed to Git.
- [ ] Verify source maps, error handling, security headers and production cache policy.

## 2. Supabase database and security

- [x] Confirm Supabase project health and active database.
- [x] Confirm baseline schema/RLS migrations 0001–0009 are applied.
- [x] Apply migration 0010: course metadata and announcement pinning.
- [x] Apply migration 0011: blog course and testimonial course/batch metadata.
- [x] Apply migration 0012: remove duplicate academy holiday index.
- [ ] Review all tables, constraints, foreign keys, indexes and RLS policies against the six project documents.
- [ ] Verify Super Admin, Batch Admin and Student RLS boundaries using real JWTs.
- [ ] Verify bootstrap owner allowlist and first Super Admin provisioning.
- [ ] Verify no public/self-service student registration.
- [ ] Verify activation/reset tokens are single-use and plaintext passwords are never stored or exposed.
- [ ] Verify append-only audit trail and sensitive-action confirmation.
- [ ] Resolve remaining Supabase advisor findings and re-run security/performance/health checks.

## 3. Supabase API / Edge Function

- [x] Confirm `iba-api` is deployed and ACTIVE (version 34 at last check).
- [x] Align student learning response with enrolled courses, syllabus, sources, lectures and announcements.
- [x] Align student fee, portfolio and diary response models with database records.
- [x] Align admin course, lecture, syllabus, source, announcement and diary workflows.
- [x] Align admin fee ledger and student fee balances with persisted records.
- [x] Add report data/PDF helper and map admin content records.
- [ ] Audit every frontend `apiFetch` call against a real server route and response contract.
- [ ] Complete missing admin CRUD endpoints (lectures, course modules, blog, testimonials, public pages, certificates, showcase and awards).
- [ ] Complete report preview, report PDF and WhatsApp-message endpoints and verify all six report types.
- [ ] Complete student portfolio CRUD, consent, certificate links and secure media URL delivery.
- [ ] Complete diary upload/review lifecycle, including private R2 object access.
- [ ] Complete attendance, fee-plan/installment/payment and receipt workflows.
- [ ] Complete student account creation, activation/reset/deactivation workflows.
- [ ] Complete daily typing and daily-test server-authoritative timing, grading and anti-tamper checks.
- [ ] Add endpoint-level automated tests and role/scope negative tests.
- [ ] Verify function logs contain no leaked tokens, secrets or private student information.

## 4. Cloudflare and R2

- [ ] Inspect the actual deployed Cloudflare Pages/Workers resources and current custom domain.
- [ ] Confirm whether the app is deployed as Pages or Workers; reconcile this with `wrangler.jsonc` and the Express server entrypoint.
- [ ] Create/verify private bucket `inspire-academy-private`.
- [ ] Create/verify public bucket `inspire-academy-public` only for explicitly consented public assets.
- [ ] Bind R2 buckets to the actual production Worker.
- [ ] Implement/verify secure upload Worker with Supabase JWT validation, role/batch scope, MIME sniffing, size limits and image re-encoding.
- [ ] Implement/verify private signed download or authenticated media delivery.
- [ ] Verify diary image max 1.5 MB, portfolio image max 5 MB and per-student quota.
- [ ] Configure production environment variables and secrets without exposing service-role keys to browser code.
- [ ] Verify Turnstile server-side validation and rate limiting.
- [ ] Verify public/private cache controls and prevent private portal/API caching.

## 5. Public website

- [ ] Verify every Stitch desktop and mobile screen is represented in the deployed website.
- [ ] Verify English default, Urdu translations, Nastaliq font and RTL layout.
- [ ] Verify Home, About, Courses, Blog/Resources, Contact/Admissions and public showcase.
- [ ] Verify contact details, map link and social links.
- [ ] Verify admin-editable banners, public content, testimonials and blog.
- [ ] Verify public typing practice (English/Urdu, 1/3/5 minute modes, WPM/accuracy and keyboard guide).
- [ ] Verify public certificate validation exposes only the approved minimal fields.
- [ ] Verify portfolio public visibility requires recorded student consent.

## 6. Student Portal

- [ ] Verify secure login and account activation/reset.
- [ ] Verify dashboard, profile and assigned-batch timetable.
- [ ] Verify course enrolments, syllabus, lectures, sources and announcements.
- [ ] Verify attendance is read-only for students.
- [ ] Verify typing practice, English/Urdu alternation, 12-minute active requirement, WPM/accuracy and history.
- [ ] Verify daily tests (20–40 MCQs, 25 minutes, randomized batch-safe questions and answer-key release after final batch closes).
- [ ] Verify diary image submission and review status.
- [ ] Verify fee history and installments are read-only.
- [ ] Verify portfolio, certificates, achievements, leaderboard and progress records.
- [ ] Verify PWA install/offline behavior without caching private data.

## 7. Admin Panel

- [ ] Verify Super Admin access and all four isolated Batch Admin scopes.
- [ ] Verify student provisioning, activation/reset and deactivate/reactivate.
- [ ] Verify attendance marking, in/out time, late minutes and holidays.
- [ ] Verify course/module/syllabus/lecture management.
- [ ] Verify sources and announcements management.
- [ ] Verify daily test authoring, JSON import, scheduling and grading.
- [ ] Verify typing analytics, diary review and ranking calculations.
- [ ] Verify fee plans, installments, manual payments, receipts and void audit.
- [ ] Verify six PDF reports and WhatsApp message preparation (admin manually sends).
- [ ] Verify certificates, consent-based showcase, testimonials, blog and site content.
- [ ] Verify AI Admin Assistant is admin-only and previews/asks confirmation before every database mutation.

## 8. Academy rules and acceptance

- [ ] Verify all four fixed PKT batches and weekly Saturday/Sunday off.
- [ ] Verify daily sequence and Batch 4 Maghrib block.
- [ ] Verify absence/leave does not create missed-work backlog.
- [ ] Verify 35/40/25 composite score and Student of Week/Month use the same score.
- [ ] Verify 10 progressive typing-skill rounds are separate from daily lecture tests.
- [ ] Verify badges, certificates and public verification behavior.
- [ ] Complete a full test cycle using synthetic test accounts for all three roles.
- [ ] Complete mobile and desktop visual comparison against the approved Stitch ZIP.
- [ ] Record manual acceptance and final production sign-off.

## Known findings / current notes

1. Supabase project is healthy and its Edge Function `iba-api` is ACTIVE.
2. Supabase advisor previously reported one duplicate index on `academy_holidays`; migration 0012 removed the redundant standalone index. Re-run advisors to confirm closure.
3. Repository `wrangler.jsonc` currently declares `pages_build_output_dir: ./dist` and two R2 bindings, while `package.json` also defines an Express `server.ts` entrypoint. The actual deployed target and server routing still need verification before treating production API routing as complete.
4. `.env.example` documents expected variables but does not prove production values are configured. Verify values and bindings in Cloudflare/Supabase dashboards; never write secret values into this file.
5. The current code/API changes have not yet passed a complete local build, automated test suite, live browser workflow, or production acceptance test. Keep these unchecked until verified.

## Change log

- 2026-12-18: Created this tracked master plan.
- 2026-12-18: Verified Supabase project status ACTIVE_HEALTHY; migrations through 0011 and Edge Function `iba-api` version 34 were present.
- 2026-12-18: Added migration 0012 to remove duplicate holiday index; migration application returned success.
- 2026-12-18: Supabase warning-level advisor reported duplicate holiday index before cleanup; follow-up advisor check remains pending.
