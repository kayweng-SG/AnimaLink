import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type PersonalMetricBaseline = {
  metricKey: string;
  baselineMean: number;
  baselineStd: number | null;
  sampleCount: number;
};

export type PersonalBaselinesSnapshot = {
  activity: PersonalMetricBaseline | null;
  emotion: PersonalMetricBaseline | null;
};

export async function fetchPetMetricBaselines(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<PersonalBaselinesSnapshot> {
  try {
    const { data, error } = await withTimeout(
      supabase
        .from('pet_metric_baseline')
        .select('*')
        .eq('pet_id', petId)
        .in('metric_key', ['activity_level', 'emotion_level']),
      REQUEST_TIMEOUT_MS,
      '讀取個人 Baseline 逾時',
    );

    if (error) throw error;

    const rows = data ?? [];
    const activity =
      rows.find((r) => r.metric_key === 'activity_level') ?? null;
    const emotion =
      rows.find((r) => r.metric_key === 'emotion_level') ?? null;

    const mapRow = (row: (typeof rows)[number] | null): PersonalMetricBaseline | null => {
      if (!row) return null;
      return {
        metricKey: row.metric_key,
        baselineMean: row.baseline_mean,
        baselineStd: row.baseline_std ?? null,
        sampleCount: row.sample_count,
      };
    };

    return {
      activity: mapRow(activity),
      emotion: mapRow(emotion),
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取個人 Baseline'));
  }
}
