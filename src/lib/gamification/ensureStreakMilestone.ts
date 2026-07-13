import type { SupabaseClient } from '@supabase/supabase-js';
import { STREAK_MILESTONE_DAYS } from '@/lib/gamification/computeStreak';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;
export const STREAK_MILESTONE_TYPE = 'streak_7_days';
const REWARD_CONTENT_ID = 'advanced_behavior_guide_v1';
const REWARD_TTL_HOURS = 72;

export type StreakMilestoneUnlock = {
  unlocked: boolean;
  expiresAt: string | null;
  isNewUnlock: boolean;
};

/**
 * 連續打卡達 7 天時寫入 streak_milestone（限時進階指南解鎖）。
 * 若已解鎖但仍在連續 7 天以上，會刷新 72 小時有效期。
 */
export async function ensureStreakMilestone(
  supabase: SupabaseClient<Database>,
  petId: string,
  streakDays: number,
): Promise<StreakMilestoneUnlock> {
  if (streakDays < STREAK_MILESTONE_DAYS) {
    return { unlocked: false, expiresAt: null, isNewUnlock: false };
  }

  try {
    const { data: existingRow, error: readError } = await withTimeout(
      supabase
        .from('streak_milestone')
        .select('id')
        .eq('pet_id', petId)
        .eq('milestone_type', STREAK_MILESTONE_TYPE)
        .maybeSingle(),
      REQUEST_TIMEOUT_MS,
      '讀取連續打卡里程碑逾時',
    );

    if (readError) throw readError;

    const isNewUnlock = !existingRow;
    const expiresAt = new Date(
      Date.now() + REWARD_TTL_HOURS * 60 * 60 * 1000,
    ).toISOString();

    const { error } = await withTimeout(
      supabase.from('streak_milestone').upsert(
        {
          pet_id: petId,
          milestone_type: STREAK_MILESTONE_TYPE,
          reward_content_id: REWARD_CONTENT_ID,
          expires_at: expiresAt,
        },
        { onConflict: 'pet_id,milestone_type' },
      ),
      REQUEST_TIMEOUT_MS,
      '寫入連續打卡里程碑逾時',
    );

    if (error) throw error;

    return { unlocked: true, expiresAt, isNewUnlock };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法記錄連續打卡里程碑'));
  }
}

export async function fetchStreakMilestone(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<StreakMilestoneUnlock> {
  try {
    const { data, error } = await withTimeout(
      supabase
        .from('streak_milestone')
        .select('expires_at')
        .eq('pet_id', petId)
        .eq('milestone_type', STREAK_MILESTONE_TYPE)
        .maybeSingle(),
      REQUEST_TIMEOUT_MS,
      '讀取連續打卡里程碑逾時',
    );

    if (error) throw error;
    if (!data) return { unlocked: false, expiresAt: null, isNewUnlock: false };

    const expired =
      data.expires_at != null && new Date(data.expires_at).getTime() < Date.now();

    return {
      unlocked: !expired,
      expiresAt: data.expires_at ?? null,
      isNewUnlock: false,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取連續打卡里程碑'));
  }
}
