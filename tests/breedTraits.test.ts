import { describe, expect, it } from 'vitest';
import { getBreedTraitsProfile } from '@/data/breedTraits';

describe('getBreedTraitsProfile', () => {
  it('returns taiwan native specific traits', () => {
    const profile = getBreedTraitsProfile('taiwan_native', '台灣土狗');
    expect(profile.breedLabel).toBe('台灣土狗');
    expect(profile.sections.some((s) => s.title === '個性氣質')).toBe(true);
    expect(profile.sections[0]?.body).toContain('台灣犬');
  });

  it('resolves traits from breed label', () => {
    const profile = getBreedTraitsProfile('', '柴犬');
    expect(profile.breedId).toBe('shiba');
    expect(profile.breedLabel).toBe('柴犬');
  });

  it('falls back to group traits for unknown custom breed', () => {
    const profile = getBreedTraitsProfile('', '特殊混種犬');
    expect(profile.breedLabel).toBe('特殊混種犬');
    expect(profile.sections.length).toBe(4);
  });
});
