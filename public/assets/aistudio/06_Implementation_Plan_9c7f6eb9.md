# The Inspire Business Academy — Implementation Plan

**Document:** 06_Implementation_Plan.md  
**Build target:** Google AI Studio → GitHub `main` → Supabase + Cloudflare → production QA  
**Frontend:** React + TypeScript + Vite  
**Backend:** Supabase PostgreSQL/Auth + Cloudflare Workers + Cloudflare R2  
**Deployment:** Cloudflare only

---

## 1. Execution instruction for Google AI Studio

Use all six project documents and the latest owner-approved Stitch UI ZIP as one coherent specification. Build the complete website in one planned execution, not as separate user-facing prompt batches. The three phases below are release/rollout milestones, not three separate AI Studio prompts.

**Critical UI rule:** The supplied Stitch ZIP code/design is the visual source of truth. Port the existing screens into React + TypeScript components and wire data, authentication, routes, validation, and API behavior. Do not create a new design or alter the established layout, colors, typography, spacing, components, or visual hierarchy except for narrowly documented business/security corrections.

## 2. Source files to keep aligned

Use these six documents together:

1. `01_PRD.md`
2. `02_TRD.md`
3. `03_App_Flow.md`
4. `04_UI_UX_Design_Brief.md`
5. `05_Backend_Schema.md`
6. `06_Implementation_Plan.md`

Also attach the latest full Stitch UI ZIP (60 Desktop/Mobile HTML previews and design-system file). Keep all route names, roles, table names, columns, API contracts, and business rules consistent with the documents. If an actual ZIP screen conflicts with a business rule in the PRD/security specification, preserve the Stitch visual style but implement the authoritative business rule and record the targeted difference.

## 3. Internal build order

### Step 1 — Inspect the source ZIP and project requirements

- Inventory all 30 screen pairs and their `code.html` files.
- Review the embedded design-system document and identify inaccurate file references; do not assume nonexistent assets/components are present.
- Identify inline images/fonts/icons and any external assets. Keep the supplied logo/placeholder direction; do not invent photos or testimonials.
- Confirm every screen maps to the canonical route in `03_App_Flow.md`.
- Record known follow-ups from `04_UI_UX_Design_Brief.md`; do not silently mark them complete.

### Step 2 — Create project shell and design tokens

- Initialize React + TypeScript + Vite.
- Create routing, PublicLayout, StudentLayout, AdminLayout, shared components, styles, and responsive breakpoints.
- Port Stitch markup/CSS into reusable React components while preserving actual visual design.
- Implement color tokens, typography, spacing, borders, radius, buttons, forms, cards, badges, tables, dialogs, skeletons, and responsive navigation.
- Create full locale dictionaries for English and Urdu; implement `lang`, `dir`, Nastaliq typography and LTR technical-value wrappers.
- Ensure the app shell is installable PWA-ready from the start.

### Step 3 — Implement all 30 route/page shells

Implement public, student, and admin routes listed in `03_App_Flow.md`. Each route must use the matching Stitch layout and have working navigation. Desktop and mobile use responsive components; do not duplicate routes for device size.

### Step 4 — Authentication, roles, and profile foundation

- Configure Supabase client through environment variables.
- Implement Supabase Auth session lifecycle, protected routes, logout, activation/reset, inactive-account messaging, and role-based redirects.
- Create canonical `profiles` lookups and guard against missing/disabled profiles.
- Enforce Super Admin, one-batch Batch Admin, and Student roles in server/data layer and RLS.
- Implement admin-only account provisioning through a protected Worker endpoint; never expose service-role credentials.
- Do not implement a saved-password reveal feature. Admin can initiate secure reset/activation, but cannot retrieve an existing password.

### Step 5 — Public content and inquiry foundation

- Connect Public Home, About, Courses, Resources, Contact, Certificate Verification, and Public Typing Practice to services.
- Seed exactly ten approved courses and three MS Office modules.
- Keep public content editable through Admin Panel tables.
- Add inquiry Worker endpoint with Turnstile, rate limit, validation, and no self-registration.
- Add certificate verification endpoint with nonce hash lookup, rate limiting, and minimum public response.

### Step 6 — Student administration, batches, attendance, courses

- Create profile, course enrolment, syllabus, lecture, batch, holiday, and attendance services using exact schema names.
- Build Student & Account Management and Attendance & Batch Management flows.
- Enforce batch scoping on every Batch Admin request.
- Compute clock-in lateness using assigned batch start and server-side rules.
- Retroactive attendance edits must preview recalculation and append immutable audit records.

### Step 7 — Academic daily workflows

- Implement Daily Class Workspace with server-driven class block and batch schedule.
- Category B typing: first 20-minute slot, 12-minute minimum active requirement, English-first eligible day, alternate English/Urdu, server telemetry, HMAC/sequence validation, max disconnect rules, server-calculated metrics, and late lock.
- Daily Lecture Test: previous instructional-day lecture link, 20–40 MCQs, batch window, server timer/deadline, random/batch-specific question draw, server-only answer keys, integrity flags, delayed item-level review after 7:00 PM PKT.
- Category A Bilingual Typing Course: ten rounds, ten questions/tasks per round, progressive unlock only for typing course.
- Maintain separate typing lesson completions and typing-level milestone badges; do not merge with overall mastery badges.
- Implement Daily Diary upload in final 15-minute block, no backlog for Absent/Leave/holidays, R2 processing, and admin moderation.

### Step 8 — Learning resources, fees, and portfolio

- Learning Hub: syllabus, Sources, PDFs/docs, AI prompt files, lecture archive, and announcements.
- Fees: admin-configured fee plans/installments, manual payment ledger, PKR formatting, edit/reversal confirmation, and student read-only presentation.
- Portfolio: student-owned private content, external video links, explicit consent and admin approval before public/shareable output.
- Apply R2 MIME/size/image-compression rules to every upload path.

### Step 9 — Ranking, badges, certificates, showcases

Implement one formula exactly:

- Typing 35% = English 50% + Urdu 50% of typing pillar.
- Daily Tests & Diary 40% = Tests 30% + Diary 10%.
- Attendance & Punctuality 25% = Attendance 15% + Punctuality 10%.

Use the same formula for overall leaderboard, Student of Week/Month, and holistic mastery. Apply eligibility/threshold rules from PRD. Keep Typing Level badges separate from Bronze/Silver/Gold/Platinum overall badges. Add certificates with unique high-entropy nonces and consent-controlled showcase publishing.

### Step 10 — Reports and manual WhatsApp

- Implement six report types exactly as listed in PRD.
- Generate a branded PDF preview/download from authorized student records.
- Prepare a prefilled WhatsApp message via link.
- Show instructions to manually attach the PDF and press Send.
- Do not add WhatsApp Business API, automatic sending, or assumed file attachment.

### Step 11 — AI Admin Assistant

- Add the assistant only under `/admin/ai`.
- Route AI calls through Cloudflare Worker and AI Gateway.
- Keep model/provider configurable until selected; do not hardcode provider secrets.
- Implement a narrow tool allowlist for permitted admin operations.
- Read/search/analytics can return scoped results. Every mutation creates preview/proposal and requires admin approval; sensitive/destructive actions require explicit confirmation.
- Log request, proposal, approval, execution, scope, and outcome. Apply same RLS/RBAC as manual operations.

### Step 12 — PWA, hardening, and QA

- Configure `vite-plugin-pwa`, manifest, icons, install prompt, update notice, and offline page.
- Cache static shell/public resources only. Never cache authenticated, private, or API data.
- Complete Urdu translations and RTL checks.
- Resolve known UI follow-ups: Screen 11 state exclusivity, Screen 5 Mobile Turnstile, design-system path corrections.
- Run all automated and manual checks in Section 7.

## 4. Three rollout phases

### Phase 1 — Foundation & core operations

Public website and course catalogue; bilingual page shell; auth and account provisioning; role/RLS foundation; four batches; student profiles/enrolments; admin dashboard; student dashboard; attendance/timetable; basic PWA shell.

### Phase 2 — Learning and daily administration

Daily Class Workspace; Category B typing; Daily Lecture Tests; Category A typing rounds/lessons; Learning Hub and Sources; Daily Diary; fees/payment ledger; portfolio; PDF reporting and manual WhatsApp flow.

### Phase 3 — Recognition, content, and AI

Unified ranking; overall and typing-level badges; Student of Week/Month; certificate issue/revoke/verification; portfolio/public showcase consent workflow; blog/testimonials/announcements management; AI Admin Assistant; advanced performance/risk analytics and coaching recommendations.

Release phases do not replace the single coherent implementation plan. Keep the codebase ready for all phases and expose features as they become functionally complete and verified.

## 5. Required code and configuration deliverables

- React + TypeScript + Vite app with all 30 routes.
- Reusable components that reproduce the Stitch design.
- Supabase client and service layer using environment variables.
- Typed database interfaces matching `05_Backend_Schema.md`.
- Cloudflare Worker routes described in `02_TRD.md`.
- `wrangler.jsonc` configured for static assets, SPA routing, Worker APIs, and R2 bindings.
- PWA manifest, icons, service worker, install instructions, offline page.
- English/Urdu locale dictionaries and correct RTL behavior.
- `.npmrc` in project root with `legacy-peer-deps=true`.
- `package-lock.json`; no `bun.lock` or `bun.lockb`.
- `.env.example` containing names/placeholders only, no secrets.
- README with local run/build steps, environment variable list, migration/setup boundaries, and Cloudflare deploy instructions.
- Tests for business rules, permissions, and important UI journeys.

## 6. GitHub export and post-build Supabase setup

1. Complete AI Studio Pass 1 using all six docs, UI ZIP, High Thinking, and exact instruction: `Follow the plan`.
2. Review the generated app. For Pass 2 attach the same six docs and same UI ZIP and ask AI Studio to compare the built app against all requirements and the ZIP, fix missing work, and match the design without replacing it.
3. Export the final code to a new GitHub repository from AI Studio. Branch: `main`.
4. Provide repo URL and ensure ChatGPT's connected GitHub/Supabase/Cloudflare capabilities can access it.
5. After the user says the repo is ready, inspect the actual generated code and this schema before creating Supabase. Create one new Supabase project as requested by the workflow; then create migrations, RLS, functions, triggers, Auth settings, and R2 buckets. Do not assume a schema has been deployed before verification.
6. Any destructive DB action requires warning, recovery/rollback plan, and explicit permission.
7. Future code changes go directly to `main`, without pull requests, within the user's approved scope.

## 7. QA and acceptance checklist

### Product and navigation

- [ ] All 30 routes exist and map to their Stitch screens.
- [ ] Navigation works for public, student, and admin roles.
- [ ] All screen controls are functional; no decorative dead buttons.
- [ ] Desktop, tablet, and mobile rendering has been tested.

### Localization and accessibility

- [ ] English default across all routes.
- [ ] Urdu translation complete for static and dynamic content.
- [ ] RTL/Nastaliq correctly applied; phone/URLs/IDs remain LTR.
- [ ] Keyboard navigation, focus, labels, validation, contrast, and reduced motion checked.

### Security and privacy

- [ ] No public student signup.
- [ ] Passwords not retrievable/displayed; secure reset/activation verified.
- [ ] Student isolation and cross-student denial verified.
- [ ] Batch Admin cross-batch denial verified.
- [ ] RLS enabled and tested on every private table.
- [ ] Answer keys withheld until release time.
- [ ] AI only in Admin; each mutation requires preview/approval.
- [ ] Public certificate and showcase outputs contain only permitted fields.
- [ ] Audit log append-only behavior verified.

### Time-based learning rules

- [ ] Four batch windows and PKT time conversion correct.
- [ ] Saturday/Sunday and configured holidays excluded.
- [ ] Batch 4 Maghrib block represented.
- [ ] Category B 20-minute slot and 12-minute minimum lock enforced by server.
- [ ] English-first/alternating typing language verified.
- [ ] Daily Tests are previous-lecture based and 25-minute server-controlled.
- [ ] Missed work does not accumulate for Absent/Leave/holiday days.

### Data and operations

- [ ] Ten courses and MS Office submodules exactly correct.
- [ ] Category A typing rounds separate from Category B practice and Daily Lecture Test.
- [ ] Score formula reproduces 35/40/25 and 50/50 typing split.
- [ ] Student fee/attendance views are read-only.
- [ ] Manual payment ledger and audit behavior verified.
- [ ] R2 upload validates, compresses, and enforces quotas.
- [ ] All six PDFs generate; WhatsApp prefill/manual attach/manual send process is clear.
- [ ] No invented contact details, prices, testimonials, or statistics.

### Build, CI, deployment, PWA

- [ ] `npm run build` succeeds and emits `dist`.
- [ ] TypeScript, lint, tests, and Worker checks pass.
- [ ] `wrangler.jsonc` SPA fallback works on direct refresh.
- [ ] Cloudflare environment variables/secrets correctly configured.
- [ ] `package-lock.json` present; no bun lockfiles; `.npmrc` correct.
- [ ] Cloudflare deployment verified against exact GitHub `main` commit.
- [ ] PWA install verified; private data is not cached offline.
- [ ] Production behavior checked on real desktop/mobile browsers.
- [ ] Owner manual acceptance recorded only after the owner confirms their checks.

## 8. Known follow-ups carried from approved Stitch ZIP

Proceeding with the current ZIP is the owner's explicit decision. During implementation/QA, close these items without redesigning the UI:

1. Finish all Urdu translations and RTL details on all screens/states.
2. Make Screen 11's locked and active typing states mutually exclusive; current HTML preview includes both locked and active-session sample content.
3. Add Turnstile on Screen 5 Mobile to match Desktop.
4. Correct inaccurate paths in the design-system Markdown to match actual ZIP structure.
5. Verify actual rendered appearance on desktop/mobile browsers; source ZIP inspection alone is not pixel-level acceptance.

## 9. Status reporting

At each milestone report separately:

- Implemented
- Automated checks passed
- CI passed
- Deployed
- Production behavior verified
- Owner manual test passed

Do not say the website is complete, secure, or deployed solely because AI Studio generated code or a build succeeded. Do not claim CI/deployment/live verification until it is actually observed.
