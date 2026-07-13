import type { SupabaseClient } from '@supabase/supabase-js';
import { bindPetToUser } from '@/lib/pets/bindPetToUser';
import { updateCaregiverTitle } from '@/lib/pets/updateCaregiverTitle';
import {
  validatePetProfileInput,
  type PetProfileForm,
  type PetProfileUpdateInput,
} from '@/lib/petProfile/petProfileService';
import { resolveBreedNameForSave } from '@/data/breedOptions';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database, PetProfileRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

function rowToForm(row: PetProfileRow): PetProfileForm {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    breedId: '',
    breedLabel: row.breed_name_zh ?? '未設定',
    birthDate: row.birth_date ?? '',
    currentWeight:
      row.current_weight != null ? String(row.current_weight) : '',
    gender: (row.gender as PetProfileForm['gender']) ?? '',
    isNeutered: row.is_neutered ?? false,
    caregiverTitle: '',
    avatarUrl: row.avatar_url ?? '',
  };
}

/**
 * 建立新寵物檔案並綁定為目前帳號的 PRIMARY 飼主。
 */
export async function createPetProfile(
  supabase: SupabaseClient<Database>,
  userId: string,
  input: PetProfileUpdateInput,
): Promise<PetProfileForm> {
  const validationError = validatePetProfileInput(input);
  if (validationError) throw new Error(validationError);

  const breedNameZh = resolveBreedNameForSave(input.breedId, input.breedLabel);

  try {
    const { data, error } = await withTimeout(
      supabase
        .from('pet_profile')
        .insert({
          user_id: userId,
          name: input.name.trim(),
          breed_name_zh: breedNameZh,
          birth_date: input.birthDate || undefined,
          current_weight: input.currentWeight,
          gender: input.gender,
          is_neutered: input.isNeutered,
        })
        .select('*')
        .single(),
      REQUEST_TIMEOUT_MS,
      '建立寵物檔案逾時',
    );

    if (error) throw error;
    if (!data) throw new Error('建立失敗，請稍後再試');

    await bindPetToUser(supabase, data.id, userId, 'PRIMARY');

    if (input.caregiverTitle?.trim()) {
      await updateCaregiverTitle(supabase, data.id, userId, input.caregiverTitle);
    }

    const form = rowToForm(data);
    form.caregiverTitle = input.caregiverTitle?.trim() ?? '';
    return form;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法建立寵物檔案'));
  }
}
