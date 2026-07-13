import { useMemo } from 'react';
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { ASSESSMENT_COMPARE_SERIES_COLORS } from '@/components/assessment/assessmentCompareSeriesColors';
import AssessmentCompareSeriesLegend from '@/components/assessment/AssessmentCompareSeriesLegend';
import type { AssessmentDetail } from '@/lib/assessment/assessmentHistoryTypes';
import { formatAssessmentDateShort } from '@/lib/assessment/formatAssessmentDate';
import {
  buildAssessmentCompareProfileRows,
  profileRowLabels,
} from '@/lib/assessment/buildAssessmentCompareProfileRows';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
);

type AssessmentCompareProfileLineChartProps = {
  items: AssessmentDetail[];
};

export default function AssessmentCompareProfileLineChart({
  items,
}: AssessmentCompareProfileLineChartProps) {
  const rows = useMemo(() => buildAssessmentCompareProfileRows(items), [items]);
  const yLabels = useMemo(() => profileRowLabels(rows), [rows]);

  const chartData = useMemo((): ChartData<'line'> => {
    const datasets = items.map((item, itemIndex) => {
      const colors =
        ASSESSMENT_COMPARE_SERIES_COLORS[
          itemIndex % ASSESSMENT_COMPARE_SERIES_COLORS.length
        ];
      const label = `${formatAssessmentDateShort(item.completedAt)}${
        item.mbtiType ? ` · ${item.mbtiType}` : ''
      }`;

      return {
        label,
        data: rows.map((row, rowIndex) => ({
          x: row.values[itemIndex] ?? 0,
          y: rowIndex,
        })),
        borderColor: colors.stroke,
        backgroundColor: colors.point,
        pointBackgroundColor: colors.point,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 5,
        borderWidth: 2.5,
        tension: 0.25,
        fill: false,
      };
    });

    return { datasets };
  }, [items, rows]);

  const chartHeight = Math.min(560, Math.max(280, rows.length * 28 + 48));

  const options = useMemo(
    (): ChartOptions<'line'> => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 650, easing: 'easeOutQuart' },
      interaction: {
        mode: 'nearest',
        axis: 'y',
        intersect: false,
      },
      scales: {
        x: {
          type: 'linear',
          min: 0,
          max: 10,
          position: 'bottom',
          title: {
            display: true,
            text: '分數',
            font: { size: 11, weight: 'bold' },
            color: '#6b7280',
          },
          grid: { color: 'rgba(0,0,0,0.05)' },
          ticks: { stepSize: 2, font: { size: 10 } },
        },
        y: {
          type: 'category',
          labels: yLabels,
          offset: true,
          grid: { display: false },
          ticks: {
            font: { size: 10, weight: 'bold' },
            color: '#374151',
          },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (tooltipItems) => {
              const index = tooltipItems[0]?.parsed.y;
              if (typeof index !== 'number') return '';
              return yLabels[index] ?? '';
            },
            label: (ctx) => {
              const score = typeof ctx.parsed.x === 'number' ? ctx.parsed.x : 0;
              return `${ctx.dataset.label ?? ''}: ${score} 分`;
            },
          },
        },
      },
    }),
    [yLabels],
  );

  if (rows.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-gray-400">
        所選紀錄尚無可比較的分數資料
      </p>
    );
  }

  return (
    <div>
      <AssessmentCompareSeriesLegend items={items} className="mb-3" />
      <div style={{ height: chartHeight }}>
        <Line data={chartData} options={options} />
      </div>
    </div>
  );
}
