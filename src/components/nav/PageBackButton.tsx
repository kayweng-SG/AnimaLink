import { useLocation, useNavigate } from 'react-router-dom';
import { resolvePageBackFallback } from '@/lib/nav/resolvePageBackFallback';

type PageBackButtonProps = {
  /** 覆寫預設的 fallback 目標 */
  fallbackTo?: string;
  className?: string;
  /** 按鈕尺寸變體 */
  variant?: 'icon' | 'text';
};

export default function PageBackButton({
  fallbackTo,
  className = '',
  variant = 'icon',
}: PageBackButtonProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    if (location.key !== 'default') {
      navigate(-1);
      return;
    }
    navigate(fallbackTo ?? resolvePageBackFallback(location.pathname));
  };

  if (variant === 'text') {
    return (
      <button
        type="button"
        onClick={handleBack}
        className={`inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700 ${className}`}
        aria-label="返回上一頁"
      >
        ← 返回上一頁
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600 transition-colors hover:bg-gray-200 ${className}`}
      aria-label="返回上一頁"
    >
      ←
    </button>
  );
}
