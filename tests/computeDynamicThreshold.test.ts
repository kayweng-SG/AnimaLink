import { describe, expect, it } from 'vitest';
import {
  computeDeltaPercent,
  resolveDropThresholdPercent,
  shouldTriggerDropAlert,
} from '@/lib/alerts/computeDynamicThreshold';

describe('computeDynamicThreshold', () => {
  const configs = [
    {
      id: '1',
      metric_key: 'activity_level',
      life_stage: 'SENIOR',
      drop_percent_threshold: 15,
    },
    {
      id: '2',
      metric_key: 'activity_level',
      life_stage: 'PUPPY',
      drop_percent_threshold: 35,
    },
  ];

  it('uses life-stage specific threshold', () => {
    expect(resolveDropThresholdPercent('activity_level', 'SENIOR', configs)).toBe(
      15,
    );
    expect(resolveDropThresholdPercent('activity_level', 'PUPPY', configs)).toBe(
      35,
    );
  });

  it('triggers when drop exceeds threshold', () => {
    expect(shouldTriggerDropAlert(4, 3, 15)).toBe(true);
    expect(shouldTriggerDropAlert(4, 3.8, 15)).toBe(false);
  });

  it('computes delta percent', () => {
    expect(computeDeltaPercent(4, 3)).toBe(25);
  });
});
