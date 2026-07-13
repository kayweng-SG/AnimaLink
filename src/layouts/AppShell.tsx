import { Outlet } from 'react-router-dom';
import PhoneFrame from '@/layouts/PhoneFrame';
import BottomNav from '@/components/nav/BottomNav';
import PageTopBar from '@/components/nav/PageTopBar';

export default function AppShell() {
  return (
    <PhoneFrame>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <PageTopBar />
        <Outlet />
      </div>
      <BottomNav />
    </PhoneFrame>
  );
}
