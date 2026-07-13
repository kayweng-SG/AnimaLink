import { describe, expect, it } from 'vitest';
import { buildClinicalTsv } from '@/lib/export/buildClinicalCsv';
import { buildClinicalReportHtml } from '@/lib/export/buildClinicalReportHtml';
import { streamRagReplyToCompletion } from '@/lib/rag/streamRagReply';
import type { PetRagContext } from '@/lib/rag/ragTypes';
import { buildEventMarkerIndex } from '@/lib/trends/chartEventMarkers';

const baseContext: PetRagContext = {
  petName: 'Mega',
  lifeStage: 'ADULT',
  mbtiType: 'ESTP',
  todayPhysioScore: 3.5,
  todayEmotionScore: 4,
  activityBaseline: 3.8,
  emotionBaseline: 4.1,
  openAlertCount: 0,
  recentAlertTitles: [],
  streakDays: 5,
};

describe('streamRagReplyToCompletion', () => {
  it('streams local reply and returns full content', async () => {
    const chunks: string[] = [];
    const result = await streamRagReplyToCompletion(
      {
        userMessage: '散步變少',
        context: baseContext,
        citations: [],
        petId: 'mega-pet-id',
      },
      (partial) => chunks.push(partial),
      { delayMs: 0, chunkSize: 20 },
    );

    expect(chunks.length).toBeGreaterThan(0);
    expect(result.reply.content).toContain('Mega');
    expect(result.streamSource).toBe('local');
    expect(chunks[chunks.length - 1]).toBe(result.reply.content);
  });
});

describe('buildClinicalTsv', () => {
  it('includes pet and assessment rows with tab-separated values', () => {
    const tsv = buildClinicalTsv({
      version: 2,
      generatedAt: '2026-07-03T00:00:00.000Z',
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
        dimensions: [{ key: 'energy', label: '活力', score: 3 }],
        summaryText: '活力充沛',
      },
      behaviorSummary: {
        dateRangeStart: '2026-06-22',
        dateRangeEnd: '2026-07-06',
        checkInDays: 1,
        avgActivityLevel: 3.2,
        avgEmotionLevel: 4.0,
        activityBaseline: null,
        emotionBaseline: null,
        categories: [],
        dailySeries: [],
        summaryText: '區間內共打卡 1 天',
      },
      statusDescription: null,
      alerts: null,
      owner: null,
    });

    expect(tsv).toContain('寵物／名稱\tMega');
    expect(tsv).toContain('測驗／MBTI 類型\tESTP');
    expect(tsv).toContain('測驗／活力\t3 · 活動需求偏低，偏好靜態陪伴');
    expect(tsv).toContain('測驗／活力指數\t7 · 活力型性格');
    expect(tsv).toContain('測驗／焦慮指數\t4 · 偶有緊張');
    expect(tsv).toContain('行為／打卡天數\t1');
    expect(tsv).toContain('行為／平均活動量\t3.2 · 活動略低');
    expect(tsv).toContain('行為／平均情緒\t4 · 情緒平和');
    expect(tsv.startsWith('項目\t值')).toBe(true);
  });

  it('includes benchmark, events and full alert guidance', () => {
    const tsv = buildClinicalTsv({
      version: 3,
      generatedAt: '2026-07-03T00:00:00.000Z',
      pet: null,
      assessment: null,
      behaviorSummary: null,
      statusDescription: null,
      benchmark: {
        lifeStage: 'ADULT',
        weightBand: 'LARGE',
        weightBandLabel: '大型犬',
        summaryText: '與同齡成犬常模對比',
        metrics: [
          {
            metricKey: 'activity_level',
            metricLabel: '活動量',
            petValue: 3.2,
            normP50: 3.5,
            normP25: 3,
            normP75: 4,
            deltaFromNorm: -0.3,
            matchedWeightBand: 'LARGE',
            reassurance: '接近常模',
          },
        ],
      },
      externalEvents: [
        {
          eventDate: '2026-07-01',
          eventType: 'fireworks',
          eventTypeLabel: '煙火／噪音',
          note: '社區煙火',
        },
      ],
      alerts: [
        {
          metricKey: 'activity_level',
          severity: 'warning',
          guidanceTitle: '活動量下降',
          guidanceBody: '先觀察食慾與精神，持續兩天未改善請就醫。',
          triggeredAt: '2026-07-02T10:00:00Z',
          deltaPercent: 20,
          baselineValue: 4,
          currentValue: 3.2,
        },
      ],
      owner: null,
    });

    expect(tsv).toContain('常模／活動量／P50\t3.5');
    expect(tsv).toContain('外部事件／2026-07-01\t煙火／噪音 · 社區煙火');
    expect(tsv).toContain('預警／activity_level／指引全文');
    expect(tsv).toContain('先觀察食慾與精神');
  });
});

describe('buildClinicalReportHtml', () => {
  it('includes disclaimer', () => {
    const html = buildClinicalReportHtml({
      version: 2,
      generatedAt: '2026-07-03T00:00:00.000Z',
      pet: { name: 'Mega', breedLabel: null, lifeStage: 'ADULT', species: 'dog', birthDate: null, currentWeightKg: null },
      assessment: null,
      behaviorSummary: null,
      statusDescription: { headline: '狀態良好', description: '維持節奏', paragraphs: [{ label: '摘要', text: '維持節奏' }], tags: [] },
      alerts: null,
      owner: null,
    });
    expect(html).toContain('不能取代獸醫診斷');
    expect(html).toContain('狀態良好');
  });

  it('renders assessment scores with descriptions', () => {
    const html = buildClinicalReportHtml({
      version: 2,
      generatedAt: '2026-07-03T00:00:00.000Z',
      pet: null,
      assessment: {
        mbtiType: 'ESTJ',
        framework: 'C-BARQ',
        completedAt: '2026-06-01',
        vitalityIndex: 7,
        anxietyScore: 5,
        dimensions: [
          { key: 'sociability', label: '親人度', score: 5 },
          { key: 'energy', label: '活動量', score: 7 },
        ],
        summaryText: '測驗摘要',
      },
      behaviorSummary: null,
      statusDescription: null,
      alerts: null,
      owner: null,
    });

    expect(html).toContain('radar-chart');
    expect(html).toContain('親人度');
    expect(html).toContain('活力指數');
    expect(html).toContain('測驗摘要');
  });

  it('renders behavior section with bars', () => {
    const html = buildClinicalReportHtml({
      version: 2,
      generatedAt: '2026-07-03T00:00:00.000Z',
      pet: null,
      assessment: null,
      behaviorSummary: {
        dateRangeStart: '2026-06-22',
        dateRangeEnd: '2026-07-06',
        checkInDays: 2,
        avgActivityLevel: 3.2,
        avgEmotionLevel: 4,
        activityBaseline: null,
        emotionBaseline: null,
        categories: [{ subCategory: 'MOOD', label: '情緒', recordCount: 1, avgRating: 4 }],
        dailySeries: [
          { date: '2026-06-22', activityLevel: 3.2, emotionLevel: 4 },
        ],
        summaryText: '區間內共打卡 2 天',
      },
      statusDescription: null,
      alerts: null,
      owner: null,
    });

    expect(html).toContain('metric-bar-fill');
    expect(html).toContain('trend-table');
    expect(html).toContain('區間內共打卡 2 天');
    expect(html.indexOf('區間內共打卡 2 天')).toBeLessThan(html.indexOf('class="stat-card"'));
  });
});

describe('buildEventMarkerIndex', () => {
  it('maps events to series indices by date', () => {
    const index = buildEventMarkerIndex(
      [
        { date: '2026-07-01', label: '7/1', physioScore: 3, emotionScore: 4, checkInCount: 2 },
        { date: '2026-07-02', label: '7/2', physioScore: 2, emotionScore: 3, checkInCount: 1 },
      ],
      [
        {
          id: 'e1',
          pet_id: 'p1',
          event_date: '2026-07-02',
          event_type: 'fireworks',
          note: null,
          created_by: null,
          create_date: '',
          delete_date: null,
        },
      ],
    );

    expect(index.get(1)?.[0].event_type).toBe('fireworks');
  });
});
