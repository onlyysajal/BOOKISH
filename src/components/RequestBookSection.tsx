'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  BookPlus,
  CheckCircle2,
  Send,
  Sparkles,
  X,
} from 'lucide-react';

interface SubmittedRequest {
  requestId: string;
  bookName: string;
  author: string;
  language: string;
  receivedAt: string;
}

const STORAGE_KEY = 'bookish_submitted_requests';
const STORAGE_EVENT = 'bookish_requests_updated';

function getStoredRequestsSnapshot(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || '[]';
  } catch {
    return '[]';
  }
}

function getServerSnapshot(): string {
  return '[]';
}

function subscribeRequests(callback: () => void): () => void {
  const handler = () => callback();
  window.addEventListener('storage', handler);
  window.addEventListener(STORAGE_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(STORAGE_EVENT, handler);
  };
}

export default function RequestBookSection({
  isOpen = false,
  onClose,
  dayMode = false,
}: {
  isOpen?: boolean;
  onClose?: () => void;
  dayMode?: boolean;
}) {
  const [bookName, setBookName] = useState('');
  const [author, setAuthor] = useState('');
  const [language, setLanguage] = useState('Hindi');
  const [requesterName, setRequesterName] = useState('');
  const [notes, setNotes] = useState('');
  const [website, setWebsite] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const rawRequests = useSyncExternalStore(
    subscribeRequests,
    getStoredRequestsSnapshot,
    getServerSnapshot
  );

  let recentRequests: SubmittedRequest[] = [];
  try {
    recentRequests = JSON.parse(rawRequests) as SubmittedRequest[];
  } catch {
    recentRequests = [];
  }

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (bookName.trim().length < 2) {
      setError('Please enter the name of the book you are looking for.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/request-book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookName,
          author,
          language,
          requesterName,
          notes,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit your request.');
        return;
      }

      setSuccessMsg(data.message);
      const nextList: SubmittedRequest[] = [
        {
          requestId: data.requestId,
          bookName: data.bookName,
          author: data.author,
          language: data.language,
          receivedAt: data.receivedAt,
        },
        ...recentRequests,
      ].slice(0, 5);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
        window.dispatchEvent(new Event(STORAGE_EVENT));
      } catch {
        // Ignore storage errors
      }

      setBookName('');
      setAuthor('');
      setNotes('');
    } catch {
      setError('Network error while submitting your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = dayMode
    ? 'w-full rounded-xl border border-amber-900/20 bg-white/95 px-3.5 py-2.5 text-sm text-[#22150c] placeholder:text-amber-900/45 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500/20'
    : 'w-full rounded-xl border border-amber-200/20 bg-black/55 px-3.5 py-2.5 text-sm text-amber-50 placeholder:text-amber-200/40 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20';

  const labelClass = dayMode
    ? 'mb-1 block text-xs font-semibold text-[#4a301d]'
    : 'mb-1 block text-xs font-medium text-amber-200';

  return (
    <div
      id="request-book"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Request a Book"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3 py-6 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-xl rounded-3xl border p-5 sm:p-7 shadow-2xl transition-colors ${
          dayMode
            ? 'border-amber-900/20 bg-[#fffaf0] text-[#22150c]'
            : 'border-amber-300/30 bg-[#140d09] text-amber-50'
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Request Book form"
          className="absolute top-4 right-4 rounded-full p-1.5 text-amber-400 hover:bg-amber-500/15"
        >
          <X className="h-5 w-5" />
        </button>

        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wider uppercase ${
            dayMode
              ? 'border-amber-700/25 bg-amber-100 text-amber-900'
              : 'border-amber-300/30 bg-amber-500/15 text-amber-200'
          }`}
        >
          <BookPlus className="h-3.5 w-3.5 text-amber-500" />
          Request a Book
        </div>

        <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-bold">
          Which Book Would You Like Next?
        </h2>
        <p
          className={`mt-1.5 text-xs sm:text-sm ${
            dayMode ? 'text-[#5b3e28]' : 'text-amber-100/75'
          }`}
        >
          Write the name of any Hindi or English book and our editorial desk
          will queue it for upcoming shelf additions.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
          />

          <div>
            <label htmlFor="req-book-name" className={labelClass}>
              Book Name You Want <span className="text-amber-500">*</span>
            </label>
            <input
              id="req-book-name"
              type="text"
              required
              autoFocus
              value={bookName}
              onChange={(e) => setBookName(e.target.value)}
              placeholder="Write the exact name of the book..."
              className={inputClass}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="req-author" className={labelClass}>
                Author (Optional)
              </label>
              <input
                id="req-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author name"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="req-language" className={labelClass}>
                Language
              </label>
              <select
                id="req-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className={inputClass}
              >
                <option value="Hindi">Hindi</option>
                <option value="English">English</option>
                <option value="Hindi & English">Hindi &amp; English</option>
              </select>
            </div>

            <div>
              <label htmlFor="req-name" className={labelClass}>
                Your Name (Optional)
              </label>
              <input
                id="req-name"
                type="text"
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                placeholder="Reader name"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="req-notes" className={labelClass}>
                Notes (Optional)
              </label>
              <input
                id="req-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Edition or message..."
                className={inputClass}
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-red-500/35 bg-red-950/50 px-3.5 py-2 text-xs text-red-200">
              {error}
            </p>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/60 px-3.5 py-2 text-xs text-emerald-100">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-3 text-sm font-semibold text-stone-950 shadow-lg shadow-amber-500/20 transition hover:from-amber-300 hover:to-amber-400 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Submitting Request...' : 'Submit Book Request'}
          </button>
        </form>

        {recentRequests.length > 0 && (
          <div
            className={`mt-4 rounded-xl border p-3 ${
              dayMode
                ? 'border-amber-900/15 bg-amber-50/80'
                : 'border-amber-200/15 bg-black/40'
            }`}
          >
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-500">
              <Sparkles className="h-3 w-3" />
              Recently Requested
            </p>
            <ul className="mt-2 space-y-1 text-xs">
              {recentRequests.slice(0, 3).map((item) => (
                <li
                  key={item.requestId}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate">{item.bookName}</span>
                  <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-500">
                    {item.language}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
