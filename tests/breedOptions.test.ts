import { describe, expect, it } from 'vitest';
import {
  BREED_DICTIONARY,
  resolveBreedFromInput,
  resolveBreedNameForSave,
  searchBreeds,
} from '@/data/breedOptions';

describe('breedOptions search', () => {
  it('matches partial Chinese input', () => {
    const results = searchBreeds('拉布');
    expect(results[0]?.label).toBe('拉布拉多');
  });

  it('matches English keyword', () => {
    const results = searchBreeds('corgi');
    expect(results[0]?.label).toBe('柯基犬');
  });

  it('matches pinyin keyword', () => {
    const results = searchBreeds('chai');
    expect(results.some((b) => b.label === '柴犬')).toBe(true);
  });

  it('resolves exact label to dictionary id', () => {
    const resolved = resolveBreedFromInput('黃金獵犬');
    expect(resolved.breedId).toBe('golden_retriever');
    expect(resolved.breedLabel).toBe('黃金獵犬');
  });

  it('keeps custom breed as other', () => {
    const resolved = resolveBreedFromInput('特殊混種犬');
    expect(resolved.breedId).toBe('other');
    expect(resolved.breedLabel).toBe('特殊混種犬');
  });

  it('prefers breed label when saving custom name', () => {
    expect(resolveBreedNameForSave('other', '特殊混種犬')).toBe('特殊混種犬');
    expect(resolveBreedNameForSave('labrador', '')).toBe('拉布拉多');
  });

  it('includes at least 120 breeds', () => {
    expect(BREED_DICTIONARY.length).toBeGreaterThanOrEqual(120);
  });

  it('matches AKC extended breed by English name', () => {
    const results = searchBreeds('american foxhound');
    expect(results[0]?.label).toBe('美國獵狐犬');
  });

  it('matches silver fox japanese spitz', () => {
    const results = searchBreeds('銀狐');
    expect(results.some((b) => b.label === '銀狐犬')).toBe(true);
  });
});
