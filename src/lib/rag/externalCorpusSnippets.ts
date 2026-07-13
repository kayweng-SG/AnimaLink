/** 外部語料軌 MVP 種子（Phase 3 無 pgvector 時的規則檢索） */
export type ExternalCorpusSnippet = {
  source: string;
  locale: 'en' | 'zh-TW';
  title: string;
  excerpt: string;
  keywords: string[];
};

export const EXTERNAL_CORPUS_SNIPPETS: ExternalCorpusSnippet[] = [
  {
    source: 'AKC',
    locale: 'en',
    title: 'Puppy Socialization Window',
    excerpt:
      'Positive exposure to people, sounds, and environments before 16 weeks supports confident adult behavior.',
    keywords: ['puppy', 'social', '幼犬', '社交', '社会化'],
  },
  {
    source: 'PetMD',
    locale: 'en',
    title: 'Signs of Pain in Dogs',
    excerpt:
      'Reduced activity, reluctance to jump, and appetite changes may indicate pain requiring veterinary evaluation.',
    keywords: ['pain', 'activity', 'limp', '疼痛', '活動', '跛行', '食慾'],
  },
  {
    source: 'PetTalk',
    locale: 'zh-TW',
    title: '分離焦慮的環境管理',
    excerpt:
      '建立固定離開儀式、提供嗅聞墊與安全窩點，可逐步降低分離時的壓力反應。',
    keywords: ['分離', '焦慮', 'anxiety', 'alone', '獨處'],
  },
  {
    source: 'PetTalk',
    locale: 'zh-TW',
    title: '散步與嗅聞的重要性',
    excerpt:
      '嗅聞是犬類主要的探索行為；每日安排慢速嗅聞散步有助情緒穩定與能量釋放。',
    keywords: ['散步', 'walk', '嗅聞', 'sniff', '活動'],
  },
  {
    source: 'PetTalk',
    locale: 'zh-TW',
    title: '食慾下降何時要就醫',
    excerpt:
      '若食慾廢絕超過 24 小時，或合併嘔吐、腹瀉、精神萎靡，應盡快預約獸醫。',
    keywords: ['食慾', '嘔吐', '腹瀉', '就醫', 'appetite', 'vomit'],
  },
];

export function matchExternalCorpus(
  query: string,
  locale: 'zh-TW' | 'en' = 'zh-TW',
  limit = 2,
): ExternalCorpusSnippet[] {
  const normalized = query.toLowerCase();
  const scored = EXTERNAL_CORPUS_SNIPPETS.map((snippet) => {
    let score = 0;
    for (const kw of snippet.keywords) {
      if (normalized.includes(kw.toLowerCase())) score += 2;
    }
    if (snippet.locale === locale) score += 1;
    return { snippet, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((item) => item.snippet);
}
