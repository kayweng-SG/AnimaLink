import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

type RevokeInviteRpcResult = {
  status: 'ok' | 'error';
  message?: string;
};

export async function revokeCaregiverInvite(
  supabase: SupabaseClient<Database>,
  inviteId: string,
): Promise<string> {
  try {
    const { data, error } = await withTimeout(
      supabase.rpc('revoke_pet_caregiver_invite', { p_invite_id: inviteId }),
      REQUEST_TIMEOUT_MS,
      '撤銷邀請逾時',
    );

    if (error) throw error;

    const result = data as unknown as RevokeInviteRpcResult | null;
    if (!result || result.status === 'error') {
      throw new Error(result?.message ?? '無法撤銷邀請');
    }

    return result.message ?? '已撤銷邀請連結';
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法撤銷邀請'));
  }
}
