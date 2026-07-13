import { describe, expect, it } from 'vitest';
import { resolveEffectiveHourlyGroup } from '@/lib/behavior/resolveEffectiveHourly';
import type { BehaviorObservationRow } from '@/types/database';

function obs(
  partial: Partial<BehaviorObservationRow> & Pick<BehaviorObservationRow, 'id'>,
): BehaviorObservationRow {
  return {
    pet_id: 'pet-1',
    record_hour: '2026-07-02T08:00:00.000Z',
    record_date: '2026-07-02',
    metric_key: 'walk',
    category: 'ROUTINE',
    sub_category: 'WALK',
    data_source: 'manual',
    verification_status: 'raw',
    observed_at: '2026-07-02T08:10:00.000Z',
    ...partial,
  };
}

describe('resolveEffectiveHourlyGroup', () => {
  it('prefers human_verified over iot', () => {
    const result = resolveEffectiveHourlyGroup([
      obs({
        id: 'iot-1',
        data_source: 'iot',
        value_rating: 2,
        observed_at: '2026-07-02T08:20:00.000Z',
      }),
      obs({
        id: 'hv-1',
        verification_status: 'human_verified',
        data_source: 'manual',
        value_rating: 4,
        observed_at: '2026-07-02T08:05:00.000Z',
      }),
    ]);

    expect(result?.winningObservationId).toBe('hv-1');
    expect(result?.effectiveValueRating).toBe(4);
    expect(result?.winningSource).toBe('human_verified');
  });

  it('prefers manual over iot when no human_verified', () => {
    const result = resolveEffectiveHourlyGroup([
      obs({
        id: 'iot-1',
        data_source: 'iot',
        value_rating: 5,
        observed_at: '2026-07-02T08:20:00.000Z',
      }),
      obs({
        id: 'manual-1',
        data_source: 'manual',
        value_rating: 3,
        observed_at: '2026-07-02T08:10:00.000Z',
      }),
    ]);

    expect(result?.winningObservationId).toBe('manual-1');
  });
});
