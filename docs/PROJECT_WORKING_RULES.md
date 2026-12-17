# Project Working Rules — The Inspire Business Academy

These repository rules implement the permanent operating requirements in the ChatGPT Project source MASTER_PROJECT_INSTRUCTIONS.md. If there is a conflict, stop and follow the higher-priority explicit user instruction and permanent Project source rules.

## Source of truth

- GitHub main, verified Supabase schema/migrations, and the six canonical project documents are the source of truth.
- Before a task, read this file, docs/NEW_CHAT_HANDOFF.md, PROJECT_ROADMAP.md, and docs/PROJECT_PLAN.md plus relevant source files.
- Do not rely on old chat summaries where current repository/cloud state can be checked.
- Do not change the permanent Project source rules without the user's permission.

## Approval and scope

- A direct user request approves the clearly described task only.
- Ask one concise clarification when a material business rule is unclear.
- Keep changes narrow; explain major issues before material changes outside the approved scope.
- Never make destructive or irreversible database, storage, authentication, or infrastructure changes without explaining impact/recovery and obtaining explicit permission.

## Git workflow

- Work directly on main.
- Do not create branches or pull requests.
- Commit focused changes with clear messages after appropriate checks.
- Preserve existing functionality and approved Stitch UI.

## Security and privacy

- Never expose service-role keys, secret keys, passwords, OTPs, private tokens, or credentials in frontend code, GitHub, logs, reports, or chat.
- Never weaken Supabase RLS, authentication, authorization, privacy, or server-side validation.
- Use Cloudflare R2 for media only; never use Supabase Storage.
- Uploads must pass through a Worker that verifies Supabase JWT, role/batch scope, MIME/magic bytes, and size.
- Images must be resized, re-encoded, and compressed before upload; block an upload if the processed image is not smaller.
- Private student/admin/auth/API data must not be cached by the PWA.
- Use synthetic, clearly labelled test data; do not test with real student/customer records.
- Never store or display plaintext passwords.

## Implementation and verification

- Inspect existing components, APIs, RPCs, Edge Functions, schema, RLS, tests, and deployment configuration before adding duplicate implementations.
- Verify recovery/rollback before infrastructure or database changes.
- Add tests for normal behavior, permissions, invalid input, and failure paths.
- Run relevant lint/typecheck, unit/integration tests, production build, and security checks.
- Verify Cloudflare deployment against the exact commit being reported.
- Distinguish implemented, automated checks passed, CI passed, deployed, production behavior verified, and owner manual acceptance.
- A successful build alone does not prove correctness.
- Mark checklist items complete only after verification. Wait for owner manual confirmation before marking manual acceptance complete.

## Product constraints

- Locale: English default, Urdu Nastaliq/RTL.
- Business timezone: Asia/Karachi (PKT).
- Four fixed batches and academy policies are defined in the canonical project documents.
- Student records are private by default; public portfolio/showcase requires explicit consent.
- AI operates only in Admin Panel and every database mutation requires preview and explicit approval.
- WhatsApp integration is manual: prepare a message/report and open WhatsApp; the admin sends it.
- Hosting is Cloudflare only; do not introduce Vercel or Supabase Storage.

## Communication

- Communicate in clear, concise Roman Urdu unless the user asks otherwise.
- Avoid unnecessary technical jargon; the user is not a developer.
- Provide simple numbered manual test steps after implementation.
- Never claim tests, deployment, production verification, or acceptance that have not actually happened.
