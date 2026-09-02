type AuthRateLimitAction = 'login' | 'signup' | 'resend_verify' | 'forgot_password';

type RateLimitConfig = {
  maxAttempts: number;
  windowMs: number;
};

const LIMITS: Record<AuthRateLimitAction, RateLimitConfig> = {
  login: { maxAttempts: 8, windowMs: 15 * 60 * 1000 },
  signup: { maxAttempts: 5, windowMs: 60 * 60 * 1000 },
  resend_verify: { maxAttempts: 3, windowMs: 60 * 60 * 1000 },
  forgot_password: { maxAttempts: 3, windowMs: 60 * 60 * 1000 },
};

type StoredAttempts = {
  timestamps: number[];
};

function storageKey(action: AuthRateLimitAction, email: string): string {
  return `animalink_auth_rl:${action}:${email.trim().toLowerCase()}`;
}

function readAttempts(key: string): StoredAttempts {
  if (typeof window === 'undefined') return { timestamps: [] };
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return { timestamps: [] };
    const parsed = JSON.parse(raw) as StoredAttempts;
    return Array.isArray(parsed.timestamps)
      ? { timestamps: parsed.timestamps.filter((t) => Number.isFinite(t)) }
      : { timestamps: [] };
  } catch {
    return { timestamps: [] };
  }
}

function writeAttempts(key: string, attempts: StoredAttempts): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(attempts));
}

function pruneAttempts(timestamps: number[], windowMs: number, now: number): number[] {
  return timestamps.filter((t) => now - t < windowMs);
}

export function assertAuthRateLimit(
  action: AuthRateLimitAction,
  email: string,
): void {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return;

  const config = LIMITS[action];
  const key = storageKey(action, normalized);
  const now = Date.now();
  const attempts = pruneAttempts(readAttempts(key).timestamps, config.windowMs, now);

  if (attempts.length >= config.maxAttempts) {
    const minutes = Math.ceil(config.windowMs / 60_000);
    throw new Error(
      action === 'resend_verify' || action === 'forgot_password'
        ? `寄送過於頻繁，請 ${minutes} 分鐘後再試`
        : `操作過於頻繁，請 ${minutes} 分鐘後再試`,
    );
  }
}

export function recordAuthAttempt(
  action: AuthRateLimitAction,
  email: string,
): void {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return;

  const config = LIMITS[action];
  const key = storageKey(action, normalized);
  const now = Date.now();
  const attempts = pruneAttempts(readAttempts(key).timestamps, config.windowMs, now);
  attempts.push(now);
  writeAttempts(key, { timestamps: attempts });
}

export function clearAuthRateLimit(
  action: AuthRateLimitAction,
  email: string,
): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(storageKey(action, email.trim().toLowerCase()));
}
