// Text cleanup and natural voice selection for crystal-clear Talk-to-Speech

export function cleanPdfTextForSpeech(rawText: string): {
  text: string;
  isHindi: boolean;
  isLikelyLegacyFont: boolean;
} {
  let text = rawText
    // Rejoin hyphenated line breaks
    .replace(/-\s+/g, '')
    // Strip isolated decorative rules and symbols
    .replace(/[|_~=•▪▫●◆■□★☆]{2,}/g, ' ')
    // Strip URLs
    .replace(/https?:\/\/\S+/gi, ' ')
    // Strip standalone page markers like "Page 12" or "- 12 -"
    .replace(/\bpage\s+\d+\b/gi, ' ')
    .replace(/(?:^|\s)[–—-]\s*\d+\s*[–—-](?:\s|$)/g, ' ')
    // Normalize Devanagari danda spacing for clean pauses
    .replace(/।/g, '। ')
    .replace(/\s+([,.;:!?।])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  // Fix spaced-out PDF heading letters like "C H A P T E R" -> "CHAPTER"
  text = text.replace(/\b([A-Za-z])\s+(?=[A-Za-z]\b)/g, '$1');

  const devanagariChars = (text.match(/[\u0900-\u097F]/g) || []).length;
  const latinLetters = (text.match(/[A-Za-z]/g) || []).length;
  const symbolArtifacts = (text.match(/[{}\[\]\\^`~<>@#$%*]/g) || []).length;

  const isHindi = devanagariChars > 8;
  // Detect legacy non-Unicode Hindi PDFs (KrutiDev/Chanakya) that output ASCII symbol soup
  const isLikelyLegacyFont =
    !isHindi && text.length > 40 && symbolArtifacts / text.length > 0.05 && latinLetters > 15;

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
