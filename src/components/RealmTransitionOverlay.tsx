'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  playCursedBeamSound,
  playHeavenTransitionSound,
} from '@/lib/page-sound';

interface RealmTransitionOverlayProps {
  mode: 'to-manga' | 'to-normal';
  origin?: { x: number; y: number } | null;
  onComplete: () => void;
}

const FALLING_NORMAL_BOOKS = [
  { title: 'Atomic Habits', color: '#b45309', left: '6%', delay: '0ms', rotate: '-14deg' },
  { title: 'The Gita', color: '#991b1b', left: '18%', delay: '45ms', rotate: '9deg' },
  { title: '1984', color: '#1e3a8a', left: '31%', delay: '20ms', rotate: '-8deg' },
  { title: 'Sapiens', color: '#065f46', left: '44%', delay: '65ms', rotate: '14deg' },
  { title: 'Meditations', color: '#78350f', left: '57%', delay: '10ms', rotate: '-11deg' },
  { title: 'Deep Work', color: '#1d4ed8', left: '70%', delay: '50ms', rotate: '11deg' },
  { title: 'Alchemist', color: '#92400e', left: '83%', delay: '30ms', rotate: '-13deg' },
];

/**
 * GPU-composited realm transition between Normal Library (/) and Cursed Manga (/manga).
 * Strictly single-shot execution with hard navigation fallback if client router stalls.
 */
export function RealmTransitionOverlay({
  mode,
  origin,
  onComplete,
}: RealmTransitionOverlayProps) {
  const onCompleteRef = useRef(onComplete);
  const hasTriggeredRef = useRef(false);
  const hasCompletedRef = useRef(false);
  const [showManualEscape, setShowManualEscape] = useState(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const beamOrigin = useMemo(() => {
    if (origin && origin.x > 0 && origin.y > 0) {
      return `${origin.x}px ${origin.y}px`;
    }
    return '75% 36px';
  }, [origin]);

  useEffect(() => {
    if (hasTriggeredRef.current) return;
    hasTriggeredRef.current = true;

    const finishOnce = () => {
      if (hasCompletedRef.current) return;
      hasCompletedRef.current = true;
      onCompleteRef.current();
    };

    const escapeTimer = setTimeout(() => {
      setShowManualEscape(true);
    }, 2200);

    if (mode === 'to-manga') {
      playCursedBeamSound();
      const t = setTimeout(finishOnce, 1380);
      return () => {
        clearTimeout(t);
        clearTimeout(escapeTimer);
      };
    }

    playHeavenTransitionSound();
    const t = setTimeout(finishOnce, 1080);
    return () => {
      clearTimeout(t);
      clearTimeout(escapeTimer);
    };
  }, [mode]);

  if (mode === 'to-manga') {
    return (
      <div
        aria-live="assertive"
        className="fixed inset-0 z-[80] overflow-hidden bg-[#04010c]"
      >
        <div
          style={{ ['--beam-origin' as string]: beamOrigin }}
          className="cursed-beam-expand pointer-events-none absolute inset-0"
        />
        <div className="cursed-beam-flash pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(96,165,250,0.92)_0%,rgba(99,102,241,0.72)_34%,rgba(88,28,135,0.88)_70%,#04010a_100%)]" />

        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
          <div className="rounded-full border border-blue-300/60 bg-indigo-950/70 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.34em] text-blue-200 shadow-[0_0_24px_rgba(96,165,250,0.75)]">
            Domain Expansion
          </div>
          <h2 className="mt-4 font-serif text-4xl font-black tracking-[0.14em] text-white sm:text-6xl">
            MANGA SECTION
          </h2>
          <p className="mt-2 text-xs font-medium tracking-[0.22em] text-indigo-200/90 uppercase">
            Entering Cursed Anime Realm
          </p>
          {showManualEscape && (
            <button
              type="button"
              onClick={() => window.location.assign('/manga')}
              className="mt-6 rounded-full border border-indigo-300/60 bg-indigo-950/90 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800"
            >
              Open Manga Section →
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      aria-live="assertive"
      className="heaven-fade-in fixed inset-0 z-[80] overflow-hidden bg-gradient-to-b from-sky-200 via-amber-50 to-amber-100"
    >
      {/* Lightweight GPU-friendly heavenly sky rays (no expensive blur-3xl repaints) */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_14%,rgba(255,255,255,0.98)_0%,rgba(254,243,199,0.88)_36%,rgba(186,230,253,0.72)_72%,rgba(253,230,138,0.68)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.95)_0%,transparent_72%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-white/95 via-amber-50/75 to-transparent" />

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {FALLING_NORMAL_BOOKS.map((book) => (
          <div
            key={book.title}
            style={{
              left: book.left,
              animationDelay: book.delay,
              ['--book-rot' as string]: book.rotate,
              ['--book-color' as string]: book.color,
            }}
            className="heaven-falling-book absolute -top-36 flex h-32 w-24 flex-col justify-between rounded-r-md rounded-l-sm border border-amber-200/70 p-2.5 shadow-lg"
          >
            <div className="flex h-full w-full flex-col justify-between rounded-sm border border-amber-100/35 p-1.5">
              <span className="text-[8px] font-bold uppercase tracking-widest text-amber-200/90">
                Classics
              </span>
              <span className="font-serif text-[10px] font-bold leading-tight text-amber-50">
                {book.title}
              </span>
              <span className="h-0.5 w-8 bg-amber-300/70" />
            </div>
          </div>
        ))}
      </div>

      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
        <span className="rounded-full border border-amber-500/40 bg-white/85 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.28em] text-amber-800 shadow-sm">
          Sanctuary Restored
        </span>
        <h2 className="mt-4 font-serif text-3xl font-black tracking-[0.1em] text-amber-950 sm:text-5xl">
          NORMAL BOOK SECTION
        </h2>
        <p className="mt-2 text-xs font-semibold tracking-[0.18em] text-amber-800/80 uppercase">
          Returning to the Heavenly Library
        </p>
        {showManualEscape && (
          <button
            type="button"
            onClick={() => window.location.assign('/')}
            className="mt-6 rounded-full border border-amber-700/40 bg-white/95 px-4 py-1.5 text-xs font-bold text-amber-900 shadow hover:bg-amber-100"
          >
            Enter Normal Books →
          </button>
        )}
      </div>
    </div>
  );
}
