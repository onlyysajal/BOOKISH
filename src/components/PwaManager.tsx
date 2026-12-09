'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { Download, RefreshCw, Share, Smartphone, X } from 'lucide-react';
import { APP_VERSION } from '@/lib/app-version';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'bookish_pwa_banner_dismissed';
const VERSION_KEY = 'bhikmanga_app_version';

export default function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIosGuideOpen, setIsIosGuideOpen] = useState(false);
  const [showIosBanner, setShowIosBanner] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [autoUpdating, setAutoUpdating] = useState(false);
  const reloadingRef = useRef(false);

  const triggerAutoReload = useCallback(async () => {
    if (reloadingRef.current) return;
    reloadingRef.current = true;
    setAutoUpdating(true);
    try {
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => {})));
      }
    } catch {}
    setTimeout(() => {
      window.location.reload();
    }, 350);
  }, []);

  useEffect(() => {
    let regRef: ServiceWorkerRegistration | null = null;
    let lastVersionCheck = 0;

    const checkServerUpdate = async (force = false) => {
      const now = Date.now();
      if (!force && now - lastVersionCheck < 45000) return;
      lastVersionCheck = now;

      try {
        await regRef?.update().catch(() => {});
        const res = await fetch(`/api/version?t=${now}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { version?: string };
        const serverVer = data.version;
        if (!serverVer) return;

        let storedVer: string | null = null;
        try {
          storedVer = localStorage.getItem(VERSION_KEY);
          localStorage.setItem(VERSION_KEY, serverVer);
        } catch {}

        if (storedVer && storedVer !== serverVer) {
          await triggerAutoReload();
        }
      } catch {
        // Offline or transient network error — keep app working silently
      }
    };

    // 1. Register Service Worker with updateViaCache: 'none' so app updates bypass HTTP cache
    const onControllerChange = () => {
      void triggerAutoReload();
    };
    const onSwMessage = (event: MessageEvent<{ type?: string; version?: string }>) => {
      if (event.data?.type === 'BHIKMANGA_SW_UPDATED' && event.data.version) {
        try {
          const prev = localStorage.getItem(VERSION_KEY);
          localStorage.setItem(VERSION_KEY, event.data.version);
          if (prev && prev !== event.data.version) {
            void triggerAutoReload();
          }
        } catch {}
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((reg) => {
          regRef = reg;
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (
                installing.state === 'installed' &&
                navigator.serviceWorker.controller
              ) {
                installing.postMessage({ type: 'SKIP_WAITING' });
              }
            });
          });
          // Check immediately once SW is registered
          void checkServerUpdate(true);
        })
        .catch(() => {});

      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
      navigator.serviceWorker.addEventListener('message', onSwMessage);
    }

    // Re-check whenever phone app returns to foreground, window regains focus, or reconnects
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkServerUpdate();
      }
    };
    const onFocusOrOnline = () => {
      void checkServerUpdate();
    };
    const periodicTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkServerUpdate();
      }
    }, 3 * 60 * 1000);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocusOrOnline);
    window.addEventListener('online', onFocusOrOnline);

    // 2. Check if already installed in standalone mode
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;

    if (isStandalone) {
      queueMicrotask(() => setInstalled(true));
    } else {
      try {
        if (sessionStorage.getItem(DISMISS_KEY) === '1') {
          queueMicrotask(() => setDismissed(true));
        }
      } catch {
        // Ignore storage errors
      }

      // 3. Detect iOS / iPadOS Safari (which uses Share -> Add to Home Screen)
      const ua = navigator.userAgent;
      const isIos =
        /iPhone|iPad|iPod/i.test(ua) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
      if (isIos && isSafari) {
        queueMicrotask(() => setShowIosBanner(true));
      }
    }

    // 4. Listen for native browser install prompt (Android, Desktop Chrome/Edge)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setShowIosBanner(false);
      setIsIosGuideOpen(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      clearInterval(periodicTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocusOrOnline);
      window.removeEventListener('online', onFocusOrOnline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
        navigator.serviceWorker.removeEventListener('message', onSwMessage);
      }
    };
  }, [triggerAutoReload]);

  const handleInstallClick = useCallback(async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setInstalled(true);
        }
        setDeferredPrompt(null);
      } catch {
        // Ignore prompt errors
      }
      return;
    }
    if (showIosBanner) {
      setIsIosGuideOpen(true);
    }
  }, [deferredPrompt, showIosBanner]);

  const handleDismiss = useCallback(() => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <>
      {autoUpdating && (
        <div
          aria-live="polite"
          className="fixed top-16 left-1/2 z-[75] flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#d4af7a]/50 bg-[#0b0e17]/95 px-4 py-2 text-xs font-semibold text-[#f5efe6] shadow-2xl backdrop-blur-xl"
        >
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#d4af7a]" />
          <span>Updating BHIKMANGA app...</span>
        </div>
      )}

      {!installed && !dismissed && (deferredPrompt || showIosBanner) && (
        <>
          {/* Floating Cross-Device Install App Pill */}
          <div className="fixed bottom-16 sm:bottom-4 left-1/2 z-40 flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[#d4af7a]/35 bg-[#0b0e17]/95 px-3.5 py-2.5 text-[#f5efe6] shadow-2xl shadow-black/80 backdrop-blur-xl">
            <div className="flex min-w-0 items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/pwa-192.png?v=${APP_VERSION}`}
                alt="BHIKMANGA App Icon"
                className="h-9 w-9 shrink-0 rounded-xl border border-[#d4af7a]/40 object-cover"
              />
              <div className="min-w-0">
                <p className="truncate font-serif text-sm font-bold text-[#f8f3ea]">
                  Install BHIKMANGA App
                </p>
                <p className="truncate text-[11px] text-slate-300/80">
                  Full-screen library on phone, tablet &amp; desktop
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af7a] px-3.5 py-1.5 text-xs font-bold text-[#090b10] shadow hover:bg-[#e5c492] transition"
              >
                <Download className="h-3.5 w-3.5" />
                Install
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss install banner"
                className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* iOS / iPadOS Add to Home Screen Guide */}
          {isIosGuideOpen && (
            <div
              onClick={() => setIsIosGuideOpen(false)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-3xl border border-[#d4af7a]/30 bg-[#0b0e17] p-6 text-[#f5efe6] shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-serif text-lg font-bold text-[#f8f3ea]">
                    <Smartphone className="h-5 w-5 text-[#d4af7a]" />
                    Install on iPhone / iPad
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsIosGuideOpen(false)}
                    className="rounded-full p-1 text-slate-400 hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <ol className="mt-4 space-y-3 text-xs sm:text-sm text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#d4af7a] text-[11px] font-bold text-[#090b10]">
                      1
                    </span>
                    <span>
                      Tap the <Share className="inline h-4 w-4 text-[#d4af7a] mx-0.5" />{' '}
                      <strong>Share</strong> button in Safari&apos;s toolbar.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#d4af7a] text-[11px] font-bold text-[#090b10]">
                      2
                    </span>
                    <span>
                      Scroll down and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>,
                      then tap <strong>Add</strong>.
                    </span>
                  </li>
                </ol>
                <button
                  type="button"
                  onClick={() => setIsIosGuideOpen(false)}
                  className="mt-5 w-full rounded-full bg-[#d4af7a] py-2 text-xs font-bold text-[#090b10]"
                >
                  Got It
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
