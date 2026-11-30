import { NextRequest, NextResponse } from 'next/server';
import { getBookById } from '@/lib/books';

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildFallbackCoverSvg(title: string, category: string, spineColor: string): string {
  const words = title.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > 18 && current) {
      lines.push(current.trim());
      current = word;
      if (lines.length >= 4) break;
    } else {
      current = (current + ' ' + word).trim();
    }
  }
  if (current && lines.length < 5) lines.push(current.trim());

  const tspans = lines
    .map(
      (line, idx) =>
        `<text x="210" y="${210 + idx * 34}" text-anchor="middle" fill="#f5e6c8" font-family="Georgia, serif" font-size="24" font-weight="600">${escapeXml(line)}</text>`
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="580" viewBox="0 0 400 580">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${escapeXml(spineColor)}"/>
      <stop offset="100%" stop-color="#14100d"/>
    </linearGradient>
    <linearGradient id="spine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="rgba(0,0,0,0.45)"/>
      <stop offset="100%" stop-color="rgba(255,255,255,0.06)"/>
    </linearGradient>
  </defs>
  <rect width="400" height="580" rx="10" fill="url(#bg)"/>
  <rect width="26" height="580" fill="url(#spine)"/>
  <rect x="36" y="24" width="340" height="532" rx="6" fill="none" stroke="#d4af37" stroke-opacity="0.45" stroke-width="2"/>
  <rect x="44" y="32" width="324" height="516" rx="4" fill="none" stroke="#d4af37" stroke-opacity="0.2" stroke-width="1"/>
  <text x="210" y="96" text-anchor="middle" fill="#d4af37" font-family="Georgia, serif" font-size="13" letter-spacing="4">${escapeXml(category.toUpperCase())}</text>
  <line x1="110" y1="120" x2="310" y2="120" stroke="#d4af37" stroke-opacity="0.45" stroke-width="1"/>
  ${tspans}
  <line x1="130" y1="450" x2="290" y2="450" stroke="#d4af37" stroke-opacity="0.35" stroke-width="1"/>
  <text x="210" y="495" text-anchor="middle" fill="#d4af37" fill-opacity="0.85" font-family="Georgia, serif" font-size="14" letter-spacing="5">BOOKISH LIBRARY</text>
</svg>`;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const book = getBookById(id);
  if (!book) {
    return NextResponse.json({ error: 'Book not found' }, { status: 404 });
  }

  const candidateUrls = [
    `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w600`,
    `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w600`,
  ];

  for (const url of candidateUrls) {
    try {
      const upstream = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        signal: AbortSignal.timeout(3500),
        next: { revalidate: 86400 },
      });

      const contentType = upstream.headers.get('content-type') || '';
      if (upstream.ok && contentType.startsWith('image/') && upstream.body) {
        return new NextResponse(upstream.body, {
          status: 200,
          headers: {
            'Content-Type': contentType,
            'Cache-Control':
              'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }
    } catch {
      // Try next source or fallback cover
    }
  }

  const svg = buildFallbackCoverSvg(book.title, book.category, book.spineColor);
  return new NextResponse(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
