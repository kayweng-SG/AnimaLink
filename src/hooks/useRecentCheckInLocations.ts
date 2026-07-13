import { useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useActivePet } from '@/context/ActivePetContext';
import { fetchRecentCheckInLocations } from '@/lib/tracking/fetchRecentCheckInLocations';
import { filterActivePets } from '@/lib/pets/fetchUserPets';
import {
  partitionRecentCheckInLocations,
  type RecentCheckInLocation,
} from '@/lib/tracking/aggregateRecentCheckInLocations';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { Database } from '@/types/database';

export function useRecentCheckInLocations(
  supabase: SupabaseClient<Database> | null | undefined,
  petId: string | undefined,
) {
  const { pets } = useActivePet();
  const householdPetIds = useMemo(
    () => filterActivePets(pets).map((pet) => pet.id),
    [pets],
  );
  const scopePetIds = householdPetIds.length > 0 ? householdPetIds : petId ? [petId] : [];

  const [recentLocations, setRecentLocations] = useState<RecentCheckInLocation[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(false);

  const { customLocations, presetLocations } = useMemo(
    () => partitionRecentCheckInLocations(recentLocations),
    [recentLocations],
  );

  useEffect(() => {
    if (!supabase || scopePetIds.length === 0) {
      setRecentLocations([]);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    void fetchRecentCheckInLocations(supabase, scopePetIds)
      .then((items) => {
        if (!cancelled) setRecentLocations(items);
      })
      .catch(() => {
        if (!cancelled) setRecentLocations([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [supabase, scopePetIds.join('|')]);

  return {
    recentLocations,
    customLocations,
    presetLocations,
    isLoadingRecentLocations: isLoading,
  };
}

export function getRecentLocationsLoadErrorMessage(error: unknown): string {
  return getErrorMessage(error, '無法載入常用地點');
}
