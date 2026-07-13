import { NavLink, useLocation } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: '首頁', icon: '🏠', match: (path: string) => path === '/' || path === '/alerts' || path === '/trends' || path === '/benchmark' || path === '/reports' || path === '/guide' },
  { to: '/track', label: '打卡', icon: '✏️', match: (path: string) => path.startsWith('/track') },
  { to: '/assessment', label: '測驗', icon: '🧠', match: (path: string) => path.startsWith('/assessment') },
  { to: '/chat', label: '諮詢', icon: '💬', match: (path: string) => path.startsWith('/chat') },
  { to: '/profile', label: '我的', icon: '🐾', match: (path: string) => path.startsWith('/profile') || path.startsWith('/pets') || path.startsWith('/share') },
] as const;

export default function BottomNav() {
  const location = useLocation();

  return (
    <nav
      className="z-10 shrink-0 border-t border-gray-100 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-sm"
      aria-label="主要導覽"
    >
      <ul className="flex items-stretch justify-around gap-1">
        {NAV_ITEMS.map(({ to, label, icon, match }) => {
          const isActive = match(location.pathname);

          return (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-1.5 py-2 text-[10px] font-bold transition-colors ${
                  isActive
                    ? 'text-orange-600'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <span className="text-lg leading-none" aria-hidden>
                  {icon}
                </span>
                <span>{label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
