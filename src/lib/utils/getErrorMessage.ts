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

  return message;
}
