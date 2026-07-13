import { describe, expect, it } from 'vitest';
import {
  getPoopMissingFieldLabels,
  isPoopFormComplete,
  poopFormFromRecord,
} from '@/lib/tracking/poopFormState';

describe('poopFormState', () => {
  it('reports missing fields when mood selected before shape/color/amount', () => {
    const fields = {
      shape: null,
      color: null,
      amount: null,
      mood: 'easy' as const,
    };
    expect(isPoopFormComplete(fields)).toBe(false);
    expect(getPoopMissingFieldLabels(fields)).toEqual([
      '形狀',
      '顏色',
      '份量',
    ]);
  });

  it('is complete when all four fields are set regardless of selection order', () => {
    const fields = {
      shape: 3,
      color: 'brown',
      amount: 'M' as const,
      mood: 'easy' as const,
    };
    expect(isPoopFormComplete(fields)).toBe(true);
  });

  it('parses record fields with numeric coercion for shape', () => {
    const fields = poopFormFromRecord({
      value_rating: 2,
      value_numeric: 2,
      visual_tag: 'yellow',
      emotion_tag: 'constipation',
    });
    expect(fields).toEqual({
      shape: 2,
      color: 'yellow',
      amount: 'M',
      mood: 'constipation',
    });
  });

  it('maps legacy mood ids to the clinical five-level scale', () => {
    expect(
      poopFormFromRecord({
        value_rating: 3,
        value_numeric: 2,
        visual_tag: 'brown',
        emotion_tag: 'straining',
      }).mood,
    ).toBe('constipation');
    expect(
      poopFormFromRecord({
        value_rating: 3,
        value_numeric: 2,
        visual_tag: 'brown',
        emotion_tag: 'easy',
      }).mood,
    ).toBe('smooth');
  });
});
