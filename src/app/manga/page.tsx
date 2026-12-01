import type { Metadata } from 'next';
import { BOOKS } from '@/lib/books';
import { SITE_NAME, SITE_URL } from '@/lib/book-seo';
import MangaCatalog from '@/components/MangaCatalog';

export const metadata: Metadata = {
  title: `Manga Section — Jujutsu Kaisen (Vol 1–10) | ${SITE_NAME}`,
  description:
    'Enter the BOOKISH Cursed Manga Domain to read Jujutsu Kaisen Volumes 1 to 10 online right-to-left with dynamic cover backdrops and interactive 3D animations.',
  alternates: {
    canonical: `${SITE_URL}/manga`,
  },
  openGraph: {
    title: `Manga Section | ${SITE_NAME}`,
    description:
      'Read Jujutsu Kaisen (JJK) Volumes 1–10 online in the dedicated BOOKISH Manga Domain.',
    url: `${SITE_URL}/manga`,
    siteName: SITE_NAME,
    type: 'website',
  },
};

function getMangaVolumes() {
  const getVolNum = (title: string) => {
    const m = title.match(/volume\s+(\d+)/i);
    return m ? parseInt(m[1], 10) : 999;
  };
  return BOOKS.filter((b) => b.category === 'Anime & Manga').sort(
    (a, b) => getVolNum(a.title) - getVolNum(b.title)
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
        name: 'BOOKISH Manga Section — Jujutsu Kaisen Volumes 1–10',
        description:
          'Dedicated anime manga reading realm featuring Jujutsu Kaisen (JJK) Volumes 1 to 10.',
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
