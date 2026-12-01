import { NextRequest, NextResponse } from 'next/server';
import { BOOKS, getCategories } from '@/lib/books';
import { getCategorySlug } from '@/lib/book-seo';
import { getRequestOrigin } from '@/lib/request-origin';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);
  const lastMod = new Date().toISOString();
  const categories = getCategories();

  const urls: { loc: string; changefreq: string; priority: string }[] = [
    { loc: `${origin}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${origin}/manga`, changefreq: 'weekly', priority: '0.9' },
    ...categories.map((cat) => ({
      loc: `${origin}/category/${getCategorySlug(cat.name)}`,
      changefreq: 'weekly',
      priority: '0.85',
    })),
    ...BOOKS.map((book) => ({
      loc: `${origin}/books/${book.slug}`,
      changefreq: 'monthly',
      priority: '0.8',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
