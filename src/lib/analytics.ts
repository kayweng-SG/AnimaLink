import { logger } from '@/lib/logger';

export type AnalyticsPayload = Record<string, string | number | boolean | null>;

export type AnalyticsSink = (
  eventName: string,
  payload: AnalyticsPayload,
) => void;

let analyticsSink: AnalyticsSink | null = null;

export function bindAnalyticsSink(sink: AnalyticsSink | null): void {
  analyticsSink = sink;
}

export function trackEvent(eventName: string, payload?: AnalyticsPayload): void {
  const nextPayload = payload ?? {};
  logger.info(`[analytics] ${eventName}`, nextPayload);
  try {
    analyticsSink?.(eventName, nextPayload);
  } catch (error) {
    logger.error('analytics sink failed', error, { eventName });
  }
}
