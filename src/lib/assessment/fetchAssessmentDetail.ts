import type { SupabaseClient } from '@supabase/supabase-js';
import type { AssessmentDetail } from '@/lib/assessment/assessmentHistoryTypes';
import {
  mapResponsesToItems,
  resolveCBarqPayloadFromRecord,
  resolveCompletedAt,
  resolveRadarFromRecord,
} from '@/lib/assessment/resolveAssessmentRecord';
import { getPetMbtiProfile } from '@/data/petMbtiMatrix';
import { computeVitalityIndex } from '@/lib/mapCBarqToRadar';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { AssessmentSessionRow, Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 15_000;

export async function fetchAssessmentDetail(
  supabase: SupabaseClient<Database>,
  assessmentId: string,
): Promise<AssessmentDetail | null> {
  try {
    const recordResult = await withTimeout(
      supabase
        .from('assessment_record')
        .select('*')
        .eq('id', assessmentId)
        .is('delete_date', null)
        .maybeSingle(),
      REQUEST_TIMEOUT_MS,
      '讀取測驗詳情逾時',
    );

    if (recordResult.error) throw recordResult.error;
    if (!recordResult.data) return null;

    const row = recordResult.data;
    let session: AssessmentSessionRow | null = null;
    let responses = [] as ReturnType<typeof mapResponsesToItems>;

    if (row.session_id) {
      const [sessionResult, responsesResult] = await Promise.all([
        withTimeout(
          supabase
            .from('assessment_session')
            .select('*')
            .eq('id', row.session_id)
            .maybeSingle(),
          REQUEST_TIMEOUT_MS,
          '讀取測驗會話逾時',
        ),
        withTimeout(
          supabase
            .from('assessment_response')
            .select('*')
            .eq('session_id', row.session_id)
            .order('answered_at', { ascending: true }),
          REQUEST_TIMEOUT_MS,
          '讀取作答明細逾時',
        ),
      ]);

      if (sessionResult.error) throw sessionResult.error;
      if (responsesResult.error) throw responsesResult.error;
      session = sessionResult.data;
      responses = mapResponsesToItems(responsesResult.data ?? []);
    }

    const radar = resolveRadarFromRecord(row);
    const profile = getPetMbtiProfile(row.pet_mbti_type);

    return {
      id: row.id,
      sessionId: row.session_id ?? null,
      petId: row.pet_id,
      completedAt: resolveCompletedAt(row, session
        ? {
            status: session.status ?? 'completed',
            completed_at: session.completed_at ?? null,
            started_at: session.started_at ?? null,
          }
        : null),
      framework: row.framework ?? 'C-BARQ',
      mbtiType: row.pet_mbti_type ?? null,
      mbtiTitleZh: profile?.titleZh ?? null,
      radar,
      vitalityIndex: radar ? computeVitalityIndex(radar) : null,
      responseCount: responses.length,
      hasFullResult: Boolean(row.assessment_result),
      assessmentResult: resolveCBarqPayloadFromRecord(row),
      responses,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法載入測驗詳情'));
  }
}

export async function fetchAssessmentDetailsForCompare(
  supabase: SupabaseClient<Database>,
  assessmentIds: string[],
): Promise<AssessmentDetail[]> {
  const uniqueIds = [...new Set(assessmentIds)].slice(0, 3);
  const details = await Promise.all(
    uniqueIds.map((id) => fetchAssessmentDetail(supabase, id)),
  );
  return details.filter((item): item is AssessmentDetail => item != null);
}
