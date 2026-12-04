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

function buildSpyXFamilyCoverSvg(title: string): string {
  const isChapterMatch = title.match(/chapter\s+(\d+)/i);
  const subBadge = isChapterMatch
    ? `CHAPTER ${isChapterMatch[1].padStart(3, '0')} • FULL COLOR`
    : 'FULL COLOR EDITION';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="580" viewBox="0 0 400 580">
  <defs>
    <linearGradient id="spyBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#062c22"/>
      <stop offset="55%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#2b0916"/>
    </linearGradient>
    <radialGradient id="spyGlow" cx="50%" cy="42%" r="48%">
      <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="580" rx="14" fill="url(#spyBg)"/>
  <rect width="400" height="580" rx="14" fill="url(#spyGlow)"/>
  <rect x="20" y="20" width="360" height="540" rx="10" fill="none" stroke="#fbbf24" stroke-opacity="0.55" stroke-width="2"/>
  <rect x="28" y="28" width="344" height="524" rx="8" fill="none" stroke="#34d399" stroke-opacity="0.3" stroke-width="1"/>
  <text x="200" y="76" text-anchor="middle" fill="#34d399" font-family="Georgia, serif" font-size="12" font-weight="700" letter-spacing="4">OPERATION STRIX • MANGA</text>
  <polygon points="200,122 254,194 200,266 146,194" fill="#9f1239" fill-opacity="0.4" stroke="#fbbf24" stroke-width="2"/>
  <circle cx="200" cy="194" r="24" fill="#064e3b" stroke="#fbbf24" stroke-width="2"/>
  <text x="200" y="201" text-anchor="middle" fill="#fde68a" font-family="Georgia, serif" font-size="22" font-weight="900">★</text>
  <text x="200" y="330" text-anchor="middle" fill="#ffffff" font-family="Georgia, serif" font-size="38" font-weight="900" letter-spacing="3">SPY × FAMILY</text>
  <rect x="68" y="356" width="264" height="32" rx="16" fill="#be123c" fill-opacity="0.85" stroke="#fda4af" stroke-opacity="0.5"/>
  <text x="200" y="377" text-anchor="middle" fill="#fff1f2" font-family="system-ui, sans-serif" font-size="12" font-weight="800" letter-spacing="2">${escapeXml(subBadge)}</text>
  <text x="200" y="452" text-anchor="middle" fill="#cbd5e1" font-family="Georgia, serif" font-size="13" letter-spacing="2">TWILIGHT • YOR • ANYA</text>
  <text x="200" y="520" text-anchor="middle" fill="#fbbf24" fill-opacity="0.85" font-family="Georgia, serif" font-size="13" letter-spacing="5">BOOKISH MANGA DOMAIN</text>
</svg>`;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const book = getBookById(id);
  if (!book) {
    return NextResponse.json({ error: 'Book not found' }, { status: 404 });
  }

  if (book.coverUrl) {
    return NextResponse.redirect(new URL(book.coverUrl, req.url), { status: 302 });
  }

  if (book.localPath) {
    const svg = book.id.startsWith('spy-x-family')
      ? buildSpyXFamilyCoverSvg(book.title)
      : buildFallbackCoverSvg(book.title, book.category, book.spineColor);
    return new NextResponse(svg, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400, s-maxage=604800',
      },
    });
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
