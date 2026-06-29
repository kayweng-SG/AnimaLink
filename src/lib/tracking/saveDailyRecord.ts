import type { SupabaseClient } from '@supabase/supabase-js';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type {
  DailyBehaviorRecordInsert,
  DailyBehaviorRecordRow,
  Database,
} from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export async function saveDailyRecord(
  supabase: SupabaseClient<Database>,
  petId: string,
  record: Omit<DailyBehaviorRecordInsert, 'pet_id'>,
): Promise<DailyBehaviorRecordRow> {
  const insertRow: DailyBehaviorRecordInsert = {
    ...record,
    pet_id: petId,
    data_source: record.data_source ?? 'MANUAL',
  };

  try {
    const { data, error } = await withTimeout(
      supabase
        .from('daily_behavior_record')
        .insert(insertRow)
        .select('*')
        .single(),
      REQUEST_TIMEOUT_MS,
      '打卡儲存逾時，請稍後再試',
    );

    if (error) throw error;
    if (!data) throw new Error('打卡紀錄建立失敗');

    trackEvent(AnalyticsEvents.TRACK_RECORD_SAVED, {
      sub_category: record.sub_category,
      category: record.category,
      pet_id: petId,
    });

    return data;
  } catch (error) {
    trackEvent(AnalyticsEvents.TRACK_RECORD_FAILED, {
      sub_category: record.sub_category,
      message: getErrorMessage(error),
    });
    throw new Error(`打卡失敗：${getErrorMessage(error)}`);
  }
}
