import { useMemo } from 'react';
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type Chart,
  type ChartData,
  type ChartOptions,
  type Plugin,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { BehaviorTrendSnapshot } from '@/lib/trends/aggregateBehaviorTrends';
import {
  buildEventMarkerIndex,
  formatEventMarkerLabel,
  type EventMarkerIndex,
} from '@/lib/trends/chartEventMarkers';
import { EXTERNAL_EVENT_TYPE_LABELS } from '@/lib/trends/fetchExternalEvents';
import type { PetExternalEventRow } from '@/types/database';

const eventMarkerPlugin: Plugin<'line'> = {
  id: 'eventMarkerLines',
  afterDatasetsDraw(chart: Chart<'line'>) {
    const pluginOptions = chart.options.plugins as
      | { eventMarkerLines?: { markers: EventMarkerIndex } }
      | undefined;
    const markers = pluginOptions?.eventMarkerLines?.markers;
    if (!markers || markers.size === 0) return;

    const { ctx, chartArea, scales } = chart;
    const xScale = scales.x;
    if (!xScale || !chartArea) return;

    ctx.save();
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);

    for (const index of markers.keys()) {
      const x = xScale.getPixelForValue(index);
      ctx.beginPath();
      ctx.moveTo(x, chartArea.top);
      ctx.lineTo(x, chartArea.bottom);
      ctx.stroke();
    }

    ctx.restore();
  },
};

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  eventMarkerPlugin,
);

type BehaviorTrendChartProps = {
  snapshot: BehaviorTrendSnapshot;
  externalEvents?: PetExternalEventRow[];
  height?: number;
};

export default function BehaviorTrendChart({
  snapshot,
  externalEvents = [],
  height = 220,
}: BehaviorTrendChartProps) {
  const markerIndex = useMemo(
    () => buildEventMarkerIndex(snapshot.series, externalEvents),
    [snapshot.series, externalEvents],
  );

  const chartData = useMemo<ChartData<'line'>>(() => {
    const labels = snapshot.series.map((p) => p.label);
    return {
      labels,
      datasets: [
        {
          label: '活動量',
          data: snapshot.series.map((p) => p.physioScore),
          borderColor: '#EA580C',
          backgroundColor: 'rgba(234, 88, 12, 0.12)',
          tension: 0.35,
          spanGaps: true,
          pointRadius: 4,
        },
        {
          label: '情緒',
          data: snapshot.series.map((p) => p.emotionScore),
          borderColor: '#DB2777',
          backgroundColor: 'rgba(219, 39, 119, 0.1)',
          tension: 0.35,
          spanGaps: true,
          pointRadius: 4,
        },
      ],
    };
  }, [snapshot]);

  const options = useMemo<ChartOptions<'line'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { boxWidth: 10, font: { size: 10 } },
        },
        tooltip: {
          callbacks: {
            afterBody: (items) => {
              const index = items[0]?.dataIndex;
              if (index == null) return [];
              const events = markerIndex.get(index);
              if (!events?.length) return [];
              return [`外部事件：${formatEventMarkerLabel(events)}`];
            },
            label: (ctx) => {
              const value = ctx.parsed.y;
              return value == null
                ? `${ctx.dataset.label}: 無資料`
                : `${ctx.dataset.label}: ${value}/5`;
            },
          },
        },
        eventMarkerLines: { markers: markerIndex },
      },
      scales: {
        y: {
          min: 1,
          max: 5,
          ticks: { stepSize: 1, font: { size: 10 } },
          grid: { color: 'rgba(0,0,0,0.05)' },
        },
        x: {
          ticks: { font: { size: 10 } },
          grid: { display: false },
        },
      },
    }),
    [markerIndex],
  );

  const legendEvents = useMemo(() => {
    const seen = new Set<string>();
    return externalEvents.filter((e) => {
      if (seen.has(e.id)) return false;
      seen.add(e.id);
      return snapshot.series.some((p) => p.date === e.event_date);
    });
  }, [externalEvents, snapshot.series]);

  return (
    <div>
      <div style={{ height }}>
        <Line data={chartData} options={options} />
      </div>
      {legendEvents.length > 0 && (
        <ul className="mt-2 space-y-1">
          {legendEvents.map((event) => (
            <li
              key={event.id}
              className="flex items-center gap-2 text-[10px] text-violet-700"
            >
              <span
                className="inline-block h-3 w-0.5 border-l border-dashed border-violet-400"
                aria-hidden
              />
              <span className="font-bold">{event.event_date}</span>
              <span>
                {EXTERNAL_EVENT_TYPE_LABELS[event.event_type] ?? event.event_type}
                {event.note ? ` · ${event.note}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
