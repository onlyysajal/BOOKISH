import type { Book } from '@/lib/books';

export const SITE_NAME = 'BHIKMANGA';
const rawEnvSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : '') ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
  'https://bhikmanga.vercel.app';
export const SITE_URL = rawEnvSiteUrl.replace(/\/+$/, '');

export interface FaqItem {
  question: string;
  answer: string;
}

export interface CategorySeoInfo {
  name: string;
  slug: string;
  headline: string;
  summary: string;
  highlights: string[];
  faqs: FaqItem[];
}

export interface BookSeoProfile {
  cleanCoreTitle: string;
  detectedAuthor: string | null;
  shortAnswer: string;
  summary: string;
  takeaways: string[];
  keywords: string[];
  faqs: FaqItem[];
}

const CATEGORY_SLUG_MAP: Record<string, string> = {
  'Anime & Manga': 'anime-manga',
  'Self Development': 'self-development',
  'Stock Market & Finance': 'stock-market-finance',
  'Business & Entrepreneurship': 'business-entrepreneurship',
  'Network Marketing': 'network-marketing',
  'Meditation & Spirituality': 'meditation-spirituality',
  'Biography & History': 'biography-history',
  'Mental Health & Mind': 'mental-health-mind',
  'Literature & Stories': 'literature-stories',
  'Health & Lifestyle': 'health-lifestyle',
  'General Wisdom': 'general-wisdom',
};

export function getCategorySlug(categoryName: string): string {
  return (
    CATEGORY_SLUG_MAP[categoryName] ||
    categoryName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  );
}

const CATEGORY_DETAILS: Record<
  string,
  Omit<CategorySeoInfo, 'name' | 'slug'>
> = {
  'Anime & Manga': {
    headline: 'Jujutsu Kaisen (JJK) & Spy x Family Manga — Read Right-to-Left',
    summary:
      'Read Jujutsu Kaisen (JJK) Volumes 1 through 10 and Spy x Family Chapters 1 through 10 (Full Color) in authentic right-to-left manga reading flow on BHIKMANGA. Enjoy razor-sharp ink & full-color contrast, two-finger Pinch Zoom, Full Screen mode, and crisp page-turn sound effects.',
    highlights: [
      'Authentic right-to-left (RTL) Japanese manga page-turning experience.',
      'Includes Jujutsu Kaisen (JJK) Volumes 1–10 and Spy x Family Chapters 1–10 (Full Color).',
      'Crisp original contrast with Pinch Zoom, Voice Page-Turn Commands, and Full Screen Mode.',
    ],
    faqs: [
      {
        question: 'Which Anime & Manga volumes are available on BHIKMANGA?',
        answer:
          'BHIKMANGA features Spy x Family Chapters 1 to 10 (Full Color) and Jujutsu Kaisen (JJK) Volumes 1 to 10 in the Manga Section, readable online right-to-left.',
      },
      {
        question: 'Does BHIKMANGA support right-to-left reading for manga?',
        answer:
          'Yes. BHIKMANGA turns pages from right to left naturally with touch swipe, Pinch Zoom, and Full Screen Mode across Android, iOS, and desktop.',
      },
    ],
  },
  'General Wisdom': {
    headline: 'Hindi & Bilingual Wisdom, Classics & Knowledge Books',
    summary:
      'Explore the BHIKMANGA General Wisdom shelf featuring curated Hindi and English books on practical knowledge, communication, daily philosophy, and timeless insights—all readable online in Full Screen and Focus Zoom.',
    highlights: [
      'Wide selection of Hindi and bilingual non-fiction and practical guides.',
      'Covers everyday wisdom, general knowledge, communication, and life skills.',
      'Readable directly in-browser with Pinch Zoom, Ambient Music, and Talk-to-Speech.',
    ],
    faqs: [
      {
        question: 'What books are available in the BHIKMANGA General Wisdom section?',
        answer:
          'General Wisdom features curated Hindi and bilingual titles covering practical life skills, philosophy, communication, and foundational knowledge.',
      },
      {
        question: 'Can I read General Wisdom books online on mobile and desktop?',
        answer:
          'Yes. Every book has its own dedicated page with right-to-left page turning, pinch-to-zoom, Full Screen mode, and Talk-to-Speech narration.',
      },
    ],
  },
  'Business & Entrepreneurship': {
    headline: 'Business Strategy, Startups, Leadership & Marketing Books',
    summary:
      'Discover actionable books on entrepreneurship, digital marketing, SEO, sales psychology, leadership, and corporate Chanakya strategy in Hindi and English on BHIKMANGA.',
    highlights: [
      'Covers startup stories, business ideas, digital & affiliate marketing, and sales mastery.',
      'Includes Indian leadership classics and management playbooks.',
      'Crisp zoomed reading for charts and business frameworks.',
    ],
    faqs: [
      {
        question: 'Which Business & Entrepreneurship books are on BHIKMANGA?',
        answer:
          'BHIKMANGA offers 26 curated books on business ideas, startup journeys, leadership, SEO, digital marketing, and management in Hindi and English.',
      },
    ],
  },
  'Literature & Stories': {
    headline: 'Classic Novels, Short Stories & Literary Works in Hindi',
    summary:
      'Enjoy timeless stories, classic Hindi novels by Munshi Premchand, allegorical fiction, poetry, and imaginative tales presented for immersive online reading on BHIKMANGA.',
    highlights: [
      'Includes beloved literary classics, short story collections, and novels.',
      'Smooth right-to-left page turns with paper sound effects.',
    ],
    faqs: [
      {
        question: 'Can I read Hindi storybooks and novels online on BHIKMANGA?',
        answer:
          'Yes. Literature & Stories brings together classic Hindi novels, short stories, and literary translations readable right in your browser.',
      },
    ],
  },
  'Health & Lifestyle': {
    headline: 'Health Management, Wellness & Practical Lifestyle Guides',
    summary:
      'Explore practical guides on everyday health management, diabetes awareness, body language, study skills, and spoken English in clear Hindi and English editions.',
    highlights: [
      'Actionable wellness, study technique, and communication handbooks.',
      'Accessible in Day, Sepia, and Night reading themes.',
    ],
    faqs: [
      {
        question: 'What topics are covered in Health & Lifestyle?',
        answer:
          'This section includes books on holistic health management, diabetes care, body language, and practical learning skills.',
      },
    ],
  },
  'Network Marketing': {
    headline: 'Network Marketing, Direct Selling & Presentation Books in Hindi',
    summary:
      'Learn ethical team building, interpersonal persuasion, presentation mastery, and duplicatable leadership systems through curated Hindi Network Marketing books on BHIKMANGA.',
    highlights: [
      'Step-by-step communication and presentation playbooks in Hindi.',
      'Covers prospecting mindset, leadership duplication, and long-term business habits.',
    ],
    faqs: [
      {
        question: 'Which Network Marketing books can I read on BHIKMANGA?',
        answer:
          'BHIKMANGA hosts 22 Network Marketing books in Hindi covering presentation skills, team leadership, and relationship-driven growth.',
      },
    ],
  },
  'Stock Market & Finance': {
    headline: 'Stock Market, Technical Analysis & Investing Books in Hindi',
    summary:
      'Master equity investing, technical chart analysis, wealth compounding, and investor psychology with curated Hindi Stock Market and Finance books on BHIKMANGA.',
    highlights: [
      'Covers technical analysis, fundamental investing principles, and market discipline.',
      'Pinch Zoom & Full Screen Mode let you inspect financial charts sharply.',
    ],
    faqs: [
      {
        question: 'Are there Hindi Stock Market books for beginners on BHIKMANGA?',
        answer:
          'Yes. The Stock Market & Finance shelf includes 43 Hindi books on share market basics, technical analysis, mutual funds, and wealth creation.',
      },
    ],
  },
  'Self Development': {
    headline: 'Self Development, Mindset & Habit Mastery Books',
    summary:
      'Build lasting discipline, emotional resilience, goal clarity, and peak daily habits with 59 curated Self Development books available to read online on BHIKMANGA.',
    highlights: [
      'Actionable frameworks for confidence, time mastery, and positive thinking.',
      'Supports Full Screen Focus Mode, Sepia/Night themes, and Talk-to-Speech.',
    ],
    faqs: [
      {
        question: 'What topics do Self Development books on BHIKMANGA cover?',
        answer:
          'They cover habit formation, self-confidence, goal setting, productivity, and mindset transformation in accessible Hindi and English editions.',
      },
    ],
  },
  'Biography & History': {
    headline: 'Inspiring Biographies & Historical Chronicles',
    summary:
      'Read compelling life journeys of scientists, entrepreneurs, freedom fighters, and ancient leaders alongside world history classics on BHIKMANGA.',
    highlights: [
      'Real-world lessons on perseverance, leadership, and historical turning points.',
      'Presented in the Heritage Crimson reading theme for immersive storytelling.',
    ],
    faqs: [
      {
        question: 'Can I read Hindi biographies and history books online on BHIKMANGA?',
        answer:
          'Yes. You can read 21 full Hindi biographies and history titles directly in your browser with right-to-left page turning and Talk-to-Speech.',
      },
    ],
  },
  'Meditation & Spirituality': {
    headline: 'Meditation, Mindfulness & Spiritual Wisdom Books',
    summary:
      'Explore inner stillness, conscious living, Vedic philosophy, Ramayana, Gita, and mindfulness practices with curated Meditation & Spirituality books on BHIKMANGA.',
    highlights: [
      'Calm Sacred Lotus theme with optional continuous ambient reading music.',
      'Ideal for reflective evening reading in Warm Sepia or Night mode.',
    ],
    faqs: [
      {
        question: 'Does BHIKMANGA offer Meditation and Spirituality books in Hindi?',
        answer:
          'Yes. BHIKMANGA includes 28 spiritual and meditation classics in Hindi designed for serene, distraction-free reading.',
      },
    ],
  },
  'Mental Health & Mind': {
    headline: 'Mental Health, Subconscious Mind & Emotional Clarity Books',
    summary:
      'Understand stress management, subconscious conditioning, emotional balance, and the power of the human mind with curated Mental Health & Mind books on BHIKMANGA.',
    highlights: [
      'Practical insights into focus, anxiety relief, memory, and mental resilience.',
      'Pairs smoothly with ambient background music and Talk-to-Speech listening.',
    ],
    faqs: [
      {
        question: 'What books are in the Mental Health & Mind category?',
        answer:
          'This shelf features 18 books focused on human psychology, mental wellness, subconscious conditioning, and emotional strength.',
      },
    ],
  },
};

export function getCategorySeoInfo(
  categoryName: string,
  count: number
): CategorySeoInfo {
  const slug = getCategorySlug(categoryName);
  const details = CATEGORY_DETAILS[categoryName] || {
    headline: `${categoryName} Books to Read Online on BHIKMANGA`,
    summary: `Explore ${count} curated ${categoryName} books on BHIKMANGA with summaries, Focus Zoom reading mode, and Talk-to-Speech support.`,
    highlights: [
      `${count} curated books available for instant browser reading.`,
      'Mobile-responsive right-to-left page-turn reader with Focus Zoom.',
    ],
    faqs: [
      {
        question: `How many ${categoryName} books are on BHIKMANGA?`,
        answer: `There are currently ${count} curated books in the ${categoryName} section on BHIKMANGA.`,
      },
    ],
  };

  return {
    name: categoryName,
    slug,
    ...details,
  };
}

// Known authors / attributions detectable deterministically from book titles
const KNOWN_AUTHOR_RULES: [RegExp, string][] = [
  [/jujutsu kaisen|\bjjk\b/i, 'Gege Akutami'],
  [/george orwell/i, 'George Orwell'],
  [/12 rules for life/i, 'Jordan B. Peterson'],
  [/kauitilya|kautilya|earthshastra|arthashastra/i, 'Kautilya (Chanakya)'],
  [/chanakya/i, 'Acharya Chanakya'],
  [/aanandmath|anandmath/i, 'Bankim Chandra Chatterjee'],
  [/rashmi/i, 'Rashmi Bansal'],
  [/ati prabhavkari logon ki 7 adatein|7 habits/i, 'Stephen R. Covey'],
  [/rich dad poor dad|ameer baap/i, 'Robert T. Kiyosaki'],
  [/soch se ameer|think and grow rich/i, 'Napoleon Hill'],
  [/ramayana/i, 'Maharishi Valmiki (Traditional Heritage)'],
  [/gita|bhagavad/i, 'Vedic Heritage Scripture'],
  [/osho|sambhog se samadhi/i, 'Osho'],
  [/vivekananda/i, 'Swami Vivekananda'],
  [/premchand/i, 'Munshi Premchand'],
  [/apreshit patra|unposted letter/i, 'Mahatria Ra'],
  [/message to garcia/i, 'Elbert Hubbard'],
  [/45 second/i, 'Don Failla'],
  [/art of happiness|anand ka saral marg/i, 'Dalai Lama & Howard C. Cutler'],
  [/andrew carnegie/i, 'Biography of Andrew Carnegie'],
  [/albert einstein/i, 'Biography of Albert Einstein'],
  [/dhirubhai|धीरुभाई/i, 'Biography of Dhirubhai Ambani'],
  [/ashoka/i, 'Historical Biography of Emperor Ashoka'],
];

const TOPIC_INSIGHTS: [RegExp, string, string[]][] = [
  [
    /jujutsu kaisen|\bjjk\b|manga|anime/i,
    'high-stakes supernatural action, Jujutsu sorcery, cursed spirits, and gripping Shonen manga artwork by Gege Akutami',
    [
      'Experience Jujutsu Kaisen manga panels in crisp original ink contrast.',
      'Read naturally from right to left with smooth page-turn animations and paper audio.',
      'Use Pinch Zoom or Full Screen mode to inspect every detailed fight scene and dialogue bubble.',
    ],
  ],
  [
    /stock|share|शेयर|स्टॉक|technical analysis|invest|trading|निवेश/i,
    'market fundamentals, chart patterns, risk management, and disciplined long-term investing in Indian equity markets',
    [
      'Understand core stock market concepts and price-action patterns.',
      'Build emotional discipline to avoid impulsive trading mistakes.',
      'Apply practical risk-reward principles for steady wealth creation.',
    ],
  ],
  [
    /business|marketing|affiliate|network|presentation|100 great|sales|बेच/i,
    'practical business models, persuasive communication, client trust, and scalable marketing strategies',
    [
      'Learn actionable frameworks for presenting ideas with clarity and confidence.',
      'Understand customer psychology and ethical relationship-led growth.',
      'Develop repeatable habits that turn small initiatives into sustainable ventures.',
    ],
  ],
  [
    /rich|wealth|money|ameer|paisa|धन|अमीर|करोड़/i,
    'wealth psychology, financial independence habits, asset building, and overcoming scarcity thinking',
    [
      'Shift from consumer habits to long-term asset-building thinking.',
      'Identify practical daily routines shared by financially independent thinkers.',
      'Apply clear money-management principles in everyday decision making.',
    ],
  ],
  [
    /meditation|spirit|chetna|samadhi|समाधि|ध्यान|aatma|ramayana|gita|ved/i,
    'mindfulness, inner awareness, philosophical reflection, and spiritual clarity for peaceful daily living',
    [
      'Cultivate stillness, self-observation, and balanced perspective amid daily stress.',
      'Explore timeless Indian and contemplative philosophical insights.',
      'Integrate mindful reflection into modern routines.',
    ],
  ],
  [
    /brain|mind|mental|health|alasi|aalsi|आलसी|माइंड|सोच|aatmvishwas|confidence|zindagi|safalta|success|habits|rules/i,
    'mental clarity, habit transformation, self-confidence, personal responsibility, and sustained motivation',
    [
      'Replace procrastination and self-doubt with structured daily action.',
      'Strengthen focus, emotional resilience, and positive mental conditioning.',
      'Apply practical mindset shifts for measurable personal growth.',
    ],
  ],
  [
    /biography|einstein|carnegie|ashoka|ambani|अंबानी|गांधी|kalam|arise/i,
    'real-life struggles, pivotal turning points, leadership traits, and enduring lessons from remarkable lives',
    [
      'Discover how resilience and curiosity shape extraordinary achievements.',
      'Learn practical leadership and decision-making lessons from real history.',
      'Gain perspective on overcoming adversity with long-term vision.',
    ],
  ],
  [
    /kahani|story|animal farm|anandmath|novel|mafia|माफिया/i,
    'engaging storytelling, vivid characters, social reflection, and memorable literary themes',
    [
      'Experience compelling narrative pacing crafted for immersive reading.',
      'Reflect on human nature, society, and timeless moral questions.',
      'Enjoy rich literary expression in an accessible edition.',
    ],
  ],
];

export function getBookSeoProfile(book: Book): BookSeoProfile {
  const cleanCoreTitle = book.title
    .replace(/\s*\(Hindi Edition\)/gi, '')
    .replace(/\s*\(Hindi\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  let detectedAuthor: string | null = null;
  for (const [pattern, author] of KNOWN_AUTHOR_RULES) {
    if (pattern.test(book.title) || pattern.test(book.fileName)) {
      detectedAuthor = author;
      break;
    }
  }

  let topicFocus =
    'practical insights, clear concepts, and thoughtful guidance tailored for curious readers';
  let takeaways = [
    `Explore the core ideas and structured insights presented in "${cleanCoreTitle}".`,
    `Read comfortably in ${book.language} with Focus Zoom and Day/Sepia/Night themes.`,
    'Listen hands-free with built-in Talk-to-Speech narration and continuous ambient music.',
  ];

  for (const [pattern, focus, points] of TOPIC_INSIGHTS) {
    if (pattern.test(book.title) || pattern.test(book.category)) {
      topicFocus = focus;
      takeaways = points;
      break;
    }
  }

  const authorClause = detectedAuthor ? ` (${detectedAuthor})` : '';
  const shortAnswer = `"${book.title}"${authorClause} is a ${book.language} book in the ${book.category} collection on BHIKMANGA focusing on ${topicFocus}. You can read the complete volume online by turning pages right-to-left with Focus Zoom and Talk-to-Speech support.`;

  const summary = `${shortAnswer} Organized inside a distraction-free, mobile-responsive 3D reading room, this edition lets learners and book lovers explore every chapter smoothly without downloading files or leaving the browser.`;

  const keywords = Array.from(
    new Set([
      book.title,
      cleanCoreTitle,
      `${cleanCoreTitle} book`,
      `${cleanCoreTitle} Hindi book`,
      `${cleanCoreTitle} summary`,
      `read ${cleanCoreTitle} online`,
      `${book.category} books in Hindi`,
      'BHIKMANGA digital library',
      'read Hindi books online',
      ...(detectedAuthor ? [detectedAuthor, `${detectedAuthor} ${cleanCoreTitle}`] : []),
    ])
  );

  const faqs: FaqItem[] = [
    {
      question: `What is "${cleanCoreTitle}" about?`,
      answer: shortAnswer,
    },
    {
      question: `What will you learn from "${cleanCoreTitle}"?`,
      answer: takeaways.join(' '),
    },
    {
      question: `In which language is "${book.title}" available on BHIKMANGA?`,
      answer: `"${book.title}" is available in ${book.language} under the ${book.category} shelf on BHIKMANGA.`,
    },
    {
      question: `How can I read "${cleanCoreTitle}" online on BHIKMANGA?`,
      answer: `Open the dedicated page for "${book.title}" on BHIKMANGA to read immediately in-browser. Swipe right-to-left or scroll to turn pages, switch between Day, Sepia, and Night themes, zoom up to 240% in Focus Mode, or use Talk-to-Speech to listen.`,
    },
  ];

  return {
    cleanCoreTitle,
    detectedAuthor,
    shortAnswer,
    summary,
    takeaways,
    keywords,
    faqs,
  };
}

export const SITE_WIDE_FAQS: FaqItem[] = [
  {
    question: 'What is BHIKMANGA?',
    answer:
      'BHIKMANGA is a curated digital book library and manga reading platform built with Next.js and Three.js featuring Hindi and English books across self-development, stock market investing, biographies, spirituality, business, and classic literature alongside right-to-left anime manga.',
  },
  {
    question: 'How does reading a book work on BHIKMANGA?',
    answer:
      'Every book has its own dedicated reader with right-to-left page turning with crisp paper audio, Focus Zoom Mode (75%–240%), Day/Sepia/Night paper themes, ambient reading music, and built-in Talk-to-Speech.',
  },
  {
    question: 'Can I read Hindi and English books on mobile phones and tablets?',
    answer:
      'Yes. BHIKMANGA is responsive across Android, iOS, tablets, and desktop computers with finger-swipe right-to-left page turning and adaptive layout.',
  },
  {
    question: 'How can I request a book that is not in the BHIKMANGA library?',
    answer:
      'Use the Request Book button in the BHIKMANGA navigation bar to submit any book title, author, and preferred language for upcoming library updates.',
  },
];

export function buildHomeJsonLd(
  books: Book[],
  categories: { name: string; count: number }[]
) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: SITE_URL,
        description:
          '3D interactive serverless digital library featuring 352 Hindi and English books with per-book summaries, right-to-left page turning, Focus Zoom, and Talk-to-Speech.',
        inLanguage: ['hi', 'en'],
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/logo.jpg`,
        },
      },
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/#library`,
        name: 'BHIKMANGA — Editorial Digital Library & Manga Sanctuary',
        url: SITE_URL,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: categories.map((c) => ({
          '@type': 'Thing',
          name: c.name,
          url: `${SITE_URL}/category/${getCategorySlug(c.name)}`,
        })),
      },
      {
        '@type': 'ItemList',
        name: 'Featured Books on BHIKMANGA',
        numberOfItems: Math.min(20, books.length),
        itemListElement: books.slice(0, 20).map((b, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${SITE_URL}/books/${b.slug}`,
          name: b.title,
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: SITE_WIDE_FAQS.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
      },
    ],
  };
}

export function buildCategoryJsonLd(
  catInfo: CategorySeoInfo,
  books: Book[]
) {
  const catUrl = `${SITE_URL}/category/${catInfo.slug}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${catUrl}#collection`,
        name: `${catInfo.name} Books — BHIKMANGA`,
        headline: catInfo.headline,
        description: catInfo.summary,
        url: catUrl,
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: SITE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: catInfo.name,
            item: catUrl,
          },
        ],
      },
      {
        '@type': 'ItemList',
        name: `${catInfo.name} Books`,
        numberOfItems: books.length,
        itemListElement: books.slice(0, 50).map((b, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${SITE_URL}/books/${b.slug}`,
          name: b.title,
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: catInfo.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
      },
    ],
  };
}

export function buildBookJsonLd(book: Book) {
  const seo = getBookSeoProfile(book);
  const bookUrl = `${SITE_URL}/books/${book.slug}`;
  const catSlug = getCategorySlug(book.category);
  const catUrl = `${SITE_URL}/category/${catSlug}`;
  const coverUrl = `${SITE_URL}/api/cover/${encodeURIComponent(book.id)}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Book',
        '@id': `${bookUrl}#book`,
        name: book.title,
        alternateName: seo.cleanCoreTitle,
        url: bookUrl,
        image: coverUrl,
        description: seo.summary,
        genre: book.category,
        inLanguage: book.language.includes('Hindi') ? ['hi', 'en'] : 'en',
        bookFormat: 'https://schema.org/EBook',
        isAccessibleForFree: true,
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: SITE_URL,
          logo: `${SITE_URL}/logo.jpg`,
        },
        ...(seo.detectedAuthor
          ? {
              author: {
                '@type': 'Person',
                name: seo.detectedAuthor,
              },
            }
          : {}),
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': bookUrl,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: SITE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: book.category,
            item: catUrl,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: book.title,
            item: bookUrl,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: seo.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
      },
    ],
  };
}
