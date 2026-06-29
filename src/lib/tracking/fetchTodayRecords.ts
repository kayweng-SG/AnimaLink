import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { DailyBehaviorRecordRow, Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

function getLocalDayBounds(): { start: string; end: string } {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return { start: start.toISOString(), end: end.toISOString() };
}

export async function fetchTodayRecords(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<DailyBehaviorRecordRow[]> {
  const { start, end } = getLocalDayBounds();

  try {
    const { data, error } = await withTimeout(
      supabase
        .from('daily_behavior_record')
        .select('*')
        .eq('pet_id', petId)
        .gte('record_time', start)
        .lte('record_time', end)
        .order('record_time', { ascending: false }),
      REQUEST_TIMEOUT_MS,
      '讀取今日紀錄逾時，請稍後再試',
    );

    if (error) throw error;
    return data ?? [];
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取今日打卡紀錄'));
  }
}

export function hasSubCategoryToday(
  records: DailyBehaviorRecordRow[],
  subCategory: string,
): boolean {
  const key = subCategory.toUpperCase();
  return records.some((r) => r.sub_category.toUpperCase() === key);
}
