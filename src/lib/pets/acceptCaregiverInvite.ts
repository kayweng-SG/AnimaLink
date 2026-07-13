import type { SupabaseClient } from '@supabase/supabase-js';
import type { CaregiverInviteAcceptResult } from '@/lib/pets/caregiverInviteTypes';
import { clearPendingCaregiverInvite } from '@/lib/pets/caregiverInviteStorage';
import { setStoredActivePetId } from '@/lib/pets/activePetStorage';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

type AcceptRpcResult = {
  status: 'ok' | 'error';
  message?: string;
  pet_id?: string;
  pet_name?: string;
};

export async function acceptCaregiverInvite(
  supabase: SupabaseClient<Database>,
  token: string,
): Promise<CaregiverInviteAcceptResult> {
  try {
    const { data, error } = await withTimeout(
      supabase.rpc('accept_pet_caregiver_invite', { p_token: token }),
      REQUEST_TIMEOUT_MS,
      '接受邀請逾時',
    );

    if (error) throw error;

    const result = data as AcceptRpcResult | null;
    if (!result || result.status === 'error' || !result.pet_id || !result.pet_name) {
      throw new Error(result?.message ?? '無法加入協同照顧');
    }

    setStoredActivePetId(result.pet_id);
    clearPendingCaregiverInvite();

    return {
      message: result.message ?? '已成功加入協同照顧',
      petId: result.pet_id,
      petName: result.pet_name,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法加入協同照顧'));
  }
}
