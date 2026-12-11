'use client';

import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Eye,
  Flame,
  MailPlus,
  Menu,
  RefreshCw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';

export function PeacockEyeMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 42"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Ink feather stem */}
      <path
        d="M18 39V27"
        stroke="#10201F"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M18 33L13.5 30M18 30.5L22.5 27.5"
        stroke="#10201F"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />
      {/* Outer bronze halo */}
      <ellipse
        cx="18"
        cy="17"
        rx="12.5"
        ry="14.5"
        stroke="#B8862A"
        strokeWidth="1.6"
        fill="#B8862A"
        fillOpacity="0.12"
      />
      {/* Middle emerald oval */}
      <ellipse
        cx="18"
        cy="17.2"
        rx="8.6"
        ry="10.2"
        stroke="#0E7A5F"
        strokeWidth="1.5"
        fill="#0E7A5F"
        fillOpacity="0.18"
      />
      {/* Inner cobalt core */}
      <ellipse
        cx="18"
        cy="17.8"
        rx="4.6"
        ry="5.8"
        fill="#1F55A8"
      />
      {/* Subtle glint */}
      <circle cx="19.6" cy="15.8" r="1.15" fill="#F3F0E7" />
    </svg>
  );
}

interface NavbarProps {
  totalBooks: number;
  readMode?: boolean;
  dayMode?: boolean;
  isMangaRealm?: boolean;
  heroRevealClass?: string;
  heroRevealStyle?: CSSProperties;
  onToggleReadMode?: () => void;
  onToggleDayMode?: () => void;
  onOpenRequestModal?: () => void;
  onSwitchRealm?: (origin: { x: number; y: number }) => void;
}

export default function Navbar({
  totalBooks,
  readMode = false,
  isMangaRealm = false,
  heroRevealClass = '',
  heroRevealStyle,
  onToggleReadMode,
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

  /* ── Preserve existing Cursed Manga Sanctuary header when on /manga ── */
  if (isMangaRealm) {
    const mangaPillClass =
      'border-indigo-400/25 bg-[#110627]/80 text-indigo-100 hover:border-blue-400/60';

    return (
      <header className="sticky top-0 z-30 border-b border-indigo-400/25 bg-[#070312]/90 text-indigo-50 backdrop-blur-xl transition-colors duration-300">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 lg:px-8">
          <Link href="/manga" className="group flex min-w-0 items-center">
            <BrandLogo
              variant="manga"
              subtitle={`Manga Sanctuary • ${totalBooks} Volumes`}
            />
          </Link>

          <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Primary navigation">
            {onSwitchRealm ? (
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
            )}

            <div className="hidden md:flex items-center gap-2">
              {onOpenRequestModal ? (
                <button
                  type="button"
                  onClick={onOpenRequestModal}
                  className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-950/75 px-3 py-1.5 text-xs font-semibold text-indigo-100 transition hover:bg-indigo-900/80"
                >
                  <MailPlus className="h-3.5 w-3.5 text-[#d4af7a]" />
                  <span>Request Book</span>
                </button>
              ) : (
                <Link
                  href="/#request-book"
                  className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-950/75 px-3 py-1.5 text-xs font-semibold text-indigo-100 transition hover:bg-indigo-900/80"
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
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${mangaPillClass} disabled:opacity-70`}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-purple-300 ${updating ? 'animate-spin' : ''}`}
                />
                <span>{updateLabel}</span>
              </button>
            </div>

            <div className="flex md:hidden items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${mangaPillClass}`}
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </nav>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-indigo-400/20 bg-[#080316]/98 px-4 py-3.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenRequestModal?.();
                }}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold ${mangaPillClass}`}
              >
                <MailPlus className="h-4 w-4 text-[#d4af7a]" />
                Request Book
              </button>
              <button
                type="button"
                onClick={handleCheckUpdate}
                disabled={updating}
                aria-label="Update website mobile"
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold ${mangaPillClass} disabled:opacity-70`}
              >
                <RefreshCw className={`h-4 w-4 text-purple-300 ${updating ? 'animate-spin' : ''}`} />
                {updateLabel}
              </button>
            </div>
          </div>
        )}
      </header>
    );
  }

  /* ── Peacock Editorial Navigation Bar for Normal Books (/) ── */
  return (
    <header
      style={heroRevealStyle}
      className={`relative z-20 w-full ${heroRevealClass}`}
    >
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 py-4 sm:px-8 lg:px-12">
        {/* Left: Peacock eye-spot mark + BHIKMANGA wordmark */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 text-[#10201F] transition-opacity hover:opacity-85"
        >
          <PeacockEyeMark className="h-7 w-7 sm:h-8 sm:w-8 transition-transform duration-500 group-hover:scale-105" />
          <div className="flex flex-col">
            <span className="font-sans text-[13px] sm:text-[14px] font-bold uppercase tracking-[0.22em] text-[#10201F]">
              BHIKMANGA
            </span>
            <span className="hidden sm:block font-mono text-[9px] uppercase tracking-[0.16em] text-[#4E5E58]">
              {totalBooks} Editions · Digital Reading
            </span>
          </div>
        </Link>

        {/* Center: Mono editorial navigation links (hidden <=900px) */}
        <nav
          aria-label="Primary sections"
          className="hidden min-[901px]:flex items-center gap-4 font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#2E3D3A]"
        >
          <a
            href="#book-catalog"
            className="transition-colors hover:text-[#10201F]"
          >
            Library
          </a>
          <span aria-hidden="true" className="text-[#4E5E58]/60">
            ·
          </span>
          <a
            href="#curated-shelves"
            className="transition-colors hover:text-[#10201F]"
          >
            Shelves
          </a>
          <span aria-hidden="true" className="text-[#4E5E58]/60">
            ·
          </span>
          {onSwitchRealm ? (
            <button
              type="button"
              onClick={handleRealmClick}
              className="uppercase tracking-[0.18em] transition-colors hover:text-[#1F55A8]"
            >
              Manga
            </button>
          ) : (
            <Link href="/manga" className="transition-colors hover:text-[#1F55A8]">
              Manga
            </Link>
          )}
          <span aria-hidden="true" className="text-[#4E5E58]/60">
            ·
          </span>
          <a
            href="#field-notes"
            className="transition-colors hover:text-[#10201F]"
          >
            Field Notes
          </a>
        </nav>

        {/* Right: Utility & dark CTA pill */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Desktop secondary controls (hidden <=900px) */}
          <div className="hidden min-[901px]:flex items-center gap-2">
            {onToggleReadMode && (
              <button
                type="button"
                onClick={onToggleReadMode}
                title="Toggle focused reading mode"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition ${
                  readMode
                    ? 'border-[#0E7A5F] bg-[#0E7A5F] text-[#F3F0E7]'
                    : 'border-[rgba(16,32,31,0.16)] bg-[rgba(243,240,231,0.58)] text-[#2E3D3A] hover:border-[#10201F]/35 hover:text-[#10201F]'
                }`}
              >
                <Eye className="h-3 w-3" />
                <span>{readMode ? 'Calm On' : 'Calm'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCheckUpdate}
              disabled={updating}
              title="Refresh app cache & load latest updates"
              aria-label="Update website"
              className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(16,32,31,0.16)] bg-[rgba(243,240,231,0.62)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#2E3D3A] backdrop-blur-md transition hover:border-[#10201F]/40 hover:text-[#10201F] disabled:opacity-70"
            >
              <RefreshCw
                className={`h-3 w-3 text-[#0E7A5F] ${updating ? 'animate-spin' : ''}`}
              />
              <span>{updateLabel}</span>
            </button>

            {onOpenRequestModal && (
              <button
                type="button"
                onClick={onOpenRequestModal}
                className="font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#2E3D3A] px-2.5 py-1.5 transition-colors hover:text-[#10201F]"
              >
                Request
              </button>
            )}
          </div>

          {/* Manga Section CTA — Classic indigo-purple button */}
          {onSwitchRealm ? (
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
              <Flame className="h-3.5 w-3.5 text-indigo-200" />
              <span>Manga</span>
              <span className="hidden sm:inline">Section</span>
            </Link>
          )}

          {/* Mobile Drawer Trigger (<=900px) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="min-[901px]:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(16,32,31,0.18)] bg-[rgba(243,240,231,0.78)] text-[#10201F] backdrop-blur-md transition hover:border-[#10201F]/40"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Action Drawer (<=900px) */}
      {mobileMenuOpen && (
        <div className="min-[901px]:hidden mx-4 mb-3 rounded-[20px] border border-[rgba(16,32,31,0.14)] bg-[rgba(243,240,231,0.96)] p-4 shadow-[0_20px_50px_rgba(16,32,31,0.14)] backdrop-blur-xl">
          <div className="mb-3 flex flex-wrap gap-2">
            <a
              href="#book-catalog"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(16,32,31,0.14)] bg-white/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#10201F]"
            >
              <Search className="h-3 w-3 text-[#1F55A8]" />
              Library
            </a>
            <a
              href="#field-notes"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(16,32,31,0.14)] bg-white/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#10201F]"
            >
              Field Notes
            </a>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {onToggleReadMode && (
              <button
                type="button"
                onClick={() => {
                  onToggleReadMode();
                  setMobileMenuOpen(false);
                }}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold ${
                  readMode
                    ? 'border-[#0E7A5F] bg-[#0E7A5F] text-[#F3F0E7]'
                    : 'border-[rgba(16,32,31,0.14)] bg-white/75 text-[#10201F]'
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
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[rgba(16,32,31,0.14)] bg-white/75 px-3 text-xs font-semibold text-[#10201F]"
              >
                <MailPlus className="h-4 w-4 text-[#B8862A]" />
                Request Book
              </button>
            ) : (
              <Link
                href="/#request-book"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[rgba(16,32,31,0.14)] bg-white/75 px-3 text-xs font-semibold text-[#10201F]"
              >
                <MailPlus className="h-4 w-4 text-[#B8862A]" />
                Request Book
              </Link>
            )}

            <button
              type="button"
              onClick={handleCheckUpdate}
              disabled={updating}
              aria-label="Update website mobile"
              className="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[rgba(16,32,31,0.14)] bg-white/75 px-3 text-xs font-semibold text-[#10201F] disabled:opacity-70"
            >
              <RefreshCw
                className={`h-4 w-4 text-[#0E7A5F] ${updating ? 'animate-spin' : ''}`}
              />
              {updateLabel}
            </button>

            {onSwitchRealm && (
              <button
                type="button"
                onClick={handleRealmClick}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-indigo-400/50 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-700 px-3 text-xs font-bold text-white shadow-[0_4px_14px_rgba(99,102,241,0.4)]"
              >
                <Flame className="h-4 w-4 text-indigo-200" />
                Manga Section
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
