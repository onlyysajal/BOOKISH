import { NextRequest, NextResponse } from 'next/server';
import { BOOKS } from '@/lib/books';
import { getRequestOrigin } from '@/lib/request-origin';

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);

  const body = `# BHIKMANGA — Complete ${BOOKS.length}-Book Catalog

Website: ${origin}

## All Books
${BOOKS.map(
  (b) =>
    `- [${b.title}](${origin}/books/${b.slug}) — Category: ${b.category} | Language: ${b.language}`
).join('\n')}
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
