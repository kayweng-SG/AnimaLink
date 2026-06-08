import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/fetchMegaPet';
import { getSupabaseClientOrThrow } from '@/lib/supabaseClient';
import type { CBarqAssessmentResultPayload } from '@/lib/cBarqScoring';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<never>((_, reject) => {
      window.setTimeout(() => reject(new Error('儲存分數逾時，請稍後再試')), ms);
    }),
  ]);
}

/**
 * 問卷完成後，一次性將 C-BARQ 分數寫入 pet_mbti_assessments。
 * - 各維度整數欄位（strangeraggr, dogfear…）
 * - assessment_result JSON 完整備份
 */
export async function saveAssessmentScores(
  assessmentId: string,
  scores: CBarqAssessmentResultPayload,
  supabase: SupabaseClient<Database> = getSupabaseClientOrThrow(),
): Promise<void> {
  try {
    const updateRow = {
      ...scores.db_columns,
      assessment_result: scores,
    };

    const { error } = await withTimeout(
      supabase
        .from('pet_mbti_assessments')
        .update(updateRow)
        .eq('id', assessmentId),
      REQUEST_TIMEOUT_MS,
    );

    if (error) {
      throw error;
    }
  } catch (error) {
    throw new Error(`無法儲存測驗分數：${getErrorMessage(error)}`);
  }
}
