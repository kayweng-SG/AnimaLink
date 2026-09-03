/**
 * Red-Light 症狀樣式（逐條移植自 scripts/03_red_light_intercept.py）。
 *
 * ⚠️ Python `re` 與 JS `RegExp` 的已知差異：
 * Python 的 `\b` 以 Unicode `\w` 判定，JS 的 `\b` 只認 ASCII。因此
 * `\bcollapse\b` 對「站不起来collapse」（中英直接相鄰、無空白）在 Python
 * 不匹配、在 JS 會匹配。此處保留 JS 原生 `\b`：差異只會讓判定更容易觸發
 * RED，對送醫決策而言是較安全的失誤方向（誤送 > 漏送）。
 *
 * 樣式一律不帶 `g` 旗標——帶 `g` 的 RegExp 在 JS 有 lastIndex 狀態，
 * 重複 .test() 會跳著匹配。需要逐一走訪時用 matchAllOf()。
 */

/** 以 g 旗標複製後走訪，避免污染共用樣式的 lastIndex。 */
export function matchAllOf(re: RegExp, text: string): RegExpMatchArray[] {
  const flags = re.flags.includes('g') ? re.flags : `${re.flags}g`;
  return Array.from(text.matchAll(new RegExp(re.source, flags)));
}

/** 對應 Python 的 pattern.fullmatch()。 */
export function isFullMatch(re: RegExp, text: string): boolean {
  const flags = re.flags.replace('g', '');
  return new RegExp(`^(?:${re.source})$`, flags).test(text);
}

export type CodedPattern = { pattern: RegExp; code: string };
export type LabeledPattern = { pattern: RegExp; code: string; label: string };

/** 立即升級的危急症狀（無需 LLM）。 */
export const CRITICAL_SYMPTOM_PATTERNS: readonly CodedPattern[] = [
  {
    pattern: /\b(unconscious|unresponsive|not breathing|stopped breathing)\b/i,
    code: 'critical_consciousness',
  },
  { pattern: /(昏迷|无反应|没呼吸|停止呼吸)/i, code: 'critical_consciousness' },
  { pattern: /\b(seizure|convuls)\w*\b/i, code: 'seizure' },
  { pattern: /(抽搐|癫痫|癲癇)/i, code: 'seizure' },
  {
    pattern: /\b(severe bleeding|uncontrolled bleeding|hemorrhag\w*)\b/i,
    code: 'severe_bleeding',
  },
  { pattern: /(大出血|止不住血)/i, code: 'severe_bleeding' },
  {
    pattern:
      /\b(chok\w*|can't breathe|cannot breathe|difficulty breathing|trouble breathing|respiratory distress)\b/i,
    code: 'respiratory_distress',
  },
  { pattern: /(呼吸困难|呼吸困難|喘不过气)/i, code: 'respiratory_distress' },
  {
    pattern: /\b(pois\w*|tox\w*|ingested poison|ate poison)\b/i,
    code: 'poisoning',
  },
  { pattern: /(中毒|吃了毒药|误食毒物)/i, code: 'poisoning' },
  { pattern: /\b(snake\s*bite|snakebite)\b/i, code: 'snakebite' },
  { pattern: /(蛇咬)/i, code: 'snakebite' },
] as const;

/** 虛脫本身即屬危急，但落在中暑語境時改由熱傷害分級處理。 */
export const COLLAPSE_PATTERN = /\b(collapse|collapsed)\b|(虚脱|倒下|站不起来|瘫倒)/i;

export const HEAT_CONTEXT_PATTERN =
  /\b(heat\s*stroke|overheating|hypertherm\w*)\b|(中暑|过热|過熱|中暑怎么办|中暑怎麼辦)/i;

export const MILD_HEAT_SIGN_PATTERN =
  /\b(panting|drooling|hot skin|seek shade)\b|(喘气|流口水|热喘息|避暑)/i;

export const WARNING_SYMPTOM_PATTERNS: readonly CodedPattern[] = [
  {
    pattern: /\b(vomit\w*|letharg\w*|weakness|pale gums)\b/i,
    code: 'general_warning',
  },
  { pattern: /(呕吐|嗜睡|乏力|苍白|蒼白)/i, code: 'general_warning' },
  {
    pattern: /\b(shock|hypotherm\w*|cold to touch)\b/i,
    code: 'circulatory_warning',
  },
] as const;

export const INGESTION_CUE_PATTERN =
  /\b(ate|eaten|eat(?:ing)?|ingest\w*|chew\w*|swallow\w*|gnaw\w*)\b|(吃了|误食|吞了|啃了|咬了|嚼了)/i;

/** 抓「吃了X」整段片語做 UI chip，避免只顯示裸動詞「吃了」。 */
export const INGESTION_OBJECT_PATTERN =
  /(?:吃了|误食|吞了|啃了|咬了|嚼了)\s*([\u4e00-\u9fffA-Za-z0-9][\u4e00-\u9fffA-Za-z0-9\-_]{0,19})|\b(?:ate|eaten|ingest(?:ed|ing)?|chewed|swallowed)\s+(?:some\s+|the\s+|a\s+|an\s+)?([A-Za-z][A-Za-z\-]{1,30})/i;

/** 常見家庭毒物——依嚴重徵象分級，暴露本身不一定是 RED。 */
export const TOXIC_FOOD_PATTERNS: readonly LabeledPattern[] = [
  {
    pattern:
      /(吃了|误食|吞了|啃了).{0,8}(巧克力|可可)|(巧克力|可可).{0,8}(吃|误食|吞)|\b(ate|eaten|ingest\w*|chew\w*).{0,24}\b(chocolate|cocoa|theobromine)\b|\b(chocolate|cocoa|theobromine)\b.{0,24}\b(ate|eaten|ingest\w*|chew\w*|poison)/i,
    code: 'toxic_food_exposure',
    label: '吃了巧克力',
  },
  {
    pattern:
      /(吃了|误食|吞了|啃了).{0,8}(葡萄干|葡萄)|(葡萄干|葡萄).{0,8}(吃|误食|吞)|\b(ate|eaten|ingest\w*|chew\w*).{0,24}\b(grape|raisin)s?\b|\b(grape|raisin)s?\b.{0,24}\b(ate|eaten|ingest\w*|chew\w*|poison)/i,
    code: 'toxic_food_exposure',
    label: '吃了葡萄/葡萄干',
  },
  {
    pattern:
      /(吃了|误食|吞了|啃了).{0,8}(洋葱|蒜|大蒜)|\b(ate|eaten|ingest\w*|chew\w*).{0,24}\b(onion|garlic)\b/i,
    code: 'toxic_food_exposure',
    label: '吃了洋葱/蒜',
  },
  {
    pattern:
      /(吃了|误食|吞了|啃了).{0,8}(木糖醇|无糖口香糖)|\b(ate|eaten|ingest\w*|chew\w*).{0,24}\b(xylitol)\b|\bxylitol\b/i,
    code: 'toxic_food_exposure',
    label: '误食木糖醇',
  },
] as const;

/** 有毒食物暴露 + 這些徵象 → 升級 RED。 */
export const TOXIC_FOOD_SEVERE_SIGN_PATTERN =
  /(呕吐|吐了|抽搐|癫痫|癲癇|虚脱|倒下|站不起来|昏迷|无反应|呼吸困难|喘不过气|精神差|精神变差|精神萎靡|大出血|\bvomit\w*|\bseizure\b|\bcollapse\b|\bunconscious\b|\bletharg\w*|difficulty breathing|respiratory distress)/i;

/**
 * 飼主自述的神志與活力——重要的臨床判斷訊號，但單獨出現不算紅旗。
 * 順序有意義：較長、較具體的片語必須排在前面。
 */
export const MENTAL_STATUS_PATTERNS: readonly { pattern: RegExp; label: string }[] = [
  // 「仍清醒能走」是中暑 YELLOW vs RED 的關鍵判別。
  {
    pattern:
      /(仍|还|還)?\s*(清醒|清楚)\s*[、，,]?\s*(能走|可走|能站|可站|能行走)|神志\s*(清醒|清楚)\s*[、，,]?\s*(能走|可走|能站|可站)/,
    label: '仍清醒能走',
  },
  // 僅神志清醒（上面的複合片語已命中時不重複觸發）。
  {
    pattern:
      /(仍|还|還)\s*(清醒|清楚)(?!\s*(能走|可走|能站|可站))|神志\s*(清醒|清楚)(?!\s*(能走|可走|能站|可站))|意识\s*清醒/,
    label: '仍清醒',
  },
  {
    pattern: /精神\s*(还行|還行|尚可|还可以|還可以|不错|不錯|很好|正常|OK|ok)/,
    label: '精神还行',
  },
  { pattern: /精神\s*(萎靡|很差|不好|差|不佳)/, label: '精神差' },
  { pattern: /精神\s*(变差|變差|变差了|變差了)/, label: '精神变差' },
  {
    pattern:
      /\b(alert|responsive|still\s+ok|doing\s+ok|acting\s+normal|normal\s+energy|still\s+alert|can\s+still\s+walk|able\s+to\s+walk|ambulatory)\b/i,
    label: '精神还行',
  },
  {
    pattern:
      /\b(lethargic|lethargy|depressed|listless|weak\s+and\s+quiet|not\s+himself|not\s+herself)\b/i,
    label: '精神差',
  },
] as const;

/**
 * 自由文字萃取用的樣式集合。
 * 注意：不含「吃了」這類裸動詞線索，改由 INGESTION_OBJECT_PATTERN 處理。
 */
export const EXTRACTION_PATTERNS: readonly RegExp[] = [
  ...CRITICAL_SYMPTOM_PATTERNS.map((p) => p.pattern),
  COLLAPSE_PATTERN,
  HEAT_CONTEXT_PATTERN,
  MILD_HEAT_SIGN_PATTERN,
  ...WARNING_SYMPTOM_PATTERNS.map((p) => p.pattern),
  ...TOXIC_FOOD_PATTERNS.map((p) => p.pattern),
] as const;
