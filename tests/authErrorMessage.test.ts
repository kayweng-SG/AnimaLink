import { describe, expect, it } from 'vitest';
import {
  isEmailNotConfirmedError,
  isExistingAccountSignup,
  mapAuthErrorMessage,
} from '@/lib/auth/mapAuthErrorMessage';

describe('mapAuthErrorMessage', () => {
  it('maps invalid credentials to actionable Chinese message', () => {
    expect(
      mapAuthErrorMessage(new Error('Invalid login credentials')),
    ).toContain('Email 或密碼不正確');
  });

  it('maps failed to fetch network errors', () => {
    expect(mapAuthErrorMessage(new Error('Failed to fetch'))).toContain(
      '無法連線至認證服務',
    );
  });

  it('maps email not confirmed', () => {
    expect(
      mapAuthErrorMessage({ message: 'Email not confirmed', code: 'email_not_confirmed' }),
    ).toContain('尚未完成驗證');
  });

  it('detects email not confirmed error', () => {
    expect(
      isEmailNotConfirmedError({ message: 'Email not confirmed' }),
    ).toBe(true);
  });

  it('treats empty identities as an already-registered signup', () => {
    expect(isExistingAccountSignup({ identities: [] })).toBe(true);
    expect(isExistingAccountSignup({ identities: [{ id: 'email' }] })).toBe(
      false,
    );
  });
});
