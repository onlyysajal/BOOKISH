'use client';

import { useEffect, useMemo } from 'react';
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
  { title: 'The Gita', color: '#991b1b', left: '16%', delay: '80ms', rotate: '9deg' },
  { title: '1984', color: '#1e3a8a', left: '27%', delay: '40ms', rotate: '-8deg' },
  { title: 'Sapiens', color: '#065f46', left: '38%', delay: '120ms', rotate: '16deg' },
  { title: 'Meditations', color: '#78350f', left: '49%', delay: '20ms', rotate: '-11deg' },
  { title: 'Deep Work', color: '#1d4ed8', left: '60%', delay: '95ms', rotate: '12deg' },
  { title: 'Alchemist', color: '#92400e', left: '71%', delay: '50ms', rotate: '-15deg' },
  { title: 'Clean Code', color: '#0f766e', left: '82%', delay: '140ms', rotate: '7deg' },
  { title: 'Ikigai', color: '#7c2d12', left: '90%', delay: '65ms', rotate: '-9deg' },
];

/**
 * Dramatic full-screen transition between Normal Library (/) and Cursed Manga (/manga):
 * - to-manga: Cursed bluish-purple button bursts into a full-screen electric blue beam
 * - to-normal: Radiant golden Heaven sky illuminates as normal hardcover books fall
 *              across the screen replacing the dark cursed manga realm
 */
export function RealmTransitionOverlay({
  mode,
  origin,
  onComplete,
}: RealmTransitionOverlayProps) {
  const beamOrigin = useMemo(() => {
    if (origin && origin.x > 0 && origin.y > 0) {
      return `${origin.x}px ${origin.y}px`;
    }
    return '75% 36px';
  }, [origin]);

  useEffect(() => {
    if (mode === 'to-manga') {
      playCursedBeamSound();
      const t = setTimeout(onComplete, 1180);
      return () => clearTimeout(t);
    }

    playHeavenTransitionSound();
    const t = setTimeout(onComplete, 1320);
    return () => clearTimeout(t);
  }, [mode, onComplete]);

  if (mode === 'to-manga') {
    return (
      <div
        aria-live="assertive"
        className="fixed inset-0 z-[80] overflow-hidden bg-[#04010c]"
      >
        {/* Expanding cursed bluish-purple energy burst & full-screen blue beam */}
        <div
          style={{ ['--beam-origin' as string]: beamOrigin }}
          className="cursed-beam-expand pointer-events-none absolute inset-0"
        />

        {/* Horizontal & radial electric blue beam streaks */}
        <div className="cursed-beam-flash pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(96,165,250,0.92)_0%,rgba(99,102,241,0.72)_34%,rgba(88,28,135,0.88)_70%,#04010a_100%)]" />

        {/* Cursed beam core text */}
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
          <div className="rounded-full border border-blue-300/60 bg-indigo-950/70 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.34em] text-blue-200 shadow-[0_0_32px_rgba(96,165,250,0.85)]">
            Domain Expansion
          </div>
          <h2 className="mt-4 font-serif text-4xl font-black tracking-[0.14em] text-white drop-shadow-[0_0_30px_rgba(59,130,246,1)] sm:text-6xl">
            MANGA SECTION
          </h2>
          <p className="mt-2 text-xs font-medium tracking-[0.22em] text-indigo-200/90 uppercase">
            Entering Cursed Anime Realm
          </p>
        </div>
      </div>
    );
  }

  // mode === 'to-normal' : Radiant Heaven sky + falling hardcover normal books
  return (
    <div
      aria-live="assertive"
      className="heaven-fade-in fixed inset-0 z-[80] overflow-hidden bg-gradient-to-b from-sky-200 via-amber-50 to-amber-100"
    >
      {/* Heaven golden sunbeams & soft luminous clouds */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_14%,rgba(255,255,255,0.98)_0%,rgba(254,243,199,0.88)_36%,rgba(186,230,253,0.75)_72%,rgba(253,230,138,0.68)_100%)]" />
      <div className="pointer-events-none absolute -top-24 left-1/2 h-[380px] w-[720px] -translate-x-1/2 rounded-full bg-white/80 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 inset-x-0 h-44 bg-gradient-to-t from-white/95 via-amber-50/75 to-transparent" />

      {/* Falling normal hardcover books descending in place of mangas */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {FALLING_NORMAL_BOOKS.map((book, idx) => (
          <div
            key={book.title}
            style={{
              left: book.left,
              animationDelay: book.delay,
              ['--book-rot' as string]: book.rotate,
              ['--book-color' as string]: book.color,
            }}
            className={`heaven-falling-book absolute -top-36 flex h-32 w-24 flex-col justify-between rounded-r-md rounded-l-sm border border-amber-200/70 p-2.5 shadow-[0_18px_36px_rgba(120,53,15,0.28)] ${
              idx % 2 === 0 ? 'duration-1000' : 'duration-1000'
            }`}
          >
            <div className="h-full w-full rounded-sm border border-amber-100/35 p-1.5 flex flex-col justify-between">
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

      {/* Radiant message */}
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
        <span className="rounded-full border border-amber-500/40 bg-white/80 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.28em] text-amber-800 shadow-lg">
          Sanctuary Restored
        </span>
        <h2 className="mt-4 font-serif text-3xl font-black tracking-[0.1em] text-amber-950 drop-shadow-[0_4px_24px_rgba(255,255,255,0.95)] sm:text-5xl">
          NORMAL BOOK SECTION
        </h2>
        <p className="mt-2 text-xs font-semibold tracking-[0.18em] text-amber-800/80 uppercase">
          Returning to the Heavenly Library
        </p>
      </div>
    </div>
  );
}
