import {
  describeBaselineAnxiety,
  describeBaselineVitality,
  describeTodayEmotion,
  describeTodayPhysio,
} from '@/lib/dashboard/describeDashboardMetrics';
import {
  describeRadarDimension,
  type RadarDimensions,
} from '@/lib/mapCBarqToRadar';

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function formatExportMetricValue(
  value: string | number | null | undefined,
  description?: string | null,
): string {
  if (value == null || value === '') return '';
  const formatted = typeof value === 'number' ? formatNumber(value) : String(value);
  if (!description) return formatted;
  return `${formatted} · ${description}`;
}

export function formatRadarScoreExport(
  key: keyof RadarDimensions,
  score: number,
): string {
  return formatExportMetricValue(score, describeRadarDimension(key, score));
}

export function formatVitalityIndexExport(score: number | null | undefined): string {
  return formatExportMetricValue(score, describeBaselineVitality(score)?.statusLabel);
}

export function formatAnxietyIndexExport(score: number | null | undefined): string {
  return formatExportMetricValue(score, describeBaselineAnxiety(score)?.statusLabel);
}

export function formatActivityScoreExport(score: number | null | undefined): string {
  return formatExportMetricValue(score, describeTodayPhysio(score)?.statusLabel);
}

export function formatEmotionScoreExport(score: number | null | undefined): string {
  return formatExportMetricValue(score, describeTodayEmotion(score)?.statusLabel);
}

export function formatCategoryRatingExport(
  subCategory: string,
  avgRating: number | null,
  recordCount: number,
): string {
  if (avgRating == null) return String(recordCount);
  const kind = subCategory.toUpperCase() === 'MOOD' ? 'emotion' : 'physio';
  const description =
    kind === 'emotion'
      ? describeTodayEmotion(avgRating)?.statusLabel
      : describeTodayPhysio(avgRating)?.statusLabel;
  return `${formatExportMetricValue(avgRating, description)} (${recordCount} 筆)`;
}
