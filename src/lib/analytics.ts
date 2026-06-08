type AnalyticsPayload = Record<string, string | number | boolean | null>;

export function trackEvent(eventName: string, payload?: AnalyticsPayload): void {
  if (import.meta.env.DEV) {
    console.info('[analytics]', eventName, payload ?? {});
  }
}
