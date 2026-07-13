import type { SupabaseClient } from '@supabase/supabase-js';
import type { LifeStage } from '@/lib/alerts/computeLifeStage';
import {
  BENCHMARK_BREED_GROUP_LABEL,
  type BenchmarkBreedGroup,
} from '@/lib/benchmark/resolveBenchmarkBreedGroup';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { BenchmarkExternalRow, Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;
const LIFE_STAGES: LifeStage[] = ['PUPPY', 'ADULT', 'SENIOR'];

const LIFE_STAGE_LABEL: Record<LifeStage, string> = {
  PUPPY: '幼犬',
  ADULT: '成犬',
  SENIOR: '高齡',
};

export type LifeStageNormPoint = {
  lifeStage: LifeStage;
  lifeStageLabel: string;
  normP50: number;
  normP25: number | null;
  normP75: number | null;
};

export type BreedGroupNormPoint = {
  breedGroup: BenchmarkBreedGroup;
  breedGroupLabel: string;
  normP50: number;
};

/**
 * 同一品種體型組下，各生命階段常模中位數（單一指標）。
 */
export async function fetchLifeStageNormOverview(
  supabase: SupabaseClient<Database>,
  breedGroup: BenchmarkBreedGroup,
  metricKey: string,
): Promise<LifeStageNormPoint[]> {
  try {
    const { data, error } = await withTimeout(
      supabase
        .from('benchmark_external')
        .select('*')
        .eq('species', 'dog')
        .eq('breed_group', breedGroup)
        .eq('weight_band', 'all')
        .eq('metric_key', metricKey)
        .in('life_stage', LIFE_STAGES),
      REQUEST_TIMEOUT_MS,
      '讀取生命階段常模逾時',
    );

    if (error) throw error;

    const rows = (data ?? []) as BenchmarkExternalRow[];
    return LIFE_STAGES.map((stage) => {
      const row =
        rows.find((r) => r.life_stage === stage) ??
        rows.find((r) => r.breed_group === 'all' && r.life_stage === stage);
      return {
        lifeStage: stage,
        lifeStageLabel: LIFE_STAGE_LABEL[stage],
        normP50: row?.percentile_50 ?? 3.5,
        normP25: row?.percentile_25 ?? null,
        normP75: row?.percentile_75 ?? null,
      };
    });
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法載入生命階段常模'));
  }
}

/**
 * 同生命階段下，不同體型組常模中位數（單一指標）。
 */
export async function fetchBreedGroupNormOverview(
  supabase: SupabaseClient<Database>,
  lifeStage: string,
  metricKey: string,
): Promise<BreedGroupNormPoint[]> {
  const groups: BenchmarkBreedGroup[] = ['small', 'medium', 'large', 'all'];

  try {
    const { data, error } = await withTimeout(
      supabase
        .from('benchmark_external')
        .select('*')
        .eq('species', 'dog')
        .eq('life_stage', lifeStage)
        .eq('weight_band', 'all')
        .eq('metric_key', metricKey)
        .in('breed_group', groups),
      REQUEST_TIMEOUT_MS,
      '讀取品種體型常模逾時',
    );

    if (error) throw error;

    const rows = (data ?? []) as BenchmarkExternalRow[];
    return groups.map((group) => {
      const row = rows.find((r) => r.breed_group === group);
      return {
        breedGroup: group,
        breedGroupLabel: BENCHMARK_BREED_GROUP_LABEL[group],
        normP50: row?.percentile_50 ?? 3.5,
      };
    });
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法載入品種體型常模'));
  }
}
