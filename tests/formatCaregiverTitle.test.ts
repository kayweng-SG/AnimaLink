import { describe, expect, it } from 'vitest';
import {
  formatCaregiverTitleLabel,
  validateCaregiverTitle,
} from '@/lib/pets/formatCaregiverTitle';

describe('formatCaregiverTitleLabel', () => {
  it('composes pet name and title', () => {
    expect(formatCaregiverTitleLabel('黑糖', '媽媽')).toBe('黑糖的媽媽');
    expect(formatCaregiverTitleLabel('白糖', '姊姊')).toBe('白糖的姊姊');
  });

  it('returns empty when title or name missing', () => {
    expect(formatCaregiverTitleLabel('黑糖', '')).toBe('');
    expect(formatCaregiverTitleLabel('黑糖', null)).toBe('');
    expect(formatCaregiverTitleLabel('', '媽媽')).toBe('');
  });
});

describe('validateCaregiverTitle', () => {
  it('allows empty optional title', () => {
    expect(validateCaregiverTitle('')).toBeNull();
    expect(validateCaregiverTitle('  ')).toBeNull();
  });

  it('rejects overly long title', () => {
    expect(validateCaregiverTitle('一二三四五六七八九')).toBeTruthy();
  });
});
