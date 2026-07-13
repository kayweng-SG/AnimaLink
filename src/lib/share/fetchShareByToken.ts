import type { SupabaseClient } from '@supabase/supabase-js';
import { getClientAccessorHash } from '@shared/accessorHash';
import type { ShareSnapshotPayload } from '@/lib/share/shareTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type ShareViewResult =
  | {
      status: 'ok';
      expiresAt: string;
      payload: ShareSnapshotPayload;
    }
  | {
      status: 'error';
      message: string;
    };

function isShareSnapshotEdgeConfigured(): boolean {
  const url = import.meta.env.VITE_SHARE_SNAPSHOT_URL;
  return typeof url === 'string' && url.length > 0;
}

function parseShareSnapshotResult(data: {
  status?: string;
  message?: string;
  expires_at?: string;
  payload?: ShareSnapshotPayload;
}): ShareViewResult {
  if (data.status !== 'ok' || !data.payload) {
    return {
      status: 'error',
      message: data.message ?? '分享連結已失效或不存在',
    };
  }

  return {
    status: 'ok',
    expiresAt: data.expires_at ?? '',
    payload: data.payload,
  };
}

async function fetchShareViaEdge(token: string): Promise<ShareViewResult> {
  const url = import.meta.env.VITE_SHARE_SNAPSHOT_URL!;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(typeof anonKey === 'string' && anonKey.length > 0
        ? { apikey: anonKey }
        : {}),
    },
    body: JSON.stringify({ token }),
  });

  const data = (await response.json()) as {
    status?: string;
    message?: string;
    expires_at?: string;
    payload?: ShareSnapshotPayload;
  };

  if (!response.ok && data.status !== 'error') {
    throw new Error(data.message ?? `分享服務回應異常（${response.status}）`);
  }

  return parseShareSnapshotResult(data);
}

async function fetchShareViaRpc(
  supabase: SupabaseClient<Database>,
  token: string,
): Promise<ShareViewResult> {
  const accessorHash = await getClientAccessorHash();
  const { data, error } = await withTimeout(
    supabase.rpc('get_share_snapshot', {
      p_token: token,
      p_accessor_hash: accessorHash,
    }),
    REQUEST_TIMEOUT_MS,
    '讀取分享內容逾時',
  );

  if (error) throw error;
  return parseShareSnapshotResult(
    (data ?? {}) as {
      status?: string;
      message?: string;
      expires_at?: string;
      payload?: ShareSnapshotPayload;
    },
  );
}

export async function fetchShareByToken(
  supabase: SupabaseClient<Database>,
  token: string,
): Promise<ShareViewResult> {
  try {
    if (isShareSnapshotEdgeConfigured()) {
      return await fetchShareViaEdge(token);
    }
    return await fetchShareViaRpc(supabase, token);
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取分享內容'));
  }
}
