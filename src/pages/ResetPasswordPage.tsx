import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageTopBar from '@/components/nav/PageTopBar';
import LoadingScreen from '@/components/ui/LoadingScreen';
import PhoneFrame from '@/layouts/PhoneFrame';
import { useAuth } from '@/hooks/useAuth';
import { trackEvent } from '@/lib/analytics';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import {
  completePasswordReset,
  validatePasswordResetInput,
} from '@/lib/userProfile/userProfileService';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

export default function ResetPasswordPage() {
  const { supabase, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase || authLoading) return;

    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setReady(true);
        setLinkError(null);
      }
    });

    void (async () => {
      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (!mounted) return;
        if (sessionError) throw sessionError;
        if (data.session) {
          setReady(true);
          setLinkError(null);
        } else {
          setLinkError('重設連結無效或已過期，請重新申請忘記密碼');
        }
      } catch (err) {
        if (!mounted) return;
        setLinkError(getErrorMessage(err, '無法驗證重設連結'));
      }
    })();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, authLoading]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    setBusy(true);
    setError(null);

    const validationError = validatePasswordResetInput({
      newPassword,
      confirmPassword,
    });
    if (validationError) {
      setError(validationError);
      setBusy(false);
      return;
    }

    try {
      await completePasswordReset(supabase, newPassword, confirmPassword);
      trackEvent(AnalyticsEvents.AUTH_PASSWORD_RESET_COMPLETED);
      setSuccess(true);
      await supabase.auth.signOut();
      window.setTimeout(() => {
        navigate('/login', { replace: true });
      }, 1600);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (authLoading) {
    return (
      <PhoneFrame>
        <LoadingScreen />
      </PhoneFrame>
    );
  }

  return (
    <PhoneFrame>
      <div className="flex h-full flex-1 flex-col overflow-hidden">
        <PageTopBar />
        <div className="flex flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-10 pt-8">
          <section className="mx-auto w-full max-w-sm text-center">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
              AnimaLink
            </p>
            <h1 className="text-xl font-black text-gray-900">重設密碼</h1>
            <p className="mt-2 text-sm text-gray-500">
              請設定一組新的登入密碼
            </p>

            {linkError && !ready && (
              <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left">
                <p role="alert" className="text-sm text-amber-800">
                  {linkError}
                </p>
                <Link
                  to="/login"
                  className="mt-3 inline-block text-xs font-bold text-orange-600"
                >
                  返回登入並重新申請 →
                </Link>
              </div>
            )}

            {ready && !success && (
              <form
                onSubmit={(e) => void handleSubmit(e)}
                className="mt-6 space-y-3 rounded-2xl border border-orange-100 bg-white p-4 text-left shadow-sm"
              >
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="新密碼（至少 6 碼）"
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="再次確認新密碼"
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
                />
                {error && (
                  <p role="alert" className="text-xs text-red-600">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-md hover:bg-orange-600 disabled:opacity-50"
                >
                  {busy ? '更新中…' : '確認重設密碼'}
                </button>
              </form>
            )}

            {success && (
              <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 p-4">
                <p role="status" className="text-sm font-bold text-green-800">
                  密碼已更新
                </p>
                <p className="mt-1 text-xs text-green-700">
                  即將導向登入頁，請使用新密碼登入
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </PhoneFrame>
  );
}
