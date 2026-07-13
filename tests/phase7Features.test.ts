import { describe, expect, it } from 'vitest';
import { C_BARQ_QUESTIONS } from '@/data/cBarqQuestions';
import { restoreAssessmentFromResponses } from '@/lib/assessment/restoreAssessmentFromResponses';
import { composeHealthReportNarrative } from '@/lib/reports/composeHealthReportNarrative';
import type { HealthReportSnapshot } from '@/lib/reports/aggregateHealthReport';

const baseSnapshot: HealthReportSnapshot = {
  periodDays: 7,
  petName: 'Mega',
  mbtiType: 'ESTP',
  trends: {
    days: 7,
    series: [
      {
        date: '2026-07-01',
        label: '7/1',
        physioScore: 3.5,
        emotionScore: 4,
        checkInCount: 3,
      },
    ],
    heatmap: [],
    totalCheckIns: 12,
    avgPhysio: 3.5,
    avgEmotion: 4,
  },
  openAlertCount: 0,
  recentAlertTitles: [],
  streakDays: 8,
  activityBaseline: 3.8,
  emotionBaseline: 4.1,
  vitalityIndex: 7,
  anxietyScore: 4,
  externalEventCount: 1,
  periodLabel: '週報',
};

describe('restoreAssessmentFromResponses', () => {
  it('maps saved responses to history and next step', () => {
    const intro = C_BARQ_QUESTIONS[0];
    const restored = restoreAssessmentFromResponses([
      {
        id: 'r1',
        session_id: 's1',
        question_id: intro.id,
        question_framework: 'C-BARQ',
        response_value: intro.options[0].value,
        answered_at: '2026-07-01',
      },
    ]);

    expect(restored.history.size).toBe(1);
    expect(restored.currentStep).toBe(1);
    expect(restored.messages.length).toBeGreaterThan(0);
  });
});

describe('composeHealthReportNarrative', () => {
  it('produces streaming sections for weekly report', () => {
    const narrative = composeHealthReportNarrative(baseSnapshot);
    expect(narrative.headline).toContain('週報');
    expect(narrative.streamingSections.length).toBeGreaterThanOrEqual(5);
    expect(narrative.streamingSections[0].heading).toBe('總覽');
  });

  it('mentions open alerts when present', () => {
    const narrative = composeHealthReportNarrative({
      ...baseSnapshot,
      openAlertCount: 2,
      recentAlertTitles: ['活動量異常'],
    });
    const alertSection = narrative.streamingSections.find(
      (s) => s.heading === '預警回顧',
    );
    expect(alertSection?.body).toContain('活動量異常');
  });
});
