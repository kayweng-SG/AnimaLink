import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, PetRow } from '@/types/database';

export const MEGA_PET_NAME = 'Mega';

type PetProfileRow = {
  id: string;
  user_id: string;
  name: string;
};

export function getErrorMessage(error: unknown): string {
  let message = '無法載入寵物資料，請稍後再試';

  if (error instanceof Error) {
    message = error.message;
  } else if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    message = (error as { message: string }).message;
  }

  if (message.includes('Auth session missing')) {
    return '請先登入後再開始測驗，以符合 RLS 資料安全政策。';
  }

  return message;
}

function mapPetProfileToPetRow(row: PetProfileRow): PetRow {
  return {
    id: row.id,
    owner_id: row.user_id,
    name: row.name,
    source: 'pet_profile',
  };
}

async function fetchMegaForOwner(
  supabase: SupabaseClient<Database>,
  ownerId: string,
): Promise<PetRow> {
  const { data: petFromPets, error: petsError } = await supabase
    .from('pets')
    .select('id, owner_id, name, created_at')
    .eq('owner_id', ownerId)
    .eq('name', MEGA_PET_NAME)
    .maybeSingle();

  if (petsError) throw petsError;

  if (petFromPets) {
    return {
      ...petFromPets,
      source: 'pets',
      pets_table_id: petFromPets.id,
    };
  }

  const { data: profilePet, error: profileError } = await supabase
    .from('pet_profile')
    .select('id, user_id, name')
    .eq('user_id', ownerId)
    .eq('name', MEGA_PET_NAME)
    .maybeSingle();

  if (profileError) throw profileError;

  if (!profilePet) {
    throw new Error(
      `您的帳號尚無名為「${MEGA_PET_NAME}」的寵物。請在註冊時綁定，或至寵物檔案新增。`,
    );
  }

  return mapPetProfileToPetRow(profilePet);
}

/**
 * 讀取 Mega 寵物資料。
 * - 已登入：僅載入該飼主名下的 Mega（符合 RLS）。
 * - 未登入：載入公開基準案例供預覽（不可開始測驗）。
 */
export async function fetchMegaPet(
  supabase: SupabaseClient<Database>,
  ownerId?: string | null,
): Promise<PetRow> {
  if (ownerId) {
    return fetchMegaForOwner(supabase, ownerId);
  }

  const { data: petFromPets, error: petsError } = await supabase
    .from('pets')
    .select('id, owner_id, name, created_at')
    .eq('name', MEGA_PET_NAME)
    .limit(1)
    .maybeSingle();

  if (petsError) throw petsError;

  if (petFromPets) {
    return {
      ...petFromPets,
      source: 'pets',
      pets_table_id: petFromPets.id,
    };
  }

  const { data: profileRows, error: profileError } = await supabase
    .from('pet_profile')
    .select('id, user_id, name')
    .eq('name', MEGA_PET_NAME)
    .limit(1);

  if (profileError) {
    throw new Error(
      `無法讀取基準案例：${profileError.message}`,
    );
  }

  const profilePet = profileRows?.[0];
  if (!profilePet) {
    throw new Error(
      `找不到名為「${MEGA_PET_NAME}」的寵物。請在 Supabase 建立基準測試資料。`,
    );
  }

  return mapPetProfileToPetRow(profilePet);
}
