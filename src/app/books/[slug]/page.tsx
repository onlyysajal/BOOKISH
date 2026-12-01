import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BOOKS, getBookBySlug, getRelatedBooks } from '@/lib/books';
import {
  SITE_NAME,
  SITE_URL,
  buildBookJsonLd,
  getBookSeoProfile,
  getCategorySlug,
} from '@/lib/book-seo';
import BookReaderClient from '@/components/BookReaderClient';

export function generateStaticParams() {
  return BOOKS.map((book) => ({
    slug: book.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const book = getBookBySlug(slug);
  if (!book) {
    return { title: 'Book Not Found' };
  }

  const seo = getBookSeoProfile(book);
  const canonicalUrl = `${SITE_URL}/books/${book.slug}`;
  const coverUrl = `${SITE_URL}/api/cover/${encodeURIComponent(book.id)}`;
  const pageTitle = `${book.title} — Summary & Read Online`;

  return {
    title: pageTitle,
    description: seo.summary,
    keywords: seo.keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'book',
      siteName: SITE_NAME,
      url: canonicalUrl,
      title: `${book.title} | ${SITE_NAME}`,
      description: seo.shortAnswer,
      images: [
        {
          url: coverUrl,
          width: 600,
          height: 860,
          alt: `${book.title} Book Cover`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${book.title} — Read Online | ${SITE_NAME}`,
      description: seo.shortAnswer,
      images: [coverUrl],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const book = getBookBySlug(slug);
  if (!book) {
    notFound();
  }

  const relatedBooks = getRelatedBooks(book, 6);
  const seo = getBookSeoProfile(book);
  const bookJsonLd = buildBookJsonLd(book);
  const categorySlug = getCategorySlug(book.category);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(bookJsonLd) }}
      />

      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#0b0806] text-amber-200">
            Opening {book.title}...
          </div>
        }
      >
        <BookReaderClient book={book} relatedBooks={relatedBooks} />
      </Suspense>

      {/* Server-Rendered SEO, AEO & GEO Summary, Breadcrumbs & FAQs for Search & AI Engines */}
      <article
        aria-label={`Summary and Overview for ${book.title}`}
        className="relative z-10 border-t border-amber-200/10 bg-[#0d0805]/95 px-4 py-10 text-amber-50 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-5xl space-y-8">
          {/* Semantic Visual Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="text-xs text-amber-200/75">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/" className="hover:text-amber-200 hover:underline">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">›</li>
              <li>
                <Link
                  href={`/category/${categorySlug}`}
                  className="hover:text-amber-200 hover:underline"
                >
                  {book.category}
                </Link>
              </li>
              <li aria-hidden="true">›</li>
              <li className="font-semibold text-amber-100" aria-current="page">
                {book.title}
              </li>
            </ol>
          </nav>

          {/* Direct Answer & Summary Block */}
          <section className="rounded-3xl border border-amber-200/15 bg-[#150e09]/90 p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300">
              <span className="rounded-full bg-amber-500/15 px-3 py-0.5 font-semibold">
                {book.category}
              </span>
              <span>•</span>
              <span>{book.language}</span>
              {seo.detectedAuthor && (
                <>
                  <span>•</span>
                  <span>{seo.detectedAuthor}</span>
                </>
              )}
            </div>

            <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-bold text-amber-50">
              {book.title} — Book Summary &amp; Overview
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-amber-100/85">
              {seo.summary}
            </p>

            <h3 className="mt-6 font-serif text-lg font-semibold text-amber-200">
              Key Takeaways &amp; Highlights
            </h3>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs sm:text-sm text-amber-100/80">
              {seo.takeaways.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>

          {/* Answer Engine Optimization (AEO) Questions & Answers */}
          <section className="rounded-3xl border border-amber-200/15 bg-[#130c08]/90 p-6 sm:p-8">
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-amber-50">
              Questions &amp; Answers: {seo.cleanCoreTitle}
            </h2>
            <dl className="mt-4 grid gap-4 md:grid-cols-2">
              {seo.faqs.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-2xl border border-amber-200/10 bg-black/35 p-4"
                >
                  <dt className="font-serif text-sm sm:text-base font-semibold text-amber-200">
                    {faq.question}
                  </dt>
                  <dd className="mt-1.5 text-xs sm:text-sm leading-relaxed text-amber-100/80">
                    {faq.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </article>
    </>
  );
}
