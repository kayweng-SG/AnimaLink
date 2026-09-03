/**
 * Red-Light 分流型別（移植自 Anima-RAG-Lab scripts/03_red_light_intercept.py）。
 *
 * 送醫判斷不進 LLM：純規則與閾值，錯判的代價是該送醫沒送醫。
 * 欄位在應用層採 camelCase，對外 HTTP 契約的 snake_case 在邊界轉換。
 */

export type TriageStatus = 'RED' | 'YELLOW' | 'GREEN';

/** 飼主回報或實測的體徵。 */
export type PatientVitals = {
  species: string;
  /** 犬體型：small | large，用於選心率參考區間 */
  size?: string | null;
  heartRateBpm?: number | null;
  crtSeconds?: number | null;
  rectalTempF?: number | null;
  rectalTempC?: number | null;
  mapMmhg?: number | null;
  symptoms?: string[];
  chiefComplaint?: string;
};

export type TriageAlertReference = Record<string, unknown>;

export type TriageAlert = {
  severity: TriageStatus;
  /** 穩定識別碼，API 與測試都依賴，改名等於破壞契約 */
  code: string;
  message: string;
  metricId?: string | null;
  observed?: unknown;
  reference?: TriageAlertReference | null;
};

export type RedLightResult = {
  status: TriageStatus;
  intercept: boolean;
  alerts: TriageAlert[];
  matchedRedFlags: string[];
  elapsedMs: number;
  recommendation: string;
  recommendationZh: string;
  recommendationEn: string;
  llmRequired: boolean;
  evaluatedAt: string;
};

/** 逾時預算：超過即代表規則引擎退化，應告警。 */
export const MAX_ELAPSED_MS = 500;

export function normalizeSpecies(species: string): string {
  const value = (species ?? '').trim().toLowerCase();
  if (['dog', 'canine', 'puppy'].includes(value)) return 'dog';
  if (['cat', 'feline', 'kitten'].includes(value)) return 'cat';
  return value;
}

export function normalizeSize(size?: string | null): string | null {
  if (!size) return null;
  const value = size.trim().toLowerCase();
  if (['small', 'sm', 'toy', 'mini'].includes(value)) return 'small';
  if (['large', 'lg', 'giant'].includes(value)) return 'large';
  return value;
}
