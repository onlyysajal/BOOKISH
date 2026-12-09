import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getBookById, type Book } from '@/lib/books';
import { createReadToken, verifyReadToken } from '@/lib/read-token';
import mangaBootRaw from '@/data/manga-boot-ranges.json';

interface MangaBootEntry {
  chunkSize: number;
  spans: [number, number][];
}

const MANGA_BOOT_RANGES = mangaBootRaw as unknown as Record<string, MangaBootEntry>;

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
  __bookishBootCache?: Map<string, { data: Uint8Array; ts: number }>;
};

const pdfCache = (globalCache.__bookishPdfCache ??= new Map());
const rangeCache = (globalCache.__bookishRangeCache ??= new Map());
const metaCache = (globalCache.__bookishMetaCache ??= new Map());
const bootCache = (globalCache.__bookishBootCache ??= new Map());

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
  try {
    return await Promise.any(
      buildDriveUrls(id).map(async (driveUrl) => {
        const head = await fetch(driveUrl, {
          method: 'HEAD',
          headers: { 'User-Agent': 'Mozilla/5.0' },
          redirect: 'follow',
          signal: AbortSignal.timeout(4000),
        });
        const ct = head.headers.get('content-type') || '';
        const len = Number(head.headers.get('content-length') || 0);
        if (head.ok && !ct.includes('text/html') && len > 0) {
          const resolved = { size: len, url: head.url || driveUrl };
          metaCache.set(id, { ...resolved, ts: Date.now() });
          return resolved;
        }
        throw new Error('No metadata');
      })
    );
  } catch {
    return null;
  }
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

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
  return results;
}

function packBootBundle(chunkSize: number, chunks: { begin: number; data: Uint8Array }[]): Uint8Array {
  let totalLen = 8;
  for (const c of chunks) {
    totalLen += 8 + c.data.byteLength;
  }
  const out = new Uint8Array(totalLen);
  const view = new DataView(out.buffer);
  view.setUint32(0, chunkSize, true);
  view.setUint32(4, chunks.length, true);
  let offset = 8;
  for (const c of chunks) {
    view.setUint32(offset, c.begin, true);
    view.setUint32(offset + 4, c.data.byteLength, true);
    out.set(c.data, offset + 8);
    offset += 8 + c.data.byteLength;
  }
  return out;
}

async function fetchUpstreamSpan(
  urls: string[],
  begin: number,
  endExclusive: number
): Promise<Uint8Array> {
  const rangeVal = `bytes=${begin}-${endExclusive - 1}`;
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Range: rangeVal,
        },
        redirect: 'follow',
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      });
      const ct = res.headers.get('content-type') || '';
      if ((res.ok || res.status === 206) && !ct.includes('text/html')) {
        return new Uint8Array(await res.arrayBuffer());
      }
    } catch {
      // Try next URL
    }
  }
  throw new Error(`Failed span ${rangeVal}`);
}

async function serveBootBundle(book: Book) {
  const cachedBoot = bootCache.get(book.id);
  if (cachedBoot && Date.now() - cachedBoot.ts < CACHE_TTL_MS * 2) {
    return new NextResponse(Buffer.from(cachedBoot.data), {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Cache-Control': 'private, max-age=300, no-transform',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex, nofollow',
        'Content-Length': String(cachedBoot.data.byteLength),
      },
    });
  }

  const size = book.localSize || 0;
  const manifest = MANGA_BOOT_RANGES[book.id];
  const chunkSize = manifest?.chunkSize || 262144;
  const spans: [number, number][] =
    manifest?.spans ||
    (size > chunkSize * 2
      ? [
          [0, chunkSize],
          [size - chunkSize, size],
        ]
      : size > 0
        ? [[0, size]]
        : []);

  if (spans.length === 0) {
    return NextResponse.json({ error: 'Boot spans unavailable' }, { status: 404 });
  }

  let fetchedChunks: { begin: number; data: Uint8Array }[] = [];

  if (book.localPath) {
    const full = await resolveLocalPdfPath(book.localPath);
    if (full) {
      const fh = await fs.open(/*turbopackIgnore: true*/ full, 'r');
      try {
        fetchedChunks = await mapWithConcurrency(spans, 16, async ([s, e]) => {
          const len = e - s;
          const buf = Buffer.allocUnsafe(len);
          await fh.read(buf, 0, len, s);
          return { begin: s, data: new Uint8Array(buf) };
        });
      } finally {
        await fh.close();
      }
    } else {
      const encodedPath = book.localPath
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');
      const rawUrl = `https://raw.githubusercontent.com/onlyysajal/BOOKISH/main/${encodedPath}`;
      fetchedChunks = await mapWithConcurrency(spans, 12, async ([s, e]) => {
        const data = await fetchUpstreamSpan([rawUrl], s, e);
        return { begin: s, data };
      });
    }
  } else {
    const cachedMeta = metaCache.get(book.id);
    const urls = cachedMeta
      ? [cachedMeta.url, ...buildDriveUrls(book.id)]
      : buildDriveUrls(book.id);
    fetchedChunks = await mapWithConcurrency(spans, 4, async ([s, e]) => {
      const data = await fetchUpstreamSpan(urls, s, e);
      return { begin: s, data };
    });
  }

  const packed = packBootBundle(chunkSize, fetchedChunks);
  // Keep bounded boot cache <= 24 MB
  let totalBootBytes = 0;
  for (const v of bootCache.values()) totalBootBytes += v.data.byteLength;
  while (totalBootBytes + packed.byteLength > 24 * 1024 * 1024 && bootCache.size > 0) {
    const oldest = bootCache.keys().next().value;
    if (!oldest) break;
    const item = bootCache.get(oldest);
    if (item) totalBootBytes -= item.data.byteLength;
    bootCache.delete(oldest);
  }
  bootCache.set(book.id, { data: packed, ts: Date.now() });

  return new NextResponse(Buffer.from(packed), {
    status: 200,
    headers: {
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'private, max-age=300, no-transform',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
      'Content-Length': String(packed.byteLength),
    },
  });
}

async function proxyDrivePdf(req: NextRequest, id: string, method: 'GET' | 'HEAD') {
  const book = getBookById(id);
  if (!book) {
    return NextResponse.json({ error: 'Book not found' }, { status: 404 });
  }

  if (isBlockedNavigation(req)) {
    return NextResponse.json(
      { error: 'Direct downloading is disabled. Open this book inside BHIKMANGA Reader.' },
      { status: 403 }
    );
  }

  const token = req.headers.get('x-bookish-token');
  if (!verifyReadToken(id, token)) {
    return NextResponse.json({ error: 'Invalid or expired reader session' }, { status: 403 });
  }

  const rangeHeader = req.headers.get('range');

  if (method === 'GET' && req.nextUrl.searchParams.get('boot') === '1') {
    try {
      return await serveBootBundle(book);
    } catch {
      return NextResponse.json({ error: 'Unable to prepare manga boot chunks' }, { status: 502 });
    }
  }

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
        'Cache-Control': 'private, max-age=300, no-transform',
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

  // 2. Only warm full buffer synchronously when NOT a Range request (so Range requests never block 24MB!)
  const meta = !rangeHeader ? await resolveDriveMeta(id) : metaCache.get(id) || null;
  if (
    !rangeHeader &&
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

  // 3. Direct streaming Range proxy (zero HEAD delay when Range header is present!)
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
  if (book.localSize) {
    return NextResponse.json(
      {
        token,
        expiresIn: 3600,
        size: book.localSize,
      },
      {
        headers: {
          'Cache-Control': 'no-store, private',
        },
      }
    );
  }

  if (book.localPath) {
    const full = await resolveLocalPdfPath(book.localPath);
    const stat = full ? await fs.stat(/*turbopackIgnore: true*/ full) : null;
    return NextResponse.json(
      {
        token,
        expiresIn: 3600,
        size: stat?.size || undefined,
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
