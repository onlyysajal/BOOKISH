import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import { getBookById } from '@/lib/books';

async function RedirectById({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = getBookById(id);
  if (!book) {
    notFound();
  }
  redirect(`/books/${book.slug}`);
  return null;
}

export default function LegacyBookRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0b0806] text-amber-200">
          Locating book...
        </div>
      }
    >
      <RedirectById params={params} />
    </Suspense>
  );
}
