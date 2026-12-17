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
- Supabase public application tables: none at initial audit.
- Supabase migration history: empty at initial audit.
- R2 buckets were initially absent; both buckets listed above were then created successfully and verified in the account bucket list.
- R2 buckets are not yet bound to an application Worker.
- Cloudflare Pages production and preview environment variables were empty at initial audit.
- Cloudflare Pages reports uses_functions=false; no standalone Worker scripts were listed.
- Root wrangler.jsonc is empty.
- Frontend is React + TypeScript + Vite with vite-plugin-pwa.
- The current Express server.ts uses in-memory server/store.ts and is not a production persistence layer.
- worker/index.ts is incomplete; most API routes return 501.
- No Supabase client integration was found in the inspected frontend/server code.
- Existing Supabase migration file: supabase/migrations/0001_initial_schema.sql; it needs full review and security completion before applying. It explicitly enables RLS on a subset of tables; the enabled ensure_rls event trigger should enable RLS on new public tables, but actual coverage must be verified after migration. Only 8 explicit policies are defined for 44 tables, so policy coverage is incomplete.
- Supabase advisor flags public.rls_auto_enable() SECURITY DEFINER function as callable by anon/authenticated; inspect/restrict safely without breaking its event-trigger purpose.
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
2. Inspect the latest main commit and current Cloudflare/Supabase state.
3. Continue with database migration/RLS review; do not apply the existing migration until its policies and security are fixed.
4. Then implement persistent Supabase-backed API operations and complete Cloudflare Worker/R2 integration.
5. Update all project plans and this handoff after meaningful verified changes.
