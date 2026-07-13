import { describe, expect, it } from 'vitest';
import { computeLifeStage } from '@/lib/alerts/computeLifeStage';

describe('computeLifeStage', () => {
  it('classifies puppy under 12 months', () => {
    const ref = new Date('2026-01-01');
    expect(computeLifeStage('2025-06-01', ref)).toBe('PUPPY');
  });

  it('classifies senior at 7+ years', () => {
    const ref = new Date('2026-01-01');
    expect(computeLifeStage('2018-01-01', ref)).toBe('SENIOR');
  });

  it('defaults to adult when birth date missing', () => {
    expect(computeLifeStage(null)).toBe('ADULT');
  });
});
