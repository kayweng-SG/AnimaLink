import type { SupabaseClient } from '@supabase/supabase-js';
import { computeLifeStage } from '@/lib/alerts/computeLifeStage';
import {
  resolveDropThresholdPercent,
  shouldTriggerDropAlert,
  type AlertThresholdConfig,
} from '@/lib/alerts/computeDynamicThreshold';
import { getTodayCompositeScores } from '@/lib/baseline/recomputePetMetricBaseline';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 15_000;

async function fetchPetBirthDate(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from('pet_profile')
    .select('birth_date')
    .eq('id', petId)
    .maybeSingle();

  if (error) throw error;
  return data?.birth_date ?? null;
}

async function fetchThresholdConfigs(
  supabase: SupabaseClient<Database>,
): Promise<AlertThresholdConfig[]> {
  const { data, error } = await supabase
    .from('alert_threshold_config')
    .select('id, metric_key, life_stage, drop_percent_threshold')
    .eq('is_active', true);

  if (error) throw error;
  return (data ?? []) as AlertThresholdConfig[];
}

async function fetchBaselines(supabase: SupabaseClient<Database>, petId: string) {
  const { data, error } = await supabase
    .from('pet_metric_baseline')
    .select('*')
    .eq('pet_id', petId);

  if (error) throw error;
  return data ?? [];
}

/** 自適應動態預警評估（傳統規則引擎，禁止 LLM） */
export async function evaluateDynamicAlerts(
  supabase: SupabaseClient<Database>,
  petId: string,
  options?: {
    /** 與儀表板即時分數對齊，避免 effective_hourly 尚未彙總時漏判 */
    todayActivity?: number | null;
    todayEmotion?: number | null;
  },
): Promise<void> {
  try {
    const [birthDate, configs, baselines, todayScores] = await Promise.all([
      fetchPetBirthDate(supabase, petId),
      fetchThresholdConfigs(supabase),
      fetchBaselines(supabase, petId),
      getTodayCompositeScores(supabase, petId),
    ]);

    const lifeStage = computeLifeStage(birthDate);
    const checks: Array<{ metricKey: string; current: number | null }> = [
      {
        metricKey: 'activity_level',
        current: options?.todayActivity ?? todayScores.activityLevel,
      },
      {
        metricKey: 'emotion_level',
        current: options?.todayEmotion ?? todayScores.emotionLevel,
      },
    ];

    for (const check of checks) {
      if (check.current == null) continue;

      const baseline = baselines.find((b) => b.metric_key === check.metricKey);
      if (!baseline || baseline.sample_count < 3) continue;

      const threshold = resolveDropThresholdPercent(
        check.metricKey,
        lifeStage,
        configs,
      );

      if (
        !shouldTriggerDropAlert(
          Number(baseline.baseline_mean),
          check.current,
          threshold,
        )
      ) {
        continue;
      }

      const { data, error } = await withTimeout(
        supabase.rpc('insert_validated_alert_event', {
          p_pet_id: petId,
          p_metric_key: check.metricKey,
          p_current_value: check.current,
        }),
        REQUEST_TIMEOUT_MS,
        '寫入預警事件逾時',
      );

      if (error) throw error;

      const result = data as { status?: string; message?: string } | null;
      if (result?.status === 'error' && result.message) {
        throw new Error(result.message);
      }
    }
  } catch (error) {
    throw new Error(getErrorMessage(error, '動態預警評估失敗'));
  }
}
