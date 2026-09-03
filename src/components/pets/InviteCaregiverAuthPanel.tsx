import { FormEvent, useState } from 'react';
import VerifyEmailPanel from '@/components/auth/VerifyEmailPanel';
import TurnstileCaptcha from '@/components/auth/TurnstileCaptcha';
import type { CaregiverInvitePreview, CaregiverInviteStep } from '@/lib/pets/caregiverInviteTypes';
import { storePendingCaregiverInvite } from '@/lib/pets/caregiverInviteStorage';
import {
  assertAuthRateLimit,
  clearAuthRateLimit,
  recordAuthAttempt,
} from '@/lib/auth/clientRateLimit';
import {
  assertCaptchaToken,
  buildAuthCaptchaOptions,
  isCaptchaRequired,
} from '@/lib/auth/captcha';
import { maskInviterEmail } from '@/lib/pets/maskInviterEmail';
import { getSupabaseClientOrThrow } from '@/lib/supabaseClient';
import { isExistingAccountSignup } from '@/lib/auth/mapAuthErrorMessage';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

type InviteCaregiverAuthPanelProps = {
  token: string;
  preview: CaregiverInvitePreview;
  onStepChange: (step: CaregiverInviteStep, meta?: { verifyEmail?: string }) => void;
  onAuthReady: () => void;
};

function buildEmailRedirectUrl(token: string): string {
  return `${window.location.origin}/invite/${token}?step=pet-confirm`;
}

export default function InviteCaregiverAuthPanel({
  token,
  preview,
  onStepChange,
  onAuthReady,
}: InviteCaregiverAuthPanelProps) {
  const [isLoginMode, setIsLoginMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);

  const redirectUrl = buildEmailRedirectUrl(token);

  const ensureUserProfile = async (userId: string, userEmail: string) => {
    const supabase = getSupabaseClientOrThrow();
    const { error: profileError } = await supabase.from('user_profile').insert({
      id: userId,
      email: userEmail,
      auth_provider: 'EMAIL',
    });

    if (profileError && !profileError.message.includes('duplicate')) {
      throw profileError;
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    storePendingCaregiverInvite(token);

    try {
      assertAuthRateLimit('signup', email);
      assertCaptchaToken(captchaToken);
      const supabase = getSupabaseClientOrThrow();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          ...buildAuthCaptchaOptions(captchaToken),
        },
      });
      if (signUpError) throw signUpError;
      if (!data.user) throw new Error('註冊失敗，請稍後再試');
      if (isExistingAccountSignup(data.user)) {
        throw new Error('此 Email 已註冊，請直接登入或使用「忘記密碼？」');
      }
      recordAuthAttempt('signup', email);

      await ensureUserProfile(data.user.id, email);

      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session) {
        onStepChange('pet-confirm');
        onAuthReady();
      } else {
        onStepChange('verify-email', { verifyEmail: email });
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    storePendingCaregiverInvite(token);

    try {
      assertAuthRateLimit('login', email);
      assertCaptchaToken(captchaToken);
      const supabase = getSupabaseClientOrThrow();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
        options: buildAuthCaptchaOptions(captchaToken),
      });
      if (signInError) {
        recordAuthAttempt('login', email);
        throw signInError;
      }
      clearAuthRateLimit('login', email);

      onStepChange('pet-confirm');
      onAuthReady();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
      <p className="text-center text-xs font-bold text-orange-600">
        {isLoginMode ? '步驟 2：登入帳號' : '步驟 2：建立帳號'}
      </p>
      <p className="mt-2 text-center text-[11px] leading-relaxed text-gray-500">
        {maskInviterEmail(preview.inviterEmail)} 邀請你照顧{' '}
        <span className="font-bold text-gray-800">{preview.petName}</span>
        <br />
        註冊時<strong>不需</strong>建立新寵物，完成驗證後自動加入
      </p>

      <form
        onSubmit={(e) => void (isLoginMode ? handleLogin(e) : handleRegister(e))}
        className="mt-4 space-y-3"
      >
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="電子郵件"
          className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
        />
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="密碼（至少 6 碼）"
          className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
        />
        {error && (
          <p role="alert" className="text-left text-xs text-red-600">
            {error}
          </p>
        )}
        {isCaptchaRequired() && (
          <TurnstileCaptcha onTokenChange={setCaptchaToken} />
        )}
        <button
          type="submit"
          disabled={isLoading || (isCaptchaRequired() && !captchaToken)}
          className="w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-orange-600 disabled:opacity-50"
        >
          {isLoading ? '處理中…' : isLoginMode ? '登入並繼續' : '註冊並繼續'}
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          setIsLoginMode((v) => !v);
          setError(null);
        }}
        className="mt-3 w-full text-center text-xs font-bold text-orange-600 hover:text-orange-700"
      >
        {isLoginMode ? '還沒有帳號？點此註冊' : '已有帳號？點此登入'}
      </button>
    </div>
  );
}

export function InviteVerifyEmailPanel({
  email,
  onResend,
  isLoading,
}: {
  email: string;
  onResend: () => void;
  isLoading: boolean;
}) {
  return (
    <VerifyEmailPanel
      email={email}
      title="步驟 2：驗證信箱"
      description="請至信箱點擊驗證連結，完成後會自動回到此頁並加入照顧團隊。"
      onResend={onResend}
      isResending={isLoading}
    />
  );
}
