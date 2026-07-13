import { describe, expect, it } from 'vitest';
import { PET_MBTI_MATRIX_SUMMARIES } from '@/data/petMbtiMatrixSummaries';
import { PET_MBTI_AXIS_POLE_TRAITS_ZH } from '@/data/petMbtiAxisReference';

describe('petMbtiMatrixSummaries', () => {
  it('涵蓋 16 型且各有關鍵詞與總結句', () => {
    expect(Object.keys(PET_MBTI_MATRIX_SUMMARIES)).toHaveLength(16);
    for (const entry of Object.values(PET_MBTI_MATRIX_SUMMARIES)) {
      expect(entry.traitKeywordsZh.length).toBeGreaterThanOrEqual(6);
      expect(entry.matrixSummaryZh.length).toBeGreaterThan(10);
    }
  });
});

describe('petMbtiAxisReference', () => {
  it('四軸各有高低極性特質描述', () => {
    for (const poles of Object.values(PET_MBTI_AXIS_POLE_TRAITS_ZH)) {
      expect(poles.high.traits.length).toBeGreaterThanOrEqual(3);
      expect(poles.low.traits.length).toBeGreaterThanOrEqual(3);
    }
  });
});
