import type { DailyBehaviorRecordRow } from '@/types/database';
import { averageEffectiveRatings } from '@/lib/behavior/resolveEffectiveRating';

const PHYSIO_SUB_CATEGORIES = new Set(['WAKE', 'WALK', 'PLAY']);
const EMOTION_SUB_CATEGORIES = new Set(['MOOD']);
const HEATMAP_SUB_CATEGORIES = ['WAKE', 'POOP', 'WALK', 'PLAY', 'MOOD'] as const;

export type TrendDayPoint = {
  date: string;
  label: string;
  physioScore: number | null;
  emotionScore: number | null;
  checkInCount: number;
};

export type CategoryHeatmapCell = {
  date: string;
  subCategory: string;
  hasRecord: boolean;
  rating: number | null;
};

export type BehaviorTrendSnapshot = {
  days: number;
  series: TrendDayPoint[];
  heatmap: CategoryHeatmapCell[];
  totalCheckIns: number;
  avgPhysio: number | null;
  avgEmotion: number | null;
};

function formatDayLabel(dateKey: string): string {
  const [, month, day] = dateKey.split('-');
  return `${Number(month)}/${Number(day)}`;
}

function buildDateKeys(endDate: Date, days: number): string[] {
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(endDate);
    d.setDate(d.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    keys.push(`${y}-${m}-${day}`);
  }
  return keys;
}

function filterRecordsByDate(
  records: DailyBehaviorRecordRow[],
  dateKey: string,
): DailyBehaviorRecordRow[] {
  return records.filter((r) => {
    const key =
      r.record_date ??
      (r.record_time ? r.record_time.slice(0, 10) : null);
    return key === dateKey;
  });
}

function physioForDay(records: DailyBehaviorRecordRow[]): number | null {
  const filtered = records.filter((r) =>
    PHYSIO_SUB_CATEGORIES.has(r.sub_category.toUpperCase()),
  );
  return averageEffectiveRatings(filtered);
}

function emotionForDay(records: DailyBehaviorRecordRow[]): number | null {
  const filtered = records.filter((r) =>
    EMOTION_SUB_CATEGORIES.has(r.sub_category.toUpperCase()),
  );
  return averageEffectiveRatings(filtered);
}

/**
 * 由打卡紀錄聚合近 N 日趨勢（傳統邏輯，禁止 LLM）。
 */
export function aggregateBehaviorTrends(
  records: DailyBehaviorRecordRow[],
  days = 7,
  endDate = new Date(),
): BehaviorTrendSnapshot {
  const dateKeys = buildDateKeys(endDate, days);
  const series: TrendDayPoint[] = dateKeys.map((date) => {
    const dayRecords = filterRecordsByDate(records, date);
    return {
      date,
      label: formatDayLabel(date),
      physioScore: physioForDay(dayRecords),
      emotionScore: emotionForDay(dayRecords),
      checkInCount: dayRecords.length,
    };
  });

  const heatmap: CategoryHeatmapCell[] = [];
  for (const date of dateKeys) {
    const dayRecords = filterRecordsByDate(records, date);
    for (const subCategory of HEATMAP_SUB_CATEGORIES) {
      const catRecords = dayRecords.filter(
        (r) => r.sub_category.toUpperCase() === subCategory,
      );
      heatmap.push({
        date,
        subCategory,
        hasRecord: catRecords.length > 0,
        rating: averageEffectiveRatings(catRecords),
      });
    }
  }

  const physioValues = series
    .map((p) => p.physioScore)
    .filter((v): v is number => v != null);
  const emotionValues = series
    .map((p) => p.emotionScore)
    .filter((v): v is number => v != null);

  const avg = (values: number[]) =>
    values.length === 0
      ? null
      : Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) /
        10;

  return {
    days,
    series,
    heatmap,
    totalCheckIns: records.filter((r) => {
      const key = r.record_date ?? r.record_time?.slice(0, 10);
      return key != null && dateKeys.includes(key);
    }).length,
    avgPhysio: avg(physioValues),
    avgEmotion: avg(emotionValues),
  };
}
