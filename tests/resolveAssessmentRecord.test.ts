import { describe, expect, it } from 'vitest';
import { formatAssessmentDate } from '@/lib/assessment/formatAssessmentDate';
import {
  resolveResponseLabel,
  isCompletedAssessmentRecord,
} from '@/lib/assessment/resolveAssessmentRecord';

describe('resolveAssessmentRecord', () => {
  it('isCompletedAssessmentRecord 辨識已完成紀錄', () => {
    expect(
      isCompletedAssessmentRecord({
        id: '1',
        pet_id: 'p',
        pet_mbti_type: 'ESTP',
      }),
    ).toBe(true);
    expect(
      isCompletedAssessmentRecord({
        id: '1',
        pet_id: 'p',
      }),
    ).toBe(false);
  });

  it('resolveResponseLabel 還原情境選項文字', () => {
    const label = resolveResponseLabel('q_doorbell', 1);
    expect(label).toContain('B.');
    expect(label).toContain('門口');
  });
});

describe('formatAssessmentDate', () => {
  it('格式化為 zh-TW 日期時間', () => {
    const text = formatAssessmentDate('2026-07-03T10:30:00.000Z');
    expect(text).toMatch(/2026/);
  });
});
