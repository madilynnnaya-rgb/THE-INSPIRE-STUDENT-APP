# Project Roadmap — The Inspire Business Academy

Last updated: 2026-12-18

## Current phase: Production foundation and backend integration

The public Cloudflare Pages deployment exists, but the inspected app is not yet a fully connected production academy platform. The current Express development server uses in-memory data; the deployed Cloudflare Worker is incomplete; Supabase application tables are not installed; and R2 was empty at initial audit.

### Roadmap

- [x] Phase 0 — Requirements and UI planning documents prepared.
- [x] Phase 1 — React + TypeScript application exported to GitHub main.
- [x] Phase 2 — Cloudflare Pages connected to GitHub main; latest inspected deployment build and deploy stages succeeded.
- [x] Phase 3 — Existing Supabase project identified and verified active.
- [x] Phase 4 — Two R2 buckets created in APAC: inspire-academy-private and inspire-academy-public.
- [ ] Phase 5 — Complete schema, secure RLS policies, auth provisioning and database migration verification.
- [ ] Phase 6 — Replace in-memory-only production data paths with Supabase-backed API operations.
- [ ] Phase 7 — Complete Cloudflare Worker/API runtime and secure R2 upload/download integration.
- [ ] Phase 8 — Configure production environment variables and bindings; deploy the correct Worker/Pages architecture.
- [ ] Phase 9 — Complete automated QA, security checks, PWA/mobile/desktop review and live user journey verification.
- [ ] Phase 10 — Owner manual acceptance.

## Current verified gaps

- Supabase public schema has no application tables and migration history is empty.
- The GitHub migration exists but has incomplete RLS coverage and only a small subset of required policies.
- Supabase advisor flags an exposed SECURITY DEFINER event-trigger function; execution grants require safe review.
- Frontend auth calls a local /api contract and no Supabase client integration was found in the inspected source.
- Express server uses in-memory createStore(); this is not persistent production storage.
- Worker handles only a small subset of endpoints; most API requests return 501.
- Cloudflare Pages currently reports no Functions, empty production/preview env var maps, and no R2 bucket bindings.
- wrangler.jsonc is empty.
- No package-lock.json was found in the inspected repository tree.
- Production behavior has not yet been manually verified against live authenticated student/admin accounts.

## Next priority

Review and safely complete the database migration/RLS design before applying it to the existing Supabase project. Then implement the production API/runtime and wire the two R2 buckets. Track every change in docs/PROJECT_PLAN.md.
