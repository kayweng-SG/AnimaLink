import { generateRagReply } from '@/lib/rag/generateRagReply';
import { parseRagSseBuffer } from '@/lib/rag/parseRagSse';
import { logger } from '@/lib/logger';
import type { PetRagContext, RagCitation, RagReply } from '@/lib/rag/ragTypes';

export type RagStreamInput = {
  userMessage: string;
  context: PetRagContext;
  citations: RagCitation[];
  petId: string;
  userId?: string | null;
};

export type RagStreamCompletionMeta = {
  cachedTokens: number | null;
  promptTokens: number | null;
  completionTokens: number | null;
  citations?: RagCitation[];
};

export type RagStreamResult = {
  reply: RagReply;
  streamSource: 'remote' | 'local';
  cacheMeta?: RagStreamCompletionMeta;
};

export type StreamRagOptions = {
  /** 每個 chunk 之間延遲（ms），測試時設 0 */
  delayMs?: number;
  chunkSize?: number;
  /** Supabase Auth access token（呼叫 Edge Function 必填） */
  accessToken?: string | null;
  /** 遠端串流逾時（ms） */
  remoteTimeoutMs?: number;
};

const DEFAULT_REMOTE_TIMEOUT_MS = 60_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function* splitTextChunks(text: string, chunkSize: number): Generator<string> {
  for (let i = 0; i < text.length; i += chunkSize) {
    yield text.slice(i, i + chunkSize);
  }
}

export function isRagRemoteStreamConfigured(): boolean {
  const url = import.meta.env.VITE_RAG_SSE_URL;
  return typeof url === 'string' && url.length > 0;
}

export function buildRagStreamHeaders(
  accessToken?: string | null,
): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
  };

  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (typeof anonKey === 'string' && anonKey.length > 0) {
    headers.apikey = anonKey;
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  return headers;
}

/**
 * 遠端 SSE 端點（Edge Function）協定：
 * data: {"type":"chunk","text":"..."}
 * data: {"type":"done"}
 * data: {"type":"error","message":"..."}
 */
async function* streamRemoteRagReply(
  url: string,
  input: RagStreamInput,
  options: StreamRagOptions,
): AsyncGenerator<string | RagStreamCompletionMeta> {
  const controller = new AbortController();
  const timeoutMs = options.remoteTimeoutMs ?? DEFAULT_REMOTE_TIMEOUT_MS;
  const timeoutId = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: buildRagStreamHeaders(options.accessToken),
      body: JSON.stringify({
        message: input.userMessage,
        petId: input.petId,
      }),
      signal: controller.signal,
    });
  } finally {
    globalThis.clearTimeout(timeoutId);
  }

  if (!response.ok) {
    let detail = `RAG 串流服務回應異常（${response.status}）`;
    try {
      const json = (await response.json()) as {
        message?: string;
        error?: { message?: string };
        success?: boolean;
      };
      detail =
        json.error?.message ?? json.message ?? detail;
    } catch {
      // ignore non-json error body
    }
    throw new Error(detail);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error('RAG 串流回應為空');

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const parsed = parseRagSseBuffer(buffer);
    buffer = parsed.remainder;

    for (const event of parsed.events) {
      if (event.type === 'error') {
        throw new Error(event.message);
      }
      if (event.type === 'done') {
        yield {
          cachedTokens: event.cachedTokens ?? null,
          promptTokens: event.promptTokens ?? null,
          completionTokens: event.completionTokens ?? null,
          citations: event.citations,
        };
        return;
      }
      if (event.type === 'chunk') yield event.text;
    }
  }

  const tail = parseRagSseBuffer(`${buffer}\n\n`);
  for (const event of tail.events) {
    if (event.type === 'error') throw new Error(event.message);
    if (event.type === 'done') {
      yield {
        cachedTokens: event.cachedTokens ?? null,
        promptTokens: event.promptTokens ?? null,
        completionTokens: event.completionTokens ?? null,
        citations: event.citations,
      };
      return;
    }
    if (event.type === 'chunk') yield event.text;
  }
}

async function* streamLocalRagReply(
  input: RagStreamInput,
  options: StreamRagOptions,
): AsyncGenerator<string> {
  const reply = generateRagReply(
    input.userMessage,
    input.context,
    input.citations,
  );
  const chunkSize = options.chunkSize ?? 3;
  const delayMs = options.delayMs ?? 12;

  for (const chunk of splitTextChunks(reply.content, chunkSize)) {
    yield chunk;
    if (delayMs > 0) await sleep(delayMs);
  }
}

function buildReplyFromContent(
  input: RagStreamInput,
  content: string,
  remoteCitations?: RagCitation[],
): RagReply {
  const corpusCitations =
    remoteCitations && remoteCitations.length > 0
      ? remoteCitations
      : input.citations;
  const baseReply = generateRagReply(
    input.userMessage,
    input.context,
    corpusCitations,
  );

  return {
    content: content.trim().length > 0 ? content : baseReply.content,
    citations: baseReply.citations,
    locale: baseReply.locale,
  };
}

export async function* streamRagReply(
  input: RagStreamInput,
  options: StreamRagOptions = {},
): AsyncGenerator<string> {
  const remoteUrl = import.meta.env.VITE_RAG_SSE_URL;

  if (remoteUrl) {
    try {
      for await (const chunk of streamRemoteRagReply(remoteUrl, input, options)) {
        if (typeof chunk === 'string') yield chunk;
      }
      return;
    } catch (error) {
      logger.warn('RAG 遠端串流失敗，降級為本地規則引擎', { error });
    }
  }

  yield* streamLocalRagReply(input, options);
}

/**
 * 串流完成後回傳完整 RagReply（含 citations）與實際使用的串流來源。
 */
export async function streamRagReplyToCompletion(
  input: RagStreamInput,
  onChunk: (partialContent: string) => void,
  options: StreamRagOptions = {},
): Promise<RagStreamResult> {
  const remoteUrl = import.meta.env.VITE_RAG_SSE_URL;
  let content = '';

  if (remoteUrl) {
    try {
      let cacheMeta: RagStreamCompletionMeta | undefined;

      for await (const chunk of streamRemoteRagReply(remoteUrl, input, options)) {
        if (typeof chunk === 'string') {
          content += chunk;
          onChunk(content);
        } else {
          cacheMeta = chunk;
        }
      }

      if (content.trim().length > 0) {
        return {
          reply: buildReplyFromContent(input, content, cacheMeta?.citations),
          streamSource: 'remote',
          cacheMeta,
        };
      }
    } catch (error) {
      logger.warn('RAG 遠端串流失敗，降級為本地規則引擎', { error });
    }
  }

  content = '';
  for await (const chunk of streamLocalRagReply(input, options)) {
    content += chunk;
    onChunk(content);
  }

  return {
    reply: buildReplyFromContent(input, content),
    streamSource: 'local',
  };
}
