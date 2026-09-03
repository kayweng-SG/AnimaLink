import { afterEach, describe, expect, it } from 'vitest';
import {
  bindAnalyticsSink,
  trackEvent,
  type AnalyticsPayload,
} from '@/lib/analytics';

describe('trackEvent persist sink', () => {
  afterEach(() => {
    bindAnalyticsSink(null);
  });

  it('forwards events to the bound sink without throwing', () => {
    const captured: Array<{ name: string; payload: AnalyticsPayload }> = [];
    bindAnalyticsSink((name, payload) => {
      captured.push({ name, payload });
    });

    trackEvent('rag_citation_opened', {
      pet_id: 'mega-pet',
      chunk_id: 'otitis-1',
    });

    expect(captured).toEqual([
      {
        name: 'rag_citation_opened',
        payload: { pet_id: 'mega-pet', chunk_id: 'otitis-1' },
      },
    ]);
  });

  it('swallows sink errors so UI never breaks', () => {
    bindAnalyticsSink(() => {
      throw new Error('offline');
    });
    expect(() => trackEvent('rag_chat_viewed')).not.toThrow();
  });
});
