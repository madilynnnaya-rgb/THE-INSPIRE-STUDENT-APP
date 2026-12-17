import React, { useEffect, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: !!deferredPrompt, isInstalled, isIOS, install };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { t } = useLanguage();

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-1.5 rounded-DEFAULT bg-warm-gold px-3 py-1.5 text-label-sm font-semibold text-on-warm-gold hover:bg-warm-gold-soft transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">download</span>
        <span>{t('Install App')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-DEFAULT border border-border bg-surface-subtle px-3 py-1.5 text-label-sm text-navy"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">ios_share</span>
          <span>{t('Install on iOS')}</span>
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
            <div className="w-full max-w-sm rounded-xl bg-surface border border-border p-gutter-lg flex flex-col gap-gutter-sm">
              <h3 className="font-headline text-headline-sm text-navy">Install on iPhone / iPad</h3>
              <p className="font-body text-body-md text-muted">
                1. Tap the Share icon in Safari. 2. Scroll down and tap Add to Home Screen.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-2 w-full min-h-10 rounded-DEFAULT bg-navy text-on-navy text-label-lg"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [swUpdateWaiting, setSwUpdateWaiting] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    let active = true;
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => {
        if (!reg || !active) return;
        if (reg.waiting) setSwUpdateWaiting(true);
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller && active) {
              setSwUpdateWaiting(true);
            }
          });
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-DEFAULT bg-warning-soft border border-warning/40 px-3 py-2 text-label-sm text-on-warning-soft shadow-sm"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">wifi_off</span>
          <span>{t('Offline Mode — Live actions disabled until reconnected.')}</span>
        </div>
      )}
      {swUpdateWaiting && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-DEFAULT bg-navy text-on-navy border border-warm-gold/40 px-4 py-2.5 text-label-sm shadow-md"
        >
          <span>{t('Update Available — Reload App')}</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-sm bg-warm-gold text-on-warm-gold px-2.5 py-1 font-semibold hover:bg-surface"
          >
            {t('Reload')}
          </button>
        </div>
      )}
    </>
  );
};
