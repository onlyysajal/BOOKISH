'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Eye,
  EyeOff,
  Lock,
  RotateCcw,
  ShieldAlert,
  ZoomIn,
  ZoomOut,
  Sun,
  Moon,
  ScrollText,
} from 'lucide-react';
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import type { Book } from '@/lib/books';
import LibraryScene from '@/components/three/LibraryScene';
import BookOpenAnimation from '@/components/three/BookOpenAnimation';

type ReadTheme = 'ivory' | 'sepia' | 'midnight';

interface ScrollBookReaderProps {
  book: Book;
  relatedBooks: Book[];
  skipInitialAnimation?: boolean;
}

interface PdfPageCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  zoom: number;
  theme: ReadTheme;
  onVisible: (pageNumber: number) => void;
}

const THEME_FILTER: Record<ReadTheme, string> = {
  ivory: 'brightness(0.98) contrast(1.02)',
  sepia: 'sepia(0.38) brightness(0.94) contrast(0.98)',
  midnight: 'invert(0.9) hue-rotate(180deg) brightness(0.92) contrast(1.04)',
};

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  zoom,
  theme,
  onVisible,
}: PdfPageCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inRange, setInRange] = useState(pageNumber <= 3);
  const [rendered, setRendered] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(1.414);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const renderObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInRange(entry.isIntersecting);
        }
      },
      { rootMargin: '900px 0px' }
    );

    const activeObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            onVisible(pageNumber);
          }
        }
      },
      { threshold: 0.45 }
    );

    renderObserver.observe(el);
    activeObserver.observe(el);

    return () => {
      renderObserver.disconnect();
      activeObserver.disconnect();
    };
  }, [pageNumber, onVisible]);

  useEffect(() => {
    if (!inRange) return;
    let cancelled = false;
    let renderTask: RenderTask | null = null;

    const renderPage = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        setAspectRatio(baseViewport.height / baseViewport.width);

        const targetWidth = Math.min(860, window.innerWidth - 36) * zoom;
        const scale = targetWidth / baseViewport.width;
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
        // Ignore cancelled renders on fast scrolling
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
  }, [pdfDoc, pageNumber, zoom, inRange]);

  return (
    <div
      ref={wrapperRef}
      style={{
        minHeight: rendered ? undefined : `${Math.round(520 * aspectRatio)}px`,
      }}
      className="relative mx-auto flex w-full max-w-[960px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-amber-200/15 bg-[#17110c]/90 p-2 sm:p-4 shadow-2xl shadow-black/60"
    >
      {!rendered && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-amber-200/50">
          Rendering page {pageNumber}...
        </div>
      )}

      <div className="relative overflow-hidden rounded-lg">
        <canvas
          ref={canvasRef}
          style={{ filter: THEME_FILTER[theme] }}
          className="block max-w-full rounded-lg transition-[filter] duration-300"
        />

        {/* Subtle non-interactive anti-capture watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-[0.06]"
        >
          <span className="-rotate-24 whitespace-nowrap font-serif text-xl sm:text-3xl font-bold tracking-[0.35em] text-amber-900">
            BOOKISH • READ ONLY
          </span>
        </div>
      </div>

      <span className="mt-2 text-[11px] tracking-widest text-amber-200/45 uppercase">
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
  const [readMode, setReadMode] = useState(true);
  const [theme, setTheme] = useState<ReadTheme>('sepia');
  const [zoom, setZoom] = useState(1);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Anti-screenshot privacy shield
  const [privacyShield, setPrivacyShield] = useState(false);
  const [shieldNotice, setShieldNotice] = useState<string | null>(null);
  const shieldTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
          'Screenshots, saving, and printing are disabled in BOOKISH Read Mode.'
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
    };
  }, [triggerTemporaryShield]);

  // Load PDF document via ephemeral token + HTTP Range streaming
  useEffect(() => {
    let active = true;
    let loadingTask: PDFDocumentLoadingTask | null = null;

    const loadBook = async () => {
      try {
        setLoadError(null);
        setLoadingProgress(5);

        const tokenRes = await fetch(`/api/read/${encodeURIComponent(book.id)}`, {
          method: 'POST',
          cache: 'no-store',
        });
        if (!tokenRes.ok) {
          throw new Error('Could not authorize reader session');
        }
        const { token } = (await tokenRes.json()) as { token: string };

        const pdfjs = await import('pdfjs-dist');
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

  const handlePageVisible = useCallback((pageNum: number) => {
    setCurrentPage(pageNum);
  }, []);

  const progressPct =
    numPages > 0 ? Math.min(100, Math.round((currentPage / numPages) * 100)) : 0;

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className="bookish-protected-reader relative min-h-screen flex flex-col"
    >
      <LibraryScene dimmed={readMode} />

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

      {/* Sticky Reader Toolbar */}
      <header
        className={`sticky top-0 z-30 border-b border-amber-200/10 transition-all duration-300 ${
          readMode
            ? 'bg-[#0b0806]/92 backdrop-blur-xl'
            : 'bg-[#140d09]/80 backdrop-blur-lg'
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200/20 bg-black/40 px-3 py-1.5 text-xs font-medium text-amber-100 hover:border-amber-300/45 hover:bg-amber-950/50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Library
            </Link>
            <div className="min-w-0">
              <h1 className="truncate font-serif text-base sm:text-lg font-bold text-amber-50">
                {book.title}
              </h1>
              <p className="flex items-center gap-2 text-[11px] text-amber-300/70">
                <span>{book.category}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 text-emerald-300/85">
                  <Lock className="h-3 w-3" />
                  Scroll-Only • No Download
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Page indicator */}
            {numPages > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-black/45 px-3 py-1.5 text-xs text-amber-100">
                <ScrollText className="h-3.5 w-3.5 text-amber-300" />
                Page {currentPage} / {numPages}
              </span>
            )}

            {/* Theme switcher */}
            <div className="flex items-center rounded-full border border-amber-200/15 bg-black/45 p-0.5">
              <button
                type="button"
                onClick={() => setTheme('ivory')}
                title="Ivory Paper"
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  theme === 'ivory'
                    ? 'bg-amber-100 text-stone-950'
                    : 'text-amber-200/75 hover:text-amber-50'
                }`}
              >
                <Sun className="inline h-3 w-3 mr-1" />
                Day
              </button>
              <button
                type="button"
                onClick={() => setTheme('sepia')}
                title="Warm Parchment"
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  theme === 'sepia'
                    ? 'bg-amber-400 text-stone-950'
                    : 'text-amber-200/75 hover:text-amber-50'
                }`}
              >
                Sepia
              </button>
              <button
                type="button"
                onClick={() => setTheme('midnight')}
                title="Midnight Ink"
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  theme === 'midnight'
                    ? 'bg-indigo-400 text-stone-950'
                    : 'text-amber-200/75 hover:text-amber-50'
                }`}
              >
                <Moon className="inline h-3 w-3 mr-1" />
                Night
              </button>
            </div>

            {/* Zoom */}
            <div className="flex items-center gap-1 rounded-full border border-amber-200/15 bg-black/45 px-2 py-1">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))}
                className="rounded-full p-1 text-amber-200 hover:bg-amber-500/20"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[38px] text-center text-[11px] text-amber-100">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}
                className="rounded-full p-1 text-amber-200 hover:bg-amber-500/20"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Read Mode Toggle */}
            <button
              type="button"
              onClick={() => setReadMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                readMode
                  ? 'border-amber-400 bg-amber-400 text-stone-950'
                  : 'border-amber-200/20 bg-black/45 text-amber-100 hover:border-amber-300/40'
              }`}
            >
              {readMode ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Read Mode
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Library View
                </>
              )}
            </button>

            {/* Replay 3D Open Animation */}
            <button
              type="button"
              onClick={() => setShowOpeningAnim(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/20 bg-black/45 px-3 py-1.5 text-xs text-amber-100 hover:border-amber-300/45"
            >
              <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">3D Open</span>
            </button>
          </div>
        </div>

        {/* Reading scroll progress bar */}
        <div className="h-0.5 w-full bg-amber-950/60">
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Scroll-Only Vertical Reading Stream */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-3 py-8 sm:px-6">
        {!readMode && (
          <div className="mb-8 flex flex-col sm:flex-row items-center gap-6 rounded-3xl border border-amber-200/15 bg-[#140d09]/85 p-6 backdrop-blur-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/cover/${encodeURIComponent(book.id)}`}
              alt={book.title}
              draggable={false}
              className="h-44 w-32 shrink-0 rounded-xl border border-amber-200/20 object-cover shadow-xl"
            />
            <div className="text-center sm:text-left">
              <span className="inline-block rounded-full border border-amber-300/25 bg-amber-500/10 px-3 py-0.5 text-xs text-amber-200">
                {book.category} • {book.language}
              </span>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-bold text-amber-50">
                {book.title}
              </h2>
              <p className="mt-2 text-sm text-amber-100/75">
                Scroll down continuously to read this volume. Downloads,
                printing, and screenshots are disabled.
              </p>
            </div>
          </div>
        )}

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
          <div className="mx-auto max-w-xl rounded-3xl border border-amber-200/15 bg-[#140d09]/85 p-10 text-center backdrop-blur-xl">
            <BookOpen className="mx-auto h-9 w-9 animate-pulse text-amber-300" />
            <p className="mt-4 font-serif text-2xl text-amber-50">
              Preparing Pages for Scroll Reading...
            </p>
            <p className="mt-2 text-xs text-amber-200/70">
              Streaming securely in Read Mode ({loadingProgress}%)
            </p>
            <div className="mx-auto mt-5 h-2 w-64 overflow-hidden rounded-full bg-black/50">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-300"
                style={{ width: `${Math.max(8, loadingProgress)}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="text-center text-xs tracking-wider text-amber-200/65 uppercase">
              Scroll down to read all {numPages} pages • Read-only canvas stream
            </div>

            {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNo) => (
              <PdfPageCanvas
                key={pageNo}
                pdfDoc={pdfDoc}
                pageNumber={pageNo}
                zoom={zoom}
                theme={theme}
                onVisible={handlePageVisible}
              />
            ))}
          </div>
        )}

        {/* Related Books */}
        {relatedBooks.length > 0 && (
          <section className="mt-16 border-t border-amber-200/10 pt-10">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="font-serif text-2xl font-bold text-amber-50">
                More Books in This Shelf
              </h3>
              <Link
                href="/#request-book"
                className="text-xs font-medium text-amber-300 hover:underline"
              >
                Request a book →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6">
              {relatedBooks.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/books/${rel.slug}`}
                  className="group rounded-2xl border border-amber-200/15 bg-[#140e0a]/80 p-2 backdrop-blur-md transition hover:-translate-y-1 hover:border-amber-300/45"
                >
                  <div className="aspect-[3/4.2] overflow-hidden rounded-xl bg-[#1b120c]">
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
