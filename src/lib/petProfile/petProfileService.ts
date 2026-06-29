import type { SupabaseClient } from '@supabase/supabase-js';
import {
  BREED_OPTIONS,
  getBreedIdByLabel,
  getBreedLabelById,
  type BreedOptionId,
} from '@/data/breedOptions';
import { fetchMegaPet } from '@/lib/fetchMegaPet';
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
      row.current_weight != null ? String(row.current_weight) : '',
    gender: (row.gender as PetProfileForm['gender']) ?? '',
    isNeutered: row.is_neutered ?? false,
  };
}

export async function fetchPetProfileForm(
  supabase: SupabaseClient<Database>,
  ownerId: string,
): Promise<PetProfileForm> {
  try {
    const pet = await fetchMegaPet(supabase, ownerId);
    const { data, error } = await withTimeout(
      supabase
        .from('pet_profile')
        .select('*')
        .eq('id', pet.id)
        .eq('user_id', ownerId)
        .single(),
      REQUEST_TIMEOUT_MS,
      '載入寵物檔案逾時',
    );

    if (error) throw error;
    if (!data) throw new Error('找不到寵物檔案');

    return rowToForm(data);
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法載入寵物檔案'));
  }
}

export type PetProfileUpdateInput = {
  name: string;
  breedId: BreedOptionId | '';
  birthDate: string;
  currentWeight: number;
  gender: 'MALE' | 'FEMALE';
  isNeutered: boolean;
};

export function validatePetProfileInput(input: PetProfileUpdateInput): string | null {
  const trimmed = input.name.trim();
  if (!trimmed) return '請輸入寵物名字';
  if (trimmed.length > 50) return '寵物名字不可超過 50 字';
  if (!input.breedId) return '請選擇品種';
  if (input.currentWeight <= 0) return '體重必須大於 0';
  if (input.currentWeight > 200) return '請輸入合理的體重（kg）';
  if (!input.gender) return '請選擇性別';
  if (input.birthDate) {
    const birth = new Date(input.birthDate);
    if (Number.isNaN(birth.getTime())) return '出生日期格式不正確';
    if (birth > new Date()) return '出生日期不可晚於今天';
  }
  return null;
}

export async function updatePetProfile(
  supabase: SupabaseClient<Database>,
  petId: string,
  ownerId: string,
  input: PetProfileUpdateInput,
): Promise<PetProfileForm> {
  const validationError = validatePetProfileInput(input);
  if (validationError) throw new Error(validationError);

  const breedNameZh = getBreedLabelById(input.breedId);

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
        .eq('user_id', ownerId)
        .select('*')
        .single(),
      REQUEST_TIMEOUT_MS,
      '儲存寵物檔案逾時',
    );

    if (error) throw error;
    if (!data) throw new Error('更新失敗，請稍後再試');

    return rowToForm(data);
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法更新寵物檔案'));
  }
}

export { BREED_OPTIONS };
