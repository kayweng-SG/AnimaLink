import { describe, expect, it } from 'vitest';
import { composeTrendInsights } from '@/lib/trends/composeTrendInsights';
import type { BehaviorTrendSnapshot } from '@/lib/trends/aggregateBehaviorTrends';

function buildSnapshot(
  overrides: Partial<BehaviorTrendSnapshot> = {},
): BehaviorTrendSnapshot {
  return {
    days: 7,
    totalCheckIns: 5,
    avgPhysio: 2.2,
    avgEmotion: 3.1,
    series: [
      {
        date: '2026-07-01',
        label: '7/1',
        checkInCount: 1,
        physioScore: 2,
        emotionScore: 2.5,
      },
      {
        date: '2026-07-02',
        label: '7/2',
        checkInCount: 1,
        physioScore: 3,
        emotionScore: 3,
      },
    ],
    heatmap: [],
    ...overrides,
  };
}

describe('composeTrendInsights', () => {
  it('mentions external events when provided', () => {
    const summary = composeTrendInsights('Mega', buildSnapshot(), [
      {
        id: 'evt-1',
        pet_id: 'pet-1',
        event_date: '2026-07-01',
        event_type: 'fireworks',
        note: null,
        created_by: null,
        create_date: '2026-07-01T00:00:00Z',
        delete_date: null,
      },
    ]);

    expect(summary.paragraphs.some((p) => p.includes('外部事件'))).toBe(true);
    expect(summary.paragraphs.some((p) => p.includes('煙火'))).toBe(true);
  });

  it('correlates external events with low score days', () => {
    const summary = composeTrendInsights('Mega', buildSnapshot(), [
      {
        id: 'evt-1',
        pet_id: 'pet-1',
        event_date: '2026-07-01',
        event_type: 'vet_visit',
        note: null,
        created_by: null,
        create_date: '2026-07-01T00:00:00Z',
        delete_date: null,
      },
    ]);

    expect(summary.paragraphs.some((p) => p.includes('偏低'))).toBe(true);
  });
});
