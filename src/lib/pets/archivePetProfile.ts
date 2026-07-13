import type { SupabaseClient } from '@supabase/supabase-js';
import type { PetCaregiver } from '@/lib/pets/petCaregiverTypes';
import type { PetCaregiverRpcResult } from '@/lib/pets/petCaregiverTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type ArchivePetCheck = {
  allowed: boolean;
  message: string;
};

/**
 * 僅主要飼主、且無其他照顧者時可歸檔寵物。
 */
export function evaluateArchivePet(
  caregivers: PetCaregiver[],
  userId: string,
): ArchivePetCheck {
  const self = caregivers.find((c) => c.userId === userId);
  if (!self) {
    return { allowed: false, message: '找不到您的寵物綁定關係' };
  }

  if (self.role !== 'PRIMARY') {
    return {
      allowed: false,
      message: '僅主要飼主可歸檔寵物；協同照顧者可改為「離開協同照顧」',
    };
  }

  const others = caregivers.filter((c) => c.userId !== userId);
  if (others.length > 0) {
    return {
      allowed: false,
      message:
        '仍有協同照顧者。請先將主要飼主轉移給對方，或先移除協同照顧者。',
    };
  }

  return {
    allowed: true,
    message: '將歸檔此寵物；歷史紀錄保留，但不再出現於您的列表',
  };
}

export async function archivePetProfile(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<PetCaregiverRpcResult> {
  try {
    const { data, error } = await withTimeout(
      supabase.rpc('archive_pet_profile', { p_pet_id: petId }),
      REQUEST_TIMEOUT_MS,
      '歸檔寵物逾時',
    );

    if (error) throw error;

    const result = data as PetCaregiverRpcResult | null;
    if (!result || result.status === 'error') {
      throw new Error(result?.message ?? '歸檔失敗');
    }

    return result;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法歸檔寵物'));
  }
}
