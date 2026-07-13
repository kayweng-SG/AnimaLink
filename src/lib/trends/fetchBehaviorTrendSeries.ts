import type { SupabaseClient } from '@supabase/supabase-js';
import {
  aggregateBehaviorTrends,
  type BehaviorTrendSnapshot,
} from '@/lib/trends/aggregateBehaviorTrends';
import { mapObservationToDailyRow } from '@/lib/tracking/saveDailyRecord';
import { fetchBehaviorObservationsForPet } from '@/lib/behavior/saveBehaviorObservation';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { Database } from '@/types/database';

function startDateIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - (days - 1));
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export async function fetchBehaviorTrendSeries(
  supabase: SupabaseClient<Database>,
  petId: string,
  days = 7,
): Promise<BehaviorTrendSnapshot> {
  try {
    const observations = await fetchBehaviorObservationsForPet(
      supabase,
      petId,
      { sinceIso: startDateIso(days) },
    );

    const records = observations.map(mapObservationToDailyRow);
    return aggregateBehaviorTrends(records, days);
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取行為趨勢'));
  }
}

export type { BehaviorTrendSnapshot };
