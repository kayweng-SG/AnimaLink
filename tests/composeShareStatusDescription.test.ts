import { describe, expect, it } from 'vitest';
import { buildReportSummarySectionHtml } from '@/lib/export/buildReportSummarySectionHtml';
import { composeShareStatusDescription } from '@/lib/share/composeShareStatusDescription';

describe('composeShareStatusDescription', () => {
  it('builds headline and tags from pet and behavior data', () => {
    const result = composeShareStatusDescription({
      pet: {
        name: 'Mega',
        breedLabel: '黃金獵犬',
        lifeStage: 'ADULT',
        species: 'dog',
        birthDate: '2020-01-01',
        currentWeightKg: 28,
      },
      assessment: {
        mbtiType: 'ESTP',
        framework: 'C-BARQ',
        completedAt: '2026-06-01',
        vitalityIndex: 7,
        anxietyScore: 4,
        dimensions: [],
        summaryText: 'PET-MBTI 類型為 ESTP，性格亮點為親人度（8/10）。',
      },
      behavior: {
        dateRangeStart: '2026-06-01',
        dateRangeEnd: '2026-07-02',
        avgActivityLevel: 3.8,
        avgEmotionLevel: 4.2,
        checkInDays: 5,
        categories: [],
        activityBaseline: 3.5,
        emotionBaseline: 4.0,
        summaryText: '區間內共打卡 5 天。',
      },
      openAlertCount: 0,
    });

    expect(result).not.toBeNull();
    expect(result?.headline).toContain('Mega');
    expect(result?.tags).toContain('成犬');
    expect(result?.tags).toContain('PET-MBTI ESTP');
    expect(result?.paragraphs.map((p) => p.label)).toEqual([
      '基本概況',
      '性格測驗',
      '行為紀錄',
      '說明',
    ]);
    expect(result?.paragraphs[1].text).toContain('PET-MBTI 類型為 ESTP');
    expect(result?.paragraphs[2].text).toContain('平均活動量 3.8/5');
    expect(result?.paragraphs[2].text).toContain('平均情緒 4.2/5');
    expect(result?.description).toContain('基本概況：');
  });

  it('mentions alerts when present', () => {
    const result = composeShareStatusDescription({
      pet: {
        name: 'test22',
        breedLabel: '西施犬',
        lifeStage: 'SENIOR',
        species: 'dog',
        birthDate: null,
        currentWeightKg: 13,
      },
      assessment: null,
      behavior: null,
      openAlertCount: 2,
    });

    expect(result?.headline).toContain('異常');
    expect(result?.paragraphs.some((p) => p.label === '預警提醒')).toBe(true);
    expect(result?.paragraphs.find((p) => p.label === '預警提醒')?.text).toContain(
      '2 則異常預警',
    );
  });

  it('adds care advice when scores are low', () => {
    const result = composeShareStatusDescription({
      pet: {
        name: 'Mega',
        breedLabel: '米克斯',
        lifeStage: 'ADULT',
        species: 'dog',
        birthDate: null,
        currentWeightKg: null,
      },
      assessment: null,
      behavior: {
        dateRangeStart: '2026-06-01',
        dateRangeEnd: '2026-07-02',
        avgActivityLevel: 2.2,
        avgEmotionLevel: 3.0,
        checkInDays: 3,
        categories: [],
        activityBaseline: null,
        emotionBaseline: null,
        summaryText: '',
      },
      openAlertCount: 0,
    });

    expect(result?.paragraphs.some((p) => p.label === '照護建議')).toBe(true);
  });
});

describe('buildReportSummarySectionHtml', () => {
  it('renders labeled paragraphs with line breaks', () => {
    const html = buildReportSummarySectionHtml({
      headline: 'Mega 目前整體狀態：穩定',
      description: '',
      paragraphs: [
        { label: '基本概況', text: 'Mega 為黃金獵犬。' },
        { label: '預警提醒', text: '有 1 則異常。\n請持續觀察。' },
      ],
      tags: ['成犬'],
    });

    expect(html).toContain('summary-item');
    expect(html).toContain('基本概況');
    expect(html).toContain('有 1 則異常。<br/>請持續觀察。');
    expect(html).toContain('summary-tag');
  });
});
