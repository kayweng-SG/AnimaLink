export function getErrorMessage(error: unknown, fallback = '發生未知錯誤，請稍後再試'): string {
  let message = fallback;

  if (error instanceof Error) {
    message = error.message;
  } else if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    message = (error as { message: string }).message;
  }

  if (message.includes('Auth session missing')) {
    return '請先登入後再開始測驗，以符合 RLS 資料安全政策。';
  }

  const lower = message.toLowerCase();
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('network request failed')
  ) {
    return '無法連線至伺服器。請檢查網路，並確認 .env 的 VITE_SUPABASE_URL 正確後重新啟動 npm run dev。';
  }

  return message;
}
