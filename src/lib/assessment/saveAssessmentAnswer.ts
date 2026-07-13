import type { SupabaseClient } from '@supabase/supabase-js';
import type { AssessmentAnswerInput } from '@/lib/saveAssessmentScores';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * 逐題 upsert 作答（支援測驗中斷後續答）。
 */
export async function saveAssessmentAnswer(
  supabase: SupabaseClient<Database>,
  sessionId: string,
  answer: AssessmentAnswerInput,
): Promise<void> {
  try {
    const { error } = await withTimeout(
      supabase.from('assessment_response').upsert(
        {
          session_id: sessionId,
          question_id: answer.questionId,
          question_framework: answer.questionFramework ?? 'C-BARQ',
          response_value: answer.responseValue,
          answered_at: new Date().toISOString(),
        },
        { onConflict: 'session_id,question_id' },
      ),
      REQUEST_TIMEOUT_MS,
      '儲存作答逾時',
    );

    if (error) throw error;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法儲存作答進度'));
  }
}
