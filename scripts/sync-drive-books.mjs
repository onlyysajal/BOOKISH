import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT_FOLDER_ID = '1MbyTqRDwNcoWme2jYMucgLWDTRhEqGCk';

// Standalone shared Drive files (e.g. Anime & Manga volumes) merged into the catalog
const EXTRA_FILES = [
  { id: '1hHIS4ATPDCyVkuGbB2CVXFeItDOBiuZ5', fileName: 'Jujutsu Kaisen (JJK) Volume 1.pdf', rawCategory: 'Anime & Manga' },
  { id: '1p7_ZgDHMsPB86XfKOqbmZSrteT_6phe1', fileName: 'Jujutsu Kaisen (JJK) Volume 2.pdf', rawCategory: 'Anime & Manga' },
  { id: '19CdGROpCjlAXvQNCps66zCcynCvhLmC4', fileName: 'Jujutsu Kaisen (JJK) Volume 3.pdf', rawCategory: 'Anime & Manga' },
  { id: '1mwo7yTWnI6ZgO1-ODmjt4rGS5fPMArzW', fileName: 'Jujutsu Kaisen (JJK) Volume 4.pdf', rawCategory: 'Anime & Manga' },
  { id: '1vyiqa3MunjsLiIlDqF8YPBI3Pg4i34J_', fileName: 'Jujutsu Kaisen (JJK) Volume 5.pdf', rawCategory: 'Anime & Manga' },
  { id: '1jWL6T9p6pJA3sBlMATVEkmiR_W28JwuK', fileName: 'Jujutsu Kaisen (JJK) Volume 6.pdf', rawCategory: 'Anime & Manga' },
  { id: '1i_fgWLahqpzGQo_H_DZdwyvl_DxFC3cA', fileName: 'Jujutsu Kaisen (JJK) Volume 7.pdf', rawCategory: 'Anime & Manga' },
  { id: '1MRcRM_5dXfAHghLgfr9GJts93IvHDeoU', fileName: 'Jujutsu Kaisen (JJK) Volume 8.pdf', rawCategory: 'Anime & Manga' },
  { id: '1PAYicW4Eecdf4pkS7p2-7gr3g09QrdT_', fileName: 'Jujutsu Kaisen (JJK) Volume 9.pdf', rawCategory: 'Anime & Manga' },
  { id: '1z6II1SI81Po_LqlcCO_mfL9AIV0JgNk-', fileName: 'Jujutsu Kaisen (JJK) Volume 10.pdf', rawCategory: 'Anime & Manga' },
  {
    id: 'spy-x-family-ch-001',
    slug: 'spy-x-family-chapter-1-full-color',
    title: 'Spy x Family — Chapter 1 (Full Color)',
    fileName: '[CH] [001] SPY X FAMILY (Full Color) @Manga_Shrine.pdf',
    rawCategory: 'Anime & Manga',
    localPath: 'SPY X FAMILY/[CH] [001] SPY X FAMILY (Full Color) @Manga_Shrine.pdf',
  },
];

async function scanLocalMangaFolder() {
  const folder = path.join(process.cwd(), 'SPY X FAMILY');
  const results = [];
  try {
    const names = (await fs.readdir(folder)).filter((f) => f.toLowerCase().endsWith('.pdf')).sort();
    for (const file of names) {
      const m = file.match(/\[(\d+)\]/);
      const num = m ? parseInt(m[1], 10) : 1;
      const pad = String(num).padStart(3, '0');
      const stat = await fs.stat(path.join(folder, file));
      results.push({
        id: `spy-x-family-ch-${pad}`,
        slug: `spy-x-family-chapter-${num}-full-color`,
        title: `Spy x Family — Chapter ${num} (Full Color)`,
        fileName: file,
        rawCategory: 'Anime & Manga',
        localPath: `SPY X FAMILY/${file}`,
        localSize: stat.size,
        coverUrl: `/covers/spy-x-family-ch-${pad}.jpg`,
      });
    }
  } catch {}
  return results;
}

const FOLDER_CATEGORY_HINTS = {
  'Anime & Manga': 'Anime & Manga',
  BIOGRAPHY: 'Biography & History',
  'MEDITATION SPIRITUALITY': 'Meditation & Spirituality',
  'MENTAL HEALTH HUMAN BRAIN': 'Mental Health & Mind',
  'NETWORK MARKETING': 'Network Marketing',
  'SELF DEVELOPMENT': 'Self Development',
  'STOCK MARKET': 'Stock Market & Finance',
};

const SUBJECT_RULES = [
  {
    category: 'Stock Market & Finance',
    pattern:
      /stock|share|शेयर|स्टॉक|mutual\s*fund|म्यूचुअल|buffett|graham|darvas|निकोलस|technical analysis|invest|निवेश|rich dad|ameer|अमीर|babylon|wealth|money|paisa|पैसा|dhan|धन|daulat|दौलत|crore|करोड़|financial|trading|निवेशकों/i,
  },
  {
    category: 'Network Marketing',
    pattern:
      /network\s*marketing|नेटवर्क\s*मार्केटिंग|45\s*second|mlm|21st\s*century|sawal\s*hi\s*jawab|सवाल\s*ही\s*जवाब/i,
  },
  {
    category: 'Business & Entrepreneurship',
    pattern:
      /business|व्यापार|startup|entrepreneur|ratan tata|google|seo|affiliate|digital|marketing|sales|selling|सेलिंग|copywrit|corporate|chanakya|kautilya|kauitilya|earthshastra|arthashastra|leadership|presentation|management|ronnie|स्कूवाला|रश्मि बंसल|rashmi/i,
  },
  {
    category: 'Biography & History',
    pattern:
      /einstein|carnegie|ashoka|benjamin franklin|atmakatha|आत्मकथा|bhagat singh|jail diary|chandragupta|chandragupt|dhirubhai|धीरुभाई|gandhi|vivekananda|विवेकानंद|ajadi|आजादी|history|इतिहास|sapiens|सेपियनस|भूगोल|सियालकोट|सोने की चिड़िया|लुटेरे अंग्रेज|biography/i,
  },
  {
    category: 'Meditation & Spirituality',
    pattern:
      /ramayana|रामायण|gita|गीता|krishna|कृष्ण|bhakti|dhyaan|ध्यान|meditation|chetna|चेतना|atmanubhuti|आत्मानुभूति|samadhi|समाधि|osho|ओशो|sambhog|संभोग|spirit|आत्मा|aatma|सन्यासी|sanyasi|monk|ved|वेद|karma|कर्म|bhagya|भाग्य/i,
  },
  {
    category: 'Mental Health & Mind',
    pattern:
      /subconscious|mind|माइंड|mann|मन|brain|mental|chinta|चिंता|stress|anand|आनंद|happiness|memory|स्मरण|forgiveness|mafi|मनोविज्ञान|psychology|thought|विचार|as a man thinketh|all is well/i,
  },
  {
    category: 'Literature & Stories',
    pattern:
      /godan|गोदान|premchand|प्रेमचंद|animal farm|aanandmath|anandmath|kahani|कहानी|kahaniyan|कहानियां|कथा|katha|kavitayen|कविता|centauri|mafia|माफिया|novel|story|stories|बैलों/i,
  },
  {
    category: 'Health & Lifestyle',
    pattern:
      /health|diabetes|yoga|योग|body language|speak english|स्पीक इंग्लिश|marks|पढ़ना|padhna|aalsi logon/i,
  },
  {
    category: 'Self Development',
    pattern:
      /rules for life|habits|आदतें|adatein|zindagi|जिंदगी|safalta|सफलता|success|सफल|सक्सेस|kamyabi|कामयाबी|atmavishwas|aatm-vishwas|आत्मविश्वास|confidence|bolne ki kala|vani|communication|samay|समय|time|badi soch|soch|सोच|napoleon hill|नेपोलियन|prerna|प्रेरणा|smart|best|message to garcia|unposted|apreshit|commandments|fish|har din|himmat|हिम्मत|रुक जाना|चीज किसने|cheese|मुश्किल|kamyab|रहस्य|rahasya|secret|forge your future|family wisdom/i,
  },
];

const SPINE_PALETTES = [
  '#7c2d12',
  '#1e3a5f',
  '#14532d',
  '#581c87',
  '#7f1d1d',
  '#78350f',
  '#312e81',
  '#3f3f46',
  '#0f4c5c',
  '#5c3a21',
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

function detectLanguage(title, rawFolder) {
  const hasDevanagari = /[\u0900-\u097F]/.test(title);
  const hasLatin = /[a-zA-Z]/.test(title);
  if (rawFolder === 'Anime & Manga') return 'English';
  if (hasDevanagari && hasLatin) return 'Hindi & English';
  if (hasDevanagari) return 'Hindi';
  if (/hindi/i.test(title)) return 'Hindi';
  return 'English / Hindi';
}

function classifyBook(title, fileName, rawFolder) {
  if (FOLDER_CATEGORY_HINTS[rawFolder]) {
    return FOLDER_CATEGORY_HINTS[rawFolder];
  }
  const haystack = `${title} ${fileName}`;
  for (const rule of SUBJECT_RULES) {
    if (rule.pattern.test(haystack)) {
      return rule.category;
    }
  }
  return 'General Wisdom';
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
  const localManga = await scanLocalMangaFolder();
  rawFiles.push(...EXTRA_FILES.filter((e) => !localManga.some((l) => l.id === e.id)), ...localManga);

  const seenIds = new Set();
  const uniqueFiles = rawFiles.filter((f) => {
    if (seenIds.has(f.id)) return false;
    seenIds.add(f.id);
    return true;
  });

  const usedSlugs = new Set();
  const books = uniqueFiles.map((file, index) => {
    const title = file.title || cleanBookTitle(file.fileName);
    const slug = file.slug || makeSlug(title, file.id, usedSlugs);
    const category = classifyBook(title, file.fileName, file.rawCategory);
    const spineColor = SPINE_PALETTES[index % SPINE_PALETTES.length];
    return {
      id: file.id,
      slug,
      title,
      fileName: file.fileName,
      category,
      language: detectLanguage(title, file.rawCategory),
      spineColor,
      ...(file.localPath ? { localPath: file.localPath } : {}),
      ...(file.localSize ? { localSize: file.localSize } : {}),
      ...(file.coverUrl ? { coverUrl: file.coverUrl } : {}),
    };
  });

  books.sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }));

  const outPath = path.join(process.cwd(), 'src', 'data', 'books.json');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(books, null, 2), 'utf8');

  const counts = {};
  for (const b of books) counts[b.category] = (counts[b.category] || 0) + 1;
  console.log(`Synced & categorized ${books.length} books:`, counts);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
