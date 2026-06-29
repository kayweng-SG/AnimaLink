import { logger } from '@/lib/logger';

type AnalyticsPayload = Record<string, string | number | boolean | null>;

export function trackEvent(eventName: string, payload?: AnalyticsPayload): void {
  logger.info(`[analytics] ${eventName}`, payload ?? {});
}
