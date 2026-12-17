# The Inspire Business Academy — Stitch UI Screen Specification

## Instructions for Google Stitch — Read First

Create the complete UI for **The Inspire Business Academy** using this document as the single source of truth for the requested screens and their behavior.

- Create **exactly the 30 screens listed below**, unless a screen is genuinely redundant; never exceed 30.
- Create each screen in **both Mobile and Desktop layouts**. Mobile and Desktop together count as one screen.
- Work in batches of **five screens at a time**. After each batch, stop and ask only: **“Agli 5 screens bana doon?”** Continue only after the owner replies **“HAAN”**. Do not ask technical questions; make sensible, consistent design decisions from this specification.
- Do not omit screens, invent new business facts, or silently change business rules. Use realistic sample data only where a screen needs it, and visibly label it as sample/demo data.
- Keep all screens visually consistent. Reuse the same design tokens, header, sidebar, cards, buttons, form fields, tables, badges, dialogs, charts, empty states, and responsive behavior.
- Use English as the default language. Provide a visible **English / اردو** language switch on all public, student, and admin experiences. Urdu must use a Nastaliq typeface and a genuine right-to-left layout; do not merely right-align English layouts.
- Use the supplied academy logo asset where possible: `https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSNE-LfN_YJwOkrD-lVOl6HVybDOFQM8A7QvhvKoqlC1tRF8NPROeEyYdQ&s=10`. If Stitch cannot load it, use a restrained logo placeholder with the academy name; do not invent a different logo.
- The owner will review the resulting screens and code ZIP before any later project documents are created. This document is for UI generation only; do not create database schemas or implementation code beyond what is needed to demonstrate the UI.

---

## 1. Project Overview

**Project name:** The Inspire Business Academy — Sadiqabad  
**Purpose:** A bilingual public academy website and secure learning-management experience for students, with a role-restricted Admin Panel for student administration, learning activities, attendance, fees, reporting, public content, and an AI Admin Assistant.

### User roles

1. **Public visitor:** Can browse academy information, courses, blog/resources, submit an admissions inquiry, use public typing practice, and verify a certificate. Public visitors cannot register as students.
2. **Student:** Can sign in to a pre-created account and view their own learning, typing, daily tests, diary, attendance, fees, progress, and portfolio. They cannot create an account or edit attendance/fee records.
3. **Super Admin:** Full academy-wide administration, including all four batches, admin accounts, reports, settings, and approvals.
4. **Batch Admin:** Manages only the students and records within the one batch assigned to that admin. Never show cross-batch records or controls to a Batch Admin.

**There is no Parent Account, Parent Portal, or parent login.** Administrators share student reports with parents manually through WhatsApp using the report workflow described below.

### Academy information to use

- Public name: **The Inspire Business Academy Sadiqabad**
- Address: **Main Street, Mehrabad, near National Grammar School, Shimla Point, Plus Code 843F+42G, Sadiqabad, Punjab, Pakistan.**
- Phone / WhatsApp: **+92 309 3534289** (display format may also show **0309-3534289**)
- CEO / Lead Instructor: **Mr. Adeel Bhatti**
- Public social identity supplied by the owner: TikTok `@the.inspire.academy.sdk`; CEO TikTok `@adeel_bhatti_78`; Facebook name `The Inspire Business Academy`; Instagram reel `https://www.instagram.com/reel/DP6IeyxlHhW/`; YouTube channel name `Sadiqabad Students Digital Skills Short`.
- Do not invent an official email address. No official public email has been provided.
- Do not invent a formal mission or vision statement. Use a factual description that the academy provides practical digital-skills training for Sadiqabad students, including freelancing, digital marketing, and online-work skills; do not label this as a formally approved mission/vision statement.
- All public contact details, social links, academy profile text, banners, and public content must be editable in the Admin Panel. Only render social links when an exact destination URL has been configured.

### Course catalogue

Show these **10 main course tracks**. MS Office is one main track with three separately selectable modules:

1. Computer Basics
2. MS Office
   - Excel
   - Word
   - PowerPoint
3. Graphic Design
4. Video Editing
5. Web Development
6. Bilingual Typing & Office Automation
7. YouTube
8. Facebook
9. AI Website Development
10. Android App Development

**Category A — Courses:** The above course catalogue, including the Bilingual Typing & Office Automation course.  
**Category B — Daily Typing Practice:** A separate daily practice system, not a public course and not the same thing as the Bilingual Typing course assessment.

### Four batch schedules

All times are Pakistan time (Asia/Karachi). Saturday and Sunday are weekly off days; administrators can configure additional academy holidays.

| Batch | Group | Time |
|---|---|---|
| Batch 1 | Girls | 10:00 AM–12:00 PM |
| Batch 2 | Boys | 12:00 PM–2:00 PM |
| Batch 3 | Girls | 2:00 PM–4:00 PM |
| Batch 4 | Boys | 5:00 PM–7:00 PM |

### Daily class sequence

The two-hour class uses this sequence:

1. First 20 minutes: daily typing practice.
2. Next 25 minutes: revision. For Batch 4 (5:00–7:00 PM Boys), this block is reserved for Maghrib prayer instead of revision.
3. Next 25 minutes: Daily Test based on the previous instructional day's lecture.
4. Next 35 minutes: live lecture.
5. Final 15 minutes: Daily Diary image upload and learning summary.

The Daily Test is course/lecture based: the student studies the lecture on one instructional day and takes its related Daily Test on the **next instructional day**. It is not the 10-round typing assessment.

### Assessment and badge rules

- **Daily Test:** A separate lecture-based assessment, normally 20–40 MCQs, with a 25-minute server-controlled attempt window. It covers the previous instructional day's lecture. The question pool/order must be batch-specific or randomized. Students may see their aggregate score after submission, but not itemized answer keys until the final batch's daily test window closes at 7:00 PM PKT.
- **Typing course assessment:** The progressive 10-round assessment structure applies to **typing only**, not to the other nine course tracks. Each round is progressive; use the supplied source's 10-question-per-round pattern and mixed typing-related question/task formats where suitable. Unlock the next round only after the required prior round is completed.
- **Typing level badges:** Keep typing progression badges separate, e.g. Typing Level 1, Level 2, Level 3, and onward. The supplied specification describes a milestone every 10 completed typing lessons (Level 1 at 10 lessons, Level 2 at 20, Level 3 at 30, continuing sequentially). Show the current level and next milestone progress. Do not award a level merely for opening a lesson.
- **Overall progress badges:** Separate from typing-level badges. Overall Bronze, Silver, Gold, and Platinum mastery badges use the combined progress picture, including tests, diary, attendance, punctuality, and typing. Use these default thresholds and minimum pillar conditions from the supplied specification, with admin-configurable target settings: Bronze ≥70% overall plus ≥75% attendance, ≥70% diary, ≥70% tests, and consistent typing; Silver ≥80% overall plus ≥85% attendance, ≥80% diary, ≥80% tests, and configured WPM/accuracy targets; Gold ≥90% overall plus ≥92% attendance, ≥90% diary, ≥88% tests, and strong bilingual typing consistency; Platinum ≥96% overall plus ≥98% attendance, near-zero late minutes, ≥95% diary, ≥94% tests, and top-tier bilingual typing speed/accuracy. Do not make typing Level 1/2 badges interchangeable with Bronze/Silver/Gold badges.

### Unified composite ranking formula

Use one academy-wide composite score (0–100) consistently for leaderboard, Student of the Week/Month, and holistic progress:

- **Typing — 35%:** English typing 50% of the bilingual typing score + Urdu typing 50% of the bilingual typing score. Each language score reflects normalized WPM against the configured batch target, multiplied by accuracy and valid completion of the mandatory 12-minute session.
- **Daily Tests & Diary — 40%:** Daily Test average 30% + valid Daily Diary completion 10%.
- **Attendance & Punctuality — 25%:** Attendance consistency 15% + punctuality 10%. Attendance excludes approved leave/holidays from eligible days; unexcused absences reduce the attendance score. Punctuality is based on late minutes against the assigned batch start.

Show English and Urdu typing results separately in the student's own portal and admin profile, while using their combined 50/50 bilingual typing result in the single ranking. Do not create competing English-only and Urdu-only overall leaderboards.

---

## 2. Global Design Direction

Create a polished, modern, trustworthy digital academy experience. The style should feel educational, practical, energetic, and professional—not childish, overly corporate, or visually crowded. Use generous white space, strong typography, clear information hierarchy, accessible contrast, and restrained accent colors.

### Proposed design tokens

These are a recommended starting palette because no official brand color guide was supplied. Preserve the supplied logo's appearance; do not recolor the logo to force a match.

| Token | Hex | Usage |
|---|---|---|
| Navy | `#14233B` | Main brand color, headings, dark navigation |
| Academy Blue | `#2D63D8` | Primary actions, links, active states |
| Warm Gold | `#F2B544` | Highlights, achievement accents, important stats |
| Page Background | `#F6F8FC` | Main app background |
| Surface | `#FFFFFF` | Cards, panels, forms |
| Text | `#172033` | Main body text |
| Muted Text | `#66738A` | Secondary text, hints |
| Border | `#E3E9F2` | Dividers, card outlines, inputs |
| Success | `#18865D` | Completed, present, paid, successful |
| Warning | `#B7791F` | Pending, due, caution |
| Danger | `#C23D4B` | Errors, absent, blocked, destructive action |

### Typography

- English: **Inter** (or a visually close modern sans-serif fallback).
- Urdu: **Noto Nastaliq Urdu** or an equally legible Nastaliq typeface. Urdu text must render correctly at small mobile sizes; increase line-height and allow taller cards where needed.
- Use a consistent type scale: page title, section heading, card heading, body, caption, and metadata.
- Numbers, phone numbers, course codes, and PKR values should remain legible and consistently formatted. Use `Rs.1000/-` style for amounts, with the correct amount substituted.

### Components and visual language

- Buttons: medium rounded corners, clear primary/secondary/tertiary hierarchy, visible focus and disabled states.
- Cards: white surfaces, subtle border, soft restrained shadow, consistent 12–16 px radius.
- Forms: clear labels above fields, helpful validation text, required markers, visible error/success states.
- Icons: one consistent line-icon family; do not mix emoji with outline icons for core navigation.
- Charts: clean and readable, with legends and labels; never rely on color alone to explain a score.
- Tables: compact but readable; mobile tables should become cards or horizontal-scroll tables with clear row labels.
- Badges: use separate visual families for overall mastery tiers and typing levels.
- Dialogs/drawers: consistent confirmation, detail, and preview patterns. Destructive actions require clear warning treatment.
- Include realistic, human-readable empty states, loading skeletons, success messages, error messages, and disabled/locked states on applicable screens.

### Bilingual behavior and RTL

- English is the initial/default language across public website, Student Portal, and Admin Panel.
- Add a visible language switch: `EN` and `اردو`.
- When Urdu is selected, switch all page copy and navigation to Urdu, change text direction to RTL, mirror layout-aware navigation/chevrons, align form labels and tables correctly, and use the Nastaliq font. Do not flip logos or media unnecessarily.
- Preserve natural LTR display for phone numbers, URLs, email-like strings, plus codes, and mixed alphanumeric identifiers inside RTL pages.
- Do not use machine-looking placeholder Urdu. Provide coherent Urdu UI labels where shown; where full translation text is too long for a mockup, preserve the correct layout with plausible, readable Urdu labels.

### Responsive layout

- Desktop: wide content canvas, consistent max-width, top public navigation; student/admin layouts use persistent side navigation and a top utility bar.
- Tablet: collapse side navigation as needed without hiding essential controls.
- Mobile: compact header, drawer/bottom navigation where appropriate, large tap targets, stacked cards, sticky primary actions only where useful, and no horizontal page overflow.
- Every form, modal, chart, test question, table, and action must have a usable mobile layout—not merely a scaled-down desktop screenshot.

---

## 3. Screen Inventory

| # | Final screen name | Role | Purpose |
|---:|---|---|---|
| 1 | Public Home | Public | Introduce academy, courses, student highlights, and contact paths |
| 2 | About & Academy Location | Public | Explain academy background and show verified contact/location details |
| 3 | Courses & Programs | Public | Present all 10 tracks and MS Office modules |
| 4 | Blog & Learning Resources | Public | Browse public articles and learning resources |
| 5 | Contact & Admissions Inquiry | Public | Submit an inquiry; no self-registration |
| 6 | Student Portal Login | Public / Student | Secure sign-in for pre-created student accounts |
| 7 | Certificate Verification | Public | Verify a certificate using its unique code/QR destination |
| 8 | Public Typing Practice | Public | Free English/Urdu typing practice without login |
| 9 | Student Dashboard | Student | Personal home, class status, tasks, progress, and notices |
| 10 | Daily Class Workspace | Student | Show class sequence, current block, upcoming lecture/test/diary tasks |
| 11 | Daily Typing Practice | Student | Category B scheduled English/Urdu practice and official results |
| 12 | Daily Lecture Test | Student | Take the next-day test for the previous instructional day's lecture |
| 13 | Bilingual Typing Course & 10-Round Levels | Student | Category A typing curriculum, rounds, milestones, and typing badges |
| 14 | Learning Hub | Student | Access syllabus, sources, announcements, and lecture archive |
| 15 | Daily Diary & Progress History | Student | Upload the daily diary and review past submissions |
| 16 | Performance & Unified Leaderboard | Student | Review score breakdown, class/academy ranking, and overall badges |
| 17 | Portfolio & Achievements | Student | Manage private portfolio, approved sharing, certificates, and awards |
| 18 | Fees & Payment History | Student | Read-only fee plan, recorded payments, and balance |
| 19 | Attendance & Timetable | Student | Read-only attendance, batch schedule, holidays, and lateness |
| 20 | PWA Install & Offline State | Public / Student | Install guidance and clear offline experience |
| 21 | Admin Sign In | Admin | Secure sign-in for Super Admin and Batch Admins |
| 22 | Admin Dashboard | Admin | Academy/batch operations overview and shortcuts |
| 23 | AI Admin Assistant | Admin | Admin-only AI workspace for searching, preparing, and proposing actions |
| 24 | Student & Account Management | Admin | Create/manage student records and secure account lifecycle |
| 25 | Attendance & Batch Management | Admin | Record attendance, time in/out, lateness, batches, and holidays |
| 26 | Courses & Syllabus Manager | Admin | Configure course catalogue, student enrolments, syllabus, and lectures |
| 27 | Assessment & Test Manager | Admin | Manage lecture tests, typing rounds, question bank, and results review |
| 28 | Fees & Payment Ledger | Admin | Configure fee plans and manually record payments |
| 29 | Reports & WhatsApp Center | Admin | Generate PDFs and prepare manual WhatsApp sharing |
| 30 | Content, Certificates & Public Showcase Manager | Admin | Edit public content, announcements, certificates, portfolios, and showcases |

---

## 4. Detailed Screen Specifications

### Screen 1 — Public Home

**Purpose:** Give visitors a clear first impression and guide them toward course discovery, admissions inquiries, or student login.

**Desktop layout:**
- Header with logo, academy name, Home, About, Courses, Blog/Resources, Contact, Student Login, language switch, and a standout “Explore Courses” action.
- Hero section with a strong, factual headline about practical digital-skills training in Sadiqabad; concise supporting copy; primary CTA “Explore Courses”; secondary CTA “Contact Academy”. Use a tasteful education/technology visual area, not a fabricated campus photograph.
- Trust/details strip: Sadiqabad location, practical digital skills, bilingual learning, and student development. Do not invent enrollment counts, years of operation, awards, or placement statistics.
- Course preview cards covering the 10 course tracks; show MS Office as one track with Excel, Word, and PowerPoint submodules.
- Student of the Week and Student of the Month spotlight cards, only when approved content exists. Include a graceful empty/hidden state if no eligible honoree or consented profile is available.
- Student success/testimonial area populated only with admin-approved, genuine content; never fabricate quotes or outcomes.
- Short “How learning works” section with the daily class sequence.
- Public Typing Practice callout and Certificate Verification link.
- Contact strip with phone/WhatsApp and verified address; footer with configured social links and public navigation.

**Mobile layout:** Compact header with menu, logo, language switch, and clear Student Login shortcut. Stack hero CTAs and course cards; student spotlight cards become swipeable or vertically stacked. Keep the WhatsApp/call action accessible without covering content.

**Interactions/states:** Course cards open Screen 3 or a course detail drawer; typing CTA opens Screen 8; login opens Screen 6; verification opens Screen 7. Include skeletons for dynamic student highlights, empty spotlight state, and inquiry/contact fallback. No public student registration button.

### Screen 2 — About & Academy Location

**Purpose:** Present verified academy information without invented mission/vision claims.

**Desktop layout:** Page title and concise factual academy description; CEO/Lead Instructor block for Mr. Adeel Bhatti; sections describing practical digital-skills training, learning approach, and the course areas offered. Display academy address exactly as supplied and Plus Code `843F+42G`. Show phone/WhatsApp `+92 309 3534289`. Include a map/location panel placeholder tied to the verified address; do not fabricate coordinates or claim a live map pin if none is configured. Add social profile links only when exact URLs are set in admin content.

**Mobile layout:** Single-column story layout, prominent tap-to-call/WhatsApp contact controls, readable address block, and compact social links.

**Interactions/states:** Address copy action; phone/WhatsApp action; missing social URL hides that social icon rather than linking to a guessed destination. No invented email address. Do not present unapproved formal mission or vision statements.

### Screen 3 — Courses & Programs

**Purpose:** Help visitors understand the academy's 10 main course tracks and the MS Office module structure.

**Desktop layout:** Category/filter bar and responsive grid of 10 main course cards. Each card has course name, concise factual description area, icon/illustration, and “View Details / Ask About This Course”. The MS Office card contains three clear submodule chips/cards: Excel, Word, PowerPoint. Bilingual Typing & Office Automation is shown as a Category A course. Do not list Category B Daily Typing Practice as an additional public course.

**Mobile layout:** One-column or two-column cards depending on width; filters collapse to a sheet; MS Office modules appear as a nested list.

**Interactions/states:** Course card opens a detail drawer/section on this same screen; inquiry CTA opens Screen 5 with the selected course preselected. Include loading, no-results, and content-unavailable states. Course descriptions, duration, fees, and start dates must not be invented; show only admin-configured details.

### Screen 4 — Blog & Learning Resources

**Purpose:** Publish admin-managed public articles, educational updates, and public learning resources.

**Desktop layout:** Page header, category chips, featured article panel, searchable article grid/list, publication date, short excerpt, and “Read Article” action. Article view may open as an in-screen detail state with breadcrumb, title, author/byline only if configured, body content, related articles, and share controls.

**Mobile layout:** Featured article stacked above compact article cards; category chips horizontally scroll; article detail uses comfortable line length and large readable body text.

**Interactions/states:** Search, category filter, open article, share/copy link. Include skeletons, no articles state, missing article state, and pagination/load-more if needed. Only admin-approved public posts appear.

### Screen 5 — Contact & Admissions Inquiry

**Purpose:** Collect an admissions inquiry; this is not account registration or enrollment confirmation.

**Desktop layout:** Two-column layout: inquiry form on one side; academy phone/WhatsApp, address, Plus Code, and configured social links on the other. Form fields: full name, phone/WhatsApp number, course of interest (10 main tracks and MS Office module options), preferred batch/time (optional), and message. Add privacy/consent note and Cloudflare Turnstile/CAPTCHA visual placeholder.

**Mobile layout:** Single-column form with large input controls, country-code-friendly phone field, accessible validation, and sticky submit action only when it does not obstruct the form.

**Interactions/states:** Required field validation, invalid phone, rate-limited/CAPTCHA error, submission success confirmation, network error, and duplicate inquiry handling. Explain that an inquiry does not create a student login. No public sign-up/password fields. Do not require or display an email field because no official academy email has been provided.

### Screen 6 — Student Portal Login

**Purpose:** Secure login for student accounts created by academy administrators only.

**Desktop layout:** Branded split panel with academy identity on one side and a compact login card on the other. Fields: registered login email/username as configured, password, show/hide password, remember-me only if secure policy permits, Forgot Password, and Sign In. Language switch remains visible.

**Mobile layout:** Centered single-column login card with logo, short welcome text, and accessible controls.

**Interactions/states:** Invalid credentials, inactive account, account not yet activated, too many attempts/temporary lock, loading, and success redirect to Screen 9. Provide secure password-reset/activation guidance. No student self-registration.

### Screen 7 — Certificate Verification

**Purpose:** Let an employer, parent, or other visitor verify a certificate using its unique verification code or QR link.

**Desktop layout:** Minimal trust-focused page with academy logo/name, verification code input, Verify button, and result card. Successful response displays only minimum verification fields: validity status, student's name, credential/certificate title, and issue date. Do not reveal father's name, phone, exact batch schedule, attendance logs, fee details, or other private information.

**Mobile layout:** Single-column form, camera/QR guidance if supported by the final browser UI, and a compact verification result.

**Interactions/states:** Valid, invalid, revoked/expired if supported by the record, malformed code, rate-limit/bot-check, and service error. Use non-sequential, high-entropy verification IDs; show no private details in errors.

### Screen 8 — Public Typing Practice

**Purpose:** Offer free, no-login typing practice as a public feature. This is separate from official student Category B sessions and does not affect student rankings.

**Desktop layout:** Language selector (English / Urdu), duration selector (1, 3, or 5 minutes), short instructions, visual keyboard and finger-placement guide, typing text area, timer, live estimated WPM and accuracy, progress indicator, and results summary. Make the keyboard visual language-aware; Urdu uses the appropriate configured layout/phonetic guidance.

**Mobile layout:** Touch-friendly practice area and responsive virtual keyboard/finger guide. Keep timer and results visible without covering typed text. Explain that an external physical keyboard may be recommended for realistic speed practice, but do not block touch use.

**Interactions/states:** Ready, countdown/running, paused only if public practice policy allows, time complete, restart, language switch before start, empty prompt/error, and result view. Make clear that public-practice metrics are practice estimates, not official academy records.

### Screen 9 — Student Dashboard

**Purpose:** Give each student a clear overview of their own current learning day and progress.

**Desktop layout:** Student sidebar: Dashboard, Daily Class, Typing Practice, Daily Tests, Typing Course, Learning Hub, Daily Diary, Performance, Portfolio & Achievements, Fees, Attendance. Top bar with greeting, language switch, notifications, and profile menu. Main content: assigned batch and class time, today's date in Pakistan time, class status, next scheduled block, action cards for typing/test/diary, weekly progress summary, separate English and Urdu typing metrics, overall composite score, current overall tier badge, current typing level, recent announcement, and upcoming configured holiday.

**Mobile layout:** Compact app header and bottom navigation for key areas; stack task cards, progress summaries, and notices. Keep “Continue Today’s Class” prominent when in the assigned class window.

**Interactions/states:** Upcoming class, active class, completed day, off day, holiday, absent/leave day, and no assigned batch. Historical data remains viewable 24/7. Active Daily Test and scheduled Category B typing session show a clear locked/outside-class notice when not in the assigned server-controlled window.

### Screen 10 — Daily Class Workspace

**Purpose:** Show the daily two-hour class sequence and the student's current/upcoming tasks.

**Desktop layout:** Header with batch name and scheduled time; vertical timeline with five blocks: 20-minute Typing Practice, 25-minute Revision (or Maghrib prayer block for Batch 4), 25-minute Daily Test, 35-minute Live Lecture, and 15-minute Daily Diary. Display each block's status: upcoming, available, in progress, completed, skipped due to approved leave/absence, or locked. Clearly label the Daily Test with the previous instructional day's lecture title/date. The lecture block shows today's lecture title and teacher-provided materials only when configured.

**Mobile layout:** Vertical stepper/timeline; current block expanded automatically; actions as large buttons.

**Interactions/states:** Start Typing opens Screen 11; Start Daily Test opens Screen 12 only when valid; lecture opens configured lesson details in Screen 14; diary opens Screen 15. For Batch 4 show “Maghrib Prayer” in the revision slot. On Saturday/Sunday or admin holiday show “Academy Closed” with no missed-task backlog. Absence/approved leave pauses scheduled progression; the student resumes on the next eligible instructional day.

### Screen 11 — Daily Typing Practice (Category B)

**Purpose:** Official daily scheduled typing practice that contributes to the bilingual typing score. Do not confuse it with Screen 8 public practice or Screen 13 typing-course rounds.

**Desktop layout:** Show today's language (alternating English and Urdu; first instructional practice day is English), 20-minute slot countdown, mandatory 12-minute active typing requirement, text prompt, focus/active typing status, visual keyboard/finger guide, and live WPM/accuracy feedback. After completion show official result, active duration, language, date, and past session history. Include tabs/filters for English and Urdu history.

**Mobile layout:** Simple focused practice workspace with large typing area, visible timer, language label, and compact keyboard guide. Keep controls responsive and avoid hiding the input behind a virtual keyboard.

**Interactions/states:** Ready, in progress, completed, late-arrival locked, outside class window, network reconnect, integrity review, and history empty state. If fewer than 12 minutes remain in the 20-minute slot, show `LOCKED_LATE_ARRIVAL` / “Session locked — minimum practice time is no longer available”; do not allow a late start. Saturday/Sunday, configured holidays, and a student's Absent/Leave day do not create missed-practice backlog. Official WPM/accuracy are server-calculated; never display client-submitted numbers as authoritative. Show a clear network warning for disconnect limits and do not claim an offline attempt is accepted.

### Screen 12 — Daily Lecture Test

**Purpose:** Take the course/lecture-based Daily Test assigned for the previous instructional day's lecture. This is not the typing 10-round assessment.

**Desktop layout:** Pre-test panel with lecture title, lecture date, number of questions (20–40 MCQs), 25-minute maximum, and test rules. During test show one question or a compact paginated question list, selectable options, progress count, server-controlled countdown, and submit confirmation. After submission show aggregate score and submission status. Do not show per-question right/wrong answers or answer key until after 7:00 PM PKT when the final batch's test window closes.

**Mobile layout:** One-question-at-a-time experience with large option controls, fixed but non-obstructive timer/progress area, and clear previous/next controls.

**Interactions/states:** Test not yet available, outside assigned class window, ready, in progress, warning before deadline, submitted, auto-finalized at deadline, late/expired, invalidated/flagged for integrity, and score pending. Timer/deadline is server-authoritative: 25 minutes or batch test-window end, whichever comes first. Question sets must be batch-unique or randomized to reduce leakage. Do not expose answer keys to the client before post-batch release. An integrity-flagged attempt is excluded from leaderboard and Student of the Week/Month eligibility.

### Screen 13 — Bilingual Typing Course & 10-Round Levels (Category A)

**Purpose:** Present the Bilingual Typing & Office Automation course's structured typing curriculum, progressive rounds, and typing-level milestones. This is distinct from daily Category B practice.

**Desktop layout:** Course header and bilingual score card; English and Urdu progress shown separately and as a combined 50/50 typing score. Show a 10-round progression map with locked/current/completed states, each round's completion requirements, and a lesson/round detail panel. Display current typing level, e.g. Level 1 – Foundation, next milestone progress, earned typing badge/certificate gallery, and a history of qualifying completed typing lessons. Use a clear note that daily practice sessions and course assessment rounds are related to typing but are separate workflows.

**Mobile layout:** Vertical progression list/stepper, compact language metric cards, expandable round details, and level badge at top.

**Interactions/states:** Locked next round, available round, in progress, completed, failed/needs retry, milestone unlocked, and no course enrollment. Unlock subsequent rounds only on qualifying completion. Reflect the supplied milestone rule: every 10 completed qualifying typing lessons awards the next typing level (10, 20, 30, etc.). Do not award the overall Bronze/Silver/Gold/Platinum tiers here; those belong to Screen 16.

### Screen 14 — Learning Hub

**Purpose:** Give students 24/7 access to their learning material and academy resources.

**Desktop layout:** Tabs/sections for Syllabus Roadmap, Sources & Resources, Announcements, and Lecture Archive. Syllabus uses course/module hierarchy and progress status. Sources list downloadable/viewable resources with file type, title, description, and date. Announcements show pinned/current/archive status. Lecture archive lists previously delivered lectures and available notes/links. Include search and filters.

**Mobile layout:** Tab bar becomes scrollable/segmented; resource cards stack; document links have large tap targets.

**Interactions/states:** Open/download resource, open lecture, mark announcement as read if supported, filter by course/date, unavailable resource, empty library, and loading. Only authorized/admin-published material appears. Do not create fake video URLs or lesson content.

### Screen 15 — Daily Diary & Progress History

**Purpose:** Let students submit the end-of-class diary image and view their past daily learning records.

**Desktop layout:** Today's diary card with date, course/lecture reference, image upload area, preview, short learning summary field, and submit button. Below, searchable history by date/course with thumbnail, summary, submission status, and view action.

**Mobile layout:** Camera/gallery upload affordance, image preview, concise summary input, clear upload progress, and stacked history cards.

**Interactions/states:** Empty, selected image, uploading, submitted, upload failed/retry, invalid file type/size, and no history. Apply image limits and server-side file validation; diary images must be compressed/re-encoded and limited to 1.5 MB. Daily diary contributes to the 10% diary component of the overall composite score. Absent/Leave/off days do not accumulate missed diary submissions.

### Screen 16 — Performance & Unified Leaderboard

**Purpose:** Show personal performance clearly and a single consistent ranking.

**Desktop layout:** Personal score overview, current overall Bronze/Silver/Gold/Platinum tier, and a detailed weighted breakdown:
- Bilingual Typing 35% (English 50% + Urdu 50% within the typing pillar)
- Daily Tests 30%
- Daily Diary 10%
- Attendance 15%
- Punctuality 10%

Show individual English and Urdu WPM/accuracy/history for the student. Add batch-wise and academy-wide leaderboard tabs, date range (weekly/monthly/full course cycle), current rank, Student of the Week/Month status, and prior Hall of Fame. Public/shared leaderboard rows must show only approved display name, batch label, composite score, and badges—never phone numbers, father's name, fee details, or attendance logs.

**Mobile layout:** Stack score and badge cards; use compact charts and a readable rank list; pillar details expand accordion-style.

**Interactions/states:** No ranking data yet, insufficient eligible days, current rank, integrity flag affects eligibility, and historical period empty. Exclude weekends, configured holidays, approved leave, and pre-admission days from eligible-day denominators as specified. Use the same composite formula for all overall rankings and holistic tiers; never make separate English-only/Urdu-only overall leaderboards.

### Screen 17 — Portfolio & Achievements

**Purpose:** Let students view earned achievements and maintain a portfolio that is private by default.

**Desktop layout:** Tabs for Portfolio, Certificates, Badges, and Share Settings. Portfolio items support non-video files, images, project links, repository/live links, and externally hosted video links (e.g. YouTube/Google Drive) without uploading video files directly. Show item title, description, type, date, visibility status, and edit/remove request controls as permitted. Certificates show preview, issue date, verification code, download/share actions. Share Settings clearly show Private by default and an explicit consent toggle/request flow for public showcase eligibility.

**Mobile layout:** Stacked project cards, compact certificate gallery, clear privacy labels, and easy share controls.

**Interactions/states:** Empty portfolio, upload in progress, private, pending admin approval, approved public-share link, rejected/needs changes, and certificate unavailable. Public sharing is opt-in and requires explicit consent plus approval. Portfolio image/file limits follow the secure R2 rules; no video upload. Do not expose private portfolio contents on public pages by default.

### Screen 18 — Fees & Payment History

**Purpose:** Allow students to view their own fee plan and payments; students cannot create, edit, or delete financial records.

**Desktop layout:** Summary cards for course fee plan, installment schedule, total paid, outstanding balance, and next due date (only when configured). Ledger table with date, receipt/reference, amount in PKR (e.g. `Rs.1000/-`), payment method/reference, and status. Include receipt download/view if available.

**Mobile layout:** Fee summary cards and transaction history as readable stacked rows.

**Interactions/states:** No fee plan assigned, pending installment, paid, overdue, no transactions, receipt unavailable. Clearly read-only: no “Pay Now” online gateway unless the owner later approves one; administrators record payments manually. Never expose another student's fee information.

### Screen 19 — Attendance & Timetable

**Purpose:** Let a student review only their own attendance and assigned class schedule.

**Desktop layout:** Assigned batch card and schedule, month calendar/list with Present, Absent, Leave, and holiday states; show recorded check-in/check-out and late minutes only to the student for their own record. Show weekend and admin-configured holiday markers. Add a monthly summary.

**Mobile layout:** Compact monthly calendar with selectable day detail; batch schedule card and monthly totals.

**Interactions/states:** No attendance records yet, approved leave, absent, present, holiday, and pending update. Student view is read-only; no self-editing attendance or clock-in/out. Historical attendance is available 24/7.

### Screen 20 — PWA Install & Offline State

**Purpose:** Provide an installable-app experience and explain offline limitations honestly.

**Desktop layout:** A simple install/help page or modal with academy app icon, “Install App” action where browser support exists, brief benefits, and browser-specific instructions. Include update-available state and a clear offline status panel.

**Mobile layout:** Android install prompt guidance and iPhone “Add to Home Screen” instructions with clear step illustrations/placeholders. Provide an obvious install action when supported.

**Offline state:** Show a polished offline page with connection status, Retry button, and explanation that private portal information, admin data, tests, typing attempts, attendance, and APIs are not available offline. Do not claim that an offline test or typing submission was saved. Never cache private/authenticated/API data. Only safe public app-shell assets may be cached.

**PWA details to reflect visually:** Installable manifest, app icons, service worker, offline fallback screen, update prompt, install button, and iPhone install instructions. Do not create a second screen for a different offline workflow.

### Screen 21 — Admin Sign In

**Purpose:** Secure sign-in for Super Admin and Batch Admin users.

**Desktop layout:** Professional admin sign-in card with academy identity, login identifier, password, show/hide control, sign-in action, and reset support. A subtle notice explains that access is role-scoped.

**Mobile layout:** Centered compact card with large fields and clear error messaging.

**Interactions/states:** Invalid credentials, inactive admin, locked attempt, reset link requested, loading, and success. Do not provide public admin registration. Admin accounts are provisioned by authorized Super Admin only.

### Screen 22 — Admin Dashboard

**Purpose:** Provide an operational overview for the current role and its permitted batch scope.

**Desktop layout:** Sidebar navigation: Dashboard, AI Assistant, Students, Attendance & Batches, Courses & Syllabus, Assessments, Fees & Payments, Reports & WhatsApp, Content & Certificates. Header shows role and assigned batch scope. Super Admin sees academy-wide summaries; Batch Admin sees only the assigned batch. Widgets: students active/inactive, today's attendance summary, current classes/batches, tests awaiting review/release, diary completion, typing activity, overdue fees, upcoming holidays, announcements, and recent audit activity. Add quick actions such as Add Student, Mark Attendance, Create Daily Test, Record Payment, Generate Report.

**Mobile layout:** Role-scoped summary cards and quick-action grid; sidebar collapses into drawer/bottom action pattern.

**Interactions/states:** Loading dashboard, no students, no pending tasks, batch-specific view, access denied to out-of-scope data, and service error. Never show cross-batch student records to a Batch Admin.

### Screen 23 — AI Admin Assistant

**Purpose:** An AI workspace available only inside the Admin Panel. It supports administrative work but does not silently mutate records.

**Desktop layout:** Three-zone interface: conversation/task area, context/result panel, and a proposed-action review panel. Include suggested admin task shortcuts: search student records; prepare attendance entries; manage fee/payment entries; create/assign daily tests; generate reports; manage courses/syllabus; draft announcements; analyze performance/risk; prepare admin-only student coaching recommendations; prepare WhatsApp text/report instructions. Provide search filters and show the affected batch/student scope clearly.

**Mobile layout:** Conversation-first view with a collapsible result/preview panel and full-width approval controls.

**Interactions and mandatory safety behavior:**
- AI may search and summarize only the data the signed-in admin is allowed to access.
- For any database change, first show a structured preview with affected student(s), batch, fields, before/after values, and consequences.
- Provide explicit **Approve & Apply** and **Cancel** actions. No mutation occurs before approval.
- Deletes, deactivation, fee adjustments, attendance changes, ranking overrides, and other sensitive actions require a separate explicit confirmation step and a clear impact warning.
- Show a final result only after the server confirms it; show failure honestly.
- Keep a visible audit trail/reference for AI-proposed and admin-approved actions.
- No student-facing AI assistant. Never let AI bypass role permissions, RLS, or server-side checks.
- AI provider/API keys must never appear in the browser UI or frontend code. Use a secure server-side path via Cloudflare AI Gateway if AI services are implemented.

**States:** Empty welcome, processing, answer with sources/record context, proposed action awaiting approval, approved and applied, cancelled, permission denied, incomplete context, tool error, and confirmation-required destructive action.

### Screen 24 — Student & Account Management

**Purpose:** Let authorized admins create and manage student records and account lifecycle.

**Desktop layout:** Student directory with search, batch/course/status filters, and list/table columns for student name, assigned batch, enrolled courses, admission date, account status, and actions. Student detail drawer/page includes profile, approved contact channels, assigned batch, course enrolments, portfolio/consent status, and account history. Actions: Create Student, Edit Profile, Assign Batch, Assign Courses, Activate Account, Deactivate Account, Reactivate Account, Force Password Reset, and View Audit History. Super Admin can see all students; Batch Admin sees only their assigned batch.

**Mobile layout:** Search/filter drawer, student cards, and full-screen student detail with clear role-scoped actions.

**Account credential security requirement:** Admins can provision accounts, trigger a password reset, and deactivate/reactivate accounts. **Never show or retrieve an existing password, and never store/display plaintext passwords.** Use a time-limited, single-use activation/reset link or token delivered through a verified email/WhatsApp channel, and require the user to set/rotate their password securely. Provide no “Reveal Password” control and no plaintext-password list. This security constraint takes precedence over a request to view an already-set password.

**Interactions/states:** New student form validation, duplicate record warning, missing verified contact channel, activation pending, active, inactive, reset sent, reset expired, and confirmation for deactivation. Account changes are audited. Do not create public self-registration.

### Screen 25 — Attendance & Batch Management

**Purpose:** Let admins mark attendance and manage the four fixed batch schedules and academy holidays.

**Desktop layout:** Batch tabs for Batch 1 Girls 10:00–12:00, Batch 2 Boys 12:00–14:00, Batch 3 Girls 14:00–16:00, Batch 4 Boys 17:00–19:00. Daily roster with student name, status selector (Present / Absent / Leave), check-in, check-out, late minutes, and save controls. Provide date filter, bulk marking with confirmation, holiday calendar, leave approval/record, and attendance history. Super Admin may switch batches; Batch Admin remains scoped to assigned batch.

**Mobile layout:** Batch selector, compact attendance roster cards, large status controls, time fields, and sticky Save action.

**Interactions/states:** Draft, saving, saved, duplicate entry, invalid time, holiday, weekend, retroactive edit warning, and save failure. Attendance changes trigger a recalculation preview for punctuality, attendance score, composite rank, and award eligibility; confirm before applying. All changes are written to an immutable audit trail. Server class-window time remains authoritative and must not depend on when an admin saves attendance.

### Screen 26 — Courses & Syllabus Manager

**Purpose:** Administer the 10-track catalogue, MS Office submodules, student enrolments, syllabus roadmap, lectures, and learning resources.

**Desktop layout:** Tabs for Course Catalogue, Modules, Student Enrolments, Syllabus Roadmap, Lectures, Sources, and Announcements. Catalogue lists all 10 main tracks; MS Office expands to Excel, Word, PowerPoint. Bilingual Typing & Office Automation is Category A. Category B Daily Typing Practice is visibly a separate daily system setting—not an extra public course track. Admin can edit course descriptions, active status, modules, lecture title/date, syllabus items, resources, and student assignments. Provide preview of public-facing course card content.

**Mobile layout:** Tabs become scrollable; course list and edit forms stack into single-column layouts.

**Interactions/states:** Create/edit draft, publish/unpublish, reorder syllabus, assign to student, resource upload/link, missing course data, and unsaved changes. Public course details must not show unconfigured fee, duration, or intake dates. Media uses Cloudflare R2, never Supabase Storage; uploads pass through secure server-side validation.

### Screen 27 — Assessment & Test Manager

**Purpose:** Manage lecture-linked Daily Tests and the separate typing-only 10-round assessment.

**Desktop layout:** Tabs: Daily Lecture Tests, Question Bank, Typing 10-Round Assessment, Attempt Results, and Release/Integrity Review.
- Daily Test builder: choose course, lecture, lecture date, next instructional test date, batch assignment, 20–40 MCQs, answer options, server-stored answer key, and 25-minute time limit. Provide batch-specific test creation or randomization settings.
- Typing assessment builder: manage 10 progressive rounds for Bilingual Typing only; each round uses the 10-question/task pattern and configured typing-related formats; unlock rules and typing milestone settings are visible.
- Results: aggregate score, attempt status, integrity flags, and batch release status.

**Mobile layout:** Builder steps in a vertical wizard; question editor cards; result details as expandable rows.

**Interactions/states:** Draft, validation error, scheduled, assigned, in progress, submitted, deadline reached, flagged, aggregate score available, answer-key release pending, and answer-key released after 7:00 PM PKT final-batch closure. Never send answer keys to student clients before release. Daily tests are linked to previous instructional day's lecture, not to the typing 10-round structure. Typing round progression is not applied to other courses.

### Screen 28 — Fees & Payment Ledger

**Purpose:** Let admins configure fee plans/installments and manually record each payment.

**Desktop layout:** Summary cards for total billed, received, pending, overdue; student/batch filters; ledger table with student, installment, due date, amount, paid date, method/reference, and status. Student detail panel shows fee structure and payment history. Actions: Configure Fee Plan, Add Installment, Record Payment, Edit Entry (with audit note), and Generate Receipt. Display currency in PKR using `Rs.1000/-` style. Super Admin may see all batches; Batch Admin only assigned batch if permission allows.

**Mobile layout:** Summary cards and ledger as stacked rows; record-payment form in a full-screen sheet.

**Interactions/states:** Payment draft, required amount/date, duplicate payment warning, saved, receipt generated, overdue, no assigned fee plan, and edit confirmation. Payments are entered manually by authorized admins. No payment gateway or automated collection is included. Students can only view their own fee history on Screen 18. All financial changes require confirmation and immutable audit logging.

### Screen 29 — Reports & WhatsApp Center

**Purpose:** Give administrators prepared student/parent report workflows and manual WhatsApp sharing.

**Desktop layout:** Student/batch/date filters and six report cards:
1. Weekly Student Progress Report
2. Attendance Report
3. Typing Performance Report
4. Daily Test Results
5. Fee Statement
6. Certificates & Achievements

Report preview should show relevant selected student/date range, report sections, and PDF preview/download. Add “Prepare WhatsApp Message” and “Open WhatsApp” action. Message should be prefilled with a short respectful introduction and report context. A separate on-screen reminder must say: **Attach the downloaded PDF manually in WhatsApp, then press Send yourself.**

**Mobile layout:** Report cards stack; PDF preview/download and WhatsApp action use large controls; explain how to attach the file in WhatsApp.

**Manual WhatsApp rules:** No WhatsApp Business API, no automatic sending, and no claim that a PDF is attached automatically by a wa.me link. The button opens WhatsApp with prefilled text only; admin manually attaches the generated PDF and taps Send from their own WhatsApp account. If the parent's WhatsApp number is not recorded/verified, ask the admin to select or enter the intended recipient safely. Do not send without an administrator's manual action.

**Interactions/states:** No student selected, report generating, preview ready, PDF download, WhatsApp opened, recipient missing, generation error, and report access denied. Keep each report private to authorized admin and the selected student's own record.

### Screen 30 — Content, Certificates & Public Showcase Manager

**Purpose:** Provide one admin workspace for public-site content and approval/issuance of certificates and public student showcases.

**Desktop layout:** Tabs for Public Pages & Banners, About/Contact/Social Details, Blog & Testimonials, Announcements, Certificate Templates & Issuance, Student Portfolio Approvals, Student of the Week/Month, and Hall of Fame.
- Public content editor: homepage sections, about text, course descriptions, banners, blog posts, testimonials, contact details, social URLs, and announcements. Include preview before publish.
- Certificate manager: template preview, signatory fields, student selection, course/typing level, issue date, unique non-sequential verification ID/QR preview, issued/revoked status, and downloadable output.
- Showcase manager: review consent status and approved media; publish only if explicit student consent is recorded. Use only limited public fields: approved display name, batch label, composite score, and badges. Never expose phone, father's name, fees, detailed attendance, or private portfolio files.
- Student of the Week/Month: show system-selected candidate, criteria/score breakdown, admin review, approve/override with reason, and Hall of Fame archive. Keep the unified composite formula consistent.

**Mobile layout:** Tab strip becomes a scrollable selector; editors stack; certificate preview and approval actions remain usable on a phone.

**Interactions/states:** Draft, preview, publish confirmation, unpublish, missing required content, consent absent, approval pending, approved, rejected, certificate issued, certificate verification active, certificate revoked, and archive empty. Public admissions/content surfaces must not show fabricated reviews, outcomes, services, credentials, or email addresses. Keep all public profile fields editable by authorized admins.

---

## 5. Shared Navigation and Key User Journeys

### Public navigation

Home → About → Courses → Blog/Resources → Contact & Admissions Inquiry. Header/footer also provide Student Portal Login, Public Typing Practice, and Certificate Verification.

### Student navigation

Dashboard → Daily Class Workspace → Daily Typing Practice / Daily Lecture Test / Learning Hub / Daily Diary → Performance & Unified Leaderboard → Portfolio & Achievements → Fees → Attendance.

Students can review historical records 24/7, but active Category B typing and Daily Test sessions are available only during the assigned class windows enforced by the server. Students cannot change attendance, fee ledgers, or profile/account security settings.

### Admin navigation

Admin Sign In → Admin Dashboard → AI Admin Assistant / Student Management / Attendance & Batches / Courses & Syllabus / Assessment Manager / Fees & Payments / Reports & WhatsApp / Content & Certificates.

Super Admin has academy-wide scope. Each Batch Admin has a strict one-to-one batch assignment and cannot search, view, or mutate records outside that assigned batch. All backend permission states should be reflected in the UI; hiding controls alone is not authorization.

### Parent reporting journey (no portal)

Admin selects a student → selects one of the six report types → generates and previews PDF → prepares WhatsApp message → opens WhatsApp → manually attaches PDF → manually presses Send. There is no parent login, no Parent Portal, and no automated WhatsApp sending.

---

## 6. Security, Privacy, and Data Behavior to Reflect in the UI

- Use server-authoritative time for all official session windows, typing duration, test deadlines, and submission events. Never trust the student's device clock.
- Daily Typing Practice uses a 20-minute slot and requires at least 12 active minutes. If fewer than 12 minutes remain, lock the session. Official WPM and accuracy are calculated server-side from validated telemetry.
- Daily Test uses a server-controlled 25-minute deadline, capped by the assigned batch test window. A submission after the hard deadline plus the short 5-second network buffer is auto-finalized using the last server-synced answer state. Permit no more than two brief disconnects totaling 30 seconds; exceeding the limit or unauthorized tab-away behavior flags the attempt and removes leaderboard/award eligibility.
- Question answers remain server-side until post-batch release after the final 7:00 PM PKT batch window. Students see aggregate score first.
- Student and public screens must never expose other students' private data. Public leaderboard/showcase projection is limited to approved display name, batch label, composite score, and badges.
- Public certificate verification uses a high-entropy, non-sequential verification nonce, rate limiting, and bot protection. Show validity, student's name, credential title, and issue date only.
- Account passwords must be Argon2id or bcrypt hashed (cost at least 12); never store or display plaintext passwords. Use time-limited, single-use activation/reset tokens through a verified email/WhatsApp channel and require password rotation on first login.
- Admin actions that alter attendance, fees, account status, course/test configuration, ranking overrides, or other records require a confirmation step and immutable audit logging. Destructive/sensitive actions require explicit approval.
- Student portfolio is private by default. Public display requires explicit consent and authorized approval.
- Secure media goes to Cloudflare R2 only, never Supabase Storage. Enforce server-side MIME magic-byte checks, size limits, image re-encoding/compression, and per-student quota. Diary image maximum: 1.5 MB; portfolio image maximum: 5 MB; suggested cumulative portfolio quota: 250 MB per student. No direct video uploads; use external video links.
- Public inquiry form uses Cloudflare Turnstile/CAPTCHA, rate limits, and server-side validation.
- Do not expose service-role keys, API keys, passwords, OTPs, or private tokens in UI or frontend source.
- Never cache private student/admin/auth/API data in the PWA. Offline mode must not pretend that private submissions or active tests were saved.

---

## 7. Content, Copy, and Data Rules

- Use the academy's supplied name, CEO/Lead Instructor, address, Plus Code, and WhatsApp number exactly as stated in this document.
- Use the supplied list of 10 course tracks and the three MS Office modules. Do not add extra courses or turn daily Category B practice into an 11th public course.
- Do not invent an official email address, formal mission/vision statement, opening hours beyond the four batch schedule blocks, course prices, course durations, enrolment counts, employment guarantees, student testimonials, ratings, or success statistics.
- For sample names, marks, dates, and dashboard figures, label them as sample data or use obviously illustrative demo content; never imply the sample record is a real student.
- Show PKR as `Rs.1000/-` style. Use Pakistan local time (Asia/Karachi) for schedule display.
- Make all public-facing editable content appear as administrator-managed data, but do not build real backend functionality as part of the Stitch UI deliverable.

---

## 8. Stitch Completion Checklist

Before declaring the UI complete, verify:

1. All 30 screens are present and named exactly as the inventory.
2. Every screen has both desktop and mobile layouts.
3. Public pages, Student Portal, and Admin Panel all have English-default bilingual UI, with a genuine Nastaliq/RTL Urdu mode.
4. No Parent Portal, parent login, public student self-registration, WhatsApp API sending, or online payment gateway has been added.
5. All 10 course tracks are shown correctly; MS Office has Excel, Word, and PowerPoint modules.
6. Category A Bilingual Typing & Office Automation and Category B Daily Typing Practice are clearly separate.
7. Daily Test is tied to the previous instructional day's lecture and remains separate from the typing-only 10-round assessment.
8. Typing-level badges are separate from overall Bronze/Silver/Gold/Platinum mastery badges.
9. The unified 35/40/25 ranking formula and 50/50 English/Urdu typing split are represented consistently.
10. The four batches, weekly off days, holidays, and Batch 4 Maghrib block are represented correctly.
11. Student fee and attendance pages are read-only.
12. Admin role scoping, account deactivation, and secure password reset behavior are visible; no plaintext password reveal feature exists.
13. AI Admin Assistant is only in the Admin Panel and shows a preview/approval step before database changes.
14. Reports include all six options and clearly require manual PDF attachment and manual WhatsApp sending.
15. Public student content is consent-based and minimal; certificate verification reveals only permitted fields.
16. PWA install guidance and safe offline screen are included without caching private information.
17. Loading, empty, error, success, locked, validation, and confirmation states are included wherever applicable.
18. The completed code ZIP uses consistent components and assets and is ready for a later detailed review.

**After all five-screen batches are complete, stop. Do not produce PRD, TRD, App Flow, UI/UX Design Brief, Backend Schema, or Implementation Plan at this stage. Those six files are created only after the owner supplies the complete Stitch UI ZIP and it passes review.**
