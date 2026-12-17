# The Inspire Business Academy — UI/UX Design Brief

**Document:** 04_UI_UX_Design_Brief.md  
**Design source of truth:** The latest owner-approved Stitch ZIP supplied as `stitch_multi_screen_ui_design_project (2).zip`  
**Embedded design documentation:** `the_inspire_business_academy_design_system.md`  
**Embedded prompt copy:** `00_stitch_ui_prompts_2_aa949f.md`  
**Screen count:** 30, each with Desktop and Mobile HTML preview (60 previews total)

---

## 1. Non-negotiable UI source-of-truth instruction

**Use the actual HTML/CSS and visual patterns from the owner-approved Stitch ZIP as the UI source of truth.** The Google AI Studio implementation must port the existing screen layouts and design into React + TypeScript without inventing a new visual design. Preserve page composition, typography, colors, spacing, card geometry, buttons, sidebars, navigation, tables, badges, forms, charts, and visual hierarchy. Wire real routes, data, authentication, validation, and server behavior into the existing UI.

Do not use this brief as permission to redesign the site. Where a known UI follow-up is listed below, make only the smallest correction needed to meet the business/security requirement while retaining the existing design language.

## 2. Actual ZIP inventory

The supplied archive contains:

- One top-level project folder: `stitch_multi_screen_ui_design_project/`.
- 30 screen folders, each with one `code.html` file.
- 30 Desktop HTML previews and 30 Mobile HTML previews.
- `the_inspire_business_academy_design_system.md`.
- `00_stitch_ui_prompts_2_aa949f.md` (an embedded copy of the original Stitch prompt).
- No separate packaged React component library or standalone image-assets folder was present in the archive inventory. Each screen preview is self-contained; the design-system document describes shared visual conventions.

The screen folder naming pattern is `<two-digit-number>_<screen_slug>_<desktop|mobile>/code.html`. Use the exact inventory below for route and component mapping. Do not rely on folder paths mentioned inside the design-system prose if they do not exist in the ZIP; the actual archive structure takes precedence.

## 3. Visual design system

### 3.1 Brand palette

| Token | Hex | Use |
|---|---|---|
| Navy | `#14233B` | Main brand, headings, dark side navigation |
| Academy Blue | `#2D63D8` | Primary actions, links, active controls |
| Warm Gold | `#F2B544` | Achievement highlights and emphasis |
| Page Background | `#F6F8FC` | App/page canvas |
| Surface | `#FFFFFF` | Cards, forms, panels |
| Main Text | `#172033` | Body and heading text |
| Muted Text | `#66738A` | Secondary labels and help text |
| Border | `#E3E9F2` | Card and input outlines |
| Success | `#18865D` | Completed, present, paid |
| Warning | `#B7791F` | Pending, due, caution |
| Danger | `#C23D4B` | Invalid, absent, locked, destructive |

### 3.2 Typography

- English: Inter, with a close modern sans-serif fallback.
- Urdu: Noto Nastaliq Urdu; use generous line height and allow taller controls/cards.
- Numeric/technical identifiers: Red Hat Mono or a comparable monospace face.
- Keep phone numbers, URLs, Plus Codes, verification codes, WPM, dates, and IDs LTR even inside an Urdu RTL page.

Design-system reference sizes:

| Style | Desktop / mobile reference |
|---|---|
| Display | 44px / 30px, bold |
| Headline Large | 32px / 24px, bold |
| Headline Medium | 24px, semibold |
| Headline Small | 18px, semibold |
| Body Large | 16px, 26px line-height |
| Body Medium | 14px, 22px line-height |
| Labels | 12–14px, semibold |
| Urdu body | 16px, approximately 34px line-height |
| Urdu heading | 22px, approximately 44px line-height |

### 3.3 Spacing, shape, elevation

- Spacing scale: 4, 8, 16, 24, 32 px; section spacing around 48 px; page margin around 24 px.
- Public content max-width reference: 1200 px.
- Desktop student/admin: persistent dark navy sidebar and sticky utility top bar.
- Mobile: compact header, single-column content, drawer or bottom navigation, clear tap targets, no page-level horizontal overflow.
- Cards: white, 1px border, 12–16 px radius, 16–24 px padding.
- Buttons/inputs: 8 px radius and minimum 40–44 px touch height.
- Status pills: fully rounded (`9999px`).
- Shadows are subtle. No glassmorphism/backdrop blur or decorative gradient headings.
- Motion is restrained (roughly 150–220 ms) and respects `prefers-reduced-motion`.

### 3.4 Components and visual language

Use consistent line icons (not emoji as navigation icons), card variants, form controls, tabs, data tables, dialogs, badges, charts, empty states, loading skeletons, success/error feedback, locked states, and responsive navigation. Charts must have labels/legends and must not rely on color alone. Mobile tables become readable stacked cards or controlled horizontal-scroll views.

## 4. Screen-to-route mapping

| # | Stitch screen / ZIP directory slug | Route | React page/component |
|---:|---|---|---|
| 1 | Public Home — `01_public_home_*` | `/` | `PublicHomePage` |
| 2 | About & Academy Location — `02_about_academy_location_*` | `/about` | `AboutLocationPage` |
| 3 | Courses & Programs — `03_courses_programs_*` | `/courses` | `CoursesProgramsPage` |
| 4 | Blog & Learning Resources — `04_blog_learning_resources_*` | `/resources` | `BlogResourcesPage` |
| 5 | Contact & Admissions Inquiry — `05_contact_admissions_inquiry_*` | `/contact` | `ContactAdmissionsPage` |
| 6 | Student Portal Login — `06_student_portal_login_*` | `/student/login` | `StudentLoginPage` |
| 7 | Certificate Verification — `07_certificate_verification_*` | `/verify/:verificationCode` | `CertificateVerificationPage` |
| 8 | Public Typing Practice — `08_public_typing_practice_*` | `/typing-practice` | `PublicTypingPracticePage` |
| 9 | Student Dashboard — `09_student_dashboard_*` | `/student` | `StudentDashboardPage` |
| 10 | Daily Class Workspace — `10_daily_class_workspace_*` | `/student/class` | `DailyClassWorkspacePage` |
| 11 | Daily Typing Practice — `11_daily_typing_practice_*` | `/student/typing-practice` | `DailyTypingPracticePage` |
| 12 | Daily Lecture Test — `12_daily_lecture_test_*` | `/student/daily-test` | `DailyLectureTestPage` |
| 13 | Bilingual Typing Course & 10-Round Levels — `13_bilingual_typing_course_10_round_levels_*` | `/student/typing-course` | `BilingualTypingCoursePage` |
| 14 | Learning Hub — `14_learning_hub_*` | `/student/learning` | `LearningHubPage` |
| 15 | Daily Diary & Progress History — `15_daily_diary_progress_history_*` | `/student/diary` | `DailyDiaryPage` |
| 16 | Performance & Unified Leaderboard — `16_performance_unified_leaderboard_*` | `/student/performance` | `PerformanceLeaderboardPage` |
| 17 | Portfolio & Achievements — `17_portfolio_achievements_*` | `/student/portfolio` | `PortfolioAchievementsPage` |
| 18 | Fees & Payment History — `18_fees_payment_history_*` | `/student/fees` | `StudentFeesPage` |
| 19 | Attendance & Timetable — `19_attendance_timetable_*` | `/student/attendance` | `StudentAttendancePage` |
| 20 | PWA Install & Offline State — `20_pwa_install_offline_state_*` | `/app-install` + offline fallback | `PwaInstallOfflinePage` |
| 21 | Admin Sign In — `21_admin_sign_in_*` | `/admin/login` | `AdminLoginPage` |
| 22 | Admin Dashboard — `22_admin_dashboard_*` | `/admin` | `AdminDashboardPage` |
| 23 | AI Admin Assistant — `23_ai_admin_assistant_*` | `/admin/ai` | `AiAdminAssistantPage` |
| 24 | Student & Account Management — `24_student_account_management_*` | `/admin/students` | `StudentAccountManagementPage` |
| 25 | Attendance & Batch Management — `25_attendance_batch_management_*` | `/admin/attendance` | `AttendanceBatchManagementPage` |
| 26 | Courses & Syllabus Manager — `26_courses_syllabus_manager_*` | `/admin/courses` | `CoursesSyllabusManagerPage` |
| 27 | Assessment & Test Manager — `27_assessment_test_manager_*` | `/admin/assessments` | `AssessmentTestManagerPage` |
| 28 | Fees & Payment Ledger — `28_fees_payment_ledger_*` | `/admin/fees` | `FeesPaymentLedgerPage` |
| 29 | Reports & WhatsApp Center — `29_reports_whatsapp_center_*` | `/admin/reports` | `ReportsWhatsAppCenterPage` |
| 30 | Content, Certificates & Public Showcase Manager — `30_content_certificates_public_showcase_manager_*` | `/admin/content` | `ContentCertificatesShowcasePage` |

`*` means there are separate `_desktop` and `_mobile` folders; use responsive behavior in one logical route/page rather than duplicating route entries.

## 5. Layout and responsive rules

### Public layout

- Top navigation with logo/name, Home, About, Courses, Blog/Resources, Contact, Student Login, language switch, and primary CTA.
- Footer with verified contact details and only configured social URLs.
- Main public content uses a centered max-width around 1200 px.

### Student layout

- Desktop: navy sidebar for Dashboard, Daily Class, Typing Practice, Daily Tests, Typing Course, Learning Hub, Daily Diary, Performance, Portfolio, Fees, Attendance; sticky top utility bar.
- Mobile: compact app header and bottom navigation or drawer; action cards stack with no horizontal overflow.

### Admin layout

- Desktop: navy sidebar for Dashboard, AI Assistant, Students, Attendance & Batches, Courses & Syllabus, Assessments, Fees & Payments, Reports & WhatsApp, Content & Certificates.
- Mobile: compact header, accessible drawer/tabs, stacked data and action cards.
- Hide/show controls by role only as a presentation convenience; backend must enforce permissions independently.

### Breakpoint behavior

Use the actual responsive rules/classes from the HTML previews as the visual reference. The design-system guide calls for wide desktop content, a tablet-collapsed sidebar, and a compact ~390 px mobile composition. Do not impose a different design system. Test at a small mobile width, common smartphone width, tablet portrait/landscape, laptop, and large desktop.

## 6. Interaction and state requirements

- All visual controls must be wired to meaningful behavior; do not leave buttons decorative.
- Forms require labels, validation, pending, success, and server error states.
- Tables use responsive card transformations/scroll behavior.
- Confirmations are required for attendance changes, fee modifications/reversals, account deactivation, publishing/revoking certificates, public showcase approval, AI mutations, and other sensitive actions.
- Category B Daily Typing states must be mutually exclusive: a locked session must not simultaneously render a live active timer/WPM card as if a session is running.
- Daily Test must show the previous instructional lecture reference, a server-controlled timer, and post-submission score/release states.
- Reports must explain that WhatsApp opens with prefilled text only; the admin manually attaches the PDF and presses Send.

## 7. Localization and accessibility

- English default on every public, student, and admin route.
- Full Urdu translations for every visible string, not only headings. Translate dynamic labels, validation messages, empty/error states, buttons, table headings, selectors, toasts, and dialog content.
- Urdu uses `lang="ur"`, `dir="rtl"`, Noto Nastaliq Urdu, increased line height, and correct layout mirroring.
- Keep technical identifiers, phone numbers, URLs, Plus Codes, WPM, dates, and reference codes LTR inside RTL pages.
- Preserve focus indicators, semantic headings, explicit form labels, keyboard operation, aria labels, accessible validation and chart descriptions, and reduced-motion settings.

## 8. Media and imagery direction

The archive contains screen HTML previews and the design-system Markdown, but no separate shared image-assets directory. Use the supplied academy logo asset when it loads; otherwise retain the branded academy-name placeholder. Do not invent a campus photo, teacher portrait, testimonials, or student result photo. The later image workflow will identify real vs AI assets after the website is built and before GitHub export, using exact image IDs/filenames and owner-provided URLs.

## 9. Known follow-ups accepted by the owner for later correction

The owner explicitly instructed that the latest ZIP should be used to proceed with the six project documents and remaining minor items can be handled after deployment. Record these as implementation/post-deployment follow-ups rather than claiming they have already been fixed:

1. Complete Urdu translation coverage across every screen and dynamic state.
2. Screen 11 currently contains the late-arrival locked panel and a separate active-session sample panel in the same preview. In the functional app, render one state at a time based on server response.
3. Screen 5 Mobile should include the same Turnstile/human-verification treatment as Desktop.
4. Correct the embedded design-system documentation's references to screen/component files so they match the actual ZIP structure.
5. No independent browser screenshot/pixel comparison was completed in the planning review. Verify rendered UI on real desktop/mobile browser sizes during QA and after deployment.

Do not use these follow-ups as reasons to redesign the screens. Make targeted fixes while preserving the approved design language.

## 10. UI implementation acceptance checklist

- All 30 routes render and match the corresponding Stitch screen names.
- All 60 previews have been represented in responsive React UI behavior.
- Visual tokens, layouts, and typography are preserved.
- All visible controls work; no dead buttons.
- No unapproved course, fabricated contact detail, fake testimonial, or fake statistic.
- English/Urdu full-page translation works; RTL mirrors appropriately.
- Screen 11's locked and active states are mutually exclusive.
- Mobile inquiry includes human verification.
- Desktop and mobile layouts tested with keyboard, screen reader basics, focus states, and no horizontal overflow.
