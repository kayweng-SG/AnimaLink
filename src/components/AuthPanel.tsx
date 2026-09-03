import { FormEvent, useState } from 'react';
import VerifyEmailPanel from '@/components/auth/VerifyEmailPanel';
import TurnstileCaptcha from '@/components/auth/TurnstileCaptcha';
import CountryRegionFields from '@/components/profile/CountryRegionFields';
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
import {
  isEmailNotConfirmedError,
  isExistingAccountSignup,
  mapAuthErrorMessage,
} from '@/lib/auth/mapAuthErrorMessage';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import {
  buildAuthEmailRedirectUrl,
  requestPasswordResetEmail,
  validateUserProfileInput,
} from '@/lib/userProfile/userProfileService';
import { getSupabaseClientOrThrow } from '@/lib/supabaseClient';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';

type AuthMode = 'login' | 'signup' | 'forgot';

type AuthPanelProps = {
  onAuthenticated?: (mode: 'login' | 'signup') => void;
  onModeChange?: (mode: AuthMode) => void;
};

export default function AuthPanel({
  onAuthenticated,
  onModeChange,
}: AuthPanelProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [addressCountry, setAddressCountry] = useState('');
  const [addressRegion, setAddressRegion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(
    null,
  );
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);

  const redirectUrl = buildAuthEmailRedirectUrl('/login');
  const resetRedirectUrl = buildAuthEmailRedirectUrl('/reset-password');

  const isLoginMode = mode === 'login';
  const isForgotMode = mode === 'forgot';

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setPendingVerifyEmail(null);
    setResetEmailSent(false);
    onModeChange?.(nextMode);
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      assertAuthRateLimit('forgot_password', email);
      assertCaptchaToken(captchaToken);
      const supabase = getSupabaseClientOrThrow();
      await requestPasswordResetEmail(
        supabase,
        email,
        resetRedirectUrl,
        captchaToken,
      );
      recordAuthAttempt('forgot_password', email);
      trackEvent(AnalyticsEvents.AUTH_PASSWORD_RESET_REQUESTED);
      setResetEmailSent(true);
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerifyEmail) return;
    setIsResending(true);
    setError(null);
    try {
      assertAuthRateLimit('resend_verify', pendingVerifyEmail);
      assertCaptchaToken(captchaToken);
      const supabase = getSupabaseClientOrThrow();
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: pendingVerifyEmail,
        options: {
          emailRedirectTo: redirectUrl,
          ...buildAuthCaptchaOptions(captchaToken),
        },
      });
      if (resendError) throw resendError;
      recordAuthAttempt('resend_verify', pendingVerifyEmail);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsResending(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setPendingVerifyEmail(null);

    try {
      const supabase = getSupabaseClientOrThrow();
      const normalizedEmail = email.trim().toLowerCase();

      if (isLoginMode) {
        assertAuthRateLimit('login', normalizedEmail);
        assertCaptchaToken(captchaToken);
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
          options: buildAuthCaptchaOptions(captchaToken),
        });
        if (signInError) {
          recordAuthAttempt('login', normalizedEmail);
          if (isEmailNotConfirmedError(signInError)) {
            setPendingVerifyEmail(normalizedEmail);
            throw new Error(mapAuthErrorMessage(signInError));
          }
          throw new Error(mapAuthErrorMessage(signInError));
        }
        clearAuthRateLimit('login', normalizedEmail);
      } else {
        if (password !== confirmPassword) {
          throw new Error('兩次輸入的密碼不一致');
        }

        const trimmedNickname = nickname.trim();
        if (!trimmedNickname) {
          throw new Error('請填寫暱稱');
        }

        const profileValidationError = validateUserProfileInput(
          {
            nickname: trimmedNickname,
            addressCountry,
            addressRegion,
          },
          { requireComplete: true },
        );
        if (profileValidationError) {
          throw new Error(profileValidationError);
        }

        assertAuthRateLimit('signup', email);
        assertCaptchaToken(captchaToken);
        const { data: authData, error: signUpError } = await supabase.auth.signUp(
          {
            email,
            password,
            options: {
              emailRedirectTo: redirectUrl,
              ...buildAuthCaptchaOptions(captchaToken),
            },
          },
        );
        if (signUpError) throw new Error(mapAuthErrorMessage(signUpError));
        if (!authData.user) throw new Error('註冊失敗，請稍後再試');
        if (isExistingAccountSignup(authData.user)) {
          throw new Error('此 Email 已註冊，請直接登入或使用「忘記密碼？」');
        }
        recordAuthAttempt('signup', email);

        const userId = authData.user.id;
        const profilePayload = {
          id: userId,
          email,
          auth_provider: 'EMAIL',
          nickname: trimmedNickname,
          address_city: addressCountry.trim() || null,
          address_district: addressRegion.trim() || null,
        };

        const { error: profileError } = await supabase
          .from('user_profile')
          .insert(profilePayload);
        if (profileError) {
          if (profileError.message.includes('duplicate')) {
            const { error: updateError } = await supabase
              .from('user_profile')
              .update({
                nickname: trimmedNickname,
                address_city: addressCountry.trim() || null,
                address_district: addressRegion.trim() || null,
              })
              .eq('id', userId);
            if (updateError) throw updateError;
          } else {
            throw profileError;
          }
        }

        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) {
          setPendingVerifyEmail(email);
          switchMode('login');
          return;
        }
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('登入成功但 Session 尚未就緒，請再試一次');
      }
      onAuthenticated?.(isLoginMode ? 'login' : 'signup');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  if (pendingVerifyEmail) {
    return (
      <div className="mx-auto mt-4 w-full max-w-sm">
        <VerifyEmailPanel
          email={pendingVerifyEmail}
          title="註冊成功，請驗證 Email"
          description="我們已寄送驗證信。請至信箱點擊驗證連結，完成後返回此頁登入。"
          onResend={() => void handleResendVerification()}
          isResending={isResending}
        />
        {isCaptchaRequired() && (
          <TurnstileCaptcha
            className="mt-4"
            onTokenChange={setCaptchaToken}
          />
        )}
        {error && (
          <p role="alert" className="mt-3 text-center text-xs text-red-600">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setPendingVerifyEmail(null);
            switchMode('login');
          }}
          className="mt-4 w-full text-center text-xs font-bold text-orange-600 hover:text-orange-700"
        >
          返回登入
        </button>
      </div>
    );
  }

  if (isForgotMode) {
    return (
      <div className="mx-auto mt-4 w-full max-w-sm rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-4 shadow-sm">
        <p className="mb-1 text-center text-xs font-bold text-amber-600">
          重設密碼
        </p>
        <p className="mb-3 text-center text-[10px] leading-relaxed text-gray-500">
          輸入註冊時使用的信箱，我們會寄送安全連結供你設定新密碼
        </p>

        {resetEmailSent ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-100 bg-white/80 p-4 text-center">
              <p className="text-2xl" aria-hidden>
                📧
              </p>
              <p className="mt-2 text-sm font-bold text-gray-700">
                重設信已寄出
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-gray-500">
                若 <span className="font-semibold">{email}</span>{' '}
                是有效帳號，你將收到一封重設密碼信。請點擊信中連結完成設定。
              </p>
            </div>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full text-center text-xs font-bold text-orange-600 hover:text-orange-700"
            >
              返回登入
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleForgotSubmit(e)}
            className="space-y-3"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="電子郵件"
              className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-500"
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
              className="w-full rounded-xl bg-amber-500 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-amber-600 active:scale-[0.98] disabled:opacity-50"
            >
              {isLoading ? '寄送中…' : '寄送重設連結'}
            </button>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full text-center text-xs font-bold text-orange-600 hover:text-orange-700"
            >
              返回登入
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div
      className={`mx-auto mt-4 w-full max-w-sm rounded-2xl border p-4 shadow-sm ${
        isLoginMode
          ? 'border-orange-100 bg-white'
          : 'border-sky-200 bg-gradient-to-br from-sky-50 via-white to-orange-50'
      }`}
    >
      <p
        className={`mb-1 text-center text-xs font-bold ${
          isLoginMode ? 'text-orange-600' : 'text-sky-700'
        }`}
      >
        {isLoginMode ? '歡迎回來' : '建立飼主檔案'}
      </p>
      <p className="mb-3 text-center text-[10px] leading-relaxed text-gray-500">
        {isLoginMode
          ? '使用 Email 與密碼登入'
          : '先填寫個人資料完成註冊；登入後再建立第一隻寵物'}
      </p>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
        {!isLoginMode && (
          <div className="space-y-3 rounded-xl border border-sky-100 bg-white/80 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600">
              個人資訊
            </p>
            <div>
              <label
                htmlFor="signup-nickname"
                className="mb-1 block text-xs font-bold text-gray-500"
              >
                暱稱 <span className="text-red-500">*</span>
              </label>
              <input
                id="signup-nickname"
                type="text"
                required
                maxLength={30}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="例如：小明、阿花的爸"
                className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <CountryRegionFields
              countryCode={addressCountry}
              region={addressRegion}
              onCountryChange={setAddressCountry}
              onRegionChange={setAddressRegion}
              required
            />
          </div>
        )}

        <div className={!isLoginMode ? 'space-y-3 rounded-xl border border-orange-100 bg-white/80 p-3' : 'space-y-3'}>
          {!isLoginMode && (
            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-600">
              帳號設定
            </p>
          )}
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
          {!isLoginMode && (
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="再次確認密碼"
              className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
            />
          )}
        </div>

        {error && (
          <div className="space-y-2">
            <p role="alert" className="text-left text-xs leading-relaxed text-red-600">
              {error}
            </p>
            {isLoginMode && email.trim() && (
              <button
                type="button"
                onClick={() => {
                  setPendingVerifyEmail(email.trim().toLowerCase());
                  setError(null);
                }}
                className="text-left text-[11px] font-semibold text-sky-600 hover:text-sky-700"
              >
                剛註冊？重新寄送驗證信
              </button>
            )}
          </div>
        )}
        {isCaptchaRequired() && (
          <TurnstileCaptcha onTokenChange={setCaptchaToken} />
        )}
        <button
          type="submit"
          disabled={isLoading || (isCaptchaRequired() && !captchaToken)}
          className={`w-full rounded-xl py-3 text-sm font-bold text-white shadow-md transition-all active:scale-[0.98] disabled:opacity-50 ${
            isLoginMode
              ? 'bg-orange-500 hover:bg-orange-600'
              : 'bg-sky-600 hover:bg-sky-700'
          }`}
        >
          {isLoading
            ? '處理中…'
            : isLoginMode
              ? '登入'
              : '完成註冊'}
        </button>
      </form>
      {isLoginMode && (
        <button
          type="button"
          onClick={() => switchMode('forgot')}
          className="mt-3 w-full text-center text-xs font-semibold text-gray-400 hover:text-amber-600"
        >
          忘記密碼？
        </button>
      )}
      <button
        type="button"
        onClick={() => switchMode(isLoginMode ? 'signup' : 'login')}
        className={`mt-3 w-full text-center text-xs font-bold hover:opacity-80 ${
          isLoginMode ? 'text-sky-700' : 'text-orange-600'
        }`}
      >
        {isLoginMode ? '還沒有帳號？建立飼主檔案' : '已有帳號？點此登入'}
      </button>
    </div>
  );
}
