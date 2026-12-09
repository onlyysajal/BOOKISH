import { NextResponse } from 'next/server';
import { BOOKS } from '@/lib/books';
import { APP_VERSION } from '@/lib/app-version';

export async function GET() {
  return NextResponse.json(
    {
      version: APP_VERSION,
      appName: 'BHIKMANGA',
      totalBooks: BOOKS.length,
      timestamp: Date.now(),
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    }
  );
}
