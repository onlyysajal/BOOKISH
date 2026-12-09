import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BOOKS, getCategories } from '@/lib/books';
import {
  SITE_NAME,
  SITE_URL,
  buildCategoryJsonLd,
  getBookSeoProfile,
  getCategorySeoInfo,
  getCategorySlug,
} from '@/lib/book-seo';
import Navbar from '@/components/Navbar';

export function generateStaticParams() {
  return getCategories().map((c) => ({
    slug: getCategorySlug(c.name),
  }));
}

function resolveCategoryBySlug(slug: string) {
  const categories = getCategories();
  return categories.find((c) => getCategorySlug(c.name) === slug);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = resolveCategoryBySlug(slug);
  if (!cat) {
    return { title: 'Shelf Not Found' };
  }
  const info = getCategorySeoInfo(cat.name, cat.count);
  const canonicalUrl = `${SITE_URL}/category/${info.slug}`;

  return {
    title: `${info.name} Books (${cat.count} Titles) — Read Online`,
    description: info.summary,
    keywords: [
      `${info.name} books`,
      `${info.name} Hindi books`,
      `read ${info.name} books online`,
      'BHIKMANGA library',
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      url: canonicalUrl,
      title: `${info.name} Books | ${SITE_NAME}`,
      description: info.summary,
      images: [`${SITE_URL}/logo.jpg`],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${info.name} Books | ${SITE_NAME}`,
      description: info.summary,
      images: [`${SITE_URL}/logo.jpg`],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = resolveCategoryBySlug(slug);
  if (!cat) {
    notFound();
  }

  const categoryBooks = BOOKS.filter((b) => b.category === cat.name);
  const info = getCategorySeoInfo(cat.name, cat.count);
  const jsonLd = buildCategoryJsonLd(info, categoryBooks);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Navbar totalBooks={BOOKS.length} />

      <main className="mx-auto max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {/* Visual Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-amber-200/75">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-amber-200 hover:underline">
                Home
              </Link>
            </li>
            <li aria-hidden="true">›</li>
            <li className="font-semibold text-amber-100" aria-current="page">
              {info.name}
            </li>
          </ol>
        </nav>

        {/* Category Summary & Highlights */}
        <section className="rounded-3xl border border-amber-200/15 bg-[#140d09]/90 p-6 sm:p-8 shadow-xl">
          <span className="inline-block rounded-full border border-amber-300/25 bg-amber-500/15 px-3 py-0.5 text-xs font-semibold text-amber-200">
            {cat.count} Curated Volumes
          </span>
          <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-bold text-amber-50">
            {info.name} — {info.headline}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-amber-100/80">
            {info.summary}
          </p>
          <ul className="mt-4 list-disc space-y-1.5 pl-5 text-xs sm:text-sm text-amber-200/80">
            {info.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </section>

        {/* Books List with Cover, Name & Short Summary */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categoryBooks.map((book) => {
            const seo = getBookSeoProfile(book);
            return (
              <Link
                key={book.id}
                href={`/books/${book.slug}`}
                className="group flex gap-4 rounded-2xl border border-amber-200/15 bg-[#140e0a]/90 p-3.5 transition hover:-translate-y-0.5 hover:border-amber-400/50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    book.coverUrl ||
                    (book.localPath
                      ? `/api/cover/${encodeURIComponent(book.id)}`
                      : `https://lh3.googleusercontent.com/d/${encodeURIComponent(book.id)}=w240`)
                  }
                  alt={book.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-32 w-22 shrink-0 rounded-lg border border-amber-200/15 object-cover"
                />
                <div className="min-w-0 flex flex-col justify-between">
                  <div>
                    <h2 className="line-clamp-2 font-serif text-base font-bold text-amber-50 group-hover:text-amber-300">
                      {book.title}
                    </h2>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-amber-100/70">
                      {seo.shortAnswer}
                    </p>
                  </div>
                  <span className="mt-2 text-[11px] font-semibold text-amber-300">
                    Read Online →
                  </span>
                </div>
              </Link>
            );
          })}
        </section>

        {/* Category AEO FAQ */}
        <section className="mt-12 rounded-3xl border border-amber-200/15 bg-[#130c08]/90 p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-bold text-amber-50">
            {info.name} — Frequently Asked Questions
          </h2>
          <dl className="mt-4 grid gap-4 md:grid-cols-2">
            {info.faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-2xl border border-amber-200/10 bg-black/35 p-4"
              >
                <dt className="font-serif text-base font-semibold text-amber-200">
                  {faq.question}
                </dt>
                <dd className="mt-1.5 text-xs sm:text-sm leading-relaxed text-amber-100/80">
                  {faq.answer}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </>
  );
}
