import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { logger } from '@/lib/logger';
import type { Database, PetRow } from '@/types/database';

/**
 * 確認目前登入使用者已綁定該寵物（對齊 RLS：pet_user_binding）。
 */
export async function assertUserOwnsPet(
  supabase: SupabaseClient<Database>,
  user: User,
  pet: PetRow,
): Promise<void> {
  try {
    const { data, error } = await supabase
      .from('pet_user_binding')
      .select('id')
      .eq('pet_id', pet.id)
      .eq('user_id', user.id)
      .is('delete_date', null)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('您沒有此寵物的操作權限，請確認帳號已綁定該寵物。');
    }
  } catch (error) {
    logger.error('assertUserOwnsPet failed', error, {
      userId: user.id,
      petId: pet.id,
    });
    throw new Error(getErrorMessage(error, '無法驗證寵物歸屬'));
  }
}
