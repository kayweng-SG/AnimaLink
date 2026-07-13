export type WeightBand = 'SMALL' | 'MEDIUM' | 'LARGE' | 'GIANT';

/** weight_band = 'all' 代表未分體重帶的全體常模（降級用） */
export type WeightBandKey = WeightBand | 'all';

const SMALL_MAX_KG = 10;
const MEDIUM_MAX_KG = 25;
const LARGE_MAX_KG = 45;

/**
 * 由目前體重 (kg) 推算體重帶（傳統規則，可單元測試）。
 * 未填或非法值回傳 null，呼叫端應降級為全體常模。
 */
export function computeWeightBand(
  currentWeightKg: number | null | undefined,
): WeightBand | null {
  if (currentWeightKg == null) return null;
  const weight = Number(currentWeightKg);
  if (!Number.isFinite(weight) || weight <= 0) return null;

  if (weight < SMALL_MAX_KG) return 'SMALL';
  if (weight < MEDIUM_MAX_KG) return 'MEDIUM';
  if (weight <= LARGE_MAX_KG) return 'LARGE';
  return 'GIANT';
}

export const WEIGHT_BAND_LABEL_ZH: Record<WeightBand, string> = {
  SMALL: '小型犬',
  MEDIUM: '中型犬',
  LARGE: '大型犬',
  GIANT: '巨型犬',
};
