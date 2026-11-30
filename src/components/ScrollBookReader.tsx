'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  RotateCcw,
  ShieldAlert,
  Speech,
  Sun,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import type { Book } from '@/lib/books';
import LibraryScene from '@/components/three/LibraryScene';
import BookOpenAnimation from '@/components/three/BookOpenAnimation';
import BookLoader from '@/components/BookLoader';
import { playPageTurnSound } from '@/lib/page-sound';

type ReadTheme = 'ivory' | 'sepia' | 'midnight';

interface ScrollBookReaderProps {
  book: Book;
  relatedBooks: Book[];
  skipInitialAnimation?: boolean;
}

const THEME_FILTER: Record<ReadTheme, string> = {
  ivory: 'brightness(0.99) contrast(1.02)',
  sepia: 'sepia(0.38) brightness(0.94) contrast(0.98)',
  midnight: 'invert(0.9) hue-rotate(180deg) brightness(0.92) contrast(1.04)',
};

interface PdfPageSlideProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  activePage: number;
  zoom: number;
  theme: ReadTheme;
  focusMode: boolean;
}

function PdfPageSlide({
  pdfDoc,
  pageNumber,
  activePage,
  zoom,
  theme,
  focusMode,
}: PdfPageSlideProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendered, setRendered] = useState(false);
  const [viewportEpoch, setViewportEpoch] = useState(0);

  const shouldRender = Math.abs(pageNumber - activePage) <= 2;

  useEffect(() => {
    if (!shouldRender) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setViewportEpoch((n) => n + 1), 150);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (timer) clearTimeout(timer);
    };
  }, [shouldRender]);

  useEffect(() => {
    if (!shouldRender) return;
    let cancelled = false;
    let renderTask: RenderTask | null = null;

    const renderPage = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const maxStageW = focusMode
          ? Math.min(1120, window.innerWidth - 28)
          : Math.min(820, window.innerWidth - 36);
        const maxStageH = focusMode
          ? window.innerHeight - 130
          : Math.max(460, window.innerHeight - 210);

        const fitWidthScale = maxStageW / baseViewport.width;
        const fitHeightScale = maxStageH / baseViewport.height;
        const baseScale = Math.min(fitWidthScale, fitHeightScale);
        const scale = Math.max(0.45, baseScale * zoom);

        const viewport = page.getViewport({ scale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const transform = dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined;

        renderTask = page.render({
          canvas,
          viewport,
          transform,
        });
        await renderTask.promise;
        if (!cancelled) {
          setRendered(true);
        }
      } catch {
        // Ignore cancelled renders when paging quickly
      }
    };

    renderPage();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // Ignore cancel errors
      }
    };
  }, [pdfDoc, pageNumber, zoom, focusMode, shouldRender, viewportEpoch]);

  return (
    <div
      data-page={pageNumber}
      className="snap-center shrink-0 w-full flex flex-col items-center justify-center px-2 sm:px-6"
    >
      <div
        className={`relative flex max-w-full items-center justify-center rounded-xl sm:rounded-2xl border border-amber-200/15 bg-[#16100b]/95 p-1.5 sm:p-3 shadow-2xl shadow-black/75 ${
          zoom > 1.05 ? 'overflow-auto max-h-[76dvh]' : 'overflow-hidden'
        }`}
      >
        {!rendered && (
          <div className="flex h-[56dvh] w-[72vw] max-w-[540px] flex-col items-center justify-center gap-3 text-xs text-amber-200/65">
            <div className="bookish-loader-book scale-75" aria-hidden="true">
              <div className="bookish-loader-page" />
              <div className="bookish-loader-page" />
            </div>
            <span>Turning to page {pageNumber}...</span>
          </div>
        )}

        <div className={`relative ${rendered ? 'block' : 'hidden'}`}>
          <canvas
            ref={canvasRef}
            style={{ filter: THEME_FILTER[theme] }}
            className="block rounded-lg transition-[filter] duration-300"
          />

          {/* Subtle center book gutter shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-black/20 to-transparent"
          />

          {/* Subtle non-interactive anti-capture watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-[0.055]"
          >
            <span className="-rotate-24 whitespace-nowrap font-serif text-lg sm:text-3xl font-bold tracking-[0.35em] text-amber-900">
              BOOKISH • PROTECTED READ
            </span>
          </div>
        </div>
      </div>

      <span className="mt-2.5 text-[11px] font-medium tracking-[0.2em] text-amber-200/60 uppercase">
        Page {pageNumber}
      </span>
    </div>
  );
}

export default function ScrollBookReader({
  book,
  relatedBooks,
  skipInitialAnimation = false,
}: ScrollBookReaderProps) {
  const [showOpeningAnim, setShowOpeningAnim] = useState(!skipInitialAnimation);
  const [focusMode, setFocusMode] = useState(false);
  const [theme, setTheme] = useState<ReadTheme>('sepia');
  const [zoom, setZoom] = useState(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [speaking, setSpeaking] = useState(false);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingProgress, setLoadingProgress] = useState(8);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Page-turn 3D leaf overlay state
  const [turnAnim, setTurnAnim] = useState<{
    key: number;
    dir: 'next' | 'prev';
  } | null>(null);

  // Anti-screenshot privacy shield
  const [privacyShield, setPrivacyShield] = useState(false);
  const [shieldNotice, setShieldNotice] = useState<string | null>(null);
  const shieldTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lastSoundPageRef = useRef(1);
  const wheelLockRef = useRef(0);

  const triggerTemporaryShield = useCallback((reason: string) => {
    setShieldNotice(reason);
    setPrivacyShield(true);
    if (shieldTimeoutRef.current) clearTimeout(shieldTimeoutRef.current);
    shieldTimeoutRef.current = setTimeout(() => {
      if (document.hasFocus() && !document.hidden) {
        setPrivacyShield(false);
        setShieldNotice(null);
      }
    }, 2600);
  }, []);

  // Anti-screenshot, anti-print, anti-save, and window-blur protection
  useEffect(() => {
    const handleKeyGuard = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isModifier = e.ctrlKey || e.metaKey;

      const isPrintScreen =
        e.key === 'PrintScreen' || e.code === 'PrintScreen';
      const isSaveOrPrintOrViewSource =
        isModifier && (key === 's' || key === 'p' || key === 'u');
      const isDevTools =
        e.key === 'F12' ||
        (isModifier &&
          e.shiftKey &&
          (key === 'i' || key === 'j' || key === 'c' || key === 's'));
      const isMacSnip = e.metaKey && e.shiftKey && ['3', '4', '5'].includes(key);

      if (
        isPrintScreen ||
        isSaveOrPrintOrViewSource ||
        isDevTools ||
        isMacSnip
      ) {
        e.preventDefault();
        e.stopPropagation();
        try {
          navigator.clipboard?.writeText('').catch(() => {});
        } catch {
          // Ignore clipboard permissions
        }
        triggerTemporaryShield(
          'Screenshots, saving, and printing are disabled in BOOKISH Reader.'
        );
      }
    };

    const handleBlur = () => {
      setShieldNotice(
        'Reading canvas paused while window is unfocused to prevent screen capture.'
      );
      setPrivacyShield(true);
    };

    const handleFocus = () => {
      if (!document.hidden) {
        setPrivacyShield(false);
        setShieldNotice(null);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        setShieldNotice('Protected Read Mode active.');
        setPrivacyShield(true);
      } else if (document.hasFocus()) {
        setPrivacyShield(false);
        setShieldNotice(null);
      }
    };

    window.addEventListener('keydown', handleKeyGuard, true);
    window.addEventListener('keyup', handleKeyGuard, true);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('keydown', handleKeyGuard, true);
      window.removeEventListener('keyup', handleKeyGuard, true);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (shieldTimeoutRef.current) clearTimeout(shieldTimeoutRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [triggerTemporaryShield]);

  // Parallelized PDF token + PDF.js import for faster startup
  useEffect(() => {
    let active = true;
    let loadingTask: PDFDocumentLoadingTask | null = null;

    const loadBook = async () => {
      try {
        setLoadError(null);
        setLoadingProgress(10);

        const [tokenRes, pdfjs] = await Promise.all([
          fetch(`/api/read/${encodeURIComponent(book.id)}`, {
            method: 'POST',
            cache: 'no-store',
          }),
          import('pdfjs-dist'),
        ]);

        if (!tokenRes.ok) {
          throw new Error('Could not authorize reader session');
        }
        const { token } = (await tokenRes.json()) as { token: string };
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        loadingTask = pdfjs.getDocument({
          url: `/api/read/${encodeURIComponent(book.id)}`,
          httpHeaders: {
            'x-bookish-token': token,
          },
          rangeChunkSize: 65536,
          disableAutoFetch: true,
          disableStream: false,
        });

        loadingTask.onProgress = ({
          loaded,
          total,
        }: {
          loaded: number;
          total: number;
        }) => {
          if (!active) return;
          if (total > 0) {
            setLoadingProgress(Math.min(98, Math.round((loaded / total) * 100)));
          }
        };

        const doc = await loadingTask.promise;
        if (!active) {
          await loadingTask.destroy();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoadingProgress(100);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Unable to open this volume right now.'
        );
      }
    };

    loadBook();

    return () => {
      active = false;
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [book.id]);

  // Scroll track to a specific page in RTL mode + trigger 3D turn animation + sound
  const goToPage = useCallback(
    (targetPage: number) => {
      if (!numPages) return;
      const clamped = Math.max(1, Math.min(numPages, targetPage));
      if (clamped === currentPage) return;

      const dir: 'next' | 'prev' = clamped > currentPage ? 'next' : 'prev';
      setTurnAnim({ key: Date.now(), dir });
      if (soundEnabled) {
        playPageTurnSound(dir);
      }
      lastSoundPageRef.current = clamped;
      setCurrentPage(clamped);

      const track = trackRef.current;
      if (track) {
        const slideEl = track.querySelector<HTMLElement>(
          `[data-page="${clamped}"]`
        );
        slideEl?.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      }
    },
    [numPages, currentPage, soundEnabled]
  );

  // Detect active page during horizontal RTL swipe/scroll
  const handleTrackScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || !numPages) return;
    const width = track.clientWidth || 1;
    // In RTL flex containers, Math.abs(scrollLeft) works cleanly across Chrome/Safari/Firefox
    const approxPage = Math.min(
      numPages,
      Math.max(1, Math.round(Math.abs(track.scrollLeft) / width) + 1)
    );
    if (approxPage !== lastSoundPageRef.current) {
      const dir: 'next' | 'prev' =
        approxPage > lastSoundPageRef.current ? 'next' : 'prev';
      setTurnAnim({ key: Date.now(), dir });
      if (soundEnabled) {
        playPageTurnSound(dir);
      }
      lastSoundPageRef.current = approxPage;
      setCurrentPage(approxPage);
    }
  }, [numPages, soundEnabled]);

  // Map mouse wheel to right-to-left page scrolling (or Ctrl+Wheel to Focus Zoom)
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.12 : -0.12;
        setZoom((z) => Math.max(0.75, Math.min(2.4, +(z + delta).toFixed(2))));
        return;
      }
      // When zoomed in, allow natural vertical panning inside the page card
      if (zoom > 1.05) return;

      const primaryDelta =
        Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : -e.deltaX;
      if (Math.abs(primaryDelta) < 12) return;

      const now = Date.now();
      if (now - wheelLockRef.current < 320) return;
      wheelLockRef.current = now;

      if (primaryDelta > 0) {
        goToPage(currentPage + 1);
      } else {
        goToPage(currentPage - 1);
      }
    },
    [zoom, currentPage, goToPage]
  );

  // Keyboard navigation: ArrowLeft advances forward (Right-to-Left book!), F toggles Focus Mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        goToPage(currentPage + 1);
      } else if (e.key === 'ArrowRight' || e.key === 'PageUp') {
        e.preventDefault();
        goToPage(currentPage - 1);
      } else if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey) {
        setFocusMode((v) => !v);
      } else if (e.key === 'Escape' && focusMode) {
        setFocusMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentPage, goToPage, focusMode]);

  // Optional Read-Aloud Page Voice using browser SpeechSynthesis
  const toggleSpeakPage = useCallback(async () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (!pdfDoc) return;
    try {
      const page = await pdfDoc.getPage(currentPage);
      const textContent = await page.getTextContent();
      const text = textContent.items
        .map((it) => ('str' in it ? it.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (!text) return;

      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.slice(0, 2200));
      const hasDevanagari = /[\u0900-\u097F]/.test(text);
      utter.lang = hasDevanagari ? 'hi-IN' : 'en-US';
      utter.rate = 0.96;
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeaking(false);
    }
  }, [pdfDoc, currentPage, speaking]);

  const progressPct =
    numPages > 0 ? Math.min(100, Math.round((currentPage / numPages) * 100)) : 0;

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className="bookish-protected-reader relative min-h-[100dvh] flex flex-col"
    >
      <LibraryScene dimmed={true} paused={focusMode} />

      {showOpeningAnim && (
        <BookOpenAnimation
          bookId={book.id}
          title={book.title}
          spineColor={book.spineColor}
          onComplete={() => setShowOpeningAnim(false)}
        />
      )}

      {/* Privacy Curtain against Screenshots & Blur */}
      {privacyShield && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/97 px-6 text-center backdrop-blur-2xl">
          <div className="max-w-md rounded-3xl border border-amber-400/30 bg-[#140d09] p-8 shadow-2xl">
            <ShieldAlert className="mx-auto h-10 w-10 text-amber-400" />
            <h2 className="mt-4 font-serif text-2xl font-bold text-amber-50">
              Protected Read Shield
            </h2>
            <p className="mt-2 text-sm text-amber-200/80">
              {shieldNotice ||
                'Content hidden while window is unfocused or capture is attempted.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setPrivacyShield(false);
                setShieldNotice(null);
              }}
              className="mt-5 rounded-full bg-amber-400 px-5 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-300"
            >
              Resume Reading
            </button>
          </div>
        </div>
      )}

      {/* Standard Header (hidden in Focus Mode for distraction-free reading) */}
      {!focusMode && (
        <header className="sticky top-0 z-30 border-b border-amber-200/10 bg-[#0d0906]/90 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <Link
                href="/"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200/20 bg-black/45 px-3 py-1.5 text-xs font-medium text-amber-100 hover:border-amber-300/45"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">Library</span>
              </Link>
              <div className="min-w-0">
                <h1 className="truncate max-w-[180px] sm:max-w-sm md:max-w-md font-serif text-sm sm:text-lg font-bold text-amber-50">
                  {book.title}
                </h1>
                <p className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-amber-300/70">
                  <span className="truncate">{book.category}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-emerald-300/85">
                    <Lock className="h-2.5 w-2.5" />
                    RTL Protected Reader
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {numPages > 0 && (
                <span className="rounded-full border border-amber-200/15 bg-black/50 px-2.5 py-1 text-[11px] font-medium text-amber-100">
                  {currentPage} / {numPages}
                </span>
              )}

              {/* Sound Toggle */}
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                title={soundEnabled ? 'Mute page-turn sound' : 'Enable page-turn sound'}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs transition ${
                  soundEnabled
                    ? 'border-amber-300/30 bg-amber-500/15 text-amber-200'
                    : 'border-amber-200/15 bg-black/45 text-amber-200/60'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
                <span className="hidden md:inline">Sound</span>
              </button>

              {/* Read Aloud Voice */}
              <button
                type="button"
                onClick={toggleSpeakPage}
                title="Read current page aloud"
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs transition ${
                  speaking
                    ? 'border-amber-400 bg-amber-400 text-stone-950'
                    : 'border-amber-200/15 bg-black/45 text-amber-100 hover:border-amber-300/40'
                }`}
              >
                <Speech className="h-3.5 w-3.5" />
                <span className="hidden md:inline">
                  {speaking ? 'Stop Voice' : 'Voice'}
                </span>
              </button>

              {/* Theme Switcher */}
              <div className="hidden sm:flex items-center rounded-full border border-amber-200/15 bg-black/50 p-0.5">
                <button
                  type="button"
                  onClick={() => setTheme('ivory')}
                  className={`rounded-full px-2 py-1 text-[11px] font-medium transition ${
                    theme === 'ivory'
                      ? 'bg-amber-100 text-stone-950'
                      : 'text-amber-200/75'
                  }`}
                >
                  <Sun className="inline h-3 w-3 mr-0.5" />
                  Day
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('sepia')}
                  className={`rounded-full px-2 py-1 text-[11px] font-medium transition ${
                    theme === 'sepia'
                      ? 'bg-amber-400 text-stone-950'
                      : 'text-amber-200/75'
                  }`}
                >
                  Sepia
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('midnight')}
                  className={`rounded-full px-2 py-1 text-[11px] font-medium transition ${
                    theme === 'midnight'
                      ? 'bg-indigo-400 text-stone-950'
                      : 'text-amber-200/75'
                  }`}
                >
                  <Moon className="inline h-3 w-3 mr-0.5" />
                  Night
                </button>
              </div>

              {/* Focus Mode Toggle */}
              <button
                type="button"
                onClick={() => setFocusMode(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-semibold text-stone-950 shadow-md shadow-amber-500/20 hover:bg-amber-300"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Focus Zoom</span>
              </button>

              {/* Replay 3D Open */}
              <button
                type="button"
                onClick={() => setShowOpeningAnim(true)}
                title="Replay 3D Book Opening"
                className="hidden sm:inline-flex items-center gap-1 rounded-full border border-amber-200/20 bg-black/45 px-2.5 py-1.5 text-xs text-amber-100 hover:border-amber-300/45"
              >
                <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
              </button>
            </div>
          </div>

          <div className="h-0.5 w-full bg-amber-950/60">
            <div
              className="h-full bg-gradient-to-l from-amber-300 to-amber-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </header>
      )}

      {/* Main RTL Book Stage */}
      <main
        onWheel={handleWheel}
        className={`relative z-10 flex-1 flex flex-col justify-center ${
          focusMode ? 'px-1 py-3' : 'mx-auto w-full max-w-6xl px-2 py-4 sm:px-6'
        }`}
      >
        {loadError ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-red-400/25 bg-[#160c0a]/90 p-8 text-center backdrop-blur-xl">
            <p className="font-serif text-2xl text-amber-50">
              Unable to load book pages
            </p>
            <p className="mt-2 text-sm text-red-200/80">{loadError}</p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-full bg-amber-400 px-5 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-300"
              >
                Retry Loading
              </button>
              <Link
                href="/"
                className="rounded-full border border-amber-200/25 px-5 py-2 text-xs text-amber-100 hover:bg-amber-500/15"
              >
                Back to Library
              </Link>
            </div>
          </div>
        ) : !pdfDoc ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-amber-200/15 bg-[#120c08]/88 p-6 sm:p-10 backdrop-blur-xl">
            <BookLoader
              title={book.title}
              subtitle="Streaming encrypted pages for right-to-left reading..."
              progress={loadingProgress}
            />
          </div>
        ) : (
          <div className="relative flex flex-col items-center w-full">
            {!focusMode && (
              <div className="mb-2 flex items-center gap-2 text-[11px] text-amber-200/65">
                <span>← Swipe or scroll to turn pages right-to-left</span>
                <span className="hidden sm:inline">• Press F for Focus Zoom</span>
              </div>
            )}

            {/* Book Stage with 3D Page-Turn Leaf Overlay */}
            <div className="relative w-full">
              {/* 3D Turning Leaf Effect */}
              {turnAnim && (
                <div
                  key={turnAnim.key}
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-4 left-1/2 z-20 w-[44%] max-w-[380px] -translate-x-1/2 rounded-xl border border-amber-300/25 bg-gradient-to-r from-[#ede0c8]/85 via-[#faf2e2]/90 to-[#d9c49d]/85 shadow-2xl ${
                    turnAnim.dir === 'next'
                      ? 'bookish-turn-leaf-next'
                      : 'bookish-turn-leaf-prev'
                  }`}
                />
              )}

              {/* Left/Right Edge Tap Controls for effortless RTL reading on mobile & desktop */}
              {currentPage < numPages && (
                <button
                  type="button"
                  aria-label="Turn to next page"
                  onClick={() => goToPage(currentPage + 1)}
                  className="absolute top-1/2 left-1 sm:left-3 z-20 -translate-y-1/2 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-amber-200/20 bg-black/55 text-amber-100 backdrop-blur-md transition hover:scale-105 hover:border-amber-400/60 hover:bg-amber-500/25"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              {currentPage > 1 && (
                <button
                  type="button"
                  aria-label="Turn to previous page"
                  onClick={() => goToPage(currentPage - 1)}
                  className="absolute top-1/2 right-1 sm:right-3 z-20 -translate-y-1/2 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-amber-200/20 bg-black/55 text-amber-100 backdrop-blur-md transition hover:scale-105 hover:border-amber-400/60 hover:bg-amber-500/25"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}

              {/* Horizontal Right-to-Left Snap Track */}
              <div
                ref={trackRef}
                dir="rtl"
                onScroll={handleTrackScroll}
                className="bookish-no-scrollbar flex w-full overflow-x-auto snap-x snap-mandatory scroll-smooth items-center"
              >
                {Array.from({ length: numPages }, (_, i) => i + 1).map(
                  (pageNo) => (
                    <PdfPageSlide
                      key={pageNo}
                      pdfDoc={pdfDoc}
                      pageNumber={pageNo}
                      activePage={currentPage}
                      zoom={zoom}
                      theme={theme}
                      focusMode={focusMode}
                    />
                  )
                )}
              </div>
            </div>

            {/* Bottom Controls Pill (Always accessible; super clean in Focus Zoom Mode!) */}
            <div
              className={`mt-3 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5 rounded-full border border-amber-200/20 bg-[#120b07]/90 px-3 py-1.5 shadow-2xl backdrop-blur-xl ${
                focusMode ? 'sticky bottom-4 z-30' : ''
              }`}
            >
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() =>
                  setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))
                }
                className="rounded-full p-1.5 text-amber-200 hover:bg-amber-500/20"
              >
                <ZoomOut className="h-4 w-4" />
              </button>

              <span className="min-w-[46px] text-center text-xs font-semibold text-amber-100">
                {Math.round(zoom * 100)}%
              </span>

              <button
                type="button"
                aria-label="Zoom in"
                onClick={() =>
                  setZoom((z) => Math.min(2.4, +(z + 0.15).toFixed(2)))
                }
                className="rounded-full p-1.5 text-amber-200 hover:bg-amber-500/20"
              >
                <ZoomIn className="h-4 w-4" />
              </button>

              {zoom !== 1 && (
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="rounded-full border border-amber-200/20 px-2 py-0.5 text-[10px] text-amber-200 hover:bg-amber-500/20"
                >
                  Reset
                </button>
              )}

              <span className="h-4 w-px bg-amber-200/15" />

              <span className="px-1.5 text-xs text-amber-200/80">
                Page {currentPage}/{numPages}
              </span>

              {focusMode && (
                <>
                  <span className="h-4 w-px bg-amber-200/15" />
                  <button
                    type="button"
                    onClick={() =>
                      setTheme((t) =>
                        t === 'sepia'
                          ? 'midnight'
                          : t === 'midnight'
                          ? 'ivory'
                          : 'sepia'
                      )
                    }
                    className="rounded-full border border-amber-200/20 px-2.5 py-1 text-[11px] text-amber-100 hover:bg-amber-500/20"
                  >
                    Theme: {theme}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((s) => !s)}
                    className="rounded-full p-1.5 text-amber-200 hover:bg-amber-500/20"
                    title="Toggle page sound"
                  >
                    {soundEnabled ? (
                      <Volume2 className="h-3.5 w-3.5" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFocusMode(false)}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-xs font-semibold text-stone-950 hover:bg-amber-300"
                  >
                    <Minimize2 className="h-3.5 w-3.5" />
                    Exit Focus
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Related Books (hidden in Focus Mode) */}
        {!focusMode && relatedBooks.length > 0 && (
          <section className="mt-14 border-t border-amber-200/10 pt-8 px-1">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-amber-50">
                More Books in This Shelf
              </h3>
              <Link
                href="/#request-book"
                className="text-xs font-medium text-amber-300 hover:underline"
              >
                Request a book →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
              {relatedBooks.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/books/${rel.slug}`}
                  className="group rounded-xl border border-amber-200/15 bg-[#140e0a]/80 p-2 backdrop-blur-md transition hover:-translate-y-1 hover:border-amber-300/45"
                >
                  <div className="aspect-[2/3] overflow-hidden rounded-lg bg-[#1b120c]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/cover/${encodeURIComponent(rel.id)}`}
                      alt={rel.title}
                      loading="lazy"
                      draggable={false}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <p className="mt-2 line-clamp-2 font-serif text-xs font-semibold text-amber-100">
                    {rel.title}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
