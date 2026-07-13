import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchBehaviorObservationsForPet } from '@/lib/behavior/saveBehaviorObservation';
import {
  computeStreak,
  getStreakRewardMessage,
  STREAK_MILESTONE_DAYS,
} from '@/lib/gamification/computeStreak';
import {
  ensureStreakMilestone,
  fetchStreakMilestone,
} from '@/lib/gamification/ensureStreakMilestone';
import { formatStreakGuideExpiry } from '@/lib/gamification/formatStreakGuideExpiry';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;
const STREAK_LOOKBACK_DAYS = 60;

export type StreakSummary = {
  streakDays: number;
  rewardMessage: string | null;
  advancedGuideUnlocked: boolean;
  advancedGuideExpiresAt: string | null;
  isNewUnlock: boolean;
  daysUntilMilestone: number;
};

function getLookbackStartIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - STREAK_LOOKBACK_DAYS);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

async function fetchLegacyRecordTimes(
  supabase: SupabaseClient<Database>,
  petId: string,
  sinceIso: string,
): Promise<string[]> {
  const { data, error } = await withTimeout(
    supabase
      .from('daily_behavior_record')
      .select('record_time')
      .eq('pet_id', petId)
      .gte('record_time', sinceIso)
      .order('record_time', { ascending: false }),
    REQUEST_TIMEOUT_MS,
    '讀取 legacy 連續紀錄逾時',
  );

  if (error) throw error;

  return (data ?? [])
    .map((r) => r.record_time)
    .filter((t): t is string => Boolean(t));
}

export async function fetchStreakSummary(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<StreakSummary> {
  try {
    const sinceIso = getLookbackStartIso();
    let times: string[] = [];

    const observations = await fetchBehaviorObservationsForPet(supabase, petId, {
      sinceIso,
    });

    if (observations.length > 0) {
      times = observations
        .map((r) => r.observed_at)
        .filter((t): t is string => Boolean(t));
    } else {
      times = await fetchLegacyRecordTimes(supabase, petId, sinceIso);
    }

    const streakDays = computeStreak(times);
    let advancedGuideUnlocked = false;
    let advancedGuideExpiresAt: string | null = null;
    let isNewUnlock = false;

    if (streakDays >= STREAK_MILESTONE_DAYS) {
      const unlock = await ensureStreakMilestone(supabase, petId, streakDays);
      advancedGuideUnlocked = unlock.unlocked;
      advancedGuideExpiresAt = unlock.expiresAt;
      isNewUnlock = unlock.isNewUnlock;
    } else {
      const existing = await fetchStreakMilestone(supabase, petId);
      advancedGuideUnlocked = existing.unlocked;
      advancedGuideExpiresAt = existing.expiresAt;
    }

    let rewardMessage = getStreakRewardMessage(streakDays);
    if (advancedGuideUnlocked && advancedGuideExpiresAt) {
      const expiryLabel = formatStreakGuideExpiry(advancedGuideExpiresAt);
      rewardMessage = expiryLabel
        ? `已解鎖進階行為解讀指南，有效至 ${expiryLabel}`
        : '已解鎖進階行為解讀指南（72 小時內有效）';
    } else if (streakDays >= STREAK_MILESTONE_DAYS) {
      rewardMessage = '連續 7 天達成！正在為你刷新進階指南…';
    }

    const daysUntilMilestone =
      streakDays >= STREAK_MILESTONE_DAYS
        ? 0
        : Math.max(0, STREAK_MILESTONE_DAYS - streakDays);

    return {
      streakDays,
      rewardMessage,
      advancedGuideUnlocked,
      advancedGuideExpiresAt,
      isNewUnlock,
      daysUntilMilestone,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法計算連續紀錄'));
  }
}
