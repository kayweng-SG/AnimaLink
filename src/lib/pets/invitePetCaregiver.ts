import type { SupabaseClient } from '@supabase/supabase-js';
import type { PetCaregiverRpcResult } from '@/lib/pets/petCaregiverTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export async function invitePetCaregiver(
  supabase: SupabaseClient<Database>,
  petId: string,
  email: string,
): Promise<PetCaregiverRpcResult> {
  try {
    const { data, error } = await withTimeout(
      supabase.rpc('invite_pet_caregiver', {
        p_pet_id: petId,
        p_email: email.trim(),
      }),
      REQUEST_TIMEOUT_MS,
      '邀請協同照顧者逾時',
    );

    if (error) throw error;

    const result = data as PetCaregiverRpcResult | null;
    if (!result || result.status === 'error') {
      throw new Error(result?.message ?? '邀請失敗');
    }

    return result;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法邀請協同照顧者'));
  }
}
