import { describe, expect, it } from 'vitest';
import { computeWeightBand } from '@/lib/benchmark/computeWeightBand';

describe('computeWeightBand', () => {
  it('依體重切分四個體重帶', () => {
    expect(computeWeightBand(5)).toBe('SMALL');
    expect(computeWeightBand(9.9)).toBe('SMALL');
    expect(computeWeightBand(10)).toBe('MEDIUM');
    expect(computeWeightBand(24.9)).toBe('MEDIUM');
    expect(computeWeightBand(25)).toBe('LARGE');
    expect(computeWeightBand(45)).toBe('LARGE');
    expect(computeWeightBand(45.1)).toBe('GIANT');
    expect(computeWeightBand(60)).toBe('GIANT');
  });

  it('未填或非法值回傳 null（呼叫端降級為全體常模）', () => {
    expect(computeWeightBand(null)).toBeNull();
    expect(computeWeightBand(undefined)).toBeNull();
    expect(computeWeightBand(0)).toBeNull();
    expect(computeWeightBand(-3)).toBeNull();
    expect(computeWeightBand(Number.NaN)).toBeNull();
  });
});
