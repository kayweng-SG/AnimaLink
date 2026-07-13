import type { SupabaseClient } from '@supabase/supabase-js';
import {
  derivePetMbtiFromCBarq,
  toPetMbtiDimensionScores,
} from '@/lib/assessment/derivePetMbtiType';
import type { CBarqAssessmentResultPayload } from '@/lib/cBarqScoring';
import { mapCBarqToRadarDimensions } from '@/lib/mapCBarqToRadar';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import { getSupabaseClientOrThrow } from '@/lib/supabaseClient';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 15_000;

export type AssessmentAnswerInput = {
  questionId: string;
  questionFramework?: string;
  responseValue: number;
};

export type SaveAssessmentCompletionParams = {
  assessmentId: string;
  sessionId: string;
  petId: string;
  scores: CBarqAssessmentResultPayload;
  responses: AssessmentAnswerInput[];
};

/**
 * 問卷完成後一次性寫入：
 * - assessment_response 逐題紀錄
 * - assessment_record 計分快照
 * - assessment_session 標記完成
 * - pet_mbti_profile 當前有效性格標籤
 */
export async function saveAssessmentCompletion(
  params: SaveAssessmentCompletionParams,
  supabase: SupabaseClient<Database> = getSupabaseClientOrThrow(),
): Promise<{ mbtiType: string }> {
  const { assessmentId, sessionId, petId, scores, responses } = params;

  try {
    const radar = mapCBarqToRadarDimensions(scores.dimensions);
    const derivation = derivePetMbtiFromCBarq(scores.dimensions);
    const mbtiType = derivation.mbtiType;
    const dimensionScores = toPetMbtiDimensionScores(derivation, radar);
    const completedAt = new Date().toISOString();

    const responseRows = responses.map((r) => ({
      session_id: sessionId,
      question_id: r.questionId,
      question_framework: r.questionFramework ?? 'C-BARQ',
      response_value: r.responseValue,
    }));

    if (responseRows.length > 0) {
      const { error: responseError } = await withTimeout(
        supabase.from('assessment_response').upsert(responseRows, {
          onConflict: 'session_id,question_id',
        }),
        REQUEST_TIMEOUT_MS,
        '儲存逐題作答逾時',
      );
      if (responseError) throw responseError;
    }

    const updateRow = {
      ...scores.db_columns,
      test_date: completedAt,
      assessment_result: scores,
      score_sociability: radar.sociability,
      score_trainability: radar.trainability,
      score_energy: radar.energy,
      score_alertness: radar.alertness,
      score_anxiety: radar.anxiety,
      pet_mbti_type: mbtiType,
      ai_report_status: 'pending' as const,
    };

    const { error: recordError } = await withTimeout(
      supabase.from('assessment_record').update(updateRow).eq('id', assessmentId),
      REQUEST_TIMEOUT_MS,
      '儲存分數逾時',
    );
    if (recordError) throw recordError;

    const { error: sessionError } = await withTimeout(
      supabase
        .from('assessment_session')
        .update({ status: 'completed', completed_at: completedAt })
        .eq('id', sessionId),
      REQUEST_TIMEOUT_MS,
      '更新測驗會話逾時',
    );
    if (sessionError) throw sessionError;

    const { error: retireError } = await withTimeout(
      supabase
        .from('pet_mbti_profile')
        .update({ effective_to: completedAt })
        .eq('pet_id', petId)
        .is('effective_to', null),
      REQUEST_TIMEOUT_MS,
      '更新舊版 PET-MBTI 逾時',
    );
    if (retireError) throw retireError;

    const { error: profileError } = await withTimeout(
      supabase.from('pet_mbti_profile').insert({
        pet_id: petId,
        mbti_type: mbtiType,
        dimension_scores: dimensionScores,
        derived_from_session_id: sessionId,
        effective_from: completedAt,
      }),
      REQUEST_TIMEOUT_MS,
      '儲存 PET-MBTI 逾時',
    );
    if (profileError) throw profileError;

    return { mbtiType };
  } catch (error) {
    throw new Error(`無法儲存測驗結果：${getErrorMessage(error)}`);
  }
}

/** @deprecated 請改用 saveAssessmentCompletion */
export async function saveAssessmentScores(
  assessmentId: string,
  scores: CBarqAssessmentResultPayload,
  supabase: SupabaseClient<Database> = getSupabaseClientOrThrow(),
): Promise<void> {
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
    throw new Error(`無法儲存測驗分數：${getErrorMessage(error)}`);
  }
}
