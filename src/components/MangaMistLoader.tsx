'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface MangaMistLoaderProps {
  title: string;
  progress: number;
  pdfReady: boolean;
  onComplete: () => void;
}

/**
 * Atmospheric Manga loading screen:
 * - Pale swirling mist backdrop
 * - Bold dark centerpiece text: "LOST IN MIST"
 * - Rotating book in the corner
 * - Smooth 1 -> 100 counter in dark text
 */
export function MangaMistLoader({
  title,
  progress,
  pdfReady,
  onComplete,
}: MangaMistLoaderProps) {
  const [count, setCount] = useState(1);
  const onCompleteRef = useRef(onComplete);
  const completedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const stepMs = pdfReady ? 18 : 55;
    const timer = setInterval(() => {
      setCount((prev) => {
        if (pdfReady) {
          const step = prev < 85 ? 4 : 2;
          const next = Math.min(100, prev + step);
          if (next >= 100 && !completedRef.current) {
            completedRef.current = true;
            setTimeout(() => onCompleteRef.current(), 120);
          }
          return next;
        }
        // While streaming PDF bytes, advance smoothly from 1 toward max(progress, 94)
        const targetCap = Math.min(96, Math.max(progress, prev + 1));
        if (prev < targetCap) {
          return prev + 1;
        }
        return prev;
      });
    }, stepMs);

    return () => clearInterval(timer);
  }, [pdfReady, progress]);

  return (
    <div
      aria-live="polite"
      className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#e4e7ec] via-[#cdd3dc] to-[#aeb6c4] text-zinc-950"
    >
      {/* Drifting soft mist layers */}
      <div className="mist-drift-slow pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_25%_30%,rgba(255,255,255,0.85)_0%,transparent_58%),radial-gradient(ellipse_at_78%_70%,rgba(255,255,255,0.75)_0%,transparent_60%)]" />
      <div className="mist-drift-reverse pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_55%_45%,rgba(226,232,240,0.9)_0%,rgba(148,163,184,0.35)_55%,transparent_80%)]" />

      {/* Rotating book in the corner (bottom-left) */}
      <div
        aria-hidden="true"
        className="fixed bottom-6 left-6 z-10 flex items-center gap-3 sm:bottom-10 sm:left-10"
      >
        <div className="manga-corner-book-rotate flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-zinc-900/75 bg-white/55 shadow-lg sm:h-16 sm:w-16">
          <BookOpen className="h-7 w-7 text-zinc-950 sm:h-8 sm:w-8" strokeWidth={2.2} />
        </div>
      </div>

      {/* Counter starting from 1 to 100 in dark text (bottom-right corner) */}
      <div className="fixed right-6 bottom-6 z-10 flex items-baseline gap-1 sm:right-10 sm:bottom-10">
        <span className="font-serif text-5xl font-black tabular-nums tracking-tighter text-zinc-950 sm:text-7xl">
          {count}
        </span>
      </div>

      {/* Center LOST IN MIST text */}
      <div className="relative z-10 px-6 text-center">
        <h2 className="font-serif text-4xl font-black uppercase tracking-[0.26em] text-zinc-950 sm:text-6xl">
          LOST IN MIST
        </h2>
        <p className="mx-auto mt-3 max-w-md truncate text-xs font-bold uppercase tracking-[0.18em] text-zinc-800/80 sm:text-sm">
          {title}
        </p>
      </div>
    </div>
  );
}
