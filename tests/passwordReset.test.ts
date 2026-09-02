import { describe, expect, it } from 'vitest';
import { validatePasswordResetInput } from '@/lib/userProfile/userProfileService';

describe('validatePasswordResetInput', () => {
  it('requires min length 6', () => {
    expect(
      validatePasswordResetInput({
        newPassword: '12345',
        confirmPassword: '12345',
      }),
    ).toBe('新密碼至少 6 碼');
  });

  it('requires matching confirmation', () => {
    expect(
      validatePasswordResetInput({
        newPassword: '123456',
        confirmPassword: '654321',
      }),
    ).toBe('兩次輸入的新密碼不一致');
  });

  it('accepts valid password pair', () => {
    expect(
      validatePasswordResetInput({
        newPassword: 'secret1',
        confirmPassword: 'secret1',
      }),
    ).toBeNull();
  });
});
