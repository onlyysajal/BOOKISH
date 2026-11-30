import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT_FOLDER_ID = '1MbyTqRDwNcoWme2jYMucgLWDTRhEqGCk';

const CATEGORY_LABELS = {
  General: 'General Library',
  'BIOGRAPHY': 'Biography',
  'MEDITATION SPIRITUALITY': 'Meditation & Spirituality',
  'MENTAL HEALTH HUMAN BRAIN': 'Mental Health & Mind',
  'MISCELLANEOUS': 'Miscellaneous',
  'NETWORK MARKETING': 'Network Marketing',
  'NEW BOOK UPDATE 2': 'New Arrivals II',
  'NEW BOOKS UPDATE': 'New Arrivals',
  'SELF DEVELOPMENT': 'Self Development',
  'STOCK MARKET': 'Stock Market & Finance',
};

const SPINE_PALETTES = [
  '#7c2d12', // burnt umber
  '#1e3a5f', // midnight navy
  '#14532d', // forest emerald
  '#581c87', // royal plum
  '#7f1d1d', // crimson leather
  '#78350f', // antique cognac
  '#312e81', // deep indigo
  '#3f3f46', // charcoal cloth
  '#0f4c5c', // deep teal
  '#5c3a21', // chestnut
];

function decodeHtml(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function cleanBookTitle(rawFilename) {
  let name = rawFilename.replace(/\.pdf$/i, '');
  name = name.replace(/^[._\s]+/, '');
  name = name.replace(/_nodrm$/i, '');
  name = name.replace(/\(\d+\)$/, '');
  name = name.replace(/_/g, ' ');
  name = name.replace(/\s+/g, ' ').trim();
  // Clean common suffix clutter like " - Hindi (Hindi Edition)" -> keep readable
  name = name.replace(/\s*\(Hindi Edition\)\s*/gi, ' (Hindi)').trim();
  name = name.replace(/\s*\(Hindi\)\s*\(Hindi\)/gi, ' (Hindi)').trim();
  return name || rawFilename;
}

function makeSlug(title, id, usedSlugs) {
  let base = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);

  if (!base || base.length < 3) {
    base = `book-${id.slice(0, 8).toLowerCase()}`;
  }

  let candidate = base;
  if (usedSlugs.has(candidate)) {
    candidate = `${base}-${id.slice(0, 6).toLowerCase()}`;
  }
  let counter = 2;
  while (usedSlugs.has(candidate)) {
    candidate = `${base}-${counter++}`;
  }
  usedSlugs.add(candidate);
  return candidate;
}

function detectLanguage(title) {
  const hasDevanagari = /[\u0900-\u097F]/.test(title);
  const hasLatin = /[a-zA-Z]/.test(title);
  if (hasDevanagari && hasLatin) return 'Hindi & English';
  if (hasDevanagari) return 'Hindi';
  if (/hindi/i.test(title)) return 'Hindi';
  return 'English / Hindi';
}

async function parseEmbeddedFolder(id) {
  const res = await fetch(`https://drive.google.com/embeddedfolderview?id=${id}#list`, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch folder ${id}: ${res.status}`);
  }
  const html = await res.text();
  const entries = [];
  const blockRegex =
    /<div class="flip-entry" id="entry-([a-zA-Z0-9_-]+)"[\s\S]*?<a href="([^"]+)"[\s\S]*?<div class="flip-entry-title">([^<]+)<\/div>/g;
  let m;
  while ((m = blockRegex.exec(html)) !== null) {
    const [, itemId, href, rawTitle] = m;
    entries.push({
      id: itemId,
      title: decodeHtml(rawTitle),
      isFolder: href.includes('/folders/'),
    });
  }
  return entries;
}

async function main() {
  const visited = new Set();
  const rawFiles = [];

  async function walk(folderId, folderPath) {
    if (visited.has(folderId)) return;
    visited.add(folderId);
    const entries = await parseEmbeddedFolder(folderId);
    for (const entry of entries) {
      if (entry.isFolder) {
        await walk(entry.id, [...folderPath, entry.title]);
      } else if (entry.title.toLowerCase().endsWith('.pdf')) {
        rawFiles.push({
          id: entry.id,
          fileName: entry.title,
          rawCategory: folderPath[0] || 'General',
        });
      }
    }
  }

  await walk(ROOT_FOLDER_ID, []);

  // Deduplicate by Drive file ID
  const seenIds = new Set();
  const uniqueFiles = rawFiles.filter((f) => {
    if (seenIds.has(f.id)) return false;
    seenIds.add(f.id);
    return true;
  });

  const usedSlugs = new Set();
  const books = uniqueFiles.map((file, index) => {
    const title = cleanBookTitle(file.fileName);
    const slug = makeSlug(title, file.id, usedSlugs);
    const category = CATEGORY_LABELS[file.rawCategory] || file.rawCategory;
    const spineColor = SPINE_PALETTES[index % SPINE_PALETTES.length];
    return {
      id: file.id,
      slug,
      title,
      fileName: file.fileName,
      category,
      language: detectLanguage(title),
      spineColor,
    };
  });

  // Sort alphabetically by title (with General/categories preserved)
  books.sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }));

  const outPath = path.join(process.cwd(), 'src', 'data', 'books.json');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(books, null, 2), 'utf8');
  console.log(`Synced ${books.length} books to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
