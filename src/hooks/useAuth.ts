import { useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/lib/supabaseClient';
import { logger } from '@/lib/logger';
import { withTimeout } from '@/lib/utils/withTimeout';

const SESSION_TIMEOUT_MS = 8_000;

export function useAuth() {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      setUser(null);
      setAuthError(null);
      setIsLoading(false);
      return;
    }

    let mounted = true;

    const finish = (nextUser: User | null, errorMessage: string | null = null) => {
      if (!mounted) return;
      setUser(nextUser);
      setAuthError(errorMessage);
      setIsLoading(false);
    };

    void (async () => {
      try {
        const { data, error } = await withTimeout(
          supabase.auth.getSession(),
          SESSION_TIMEOUT_MS,
          '登入狀態檢查逾時，請確認網路或 Supabase 設定',
        );
        if (error) {
          logger.error('getSession returned error', error);
          finish(null, error.message);
          return;
        }
        finish(data.session?.user ?? null);
      } catch (error) {
        logger.error('getSession failed', error);
        finish(
          null,
          error instanceof Error
            ? error.message
            : '無法連線至認證服務，請稍後再試',
        );
      }
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setAuthError(null);
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  return { user, isLoading, authError, supabase, signOut };
}
