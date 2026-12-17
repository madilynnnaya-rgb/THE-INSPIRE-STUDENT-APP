import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getBatchConfig, getPktDateParts } from '../domain/academy';
import { OfflineIndicator } from '../components/PWAInstall';

const ADMIN_NAV = [
  { to: '/admin', icon: 'dashboard', label: 'Dashboard' },
  { to: '/admin/ai', icon: 'smart_toy', label: 'AI Assistant' },
  { to: '/admin/students', icon: 'group', label: 'Students' },
  { to: '/admin/attendance', icon: 'event_available', label: 'Attendance & Batches' },
  { to: '/admin/courses', icon: 'menu_book', label: 'Courses & Syllabus' },
  { to: '/admin/assessments', icon: 'quiz', label: 'Assessments' },
  { to: '/admin/fees', icon: 'payments', label: 'Fees & Payments' },
  { to: '/admin/reports', icon: 'summarize', label: 'Reports & WhatsApp' },
  { to: '/admin/content', icon: 'verified', label: 'Content & Certificates' },
];

export const AdminLayout: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { t, toggleLanguage } = useLanguage();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isSuper = user?.role === 'super_admin';
  const batchLabel = user?.batchScope ? getBatchConfig(user.batchScope).label : 'All 4 Batches (Academy-Wide)';
  const roleTitle = isSuper ? 'Super Admin' : 'Batch Admin';
  const roleBadgeText = isSuper
    ? 'Super Admin · All Batches'
    : `Batch Admin · ${user?.batchScope ? getBatchConfig(user.batchScope).code : 'Scoped'} Only`;
  const pkt = getPktDateParts();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col lg:flex-row pb-20 lg:pb-0">
      {/* Shared Admin Panel Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-navy text-on-navy min-h-screen flex-col justify-between p-gutter-md">
        <div className="flex flex-col gap-gutter-lg">
          <Link to="/admin" className="flex items-center gap-gutter-sm px-2 py-1">
            <div className="w-9 h-9 rounded-DEFAULT bg-warm-gold text-on-warm-gold flex items-center justify-center font-headline text-label-sm">
              IBA
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-label-lg leading-tight">{t('Admin Panel')}</span>
              <span className="font-body text-label-sm text-on-navy/80">{t('Sadiqabad')}</span>
            </div>
          </Link>

          <nav aria-label="Admin navigation" className="flex flex-col gap-1">
            {ADMIN_NAV.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-gutter-sm px-3 py-2.5 rounded-DEFAULT transition-colors ${
                    active
                      ? 'bg-primary text-on-primary font-body text-label-lg'
                      : 'text-on-navy/85 hover:bg-on-navy/10 font-body text-body-md'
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
            <p className="font-headline text-label-sm text-warm-gold">{t(roleTitle)}</p>
            <p className="font-body text-label-sm text-on-navy/85">{t(batchLabel)}</p>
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
        <header className="hidden lg:flex bg-surface border-b border-border px-gutter-lg py-3 flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-sm text-navy">{t(title)}</h1>
            <span className="bg-primary-soft text-on-primary-soft px-2.5 py-0.5 rounded-full font-body text-label-sm">
              {t(roleBadgeText)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="font-mono text-label-sm text-muted tabular-nums" dir="ltr">
              {pkt.formattedDate} · {pkt.formattedTime}
            </span>
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1 px-3 min-h-10 rounded-full border border-border bg-surface-subtle text-navy font-body text-label-sm"
            >
              EN / اردو
            </button>
            <div className="w-9 h-9 rounded-full bg-navy text-on-navy flex items-center justify-center font-headline text-label-sm">
              {isSuper ? 'SA' : 'BA'}
            </div>
          </div>
        </header>

        {/* Mobile Admin Header */}
        <header className="lg:hidden bg-navy text-on-navy px-gutter-md py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              className="w-10 h-10 rounded-DEFAULT bg-on-navy/10 flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                menu
              </span>
            </button>
            <div>
              <h1 className="font-headline text-label-lg leading-tight">{t(title)}</h1>
              <p className="font-body text-label-sm text-warm-gold">{t(roleBadgeText)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleLanguage}
            className="px-3 min-h-10 rounded-full bg-on-navy/10 text-on-navy text-label-sm"
          >
            EN / اردو
          </button>
        </header>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-navy/95 text-on-navy p-gutter-lg flex flex-col justify-between overflow-y-auto">
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <span className="font-headline text-headline-sm text-warm-gold">{t('Admin Navigation')}</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close admin menu"
                  className="w-10 h-10 rounded-full bg-on-navy/10 flex items-center justify-center"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
              <nav className="flex flex-col gap-1 text-body-lg">
                {ADMIN_NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={`px-3 py-2.5 rounded-DEFAULT ${
                      pathname === item.to ? 'bg-primary text-on-primary' : 'text-on-navy/85'
                    }`}
                  >
                    {t(item.label)}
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

        <main className="flex-1 p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md lg:gap-gutter-lg max-w-[1160px]">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Admin Bar */}
      <nav
        aria-label="Mobile admin quick nav"
        className="lg:hidden fixed bottom-0 inset-x-0 bg-surface border-t border-border h-16 px-2 grid grid-cols-4 items-center z-30"
      >
        <Link to="/admin" className={`flex flex-col items-center text-label-sm ${pathname === '/admin' ? 'text-primary' : 'text-muted'}`}>
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">dashboard</span>
          <span>{t('Home')}</span>
        </Link>
        <Link to="/admin/ai" className={`flex flex-col items-center text-label-sm ${pathname === '/admin/ai' ? 'text-primary' : 'text-muted'}`}>
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">smart_toy</span>
          <span>{t('AI')}</span>
        </Link>
        <Link to="/admin/students" className={`flex flex-col items-center text-label-sm ${pathname === '/admin/students' ? 'text-primary' : 'text-muted'}`}>
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">group</span>
          <span>{t('Students')}</span>
        </Link>
        <Link to="/admin/attendance" className={`flex flex-col items-center text-label-sm ${pathname === '/admin/attendance' ? 'text-primary' : 'text-muted'}`}>
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">event_available</span>
          <span>{t('Attend')}</span>
        </Link>
      </nav>
      <OfflineIndicator />
    </div>
  );
};
