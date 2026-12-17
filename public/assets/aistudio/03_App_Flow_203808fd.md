# The Inspire Business Academy — Application Flow

**Document:** 03_App_Flow.md  
**UI baseline:** Latest owner-approved Stitch ZIP  
**Timezone:** Asia/Karachi (PKT)  
**Language:** English default; complete Urdu / RTL mode

---

## 1. Route and Stitch screen map

Route names below are canonical suggested routes. Keep them matched to the 30 Stitch screen names and do not create duplicate screens for mobile; responsiveness is handled within the same route/component.

| # | Stitch screen | Route | Access |
|---:|---|---|---|
| 1 | Public Home | `/` | Public |
| 2 | About & Academy Location | `/about` | Public |
| 3 | Courses & Programs | `/courses` | Public |
| 4 | Blog & Learning Resources | `/resources` | Public |
| 5 | Contact & Admissions Inquiry | `/contact` | Public |
| 6 | Student Portal Login | `/student/login` | Public / Student |
| 7 | Certificate Verification | `/verify/:verificationCode` | Public |
| 8 | Public Typing Practice | `/typing-practice` | Public |
| 9 | Student Dashboard | `/student` | Student |
| 10 | Daily Class Workspace | `/student/class` | Student |
| 11 | Daily Typing Practice | `/student/typing-practice` | Student |
| 12 | Daily Lecture Test | `/student/daily-test` | Student |
| 13 | Bilingual Typing Course & 10-Round Levels | `/student/typing-course` | Student |
| 14 | Learning Hub | `/student/learning` | Student |
| 15 | Daily Diary & Progress History | `/student/diary` | Student |
| 16 | Performance & Unified Leaderboard | `/student/performance` | Student |
| 17 | Portfolio & Achievements | `/student/portfolio` | Student |
| 18 | Fees & Payment History | `/student/fees` | Student |
| 19 | Attendance & Timetable | `/student/attendance` | Student |
| 20 | PWA Install & Offline State | `/app-install` and offline fallback | Public / Student |
| 21 | Admin Sign In | `/admin/login` | Admin |
| 22 | Admin Dashboard | `/admin` | Admin |
| 23 | AI Admin Assistant | `/admin/ai` | Admin |
| 24 | Student & Account Management | `/admin/students` | Admin |
| 25 | Attendance & Batch Management | `/admin/attendance` | Admin |
| 26 | Courses & Syllabus Manager | `/admin/courses` | Admin |
| 27 | Assessment & Test Manager | `/admin/assessments` | Admin |
| 28 | Fees & Payment Ledger | `/admin/fees` | Admin |
| 29 | Reports & WhatsApp Center | `/admin/reports` | Admin |
| 30 | Content, Certificates & Public Showcase Manager | `/admin/content` | Admin |

`/offline` may be the PWA service-worker fallback view and may reuse Screen 20. It is not an additional numbered Stitch screen.

## 2. Global navigation

### Public navigation

Home → About → Courses → Blog/Resources → Contact. Header/footer also link to Student Login, Public Typing Practice, and Certificate Verification. Public pages display only published content. Missing/unconfigured social URLs are hidden rather than guessed.

### Student navigation

Dashboard → Daily Class → Daily Typing Practice → Daily Tests → Typing Course → Learning Hub → Daily Diary → Performance → Portfolio & Achievements → Fees → Attendance.

Students can open historical records at any time. Active typing and test controls are rendered only when the server confirms the student's assigned batch window. Student navigation and data always resolve to the current authenticated student's own records.

### Admin navigation

Admin Sign In → Admin Dashboard → AI Assistant / Students / Attendance & Batches / Courses & Syllabus / Assessments / Fees & Payments / Reports & WhatsApp / Content & Certificates.

The Super Admin sees academy-wide data. A Batch Admin sees only the assigned batch and cannot switch into another batch. Backend RLS and Worker authorization enforce the boundary.

## 3. Public visitor journeys

### 3.1 Discover the academy

1. Visitor opens Public Home.
2. Visitor explores course preview or uses header navigation.
3. Courses page shows ten approved main tracks; MS Office expands to Excel, Word, PowerPoint.
4. “Ask About This Course” opens Contact & Admissions Inquiry with the selected track/module preselected.
5. Visitor submits name, phone/WhatsApp, course of interest, optional preferred batch, message, privacy consent, and Turnstile.
6. Worker validates and rate-limits the request, then stores an inquiry. Success confirmation says this is an inquiry only and does not create a login.
7. Admin follows up outside automated signup; student account is created only after academy decision.

### 3.2 Public typing practice

1. Visitor opens Public Typing Practice without login.
2. Selects English or Urdu, and 1-, 3-, or 5-minute duration.
3. Reviews the keyboard/finger-placement guide, begins typing, and sees estimated WPM/accuracy.
4. Timer ends; public estimate and restart action appear.
5. Public metrics remain separate from official Category B student sessions and never affect ranks or badges.

### 3.3 Certificate verification

1. Visitor opens `/verify/:verificationCode` through QR or manual code entry.
2. Worker rate-limits and validates the code; the database stores the nonce hash, not a sequential identifier.
3. Valid result returns only validity, student name, credential title, and issue date.
4. Invalid/revoked/malformed/rate-limited result reveals no private details.

## 4. Student authentication and account journey

1. Admin provisions a student record and unique login identity; no public registration route exists.
2. Secure activation/reset link or token is delivered through the verified channel configured for that student.
3. Student opens the single-use, time-limited activation/reset flow, sets a password, and rotates it at first login when required.
4. Supabase Auth authenticates the user; route guard reads the server-controlled `profiles` record.
5. Inactive, pending, invalid, expired, or rate-limited states show clear messages and do not expose private information.
6. Successful login redirects to `/student`.
7. Logout clears the active session and protected in-memory state. Do not persist private information in PWA cache.

**Password boundary:** Admin can create accounts and initiate reset/activation, but a saved password cannot be retrieved or revealed. Passwords are hashed by Supabase Auth; the UI must not provide a saved-password reveal control.

## 5. Student daily class journey

### 5.1 Dashboard and workspace

1. Student opens Dashboard and sees their assigned batch, today's date (PKT), next active block, notices, typing language/result, and overall score.
2. Daily Class Workspace displays the two-hour timetable and current block using server time.
3. On Batch 4 (5–7 PM Boys), the second block is labeled Maghrib Prayer rather than revision.
4. The student can view prior history 24/7; active session actions remain closed outside allowed time.

### 5.2 Category B Daily Typing Practice

1. On the first eligible instructional typing day, language is English. Each next eligible instructional day alternates English/Urdu; weekends and holidays do not count as instructional days.
2. Slot opens at the assigned batch start and ends 20 minutes later.
3. At session start, Worker computes remaining slot time. If less than 720 seconds remain, return `LOCKED_LATE_ARRIVAL`; no active session token is issued.
4. If eligible, create a server-stamped session and accept signed, monotonic telemetry batches.
5. Require at least 12 minutes of valid active typing. WPM and accuracy are calculated on the server, not accepted from client payload.
6. Allow no more than two brief disconnects totaling 30 seconds. Exceeding the allowance or integrity checks flags/invalidates the session under the configured rule.
7. Save official English or Urdu metrics and show history. A missed Absent/Leave/holiday day does not create a backlog.

### 5.3 Daily Lecture Test

1. Admin creates a test linked to a lecture from the previous instructional day, selects a batch, date, and 20–40 MCQs.
2. Test is visible only in the assigned batch's test window, which begins 45 minutes after class start and ends 70 minutes after class start.
3. Student presses “Show Test”; Worker records server start time and hard deadline (`min(start + 25 minutes, window end)`).
4. Student answers MCQs. Client submits raw question/option IDs only; it never receives answer keys.
5. Server validates session, timestamps, tab/focus and disconnect rules, grades the attempt, and records integrity status.
6. Aggregate score may be shown immediately. Itemized correct/incorrect review and answer keys remain withheld until after the final batch window closes at 7:00 PM PKT.
7. Past tests/results remain viewable 24/7 subject to release policy.

### 5.4 Category A Bilingual Typing Course

1. Student opens Typing Course separately from Category B daily practice.
2. Sees ten progressive typing rounds, each with ten questions/tasks and configured formats (MCQ, short typed, long typed, typing-related tasks).
3. Only the next eligible round is available; later rounds unlock after prior-round completion/pass rules.
4. Completed rounds, typing lessons, and milestone progression are stored separately.
5. Typing level badges (Level 1, Level 2, etc.) remain separate from overall Bronze/Silver/Gold/Platinum mastery badges.
6. Certificate eligibility follows the configured typing-course completion rule; issuing a certificate creates a high-entropy verification ID.

### 5.5 Daily Diary

1. During the final 15-minute block, student uploads a clear lecture-note image and short learning summary.
2. Upload passes through Worker/R2 validation and compression; maximum processed image size is 1.5 MB.
3. Entry is visible in the student's own history and to authorized admins.
4. Admin may mark invalid/delete an inappropriate/blank entry with an audited reason. Do not penalize approved leave or absent days with diary backlog.

### 5.6 Learning, fees, attendance, portfolio

- Learning Hub: 24/7 access to assigned syllabus, published sources, PDFs/documents, AI prompt files, video links, announcements, and lecture archive; student read-only for academy resources.
- Fees: student sees own plan, total fee, payments, and balance; all records read-only.
- Attendance: student sees own Present/Absent/Leave and permitted time/late history; no edits or leave requests in portal. Leave is communicated by phone/WhatsApp and recorded by an admin.
- Portfolio: student can create private items with file/link attachments. Portfolio media is subject to size/type rules. Public sharing is blocked until explicit student consent and admin approval.

## 6. Admin journeys

### 6.1 Create a student account

1. Admin opens Student & Account Management.
2. Enters student's full name, phone, father's/guardian name and phone where collected, assigned batch, admission date, course duration (admin-configured; no assumed default), course/module enrolments, and unique login email.
3. Worker verifies admin role and batch scope, creates Auth identity using server-only capability, and inserts `profiles` and enrolments atomically or with compensating cleanup.
4. Send activation/reset token through configured verified channel; account status becomes pending activation until complete.
5. Admin can activate/deactivate/reactivate and initiate password reset. Existing password cannot be displayed or retrieved.
6. All account operations are audit logged. Deactivation prevents new sign-in and protected actions; historical records remain preserved.

### 6.2 Record attendance

1. Admin selects date and assigned batch.
2. Marks each student Present, Absent, or Leave; records clock-in/out where applicable.
3. System computes late minutes against the fixed batch start using server rules.
4. Before saving retroactive changes, show a preview of attendance, punctuality, composite score, rank, and badge recalculations.
5. Admin confirms; transaction updates record, recalculates dependent metrics, and writes audit event.
6. Batch Admin cannot view or change another batch.

### 6.3 Configure courses, lectures, and resources

1. Admin edits only the ten approved course tracks and their content; MS Office modules remain Excel, Word, PowerPoint.
2. Assign courses/modules to students.
3. Maintain syllabus items and publish lectures for the appropriate instructional date and batch.
4. Attach resources through R2 or validated external links.
5. Manage public announcements separately from internal student notices where needed.

### 6.4 Create/assign assessments

- Daily Lecture Test builder selects course/module, previous instructional-day lecture, next test date, batch, 20–40 MCQs, and answer key. Enforce 25-minute test window and no pre-release answer key leakage.
- Typing assessment manager maintains ten progressive rounds for Category A Bilingual Typing only. No other course receives the typing 10-round system.
- Results review displays aggregate scores, release state, and integrity flags.

### 6.5 Manage fees

1. Admin configures student's total fee, discounts/adjustments, installment plan, and due dates.
2. Admin manually records payment date, amount, month/period covered, method/reference, and receipt notes.
3. Validate amount and show before/after preview for edits or reversals.
4. Save through server-authorized operation and append audit record. Student portal remains read-only.

### 6.6 Reports and WhatsApp

1. Select student, date range, and one of six report types: Weekly Progress, Attendance, Typing Performance, Daily Test Results, Fee Statement, Certificates & Achievements.
2. Generate and preview PDF using authorized record access.
3. Prepare a prefilled WhatsApp message containing only the approved report context.
4. Open WhatsApp through a `wa.me` link with prefilled text.
5. Admin manually attaches the downloaded PDF and presses Send. The platform does not send automatically and cannot attach the PDF through the deep link.
6. If recipient contact is missing/unverified, ask admin to choose the intended recipient; do not guess.

### 6.7 Public content and certificates

- Admin edits bilingual site pages, banners, social destinations, blog posts, testimonials, announcements, and course content.
- Only genuine testimonials can be added; approval is required before publish.
- Student of Week/Month candidate is calculated using the same composite formula. Admin reviews and may override only with a recorded reason.
- Public portfolio/sharecase requires explicit consent and admin approval.
- Certificate issuance uses configured signatory, unique high-entropy verification token, issue status, and downloadable PDF. Revocation is audited.

## 7. AI Admin Assistant journey

1. Admin opens `/admin/ai` and asks for a task or analysis.
2. Worker verifies Supabase token, role, and batch scope.
3. AI Gateway produces a response using only available admin tools and data permissions.
4. For read-only searches/analytics, show the result with source/period context and distinguish calculated facts from AI recommendations.
5. For any mutation, create an `ai_action_proposals` record and render a preview: action, target student/batch/record, before state, proposed after state, calculated effects, and risks.
6. Admin explicitly approves; sensitive/delete/financial/account operations require a second clear confirmation.
7. Worker revalidates role and scope, executes the same domain service used by manual UI, and appends `admin_audit_logs`.
8. Declined/expired proposals do not mutate the database. AI does not have permission to bypass this workflow.

## 8. Global states and errors

Every applicable page/form must support loading, success, validation error, empty result, no permission, inactive account, offline/unavailable, and retry states. Destructive operations require a confirm dialog with a clear consequence statement. API errors must be user-readable and must not reveal private data or internal stack traces.

## 9. Data and privacy boundaries

- Public surfaces display only published information and approved minimal showcase data.
- Student queries are limited to the signed-in student's records.
- Batch Admin queries are limited to one assigned batch.
- Fees and attendance are read-only to students.
- Answer keys are never sent to students before release.
- Certificate verification returns only allowed public fields.
- PWA offline state does not cache private/auth/API records or pretend an offline submission succeeded.
