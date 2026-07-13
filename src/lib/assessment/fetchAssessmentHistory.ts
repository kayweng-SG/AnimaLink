import type { SupabaseClient } from '@supabase/supabase-js';
import type { AssessmentHistoryItem } from '@/lib/assessment/assessmentHistoryTypes';
import {
  isCompletedAssessmentRecord,
  resolveCompletedAt,
  resolveRadarFromRecord,
} from '@/lib/assessment/resolveAssessmentRecord';
import { getPetMbtiProfile } from '@/data/petMbtiMatrix';
import { computeVitalityIndex } from '@/lib/mapCBarqToRadar';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type {
  AssessmentRecordRow,
  AssessmentSessionRow,
  Database,
} from '@/types/database';

const REQUEST_TIMEOUT_MS = 15_000;

function mapRecordToHistoryItem(
  row: AssessmentRecordRow,
  session: AssessmentSessionRow | null,
  responseCount: number,
): AssessmentHistoryItem {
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
    responseCount,
    hasFullResult: Boolean(row.assessment_result),
  };
}

export async function fetchAssessmentHistory(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<AssessmentHistoryItem[]> {
  try {
    const result = await withTimeout(
      supabase
        .from('assessment_record')
        .select('*')
        .eq('pet_id', petId)
        .is('delete_date', null)
        .order('test_date', { ascending: false }),
      REQUEST_TIMEOUT_MS,
      '讀取測驗紀錄逾時',
    );

    if (result.error) throw result.error;

    const completed = (result.data ?? []).filter(isCompletedAssessmentRecord);
    if (completed.length === 0) return [];

    const sessionIds = completed
      .map((row) => row.session_id)
      .filter((id): id is string => Boolean(id));

    const sessionMap = new Map<string, AssessmentSessionRow>();
    if (sessionIds.length > 0) {
      const sessionsResult = await withTimeout(
        supabase.from('assessment_session').select('*').in('id', sessionIds),
        REQUEST_TIMEOUT_MS,
        '讀取測驗會話逾時',
      );
      if (sessionsResult.error) throw sessionsResult.error;
      for (const session of sessionsResult.data ?? []) {
        sessionMap.set(session.id, session);
      }
    }

    const responseCounts = new Map<string, number>();
    if (sessionIds.length > 0) {
      const responsesResult = await withTimeout(
        supabase
          .from('assessment_response')
          .select('session_id')
          .in('session_id', sessionIds),
        REQUEST_TIMEOUT_MS,
        '讀取作答數量逾時',
      );
      if (responsesResult.error) throw responsesResult.error;

      for (const row of responsesResult.data ?? []) {
        responseCounts.set(
          row.session_id,
          (responseCounts.get(row.session_id) ?? 0) + 1,
        );
      }
    }

    return completed.map((row) =>
      mapRecordToHistoryItem(
        row,
        row.session_id ? (sessionMap.get(row.session_id) ?? null) : null,
        row.session_id ? (responseCounts.get(row.session_id) ?? 0) : 0,
      ),
    );
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法載入測驗紀錄列表'));
  }
}
