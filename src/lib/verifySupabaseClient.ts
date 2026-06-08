import type { SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseClientConfigured } from '@/lib/supabaseClient';

const REQUEST_TIMEOUT_MS = 8_000;

export type SupabaseClientStatus =
  | { state: 'checking' }
  | { state: 'ready' }
  | { state: 'error'; message: string };

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error('連線逾時，請稍後再試'));
    }, ms);

    promise
      .then((value) => {
        window.clearTimeout(timer);
        resolve(value);
      })
      .catch((error: unknown) => {
        window.clearTimeout(timer);
        reject(error instanceof Error ? error : new Error('無法連線至 Supabase'));
      });
  });
}

function assertClientShape(client: SupabaseClient): void {
  if (typeof client.auth?.getSession !== 'function') {
    throw new Error('Supabase Client 結構異常：缺少 auth 模組');
  }
  if (typeof client.from !== 'function') {
    throw new Error('Supabase Client 結構異常：缺少資料存取模組');
  }
}

/**
 * 驗證 Supabase Client 是否已正確建立且可連線。
 * 使用 auth.getSession 作為輕量健康檢查，不依賴特定資料列。
 */
export async function verifySupabaseClient(
  client: SupabaseClient | null,
): Promise<SupabaseClientStatus> {
  if (!isSupabaseClientConfigured()) {
    return {
      state: 'error',
      message: '缺少 VITE_SUPABASE_URL 或 VITE_SUPABASE_ANON_KEY 環境變數',
    };
  }

  if (!client) {
    return { state: 'error', message: 'Supabase Client 尚未建立' };
  }

  try {
    assertClientShape(client);

    const { error } = await withTimeout(client.auth.getSession(), REQUEST_TIMEOUT_MS);

    if (error) {
      return { state: 'error', message: error.message };
    }

    return { state: 'ready' };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Supabase Client 驗證失敗';
    return { state: 'error', message };
  }
}
