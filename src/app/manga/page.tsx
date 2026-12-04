import type { Metadata } from 'next';
import { BOOKS } from '@/lib/books';
import { SITE_NAME, SITE_URL } from '@/lib/book-seo';
import MangaCatalog from '@/components/MangaCatalog';

export const metadata: Metadata = {
  title: `Manga Section — Jujutsu Kaisen & Spy x Family | ${SITE_NAME}`,
  description:
    'Enter the BOOKISH Cursed Manga Domain to read Spy x Family Chapters 1–10 (Full Color) and Jujutsu Kaisen Volumes 1–10 online right-to-left.',
  alternates: {
    canonical: `${SITE_URL}/manga`,
  },
  openGraph: {
    title: `Manga Section | ${SITE_NAME}`,
    description:
      'Read Spy x Family Chapters 1–10 (Full Color) and Jujutsu Kaisen (JJK) Volumes 1–10 online in the dedicated BOOKISH Manga Domain.',
    url: `${SITE_URL}/manga`,
    siteName: SITE_NAME,
    type: 'website',
  },
};

function getMangaVolumes() {
  const getOrderKey = (title: string) => {
    const isSpy = /spy\s*x\s*family/i.test(title);
    const numMatch = title.match(/(?:volume|chapter)\s+(\d+)/i);
    const num = numMatch ? parseInt(numMatch[1], 10) : 999;
    return `${isSpy ? '0' : '1'}-${String(num).padStart(4, '0')}`;
  };
  return BOOKS.filter((b) => b.category === 'Anime & Manga').sort((a, b) =>
    getOrderKey(a.title).localeCompare(getOrderKey(b.title))
  );
}

export default function MangaPage() {
  const mangaBooks = getMangaVolumes();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/manga#collection`,
        name: 'BOOKISH Manga Section — Jujutsu Kaisen & Spy x Family',
        description:
          'Dedicated anime manga reading realm featuring Jujutsu Kaisen (JJK) Volumes 1 to 10 and Spy x Family Chapter 1 (Full Color).',
        url: `${SITE_URL}/manga`,
        numberOfItems: mangaBooks.length,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Manga Section',
            item: `${SITE_URL}/manga`,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <MangaCatalog books={mangaBooks} />
    </>
  );
}
