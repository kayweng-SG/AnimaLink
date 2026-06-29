import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { fetchMegaPet } from '@/lib/fetchMegaPet';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { PetRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 8_000;

export function useTrackingPet() {
  const { user, supabase } = useAuth();
  const [pet, setPet] = useState<PetRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPet = useCallback(async () => {
    if (!supabase || !user) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const data = await withTimeout(
        fetchMegaPet(supabase, user.id),
        REQUEST_TIMEOUT_MS,
        '載入寵物資料逾時',
      );
      setPet(data);
    } catch (err) {
      setPet(null);
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [supabase, user]);

  useEffect(() => {
    void loadPet();
  }, [loadPet]);

  return { pet, isLoading, error, reload: loadPet, supabase, user };
}
