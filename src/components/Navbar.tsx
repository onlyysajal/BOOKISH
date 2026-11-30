'use client';

import Link from 'next/link';
import { BookOpen, Eye, MailPlus, Search, ShieldCheck } from 'lucide-react';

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
    <header className="sticky top-0 z-30 border-b border-amber-200/10 bg-[#0e0a07]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
          <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-gradient-to-br from-amber-500/25 to-amber-900/45 text-amber-300 shadow-lg shadow-amber-950/50 transition group-hover:scale-105">
            <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
          <div className="min-w-0">
            <span className="block font-serif text-lg sm:text-xl font-bold tracking-[0.14em] text-amber-50">
              BOOKISH
            </span>
            <span className="hidden sm:block text-[10px] tracking-[0.2em] text-amber-300/75 uppercase">
              Kindle-Style Library • {totalBooks} Volumes
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2.5">
          <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-950/30 px-3 py-1 text-xs text-emerald-200/90">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Protected Reader
          </span>

          <a
            href="#search-books"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-black/40 px-2.5 py-1.5 text-xs font-medium text-amber-100 hover:border-amber-300/40 sm:px-3"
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
                  ? 'border-amber-400 bg-amber-400 text-stone-950 shadow-md shadow-amber-500/25'
                  : 'border-amber-200/20 bg-amber-950/40 text-amber-100 hover:border-amber-300/40'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden xs:inline">
                {readMode ? 'Read Mode: ON' : 'Read Mode'}
              </span>
            </button>
          )}

          <a
            href="#request-book"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-100 transition hover:bg-amber-500/25"
          >
            <MailPlus className="h-3.5 w-3.5 text-amber-300" />
            <span>Request Book</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
