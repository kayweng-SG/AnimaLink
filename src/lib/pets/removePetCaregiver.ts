import type { SupabaseClient } from '@supabase/supabase-js';
import type { PetCaregiverRpcResult } from '@/lib/pets/petCaregiverTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export async function removePetCaregiver(
  supabase: SupabaseClient<Database>,
  petId: string,
  userId: string,
): Promise<PetCaregiverRpcResult> {
  try {
    const { data, error } = await withTimeout(
      supabase.rpc('remove_pet_caregiver', {
        p_pet_id: petId,
        p_user_id: userId,
      }),
      REQUEST_TIMEOUT_MS,
      '移除協同照顧者逾時',
    );

    if (error) throw error;

    const result = data as PetCaregiverRpcResult | null;
    if (!result || result.status === 'error') {
      throw new Error(result?.message ?? '移除失敗');
    }

    return result;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法移除協同照顧者'));
  }
}
