import { describe, expect, it } from 'vitest';
import {
  computeStreak,
  getStreakRewardMessage,
  toLocalDateKey,
} from '@/lib/gamification/computeStreak';

describe('computeStreak', () => {
  const ref = new Date('2026-06-29T12:00:00');

  it('無紀錄時 streak 為 0', () => {
    expect(computeStreak([], ref)).toBe(0);
  });

  it('僅今日有紀錄時 streak 為 1', () => {
    const times = [new Date('2026-06-29T08:00:00').toISOString()];
    expect(computeStreak(times, ref)).toBe(1);
  });

  it('連續 3 天（含今日）streak 為 3', () => {
    const times = [
      '2026-06-29T08:00:00',
      '2026-06-28T08:00:00',
      '2026-06-27T08:00:00',
    ].map((d) => new Date(d).toISOString());
    expect(computeStreak(times, ref)).toBe(3);
  });

  it('今日未打卡但昨日有紀錄時 streak 仍從昨日計算', () => {
    const times = [
      new Date('2026-06-28T08:00:00').toISOString(),
      new Date('2026-06-27T08:00:00').toISOString(),
    ];
    expect(computeStreak(times, ref)).toBe(2);
  });

  it('最近紀錄早於昨日時 streak 歸零', () => {
    const times = [new Date('2026-06-26T08:00:00').toISOString()];
    expect(computeStreak(times, ref)).toBe(0);
  });

  it('中斷後不累計過去連續天數', () => {
    const times = [
      '2026-06-29T08:00:00',
      '2026-06-28T08:00:00',
      '2026-06-26T08:00:00',
    ].map((d) => new Date(d).toISOString());
    expect(computeStreak(times, ref)).toBe(2);
  });
});

describe('getStreakRewardMessage', () => {
  it('3 天以上顯示養成提示', () => {
    expect(getStreakRewardMessage(3)).toContain('連續紀錄');
  });

  it('7 天顯示解鎖提示', () => {
    expect(getStreakRewardMessage(7)).toContain('解鎖');
  });
});

describe('toLocalDateKey', () => {
  it('產出 YYYY-MM-DD 格式', () => {
    const key = toLocalDateKey(new Date('2026-06-29T23:59:00'));
    expect(key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
