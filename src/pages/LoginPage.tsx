import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthPanel from '@/components/AuthPanel';
import PageTopBar from '@/components/nav/PageTopBar';
import LoadingScreen from '@/components/ui/LoadingScreen';
import PhoneFrame from '@/layouts/PhoneFrame';
import { useAuth } from '@/hooks/useAuth';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';

export default function LoginPage() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>('login');

  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname ?? '/';

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  if (isLoading) {
    return (
      <PhoneFrame>
        <LoadingScreen />
      </PhoneFrame>
    );
  }

  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleAuthenticated = (mode: 'login' | 'signup') => {
    trackEvent(
      mode === 'signup'
        ? AnalyticsEvents.AUTH_SIGNUP_COMPLETED
        : AnalyticsEvents.AUTH_LOGIN_COMPLETED,
    );
    navigate(redirectTo, { replace: true });
  };

  const isSignup = authMode === 'signup';
  const isForgot = authMode === 'forgot';

  return (
    <PhoneFrame>
      <div className="flex h-full flex-1 flex-col overflow-hidden">
        <PageTopBar />
        <div
          className={`flex flex-1 flex-col overflow-y-auto px-6 pb-10 pt-8 ${
            isForgot
              ? 'bg-gradient-to-br from-amber-50 via-white to-orange-50'
              : isSignup
                ? 'bg-gradient-to-br from-sky-50 via-white to-orange-50'
                : 'bg-gradient-to-br from-orange-50 via-amber-50/80 to-white'
          }`}
        >
        <section className="animate-fade-in flex flex-1 flex-col text-center">
          <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center">
            <div
              className={`absolute inset-0 rounded-[1.75rem] opacity-40 blur-2xl ${
                isForgot
                  ? 'bg-gradient-to-tr from-amber-400 to-orange-300'
                  : isSignup
                    ? 'bg-gradient-to-tr from-sky-400 to-orange-300'
                    : 'bg-gradient-to-tr from-orange-400 to-amber-300'
              }`}
              aria-hidden
            />
            <div
              className={`relative flex h-24 w-24 rotate-3 items-center justify-center rounded-[1.75rem] shadow-xl ${
                isForgot
                  ? 'bg-gradient-to-tr from-amber-500 to-orange-400 shadow-amber-200/60'
                  : isSignup
                    ? 'bg-gradient-to-tr from-sky-500 to-orange-400 shadow-sky-200/60'
                    : 'bg-gradient-to-tr from-orange-500 to-amber-400 shadow-orange-200/60'
              }`}
            >
              <span className="text-5xl" aria-hidden>
                {isForgot ? '🔑' : isSignup ? '👋' : '🐾'}
              </span>
            </div>
          </div>

          <p
            className={`mb-2 text-[11px] font-bold uppercase tracking-[0.2em] ${
              isForgot
                ? 'text-amber-600'
                : isSignup
                  ? 'text-sky-600'
                  : 'text-orange-500'
            }`}
          >
            AnimaLink
          </p>
          <h1 className="text-[1.65rem] font-black leading-snug tracking-tight text-gray-900">
            {isForgot
              ? '重設登入密碼'
              : isSignup
                ? '建立你的飼主檔案'
                : '解碼寵物心靈'}
          </h1>
          <p className="mx-auto mt-4 max-w-[18rem] text-sm leading-relaxed text-gray-600">
            {isForgot
              ? '我們會寄送安全連結到你的信箱，點擊後即可設定新密碼'
              : isSignup
                ? '先留下暱稱與居住地，完成註冊後再為毛孩建立檔案'
                : '登入後開始記錄與測驗，建立屬於毛孩的數位孿生檔案'}
          </p>

          <AuthPanel
            onAuthenticated={handleAuthenticated}
            onModeChange={setAuthMode}
          />

          <p className="mx-auto mt-6 max-w-xs text-xs leading-relaxed text-gray-400">
            所有分析結果僅描述寵物本身，不會與飼主性格混淆。
          </p>
        </section>
        </div>
      </div>
    </PhoneFrame>
  );
}
