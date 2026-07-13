import type { AssessmentDetail } from '@/lib/assessment/assessmentHistoryTypes';
import AssessmentCompareDeltaChart from '@/components/assessment/AssessmentCompareDeltaChart';
import AssessmentCompareProfileLineChart from '@/components/assessment/AssessmentCompareProfileLineChart';
import AssessmentCompareRadarChart from '@/components/assessment/AssessmentCompareRadarChart';
import AssessmentCompareRecordLegend from '@/components/assessment/AssessmentCompareRecordLegend';
type AssessmentCompareChartViewProps = {
  items: AssessmentDetail[];
  onBack: () => void;
};

export default function AssessmentCompareChartView({
  items,
  onBack,
}: AssessmentCompareChartViewProps) {
  return (
    <div className="mt-3 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-bold text-violet-700">圖表檢視差異</p>
        <button
          type="button"
          onClick={onBack}
          className="text-[10px] font-bold text-gray-500 underline-offset-2 hover:text-gray-700 hover:underline"
        >
          ← 返回表格
        </button>
      </div>

      <AssessmentCompareRecordLegend items={items} variant="all" />

      <div className="rounded-xl border border-violet-100 bg-white/90 p-3">
        <p className="mb-2 text-xs font-bold text-gray-800">五軸雷達疊圖</p>
        <AssessmentCompareRadarChart items={items} />
      </div>

      <div className="rounded-xl border border-violet-100 bg-white/90 p-3">
        <p className="mb-1 text-xs font-bold text-gray-800">各項目分數走勢線</p>
        <p className="mb-2 text-[10px] text-gray-500">
          橫軸為分數、縱軸為測驗項目 · 每條線代表一筆測驗結果
        </p>
        <AssessmentCompareProfileLineChart items={items} />
      </div>

      <div className="rounded-xl border border-violet-100 bg-white/90 p-3">
        <p className="mb-2 text-xs font-bold text-gray-800">各項目差異長條圖</p>
        <AssessmentCompareRecordLegend
          items={items}
          variant="delta"
          className="mb-3"
        />
        <AssessmentCompareDeltaChart items={items} />
      </div>
    </div>
  );
}
