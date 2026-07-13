import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { getNextPetInList } from '@/lib/pets/getNextPetInList';
import { filterActivePets } from '@/lib/pets/fetchUserPets';

export function useTrackingPet() {
  const { user, supabase } = useAuth();
  const { activePet, pets, setActivePetId, isLoading, error, reload } =
    useActivePet();

  const activePets = useMemo(() => filterActivePets(pets), [pets]);

  const selectPet = useCallback(
    (petId: string) => {
      if (petId === activePet?.id) return;
      setActivePetId(petId);
      trackEvent(AnalyticsEvents.PET_SWITCHED, {
        pet_id: petId,
        source: 'track_checkin',
      });
    },
    [activePet?.id, setActivePetId],
  );

  const getNextPet = useCallback(() => {
    if (!activePet) return null;
    return getNextPetInList(activePets, activePet.id);
  }, [activePet, activePets]);

  return {
    pet: activePet,
    pets,
    activePets,
    hasMultiplePets: activePets.length > 1,
    selectPet,
    getNextPet,
    isLoading,
    error,
    reload,
    supabase,
    user,
  };
}

/** 切換打卡寵物時清空表單，避免資料寫錯寵物 */
export function useResetOnPetChange(
  petId: string | undefined,
  resetForm: () => void,
) {
  const previousPetIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!petId) return;
    if (previousPetIdRef.current && previousPetIdRef.current !== petId) {
      resetForm();
    }
    previousPetIdRef.current = petId;
  }, [petId, resetForm]);
}
