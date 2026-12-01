import { NextRequest, NextResponse } from 'next/server';
import { getRequestOrigin } from '@/lib/request-origin';

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);

  const agents = [
    '*',
    'Googlebot',
    'Bingbot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'GPTBot',
    'Google-Extended',
    'PerplexityBot',
    'ClaudeBot',
    'anthropic-ai',
    'Applebot-Extended',
  ];

  const body = `${agents
    .map(
      (agent) => `User-Agent: ${agent}
Allow: /
Allow: /books/
Allow: /category/
Disallow: /api/read/`
    )
    .join('\n\n')}

Host: ${origin}
Sitemap: ${origin}/sitemap.xml
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
