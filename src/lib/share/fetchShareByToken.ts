import type { SupabaseClient } from '@supabase/supabase-js';
import { getClientAccessorHash } from '@shared/accessorHash';
import type { ShareSnapshotPayload } from '@/lib/share/shareTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import { logger } from '@/lib/logger';
import { apiFail, apiOk, type ApiResponse } from '@/types/api';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type ShareViewData = {
  expiresAt: string;
  payload: ShareSnapshotPayload;
};

/** Prefer `fetchShareByTokenApi` (ApiResponse). Kept for ShareViewPage compatibility. */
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

function toShareViewResult(
  response: ApiResponse<ShareViewData>,
): ShareViewResult {
  if (response.success && response.data) {
    return {
      status: 'ok',
      expiresAt: response.data.expiresAt,
      payload: response.data.payload,
    };
  }
  return {
    status: 'error',
    message: response.error?.message ?? '分享連結已失效或不存在',
  };
}

/**
 * 解析 Edge／RPC 回傳：支援標準 ApiResponse 與舊式 `{ status, payload }`。
 */
function parseShareSnapshotPayload(raw: unknown): ApiResponse<ShareViewData> {
  if (!raw || typeof raw !== 'object') {
    return apiFail('分享連結已失效或不存在', 'SHARE_INVALID');
  }

  const data = raw as Record<string, unknown>;

  // 標準 ApiResponse
  if (typeof data.success === 'boolean') {
    if (
      data.success &&
      data.data &&
      typeof data.data === 'object' &&
      data.data !== null
    ) {
      const inner = data.data as Record<string, unknown>;
      const payload = (inner.payload ?? inner) as ShareSnapshotPayload;
      const expiresAt = String(
        inner.expiresAt ?? inner.expires_at ?? '',
      );
      if (payload && typeof payload === 'object' && 'version' in payload) {
        return apiOk({ expiresAt, payload });
      }
    }
    const err = data.error as { message?: string; code?: string | number } | null;
    return apiFail(
      err?.message ?? '分享連結已失效或不存在',
      err?.code ?? 'SHARE_ERROR',
    );
  }

  // 舊式 RPC / Edge：{ status, payload, expires_at, message }
  if (data.status === 'ok' && data.payload) {
    return apiOk({
      expiresAt: String(data.expires_at ?? data.expiresAt ?? ''),
      payload: data.payload as ShareSnapshotPayload,
    });
  }

  return apiFail(
    typeof data.message === 'string'
      ? data.message
      : '分享連結已失效或不存在',
    'SHARE_INVALID',
  );
}

async function fetchShareViaEdge(
  token: string,
): Promise<ApiResponse<ShareViewData>> {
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

  const raw: unknown = await response.json();
  const parsed = parseShareSnapshotPayload(raw);

  if (!response.ok && parsed.success) {
    return apiFail(
      `分享服務回應異常（${response.status}）`,
      response.status,
    );
  }

  return parsed;
}

async function fetchShareViaRpc(
  supabase: SupabaseClient<Database>,
  token: string,
): Promise<ApiResponse<ShareViewData>> {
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
  return parseShareSnapshotPayload(data ?? {});
}

/** 標準 ApiResponse 形式 */
export async function fetchShareByTokenApi(
  supabase: SupabaseClient<Database>,
  token: string,
): Promise<ApiResponse<ShareViewData>> {
  try {
    if (isShareSnapshotEdgeConfigured()) {
      return await fetchShareViaEdge(token);
    }
    return await fetchShareViaRpc(supabase, token);
  } catch (error) {
    logger.error('fetchShareByTokenApi failed', error, { tokenPrefix: token.slice(0, 8) });
    return apiFail(getErrorMessage(error, '無法讀取分享內容'), 'SHARE_FETCH_FAILED');
  }
}

/** 相容舊呼叫端（ShareViewPage） */
export async function fetchShareByToken(
  supabase: SupabaseClient<Database>,
  token: string,
): Promise<ShareViewResult> {
  const response = await fetchShareByTokenApi(supabase, token);
  return toShareViewResult(response);
}
