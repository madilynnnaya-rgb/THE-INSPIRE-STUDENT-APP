# Production Environment & Secret Checklist

Last verified: 2026-12-18

This document contains variable names and configuration locations only. Never paste secret values into GitHub, source files, screenshots, or ChatGPT messages.

## Cloudflare Pages project

Open **Workers & Pages → the-inspire-student-app → Settings → Variables and Secrets**. Configure both Production and Preview environments where stated.

| Name | Type | Purpose | Current status |
|---|---|---|---|
| `SUPABASE_URL` | Plain text | Supabase project URL used by Pages Function | Configured |
| `SUPABASE_ANON_KEY` | Plain text | Supabase publishable key used as `apikey` | Configured |
| `PUBLIC_APP_ORIGIN` | Plain text | Allowed academy website origin | Configured |
| `VITE_TURNSTILE_SITE_KEY` | Plain text | Public Turnstile widget site key | Configured |
| `TURNSTILE_SECRET_KEY` | Secret text | Server-side validation of admissions Turnstile token | **Missing / empty** |
| `IBA_WORKER_SHARED_SECRET` | Secret text | Authenticated internal callback between Pages Worker and Supabase Edge Function | **Missing / empty** |

The R2 bindings `R2_PRIVATE` → `inspire-academy-private` and `R2_PUBLIC` → `inspire-academy-public` are already configured for Production.

## Supabase Edge Function secrets

Open **Supabase Dashboard → Edge Functions → Secrets** for the academy project.

- `IBA_WORKER_SHARED_SECRET`: configure the exact same randomly generated value used for the Cloudflare Pages secret above. This is required by the media upload/delete completion routes.
- Supabase's platform-provided `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are consumed by the Edge Function runtime. Never copy the service-role key into Cloudflare Pages or the browser.

## Safe setup order

1. Generate a long random shared secret in a password manager (at least 32 random bytes).
2. Save it as a Secret Text named `IBA_WORKER_SHARED_SECRET` in Supabase Edge Function secrets.
3. Save that exact same value as a Secret Text named `IBA_WORKER_SHARED_SECRET` in Cloudflare Pages Production and Preview.
4. In Cloudflare Turnstile, open the existing website widget and copy its Secret Key. Save it as `TURNSTILE_SECRET_KEY` in Cloudflare Pages Production and Preview. Keep the existing public Site Key as-is.
5. Redeploy the Pages project after saving the variables.
6. Test admissions verification and private/public R2 upload, download, and deletion. Do not mark these complete until the end-to-end tests pass.

## Other release blockers

- Supabase Auth leaked-password protection is currently disabled. Enable it in **Authentication → Settings → Password Security** before admitting real student accounts.
- The production Edge Function currently has no completed AI proposal generation/approval flow. Do not add or expose a Gemini API key until the production AI workflow is implemented and the model/cost is approved.
- Do not add any service-role key, shared secret, Turnstile secret, or model API key to `VITE_*` variables or committed files.
