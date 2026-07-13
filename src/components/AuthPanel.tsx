import { FormEvent, useState } from 'react';
import VerifyEmailPanel from '@/components/auth/VerifyEmailPanel';
import TurnstileCaptcha from '@/components/auth/TurnstileCaptcha';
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
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { bindPetToUser } from '@/lib/pets/bindPetToUser';
import {
  buildAuthEmailRedirectUrl,
} from '@/lib/userProfile/userProfileService';
import { getSupabaseClientOrThrow } from '@/lib/supabaseClient';

type AuthPanelProps = {
  onAuthenticated?: (mode: 'login' | 'signup') => void;
};

export default function AuthPanel({ onAuthenticated }: AuthPanelProps) {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [petName, setPetName] = useState('Mega');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(
    null,
  );
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);

  const redirectUrl = buildAuthEmailRedirectUrl('/login');

  const handleResendVerification = async () => {
    if (!pendingVerifyEmail) return;
    setIsResending(true);
    setError(null);
    try {
      assertAuthRateLimit('resend_verify', pendingVerifyEmail);
      assertCaptchaToken(captchaToken);
      const supabase = getSupabaseClientOrThrow();
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: pendingVerifyEmail,
        options: {
          emailRedirectTo: redirectUrl,
          ...buildAuthCaptchaOptions(captchaToken),
        },
      });
      if (error) throw error;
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

      if (isLoginMode) {
        assertAuthRateLimit('login', email);
        assertCaptchaToken(captchaToken);
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
          options: buildAuthCaptchaOptions(captchaToken),
        });
        if (signInError) {
          recordAuthAttempt('login', email);
          if (
            signInError.message.toLowerCase().includes('email not confirmed') ||
            signInError.message.includes('尚未驗證')
          ) {
            setPendingVerifyEmail(email);
            throw new Error('此信箱尚未完成驗證，請至信箱點擊驗證連結後再登入');
          }
          throw signInError;
        }
        clearAuthRateLimit('login', email);
      } else {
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
        if (signUpError) throw signUpError;
        if (!authData.user) throw new Error('註冊失敗，請稍後再試');
        recordAuthAttempt('signup', email);

        const userId = authData.user.id;
        const { error: profileError } = await supabase
          .from('user_profile')
          .insert({ id: userId, email, auth_provider: 'EMAIL' });
        if (profileError && !profileError.message.includes('duplicate')) {
          throw profileError;
        }

        const { data: petData, error: petError } = await supabase
          .from('pet_profile')
          .insert({ user_id: userId, name: petName })
          .select('id')
          .single();
        if (petError) throw petError;
        if (!petData) throw new Error('寵物建立失敗，請稍後再試');

        await bindPetToUser(supabase, petData.id, userId, 'PRIMARY');

        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) {
          setPendingVerifyEmail(email);
          setIsLoginMode(true);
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
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  if (pendingVerifyEmail) {
    return (
      <div className="mx-auto mt-4 w-full max-w-xs">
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
        <button
          type="button"
          onClick={() => {
            setPendingVerifyEmail(null);
            setIsLoginMode(true);
            setError(null);
          }}
          className="mt-4 w-full text-center text-xs font-bold text-orange-600 hover:text-orange-700"
        >
          返回登入
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-4 w-full max-w-xs rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
      <p className="mb-3 text-center text-xs font-bold text-orange-600">
        {isLoginMode ? '登入以開始測驗' : '註冊並綁定寵物'}
      </p>
      {!isLoginMode && (
        <p className="mb-3 text-center text-[10px] leading-relaxed text-gray-500">
          註冊後需至信箱完成 Email 驗證，才能登入使用
        </p>
      )}
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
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
            type="text"
            required
            value={petName}
            onChange={(e) => setPetName(e.target.value)}
            placeholder="寵物名字"
            className="w-full rounded-xl border border-orange-100 bg-orange-50 px-4 py-2.5 text-sm font-medium text-orange-800 outline-none focus:ring-2 focus:ring-orange-500"
          />
        )}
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
          className="w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-orange-600 active:scale-[0.98] disabled:opacity-50"
        >
          {isLoading ? '處理中…' : isLoginMode ? '登入' : '註冊並綁定'}
        </button>
      </form>
      <button
        type="button"
        onClick={() => {
          setIsLoginMode((v) => !v);
          setError(null);
          setPendingVerifyEmail(null);
        }}
        className="mt-3 w-full text-center text-xs font-bold text-orange-600 hover:text-orange-700"
      >
        {isLoginMode ? '新朋友？點此註冊' : '已有帳號？點此登入'}
      </button>
    </div>
  );
}
