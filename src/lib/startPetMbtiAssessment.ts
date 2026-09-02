import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import { assertUserOwnsPet } from '@/lib/petOwnership';
import { getSupabaseClientOrThrow } from '@/lib/supabaseClient';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { logger } from '@/lib/logger';
import type { Database, PetRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type StartAssessmentResult = {
  assessmentId: string;
  sessionId: string;
  petId: string;
};

function mapRlsError(message: string): string {
  if (
    message.includes('permission denied') ||
    message.includes('42501') ||
    message.includes('row-level security')
  ) {
    return '權限不足：僅能為您綁定的寵物建立測驗紀錄（RLS）。';
  }
  return message;
}

/**
 * 建立 assessment_session + assessment_record，開始 PET-MBTI / C-BARQ 測驗。
 */
export async function startPetMbtiAssessment(
  pet: PetRow,
  supabase: SupabaseClient<Database> = getSupabaseClientOrThrow(),
): Promise<StartAssessmentResult> {
  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      throw new Error(getErrorMessage(sessionError));
    }

    const user = session?.user;
    if (!user) {
      throw new Error('請先登入後再開始測驗，以符合資料隱私與 RLS 政策。');
    }

    await assertUserOwnsPet(supabase, user, pet);

    const { data: assessmentSession, error: createSessionError } = await withTimeout(
      supabase
        .from('assessment_session')
        .insert({
          pet_id: pet.id,
          framework: 'C-BARQ',
          status: 'in_progress',
          created_by: user.id,
        })
        .select('id, pet_id')
        .single(),
      REQUEST_TIMEOUT_MS,
      '建立測驗會話逾時，請稍後再試',
    );

    if (createSessionError) {
      throw new Error(mapRlsError(getErrorMessage(createSessionError)));
    }

    if (!assessmentSession) {
      throw new Error('測驗會話建立失敗，請稍後再試。');
    }

    const { data: assessmentRecord, error: createRecordError } = await withTimeout(
      supabase
        .from('assessment_record')
        .insert({
          pet_id: pet.id,
          session_id: assessmentSession.id,
          framework: 'C-BARQ',
        })
        .select('id, pet_id')
        .single(),
      REQUEST_TIMEOUT_MS,
      '建立測驗紀錄逾時，請稍後再試',
    );

    if (createRecordError) {
      throw new Error(mapRlsError(getErrorMessage(createRecordError)));
    }

    if (!assessmentRecord) {
      throw new Error('測驗紀錄建立失敗，請稍後再試。');
    }

    trackEvent(AnalyticsEvents.ASSESSMENT_STARTED, {
      assessment_id: assessmentRecord.id,
      session_id: assessmentSession.id,
      pet_id: assessmentRecord.pet_id,
      pet_name: pet.name,
    });

    return {
      assessmentId: assessmentRecord.id,
      sessionId: assessmentSession.id,
      petId: assessmentRecord.pet_id,
    };
  } catch (error) {
    logger.error('startPetMbtiAssessment failed', error, { petId: pet.id });
    throw new Error(getErrorMessage(error, '無法開始測驗'));
  }
}
