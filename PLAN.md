# THE INSPIRE STUDENT APP — Master Delivery Plan

Last reviewed: 2026-12-18 (UTC) — continuation audit
Repository: https://github.com/madilynnnaya-rgb/THE-INSPIRE-STUDENT-APP
Supabase project: THE INSPIRE STUDENT APP (`dtdlnwfztuwciqoxdimn`)

> Status labels are evidence-based. A code change or deployment command is not considered complete until the deployed feature is tested against the real application. Do not mark production acceptance from source inspection alone.

## Overall status

- [x] GitHub repository connected and current source inspected.
- [x] Supabase project confirmed `ACTIVE_HEALTHY`.
- [x] Supabase migration registry currently reports 15 applied migrations (latest applied timestamp `20261217214719`).
- [x] Supabase Edge Function `iba-api` exists and is ACTIVE (version 44, re-verified 2026-12-18).
- [ ] Full application build, type-check and automated test suite verified (CI workflow added; first run failed at Node setup due absent lockfile cache; cache removed; second run queued at last check).
- [ ] Production Cloudflare deployment verified against current GitHub commit.
- [ ] R2 buckets and upload/download lifecycle verified.
- [ ] Supabase and Cloudflare environment/secrets audited and wired end-to-end.
- [ ] End-to-end acceptance tests completed for Super Admin, Batch Admin and Student.
- [ ] Public launch acceptance completed.

## 1. Repository and release engineering

- [x] Inspect existing React + TypeScript + Vite application and project configuration.
- [ ] Verify package install, TypeScript lint, and domain unit tests. (Cloudflare Pages production build itself has passed.)
- [ ] Add/verify CI workflow that runs lint, tests and build on every push.
- [x] Confirm Cloudflare Pages build command (`npm run build`), output directory (`dist`), GitHub `main` integration and Pages Functions target.
- [ ] Ensure no secrets or service-role credentials are committed to Git.
- [ ] Verify source maps, error handling, security headers and production cache policy.

## 2. Supabase database and security

- [x] Confirm Supabase project health and active database.
- [x] Confirm baseline schema/RLS migrations 0001–0009 are applied.
- [x] Apply migration 0010: course metadata and announcement pinning.
- [x] Apply migration 0011: blog course and testimonial course/batch metadata.
- [x] Apply migration 0012: remove duplicate academy holiday index.
- [x] Apply migration 0013: private academy settings and schedule preview mode.
- [ ] Review all tables, constraints, foreign keys, indexes and RLS policies against the six project documents.
- [ ] Verify Super Admin, Batch Admin and Student RLS boundaries using real JWTs.
- [ ] Verify bootstrap owner allowlist and first Super Admin provisioning.
- [ ] Verify no public/self-service student registration.
- [ ] Verify activation/reset tokens are single-use and plaintext passwords are never stored or exposed.
- [ ] Verify append-only audit trail and sensitive-action confirmation.
- [x] Resolve duplicate holiday index finding; re-run Supabase security/performance/health checks (no findings returned).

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
- [x] Verify private bucket `inspire-academy-private` exists.
- [x] Verify public bucket `inspire-academy-public` exists (public objects still require consent and safe publication workflow).
- [x] Verify Pages production config binds `R2_PRIVATE` and `R2_PUBLIC` to the two existing buckets.
- [ ] Implement/verify secure upload Worker with Supabase JWT validation, role/batch scope, MIME sniffing, size limits and image re-encoding.
- [ ] Implement/verify private signed download or authenticated media delivery.
- [ ] Verify diary image max 1.5 MB, portfolio image max 5 MB and per-student quota.
- [ ] Production plain-text variables (`SUPABASE_URL`, publishable key, `PUBLIC_APP_ORIGIN`, Turnstile site key) have been configured. Secret values are intentionally masked by Cloudflare and the app has not yet passed a live `/api/health` and Turnstile verification test; keep this unchecked until runtime verification.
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

- [ ] Verify secure login and account activation/reset (blocked until first Super Admin owner email is configured).
- [ ] Verify dashboard, profile and assigned-batch timetable.
- [ ] Verify course enrolments, syllabus, lectures, sources and announcements (student response contracts aligned; live authenticated test pending).
- [ ] Verify attendance is read-only for students.
- [ ] Verify typing practice, English/Urdu alternation, 12-minute active requirement, WPM/accuracy and history.
- [ ] Verify daily tests (20–40 MCQs, 25 minutes, randomized batch-safe questions and answer-key release after final batch closes).
- [ ] Verify diary image submission and review status (media metadata response contracts aligned; live upload/review test pending).
- [ ] Verify fee history and installments are read-only.
- [ ] Verify portfolio, certificates, achievements, leaderboard and progress records.
- [ ] Verify PWA install/offline behavior without caching private data.

## 7. Admin Panel

- [ ] Verify Super Admin access and all four isolated Batch Admin scopes (blocked until first Super Admin owner email is configured).
- [ ] Verify student provisioning, activation/reset and deactivate/reactivate.
- [ ] Verify attendance marking, in/out time, late minutes and holidays.
- [ ] Verify course/module/syllabus/lecture management.
- [ ] Verify sources and announcements management.
- [ ] Verify daily test authoring, JSON import, scheduling and grading.
- [ ] Verify typing analytics, diary review and ranking calculations.
- [ ] Verify fee plans, installments, manual payments, receipts and void audit.
- [ ] Verify six PDF reports and WhatsApp message preparation (admin manually sends).
- [ ] Verify certificates, consent-based showcase, testimonials, blog and site content.
- [ ] Implement AI proposal generation, approve/reject endpoints and action execution. Workers AI is available but model usage is billable; no inference request has been made pending explicit cost approval.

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

1. Supabase project is `ACTIVE_HEALTHY`; `iba-api` is ACTIVE at version 44 (re-verified 2026-12-18).
2. Supabase migration registry reports 15 applied migrations. 48/48 public tables have RLS enabled. Health advisor is clean; performance advisor has 101 INFO-only unused-index notices (do not drop without workload evidence); security advisor has one WARN: leaked-password protection is disabled. The owner Auth user and active `super_admin` profile exist and a successful sign-in timestamp is recorded.
3. Pages Functions are enabled. Production deployment for commit `27cb8449f4f9bf793e107b0f01963b6023f10c96` completed successfully; a later documentation-only deployment is queued at the latest check. Build command is `npm run build`, output `dist`.
4. Both R2 buckets are present and bound. Public runtime variables and Turnstile site key are configured. Cloudflare Pages production and preview currently show empty values for `IBA_WORKER_SHARED_SECRET` and `TURNSTILE_SECRET_KEY`; media upload/delete and admissions Turnstile verification therefore remain unavailable until the matching secrets are configured in Cloudflare Pages and Supabase Edge Function secrets. Only `pages.dev` is attached; no custom domain is configured.
5. Student learning, portfolio, diary, typing-course, admin dashboard and admin content API response contracts have been aligned with the current frontend. Category A server grading exists, but no 10-round question bank is seeded and no admin JSON import UI/API is complete. A CI workflow and test command were added; type-check currently fails (11 annotations) and requires diagnosis; automated test and build CI steps have not yet run successfully.

## Change log

- 2026-12-18: Created this tracked master plan.
- 2026-12-18: Verified Supabase project status ACTIVE_HEALTHY; migrations through 0011 and Edge Function `iba-api` version 34 were present.
- 2026-12-18: Added migration 0012 to remove duplicate holiday index; migration application returned success.
- 2026-12-18: Follow-up Supabase security/performance/health checks returned no issues; all listed public tables have RLS enabled.
- 2026-12-18: Verified both R2 buckets exist and are bound in Cloudflare Pages production config.
- 2026-12-18: Fixed malformed `/api/media/:id` route regex and unsupported future compatibility date; Cloudflare Pages build and deployment succeeded on commit `c1966a37f60f75f0fdbefdc1610570d9cbffc39b`.
- 2026-12-18: Declared Supabase URL/publishable key, app origin and Turnstile site key in Wrangler runtime vars; added the public Turnstile key in `.env.production`.
- 2026-12-18: Added private `academy_settings` table and admin-only schedule preview setting.
- 2026-12-18: Deployed `iba-api` through version 40; added server-side grading for 10-question typing-course rounds and corrected student/admin response mappings.
- 2026-12-18: Latest Cloudflare Pages deployment succeeded on commit `f9fdc99db31712da94cfccba81e45e5f63e8ccc4`; Worker compiled and assets published.
- 2026-12-18: Found `academy_bootstrap` has no owner allowlist row. First Super Admin invitation is blocked until the academy owner's email is configured.


## Continuation audit (2026-12-18)

- [x] Re-verified repository default branch `main` and GitHub push/admin permission.
- [x] Re-verified Supabase project `dtdlnwfztuwciqoxdimn` is `ACTIVE_HEALTHY`.
- [x] Re-verified 15 applied migrations and `iba-api` Edge Function ACTIVE at version 41.
- [x] Re-ran the Supabase security advisor: one warning remains (`auth_leaked_password_protection` disabled); performance advisor no longer reports missing FK indexes after the additive index migration, but reports 104 INFO-only unused indexes on the currently near-empty database.
- [x] Re-checked live data: 4 batches, 10 courses, 3 course modules; the confirmed owner Auth user existed without a profile, so the active Super Admin profile has now been provisioned; `media_objects` remains empty and the bootstrap row is claimed.
- [x] Configure the owner bootstrap record and provision the first Super Admin profile using the already-existing confirmed Auth user. Owner login remains unverified because no sign-in has yet occurred.
- [ ] Continue endpoint-by-endpoint API contract audit and implement missing functionality before marking features complete.
- [ ] Resolve migration filename numbering collisions in repository history: two files are named `0012_*` and two are named `0013_*`; registry uses timestamp versions, but future migration filenames must use the next unique sequence and be kept unambiguous.



## Owner provisioning and API authentication repair (2026-12-18)

- [x] Verified the owner email already had a confirmed Supabase Auth user; did not create a duplicate or change its password.
- [x] Created and verified the matching `profiles` row with role `super_admin`, status `active`, and name Mr. Adeel Bhatti.
- [x] Configured `academy_bootstrap` with the confirmed owner email and marked the one-time claim consumed.
- [x] Verified the owner profile and bootstrap record by joining `auth.users`, `profiles` and `academy_bootstrap`.
- [x] Updated the Cloudflare Worker to send the Supabase publishable key in `apikey` and forward only real user Authorization headers; the Worker no longer depends on the empty `SUPABASE_ANON_JWT` variable.
- [x] Updated `iba-api` to accept anonymous requests using the publishable key while continuing to validate user JWTs with `authClient.auth.getUser` and enforce profile/role checks in code.
- [x] Deployed `iba-api` version 41 with `verify_jwt=false`; the function performs its own session validation. Student/admin routes retain explicit role guards.
- [x] Verified the Pages build/deploy for commit `048607ac27136c1ac9e4f411e252b33c80192c22` completed successfully. A later documentation/migration-file deployment for commit `10e76ed4ad6ecedfd357e575b92ba0766838ef3d` was queued at the last check; production API/login still need live verification.
- [ ] Configure the remaining Cloudflare secrets `IBA_WORKER_SHARED_SECRET` and `TURNSTILE_SECRET_KEY` for secure media completion and admissions verification. Both are currently empty in production and preview.
- [ ] Enable Supabase Auth leaked-password protection; the security advisor currently reports it disabled.
- [ ] Verify owner login manually. The existing Auth user has a password hash but has never successfully signed in; do not reset or replace the password without the owner's request.
- [x] Added and applied migration `20261217214719_add_missing_foreign_key_indexes.sql` to create the six missing FK indexes reported by the advisor; verified all six indexes exist and the unindexed-FK lint cleared.
- [x] Added and applied migration `20261217214719_add_missing_foreign_key_indexes.sql` to create the six missing FK indexes reported by the advisor; verified all six indexes exist and the unindexed-FK lint cleared.
- [x] Recorded `super_admin.bootstrap.completed` through `record_admin_audit`; verified the append-only hash-chain entry is present.
- [ ] Complete API route contract, add automated tests for the shared image-compression helper, run synthetic role-isolation tests, and finish full acceptance testing.


## Database performance follow-up (2026-12-18)

- [x] Applied migration `20261217214719_add_missing_foreign_key_indexes` and committed the matching file at `supabase/migrations/20261217214719_add_missing_foreign_key_indexes.sql`.
- [x] Verified six new indexes: academy_settings.updated_by; account_activation_tokens.created_by and user_id; blog_posts.course_id; testimonials.batch_id and course_id.
- [x] Re-ran the performance advisor: the missing-FK-index lint is cleared. Remaining 104 unused-index notices are informational on a database with almost no workload; do not drop indexes until real usage data exists.
- [x] Re-verified 48/48 public tables have RLS enabled.


## Database performance follow-up (2026-12-18)

- [x] Applied migration `20261217214719_add_missing_foreign_key_indexes` and committed the matching file at `supabase/migrations/20261217214719_add_missing_foreign_key_indexes.sql`.
- [x] Verified six new indexes: academy_settings.updated_by; account_activation_tokens.created_by and user_id; blog_posts.course_id; testimonials.batch_id and course_id.
- [x] Re-ran the performance advisor: the missing-FK-index lint is cleared. Remaining 104 unused-index notices are informational on a database with almost no workload; do not drop indexes until real usage data exists.
- [x] Re-verified 48/48 public tables have RLS enabled.


## Login incident follow-up (2026-12-18)

- [x] Investigated the owner's failed login using Supabase Auth and Edge Function logs. The owner Auth user is confirmed and active at the academy profile level; the screenshot's login POSTs returned HTTP 503 with Supabase `BOOT_ERROR`, not invalid credentials.
- [x] Identified the cause in `iba-api` source: an over-escaped regular-expression literal in the PDF text sanitizer caused an unterminated-group syntax error during Edge Function startup.
- [x] Corrected the regex literals and deployed `iba-api` version 42.
- [ ] Recheck the Cloudflare Pages deployment for commit `62041b380dc5ee8a12aa9f57b855b9a51c03bbd6` (build was still active at last check).
- [ ] After the new Pages deployment is live, verify public bootstrap-status and one invalid-credential login request returns the expected application response (401, not 503). Do not test using or request the owner's actual password.
- [ ] Ask the owner to retry sign-in only after production Pages deployment is confirmed; verify `last_sign_in_at` after their successful login.


### Second login error: global URL constructor shadowed (2026-12-18)

- [x] Investigated the new UI error `Unexpected token 'I', "Internal S"... is not valid JSON`; the browser was receiving a plain-text HTTP 500 response from the API, not an authentication rejection.
- [x] Supabase function logs identified the exact runtime exception in version 42: `TypeError: URL is not a constructor` at the request handler. A module-level constant named `URL` shadowed the global `URL` constructor used to parse request URLs.
- [x] Renamed the module-level Supabase endpoint constant to `SUPABASE_URL` and updated both Supabase client initializers.
- [x] Deployed `iba-api` version 43 (ACTIVE). Frontend Pages deployment for commit `20f18533d4e195fb2fe19409cc222fc3aa43403c` was successful.
- [ ] Ask owner to retry login; verify a successful sign-in by checking `auth.users.last_sign_in_at`. Do not request or handle the owner's password.


## Admin login route-normalization incident (2026-12-18)

- [x] Reviewed the owner screenshot and confirmed the visible error was the API's own `API route not found` response, not an invalid-password response.
- [x] Traced the request chain: Admin page `POST /api/auth/login` -> Cloudflare Pages catch-all `functions/api/[[path]].ts` -> `worker/index.ts` -> Supabase Edge Function `iba-api`.
- [x] Hardened the Edge Function route parser to normalize both the full Supabase function URL and gateway-forwarded suffix forms to the canonical `/api/*` route.
- [x] Exercised six route-normalization cases locally: direct API path, full function URL, suffix-only auth path, and admin/student API paths; all six passed.
- [x] Deployed `iba-api` version 44 (ACTIVE).
- [x] Verified Cloudflare Pages production build and deploy succeeded for exact app commit `9226cab927dfa1384cfe54cbda4a796df9eb45d0`; deployment `d316331d-efc5-4808-afb1-94b960da6db9`.
- [ ] Production API health/bootstrap and invalid-credential response checks are still pending because this environment cannot make outbound HTTP requests to the live Pages hostname.
- [ ] Owner must retry sign-in after a hard refresh; verify `auth.users.last_sign_in_at` before marking login accepted. Never request the owner's password in chat.


## Verified owner login and CI foundation (2026-12-18)

- [x] Re-queried Supabase Auth and profile: owner email is confirmed, profile role is `super_admin`, account status `active`, and `last_sign_in_at=2026-12-18 03:37:22 UTC`. This is database evidence of a successful login. Password was not accessed or changed.
- [x] Re-verified current migration registry: 15 migrations applied, latest `20261217214719`.
- [x] Re-verified current `iba-api` deployment: ACTIVE version 44, `verify_jwt=false` with application-level user JWT validation and role checks in code.
- [x] Re-verified 48 public tables and 48 RLS-enabled tables.
- [x] Re-ran Supabase advisors: health clean; performance has 101 INFO-only unused-index notices on the near-empty database; security has one WARN because leaked-password protection is disabled. Do not remove indexes solely due unused notices; enable leaked-password protection in Auth settings before wider rollout.
- [x] Added `npm test` script, included Node types in TypeScript checks, repaired the previously incomplete `server/api.test.ts` harness, and added GitHub Actions workflow `.github/workflows/verify.yml` for typecheck, tests and build.
- [ ] CI workflow run #2 is queued at last check; first attempt failed before install because setup-node npm caching requires a lockfile that this repo does not yet have. Removed the cache setting; re-check run #2.
- [ ] Add and commit a reproducible `package-lock.json`; until then CI uses `npm install` and dependency resolution is not fully pinned.
- [ ] Continue real endpoint-by-endpoint production acceptance and role-isolation tests. The existing Express in-memory tests are not a substitute for tests against the deployed Supabase Edge Function.


### Production configuration blockers confirmed by Cloudflare API (2026-12-18)

- [x] Inspected Pages production and preview environment configuration without exposing secret values.
- [x] Confirmed `SUPABASE_URL`, publishable `SUPABASE_ANON_KEY`, `PUBLIC_APP_ORIGIN`, R2 bindings and public Turnstile site key are configured.
- [ ] `IBA_WORKER_SHARED_SECRET` is present as a secret variable name but its production and preview values are empty. This must match the Edge Function secret used by media authorization completion.
- [ ] `TURNSTILE_SECRET_KEY` is present as a secret variable name but its production and preview values are empty. Admissions submissions are intentionally rejected until this is configured.
- [x] Confirmed the Cloudflare Pages build for commit `27cb8449f4f9bf793e107b0f01963b6023f10c96` succeeded and is the canonical production deployment at last check. Latest documentation deployment is queued.
- [ ] CI workflow `verify.yml` type-check step fails with 11 annotations. Need retrieve/diagnose the exact compiler diagnostics before changing source; do not suppress TypeScript errors.


### CI verification result (2026-12-18, run #5)

- [x] Dependency installation passed on GitHub Actions using Node 22.
- [x] Automated test suite passed: `npm test` (domain tests and Express in-memory API integration tests).
- [x] Cloudflare production build passed: `npm run build`.
- [ ] TypeScript type-check `npm run lint` failed. The CI job reports 11 annotations; exact diagnostic text is not exposed by the connected GitHub run-jobs API, so this remains an open engineering issue rather than being suppressed.
- [x] Workflow changed so tests and production build still run after a type-check failure, preserving diagnostic coverage.
- [x] Added `docs/PRODUCTION_ENVIRONMENT.md` with the exact missing secret names, safe setup sequence, and current configuration status.
