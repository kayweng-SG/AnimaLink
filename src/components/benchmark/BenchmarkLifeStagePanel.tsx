import type { LifeStageNormPoint } from '@/lib/benchmark/fetchBenchmarkNormOverviews';

type BenchmarkLifeStagePanelProps = {
  points: LifeStageNormPoint[];
  metricLabel: string;
  breedGroupLabel: string;
  currentLifeStage: string;
  petValue: number | null;
};

const LIFE_STAGE_LABEL: Record<string, string> = {
  PUPPY: '幼犬',
  ADULT: '成犬',
  SENIOR: '高齡',
};

export default function BenchmarkLifeStagePanel({
  points,
  metricLabel,
  breedGroupLabel,
  currentLifeStage,
  petValue,
}: BenchmarkLifeStagePanelProps) {
  const maxVal = Math.max(
    5,
    ...points.map((p) => p.normP50),
    petValue ?? 0,
  );

  return (
    <section className="rounded-2xl border border-violet-100 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-gray-900">生命階段常模</h2>
      <p className="mt-0.5 text-[10px] text-gray-500">
        {breedGroupLabel} · {metricLabel} · 各年齡段全站中位數
      </p>

      <ul className="mt-4 space-y-3">
        {points.map((point) => {
          const isCurrent = point.lifeStage === currentLifeStage;
          const width = `${Math.min(100, (point.normP50 / maxVal) * 100)}%`;

          return (
            <li
              key={point.lifeStage}
              className={`rounded-xl px-3 py-2 ${
                isCurrent ? 'bg-violet-50 ring-1 ring-violet-200' : 'bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-between text-[10px]">
                <span
                  className={`font-bold ${
                    isCurrent ? 'text-violet-700' : 'text-gray-600'
                  }`}
                >
                  {point.lifeStageLabel}
                  {isCurrent ? '（目前）' : ''}
                </span>
                <span className="text-gray-500">P50 {point.normP50.toFixed(1)}</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-gray-200">
                <div
                  className={`h-full rounded-full ${
                    isCurrent ? 'bg-violet-500' : 'bg-gray-400'
                  }`}
                  style={{ width }}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {petValue != null && (
        <p className="mt-3 text-[10px] text-gray-500">
          你的寵物個人基準{' '}
          <span className="font-bold text-violet-700">
            {petValue.toFixed(1)}
          </span>
          （{LIFE_STAGE_LABEL[currentLifeStage] ?? currentLifeStage}）
        </p>
      )}
    </section>
  );
}
