import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import { assertUserOwnsPet } from '@/lib/petOwnership';
import { getSupabaseClientOrThrow } from '@/lib/supabaseClient';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import type { Database, PetRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type StartAssessmentResult = {
  assessmentId: string;
  petId: string;
};

function mapRlsError(message: string): string {
  if (
    message.includes('permission denied') ||
    message.includes('42501') ||
    message.includes('row-level security')
  ) {
    return '權限不足：僅能為您自己名下的寵物建立測驗紀錄（RLS）。';
  }
  return message;
}

/**
 * 在通過飼主驗證後，於 assessment_record 新增一筆紀錄。
 * 需已登入；RLS 應限制僅 pet 的 owner 可 insert。
 */
export async function startPetMbtiAssessment(
  pet: PetRow,
  supabase: SupabaseClient<Database> = getSupabaseClientOrThrow(),
): Promise<StartAssessmentResult> {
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

  const insertPromise = supabase
    .from('assessment_record')
    .insert({ pet_id: pet.id, framework: 'C-BARQ' })
    .select('id, pet_id')
    .single();

  const { data, error } = await withTimeout(
    insertPromise,
    REQUEST_TIMEOUT_MS,
    '建立測驗逾時，請稍後再試',
  );

  if (error) {
    throw new Error(mapRlsError(getErrorMessage(error)));
  }

  if (!data) {
    throw new Error('測驗紀錄建立失敗，請稍後再試。');
  }

  trackEvent(AnalyticsEvents.ASSESSMENT_STARTED, {
    assessment_id: data.id,
    pet_id: data.pet_id,
    pet_name: pet.name,
  });

  return {
    assessmentId: data.id,
    petId: data.pet_id,
  };
}
