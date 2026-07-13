import type { DailyBehaviorRecordRow } from '@/types/database';
import {
  averageEffectiveRatings,
  resolveEffectiveRating,
} from '@/lib/behavior/resolveEffectiveRating';

const PHYSIO_SUB_CATEGORIES = new Set(['WAKE', 'WALK', 'PLAY']);
const EMOTION_SUB_CATEGORIES = new Set(['MOOD']);

function filterAndAverage(
  records: DailyBehaviorRecordRow[],
  subCategories: Set<string>,
): number | null {
  const filtered = records.filter((r) =>
    subCategories.has(r.sub_category.toUpperCase()),
  );
  return averageEffectiveRatings(filtered);
}

/**
 * 由今日打卡紀錄計算生理／情緒即時指標（傳統平均，禁止 LLM）。
 */
export function computeTodayInstantScores(records: DailyBehaviorRecordRow[]): {
  physioScore: number | null;
  emotionScore: number | null;
} {
  return {
    physioScore: filterAndAverage(records, PHYSIO_SUB_CATEGORIES),
    emotionScore: filterAndAverage(records, EMOTION_SUB_CATEGORIES),
  };
}

export { resolveEffectiveRating };
