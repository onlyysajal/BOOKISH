'use client';

import Link from 'next/link';
import { BookOpen, Eye, Phone, Search, UserCheck } from 'lucide-react';

interface NavbarProps {
  totalBooks: number;
  readMode?: boolean;
  onToggleReadMode?: () => void;
}

export default function Navbar({
  totalBooks,
  readMode = false,
  onToggleReadMode,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-amber-200/15 bg-[#0e0907]/92 backdrop-blur-md">
      {/* Top Owner Strip */}
      <div className="border-b border-amber-300/10 bg-gradient-to-r from-amber-950/60 via-[#1a1009] to-amber-950/60 px-3 py-1.5 text-center text-[11px] sm:text-xs text-amber-100/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-200">
            <UserCheck className="h-3.5 w-3.5 text-amber-400" />
            Website Owner: <strong className="text-amber-50">Sajal Srivastava</strong>
          </span>
          <span className="hidden sm:inline text-amber-400/40">•</span>
          <a
            href="tel:8808987671"
            className="inline-flex items-center gap-1.5 font-medium text-amber-300 hover:text-amber-100 transition"
          >
            <Phone className="h-3 w-3 text-amber-400" />
            Contact: <strong>8808987671</strong>
          </a>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 lg:px-8">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-500/30 to-amber-900/50 text-amber-300 shadow-md transition group-hover:scale-105">
            <BookOpen className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <span className="block font-serif text-lg sm:text-xl font-bold tracking-[0.14em] text-amber-50">
              BOOKISH
            </span>
            <span className="hidden sm:block text-[10px] tracking-[0.18em] text-amber-300/80 uppercase">
              Sajal Srivastava • {totalBooks} Books
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2.5">
          <a
            href="#search-books"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-black/45 px-2.5 py-1.5 text-xs font-medium text-amber-100 hover:border-amber-300/40 sm:px-3"
          >
            <Search className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden sm:inline">Search</span>
          </a>

          {onToggleReadMode && (
            <button
              type="button"
              onClick={onToggleReadMode}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition sm:px-3.5 ${
                readMode
                  ? 'border-amber-400 bg-amber-400 text-stone-950'
                  : 'border-amber-200/20 bg-amber-950/45 text-amber-100 hover:border-amber-300/40'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden xs:inline">
                {readMode ? 'Read Mode: ON' : 'Read Mode'}
              </span>
            </button>
          )}

          <a
            href="#contact-section"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-500/30"
          >
            <Phone className="h-3.5 w-3.5 text-amber-300" />
            <span>Contact / Request</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
