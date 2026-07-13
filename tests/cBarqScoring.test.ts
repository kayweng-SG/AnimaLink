import { describe, expect, it } from 'vitest';
import {
  createEmptyAccumulator,
  finalizeCBarqScores,
  normalizeCBarqDimensions,
  scaleDimensionScore,
} from '@/lib/cBarqScoring';
import { C_BARQ_SCORING_QUESTIONS } from '@/data/cBarqQuestions';
import { buildMegaScenarioAccumulator } from './helpers/buildMegaScenarioAccumulator';

describe('cBarqScoring — Mega 情境基準', () => {
  it('finalizeCBarqScores 產出 14 個子量表且分數在 1–10', () => {
    const result = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const values = Object.values(result.dimensions);

    expect(values).toHaveLength(14);
    for (const score of values) {
      expect(score).toBeGreaterThanOrEqual(1);
      expect(score).toBeLessThanOrEqual(10);
    }
  });

  it('payload version 2 且含 14 題情境計分', () => {
    const result = finalizeCBarqScores(buildMegaScenarioAccumulator());
    expect(result.version).toBe(2);
    expect(result.scoring_question_count).toBe(C_BARQ_SCORING_QUESTIONS.length);
  });

  it('情境題涵蓋可訓練性與活力子量表', () => {
    const result = finalizeCBarqScores(buildMegaScenarioAccumulator());
    expect(result.dimensions.trainability).toBeGreaterThan(5);
    expect(result.dimensions.energy_level).toBeGreaterThan(4);
  });

  it('db_columns 與 dimensions 對應一致', () => {
    const result = finalizeCBarqScores(buildMegaScenarioAccumulator());
    expect(result.db_columns.strangeraggr).toBe(
      result.dimensions.stranger_directed_aggression,
    );
    expect(result.db_columns.excitability).toBe(result.dimensions.excitability);
  });

  it('scaleDimensionScore 在無權重時回傳最低分', () => {
    expect(scaleDimensionScore(0, 0)).toBe(1);
  });

  it('normalizeCBarqDimensions 補齊 legacy 七維', () => {
    const normalized = normalizeCBarqDimensions({
      stranger_directed_aggression: 3,
      excitability: 7,
    });
    expect(normalized.dog_rivalry).toBe(5);
    expect(normalized.stranger_directed_aggression).toBe(3);
  });

  it('framework 固定為 C-BARQ', () => {
    const result = finalizeCBarqScores(buildMegaScenarioAccumulator());
    expect(result.framework).toBe('C-BARQ');
  });

  it('未作答子量表維持最低分', () => {
    const result = finalizeCBarqScores(createEmptyAccumulator());
    expect(result.dimensions.stranger_directed_aggression).toBe(1);
  });
});
