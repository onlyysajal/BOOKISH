import { NextRequest, NextResponse } from 'next/server';
import { BOOKS, getCategories } from '@/lib/books';
import { getCategorySlug } from '@/lib/book-seo';
import { getRequestOrigin } from '@/lib/request-origin';

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);
  const categories = getCategories();

  const body = `# BHIKMANGA

> BHIKMANGA is a serverless digital book library and manga platform offering ${BOOKS.length} curated Hindi and English books with per-book summaries, key takeaways, right-to-left page turning, Focus Zoom, ambient reading music, and Talk-to-Speech.

## Key Capabilities
- 3D Three.js Library Reading Room with Day and Night themes
- Dedicated URL, summary, key takeaways, breadcrumbs, JSON-LD Book & FAQPage schema for every book
- Right-to-left page turning with paper sound effects & Talk-to-Speech (Hindi & English)
- Focus Zoom Mode (75% to 240%) and protected in-browser reading
- Reader Request Desk for requesting additional books

## Library Sections
- [Manga Section — Jujutsu Kaisen (Vol 1–10)](${origin}/manga)
${categories
  .map(
    (c) =>
      `- [${c.name} (${c.count} books)](${origin}/category/${getCategorySlug(c.name)})`
  )
  .join('\n')}

## Full Catalog Index
- [Complete Book Catalog (llms-full.txt)](${origin}/llms-full.txt)
- [XML Sitemap](${origin}/sitemap.xml)
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
