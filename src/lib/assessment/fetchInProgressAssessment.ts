import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type {
  AssessmentRecordRow,
  AssessmentResponseRow,
  AssessmentSessionRow,
  Database,
} from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type InProgressAssessment = {
  session: AssessmentSessionRow;
  record: AssessmentRecordRow;
  responses: AssessmentResponseRow[];
  answeredCount: number;
};

export async function fetchInProgressAssessment(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<InProgressAssessment | null> {
  try {
    const sessionResult = await withTimeout(
      supabase
        .from('assessment_session')
        .select('*')
        .eq('pet_id', petId)
        .eq('status', 'in_progress')
        .is('delete_date', null)
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      REQUEST_TIMEOUT_MS,
      '讀取進行中測驗逾時',
    );

    if (sessionResult.error) throw sessionResult.error;
    if (!sessionResult.data) return null;

    const session = sessionResult.data;

    const [recordResult, responsesResult] = await Promise.all([
      withTimeout(
        supabase
          .from('assessment_record')
          .select('*')
          .eq('session_id', session.id)
          .is('delete_date', null)
          .maybeSingle(),
        REQUEST_TIMEOUT_MS,
        '讀取測驗紀錄逾時',
      ),
      withTimeout(
        supabase
          .from('assessment_response')
          .select('*')
          .eq('session_id', session.id)
          .order('answered_at', { ascending: true }),
        REQUEST_TIMEOUT_MS,
        '讀取作答紀錄逾時',
      ),
    ]);

    if (recordResult.error) throw recordResult.error;
    if (responsesResult.error) throw responsesResult.error;
    if (!recordResult.data) return null;

    const responses = responsesResult.data ?? [];

    return {
      session,
      record: recordResult.data,
      responses,
      answeredCount: responses.length,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取進行中測驗'));
  }
}
