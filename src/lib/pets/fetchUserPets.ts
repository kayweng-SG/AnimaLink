import type { SupabaseClient } from '@supabase/supabase-js';
import { isPetActive } from '@/lib/pets/petLifecycleTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { logger } from '@/lib/logger';
import type { Database, PetRow } from '@/types/database';

type BindingWithPet = {
  pet_id: string;
  role: string;
  caregiver_title: string | null;
  pet_profile: {
    id: string;
    name: string;
    breed_name_zh: string | null;
    birth_date: string | null;
    avatar_url: string | null;
    user_id: string | null;
    delete_date: string | null;
    lifecycle_status?: string | null;
    closed_at?: string | null;
    closed_reason?: string | null;
    closed_reason_note?: string | null;
  } | null;
};

/** DB snake_case → 應用層 PetRow camelCase */
function mapBindingToPetRow(binding: BindingWithPet): PetRow | null {
  const profile = binding.pet_profile;
  if (!profile || profile.delete_date) return null;

  return {
    id: profile.id,
    name: profile.name,
    breedNameZh: profile.breed_name_zh,
    birthDate: profile.birth_date,
    avatarUrl: profile.avatar_url,
    primaryUserId: profile.user_id,
    bindingRole: binding.role,
    caregiverTitle: binding.caregiver_title,
    lifecycleStatus: profile.lifecycle_status ?? 'active',
    closedAt: profile.closed_at ?? null,
    closedReason: profile.closed_reason ?? null,
    closedReasonNote: profile.closed_reason_note ?? null,
  };
}

/**
 * 讀取目前帳號已綁定的所有寵物（含已關閉；不含已歸檔 delete_date）。
 */
export async function fetchUserPets(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<PetRow[]> {
  try {
    const { data, error } = await supabase
      .from('pet_user_binding')
      .select(
        'pet_id, role, caregiver_title, pet_profile ( id, name, breed_name_zh, birth_date, avatar_url, user_id, delete_date, lifecycle_status, closed_at, closed_reason, closed_reason_note )',
      )
      .eq('user_id', userId)
      .is('delete_date', null)
      .order('create_date', { ascending: true });

    if (error) throw error;

    const pets: PetRow[] = [];
    for (const row of (data ?? []) as unknown as BindingWithPet[]) {
      const pet = mapBindingToPetRow(row);
      if (pet) pets.push(pet);
    }
    return pets;
  } catch (error) {
    logger.error('fetchUserPets failed', error, { userId });
    throw new Error(getErrorMessage(error, '無法載入寵物列表'));
  }
}

export function filterActivePets(pets: PetRow[]): PetRow[] {
  return pets.filter((pet) => isPetActive(pet));
}

export function filterClosedPets(pets: PetRow[]): PetRow[] {
  return pets.filter((pet) => !isPetActive(pet));
}

export function resolveActivePet(
  pets: PetRow[],
  preferredPetId?: string | null,
): PetRow | null {
  const activePets = filterActivePets(pets);
  if (activePets.length === 0) return null;

  if (preferredPetId) {
    const match = activePets.find((p) => p.id === preferredPetId);
    if (match) return match;
  }

  return activePets[0] ?? null;
}

export function findPetById(pets: PetRow[], petId: string): PetRow | undefined {
  return pets.find((pet) => pet.id === petId);
}
