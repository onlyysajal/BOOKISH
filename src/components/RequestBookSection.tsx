'use client';

import { useState, useSyncExternalStore } from 'react';
import { BookPlus, CheckCircle2, Send, Sparkles } from 'lucide-react';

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

export default function RequestBookSection() {
  const [bookName, setBookName] = useState('');
  const [author, setAuthor] = useState('');
  const [language, setLanguage] = useState('Hindi');
  const [requesterName, setRequesterName] = useState('');
  const [requesterEmail, setRequesterEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [website, setWebsite] = useState(''); // honeypot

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
          requesterEmail,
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
      ].slice(0, 6);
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

  return (
    <section
      id="request-book"
      className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 lg:px-8"
    >
      <div className="overflow-hidden rounded-3xl border border-amber-300/20 bg-[#140d09]/85 p-6 shadow-2xl shadow-black/70 backdrop-blur-xl sm:p-10">
        <div className="grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-2 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/25 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200">
                <BookPlus className="h-3.5 w-3.5 text-amber-300" />
                Contact &amp; Book Requests
              </div>
              <h2 className="mt-4 font-serif text-3xl font-bold text-amber-50">
                Can&apos;t Find Your Book?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-amber-100/75">
                Write the name of the book you want us to add to the BOOKISH
                library. Our serverless request desk logs every title for the
                next shelf update.
              </p>
            </div>

            {recentRequests.length > 0 && (
              <div className="mt-6 rounded-2xl border border-amber-200/15 bg-black/35 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Your Requested Books
                </p>
                <ul className="mt-2.5 space-y-2 text-xs text-amber-100/85">
                  {recentRequests.map((item) => (
                    <li
                      key={item.requestId}
                      className="flex items-center justify-between gap-2 border-b border-amber-200/10 pb-1.5 last:border-none last:pb-0"
                    >
                      <span className="truncate font-medium">
                        {item.bookName}
                      </span>
                      <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                        {item.language}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 lg:col-span-3">
            {/* Honeypot */}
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
              <label
                htmlFor="req-book-name"
                className="mb-1.5 block text-xs font-medium text-amber-200"
              >
                Book Name <span className="text-amber-400">*</span>
              </label>
              <input
                id="req-book-name"
                type="text"
                required
                value={bookName}
                onChange={(e) => setBookName(e.target.value)}
                placeholder="e.g., Rich Dad Poor Dad (Hindi) or Godan by Premchand"
                className="w-full rounded-xl border border-amber-200/20 bg-black/45 px-4 py-2.5 text-sm text-amber-50 placeholder:text-amber-200/40 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="req-author"
                  className="mb-1.5 block text-xs font-medium text-amber-200"
                >
                  Author / Edition (Optional)
                </label>
                <input
                  id="req-author"
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Author name"
                  className="w-full rounded-xl border border-amber-200/20 bg-black/45 px-4 py-2.5 text-sm text-amber-50 placeholder:text-amber-200/40 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                />
              </div>

              <div>
                <label
                  htmlFor="req-language"
                  className="mb-1.5 block text-xs font-medium text-amber-200"
                >
                  Preferred Language
                </label>
                <select
                  id="req-language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full rounded-xl border border-amber-200/20 bg-[#120c08] px-4 py-2.5 text-sm text-amber-50 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                >
                  <option value="Hindi">Hindi</option>
                  <option value="English">English</option>
                  <option value="Hindi & English">Hindi &amp; English</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="req-name"
                  className="mb-1.5 block text-xs font-medium text-amber-200"
                >
                  Your Name (Optional)
                </label>
                <input
                  id="req-name"
                  type="text"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  placeholder="Reader name"
                  className="w-full rounded-xl border border-amber-200/20 bg-black/45 px-4 py-2.5 text-sm text-amber-50 placeholder:text-amber-200/40 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                />
              </div>

              <div>
                <label
                  htmlFor="req-email"
                  className="mb-1.5 block text-xs font-medium text-amber-200"
                >
                  Email for Notify (Optional)
                </label>
                <input
                  id="req-email"
                  type="email"
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-amber-200/20 bg-black/45 px-4 py-2.5 text-sm text-amber-50 placeholder:text-amber-200/40 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="req-notes"
                className="mb-1.5 block text-xs font-medium text-amber-200"
              >
                Notes or Message (Optional)
              </label>
              <textarea
                id="req-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any specific edition, volume, or category suggestion..."
                className="w-full rounded-xl border border-amber-200/20 bg-black/45 px-4 py-2.5 text-sm text-amber-50 placeholder:text-amber-200/40 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-red-400/30 bg-red-950/50 px-3.5 py-2 text-xs text-red-200">
                {error}
              </p>
            )}

            {successMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-400/30 bg-emerald-950/50 px-3.5 py-2.5 text-xs text-emerald-200">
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
              {submitting ? 'Sending Request...' : 'Submit Book Request'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
