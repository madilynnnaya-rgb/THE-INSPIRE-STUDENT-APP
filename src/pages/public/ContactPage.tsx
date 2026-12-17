import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ACADEMY_FACTS,
  BATCHES,
  COURSES,
  type BatchId,
  type CourseId,
  type MsOfficeSubmodule,
} from '../../domain/academy';
import { useLanguage } from '../../contexts/LanguageContext';

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: {
        sitekey: string;
        callback: (token: string) => void;
        "expired-callback"?: () => void;
        "error-callback"?: () => void;
        theme?: "light" | "dark" | "auto";
      }) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

export const ContactPage: React.FC = () => {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const initialCourse = (params.get('course') as CourseId) || 'ms-office';
  const initialModule = (params.get('module') as MsOfficeSubmodule) || 'Excel';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [courseInterest, setCourseInterest] = useState<CourseId>(initialCourse);
  const [msOfficeModule, setMsOfficeModule] = useState<MsOfficeSubmodule>(initialModule);
  const [preferredBatch, setPreferredBatch] = useState<BatchId>('BATCH_1');
  const [message, setMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || '';
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState('');

  useEffect(() => {
    if (!siteKey || !turnstileRef.current) return;
    let disposed = false;
    const renderWidget = () => {
      if (disposed || !window.turnstile || !turnstileRef.current || turnstileWidgetIdRef.current) return;
      turnstileWidgetIdRef.current = window.turnstile.render(turnstileRef.current, {
        sitekey: siteKey,
        theme: 'auto',
        callback: (token) => setTurnstileToken(token),
        'expired-callback': () => setTurnstileToken(''),
        'error-callback': () => {
          setTurnstileToken('');
          setError('Cloudflare human verification could not load. Please refresh and try again.');
        },
      });
    };
    let script = document.getElementById('cloudflare-turnstile-script') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'cloudflare-turnstile-script';
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.addEventListener('load', renderWidget);
      document.head.appendChild(script);
    } else {
      script.addEventListener('load', renderWidget);
      renderWidget();
    }
    return () => {
      disposed = true;
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
      script?.removeEventListener('load', renderWidget);
    };
  }, [siteKey]);

  const resetTurnstile = () => {
    setTurnstileToken('');
    if (turnstileWidgetIdRef.current && window.turnstile) window.turnstile.reset(turnstileWidgetIdRef.current);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmittedId('');
    const digits = phone.replace(/[^0-9]/g, '');
    if (digits.length < 10 || digits.length > 15) {
      setError('Enter a valid Pakistani mobile or WhatsApp number (e.g. 0309-3534289).');
      return;
    }
    if (!turnstileToken) {
      setError('Please complete the Cloudflare Turnstile human verification check.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          courseInterest,
          ...(courseInterest === 'ms-office' ? { msOfficeModule } : {}),
          preferredBatch,
          message,
          turnstileToken,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; inquiryId?: string; error?: string };
      if (!res.ok) throw new Error(json.error || 'Could not submit inquiry.');
      setSubmittedId(json.inquiryId || 'INQ-SAVED');
      setFullName('');
      setPhone('');
      setMessage('');
      resetTurnstile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission error.');
      resetTurnstile();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-gutter-xl lg:py-section">
      <div className="max-w-[1200px] mx-auto px-gutter-md lg:px-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left: Admissions Inquiry Form */}
        <section className="lg:col-span-7 bg-surface border border-border rounded-xl p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
              {t('Contact & Admissions Inquiry')}
            </h1>
            <p className="font-body text-body-md text-muted">
              {t(
                'Submit an inquiry for course details or batch availability. Submitting this form does not create a student login; student accounts are provisioned by academy admins.'
              )}
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-lg text-navy">{t('Full Name *')}</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t('Enter student full name')}
                className="w-full min-h-[44px] rounded-DEFAULT border border-border bg-surface px-gutter-md text-body-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-lg text-navy">{t('Phone / WhatsApp Number *')}</span>
              <input
                type="tel"
                required
                inputMode="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 0000000"
                className="w-full min-h-[44px] rounded-DEFAULT border border-border bg-surface px-gutter-md text-body-md"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-lg text-navy">{t('Course of Interest *')}</span>
                <select
                  required
                  value={courseInterest}
                  onChange={(e) => setCourseInterest(e.target.value as CourseId)}
                  className="w-full min-h-[44px] rounded-DEFAULT border border-border bg-surface px-gutter-md text-body-md"
                >
                  {COURSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {t(`${c.number}. ${c.title}`)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-lg text-navy">{t('Preferred Batch / Time')}</span>
                <select
                  value={preferredBatch}
                  onChange={(e) => setPreferredBatch(e.target.value as BatchId)}
                  className="w-full min-h-[44px] rounded-DEFAULT border border-border bg-surface px-gutter-md text-body-md"
                >
                  {BATCHES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {t(b.label)} ({b.timeRangeLabel})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {courseInterest === 'ms-office' && (
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-lg text-navy">{t('MS Office Module *')}</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['Excel', 'Word', 'PowerPoint'] as MsOfficeSubmodule[]).map((mod) => (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => setMsOfficeModule(mod)}
                      className={`min-h-[40px] rounded-DEFAULT border text-label-sm ${
                        msOfficeModule === mod
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-subtle border-border text-navy'
                      }`}
                    >
                      {t(mod)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-lg text-navy">{t('Message')}</span>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t('Share any questions about timings or prior computer experience...')}
                className="w-full rounded-DEFAULT border border-border bg-surface p-gutter-md text-body-md"
              />
            </label>

            {/* Real Cloudflare Turnstile widget for Desktop & Mobile */}
            <div className="bg-surface-subtle border border-border rounded-DEFAULT p-gutter-md flex flex-col gap-2">
              <div ref={turnstileRef} className="min-h-[65px]" />
              {!siteKey && (
                <p className="text-body-sm text-danger">
                  {t('Human verification is not configured yet. Admissions submissions are temporarily disabled.')}
                </p>
              )}
            </div>

            {error && (
              <div className="bg-danger-soft text-on-danger-soft border border-danger/30 rounded-DEFAULT p-3 text-body-md">
                {t(error)}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !siteKey || !turnstileToken}
              className="w-full min-h-[44px] bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg hover:bg-navy transition-colors disabled:opacity-60"
            >
              {submitting ? t('Submitting...') : t('Submit Admissions Inquiry')}
            </button>

            {submittedId && (
              <div className="bg-success-soft text-on-success-soft border border-success rounded-DEFAULT p-gutter-md font-body text-body-md">
                {t(
                  'Inquiry received. An academy administrator will contact you on WhatsApp. Note: This inquiry does not create a student login.'
                )}{' '}
                <span className="font-mono text-label-sm" dir="ltr">
                  ({submittedId})
                </span>
              </div>
            )}
          </form>
        </section>

        {/* Right: Verified Academy Contact Details */}
        <aside className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <div className="bg-navy text-on-navy rounded-xl p-gutter-xl flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm">{t(ACADEMY_FACTS.name)}</h2>
            <div className="flex flex-col gap-gutter-xs">
              <p className="font-body text-label-sm text-warm-gold">{t('Phone / WhatsApp')}</p>
              <a href={`tel:${ACADEMY_FACTS.phoneDisplay.replace(/\s+/g, '')}`} className="font-mono text-headline-sm text-on-navy tabular-nums" dir="ltr">
                {ACADEMY_FACTS.phoneDisplay}
              </a>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <p className="font-body text-label-sm text-warm-gold">{t('Campus Address')}</p>
              <p className="font-body text-body-md text-on-navy/85">
                {t('Main Street, Mehrabad, near National Grammar School, Shimla Point, Plus Code')}{' '}
                <span className="font-mono" dir="ltr">
                  {ACADEMY_FACTS.plusCode}
                </span>
                {t(', Sadiqabad, Punjab, Pakistan.')}
              </p>
            </div>
            <div className="pt-gutter-sm border-t border-on-navy/15 flex flex-col gap-gutter-xs">
              <p className="font-body text-label-sm text-warm-gold">{t('Configured Socials')}</p>
              <p className="font-body text-body-md text-on-navy/85">
                TikTok: {ACADEMY_FACTS.socialHandles.tiktokAcademy}
              </p>
              <p className="font-body text-body-md text-on-navy/85">
                Facebook: {ACADEMY_FACTS.socialHandles.facebookName}
              </p>
              <a
                href={ACADEMY_FACTS.instagramReelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-body text-label-lg text-warm-gold hover:underline"
              >
                {t('Instagram Reel →')}
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
