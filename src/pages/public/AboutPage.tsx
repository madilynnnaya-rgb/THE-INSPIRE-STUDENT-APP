import React from 'react';
import { Link } from 'react-router-dom';
import { ACADEMY_FACTS, BATCHES } from '../../domain/academy';
import { useLanguage } from '../../contexts/LanguageContext';

export const AboutPage: React.FC = () => {
  const { t } = useLanguage();
  const [copiedAddr, setCopiedAddr] = React.useState(false);

  const handleCopyAddress = () => {
    void navigator.clipboard?.writeText(ACADEMY_FACTS.address);
    setCopiedAddr(true);
    window.setTimeout(() => setCopiedAddr(false), 2000);
  };

  return (
    <div className="py-gutter-xl lg:py-section">
      <div className="max-w-[1200px] mx-auto px-gutter-md lg:px-gutter-lg flex flex-col gap-gutter-xl">
        {/* Header Banner */}
        <section className="bg-surface border border-border rounded-xl p-gutter-lg lg:p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <span className="bg-primary-soft text-on-primary-soft px-3 py-1 rounded-full text-label-sm w-fit">
              {t('About The Academy')}
            </span>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
              {t('The Inspire Business Academy Sadiqabad')}
            </h1>
            <p className="font-body text-body-md lg:text-body-lg text-muted">
              {t(
                'A structured classroom institute in Sadiqabad focused on practical computer literacy, office automation, freelancing skills, web and Android development, and bilingual English & Urdu typing.'
              )}
            </p>
            <div className="flex flex-wrap gap-gutter-sm pt-2">
              <div className="bg-surface-subtle border border-border rounded-lg px-4 py-3">
                <p className="text-label-sm text-muted">{t('CEO / Lead Instructor')}</p>
                <p className="font-headline text-label-lg text-navy">{ACADEMY_FACTS.ceo}</p>
              </div>
              <div className="bg-surface-subtle border border-border rounded-lg px-4 py-3">
                <p className="text-label-sm text-muted">{t('Phone / WhatsApp')}</p>
                <p className="font-mono text-label-lg text-navy" dir="ltr">
                  {ACADEMY_FACTS.phoneDisplay}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-navy text-on-navy rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <span className="font-headline text-label-lg text-warm-gold">{t('Campus Location')}</span>
              <span className="material-symbols-outlined text-warm-gold" aria-hidden="true">
                location_on
              </span>
            </div>
            <p className="font-body text-body-md text-on-navy/90">
              {t('Main Street, Mehrabad, near National Grammar School, Shimla Point, Plus Code')}{' '}
              <span className="font-mono text-warm-gold" dir="ltr">
                {ACADEMY_FACTS.plusCode}
              </span>
              {t(', Sadiqabad, Punjab, Pakistan.')}
            </p>
            <button
              type="button"
              onClick={handleCopyAddress}
              className="w-fit inline-flex items-center gap-1.5 rounded-DEFAULT bg-on-navy/10 hover:bg-on-navy/20 text-warm-gold px-3 py-1.5 text-label-sm transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {copiedAddr ? 'check' : 'content_copy'}
              </span>
              <span>{copiedAddr ? t('Copied!') : t('Copy Campus Address')}</span>
            </button>
            <div className="border-t border-on-navy/15 pt-3 flex flex-col gap-1 text-body-md text-on-navy/80">
              <span>TikTok: {ACADEMY_FACTS.socialHandles.tiktokAcademy}</span>
              <span>CEO TikTok: {ACADEMY_FACTS.socialHandles.tiktokCeo}</span>
              <span>Facebook: {ACADEMY_FACTS.socialHandles.facebookName}</span>
              <span>YouTube: {ACADEMY_FACTS.socialHandles.youtubeChannel}</span>
            </div>
          </div>
        </section>

        {/* 4 Batch Schedule Table */}
        <section className="bg-surface border border-border rounded-xl p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-headline-md text-navy">{t('Daily Batch Timings (PKT)')}</h2>
            <span className="bg-surface-subtle border border-border text-navy px-3 py-1 rounded-full text-label-sm">
              {t('Monday – Friday · Sat & Sun Off')}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            {BATCHES.map((b) => (
              <div key={b.id} className="bg-background border border-border rounded-lg p-gutter-md flex flex-col gap-2">
                <span className="font-mono text-label-sm text-primary" dir="ltr">
                  {b.timeRangeLabel} PKT
                </span>
                <h3 className="font-headline text-label-lg text-navy">{t(b.label)}</h3>
                <p className="font-body text-body-md text-muted">
                  {b.block2Type === 'MAGHRIB'
                    ? t('Includes 25-minute Maghrib prayer break before Daily Lecture Test.')
                    : t('Includes 25-minute guided revision block before Daily Lecture Test.')}
                </p>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap gap-gutter-md">
          <Link
            to="/courses"
            className="bg-primary text-on-primary px-gutter-lg py-3 rounded-DEFAULT font-body text-label-lg hover:bg-navy"
          >
            {t('Explore 10 Course Tracks')}
          </Link>
          <Link
            to="/contact"
            className="bg-surface border border-border text-navy px-gutter-lg py-3 rounded-DEFAULT font-body text-label-lg hover:bg-surface-subtle"
          >
            {t('Submit Inquiry')}
          </Link>
        </div>
      </div>
    </div>
  );
};
