import { Navigate, Outlet, useLocation } from 'react-router-dom';
import EmailVerificationGate from '@/components/auth/EmailVerificationGate';
import { useAuth } from '@/hooks/useAuth';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { ActivePetProvider } from '@/context/ActivePetContext';
import { isSupabaseClientConfigured } from '@/lib/supabaseClient';

export default function AuthGuard() {
  const { user, isLoading, authError } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isSupabaseClientConfigured()) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <p className="text-sm font-bold text-gray-800">尚未設定後端連線</p>
        <p className="text-xs leading-relaxed text-gray-500">
          請在專案根目錄 <code className="rounded bg-gray-100 px-1">.env</code>{' '}
          設定有效的{' '}
          <code className="rounded bg-gray-100 px-1">VITE_SUPABASE_URL</code> 與{' '}
          <code className="rounded bg-gray-100 px-1">VITE_SUPABASE_ANON_KEY</code>
          ，然後重新啟動 <code className="rounded bg-gray-100 px-1">npm run dev</code>。
        </p>
      </div>
    );
  }

  if (authError && !user) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <p className="text-sm font-bold text-gray-800">無法確認登入狀態</p>
        <p role="alert" className="text-xs leading-relaxed text-red-600">
          {authError}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white"
        >
          重新連線
        </button>
        <button
          type="button"
          onClick={() => {
            window.location.href = '/login';
          }}
          className="text-xs font-semibold text-orange-600"
        >
          前往登入頁
        </button>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!user.email_confirmed_at && user.email) {
    return <EmailVerificationGate email={user.email} />;
  }

  return (
    <ActivePetProvider>
      <Outlet />
    </ActivePetProvider>
  );
}
