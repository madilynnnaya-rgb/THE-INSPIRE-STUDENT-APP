import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth, type AuthUser } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { computeTypingMetrics } from '../../domain/academy';
import { PWAInstallButton, useOnlineStatus } from '../../components/PWAInstall';

/* ==================== SCREEN 06: STUDENT PORTAL LOGIN ==================== */
export const StudentLoginPage: React.FC = () => {
  const { t } = useLanguage();
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const activateToken = params.get('activate') || '';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
        body: JSON.stringify({ identifier, password, portal: 'student' }),
      });
      const data = (await res.json()) as { token?: string; user?: AuthUser; error?: string };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'Sign in failed.');
      }
      setSession(data.token, data.user);
      navigate('/student');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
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
          expectedPortal: 'student',
        }),
      });
      const data = (await res.json()) as { token?: string; user?: AuthUser; error?: string };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'Activation failed.');
      }
      setSession(data.token, data.user);
      navigate('/student');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Activation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center py-gutter-xl px-gutter-md">
      <div className="w-full max-w-[460px] bg-surface border border-border rounded-xl p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-DEFAULT bg-navy text-warm-gold flex items-center justify-center font-headline text-label-lg">
            IBA
          </div>
          <div>
            <h1 className="font-headline text-headline-sm text-navy">
              {activateToken ? t('Activate Student Account') : t('Student Portal Login')}
            </h1>
            <p className="font-body text-label-sm text-muted">
              {t('The Inspire Business Academy Sadiqabad')}
            </p>
          </div>
        </div>

        <div className="bg-surface-subtle border border-border rounded-lg p-3 text-body-md text-muted">
          {t(
            'Student accounts are provisioned by academy administrators. Self-registration is disabled. Use your Roll Number (e.g. IBA-B1-001) or registered phone/email.'
          )}
        </div>

        {activateToken ? (
          <form onSubmit={(e) => void handleActivate(e)} className="flex flex-col gap-gutter-md">
            <p className="text-label-sm text-primary">
              {t('Single-use activation link verified. Set your personal password below.')}
            </p>
            <label className="flex flex-col gap-1">
              <span className="text-label-lg text-navy">{t('New Password (min 8 chars)')}</span>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="min-h-[44px] rounded-DEFAULT border border-border px-3"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-lg text-navy">{t('Confirm Password')}</span>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="min-h-[44px] rounded-DEFAULT border border-border px-3"
              />
            </label>
            {error && (
              <div className="bg-danger-soft text-on-danger-soft rounded-DEFAULT p-3 text-body-md">
                {t(error)}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg hover:bg-navy"
            >
              {loading ? t('Activating...') : t('Activate & Enter Student Portal')}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleLogin(e)} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="text-label-lg text-navy">{t('Roll Number / Email / Phone')}</span>
              <input
                type="text"
                required
                dir="ltr"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="IBA-B1-001"
                className="min-h-[44px] rounded-DEFAULT border border-border px-3 text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-lg text-navy">{t('Password')}</span>
              <div className="relative flex items-center">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] rounded-DEFAULT border border-border px-3 pr-16 text-body-md"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 px-2 py-1 text-label-sm text-primary hover:text-navy"
                >
                  {showPassword ? t('Hide') : t('Show')}
                </button>
              </div>
            </label>
            {error && (
              <div className="bg-danger-soft text-on-danger-soft rounded-DEFAULT p-3 text-body-md">
                {t(error)}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg hover:bg-navy transition-colors"
            >
              {loading ? t('Signing in...') : t('Sign In to Student Portal')}
            </button>
          </form>
        )}

        <div className="border-t border-border pt-3 flex items-center justify-between text-label-sm text-muted">
          <Link to="/contact" className="text-primary hover:underline">
            {t('Need an account? Submit Inquiry')}
          </Link>
          <Link to="/admin/login" className="hover:text-navy">
            {t('Admin Sign In →')}
          </Link>
        </div>
      </div>
    </div>
  );
};

/* ==================== SCREEN 07: CERTIFICATE VERIFICATION ==================== */
export const VerifyCertificatePage: React.FC = () => {
  const { t } = useLanguage();
  const { verificationCode: routeCode } = useParams();
  const [code, setCode] = useState(routeCode || '');
  const [result, setResult] = useState<{
    valid: boolean;
    studentName?: string;
    credentialTitle?: string;
    issueDate?: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const runVerify = async (targetCode: string) => {
    if (!targetCode.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/certificates/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verificationCode: targetCode }),
      });
      const json = (await res.json()) as {
        valid: boolean;
        studentName?: string;
        credentialTitle?: string;
        issueDate?: string;
      };
      setResult(json);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeCode) {
      setCode(routeCode);
      void runVerify(routeCode);
    }
  }, [routeCode]);

  return (
    <div className="py-gutter-xl lg:py-section flex-1">
      <div className="max-w-[680px] mx-auto px-gutter-md flex flex-col gap-gutter-lg">
        <div className="bg-surface border border-border rounded-xl p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-primary text-[28px]" aria-hidden="true">
              verified
            </span>
            <div>
              <h1 className="font-headline text-headline-md text-navy">{t('Certificate Verification')}</h1>
              <p className="font-body text-body-md text-muted">
                {t('Verify official certificates issued by The Inspire Business Academy Sadiqabad.')}
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runVerify(code);
            }}
            className="flex flex-col sm:flex-row gap-gutter-sm"
          >
            <input
              type="text"
              required
              dir="ltr"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="IBA-CERT-2026-8F4A-9B2C"
              aria-label={t('Verification Code')}
              className="flex-1 min-h-[44px] rounded-DEFAULT border border-border px-3 font-mono text-body-md"
            />
            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] px-gutter-lg bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg hover:bg-navy"
            >
              {loading ? t('Checking...') : t('Verify')}
            </button>
          </form>

          <div className="flex items-center justify-between text-label-sm text-muted">
            <span>{t('Only minimal credential fields are displayed publicly.')}</span>
            <button
              type="button"
              onClick={() => {
                const sample = 'IBA-CERT-2026-8F4A-9B2C';
                setCode(sample);
                void runVerify(sample);
              }}
              className="text-primary hover:underline"
            >
              {t('Try Sample Code')}
            </button>
          </div>
        </div>

        {result && (
          <div
            className={`border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm ${
              result.valid
                ? 'bg-success-soft border-success text-on-success-soft'
                : 'bg-danger-soft border-danger text-on-danger-soft'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                {result.valid ? 'verified' : 'cancel'}
              </span>
              <h2 className="font-headline text-headline-sm">
                {result.valid ? t('Certificate Valid — Official Record') : t('Certificate Not Found or Invalid')}
              </h2>
            </div>
            {result.valid ? (
              <div className="bg-surface rounded-lg p-gutter-md border border-success/30 text-navy grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-label-sm text-muted block">{t('Student Name')}</span>
                  <strong className="text-navy">{result.studentName}</strong>
                </div>
                <div>
                  <span className="text-label-sm text-muted block">{t('Credential Title')}</span>
                  <strong className="text-navy">{result.credentialTitle}</strong>
                </div>
                <div>
                  <span className="text-label-sm text-muted block">{t('Issue Date')}</span>
                  <strong className="font-mono text-navy" dir="ltr">
                    {result.issueDate}
                  </strong>
                </div>
              </div>
            ) : (
              <p className="font-body text-body-md">
                {t('No active certificate matched that verification code. Check spacing and try again.')}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== SCREEN 08: PUBLIC TYPING PRACTICE ==================== */
const URDU_PHONETIC_KEYS = [
  { key: 'Q', ur: 'ق' }, { key: 'W', ur: 'و' }, { key: 'E', ur: 'ع' }, { key: 'R', ur: 'ر' }, { key: 'T', ur: 'ت' },
  { key: 'Y', ur: 'ے' }, { key: 'U', ur: 'ء' }, { key: 'I', ur: 'ی' }, { key: 'O', ur: 'ہ' }, { key: 'P', ur: 'پ' },
  { key: 'A', ur: 'ا' }, { key: 'S', ur: 'س' }, { key: 'D', ur: 'د' }, { key: 'F', ur: 'ف' }, { key: 'G', ur: 'گ' },
  { key: 'H', ur: 'ح' }, { key: 'J', ur: 'ج' }, { key: 'K', ur: 'ک' }, { key: 'L', ur: 'ل' }, { key: ';', ur: '؛' },
];

export const PublicTypingPracticePage: React.FC = () => {
  const { t } = useLanguage();
  const [practiceLang, setPracticeLang] = useState<'en' | 'ur'>('en');
  const [durationSec, setDurationSec] = useState<60 | 180 | 300>(60);
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const [finished, setFinished] = useState(false);

  const passage =
    practiceLang === 'en'
      ? 'Practical digital skills empower students in Sadiqabad to work confidently with office tools, web projects, and online freelance clients. Focus on accuracy before speed.'
      : 'صادق آباد کے طلبہ کے لیے عملی ڈیجیٹل مہارتیں اور اردو و انگریزی ٹائپنگ کی روزانہ مشق۔';

  useEffect(() => {
    if (!startedAt || finished) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (Math.floor((now - startedAt) / 1000) >= durationSec) {
        setFinished(true);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [startedAt, finished, durationSec]);

  const elapsedSec = startedAt ? Math.min(durationSec, Math.max(1, Math.floor((nowMs - startedAt) / 1000))) : 0;
  const remainingSec = Math.max(0, durationSec - elapsedSec);
  const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const ss = String(remainingSec % 60).padStart(2, '0');

  const metrics = useMemo(
    () =>
      computeTypingMetrics({
        targetText: passage,
        typedText: typed,
        elapsedSeconds: elapsedSec || 1,
      }),
    [passage, typed, elapsedSec]
  );

  const handleChange = (val: string) => {
    if (finished) return;
    if (!startedAt && val.length > 0) {
      const now = Date.now();
      setStartedAt(now);
      setNowMs(now);
    }
    setTyped(val);
    if (val.length >= passage.length) {
      setFinished(true);
    }
  };

  const resetPractice = (nextLang?: 'en' | 'ur', nextDur?: 60 | 180 | 300) => {
    if (nextLang) setPracticeLang(nextLang);
    if (nextDur) setDurationSec(nextDur);
    setTyped('');
    setStartedAt(null);
    setFinished(false);
  };

  return (
    <div className="py-gutter-xl lg:py-section flex-1">
      <div className="max-w-[1000px] mx-auto px-gutter-md flex flex-col gap-gutter-lg">
        {/* Notice Banner */}
        <div className="bg-primary-soft text-on-primary-soft border border-primary/20 rounded-lg px-gutter-lg py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-md">
            <strong>{t('Practice Estimate Only:')}</strong>{' '}
            {t(
              'Public typing practice is separate from official student Category B sessions and does not affect rankings.'
            )}
          </p>
          <Link to="/student/login" className="font-body text-label-lg text-primary hover:underline">
            {t('Student Login')} →
          </Link>
        </div>

        {/* Controls & Live Stats */}
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <div className="inline-flex rounded-DEFAULT border border-border p-1 bg-surface-subtle">
              <button
                type="button"
                onClick={() => resetPractice('en')}
                className={`px-3 py-1.5 rounded-sm font-body text-label-sm ${
                  practiceLang === 'en' ? 'bg-surface text-navy shadow-sm' : 'text-on-surface-subtle'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => resetPractice('ur')}
                className={`px-3 py-1.5 rounded-sm font-body text-label-sm ${
                  practiceLang === 'ur' ? 'bg-surface text-navy shadow-sm' : 'text-on-surface-subtle'
                }`}
              >
                اردو (Phonetic)
              </button>
            </div>
            <div className="inline-flex rounded-DEFAULT border border-border p-1 bg-surface-subtle">
              {([60, 180, 300] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => resetPractice(undefined, sec)}
                  className={`px-3 py-1.5 rounded-sm font-mono text-label-sm ${
                    durationSec === sec ? 'bg-surface text-navy shadow-sm' : 'text-on-surface-subtle'
                  }`}
                >
                  {sec / 60} min
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-gutter-lg">
            <div className="text-center">
              <p className="font-body text-label-sm text-muted">{t('Timer')}</p>
              <p className="font-mono text-headline-sm text-navy tabular-nums" dir="ltr">
                {mm}:{ss}
              </p>
            </div>
            <div className="text-center">
              <p className="font-body text-label-sm text-muted">Est. WPM</p>
              <p className="font-mono text-headline-sm text-primary tabular-nums" dir="ltr">
                {typed.length ? metrics.wpm : 0}
              </p>
            </div>
            <div className="text-center">
              <p className="font-body text-label-sm text-muted">Est. Accuracy</p>
              <p className="font-mono text-headline-sm text-success tabular-nums" dir="ltr">
                {metrics.accuracyPct}%
              </p>
            </div>
            <button
              type="button"
              onClick={() => resetPractice()}
              className="px-gutter-md py-2 rounded-DEFAULT border border-border bg-surface-subtle text-navy font-body text-label-lg"
            >
              Restart
            </button>
          </div>
        </section>

        {finished && (
          <div className="bg-success-soft text-on-success-soft border border-success rounded-xl p-gutter-md flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong className="font-headline text-label-lg block">{t('Completed! Practice Summary')}</strong>
              <span className="font-mono text-body-md" dir="ltr">
                {metrics.wpm} WPM · {metrics.accuracyPct}% Accuracy · {metrics.errorCount} Errors
              </span>
            </div>
            <button
              type="button"
              onClick={() => resetPractice()}
              className="px-4 py-2 rounded-DEFAULT bg-navy text-on-navy text-label-sm"
            >
              {t('Reset Passage')}
            </button>
          </div>
        )}

        {/* Typing Prompt & Input + Visual Keyboard */}
        <section className="bg-surface border border-border rounded-xl p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md">
          <div
            dir={practiceLang === 'ur' ? 'rtl' : 'ltr'}
            className={`bg-surface-subtle border border-border rounded-lg p-gutter-lg text-body-lg text-navy leading-relaxed select-none ${
              practiceLang === 'ur' ? 'font-urdu leading-loose' : 'font-body'
            }`}
          >
            {passage}
          </div>
          <textarea
            rows={3}
            dir={practiceLang === 'ur' ? 'rtl' : 'ltr'}
            value={typed}
            onChange={(e) => handleChange(e.target.value)}
            disabled={finished}
            placeholder={practiceLang === 'ur' ? 'یہاں اردو ٹائپ کریں...' : 'Start typing the passage above...'}
            className={`w-full rounded-DEFAULT border border-border p-gutter-md text-body-lg focus:border-primary focus:ring-2 focus:ring-primary/20 ${
              practiceLang === 'ur' ? 'font-urdu' : 'font-body'
            }`}
          />

          <div className="bg-background border border-border rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-headline text-label-sm text-navy">
                {t('Visual Keyboard & Home-Row Guide')}
              </span>
              <span className="font-body text-label-sm text-muted">
                {practiceLang === 'en'
                  ? 'Left: A S D F · Right: J K L ;'
                  : 'Urdu Phonetic Home Row: ا س د ف · ج ک ل ؛'}
              </span>
            </div>
            <div className="grid grid-cols-10 gap-1.5 text-center font-mono text-label-sm" dir="ltr">
              {URDU_PHONETIC_KEYS.map((k) => {
                const isHomeSide = ['A', 'S', 'D', 'K', 'L', ';'].includes(k.key);
                const isIndexAnchor = k.key === 'F' || k.key === 'J';
                return (
                  <div
                    key={k.key}
                    className={`rounded py-1.5 border ${
                      isIndexAnchor
                        ? 'bg-warm-gold-soft border-warning text-navy'
                        : isHomeSide
                        ? 'bg-primary-soft border-primary text-navy'
                        : 'bg-surface border-border text-navy'
                    }`}
                  >
                    <div>{k.key}</div>
                    {practiceLang === 'ur' && (
                      <div className="font-urdu text-label-sm text-primary leading-none">{k.ur}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

/* ==================== SCREEN 20: PWA INSTALL & OFFLINE STATE ==================== */
export const AppInstallPage: React.FC = () => {
  const { t } = useLanguage();
  const isOnline = useOnlineStatus();
  const [checkedMsg, setCheckedMsg] = useState('');

  const handleRetryConnection = async () => {
    setCheckedMsg('');
    try {
      const res = await fetch('/api/public/home');
      setCheckedMsg(res.ok ? 'Connected to Academy Server.' : 'Server reachable with limited response.');
    } catch {
      setCheckedMsg('Still offline. Please check your Wi-Fi or mobile data connection.');
    }
  };

  return (
    <div className="py-gutter-xl lg:py-section flex-1">
      <div className="max-w-[900px] mx-auto px-gutter-md flex flex-col gap-gutter-lg">
        <div className="bg-surface border border-border rounded-xl p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
              {t('PWA Install & Offline Guide')}
            </h1>
            <span
              className={`px-3 py-1 rounded-full text-label-sm ${
                isOnline
                  ? 'bg-success-soft text-on-success-soft'
                  : 'bg-warning-soft text-on-warning-soft'
              }`}
            >
              {isOnline ? t('Online & Ready') : t('Offline Mode Active')}
            </span>
          </div>
          <p className="font-body text-body-md text-muted">
            {t(
              'Install The Inspire Business Academy Sadiqabad app on Android, iOS, or Desktop for quick campus access.'
            )}
          </p>
          <div className="flex flex-wrap items-center gap-gutter-md">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => void handleRetryConnection()}
              className="px-4 py-2 rounded-DEFAULT border border-primary bg-primary-soft text-navy text-label-sm"
            >
              {t('Check Connection & Retry')}
            </button>
            <Link
              to="/student/login"
              className="px-4 py-2 rounded-DEFAULT border border-border bg-surface-subtle text-navy text-label-sm"
            >
              {t('Go to Student Login')}
            </Link>
          </div>
          {checkedMsg && <p className="text-label-sm text-primary">{checkedMsg}</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          <div className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-2">
            <h2 className="font-headline text-headline-sm text-navy">Android / Chrome / Edge</h2>
            <p className="font-body text-body-md text-muted">
              Click the Install App button above or open your browser menu and select “Install App” / “Add to Home screen”.
            </p>
          </div>
          <div className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-2">
            <h2 className="font-headline text-headline-sm text-navy">iPhone / iPad (Safari)</h2>
            <p className="font-body text-body-md text-muted">
              Open in Safari, tap the Share icon at the bottom bar, scroll down, and tap “Add to Home Screen”.
            </p>
          </div>
          <div className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-2">
            <h2 className="font-headline text-headline-sm text-navy">{t('Online-Required Security Rules')}</h2>
            <p className="font-body text-body-md text-muted">
              {t(
                'Official Category B typing timers, Daily Lecture Tests, attendance marking, fee ledgers, and AI Assistant are strictly Network-Only to protect accuracy and privacy.'
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
