import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database, PetExternalEventRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export const EXTERNAL_EVENT_TYPE_LABELS: Record<string, string> = {
  vet_visit: '獸醫就診',
  fireworks: '煙火／噪音',
  guest: '訪客來訪',
  travel: '外出／旅行',
  grooming: '美容洗澡',
  other: '其他',
};

export async function fetchExternalEvents(
  supabase: SupabaseClient<Database>,
  petId: string,
  sinceDate: string,
  untilDate: string,
): Promise<PetExternalEventRow[]> {
  try {
    const { data, error } = await withTimeout(
      supabase
        .from('pet_external_event')
        .select('*')
        .eq('pet_id', petId)
        .is('delete_date', null)
        .gte('event_date', sinceDate)
        .lte('event_date', untilDate)
        .order('event_date', { ascending: false }),
      REQUEST_TIMEOUT_MS,
      '讀取外部事件逾時',
    );

    if (error) throw error;
    return data ?? [];
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法載入外部事件'));
  }
}
