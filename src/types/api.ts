/**
 * 統一 API／服務層回應格式（對齊 500-security-error-testing.mdc）
 */
export type ApiErrorBody = {
  code: string | number;
  /** 繁體中文、使用者友善說明 */
  message: string;
  /** 僅在開發環境填入；正式環境應為 null 或省略 */
  debug?: string | null;
};

export type ApiResponse<T> = {
  success: boolean;
  data: T | null;
  error: ApiErrorBody | null;
};

export function apiOk<T>(data: T): ApiResponse<T> {
  return { success: true, data, error: null };
}

export function apiFail(
  message: string,
  code: string | number = 'ERROR',
  debug?: string | null,
): ApiResponse<never> {
  const exposeDebug = Boolean(import.meta.env?.DEV);
  return {
    success: false,
    data: null,
    error: {
      code,
      message,
      debug: exposeDebug ? (debug ?? null) : null,
    },
  };
}

/** 將舊式 `{ status, message }` RPC／Edge 結果轉成 ApiResponse */
export function fromStatusResult<T extends Record<string, unknown>>(
  result: { status?: string; message?: string } & T,
  dataKeys?: (keyof T)[],
): ApiResponse<Partial<T>> {
  if (result.status === 'ok' || result.status === 'success') {
    if (!dataKeys || dataKeys.length === 0) {
      const { status: _s, message: _m, ...rest } = result;
      return apiOk(rest as Partial<T>);
    }
    const data = {} as Partial<T>;
    for (const key of dataKeys) {
      data[key] = result[key];
    }
    return apiOk(data);
  }
  return apiFail(result.message ?? '操作失敗', result.status ?? 'ERROR');
}
