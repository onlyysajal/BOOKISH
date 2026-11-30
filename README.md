# BOOKISH

A serverless **3D interactive book library & protected scroll-only reader** built with **Next.js (App Router)**, **Three.js**, **Tailwind CSS**, and **PDF.js**.

## Features

- **3D Three.js Library Background**: Full-screen WebGL library aisle filled with instanced leather-bound books, warm candlelit sconces, and floating golden dust motes that respond subtly to cursor and scroll.
- **3D Book Opening Animation**: Clicking or visiting a book opens a Three.js hardcover volume textured with the book's cover, fanning parchment leaves before revealing the reader.
- **352+ Books with Dedicated Pages**: Every book from the library archive has its cover picture and title on the main shelf and its own static route at `/books/[slug]`.
- **Scroll-Only Protected Read Mode**:
  - Continuous vertical scroll canvas rendering (`pdfjs-dist` + HTTP `206` Range streaming via serverless `/api/read/[id]`).
  - Distraction-free **Read Mode** with Day (Ivory), Sepia Parchment, and Night (Midnight Ink) themes + zoom controls.
  - **No-Download & Anti-Screenshot Guards**: Ephemeral HMAC-signed read tokens, `Content-Disposition: inline` + `application/octet-stream`, blocked direct document navigation, disabled right-click/save/print (`@media print` hidden), keyboard shortcut interception, and automatic Privacy Shield curtain on window blur or tab switch.
- **Serverless Book Request Desk**: Built-in `#request-book` contact section (`POST /api/request-book`) allowing readers to request new books by name, with optional `BOOK_REQUEST_WEBHOOK_URL` or `GITHUB_REQUEST_TOKEN` forwarding.

## Syncing Books from Google Drive

```bash
node scripts/sync-drive-books.mjs
```

## Development & Serverless Deployment

```bash
npm install
npm run dev
```

Deploy directly to Vercel or any Next.js serverless platform. Optional environment variables:

- `BOOKISH_TOKEN_SECRET`: Custom HMAC secret for reader session tokens.
- `BOOK_REQUEST_WEBHOOK_URL`: Discord/Slack/Formspree webhook URL for book request submissions.
- `GITHUB_REQUEST_TOKEN`: GitHub token to automatically create issues on book requests.
