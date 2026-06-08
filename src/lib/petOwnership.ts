import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/fetchMegaPet';
import type { Database, PetRow } from '@/types/database';

/**
 * 確認目前登入使用者為該寵物飼主（對齊 RLS：僅 owner 可寫入測驗）。
 */
export async function assertUserOwnsPet(
  supabase: SupabaseClient<Database>,
  user: User,
  pet: PetRow,
): Promise<void> {
  if (pet.owner_id !== user.id) {
    throw new Error('您沒有此寵物的測驗權限，請使用綁定該寵物的帳號登入。');
  }

  if (pet.source === 'pets') {
    const { data, error } = await supabase
      .from('pets')
      .select('id')
      .eq('id', pet.id)
      .eq('owner_id', user.id)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('找不到您名下的寵物紀錄，無法建立測驗。');
    }
    return;
  }

  const { data, error } = await supabase
    .from('pet_profile')
    .select('id')
    .eq('id', pet.id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new Error('找不到您名下的寵物檔案，無法建立測驗。');
  }
}

/**
 * 解析可寫入 pet_mbti_assessments 的 pets.id（FK 目標）。
 */
export async function resolvePetsTableId(
  supabase: SupabaseClient<Database>,
  user: User,
  pet: PetRow,
): Promise<string> {
  if (pet.source === 'pets') {
    return pet.id;
  }

  if (pet.pets_table_id) {
    return pet.pets_table_id;
  }

  const { data: existing, error: lookupError } = await supabase
    .from('pets')
    .select('id')
    .eq('owner_id', user.id)
    .eq('name', pet.name)
    .maybeSingle();

  if (lookupError) throw lookupError;
  if (existing) return existing.id;

  if (!user.email) {
    throw new Error('無法同步寵物至 pets 表：帳號缺少電子郵件。');
  }

  const { error: ownerError } = await supabase.from('owners').upsert(
    { id: user.id, email: user.email },
    { onConflict: 'id' },
  );

  if (ownerError) {
    throw new Error(`無法建立飼主主檔：${getErrorMessage(ownerError)}`);
  }

  const { data: created, error: createError } = await supabase
    .from('pets')
    .insert({ owner_id: user.id, name: pet.name })
    .select('id')
    .single();

  if (createError) {
    throw new Error(
      `無法在 pets 表建立「${pet.name}」：${getErrorMessage(createError)}。請確認已登入且 RLS 允許飼主寫入。`,
    );
  }

  return created.id;
}
