import { useEffect } from 'react';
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

  return (
    <PhoneFrame>
      <div className="flex h-full flex-1 flex-col overflow-hidden">
        <PageTopBar />
        <div className="flex flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-10 pt-8">
        <section className="animate-fade-in flex flex-1 flex-col text-center">
          <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center">
            <div
              className="absolute inset-0 rounded-[1.75rem] bg-gradient-to-tr from-orange-400 to-amber-300 opacity-40 blur-2xl"
              aria-hidden
            />
            <div className="relative flex h-24 w-24 rotate-3 items-center justify-center rounded-[1.75rem] bg-gradient-to-tr from-orange-500 to-amber-400 shadow-xl shadow-orange-200/60">
              <span className="text-5xl" aria-hidden>
                🐾
              </span>
            </div>
          </div>

          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
            AnimaLink
          </p>
          <h1 className="text-[1.65rem] font-black leading-snug tracking-tight text-gray-900">
            解碼寵物心靈
          </h1>
          <p className="mx-auto mt-4 max-w-[17rem] text-sm leading-relaxed text-gray-600">
            登入後開始記錄與測驗，建立屬於毛孩的數位孿生檔案
          </p>

          <AuthPanel onAuthenticated={handleAuthenticated} />

          <p className="mx-auto mt-6 max-w-xs text-xs leading-relaxed text-gray-400">
            所有分析結果僅描述寵物本身，不會與飼主性格混淆。
          </p>
        </section>
        </div>
      </div>
    </PhoneFrame>
  );
}
