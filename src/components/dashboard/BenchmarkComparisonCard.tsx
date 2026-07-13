import { Link } from 'react-router-dom';
import type { BenchmarkComparisonResult } from '@/lib/benchmark/fetchBenchmarkComparison';
import { WEIGHT_BAND_LABEL_ZH } from '@/lib/benchmark/computeWeightBand';
import { BENCHMARK_BREED_GROUP_LABEL } from '@/lib/benchmark/resolveBenchmarkBreedGroup';
import { describeBenchmarkDelta } from '@/lib/dashboard/describeDashboardMetrics';
const LIFE_STAGE_LABELS: Record<string, string> = {
  PUPPY: '幼犬',
  ADULT: '成犬',
  SENIOR: '高齡',
};

type BenchmarkComparisonCardProps = {
  data: BenchmarkComparisonResult | null;
  loading?: boolean;
};

export default function BenchmarkComparisonCard({
  data,
  loading,
}: BenchmarkComparisonCardProps) {
  if (loading) {
    return (
      <section className="mb-4 animate-pulse rounded-2xl border border-gray-100 bg-white/80 p-4">
        <div className="h-4 w-32 rounded bg-gray-200" />
        <div className="mt-3 h-16 rounded bg-gray-100" />
      </section>
    );
  }

  if (!data) return null;

  const lifeStageLabel = LIFE_STAGE_LABELS[data.lifeStage] ?? data.lifeStage;
  const breedGroupLabel = BENCHMARK_BREED_GROUP_LABEL[data.breedGroup];
  const weightBandLabel = data.weightBand
    ? WEIGHT_BAND_LABEL_ZH[data.weightBand]
    : null;
  const subtitle = weightBandLabel
    ? `與同齡、同體型犬常模溫和對比 · ${breedGroupLabel} · ${lifeStageLabel} · ${weightBandLabel}`
    : `與同齡犬常模溫和對比 · ${breedGroupLabel} · ${lifeStageLabel}`;

  return (
    <section className="mb-4 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/80 to-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-blue-700">Global Benchmarking</p>
          <p className="mt-0.5 text-[10px] text-gray-500">{subtitle}</p>
        </div>
        <Link
          to="/benchmark"
          className="shrink-0 rounded-full bg-blue-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-blue-700"
        >
          完整對比
        </Link>
      </div>

      {!data.weightBand && (
        <p className="mt-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] leading-relaxed text-amber-700">
          補上寵物體重後，即可依同體型常模做更精準的對比。
        </p>
      )}

      <ul className="mt-3 space-y-3">
        {data.metrics.map((metric) => {
          const benchStatus = describeBenchmarkDelta(
            metric.metricKey,
            metric.deltaFromNorm,
          );
          return (
          <li
            key={metric.metricKey}
            className="rounded-xl border border-blue-50 bg-white/90 px-3 py-2.5"
          >
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-bold text-gray-800">
                {metric.metricLabel}
              </p>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[9px] font-bold text-white shadow-sm">
                  {benchStatus.statusLabel}
                </span>
                <p className="text-[10px] text-gray-500">
                  常模中位 {metric.normP50.toFixed(1)}
                </p>
              </div>
            </div>

            <p className="mt-1 text-sm text-gray-700">
              {metric.petValue != null ? (
                <>
                  個人基準{' '}
                  <span className="font-bold text-blue-700">
                    {metric.petValue.toFixed(1)}
                  </span>
                  {metric.deltaFromNorm != null && (
                    <span className="ml-1 text-xs text-gray-500">
                      ({metric.deltaFromNorm >= 0 ? '+' : ''}
                      {metric.deltaFromNorm.toFixed(1)} vs 常模)
                    </span>
                  )}
                </>
              ) : (
                <span className="text-xs text-gray-400">尚無個人基準資料</span>
              )}
            </p>

            <p className="mt-1.5 text-[10px] leading-relaxed text-gray-500">
              {benchStatus.hint}
            </p>
          </li>
          );
        })}
      </ul>
    </section>
  );
}
