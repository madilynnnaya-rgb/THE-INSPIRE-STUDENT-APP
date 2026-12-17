import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ACADEMY_FACTS } from '../domain/academy';
import { useLanguage } from '../contexts/LanguageContext';
import { OfflineIndicator, PWAInstallButton } from '../components/PWAInstall';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const { t, toggleLanguage } = useLanguage();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = [
    { to: '/', label: t('Home') },
    { to: '/about', label: t('About') },
    { to: '/courses', label: t('Courses') },
    { to: '/resources', label: t('Blog & Resources') },
    { to: '/contact', label: t('Contact') },
  ];

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col flex-1">
      {/* Shared Public Header (Responsive Desktop + Mobile Stitch match) */}
      <header className="bg-surface border-b border-border sticky top-0 z-30">
        {/* Desktop Header */}
        <div className="hidden lg:flex max-w-[1200px] mx-auto px-gutter-lg min-h-[72px] py-2 flex-wrap items-center justify-between gap-gutter-md">
          <Link to="/" className="flex items-center gap-gutter-sm shrink-0">
            <div className="w-10 h-10 rounded-DEFAULT bg-navy text-on-navy flex items-center justify-center border border-border">
              <span className="font-headline text-label-lg text-warm-gold">IBA</span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-label-lg text-navy leading-tight">
                {t('The Inspire Business Academy')}
              </span>
              <span className="font-body text-label-sm text-muted">{t('Sadiqabad')}</span>
            </div>
          </Link>

          <nav aria-label="Public navigation" className="flex items-center gap-gutter-lg">
            {navItems.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`font-body text-label-lg transition-colors ${
                    active ? 'text-primary' : 'text-on-surface hover:text-primary'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            <button
              id="lang-toggle"
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full border border-border bg-surface-subtle text-navy hover:bg-primary-soft transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                translate
              </span>
              <span className="font-body text-label-sm">EN / اردو</span>
            </button>
            <PWAInstallButton />
            <Link
              to="/student/login"
              className="inline-flex items-center justify-center gap-gutter-xs bg-surface text-navy border border-border px-gutter-md py-2 rounded-DEFAULT hover:bg-surface-subtle transition-colors"
            >
              <span className="font-body text-label-lg">{t('Student Login')}</span>
            </Link>
            <Link
              to="/courses"
              className="inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary px-gutter-md py-2 rounded-DEFAULT hover:bg-navy transition-colors"
            >
              <span className="font-body text-label-lg">{t('Explore Courses')}</span>
            </Link>
          </div>
        </div>

        {/* Mobile Compact Header */}
        <div className="lg:hidden px-gutter-md h-16 flex items-center justify-between gap-gutter-sm">
          <Link to="/" className="flex items-center gap-gutter-sm min-w-0">
            <div className="w-9 h-9 rounded-DEFAULT bg-navy text-on-navy flex items-center justify-center shrink-0">
              <span className="font-headline text-label-sm text-warm-gold">IBA</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-label-lg text-navy leading-tight truncate">
                {t('Inspire Academy')}
              </span>
              <span className="font-body text-label-sm text-muted">{t('Sadiqabad')}</span>
            </div>
          </Link>
          <div className="flex items-center gap-gutter-xs shrink-0">
            <button
              type="button"
              onClick={toggleLanguage}
              className="px-2.5 py-1.5 rounded-full border border-border bg-surface-subtle text-navy font-body text-label-sm"
            >
              EN / اردو
            </button>
            <Link
              to="/student/login"
              className="px-2.5 py-1.5 rounded-DEFAULT bg-primary-soft text-on-primary-soft font-body text-label-sm"
            >
              {t('Login')}
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              aria-label="Menu"
              aria-expanded={drawerOpen}
              className="w-10 h-10 rounded-DEFAULT border border-border flex items-center justify-center text-navy"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {drawerOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {drawerOpen && (
          <nav
            aria-label="Mobile public menu"
            className="lg:hidden bg-surface border-t border-border px-gutter-md py-gutter-md flex flex-col gap-gutter-xs"
          >
            <Link to="/" onClick={() => setDrawerOpen(false)} className="py-2 font-body text-label-lg text-navy">
              {t('Home')}
            </Link>
            <Link to="/about" onClick={() => setDrawerOpen(false)} className="py-2 font-body text-label-lg text-on-surface">
              {t('About & Location')}
            </Link>
            <Link to="/courses" onClick={() => setDrawerOpen(false)} className="py-2 font-body text-label-lg text-on-surface">
              {t('Courses (10 Tracks)')}
            </Link>
            <Link to="/resources" onClick={() => setDrawerOpen(false)} className="py-2 font-body text-label-lg text-on-surface">
              {t('Blog & Resources')}
            </Link>
            <Link to="/contact" onClick={() => setDrawerOpen(false)} className="py-2 font-body text-label-lg text-on-surface">
              {t('Contact & Inquiry')}
            </Link>
            <Link to="/typing-practice" onClick={() => setDrawerOpen(false)} className="py-2 font-body text-label-lg text-on-surface">
              {t('Public Typing Practice')}
            </Link>
            <Link to="/verify" onClick={() => setDrawerOpen(false)} className="py-2 font-body text-label-lg text-on-surface">
              {t('Verify Certificate')}
            </Link>
            <Link to="/app-install" onClick={() => setDrawerOpen(false)} className="py-2 font-body text-label-lg text-on-surface">
              {t('App Install & Offline')}
            </Link>
            <Link to="/admin/login" onClick={() => setDrawerOpen(false)} className="py-2 font-body text-label-sm text-muted border-t border-border mt-1 pt-3">
              {t('Admin Portal')}
            </Link>
          </nav>
        )}
      </header>

      <main className="flex-1 flex flex-col">{children}</main>

      {/* Shared Public Footer */}
      <footer className="bg-surface border-t border-border py-gutter-xl">
        <div className="max-w-[1200px] mx-auto px-gutter-md lg:px-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-headline text-label-lg text-navy">{t(ACADEMY_FACTS.name)}</p>
            <p className="font-body text-body-md text-muted">
              {t('CEO / Lead Instructor: Mr. Adeel Bhatti · WhatsApp:')}{' '}
              <span className="font-mono" dir="ltr">
                {ACADEMY_FACTS.phoneDisplay}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-md lg:gap-gutter-lg font-body text-label-sm text-muted">
            <a
              href={ACADEMY_FACTS.instagramReelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary"
            >
              {t('Instagram Reel')}
            </a>
            <span>TikTok: {ACADEMY_FACTS.socialHandles.tiktokAcademy}</span>
            <span>{t(`YouTube: ${ACADEMY_FACTS.socialHandles.youtubeChannel}`)}</span>
            <Link to="/typing-practice" className="hover:text-primary">
              {t('Public Typing Practice')}
            </Link>
            <Link to="/verify" className="hover:text-primary">
              {t('Verify Certificate')}
            </Link>
            <Link to="/app-install" className="hover:text-primary">
              {t('App Install & Offline')}
            </Link>
            <Link to="/admin/login" className="hover:text-primary text-navy font-semibold">
              {t('Admin Portal')}
            </Link>
          </div>
        </div>
      </footer>
      <OfflineIndicator />
    </div>
  );
};
