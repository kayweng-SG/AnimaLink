import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  getClientAccessorHash,
  hashAccessorWithSalt,
  isValidAccessorHash,
  sha256Hex,
} from '@shared/accessorHash';
import {
  assertCaptchaToken,
  buildAuthCaptchaOptions,
  isCaptchaRequired,
} from '@/lib/auth/captcha';

describe('accessorHash', () => {
  it('produces stable sha256 hex', async () => {
    const hash = await sha256Hex('animalink-test');
    expect(hash).toHaveLength(64);
    expect(await sha256Hex('animalink-test')).toBe(hash);
  });

  it('hashes accessor with salt', async () => {
    const hash = await hashAccessorWithSalt('203.0.113.1', 'salt');
    expect(isValidAccessorHash(hash)).toBe(true);
  });

  it('creates client accessor hash', async () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => 'client-uuid',
        setItem: vi.fn(),
        removeItem: vi.fn(),
        clear: vi.fn(),
      },
    });
    vi.stubGlobal('crypto', {
      randomUUID: () => 'client-uuid',
      subtle: {
        digest: async () => new Uint8Array(32).fill(7),
      },
    });

    const hash = await getClientAccessorHash();
    expect(isValidAccessorHash(hash)).toBe(true);
    vi.unstubAllGlobals();
  });
});

describe('captcha helpers', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is optional when site key missing', () => {
    expect(isCaptchaRequired()).toBe(false);
    expect(buildAuthCaptchaOptions(null)).toBeUndefined();
    expect(() => assertCaptchaToken(null)).not.toThrow();
  });

  it('requires token when site key configured', () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'test-site-key');
    expect(isCaptchaRequired()).toBe(true);
    expect(() => assertCaptchaToken(null)).toThrow('請先完成人機驗證');
    expect(buildAuthCaptchaOptions('token-abc')).toEqual({
      captchaToken: 'token-abc',
    });
  });
});
