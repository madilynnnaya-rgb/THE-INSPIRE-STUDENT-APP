# New Chat Handoff — The Inspire Business Academy

Last verified: 2026-12-18

## Project identifiers

- GitHub: madilynnnaya-rgb/THE-INSPIRE-STUDENT-APP
- Production branch: main
- Supabase project: THE INSPIRE STUDENT APP
- Supabase ref: dtdlnwfztuwciqoxdimn
- Supabase region: eu-west-1
- Cloudflare Pages project: the-inspire-student-app
- Pages production hostname: https://the-inspire-student-app.pages.dev
- Pages project is connected to GitHub main.
- R2 buckets: inspire-academy-private (private media) and inspire-academy-public (public media), APAC location hint, Standard storage class.

## Current verified state

- GitHub repo is public and main is default branch.
- Cloudflare canonical deployment completed build and deploy successfully for commit 37356f47d8eed2fd6407f48518971e8d2e08e293 (project plan creation). A later documentation-only main commit cc3c7eb60d68817b3405005b63eb32a01779fb1f was queued when last checked; its final deployment status is pending verification.
- Supabase project is ACTIVE_HEALTHY.
- Supabase now has 43 public application tables; RLS is enabled on all 43 and all 43 have at least one policy.
- Supabase migration history now contains initial_academy_schema and rls_policy_cleanup_and_fk_indexes.
- R2 buckets were initially absent; both buckets listed above were then created successfully and verified in the account bucket list.
- R2 buckets are not yet bound to an application Worker.
- Cloudflare Pages production and preview environment variables were empty at initial audit.
- Cloudflare Pages reports uses_functions=false; no standalone Worker scripts were listed.
- Root wrangler.jsonc is empty.
- Frontend is React + TypeScript + Vite with vite-plugin-pwa.
- The current Express server.ts uses in-memory server/store.ts and is not a production persistence layer.
- worker/index.ts is incomplete; most API routes return 501.
- No Supabase client integration was found in the inspected frontend/server code.
- Supabase migrations: supabase/migrations/0001_initial_schema.sql and 0002_rls_policy_cleanup_and_fk_indexes.sql. 43 tables are present, all 43 have RLS enabled and 43 have at least one policy. Browser clients are SELECT-only; answer-key tables have explicit deny policies. Role isolation still needs live synthetic-user integration tests.
- public.rls_auto_enable() remains enabled as ensure_rls event trigger; direct EXECUTE is revoked from PUBLIC/anon/authenticated. Supabase security advisor has no findings.
- No package-lock.json found in the inspected repo tree.
- Live URL could not be fetched with the web page inspection tool in this session; Cloudflare control-plane deployment state was verified instead.

## Required behavior and safeguards

- Communicate in concise Roman Urdu; timezone Asia/Karachi.
- Work directly on main; no branches or pull requests.
- R2 only for media; never Supabase Storage.
- Never expose service-role/secret keys in GitHub, frontend, logs, or chat.
- Never weaken RLS/auth/privacy to make a feature work.
- Do not overwrite/delete existing Supabase data without warning, recovery plan, and explicit approval.
- Keep private/admin/auth/API data out of PWA caches.
- Do not use real student records for tests; use clearly labelled test data and cleanup plan.
- Mark checkboxes only after actual verification. Separate implemented, automated checks, CI, deployed, production verified, and owner manual acceptance.
- Preserve Stitch design and existing UI behavior unless a required, approved fix is documented.
- AI Admin Assistant is Admin Panel only and all data mutations require preview and explicit admin approval.
- No WhatsApp API sending; prepare report/message and let admin manually send.
- Never store or reveal plaintext passwords.

## Start here

1. Read docs/PROJECT_WORKING_RULES.md, PROJECT_ROADMAP.md, docs/PROJECT_PLAN.md, and this handoff.
2. Continue with Supabase Auth configuration and secure first-Super-Admin provisioning.
3. Port the existing Express API contract to a Cloudflare Worker backed by Supabase, preserving UI routes and enforcing role/batch checks.
4. Bind R2 buckets to the Worker and implement JWT-authorized, compressed, magic-byte-validated media handling.
5. Configure production Worker secrets and Pages build-time public variables; deploy and verify the exact commit.
6. Add synthetic-user RLS/API tests, run full build/CI/security checks, and update this handoff.
