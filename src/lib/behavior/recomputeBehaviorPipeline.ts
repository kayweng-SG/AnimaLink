import type { SupabaseClient } from '@supabase/supabase-js';
import {
  groupObservationsByHourMetric,
  resolveEffectiveHourlyGroup,
} from '@/lib/behavior/resolveEffectiveHourly';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { BehaviorObservationRow, Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 15_000;

export async function recomputeEffectiveHourlyForDate(
  supabase: SupabaseClient<Database>,
  petId: string,
  recordDate: string,
): Promise<number> {
  const { data, error } = await withTimeout(
    supabase
      .from('behavior_observation')
      .select('*')
      .eq('pet_id', petId)
      .eq('record_date', recordDate)
      .is('delete_date', null),
    REQUEST_TIMEOUT_MS,
    '讀取觀測資料逾時',
  );

  if (error) throw error;

  const groups = groupObservationsByHourMetric((data ?? []) as BehaviorObservationRow[]);
  const rows = [];

  for (const [, observations] of groups) {
    const resolved = resolveEffectiveHourlyGroup(observations);
    if (!resolved) continue;
    rows.push({
      pet_id: resolved.petId,
      record_hour: resolved.recordHour,
      record_date: resolved.recordDate,
      metric_key: resolved.metricKey,
      effective_value_numeric: resolved.effectiveValueNumeric,
      effective_value_rating: resolved.effectiveValueRating,
      winning_source: resolved.winningSource,
      winning_observation_id: resolved.winningObservationId,
      updated_at: new Date().toISOString(),
    });
  }

  if (rows.length === 0) return 0;

  const { error: upsertError } = await withTimeout(
    supabase.from('behavior_effective_hourly').upsert(rows, {
      onConflict: 'pet_id,record_hour,metric_key',
    }),
    REQUEST_TIMEOUT_MS,
    '寫入有效小時值逾時',
  );

  if (upsertError) throw upsertError;
  return rows.length;
}

export async function fetchEffectiveHourlyForDate(
  supabase: SupabaseClient<Database>,
  petId: string,
  recordDate: string,
) {
  const { data, error } = await withTimeout(
    supabase
      .from('behavior_effective_hourly')
      .select('*')
      .eq('pet_id', petId)
      .eq('record_date', recordDate),
    REQUEST_TIMEOUT_MS,
    '讀取有效小時值逾時',
  );

  if (error) throw error;
  return data ?? [];
}

export async function runBehaviorDataPipeline(
  supabase: SupabaseClient<Database>,
  petId: string,
  recordDate: string,
): Promise<void> {
  try {
    await recomputeEffectiveHourlyForDate(supabase, petId, recordDate);

    const { recomputePetMetricBaseline } = await import(
      '@/lib/baseline/recomputePetMetricBaseline'
    );
    await recomputePetMetricBaseline(supabase, petId);

    const { evaluateDynamicAlerts } = await import('@/lib/alerts/evaluateDynamicAlerts');
    await evaluateDynamicAlerts(supabase, petId);
  } catch (error) {
    throw new Error(getErrorMessage(error, '行為資料管線處理失敗'));
  }
}
