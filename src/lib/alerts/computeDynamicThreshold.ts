import type { LifeStage } from '@/lib/alerts/computeLifeStage';

export type AlertThresholdConfig = {
  id: string;
  metric_key: string;
  life_stage: string | null;
  drop_percent_threshold: number;
};

const DEFAULT_DROP_PERCENT: Record<string, Record<LifeStage, number>> = {
  activity_level: { PUPPY: 35, ADULT: 25, SENIOR: 15 },
  emotion_level: { PUPPY: 30, ADULT: 25, SENIOR: 20 },
};

/** 依生命階段選擇動態預警閾值（% 下降） */
export function resolveDropThresholdPercent(
  metricKey: string,
  lifeStage: LifeStage,
  configs: AlertThresholdConfig[],
): number {
  const exact = configs.find(
    (c) =>
      c.metric_key === metricKey &&
      c.life_stage === lifeStage &&
      c.drop_percent_threshold > 0,
  );
  if (exact) return exact.drop_percent_threshold;

  const fallback = configs.find(
    (c) => c.metric_key === metricKey && c.life_stage == null,
  );
  if (fallback) return fallback.drop_percent_threshold;

  return DEFAULT_DROP_PERCENT[metricKey]?.[lifeStage] ?? 25;
}

export function shouldTriggerDropAlert(
  baseline: number,
  current: number,
  dropPercentThreshold: number,
): boolean {
  if (baseline <= 0 || current < 0) return false;
  const dropPercent = ((baseline - current) / baseline) * 100;
  return dropPercent >= dropPercentThreshold;
}

export function computeDeltaPercent(baseline: number, current: number): number {
  if (baseline <= 0) return 0;
  return Math.round(((baseline - current) / baseline) * 1000) / 10;
}
