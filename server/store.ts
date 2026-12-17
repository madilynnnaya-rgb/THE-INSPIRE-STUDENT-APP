import crypto from 'crypto';
import {
  BATCHES,
  COURSES,
  type BatchId,
  type CourseId,
  type CourseTrack,
  type MsOfficeSubmodule,
  computeCompositeScore,
  computeMasteryBadge,
  computeAttendancePct,
  computeTypingCourseLevel,
  rankStudents,
  getPktDateParts,
  getPreviousInstructionalDay,
} from '../src/domain/academy';
import type { AiProposalDraft } from './ai';

export type UserRole = 'super_admin' | 'batch_admin' | 'student';

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  phone: string;
  fullName: string;
  role: UserRole;
  batchScope: BatchId | null;
  status: 'active' | 'inactive' | 'pending_activation';
  passwordHash: string | null;
  mustChangePassword: boolean;
  activationTokenHash: string | null;
  activationExpiresAt: number | null;
}

export interface StudentRecord {
  id: string;
  rollNo: string;
  fullName: string;
  fatherName: string;
  batchId: BatchId;
  enrolledCourses: CourseId[];
  msOfficeModules: MsOfficeSubmodule[];
  status: 'active' | 'inactive';
  guardianPhone: string;
  studentPhone: string;
  admissionDate: string;
  courseDurationMonths: number | null;
  monthlyFeePkr: number;
  feesPaidPkr: number;
  feesDuePkr: number;
  feeStatus: 'Paid' | 'Pending' | 'Overdue';
  englishWpm: number;
  englishAccuracy: number;
  urduWpm: number;
  urduAccuracy: number;
  dailyTestAvgPct: number;
  diaryCompletionPct: number;
  consecutiveValidDiaryStreak: number;
  presentDays: number;
  lateDays: number;
  absentDays: number;
  approvedLeaveDays: number;
  lateMinutesTotal: number;
  completedCatARounds: number[];
  catAQualifyingLessons: number;
  portfolioConsent: boolean;
  isSampleDemo: boolean;
}

export interface AttendanceEntry {
  id: string;
  dateStr: string;
  batchId: BatchId;
  studentId: string;
  status: 'Present' | 'Late' | 'Absent' | 'Approved Leave';
  checkInPkt?: string;
  checkOutPkt?: string;
  lateMinutes: number;
  adminNote?: string;
  markedBy: string;
  updatedAt: string;
}

export interface TypingSessionRecord {
  id: string;
  studentId: string;
  dateStr: string;
  language: 'en' | 'ur';
  category: 'B_DAILY' | 'A_COURSE';
  roundNumber?: number;
  activeSeconds: number;
  wpm: number;
  accuracyPct: number;
  errorCount: number;
  disconnectCount: number;
  disconnectTotalSeconds?: number;
  qualified: boolean;
  createdAt: string;
}

export interface TypingActiveSession {
  id: string;
  studentId: string;
  dateStr: string;
  language: 'en' | 'ur';
  startedAtMs: number;
  remainingSlotSeconds: number;
}

export interface DailyTestQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface DailyTest {
  id: string;
  batchId: BatchId;
  courseId: CourseId;
  dateStr: string;
  lectureSourceDate: string;
  title: string;
  questions: DailyTestQuestion[];
}

export interface DailyTestActiveSession {
  id: string;
  testId: string;
  studentId: string;
  startedAt: string;
  hardDeadline: string;
  questionOrder: number[];
}

export interface DailyTestAttempt {
  id: string;
  testId: string;
  studentId: string;
  scorePct: number;
  correctCount: number;
  totalQuestions: number;
  answers: number[];
  startedAt?: string;
  submittedAt: string;
  tabAwayCount: number;
  disconnectCount: number;
  integrityFlags: string[];
  rankEligible: boolean;
}

export interface CatARoundTask {
  id: string;
  taskNumber: number;
  type: 'mcq' | 'short_typed' | 'typing_drill';
  prompt: string;
  options?: string[];
  expectedText?: string;
  correctIndex?: number;
}

export interface DiarySubmission {
  id: string;
  studentId: string;
  dateStr: string;
  summary: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  reviewStatus: 'Pending Review' | 'Approved' | 'Needs Revision' | 'Deleted';
  moderationNote?: string;
  createdAt: string;
}

export interface PortfolioItem {
  id: string;
  studentId: string;
  title: string;
  courseId: CourseId;
  itemType: 'document' | 'image' | 'external_link';
  externalUrl?: string;
  fileName?: string;
  sizeBytes: number;
  consentToShowcase: boolean;
  adminShowcaseStatus: 'Private' | 'Pending Approval' | 'Published';
  createdAt: string;
}

export interface FeeTransaction {
  id: string;
  receiptNo: string;
  studentId: string;
  batchId: BatchId;
  amountPkr: number;
  monthLabel: string;
  method: 'Cash' | 'Bank Transfer' | 'JazzCash / EasyPaisa';
  recordedBy: string;
  paidAt: string;
  status: 'Recorded' | 'Voided';
  voidReason?: string;
  voidedBy?: string;
  voidedAt?: string;
}

export interface FeeInstallment {
  id: string;
  studentId: string;
  batchId: BatchId;
  periodLabel: string;
  dueDate: string;
  amountDuePkr: number;
  status: 'Pending' | 'Paid' | 'Overdue' | 'Voided';
}

export interface CertificateRecord {
  id: string;
  studentId: string;
  studentName: string;
  batchId: BatchId;
  credentialTitle: string;
  issueDate: string;
  signatoryName: string;
  codeHash: string;
  codeHint: string;
  status: 'Valid' | 'Revoked';
  revocationReason?: string;
  revokedAt?: string;
}

export interface ShowcaseAward {
  id: string;
  awardType: 'student_of_week' | 'student_of_month';
  studentId: string;
  studentName: string;
  batchId: BatchId;
  compositeScore: number;
  masteryBadge: string;
  periodLabel: string;
  overrideReason?: string;
  publishedAt: string;
}

export interface TestimonialRecord {
  id: string;
  studentName: string;
  batchId: BatchId;
  courseTitle: string;
  quote: string;
  status: 'Pending' | 'Approved' | 'Published' | 'Rejected';
  createdAt: string;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  batchId: BatchId | 'ALL';
  pinned: boolean;
  createdAt: string;
}

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  titleUr: string;
  category: string;
  courseId: CourseId;
  summary: string;
  summaryUr: string;
  readTime: string;
  publishedAt: string;
}

export interface LectureResource {
  id: string;
  courseId: CourseId;
  submodule?: MsOfficeSubmodule;
  title: string;
  dateStr: string;
  summary: string;
  externalVideoUrl: string;
  notesUrl?: string;
}

export interface SyllabusItem {
  id: string;
  courseId: CourseId;
  submodule?: MsOfficeSubmodule;
  sortOrder: number;
  title: string;
  description: string;
  published: boolean;
}

export interface SourceResource {
  id: string;
  courseId: CourseId;
  submodule?: MsOfficeSubmodule;
  batchId: BatchId | 'ALL';
  title: string;
  resourceType: 'pdf' | 'document' | 'prompt_file' | 'external_link';
  fileName?: string;
  externalUrl?: string;
  sizeBytes?: number;
  description: string;
  createdAt: string;
}

export interface InquiryRecord {
  id: string;
  fullName: string;
  phone: string;
  preferredBatch: BatchId;
  courseInterest: CourseId;
  msOfficeModule?: MsOfficeSubmodule;
  message: string;
  status: 'New' | 'Contacted' | 'Converted' | 'Closed' | 'Spam';
  internalNotes?: string;
  createdAt: string;
}

export interface SiteSettings {
  heroTagline: string;
  heroHeading: string;
  heroSubheading: string;
  announcementBanner: string;
  certificateSignatory: string;
  signatoryRole: string;
}

export interface AuditLogEntry {
  id: string;
  timestampPkt: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  batchScope: BatchId | 'ALL';
  action: string;
  details: string;
  prevHash: string;
  entryHash: string;
}

export interface StoredAiProposal {
  id: string;
  createdAt: string;
  actorId: string;
  actorRole: 'super_admin' | 'batch_admin';
  actorBatchScope: BatchId | null;
  instruction: string;
  draft: AiProposalDraft;
  status: 'pending' | 'approved' | 'rejected';
}

export interface SessionData {
  token: string;
  userId: string;
  role: UserRole;
  batchScope: BatchId | null;
  expiresAt: number;
}

export type ScheduleSimMode =
  | 'live_pkt'
  | 'batch1_typing_open'
  | 'batch1_typing_late'
  | 'batch1_test_open'
  | 'batch4_maghrib'
  | 'post_7pm_keys_released';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export function getCategoryARoundTasks(roundNumber: number): CatARoundTask[] {
  const isUrdu = roundNumber > 5;
  const enDrills = [
    'asdf jkl; accurate home row posture builds lasting speed.',
    'qwert yuiop clean top row reach minimizes finger drift.',
    'zxcvb nm,./ steady bottom row transitions keep rhythm.',
    'Shift+Keys and punctuation accuracy improve office reports.',
    'The Inspire Business Academy Sadiqabad trains office professionals.',
  ];
  const urDrills = [
    'اکیڈمی کے تمام طلبہ اردو فونیٹک کی بورڈ پر مشق کرتے ہیں۔',
    'درست انگلیوں کی ترتیب سے اردو ٹائپنگ تیز اور صاف ہوتی ہے۔',
    'صادق آباد کے طلبہ دفتری اور فری لانس کام میں مہارت حاصل کرتے ہیں۔',
    'روزانہ مشق سے اردو اور انگریزی دونوں زبانوں میں روانی آتی ہے۔',
    'انسپائر بزنس اکیڈمی میں نظم و ضبط اور معیار کو ترجیح دی جاتی ہے۔',
  ];

  const tasks: CatARoundTask[] = [];
  for (let i = 1; i <= 10; i++) {
    if (i <= 5) {
      const target = isUrdu ? urDrills[(i + roundNumber) % urDrills.length] : enDrills[(i + roundNumber) % enDrills.length];
      tasks.push({
        id: `r${roundNumber}-t${i}`,
        taskNumber: i,
        type: 'typing_drill',
        prompt: isUrdu
          ? `Round ${roundNumber} Task ${i}: Type this Urdu Phonetic line accurately:`
          : `Round ${roundNumber} Task ${i}: Type this English line accurately:`,
        expectedText: target,
      });
    } else if (i <= 8) {
      tasks.push({
        id: `r${roundNumber}-t${i}`,
        taskNumber: i,
        type: 'mcq',
        prompt: isUrdu
          ? `Round ${roundNumber} Q${i}: Which key rule keeps Urdu Phonetic typing consistent?`
          : `Round ${roundNumber} Q${i}: Which habit prevents fatigue and boosts touch-typing accuracy?`,
        options: isUrdu
          ? [
              'Returning fingers to Home Row (ا س د ف / ج ک ل)',
              'Looking down at every character on keys',
              'Typing with only one index finger',
              'Disabling backspace practice completely',
            ]
          : [
              'Returning fingers to Home Row (A S D F / J K L ;)',
              'Looking at the physical keyboard on every word',
              'Using two fingers only for speed',
              'Resting wrists heavily on desk edge',
            ],
        correctIndex: 0,
      });
    } else {
      const codeSnippet = isUrdu ? 'Alt+Shift' : 'F & J';
      tasks.push({
        id: `r${roundNumber}-t${i}`,
        taskNumber: i,
        type: 'short_typed',
        prompt: isUrdu
          ? `Round ${roundNumber} Q${i}: Type the Windows shortcut to toggle Urdu/English layout (${codeSnippet}):`
          : `Round ${roundNumber} Q${i}: Type the two tactile home-row keys (${codeSnippet}):`,
        expectedText: codeSnippet,
      });
    }
  }
  return tasks;
}

const EXCEL_20_QUESTIONS: DailyTestQuestion[] = [
  { id: 'q1', prompt: 'Which symbol locks both the column and row in an MS Excel cell reference?', options: ['$A$1', '#A#1', '@A@1', '&A&1'], correctIndex: 0 },
  { id: 'q2', prompt: 'Which function adds cells matching a specific condition or criterion?', options: ['COUNT', 'SUMIF', 'MAXA', 'CONCAT'], correctIndex: 1 },
  { id: 'q3', prompt: 'Every Excel formula in an academy fee ledger must begin with which character?', options: [':', '=', '>', '!'], correctIndex: 1 },
  { id: 'q4', prompt: 'Which function key toggles absolute ($) references while editing a formula?', options: ['F2', 'F4', 'F7', 'F12'], correctIndex: 1 },
  { id: 'q5', prompt: 'What does `=AVERAGE(B2:B10)` compute?', options: ['Total sum of B2:B10', 'Arithmetic mean of numeric cells B2:B10', 'Count of empty cells', 'Maximum value in B2:B10'], correctIndex: 1 },
  { id: 'q6', prompt: 'Which reference keeps ONLY column B fixed while allowing row numbers to change?', options: ['$B2', 'B$2', '$B$2', 'B2$'], correctIndex: 0 },
  { id: 'q7', prompt: 'Which reference keeps ONLY row 2 fixed when dragging across columns?', options: ['$B2', 'B$2', 'B2', '$B$2'], correctIndex: 1 },
  { id: 'q8', prompt: 'What error appears in Excel when a formula divides a number by zero?', options: ['#NAME?', '#VALUE!', '#DIV/0!', '#REF!'], correctIndex: 2 },
  { id: 'q9', prompt: 'Which function counts only cells that contain numeric values?', options: ['COUNT', 'COUNTA', 'COUNTBLANK', 'SUM'], correctIndex: 0 },
  { id: 'q10', prompt: 'Which function counts all non-empty cells including text and numbers?', options: ['COUNT', 'COUNTA', 'COUNTIF', 'LEN'], correctIndex: 1 },
  { id: 'q11', prompt: 'Which Excel function looks up a value vertically in the leftmost column of a table?', options: ['HLOOKUP', 'VLOOKUP', 'INDEX', 'SEARCH'], correctIndex: 1 },
  { id: 'q12', prompt: 'What is the intersection of a column and a row called in MS Excel?', options: ['Range', 'Cell', 'Field', 'Header'], correctIndex: 1 },
  { id: 'q13', prompt: 'Which operator joins two text strings together inside an Excel formula?', options: ['&', '*', '%', '^'], correctIndex: 0 },
  { id: 'q14', prompt: 'Which function returns the largest numeric value from a range of cells?', options: ['MIN', 'LARGE', 'MAX', 'TOP'], correctIndex: 2 },
  { id: 'q15', prompt: 'What does `#REF!` indicate in a worksheet formula?', options: ['Invalid cell reference (deleted row/column)', 'Text formatted as currency', 'Column width too narrow', 'Missing closing quote'], correctIndex: 0 },
  { id: 'q16', prompt: 'Which keyboard shortcut saves the active Excel workbook quickly?', options: ['Ctrl + S', 'Ctrl + W', 'Ctrl + P', 'Alt + F4'], correctIndex: 0 },
  { id: 'q17', prompt: 'Which conditional function returns one value if TRUE and another if FALSE?', options: ['IF', 'WHEN', 'CASE', 'CHOOSE'], correctIndex: 0 },
  { id: 'q18', prompt: 'When `####` fills an Excel numeric cell, what is the usual cause?', options: ['Syntax error', 'Column is too narrow to display the value', 'Circular reference', 'Protected sheet'], correctIndex: 1 },
  { id: 'q19', prompt: 'Which syntax correctly sums range C2:C25 only where B2:B25 equals "Paid"?', options: ['=SUMIF(B2:B25,"Paid",C2:C25)', '=SUM(B2:B25,"Paid")', '=COUNTIF(C2:C25,"Paid")', '=IFSUM(B2:B25,C2:C25)'], correctIndex: 0 },
  { id: 'q20', prompt: 'Which Excel feature restricts a cell to accept only a pre-approved dropdown list?', options: ['Goal Seek', 'Data Validation', 'Freeze Panes', 'Conditional Formatting'], correctIndex: 1 },
];

export function createStore() {
  const users: UserAccount[] = [
    {
      id: 'usr-super-1',
      username: 'adeel.bhatti',
      email: 'superadmin@inspireacademy.local',
      phone: '+923093534289',
      fullName: 'Mr. Adeel Bhatti (Super Admin)',
      role: 'super_admin',
      batchScope: null,
      status: process.env.ADMIN_BOOT_PASSCODE ? 'active' : 'pending_activation',
      passwordHash: process.env.ADMIN_BOOT_PASSCODE
        ? hashPassword(process.env.ADMIN_BOOT_PASSCODE)
        : null,
      mustChangePassword: false,
      activationTokenHash: null,
      activationExpiresAt: null,
    },
    {
      id: 'usr-batch-1',
      username: 'batch1.admin',
      email: 'batch1@inspireacademy.local',
      phone: '+923001110001',
      fullName: 'Ms. Sana Tariq (Batch 1 Admin)',
      role: 'batch_admin',
      batchScope: 'BATCH_1',
      status: 'pending_activation',
      passwordHash: null,
      mustChangePassword: true,
      activationTokenHash: null,
      activationExpiresAt: null,
    },
    {
      id: 'usr-stu-1',
      username: 'IBA-B1-001',
      email: 'ayesha.sample@student.local',
      phone: '+923001112201',
      fullName: 'Ayesha Khan (Sample)',
      role: 'student',
      batchScope: 'BATCH_1',
      status: 'pending_activation',
      passwordHash: null,
      mustChangePassword: true,
      activationTokenHash: null,
      activationExpiresAt: null,
    },
    {
      id: 'usr-stu-2',
      username: 'IBA-B1-002',
      email: 'fatima.sample@student.local',
      phone: '+923001112202',
      fullName: 'Fatima Noor (Sample)',
      role: 'student',
      batchScope: 'BATCH_1',
      status: 'pending_activation',
      passwordHash: null,
      mustChangePassword: true,
      activationTokenHash: null,
      activationExpiresAt: null,
    },
    {
      id: 'usr-stu-3',
      username: 'IBA-B2-001',
      email: 'hamza.sample@student.local',
      phone: '+923001112203',
      fullName: 'Hamza Tariq (Sample)',
      role: 'student',
      batchScope: 'BATCH_2',
      status: 'pending_activation',
      passwordHash: null,
      mustChangePassword: true,
      activationTokenHash: null,
      activationExpiresAt: null,
    },
    {
      id: 'usr-stu-4',
      username: 'IBA-B3-001',
      email: 'hina.sample@student.local',
      phone: '+923001112204',
      fullName: 'Hina Siddiqui (Sample)',
      role: 'student',
      batchScope: 'BATCH_3',
      status: 'pending_activation',
      passwordHash: null,
      mustChangePassword: true,
      activationTokenHash: null,
      activationExpiresAt: null,
    },
    {
      id: 'usr-stu-5',
      username: 'IBA-B4-001',
      email: 'bilal.sample@student.local',
      phone: '+923001112205',
      fullName: 'Bilal Raza (Sample)',
      role: 'student',
      batchScope: 'BATCH_4',
      status: 'pending_activation',
      passwordHash: null,
      mustChangePassword: true,
      activationTokenHash: null,
      activationExpiresAt: null,
    },
  ];

  const students: StudentRecord[] = [
    {
      id: 'usr-stu-1',
      rollNo: 'IBA-B1-001',
      fullName: 'Ayesha Khan (Sample)',
      fatherName: 'Muhammad Tariq Khan',
      batchId: 'BATCH_1',
      enrolledCourses: ['ms-office', 'bilingual-typing'],
      msOfficeModules: ['Excel', 'Word', 'PowerPoint'],
      status: 'active',
      guardianPhone: '+923001112201',
      studentPhone: '+923001112201',
      admissionDate: '2026-11-01',
      courseDurationMonths: 3,
      monthlyFeePkr: 3500,
      feesPaidPkr: 3500,
      feesDuePkr: 0,
      feeStatus: 'Paid',
      englishWpm: 42,
      englishAccuracy: 96,
      urduWpm: 31,
      urduAccuracy: 94,
      dailyTestAvgPct: 92,
      diaryCompletionPct: 95,
      consecutiveValidDiaryStreak: 9,
      presentDays: 23,
      lateDays: 1,
      absentDays: 0,
      approvedLeaveDays: 1,
      lateMinutesTotal: 4,
      completedCatARounds: [1, 2],
      catAQualifyingLessons: 24,
      portfolioConsent: true,
      isSampleDemo: true,
    },
    {
      id: 'usr-stu-2',
      rollNo: 'IBA-B1-002',
      fullName: 'Fatima Noor (Sample)',
      fatherName: 'Noor Ahmed',
      batchId: 'BATCH_1',
      enrolledCourses: ['graphic-design', 'bilingual-typing'],
      msOfficeModules: [],
      status: 'active',
      guardianPhone: '+923001112202',
      studentPhone: '+923001112202',
      admissionDate: '2026-11-05',
      courseDurationMonths: 3,
      monthlyFeePkr: 3500,
      feesPaidPkr: 0,
      feesDuePkr: 3500,
      feeStatus: 'Overdue',
      englishWpm: 36,
      englishAccuracy: 92,
      urduWpm: 27,
      urduAccuracy: 91,
      dailyTestAvgPct: 84,
      diaryCompletionPct: 86,
      consecutiveValidDiaryStreak: 5,
      presentDays: 21,
      lateDays: 2,
      absentDays: 1,
      approvedLeaveDays: 0,
      lateMinutesTotal: 11,
      completedCatARounds: [1],
      catAQualifyingLessons: 14,
      portfolioConsent: false,
      isSampleDemo: true,
    },
    {
      id: 'usr-stu-3',
      rollNo: 'IBA-B2-001',
      fullName: 'Hamza Tariq (Sample)',
      fatherName: 'Tariq Mehmood',
      batchId: 'BATCH_2',
      enrolledCourses: ['ms-office', 'web-development'],
      msOfficeModules: ['Excel', 'Word'],
      status: 'active',
      guardianPhone: '+923001112203',
      studentPhone: '+923001112203',
      admissionDate: '2026-11-02',
      courseDurationMonths: 4,
      monthlyFeePkr: 4000,
      feesPaidPkr: 4000,
      feesDuePkr: 0,
      feeStatus: 'Paid',
      englishWpm: 45,
      englishAccuracy: 97,
      urduWpm: 34,
      urduAccuracy: 95,
      dailyTestAvgPct: 95,
      diaryCompletionPct: 96,
      consecutiveValidDiaryStreak: 12,
      presentDays: 24,
      lateDays: 0,
      absentDays: 0,
      approvedLeaveDays: 0,
      lateMinutesTotal: 0,
      completedCatARounds: [1, 2, 3],
      catAQualifyingLessons: 32,
      portfolioConsent: true,
      isSampleDemo: true,
    },
    {
      id: 'usr-stu-4',
      rollNo: 'IBA-B3-001',
      fullName: 'Hina Siddiqui (Sample)',
      fatherName: 'Khalid Siddiqui',
      batchId: 'BATCH_3',
      enrolledCourses: ['youtube', 'facebook', 'video-editing'],
      msOfficeModules: [],
      status: 'active',
      guardianPhone: '+923001112204',
      studentPhone: '+923001112204',
      admissionDate: '2026-11-10',
      courseDurationMonths: 3,
      monthlyFeePkr: 3500,
      feesPaidPkr: 1500,
      feesDuePkr: 2000,
      feeStatus: 'Pending',
      englishWpm: 33,
      englishAccuracy: 90,
      urduWpm: 25,
      urduAccuracy: 88,
      dailyTestAvgPct: 79,
      diaryCompletionPct: 82,
      consecutiveValidDiaryStreak: 4,
      presentDays: 20,
      lateDays: 2,
      absentDays: 2,
      approvedLeaveDays: 0,
      lateMinutesTotal: 14,
      completedCatARounds: [1],
      catAQualifyingLessons: 11,
      portfolioConsent: false,
      isSampleDemo: true,
    },
    {
      id: 'usr-stu-5',
      rollNo: 'IBA-B4-001',
      fullName: 'Bilal Raza (Sample)',
      fatherName: 'Raza Hussain',
      batchId: 'BATCH_4',
      enrolledCourses: ['ai-website-dev', 'android-app-dev'],
      msOfficeModules: [],
      status: 'active',
      guardianPhone: '+923001112205',
      studentPhone: '+923001112205',
      admissionDate: '2026-11-08',
      courseDurationMonths: 4,
      monthlyFeePkr: 4500,
      feesPaidPkr: 0,
      feesDuePkr: 4500,
      feeStatus: 'Overdue',
      englishWpm: 40,
      englishAccuracy: 94,
      urduWpm: 29,
      urduAccuracy: 92,
      dailyTestAvgPct: 88,
      diaryCompletionPct: 90,
      consecutiveValidDiaryStreak: 7,
      presentDays: 22,
      lateDays: 1,
      absentDays: 1,
      approvedLeaveDays: 0,
      lateMinutesTotal: 6,
      completedCatARounds: [1, 2],
      catAQualifyingLessons: 21,
      portfolioConsent: true,
      isSampleDemo: true,
    },
  ];

  // Mutable 10 approved courses (owner-approved catalog, no 11th course allowed)
  const courseCatalog: Array<CourseTrack & { published: boolean }> = COURSES.map((c) => ({
    ...c,
    submodules: c.submodules ? [...c.submodules] : undefined,
    syllabusTopics: [...c.syllabusTopics],
    published: true,
  }));

  const syllabusItems: SyllabusItem[] = [
    {
      id: 'syl-1',
      courseId: 'ms-office',
      submodule: 'Excel',
      sortOrder: 1,
      title: 'Cell Referencing ($A$1), SUMIF & Fee Ledger Formulas',
      description: 'Master relative vs. absolute locking, conditional sums, and automated balance sheets.',
      published: true,
    },
    {
      id: 'syl-2',
      courseId: 'ms-office',
      submodule: 'Word',
      sortOrder: 2,
      title: 'Bilingual Urdu/English Letters, Page Setup & Mail Merge',
      description: 'Format official Urdu & English letters, page headers, and bulk certificate merges.',
      published: true,
    },
    {
      id: 'syl-3',
      courseId: 'bilingual-typing',
      sortOrder: 1,
      title: 'Home Row Ergonomics & 10-Round Progressive Bilingual Typing',
      description: 'Rounds 1–5 English QWERTY mastery followed by Rounds 6–10 Urdu Phonetic.',
      published: true,
    },
    {
      id: 'syl-4',
      courseId: 'ai-website-dev',
      sortOrder: 1,
      title: 'Structured Prompt Specs & Clean Business Site Blueprints',
      description: 'Using AI prompt templates alongside semantic HTML/Tailwind verification.',
      published: true,
    },
  ];

  const sourceResources: SourceResource[] = [
    {
      id: 'src-1',
      courseId: 'ms-office',
      submodule: 'Excel',
      batchId: 'ALL',
      title: 'Excel Fee Ledger & Formula Reference Sheet (PDF)',
      resourceType: 'pdf',
      fileName: 'excel-formulas-sadiqabad.pdf',
      sizeBytes: 312000,
      description: 'Printable reference sheet covering SUMIF, VLOOKUP, IF, and $A$1 locking.',
      createdAt: '2026-12-10T08:00:00Z',
    },
    {
      id: 'src-2',
      courseId: 'ai-website-dev',
      batchId: 'ALL',
      title: 'Local Business Website Prompt Template Pack (.txt)',
      resourceType: 'prompt_file',
      fileName: 'ai-web-prompt-pack.txt',
      sizeBytes: 18400,
      description: 'Reusable structured prompt framework for Sadiqabad local business web projects.',
      createdAt: '2026-12-12T08:00:00Z',
    },
    {
      id: 'src-3',
      courseId: 'bilingual-typing',
      batchId: 'ALL',
      title: 'Urdu Phonetic Keymap Reference Guide',
      resourceType: 'document',
      fileName: 'urdu-phonetic-map.pdf',
      sizeBytes: 224000,
      description: 'Standard Windows Phonetic Urdu character layout chart for Rounds 6–10.',
      createdAt: '2026-12-13T08:00:00Z',
    },
  ];

  const holidayDates: string[] = ['2026-12-25'];

  const sampleVerifyCode = 'IBA-CERT-2026-8F4A-9B2C';
  const certificates: CertificateRecord[] = [
    {
      id: 'cert-1',
      studentId: 'usr-stu-1',
      studentName: 'Ayesha Khan (Sample)',
      batchId: 'BATCH_1',
      credentialTitle: 'Bilingual Typing & MS Office Excellence (Level 2)',
      issueDate: '2026-12-10',
      signatoryName: 'Mr. Adeel Bhatti',
      codeHash: hashToken(sampleVerifyCode),
      codeHint: '4A-9B2C',
      status: 'Valid',
    },
  ];

  const showcaseAwards: ShowcaseAward[] = [];

  // Approved testimonials start strictly EMPTY per strict factual integrity rules!
  const testimonials: TestimonialRecord[] = [];

  const announcements: AnnouncementRecord[] = [
    {
      id: 'ann-1',
      title: 'Weekly Assessment Review',
      body: 'Weekly assessment review will be prepared every Friday for manual guardian WhatsApp updates.',
      batchId: 'ALL',
      pinned: true,
      createdAt: '2026-12-14T09:00:00Z',
    },
    {
      id: 'ann-2',
      title: 'Quaid-e-Azam Day Holiday',
      body: 'Academy closed on Dec 25, 2026. Attendance calculations automatically exclude declared holidays.',
      batchId: 'ALL',
      pinned: false,
      createdAt: '2026-12-15T10:00:00Z',
    },
  ];

  const blogArticles: BlogArticle[] = [
    {
      id: 'blog-1',
      slug: 'ms-excel-cell-referencing-sadiqabad-office-skills',
      title: 'Mastering Absolute & Relative Cell Referencing in MS Excel',
      titleUr: 'ایم ایس ایکسل میں سیل ریفرنسنگ اور فارمولاز کی عملی مشق',
      category: 'MS Office · Excel',
      courseId: 'ms-office',
      summary: 'How $A$1 locking prevents formula errors in monthly fee sheets and business ledgers.',
      summaryUr: 'ماہانہ فیس شیٹس اور کاروباری حساب کتاب میں فارمولا کی غلطیوں سے بچاؤ کا عملی طریقہ۔',
      readTime: '4 min read',
      publishedAt: '2026-12-15',
    },
    {
      id: 'blog-2',
      slug: 'bilingual-urdu-english-typing-accuracy-first',
      title: 'Why Accuracy Beats Raw Speed in Bilingual Typing Tests',
      titleUr: 'انگریزی اور اردو ٹائپنگ میں رفتار سے پہلے درستگی کیوں ضروری ہے',
      category: 'Bilingual Typing',
      courseId: 'bilingual-typing',
      summary: 'Practical finger placement habits for English QWERTY and Urdu Phonetic layouts.',
      summaryUr: 'انگریزی اور اردو فونیٹک کی بورڈ پر انگلیوں کی صحیح ترتیب اور مشق کے اصول۔',
      readTime: '5 min read',
      publishedAt: '2026-12-12',
    },
    {
      id: 'blog-3',
      slug: 'getting-started-with-ai-assisted-web-builds',
      title: 'Building Clean Local Business Websites with AI & Semantic HTML',
      titleUr: 'اے آئی اور ویب ڈویلپمنٹ کے ذریعے کاروباری ویب سائٹس کی تیاری',
      category: 'AI Website Development',
      courseId: 'ai-website-dev',
      summary: 'Turning structured requirements into responsive pages without skipping fundamentals.',
      summaryUr: 'بنیادی اصولوں کو برقرار رکھتے ہوئے جدید ویب سائٹس تیار کرنے کا طریقہ کار۔',
      readTime: '6 min read',
      publishedAt: '2026-12-10',
    },
  ];

  const lectureResources: LectureResource[] = [
    {
      id: 'lec-1',
      courseId: 'ms-office',
      submodule: 'Excel',
      title: 'MS Excel Formulas & Cell Referencing (SUMIF & Absolute Locks)',
      dateStr: '2026-12-16',
      summary: 'Covers relative vs. absolute references ($B$2), SUMIF criteria ranges, and fee ledger formulas.',
      externalVideoUrl: 'https://www.instagram.com/reel/DP6IeyxlHhW/',
      notesUrl: '/resources',
    },
    {
      id: 'lec-2',
      courseId: 'bilingual-typing',
      title: 'Urdu Phonetic Key Mapping & Bilingual Switching Shortcuts',
      dateStr: '2026-12-15',
      summary: 'Alternating Alt+Shift layout habits and avoiding common Hamza/Noon Ghunna errors.',
      externalVideoUrl: 'https://www.instagram.com/reel/DP6IeyxlHhW/',
    },
    {
      id: 'lec-3',
      courseId: 'web-development',
      title: 'Responsive Flexbox & Mobile-First CSS Grids',
      dateStr: '2026-12-14',
      summary: 'Building clean cards and accessible navigation bars without horizontal overflow.',
      externalVideoUrl: 'https://www.instagram.com/reel/DP6IeyxlHhW/',
    },
  ];

  const todayPkt = getPktDateParts().dateStr;
  const prevInstDay = getPreviousInstructionalDay(todayPkt, holidayDates);

  const dailyTests: DailyTest[] = [
    {
      id: 'test-b1-today',
      batchId: 'BATCH_1',
      courseId: 'ms-office',
      dateStr: todayPkt,
      lectureSourceDate: prevInstDay,
      title: 'MS Excel Formulas & Cell Referencing — Daily Lecture Test',
      questions: EXCEL_20_QUESTIONS.map((q) => ({ ...q, options: [...q.options] })),
    },
  ];

  const dailyTestActiveSessions: DailyTestActiveSession[] = [];
  const dailyTestAttempts: DailyTestAttempt[] = [];
  const typingActiveSessions: TypingActiveSession[] = [];
  const typingSessions: TypingSessionRecord[] = [
    {
      id: 'ts-1',
      studentId: 'usr-stu-1',
      dateStr: prevInstDay,
      language: 'ur',
      category: 'B_DAILY',
      activeSeconds: 860,
      wpm: 31,
      accuracyPct: 94,
      errorCount: 6,
      disconnectCount: 0,
      disconnectTotalSeconds: 0,
      qualified: true,
      createdAt: `${prevInstDay}T05:18:00Z`,
    },
  ];

  const diarySubmissions: DiarySubmission[] = [
    {
      id: 'diary-1',
      studentId: 'usr-stu-1',
      dateStr: prevInstDay,
      summary: 'Practiced absolute references ($B$2) and completed Urdu typing passage with 94% accuracy.',
      fileName: 'excel-notes-page.png',
      mimeType: 'image/png',
      sizeBytes: 184220,
      reviewStatus: 'Approved',
      createdAt: `${prevInstDay}T06:50:00Z`,
    },
  ];

  const portfolioItems: PortfolioItem[] = [
    {
      id: 'port-1',
      studentId: 'usr-stu-1',
      title: 'Monthly Fee Ledger Formula Sheet (MS Excel)',
      courseId: 'ms-office',
      itemType: 'document',
      fileName: 'fee-ledger-template.pdf',
      sizeBytes: 245000,
      consentToShowcase: true,
      adminShowcaseStatus: 'Published',
      createdAt: '2026-12-12T08:00:00Z',
    },
  ];

  const feeTransactions: FeeTransaction[] = [
    {
      id: 'fee-1',
      receiptNo: 'IBA-RCPT-2026-1041',
      studentId: 'usr-stu-1',
      batchId: 'BATCH_1',
      amountPkr: 3500,
      monthLabel: 'December 2026',
      method: 'Cash',
      recordedBy: 'Super Admin',
      paidAt: '2026-12-05T10:15:00Z',
      status: 'Recorded',
    },
    {
      id: 'fee-2',
      receiptNo: 'IBA-RCPT-2026-1042',
      studentId: 'usr-stu-3',
      batchId: 'BATCH_2',
      amountPkr: 4000,
      monthLabel: 'December 2026',
      method: 'Bank Transfer',
      recordedBy: 'Super Admin',
      paidAt: '2026-12-06T12:20:00Z',
      status: 'Recorded',
    },
  ];

  const feeInstallments: FeeInstallment[] = [
    {
      id: 'inst-1',
      studentId: 'usr-stu-2',
      batchId: 'BATCH_1',
      periodLabel: 'December 2026 Installment',
      dueDate: '2026-12-15',
      amountDuePkr: 3500,
      status: 'Overdue',
    },
    {
      id: 'inst-2',
      studentId: 'usr-stu-4',
      batchId: 'BATCH_3',
      periodLabel: 'December 2026 Balance',
      dueDate: '2026-12-20',
      amountDuePkr: 2000,
      status: 'Pending',
    },
  ];

  const siteSettings: SiteSettings = {
    heroTagline: 'Sadiqabad, Punjab, Pakistan',
    heroHeading: 'Practical Digital-Skills Training for Sadiqabad Students',
    heroSubheading:
      'Structured classroom training in freelancing, digital marketing, office automation, web and app development, and bilingual English & Urdu typing—guided daily by Mr. Adeel Bhatti.',
    announcementBanner: 'Admissions Open for Mon–Fri Batches (4 Fixed Timings in PKT)',
    certificateSignatory: 'Mr. Adeel Bhatti',
    signatoryRole: 'CEO / Lead Instructor, The Inspire Business Academy Sadiqabad',
  };

  const attendanceEntries: AttendanceEntry[] = [];
  const inquiries: InquiryRecord[] = [];
  const aiProposals: StoredAiProposal[] = [];
  const sessions = new Map<string, SessionData>();

  const auditLogs: AuditLogEntry[] = [];
  function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestampPkt' | 'prevHash' | 'entryHash'>) {
    const prevHash = auditLogs.length > 0 ? auditLogs[0].entryHash : 'GENESIS_000000';
    const pkt = getPktDateParts();
    const timestampPkt = `${pkt.formattedDate} · ${pkt.formattedTime}`;
    const rawPayload = JSON.stringify({ ...entry, timestampPkt, prevHash });
    const entryHash = crypto.createHash('sha256').update(rawPayload).digest('hex').slice(0, 16);
    auditLogs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      timestampPkt,
      prevHash,
      entryHash,
      ...entry,
    });
  }

  appendAuditLog({
    actorId: 'usr-super-1',
    actorName: 'System Ledger',
    actorRole: 'super_admin',
    batchScope: 'ALL',
    action: 'ACADEMIC_LEDGER_INIT',
    details: 'Initialized 4 Sadiqabad batches and 10 Category A tracks.',
  });

  let scheduleMode: ScheduleSimMode = 'live_pkt';

  function getEffectiveNow(): Date {
    const real = new Date();
    switch (scheduleMode) {
      case 'batch1_typing_open':
        return new Date('2026-12-17T05:03:00.000Z'); // 10:03 AM PKT (17m left >= 12m)
      case 'batch1_typing_late':
        return new Date('2026-12-17T05:11:00.000Z'); // 10:11 AM PKT (9m left < 12m -> LOCKED_LATE_ARRIVAL)
      case 'batch1_test_open':
        return new Date('2026-12-17T05:50:00.000Z'); // 10:50 AM PKT (Daily Test open)
      case 'batch4_maghrib':
        return new Date('2026-12-17T12:25:00.000Z'); // 5:25 PM PKT (Batch 4 Maghrib Prayer)
      case 'post_7pm_keys_released':
        return new Date('2026-12-17T14:15:00.000Z'); // 7:15 PM PKT (Keys released)
      case 'live_pkt':
      default:
        return real;
    }
  }

  function buildStudentWithComposite(st: StudentRecord) {
    const attPct = computeAttendancePct({
      presentCount: st.presentDays,
      lateCount: st.lateDays,
      absentCount: st.absentDays,
    });
    const punctualityPct = Math.max(0, Math.round(100 - st.lateMinutesTotal * 1.5));
    const englishPct = Math.min(100, Math.round((st.englishWpm / 45) * 40 + st.englishAccuracy * 0.6));
    const urduPct = Math.min(100, Math.round((st.urduWpm / 35) * 40 + st.urduAccuracy * 0.6));
    const breakdown = computeCompositeScore({
      englishTypingPct: englishPct,
      urduTypingPct: urduPct,
      dailyTestsPct: st.dailyTestAvgPct,
      diaryPct: st.diaryCompletionPct,
      attendancePct: attPct,
      punctualityPct,
    });
    const combinedTypingAccuracyPct = Number(((st.englishAccuracy + st.urduAccuracy) / 2).toFixed(1));
    const badge = computeMasteryBadge({
      compositeScore: breakdown.total,
      attendancePct: attPct,
      diaryPct: st.diaryCompletionPct,
      testsPct: st.dailyTestAvgPct,
      lateMinutes: st.lateMinutesTotal,
    });
    return {
      ...st,
      attendancePct: attPct,
      punctualityPct,
      compositeScore: breakdown.total,
      breakdown,
      compositeBreakdown: breakdown,
      combinedTypingAccuracyPct,
      masteryBadge: badge,
      typingCourseLevel: computeTypingCourseLevel(st.catAQualifyingLessons),
    };
  }

  function getUnifiedLeaderboard(filterBatchId?: BatchId) {
    const enriched = students
      .filter((s) => !filterBatchId || s.batchId === filterBatchId)
      .map((s) => {
        const w = buildStudentWithComposite(s);
        return {
          ...w,
          studentId: s.id,
          lateMinutes: s.lateMinutesTotal,
        };
      });
    return rankStudents(enriched).map((item, idx) => ({
      rank: idx + 1,
      ...item,
    }));
  }

  function createSingleUseActivationToken(userId: string): string {
    const user = users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found');
    const rawToken = crypto.randomBytes(24).toString('hex');
    user.activationTokenHash = hashToken(rawToken);
    user.activationExpiresAt = Date.now() + 24 * 60 * 60 * 1000;
    user.mustChangePassword = true;
    return rawToken;
  }

  return {
    users,
    students,
    courseCatalog,
    syllabusItems,
    sourceResources,
    holidayDates,
    certificates,
    showcaseAwards,
    sampleVerifyCode,
    testimonials,
    announcements,
    blogArticles,
    lectureResources,
    dailyTests,
    dailyTestActiveSessions,
    dailyTestAttempts,
    typingActiveSessions,
    typingSessions,
    diarySubmissions,
    portfolioItems,
    feeTransactions,
    feeInstallments,
    siteSettings,
    attendanceEntries,
    inquiries,
    aiProposals,
    sessions,
    auditLogs,
    batches: BATCHES,
    courses: COURSES,
    get scheduleMode() {
      return scheduleMode;
    },
    setScheduleMode(mode: ScheduleSimMode) {
      scheduleMode = mode;
    },
    getEffectiveNow,
    appendAuditLog,
    buildStudentWithComposite,
    getUnifiedLeaderboard,
    createSingleUseActivationToken,
  };
}

export type AcademyStore = ReturnType<typeof createStore>;
