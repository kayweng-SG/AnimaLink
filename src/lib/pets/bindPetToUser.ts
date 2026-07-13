import type { SupabaseClient } from '@supabase/supabase-js';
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
  const { error } = await supabase.from('pet_user_binding').insert({
    pet_id: petId,
    user_id: userId,
    role,
  });

  if (error) throw error;
}
