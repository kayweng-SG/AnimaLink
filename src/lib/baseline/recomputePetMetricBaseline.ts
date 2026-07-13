import type { SupabaseClient } from '@supabase/supabase-js';
import {
  isEmotionMetricKey,
  isPhysioMetricKey,
} from '@/lib/behavior/resolveEffectiveRating';
import { fetchEffectiveHourlyForDate } from '@/lib/behavior/recomputeBehaviorPipeline';
import { fetchBehaviorObservationsForPet } from '@/lib/behavior/saveBehaviorObservation';
import { computeTodayInstantScores } from '@/lib/dashboard/computeTodayInstantScores';
import { mapObservationToDailyRow } from '@/lib/tracking/saveDailyRecord';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';
const REQUEST_TIMEOUT_MS = 15_000;
const BASELINE_WINDOW_DAYS = 14;
const MIN_BASELINE_SAMPLES = 3;

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((a, b) => a + b, 0);
  return Math.round((sum / values.length) * 100) / 100;
}

function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toLocalDateKey(dt);
}

async function computeDailyComposite(
  supabase: SupabaseClient<Database>,
  petId: string,
  recordDate: string,
  kind: 'activity' | 'emotion',
): Promise<number | null> {
  const rows = await fetchEffectiveHourlyForDate(supabase, petId, recordDate);
  const ratings: number[] = [];

  for (const row of rows) {
    const key = row.metric_key.toLowerCase();
    const match =
      kind === 'activity' ? isPhysioMetricKey(key) : isEmotionMetricKey(key);
    if (!match) continue;
    if (row.effective_value_rating != null) {
      ratings.push(row.effective_value_rating);
    }
  }

  if (ratings.length > 0) {
    return average(ratings);
  }

  const fallback = await computeDailyScoresFromObservations(
    supabase,
    petId,
    recordDate,
  );
  return kind === 'activity' ? fallback.activityLevel : fallback.emotionLevel;
}

function getLocalDayBounds(dateKey: string): { start: string; end: string } {
  const [y, m, d] = dateKey.split('-').map(Number);
  const start = new Date(y, m - 1, d, 0, 0, 0, 0);
  const end = new Date(y, m - 1, d, 23, 59, 59, 999);
  return { start: start.toISOString(), end: end.toISOString() };
}

async function computeDailyScoresFromObservations(
  supabase: SupabaseClient<Database>,
  petId: string,
  recordDate: string,
): Promise<{ activityLevel: number | null; emotionLevel: number | null }> {
  const { start, end } = getLocalDayBounds(recordDate);
  const observations = await fetchBehaviorObservationsForPet(supabase, petId, {
    sinceIso: start,
    untilIso: end,
  });

  if (observations.length === 0) {
    return { activityLevel: null, emotionLevel: null };
  }

  const records = observations.map(mapObservationToDailyRow);
  const { physioScore, emotionScore } = computeTodayInstantScores(records);
  return { activityLevel: physioScore, emotionLevel: emotionScore };
}

export async function recomputePetMetricBaseline(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<void> {
  try {
    const today = toLocalDateKey();
    const metrics: Array<{ key: string; kind: 'activity' | 'emotion' }> = [
      { key: 'activity_level', kind: 'activity' },
      { key: 'emotion_level', kind: 'emotion' },
    ];

    for (const metric of metrics) {
      const dailyScores: number[] = [];

      for (let i = 1; i <= BASELINE_WINDOW_DAYS; i += 1) {
        const dateKey = addDays(today, -i);
        const score = await computeDailyComposite(
          supabase,
          petId,
          dateKey,
          metric.kind,
        );
        if (score != null) dailyScores.push(score);
      }

      if (dailyScores.length < MIN_BASELINE_SAMPLES) continue;

      const mean = average(dailyScores);
      if (mean == null) continue;

      const variance =
        dailyScores.reduce((acc, v) => acc + (v - mean) ** 2, 0) /
        dailyScores.length;
      const std = Math.round(Math.sqrt(variance) * 100) / 100;

      const { error } = await withTimeout(
        supabase.from('pet_metric_baseline').upsert(
          {
            pet_id: petId,
            metric_key: metric.key,
            window_days: BASELINE_WINDOW_DAYS,
            baseline_mean: mean,
            baseline_std: std,
            sample_count: dailyScores.length,
            computed_at: new Date().toISOString(),
          },
          { onConflict: 'pet_id,metric_key,window_days' },
        ),
        REQUEST_TIMEOUT_MS,
        '寫入個人 Baseline 逾時',
      );

      if (error) throw error;
    }
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法重算個人 Baseline'));
  }
}

export async function getTodayCompositeScores(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<{ activityLevel: number | null; emotionLevel: number | null }> {
  const today = toLocalDateKey();
  const [activityLevel, emotionLevel] = await Promise.all([
    computeDailyComposite(supabase, petId, today, 'activity'),
    computeDailyComposite(supabase, petId, today, 'emotion'),
  ]);

  if (activityLevel != null && emotionLevel != null) {
    return { activityLevel, emotionLevel };
  }

  const fallback = await computeDailyScoresFromObservations(
    supabase,
    petId,
    today,
  );

  return {
    activityLevel: activityLevel ?? fallback.activityLevel,
    emotionLevel: emotionLevel ?? fallback.emotionLevel,
  };
}
