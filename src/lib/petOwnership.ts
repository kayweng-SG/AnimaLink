import type { SupabaseClient, User } from '@supabase/supabase-js';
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
