'use client';

import { useEffect, useMemo } from 'react';
import { playMangaBurnSound } from '@/lib/page-sound';

interface MangaBurnExitAnimationProps {
  title: string;
  onComplete: () => void;
}

/**
 * Manga-only exiting animation:
 * The currently opened manga chars and burns away in front of the viewer's eyes
 * with rising cursed embers and a blazing fire front before returning to /manga.
 */
export function MangaBurnExitAnimation({
  title,
  onComplete,
}: MangaBurnExitAnimationProps) {
  const embers = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        id: i,
        left: `${3 + ((i * 29) % 94)}%`,
        delay: `${(i % 7) * 55}ms`,
        size: 5 + (i % 4) * 3,
        duration: `${520 + (i % 5) * 95}ms`,
      })),
    []
  );

  useEffect(() => {
    playMangaBurnSound();
    const timer = setTimeout(() => {
      onComplete();
    }, 840);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/80 backdrop-blur-sm"
    >
      {/* Blazing aura behind the burning manga page */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(249,115,22,0.34),rgba(185,28,28,0.28)_42%,rgba(5,2,11,0.96)_82%)] animate-pulse" />

      {/* Burning manga page card */}
      <div className="manga-burn-card relative mx-4 flex h-[62vh] max-h-[520px] w-[76vw] max-w-[360px] flex-col items-center justify-center overflow-hidden rounded-xl border border-orange-400/50 bg-gradient-to-b from-amber-50 via-stone-200 to-stone-900 p-6 shadow-[0_0_70px_rgba(249,115,22,0.75)]">
        {/* Stylized manga panel lines charring away */}
        <div className="pointer-events-none absolute inset-3 rounded-lg border-2 border-zinc-900/70 opacity-75" />
        <div className="pointer-events-none absolute inset-x-6 top-12 h-24 rounded border border-zinc-900/50 bg-zinc-950/15" />
        <div className="pointer-events-none absolute inset-x-6 bottom-14 top-40 rounded border border-zinc-900/50 bg-zinc-950/20" />

        <p className="relative z-10 text-center font-serif text-sm font-bold uppercase tracking-[0.22em] text-zinc-900">
          Closing Domain
        </p>
        <p className="relative z-10 mt-2 line-clamp-2 text-center font-serif text-lg font-extrabold text-zinc-950">
          {title}
        </p>

        {/* Rising flame front consuming the page from bottom to top */}
        <div className="manga-flame-front pointer-events-none absolute inset-x-[-10%] bottom-[-12%] h-[125%] bg-[linear-gradient(to_top,#09040a_0%,#dc2626_28%,#f97316_46%,#fde047_54%,rgba(168,85,247,0.35)_64%,transparent_78%)] mix-blend-screen" />
      </div>

      {/* Rising glowing cinders & ash */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {embers.map((e) => (
          <span
            key={e.id}
            style={{
              left: e.left,
              width: `${e.size}px`,
              height: `${e.size}px`,
              animationDelay: e.delay,
              animationDuration: e.duration,
            }}
            className="manga-ember-particle absolute bottom-0 rounded-full bg-gradient-to-tr from-red-500 via-orange-400 to-yellow-200 shadow-[0_0_12px_rgba(251,146,60,0.95)]"
          />
        ))}
      </div>
    </div>
  );
}
