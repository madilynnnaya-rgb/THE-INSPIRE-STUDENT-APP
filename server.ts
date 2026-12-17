import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response, type NextFunction } from 'express';
import dotenv from 'dotenv';
import {
  BATCHES,
  COURSES,
  type BatchId,
  type CourseId,
  type MsOfficeSubmodule,
  getBatchClassState,
  evaluateDailyTypingEligibility,
  computeTypingMetrics,
  canRevealTestAnswerKeys,
  canUnlockRound,
  computeTestAttemptDeadline,
  getPktDateParts,
  getPreviousInstructionalDay,
} from './src/domain/academy';
import {
  createStore,
  getCategoryARoundTasks,
  hashPassword,
  verifyPassword,
  hashToken,
  type AcademyStore,
  type SessionData,
  type ScheduleSimMode,
  type DailyTestQuestion,
  type FeeTransaction,
} from './server/store';
import { buildPdfDocument } from './server/pdf';
import { generateAdminAiProposal } from './server/ai';

dotenv.config();

interface AuthedRequest extends Request {
  session?: SessionData;
}

function validateSafeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '169.254.169.254'
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function inspectMagicBytes(base64Input: string): { mime: string; bytes: number } | null {
  const cleaned = base64Input.includes(',') ? base64Input.split(',')[1] : base64Input;
  const buf = Buffer.from(cleaned, 'base64');
  if (buf.length < 4) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', bytes: buf.length };
  }
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { mime: 'image/png', bytes: buf.length };
  }
  // WEBP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', bytes: buf.length };
  }
  // PDF: %PDF
  if (buf.subarray(0, 4).toString('ascii') === '%PDF') {
    return { mime: 'application/pdf', bytes: buf.length };
  }
  return null;
}

export function createApp(customStore?: AcademyStore) {
  const store = customStore ?? createStore();
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  const inquiryRateMap = new Map<string, { count: number; resetAt: number }>();

  function getBearerToken(req: Request): string | null {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) return null;
    return header.slice(7).trim();
  }

  function requireAuth(roles?: Array<'super_admin' | 'batch_admin' | 'student'>) {
    return (req: AuthedRequest, res: Response, next: NextFunction) => {
      const token = getBearerToken(req);
      if (!token) {
        return res.status(401).json({ error: 'Authentication required. Please sign in.' });
      }
      const sess = store.sessions.get(token);
      if (!sess || sess.expiresAt < Date.now()) {
        if (sess) store.sessions.delete(token);
        return res.status(401).json({ error: 'Session expired. Please sign in again.' });
      }
      if (roles && !roles.includes(sess.role)) {
        return res.status(403).json({ error: 'Access denied for your account role.' });
      }
      req.session = sess;
      next();
    };
  }

  function enforceAdminBatchScope(
    sess: SessionData,
    requestedBatchId: BatchId | undefined,
    res: Response,
    actionDesc: string
  ): boolean {
    if (sess.role === 'super_admin') return true;
    if (!requestedBatchId || requestedBatchId !== sess.batchScope) {
      const actor = store.users.find((u) => u.id === sess.userId);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Batch Admin',
        actorRole: sess.role,
        batchScope: sess.batchScope ?? 'ALL',
        action: 'OUT_OF_SCOPE_BLOCKED',
        details: `Blocked ${actionDesc} targeting ${requestedBatchId ?? 'Academy-Wide'} (allowed: ${sess.batchScope}).`,
      });
      res.status(403).json({
        error: `Access denied: Batch Admin accounts can only access ${sess.batchScope}. This attempt has been audited.`,
      });
      return false;
    }
    return true;
  }

  function issueSession(userId: string): { token: string; user: Record<string, unknown> } {
    const user = store.users.find((u) => u.id === userId)!;
    const token = crypto.randomBytes(32).toString('hex');
    const sess: SessionData = {
      token,
      userId: user.id,
      role: user.role,
      batchScope: user.batchScope,
      expiresAt: Date.now() + 12 * 60 * 60 * 1000,
    };
    store.sessions.set(token, sess);
    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        batchScope: user.batchScope,
        mustChangePassword: user.mustChangePassword,
      },
    };
  }

  // ==================== AUTH ROUTES ====================

  app.get('/api/auth/bootstrap-status', (_req, res) => {
    const superAdmin = store.users.find((u) => u.role === 'super_admin');
    const needsSuperAdminClaim = Boolean(
      superAdmin && !superAdmin.passwordHash && !process.env.ADMIN_BOOT_PASSCODE
    );
    res.json({
      needsSuperAdminClaim,
      scheduleMode: store.scheduleMode,
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const superAdmin = store.users.find((u) => u.role === 'super_admin');
    if (!superAdmin || superAdmin.passwordHash || process.env.ADMIN_BOOT_PASSCODE) {
      return res.status(409).json({ error: 'Workspace administrator password is already configured.' });
    }
    const { password, alsoEnableSampleBatchAndStudents, samplePassword } = req.body as {
      password?: string;
      alsoEnableSampleBatchAndStudents?: boolean;
      samplePassword?: string;
    };
    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Choose an administrator password of at least 8 characters.' });
    }
    superAdmin.passwordHash = hashPassword(password);
    superAdmin.status = 'active';
    superAdmin.mustChangePassword = false;

    if (alsoEnableSampleBatchAndStudents && samplePassword && samplePassword.length >= 8) {
      for (const u of store.users) {
        if (u.id !== superAdmin.id && !u.passwordHash) {
          u.passwordHash = hashPassword(samplePassword);
          u.status = 'active';
          u.mustChangePassword = false;
        }
      }
    }

    store.appendAuditLog({
      actorId: superAdmin.id,
      actorName: superAdmin.fullName,
      actorRole: 'super_admin',
      batchScope: 'ALL',
      action: 'ADMIN_WORKSPACE_CLAIMED',
      details: 'Super Admin password configured via first-run setup.',
    });

    res.json(issueSession(superAdmin.id));
  });

  app.post('/api/auth/activate', (req, res) => {
    const { token, newPassword, expectedPortal } = req.body as {
      token?: string;
      newPassword?: string;
      expectedPortal?: 'student' | 'admin';
    };
    if (!token || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'Valid activation token and a password of at least 8 characters are required.' });
    }
    const hashed = hashToken(token.trim());
    const user = store.users.find(
      (u) => u.activationTokenHash === hashed && u.activationExpiresAt && u.activationExpiresAt > Date.now()
    );
    if (!user) {
      return res.status(400).json({ error: 'Activation link is invalid or has expired. Request a new link from Academy Administration.' });
    }
    if (expectedPortal === 'student' && user.role !== 'student') {
      return res.status(403).json({ error: 'Admin accounts must activate through the Admin portal.' });
    }
    if (expectedPortal === 'admin' && user.role === 'student') {
      return res.status(403).json({ error: 'Student accounts must activate through the Student portal.' });
    }

    user.passwordHash = hashPassword(newPassword);
    user.status = 'active';
    user.mustChangePassword = false;
    user.activationTokenHash = null;
    user.activationExpiresAt = null;

    store.appendAuditLog({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      batchScope: user.batchScope ?? 'ALL',
      action: 'ACCOUNT_ACTIVATED',
      details: `Account ${user.username} completed single-use password activation.`,
    });

    res.json(issueSession(user.id));
  });

  app.post('/api/auth/login', (req, res) => {
    const { identifier, password, portal } = req.body as {
      identifier?: string;
      password?: string;
      portal?: 'student' | 'admin';
    };
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Enter your roll number / email and password.' });
    }
    const q = identifier.trim().toLowerCase();
    const user = store.users.find(
      (u) =>
        u.username.toLowerCase() === q ||
        u.email.toLowerCase() === q ||
        u.phone.toLowerCase() === q
    );
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
    if (user.status === 'inactive') {
      return res.status(403).json({ error: 'This account is currently inactive. Contact Academy Administration.' });
    }
    if (!user.passwordHash) {
      return res.status(403).json({
        error: 'Account not activated yet. Use your single-use activation link provided by Academy Administration.',
      });
    }
    if (!verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
    if (portal === 'student' && user.role !== 'student') {
      return res.status(403).json({ error: 'Admin accounts must sign in at Admin Sign In.' });
    }
    if (portal === 'admin' && user.role === 'student') {
      return res.status(403).json({ error: 'Student accounts must sign in at Student Login.' });
    }

    res.json(issueSession(user.id));
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) store.sessions.delete(token);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth(), (req: AuthedRequest, res) => {
    const user = store.users.find((u) => u.id === req.session!.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      batchScope: user.batchScope,
      mustChangePassword: user.mustChangePassword,
    });
  });

  // ==================== PUBLIC ROUTES ====================

  app.get('/api/public/home', (_req, res) => {
    const leaderboard = store.getUnifiedLeaderboard();
    const weekAward = store.showcaseAwards.find((a) => a.awardType === 'student_of_week') ?? null;
    const monthAward = store.showcaseAwards.find((a) => a.awardType === 'student_of_month') ?? null;
    const fallbackWeekHonoree = leaderboard.find((s) => s.portfolioConsent && s.isSampleDemo) ?? null;
    const publishedTestimonials = store.testimonials.filter((t) => t.status === 'Published');
    const publishedShowcase = store.portfolioItems
      .filter((p) => p.consentToShowcase && p.adminShowcaseStatus === 'Published')
      .map((p) => {
        const st = store.students.find((s) => s.id === p.studentId);
        return {
          id: p.id,
          title: p.title,
          courseId: p.courseId,
          studentName: st?.fullName ?? 'Student',
          batchId: st?.batchId ?? 'BATCH_1',
          itemType: p.itemType,
          externalUrl: p.externalUrl,
          fileName: p.fileName,
        };
      });

    res.json({
      courses: store.courseCatalog.filter((c) => c.published),
      batches: BATCHES,
      siteSettings: store.siteSettings,
      spotlights: {
        week: weekAward
          ? {
              studentName: weekAward.studentName,
              batchId: weekAward.batchId,
              badge: weekAward.masteryBadge,
              score: weekAward.compositeScore,
              periodLabel: weekAward.periodLabel,
              isSample: false,
            }
          : fallbackWeekHonoree
          ? {
              studentName: fallbackWeekHonoree.fullName,
              batchId: fallbackWeekHonoree.batchId,
              badge: fallbackWeekHonoree.masteryBadge,
              score: fallbackWeekHonoree.compositeScore,
              periodLabel: 'Current Sample Spotlight',
              isSample: fallbackWeekHonoree.isSampleDemo,
            }
          : null,
        month: monthAward
          ? {
              studentName: monthAward.studentName,
              batchId: monthAward.batchId,
              badge: monthAward.masteryBadge,
              score: monthAward.compositeScore,
              periodLabel: monthAward.periodLabel,
              isSample: false,
            }
          : null,
      },
      publishedTestimonials,
      publishedShowcase,
    });
  });

  app.get('/api/public/resources', (_req, res) => {
    res.json({
      articles: store.blogArticles,
      courses: store.courseCatalog.filter((c) => c.published),
    });
  });

  app.post('/api/inquiries', async (req, res) => {
    const ip = req.ip || 'local';
    const now = Date.now();
    const bucket = inquiryRateMap.get(ip);
    if (bucket && bucket.resetAt > now && bucket.count >= 10) {
      return res.status(429).json({ error: 'Too many inquiries submitted. Please wait a few minutes before retrying.' });
    }
    if (!bucket || bucket.resetAt <= now) {
      inquiryRateMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    } else {
      bucket.count++;
    }

    const { fullName, phone, preferredBatch, courseInterest, msOfficeModule, message, turnstileToken } = req.body as {
      fullName?: string;
      phone?: string;
      preferredBatch?: BatchId;
      courseInterest?: CourseId;
      msOfficeModule?: MsOfficeSubmodule;
      message?: string;
      turnstileToken?: string;
    };

    if (!fullName?.trim() || !phone?.trim() || !preferredBatch || !courseInterest) {
      return res.status(400).json({ error: 'Full name, phone number, batch, and course track are required.' });
    }
    const phoneDigits = phone.replace(/[^0-9]/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      return res.status(400).json({ error: 'Enter a valid Pakistani mobile or WhatsApp number (e.g. 0309-3534289).' });
    }
    if (!turnstileToken || turnstileToken.trim().length < 6) {
      return res.status(400).json({ error: 'Please complete the Cloudflare Turnstile human verification check.' });
    }

    if (process.env.TURNSTILE_SECRET_KEY) {
      try {
        const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            secret: process.env.TURNSTILE_SECRET_KEY,
            response: turnstileToken,
          }),
        });
        const verifyJson = (await verifyRes.json()) as { success?: boolean };
        if (!verifyJson.success) {
          return res.status(400).json({ error: 'Turnstile human verification failed. Please retry.' });
        }
      } catch {
        return res.status(502).json({ error: 'Could not verify Turnstile challenge right now.' });
      }
    }

    const record = {
      id: `inq-${crypto.randomUUID().slice(0, 8)}`,
      fullName: fullName.trim().slice(0, 100),
      phone: phone.trim().slice(0, 30),
      preferredBatch,
      courseInterest,
      ...(courseInterest === 'ms-office' && msOfficeModule ? { msOfficeModule } : {}),
      message: (message ?? '').trim().slice(0, 800),
      status: 'New' as const,
      createdAt: new Date().toISOString(),
    };
    store.inquiries.unshift(record);
    res.status(201).json({ ok: true, inquiryId: record.id });
  });

  app.post('/api/certificates/verify', (req, res) => {
    const { verificationCode } = req.body as { verificationCode?: string };
    if (!verificationCode || !verificationCode.trim()) {
      return res.status(400).json({ error: 'Enter a certificate verification code.' });
    }
    const targetHash = hashToken(verificationCode.trim());
    const cert = store.certificates.find((c) => c.codeHash === targetHash);
    if (!cert || cert.status !== 'Valid') {
      return res.json({ valid: false });
    }
    // Strictly minimal 4 public verification fields — never leak phone, fees, or attendance
    return res.json({
      valid: true,
      studentName: cert.studentName,
      credentialTitle: cert.credentialTitle,
      issueDate: cert.issueDate,
    });
  });

  // ==================== STUDENT ROUTES ====================

  function getStudentFromReq(req: AuthedRequest) {
    const st = store.students.find((s) => s.id === req.session!.userId);
    return st ?? null;
  }

  app.get('/api/student/dashboard', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student profile not found.' });
    const now = store.getEffectiveNow();
    const pkt = getPktDateParts(now);
    const classState = getBatchClassState(st.batchId, now, store.holidayDates);
    const completedTodayTyping = store.typingSessions.find(
      (ts) => ts.studentId === st.id && ts.category === 'B_DAILY' && ts.dateStr === pkt.dateStr
    );
    const qualifyingCount = store.typingSessions.filter(
      (ts) => ts.studentId === st.id && ts.category === 'B_DAILY' && ts.qualified
    ).length;
    const typingEligibility = evaluateDailyTypingEligibility({
      batchId: st.batchId,
      now,
      holidayDates: store.holidayDates,
      qualifyingCompletedCount: qualifyingCount,
      completedToday: Boolean(completedTodayTyping),
    });
    const todayTest = store.dailyTests.find((t) => t.batchId === st.batchId) ?? store.dailyTests[0];
    const testAttempt = todayTest
      ? store.dailyTestAttempts.find((a) => a.testId === todayTest.id && a.studentId === st.id)
      : null;
    const diaryToday = store.diarySubmissions.find(
      (d) => d.studentId === st.id && d.dateStr === pkt.dateStr
    );
    const enriched = store.buildStudentWithComposite(st);

    res.json({
      student: enriched,
      pkt,
      classState,
      typingEligibility,
      completedTodayTyping,
      todayTest: todayTest
        ? {
            id: todayTest.id,
            title: todayTest.title,
            questionCount: todayTest.questions.length,
            lectureSourceDate: todayTest.lectureSourceDate,
            attempted: Boolean(testAttempt),
            attemptScorePct: testAttempt?.scorePct ?? null,
          }
        : null,
      diarySubmittedToday: Boolean(diaryToday),
      announcements: store.announcements.filter((a) => a.batchId === 'ALL' || a.batchId === st.batchId),
      upcomingHolidays: store.holidayDates,
    });
  });

  app.get('/api/student/class', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const now = store.getEffectiveNow();
    const pkt = getPktDateParts(now);
    const classState = getBatchClassState(st.batchId, now, store.holidayDates);
    res.json({
      student: store.buildStudentWithComposite(st),
      pkt,
      classState,
      previousInstructionalDay: getPreviousInstructionalDay(pkt.dateStr, store.holidayDates),
    });
  });

  app.get('/api/student/typing-practice', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const now = store.getEffectiveNow();
    const pkt = getPktDateParts(now);
    const completedTodayTyping = store.typingSessions.find(
      (ts) => ts.studentId === st.id && ts.category === 'B_DAILY' && ts.dateStr === pkt.dateStr
    );
    const qualifyingCount = store.typingSessions.filter(
      (ts) => ts.studentId === st.id && ts.category === 'B_DAILY' && ts.qualified
    ).length;
    const eligibility = evaluateDailyTypingEligibility({
      batchId: st.batchId,
      now,
      holidayDates: store.holidayDates,
      qualifyingCompletedCount: qualifyingCount,
      completedToday: Boolean(completedTodayTyping),
    });

    const passageEn =
      'Consistent daily practice in Sadiqabad builds strong accuracy before speed. Focus on clean posture, home row rhythm, and zero rushed errors.';
    const passageUr =
      'صادق آباد کے طلبہ کے لیے روزانہ انگریزی اور اردو ٹائپنگ کی باقاعدہ مشق رفتار اور درستگی دونوں کو بہتر بناتی ہے۔';

    res.json({
      pkt,
      eligibility,
      passage: eligibility.language === 'en' ? passageEn : passageUr,
      completedTodayTyping,
      history: store.typingSessions.filter((ts) => ts.studentId === st.id && ts.category === 'B_DAILY'),
    });
  });

  app.post('/api/student/typing-practice/session', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const now = store.getEffectiveNow();
    const pkt = getPktDateParts(now);
    const completedTodayTyping = store.typingSessions.find(
      (ts) => ts.studentId === st.id && ts.category === 'B_DAILY' && ts.dateStr === pkt.dateStr
    );
    const qualifyingCount = store.typingSessions.filter(
      (ts) => ts.studentId === st.id && ts.category === 'B_DAILY' && ts.qualified
    ).length;
    const eligibility = evaluateDailyTypingEligibility({
      batchId: st.batchId,
      now,
      holidayDates: store.holidayDates,
      qualifyingCompletedCount: qualifyingCount,
      completedToday: Boolean(completedTodayTyping),
    });
    if (!eligibility.canStartActiveSession) {
      return res.status(403).json({ error: eligibility.reason, status: eligibility.status });
    }

    let active = store.typingActiveSessions.find(
      (s) => s.studentId === st.id && s.dateStr === pkt.dateStr
    );
    if (!active) {
      active = {
        id: `tps-${crypto.randomUUID().slice(0, 8)}`,
        studentId: st.id,
        dateStr: pkt.dateStr,
        language: eligibility.language,
        startedAtMs: now.getTime(),
        remainingSlotSeconds: eligibility.remainingSlotSeconds,
      };
      store.typingActiveSessions.unshift(active);
    }

    res.json({
      sessionId: active.id,
      language: active.language,
      remainingSlotSeconds: eligibility.remainingSlotSeconds,
    });
  });

  app.post('/api/student/typing-practice/submit', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const now = store.getEffectiveNow();
    const pkt = getPktDateParts(now);
    const completedTodayTyping = store.typingSessions.find(
      (ts) => ts.studentId === st.id && ts.category === 'B_DAILY' && ts.dateStr === pkt.dateStr
    );
    const qualifyingCount = store.typingSessions.filter(
      (ts) => ts.studentId === st.id && ts.category === 'B_DAILY' && ts.qualified
    ).length;
    const eligibility = evaluateDailyTypingEligibility({
      batchId: st.batchId,
      now,
      holidayDates: store.holidayDates,
      qualifyingCompletedCount: qualifyingCount,
      completedToday: Boolean(completedTodayTyping),
    });

    if (!eligibility.canStartActiveSession) {
      return res.status(403).json({ error: eligibility.reason, status: eligibility.status });
    }

    const { sessionId, targetText, typedText, activeSeconds, disconnectCount, disconnectTotalSeconds } = req.body as {
      sessionId?: string;
      targetText?: string;
      typedText?: string;
      activeSeconds?: number;
      disconnectCount?: number;
      disconnectTotalSeconds?: number;
    };
    const sec = Math.max(10, Math.min(1200, Number(activeSeconds) || 0));
    const disconnects = Math.max(0, Number(disconnectCount) || 0);
    const disconnectSec = Math.max(0, Number(disconnectTotalSeconds) || 0);
    const metrics = computeTypingMetrics({
      targetText: targetText ?? '',
      typedText: typedText ?? '',
      elapsedSeconds: sec,
    });
    const qualified = sec >= 720 && disconnects <= 2 && disconnectSec <= 30;

    const sessionRecord = {
      id: sessionId || `ts-${crypto.randomUUID().slice(0, 8)}`,
      studentId: st.id,
      dateStr: pkt.dateStr,
      language: eligibility.language,
      category: 'B_DAILY' as const,
      activeSeconds: sec,
      wpm: metrics.wpm,
      accuracyPct: metrics.accuracyPct,
      errorCount: metrics.errorCount,
      disconnectCount: disconnects,
      disconnectTotalSeconds: disconnectSec,
      qualified,
      createdAt: new Date().toISOString(),
    };
    store.typingSessions.unshift(sessionRecord);
    if (eligibility.language === 'en') {
      st.englishWpm = metrics.wpm;
      st.englishAccuracy = metrics.accuracyPct;
    } else {
      st.urduWpm = metrics.wpm;
      st.urduAccuracy = metrics.accuracyPct;
    }

    res.status(201).json({ session: sessionRecord, metrics });
  });

  app.get('/api/student/daily-test', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const now = store.getEffectiveNow();
    const pkt = getPktDateParts(now);
    const classState = getBatchClassState(st.batchId, now, store.holidayDates);
    const test = store.dailyTests.find((t) => t.batchId === st.batchId) ?? store.dailyTests[0];
    if (!test) return res.json({ test: null, classState, pkt });

    const keysReleased = canRevealTestAnswerKeys(test.dateStr, now);
    const attempt = store.dailyTestAttempts.find(
      (a) => a.testId === test.id && a.studentId === st.id
    );
    const activeSession = store.dailyTestActiveSessions.find(
      (s) => s.testId === test.id && s.studentId === st.id
    );
    const remainingSeconds = activeSession
      ? Math.max(0, Math.floor((new Date(activeSession.hardDeadline).getTime() - now.getTime()) / 1000))
      : null;

    const sanitizedQuestions = test.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      options: q.options,
      // CRITICAL SECURITY RULE: Answer keys are strictly omitted before 7:00 PM PKT final-batch close!
      ...(keysReleased && attempt ? { correctIndex: q.correctIndex } : {}),
    }));

    res.json({
      pkt,
      classState,
      keysReleased,
      activeSession: activeSession
        ? {
            id: activeSession.id,
            startedAt: activeSession.startedAt,
            hardDeadline: activeSession.hardDeadline,
            remainingSeconds,
            questionOrder: activeSession.questionOrder,
          }
        : null,
      attempt: attempt
        ? {
            id: attempt.id,
            scorePct: attempt.scorePct,
            correctCount: attempt.correctCount,
            totalQuestions: attempt.totalQuestions,
            submittedAt: attempt.submittedAt,
            tabAwayCount: attempt.tabAwayCount,
            disconnectCount: attempt.disconnectCount,
            integrityFlags: attempt.integrityFlags,
            rankEligible: attempt.rankEligible,
            ...(keysReleased ? { answers: attempt.answers } : {}),
          }
        : null,
      test: {
        id: test.id,
        title: test.title,
        dateStr: test.dateStr,
        lectureSourceDate: test.lectureSourceDate,
        questions: sanitizedQuestions,
      },
    });
  });

  app.post('/api/student/daily-test/start', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const now = store.getEffectiveNow();
    const test = store.dailyTests.find((t) => t.batchId === st.batchId) ?? store.dailyTests[0];
    if (!test) return res.status(404).json({ error: 'No daily test configured for your batch today.' });

    const existingAttempt = store.dailyTestAttempts.find(
      (a) => a.testId === test.id && a.studentId === st.id
    );
    if (existingAttempt) {
      return res.status(409).json({ error: 'You have already submitted today’s daily lecture test.' });
    }

    let active = store.dailyTestActiveSessions.find(
      (s) => s.testId === test.id && s.studentId === st.id
    );
    if (!active) {
      const deadline = computeTestAttemptDeadline(st.batchId, now);
      if (deadline.allowedSeconds <= 0) {
        return res.status(403).json({
          error: 'Daily Lecture Test window is closed. Tests can only be started during Block 3 of your scheduled batch.',
        });
      }
      const order = test.questions.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = crypto.randomInt(i + 1);
        [order[i], order[j]] = [order[j], order[i]];
      }
      active = {
        id: `dta-${crypto.randomUUID().slice(0, 8)}`,
        testId: test.id,
        studentId: st.id,
        startedAt: now.toISOString(),
        hardDeadline: new Date(now.getTime() + deadline.allowedSeconds * 1000).toISOString(),
        questionOrder: order,
      };
      store.dailyTestActiveSessions.unshift(active);
    }

    const remainingSeconds = Math.max(
      0,
      Math.floor((new Date(active.hardDeadline).getTime() - now.getTime()) / 1000)
    );
    res.json({
      activeSession: {
        id: active.id,
        startedAt: active.startedAt,
        hardDeadline: active.hardDeadline,
        remainingSeconds,
        questionOrder: active.questionOrder,
      },
    });
  });

  app.post('/api/student/daily-test/submit', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const { testId, answers, tabAwayCount, disconnectCount } = req.body as {
      testId?: string;
      answers?: number[];
      tabAwayCount?: number;
      disconnectCount?: number;
    };
    const test = store.dailyTests.find((t) => t.id === testId);
    if (!test) return res.status(404).json({ error: 'Daily test not found.' });

    const existing = store.dailyTestAttempts.find(
      (a) => a.testId === test.id && a.studentId === st.id
    );
    if (existing) {
      return res.status(409).json({ error: 'You have already submitted this daily lecture test.' });
    }

    const now = store.getEffectiveNow();
    const activeSess = store.dailyTestActiveSessions.find(
      (s) => s.testId === test.id && s.studentId === st.id
    );
    const tabs = Math.max(0, Number(tabAwayCount) || 0);
    const disconnects = Math.max(0, Number(disconnectCount) || 0);
    const integrityFlags: string[] = [];
    if (tabs > 0) integrityFlags.push(`TAB_AWAY_X${tabs}`);
    if (disconnects > 2) integrityFlags.push(`DISCONNECTS_X${disconnects}`);
    if (activeSess && now.getTime() > new Date(activeSess.hardDeadline).getTime() + 15000) {
      integrityFlags.push('SUBMITTED_PAST_DEADLINE');
    }

    const submitted = Array.isArray(answers) ? answers : [];
    let correctCount = 0;
    test.questions.forEach((q, idx) => {
      if (submitted[idx] === q.correctIndex) correctCount++;
    });
    const scorePct = Math.round((correctCount / Math.max(1, test.questions.length)) * 100);
    const rankEligible = disconnects <= 2 && tabs === 0;
    const attempt = {
      id: `att-${crypto.randomUUID().slice(0, 8)}`,
      testId: test.id,
      studentId: st.id,
      scorePct,
      correctCount,
      totalQuestions: test.questions.length,
      answers: submitted,
      startedAt: activeSess?.startedAt,
      submittedAt: now.toISOString(),
      tabAwayCount: tabs,
      disconnectCount: disconnects,
      integrityFlags,
      rankEligible,
    };
    store.dailyTestAttempts.unshift(attempt);
    st.dailyTestAvgPct = Math.round((st.dailyTestAvgPct + scorePct) / 2);

    const keysReleased = canRevealTestAnswerKeys(test.dateStr, now);
    res.status(201).json({
      attempt: {
        id: attempt.id,
        scorePct: attempt.scorePct,
        correctCount: attempt.correctCount,
        totalQuestions: attempt.totalQuestions,
        submittedAt: attempt.submittedAt,
        tabAwayCount: attempt.tabAwayCount,
        disconnectCount: attempt.disconnectCount,
        integrityFlags: attempt.integrityFlags,
        rankEligible: attempt.rankEligible,
        ...(keysReleased ? { answers: attempt.answers } : {}),
      },
      keysReleased,
    });
  });

  app.get('/api/student/typing-course', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const rounds = Array.from({ length: 10 }, (_, idx) => {
      const roundNumber = idx + 1;
      const completed = st.completedCatARounds.includes(roundNumber);
      const unlocked = canUnlockRound(roundNumber, st.completedCatARounds);
      const tasks = getCategoryARoundTasks(roundNumber).map((t) => ({
        id: t.id,
        taskNumber: t.taskNumber,
        type: t.type,
        prompt: t.prompt,
        ...(t.options ? { options: t.options } : {}),
        ...(t.type === 'typing_drill' && t.expectedText ? { drillText: t.expectedText } : {}),
      }));
      return {
        roundNumber,
        title:
          roundNumber <= 5
            ? `Round ${roundNumber}: English & Office Drill (10 Tasks)`
            : `Round ${roundNumber}: Urdu Phonetic & Bilingual Drill (10 Tasks)`,
        language: roundNumber <= 5 ? 'en' : 'ur',
        questionCount: tasks.length,
        completed,
        unlocked,
        tasks,
      };
    });
    res.json({
      student: store.buildStudentWithComposite(st),
      rounds,
    });
  });

  app.post('/api/student/typing-course/complete', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const { roundNumber, wpm, accuracyPct, responses } = req.body as {
      roundNumber?: number;
      wpm?: number;
      accuracyPct?: number;
      responses?: Array<{ taskId: string; selectedIndex?: number; answerText?: string }>;
    };
    const r = Number(roundNumber);
    if (!Number.isInteger(r) || r < 1 || r > 10) {
      return res.status(400).json({ error: 'Invalid round number (must be 1..10).' });
    }
    if (!canUnlockRound(r, st.completedCatARounds)) {
      return res.status(403).json({ error: `Round ${r - 1} must be completed before Round ${r}.` });
    }

    let computedScorePct = 100;
    let computedAccuracy = Math.min(100, Math.max(50, Number(accuracyPct) || 92));
    if (Array.isArray(responses) && responses.length > 0) {
      const tasks = getCategoryARoundTasks(r);
      let passedTasks = 0;
      let accAccum = 0;
      let drillCount = 0;
      for (const t of tasks) {
        const resp = responses.find((x) => x.taskId === t.id);
        if (!resp) continue;
        if (t.type === 'mcq') {
          if (resp.selectedIndex === t.correctIndex) passedTasks++;
        } else if (t.type === 'short_typed') {
          const expected = (t.expectedText || '').trim().toLowerCase();
          const got = (resp.answerText || '').trim().toLowerCase();
          if (got && expected && got === expected) passedTasks++;
        } else if (t.type === 'typing_drill') {
          const m = computeTypingMetrics({
            targetText: t.expectedText || '',
            typedText: resp.answerText || '',
            elapsedSeconds: 30,
          });
          drillCount++;
          accAccum += m.accuracyPct;
          if ((resp.answerText || '').trim().length >= Math.floor((t.expectedText || '').length * 0.6) && m.accuracyPct >= 75) {
            passedTasks++;
          }
        }
      }
      computedScorePct = Math.round((passedTasks / tasks.length) * 100);
      if (drillCount > 0) {
        computedAccuracy = Math.round(accAccum / drillCount);
      }
      if (computedScorePct < 70) {
        return res.status(400).json({
          error: `Round ${r} score is ${computedScorePct}%. At least 70% (7/10 tasks) is required to unlock the next round.`,
          scorePct: computedScorePct,
        });
      }
    }

    if (!st.completedCatARounds.includes(r)) {
      st.completedCatARounds.push(r);
      st.completedCatARounds.sort((a, b) => a - b);
    }
    st.catAQualifyingLessons += 10;
    store.typingSessions.unshift({
      id: `ts-a-${crypto.randomUUID().slice(0, 8)}`,
      studentId: st.id,
      dateStr: getPktDateParts(store.getEffectiveNow()).dateStr,
      language: r <= 5 ? 'en' : 'ur',
      category: 'A_COURSE',
      roundNumber: r,
      activeSeconds: 300,
      wpm: Math.max(10, Number(wpm) || 35),
      accuracyPct: computedAccuracy,
      errorCount: 2,
      disconnectCount: 0,
      disconnectTotalSeconds: 0,
      qualified: true,
      createdAt: new Date().toISOString(),
    });
    res.json({ student: store.buildStudentWithComposite(st), scorePct: computedScorePct });
  });

  app.get('/api/student/learning', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const publishedCourses = store.courseCatalog.filter((c) => c.published);
    res.json({
      student: store.buildStudentWithComposite(st),
      courses: publishedCourses.filter((c) => st.enrolledCourses.includes(c.id)),
      allCourses: publishedCourses,
      syllabusItems: store.syllabusItems.filter((s) => s.published),
      sources: store.sourceResources.filter((s) => s.batchId === 'ALL' || s.batchId === st.batchId),
      announcements: store.announcements.filter((a) => a.batchId === 'ALL' || a.batchId === st.batchId),
      lectures: store.lectureResources,
    });
  });

  app.get('/api/student/diary', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const now = store.getEffectiveNow();
    res.json({
      pkt: getPktDateParts(now),
      classState: getBatchClassState(st.batchId, now, store.holidayDates),
      submissions: store.diarySubmissions.filter((d) => d.studentId === st.id),
    });
  });

  app.post('/api/student/diary', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const { summary, fileName, fileBase64 } = req.body as {
      summary?: string;
      fileName?: string;
      fileBase64?: string;
    };
    if (!summary?.trim() || !fileBase64) {
      return res.status(400).json({ error: 'Daily summary and diary image (JPEG/PNG/WebP <= 1.5 MB) are required.' });
    }
    const inspected = inspectMagicBytes(fileBase64);
    if (!inspected || !['image/jpeg', 'image/png', 'image/webp'].includes(inspected.mime)) {
      return res.status(400).json({ error: 'Invalid file format. Only real JPEG, PNG, or WebP diary images are allowed.' });
    }
    if (inspected.bytes > 1.5 * 1024 * 1024) {
      return res.status(413).json({ error: 'Diary image exceeds 1.5 MB limit.' });
    }

    const pkt = getPktDateParts(store.getEffectiveNow());
    const entry = {
      id: `diary-${crypto.randomUUID().slice(0, 8)}`,
      studentId: st.id,
      dateStr: pkt.dateStr,
      summary: summary.trim().slice(0, 500),
      fileName: (fileName || 'diary-upload.png').slice(0, 120),
      mimeType: inspected.mime,
      sizeBytes: inspected.bytes,
      reviewStatus: 'Pending Review' as const,
      createdAt: new Date().toISOString(),
    };
    store.diarySubmissions.unshift(entry);
    st.consecutiveValidDiaryStreak += 1;
    st.diaryCompletionPct = Math.min(100, st.diaryCompletionPct + 1);
    res.status(201).json({ submission: entry });
  });

  app.get('/api/student/performance', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const leaderboard = store.getUnifiedLeaderboard();
    const myRank = leaderboard.find((l) => l.studentId === st.id);
    res.json({
      me: myRank,
      leaderboard: leaderboard.map((row) => ({
        rank: row.rank,
        studentId: row.studentId,
        fullName: row.portfolioConsent || row.studentId === st.id ? row.fullName : `Student (${row.rollNo})`,
        batchId: row.batchId,
        compositeScore: row.compositeScore,
        masteryBadge: row.masteryBadge,
        englishWpm: row.englishWpm,
        englishAccuracy: row.englishAccuracy,
        urduWpm: row.urduWpm,
        urduAccuracy: row.urduAccuracy,
        lateMinutesTotal: row.lateMinutesTotal,
        consecutiveValidDiaryStreak: row.consecutiveValidDiaryStreak,
        isCurrentUser: row.studentId === st.id,
      })),
    });
  });

  app.get('/api/student/portfolio', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const items = store.portfolioItems.filter((p) => p.studentId === st.id);
    const usedBytes = items.reduce((acc, i) => acc + i.sizeBytes, 0);
    res.json({
      student: store.buildStudentWithComposite(st),
      items,
      usedBytes,
      quotaBytes: 250 * 1024 * 1024,
      certificates: store.certificates.filter((c) => c.studentId === st.id),
    });
  });

  app.post('/api/student/portfolio', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const { title, courseId, itemType, externalUrl, fileName, fileBase64, consentToShowcase } =
      req.body as {
        title?: string;
        courseId?: CourseId;
        itemType?: 'document' | 'image' | 'external_link';
        externalUrl?: string;
        fileName?: string;
        fileBase64?: string;
        consentToShowcase?: boolean;
      };
    if (!title?.trim() || !courseId || !itemType) {
      return res.status(400).json({ error: 'Title, course track, and item type are required.' });
    }

    let sizeBytes = 0;
    let safeUrl: string | undefined;
    if (itemType === 'external_link') {
      const checked = validateSafeExternalUrl(externalUrl ?? '');
      if (!checked) {
        return res.status(400).json({ error: 'Provide a valid http/https external video or project URL.' });
      }
      safeUrl = checked;
    } else {
      if (!fileBase64) {
        return res.status(400).json({ error: 'Attach a valid PDF, PNG, JPEG, or WebP file (max 5 MB). Video files must be external links.' });
      }
      const inspected = inspectMagicBytes(fileBase64);
      if (!inspected) {
        return res.status(400).json({ error: 'Unsupported or spoofed file type. Only PDF, PNG, JPEG, and WebP are accepted.' });
      }
      if (inspected.bytes > 5 * 1024 * 1024) {
        return res.status(413).json({ error: 'Portfolio file exceeds 5 MB per-file limit.' });
      }
      sizeBytes = inspected.bytes;
    }

    const consent = Boolean(consentToShowcase);
    const created = {
      id: `port-${crypto.randomUUID().slice(0, 8)}`,
      studentId: st.id,
      title: title.trim().slice(0, 120),
      courseId,
      itemType,
      externalUrl: safeUrl,
      fileName: fileName?.slice(0, 120),
      sizeBytes,
      consentToShowcase: consent,
      adminShowcaseStatus: consent ? ('Pending Approval' as const) : ('Private' as const),
      createdAt: new Date().toISOString(),
    };
    store.portfolioItems.unshift(created);
    res.status(201).json({ item: created });
  });

  app.patch('/api/student/portfolio/:id/consent', requireAuth(['student']), (req: AuthedRequest, res) => {
    const item = store.portfolioItems.find(
      (p) => p.id === req.params.id && p.studentId === req.session!.userId
    );
    if (!item) return res.status(404).json({ error: 'Portfolio item not found.' });
    const consent = Boolean((req.body as { consent?: boolean }).consent);
    item.consentToShowcase = consent;
    item.adminShowcaseStatus = consent ? 'Pending Approval' : 'Private';
    res.json({ item });
  });

  app.get('/api/student/certificates/:id/pdf', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    const cert = store.certificates.find(
      (c) => c.id === req.params.id && c.studentId === req.session!.userId
    );
    if (!st || !cert) return res.status(404).json({ error: 'Certificate not found.' });
    if (cert.status !== 'Valid') {
      return res.status(403).json({ error: 'This certificate has been revoked and cannot be downloaded.' });
    }
    const pdf = buildPdfDocument({
      title: 'The Inspire Business Academy Sadiqabad — Official Certificate',
      subtitle: `Issued ${cert.issueDate} | Verification Hint: ****-${cert.codeHint}`,
      lines: [
        `Awarded To: ${cert.studentName}`,
        `Roll No: ${st.rollNo} | Batch: ${cert.batchId}`,
        `Credential: ${cert.credentialTitle}`,
        `Authorized Signatory: ${cert.signatoryName} (${store.siteSettings.signatoryRole})`,
        `Verification Portal: /verify-certificate`,
      ],
      footer: 'Main Street, Mehrabad, Shimla Point (843F+42G), Sadiqabad | +92 309 3534289',
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="certificate-${cert.id}.pdf"`);
    res.send(pdf);
  });

  app.get('/api/student/fees', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const txs = store.feeTransactions.filter((t) => t.studentId === st.id);
    const installments = store.feeInstallments.filter((i) => i.studentId === st.id);
    res.json({
      student: store.buildStudentWithComposite(st),
      transactions: txs,
      installments,
    });
  });

  app.get('/api/student/fees/receipt/:txId', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    const tx = store.feeTransactions.find(
      (t) => t.id === req.params.txId && t.studentId === req.session!.userId
    );
    if (!st || !tx) return res.status(404).json({ error: 'Receipt not found.' });
    const pdf = buildPdfDocument({
      title: `The Inspire Business Academy Sadiqabad — Fee Receipt (${tx.status})`,
      subtitle: `Receipt No: ${tx.receiptNo} | Date: ${tx.paidAt.slice(0, 10)}`,
      lines: [
        `Student: ${st.fullName} (${st.rollNo})`,
        `Batch: ${st.batchId}`,
        `Month: ${tx.monthLabel}`,
        `Amount Paid: Rs.${tx.amountPkr}/-`,
        `Method: ${tx.method}`,
        `Status: ${tx.status}${tx.voidReason ? ` (${tx.voidReason})` : ''}`,
        `Recorded By: ${tx.recordedBy}`,
        `Remaining Balance: Rs.${st.feesDuePkr}/-`,
      ],
      footer: 'Main Street, Mehrabad, Shimla Point (843F+42G), Sadiqabad | +92 309 3534289',
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${tx.receiptNo}.pdf"`);
    res.send(pdf);
  });

  app.get('/api/student/attendance', requireAuth(['student']), (req: AuthedRequest, res) => {
    const st = getStudentFromReq(req);
    if (!st) return res.status(404).json({ error: 'Student not found.' });
    const batch = BATCHES.find((b) => b.id === st.batchId)!;
    const records = store.attendanceEntries.filter((a) => a.studentId === st.id);
    res.json({
      student: store.buildStudentWithComposite(st),
      batch,
      records,
      holidays: store.holidayDates,
    });
  });

  // ==================== ADMIN ROUTES ====================

  function getScopedStudents(sess: SessionData) {
    return sess.role === 'super_admin'
      ? store.students
      : store.students.filter((s) => s.batchId === sess.batchScope);
  }

  app.get(
    '/api/admin/dashboard',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const scopedStudents = getScopedStudents(sess).map((s) => store.buildStudentWithComposite(s));
      const activeCount = scopedStudents.filter((s) => s.status === 'active').length;
      const inactiveCount = scopedStudents.length - activeCount;
      const overdueStudents = scopedStudents.filter((s) => s.feesDuePkr > 0);
      const overdueTotal = overdueStudents.reduce((acc, s) => acc + s.feesDuePkr, 0);
      const avgAtt =
        scopedStudents.length > 0
          ? Number(
              (scopedStudents.reduce((a, s) => a + s.attendancePct, 0) / scopedStudents.length).toFixed(1)
            )
          : 0;
      const now = store.getEffectiveNow();
      const pkt = getPktDateParts(now);

      const batches = BATCHES.filter((b) => sess.role === 'super_admin' || b.id === sess.batchScope).map(
        (b) => {
          const bStudents = scopedStudents.filter((s) => s.batchId === b.id);
          const state = getBatchClassState(b.id, now, store.holidayDates);
          return {
            ...b,
            enrolledCount: bStudents.length,
            isBatchActive: state.isBatchActive,
            currentBlock: state.currentBlock,
          };
        }
      );

      const auditLogs = store.auditLogs.filter(
        (l) => sess.role === 'super_admin' || l.batchScope === sess.batchScope
      );

      res.json({
        pkt,
        scheduleMode: store.scheduleMode,
        scope: sess.role === 'super_admin' ? 'ALL' : sess.batchScope,
        kpis: {
          activeStudents: activeCount,
          inactiveStudents: inactiveCount,
          attendancePct: avgAtt,
          testsCount: store.dailyTests.filter((t) => sess.role === 'super_admin' || t.batchId === sess.batchScope).length,
          diariesCount: store.diarySubmissions.length,
          overdueAmountPkr: overdueTotal,
          overdueAccounts: overdueStudents.length,
          newInquiriesCount: store.inquiries.filter((i) => i.status === 'New').length,
        },
        batches,
        auditLogs: auditLogs.slice(0, 12),
        holidays: store.holidayDates,
        announcements: store.announcements,
      });
    }
  );

  app.post('/api/admin/schedule-mode', requireAuth(['super_admin']), (req: AuthedRequest, res) => {
    const { mode } = req.body as { mode?: ScheduleSimMode };
    const allowed: ScheduleSimMode[] = [
      'live_pkt',
      'batch1_typing_open',
      'batch1_typing_late',
      'batch1_test_open',
      'batch4_maghrib',
      'post_7pm_keys_released',
    ];
    if (!mode || !allowed.includes(mode)) {
      return res.status(400).json({ error: 'Invalid schedule mode.' });
    }
    store.setScheduleMode(mode);
    const actor = store.users.find((u) => u.id === req.session!.userId);
    store.appendAuditLog({
      actorId: req.session!.userId,
      actorName: actor?.fullName ?? 'Super Admin',
      actorRole: 'super_admin',
      batchScope: 'ALL',
      action: 'SCHEDULE_WINDOW_MODE',
      details: `Updated server schedule mode to ${mode}.`,
    });
    res.json({ scheduleMode: store.scheduleMode, pkt: getPktDateParts(store.getEffectiveNow()) });
  });

  app.get(
    '/api/admin/students',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const requestedBatch = req.query.batchId as BatchId | undefined;
      if (requestedBatch && !enforceAdminBatchScope(sess, requestedBatch, res, 'list students')) {
        return;
      }
      const list = getScopedStudents(sess)
        .filter((s) => !requestedBatch || s.batchId === requestedBatch)
        .map((s) => {
          const usr = store.users.find((u) => u.id === s.id);
          return {
            ...store.buildStudentWithComposite(s),
            accountStatus: usr?.status ?? 'pending_activation',
            mustChangePassword: usr?.mustChangePassword ?? true,
          };
        });
      const batchAdmins =
        sess.role === 'super_admin'
          ? store.users
              .filter((u) => u.role === 'batch_admin')
              .map((u) => ({
                id: u.id,
                username: u.username,
                fullName: u.fullName,
                email: u.email,
                batchScope: u.batchScope,
                status: u.status,
              }))
          : [];
      const auditLogs = store.auditLogs.filter(
        (l) => sess.role === 'super_admin' || l.batchScope === sess.batchScope
      );
      const inquiries = store.inquiries.filter(
        (i) => sess.role === 'super_admin' || i.preferredBatch === sess.batchScope
      );
      res.json({
        students: list,
        batchAdmins,
        inquiries,
        auditLogs: auditLogs.slice(0, 30),
      });
    }
  );

  app.post(
    '/api/admin/students',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const {
        fullName,
        fatherName,
        batchId,
        enrolledCourses,
        msOfficeModules,
        studentPhone,
        guardianPhone,
        monthlyFeePkr,
        admissionDate,
        courseDurationMonths,
      } = req.body as {
        fullName?: string;
        fatherName?: string;
        batchId?: BatchId;
        enrolledCourses?: CourseId[];
        msOfficeModules?: MsOfficeSubmodule[];
        studentPhone?: string;
        guardianPhone?: string;
        monthlyFeePkr?: number;
        admissionDate?: string;
        courseDurationMonths?: number | null;
      };
      if (!fullName?.trim() || !batchId || !studentPhone?.trim()) {
        return res.status(400).json({ error: 'Student name, batch, and phone are required.' });
      }
      if (!enforceAdminBatchScope(sess, batchId, res, 'create student')) return;

      const id = `usr-stu-${crypto.randomUUID().slice(0, 6)}`;
      const batchNum = batchId.replace('BATCH_', 'B');
      const rollNo = `IBA-${batchNum}-${String(store.students.length + 101)}`;

      store.users.push({
        id,
        username: rollNo,
        email: `${rollNo.toLowerCase()}@student.local`,
        phone: studentPhone.trim(),
        fullName: fullName.trim(),
        role: 'student',
        batchScope: batchId,
        status: 'pending_activation',
        passwordHash: null,
        mustChangePassword: true,
        activationTokenHash: null,
        activationExpiresAt: null,
      });

      const fee = Math.max(0, Number(monthlyFeePkr) || 3500);
      const stRecord = {
        id,
        rollNo,
        fullName: fullName.trim(),
        fatherName: (fatherName || '').trim(),
        batchId,
        enrolledCourses: enrolledCourses?.length ? enrolledCourses : (['computer-basics'] as CourseId[]),
        msOfficeModules: msOfficeModules ?? [],
        status: 'active' as const,
        guardianPhone: (guardianPhone || studentPhone).trim(),
        studentPhone: studentPhone.trim(),
        admissionDate: admissionDate?.trim() || getPktDateParts(store.getEffectiveNow()).dateStr,
        courseDurationMonths: courseDurationMonths ? Number(courseDurationMonths) : null,
        monthlyFeePkr: fee,
        feesPaidPkr: 0,
        feesDuePkr: fee,
        feeStatus: fee > 0 ? ('Pending' as const) : ('Paid' as const),
        englishWpm: 0,
        englishAccuracy: 100,
        urduWpm: 0,
        urduAccuracy: 100,
        dailyTestAvgPct: 0,
        diaryCompletionPct: 0,
        consecutiveValidDiaryStreak: 0,
        presentDays: 0,
        lateDays: 0,
        absentDays: 0,
        approvedLeaveDays: 0,
        lateMinutesTotal: 0,
        completedCatARounds: [],
        catAQualifyingLessons: 0,
        portfolioConsent: false,
        isSampleDemo: false,
      };
      store.students.unshift(stRecord);
      const rawToken = store.createSingleUseActivationToken(id);

      const actor = store.users.find((u) => u.id === sess.userId);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: batchId,
        action: 'CREATE_STUDENT',
        details: `Provisioned ${fullName.trim()} (${rollNo}) in ${batchId} with single-use activation link.`,
      });

      res.status(201).json({
        student: store.buildStudentWithComposite(stRecord),
        activationPath: `/student/login?activate=${rawToken}`,
      });
    }
  );

  app.post(
    '/api/admin/students/:id/reset-link',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const targetUser = store.users.find((u) => u.id === req.params.id);
      if (!targetUser) return res.status(404).json({ error: 'Account not found.' });
      if (targetUser.role === 'batch_admin' && sess.role !== 'super_admin') {
        return res.status(403).json({ error: 'Only Super Admin can manage Batch Admin activation links.' });
      }
      if (targetUser.role === 'student') {
        if (!enforceAdminBatchScope(sess, targetUser.batchScope ?? undefined, res, 'reset link')) return;
      }

      const rawToken = store.createSingleUseActivationToken(targetUser.id);
      const actor = store.users.find((u) => u.id === sess.userId);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: targetUser.batchScope ?? 'ALL',
        action: 'GENERATE_SINGLE_USE_ACTIVATION_LINK',
        details: `Generated single-use password setup/reset link for ${targetUser.username}.`,
      });

      const prefix = targetUser.role === 'student' ? '/student/login' : '/admin/login';
      res.json({ activationPath: `${prefix}?activate=${rawToken}` });
    }
  );

  app.patch(
    '/api/admin/students/:id',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const st = store.students.find((s) => s.id === req.params.id);
      if (!st) return res.status(404).json({ error: 'Student not found.' });
      if (!enforceAdminBatchScope(sess, st.batchId, res, 'update student')) return;

      const {
        status,
        batchId,
        fullName,
        fatherName,
        studentPhone,
        guardianPhone,
        enrolledCourses,
        msOfficeModules,
        monthlyFeePkr,
        courseDurationMonths,
      } = req.body as {
        status?: 'active' | 'inactive';
        batchId?: BatchId;
        fullName?: string;
        fatherName?: string;
        studentPhone?: string;
        guardianPhone?: string;
        enrolledCourses?: CourseId[];
        msOfficeModules?: MsOfficeSubmodule[];
        monthlyFeePkr?: number;
        courseDurationMonths?: number | null;
      };

      const usr = store.users.find((u) => u.id === st.id);
      if (batchId && batchId !== st.batchId) {
        if (sess.role !== 'super_admin') {
          return res.status(403).json({ error: 'Only Super Admin can transfer students between batches.' });
        }
        st.batchId = batchId;
        if (usr) usr.batchScope = batchId;
      }
      if (fullName?.trim()) {
        st.fullName = fullName.trim();
        if (usr) usr.fullName = st.fullName;
      }
      if (fatherName !== undefined) st.fatherName = fatherName.trim();
      if (studentPhone?.trim()) {
        st.studentPhone = studentPhone.trim();
        if (usr) usr.phone = st.studentPhone;
      }
      if (guardianPhone?.trim()) st.guardianPhone = guardianPhone.trim();
      if (Array.isArray(enrolledCourses) && enrolledCourses.length > 0) st.enrolledCourses = enrolledCourses;
      if (Array.isArray(msOfficeModules)) st.msOfficeModules = msOfficeModules;
      if (monthlyFeePkr !== undefined && Number(monthlyFeePkr) >= 0) {
        const nextFee = Number(monthlyFeePkr);
        const delta = nextFee - st.monthlyFeePkr;
        st.monthlyFeePkr = nextFee;
        st.feesDuePkr = Math.max(0, st.feesDuePkr + delta);
        st.feeStatus = st.feesDuePkr === 0 ? 'Paid' : 'Pending';
      }
      if (courseDurationMonths !== undefined) {
        st.courseDurationMonths = courseDurationMonths ? Number(courseDurationMonths) : null;
      }
      if (status) {
        st.status = status;
        if (usr && usr.passwordHash) usr.status = status;
      }

      const actor = store.users.find((u) => u.id === sess.userId);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: st.batchId,
        action: 'UPDATE_STUDENT',
        details: `Updated profile/enrollment for ${st.fullName} (${st.rollNo}).`,
      });

      res.json({ student: store.buildStudentWithComposite(st) });
    }
  );

  app.post('/api/admin/batch-admins', requireAuth(['super_admin']), (req: AuthedRequest, res) => {
    const { fullName, username, email, phone, batchScope } = req.body as {
      fullName?: string;
      username?: string;
      email?: string;
      phone?: string;
      batchScope?: BatchId;
    };
    if (!fullName?.trim() || !username?.trim() || !email?.trim() || !batchScope) {
      return res.status(400).json({ error: 'Full name, username, email, and assigned batch are required.' });
    }
    const existing = store.users.find(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase() || u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (existing) {
      return res.status(409).json({ error: 'Username or email is already in use.' });
    }
    const activeBatchAdmin = store.users.find(
      (u) => u.role === 'batch_admin' && u.batchScope === batchScope && u.status !== 'inactive'
    );
    if (activeBatchAdmin) {
      return res.status(409).json({
        error: `${batchScope} already has an active Batch Admin (${activeBatchAdmin.fullName}). Deactivate or reassign them first.`,
      });
    }

    const id = `usr-batch-${crypto.randomUUID().slice(0, 6)}`;
    store.users.push({
      id,
      username: username.trim(),
      email: email.trim(),
      phone: (phone || '').trim(),
      fullName: fullName.trim(),
      role: 'batch_admin',
      batchScope,
      status: 'pending_activation',
      passwordHash: null,
      mustChangePassword: true,
      activationTokenHash: null,
      activationExpiresAt: null,
    });
    const rawToken = store.createSingleUseActivationToken(id);
    const actor = store.users.find((u) => u.id === req.session!.userId);
    store.appendAuditLog({
      actorId: req.session!.userId,
      actorName: actor?.fullName ?? 'Super Admin',
      actorRole: 'super_admin',
      batchScope,
      action: 'CREATE_BATCH_ADMIN',
      details: `Created scoped Batch Admin ${fullName.trim()} (${username.trim()}) for ${batchScope}.`,
    });

    res.status(201).json({
      batchAdmin: { id, username: username.trim(), fullName: fullName.trim(), email: email.trim(), batchScope, status: 'pending_activation' },
      activationPath: `/admin/login?activate=${rawToken}`,
    });
  });

  app.patch('/api/admin/batch-admins/:id', requireAuth(['super_admin']), (req: AuthedRequest, res) => {
    const target = store.users.find((u) => u.id === req.params.id && u.role === 'batch_admin');
    if (!target) return res.status(404).json({ error: 'Batch Admin account not found.' });
    const { status, batchScope, fullName, phone } = req.body as {
      status?: 'active' | 'inactive';
      batchScope?: BatchId;
      fullName?: string;
      phone?: string;
    };
    if (batchScope && batchScope !== target.batchScope) {
      const conflict = store.users.find(
        (u) => u.id !== target.id && u.role === 'batch_admin' && u.batchScope === batchScope && u.status !== 'inactive'
      );
      if (conflict) {
        return res.status(409).json({ error: `${batchScope} already has an active Batch Admin.` });
      }
      target.batchScope = batchScope;
    }
    if (fullName?.trim()) target.fullName = fullName.trim();
    if (phone !== undefined) target.phone = phone.trim();
    if (status) {
      if (status === 'active' && !target.passwordHash) {
        target.status = 'pending_activation';
      } else {
        target.status = status;
      }
    }
    const actor = store.users.find((u) => u.id === req.session!.userId);
    store.appendAuditLog({
      actorId: req.session!.userId,
      actorName: actor?.fullName ?? 'Super Admin',
      actorRole: 'super_admin',
      batchScope: target.batchScope ?? 'ALL',
      action: 'UPDATE_BATCH_ADMIN',
      details: `Updated Batch Admin ${target.username} (status: ${target.status}, batch: ${target.batchScope}).`,
    });
    res.json({
      batchAdmin: {
        id: target.id,
        username: target.username,
        fullName: target.fullName,
        email: target.email,
        batchScope: target.batchScope,
        status: target.status,
      },
    });
  });

  app.patch(
    '/api/admin/inquiries/:id',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const inq = store.inquiries.find((i) => i.id === req.params.id);
      if (!inq) return res.status(404).json({ error: 'Inquiry not found.' });
      if (!enforceAdminBatchScope(sess, inq.preferredBatch, res, 'update inquiry')) return;
      const { status, internalNotes } = req.body as {
        status?: 'New' | 'Contacted' | 'Converted' | 'Closed' | 'Spam';
        internalNotes?: string;
      };
      if (status) inq.status = status;
      if (internalNotes !== undefined) inq.internalNotes = internalNotes.trim().slice(0, 500);
      const actor = store.users.find((u) => u.id === sess.userId);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: inq.preferredBatch,
        action: 'UPDATE_INQUIRY',
        details: `Marked inquiry from ${inq.fullName} as ${inq.status}.`,
      });
      res.json({ inquiry: inq });
    }
  );

  app.get(
    '/api/admin/attendance',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const batchId = (req.query.batchId as BatchId | undefined) ?? sess.batchScope ?? 'BATCH_1';
      if (!enforceAdminBatchScope(sess, batchId, res, 'view attendance')) return;
      const students = store.students
        .filter((s) => s.batchId === batchId)
        .map((s) => store.buildStudentWithComposite(s));
      const pkt = getPktDateParts(store.getEffectiveNow());
      res.json({
        dateStr: pkt.dateStr,
        batchId,
        batches: sess.role === 'super_admin' ? BATCHES : BATCHES.filter((b) => b.id === sess.batchScope),
        students,
        entries: store.attendanceEntries.filter((e) => e.batchId === batchId),
        holidays: store.holidayDates,
      });
    }
  );

  function parseCheckInLateMinutes(batchId: BatchId, checkInPkt?: string): number | null {
    if (!checkInPkt || !/^\d{1,2}:\d{2}$/.test(checkInPkt.trim())) return null;
    const [hh, mm] = checkInPkt.trim().split(':').map(Number);
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
    const batch = BATCHES.find((b) => b.id === batchId);
    if (!batch) return null;
    const actualMin = hh * 60 + mm;
    return Math.max(0, actualMin - batch.startMin);
  }

  app.post(
    '/api/admin/attendance/mark',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const { studentId, status, lateMinutes, checkInPkt, checkOutPkt, adminNote, dateStr } = req.body as {
        studentId?: string;
        status?: 'Present' | 'Late' | 'Absent' | 'Approved Leave';
        lateMinutes?: number;
        checkInPkt?: string;
        checkOutPkt?: string;
        adminNote?: string;
        dateStr?: string;
      };
      const st = store.students.find((s) => s.id === studentId);
      if (!st) return res.status(404).json({ error: 'Student not found.' });
      if (!enforceAdminBatchScope(sess, st.batchId, res, 'mark attendance')) return;
      if (!status) return res.status(400).json({ error: 'Attendance status is required.' });

      const pkt = getPktDateParts(store.getEffectiveNow());
      const effectiveDate = dateStr?.trim() || pkt.dateStr;
      const computedLateFromCheckIn = parseCheckInLateMinutes(st.batchId, checkInPkt);
      const lm =
        status === 'Late'
          ? Math.max(1, Number(lateMinutes ?? computedLateFromCheckIn ?? 5))
          : 0;
      if (status === 'Present') st.presentDays += 1;
      else if (status === 'Late') {
        st.lateDays += 1;
        st.lateMinutesTotal += lm;
      } else if (status === 'Absent') st.absentDays += 1;
      else if (status === 'Approved Leave') st.approvedLeaveDays += 1;

      const actor = store.users.find((u) => u.id === sess.userId);
      const entry = {
        id: `attd-${crypto.randomUUID().slice(0, 8)}`,
        dateStr: effectiveDate,
        batchId: st.batchId,
        studentId: st.id,
        status,
        checkInPkt: checkInPkt?.trim() || undefined,
        checkOutPkt: checkOutPkt?.trim() || undefined,
        lateMinutes: lm,
        adminNote: adminNote?.trim() || undefined,
        markedBy: actor?.fullName ?? 'Admin',
        updatedAt: new Date().toISOString(),
      };
      store.attendanceEntries.unshift(entry);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: st.batchId,
        action: 'MARK_ATTENDANCE',
        details: `Marked ${st.fullName} (${st.rollNo}) as ${status}${lm ? ` (${lm}m late)` : ''} on ${effectiveDate}.`,
      });
      res.status(201).json({ entry, student: store.buildStudentWithComposite(st) });
    }
  );

  app.post(
    '/api/admin/attendance/bulk',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const { batchId, status, dateStr } = req.body as {
        batchId?: BatchId;
        status?: 'Present' | 'Absent' | 'Approved Leave';
        dateStr?: string;
      };
      const targetBatch = batchId ?? sess.batchScope ?? 'BATCH_1';
      if (!enforceAdminBatchScope(sess, targetBatch, res, 'bulk mark attendance')) return;
      const effectiveStatus = status || 'Present';
      const effectiveDate = dateStr?.trim() || getPktDateParts(store.getEffectiveNow()).dateStr;
      const actor = store.users.find((u) => u.id === sess.userId);
      const activeBatchStudents = store.students.filter(
        (s) => s.batchId === targetBatch && s.status === 'active'
      );
      let markedCount = 0;
      for (const st of activeBatchStudents) {
        const already = store.attendanceEntries.some(
          (e) => e.studentId === st.id && e.dateStr === effectiveDate
        );
        if (already) continue;
        if (effectiveStatus === 'Present') st.presentDays += 1;
        else if (effectiveStatus === 'Absent') st.absentDays += 1;
        else if (effectiveStatus === 'Approved Leave') st.approvedLeaveDays += 1;
        store.attendanceEntries.unshift({
          id: `attd-${crypto.randomUUID().slice(0, 8)}`,
          dateStr: effectiveDate,
          batchId: st.batchId,
          studentId: st.id,
          status: effectiveStatus,
          lateMinutes: 0,
          markedBy: actor?.fullName ?? 'Admin',
          updatedAt: new Date().toISOString(),
        });
        markedCount++;
      }
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: targetBatch,
        action: 'BULK_ATTENDANCE',
        details: `Bulk marked ${markedCount} student(s) in ${targetBatch} as ${effectiveStatus} for ${effectiveDate}.`,
      });
      res.json({ markedCount, dateStr: effectiveDate });
    }
  );

  function cloneStudentAdjusted(
    st: typeof store.students[number],
    oldStatus: AttendanceEntryStatus,
    oldLateMin: number,
    newStatus: AttendanceEntryStatus,
    newLateMin: number
  ) {
    const copy = { ...st };
    if (oldStatus === 'Present') copy.presentDays = Math.max(0, copy.presentDays - 1);
    else if (oldStatus === 'Late') {
      copy.lateDays = Math.max(0, copy.lateDays - 1);
      copy.lateMinutesTotal = Math.max(0, copy.lateMinutesTotal - oldLateMin);
    } else if (oldStatus === 'Absent') copy.absentDays = Math.max(0, copy.absentDays - 1);
    else if (oldStatus === 'Approved Leave') copy.approvedLeaveDays = Math.max(0, copy.approvedLeaveDays - 1);

    if (newStatus === 'Present') copy.presentDays += 1;
    else if (newStatus === 'Late') {
      copy.lateDays += 1;
      copy.lateMinutesTotal += newLateMin;
    } else if (newStatus === 'Absent') copy.absentDays += 1;
    else if (newStatus === 'Approved Leave') copy.approvedLeaveDays += 1;
    return copy;
  }

  type AttendanceEntryStatus = 'Present' | 'Late' | 'Absent' | 'Approved Leave';

  app.post(
    '/api/admin/attendance/recalculate-preview',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const { entryId, newStatus, newLateMinutes } = req.body as {
        entryId?: string;
        newStatus?: AttendanceEntryStatus;
        newLateMinutes?: number;
      };
      const entry = store.attendanceEntries.find((e) => e.id === entryId);
      if (!entry) return res.status(404).json({ error: 'Attendance record not found.' });
      const st = store.students.find((s) => s.id === entry.studentId);
      if (!st) return res.status(404).json({ error: 'Student not found.' });
      if (!enforceAdminBatchScope(sess, st.batchId, res, 'preview attendance recalculation')) return;
      if (!newStatus) return res.status(400).json({ error: 'New status is required.' });

      const lm = newStatus === 'Late' ? Math.max(1, Number(newLateMinutes) || 5) : 0;
      const before = store.buildStudentWithComposite(st);
      const afterStudent = cloneStudentAdjusted(st, entry.status, entry.lateMinutes, newStatus, lm);
      const after = store.buildStudentWithComposite(afterStudent);

      res.json({
        studentName: st.fullName,
        dateStr: entry.dateStr,
        before: {
          status: entry.status,
          lateMinutes: entry.lateMinutes,
          attendancePct: before.attendancePct,
          punctualityPct: before.punctualityPct,
          compositeScore: before.compositeScore,
          masteryBadge: before.masteryBadge,
        },
        after: {
          status: newStatus,
          lateMinutes: lm,
          attendancePct: after.attendancePct,
          punctualityPct: after.punctualityPct,
          compositeScore: after.compositeScore,
          masteryBadge: after.masteryBadge,
        },
      });
    }
  );

  app.patch(
    '/api/admin/attendance/:id',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const entry = store.attendanceEntries.find((e) => e.id === req.params.id);
      if (!entry) return res.status(404).json({ error: 'Attendance record not found.' });
      const st = store.students.find((s) => s.id === entry.studentId);
      if (!st) return res.status(404).json({ error: 'Student not found.' });
      if (!enforceAdminBatchScope(sess, st.batchId, res, 'retroactive attendance edit')) return;

      const { status, lateMinutes, checkInPkt, checkOutPkt, adminNote } = req.body as {
        status?: AttendanceEntryStatus;
        lateMinutes?: number;
        checkInPkt?: string;
        checkOutPkt?: string;
        adminNote?: string;
      };
      if (!status) return res.status(400).json({ error: 'New status is required.' });
      const lm = status === 'Late' ? Math.max(1, Number(lateMinutes) || 5) : 0;
      const prevStatus = entry.status;
      const updated = cloneStudentAdjusted(st, entry.status, entry.lateMinutes, status, lm);
      st.presentDays = updated.presentDays;
      st.lateDays = updated.lateDays;
      st.absentDays = updated.absentDays;
      st.approvedLeaveDays = updated.approvedLeaveDays;
      st.lateMinutesTotal = updated.lateMinutesTotal;

      entry.status = status;
      entry.lateMinutes = lm;
      if (checkInPkt !== undefined) entry.checkInPkt = checkInPkt.trim() || undefined;
      if (checkOutPkt !== undefined) entry.checkOutPkt = checkOutPkt.trim() || undefined;
      if (adminNote !== undefined) entry.adminNote = adminNote.trim() || undefined;
      entry.updatedAt = new Date().toISOString();

      const actor = store.users.find((u) => u.id === sess.userId);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: st.batchId,
        action: 'RETROACTIVE_ATTENDANCE_UPDATE',
        details: `Retroactively changed ${st.fullName} (${entry.dateStr}) from ${prevStatus} to ${status}${adminNote ? ` (${adminNote})` : ''}.`,
      });
      res.json({ entry, student: store.buildStudentWithComposite(st) });
    }
  );

  app.post('/api/admin/holidays', requireAuth(['super_admin']), (req: AuthedRequest, res) => {
    const { dateStr, label } = req.body as { dateStr?: string; label?: string };
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return res.status(400).json({ error: 'Provide holiday date in YYYY-MM-DD format.' });
    }
    if (!store.holidayDates.includes(dateStr)) store.holidayDates.push(dateStr);
    const actor = store.users.find((u) => u.id === req.session!.userId);
    store.appendAuditLog({
      actorId: req.session!.userId,
      actorName: actor?.fullName ?? 'Super Admin',
      actorRole: 'super_admin',
      batchScope: 'ALL',
      action: 'DECLARE_HOLIDAY',
      details: `Declared holiday ${dateStr}${label ? `: ${label}` : ''}.`,
    });
    res.json({ holidays: store.holidayDates });
  });

  app.delete('/api/admin/holidays/:dateStr', requireAuth(['super_admin']), (req: AuthedRequest, res) => {
    const idx = store.holidayDates.indexOf(req.params.dateStr);
    if (idx === -1) return res.status(404).json({ error: 'Holiday date not found.' });
    store.holidayDates.splice(idx, 1);
    const actor = store.users.find((u) => u.id === req.session!.userId);
    store.appendAuditLog({
      actorId: req.session!.userId,
      actorName: actor?.fullName ?? 'Super Admin',
      actorRole: 'super_admin',
      batchScope: 'ALL',
      action: 'REMOVE_HOLIDAY',
      details: `Removed holiday ${req.params.dateStr}.`,
    });
    res.json({ holidays: store.holidayDates });
  });

  app.get('/api/admin/courses', requireAuth(['super_admin', 'batch_admin']), (req: AuthedRequest, res) => {
    const sess = req.session!;
    res.json({
      courses: store.courseCatalog,
      lectures: store.lectureResources,
      syllabusItems: store.syllabusItems,
      sources: store.sourceResources.filter(
        (s) => sess.role === 'super_admin' || s.batchId === 'ALL' || s.batchId === sess.batchScope
      ),
      announcements: store.announcements.filter(
        (a) => sess.role === 'super_admin' || a.batchId === 'ALL' || a.batchId === sess.batchScope
      ),
    });
  });

  app.post('/api/admin/courses', requireAuth(['super_admin', 'batch_admin']), (_req, res) => {
    return res.status(403).json({
      error: 'Adding an 11th course track is blocked by Academy policy. Only the 10 approved Category A tracks exist.',
    });
  });

  app.patch('/api/admin/courses/:id', requireAuth(['super_admin']), (req: AuthedRequest, res) => {
    const course = store.courseCatalog.find((c) => c.id === req.params.id);
    if (!course) return res.status(404).json({ error: 'Course track not found.' });
    const { shortDesc, overview, syllabusTopics, published } = req.body as {
      shortDesc?: string;
      overview?: string;
      syllabusTopics?: string[];
      published?: boolean;
    };
    if (shortDesc?.trim()) course.shortDesc = shortDesc.trim();
    if (overview?.trim()) course.overview = overview.trim();
    if (Array.isArray(syllabusTopics) && syllabusTopics.length > 0) {
      course.syllabusTopics = syllabusTopics.map((t) => t.trim()).filter(Boolean);
    }
    if (published !== undefined) course.published = Boolean(published);
    const actor = store.users.find((u) => u.id === req.session!.userId);
    store.appendAuditLog({
      actorId: req.session!.userId,
      actorName: actor?.fullName ?? 'Super Admin',
      actorRole: 'super_admin',
      batchScope: 'ALL',
      action: 'UPDATE_COURSE_CATALOG',
      details: `Updated course track "${course.title}" (published: ${course.published}).`,
    });
    res.json({ course });
  });

  app.post(
    '/api/admin/courses/lectures',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const { courseId, submodule, title, summary, externalVideoUrl } = req.body as {
        courseId?: CourseId;
        submodule?: MsOfficeSubmodule;
        title?: string;
        summary?: string;
        externalVideoUrl?: string;
      };
      if (!courseId || !title?.trim() || !summary?.trim()) {
        return res.status(400).json({ error: 'Course track, lecture title, and summary are required.' });
      }
      const checkedUrl = validateSafeExternalUrl(externalVideoUrl || 'https://www.instagram.com/reel/DP6IeyxlHhW/');
      if (!checkedUrl) {
        return res.status(400).json({ error: 'Provide a valid http/https external video URL.' });
      }
      const lecture = {
        id: `lec-${crypto.randomUUID().slice(0, 8)}`,
        courseId,
        submodule,
        title: title.trim(),
        dateStr: getPktDateParts(store.getEffectiveNow()).dateStr,
        summary: summary.trim(),
        externalVideoUrl: checkedUrl,
      };
      store.lectureResources.unshift(lecture);
      res.status(201).json({ lecture });
    }
  );

  app.post('/api/admin/syllabus', requireAuth(['super_admin', 'batch_admin']), (req: AuthedRequest, res) => {
    const { courseId, submodule, title, description, sortOrder } = req.body as {
      courseId?: CourseId;
      submodule?: MsOfficeSubmodule;
      title?: string;
      description?: string;
      sortOrder?: number;
    };
    if (!courseId || !title?.trim() || !description?.trim()) {
      return res.status(400).json({ error: 'Course, module title, and description are required.' });
    }
    const item = {
      id: `syl-${crypto.randomUUID().slice(0, 8)}`,
      courseId,
      submodule: courseId === 'ms-office' ? submodule : undefined,
      sortOrder: Math.max(1, Number(sortOrder) || store.syllabusItems.length + 1),
      title: title.trim(),
      description: description.trim(),
      published: true,
    };
    store.syllabusItems.push(item);
    res.status(201).json({ item });
  });

  app.delete('/api/admin/syllabus/:id', requireAuth(['super_admin']), (req: AuthedRequest, res) => {
    const idx = store.syllabusItems.findIndex((s) => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Syllabus item not found.' });
    store.syllabusItems.splice(idx, 1);
    res.json({ ok: true });
  });

  app.post('/api/admin/sources', requireAuth(['super_admin', 'batch_admin']), (req: AuthedRequest, res) => {
    const sess = req.session!;
    const { courseId, submodule, batchId, title, resourceType, externalUrl, fileName, fileBase64, description } =
      req.body as {
        courseId?: CourseId;
        submodule?: MsOfficeSubmodule;
        batchId?: BatchId | 'ALL';
        title?: string;
        resourceType?: 'pdf' | 'document' | 'prompt_file' | 'external_link';
        externalUrl?: string;
        fileName?: string;
        fileBase64?: string;
        description?: string;
      };
    if (!courseId || !title?.trim() || !resourceType) {
      return res.status(400).json({ error: 'Course, title, and resource type are required.' });
    }
    const targetBatch = batchId || (sess.role === 'batch_admin' ? sess.batchScope! : 'ALL');
    if (targetBatch !== 'ALL' && !enforceAdminBatchScope(sess, targetBatch, res, 'upload source resource')) {
      return;
    }
    let checkedUrl: string | undefined;
    let sizeBytes = 0;
    if (resourceType === 'external_link') {
      const safe = validateSafeExternalUrl(externalUrl || '');
      if (!safe) return res.status(400).json({ error: 'Provide a valid http/https external URL.' });
      checkedUrl = safe;
    } else if (fileBase64) {
      if (resourceType === 'pdf') {
        const inspected = inspectMagicBytes(fileBase64);
        if (!inspected || inspected.mime !== 'application/pdf') {
          return res.status(400).json({ error: 'Invalid PDF file. Magic bytes check failed.' });
        }
        sizeBytes = inspected.bytes;
      } else {
        const cleaned = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;
        sizeBytes = Buffer.from(cleaned, 'base64').length;
      }
      if (sizeBytes > 10 * 1024 * 1024) {
        return res.status(413).json({ error: 'Source file exceeds 10 MB cap.' });
      }
    }

    const src = {
      id: `src-${crypto.randomUUID().slice(0, 8)}`,
      courseId,
      submodule: courseId === 'ms-office' ? submodule : undefined,
      batchId: targetBatch,
      title: title.trim(),
      resourceType,
      fileName: fileName?.trim() || undefined,
      externalUrl: checkedUrl,
      sizeBytes: sizeBytes || undefined,
      description: (description || '').trim(),
      createdAt: new Date().toISOString(),
    };
    store.sourceResources.unshift(src);
    res.status(201).json({ source: src });
  });

  app.delete('/api/admin/sources/:id', requireAuth(['super_admin', 'batch_admin']), (req: AuthedRequest, res) => {
    const sess = req.session!;
    const idx = store.sourceResources.findIndex((s) => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Resource not found.' });
    const src = store.sourceResources[idx];
    if (src.batchId !== 'ALL' && !enforceAdminBatchScope(sess, src.batchId, res, 'delete source')) return;
    if (src.batchId === 'ALL' && sess.role !== 'super_admin') {
      return res.status(403).json({ error: 'Only Super Admin can delete Academy-wide sources.' });
    }
    store.sourceResources.splice(idx, 1);
    res.json({ ok: true });
  });

  app.post('/api/admin/announcements', requireAuth(['super_admin', 'batch_admin']), (req: AuthedRequest, res) => {
    const sess = req.session!;
    const { title, body, batchId, pinned } = req.body as {
      title?: string;
      body?: string;
      batchId?: BatchId | 'ALL';
      pinned?: boolean;
    };
    if (!title?.trim() || !body?.trim()) {
      return res.status(400).json({ error: 'Announcement title and body are required.' });
    }
    const targetBatch = batchId || (sess.role === 'batch_admin' ? sess.batchScope! : 'ALL');
    if (targetBatch === 'ALL' && sess.role !== 'super_admin') {
      return res.status(403).json({ error: 'Batch Admins can only publish announcements for their own batch.' });
    }
    if (targetBatch !== 'ALL' && !enforceAdminBatchScope(sess, targetBatch, res, 'create announcement')) {
      return;
    }
    const announcement = {
      id: `ann-${crypto.randomUUID().slice(0, 8)}`,
      title: title.trim(),
      body: body.trim(),
      batchId: targetBatch,
      pinned: Boolean(pinned),
      createdAt: new Date().toISOString(),
    };
    store.announcements.unshift(announcement);
    res.status(201).json({ announcement });
  });

  app.delete('/api/admin/announcements/:id', requireAuth(['super_admin', 'batch_admin']), (req: AuthedRequest, res) => {
    const sess = req.session!;
    const idx = store.announcements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Announcement not found.' });
    const ann = store.announcements[idx];
    if (ann.batchId === 'ALL' && sess.role !== 'super_admin') {
      return res.status(403).json({ error: 'Only Super Admin can delete Academy-wide announcements.' });
    }
    if (ann.batchId !== 'ALL' && !enforceAdminBatchScope(sess, ann.batchId, res, 'delete announcement')) return;
    store.announcements.splice(idx, 1);
    res.json({ ok: true });
  });

  app.get('/api/admin/diaries', requireAuth(['super_admin', 'batch_admin']), (req: AuthedRequest, res) => {
    const sess = req.session!;
    const scopedIds = new Set(getScopedStudents(sess).map((s) => s.id));
    const list = store.diarySubmissions
      .filter((d) => scopedIds.has(d.studentId))
      .map((d) => {
        const st = store.students.find((s) => s.id === d.studentId);
        return {
          ...d,
          studentName: st?.fullName ?? 'Student',
          rollNo: st?.rollNo ?? '',
          batchId: st?.batchId ?? 'BATCH_1',
        };
      });
    res.json({ diaries: list });
  });

  app.patch('/api/admin/diaries/:id', requireAuth(['super_admin', 'batch_admin']), (req: AuthedRequest, res) => {
    const sess = req.session!;
    const entry = store.diarySubmissions.find((d) => d.id === req.params.id);
    if (!entry) return res.status(404).json({ error: 'Diary submission not found.' });
    const st = store.students.find((s) => s.id === entry.studentId);
    if (st && !enforceAdminBatchScope(sess, st.batchId, res, 'moderate diary')) return;
    const { reviewStatus, moderationNote } = req.body as {
      reviewStatus?: 'Pending Review' | 'Approved' | 'Needs Revision' | 'Deleted';
      moderationNote?: string;
    };
    if (reviewStatus) entry.reviewStatus = reviewStatus;
    if (moderationNote !== undefined) entry.moderationNote = moderationNote.trim();
    const actor = store.users.find((u) => u.id === sess.userId);
    store.appendAuditLog({
      actorId: sess.userId,
      actorName: actor?.fullName ?? 'Admin',
      actorRole: sess.role,
      batchScope: st?.batchId ?? 'ALL',
      action: 'MODERATE_DIARY',
      details: `Moderated diary ${entry.id} for ${st?.fullName ?? entry.studentId} -> ${entry.reviewStatus}.`,
    });
    res.json({ diary: entry });
  });

  app.get(
    '/api/admin/assessments',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const tests = store.dailyTests.filter((t) => sess.role === 'super_admin' || t.batchId === sess.batchScope);
      const leaderboard = store.getUnifiedLeaderboard(sess.batchScope ?? undefined);
      const scopedIds = new Set(getScopedStudents(sess).map((s) => s.id));
      const attempts = store.dailyTestAttempts
        .filter((a) => scopedIds.has(a.studentId))
        .map((a) => {
          const st = store.students.find((s) => s.id === a.studentId);
          return {
            ...a,
            studentName: st?.fullName ?? 'Student',
            rollNo: st?.rollNo ?? '',
            batchId: st?.batchId ?? 'BATCH_1',
          };
        });
      res.json({ tests, leaderboard, attempts, courses: store.courseCatalog });
    }
  );

  app.post(
    '/api/admin/assessments/daily-test',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const { batchId, courseId, title, questions } = req.body as {
        batchId?: BatchId;
        courseId?: CourseId;
        title?: string;
        questions?: DailyTestQuestion[];
      };
      if (!batchId || !courseId || !title?.trim()) {
        return res.status(400).json({ error: 'Batch, course, and test title are required.' });
      }
      if (!enforceAdminBatchScope(sess, batchId, res, 'create daily test')) return;
      if (!Array.isArray(questions) || questions.length < 20 || questions.length > 40) {
        return res.status(400).json({
          error: `Daily Lecture Tests must include between 20 and 40 MCQs (received ${Array.isArray(questions) ? questions.length : 0}).`,
        });
      }
      const normalizedQuestions: DailyTestQuestion[] = questions.map((q, idx) => ({
        id: q.id || `q${idx + 1}`,
        prompt: String(q.prompt || '').trim(),
        options: Array.isArray(q.options) ? q.options.map((o) => String(o).trim()) : [],
        correctIndex: Math.max(0, Math.min((q.options?.length || 1) - 1, Number(q.correctIndex) || 0)),
      }));
      if (normalizedQuestions.some((q) => !q.prompt || q.options.length < 2)) {
        return res.status(400).json({ error: 'Every MCQ requires a non-empty prompt and at least 2 options.' });
      }

      const todayStr = getPktDateParts(store.getEffectiveNow()).dateStr;
      const newTest = {
        id: `test-${crypto.randomUUID().slice(0, 6)}`,
        batchId,
        courseId,
        dateStr: todayStr,
        lectureSourceDate: getPreviousInstructionalDay(todayStr, store.holidayDates),
        title: title.trim(),
        questions: normalizedQuestions,
      };
      store.dailyTests.unshift(newTest);
      const actor = store.users.find((u) => u.id === sess.userId);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: batchId,
        action: 'CREATE_DAILY_TEST',
        details: `Created ${normalizedQuestions.length}-MCQ Daily Lecture Test "${newTest.title}" for ${batchId}.`,
      });
      res.status(201).json({ test: newTest });
    }
  );

  app.get(
    '/api/admin/fees',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const students = getScopedStudents(sess);
      const transactions = store.feeTransactions.filter(
        (t) => sess.role === 'super_admin' || t.batchId === sess.batchScope
      );
      const feeInstallments = store.feeInstallments.filter(
        (i) => sess.role === 'super_admin' || i.batchId === sess.batchScope
      );
      res.json({ students, transactions, feeInstallments });
    }
  );

  app.post(
    '/api/admin/fees/record',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const { studentId, amountPkr, monthLabel, method } = req.body as {
        studentId?: string;
        amountPkr?: number;
        monthLabel?: string;
        method?: 'Cash' | 'Bank Transfer' | 'JazzCash / EasyPaisa';
      };
      const st = store.students.find((s) => s.id === studentId);
      if (!st) return res.status(404).json({ error: 'Student not found.' });
      if (!enforceAdminBatchScope(sess, st.batchId, res, 'record fee payment')) return;

      const amt = Math.max(1, Number(amountPkr) || 0);
      st.feesPaidPkr += amt;
      st.feesDuePkr = Math.max(0, st.feesDuePkr - amt);
      st.feeStatus = st.feesDuePkr === 0 ? 'Paid' : 'Pending';

      const actor = store.users.find((u) => u.id === sess.userId);
      const tx: FeeTransaction = {
        id: `fee-${crypto.randomUUID().slice(0, 8)}`,
        receiptNo: `IBA-RCPT-${Date.now().toString().slice(-6)}`,
        studentId: st.id,
        batchId: st.batchId,
        amountPkr: amt,
        monthLabel: monthLabel?.trim() || 'December 2026',
        method: method || 'Cash',
        recordedBy: actor?.fullName ?? 'Admin',
        paidAt: new Date().toISOString(),
        status: 'Recorded',
      };
      store.feeTransactions.unshift(tx);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: st.batchId,
        action: 'RECORD_FEE_PAYMENT',
        details: `Recorded manual PKR payment Rs.${amt}/- for ${st.fullName} (${tx.receiptNo}).`,
      });
      res.status(201).json({ transaction: tx, student: st });
    }
  );

  app.post(
    '/api/admin/fees/installments',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const { studentId, periodLabel, dueDate, amountDuePkr } = req.body as {
        studentId?: string;
        periodLabel?: string;
        dueDate?: string;
        amountDuePkr?: number;
      };
      const st = store.students.find((s) => s.id === studentId);
      if (!st) return res.status(404).json({ error: 'Student not found.' });
      if (!enforceAdminBatchScope(sess, st.batchId, res, 'create fee installment')) return;
      const amt = Math.max(1, Number(amountDuePkr) || 0);
      if (!periodLabel?.trim() || !dueDate?.trim() || amt <= 0) {
        return res.status(400).json({ error: 'Student, period label, due date, and positive PKR amount are required.' });
      }
      const inst = {
        id: `inst-${crypto.randomUUID().slice(0, 8)}`,
        studentId: st.id,
        batchId: st.batchId,
        periodLabel: periodLabel.trim(),
        dueDate: dueDate.trim(),
        amountDuePkr: amt,
        status: 'Pending' as const,
      };
      store.feeInstallments.unshift(inst);
      st.feesDuePkr += amt;
      st.feeStatus = 'Pending';
      const actor = store.users.find((u) => u.id === sess.userId);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: st.batchId,
        action: 'CREATE_FEE_INSTALLMENT',
        details: `Scheduled installment Rs.${amt}/- (${inst.periodLabel}) for ${st.fullName}.`,
      });
      res.status(201).json({ installment: inst, student: st });
    }
  );

  app.patch(
    '/api/admin/fees/:txId',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const tx = store.feeTransactions.find((t) => t.id === req.params.txId);
      if (!tx) return res.status(404).json({ error: 'Fee transaction not found.' });
      if (!enforceAdminBatchScope(sess, tx.batchId, res, 'void fee transaction')) return;
      if (tx.status === 'Voided') {
        return res.status(409).json({ error: 'This fee transaction is already voided.' });
      }
      const { voidReason } = req.body as { voidReason?: string };
      if (!voidReason || voidReason.trim().length < 4) {
        return res.status(400).json({ error: 'A clear void reason (at least 4 characters) is mandatory for audit integrity.' });
      }
      const actor = store.users.find((u) => u.id === sess.userId);
      tx.status = 'Voided';
      tx.voidReason = voidReason.trim();
      tx.voidedBy = actor?.fullName ?? 'Admin';
      tx.voidedAt = new Date().toISOString();

      const st = store.students.find((s) => s.id === tx.studentId);
      if (st) {
        st.feesPaidPkr = Math.max(0, st.feesPaidPkr - tx.amountPkr);
        st.feesDuePkr += tx.amountPkr;
        st.feeStatus = st.feesDuePkr === 0 ? 'Paid' : 'Pending';
      }
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: tx.batchId,
        action: 'VOID_FEE_TRANSACTION',
        details: `Voided receipt ${tx.receiptNo} (Rs.${tx.amountPkr}/-) — Reason: ${tx.voidReason}.`,
      });
      res.json({ transaction: tx, student: st });
    }
  );

  app.get(
    '/api/admin/fees/receipt/:txId',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const tx = store.feeTransactions.find((t) => t.id === req.params.txId);
      if (!tx) return res.status(404).json({ error: 'Receipt not found.' });
      if (!enforceAdminBatchScope(sess, tx.batchId, res, 'download fee receipt')) return;
      const st = store.students.find((s) => s.id === tx.studentId);
      const pdf = buildPdfDocument({
        title: `The Inspire Business Academy Sadiqabad — Official Receipt (${tx.status})`,
        subtitle: `Receipt No: ${tx.receiptNo} | Issued: ${tx.paidAt.slice(0, 10)}`,
        lines: [
          `Student: ${st?.fullName ?? tx.studentId} (${st?.rollNo ?? ''})`,
          `Batch: ${tx.batchId}`,
          `Billing Month: ${tx.monthLabel}`,
          `Amount Received: Rs.${tx.amountPkr}/-`,
          `Payment Method: ${tx.method}`,
          `Status: ${tx.status}${tx.voidReason ? ` (${tx.voidReason})` : ''}`,
          `Recorded By: ${tx.recordedBy}`,
          `Current Balance Due: Rs.${st?.feesDuePkr ?? 0}/-`,
        ],
        footer: 'Main Street, Mehrabad, Shimla Point (843F+42G), Sadiqabad | +92 309 3534289',
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${tx.receiptNo}.pdf"`);
      res.send(pdf);
    }
  );

  function buildReportLines(params: {
    reportType: string;
    batchId: BatchId;
    fromDate: string;
    toDate: string;
    scopedStudents: Array<ReturnType<typeof store.buildStudentWithComposite>>;
    targetStudent?: ReturnType<typeof store.buildStudentWithComposite>;
  }) {
    const { reportType, batchId, fromDate, toDate, scopedStudents, targetStudent } = params;
    const lines: string[] = [
      `Template: ${reportType.toUpperCase()}`,
      `Scope: ${batchId} | Date Range: ${fromDate} to ${toDate}`,
      `Generated PKT: ${getPktDateParts(store.getEffectiveNow()).formattedDate} ${getPktDateParts(store.getEffectiveNow()).formattedTime}`,
      '',
    ];
    if ((reportType === 'weekly-student' || reportType.includes('student')) && targetStudent) {
      lines.push(
        `Student: ${targetStudent.fullName} (${targetStudent.rollNo})`,
        `Composite Score: ${targetStudent.compositeScore} / 100 | Badge: ${targetStudent.masteryBadge}`,
        `English Typing: ${targetStudent.englishWpm} WPM (${targetStudent.englishAccuracy}%)`,
        `Urdu Typing: ${targetStudent.urduWpm} WPM (${targetStudent.urduAccuracy}%)`,
        `Daily Test Avg: ${targetStudent.dailyTestAvgPct}% | Diary: ${targetStudent.diaryCompletionPct}%`,
        `Attendance: ${targetStudent.attendancePct}% | Late Mins: ${targetStudent.lateMinutesTotal}`,
        `Fee Due: Rs.${targetStudent.feesDuePkr}/- (${targetStudent.feeStatus})`
      );
    } else if (reportType === 'fees') {
      const txs = store.feeTransactions.filter(
        (t) => t.batchId === batchId && t.paidAt.slice(0, 10) >= fromDate && t.paidAt.slice(0, 10) <= toDate
      );
      lines.push(`Fee Transactions in Window (${fromDate}..${toDate}): ${txs.length}`);
      for (const t of txs) {
        lines.push(`- ${t.receiptNo}: Rs.${t.amountPkr}/- (${t.method}) [${t.status}]`);
      }
      for (const s of scopedStudents) {
        lines.push(`- ${s.rollNo} ${s.fullName}: Paid Rs.${s.feesPaidPkr}/- | Due Rs.${s.feesDuePkr}/- (${s.feeStatus})`);
      }
    } else if (reportType === 'typing') {
      for (const s of scopedStudents) {
        lines.push(
          `- ${s.rollNo} ${s.fullName}: EN ${s.englishWpm} WPM (${s.englishAccuracy}%) | UR ${s.urduWpm} WPM (${s.urduAccuracy}%) | Level ${s.typingCourseLevel}`
        );
      }
    } else if (reportType === 'attendance') {
      for (const s of scopedStudents) {
        lines.push(
          `- ${s.rollNo} ${s.fullName}: Att ${s.attendancePct}% (P:${s.presentDays} L:${s.lateDays} A:${s.absentDays} Leave:${s.approvedLeaveDays}) | Late ${s.lateMinutesTotal}m`
        );
      }
    } else if (reportType === 'daily-tests') {
      const batchAttempts = store.dailyTestAttempts.filter((a) => {
        const st = store.students.find((x) => x.id === a.studentId);
        return st?.batchId === batchId;
      });
      lines.push(`Daily Test Attempts Logged: ${batchAttempts.length}`);
      for (const s of scopedStudents) {
        lines.push(`- ${s.rollNo} ${s.fullName}: Daily Test Avg ${s.dailyTestAvgPct}%`);
      }
    } else if (reportType === 'certificates') {
      const certs = store.certificates.filter((c) => c.batchId === batchId);
      lines.push(`Certificates Issued in ${batchId}: ${certs.length}`);
      for (const c of certs) {
        lines.push(`- ${c.studentName}: ${c.credentialTitle} (${c.issueDate}) [${c.status}] Hint:${c.codeHint}`);
      }
    } else {
      lines.push(`Enrolled Students in ${batchId}: ${scopedStudents.length}`);
      for (const s of scopedStudents) {
        lines.push(
          `- ${s.rollNo} ${s.fullName}: Score ${s.compositeScore} (${s.masteryBadge}) | Att ${s.attendancePct}% | Fee Due Rs.${s.feesDuePkr}/-`
        );
      }
    }
    return lines;
  }

  app.get(
    '/api/admin/reports/preview',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const allScoped = getScopedStudents(sess).map((s) => store.buildStudentWithComposite(s));
      const reportType = (req.query.reportType as string) || 'daily-batch';
      const batchId = (req.query.batchId as BatchId | undefined) ?? sess.batchScope ?? 'BATCH_1';
      if (req.query.batchId && !enforceAdminBatchScope(sess, batchId, res, 'preview report')) return;
      const todayStr = getPktDateParts(store.getEffectiveNow()).dateStr;
      const fromDate = (req.query.fromDate as string) || getPreviousInstructionalDay(todayStr, store.holidayDates);
      const toDate = (req.query.toDate as string) || todayStr;
      const batchStudents = allScoped.filter((s) => s.batchId === batchId);
      const studentId = (req.query.studentId as string) || batchStudents[0]?.id || allScoped[0]?.id;
      const targetStudent = allScoped.find((s) => s.id === studentId) ?? batchStudents[0];

      const lines = buildReportLines({
        reportType,
        batchId,
        fromDate,
        toDate,
        scopedStudents: batchStudents,
        targetStudent,
      });

      res.json({
        reportType,
        batchId,
        fromDate,
        toDate,
        students: allScoped,
        targetStudent,
        previewLines: lines,
      });
    }
  );

  app.get(
    '/api/admin/reports/pdf',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const reportType = (req.query.reportType as string) || 'daily-batch';
      const batchId = (req.query.batchId as BatchId | undefined) ?? sess.batchScope ?? 'BATCH_1';
      if (!enforceAdminBatchScope(sess, batchId, res, 'download PDF report')) return;
      const todayStr = getPktDateParts(store.getEffectiveNow()).dateStr;
      const fromDate = (req.query.fromDate as string) || getPreviousInstructionalDay(todayStr, store.holidayDates);
      const toDate = (req.query.toDate as string) || todayStr;

      const scoped = getScopedStudents(sess)
        .filter((s) => s.batchId === batchId)
        .map((s) => store.buildStudentWithComposite(s));
      const studentId = req.query.studentId as string | undefined;
      const targetStudent = studentId ? scoped.find((s) => s.id === studentId) : scoped[0];

      const lines = buildReportLines({
        reportType,
        batchId,
        fromDate,
        toDate,
        scopedStudents: scoped,
        targetStudent,
      });

      const pdf = buildPdfDocument({
        title: `The Inspire Business Academy Sadiqabad — ${reportType.toUpperCase()}`,
        subtitle: `Prepared by ${store.siteSettings.certificateSignatory} Administration | PKT Official Record`,
        lines,
        footer: 'Main Street, Mehrabad, Shimla Point (843F+42G), Sadiqabad | +92 309 3534289',
      });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="iba-${reportType}-${batchId}.pdf"`);
      res.send(pdf);
    }
  );

  app.post(
    '/api/admin/reports/whatsapp',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const { studentId, reportType, customNote, overridePhone } = req.body as {
        studentId?: string;
        reportType?: string;
        customNote?: string;
        overridePhone?: string;
      };
      const st = store.students.find((s) => s.id === studentId);
      if (!st) return res.status(404).json({ error: 'Student not found.' });
      if (!enforceAdminBatchScope(sess, st.batchId, res, 'prepare WhatsApp summary')) return;

      const rawPhone = (overridePhone || st.guardianPhone || '').trim();
      const cleanPhone = rawPhone.replace(/[^0-9]/g, '');
      if (cleanPhone.length < 10 || cleanPhone.length > 15) {
        return res.status(400).json({
          error: `Student ${st.fullName} does not have a valid guardian WhatsApp number on file. Update the guardian phone number before preparing WhatsApp sharing.`,
        });
      }

      const enriched = store.buildStudentWithComposite(st);
      const text = [
        `Assalamu Alaikum,`,
        `Academy Progress Report (${reportType || 'Weekly'}) — The Inspire Business Academy Sadiqabad`,
        `Student: ${enriched.fullName} (${enriched.rollNo})`,
        `Batch: ${enriched.batchId}`,
        `Composite Score: ${enriched.compositeScore}/100 (${enriched.masteryBadge})`,
        `Attendance: ${enriched.attendancePct}% | Tests Avg: ${enriched.dailyTestAvgPct}%`,
        `Typing: EN ${enriched.englishWpm} WPM | UR ${enriched.urduWpm} WPM`,
        `Fee Balance Due: Rs.${enriched.feesDuePkr}/-`,
        customNote ? `Note: ${customNote}` : '',
        `(Official PDF report attached manually by Academy Administration.)`,
      ]
        .filter(Boolean)
        .join('\n');

      res.json({
        waUrl: `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`,
        guardianPhone: rawPhone,
        prefilledText: text,
        manualAttachmentReminder:
          'Download the PDF report first, open the pre-filled WhatsApp chat, attach the PDF manually, and press Send.',
      });
    }
  );

  app.get(
    '/api/admin/content',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const scopedStudents = getScopedStudents(sess);
      const scopedIds = new Set(scopedStudents.map((s) => s.id));
      res.json({
        testimonials: store.testimonials.filter((t) => sess.role === 'super_admin' || t.batchId === sess.batchScope),
        certificates: store.certificates.filter((c) => sess.role === 'super_admin' || c.batchId === sess.batchScope),
        showcaseItems: store.portfolioItems.filter((p) => scopedIds.has(p.studentId)),
        showcaseAwards: store.showcaseAwards.filter((a) => sess.role === 'super_admin' || a.batchId === sess.batchScope),
        blogArticles: store.blogArticles,
        siteSettings: store.siteSettings,
        students: scopedStudents,
        sampleVerifyCode: store.sampleVerifyCode,
      });
    }
  );

  app.post(
    '/api/admin/testimonials',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const { studentName, batchId, courseTitle, quote, publishNow } = req.body as {
        studentName?: string;
        batchId?: BatchId;
        courseTitle?: string;
        quote?: string;
        publishNow?: boolean;
      };
      if (!studentName?.trim() || !batchId || !courseTitle?.trim() || !quote?.trim()) {
        return res.status(400).json({ error: 'Student name, batch, course, and genuine testimonial quote are required.' });
      }
      if (!enforceAdminBatchScope(sess, batchId, res, 'create testimonial')) return;

      const record = {
        id: `testi-${crypto.randomUUID().slice(0, 8)}`,
        studentName: studentName.trim(),
        batchId,
        courseTitle: courseTitle.trim(),
        quote: quote.trim().slice(0, 500),
        status: publishNow ? ('Published' as const) : ('Approved' as const),
        createdAt: new Date().toISOString(),
      };
      store.testimonials.unshift(record);
      res.status(201).json({ testimonial: record });
    }
  );

  app.patch(
    '/api/admin/testimonials/:id',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const record = store.testimonials.find((t) => t.id === req.params.id);
      if (!record) return res.status(404).json({ error: 'Testimonial not found.' });
      if (!enforceAdminBatchScope(sess, record.batchId, res, 'update testimonial')) return;
      const { status } = req.body as { status?: 'Pending' | 'Approved' | 'Published' | 'Rejected' };
      if (status) record.status = status;
      res.json({ testimonial: record });
    }
  );

  app.post(
    '/api/admin/certificates',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const { studentId, credentialTitle } = req.body as { studentId?: string; credentialTitle?: string };
      const st = store.students.find((s) => s.id === studentId);
      if (!st || !credentialTitle?.trim()) {
        return res.status(400).json({ error: 'Student and credential title are required.' });
      }
      if (!enforceAdminBatchScope(sess, st.batchId, res, 'issue certificate')) return;

      const rawCode = `IBA-${crypto.randomUUID().toUpperCase().slice(0, 18)}`;
      const cert = {
        id: `cert-${crypto.randomUUID().slice(0, 8)}`,
        studentId: st.id,
        studentName: st.fullName,
        batchId: st.batchId,
        credentialTitle: credentialTitle.trim(),
        issueDate: getPktDateParts(store.getEffectiveNow()).dateStr,
        signatoryName: store.siteSettings.certificateSignatory,
        codeHash: hashToken(rawCode),
        codeHint: rawCode.slice(-6),
        status: 'Valid' as const,
      };
      store.certificates.unshift(cert);
      const actor = store.users.find((u) => u.id === sess.userId);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: st.batchId,
        action: 'ISSUE_CERTIFICATE',
        details: `Issued verified certificate (${cert.codeHint}) to ${st.fullName}.`,
      });
      res.status(201).json({ certificate: cert, verificationCode: rawCode });
    }
  );

  app.patch(
    '/api/admin/certificates/:id/revoke',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const cert = store.certificates.find((c) => c.id === req.params.id);
      if (!cert) return res.status(404).json({ error: 'Certificate not found.' });
      if (!enforceAdminBatchScope(sess, cert.batchId, res, 'revoke certificate')) return;
      const { revocationReason } = req.body as { revocationReason?: string };
      if (!revocationReason || revocationReason.trim().length < 4) {
        return res.status(400).json({ error: 'Provide a clear revocation reason (at least 4 characters).' });
      }
      cert.status = 'Revoked';
      cert.revocationReason = revocationReason.trim();
      cert.revokedAt = new Date().toISOString();
      const actor = store.users.find((u) => u.id === sess.userId);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: cert.batchId,
        action: 'REVOKE_CERTIFICATE',
        details: `Revoked certificate (${cert.codeHint}) for ${cert.studentName} — Reason: ${cert.revocationReason}.`,
      });
      res.json({ certificate: cert });
    }
  );

  app.get(
    '/api/admin/certificates/:id/pdf',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const cert = store.certificates.find((c) => c.id === req.params.id);
      if (!cert) return res.status(404).json({ error: 'Certificate not found.' });
      if (!enforceAdminBatchScope(sess, cert.batchId, res, 'download certificate PDF')) return;
      const st = store.students.find((s) => s.id === cert.studentId);
      const pdf = buildPdfDocument({
        title: `The Inspire Business Academy Sadiqabad — Certificate (${cert.status})`,
        subtitle: `Issued ${cert.issueDate} | Code Hint: ****-${cert.codeHint}`,
        lines: [
          `Awarded To: ${cert.studentName}`,
          `Roll No: ${st?.rollNo ?? ''} | Batch: ${cert.batchId}`,
          `Credential: ${cert.credentialTitle}`,
          `Signatory: ${cert.signatoryName} (${store.siteSettings.signatoryRole})`,
          `Status: ${cert.status}${cert.revocationReason ? ` (${cert.revocationReason})` : ''}`,
        ],
        footer: 'Main Street, Mehrabad, Shimla Point (843F+42G), Sadiqabad | +92 309 3534289',
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="cert-${cert.id}.pdf"`);
      res.send(pdf);
    }
  );

  app.patch(
    '/api/admin/showcase/:id',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const item = store.portfolioItems.find((p) => p.id === req.params.id);
      if (!item) return res.status(404).json({ error: 'Portfolio item not found.' });
      const st = store.students.find((s) => s.id === item.studentId);
      if (st && !enforceAdminBatchScope(sess, st.batchId, res, 'moderate showcase item')) return;
      if (!item.consentToShowcase) {
        return res.status(403).json({ error: 'Cannot publish portfolio item without student consent.' });
      }
      const { adminShowcaseStatus } = req.body as {
        adminShowcaseStatus?: 'Private' | 'Pending Approval' | 'Published';
      };
      if (adminShowcaseStatus) item.adminShowcaseStatus = adminShowcaseStatus;
      res.json({ item });
    }
  );

  app.post(
    '/api/admin/showcase-awards',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const { awardType, studentId, periodLabel, overrideReason } = req.body as {
        awardType?: 'student_of_week' | 'student_of_month';
        studentId?: string;
        periodLabel?: string;
        overrideReason?: string;
      };
      if (!awardType || !studentId || !periodLabel?.trim()) {
        return res.status(400).json({ error: 'Award type, student, and period label are required.' });
      }
      const st = store.students.find((s) => s.id === studentId);
      if (!st) return res.status(404).json({ error: 'Student not found.' });
      if (!enforceAdminBatchScope(sess, st.batchId, res, 'publish showcase award')) return;
      if (!st.portfolioConsent && !overrideReason?.trim()) {
        return res.status(403).json({
          error: 'Student has not enabled public showcase consent. Super Admin override reason is required.',
        });
      }
      if (!st.portfolioConsent && sess.role !== 'super_admin') {
        return res.status(403).json({ error: 'Only Super Admin may override showcase consent.' });
      }
      const enriched = store.buildStudentWithComposite(st);
      const award = {
        id: `awd-${crypto.randomUUID().slice(0, 8)}`,
        awardType,
        studentId: st.id,
        studentName: st.fullName,
        batchId: st.batchId,
        compositeScore: enriched.compositeScore,
        masteryBadge: enriched.masteryBadge,
        periodLabel: periodLabel.trim(),
        overrideReason: overrideReason?.trim() || undefined,
        publishedAt: new Date().toISOString(),
      };
      store.showcaseAwards.unshift(award);
      const actor = store.users.find((u) => u.id === sess.userId);
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: st.batchId,
        action: 'PUBLISH_SHOWCASE_AWARD',
        details: `Published ${awardType} for ${st.fullName} (${award.periodLabel}).`,
      });
      res.status(201).json({ award });
    }
  );

  app.post('/api/admin/blog', requireAuth(['super_admin']), (req: AuthedRequest, res) => {
    const { title, titleUr, category, courseId, summary, summaryUr, readTime } = req.body as {
      title?: string;
      titleUr?: string;
      category?: string;
      courseId?: CourseId;
      summary?: string;
      summaryUr?: string;
      readTime?: string;
    };
    if (!title?.trim() || !courseId || !summary?.trim()) {
      return res.status(400).json({ error: 'Title, course track, and summary are required.' });
    }
    const slug = title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const article = {
      id: `blog-${crypto.randomUUID().slice(0, 8)}`,
      slug: `${slug}-${crypto.randomUUID().slice(0, 4)}`,
      title: title.trim(),
      titleUr: (titleUr || title).trim(),
      category: (category || 'Academy Guide').trim(),
      courseId,
      summary: summary.trim(),
      summaryUr: (summaryUr || summary).trim(),
      readTime: (readTime || '4 min read').trim(),
      publishedAt: getPktDateParts(store.getEffectiveNow()).dateStr,
    };
    store.blogArticles.unshift(article);
    res.status(201).json({ article });
  });

  app.delete('/api/admin/blog/:id', requireAuth(['super_admin']), (req: AuthedRequest, res) => {
    const idx = store.blogArticles.findIndex((b) => b.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Article not found.' });
    store.blogArticles.splice(idx, 1);
    res.json({ ok: true });
  });

  app.patch('/api/admin/site-settings', requireAuth(['super_admin']), (req: AuthedRequest, res) => {
    const { heroTagline, heroHeading, heroSubheading, announcementBanner, certificateSignatory, signatoryRole } =
      req.body as Partial<typeof store.siteSettings>;
    if (heroTagline?.trim()) store.siteSettings.heroTagline = heroTagline.trim();
    if (heroHeading?.trim()) store.siteSettings.heroHeading = heroHeading.trim();
    if (heroSubheading?.trim()) store.siteSettings.heroSubheading = heroSubheading.trim();
    if (announcementBanner?.trim()) store.siteSettings.announcementBanner = announcementBanner.trim();
    if (certificateSignatory?.trim()) store.siteSettings.certificateSignatory = certificateSignatory.trim();
    if (signatoryRole?.trim()) store.siteSettings.signatoryRole = signatoryRole.trim();
    const actor = store.users.find((u) => u.id === req.session!.userId);
    store.appendAuditLog({
      actorId: req.session!.userId,
      actorName: actor?.fullName ?? 'Super Admin',
      actorRole: 'super_admin',
      batchScope: 'ALL',
      action: 'UPDATE_SITE_SETTINGS',
      details: 'Updated Academy homepage copy and signatory metadata.',
    });
    res.json({ siteSettings: store.siteSettings });
  });

  app.get('/api/admin/ai', requireAuth(['super_admin', 'batch_admin']), (req: AuthedRequest, res) => {
    const sess = req.session!;
    const proposals = store.aiProposals.filter(
      (p) => sess.role === 'super_admin' || p.actorBatchScope === sess.batchScope
    );
    res.json({ proposals });
  });

  app.post('/api/admin/ai', requireAuth(['super_admin', 'batch_admin']), async (req: AuthedRequest, res) => {
    const sess = req.session!;
    const { instruction } = req.body as { instruction?: string };
    if (!instruction?.trim()) {
      return res.status(400).json({ error: 'Enter an instruction for the AI Admin Assistant.' });
    }
    const scopedStudents = getScopedStudents(sess).map((s) => {
      const w = store.buildStudentWithComposite(s);
      return {
        id: s.id,
        rollNo: s.rollNo,
        fullName: s.fullName,
        batchId: s.batchId,
        feesDuePkr: s.feesDuePkr,
        attendancePct: w.attendancePct,
        compositeScore: w.compositeScore,
      };
    });
    const contextSnapshot = JSON.stringify({
      students: scopedStudents,
      pendingTestimonials: store.testimonials.filter((t) => t.status === 'Pending').length,
      overdueAccounts: scopedStudents.filter((s) => s.feesDuePkr > 0).length,
      todayPkt: getPktDateParts(store.getEffectiveNow()).dateStr,
    });

    try {
      const draft = await generateAdminAiProposal({
        instruction: instruction.trim(),
        actorRole: sess.role as 'super_admin' | 'batch_admin',
        actorBatchScope: sess.batchScope,
        contextSnapshot,
      });

      if (draft.targetBatchId && sess.role === 'batch_admin' && draft.targetBatchId !== sess.batchScope) {
        return res.status(403).json({
          error: `Proposed action targets ${draft.targetBatchId}, outside your ${sess.batchScope} scope.`,
        });
      }
      if (draft.actionType === 'ASSIGN_BATCH' && sess.role !== 'super_admin') {
        return res.status(403).json({ error: 'Batch Admin accounts cannot execute batch transfers.' });
      }

      const proposal = {
        id: `aip-${crypto.randomUUID().slice(0, 8)}`,
        createdAt: new Date().toISOString(),
        actorId: sess.userId,
        actorRole: sess.role as 'super_admin' | 'batch_admin',
        actorBatchScope: sess.batchScope,
        instruction: instruction.trim(),
        draft,
        status: 'pending' as const,
      };
      store.aiProposals.unshift(proposal);
      res.status(201).json({ proposal });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI service error';
      res.status(503).json({ error: msg });
    }
  });

  app.post(
    '/api/admin/ai/approve',
    requireAuth(['super_admin', 'batch_admin']),
    (req: AuthedRequest, res) => {
      const sess = req.session!;
      const { proposalId, confirmSensitive } = req.body as {
        proposalId?: string;
        confirmSensitive?: boolean;
      };
      const proposal = store.aiProposals.find((p) => p.id === proposalId);
      if (!proposal) return res.status(404).json({ error: 'AI proposal not found.' });
      if (proposal.status !== 'pending') {
        return res.status(409).json({ error: 'Proposal has already been processed.' });
      }
      if (proposal.draft.targetBatchId && !enforceAdminBatchScope(sess, proposal.draft.targetBatchId, res, 'approve AI proposal')) {
        return;
      }
      if (proposal.draft.sensitive && !confirmSensitive) {
        return res.status(400).json({ error: 'Sensitive action confirmation checkbox is required before applying.' });
      }

      const actor = store.users.find((u) => u.id === sess.userId);
      const d = proposal.draft;
      let verificationCodeOnce: string | undefined;

      if (d.actionType === 'RECORD_FEE_PAYMENT' && d.targetStudentId) {
        const st = store.students.find((s) => s.id === d.targetStudentId);
        if (st && enforceAdminBatchScope(sess, st.batchId, res, 'AI fee payment')) {
          const amt = Math.max(1, Number(d.payload.amountPkr) || st.feesDuePkr || 1000);
          st.feesPaidPkr += amt;
          st.feesDuePkr = Math.max(0, st.feesDuePkr - amt);
          st.feeStatus = st.feesDuePkr === 0 ? 'Paid' : 'Pending';
          store.feeTransactions.unshift({
            id: `fee-${crypto.randomUUID().slice(0, 8)}`,
            receiptNo: `IBA-AI-${Date.now().toString().slice(-5)}`,
            studentId: st.id,
            batchId: st.batchId,
            amountPkr: amt,
            monthLabel: String(d.payload.monthLabel || 'December 2026'),
            method: 'Cash',
            recordedBy: `${actor?.fullName ?? 'Admin'} (via AI Proposal)`,
            paidAt: new Date().toISOString(),
            status: 'Recorded',
          });
        }
      } else if (d.actionType === 'CREATE_ANNOUNCEMENT') {
        store.announcements.unshift({
          id: `ann-${crypto.randomUUID().slice(0, 8)}`,
          title: String(d.payload.title || 'Academy Notice'),
          body: String(d.payload.body || d.summary),
          batchId: d.targetBatchId || sess.batchScope || 'ALL',
          pinned: true,
          createdAt: new Date().toISOString(),
        });
      } else if (d.actionType === 'MARK_ATTENDANCE' && d.targetStudentId) {
        const st = store.students.find((s) => s.id === d.targetStudentId);
        if (st && enforceAdminBatchScope(sess, st.batchId, res, 'AI attendance')) {
          const nextStatus = (String(d.payload.status || 'Present') as AttendanceEntryStatus);
          if (nextStatus === 'Late') {
            st.lateDays += 1;
            st.lateMinutesTotal += 5;
          } else if (nextStatus === 'Absent') st.absentDays += 1;
          else if (nextStatus === 'Approved Leave') st.approvedLeaveDays += 1;
          else st.presentDays += 1;
          store.attendanceEntries.unshift({
            id: `attd-${crypto.randomUUID().slice(0, 8)}`,
            dateStr: getPktDateParts(store.getEffectiveNow()).dateStr,
            batchId: st.batchId,
            studentId: st.id,
            status: nextStatus,
            lateMinutes: nextStatus === 'Late' ? 5 : 0,
            markedBy: `${actor?.fullName ?? 'Admin'} (via AI)`,
            updatedAt: new Date().toISOString(),
          });
        }
      } else if (d.actionType === 'ASSIGN_BATCH' && d.targetStudentId) {
        if (sess.role !== 'super_admin') {
          return res.status(403).json({ error: 'Only Super Admin can transfer students between batches.' });
        }
        const st = store.students.find((s) => s.id === d.targetStudentId);
        const destBatch = (String(d.payload.batchId || d.targetBatchId || '') as BatchId);
        if (st && destBatch) {
          st.batchId = destBatch;
          const usr = store.users.find((u) => u.id === st.id);
          if (usr) usr.batchScope = destBatch;
        }
      } else if (d.actionType === 'ISSUE_CERTIFICATE' && d.targetStudentId) {
        const st = store.students.find((s) => s.id === d.targetStudentId);
        if (st && enforceAdminBatchScope(sess, st.batchId, res, 'AI issue certificate')) {
          const rawCode = `IBA-${crypto.randomUUID().toUpperCase().slice(0, 18)}`;
          verificationCodeOnce = rawCode;
          store.certificates.unshift({
            id: `cert-${crypto.randomUUID().slice(0, 8)}`,
            studentId: st.id,
            studentName: st.fullName,
            batchId: st.batchId,
            credentialTitle: String(d.payload.credentialTitle || 'Digital Skills Excellence Certificate'),
            issueDate: getPktDateParts(store.getEffectiveNow()).dateStr,
            signatoryName: store.siteSettings.certificateSignatory,
            codeHash: hashToken(rawCode),
            codeHint: rawCode.slice(-6),
            status: 'Valid',
          });
        }
      } else if (d.actionType === 'APPROVE_TESTIMONIAL') {
        const tId = String(d.payload.testimonialId || '');
        const rec = store.testimonials.find((t) => t.id === tId);
        if (rec && enforceAdminBatchScope(sess, rec.batchId, res, 'AI approve testimonial')) {
          rec.status = 'Published';
        }
      } else if (d.actionType === 'CREATE_DAILY_TEST') {
        const targetBatch = d.targetBatchId || sess.batchScope || 'BATCH_1';
        if (enforceAdminBatchScope(sess, targetBatch, res, 'AI create daily test')) {
          const todayStr = getPktDateParts(store.getEffectiveNow()).dateStr;
          const baseQuestions = store.dailyTests[0]?.questions ?? [];
          if (baseQuestions.length >= 20) {
            store.dailyTests.unshift({
              id: `test-${crypto.randomUUID().slice(0, 6)}`,
              batchId: targetBatch,
              courseId: 'ms-office',
              dateStr: todayStr,
              lectureSourceDate: getPreviousInstructionalDay(todayStr, store.holidayDates),
              title: String(d.payload.title || 'AI-Drafted Daily Lecture Test (20 MCQs)'),
              questions: baseQuestions.map((q) => ({ ...q, options: [...q.options] })),
            });
          }
        }
      }

      proposal.status = 'approved';
      store.appendAuditLog({
        actorId: sess.userId,
        actorName: actor?.fullName ?? 'Admin',
        actorRole: sess.role,
        batchScope: d.targetBatchId ?? sess.batchScope ?? 'ALL',
        action: `AI_APPROVED_${d.actionType}`,
        details: d.summary,
      });

      res.json({ proposal, ...(verificationCodeOnce ? { verificationCodeOnce } : {}) });
    }
  );

  app.post('/api/admin/ai/reject', requireAuth(['super_admin', 'batch_admin']), (req: AuthedRequest, res) => {
    const { proposalId } = req.body as { proposalId?: string };
    const proposal = store.aiProposals.find((p) => p.id === proposalId);
    if (!proposal) return res.status(404).json({ error: 'Proposal not found.' });
    proposal.status = 'rejected';
    res.json({ proposal });
  });

  return { app, store };
}

async function startServer() {
  const { app } = createApp();
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

// Start HTTP listener only when run directly (not imported in unit tests)
const isDirectRun =
  process.argv[1] &&
  (process.argv[1].endsWith('server.ts') || process.argv[1].endsWith('server.js'));
if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
