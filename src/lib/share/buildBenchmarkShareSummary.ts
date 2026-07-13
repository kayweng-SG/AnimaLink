import type { SupabaseClient } from '@supabase/supabase-js';
import {
  WEIGHT_BAND_LABEL_ZH,
  type WeightBand,
} from '@/lib/benchmark/computeWeightBand';
import { fetchBenchmarkComparison } from '@/lib/benchmark/fetchBenchmarkComparison';
import type { ShareSnapshotBenchmark } from '@/lib/share/shareTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { Database } from '@/types/database';

const LIFE_STAGE_ZH: Record<string, string> = {
  PUPPY: '幼犬',
  ADULT: '成犬',
  SENIOR: '高齡',
};

function buildBenchmarkSummaryText(
  lifeStage: string,
  weightBandLabel: string | null,
  metrics: ShareSnapshotBenchmark['metrics'],
): string {
  const lifeZh = LIFE_STAGE_ZH[lifeStage] ?? lifeStage;
  const bandHint = weightBandLabel ? `（${weightBandLabel}體重帶）` : '';
  const parts = [`與同齡${lifeZh}常模${bandHint}對比：`];

  for (const metric of metrics) {
    if (metric.petValue == null) {
      parts.push(`${metric.metricLabel}尚無個人基準。`);
      continue;
    }
    const delta = metric.deltaFromNorm;
    const deltaText =
      delta == null
        ? ''
        : delta > 0.5
          ? '，高於常模'
          : delta < -0.5
            ? '，低於常模'
            : '，接近常模';
    parts.push(
      `${metric.metricLabel}個人 ${metric.petValue.toFixed(1)} vs 常模 P50 ${metric.normP50.toFixed(1)}${deltaText}。`,
    );
  }

  return parts.join(' ');
}

export async function buildBenchmarkShareSummary(
  supabase: SupabaseClient<Database>,
  petId: string,
  birthDate: string | null | undefined,
  currentWeightKg: number | null | undefined,
  breedNameZh?: string | null,
): Promise<ShareSnapshotBenchmark> {
  try {
    const result = await fetchBenchmarkComparison(
      supabase,
      petId,
      birthDate,
      currentWeightKg,
      breedNameZh,
    );

    const weightBandLabel = result.weightBand
      ? WEIGHT_BAND_LABEL_ZH[result.weightBand as WeightBand]
      : null;

    const metrics = result.metrics.map((metric) => ({
      metricKey: metric.metricKey,
      metricLabel: metric.metricLabel,
      petValue: metric.petValue,
      normP50: metric.normP50,
      normP25: metric.normP25,
      normP75: metric.normP75,
      deltaFromNorm: metric.deltaFromNorm,
      matchedWeightBand: metric.matchedWeightBand,
      reassurance: metric.reassurance,
    }));

    return {
      lifeStage: result.lifeStage,
      weightBand: result.weightBand,
      weightBandLabel,
      metrics,
      summaryText: buildBenchmarkSummaryText(
        result.lifeStage,
        weightBandLabel,
        metrics,
      ),
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法組裝常模對比摘要'));
  }
}
