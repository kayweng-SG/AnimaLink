import type { SupabaseClient } from '@supabase/supabase-js';
import {
  BREED_OPTIONS,
  getBreedIdByLabel,
  resolveBreedNameForSave,
  type BreedOptionId,
} from '@/data/breedOptions';
import {
  normalizeCaregiverTitle,
  validateCaregiverTitle,
} from '@/lib/pets/formatCaregiverTitle';
import { updateCaregiverTitle } from '@/lib/pets/updateCaregiverTitle';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database, PetProfileRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type PetProfileForm = {
  id: string;
  userId: string;
  name: string;
  breedId: BreedOptionId | '';
  breedLabel: string;
  birthDate: string;
  currentWeight: string;
  gender: '' | 'MALE' | 'FEMALE';
  isNeutered: boolean;
  caregiverTitle: string;
  avatarUrl: string;
};

function rowToForm(row: PetProfileRow): PetProfileForm {
  const breedLabel = row.breed_name_zh ?? '';
  const breedId = getBreedIdByLabel(breedLabel);

  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    breedId,
    breedLabel: breedLabel || '未設定',
    birthDate: row.birth_date ?? '',
    currentWeight:
      row.current_weight != null && Number(row.current_weight) > 0
        ? String(row.current_weight)
        : '5',
    gender: (row.gender as PetProfileForm['gender']) ?? '',
    isNeutered: row.is_neutered ?? false,
    caregiverTitle: '',
    avatarUrl: row.avatar_url ?? '',
  };
}

export async function fetchPetProfileForm(
  supabase: SupabaseClient<Database>,
  petId: string,
  userId: string,
): Promise<PetProfileForm> {
  try {
    const [profileResult, bindingResult] = await Promise.all([
      withTimeout(
        supabase.from('pet_profile').select('*').eq('id', petId).single(),
        REQUEST_TIMEOUT_MS,
        '載入寵物檔案逾時',
      ),
      withTimeout(
        supabase
          .from('pet_user_binding')
          .select('caregiver_title')
          .eq('pet_id', petId)
          .eq('user_id', userId)
          .is('delete_date', null)
          .maybeSingle(),
        REQUEST_TIMEOUT_MS,
        '載入主人稱謂逾時',
      ),
    ]);

    if (profileResult.error) throw profileResult.error;
    if (!profileResult.data) throw new Error('找不到寵物檔案');

    const form = rowToForm(profileResult.data);
    form.caregiverTitle = normalizeCaregiverTitle(
      bindingResult.data?.caregiver_title,
    );
    return form;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法載入寵物檔案'));
  }
}

export type PetProfileUpdateInput = {
  name: string;
  breedId: BreedOptionId | '';
  breedLabel: string;
  birthDate: string;
  currentWeight: number;
  gender: 'MALE' | 'FEMALE';
  isNeutered: boolean;
  caregiverTitle?: string;
};

export function validatePetProfileInput(input: PetProfileUpdateInput): string | null {
  const trimmed = input.name.trim();
  if (!trimmed) return '請輸入寵物名字';
  if (trimmed.length > 50) return '寵物名字不可超過 50 字';
  if (!input.breedLabel.trim() && !input.breedId) return '請選擇或輸入品種';
  if (input.breedLabel.trim().length > 50) return '品種名稱不可超過 50 字';
  if (!input.birthDate.trim()) return '請選擇出生日期';
  const birth = new Date(input.birthDate);
  if (Number.isNaN(birth.getTime())) return '出生日期格式不正確';
  if (birth > new Date()) return '出生日期不可晚於今天';
  if (!Number.isFinite(input.currentWeight) || input.currentWeight < 0.5) {
    return '請填寫體重（至少 0.5 kg）';
  }
  if (input.currentWeight > 200) return '請輸入合理的體重（kg）';
  if (!input.gender) return '請選擇性別';
  const title = input.caregiverTitle?.trim() ?? '';
  if (!title) return '請選擇或填寫主人稱謂';
  const titleError = validateCaregiverTitle(input.caregiverTitle);
  if (titleError) return titleError;
  return null;
}

export async function updatePetProfile(
  supabase: SupabaseClient<Database>,
  petId: string,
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
        .update({
          name: input.name.trim(),
          breed_name_zh: breedNameZh,
          birth_date: input.birthDate ? input.birthDate : undefined,
          current_weight: input.currentWeight,
          gender: input.gender,
          is_neutered: input.isNeutered,
        })
        .eq('id', petId)
        .select('*')
        .single(),
      REQUEST_TIMEOUT_MS,
      '儲存寵物檔案逾時',
    );

    if (error) throw error;
    if (!data) throw new Error('更新失敗，請稍後再試');

    await updateCaregiverTitle(supabase, petId, userId, input.caregiverTitle);

    const form = rowToForm(data);
    form.caregiverTitle = normalizeCaregiverTitle(input.caregiverTitle);
    return form;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法更新寵物檔案'));
  }
}

export { BREED_OPTIONS };
