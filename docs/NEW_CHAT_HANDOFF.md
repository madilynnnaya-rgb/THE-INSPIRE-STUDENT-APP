# New Chat Handoff — The Inspire Business Academy

Last verified: 2026-12-18 (UTC / PKT project timezone)

## Project identifiers

- GitHub: madilynnnaya-rgb/THE-INSPIRE-STUDENT-APP
- Production branch: main
- Supabase project: THE INSPIRE STUDENT APP
- Supabase ref: dtdlnwfztuwciqoxdimn
- Supabase region: eu-west-1
- Cloudflare Pages project: the-inspire-student-app
- Production hostname: https://the-inspire-student-app.pages.dev
- Pages source: GitHub main; build command `npm run build`; output `dist`.
- R2 buckets: `inspire-academy-private` and `inspire-academy-public`; both are bound to production Pages Functions as `R2_PRIVATE` and `R2_PUBLIC`.

## Current verified state

- Supabase project is `ACTIVE_HEALTHY`.
- Supabase migration registry contains 15 applied migrations (latest timestamp `20261217214719`).
- Supabase has 48 public tables and RLS is enabled on all 48.
- Seeded academy data: 4 batches, 10 courses, 3 course modules.
- Supabase Edge Function `iba-api` is ACTIVE at version 44; `verify_jwt=false` because the handler validates user JWTs itself and accepts anonymous calls through the publishable `apikey` header.
- Owner Auth user `theinspirebusinessacademy@gmail.com` already existed and was email-confirmed. It had a password hash but no prior sign-in and no academy profile.
- The matching profile has now been created and verified: `super_admin`, `active`, full name `Mr. Adeel Bhatti`. The existing Auth password was not changed. A `super_admin.bootstrap.completed` event was appended through `record_admin_audit`, and its hash-chain entry was verified.
- `academy_bootstrap` now contains the owner's email and a claimed timestamp. The public first-admin claim path is therefore consumed.
- GitHub commits for the API authentication repair:
  - Worker: `af2ef739e75427754e4ee5162ce4804d1e051988`
  - Edge Function source: `048607ac27136c1ac9e4f411e252b33c80192c22`
- Cloudflare Pages build/deploy for commit `048607ac27136c1ac9e4f411e252b33c80192c22` completed successfully. The later migration-file commit `10e76ed4ad6ecedfd357e575b92ba0766838ef3d` was queued at the last check; recheck the newest deployment.
- Cloudflare production and preview still show empty secrets for `IBA_WORKER_SHARED_SECRET` and `TURNSTILE_SECRET_KEY`. The empty `SUPABASE_ANON_JWT` variable is now obsolete; the Worker no longer requires it.
- Supabase Security Advisor reports leaked-password protection disabled. Performance advisor's six missing-FK-index findings were fixed in migration `20261217214719`; 104 remaining unused-index notices are INFO-only and expected before workload exists.
- No successful owner sign-in, real student/admin journey, R2 upload lifecycle, or live production API journey has yet been verified.

## Architecture and implementation gaps

- Audit every frontend `apiFetch` call against the deployed `iba-api` route/response contract; several admin CRUD operations remain incomplete or return 501.
- All current UI image upload call sites use `src/lib/media.ts`, which resizes to a purpose-specific max edge, re-encodes to WebP, and blocks if the processed image is not smaller. Worker independently checks WebP MIME/magic bytes; add automated coverage and consider stronger server-side dimension enforcement.
- Configure `IBA_WORKER_SHARED_SECRET` identically in Cloudflare Pages and the Supabase `internal_worker_secrets` hash record. Configure the Turnstile secret in Cloudflare Pages.
- Review Supabase Auth settings and enable leaked-password protection.
- Resolve duplicate migration filename prefixes in the repository carefully; do not rewrite applied migration history.
- Add synthetic-user tests for Super Admin, each Batch Admin scope, and Student RLS/API boundaries.
- Verify the 10-round typing-course question import and the Admin-only AI proposal/preview/approval workflow.
- Confirm Urdu translations, Nastaliq/RTL, mobile keyboard guidance, PWA install/update, and Stitch ZIP parity.

## Required safeguards

- Communicate in concise Roman Urdu; project timezone is Asia/Karachi.
- Work directly on `main`; do not create branches or pull requests.
- Preserve the approved Stitch UI and existing user flows.
- R2 only for media; never Supabase Storage.
- Never expose service-role keys, secret keys, passwords, OTPs, or private tokens in GitHub, frontend code, logs, reports, or chat.
- Never weaken RLS, JWT validation, role checks, privacy, or server-side validation.
- Do not overwrite/delete production data or infrastructure without warning, recovery plan, and explicit approval.
- Use clearly labelled synthetic test data only; never use real student records for tests.
- Keep private/admin/auth/API data out of PWA caches; do not report offline writes as successful.
- Mark implemented, automated checks, CI, deployed, production verified, and owner manual acceptance separately.
- Do not mark owner acceptance complete until the owner confirms manual tests.
- Never store or reveal plaintext passwords.

## Start here

1. Read `docs/PROJECT_WORKING_RULES.md`, this handoff, `PROJECT_ROADMAP.md`, and root `PLAN.md` (the current master checklist).
2. Recheck the Cloudflare deployment for commit `048607ac27136c1ac9e4f411e252b33c80192c22`.
3. Ask the owner to test Admin login using the existing password; never ask them to send the password in chat.
4. Complete Cloudflare secrets for `IBA_WORKER_SHARED_SECRET` and `TURNSTILE_SECRET_KEY`.
5. Continue API contract tests, mandatory image processing, role-isolation tests, and remaining Admin/Student workflows.
6. Update root `PLAN.md`, this handoff, and roadmap after each verified milestone.


## Database follow-up

- Added and applied `20261217214719_add_missing_foreign_key_indexes`; verified all six expected indexes.
- The performance advisor no longer reports unindexed foreign keys. Do not remove the remaining INFO-only unused indexes until production workload is available.


## Admin login route incident (2026-12-18)

- The owner screenshot showed `API route not found`, not invalid credentials.
- Request chain inspected: `src/pages/admin/AdminAuthAndDashPages.tsx` calls `POST /api/auth/login`; Cloudflare Pages catch-all `functions/api/[[path]].ts` forwards to `worker/index.ts`; Worker forwards to Supabase `iba-api`.
- Hardened `iba-api` path normalization so the full function URL and suffix-only gateway path both resolve to the canonical `/api/*` route.
- Six local path-normalization cases passed.
- Supabase Edge Function version 44 is ACTIVE.
- Cloudflare Pages production deployment for app commit `9226cab927dfa1384cfe54cbda4a796df9eb45d0` succeeded (deployment `d316331d-efc5-4808-afb1-94b960da6db9`).
- Live HTTP health/login probes were not possible from the current execution environment; owner sign-in and `last_sign_in_at` verification remain pending. Do not ask for or handle the owner's password.


## Latest verified state (2026-12-18)

- Owner account `theinspirebusinessacademy@gmail.com` has a confirmed Auth user and active `super_admin` profile. Supabase reports `last_sign_in_at=2026-12-18 03:37:22 UTC`, confirming successful login. Password not read or changed.
- Supabase: project ACTIVE_HEALTHY; 15 migrations; 48/48 public tables have RLS enabled; `iba-api` ACTIVE v44.
- Advisors: health clean; performance 101 INFO-only unused-index notices (do not drop without workload evidence); security WARN: leaked-password protection disabled.
- Added `npm test`, fixed the missing in-memory API test harness, enabled Node types in tsconfig, and added GitHub Actions workflow `.github/workflows/verify.yml`. First CI attempt failed at setup-node because npm caching expected a lockfile; removed cache setting. Second run was queued at last check.
- No `package-lock.json` exists yet; reproducible dependency lock remains outstanding.
- Remaining production QA: API contract audit, real RLS negative tests, R2 lifecycle, Turnstile secrets/verification, PWA private-cache checks, and complete Super Admin/Batch Admin/Student journeys.
