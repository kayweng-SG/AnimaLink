import type { BreedGroupNormPoint } from '@/lib/benchmark/fetchBenchmarkNormOverviews';

type BenchmarkBreedGroupPanelProps = {
  points: BreedGroupNormPoint[];
  metricLabel: string;
  lifeStageLabel: string;
  currentBreedGroup: string;
};

export default function BenchmarkBreedGroupPanel({
  points,
  metricLabel,
  lifeStageLabel,
  currentBreedGroup,
}: BenchmarkBreedGroupPanelProps) {
  const maxVal = Math.max(5, ...points.map((p) => p.normP50));

  return (
    <section className="rounded-2xl border border-amber-100 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-gray-900">體型組常模對比</h2>
      <p className="mt-0.5 text-[10px] text-gray-500">
        {lifeStageLabel} · {metricLabel} · 小型／中型／大型犬
      </p>

      <ul className="mt-4 space-y-3">
        {points.map((point) => {
          const isCurrent = point.breedGroup === currentBreedGroup;
          const width = `${Math.min(100, (point.normP50 / maxVal) * 100)}%`;

          return (
            <li
              key={point.breedGroup}
              className={`rounded-xl px-3 py-2 ${
                isCurrent ? 'bg-amber-50 ring-1 ring-amber-200' : 'bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-between text-[10px]">
                <span
                  className={`font-bold ${
                    isCurrent ? 'text-amber-700' : 'text-gray-600'
                  }`}
                >
                  {point.breedGroupLabel}
                  {isCurrent ? '（你的寵物）' : ''}
                </span>
                <span className="text-gray-500">P50 {point.normP50.toFixed(1)}</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-gray-200">
                <div
                  className={`h-full rounded-full ${
                    isCurrent ? 'bg-amber-500' : 'bg-gray-400'
                  }`}
                  style={{ width }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
