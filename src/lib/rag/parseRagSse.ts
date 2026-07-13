export type RagSseEvent =
  | { type: 'chunk'; text: string }
  | {
      type: 'done';
      cachedTokens?: number;
      promptTokens?: number;
      completionTokens?: number;
    }
  | { type: 'error'; message: string };

/**
 * 從 SSE 文字緩衝區解析事件（支援 `data: {...}\n\n`）。
 */
export function parseRagSseBuffer(buffer: string): {
  events: RagSseEvent[];
  remainder: string;
} {
  const events: RagSseEvent[] = [];
  const blocks = buffer.split('\n\n');
  const remainder = blocks.pop() ?? '';

  for (const block of blocks) {
    const lines = block.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;

      const payload = trimmed.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;

      try {
        const parsed = JSON.parse(payload) as {
          type?: string;
          text?: string;
          message?: string;
          cached_tokens?: number;
          prompt_tokens?: number;
          completion_tokens?: number;
        };

        if (parsed.type === 'done') {
          events.push({
            type: 'done',
            cachedTokens: parsed.cached_tokens,
            promptTokens: parsed.prompt_tokens,
            completionTokens: parsed.completion_tokens,
          });
          continue;
        }
        if (parsed.type === 'error') {
          events.push({
            type: 'error',
            message: parsed.message ?? 'RAG 串流錯誤',
          });
          continue;
        }
        if (parsed.type === 'chunk' && parsed.text) {
          events.push({ type: 'chunk', text: parsed.text });
          continue;
        }
        if (parsed.text) {
          events.push({ type: 'chunk', text: parsed.text });
        }
      } catch {
        events.push({ type: 'chunk', text: payload });
      }
    }
  }

  return { events, remainder };
}
