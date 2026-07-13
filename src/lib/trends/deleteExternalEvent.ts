import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export async function deleteExternalEvent(
  supabase: SupabaseClient<Database>,
  eventId: string,
): Promise<void> {
  try {
    const { error } = await withTimeout(
      supabase
        .from('pet_external_event')
        .update({ delete_date: new Date().toISOString() })
        .eq('id', eventId)
        .is('delete_date', null),
      REQUEST_TIMEOUT_MS,
      '刪除外部事件逾時',
    );

    if (error) throw error;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法刪除外部事件'));
  }
}
