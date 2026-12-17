import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { BATCHES, COURSES, getBatchConfig, type BatchId, type CourseId } from '../../domain/academy';
import { AdminLayout } from '../../layouts/AdminLayout';

async function downloadAdminPdf(url: string, filename: string, token: string | null) {
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const j = await res.json().catch(() => ({ error: 'PDF download failed.' }));
    throw new Error(j.error || 'PDF download failed.');
  }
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

interface BuilderMcq {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
}

function buildStarter20Questions(courseId: CourseId): BuilderMcq[] {
  const courseTitle = COURSES.find((c) => c.id === courseId)?.title ?? 'Lecture Topic';
  return Array.from({ length: 20 }, (_, i) => ({
    id: `q-${i + 1}`,
    prompt: `${courseTitle} — Lecture Check Question #${i + 1}`,
    options: ['Primary workflow option A', 'Alternative option B', 'Incorrect option C', 'None of the above'],
    correctIndex: 0,
  }));
}

/* ==================== SCREEN 27: ASSESSMENT & TEST MANAGER ==================== */
export const AdminAssessmentsPage: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<{
    tests: Array<{ id: string; batchId: string; courseId: string; dateStr: string; lectureSourceDate: string; title: string; questions: Array<unknown> }>;
    leaderboard: Array<{ rank: number; studentId: string; fullName: string; batchId: string; compositeScore: number; masteryBadge: string }>;
    attempts: Array<{
      id: string;
      studentName: string;
      rollNo: string;
      batchId: string;
      scorePct: number;
      correctCount: number;
      totalQuestions: number;
      tabAwayCount: number;
      disconnectCount: number;
      integrityFlags: string[];
      rankEligible: boolean;
    }>;
  } | null>(null);

  const [batchId, setBatchId] = useState<BatchId>(user?.batchScope ?? 'BATCH_1');
  const [courseId, setCourseId] = useState<CourseId>('ms-office');
  const [title, setTitle] = useState('');
  const [questions, setQuestions] = useState<BuilderMcq[]>(() => buildStarter20Questions('ms-office'));
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/admin/assessments').then(setData).catch(() => {});
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const updateQuestion = (index: number, patch: Partial<BuilderMcq>) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIndex: number, optIndex: number, val: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const nextOpts: [string, string, string, string] = [...q.options] as [string, string, string, string];
        nextOpts[optIndex] = val;
        return { ...q, options: nextOpts };
      })
    );
  };

  const addQuestion = () => {
    if (questions.length >= 40) return;
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-${prev.length + 1}`,
        prompt: '',
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctIndex: 0,
      },
    ]);
  };

  const removeQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (questions.length < 20 || questions.length > 40) {
      setErr(`Daily Lecture Tests require between 20 and 40 MCQs (currently ${questions.length}).`);
      return;
    }
    try {
      await apiFetch('/api/admin/assessments/daily-test', {
        method: 'POST',
        body: JSON.stringify({
          batchId,
          courseId,
          title,
          questions: questions.map((q, i) => ({
            id: `q${i + 1}`,
            prompt: q.prompt,
            options: q.options.filter(Boolean),
            correctIndex: q.correctIndex,
          })),
        }),
      });
      setMsg(`Published ${questions.length}-MCQ Daily Lecture Test! Answer keys stay withheld server-side until 7:00 PM PKT.`);
      setTitle('');
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not publish test.');
    }
  };

  const countValid = questions.length >= 20 && questions.length <= 40;

  return (
    <AdminLayout title="Assessment & Test Manager">
      <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-sm text-navy">{t('Create Daily Lecture Test (20–40 MCQs)')}</h2>
            <p className="text-label-sm text-muted">
              {t('Linked to previous instructional day lecture. Answer keys stay hidden until 7:00 PM PKT final batch close.')}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full font-mono text-label-sm ${
              countValid ? 'bg-success-soft text-on-success-soft' : 'bg-danger-soft text-on-danger-soft'
            }`}
            dir="ltr"
          >
            {questions.length} / 20–40 MCQs Required
          </span>
        </div>

        <form onSubmit={(e) => void handleCreateTest(e)} className="flex flex-col gap-gutter-md">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            <select
              value={batchId}
              onChange={(e) => setBatchId(e.target.value as BatchId)}
              className="min-h-10 rounded-DEFAULT border border-border px-3"
            >
              {(user?.role === 'super_admin' ? BATCHES : BATCHES.filter((b) => b.id === user?.batchScope)).map((b) => (
                <option key={b.id} value={b.id}>{b.label}</option>
              ))}
            </select>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value as CourseId)}
              className="min-h-10 rounded-DEFAULT border border-border px-3"
            >
              {COURSES.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setQuestions(buildStarter20Questions(courseId))}
              className="min-h-10 px-3 rounded-DEFAULT bg-surface-subtle border border-border text-navy text-label-sm"
            >
              {t('Populate 20-MCQ Template')}
            </button>
            <input
              type="text"
              required
              placeholder={t('Test Title (e.g. MS Excel SUMIF & Absolute Reference)')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="md:col-span-3 min-h-10 rounded-DEFAULT border border-border px-3"
            />
          </div>

          <div className="flex flex-col gap-3 max-h-[380px] overflow-y-auto pr-1 border border-border rounded-lg p-3 bg-surface-subtle">
            {questions.map((q, idx) => (
              <div key={`${q.id}-${idx}`} className="bg-surface border border-border rounded-lg p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-label-sm font-semibold text-primary">MCQ #{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Correct option for question ${idx + 1}`}
                      value={q.correctIndex}
                      onChange={(e) => updateQuestion(idx, { correctIndex: Number(e.target.value) })}
                      className="min-h-8 rounded border border-border px-2 text-label-sm"
                    >
                      <option value={0}>Correct: A</option>
                      <option value={1}>Correct: B</option>
                      <option value={2}>Correct: C</option>
                      <option value={3}>Correct: D</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => removeQuestion(idx)}
                      className="px-2 py-1 rounded bg-danger-soft text-on-danger-soft text-label-sm"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  required
                  placeholder={`Question ${idx + 1} prompt`}
                  value={q.prompt}
                  onChange={(e) => updateQuestion(idx, { prompt: e.target.value })}
                  className="min-h-9 rounded border border-border px-2.5 text-body-md"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {q.options.map((opt, oi) => (
                    <input
                      key={oi}
                      type="text"
                      required={oi < 2}
                      placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                      value={opt}
                      onChange={(e) => updateOption(idx, oi, e.target.value)}
                      className="min-h-8 rounded border border-border px-2 text-label-sm"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {err && <div className="bg-danger-soft text-on-danger-soft p-3 rounded">{err}</div>}
          {msg && <div className="bg-success-soft text-on-success-soft p-3 rounded">{msg}</div>}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={questions.length >= 40}
              onClick={addQuestion}
              className="min-h-10 px-4 rounded-DEFAULT border border-primary text-primary text-label-sm disabled:opacity-50"
            >
              + Add Question ({questions.length}/40)
            </button>
            <button
              type="submit"
              disabled={!countValid}
              className="min-h-[44px] px-gutter-lg bg-primary text-on-primary rounded-DEFAULT text-label-lg disabled:opacity-50"
            >
              {t('Publish Daily Test')}
            </button>
          </div>
        </form>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <div className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-sm text-navy">{t('Published Daily Tests')}</h2>
          {data?.tests.map((tst) => (
            <div key={tst.id} className="border border-border rounded-lg p-3 flex justify-between items-center">
              <div>
                <p className="font-headline text-label-lg text-navy">{tst.title}</p>
                <p className="font-mono text-label-sm text-muted" dir="ltr">
                  {tst.batchId} · Lecture: {tst.lectureSourceDate}
                </p>
              </div>
              <span className="bg-primary-soft text-on-primary-soft px-2.5 py-0.5 rounded-full text-label-sm">
                {tst.questions.length} Qs
              </span>
            </div>
          ))}
        </div>

        <div className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-sm text-navy">{t('Unified 35/40/25 Ranking')}</h2>
          {data?.leaderboard.map((row) => (
            <div key={row.studentId} className="border-b border-border py-2 flex justify-between items-center">
              <div>
                <span className="font-mono text-navy mr-2">#{row.rank}</span>
                <strong className="text-navy">{row.fullName}</strong>
              </div>
              <span className="font-mono text-label-sm text-primary" dir="ltr">
                {row.compositeScore} ({row.masteryBadge})
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Student Attempts & Integrity Flags */}
      <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-navy">{t('Student Test Attempts & Integrity Audit')}</h2>
        {!data?.attempts.length ? (
          <p className="text-muted">{t('No daily test attempts logged in this scope yet.')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-label-sm text-muted">
                  <th className="py-2 pr-3">{t('Student')}</th>
                  <th className="py-2 pr-3">{t('Score')}</th>
                  <th className="py-2 pr-3">{t('Tab-Away / Offline')}</th>
                  <th className="py-2 pr-3">{t('Integrity Flags')}</th>
                  <th className="py-2">{t('Rank Eligibility')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-body-md">
                {data.attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3 text-navy">{a.studentName} ({a.rollNo})</td>
                    <td className="py-2.5 pr-3 font-mono text-navy" dir="ltr">
                      {a.scorePct}% ({a.correctCount}/{a.totalQuestions})
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-label-sm text-muted" dir="ltr">
                      Tabs: {a.tabAwayCount} · Offline: {a.disconnectCount}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-label-sm text-danger">
                      {a.integrityFlags.length ? a.integrityFlags.join(', ') : 'None'}
                    </td>
                    <td className="py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-label-sm ${a.rankEligible ? 'bg-success-soft text-on-success-soft' : 'bg-danger-soft text-on-danger-soft'}`}>
                        {a.rankEligible ? 'Eligible' : 'Flagged / Ineligible'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminLayout>
  );
};

/* ==================== SCREEN 28: FEES & PAYMENT LEDGER ==================== */
export const AdminFeesPage: React.FC = () => {
  const { apiFetch, token } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<{
    students: Array<{ id: string; rollNo: string; fullName: string; batchId: BatchId; monthlyFeePkr: number; feesPaidPkr: number; feesDuePkr: number; feeStatus: string }>;
    transactions: Array<{ id: string; receiptNo: string; studentId: string; batchId: BatchId; amountPkr: number; monthLabel: string; method: string; paidAt: string; status: 'Recorded' | 'Voided'; voidReason?: string }>;
    feeInstallments: Array<{ id: string; studentId: string; periodLabel: string; dueDate: string; amountDuePkr: number; status: string }>;
  } | null>(null);
  const [studentId, setStudentId] = useState('');
  const [amountPkr, setAmountPkr] = useState('2500');
  const [monthLabel, setMonthLabel] = useState('December 2026');
  const [method, setMethod] = useState<'Cash' | 'Bank Transfer' | 'JazzCash / EasyPaisa'>('Cash');
  const [txStatusFilter, setTxStatusFilter] = useState<'ALL' | 'Recorded' | 'Voided'>('ALL');

  // Installment creation
  const [instStudentId, setInstStudentId] = useState('');
  const [instPeriod, setInstPeriod] = useState('January 2027');
  const [instDueDate, setInstDueDate] = useState('2027-01-10');
  const [instAmount, setInstAmount] = useState('3500');

  // Void modal
  const [voidTargetId, setVoidTargetId] = useState<string | null>(null);
  const [voidReason, setVoidReason] = useState('');

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/admin/fees')
      .then((res) => {
        setData(res);
        if (!studentId && res.students.length) setStudentId(res.students[0].id);
        if (!instStudentId && res.students.length) setInstStudentId(res.students[0].id);
      })
      .catch(() => {});
  }, [apiFetch, studentId, instStudentId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await apiFetch<{ transaction: { receiptNo: string } }>('/api/admin/fees/record', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          amountPkr: Number(amountPkr) || 0,
          monthLabel,
          method,
        }),
      });
      setMsg(`Receipt ${res.transaction.receiptNo} recorded & audited.`);
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not record payment.');
    }
  };

  const handleAddInstallment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/api/admin/fees/installments', {
        method: 'POST',
        body: JSON.stringify({
          studentId: instStudentId,
          periodLabel: instPeriod,
          dueDate: instDueDate,
          amountDuePkr: Number(instAmount) || 0,
        }),
      });
      setMsg(`Scheduled fee installment for ${instPeriod}.`);
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not schedule installment.');
    }
  };

  const handleVoidTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTargetId) return;
    setErr('');
    setMsg('');
    try {
      await apiFetch(`/api/admin/fees/${voidTargetId}`, {
        method: 'PATCH',
        body: JSON.stringify({ voidReason }),
      });
      setMsg('Transaction marked Voided, student PKR balance restored, and event audited.');
      setVoidTargetId(null);
      setVoidReason('');
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not void transaction.');
    }
  };

  const filteredTxs = (data?.transactions || []).filter(
    (tx) => txStatusFilter === 'ALL' || tx.status === txStatusFilter
  );

  return (
    <AdminLayout title="Fees & Payment Ledger">
      <div className="bg-primary-soft border border-primary/20 rounded-xl p-gutter-md text-body-md text-navy">
        {t('Manual Entry Only · Audited PKR Ledger. Financial history uses status reversal/void rather than hard deletion.')}
      </div>

      {err && <div className="bg-danger-soft text-on-danger-soft p-3 rounded-xl">{err}</div>}
      {msg && <div className="bg-success-soft text-on-success-soft p-3 rounded-xl">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-navy">{t('Record Manual PKR Fee Payment')}</h2>
          <form onSubmit={(e) => void handleRecord(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="sm:col-span-2 min-h-10 rounded-DEFAULT border border-border px-3"
            >
              {data?.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.rollNo}) — Due Rs.{s.feesDuePkr}/-
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              dir="ltr"
              value={amountPkr}
              onChange={(e) => setAmountPkr(e.target.value)}
              placeholder="2500"
              className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono"
            />
            <input
              type="text"
              required
              value={monthLabel}
              onChange={(e) => setMonthLabel(e.target.value)}
              className="min-h-10 rounded-DEFAULT border border-border px-3"
            />
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as 'Cash' | 'Bank Transfer' | 'JazzCash / EasyPaisa')}
              className="sm:col-span-2 min-h-10 rounded-DEFAULT border border-border px-3"
            >
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="JazzCash / EasyPaisa">JazzCash / EasyPaisa</option>
            </select>
            <button type="submit" className="w-fit min-h-[44px] px-gutter-lg bg-primary text-on-primary rounded-DEFAULT text-label-lg">
              {t('Record Payment')}
            </button>
          </form>
        </section>

        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-navy">{t('Schedule Fee Installment')}</h2>
          <form onSubmit={(e) => void handleAddInstallment(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={instStudentId}
              onChange={(e) => setInstStudentId(e.target.value)}
              className="sm:col-span-2 min-h-10 rounded-DEFAULT border border-border px-3"
            >
              {data?.students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName} ({s.rollNo})</option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Period Label (e.g. January 2027)"
              value={instPeriod}
              onChange={(e) => setInstPeriod(e.target.value)}
              className="min-h-10 rounded-DEFAULT border border-border px-3"
            />
            <input
              type="date"
              required
              dir="ltr"
              value={instDueDate}
              onChange={(e) => setInstDueDate(e.target.value)}
              className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono"
            />
            <input
              type="number"
              required
              min={1}
              dir="ltr"
              value={instAmount}
              onChange={(e) => setInstAmount(e.target.value)}
              className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono"
            />
            <button type="submit" className="min-h-10 bg-navy text-on-navy rounded-DEFAULT text-label-lg">
              {t('Schedule Installment')}
            </button>
          </form>
        </section>
      </div>

      {/* Installments summary */}
      {data?.feeInstallments && data.feeInstallments.length > 0 && (
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-3">
          <h2 className="font-headline text-headline-sm text-navy">{t('Scheduled Fee Installments')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {data.feeInstallments.map((inst) => {
              const st = data.students.find((s) => s.id === inst.studentId);
              return (
                <div key={inst.id} className="border border-border rounded-lg p-3 text-label-sm">
                  <strong className="text-navy">{st?.fullName ?? inst.studentId}</strong>
                  <p className="text-muted">{inst.periodLabel} · Due {inst.dueDate}</p>
                  <p className="font-mono text-navy" dir="ltr">Rs.{inst.amountDuePkr}/- ({inst.status})</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Transactions table with filter & Void action */}
      <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-headline-sm text-navy">{t('Recent Fee Transactions')}</h2>
          <div className="flex gap-1.5">
            {(['ALL', 'Recorded', 'Voided'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setTxStatusFilter(f)}
                className={`px-3 py-1 rounded text-label-sm ${
                  txStatusFilter === f ? 'bg-navy text-on-navy' : 'bg-surface-subtle text-navy'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-label-sm text-muted">
                <th className="py-2 pr-4">{t('Receipt')}</th>
                <th className="py-2 pr-4">{t('Batch')}</th>
                <th className="py-2 pr-4">{t('Month')}</th>
                <th className="py-2 pr-4">{t('Amount')}</th>
                <th className="py-2 pr-4">{t('Status')}</th>
                <th className="py-2">{t('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-body-md">
              {filteredTxs.map((tx) => (
                <tr key={tx.id}>
                  <td className="py-3 pr-4 font-mono text-navy">{tx.receiptNo}</td>
                  <td className="py-3 pr-4 text-muted">{getBatchConfig(tx.batchId).label}</td>
                  <td className="py-3 pr-4 text-navy">{tx.monthLabel}</td>
                  <td className="py-3 pr-4 font-mono text-navy" dir="ltr">Rs.{tx.amountPkr}/-</td>
                  <td className="py-3 pr-4">
                    <span className={`px-2 py-0.5 rounded-full text-label-sm ${tx.status === 'Voided' ? 'bg-danger-soft text-on-danger-soft' : 'bg-success-soft text-on-success-soft'}`}>
                      {tx.status}
                    </span>
                    {tx.voidReason && <p className="text-label-sm text-muted mt-0.5">{tx.voidReason}</p>}
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void downloadAdminPdf(`/api/admin/fees/receipt/${tx.id}`, `${tx.receiptNo}.pdf`, token).catch(
                            (e) => setErr(e instanceof Error ? e.message : 'Download failed')
                          )
                        }
                        className="px-3 py-1.5 rounded-DEFAULT bg-navy text-on-navy text-label-sm"
                      >
                        {t('PDF Receipt')}
                      </button>
                      {tx.status === 'Recorded' && (
                        <button
                          type="button"
                          onClick={() => {
                            setVoidTargetId(tx.id);
                            setVoidReason('');
                          }}
                          className="px-3 py-1.5 rounded-DEFAULT bg-danger-soft text-on-danger-soft text-label-sm"
                        >
                          {t('Void')}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {voidTargetId && (
        <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form onSubmit={(e) => void handleVoidTx(e)} className="bg-surface border border-border rounded-xl max-w-md w-full p-gutter-lg flex flex-col gap-3">
            <h3 className="font-headline text-headline-sm text-navy">{t('Void Fee Transaction')}</h3>
            <p className="text-label-sm text-muted">
              {t('Reverses paid PKR balance and marks receipt Voided in immutable audit log. Provide reason (min 4 chars).')}
            </p>
            <input
              type="text"
              required
              minLength={4}
              placeholder={t('Mandatory void reason (e.g. Duplicate entry)')}
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              className="min-h-10 rounded border border-border px-3"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setVoidTargetId(null)} className="px-4 min-h-10 border border-border rounded text-label-sm">{t('Cancel')}</button>
              <button type="submit" className="px-4 min-h-10 bg-danger text-on-danger rounded text-label-lg">{t('Confirm Void')}</button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};

/* ==================== SCREEN 29: REPORTS & WHATSAPP CENTER ==================== */
const REPORT_TEMPLATES = [
  { id: 'daily-batch', title: '0. Daily Batch Summary Report', desc: 'Daily PKT batch overview across attendance & composite ranking' },
  { id: 'weekly-student', title: '1. Weekly Student Progress Report', desc: 'Attendance, typing, daily tests & composite rank' },
  { id: 'attendance', title: '2. Attendance Report', desc: 'Present, absent, leave & late minutes' },
  { id: 'typing', title: '3. Typing Performance Report', desc: '50/50 English & Urdu WPM and accuracy' },
  { id: 'daily-tests', title: '4. Daily Test Results', desc: 'Lecture-linked MCQ scores & review status' },
  { id: 'fees', title: '5. Fee Statement', desc: 'Installments, receipts & PKR balance' },
  { id: 'certificates', title: '6. Certificates & Achievements', desc: 'Issued credentials, badges & verification ID' },
];

export const AdminReportsPage: React.FC = () => {
  const { apiFetch, token, user } = useAuth();
  const { t } = useLanguage();
  const [reportType, setReportType] = useState('weekly-student');
  const [batchId, setBatchId] = useState<BatchId>(user?.batchScope ?? 'BATCH_1');
  const [studentId, setStudentId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [students, setStudents] = useState<Array<{ id: string; rollNo: string; fullName: string }>>([]);
  const [previewLines, setPreviewLines] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState('');
  const [waPayload, setWaPayload] = useState<{
    waUrl: string;
    guardianPhone: string;
    prefilledText: string;
    manualAttachmentReminder: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState('');

  const loadPreview = useCallback(() => {
    const q = new URLSearchParams({ reportType, batchId });
    if (studentId) q.set('studentId', studentId);
    if (fromDate) q.set('fromDate', fromDate);
    if (toDate) q.set('toDate', toDate);
    void apiFetch<{
      fromDate: string;
      toDate: string;
      students: Array<{ id: string; rollNo: string; fullName: string }>;
      previewLines: string[];
    }>(`/api/admin/reports/preview?${q.toString()}`)
      .then((res) => {
        setStudents(res.students);
        setPreviewLines(res.previewLines);
        if (!fromDate && res.fromDate) setFromDate(res.fromDate);
        if (!toDate && res.toDate) setToDate(res.toDate);
        if (!studentId && res.students.length) setStudentId(res.students[0].id);
        setErr('');
      })
      .catch((e) => setErr(e instanceof Error ? e.message : 'Unable to preview report.'));
  }, [apiFetch, batchId, reportType, studentId, fromDate, toDate]);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  const prepareWhatsapp = async () => {
    if (!studentId) return;
    setErr('');
    setWaPayload(null);
    try {
      const res = await apiFetch<Exclude<typeof waPayload, null>>('/api/admin/reports/whatsapp', {
        method: 'POST',
        body: JSON.stringify({ studentId, reportType, customNote }),
      });
      setWaPayload(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not prepare WhatsApp text.');
    }
  };

  return (
    <AdminLayout title="Reports & WhatsApp Center">
      <section className="bg-surface border border-border rounded-xl p-gutter-md grid grid-cols-1 md:grid-cols-4 gap-3">
        <select
          aria-label="Select batch"
          value={batchId}
          onChange={(e) => setBatchId(e.target.value as BatchId)}
          className="min-h-10 rounded-DEFAULT border border-border px-3 text-body-md"
        >
          {(user?.role === 'super_admin' ? BATCHES : BATCHES.filter((b) => b.id === user?.batchScope)).map((b) => (
            <option key={b.id} value={b.id}>{b.label}</option>
          ))}
        </select>
        <select
          aria-label="Select student"
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          className="min-h-10 rounded-DEFAULT border border-border px-3 text-body-md"
        >
          {students.map((s) => (
            <option key={s.id} value={s.id}>{s.fullName} ({s.rollNo})</option>
          ))}
        </select>
        <input
          type="date"
          aria-label="From date"
          dir="ltr"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono text-label-sm"
        />
        <input
          type="date"
          aria-label="To date"
          dir="ltr"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono text-label-sm"
        />
      </section>

      {err && <div className="bg-danger-soft text-on-danger-soft rounded-xl p-gutter-md">{err}</div>}

      {/* Report Cards matching Stitch code_21f4eec3.html */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
        {REPORT_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => setReportType(tpl.id)}
            className={`text-left bg-surface rounded-xl p-gutter-md flex flex-col gap-1 ${
              reportType === tpl.id ? 'border-2 border-primary' : 'border border-border hover:border-primary'
            }`}
          >
            <span className="font-headline text-label-lg text-navy">{tpl.title}</span>
            <span className="text-label-sm text-muted">{tpl.desc}</span>
          </button>
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* PDF Preview & Download */}
        <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-headline-sm text-navy">
              {REPORT_TEMPLATES.find((r) => r.id === reportType)?.title} — Preview
            </h2>
            <button
              type="button"
              onClick={() => {
                const q = new URLSearchParams({ reportType, batchId, studentId });
                if (fromDate) q.set('fromDate', fromDate);
                if (toDate) q.set('toDate', toDate);
                void downloadAdminPdf(
                  `/api/admin/reports/pdf?${q.toString()}`,
                  `iba-${reportType}-${batchId}.pdf`,
                  token
                ).catch((e) => setErr(e instanceof Error ? e.message : 'PDF failed'));
              }}
              className="px-4 min-h-10 rounded-DEFAULT bg-navy text-on-navy text-label-sm font-label inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
              <span>{t('Download Official PDF')}</span>
            </button>
          </div>
          <div className="bg-surface-subtle border border-border rounded-lg p-gutter-md flex flex-col gap-1.5 font-mono text-label-sm text-navy">
            {previewLines.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </div>

        {/* Manual WhatsApp Sharing */}
        <div className="lg:col-span-5 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-label-lg text-navy">{t('Manual WhatsApp Sharing')}</h2>
          <div className="bg-warm-gold-soft border border-warm-gold text-on-warm-gold-soft rounded-lg p-3 text-body-md">
            <strong>Important:</strong> Attach the downloaded PDF manually in WhatsApp, then press Send yourself.
          </div>
          <input
            type="text"
            placeholder={t('Optional Note for Guardian...')}
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            className="min-h-10 rounded-DEFAULT border border-border px-3 text-body-md"
          />
          <button
            type="button"
            onClick={() => void prepareWhatsapp()}
            className="min-h-10 bg-primary text-on-primary rounded-DEFAULT text-label-lg font-label"
          >
            {t('Prepare WhatsApp Summary')}
          </button>

          {waPayload && (
            <div className="flex flex-col gap-2">
              <p className="font-mono text-label-sm text-success" dir="ltr">
                Target Guardian Phone: {waPayload.guardianPhone}
              </p>
              <textarea
                rows={6}
                readOnly
                value={waPayload.prefilledText}
                className="rounded-DEFAULT border border-border p-2.5 text-body-md bg-surface-subtle"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(waPayload.prefilledText);
                    setCopied(true);
                  }}
                  className="flex-1 min-h-10 bg-surface-subtle border border-border text-navy rounded-DEFAULT text-label-sm"
                >
                  {copied ? t('Copied!') : t('Copy Message Text')}
                </button>
                <a
                  href={waPayload.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-10 bg-success text-on-success rounded-DEFAULT text-label-lg inline-flex items-center justify-center"
                >
                  {t('Open WhatsApp Chat')}
                </a>
              </div>
            </div>
          )}
        </div>
      </section>
    </AdminLayout>
  );
};

/* ==================== SCREEN 30: CONTENT, CERTS & SHOWCASE MANAGER ==================== */
export const AdminContentPage: React.FC = () => {
  const { apiFetch, token, user } = useAuth();
  const { t } = useLanguage();
  const [tab, setTab] = useState<'certs' | 'showcase' | 'testimonials' | 'awards' | 'blog'>('certs');
  const [data, setData] = useState<{
    testimonials: Array<{ id: string; studentName: string; batchId: BatchId; courseTitle: string; quote: string; status: string }>;
    certificates: Array<{ id: string; studentName: string; credentialTitle: string; issueDate: string; codeHint: string; status: string; revocationReason?: string }>;
    showcaseItems: Array<{ id: string; title: string; courseId: string; consentToShowcase: boolean; adminShowcaseStatus: string }>;
    showcaseAwards: Array<{ id: string; awardType: string; studentName: string; batchId: string; periodLabel: string; compositeScore: number; masteryBadge: string }>;
    blogArticles: Array<{ id: string; title: string; category: string; courseId: string; summary: string; publishedAt: string }>;
    siteSettings: { heroTagline: string; heroHeading: string; heroSubheading: string; announcementBanner: string; certificateSignatory: string; signatoryRole: string };
    students: Array<{ id: string; fullName: string; rollNo: string; batchId: BatchId }>;
    sampleVerifyCode: string;
  } | null>(null);

  // Cert issuance & revocation
  const [certStudentId, setCertStudentId] = useState('');
  const [credentialTitle, setCredentialTitle] = useState('MS Office (Excel, Word, PowerPoint)');
  const [issuedCodeOnce, setIssuedCodeOnce] = useState('');
  const [revokeCertId, setRevokeCertId] = useState<string | null>(null);
  const [revokeReason, setRevokeReason] = useState('');

  // Testimonial creation
  const [tName, setTName] = useState('');
  const [tBatch, setTBatch] = useState<BatchId>('BATCH_1');
  const [tCourse, setTCourse] = useState('MS Office');
  const [tQuote, setTQuote] = useState('');
  const [publishNow, setPublishNow] = useState(true);

  // Showcase award
  const [awardType, setAwardType] = useState<'student_of_week' | 'student_of_month'>('student_of_week');
  const [awardStudentId, setAwardStudentId] = useState('');
  const [awardPeriod, setAwardPeriod] = useState('Week 3 — Dec 2026');
  const [awardOverride, setAwardOverride] = useState('');

  // Blog & site settings (Super Admin)
  const [blogTitle, setBlogTitle] = useState('');
  const [blogCourse, setBlogCourse] = useState<CourseId>('ms-office');
  const [blogCategory, setBlogCategory] = useState('Study Guide');
  const [blogSummary, setBlogSummary] = useState('');
  const [heroHeading, setHeroHeading] = useState('');
  const [bannerText, setBannerText] = useState('');
  const [signatoryName, setSignatoryName] = useState('');

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/admin/content')
      .then((res) => {
        setData(res);
        if (!certStudentId && res.students.length) setCertStudentId(res.students[0].id);
        if (!awardStudentId && res.students.length) setAwardStudentId(res.students[0].id);
        if (res.siteSettings) {
          setHeroHeading(res.siteSettings.heroHeading);
          setBannerText(res.siteSettings.announcementBanner);
          setSignatoryName(res.siteSettings.certificateSignatory);
        }
      })
      .catch(() => {});
  }, [apiFetch, certStudentId, awardStudentId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleIssueCert = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    setIssuedCodeOnce('');
    try {
      const res = await apiFetch<{ verificationCode: string }>('/api/admin/certificates', {
        method: 'POST',
        body: JSON.stringify({ studentId: certStudentId, credentialTitle }),
      });
      setIssuedCodeOnce(res.verificationCode);
      setMsg('Official UUIDv4 certificate issued and hash-stored for public verification.');
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Certificate issuance failed.');
    }
  };

  const handleRevokeCert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokeCertId) return;
    setErr('');
    setMsg('');
    try {
      await apiFetch(`/api/admin/certificates/${revokeCertId}/revoke`, {
        method: 'PATCH',
        body: JSON.stringify({ revocationReason: revokeReason }),
      });
      setMsg('Certificate revoked. Public verification now returns invalid.');
      setRevokeCertId(null);
      setRevokeReason('');
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not revoke certificate.');
    }
  };

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/api/admin/testimonials', {
        method: 'POST',
        body: JSON.stringify({
          studentName: tName,
          batchId: tBatch,
          courseTitle: tCourse,
          quote: tQuote,
          publishNow,
        }),
      });
      setMsg(publishNow ? 'Genuine testimonial published to Public Home!' : 'Testimonial saved as draft.');
      setTName('');
      setTQuote('');
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not save testimonial.');
    }
  };

  const setTestimonialStatus = async (id: string, status: string) => {
    await apiFetch(`/api/admin/testimonials/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const moderateShowcase = async (id: string, adminShowcaseStatus: 'Published' | 'Private') => {
    setErr('');
    try {
      await apiFetch(`/api/admin/showcase/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ adminShowcaseStatus }),
      });
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Cannot publish without consent.');
    }
  };

  const handlePublishAward = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/api/admin/showcase-awards', {
        method: 'POST',
        body: JSON.stringify({
          awardType,
          studentId: awardStudentId,
          periodLabel: awardPeriod,
          overrideReason: awardOverride || undefined,
        }),
      });
      setMsg('Student spotlight published to Public Home.');
      setAwardOverride('');
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not publish award.');
    }
  };

  const handleAddBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/api/admin/blog', {
        method: 'POST',
        body: JSON.stringify({
          title: blogTitle,
          courseId: blogCourse,
          category: blogCategory,
          summary: blogSummary,
        }),
      });
      setMsg('Published blog/learning guide article.');
      setBlogTitle('');
      setBlogSummary('');
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not publish article.');
    }
  };

  const handleDeleteBlog = async (id: string) => {
    setErr('');
    try {
      await apiFetch(`/api/admin/blog/${id}`, { method: 'DELETE' });
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not delete article.');
    }
  };

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/api/admin/site-settings', {
        method: 'PATCH',
        body: JSON.stringify({
          heroHeading,
          announcementBanner: bannerText,
          certificateSignatory: signatoryName,
        }),
      });
      setMsg('Updated homepage copy and certificate signatory metadata.');
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not update site settings.');
    }
  };

  return (
    <AdminLayout title="Content, Certificates & Public Showcase Manager">
      <div className="bg-surface border border-border rounded-xl p-2 flex flex-wrap gap-1.5" role="tablist">
        {(
          [
            ['certs', 'Certificates & Issuance'],
            ['showcase', 'Portfolio Approvals'],
            ['testimonials', 'Testimonials'],
            ['awards', 'Spotlights / Hall of Fame'],
            ...(user?.role === 'super_admin' ? ([['blog', 'Blog & Site Settings']] as const) : []),
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3 min-h-10 rounded-DEFAULT text-label-sm font-label ${
              tab === key ? 'bg-navy text-on-navy' : 'bg-surface-subtle text-navy'
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>

      {err && <div className="bg-danger-soft text-on-danger-soft rounded-xl p-gutter-md">{err}</div>}
      {msg && <div className="bg-success-soft text-on-success-soft rounded-xl p-gutter-md">{msg}</div>}

      {tab === 'certs' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <form onSubmit={(e) => void handleIssueCert(e)} className="lg:col-span-5 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-3">
            <h2 className="font-headline text-headline-sm text-navy">{t('Issue Verifiable Certificate')}</h2>
            <select
              value={certStudentId}
              onChange={(e) => setCertStudentId(e.target.value)}
              className="min-h-10 rounded-DEFAULT border border-border px-3"
            >
              {data?.students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName} ({s.rollNo})</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={credentialTitle}
              onChange={(e) => setCredentialTitle(e.target.value)}
              className="min-h-10 rounded-DEFAULT border border-border px-3"
            />
            <button type="submit" className="min-h-10 bg-primary text-on-primary rounded-DEFAULT font-label text-label-lg">
              {t('Issue Certificate')}
            </button>
            {issuedCodeOnce && (
              <div className="bg-warm-gold-soft border border-warm-gold rounded-lg p-3 text-on-warm-gold-soft">
                <p className="text-label-sm font-semibold">New Public Verification Code (Shown Once):</p>
                <p className="font-mono text-label-lg select-all" dir="ltr">{issuedCodeOnce}</p>
                <Link to={`/verify/${issuedCodeOnce}`} className="text-primary underline text-label-sm">
                  Verify on Public Route →
                </Link>
              </div>
            )}
          </form>

          <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-3">
            <h2 className="font-headline text-headline-sm text-navy">{t('Issued Certificates Registry')}</h2>
            {data?.certificates.map((c) => (
              <div key={c.id} className="border border-border rounded-lg p-3 flex flex-wrap justify-between items-center gap-2">
                <div>
                  <p className="font-semibold text-navy">{c.studentName}</p>
                  <p className="text-label-sm text-muted">{c.credentialTitle} · {c.issueDate}</p>
                  <span className={`font-mono text-label-sm ${c.status === 'Valid' ? 'text-success' : 'text-danger'}`}>
                    ...{c.codeHint} ({c.status})
                  </span>
                  {c.revocationReason && <p className="text-label-sm text-danger">Revoked: {c.revocationReason}</p>}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void downloadAdminPdf(`/api/admin/certificates/${c.id}/pdf`, `cert-${c.id}.pdf`, token).catch(
                        (e) => setErr(e instanceof Error ? e.message : 'PDF failed')
                      )
                    }
                    className="px-3 py-1.5 rounded bg-navy text-on-navy text-label-sm"
                  >
                    {t('Official PDF')}
                  </button>
                  {c.status === 'Valid' && (
                    <button
                      type="button"
                      onClick={() => {
                        setRevokeCertId(c.id);
                        setRevokeReason('');
                      }}
                      className="px-3 py-1.5 rounded bg-danger-soft text-on-danger-soft text-label-sm"
                    >
                      {t('Revoke')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {revokeCertId && (
        <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form onSubmit={(e) => void handleRevokeCert(e)} className="bg-surface border border-border rounded-xl max-w-md w-full p-gutter-lg flex flex-col gap-3">
            <h3 className="font-headline text-headline-sm text-navy">{t('Revoke Certificate')}</h3>
            <p className="text-label-sm text-muted">{t('Immediately invalidates public verification output. Mandatory reason (min 4 chars).')}</p>
            <input
              type="text"
              required
              minLength={4}
              placeholder={t('Revocation reason...')}
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              className="min-h-10 rounded border border-border px-3"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRevokeCertId(null)} className="px-4 min-h-10 border border-border rounded text-label-sm">{t('Cancel')}</button>
              <button type="submit" className="px-4 min-h-10 bg-danger text-on-danger rounded text-label-lg">{t('Confirm Revoke')}</button>
            </div>
          </form>
        </div>
      )}

      {tab === 'showcase' && (
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-navy">{t('Consent-Gated Public Showcase Approvals')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {data?.showcaseItems.map((item) => (
              <article key={item.id} className="border border-border rounded-lg p-gutter-md flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <strong className="text-navy">{item.title}</strong>
                  <span
                    className={`px-2 py-0.5 rounded-full text-label-sm ${
                      item.consentToShowcase
                        ? 'bg-success-soft text-on-success-soft'
                        : 'bg-danger-soft text-on-danger-soft'
                    }`}
                  >
                    {item.consentToShowcase ? 'Consent Recorded' : 'Consent Absent'}
                  </span>
                </div>
                <p className="text-label-sm text-muted">Status: {item.adminShowcaseStatus}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!item.consentToShowcase}
                    onClick={() => void moderateShowcase(item.id, 'Published')}
                    className="px-3 min-h-10 bg-primary text-on-primary rounded-DEFAULT text-label-sm disabled:opacity-50"
                  >
                    {t('Approve Public Showcase')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void moderateShowcase(item.id, 'Private')}
                    className="px-3 min-h-10 border border-border text-navy rounded-DEFAULT text-label-sm"
                  >
                    {t('Keep Private')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === 'testimonials' && (
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-sm text-navy">{t('Student Testimonials Manager')}</h2>
            <p className="text-body-md text-muted">
              {t('Testimonials start empty. Enter and publish genuine verified student quotes with consent.')}
            </p>
          </div>
          <form onSubmit={(e) => void handleAddTestimonial(e)} className="bg-surface-subtle border border-border rounded-lg p-gutter-md grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder={t('Student Display Name (with consent)')}
              value={tName}
              onChange={(e) => setTName(e.target.value)}
              className="min-h-10 rounded-DEFAULT border border-border px-3 bg-surface"
            />
            <select
              value={tBatch}
              onChange={(e) => setTBatch(e.target.value as BatchId)}
              className="min-h-10 rounded-DEFAULT border border-border px-3 bg-surface"
            >
              {BATCHES.map((b) => (
                <option key={b.id} value={b.id}>{b.label}</option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder={t('Course Track')}
              value={tCourse}
              onChange={(e) => setTCourse(e.target.value)}
              className="min-h-10 rounded-DEFAULT border border-border px-3 bg-surface"
            />
            <textarea
              required
              rows={2}
              placeholder={t('Verified student feedback quote...')}
              value={tQuote}
              onChange={(e) => setTQuote(e.target.value)}
              className="md:col-span-3 rounded-DEFAULT border border-border p-3 bg-surface"
            />
            <label className="md:col-span-2 flex items-center gap-2 text-body-md text-navy">
              <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} />
              <span>{t('Publish immediately to Public Home')}</span>
            </label>
            <button type="submit" className="min-h-10 bg-primary text-on-primary rounded-DEFAULT font-label text-label-lg">
              {t('Save Testimonial')}
            </button>
          </form>

          <div className="flex flex-col gap-2">
            {data?.testimonials.length === 0 ? (
              <p className="text-muted">{t('No testimonials submitted yet.')}</p>
            ) : (
              data?.testimonials.map((item) => (
                <div key={item.id} className="border border-border rounded-lg p-3 flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <strong className="text-navy">{item.studentName}</strong> ·{' '}
                    <span className="text-label-sm text-muted">{item.courseTitle}</span>
                    <p className="text-body-md text-navy mt-1">“{item.quote}”</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="bg-surface-subtle px-2 py-0.5 rounded-full text-label-sm">{item.status}</span>
                    <button
                      type="button"
                      onClick={() => void setTestimonialStatus(item.id, item.status === 'Published' ? 'Approved' : 'Published')}
                      className="px-3 py-1.5 rounded bg-primary text-on-primary text-label-sm"
                    >
                      {item.status === 'Published' ? 'Unpublish' : 'Publish'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {tab === 'awards' && (
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-navy">{t('Student of the Week / Month Spotlights')}</h2>
          <form onSubmit={(e) => void handlePublishAward(e)} className="bg-surface-subtle border border-border rounded-lg p-gutter-md grid grid-cols-1 md:grid-cols-4 gap-3">
            <select value={awardType} onChange={(e) => setAwardType(e.target.value as typeof awardType)} className="min-h-10 rounded border border-border px-3 bg-surface">
              <option value="student_of_week">Student of the Week</option>
              <option value="student_of_month">Student of the Month</option>
            </select>
            <select value={awardStudentId} onChange={(e) => setAwardStudentId(e.target.value)} className="min-h-10 rounded border border-border px-3 bg-surface">
              {data?.students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName} ({s.rollNo})</option>
              ))}
            </select>
            <input type="text" required placeholder="Period Label (e.g. Week 3 — Dec 2026)" value={awardPeriod} onChange={(e) => setAwardPeriod(e.target.value)} className="min-h-10 rounded border border-border px-3 bg-surface" />
            <input type="text" placeholder="Super Admin consent override (if needed)" value={awardOverride} onChange={(e) => setAwardOverride(e.target.value)} className="min-h-10 rounded border border-border px-3 bg-surface" />
            <button type="submit" className="w-fit px-4 min-h-10 bg-primary text-on-primary rounded text-label-lg">{t('Publish Spotlight Award')}</button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data?.showcaseAwards?.map((aw) => (
              <div key={aw.id} className="border border-border rounded-lg p-3 flex justify-between items-center">
                <div>
                  <span className="font-mono text-label-sm text-primary">{aw.awardType} · {aw.periodLabel}</span>
                  <p className="font-semibold text-navy">{aw.studentName} ({aw.batchId})</p>
                </div>
                <span className="bg-warm-gold-soft text-on-warm-gold-soft px-2.5 py-0.5 rounded-full text-label-sm">
                  {aw.compositeScore} ({aw.masteryBadge})
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'blog' && user?.role === 'super_admin' && (
        <section className="flex flex-col gap-gutter-lg">
          <form onSubmit={(e) => void handleSaveSiteSettings(e)} className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-3">
            <h2 className="font-headline text-headline-sm text-navy">{t('Homepage Banner & Certificate Signatory (Super Admin)')}</h2>
            <input type="text" value={heroHeading} onChange={(e) => setHeroHeading(e.target.value)} placeholder="Hero Heading" className="min-h-10 rounded border border-border px-3" />
            <input type="text" value={bannerText} onChange={(e) => setBannerText(e.target.value)} placeholder="Announcement Banner" className="min-h-10 rounded border border-border px-3" />
            <input type="text" value={signatoryName} onChange={(e) => setSignatoryName(e.target.value)} placeholder="Certificate Signatory" className="min-h-10 rounded border border-border px-3" />
            <button type="submit" className="w-fit px-4 min-h-10 bg-navy text-on-navy rounded text-label-lg">{t('Save Site Settings')}</button>
          </form>

          <form onSubmit={(e) => void handleAddBlog(e)} className="bg-surface border border-border rounded-xl p-gutter-lg grid grid-cols-1 md:grid-cols-3 gap-3">
            <h2 className="md:col-span-3 font-headline text-headline-sm text-navy">{t('Publish Public Blog / Resource Article')}</h2>
            <input type="text" required placeholder="Article Title" value={blogTitle} onChange={(e) => setBlogTitle(e.target.value)} className="min-h-10 rounded border border-border px-3" />
            <select value={blogCourse} onChange={(e) => setBlogCourse(e.target.value as CourseId)} className="min-h-10 rounded border border-border px-3">
              {COURSES.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <input type="text" placeholder="Category" value={blogCategory} onChange={(e) => setBlogCategory(e.target.value)} className="min-h-10 rounded border border-border px-3" />
            <textarea rows={2} required placeholder="Article Summary..." value={blogSummary} onChange={(e) => setBlogSummary(e.target.value)} className="md:col-span-3 rounded border border-border p-3" />
            <button type="submit" className="w-fit px-4 min-h-10 bg-primary text-on-primary rounded text-label-lg">{t('Publish Article')}</button>
          </form>

          <div className="flex flex-col gap-2">
            {data?.blogArticles?.map((b) => (
              <div key={b.id} className="bg-surface border border-border rounded-lg p-3 flex justify-between items-center gap-2">
                <div>
                  <span className="font-mono text-label-sm text-primary">{b.category} · {b.publishedAt}</span>
                  <h3 className="font-semibold text-navy">{b.title}</h3>
                  <p className="text-label-sm text-muted">{b.summary}</p>
                </div>
                <button type="button" onClick={() => void handleDeleteBlog(b.id)} className="px-3 py-1 rounded bg-danger-soft text-on-danger-soft text-label-sm">
                  {t('Delete')}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </AdminLayout>
  );
};
