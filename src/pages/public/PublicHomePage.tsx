import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ACADEMY_FACTS, BATCHES, COURSES, type CourseTrack } from '../../domain/academy';
import { useLanguage } from '../../contexts/LanguageContext';

interface PublicHomePayload {
  courses: CourseTrack[];
  siteSettings?: {
    heroTagline: string;
    heroHeading: string;
    heroSubheading: string;
    announcementBanner: string;
  };
  spotlights: {
    week: { studentName: string; batchId: string; badge: string; score: number; periodLabel?: string; isSample: boolean } | null;
    month: { studentName: string; batchId: string; badge: string; score: number; periodLabel?: string; isSample: boolean } | null;
  };
  publishedTestimonials: Array<{
    id: string;
    studentName: string;
    batchId: string;
    courseTitle: string;
    quote: string;
  }>;
  publishedShowcase: Array<{
    id: string;
    title: string;
    courseId: string;
    studentName: string;
    batchId: string;
    itemType: string;
    externalUrl?: string;
    fileName?: string;
  }>;
}

export const PublicHomePage: React.FC = () => {
  const { t, isUrdu } = useLanguage();
  const [data, setData] = useState<PublicHomePayload | null>(null);

  useEffect(() => {
    fetch('/api/public/home')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: PublicHomePayload | null) => {
        if (d) setData(d);
      })
      .catch(() => {});
  }, []);

  const testimonials = data?.publishedTestimonials ?? [];
  const showcase = data?.publishedShowcase ?? [];
  const weekSpotlight = data?.spotlights.week;
  const monthSpotlight = data?.spotlights.month;
  const settings = data?.siteSettings;

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="bg-surface border-b border-border py-gutter-xl lg:py-section">
        <div className="max-w-[1200px] mx-auto px-gutter-md lg:px-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-center">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md lg:gap-gutter-lg">
            <div className="inline-flex items-center gap-gutter-xs bg-primary-soft text-on-primary-soft px-3 py-1 rounded-full w-fit">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                location_on
              </span>
              <span className="font-body text-label-sm">
                {t(settings?.heroTagline || 'Sadiqabad, Punjab, Pakistan')}
              </span>
            </div>
            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-navy text-balance">
              {t(settings?.heroHeading || 'Practical Digital-Skills Training for Sadiqabad Students')}
            </h1>
            <p className="font-body text-body-md lg:text-body-lg text-muted max-w-prose text-pretty">
              {t(
                settings?.heroSubheading ||
                  'Structured classroom training in freelancing, digital marketing, office automation, web and app development, and bilingual English & Urdu typing—guided daily by Mr. Adeel Bhatti.'
              )}
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-gutter-sm lg:gap-gutter-md">
              <Link
                to="/courses"
                className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-lg py-3 rounded-DEFAULT hover:bg-navy transition-colors"
              >
                <span className="font-body text-label-lg">{t('Explore Courses')}</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {isUrdu ? 'arrow_back' : 'arrow_forward'}
                </span>
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-gutter-sm bg-surface text-navy border border-border px-gutter-lg py-3 rounded-DEFAULT hover:bg-surface-subtle transition-colors"
              >
                <span className="font-body text-label-lg">{t('Contact Academy')}</span>
              </Link>
            </div>
          </div>

          {/* 4 Fixed Batches Navy Panel */}
          <div className="lg:col-span-5">
            <div className="bg-navy text-on-navy rounded-xl p-gutter-lg lg:p-gutter-xl border border-border flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-gutter-xs bg-warm-gold text-on-warm-gold px-3 py-1 rounded-full">
                  <span className="font-body text-label-sm">{t('4 Fixed Batches')}</span>
                </span>
                <span className="material-symbols-outlined text-warm-gold text-[28px]" aria-hidden="true">
                  schedule
                </span>
              </div>
              <div className="flex flex-col gap-gutter-sm">
                {BATCHES.map((batch, idx) => (
                  <div
                    key={batch.id}
                    className={`flex items-center justify-between py-2 ${
                      idx < BATCHES.length - 1 ? 'border-b border-on-navy/15' : ''
                    }`}
                  >
                    <span className="font-body text-body-md">{t(batch.label)}</span>
                    <span className="font-mono text-mono-md tabular-nums text-warm-gold" dir="ltr">
                      {batch.timeRangeLabel}
                    </span>
                  </div>
                ))}
              </div>
              <p className="font-body text-label-sm text-on-navy/80">
                {t('Pakistan Time (PKT) · Saturday & Sunday Off')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust / Details Strip */}
      <section className="bg-surface-subtle border-b border-border py-gutter-lg">
        <div className="max-w-[1200px] mx-auto px-gutter-md lg:px-gutter-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-primary text-[24px]" aria-hidden="true">
              pin_drop
            </span>
            <div>
              <p className="font-body text-label-lg text-navy">{t('Sadiqabad Campus')}</p>
              <p className="font-body text-body-md text-muted">{t('Mehrabad, Shimla Point')}</p>
            </div>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-primary text-[24px]" aria-hidden="true">
              laptop_mac
            </span>
            <div>
              <p className="font-body text-label-lg text-navy">{t('10 Course Tracks')}</p>
              <p className="font-body text-body-md text-muted">{t('Practical digital skills')}</p>
            </div>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-primary text-[24px]" aria-hidden="true">
              translate
            </span>
            <div>
              <p className="font-body text-label-lg text-navy">{t('Bilingual Learning')}</p>
              <p className="font-body text-body-md text-muted">{t('English & اردو Nastaliq')}</p>
            </div>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-primary text-[24px]" aria-hidden="true">
              trending_up
            </span>
            <div>
              <p className="font-body text-label-lg text-navy">{t('Daily Assessment')}</p>
              <p className="font-body text-body-md text-muted">{t('Typing, test & diary flow')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 10 Course Tracks Preview */}
      <section id="courses" className="py-gutter-xl lg:py-section">
        <div className="max-w-[1200px] mx-auto px-gutter-md lg:px-gutter-lg flex flex-col gap-gutter-lg lg:gap-gutter-xl">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
                {t('10 Main Course Tracks')}
              </h2>
              <p className="font-body text-body-md lg:text-body-lg text-muted">
                {t('Category A — Academy curriculum including MS Office submodules.')}
              </p>
            </div>
            <Link
              to="/courses"
              className="font-body text-label-lg text-primary hover:text-navy inline-flex items-center gap-gutter-xs"
            >
              <span>{t('View All Courses')}</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {isUrdu ? 'arrow_back' : 'arrow_forward'}
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md items-stretch">
            {COURSES.map((course) => (
              <article
                key={course.id}
                className={`bg-surface border ${
                  course.id === 'ms-office' ? 'border-primary' : 'border-border'
                } rounded-lg p-gutter-md flex flex-col gap-gutter-sm h-full`}
              >
                <span className="material-symbols-outlined text-primary text-[24px]" aria-hidden="true">
                  {course.icon}
                </span>
                <h3 className="font-headline text-label-lg text-navy">
                  {t(`${course.number}. ${course.title}`)}
                </h3>
                {course.submodules ? (
                  <div className="flex flex-wrap gap-1">
                    {course.submodules.map((mod) => (
                      <span
                        key={mod}
                        className="bg-primary-soft text-on-primary-soft px-2 py-0.5 rounded-full text-label-sm"
                      >
                        {t(mod)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-md text-muted">{t(course.shortDesc)}</p>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How Learning Works (Daily Class Sequence) */}
      <section className="bg-surface border-y border-border py-gutter-xl lg:py-section">
        <div className="max-w-[1200px] mx-auto px-gutter-md lg:px-gutter-lg flex flex-col gap-gutter-lg lg:gap-gutter-xl">
          <div>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
              {t('How Learning Works')}
            </h2>
            <p className="font-body text-body-md lg:text-body-lg text-muted">
              {t('Structured 2-hour daily class sequence across all batches.')}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md">
            <div className="bg-background border border-border rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-md text-primary tabular-nums">20 min</span>
              <h3 className="font-headline text-label-lg text-navy">{t('1. Daily Typing Practice')}</h3>
              <p className="font-body text-body-md text-muted">
                {t('Alternating English & Urdu Category B sessions.')}
              </p>
            </div>
            <div className="bg-background border border-border rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-md text-primary tabular-nums">25 min</span>
              <h3 className="font-headline text-label-lg text-navy">{t('2. Revision / Maghrib')}</h3>
              <p className="font-body text-body-md text-muted">
                {t('Revision for Batches 1–3; Maghrib prayer for Batch 4.')}
              </p>
            </div>
            <div className="bg-background border border-border rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-md text-primary tabular-nums">25 min</span>
              <h3 className="font-headline text-label-lg text-navy">{t('3. Daily Lecture Test')}</h3>
              <p className="font-body text-body-md text-muted">
                {t("MCQs based on the previous instructional day's lecture.")}
              </p>
            </div>
            <div className="bg-background border border-border rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-md text-primary tabular-nums">35 min</span>
              <h3 className="font-headline text-label-lg text-navy">{t('4. Live Lecture')}</h3>
              <p className="font-body text-body-md text-muted">
                {t('Hands-on instruction and guided practice.')}
              </p>
            </div>
            <div className="bg-background border border-border rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-md text-primary tabular-nums">15 min</span>
              <h3 className="font-headline text-label-lg text-navy">{t('5. Daily Diary')}</h3>
              <p className="font-body text-body-md text-muted">
                {t('Diary image upload & daily learning summary.')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Student Spotlights & Public Tools */}
      <section className="py-gutter-xl lg:py-section">
        <div className="max-w-[1200px] mx-auto px-gutter-md lg:px-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl">
          {/* Spotlights */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-navy">{t('Student Spotlights')}</h2>
              <span className="bg-warm-gold-soft text-on-warm-gold-soft px-3 py-1 rounded-full font-body text-label-sm">
                {t('Sample / Demo Preview')}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <article className="bg-surface border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="bg-warm-gold text-on-warm-gold px-2.5 py-0.5 rounded-full font-body text-label-sm">
                    {t('Student of the Week')}
                  </span>
                  <span className="font-mono text-mono-md text-primary tabular-nums" dir="ltr">
                    {weekSpotlight ? `${weekSpotlight.score} / 100` : '94.2 / 100'}
                  </span>
                </div>
                <h3 className="font-headline text-headline-sm text-navy">
                  {t(weekSpotlight?.studentName ?? 'Ayesha Khan (Sample)')}
                </h3>
                <p className="font-body text-body-md text-muted">{t('Batch 1 — Girls · Gold Tier')}</p>
                <p className="font-body text-label-sm text-muted">
                  {t('Displayed only with explicit student consent & admin approval.')}
                </p>
              </article>
              <article className="bg-surface border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="bg-primary-soft text-on-primary-soft px-2.5 py-0.5 rounded-full font-body text-label-sm">
                    {t('Student of the Month')}
                  </span>
                  {monthSpotlight ? (
                    <span className="font-mono text-mono-md text-primary tabular-nums" dir="ltr">
                      {monthSpotlight.score} / 100
                    </span>
                  ) : (
                    <span className="material-symbols-outlined text-muted text-[20px]" aria-hidden="true">
                      hourglass_empty
                    </span>
                  )}
                </div>
                {monthSpotlight ? (
                  <>
                    <h3 className="font-headline text-headline-sm text-navy">{monthSpotlight.studentName}</h3>
                    <p className="font-body text-body-md text-muted">
                      {monthSpotlight.batchId} · {monthSpotlight.badge} Tier
                    </p>
                    <p className="font-body text-label-sm text-muted">{monthSpotlight.periodLabel}</p>
                  </>
                ) : (
                  <>
                    <h3 className="font-headline text-headline-sm text-navy">{t('Pending Approval')}</h3>
                    <p className="font-body text-body-md text-muted">
                      {t('No consented honoree published for this month yet.')}
                    </p>
                  </>
                )}
              </article>
            </div>

            {showcase.length > 0 && (
              <div className="bg-surface border border-border rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-headline text-label-sm text-primary">{t('Consent-Approved Portfolio Showcase')}</span>
                {showcase.slice(0, 2).map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-body-md border-t border-border pt-2">
                    <span className="text-navy font-semibold">{item.title}</span>
                    <span className="text-label-sm text-muted">{item.studentName}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Public Tools */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-navy">{t('Public Tools')}</h2>
            <Link
              to="/typing-practice"
              className="bg-surface border border-border rounded-lg p-gutter-lg hover:border-primary transition-colors flex items-center justify-between gap-gutter-md"
            >
              <div>
                <h3 className="font-headline text-headline-sm text-navy">{t('Public Typing Practice')}</h3>
                <p className="font-body text-body-md text-muted">
                  {t('Free English & Urdu practice without login.')}
                </p>
              </div>
              <span className="material-symbols-outlined text-primary text-[24px]" aria-hidden="true">
                keyboard
              </span>
            </Link>
            <Link
              to="/verify"
              className="bg-surface border border-border rounded-lg p-gutter-lg hover:border-primary transition-colors flex items-center justify-between gap-gutter-md"
            >
              <div>
                <h3 className="font-headline text-headline-sm text-navy">{t('Verify a Certificate')}</h3>
                <p className="font-body text-body-md text-muted">
                  {t('Check authenticity with a unique verification code.')}
                </p>
              </div>
              <span className="material-symbols-outlined text-primary text-[24px]" aria-hidden="true">
                verified
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Student Testimonials (Admin-Approved Only — Empty by Default) */}
      <section className="bg-surface border-t border-border py-gutter-xl lg:py-section">
        <div className="max-w-[1200px] mx-auto px-gutter-md lg:px-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-navy">
                {t('Student Testimonials & Success Stories')}
              </h2>
              <p className="font-body text-body-md text-muted">
                {t('Only genuine student testimonials entered and approved by academy administration appear here.')}
              </p>
            </div>
            <span className="bg-surface-subtle border border-border text-navy px-3 py-1 rounded-full font-body text-label-sm">
              {t('Admin-Approved Only')}
            </span>
          </div>

          {testimonials.length === 0 ? (
            <div className="bg-surface-subtle border border-border rounded-xl p-gutter-xl text-center flex flex-col items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-muted text-[28px]" aria-hidden="true">
                rate_review
              </span>
              <p className="font-headline text-label-lg text-navy">{t('No Approved Testimonials Published Yet')}</p>
              <p className="font-body text-body-md text-muted max-w-lg">
                {t(
                  'Verified student feedback will appear in this section once reviewed, approved, and published by an authorized academy administrator.'
                )}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              {testimonials.map((item) => (
                <article
                  key={item.id}
                  className="bg-surface-subtle border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm"
                >
                  <p className="font-body text-body-md text-navy">“{item.quote}”</p>
                  <div className="mt-auto pt-2 border-t border-border flex items-center justify-between text-label-sm text-muted">
                    <strong className="text-navy">{item.studentName}</strong>
                    <span>{item.courseTitle}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Contact Strip */}
      <section id="contact-strip" className="bg-navy text-on-navy py-gutter-xl">
        <div className="max-w-[1200px] mx-auto px-gutter-md lg:px-gutter-lg flex flex-wrap items-center justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md">{t('Ready to Visit or Ask About Admissions?')}</h2>
            <p className="font-body text-body-md text-on-navy/80">
              {t('Main Street, Mehrabad, near National Grammar School, Shimla Point, Plus Code')}{' '}
              <span className="font-mono" dir="ltr">
                {ACADEMY_FACTS.plusCode}
              </span>
              {t(', Sadiqabad, Punjab, Pakistan.')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-md shrink-0">
            <span className="font-mono text-body-lg text-warm-gold tabular-nums" dir="ltr">
              {ACADEMY_FACTS.phoneDisplay}
            </span>
            <Link
              to="/contact"
              className="bg-warm-gold text-on-warm-gold px-gutter-lg py-2.5 rounded-DEFAULT font-body text-label-lg hover:bg-surface transition-colors"
            >
              {t('Submit Inquiry')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
