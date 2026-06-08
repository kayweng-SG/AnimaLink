import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/fetchMegaPet';
import { assertUserOwnsPet, resolvePetsTableId } from '@/lib/petOwnership';
import { getSupabaseClientOrThrow } from '@/lib/supabaseClient';
import { trackEvent } from '@/lib/analytics';
import type { Database, PetRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type StartAssessmentResult = {
  assessmentId: string;
  petId: string;
};

function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<never>((_, reject) => {
      window.setTimeout(() => reject(new Error('建立測驗逾時，請稍後再試')), ms);
    }),
  ]);
}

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
 * 在通過飼主驗證後，於 pet_mbti_assessments 新增一筆紀錄。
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
  const petsTableId = await resolvePetsTableId(supabase, user, pet);

  const insertPromise = supabase
    .from('pet_mbti_assessments')
    .insert({ pet_id: petsTableId })
    .select('id, pet_id')
    .single();

  const { data, error } = await withTimeout(insertPromise, REQUEST_TIMEOUT_MS);

  if (error) {
    throw new Error(mapRlsError(getErrorMessage(error)));
  }

  if (!data) {
    throw new Error('測驗紀錄建立失敗，請稍後再試。');
  }

  trackEvent('pet_mbti_assessment_started', {
    assessment_id: data.id,
    pet_id: data.pet_id,
    pet_name: pet.name,
  });

  return {
    assessmentId: data.id,
    petId: data.pet_id,
  };
}
