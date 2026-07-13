import type { SupabaseClient } from '@supabase/supabase-js';
import type { PendingCaregiverInvite } from '@/lib/pets/caregiverInviteTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

type ListInvitesRpcResult = {
  status: 'ok' | 'error';
  message?: string;
  invites?: Array<{
    id: string;
    invite_token: string;
    expires_at: string;
    create_date: string;
    is_expired: boolean;
  }>;
};

export async function fetchPendingCaregiverInvites(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<PendingCaregiverInvite[]> {
  try {
    const { data, error } = await withTimeout(
      supabase.rpc('list_pet_caregiver_invites', { p_pet_id: petId }),
      REQUEST_TIMEOUT_MS,
      '讀取邀請列表逾時',
    );

    if (error) {
      const msg = getErrorMessage(error);
      if (msg.includes('Could not find the function')) {
        return [];
      }
      throw error;
    }

    const result = data as unknown as ListInvitesRpcResult | null;
    if (!result || result.status === 'error' || !result.invites) {
      if (result?.status === 'error') return [];
      return [];
    }

    return result.invites.map((invite) => ({
      id: invite.id,
      inviteToken: invite.invite_token,
      expiresAt: invite.expires_at,
      createDate: invite.create_date,
      isExpired: invite.is_expired,
    }));
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取待處理邀請'));
  }
}
