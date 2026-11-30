'use client';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Info,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  Music,
  Phone,
  ShieldAlert,
  Speech,
  Sun,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import type { Book } from '@/lib/books';
import { getBookTheme } from '@/lib/book-themes';
import LibraryScene from '@/components/three/LibraryScene';
import BookOpenAnimation from '@/components/three/BookOpenAnimation';
import BookLoader from '@/components/BookLoader';
import {
  playPageTurnSound,
  setAmbientMusicDucked,
  startAmbientMusic,
  stopAmbientMusic,
  unlockAudio,
} from '@/lib/page-sound';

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

function splitIntoShortSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const rawParts = cleaned.split(/(?<=[.!?।])\s+/);
  const chunks: string[] = [];
  for (const part of rawParts) {
    if (part.length <= 160) {
      if (part.trim()) chunks.push(part.trim());
    } else {
      // Break long sentences cleanly on commas or word boundaries
      const words = part.split(' ');
      let buf = '';
      for (const w of words) {
        if ((buf + ' ' + w).length > 150 && buf) {
          chunks.push(buf.trim());
          buf = w;
        } else {
          buf = (buf + ' ' + w).trim();
        }
      }
      if (buf) chunks.push(buf.trim());
    }
  }
  return chunks;
}

export default function ScrollBookReader({
  book,
  relatedBooks,
  skipInitialAnimation = false,
}: ScrollBookReaderProps) {
  const bookTheme = useMemo(() => getBookTheme(book), [book]);

  const [showOpeningAnim, setShowOpeningAnim] = useState(!skipInitialAnimation);
  const [focusMode, setFocusMode] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [theme, setTheme] = useState<ReadTheme>('sepia');
  const [zoom, setZoom] = useState(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageRendered, setPageRendered] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(15);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [viewportEpoch, setViewportEpoch] = useState(0);

  const [dragOffsetX, setDragOffsetX] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [turnAnim, setTurnAnim] = useState<{
    key: number;
    dir: 'next' | 'prev';
  } | null>(null);

  const [privacyShield, setPrivacyShield] = useState(false);
  const [shieldNotice, setShieldNotice] = useState<string | null>(null);
  const shieldTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageTextCacheRef = useRef<Map<number, string>>(new Map());
  const ttsActiveRef = useRef(false);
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
    }, 2800);
  }, []);

  // Stop ambient music & TTS cleanly on unmount
  useEffect(() => {
    return () => {
      ttsActiveRef.current = false;
      stopAmbientMusic();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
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
    window.addEventListener('pagehide', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyGuard, true);
      window.removeEventListener('keyup', handleKeyGuard, true);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleBlur);
      if (shieldTimeoutRef.current) clearTimeout(shieldTimeoutRef.current);
    };
  }, [triggerTemporaryShield]);

  // Resize listener for responsive phone/tablet rotation
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setViewportEpoch((n) => n + 1), 140);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (timer) clearTimeout(timer);
    };
  }, []);

  // Fast parallelized PDF initialization with 2 MB chunks (loads typical 1-2MB books in 1 request!)
  useEffect(() => {
    let active = true;
    let loadingTask: PDFDocumentLoadingTask | null = null;

    const loadBook = async () => {
      try {
        setLoadError(null);
        setLoadingProgress(18);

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
          rangeChunkSize: 2097152, // 2 MB chunk minimizes round trips on mobile & desktop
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

  // Render active page fast, then pre-extract text in background for zero-lag Talk-to-Speech
  useEffect(() => {
    if (!pdfDoc) return;
    let cancelled = false;
    let renderTask: RenderTask | null = null;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;

    const renderActivePage = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      setPageRendered(false);
      try {
        const page = await pdfDoc.getPage(currentPage);
        if (cancelled) return;

        const isMobile = window.innerWidth < 768;
        const baseViewport = page.getViewport({ scale: 1 });
        const maxStageW = focusMode
          ? Math.min(1120, window.innerWidth - 20)
          : Math.min(820, window.innerWidth - 28);
        const maxStageH = focusMode
          ? window.innerHeight - 115
          : Math.max(420, window.innerHeight - 205);

        const baseScale = Math.min(
          maxStageW / baseViewport.width,
          maxStageH / baseViewport.height
        );
        const scale = Math.max(0.45, baseScale * zoom);
        const viewport = page.getViewport({ scale });
        const dpr = isMobile
          ? Math.min(window.devicePixelRatio || 1, 1.25)
          : Math.min(window.devicePixelRatio || 1, 1.75);

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const transform = dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined;
        renderTask = page.render({ canvas, viewport, transform });
        await renderTask.promise;

        if (!cancelled) {
          setPageRendered(true);
          // Silently pre-extract text & warm next page metadata during idle time
          idleTimer = setTimeout(() => {
            if (cancelled) return;
            if (!pageTextCacheRef.current.has(currentPage)) {
              page
                .getTextContent()
                .then((tc) => {
                  const text = tc.items
                    .map((it) => ('str' in it ? it.str : ''))
                    .join(' ')
                    .replace(/\s+/g, ' ')
                    .trim();
                  pageTextCacheRef.current.set(currentPage, text);
                })
                .catch(() => {});
            }
            if (currentPage < pdfDoc.numPages) {
              pdfDoc.getPage(currentPage + 1).catch(() => {});
            }
          }, 220);
        }
      } catch {
        // Ignore cancelled renders on rapid page turn
      }
    };

    renderActivePage();

    return () => {
      cancelled = true;
      if (idleTimer) clearTimeout(idleTimer);
      try {
        renderTask?.cancel();
      } catch {
        // Ignore cancel errors
      }
    };
  }, [pdfDoc, currentPage, zoom, focusMode, viewportEpoch]);

  const stopSpeech = useCallback(() => {
    ttsActiveRef.current = false;
    setSpeaking(false);
    setAmbientMusicDucked(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const goToPage = useCallback(
    (targetPage: number) => {
      if (!numPages) return;
      const clamped = Math.max(1, Math.min(numPages, targetPage));
      if (clamped === currentPage) return;

      if (ttsActiveRef.current) {
        stopSpeech();
      }

      const dir: 'next' | 'prev' = clamped > currentPage ? 'next' : 'prev';
      setTurnAnim({ key: Date.now(), dir });
      if (soundEnabled) {
        playPageTurnSound(dir);
      }
      setCurrentPage(clamped);
      setDragOffsetX(0);
    },
    [numPages, currentPage, soundEnabled, stopSpeech]
  );

  // Toggle continuous ambient reading music
  const toggleMusic = useCallback(() => {
    unlockAudio();
    if (musicEnabled) {
      stopAmbientMusic();
      setMusicEnabled(false);
    } else {
      startAmbientMusic(ttsActiveRef.current);
      setMusicEnabled(true);
    }
  }, [musicEnabled]);

  // Zero-lag chunked Talk-to-Speech (reads cached text sentence-by-sentence so Android TTS never stalls)
  const toggleSpeakPage = useCallback(async () => {
    unlockAudio();
    setTtsNotice(null);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTtsNotice('Talk-to-Speech is not supported on this browser.');
      return;
    }

    if (speaking || ttsActiveRef.current) {
      stopSpeech();
      return;
    }

    if (!pdfDoc) return;

    let text = pageTextCacheRef.current.get(currentPage);
    if (text === undefined) {
      try {
        const page = await pdfDoc.getPage(currentPage);
        const tc = await page.getTextContent();
        text = tc.items
          .map((it) => ('str' in it ? it.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        pageTextCacheRef.current.set(currentPage, text);
      } catch {
        text = '';
      }
    }

    if (!text) {
      setTtsNotice('This scanned page has no text layer for Talk-to-Speech.');
      setTimeout(() => setTtsNotice(null), 3500);
      return;
    }

    const chunks = splitIntoShortSentences(text);
    if (chunks.length === 0) return;

    window.speechSynthesis.cancel();
    ttsActiveRef.current = true;
    setSpeaking(true);
    setAmbientMusicDucked(true);

    const hasDevanagari = /[\u0900-\u097F]/.test(text);
    const lang = hasDevanagari ? 'hi-IN' : 'en-US';
    let idx = 0;

    const speakNext = () => {
      if (!ttsActiveRef.current || idx >= chunks.length) {
        ttsActiveRef.current = false;
        setSpeaking(false);
        setAmbientMusicDucked(false);
        return;
      }
      const utter = new SpeechSynthesisUtterance(chunks[idx++]);
      utter.lang = lang;
      utter.rate = 0.98;
      utter.onend = () => {
        if (ttsActiveRef.current) speakNext();
      };
      utter.onerror = () => {
        ttsActiveRef.current = false;
        setSpeaking(false);
        setAmbientMusicDucked(false);
      };
      window.speechSynthesis.speak(utter);
    };

    speakNext();
  }, [pdfDoc, currentPage, speaking, stopSpeech]);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      unlockAudio();
      if (e.touches.length >= 3) {
        triggerTemporaryShield(
          'Multi-finger screenshot gesture is blocked in BOOKISH Protected Mode.'
        );
        touchStartRef.current = null;
        return;
      }
      if (e.touches.length === 1 && zoom <= 1.05) {
        touchStartRef.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
        };
      }
    },
    [zoom, triggerTemporaryShield]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (e.touches.length >= 3) {
        triggerTemporaryShield(
          'Multi-finger screenshot gesture is blocked in BOOKISH Protected Mode.'
        );
        return;
      }
      if (!touchStartRef.current || e.touches.length !== 1 || zoom > 1.05) {
        return;
      }
      const dx = e.touches[0].clientX - touchStartRef.current.x;
      const dy = e.touches[0].clientY - touchStartRef.current.y;
      if (Math.abs(dx) > Math.abs(dy)) {
        setDragOffsetX(Math.max(-90, Math.min(90, dx * 0.45)));
      }
    },
    [zoom, triggerTemporaryShield]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (!touchStartRef.current || zoom > 1.05) {
        setDragOffsetX(0);
        touchStartRef.current = null;
        return;
      }
      const endX = e.changedTouches[0]?.clientX ?? touchStartRef.current.x;
      const dx = endX - touchStartRef.current.x;
      touchStartRef.current = null;
      setDragOffsetX(0);

      if (dx < -38) {
        goToPage(currentPage + 1);
      } else if (dx > 38) {
        goToPage(currentPage - 1);
      }
    },
    [zoom, currentPage, goToPage]
  );

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      unlockAudio();
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.14 : -0.14;
        setZoom((z) => Math.max(0.75, Math.min(2.4, +(z + delta).toFixed(2))));
        return;
      }
      if (zoom > 1.05) return;

      const primaryDelta =
        Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : -e.deltaX;
      if (Math.abs(primaryDelta) < 12) return;

      const now = Date.now();
      if (now - wheelLockRef.current < 280) return;
      wheelLockRef.current = now;

      if (primaryDelta > 0) {
        goToPage(currentPage + 1);
      } else {
        goToPage(currentPage - 1);
      }
    },
    [zoom, currentPage, goToPage]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      unlockAudio();
      if (e.key === 'ArrowLeft' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        goToPage(currentPage + 1);
      } else if (e.key === 'ArrowRight' || e.key === 'PageUp') {
        e.preventDefault();
        goToPage(currentPage - 1);
      } else if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey) {
        setFocusMode((v) => !v);
      } else if (e.key === 'Escape') {
        if (showAbout) setShowAbout(false);
        else if (focusMode) setFocusMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentPage, goToPage, focusMode, showAbout]);

  const progressPct =
    numPages > 0 ? Math.min(100, Math.round((currentPage / numPages) * 100)) : 0;

  return (
    <div
      onPointerDown={() => unlockAudio()}
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      style={{ backgroundImage: bookTheme.bgGradient }}
      className="bookish-protected-reader relative min-h-[100dvh] flex flex-col"
    >
      <LibraryScene dimmed={true} paused={focusMode} tintHex={bookTheme.accentHex} />

      {/* Opening-only 3D book animation (never on exiting) */}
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
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/98 px-6 text-center backdrop-blur-2xl">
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

      {/* Per-Book Theme About Modal */}
      {showAbout && (
        <div
          onClick={() => setShowAbout(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: bookTheme.bgGradient }}
            className={`w-full max-w-lg rounded-3xl border ${bookTheme.panelBorder} p-6 shadow-2xl`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://lh3.googleusercontent.com/d/${encodeURIComponent(book.id)}=w320`}
                  alt={book.title}
                  referrerPolicy="no-referrer"
                  className="h-28 w-20 rounded-xl border border-amber-200/20 object-cover shadow-lg"
                />
                <div>
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${bookTheme.badgeBg} ${bookTheme.badgeText}`}
                  >
                    Book Theme: {bookTheme.name}
                  </span>
                  <h2 className="mt-2 font-serif text-xl font-bold text-amber-50">
                    {book.title}
                  </h2>
                  <p className="mt-1 text-xs text-amber-200/75">
                    {book.category} • {book.language}
                    {numPages > 0 ? ` • ${numPages} Pages` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAbout(false)}
                className="rounded-full p-1.5 text-amber-200/75 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-black/45 p-4 text-xs sm:text-sm leading-relaxed text-amber-100/85">
              <p className="font-semibold text-amber-200 mb-1">
                About This Book
              </p>
              <p>{bookTheme.aboutSummary}</p>
              <p className="mt-2 text-xs text-amber-300/80">
                {bookTheme.readingFocusHint}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-white/10 pt-3 text-xs text-amber-200/80">
                <span>
                  Owner: <strong className="text-amber-50">Sajal Srivastava</strong>
                </span>
                <a
                  href="tel:8808987671"
                  className="inline-flex items-center gap-1 text-amber-300 hover:underline"
                >
                  <Phone className="h-3 w-3" /> 8808987671
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header (hidden in Focus Zoom Mode) */}
      {!focusMode && (
        <header className="sticky top-0 z-30 border-b border-amber-200/10 bg-[#0d0906]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <Link
                href="/"
                onClick={() => {
                  stopSpeech();
                  stopAmbientMusic();
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200/20 bg-black/45 px-2.5 py-1.5 text-xs font-medium text-amber-100 hover:border-amber-300/45"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">Library</span>
              </Link>
              <div className="min-w-0">
                <h1 className="truncate max-w-[140px] sm:max-w-sm md:max-w-md font-serif text-sm sm:text-lg font-bold text-amber-50">
                  {book.title}
                </h1>
                <p className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-amber-300/75">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: bookTheme.accentHex }}
                  />
                  <span className="truncate">{bookTheme.name}</span>
                  <span className="hidden sm:inline">•</span>
                  <span className="hidden sm:inline-flex items-center gap-1 text-emerald-300/85">
                    <Lock className="h-2.5 w-2.5" />
                    Protected RTL
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setShowAbout(true)}
                className={`inline-flex items-center gap-1 rounded-full border ${bookTheme.panelBorder} ${bookTheme.badgeBg} px-2.5 py-1.5 text-xs font-medium ${bookTheme.badgeText} hover:brightness-110`}
              >
                <Info className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">About</span>
              </button>

              {/* Continuous Ambient Reading Music Toggle */}
              <button
                type="button"
                onClick={toggleMusic}
                title={musicEnabled ? 'Stop reading music' : 'Play continuous reading music'}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-medium transition ${
                  musicEnabled
                    ? 'border-amber-400 bg-amber-400 text-stone-950 shadow-sm'
                    : 'border-amber-200/15 bg-black/45 text-amber-100 hover:border-amber-300/40'
                }`}
              >
                <Music className="h-3.5 w-3.5" />
                <span className="hidden md:inline">
                  {musicEnabled ? 'Music ON' : 'Music'}
                </span>
              </button>

              {/* Page-Turn Sound Toggle */}
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  setSoundEnabled((s) => !s);
                }}
                title={soundEnabled ? 'Mute page sound' : 'Enable page sound'}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs transition ${
                  soundEnabled
                    ? 'border-amber-300/35 bg-amber-500/15 text-amber-200'
                    : 'border-amber-200/15 bg-black/45 text-amber-200/60'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
              </button>

              {/* Fast Talk-to-Speech Button */}
              <button
                type="button"
                onClick={toggleSpeakPage}
                title="Listen to this page (Talk-to-Speech)"
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-medium transition ${
                  speaking
                    ? 'border-emerald-400 bg-emerald-400 text-stone-950'
                    : 'border-amber-200/15 bg-black/45 text-amber-100 hover:border-amber-300/40'
                }`}
              >
                <Speech className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {speaking ? 'Stop' : 'Listen'}
                </span>
              </button>

              <div className="hidden md:flex items-center rounded-full border border-amber-200/15 bg-black/50 p-0.5">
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

              <button
                type="button"
                onClick={() => setFocusMode(true)}
                style={{ backgroundColor: bookTheme.accentHex }}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-stone-950 shadow-md hover:brightness-110"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Focus Zoom</span>
              </button>
            </div>
          </div>

          <div className="h-0.5 w-full bg-amber-950/60">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${progressPct}%`,
                backgroundColor: bookTheme.accentHex,
              }}
            />
          </div>
        </header>
      )}

      {ttsNotice && (
        <div className="fixed top-16 left-1/2 z-40 -translate-x-1/2 rounded-full border border-amber-300/35 bg-[#1a110a]/95 px-4 py-2 text-xs text-amber-100 shadow-xl">
          {ttsNotice}
        </div>
      )}

      {/* Main RTL Book Stage */}
      <main
        onWheel={handleWheel}
        className={`relative z-10 flex-1 flex flex-col justify-center ${
          focusMode ? 'px-1 py-2' : 'mx-auto w-full max-w-6xl px-2 py-3 sm:px-6'
        }`}
      >
        {loadError ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-red-400/25 bg-[#160c0a]/92 p-8 text-center">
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
          <div className="mx-auto max-w-xl rounded-3xl border border-amber-200/15 bg-[#120c08]/92 p-6 sm:p-8 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://lh3.googleusercontent.com/d/${encodeURIComponent(book.id)}=w320`}
              alt={book.title}
              referrerPolicy="no-referrer"
              className="mx-auto mb-3 h-32 w-24 rounded-xl border border-amber-200/20 object-cover shadow-xl"
            />
            <BookLoader
              title={book.title}
              subtitle={`Loading in ${bookTheme.name} theme...`}
              progress={loadingProgress}
            />
          </div>
        ) : (
          <div className="relative flex flex-col items-center w-full">
            {!focusMode && (
              <div className="mb-2 flex items-center gap-2 text-[11px] text-amber-200/70">
                <span>← Swipe right-to-left or scroll to turn pages</span>
              </div>
            )}

            <div
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className="relative flex w-full items-center justify-center touch-pan-y"
            >
              {currentPage < numPages && (
                <button
                  type="button"
                  aria-label="Turn to next page"
                  onClick={() => {
                    unlockAudio();
                    goToPage(currentPage + 1);
                  }}
                  className="absolute top-1/2 left-1 sm:left-3 z-20 -translate-y-1/2 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-amber-200/25 bg-black/65 text-amber-100 transition active:scale-90 hover:border-amber-400/70"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              {currentPage > 1 && (
                <button
                  type="button"
                  aria-label="Turn to previous page"
                  onClick={() => {
                    unlockAudio();
                    goToPage(currentPage - 1);
                  }}
                  className="absolute top-1/2 right-1 sm:right-3 z-20 -translate-y-1/2 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-amber-200/25 bg-black/65 text-amber-100 transition active:scale-90 hover:border-amber-400/70"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}

              <div
                style={{
                  transform:
                    dragOffsetX !== 0
                      ? `translateX(${dragOffsetX}px)`
                      : undefined,
                }}
                className={`relative flex max-w-full items-center justify-center rounded-xl sm:rounded-2xl border ${bookTheme.panelBorder} bg-[#16100b]/95 p-1.5 sm:p-3 shadow-2xl shadow-black/80 transition-transform duration-150 ${
                  zoom > 1.05 ? 'overflow-auto max-h-[78dvh]' : 'overflow-hidden'
                }`}
              >
                {turnAnim && (
                  <div
                    key={turnAnim.key}
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-1.5 sm:inset-3 z-20 rounded-lg border border-amber-300/35 bg-gradient-to-l from-[#f7ebd4]/95 via-[#efe0c2]/95 to-[#d6be93]/95 ${
                      turnAnim.dir === 'next'
                        ? 'bookish-turn-leaf-next'
                        : 'bookish-turn-leaf-prev'
                    }`}
                  />
                )}

                {!pageRendered && (
                  <div className="flex h-[54dvh] w-[76vw] max-w-[520px] flex-col items-center justify-center gap-3 text-xs text-amber-200/70">
                    <div className="bookish-loader-book scale-75" aria-hidden="true">
                      <div className="bookish-loader-page" />
                      <div className="bookish-loader-page" />
                    </div>
                    <span>Turning to page {currentPage}...</span>
                  </div>
                )}

                <div className={`relative ${pageRendered ? 'block' : 'hidden'}`}>
                  <canvas
                    ref={canvasRef}
                    style={{ filter: THEME_FILTER[theme] }}
                    className="block rounded-lg transition-[filter] duration-300"
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/25 to-transparent"
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-16 overflow-hidden opacity-[0.06]"
                  >
                    <span className="-rotate-24 whitespace-nowrap font-serif text-base sm:text-2xl font-bold tracking-[0.28em] text-amber-900">
                      BOOKISH • SAJAL SRIVASTAVA
                    </span>
                    <span className="-rotate-24 whitespace-nowrap font-serif text-base sm:text-2xl font-bold tracking-[0.28em] text-amber-900">
                      PROTECTED • NO SCREENSHOT
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Controls Pill (Focus Zoom + Music + TTS + Page) */}
            <div
              className={`mt-3 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-amber-200/20 bg-[#120b07]/92 px-3 py-1.5 shadow-2xl ${
                focusMode ? 'sticky bottom-3 z-30' : ''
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

              <span className="min-w-[42px] text-center text-xs font-semibold text-amber-100">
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

              <span className="px-1 text-xs font-medium text-amber-100">
                Page {currentPage}/{numPages}
              </span>

              {focusMode && (
                <>
                  <span className="h-4 w-px bg-amber-200/15" />
                  <button
                    type="button"
                    onClick={toggleMusic}
                    className={`rounded-full p-1.5 ${
                      musicEnabled ? 'bg-amber-400 text-stone-950' : 'text-amber-200'
                    }`}
                    title="Toggle reading music"
                  >
                    <Music className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={toggleSpeakPage}
                    className={`rounded-full p-1.5 ${
                      speaking ? 'bg-emerald-400 text-stone-950' : 'text-amber-200'
                    }`}
                    title="Talk-to-Speech"
                  >
                    <Speech className="h-3.5 w-3.5" />
                  </button>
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
                    className="rounded-full border border-amber-200/20 px-2.5 py-1 text-[11px] text-amber-100"
                  >
                    {theme}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFocusMode(false)}
                    style={{ backgroundColor: bookTheme.accentHex }}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-stone-950"
                  >
                    <Minimize2 className="h-3.5 w-3.5" />
                    Exit Focus
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Inline Per-Book About Card + Related Books (hidden in Focus Mode) */}
        {!focusMode && (
          <section className="mt-10 space-y-8 border-t border-amber-200/10 pt-7 px-1">
            <div
              className={`rounded-2xl border ${bookTheme.panelBorder} bg-[#130c08]/88 p-5 sm:p-6`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-semibold ${bookTheme.badgeBg} ${bookTheme.badgeText}`}
                >
                  {bookTheme.name} Theme • About This Book
                </span>
                <span className="text-xs text-amber-300/75">
                  Curated by Sajal Srivastava • 8808987671
                </span>
              </div>
              <p className="mt-3 text-xs sm:text-sm leading-relaxed text-amber-100/85">
                {bookTheme.aboutSummary}
              </p>
            </div>

            {relatedBooks.length > 0 && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-amber-50">
                    More Books in This Shelf
                  </h3>
                  <Link
                    href="/#contact-section"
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
                      className="group rounded-xl border border-amber-200/15 bg-[#140e0a]/90 p-2 transition hover:-translate-y-1 hover:border-amber-300/45"
                    >
                      <div className="aspect-[2/3] overflow-hidden rounded-lg bg-[#1b120c]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`https://lh3.googleusercontent.com/d/${encodeURIComponent(rel.id)}=w320`}
                          alt={rel.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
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
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
