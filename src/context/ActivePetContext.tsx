import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  clearStoredActivePetId,
  getStoredActivePetId,
  setStoredActivePetId,
} from '@/lib/pets/activePetStorage';
import {
  fetchUserPets,
  filterActivePets,
  filterClosedPets,
  resolveActivePet,
} from '@/lib/pets/fetchUserPets';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { PetRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

type ActivePetContextValue = {
  pets: PetRow[];
  activePets: PetRow[];
  closedPets: PetRow[];
  activePet: PetRow | null;
  setActivePetId: (petId: string) => void;
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

const ActivePetContext = createContext<ActivePetContextValue | null>(null);

export function ActivePetProvider({ children }: { children: ReactNode }) {
  const { user, supabase } = useAuth();
  const [pets, setPets] = useState<PetRow[]>([]);
  const [activePetId, setActivePetIdState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPets = useCallback(async () => {
    if (!supabase || !user) {
      setPets([]);
      setActivePetIdState(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const list = await withTimeout(
        fetchUserPets(supabase, user.id),
        REQUEST_TIMEOUT_MS,
        '載入寵物列表逾時',
      );
      setPets(list);

      const storedId = getStoredActivePetId();
      const active = resolveActivePet(list, storedId);
      if (active) {
        setActivePetIdState(active.id);
        setStoredActivePetId(active.id);
      } else {
        setActivePetIdState(null);
        clearStoredActivePetId();
      }
    } catch (err) {
      setPets([]);
      setActivePetIdState(null);
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [supabase, user]);

  useEffect(() => {
    void loadPets();
  }, [loadPets]);

  const setActivePetId = useCallback(
    (petId: string) => {
      const target = pets.find((pet) => pet.id === petId);
      if (!target || target.lifecycleStatus === 'closed') return;
      setActivePetIdState(petId);
      setStoredActivePetId(petId);
    },
    [pets],
  );

  const activePets = useMemo(() => filterActivePets(pets), [pets]);
  const closedPets = useMemo(() => filterClosedPets(pets), [pets]);

  const activePet = useMemo(
    () => resolveActivePet(pets, activePetId),
    [pets, activePetId],
  );

  const value = useMemo(
    () => ({
      pets,
      activePets,
      closedPets,
      activePet,
      setActivePetId,
      isLoading,
      error,
      reload: loadPets,
    }),
    [
      pets,
      activePets,
      closedPets,
      activePet,
      setActivePetId,
      isLoading,
      error,
      loadPets,
    ],
  );

  return (
    <ActivePetContext.Provider value={value}>{children}</ActivePetContext.Provider>
  );
}

export function useActivePet(): ActivePetContextValue {
  const ctx = useContext(ActivePetContext);
  if (!ctx) {
    throw new Error('useActivePet 必須在 ActivePetProvider 內使用');
  }
  return ctx;
}
