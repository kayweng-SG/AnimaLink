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

type PersonalityRadarChartProps = {
  dimensions: RadarDimensions;
  petName?: string;
  breedNorm?: RadarDimensions | null;
  className?: string;
  height?: number;
};

export default function PersonalityRadarChart({
  dimensions,
  petName = '寵物',
  breedNorm = null,
  className = '',
  height = 220,
}: PersonalityRadarChartProps) {
  const chartData = useMemo((): ChartData<'radar'> => {
    const datasets: ChartData<'radar'>['datasets'] = [
      {
        label: petName,
        data: radarToChartValues(dimensions),
        backgroundColor: 'rgba(249, 115, 22, 0.35)',
        borderColor: 'rgba(249, 115, 22, 1)',
        pointBackgroundColor: 'rgba(249, 115, 22, 1)',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: 'rgba(249, 115, 22, 1)',
        borderWidth: 2,
      },
    ];

    if (breedNorm) {
      datasets.push({
        label: '品種常模',
        data: radarToChartValues(breedNorm),
        backgroundColor: 'rgba(156, 163, 175, 0.2)',
        borderColor: 'rgba(156, 163, 175, 1)',
        pointBackgroundColor: 'rgba(156, 163, 175, 1)',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: 'rgba(156, 163, 175, 1)',
        borderWidth: 2,
        borderDash: [5, 5],
      });
    }

    return {
      labels: radarToChartLabels(),
      datasets,
    };
  }, [dimensions, petName, breedNorm]);

  const options = useMemo(
    (): ChartOptions<'radar'> => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 800,
        easing: 'easeOutQuart',
      },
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
          labels: { boxWidth: 10, font: { size: 11 } },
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

  return (
    <div className={className} style={{ height }}>
      <Radar data={chartData} options={options} />
    </div>
  );
}
