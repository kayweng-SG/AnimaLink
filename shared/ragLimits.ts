/**
 * RAG 輸入／輸出與頻率上限（前端、Edge Function 共用）。
 */

/** 單則用戶訊息字元上限（防 prompt 膨脹） */
export const RAG_MAX_USER_MESSAGE_CHARS = 1000;

/** OpenAI completion 預設 token 上限 */
export const RAG_DEFAULT_MAX_COMPLETION_TOKENS = 800;

/** 每帳號每小時遠端 LLM 請求上限 */
export const RAG_DEFAULT_HOURLY_REQUEST_LIMIT = 30;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export function clampRagUserMessage(message: string): string {
  return message.trim().slice(0, RAG_MAX_USER_MESSAGE_CHARS);
}

export function validateRagUserMessage(message: string): string | null {
  const trimmed = message.trim();
  if (!trimmed) return '請輸入問題';
  if (trimmed.length > RAG_MAX_USER_MESSAGE_CHARS) {
    return `問題過長，請控制在 ${RAG_MAX_USER_MESSAGE_CHARS} 字以內`;
  }
  return null;
}

export function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
