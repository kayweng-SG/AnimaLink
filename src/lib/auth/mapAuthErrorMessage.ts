type AuthErrorLike = {
  message?: string;
  code?: string;
  status?: number;
};

function extractAuthError(error: unknown): AuthErrorLike {
  if (error instanceof Error) {
    const withCode = error as Error & { code?: string; status?: number };
    return {
      message: withCode.message,
      code: withCode.code,
      status: withCode.status,
    };
  }
  if (error && typeof error === 'object') {
    const obj = error as AuthErrorLike;
    return {
      message: typeof obj.message === 'string' ? obj.message : undefined,
      code: typeof obj.code === 'string' ? obj.code : undefined,
      status: typeof obj.status === 'number' ? obj.status : undefined,
    };
  }
  return {};
}

export function mapAuthErrorMessage(error: unknown): string {
  const { message = '', code = '' } = extractAuthError(error);
  const normalized = message.toLowerCase();
  const normalizedCode = code.toLowerCase();

  if (
    normalized.includes('email not confirmed') ||
    normalized.includes('尚未驗證') ||
    normalizedCode === 'email_not_confirmed'
  ) {
    return '此信箱尚未完成驗證，請至信箱點擊驗證連結後再登入';
  }

  if (
    normalized.includes('invalid login credentials') ||
    normalizedCode === 'invalid_credentials'
  ) {
    return 'Email 或密碼不正確。若剛註冊，請先至信箱完成驗證；若仍無法登入，請使用「忘記密碼？」重設。';
  }

  if (normalized.includes('user already registered')) {
    return '此 Email 已註冊，請直接登入或使用「忘記密碼？」';
  }

  if (
    normalized.includes('too many requests') ||
    normalizedCode === 'over_request_rate_limit'
  ) {
    return '登入嘗試過於頻繁，請稍後再試';
  }

  if (normalized.includes('captcha') || normalized.includes('turnstile')) {
    return '人機驗證失敗，請重新完成驗證後再試';
  }

  if (
    normalized.includes('failed to fetch') ||
    normalized.includes('networkerror') ||
    normalized.includes('load failed') ||
    normalized.includes('network request failed')
  ) {
    return '無法連線至認證服務。請檢查網路與 VITE_SUPABASE_URL 設定。';
  }

  return message || '登入失敗，請稍後再試';
}

/** Supabase 對已註冊信箱會回假 user（identities 為空）且不開 session，避免信箱枚舉。 */
export function isExistingAccountSignup(user: {
  identities?: Array<unknown> | null;
} | null): boolean {
  return Boolean(user && (user.identities?.length ?? 0) === 0);
}

export function isEmailNotConfirmedError(error: unknown): boolean {
  const { message = '', code = '' } = extractAuthError(error);
  const normalized = message.toLowerCase();
  const normalizedCode = code.toLowerCase();
  return (
    normalized.includes('email not confirmed') ||
    normalized.includes('尚未驗證') ||
    normalizedCode === 'email_not_confirmed'
  );
}
