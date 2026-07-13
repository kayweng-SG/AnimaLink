import type { SupabaseClient } from '@supabase/supabase-js';
import { computeLifeStage } from '@/lib/alerts/computeLifeStage';
import { fetchOpenAlerts } from '@/lib/alerts/fetchOpenAlerts';
import { fetchCurrentPetMbtiProfile } from '@/lib/assessment/fetchPetMbtiProfile';
import { computeTodayInstantScores } from '@/lib/dashboard/computeTodayInstantScores';
import { fetchStreakSummary } from '@/lib/gamification/fetchStreakSummary';
import type { PetRagContext } from '@/lib/rag/ragTypes';
import { mapObservationToDailyRow } from '@/lib/tracking/saveDailyRecord';
import { fetchBehaviorObservationsForPet } from '@/lib/behavior/saveBehaviorObservation';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database, PetRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 12_000;

function getLocalDayBounds(): { start: string; end: string } {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return { start: start.toISOString(), end: end.toISOString() };
}

/** 一方數據軌：注入打卡、Baseline、預警、PET-MBTI 上下文 */
export async function assemblePetContext(
  supabase: SupabaseClient<Database>,
  pet: PetRow,
): Promise<PetRagContext> {
  try {
    const { start, end } = getLocalDayBounds();

    const [profileResult, mbti, baselines, alerts, streak, observations] =
      await Promise.all([
        withTimeout(
          supabase
            .from('pet_profile')
            .select('name, birth_date')
            .eq('id', pet.id)
            .single(),
          REQUEST_TIMEOUT_MS,
          '讀取寵物檔案逾時',
        ),
        fetchCurrentPetMbtiProfile(supabase, pet.id),
        withTimeout(
          supabase
            .from('pet_metric_baseline')
            .select('metric_key, baseline_mean')
            .eq('pet_id', pet.id)
            .eq('window_days', 14),
          REQUEST_TIMEOUT_MS,
          '讀取 Baseline 逾時',
        ),
        fetchOpenAlerts(supabase, pet.id),
        fetchStreakSummary(supabase, pet.id),
        fetchBehaviorObservationsForPet(supabase, pet.id, {
          sinceIso: start,
          untilIso: end,
        }),
      ]);

    if (profileResult.error) throw profileResult.error;
    if (baselines.error) throw baselines.error;

    const todayRecords = observations.map(mapObservationToDailyRow);
    const { physioScore, emotionScore } = computeTodayInstantScores(todayRecords);

    const baselineMap = new Map(
      (baselines.data ?? []).map((b) => [b.metric_key, b.baseline_mean]),
    );

    return {
      petName: profileResult.data?.name ?? pet.name,
      lifeStage: computeLifeStage(profileResult.data?.birth_date),
      mbtiType: mbti?.mbti_type ?? null,
      todayPhysioScore: physioScore,
      todayEmotionScore: emotionScore,
      activityBaseline: baselineMap.get('activity_level') ?? null,
      emotionBaseline: baselineMap.get('emotion_level') ?? null,
      openAlertCount: alerts.length,
      recentAlertTitles: alerts
        .slice(0, 3)
        .map((a) => a.guidance_title ?? a.metric_key),
      streakDays: streak.streakDays,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法組裝寵物上下文'));
  }
}
