import { describe, expect, it } from 'vitest';
import { computeTodayInstantScores } from '@/lib/dashboard/computeTodayInstantScores';
import type { DailyBehaviorRecordRow } from '@/types/database';

function ratingRow(
  subCategory: string,
  valueRating: number,
): DailyBehaviorRecordRow {
  return {
    id: '1',
    pet_id: 'p1',
    category: 'ROUTINE',
    sub_category: subCategory,
    value_rating: valueRating,
  };
}

function numericRow(
  subCategory: string,
  valueNumeric: number,
): DailyBehaviorRecordRow {
  return {
    id: '2',
    pet_id: 'p1',
    category: 'ROUTINE',
    sub_category: subCategory,
    value_numeric: valueNumeric,
  };
}

describe('computeTodayInstantScores', () => {
  it('averages physio and emotion categories separately', () => {
    const scores = computeTodayInstantScores([
      ratingRow('WAKE', 4),
      ratingRow('PLAY', 2),
      ratingRow('MOOD', 5),
    ]);

    expect(scores.physioScore).toBe(3);
    expect(scores.emotionScore).toBe(5);
  });

  it('derives a physio rating from WALK minutes only', () => {
    const scores = computeTodayInstantScores([numericRow('WALK', 60)]);
    expect(scores.physioScore).toBe(5);
    expect(scores.emotionScore).toBeNull();
  });

  it('combines WALK minutes with other physio ratings', () => {
    const scores = computeTodayInstantScores([
      numericRow('WALK', 20),
      ratingRow('WAKE', 4),
    ]);

    expect(scores.physioScore).toBe(3);
  });

  it('returns null when no ratings', () => {
    expect(computeTodayInstantScores([])).toEqual({
      physioScore: null,
      emotionScore: null,
    });
  });
});
