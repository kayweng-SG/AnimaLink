import { describe, expect, it } from 'vitest';
import { aggregateBehaviorTrends } from '@/lib/trends/aggregateBehaviorTrends';
import type { DailyBehaviorRecordRow } from '@/types/database';

function mockRecord(
  date: string,
  subCategory: string,
  rating: number,
): DailyBehaviorRecordRow {
  return {
    id: `id-${date}-${subCategory}`,
    pet_id: 'pet-1',
    record_time: `${date}T10:00:00.000Z`,
    record_date: date,
    category: 'DAILY',
    sub_category: subCategory,
    value_rating: rating,
    value_numeric: null,
    visual_tag: null,
    emotion_tag: null,
    memo: null,
    data_source: 'manual',
    record_hour: `${date}T10:00:00.000Z`,
    metric_key: subCategory.toLowerCase(),
    verification_status: 'raw',
    source_metadata: null,
    created_by: null,
    status: 'active',
    create_date: `${date}T10:00:00.000Z`,
    delete_date: null,
  };
}

describe('aggregateBehaviorTrends', () => {
  it('聚合近 7 日活動量與情緒均值', () => {
    const endDate = new Date('2026-07-03T12:00:00.000Z');
    const records = [
      mockRecord('2026-07-03', 'WALK', 4),
      mockRecord('2026-07-03', 'MOOD', 5),
      mockRecord('2026-07-02', 'PLAY', 3),
      mockRecord('2026-07-02', 'MOOD', 4),
    ];

    const snapshot = aggregateBehaviorTrends(records, 7, endDate);

    expect(snapshot.series).toHaveLength(7);
    expect(snapshot.totalCheckIns).toBe(4);
    expect(snapshot.avgEmotion).toBe(4.5);
    expect(snapshot.series[6].physioScore).toBe(4);
    expect(snapshot.series[6].emotionScore).toBe(5);
  });

  it('無資料時回傳空均值', () => {
    const snapshot = aggregateBehaviorTrends([], 7, new Date('2026-07-03'));
    expect(snapshot.avgPhysio).toBeNull();
    expect(snapshot.avgEmotion).toBeNull();
  });
});
