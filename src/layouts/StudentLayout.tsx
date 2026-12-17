import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getBatchConfig, getPktDateParts } from '../domain/academy';
import { OfflineIndicator } from '../components/PWAInstall';

const STUDENT_NAV = [
  { to: '/student', icon: 'dashboard', label: 'Dashboard' },
  { to: '/student/class', icon: 'today', label: 'Daily Class' },
  { to: '/student/typing-practice', icon: 'keyboard', label: 'Typing Practice' },
  { to: '/student/daily-test', icon: 'quiz', label: 'Daily Tests' },
  { to: '/student/typing-course', icon: 'workspace_premium', label: 'Typing Course' },
  { to: '/student/learning', icon: 'menu_book', label: 'Learning Hub' },
  { to: '/student/diary', icon: 'edit_note', label: 'Daily Diary' },
  { to: '/student/performance', icon: 'leaderboard', label: 'Performance' },
  { to: '/student/portfolio', icon: 'folder_special', label: 'Portfolio & Achievements' },
  { to: '/student/fees', icon: 'payments', label: 'Fees' },
  { to: '/student/attendance', icon: 'event_available', label: 'Attendance' },
];

export const StudentLayout: React.FC<{
  title?: string;
  children: React.ReactNode;
}> = ({ title, children }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { t, toggleLanguage } = useLanguage();
  const [moreOpen, setMoreOpen] = useState(false);

  const batch = getBatchConfig(user?.batchScope ?? 'BATCH_1');
  const pkt = getPktDateParts();
  const initials = (user?.fullName || 'ST')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/student/login');
  };

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col lg:flex-row pb-20 lg:pb-0">
      {/* Shared Student Portal Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-navy text-on-navy min-h-screen flex-col justify-between p-gutter-md">
        <div className="flex flex-col gap-gutter-lg">
          <Link to="/student" className="flex items-center gap-gutter-sm px-2 py-1">
            <div className="w-9 h-9 rounded-DEFAULT bg-warm-gold text-on-warm-gold flex items-center justify-center font-headline text-label-sm">
              IBA
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-label-lg leading-tight">{t('Student Portal')}</span>
              <span className="font-body text-label-sm text-on-navy/70">{t('Sadiqabad')}</span>
            </div>
          </Link>

          <nav aria-label="Student navigation" className="flex flex-col gap-1">
            {STUDENT_NAV.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-gutter-sm px-3 py-2.5 rounded-DEFAULT transition-colors ${
                    active
                      ? 'bg-primary text-on-primary font-body text-label-lg'
                      : 'text-on-navy/80 hover:bg-on-navy/10 font-body text-body-md'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{t(item.label)}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-2">
          <div className="bg-on-navy/10 rounded-lg p-3 flex flex-col gap-1">
            <p className="font-headline text-label-sm text-warm-gold">{t(batch.label)}</p>
            <p className="font-mono text-label-sm text-on-navy/80 tabular-nums" dir="ltr">
              {batch.timeRangeLabel} PKT
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full px-3 py-2 rounded-DEFAULT border border-on-navy/20 text-on-navy/85 hover:bg-on-navy/10 font-body text-label-sm flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              logout
            </span>
            <span>{t('Sign Out')}</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Top Utility Bar */}
        <header className="hidden lg:flex bg-surface border-b border-border h-16 px-gutter-lg items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-sm text-navy">
              {title ? t(title) : `Assalamu Alaikum, ${user?.fullName ?? 'Student'}`}
            </h1>
            {user?.fullName.includes('(Sample)') && (
              <span className="bg-warm-gold-soft text-on-warm-gold-soft px-2.5 py-0.5 rounded-full font-body text-label-sm">
                {t('Sample Data')}
              </span>
            )}
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-label-sm text-muted tabular-nums" dir="ltr">
              {pkt.formattedDate} · {pkt.formattedTime}
            </span>
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-surface-subtle text-navy font-body text-label-sm"
            >
              EN / اردو
            </button>
            <Link
              to="/student/class"
              aria-label="Daily Class Workspace"
              className="w-9 h-9 rounded-full border border-border flex items-center justify-center text-navy hover:bg-surface-subtle"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                notifications
              </span>
            </Link>
            <div className="w-9 h-9 rounded-full bg-navy text-on-navy flex items-center justify-center font-headline text-label-sm">
              {initials}
            </div>
          </div>
        </header>

        {/* Mobile Header */}
        <header className="lg:hidden bg-surface border-b border-border px-gutter-md h-16 flex items-center justify-between sticky top-0 z-30">
          <div>
            <p className="font-headline text-label-lg text-navy truncate max-w-[200px]">
              {user?.fullName ?? 'Student'}
            </p>
            <p className="font-mono text-label-sm text-muted" dir="ltr">
              {batch.code} · {batch.timeRangeLabel}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="px-2.5 py-1.5 rounded-full border border-border bg-surface-subtle text-navy font-body text-label-sm"
            >
              EN / اردو
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              aria-label="Sign Out"
              className="w-9 h-9 rounded-DEFAULT border border-border flex items-center justify-center text-navy"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                logout
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md lg:gap-gutter-lg max-w-[1140px]">
          {children}
        </main>
      </div>

      {/* Mobile More Drawer */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-navy/95 text-on-navy p-gutter-lg flex flex-col justify-between overflow-y-auto">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <span className="font-headline text-headline-sm text-warm-gold">{t('Student Portal')}</span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close navigation"
                className="w-10 h-10 rounded-full bg-on-navy/10 flex items-center justify-center"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <nav className="flex flex-col gap-1">
              {STUDENT_NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMoreOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-DEFAULT ${
                    pathname === item.to ? 'bg-primary text-on-primary' : 'text-on-navy/85'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{t(item.label)}</span>
                </Link>
              ))}
            </nav>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-4 w-full min-h-[44px] rounded-DEFAULT bg-danger text-on-danger font-body text-label-lg"
          >
            {t('Sign Out')}
          </button>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Student mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 bg-surface border-t border-border h-16 grid grid-cols-5 items-center text-center z-30"
      >
        <Link to="/student" className={`flex flex-col items-center ${pathname === '/student' ? 'text-primary' : 'text-muted'}`}>
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">dashboard</span>
          <span className="text-label-sm">{t('Home')}</span>
        </Link>
        <Link to="/student/class" className={`flex flex-col items-center ${pathname === '/student/class' ? 'text-primary' : 'text-muted'}`}>
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">today</span>
          <span className="text-label-sm">{t('Class')}</span>
        </Link>
        <Link to="/student/typing-practice" className={`flex flex-col items-center ${pathname === '/student/typing-practice' ? 'text-primary' : 'text-muted'}`}>
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">keyboard</span>
          <span className="text-label-sm">{t('Typing')}</span>
        </Link>
        <Link to="/student/daily-test" className={`flex flex-col items-center ${pathname === '/student/daily-test' ? 'text-primary' : 'text-muted'}`}>
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">quiz</span>
          <span className="text-label-sm">{t('Tests')}</span>
        </Link>
        <button type="button" onClick={() => setMoreOpen(true)} className="flex flex-col items-center text-muted">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">menu</span>
          <span className="text-label-sm">{t('More')}</span>
        </button>
      </nav>
      <OfflineIndicator />
    </div>
  );
};
