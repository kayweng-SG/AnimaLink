import type { AssessmentDetail } from '@/lib/assessment/assessmentHistoryTypes';
import AssessmentCompareChartView from '@/components/assessment/AssessmentCompareChartView';
import PetMbtiTypeIllustration from '@/components/assessment/PetMbtiTypeIllustration';
import { formatAssessmentDateShort } from '@/lib/assessment/formatAssessmentDate';
import { C_BARQ_DIMENSION_LABEL_ZH, type CBarqDimensionKey } from '@/data/cBarqDimensions';
import { getPetMbtiProfile } from '@/data/petMbtiMatrix';
import { normalizeCBarqDimensions } from '@/lib/cBarqScoring';
import { RADAR_LABEL_ZH, type RadarDimensions } from '@/lib/mapCBarqToRadar';
import { useState } from 'react';

const MAX_COMPARE = 3;

type AssessmentComparePanelProps = {
  items: AssessmentDetail[];
  onClose: () => void;
};

function DeltaCell({ values }: { values: number[] }) {
  if (values.length < 2) return <span className="text-gray-400">—</span>;
  const delta = values[values.length - 1] - values[0];
  const sign = delta > 0 ? '+' : '';
  const color =
    Math.abs(delta) <= 1
      ? 'text-gray-600'
      : delta > 0
        ? 'text-amber-700'
        : 'text-sky-700';
  return <span className={`font-bold ${color}`}>{sign}{delta}</span>;
}

export default function AssessmentComparePanel({
  items,
  onClose,
}: AssessmentComparePanelProps) {
  const [viewMode, setViewMode] = useState<'table' | 'chart'>('table');

  if (items.length < 2) return null;

  const radarKeys = Object.keys(RADAR_LABEL_ZH) as (keyof RadarDimensions)[];
  const dimensionKeys = Object.keys(C_BARQ_DIMENSION_LABEL_ZH) as CBarqDimensionKey[];

  return (
    <section className="mb-4 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50/90 to-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-violet-700">測驗對比</p>
          <p className="mt-0.5 text-[10px] text-gray-500">
            已選 {items.length} 筆紀錄 · 差異為末欄減首欄
          </p>
        </div>
        <div className="flex items-center gap-2">
          {viewMode === 'table' ? (
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              className="rounded-lg bg-violet-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-violet-700"
            >
              圖表檢視差異 →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className="rounded-lg border border-violet-200 bg-white px-2.5 py-1 text-[10px] font-bold text-violet-700 hover:bg-violet-50"
            >
              表格檢視
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-[10px] font-bold text-gray-500 hover:bg-gray-100"
          >
            關閉
          </button>
        </div>
      </div>

      {viewMode === 'chart' ? (
        <AssessmentCompareChartView
          items={items}
          onBack={() => setViewMode('table')}
        />
      ) : (
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-[10px]">
          <thead>
            <tr className="border-b border-violet-100 text-gray-500">
              <th className="py-2 pr-2 font-bold">項目</th>
              {items.map((item) => (
                <th key={item.id} className="px-2 py-2 font-bold text-gray-700">
                  <div className="flex flex-col items-center gap-1">
                    {item.mbtiType && (
                      <PetMbtiTypeIllustration typeCode={item.mbtiType} size="sm" />
                    )}
                    <div>{formatAssessmentDateShort(item.completedAt)}</div>
                    <div className="text-orange-700">{item.mbtiType ?? '—'}</div>
                  </div>
                </th>
              ))}
              {items.length >= 2 && (
                <th className="px-2 py-2 font-bold text-gray-500">差異</th>
              )}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-gray-50">
              <td className="py-2 pr-2 font-medium text-gray-700">PET-MBTI</td>
              {items.map((item) => (
                <td key={item.id} className="px-2 py-2">
                  {getPetMbtiProfile(item.mbtiType)?.titleZh ?? '—'}
                </td>
              ))}
              <td className="px-2 py-2">—</td>
            </tr>
            {radarKeys.map((key) => {
              const values = items.map((item) => item.radar?.[key] ?? 0);
              return (
                <tr key={key} className="border-b border-gray-50">
                  <td className="py-2 pr-2 font-medium text-gray-700">
                    {RADAR_LABEL_ZH[key]}
                  </td>
                  {items.map((item) => (
                    <td key={item.id} className="px-2 py-2 font-bold text-gray-900">
                      {item.radar?.[key] ?? '—'}
                    </td>
                  ))}
                  <td className="px-2 py-2">
                    <DeltaCell values={values.filter((v) => v > 0)} />
                  </td>
                </tr>
              );
            })}
            {dimensionKeys.slice(0, 8).map((key) => {
              const values = items.map((item) => {
                const dims = item.assessmentResult
                  ? normalizeCBarqDimensions(item.assessmentResult.dimensions)
                  : null;
                return dims?.[key] ?? 0;
              });
              return (
                <tr key={key} className="border-b border-gray-50">
                  <td className="py-2 pr-2 font-medium text-gray-700">
                    {C_BARQ_DIMENSION_LABEL_ZH[key]}
                  </td>
                  {items.map((item) => (
                    <td key={item.id} className="px-2 py-2">
                      {item.assessmentResult
                        ? normalizeCBarqDimensions(
                            item.assessmentResult.dimensions,
                          )[key]
                        : '—'}
                    </td>
                  ))}
                  <td className="px-2 py-2">
                    <DeltaCell values={values.filter((v) => v > 0)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </section>
  );
}

export { MAX_COMPARE };
