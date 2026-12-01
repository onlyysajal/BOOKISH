import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/book-seo';

export default function robots(): MetadataRoute.Robots {
  const allowAllPublic = {
    allow: ['/', '/books/', '/category/'],
    disallow: ['/api/read/'],
  };

  return {
    rules: [
      { userAgent: '*', ...allowAllPublic },
      { userAgent: 'Googlebot', ...allowAllPublic },
      { userAgent: 'Bingbot', ...allowAllPublic },
      { userAgent: 'OAI-SearchBot', ...allowAllPublic },
      { userAgent: 'ChatGPT-User', ...allowAllPublic },
      { userAgent: 'GPTBot', ...allowAllPublic },
      { userAgent: 'Google-Extended', ...allowAllPublic },
      { userAgent: 'PerplexityBot', ...allowAllPublic },
      { userAgent: 'ClaudeBot', ...allowAllPublic },
      { userAgent: 'anthropic-ai', ...allowAllPublic },
      { userAgent: 'Applebot-Extended', ...allowAllPublic },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
