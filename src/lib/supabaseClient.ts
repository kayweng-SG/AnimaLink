import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let client: SupabaseClient<Database> | null = null;

export function getSupabaseConfig() {
  return {
    url: supabaseUrl,
    anonKey: supabaseAnonKey,
    isConfigured: isSupabaseClientConfigured(),
  };
}

/** 單例 Supabase Client，供全站資料存取使用 */
export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (!isSupabaseClientConfigured()) {
    return null;
  }

  if (!client) {
    client = createClient<Database>(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }

  return client;
}

/** 取得 Client；若環境變數未設定則拋出明確錯誤 */
export function getSupabaseClientOrThrow(): SupabaseClient<Database> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error(
      'Supabase 尚未設定。請在 .env 設定 VITE_SUPABASE_URL 與 VITE_SUPABASE_ANON_KEY。',
    );
  }
  return supabase;
}

export function isSupabaseClientConfigured(): boolean {
  if (!supabaseUrl || !supabaseAnonKey) return false;
  if (supabaseUrl.includes('your-project') || supabaseAnonKey === 'your-anon-key') {
    return false;
  }
  try {
    const parsed = new URL(supabaseUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export type { SupabaseClient };
