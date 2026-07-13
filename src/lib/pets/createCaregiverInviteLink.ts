import type { SupabaseClient } from '@supabase/supabase-js';
import type { CaregiverInviteLinkResult } from '@/lib/pets/caregiverInviteTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

type CreateInviteRpcResult = {
  status: 'ok' | 'error';
  message?: string;
  invite_token?: string;
  expires_at?: string;
};

export async function createCaregiverInviteLink(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<CaregiverInviteLinkResult> {
  try {
    const { data, error } = await withTimeout(
      supabase.rpc('create_pet_caregiver_invite', { p_pet_id: petId }),
      REQUEST_TIMEOUT_MS,
      '產生邀請連結逾時',
    );

    if (error) {
      const msg = getErrorMessage(error);
      if (msg.includes('Could not find the function')) {
        throw new Error(
          '邀請連結功能尚未啟用：請在 Supabase SQL Editor 執行 migration「20260703120000_caregiver_invite_link.sql」',
        );
      }
      throw error;
    }

    const result = data as CreateInviteRpcResult | null;
    if (!result || result.status === 'error' || !result.invite_token || !result.expires_at) {
      throw new Error(result?.message ?? '無法產生邀請連結');
    }

    const inviteUrl = `${window.location.origin}/invite/${result.invite_token}`;

    return {
      inviteToken: result.invite_token,
      inviteUrl,
      expiresAt: result.expires_at,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法產生邀請連結'));
  }
}
