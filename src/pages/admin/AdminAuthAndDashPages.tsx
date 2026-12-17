import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth, type AuthUser } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { type BatchConfig, type PktDateParts } from '../../domain/academy';
import { AdminLayout } from '../../layouts/AdminLayout';

/* ==================== SCREEN 21: ADMIN SIGN IN ==================== */
export const AdminLoginPage: React.FC = () => {
  const { t } = useLanguage();
  const { needsSuperAdminClaim, loadingBootstrap, setSession } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const activateToken = params.get('activate') || '';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [alsoEnableSamples, setAlsoEnableSamples] = useState(true);
  const [samplePassword, setSamplePassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password, portal: 'admin' }),
      });
      const data = (await res.json()) as { token?: string; user?: AuthUser; error?: string };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'Admin sign in failed.');
      }
      setSession(data.token, data.user);
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (alsoEnableSamples && samplePassword.length < 8) {
      setError('Sample preview password must be at least 8 characters when enabled.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/claim-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: claimPassword,
          alsoEnableSampleBatchAndStudents: alsoEnableSamples,
          samplePassword: alsoEnableSamples ? samplePassword : undefined,
        }),
      });
      const data = (await res.json()) as { token?: string; user?: AuthUser; error?: string };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'Could not claim Super Admin workspace.');
      }
      setSession(data.token, data.user);
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workspace claim failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: activateToken,
          newPassword,
          expectedPortal: 'admin',
        }),
      });
      const data = (await res.json()) as { token?: string; user?: AuthUser; error?: string };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'Activation failed.');
      }
      setSession(data.token, data.user);
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Activation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy text-on-navy flex items-center justify-center p-gutter-md">
      <div className="w-full max-w-[480px] bg-surface text-on-surface border border-border rounded-xl p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-10 h-10 rounded-DEFAULT bg-navy text-warm-gold flex items-center justify-center font-headline text-label-lg">
              IBA
            </div>
            <div>
              <h1 className="font-headline text-headline-sm text-navy">
                {activateToken
                  ? t('Activate Admin Account')
                  : needsSuperAdminClaim
                    ? t('First-Run Super Admin Setup')
                    : t('Admin Sign In')}
              </h1>
              <p className="font-body text-label-sm text-muted">{t('The Inspire Business Academy Sadiqabad')}</p>
            </div>
          </div>
          <Link to="/" className="text-label-sm text-primary hover:underline">
            {t('Public Site')}
          </Link>
        </div>

        {loadingBootstrap ? (
          <p className="text-body-md text-muted">{t('Checking workspace status...')}</p>
        ) : activateToken ? (
          <form onSubmit={(e) => void handleActivate(e)} className="flex flex-col gap-gutter-md">
            <p className="text-label-sm text-primary">
              {t('Single-use admin activation link detected. Set your personal password below.')}
            </p>
            <label className="flex flex-col gap-1">
              <span className="text-label-lg text-navy">{t('New Password (min 8 chars)')}</span>
              <div className="flex gap-2">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="flex-1 min-h-[44px] rounded-DEFAULT border border-border px-3"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="px-3 min-h-[44px] rounded-DEFAULT border border-border bg-surface-subtle text-label-sm text-navy"
                >
                  {showPassword ? t('Hide') : t('Show')}
                </button>
              </div>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-lg text-navy">{t('Confirm Password')}</span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="min-h-[44px] rounded-DEFAULT border border-border px-3"
              />
            </label>
            {error && <div className="bg-danger-soft text-on-danger-soft rounded-DEFAULT p-3">{error}</div>}
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg"
            >
              {loading ? t('Activating...') : t('Activate Admin Account')}
            </button>
          </form>
        ) : needsSuperAdminClaim ? (
          <form onSubmit={(e) => void handleClaimAdmin(e)} className="flex flex-col gap-gutter-md">
            <div className="bg-primary-soft border border-primary/20 rounded-lg p-3 text-body-md text-navy">
              {t(
                'Set the initial Super Admin password for Mr. Adeel Bhatti (superadmin@inspireacademy.local). This one-time setup locks once claimed.'
              )}
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-label-lg text-navy">{t('Super Admin Password (min 8 chars)')}</span>
              <div className="flex gap-2">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={claimPassword}
                  onChange={(e) => setClaimPassword(e.target.value)}
                  placeholder="Choose a strong password"
                  className="flex-1 min-h-[44px] rounded-DEFAULT border border-border px-3"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="px-3 min-h-[44px] rounded-DEFAULT border border-border bg-surface-subtle text-label-sm text-navy"
                >
                  {showPassword ? t('Hide') : t('Show')}
                </button>
              </div>
            </label>
            <label className="flex items-start gap-2 text-body-md text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={alsoEnableSamples}
                onChange={(e) => setAlsoEnableSamples(e.target.checked)}
                className="mt-1"
              />
              <span>
                {t(
                  'Also initialize sample Batch 1 Admin (batch1.admin@inspireacademy.local) & sample student accounts (e.g. IBA-B1-001) with chosen preview password'
                )}
              </span>
            </label>
            {alsoEnableSamples && (
              <label className="flex flex-col gap-1">
                <span className="text-label-lg text-navy">{t('Sample Preview Password (min 8 chars)')}</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={samplePassword}
                  onChange={(e) => setSamplePassword(e.target.value)}
                  placeholder="Choose sample preview password"
                  className="min-h-[44px] rounded-DEFAULT border border-border px-3"
                />
              </label>
            )}
            {error && <div className="bg-danger-soft text-on-danger-soft rounded-DEFAULT p-3">{error}</div>}
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg hover:bg-navy"
            >
              {loading ? t('Configuring...') : t('Claim Super Admin & Enter Dashboard')}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleLogin(e)} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="text-label-lg text-navy">{t('Admin Email or Username')}</span>
              <input
                type="text"
                required
                dir="ltr"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="superadmin@inspireacademy.local"
                className="min-h-[44px] rounded-DEFAULT border border-border px-3"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-lg text-navy">{t('Password')}</span>
              <div className="flex gap-2">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="flex-1 min-h-[44px] rounded-DEFAULT border border-border px-3"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="px-3 min-h-[44px] rounded-DEFAULT border border-border bg-surface-subtle text-label-sm text-navy"
                >
                  {showPassword ? t('Hide') : t('Show')}
                </button>
              </div>
            </label>
            {error && <div className="bg-danger-soft text-on-danger-soft rounded-DEFAULT p-3">{error}</div>}
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg hover:bg-navy"
            >
              {loading ? t('Signing in...') : t('Sign In to Admin Panel')}
            </button>
          </form>
        )}

        <div className="border-t border-border pt-3 flex items-center justify-between text-label-sm text-muted">
          <span>{t('Role-scoped Super Admin & Batch Admin')}</span>
          <Link to="/student/login" className="text-primary hover:underline">
            {t('Student Portal Login →')}
          </Link>
        </div>
      </div>
    </div>
  );
};

/* ==================== SCREEN 22: ADMIN OPERATIONS DASHBOARD ==================== */
export const AdminDashboardPage: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<{
    pkt: PktDateParts;
    scheduleMode: string;
    scope: string;
    kpis: {
      activeStudents: number;
      inactiveStudents: number;
      attendancePct: number;
      testsCount: number;
      diariesCount: number;
      overdueAmountPkr: number;
      overdueAccounts: number;
      newInquiriesCount: number;
    };
    batches: Array<BatchConfig & { enrolledCount: number; isBatchActive: boolean; currentBlock: string }>;
    auditLogs: Array<{
      id: string;
      timestampPkt: string;
      actorName: string;
      batchScope: string;
      action: string;
      details: string;
    }>;
    holidays: string[];
  } | null>(null);
  const [error, setError] = useState('');
  const [modeStatus, setModeStatus] = useState('');

  const load = useCallback(() => {
    void apiFetch<Exclude<typeof data, null>>('/api/admin/dashboard')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load dashboard.'));
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const setScheduleMode = async (mode: string) => {
    setModeStatus('');
    try {
      await apiFetch('/api/admin/schedule-mode', {
        method: 'POST',
        body: JSON.stringify({ mode }),
      });
      setModeStatus(`Schedule window updated to ${mode}.`);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update schedule mode.');
    }
  };

  return (
    <AdminLayout title="Admin Operations Dashboard">
      {error && <div className="bg-danger-soft text-on-danger-soft rounded-xl p-gutter-md">{error}</div>}
      {modeStatus && <div className="bg-success-soft text-on-success-soft rounded-xl p-gutter-md">{modeStatus}</div>}

      {data && (
        <>
          {/* Quick Actions */}
          <section className="bg-surface border border-border rounded-xl p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-headline text-label-lg text-navy">{t('Quick Actions')}</span>
            <div className="flex flex-wrap gap-gutter-sm">
              <Link to="/admin/students" className="bg-primary text-on-primary px-4 min-h-10 rounded-DEFAULT font-body text-label-lg inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">person_add</span>
                <span>{t('Add Student')}</span>
              </Link>
              <Link to="/admin/attendance" className="bg-navy text-on-navy px-4 min-h-10 rounded-DEFAULT font-body text-label-lg inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">fact_check</span>
                <span>{t('Mark Attendance')}</span>
              </Link>
              <Link to="/admin/assessments" className="bg-surface-subtle border border-border text-navy px-4 min-h-10 rounded-DEFAULT font-body text-label-lg inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">quiz</span>
                <span>{t('Create Daily Test')}</span>
              </Link>
              <Link to="/admin/fees" className="bg-surface-subtle border border-border text-navy px-4 min-h-10 rounded-DEFAULT font-body text-label-lg inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">payments</span>
                <span>{t('Record Payment')}</span>
              </Link>
              <Link to="/admin/reports" className="bg-surface-subtle border border-border text-navy px-4 min-h-10 rounded-DEFAULT font-body text-label-lg inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">summarize</span>
                <span>{t('Generate Report')}</span>
              </Link>
            </div>
          </section>

          {/* Super Admin Schedule Window Switcher */}
          {user?.role === 'super_admin' && (
            <section className="bg-surface border border-border rounded-xl p-gutter-md flex flex-wrap items-center justify-between gap-2">
              <span className="font-headline text-label-lg text-navy">{t('Class Schedule Mode (Preview)')}</span>
              <select
                aria-label="Class schedule simulation mode"
                value={data.scheduleMode}
                onChange={(e) => void setScheduleMode(e.target.value)}
                className="min-h-10 rounded-DEFAULT border border-border px-3 text-body-md bg-surface"
              >
                <option value="live_pkt">{t('Live PKT Clock')}</option>
                <option value="batch1_typing_open">{t('Batch 1 Typing Open')}</option>
                <option value="batch1_typing_late">{t('Batch 1 Typing Late (Locked)')}</option>
                <option value="batch1_test_open">{t('Batch 1 Daily Test Open')}</option>
                <option value="batch4_maghrib">{t('Batch 4 Maghrib Prayer')}</option>
                <option value="post_7pm_keys_released">{t('Post-7:00 PM Keys Released')}</option>
              </select>
            </section>
          )}

          {/* KPI Summary Row */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            <article className="bg-surface border border-border rounded-lg p-gutter-md flex flex-col gap-1">
              <span className="font-body text-label-sm text-muted">{t('Students (Active / Inactive)')}</span>
              <p className="font-headline text-headline-md text-navy tabular-nums" dir="ltr">
                {data.kpis.activeStudents} <span className="text-body-md text-muted font-normal">/ {data.kpis.inactiveStudents} inactive</span>
              </p>
              <span className="bg-primary-soft text-on-primary-soft px-2 py-0.5 rounded-full text-label-sm w-fit">
                {data.kpis.newInquiriesCount} new inquiries
              </span>
            </article>

            <article className="bg-surface border border-border rounded-lg p-gutter-md flex flex-col gap-1">
              <span className="font-body text-label-sm text-muted">{t("Today's Attendance")}</span>
              <p className="font-headline text-headline-md text-navy tabular-nums" dir="ltr">
                {data.kpis.attendancePct}%
              </p>
              <span className="font-mono text-label-sm text-muted" dir="ltr">{data.pkt.formattedTime}</span>
            </article>

            <article className="bg-surface border border-border rounded-lg p-gutter-md flex flex-col gap-1">
              <span className="font-body text-label-sm text-muted">{t('Tests & Diaries')}</span>
              <p className="font-headline text-headline-md text-navy tabular-nums" dir="ltr">
                {data.kpis.testsCount} tests · {data.kpis.diariesCount} diaries
              </p>
              <span className="bg-warm-gold-soft text-on-warm-gold-soft px-2 py-0.5 rounded-full text-label-sm w-fit">
                {t('Key releases 7:00 PM PKT')}
              </span>
            </article>

            <article className="bg-surface border border-border rounded-lg p-gutter-md flex flex-col gap-1">
              <span className="font-body text-label-sm text-muted">{t('Overdue Fees')}</span>
              <p className="font-headline text-headline-md text-danger tabular-nums" dir="ltr">
                Rs.{data.kpis.overdueAmountPkr}/-
              </p>
              <span className="font-body text-label-sm text-muted">
                {data.kpis.overdueAccounts} accounts due
              </span>
            </article>
          </section>

          {/* Batches & Holidays */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-navy">{t('Current Classes & Batch Windows (PKT)')}</h2>
                <span className="font-mono text-label-sm text-muted">Mon–Fri · Sat–Sun Off</span>
              </div>
              <div className="flex flex-col gap-gutter-sm">
                {data.batches.map((b) => (
                  <div
                    key={b.id}
                    className={`rounded-lg p-3 flex items-center justify-between gap-2 border ${
                      b.isBatchActive ? 'border-primary bg-primary-soft/40' : 'border-border'
                    }`}
                  >
                    <div>
                      <p className="font-headline text-label-lg text-navy">
                        {b.label} ({b.timeRangeLabel})
                      </p>
                      <p className="font-body text-body-md text-muted">
                        {b.enrolledCount} enrolled · Block 2: {b.block2Label}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-label-sm shrink-0 ${
                        b.isBatchActive ? 'bg-success-soft text-on-success-soft' : 'bg-surface-subtle text-navy'
                      }`}
                    >
                      {b.isBatchActive ? t('Active Now') : b.currentBlock.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-navy">{t('Upcoming Holidays & Notices')}</h2>
              <ul className="flex flex-col gap-2 text-body-md">
                {data.holidays.map((h) => (
                  <li key={h} className="flex items-center justify-between border-b border-border pb-2">
                    <span className="text-navy">{t('Declared Academy Holiday')}</span>
                    <span className="font-mono text-label-sm text-muted" dir="ltr">{h}</span>
                  </li>
                ))}
                <li className="flex items-center justify-between">
                  <span className="text-navy">{t('Weekend Off (Sat–Sun)')}</span>
                  <span className="bg-surface-subtle px-2 py-0.5 rounded-full text-label-sm text-muted">Weekly</span>
                </li>
              </ul>
            </div>
          </section>

          {/* Recent Audit Activity */}
          <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-navy">{t('Recent Audit Activity')}</h2>
              <span className="font-body text-label-sm text-muted">{t('Immutable log · PKT')}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-label-sm text-muted">
                    <th className="py-2 pr-4">{t('Time')}</th>
                    <th className="py-2 pr-4">{t('Actor')}</th>
                    <th className="py-2 pr-4">{t('Scope')}</th>
                    <th className="py-2">{t('Action')}</th>
                  </tr>
                </thead>
                <tbody className="text-body-md divide-y divide-border">
                  {data.auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 pr-4 font-mono text-label-sm text-muted" dir="ltr">
                        {l.timestampPkt ?? '—'}
                      </td>
                      <td className="py-2.5 pr-4 text-navy">{l.actorName}</td>
                      <td className="py-2.5 pr-4 text-muted">{l.batchScope}</td>
                      <td className="py-2.5 text-navy">
                        <strong>{l.action}</strong> — {l.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </AdminLayout>
  );
};
