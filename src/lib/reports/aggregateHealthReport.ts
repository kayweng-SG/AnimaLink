import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchOpenAlerts } from '@/lib/alerts/fetchOpenAlerts';
import { fetchPetMetricBaselines } from '@/lib/baseline/fetchPetMetricBaselines';
import { fetchCurrentPetMbtiProfile } from '@/lib/assessment/fetchPetMbtiProfile';
import { fetchStreakSummary } from '@/lib/gamification/fetchStreakSummary';
import {
  computeVitalityIndex,
  mapCBarqToRadarDimensions,
} from '@/lib/mapCBarqToRadar';
import { resolveCBarqPayloadFromRecord } from '@/lib/assessment/resolveAssessmentRecord';
import { fetchBehaviorTrendSeries } from '@/lib/trends/fetchBehaviorTrendSeries';
import { fetchExternalEvents } from '@/lib/trends/fetchExternalEvents';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database, PetRow } from '@/types/database';
import type { BehaviorTrendSnapshot } from '@/lib/trends/aggregateBehaviorTrends';

const REQUEST_TIMEOUT_MS = 15_000;

export type HealthReportPeriod = 7 | 30;

export type HealthReportSnapshot = {
  periodDays: HealthReportPeriod;
  petName: string;
  mbtiType: string | null;
  trends: BehaviorTrendSnapshot;
  openAlertCount: number;
  recentAlertTitles: string[];
  streakDays: number;
  activityBaseline: number | null;
  emotionBaseline: number | null;
  vitalityIndex: number | null;
  anxietyScore: number | null;
  externalEventCount: number;
  periodLabel: string;
};

function periodLabel(days: HealthReportPeriod): string {
  return days === 7 ? '週報' : '月報';
}

export async function aggregateHealthReport(
  supabase: SupabaseClient<Database>,
  pet: PetRow,
  periodDays: HealthReportPeriod,
): Promise<HealthReportSnapshot> {
  try {
    const [
      trends,
      openAlerts,
      baselines,
      streak,
      mbtiProfile,
      assessmentResult,
    ] = await Promise.all([
      fetchBehaviorTrendSeries(supabase, pet.id, periodDays),
      fetchOpenAlerts(supabase, pet.id),
      fetchPetMetricBaselines(supabase, pet.id),
      fetchStreakSummary(supabase, pet.id),
      fetchCurrentPetMbtiProfile(supabase, pet.id),
      withTimeout(
        supabase
          .from('assessment_record')
          .select('*')
          .eq('pet_id', pet.id)
          .order('test_date', { ascending: false })
          .limit(1)
          .maybeSingle(),
        REQUEST_TIMEOUT_MS,
        '讀取測驗摘要逾時',
      ),
    ]);

    if (assessmentResult.error) throw assessmentResult.error;

    const sinceDate = trends.series[0]?.date ?? new Date().toISOString().slice(0, 10);
    const untilDate =
      trends.series[trends.series.length - 1]?.date ??
      new Date().toISOString().slice(0, 10);

    let externalEventCount = 0;
    try {
      const events = await fetchExternalEvents(
        supabase,
        pet.id,
        sinceDate,
        untilDate,
      );
      externalEventCount = events.length;
    } catch {
      externalEventCount = 0;
    }

    let vitalityIndex: number | null = null;
    let anxietyScore: number | null = null;

    if (assessmentResult.data) {
      const payload = resolveCBarqPayloadFromRecord(assessmentResult.data);
      if (payload) {
        const radar = mapCBarqToRadarDimensions(payload.dimensions);
        vitalityIndex = computeVitalityIndex(radar);
        anxietyScore = radar.anxiety;
      }
    }

    return {
      periodDays,
      petName: pet.name ?? '寵物',
      mbtiType: mbtiProfile?.mbti_type ?? null,
      trends,
      openAlertCount: openAlerts.length,
      recentAlertTitles: openAlerts
        .slice(0, 3)
        .map((a) => a.guidance_title ?? a.metric_key)
        .filter(Boolean) as string[],
      streakDays: streak.streakDays,
      activityBaseline: baselines.activity?.baselineMean ?? null,
      emotionBaseline: baselines.emotion?.baselineMean ?? null,
      vitalityIndex,
      anxietyScore,
      externalEventCount,
      periodLabel: periodLabel(periodDays),
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法彙整健康報告資料'));
  }
}
