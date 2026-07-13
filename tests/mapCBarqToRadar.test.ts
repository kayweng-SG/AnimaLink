import { describe, expect, it } from 'vitest';
import { finalizeCBarqScores } from '@/lib/cBarqScoring';
import {
  classifyCBarqScore,
  computeVitalityIndex,
  describeRadarDimension,
  mapCBarqToRadarDimensions,
} from '@/lib/mapCBarqToRadar';
import { buildMegaScenarioAccumulator } from './helpers/buildMegaScenarioAccumulator';

describe('mapCBarqToRadarDimensions — Mega 情境基準', () => {
  it('將 C-BARQ 14 子量表映射為 1–10 五軸雷達', () => {
    const scores = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const radar = mapCBarqToRadarDimensions(scores.dimensions);

    expect(radar.sociability).toBeGreaterThanOrEqual(1);
    expect(radar.sociability).toBeLessThanOrEqual(10);
    expect(radar.energy).toBeGreaterThanOrEqual(1);
    expect(radar.anxiety).toBeGreaterThanOrEqual(1);
    expect(radar.trainability).toBeGreaterThanOrEqual(1);
    expect(radar.alertness).toBeGreaterThanOrEqual(1);
  });

  it('活力指數為三軸均值且落在 1–10', () => {
    const scores = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const radar = mapCBarqToRadarDimensions(scores.dimensions);
    const vitality = computeVitalityIndex(radar);

    expect(vitality).toBeGreaterThanOrEqual(1);
    expect(vitality).toBeLessThanOrEqual(10);
  });

  it('友善情境應產生較高親人度', () => {
    const scores = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const radar = mapCBarqToRadarDimensions(scores.dimensions);

    expect(radar.sociability).toBeGreaterThan(5);
  });

  it('高配合訓練情境應提升服從性軸', () => {
    const scores = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const radar = mapCBarqToRadarDimensions(scores.dimensions);

    expect(radar.trainability).toBeGreaterThan(5);
  });
});

describe('classifyCBarqScore', () => {
  it('分段對應嚴重度帶', () => {
    expect(classifyCBarqScore(2)).toBe('low');
    expect(classifyCBarqScore(5)).toBe('moderate');
    expect(classifyCBarqScore(8)).toBe('elevated');
  });
});

describe('describeRadarDimension', () => {
  it('為五軸分數提供飼主可讀描述', () => {
    expect(describeRadarDimension('sociability', 8)).toContain('親人');
    expect(describeRadarDimension('anxiety', 3)).toContain('穩定');
    expect(describeRadarDimension('energy', 5)).toContain('適中');
  });
});
