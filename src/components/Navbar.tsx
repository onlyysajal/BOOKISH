'use client';

import Link from 'next/link';
import { BookOpen, Eye, Moon, Phone, Search, Sun, UserCheck } from 'lucide-react';

interface NavbarProps {
  totalBooks: number;
  readMode?: boolean;
  dayMode?: boolean;
  onToggleReadMode?: () => void;
  onToggleDayMode?: () => void;
}

export default function Navbar({
  totalBooks,
  readMode = false,
  dayMode = false,
  onToggleReadMode,
  onToggleDayMode,
}: NavbarProps) {
  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-300 ${
        dayMode
          ? 'border-amber-900/15 bg-[#fbf4e6]/92 text-[#23160d]'
          : 'border-amber-200/15 bg-[#0e0907]/92 text-amber-50'
      }`}
    >
      {/* Top Owner Strip */}
      <div
        className={`border-b px-3 py-1.5 text-center text-[11px] sm:text-xs ${
          dayMode
            ? 'border-amber-900/10 bg-amber-100/80 text-[#3c2515]'
            : 'border-amber-300/10 bg-gradient-to-r from-amber-950/60 via-[#1a1009] to-amber-950/60 text-amber-100/90'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <UserCheck className="h-3.5 w-3.5 text-amber-500" />
            Website Owner: <strong>Sajal Srivastava</strong>
          </span>
          <span className="hidden sm:inline opacity-40">•</span>
          <a
            href="tel:8808987671"
            className={`inline-flex items-center gap-1.5 font-semibold transition ${
              dayMode
                ? 'text-amber-800 hover:text-amber-950'
                : 'text-amber-300 hover:text-amber-100'
            }`}
          >
            <Phone className="h-3 w-3 text-amber-500" />
            Contact: <strong>8808987671</strong>
          </a>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 lg:px-8">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border shadow-md transition group-hover:scale-105 ${
              dayMode
                ? 'border-amber-700/30 bg-amber-500 text-stone-950'
                : 'border-amber-400/40 bg-gradient-to-br from-amber-500/30 to-amber-900/50 text-amber-300'
            }`}
          >
            <BookOpen className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <span className="block font-serif text-lg sm:text-xl font-bold tracking-[0.14em]">
              BOOKISH
            </span>
            <span
              className={`hidden sm:block text-[10px] tracking-[0.18em] uppercase ${
                dayMode ? 'text-amber-900/75' : 'text-amber-300/80'
              }`}
            >
              Sajal Srivastava • {totalBooks} Books
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2">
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

          {onToggleDayMode && (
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

          {onToggleReadMode && (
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

          <a
            href="#contact-section"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              dayMode
                ? 'border-amber-800/30 bg-[#2b1a0e] text-amber-50 hover:bg-[#3d2515]'
                : 'border-amber-400/40 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
            }`}
          >
            <Phone className="h-3.5 w-3.5 text-amber-400" />
            <span>Contact</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
