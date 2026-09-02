import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { logger } from '@/lib/logger';
import type { Database } from '@/types/database';

export type BindPetRole = 'PRIMARY' | 'MEMBER';

/**
 * 建立帳號與寵物的綁定關係（多對多）。
 */
export async function bindPetToUser(
  supabase: SupabaseClient<Database>,
  petId: string,
  userId: string,
  role: BindPetRole = 'PRIMARY',
): Promise<void> {
  try {
    const { error } = await supabase.from('pet_user_binding').insert({
      pet_id: petId,
      user_id: userId,
      role,
    });

    if (error) throw error;
  } catch (error) {
    logger.error('bindPetToUser failed', error, { petId, userId, role });
    throw new Error(getErrorMessage(error, '無法綁定寵物'));
  }
}
