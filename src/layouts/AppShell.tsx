import { Outlet, useLocation } from 'react-router-dom';
import PhoneFrame from '@/layouts/PhoneFrame';
import BottomNav from '@/components/nav/BottomNav';

export default function AppShell() {
  const location = useLocation();
  const hideNav = location.pathname.startsWith('/assessment');

  return (
    <PhoneFrame>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <Outlet />
      </div>
      {!hideNav && <BottomNav />}
    </PhoneFrame>
  );
}
