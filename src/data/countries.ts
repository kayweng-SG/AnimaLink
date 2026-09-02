/** ISO 3166-1 alpha-2 國家代碼與繁中顯示名稱 */
export const COUNTRY_OPTIONS = [
  { code: 'TW', label: '台灣' },
  { code: 'CN', label: '中國' },
  { code: 'HK', label: '香港' },
  { code: 'MO', label: '澳門' },
  { code: 'JP', label: '日本' },
  { code: 'KR', label: '南韓' },
  { code: 'SG', label: '新加坡' },
  { code: 'MY', label: '馬來西亞' },
  { code: 'TH', label: '泰國' },
  { code: 'VN', label: '越南' },
  { code: 'PH', label: '菲律賓' },
  { code: 'ID', label: '印尼' },
  { code: 'IN', label: '印度' },
  { code: 'AU', label: '澳洲' },
  { code: 'NZ', label: '紐西蘭' },
  { code: 'US', label: '美國' },
  { code: 'CA', label: '加拿大' },
  { code: 'MX', label: '墨西哥' },
  { code: 'GB', label: '英國' },
  { code: 'FR', label: '法國' },
  { code: 'DE', label: '德國' },
  { code: 'IT', label: '義大利' },
  { code: 'ES', label: '西班牙' },
  { code: 'NL', label: '荷蘭' },
  { code: 'BE', label: '比利時' },
  { code: 'CH', label: '瑞士' },
  { code: 'SE', label: '瑞典' },
  { code: 'NO', label: '挪威' },
  { code: 'DK', label: '丹麥' },
  { code: 'FI', label: '芬蘭' },
  { code: 'PL', label: '波蘭' },
  { code: 'AT', label: '奧地利' },
  { code: 'PT', label: '葡萄牙' },
  { code: 'IE', label: '愛爾蘭' },
  { code: 'RU', label: '俄羅斯' },
  { code: 'TR', label: '土耳其' },
  { code: 'AE', label: '阿拉伯聯合大公國' },
  { code: 'SA', label: '沙烏地阿拉伯' },
  { code: 'IL', label: '以色列' },
  { code: 'ZA', label: '南非' },
  { code: 'EG', label: '埃及' },
  { code: 'BR', label: '巴西' },
  { code: 'AR', label: '阿根廷' },
  { code: 'CL', label: '智利' },
  { code: 'CO', label: '哥倫比亞' },
  { code: 'PE', label: '秘魯' },
] as const;

export type CountryCode = (typeof COUNTRY_OPTIONS)[number]['code'];

const COUNTRY_BY_CODE = new Map(
  COUNTRY_OPTIONS.map((item) => [item.code, item.label]),
);

/** 舊版台灣縣市資料遷移對照（僅顯示用） */
const LEGACY_TW_CITY_LABELS = new Set([
  '台北市',
  '新北市',
  '桃園市',
  '台中市',
  '台南市',
  '高雄市',
  '基隆市',
  '新竹市',
  '嘉義市',
  '新竹縣',
  '苗栗縣',
  '彰化縣',
  '南投縣',
  '雲林縣',
  '嘉義縣',
  '屏東縣',
  '宜蘭縣',
  '花蓮縣',
  '台東縣',
  '澎湖縣',
  '金門縣',
  '連江縣',
]);

export function getCountryLabel(code: string): string | null {
  if (!code) return null;
  return COUNTRY_BY_CODE.get(code as CountryCode) ?? code;
}

export function isValidCountryCode(code: string): boolean {
  if (!code) return true;
  return COUNTRY_BY_CODE.has(code as CountryCode);
}

export type CountryOption = (typeof COUNTRY_OPTIONS)[number];

/**
 * 依輸入字串搜尋國家（繁中名稱或部分代碼）。
 */
export function searchCountries(query: string, limit = 12): CountryOption[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [...COUNTRY_OPTIONS].slice(0, limit);

  const scored = COUNTRY_OPTIONS.map((item) => {
    const label = item.label.toLowerCase();
    const code = item.code.toLowerCase();
    let score = 0;
    if (label === trimmed || code === trimmed) score = 100;
    else if (label.startsWith(trimmed) || code.startsWith(trimmed)) score = 80;
    else if (label.includes(trimmed) || code.includes(trimmed)) score = 50;
    return { item, score };
  })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.item.label.localeCompare(b.item.label, 'zh-Hant'));

  return scored.slice(0, limit).map((row) => row.item);
}

export function resolveCountryFromInput(query: string): CountryOption | null {
  const trimmed = query.trim();
  if (!trimmed) return null;
  const exactCode = COUNTRY_OPTIONS.find(
    (item) => item.code.toLowerCase() === trimmed.toLowerCase(),
  );
  if (exactCode) return exactCode;
  const exactLabel = COUNTRY_OPTIONS.find((item) => item.label === trimmed);
  if (exactLabel) return exactLabel;
  const matches = searchCountries(trimmed, 1);
  return matches[0] ?? null;
}

/** 將 DB 舊欄位（縣市代碼或國家代碼）正規化為 ISO 國家代碼 */
export function normalizeStoredCountry(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (isValidCountryCode(trimmed)) return trimmed;
  if (LEGACY_TW_CITY_LABELS.has(trimmed)) return 'TW';
  return trimmed;
}

export function formatCountryRegionLabel(
  countryCode: string,
  region: string,
): string {
  const country = getCountryLabel(countryCode);
  const regionTrimmed = region.trim();
  if (country && regionTrimmed) return `${country} · ${regionTrimmed}`;
  if (country) return country;
  if (regionTrimmed) return regionTrimmed;
  return '尚未填寫';
}
