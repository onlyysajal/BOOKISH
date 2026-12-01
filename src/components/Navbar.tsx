'use client';

import Link from 'next/link';
import { Eye, Flame, MailPlus, Moon, Search, Sparkles, Sun } from 'lucide-react';

interface NavbarProps {
  totalBooks: number;
  readMode?: boolean;
  dayMode?: boolean;
  isMangaRealm?: boolean;
  onToggleReadMode?: () => void;
  onToggleDayMode?: () => void;
  onOpenRequestModal?: () => void;
  onSwitchRealm?: (origin: { x: number; y: number }) => void;
}

export default function Navbar({
  totalBooks,
  readMode = false,
  dayMode = false,
  isMangaRealm = false,
  onToggleReadMode,
  onToggleDayMode,
  onOpenRequestModal,
  onSwitchRealm,
}: NavbarProps) {
  const handleRealmClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onSwitchRealm?.({
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-300 ${
        isMangaRealm
          ? 'border-indigo-400/25 bg-[#070312]/92 text-indigo-50'
          : dayMode
            ? 'border-amber-900/15 bg-[#fbf4e6]/94 text-[#23160d]'
            : 'border-amber-200/15 bg-[#0e0907]/92 text-amber-50'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 lg:px-8">
        <Link
          href={isMangaRealm ? '/manga' : '/'}
          className="group flex min-w-0 items-center gap-2.5"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.jpg"
            alt="BOOKISH Logo"
            className={`h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-xl border object-cover shadow-md transition group-hover:scale-105 ${
              isMangaRealm ? 'border-indigo-400/60' : 'border-amber-400/45'
            }`}
          />
          <div className="min-w-0">
            <span className="block font-serif text-lg sm:text-xl font-bold tracking-[0.14em]">
              BOOKISH
            </span>
            <span
              className={`hidden sm:block text-[10px] tracking-[0.18em] uppercase ${
                isMangaRealm
                  ? 'text-indigo-300/85'
                  : dayMode
                    ? 'text-amber-900/75'
                    : 'text-amber-300/80'
              }`}
            >
              {isMangaRealm
                ? `Cursed Manga Domain • ${totalBooks} Volumes`
                : `3D Digital Library • ${totalBooks} Books`}
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Primary navigation">
          {/* Realm Switch Button */}
          {isMangaRealm ? (
            onSwitchRealm ? (
              <button
                type="button"
                onClick={handleRealmClick}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/75 bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-300 px-3 py-1.5 text-xs font-extrabold text-amber-950 shadow-[0_0_20px_rgba(253,224,71,0.55)] transition hover:scale-[1.03] hover:shadow-[0_0_28px_rgba(253,224,71,0.85)]"
              >
                <Sun className="h-3.5 w-3.5 text-amber-700" />
                <span>Normal Books</span>
              </button>
            ) : (
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/75 bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-300 px-3 py-1.5 text-xs font-extrabold text-amber-950 shadow-[0_0_20px_rgba(253,224,71,0.55)] transition hover:scale-[1.03]"
              >
                <Sun className="h-3.5 w-3.5 text-amber-700" />
                <span>Normal Books</span>
              </Link>
            )
          ) : onSwitchRealm ? (
            <button
              type="button"
              onClick={handleRealmClick}
              className="group relative inline-flex items-center gap-1.5 overflow-hidden rounded-full border border-indigo-300/60 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 px-3 py-1.5 text-xs font-extrabold tracking-wide text-white shadow-[0_0_20px_rgba(99,102,241,0.7)] transition hover:scale-[1.04] hover:shadow-[0_0_28px_rgba(139,92,246,0.95)]"
            >
              <Flame className="h-3.5 w-3.5 text-blue-200 animate-pulse" />
              <span>Manga Section</span>
            </button>
          ) : (
            <Link
              href="/manga"
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-300/60 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 px-3 py-1.5 text-xs font-extrabold tracking-wide text-white shadow-[0_0_18px_rgba(99,102,241,0.65)] transition hover:scale-[1.04]"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-200" />
              <span>Manga Section</span>
            </Link>
          )}

          {!isMangaRealm && (
            <a
              href="#search-books"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition sm:px-3 ${
                dayMode
                  ? 'border-amber-900/20 bg-white/75 text-[#2a1a0f] hover:bg-amber-100'
                  : 'border-amber-200/15 bg-black/45 text-amber-100 hover:border-amber-300/40'
              }`}
            >
              <Search className="h-3.5 w-3.5 text-amber-500" />
              <span className="hidden sm:inline">Search</span>
            </a>
          )}

          {onToggleDayMode && !isMangaRealm && (
            <button
              type="button"
              onClick={onToggleDayMode}
              title={dayMode ? 'Switch to Night Theme' : 'Switch to Day Theme'}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 ${
                dayMode
                  ? 'border-amber-700/30 bg-amber-400 text-stone-950 shadow-sm'
                  : 'border-amber-200/20 bg-black/45 text-amber-100 hover:border-amber-300/45'
              }`}
            >
              {dayMode ? (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  <span>Day</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-amber-300" />
                  <span>Night</span>
                </>
              )}
            </button>
          )}

          {onToggleReadMode && !isMangaRealm && (
            <button
              type="button"
              onClick={onToggleReadMode}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition sm:px-3 ${
                readMode
                  ? 'border-amber-500 bg-amber-500 text-stone-950'
                  : dayMode
                    ? 'border-amber-900/20 bg-white/75 text-[#2a1a0f] hover:bg-amber-100'
                    : 'border-amber-200/20 bg-amber-950/45 text-amber-100 hover:border-amber-300/40'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden md:inline">
                {readMode ? 'Read Mode: ON' : 'Read Mode'}
              </span>
            </button>
          )}

          {onOpenRequestModal ? (
            <button
              type="button"
              onClick={onOpenRequestModal}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                isMangaRealm
                  ? 'border-indigo-400/40 bg-indigo-950/75 text-indigo-100 hover:bg-indigo-900/80'
                  : dayMode
                    ? 'border-amber-800/30 bg-[#2b1a0e] text-amber-50 hover:bg-[#3d2515]'
                    : 'border-amber-400/40 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
              }`}
            >
              <MailPlus className={`h-3.5 w-3.5 ${isMangaRealm ? 'text-indigo-300' : 'text-amber-400'}`} />
              <span className="hidden sm:inline">Request Book</span>
            </button>
          ) : (
            <Link
              href="/#request-book"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                isMangaRealm
                  ? 'border-indigo-400/40 bg-indigo-950/75 text-indigo-100 hover:bg-indigo-900/80'
                  : dayMode
                    ? 'border-amber-800/30 bg-[#2b1a0e] text-amber-50 hover:bg-[#3d2515]'
                    : 'border-amber-400/40 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
              }`}
            >
              <MailPlus className={`h-3.5 w-3.5 ${isMangaRealm ? 'text-indigo-300' : 'text-amber-400'}`} />
              <span className="hidden sm:inline">Request Book</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
