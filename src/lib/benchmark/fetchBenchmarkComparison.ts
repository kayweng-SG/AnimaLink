import type { SupabaseClient } from '@supabase/supabase-js';
import { computeLifeStage } from '@/lib/alerts/computeLifeStage';
import {
  computeWeightBand,
  type WeightBand,
} from '@/lib/benchmark/computeWeightBand';
import {
  resolveBenchmarkBreedGroup,
  type BenchmarkBreedGroup,
} from '@/lib/benchmark/resolveBenchmarkBreedGroup';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { BenchmarkExternalRow, Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;
const BENCHMARK_METRIC_KEYS = ['activity_level', 'emotion_level'] as const;

export type BenchmarkMetricComparison = {
  metricKey: string;
  metricLabel: string;
  petValue: number | null;
  normP50: number;
  normP25: number | null;
  normP75: number | null;
  /** 與常模 P50 的差異（正=高於常模） */
  deltaFromNorm: number | null;
  /** 該指標實際採用的體重帶（band-specific 或 'all' 降級） */
  matchedWeightBand: string;
  reassurance: string;
};

export type BenchmarkComparisonResult = {
  lifeStage: string;
  breedGroup: BenchmarkBreedGroup;
  /** 依 current_weight 推算的體重帶；未填體重為 null */
  weightBand: WeightBand | null;
  metrics: BenchmarkMetricComparison[];
};

const METRIC_LABELS: Record<string, string> = {
  activity_level: '活動量',
  emotion_level: '情緒指標',
};

function reassuranceForDelta(metricKey: string, delta: number | null): string {
  if (delta == null) {
    return '再累積幾天打卡後，就能與同齡常模溫和對比。';
  }
  if (Math.abs(delta) <= 0.5) {
    return '與同齡常模接近，維持現有節奏即可。';
  }
  if (delta < -0.5 && metricKey === 'activity_level') {
    return '略低於常模不代表異常，高齡或個性安靜的犬隻本來就可能較低；若合併精神差或食慾廢絕請就醫。';
  }
  if (delta < -0.5 && metricKey === 'emotion_level') {
    return '情緒分數略低時，可先減少刺激並增加嗅聞／安撫遊戲，持續觀察 2–3 天。';
  }
  return '高於常模通常代表活力不錯，注意避免過度疲勞即可。';
}

/**
 * 從常模列中挑選最貼近的一筆：優先 band-specific，退而求其次用 'all'。
 */
function pickNormForMetric(
  rows: BenchmarkExternalRow[],
  metricKey: string,
  weightBand: WeightBand | null,
  breedGroup: BenchmarkBreedGroup,
): BenchmarkExternalRow | null {
  const candidates = rows.filter((r) => r.metric_key === metricKey);
  if (candidates.length === 0) return null;

  const breedScoped = candidates.filter((r) => r.breed_group === breedGroup);
  const pool = breedScoped.length > 0 ? breedScoped : candidates;

  if (weightBand) {
    const banded = pool.find((r) => r.weight_band === weightBand);
    if (banded) return banded;
  }
  return pool.find((r) => r.weight_band === 'all') ?? pool[0];
}

export async function fetchBenchmarkComparison(
  supabase: SupabaseClient<Database>,
  petId: string,
  birthDate: string | null | undefined,
  currentWeightKg?: number | null,
  breedNameZh?: string | null,
): Promise<BenchmarkComparisonResult> {
  try {
    const lifeStage = computeLifeStage(birthDate);
    const weightBand = computeWeightBand(currentWeightKg);
    const breedGroup = resolveBenchmarkBreedGroup(breedNameZh);
    const bandFilter = weightBand ? [weightBand, 'all'] : ['all'];
    const breedFilter =
      breedGroup === 'all' ? ['all'] : [breedGroup, 'all'];

    const [normResult, baselineResult] = await Promise.all([
      withTimeout(
        supabase
          .from('benchmark_external')
          .select('*')
          .eq('species', 'dog')
          .in('breed_group', breedFilter)
          .eq('life_stage', lifeStage)
          .in('weight_band', bandFilter)
          .in('metric_key', [...BENCHMARK_METRIC_KEYS]),
        REQUEST_TIMEOUT_MS,
        '讀取外部常模逾時',
      ),
      withTimeout(
        supabase
          .from('pet_metric_baseline')
          .select('metric_key, baseline_mean')
          .eq('pet_id', petId)
          .eq('window_days', 14),
        REQUEST_TIMEOUT_MS,
        '讀取個人 Baseline 逾時',
      ),
    ]);

    if (normResult.error) throw normResult.error;
    if (baselineResult.error) throw baselineResult.error;

    const baselineMap = new Map(
      (baselineResult.data ?? []).map((b) => [b.metric_key, b.baseline_mean]),
    );

    const normRows = (normResult.data ?? []) as BenchmarkExternalRow[];

    const metrics: BenchmarkMetricComparison[] = BENCHMARK_METRIC_KEYS.map(
      (metricKey) => {
        const norm = pickNormForMetric(normRows, metricKey, weightBand, breedGroup);
        const petValue = baselineMap.get(metricKey) ?? null;
        const normP50 = norm?.percentile_50 ?? 3.5;
        const delta =
          petValue != null ? Number((petValue - normP50).toFixed(2)) : null;

        return {
          metricKey,
          metricLabel: METRIC_LABELS[metricKey] ?? metricKey,
          petValue,
          normP50,
          normP25: norm?.percentile_25 ?? null,
          normP75: norm?.percentile_75 ?? null,
          deltaFromNorm: delta,
          matchedWeightBand: norm?.weight_band ?? 'all',
          reassurance: reassuranceForDelta(metricKey, delta),
        };
      },
    );

    return { lifeStage, breedGroup, weightBand, metrics };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法載入常模對比'));
  }
}
