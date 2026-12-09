import { NextResponse } from 'next/server';
import { BOOKS } from '@/lib/books';

export async function GET() {
  return NextResponse.json(
    {
      version:
        process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ||
        process.env.VERCEL_DEPLOYMENT_ID ||
        'bhikmanga-live',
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
