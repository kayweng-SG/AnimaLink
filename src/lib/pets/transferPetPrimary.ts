import type { SupabaseClient } from '@supabase/supabase-js';
import type { PetCaregiverRpcResult } from '@/lib/pets/petCaregiverTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export async function transferPetPrimary(
  supabase: SupabaseClient<Database>,
  petId: string,
  newPrimaryUserId: string,
): Promise<PetCaregiverRpcResult> {
  try {
    const { data, error } = await withTimeout(
      supabase.rpc('transfer_pet_primary', {
        p_pet_id: petId,
        p_new_primary_user_id: newPrimaryUserId,
      }),
      REQUEST_TIMEOUT_MS,
      '轉移主要飼主逾時',
    );

    if (error) throw error;

    const result = data as PetCaregiverRpcResult | null;
    if (!result || result.status === 'error') {
      throw new Error(result?.message ?? '轉移失敗');
    }

    return result;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法轉移主要飼主'));
  }
}
