import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { CBarqAssessmentResultPayload } from '@/lib/cBarqScoring';
import {
  mapCBarqToRadarDimensions,
} from '@/lib/mapCBarqToRadar';
import { getSupabaseClientOrThrow } from '@/lib/supabaseClient';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * 問卷完成後，一次性將 C-BARQ 分數寫入 assessment_record。
 * - 各維度整數欄位（strangeraggr, dogfear…）
 * - assessment_result JSON 完整備份
 */
export async function saveAssessmentScores(
  assessmentId: string,
  scores: CBarqAssessmentResultPayload,
  supabase: SupabaseClient<Database> = getSupabaseClientOrThrow(),
): Promise<void> {
  try {
    const radar = mapCBarqToRadarDimensions(scores.dimensions);
    const updateRow = {
      ...scores.db_columns,
      assessment_result: scores,
      score_sociability: radar.sociability,
      score_trainability: radar.trainability,
      score_energy: radar.energy,
      score_alertness: radar.alertness,
      score_anxiety: radar.anxiety,
    };

    const { error } = await withTimeout(
      supabase.from('assessment_record').update(updateRow).eq('id', assessmentId),
      REQUEST_TIMEOUT_MS,
      '儲存分數逾時，請稍後再試',
    );

    if (error) {
      throw error;
    }
  } catch (error) {
    throw new Error(`無法儲存測驗分數：${getErrorMessage(error)}`);
  }
}
