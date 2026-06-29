import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { Database, PetProfileRow, PetRow } from '@/types/database';

export { getErrorMessage };
export const MEGA_PET_NAME = 'Mega';

function mapPetProfileToPetRow(row: Pick<PetProfileRow, 'id' | 'user_id' | 'name'>): PetRow {
  return {
    id: row.id,
    owner_id: row.user_id,
    name: row.name,
  };
}

async function fetchMegaForOwner(
  supabase: SupabaseClient<Database>,
  ownerId: string,
): Promise<PetRow> {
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

  const { data: profileRows, error: profileError } = await supabase
    .from('pet_profile')
    .select('id, user_id, name')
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
}
