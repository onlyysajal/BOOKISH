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
        className="bhikmanga-seo-dir relative z-10 border-t border-[rgba(16,32,31,0.14)] bg-[#F3F0E7] px-4 py-14 text-[#10201F] sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-7xl space-y-12">
          {/* Category Summaries Directory */}
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-normal tracking-tight text-[#10201F]">
              Explore Book Sections &amp; Curated Summaries
            </h2>
            <p className="mt-2 max-w-3xl text-xs sm:text-sm text-[#2E3D3A]">
              Every shelf on BHIKMANGA is organized by topic with dedicated book
              summaries, structured study takeaways, and instant online reading.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categoryInfos.map(({ name, count, info }) => (
                <article
                  key={info.slug}
                  className="rounded-[22px] border border-[rgba(16,32,31,0.14)] bg-white/45 p-5 transition hover:border-[#1F55A8]/45"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-lg font-normal text-[#10201F]">
                      <Link
                        href={`/category/${info.slug}`}
                        className="hover:text-[#1F55A8] transition"
                      >
                        {name}
                      </Link>
                    </h3>
                    <span className="rounded-full border border-[rgba(16,32,31,0.14)] bg-[#E2E8E1] px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] uppercase text-[#2E3D3A]">
                      {count} Books
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4E5E58]">
                    {info.summary}
                  </p>
                  <Link
                    href={`/category/${info.slug}`}
                    className="mt-3 inline-block font-mono text-[11px] uppercase tracking-[0.14em] text-[#1F55A8] hover:underline"
                  >
                    Browse {name} shelf →
                  </Link>
                </article>
              ))}
            </div>
          </div>

          {/* Site-Wide Answer Engine Optimization (AEO) FAQ */}
          <div className="rounded-[24px] border border-[rgba(16,32,31,0.14)] bg-white/45 p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-normal text-[#10201F]">
              Frequently Asked Questions About BHIKMANGA
            </h2>
            <dl className="mt-5 grid gap-5 md:grid-cols-2">
              {SITE_WIDE_FAQS.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-2xl border border-[rgba(16,32,31,0.12)] bg-[#F3F0E7]/80 p-4"
                >
                  <dt className="font-serif text-base font-normal text-[#10201F]">
                    {faq.question}
                  </dt>
                  <dd className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#2E3D3A]">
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
