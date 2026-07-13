import { useMemo } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import type { AssessmentDetail } from '@/lib/assessment/assessmentHistoryTypes';
import { C_BARQ_DIMENSION_LABEL_ZH, type CBarqDimensionKey } from '@/data/cBarqDimensions';
import { normalizeCBarqDimensions } from '@/lib/cBarqScoring';import { RADAR_LABEL_ZH, type RadarDimensions } from '@/lib/mapCBarqToRadar';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

type CompareDeltaRow = {
  key: string;
  label: string;
  delta: number;
};

function buildDeltaRows(items: AssessmentDetail[]): CompareDeltaRow[] {
  if (items.length < 2) return [];

  const first = items[0];
  const last = items[items.length - 1];
  const rows: CompareDeltaRow[] = [];

  const radarKeys = Object.keys(RADAR_LABEL_ZH) as (keyof RadarDimensions)[];
  for (const key of radarKeys) {
    const start = first.radar?.[key];
    const end = last.radar?.[key];
    if (start == null || end == null) continue;
    rows.push({
      key,
      label: RADAR_LABEL_ZH[key],
      delta: Number((end - start).toFixed(1)),
    });
  }

  const dimensionKeys = Object.keys(
    C_BARQ_DIMENSION_LABEL_ZH,
  ) as CBarqDimensionKey[];

  for (const key of dimensionKeys) {
    const startDims = first.assessmentResult
      ? normalizeCBarqDimensions(first.assessmentResult.dimensions)
      : null;
    const endDims = last.assessmentResult
      ? normalizeCBarqDimensions(last.assessmentResult.dimensions)
      : null;
    if (!startDims || !endDims) continue;
    rows.push({
      key,
      label: C_BARQ_DIMENSION_LABEL_ZH[key],
      delta: Number((endDims[key] - startDims[key]).toFixed(1)),
    });
  }

  return rows;
}

type AssessmentCompareDeltaChartProps = {
  items: AssessmentDetail[];
  height?: number;
};

export default function AssessmentCompareDeltaChart({
  items,
  height,
}: AssessmentCompareDeltaChartProps) {
  const rows = useMemo(() => buildDeltaRows(items), [items]);
  const chartHeight = height ?? Math.min(480, Math.max(220, rows.length * 22));

  const chartData = useMemo((): ChartData<'bar'> => {
    return {
      labels: rows.map((row) => row.label),
      datasets: [
        {
          label: '差異（末筆 − 首筆）',
          data: rows.map((row) => row.delta),
          backgroundColor: rows.map((row) =>
            row.delta > 0
              ? 'rgba(245, 158, 11, 0.75)'
              : row.delta < 0
                ? 'rgba(14, 165, 233, 0.75)'
                : 'rgba(156, 163, 175, 0.6)',
          ),
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    };
  }, [rows]);

  const options = useMemo(
    (): ChartOptions<'bar'> => ({
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 600, easing: 'easeOutQuart' },
      scales: {
        x: {
          grid: { color: 'rgba(0,0,0,0.05)' },
          ticks: { font: { size: 10 } },
        },
        y: {
          grid: { display: false },
          ticks: { font: { size: 10, weight: 'bold' } },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const value = ctx.parsed.x ?? 0;
              const sign = value > 0 ? '+' : '';
              return `${sign}${value}`;
            },
          },
        },
      },
    }),
    [],
  );

  if (items.length < 2) return null;

  if (rows.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-gray-400">
        無法計算差異圖表
      </p>
    );
  }

  return (
    <div style={{ height: chartHeight }}>
      <Bar data={chartData} options={options} />
    </div>
  );
}
