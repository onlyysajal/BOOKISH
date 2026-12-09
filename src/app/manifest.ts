import type { MetadataRoute } from 'next';
import { APP_VERSION } from '@/lib/app-version';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'BHIKMANGA — Editorial Book Library & Manga Reader',
    short_name: 'BHIKMANGA',
    description:
      'Read curated Hindi and English books alongside right-to-left anime manga on BHIKMANGA with Focus Zoom, ambient reading music, and Talk-to-Speech.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    display_override: ['window-controls-overlay', 'standalone'],
    orientation: 'any',
    background_color: '#07080d',
    theme_color: '#07080d',
    categories: ['books', 'education', 'lifestyle'],
    icons: [
      {
        src: `/pwa-192.png?v=${APP_VERSION}`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `/pwa-512.png?v=${APP_VERSION}`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `/pwa-maskable-512.png?v=${APP_VERSION}`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Search Books',
        short_name: 'Search',
        description: 'Search curated Hindi & English books on BHIKMANGA',
        url: '/#search-books',
        icons: [
          {
            src: `/pwa-192.png?v=${APP_VERSION}`,
            sizes: '192x192',
            type: 'image/png',
          },
        ],
      },
      {
        name: 'Request a Book',
        short_name: 'Request',
        description: 'Request a new book to be added to BHIKMANGA',
        url: '/#request-book',
        icons: [
          {
            src: `/pwa-192.png?v=${APP_VERSION}`,
            sizes: '192x192',
            type: 'image/png',
          },
        ],
      },
    ],
  };
}
