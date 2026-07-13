import type { SupabaseClient } from '@supabase/supabase-js';
import {
  normalizeCaregiverTitle,
  validateCaregiverTitle,
} from '@/lib/pets/formatCaregiverTitle';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * 更新目前帳號在指定寵物上的主人稱謂（寫入 pet_user_binding）。
 */
export async function updateCaregiverTitle(
  supabase: SupabaseClient<Database>,
  petId: string,
  userId: string,
  caregiverTitle: string | null | undefined,
): Promise<void> {
  const validationError = validateCaregiverTitle(caregiverTitle);
  if (validationError) throw new Error(validationError);

  const normalized = normalizeCaregiverTitle(caregiverTitle);

  try {
    const { error } = await withTimeout(
      supabase
        .from('pet_user_binding')
        .update({ caregiver_title: normalized || null })
        .eq('pet_id', petId)
        .eq('user_id', userId)
        .is('delete_date', null),
      REQUEST_TIMEOUT_MS,
      '儲存主人稱謂逾時',
    );

    if (error) throw error;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法儲存主人稱謂'));
  }
}
