import type { SupabaseClient } from '@supabase/supabase-js';
import type { PetCloseReason } from '@/lib/pets/petLifecycleTypes';
import type { PetCaregiverRpcResult } from '@/lib/pets/petCaregiverTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export async function closePetProfile(
  supabase: SupabaseClient<Database>,
  petId: string,
  reason: PetCloseReason,
  note?: string,
): Promise<PetCaregiverRpcResult> {
  try {
    const { data, error } = await withTimeout(
      supabase.rpc('close_pet_profile', {
        p_pet_id: petId,
        p_reason: reason,
        p_note: note?.trim() || null,
      }),
      REQUEST_TIMEOUT_MS,
      '關閉寵物逾時',
    );

    if (error) throw error;

    const result = data as PetCaregiverRpcResult | null;
    if (!result || result.status === 'error') {
      throw new Error(result?.message ?? '關閉失敗');
    }

    return result;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法關閉寵物檔案'));
  }
}
