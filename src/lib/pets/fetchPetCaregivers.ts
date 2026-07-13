import type { SupabaseClient } from '@supabase/supabase-js';
import type { PetCaregiver } from '@/lib/pets/petCaregiverTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

type CaregiverRow = {
  binding_id: string;
  user_id: string;
  email: string;
  role: string;
  create_date: string | null;
  caregiver_title: string | null;
};

export async function fetchPetCaregivers(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<PetCaregiver[]> {
  try {
    const { data, error } = await withTimeout(
      supabase.rpc('list_pet_caregivers', { p_pet_id: petId }),
      REQUEST_TIMEOUT_MS,
      '讀取協同照顧者逾時',
    );

    if (error) throw error;

    return ((data as CaregiverRow[] | null) ?? []).map((row) => ({
      bindingId: row.binding_id,
      userId: row.user_id,
      email: row.email,
      role: row.role,
      createDate: row.create_date,
      caregiverTitle: row.caregiver_title,
    }));
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取協同照顧者'));
  }
}
