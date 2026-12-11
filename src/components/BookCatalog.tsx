'use client';

import dynamic from 'next/dynamic';
import {
  Suspense,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LazyMotion, MotionConfig, domAnimation, m } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  ChevronRight,
  Clock,
  Heart,
  Info,
  Play,
  RotateCcw,
  Search,
  Star,
  X,
} from 'lucide-react';
import type { Book } from '@/lib/books';
import { getCategorySlug } from '@/lib/book-seo';
import {
  getBookCardMeta,
  getEmptyArraySnapshot,
  getEmptyObjectSnapshot,
  getFavoritesSnapshot,
  getProgressSnapshot,
  subscribeReaderStorage,
  toggleFavoriteBook,
  type ReadingProgressEntry,
} from '@/lib/reader-storage';
import {
  playBookOpenSound,
  playMangaSectionVoice,
  preloadMangaSectionVoice,
  unlockAudio,
} from '@/lib/page-sound';
import Navbar, { PeacockEyeMark } from '@/components/Navbar';
import PeacockFieldNotes from '@/components/PeacockFieldNotes';
import RequestBookSection from '@/components/RequestBookSection';
import { RealmTransitionOverlay } from '@/components/RealmTransitionOverlay';

const ClassicBookCatalog = dynamic(
  () => import('@/components/ClassicBookCatalog'),
  { ssr: false }
);

/**
 * Choreography timestamps (seconds) for the Peacock hero clip.
 * Adjust REVEAL_AT / FAN_OPEN here if the fan in your video opens at a different second.
 */
export const REVEAL_AT = 6.0;
export const FAN_OPEN = 7.0;
const HERO_VIDEO_URL = 'https://thinkingods.com/demos/peacock-hero/hero.mp4';

interface BookCatalogProps {
  books: Book[];
  categories: { name: string; count: number }[];
}

const INITIAL_BATCH = 12;
const BATCH_INCREMENT = 15;

function getBookCoverFallback(book: Book): string {
  return (
    book.coverUrl ||
    (book.localPath
      ? `/api/cover/${encodeURIComponent(book.id)}`
      : `https://lh3.googleusercontent.com/d/${encodeURIComponent(book.id)}=w320`)
  );
}

interface LuxuryBookCardProps {
  book: Book;
  onOpen: (e: React.MouseEvent<HTMLAnchorElement>, book: Book) => void;
  onAbout: (e: React.MouseEvent<HTMLButtonElement>, book: Book) => void;
  onToggleFavorite: (e: React.MouseEvent<HTMLButtonElement>, bookId: string) => void;
  isFavorite: boolean;
  progress?: ReadingProgressEntry;
  compact?: boolean;
  calmMode?: boolean;
  priority?: boolean;
}

function LuxuryBookCard({
  book,
  onOpen,
  onAbout,
  onToggleFavorite,
  isFavorite,
  progress,
  compact = false,
  calmMode = false,
  priority = false,
}: LuxuryBookCardProps) {
  const cardRef = useRef<HTMLAnchorElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [shouldLoadImg, setShouldLoadImg] = useState(priority);
  const [loaded, setLoaded] = useState(false);
  const [tilt, setTilt] = useState<{ rx: number; ry: number } | null>(null);
  const [imgSrc, setImgSrc] = useState(() => getBookCoverFallback(book));

  const meta = useMemo(() => getBookCardMeta(book), [book]);

  useEffect(() => {
    if (!shouldLoadImg) return;
    const img = imgRef.current;
    if (!img || !img.complete) return;
    if (img.naturalWidth > 0) {
      queueMicrotask(() => setLoaded(true));
    } else if (!imgSrc.startsWith('/api/cover/')) {
      queueMicrotask(() => setImgSrc(`/api/cover/${encodeURIComponent(book.id)}`));
    } else {
      queueMicrotask(() => setLoaded(true));
    }
  }, [shouldLoadImg, book.id, imgSrc]);

  useEffect(() => {
    if (shouldLoadImg) return;
    const el = cardRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldLoadImg(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoadImg]);

  const handlePointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (calmMode || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({
      rx: +(-ny * 5).toFixed(2),
      ry: +(nx * 6).toFixed(2),
    });
  };

  const progressPct =
    progress && progress.numPages > 0
      ? Math.min(100, Math.round((progress.page / progress.numPages) * 100))
      : 0;

  return (
    <Link
      ref={cardRef}
      href={`/books/${book.slug}`}
      onClick={(e) => onOpen(e, book)}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt(null)}
      style={
        tilt
          ? {
              transform: `perspective(840px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-4px)`,
            }
          : undefined
      }
      className={`book-card-perf group relative flex flex-col overflow-hidden rounded-[22px] border border-[rgba(16,32,31,0.14)] bg-white/55 p-3 text-[#10201F] shadow-[0_14px_34px_rgba(16,32,31,0.06)] backdrop-blur-sm transition-[transform,border-color,box-shadow] duration-300 hover:border-[#10201F]/30 hover:shadow-[0_24px_54px_rgba(16,32,31,0.12)] active:scale-[0.985] ${
        compact ? 'w-44 shrink-0 snap-start sm:w-52' : 'w-full'
      }`}
    >
      {/* Book Cover Container */}
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[15px] border border-[rgba(16,32,31,0.12)] bg-[#172A28]">
        {!loaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0F1D1C] via-[#172A28] to-[#0E7A5F]/40 p-3 text-center">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2B85A]/40 bg-[#0F1D1C]/80 text-[#E2B85A]">
              <BookOpen className="h-4 w-4" />
            </span>
            <span className="line-clamp-2 font-serif text-[13px] text-[#F3F0E7]/85">
              {meta.cleanTitle}
            </span>
          </div>
        )}

        {shouldLoadImg && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            ref={imgRef}
            src={imgSrc}
            alt={book.title}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'low'}
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            onLoad={() => setLoaded(true)}
            onError={() => {
              const fallback = `/api/cover/${encodeURIComponent(book.id)}`;
              if (imgSrc !== fallback) {
                setImgSrc(fallback);
              } else {
                setLoaded(true);
              }
            }}
            className={`h-full w-full select-none object-cover transition duration-500 group-hover:scale-[1.03] ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Subtle Book Spine & Bottom Readability Gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/45 via-black/15 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F1D1C]/70 via-transparent to-[#0F1D1C]/20 opacity-65"
        />

        {/* Top Genre Pill */}
        <span className="absolute top-2.5 left-2.5 max-w-[58%] truncate rounded-full border border-white/20 bg-[#0F1D1C]/82 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#F3F0E7] backdrop-blur-md">
          {meta.genre}
        </span>

        {/* Top Action Buttons */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
          <button
            type="button"
            aria-label={
              isFavorite
                ? `Remove ${book.title} from favorites`
                : `Save ${book.title} to favorites`
            }
            onClick={(e) => onToggleFavorite(e, book.id)}
            title={isFavorite ? 'Saved in Favorites' : 'Save to Favorites'}
            className={`flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition ${
              isFavorite
                ? 'border-[#B8862A] bg-[#B8862A] text-[#F3F0E7]'
                : 'border-white/25 bg-[#0F1D1C]/75 text-[#F3F0E7]/90 hover:border-[#E2B85A] hover:text-[#E2B85A]'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            aria-label={`About ${book.title}`}
            onClick={(e) => onAbout(e, book)}
            title="About this volume"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-[#0F1D1C]/75 text-[#F3F0E7]/90 backdrop-blur-md transition hover:border-[#E2B85A] hover:bg-[#E2B85A] hover:text-[#0F1D1C]"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Reading Progress Bar */}
        {progressPct > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-[#0F1D1C]/70">
            <div
              className="h-full bg-[#E2B85A]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Typography & Action Row */}
      <div className="mt-3 flex flex-1 flex-col justify-between px-0.5 pb-0.5">
        <div>
          <h3 className="line-clamp-2 font-serif text-[18px] leading-[1.16] text-[#10201F] transition-colors group-hover:text-[#1F55A8]">
            {meta.cleanTitle}
          </h3>
          <p className="mt-1 truncate text-[12px] font-medium text-[#4E5E58]">
            {meta.author}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[rgba(16,32,31,0.1)] pt-2.5">
          <div className="flex items-center gap-1 font-mono text-[10px] tracking-[0.06em] text-[#2E3D3A]">
            <Star className="h-3 w-3 fill-[#B8862A] text-[#B8862A]" />
            <span className="font-semibold text-[#10201F]">{meta.rating}</span>
            <span className="text-[#4E5E58]">· {book.language.split(' ')[0]}</span>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-[#0F1D1C] px-3 py-1 font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] text-[#F3F0E7] transition group-hover:bg-[#1F55A8]">
            {progressPct > 0 ? 'Resume' : 'Read'}
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function BookCatalog({ books, categories }: BookCatalogProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [languageFilter, setLanguageFilter] = useState<'All' | 'Hindi' | 'English'>('All');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [readMode, setReadMode] = useState(false);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [aboutBook, setAboutBook] = useState<Book | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [realmOrigin, setRealmOrigin] = useState<{ x: number; y: number } | null>(null);
  const [enteringManga, setEnteringManga] = useState(false);

  /* ── Preserve Classic Phone App UI when launched as installed standalone PWA ── */
  const [isStandalonePwa, setIsStandalonePwa] = useState(false);

  /* ── Peacock Video Choreography State ── */
  const heroRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cardCanvas1Ref = useRef<HTMLCanvasElement | null>(null);
  const cardCanvas2Ref = useRef<HTMLCanvasElement | null>(null);
  const revealedRef = useRef(false);
  const thumbsDrawnRef = useRef(false);

  const [heroPlaying, setHeroPlaying] = useState(false);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [heroFanned, setHeroFanned] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [thumbsReady, setThumbsReady] = useState(false);

  const navigatedToMangaRef = useRef(false);
  const fallbackToMangaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const rawFavs = useSyncExternalStore(
    subscribeReaderStorage,
    getFavoritesSnapshot,
    getEmptyArraySnapshot
  );
  const rawProgress = useSyncExternalStore(
    subscribeReaderStorage,
    getProgressSnapshot,
    getEmptyObjectSnapshot
  );

  const favoriteIds = useMemo(() => {
    try {
      const list = JSON.parse(rawFavs) as string[];
      return new Set(Array.isArray(list) ? list : []);
    } catch {
      return new Set<string>();
    }
  }, [rawFavs]);

  const progressMap = useMemo(() => {
    try {
      return JSON.parse(rawProgress) as Record<string, ReadingProgressEntry>;
    } catch {
      return {} as Record<string, ReadingProgressEntry>;
    }
  }, [rawProgress]);

  const recentReadEntry = useMemo(() => {
    const list = Object.values(progressMap).sort((a, b) => b.updatedAt - a.updatedAt);
    return list[0] || null;
  }, [progressMap]);

  const drawThumbnailsFromVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
    if (thumbsDrawnRef.current) return;

    const canvases = [cardCanvas1Ref.current, cardCanvas2Ref.current];
    let drewAny = false;

    for (const canvas of canvases) {
      if (!canvas) continue;
      const cropAttr = canvas.dataset.crop || '0.45,0.35,0.22';
      const [fx, fy, fsize] = cropAttr.split(',').map(Number);
      const sw = Math.max(24, video.videoWidth * (fsize || 0.2));
      const sx = Math.min(
        Math.max(0, video.videoWidth * (fx || 0.4) - sw * 0.5),
        Math.max(0, video.videoWidth - sw)
      );
      const sy = Math.min(
        Math.max(0, video.videoHeight * (fy || 0.35) - sw * 0.5),
        Math.max(0, video.videoHeight - sw)
      );

      try {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(video, sx, sy, sw, sw, 0, 0, canvas.width, canvas.height);
          drewAny = true;
        }
      } catch {
        // Fallback placeholder radial backdrop stays visible
      }
    }

    if (drewAny) {
      thumbsDrawnRef.current = true;
      setThumbsReady(true);
    }
  }, []);

  const sampleBackdropFromVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
    try {
      const probe = document.createElement('canvas');
      probe.width = 1;
      probe.height = 1;
      const pctx = probe.getContext('2d');
      if (!pctx) return;

      const sx = Math.floor(video.videoWidth * 0.94);
      const sy = Math.floor(video.videoHeight * 0.12);
      const sw = Math.max(2, Math.floor(video.videoWidth * 0.04));
      const sh = Math.max(2, Math.floor(video.videoHeight * 0.04));

      pctx.drawImage(video, sx, sy, sw, sh, 0, 0, 1, 1);
      const pixel = pctx.getImageData(0, 0, 1, 1).data;
      if (pixel && pixel.length >= 3 && pixel[0] + pixel[1] + pixel[2] > 60) {
        const [r, g, b] = [pixel[0], pixel[1], pixel[2]];
        const bgColor = `rgb(${r}, ${g}, ${b})`;
        const ghostColor = `rgb(${Math.round(r * 0.8)}, ${Math.round(g * 0.8)}, ${Math.round(
          b * 0.8
        )})`;
        const root = document.documentElement;
        root.style.setProperty('--bg', bgColor);
        root.style.setProperty('--ghost', ghostColor);
      }
    } catch {
      // Fall back silently to static CSS tokens (--bg: #E2E8E1, --ghost: #AEB7AD)
    }
  }, []);

  const revealHero = useCallback(
    (withFan = false) => {
      if (!revealedRef.current) {
        revealedRef.current = true;
        setHeroRevealed(true);
      }
      if (withFan) {
        setHeroFanned(true);
      }
      drawThumbnailsFromVideo();
    },
    [drawThumbnailsFromVideo]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as { standalone?: boolean }).standalone === true;
    if (standalone) {
      queueMicrotask(() => setIsStandalonePwa(true));
      document.documentElement.classList.add('pwa-standalone');
      document.body.style.backgroundColor = '#07080d';
      document.body.style.color = '#f5efe6';
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let hardFallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const handleLoadedData = () => {
      sampleBackdropFromVideo();
      if (prefersReduced) {
        try {
          if (Number.isFinite(video.duration) && video.duration > 0.2) {
            video.currentTime = Math.max(0, video.duration - 0.08);
          }
        } catch {
          // ignore seek error
        }
        setHeroPlaying(true);
        revealHero(true);
      }
    };

    const handleSeeked = () => {
      if (prefersReduced) {
        drawThumbnailsFromVideo();
      }
    };

    const handlePlay = () => {
      setHeroPlaying(true);
      setAutoplayBlocked(false);
    };

    const handleTimeUpdate = () => {
      if (video.currentTime >= REVEAL_AT && !revealedRef.current) {
        revealHero(false);
      }
      if (video.currentTime >= FAN_OPEN) {
        setHeroFanned(true);
      }
    };

    const handleEnded = () => {
      setHeroPlaying(true);
      revealHero(true);
    };

    const handleError = () => {
      setHeroPlaying(true);
      revealHero(true);
    };

    video.addEventListener('loadeddata', handleLoadedData);
    video.addEventListener('seeked', handleSeeked);
    video.addEventListener('playing', handlePlay);
    video.addEventListener('play', handlePlay);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleError);

    // If video already had readyState >= 2 on hydration/mount, sample & play right away
    if (video.readyState >= 2) {
      handleLoadedData();
    }

    if (!prefersReduced) {
      video.muted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setHeroPlaying(true);
            setAutoplayBlocked(false);
          })
          .catch(() => {
            setAutoplayBlocked(true);
            revealHero(false);
          });
      }
    }

    // Safety guarantee: never leave hero blank beyond 12s even if video network stalls
    hardFallbackTimer = setTimeout(() => {
      revealHero(true);
    }, 12000);

    return () => {
      if (hardFallbackTimer) clearTimeout(hardFallbackTimer);
      video.removeEventListener('loadeddata', handleLoadedData);
      video.removeEventListener('seeked', handleSeeked);
      video.removeEventListener('playing', handlePlay);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('error', handleError);
    };
  }, [drawThumbnailsFromVideo, revealHero, sampleBackdropFromVideo]);

  const handlePlayBlockedIntro = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video
      .play()
      .then(() => {
        setAutoplayBlocked(false);
        setHeroPlaying(true);
      })
      .catch(() => {
        revealHero(true);
      });
  };

  const handleReplayHero = () => {
    const video = videoRef.current;
    revealedRef.current = false;
    thumbsDrawnRef.current = false;
    setThumbsReady(false);
    setHeroRevealed(false);
    setHeroFanned(false);
    setHeroPlaying(false);
    if (!video) return;

    try {
      video.pause();
      video.currentTime = 0;
      video.muted = true;
      video
        .play()
        .then(() => {
          setHeroPlaying(true);
        })
        .catch(() => {
          revealHero(true);
        });
    } catch {
      revealHero(true);
    }
  };

  // Pre-warm /manga route and PDF worker cleanly after first paint
  useEffect(() => {
    router.prefetch('/manga');
    preloadMangaSectionVoice();
    queueMicrotask(() => {
      navigatedToMangaRef.current = false;
      setEnteringManga(false);
    });
    const pdfTimer = setTimeout(() => {
      import('pdfjs-dist').catch(() => {});
    }, 800);
    const handlePageShow = () => {
      navigatedToMangaRef.current = false;
      setEnteringManga(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      clearTimeout(pdfTimer);
      window.removeEventListener('pageshow', handlePageShow);
      if (fallbackToMangaTimerRef.current) {
        clearTimeout(fallbackToMangaTimerRef.current);
      }
      navigatedToMangaRef.current = false;
      setEnteringManga(false);
    };
  }, [router]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#request-book') {
      queueMicrotask(() => setRequestModalOpen(true));
    }
  }, []);

  const featuredBooks = useMemo(() => {
    const picks = books.filter((b) =>
      /12 rules|animal farm|earthshastra|arise|rich dad|ramayana|gita|chanakya|ambani|buddha/i.test(
        b.title
      )
    );
    return (picks.length >= 8 ? picks : books).slice(0, 8);
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((book) => {
      if (onlyFavorites && !favoriteIds.has(book.id)) return false;
      if (selectedCategory !== 'All' && book.category !== selectedCategory) {
        return false;
      }
      if (languageFilter !== 'All') {
        const lang = book.language.toLowerCase();
        if (languageFilter === 'Hindi' && !lang.includes('hindi')) return false;
        if (languageFilter === 'English' && !lang.includes('english')) return false;
      }
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.fileName.toLowerCase().includes(q) ||
        book.category.toLowerCase().includes(q)
      );
    });
  }, [books, query, selectedCategory, languageFilter, onlyFavorites, favoriteIds]);

  const quickSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return books
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) || b.category.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [books, query]);

  const displayedBooks = useMemo(() => {
    return filteredBooks.slice(0, visibleCount);
  }, [filteredBooks, visibleCount]);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisibleCount((prev) =>
              prev >= filteredBooks.length
                ? prev
                : Math.min(filteredBooks.length, prev + BATCH_INCREMENT)
            );
          }
        }
      },
      { rootMargin: '220px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [filteredBooks.length]);

  const handleOpenBook = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, book: Book) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      unlockAudio();
      playBookOpenSound();
      setShowSuggestions(false);
      setAboutBook(null);
      router.push(`/books/${book.slug}`);
    },
    [router]
  );

  const handleAboutBook = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>, book: Book) => {
      e.preventDefault();
      e.stopPropagation();
      setAboutBook(book);
    },
    []
  );

  const handleToggleFavorite = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>, bookId: string) => {
      e.preventDefault();
      e.stopPropagation();
      toggleFavoriteBook(bookId);
    },
    []
  );

  const handleEnterManga = useCallback(
    (origin: { x: number; y: number }) => {
      if (enteringManga) return;
      unlockAudio();
      playMangaSectionVoice();
      router.prefetch('/manga');
      setShowSuggestions(false);
      setAboutBook(null);
      setRealmOrigin(origin);
      setEnteringManga(true);
    },
    [enteringManga, router]
  );

  const handleEnterMangaComplete = useCallback(() => {
    if (navigatedToMangaRef.current) return;
    navigatedToMangaRef.current = true;
    startTransition(() => {
      router.push('/manga');
    });
    fallbackToMangaTimerRef.current = setTimeout(() => {
      if (typeof window !== 'undefined' && window.location.pathname !== '/manga') {
        window.location.assign('/manga');
      }
    }, 1100);
  }, [router]);

  const scrollToCatalog = useCallback(() => {
    document.getElementById('search-books')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const aboutMeta = aboutBook ? getBookCardMeta(aboutBook) : null;

  if (isStandalonePwa) {
    return (
      <Suspense fallback={null}>
        <ClassicBookCatalog books={books} categories={categories} />
      </Suspense>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>
        <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
          {/* Editorial Volume About Modal */}
          {aboutBook && aboutMeta && (
            <div
              onClick={() => setAboutBook(null)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1D1C]/75 px-4 backdrop-blur-md"
            >
              <m.div
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.22 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg rounded-[26px] border border-[rgba(226,184,90,0.3)] bg-[#0F1D1C] p-6 text-[#F3F0E7] shadow-[0_28px_80px_rgba(16,32,31,0.45)]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getBookCoverFallback(aboutBook)}
                      alt={aboutBook.title}
                      className="h-24 w-16 rounded-[12px] border border-white/15 object-cover"
                    />
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#B8862A]/45 bg-[#B8862A]/15 px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#E2B85A]">
                        {aboutBook.category}
                      </span>
                      <h3 className="mt-2 font-serif text-[26px] leading-tight text-[#F3F0E7]">
                        {aboutMeta.cleanTitle}
                      </h3>
                      <p className="mt-1 text-xs text-[#AEB7AD]">
                        By {aboutMeta.author} · {aboutBook.language}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAboutBook(null)}
                    aria-label="Close book preview"
                    className="rounded-full border border-white/15 bg-white/5 p-2 text-[#AEB7AD] transition hover:bg-white/15 hover:text-[#F3F0E7]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="mt-5 text-[14px] leading-relaxed text-[#D8DDD8]">
                  Unabridged {aboutBook.language} edition filed under{' '}
                  <span className="text-[#E2B85A]">{aboutBook.category}</span> in the
                  BHIKMANGA literary archive (Reader Rating {aboutMeta.rating}/5).
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <Link
                    href={`/category/${getCategorySlug(aboutBook.category)}`}
                    className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#E2B85A] hover:underline"
                  >
                    More in {aboutBook.category} →
                  </Link>
                  <Link
                    href={`/books/${aboutBook.slug}`}
                    onClick={(e) => handleOpenBook(e, aboutBook)}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#B8862A] to-[#D4A74A] px-5 py-2.5 text-xs font-semibold text-[#F3F0E7]"
                  >
                    Read Full Volume
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </m.div>
            </div>
          )}

          {/* Request Book Modal */}
          <RequestBookSection
            isOpen={requestModalOpen}
            onClose={() => setRequestModalOpen(false)}
            dayMode
          />

          {/* Realm Transition Curtain when entering Manga Section */}
          {enteringManga && (
            <RealmTransitionOverlay
              mode="to-manga"
              origin={realmOrigin}
              onComplete={handleEnterMangaComplete}
            />
          )}

          {/* =========================================================
              HERO SECTION — PEACOCK VIDEO CHOREOGRAPHY FOR BHIKMANGA
             ========================================================= */}
          <section
            ref={heroRef}
            className={`peacock-hero flex flex-col justify-between ${
              heroPlaying ? 'is-playing' : ''
            } ${heroRevealed ? 'is-revealed' : ''} ${heroFanned ? 'is-fanned' : ''}`}
          >
            {/* Full-bleed video landing on a bare branch against misty sage */}
            <video
              ref={videoRef}
              src={HERO_VIDEO_URL}
              muted
              autoPlay
              playsInline
              preload="auto"
              crossOrigin="anonymous"
              className="absolute inset-0 z-[1] h-full w-full object-cover"
            />

            {/* Giant display serif BHIKMANGA sitting behind the bird via mix-blend-mode: darken */}
            <div className="peacock-ghost" aria-hidden="true">
              BHIKMANGA
            </div>

            {/* Legibility gradient overlay under the UI using color-mix(--bg) */}
            <div className="peacock-overlay" aria-hidden="true" />

            {/* Autoplay blocked fallback trigger */}
            {autoplayBlocked && (
              <button
                type="button"
                onClick={handlePlayBlockedIntro}
                className="fixed top-1/2 left-1/2 z-30 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-2 rounded-full border border-[rgba(16,32,31,0.2)] bg-[rgba(243,240,231,0.84)] px-5 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#10201F] shadow-xl backdrop-blur-md transition hover:scale-105"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Play intro
              </button>
            )}

            {/* Top Nav (--d: 0) */}
            <Navbar
              totalBooks={books.length}
              readMode={readMode}
              heroRevealClass="rv"
              heroRevealStyle={{ '--d': 0 } as CSSProperties}
              onToggleReadMode={() => setReadMode((v) => !v)}
              onOpenRequestModal={() => setRequestModalOpen(true)}
              onSwitchRealm={handleEnterManga}
            />

            {/* Center Split Content: Desktop pushed ~76px down; <=900px flex-column below bird */}
            <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between gap-8 px-4 pt-[46svh] pb-4 min-[901px]:flex-row min-[901px]:items-center min-[901px]:px-8 min-[901px]:pt-[76px] min-[901px]:pb-0 lg:px-12">
              {/* Left Editorial Copy (max-width 470px) */}
              <div className="max-w-[470px]">
                <p
                  style={{ '--d': 1 } as CSSProperties}
                  className="rv flex items-center gap-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-[var(--ink-2)]"
                >
                  <span className="h-[1px] w-7 bg-[var(--ink)]/55" />
                  <span>BHIKMANGA READING ARCHIVE</span>
                </p>

                <h1
                  style={
                    {
                      '--d': 2,
                      fontSize: 'clamp(44px, 5vw, 76px)',
                      lineHeight: 0.95,
                    } as CSSProperties
                  }
                  className="rv mt-4 font-serif font-normal tracking-[-0.02em] text-[var(--ink)]"
                >
                  Websites that open in{' '}
                  <em className="italic text-[var(--cobalt)]">full colour.</em>
                </h1>

                <p
                  style={{ '--d': 3 } as CSSProperties}
                  className="rv mt-5 text-[15px] leading-[1.64] text-[var(--ink-2)]"
                >
                  An unhurried digital library of unabridged English classics, Hindi
                  sahitya, and anime manga — held behind mist until the page unfolds.
                </p>

                <div
                  style={{ '--d': 4 } as CSSProperties}
                  className="rv mt-7 flex flex-wrap items-center gap-5"
                >
                  <button
                    type="button"
                    onClick={scrollToCatalog}
                    className="inline-flex min-h-[48px] items-center gap-3 rounded-full bg-gradient-to-r from-[#B8862A] to-[#D4A74A] py-1.5 pr-1.5 pl-6 text-[14px] font-semibold text-[#F3F0E7] shadow-[0_14px_30px_rgba(184,134,42,0.28)] transition hover:brightness-105"
                  >
                    <span>Explore library</span>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#0F1D1C] text-[#E2B85A]">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      handleEnterManga({
                        x: Math.round(rect.left + rect.width / 2),
                        y: Math.round(rect.top + rect.height / 2),
                      });
                    }}
                    className="inline-flex items-center gap-1 border-b border-[var(--ink)]/45 pb-0.5 text-[14px] font-medium text-[var(--ink)] transition hover:border-[var(--cobalt)] hover:text-[var(--cobalt)]"
                  >
                    <span>Enter Manga Section</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Right Cluster (min(400px, 34vw) desktop, full <=900px) */}
              <div className="w-full min-[901px]:w-[min(400px,34vw)]">
                {/* Trust Row (--d: 5) */}
                <div
                  style={{ '--d': 5 } as CSSProperties}
                  className="rv mb-4 flex items-center gap-3"
                >
                  <div className="flex -space-x-2">
                    <span
                      className="h-7 w-7 rounded-full border-2 border-[var(--bg)]"
                      style={{ background: 'linear-gradient(135deg,#1F55A8,#0E7A5F)' }}
                    />
                    <span
                      className="h-7 w-7 rounded-full border-2 border-[var(--bg)]"
                      style={{ background: 'linear-gradient(135deg,#0E7A5F,#B8862A)' }}
                    />
                    <span
                      className="h-7 w-7 rounded-full border-2 border-[var(--bg)]"
                      style={{ background: 'linear-gradient(135deg,#B8862A,#E2B85A)' }}
                    />
                    <span
                      className="h-7 w-7 rounded-full border-2 border-[var(--bg)]"
                      style={{ background: 'linear-gradient(135deg,#0F1D1C,#1F55A8)' }}
                    />
                  </div>
                  <span className="font-mono text-[9.5px] font-medium uppercase tracking-[0.18em] text-[var(--ink-2)]">
                    BUILT FOR READERS WHO COLLECT
                  </span>
                </div>

                {/* Two Dark Preview Cards with 480x480 live video frame crop canvases */}
                <div className="grid grid-cols-2 gap-3.5">
                  {/* Card 01 */}
                  <button
                    type="button"
                    onClick={scrollToCatalog}
                    style={{ '--d': 6 } as CSSProperties}
                    className="rv group flex flex-col rounded-[22px] bg-[var(--panel)] p-3.5 text-left text-[#F3F0E7] shadow-[0_24px_60px_rgba(16,32,31,0.28)] transition hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#AEB7AD]">
                      <span>VOLUMES</span>
                      <span>01</span>
                    </div>

                    <div
                      className="relative mt-2.5 aspect-square w-full overflow-hidden rounded-[14px]"
                      style={{
                        background:
                          'radial-gradient(circle at 35% 30%, rgba(31,85,168,0.85), rgba(14,122,95,0.72) 55%, #0F1D1C 100%)',
                      }}
                    >
                      <canvas
                        ref={cardCanvas1Ref}
                        width={480}
                        height={480}
                        data-crop="0.50,0.42,0.18"
                        className={`h-full w-full object-cover transition-opacity duration-700 ${
                          thumbsReady ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F1D1C]/90 via-[#0F1D1C]/35 to-transparent p-2.5">
                        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#E2B85A]">
                          Crest · Study
                        </span>
                      </div>
                    </div>

                    <p className="mt-3 font-serif text-[22px] leading-none text-[#F3F0E7]">
                      {books.length} Books
                    </p>
                    <div className="mt-2.5 flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#E2B85A]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
                      <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
                    </div>
                  </button>

                  {/* Card 02 — dropped 18px on desktop, 0px on <=900px */}
                  <button
                    type="button"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      handleEnterManga({
                        x: Math.round(rect.left + rect.width / 2),
                        y: Math.round(rect.top + rect.height / 2),
                      });
                    }}
                    style={{ '--d': 7 } as CSSProperties}
                    className="rv group flex flex-col rounded-[22px] bg-[var(--panel)] p-3.5 text-left text-[#F3F0E7] shadow-[0_24px_60px_rgba(16,32,31,0.28)] transition hover:-translate-y-0.5 min-[901px]:translate-y-[18px]"
                  >
                    <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#AEB7AD]">
                      <span>MANGA</span>
                      <span>02</span>
                    </div>

                    <div
                      className="relative mt-2.5 aspect-square w-full overflow-hidden rounded-[14px]"
                      style={{
                        background:
                          'radial-gradient(circle at 65% 35%, rgba(14,122,95,0.85), rgba(31,85,168,0.72) 55%, #0F1D1C 100%)',
                      }}
                    >
                      <canvas
                        ref={cardCanvas2Ref}
                        width={480}
                        height={480}
                        data-crop="0.36,0.30,0.22"
                        className={`h-full w-full object-cover transition-opacity duration-700 ${
                          thumbsReady ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F1D1C]/90 via-[#0F1D1C]/35 to-transparent p-2.5">
                        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#E2B85A]">
                          Fan · Eye-spots
                        </span>
                      </div>
                    </div>

                    <p className="mt-3 font-serif text-[22px] leading-none text-[#F3F0E7]">
                      60fps Flow
                    </p>
                    <div className="mt-2.5 flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#E2B85A]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
                      <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Metadata Strip (--d: 8) */}
            <div
              style={{ '--d': 8 } as CSSProperties}
              className="rv relative z-10 mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8 lg:px-12"
            >
              <div className="flex items-baseline gap-2.5 text-[var(--ink)]">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--ink-3)]">
                  SPECIES 03
                </span>
                <em className="font-serif text-[16px] italic text-[var(--ink)]">
                  Pavo cristatus
                </em>
              </div>

              <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-3)]">
                DELHI NCR · 28.61° N
              </span>

              <button
                type="button"
                onClick={handleReplayHero}
                className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(16,32,31,0.16)] bg-[rgba(243,240,231,0.72)] px-3.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--ink)] backdrop-blur-md transition hover:border-[var(--ink)]/40 hover:bg-[rgba(243,240,231,0.92)]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Replay</span>
              </button>
            </div>
          </section>

          {/* 220px Sage-to-Warm-Ivory Transition Band */}
          <div
            aria-hidden="true"
            className="h-[140px] sm:h-[220px] w-full"
            style={{
              background: 'linear-gradient(180deg, var(--bg) 0%, var(--paper) 100%)',
            }}
          />

          {/* =========================================================
              MAIN BOOKS ARCHIVE — WARM IVORY MUSEUM EDITION
             ========================================================= */}
          <main id="book-catalog" className="relative z-10 flex-1 bg-[var(--paper)] px-4 pb-12 sm:px-8 lg:px-12">
            <div className="mx-auto max-w-[1360px]">
              {/* Section Heading + Editorial Search Console */}
              <div
                id="search-books"
                className="scroll-mt-8 rounded-[26px] border border-[rgba(16,32,31,0.14)] bg-white/45 p-5 shadow-[0_20px_50px_rgba(16,32,31,0.05)] backdrop-blur-md sm:p-8"
              >
                <div className="flex flex-col justify-between gap-6 min-[901px]:flex-row min-[901px]:items-end">
                  <div>
                    <p className="flex items-center gap-3 font-mono text-[10.5px] uppercase tracking-[0.2em] text-[var(--ink-3)]">
                      <span className="font-semibold text-[var(--gold)]">01</span>
                      <span className="h-[1px] w-7 bg-[var(--line)]" />
                      <span>CURATED ARCHIVE — {books.length} VOLUMES</span>
                    </p>
                    <h2 className="mt-3 font-serif text-[36px] leading-[1.02] tracking-[-0.02em] text-[var(--ink)] sm:text-[48px]">
                      The BHIKMANGA{' '}
                      <em className="italic text-[var(--cobalt)]">Reading Rooms.</em>
                    </h2>
                  </div>

                  {/* Quick Summary Pill + Continue Reading */}
                  {recentReadEntry ? (
                    <Link
                      href={`/books/${recentReadEntry.slug}`}
                      className="inline-flex items-center gap-3 rounded-full border border-[rgba(16,32,31,0.16)] bg-[var(--panel)] py-2 pr-4 pl-2 text-[#F3F0E7] shadow-lg transition hover:bg-[#172A28]"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#B8862A] text-[#F3F0E7]">
                        <Clock className="h-4 w-4" />
                      </span>
                      <span className="flex flex-col text-left">
                        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#E2B85A]">
                          Resume Page {recentReadEntry.page}
                        </span>
                        <span className="max-w-[180px] truncate text-xs font-semibold">
                          {recentReadEntry.title}
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 text-[#AEB7AD]" />
                    </Link>
                  ) : null}
                </div>

                {/* Search Input + Quick Auto-Suggest */}
                <div className="relative mt-6">
                  <div className="flex items-center gap-3 rounded-[18px] border border-[rgba(16,32,31,0.16)] bg-white/80 px-4 py-3 shadow-inner transition focus-within:border-[var(--cobalt)]">
                    <Search className="h-4 w-4 shrink-0 text-[var(--ink-3)]" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setShowSuggestions(true);
                        setVisibleCount(INITIAL_BATCH);
                      }}
                      onFocus={() => setShowSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowSuggestions(false), 160)}
                      placeholder="Search by book title, author, genre, or Hindi edition..."
                      className="w-full bg-transparent text-[14.5px] text-[var(--ink)] placeholder-[var(--ink-3)] focus:outline-none"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery('');
                          setShowSuggestions(false);
                        }}
                        aria-label="Clear search"
                        className="rounded-full p-1 text-[var(--ink-3)] hover:bg-[rgba(16,32,31,0.08)] hover:text-[var(--ink)]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {showSuggestions && quickSuggestions.length > 0 && (
                    <div className="absolute right-0 left-0 z-20 mt-2 overflow-hidden rounded-[18px] border border-[rgba(16,32,31,0.16)] bg-[#F3F0E7] shadow-[0_24px_54px_rgba(16,32,31,0.16)]">
                      {quickSuggestions.map((b) => (
                        <Link
                          key={b.id}
                          href={`/books/${b.slug}`}
                          onClick={(e) => handleOpenBook(e, b)}
                          className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-2.5 text-sm text-[var(--ink)] last:border-b-0 hover:bg-white/75"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium">{b.title}</p>
                            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-3)]">
                              {b.category} · {b.language}
                            </p>
                          </div>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--cobalt)]" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* Filter Controls: Language + Favorites + Categories */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['All', 'English', 'Hindi'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => {
                          setLanguageFilter(lang);
                          setVisibleCount(INITIAL_BATCH);
                        }}
                        className={`rounded-full border px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition ${
                          languageFilter === lang
                            ? 'border-[var(--panel)] bg-[var(--panel)] text-[#F3F0E7]'
                            : 'border-[var(--line)] bg-white/55 text-[var(--ink-2)] hover:border-[var(--ink)]/35'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        setOnlyFavorites((v) => !v);
                        setVisibleCount(INITIAL_BATCH);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition ${
                        onlyFavorites
                          ? 'border-[#B8862A] bg-[#B8862A] text-[#F3F0E7]'
                          : 'border-[var(--line)] bg-white/55 text-[var(--ink-2)] hover:border-[#B8862A]/60'
                      }`}
                    >
                      <Bookmark className="h-3 w-3" />
                      <span>Saved ({favoriteIds.size})</span>
                    </button>
                  </div>

                  <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--ink-3)]">
                    Showing {displayedBooks.length} of {filteredBooks.length} volumes
                  </span>
                </div>

                {/* Category Horizontal Pills */}
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setVisibleCount(INITIAL_BATCH);
                    }}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition ${
                      selectedCategory === 'All'
                        ? 'border-[var(--cobalt)] bg-[var(--cobalt)] text-[#F3F0E7]'
                        : 'border-[var(--line)] bg-white/45 text-[var(--ink-2)] hover:border-[var(--ink)]/35'
                    }`}
                  >
                    All Shelves ({books.length})
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.name);
                        setVisibleCount(INITIAL_BATCH);
                      }}
                      className={`shrink-0 rounded-full border px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition ${
                        selectedCategory === cat.name
                          ? 'border-[var(--cobalt)] bg-[var(--cobalt)] text-[#F3F0E7]'
                          : 'border-[var(--line)] bg-white/45 text-[var(--ink-2)] hover:border-[var(--ink)]/35'
                      }`}
                    >
                      {cat.name} ({cat.count})
                    </button>
                  ))}
                </div>
              </div>

              {/* Featured Editorial Shelf (when unfiltered or always accessible at top) */}
              {!query && selectedCategory === 'All' && languageFilter === 'All' && !onlyFavorites && (
                <section id="curated-shelves" className="mt-12 scroll-mt-8">
                  <div className="mb-5 flex items-end justify-between gap-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--gold)]">
                        CURATED FOLIOS
                      </p>
                      <h3 className="mt-1 font-serif text-[30px] leading-tight text-[var(--ink)]">
                        Essential Reading List
                      </h3>
                    </div>
                    <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-3)]">
                      Scroll sideways →
                    </span>
                  </div>

                  <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
                    {featuredBooks.map((book, idx) => (
                      <LuxuryBookCard
                        key={`featured-${book.id}`}
                        book={book}
                        compact
                        priority={idx < 4}
                        calmMode={readMode}
                        isFavorite={favoriteIds.has(book.id)}
                        progress={progressMap[book.id]}
                        onOpen={handleOpenBook}
                        onAbout={handleAboutBook}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Full Library Grid */}
              <section className="mt-10" aria-label="Book library catalog">
                {displayedBooks.length === 0 ? (
                  <div className="rounded-[24px] border border-[var(--line)] bg-white/45 p-12 text-center">
                    <p className="font-serif text-[28px] text-[var(--ink)]">
                      No matching volumes found
                    </p>
                    <p className="mt-2 text-sm text-[var(--ink-2)]">
                      Try clearing your search filters or request an edition for the archive.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setSelectedCategory('All');
                        setLanguageFilter('All');
                        setOnlyFavorites(false);
                      }}
                      className="mt-5 rounded-full bg-[var(--panel)] px-5 py-2.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#F3F0E7]"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {displayedBooks.map((book, idx) => (
                      <LuxuryBookCard
                        key={book.id}
                        book={book}
                        priority={idx < 5}
                        calmMode={readMode}
                        isFavorite={favoriteIds.has(book.id)}
                        progress={progressMap[book.id]}
                        onOpen={handleOpenBook}
                        onAbout={handleAboutBook}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                )}

                {/* Load More Sentinel / Button */}
                {visibleCount < filteredBooks.length && (
                  <div ref={loadMoreRef} className="mt-10 flex justify-center">
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleCount((prev) =>
                          Math.min(filteredBooks.length, prev + BATCH_INCREMENT)
                        )
                      }
                      className="inline-flex items-center gap-2.5 rounded-full border border-[var(--ink)]/20 bg-white/60 px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--ink)] shadow-sm transition hover:border-[var(--ink)] hover:bg-white"
                    >
                      <span>
                        Load More ({filteredBooks.length - visibleCount} remaining)
                      </span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </section>
            </div>
          </main>

          {/* =========================================================
              02 FIELD NOTES — WHY A PEACOCK SECTION
             ========================================================= */}
          <PeacockFieldNotes onExploreLibrary={scrollToCatalog} />

          {/* =========================================================
              COHESIVE EDITORIAL FOOTER
             ========================================================= */}
          <footer className="border-t border-[var(--line)] bg-[var(--panel)] px-4 py-12 text-[#F3F0E7] sm:px-8 lg:px-12">
            <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#172A28]">
                  <PeacockEyeMark className="h-6 w-6" />
                </span>
                <div>
                  <p className="font-sans text-[13px] font-bold uppercase tracking-[0.22em] text-[#F3F0E7]">
                    BHIKMANGA
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#AEB7AD]">
                    Digital Bookstore &amp; Manga Sanctuary · {books.length} Books
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#AEB7AD]">
                <a href="#book-catalog" className="hover:text-[#E2B85A]">
                  Library
                </a>
                <a href="#field-notes" className="hover:text-[#E2B85A]">
                  Why a Peacock
                </a>
                <Link href="/manga" className="hover:text-[#E2B85A]">
                  Manga Section
                </Link>
                <button
                  type="button"
                  onClick={() => setRequestModalOpen(true)}
                  className="uppercase tracking-[0.16em] hover:text-[#E2B85A]"
                >
                  Request Book
                </button>
              </div>
            </div>
          </footer>
        </div>
      </LazyMotion>
    </MotionConfig>
  );
}
