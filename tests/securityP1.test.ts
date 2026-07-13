import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import {
  assertAuthRateLimit,
  clearAuthRateLimit,
  recordAuthAttempt,
} from '@/lib/auth/clientRateLimit';
import { maskInviterEmail } from '@/lib/pets/maskInviterEmail';
import {
  computeStreakFromObservationTimes,
  computeTodayScoresFromObservations,
} from '@shared/ragPetContextEdge';

function mockLocalStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
    },
  });
  return store;
}

describe('maskInviterEmail', () => {
  it('masks standard emails', () => {
    expect(maskInviterEmail('kay.weng@example.com')).toBe('ka***@example.com');
  });
});

describe('clientRateLimit', () => {
  beforeEach(() => {
    mockLocalStorage();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('blocks after max attempts', () => {
    const email = 'user@example.com';
    for (let i = 0; i < 3; i += 1) {
      recordAuthAttempt('resend_verify', email);
    }
    expect(() => assertAuthRateLimit('resend_verify', email)).toThrow(
      '驗證信寄送過於頻繁',
    );
  });

  it('clears attempts after success', () => {
    const email = 'user@example.com';
    recordAuthAttempt('login', email);
    clearAuthRateLimit('login', email);
    expect(() => assertAuthRateLimit('login', email)).not.toThrow();
  });
});

describe('ragPetContextEdge', () => {
  it('computes today scores from observations', () => {
    const scores = computeTodayScoresFromObservations([
      { sub_category: 'WALK', value_rating: 4, value_numeric: null },
      { sub_category: 'MOOD', value_rating: 3, value_numeric: null },
    ]);
    expect(scores.physioScore).toBe(4);
    expect(scores.emotionScore).toBe(3);
  });

  it('computes streak from observation times', () => {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const streak = computeStreakFromObservationTimes([
      today.toISOString(),
      yesterday.toISOString(),
    ]);
    expect(streak).toBeGreaterThanOrEqual(2);
  });
});
