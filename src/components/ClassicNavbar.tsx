'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Eye,
  Flame,
  MailPlus,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';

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
  const router = useRouter();
  const [updating, setUpdating] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [updateLabel, setUpdateLabel] = useState<'Update' | 'Updating...' | 'Updated!'>('Update');

  const handleCheckUpdate = async () => {
    if (updating) return;
    setUpdating(true);
    setUpdateLabel('Updating...');
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      }
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => {})));
      }
      await fetch(`/api/version?t=${Date.now()}`, { cache: 'no-store' }).catch(() => {});
      setUpdateLabel('Updated!');
      router.refresh();
      setTimeout(() => {
        window.location.reload();
      }, 380);
    } catch {
      setUpdating(false);
      setUpdateLabel('Update');
    }
  };

  const handleRealmClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMobileMenuOpen(false);
    onSwitchRealm?.({
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  const pillClass = isMangaRealm
    ? 'border-indigo-400/25 bg-[#110627]/80 text-indigo-100 hover:border-blue-400/60'
    : dayMode
      ? 'border-stone-900/12 bg-white/85 text-stone-800 hover:border-[#9a6b2f]/50 hover:bg-[#faf6ee]'
      : 'border-white/[0.1] bg-white/[0.04] text-[#ede6d8] hover:border-[#d4af7a]/45 hover:bg-white/[0.08]';

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-xl transition-colors duration-300 ${
        isMangaRealm
          ? 'border-indigo-400/25 bg-[#070312]/90 text-indigo-50'
          : dayMode
            ? 'border-stone-900/10 bg-[#f6f2ea]/92 text-stone-900'
            : 'border-white/[0.08] bg-[#07080d]/88 text-[#f5efe6]'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 lg:px-8">
        <Link
          href={isMangaRealm ? '/manga' : '/'}
          className="group flex min-w-0 items-center"
        >
          <BrandLogo
            variant={isMangaRealm ? 'manga' : dayMode ? 'light' : 'default'}
            subtitle={
              isMangaRealm
                ? `Manga Sanctuary • ${totalBooks} Volumes`
                : `Curated Archive • ${totalBooks} Volumes`
            }
          />
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Primary navigation">
          {/* Realm Switch CTA — Always prominently accessible */}
          {isMangaRealm ? (
            onSwitchRealm ? (
              <button
                type="button"
                onClick={handleRealmClick}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#d4af7a]/75 bg-gradient-to-r from-[#f6e6c4] via-[#e2c28d] to-[#d4af7a] px-3 sm:px-3.5 py-1.5 text-xs font-extrabold text-[#120d05] shadow-[0_0_20px_rgba(212,175,122,0.45)] transition hover:scale-[1.03]"
              >
                <Sun className="h-3.5 w-3.5 text-[#7c5318]" />
                <span>Books</span>
                <span className="hidden sm:inline">Library</span>
              </button>
            ) : (
              <Link
                href="/"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#d4af7a]/75 bg-gradient-to-r from-[#f6e6c4] via-[#e2c28d] to-[#d4af7a] px-3 sm:px-3.5 py-1.5 text-xs font-extrabold text-[#120d05] shadow-[0_0_20px_rgba(212,175,122,0.45)] transition hover:scale-[1.03]"
              >
                <Sun className="h-3.5 w-3.5 text-[#7c5318]" />
                <span>Books</span>
              </Link>
            )
          ) : onSwitchRealm ? (
            <button
              type="button"
              onClick={handleRealmClick}
              className="group relative inline-flex min-h-[36px] items-center gap-1.5 overflow-hidden rounded-full border border-indigo-400/50 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-700 px-3 sm:px-3.5 py-1.5 text-xs font-bold tracking-wide text-white shadow-[0_4px_18px_rgba(99,102,241,0.45)] transition hover:scale-[1.03]"
            >
              <Flame className="h-3.5 w-3.5 text-indigo-200" />
              <span>Manga</span>
              <span className="hidden sm:inline">Section</span>
            </button>
          ) : (
            <Link
              href="/manga"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-indigo-400/50 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-700 px-3 sm:px-3.5 py-1.5 text-xs font-bold tracking-wide text-white shadow-[0_4px_18px_rgba(99,102,241,0.45)] transition hover:scale-[1.03]"
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-200" />
              <span>Manga</span>
            </Link>
          )}

          {/* Desktop Controls */}
          <div className="hidden md:flex items-center gap-2">
            {!isMangaRealm && (
              <a
                href="#search-books"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${pillClass}`}
              >
                <Search className="h-3.5 w-3.5 text-[#d4af7a]" />
                <span>Search</span>
              </a>
            )}

            {onToggleDayMode && !isMangaRealm && (
              <button
                type="button"
                onClick={onToggleDayMode}
                title={dayMode ? 'Switch to Obsidian Night' : 'Switch to Editorial Ivory'}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${pillClass}`}
              >
                {dayMode ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-[#9a6b2f]" />
                    <span>Ivory</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[#d4af7a]" />
                    <span>Noir</span>
                  </>
                )}
              </button>
            )}

            {onToggleReadMode && !isMangaRealm && (
              <button
                type="button"
                onClick={onToggleReadMode}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  readMode
                    ? 'border-[#d4af7a] bg-[#d4af7a] text-[#090b10]'
                    : pillClass
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>{readMode ? 'Calm ON' : 'Calm Mode'}</span>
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
                      ? 'border-stone-900/20 bg-stone-900 text-white hover:bg-stone-800'
                      : 'border-[#d4af7a]/45 bg-[#d4af7a]/15 text-[#f6e6c4] hover:bg-[#d4af7a]/25'
                }`}
              >
                <MailPlus className="h-3.5 w-3.5 text-[#d4af7a]" />
                <span>Request Book</span>
              </button>
            ) : (
              <Link
                href="/#request-book"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  isMangaRealm
                    ? 'border-indigo-400/40 bg-indigo-950/75 text-indigo-100 hover:bg-indigo-900/80'
                    : dayMode
                      ? 'border-stone-900/20 bg-stone-900 text-white hover:bg-stone-800'
                      : 'border-[#d4af7a]/45 bg-[#d4af7a]/15 text-[#f6e6c4] hover:bg-[#d4af7a]/25'
                }`}
              >
                <MailPlus className="h-3.5 w-3.5 text-[#d4af7a]" />
                <span>Request Book</span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleCheckUpdate}
              disabled={updating}
              title="Refresh app cache & load latest updates"
              aria-label="Update website"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${pillClass} disabled:opacity-70`}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${updating ? 'animate-spin' : ''} ${
                  isMangaRealm ? 'text-purple-300' : 'text-[#d4af7a]'
                }`}
              />
              <span>{updateLabel}</span>
            </button>
          </div>

          {/* Mobile Quick Search + Drawer Toggle (< md) */}
          <div className="flex md:hidden items-center gap-1.5">
            {!isMangaRealm && (
              <a
                href="#search-books"
                aria-label="Search books"
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${pillClass}`}
              >
                <Search className="h-4 w-4 text-[#d4af7a]" />
              </a>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${pillClass}`}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </nav>
      </div>

      {/* Responsive Mobile Action Drawer */}
      {mobileMenuOpen && (
        <div
          className={`md:hidden border-t px-4 py-3.5 space-y-2.5 ${
            isMangaRealm
              ? 'border-indigo-400/20 bg-[#080316]/98'
              : dayMode
                ? 'border-stone-200 bg-[#f6f2ea]/98'
                : 'border-white/[0.08] bg-[#080a10]/98'
          }`}
        >
          <div className="grid grid-cols-2 gap-2">
            {onToggleDayMode && !isMangaRealm && (
              <button
                type="button"
                onClick={() => {
                  onToggleDayMode();
                  setMobileMenuOpen(false);
                }}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold ${pillClass}`}
              >
                {dayMode ? (
                  <>
                    <Sun className="h-4 w-4 text-[#9a6b2f]" /> Ivory Theme
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4 text-[#d4af7a]" /> Noir Theme
                  </>
                )}
              </button>
            )}

            {onToggleReadMode && !isMangaRealm && (
              <button
                type="button"
                onClick={() => {
                  onToggleReadMode();
                  setMobileMenuOpen(false);
                }}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold ${
                  readMode
                    ? 'border-[#d4af7a] bg-[#d4af7a] text-[#090b10]'
                    : pillClass
                }`}
              >
                <Eye className="h-4 w-4" />
                {readMode ? 'Calm ON' : 'Calm Mode'}
              </button>
            )}

            {onOpenRequestModal ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenRequestModal();
                }}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold ${pillClass}`}
              >
                <MailPlus className="h-4 w-4 text-[#d4af7a]" />
                Request Book
              </button>
            ) : (
              <Link
                href="/#request-book"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold ${pillClass}`}
              >
                <MailPlus className="h-4 w-4 text-[#d4af7a]" />
                Request Book
              </Link>
            )}

            <button
              type="button"
              onClick={handleCheckUpdate}
              disabled={updating}
              aria-label="Update website mobile"
              className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold ${pillClass} disabled:opacity-70`}
            >
              <RefreshCw className={`h-4 w-4 text-[#d4af7a] ${updating ? 'animate-spin' : ''}`} />
              {updateLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
