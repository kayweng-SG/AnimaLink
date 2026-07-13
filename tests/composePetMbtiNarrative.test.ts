import { describe, expect, it } from 'vitest';
import { composePetMbtiNarrative } from '@/lib/assessment/composePetMbtiNarrative';
import { derivePetMbtiFromCBarq } from '@/lib/assessment/derivePetMbtiType';
import { finalizeCBarqScores } from '@/lib/cBarqScoring';
import { mapCBarqToRadarDimensions } from '@/lib/mapCBarqToRadar';
import { buildMegaScenarioAccumulator } from './helpers/buildMegaScenarioAccumulator';

describe('composePetMbtiNarrative', () => {
  it('產出特質、行為、社交與照護深度段落', () => {
    const scores = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const derivation = derivePetMbtiFromCBarq(scores.dimensions);
    const radar = mapCBarqToRadarDimensions(scores.dimensions);
    const narrative = composePetMbtiNarrative(
      'Mega',
      derivation,
      scores.dimensions,
      radar,
    );

    expect(narrative.personalityParagraph).toContain('Mega');
    expect(narrative.personalityParagraph).toContain('僅描述寵物行為特質');
    expect(narrative.matrixSummary).toContain('外向');
    expect(narrative.traitKeywords.length).toBeGreaterThan(0);
    expect(narrative.behaviorParagraph).toContain('日常行為表現');
    expect(narrative.axisInsights).toHaveLength(4);
    expect(narrative.streamingSections.length).toBeGreaterThanOrEqual(5);
    expect(narrative.streamingSections[0].heading).toBe('類型總覽');
    expect(narrative.streamingText).toContain('\n\n');
  });

  it('Mega 基準為 ESTP 極限運動狂熱者', () => {
    const scores = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const derivation = derivePetMbtiFromCBarq(scores.dimensions);
    const narrative = composePetMbtiNarrative(
      'Mega',
      derivation,
      scores.dimensions,
    );

    expect(derivation.mbtiType).toBe('ESTP');
    expect(narrative.personalityParagraph).toContain('極限運動狂熱者');
  });
});
