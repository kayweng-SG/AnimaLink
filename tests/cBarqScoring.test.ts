import { describe, expect, it } from 'vitest';
import {
  applyAnswerToAccumulator,
  createEmptyAccumulator,
  finalizeCBarqScores,
  scaleDimensionScore,
} from '@/lib/cBarqScoring';
import type { CBarqDimensionKey } from '@/data/cBarqQuestions';

/** Mega 基準測試案例答案 */
function buildMegaAccumulator() {
  let acc = createEmptyAccumulator();
  const answers: Array<[CBarqDimensionKey, number, number]> = [
    ['stranger_directed_aggression', 1, 2],
    ['dog_fear', 1, 2],
    ['owner_directed_aggression', 0, 1],
    ['dog_directed_aggression', 0, 1],
    ['separation_related_problems', 1, 2],
    ['excitability', 3, 2],
    ['attachment_attention_seeking', 1, 1],
  ];
  for (const [dim, value, weight] of answers) {
    acc = applyAnswerToAccumulator(acc, dim, value, weight);
  }
  return acc;
}

describe('cBarqScoring — Mega 基準', () => {
  it('finalizeCBarqScores 產出 7 個維度且分數在 1–10', () => {
    const result = finalizeCBarqScores(buildMegaAccumulator());
    const values = Object.values(result.dimensions);

    expect(values).toHaveLength(7);
    for (const score of values) {
      expect(score).toBeGreaterThanOrEqual(1);
      expect(score).toBeLessThanOrEqual(10);
    }
  });

  it('db_columns 與 dimensions 對應一致', () => {
    const result = finalizeCBarqScores(buildMegaAccumulator());
    expect(result.db_columns.strangeraggr).toBe(
      result.dimensions.stranger_directed_aggression,
    );
    expect(result.db_columns.excitability).toBe(result.dimensions.excitability);
  });

  it('scaleDimensionScore 在無權重時回傳最低分', () => {
    expect(scaleDimensionScore(0, 0)).toBe(1);
  });

  it('framework 固定為 C-BARQ', () => {
    const result = finalizeCBarqScores(buildMegaAccumulator());
    expect(result.framework).toBe('C-BARQ');
  });
});
