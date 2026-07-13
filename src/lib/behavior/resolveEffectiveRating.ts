import type { DailyBehaviorRecordRow } from '@/types/database';

const WALK_MINUTES_TO_RATING: Array<{ min: number; rating: number }> = [
  { min: 60, rating: 5 },
  { min: 45, rating: 4 },
  { min: 30, rating: 3 },
  { min: 15, rating: 2 },
  { min: 0, rating: 1 },
];

export function walkMinutesToRating(minutes: number): number {
  for (const rule of WALK_MINUTES_TO_RATING) {
    if (minutes >= rule.min) return rule.rating;
  }
  return 1;
}

/** 從單筆觀測取出 1–5 評分（與 Dashboard 即時分數邏輯一致） */
export function resolveEffectiveRating(
  row: Pick<
    DailyBehaviorRecordRow,
    'sub_category' | 'value_rating' | 'value_numeric'
  >,
): number | null {
  if (row.value_rating != null && Number.isFinite(row.value_rating)) {
    return row.value_rating;
  }

  const sub = row.sub_category.toUpperCase();
  if (
    sub === 'WALK' &&
    row.value_numeric != null &&
    Number.isFinite(row.value_numeric)
  ) {
    return walkMinutesToRating(row.value_numeric);
  }

  return null;
}

export function averageEffectiveRatings(
  records: DailyBehaviorRecordRow[],
): number | null {
  const values = records
    .map(resolveEffectiveRating)
    .filter((v): v is number => v != null);

  if (values.length === 0) return null;

  const sum = values.reduce((acc, v) => acc + v, 0);
  return Math.min(10, Math.max(1, Math.round(sum / values.length)));
}

export const PHYSIO_METRIC_KEYS = new Set(['wake', 'walk', 'play']);
export const EMOTION_METRIC_KEYS = new Set(['mood']);

export function isPhysioMetricKey(metricKey: string): boolean {
  return PHYSIO_METRIC_KEYS.has(metricKey.toLowerCase());
}

export function isEmotionMetricKey(metricKey: string): boolean {
  return EMOTION_METRIC_KEYS.has(metricKey.toLowerCase());
}
