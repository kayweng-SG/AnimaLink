import type { SupabaseClient } from '@supabase/supabase-js';
import { buildShareSnapshot } from '@/lib/share/buildShareSnapshot';
import { generateShareToken } from '@/lib/share/generateShareToken';
import type { CreateShareLinkResult, ShareScope } from '@/lib/share/shareTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database, PetProfileRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 15_000;
const SHARE_TTL_MS = 48 * 60 * 60 * 1000;

export async function createShareLink(
  supabase: SupabaseClient<Database>,
  params: {
    pet: PetProfileRow;
    userId: string;
    scope: ShareScope;
    ownerDisplayName?: string | null;
  },
): Promise<CreateShareLinkResult> {
  const { pet, userId, scope, ownerDisplayName } = params;

  try {
    const shareToken = generateShareToken();
    const expiresAt = new Date(Date.now() + SHARE_TTL_MS).toISOString();
    const payload = await buildShareSnapshot(
      supabase,
      pet,
      scope,
      ownerDisplayName,
    );

    const { data: link, error: linkError } = await withTimeout(
      supabase
        .from('share_link')
        .insert({
          pet_id: pet.id,
          share_token: shareToken,
          expires_at: expiresAt,
          scope: scope as unknown as Record<string, unknown>,
          created_by: userId,
        })
        .select('id, share_token, expires_at')
        .single(),
      REQUEST_TIMEOUT_MS,
      '建立分享連結逾時',
    );

    if (linkError) {
      if (linkError.message.includes('分享連結建立過於頻繁')) {
        throw new Error('分享連結建立過於頻繁，請 24 小時後再試');
      }
      if (linkError.message.includes('電子郵件驗證')) {
        throw new Error('請先完成電子郵件驗證後再建立分享連結');
      }
      throw linkError;
    }
    if (!link) throw new Error('分享連結建立失敗');

    const { error: snapshotError } = await withTimeout(
      supabase.from('share_snapshot').insert({
        share_link_id: link.id,
        payload,
      }),
      REQUEST_TIMEOUT_MS,
      '寫入分享快照逾時',
    );

    if (snapshotError) throw snapshotError;

    const shareUrl = `${window.location.origin}/share/${link.share_token}`;

    return {
      shareToken: link.share_token,
      expiresAt: link.expires_at,
      shareUrl,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法建立限時分享連結'));
  }
}
