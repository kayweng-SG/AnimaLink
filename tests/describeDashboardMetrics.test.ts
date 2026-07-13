import { describe, expect, it } from 'vitest';
import {
  describeBaselineAnxiety,
  describeBaselineVitality,
  describeBenchmarkDelta,
  describeTodayEmotion,
  describeTodayPhysio,
  describeVsPersonalBaseline,
} from '@/lib/dashboard/describeDashboardMetrics';
import { recommendDailyPlayGame } from '@/lib/gamification/recommendDailyPlayGame';

describe('describeDashboardMetrics', () => {
  it('今日生理高分為活力充沛', () => {
    const result = describeTodayPhysio(4.5);
    expect(result?.statusLabel).toBe('活力充沛');
  });

  it('今日情緒低分需留意', () => {
    const result = describeTodayEmotion(2);
    expect(result?.statusLabel).toBe('情緒需留意');
  });

  it('基準焦慮高分為焦慮偏高', () => {
    const result = describeBaselineAnxiety(8);
    expect(result?.statusLabel).toBe('焦慮偏高');
  });

  it('基準活力低分為活力溫和', () => {
    const result = describeBaselineVitality(4);
    expect(result?.statusLabel).toBe('活力溫和');
  });

  it('今日分數接近個人基準', () => {
    const hint = describeVsPersonalBaseline(3.5, 3.4, 'activity');
    expect(hint).toContain('接近');
  });

  it('常模對比略低於常模', () => {
    const result = describeBenchmarkDelta('activity_level', -1.2);
    expect(result.statusLabel).toBe('略低於常模');
  });
});

describe('recommendDailyPlayGame', () => {
  it('情緒偏低時推薦安撫活動', () => {
    const rec = recommendDailyPlayGame({
      mbtiType: 'ISFP',
      todayPhysioScore: 4,
      todayEmotionScore: 2,
      completedSubCategories: ['WALK', 'PLAY', 'MOOD'],
    });
    expect(rec.title).toBe('冷靜墊訓練');
  });

  it('高精力 MBTI 推薦釋放遊戲', () => {
    const rec = recommendDailyPlayGame({
      mbtiType: 'ESTP',
      todayPhysioScore: 4,
      todayEmotionScore: 4,
      completedSubCategories: ['WALK', 'MOOD'],
    });
    expect(rec.title).toBe('拔河釋放');
  });
});
