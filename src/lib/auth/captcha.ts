import { getTurnstileSiteKey, isCaptchaRequired } from '@/components/auth/TurnstileCaptcha';

export { isCaptchaRequired };

export function assertCaptchaToken(token: string | null | undefined): void {
  if (!isCaptchaRequired()) return;
  if (!token?.trim()) {
    throw new Error('請先完成人機驗證');
  }
}

export function buildAuthCaptchaOptions(
  captchaToken: string | null | undefined,
): { captchaToken: string } | undefined {
  if (!isCaptchaRequired()) return undefined;
  assertCaptchaToken(captchaToken);
  return { captchaToken: captchaToken!.trim() };
}

export function getCaptchaSetupHint(): string | null {
  if (getTurnstileSiteKey()) return null;
  return '正式環境請於 Supabase Auth 啟用 CAPTCHA 並設定 VITE_TURNSTILE_SITE_KEY';
}
