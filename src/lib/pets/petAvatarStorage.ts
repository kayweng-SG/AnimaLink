import type { SupabaseClient } from '@supabase/supabase-js';
import {
  getPetAvatarExtension,
  validatePetAvatarFile,
} from '@/lib/pets/validatePetAvatarFile';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

export const PET_AVATAR_BUCKET = 'pet-avatars';
const REQUEST_TIMEOUT_MS = 20_000;

export function buildPetAvatarStoragePath(
  petId: string,
  extension: string,
): string {
  return `${petId}/avatar.${extension}`;
}

export function resolvePetAvatarPublicUrl(
  supabase: SupabaseClient<Database>,
  avatarPath: string | null | undefined,
  cacheKey?: string | number | null,
): string | null {
  const path = avatarPath?.trim();
  if (!path) return null;

  const { data } = supabase.storage.from(PET_AVATAR_BUCKET).getPublicUrl(path);
  if (!data.publicUrl) return null;

  if (cacheKey == null || cacheKey === '') return data.publicUrl;
  const separator = data.publicUrl.includes('?') ? '&' : '?';
  return `${data.publicUrl}${separator}v=${encodeURIComponent(String(cacheKey))}`;
}

export async function uploadPetAvatar(
  supabase: SupabaseClient<Database>,
  petId: string,
  file: File,
): Promise<string> {
  const validationError = validatePetAvatarFile(file);
  if (validationError) throw new Error(validationError);

  const extension = getPetAvatarExtension(file.type);
  if (!extension) throw new Error('不支援的圖片格式');

  const storagePath = buildPetAvatarStoragePath(petId, extension);

  try {
    const { error: uploadError } = await withTimeout(
      supabase.storage.from(PET_AVATAR_BUCKET).upload(storagePath, file, {
        upsert: true,
        contentType: file.type,
        cacheControl: '3600',
      }),
      REQUEST_TIMEOUT_MS,
      '上傳頭像逾時',
    );

    if (uploadError) throw uploadError;

    const { error: updateError } = await withTimeout(
      supabase
        .from('pet_profile')
        .update({ avatar_url: storagePath })
        .eq('id', petId),
      REQUEST_TIMEOUT_MS,
      '儲存頭像路徑逾時',
    );

    if (updateError) throw updateError;

    return storagePath;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法上傳寵物頭像'));
  }
}

export async function removePetAvatar(
  supabase: SupabaseClient<Database>,
  petId: string,
  avatarPath: string | null | undefined,
): Promise<void> {
  const path = avatarPath?.trim();
  if (!path) return;

  try {
    const { error: storageError } = await supabase.storage
      .from(PET_AVATAR_BUCKET)
      .remove([path]);

    if (storageError) throw storageError;

    const { error: updateError } = await withTimeout(
      supabase
        .from('pet_profile')
        .update({ avatar_url: null })
        .eq('id', petId),
      REQUEST_TIMEOUT_MS,
      '移除頭像逾時',
    );

    if (updateError) throw updateError;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法移除寵物頭像'));
  }
}
