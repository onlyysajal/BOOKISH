import BookLoader from '@/components/BookLoader';

export default function BookRouteLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0c0907] text-amber-50">
      <BookLoader
        title="Retrieving Book from Shelf"
        subtitle="Preparing protected scroll reader..."
      />
    </div>
  );
}
