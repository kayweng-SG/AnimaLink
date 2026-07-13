import { describe, expect, it } from 'vitest';
import {
  buildAssessmentRadarSvg,
  buildAssessmentSectionHtml,
  buildBehaviorSectionHtml,
  classifyBehaviorScoreTone,
  classifyRadarScoreTone,
} from '@/lib/export/clinicalReportCharts';

describe('classifyRadarScoreTone', () => {
  it('親人度高為綠、低為紅', () => {
    expect(classifyRadarScoreTone('sociability', 8)).toBe('good');
    expect(classifyRadarScoreTone('sociability', 5)).toBe('neutral');
    expect(classifyRadarScoreTone('sociability', 2)).toBe('bad');
  });

  it('焦慮度低為綠、高為紅', () => {
    expect(classifyRadarScoreTone('anxiety', 2)).toBe('good');
    expect(classifyRadarScoreTone('anxiety', 5)).toBe('neutral');
    expect(classifyRadarScoreTone('anxiety', 8)).toBe('bad');
  });
});

describe('buildAssessmentRadarSvg', () => {
  it('產出含五軸標籤的 SVG', () => {
    const svg = buildAssessmentRadarSvg({
      sociability: 7,
      trainability: 6,
      energy: 8,
      alertness: 4,
      anxiety: 3,
    });
    expect(svg).toContain('親人度 7');
    expect(svg).toContain('焦慮度 3');
    expect(svg).toContain('<polygon');
  });
});

describe('buildAssessmentSectionHtml', () => {
  it('含雷達圖與色標分數卡', () => {
    const html = buildAssessmentSectionHtml({
      mbtiType: 'ESTJ',
      framework: 'C-BARQ',
      completedAt: '2026-06-01',
      vitalityIndex: 7,
      anxietyScore: 5,
      dimensions: [
        { key: 'sociability', label: '親人度', score: 5 },
        { key: 'trainability', label: '服從性', score: 7 },
        { key: 'energy', label: '活動量', score: 7 },
        { key: 'alertness', label: '警惕性', score: 6 },
        { key: 'anxiety', label: '焦慮度', score: 5 },
      ],
      summaryText: '測驗摘要',
    });

    expect(html).toContain('radar-chart');
    expect(html).toContain('score-chip');
    expect(html).toContain('section-summary-top');
    expect(html).toContain('測驗摘要');
    expect(html.indexOf('測驗摘要')).toBeLessThan(html.indexOf('radar-chart'));
  });
});

describe('buildBehaviorSectionHtml', () => {
  it('含統計卡與進度條', () => {
    const html = buildBehaviorSectionHtml({
      dateRangeStart: '2026-06-22',
      dateRangeEnd: '2026-07-06',
      checkInDays: 2,
      avgActivityLevel: 3.2,
      avgEmotionLevel: 4,
      activityBaseline: 3.5,
      emotionBaseline: 4.1,
      categories: [
        { subCategory: 'WALK', label: '散步', recordCount: 2, avgRating: 3.5 },
        { subCategory: 'MOOD', label: '情緒', recordCount: 2, avgRating: 4 },
      ],
      dailySeries: [],
      summaryText: '區間摘要',
    });

    expect(html).toContain('stat-card');
    expect(html).toContain('metric-bar-fill');
    expect(html).toContain('metric-bar-baseline');
    expect(classifyBehaviorScoreTone(4)).toBe('good');
    expect(html.indexOf('區間摘要')).toBeLessThan(html.indexOf('class="stat-card"'));
  });
});
