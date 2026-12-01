import type { MetadataRoute } from 'next';
import { BOOKS, getCategories } from '@/lib/books';
import { SITE_URL, getCategorySlug } from '@/lib/book-seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const categories = getCategories();

  const homeEntry: MetadataRoute.Sitemap[number] = {
    url: SITE_URL,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 1.0,
  };

  const categoryEntries: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${SITE_URL}/category/${getCategorySlug(cat.name)}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const bookEntries: MetadataRoute.Sitemap = BOOKS.map((book) => ({
    url: `${SITE_URL}/books/${book.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [homeEntry, ...categoryEntries, ...bookEntries];
}
