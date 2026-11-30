'use client';

import { useState, useSyncExternalStore } from 'react';
import {
  BookPlus,
  CheckCircle2,
  PhoneCall,
  Send,
  Sparkles,
  UserCheck,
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
  dayMode = false,
}: {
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
    ? 'w-full rounded-xl border border-amber-900/20 bg-white/90 px-3.5 py-2.5 text-sm text-[#22150c] placeholder:text-amber-900/45 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500/20'
    : 'w-full rounded-xl border border-amber-200/20 bg-black/55 px-3.5 py-2.5 text-sm text-amber-50 placeholder:text-amber-200/40 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20';

  const labelClass = dayMode
    ? 'mb-1 block text-xs font-semibold text-[#4a301d]'
    : 'mb-1 block text-xs font-medium text-amber-200';

  return (
    <section
      id="contact-section"
      className="mx-auto max-w-7xl px-3 pb-7 sm:px-6 lg:px-8"
    >
      <div
        id="request-book"
        className={`overflow-hidden rounded-2xl sm:rounded-3xl border p-4 sm:p-7 shadow-2xl transition-colors duration-300 ${
          dayMode
            ? 'border-amber-900/15 bg-[#fff9ee]/92 text-[#22150c] shadow-amber-950/15'
            : 'border-amber-300/25 bg-[#130c08]/90 text-amber-50 shadow-black/70'
        }`}
      >
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          {/* Left: Owner & Phone Contact Card */}
          <div className="lg:col-span-5 space-y-4">
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wider uppercase ${
                dayMode
                  ? 'border-amber-700/25 bg-amber-100 text-amber-900'
                  : 'border-amber-300/30 bg-amber-500/15 text-amber-200'
              }`}
            >
              <BookPlus className="h-3.5 w-3.5 text-amber-500" />
              Contact &amp; Book Requests
            </div>

            <h2 className="font-serif text-2xl sm:text-3xl font-bold">
              Need a Specific Book? Request It Directly
            </h2>

            <p
              className={`text-xs sm:text-sm leading-relaxed ${
                dayMode ? 'text-[#5b3e28]' : 'text-amber-100/75'
              }`}
            >
              Write the name of any book you want added to BOOKISH, or contact
              the library owner directly.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              <div
                className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${
                  dayMode
                    ? 'border-amber-900/15 bg-amber-50/80'
                    : 'border-amber-200/15 bg-black/45'
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-500">
                  <UserCheck className="h-4 w-4" />
                </span>
                <div>
                  <span
                    className={`block text-[10px] uppercase tracking-wider ${
                      dayMode ? 'text-amber-800' : 'text-amber-300/75'
                    }`}
                  >
                    Library Owner
                  </span>
                  <span className="font-serif text-sm sm:text-base font-bold">
                    Sajal Srivastava
                  </span>
                </div>
              </div>

              <a
                href="tel:8808987671"
                className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                  dayMode
                    ? 'border-amber-700/30 bg-amber-100/80 hover:bg-amber-200/70'
                    : 'border-amber-400/30 bg-amber-500/10 hover:bg-amber-500/20'
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-stone-950">
                  <PhoneCall className="h-4 w-4" />
                </span>
                <div>
                  <span
                    className={`block text-[10px] uppercase tracking-wider ${
                      dayMode ? 'text-amber-900' : 'text-amber-300/85'
                    }`}
                  >
                    Direct Contact Number
                  </span>
                  <span className="text-sm sm:text-base font-bold tracking-wide">
                    +91 8808987671
                  </span>
                </div>
              </a>
            </div>

            {recentRequests.length > 0 && (
              <div
                className={`rounded-xl border p-3 ${
                  dayMode
                    ? 'border-amber-900/15 bg-amber-50/70'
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
                      <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-300">
                        {item.language}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right: Request Form */}
          <form onSubmit={handleSubmit} className="space-y-3 lg:col-span-7">
            <input
              type="text"
              name="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              className="hidden"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="req-book-name" className={labelClass}>
                  Book Name You Want <span className="text-amber-500">*</span>
                </label>
                <input
                  id="req-book-name"
                  type="text"
                  required
                  value={bookName}
                  onChange={(e) => setBookName(e.target.value)}
                  placeholder="Write the exact name of the book..."
                  className={inputClass}
                />
              </div>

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
                  placeholder="Your name"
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
              {submitting ? 'Submitting Request...' : 'Request This Book'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
