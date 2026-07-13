import { computeStreak } from './computeStreak.ts';

type ObservationRow = {
  sub_category: string;
  value_rating: number | null;
  value_numeric: number | null;
  verification_status?: string | null;
};

const PHYSIO_SUB = new Set(['WAKE', 'WALK', 'PLAY']);
const EMOTION_SUB = new Set(['MOOD']);

function walkMinutesToRating(minutes: number): number {
  if (minutes >= 60) return 5;
  if (minutes >= 45) return 4;
  if (minutes >= 30) return 3;
  if (minutes >= 15) return 2;
  return 1;
}

function resolveRating(row: ObservationRow): number | null {
  if (row.verification_status === 'superseded') return null;
  if (row.value_rating != null && Number.isFinite(row.value_rating)) {
    return row.value_rating;
  }
  const sub = row.sub_category.toUpperCase();
  if (sub === 'WALK' && row.value_numeric != null && Number.isFinite(row.value_numeric)) {
    return walkMinutesToRating(row.value_numeric);
  }
  return null;
}

function averageBySubCategories(
  rows: ObservationRow[],
  subCategories: Set<string>,
): number | null {
  const values = rows
    .filter((row) => subCategories.has(row.sub_category.toUpperCase()))
    .map(resolveRating)
    .filter((v): v is number => v != null);

  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return Math.min(10, Math.max(1, Math.round(sum / values.length)));
}

export function computeTodayScoresFromObservations(rows: ObservationRow[]): {
  physioScore: number | null;
  emotionScore: number | null;
} {
  return {
    physioScore: averageBySubCategories(rows, PHYSIO_SUB),
    emotionScore: averageBySubCategories(rows, EMOTION_SUB),
  };
}

export function computeStreakFromObservationTimes(times: string[]): number {
  return computeStreak(times);
}
