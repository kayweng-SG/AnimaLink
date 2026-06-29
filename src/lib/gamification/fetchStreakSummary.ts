import type { SupabaseClient } from '@supabase/supabase-js';
import {
  computeStreak,
  getStreakRewardMessage,
} from '@/lib/gamification/computeStreak';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;
const STREAK_LOOKBACK_DAYS = 60;

export type StreakSummary = {
  streakDays: number;
  rewardMessage: string | null;
};

function getLookbackStartIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - STREAK_LOOKBACK_DAYS);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export async function fetchStreakSummary(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<StreakSummary> {
  try {
    const { data, error } = await withTimeout(
      supabase
        .from('daily_behavior_record')
        .select('record_time')
        .eq('pet_id', petId)
        .gte('record_time', getLookbackStartIso())
        .order('record_time', { ascending: false }),
      REQUEST_TIMEOUT_MS,
      '讀取連續紀錄逾時',
    );

    if (error) throw error;

    const times = (data ?? [])
      .map((r) => r.record_time)
      .filter((t): t is string => Boolean(t));

    const streakDays = computeStreak(times);

    return {
      streakDays,
      rewardMessage: getStreakRewardMessage(streakDays),
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法計算連續紀錄'));
  }
}
