import type { SupabaseClient } from '@supabase/supabase-js';
import { runBehaviorDataPipeline } from '@/lib/behavior/recomputeBehaviorPipeline';
import { resolveEffectiveRating } from '@/lib/behavior/resolveEffectiveRating';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { BehaviorObservationRow, Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 15_000;

export type ApplyBehaviorOverrideParams = {
  observationId: string;
  petId: string;
  overrideReason?: string;
  overrideRating?: number;
  overrideNumeric?: number;
  overrideVisualTag?: string;
  overrideEmotionTag?: string;
  userId: string;
};

/**
 * Data Override：所有綁定飼主可人工確認並覆寫（決策 A），保留審計軌跡。
 */
export async function applyBehaviorOverride(
  supabase: SupabaseClient<Database>,
  params: ApplyBehaviorOverrideParams,
): Promise<BehaviorObservationRow> {
  const {
    observationId,
    petId,
    overrideReason,
    overrideRating,
    overrideNumeric,
    overrideVisualTag,
    overrideEmotionTag,
    userId,
  } = params;

  try {
    const { data: original, error: fetchError } = await withTimeout(
      supabase
        .from('behavior_observation')
        .select('*')
        .eq('id', observationId)
        .eq('pet_id', petId)
        .single(),
      REQUEST_TIMEOUT_MS,
      '讀取原始觀測逾時',
    );

    if (fetchError) throw fetchError;
    if (!original) throw new Error('找不到要覆寫的紀錄');

    const finalRating =
      overrideRating ?? resolveEffectiveRating(original) ?? undefined;
    const finalNumeric =
      overrideNumeric ?? original.value_numeric ?? undefined;
    const finalVisualTag = overrideVisualTag ?? original.visual_tag ?? undefined;
    const finalEmotionTag =
      overrideEmotionTag ?? original.emotion_tag ?? undefined;

    const overrideValue = {
      value_rating: finalRating ?? null,
      value_numeric: finalNumeric ?? null,
      visual_tag: finalVisualTag ?? null,
      emotion_tag: finalEmotionTag ?? null,
    };

    const originalValue = {
      value_rating: original.value_rating,
      value_numeric: original.value_numeric,
      visual_tag: original.visual_tag,
      emotion_tag: original.emotion_tag,
      data_source: original.data_source,
      verification_status: original.verification_status,
    };

    await withTimeout(
      supabase
        .from('behavior_observation')
        .update({ verification_status: 'superseded' })
        .eq('id', observationId),
      REQUEST_TIMEOUT_MS,
      '標記舊紀錄逾時',
    );

    const { data: verified, error: insertError } = await withTimeout(
      supabase
        .from('behavior_observation')
        .insert({
          pet_id: original.pet_id,
          observed_at: new Date().toISOString(),
          record_hour: original.record_hour,
          record_date: original.record_date,
          metric_key: original.metric_key,
          category: original.category,
          sub_category: original.sub_category,
          value_numeric: finalNumeric,
          value_rating: finalRating,
          visual_tag: finalVisualTag,
          emotion_tag: finalEmotionTag,
          memo: original.memo ?? undefined,
          data_source: 'manual',
          verification_status: 'human_verified',
          source_metadata: {
            ...(original.source_metadata ?? {}),
            override_of: observationId,
          },
          created_by: userId,
        })
        .select('*')
        .single(),
      REQUEST_TIMEOUT_MS,
      '寫入人工確認紀錄逾時',
    );

    if (insertError) throw insertError;
    if (!verified) throw new Error('人工確認紀錄建立失敗');

    const { error: auditError } = await withTimeout(
      supabase.from('behavior_override').insert({
        pet_id: petId,
        observation_id: observationId,
        override_observation_id: verified.id,
        metric_key: original.metric_key,
        record_hour: original.record_hour,
        original_value: originalValue,
        override_value: overrideValue,
        override_reason: overrideReason ?? '飼主人工確認',
        overridden_by: userId,
      }),
      REQUEST_TIMEOUT_MS,
      '寫入覆寫審計逾時',
    );

    if (auditError) throw auditError;

    await runBehaviorDataPipeline(supabase, petId, original.record_date);

    return verified;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法完成人工確認覆寫'));
  }
}
