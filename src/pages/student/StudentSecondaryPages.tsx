import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { COURSES, getBatchConfig, type BatchConfig, type CourseTrack } from '../../domain/academy';
import { StudentLayout } from '../../layouts/StudentLayout';
import { uploadMedia } from '../../lib/media';
import { ProtectedMedia } from '../../components/ProtectedMedia';

/* Helper to download binary PDF using Bearer token in memory */
async function downloadProtectedPdf(url: string, filename: string, token: string | null) {
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Unable to download PDF.');
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objUrl);
}

interface CatARoundTask {
  id: string;
  taskNumber: number;
  type: 'typing_drill' | 'mcq' | 'short_typed' | 'long_typed';
  prompt: string;
  options?: string[];
  drillText?: string;
}

/* ==================== SCREEN 13: TYPING COURSE (CATEGORY A 10 ROUNDS) ==================== */
export const StudentTypingCoursePage: React.FC = () => {
  const { apiFetch } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<{
    student: {
      englishWpm: number;
      englishAccuracy: number;
      urduWpm: number;
      urduAccuracy: number;
      typingCourseLevel: number;
      catAQualifyingLessons: number;
      completedCatARounds: number[];
    };
    rounds: Array<{
      roundNumber: number;
      title: string;
      language: 'en' | 'ur';
      questionCount: number;
      completed: boolean;
      unlocked: boolean;
      tasks: CatARoundTask[];
    }>;
  } | null>(null);
  const [activeRound, setActiveRound] = useState<number | null>(null);
  const [taskIdx, setTaskIdx] = useState(0);
  const [responses, setResponses] = useState<
    Record<string, { selectedIndex?: number; answerText?: string }>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/student/typing-course')
      .then(setData)
      .catch((e) => setErr(e instanceof Error ? e.message : 'Unable to load course.'));
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const currentRoundObj = data?.rounds.find((r) => r.roundNumber === activeRound) ?? null;
  const currentTask = currentRoundObj?.tasks[taskIdx] ?? null;

  const startRound = (roundNumber: number) => {
    setActiveRound(roundNumber);
    setTaskIdx(0);
    setResponses({});
    setErr('');
    setMsg('');
  };

  const completeRound = async (roundNumber: number) => {
    if (!currentRoundObj) return;
    setSubmitting(true);
    setErr('');
    setMsg('');
    try {
      const payloadResponses = currentRoundObj.tasks.map((task) => ({
        taskId: task.id,
        selectedIndex: responses[task.id]?.selectedIndex,
        answerText: responses[task.id]?.answerText ?? '',
      }));
      const res = await apiFetch<{ scorePct: number }>('/api/student/typing-course/complete', {
        method: 'POST',
        body: JSON.stringify({
          roundNumber,
          responses: payloadResponses,
        }),
      });
      setMsg(`Round ${roundNumber} passed (${res.scorePct}%)! Next round and milestone updated.`);
      setActiveRound(null);
      setResponses({});
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not complete round.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StudentLayout title="Bilingual Typing Course & 10-Round Levels (Category A)">
      {err && <div className="bg-danger-soft text-on-danger-soft rounded-xl p-gutter-md">{err}</div>}
      {msg && <div className="bg-success-soft text-on-success-soft rounded-xl p-gutter-md">{msg}</div>}

      {data && (
        <>
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="bg-primary-soft text-on-primary-soft px-2.5 py-0.5 rounded-full text-label-sm">
                    {t('Category A Curriculum')}
                  </span>
                  <h2 className="font-headline text-headline-md text-navy mt-1">
                    Typing Level {data.student.typingCourseLevel} ({data.student.catAQualifyingLessons} Lessons)
                  </h2>
                </div>
                <span className="bg-navy text-on-navy px-3 py-1 rounded-full font-mono text-label-sm">
                  Next: Level {data.student.typingCourseLevel + 1} at {(data.student.typingCourseLevel + 1) * 10}
                </span>
              </div>
              <p className="font-body text-body-md text-muted">
                {t(
                  'Milestones are awarded every 10 qualifying completed typing lessons (separate from Bronze/Silver/Gold overall mastery badges). Score >=70% across the 10 round tasks to unlock the next round.'
                )}
              </p>
              <div className="grid grid-cols-3 gap-gutter-sm pt-2">
                <div className="bg-surface-subtle rounded-DEFAULT p-3">
                  <p className="text-label-sm text-muted">{t('English (50%)')}</p>
                  <p className="font-mono text-label-lg text-navy" dir="ltr">
                    {data.student.englishWpm} WPM · {data.student.englishAccuracy}%
                  </p>
                </div>
                <div className="bg-surface-subtle rounded-DEFAULT p-3">
                  <p className="text-label-sm text-muted">{t('Urdu (50%)')}</p>
                  <p className="font-mono text-label-lg text-navy" dir="ltr">
                    {data.student.urduWpm} WPM · {data.student.urduAccuracy}%
                  </p>
                </div>
                <div className="bg-primary-soft rounded-DEFAULT p-3">
                  <p className="text-label-sm text-on-primary-soft">{t('Rounds Done')}</p>
                  <p className="font-mono text-label-lg text-primary" dir="ltr">
                    {data.student.completedCatARounds.length} / 10
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-navy text-on-navy rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-sm">{t('Earned Typing Badges')}</h2>
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: Math.max(1, data.student.typingCourseLevel) }, (_, i) => (
                  <span key={i} className="bg-warm-gold text-on-warm-gold px-3 py-1 rounded-full text-label-sm">
                    Typing Level {i + 1} ({(i + 1) * 10} lessons)
                  </span>
                ))}
              </div>
              <p className="text-label-sm text-on-navy/80">
                {t('Note: Daily Category B practice and Category A 10-round assessments are separate workflows.')}
              </p>
            </div>
          </section>

          {currentRoundObj && currentTask && (
            <section className="bg-surface border-2 border-primary rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-label-sm text-primary font-semibold">
                    {currentRoundObj.title}
                  </span>
                  <h3 className="font-headline text-headline-sm text-navy">
                    Task {currentTask.taskNumber} of {currentRoundObj.tasks.length} ({currentTask.type.replace('_', ' ')})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRound(null)}
                  className="text-label-sm text-muted hover:text-navy"
                >
                  {t('Close')}
                </button>
              </div>

              {/* Task Stepper Pills */}
              <div className="flex flex-wrap gap-1.5">
                {currentRoundObj.tasks.map((tk, idx) => {
                  const ans = responses[tk.id];
                  const filled =
                    tk.type === 'mcq'
                      ? ans?.selectedIndex !== undefined
                      : Boolean(ans?.answerText?.trim());
                  return (
                    <button
                      key={tk.id}
                      type="button"
                      onClick={() => setTaskIdx(idx)}
                      className={`w-8 h-8 rounded-sm font-mono text-label-sm border ${
                        idx === taskIdx
                          ? 'bg-navy text-on-navy border-navy'
                          : filled
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-subtle text-navy border-border'
                      }`}
                    >
                      {tk.taskNumber}
                    </button>
                  );
                })}
              </div>

              <p className="font-body text-body-lg text-navy font-semibold">{currentTask.prompt}</p>

              {currentTask.type === 'typing_drill' && (
                <>
                  <p
                    dir={currentRoundObj.language === 'ur' ? 'rtl' : 'ltr'}
                    className={`bg-surface-subtle rounded-lg p-gutter-md text-body-lg text-navy select-none ${
                      currentRoundObj.language === 'ur' ? 'font-urdu' : ''
                    }`}
                  >
                    {currentTask.drillText}
                  </p>
                  <textarea
                    rows={2}
                    dir={currentRoundObj.language === 'ur' ? 'rtl' : 'ltr'}
                    value={responses[currentTask.id]?.answerText ?? ''}
                    onChange={(e) =>
                      setResponses((prev) => ({
                        ...prev,
                        [currentTask.id]: { answerText: e.target.value },
                      }))
                    }
                    placeholder={t('Type the round drill line above...')}
                    className={`w-full rounded-DEFAULT border border-border p-3 ${
                      currentRoundObj.language === 'ur' ? 'font-urdu' : ''
                    }`}
                  />
                </>
              )}

              {currentTask.type === 'mcq' && currentTask.options && (
                <div className="flex flex-col gap-2">
                  {currentTask.options.map((opt, oIdx) => {
                    const checked = responses[currentTask.id]?.selectedIndex === oIdx;
                    return (
                      <label
                        key={oIdx}
                        className={`flex items-center gap-2 p-3 rounded-DEFAULT border cursor-pointer ${
                          checked ? 'border-primary bg-primary-soft/40' : 'border-border'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`task-${currentTask.id}`}
                          checked={checked}
                          onChange={() =>
                            setResponses((prev) => ({
                              ...prev,
                              [currentTask.id]: { selectedIndex: oIdx },
                            }))
                          }
                        />
                        <span className="text-body-md text-navy">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {currentTask.type === 'short_typed' && (
                <input
                  type="text"
                  value={responses[currentTask.id]?.answerText ?? ''}
                  onChange={(e) =>
                    setResponses((prev) => ({
                      ...prev,
                      [currentTask.id]: { answerText: e.target.value },
                    }))
                  }
                  placeholder={t('Enter exact answer...')}
                  className="min-h-10 rounded-DEFAULT border border-border px-3 text-body-md"
                />
              )}

              {(currentTask.type === 'long_typed' || currentTask.type === 'typing_drill') && (
                <div className="flex flex-col gap-2">
                  {currentTask.drillText && (
                    <div className="rounded-DEFAULT border border-border bg-surface-subtle p-3 text-body-md whitespace-pre-wrap" dir={currentRoundObj.language === 'ur' ? 'rtl' : 'ltr'}>
                      {currentTask.drillText}
                    </div>
                  )}
                  <textarea
                    rows={currentTask.type === 'typing_drill' ? 5 : 4}
                    value={responses[currentTask.id]?.answerText ?? ''}
                    onChange={(e) =>
                      setResponses((prev) => ({
                        ...prev,
                        [currentTask.id]: { answerText: e.target.value },
                      }))
                    }
                    placeholder={t('Type your answer here...')}
                    dir={currentRoundObj.language === 'ur' ? 'rtl' : 'ltr'}
                    className="w-full rounded-DEFAULT border border-border p-3 text-body-md"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  disabled={taskIdx === 0}
                  onClick={() => setTaskIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 rounded-DEFAULT border border-border text-navy text-label-lg disabled:opacity-50"
                >
                  {t('Previous Task')}
                </button>
                <div className="flex items-center gap-2">
                  {taskIdx < currentRoundObj.tasks.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setTaskIdx((i) => Math.min(currentRoundObj.tasks.length - 1, i + 1))}
                      className="px-4 py-2 rounded-DEFAULT border border-border bg-surface-subtle text-navy text-label-lg"
                    >
                      {t('Next Task')}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void completeRound(currentRoundObj.roundNumber)}
                    className="min-h-[44px] px-gutter-lg bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg disabled:opacity-50"
                  >
                    {submitting
                      ? t('Grading...')
                      : `${t('Submit Round')} ${currentRoundObj.roundNumber} (≥70%)`}
                  </button>
                </div>
              </div>
            </section>
          )}

          <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-navy">
              {t('10-Round Progressive Assessment (10 Tasks / Round)')}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-sm">
              {data.rounds.map((r) => (
                <button
                  key={r.roundNumber}
                  type="button"
                  disabled={!r.unlocked}
                  onClick={() => r.unlocked && startRound(r.roundNumber)}
                  className={`text-left rounded-lg p-3 border transition-colors ${
                    r.completed
                      ? 'bg-success-soft/60 border-success'
                      : r.unlocked
                        ? 'bg-primary-soft border-2 border-primary hover:bg-primary-soft/80'
                        : 'bg-surface-subtle border-border opacity-75 cursor-not-allowed'
                  }`}
                >
                  <p className="font-mono text-label-sm text-navy">Round {r.roundNumber}</p>
                  <p className="font-headline text-label-lg text-navy truncate">
                    {r.language === 'en' ? 'English' : 'Urdu'}
                  </p>
                  <span className="text-label-sm text-muted">
                    {r.completed ? t('Completed') : r.unlocked ? t('Unlocked — Start') : t('Locked')}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </StudentLayout>
  );
};

/* ==================== SCREEN 14: LEARNING HUB ==================== */
export const StudentLearningPage: React.FC = () => {
  const { apiFetch } = useAuth();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'syllabus' | 'sources' | 'announcements' | 'archive'>('syllabus');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<{
    courses: CourseTrack[];
    allCourses: CourseTrack[];
    syllabusItems: Array<{
      id: string;
      courseId: string;
      submodule?: string;
      sortOrder: number;
      title: string;
      description: string;
      published: boolean;
    }>;
    sources: Array<{
      id: string;
      title: string;
      courseId: string;
      resourceType: string;
      externalUrl?: string;
      fileName?: string;
      description: string;
      createdAt: string;
    }>;
    announcements: Array<{ id: string; title: string; body: string; batchId: string; createdAt: string }>;
    lectures: Array<{
      id: string;
      courseId: string;
      submodule?: string;
      title: string;
      dateStr: string;
      summary: string;
      externalVideoUrl: string;
    }>;
  } | null>(null);

  useEffect(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/student/learning').then(setData).catch(() => {});
  }, [apiFetch]);

  const q = search.trim().toLowerCase();
  const match = (...fields: Array<string | undefined>) =>
    !q || fields.some((f) => (f ?? '').toLowerCase().includes(q));

  const enrolledCourses = data?.courses.length ? data.courses : COURSES.slice(0, 2);
  const filteredSyllabus = (data?.syllabusItems ?? []).filter((s) =>
    match(s.title, s.description, s.courseId)
  );
  const filteredSources = (data?.sources ?? []).filter((s) =>
    match(s.title, s.courseId, s.resourceType, s.description)
  );
  const filteredAnnouncements = (data?.announcements ?? []).filter((a) =>
    match(a.title, a.body)
  );
  const filteredLectures = (data?.lectures ?? []).filter((l) =>
    match(l.title, l.summary, l.dateStr, l.submodule)
  );

  return (
    <StudentLayout title="Learning Hub (24/7 Access)">
      {/* Tabs & Search matching Stitch code_fb32e6ad.html */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div role="tablist" className="inline-flex flex-wrap gap-1 bg-surface p-1 rounded-DEFAULT border border-border">
          {(
            [
              { id: 'syllabus', label: 'Syllabus Roadmap' },
              { id: 'sources', label: 'Sources & Resources' },
              { id: 'announcements', label: 'Announcements' },
              { id: 'archive', label: 'Lecture Archive' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-sm text-label-sm transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface hover:bg-surface-subtle'
              }`}
            >
              {t(tab.label)}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('Search notes or lectures...')}
          aria-label={t('Search notes or lectures...')}
          className="w-full sm:w-64 min-h-[40px] rounded-DEFAULT border border-border bg-surface px-3 text-body-md"
        />
      </div>

      {activeTab === 'syllabus' && (
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-navy">
            {t('Enrolled Track Syllabus & Modules')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
            {enrolledCourses.map((course) => (
              <article
                key={course.id}
                className="bg-surface-subtle border border-border rounded-lg p-gutter-md flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-headline text-label-lg text-navy">{course.title}</h3>
                  {course.submodules && (
                    <span className="bg-warm-gold-soft text-on-warm-gold-soft px-2 py-0.5 rounded-full text-label-sm">
                      Excel · Word · PowerPoint
                    </span>
                  )}
                </div>
                <p className="font-body text-body-md text-muted">{course.overview}</p>
              </article>
            ))}
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {filteredSyllabus.map((mod) => (
              <div
                key={mod.id}
                className="bg-background rounded-lg p-gutter-md flex flex-wrap items-center justify-between gap-2 border border-border"
              >
                <div>
                  <p className="font-headline text-label-lg text-navy">
                    Module {mod.sortOrder}: {mod.title} {mod.submodule ? `(${mod.submodule})` : ''}
                  </p>
                  <p className="text-body-md text-muted">{mod.description}</p>
                </div>
                <span className="bg-primary-soft text-on-primary-soft px-2.5 py-0.5 rounded-full text-label-sm">
                  {t('Published')}
                </span>
              </div>
            ))}
            {filteredSyllabus.length === 0 && (
              <p className="text-body-md text-muted">{t('No syllabus modules match your search.')}</p>
            )}
          </div>
        </section>
      )}

      {activeTab === 'sources' && (
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-sm text-navy">{t('Admin-Published Study Resources')}</h2>
          {filteredSources.map((src) => (
            <div
              key={src.id}
              className="bg-background border border-border rounded-lg p-gutter-md flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <p className="font-headline text-label-lg text-navy">{src.title}</p>
                <p className="text-label-sm text-muted">
                  Published {src.createdAt.slice(0, 10)} · {src.resourceType} {src.fileName ? `· ${src.fileName}` : ''}
                </p>
                {src.description && <p className="text-body-md text-muted mt-0.5">{src.description}</p>}
              </div>
              {src.externalUrl ? (
                <a
                  href={src.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-DEFAULT bg-primary text-on-primary text-label-sm"
                >
                  {t('Open Resource')}
                </a>
              ) : (
                <Link
                  to="/resources"
                  className="px-3 py-1.5 rounded-DEFAULT bg-surface-subtle border border-border text-navy text-label-sm"
                >
                  {t('Study Guide')}
                </Link>
              )}
            </div>
          ))}
          {filteredSources.length === 0 && (
            <p className="text-body-md text-muted">{t('No study sources match your search.')}</p>
          )}
        </section>
      )}

      {activeTab === 'announcements' && (
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-sm text-navy">{t('Academy Announcements')}</h2>
          {filteredAnnouncements.map((ann) => (
            <div key={ann.id} className="bg-primary-soft/50 border border-primary/20 rounded-lg p-gutter-md">
              <span className="text-label-sm text-primary font-semibold">
                {ann.title} · {ann.createdAt.slice(0, 10)}
              </span>
              <p className="font-body text-body-md text-navy mt-1">{ann.body}</p>
            </div>
          ))}
          {filteredAnnouncements.length === 0 && (
            <p className="text-body-md text-muted">{t('No announcements match your search.')}</p>
          )}
        </section>
      )}

      {activeTab === 'archive' && (
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-sm text-navy">{t('Delivered Lecture Archive')}</h2>
          {filteredLectures.map((lec) => (
            <article
              key={lec.id}
              className="bg-background border border-border rounded-lg p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-1 max-w-2xl">
                <span className="font-mono text-label-sm text-primary" dir="ltr">
                  {lec.dateStr} {lec.submodule ? `· ${lec.submodule}` : ''}
                </span>
                <h3 className="font-headline text-label-lg text-navy">{lec.title}</h3>
                <p className="font-body text-body-md text-muted">{lec.summary}</p>
              </div>
              <a
                href={lec.externalVideoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-10 px-4 rounded-DEFAULT bg-navy text-on-navy text-label-sm inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  open_in_new
                </span>
                <span>{t('Watch External Video')}</span>
              </a>
            </article>
          ))}
          {filteredLectures.length === 0 && (
            <p className="text-body-md text-muted">{t('No lectures match your search.')}</p>
          )}
        </section>
      )}
    </StudentLayout>
  );
};

/* ==================== SCREEN 15: DAILY DIARY ==================== */
export const StudentDiaryPage: React.FC = () => {
  const { apiFetch, token } = useAuth();
  const { t } = useLanguage();
  const [submissions, setSubmissions] = useState<
    Array<{ id: string; dateStr: string; summary: string; fileName: string; sizeBytes: number; mediaObjectId?: string | null; reviewStatus: string; moderationNote?: string }>
  >([]);
  const [summary, setSummary] = useState('');
  const [fileName, setFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [search, setSearch] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    void apiFetch<{ submissions: typeof submissions }>('/api/student/diary')
      .then((res) => setSubmissions(res.submissions))
      .catch(() => {});
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const onFilePick = (file: File | undefined) => {
    setError('');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPEG, PNG or WebP image.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError('Choose an image smaller than 12 MB so it can be compressed safely.');
      return;
    }
    setFileName(file.name);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    try {
      if (!selectedFile) throw new Error('Choose a diary photo first.');
      const uploaded = await uploadMedia(selectedFile, 'daily_diary_image', token);
      await apiFetch('/api/student/diary', {
        method: 'POST',
        body: JSON.stringify({ summary, fileName: uploaded.fileName, mediaObjectId: uploaded.mediaObjectId }),
      });
      setStatusMsg('Daily diary uploaded and validated!');
      setSummary('');
      setFileName('');
      setSelectedFile(null);
      setPreviewUrl('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Diary upload failed.');
    }
  };

  const filteredSubmissions = submissions.filter((s) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      s.dateStr.toLowerCase().includes(q) ||
      s.summary.toLowerCase().includes(q) ||
      s.reviewStatus.toLowerCase().includes(q)
    );
  });

  return (
    <StudentLayout title="Daily Diary Submission">
      <div className="bg-primary-soft border border-primary/20 rounded-xl p-gutter-md text-body-md text-navy">
        {t('Absent, Approved Leave, and Declared Holiday days are excluded from your consecutive diary streak denominator.')}
      </div>

      <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-navy">{t("Submit Today's Handwritten Diary")}</h2>
        <p className="font-body text-body-md text-muted">
          {t('Upload a clear JPEG, PNG, or WebP diary photo (max 1.5 MB) with a brief learning reflection.')}
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="text-label-lg text-navy">{t('Today’s Summary')}</span>
            <textarea
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={t('Write key points practiced in today’s lecture and lab...')}
              className="rounded-DEFAULT border border-border p-3 text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-label-lg text-navy">{t('Diary Photo (JPEG/PNG/WebP ≤ 1.5 MB)')}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={(e) => onFilePick(e.target.files?.[0])}
              className="text-body-md"
            />
            {fileName && (
              <span className="font-mono text-label-sm text-primary" dir="ltr">
                Selected: {fileName}
              </span>
            )}
          </label>
          {previewUrl && (
            <div className="border border-border rounded-lg p-2 bg-surface-subtle w-fit">
              <img src={previewUrl} alt="Diary preview" className="max-h-40 rounded object-contain" />
              <p className="text-label-sm text-muted mt-1">The image will be compressed and re-encoded before secure upload.</p>
            </div>
          )}
          {error && <div className="bg-danger-soft text-on-danger-soft rounded-DEFAULT p-3">{error}</div>}
          {statusMsg && <div className="bg-success-soft text-on-success-soft rounded-DEFAULT p-3">{statusMsg}</div>}
          <button
            type="submit"
            className="w-fit min-h-[44px] px-gutter-lg bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg"
          >
            {t('Upload Daily Diary')}
          </button>
        </form>
      </section>

      <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-headline-sm text-navy">{t('Past Diary Submissions')}</h2>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Search diary history...')}
            className="w-full sm:w-64 min-h-9 rounded-DEFAULT border border-border px-3 text-body-md"
          />
        </div>
        {filteredSubmissions.map((s) => (
          <div key={s.id} className="border border-border rounded-lg p-gutter-md flex flex-wrap justify-between gap-2">
            <div>
              <p className="font-mono text-label-sm text-muted" dir="ltr">
                {s.dateStr} · {s.fileName}
              </p>
              <p className="font-body text-body-md text-navy">{s.summary}</p>
              {s.mediaObjectId && <ProtectedMedia mediaObjectId={s.mediaObjectId} token={token} image className="mt-2 max-h-40 rounded object-contain" />}
              {s.moderationNote && (
                <p className="text-label-sm text-warning mt-1">Admin Note: {s.moderationNote}</p>
              )}
            </div>
            <span className="bg-primary-soft text-on-primary-soft px-2.5 py-0.5 rounded-full text-label-sm h-fit">
              {s.reviewStatus}
            </span>
          </div>
        ))}
      </section>
    </StudentLayout>
  );
};

/* ==================== SCREEN 16: PERFORMANCE & UNIFIED LEADERBOARD ==================== */
export const StudentPerformancePage: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const { t } = useLanguage();
  const [scopeFilter, setScopeFilter] = useState<'all' | 'batch'>('all');
  const [timeframe, setTimeframe] = useState<'weekly' | 'monthly' | 'cycle'>('cycle');
  const [data, setData] = useState<{
    me?: {
      rank: number;
      compositeScore: number;
      compositeBreakdown: {
        typingComponent: number;
        testsAndDiaryComponent: number;
        attendanceAndPunctualityComponent: number;
      };
      masteryBadge: string;
      englishWpm: number;
      urduWpm: number;
      dailyTestAvgPct: number;
      diaryCompletionPct: number;
      attendancePct: number;
    };
    leaderboard: Array<{
      rank: number;
      studentId: string;
      fullName: string;
      batchId: string;
      compositeScore: number;
      masteryBadge: string;
      isCurrentUser: boolean;
    }>;
  } | null>(null);

  useEffect(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/student/performance').then(setData).catch(() => {});
  }, [apiFetch]);

  const rows = (data?.leaderboard ?? []).filter(
    (r) => scopeFilter === 'all' || r.batchId === user?.batchScope
  );

  return (
    <StudentLayout title="Performance & Unified Leaderboard">
      {data?.me && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <div className="lg:col-span-5 bg-navy text-on-navy rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between">
              <span className="bg-warm-gold text-on-warm-gold px-3 py-1 rounded-full font-body text-label-sm">
                Overall {data.me.masteryBadge} Tier
              </span>
              <span className="font-mono text-label-sm text-warm-gold" dir="ltr">
                Rank #{data.me.rank}
              </span>
            </div>
            <div>
              <p className="text-label-sm text-on-navy/75">
                {t('Unified Composite Score')} ({timeframe === 'weekly' ? 'Weekly' : timeframe === 'monthly' ? 'Monthly' : 'Course Cycle'})
              </p>
              <p className="font-mono text-display-lg text-on-navy tabular-nums" dir="ltr">
                {data.me.compositeScore} <span className="text-headline-sm text-warm-gold">/ 100</span>
              </p>
            </div>
            {data.me.rank <= 3 && (
              <div className="bg-on-navy/10 border border-warm-gold/40 rounded-lg px-3 py-2 text-label-sm text-warm-gold">
                Student Spotlight Eligible — Top {data.me.rank} on Academy Standing!
              </div>
            )}
            <p className="text-label-sm text-on-navy/80">
              {t('Single academy-wide formula: Typing 35% + Tests & Diary 40% + Attendance & Punctuality 25%.')}
            </p>
          </div>

          <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-headline-sm text-navy">{t('Weighted Pillar Breakdown')}</h2>
              <div className="inline-flex gap-1 bg-surface-subtle p-1 rounded-DEFAULT border border-border">
                {(
                  [
                    { id: 'weekly', label: 'Weekly' },
                    { id: 'monthly', label: 'Monthly' },
                    { id: 'cycle', label: 'Course Cycle' },
                  ] as const
                ).map((tf) => (
                  <button
                    key={tf.id}
                    type="button"
                    onClick={() => setTimeframe(tf.id)}
                    className={`px-2.5 py-1 rounded-sm text-label-sm ${
                      timeframe === tf.id ? 'bg-navy text-on-navy' : 'text-navy'
                    }`}
                  >
                    {t(tf.label)}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <div className="bg-background border border-border rounded-lg p-3">
                <div className="flex justify-between">
                  <span className="text-label-lg text-navy">{t('Bilingual Typing (35%)')}</span>
                  <span className="font-mono text-label-lg text-primary tabular-nums" dir="ltr">
                    {data.me.compositeBreakdown.typingComponent} / 35
                  </span>
                </div>
                <p className="text-label-sm text-muted" dir="ltr">
                  EN (50%): {data.me.englishWpm} WPM · UR (50%): {data.me.urduWpm} WPM
                </p>
              </div>
              <div className="bg-background border border-border rounded-lg p-3">
                <div className="flex justify-between">
                  <span className="text-label-lg text-navy">{t('Tests & Diary (40%)')}</span>
                  <span className="font-mono text-label-lg text-primary tabular-nums" dir="ltr">
                    {data.me.compositeBreakdown.testsAndDiaryComponent} / 40
                  </span>
                </div>
                <p className="text-label-sm text-muted">
                  Tests {data.me.dailyTestAvgPct}% · Diary {data.me.diaryCompletionPct}%
                </p>
              </div>
              <div className="bg-background border border-border rounded-lg p-3 sm:col-span-2">
                <div className="flex justify-between">
                  <span className="text-label-lg text-navy">{t('Attendance & Punctuality (25%)')}</span>
                  <span className="font-mono text-label-lg text-on-success-soft tabular-nums" dir="ltr">
                    {data.me.compositeBreakdown.attendanceAndPunctualityComponent} / 25
                  </span>
                </div>
                <p className="text-label-sm text-muted">
                  Attendance {data.me.attendancePct}% (15% weight) + Punctuality (10% weight)
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-sm text-navy">{t('Unified Leaderboard')}</h2>
          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={() => setScopeFilter('all')}
              className={`px-3 py-1 rounded-sm text-label-sm ${
                scopeFilter === 'all' ? 'bg-primary text-on-primary' : 'bg-surface-subtle text-navy'
              }`}
            >
              {t('Academy-Wide')}
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('batch')}
              className={`px-3 py-1 rounded-sm text-label-sm ${
                scopeFilter === 'batch' ? 'bg-primary text-on-primary' : 'bg-surface-subtle text-navy'
              }`}
            >
              {t('My Batch Only')}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-label-sm text-muted">
                <th className="py-2 pr-4">{t('Rank')}</th>
                <th className="py-2 pr-4">{t('Approved Display Name')}</th>
                <th className="py-2 pr-4">{t('Batch')}</th>
                <th className="py-2 pr-4">{t('Overall Tier')}</th>
                <th className="py-2 text-right">{t('Composite Score')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-body text-body-md">
              {rows.map((row) => (
                <tr key={row.studentId} className={row.isCurrentUser ? 'bg-primary-soft/30' : ''}>
                  <td className="py-3 pr-4 font-mono text-navy">#{row.rank}</td>
                  <td className="py-3 pr-4 font-semibold text-navy">{row.fullName}</td>
                  <td className="py-3 pr-4 text-muted">{getBatchConfig(row.batchId as 'BATCH_1').label}</td>
                  <td className="py-3 pr-4">
                    <span className="bg-warm-gold-soft text-on-warm-gold-soft px-2.5 py-0.5 rounded-full text-label-sm">
                      {row.masteryBadge}
                    </span>
                  </td>
                  <td className="py-3 text-right font-mono text-navy tabular-nums" dir="ltr">
                    {row.compositeScore}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </StudentLayout>
  );
};

/* ==================== SCREEN 17: PORTFOLIO & ACHIEVEMENTS ==================== */
export const StudentPortfolioPage: React.FC = () => {
  const { apiFetch, token } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<{
    items: Array<{
      id: string;
      title: string;
      courseId: string;
      itemType: string;
      externalUrl?: string;
      fileName?: string;
      mediaObjectId?: string | null;
      consentToShowcase: boolean;
      adminShowcaseStatus: string;
    }>;
    usedBytes: number;
    quotaBytes: number;
    certificates: Array<{ id: string; credentialTitle: string; issueDate: string; codeHint: string; status: string }>;
  } | null>(null);
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('ms-office');
  const [itemType, setItemType] = useState<'image' | 'document' | 'external_link'>('external_link');
  const [externalUrl, setExternalUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/student/portfolio').then(setData).catch(() => {});
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      let mediaObjectId: string | undefined;
      if (itemType !== 'external_link') {
        if (!selectedFile) throw new Error('Choose a portfolio file first.');
        const purpose = itemType === 'image' ? 'portfolio_image' : 'portfolio_document';
        const uploaded = await uploadMedia(selectedFile, purpose, token);
        mediaObjectId = uploaded.mediaObjectId;
      }
      await apiFetch('/api/student/portfolio', {
        method: 'POST',
        body: JSON.stringify({
          title,
          courseId,
          itemType,
          externalUrl: itemType === 'external_link' ? externalUrl : undefined,
          fileName: itemType !== 'external_link' ? fileName : undefined,
          mediaObjectId,
          consentToShowcase: consent,
        }),
      });
      setMsg('Portfolio item saved!');
      setTitle('');
      setExternalUrl('');
      setFileName('');
      setSelectedFile(null);
      setConsent(false);
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to upload portfolio item.');
    }
  };

  const toggleConsent = async (id: string, next: boolean) => {
    await apiFetch(`/api/student/portfolio/${id}/consent`, {
      method: 'PATCH',
      body: JSON.stringify({ consent: next }),
    });
    load();
  };

  const copyVerifyLink = async (id: string) => {
    const url = `${window.location.origin}/verify`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setErr('Could not copy verification link.');
    }
  };

  const usedBytes = data?.usedBytes ?? 0;
  const quotaBytes = data?.quotaBytes ?? 250 * 1024 * 1024;

  return (
    <StudentLayout title="Portfolio & Achievements">
      <div className="bg-primary-soft border border-primary/20 rounded-xl p-gutter-md flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-primary" aria-hidden="true">
              lock
            </span>
            <p className="font-body text-body-md text-navy">
              <strong>{t('Private by Default:')}</strong>{' '}
              {t('Portfolio items remain private unless you give explicit consent and an admin approves public showcase.')}
            </p>
          </div>
          <span className="font-mono text-label-sm text-navy" dir="ltr">
            R2 Quota: {(usedBytes / (1024 * 1024)).toFixed(2)} MB / 250 MB
          </span>
        </div>
        <progress
          value={usedBytes}
          max={quotaBytes}
          aria-label="Portfolio storage quota used"
          className="w-full h-2.5 rounded-full overflow-hidden accent-primary"
        />
      </div>

      <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-navy">{t('Add Portfolio Deliverable')}</h2>
        <form onSubmit={(e) => void handleAdd(e)} className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <input
            type="text"
            required
            placeholder={t('Project Title')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="min-h-10 rounded-DEFAULT border border-border px-3 text-body-md"
          />
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="min-h-10 rounded-DEFAULT border border-border px-3 text-body-md"
          >
            {COURSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <select
            value={itemType}
            onChange={(e) => setItemType(e.target.value as 'image' | 'document' | 'external_link')}
            className="min-h-10 rounded-DEFAULT border border-border px-3 text-body-md"
          >
            <option value="external_link">External Video / Project Link (Recommended)</option>
            <option value="image">Image (PNG/JPEG/WebP ≤ 5 MB)</option>
            <option value="document">PDF Document (≤ 5 MB)</option>
          </select>
          {itemType === 'external_link' ? (
            <input
              type="url"
              required
              dir="ltr"
              placeholder="https://youtube.com/... or https://github.com/..."
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              className="min-h-10 rounded-DEFAULT border border-border px-3 text-body-md"
            />
          ) : (
            <input
              type="file"
              required
              accept={itemType === 'image' ? 'image/png,image/jpeg,image/webp' : 'application/pdf'}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setFileName(f.name);
                setSelectedFile(f);
              }}
              className="text-body-md"
            />
          )}
          <label className="md:col-span-2 flex items-center gap-2 text-body-md text-navy">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>{t('I consent to submit this deliverable for Admin Public Showcase review.')}</span>
          </label>
          {err && <div className="md:col-span-2 bg-danger-soft text-on-danger-soft p-3 rounded-DEFAULT">{err}</div>}
          {msg && <div className="md:col-span-2 bg-success-soft text-on-success-soft p-3 rounded-DEFAULT">{msg}</div>}
          <button
            type="submit"
            className="w-fit min-h-[44px] px-gutter-lg bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg"
          >
            {t('Save Portfolio Item')}
          </button>
        </form>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        {data?.items.map((item) => (
          <article
            key={item.id}
            className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col justify-between gap-2"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="bg-surface-subtle text-navy px-2.5 py-0.5 rounded-full text-label-sm">
                  {item.adminShowcaseStatus}
                </span>
                <span className="text-label-sm text-muted">{item.courseId}</span>
              </div>
              <h3 className="font-headline text-headline-sm text-navy mt-2">{item.title}</h3>
              {item.mediaObjectId && (
                <ProtectedMedia
                  mediaObjectId={item.mediaObjectId}
                  token={token}
                  image={item.itemType === 'image'}
                  className="mt-2 max-h-40 rounded object-contain"
                  label={t('Open portfolio file')}
                />
              )}
              {item.externalUrl && (
                <a
                  href={item.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-label-sm text-primary hover:underline break-all"
                >
                  {item.externalUrl}
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={() => void toggleConsent(item.id, !item.consentToShowcase)}
              className="w-fit text-label-lg text-primary hover:underline"
            >
              {item.consentToShowcase
                ? t('Withdraw Showcase Consent')
                : t('Request Public Showcase Approval →')}
            </button>
          </article>
        ))}

        {data?.certificates.map((cert) => (
          <article
            key={cert.id}
            className={`bg-surface rounded-xl p-gutter-lg flex flex-col justify-between gap-3 border ${
              cert.status === 'Valid' ? 'border-success' : 'border-danger'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-label-sm ${
                    cert.status === 'Valid'
                      ? 'bg-success-soft text-on-success-soft'
                      : 'bg-danger-soft text-on-danger-soft'
                  }`}
                >
                  {cert.status === 'Valid' ? 'Certificate Valid' : 'Revoked'}
                </span>
                <span className="font-mono text-label-sm text-navy" dir="ltr">
                  ...{cert.codeHint}
                </span>
              </div>
              <h3 className="font-headline text-headline-sm text-navy mt-2">{cert.credentialTitle}</h3>
              <p className="font-body text-body-md text-muted">Issued {cert.issueDate}</p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {cert.status === 'Valid' && (
                <button
                  type="button"
                  onClick={() =>
                    void downloadProtectedPdf(
                      `/api/student/certificates/${cert.id}/pdf`,
                      `certificate-${cert.id}.pdf`,
                      token
                    ).catch((e) => setErr(e instanceof Error ? e.message : 'PDF failed'))
                  }
                  className="px-3 py-1.5 rounded-DEFAULT bg-navy text-on-navy text-label-sm"
                >
                  {t('Download Official Certificate PDF')}
                </button>
              )}
              <button
                type="button"
                onClick={() => void copyVerifyLink(cert.id)}
                className="px-3 py-1.5 rounded-DEFAULT border border-border bg-surface-subtle text-navy text-label-sm"
              >
                {copiedId === cert.id ? t('Copied!') : t('Copy Verification Link')}
              </button>
              <Link to="/verify" className="text-label-sm text-primary hover:underline">
                {t('Verify Page →')}
              </Link>
            </div>
          </article>
        ))}
      </section>
    </StudentLayout>
  );
};

/* ==================== SCREEN 18: FEES & PAYMENT HISTORY ==================== */
export const StudentFeesPage: React.FC = () => {
  const { apiFetch, token } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<{
    student: { monthlyFeePkr: number; feesPaidPkr: number; feesDuePkr: number; feeStatus: string };
    transactions: Array<{
      id: string;
      receiptNo: string;
      amountPkr: number;
      monthLabel: string;
      method: string;
      status: string;
      paidAt: string;
    }>;
    installments: Array<{
      id: string;
      periodLabel: string;
      dueDate: string;
      amountDuePkr: number;
      status: string;
    }>;
  } | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/student/fees').then(setData).catch(() => {});
  }, [apiFetch]);

  return (
    <StudentLayout title="Fees & Payment History">
      {err && <div className="bg-danger-soft text-on-danger-soft rounded-xl p-gutter-md">{err}</div>}
      {data && (
        <>
          <div className="bg-primary-soft border border-primary/20 rounded-xl p-gutter-md text-body-md text-navy">
            {t('Payments are recorded manually at the academy office in Pakistani Rupees (PKR). No online payment gateway is active.')}
          </div>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            <div className="bg-surface border border-border rounded-xl p-gutter-lg">
              <span className="text-label-sm text-muted">{t('Monthly Fee')}</span>
              <p className="font-mono text-headline-md text-navy mt-1" dir="ltr">
                Rs.{data.student.monthlyFeePkr}/-
              </p>
            </div>
            <div className="bg-surface border border-border rounded-xl p-gutter-lg">
              <span className="text-label-sm text-muted">{t('Total Paid')}</span>
              <p className="font-mono text-headline-md text-success mt-1" dir="ltr">
                Rs.{data.student.feesPaidPkr}/-
              </p>
            </div>
            <div className="bg-surface border border-border rounded-xl p-gutter-lg">
              <span className="text-label-sm text-muted">{t('Balance Due')}</span>
              <p className="font-mono text-headline-md text-danger mt-1" dir="ltr">
                Rs.{data.student.feesDuePkr}/-
              </p>
            </div>
          </section>

          {data.installments?.length > 0 && (
            <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-navy">{t('Scheduled Fee Installments')}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                {data.installments.map((inst) => (
                  <div
                    key={inst.id}
                    className="border border-border rounded-lg p-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-headline text-label-lg text-navy">{inst.periodLabel}</p>
                      <p className="font-mono text-label-sm text-muted" dir="ltr">
                        Due {inst.dueDate} · Rs.{inst.amountDuePkr}/-
                      </p>
                    </div>
                    <span className="bg-surface-subtle px-2.5 py-0.5 rounded-full text-label-sm text-navy">
                      {inst.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-navy">{t('Official Fee Receipts')}</h2>
            {data.transactions.length === 0 ? (
              <p className="text-muted">{t('No payment receipts recorded yet.')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border text-label-sm text-muted">
                      <th className="py-2 pr-4">{t('Receipt No')}</th>
                      <th className="py-2 pr-4">{t('Month')}</th>
                      <th className="py-2 pr-4">{t('Method')}</th>
                      <th className="py-2 pr-4">{t('Status')}</th>
                      <th className="py-2 pr-4">{t('Amount')}</th>
                      <th className="py-2">{t('PDF')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-body-md">
                    {data.transactions.map((tx) => (
                      <tr key={tx.id} className={tx.status === 'Voided' ? 'opacity-60' : ''}>
                        <td className="py-3 pr-4 font-mono text-navy">{tx.receiptNo}</td>
                        <td className="py-3 pr-4 text-navy">{tx.monthLabel}</td>
                        <td className="py-3 pr-4 text-muted">{tx.method}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-label-sm ${
                              tx.status === 'Voided'
                                ? 'bg-danger-soft text-on-danger-soft'
                                : 'bg-success-soft text-on-success-soft'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-mono text-navy" dir="ltr">
                          Rs.{tx.amountPkr}/-
                        </td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={() =>
                              void downloadProtectedPdf(
                                `/api/student/fees/receipt/${tx.id}`,
                                `${tx.receiptNo}.pdf`,
                                token
                              ).catch((e) => setErr(e instanceof Error ? e.message : 'PDF failed'))
                            }
                            className="px-3 py-1.5 rounded-DEFAULT bg-navy text-on-navy text-label-sm"
                          >
                            {t('Download PDF')}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </StudentLayout>
  );
};

/* ==================== SCREEN 19: ATTENDANCE & TIMETABLE ==================== */
export const StudentAttendancePage: React.FC = () => {
  const { apiFetch } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<{
    student: {
      attendancePct: number;
      presentDays: number;
      lateDays: number;
      absentDays: number;
      approvedLeaveDays: number;
      lateMinutesTotal: number;
    };
    batch: BatchConfig;
    records: Array<{
      id: string;
      dateStr: string;
      status: string;
      lateMinutes: number;
      checkInPkt?: string;
      checkOutPkt?: string;
      adminNote?: string;
    }>;
    holidays: string[];
  } | null>(null);

  useEffect(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/student/attendance').then(setData).catch(() => {});
  }, [apiFetch]);

  return (
    <StudentLayout title="Attendance & Timetable">
      {data && (
        <>
          <section className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md">
            <div className="bg-surface border border-border rounded-xl p-gutter-md">
              <span className="text-label-sm text-muted">{t('Attendance Rate')}</span>
              <p className="font-mono text-headline-md text-success" dir="ltr">
                {data.student.attendancePct}%
              </p>
            </div>
            <div className="bg-surface border border-border rounded-xl p-gutter-md">
              <span className="text-label-sm text-muted">{t('Present / Late')}</span>
              <p className="font-mono text-headline-md text-navy" dir="ltr">
                {data.student.presentDays} / {data.student.lateDays}
              </p>
            </div>
            <div className="bg-surface border border-border rounded-xl p-gutter-md">
              <span className="text-label-sm text-muted">{t('Approved Leave')}</span>
              <p className="font-mono text-headline-md text-primary" dir="ltr">
                {data.student.approvedLeaveDays}
              </p>
            </div>
            <div className="bg-surface border border-border rounded-xl p-gutter-md">
              <span className="text-label-sm text-muted">{t('Late Minutes Total')}</span>
              <p className="font-mono text-headline-md text-warning" dir="ltr">
                {data.student.lateMinutesTotal}m
              </p>
            </div>
          </section>

          <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-navy">
              {data.batch.label} — {t('Timetable')} ({data.batch.timeRangeLabel} PKT)
            </h2>
            <p className="text-body-md text-muted">
              Block 1: Typing (20 min) · Block 2: {data.batch.block2Label} (25 min) · Block 3: Daily Test (25 min) · Block 4: Live Lecture (35 min) · Block 5: Daily Diary (15 min)
            </p>
            <p className="text-label-sm text-muted">
              {t('Weekends (Sat–Sun), declared academy holidays, and Approved Leave are excluded from the attendance denominator.')}
            </p>
          </section>

          <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-navy">{t('Declared Holidays & Off Days')}</h2>
            <div className="flex flex-wrap gap-2">
              <span className="bg-surface-subtle border border-border px-3 py-1 rounded-full text-label-sm text-navy">
                Every Saturday & Sunday (Weekly Off)
              </span>
              {data.holidays.map((d) => (
                <span key={d} className="bg-warm-gold-soft text-on-warm-gold-soft px-3 py-1 rounded-full font-mono text-label-sm">
                  {d}
                </span>
              ))}
            </div>
          </section>

          <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-navy">{t('Recent Attendance Log')}</h2>
            {data.records.length === 0 ? (
              <p className="text-muted">{t('No individual daily entries logged yet for this week.')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-body-md">
                  <thead>
                    <tr className="border-b border-border text-label-sm text-muted">
                      <th className="py-2 pr-4">{t('Date')}</th>
                      <th className="py-2 pr-4">{t('Status')}</th>
                      <th className="py-2 pr-4">{t('Check-In PKT')}</th>
                      <th className="py-2 pr-4">{t('Check-Out PKT')}</th>
                      <th className="py-2">{t('Note')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.records.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-4 font-mono text-navy">{r.dateStr}</td>
                        <td className="py-2 pr-4 font-semibold text-navy">
                          {r.status} {r.lateMinutes ? `(${r.lateMinutes}m late)` : ''}
                        </td>
                        <td className="py-2 pr-4 font-mono text-muted">{r.checkInPkt ?? '—'}</td>
                        <td className="py-2 pr-4 font-mono text-muted">{r.checkOutPkt ?? '—'}</td>
                        <td className="py-2 text-muted">{r.adminNote ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </StudentLayout>
  );
};
