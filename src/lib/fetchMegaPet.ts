import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { logger } from '@/lib/logger';
import {
  fetchUserPets,
  resolveActivePet,
} from '@/lib/pets/fetchUserPets';
import { getStoredActivePetId } from '@/lib/pets/activePetStorage';
import type { Database, PetProfileRow, PetRow } from '@/types/database';

export { getErrorMessage };
export const MEGA_PET_NAME = 'Mega';

function mapPetProfileToPetRow(
  row: Pick<PetProfileRow, 'id' | 'user_id' | 'name' | 'breed_name_zh'>,
): PetRow {
  return {
    id: row.id,
    name: row.name,
    breedNameZh: row.breed_name_zh,
    primaryUserId: row.user_id,
  };
}

/**
 * 讀取目前帳號的「作用中」寵物。
 * 優先順序：localStorage 已選寵物 → 名為 Mega → 第一隻綁定寵物。
 */
export async function fetchActivePet(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<PetRow> {
  try {
    const pets = await fetchUserPets(supabase, userId);

    if (pets.length === 0) {
      throw new Error('您的帳號尚未綁定任何寵物，請至註冊或寵物檔案新增。');
    }

    const storedId = getStoredActivePetId();
    const fromStorage = resolveActivePet(pets, storedId);
    if (fromStorage) return fromStorage;

    const mega = pets.find((p) => p.name === MEGA_PET_NAME);
    if (mega) return mega;

    return pets[0];
  } catch (error) {
    logger.error('fetchActivePet failed', error, { userId });
    throw new Error(getErrorMessage(error, '無法載入作用中寵物'));
  }
}

/**
 * @deprecated 請改用 fetchActivePet 或 fetchUserPets
 */
export async function fetchMegaPet(
  supabase: SupabaseClient<Database>,
  ownerId?: string | null,
): Promise<PetRow> {
  try {
    if (ownerId) {
      return fetchActivePet(supabase, ownerId);
    }

    const { data: profileRows, error: profileError } = await supabase
      .from('pet_profile')
      .select('id, user_id, name, breed_name_zh')
      .eq('name', MEGA_PET_NAME)
      .limit(1);

    if (profileError) {
      throw new Error(`無法讀取基準案例：${profileError.message}`);
    }

    const profilePet = profileRows?.[0];
    if (!profilePet) {
      throw new Error(
        `找不到名為「${MEGA_PET_NAME}」的寵物。請在 Supabase 建立基準測試資料。`,
      );
    }

    return mapPetProfileToPetRow(profilePet);
  } catch (error) {
    logger.error('fetchMegaPet failed', error, { ownerId });
    throw new Error(getErrorMessage(error, '無法載入基準寵物 Mega'));
  }
}
