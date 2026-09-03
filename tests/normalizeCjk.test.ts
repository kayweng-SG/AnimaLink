import { describe, expect, it } from 'vitest';
import {
  hasTraditionalVariants,
  normalizeCjkVariants,
} from '@shared/redLight/normalizeCjk';

describe('normalizeCjkVariants', () => {
  it('is a no-op for Simplified Chinese and English', () => {
    expect(normalizeCjkVariants('狗狗误食毒物, vomiting')).toBe(
      '狗狗误食毒物, vomiting',
    );
  });

  it('maps Traditional emergency phrases onto the Simplified regex forms', () => {
    expect(normalizeCjkVariants('狗狗誤食毒物，還在嘔吐')).toBe(
      '狗狗误食毒物，还在呕吐',
    );
    expect(normalizeCjkVariants('狗狗無反應，意識不清')).toBe(
      '狗狗无反应，意识不清',
    );
    expect(normalizeCjkVariants('狗狗站不起來，癱倒在地')).toBe(
      '狗狗站不起来，瘫倒在地',
    );
  });

  it('keeps length so match indexes can slice the original string', () => {
    const original = '誤食毒物與無反應';
    const normalized = normalizeCjkVariants(original);

    expect(normalized.length).toBe(original.length);
    expect(original.slice(0, 4)).toBe('誤食毒物');
    expect(normalized.slice(0, 4)).toBe('误食毒物');
  });

  it('reports whether a string still has mapped Traditional characters', () => {
    expect(hasTraditionalVariants('误食毒物')).toBe(false);
    expect(hasTraditionalVariants('誤食毒物')).toBe(true);
  });
});
