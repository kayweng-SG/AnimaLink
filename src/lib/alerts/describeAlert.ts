import type { AlertEventRow } from '@/types/database';

export const ALERT_METRIC_LABELS: Record<string, string> = {
  activity_level: '活動量',
  emotion_level: '情緒指標',
};

export const ALERT_SEVERITY_LABELS: Record<string, string> = {
  info: '提醒',
  warning: '注意',
  critical: '緊急',
};

export function getAlertMetricLabel(metricKey: string): string {
  return ALERT_METRIC_LABELS[metricKey] ?? metricKey;
}

export function getAlertHeadline(alert: Pick<AlertEventRow, 'metric_key' | 'delta_percent'>): string {
  const metricLabel = getAlertMetricLabel(alert.metric_key);
  return `${metricLabel}較個人基準下降 ${alert.delta_percent}%`;
}

export function buildAlertChatPrompt(
  alert: Pick<
    AlertEventRow,
    'metric_key' | 'delta_percent' | 'baseline_value' | 'current_value' | 'guidance_title'
  >,
  petName: string,
): string {
  const metricLabel = getAlertMetricLabel(alert.metric_key);
  const guidanceHint = alert.guidance_title ? `（系統提示：${alert.guidance_title}）` : '';
  return `${petName} 的${metricLabel}較個人基準下降 ${alert.delta_percent}%（基準 ${alert.baseline_value} → 今日 ${alert.current_value}）${guidanceHint}。請依據我們的歷史紀錄，給我飼主可行的觀察步驟與何時該就醫的建議。`;
}

export function isCriticalAlert(severity: string | null | undefined): boolean {
  return severity === 'critical';
}
