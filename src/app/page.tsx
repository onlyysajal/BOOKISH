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
        className="relative z-10 border-t border-white/[0.08] bg-[#07080d]/95 px-4 py-14 text-[#f5efe6] sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-7xl space-y-12">
          {/* Category Summaries Directory */}
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#f8f3ea]">
              Explore Book Sections &amp; Curated Summaries
            </h2>
            <p className="mt-2 max-w-3xl text-xs sm:text-sm text-slate-300/80">
              Every shelf on BHIKMANGA is organized by topic with dedicated book
              summaries, structured study takeaways, and instant online reading.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categoryInfos.map(({ name, count, info }) => (
                <article
                  key={info.slug}
                  className="rounded-2xl border border-white/[0.08] bg-[#0d1018]/90 p-5 transition hover:border-[#d4af7a]/35"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-lg font-bold text-[#f5efe6]">
                      <Link
                        href={`/category/${info.slug}`}
                        className="hover:text-[#d4af7a] transition"
                      >
                        {name}
                      </Link>
                    </h3>
                    <span className="rounded-full border border-[#d4af7a]/25 bg-[#d4af7a]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#e4c694]">
                      {count} Books
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300/75">
                    {info.summary}
                  </p>
                  <Link
                    href={`/category/${info.slug}`}
                    className="mt-3 inline-block text-xs font-semibold text-[#d4af7a] hover:underline"
                  >
                    Browse {name} shelf →
                  </Link>
                </article>
              ))}
            </div>
          </div>

          {/* Site-Wide Answer Engine Optimization (AEO) FAQ */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#0b0e16]/90 p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-bold text-[#f8f3ea]">
              Frequently Asked Questions About BHIKMANGA
            </h2>
            <dl className="mt-5 grid gap-5 md:grid-cols-2">
              {SITE_WIDE_FAQS.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-2xl border border-white/[0.07] bg-black/30 p-4"
                >
                  <dt className="font-serif text-base font-semibold text-[#e6c997]">
                    {faq.question}
                  </dt>
                  <dd className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-300/80">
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
