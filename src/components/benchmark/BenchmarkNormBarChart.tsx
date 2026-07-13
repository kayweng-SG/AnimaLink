import type { BenchmarkMetricComparison } from '@/lib/benchmark/fetchBenchmarkComparison';
import { describeBenchmarkDelta } from '@/lib/dashboard/describeDashboardMetrics';
import { getBenchmarkKnowledgeHint } from '@/lib/benchmark/getBenchmarkKnowledgeHint';
import BenchmarkKnowledgeHintCard from '@/components/benchmark/BenchmarkKnowledgeHintCard';

type BenchmarkNormBarChartProps = {
  metrics: BenchmarkMetricComparison[];
};

function barWidth(value: number, max = 5): string {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return `${pct}%`;
}

export default function BenchmarkNormBarChart({
  metrics,
}: BenchmarkNormBarChartProps) {
  return (
    <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/80 to-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-gray-900">個人 vs 常模對比</h2>
      <p className="mt-0.5 text-[10px] text-gray-500">
        個人基準（14 日）與同齡、同體型常模中位數並列
      </p>

      <ul className="mt-4 space-y-5">
        {metrics.map((metric) => {
          const status = describeBenchmarkDelta(
            metric.metricKey,
            metric.deltaFromNorm,
          );
          const knowledgeHint = getBenchmarkKnowledgeHint(metric);

          return (
            <li key={metric.metricKey}>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <p className="text-xs font-bold text-gray-800">
                  {metric.metricLabel}
                </p>
                <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[9px] font-bold text-white">
                  {status.statusLabel}
                </span>
              </div>

              <div className="space-y-2">
                <div>
                  <div className="mb-1 flex justify-between text-[10px] text-gray-500">
                    <span>個人基準</span>
                    <span>
                      {metric.petValue != null
                        ? metric.petValue.toFixed(1)
                        : '—'}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all"
                      style={{
                        width:
                          metric.petValue != null
                            ? barWidth(metric.petValue)
                            : '0%',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[10px] text-gray-500">
                    <span>常模 P50</span>
                    <span>{metric.normP50.toFixed(1)}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-slate-300 transition-all"
                      style={{ width: barWidth(metric.normP50) }}
                    />
                  </div>
                </div>

                {metric.normP25 != null && metric.normP75 != null && (
                  <p className="text-[10px] text-gray-400">
                    常模區間 P25–P75：{metric.normP25.toFixed(1)} –{' '}
                    {metric.normP75.toFixed(1)}
                  </p>
                )}
              </div>

              <p className="mt-2 text-[10px] leading-relaxed text-gray-500">
                {metric.reassurance || status.hint}
              </p>

              {knowledgeHint && (
                <BenchmarkKnowledgeHintCard hint={knowledgeHint} />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
