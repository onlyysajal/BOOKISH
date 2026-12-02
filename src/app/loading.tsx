import BookLoader from '@/components/BookLoader';

export default function LibraryLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050a14] text-slate-50">
      <BookLoader
        title="BOOKISH Sanctuary"
        subtitle="Opening digital shelves..."
      />
    </div>
  );
}
