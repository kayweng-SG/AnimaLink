import { Navigate, Outlet, useLocation } from 'react-router-dom';
import EmailVerificationGate from '@/components/auth/EmailVerificationGate';
import { useAuth } from '@/hooks/useAuth';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { ActivePetProvider } from '@/context/ActivePetContext';

export default function AuthGuard() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingScreen />;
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
