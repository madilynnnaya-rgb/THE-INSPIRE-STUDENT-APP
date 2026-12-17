import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  computeTypingMetrics,
  type BatchClassState,
  type DailyTypingEligibility,
  type PktDateParts,
} from '../../domain/academy';
import { StudentLayout } from '../../layouts/StudentLayout';

interface EnrichedStudent {
  id: string;
  rollNo: string;
  fullName: string;
  batchId: string;
  enrolledCourses: string[];
  msOfficeModules: string[];
  englishWpm: number;
  englishAccuracy: number;
  urduWpm: number;
  urduAccuracy: number;
  dailyTestAvgPct: number;
  diaryCompletionPct: number;
  attendancePct: number;
  lateMinutesTotal: number;
  completedCatARounds: number[];
  catAQualifyingLessons: number;
  typingCourseLevel: number;
  compositeScore: number;
  compositeBreakdown: {
    total: number;
    typingComponent: number;
    testsAndDiaryComponent: number;
    attendanceAndPunctualityComponent: number;
  };
  masteryBadge: string;
  isSampleDemo: boolean;
  feesDuePkr: number;
  feeStatus: string;
}

interface TypingSession {
  id: string;
  dateStr: string;
  language: 'en' | 'ur';
  activeSeconds: number;
  wpm: number;
  accuracyPct: number;
  disconnectCount?: number;
  disconnectTotalSeconds?: number;
  qualified: boolean;
}

const URDU_TOP_KEYS = [
  { ur: 'ق', en: 'Q' },
  { ur: 'و', en: 'W' },
  { ur: 'ع', en: 'E' },
  { ur: 'ر', en: 'R' },
  { ur: 'ت', en: 'T' },
  { ur: 'ے', en: 'Y' },
  { ur: 'ی', en: 'U' },
  { ur: 'ہ', en: 'I' },
  { ur: 'پ', en: 'P' },
];

const URDU_HOME_KEYS = [
  { ur: 'ا', en: 'A', bump: false },
  { ur: 'س', en: 'S', bump: false },
  { ur: 'د', en: 'D', bump: false },
  { ur: 'ف', en: 'F', bump: true },
  { ur: 'گ', en: 'G', bump: false },
  { ur: 'ح', en: 'H', bump: false },
  { ur: 'ج', en: 'J', bump: true },
  { ur: 'ک', en: 'K', bump: false },
  { ur: 'ل', en: 'L', bump: false },
];

/* ==================== SCREEN 09: STUDENT DASHBOARD ==================== */
export const StudentDashboardPage: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<{
    student: EnrichedStudent;
    pkt: PktDateParts;
    classState: BatchClassState;
    typingEligibility: DailyTypingEligibility;
    completedTodayTyping: TypingSession | null;
    todayTest: {
      id: string;
      title: string;
      questionCount: number;
      lectureSourceDate: string;
      attempted: boolean;
      attemptScorePct: number | null;
    } | null;
    diarySubmittedToday: boolean;
    announcements: Array<{ id: string; title: string; body: string }>;
    upcomingHolidays: string[];
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/student/dashboard')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load dashboard.'));
  }, [apiFetch]);

  const greetingTitle = data?.student.fullName
    ? `Assalamu Alaikum, ${data.student.fullName}`
    : `Assalamu Alaikum, ${user?.fullName ?? 'Student'}`;

  return (
    <StudentLayout title={greetingTitle}>
      {error && (
        <div className="bg-danger-soft border border-danger/30 text-on-danger-soft rounded-xl p-gutter-md text-body-md">
          {error}
        </div>
      )}

      {!data && !error && (
        <div className="bg-surface border border-border rounded-xl p-gutter-lg text-body-md text-muted">
          {t('Verifying role & session...')}
        </div>
      )}

      {data && (
        <>
          {/* Class Status Banner */}
          <section className="bg-navy text-on-navy rounded-xl p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span
                  className={`px-2.5 py-0.5 rounded-full font-body text-label-sm ${
                    data.classState.isBatchActive
                      ? 'bg-success text-on-success'
                      : 'bg-on-navy/20 text-on-navy'
                  }`}
                >
                  {data.classState.isBatchActive
                    ? t('Class Active Now')
                    : t(data.classState.currentBlock.replace(/_/g, ' '))}
                </span>
                <span className="font-mono text-label-sm text-warm-gold" dir="ltr">
                  {data.classState.batch.label} · {data.classState.batch.timeRangeLabel}
                </span>
              </div>
              <h2 className="font-headline text-headline-md">
                {data.classState.activeBlockInfo
                  ? t(data.classState.activeBlockInfo.title)
                  : t('Daily 2-Hour Batch Schedule')}
              </h2>
              <p className="font-body text-body-md text-on-navy/80">
                {data.todayTest
                  ? `${data.todayTest.title} (${data.todayTest.lectureSourceDate})`
                  : t("Covers yesterday's lecture")}
              </p>
            </div>
            <Link
              to="/student/class"
              className="bg-warm-gold text-on-warm-gold px-gutter-lg py-2.5 rounded-DEFAULT font-body text-label-lg hover:bg-surface transition-colors"
            >
              {t('Open Daily Class Workspace →')}
            </Link>
          </section>

          {/* Today's Action Cards */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            <article className="bg-surface border border-border rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-headline text-label-lg text-navy">{t('Category B Typing')}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-label-sm ${
                    data.typingEligibility.status === 'COMPLETED_TODAY'
                      ? 'bg-success-soft text-on-success-soft'
                      : data.typingEligibility.canStartActiveSession
                        ? 'bg-primary-soft text-on-primary-soft'
                        : 'bg-danger-soft text-on-danger-soft'
                  }`}
                >
                  {data.typingEligibility.status === 'COMPLETED_TODAY'
                    ? t('Completed Today')
                    : data.typingEligibility.canStartActiveSession
                      ? t('Window Open')
                      : t('Locked')}
                </span>
              </div>
              <p className="font-body text-body-md text-muted">
                {data.completedTodayTyping
                  ? `${data.completedTodayTyping.language === 'en' ? 'English' : 'Urdu'} · ${Math.floor(data.completedTodayTyping.activeSeconds / 60)}m active · ${data.completedTodayTyping.wpm} WPM (${data.completedTodayTyping.accuracyPct}%)`
                  : data.typingEligibility.reason}
              </p>
              <Link to="/student/typing-practice" className="font-body text-label-lg text-primary hover:underline">
                {data.typingEligibility.canStartActiveSession
                  ? t('Open Daily Typing →')
                  : t('View Typing History →')}
              </Link>
            </article>

            <article className="bg-surface border border-primary rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-headline text-label-lg text-navy">{t('Daily Lecture Test')}</span>
                <span className="bg-primary-soft text-on-primary-soft px-2.5 py-0.5 rounded-full text-label-sm">
                  {data.todayTest?.attempted ? t('Completed') : t('Window Open')}
                </span>
              </div>
              <p className="font-body text-body-md text-muted">
                {data.todayTest?.attempted
                  ? `Score: ${data.todayTest.attemptScorePct}% · Answer key releases 7:00 PM PKT`
                  : `${data.todayTest?.questionCount ?? 0} MCQs · 25 min server timer · Answer key releases 7:00 PM PKT`}
              </p>
              <Link to="/student/daily-test" className="font-body text-label-lg text-primary hover:underline">
                {data.todayTest?.attempted ? t('View Test Status →') : t('Start Daily Test →')}
              </Link>
            </article>

            <article className="bg-surface border border-border rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-headline text-label-lg text-navy">{t('Daily Diary')}</span>
                <span className="bg-surface-subtle text-navy px-2.5 py-0.5 rounded-full text-label-sm">
                  {data.diarySubmittedToday ? t('Submitted Today') : t('Final 15 min')}
                </span>
              </div>
              <p className="font-body text-body-md text-muted">
                {t('Upload diary photo (max 1.5 MB) & short summary in final 15 min.')}
              </p>
              <Link to="/student/diary" className="font-body text-label-lg text-primary hover:underline">
                {t('Open Daily Diary →')}
              </Link>
            </article>
          </section>

          {/* Holistic Progress + Separate English & Urdu Typing */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-headline-sm text-navy">{t('Holistic Progress & Badges')}</h2>
                <span className="bg-warm-gold text-on-warm-gold px-3 py-1 rounded-full font-body text-label-sm">
                  {data.student.masteryBadge} Tier
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <div className="bg-background border border-border rounded-lg p-gutter-md">
                  <p className="text-label-sm text-muted">{t('Composite Score')}</p>
                  <p className="font-mono text-headline-md text-navy tabular-nums" dir="ltr">
                    {data.student.compositeScore}
                  </p>
                </div>
                <div className="bg-background border border-border rounded-lg p-gutter-md">
                  <p className="text-label-sm text-muted">{t('Typing Level (Cat A)')}</p>
                  <p className="font-headline text-label-lg text-primary">
                    Level {data.student.typingCourseLevel}
                  </p>
                  <p className="text-label-sm text-muted" dir="ltr">
                    {data.student.catAQualifyingLessons} lessons
                  </p>
                </div>
                <div className="bg-background border border-border rounded-lg p-gutter-md">
                  <p className="text-label-sm text-muted">{t('Attendance')}</p>
                  <p className="font-mono text-headline-md text-success tabular-nums" dir="ltr">
                    {data.student.attendancePct}%
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-sm border-t border-border">
                <div className="flex items-center justify-between bg-surface-subtle rounded-DEFAULT p-gutter-md">
                  <div>
                    <p className="text-label-sm text-muted">{t('English Typing (50%)')}</p>
                    <p className="font-mono text-label-lg text-navy tabular-nums" dir="ltr">
                      {data.student.englishWpm} WPM · {data.student.englishAccuracy}%
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-primary" aria-hidden="true">
                    keyboard
                  </span>
                </div>
                <div className="flex items-center justify-between bg-surface-subtle rounded-DEFAULT p-gutter-md">
                  <div>
                    <p className="text-label-sm text-muted">{t('Urdu Typing (50%)')}</p>
                    <p className="font-mono text-label-lg text-navy tabular-nums" dir="ltr">
                      {data.student.urduWpm} WPM · {data.student.urduAccuracy}%
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-primary" aria-hidden="true">
                    translate
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-navy">{t('Notices & Holidays')}</h2>
              {data.announcements.slice(0, 2).map((ann) => (
                <div
                  key={ann.id}
                  className="bg-primary-soft/60 border border-primary/20 rounded-lg p-gutter-md flex flex-col gap-1"
                >
                  <span className="text-label-sm text-primary font-semibold">{ann.title}</span>
                  <p className="font-body text-body-md text-navy">{ann.body}</p>
                </div>
              ))}
              <div className="bg-surface-subtle border border-border rounded-lg p-gutter-md flex items-center justify-between">
                <div>
                  <p className="font-headline text-label-lg text-navy">{t('Upcoming Holiday')}</p>
                  <p className="font-mono text-body-md text-muted" dir="ltr">
                    {data.upcomingHolidays[0] ?? 'Sat–Sun Weekly Off'}
                  </p>
                </div>
                <span className="material-symbols-outlined text-primary" aria-hidden="true">
                  event
                </span>
              </div>
            </div>
          </section>
        </>
      )}
    </StudentLayout>
  );
};

/* ==================== SCREEN 10: DAILY CLASS WORKSPACE ==================== */
export const StudentClassPage: React.FC = () => {
  const { apiFetch } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<{
    student: EnrichedStudent;
    pkt: PktDateParts;
    classState: BatchClassState;
    previousInstructionalDay: string;
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/student/class')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load class workspace.'));
  }, [apiFetch]);

  const routeForBlock = (type: string) => {
    if (type === 'TYPING') return '/student/typing-practice';
    if (type === 'DAILY_TEST') return '/student/daily-test';
    if (type === 'LIVE_LECTURE' || type === 'REVISION') return '/student/learning';
    if (type === 'DIARY') return '/student/diary';
    return '/student/attendance';
  };

  return (
    <StudentLayout title="Daily Class Workspace">
      {error && (
        <div className="bg-danger-soft text-on-danger-soft rounded-xl p-gutter-md">{error}</div>
      )}
      {data && (
        <>
          {data.classState.currentBlock === 'WEEKEND_OR_HOLIDAY' && (
            <section className="bg-warning-soft border border-warning rounded-xl p-gutter-lg flex items-start gap-gutter-md text-on-warning-soft">
              <span className="material-symbols-outlined text-[24px] shrink-0" aria-hidden="true">
                event_busy
              </span>
              <div>
                <h2 className="font-headline text-headline-sm">
                  {t('Academy Closed (Weekend / Declared Holiday)')}
                </h2>
                <p className="font-body text-body-md mt-1">
                  Classes run Monday to Friday in Pakistan Standard Time (PKT). Saturdays, Sundays, and declared campus holidays are excluded from attendance and daily test schedules.
                </p>
              </div>
            </section>
          )}

          <section className="bg-navy text-on-navy rounded-xl p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <p className="font-mono text-label-sm text-warm-gold" dir="ltr">
                {data.classState.batch.label} · {data.classState.batch.timeRangeLabel} PKT
              </p>
              <h2 className="font-headline text-headline-md mt-1">
                {data.classState.activeBlockInfo
                  ? t(data.classState.activeBlockInfo.title)
                  : t('2-Hour Batch Structure')}
              </h2>
              <p className="font-body text-body-md text-on-navy/80">
                Previous Instructional Day for Daily Test:{' '}
                <strong className="font-mono">{data.previousInstructionalDay}</strong>
              </p>
            </div>
            <div className="bg-on-navy/10 rounded-lg px-4 py-2 text-right">
              <span className="text-label-sm text-on-navy/75 block">{t('Current PKT Time')}</span>
              <span className="font-mono text-headline-sm text-warm-gold" dir="ltr">
                {data.pkt.formattedTime}
              </span>
            </div>
          </section>

          <section className="flex flex-col gap-gutter-sm">
            {data.classState.blocks.map((blk) => {
              const isActive = data.classState.activeBlockInfo?.index === blk.index;
              const isMaghrib = blk.type === 'MAGHRIB';
              return (
                <article
                  key={blk.index}
                  className={`rounded-xl p-gutter-lg border flex flex-wrap items-center justify-between gap-gutter-md ${
                    isActive
                      ? 'bg-primary-soft/50 border-primary'
                      : isMaghrib
                        ? 'bg-warm-gold-soft/50 border-warm-gold'
                        : 'bg-surface border-border'
                  }`}
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-headline text-headline-sm text-navy">{t(blk.title)}</h3>
                      <span className="bg-surface-subtle border border-border px-2.5 py-0.5 rounded-full font-mono text-label-sm text-muted">
                        {blk.durationMin} min
                      </span>
                      {isActive && (
                        <span className="bg-success text-on-success px-2.5 py-0.5 rounded-full text-label-sm">
                          {t('Active Now')}
                        </span>
                      )}
                    </div>
                    <p className="font-body text-body-md text-muted">
                      {isMaghrib
                        ? t('Reserved 25-minute Maghrib prayer break for Batch 4 (Boys).')
                        : blk.type === 'REVISION'
                          ? t('Guided review before the Daily Lecture Test.')
                          : blk.type === 'TYPING'
                            ? t('Category B mandatory daily typing (12 min active min, alternating EN / Urdu).')
                            : blk.type === 'DAILY_TEST'
                              ? t('Previous instructional day lecture MCQs. Answer keys release after 7:00 PM PKT.')
                              : blk.type === 'LIVE_LECTURE'
                                ? t('Instructor-led live topic & practical demonstration.')
                                : t('Upload daily handwritten diary photo (max 1.5 MB) and lesson summary.')}
                    </p>
                  </div>
                  <Link
                    to={routeForBlock(blk.type)}
                    className="min-h-10 px-4 rounded-DEFAULT bg-primary text-on-primary font-body text-label-lg inline-flex items-center"
                  >
                    {t('Open Module →')}
                  </Link>
                </article>
              );
            })}
          </section>
        </>
      )}
    </StudentLayout>
  );
};

/* ==================== SCREEN 11: DAILY TYPING PRACTICE (CATEGORY B) ==================== */
export const StudentTypingPracticePage: React.FC = () => {
  const { apiFetch } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<{
    pkt: PktDateParts;
    eligibility: DailyTypingEligibility;
    passage: string;
    completedTodayTyping: TypingSession | null;
    activeSession: { id: string; nonce: string; nextSequence: number; typedText: string } | null;
    history: TypingSession[];
  } | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionNonce, setSessionNonce] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [disconnectCount, setDisconnectCount] = useState(0);
  const [disconnectTotalSeconds, setDisconnectTotalSeconds] = useState(0);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'en' | 'ur'>('all');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const offlineStartRef = useRef<number | null>(null);
  const typedRef = useRef('');
  const lastSentTypedRef = useRef('');
  const telemetrySeqRef = useRef(0);
  const lastHeartbeatAtRef = useRef(Date.now());
  const lastKeyActivityRef = useRef(Date.now());
  typedRef.current = typed;

  const loadData = useCallback(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/student/typing-practice')
      .then((res) => {
        setData(res);
        if (res.activeSession) {
          setSessionId(res.activeSession.id);
          setSessionNonce(res.activeSession.nonce);
          telemetrySeqRef.current = res.activeSession.nextSequence - 1;
          lastSentTypedRef.current = res.activeSession.typedText;
          setTyped(res.activeSession.typedText);
          setStarted(true);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load typing session.'));
  }, [apiFetch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const sendTelemetry = useCallback(async (payload: Record<string, unknown>) => {
    if (!sessionId || !sessionNonce) return;
    const sequenceNo = telemetrySeqRef.current + 1;
    await apiFetch('/api/student/typing-practice/telemetry', {
      method: 'POST',
      body: JSON.stringify({ sessionId, nonce: sessionNonce, sequenceNo, ...payload }),
    });
    telemetrySeqRef.current = sequenceNo;
  }, [apiFetch, sessionId, sessionNonce]);

  const flushTelemetry = useCallback(async () => {
    if (!sessionId || !sessionNonce || !navigator.onLine) return;
    const now = Date.now();
    const delta = typedRef.current.slice(lastSentTypedRef.current.length);
    const visible = document.visibilityState === 'visible' && document.hasFocus() && now - lastKeyActivityRef.current <= 10000;
    const elapsed = Math.min(10000, Math.max(0, now - lastHeartbeatAtRef.current));
    await sendTelemetry({
      eventType: 'heartbeat',
      typedDelta: delta,
      activeMs: visible ? elapsed : 0,
      documentVisible: document.visibilityState === 'visible',
      focused: document.hasFocus(),
    });
    lastSentTypedRef.current = typedRef.current;
    lastHeartbeatAtRef.current = now;
  }, [sendTelemetry, sessionId, sessionNonce]);

  useEffect(() => {
    const onOff = () => {
      setDisconnectCount((c) => c + 1);
      offlineStartRef.current = Date.now();
      lastHeartbeatAtRef.current = Date.now();
    };
    const onOn = () => {
      if (offlineStartRef.current) {
        const delta = Math.max(1, Math.round((Date.now() - offlineStartRef.current) / 1000));
        setDisconnectTotalSeconds((s) => s + delta);
        offlineStartRef.current = null;
        void sendTelemetry({ eventType: 'disconnect', durationSeconds: delta }).catch((err) =>
          setError(err instanceof Error ? err.message : 'Could not record the connection interruption.')
        );
      }
    };
    window.addEventListener('offline', onOff);
    window.addEventListener('online', onOn);
    return () => {
      window.removeEventListener('offline', onOff);
      window.removeEventListener('online', onOn);
    };
  }, [sendTelemetry]);

  useEffect(() => {
    if (!started || !sessionId || !sessionNonce) return;
    lastHeartbeatAtRef.current = Date.now();
    const id = window.setInterval(() => {
      void flushTelemetry().catch((err) =>
        setError(err instanceof Error ? err.message : 'Typing telemetry could not be recorded.')
      );
    }, 5000);
    return () => window.clearInterval(id);
  }, [started, sessionId, sessionNonce, flushTelemetry]);

  useEffect(() => {
    if (!started || !data?.eligibility.canStartActiveSession) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible' && document.hasFocus() && navigator.onLine) {
        setActiveSeconds((s) => s + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, data?.eligibility.canStartActiveSession]);

  const ensureActiveSession = useCallback(async () => {
    if (sessionId) return sessionId;
    try {
      const res = await apiFetch<{ sessionId: string; nonce: string }>('/api/student/typing-practice/session', {
        method: 'POST',
      });
      setSessionId(res.sessionId);
      setSessionNonce(res.nonce);
      telemetrySeqRef.current = 0;
      lastSentTypedRef.current = '';
      lastHeartbeatAtRef.current = Date.now();
      return res.sessionId;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not initialize official typing session.');
      return null;
    }
  }, [apiFetch, sessionId]);

  const metrics = useMemo(
    () =>
      computeTypingMetrics({
        targetText: data?.passage ?? '',
        typedText: typed,
        elapsedSeconds: Math.max(1, activeSeconds),
      }),
    [data?.passage, typed, activeSeconds]
  );

  const fmtTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSubmit = async () => {
    if (!data) return;
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      const activeId = sessionId ?? (await ensureActiveSession());
      if (!activeId || !sessionNonce) throw new Error('Official typing session could not be initialized.');
      await flushTelemetry();
      const res = await apiFetch<{ session: TypingSession }>('/api/student/typing-practice/submit', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: activeId,
          nonce: sessionNonce,
          targetText: data.passage,
          typedText: typed,
          activeSeconds: Math.max(10, activeSeconds),
          disconnectCount,
          disconnectTotalSeconds,
        }),
      });
      setFeedback(
        `Session recorded (${res.session.wpm} WPM · ${res.session.accuracyPct}% · ${
          res.session.qualified ? 'Qualifying ≥12m' : 'Under 12m active'
        }).`
      );
      setStarted(false);
      setSessionId(null);
      setSessionNonce(null);
      setTyped('');
      lastSentTypedRef.current = '';
      telemetrySeqRef.current = 0;
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const isLocked = Boolean(data && !data.eligibility.canStartActiveSession);
  const filteredHistory = (data?.history ?? []).filter(
    (h) => historyFilter === 'all' || h.language === historyFilter
  );

  return (
    <StudentLayout title="Daily Typing Practice (Category B)">
      {error && (
        <div className="bg-danger-soft border border-danger text-on-danger-soft rounded-xl p-gutter-md">
          {error}
        </div>
      )}
      {feedback && (
        <div className="bg-success-soft border border-success text-on-success-soft rounded-xl p-gutter-md">
          {feedback}
        </div>
      )}

      {data && (
        <>
          {/* MUTUALLY EXCLUSIVE: Either Locked State OR Active Session Workspace */}
          {isLocked ? (
            <div
              data-testid="typing-lock-card"
              className="bg-danger-soft border border-danger rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-on-danger-soft"
            >
              <div className="flex items-start gap-gutter-md">
                <span className="material-symbols-outlined text-[24px] shrink-0" aria-hidden="true">
                  lock
                </span>
                <div className="flex flex-col gap-1">
                  <p className="font-mono text-label-sm" dir="ltr">
                    {data.eligibility.status}
                  </p>
                  <h2 className="font-headline text-headline-sm">
                    {data.eligibility.status === 'COMPLETED_TODAY'
                      ? t('Completed Today — Official Category B Session Recorded')
                      : t('Session locked — minimum 12-minute active typing period unavailable')}
                  </h2>
                  <p className="font-body text-body-md">{data.eligibility.reason}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md bg-surface rounded-lg p-gutter-md border border-danger/30 text-navy">
                <div>
                  <p className="text-label-sm text-muted">{t('Slot Left')}</p>
                  <p className="font-mono text-headline-sm text-danger tabular-nums" dir="ltr">
                    {fmtTimer(data.eligibility.remainingSlotSeconds)}
                  </p>
                </div>
                <div>
                  <p className="text-label-sm text-muted">{t('Active Time')}</p>
                  <p className="font-mono text-headline-sm text-navy tabular-nums" dir="ltr">
                    {data.completedTodayTyping
                      ? `${fmtTimer(data.completedTodayTyping.activeSeconds)} / 12:00`
                      : '00:00 / 12:00'}
                  </p>
                </div>
                <div>
                  <p className="text-label-sm text-muted">{t('Session Status')}</p>
                  <p className="font-body text-label-lg text-danger">
                    {data.eligibility.status === 'COMPLETED_TODAY'
                      ? t('Completed Today')
                      : t('Locked (No Active Session)')}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div data-testid="typing-active-workspace" className="flex flex-col gap-gutter-lg">
              {/* Session Status & Timer */}
              <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="bg-warm-gold text-on-warm-gold px-2.5 py-0.5 rounded-full text-label-sm">
                      {data.eligibility.language === 'en' ? t("Today's Language: English") : 'آج کی زبان: اردو'}
                    </span>
                    <span className="text-label-sm text-muted">{t('Alternates daily (EN / اردو)')}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-mono text-label-sm ${
                        disconnectCount > 2 || disconnectTotalSeconds > 30
                          ? 'bg-danger-soft text-on-danger-soft'
                          : 'bg-surface-subtle text-navy'
                      }`}
                      dir="ltr"
                    >
                      Disconnects: {disconnectCount}/2 ({disconnectTotalSeconds}s/30s)
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface">
                    {t('Mandatory active typing:')} <strong>{t('12:00 min')}</strong> {t('within 20-min slot.')}
                  </p>
                </div>
                <div className="flex items-center gap-gutter-lg">
                  <div className="text-center">
                    <p className="text-label-sm text-muted">{t('Slot Left')}</p>
                    <p className="font-mono text-headline-sm text-navy tabular-nums" dir="ltr">
                      {fmtTimer(data.eligibility.remainingSlotSeconds)}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-label-sm text-muted">{t('Active Time')}</p>
                    <p className="font-mono text-headline-sm text-primary tabular-nums" dir="ltr">
                      {fmtTimer(activeSeconds)} / 12:00
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-label-sm text-muted">{t('Live Est.')}</p>
                    <p className="font-mono text-headline-sm text-success tabular-nums" dir="ltr">
                      {typed.length ? metrics.wpm : 0} WPM · {metrics.accuracyPct}%
                    </p>
                  </div>
                </div>
              </section>

              {/* Prompt & Typing Input */}
              <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
                <div
                  dir={data.eligibility.language === 'ur' ? 'rtl' : 'ltr'}
                  className={`bg-surface-subtle border border-border rounded-lg p-gutter-md text-body-lg text-navy select-none ${
                    data.eligibility.language === 'ur' ? 'font-urdu leading-loose' : 'font-body'
                  }`}
                >
                  {data.passage}
                </div>
                <textarea
                  rows={3}
                  dir={data.eligibility.language === 'ur' ? 'rtl' : 'ltr'}
                  value={typed}
                  onChange={(e) => {
                    if (!started) {
                      setStarted(true);
                      void ensureActiveSession();
                    }
                    lastKeyActivityRef.current = Date.now();
                    setTyped(e.target.value);
                  }}
                  placeholder={t('Type the passage above...')}
                  className={`w-full rounded-DEFAULT border border-border p-gutter-md text-body-lg ${
                    data.eligibility.language === 'ur' ? 'font-urdu' : 'font-body'
                  }`}
                />

                {/* Visual Keyboard & Home-Row Finger Guide (English QWERTY OR Urdu Phonetic) */}
                <div className="bg-surface-subtle border border-border rounded-lg p-gutter-md flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-headline text-label-sm text-navy">
                      {data.eligibility.language === 'ur'
                        ? t('Urdu Phonetic Keyboard & Home-Row Guide')
                        : t('Visual Keyboard & Home-Row Finger Guide')}
                    </span>
                    <span className="font-body text-label-sm text-muted">
                      {t('Category B Daily Practice (Separate from Category A 10-Round Course)')}
                    </span>
                  </div>

                  {data.eligibility.language === 'ur' ? (
                    <div className="flex flex-col gap-1.5 max-w-xl mx-auto w-full" dir="ltr">
                      <div className="grid grid-cols-9 gap-1 text-center">
                        {URDU_TOP_KEYS.map((k) => (
                          <div
                            key={k.en}
                            className="py-1 rounded bg-surface border border-border flex flex-col items-center"
                          >
                            <span className="font-urdu text-label-lg text-navy leading-tight">{k.ur}</span>
                            <span className="font-mono text-[10px] text-muted">{k.en}</span>
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-9 gap-1 text-center px-2">
                        {URDU_HOME_KEYS.map((k) => (
                          <div
                            key={k.en}
                            className={`py-1 rounded border flex flex-col items-center ${
                              k.bump
                                ? 'bg-warm-gold-soft border-warm-gold text-on-warm-gold-soft font-bold'
                                : 'bg-primary-soft border-primary text-primary'
                            }`}
                          >
                            <span className="font-urdu text-label-lg leading-tight">{k.ur}</span>
                            <span className="font-mono text-[10px]">{k.en}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mx-auto w-1/2 py-1 rounded bg-surface border border-border text-center text-muted text-label-sm">
                        {t('Spacebar (Thumbs)')}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5 font-mono text-label-sm max-w-xl mx-auto w-full" dir="ltr">
                      <div className="grid grid-cols-10 gap-1 text-center">
                        {['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'].map((k) => (
                          <span key={k} className="py-1.5 rounded bg-surface border border-border text-navy">
                            {k}
                          </span>
                        ))}
                      </div>
                      <div className="grid grid-cols-9 gap-1 text-center px-3">
                        {['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'].map((k) => (
                          <span
                            key={k}
                            className={`py-1.5 rounded border font-bold ${
                              k === 'F' || k === 'J'
                                ? 'bg-warm-gold-soft border-warm-gold text-on-warm-gold-soft'
                                : k === 'G' || k === 'H'
                                  ? 'bg-surface border-border text-navy font-normal'
                                  : 'bg-primary-soft border-primary text-primary'
                            }`}
                          >
                            {k}
                          </span>
                        ))}
                      </div>
                      <div className="mx-auto w-1/2 py-1 rounded bg-surface border border-border text-center text-muted">
                        {t('Spacebar (Thumbs)')}
                      </div>
                    </div>
                  )}

                  <p className="font-body text-label-sm text-muted text-center">
                    {t('Rest left fingers on')} <strong>A S D F</strong> {t('and right fingers on')} <strong>J K L ;</strong>{' '}
                    {t('(index fingers on F & J tactile bumps).')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-body text-label-sm text-muted">
                    {t(
                      'Official WPM and accuracy are calculated server-side from validated telemetry. Disconnecting offline (>2 times or >30s) marks the attempt non-qualifying.'
                    )}
                  </p>
                  <button
                    type="button"
                    disabled={submitting || typed.length < 5}
                    onClick={() => void handleSubmit()}
                    className="min-h-[44px] px-gutter-lg bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg hover:bg-navy disabled:opacity-50"
                  >
                    {submitting ? t('Submitting...') : t('Submit Official Session')}
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* Past Session History */}
          <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-headline-sm text-navy">{t('Official Category B History')}</h2>
              <div className="inline-flex gap-1 bg-surface-subtle p-1 rounded-DEFAULT border border-border">
                {(['all', 'en', 'ur'] as const).map((langOpt) => (
                  <button
                    key={langOpt}
                    type="button"
                    onClick={() => setHistoryFilter(langOpt)}
                    className={`px-3 py-1 rounded-sm text-label-sm ${
                      historyFilter === langOpt ? 'bg-primary text-on-primary' : 'text-navy'
                    }`}
                  >
                    {langOpt === 'all' ? t('All') : langOpt === 'en' ? 'English' : 'اردو'}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  className="bg-background border border-border rounded-lg p-gutter-md flex items-center justify-between"
                >
                  <div>
                    <p className="font-headline text-label-lg text-navy">
                      {item.dateStr} · {item.language === 'en' ? 'English' : 'اردو'}
                    </p>
                    <p className="text-label-sm text-muted">
                      {Math.floor(item.activeSeconds / 60)}m active ·{' '}
                      {item.qualified ? 'Qualified ≥12m' : 'Non-qualifying'}
                    </p>
                  </div>
                  <span className="font-mono text-label-lg text-navy tabular-nums" dir="ltr">
                    {item.wpm} WPM · {item.accuracyPct}%
                  </span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </StudentLayout>
  );
};

/* ==================== SCREEN 12: DAILY LECTURE TEST ==================== */
export const StudentDailyTestPage: React.FC = () => {
  const { apiFetch } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<{
    pkt: PktDateParts;
    keysReleased: boolean;
    activeSession: {
      id: string;
      startedAt: string;
      hardDeadline: string;
      remainingSeconds: number | null;
      questionOrder: number[];
      nextSequence: number;
    } | null;
    attempt: {
      id: string;
      scorePct: number;
      correctCount: number;
      totalQuestions: number;
      submittedAt: string;
      tabAwayCount?: number;
      disconnectCount?: number;
      integrityFlags?: string[];
      rankEligible?: boolean;
      answers?: number[];
    } | null;
    test: {
      id: string;
      title: string;
      dateStr: string;
      lectureSourceDate: string;
      questionCount: number;
      questions: Array<{
        id: string;
        prompt: string;
        options: string[];
        correctIndex?: number;
      }>;
    } | null;
  } | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [tabAwayCount, setTabAwayCount] = useState(0);
  const [disconnectCount, setDisconnectCount] = useState(0);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const autoSubmittedRef = useRef(false);
  const testTelemetrySeqRef = useRef(0);
  const testOfflineStartRef = useRef<number | null>(null);

  const loadTest = useCallback(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/student/daily-test')
      .then((res) => {
        setData(res);
        if (res.activeSession) testTelemetrySeqRef.current = res.activeSession.nextSequence - 1;
        if (res.test) {
          setAnswers((prev) =>
            prev.length === res.test!.questions.length
              ? prev
              : new Array(res.test!.questions.length).fill(-1)
          );
        }
        setRemainingSeconds(res.activeSession?.remainingSeconds ?? null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load daily test.'));
  }, [apiFetch]);

  useEffect(() => {
    loadTest();
  }, [loadTest]);

  const sendTestTelemetry = useCallback(async (eventType: 'tab_away' | 'disconnect', durationSeconds = 0) => {
    if (!data?.activeSession) return;
    const sequenceNo = testTelemetrySeqRef.current + 1;
    await apiFetch('/api/student/daily-test/telemetry', {
      method: 'POST',
      body: JSON.stringify({ attemptId: data.activeSession.id, sequenceNo, eventType, durationSeconds }),
    });
    testTelemetrySeqRef.current = sequenceNo;
  }, [apiFetch, data?.activeSession]);

  useEffect(() => {
    if (!data?.activeSession || data.attempt) return;
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        setTabAwayCount((c) => c + 1);
        void sendTestTelemetry('tab_away').catch((err) => setError(err instanceof Error ? err.message : 'Could not record tab-away event.'));
      }
    };
    const onOff = () => {
      setDisconnectCount((c) => c + 1);
      testOfflineStartRef.current = Date.now();
    };
    const onOn = () => {
      if (testOfflineStartRef.current) {
        const duration = Math.max(1, Math.round((Date.now() - testOfflineStartRef.current) / 1000));
        testOfflineStartRef.current = null;
        void sendTestTelemetry('disconnect', duration).catch((err) => setError(err instanceof Error ? err.message : 'Could not record connection interruption.'));
      }
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('offline', onOff);
    window.addEventListener('online', onOn);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('offline', onOff);
      window.removeEventListener('online', onOn);
    };
  }, [data?.activeSession, data?.attempt, sendTestTelemetry]);

  const executeSubmit = useCallback(async () => {
    if (!data?.test || submitting) return;
    setSubmitting(true);
    setShowConfirmModal(false);
    setError('');
    try {
      await apiFetch('/api/student/daily-test/submit', {
        method: 'POST',
        body: JSON.stringify({
          testId: data.test.id,
          answers,
          tabAwayCount,
          disconnectCount,
        }),
      });
      loadTest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit test.');
    } finally {
      setSubmitting(false);
    }
  }, [apiFetch, data?.test, answers, tabAwayCount, disconnectCount, loadTest, submitting]);

  useEffect(() => {
    if (!data?.activeSession || data.attempt || remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void executeSubmit();
      }
      return;
    }
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [data?.activeSession, data?.attempt, remainingSeconds, executeSubmit]);

  const handleStartTest = async () => {
    setStarting(true);
    setError('');
    try {
      await apiFetch('/api/student/daily-test/start', { method: 'POST' });
      loadTest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start timed test.');
    } finally {
      setStarting(false);
    }
  };

  const fmtClock = (sec: number | null) => {
    if (sec === null) return '--:--';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const questionOrder = data?.activeSession?.questionOrder;
  const totalQ = data?.test?.questionCount ?? data?.test?.questions.length ?? 0;
  const origIdx = questionOrder && questionOrder[qIndex] !== undefined ? questionOrder[qIndex] : qIndex;
  const currentQuestion = data?.test?.questions[origIdx];
  const unansweredCount = answers.filter((a) => a === -1).length;

  return (
    <StudentLayout title="Daily Lecture Test">
      {error && (
        <div className="bg-danger-soft text-on-danger-soft rounded-xl p-gutter-md">{error}</div>
      )}

      {data?.test ? (
        <>
          <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <span className="text-label-sm text-primary font-semibold">
                {t('Previous Instructional Day Lecture')} ({data.test.lectureSourceDate})
              </span>
              <h2 className="font-headline text-headline-md text-navy">{data.test.title}</h2>
              <p className="font-body text-body-md text-muted">
                {totalQ} MCQs · {t('25-minute server-controlled attempt · Separate from 10-round typing assessment.')}
              </p>
            </div>
            <div className="flex items-center gap-gutter-sm">
              {data.activeSession && !data.attempt && (
                <span
                  className={`px-3 py-1 rounded-full font-mono text-mono-md tabular-nums ${
                    (remainingSeconds ?? 999) <= 120
                      ? 'bg-danger-soft text-on-danger-soft'
                      : 'bg-primary-soft text-on-primary-soft'
                  }`}
                  dir="ltr"
                >
                  {fmtClock(remainingSeconds)} left
                </span>
              )}
              <span className="bg-surface-subtle border border-border px-3 py-1 rounded-full font-mono text-label-sm text-navy">
                Question {qIndex + 1} of {totalQ}
              </span>
            </div>
          </section>

          {data.attempt ? (
            <section className="bg-success-soft/50 border border-success rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-success text-on-success px-3 py-1 rounded-full text-label-sm">
                    {t('Submitted')}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-label-sm ${
                      data.attempt.rankEligible === false
                        ? 'bg-warning-soft text-on-warning-soft'
                        : 'bg-primary-soft text-on-primary-soft'
                    }`}
                  >
                    {data.attempt.rankEligible === false
                      ? `Flagged (${data.attempt.integrityFlags?.join(', ') || 'Integrity Review'})`
                      : 'Rank Eligible · Clean Session'}
                  </span>
                </div>
                <span className="font-mono text-headline-md text-navy tabular-nums" dir="ltr">
                  Aggregate Score: {data.attempt.correctCount} / {data.attempt.totalQuestions} ({data.attempt.scorePct}%)
                </span>
              </div>

              {!data.keysReleased ? (
                <p className="font-body text-body-md text-on-success-soft">
                  {t('Per-question answer keys remain server-side and will be released after')}{' '}
                  <strong>{t('7:00 PM PKT')}</strong>{' '}
                  {t("when the final batch's daily test window closes.")}
                </p>
              ) : (
                <div className="flex flex-col gap-2 pt-2 border-t border-success/30">
                  <h3 className="font-headline text-label-lg text-navy">
                    {t('Released Answer Key & Your Review (Post-7:00 PM PKT)')}
                  </h3>
                  {data.test.questions.map((q, idx) => {
                    const chosen = data.attempt?.answers?.[idx];
                    const isRight = chosen !== undefined && chosen === q.correctIndex;
                    return (
                      <div key={q.id} className="bg-surface rounded-lg p-3 border border-border text-body-md">
                        <p className="font-semibold text-navy">
                          Q{idx + 1}. {q.prompt}
                        </p>
                        <div className="flex flex-wrap gap-gutter-md mt-1 font-mono text-label-sm">
                          <span className={isRight ? 'text-on-success-soft' : 'text-on-danger-soft'}>
                            Your Answer:{' '}
                            {chosen !== undefined && chosen >= 0 ? q.options[chosen] : 'Unanswered'}
                          </span>
                          <span className="text-on-success-soft">
                            Correct:{' '}
                            {q.correctIndex !== undefined ? q.options[q.correctIndex] : 'Withheld'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : !data.activeSession ? (
            <section className="bg-surface border border-border rounded-xl p-gutter-xl flex flex-col gap-gutter-md items-start">
              <h3 className="font-headline text-headline-sm text-navy">
                {t('Ready to Begin Server-Timed Lecture Test')}
              </h3>
              <p className="font-body text-body-md text-muted">
                This test covers {totalQ} MCQs with a strict server-enforced 25-minute countdown. Questions are shuffled per student, and staying on this tab keeps your attempt rank-eligible.
              </p>
              <button
                type="button"
                disabled={starting}
                onClick={() => void handleStartTest()}
                className="min-h-[44px] px-gutter-lg bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg hover:bg-navy disabled:opacity-50"
              >
                {starting ? t('Starting Session...') : t('Start Daily Lecture Test')}
              </button>
            </section>
          ) : (
            currentQuestion && (
              <div className="flex flex-col gap-gutter-md">
                {(tabAwayCount > 0 || disconnectCount > 0) && (
                  <div className="bg-warning-soft border border-warning text-on-warning-soft rounded-xl p-gutter-md flex items-center gap-2 text-body-md">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      warning
                    </span>
                    <span>
                      Proctoring telemetry noted: Tab switches ({tabAwayCount}) · Offline drops ({disconnectCount}). Stay on this window to remain rank-eligible.
                    </span>
                  </div>
                )}

                {/* Question Jump Palette */}
                <section className="bg-surface border border-border rounded-xl p-gutter-md flex flex-wrap gap-1.5 items-center">
                  <span className="text-label-sm text-muted mr-2">{t('Questions:')}</span>
                  {Array.from({ length: totalQ }, (_, displayPos) => {
                    const targetOrig =
                      questionOrder && questionOrder[displayPos] !== undefined
                        ? questionOrder[displayPos]
                        : displayPos;
                    const answered = answers[targetOrig] !== undefined && answers[targetOrig] !== -1;
                    const isCurrent = displayPos === qIndex;
                    return (
                      <button
                        key={displayPos}
                        type="button"
                        onClick={() => setQIndex(displayPos)}
                        className={`w-8 h-8 rounded-sm font-mono text-label-sm border ${
                          isCurrent
                            ? 'bg-navy text-on-navy border-navy'
                            : answered
                              ? 'bg-primary text-on-primary border-primary'
                              : 'bg-surface-subtle text-navy border-border hover:border-primary'
                        }`}
                      >
                        {displayPos + 1}
                      </button>
                    );
                  })}
                </section>

                <section className="bg-surface border border-border rounded-xl p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
                  <h3 className="font-headline text-headline-sm text-navy">
                    Q{qIndex + 1}. {currentQuestion.prompt}
                  </h3>
                  <div className="flex flex-col gap-gutter-sm">
                    {currentQuestion.options.map((opt, oIdx) => {
                      const checked = answers[origIdx] === oIdx;
                      return (
                        <label
                          key={oIdx}
                          className={`flex items-center gap-gutter-sm p-gutter-md rounded-DEFAULT border cursor-pointer ${
                            checked ? 'border-primary bg-primary-soft/40' : 'border-border hover:border-primary'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${currentQuestion.id}`}
                            checked={checked}
                            onChange={() => {
                              const next = [...answers];
                              next[origIdx] = oIdx;
                              setAnswers(next);
                            }}
                            className="text-primary"
                          />
                          <span className="font-body text-body-lg text-navy">{opt}</span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-gutter-md border-t border-border">
                    <button
                      type="button"
                      disabled={qIndex === 0}
                      onClick={() => setQIndex((i) => Math.max(0, i - 1))}
                      className="px-gutter-md py-2 rounded-DEFAULT border border-border bg-surface text-navy font-body text-label-lg disabled:opacity-50"
                    >
                      {t('Previous')}
                    </button>
                    <div className="flex items-center gap-gutter-sm">
                      {qIndex < totalQ - 1 && (
                        <button
                          type="button"
                          onClick={() => setQIndex((i) => Math.min(totalQ - 1, i + 1))}
                          className="px-gutter-md py-2 rounded-DEFAULT border border-border bg-surface-subtle text-navy font-body text-label-lg"
                        >
                          {t('Next Question')}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => setShowConfirmModal(true)}
                        className="px-gutter-lg py-2 rounded-DEFAULT bg-primary text-on-primary font-body text-label-lg hover:bg-navy disabled:opacity-50"
                      >
                        {submitting ? t('Submitting...') : t('Submit Test')}
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            )
          )}
        </>
      ) : (
        <div className="bg-surface border border-border rounded-xl p-gutter-lg text-muted">
          {t('Loading daily lecture test...')}
        </div>
      )}

      {showConfirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-gutter-md"
        >
          <div className="bg-surface border border-border rounded-xl p-gutter-lg max-w-md w-full flex flex-col gap-gutter-md">
            <h3 className="font-headline text-headline-sm text-navy">Confirm Test Submission</h3>
            <p className="font-body text-body-md text-muted">
              {unansweredCount > 0
                ? `You have ${unansweredCount} unanswered question(s) out of ${totalQ}. Once submitted, your score cannot be changed.`
                : `All ${totalQ} questions answered. Ready to submit your official attempt?`}
            </p>
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 rounded-DEFAULT border border-border text-navy text-label-lg"
              >
                {t('Review Questions')}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void executeSubmit()}
                className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary text-label-lg"
              >
                {t('Confirm Submit')}
              </button>
            </div>
          </div>
        </div>
      )}
    </StudentLayout>
  );
};
