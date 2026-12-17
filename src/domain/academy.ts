export type BatchId = 'BATCH_1' | 'BATCH_2' | 'BATCH_3' | 'BATCH_4';
export type CourseId =
  | 'computer-basics'
  | 'ms-office'
  | 'graphic-design'
  | 'video-editing'
  | 'web-development'
  | 'bilingual-typing'
  | 'youtube'
  | 'facebook'
  | 'ai-website-dev'
  | 'android-app-dev';

export type MsOfficeSubmodule = 'Excel' | 'Word' | 'PowerPoint';
export type MasteryBadge = 'Platinum' | 'Gold' | 'Silver' | 'Bronze' | 'None';

export const ACADEMY_FACTS = {
  name: 'The Inspire Business Academy Sadiqabad',
  shortName: 'The Inspire Business Academy',
  city: 'Sadiqabad',
  ceo: 'Mr. Adeel Bhatti',
  address:
    'Main Street, Mehrabad, near National Grammar School, Shimla Point, Plus Code 843F+42G, Sadiqabad, Punjab, Pakistan.',
  plusCode: '843F+42G',
  phoneDisplay: '+92 309 3534289',
  phoneAlt: '0309-3534289',
  phoneWa: '923093534289',
  logoUrl:
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSNE-LfN_YJwOkrD-lVOl6HVybDOFQM8A7QvhvKoqlC1tRF8NPROeEyYdQ&s=10',
  instagramReelUrl: 'https://www.instagram.com/reel/DP6IeyxlHhW/',
  socialHandles: {
    tiktokAcademy: '@the.inspire.academy.sdk',
    tiktokCeo: '@adeel_bhatti_78',
    facebookName: 'The Inspire Business Academy',
    youtubeChannel: 'Sadiqabad Students Digital Skills Short',
  },
} as const;

export interface BatchConfig {
  id: BatchId;
  code: string;
  label: string;
  gender: 'Girls' | 'Boys';
  startMin: number; // PKT minutes from 00:00
  endMin: number;
  timeRangeLabel: string;
  block2Type: 'REVISION' | 'MAGHRIB';
  block2Label: string;
}

export const BATCHES: BatchConfig[] = [
  {
    id: 'BATCH_1',
    code: 'B1',
    label: 'Batch 1 — Girls',
    gender: 'Girls',
    startMin: 10 * 60,
    endMin: 12 * 60,
    timeRangeLabel: '10:00 AM–12:00 PM',
    block2Type: 'REVISION',
    block2Label: '2. Revision',
  },
  {
    id: 'BATCH_2',
    code: 'B2',
    label: 'Batch 2 — Boys',
    gender: 'Boys',
    startMin: 12 * 60,
    endMin: 14 * 60,
    timeRangeLabel: '12:00 PM–2:00 PM',
    block2Type: 'REVISION',
    block2Label: '2. Revision',
  },
  {
    id: 'BATCH_3',
    code: 'B3',
    label: 'Batch 3 — Girls',
    gender: 'Girls',
    startMin: 14 * 60,
    endMin: 16 * 60,
    timeRangeLabel: '2:00 PM–4:00 PM',
    block2Type: 'REVISION',
    block2Label: '2. Revision',
  },
  {
    id: 'BATCH_4',
    code: 'B4',
    label: 'Batch 4 — Boys',
    gender: 'Boys',
    startMin: 17 * 60,
    endMin: 19 * 60,
    timeRangeLabel: '5:00 PM–7:00 PM',
    block2Type: 'MAGHRIB',
    block2Label: '2. Maghrib Prayer',
  },
];

export interface CourseTrack {
  number: number;
  id: CourseId;
  title: string;
  icon: string;
  shortDesc: string;
  overview: string;
  submodules?: MsOfficeSubmodule[];
  syllabusTopics: string[];
}

export const COURSES: CourseTrack[] = [
  {
    number: 1,
    id: 'computer-basics',
    title: 'Computer Basics',
    icon: 'computer',
    shortDesc: 'Essential computer operation & file literacy.',
    overview:
      'Foundational hardware literacy, Windows desktop workflow, safe file management, shortcuts, and practical internet skills for beginners.',
    syllabusTopics: [
      'Hardware, OS & Desktop Navigation',
      'Folder Hierarchy & Safe File Organization',
      'Keyboard Shortcuts & System Utilities',
      'Safe Browsing & Email/Cloud Basics',
    ],
  },
  {
    number: 2,
    id: 'ms-office',
    title: 'MS Office',
    icon: 'work',
    shortDesc: 'Structured workplace productivity across Excel, Word, and PowerPoint.',
    overview:
      'One comprehensive track with three separately selectable modules: Excel, Word, and PowerPoint for real office, freelance, and reporting work.',
    submodules: ['Excel', 'Word', 'PowerPoint'],
    syllabusTopics: [
      'MS Excel: Formulas, Cell Referencing, SUMIF/VLOOKUP & Charts',
      'MS Word: Document Formatting, Urdu/English Layouts & Mail Merge',
      'MS PowerPoint: Slide Design, Visual Storytelling & Presentations',
    ],
  },
  {
    number: 3,
    id: 'graphic-design',
    title: 'Graphic Design',
    icon: 'palette',
    shortDesc: 'Visual branding, social media & print design.',
    overview:
      'Typography, color balance, social media posters, brand identity kits, and client-ready export specifications.',
    syllabusTopics: [
      'Composition, Contrast & Typography Hierarchy',
      'Logo & Brand Identity Systems',
      'Social Media Campaign Graphics',
      'Print-Ready Flyers & Packaging Layouts',
    ],
  },
  {
    number: 4,
    id: 'video-editing',
    title: 'Video Editing',
    icon: 'movie_edit',
    shortDesc: 'Storytelling, cuts, audio & short-form reels.',
    overview:
      'Timeline assembly, clean audio pacing, Urdu/English captions, color correction, and short-form vertical reels.',
    syllabusTopics: [
      'Timeline Workflow & Pacing Cuts',
      'Audio Cleanup, Voiceover & Music Ducking',
      'Bilingual Captions & Lower Thirds',
      'Short-Form Vertical Reels & Export Settings',
    ],
  },
  {
    number: 5,
    id: 'web-development',
    title: 'Web Development',
    icon: 'code',
    shortDesc: 'Responsive websites & front-end skills.',
    overview:
      'Semantic HTML5, responsive CSS/Tailwind layouts, interactive JavaScript, and deploying clean multi-page business websites.',
    syllabusTopics: [
      'Semantic HTML5 & Accessibility Foundations',
      'Responsive Flexbox & Grid Layouts',
      'Interactive DOM & Client State with JavaScript',
      'Deployment & Portfolio Project Review',
    ],
  },
  {
    number: 6,
    id: 'bilingual-typing',
    title: 'Bilingual Typing & Office Automation',
    icon: 'keyboard',
    shortDesc: '10-round English & Urdu typing mastery.',
    overview:
      'Category A progressive 10-round bilingual English & Urdu phonetic typing paired with practical Urdu/English office documentation.',
    syllabusTopics: [
      'Home Row & Touch-Typing Ergonomics',
      'Rounds 1–5: Accuracy & Speed Building',
      'Rounds 6–10: Urdu Phonetic Keyboard & Bilingual Flow',
      'Office Automation & Timed Certification Drills',
    ],
  },
  {
    number: 7,
    id: 'youtube',
    title: 'YouTube',
    icon: 'smart_display',
    shortDesc: 'Channel setup, content & growth basics.',
    overview:
      'Channel architecture, topic research, thumbnail clarity, YouTube Studio analytics, and consistent publishing workflows.',
    syllabusTopics: [
      'Channel Branding & Niche Positioning',
      'Hook, Script Structure & Retention Basics',
      'Thumbnail Packaging & Title Clarity',
      'YouTube Studio Analytics & Publishing Checklists',
    ],
  },
  {
    number: 8,
    id: 'facebook',
    title: 'Facebook',
    icon: 'campaign',
    shortDesc: 'Page management & digital marketing.',
    overview:
      'Professional Page setup, content calendars, Reels distribution, Meta Business Suite basics, and ethical local campaign planning.',
    syllabusTopics: [
      'Business Page Setup & Verification Basics',
      'Content Pillars & Local Community Engagement',
      'Meta Business Suite Scheduling',
      'Audience Targeting & Campaign Metrics',
    ],
  },
  {
    number: 9,
    id: 'ai-website-dev',
    title: 'AI Website Development',
    icon: 'auto_awesome',
    shortDesc: 'Modern AI-assisted site building workflows.',
    overview:
      'Structured prompting, component review, responsive verification, and practical deployment for local businesses and clients.',
    syllabusTopics: [
      'Structured Requirement & Design Brief Writing',
      'Iterative UI & Component Generation',
      'Code Quality, Responsiveness & Form Wiring',
      'Client Handoff & Hosting Workflows',
    ],
  },
  {
    number: 10,
    id: 'android-app-dev',
    title: 'Android App Development',
    icon: 'android',
    shortDesc: 'Practical mobile application creation.',
    overview:
      'Mobile UI patterns, state management, local storage, API integration, and building functional Android applications.',
    syllabusTopics: [
      'Mobile Screen Layouts & Navigation Patterns',
      'Interactive Forms & Local Data Persistence',
      'API Integration & Error Handling',
      'APK Testing & Release Preparation',
    ],
  },
];

export type ClassBlockType =
  | 'TYPING'
  | 'REVISION'
  | 'MAGHRIB'
  | 'DAILY_TEST'
  | 'LIVE_LECTURE'
  | 'DIARY'
  | 'BEFORE_BATCH'
  | 'AFTER_BATCH'
  | 'WEEKEND_OR_HOLIDAY';

export interface PktDateParts {
  dateStr: string;
  weekday: number; // 0 Sun .. 6 Sat
  minutesOfDay: number;
  secondsIntoMinute: number;
  formattedTime: string;
  formattedDate: string;
}

export function getPktDateParts(now: Date = new Date()): PktDateParts {
  // Asia/Karachi is UTC+5 year-round with no DST
  const pktMs = now.getTime() + 5 * 60 * 60 * 1000;
  const d = new Date(pktMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hours = d.getUTCHours();
  const minutes = d.getUTCMinutes();
  const seconds = d.getUTCSeconds();
  const weekday = d.getUTCDay();

  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const formattedTime = `${h12}:${String(minutes).padStart(2, '0')} ${ampm} PKT`;
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const formattedDate = `${days[weekday]}, ${months[d.getUTCMonth()]} ${d.getUTCDate()}`;

  return {
    dateStr: `${year}-${month}-${day}`,
    weekday,
    minutesOfDay: hours * 60 + minutes,
    secondsIntoMinute: seconds,
    formattedTime,
    formattedDate,
  };
}

export function isInstructionalDay(dateStr: string, holidayDates: string[] = []): boolean {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const weekday = dt.getUTCDay();
  if (weekday === 0 || weekday === 6) return false;
  return !holidayDates.includes(dateStr);
}

export function getPreviousInstructionalDay(dateStr: string, holidayDates: string[] = []): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const cursor = new Date(Date.UTC(y, m - 1, d));
  for (let i = 1; i <= 14; i++) {
    const prev = new Date(cursor.getTime() - i * 86400000);
    const py = prev.getUTCFullYear();
    const pm = String(prev.getUTCMonth() + 1).padStart(2, '0');
    const pd = String(prev.getUTCDate()).padStart(2, '0');
    const candidate = `${py}-${pm}-${pd}`;
    if (isInstructionalDay(candidate, holidayDates)) {
      return candidate;
    }
  }
  return dateStr;
}

export function getBatchConfig(batchId: BatchId): BatchConfig {
  const found = BATCHES.find((b) => b.id === batchId);
  if (!found) throw new Error(`Unknown batchId: ${batchId}`);
  return found;
}

export interface ClassBlockInfo {
  index: number;
  type: Exclude<ClassBlockType, 'BEFORE_BATCH' | 'AFTER_BATCH' | 'WEEKEND_OR_HOLIDAY'>;
  title: string;
  durationMin: number;
  startMin: number;
  endMin: number;
}

export function getBatchBlocks(batchId: BatchId): ClassBlockInfo[] {
  const b = getBatchConfig(batchId);
  const s = b.startMin;
  return [
    { index: 1, type: 'TYPING', title: '1. Daily Typing Practice', durationMin: 20, startMin: s, endMin: s + 20 },
    { index: 2, type: b.block2Type, title: b.block2Label, durationMin: 25, startMin: s + 20, endMin: s + 45 },
    { index: 3, type: 'DAILY_TEST', title: '3. Daily Lecture Test', durationMin: 25, startMin: s + 45, endMin: s + 70 },
    { index: 4, type: 'LIVE_LECTURE', title: '4. Live Lecture', durationMin: 35, startMin: s + 70, endMin: s + 105 },
    { index: 5, type: 'DIARY', title: '5. Daily Diary', durationMin: 15, startMin: s + 105, endMin: s + 120 },
  ];
}

export interface BatchClassState {
  batch: BatchConfig;
  currentBlock: ClassBlockType;
  activeBlockInfo: ClassBlockInfo | null;
  remainingSecondsInBlock: number;
  blocks: ClassBlockInfo[];
  isBatchActive: boolean;
}

export function getBatchClassState(
  batchId: BatchId,
  now: Date = new Date(),
  holidayDates: string[] = []
): BatchClassState {
  const batch = getBatchConfig(batchId);
  const blocks = getBatchBlocks(batchId);
  const pkt = getPktDateParts(now);

  if (!isInstructionalDay(pkt.dateStr, holidayDates)) {
    return {
      batch,
      currentBlock: 'WEEKEND_OR_HOLIDAY',
      activeBlockInfo: null,
      remainingSecondsInBlock: 0,
      blocks,
      isBatchActive: false,
    };
  }

  const totalSeconds = pkt.minutesOfDay * 60 + pkt.secondsIntoMinute;
  const startSec = batch.startMin * 60;
  const endSec = batch.endMin * 60;

  if (totalSeconds < startSec) {
    return {
      batch,
      currentBlock: 'BEFORE_BATCH',
      activeBlockInfo: null,
      remainingSecondsInBlock: 0,
      blocks,
      isBatchActive: false,
    };
  }
  if (totalSeconds >= endSec) {
    return {
      batch,
      currentBlock: 'AFTER_BATCH',
      activeBlockInfo: null,
      remainingSecondsInBlock: 0,
      blocks,
      isBatchActive: false,
    };
  }

  const active = blocks.find((blk) => totalSeconds >= blk.startMin * 60 && totalSeconds < blk.endMin * 60) || blocks[0];
  return {
    batch,
    currentBlock: active.type,
    activeBlockInfo: active,
    remainingSecondsInBlock: Math.max(0, active.endMin * 60 - totalSeconds),
    blocks,
    isBatchActive: true,
  };
}

export type DailyTypingEligibilityStatus =
  | 'ACTIVE_ELIGIBLE'
  | 'LOCKED_LATE_ARRIVAL'
  | 'LOCKED_NOT_OPEN'
  | 'LOCKED_WINDOW_CLOSED'
  | 'LOCKED_HOLIDAY'
  | 'COMPLETED_TODAY';

export interface DailyTypingEligibility {
  status: DailyTypingEligibilityStatus;
  language: 'en' | 'ur';
  remainingSlotSeconds: number;
  requiredActiveSeconds: number;
  canStartActiveSession: boolean;
  reason: string;
}

export function getNextCategoryBLanguage(qualifyingCompletedCount: number): 'en' | 'ur' {
  // First eligible day (0 prior qualifying) -> English; alternates EN -> UR -> EN -> UR
  return qualifyingCompletedCount % 2 === 0 ? 'en' : 'ur';
}

export function evaluateDailyTypingEligibility(params: {
  batchId: BatchId;
  now?: Date;
  holidayDates?: string[];
  qualifyingCompletedCount: number;
  completedToday: boolean;
}): DailyTypingEligibility {
  const now = params.now ?? new Date();
  const holidayDates = params.holidayDates ?? [];
  const language = getNextCategoryBLanguage(params.qualifyingCompletedCount);
  const requiredActiveSeconds = 720; // 12 minutes minimum active engagement

  if (params.completedToday) {
    return {
      status: 'COMPLETED_TODAY',
      language,
      remainingSlotSeconds: 0,
      requiredActiveSeconds,
      canStartActiveSession: false,
      reason: 'Category B Daily Typing session already completed for today.',
    };
  }

  const pkt = getPktDateParts(now);
  if (!isInstructionalDay(pkt.dateStr, holidayDates)) {
    return {
      status: 'LOCKED_HOLIDAY',
      language,
      remainingSlotSeconds: 0,
      requiredActiveSeconds,
      canStartActiveSession: false,
      reason: 'Academy closed today (Saturday/Sunday or declared holiday).',
    };
  }

  const batch = getBatchConfig(params.batchId);
  const nowSec = pkt.minutesOfDay * 60 + pkt.secondsIntoMinute;
  const slotStartSec = batch.startMin * 60;
  const slotEndSec = (batch.startMin + 20) * 60;

  if (nowSec < slotStartSec) {
    return {
      status: 'LOCKED_NOT_OPEN',
      language,
      remainingSlotSeconds: 0,
      requiredActiveSeconds,
      canStartActiveSession: false,
      reason: `Typing slot opens at ${batch.timeRangeLabel.split('–')[0]} PKT.`,
    };
  }

  if (nowSec >= slotEndSec) {
    return {
      status: 'LOCKED_WINDOW_CLOSED',
      language,
      remainingSlotSeconds: 0,
      requiredActiveSeconds,
      canStartActiveSession: false,
      reason: 'Today’s 20-minute Category B typing slot has ended.',
    };
  }

  const remainingSlotSeconds = slotEndSec - nowSec;
  if (remainingSlotSeconds < requiredActiveSeconds) {
    return {
      status: 'LOCKED_LATE_ARRIVAL',
      language,
      remainingSlotSeconds,
      requiredActiveSeconds,
      canStartActiveSession: false,
      reason:
        'Less than 12 minutes (720s) remain in the 20-minute typing slot. Session locked due to late arrival.',
    };
  }

  return {
    status: 'ACTIVE_ELIGIBLE',
    language,
    remainingSlotSeconds,
    requiredActiveSeconds,
    canStartActiveSession: true,
    reason: 'Typing window open. Complete at least 12 active minutes.',
  };
}

export function computeTypingMetrics(params: {
  targetText: string;
  typedText: string;
  elapsedSeconds: number;
}): { wpm: number; accuracyPct: number; errorCount: number; correctChars: number } {
  const target = params.targetText;
  const typed = params.typedText;
  let correctChars = 0;
  let errorCount = 0;
  for (let i = 0; i < typed.length; i++) {
    if (i < target.length && typed[i] === target[i]) {
      correctChars++;
    } else {
      errorCount++;
    }
  }
  const minutes = Math.max(params.elapsedSeconds, 1) / 60;
  const wpm = Math.max(0, Math.round(correctChars / 5 / minutes));
  const accuracyPct = typed.length === 0 ? 100 : Math.max(0, Math.round((correctChars / typed.length) * 100));
  return { wpm, accuracyPct, errorCount, correctChars };
}

export function canRevealTestAnswerKeys(testDateStr: string, now: Date = new Date()): boolean {
  const pkt = getPktDateParts(now);
  if (pkt.dateStr > testDateStr) return true;
  if (pkt.dateStr < testDateStr) return false;
  // Release after 7:00 PM PKT (19:00 = 1140 min) when final batch (Batch 4) closes
  return pkt.minutesOfDay >= 19 * 60;
}

export function computeTestAttemptDeadline(
  batchId: BatchId,
  startNow: Date
): { allowedSeconds: number; windowEndMin: number } {
  const batch = getBatchConfig(batchId);
  const pkt = getPktDateParts(startNow);
  const testStartMin = batch.startMin + 45;
  const testEndMin = batch.startMin + 70;
  const nowSec = pkt.minutesOfDay * 60 + pkt.secondsIntoMinute;
  const windowEndSec = testEndMin * 60;
  const maxDurationSec = 25 * 60;
  if (nowSec < testStartMin * 60 || nowSec >= windowEndSec) {
    return { allowedSeconds: 0, windowEndMin: testEndMin };
  }
  return {
    allowedSeconds: Math.min(maxDurationSec, windowEndSec - nowSec),
    windowEndMin: testEndMin,
  };
}

export function computeTypingCourseLevel(qualifyingCompletedLessons: number): number {
  if (qualifyingCompletedLessons <= 0) return 0;
  return Math.floor(qualifyingCompletedLessons / 10);
}

export function canUnlockRound(roundNumber: number, completedRounds: number[]): boolean {
  if (roundNumber <= 1) return true;
  return completedRounds.includes(roundNumber - 1);
}

export interface CompositeScoreInput {
  englishTypingPct: number; // 0..100 normalized
  urduTypingPct: number; // 0..100 normalized
  dailyTestsPct: number; // 0..100
  diaryPct: number; // 0..100
  attendancePct: number; // 0..100 (excluding weekends, holidays, approved leave)
  punctualityPct: number; // 0..100
}

export interface CompositeBreakdown {
  total: number; // 0..100
  typingComponent: number; // max 35
  testsAndDiaryComponent: number; // max 40 (30 tests + 10 diary)
  attendanceAndPunctualityComponent: number; // max 25 (15 att + 10 punctuality)
}

function clamp100(v: number): number {
  return Math.max(0, Math.min(100, v));
}

export function computeCompositeScore(input: CompositeScoreInput): CompositeBreakdown {
  const en = clamp100(input.englishTypingPct);
  const ur = clamp100(input.urduTypingPct);
  const typingAvg = (en + ur) * 0.5;
  const typingComponent = Number(((typingAvg / 100) * 35).toFixed(2));

  const tests = clamp100(input.dailyTestsPct);
  const diary = clamp100(input.diaryPct);
  const testsAndDiaryComponent = Number((((tests / 100) * 30) + ((diary / 100) * 10)).toFixed(2));

  const att = clamp100(input.attendancePct);
  const punct = clamp100(input.punctualityPct);
  const attendanceAndPunctualityComponent = Number(
    (((att / 100) * 15) + ((punct / 100) * 10)).toFixed(2)
  );

  const total = Number(
    (typingComponent + testsAndDiaryComponent + attendanceAndPunctualityComponent).toFixed(1)
  );
  return {
    total,
    typingComponent,
    testsAndDiaryComponent,
    attendanceAndPunctualityComponent,
  };
}

export interface StudentRankEntry {
  studentId: string;
  compositeScore: number;
  lateMinutes: number;
  combinedTypingAccuracyPct: number;
  consecutiveValidDiaryStreak: number;
}

export function rankStudents<T extends StudentRankEntry>(entries: T[]): T[] {
  return [...entries].sort((a, b) => {
    if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
    if (a.lateMinutes !== b.lateMinutes) return a.lateMinutes - b.lateMinutes;
    if (b.combinedTypingAccuracyPct !== a.combinedTypingAccuracyPct) {
      return b.combinedTypingAccuracyPct - a.combinedTypingAccuracyPct;
    }
    return b.consecutiveValidDiaryStreak - a.consecutiveValidDiaryStreak;
  });
}

export function computeMasteryBadge(params: {
  compositeScore: number;
  attendancePct: number;
  diaryPct: number;
  testsPct: number;
  lateMinutes: number;
}): MasteryBadge {
  const { compositeScore, attendancePct, diaryPct, testsPct, lateMinutes } = params;
  if (
    compositeScore >= 96 &&
    attendancePct >= 98 &&
    lateMinutes <= 2 &&
    diaryPct >= 95 &&
    testsPct >= 94
  ) {
    return 'Platinum';
  }
  if (compositeScore >= 90 && attendancePct >= 92 && diaryPct >= 90 && testsPct >= 88) {
    return 'Gold';
  }
  if (compositeScore >= 80 && attendancePct >= 85 && diaryPct >= 80 && testsPct >= 80) {
    return 'Silver';
  }
  if (compositeScore >= 70 && attendancePct >= 75 && diaryPct >= 70 && testsPct >= 70) {
    return 'Bronze';
  }
  return 'None';
}

export function computeAttendancePct(params: {
  presentCount: number;
  lateCount: number;
  absentCount: number;
  // Approved leave and holidays are excluded from denominator
}): number {
  const eligible = params.presentCount + params.lateCount + params.absentCount;
  if (eligible <= 0) return 100;
  return Number((((params.presentCount + params.lateCount) / eligible) * 100).toFixed(1));
}
