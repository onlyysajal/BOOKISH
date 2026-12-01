import fs from 'node:fs/promises';
import path from 'node:path';

const booksRaw = await fs.readFile(path.join(process.cwd(), 'src', 'data', 'books.json'), 'utf8');
const books = JSON.parse(booksRaw);

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://bookish.vercel.app').replace(/\/+$/, '');

const CATEGORY_SLUG_MAP = {
  'General Library': 'general-library',
  'New Arrivals': 'new-arrivals',
  'New Arrivals II': 'new-arrivals-2',
  'Network Marketing': 'network-marketing',
  'Stock Market & Finance': 'stock-market-finance',
  'Self Development': 'self-development',
  Biography: 'biography',
  'Meditation & Spirituality': 'meditation-spirituality',
  'Mental Health & Mind': 'mental-health-mind',
  Miscellaneous: 'miscellaneous',
};

const counts = new Map();
for (const b of books) {
  counts.set(b.category, (counts.get(b.category) || 0) + 1);
}

const llmsTxt = `# BOOKISH

> BOOKISH is a serverless 3D interactive digital book library offering ${books.length} curated Hindi and English books with per-book summaries, key takeaways, right-to-left page turning, Focus Zoom, ambient reading music, and Talk-to-Speech.

## Key Capabilities
- 3D Three.js Library Reading Room with Day and Night themes
- Dedicated URL, summary, key takeaways, breadcrumbs, JSON-LD Book & FAQPage schema for every book
- Right-to-left page turning with paper sound effects & Talk-to-Speech (Hindi & English)
- Focus Zoom Mode (75% to 240%) and protected in-browser reading
- Reader Request Desk for requesting additional books

## Library Sections
${Array.from(counts.entries())
  .sort((a, b) => b[1] - a[1])
  .map(
    ([name, count]) =>
      `- [${name} (${count} books)](${siteUrl}/category/${CATEGORY_SLUG_MAP[name] || name.toLowerCase().replace(/[^a-z0-9]+/g, '-')})`
  )
  .join('\n')}

## Full Catalog Index
- [Complete Book Catalog (llms-full.txt)](${siteUrl}/llms-full.txt)
- [XML Sitemap](${siteUrl}/sitemap.xml)
`;

const llmsFullTxt = `# BOOKISH — Complete ${books.length}-Book Catalog

Website: ${siteUrl}

## All Books
${books
  .map(
    (b) =>
      `- [${b.title}](${siteUrl}/books/${b.slug}) — Category: ${b.category} | Language: ${b.language}`
  )
  .join('\n')}
`;

await fs.writeFile(path.join(process.cwd(), 'public', 'llms.txt'), llmsTxt, 'utf8');
await fs.writeFile(path.join(process.cwd(), 'public', 'llms-full.txt'), llmsFullTxt, 'utf8');
console.log('Generated public/llms.txt and public/llms-full.txt for', books.length, 'books');
