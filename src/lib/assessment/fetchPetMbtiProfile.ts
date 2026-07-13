import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database, PetMbtiProfileRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export async function fetchCurrentPetMbtiProfile(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<PetMbtiProfileRow | null> {
  try {
    const { data, error } = await withTimeout(
      supabase
        .from('pet_mbti_profile')
        .select('*')
        .eq('pet_id', petId)
        .is('effective_to', null)
        .order('effective_from', { ascending: false })
        .limit(1)
        .maybeSingle(),
      REQUEST_TIMEOUT_MS,
      '讀取 PET-MBTI 逾時',
    );

    if (error) throw error;
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取 PET-MBTI 檔案'));
  }
}
