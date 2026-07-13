import { describe, expect, it } from 'vitest';
import { formatPetAgeLabel } from '@/lib/pets/formatPetAgeLabel';

describe('formatPetAgeLabel', () => {
  it('returns empty string when birth date is missing', () => {
    expect(formatPetAgeLabel(null)).toBe('');
    expect(formatPetAgeLabel('')).toBe('');
  });

  it('formats months for puppies', () => {
    expect(
      formatPetAgeLabel('2025-11-10', new Date('2026-07-10')),
    ).toBe('（8個月）');
  });

  it('formats years for adults', () => {
    expect(
      formatPetAgeLabel('2023-01-15', new Date('2026-07-10')),
    ).toBe('（3歲）');
  });

  it('handles under one month', () => {
    expect(
      formatPetAgeLabel('2026-07-05', new Date('2026-07-10')),
    ).toBe('（未滿1個月）');
  });
});
