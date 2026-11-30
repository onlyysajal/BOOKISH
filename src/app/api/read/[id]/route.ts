import { NextRequest, NextResponse } from 'next/server';
import { getBookById } from '@/lib/books';
import { createReadToken, verifyReadToken } from '@/lib/read-token';

function isBlockedNavigation(req: NextRequest): boolean {
  const dest = req.headers.get('sec-fetch-dest');
  const mode = req.headers.get('sec-fetch-mode');
  // Prevent users from opening the stream URL directly in a tab to save/download
  if (dest === 'document' || mode === 'navigate') {
    return true;
  }
  return false;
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
  const upstreamHeaders: Record<string, string> = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  };
  if (rangeHeader) {
    upstreamHeaders['Range'] = rangeHeader;
  }

  const driveUrls = [
    `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`,
    `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}&confirm=t`,
  ];

  for (const driveUrl of driveUrls) {
    try {
      const upstream = await fetch(driveUrl, {
        method,
        headers: upstreamHeaders,
        redirect: 'follow',
        cache: 'no-store',
      });

      const contentType = upstream.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        continue;
      }

      if (upstream.ok || upstream.status === 206) {
        const resHeaders = new Headers();
        // Serve as octet-stream + inline so browser PDF plugins cannot hijack or auto-download
        resHeaders.set('Content-Type', 'application/octet-stream');
        resHeaders.set('Content-Disposition', 'inline');
        resHeaders.set('Cache-Control', 'no-store, private, no-transform');
        resHeaders.set('X-Content-Type-Options', 'nosniff');
        resHeaders.set('X-Robots-Tag', 'noindex, nofollow');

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
      // Fallback to next Drive endpoint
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

// POST issues a short-lived signed read token for the client reader session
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
  return NextResponse.json(
    { token, expiresIn: 3600 },
    {
      headers: {
        'Cache-Control': 'no-store, private',
      },
    }
  );
}
