import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'BOOKISH — 3D Digital Book Library',
    short_name: 'BOOKISH',
    description:
      'Read 352 curated Hindi and English books in a 3D library with right-to-left page turning, Focus Zoom, ambient reading music, and Talk-to-Speech.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    display_override: ['window-controls-overlay', 'standalone'],
    orientation: 'any',
    background_color: '#050a14',
    theme_color: '#050a14',
    categories: ['books', 'education', 'lifestyle'],
    icons: [
      {
        src: '/pwa-192.png?v=3',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512.png?v=3',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512.png?v=3',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Search Books',
        short_name: 'Search',
        description: 'Search 352 curated Hindi & English books',
        url: '/#search-books',
        icons: [{ src: '/pwa-192.png?v=3', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Request a Book',
        short_name: 'Request',
        description: 'Request a new book to be added to BOOKISH',
        url: '/#request-book',
        icons: [{ src: '/pwa-192.png?v=3', sizes: '192x192', type: 'image/png' }],
      },
    ],
  };
}
