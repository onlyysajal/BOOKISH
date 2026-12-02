import BookLoader from '@/components/BookLoader';

export default function LibraryLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0806] text-amber-50">
      <BookLoader
        title="BOOKISH Sanctuary"
        subtitle="Opening digital shelves..."
      />
    </div>
  );
}
