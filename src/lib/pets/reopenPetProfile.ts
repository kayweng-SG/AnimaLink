import type { SupabaseClient } from '@supabase/supabase-js';
import type { PetCaregiverRpcResult } from '@/lib/pets/petCaregiverTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export async function reopenPetProfile(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<PetCaregiverRpcResult> {
  try {
    const { data, error } = await withTimeout(
      supabase.rpc('reopen_pet_profile', {
        p_pet_id: petId,
      }),
      REQUEST_TIMEOUT_MS,
      '重新開啟寵物逾時',
    );

    if (error) throw error;

    const result = data as PetCaregiverRpcResult | null;
    if (!result || result.status === 'error') {
      throw new Error(result?.message ?? '重新開啟失敗');
    }

    return result;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法重新開啟寵物檔案'));
  }
}
