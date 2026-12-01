import Link from 'next/link';
import { BOOKS, getCategories } from '@/lib/books';
import {
  SITE_WIDE_FAQS,
  buildHomeJsonLd,
  getCategorySeoInfo,
} from '@/lib/book-seo';
import BookCatalog from '@/components/BookCatalog';

export default function HomePage() {
  const normalBooks = BOOKS.filter((b) => b.category !== 'Anime & Manga');
  const allCategories = getCategories();
  const normalCategories = allCategories.filter(
    (c) => c.name !== 'Anime & Manga'
  );
  const homeJsonLd = buildHomeJsonLd(BOOKS, allCategories);
  const categoryInfos = allCategories.map((c) => ({
    ...c,
    info: getCategorySeoInfo(c.name, c.count),
  }));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />

      <BookCatalog books={normalBooks} categories={normalCategories} />

      {/* Server-Rendered SEO, AEO & GEO Knowledge Directory for Search & AI Engines */}
      <section
        aria-label="Library Sections, Book Summaries & Frequently Asked Questions"
        className="relative z-10 border-t border-amber-200/10 bg-[#0d0805]/95 px-4 py-12 text-amber-50 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-7xl space-y-12">
          {/* Category Summaries Directory */}
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-amber-50">
              Explore Book Sections &amp; Curated Summaries
            </h2>
            <p className="mt-2 max-w-3xl text-xs sm:text-sm text-amber-200/75">
              Every shelf on BOOKISH is organized by topic with dedicated book
              summaries, structured study takeaways, and instant online reading.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categoryInfos.map(({ name, count, info }) => (
                <article
                  key={info.slug}
                  className="rounded-2xl border border-amber-200/15 bg-[#150e09]/90 p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-lg font-bold text-amber-100">
                      <Link
                        href={`/category/${info.slug}`}
                        className="hover:text-amber-300 transition"
                      >
                        {name}
                      </Link>
                    </h3>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                      {count} Books
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-amber-100/75">
                    {info.summary}
                  </p>
                  <Link
                    href={`/category/${info.slug}`}
                    className="mt-3 inline-block text-xs font-semibold text-amber-300 hover:underline"
                  >
                    Browse {name} shelf →
                  </Link>
                </article>
              ))}
            </div>
          </div>

          {/* Site-Wide Answer Engine Optimization (AEO) FAQ */}
          <div className="rounded-3xl border border-amber-200/15 bg-[#130c08]/90 p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-bold text-amber-50">
              Frequently Asked Questions About BOOKISH
            </h2>
            <dl className="mt-5 grid gap-5 md:grid-cols-2">
              {SITE_WIDE_FAQS.map((faq) => (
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
          </div>
        </div>
      </section>
    </>
  );
}
