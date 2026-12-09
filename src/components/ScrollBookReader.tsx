'use client';

import { Suspense, useEffect, useRef, useState, useCallback, useMemo, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  Info,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  Music,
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
import { MangaBurnExitAnimation } from '@/components/MangaBurnExitAnimation';
import { MangaMistLoader } from '@/components/MangaMistLoader';
import BookLoader from '@/components/BookLoader';
import {
  getEmptyArraySnapshot,
  getFavoritesSnapshot,
  getProgressSnapshot,
  saveReadingProgress,
  subscribeReaderStorage,
  toggleFavoriteBook,
  type ReadingProgressEntry,
} from '@/lib/reader-storage';

const LibraryScene = dynamic(() => import('@/components/three/LibraryScene'), {
  ssr: false,
});
import {
  playPageTurnSound,
  setAmbientMusicDucked,
  startAmbientMusic,
  stopAmbientMusic,
  unlockAudio,
} from '@/lib/page-sound';
import {
  cleanPdfTextForSpeech,
  extractAccuratePageText,
  pickClearVoice,
  splitIntoClearSentences,
} from '@/lib/tts-helper';
import {
  addCachedSpan,
  ensureBookToken,
  ensureMangaBootLoaded,
  getBookChunkSize,
  getCachedSlice,
} from '@/lib/manga-preload';

type ReadTheme = 'ivory' | 'sepia' | 'midnight';

interface ScrollBookReaderProps {
  book: Book;
  relatedBooks: Book[];
  skipInitialAnimation?: boolean;
}

const THEME_FILTER: Record<ReadTheme, string> = {
  ivory: 'brightness(1.01) contrast(1.14)',
  sepia: 'sepia(0.24) brightness(0.98) contrast(1.14)',
  midnight: 'invert(0.92) hue-rotate(180deg) brightness(0.98) contrast(1.16)',
};

export default function ScrollBookReader({
  book,
  relatedBooks,
}: ScrollBookReaderProps) {
  const router = useRouter();
  const bookTheme = useMemo(() => getBookTheme(book), [book]);

  const [exitingManga, setExitingManga] = useState(false);
  const [mistDismissed, setMistDismissed] = useState(false);
  const hasFirstPaintRef = useRef(false);
  const handleMistComplete = useCallback(() => setMistDismissed(true), []);
  const mangaExitNavigatedRef = useRef(false);
  const handleExitMangaComplete = useCallback(() => {
    if (mangaExitNavigatedRef.current) return;
    mangaExitNavigatedRef.current = true;
    router.push('/manga');
  }, [router]);

  const rawFavs = useSyncExternalStore(
    subscribeReaderStorage,
    getFavoritesSnapshot,
    getEmptyArraySnapshot
  );
  const isFavorite = useMemo(() => {
    try {
      const ids = JSON.parse(rawFavs) as string[];
      return Array.isArray(ids) && ids.includes(book.id);
    } catch {
      return false;
    }
  }, [rawFavs, book.id]);
  const [focusMode, setFocusMode] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [theme, setTheme] = useState<ReadTheme>(
    book.category === 'Anime & Manga' ? 'ivory' : 'sepia'
  );
  const [zoom, setZoom] = useState(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(false);

  // Talk-to-Speech state
  const [speaking, setSpeaking] = useState(false);
  const [speechRate, setSpeechRate] = useState(0.92);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [currentSpokenLine, setCurrentSpokenLine] = useState<string | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasFirstPaint, setHasFirstPaint] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(20);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [viewportEpoch, setViewportEpoch] = useState(0);

  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [livePinchScale, setLivePinchScale] = useState(1);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const pinchRef = useRef<{ dist: number; startZoom: number; pendingZoom: number } | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [turnAnim, setTurnAnim] = useState<{
    key: number;
    dir: 'next' | 'prev';
  } | null>(null);

  const [privacyShield, setPrivacyShield] = useState(false);
  const [shieldNotice, setShieldNotice] = useState<string | null>(null);
  const shieldTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mangaBgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderedCacheRef = useRef<
    Map<string, { canvas: HTMLCanvasElement; widthPx: number; heightPx: number }>
  >(new Map());
  const [mangaBgReady, setMangaBgReady] = useState(false);
  const [mangaBgImgSrc, setMangaBgImgSrc] = useState(
    book.coverUrl ||
      (book.localPath
        ? `/api/cover/${encodeURIComponent(book.id)}`
        : `https://lh3.googleusercontent.com/d/${encodeURIComponent(book.id)}=w800`)
  );
  const isManga = book.category === 'Anime & Manga';
  const pageTextCacheRef = useRef<Map<number, ReturnType<typeof cleanPdfTextForSpeech>>>(
    new Map()
  );
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const startSpeakingPageRef = useRef<((pageNum: number) => Promise<void>) | null>(null);
  const ttsActiveRef = useRef(false);
  const wheelLockRef = useRef(0);
  const turnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const enterFocusMode = useCallback(() => {
    setFocusMode(true);
    try {
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) {
          el.requestFullscreen().catch(() => {});
        } else if (el.webkitRequestFullscreen) {
          el.webkitRequestFullscreen();
        }
      }
    } catch {
      // iOS Safari fallback uses fixed inset-0 h-[100dvh] w-screen full screen
    }
  }, []);

  const exitFocusMode = useCallback(() => {
    setFocusMode(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore fullscreen exit errors
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        // Trigger crisp resize re-fit when returning from native fullscreen
        setViewportEpoch((n) => n + 1);
      } else {
        setViewportEpoch((n) => n + 1);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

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

  // Load browser speech voices cleanly
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      voicesRef.current = list;
      setAvailableVoices(list);
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, []);

  // Stop ambient music & TTS cleanly on unmount (no exit animation!)
  useEffect(() => {
    return () => {
      ttsActiveRef.current = false;
      stopAmbientMusic();
      if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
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
          'Screenshots, saving, and printing are disabled in BHIKMANGA Reader.'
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

  // Resize listener for phone/tablet rotation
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

  // Fast parallel PDF loading: reuses pre-warmed boot bundle + length so PDF.js skips blind GETs!
  useEffect(() => {
    let active = true;
    let loadingTask: PDFDocumentLoadingTask | null = null;
    const rangeAbort = new AbortController();

    const loadBook = async () => {
      try {
        setLoadError(null);
        setLoadingProgress(25);

        const [auth, pdfjs] = await Promise.all([
          isManga
            ? ensureMangaBootLoaded(book.id, book.localSize)
            : ensureBookToken(book.id, book.localSize),
          import('pdfjs-dist'),
        ]);

        if (!active) return;
        if (!auth?.token) {
          throw new Error('Could not authorize reader session');
        }
        const token = auth.token;
        const size = auth.size || book.localSize;
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        // Single-shot fast load for books <= 3.8 MB (zero Range round-trips!)
        if (size && size > 0 && size <= 3_800_000) {
          setLoadingProgress(55);
          const directRes = await fetch(`/api/read/${encodeURIComponent(book.id)}`, {
            headers: { 'x-bookish-token': token },
            cache: 'no-store',
          });
          if (!directRes.ok) {
            throw new Error('Could not load book pages');
          }
          const buf = await directRes.arrayBuffer();
          if (!active) return;
          setLoadingProgress(90);
          loadingTask = pdfjs.getDocument({
            data: new Uint8Array(buf),
          });
        } else if (isManga && size && size > 0) {
          // Pre-seeded sparse transport: boot pack + Page 1 slices resolve from RAM in 0ms
          const rangeTransport = new pdfjs.PDFDataRangeTransport(size, null);
          rangeTransport.requestDataRange = (begin: number, end: number) => {
            if (!active) return;
            const cached = getCachedSlice(book.id, begin, end);
            if (cached) {
              rangeTransport.onDataRange(begin, cached);
              return;
            }
            fetch(`/api/read/${encodeURIComponent(book.id)}`, {
              headers: {
                'x-bookish-token': token,
                Range: `bytes=${begin}-${end - 1}`,
              },
              signal: rangeAbort.signal,
            })
              .then(async (res) => {
                if (!res.ok && res.status !== 206) {
                  throw new Error(`HTTP ${res.status}`);
                }
                const arr = new Uint8Array(await res.arrayBuffer());
                addCachedSpan(book.id, begin, arr);
                if (active) {
                  rangeTransport.onDataRange(begin, arr);
                }
              })
              .catch(() => {
                if (active) {
                  try {
                    rangeTransport.onDataRange(begin, new Uint8Array(0));
                  } catch {}
                }
              });
          };

          loadingTask = pdfjs.getDocument({
            range: rangeTransport,
            rangeChunkSize: getBookChunkSize(
              book.id,
              book.localPath ? 16384 : 262144
            ),
            disableAutoFetch: true,
            disableStream: true,
          });
        } else {
          loadingTask = pdfjs.getDocument({
            url: `/api/read/${encodeURIComponent(book.id)}`,
            httpHeaders: {
              'x-bookish-token': token,
            },
            rangeChunkSize: isManga ? 262144 : 524288,
            disableAutoFetch: true,
            disableStream: true,
          });
        }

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
        try {
          const prog = JSON.parse(getProgressSnapshot()) as Record<string, ReadingProgressEntry>;
          const saved = prog[book.id];
          if (saved && saved.page > 1 && saved.page <= doc.numPages) {
            setCurrentPage(saved.page);
          }
        } catch {}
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
      rangeAbort.abort();
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [book.id, book.localPath, book.localSize, isManga]);

  // Double-buffered offscreen canvas rendering + pre-rendered next page cache -> instantaneous turns!
  useEffect(() => {
    if (!pdfDoc) return;
    let cancelled = false;
    let activeRenderTask: RenderTask | null = null;
    let prefetchRenderTask: RenderTask | null = null;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;

    const makeCacheKey = (pageNum: number) =>
      `${book.id}:${pageNum}:${Math.round(zoom * 100)}:${focusMode ? 1 : 0}:${viewportEpoch}`;

    const paintCachedToStage = (
      targetCanvas: HTMLCanvasElement,
      entry: { canvas: HTMLCanvasElement; widthPx: number; heightPx: number },
      pageNum: number
    ) => {
      targetCanvas.width = entry.canvas.width;
      targetCanvas.height = entry.canvas.height;
      targetCanvas.style.width = `${entry.widthPx}px`;
      targetCanvas.style.height = `${entry.heightPx}px`;
      const ctx = targetCanvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(entry.canvas, 0, 0);
      }
      hasFirstPaintRef.current = true;
      setHasFirstPaint(true);

      if (isManga && pageNum === 1 && mangaBgCanvasRef.current) {
        const bgCanvas = mangaBgCanvasRef.current;
        bgCanvas.width = Math.min(640, entry.canvas.width);
        bgCanvas.height = Math.round(
          (entry.canvas.height / Math.max(1, entry.canvas.width)) * bgCanvas.width
        );
        const bgCtx = bgCanvas.getContext('2d');
        if (bgCtx) {
          bgCtx.drawImage(entry.canvas, 0, 0, bgCanvas.width, bgCanvas.height);
          setMangaBgReady(true);
        }
      }
    };

    const renderPageToBuffer = async (pageNum: number, isPrefetch: boolean) => {
      const page = await pdfDoc.getPage(pageNum);
      if (cancelled) return null;

      const isMobile = window.innerWidth < 768;
      const baseViewport = page.getViewport({ scale: 1 });
      const maxStageW = focusMode
        ? window.innerWidth - 10
        : Math.min(820, window.innerWidth - 28);
      const maxStageH = focusMode
        ? window.innerHeight - 64
        : Math.max(420, window.innerHeight - 205);

      const baseScale = Math.min(
        maxStageW / baseViewport.width,
        maxStageH / baseViewport.height
      );
      const scale = Math.max(0.45, baseScale * zoom);
      const viewport = page.getViewport({ scale });

      const rawDpr = window.devicePixelRatio || 1;
      const targetDpr = isManga
        ? Math.min(Math.max(rawDpr, 1.35), 2.0)
        : Math.min(Math.max(rawDpr, isMobile ? 1.85 : 1.65), 2.5);
      const maxDimCap = isManga ? 2200 : 2800;
      const safeDpr = Math.min(
        targetDpr,
        maxDimCap / Math.max(1, viewport.width),
        maxDimCap / Math.max(1, viewport.height)
      );
      const dpr = Math.max(1, safeDpr);

      const offscreen = document.createElement('canvas');
      offscreen.width = Math.floor(viewport.width * dpr);
      offscreen.height = Math.floor(viewport.height * dpr);

      const transform = dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined;
      const task = page.render({
        canvas: offscreen,
        viewport,
        transform,
        intent: 'display',
      });
      if (isPrefetch) prefetchRenderTask = task;
      else activeRenderTask = task;

      await task.promise;
      if (cancelled) return null;

      const entry = {
        canvas: offscreen,
        widthPx: Math.floor(viewport.width),
        heightPx: Math.floor(viewport.height),
      };
      const cache = renderedCacheRef.current;
      if (cache.size >= 4) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey) cache.delete(oldestKey);
      }
      cache.set(makeCacheKey(pageNum), entry);
      return { entry, page, baseViewport };
    };

    const renderActivePage = async () => {
      const targetCanvas = canvasRef.current;
      if (!targetCanvas) return;

      try {
        const key = makeCacheKey(currentPage);
        const cached = renderedCacheRef.current.get(key);
        let pageForText: Awaited<ReturnType<PDFDocumentProxy['getPage']>> | null = null;
        let baseHeight = 0;

        if (cached) {
          paintCachedToStage(targetCanvas, cached, currentPage);
        } else {
          const rendered = await renderPageToBuffer(currentPage, false);
          if (!rendered || cancelled) return;
          paintCachedToStage(targetCanvas, rendered.entry, currentPage);
          pageForText = rendered.page;
          baseHeight = rendered.baseViewport.height;
        }
        saveReadingProgress({
          bookId: book.id,
          slug: book.slug,
          title: book.title,
          page: currentPage,
          numPages: pdfDoc.numPages,
          updatedAt: Date.now(),
        });

        // Pre-render next page cleanly on idle so flipping forward feels instant
        idleTimer = setTimeout(async () => {
          if (cancelled) return;
          if (!isManga && pageForText && !pageTextCacheRef.current.has(currentPage)) {
            pageForText
              .getTextContent()
              .then((tc) => {
                const raw = extractAccuratePageText(
                  tc.items as Parameters<typeof extractAccuratePageText>[0],
                  baseHeight
                );
                pageTextCacheRef.current.set(currentPage, cleanPdfTextForSpeech(raw));
              })
              .catch(() => {});
          }
          const nextPageNum = currentPage + 1;
          if (nextPageNum <= pdfDoc.numPages) {
            const nextKey = makeCacheKey(nextPageNum);
            if (!renderedCacheRef.current.has(nextKey)) {
              try {
                await renderPageToBuffer(nextPageNum, true);
              } catch {
                // Ignore cancelled pre-render
              }
            }
          }
        }, 90);
      } catch {
        // Ignore cancelled renders on fast paging
      }
    };

    renderActivePage();

    return () => {
      cancelled = true;
      if (idleTimer) clearTimeout(idleTimer);
      try {
        activeRenderTask?.cancel();
      } catch {}
      try {
        prefetchRenderTask?.cancel();
      } catch {}
    };
  }, [book.id, book.slug, book.title, pdfDoc, currentPage, zoom, focusMode, viewportEpoch, isManga]);

  const stopSpeech = useCallback(() => {
    ttsActiveRef.current = false;
    setSpeaking(false);
    setCurrentSpokenLine(null);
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
      if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
      turnTimerRef.current = setTimeout(() => setTurnAnim(null), 400);

      if (soundEnabled) {
        playPageTurnSound(dir);
      }
      setCurrentPage(clamped);
      setDragOffsetX(0);
    },
    [numPages, currentPage, soundEnabled, stopSpeech]
  );

  // Voice commands from bottom-left AI Assistant ("turn the page", "next", "aage", etc.)
  useEffect(() => {
    const onVoiceCommand = (ev: Event) => {
      const detail = (ev as CustomEvent<{ action?: string }>).detail;
      if (!detail?.action) return;
      unlockAudio();
      switch (detail.action) {
        case 'next_page':
          goToPage(currentPage + 1);
          break;
        case 'prev_page':
          goToPage(currentPage - 1);
          break;
        case 'zoom_in':
          setZoom((z) => Math.min(2.8, +(z + 0.25).toFixed(2)));
          break;
        case 'zoom_out':
          setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)));
          break;
        case 'fullscreen':
          if (focusMode) exitFocusMode();
          else enterFocusMode();
          break;
        case 'tts_toggle':
          void startSpeakingPageRef.current?.(currentPage);
          break;
      }
    };

    window.addEventListener('bookish:voice-command', onVoiceCommand);
    return () => window.removeEventListener('bookish:voice-command', onVoiceCommand);
  }, [currentPage, focusMode, goToPage, enterFocusMode, exitFocusMode]);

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

  // Crystal-clear chunked Talk-to-Speech with smart voice selection, auto-page-turn & speed control
  const startSpeakingPage = useCallback(
    async (pageNum: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setTtsNotice('Talk-to-Speech is not supported on this browser.');
        return;
      }
      if (!pdfDoc) return;

      let parsed = pageTextCacheRef.current.get(pageNum);
      if (!parsed) {
        try {
          const page = await pdfDoc.getPage(pageNum);
          const vp = page.getViewport({ scale: 1 });
          const tc = await page.getTextContent();
          const raw = extractAccuratePageText(
            tc.items as Parameters<typeof extractAccuratePageText>[0],
            vp.height
          );
          parsed = cleanPdfTextForSpeech(raw);
          pageTextCacheRef.current.set(pageNum, parsed);
        } catch {
          parsed = { text: '', isHindi: false, isLikelyLegacyFont: false };
        }
      }

      if (!parsed.text) {
        ttsActiveRef.current = false;
        setSpeaking(false);
        setCurrentSpokenLine(null);
        setAmbientMusicDucked(false);
        setTtsNotice('This scanned page has no text layer for Talk-to-Speech.');
        setTimeout(() => setTtsNotice(null), 3500);
        return;
      }

      if (parsed.isLikelyLegacyFont) {
        ttsActiveRef.current = false;
        setSpeaking(false);
        setCurrentSpokenLine(null);
        setAmbientMusicDucked(false);
        setTtsNotice(
          'This older PDF uses legacy non-Unicode font encoding, so voice audio cannot read its text accurately.'
        );
        setTimeout(() => setTtsNotice(null), 4500);
        return;
      }

      const chunks = splitIntoClearSentences(parsed.text);
      if (chunks.length === 0) return;

      const voices =
        voicesRef.current.length > 0
          ? voicesRef.current
          : window.speechSynthesis.getVoices();
      const customVoice = selectedVoiceURI
        ? voices.find((v) => v.voiceURI === selectedVoiceURI) || null
        : null;
      const chosenVoice = customVoice || pickClearVoice(voices, parsed.isHindi);

      window.speechSynthesis.cancel();
      ttsActiveRef.current = true;
      setSpeaking(true);
      setAmbientMusicDucked(true);

      let idx = 0;

      const speakNext = () => {
        if (!ttsActiveRef.current) return;
        if (idx >= chunks.length) {
          // Smoothly auto-turn to the next page and continue reading!
          if (pageNum < numPages) {
            const nextP = pageNum + 1;
            setTurnAnim({ key: Date.now(), dir: 'next' });
            if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
            turnTimerRef.current = setTimeout(() => setTurnAnim(null), 400);
            if (soundEnabled) playPageTurnSound('next');
            setCurrentPage(nextP);
            startSpeakingPageRef.current?.(nextP);
          } else {
            ttsActiveRef.current = false;
            setSpeaking(false);
            setCurrentSpokenLine(null);
            setAmbientMusicDucked(false);
          }
          return;
        }

        const sentence = chunks[idx++];
        setCurrentSpokenLine(sentence);
        const utter = new SpeechSynthesisUtterance(sentence);
        if (chosenVoice) {
          utter.voice = chosenVoice;
          utter.lang = chosenVoice.lang;
        } else {
          utter.lang = parsed.isHindi ? 'hi-IN' : 'en-IN';
        }
        utter.rate = speechRate;
        utter.pitch = 1.0;
        utter.volume = 1.0;

        utter.onend = () => {
          if (ttsActiveRef.current) speakNext();
        };
        utter.onerror = () => {
          ttsActiveRef.current = false;
          setSpeaking(false);
          setCurrentSpokenLine(null);
          setAmbientMusicDucked(false);
        };
        window.speechSynthesis.speak(utter);
      };

      speakNext();
    },
    [pdfDoc, numPages, selectedVoiceURI, speechRate, soundEnabled]
  );

  useEffect(() => {
    startSpeakingPageRef.current = startSpeakingPage;
  }, [startSpeakingPage]);

  const toggleSpeakPage = useCallback(async () => {
    unlockAudio();
    setTtsNotice(null);
    if (speaking || ttsActiveRef.current) {
      stopSpeech();
      return;
    }
    await startSpeakingPage(currentPage);
  }, [speaking, stopSpeech, startSpeakingPage, currentPage]);

  // Prevent native browser viewport pinch-zoom while pinching inside the book stage
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const preventBrowserPinch = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
      }
    };
    el.addEventListener('touchmove', preventBrowserPinch, { passive: false });
    return () => el.removeEventListener('touchmove', preventBrowserPinch);
  }, []);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      unlockAudio();
      if (e.touches.length >= 3) {
        triggerTemporaryShield(
          'Multi-finger screenshot gesture is blocked in BHIKMANGA Protected Mode.'
        );
        touchStartRef.current = null;
        pinchRef.current = null;
        setLivePinchScale(1);
        return;
      }
      if (e.touches.length === 2) {
        touchStartRef.current = null;
        setDragOffsetX(0);
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy) || 1;
        pinchRef.current = { dist, startZoom: zoom, pendingZoom: zoom };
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
          'Multi-finger screenshot gesture is blocked in BHIKMANGA Protected Mode.'
        );
        return;
      }
      if (e.touches.length === 2 && pinchRef.current) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy) || 1;
        const ratio = dist / pinchRef.current.dist;
        const nextZoom = Math.max(
          0.75,
          Math.min(2.8, +(pinchRef.current.startZoom * ratio).toFixed(2))
        );
        pinchRef.current.pendingZoom = nextZoom;
        setLivePinchScale(nextZoom / zoom);
        return;
      }
      if (!touchStartRef.current || e.touches.length !== 1 || zoom > 1.05) {
        return;
      }
      const dx = e.touches[0].clientX - touchStartRef.current.x;
      const dy = e.touches[0].clientY - touchStartRef.current.y;
      if (Math.abs(dx) > Math.abs(dy)) {
        setDragOffsetX(Math.max(-65, Math.min(65, dx * 0.35)));
      }
    },
    [zoom, triggerTemporaryShield]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (pinchRef.current && e.touches.length < 2) {
        const finalZoom = pinchRef.current.pendingZoom;
        pinchRef.current = null;
        setLivePinchScale(1);
        setZoom(finalZoom);
        return;
      }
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
        setZoom((z) => Math.max(0.75, Math.min(2.8, +(z + delta).toFixed(2))));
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
        if (focusMode) exitFocusMode();
        else enterFocusMode();
      } else if (e.key === 'Escape') {
        if (showAbout) setShowAbout(false);
        else if (focusMode) exitFocusMode();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentPage, goToPage, focusMode, showAbout, enterFocusMode, exitFocusMode]);

  const progressPct =
    numPages > 0 ? Math.min(100, Math.round((currentPage / numPages) * 100)) : 0;

  return (
    <div
      onPointerDown={() => unlockAudio()}
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      style={
        focusMode
          ? isManga
            ? undefined
            : { backgroundColor: '#070504' }
          : { backgroundImage: bookTheme.bgGradient }
      }
      className={`bookish-protected-reader flex flex-col ${
        focusMode
          ? 'fixed inset-0 z-50 h-[100dvh] w-screen overflow-hidden'
          : 'relative min-h-[100dvh]'
      }`}
    >
      {isManga ? (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 overflow-hidden pointer-events-none bg-[#09050a]"
        >
          {/* Instant cover image backdrop while PDF Page 1 streams */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={mangaBgImgSrc}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => {
              const fallback = `/api/cover/${encodeURIComponent(book.id)}`;
              if (mangaBgImgSrc !== fallback) setMangaBgImgSrc(fallback);
            }}
            className={`h-full w-full object-cover scale-110 blur-xl transition-opacity duration-700 ${
              mangaBgReady ? 'opacity-0' : focusMode ? 'opacity-30' : 'opacity-48'
            }`}
          />
          {/* Actual Page 1 artwork of the opened manga volume */}
          <canvas
            ref={mangaBgCanvasRef}
            className={`absolute inset-0 h-full w-full object-cover scale-110 blur-xl transition-opacity duration-700 ${
              mangaBgReady ? (focusMode ? 'opacity-35' : 'opacity-55') : 'opacity-0'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/35 to-black/80" />
        </div>
      ) : (
        <Suspense fallback={null}>
          <LibraryScene dimmed={true} paused={focusMode} />
        </Suspense>
      )}

      {/* Manga-only lightweight "LOST IN MIST" loading screen while Page 1 streams */}
      {isManga && !mistDismissed && !hasFirstPaint && (
        <MangaMistLoader
          title={book.title}
          progress={loadingProgress}
          pdfReady={Boolean(pdfDoc) && hasFirstPaint}
          onComplete={handleMistComplete}
        />
      )}

      {/* Manga-only burning exit animation */}
      {exitingManga && (
        <MangaBurnExitAnimation
          title={book.title}
          onComplete={handleExitMangaComplete}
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
                  src={
                    book.coverUrl ||
                    (book.localPath
                      ? `/api/cover/${encodeURIComponent(book.id)}`
                      : `https://lh3.googleusercontent.com/d/${encodeURIComponent(book.id)}=w320`)
                  }
                  alt={book.title}
                  referrerPolicy="no-referrer"
                  className="h-28 w-20 rounded-xl border border-[#d4af7a]/25 object-cover shadow-lg"
                />
                <div>
                  <span className="inline-block rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                    {book.category}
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
                  Curated in <strong className="text-amber-50">BHIKMANGA Digital Library</strong>
                </span>
                <Link
                  href="/#request-book"
                  className="text-amber-300 hover:underline"
                >
                  Request another book →
                </Link>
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
              {isManga ? (
                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    stopSpeech();
                    stopAmbientMusic();
                    setExitingManga(true);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-indigo-400/35 bg-indigo-950/65 px-2.5 py-1.5 text-xs font-semibold text-indigo-100 hover:border-blue-400/65 transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden xs:inline">Manga</span>
                </button>
              ) : (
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
              )}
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
                onClick={() => toggleFavoriteBook(book.id)}
                title={isFavorite ? 'Saved in Favorites' : 'Save Bookmark'}
                aria-label={isFavorite ? 'Remove from favorites' : 'Save bookmark'}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-medium transition ${
                  isFavorite
                    ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                    : 'border-white/15 bg-black/45 text-amber-100 hover:border-[#d4af7a]/50'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => setShowAbout(true)}
                className={`inline-flex items-center gap-1 rounded-full border ${bookTheme.panelBorder} ${bookTheme.badgeBg} px-2.5 py-1.5 text-xs font-medium ${bookTheme.badgeText} hover:brightness-110`}
              >
                <Info className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">About</span>
              </button>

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

              <button
                type="button"
                onClick={toggleSpeakPage}
                title="Listen clearly to this page"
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

              <button
                type="button"
                onClick={() =>
                  setSpeechRate((r) => (r === 0.92 ? 1.05 : r === 1.05 ? 0.82 : 0.92))
                }
                title="Adjust voice clarity speed"
                className="hidden sm:inline-flex items-center rounded-full border border-amber-200/15 bg-black/45 px-2 py-1.5 text-[11px] font-medium text-amber-200 hover:border-amber-300/40"
              >
                {speechRate}x
              </button>

              {availableVoices.length > 0 && (
                <select
                  aria-label="Choose speech voice"
                  value={selectedVoiceURI}
                  onChange={(e) => setSelectedVoiceURI(e.target.value)}
                  className="hidden lg:inline-block max-w-[140px] truncate rounded-full border border-amber-200/15 bg-black/55 px-2.5 py-1.5 text-[11px] text-amber-100 focus:outline-none"
                >
                  <option value="">Auto Best Voice</option>
                  {availableVoices
                    .filter((v) => /^(hi|en)/i.test(v.lang))
                    .slice(0, 12)
                    .map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                </select>
              )}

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
                onClick={enterFocusMode}
                style={{ backgroundColor: bookTheme.accentHex }}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-stone-950 shadow-md hover:brightness-110"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Full Screen</span>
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
        <div className="fixed top-16 left-1/2 z-40 max-w-md -translate-x-1/2 rounded-2xl border border-amber-300/35 bg-[#1a110a]/95 px-4 py-2 text-center text-xs text-amber-100 shadow-xl">
          {ttsNotice}
        </div>
      )}

      {/* Live spoken-sentence caption when Listen is active for clarity */}
      {speaking && currentSpokenLine && (
        <div className="mx-auto mt-2 max-w-2xl px-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-black/70 px-4 py-1.5 text-xs text-emerald-100 shadow-lg">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="line-clamp-1">{currentSpokenLine}</span>
          </div>
        </div>
      )}

      {/* Main RTL Book Stage */}
      <main
        onWheel={handleWheel}
        className={`relative z-10 flex-1 flex flex-col justify-center ${
          focusMode
            ? 'h-full w-full px-1 py-1'
            : 'mx-auto w-full max-w-6xl px-2 py-3 sm:px-6'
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
                href={isManga ? '/manga' : '/'}
                className="rounded-full border border-amber-200/25 px-5 py-2 text-xs text-amber-100 hover:bg-amber-500/15"
              >
                {isManga ? 'Back to Manga' : 'Back to Library'}
              </Link>
            </div>
          </div>
        ) : !pdfDoc ? (
          isManga ? null : (
          <div className="mx-auto max-w-xl rounded-3xl border border-[#d4af7a]/20 bg-[#0b0e17]/92 p-6 sm:p-8 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                book.coverUrl ||
                (book.localPath
                  ? `/api/cover/${encodeURIComponent(book.id)}`
                  : `https://lh3.googleusercontent.com/d/${encodeURIComponent(book.id)}=w320`)
              }
              alt={book.title}
              referrerPolicy="no-referrer"
              className="mx-auto mb-3 h-32 w-24 rounded-xl border border-[#d4af7a]/25 object-cover shadow-xl"
            />
            <BookLoader
              title={book.title}
              subtitle="Opening BHIKMANGA reader..."
              progress={loadingProgress}
            />
          </div>
          )
        ) : (
          <div className="relative flex flex-col items-center w-full">
            {!focusMode && (
              <div className="mb-2 flex items-center gap-2 text-[11px] text-amber-200/70">
                <span>← Swipe right-to-left or scroll to turn pages</span>
              </div>
            )}

            <div
              ref={stageRef}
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
                    livePinchScale !== 1
                      ? `scale(${livePinchScale})`
                      : dragOffsetX !== 0
                        ? `translate3d(${dragOffsetX}px, 0, 0)`
                        : undefined,
                }}
                className={`relative flex max-w-full items-center justify-center rounded-xl sm:rounded-2xl border ${bookTheme.panelBorder} bg-[#16100b]/95 shadow-2xl shadow-black/80 transition-transform duration-150 ${
                  focusMode ? 'p-0.5 sm:p-1.5' : 'p-1.5 sm:p-3'
                } ${
                  zoom > 1.05
                    ? focusMode
                      ? 'overflow-auto max-h-[calc(100dvh-64px)] max-w-[calc(100vw-8px)]'
                      : 'overflow-auto max-h-[78dvh]'
                    : 'overflow-hidden'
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

                {!hasFirstPaint && (
                  <div className="flex h-[54dvh] w-[76vw] max-w-[520px] flex-col items-center justify-center gap-3 text-xs text-slate-400">
                    <div className="h-7 w-7 rounded-full border-2 border-[#d4af7a]/25 border-t-[#d4af7a] animate-spin" />
                    <span className="tracking-wide">Rendering page 1...</span>
                  </div>
                )}

                <div className={`relative ${hasFirstPaint ? 'block' : 'hidden'}`}>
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
                      BHIKMANGA • DIGITAL LIBRARY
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
                  setZoom((z) => Math.min(2.8, +(z + 0.15).toFixed(2)))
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
                    onClick={exitFocusMode}
                    style={{ backgroundColor: bookTheme.accentHex }}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-stone-950"
                  >
                    <Minimize2 className="h-3.5 w-3.5" />
                    Exit Fullscreen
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
                <span className="rounded-full bg-amber-500/15 px-3 py-0.5 text-xs font-semibold text-amber-200">
                  About This Book
                </span>
                <span className="text-xs text-amber-300/75">
                  BHIKMANGA Protected Reader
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
                      className="group rounded-xl border border-amber-200/15 bg-[#140e0a]/90 p-2 transition hover:-translate-y-1 hover:border-amber-300/45"
                    >
                      <div className="aspect-[2/3] overflow-hidden rounded-lg bg-[#1b120c]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            rel.coverUrl ||
                            (rel.localPath
                              ? `/api/cover/${encodeURIComponent(rel.id)}`
                              : `https://lh3.googleusercontent.com/d/${encodeURIComponent(rel.id)}=w320`)
                          }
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
