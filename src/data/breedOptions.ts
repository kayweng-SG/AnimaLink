import { BREED_DICTIONARY_EXTENDED } from '@/data/breedDictionaryExtended';

export type BreedOption = {
  id: string;
  label: string;
  /** 英文、拼音、俗稱，供輸入自動匹配 */
  keywords: string[];
  group?: string;
};

/**
 * 犬種字典（台灣常見 + AKC 擴充品種，Phase 2 可改接 breed_dictionary 表）。
 */
const BREED_CORE: BreedOption[] = [
  { id: 'golden_retriever', label: '黃金獵犬', keywords: ['golden', 'retriever', '金毛', 'huangjin', '黃金'], group: '大型犬' },
  { id: 'labrador', label: '拉布拉多', keywords: ['labrador', 'lab', '拉布', '黑色拉布'], group: '大型犬' },
  { id: 'poodle', label: '貴賓犬', keywords: ['poodle', 'teddy', '泰迪', '貴賓', 'red poodle'], group: '小型犬' },
  { id: 'shih_tzu', label: '西施犬', keywords: ['shih tzu', 'shih-tzu', 'xishi'], group: '小型犬' },
  { id: 'corgi', label: '柯基犬', keywords: ['corgi', 'welsh corgi', 'pembroke', 'keji', '短腿'], group: '中型犬' },
  { id: 'shiba', label: '柴犬', keywords: ['shiba', 'shiba inu', 'chaiquan'], group: '中型犬' },
  { id: 'husky', label: '哈士奇', keywords: ['husky', 'siberian husky', 'hashiqi', '雪橇'], group: '大型犬' },
  { id: 'maltese', label: '瑪爾濟斯', keywords: ['maltese', 'maerjisi', '马尔济斯'], group: '小型犬' },
  { id: 'chihuahua', label: '吉娃娃', keywords: ['chihuahua', 'jiwawa'], group: '小型犬' },
  { id: 'pomeranian', label: '博美犬', keywords: ['pomeranian', 'pom', 'bomei'], group: '小型犬' },
  { id: 'french_bulldog', label: '法國鬥牛犬', keywords: ['french bulldog', 'frenchie', '法鬥', 'fadou'], group: '小型犬' },
  { id: 'beagle', label: '米格魯', keywords: ['beagle', 'mige', '米格鲁'], group: '中型犬' },
  { id: 'dachshund', label: '臘腸犬', keywords: ['dachshund', 'sausage dog', 'lachang', '腊肠'], group: '小型犬' },
  { id: 'schnauzer', label: '雪納瑞', keywords: ['schnauzer', 'xuenarui', '雪纳瑞'], group: '中型犬' },
  { id: 'border_collie', label: '邊境牧羊犬', keywords: ['border collie', 'bianjing', '邊牧'], group: '中型犬' },
  { id: 'german_shepherd', label: '德國牧羊犬', keywords: ['german shepherd', 'gsd', 'degou', '狼狗'], group: '大型犬' },
  { id: 'samoyed', label: '薩摩耶', keywords: ['samoyed', 'samo', 'samoye'], group: '大型犬' },
  { id: 'cavalier', label: '騎士查理士王小獵犬', keywords: ['cavalier', 'cavalier king charles', 'charles spaniel'], group: '小型犬' },
  { id: 'papillon', label: '蝴蝶犬', keywords: ['papillon', 'butterfly dog', 'hudie'], group: '小型犬' },
  { id: 'pug', label: '巴哥犬', keywords: ['pug', 'bage', '巴哥'], group: '小型犬' },
  { id: 'pekingese', label: '北京犬', keywords: ['pekingese', 'peking', 'beijing dog', '京巴'], group: '小型犬' },
  { id: 'yorkshire', label: '約克夏梗', keywords: ['yorkshire', 'yorkie', 'yueke'], group: '小型犬' },
  { id: 'bichon', label: '比熊犬', keywords: ['bichon', 'bichon frise', 'bixiong'], group: '小型犬' },
  { id: 'jack_russell', label: '傑克羅素梗', keywords: ['jack russell', 'jrt', 'jack'], group: '小型犬' },
  { id: 'american_staffordshire', label: '美國斯塔福郡梗', keywords: ['staffordshire', 'amstaff', '斯塔福'], group: '中型犬' },
  { id: 'doberman', label: '杜賓犬', keywords: ['doberman', 'dobie', 'dubin'], group: '大型犬' },
  { id: 'rottweiler', label: '羅威那', keywords: ['rottweiler', 'rottie', 'luoweina'], group: '大型犬' },
  { id: 'akita', label: '秋田犬', keywords: ['akita', 'qiutian'], group: '大型犬' },
  { id: 'alaskan_malamute', label: '阿拉斯加雪橇犬', keywords: ['alaskan malamute', 'malamute', 'alska'], group: '大型犬' },
  { id: 'bernese', label: '伯恩山犬', keywords: ['bernese', 'bernese mountain dog', 'boen'], group: '大型犬' },
  { id: 'great_dane', label: '大丹犬', keywords: ['great dane', 'dadan'], group: '大型犬' },
  { id: 'saint_bernard', label: '聖伯納犬', keywords: ['saint bernard', 'st bernard', 'shengbena'], group: '大型犬' },
  { id: 'newfoundland', label: '紐芬蘭犬', keywords: ['newfoundland', 'newfie', 'niufenlan'], group: '大型犬' },
  { id: 'boxer', label: '拳師犬', keywords: ['boxer', 'quanshi'], group: '大型犬' },
  { id: 'bull_terrier', label: '牛頭梗', keywords: ['bull terrier', 'niutou'], group: '中型犬' },
  { id: 'english_bulldog', label: '英國鬥牛犬', keywords: ['english bulldog', 'bulldog', 'yingdou'], group: '中型犬' },
  { id: 'west_highland', label: '西部高地白梗', keywords: ['west highland', 'westie', 'xibai'], group: '小型犬' },
  { id: 'scottish_terrier', label: '蘇格蘭梗', keywords: ['scottish terrier', 'scottie', 'sugelan'], group: '小型犬' },
  { id: 'cocker_spaniel', label: '可卡犬', keywords: ['cocker spaniel', 'cocker', 'keka'], group: '中型犬' },
  { id: 'english_springer', label: '英國激飛獵犬', keywords: ['english springer', 'springer spaniel'], group: '中型犬' },
  { id: 'weimaraner', label: '威瑪獵犬', keywords: ['weimaraner', 'weim'], group: '大型犬' },
  { id: 'vizsla', label: '維茲拉犬', keywords: ['vizsla', 'weizi'], group: '大型犬' },
  { id: 'dalmatian', label: '大麥町', keywords: ['dalmatian', 'damaiding', '斑點狗'], group: '大型犬' },
  { id: 'greyhound', label: '靈緹犬', keywords: ['greyhound', '灵缇', 'lingti', '格雷伊'], group: '大型犬' },
  { id: 'whippet', label: '惠比特犬', keywords: ['whippet', 'huibite'], group: '中型犬' },
  { id: 'basset_hound', label: '巴吉度獵犬', keywords: ['basset hound', 'basset', 'baji'], group: '中型犬' },
  { id: 'bloodhound', label: '血獵犬', keywords: ['bloodhound', 'xuelie'], group: '大型犬' },
  { id: 'australian_shepherd', label: '澳洲牧羊犬', keywords: ['australian shepherd', 'aussie', 'aozhou'], group: '中型犬' },
  { id: 'australian_cattle', label: '澳洲牛犬', keywords: ['australian cattle dog', 'heeler', 'blue heeler'], group: '中型犬' },
  { id: 'belgian_malinois', label: '比利時瑪連諾犬', keywords: ['malinois', 'mali', '馬犬'], group: '大型犬' },
  { id: 'collie', label: '蘇格蘭牧羊犬', keywords: ['collie', 'rough collie', '蘇牧'], group: '大型犬' },
  { id: 'shetland_sheepdog', label: '喜樂蒂牧羊犬', keywords: ['shetland sheepdog', 'sheltie', 'xiledi'], group: '小型犬' },
  { id: 'chow_chow', label: '鬆獅犬', keywords: ['chow chow', 'chow', 'songshi'], group: '中型犬' },
  { id: 'shar_pei', label: '沙皮狗', keywords: ['shar pei', 'sharpei', 'shapi'], group: '中型犬' },
  { id: 'tibetan_mastiff', label: '藏獒', keywords: ['tibetan mastiff', 'tibetan', 'zangao'], group: '大型犬' },
  { id: 'taiwan_native', label: '台灣土狗', keywords: ['taiwan dog', 'tugou', '土狗', '米克斯土狗'], group: '中型犬' },
  { id: 'jindo', label: '韓國珍島犬', keywords: ['jindo', 'korean jindo', 'zhendao'], group: '中型犬' },
  { id: 'miniature_pinscher', label: '迷你杜賓', keywords: ['miniature pinscher', 'min pin', 'mini doberman'], group: '小型犬' },
  { id: 'italian_greyhound', label: '義大利靈缇', keywords: ['italian greyhound', 'mini greyhound'], group: '小型犬' },
  { id: 'miniature_schnauzer', label: '迷你雪納瑞', keywords: ['miniature schnauzer', 'mini schnauzer'], group: '小型犬' },
  { id: 'toy_poodle', label: '玩具貴賓犬', keywords: ['toy poodle', 'mini poodle', '小型貴賓'], group: '小型犬' },
  { id: 'standard_poodle', label: '標準貴賓犬', keywords: ['standard poodle', 'large poodle'], group: '大型犬' },
  { id: 'american_eskimo', label: '美國愛斯基摩犬', keywords: ['american eskimo', 'eskie'], group: '小型犬' },
  { id: 'boston_terrier', label: '波士頓梗', keywords: ['boston terrier', 'boston'], group: '小型犬' },
  { id: 'brittany', label: '布列塔尼獵犬', keywords: ['brittany', 'brittany spaniel'], group: '中型犬' },
  { id: 'pointer', label: '指示獵犬', keywords: ['english pointer', 'pointer'], group: '大型犬' },
  { id: 'rhodesian', label: '羅德西亞背脊犬', keywords: ['rhodesian ridgeback', 'ridgeback'], group: '大型犬' },
];

const BREED_SPECIAL: BreedOption[] = [
  { id: 'shiba_mix', label: '柴犬混種', keywords: ['shiba mix', 'chai mix'], group: '混種' },
  { id: 'mixed', label: '米克斯', keywords: ['mixed', 'mix', 'mongrel', '混種', '混和', '米克斯'], group: '混種' },
  { id: 'other', label: '其他', keywords: ['other', 'qita', '自訂', '未知'], group: '其他' },
];

export const BREED_DICTIONARY: BreedOption[] = [
  ...BREED_CORE,
  ...BREED_DICTIONARY_EXTENDED,
  ...BREED_SPECIAL,
];

/** 向後相容 */
export const BREED_OPTIONS = BREED_DICTIONARY;

export type BreedOptionId = string;

function normalizeSearchText(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, '');
}

export function getBreedById(breedId: string): BreedOption | undefined {
  return BREED_DICTIONARY.find((b) => b.id === breedId);
}

export function getBreedLabelById(breedId: string): string {
  return getBreedById(breedId)?.label ?? '';
}

export function getBreedIdByLabel(label: string | null | undefined): BreedOptionId | '' {
  if (!label) return '';
  const normalized = label.trim();
  const exact = BREED_DICTIONARY.find((b) => b.label === normalized);
  if (exact) return exact.id;
  return 'other';
}

export function scoreBreedMatch(breed: BreedOption, query: string): number {
  const q = normalizeSearchText(query);
  if (!q) return 0;

  const labelNorm = normalizeSearchText(breed.label);
  if (labelNorm === q) return 100;
  if (labelNorm.startsWith(q)) return 90;
  if (labelNorm.includes(q)) return 80;

  for (const keyword of breed.keywords) {
    const kw = normalizeSearchText(keyword);
    if (kw === q) return 75;
    if (kw.startsWith(q)) return 70;
    if (kw.includes(q)) return 60;
  }

  if (breed.id.includes(q)) return 50;
  return 0;
}

/**
 * 依輸入字串搜尋品種（中文、英文、拼音關鍵字）。
 */
export function searchBreeds(query: string, limit = 12): BreedOption[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return BREED_DICTIONARY.filter((b) => b.id !== 'other').slice(0, limit);
  }

  return BREED_DICTIONARY.map((breed) => ({
    breed,
    score: scoreBreedMatch(breed, trimmed),
  }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.breed.label.localeCompare(b.breed.label, 'zh-Hant'))
    .slice(0, limit)
    .map((item) => item.breed);
}

/**
 * 將使用者輸入解析為品種 id + 顯示名稱。
 * 無精確匹配時保留自訂名稱（id=other）。
 */
export function resolveBreedFromInput(input: string): {
  breedId: BreedOptionId;
  breedLabel: string;
} {
  const trimmed = input.trim();
  if (!trimmed) return { breedId: '', breedLabel: '' };

  const exact = BREED_DICTIONARY.find((b) => b.label === trimmed);
  if (exact) return { breedId: exact.id, breedLabel: exact.label };

  const matches = searchBreeds(trimmed, 1);
  if (matches.length > 0 && scoreBreedMatch(matches[0], trimmed) >= 90) {
    return { breedId: matches[0].id, breedLabel: matches[0].label };
  }

  if (trimmed === '其他') return { breedId: 'other', breedLabel: '其他' };

  return { breedId: 'other', breedLabel: trimmed.slice(0, 50) };
}

export function resolveBreedNameForSave(breedId: string, breedLabel: string): string {
  const trimmed = breedLabel.trim();
  if (trimmed) return trimmed.slice(0, 50);
  return getBreedLabelById(breedId).slice(0, 50);
}
