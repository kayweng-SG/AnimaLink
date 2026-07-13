import type { SupabaseClient } from '@supabase/supabase-js';
import { resolveEffectiveRating } from '@/lib/behavior/resolveEffectiveRating';
import { computeTodayInstantScores } from '@/lib/dashboard/computeTodayInstantScores';
import { TRACKING_SUB_CATEGORY_LABELS } from '@/data/trackingCategories';
import type { ShareScope, ShareSnapshotBehavior, ShareSnapshotDailyPoint } from '@/lib/share/shareTypes';
import { mapObservationToDailyRow } from '@/lib/tracking/saveDailyRecord';
import { fetchBehaviorObservationsForPet } from '@/lib/behavior/saveBehaviorObservation';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database, DailyBehaviorRecordRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 15_000;

function ingestDailyRecord(
  daily: DailyBehaviorRecordRow,
  days: Set<string>,
  categoryMap: Map<string, { label: string; ratings: number[]; count: number }>,
): void {
  const dateKey = daily.record_date ?? daily.record_time?.slice(0, 10);
  if (dateKey) days.add(dateKey);

  const sub = daily.sub_category.toUpperCase();
  const rating = resolveEffectiveRating(daily);
  const entry = categoryMap.get(sub) ?? {
    label: TRACKING_SUB_CATEGORY_LABELS[sub] ?? sub,
    ratings: [],
    count: 0,
  };
  entry.count += 1;
  if (rating != null) entry.ratings.push(rating);
  categoryMap.set(sub, entry);
}

async function fetchLegacyBehaviorRecords(
  supabase: SupabaseClient<Database>,
  petId: string,
  scope: ShareScope,
): Promise<DailyBehaviorRecordRow[]> {
  const { data, error } = await withTimeout(
    supabase
      .from('daily_behavior_record')
      .select('*')
      .eq('pet_id', petId)
      .gte('record_time', `${scope.dateRangeStart}T00:00:00`)
      .lte('record_time', `${scope.dateRangeEnd}T23:59:59`)
      .order('record_time', { ascending: false }),
    REQUEST_TIMEOUT_MS,
    '讀取 legacy 行為紀錄逾時',
  );

  if (error) throw error;
  return data ?? [];
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function buildBehaviorSummaryText(
  checkInDays: number,
  avgActivity: number | null,
  avgEmotion: number | null,
  categoryCount: number,
): string {
  if (checkInDays === 0) {
    return '此區間尚無打卡紀錄，建議飼主持續每日紀錄以建立行為基準。';
  }

  const parts: string[] = [
    `區間內共打卡 ${checkInDays} 天，涵蓋 ${categoryCount} 種行為類別。`,
  ];

  if (avgActivity != null) {
    parts.push(`平均活動量 ${avgActivity.toFixed(1)}/5`);
  }
  if (avgEmotion != null) {
    parts.push(`平均情緒 ${avgEmotion.toFixed(1)}/5`);
  }

  if (avgActivity != null && avgEmotion != null) {
    if (avgActivity >= 3.5 && avgEmotion >= 3.5) {
      parts.push('整體作息與情緒表現穩定。');
    } else {
      parts.push('部分指標偏低，建議增加嗅聞散步與安靜休息觀察。');
    }
  }

  return parts.join(' ');
}

function buildDailySeries(
  hourlyRows: Array<{
    metric_key: string;
    effective_value_rating: number | null;
    record_date: string | null;
  }>,
): ShareSnapshotDailyPoint[] {
  const buckets = new Map<string, { activity: number[]; emotion: number[] }>();

  for (const row of hourlyRows) {
    if (!row.record_date) continue;
    const bucket = buckets.get(row.record_date) ?? { activity: [], emotion: [] };
    const rating = row.effective_value_rating;
    if (rating == null) continue;
    if (row.metric_key === 'activity_level') bucket.activity.push(rating);
    if (row.metric_key === 'emotion_level') bucket.emotion.push(rating);
    buckets.set(row.record_date, bucket);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, bucket]) => ({
      date,
      activityLevel: average(bucket.activity),
      emotionLevel: average(bucket.emotion),
    }));
}

async function fetchBaselines(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<{ activity: number | null; emotion: number | null }> {
  const { data, error } = await withTimeout(
    supabase
      .from('pet_metric_baseline')
      .select('metric_key, baseline_mean')
      .eq('pet_id', petId)
      .eq('window_days', 14),
    REQUEST_TIMEOUT_MS,
    '讀取 Baseline 逾時',
  );

  if (error) throw error;

  const map = new Map((data ?? []).map((r) => [r.metric_key, r.baseline_mean]));
  return {
    activity: map.get('activity_level') ?? null,
    emotion: map.get('emotion_level') ?? null,
  };
}

export async function buildBehaviorShareSummary(
  supabase: SupabaseClient<Database>,
  petId: string,
  scope: ShareScope,
): Promise<ShareSnapshotBehavior> {
  try {
    const startIso = `${scope.dateRangeStart}T00:00:00`;
    const endIso = `${scope.dateRangeEnd}T23:59:59`;

    const [hourlyResult, baselines] = await Promise.all([
      withTimeout(
        supabase
          .from('behavior_effective_hourly')
          .select('metric_key, effective_value_rating, record_date')
          .eq('pet_id', petId)
          .gte('record_date', scope.dateRangeStart)
          .lte('record_date', scope.dateRangeEnd),
        REQUEST_TIMEOUT_MS,
        '讀取有效行為值逾時',
      ),
      fetchBaselines(supabase, petId),
    ]);

    if (hourlyResult.error) throw hourlyResult.error;

    const hourlyRows = hourlyResult.data ?? [];
    let activityRatings: number[] = [];
    let emotionRatings: number[] = [];
    const days = new Set<string>();

    for (const row of hourlyRows) {
      if (row.record_date) days.add(row.record_date);
      const rating = row.effective_value_rating;
      if (rating == null) continue;
      if (row.metric_key === 'activity_level') activityRatings.push(rating);
      if (row.metric_key === 'emotion_level') emotionRatings.push(rating);
    }

    const categoryMap = new Map<
      string,
      { label: string; ratings: number[]; count: number }
    >();

    const observations = await fetchBehaviorObservationsForPet(supabase, petId, {
      sinceIso: startIso,
      untilIso: endIso,
    });

    for (const obs of observations) {
      if (obs.verification_status === 'superseded') continue;
      ingestDailyRecord(mapObservationToDailyRow(obs), days, categoryMap);
    }

    if (categoryMap.size === 0) {
      const legacyRecords = await fetchLegacyBehaviorRecords(supabase, petId, scope);
      for (const daily of legacyRecords) {
        ingestDailyRecord(daily, days, categoryMap);
      }
    }

    if (activityRatings.length === 0 || emotionRatings.length === 0) {
      const wakeWalkPlay: number[] = [];
      const mood: number[] = [];
      for (const [subCategory, entry] of categoryMap) {
        const avg = average(entry.ratings);
        if (avg == null) continue;
        if (['WAKE', 'WALK', 'PLAY'].includes(subCategory)) {
          wakeWalkPlay.push(avg);
        }
        if (subCategory === 'MOOD') mood.push(avg);
      }
      if (activityRatings.length === 0) activityRatings = wakeWalkPlay;
      if (emotionRatings.length === 0) emotionRatings = mood;
    }

    const categories = [...categoryMap.entries()]
      .map(([subCategory, entry]) => ({
        subCategory,
        label: entry.label,
        recordCount: entry.count,
        avgRating: average(entry.ratings),
      }))
      .sort((a, b) => b.recordCount - a.recordCount);

    let avgActivity = average(activityRatings);
    let avgEmotion = average(emotionRatings);

    if (avgActivity == null || avgEmotion == null) {
      const flatRecords = [
        ...observations
          .filter((obs) => obs.verification_status !== 'superseded')
          .map(mapObservationToDailyRow),
      ];
      if (flatRecords.length === 0) {
        const legacyRecords = await fetchLegacyBehaviorRecords(supabase, petId, scope);
        flatRecords.push(...legacyRecords);
      }
      if (flatRecords.length > 0) {
        const physio: number[] = [];
        const emotion: number[] = [];
        const byDate = new Map<string, DailyBehaviorRecordRow[]>();
        for (const record of flatRecords) {
          const dateKey = record.record_date ?? record.record_time?.slice(0, 10) ?? '';
          if (!dateKey) continue;
          const list = byDate.get(dateKey) ?? [];
          list.push(record);
          byDate.set(dateKey, list);
        }
        for (const records of byDate.values()) {
          const scores = computeTodayInstantScores(records);
          if (scores.physioScore != null) physio.push(scores.physioScore);
          if (scores.emotionScore != null) emotion.push(scores.emotionScore);
        }
        if (avgActivity == null) avgActivity = average(physio);
        if (avgEmotion == null) avgEmotion = average(emotion);
      }
    }

    return {
      dateRangeStart: scope.dateRangeStart,
      dateRangeEnd: scope.dateRangeEnd,
      avgActivityLevel: avgActivity,
      avgEmotionLevel: avgEmotion,
      checkInDays: days.size,
      categories,
      activityBaseline: baselines.activity,
      emotionBaseline: baselines.emotion,
      dailySeries: buildDailySeries(
        hourlyRows.map((row) => ({
          metric_key: row.metric_key,
          effective_value_rating: row.effective_value_rating ?? null,
          record_date: row.record_date ?? null,
        })),
      ),
      summaryText: buildBehaviorSummaryText(
        days.size,
        avgActivity,
        avgEmotion,
        categories.length,
      ),
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法組裝行為分享摘要'));
  }
}
