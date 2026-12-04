'use client';

export interface CachedSpan {
  begin: number;
  end: number;
  data: Uint8Array;
}

interface BookPreloadState {
  token?: string;
  size?: number;
  ts: number;
  chunkSize: number;
  spans: CachedSpan[];
  tokenPromise?: Promise<{ token: string; size?: number } | null>;
  bootPromise?: Promise<void>;
}

const MAX_CLIENT_CACHE_BYTES = 40 * 1024 * 1024;
const STATE_TTL_MS = 45 * 60 * 1000;

const bookStates = new Map<string, BookPreloadState>();

function getOrCreateState(bookId: string): BookPreloadState {
  let st = bookStates.get(bookId);
  if (!st) {
    st = { ts: Date.now(), chunkSize: 16384, spans: [] };
    // Rehydrate token/size from sessionStorage if warm
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem(`bookish_read_meta_${bookId}`);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            token?: string;
            size?: number;
            ts?: number;
          };
          if (parsed.token && parsed.ts && Date.now() - parsed.ts < STATE_TTL_MS) {
            st.token = parsed.token;
            st.size = parsed.size;
            st.ts = parsed.ts;
          }
        }
      } catch {}
    }
    bookStates.set(bookId, st);
  }
  return st;
}

function pruneClientSpansIfNeeded() {
  let total = 0;
  for (const st of bookStates.values()) {
    for (const sp of st.spans) total += sp.data.byteLength;
  }
  if (total <= MAX_CLIENT_CACHE_BYTES) return;
  for (const [id, st] of bookStates.entries()) {
    if (total <= MAX_CLIENT_CACHE_BYTES) break;
    if (st.spans.length > 0) {
      let freed = 0;
      for (const sp of st.spans) freed += sp.data.byteLength;
      st.spans = [];
      st.bootPromise = undefined;
      total -= freed;
      if (!st.token) bookStates.delete(id);
    }
  }
}

export function addCachedSpan(bookId: string, begin: number, data: Uint8Array) {
  const st = getOrCreateState(bookId);
  const end = begin + data.byteLength;
  // Skip duplicate span already covered
  for (const existing of st.spans) {
    if (begin >= existing.begin && end <= existing.end) {
      return;
    }
  }
  st.spans.push({ begin, end, data });
  pruneClientSpansIfNeeded();
}

export function getCachedSlice(
  bookId: string,
  begin: number,
  end: number
): Uint8Array | null {
  const st = bookStates.get(bookId);
  if (!st || st.spans.length === 0) return null;

  for (const sp of st.spans) {
    if (begin >= sp.begin && end <= sp.end) {
      return sp.data.subarray(begin - sp.begin, end - sp.begin);
    }
  }

  // Assemble if multiple adjacent cached spans cover [begin, end)
  const out = new Uint8Array(end - begin);
  let cursor = begin;
  while (cursor < end) {
    const match = st.spans.find((sp) => cursor >= sp.begin && cursor < sp.end);
    if (!match) return null;
    const takeEnd = Math.min(end, match.end);
    out.set(match.data.subarray(cursor - match.begin, takeEnd - match.begin), cursor - begin);
    cursor = takeEnd;
  }
  return out;
}

export function getBookChunkSize(bookId: string, fallback = 262144): number {
  return bookStates.get(bookId)?.chunkSize || fallback;
}

export async function ensureBookToken(
  bookId: string,
  knownSize?: number
): Promise<{ token: string; size?: number } | null> {
  const st = getOrCreateState(bookId);
  if (st.token && Date.now() - st.ts < STATE_TTL_MS) {
    return { token: st.token, size: st.size || knownSize };
  }
  if (st.tokenPromise) return st.tokenPromise;

  st.tokenPromise = fetch(`/api/read/${encodeURIComponent(bookId)}`, {
    method: 'POST',
    cache: 'no-store',
  })
    .then(async (res) => {
      if (!res.ok) return null;
      const data = (await res.json()) as { token?: string; size?: number };
      if (!data.token) return null;
      st.token = data.token;
      st.size = data.size || knownSize;
      st.ts = Date.now();
      try {
        sessionStorage.setItem(
          `bookish_read_meta_${bookId}`,
          JSON.stringify({ token: st.token, size: st.size, ts: st.ts })
        );
      } catch {}
      return { token: st.token, size: st.size };
    })
    .catch(() => null)
    .finally(() => {
      st.tokenPromise = undefined;
    });

  return st.tokenPromise;
}

function parseBootBundle(bookId: string, buf: ArrayBuffer) {
  if (buf.byteLength < 8) return;
  const view = new DataView(buf);
  const chunkSize = view.getUint32(0, true);
  const count = view.getUint32(4, true);
  const st = getOrCreateState(bookId);
  if (chunkSize >= 4096) {
    st.chunkSize = chunkSize;
  }
  let offset = 8;
  for (let i = 0; i < count; i++) {
    if (offset + 8 > buf.byteLength) break;
    const begin = view.getUint32(offset, true);
    const len = view.getUint32(offset + 4, true);
    offset += 8;
    if (offset + len > buf.byteLength) break;
    addCachedSpan(bookId, begin, new Uint8Array(buf, offset, len));
    offset += len;
  }
}

export async function ensureMangaBootLoaded(
  bookId: string,
  knownSize?: number
): Promise<{ token: string; size?: number } | null> {
  const auth = await ensureBookToken(bookId, knownSize);
  if (!auth) return null;

  const st = getOrCreateState(bookId);
  if (st.spans.length > 0) return auth;
  if (st.bootPromise) {
    await st.bootPromise;
    return auth;
  }

  st.bootPromise = fetch(`/api/read/${encodeURIComponent(bookId)}?boot=1`, {
    headers: { 'x-bookish-token': auth.token },
  })
    .then(async (res) => {
      if (!res.ok) return;
      const buf = await res.arrayBuffer();
      parseBootBundle(bookId, buf);
    })
    .catch(() => {})
    .finally(() => {
      // Allow retry only if nothing arrived
      if (st.spans.length === 0) {
        st.bootPromise = undefined;
      }
    });

  await st.bootPromise;
  return auth;
}

export function warmMangaBook(bookId: string, knownSize?: number): void {
  void ensureMangaBootLoaded(bookId, knownSize);
}
