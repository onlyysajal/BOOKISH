import BookLoader from '@/components/BookLoader';

export default function CategoryLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0806] text-amber-50">
      <BookLoader
        title="Opening Reading Shelf"
        subtitle="Preparing curated books..."
      />
    </div>
  );
}
