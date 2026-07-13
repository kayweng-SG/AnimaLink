import PetMbtiTypeIllustration from '@/components/assessment/PetMbtiTypeIllustration';
import { ASSESSMENT_COMPARE_SERIES_COLORS } from '@/components/assessment/assessmentCompareSeriesColors';
import type { AssessmentDetail } from '@/lib/assessment/assessmentHistoryTypes';
import { formatAssessmentDateShort } from '@/lib/assessment/formatAssessmentDate';

type AssessmentCompareSeriesLegendProps = {
  items: AssessmentDetail[];
  className?: string;
};

export default function AssessmentCompareSeriesLegend({
  items,
  className = '',
}: AssessmentCompareSeriesLegendProps) {
  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-3 ${className}`}
    >
      {items.map((item, index) => {
        const color =
          ASSESSMENT_COMPARE_SERIES_COLORS[
            index % ASSESSMENT_COMPARE_SERIES_COLORS.length
          ];

        return (
          <div
            key={item.id}
            className="flex items-center gap-2 rounded-xl border border-gray-100 bg-white px-2 py-1.5 shadow-sm"
          >
            {item.mbtiType ? (
              <PetMbtiTypeIllustration typeCode={item.mbtiType} size="sm" />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-lg">
                🐕
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="inline-block h-0.5 w-5 rounded-full"
                  style={{ backgroundColor: color.stroke }}
                  aria-hidden
                />
                <p className="text-[10px] font-bold text-gray-800">
                  {formatAssessmentDateShort(item.completedAt)}
                </p>
              </div>
              <p className="text-[10px] font-bold text-orange-700">
                {item.mbtiType ?? '—'}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
