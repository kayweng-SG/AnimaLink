import type { SupabaseClient } from '@supabase/supabase-js';
import type { PetCaregiver } from '@/lib/pets/petCaregiverTypes';
import { fetchPetCaregivers } from '@/lib/pets/fetchPetCaregivers';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type UnbindPetCheck = {
  allowed: boolean;
  message: string;
};

/**
 * 判斷使用者是否可將寵物從自己的帳號移除。
 */
export function evaluateUnbindPetFromAccount(
  caregivers: PetCaregiver[],
  userId: string,
): UnbindPetCheck {
  const self = caregivers.find((c) => c.userId === userId);
  if (!self) {
    return { allowed: false, message: '找不到您的寵物綁定關係' };
  }

  if (self.role === 'MEMBER') {
    return { allowed: true, message: '將離開此寵物的協同照顧' };
  }

  const otherCaregivers = caregivers.filter(
    (c) => c.userId !== userId && c.role !== 'PRIMARY',
  );
  if (otherCaregivers.length > 0) {
    return {
      allowed: false,
      message:
        '您是主要飼主且仍有協同照顧者。請先「轉移主要飼主」給對方，或移除協同照顧者後再操作。',
    };
  }

  return {
    allowed: false,
    message:
      '您是唯一主要飼主。請改用「歸檔寵物」，避免留下無人管理的寵物檔案。',
  };
}

/**
 * 軟刪除目前帳號與寵物的綁定關係。
 */
export async function unbindPetFromUser(
  supabase: SupabaseClient<Database>,
  petId: string,
  userId: string,
): Promise<void> {
  const caregivers = await fetchPetCaregivers(supabase, petId);
  const check = evaluateUnbindPetFromAccount(caregivers, userId);
  if (!check.allowed) throw new Error(check.message);

  try {
    const { error } = await withTimeout(
      supabase
        .from('pet_user_binding')
        .update({ delete_date: new Date().toISOString() })
        .eq('pet_id', petId)
        .eq('user_id', userId)
        .is('delete_date', null),
      REQUEST_TIMEOUT_MS,
      '移除寵物綁定逾時',
    );

    if (error) throw error;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法從帳號移除此寵物'));
  }
}
