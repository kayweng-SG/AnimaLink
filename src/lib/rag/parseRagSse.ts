import type { RagCitation } from '@/lib/rag/ragTypes';

export type RagSseEvent =
  | { type: 'chunk'; text: string }
  | {
      type: 'done';
      cachedTokens?: number;
      promptTokens?: number;
      completionTokens?: number;
      citations?: RagCitation[];
    }
  | { type: 'error'; message: string };

function parseRemoteCitation(value: unknown): RagCitation | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  const title = typeof row.title === 'string' ? row.title : null;
  const excerpt = typeof row.excerpt === 'string' ? row.excerpt : null;
  if (!title || excerpt == null) return null;
  const chunkIdRaw = row.chunkId ?? row.chunk_id;
  return {
    source: typeof row.source === 'string' ? row.source : 'external_corpus',
    title,
    excerpt,
    locale: typeof row.locale === 'string' ? row.locale : 'zh-TW',
    chunkId: typeof chunkIdRaw === 'string' && chunkIdRaw.trim()
      ? chunkIdRaw.trim()
      : undefined,
  };
}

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
          citations?: unknown;
        };

        if (parsed.type === 'done') {
          const citations = Array.isArray(parsed.citations)
            ? parsed.citations
                .map(parseRemoteCitation)
                .filter((cite): cite is RagCitation => cite != null)
            : [];
          const doneEvent: RagSseEvent = { type: 'done' };
          if (parsed.cached_tokens != null) {
            doneEvent.cachedTokens = parsed.cached_tokens;
          }
          if (parsed.prompt_tokens != null) {
            doneEvent.promptTokens = parsed.prompt_tokens;
          }
          if (parsed.completion_tokens != null) {
            doneEvent.completionTokens = parsed.completion_tokens;
          }
          if (citations.length > 0) {
            doneEvent.citations = citations;
          }
          events.push(doneEvent);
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
