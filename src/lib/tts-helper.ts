// Accurate geometry-aware PDF text extraction, Devanagari ToUnicode repair,
// and natural voice selection for Talk-to-Speech.

export interface PdfTextItemLike {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
  hasEOL?: boolean;
}

const REPH_MARKER = '\uE001';
const CHOTI_I_MARKER = '\uE002';

// Common broken ToUnicode CMap character substitutions found in Hindi PDF generators
// (InDesign / Mangal / Kokila / Acrobat subset CMap mismatches)
const HINDI_CMAP_FIXES: [RegExp, string][] = [
  // Null bytes inside retroflex consonants (ड\u0000 -> ड़)
  [/ड\u0000+/g, 'ड़'],
  [/ढ\u0000+/g, 'ढ़'],
  [/\u0000+/g, ''],

  // Sundanese / Vedic / Ol Chiki subset glyph codes seen in Hindi translations
  [/ᮧ/g, 'प्र'],
  [/ᳱ/g, 'ी'],
  [/᳍/g, 'द्ध'],
  [/ᱭ/g, 'ीं'],
  [/᭨/g, 'ल्'],
  [/᭠/g, 'न्'],
  [/ᱶ/g, 'ें'],
  [/ᮥ/g, 'ु'],
  [/ᮤ/g, CHOTI_I_MARKER],
  [/ᳰ/g, CHOTI_I_MARKER],
  [/ᮦ/g, 'े'],
  [/᭵/g, 'स्'],
  [/᭭/g, 'स्'],
  [/᭷/g, 'त्'],
  [/᭜/g, 'त्'],
  [/᭪/g, 'क्'],
  [/᭍/g, 'क्'],
  [/᭬/g, REPH_MARKER],
  [/ᭅ/g, REPH_MARKER],
  [/᭰/g, 'प्'],
  [/ᮢ/g, 'त्र'],
  [/ᭃ/g, 'क्ष'],
  [/᭄/g, 'ज्ञ'],
  [/ᮕ/g, 'ग्र'],
  [/᳖/g, 'न्न'],
  [/ᲂ/g, 'ों'],
  [/ᲊ/g, 'ई'],
  [/ᱨ/g, 'रू'],
  [/ᱹ/g, 'ैं'],

  // Latin Extended-B / IPA / Greek CMap substitutions (Acrobat/InDesign Mangal subset)
  [/कȇ/g, 'के'],
  [/ȇ/g, 'े'],
  [/मȷ/g, 'में'],
  [/ȷ/g, 'ें'],
  [/हȉ/g, 'है'],
  [/ȉ/g, 'ै'],
  [/हɀ/g, 'हैं'],
  [/ɀ/g, 'ैं'],
  [/बƨत/g, 'बहुत'],
  [/ƨ/g, 'हु'],
  [/ȑ/g, 'ं'],
  [/ŧ/g, 'त्'],
  [/ɓ/g, REPH_MARKER],
  [/à/g, REPH_MARKER],
  [/ʢ/g, 'द्ध'],
  [/यɋ/g, 'र्यों'],
  [/ɋ/g, 'यों'],
  [/¹/g, 'ध्'],
  [/û/g, 'ध्'],
  [/ď/g, 'प्र'],
  [/Ā/g, 'क्र'],
  [/Ê/g, 'स्'],
  [/§/g, 'क्'],
  [/ǧ/g, 'की'],
  [/Ǫ/g, 'कु'],
  [/ǣ/g, 'री'],
  [/¶/g, 'त्य'],
  [/½/g, 'ब्'],
  [/©/g, 'गि'],
  [/ʈ/g, 'क्'],
  [/Æ/g, 'व्'],
  [/ǥ/g, ''],
  [/ʇ/g, 'ति'],
  [/ʧ/g, 'द्व'],

  // Extended Latin-A/B subset codes (Biography / classic Hindi PDFs)
  [/ěर/g, 'रि'],
  [/ě/g, 'रि'],
  [/ü/g, 'न्'],
  [/Ć/g, 'ल्'],
  [/Ú/g, 'ें'],
  [/Ĩ/g, 'ु'],
  [/ŷ/g, 'रू'],
  [/ś/g, 'द्ध'],
  [/ø/g, 'त्'],
  [/ë/g, 'ग्य'],
  [/Ɓ/g, 'ों'],
  [/ğ/g, 'हीं'],
  [/Ģ/g, 'की'],
  [/Ĵ/g, 'प्र'],
  [/Ŭ/g, 'ष्ठ'],
  [/Ù/g, CHOTI_I_MARKER],
];

const CONSONANT = '[\u0915-\u0939\u0958-\u095F]';
const CLUSTER = `(?:${CONSONANT}\u094D)*${CONSONANT}`;

export function repairHindiPdfText(input: string): string {
  let out = input;

  for (const [pattern, replacement] of HINDI_CMAP_FIXES) {
    out = out.replace(pattern, replacement);
  }

  // Remove stray space after halant/virama (`प्रस् तुत` -> `प्रस्तुत`, `चित्र ण` -> `चित्रण`)
  out = out.replace(/\u094D\s+/g, '\u094D');

  // Remove stray spaces before Devanagari vowel signs / halant / anusvara / reph
  out = out.replace(
    new RegExp(
      `([\\u0904-\\u0939\\u0958-\\u095F])\\s+([\\u0900-\\u0903\\u093A-\\u094F\\u0951-\\u0957\\u0962-\\u0963${REPH_MARKER}])`,
      'g'
    ),
    '$1$2'
  );
  // Fix common split words like `हु आ` -> `हुआ`, `चित्र ण` -> `चित्रण`, `बिल्क` -> `बल्कि`
  out = out.replace(/हु\s+आ/g, 'हुआ');
  out = out.replace(/ह\s*ु\s*आ/g, 'हुआ');
  out = out.replace(/बह\s*ु\s*त/g, 'बहुत');
  out = out.replace(/चित्र\s+ण/g, 'चित्रण');
  out = out.replace(/बिल्क/g, 'बल्कि');
  out = out.replace(/प्रितिष्ठत/g, 'प्रतिष्ठित');
  out = out.replace(/वििभन्न/g, 'विभिन्न');
  out = out.replace(/आत्मिनर्भर/g, 'आत्मनिर्भर');
  out = out.replace(/जूनाग\s+जिले/g, 'जूनागढ़ जिले');

  // Move explicit visual-order CHOTI_I_MARKER (`ᳰ`, `Ù`, `ᮤ`) after the following consonant cluster
  out = out.replace(
    new RegExp(`${CHOTI_I_MARKER}\\s*(${CLUSTER})`, 'g'),
    '$1\u093F'
  );
  out = out.replace(new RegExp(CHOTI_I_MARKER, 'g'), '\u093F');

  // Reorder visual-order `ि` (\u093F) placed after whitespace/punctuation/vowel before a consonant cluster
  out = out.replace(
    new RegExp(`(^|[\\s(\\[\\"'“‘।,\u0904-\u0914\u093E-\u094E\u0902\u0903])\u093F(${CLUSTER})`, 'g'),
    '$1$2\u093F'
  );

  // Move trailing REPH_MARKER (`र्`) BEFORE the preceding consonant cluster+matras
  // e.g. `काय<REPH>` -> `कार्य`, `गोवद्ध<REPH>न` -> `गोवर्द्धन`, `आथि<REPH>क` -> `आर्थिक`
  out = out.replace(
    new RegExp(`(${CLUSTER}[\u093E-\u094C\u0962\u0963]*)${REPH_MARKER}`, 'g'),
    'र्$1'
  );
  out = out.replace(new RegExp(REPH_MARKER, 'g'), 'र्');

  // Clean stray control characters
  out = out.replace(/[\u0000-\u001F\u007F]/g, ' ');
  return out;
}

/**
 * Reconstructs natural reading-order lines from PDF.js TextItems using (x, y) geometry,
 * skipping running page headers/footers and preserving accurate word spacing.
 */
export function extractAccuratePageText(
  items: PdfTextItemLike[],
  pageHeight = 800
): string {
  interface PlacedItem {
    str: string;
    x: number;
    y: number;
    w: number;
    h: number;
    hasEOL: boolean;
  }

  const placed: PlacedItem[] = [];
  for (const it of items) {
    if (!it.str) continue;
    const tr = it.transform;
    const x = tr ? tr[4] : 0;
    const y = tr ? tr[5] : 0;
    const h = it.height || (tr ? Math.abs(tr[3]) : 12) || 12;
    const w = it.width || 0;
    placed.push({ str: it.str, x, y, w, h, hasEOL: Boolean(it.hasEOL) });
  }

  if (placed.length === 0) return '';

  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of placed) {
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const spanY = Math.max(pageHeight, maxY - minY);

  const lineBuckets: { y: number; items: PlacedItem[] }[] = [];
  for (const item of placed) {
    const bucket = lineBuckets.find(
      (b) => Math.abs(b.y - item.y) <= Math.max(4, item.h * 0.45)
    );
    if (bucket) {
      bucket.items.push(item);
    } else {
      lineBuckets.push({ y: item.y, items: [item] });
    }
  }

  lineBuckets.sort((a, b) => b.y - a.y);

  const lines: string[] = [];
  for (const bucket of lineBuckets) {
    bucket.items.sort((a, b) => a.x - b.x);

    let lineText = '';
    let prevEndX = -Infinity;
    for (const seg of bucket.items) {
      if (prevEndX !== -Infinity) {
        const gap = seg.x - prevEndX;
        const spaceThreshold = Math.max(2.2, seg.h * 0.18);
        if (gap > spaceThreshold && !lineText.endsWith(' ') && !seg.str.startsWith(' ')) {
          lineText += ' ';
        }
      }
      lineText += seg.str;
      prevEndX = seg.x + seg.w;
    }

    const trimmed = lineText.trim();
    if (!trimmed) continue;

    const isTopOrBottomEdge =
      bucket.y > maxY - spanY * 0.04 || bucket.y < minY + spanY * 0.04;
    if (isTopOrBottomEdge && /^(\d{1,4}|page\s*\d+|पृष्ठ\s*\d+)$/i.test(trimmed)) {
      continue;
    }

    lines.push(trimmed);
  }

  let joined = '';
  for (const line of lines) {
    if (joined.endsWith('-')) {
      joined = joined.slice(0, -1) + line;
    } else if (joined) {
      joined += ' ' + line;
    } else {
      joined = line;
    }
  }

  return joined;
}

export function cleanPdfTextForSpeech(rawText: string): {
  text: string;
  isHindi: boolean;
  isLikelyLegacyFont: boolean;
} {
  let text = repairHindiPdfText(rawText)
    .replace(/[|_~=•▪▫●◆■□★☆]{2,}/g, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\bpage\s+\d+\b/gi, ' ')
    .replace(/(?:^|\s)[–—-]\s*\d+\s*[–—-](?:\s|$)/g, ' ')
    .replace(/।/g, '। ')
    .replace(/\s+([,.;:!?।])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  text = text.replace(/\b([A-Za-z])\s+(?=[A-Za-z]\b)/g, '$1');

  const devanagariChars = (text.match(/[\u0900-\u097F]/g) || []).length;
  const latinLetters = (text.match(/[A-Za-z]/g) || []).length;
  const symbolArtifacts = (text.match(/[{}\[\]\\^`~<>@#$%*]/g) || []).length;

  const isHindi = devanagariChars > 8;
  const isLikelyLegacyFont =
    !isHindi &&
    text.length > 40 &&
    symbolArtifacts / text.length > 0.06 &&
    latinLetters > 15;

  return { text, isHindi, isLikelyLegacyFont };
}

export function splitIntoClearSentences(text: string): string[] {
  if (!text) return [];
  const rawParts = text.split(/(?<=[.!?।])\s+/);
  const chunks: string[] = [];

  for (const part of rawParts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.length <= 145) {
      chunks.push(trimmed);
    } else {
      const words = trimmed.split(' ');
      let buf = '';
      for (const word of words) {
        if ((buf + ' ' + word).length > 135 && buf) {
          chunks.push(buf.trim());
          buf = word;
        } else {
          buf = (buf + ' ' + word).trim();
        }
      }
      if (buf) chunks.push(buf.trim());
    }
  }
  return chunks;
}

export function pickClearVoice(
  voices: SpeechSynthesisVoice[],
  isHindi: boolean
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const preferred = isHindi
    ? [
        'google हिन्दी',
        'microsoft swara',
        'microsoft madhur',
        'microsoft kalpana',
        'lekha',
        'hindi',
      ]
    : [
        'microsoft neerja',
        'microsoft aria',
        'google us english',
        'google uk english',
        'samantha',
        'natural',
      ];

  const lower = (s: string) => s.toLowerCase();

  for (const needle of preferred) {
    const match = voices.find((v) => lower(v.name).includes(needle));
    if (match) return match;
  }

  if (isHindi) {
    return (
      voices.find((v) => lower(v.lang).startsWith('hi')) ||
      voices.find((v) => lower(v.lang).includes('in')) ||
      null
    );
  }

  return (
    voices.find((v) => lower(v.lang) === 'en-in') ||
    voices.find((v) => lower(v.lang) === 'en-us') ||
    voices.find((v) => lower(v.lang).startsWith('en')) ||
    null
  );
}
