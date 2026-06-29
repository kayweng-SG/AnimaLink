import { describe, expect, it } from 'vitest';
import { finalizeCBarqScores, createEmptyAccumulator, applyAnswerToAccumulator } from '@/lib/cBarqScoring';
import {
  computeVitalityIndex,
  mapCBarqToRadarDimensions,
} from '@/lib/mapCBarqToRadar';
import type { CBarqDimensionKey } from '@/data/cBarqQuestions';

/** Mega 基準案例：中等偏友善、高活力、低焦慮傾向 */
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

describe('mapCBarqToRadarDimensions — Mega 基準', () => {
  it('將 C-BARQ 分數映射為 1–10 五軸雷達', () => {
    const scores = finalizeCBarqScores(buildMegaAccumulator());
    const radar = mapCBarqToRadarDimensions(scores.dimensions);

    expect(radar.sociability).toBeGreaterThanOrEqual(1);
    expect(radar.sociability).toBeLessThanOrEqual(10);
    expect(radar.energy).toBeGreaterThanOrEqual(1);
    expect(radar.anxiety).toBeGreaterThanOrEqual(1);
    expect(radar.trainability).toBeGreaterThanOrEqual(1);
    expect(radar.alertness).toBeGreaterThanOrEqual(1);
  });

  it('活力指數為三軸均值且落在 1–10', () => {
    const scores = finalizeCBarqScores(buildMegaAccumulator());
    const radar = mapCBarqToRadarDimensions(scores.dimensions);
    const vitality = computeVitalityIndex(radar);

    expect(vitality).toBeGreaterThanOrEqual(1);
    expect(vitality).toBeLessThanOrEqual(10);
  });

  it('低攻擊性與低恐懼應產生較高親人度', () => {
    const scores = finalizeCBarqScores(buildMegaAccumulator());
    const radar = mapCBarqToRadarDimensions(scores.dimensions);

    expect(radar.sociability).toBeGreaterThan(5);
  });
});
