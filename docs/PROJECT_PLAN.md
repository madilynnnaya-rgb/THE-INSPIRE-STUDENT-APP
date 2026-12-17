# The Inspire Business Academy — Project Plan

Last reviewed: 2026-12-18
Repository: https://github.com/madilynnnaya-rgb/THE-INSPIRE-STUDENT-APP
Production branch: main
Supabase project: THE INSPIRE STUDENT APP (dtdlnwfztuwciqoxdimn)
Cloudflare Pages project: the-inspire-student-app (the-inspire-student-app.pages.dev)

> This file is the active project checklist. A box is checked only when the stated work has actually been verified. “Deployed” and “production verified” are tracked separately. Do not store secrets, passwords, tokens, or private keys here.

## 1. Initial audit

- [x] Confirm GitHub repository, default branch, and write access.
- [x] Inspect repository tree and core application files.
- [x] Inspect package scripts, Vite/PWA configuration, and environment-variable template.
- [x] Inspect the Supabase project status, public schema, migration history, extensions, and security findings.
- [x] Inspect Cloudflare Pages project, connected GitHub branch, latest deployment result, environment-variable configuration, Workers, and R2 buckets.
- [x] Record the current architecture gaps below.

## 2. Current verified baseline

- [x] GitHub repository exists and main is the production branch.
- [x] Cloudflare Pages is connected to this repository and main.
- [x] Cloudflare's initial application commit build and deploy stages succeeded; later documentation pushes triggered a newer deployment that was still queued during the last check.
- [x] Supabase project is ACTIVE_HEALTHY.
- [x] Existing academy schema migration file is present in GitHub at supabase/migrations/0001_initial_schema.sql.
- [x] React + TypeScript + Vite frontend and PWA plugin configuration are present.
- [x] Academy rules and the six project documents are present in public/assets/aistudio/.

### Verified blockers / gaps (do not treat as completed)

- [x] Applied and verified two Supabase migrations: 43 public application tables, 43 RLS-enabled tables, 43 covered tables, 4 batches, 10 courses, and 3 MS Office modules.
- [x] Revoked EXECUTE on public.rls_auto_enable() from PUBLIC, anon, and authenticated while keeping its ensure_rls event trigger enabled; verified all three roles cannot execute it directly and Supabase security advisor returned no findings.
- [x] Verified RLS is enabled on all 43 public tables and every table has at least one policy. Browser roles have SELECT-only grants; no authenticated INSERT/UPDATE privileges on application tables. Answer-key tables have explicit deny policies.
- [ ] Frontend authentication currently calls the local /api contract; no Supabase client integration was found in the inspected source.
- [ ] Root server.ts is an Express development server using an in-memory createStore(); it is not a durable production database backend.
- [ ] worker/index.ts is only a partial API gateway: most /api/* routes return HTTP 501 and private-media GET checks only for a Bearer header, not a verified Supabase user/role.
- [ ] Cloudflare Pages reports uses_functions: false; no Pages Functions are currently deployed.
- [ ] Cloudflare Pages production and preview environment-variable maps are empty.
- [ ] R2 buckets exist but are not yet bound to a production Worker/API.
- [ ] No standalone Cloudflare Worker scripts were listed during the audit.
- [ ] Root wrangler.jsonc is empty (0 bytes), so no Worker entry point, static-assets binding, or R2 bindings are configured.
- [ ] No npm lockfile was found in the repository tree; create and commit a reproducible package-lock.json.
- [ ] Production behavior has not yet been manually tested against a live database or authenticated user.

## 3. Safe implementation plan

### A. Repository and deployment foundation

- [ ] Read and reconcile all six project documents against the actual source code.
- [x] Add docs/PROJECT_WORKING_RULES.md, docs/NEW_CHAT_HANDOFF.md, and PROJECT_ROADMAP.md.
- [ ] Confirm package manager / Node version; create and commit package-lock.json.
- [ ] Configure a real Cloudflare deployment entry point and SPA asset fallback without breaking the existing UI.
- [ ] Keep all secrets out of GitHub and browser bundles.
- [ ] Add automated CI for lint/typecheck, tests, and production build.
- [ ] Verify Cloudflare deployment against the exact main commit after each release.

### B. Supabase database and security

- [x] Reviewed and hardened the initial migration; added private SECURITY DEFINER helper functions with fixed empty search_path, complete scoped read policies, browser read-only grants, answer-key denial, and FK indexes.
- [x] Restrict direct execution of the existing RLS auto-enable event-trigger function while preserving its enabled event trigger; post-change security advisor returned no findings. (Other migration helper functions still need review.)
- [x] Applied initial schema and RLS cleanup migrations to the existing Supabase project; migration history verified.
- [x] Verified 43 tables, four batches, ten courses, three MS Office modules, two migration records, and zero public FK constraints missing a covering index.
- [x] RLS enabled on all 43 public application tables.
- [x] Added 43 scoped policies across all 43 tables, including public published-content reads, self/assigned-batch reads, and answer-key restrictions. Live student-vs-batch-admin policy tests remain pending until safe synthetic auth fixtures are created.
- [ ] Keep answer keys, private student data, fees, attendance details, diary media, and private portfolio items inaccessible to unauthorized clients.
- [x] Supabase security advisor reports no security findings. Performance advisor currently reports unused indexes on the newly-created empty schema; expected before workload data exists. FK-index advisor now reports zero missing FK indexes.
- [ ] Configure Supabase Auth account provisioning and secure activation/password reset; never expose stored passwords.
- [ ] Generate and commit current TypeScript database types.

### C. Cloudflare R2 and media

- [x] Create separate private and public R2 buckets (inspire-academy-private and inspire-academy-public; APAC location hint).
- [ ] Configure CORS/lifecycle only as required by the verified application flows.
- [ ] Bind R2 buckets to the production Worker/API.
- [ ] Implement upload/download/delete authorization using a verified Supabase JWT and server-side role/batch scope.
- [ ] Validate file size, MIME type and magic bytes; use purpose-specific limits and private-by-default storage.
- [ ] Store only R2 object keys and media metadata in Supabase; do not use Supabase Storage.
- [ ] Verify private and public access behavior and ensure no public listing of private objects.

### D. Production API and frontend integration

- [ ] Replace the in-memory development store as the production data source with Supabase-backed operations.
- [ ] Implement the API contract used by the existing React screens, or migrate callers consistently to a secure Supabase/RPC/Worker contract.
- [ ] Implement login/bootstrap, admin provisioning, activation/reset, logout, and session validation.
- [ ] Implement public content, courses, inquiries, certificate verification, and Turnstile verification.
- [ ] Implement student dashboard, class schedule, attendance read-only view, daily typing, typing-course rounds, daily lecture tests, diary, learning resources, portfolio, performance, fees, and certificates.
- [ ] Implement admin student/batch management, attendance, courses/syllabus, assessments, fees, reports, content, certificates, and AI proposal approval.
- [ ] Enforce server-authoritative PKT timing, typing/test integrity, answer-key release, batch isolation, and ranking calculations.
- [ ] Implement manual WhatsApp message/report preparation; no WhatsApp API auto-send.
- [ ] Ensure AI is Admin-Panel-only and never performs a database mutation without an explicit admin approval step.

### E. PWA, privacy, SEO, and quality

- [ ] Verify all manifest icons and offline assets exist and load.
- [ ] Ensure PWA never caches private/admin/auth/API data.
- [ ] Verify English default, complete Urdu translation, Nastaliq font, and RTL layout.
- [ ] Verify responsive layouts against the approved Stitch UI on mobile and desktop.
- [ ] Add metadata, canonical URLs, sitemap, robots rules, structured data, and local academy SEO where appropriate.
- [ ] Run lint/typecheck, unit/integration tests, security checks, and production build.
- [ ] Verify R2 upload/view/delete, auth/RLS isolation, public certificate verification, Turnstile, and PWA install.
- [ ] Verify the production site against the exact deployed commit.
- [ ] Obtain owner manual acceptance; do not mark it complete until confirmed.

## 4. Change-control rules

- Work directly on GitHub main; do not create pull requests for routine project changes.
- Keep commits focused and use clear commit messages.
- Inspect current code, schema, policies, callers, and deployment configuration before changing them.
- Never overwrite or delete existing Supabase data without a clear warning and explicit approval.
- Never expose service-role/secret keys in frontend code, GitHub, logs, or chat.
- Preserve the approved Stitch design unless a change is necessary and documented.
- Mark tasks complete only after verification. Track implemented, automated checks, CI, deployed, production verified, and owner manual acceptance separately.

## 5. Current next actions

1. Review the complete migration and correct RLS/function security before any schema deployment.
2. Inspect and document all existing API routes and their data dependencies.
3. Establish the production Cloudflare API/runtime architecture; the current Pages deployment is static-only.
4. Bind the two existing R2 buckets only after the production Worker/API design is settled.
5. Implement and verify the Supabase-backed production data layer.
