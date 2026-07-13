import type { SupabaseClient } from '@supabase/supabase-js';
import { getClientAccessorHash } from '@shared/accessorHash';
import type { CaregiverInvitePreview } from '@/lib/pets/caregiverInviteTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

type PreviewRpcResult = {
  status: 'ok' | 'error';
  message?: string;
  code?: string;
  pet_name?: string;
  inviter_email?: string;
  expires_at?: string;
};

export async function fetchCaregiverInvitePreview(
  supabase: SupabaseClient<Database>,
  token: string,
): Promise<CaregiverInvitePreview> {
  try {
    const accessorHash = await getClientAccessorHash();
    const { data, error } = await withTimeout(
      supabase.rpc('get_caregiver_invite_preview', {
        p_token: token,
        p_accessor_hash: accessorHash,
      }),
      REQUEST_TIMEOUT_MS,
      '讀取邀請資訊逾時',
    );

    if (error) throw error;

    const result = data as PreviewRpcResult | null;
    if (
      !result ||
      result.status === 'error' ||
      !result.pet_name ||
      !result.inviter_email ||
      !result.expires_at
    ) {
      throw new Error(result?.message ?? '邀請連結無效');
    }

    return {
      petName: result.pet_name,
      inviterEmail: result.inviter_email,
      expiresAt: result.expires_at,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取邀請連結'));
  }
}
