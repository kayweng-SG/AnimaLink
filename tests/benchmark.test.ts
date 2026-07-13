import { describe, expect, it } from 'vitest';
import { resolveBenchmarkBreedGroup } from '@/lib/benchmark/resolveBenchmarkBreedGroup';
import { getBenchmarkKnowledgeHint } from '@/lib/benchmark/getBenchmarkKnowledgeHint';
import type { BenchmarkMetricComparison } from '@/lib/benchmark/fetchBenchmarkComparison';

describe('resolveBenchmarkBreedGroup', () => {
  it('maps small breed to small group', () => {
    expect(resolveBenchmarkBreedGroup('吉娃娃')).toBe('small');
  });

  it('maps medium breed to medium group', () => {
    expect(resolveBenchmarkBreedGroup('邊境牧羊犬')).toBe('medium');
  });

  it('maps large breed to large group', () => {
    expect(resolveBenchmarkBreedGroup('黃金獵犬')).toBe('large');
  });

  it('falls back to all for unknown breed', () => {
    expect(resolveBenchmarkBreedGroup('特殊混種犬')).toBe('all');
    expect(resolveBenchmarkBreedGroup(null)).toBe('all');
  });
});

describe('getBenchmarkKnowledgeHint', () => {
  const baseMetric: BenchmarkMetricComparison = {
    metricKey: 'activity_level',
    metricLabel: '活動量',
    petValue: 2.5,
    normP50: 4,
    normP25: 3,
    normP75: 5,
    deltaFromNorm: -1.5,
    matchedWeightBand: 'all',
    reassurance: '',
  };

  it('returns hint when activity is below norm', () => {
    const hint = getBenchmarkKnowledgeHint(baseMetric);
    expect(hint?.title).toContain('活動量');
    expect(hint?.chatPrompt).toBeTruthy();
  });

  it('returns null when delta is within normal range', () => {
    const hint = getBenchmarkKnowledgeHint({
      ...baseMetric,
      deltaFromNorm: 0.2,
    });
    expect(hint).toBeNull();
  });

  it('returns emotion hint for low emotion metric', () => {
    const hint = getBenchmarkKnowledgeHint({
      ...baseMetric,
      metricKey: 'emotion_level',
      deltaFromNorm: -1,
    });
    expect(hint?.title).toContain('情緒');
  });
});
