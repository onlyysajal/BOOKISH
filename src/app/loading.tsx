import BookLoader from '@/components/BookLoader';

export default function GlobalLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0c0907] text-amber-50">
      <BookLoader
        title="Entering BOOKISH Library"
        subtitle="Arranging shelves and covers..."
      />
    </div>
  );
}
