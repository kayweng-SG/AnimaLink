import { describe, expect, it } from 'vitest';
import { composeCBarqReportSummary } from '@/lib/assessment/composeCBarqReportSummary';
import { finalizeCBarqScores } from '@/lib/cBarqScoring';
import { buildMegaScenarioAccumulator } from './helpers/buildMegaScenarioAccumulator';

describe('composeCBarqReportSummary', () => {
  it('產出 14 項 insights 與寵物導向標題', () => {
    const scores = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const summary = composeCBarqReportSummary('Mega', scores.dimensions);

    expect(summary.insights).toHaveLength(14);
    expect(summary.headline).toContain('Mega');
    expect(summary.overview).toContain('僅描述寵物行為特質');
    expect(summary.traitNarrative.length).toBeGreaterThan(10);
    expect(summary.behaviorNarrative.length).toBeGreaterThan(10);
    expect(summary.insights[0].traitDescription.length).toBeGreaterThan(0);
    expect(summary.insights[0].behaviorDescription.length).toBeGreaterThan(0);
  });

  it('偏高子量表含行動建議', () => {
    const scores = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const elevated = { ...scores.dimensions, excitability: 9 };
    const summary = composeCBarqReportSummary('Mega', elevated);

    expect(summary.elevatedSubscales.length).toBeGreaterThan(0);
    expect(summary.elevatedSubscales[0].actionHint.length).toBeGreaterThan(0);
  });
});
