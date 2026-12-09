'use client';

import { useEffect, useState, useCallback } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'bookish_pwa_banner_dismissed';

export default function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIosGuideOpen, setIsIosGuideOpen] = useState(false);
  const [showIosBanner, setShowIosBanner] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // 1. Register Service Worker for installability + fast offline shell
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch(() => {});
    }

    // 2. Check if already installed in standalone mode
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;

    if (isStandalone) {
      queueMicrotask(() => setInstalled(true));
      return;
    }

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
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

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

  if (installed || dismissed || (!deferredPrompt && !showIosBanner)) {
    return null;
  }

  return (
    <>
      {/* Floating Cross-Device Install App Pill */}
      <div className="fixed bottom-16 sm:bottom-4 left-1/2 z-40 flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[#d4af7a]/35 bg-[#0b0e17]/95 px-3.5 py-2.5 text-[#f5efe6] shadow-2xl shadow-black/80 backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/pwa-192.png?v=4"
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
            className="w-full max-w-sm rounded-3xl border border-amber-400/30 bg-[#150d08] p-6 text-amber-50 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-serif text-lg font-bold text-amber-100">
                <Smartphone className="h-5 w-5 text-amber-400" />
                Install on iPhone / iPad
              </span>
              <button
                type="button"
                onClick={() => setIsIosGuideOpen(false)}
                className="rounded-full p-1 text-amber-200/70 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="mt-4 space-y-3 text-xs sm:text-sm text-amber-100/85">
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[11px] font-bold text-stone-950">
                  1
                </span>
                <span>
                  Tap the <Share className="inline h-4 w-4 text-amber-300 mx-0.5" />{' '}
                  <strong>Share</strong> button in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[11px] font-bold text-stone-950">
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
              className="mt-5 w-full rounded-full bg-amber-400 py-2 text-xs font-bold text-stone-950"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
