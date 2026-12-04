import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getBookById } from '@/lib/books';
import { createReadToken, verifyReadToken } from '@/lib/read-token';

// Bounded in-memory serverless cache for PDFs (<= 24 MB, max 64 MB total) and
// recent Range slices (<= 2 MB each, max 24 MB total) so manga trailer/xref/page
// requests resolve instantaneously without repeated Google Drive round-trips.
interface CachedPdf {
  buffer: Uint8Array;
  createdAt: number;
}

const MAX_CACHEABLE_BYTES = 24 * 1024 * 1024;
const MAX_TOTAL_CACHE_BYTES = 64 * 1024 * 1024;
const MAX_RANGE_CACHEABLE_BYTES = 2 * 1024 * 1024;
const MAX_TOTAL_RANGE_BYTES = 24 * 1024 * 1024;
const CACHE_TTL_MS = 5 * 60 * 1000;

const globalCache = globalThis as unknown as {
  __bookishPdfCache?: Map<string, CachedPdf>;
  __bookishRangeCache?: Map<string, { data: Uint8Array; totalSize: number; contentRange?: string; ts: number }>;
  __bookishMetaCache?: Map<string, { size: number; url: string; ts: number }>;
};

const pdfCache = (globalCache.__bookishPdfCache ??= new Map());
const rangeCache = (globalCache.__bookishRangeCache ??= new Map());
const metaCache = (globalCache.__bookishMetaCache ??= new Map());

function pruneRangeCacheIfNeeded() {
  const now = Date.now();
  let totalBytes = 0;
  for (const [k, v] of rangeCache.entries()) {
    if (now - v.ts > CACHE_TTL_MS) {
      rangeCache.delete(k);
    } else {
      totalBytes += v.data.byteLength;
    }
  }
  while (totalBytes > MAX_TOTAL_RANGE_BYTES && rangeCache.size > 0) {
    const oldestKey = rangeCache.keys().next().value;
    if (!oldestKey) break;
    const item = rangeCache.get(oldestKey);
    if (item) totalBytes -= item.data.byteLength;
    rangeCache.delete(oldestKey);
  }
}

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

async function resolveLocalPdfPath(localPath: string): Promise<string | null> {
  const root = path.resolve(/*turbopackIgnore: true*/ process.cwd());
  const full = path.resolve(/*turbopackIgnore: true*/ root, localPath);
  if (!full.startsWith(root + path.sep)) return null;
  try {
    const stat = await fs.stat(/*turbopackIgnore: true*/ full);
    return stat.isFile() ? full : null;
  } catch {
    return null;
  }
}

async function serveLocalPdf(
  id: string,
  localPath: string,
  rangeHeader: string | null,
  method: 'GET' | 'HEAD'
) {
  const full = await resolveLocalPdfPath(localPath);
  if (!full) {
    // Vercel serverless fallback: stream exact HTTP 206 byte ranges from GitHub Raw CDN
    if (method === 'GET' && rangeHeader) {
      const rangeKey = `${id}:${rangeHeader}`;
      const cachedSlice = rangeCache.get(rangeKey);
      if (cachedSlice && Date.now() - cachedSlice.ts < CACHE_TTL_MS) {
        const headers = new Headers({
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': 'inline',
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'no-store, private, no-transform',
          'X-Content-Type-Options': 'nosniff',
          'X-Robots-Tag': 'noindex, nofollow',
          'Content-Length': String(cachedSlice.data.byteLength),
        });
        if (cachedSlice.contentRange) {
          headers.set('Content-Range', cachedSlice.contentRange);
        }
        return new NextResponse(Buffer.from(cachedSlice.data), {
          status: cachedSlice.contentRange ? 206 : 200,
          headers,
        });
      }
    }

    const encodedPath = localPath
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    const rawUrl = `https://raw.githubusercontent.com/onlyysajal/BOOKISH/main/${encodedPath}`;
    const upstreamHeaders: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0',
    };
    if (rangeHeader) {
      upstreamHeaders['Range'] = rangeHeader;
    }

    const upstream = await fetch(rawUrl, {
      method,
      headers: upstreamHeaders,
      cache: 'no-store',
    });
    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json({ error: 'Manga file not available' }, { status: 404 });
    }
    const resHeaders = new Headers({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': 'inline',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store, private, no-transform',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
    });
    const cr = upstream.headers.get('content-range');
    if (cr) resHeaders.set('Content-Range', cr);
    const cl = upstream.headers.get('content-length');
    if (cl) resHeaders.set('Content-Length', cl);

    const lenNum = Number(cl || 0);
    if (method === 'GET' && rangeHeader && lenNum > 0 && lenNum <= MAX_RANGE_CACHEABLE_BYTES) {
      const arr = new Uint8Array(await upstream.arrayBuffer());
      pruneRangeCacheIfNeeded();
      rangeCache.set(`${id}:${rangeHeader}`, {
        data: arr,
        totalSize: lenNum,
        contentRange: cr || undefined,
        ts: Date.now(),
      });
      resHeaders.set('Content-Length', String(arr.byteLength));
      return new NextResponse(Buffer.from(arr), {
        status: upstream.status,
        headers: resHeaders,
      });
    }

    return new NextResponse(method === 'HEAD' ? null : upstream.body, {
      status: upstream.status,
      headers: resHeaders,
    });
  }
  const stat = await fs.stat(/*turbopackIgnore: true*/ full);
  const total = stat.size;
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
        const len = end - start + 1;
        baseHeaders.set('Content-Range', `bytes ${start}-${end}/${total}`);
        baseHeaders.set('Content-Length', String(len));
        if (method === 'HEAD') {
          return new NextResponse(null, { status: 206, headers: baseHeaders });
        }
        const fh = await fs.open(/*turbopackIgnore: true*/ full, 'r');
        try {
          const slice = Buffer.allocUnsafe(len);
          await fh.read(slice, 0, len, start);
          return new NextResponse(slice, { status: 206, headers: baseHeaders });
        } finally {
          await fh.close();
        }
      }
    }
  }

  baseHeaders.set('Content-Length', String(total));
  if (method === 'HEAD') {
    return new NextResponse(null, { status: 200, headers: baseHeaders });
  }
  const fileBuf = await fs.readFile(/*turbopackIgnore: true*/ full);
  return new NextResponse(fileBuf, { status: 200, headers: baseHeaders });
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

  if (book.localPath) {
    return serveLocalPdf(id, book.localPath, rangeHeader, method);
  }

  // 1. Serve instantaneously from memory cache if already loaded
  const cachedPdf = pdfCache.get(id);
  if (cachedPdf && Date.now() - cachedPdf.createdAt < CACHE_TTL_MS) {
    return serveFromBuffer(cachedPdf.buffer, rangeHeader, method);
  }

  // 1b. Serve cached Range slice immediately if previously fetched
  if (method === 'GET' && rangeHeader) {
    const rangeKey = `${id}:${rangeHeader}`;
    const cachedSlice = rangeCache.get(rangeKey);
    if (cachedSlice && Date.now() - cachedSlice.ts < CACHE_TTL_MS) {
      const headers = new Headers({
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': 'inline',
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-store, private, no-transform',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex, nofollow',
        'Content-Length': String(cachedSlice.data.byteLength),
      });
      if (cachedSlice.contentRange) {
        headers.set('Content-Range', cachedSlice.contentRange);
      }
      return new NextResponse(Buffer.from(cachedSlice.data), {
        status: cachedSlice.contentRange ? 206 : 200,
        headers,
      });
    }
  }

  // 2. If file <= 24MB, warm full buffer in 1 upstream fetch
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

        const lenNum = Number(contentLength || 0);
        if (
          method === 'GET' &&
          rangeHeader &&
          lenNum > 0 &&
          lenNum <= MAX_RANGE_CACHEABLE_BYTES
        ) {
          const arr = new Uint8Array(await upstream.arrayBuffer());
          pruneRangeCacheIfNeeded();
          rangeCache.set(`${id}:${rangeHeader}`, {
            data: arr,
            totalSize: lenNum,
            contentRange: contentRange || undefined,
            ts: Date.now(),
          });
          resHeaders.set('Content-Length', String(arr.byteLength));
          return new NextResponse(Buffer.from(arr), {
            status: upstream.status,
            headers: resHeaders,
          });
        }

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
  if (book.localPath) {
    const full = await resolveLocalPdfPath(book.localPath);
    const stat = full ? await fs.stat(/*turbopackIgnore: true*/ full) : null;
    return NextResponse.json(
      {
        token,
        expiresIn: 3600,
        size: stat?.size || book.localSize || undefined,
      },
      {
        headers: {
          'Cache-Control': 'no-store, private',
        },
      }
    );
  }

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
