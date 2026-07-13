import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchBenchmarkComparison } from '@/lib/benchmark/fetchBenchmarkComparison';
import { describeBenchmarkDelta } from '@/lib/dashboard/describeDashboardMetrics';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database, PetRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 12_000;

export type HouseholdPetBenchmark = {
  petId: string;
  petName: string;
  activityValue: number | null;
  emotionValue: number | null;
  activityDelta: number | null;
  emotionDelta: number | null;
  activityStatus: string;
  emotionStatus: string;
};

export async function fetchHouseholdPetsBenchmark(
  supabase: SupabaseClient<Database>,
  pets: PetRow[],
): Promise<HouseholdPetBenchmark[]> {
  if (pets.length === 0) return [];

  try {
    const { data: profiles, error } = await withTimeout(
      supabase
        .from('pet_profile')
        .select('id, birth_date, current_weight, breed_name_zh')
        .in(
          'id',
          pets.map((pet) => pet.id),
        ),
      REQUEST_TIMEOUT_MS,
      '讀取寵物檔案逾時',
    );

    if (error) throw error;

    const profileMap = new Map(
      (profiles ?? []).map((row) => [row.id, row]),
    );

    const results: HouseholdPetBenchmark[] = [];

    for (const pet of pets) {
      const profile = profileMap.get(pet.id);
      const comparison = await fetchBenchmarkComparison(
        supabase,
        pet.id,
        profile?.birth_date ?? pet.birth_date,
        profile?.current_weight,
        profile?.breed_name_zh ?? pet.breed_name_zh,
      );

      const activity = comparison.metrics.find(
        (m) => m.metricKey === 'activity_level',
      );
      const emotion = comparison.metrics.find(
        (m) => m.metricKey === 'emotion_level',
      );

      results.push({
        petId: pet.id,
        petName: pet.name,
        activityValue: activity?.petValue ?? null,
        emotionValue: emotion?.petValue ?? null,
        activityDelta: activity?.deltaFromNorm ?? null,
        emotionDelta: emotion?.deltaFromNorm ?? null,
        activityStatus: describeBenchmarkDelta(
          'activity_level',
          activity?.deltaFromNorm ?? null,
        ).statusLabel,
        emotionStatus: describeBenchmarkDelta(
          'emotion_level',
          emotion?.deltaFromNorm ?? null,
        ).statusLabel,
      });
    }

    return results;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法載入多寵物常模對比'));
  }
}
