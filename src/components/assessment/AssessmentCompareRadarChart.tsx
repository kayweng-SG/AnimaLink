import { useMemo } from 'react';
import {
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  PointElement,
  RadialLinearScale,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js';
import { Radar } from 'react-chartjs-2';
import { ASSESSMENT_COMPARE_SERIES_COLORS } from '@/components/assessment/assessmentCompareSeriesColors';
import type { AssessmentDetail } from '@/lib/assessment/assessmentHistoryTypes';
import { formatAssessmentDateShort } from '@/lib/assessment/formatAssessmentDate';
import {
  radarToChartLabels,
  radarToChartValues,
  type RadarDimensions,
} from '@/lib/mapCBarqToRadar';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
);


type AssessmentCompareRadarChartProps = {
  items: AssessmentDetail[];
  height?: number;
};

export default function AssessmentCompareRadarChart({
  items,
  height = 260,
}: AssessmentCompareRadarChartProps) {
  const chartData = useMemo((): ChartData<'radar'> => {
    const datasets = items
      .filter((item) => item.radar)
      .map((item, index) => {
        const colors =
          ASSESSMENT_COMPARE_SERIES_COLORS[
            index % ASSESSMENT_COMPARE_SERIES_COLORS.length
          ];
        const label = `${formatAssessmentDateShort(item.completedAt)}${
          item.mbtiType ? ` · ${item.mbtiType}` : ''
        }`;

        return {
          label,
          data: radarToChartValues(item.radar as RadarDimensions),
          backgroundColor: colors.fill,
          borderColor: colors.stroke,
          pointBackgroundColor: colors.point,
          pointBorderColor: '#fff',
          pointHoverBackgroundColor: '#fff',
          pointHoverBorderColor: colors.stroke,
          borderWidth: 2,
        };
      });

    return {
      labels: radarToChartLabels(),
      datasets,
    };
  }, [items]);

  const options = useMemo(
    (): ChartOptions<'radar'> => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 700, easing: 'easeOutQuart' },
      scales: {
        r: {
          min: 0,
          max: 10,
          ticks: { stepSize: 2, display: false },
          grid: { color: 'rgba(0,0,0,0.06)' },
          angleLines: { color: 'rgba(0,0,0,0.06)' },
          pointLabels: {
            font: { size: 11, weight: 'bold' },
            color: '#6b7280',
          },
        },
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { boxWidth: 10, font: { size: 10 } },
        },
        tooltip: {
          callbacks: {
            label: (ctx) =>
              `${ctx.dataset.label ?? ''}: ${ctx.parsed.r ?? 0} 分`,
          },
        },
      },
    }),
    [],
  );

  if (chartData.datasets.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-gray-400">
        所選紀錄尚無雷達圖資料
      </p>
    );
  }

  return (
    <div style={{ height }}>
      <Radar data={chartData} options={options} />
    </div>
  );
}
