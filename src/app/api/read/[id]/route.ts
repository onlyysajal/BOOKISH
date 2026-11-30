import { NextRequest, NextResponse } from 'next/server';
import { getBookById } from '@/lib/books';
import { createReadToken, verifyReadToken } from '@/lib/read-token';

// Bounded in-memory serverless cache for small/medium PDFs (<= 8 MB, max 32 MB total)
// so PDF.js sequential Range requests (trailer, xref, pages) resolve in <1ms after first fetch.
interface CachedPdf {
  buffer: Uint8Array;
  createdAt: number;
}

const MAX_CACHEABLE_BYTES = 8 * 1024 * 1024;
const MAX_TOTAL_CACHE_BYTES = 32 * 1024 * 1024;
const CACHE_TTL_MS = 5 * 60 * 1000;

const globalCache = globalThis as unknown as {
  __bookishPdfCache?: Map<string, CachedPdf>;
  __bookishMetaCache?: Map<string, { size: number; url: string; ts: number }>;
};

const pdfCache = (globalCache.__bookishPdfCache ??= new Map());
const metaCache = (globalCache.__bookishMetaCache ??= new Map());

function pruneCacheIfNeeded() {
  const now = Date.now();
  let totalBytes = 0;
  for (const [k, v] of pdfCache.entries()) {
    if (now - v.createdAt > CACHE_TTL_MS) {
      pdfCache.delete(k);
    } else {
      totalBytes += v.buffer.byteLength;
    }
  }
  while (totalBytes > MAX_TOTAL_CACHE_BYTES && pdfCache.size > 0) {
    const oldestKey = pdfCache.keys().next().value;
    if (!oldestKey) break;
    const item = pdfCache.get(oldestKey);
    if (item) totalBytes -= item.buffer.byteLength;
    pdfCache.delete(oldestKey);
  }
}

function isBlockedNavigation(req: NextRequest): boolean {
  const dest = req.headers.get('sec-fetch-dest');
  const mode = req.headers.get('sec-fetch-mode');
  return dest === 'document' || mode === 'navigate';
}

function buildDriveUrls(id: string): string[] {
  return [
    `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`,
    `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}&confirm=t`,
  ];
}

function serveFromBuffer(
  buf: Uint8Array,
  rangeHeader: string | null,
  method: 'GET' | 'HEAD'
) {
  const total = buf.byteLength;
  const baseHeaders = new Headers({
    'Content-Type': 'application/octet-stream',
    'Content-Disposition': 'inline',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store, private, no-transform',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow',
  });

  if (rangeHeader) {
    const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(total - 1, parseInt(match[2], 10)) : total - 1;
      if (start <= end && start < total) {
        const slice = buf.subarray(start, end + 1);
        baseHeaders.set('Content-Range', `bytes ${start}-${end}/${total}`);
        baseHeaders.set('Content-Length', String(slice.byteLength));
        return new NextResponse(method === 'HEAD' ? null : Buffer.from(slice), {
          status: 206,
          headers: baseHeaders,
        });
      }
    }
  }

  baseHeaders.set('Content-Length', String(total));
  return new NextResponse(method === 'HEAD' ? null : Buffer.from(buf), {
    status: 200,
    headers: baseHeaders,
  });
}

async function resolveDriveMeta(id: string): Promise<{ size: number; url: string } | null> {
  const cached = metaCache.get(id);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return { size: cached.size, url: cached.url };
  }
  for (const driveUrl of buildDriveUrls(id)) {
    try {
      const head = await fetch(driveUrl, {
        method: 'HEAD',
        headers: { 'User-Agent': 'Mozilla/5.0' },
        redirect: 'follow',
        signal: AbortSignal.timeout(4000),
      });
      const ct = head.headers.get('content-type') || '';
      const len = Number(head.headers.get('content-length') || 0);
      if (head.ok && !ct.includes('text/html') && len > 0) {
        metaCache.set(id, { size: len, url: head.url || driveUrl, ts: Date.now() });
        return { size: len, url: head.url || driveUrl };
      }
    } catch {
      // Try next URL
    }
  }
  return null;
}

async function proxyDrivePdf(req: NextRequest, id: string, method: 'GET' | 'HEAD') {
  const book = getBookById(id);
  if (!book) {
    return NextResponse.json({ error: 'Book not found' }, { status: 404 });
  }

  if (isBlockedNavigation(req)) {
    return NextResponse.json(
      { error: 'Direct downloading is disabled. Open this book inside Bookish Reader.' },
      { status: 403 }
    );
  }

  const token = req.headers.get('x-bookish-token');
  if (!verifyReadToken(id, token)) {
    return NextResponse.json({ error: 'Invalid or expired reader session' }, { status: 403 });
  }

  const rangeHeader = req.headers.get('range');

  // 1. Serve instantaneously from memory cache if already loaded
  const cachedPdf = pdfCache.get(id);
  if (cachedPdf && Date.now() - cachedPdf.createdAt < CACHE_TTL_MS) {
    return serveFromBuffer(cachedPdf.buffer, rangeHeader, method);
  }

  // 2. If file <= 8MB and this is a GET without Range or first chunk, warm full buffer in 1 upstream fetch
  const meta = await resolveDriveMeta(id);
  if (
    method === 'GET' &&
    meta &&
    meta.size > 0 &&
    meta.size <= MAX_CACHEABLE_BYTES
  ) {
    try {
      const fullRes = await fetch(meta.url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        redirect: 'follow',
        cache: 'no-store',
      });
      const ct = fullRes.headers.get('content-type') || '';
      if (fullRes.ok && !ct.includes('text/html')) {
        const arr = new Uint8Array(await fullRes.arrayBuffer());
        pruneCacheIfNeeded();
        pdfCache.set(id, { buffer: arr, createdAt: Date.now() });
        return serveFromBuffer(arr, rangeHeader, 'GET');
      }
    } catch {
      // Fall through to streaming Range proxy
    }
  }

  // 3. Direct streaming Range proxy for large books (> 8 MB)
  const upstreamHeaders: Record<string, string> = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  };
  if (rangeHeader) {
    upstreamHeaders['Range'] = rangeHeader;
  }

  const urls = meta ? [meta.url, ...buildDriveUrls(id)] : buildDriveUrls(id);
  for (const driveUrl of urls) {
    try {
      const upstream = await fetch(driveUrl, {
        method,
        headers: upstreamHeaders,
        redirect: 'follow',
        cache: 'no-store',
      });

      const contentType = upstream.headers.get('content-type') || '';
      if (contentType.includes('text/html')) continue;

      if (upstream.ok || upstream.status === 206) {
        const resHeaders = new Headers({
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': 'inline',
          'Cache-Control': 'no-store, private, no-transform',
          'X-Content-Type-Options': 'nosniff',
          'X-Robots-Tag': 'noindex, nofollow',
        });

        const acceptRanges = upstream.headers.get('accept-ranges');
        if (acceptRanges) resHeaders.set('Accept-Ranges', acceptRanges);
        const contentRange = upstream.headers.get('content-range');
        if (contentRange) resHeaders.set('Content-Range', contentRange);
        const contentLength = upstream.headers.get('content-length');
        if (contentLength) resHeaders.set('Content-Length', contentLength);

        return new NextResponse(method === 'HEAD' ? null : upstream.body, {
          status: upstream.status,
          headers: resHeaders,
        });
      }
    } catch {
      // Fallback to next URL
    }
  }

  return NextResponse.json(
    { error: 'Unable to stream book from archive right now' },
    { status: 502 }
  );
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyDrivePdf(req, id, 'GET');
}

export async function HEAD(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyDrivePdf(req, id, 'HEAD');
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const book = getBookById(id);
  if (!book) {
    return NextResponse.json({ error: 'Book not found' }, { status: 404 });
  }
  if (isBlockedNavigation(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const token = createReadToken(id, 3600);
  const cachedPdf = pdfCache.get(id);
  const meta = cachedPdf
    ? { size: cachedPdf.buffer.byteLength }
    : await resolveDriveMeta(id);

  return NextResponse.json(
    {
      token,
      expiresIn: 3600,
      size: meta?.size || undefined,
    },
    {
      headers: {
        'Cache-Control': 'no-store, private',
      },
    }
  );
}
