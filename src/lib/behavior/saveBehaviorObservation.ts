import type { SupabaseClient } from '@supabase/supabase-js';
import {
  toMetricKey,
  toRecordDateKey,
  toRecordHourIso,
} from '@/lib/behavior/recordTimeKeys';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type {
  BehaviorObservationInsert,
  BehaviorObservationRow,
  Database,
} from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type SaveBehaviorObservationInput = Omit<
  BehaviorObservationInsert,
  'pet_id' | 'record_hour' | 'record_date' | 'metric_key'
> & {
  sub_category: string;
  observed_at?: string;
};

export async function saveBehaviorObservation(
  supabase: SupabaseClient<Database>,
  petId: string,
  record: SaveBehaviorObservationInput,
  createdBy?: string,
): Promise<BehaviorObservationRow> {
  const observedAt = record.observed_at ?? new Date().toISOString();
  const observedDate = new Date(observedAt);
  const insertRow: BehaviorObservationInsert = {
    ...record,
    pet_id: petId,
    observed_at: observedAt,
    record_hour: toRecordHourIso(observedDate),
    record_date: toRecordDateKey(observedDate),
    metric_key: toMetricKey(record.sub_category),
    data_source: record.data_source ?? 'manual',
    verification_status: record.verification_status ?? 'raw',
    source_metadata: record.source_metadata ?? {},
    created_by: createdBy,
  };

  const { data, error } = await withTimeout(
    supabase.from('behavior_observation').insert(insertRow).select('*').single(),
    REQUEST_TIMEOUT_MS,
    '行為紀錄儲存逾時，請稍後再試',
  );

  if (error) throw error;
  if (!data) throw new Error('行為紀錄建立失敗');

  return data;
}

export async function fetchBehaviorObservationsForPet(
  supabase: SupabaseClient<Database>,
  petId: string,
  options?: { sinceIso?: string; untilIso?: string },
): Promise<BehaviorObservationRow[]> {
  try {
    let query = supabase
      .from('behavior_observation')
      .select('*')
      .eq('pet_id', petId)
      .is('delete_date', null)
      .order('observed_at', { ascending: false });

    if (options?.sinceIso) {
      query = query.gte('observed_at', options.sinceIso);
    }
    if (options?.untilIso) {
      query = query.lte('observed_at', options.untilIso);
    }

    const { data, error } = await withTimeout(
      query,
      REQUEST_TIMEOUT_MS,
      '讀取行為紀錄逾時',
    );

    if (error) throw error;
    return data ?? [];
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取行為紀錄'));
  }
}
