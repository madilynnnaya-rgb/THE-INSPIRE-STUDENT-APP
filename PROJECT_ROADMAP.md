# Project Roadmap — The Inspire Business Academy

Last updated: 2026-12-18

## Current phase: Secure production API and owner acceptance

The database foundation and first Super Admin profile now exist. The app is not yet accepted as production-ready: the current Pages deployment must be verified against the latest commit, the owner has not completed a successful login, and several runtime secrets and application journeys remain unverified.

## Verified milestones

- [x] Phase 0 — Requirements and the six canonical project documents prepared.
- [x] Phase 1 — React + TypeScript + Vite application exported to GitHub main; approved Stitch design remains the UI source of truth.
- [x] Phase 2 — Cloudflare Pages connected to GitHub main with `npm run build` and `dist`.
- [x] Phase 3 — Existing Supabase project active; 14 migrations applied; 48 public tables with RLS enabled on all 48.
- [x] Phase 4 — Academy baseline data present: 4 batches, 10 courses, 3 MS Office modules.
- [x] Phase 5 — Private/public R2 buckets created and production Pages bindings confirmed.
- [x] Phase 6 — Existing confirmed owner Auth account linked to an active `super_admin` profile; bootstrap allowlist row claimed.
- [x] Phase 7 — Edge Function v41 now validates user JWTs in code and accepts anonymous calls using the publishable API key; Worker no longer depends on the empty legacy anon JWT variable.
- [ ] Phase 8 — Verify the Cloudflare Pages build/deployment for commit `048607ac27136c1ac9e4f411e252b33c80192c22` and test live public API + owner login.
- [ ] Phase 9 — Configure `IBA_WORKER_SHARED_SECRET` and `TURNSTILE_SECRET_KEY`; test admissions verification and R2 upload/download/delete.
- [ ] Phase 10 — Implement mandatory image resize/re-encode/compression and block uploads where processed images are not smaller.
- [ ] Phase 11 — Finish endpoint contract audit, missing CRUD flows, typing-round import, Admin AI proposal/approval workflow, and role/scope negative tests.
- [ ] Phase 12 — Complete mobile/desktop Stitch parity, Urdu Nastaliq/RTL, PWA install/update, performance and security QA.
- [ ] Phase 13 — Owner manual acceptance and public launch.

## Current verified blockers

- The latest Pages deployment for the current code commit was queued at the last check; do not claim it is deployed until the final stage is successful.
- The owner profile is active, but no successful sign-in has occurred yet. Existing password was preserved.
- Cloudflare production and preview secret values for `IBA_WORKER_SHARED_SECRET` and `TURNSTILE_SECRET_KEY` are empty.
- Supabase Security Advisor reports leaked-password protection disabled.
- Full app build, typecheck, automated tests, live R2 lifecycle, and authenticated student/batch-admin journeys are not yet verified.
- Worker media validation currently does not meet the mandatory image processing requirement.
- Duplicate migration filename prefixes still need careful reconciliation without altering applied migration history.

## Next priority

Verify the latest Cloudflare deployment and the owner's login first. Then configure the remaining Cloudflare secrets and proceed with secure media processing and end-to-end role-scoped API tests. Root `PLAN.md` is the current detailed checklist.
