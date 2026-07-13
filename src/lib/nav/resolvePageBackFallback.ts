const PRIMARY_TABS = ['/', '/track', '/assessment', '/chat', '/profile'] as const;

/** 無瀏覽紀錄可返回時，依路由推斷合理的上一層頁面 */
export function resolvePageBackFallback(pathname: string): string {
  if (pathname.startsWith('/track/')) return '/track';
  if (pathname.startsWith('/assessments/')) return '/assessments';
  if (pathname === '/assessments') return '/assessment';
  if (pathname.startsWith('/pets/') && pathname.endsWith('/records')) return '/pets';
  if (pathname === '/pets') return '/profile';
  if (pathname === '/preview/pets') return '/profile';
  if (pathname.startsWith('/preview/')) return '/';
  if (pathname.startsWith('/share/')) return '/';
  if (pathname.startsWith('/invite/')) return '/login';
  if (['/alerts', '/trends', '/reports', '/guide'].includes(pathname)) {
    return '/';
  }
  if (PRIMARY_TABS.includes(pathname as (typeof PRIMARY_TABS)[number])) {
    return '/';
  }
  return '/';
}
