import type { SupabaseClient } from '@supabase/supabase-js';
import {
  aggregateRecentCheckInLocations,
  type RecentCheckInLocation,
} from '@/lib/tracking/aggregateRecentCheckInLocations';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 12_000;
const FETCH_LIMIT_PER_SCOPE = 50;

function normalizePetIds(petIds: string | string[]): string[] {
  const ids = (Array.isArray(petIds) ? petIds : [petIds]).filter(Boolean);
  return [...new Set(ids)];
}

/**
 * 讀取常用地點：涵蓋目前帳號可存取的所有寵物（同主人跨寵物共享），
 * 以及該寵物上所有照護者的打卡紀錄（RLS 隔離）。
 */
export async function fetchRecentCheckInLocations(
  supabase: SupabaseClient<Database>,
  petIds: string | string[],
  options?: { limit?: number; customLimit?: number; subCategories?: string[] },
): Promise<RecentCheckInLocation[]> {
  const ids = normalizePetIds(petIds);
  if (ids.length === 0) return [];

  const subCategories = (options?.subCategories ?? ['WALK', 'PLAY']).map((s) =>
    s.toUpperCase(),
  );

  try {
    const { data, error } = await withTimeout(
      supabase
        .from('behavior_observation')
        .select('observed_at, value_json, pet_id')
        .in('pet_id', ids)
        .in('sub_category', subCategories)
        .is('delete_date', null)
        .not('value_json', 'is', null)
        .order('observed_at', { ascending: false })
        .limit(FETCH_LIMIT_PER_SCOPE),
      REQUEST_TIMEOUT_MS,
      '讀取常用地點逾時',
    );

    if (error) throw error;

    return aggregateRecentCheckInLocations(data ?? [], {
      limit: options?.limit ?? 12,
      customLimit: options?.customLimit ?? 8,
    });
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取常用地點'));
  }
}
