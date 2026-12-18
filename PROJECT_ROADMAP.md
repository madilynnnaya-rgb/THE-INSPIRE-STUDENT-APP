# Project Roadmap — The Inspire Business Academy

Last updated: 2026-12-18

## Current phase: Secure production API and owner acceptance

The database foundation and first Super Admin profile now exist. The app is not yet accepted as production-ready: the current Pages deployment must be verified against the latest commit, the owner has not completed a successful login, and several runtime secrets and application journeys remain unverified.

## Verified milestones

- [x] Phase 0 — Requirements and the six canonical project documents prepared.
- [x] Phase 1 — React + TypeScript + Vite application exported to GitHub main; approved Stitch design remains the UI source of truth.
- [x] Phase 2 — Cloudflare Pages connected to GitHub main with `npm run build` and `dist`.
- [x] Phase 3 — Existing Supabase project active; 15 migrations applied; 48 public tables with RLS enabled on all 48.
- [x] Phase 4 — Academy baseline data present: 4 batches, 10 courses, 3 MS Office modules.
- [x] Phase 5 — Private/public R2 buckets created and production Pages bindings confirmed.
- [x] Phase 6 — Existing confirmed owner Auth account linked to an active `super_admin` profile; bootstrap allowlist row claimed.
- [x] Phase 7 — Edge Function v44 validates user JWTs in code and accepts anonymous calls using the publishable API key; Worker no longer depends on the empty legacy anon JWT variable.
- [x] Phase 7a — Added six missing foreign-key indexes in migration `20261217214719`; advisor confirms the unindexed-FK findings are cleared.
- [ ] Phase 8 — App commit `9226cab927dfa1384cfe54cbda4a796df9eb45d0` is deployed successfully; verify live public API + owner login (route normalization fix included).
- [ ] Phase 9 — Configure `IBA_WORKER_SHARED_SECRET` and `TURNSTILE_SECRET_KEY`; test admissions verification and R2 upload/download/delete.
- [ ] Phase 10 — Implement mandatory image resize/re-encode/compression and block uploads where processed images are not smaller.
- [ ] Phase 11 — Finish endpoint contract audit, missing CRUD flows, typing-round import, Admin AI proposal/approval workflow, and role/scope negative tests.
- [ ] Phase 12 — Complete mobile/desktop Stitch parity, Urdu Nastaliq/RTL, PWA install/update, performance and security QA.
- [ ] Phase 13 — Owner manual acceptance and public launch.

## Current verified blockers

- Pages build/deploy for app commit `9226cab927dfa1384cfe54cbda4a796df9eb45d0` succeeded (deployment `d316331d-efc5-4808-afb1-94b960da6db9`). Live API/login behavior is still awaiting owner verification.
- The owner profile is active, but no successful sign-in has occurred yet. Existing password was preserved.
- Cloudflare production and preview secret values for `IBA_WORKER_SHARED_SECRET` and `TURNSTILE_SECRET_KEY` are empty.
- Supabase Security Advisor reports leaked-password protection disabled. Performance advisor no longer reports unindexed FKs; 104 unused-index notices remain informational until workload exists.
- Full app build, typecheck, automated tests, live R2 lifecycle, and authenticated student/batch-admin journeys are not yet verified.
- Current UI image upload paths call the shared media helper, which resizes/re-encodes images to WebP and rejects outputs not smaller than the original; Worker verifies WebP magic bytes. Add automated coverage and stronger server-side dimensions checks.
- Duplicate migration filename prefixes still need careful reconciliation without altering applied migration history.

## Next priority

Verify the latest Cloudflare deployment and the owner's login first. Then configure the remaining Cloudflare secrets and proceed with secure media processing and end-to-end role-scoped API tests. Root `PLAN.md` is the current detailed checklist.


## Admin login route follow-up (2026-12-18)

- [x] Fixed API route normalization for Supabase gateway path variants and deployed Edge Function v44.
- [x] Verified six local normalization cases and Cloudflare Pages build/deploy for app commit `9226cab927dfa1384cfe54cbda4a796df9eb45d0`.
- [ ] Live production API and owner sign-in acceptance remain pending.
