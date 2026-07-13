import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type {
  Database,
  PetExternalEventRow,
  PetExternalEventType,
} from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export async function saveExternalEvent(
  supabase: SupabaseClient<Database>,
  input: {
    petId: string;
    eventDate: string;
    eventType: PetExternalEventType;
    note?: string | null;
    createdBy?: string | null;
  },
): Promise<PetExternalEventRow> {
  try {
    const { data, error } = await withTimeout(
      supabase
        .from('pet_external_event')
        .insert({
          pet_id: input.petId,
          event_date: input.eventDate,
          event_type: input.eventType,
          note: input.note ?? null,
          created_by: input.createdBy ?? null,
        })
        .select('*')
        .single(),
      REQUEST_TIMEOUT_MS,
      '儲存外部事件逾時',
    );

    if (error) throw error;
    if (!data) throw new Error('儲存外部事件失敗');
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法儲存外部事件'));
  }
}
