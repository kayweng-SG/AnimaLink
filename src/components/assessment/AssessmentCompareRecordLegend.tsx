import PetMbtiTypeIllustration from '@/components/assessment/PetMbtiTypeIllustration';
import { ASSESSMENT_COMPARE_SERIES_COLORS } from '@/components/assessment/assessmentCompareSeriesColors';
import type { AssessmentDetail } from '@/lib/assessment/assessmentHistoryTypes';
import { formatAssessmentDateShort } from '@/lib/assessment/formatAssessmentDate';
import { getPetMbtiProfile } from '@/data/petMbtiMatrix';

type AssessmentCompareRecordLegendProps = {
  items: AssessmentDetail[];
  /** 全部紀錄列；delta 僅顯示首筆與末筆 */
  variant?: 'all' | 'delta';
  className?: string;
};

function RecordChip({
  item,
  colorIndex,
  roleLabel,
}: {
  item: AssessmentDetail;
  colorIndex: number;
  roleLabel?: string;
}) {
  const color =
    ASSESSMENT_COMPARE_SERIES_COLORS[
      colorIndex % ASSESSMENT_COMPARE_SERIES_COLORS.length
    ];
  const titleZh = getPetMbtiProfile(item.mbtiType)?.titleZh;

  return (
    <div className="flex min-w-[72px] flex-col items-center gap-1 text-center">
      {item.mbtiType ? (
        <PetMbtiTypeIllustration typeCode={item.mbtiType} size="sm" />
      ) : (
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-lg">
          🐕
        </div>
      )}
      {roleLabel && (
        <span
          className="rounded-full px-1.5 py-0.5 text-[9px] font-bold text-white"
          style={{ backgroundColor: color.stroke }}
        >
          {roleLabel}
        </span>
      )}
      <p className="text-[10px] font-bold text-gray-700">
        {formatAssessmentDateShort(item.completedAt)}
      </p>
      <p className="text-[10px] font-bold text-orange-700">
        {item.mbtiType ?? '—'}
      </p>
      {titleZh && (
        <p className="max-w-[88px] text-[9px] leading-tight text-gray-500">
          {titleZh}
        </p>
      )}
    </div>
  );
}

export default function AssessmentCompareRecordLegend({
  items,
  variant = 'all',
  className = '',
}: AssessmentCompareRecordLegendProps) {
  if (items.length === 0) return null;

  if (variant === 'delta' && items.length >= 2) {
    const first = items[0];
    const last = items[items.length - 1];

    return (
      <div
        className={`flex flex-wrap items-center justify-center gap-2 rounded-xl border border-violet-100 bg-violet-50/50 px-3 py-3 ${className}`}
      >
        <RecordChip item={first} colorIndex={0} roleLabel="首筆" />
        <span className="px-1 text-sm font-bold text-gray-400" aria-hidden>
          →
        </span>
        <RecordChip
          item={last}
          colorIndex={items.length - 1}
          roleLabel="末筆"
        />
        <p className="w-full text-center text-[10px] text-gray-500">
          差異為末筆減首筆 · 正值代表末筆較高，負值代表末筆較低
        </p>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-wrap items-start justify-center gap-4 rounded-xl border border-violet-100 bg-violet-50/50 px-3 py-3 ${className}`}
    >
      {items.map((item, index) => (
        <RecordChip key={item.id} item={item} colorIndex={index} />
      ))}
    </div>
  );
}
