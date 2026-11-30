'use client';

import Link from 'next/link';
import { BookOpen, Eye, MailPlus, ShieldCheck } from 'lucide-react';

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
    <header className="sticky top-0 z-30 border-b border-amber-200/10 bg-[#110b07]/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/35 bg-gradient-to-br from-amber-500/25 to-amber-900/40 text-amber-300 shadow-lg shadow-amber-950/50 transition group-hover:scale-105">
            <BookOpen className="h-5 w-5" />
          </span>
          <div>
            <span className="block font-serif text-xl font-bold tracking-[0.14em] text-amber-100">
              BOOKISH
            </span>
            <span className="block text-[11px] tracking-wider text-amber-300/70">
              {totalBooks} CURATED VOLUMES
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-950/30 px-3 py-1 text-xs text-emerald-200/90">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Protected Scroll Reader
          </span>

          {onToggleReadMode && (
            <button
              type="button"
              onClick={onToggleReadMode}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                readMode
                  ? 'border-amber-400 bg-amber-500 text-stone-950 shadow-md shadow-amber-500/25'
                  : 'border-amber-200/20 bg-amber-950/40 text-amber-100 hover:border-amber-300/40 hover:bg-amber-900/40'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              {readMode ? 'Read Mode: ON' : 'Read Mode'}
            </button>
          )}

          <a
            href="#request-book"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-500/15 px-3.5 py-1.5 text-xs font-medium text-amber-100 transition hover:bg-amber-500/25"
          >
            <MailPlus className="h-3.5 w-3.5 text-amber-300" />
            <span>Request a Book</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
