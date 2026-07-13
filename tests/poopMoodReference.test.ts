import { describe, expect, it } from 'vitest';
import { getPoopMoodLabel, getPoopMoodNarrative } from '@/data/poopMoodReference';

describe('poopMoodReference', () => {
  it('returns label and narrative for each clinical mood', () => {
    expect(getPoopMoodLabel('smooth')).toBe('順暢無阻');
    expect(getPoopMoodNarrative('obstruction')?.urgentCare).toBe(true);
  });

  it('maps legacy mood ids to clinical labels', () => {
    expect(getPoopMoodLabel('straining')).toBe('費力頓挫');
    expect(getPoopMoodLabel('easy')).toBe('順暢無阻');
  });
});
